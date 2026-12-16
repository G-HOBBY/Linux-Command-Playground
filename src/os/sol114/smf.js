import { dateParts } from '../../commands/util.js';
import { getopts, badOpt, pad, lpad, stime, setFile } from './lib.js';

const STATE_ORDER = { legacy_run: 0, disabled: 1, offline: 2, degraded: 3, maintenance: 4, online: 5 };
const ctimeOf = (d, tz) => {
  const a = dateParts(d, tz);
  return `${a.wd} ${a.mon} ${String(a.day).padStart(2, '0')} ${a.hh}:${a.mm}:${a.ss} ${a.year}`;
};
const base = (cmd) => cmd.split(' ')[0].replace(/^.*\//, '');

// 사전에 필요한 파일이 있어야 시작되는 서비스
const NEED_FILE = { 'svc:/network/ntp:default': '/etc/inet/ntp.conf', 'svc:/network/http:apache24': '/etc/apache2/2.4/httpd.conf' };

export function findServices(os, pat) {
  if (pat.includes('*')) {
    const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    return Object.values(os.services).filter((s) => re.test(s.fmri) || re.test(s.fmri.replace(/^svc:\//, '')));
  }
  const all = Object.values(os.services);
  const bare = pat.replace(/^svc:\//, '');
  const exact = all.filter((s) => s.fmri === pat || s.fmri === `svc:/${bare}`);
  if (exact.length) return exact;
  const noInst = all.filter((s) => s.fmri.startsWith(`svc:/${bare}:`));
  if (noInst.length) return noInst;
  return all.filter((s) => {
    const body = s.fmri.replace(/^svc:\//, '');
    return (bare !== 'default' && body.endsWith(`:${bare}`)) || body.endsWith(`/${bare}`) || body.includes(`/${bare}:`) || body.endsWith(`/${bare.replace(/:default$/, '')}:default`) || body.startsWith(`${bare}:`);
  });
}

function logLine(ctx, s, text) {
  const a = dateParts(ctx.vfs.now(), ctx.state.tz);
  const line = `[ ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} ${text} ]\n`;
  const n = ctx.vfs.stat(s.log, '/');
  if (n) n.content += line;
  else setFile(ctx.vfs, s.log, line);
}

// 서비스를 시작해 본다. 필요한 파일이 없으면 maintenance로 간다.
export function startService(ctx, s) {
  const o = ctx.state.os;
  const need = NEED_FILE[s.fmri];
  s.enabled = true;
  s.stime = ctx.vfs.now();
  logLine(ctx, s, 'Enabled.');
  if (need && !ctx.vfs.stat(need, '/')) {
    s.state = 'maintenance';
    s.pid = 0;
    s.reason = `Start method exited with $SMF_EXIT_ERR_CONFIG. (${need} 없음)`;
    logLine(ctx, s, `Executing start method ("/lib/svc/method/${base(s.fmri.split('/').pop())} start").`);
    logLine(ctx, s, `Method "start" exited with status 96.`);
    return false;
  }
  s.state = 'online';
  s.reason = '';
  s.pid = s.proc ? o.nextPid++ : 0;
  logLine(ctx, s, 'Executing start method.');
  return true;
}

function notFound(ctx, name, pat) {
  ctx.err(`${name}: Pattern '${pat}' doesn't match any instances\n`);
  return 1;
}

function row(ctx, s, cols, now) {
  const map = {
    state: s.state, stime: stime(s.stime, now, ctx.state.tz, '_'), fmri: s.fmri, nstate: '-', sta: s.state === 'online' ? 'ON' : s.state === 'disabled' ? 'DIS' : s.state === 'maintenance' ? 'MNT' : 'OFF',
    desc: s.desc, ctid: s.pid ? String(s.pid % 90 + 10) : '-', nsta: '-',
  };
  return cols.map((c) => map[c] ?? '-');
}

const HDR = { state: 'STATE', stime: 'STIME', fmri: 'FMRI', nstate: 'NSTATE', sta: 'STA', desc: 'DESC', ctid: 'CTID', nsta: 'NSTA' };

export function svcs(ctx, args) {
  const p = getopts(args, 'aHlpxvdDLoZ', 'o');
  if (p.bad) return badOpt(ctx, 'svcs', 'svcs [-aHpv] [-o col[,col ...]] [-R restarter] [-sS col[,col ...]] [-Z | -z zone] [<service> ...]\n\tsvcs -d | -D [-Hpv] [-o col[,col ...]] [-sS col[,col ...]] [-Z | -z zone] [<service>]\n\tsvcs -l <service> ...\n\tsvcs -L <service> ...\n\tsvcs -x [-v] [-Z | -z zone] [<service> ...]', p.bad, 2);
  const o = ctx.state.os;
  const now = ctx.vfs.now();
  const f = p.flags;
  let list;
  if (p.rest.length) {
    list = [];
    for (const pat of p.rest) {
      const hit = findServices(o, pat);
      if (!hit.length) return notFound(ctx, 'svcs', pat);
      for (const s of hit) if (!list.includes(s)) list.push(s);
    }
  } else if (f.has('x')) list = Object.values(o.services);
  else list = Object.values(o.services).filter((s) => f.has('a') || s.state !== 'disabled');
  if (f.has('x')) {
    const bad = list.filter((s) => s.enabled && s.state !== 'online' && s.state !== 'disabled');
    const targets = p.rest.length ? list.filter((s) => s.state !== 'online') : bad;
    for (const s of targets) {
      ctx.out(`${s.fmri} (${s.desc})\n State: ${s.state} since ${ctimeOf(s.stime, ctx.state.tz)}\nReason: ${s.reason || 'Disabled.'}\n   See: ${s.log}\nImpact: This service is not running.\n`);
      if (f.has('v')) {
        const log = (ctx.vfs.stat(s.log, '/')?.content ?? '').split('\n').filter(Boolean).slice(-3);
        if (log.length) ctx.out(log.map((l) => `\n${l}`).join('') + '\n');
      }
    }
    return 0;
  }
  if (f.has('L')) {
    for (const s of list) ctx.out(s.log + '\n');
    return 0;
  }
  if (f.has('l')) {
    for (const s of list) {
      ctx.out(`fmri         ${s.fmri}\nname         ${s.desc}\nenabled      ${s.enabled ? 'true' : 'false'}\nstate        ${s.state}\nnext_state   none\nstate_time   ${ctimeOf(s.stime, ctx.state.tz)}\nlogfile      ${s.log}\nrestarter    svc:/system/svc/restarter:default\n`);
      if (s.pid) ctx.out(`contract_id  ${s.pid % 90 + 10}\n`);
      ctx.out(`manifest     /lib/svc/manifest/${s.fmri.replace(/^svc:\//, '').replace(/:.*$/, '')}.xml\n`);
      for (const [type, , dep] of s.deps) ctx.out(`dependency   ${type}/none ${dep} (${o.services[dep]?.state ?? 'online'})\n`);
      if (s.reason) ctx.out(`reason       ${s.reason}\n`);
    }
    return 0;
  }
  if (f.has('d') || f.has('D')) {
    if (list.length !== 1) {
      ctx.err('svcs: -d/-D 에는 서비스 하나를 지정하세요\n');
      return 2;
    }
    const me = list[0];
    list = f.has('d') ? me.deps.map((d) => o.services[d[2]]).filter(Boolean) : Object.values(o.services).filter((s) => s.deps.some((d) => d[2] === me.fmri));
  }
  const cols = (p.vals.o ?? 'state,stime,fmri').split(',');
  const bad = cols.find((c) => !HDR[c]);
  if (bad) {
    ctx.err(`svcs: Unrecognized column name '${bad}'\n`);
    return 2;
  }
  list = [...list].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || a.stime - b.stime || (a.fmri < b.fmri ? -1 : 1));
  const rows = list.map((s) => row(ctx, s, cols, now));
  const w = cols.map((c, i) => Math.max(HDR[c].length, ...rows.map((r) => r[i].length)));
  const fixed = { state: 14, stime: 8 };
  const fmt = (r) => r.map((c, i) => (i === r.length - 1 ? c : pad(c, Math.max(w[i], fixed[cols[i]] ?? 0) + 1))).join('');
  if (!f.has('H')) ctx.out(fmt(cols.map((c) => HDR[c])) + '\n');
  list.forEach((s, i) => {
    ctx.out(fmt(rows[i]) + '\n');
    if (f.has('p') && s.pid) ctx.out(`${' '.repeat(15)}${pad(stime(s.stime, now, ctx.state.tz, '_'), 8)}${lpad(s.pid, 8)} ${base(s.proc.cmd)}\n`);
  });
  return 0;
}

function hasPriv(ctx, name, s) {
  if (ctx.state.user === 'root') return true;
  ctx.err(`${name}: ${s.fmri}: Permission denied.\n`);
  return false;
}

// svcadm enable -r: 의존하는 서비스를 먼저 켠다.
function enableDeps(ctx, s, seen) {
  for (const [, , dep] of s.deps) {
    const d = ctx.state.os.services[dep];
    if (!d || seen.has(dep)) continue;
    seen.add(dep);
    enableDeps(ctx, d, seen);
    if (d.state === 'disabled') startService(ctx, d);
  }
}

export function svcadm(ctx, args) {
  const p = getopts(args, 'vZ');
  if (p.bad) return badOpt(ctx, 'svcadm', 'svcadm [-v] [-Z | -z zone] <subcommand> [<args>]', p.bad, 2);
  const [sub, ...rest0] = p.rest;
  const subs = ['enable', 'disable', 'restart', 'refresh', 'clear', 'mark', 'milestone', 'delegate'];
  if (!sub || !subs.includes(sub)) {
    ctx.err(sub ? `svcadm: unknown subcommand "${sub}"\n` : 'Usage: svcadm [-v] [-Z | -z zone] <subcommand> [<args>]\n');
    return 2;
  }
  const rest = rest0.filter((a) => !/^-[rstTa]+$/.test(a));
  const o = ctx.state.os;
  if (sub === 'milestone') return 0;
  if (sub === 'mark') {
    const [kind, ...pats] = rest;
    if (!['maintenance', 'degraded', '-I', 'degrade'].includes(kind) || !pats.length) {
      ctx.err('Usage: svcadm mark [-It] <state> <service> ...\n');
      return 2;
    }
    for (const pat of pats) {
      const hit = findServices(o, pat);
      if (!hit.length) return notFound(ctx, 'svcadm', pat);
      for (const s of hit) {
        if (!hasPriv(ctx, 'svcadm', s)) return 1;
        s.state = kind === 'maintenance' ? 'maintenance' : 'degraded';
        s.stime = ctx.vfs.now();
        s.reason = 'Administrator requested.';
        s.pid = 0;
      }
    }
    return 0;
  }
  if (!rest.length) {
    ctx.err(`Usage: svcadm ${sub} [-${sub === 'enable' ? 'rst' : sub === 'disable' ? 'st' : 'T'}] <service> ...\n`);
    return 2;
  }
  let status = 0;
  for (const pat of rest) {
    const hit = findServices(o, pat);
    if (!hit.length) {
      status = notFound(ctx, 'svcadm', pat);
      continue;
    }
    for (const s of hit) {
      if (!hasPriv(ctx, 'svcadm', s)) return 1;
      if (sub === 'enable') {
        if (rest0.some((a) => /^-[a-z]*r/.test(a))) enableDeps(ctx, s, new Set([s.fmri]));
        if (s.state === 'disabled') startService(ctx, s);
        else s.enabled = true;
      } else if (sub === 'disable') {
        s.enabled = false;
        s.state = 'disabled';
        s.pid = 0;
        s.reason = '';
        s.stime = ctx.vfs.now();
        logLine(ctx, s, 'Disabled.');
      } else if (sub === 'restart') {
        if (s.state === 'online') startService(ctx, s);
      } else if (sub === 'clear') {
        if (s.state === 'maintenance' || s.state === 'degraded') startService(ctx, s);
      }
      if (p.flags.has('v')) ctx.out(`${s.fmri} ${sub === 'enable' ? 'enabled' : sub === 'disable' ? 'disabled' : sub === 'restart' ? 'restarted' : sub === 'clear' ? 'cleared' : 'refreshed'}.\n`);
    }
  }
  return status;
}

function propsOf(ctx, s) {
  const out = [['general/enabled', 'boolean', String(s.enabled)], ['general/entity_stability', 'astring', 'Unstable']];
  out.push(['restarter/state', 'astring', s.state], ['restarter/next_state', 'astring', 'none']);
  if (s.pid) out.push(['restarter/start_pid', 'count', String(s.pid)]);
  out.push(['restarter/start_method_timestamp', 'time', `${Math.floor(s.stime.getTime() / 1000)}.000000000`], ['restarter/start_method_waitstatus', 'integer', s.state === 'maintenance' ? '24576' : '0']);
  if (s.fmri.includes('network/ssh')) out.push(['config/permit_root_login', 'astring', 'false'], ['config/port', 'astring', '22']);
  for (const [k, v] of Object.entries(s.props ?? {})) {
    const i = out.findIndex((x) => x[0] === k);
    if (i >= 0) out[i] = [k, v[0], v[1]];
    else out.push([k, v[0], v[1]]);
  }
  return out;
}

export function svcprop(ctx, args) {
  const p = getopts(args, 'fnqtvaz', 'p');
  if (p.bad) return badOpt(ctx, 'svcprop', 'svcprop [-fqtv] [-C | -c | -s snapshot] [-z zone] [-p [name/]name]... {FMRI | pattern}...', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('Usage: svcprop [-fqtv] [-C | -c | -s snapshot] [-z zone] [-p [name/]name]... {FMRI | pattern}...\n');
    return 2;
  }
  let status = 0;
  const hits = [];
  for (const pat of p.rest) {
    const h = findServices(ctx.state.os, pat);
    if (!h.length) {
      ctx.err(`svcprop: Pattern '${pat}' doesn't match any entities\n`);
      status = 1;
    } else hits.push(...h);
  }
  for (const s of hits) {
    let props = propsOf(ctx, s);
    if (p.vals.p) {
      props = props.filter((x) => x[0] === p.vals.p || x[0].startsWith(p.vals.p + '/'));
      if (!props.length) {
        ctx.err(`svcprop: Couldn't find property \`${p.vals.p}' for instance \`${s.fmri}'.\n`);
        return 1;
      }
      if (props.length === 1 && props[0][0] === p.vals.p && !p.flags.has('v')) {
        ctx.out(props[0][2] + '\n');
        continue;
      }
    }
    for (const [k, t, v] of props) ctx.out(`${k} ${t} ${v}\n`);
  }
  return status;
}

export function svccfg(ctx, args) {
  const p = getopts(args, 'v', 'sf');
  if (p.bad) return badOpt(ctx, 'svccfg', 'svccfg [-v] [-s FMRI] [-f file] [subcommand]', p.bad, 2);
  const o = ctx.state.os;
  const [sub, ...rest] = p.rest;
  if (!sub) {
    ctx.err('svccfg: 대화형 모드는 이 시뮬레이터에서 지원하지 않습니다. 하위 명령을 함께 입력하세요\n');
    return 2;
  }
  if (sub === 'list') {
    const names = new Set(Object.values(o.services).map((s) => s.fmri.replace(/^svc:\//, '').replace(/:.*$/, '')));
    const pat = rest[0]?.replace(/\*/g, '');
    for (const n of [...names].sort()) if (!pat || n.includes(pat)) ctx.out(n + '\n');
    return 0;
  }
  if (!p.vals.s) {
    ctx.err(`svccfg: 이 하위 명령은 -s FMRI 가 필요합니다\n`);
    return 2;
  }
  const hit = findServices(o, p.vals.s);
  if (hit.length !== 1) {
    ctx.err(hit.length ? `svccfg: Pattern '${p.vals.s}' matched multiple instances\n` : `svccfg: Pattern '${p.vals.s}' doesn't match any instances\n`);
    return 1;
  }
  const s = hit[0];
  if (sub === 'listprop') {
    const pat = rest[0];
    for (const [k, t, v] of propsOf(ctx, s)) if (!pat || k.startsWith(pat)) ctx.out(`${pad(k, 36)}${pad(t, 10)} ${v}\n`);
    return 0;
  }
  if (sub === 'setprop') {
    if (ctx.state.user !== 'root') {
      ctx.err('svccfg: Permission denied.\n');
      return 1;
    }
    const m = /^(\S+)\s*=\s*(?:(\w+):)?\s*(.*)$/.exec(rest.join(' '));
    if (!m) {
      ctx.err('svccfg: Syntax error.\n');
      return 1;
    }
    s.props ??= {};
    s.props[m[1]] = [m[2] ?? 'astring', m[3].replace(/^"|"$/g, '')];
    return 0;
  }
  if (sub === 'delprop') {
    if (s.props) delete s.props[rest[0]];
    return 0;
  }
  if (sub === 'refresh') return 0;
  ctx.err(`svccfg: 하위 명령 "${sub}" 는 이 시뮬레이터에서 지원하지 않습니다\n`);
  return 2;
}

export function inetadm(ctx, args) {
  const p = getopts(args, 'lepd', 'ed');
  if (p.bad) return badOpt(ctx, 'inetadm', 'inetadm [-?]\n       inetadm -p\n       inetadm -l {FMRI | pattern}...\n       inetadm -e {FMRI | pattern}...\n       inetadm -d {FMRI | pattern}...', p.bad);
  const o = ctx.state.os;
  const inet = ['svc:/network/ftp:default', 'svc:/network/telnet:default'];
  const target = (pat) => inet.map((f) => o.services[f]).filter((s) => s && findServices(o, pat).includes(s));
  if (args[0] === '-e' || args[0] === '-d') {
    if (ctx.state.user !== 'root') {
      ctx.err('inetadm: Permission denied\n');
      return 1;
    }
    for (const pat of args.slice(1)) {
      const t = target(pat);
      if (!t.length) {
        ctx.err(`inetadm: No such instance: ${pat}\n`);
        return 1;
      }
      for (const s of t) {
        if (args[0] === '-e') startService(ctx, s);
        else {
          s.enabled = false;
          s.state = 'disabled';
        }
      }
    }
    return 0;
  }
  if (args[0] === '-l') {
    for (const pat of args.slice(1)) for (const s of target(pat)) ctx.out(`SCOPE    NAME=VALUE\n         name="${s.fmri.split('/').pop().split(':')[0]}"\n         endpoint_type="stream"\n         proto="tcp6"\n         isrpc=FALSE\n         wait=FALSE\n         exec="/usr/sbin/in.${s.fmri.split('/').pop().split(':')[0]}d"\n         user="root"\n`);
    return 0;
  }
  ctx.out('ENABLED   STATE          FMRI\n');
  for (const f of inet) {
    const s = o.services[f];
    ctx.out(`${pad(s.enabled ? 'enabled' : 'disabled', 9)} ${pad(s.state, 14)} ${s.fmri}\n`);
  }
  return 0;
}

export function initServiceLogs(vfs, os) {
  for (const s of Object.values(os.services)) {
    const a = dateParts(os.boot, 'Asia/Seoul');
    const hdr = `[ ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} Enabled. ]\n`;
    const extra = s.state === 'maintenance' ? `[ Dec 10 09:12:33 Executing start method ("/lib/svc/method/ntp start"). ]\n[ Dec 10 09:12:33 Method "start" exited with status 96. ]\n` : s.state === 'online' ? `[ ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} Executing start method. ]\n` : '';
    setFile(vfs, s.log, hdr + extra);
  }
}
