// systemctl, journalctl, service, hostnamectl, timedatectl, dmesg, loginctl, systemd-analyze
import { isRoot, inGroup, stamp, iso, isoDay, clock, longStamp, ago, logEvent, tzAbbr, tzOffset, validTz, parts, table } from '../lib.js';
import { KERNEL_LOG } from '../kernel.js';
import { startUnit, stopUnit } from './pkg.js';
import { parseDate } from './core.js';
import { reboot, poweroff } from './ops.js';

const ALIAS = { sshd: 'ssh', 'ssh.service': 'ssh' };
const norm = (n) => {
  const b = n.replace(/\.service$/, '');
  return ALIAS[b] ?? b;
};
const base = (cmd) => (cmd ? cmd.split(' ')[0].split('/').pop().replace(/^@/, '').replace(/:$/, '') : '');

// polkit 인증 흉내. sudo 그룹이면 비밀번호 확인 후 진행
async function polkit(ctx, action, text) {
  const { state } = ctx;
  if (isRoot(ctx)) return true;
  const u = state.users[state.user];
  const gecos = state.os.userinfo[state.user]?.gecos || state.user;
  ctx.out(`==== AUTHENTICATING FOR ${action} ====\n${text}\nAuthenticating as: ${gecos} (${state.user})\n`);
  const pw = await ctx.ask('Password: ');
  const stored = state.os.passwords[state.user];
  const ok = u.groups.includes('sudo') && stored !== undefined && (stored === null || stored === pw);
  if (!ok) {
    ctx.out('polkit-agent-helper-1: pam_authenticate failed: Authentication failure\n==== AUTHENTICATION FAILED ====\n');
    return false;
  }
  ctx.out('==== AUTHENTICATION COMPLETE ====\n');
  return true;
}

function getUnit(state, name) {
  return state.os.services[norm(name)] ?? null;
}

const enabledText = (sv) => (sv.masked ? 'masked' : sv.enabled === null ? 'static' : sv.enabled ? 'enabled' : 'disabled');

function statusText(ctx, sv, opts) {
  const { state, vfs } = ctx;
  const color = ctx.isTty;
  const now = vfs.now().getTime();
  const tz = state.tz;
  const since = sv.since ?? state.os.boot.getTime() + 11000;
  const dot = sv.active === 'active' ? (color ? '\x1b[0;1;32m●\x1b[0m' : '●') : sv.active === 'failed' ? (color ? '\x1b[0;1;31m×\x1b[0m' : '×') : '○';
  const abbr = tzAbbr(new Date(since), tz);
  const st = (t) => (color && sv.active === 'active' ? `\x1b[0;1;32m${t}\x1b[0m` : t);
  const loaded = sv.masked ? `masked (Reason: Unit ${sv.unit}.service is masked.)` : sv.enabled === null ? `loaded (${sv.file}; static)` : `loaded (${sv.file}; ${enabledText(sv)}; preset: ${sv.preset})`;
  let active;
  if (sv.masked) active = 'inactive (dead)';
  else if (sv.active === 'active') active = `${st(`active (${sv.sub})`)} since ${parts(new Date(since), tz).wd} ${iso(new Date(since), tz)} ${abbr}; ${ago(now - since)}`;
  else if (sv.active === 'failed') active = `failed (Result: exit-code) since ${parts(new Date(since), tz).wd} ${iso(new Date(since), tz)} ${abbr}; ${ago(now - since)}`;
  else active = `inactive (dead)${sv.since ? ` since ${parts(new Date(since), tz).wd} ${iso(new Date(since), tz)} ${abbr}; ${ago(now - since)}` : ''}`;
  const L = [`${dot} ${sv.unit}.service - ${sv.desc}`, `     Loaded: ${loaded}`, `     Active: ${active}`];
  if (sv.trig && sv.active === 'active') L.push(`TriggeredBy: ● ${sv.trig}`);
  if (sv.docs?.length && !sv.masked) {
    L.push(`       Docs: ${sv.docs[0]}`);
    for (const d of sv.docs.slice(1)) L.push(`             ${d}`);
  }
  if (sv.active === 'active' && sv.pid) {
    if (sv.before) L.push(`    Process: ${sv.pid - 3} ${sv.before.replace(/^ExecStartPre=/, 'ExecStartPre=')} (code=exited, status=0/SUCCESS)`);
    L.push(`   Main PID: ${sv.pid} (${base(sv.cmd)})`);
    L.push(`      Tasks: ${sv.tasks} (limit: 2271)`);
    L.push(`     Memory: ${sv.mem} (peak: ${sv.mem})`);
    L.push(`        CPU: ${20 + (sv.pid % 90)}ms`);
    L.push(`     CGroup: /system.slice/${sv.unit}.service`);
    L.push(`             └─${sv.pid} ${sv.cmd.includes(' ') ? `"${sv.cmd}"` : sv.cmd}`);
  }
  let out = L.join('\n') + '\n';
  const n = opts.lines ?? 10;
  const ent = state.os.journal.filter((e) => e.unit === `${sv.unit}.service`).slice(-n);
  if (ent.length) out += '\n' + ent.map((e) => `${stamp(new Date(e.t), tz)} ${state.hostname} ${e.ident}${e.pid ? `[${e.pid}]` : ''}: ${e.msg}`).join('\n') + '\n';
  return out;
}

