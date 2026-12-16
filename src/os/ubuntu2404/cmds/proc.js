// 프로세스, 메모리, 디스크: ps, top, kill, pkill, pgrep, pidof, free, df, du, lsblk, mount, umount, findmnt, lscpu, lsmod, vmstat, nproc, blkid, swapon, sysctl
import { isRoot, table, clock, parts, humanKiB, dfHuman, logEvent, allowed } from '../lib.js';

const trunc = (u) => (u.length > 8 ? `${u.slice(0, 7)}+` : u);
const comm = (p) => {
  if (p.cmd.startsWith('[')) return p.cmd.slice(1, -1);
  const first = p.cmd.startsWith('sshd:') || p.cmd.startsWith('(') ? p.cmd.split(' ')[0] : p.cmd.split(' ')[0];
  return first.replace(/^-/, '').replace(/^@/, '').split('/').pop().replace(/:$/, '');
};

function startText(ctx, ms) {
  const { state, vfs } = ctx;
  const d = new Date(ms);
  const a = parts(d, state.tz);
  const n = parts(vfs.now(), state.tz);
  return a.year === n.year && a.mo === n.mo && a.day === n.day ? `${a.hh}:${a.mm}` : `${a.mon}${String(a.day).padStart(2, '0')}`;
}

function currentProc(ctx, cmd) {
  const { state } = ctx;
  const pid = state.os.nextPid++;
  const tty = state.os.procs.find((p) => p.tty.startsWith('pts/'))?.tty ?? 'pts/0';
  return { pid, ppid: 1181, user: state.user, tty, stat: 'R+', start: ctx.vfs.now().getTime(), time: '0:00', vsz: 10464, rss: 3456, cpu: 0, mem: 0.1, cmd };
}

export function ps(ctx, args) {
  const { state } = ctx;
  const self = currentProc(ctx, `ps${args.length ? ' ' + args.join(' ') : ''}`);
  const all = [...state.os.procs, self].sort((a, b) => a.pid - b.pid);
  const loginUser = state.os.stack[0]?.user ?? state.user;
  let list;
  let fmt = 'default';
  let userF = null;
  let pidF = null;
  let oCols = null;
  let nameF = null;
  const tokens = args.flatMap((a) => (/^-[a-zA-Z]{2,}$/.test(a) && !a.startsWith('--') ? [...a.slice(1)].map((c) => `-${c}`) : [a]));
  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i];
    if (a === 'aux' || a === 'ax' || a === 'au' || a === '-aux' || a === 'axu') fmt = 'aux';
    else if (a === '-ef' || a === '-f' || a === 'ef') fmt = 'ef';
    else if (a === '-e' || a === '-A' || a === 'e') fmt = fmt === 'ef' ? 'ef' : 'e';
    else if (a === '-u' || a === '-U') userF = tokens[++i];
    else if (a === '-p') pidF = tokens[++i];
    else if (a === '-o' || a === 'o') oCols = tokens[++i];
    else if (a === '-C') nameF = tokens[++i];
    else if (a === 'a' || a === 'x' || a === 'u') fmt = fmt === 'default' ? 'aux' : fmt;
    else if (a === '-l' || a === '-F') fmt = 'ef';
    else if (a.startsWith('-') && !['-w', '-ww'].includes(a)) {
      ctx.err(`ps: invalid option -- '${a.replace(/^-+/, '')}'\nUsage:\n ps [options]\n\n Try 'ps --help <simple|list|output|threads|misc|all>'\n  or 'ps --help <s|l|o|t|m|a>'\n for additional help text.\n\nFor more details see ps(1).\n`);
      return 1;
    }
  }
  if (fmt === 'default' && !oCols && !userF && !pidF && !nameF) list = all.filter((p) => p.tty !== '?' && p.user === loginUser && p.tty.startsWith('pts') && p.stat !== 'Ss+');
  else list = all;
  if (userF) list = list.filter((p) => p.user === userF || String(state.users[p.user]?.uid) === userF);
  if (pidF) list = list.filter((p) => pidF.split(',').includes(String(p.pid)));
  if (nameF) list = list.filter((p) => comm(p) === nameF);
  if (fmt === 'default' && !oCols && (userF || pidF || nameF)) fmt = 'e';
  const timeHMS = (t) => {
    const [m, s] = t.split(':').map(Number);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  if (oCols) {
    const names = oCols.split(',').map((s) => s.trim().toLowerCase());
    const get = {
      pid: (p) => p.pid, ppid: (p) => p.ppid, user: (p) => trunc(p.user), comm: (p) => comm(p), args: (p) => p.cmd, cmd: (p) => p.cmd, '%cpu': (p) => p.cpu.toFixed(1), pcpu: (p) => p.cpu.toFixed(1), '%mem': (p) => p.mem.toFixed(1), pmem: (p) => p.mem.toFixed(1),
      tty: (p) => p.tty, stat: (p) => p.stat, etime: (p) => etime(ctx, p), vsz: (p) => p.vsz, rss: (p) => p.rss, time: (p) => timeHMS(p.time), nice: () => 0, uid: (p) => state.users[p.user]?.uid ?? 0,
    };
    const head = { pid: 'PID', ppid: 'PPID', user: 'USER', comm: 'COMMAND', args: 'COMMAND', cmd: 'CMD', '%cpu': '%CPU', pcpu: '%CPU', '%mem': '%MEM', pmem: '%MEM', tty: 'TT', stat: 'STAT', etime: 'ELAPSED', vsz: 'VSZ', rss: 'RSS', time: 'TIME', nice: 'NI', uid: 'UID' };
    for (const n of names) {
      if (!get[n]) {
        ctx.err(`error: unknown user-defined format specifier "${n}"\n`);
        return 1;
      }
    }
    const right = new Set(['pid', 'ppid', '%cpu', 'pcpu', '%mem', 'pmem', 'vsz', 'rss', 'etime', 'nice', 'uid', 'time']);
    const rows = list.map((p) => names.map((n) => String(get[n](p))));
    const w = names.map((n, i) => Math.max(head[n].length, ...rows.map((r) => r[i].length)));
    const line = (r) => r.map((v, i) => (right.has(names[i]) ? v.padStart(w[i]) : i === names.length - 1 ? v : v.padEnd(w[i]))).join(' ');
    ctx.out(line(names.map((n) => head[n])) + '\n');
    for (const r of rows) ctx.out(line(r) + '\n');
    return 0;
  }
  if (fmt === 'aux') {
    ctx.out('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n');
    for (const p of list) ctx.out(`${trunc(p.user).padEnd(8)} ${String(p.pid).padStart(7)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(5)} ${p.tty.padEnd(8)} ${p.stat.padEnd(4)} ${startText(ctx, p.start).padEnd(5)} ${p.time.padStart(6)} ${p.cmd}\n`);
    return 0;
  }
  if (fmt === 'ef') {
    ctx.out('UID          PID    PPID  C STIME TTY          TIME CMD\n');
    for (const p of list) ctx.out(`${trunc(p.user).padEnd(8)} ${String(p.pid).padStart(7)} ${String(p.ppid).padStart(7)}  ${p.cpu >= 1 ? 1 : 0} ${startText(ctx, p.start).padEnd(5)} ${p.tty.padEnd(8)} ${timeHMS(p.time).padStart(8)} ${p.cmd}\n`);
    return 0;
  }
  ctx.out('    PID TTY          TIME CMD\n');
  for (const p of list) ctx.out(`${String(p.pid).padStart(7)} ${p.tty.padEnd(8)} ${timeHMS(p.time).padStart(8)} ${comm(p)}\n`);
  return 0;
}

