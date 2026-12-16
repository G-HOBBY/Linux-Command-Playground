import { strftime, readText, putFile, lines, isRoot } from '../lib.js';
import { logAuto, NET } from '../state.js';
import { binPath, BUILTINS } from '../paths.js';

const ALIAS_Q = (v) => `'${v.replace(/'/g, "'\\''")}'`;

// ---------- env, printenv ----------
function envMap(ctx) {
  const { state } = ctx;
  const sess = state.os.sessions[0];
  const base = {
    SHELL: '/bin/bash',
    HISTCONTROL: 'ignoredups',
    HISTSIZE: '1000',
    HOSTNAME: state.hostname,
    PWD: state.cwd,
    LOGNAME: state.user,
    XDG_SESSION_TYPE: 'tty',
    MOTD_SHOWN: 'pam',
    HOME: state.env.HOME,
    LANG: state.env.LANG ?? 'en_US.UTF-8',
    SSH_CONNECTION: `${sess.from} 52144 ${NET.ip} 22`,
    XDG_SESSION_CLASS: 'user',
    SELINUX_ROLE_REQUESTED: '',
    TERM: 'xterm-256color',
    LESSOPEN: '||/usr/bin/lesspipe.sh %s',
    USER: state.user,
    SELINUX_USE_CURRENT_RANGE: '',
    SHLVL: '1',
    XDG_SESSION_ID: '3',
    XDG_RUNTIME_DIR: `/run/user/${state.users[state.user]?.uid ?? 0}`,
    SSH_CLIENT: `${sess.from} 52144 22`,
    which_declare: 'declare -f',
    PATH: state.env.PATH,
    SELINUX_LEVEL_REQUESTED: '',
    DBUS_SESSION_BUS_ADDRESS: `unix:path=/run/user/${state.users[state.user]?.uid ?? 0}/bus`,
    MAIL: `/var/spool/mail/${state.user}`,
    SSH_TTY: `/dev/${sess.tty}`,
    OLDPWD: state.oldpwd ?? undefined,
  };
  const out = { ...base, ...state.env };
  for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function env(ctx, args) {
  const { state } = ctx;
  let rest = [...args];
  const m = envMap(ctx);
  const unset = [];
  while (rest.length && rest[0].startsWith('-') && rest[0] !== '-') {
    const a = rest.shift();
    if (a === '-u') unset.push(rest.shift());
    else if (a === '-i') for (const k of Object.keys(m)) delete m[k];
    else {
      ctx.err(`env: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'env --help' for more information.\n`);
      return 125;
    }
  }
  for (const k of unset) delete m[k];
  const sets = [];
  while (rest.length && /^[A-Za-z_]\w*=/.test(rest[0])) sets.push(rest.shift());
  if (rest.length) {
    const line = [...sets.map((s) => s.replace(/=(.*)$/, (_, v) => `=${/\s/.test(v) ? `'${v}'` : v}`)), ...rest.map((a) => (/\s/.test(a) ? `'${a}'` : a))].join(' ');
    return ctx.shell.run(line).then(() => state.status);
  }
  for (const s of sets) {
    const i = s.indexOf('=');
    m[s.slice(0, i)] = s.slice(i + 1);
  }
  ctx.out(Object.entries(m).map(([k, v]) => `${k}=${v}\n`).join('') + '_=/usr/bin/env\n');
  return 0;
}

export function printenv(ctx, args) {
  const m = envMap(ctx);
  const names = args.filter((a) => !a.startsWith('-'));
  if (!names.length) {
    ctx.out(Object.entries(m).map(([k, v]) => `${k}=${v}\n`).join(''));
    return 0;
  }
  let st = 0;
  for (const n of names) {
    if (n in m) ctx.out(m[n] + '\n');
    else st = 1;
  }
  return st;
}

// ---------- alias ----------
function aliasTable(ctx) {
  return ctx.shell.aliases();
}

function setSessionAliases(ctx, next, rootNext) {
  const p = ctx.shell.profile;
  ctx.shell.profile = { ...p, aliases: next, rootAliases: rootNext ?? p.rootAliases };
}

export function alias(ctx, args) {
  const cur = aliasTable(ctx);
  if (!args.length || (args.length === 1 && args[0] === '-p')) {
    ctx.out(Object.keys(cur).sort().map((k) => `alias ${k}=${ALIAS_Q(cur[k])}\n`).join(''));
    return 0;
  }
  const next = { ...ctx.shell.profile.aliases };
  const rnext = { ...ctx.shell.profile.rootAliases };
  let st = 0;
  for (const a of args) {
    const eq = a.indexOf('=');
    if (eq < 0) {
      if (a in cur) ctx.out(`alias ${a}=${ALIAS_Q(cur[a])}\n`);
      else {
        ctx.err(`bash: alias: ${a}: not found\n`);
        st = 1;
      }
    } else {
      const k = a.slice(0, eq);
      next[k] = a.slice(eq + 1);
      delete rnext[k];
    }
  }
  setSessionAliases(ctx, next, rnext);
  return st;
}

export function unalias(ctx, args) {
  if (!args.length) {
    ctx.err('unalias: usage: unalias [-a] name [name ...]\n');
    return 2;
  }
  const cur = aliasTable(ctx);
  const next = { ...ctx.shell.profile.aliases };
  const rnext = { ...ctx.shell.profile.rootAliases };
  if (args[0] === '-a') {
    setSessionAliases(ctx, {}, {});
    return 0;
  }
  let st = 0;
  for (const a of args) {
    if (!(a in cur)) {
      ctx.err(`bash: unalias: ${a}: not found\n`);
      st = 1;
    }
    delete next[a];
    delete rnext[a];
  }
  setSessionAliases(ctx, next, rnext);
  return st;
}

// ---------- which, type, whereis ----------
const isCmd = (ctx, n) => Object.hasOwn(ctx.shell.commands, n) && !['alias', 'unalias', 'export', 'unset'].includes(n);
const BUILTIN_ONLY = new Set(['alias', 'unalias', 'export', 'unset', 'test', '[', 'cd', 'type', 'umask', 'source', 'set', 'read', 'ulimit', 'help', 'history', 'exit', 'logout']);

export function which(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-'));
  if (!names.length) return 1;
  const al = aliasTable(ctx);
  let st = 0;
  for (const n of names) {
    if (n in al) ctx.out(`alias ${n}=${ALIAS_Q(al[n])}\n`);
    if (n.includes('/')) {
      if (ctx.vfs.stat(n, ctx.state.cwd)) ctx.out(n + '\n');
      else st = 1;
      continue;
    }
    if ((isCmd(ctx, n) || ['cd', 'pwd', 'echo', 'test', 'kill', 'umask'].includes(n)) && !(n in al && BUILTIN_ONLY.has(n))) {
      if (BUILTIN_ONLY.has(n) && !['cd', 'umask'].includes(n)) {
        ctx.err(`/usr/bin/which: no ${n} in (${ctx.state.env.PATH})\n`);
        st = 1;
      } else ctx.out(`${binPath(n)}\n`);
    } else if (!(n in al)) {
      ctx.err(`/usr/bin/which: no ${n} in (${ctx.state.env.PATH})\n`);
      st = 1;
    }
  }
  return st;
}

export function type(ctx, args) {
  const al = aliasTable(ctx);
  const names = args.filter((a) => !a.startsWith('-'));
  const tOnly = args.includes('-t');
  const pOnly = args.includes('-p');
  let st = 0;
  for (const n of names) {
    if (n in al) ctx.out(tOnly ? 'alias\n' : `${n} is aliased to \`${al[n]}'\n`);
    else if (BUILTINS.has(n) && !['kill', 'printf', 'echo', 'pwd', 'true', 'false'].includes(n)) ctx.out(tOnly ? 'builtin\n' : `${n} is a shell builtin\n`);
    else if (['kill', 'printf', 'echo', 'pwd', 'true', 'false', 'test', '[', 'cd'].includes(n)) {
      if (tOnly) ctx.out('builtin\n');
      else if (!pOnly) ctx.out(`${n} is a shell builtin\n`);
    } else if (isCmd(ctx, n)) ctx.out(tOnly ? 'file\n' : pOnly ? `${binPath(n)}\n` : `${n} is ${binPath(n)}\n`);
    else {
      if (!tOnly && !pOnly) ctx.err(`bash: type: ${n}: not found\n`);
      st = 1;
    }
  }
  return st;
}

export function whereis(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-'));
  for (const n of names) {
    if (isCmd(ctx, n)) {
      const bin = binPath(n);
      ctx.out(`${n}: ${bin}${/sbin/.test(bin) ? ` /usr/share/man/man8/${n}.8.gz` : ` /usr/share/man/man1/${n}.1.gz`}\n`);
    } else ctx.out(`${n}:\n`);
  }
  return names.length ? 0 : 1;
}

// ---------- man ----------
export function man(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a));
  if (!names.length) {
    ctx.err('What manual page do you want?\nFor example, try \'man man\'.\n');
    return 1;
  }
  let st = 0;
  for (const n of names) {
    let hit = null;
    for (const c of ctx.profile.catalog ?? []) {
      const e = c.commands.find((x) => x[0] === n);
      if (e) hit = e;
    }
    if (!hit) {
      ctx.err(`No manual entry for ${n}\n`);
      st = 16;
      continue;
    }
    const [name, usage, desc, opts = [], ex = []] = hit;
    const up = name.toUpperCase();
    const sec = /sbin/.test(binPath(name)) ? 8 : 1;
    const head = `${up}(${sec})${' '.repeat(Math.max(2, 78 - up.length * 2 - 26))}${sec === 8 ? 'System Manager\'s Manual' : 'General Commands Manual'}${' '.repeat(Math.max(2, 78 - up.length * 2 - 26))}${up}(${sec})`;
    ctx.out(`${head}\n\nNAME\n       ${name} - ${desc}\n\nSYNOPSIS\n       ${usage}\n\nDESCRIPTION\n       ${desc}\n`);
    if (opts.length) ctx.out(`\nOPTIONS\n${opts.map(([o, d]) => `       ${o}\n              ${d}\n`).join('')}`);
    if (ex.length) ctx.out(`\nEXAMPLES\n${ex.map(([c, d]) => `       ${c}\n              ${d}\n`).join('')}`);
    ctx.out(`\n${' '.repeat(7)}${ctx.profile.label}${' '.repeat(30)}${up}(${sec})\n`);
  }
  return st;
}

