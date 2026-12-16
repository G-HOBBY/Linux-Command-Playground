import { procList, memStats, loadAvg, MEM } from '../state.js';
import { killPid } from '../ops.js';
import { strftime, pad, padL, z2, isRoot, upText } from '../lib.js';

const trunc8 = (u) => (u.length > 8 ? u.slice(0, 7) + '+' : u);
const hms = (t) => {
  const [m, s] = t.split(':').map(Number);
  return `${z2(Math.floor(m / 60))}:${z2(m % 60)}:${z2(s)}`;
};

function selfProcs(ctx) {
  const { state } = ctx;
  const s = state.os.sessions[0];
  const me = state.os.nextPid++;
  return { bash: procList(state).find((p) => p.session), me, tty: s.tty };
}

function startField(p, ctx, day = false) {
  const { state, vfs } = ctx;
  const sameDay = strftime(p.start, state, '%F') === strftime(vfs.now(), state, '%F');
  if (sameDay) return strftime(p.start, state, '%H:%M');
  return day ? strftime(p.start, state, '%b%d') : strftime(p.start, state, '%b%d');
}

export function ps(ctx, args) {
  const { state, vfs } = ctx;
  const { bash, me, tty } = selfProcs(ctx);
  const user = state.user;
  const selfP = { pid: me, ppid: bash?.pid ?? 1, user, cpu: 0, mem: 0.0, vsz: 222400, rss: 3400, tty, stat: 'R+', start: vfs.now(), time: '0:00', cmd: ['ps', ...args].join(' '), comm: 'ps', self: true };
  let all = [...procList(state), selfP].sort((a, b) => a.pid - b.pid);
  const flags = new Set();
  let fmt = null;
  let sortKey = null;
  const sel = { user: null, pid: null, cmd: null };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o' || a === '-O') fmt = args[++i];
    else if (a.startsWith('-o') && a.length > 2) fmt = a.slice(2);
    else if (a === '-u' || a === '-U') sel.user = args[++i];
    else if (a === '-p') sel.pid = args[++i].split(',').map(Number);
    else if (a === '-C') sel.cmd = args[++i];
    else if (a.startsWith('--sort')) sortKey = a.includes('=') ? a.split('=')[1] : args[++i];
    else if (a.startsWith('-') || /^[a-zA-Z]+$/.test(a)) for (const c of a.replace(/^-/, '')) flags.add(c);
    else if (/^\d+(,\d+)*$/.test(a)) sel.pid = a.split(',').map(Number);
    else {
      ctx.err(`error: garbage option\n\nUsage:\n ps [options]\n\n Try 'ps --help <simple|list|output|threads|misc|all>'\n  or 'ps --help <s|l|o|t|m|a>'\n for additional help text.\n\nFor more details see ps(1).\n`);
      return 1;
    }
  }
  const every = flags.has('e') || flags.has('A') || flags.has('a') && flags.has('x') || flags.has('x') && flags.has('a');
  const userFmt = flags.has('u') && !flags.has('-');
  const bsd = args.some((a) => !a.startsWith('-') && /^[a-zA-Z]+$/.test(a));
  if (sel.user) all = all.filter((p) => p.user === sel.user);
  else if (sel.pid) all = all.filter((p) => sel.pid.includes(p.pid));
  else if (sel.cmd) all = all.filter((p) => p.comm === sel.cmd);
  else if (!every && !flags.has('a') && !flags.has('x')) all = all.filter((p) => p.tty === tty && p.user === user);
  else if (flags.has('a') && !flags.has('x') && !every) all = all.filter((p) => p.tty !== '?');
  if (sortKey) {
    const desc = sortKey.startsWith('-');
    const k = sortKey.replace(/^[-+]/, '').replace('%', '');
    const key = { cpu: 'cpu', mem: 'mem', pid: 'pid', rss: 'rss', vsz: 'vsz' }[k] ?? 'pid';
    all.sort((a, b) => (desc ? b[key] - a[key] : a[key] - b[key]));
  }
  const cmdOf = (p) => (p.self ? p.cmd : p.cmd);
  const cols = {
    pid: ['PID', (p) => padL(p.pid, 7), 7, 'r'], ppid: ['PPID', (p) => p.ppid, 7, 'r'], user: ['USER', (p) => trunc8(p.user), 8, 'l'], comm: ['COMMAND', (p) => p.comm, 15, 'l'], cmd: ['CMD', (p) => cmdOf(p), 0, 'l'],
    args: ['COMMAND', (p) => cmdOf(p), 0, 'l'], '%cpu': ['%CPU', (p) => p.cpu.toFixed(1), 4, 'r'], '%mem': ['%MEM', (p) => p.mem.toFixed(1), 4, 'r'], vsz: ['VSZ', (p) => p.vsz, 6, 'r'], rss: ['RSS', (p) => p.rss, 5, 'r'],
    tty: ['TT', (p) => p.tty, 8, 'l'], stat: ['STAT', (p) => p.stat, 4, 'l'], time: ['TIME', (p) => hms(p.time), 8, 'r'], etime: ['ELAPSED', (p) => upText(vfs.now() - p.start), 11, 'r'], uid: ['UID', (p) => state.users[p.user]?.uid ?? 0, 5, 'r'],
    start: ['STARTED', (p) => startField(p, ctx), 8, 'r'], nice: ['NI', () => 0, 2, 'r'], ni: ['NI', () => 0, 2, 'r'], pri: ['PRI', () => 19, 3, 'r'],
  };
  if (fmt) {
    const keys = fmt.split(',').map((k) => k.trim().replace(/=.*/, ''));
    for (const k of keys) if (!cols[k]) {
      ctx.err(`error: unknown user-defined format specifier "${k}"\n`);
      return 1;
    }
    const noHeader = keys.every((k, i) => fmt.split(',')[i].includes('='));
    const w = keys.map((k) => Math.max(cols[k][2], ...all.map((p) => String(cols[k][1](p)).trim().length)));
    const row = (get) => keys.map((k, i) => (i === keys.length - 1 ? String(get(k)).trim() : cols[k][3] === 'r' ? padL(String(get(k)).trim(), w[i]) : pad(String(get(k)).trim(), w[i]))).join(' ').trimEnd() + '\n';
    if (!noHeader) ctx.out(row((k) => cols[k][0]));
    for (const p of all) ctx.out(row((k) => cols[k][1](p)));
    return 0;
  }
  if (flags.has('f') && !userFmt) {
    ctx.out(`UID          PID    PPID  C STIME TTY          TIME CMD\n`);
    for (const p of all) ctx.out(`${pad(trunc8(p.user), 8)} ${padL(p.pid, 7)} ${padL(p.ppid, 7)}  ${Math.round(p.cpu)} ${pad(startField(p, ctx), 5)} ${pad(p.tty, 8)} ${hms(p.time)} ${cmdOf(p)}\n`);
    return 0;
  }
  if (userFmt || bsd && flags.has('u')) {
    ctx.out('USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n');
    for (const p of all) ctx.out(`${pad(trunc8(p.user), 8)} ${padL(p.pid, 7)} ${padL(p.cpu.toFixed(1), 4)} ${padL(p.mem.toFixed(1), 4)} ${padL(p.vsz, 6)} ${padL(p.rss, 5)} ${pad(p.tty, 8)} ${pad(p.stat, 4)} ${pad(startField(p, ctx), 5)} ${padL(p.time, 6)} ${cmdOf(p)}\n`);
    return 0;
  }
  ctx.out('    PID TTY          TIME CMD\n');
  for (const p of all) ctx.out(`${padL(p.pid, 7)} ${pad(p.tty, 8)} ${hms(p.time)} ${p.comm}\n`);
  return 0;
}

