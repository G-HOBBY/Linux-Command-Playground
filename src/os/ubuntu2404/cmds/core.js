// 쉘 내장과 계정 세션 관련 명령: sudo, su, exit, id, date, alias, type, which 등
import { coreCommands } from '../../../commands/index.js';
import { flattenCatalog } from '../../../session.js';
import { parts, p2, stamp, clock, iso, tzAbbr, tzOffset, logEvent } from '../lib.js';

export const BUILTINS = new Set(['cd', 'echo', 'pwd', 'export', 'unset', 'alias', 'unalias', 'type', 'history', 'exit', 'logout', 'true', 'false', 'test', '[', 'printf', 'umask', 'kill', 'source', '.', 'read', 'set', 'hash', 'command', 'help', 'pushd', 'popd', 'dirs', 'shopt', 'wait', 'jobs', 'fg', 'bg', 'eval', 'exec', 'ulimit', 'let', 'declare', 'local', 'return', 'trap', 'times', 'getopts', 'readonly', 'complete', 'bind', 'builtin', 'enable', 'disown', 'suspend', 'caller', 'compgen', 'mapfile', 'readarray']);

export function checkPassword(state, user, pw) {
  const p = state.os.passwords[user];
  if (p === undefined) return false;
  return p === null || p === pw;
}

export const userHome = (state, user) => state.os.userinfo[user]?.home ?? '/';

export function commandFn(ctx, name) {
  return Object.hasOwn(ctx.shell.commands, name) ? ctx.shell.commands[name] : null;
}

// 임시로 쉘 출력을 이 명령의 출력으로 돌려 한 줄을 실행한다.
export async function execLine(ctx, line) {
  const { shell } = ctx;
  const orig = shell.term;
  const buf = [];
  shell.term = { cols: orig.cols, print: (s) => buf.push(s), clear: () => orig.clear(), ask: (q) => orig.ask(q) };
  const hist = shell.state.history.length;
  const saved = shell.state.status;
  try {
    await shell.exec(line);
    return shell.state.status;
  } finally {
    shell.term = orig;
    if (buf.length) ctx.out(buf.join(''));
    shell.state.history.length = hist;
    if (saved === undefined) shell.state.status = 0;
  }
}

async function runAs(ctx, user, fn, args) {
  const prev = ctx.state.user;
  ctx.state.user = user;
  const depth = ctx.state.os.stack.length;
  try {
    return await fn(ctx, args);
  } finally {
    if (ctx.state.os.stack.length > depth) ctx.state.os.stack[depth].user = prev;
    else ctx.state.user = prev;
  }
}

export function pushSession(ctx, user, { login }) {
  const { state } = ctx;
  state.os.stack.push({ user: state.user, home: state.env.HOME, cwd: state.cwd, oldpwd: state.oldpwd, login });
  state.user = user;
  state.env.HOME = userHome(state, user);
  if (login) state.cwd = state.env.HOME;
}

export function popSession(ctx) {
  const { state } = ctx;
  const f = state.os.stack.pop();
  state.user = f.user;
  state.env.HOME = f.home;
  state.cwd = f.cwd;
  state.oldpwd = f.oldpwd;
  return f;
}

export function exit(ctx) {
  if (ctx.state.os.stack.length) {
    const f = popSession(ctx);
    ctx.out(f.login ? 'logout\n' : 'exit\n');
    return 0;
  }
  ctx.out('logout\n');
  return 0;
}

async function askPassword(ctx, user, prompt, { tries = 3 } = {}) {
  for (let i = 0; i < tries; i++) {
    const pw = await ctx.ask(prompt);
    if (checkPassword(ctx.state, user, pw)) return true;
    if (i < tries - 1) ctx.err('Sorry, try again.\n');
  }
  return false;
}

const SUDO_USAGE = `usage: sudo -h | -K | -k | -V
usage: sudo -v [-ABkNnS] [-g group] [-h host] [-p prompt] [-u user]
usage: sudo -l [-ABkNnS] [-g group] [-h host] [-p prompt] [-U user] [-u user] [command [arg ...]]
usage: sudo [-ABbEHknPS] [-r role] [-t type] [-C num] [-D directory] [-g group] [-h host] [-p prompt] [-R directory] [-T timeout] [-u user] [VAR=value] [-i | -s] [command [arg ...]]
usage: sudo -e [-ABkNnS] [-r role] [-t type] [-C num] [-D directory] [-g group] [-h host] [-p prompt] [-R directory] [-T timeout] [-u user] file ...
`;