function notFoundUnit(ctx, n) {
  ctx.err(`Unit ${n.replace(/\.service$/, '')}.service could not be found.\n`);
}

const VERB_TEXT = { start: 'start', stop: 'stop', restart: 'restart', reload: 'reload', 'try-restart': 'restart', 'reload-or-restart': 'restart' };

export async function systemctl(ctx, args) {
  const { state } = ctx;
  const flags = new Set();
  const pos = [];
  const opt = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n' || a === '--lines') opt.lines = Number(args[++i]);
    else if (a.startsWith('--lines=')) opt.lines = Number(a.slice(8));
    else if (a === '-p' || a === '--property') (opt.props ??= []).push(...args[++i].split(','));
    else if (a.startsWith('--property=')) (opt.props ??= []).push(...a.slice(11).split(','));
    else if (a === '-t') opt.type = args[++i];
    else if (a.startsWith('--type=')) opt.type = a.slice(7);
    else if (a.startsWith('--state=')) opt.stateF = a.slice(8);
    else if (a.startsWith('--') || (a.startsWith('-') && a.length > 1)) flags.add(a.replace(/^-+/, ''));
    else pos.push(a);
  }
  if (flags.has('failed')) pos.unshift('list-units', '--failed');
  const [cmd, ...units] = pos;
  if (flags.has('failed') && cmd === 'list-units') opt.stateF = 'failed';
  if (flags.has('version')) {
    ctx.out('systemd 255 (255.4-1ubuntu8)\n+PAM +AUDIT +SELINUX +APPARMOR +IMA +SMACK +SECCOMP +GCRYPT -GNUTLS +OPENSSL +ACL +BLKID +CURL +ELFUTILS +FIDO2 +IDN2 -IDN +IPTC +KMOD +LIBCRYPTSETUP +LIBFDISK +PCRE2 -PWQUALITY +P11KIT +QRENCODE +TPM2 +BZIP2 +LZ4 +XZ +ZLIB +ZSTD -BPF_FRAMEWORK -XKBCOMMON +UTMP +SYSVINIT default-hierarchy=unified\n');
    return 0;
  }
  const svcs = state.os.services;
  switch (cmd) {
    case undefined:
    case 'list-units': {
      let list = Object.values(svcs);
      const all = flags.has('all') || flags.has('a');
      if (opt.stateF === 'failed') list = list.filter((s) => s.active === 'failed');
      else if (opt.stateF) list = list.filter((s) => s.active === opt.stateF || s.sub === opt.stateF);
      else if (!all) list = list.filter((s) => s.active === 'active' || s.active === 'failed');
      if (opt.type && opt.type !== 'service') list = [];
      list.sort((a, b) => (a.unit < b.unit ? -1 : 1));
      const rows = list.map((s) => [s.unit + '.service', 'loaded', s.active, s.sub, s.desc]);
      const w = [Math.max(4, ...rows.map((r) => r[0].length)), 6, 6, 7];
      const mark = (s) => (s.active === 'failed' ? '●' : ' ');
      ctx.out(`  ${'UNIT'.padEnd(w[0])} ${'LOAD'.padEnd(w[1])} ${'ACTIVE'.padEnd(w[2])} ${'SUB'.padEnd(w[3])} DESCRIPTION\n`);
      list.forEach((s, i) => ctx.out(`${mark(s)} ${rows[i][0].padEnd(w[0])} ${rows[i][1].padEnd(w[1])} ${rows[i][2].padEnd(w[2])} ${rows[i][3].padEnd(w[3])} ${rows[i][4]}\n`));
      if (!flags.has('no-legend')) {
        if (rows.length) ctx.out('\nLegend: LOAD   → Reflects whether the unit definition was properly loaded.\n        ACTIVE → The high-level unit activation state, i.e. generalization of SUB.\n        SUB    → The low-level unit activation state, values depend on unit type.\n');
        ctx.out(`\n${rows.length} loaded units listed.${all || opt.stateF ? '' : ' Pass --all to see loaded but inactive units, too.'}\n${all || opt.stateF ? '' : "To show all installed unit files use 'systemctl list-unit-files'.\n"}`.replace(/^\n(?=0 loaded)/, ''));
      }
      return 0;
    }
    case 'list-unit-files': {
      const list = Object.values(svcs).filter((s) => !opt.stateF || enabledText(s) === opt.stateF).sort((a, b) => (a.unit < b.unit ? -1 : 1));
      ctx.out(table([{ h: 'UNIT FILE' }, { h: 'STATE', min: 8 }, { h: 'PRESET' }], list.map((s) => [`${s.unit}.service`, enabledText(s), s.enabled === null ? '-' : s.preset]), { sep: ' ' }));
      ctx.out(`\n${list.length} unit files listed.\n`);
      return 0;
    }
    case 'get-default':
      ctx.out('multi-user.target\n');
      return 0;
    case 'is-system-running':
      ctx.out('running\n');
      return 0;
    case 'daemon-reload':
      if (!(await polkit(ctx, 'org.freedesktop.systemd1.reload-daemon', 'Authentication is required to reload the systemd state.'))) {
        ctx.err('Failed to reload daemon: Access denied\n');
        return 1;
      }
      return 0;
    case 'reboot':
      return reboot(ctx);
    case 'poweroff':
    case 'halt':
      return poweroff(ctx);
    default:
  }
  if (!units.length) {
    ctx.err(cmd === 'status' ? '' : 'Too few arguments.\n');
    if (cmd === 'status') {
      ctx.out(`● ${state.hostname}\n    State: running\n    Units: ${Object.keys(svcs).length + 120} loaded (incl. loaded aliases)\n     Jobs: 0 queued\n   Failed: ${Object.values(svcs).filter((s) => s.active === 'failed').length} units\n    Since: ${longStamp(state.os.boot, state.tz)}; ${ago(ctx.vfs.now() - state.os.boot)}\n  systemd: 255.4-1ubuntu8\n   CGroup: /\n`);
      return 0;
    }
    return 1;
  }
  let st = 0;
  switch (cmd) {
    case 'status':
      for (const u of units) {
        const sv = getUnit(state, u);
        if (!sv) {
          notFoundUnit(ctx, u);
          st = 4;
          continue;
        }
        ctx.out(statusText(ctx, sv, opt));
        if (sv.active !== 'active') st = 3;
        if (!inGroup(state, state.user, 'adm') && !isRoot(ctx)) ctx.out('Warning: some journal files were not opened due to insufficient permissions.\n');
      }
      return st;
    case 'is-active':
      for (const u of units) {
        const sv = getUnit(state, u);
        const s = sv ? sv.active : 'inactive';
        if (!flags.has('quiet') && !flags.has('q')) ctx.out(`${s}\n`);
        if (s !== 'active') st = 3;
      }
      return st;
    case 'is-failed':
      for (const u of units) {
        const sv = getUnit(state, u);
        const s = sv ? sv.active : 'inactive';
        if (!flags.has('quiet') && !flags.has('q')) ctx.out(`${s}\n`);
        if (s !== 'failed') st = 1;
      }
      return st;
    case 'is-enabled':
      for (const u of units) {
        const sv = getUnit(state, u);
        if (!sv) {
          ctx.err(`Failed to get unit file state for ${norm(u)}.service: No such file or directory\n`);
          st = 1;
          continue;
        }
        if (!flags.has('quiet') && !flags.has('q')) ctx.out(`${enabledText(sv)}\n`);
        if (!sv.masked && sv.enabled === false) st = 1;
        if (sv.masked) st = 1;
      }
      return st;
    case 'show':
      for (const u of units) {
        const sv = getUnit(state, u);
        const props = {
          Id: sv ? `${sv.unit}.service` : `${norm(u)}.service`, Names: sv ? `${sv.unit}.service` : `${norm(u)}.service`, LoadState: sv ? (sv.masked ? 'masked' : 'loaded') : 'not-found',
          ActiveState: sv ? sv.active : 'inactive', SubState: sv ? sv.sub : 'dead', MainPID: sv?.pid ?? 0, ExecMainPID: sv?.pid ?? 0, Description: sv?.desc ?? `${norm(u)}.service`,
          UnitFileState: sv ? enabledText(sv) : '', FragmentPath: sv?.file ?? '', Type: sv?.oneshot ? 'oneshot' : 'simple',
        };
        const keys = opt.props ?? Object.keys(props);
        for (const k of keys) if (k in props) ctx.out(flags.has('value') ? `${props[k]}\n` : `${k}=${props[k]}\n`);
      }
      return 0;
    case 'cat':
      for (const u of units) {
        const sv = getUnit(state, u);
        if (!sv) {
          ctx.err(`No files found for ${norm(u)}.service.\n`);
          st = 1;
          continue;
        }
        ctx.out(`# ${sv.file}\n[Unit]\nDescription=${sv.desc}\nAfter=network.target\n\n[Service]\nExecStart=${sv.cmd ?? '/bin/true'}\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n`);
      }
      return st;
    default:
  }
  const control = ['start', 'stop', 'restart', 'reload', 'try-restart', 'reload-or-restart', 'enable', 'disable', 'mask', 'unmask'];
  if (!control.includes(cmd)) {
    ctx.err(`Unknown command verb ${cmd}.\n`);
    return 1;
  }
  const unitFiles = ['enable', 'disable', 'mask', 'unmask'].includes(cmd);
  for (const u of units) {
    const sv = getUnit(state, u);
    if (!sv) {
      ctx.err(unitFiles ? `Failed to ${cmd} unit: Unit file ${norm(u)}.service does not exist.\n` : `Failed to ${cmd} ${norm(u)}.service: Unit ${norm(u)}.service not found.\n`);
      st = 5;
      continue;
    }
    if (!isRoot(ctx)) {
      const ok = unitFiles
        ? await polkit(ctx, 'org.freedesktop.systemd1.manage-unit-files', 'Authentication is required to manage system service or unit files.')
        : await polkit(ctx, 'org.freedesktop.systemd1.manage-units', `Authentication is required to ${VERB_TEXT[cmd]} '${sv.unit}.service'.`);
      if (!ok) {
        ctx.err(`Failed to ${cmd} ${sv.unit}.service: Access denied\nSee system logs and 'systemctl status ${sv.unit}.service' for details.\n`);
        return 1;
      }
      if (unitFiles && ['enable', 'disable'].includes(cmd) && !(await polkit(ctx, 'org.freedesktop.systemd1.reload-daemon', 'Authentication is required to reload the systemd state.'))) return 1;
    }
    st = applyVerb(ctx, sv, cmd, flags) || st;
  }
  return st;
}