const SIGS = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'BUS', 'FPE', 'KILL', 'USR1', 'SEGV', 'USR2', 'PIPE', 'ALRM', 'TERM', 'STKFLT', 'CHLD', 'CONT', 'STOP', 'TSTP', 'TTIN', 'TTOU', 'URG', 'XCPU', 'XFSZ', 'VTALRM', 'PROF', 'WINCH', 'IO', 'PWR', 'SYS'];

function sigList() {
  const items = SIGS.map((s, i) => [i + 1, `SIG${s}`]);
  items.push([34, 'SIGRTMIN']);
  for (let n = 35; n <= 49; n++) items.push([n, `SIGRTMIN+${n - 34}`]);
  for (let n = 50; n <= 63; n++) items.push([n, `SIGRTMAX-${64 - n}`]);
  items.push([64, 'SIGRTMAX']);
  return items;
}

function parseSig(s) {
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    return n === 0 ? 0 : SIGS[n - 1] ?? null;
  }
  const name = s.toUpperCase().replace(/^SIG/, '');
  return SIGS.includes(name) ? name : null;
}

export function kill(ctx, args) {
  const { state } = ctx;
  if (args[0] === '-l' || args[0] === '-L') {
    if (args[1]) {
      const n = /^\d+$/.test(args[1]) ? SIGS[Number(args[1]) - 1] : SIGS.includes(args[1].toUpperCase().replace(/^SIG/, '')) ? SIGS.indexOf(args[1].toUpperCase().replace(/^SIG/, '')) + 1 : null;
      ctx.out(`${n ?? ''}\n`);
      return n ? 0 : 1;
    }
    const items = sigList();
    let out = '';
    for (let i = 0; i < items.length; i += 5) out += items.slice(i, i + 5).map(([n, name]) => `${padL(n, 2)}) ${name}`).join('\t') + '\n';
    ctx.out(out);
    return 0;
  }
  let sig = 'TERM';
  const pids = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-s' || a === '-n') {
      const v = parseSig(args[++i] ?? '');
      if (v === null) {
        ctx.err(`bash: kill: ${args[i]}: invalid signal specification\n`);
        return 1;
      }
      sig = v;
    } else if (/^-[A-Za-z0-9]+$/.test(a) && !pids.length) {
      const v = parseSig(a.slice(1));
      if (v === null) {
        ctx.err(`bash: kill: ${a.slice(1)}: invalid signal specification\n`);
        return 1;
      }
      sig = v;
    } else pids.push(a);
  }
  if (!pids.length) {
    ctx.err('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n');
    return 2;
  }
  let st = 0;
  for (const raw of pids) {
    if (!/^-?\d+$/.test(raw)) {
      ctx.err(`bash: kill: ${raw}: arguments must be process or job IDs\n`);
      st = 1;
      continue;
    }
    const pid = Number(raw);
    const p = procList(state).find((x) => x.pid === pid);
    if (!p) {
      ctx.err(`bash: kill: (${pid}) - No such process\n`);
      st = 1;
      continue;
    }
    if (!isRoot(ctx) && p.user !== state.user) {
      ctx.err(`bash: kill: (${pid}) - Operation not permitted\n`);
      st = 1;
      continue;
    }
    killPid(ctx, pid, sig);
  }
  return st;
}

