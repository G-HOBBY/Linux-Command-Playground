import { pad, padL, human1024, isRoot, uuidFrom } from '../lib.js';

const PSEUDO = [
  { dev: 'devtmpfs', mp: '/dev', type: 'devtmpfs', sizeKB: 4096, usedKB: 0, opts: 'rw,nosuid,seclabel,size=4096k,nr_inodes=476895,mode=755,inode64' },
  { dev: 'tmpfs', mp: '/dev/shm', type: 'tmpfs', sizeKB: 1906556, usedKB: 0, opts: 'rw,nosuid,nodev,seclabel,inode64' },
  { dev: 'tmpfs', mp: '/run', type: 'tmpfs', sizeKB: 762624, usedKB: 8844, opts: 'rw,nosuid,nodev,seclabel,size=762624k,nr_inodes=819200,mode=755,inode64' },
];
const USERRUN = { dev: 'tmpfs', mp: '/run/user/0', type: 'tmpfs', sizeKB: 381308, usedKB: 0, opts: 'rw,nosuid,nodev,relatime,seclabel,size=381308k,nr_inodes=95327,mode=700,inode64' };

function allMounts(state) {
  return [...PSEUDO, ...state.os.mounts, { ...USERRUN, mp: `/run/user/${state.users[state.os.sessions[0].user]?.uid ?? 0}` }];
}

const hfmt = (kb) => (kb === 0 ? '0' : human1024(kb));

export function df(ctx, args) {
  const { state, vfs } = ctx;
  const f = new Set();
  const paths = [];
  const types = [];
  const excl = [];
  let block = 1;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-t') types.push(args[++i]);
    else if (a === '-x') excl.push(args[++i]);
    else if (a.startsWith('--type=')) types.push(a.slice(7));
    else if (a.startsWith('--exclude-type=')) excl.push(a.slice(15));
    else if (a === '--human-readable') f.add('h');
    else if (a === '--print-type') f.add('T');
    else if (a === '--inodes') f.add('i');
    else if (a.startsWith('--')) {
      ctx.err(`df: unrecognized option '${a}'\nTry 'df --help' for more information.\n`);
      return 1;
    } else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (!'hTikmaPH'.includes(c)) {
          ctx.err(`df: invalid option -- '${c}'\nTry 'df --help' for more information.\n`);
          return 1;
        }
        f.add(c);
      }
    } else paths.push(a);
  }
  if (f.has('m')) block = 1024;
  let list = allMounts(state);
  if (paths.length) {
    const sel = [];
    for (const p of paths) {
      const r = vfs.lookup(p, state.cwd);
      if (!r) {
        ctx.err(`df: ${p}: No such file or directory\n`);
        return 1;
      }
      const best = [...list].filter((m) => r.path === m.mp || r.path.startsWith(m.mp === '/' ? '/' : m.mp + '/')).sort((a, b) => b.mp.length - a.mp.length)[0];
      if (best && !sel.includes(best)) sel.push(best);
    }
    list = sel;
  } else list = list.filter((m) => !(f.has('a') ? false : false));
  if (types.length) list = list.filter((m) => types.includes(m.type));
  if (excl.length) list = list.filter((m) => !excl.includes(m.type));
  const rows = list.map((m) => {
    const avail = m.sizeKB - m.usedKB;
    const pct = m.sizeKB ? Math.ceil((m.usedKB / m.sizeKB) * 100) : 0;
    return { fs: m.dev, type: m.type, size: m.sizeKB, used: m.usedKB, avail, pct: `${pct}%`, mp: m.mp };
  });
  const human = f.has('h');
  if (f.has('i')) {
    const out = [['Filesystem', ...(f.has('T') ? ['Type'] : []), 'Inodes', 'IUsed', 'IFree', 'IUse%', 'Mounted on']];
    for (const r of rows) out.push([r.fs, ...(f.has('T') ? [r.type] : []), human ? '2.3M' : String(2359296), human ? '41K' : '41360', human ? '2.2M' : '2317936', '2%', r.mp]);
    ctx.out(fmtDf(out, f.has('T')));
    return 0;
  }
  const cell = (kb) => (human ? hfmt(kb) : String(Math.floor(kb / block)));
  const head = ['Filesystem', ...(f.has('T') ? ['Type'] : []), human ? 'Size' : block === 1024 ? '1M-blocks' : '1K-blocks', 'Used', human ? 'Avail' : 'Available', 'Use%', 'Mounted on'];
  const out = [head];
  for (const r of rows) out.push([r.fs, ...(f.has('T') ? [r.type] : []), cell(r.size), cell(r.used), cell(r.avail), r.pct, r.mp]);
  ctx.out(fmtDf(out, f.has('T')));
  return 0;
}