// ---------- umask ----------
export function umask(ctx, args) {
  const { state } = ctx;
  const cur = state.os.umask;
  const sym = (o) => {
    const m = parseInt(o, 8);
    const f = (v) => ['r', 'w', 'x'].map((c, i) => (v & (4 >> i) ? '' : c)).join('');
    return `u=${f((m >> 6) & 7)},g=${f((m >> 3) & 7)},o=${f(m & 7)}`;
  };
  const rest = args.filter((a) => a !== '-p');
  if (!rest.length) {
    ctx.out(`${cur}\n`);
    return 0;
  }
  if (rest[0] === '-S') {
    ctx.out(sym(cur) + '\n');
    return 0;
  }
  if (!/^[0-7]{1,4}$/.test(rest[0])) {
    ctx.err(`bash: umask: ${rest[0]}: octal number out of range\n`);
    return 1;
  }
  state.os.umask = rest[0].padStart(4, '0');
  return 0;
}

// ---------- date ----------
function parseWhen(ctx, text) {
  const now = ctx.vfs.now();
  const t = text.trim().toLowerCase();
  if (t === 'now' || t === '') return now;
  if (t === 'yesterday') return new Date(now.getTime() - 86400000);
  if (t === 'tomorrow') return new Date(now.getTime() + 86400000);
  let m = t.match(/^@(-?\d+)$/);
  if (m) return new Date(Number(m[1]) * 1000);
  m = t.match(/^([+-]?\d+)\s*(second|sec|minute|min|hour|day|week|month|year)s?(\s+ago)?$/);
  if (m) {
    const n = Number(m[1]) * (m[3] ? -1 : 1);
    const unit = { second: 1000, sec: 1000, minute: 60000, min: 60000, hour: 3600000, day: 86400000, week: 604800000 }[m[2]];
    if (unit) return new Date(now.getTime() + n * unit);
    const d = new Date(now.getTime());
    if (m[2] === 'month') d.setMonth(d.getMonth() + n);
    else d.setFullYear(d.getFullYear() + n);
    return d;
  }
  m = t.match(/^next\s+(day|week|month|year)$/);
  if (m) return parseWhen(ctx, `+1 ${m[1]}`);
  m = t.match(/^last\s+(day|week|month|year)$/);
  if (m) return parseWhen(ctx, `-1 ${m[1]}`);
  m = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    const off = strftime(now, ctx.state, '%z');
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] ?? '00'}:${m[5] ?? '00'}:${m[6] ?? '00'}${off.slice(0, 3)}:${off.slice(3)}`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function date(ctx, args) {
  let utc = false;
  let fmt = null;
  let when = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-u' || a === '--utc' || a === '--universal') utc = true;
    else if (a === '-d' || a === '--date') when = args[++i] ?? '';
    else if (a.startsWith('--date=')) when = a.slice(7);
    else if (a === '-R' || a === '--rfc-email') fmt = '%a, %d %b %Y %H:%M:%S %z';
    else if (a === '-I' || a.startsWith('--iso-8601')) fmt = a.endsWith('seconds') || a.endsWith('s') && a.length > 2 ? '%Y-%m-%dT%H:%M:%S%z' : '%F';
    else if (a.startsWith('+')) fmt = a.slice(1);
    else if (a === '-s' || a.startsWith('--set')) {
      ctx.err(isRoot(ctx) ? 'date: 시뮬레이터에서는 시각을 바꿀 수 없습니다\n' : 'date: cannot set date: Operation not permitted\n');
      return 1;
    } else if (a.startsWith('-')) {
      ctx.err(`date: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'date --help' for more information.\n`);
      return 1;
    } else {
      ctx.err(`date: invalid date ‘${a}’\n`);
      return 1;
    }
  }
  const d = when === null ? ctx.vfs.now() : parseWhen(ctx, when);
  if (!d) {
    ctx.err(`date: invalid date ‘${when}’\n`);
    return 1;
  }
  ctx.out(strftime(d, ctx.state, fmt ?? '%a %b %e %I:%M:%S %p %Z %Y', utc) + '\n');
  return 0;
}

// ---------- SELinux ----------
const MODE = { Enforcing: 'enforcing', Permissive: 'permissive', Disabled: 'disabled' };

function configMode(ctx) {
  const m = readText(ctx.vfs, '/etc/selinux/config').match(/^SELINUX=(\w+)/m);
  return m ? m[1] : 'enforcing';
}

export function getenforce(ctx) {
  ctx.out(ctx.state.os.selinux + '\n');
  return 0;
}

export function setenforce(ctx, args) {
  const { state, vfs } = ctx;
  if (!args.length) {
    ctx.err('usage:  setenforce [ Enforcing | Permissive | 1 | 0 ]\n');
    return 1;
  }
  const a = args[0].toLowerCase();
  const to = { 1: 'Enforcing', enforcing: 'Enforcing', 0: 'Permissive', permissive: 'Permissive' }[a];
  if (!to) {
    ctx.err('usage:  setenforce [ Enforcing | Permissive | 1 | 0 ]\n');
    return 1;
  }
  if (state.os.selinux === 'Disabled') {
    ctx.err('setenforce: SELinux is disabled\n');
    return 1;
  }
  if (!isRoot(ctx)) {
    ctx.err('setenforce:  setenforce() failed\n');
    return 1;
  }
  const old = state.os.selinux;
  state.os.selinux = to;
  logAuto(state, vfs, 'kernel', 0, `audit: type=1404 audit(${Math.floor(vfs.now().getTime() / 1000)}.512:301): enforcing=${to === 'Enforcing' ? 1 : 0} old_enforcing=${old === 'Enforcing' ? 1 : 0} auid=0 ses=1 enabled=1 old-enabled=1 lsm=selinux res=1`, { kernel: true });
  return 0;
}

export function sestatus(ctx, args) {
  const { state } = ctx;
  const mode = state.os.selinux;
  if (mode === 'Disabled') {
    ctx.out('SELinux status:                 disabled\n');
    return 0;
  }
  const rows = [
    ['SELinux status', 'enabled'],
    ['SELinuxfs mount', '/sys/fs/selinux'],
    ['SELinux root directory', '/etc/selinux'],
    ['Loaded policy name', 'targeted'],
    ['Current mode', mode.toLowerCase()],
    ['Mode from config file', configMode(ctx)],
    ['Policy MLS status', 'enabled'],
    ['Policy deny_unknown status', 'allowed'],
    ['Memory protection checking', 'actual (secure)'],
    ['Max kernel policy version', '33'],
  ];
  ctx.out(rows.map(([k, v]) => `${`${k}:`.padEnd(32)}${v}\n`).join(''));
  if (args.includes('-b')) ctx.out('\nPolicy booleans:\n' + Object.entries(state.os.booleans).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k.padEnd(31)}${v ? 'on' : 'off'}\n`).join(''));
  return 0;
}

