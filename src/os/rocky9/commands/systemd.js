import { UNITS } from '../data.js';
import { getUnit, normUnit, startUnit, stopUnit, enableUnit, disableUnit } from '../ops.js';
import { unitPath, logEvent, NET } from '../state.js';
import { strftime, ago, isRoot, pad, z2, offsetMin, zone, parts } from '../lib.js';

const AUTH = (verb, n) => `Failed to ${verb} ${n}: Interactive authentication required.\nSee system logs and 'systemctl status ${n}' for details.\n`;

function presetOf(u, s) {
  return u?.preset ?? 'disabled';
}

function subOf(s, u) {
  if (s.active) return u.oneshot ? 'exited' : 'running';
  return s.failed ? 'failed' : 'dead';
}

function statusText(ctx, n, s, u) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const sym = s.active ? '●' : s.failed ? '×' : '○';
  const stamp = (d) => strftime(d, state, '%a %Y-%m-%d %H:%M:%S %Z');
  let o = `${sym} ${n} - ${u.desc}\n`;
  if (s.enabled === 'masked') {
    o += `     Loaded: masked (Reason: Unit ${n} is masked.)\n`;
  } else o += `     Loaded: loaded (${unitPath(n)}; ${s.enabled}; preset: ${presetOf(u, s)})\n`;
  if (s.active) o += `     Active: active (${u.oneshot ? 'exited' : 'running'}) since ${stamp(s.since)}; ${ago(s.since, now)}\n`;
  else if (s.failed) o += `     Active: failed (Result: exit-code) since ${stamp(s.since)}; ${ago(s.since, now)}\n`;
  else if (s.stoppedAt) o += `     Active: inactive (dead) since ${stamp(s.stoppedAt)}; ${ago(s.stoppedAt, now)}\n`;
  else o += '     Active: inactive (dead)\n';
  const docs = u.docs ?? [];
  docs.forEach((d, i) => (o += `${i === 0 ? '       Docs: ' : '             '}${d}\n`));
  if (s.failed) {
    o += `    Process: ${s.pid} ExecStart=${u.exec ?? u.cmd} (code=exited, status=1/FAILURE)\n   Main PID: ${s.pid} (code=exited, status=1/FAILURE)\n        CPU: 18ms\n`;
  } else if (s.active && !u.oneshot) {
    const w = u.workers ?? 0;
    o += `   Main PID: ${s.pid} (${u.comm})\n      Tasks: ${1 + w} (limit: 22934)\n     Memory: ${((u.rss + w * 3000) / 1024).toFixed(1)}M\n        CPU: ${40 + (s.pid % 90)}ms\n     CGroup: /system.slice/${n}\n`;
    const procs = [[s.pid, u.cmd]];
    for (let i = 0; i < w; i++) procs.push([s.pid + 1 + i, u.workerCmd ?? u.cmd]);
    procs.forEach(([pid, cmd], i) => {
      const c = u.comm === 'sshd' ? `"sshd: ${cmd.replace(/^\/usr\/sbin\/sshd/, '/usr/sbin/sshd')}"` : cmd;
      o += `             ${i === procs.length - 1 ? '└─' : '├─'}${pid} ${c}\n`;
    });
  }
  const logs = state.os.journal.filter((e) => e.unit === n).slice(-10);
  if (logs.length) {
    o += '\n';
    for (const e of logs) o += `${strftime(e.t, state, '%b %d %H:%M:%S')} ${state.hostname} ${e.ident}[${e.pid}]: ${e.msg}\n`;
  }
  return o;
}

function table(rows, prefixes) {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, c.length)));
  return rows.map((r, k) => (prefixes?.[k] ?? '  ') + r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join(' ')).join('\n') + '\n';
}

const FIXED_TARGETS = [
  ['basic.target', 'Basic System'], ['getty.target', 'Login Prompts'], ['local-fs.target', 'Local File Systems'], ['multi-user.target', 'Multi-User System'],
  ['network.target', 'Network'], ['network-online.target', 'Network is Online'], ['sockets.target', 'Socket Units'], ['sysinit.target', 'System Initialization'], ['timers.target', 'Timer Units'],
];

