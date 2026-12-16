import { FsError } from '../../vfs.js';
import { dateParts } from '../../commands/util.js';
import { getopts, badOpt, pad, lpad, kv, dateStr, uptimeParts, newPid, hpDate } from './lib.js';
import { syncAccounts } from './state.js';
import { rcVar, doReboot } from './reboot.js';

const fmtTime = (ctx, d, tz) => {
  const p = dateParts(d, tz);
  return `${p.hh}:${p.mm}:${p.ss}`;
};

// ---------- 사용자 ----------
function groupsOf(state, name) {
  const u = state.users[name];
  const extra = state.groups.filter((g) => (state.os.members[g] ?? []).includes(name) && g !== u.groups[0]);
  return [u.groups[0], ...extra];
}

export function id(ctx, args) {
  const p = getopts(args, 'aGgunr');
  if (p.bad) return badOpt(ctx, 'id', 'id [-a] [user]', p.bad, 2);
  const name = p.rest[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`id: invalid user name: "${name}"\n`);
    return 1;
  }
  const gs = groupsOf(ctx.state, name);
  const gid = ctx.state.gids[gs[0]];
  if (p.flags.has('u')) ctx.out((p.flags.has('n') ? name : u.uid) + '\n');
  else if (p.flags.has('g')) ctx.out((p.flags.has('n') ? gs[0] : gid) + '\n');
  else if (p.flags.has('G')) ctx.out(gs.map((g) => (p.flags.has('n') ? g : ctx.state.gids[g])).join(' ') + '\n');
  else {
    const extra = p.flags.has('a') ? ` groups=${gs.map((g) => `${ctx.state.gids[g]}(${g})`).join(',')}` : '';
    ctx.out(`uid=${u.uid}(${name}) gid=${gid}(${gs[0]})${extra}\n`);
  }
  return 0;
}

export function groups(ctx, args) {
  const name = args[0] ?? ctx.state.user;
  if (!ctx.state.users[name]) {
    ctx.err(`groups: ${name} : Unknown user name\n`);
    return 1;
  }
  ctx.out(groupsOf(ctx.state, name).join(' ') + '\n');
  return 0;
}

const LOGIN_AT = new Date('2026-12-16T09:12:00+09:00');

function whoLine(ctx) {
  const p = dateParts(LOGIN_AT, ctx.state.tz);
  return `${pad(ctx.state.user, 10)} ${pad('pts/0', 12)} ${p.mon} ${String(p.day).padStart(2)} ${p.hh}:${p.mm}   (10.1.70.100)\n`;
}

export function who(ctx, args) {
  const p = getopts(args, 'rbqHuTa');
  if (p.bad) return badOpt(ctx, 'who', 'who [-abdHlmpqrstTu] [file]  |  who am i', p.bad, 2);
  const os = ctx.state.os;
  const bd = dateParts(os.boot, ctx.state.tz);
  if (p.flags.has('r')) {
    ctx.out(`         .       run-level ${os.runlevel}  ${bd.mon} ${String(bd.day).padStart(2)} ${bd.hh}:${bd.mm}     ${os.runlevel}    0    S\n`);
  } else if (p.flags.has('b')) ctx.out(`         .       system boot  ${bd.mon} ${String(bd.day).padStart(2)} ${bd.hh}:${bd.mm}\n`);
  else if (p.flags.has('q')) ctx.out(`${ctx.state.user}\n# users=1\n`);
  else ctx.out(whoLine(ctx));
  return 0;
}

export function w(ctx, args) {
  const p = getopts(args, 'hul');
  if (p.bad) return badOpt(ctx, 'w', 'w [-hlsuw] [user]', p.bad, 2);
  const up = uptimeParts(ctx);
  const d = dateParts(ctx.vfs.now(), ctx.state.tz);
  const h12 = Number(d.hh) % 12 || 12;
  if (!p.flags.has('h')) {
    ctx.out(` ${h12}:${d.mm}${Number(d.hh) < 12 ? 'am' : 'pm'}  up ${up.days} days, ${up.h}:${String(up.m).padStart(2, '0')},  1 user,  load average: 0.05, 0.04, 0.03\n`);
    ctx.out('User     tty       login@  idle   JCPU   PCPU  what\n');
  }
  ctx.out(`${pad(ctx.state.user, 8)} ${pad('pts/0', 8)} 9:12am        0      0  w\n`);
  return 0;
}

export function last(ctx, args) {
  const p = getopts(args, '', 'n', { digits: true });
  if (p.bad) return badOpt(ctx, 'last', 'last [-R] [-n number] [name ...] [tty ...]', p.bad, 2);
  ctx.out('root       pts/0        10.1.70.100      Wed Dec 16 09:12   still logged in\n');
  ctx.out('root       pts/0        10.1.70.100      Tue Dec 15 17:41 - 18:20  (00:38)\n');
  ctx.out('reboot     system boot                   Thu Nov 12 09:23\n');
  ctx.out('\nwtmps begins Thu Nov 12 09:23\n');
  return 0;
}

export function logins(ctx, args) {
  const p = getopts(args, 'dopstuxmaA', 'lgn');
  if (p.bad) return badOpt(ctx, 'logins', 'logins [-admopstux] [-g groups] [-l logins]', p.bad, 2);
  const sel = p.vals.l ? p.vals.l.split(',') : null;
  const rows = Object.entries(ctx.state.users).filter(([n]) => !sel || sel.includes(n)).sort((a, b) => a[1].uid - b[1].uid);
  for (const [n, u] of rows) ctx.out(`${pad(n, 16)} ${pad(u.uid, 8)} ${pad(u.groups[0], 16)} ${pad(ctx.state.gids[u.groups[0]], 8)} ${u.gecos ?? ''}\n`);
  return 0;
}