function etime(ctx, p) {
  const s = Math.floor((ctx.vfs.now().getTime() - p.start) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function top(ctx, args) {
  const { state, vfs } = ctx;
  let pidF = null;
  let userF = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-p') pidF = args[++i];
    else if (args[i] === '-u') userF = args[++i];
    else if (args[i] === '-n' || args[i] === '-d') i++;
  }
  const self = currentProc(ctx, 'top');
  let list = [...state.os.procs, self];
  if (pidF) list = list.filter((p) => pidF.split(',').includes(String(p.pid)));
  if (userF) list = list.filter((p) => p.user === userF);
  const now = vfs.now();
  const sec = Math.floor((now - state.os.boot) / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const mem = state.os.mem;
  const mi = (k) => (k / 1024).toFixed(1).padStart(8);
  const running = 1;
  const total = state.os.procs.length + 1 + 90;
  ctx.out(`top - ${clock(now, state.tz)} up ${String(h).padStart(2)}:${String(m).padStart(2, '0')},  ${state.os.logins.filter((l) => l.out === null).length} user,  load average: 0.00, 0.01, 0.00\n`);
  ctx.out(`Tasks: ${String(total).padStart(3)} total,   ${running} running, ${String(total - running).padStart(3)} sleeping,   0 stopped,   0 zombie\n`);
  ctx.out('%Cpu(s):  0.0 us,  0.3 sy,  0.0 ni, 99.7 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st \n');
  ctx.out(`MiB Mem : ${mi(mem.total)} total, ${mi(mem.free)} free, ${mi(mem.used)} used, ${mi(mem.cache)} buff/cache     \n`);
  ctx.out(`MiB Swap: ${mi(2097148)} total, ${mi(2097148)} free, ${mi(0)} used. ${mi(mem.avail)} avail Mem \n\n`);
  ctx.out('    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n');
  const sorted = list.sort((a, b) => b.cpu - a.cpu || a.pid - b.pid).slice(0, 15);
  for (const p of sorted) {
    const [mm, ss] = p.time.split(':');
    ctx.out(`${String(p.pid).padStart(7)} ${trunc(p.user).padEnd(8)} ${String(20).padStart(3)} ${String(0).padStart(3)} ${String(p.vsz).padStart(7)} ${String(p.rss).padStart(6)} ${String(Math.floor(p.rss * 0.6)).padStart(6)} ${p.stat[0]} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(5)} ${`${mm}:${ss}.00`.padStart(9)} ${comm(p)}\n`);
  }
  return 0;
}

const SIGS = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'BUS', 'FPE', 'KILL', 'USR1', 'SEGV', 'USR2', 'PIPE', 'ALRM', 'TERM', 'STKFLT', 'CHLD', 'CONT', 'STOP', 'TSTP', 'TTIN', 'TTOU', 'URG', 'XCPU', 'XFSZ', 'VTALRM', 'PROF', 'WINCH', 'IO', 'PWR', 'SYS'];

function sigNum(s) {
  const t = String(s).replace(/^SIG/i, '').toUpperCase();
  if (/^\d+$/.test(t)) return Number(t);
  const i = SIGS.indexOf(t);
  return i >= 0 ? i + 1 : null;
}

function deliver(ctx, p, sig) {
  const { state } = ctx;
  if (sig === 0) return 0;
  if (p.user !== state.user && !isRoot(ctx)) return 'perm';
  if (p.pid === 1 || p.cmd.startsWith('[')) return 0;
  if ([1, 10, 12, 17, 18, 28].includes(sig)) return 0;
  state.os.procs = state.os.procs.filter((x) => x.pid !== p.pid);
  const sv = Object.values(state.os.services).find((s) => s.pid === p.pid);
  if (sv) {
    sv.pid = null;
    sv.active = sig === 9 ? 'failed' : 'inactive';
    sv.sub = sig === 9 ? 'failed' : 'dead';
    sv.since = ctx.vfs.now().getTime();
    logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${sv.unit}.service`, prio: sig === 9 ? 3 : 6, msg: sig === 9 ? `${sv.unit}.service: Main process exited, code=killed, status=9/KILL` : `${sv.unit}.service: Deactivated successfully.` });
  }
  return 0;
}

export function kill(ctx, args) {
  const sh = ctx.shell.sh;
  if (!args.length) {
    ctx.err(`${sh}: kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n`);
    return 2;
  }
  if (args[0] === '-l' || args[0] === '-L') {
    if (args[1]) {
      const n = sigNum(args[1]);
      ctx.out(/^\d+$/.test(args[1]) ? `${SIGS[n - 1] ?? ''}\n` : `${n}\n`);
      return 0;
    }
    ctx.out(SIGS.map((s, i) => `${String(i + 1).padStart(2)}) SIG${s}`).reduce((a, s, i) => a + s + ((i + 1) % 5 ? '\t' : '\n'), '').replace(/\t$/, '') + '\n');
    return 0;
  }
  let sig = 15;
  let pids = args;
  if (args[0] === '-s' || args[0] === '-n') {
    sig = sigNum(args[1]);
    pids = args.slice(2);
  } else if (/^-(\d+|[A-Za-z]+)$/.test(args[0])) {
    sig = sigNum(args[0].slice(1));
    pids = args.slice(1);
  }
  if (sig === null) {
    ctx.err(`${sh}: kill: ${args[0] === '-s' ? args[1] : args[0].slice(1)}: invalid signal specification\n`);
    return 1;
  }
  let st = 0;
  for (const a of pids) {
    if (!/^\d+$/.test(a)) {
      ctx.err(`${sh}: kill: ${a}: arguments must be process or job IDs\n`);
      st = 1;
      continue;
    }
    const p = ctx.state.os.procs.find((x) => x.pid === Number(a));
    if (!p) {
      ctx.err(`${sh}: kill: (${a}) - No such process\n`);
      st = 1;
      continue;
    }
    if (deliver(ctx, p, sig) === 'perm') {
      ctx.err(`${sh}: kill: (${a}) - Operation not permitted\n`);
      st = 1;
    }
  }
  return st;
}

function matchProcs(ctx, args) {
  const f = new Set();
  let user = null;
  let pat = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-u') user = args[++i];
    else if (/^-[lfxia]+$/.test(a)) for (const c of a.slice(1)) f.add(c);
    else if (!a.startsWith('-')) pat = a;
  }
  return { f, user, pat };
}

export function pgrep(ctx, args) {
  const { f, user, pat } = matchProcs(ctx, args);
  if (pat === null) {
    ctx.err('pgrep: no matching criteria specified\nTry `pgrep --help\' for more information.\n');
    return 2;
  }
  const re = new RegExp(f.has('x') ? `^(${pat})$` : pat);
  const hits = ctx.state.os.procs.filter((p) => !p.cmd.startsWith('[') && (user ? p.user === user : true) && re.test(f.has('f') ? p.cmd : comm(p).slice(0, 15)));
  for (const p of hits) ctx.out(f.has('l') ? `${p.pid} ${comm(p)}\n` : `${p.pid}\n`);
  return hits.length ? 0 : 1;
}