function listUnits(ctx, flags) {
  const { state } = ctx;
  const typeArg = flags.type;
  const rows = [];
  const marks = [];
  const wantSvc = !typeArg || typeArg === 'service';
  const wantTgt = !typeArg || typeArg === 'target';
  if (wantSvc) {
    for (const [n, s] of Object.entries(state.os.services).sort((a, b) => a[0].localeCompare(b[0]))) {
      const u = UNITS[n];
      const sub = subOf(s, u);
      if (flags.failed && !s.failed) continue;
      if (!flags.all && !s.active && !s.failed) continue;
      if (flags.state && flags.state !== sub && flags.state !== (s.active ? 'active' : 'inactive')) continue;
      rows.push([n, 'loaded', s.active ? 'active' : s.failed ? 'failed' : 'inactive', sub, u.desc]);
      marks.push(s.failed ? '● ' : '  ');
    }
  }
  if (wantTgt && !flags.failed && !flags.state) for (const [n, d] of FIXED_TARGETS) {
    rows.push([n, 'loaded', 'active', 'active', d]);
    marks.push('  ');
  }
  rows.unshift(['UNIT', 'LOAD', 'ACTIVE', 'SUB', 'DESCRIPTION']);
  marks.unshift('  ');
  let o = table(rows, marks);
  o += `\nLOAD   = Reflects whether the unit definition was properly loaded.\nACTIVE = The high-level unit activation state, i.e. generalization of SUB.\nSUB    = The low-level unit activation state, values depend on unit type.\n`;
  const n = rows.length - 1;
  o += `\n${n} loaded units listed.${flags.all ? '' : ' Pass --all to see loaded but inactive units, too.'}\nTo show all installed unit files use 'systemctl list-unit-files'.\n`;
  if (n === 0 && flags.failed) o = o.replace(/\nLOAD[\s\S]*units listed\.\n[^\n]*\n/, '\n0 loaded units listed.\n');
  return o;
}

function listUnitFiles(ctx) {
  const { state } = ctx;
  const rows = [['UNIT FILE', 'STATE', 'PRESET']];
  for (const [n, s] of Object.entries(state.os.services).sort((a, b) => a[0].localeCompare(b[0]))) rows.push([n, s.enabled, presetOf(UNITS[n], s)]);
  for (const t of ['multi-user.target', 'graphical.target', 'network.target', 'rescue.target', 'reboot.target', 'poweroff.target']) rows.push([t, t === 'multi-user.target' || t === 'graphical.target' ? 'static' : 'static', '-']);
  rows.sort((a, b) => (a[0] === 'UNIT FILE' ? -1 : b[0] === 'UNIT FILE' ? 1 : a[0].localeCompare(b[0])));
  return `${table(rows, rows.map(() => '').map(() => ''))}\n${rows.length - 1} unit files listed.\n`;
}

function parseCtl(args) {
  const f = { rest: [], now: false, quiet: false, all: false, type: null, state: null, failed: false, props: null, value: false, noPager: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--now') f.now = true;
    else if (a === '-q' || a === '--quiet') f.quiet = true;
    else if (a === '-a' || a === '--all') f.all = true;
    else if (a === '--failed') f.failed = true;
    else if (a === '--no-pager' || a === '-l' || a === '--full' || a === '--no-legend' || a === '--no-ask-password') f.noPager = true;
    else if (a === '--value') f.value = true;
    else if (a === '-t' || a === '--type') f.type = args[++i];
    else if (a.startsWith('--type=')) f.type = a.slice(7);
    else if (a === '--state') f.state = args[++i];
    else if (a.startsWith('--state=')) f.state = a.slice(8);
    else if (a === '-p' || a === '--property') f.props = (args[++i] ?? '').split(',');
    else if (a.startsWith('--property=')) f.props = a.slice(11).split(',');
    else if (a.startsWith('-') && a.length > 1) f.bad = f.bad ?? a;
    else f.rest.push(a);
  }
  return f;
}