export async function passwd(ctx, args) {
  const p = getopts(args, 'lsduf');
  if (p.bad) return badOpt(ctx, 'passwd', 'passwd [-l] [-s] [-d] [name]', p.bad, 2);
  const name = p.rest[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`passwd: User ${name} does not exist\n`);
    return 1;
  }
  if (p.flags.has('s')) {
    ctx.out(`${pad(name, 10)}${u.locked ? 'LK' : u.pw === 'NP' ? 'NP' : 'PS'}\n`);
    return 0;
  }
  if (p.flags.has('l')) u.locked = true;
  else if (p.flags.has('u')) u.locked = false;
  else if (p.flags.has('d')) u.pw = 'NP';
  else {
    ctx.out(`Changing password for ${name}\n`);
    const a = await ctx.ask('New password: ');
    if (a.length < 6) {
      ctx.err('Password is too short - must be at least 6 characters.\n');
      return 1;
    }
    const b = await ctx.ask('Re-enter new password: ');
    if (a !== b) {
      ctx.err("They don't match; try again.\n");
      return 1;
    }
    u.locked = false;
    u.pw = 'PS';
  }
  syncAccounts(ctx.state, ctx.vfs);
  return 0;
}

const USAGE_UA = 'useradd [-u uid [-o]] [-g group] [-G group[,group...]] [-d dir] [-s shell] [-c comment] [-m] name';

export function useradd(ctx, args) {
  const p = getopts(args, 'mo', 'ugGdsck');
  if (p.bad) return badOpt(ctx, 'useradd', USAGE_UA, p.bad, 2);
  const { state, vfs } = ctx;
  const name = p.rest[0];
  if (!name || p.rest.length > 1) {
    ctx.err(`usage: ${USAGE_UA}\n`);
    return 2;
  }
  if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(name)) {
    ctx.err(`ERROR: Invalid user name "${name}"\n`);
    return 3;
  }
  if (state.users[name]) {
    ctx.err(`ERROR: User name "${name}" already exists\n`);
    return 9;
  }
  const grp = p.vals.g ?? 'users';
  if (!state.gids[grp] && state.gids[grp] !== 0) {
    ctx.err(`ERROR: Group "${grp}" does not exist\n`);
    return 6;
  }
  let uid = p.vals.u ? Number(p.vals.u) : state.os.nextUid;
  if (!Number.isInteger(uid) || uid < 0) {
    ctx.err(`ERROR: Invalid user id "${p.vals.u}"\n`);
    return 3;
  }
  if (Object.values(state.users).some((u) => u.uid === uid) && !p.flags.has('o')) {
    ctx.err(`ERROR: UID ${uid} is already in use\n`);
    return 4;
  }
  const sup = p.vals.G ? p.vals.G.split(',') : [];
  const missing = sup.find((g) => state.gids[g] === undefined);
  if (missing) {
    ctx.err(`ERROR: Group "${missing}" does not exist\n`);
    return 6;
  }
  if (!p.vals.u) state.os.nextUid = Math.max(state.os.nextUid, uid) + 1;
  const home = p.vals.d ?? `/home/${name}`;
  state.users[name] = { uid, gid: state.gids[grp], groups: [grp], gecos: p.vals.c ?? '', home, shell: p.vals.s ?? '/sbin/sh', pw: 'NP' };
  for (const g of sup) state.os.members[g] = [...(state.os.members[g] ?? []), name];
  if (p.flags.has('m')) {
    vfs.mkdirp(home, '/', { owner: name, group: grp });
    const n = vfs.stat(home, '/');
    n.owner = name;
    n.group = grp;
    const skel = vfs.stat('/etc/skel', '/');
    for (const [fname, f] of Object.entries(skel?.children ?? {})) {
      if (f.type !== 'f') continue;
      const c = vfs.writeFile(`${home}/${fname}`, '/', f.content, { owner: name, group: grp });
      c.mode = f.mode;
    }
  }
  syncAccounts(state, vfs);
  return 0;
}

export function usermod(ctx, args) {
  const p = getopts(args, 'mo', 'ugGdscl');
  if (p.bad) return badOpt(ctx, 'usermod', 'usermod [-u uid [-o]] [-g group] [-G group[,group...]] [-d dir [-m]] [-s shell] [-c comment] name', p.bad, 2);
  const { state } = ctx;
  const name = p.rest[0];
  if (!name) {
    ctx.err('usage: usermod [-u uid [-o]] [-g group] [-G group[,group...]] [-d dir [-m]] [-s shell] [-c comment] name\n');
    return 2;
  }
  const u = state.users[name];
  if (!u) {
    ctx.err(`ERROR: User "${name}" does not exist\n`);
    return 6;
  }
  if (p.vals.g) {
    if (state.gids[p.vals.g] === undefined) {
      ctx.err(`ERROR: Group "${p.vals.g}" does not exist\n`);
      return 6;
    }
    u.groups[0] = p.vals.g;
    u.gid = state.gids[p.vals.g];
  }
  if (p.vals.G !== undefined) {
    const gs = p.vals.G ? p.vals.G.split(',') : [];
    const missing = gs.find((g) => state.gids[g] === undefined);
    if (missing) {
      ctx.err(`ERROR: Group "${missing}" does not exist\n`);
      return 6;
    }
    for (const g of state.groups) state.os.members[g] = (state.os.members[g] ?? []).filter((m) => m !== name);
    for (const g of gs) state.os.members[g].push(name);
  }
  if (p.vals.u) u.uid = Number(p.vals.u);
  if (p.vals.s) u.shell = p.vals.s;
  if (p.vals.c !== undefined) u.gecos = p.vals.c;
  if (p.vals.d) {
    if (p.flags.has('m') && ctx.vfs.stat(u.home, '/')) {
      const node = ctx.vfs.stat(u.home, '/');
      ctx.vfs.remove(u.home, '/');
      ctx.vfs.put(p.vals.d, '/', node);
    }
    u.home = p.vals.d;
  }
  if (p.vals.l) {
    state.users[p.vals.l] = u;
    delete state.users[name];
    for (const g of state.groups) state.os.members[g] = (state.os.members[g] ?? []).map((m) => (m === name ? p.vals.l : m));
  }
  syncAccounts(state, ctx.vfs);
  return 0;
}