function matchProcs(ctx, pattern, o) {
  const re = new RegExp(o.exact ? `^${pattern}$` : pattern);
  return procList(ctx.state).filter((p) => !p.cmd.startsWith('[') && (o.user ? p.user === o.user : true) && re.test(o.full ? p.cmd : p.comm));
}

function pgrepLike(ctx, args, name) {
  const o = { exact: false, full: false, list: false, user: null, sig: 'TERM' };
  let pattern = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-x') o.exact = true;
    else if (a === '-f') o.full = true;
    else if (a === '-l' || a === '-a') o.list = a;
    else if (a === '-u') o.user = args[++i];
    else if (name === 'pkill' && /^-[A-Za-z0-9]+$/.test(a)) o.sig = parseSig(a.slice(1)) ?? 'TERM';
    else if (a.startsWith('-')) {
      ctx.err(`${name}: invalid option -- '${a.replace(/^-+/, '')}'\n`);
      return 2;
    } else pattern = a;
  }
  if (!pattern) {
    ctx.err(`${name}: no matching criteria specified\nTry \`${name} --help' for more information.\n`);
    return 2;
  }
  const found = matchProcs(ctx, pattern, o);
  if (name === 'pgrep') {
    for (const p of found) ctx.out(o.list === '-a' ? `${p.pid} ${p.cmd}\n` : o.list ? `${p.pid} ${p.comm}\n` : `${p.pid}\n`);
  } else for (const p of found) killPid(ctx, p.pid, o.sig);
  return found.length ? 0 : 1;
}