export async function systemctl(ctx, args) {
  const f = parseCtl(args);
  const { state, vfs } = ctx;
  if (f.bad) {
    ctx.err(`systemctl: unrecognized option '${f.bad}'\n`);
    return 1;
  }
  let verb = f.rest.shift();
  if (f.failed && !verb) verb = 'list-units';
  if (!verb) verb = 'list-units';
  const names = f.rest;
  const root = isRoot(ctx);
  const notFound = (n) => `Unit ${normUnit(n)} could not be found.\n`;
  switch (verb) {
    case 'list-units':
      ctx.out(listUnits(ctx, f));
      return 0;
    case 'list-unit-files':
      ctx.out(listUnitFiles(ctx));
      return 0;
    case 'status': {
      if (!names.length) {
        ctx.err('Failed to get properties: 시뮬레이터는 전체 시스템 status를 지원하지 않습니다\n');
        return 1;
      }
      let st = 0;
      names.forEach((n, i) => {
        const g = getUnit(state, n);
        if (!g) {
          ctx.err(notFound(n));
          st = 4;
          return;
        }
        if (i) ctx.out('\n');
        ctx.out(statusText(ctx, g.name, g.s, g.u));
        if (!g.s.active) st = g.s.failed ? 3 : 3;
      });
      return st;
    }
    case 'is-active': {
      let any = false;
      for (const n of names) {
        const g = getUnit(state, n);
        const v = !g ? 'inactive' : g.s.active ? 'active' : g.s.failed ? 'failed' : 'inactive';
        if (!f.quiet) ctx.out(v + '\n');
        if (v === 'active') any = true;
      }
      return any ? 0 : 3;
    }
    case 'is-failed': {
      let any = false;
      for (const n of names) {
        const g = getUnit(state, n);
        const v = !g ? 'inactive' : g.s.failed ? 'failed' : g.s.active ? 'active' : 'inactive';
        if (!f.quiet) ctx.out(v + '\n');
        if (v === 'failed') any = true;
      }
      return any ? 0 : 1;
    }
    case 'is-enabled': {
      let st = 1;
      for (const n of names) {
        const g = getUnit(state, n);
        if (!g) {
          ctx.err(`Failed to get unit file state for ${normUnit(n)}: No such file or directory\n`);
          continue;
        }
        if (!f.quiet) ctx.out(g.s.enabled + '\n');
        if (g.s.enabled === 'enabled' || g.s.enabled === 'static') st = 0;
      }
      return st;
    }
    case 'start':
    case 'stop':
    case 'restart':
    case 'reload':
    case 'try-restart':
    case 'reload-or-restart': {
      if (!names.length) {
        ctx.err('Too few arguments.\n');
        return 1;
      }
      let st = 0;
      for (const n of names) {
        const g = getUnit(state, n);
        if (!root) {
          ctx.err(AUTH(verb === 'stop' ? 'stop' : verb === 'start' ? 'start' : verb, normUnit(n)));
          return 1;
        }
        if (!g) {
          ctx.err(`Failed to ${verb} ${normUnit(n)}: Unit ${normUnit(n)} not found.\n`);
          st = 5;
          continue;
        }
        let r;
        if (verb === 'stop') r = stopUnit(ctx, g.name);
        else if (verb === 'start') r = startUnit(ctx, g.name);
        else if (verb === 'reload') {
          if (!g.s.active) {
            ctx.err(`Failed to reload ${g.name}: Job type reload is not applicable for unit ${g.name}.\n`);
            st = 1;
            continue;
          }
          logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Reloading ${g.u.desc}...`, unit: g.name });
          logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Reloaded ${g.u.desc}.`, unit: g.name });
          r = { ok: true };
        } else if (verb === 'try-restart' && !g.s.active) r = { ok: true };
        else {
          stopUnit(ctx, g.name);
          r = startUnit(ctx, g.name);
        }
        if (!r.ok) {
          ctx.err(r.err);
          st = r.code ?? 1;
        }
      }
      return st;
    }
    case 'enable':
    case 'disable': {
      if (!names.length) {
        ctx.err('Too few arguments.\n');
        return 1;
      }
      if (!root) {
        ctx.err(`Failed to ${verb} unit: Interactive authentication required.\n`);
        return 1;
      }
      let st = 0;
      for (const n of names) {
        const g = getUnit(state, n);
        if (!g) {
          ctx.err(`Failed to ${verb} unit: Unit file ${normUnit(n)} does not exist.\n`);
          st = 1;
          continue;
        }
        const r = verb === 'enable' ? enableUnit(ctx, g.name) : disableUnit(ctx, g.name);
        if (!r.ok) {
          ctx.err(r.err ?? '');
          st = 1;
          continue;
        }
        if (!f.quiet) ctx.out(r.out);
        if (f.now) {
          const r2 = verb === 'enable' ? startUnit(ctx, g.name) : stopUnit(ctx, g.name);
          if (!r2.ok) {
            ctx.err(r2.err);
            st = 1;
          }
        }
      }
      return st;
    }
    case 'mask':
    case 'unmask': {
      if (!root) {
        ctx.err(`Failed to ${verb} unit: Interactive authentication required.\n`);
        return 1;
      }
      for (const n of names) {
        const g = getUnit(state, n);
        if (!g) {
          ctx.err(`Failed to ${verb} unit: Unit file ${normUnit(n)} does not exist.\n`);
          return 1;
        }
        const link = `/etc/systemd/system/${g.name}`;
        if (verb === 'mask') {
          if (g.s.enabled === 'enabled') disableUnit(ctx, g.name);
          g.s.previous = g.s.enabled;
          g.s.enabled = 'masked';
          if (!vfs.stat(link, '/', false)) vfs.symlink(link, '/dev/null');
          ctx.out(`Created symlink ${link} → /dev/null.\n`);
        } else if (g.s.enabled === 'masked') {
          g.s.enabled = g.s.previous === 'enabled' ? 'disabled' : g.s.previous ?? 'disabled';
          if (vfs.stat(link, '/', false)) vfs.remove(link, '/');
          ctx.out(`Removed "${link}".\n`);
        }
      }
      return 0;
    }
    case 'daemon-reload':
    case 'daemon-reexec':
    case 'reset-failed':
      if (!root) {
        ctx.err(`Failed to ${verb === 'reset-failed' ? 'reset failed state of units' : 'reload daemon'}: Interactive authentication required.\n`);
        return 1;
      }
      if (verb === 'reset-failed') for (const s of Object.values(state.os.services)) s.failed = false;
      return 0;
    case 'get-default':
      ctx.out(state.os.defaultTarget + '\n');
      return 0;
    case 'set-default': {
      const t = names[0];
      if (!root) {
        ctx.err('Failed to set default target: Interactive authentication required.\n');
        return 1;
      }
      if (!['multi-user.target', 'graphical.target', 'rescue.target'].includes(t)) {
        ctx.err(`Failed to set default target: Unit file ${t ?? ''} does not exist.\n`);
        return 1;
      }
      ctx.out(`Removed "/etc/systemd/system/default.target".\nCreated symlink /etc/systemd/system/default.target → /usr/lib/systemd/system/${t}.\n`);
      state.os.defaultTarget = t;
      return 0;
    }
    case 'is-system-running':
      ctx.out('running\n');
      return 0;
    case 'show': {
      let st = 0;
      for (const n of names) {
        const g = getUnit(state, n);
        if (!g) {
          ctx.err(`Unit ${normUnit(n)} could not be found.\n`);
          st = 1;
          continue;
        }
        const P = {
          Id: g.name, Names: g.name, Description: g.u.desc, LoadState: g.s.enabled === 'masked' ? 'masked' : 'loaded', ActiveState: g.s.active ? 'active' : g.s.failed ? 'failed' : 'inactive', SubState: subOf(g.s, g.u),
          UnitFileState: g.s.enabled, MainPID: g.s.active ? g.s.pid : 0, FragmentPath: unitPath(g.name), ExecMainStartTimestamp: g.s.active ? strftime(g.s.since, state, '%a %Y-%m-%d %H:%M:%S %Z') : '',
        };
        const keys = f.props ?? Object.keys(P);
        for (const k of keys) if (k in P) ctx.out(f.value ? `${P[k]}\n` : `${k}=${P[k]}\n`);
      }
      return st;
    }
    default:
      ctx.err(`Unknown command verb ${verb}.\n`);
      return 1;
  }
}