export function getsebool(ctx, args) {
  const b = ctx.state.os.booleans;
  const names = args.filter((a) => !a.startsWith('-'));
  if (args.includes('-a') || (!names.length && !args.length)) {
    ctx.out(Object.keys(b).sort().map((k) => `${k} --> ${b[k] ? 'on' : 'off'}\n`).join(''));
    return 0;
  }
  if (!names.length) {
    ctx.err('Usage: getsebool [-a] [boolean]\n');
    return 1;
  }
  let st = 0;
  for (const n of names) {
    if (n in b) ctx.out(`${n} --> ${b[n] ? 'on' : 'off'}\n`);
    else {
      ctx.err(`Error getting active value for ${n}\nSELinux boolean ${n} does not exist.\n`);
      st = 1;
    }
  }
  return st;
}

export function setsebool(ctx, args) {
  const { state } = ctx;
  const rest = args.filter((a) => a !== '-P');
  if (!rest.length) {
    ctx.err('Usage: setsebool [ -P ] boolean value | bool1=val1 bool2=val2...\n');
    return 1;
  }
  if (state.os.selinux === 'Disabled') {
    ctx.err('SELinux is disabled\n');
    return 1;
  }
  const pairs = rest.length === 2 && !rest[0].includes('=') ? [[rest[0], rest[1]]] : rest.map((r) => r.split('='));
  for (const [n, v] of pairs) {
    if (!(n in state.os.booleans)) {
      ctx.err(`Could not change active booleans: Boolean ${n} is not defined\n`);
      return 1;
    }
    if (!['on', 'off', '1', '0', 'true', 'false'].includes(String(v).toLowerCase())) {
      ctx.err(`${v}: invalid value. Boolean values must be on, off, 1 or 0\n`);
      return 1;
    }
  }
  if (!isRoot(ctx)) {
    ctx.err('Could not change active booleans. Please try as root\n');
    return 1;
  }
  for (const [n, v] of pairs) state.os.booleans[n] = ['on', '1', 'true'].includes(String(v).toLowerCase());
  return 0;
}