export function userdel(ctx, args) {
  const p = getopts(args, 'r');
  if (p.bad) return badOpt(ctx, 'userdel', 'userdel [-r] name', p.bad, 2);
  const name = p.rest[0];
  if (!name) {
    ctx.err('usage: userdel [-r] name\n');
    return 2;
  }
  const { state, vfs } = ctx;
  const u = state.users[name];
  if (!u) {
    ctx.err(`ERROR: User "${name}" does not exist\n`);
    return 6;
  }
  if (u.uid === 0 || name === state.user) {
    ctx.err(`ERROR: User "${name}" cannot be removed (in use)\n`);
    return 8;
  }
  if (p.flags.has('r') && vfs.stat(u.home, '/') && u.home !== '/') vfs.remove(u.home, '/');
  delete state.users[name];
  for (const g of state.groups) state.os.members[g] = (state.os.members[g] ?? []).filter((m) => m !== name);
  syncAccounts(state, vfs);
  return 0;
}

export function groupadd(ctx, args) {
  const p = getopts(args, 'o', 'g');
  if (p.bad) return badOpt(ctx, 'groupadd', 'groupadd [-g gid [-o]] group', p.bad, 2);
  const { state } = ctx;
  const name = p.rest[0];
  if (!name) {
    ctx.err('usage: groupadd [-g gid [-o]] group\n');
    return 2;
  }
  if (state.gids[name] !== undefined) {
    ctx.err(`ERROR: Group "${name}" already exists\n`);
    return 9;
  }
  const gid = p.vals.g ? Number(p.vals.g) : state.os.nextGid;
  if (Object.values(state.gids).includes(gid) && !p.flags.has('o')) {
    ctx.err(`ERROR: GID ${gid} is already in use\n`);
    return 4;
  }
  if (!p.vals.g) state.os.nextGid = gid + 1;
  state.gids[name] = gid;
  state.groups.push(name);
  state.os.members[name] = [];
  syncAccounts(state, ctx.vfs);
  return 0;
}

export function groupmod(ctx, args) {
  const p = getopts(args, 'o', 'gn');
  if (p.bad) return badOpt(ctx, 'groupmod', 'groupmod [-g gid [-o]] [-n name] group', p.bad, 2);
  const { state } = ctx;
  const name = p.rest[0];
  if (!name || state.gids[name] === undefined) {
    ctx.err(name ? `ERROR: Group "${name}" does not exist\n` : 'usage: groupmod [-g gid [-o]] [-n name] group\n');
    return name ? 6 : 2;
  }
  if (p.vals.g) state.gids[name] = Number(p.vals.g);
  if (p.vals.n) {
    state.gids[p.vals.n] = state.gids[name];
    delete state.gids[name];
    state.groups[state.groups.indexOf(name)] = p.vals.n;
    state.os.members[p.vals.n] = state.os.members[name];
    delete state.os.members[name];
    for (const u of Object.values(state.users)) u.groups = u.groups.map((g) => (g === name ? p.vals.n : g));
  }
  syncAccounts(state, ctx.vfs);
  return 0;
}

export function groupdel(ctx, args) {
  const { state } = ctx;
  const name = args[0];
  if (!name || args.length > 1) {
    ctx.err('usage: groupdel group\n');
    return 2;
  }
  if (state.gids[name] === undefined) {
    ctx.err(`ERROR: Group "${name}" does not exist\n`);
    return 6;
  }
  if (Object.values(state.users).some((u) => u.groups[0] === name)) {
    ctx.err(`ERROR: Cannot remove the primary group of a user\n`);
    return 10;
  }
  delete state.gids[name];
  state.groups.splice(state.groups.indexOf(name), 1);
  delete state.os.members[name];
  syncAccounts(state, ctx.vfs);
  return 0;
}

// ---------- 시스템 ----------
export function uname(ctx, args) {
  const p = getopts(args, 'asnrvmil');
  if (p.bad) return badOpt(ctx, 'uname', 'uname [-amnrsvil]', p.bad, 1);
  if (p.rest.length) {
    ctx.err('usage: uname [-amnrsvil]\n');
    return 1;
  }
  const u = ctx.profile.uname;
  const f = p.flags;
  const parts = { s: u.sysname, n: ctx.state.hostname, r: u.release, v: u.version, m: u.machine, i: ctx.profile.machineId, l: 'unlimited-user license' };
  if (f.has('a')) ctx.out(`${parts.s} ${parts.n} ${parts.r} ${parts.v} ${parts.m} ${parts.i} ${parts.l}\n`);
  else {
    const o = [...'snrvmil'].filter((k) => f.has(k)).map((k) => parts[k]);
    ctx.out((o.length ? o : [parts.s]).join(' ') + '\n');
  }
  return 0;
}

export function hostname(ctx, args) {
  if (!args.length) {
    ctx.out(ctx.state.hostname + '\n');
    return 0;
  }
  if (args.length > 1 || args[0].startsWith('-')) {
    ctx.err('usage: hostname [name-of-host]\n');
    return 1;
  }
  ctx.state.hostname = args[0];
  return 0;
}