export async function sudo(ctx, args) {
  const { state, vfs } = ctx;
  let target = 'root';
  const f = new Set();
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { i++; break; }
    if (a === '-u' || a === '--user') target = args[++i];
    else if (a.startsWith('--user=')) target = a.slice(7);
    else if (a === '-g' || a === '-h' || a === '-p' || a === '-C' || a === '-D' || a === '-r' || a === '-t' || a === '-T' || a === '-R') i++;
    else if (/^-[A-Za-z]+$/.test(a)) for (const c of a.slice(1)) f.add(c);
    else if (a === '--version') f.add('V');
    else if (a === '--list') f.add('l');
    else if (a === '--login') f.add('i');
    else if (a === '--shell') f.add('s');
    else if (a === '--reset-timestamp') f.add('k');
    else if (a === '--validate') f.add('v');
    else if (a.startsWith('-')) {
      ctx.err(`sudo: unrecognized option '${a}'\n${SUDO_USAGE}`);
      return 1;
    } else break;
  }
  let rest = args.slice(i);
  while (rest.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(rest[0])) rest = rest.slice(1);
  const user = state.user;
  state.os.sudoOk ??= new Set();
  if (f.has('V')) {
    ctx.out('Sudo version 1.9.15p5\nSudoers policy plugin version 1.9.15p5\nSudoers file grammar version 50\nSudoers I/O plugin version 1.9.15p5\nSudoers audit plugin version 1.9.15p5\n');
    return 0;
  }
  if (f.has('k') || f.has('K')) {
    state.os.sudoOk.delete(user);
    if (!rest.length && !f.has('l') && !f.has('v')) return 0;
  }
  if (!rest.length && !['i', 's', 'l', 'v'].some((x) => f.has(x))) {
    ctx.err(SUDO_USAGE);
    return 1;
  }
  if (!state.users[target]) {
    ctx.err(`sudo: unknown user ${target}\nsudo: error initializing audit plugin sudoers_audit\n`);
    return 1;
  }
  if (user !== 'root' && !state.os.sudoOk.has(user)) {
    if (f.has('n')) {
      ctx.err('sudo: a password is required\n');
      return 1;
    }
    if (!(await askPassword(ctx, user, `[sudo] password for ${user}: `))) {
      logEvent(ctx, { ident: 'sudo', msg: `pam_unix(sudo:auth): authentication failure; logname=${user} uid=${state.users[user].uid} euid=${state.users[user].uid} tty=/dev/pts/0 ruser=${user} rhost=  user=${user}`, files: ['auth'] });
      ctx.err('sudo: 3 incorrect password attempts\n');
      return 1;
    }
    if (!state.users[user].groups.includes('sudo')) {
      logEvent(ctx, { ident: 'sudo', msg: `${user} : user NOT in sudoers ; TTY=pts/0 ; PWD=${state.cwd} ; USER=${target} ; COMMAND=${rest.join(' ')}`, files: ['auth'] });
      ctx.err(`${user} is not in the sudoers file.\n`);
      return 1;
    }
    state.os.sudoOk.add(user);
    const mark = `${userHome(state, user)}/.sudo_as_admin_successful`;
    if (!vfs.stat(mark, '/')) vfs.writeFile(mark, '/', '', { owner: user, group: user });
  }
  if (f.has('v')) return 0;
  if (f.has('l') && !rest.length) {
    ctx.out(`Matching Defaults entries for ${user} on ${state.hostname}:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin, use_pty\n\nUser ${user} may run the following commands on ${state.hostname}:\n    (ALL : ALL) ALL\n`);
    return 0;
  }
  const cmdText = f.has('i') || f.has('s') ? (rest.length ? rest.join(' ') : '/bin/bash') : rest.join(' ');
  logEvent(ctx, { ident: 'sudo', msg: `${user} : TTY=pts/0 ; PWD=${state.cwd} ; USER=${target} ; COMMAND=${f.has('i') ? '/bin/bash' : /^\//.test(cmdText) ? cmdText : `/usr/bin/${cmdText}`}`, files: ['auth'] });
  logEvent(ctx, { ident: 'sudo', msg: `pam_unix(sudo:session): session opened for user ${target}(uid=${state.users[target].uid}) by ${user}(uid=${state.users[user].uid})`, files: ['auth'] });
  let status = 0;
  try {
    if ((f.has('i') || f.has('s')) && !rest.length) {
      pushSession(ctx, target, { login: f.has('i') });
      return 0;
    }
    if ((f.has('i') || f.has('s')) && rest.length) return await runAs(ctx, target, (c) => execLine(c, rest.join(' ')), []);
    if (f.has('l')) {
      ctx.out(commandFn(ctx, rest[0]) ? `${/^\//.test(rest[0]) ? rest[0] : '/usr/bin/' + rest[0]}\n` : '');
      return commandFn(ctx, rest[0]) ? 0 : 1;
    }
    const name = rest[0];
    if (BUILTINS.has(name) && !['echo', 'pwd', 'true', 'false', 'test', 'printf', 'kill'].includes(name)) {
      ctx.err(`sudo: ${name}: command not found\n`);
      status = 1;
    } else if (name === 'su' || name === 'bash' || name === 'sh') {
      status = await runAs(ctx, target, commandFn(ctx, name), rest.slice(1));
    } else {
      const fn = commandFn(ctx, name.replace(/^.*\//, ''));
      if (!fn) {
        ctx.err(`sudo: ${name}: command not found\n`);
        status = 1;
      } else status = await runAs(ctx, target, fn, rest.slice(1));
    }
  } finally {
    logEvent(ctx, { ident: 'sudo', msg: `pam_unix(sudo:session): session closed for user ${target}`, files: ['auth'] });
  }
  return status;
}

export async function su(ctx, args) {
  const { state } = ctx;
  let login = false;
  let cmd = null;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-' || a === '-l' || a === '--login') login = true;
    else if (a === '-c' || a === '--command') cmd = args[++i];
    else if (a.startsWith('-') && a.length > 1 && a !== '--') {
      ctx.err(`su: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'su --help' for more information.\n`);
      return 1;
    } else rest.push(a);
  }
  const target = rest[0] ?? 'root';
  if (!state.users[target]) {
    ctx.err(`su: user ${target} does not exist or the user entry does not contain all the required fields\n`);
    return 1;
  }
  if (state.user !== 'root') {
    const ok = await askPassword(ctx, target, 'Password: ', { tries: 1 });
    if (!ok) {
      logEvent(ctx, { ident: 'su', msg: `pam_unix(su:auth): authentication failure; logname=${state.user} uid=${state.users[state.user].uid} euid=0 tty=/dev/pts/0 ruser=${state.user} rhost=  user=${target}`, files: ['auth'] });
      ctx.err('su: Authentication failure\n');
      return 1;
    }
  }
  logEvent(ctx, { ident: 'su', pid: 1500, msg: `(to ${target}) ${state.user} on pts/0`, files: ['auth'] });
  if (cmd !== null) return runAs(ctx, target, (c) => execLine(c, cmd), []);
  pushSession(ctx, target, { login });
  return 0;
}