export function pkill(ctx, args) {
  const sigArg = args.find((a) => /^-\d+$|^-[A-Z]+$/.test(a) && a !== '-f' && a !== '-x');
  const { f, user, pat } = matchProcs(ctx, args.filter((a) => a !== sigArg));
  if (pat === null) {
    ctx.err('pkill: no matching criteria specified\nTry `pkill --help\' for more information.\n');
    return 2;
  }
  const sig = sigArg ? sigNum(sigArg.slice(1)) : 15;
  const re = new RegExp(f.has('x') ? `^(${pat})$` : pat);
  const hits = ctx.state.os.procs.filter((p) => !p.cmd.startsWith('[') && (user ? p.user === user : true) && re.test(f.has('f') ? p.cmd : comm(p).slice(0, 15)));
  let st = hits.length ? 0 : 1;
  for (const p of hits) {
    if (deliver(ctx, p, sig) === 'perm') {
      ctx.err(`pkill: killing pid ${p.pid} failed: Operation not permitted\n`);
      st = 1;
    }
  }
  return st;
}

export function pidof(ctx, args) {
  const pids = ctx.state.os.procs.filter((p) => args.includes(comm(p))).map((p) => p.pid).sort((a, b) => b - a);
  if (pids.length) ctx.out(pids.join(' ') + '\n');
  return pids.length ? 0 : 1;
}