export function uptime(ctx, args) {
  const p = getopts(args, 'Vu');
  if (p.bad) return badOpt(ctx, 'uptime', 'uptime [-Vu]', p.bad, 1);
  const up = uptimeParts(ctx);
  const d = dateParts(ctx.vfs.now(), ctx.state.tz);
  const h12 = Number(d.hh) % 12 || 12;
  ctx.out(` ${h12}:${d.mm}${Number(d.hh) < 12 ? 'am' : 'pm'}  up ${up.days} days, ${up.h}:${String(up.m).padStart(2, '0')},  1 user,  load average: 0.05, 0.04, 0.03\n`);
  return 0;
}

function stime(ctx, d) {
  const now = dateParts(ctx.vfs.now(), ctx.state.tz);
  const s = dateParts(d, ctx.state.tz);
  if (s.year === now.year && s.mon === now.mon && s.day === now.day) return `${s.hh}:${s.mm}:${s.ss}`;
  return `${s.mon} ${String(s.day).padStart(2, '0')}`;
}

export function ps(ctx, args) {
  const p = getopts(args, 'efAal', 'upt');
  if (p.bad) return badOpt(ctx, 'ps', 'ps [-aAdefHlcjLPRSTvyZ] [-G gidlist] [-g grplist] [-p proclist] [-t term] [-u uidlist] [-o format]', p.bad, 1);
  if (p.rest.length) {
    ctx.err(`ps: ${p.rest[0]}: illegal argument\nusage: ps [-aAdefHlcjLPRSTvyZ] [-p proclist] [-t term] [-u uidlist]\n`);
    return 1;
  }
  const os = ctx.state.os;
  const self = { pid: newPid(ctx.state), ppid: os.shellPid, user: ctx.state.user, cmd: `ps${args.length ? ' ' + args.join(' ') : ''}`, start: ctx.vfs.now(), tty: 'pts/0', time: '0:00', c: 0 };
  let list = [...os.procs, self];
  const all = p.flags.has('e') || p.flags.has('A');
  if (p.vals.u) list = list.filter((x) => p.vals.u.split(',').includes(x.user));
  else if (p.vals.p) list = list.filter((x) => p.vals.p.split(',').map(Number).includes(x.pid));
  else if (p.vals.t) list = list.filter((x) => x.tty === p.vals.t);
  else if (!all) list = list.filter((x) => x.tty === 'pts/0');
  list.sort((a, b) => a.pid - b.pid);
  if (p.flags.has('f') || p.flags.has('l')) {
    ctx.out('     UID   PID  PPID  C    STIME TTY       TIME COMMAND\n');
    for (const x of list) ctx.out(`${lpad(x.user, 8)} ${lpad(x.pid, 5)} ${lpad(x.ppid, 5)} ${lpad(x.c, 2)} ${lpad(stime(ctx, x.start), 8)} ${pad(x.tty, 7)} ${lpad(x.time, 5)} ${x.cmd}\n`);
  } else {
    ctx.out('   PID TTY       TIME COMMAND\n');
    for (const x of list) ctx.out(`${lpad(x.pid, 6)} ${pad(x.tty, 7)} ${lpad(x.time, 5)} ${x.cmd.split(' ')[0].replace(/^.*\//, '').replace(/^-/, '')}\n`);
  }
  return 0;
}

export function top(ctx, args) {
  const p = getopts(args, 'fsuqr', 'dn');
  if (p.bad) return badOpt(ctx, 'top', 'top [-s time] [-d count] [-n number] [-q] [-u] [-f file]', p.bad, 1);
  const os = ctx.state.os;
  const procs = [...os.procs].sort((a, b) => a.pid - b.pid);
  ctx.out(`System: ${ctx.state.hostname}${' '.repeat(Math.max(1, 50 - ctx.state.hostname.length))}${hpDate(ctx.vfs.now(), ctx.state.tz, ctx.profile.tzAbbr).replace(/^\w+ /, '')}\n`);
  ctx.out('Load averages:  0.05,  0.04,  0.03\n');
  ctx.out(`${procs.length + 1} processes: ${procs.length} sleeping, 1 running\n`);
  ctx.out('Cpu states:\nCPU   LOAD   USER   NICE    SYS   IDLE  BLOCK  SWAIT   INTR   SSYS\n');
  ctx.out(' 0    0.05   1.2%   0.0%   0.6%  98.2%   0.0%   0.0%   0.0%   0.0%\n---   ----   ----   ----   ----   ----   ----   -----   ----   ----\n');
  ctx.out('avg   0.05   1.2%   0.0%   0.6%  98.2%   0.0%   0.0%   0.0%   0.0%\n\n');
  ctx.out('Memory: 2312432K (1645220K) real, 3489012K (2236540K) virtual, 3816036K free  Page# 1/1\n\n');
  ctx.out('CPU TTY   PID USERNAME PRI NI   SIZE    RES STATE    TIME %WCPU  %CPU COMMAND\n');
  for (const x of procs.slice(0, 15)) ctx.out(` 0 ${pad(x.tty === '?' ? '?' : x.tty.replace('pts/', 'p'), 4)} ${lpad(x.pid, 5)} ${pad(x.user, 8)} 152  20  1560K  1100K sleep    ${lpad(x.time, 4)}  0.00  0.00 ${x.cmd.split(' ')[0].replace(/^.*\//, '')}\n`);
  return 0;
}

export function vmstat(ctx, args) {
  const p = getopts(args, 'dnSsf');
  if (p.bad) return badOpt(ctx, 'vmstat', 'vmstat [-dnS] [-f | -s] [interval [count]]', p.bad, 1);
  if (p.flags.has('s')) {
    ctx.out('     4 cpus\n     0 swap ins\n     0 swap outs\n     0 pages swapped in\n     0 pages swapped out\n 38214 total address trans. faults taken\n   212 page ins\n     0 page outs\n     0 pages paged in\n     0 pages paged out\n');
    return 0;
  }
  const count = p.rest[1] ? Number(p.rest[1]) : p.rest[0] ? 2 : 1;
  ctx.out('         procs           memory                   page                              faults       cpu\n');
  ctx.out('    r     b     w      avm    free   re   at    pi   po    fr   de    sr     in     sy    cs  us sy id\n');
  for (let i = 0; i < Math.max(1, count); i++) ctx.out('    1     0     0   589120  953780    0    0     0    0     0    0     0    211    312   156   1  1 98\n');
  return 0;
}