export async function bash(ctx, args) {
  const i = args.indexOf('-c');
  if (i >= 0) return execLine(ctx, args[i + 1] ?? '');
  pushSession(ctx, ctx.state.user, { login: false });
  return 0;
}

export function logout(ctx) {
  if (ctx.state.os.stack.length) return exit(ctx);
  ctx.err(`${ctx.shell.sh}: logout: not login shell: use \`exit'\n`);
  return 1;
}

// ---- id, groups, logname ----
export function id(ctx, args) {
  const { state } = ctx;
  const flags = new Set();
  const names = [];
  for (const a of args) {
    if (/^-[ugGnrz]+$/.test(a)) for (const c of a.slice(1)) flags.add(c);
    else if (a.startsWith('-')) {
      ctx.err(`id: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'id --help' for more information.\n`);
      return 1;
    } else names.push(a);
  }
  const name = names[0] ?? state.user;
  const u = state.users[name];
  if (!u) {
    ctx.err(`id: ‘${name}’: no such user\n`);
    return 1;
  }
  const gname = (g) => (flags.has('n') ? g : state.gids[g]);
  if (flags.has('u')) ctx.out(`${flags.has('n') ? name : u.uid}\n`);
  else if (flags.has('g')) ctx.out(`${gname(u.groups[0])}\n`);
  else if (flags.has('G')) ctx.out(u.groups.map(gname).join(' ') + '\n');
  else ctx.out(`uid=${u.uid}(${name}) gid=${u.gid}(${u.groups[0]}) groups=${u.groups.map((g) => `${state.gids[g]}(${g})`).join(',')}\n`);
  return 0;
}

export function groups(ctx, args) {
  const { state } = ctx;
  if (!args.length) {
    ctx.out(state.users[state.user].groups.join(' ') + '\n');
    return 0;
  }
  let st = 0;
  for (const n of args) {
    if (!state.users[n]) {
      ctx.err(`groups: ‘${n}’: no such user\n`);
      st = 1;
    } else ctx.out(`${n} : ${state.users[n].groups.join(' ')}\n`);
  }
  return st;
}

export function logname(ctx) {
  ctx.out((ctx.state.os.stack[0]?.user ?? ctx.state.user) + '\n');
  return 0;
}

