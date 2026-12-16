import { getopts, badOpt, pad, lpad, stime } from './lib.js';

const cpuTime = (pid) => `0:${String((pid * 7) % 60).padStart(2, '0')}`;
const base = (cmd) => cmd.split(' ')[0].replace(/^.*\//, '');

// 현재 프로세스 목록. 온라인 서비스의 데몬과 로그인 쉘을 합친다.
export function procList(ctx) {
  const o = ctx.state.os;
  const list = [];
  for (const [pid, ppid, user, cmd] of o.basePids) list.push({ pid, ppid, user, cmd, tty: '?', stime: o.boot });
  const startd = Object.values(o.services).find((s) => s.fmri === 'svc:/system/svc/restarter:default');
  list.push({ pid: 9, ppid: 1, user: 'root', cmd: '/lib/svc/bin/svc.configd', tty: '?', stime: o.boot });
  for (const s of Object.values(o.services)) {
    if (s.state !== 'online' || !s.proc || !s.pid) continue;
    const isStartd = s === startd;
    list.push({ pid: s.pid, ppid: isStartd ? 1 : startd.pid, user: s.proc.user, cmd: isStartd ? '/lib/svc/bin/svc.startd' : s.proc.cmd, tty: s.proc.cmd.includes('ttymon') ? 'console' : '?', stime: s.stime, svc: s });
  }
  const sh = o.shell;
  list.push({ pid: sh.pid, ppid: 1, user: ctx.state.user, cmd: '-bash', tty: 'pts/1', stime: sh.at, shell: true });
  list.push(...o.extraProcs);
  return list.sort((a, b) => a.pid - b.pid);
}

function selfProc(ctx, cmd) {
  const o = ctx.state.os;
  return { pid: o.nextPid++, ppid: o.shell.pid, user: ctx.state.user, cmd, tty: 'pts/1', stime: ctx.vfs.now(), self: true };
}

const FIELDS = {
  pid: ['PID', (p) => p.pid, 'r'], ppid: ['PPID', (p) => p.ppid, 'r'], user: ['USER', (p) => p.user, 'l'], ruser: ['RUSER', (p) => p.user, 'l'],
  comm: ['COMMAND', (p) => base(p.cmd), 'l'], args: ['COMMAND', (p) => p.cmd, 'l'], etime: ['ELAPSED', () => '15-00:30', 'r'], pcpu: ['%CPU', () => '0.0', 'r'],
  vsz: ['VSZ', (p) => 2000 + (p.pid % 50) * 100, 'r'], rss: ['RSS', (p) => 1500 + (p.pid % 40) * 90, 'r'], nice: ['NI', () => '20', 'r'],
  tty: ['TT', (p) => p.tty, 'l'], time: ['TIME', (p) => cpuTime(p.pid), 'r'], stime: ['STIME', null, 'r'], zone: ['ZONE', () => 'global', 'l'],
};

export function ps(ctx, args) {
  if (args[0] && !args[0].startsWith('-')) {
    ctx.err('usage: ps [ -aAdeflcjLPyZ ] [ -o format ] [ -t termlist ]\n\t[ -u userlist ] [ -U userlist ] [ -G grouplist ]\n\t[ -p proclist ] [ -g pgrplist ] [ -s sidlist ] [ -z zonelist ]\n');
    return 1;
  }
  const p = getopts(args, 'aAdefcjLPyZ', 'oupt');
  if (p.bad) return badOpt(ctx, 'ps', 'ps [ -aAdeflcjLPyZ ] [ -o format ] [ -t termlist ] [ -u userlist ] [ -p proclist ]', p.bad, 1);
  if (p.flags.has('l') || p.flags.has('j') || p.flags.has('L') || p.flags.has('P') || p.flags.has('Z') || p.flags.has('c')) {
    ctx.err('ps: -l, -j, -L, -P, -Z, -c 옵션은 이 시뮬레이터에서 지원하지 않습니다\n');
    return 2;
  }
  const o = ctx.state.os;
  const self = selfProc(ctx, 'ps ' + args.join(' ').trim());
  let list = [...procList(ctx), self];
  const all = p.flags.has('e') || p.flags.has('A');
  if (p.vals.u) list = list.filter((x) => p.vals.u.split(',').includes(x.user));
  else if (p.vals.p) list = list.filter((x) => p.vals.p.split(/[ ,]/).includes(String(x.pid)));
  else if (!all) list = list.filter((x) => x.tty === 'pts/1');
  const now = ctx.vfs.now();
  if (p.vals.o) {
    const names = p.vals.o.split(/[ ,]+/).filter(Boolean);
    const bad = names.find((n) => !FIELDS[n.split('=')[0]]);
    if (bad) {
      ctx.err(`ps: unknown output format: -o ${bad}\n`);
      return 1;
    }
    const defs = names.map((n) => [n.split('=')[0], n.includes('=') ? n.split('=')[1] : null]);
    const val = (x, [k]) => (k === 'stime' ? stime(x.stime, now, ctx.state.tz) : String(FIELDS[k][1](x)));
    const w = defs.map((d) => Math.max((d[1] ?? FIELDS[d[0]][0]).length, ...list.map((x) => val(x, d).length)));
    const line = (cells) => cells.map((c, i) => (i === cells.length - 1 && FIELDS[defs[i][0]][2] === 'l' ? c : FIELDS[defs[i][0]][2] === 'r' ? lpad(c, w[i]) : pad(c, w[i]))).join(' ') + '\n';
    if (defs.some((d) => d[1] !== '')) ctx.out(line(defs.map((d) => d[1] ?? FIELDS[d[0]][0])));
    for (const x of list) ctx.out(line(defs.map((d) => val(x, d))));
    return 0;
  }
  if (p.flags.has('f')) {
    ctx.out('     UID   PID  PPID   C    STIME TTY         TIME CMD\n');
    for (const x of list) ctx.out(`${lpad(x.user, 8)} ${lpad(x.pid, 5)} ${lpad(x.ppid, 5)}   0 ${lpad(stime(x.stime, now, ctx.state.tz), 8)} ${pad(x.tty, 11)} ${lpad(cpuTime(x.pid), 4)} ${x.cmd}\n`);
    return 0;
  }
  ctx.out('   PID TTY         TIME CMD\n');
  for (const x of list) ctx.out(`${lpad(x.pid, 6)} ${pad(x.tty, 11)} ${lpad(cpuTime(x.pid), 4)} ${x.shell ? 'bash' : base(x.cmd)}\n`);
  return 0;
}

function match(ctx, args, name) {
  const p = getopts(args, 'flnoxvi', 'uPUgGt');
  if (p.bad) return { err: badOpt(ctx, name, `${name} [-flnovx] [-d delim] [-F pidfile] [-g pgrplist] [-G gidlist] [-J projidlist] [-P ppidlist] [-s sidlist] [-t termlist] [-u euidlist] [-U uidlist] [-T taskidlist] [-z zoneidlist] [pattern]`, p.bad, 2) };
  const pat = p.rest[0];
  if (pat === undefined && !p.vals.u && !p.vals.P) {
    ctx.err(`${name}: No matching criteria specified\nTry '${name} -h' for more information.\n`);
    return { err: 2 };
  }
  let re;
  try {
    re = pat === undefined ? null : new RegExp(p.flags.has('x') ? `^(?:${pat})$` : pat, p.flags.has('i') ? 'i' : '');
  } catch {
    ctx.err(`${name}: invalid regular expression\n`);
    return { err: 2 };
  }
  const self = ctx.state.os.shell.pid;
  let list = procList(ctx).filter((x) => x.pid > 4 && x.pid !== self);
  if (re) list = list.filter((x) => re.test(p.flags.has('f') ? x.cmd : base(x.cmd)));
  if (p.vals.u) list = list.filter((x) => x.user === p.vals.u);
  if (p.vals.P) list = list.filter((x) => String(x.ppid) === p.vals.P);
  if (p.flags.has('v')) {
    const hit = new Set(list.map((x) => x.pid));
    list = procList(ctx).filter((x) => x.pid > 4 && !hit.has(x.pid));
  }
  if (p.flags.has('n') && list.length) list = [list[list.length - 1]];
  if (p.flags.has('o') && list.length) list = [list[0]];
  return { list, p };
}

export function pgrep(ctx, args) {
  const m = match(ctx, args, 'pgrep');
  if (m.err !== undefined) return m.err;
  for (const x of m.list) ctx.out(m.p.flags.has('l') ? `${x.pid} ${base(x.cmd)}\n` : `${x.pid}\n`);
  return m.list.length ? 0 : 1;
}

function terminate(ctx, x) {
  const o = ctx.state.os;
  if (x.svc) {
    x.svc.pid = o.nextPid++;
    x.svc.stime = ctx.vfs.now();
    return;
  }
  o.extraProcs = o.extraProcs.filter((e) => e.pid !== x.pid);
}

export function pkill(ctx, args) {
  const sig = args[0] && /^-(\d+|[A-Z]+)$/.test(args[0]) ? args.shift() : '-TERM';
  const m = match(ctx, args, 'pkill');
  if (m.err !== undefined) return m.err;
  if (ctx.state.user !== 'root') {
    ctx.err('pkill: permission denied\n');
    return 1;
  }
  if (sig !== '-HUP' && sig !== '-1') for (const x of m.list) terminate(ctx, x);
  return m.list.length ? 0 : 1;
}

const SIGS = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'EMT', 'FPE', 'KILL', 'BUS', 'SEGV', 'SYS', 'PIPE', 'ALRM', 'TERM', 'USR1', 'USR2', 'CLD', 'PWR'];