export function sar(ctx, args) {
  const p = getopts(args, 'uqdbrwcaA');
  if (p.bad) return badOpt(ctx, 'sar', 'sar [-ubdycwaqvmAMS] [-o file] t [n]', p.bad, 2);
  const interval = Number(p.rest[0]);
  if (!p.rest.length || !Number.isFinite(interval) || interval <= 0) {
    ctx.err('usage: sar [-ubdycwaqvmAMS] [-o file] t [n]\n       sar [-ubdycwaqvmAMS] [-s time] [-e time] [-i sec] [-f file]\n');
    return 2;
  }
  const n = p.rest[1] ? Number(p.rest[1]) : 1;
  const hdr = `${ctx.profile.uname.sysname} ${ctx.state.hostname} ${ctx.profile.uname.release} ${ctx.profile.uname.version} ${ctx.profile.uname.machine}    ${new Intl.DateTimeFormat('en-US', { timeZone: ctx.state.tz, month: '2-digit', day: '2-digit', year: '2-digit' }).format(ctx.vfs.now())}\n\n`;
  const base = ctx.vfs.now().getTime();
  const at = (i) => fmtTime(ctx, new Date(base + i * interval * 1000), ctx.state.tz);
  ctx.out(hdr);
  const mode = p.flags.has('q') ? 'q' : p.flags.has('d') ? 'd' : 'u';
  const heads = { u: '    %usr    %sys    %wio   %idle', q: '  runq-sz %runocc swpq-sz %swpocc', d: '   device   %busy   avque   r+w/s  blks/s  avwait  avserv' };
  const row = { u: '       1       1       0      98', q: '      1.0       5     0.0       0', d: '   disk1       0     0.5       1       8     0.1     3.0' };
  ctx.out(`${at(0)}${heads[mode]}\n`);
  for (let i = 1; i <= n; i++) ctx.out(`${at(i)}${row[mode]}\n`);
  if (n > 1) ctx.out(`\nAverage${row[mode]}\n`);
  return 0;
}

export function iostat(ctx, args) {
  const p = getopts(args, 'tIx');
  if (p.bad) return badOpt(ctx, 'iostat', 'iostat [-t] [interval [count]]', p.bad, 1);
  ctx.out('           device    bps    sps   msps\n');
  for (const d of ctx.state.os.disks) ctx.out(`${lpad(d.id, 16)}      0    0.0    1.0\n`);
  return 0;
}

export function swapinfo(ctx, args) {
  const p = getopts(args, 'tmkadfnqrs');
  if (p.bad) return badOpt(ctx, 'swapinfo', 'swapinfo [-mtadfnrMqw] [-s]', p.bad, 1);
  const os = ctx.state.os;
  const mb = p.flags.has('m');
  const v = (kb) => (mb ? Math.floor(kb / 1024) : kb);
  ctx.out(`${mb ? '             Mb      Mb      Mb' : '             Kb      Kb      Kb'}   PCT  START/      ${mb ? 'Mb' : 'Kb'}\n`);
  ctx.out('TYPE      AVAIL    USED    FREE  USED   LIMIT RESERVE  PRI  NAME\n');
  let tot = 0;
  for (const s of os.swaps) {
    const f = Object.entries(os.vgs).flatMap(([vn, vg]) => vg.lvs.map((lv) => ({ path: `/dev/${vn}/${lv.name}`, lv }))).find((x) => x.path === s.dev);
    const kb = (f?.lv.mb ?? 0) * 1024;
    tot += kb;
    ctx.out(`dev${lpad(v(kb), 12)}${lpad(0, 8)}${lpad(v(kb), 8)}${lpad('0%', 6)}${lpad(0, 8)}       -${lpad(s.pri, 5)}  ${s.dev}\n`);
  }
  const res = 1534256;
  ctx.out(`reserve${lpad('-', 8)}${lpad(v(res), 8)}${lpad(-v(res), 9)}\n`);
  const memKb = 6128468;
  const memUsed = 2312432;
  ctx.out(`memory${lpad(v(memKb), 9)}${lpad(v(memUsed), 8)}${lpad(v(memKb - memUsed), 8)}${lpad(Math.round((memUsed / memKb) * 100) + '%', 6)}\n`);
  if (p.flags.has('t')) {
    const totUsed = res + memUsed;
    const avail = tot + memKb;
    ctx.out(`total${lpad(v(avail), 11)}${lpad(v(totUsed), 8)}${lpad(v(avail - totUsed), 8)}${lpad(Math.round((totUsed / avail) * 100) + '%', 6)}       -       0       -\n`);
  }
  return 0;
}

export function swapon(ctx, args) {
  const p = getopts(args, 'a', 'p');
  if (p.bad) return badOpt(ctx, 'swapon', 'swapon [-p priority] device', p.bad, 1);
  const { os } = ctx.state;
  if (!p.rest.length) {
    ctx.err('usage: swapon [-p priority] device\n');
    return 1;
  }
  for (const dev of p.rest) {
    const m = /^\/dev\/(vg[^/]+)\/([^/]+)$/.exec(dev);
    const lv = m && os.vgs[m[1]]?.lvs.find((l) => l.name === m[2]);
    if (!lv) {
      ctx.err(`swapon: ${dev}: No such file or directory\n`);
      return 1;
    }
    if (lv.fs || os.swaps.some((s) => s.dev === dev)) {
      ctx.err(`swapon: ${dev}: Device busy\n`);
      return 1;
    }
    lv.swap = true;
    os.swaps.push({ dev, pri: Number(p.vals.p ?? 1) });
  }
  return 0;
}