// ---- date ----
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function strftime(fmt, d, tz) {
  const x = parts(d, tz);
  const h = Number(x.hh);
  const wdIdx = WD.findIndex((n) => n.startsWith(x.wd));
  const start = Date.UTC(x.year, 0, 1);
  const yday = Math.floor((Date.UTC(x.year, x.mo - 1, x.day) - start) / 86400000) + 1;
  const abbr = tzAbbr(d, tz);
  const map = {
    Y: x.year, m: p2(x.mo), d: p2(x.day), e: String(x.day).padStart(2, ' '), H: x.hh, M: x.mm, S: x.ss, y: String(x.year).slice(2), b: x.mon, h: x.mon, B: MONTHS[x.mo - 1],
    a: x.wd, A: WD[wdIdx], j: String(yday).padStart(3, '0'), Z: abbr, z: tzOffset(d, tz).replace(':', ''), s: Math.floor(d.getTime() / 1000), F: `${x.year}-${p2(x.mo)}-${p2(x.day)}`,
    T: `${x.hh}:${x.mm}:${x.ss}`, R: `${x.hh}:${x.mm}`, p: h < 12 ? 'AM' : 'PM', I: p2(h % 12 || 12), D: `${p2(x.mo)}/${p2(x.day)}/${String(x.year).slice(2)}`, u: wdIdx || 7, w: wdIdx,
    n: '\n', t: '\t', '%': '%', k: String(h).padStart(2, ' '), l: String(h % 12 || 12).padStart(2, ' '), N: '000000000',
  };
  map.r = `${map.I}:${x.mm}:${x.ss} ${map.p}`;
  map.c = `${x.wd} ${x.mon} ${map.e} ${map.T} ${x.year}`;
  map.x = map.D;
  map.X = map.T;
  return fmt.replace(/%([A-Za-z%])/g, (m, c) => (c in map ? String(map[c]) : m));
}

export function date(ctx, args) {
  const { state, vfs } = ctx;
  let d = vfs.now();
  let tz = state.tz;
  let fmt = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-u' || a === '--utc' || a === '--universal') tz = 'UTC';
    else if (a === '-d' || a === '--date' || a.startsWith('--date=')) {
      const v = a.startsWith('--date=') ? a.slice(7) : args[++i];
      const r = parseDate(v, d, tz);
      if (!r) {
        ctx.err(`date: invalid date ‘${v}’\n`);
        return 1;
      }
      d = r;
    } else if (a === '-I' || a === '--iso-8601') fmt = '%F';
    else if (a === '-R' || a === '--rfc-email') fmt = '%a, %d %b %Y %T %z';
    else if (a === '-s' || a === '--set') {
      ctx.err('date: cannot set date: Operation not permitted\n');
      ctx.out(strftime('%a %b %e %r %Z %Y', d, tz) + '\n');
      return 1;
    } else if (a.startsWith('+')) fmt = a.slice(1);
    else if (a.startsWith('-')) {
      ctx.err(`date: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'date --help' for more information.\n`);
      return 1;
    } else {
      ctx.err(`date: invalid date ‘${a}’\n`);
      return 1;
    }
  }
  ctx.out(strftime(fmt ?? '%a %b %e %r %Z %Y', d, tz) + '\n');
  return 0;
}