function fmtDf(rows, hasType) {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, String(c).length)));
  return rows
    .map((r) => r.map((c, i) => {
      if (i === 0 || (hasType && i === 1)) return pad(c, w[i]);
      if (i === r.length - 1) return c;
      return padL(c, w[i]);
    }).join(' '))
    .join('\n') + '\n';
}

function blocksOf(node, vfs) {
  if (node.type === 'd') return 4;
  const size = vfs.size(node);
  return size === 0 ? 0 : Math.ceil(size / 4096) * 4;
}

export function du(ctx, args) {
  const { vfs, state } = ctx;
  const f = new Set();
  let depth = Infinity;
  const paths = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-d' || a === '--max-depth') depth = Number(args[++i]);
    else if (a.startsWith('--max-depth=')) depth = Number(a.slice(12));
    else if (a === '--summarize') f.add('s');
    else if (a === '--human-readable') f.add('h');
    else if (a === '--total') f.add('c');
    else if (a === '--all') f.add('a');
    else if (a.startsWith('--')) {
      ctx.err(`du: unrecognized option '${a}'\nTry 'du --help' for more information.\n`);
      return 1;
    } else if (/^-d\d+$/.test(a)) depth = Number(a.slice(2));
    else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (!'shacxkmb'.includes(c)) {
          ctx.err(`du: invalid option -- '${c}'\nTry 'du --help' for more information.\n`);
          return 1;
        }
        f.add(c);
      }
    } else paths.push(a);
  }
  if (f.has('s')) depth = 0;
  const fmt = (kb) => (f.has('h') ? human1024(kb) : f.has('m') ? String(Math.ceil(kb / 1024)) : String(kb));
  let st = 0;
  let total = 0;
  for (const p of paths.length ? paths : ['.']) {
    const r = vfs.lookup(p, state.cwd, false);
    if (!r) {
      ctx.err(`du: cannot access '${p}': No such file or directory\n`);
      st = 1;
      continue;
    }
    const walk = (shown, node, d) => {
      let sum = blocksOf(node, vfs);
      if (node.type === 'd') {
        const kids = [];
        for (const [k, c] of Object.entries(node.children)) kids.push(walk(`${shown.replace(/\/$/, '')}/${k}`, c, d + 1));
        sum += kids.reduce((a, b) => a + b, 0);
      }
      if ((node.type === 'd' && d <= depth) || (node.type !== 'd' && (f.has('a') || d === 0) && d <= depth)) ctx.out(`${fmt(sum)}\t${shown}\n`);
      return sum;
    };
    total += walk(p, r.node, 0);
  }
  if (f.has('c')) ctx.out(`${fmt(total)}\ttotal\n`);
  return st;
}

const DEVS = [
  { name: 'sda', majmin: '8:0', size: 41943040, sizeStr: '40G', type: 'disk', mp: '', fs: '', rm: 0 },
  { name: 'sda1', majmin: '8:1', size: 2097152, sizeStr: '1G', type: 'part', mp: '/boot', fs: 'xfs', child: true, last: false },
  { name: 'sda2', majmin: '8:2', size: 39843840, sizeStr: '39G', type: 'part', mp: '', fs: 'LVM2_member', child: true, last: true },
  { name: 'rl-root', majmin: '253:0', size: 0, sizeStr: '35G', type: 'lvm', mp: '/', fs: 'xfs', deep: true, last: false },
  { name: 'rl-swap', majmin: '253:1', size: 0, sizeStr: '4G', type: 'lvm', mp: '[SWAP]', fs: 'swap', deep: true, last: true },
  { name: 'sr0', majmin: '11:0', size: 0, sizeStr: '1024M', type: 'rom', mp: '', fs: '', rm: 1 },
];