export function free(ctx, args) {
  const { mem } = ctx.state.os;
  const f = new Set();
  for (const a of args) {
    if (a.startsWith('--')) f.add(a.slice(2));
    else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
  }
  const swap = { total: 2097148, used: 0, free: 2097148 };
  let fmt = (k) => String(k);
  if (f.has('h') || f.has('human')) fmt = humanKiB;
  else if (f.has('m') || f.has('mebi')) fmt = (k) => String(Math.floor(k / 1024));
  else if (f.has('g') || f.has('gibi')) fmt = (k) => String(Math.floor(k / 1048576));
  else if (f.has('b') || f.has('bytes')) fmt = (k) => String(k * 1024);
  const w = f.has('w') || f.has('wide');
  const cols = w ? ['total', 'used', 'free', 'shared', 'buffers', 'cache', 'available'] : ['total', 'used', 'free', 'shared', 'buff/cache', 'available'];
  const buffers = 58232;
  const mrow = w ? [mem.total, mem.used, mem.free, mem.shared, buffers, mem.cache - buffers, mem.avail] : [mem.total, mem.used, mem.free, mem.shared, mem.cache, mem.avail];
  const srow = [swap.total, swap.used, swap.free];
  const line = (label, vals) => `${label.padEnd(8)}${vals.map((v) => fmt(v).padStart(12)).join('')}\n`;
  ctx.out(`${' '.repeat(8)}${cols.map((c) => c.padStart(12)).join('')}\n`);
  ctx.out(line('Mem:', mrow));
  ctx.out(line('Swap:', srow));
  if (f.has('t') || f.has('total')) ctx.out(line('Total:', [mem.total + swap.total, mem.used + swap.used, mem.free + swap.free]));
  return 0;
}

// ---- df, du ----
function mounts(state) {
  const d = state.os.disk;
  const mem = state.os.mem.total;
  const resv = Math.floor(d.rootSize * 0.05);
  const bresv = Math.floor(d.bootSize * 0.05);
  return [
    { fs: 'tmpfs', type: 'tmpfs', size: Math.floor(mem / 10), used: 1228, avail: Math.floor(mem / 10) - 1228, mp: '/run', inodes: 503071, iused: 1007 },
    { fs: '/dev/mapper/ubuntu--vg-ubuntu--lv', type: 'ext4', size: d.rootSize, used: d.rootUsed, avail: d.rootSize - d.rootUsed - resv, mp: '/', inodes: 768480, iused: 89321 },
    { fs: 'tmpfs', type: 'tmpfs', size: Math.floor(mem / 2), used: 0, avail: Math.floor(mem / 2), mp: '/dev/shm', inodes: 1006142 >> 1, iused: 1 },
    { fs: 'tmpfs', type: 'tmpfs', size: 5120, used: 0, avail: 5120, mp: '/run/lock', inodes: 503071, iused: 3 },
    { fs: '/dev/sda2', type: 'ext4', size: d.bootSize, used: d.bootUsed, avail: d.bootSize - d.bootUsed - bresv, mp: '/boot', inodes: 131072, iused: 312 },
    { fs: 'tmpfs', type: 'tmpfs', size: Math.floor(mem / 10), used: 12, avail: Math.floor(mem / 10) - 12, mp: '/run/user/1000', inodes: 100614, iused: 29 },
  ];
}

export function df(ctx, args) {
  const { state, vfs } = ctx;
  const f = new Set();
  const paths = [];
  const excl = [];
  let only = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-x' || a === '--exclude-type') excl.push(args[++i]);
    else if (a === '-t' || a === '--type') only = args[++i];
    else if (a.startsWith('--')) f.add(a.slice(2));
    else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
    else paths.push(a);
  }
  let list = mounts(state);
  if (paths.length) {
    const sel = [];
    for (const p of paths) {
      const r = vfs.lookup(p, state.cwd);
      if (!r) {
        ctx.err(`df: ${p}: No such file or directory\n`);
        continue;
      }
      const m = [...list].sort((a, b) => b.mp.length - a.mp.length).find((x) => r.path === x.mp || r.path.startsWith(x.mp === '/' ? '/' : x.mp + '/'));
      if (m && !sel.includes(m)) sel.push(m);
    }
    if (!sel.length) return 1;
    list = sel;
  }
  list = list.filter((m) => !excl.includes(m.type) && (!only || m.type === only));
  const human = f.has('h') || f.has('human-readable');
  const si = f.has('H');
  const showT = f.has('T') || f.has('print-type');
  if (f.has('i') || f.has('inodes')) {
    const rows = list.map((m) => [m.fs, ...(showT ? [m.type] : []), String(m.inodes), String(m.iused), String(m.inodes - m.iused), `${Math.ceil((m.iused / m.inodes) * 100)}%`, m.mp]);
    ctx.out(table([{ h: 'Filesystem', min: 14 }, ...(showT ? [{ h: 'Type' }] : []), { h: 'Inodes', align: 'r' }, { h: 'IUsed', align: 'r' }, { h: 'IFree', align: 'r' }, { h: 'IUse%', align: 'r' }, { h: 'Mounted on' }], rows));
    return 0;
  }
  const fmt = (k) => (human || si ? dfHuman2(k, si) : String(k));
  const rows = list.map((m) => [m.fs, ...(showT ? [m.type] : []), fmt(m.size), fmt(m.used), fmt(m.avail), `${Math.ceil((m.used / (m.used + m.avail)) * 100)}%`, m.mp]);
  const cols = [{ h: 'Filesystem', min: 14 }, ...(showT ? [{ h: 'Type' }] : []), { h: human ? 'Size' : '1K-blocks', align: 'r', min: human ? 5 : 0 }, { h: 'Used', align: 'r', min: human ? 5 : 0 }, { h: human ? 'Avail' : 'Available', align: 'r', min: human ? 5 : 0 }, { h: 'Use%', align: 'r' }, { h: 'Mounted on' }];
  ctx.out(table(cols, rows));
  return 0;
}