export function kill(ctx, args) {
  if (args[0] === '-l') {
    ctx.out(SIGS.map((s, i) => `${lpad(i + 1, 2)}) SIG${s}`).join('\n') + '\n');
    return 0;
  }
  let sig = 'TERM';
  if (args[0]?.startsWith('-s')) sig = args.splice(0, args[0] === '-s' ? 2 : 1)[1] ?? 'TERM';
  else if (args[0]?.startsWith('-')) sig = args.shift().slice(1);
  if (!args.length) {
    ctx.err('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n');
    return 2;
  }
  const list = procList(ctx);
  let st = 0;
  for (const a of args) {
    const x = list.find((q) => String(q.pid) === a);
    if (!x) {
      ctx.err(`${ctx.shell.sh}: kill: (${a}) - No such process\n`);
      st = 1;
    } else if (x.pid <= 4 || (ctx.state.user !== 'root' && x.user !== ctx.state.user)) {
      ctx.err(`${ctx.shell.sh}: kill: (${a}) - Not owner\n`);
      st = 1;
    } else if (!['HUP', '1', 'USR1', 'USR2', 'CONT', '18'].includes(sig)) terminate(ctx, x);
  }
  return st;
}

export function ptree(ctx, args) {
  const list = procList(ctx);
  const kids = (pid) => list.filter((x) => x.ppid === pid && x.pid !== pid);
  const out = [];
  const walk = (x, depth) => {
    out.push(`${pad(x.pid, 5 + 0)} ${'  '.repeat(depth)}${x.cmd}`);
    for (const k of kids(x.pid)) walk(k, depth + 1);
  };
  const roots = args[0] ? list.filter((x) => String(x.pid) === args[0]) : list.filter((x) => x.pid === 0 || x.pid === 1);
  if (!roots.length) {
    ctx.err(`ptree: ${args[0]}: no such process\n`);
    return 1;
  }
  for (const r of roots) walk(r, 0);
  ctx.out(out.join('\n') + '\n');
  return 0;
}