export function lsblk(ctx, args) {
  const { state } = ctx;
  const f = new Set();
  let cols = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o') cols = args[++i].split(',');
    else if (a.startsWith('--output=')) cols = a.slice(9).split(',');
    else if (a === '--fs') f.add('f');
    else if (a.startsWith('--')) f.add(a.slice(2));
    else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
  }
  const mounts = state.os.mounts;
  const path = (n) => (n.type === 'lvm' ? `/dev/mapper/${n.name}` : `/dev/${n.name}`);
  const label = (n) => {
    if (f.has('l') || f.has('list')) return f.has('p') ? path(n) : n.name;
    const pre = n.deep ? (n.last ? '  └─' : '  ├─') : n.child ? (n.last ? '└─' : '├─') : '';
    return pre + (f.has('p') ? path(n) : n.name);
  };
  const mpOf = (n) => (n.mp === '[SWAP]' ? '[SWAP]' : n.mp ? (mounts.some((m) => m.mp === n.mp) ? n.mp : '') : '');
  const C = {
    NAME: ['NAME', label, 'l'], 'MAJ:MIN': ['MAJ:MIN', (n) => n.majmin, 'r'], RM: ['RM', (n) => String(n.rm ?? 0), 'r'], SIZE: ['SIZE', (n) => n.sizeStr, 'r'], RO: ['RO', () => '0', 'r'], TYPE: ['TYPE', (n) => n.type, 'l'], MOUNTPOINTS: ['MOUNTPOINTS', mpOf, 'l'], MOUNTPOINT: ['MOUNTPOINT', mpOf, 'l'],
    FSTYPE: ['FSTYPE', (n) => n.fs, 'l'], UUID: ['UUID', (n) => (n.fs ? uuidFrom(n.name) : ''), 'l'], LABEL: ['LABEL', () => '', 'l'], FSVER: ['FSVER', (n) => (n.fs === 'xfs' ? '' : n.fs === 'swap' ? '1' : ''), 'l'],
    PATH: ['PATH', path, 'l'], KNAME: ['KNAME', (n) => (n.type === 'lvm' ? (n.name === 'rl-root' ? 'dm-0' : 'dm-1') : n.name), 'l'], FSAVAIL: ['FSAVAIL', (n) => (n.mp === '/' ? '33G' : n.mp === '/boot' ? '740M' : ''), 'r'], 'FSUSE%': ['FSUSE%', (n) => (n.mp === '/' ? '7%' : n.mp === '/boot' ? '27%' : ''), 'r'],
  };
  const sel = cols ?? (f.has('f') ? ['NAME', 'FSTYPE', 'FSVER', 'LABEL', 'UUID', 'FSAVAIL', 'FSUSE%', 'MOUNTPOINTS'] : ['NAME', 'MAJ:MIN', 'RM', 'SIZE', 'RO', 'TYPE', 'MOUNTPOINTS']);
  for (const c of sel) if (!C[c.toUpperCase()]) {
    ctx.err(`lsblk: unknown column: ${c}\n`);
    return 1;
  }
  const rows = DEVS.map((n) => sel.map((c) => C[c.toUpperCase()][1](n)));
  const head = sel.map((c) => C[c.toUpperCase()][0]);
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => [...r[i]].length)));
  const line = (r) => r.map((c, i) => (C[sel[i].toUpperCase()][2] === 'r' ? padL(c, w[i]) : c + ' '.repeat(w[i] - [...c].length))).join(' ');
  const out = [];
  if (!f.has('n')) out.push(line(head));
  for (const r of rows) out.push(line(r));
  ctx.out(out.join('\n') + '\n');
  return 0;
}

const MOUNT_PSEUDO = [
  'sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime,seclabel)',
  'proc on /proc type proc (rw,nosuid,nodev,noexec,relatime)',
  'devtmpfs on /dev type devtmpfs (rw,nosuid,seclabel,size=4096k,nr_inodes=476895,mode=755,inode64)',
  'securityfs on /sys/kernel/security type securityfs (rw,nosuid,nodev,noexec,relatime)',
  'tmpfs on /dev/shm type tmpfs (rw,nosuid,nodev,seclabel,inode64)',
  'devpts on /dev/pts type devpts (rw,nosuid,noexec,relatime,seclabel,gid=5,mode=620,ptmxmode=000)',
  'tmpfs on /run type tmpfs (rw,nosuid,nodev,seclabel,size=762624k,nr_inodes=819200,mode=755,inode64)',
  'cgroup2 on /sys/fs/cgroup type cgroup2 (rw,nosuid,nodev,noexec,relatime,seclabel,nsdelegate,memory_recursiveprot)',
  'pstore on /sys/fs/pstore type pstore (rw,nosuid,nodev,noexec,relatime,seclabel)',
  'selinuxfs on /sys/fs/selinux type selinuxfs (rw,nosuid,noexec,relatime)',
];

