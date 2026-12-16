// 상태가 바뀌는 시스템 작업: LVM(lvs, vgs, pvs, lvscan, lvcreate, lvremove, lvextend), resize2fs, shutdown, reboot, poweroff
import { isRoot, longStamp, logEvent } from '../lib.js';
import { startUnit, stopUnit } from './pkg.js';

const EXT_MIB = 4;
const EXT_PER_GIB = 1024 / EXT_MIB;
const FS_BLOCKS_PER_EXT = (EXT_MIB * 1024) / 4;

export function lvmState(state) {
  state.os.lvm ??= {
    vg: 'ubuntu-vg',
    pv: '/dev/sda3',
    total: 5887,
    lvs: [{ name: 'ubuntu-lv', ext: 3072, mounted: '/' }],
    fsExt: 3072,
  };
  return state.os.lvm;
}

const used = (lv) => lv.lvs.reduce((s, l) => s + l.ext, 0);
const freeExt = (lv) => lv.total - used(lv);

// LVM은 올림해서 표시한 값이 실제보다 크면 앞에 <를 붙인다.
function gib(ext) {
  const g = ext / EXT_PER_GIB;
  const s = g.toFixed(2);
  return { s, lt: Number(s) > g + 1e-9 };
}
const sizeShort = (ext) => {
  const { s, lt } = gib(ext);
  return `${lt ? '<' : ''}${s}g`;
};
const sizeLong = (ext) => {
  const { s, lt } = gib(ext);
  return `${lt ? '<' : ''}${s} GiB`;
};

const indent = (msg) => msg.split('\n').map((l) => `  ${l}`).join('\n') + '\n';
const err = (ctx, msg) => ctx.err(indent(msg));
const info = (ctx, msg) => ctx.out(indent(msg));

function needRoot(ctx) {
  if (isRoot(ctx)) return false;
  ctx.err('  WARNING: Running as a non-root user. Functionality may be unavailable.\n  /run/lock/lvm/P_global:aux: open failed: Permission denied\n');
  return true;
}

const pad = (v, w) => String(v).padEnd(w);
const rpad = (v, w) => String(v).padStart(w);

function report(ctx, args, tool, cols, rows) {
  const oi = args.findIndex((a) => a === '-o' || a === '--options');
  const extra = args.filter((a, i) => a !== '-a' && a !== args[oi] && i !== oi + 1);
  if (extra.some((a) => a.startsWith('-'))) {
    ctx.err(`${tool}: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n`);
    return 1;
  }
  let keys = cols.map((c) => c.key);
  if (oi >= 0) {
    keys = (args[oi + 1] ?? '').split(',');
    const bad = keys.find((k) => !cols.some((c) => c.key === k));
    if (bad !== undefined) {
      err(ctx, `Unrecognised field: ${bad}`);
      return 3;
    }
  }
  const use = keys.map((k) => cols.find((c) => c.key === k));
  const w = use.map((c) => Math.max(c.min ?? 0, c.h.length, ...rows.map((r) => String(c.get(r)).length)));
  const line = (f, head) => `  ${use.map((c, i) => (c.right && !head ? rpad(f(c), w[i]) : pad(f(c), w[i]))).join(' ')}`.trimEnd();
  ctx.out(`${line((c) => c.h, true)}\n${rows.map((r) => line((c) => c.get(r))).join('\n')}\n`);
  return 0;
}

export function lvs(ctx, args) {
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  const blank = (h, min) => ({ h, min, get: () => '' });
  const cols = [
    { key: 'lv_name', h: 'LV', get: (l) => l.name },
    { key: 'vg_name', h: 'VG', get: () => lv.vg },
    { key: 'lv_attr', h: 'Attr', min: 10, get: (l) => (l.mounted ? '-wi-ao----' : '-wi-a-----') },
    { key: 'lv_size', h: 'LSize', min: 7, right: true, get: (l) => sizeShort(l.ext) },
    { key: 'pool_lv', ...blank('Pool', 4) },
    { key: 'origin', ...blank('Origin', 6) },
    { key: 'data_percent', ...blank('Data%', 6) },
    { key: 'metadata_percent', ...blank('Meta%', 6) },
    { key: 'move_pv', ...blank('Move', 4) },
    { key: 'mirror_log', ...blank('Log', 3) },
    { key: 'copy_percent', ...blank('Cpy%Sync', 8) },
    { key: 'convert_lv', ...blank('Convert', 7) },
  ];
  return report(ctx, args, 'lvs', cols, lv.lvs);
}