export function pargs(ctx, args) {
  const p = getopts(args, 'aceFl');
  if (p.bad) return badOpt(ctx, 'pargs', 'pargs [-aceFx] [-d delim] { pid | core } ...', p.bad);
  const list = procList(ctx);
  let st = 0;
  for (const a of p.rest) {
    const x = list.find((q) => String(q.pid) === a);
    if (!x) {
      ctx.err(`pargs: cannot examine ${a}: no such process\n`);
      st = 1;
      continue;
    }
    ctx.out(`${x.pid}:\t${x.cmd}\n`);
    if (p.flags.has('a') || !p.flags.size) x.cmd.split(' ').forEach((t, i) => ctx.out(`argv[${i}]: ${t}\n`));
  }
  return st;
}

// ---- prstat, vmstat, iostat, mpstat ----
export function prstat(ctx, args) {
  const p = getopts(args, 'acvmLtTZ', 'nsSup');
  if (p.bad) return badOpt(ctx, 'prstat', 'prstat [-acHJLmrRtTvWZ] [-u euidlist] [-U uidlist] [-n nproc[,nusers]] [-s key | -S key] [interval [count]]', p.bad);
  let list = procList(ctx).filter((x) => x.pid > 4);
  if (p.vals.u) list = list.filter((x) => x.user === p.vals.u);
  const key = p.vals.s ?? 'cpu';
  list.sort((a, b) => (key === 'size' || key === 'rss' ? (b.pid % 50) - (a.pid % 50) : b.pid % 13 - a.pid % 13));
  const nproc = Number(p.vals.n ?? 15);
  ctx.out('   PID USERNAME  SIZE   RSS STATE  PRI NICE      TIME  CPU PROCESS/NLWP\n');
  for (const x of list.slice(0, nproc)) {
    const size = 2000 + (x.pid % 50) * 400;
    const cpu = x.self ? '0.1' : ((x.pid % 7) / 10).toFixed(1);
    ctx.out(`${lpad(x.pid, 6)} ${pad(x.user, 8)} ${lpad(size + 'K', 5)} ${lpad(Math.round(size * 0.7) + 'K', 5)} ${pad('sleep', 5)} ${lpad(59, 3)} ${lpad(0, 4)} ${lpad('0:00:' + String((x.pid * 3) % 60).padStart(2, '0'), 9)} ${lpad(cpu + '%', 4)} ${base(x.cmd)}/${1 + (x.pid % 4)}\n`);
  }
  ctx.out(`Total: ${procList(ctx).length} processes, ${procList(ctx).length * 3} lwps, load averages: 0.05, 0.03, 0.02\n`);
  return 0;
}