export function machinfo(ctx, args) {
  const p = getopts(args, 'v');
  if (p.bad) return badOpt(ctx, 'machinfo', 'machinfo [-v]', p.bad, 1);
  ctx.out(`CPU info:
  4 Intel(R) Itanium(R) Processor 9350s (1.73 GHz, 24 MB)
          4.79 GT/s QPI, CPU version E0
          8 logical processors (2 per socket)

Memory: 16336 MB (15.95 GB)

Firmware info:
   Firmware revision:  01.31
   FP SWA driver revision: 1.18
   IPMI is supported on this system.
   BMC firmware revision: 1.60

Platform info:
   Model:                  "ia64 hp server rx6600"
   Machine ID number:      ${ctx.profile.machineId}
   Machine serial number:  SGH12345AB

OS info:
   Nodename:  ${ctx.state.hostname}
   Release:   HP-UX B.11.31
   Version:   U (unlimited-user license)
   Machine:   ia64
   ID Number: ${ctx.profile.machineId}
   vmunix _release_version:
@(#) $Revision: vmunix:    B.11.31_LR FLAVOR=perf
`);
  return 0;
}

export function model(ctx) {
  ctx.out('ia64 hp server rx6600\n');
  return 0;
}

const CONF = { PAGESIZE: '4096', PAGE_SIZE: '4096', CLK_TCK: '100', ARG_MAX: '2048000', PATH_MAX: '1023', NAME_MAX: '255', LONG_BIT: '64', KERNEL_BITS: '64', HW_CPU_SUPP_BITS: '64', _NPROCESSORS_CONF: '8', _NPROCESSORS_ONLN: '8', CHILD_MAX: '', _PHYS_PAGES: '4084117', MACHINE_MODEL: 'ia64 hp server rx6600', MACHINE_IDENT: 'SGH12345AB' };

export function getconf(ctx, args) {
  if (args.length < 1 || args.length > 2) {
    ctx.err('usage: getconf [-v specification] name [pathname]\n');
    return 2;
  }
  const name = args[0];
  if (name === 'OPEN_MAX' || name === 'CHILD_MAX') {
    const t = ctx.state.os.tunables;
    ctx.out((name === 'OPEN_MAX' ? t.maxfiles : t.maxuprc) + '\n');
    return 0;
  }
  if (!Object.hasOwn(CONF, name)) {
    ctx.err(`getconf: Unrecognized variable name ${name}\n`);
    return 2;
  }
  ctx.out(CONF[name] + '\n');
  return 0;
}

const SIGS = { HUP: 1, INT: 2, QUIT: 3, KILL: 9, TERM: 15, USR1: 16, USR2: 17 };

export function kill(ctx, args) {
  const os = ctx.state.os;
  if (args[0] === '-l') {
    ctx.out('1) HUP 2) INT 3) QUIT 9) KILL 15) TERM 16) USR1 17) USR2\n');
    return 0;
  }
  let sig = 15;
  let rest = args;
  if (args[0]?.startsWith('-')) {
    const s = args[0].slice(1);
    sig = /^\d+$/.test(s) ? Number(s) : SIGS[s.replace(/^SIG/, '')];
    if (!sig) {
      ctx.err(`sh: kill: ${args[0]}: bad signal name\n`);
      return 1;
    }
    rest = args.slice(1);
  }
  if (!rest.length) {
    ctx.err('usage: kill [-s signame | -signum | -signame] pid ...\n');
    return 2;
  }
  let status = 0;
  for (const a of rest) {
    const pid = Number(a);
    const i = os.procs.findIndex((x) => x.pid === pid);
    if (!Number.isInteger(pid) || (i < 0 && pid !== os.nextPid)) {
      ctx.err(`sh: ${a}: The specified process does not exist.\n`);
      status = 1;
    } else if (i >= 0 && os.procs[i].pid <= 4) {
      ctx.err(`sh: ${a}: Permission denied\n`);
      status = 1;
    } else if (i >= 0 && [1, 2, 3, 9, 15, 16, 17].includes(sig) && pid !== os.shellPid) {
      const [gone] = os.procs.splice(i, 1);
      if (gone.svc) os.services[gone.svc].running = false;
    }
  }
  return status;
}

export function sleep(ctx, args) {
  if (args.length !== 1 || !/^\d+$/.test(args[0])) {
    ctx.err('usage: sleep seconds\n');
    return 1;
  }
  return 0;
}

export function date(ctx, args) {
  const p = getopts(args, 'u');
  if (p.bad) return badOpt(ctx, 'date', 'date [-u] [+format]', p.bad, 2);
  const tz = p.flags.has('u') ? 'UTC' : ctx.state.tz;
  const abbr = p.flags.has('u') ? 'UTC' : ctx.profile.tzAbbr;
  const d = ctx.vfs.now();
  const f = dateParts(d, tz);
  const arg = p.rest[0];
  if (arg === undefined) {
    ctx.out(hpDate(d, tz, abbr) + '\n');
    return 0;
  }
  if (!arg.startsWith('+')) {
    ctx.err('date: bad conversion\n');
    return 1;
  }
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const mi = MON.findIndex((m) => m.startsWith(f.mon)) + 1;
  const two = (n) => String(n).padStart(2, '0');
  const map = { Y: f.year, y: two(f.year % 100), m: two(mi), d: two(f.day), e: String(f.day).padStart(2), H: f.hh, M: f.mm, S: f.ss, a: f.wd, A: WD[f.wd], b: f.mon, B: MON[mi - 1], Z: abbr, T: `${f.hh}:${f.mm}:${f.ss}`, D: `${two(mi)}/${two(f.day)}/${two(f.year % 100)}`, n: '\n', t: '\t', '%': '%' };
  ctx.out(arg.slice(1).replace(/%(.)/g, (m, c) => (c in map ? map[c] : m)) + '\n');
  return 0;
}