export function vgs(ctx, args) {
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  const cols = [
    { key: 'vg_name', h: 'VG', get: (v) => v.vg },
    { key: 'pv_count', h: '#PV', right: true, get: () => 1 },
    { key: 'lv_count', h: '#LV', right: true, get: (v) => v.lvs.length },
    { key: 'snap_count', h: '#SN', right: true, get: () => 0 },
    { key: 'vg_attr', h: 'Attr', min: 6, get: () => 'wz--n-' },
    { key: 'vg_size', h: 'VSize', min: 7, right: true, get: (v) => sizeShort(v.total) },
    { key: 'vg_free', h: 'VFree', min: 7, right: true, get: (v) => sizeShort(freeExt(v)) },
  ];
  return report(ctx, args, 'vgs', cols, [lv]);
}

export function pvs(ctx, args) {
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  const cols = [
    { key: 'pv_name', h: 'PV', get: (v) => v.pv },
    { key: 'vg_name', h: 'VG', min: 9, get: (v) => v.vg },
    { key: 'pv_fmt', h: 'Fmt', min: 4, get: () => 'lvm2' },
    { key: 'pv_attr', h: 'Attr', min: 4, get: () => 'a--' },
    { key: 'pv_size', h: 'PSize', min: 7, right: true, get: (v) => sizeShort(v.total) },
    { key: 'pv_free', h: 'PFree', min: 7, right: true, get: (v) => sizeShort(freeExt(v)) },
  ];
  return report(ctx, args, 'pvs', cols, [lv]);
}

export function lvscan(ctx) {
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  ctx.out(lv.lvs.map((l) => `  ACTIVE            '/dev/${lv.vg}/${l.name}' [${sizeLong(l.ext)}] inherit\n`).join(''));
  return 0;
}

// 'ubuntu-vg/ubuntu-lv', '/dev/ubuntu-vg/ubuntu-lv', '/dev/mapper/ubuntu--vg-ubuntu--lv'
function parseLvPath(p) {
  let m = /^\/dev\/mapper\/(.+)$/.exec(p);
  if (m) {
    const mm = /^((?:[^-]|--)+)-((?:[^-]|--)+)$/.exec(m[1]);
    return mm ? { vg: mm[1].replace(/--/g, '-'), name: mm[2].replace(/--/g, '-') } : null;
  }
  m = /^(?:\/dev\/)?([^/]+)\/([^/]+)$/.exec(p);
  return m ? { vg: m[1], name: m[2] } : null;
}

function parseSize(txt, lv, kind) {
  const sign = /^[+-]/.test(txt) ? txt[0] : '';
  const body = sign ? txt.slice(1) : txt;
  if (kind === 'l') {
    const pm = /^(\d+)%(FREE|VG)$/i.exec(body);
    if (pm) return { sign, ext: Math.floor((Number(pm[1]) / 100) * (pm[2].toUpperCase() === 'FREE' ? freeExt(lv) : lv.total)) };
    if (/^\d+$/.test(body)) return { sign, ext: Number(body) };
    return null;
  }
  const m = /^(\d+(?:\.\d+)?)([kKmMgGtT]?)$/.exec(body);
  if (!m) return null;
  const mult = { '': 1, k: 1 / 1024, m: 1, g: 1024, t: 1024 * 1024 }[m[2].toLowerCase()];
  return { sign, ext: Math.ceil((Number(m[1]) * mult) / EXT_MIB) };
}

function flags(args, valued) {
  const o = { pos: [], opts: {} };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (valued.includes(a)) o.opts[a] = args[++i];
    else if (a.startsWith('-') && a.length > 1) o.opts[a] = true;
    else o.pos.push(a);
  }
  return o;
}