export function restorecon(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err('usage:  restorecon [-iIDFmnprRv0xT] [-e excludedir] pathname...\nusage:  restorecon -f filename [-e excludedir]\n');
    return 1;
  }
  let st = 0;
  for (const f of files) {
    if (!ctx.vfs.stat(f, ctx.state.cwd, false)) {
      ctx.err(`restorecon: lstat(${ctx.vfs.abs(f, ctx.state.cwd)}) failed: No such file or directory\n`);
      st = 1;
    }
  }
  return st;
}

// ---------- crontab ----------
const FIELD = /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/;

function validateCron(text) {
  const rows = text.split('\n');
  for (let i = 0; i < rows.length; i++) {
    const l = rows[i].trim();
    if (!l || l.startsWith('#') || /^[A-Za-z_]\w*\s*=/.test(l)) continue;
    if (/^@(reboot|yearly|annually|monthly|weekly|daily|hourly|midnight)\s+\S/.test(l)) continue;
    const f = l.split(/\s+/);
    const names = ['minute', 'hour', 'day-of-month', 'month', 'day-of-week'];
    for (let k = 0; k < 5; k++) if (!f[k] || !FIELD.test(f[k])) {
      if (!f[k] || (k >= 3 && /^[A-Za-z]{3}/.test(f[k]))) continue;
      return `"-":${i + 1}: bad ${names[k]}`;
    }
    if (f.length < 6) return `"-":${i + 1}: bad command`;
  }
  return null;
}