export function mount(ctx, args) {
  const { state, vfs } = ctx;
  const os = state.os;
  const rest = [];
  let type = null;
  let opts = '';
  let bind = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-t') type = args[++i];
    else if (a === '-o') opts = args[++i];
    else if (a === '--bind' || a === '-B') bind = true;
    else if (a === '-a') return 0;
    else if (a === '-v' || a === '-r' || a === '-w') continue;
    else if (a.startsWith('-')) {
      ctx.err(`mount: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'mount --help' for more information.\n`.replace(/\nTry.*\n/, '\n'));
      return 1;
    } else rest.push(a);
  }
  if (!rest.length) {
    const lines = [...MOUNT_PSEUDO, ...os.mounts.map((m) => `${m.dev} on ${m.mp} type ${m.type} (${m.opts})`)];
    if (type) ctx.out(lines.filter((l) => l.includes(` type ${type} `)).map((l) => l + '\n').join(''));
    else ctx.out(lines.map((l) => l + '\n').join(''));
    return 0;
  }
  if (!isRoot(ctx)) {
    ctx.err('mount: only root can do that\n');
    return 1;
  }
  if (rest.length === 1) {
    const m = os.mounts.find((x) => x.mp === rest[0] || x.dev === rest[0]);
    if (!m) {
      ctx.err(`mount: ${rest[0]}: can't find in /etc/fstab.\n`);
      return 1;
    }
    return 0;
  }
  const [dev, dir] = rest;
  const d = vfs.stat(dir, state.cwd);
  if (!d) {
    ctx.err(`mount: ${dir}: mount point does not exist.\n`);
    return 32;
  }
  if (d.type !== 'd') {
    ctx.err(`mount: ${dir}: mount point is not a directory.\n`);
    return 32;
  }
  const abs = vfs.lookup(dir, state.cwd).path;
  if (os.mounts.some((m) => m.mp === abs)) {
    ctx.err(`mount: ${abs}: mount point is busy.\n`);
    return 32;
  }
  if (type === 'tmpfs' || dev === 'tmpfs') {
    const m = /size=(\d+)([kKmMgG]?)/.exec(opts);
    const kb = m ? Number(m[1]) * ({ k: 1, m: 1024, g: 1048576, '': 1 / 1024 }[m[2].toLowerCase()]) : 1906556;
    os.mounts.push({ dev: 'tmpfs', mp: abs, type: 'tmpfs', sizeKB: Math.floor(kb), usedKB: 0, opts: `rw,seclabel,relatime${m ? `,size=${Math.floor(kb)}k` : ''},inode64` });
    return 0;
  }
  if (bind) {
    const src = os.mounts.find((x) => dev === x.mp) ?? os.mounts[0];
    os.mounts.push({ ...src, dev: src.dev, mp: abs });
    return 0;
  }
  const known = ['/dev/sda1', '/dev/sda2', '/dev/mapper/rl-root', '/dev/mapper/rl-swap', '/dev/sr0'];
  if (!known.includes(dev)) {
    ctx.err(`mount: ${abs}: special device ${dev} does not exist.\n`);
    return 32;
  }
  const used = os.mounts.find((m) => m.dev === dev);
  if (used) {
    ctx.err(`mount: ${abs}: ${dev} already mounted on ${used.mp}.\n`);
    return 32;
  }
  if (dev === '/dev/sr0') {
    ctx.err(`mount: ${abs}: no medium found on /dev/sr0.\n`);
    return 32;
  }
  ctx.err(`mount: ${abs}: wrong fs type, bad option, bad superblock on ${dev}, missing codepage or helper program, or other error.\n`);
  return 32;
}

export function umount(ctx, args) {
  const { state, vfs } = ctx;
  const t = args.filter((a) => !a.startsWith('-'));
  if (!t.length) {
    ctx.err('umount: bad usage\nTry \'umount --help\' for more information.\n');
    return 32;
  }
  if (!isRoot(ctx)) {
    ctx.err(`umount: ${t[0]}: umount failed: Operation not permitted.\n`);
    return 32;
  }
  let st = 0;
  for (const p of t) {
    const abs = vfs.lookup(p, state.cwd)?.path ?? p;
    const i = state.os.mounts.findIndex((m) => m.mp === abs || m.dev === p);
    if (i < 0) {
      ctx.err(`umount: ${p}: ${vfs.stat(p, state.cwd) ? 'not mounted.' : 'no mount point specified.'}\n`);
      st = 32;
      continue;
    }
    const m = state.os.mounts[i];
    if (state.cwd === m.mp || state.cwd.startsWith(m.mp + '/') || m.mp === '/') {
      ctx.err(`umount: ${m.mp}: target is busy.\n`);
      st = 32;
      continue;
    }
    state.os.mounts.splice(i, 1);
  }
  return st;
}