export function lvcreate(ctx, args) {
  const o = flags(args, ['-L', '-l', '-n', '--size', '--extents', '--name']);
  const sz = o.opts['-L'] ?? o.opts['--size'];
  const ex = o.opts['-l'] ?? o.opts['--extents'];
  const name = o.opts['-n'] ?? o.opts['--name'];
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  const vg = o.pos[0];
  if (!vg || (sz === undefined && ex === undefined)) {
    err(ctx, 'Please specify a logical volume size and a volume group.\nRun `lvcreate --help\' for more information.');
    return 3;
  }
  if (vg !== lv.vg) {
    err(ctx, `Volume group "${vg}" not found\nCannot process volume group ${vg}`);
    return 5;
  }
  const want = sz !== undefined ? parseSize(sz, lv, 'L') : parseSize(ex, lv, 'l');
  if (!want || want.sign || want.ext < 1) {
    err(ctx, `Invalid argument for ${sz !== undefined ? '-L' : '-l'}: ${sz ?? ex}\nError during parsing of command line.`);
    return 3;
  }
  const lvName = name ?? `lvol${lv.lvs.length}`;
  if (lv.lvs.some((l) => l.name === lvName)) {
    err(ctx, `Logical Volume "${lvName}" already exists in volume group "${lv.vg}"`);
    return 5;
  }
  if (want.ext > freeExt(lv)) {
    err(ctx, `Volume group "${lv.vg}" has insufficient free space (${freeExt(lv)} extents): ${want.ext} required.`);
    return 5;
  }
  lv.lvs.push({ name: lvName, ext: want.ext, mounted: null });
  ctx.out(`  Logical volume "${lvName}" created.\n`);
  return 0;
}

export async function lvremove(ctx, args) {
  const o = flags(args, []);
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  if (!o.pos.length) {
    err(ctx, 'Please enter a logical volume path.\nRun `lvremove --help\' for more information.');
    return 3;
  }
  let st = 0;
  for (const p of o.pos) {
    const r = parseLvPath(p);
    const target = r && r.vg === lv.vg ? lv.lvs.find((l) => l.name === r.name) : null;
    if (!target) {
      err(ctx, r && r.vg !== lv.vg ? `Volume group "${r.vg}" not found\nCannot process volume group ${r.vg}` : `Failed to find logical volume "${p}"`);
      st = 5;
      continue;
    }
    if (target.mounted) {
      err(ctx, `Logical volume ${lv.vg}/${target.name} contains a filesystem in use.`);
      st = 5;
      continue;
    }
    if (!o.opts['-f'] && !o.opts['-y'] && !o.opts['--force'] && !o.opts['--yes']) {
      const a = await ctx.ask(`Do you really want to remove active logical volume ${lv.vg}/${target.name}? [y/n]: `);
      if (!/^y/i.test(a.trim())) {
        err(ctx, `Logical volume ${lv.vg}/${target.name} not removed.`);
        st = 5;
        continue;
      }
    }
    lv.lvs = lv.lvs.filter((l) => l !== target);
    ctx.out(`  Logical volume "${target.name}" successfully removed.\n`);
  }
  return st;
}