export function crontab(ctx, args) {
  const { state, vfs } = ctx;
  let target = state.user;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-u') target = args[++i];
    else rest.push(args[i]);
  }
  if (target !== state.user && !isRoot(ctx)) {
    ctx.err(`must be privileged to use -u\n`);
    return 1;
  }
  if (!state.users[target]) {
    ctx.err(`crontab: user \`${target}' unknown\n`);
    return 1;
  }
  const path = `/var/spool/cron/${target}`;
  const pid = state.os.nextPid++;
  const op = rest[0];
  if (op === '-l') {
    const text = state.os.cron[target];
    if (!text?.length) {
      ctx.err(`no crontab for ${target}\n`);
      return 1;
    }
    logAuto(state, vfs, 'crontab', pid, `(${state.user}) LIST (${target})`);
    ctx.out(text.join('\n') + '\n');
    return 0;
  }
  if (op === '-r' || op === '-ri') {
    if (!state.os.cron[target]?.length) {
      ctx.err(`no crontab for ${target}\n`);
      return 1;
    }
    delete state.os.cron[target];
    vfs.remove(path, '/');
    logAuto(state, vfs, 'crontab', pid, `(${state.user}) DELETE (${target})`);
    return 0;
  }
  if (op === '-e') {
    ctx.err('crontab: 시뮬레이터에는 편집기가 없습니다. echo "*/5 * * * * /usr/bin/date" | crontab - 형식으로 등록하세요\n');
    return 1;
  }
  if (op === undefined || op.startsWith('-') && op !== '-') {
    ctx.err('usage:\tcrontab [-u user] file\n\tcrontab [-u user] [ -e | -l | -r ]\n\t\t(default operation is replace, per 1003.2)\n\t-e\t(edit user\'s crontab)\n\t-l\t(list user\'s crontab)\n\t-r\t(delete user\'s crontab)\n\t-i\t(prompt before deleting user\'s crontab)\n');
    return 1;
  }
  let text;
  if (op === '-') text = ctx.stdin;
  else {
    const n = vfs.stat(op, state.cwd);
    if (!n || n.type !== 'f') {
      ctx.err(`crontab: ${op}: No such file or directory\n`);
      return 1;
    }
    text = n.content;
  }
  const bad = validateCron(text);
  if (bad) {
    ctx.err(`${bad}\nerrors in crontab file, can't install.\n`);
    return 1;
  }
  state.os.cron[target] = lines(text);
  putFile(vfs, path, lines(text).join('\n') + '\n', { owner: target, group: target, mode: 0o600 });
  logAuto(state, vfs, 'crontab', pid, `(${state.user}) REPLACE (${target})`);
  return 0;
}