export function parseDate(v, now, tz) {
  const s = v.trim().toLowerCase();
  if (s === 'now' || s === 'today') return now;
  if (s === 'tomorrow') return new Date(now.getTime() + 86400000);
  if (s === 'yesterday') return new Date(now.getTime() - 86400000);
  let m = /^@(-?\d+)$/.exec(s);
  if (m) return new Date(Number(m[1]) * 1000);
  m = /^(\d+) (second|minute|hour|day|week)s?( ago)?$/.exec(s);
  if (m) {
    const unit = { second: 1000, minute: 60000, hour: 3600000, day: 86400000, week: 604800000 }[m[2]];
    return new Date(now.getTime() + (m[3] ? -1 : 1) * Number(m[1]) * unit);
  }
  m = /^(\d{4})-(\d{2})-(\d{2})(?:[ t](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (m) {
    const off = tzOffset(now, tz);
    const t = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] ?? '00'}:${m[5] ?? '00'}:${m[6] ?? '00'}${off}`);
    return Number.isNaN(t.getTime()) ? null : t;
  }
  return null;
}

// ---- uptime, who, w, last, users ----
function up(state, now) {
  const sec = Math.floor((now - state.os.boot) / 1000);
  return { sec, d: Math.floor(sec / 86400), h: Math.floor((sec % 86400) / 3600), m: Math.floor((sec % 3600) / 60) };
}

function nUsers(state) {
  return state.os.logins.filter((l) => l.out === null).length;
}

function uptimeLine(ctx) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const u = up(state, now);
  const n = nUsers(state);
  const days = u.d ? `${u.d} day${u.d > 1 ? 's' : ''}, ` : '';
  const hm = u.h ? `${String(u.h).padStart(2)}:${p2(u.m)}` : `${u.m} min`;
  return ` ${clock(now, state.tz)} up ${days}${hm},  ${n} user${n === 1 ? '' : 's'},  load average: 0.00, 0.01, 0.00`;
}

export function uptime(ctx, args) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const u = up(state, now);
  if (args.includes('-p') || args.includes('--pretty')) {
    const bits = [];
    if (u.d) bits.push(`${u.d} day${u.d > 1 ? 's' : ''}`);
    if (u.h) bits.push(`${u.h} hour${u.h > 1 ? 's' : ''}`);
    bits.push(`${u.m} minute${u.m === 1 ? '' : 's'}`);
    ctx.out(`up ${bits.join(', ')}\n`);
  } else if (args.includes('-s') || args.includes('--since')) ctx.out(`${iso(state.os.boot, state.tz)}\n`);
  else if (args.includes('-V') || args.includes('--version')) ctx.out('uptime from procps-ng 4.0.4\n');
  else ctx.out(uptimeLine(ctx) + '\n');
  return 0;
}

export function who(ctx, args) {
  const { state } = ctx;
  const tz = state.tz;
  const row = (l) => `${l.user.padEnd(8)} ${l.tty.padEnd(12)} ${iso(new Date(l.login), tz).slice(0, 16)} (${l.from})`;
  if (args.includes('-b') || args.includes('--boot')) {
    ctx.out(`         system boot  ${iso(state.os.boot, tz).slice(0, 16)}\n`);
    return 0;
  }
  if (args.includes('-q') || args.includes('--count')) {
    const names = state.os.logins.filter((l) => l.out === null).map((l) => l.user);
    ctx.out(`${names.join(' ')}\n# users=${names.length}\n`);
    return 0;
  }
  if (args.join(' ') === 'am i' || args.includes('-m')) {
    const l = state.os.logins.find((x) => x.out === null);
    if (l) ctx.out(row({ ...l, user: l.user }) + '\n');
    return 0;
  }
  const H = args.includes('-H') || args.includes('--heading');
  if (H) ctx.out('NAME     LINE         TIME             COMMENT\n');
  for (const l of state.os.logins.filter((x) => x.out === null)) ctx.out(row(l) + '\n');
  return 0;
}

export function users(ctx) {
  ctx.out(ctx.state.os.logins.filter((l) => l.out === null).map((l) => l.user).join(' ') + '\n');
  return 0;
}

export function w(ctx, args) {
  const { state, vfs } = ctx;
  const noHeader = args.includes('-h') || args.includes('--no-header');
  if (!noHeader) ctx.out(uptimeLine(ctx) + '\n');
  const short = args.includes('-s');
  if (!noHeader) ctx.out(short ? 'USER     TTY      FROM             IDLE WHAT\n' : 'USER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n');
  for (const l of state.os.logins.filter((x) => x.out === null)) {
    const login = clock(new Date(l.login), state.tz).slice(0, 5);
    ctx.out(short
      ? `${l.user.padEnd(8)} ${l.tty.padEnd(8)} ${l.from.padEnd(16)} ${'0.00s'.padStart(4)} w\n`
      : `${l.user.padEnd(8)} ${l.tty.padEnd(8)} ${l.from.padEnd(16)} ${login.padEnd(8)} ${'0.00s'.padStart(6)} ${'0.03s'.padStart(6)} ${'0.00s'.padStart(6)} w\n`);
  }
  void vfs;
  return 0;
}

export function last(ctx, args) {
  const { state } = ctx;
  const tz = state.tz;
  let n = Infinity;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-n' || args[i] === '-l') n = Number(args[++i]);
    else if (/^-\d+$/.test(args[i])) n = Number(args[i].slice(1));
  }
  const day = (d) => { const x = parts(d, tz); return `${x.wd} ${x.mon} ${String(x.day).padStart(2, ' ')} ${x.hh}:${x.mm}`; };
  const rows = [];
  for (const l of [...state.os.logins].reverse()) rows.push(`${l.user.padEnd(8)} ${l.tty.padEnd(12)} ${l.from.padEnd(16)} ${day(new Date(l.login))}   ${l.out === null ? 'still logged in' : `- ${clock(new Date(l.out), tz).slice(0, 5)}`}`);
  rows.push(`${'reboot'.padEnd(8)} ${'system boot'.padEnd(12)} ${'6.8.0-31-generic'.padEnd(16)} ${day(state.os.boot)}   still running`);
  const shown = rows.slice(0, n);
  ctx.out(shown.join('\n') + `\n\nwtmp begins ${parts(state.os.boot, tz).wd} ${stamp(state.os.boot, tz).slice(0, 12)} ${parts(state.os.boot, tz).year}\n`.replace(/ {2}(\d)/, ' $1'));
  return 0;
}