// ---------- journalctl ----------
const PRIOS = { emerg: 0, alert: 1, crit: 2, err: 3, warning: 4, notice: 5, info: 6, debug: 7 };

function parseWhen(str, ctx) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const s = str.trim();
  const p = parts(now, state.tz);
  const off = offsetMin(now, state.tz);
  const local = (Y, M, D, h = 0, m = 0, sec = 0) => new Date(Date.UTC(Y, M - 1, D, h, m, sec) - off * 60000);
  if (s === 'now') return now;
  if (s === 'today') return local(p.Y, p.M, p.D);
  if (s === 'yesterday') return local(p.Y, p.M, p.D - 1);
  if (s === 'tomorrow') return local(p.Y, p.M, p.D + 1);
  let m = s.match(/^(\d+)\s*(s|sec|second|seconds|min|minute|minutes|h|hour|hours|d|day|days)\s+ago$/);
  if (!m) m = s.match(/^-(\d+)\s*(s|min|h|d)$/);
  if (m) {
    const n = Number(m[1]);
    const u = m[2][0] === 's' ? 1 : m[2].startsWith('m') ? 60 : m[2][0] === 'h' ? 3600 : 86400;
    return new Date(now.getTime() - n * u * 1000);
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) return local(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  m = s.match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (m) return local(p.Y, p.M, p.D, +m[1], +m[2], +(m[3] ?? 0));
  return null;
}