export const pgrep = (ctx, args) => pgrepLike(ctx, args, 'pgrep');
export const pkill = (ctx, args) => pgrepLike(ctx, args, 'pkill');

export function killall(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-'));
  const sigArg = args.find((a) => /^-[A-Za-z0-9]+$/.test(a));
  const sig = sigArg ? parseSig(sigArg.slice(1)) ?? 'TERM' : 'TERM';
  if (!names.length) {
    ctx.err('Usage: killall [OPTION]... [--] NAME...\n');
    return 1;
  }
  let st = 0;
  for (const n of names) {
    const found = procList(ctx.state).filter((p) => p.comm === n && !p.cmd.startsWith('['));
    if (!found.length) {
      ctx.err(`${n}: no process found\n`);
      st = 1;
      continue;
    }
    for (const p of found) killPid(ctx, p.pid, sig);
  }
  return st;
}

// ---------- free, uptime, vmstat ----------
function scale(kb, unit) {
  if (unit === 'k') return String(kb);
  if (unit === 'm') return String(Math.floor(kb / 1024));
  if (unit === 'g') return String(Math.floor(kb / 1048576));
  if (unit === 'b') return String(kb * 1024);
  const units = ['B', 'Ki', 'Mi', 'Gi', 'Ti'];
  let v = kb * 1024;
  let i = 0;
  while (v >= 1024 && i < 4) {
    v /= 1024;
    i++;
  }
  if (i === 0) return `${Math.round(v)}B`;
  return `${v < 10 ? v.toFixed(1) : Math.round(v)}${units[i]}`;
}

export function free(ctx, args) {
  const m = memStats(ctx.state);
  let unit = 'k';
  let total = false;
  let wide = false;
  for (const a of args) {
    if (a === '-h' || a === '--human') unit = 'h';
    else if (a === '-m' || a === '--mebi') unit = 'm';
    else if (a === '-g' || a === '--gibi') unit = 'g';
    else if (a === '-k' || a === '--kibi') unit = 'k';
    else if (a === '-b' || a === '--bytes') unit = 'b';
    else if (a === '-t' || a === '--total') total = true;
    else if (a === '-w' || a === '--wide') wide = true;
    else if (a === '-s' || a === '-c' || /^\d+$/.test(a)) continue;
    else {
      ctx.err(`free: invalid option -- '${a.replace(/^-+/, '')}'\nUsage:\n free [options]\n\nTry 'free --help' for more information.\n`);
      return 1;
    }
  }
  const f = (v) => padL(scale(v, unit), 12);
  const head = wide ? ['total', 'used', 'free', 'shared', 'buffers', 'cache', 'available'] : ['total', 'used', 'free', 'shared', 'buff/cache', 'available'];
  ctx.out(' '.repeat(8) + head.map((h) => padL(h, 12)).join('') + '\n');
  const buffers = 2144;
  const mem = wide ? [m.total, m.used, m.free, m.shared, buffers, m.cache - buffers, m.avail] : [m.total, m.used, m.free, m.shared, m.cache, m.avail];
  ctx.out(`${pad('Mem:', 8)}${mem.map(f).join('')}\n`);
  ctx.out(`${pad('Swap:', 8)}${[m.swapTotal, m.swapUsed, m.swapTotal - m.swapUsed].map(f).join('')}\n`);
  if (total) ctx.out(`${pad('Total:', 8)}${[m.total + m.swapTotal, m.used + m.swapUsed, m.free + m.swapTotal - m.swapUsed].map(f).join('')}\n`);
  return 0;
}