export function findmnt(ctx, args) {
  const { state } = ctx;
  const tIdx = args.indexOf('-t');
  const type = tIdx >= 0 ? args[tIdx + 1] : null;
  const target = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '-t');
  const rows = [
    ...state.os.mounts.map((m) => [m.mp, m.dev, m.type, m.opts]),
    ...MOUNT_PSEUDO.map((l) => {
      const m = /^(\S+) on (\S+) type (\S+) \((.*)\)$/.exec(l);
      return [m[2], m[1], m[3], m[4]];
    }),
  ].sort((a, b) => (a[0] === '/' ? -1 : b[0] === '/' ? 1 : a[0].localeCompare(b[0])));
  let list = type ? rows.filter((r) => r[2] === type) : rows;
  if (target) {
    list = rows.filter((r) => r[0] === target);
    if (!list.length) return 1;
  }
  const w = [0, 1, 2].map((i) => Math.max(...[['TARGET', 'SOURCE', 'FSTYPE'][i].length, ...list.map((r) => r[i].length + (i === 0 && !type && !target && r[0] !== '/' ? 2 : 0))]));
  const mark = !type && !target;
  ctx.out(`${pad('TARGET', w[0])} ${pad('SOURCE', w[1])} ${pad('FSTYPE', w[2])} OPTIONS\n`);
  list.forEach((r, i) => ctx.out(`${pad((mark && r[0] !== '/' ? (i === list.length - 1 ? '└─' : '├─') : '') + r[0], w[0])} ${pad(r[1], w[1])} ${pad(r[2], w[2])} ${r[3]}\n`));
  return 0;
}

export function blkid(ctx) {
  if (!isRoot(ctx)) return 2;
  ctx.out(`/dev/mapper/rl-root: UUID="${uuidFrom('rl-root')}" TYPE="xfs"\n/dev/sda2: UUID="${uuidFrom('sda2').slice(0, 30).replace(/-/g, '')}" TYPE="LVM2_member" PARTUUID="${uuidFrom('p2').slice(0, 13)}-02"\n/dev/sda1: UUID="${uuidFrom('sda1')}" TYPE="xfs" PARTUUID="${uuidFrom('p1').slice(0, 13)}-01"\n/dev/mapper/rl-swap: UUID="${uuidFrom('rl-swap')}" TYPE="swap"\n`);
  return 0;
}

function lvmGuard(ctx, name) {
  if (isRoot(ctx)) return false;
  ctx.err('  WARNING: Running as a non-root user. Functionality may be unavailable.\n  /run/lock/lvm/P_global:aux: open failed: Permission denied\n');
  return true;
}

const lvm = (rows) => {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, c.length)));
  return rows.map((r) => '  ' + r.map((c, i) => (/^[<\d]/.test(c) && i > 1 && r !== rows[0] ? padL(c, w[i]) : pad(c, w[i]))).join(' ') + ' ').join('\n') + '\n';
};

export function lvs(ctx) {
  if (lvmGuard(ctx)) return 5;
  ctx.out(lvm([['LV', 'VG', 'Attr', 'LSize', 'Pool', 'Origin', 'Data%', 'Meta%', 'Move', 'Log', 'Cpy%Sync', 'Convert'], ['root', 'rl', '-wi-ao----', '<35.00g', '', '', '', '', '', '', '', ''], ['swap', 'rl', '-wi-ao----', '4.00g', '', '', '', '', '', '', '', '']]));
  return 0;
}

export function vgs(ctx) {
  if (lvmGuard(ctx)) return 5;
  ctx.out(lvm([['VG', '#PV', '#LV', '#SN', 'Attr', 'VSize', 'VFree'], ['rl', '1', '2', '0', 'wz--n-', '<39.00g', '0']]));
  return 0;
}

export function pvs(ctx) {
  if (lvmGuard(ctx)) return 5;
  ctx.out(lvm([['PV', 'VG', 'Fmt', 'Attr', 'PSize', 'PFree'], ['/dev/sda2', 'rl', 'lvm2', 'a--', '<39.00g', '0']]));
  return 0;
}