export function journalctl(ctx, args) {
  const { state } = ctx;
  const o = { units: [], n: null, since: null, until: null, prio: null, kernel: false, reverse: false, fmt: 'short', ident: [], follow: false, boot: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const val = () => (a.includes('=') ? a.slice(a.indexOf('=') + 1) : args[++i]);
    if (a === '-u' || a === '--unit' || a.startsWith('--unit=')) o.units.push(normUnit(val()));
    else if (/^-u./.test(a)) o.units.push(normUnit(a.slice(2)));
    else if (a === '-n' || a === '--lines' || a.startsWith('--lines=')) o.n = Number(val());
    else if (/^-n\d+$/.test(a)) o.n = Number(a.slice(2));
    else if (a === '-p' || a === '--priority' || a.startsWith('--priority=')) o.prio = val();
    else if (a === '--since' || a === '-S' || a.startsWith('--since=')) o.since = val();
    else if (a === '--until' || a === '-U' || a.startsWith('--until=')) o.until = val();
    else if (a === '-o' || a === '--output' || a.startsWith('--output=')) o.fmt = val();
    else if (a === '-t' || a === '--identifier' || a.startsWith('--identifier=')) o.ident.push(val());
    else if (a === '-k' || a === '--dmesg') o.kernel = true;
    else if (a === '-r' || a === '--reverse') o.reverse = true;
    else if (a === '-f' || a === '--follow') o.follow = true;
    else if (a === '-b' || a === '--boot') o.boot = true;
    else if (['--no-pager', '-x', '-e', '-q', '--quiet', '-xe', '-ex', '-l', '--full', '-a', '--all'].includes(a)) {
      if (a.includes('e') && a.startsWith('-') && !a.startsWith('--') && o.n === null) o.endMode = true;
    } else if (a === '--disk-usage') {
      ctx.out('Archived and active journals take up 24.0M in the file system.\n');
      return 0;
    } else if (a === '--list-boots') {
      ctx.out(`IDX BOOT ID                          FIRST ENTRY                  LAST ENTRY\n  0 ${state.os.bootId} ${strftime(state.os.boot, state, '%a %Y-%m-%d %H:%M:%S %Z')}—${strftime(ctx.vfs.now(), state, '%a %Y-%m-%d %H:%M:%S %Z')}\n`);
      return 0;
    } else {
      ctx.err(`journalctl: unrecognized option '${a}'\n`);
      return 1;
    }
  }
  let list = state.os.journal.filter((e) => !(e.t > ctx.vfs.now()));
  if (o.units.length) list = list.filter((e) => o.units.includes(e.unit));
  if (o.ident.length) list = list.filter((e) => o.ident.includes(e.ident));
  if (o.kernel) list = list.filter((e) => e.kernel);
  if (o.prio !== null) {
    const hi = Number(o.prio in PRIOS ? PRIOS[o.prio] : o.prio);
    if (Number.isNaN(hi)) {
      ctx.err(`Failed to parse priority: ${o.prio}\n`);
      return 1;
    }
    list = list.filter((e) => e.prio <= hi);
  }
  if (o.since) {
    const d = parseWhen(o.since, ctx);
    if (!d) {
      ctx.err(`Failed to parse timestamp: ${o.since}\n`);
      return 1;
    }
    list = list.filter((e) => e.t >= d);
  }
  if (o.until) {
    const d = parseWhen(o.until, ctx);
    if (!d) {
      ctx.err(`Failed to parse timestamp: ${o.until}\n`);
      return 1;
    }
    list = list.filter((e) => e.t <= d);
  }
  list = list.slice().sort((a, b) => a.t - b.t);
  if (o.follow && o.n === null) o.n = 10;
  if (o.n !== null) list = o.n === 0 ? [] : list.slice(-o.n);
  if (o.reverse) list.reverse();
  if (!list.length) {
    ctx.out('-- No entries --\n');
    return 0;
  }
  const fmtLine = (e) => {
    if (o.fmt === 'cat') return e.msg;
    const who = `${e.ident}${e.pid ? `[${e.pid}]` : ''}`;
    if (o.fmt === 'short-iso') return `${strftime(e.t, state, '%Y-%m-%dT%H:%M:%S%z')} ${state.hostname} ${who}: ${e.msg}`;
    return `${strftime(e.t, state, '%b %d %H:%M:%S')} ${state.hostname} ${who}: ${e.msg}`;
  };
  ctx.out(list.map((e) => fmtLine(e) + '\n').join(''));
  return 0;
}