export function lvextend(ctx, args) {
  const o = flags(args, ['-L', '-l', '--size', '--extents']);
  const sz = o.opts['-L'] ?? o.opts['--size'];
  const ex = o.opts['-l'] ?? o.opts['--extents'];
  const resize = Boolean(o.opts['-r'] || o.opts['--resizefs']);
  if (needRoot(ctx)) return 5;
  const lv = lvmState(ctx.state);
  if (!o.pos.length || (sz === undefined && ex === undefined)) {
    err(ctx, 'Please specify either size or extents but not both.\nRun `lvextend --help\' for more information.');
    return 3;
  }
  const r = parseLvPath(o.pos[0]);
  if (r && r.vg !== lv.vg) {
    err(ctx, `Volume group "${r.vg}" not found\nCannot process volume group ${r.vg}`);
    return 5;
  }
  const target = r ? lv.lvs.find((l) => l.name === r.name) : null;
  if (!target) {
    err(ctx, `Failed to find logical volume "${o.pos[0]}"`);
    return 5;
  }
  const want = sz !== undefined ? parseSize(sz, lv, 'L') : parseSize(ex, lv, 'l');
  if (!want) {
    err(ctx, `Invalid argument for ${sz !== undefined ? '-L' : '-l'}: ${sz ?? ex}\nError during parsing of command line.`);
    return 3;
  }
  const next = want.sign === '+' ? target.ext + want.ext : want.ext;
  const label = `${lv.vg}/${target.name}`;
  if (next < target.ext) {
    err(ctx, `New size (${next} extents) is less than existing size (${target.ext} extents). Use lvreduce to shrink.`);
    return 5;
  }
  if (next - target.ext > freeExt(lv)) {
    err(ctx, `Insufficient free space: ${next - target.ext} extents needed, but only ${freeExt(lv)} available`);
    return 5;
  }
  if (next === target.ext) {
    info(ctx, `Size of logical volume ${label} unchanged from ${sizeLong(target.ext)} (${target.ext} extents).\nLogical volume ${label} successfully resized.`);
  } else {
    info(ctx, `Size of logical volume ${label} changed from ${sizeLong(target.ext)} (${target.ext} extents) to ${sizeLong(next)} (${next} extents).\nLogical volume ${label} successfully resized.`);
    target.ext = next;
  }
  if (resize && target.mounted === '/') growRootFs(ctx, `/dev/${label}`);
  return 0;
}

function descBlocks(blocks) {
  return Math.ceil(Math.ceil(blocks / 32768) / 64);
}

function growRootFs(ctx, dev) {
  const { state } = ctx;
  const lv = lvmState(state);
  const root = lv.lvs.find((l) => l.mounted === '/');
  const oldBlocks = lv.fsExt * FS_BLOCKS_PER_EXT;
  const newBlocks = root.ext * FS_BLOCKS_PER_EXT;
  ctx.out(`resize2fs 1.47.0 (5-Feb-2023)\nFilesystem at ${dev} is mounted on /; on-line resizing required\nold_desc_blocks = ${descBlocks(oldBlocks)}, new_desc_blocks = ${descBlocks(newBlocks)}\nThe filesystem on ${dev} is now ${newBlocks} (4k) blocks long.\n\n`);
  state.os.disk.rootSize = Math.round((state.os.disk.rootSize * newBlocks) / oldBlocks);
  lv.fsExt = root.ext;
}

export function resize2fs(ctx, args) {
  const pos = args.filter((a) => !a.startsWith('-'));
  if (args.includes('-V')) {
    ctx.err('resize2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0\n');
    return 0;
  }
  const dev = pos[0];
  if (!dev) {
    ctx.err('Usage: resize2fs [-d debug_flags] [-f] [-F] [-M] [-P] [-p] device [-b|-s|new_size] [-S RAID-stride] [-z undo_file]\n\n');
    return 1;
  }
  const lv = lvmState(ctx.state);
  const r = parseLvPath(dev);
  const isRootLv = r && r.vg === lv.vg && lv.lvs.find((l) => l.name === r.name)?.mounted === '/';
  if (!isRoot(ctx)) {
    ctx.err(`resize2fs: Permission denied while trying to open ${dev}\nCouldn't find valid filesystem superblock.\n`);
    return 1;
  }
  if (!isRootLv) {
    ctx.err(`resize2fs 1.47.0 (5-Feb-2023)\nresize2fs: ${r ? '파일 시스템이 없는 장치입니다. 지원하지 않습니다' : 'No such file or directory while trying to open ' + dev}\n${r ? '' : "Couldn't find valid filesystem superblock.\n"}`);
    return 1;
  }
  if (lv.fsExt === lv.lvs.find((l) => l.mounted === '/').ext) {
    ctx.out(`resize2fs 1.47.0 (5-Feb-2023)\nThe filesystem is already ${lv.fsExt * FS_BLOCKS_PER_EXT} (4k) blocks long.  Nothing to do!\n\n`);
    return 0;
  }
  growRootFs(ctx, dev);
  return 0;
}