// ---- 환경, 별칭, 위치 ----
const ID_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function exportCmd(ctx, args) {
  const { state } = ctx;
  const items = args.filter((a) => a !== '-p');
  if (!items.length) {
    const env = { ...state.env, OLDPWD: state.oldpwd };
    for (const k of Object.keys(env).sort()) if (env[k] != null) ctx.out(`declare -x ${k}="${env[k]}"\n`);
    return 0;
  }
  let st = 0;
  for (const a of items) {
    if (a === '-n') continue;
    const eq = a.indexOf('=');
    const k = eq < 0 ? a : a.slice(0, eq);
    if (!ID_RE.test(k)) {
      ctx.err(`${ctx.shell.sh}: export: \`${a}': not a valid identifier\n`);
      st = 1;
    } else if (eq >= 0) state.env[k] = a.slice(eq + 1);
  }
  return st;
}

export function unset(ctx, args) {
  for (const a of args.filter((x) => !x.startsWith('-'))) delete ctx.state.env[a];
  return 0;
}

const SHOW_PLAIN = new Set(['ll', 'la', 'l']);
const aliasText = (k, v) => `alias ${k}='${SHOW_PLAIN.has(k) ? v.replace(/^ls --color=auto (?=-)/, 'ls ') : v}'`;

export function alias(ctx, args) {
  const al = ctx.profile.aliases;
  const items = args.filter((a) => a !== '-p');
  if (!items.length) {
    for (const k of Object.keys(al).sort()) ctx.out(aliasText(k, al[k]) + '\n');
    return 0;
  }
  let st = 0;
  for (const a of items) {
    const eq = a.indexOf('=');
    if (eq < 0) {
      if (Object.hasOwn(al, a)) ctx.out(aliasText(a, al[a]) + '\n');
      else {
        ctx.err(`${ctx.shell.sh}: alias: ${a}: not found\n`);
        st = 1;
      }
    } else al[a.slice(0, eq)] = a.slice(eq + 1);
  }
  return st;
}

export function unalias(ctx, args) {
  const al = ctx.profile.aliases;
  if (!args.length) {
    ctx.err('unalias: usage: unalias [-a] name [name ...]\n');
    return 2;
  }
  let st = 0;
  for (const a of args) {
    if (a === '-a') for (const k of Object.keys(al)) delete al[k];
    else if (Object.hasOwn(al, a)) delete al[a];
    else {
      ctx.err(`${ctx.shell.sh}: unalias: ${a}: not found\n`);
      st = 1;
    }
  }
  return st;
}

export function findInPath(ctx, name, all = false) {
  const found = [];
  if (name.includes('/')) {
    const n = ctx.vfs.stat(name, ctx.state.cwd);
    return n && n.type === 'f' && n.mode & 0o111 ? [name] : [];
  }
  for (const dir of (ctx.state.env.PATH ?? '').split(':')) {
    const n = ctx.vfs.stat(`${dir}/${name}`, '/');
    if (n && n.type === 'f' && n.mode & 0o111) {
      found.push(`${dir}/${name}`);
      if (!all) break;
    }
  }
  return found;
}

export function type(ctx, args) {
  const al = ctx.profile.aliases;
  let st = 0;
  const t = args.includes('-t');
  const pOnly = args.includes('-p') || args.includes('-P');
  for (const n of args.filter((a) => !a.startsWith('-'))) {
    if (!pOnly && Object.hasOwn(al, n)) ctx.out(t ? 'alias\n' : `${n} is aliased to \`${SHOW_PLAIN.has(n) ? al[n].replace(/^ls --color=auto (?=-)/, 'ls ') : al[n]}'\n`);
    else if (!pOnly && BUILTINS.has(n)) ctx.out(t ? 'builtin\n' : `${n} is a shell builtin\n`);
    else {
      const f = findInPath(ctx, n);
      if (f.length) ctx.out(t ? 'file\n' : pOnly ? `${f[0]}\n` : `${n} is ${f[0]}\n`);
      else {
        if (!t) ctx.err(`${ctx.shell.sh}: type: ${n}: not found\n`);
        st = 1;
      }
    }
  }
  return st;
}

export function which(ctx, args) {
  const all = args.includes('-a');
  let st = 0;
  const names = args.filter((a) => !a.startsWith('-'));
  if (!names.length) return 1;
  for (const n of names) {
    const f = findInPath(ctx, n, all);
    if (!f.length) st = 1;
    for (const p of f) ctx.out(p + '\n');
  }
  return st;
}