// ---------- hostnamectl / timedatectl ----------
export function hostnamectl(ctx, args) {
  const { state, vfs, profile } = ctx;
  const verb = args.find((a) => !a.startsWith('-')) ?? 'status';
  if (verb === 'hostname') {
    ctx.out(state.hostname + '\n');
    return 0;
  }
  if (verb === 'set-hostname') {
    const name = args[args.indexOf('set-hostname') + 1];
    if (!isRoot(ctx)) {
      ctx.err('Could not set static hostname: Interactive authentication required.\n');
      return 1;
    }
    if (!name) {
      ctx.err('Too few arguments.\n');
      return 1;
    }
    if (!/^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(name) || name.length > 64) {
      ctx.err(`Failed to set hostname: Invalid hostname '${name}'\n`);
      return 1;
    }
    vfs.writeFile('/etc/hostname', '/', name + '\n');
    state.hostname = name;
    logEvent(state, vfs, { ident: 'systemd-hostnamed', pid: 1610, msg: `Changed static host name to '${name}'`, file: 'messages' });
    return 0;
  }
  if (verb === 'status') {
    const rows = [
      ['Static hostname', state.hostname], ['Icon name', 'computer-vm'], ['Chassis', 'vm 🖴'], ['Machine ID', state.os.machineId], ['Boot ID', state.os.bootId], ['Virtualization', 'vmware'],
      ['Operating System', `Rocky Linux ${profile.label.replace('Rocky Linux ', '')} (Blue Onyx)`], ['CPE OS Name', 'cpe:/o:rocky:rocky:9::baseos'], ['Kernel', `Linux ${profile.uname.release}`], ['Architecture', 'x86-64'],
      ['Hardware Vendor', 'VMware, Inc.'], ['Hardware Model', 'VMware Virtual Platform'], ['Firmware Version', '6.00'],
    ];
    const w = Math.max(...rows.map((r) => r[0].length));
    ctx.out(rows.map(([k, v]) => `${k.padStart(w + 1)}: ${v}\n`).join(''));
    return 0;
  }
  ctx.err(`Unknown command verb ${verb}.\n`);
  return 1;
}