export function kctune(ctx, args) {
  const t = ctx.state.os.tunables;
  const def = ctx.state.os.tunableDefaults;
  const p = getopts(args, 'vSBqdCk');
  if (p.bad) return badOpt(ctx, 'kctune', 'kctune [-B] [-C] [-q] [-S] [-v] [tunable[=value] ...]', p.bad, 1);
  const hdr = 'Tunable                        Value  Expression  Changes\n';
  const line = (n, was) => `${pad(n, 24)}${lpad(t[n], 14)}  ${pad(t[n] === def[n] ? 'Default' : t[n], 11)} ${was !== undefined ? `Immed (was ${was})` : ''}\n`;
  if (!p.rest.length) {
    ctx.out(hdr);
    for (const n of Object.keys(t).sort()) ctx.out(line(n));
    return 0;
  }
  const changes = [];
  for (const a of p.rest) {
    const [n, v] = a.split('=');
    if (!Object.hasOwn(t, n)) {
      ctx.err(`ERROR:   Tunable ${n} is not known.\n`);
      return 1;
    }
    if (v === undefined) continue;
    if (!/^\d+$/.test(v)) {
      ctx.err(`ERROR:   Invalid value for ${n}: ${v}\n`);
      return 1;
    }
    changes.push([n, t[n]]);
    t[n] = Number(v);
  }
  if (changes.length) {
    if (!ctx.state.os.kcBackup) {
      ctx.state.os.kcBackup = true;
      ctx.out("       * The automatic 'backup' configuration has been updated.\n       * Future operations will ask whether to update the backup.\n");
    }
    ctx.out('       * The requested changes have been applied to the currently\n         running configuration.\n');
  }
  ctx.out(hdr);
  for (const a of p.rest) {
    const n = a.split('=')[0];
    const ch = changes.find((c) => c[0] === n);
    ctx.out(line(n, ch?.[1]));
  }
  return 0;
}

const CRON_RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];

function cronLineOk(line) {
  const f = line.trim().split(/\s+/);
  if (f.length < 6) return false;
  return CRON_RANGES.every(([lo, hi], i) => f[i].split(',').every((part) => {
    const m = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part);
    if (!m) return false;
    return [m[1], m[2]].every((v) => v === undefined || (Number(v) >= lo && Number(v) <= hi));
  }));
}

export function crontab(ctx, args) {
  const p = getopts(args, 'lre');
  if (p.bad) return badOpt(ctx, 'crontab', 'crontab [file]\n       crontab [-e | -l | -r]', p.bad, 1);
  const path = `/var/spool/cron/crontabs/${ctx.state.user}`;
  const { vfs } = ctx;
  if (p.flags.has('l')) {
    const n = vfs.stat(path, '/');
    if (!n) {
      ctx.err(`crontab: can't open your crontab file.\n`);
      return 1;
    }
    ctx.out(n.content);
    return 0;
  }
  if (p.flags.has('r')) {
    if (!vfs.stat(path, '/')) {
      ctx.err(`crontab: can't open your crontab file.\n`);
      return 1;
    }
    vfs.remove(path, '/');
    return 0;
  }
  if (p.flags.has('e')) {
    ctx.err('crontab: the simulator has no editor; use "crontab file" to install a file\n');
    return 1;
  }
  let text = ctx.stdin;
  if (p.rest.length) {
    try {
      text = vfs.readFile(p.rest[0], ctx.state.cwd);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`crontab: can't open your crontab file.\n`);
      return 1;
    }
  }
  const bad = text.split('\n').find((l) => l.trim() && !l.startsWith('#') && !cronLineOk(l));
  if (bad) {
    ctx.err(`crontab: error on previous line; unexpected character found in line.\ncrontab: errors detected in input, no crontab file generated.\n`);
    return 1;
  }
  vfs.writeFile(path, '/', text, { owner: ctx.state.user, group: 'sys', mode: 0o600 });
  return 0;
}

export function init(ctx, args) {
  const lv = args[0];
  if (args.length !== 1 || !/^[0-6sSqQabc]$/.test(lv)) {
    ctx.err('usage: init [0123456SsQqabc]\n');
    return 1;
  }
  if (lv === '0') {
    ctx.err('init: halting the system is not supported in this simulator\n');
    return 1;
  }
  if (lv === '6') {
    doReboot(ctx);
    return 0;
  }
  if (/\d/.test(lv)) ctx.state.os.runlevel = Number(lv);
  else if (lv.toLowerCase() === 's') ctx.state.os.runlevel = 'S';
  return 0;
}

// ---------- 서비스 스크립트 ----------
export function rcScript(key) {
  return (ctx, args) => {
    const svc = ctx.state.os.services[key];
    const os = ctx.state.os;
    const path = `/sbin/init.d/${svc.script}`;
    const act = args[0];
    if (args.length !== 1 || !['start', 'stop', 'start_msg', 'stop_msg'].includes(act)) {
      ctx.err(`usage: ${path} {start|stop|start_msg|stop_msg}\n`);
      return 1;
    }
    if (act === 'start_msg') return ctx.out(`Start ${svc.desc}\n`), 0;
    if (act === 'stop_msg') return ctx.out(`Stop ${svc.desc}\n`), 0;
    if (act === 'start') {
      const v = rcVar(ctx, svc);
      if (v.value !== '1') {
        ctx.out(`${svc.desc}: not configured to start (${v.name} is not 1 in ${v.file})\n`);
        return 2;
      }
      if (svc.running) {
        ctx.out(`${svc.desc} is already running\n`);
        return 0;
      }
      const pid = newPid(ctx.state);
      svc.running = true;
      svc.pid = pid;
      os.procs.push({ pid, ppid: 1, user: 'root', cmd: svc.cmd, start: ctx.vfs.now(), tty: '?', time: '0:00', c: 0, svc: key });
      ctx.out(`${svc.desc} started\n`);
      return 0;
    }
    if (!svc.running) {
      ctx.out(`${svc.desc} is not running\n`);
      return 1;
    }
    const i = os.procs.findIndex((x) => x.svc === key);
    if (i >= 0) os.procs.splice(i, 1);
    svc.running = false;
    ctx.out(`${svc.desc} stopped\n`);
    return 0;
  };
}