export function uptime(ctx, args) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const mins = Math.floor((now - state.os.boot) / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const mm = mins % 60;
  if (args.includes('-p') || args.includes('--pretty')) {
    const parts = [];
    if (d) parts.push(`${d} day${d > 1 ? 's' : ''}`);
    if (h) parts.push(`${h} hour${h > 1 ? 's' : ''}`);
    parts.push(`${mm} minute${mm === 1 ? '' : 's'}`);
    ctx.out(`up ${parts.join(', ')}\n`);
    return 0;
  }
  if (args.includes('-s') || args.includes('--since')) {
    ctx.out(strftime(state.os.boot, state, '%Y-%m-%d %H:%M:%S') + '\n');
    return 0;
  }
  const la = loadAvg(state).map((x) => x.toFixed(2)).join(', ');
  const n = state.os.sessions.length;
  ctx.out(` ${strftime(now, state, '%H:%M:%S')} up ${d ? `${d} day${d > 1 ? 's' : ''}, ` : ''}${h ? ` ${h}:${z2(mm)}` : `${mm} min`},  ${n} user${n > 1 ? 's' : ''},  load average: ${la}\n`);
  return 0;
}

export function vmstat(ctx, args) {
  const m = memStats(ctx.state);
  const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
  const count = nums[1] ?? (nums.length ? Infinity : 1);
  const reps = Number.isFinite(count) ? count : 1;
  ctx.out('procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st\n');
  for (let i = 0; i < reps; i++) ctx.out(` 1  0      0 ${padL(m.free, 6)}   2144 ${padL(m.cache - 2144, 6)}    0    0    26     8   97  137  0  0 99  0  0\n`.replace(/ 1  0/, i ? ' 0  0' : ' 1  0'));
  return 0;
}

export function lscpu(ctx) {
  ctx.out(`Architecture:        x86_64
CPU op-mode(s):      32-bit, 64-bit
Byte Order:          Little Endian
CPU(s):              2
On-line CPU(s) list: 0,1
Thread(s) per core:  1
Core(s) per socket:  1
Socket(s):           2
NUMA node(s):        1
Vendor ID:           GenuineIntel
BIOS Vendor ID:      GenuineIntel
CPU family:          6
Model:               85
Model name:          Intel(R) Xeon(R) Gold 6248R CPU @ 3.00GHz
Stepping:            7
CPU MHz:             2999.998
BogoMIPS:            5999.99
Hypervisor vendor:   VMware
Virtualization type: full
L1d cache:           32K
L1i cache:           32K
L2 cache:            1024K
L3 cache:            36608K
NUMA node0 CPU(s):   0,1
`);
  return 0;
}

const MODULES = [['vsock_loopback', 16384, 0], ['vmw_vsock_virtio_transport_common', 36864, 1, 'vsock_loopback'], ['vmw_vsock_vmci_transport', 45056, 1], ['vsock', 57344, 3, 'vmw_vsock_virtio_transport_common,vsock_loopback,vmw_vsock_vmci_transport'], ['sunrpc', 724992, 1], ['vmw_balloon', 28672, 0], ['intel_rapl_msr', 20480, 0], ['vmw_vmci', 114688, 2, 'vmw_balloon,vmw_vsock_vmci_transport'], ['pcspkr', 16384, 0], ['xfs', 2166784, 2], ['libcrc32c', 16384, 1, 'xfs'], ['sr_mod', 28672, 0], ['sd_mod', 77824, 3], ['vmwgfx', 421888, 0], ['ata_generic', 16384, 0], ['crct10dif_pclmul', 16384, 1], ['vmxnet3', 73728, 0], ['serio_raw', 20480, 0], ['dm_mirror', 28672, 0], ['dm_mod', 188416, 8, 'dm_mirror']];