function dfHuman2(k, si) {
  if (!si) return dfHuman(k);
  const bytes = k * 1024;
  const u = ['k', 'M', 'G', 'T'];
  let v = bytes / 1000;
  let i = 0;
  while (v >= 1000 && i < 3) { v /= 1000; i++; }
  return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u[i];
}

function blocksOf(ctx, node) {
  if (node.type === 'l') return 0;
  return Math.max(4, Math.ceil(ctx.vfs.size(node) / 4096) * 4);
}

export function du(ctx, args) {
  const { vfs, state } = ctx;
  const f = new Set();
  const paths = [];
  let depth = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-d' || a === '--max-depth') depth = Number(args[++i]);
    else if (a.startsWith('--max-depth=')) depth = Number(a.slice(12));
    else if (a.startsWith('--')) f.add(a.slice(2));
    else if (/^-d\d+$/.test(a)) depth = Number(a.slice(2));
    else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
    else paths.push(a);
  }
  const human = f.has('h') || f.has('human-readable');
  const fmt = (k) => (human ? dfHuman(k).replace(/^(\d+)\.0/, '$1') : String(k));
  if (f.has('s') || f.has('summarize')) depth = 0;
  let st = 0;
  let grand = 0;
  const walk = (path, shown, node, d) => {
    let total = blocksOf(ctx, node);
    if (node.type === 'd') {
      if (!allowed(ctx, node, 4)) {
        ctx.err(`du: cannot read directory '${shown}': Permission denied\n`);
        st = 1;
        ctx.out(`${fmt(total)}\t${shown}\n`);
        return total;
      }
      const lines = [];
      for (const k of Object.keys(node.children).sort()) {
        const child = node.children[k];
        const sub = walk(`${path}/${k}`, `${shown.replace(/\/$/, '')}/${k}`, child, d + 1);
        total += sub;
        if (f.has('a') && child.type !== 'd' && (depth === null || d + 1 <= depth)) lines.push(`${fmt(sub)}\t${shown.replace(/\/$/, '')}/${k}`);
      }
      if (lines.length) ctx.out(lines.join('\n') + '\n');
    }
    if (node.type === 'd' && (depth === null || d <= depth)) ctx.out(`${fmt(total)}\t${shown}\n`);
    else if (node.type !== 'd' && d === 0) ctx.out(`${fmt(total)}\t${shown}\n`);
    return total;
  };
  for (const p of paths.length ? paths : ['.']) {
    const r = vfs.lookup(p, state.cwd, false);
    if (!r) {
      ctx.err(`du: cannot access '${p}': No such file or directory\n`);
      st = 1;
      continue;
    }
    grand += walk(r.path, p, r.node, 0);
  }
  if (f.has('c') || f.has('total')) ctx.out(`${fmt(grand)}\ttotal\n`);
  return st;
}

// ---- 디스크 구성 ----
const SNAP_SIZE = { core22: '73.9M', lxd: '89.4M', snapd: '38.8M', 'hello-world': '12K', certbot: '44.4M', docker: '189.5M' };