// ---- shutdown, reboot, poweroff ----
const POLKIT = {
  reboot: 'Failed to reboot system via logind: Interactive authentication required.\nFailed to start reboot.target: Interactive authentication required.\nSee system logs and \'systemctl status reboot.target\' for details.\n',
  poweroff: 'Failed to power off system via logind: Interactive authentication required.\nFailed to start poweroff.target: Interactive authentication required.\nSee system logs and \'systemctl status poweroff.target\' for details.\n',
  shutdown: 'Failed to set wall message, ignoring: Interactive authentication required.\nFailed to call ScheduleShutdown in logind, proceeding with immediate shutdown: Interactive authentication required.\nCall to PowerOff failed: Interactive authentication required.\n',
};

// 재부팅한 것처럼 부팅 시각, 프로세스, 서비스, 로그인 기록을 옮긴다.
export function applyReboot(ctx) {
  const { state, vfs } = ctx;
  const now = vfs.now().getTime();
  const delta = now - state.os.boot.getTime();
  state.os.boot = new Date(now);
  state.os.procs = state.os.procs.filter((p) => p.pid < 1300).map((p) => ({ ...p, start: typeof p.start === 'number' ? p.start + delta : p.start }));
  state.os.logins = state.os.logins.filter((l) => l.out === null).map((l) => ({ ...l, login: l.login + delta }));
  state.os.sudoAuth = false;
  state.os.shutdownAt = null;
  state.os.stack = [];
  for (const sv of Object.values(state.os.services)) {
    if (sv.masked) continue;
    if (sv.enabled && sv.active !== 'active') startUnit(ctx, sv);
    else if (!sv.enabled && sv.active === 'active') stopUnit(ctx, sv, { quiet: true });
    else if (typeof sv.since === 'number') sv.since += delta;
  }
  if (vfs.stat('/var/run/reboot-required', '/', false)) vfs.remove('/var/run/reboot-required', '/');
  logEvent(ctx, { ident: 'systemd', pid: 1, msg: 'Started Journal Service.' });
}

function parseWhen(txt, ctx) {
  const now = ctx.vfs.now().getTime();
  if (!txt || txt === '+') return now + 60000;
  if (txt === 'now') return now;
  let m = /^\+(\d+)$/.exec(txt);
  if (m) return now + Number(m[1]) * 60000;
  m = /^(\d{1,2}):(\d{2})$/.exec(txt);
  if (m && Number(m[1]) < 24 && Number(m[2]) < 60) {
    const d = new Date(now);
    d.setUTCHours(Number(m[1]), Number(m[2]), 0, 0);
    if (d.getTime() <= now) d.setUTCDate(d.getUTCDate() + 1);
    return d.getTime();
  }
  return null;
}

function finish(ctx, kind) {
  if (kind === 'reboot') applyReboot(ctx);
  ctx.err(`Connection to ${ctx.state.hostname} closed by remote host.\nConnection to ${ctx.state.hostname} closed.\n`);
  return 0;
}

export function shutdown(ctx, args) {
  if (!isRoot(ctx)) {
    ctx.err(POLKIT.shutdown);
    return 1;
  }
  const { state } = ctx;
  if (args.includes('-c')) {
    state.os.shutdownAt = null;
    return 0;
  }
  const kind = args.includes('-r') ? 'reboot' : 'poweroff';
  const pos = args.filter((a) => !a.startsWith('-'));
  const at = parseWhen(pos[0], ctx);
  if (at === null) {
    ctx.err(`Failed to parse time specification: ${pos[0]}\n`);
    return 1;
  }
  if (at <= ctx.vfs.now().getTime()) return finish(ctx, kind);
  state.os.shutdownAt = { at, kind };
  ctx.err(`Shutdown scheduled for ${longStamp(new Date(at), state.tz)}, use 'shutdown -c' to cancel.\n`);
  return 0;
}

export const reboot = (ctx) => {
  if (!isRoot(ctx)) {
    ctx.err(POLKIT.reboot);
    return 1;
  }
  return finish(ctx, 'reboot');
};

export const poweroff = (ctx) => {
  if (!isRoot(ctx)) {
    ctx.err(POLKIT.poweroff);
    return 1;
  }
  return finish(ctx, 'poweroff');
};