export function lsmod(ctx) {
  let out = 'Module                  Size  Used by\n';
  for (const [n, s, u, by] of MODULES) out += `${pad(n, 19)}${padL(s, 9)}  ${u}${by ? ' ' + by : ''}\n`;
  ctx.out(out);
  return 0;
}

const KMSG = [
  [0.0, 'Linux version 5.14.0-611.el9.x86_64 #1 SMP PREEMPT_DYNAMIC Tue Nov 11 08:00:00 UTC 2026'],
  [0.0, 'Command line: BOOT_IMAGE=(hd0,msdos1)/vmlinuz-5.14.0-611.el9.x86_64 root=/dev/mapper/rl-root ro crashkernel=1G-4G:192M,4G-64G:256M,64G-:512M resume=/dev/mapper/rl-swap rd.lvm.lv=rl/root rd.lvm.lv=rl/swap rhgb quiet'],
  [0.0, 'BIOS-provided physical RAM map:'],
  [0.0, 'DMI: VMware, Inc. VMware Virtual Platform/440BX Desktop Reference Platform, BIOS 6.00 11/12/2020'],
  [0.0, 'Hypervisor detected: VMware'],
  [0.0, 'tsc: Detected 2999.998 MHz processor'],
  [0.4, 'Memory: 3586524K/4193848K available'],
  [0.9, 'SELinux:  Initializing.'],
  [1.8, 'PCI: Using configuration type 1 for base access'],
  [2.6, 'NET: Registered PF_INET6 protocol family'],
  [3.1, 'vmxnet3 0000:0b:00.0 ens192: renamed from eth0'],
  [3.9, 'XFS (dm-0): Mounting V5 Filesystem'],
  [4.2, 'XFS (dm-0): Ending clean mount'],
  [5.7, 'systemd[1]: systemd 252-51.el9_6.2 running in system mode'],
  [11.3, 'vmxnet3 0000:0b:00.0 ens192: NIC Link is Up 10000 Mbps'],
  [11.9, 'IPv6: ADDRCONF(NETDEV_CHANGE): ens192: link becomes ready'],
];

export function dmesg(ctx, args) {
  const { state } = ctx;
  const human = args.includes('-T') || args.includes('--ctime');
  const rows = KMSG.map(([t, m]) => (human ? `[${strftime(new Date(state.os.boot.getTime() + t * 1000), state, '%a %b %e %H:%M:%S %Y')}] ${m}\n` : `[${padL(t.toFixed(6), 12)}] ${m}\n`));
  const extra = state.os.dmesgExtra ?? [];
  for (const [t, m] of extra) rows.push(human ? `[${strftime(t, state, '%a %b %e %H:%M:%S %Y')}] ${m}\n` : `[${padL(((t - state.os.boot) / 1000).toFixed(6), 12)}] ${m}\n`);
  ctx.out(rows.join(''));
  return 0;
}

export function nproc(ctx, args) {
  ctx.out(args.includes('--all') ? '2\n' : '2\n');
  return 0;
}

export function arch(ctx) {
  ctx.out('x86_64\n');
  return 0;
}

const SYSCTL = { 'kernel.hostname': null, 'kernel.ostype': 'Linux', 'kernel.osrelease': '5.14.0-611.el9.x86_64', 'kernel.pid_max': '4194304', 'net.ipv4.ip_forward': '0', 'net.ipv4.tcp_syncookies': '1', 'vm.swappiness': '30', 'vm.overcommit_memory': '0', 'vm.dirty_ratio': '30', 'fs.file-max': '9223372036854775807', 'kernel.randomize_va_space': '2', 'net.core.somaxconn': '4096', 'net.ipv6.conf.all.disable_ipv6': '0' };