function blockDevices(state) {
  const d = state.os.disk;
  const devs = [];
  let n = 0;
  for (const [name, s] of Object.entries(state.os.snaps).sort(([a], [b]) => (a < b ? -1 : 1))) {
    devs.push({ name: `loop${n}`, maj: 7, min: n, rm: 0, size: SNAP_SIZE[name] ?? '40M', ro: 1, type: 'loop', mp: `/snap/${name}/${s.rev}`, fstype: 'squashfs', fsver: '4.0', avail: '0', use: '100%', uuid: '', depth: 0 });
    n++;
  }
  const lvmSize = `${(d.rootSize / 1048576 * 1.02).toFixed(1).replace(/\.0$/, '')}G`;
  devs.push({ name: 'sda', maj: 8, min: 0, rm: 0, size: '25G', ro: 0, type: 'disk', mp: '', depth: 0, fstype: '', fsver: '', uuid: '', avail: '', use: '' });
  devs.push({ name: 'sda1', maj: 8, min: 1, rm: 0, size: '1M', ro: 0, type: 'part', mp: '', depth: 1, tree: '├─', fstype: '', fsver: '', uuid: '', avail: '', use: '' });
  devs.push({ name: 'sda2', maj: 8, min: 2, rm: 0, size: '2G', ro: 0, type: 'part', mp: '/boot', depth: 1, tree: '├─', fstype: 'ext4', fsver: '1.0', uuid: '6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34', avail: dfHuman(d.bootSize - d.bootUsed - Math.floor(d.bootSize * 0.05)), use: `${Math.ceil((d.bootUsed / d.bootSize) * 100)}%` });
  devs.push({ name: 'sda3', maj: 8, min: 3, rm: 0, size: '23G', ro: 0, type: 'part', mp: '', depth: 1, tree: '└─', fstype: 'LVM2_member', fsver: 'LVM2 001', uuid: 'Q1b6dz-xK3m-9TnP-Vc2a-0LwE-hYr4-uJf7Zs', avail: '', use: '' });
  devs.push({ name: 'ubuntu--vg-ubuntu--lv', maj: 252, min: 0, rm: 0, size: lvmSize, ro: 0, type: 'lvm', mp: '/', depth: 2, tree: '  └─', fstype: 'ext4', fsver: '1.0', uuid: '9e7a3b52-4c18-4d0f-8a61-2f5b7c3d9e04', avail: dfHuman(d.rootSize - d.rootUsed - Math.floor(d.rootSize * 0.05)), use: `${Math.ceil((d.rootUsed / (d.rootSize - Math.floor(d.rootSize * 0.05))) * 100)}%` });
  devs.push({ name: 'sr0', maj: 11, min: 0, rm: 1, size: '1024M', ro: 0, type: 'rom', mp: '', depth: 0, fstype: '', fsver: '', uuid: '', avail: '', use: '' });
  return devs;
}

export function lsblk(ctx, args) {
  const devs = blockDevices(ctx.state);
  const fs = args.includes('-f') || args.includes('--fs');
  const nameOf = (d) => `${d.tree ?? ''}${d.name}`;
  if (fs) {
    ctx.out(table([{ h: 'NAME' }, { h: 'FSTYPE' }, { h: 'FSVER' }, { h: 'LABEL' }, { h: 'UUID' }, { h: 'FSAVAIL', align: 'r' }, { h: 'FSUSE%', align: 'r' }, { h: 'MOUNTPOINTS' }], devs.map((d) => [nameOf(d), d.fstype, d.fsver, '', d.uuid, d.avail ?? '', d.use ?? '', d.mp]), { trim: true }));
    return 0;
  }
  const mm = (d) => `${String(d.maj).padStart(3)}:${String(d.min).padEnd(3)}`;
  ctx.out(table([{ h: 'NAME' }, { h: 'MAJ:MIN' }, { h: 'RM', align: 'r' }, { h: 'SIZE', align: 'r' }, { h: 'RO', align: 'r' }, { h: 'TYPE' }, { h: 'MOUNTPOINTS' }], devs.map((d) => [nameOf(d), mm(d), d.rm, d.size, d.ro, d.type, d.mp]), ));
  return 0;
}

const MOUNT_LINES = `sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)
proc on /proc type proc (rw,nosuid,nodev,noexec,relatime)
udev on /dev type devtmpfs (rw,nosuid,relatime,size=965724k,nr_inodes=241431,mode=755,inode64)
devpts on /dev/pts type devpts (rw,nosuid,noexec,relatime,gid=5,mode=620,ptmxmode=000)
tmpfs on /run type tmpfs (rw,nosuid,nodev,noexec,relatime,size=201228k,mode=755,inode64)
/dev/mapper/ubuntu--vg-ubuntu--lv on / type ext4 (rw,relatime)
securityfs on /sys/kernel/security type securityfs (rw,nosuid,nodev,noexec,relatime)
tmpfs on /dev/shm type tmpfs (rw,nosuid,nodev,inode64)
tmpfs on /run/lock type tmpfs (rw,nosuid,nodev,noexec,relatime,size=5120k,inode64)
cgroup2 on /sys/fs/cgroup type cgroup2 (rw,nosuid,nodev,noexec,relatime,nsdelegate,memory_recursiveprot)
pstore on /sys/fs/pstore type pstore (rw,nosuid,nodev,noexec,relatime)
bpf on /sys/fs/bpf type bpf (rw,nosuid,nodev,noexec,relatime,mode=700)
systemd-1 on /proc/sys/fs/binfmt_misc type autofs (rw,relatime,fd=29,pgrp=1,timeout=0,minproto=5,maxproto=5,direct,pipe_ino=2143)
hugetlbfs on /dev/hugepages type hugetlbfs (rw,nosuid,nodev,relatime,pagesize=2M)
mqueue on /dev/mqueue type mqueue (rw,nosuid,nodev,noexec,relatime)
debugfs on /sys/kernel/debug type debugfs (rw,nosuid,nodev,noexec,relatime)
tracefs on /sys/kernel/tracing type tracefs (rw,nosuid,nodev,noexec,relatime)
/dev/sda2 on /boot type ext4 (rw,relatime)
tmpfs on /run/user/1000 type tmpfs (rw,nosuid,nodev,relatime,size=201224k,nr_inodes=50306,mode=700,uid=1000,gid=1000,inode64)
`;

const roSet = (state) => (state.os.mntRo ??= {});
const withRo = (state, text) => {
  const ro = state.os.mntRo ?? {};
  return text.split('\n').map((l) => {
    const m = / on (\/boot|\/) type /.exec(l);
    return m && ro[m[1]] ? l.replace('(rw,', '(ro,') : l;
  }).join('\n');
};