function portConflict(ctx, sv) {
  for (const o of Object.values(ctx.state.os.services)) {
    if (o === sv || o.active !== 'active') continue;
    for (const [pr, addr, port] of sv.listen) {
      for (const [pr2, addr2, port2] of o.listen) {
        const wild = (a) => a === '0.0.0.0' || a === '*' || a === '[::]';
        if (pr === pr2 && port === port2 && (wild(addr) || wild(addr2) || addr === addr2)) return { other: o, port, addr };
      }
    }
  }
  return null;
}

function applyVerb(ctx, sv, cmd, flags) {
  const { state } = ctx;
  const u = sv.unit;
  const sysv = (a) => {
    if (sv.sysv) ctx.out(`Synchronizing state of ${u}.service with SysV service script with /usr/lib/systemd/systemd-sysv-install.\nExecuting: /usr/lib/systemd/systemd-sysv-install ${a} ${u}\n`);
  };
  if (cmd === 'mask') {
    sv.masked = true;
    ctx.out(`Created symlink /etc/systemd/system/${u}.service → /dev/null.\n`);
    return 0;
  }
  if (cmd === 'unmask') {
    sv.masked = false;
    ctx.out(`Removed '/etc/systemd/system/${u}.service'.\n`);
    return 0;
  }
  if (cmd === 'enable') {
    sysv('enable');
    if (sv.enabled === null) {
      ctx.err(`The unit files have no installation config (WantedBy=, RequiredBy=, UpheldBy=,\nAlso=, or Alias= settings in the [Install] section, and DefaultInstance= for\ntemplate units). This means they are not meant to be enabled or disabled using systemctl.\n \nPossible reasons for having these kinds of units are:\n• A unit may be statically enabled by being symlinked from another unit's\n  .wants/, .requires/, or .upholds/ directory.\n• A unit's purpose may be to act as a helper for some other unit which has\n  a requirement dependency on it.\n• A unit may be started when needed via activation (socket, path, timer,\n  D-Bus, udev, scripted systemctl call, ...).\n• In case of template units, the unit is meant to be enabled with some\n  instance name specified.\n`);
      return 0;
    }
    if (!sv.enabled) ctx.out(`Created symlink /etc/systemd/system/multi-user.target.wants/${u}.service → ${sv.file}.\n`);
    sv.enabled = true;
    if (flags.has('now') && sv.active !== 'active') return applyVerb(ctx, sv, 'start', flags);
    return 0;
  }
  if (cmd === 'disable') {
    sysv('disable');
    if (sv.enabled) ctx.out(`Removed '/etc/systemd/system/multi-user.target.wants/${u}.service'.\n`);
    sv.enabled = false;
    if (flags.has('now') && sv.active === 'active') return applyVerb(ctx, sv, 'stop', flags);
    return 0;
  }
  if (sv.masked) {
    ctx.err(`Failed to ${cmd} ${u}.service: Unit ${u}.service is masked.\n`);
    return 1;
  }
  if (cmd === 'stop') {
    if (sv.active === 'active') {
      if (sv.trig) ctx.err(`Stopping '${u}.service', but its triggering units are still active:\n${sv.trig}\n`);
      stopUnit(ctx, sv);
    }
    return 0;
  }
  if (cmd === 'try-restart' && sv.active !== 'active') return 0;
  if (cmd === 'reload') {
    if (sv.active !== 'active') {
      ctx.err(`Failed to reload ${u}.service: Unit ${u}.service is not active, cannot reload.\nSee system logs and 'systemctl status ${u}.service' for details.\n`);
      return 1;
    }
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, msg: `Reloading ${u}.service - ${sv.desc}...` });
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, msg: `Reloaded ${u}.service - ${sv.desc}.` });
    return 0;
  }
  if (cmd === 'start' && sv.active === 'active') return 0;
  if (sv.active === 'active') stopUnit(ctx, sv);
  const c = portConflict(ctx, sv);
  if (c) {
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, msg: `Starting ${u}.service - ${sv.desc}...` });
    logEvent(ctx, { ident: base(sv.cmd) || u, pid: state.os.nextPid++, unit: `${u}.service`, prio: 3, msg: u === 'nginx' ? `nginx: [emerg] bind() to ${c.addr}:${c.port} failed (98: Address already in use)` : `(98)Address already in use: could not bind to address ${c.addr}:${c.port}` });
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, prio: 3, msg: `${u}.service: Control process exited, code=exited, status=1/FAILURE` });
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, prio: 3, msg: `${u}.service: Failed with result 'exit-code'.` });
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${u}.service`, prio: 3, msg: `Failed to start ${u}.service - ${sv.desc}.` });
    sv.active = 'failed';
    sv.sub = 'failed';
    sv.since = ctx.vfs.now().getTime();
    ctx.err(`Job for ${u}.service failed because the control process exited with error code.\nSee "systemctl status ${u}.service" and "journalctl -xeu ${u}.service" for details.\n`);
    return 1;
  }
  startUnit(ctx, sv);
  return 0;
}

export async function service(ctx, args) {
  const { state } = ctx;
  if (args[0] === '--status-all') {
    for (const sv of Object.values(state.os.services).filter((s) => s.sysv || ['cron', 'ssh', 'ufw', 'rsyslog', 'dbus', 'apparmor', 'unattended-upgrades'].includes(s.unit)).sort((a, b) => (a.unit < b.unit ? -1 : 1))) {
      ctx.out(` [ ${sv.active === 'active' ? '+' : '-'} ]  ${sv.unit}\n`);
    }
    return 0;
  }
  if (args.length < 2) {
    ctx.err('Usage: service < option > | --status-all | [ service_name [ command | --full-restart ] ]\n');
    return 1;
  }
  const [name, verb, ...rest] = args;
  const sv = getUnit(state, name);
  if (!sv) {
    ctx.err(`${norm(name)}: unrecognized service\n`);
    return 4;
  }
  if (verb === 'status') return systemctl(ctx, ['status', name, '--no-pager', ...rest]);
  if (['start', 'stop', 'restart', 'reload'].includes(verb)) return systemctl(ctx, [verb, name]);
  ctx.err(`Usage: /etc/init.d/${sv.unit} {start|stop|status|restart|reload|force-reload|try-restart}\n`);
  return 1;
}

// ---- journalctl ----
const PRIO = { emerg: 0, alert: 1, crit: 2, err: 3, warning: 4, notice: 5, info: 6, debug: 7 };

function sinceTime(ctx, v) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const s = v.trim().toLowerCase();
  if (s === 'today') return new Date(`${isoDay(now, state.tz)}T00:00:00${tzOffset(now, state.tz)}`);
  if (s === 'yesterday') return new Date(new Date(`${isoDay(now, state.tz)}T00:00:00${tzOffset(now, state.tz)}`).getTime() - 86400000);
  return parseDate(v, now, state.tz);
}

export function journalctl(ctx, args) {
  const { state, vfs } = ctx;
  const o = { units: [], n: null, rev: false, fmt: 'short', prio: null, kernel: false };
  const flags = new Set();
  const takes = { n: 'n', u: 'unit', p: 'prio', o: 'fmt', b: 'boot', S: 'since', U: 'until', t: 'ident' };
  const apply = (k, v) => {
    if (k === 'n') o.n = Number(v);
    else if (k === 'unit') o.units.push(norm(v));
    else if (k === 'prio') o.prio = v.includes('..') ? PRIO[v.split('..')[1]] ?? Number(v.split('..')[1]) : PRIO[v] ?? Number(v);
    else if (k === 'fmt') o.fmt = v;
    else if (k === 'since') o.since = v;
    else if (k === 'until') o.until = v;
    else if (k === 'ident') o.ident = v;
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      const map = { lines: 'n', unit: 'unit', priority: 'prio', output: 'fmt', since: 'since', until: 'until', identifier: 'ident' };
      if (map[k]) apply(map[k], v ?? args[++i]);
      else flags.add(k);
    } else if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (c === 'b' && /^-?\d+$/.test(args[i + 1] ?? '')) {
          i++;
        } else if (takes[c] && c !== 'b') {
          const rest = a.slice(j + 1);
          apply(takes[c], rest || args[++i]);
          break;
        } else if (c === 'k') o.kernel = true;
        else if (c === 'r') o.rev = true;
        else if (c === 'f') flags.add('follow');
        else flags.add(c);
      }
    } else if (a.includes('=')) { /* 필드 필터는 지원하지 않는다 */ }
  }
  if (flags.has('disk-usage')) {
    ctx.out('Archived and active journals take up 16.0M in the file system.\n');
    return 0;
  }
  if (flags.has('list-boots')) {
    ctx.out(`IDX BOOT ID                          FIRST ENTRY                 LAST ENTRY                 \n  0 7c5d1f08e2b94a63b1d0a4f6c93e2d17 ${longStamp(state.os.boot, state.tz)}—${longStamp(vfs.now(), state.tz)}\n`);
    return 0;
  }
  if (flags.has('vacuum-time') || [...flags].some((f) => f.startsWith('vacuum'))) {
    ctx.out('Vacuuming done, freed 0B of archived journals from /var/log/journal.\n');
    return 0;
  }
  const adm = isRoot(ctx) || inGroup(state, state.user, 'adm') || inGroup(state, state.user, 'systemd-journal');
  let list = state.os.journal.slice();
  if (o.kernel) list = list.filter((e) => e.ident === 'kernel');
  if (o.units.length) list = list.filter((e) => o.units.some((u) => e.unit === `${u}.service`));
  if (o.ident) list = list.filter((e) => e.ident === o.ident);
  if (o.prio !== null) list = list.filter((e) => e.prio <= o.prio);
  if (o.since) {
    const t = sinceTime(ctx, o.since);
    if (!t) {
      ctx.err(`Failed to parse timestamp: ${o.since}\n`);
      return 1;
    }
    list = list.filter((e) => e.t >= t.getTime());
  }
  if (o.until) {
    const t = sinceTime(ctx, o.until);
    if (!t) {
      ctx.err(`Failed to parse timestamp: ${o.until}\n`);
      return 1;
    }
    list = list.filter((e) => e.t <= t.getTime());
  }
  list.sort((a, b) => a.t - b.t);
  const tail = o.n ?? (flags.has('follow') ? 10 : null);
  if (tail !== null) list = list.slice(-tail);
  if (o.rev) list.reverse();
  if (!adm) ctx.out('Hint: You are currently not seeing messages from other users and the system.\n      Users in groups \'adm\', \'systemd-journal\' can see all messages.\n      Pass -q to turn off this notice.\n');
  if (!list.length) {
    ctx.out('-- No entries --\n');
    return 0;
  }
  const host = state.hostname;
  const line = (e) => {
    const d = new Date(e.t);
    const body = `${e.ident}${e.pid ? `[${e.pid}]` : ''}: ${e.msg}`;
    if (o.fmt === 'cat') return e.msg;
    if (o.fmt === 'short-iso') return `${iso(d, state.tz).replace(' ', 'T')}${tzOffset(d, state.tz)} ${host} ${body}`;
    return `${stamp(d, state.tz)} ${host} ${body}`;
  };
  ctx.out(list.map(line).join('\n') + '\n');
  return 0;
}

// ---- hostnamectl, timedatectl ----
export async function hostnamectl(ctx, args) {
  const { state, vfs } = ctx;
  const sub = args.find((a) => !a.startsWith('-')) ?? 'status';
  if (sub === 'hostname') {
    ctx.out(state.hostname + '\n');
    return 0;
  }
  if (sub === 'set-hostname') {
    const name = args.filter((a) => !a.startsWith('-'))[1];
    if (name === undefined) {
      ctx.err('Too few arguments.\n');
      return 1;
    }
    if (!/^[A-Za-z0-9]([A-Za-z0-9.-]{0,62})$/.test(name)) {
      ctx.err(`Failed to set hostname: Invalid hostname '${name}'\n`);
      return 1;
    }
    if (!(await polkit(ctx, 'org.freedesktop.hostname1.set-static-hostname', 'Authentication is required to set the statically configured local hostname, as well as the pretty hostname.'))) {
      ctx.err('Could not set static hostname: Access denied\n');
      return 1;
    }
    const old = state.hostname;
    state.hostname = name;
    vfs.writeFile('/etc/hostname', '/', name + '\n');
    const hosts = vfs.readFile('/etc/hosts', '/');
    vfs.writeFile('/etc/hosts', '/', hosts.replace(new RegExp(`^(127\\.0\\.1\\.1\\s+)${old}$`, 'm'), `$1${name}`));
    logEvent(ctx, { ident: 'systemd-hostnamed', pid: 1950, msg: `Changed static hostname to '${name}'` });
    return 0;
  }
  if (sub !== 'status') {
    ctx.err(`Unknown command verb ${sub}.\n`);
    return 1;
  }
  ctx.out(` Static hostname: ${state.hostname}
       Icon name: computer-vm
         Chassis: vm 🖴
      Machine ID: 4f1c2a9e7b3d4c68a05e1d92b7f3c8a4
         Boot ID: 7c5d1f08e2b94a63b1d0a4f6c93e2d17
  Virtualization: oracle