// ---------- tar ----------
export function tar(ctx, args) {
  const { vfs, state } = ctx;
  if (!args.length) {
    ctx.err('usage: tar -{txruc}[cvfblmopwAFLTXZ014578[]] [-C directory] [tarfile] [blocksize] [exclude-file] [-I include-file] files ...\n');
    return 2;
  }
  const key = args[0].replace(/^-/, '');
  let rest = args.slice(1);
  let archive = null;
  let mode = null;
  const v = key.includes('v');
  for (const ch of key) {
    if ('ctx'.includes(ch)) mode = ch;
    else if (ch === 'f') archive = rest.shift();
    else if (!'vpoAmlwFL'.includes(ch)) {
      ctx.err(`tar: ${ch}: unknown option\nusage: tar -{txruc}[cvfblmopwAFLTXZ014578[]] [tarfile] files ...\n`);
      return 2;
    }
  }
  if (!mode || !archive) {
    ctx.err('tar: tar archive name required (use the f key)\nusage: tar -{txruc}[cvfblmopwAFLTXZ014578[]] [tarfile] files ...\n');
    return 2;
  }
  if (mode === 'c') {
    const entries = [];
    const add = (shown, abs, node) => {
      const e = { p: shown, t: node.type, mode: node.mode, owner: node.owner, group: node.group, mtime: node.mtime.toISOString() };
      if (node.type === 'f') e.content = node.content;
      if (node.type === 'l') e.target = node.target;
      entries.push(e);
      if (v) ctx.out(node.type === 'd' ? `a ${shown}/ 0 blocks\n` : `a ${shown} ${Math.max(1, Math.ceil(vfs.size(node) / 512))} blocks\n`);
      if (node.type === 'd') for (const k of Object.keys(node.children).sort()) add(`${shown.replace(/\/$/, '')}/${k}`, `${abs}/${k}`, node.children[k]);
    };
    if (!rest.length) {
      ctx.err('tar: usage: no files specified\n');
      return 2;
    }
    let status = 0;
    for (const f of rest) {
      const r = vfs.lookup(f, state.cwd, false);
      if (!r) {
        ctx.err(`tar: ${f}: No such file or directory\n`);
        status = 1;
      } else add(f.replace(/\/$/, ''), r.path, r.node);
    }
    vfs.writeFile(archive, state.cwd, JSON.stringify({ tar: 1, entries }), { owner: state.user, group: 'sys' });
    return status;
  }
  let data;
  try {
    data = JSON.parse(vfs.readFile(archive, state.cwd));
    if (data.tar !== 1) throw new SyntaxError('format');
  } catch (e) {
    if (e instanceof FsError) {
      ctx.err(`tar: ${archive}: No such file or directory\n`);
      return 2;
    }
    if (!(e instanceof SyntaxError)) throw e;
    ctx.err('tar: directory checksum error\n');
    return 2;
  }
  const wanted = (e) => !rest.length || rest.some((r) => e.p === r || e.p.startsWith(r.replace(/\/$/, '') + '/'));
  for (const e of data.entries.filter(wanted)) {
    if (mode === 't') {
      if (v) {
        const d = dateParts(new Date(e.mtime), state.tz);
        const ms = `${e.t === 'd' ? 'd' : e.t === 'l' ? 'l' : '-'}${[6, 3, 0].map((s) => ((e.mode >> s) & 4 ? 'r' : '-') + ((e.mode >> s) & 2 ? 'w' : '-') + ((e.mode >> s) & 1 ? 'x' : '-')).join('')}`;
        ctx.out(`${ms}${lpad(`${state.users[e.owner]?.uid ?? 0}/${state.gids[e.group] ?? 0}`, 8)}${lpad(e.content?.length ?? 0, 8)} ${d.mon} ${String(d.day).padStart(2)} ${d.hh}:${d.mm} ${d.year} ${e.p}${e.t === 'd' ? '/' : ''}\n`);
      } else ctx.out(`${e.p}${e.t === 'd' ? '/' : ''}\n`);
      continue;
    }
    try {
      if (e.t === 'd') {
        if (!vfs.stat(e.p, state.cwd)) vfs.mkdirp(e.p, state.cwd, { owner: e.owner, group: e.group, mode: e.mode });
      } else if (e.t === 'l') {
        vfs.symlink(vfs.abs(e.p, state.cwd), e.target);
      } else {
        const n = vfs.writeFile(e.p, state.cwd, e.content, { owner: e.owner, group: e.group, mode: e.mode });
        n.mode = e.mode;
        n.mtime = new Date(e.mtime);
      }
      if (v) ctx.out(`x ${e.p}, ${e.content?.length ?? 0} bytes, ${e.t === 'f' ? Math.max(1, Math.ceil((e.content?.length ?? 0) / 512)) : 0} tape blocks\n`);
    } catch (err) {
      if (!(err instanceof FsError)) throw err;
      ctx.err(`tar: ${e.p}: ${err.message}\n`);
    }
  }
  return 0;
}