export function whereis(ctx, args) {
  if (!args.length) {
    ctx.err('Usage: whereis [options] [-BMS <dir>... -f] <name>\n');
    return 1;
  }
  for (const n of args.filter((a) => !a.startsWith('-'))) {
    const bins = findInPath(ctx, n, true).filter((p) => !p.startsWith('/bin') && !p.startsWith('/sbin'));
    const man = bins.length ? [`/usr/share/man/man${bins[0].includes('sbin') ? 8 : 1}/${n}.${bins[0].includes('sbin') ? 8 : 1}.gz`] : [];
    ctx.out(`${n}:${[...bins, ...man].map((p) => ' ' + p).join('')}\n`);
  }
  return 0;
}

export async function env(ctx, args) {
  const { state } = ctx;
  let i = 0;
  const set = {};
  const unsetK = [];
  let clean = false;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-i' || a === '-') clean = true;
    else if (a === '-u') unsetK.push(args[++i]);
    else if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(a)) set[a.slice(0, a.indexOf('='))] = a.slice(a.indexOf('=') + 1);
    else break;
  }
  const cmd = args.slice(i);
  const base = clean ? {} : { ...state.env, USER: state.user, PWD: state.cwd };
  for (const k of unsetK) delete base[k];
  Object.assign(base, set);
  if (!cmd.length) {
    for (const [k, v] of Object.entries(base)) ctx.out(`${k}=${v}\n`);
    if (!clean) ctx.out('_=/usr/bin/env\n');
    return 0;
  }
  const fn = commandFn(ctx, cmd[0]);
  if (!fn) {
    ctx.err(`env: ‘${cmd[0]}’: No such file or directory\n`);
    return 127;
  }
  const saved = state.env;
  state.env = clean ? { ...set } : { ...saved, ...set };
  try {
    return await fn(ctx, cmd.slice(1));
  } finally {
    state.env = saved;
  }
}

export function printenv(ctx, args) {
  const env = { ...ctx.state.env, USER: ctx.state.user, PWD: ctx.state.cwd };
  if (!args.length) {
    for (const [k, v] of Object.entries(env)) ctx.out(`${k}=${v}\n`);
    return 0;
  }
  let st = 0;
  for (const a of args) {
    if (Object.hasOwn(env, a)) ctx.out(env[a] + '\n');
    else st = 1;
  }
  return st;
}

export function umask(ctx, args) {
  const os = ctx.state.os;
  os.umask ??= '0022';
  if (args[0] && /^[0-7]{1,4}$/.test(args[0])) {
    os.umask = args[0].padStart(4, '0');
    return 0;
  }
  if (args[0] && args[0] !== '-S') {
    ctx.err(`${ctx.shell.sh}: umask: ${args[0]}: octal number out of range\n`);
    return 1;
  }
  if (args[0] === '-S') {
    const m = Number.parseInt(os.umask, 8);
    const sym = (shift) => { const b = (~m >> shift) & 7; return (b & 4 ? 'r' : '') + (b & 2 ? 'w' : '') + (b & 1 ? 'x' : ''); };
    ctx.out(`u=${sym(6)},g=${sym(3)},o=${sym(0)}\n`);
  } else ctx.out(os.umask + '\n');
  return 0;
}

export const trueCmd = () => 0;
export const falseCmd = () => 1;

export function sleep(ctx, args) {
  if (!args.length) {
    ctx.err("sleep: missing operand\nTry 'sleep --help' for more information.\n");
    return 1;
  }
  for (const a of args) {
    if (!/^\d+(\.\d+)?[smhd]?$/.test(a)) {
      ctx.err(`sleep: invalid time interval ‘${a}’\nTry 'sleep --help' for more information.\n`);
      return 1;
    }
  }
  return 0;
}

export function testCmd(name) {
  return (ctx, args0) => {
    let args = args0;
    if (name === '[') {
      if (args[args.length - 1] !== ']') {
        ctx.err(`${ctx.shell.sh}: [: missing \`]'\n`);
        return 2;
      }
      args = args.slice(0, -1);
    }
    let neg = false;
    if (args[0] === '!') {
      neg = true;
      args = args.slice(1);
    }
    const { vfs, state } = ctx;
    let r;
    const node = (p) => vfs.stat(p, state.cwd);
    if (args.length === 0) r = false;
    else if (args.length === 1) r = args[0] !== '';
    else if (args.length === 2) {
      const [op, v] = args;
      const n = node(v);
      const tab = {
        '-e': () => Boolean(n), '-f': () => n?.type === 'f', '-d': () => n?.type === 'd', '-s': () => Boolean(n) && vfs.size(n) > 0, '-L': () => vfs.stat(v, state.cwd, false)?.type === 'l',
        '-r': () => Boolean(n) && (state.user === 'root' || Boolean(n.mode & 0o444)), '-w': () => Boolean(n) && (state.user === 'root' || Boolean(n.mode & 0o222)), '-x': () => Boolean(n) && Boolean(n.mode & 0o111),
        '-z': () => v === '', '-n': () => v !== '',
      };
      if (!tab[op]) {
        ctx.err(`${ctx.shell.sh}: ${name}: ${op}: unary operator expected\n`);
        return 2;
      }
      r = tab[op]();
    } else if (args.length === 3) {
      const [a, op, b] = args;
      const num = { '-eq': (x, y) => x === y, '-ne': (x, y) => x !== y, '-lt': (x, y) => x < y, '-le': (x, y) => x <= y, '-gt': (x, y) => x > y, '-ge': (x, y) => x >= y };
      if (op === '=' || op === '==') r = a === b;
      else if (op === '!=') r = a !== b;
      else if (num[op]) {
        if (!/^-?\d+$/.test(a) || !/^-?\d+$/.test(b)) {
          ctx.err(`${ctx.shell.sh}: ${name}: ${/^-?\d+$/.test(a) ? b : a}: integer expression expected\n`);
          return 2;
        }
        r = num[op](Number(a), Number(b));
      } else {
        ctx.err(`${ctx.shell.sh}: ${name}: ${op}: binary operator expected\n`);
        return 2;
      }
    } else {
      ctx.err(`${ctx.shell.sh}: ${name}: too many arguments\n`);
      return 2;
    }
    return r !== neg ? 0 : 1;
  };
}