Operating System: Ubuntu 24.04 LTS
          Kernel: Linux ${ctx.profile.uname.release}
    Architecture: x86-64
 Hardware Vendor: innotek GmbH
  Hardware Model: VirtualBox
Firmware Version: VirtualBox
`);
  return 0;
}

export async function timedatectl(ctx, args) {
  const { state, vfs } = ctx;
  const sub = args.find((a) => !a.startsWith('-')) ?? 'status';
  const now = vfs.now();
  if (sub === 'status') {
    const tz = state.tz;
    const off = tzOffset(now, tz).replace(':', '');
    ctx.out(`               Local time: ${longStamp(now, tz)}
           Universal time: ${longStamp(now, 'UTC')}
                 RTC time: ${parts(now, 'UTC').wd} ${iso(now, 'UTC')}
                Time zone: ${tz} (${tzAbbr(now, tz)}, ${off})
System clock synchronized: ${state.os.ntpActive ? 'yes' : 'no'}
              NTP service: ${state.os.ntpActive ? 'active' : 'inactive'}
          RTC in local TZ: no
`);
    return 0;
  }
  if (sub === 'list-timezones') {
    ctx.out(Intl.supportedValuesOf('timeZone').join('\n') + '\n');
    return 0;
  }
  if (sub === 'show') {
    ctx.out(`Timezone=${state.tz}\nLocalRTC=no\nCanNTP=yes\nNTP=${state.os.ntpActive ? 'yes' : 'no'}\nNTPSynchronized=${state.os.ntpActive ? 'yes' : 'no'}\n`);
    return 0;
  }
  const rest = args.filter((a) => !a.startsWith('-'));
  if (sub === 'set-timezone') {
    const tz = rest[1];
    if (tz === undefined) {
      ctx.err('Too few arguments.\n');
      return 1;
    }
    if (!validTz(tz)) {
      ctx.err(`Failed to set time zone: Invalid time zone '${tz}'\n`);
      return 1;
    }
    if (!(await polkit(ctx, 'org.freedesktop.timedate1.set-timezone', 'Authentication is required to set the system timezone.'))) {
      ctx.err('Failed to set time zone: Access denied\n');
      return 1;
    }
    state.tz = tz;
    vfs.writeFile('/etc/timezone', '/', tz + '\n');
    if (vfs.stat('/etc/localtime', '/', false)) vfs.remove('/etc/localtime', '/');
    vfs.symlink('/etc/localtime', `/usr/share/zoneinfo/${tz}`);
    state.os.tzAbbr = tzAbbr(now, tz);
    return 0;
  }
  if (sub === 'set-ntp') {
    const v = rest[1];
    if (!['true', 'false', 'yes', 'no', '1', '0'].includes(v)) {
      ctx.err('Failed to parse NTP setting: Invalid argument\n');
      return 1;
    }
    if (!(await polkit(ctx, 'org.freedesktop.timedate1.set-ntp', 'Authentication is required to control whether network time synchronization shall be enabled.'))) {
      ctx.err('Failed to set ntp: Access denied\n');
      return 1;
    }
    state.os.ntpActive = ['true', 'yes', '1'].includes(v);
    const sv = state.os.services['systemd-timesyncd'];
    if (sv) (state.os.ntpActive ? startUnit : stopUnit)(ctx, sv);
    return 0;
  }
  ctx.err(`Unknown command verb ${sub}.\n`);
  return 1;
}

export function dmesg(ctx, args) {
  const { state } = ctx;
  if (!isRoot(ctx) && state.os.dmesgRestrict) {
    ctx.err('dmesg: read kernel buffer failed: Operation not permitted\n');
    return 1;
  }
  const T = args.includes('-T') || args.includes('--ctime');
  const lines = KERNEL_LOG.map(([s, m]) => {
    if (T) return `[${longStamp(new Date(state.os.boot.getTime() + s * 1000), state.tz).replace(/ [A-Z]+$/, '').replace(/^(\w+) (\d{4})-(\d{2})-(\d{2}) (.*)$/, (x, wd, y, mo, d, t) => `${wd} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(mo) - 1]} ${String(Number(d)).padStart(2, ' ')} ${t} ${y}`)}] ${m}`;
    return `[${s.toFixed(6).padStart(12)}] ${m}`;
  });
  ctx.out(lines.join('\n') + '\n');
  return 0;
}

export function loginctl(ctx, args) {
  const { state } = ctx;
  const sub = args[0] ?? 'list-sessions';
  if (sub === 'list-sessions') {
    const rows = state.os.logins.filter((l) => l.out === null).map((l, i) => [String(i + 1), String(state.users[l.user].uid), l.user, '-', l.tty.replace('pts/', 'pts/')]);
    ctx.out(`SESSION  UID USER   SEAT TTY  \n${rows.map((r) => `${r[0].padStart(7)} ${r[1].padStart(4)} ${r[2].padEnd(6)} ${r[3].padEnd(4)} ${r[4]}`).join('\n')}\n\n${rows.length} sessions listed.\n`);
    return 0;
  }
  if (sub === 'list-users') {
    const names = [...new Set(state.os.logins.filter((l) => l.out === null).map((l) => l.user))];
    ctx.out(`   UID USER   LINGER STATE  \n${names.map((n) => `${String(state.users[n].uid).padStart(6)} ${n.padEnd(6)} no     active`).join('\n')}\n\n${names.length} users listed.\n`);
    return 0;
  }
  ctx.err(`Unknown command verb ${sub}.\n`);
  return 1;
}

export function systemdAnalyze(ctx, args) {
  const sub = args[0] ?? 'time';
  if (sub === 'time') {
    ctx.out('Startup finished in 2.114s (kernel) + 9.801s (userspace) = 11.915s \nmulti-user.target reached after 9.763s in userspace.\n');
    return 0;
  }
  if (sub === 'blame') {
    ctx.out('4.512s snapd.seeded.service\n2.866s cloud-init-local.service\n1.903s apparmor.service\n1.211s systemd-networkd-wait-online.service\n 902ms dev-mapper-ubuntu\\x2d\\x2dvg\\x2dubuntu\\x2d\\x2dlv.device\n 421ms ssh.service\n 188ms rsyslog.service\n 112ms cron.service\n');
    return 0;
  }
  ctx.err(`Unknown command verb '${sub}'.\n`);
  return 1;
}