function remount(ctx, opts, target) {
  const known = ['/', '/boot'];
  if (!target || !known.includes(target)) {
    ctx.err(`mount: ${target ?? ''}: mount point not mounted or bad option.\n       dmesg(1) may have more information after failed mount system call.\n`);
    return 32;
  }
  const flags = opts.split(',');
  if (flags.includes('ro')) roSet(ctx.state)[target] = true;
  else if (flags.includes('rw')) delete roSet(ctx.state)[target];
  return 0;
}

export function mount(ctx, args) {
  const oi = args.indexOf('-o');
  const optVal = oi >= 0 ? args[oi + 1] : null;
  const rest = args.filter((a, i) => !a.startsWith('-') && !(oi >= 0 && i === oi + 1));
  if (optVal?.split(',').includes('remount')) {
    if (!isRoot(ctx)) {
      ctx.err(`mount: ${rest[rest.length - 1] ?? ''}: must be superuser to use mount.\n`);
      return 1;
    }
    return remount(ctx, optVal, rest[rest.length - 1]);
  }
  if (args.includes('-a') && !rest.length) {
    if (!isRoot(ctx)) {
      ctx.err('mount: only root can do that\n');
      return 1;
    }
    return 0;
  }
  if (!rest.length) {
    let out = withRo(ctx.state, MOUNT_LINES);
    const t = args.indexOf('-t');
    if (t >= 0) out = out.split('\n').filter((l) => l.includes(` type ${args[t + 1]} `)).join('\n') + '\n';
    const snaps = Object.entries(ctx.state.os.snaps).map(([n, s], i) => `/dev/loop${i} on /snap/${n}/${s.rev} type squashfs (ro,nodev,relatime,errors=continue,threads=single)\n`).join('');
    ctx.out(out.replace('/dev/sda2', snaps + '/dev/sda2').replace(snaps + '/dev/sda2', '/dev/sda2').replace(/\n$/, '\n') + snaps);
    return 0;
  }
  if (!isRoot(ctx)) {
    ctx.err(`mount: ${rest[rest.length - 1]}: must be superuser to use mount.\n`);
    return 1;
  }
  if (args.includes('-a')) return 0;
  ctx.err(`mount: ${rest[rest.length - 1]}: special device ${rest[0]} does not exist.\n`);
  return 32;
}

export function umount(ctx, args) {
  const rest = args.filter((a) => !a.startsWith('-'));
  if (!rest.length) {
    ctx.err('umount: no mountpoint specified.\n');
    return 1;
  }
  if (!isRoot(ctx)) {
    ctx.err(`umount: ${rest[0]}: must be superuser to unmount.\n`);
    return 1;
  }
  const known = ['/boot', '/run', '/dev/shm'];
  if (!known.includes(rest[0])) {
    ctx.err(`umount: ${rest[0]}: not mounted.\n`);
    return 32;
  }
  ctx.err(`umount: ${rest[0]}: target is busy.\n`);
  return 32;
}

export function findmnt(ctx, args) {
  const t = args.find((a) => !a.startsWith('-'));
  const rows = [['/', '/dev/mapper/ubuntu--vg-ubuntu--lv', 'ext4', 'rw,relatime'], ['/boot', '/dev/sda2', 'ext4', 'rw,relatime'], ['/run', 'tmpfs', 'tmpfs', 'rw,nosuid,nodev,noexec,relatime,size=201228k,mode=755,inode64'], ['/dev/shm', 'tmpfs', 'tmpfs', 'rw,nosuid,nodev,inode64'], ['/proc', 'proc', 'proc', 'rw,nosuid,nodev,noexec,relatime'], ['/sys', 'sysfs', 'sysfs', 'rw,nosuid,nodev,noexec,relatime']];
  const ro = ctx.state.os.mntRo ?? {};
  for (const r of rows) if (ro[r[0]]) r[3] = r[3].replace('rw,', 'ro,');
  const sel = t ? rows.filter((r) => r[0] === t || r[1] === t) : rows;
  if (!sel.length) return 1;
  ctx.out(table([{ h: 'TARGET' }, { h: 'SOURCE' }, { h: 'FSTYPE' }, { h: 'OPTIONS' }], sel));
  return 0;
}

export function lscpu(ctx) {
  void ctx.state;
  ctx.out(`Architecture:             x86_64
  CPU op-mode(s):         32-bit, 64-bit
  Address sizes:          39 bits physical, 48 bits virtual
  Byte Order:             Little Endian
CPU(s):                   1
  On-line CPU(s) list:    0
Vendor ID:                GenuineIntel
  Model name:             Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz
    CPU family:           6
    Model:                142
    Thread(s) per core:   1
    Core(s) per socket:   1
    Socket(s):            1
    Stepping:             10
    BogoMIPS:             3600.00
Virtualization features:
  Hypervisor vendor:      KVM
  Virtualization type:    full
Caches (sum of all):
  L1d:                    32 KiB (1 instance)
  L1i:                    32 KiB (1 instance)
  L2:                     256 KiB (1 instance)
  L3:                     6 MiB (1 instance)
NUMA:
  NUMA node(s):           1
  NUMA node0 CPU(s):      0
`);
  return 0;
}