export function timedatectl(ctx, args) {
  const { state, vfs } = ctx;
  const verb = args.find((a) => !a.startsWith('-')) ?? 'status';
  const now = vfs.now();
  if (verb === 'status' || verb === 'show') {
    const z = zone(state);
    const off = offsetMin(now, state.tz);
    const offs = `${off < 0 ? '-' : '+'}${z2(Math.floor(Math.abs(off) / 60))}${z2(Math.abs(off) % 60)}`;
    const ntpOn = state.os.ntp && state.os.services['chronyd.service']?.active;
    const rows = [
      ['Local time', strftime(now, state, '%a %Y-%m-%d %H:%M:%S %Z')], ['Universal time', strftime(now, state, '%a %Y-%m-%d %H:%M:%S UTC', true)], ['RTC time', strftime(now, state, '%a %Y-%m-%d %H:%M:%S', true)],
      ['Time zone', `${state.tz} (${z.abbr}, ${offs})`], ['System clock synchronized', ntpOn ? 'yes' : 'no'], ['NTP service', ntpOn ? 'active' : 'inactive'], ['RTC in local TZ', 'no'],
    ];
    const w = Math.max(...rows.map((r) => r[0].length));
    ctx.out(rows.map(([k, v]) => `${k.padStart(w + 1)}: ${v}\n`).join(''));
    return 0;
  }
  if (verb === 'list-timezones') {
    ctx.out(Intl.supportedValuesOf('timeZone').join('\n') + '\n');
    return 0;
  }
  if (['set-timezone', 'set-ntp', 'set-local-rtc'].includes(verb)) {
    if (!isRoot(ctx)) {
      ctx.err(`Failed to ${verb === 'set-timezone' ? 'set time zone' : 'set ntp'}: Interactive authentication required.\n`);
      return 1;
    }
    const v = args[args.indexOf(verb) + 1];
    if (verb === 'set-timezone') {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: v });
      } catch {
        ctx.err(`Failed to set time zone: Invalid time zone '${v}'\n`);
        return 1;
      }
      state.tz = v;
      if (vfs.stat('/etc/localtime', '/', false)) vfs.remove('/etc/localtime', '/');
      vfs.symlink('/etc/localtime', `../usr/share/zoneinfo/${v}`);
      return 0;
    }
    if (verb === 'set-ntp') {
      if (!['true', 'false', 'yes', 'no', '1', '0'].includes(v)) {
        ctx.err(`Failed to parse NTP setting: ${v ?? ''}\n`);
        return 1;
      }
      state.os.ntp = ['true', 'yes', '1'].includes(v);
      return 0;
    }
    return 0;
  }
  ctx.err(`Unknown command verb ${verb}.\n`);
  return 1;
}

export function chronyc(ctx, args) {
  const { state } = ctx;
  const up = state.os.services['chronyd.service']?.active;
  if (!up) {
    ctx.err('506 Cannot talk to daemon\n');
    return 1;
  }
  const verb = args[0] ?? '';
  if (verb === 'tracking') {
    ctx.out(`Reference ID    : C0A80A01 (${NET.gw})\nStratum         : 3\nRef time (UTC)  : ${strftime(new Date(ctx.vfs.now() - 120000), state, '%a %b %d %H:%M:%S %Y', true)}\nSystem time     : 0.000012345 seconds fast of NTP time\nLast offset     : +0.000008123 seconds\nRMS offset      : 0.000021456 seconds\nFrequency       : 12.345 ppm slow\nResidual freq   : +0.001 ppm\nSkew            : 0.123 ppm\nRoot delay      : 0.012345678 seconds\nRoot dispersion : 0.000456789 seconds\nUpdate interval : 64.2 seconds\nLeap status     : Normal\n`);
    return 0;
  }
  if (verb === 'sources') {
    ctx.out(`MS Name/IP address         Stratum Poll Reach LastRx Last sample               \n===============================================================================\n^* ${pad(NET.gw, 25)}       2   6   377    41   +123us[ +145us] +/-   12ms\n`);
    return 0;
  }
  ctx.err('chronyc: 이 하위 명령은 시뮬레이터가 아직 지원하지 않습니다\n');
  return 1;
}