export function printf(ctx, args) {
  if (!args.length) {
    ctx.err('printf: usage: printf [-v var] format [arguments]\n');
    return 2;
  }
  const [fmt, ...vals] = args;
  const esc = (s) => s.replace(/\\(n|t|r|\\|"|a|0[0-7]{0,2})/g, (m, c) => ({ n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', a: '\x07' })[c] ?? String.fromCharCode(parseInt(c, 8) || 0));
  let vi = 0;
  const once = () => {
    let used = false;
    const out = esc(fmt).replace(/%(-?\d*)(?:\.(\d+))?([sdifxXoc%b])/g, (m, w, pr, c) => {
      if (c === '%') return '%';
      used = true;
      const v = vals[vi++];
      let s;
      if (c === 's' || c === 'b') s = v === undefined ? '' : String(v);
      else if (c === 'c') s = (v ?? '').slice(0, 1);
      else if (c === 'd' || c === 'i') s = String(Number.parseInt(v ?? '0', 10) || 0);
      else if (c === 'f') s = (Number.parseFloat(v ?? '0') || 0).toFixed(pr === undefined ? 6 : Number(pr));
      else if (c === 'x') s = (Number.parseInt(v ?? '0', 10) || 0).toString(16);
      else if (c === 'X') s = (Number.parseInt(v ?? '0', 10) || 0).toString(16).toUpperCase();
      else s = (Number.parseInt(v ?? '0', 10) || 0).toString(8);
      if (c === 's' && pr !== undefined) s = s.slice(0, Number(pr));
      const wd = Math.abs(Number(w || 0));
      return w.startsWith('-') ? s.padEnd(wd) : s.padStart(wd);
    });
    return { out, used };
  };
  let r = once();
  ctx.out(r.out);
  while (r.used && vi < vals.length) {
    r = once();
    ctx.out(r.out);
  }
  return 0;
}

export function man(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-') && !/^\d$/.test(a));
  if (!names.length) {
    ctx.err("What manual page do you want?\nFor example, try 'man man'.\n");
    return 1;
  }
  const cat = flattenCatalog(ctx.profile.catalog);
  let st = 0;
  for (const n of names) {
    const c = cat.find((x) => x.name === n);
    if (!c) {
      ctx.err(`No manual entry for ${n}\n`);
      st = 16;
      continue;
    }
    const up = n.toUpperCase();
    ctx.out(`${up}(1)${' '.repeat(Math.max(1, 30 - up.length * 2))}시뮬레이터 요약 매뉴얼${' '.repeat(Math.max(1, 30 - up.length * 2))}${up}(1)\n\nNAME\n       ${n} - ${c.desc}\n\nSYNOPSIS\n       ${c.usage}\n`);
    if (c.options.length) ctx.out('\nOPTIONS\n' + c.options.map(([o, d]) => `       ${o}\n              ${d}\n`).join(''));
    if (c.examples.length) ctx.out('\nEXAMPLES\n' + c.examples.map(([e, d]) => `       ${e}\n              ${d}\n`).join(''));
    ctx.out('\n');
  }
  return st;
}

export function egrep(ctx, args) {
  ctx.err('egrep: warning: egrep is obsolescent; using grep -E\n');
  return coreCommands.grep(ctx, ['-E', ...args]);
}
export function fgrep(ctx, args) {
  ctx.err('fgrep: warning: fgrep is obsolescent; using grep -F\n');
  return coreCommands.grep(ctx, ['-F', ...args]);
}