export function lsmod(ctx) {
  ctx.out(table([{ h: 'Module' }, { h: 'Size', align: 'r' }, { h: 'Used by' }], [['tls', '155648', '0'], ['binfmt_misc', '24576', '1'], ['dm_multipath', '45056', '0'], ['scsi_dh_rdac', '16384', '0'], ['e1000', '163840', '0'], ['crct10dif_pclmul', '12288', '1'], ['ghash_clmulni_intel', '16384', '0'], ['sha256_ssse3', '32768', '0'], ['aesni_intel', '356352', '0'], ['dm_mod', '184320', '4 dm_multipath'], ['vboxguest', '45056', '0'], ['ip_tables', '32768', '0'], ['x_tables', '65536', '1 ip_tables'], ['autofs4', '57344', '2']], { sep: ' ' }).replace(/^(Module +)(Size)( +)(Used by)/, '$1$2$3$4'));
  return 0;
}

export function vmstat(ctx, args) {
  const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
  const count = nums[1] ?? 1;
  const m = ctx.state.os.mem;
  ctx.out('procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st\n');
  for (let i = 0; i < count; i++) {
    const row = i === 0 ? [0, 0, 0, m.free, 58232, m.cache - 58232, 0, 0, 54, 12, 106, 192, 0, 0, 99, 0, 0] : [0, 0, 0, m.free, 58232, m.cache - 58232, 0, 0, 0, 0, 52 + i, 71 + i, 0, 0, 100, 0, 0];
    const w = [2, 2, 6, 6, 6, 6, 4, 4, 5, 5, 4, 4, 2, 2, 2, 2, 2];
    ctx.out(' ' + row.map((v, j) => String(v).padStart(w[j])).join(' ') + '\n');
  }
  return 0;
}

export const nproc = (ctx) => { ctx.out('1\n'); return 0; };

export function blkid(ctx) {
  if (!isRoot(ctx)) return 2;
  ctx.out('/dev/mapper/ubuntu--vg-ubuntu--lv: UUID="9e7a3b52-4c18-4d0f-8a61-2f5b7c3d9e04" BLOCK_SIZE="4096" TYPE="ext4"\n/dev/sda2: UUID="6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34" BLOCK_SIZE="4096" TYPE="ext4" PARTUUID="2b4f6c1e-5d3a-4a8b-9c07-7e1d2f3a4b5c"\n/dev/sda3: UUID="Q1b6dz-xK3m-9TnP-Vc2a-0LwE-hYr4-uJf7Zs" TYPE="LVM2_member" PARTUUID="8d1e3c5a-7b2f-4e90-a1c6-3d5f7a9b1c2e"\n/dev/sda1: PARTUUID="5a7c9e1b-3d5f-4a8c-b0e2-4f6a8c0e2b4d"\n');
  return 0;
}

export function swapon(ctx, args) {
  if (args.length && !args.includes('--show') && !args.includes('-s') && !isRoot(ctx)) {
    ctx.err('swapon: /swap.img: swapon failed: Operation not permitted\n');
    return 255;
  }
  if (args.includes('-a') || args.includes('--all')) return 0;
  if (args.includes('-s')) {
    ctx.out('Filename\t\t\t\tType\t\tSize\t\tUsed\t\tPriority\n/swap.img                               file\t\t2097148\t\t0\t\t-2\n');
    return 0;
  }
  ctx.out('NAME      TYPE SIZE USED PRIO\n/swap.img file   2G   0B   -2\n');
  return 0;
}

const SYSCTL = { 'kernel.hostname': null, 'kernel.osrelease': '6.8.0-31-generic', 'kernel.ostype': 'Linux', 'kernel.dmesg_restrict': '1', 'vm.swappiness': '60', 'net.ipv4.ip_forward': '0', 'net.ipv6.conf.all.disable_ipv6': '0', 'fs.file-max': '9223372036854775807', 'net.core.somaxconn': '4096', 'kernel.pid_max': '4194304' };

export function sysctl(ctx, args) {
  const { state } = ctx;
  state.os.sysctl ??= { ...SYSCTL, 'kernel.hostname': state.hostname };
  const tbl = state.os.sysctl;
  tbl['kernel.hostname'] = state.hostname;
  const n = args.includes('-n');
  const w = args.includes('-w');
  const names = args.filter((a) => !a.startsWith('-'));
  if (args.includes('-a') || args.includes('--all')) {
    for (const k of Object.keys(tbl).sort()) ctx.out(`${k} = ${tbl[k]}\n`);
    return 0;
  }
  if (!names.length) {
    ctx.err('sysctl: no variables specified\nTry `sysctl --help\' for more information.\n');
    return 255;
  }
  let st = 0;
  for (const item of names) {
    const [k, v] = item.split('=');
    if (!(k in tbl)) {
      ctx.err(`sysctl: cannot stat /proc/sys/${k.replace(/\./g, '/')}: No such file or directory\n`);
      st = 255;
      continue;
    }
    if (v !== undefined || w) {
      if (!isRoot(ctx)) {
        ctx.err(`sysctl: permission denied on key '${k}', ignoring\n`);
        st = 255;
        continue;
      }
      tbl[k] = v;
      ctx.out(`${k} = ${v}\n`);
    } else ctx.out(n ? `${tbl[k]}\n` : `${k} = ${tbl[k]}\n`);
  }
  return st;
}