export function sysctl(ctx, args) {
  const { state } = ctx;
  const tbl = state.os.sysctl ?? (state.os.sysctl = { ...SYSCTL, 'kernel.hostname': state.hostname });
  tbl['kernel.hostname'] = state.hostname;
  const flags = args.filter((a) => a.startsWith('-'));
  const rest = args.filter((a) => !a.startsWith('-'));
  const quiet = flags.includes('-n');
  if (flags.includes('-a') || flags.includes('--all')) {
    ctx.out(Object.entries(tbl).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k} = ${v}\n`).join(''));
    return 0;
  }
  if (flags.includes('-w')) {
    if (!isRoot(ctx)) {
      ctx.err(`sysctl: permission denied on key '${rest[0]?.split('=')[0]}'\n`);
      return 255;
    }
    for (const kv of rest) {
      const [k, v] = kv.split('=');
      if (!(k in tbl)) {
        ctx.err(`sysctl: cannot stat /proc/sys/${k.replaceAll('.', '/')}: No such file or directory\n`);
        return 255;
      }
      tbl[k] = v;
      ctx.out(`${k} = ${v}\n`);
    }
    return 0;
  }
  if (!rest.length) {
    ctx.err('sysctl: no variables specified\nTry `sysctl --help\' for more information.\n');
    return 255;
  }
  let st = 0;
  for (const k of rest) {
    if (k in tbl) ctx.out(quiet ? `${tbl[k]}\n` : `${k} = ${tbl[k]}\n`);
    else {
      ctx.err(`sysctl: cannot stat /proc/sys/${k.replaceAll('.', '/')}: No such file or directory\n`);
      st = 255;
    }
  }
  return st;
}

export function top(ctx, args) {
  const { state, vfs } = ctx;
  const m = memStats(state);
  const procs = procList(state);
  const mb = (kb) => (kb / 1024).toFixed(1);
  const sess = state.os.sessions.length;
  const la = loadAvg(state).map((x) => x.toFixed(2)).join(', ');
  const now = vfs.now();
  const mins = Math.floor((now - state.os.boot) / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const mm = mins % 60;
  let out = `top - ${strftime(now, state, '%H:%M:%S')} up ${d ? `${d} day${d > 1 ? 's' : ''}, ` : ''}${h ? ` ${h}:${z2(mm)}` : `${mm} min`},  ${sess} user${sess > 1 ? 's' : ''},  load average: ${la}\n`;
  out += `Tasks: ${String(procs.length + 1).padStart(3)} total,   1 running, ${String(procs.length).padStart(3)} sleeping,   0 stopped,   0 zombie\n`;
  out += '%Cpu(s):  0.3 us,  0.3 sy,  0.0 ni, 99.3 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st\n';
  out += `MiB Mem : ${padL(mb(m.total), 8)} total, ${padL(mb(m.free), 8)} free, ${padL(mb(m.used), 8)} used, ${padL(mb(m.cache), 8)} buff/cache\n`;
  out += `MiB Swap: ${padL(mb(m.swapTotal), 8)} total, ${padL(mb(m.swapTotal), 8)} free, ${padL('0.0', 8)} used. ${padL(mb(m.avail), 8)} avail Mem \n\n`;
  out += '    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n';
  const me = state.os.nextPid++;
  const rows = [{ pid: me, user: state.user, vsz: 222400, rss: 3400, stat: 'R', cpu: 0.3, mem: 0.1, time: '0:00', comm: 'top' }, ...procs.filter((p) => !p.cmd.startsWith('[')).sort((a, b) => b.rss - a.rss)].slice(0, 15);
  for (const p of rows) out += `${padL(p.pid, 7)} ${pad(trunc8(p.user), 8)} ${padL(20, 3)} ${padL(0, 3)} ${padL(p.vsz, 7)} ${padL(p.rss, 6)} ${padL(Math.floor(p.rss / 3), 6)} ${p.stat[0]} ${padL(p.cpu.toFixed(1), 5)} ${padL(p.mem.toFixed(1), 5)} ${padL(`${p.time}.00`, 9)} ${p.comm}\n`;
  ctx.out(out);
  return 0;
}