function unsupportedOpt(ctx, name, what) {
  ctx.err(`${name}: ${what} 옵션은 이 시뮬레이터에서 지원하지 않습니다
`);
  return 2;
}

function interval(args) {
  const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
  return { count: nums.length > 1 ? nums[1] : nums.length ? Infinity : 1 };
}

export function vmstat(ctx, args) {
  const p = getopts(args, 'sSpiqz');
  if (p.bad) return badOpt(ctx, 'vmstat', 'vmstat [-afiqsS] [-T d|u] [-I] [disks] [interval [count]]', p.bad);
  if (p.flags.has('s') || p.flags.has('p') || p.flags.has('i')) {
    ctx.err('vmstat: -s, -p, -i 옵션은 이 시뮬레이터에서 지원하지 않습니다\n');
    return 2;
  }
  const { count } = interval(p.rest);
  const n = Math.min(count, 10);
  ctx.out(' kthr      memory            page            disk          faults      cpu\n r b w   swap  free  re  mf pi po fr de sr s0 s1 s2 s3   in   sy   cs us sy id\n');
  for (let i = 0; i < n; i++) ctx.out(` 0 0 0 ${lpad(4123456 - i * 13, 7)} ${lpad(2987654 + i * 7, 7)} ${lpad(2 + i, 3)} ${lpad(110 - i, 3)}  0  0  0  0  0  0  0  0  0 ${lpad(310 + i * 3, 4)} ${lpad(412 + i, 4)} ${lpad(198 + i, 4)}  1  1 98\n`);
  return 0;
}

export function iostat(ctx, args) {
  const p = getopts(args, 'xncdDeEIzMmprstTV');
  if (p.bad) return badOpt(ctx, 'iostat', 'iostat [-cCdDeEiImMnpPrstxXYzZ] [-l n] [-T d|u] [disk ...] [interval [count]]', p.bad);
  const disks = ctx.state.os.disks;
  if (p.flags.has('x')) {
    if (p.flags.has('n')) {
      ctx.out('                    extended device statistics\n    r/s    w/s   kr/s   kw/s wait actv wsvc_t asvc_t  %w  %b device\n');
      disks.forEach((d, i) => ctx.out(i === 0 ? `${lpad('0.3', 7)} ${lpad('1.2', 6)} ${lpad('4.1', 6)} ${lpad('12.3', 6)} ${lpad('0.0', 4)} ${lpad('0.0', 4)} ${lpad('0.0', 6)} ${lpad('0.5', 6)} ${lpad(0, 3)} ${lpad(0, 3)} ${d.name}\n` : `${lpad('0.0', 7)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad('0.0', 4)} ${lpad('0.0', 4)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad(0, 3)} ${lpad(0, 3)} ${d.name}\n`));
      return 0;
    }
    ctx.out('                 extended device statistics\ndevice    r/s    w/s   kr/s   kw/s wait actv  svc_t  %w  %b\n');
    disks.forEach((d) => ctx.out(`${pad(d.name, 8)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad('0.0', 6)} ${lpad('0.0', 4)} ${lpad('0.0', 4)} ${lpad('0.0', 6)} ${lpad(0, 3)} ${lpad(0, 3)}\n`));
    return 0;
  }
  const names = disks.map((d) => d.name);
  ctx.out(`   tty ${names.map((n) => pad(n, 12)).join('')}  cpu\n tin tout ${names.map(() => ' kps tps serv ').join('')} us sy wt id\n`);
  ctx.out(`   0    9 ${names.map((_, i) => (i === 0 ? '   5   1    4 ' : '   0   0    0 ')).join('')}  1  1  0 98\n`);
  return 0;
}

export function mpstat(ctx, args) {
  const p = getopts(args, 'aq');
  if (p.bad) return badOpt(ctx, 'mpstat', 'mpstat [-aq] [-p | -P set] [-T d|u] [interval [count]]', p.bad);
  const { count } = interval(p.rest);
  const n = Math.min(count, 5);
  ctx.out('CPU minf mjf xcal  intr ithr  csw icsw migr smtx  srw syscl  usr sys  wt idl\n');
  for (let r = 0; r < n; r++) for (let c = 0; c < 8; c++) ctx.out(`${lpad(c, 3)} ${lpad(0, 4)} ${lpad(0, 3)} ${lpad(3 + c, 4)} ${lpad(412 - c * 10, 5)} ${lpad(300 - c * 8, 4)} ${lpad(90 + c, 4)} ${lpad(0, 4)} ${lpad(0, 4)} ${lpad(0, 4)} ${lpad(0, 4)} ${lpad(120 + c, 5)} ${lpad(1, 4)} ${lpad(1, 3)} ${lpad(0, 3)} ${lpad(98, 4)}\n`);
  return 0;
}
