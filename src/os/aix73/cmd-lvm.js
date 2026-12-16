// LVM, JFS2, 마운트
import { FsError } from '../../vfs.js';
import { getopt, badFlag, usage, pad, lpad, lbl, sizeToMB, shortDate, clock } from './lib.js';
import { dist, freeDist } from './cmd-sys.js';
import { vgOf, lvOf, pvOf, pvTotal, pvUsed, vgStats, allocate, lvMB, nextName, syncFiles } from './state.js';

const NOT_ALLOC = '0516-404 allocp: This system cannot fulfill the allocation request.\n\tThere are not enough free partitions or not enough physical volumes\n\tto keep strictness and satisfy allocation requests.  The command\n\tshould be retried with different allocation characteristics.\n';
const REGIONS = ['outer edge', 'outer middle', 'center', 'inner middle', 'inner edge'];
const lvPPs = (l) => Object.values(l.alloc).reduce((a, b) => a + b, 0);

function noVg(ctx, cmd, name) {
  ctx.err(`0516-306 ${cmd}: Unable to find volume group ${name} in the Device Configuration Database.\n`);
  return 1;
}

function lvIsOpen(st, l) {
  if (l.type === 'paging') return true;
  if (l.type === 'jfs2log') return st.os.fss.some((f) => f.log === `/dev/${l.name}` && st.os.mounted.includes(f.mount));
  if (l.type === 'jfs2') return st.os.mounted.includes(l.mount);
  return false;
}

// PV 안에서 LV를 앞에서부터 이어 붙인 배치. 같은 배치를 lspv -p, -l, free distribution이 공유한다.
function layout(st, pv) {
  const out = [];
  let pos = 1;
  for (const l of st.os.lvs) {
    const n = l.alloc[pv.name];
    if (n) {
      out.push({ lv: l, start: pos, end: pos + n - 1 });
      pos += n;
    }
  }
  const total = pvTotal(st, pv);
  if (pos <= total) out.push({ lv: null, start: pos, end: total });
  return out;
}

function splitRegions(start, end, total) {
  const per = Math.ceil(total / 5);
  const parts = [];
  let s = start;
  while (s <= end) {
    const r = Math.floor((s - 1) / per);
    const e = Math.min(end, (r + 1) * per);
    parts.push({ start: s, end: e, region: r });
    s = e + 1;
  }
  return parts;
}

export function lsvg(ctx, args) {
  const p = getopt(args, 'olpMLi');
  if (p.bad) return badFlag(ctx, 'lsvg', p, 'lsvg [-L] [-o] | [-i] [-M|-l|-p] VolumeGroup ...');
  const st = ctx.state;
  if (!p.rest.length) {
    ctx.out(st.os.vgs.map((v) => v.name + '\n').join(''));
    return 0;
  }
  let status = 0;
  for (const name of p.rest) {
    const vg = vgOf(st, name);
    if (!vg) {
      status = noVg(ctx, 'lsvg', name);
      continue;
    }
    const s = vgStats(st, vg);
    const lvs = st.os.lvs.filter((l) => l.vg === vg.name);
    if (p.flags.has('l')) {
      ctx.out(`${vg.name}:\nLV NAME             TYPE       LPs     PPs     PVs  LV STATE      MOUNT POINT\n`);
      for (const l of lvs) ctx.out(`${pad(l.name, 20)}${pad(l.type, 11)}${pad(l.lps, 8)}${pad(lvPPs(l), 8)}${pad(Object.keys(l.alloc).length, 5)}${pad(lvIsOpen(st, l) ? 'open/syncd' : 'closed/syncd', 14)}${l.mount}\n`);
    } else if (p.flags.has('p')) {
      ctx.out(`${vg.name}:\nPV_NAME           PV STATE          TOTAL PPs   FREE PPs    FREE DISTRIBUTION\n`);
      for (const pv of s.pvs) {
        const tot = pvTotal(st, pv);
        ctx.out(`${pad(pv.name, 18)}${pad('active', 18)}${pad(tot, 12)}${pad(tot - pvUsed(st, pv), 12)}${freeDist(tot, tot - pvUsed(st, pv))}\n`);
      }
    } else {
      const mb = (n) => `${n} (${n * vg.pp} megabytes)`;
      const open = lvs.filter((l) => lvIsOpen(st, l)).length;
      const L = (label, value) => lbl(label, value, 45);
      const R = (label, value) => pad(label + ':', 16) + value;
      const rows = [
        [L('VOLUME GROUP', vg.name), R('VG IDENTIFIER', vg.vgid)],
        [L('VG STATE', 'active'), R('PP SIZE', `${vg.pp} megabyte(s)`)],
        [L('VG PERMISSION', 'read/write'), R('TOTAL PPs', mb(s.total))],
        [L('MAX LVs', vg.maxlvs), R('FREE PPs', mb(s.free))],
        [L('LVs', lvs.length), R('USED PPs', mb(s.used))],
        [L('OPEN LVs', open), R('QUORUM', '2 (Enabled)')],
        [L('TOTAL PVs', s.pvs.length), R('VG DESCRIPTORS', Math.min(2 * s.pvs.length, 3))],
        [L('STALE PVs', 0), R('STALE PPs', 0)],
        [L('ACTIVE PVs', s.pvs.length), R('AUTO ON', 'yes')],
        [L('MAX PPs per VG', 32512), R('MAX PVs', 1024)],
        [L('LTG size (Max transfer)', '256 kilobyte(s)'), R('AUTO SYNC', 'no')],
        [L('HOT SPARE', 'no'), R('BB POLICY', 'relocatable')],
        [L('PV RESTRICTION', 'none'), R('INFINITE RETRY', 'no')],
        [L('DISK BLOCK SIZE', 512), R('CRITICAL VG', 'no')],
        [L('FS SYNC OPTION', 'no'), R('CRITICAL PVs', 'no')],
      ];
      ctx.out(rows.map((r) => r.join('')).join('\n') + '\n');
    }
  }
  return status;
}

export function lspv(ctx, args) {
  const p = getopt(args, 'lpMu');
  if (p.bad) return badFlag(ctx, 'lspv', p, 'lspv [-l | -p | -M] PhysicalVolume');
  const st = ctx.state;
  if (!p.rest.length) {
    for (const pv of st.os.pvs) ctx.out(`${pad(pv.name, 16)}${pad(pv.pvid, 36)}${pad(pv.vg ?? 'None', 16)}${pv.vg ? 'active' : ''}\n`.replace(/ +\n$/, '\n'));
    return 0;
  }
  const pv = pvOf(st, p.rest[0]);
  if (!pv) {
    ctx.err(`lspv: Physical volume ${p.rest[0]} was not found in the Device Configuration Database.\n`);
    return 1;
  }
  const tot = pvTotal(st, pv);
  if (p.flags.has('l')) {
    if (!pv.vg) {
      ctx.err(`0516-010 lspv: Volume group must be varied on; use varyonvg command.\n`);
      return 1;
    }
    ctx.out(`${pv.name}:\nLV NAME               LPs     PPs     DISTRIBUTION          MOUNT POINT\n`);
    for (const e of layout(st, pv).filter((x) => x.lv)) {
      const d = [0, 0, 0, 0, 0];
      for (const part of splitRegions(e.start, e.end, tot)) d[part.region] += part.end - part.start + 1;
      ctx.out(`${pad(e.lv.name, 22)}${pad(e.lv.lps, 8)}${pad(e.end - e.start + 1, 8)}${pad(d.map((n) => String(n).padStart(2, '0')).join('..'), 22)}${e.lv.mount}\n`);
    }
    return 0;
  }
  if (p.flags.has('p')) {
    if (!pv.vg) {
      ctx.err(`0516-010 lspv: Volume group must be varied on; use varyonvg command.\n`);
      return 1;
    }
    ctx.out(`${pv.name}:\nPP RANGE  STATE   REGION        LV NAME             TYPE       MOUNT POINT\n`);
    for (const e of layout(st, pv)) {
      for (const part of splitRegions(e.start, e.end, tot)) {
        ctx.out(`${lpad(`${part.start}-${part.end}`, 7)}   ${pad(e.lv ? 'used' : 'free', 8)}${pad(REGIONS[part.region], 14)}${pad(e.lv?.name ?? '', 20)}${pad(e.lv?.type ?? '', 11)}${e.lv?.mount ?? ''}\n`);
      }
    }
    return 0;
  }
  const vg = pv.vg ? vgOf(st, pv.vg) : null;
  if (!vg) {
    ctx.out(`PHYSICAL VOLUME:    ${pv.name}\nPV IDENTIFIER:      ${pv.pvid === 'none' ? 'none' : pv.pvid + '0000000000000000'}\nVOLUME GROUP:       None\nPV STATE:           missing\n`);
    return 0;
  }
  const used = pvUsed(st, pv);
  const free = tot - used;
  const mb = (n) => `${n} (${n * vg.pp} megabytes)`;
  const L = (label, value) => lbl(label, value, 45);
  const rows = [
    L('PHYSICAL VOLUME', pv.name) + `VOLUME GROUP:     ${vg.name}`,
    L('PV IDENTIFIER', pv.pvid + '0000000000000000') + `VG IDENTIFIER   ${vg.vgid}`,
    L('PV STATE', 'active'),
    L('STALE PARTITIONS', 0) + 'ALLOCATABLE:      yes',
    L('PP SIZE', `${vg.pp} megabyte(s)`) + `LOGICAL VOLUMES:  ${st.os.lvs.filter((l) => l.vg === vg.name).length}`,
    L('TOTAL PPs', mb(tot)) + 'VG DESCRIPTORS:   2',
    L('FREE PPs', mb(free)) + 'HOT SPARE:        no',
    L('USED PPs', mb(used)) + 'MAX REQUEST:      256 kilobytes',
    `FREE DISTRIBUTION:  ${dist(tot, free).free}`,
    `USED DISTRIBUTION:  ${dist(tot, free).used}`,
    'MIRROR POOL:        None',
  ];
  ctx.out(rows.join('\n') + '\n');
  return 0;
}

export function lslv(ctx, args) {
  const p = getopt(args, 'lm');
  if (p.bad) return badFlag(ctx, 'lslv', p, 'lslv [-l | -m] LogicalVolume');
  if (!p.rest.length) return usage(ctx, 'lslv [-l | -m] LogicalVolume');
  const st = ctx.state;
  const l = lvOf(st, p.rest[0]);
  if (!l) {
    ctx.err(`0516-306 lslv: Unable to find ${p.rest[0]} in the Device Configuration Database.\n`);
    return 1;
  }
  const vg = vgOf(st, l.vg);
  if (p.flags.has('l')) {
    ctx.out(`${l.name}:${l.mount === 'N/A' ? 'N/A' : l.mount}\nPV                COPIES        IN BAND       DISTRIBUTION\n`);
    for (const [pvName, n] of Object.entries(l.alloc)) {
      const pv = pvOf(st, pvName);
      const d = [0, 0, 0, 0, 0];
      const e = layout(st, pv).find((x) => x.lv === l);
      for (const part of splitRegions(e.start, e.end, pvTotal(st, pv))) d[part.region] += part.end - part.start + 1;
      ctx.out(`${pad(pvName, 18)}${pad(`${String(n).padStart(3, '0')}:000:000`, 14)}${pad('100%', 14)}${d.map((x) => String(x).padStart(3, '0')).join(':')}\n`);
    }
    return 0;
  }
  if (p.flags.has('m')) {
    ctx.out(`${l.name}:${l.mount === 'N/A' ? 'N/A' : l.mount}\nLP    PP1  PV1               PP2  PV2               PP3  PV3\n`);
    let lp = 1;
    for (const [pvName, n] of Object.entries(l.alloc)) {
      const e = layout(st, pvOf(st, pvName)).find((x) => x.lv === l);
      for (let i = 0; i < n; i++) ctx.out(`${String(lp++).padStart(4, '0')}  ${String(e.start + i).padStart(4, '0')} ${pad(pvName, 18)}\n`);
    }
    return 0;
  }
  const L = (label, value) => lbl(label, value, 43);
  const R = (label, value) => pad(label + ':', 16) + value;
  const open = lvIsOpen(st, l);
  const rows = [
    [L('LOGICAL VOLUME', l.name), R('VOLUME GROUP', l.vg)],
    [L('LV IDENTIFIER', `${vg.vgid.slice(0, 16)}.${st.os.lvs.indexOf(l) + 1}`), R('PERMISSION', 'read/write')],
    [L('VG STATE', 'active/complete'), R('LV STATE', open ? 'opened/syncd' : 'closed/syncd')],
    [L('TYPE', l.type), R('WRITE VERIFY', 'off')],
    [L('MAX LPs', 512), R('PP SIZE', `${vg.pp} megabyte(s)`)],
    [L('COPIES', 1), R('SCHED POLICY', 'parallel')],
    [L('LPs', l.lps), R('PPs', lvPPs(l))],
    [L('STALE PPs', 0), R('BB POLICY', 'relocatable')],
    [L('INTER-POLICY', 'minimum'), R('RELOCATABLE', 'yes')],
    [L('INTRA-POLICY', 'middle'), R('UPPER BOUND', 32)],
    [L('MOUNT POINT', l.mount), R('LABEL', l.mount)],
    [L('DEVICE UID', 0), R('DEVICE GID', 0)],
    [L('DEVICE PERMISSIONS', 432), ''],
    [L('SERIALIZE IO', 'no'), ''],
    [L('INFINITE RETRY', 'no'), R('PREFERRED READ', 0)],
  ];
  ctx.out(rows.map((r) => r.join('').replace(/\s+$/, '')).join('\n') + '\n');
  return 0;
}

export function lsfs(ctx, args) {
  const p = getopt(args, 'qlca', 'v');
  if (p.bad) return badFlag(ctx, 'lsfs', p, 'lsfs [-q] [-c | -l] [-a | -v VfsType | -u MountGroup | FileSystem ...]');
  const st = ctx.state;
  let list = st.os.fss;
  if (p.rest.length) {
    list = [];
    for (const m of p.rest) {
      const f = st.os.fss.find((x) => x.mount === m || `/dev/${x.lv}` === m);
      if (!f) {
        ctx.err(`lsfs: ${m} is not a known file system.\n`);
        return 1;
      }
      list.push(f);
    }
  }
  if (p.vals.v && p.vals.v !== 'jfs2') list = [];
  ctx.out('Name            Nodename   Mount Pt               VFS   Size    Options    Auto Accounting\n');
  for (const f of list) {
    const lv = lvOf(st, f.lv);
    ctx.out(`${pad('/dev/' + f.lv, 16)}${pad('--', 11)}${pad(f.mount, 23)}${pad('jfs2', 6)}${pad(lvMB(st, lv) * 2048, Math.max(8, String(lvMB(st, lv) * 2048).length + 1))}${pad('--', 11)}${pad(f.auto ? 'yes' : 'no', 5)}no\n`);
  }
  return 0;
}

// ---- 변경 명령 ----

function parseSize(vg, text) {
  const m = /^([+]?)(\d+(?:\.\d+)?)([KMGT]?)$/i.exec(text);
  if (!m) return null;
  const mb = m[3] ? sizeToMB(m[2] + m[3]) : (Number(m[2]) * 512) / 1048576;
  return { rel: m[1] === '+', mb, lps: Math.ceil(mb / vg.pp) };
}

function makeLv(st, vg, name, type, lps, mount = 'N/A') {
  const alloc = allocate(st, vg, lps);
  if (!alloc) return null;
  const lv = { name, vg: vg.name, type, lps, alloc, mount, usedMB: 0 };
  st.os.lvs.push(lv);
  return lv;
}

export function mklv(ctx, args) {
  const p = getopt(args, 'Bk', 'ytcxueswbLaRrvqmTUZp');
  if (p.bad) return badFlag(ctx, 'mklv', p, 'mklv [-t Type] [-y NewLogicalVolume] [-c Copies] VolumeGroup NumberOfLPs [PhysicalVolume ...]');
  if (p.rest.length < 2) return usage(ctx, 'mklv [-t Type] [-y NewLogicalVolume] [-c Copies] VolumeGroup NumberOfLPs [PhysicalVolume ...]');
  const st = ctx.state;
  const vg = vgOf(st, p.rest[0]);
  if (!vg) return noVg(ctx, 'mklv', p.rest[0]);
  if (p.vals.c && Number(p.vals.c) > 1) {
    ctx.err('mklv: -c 2 이상(미러 복사본)은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  const sz = parseSize(vg, /^\d+$/.test(p.rest[1]) ? p.rest[1] + 'LP' : p.rest[1]);
  const lps = /^\d+$/.test(p.rest[1]) ? Number(p.rest[1]) : sz?.lps;
  if (!lps) {
    ctx.err(`mklv: Invalid number of logical partitions: ${p.rest[1]}\n`);
    return 1;
  }
  const name = p.vals.y ?? nextName(st, 'lv');
  if (lvOf(st, name)) {
    ctx.err(`mklv: Logical volume name ${name} already exists.\n`);
    return 1;
  }
  if (!makeLv(st, vg, name, p.vals.t ?? 'jfs2', lps)) {
    ctx.err(NOT_ALLOC + '0516-822 mklv: Unable to create logical volume.\n');
    return 1;
  }
  ctx.out(name + '\n');
  return 0;
}

export async function rmlv(ctx, args) {
  const p = getopt(args, 'f', 'p');
  if (p.bad) return badFlag(ctx, 'rmlv', p, 'rmlv [-f] [-p PhysicalVolume] LogicalVolume ...');
  if (!p.rest.length) return usage(ctx, 'rmlv [-f] [-p PhysicalVolume] LogicalVolume ...');
  const st = ctx.state;
  let status = 0;
  for (const name of p.rest) {
    const l = lvOf(st, name);
    if (!l) {
      ctx.err(`0516-306 rmlv: Unable to find ${name} in the Device Configuration Database.\n`);
      status = 1;
      continue;
    }
    if (lvIsOpen(st, l)) {
      ctx.err(`rmlv: Logical volume ${name} is open or in use.\n`);
      status = 1;
      continue;
    }
    if (st.os.fss.some((f) => f.lv === name)) {
      ctx.err(`rmlv: Logical volume ${name} contains a file system. Use rmfs to remove it.\n`);
      status = 1;
      continue;
    }
    if (!p.flags.has('f')) {
      const a = await ctx.ask(`Warning, all data contained on logical volume ${name} will be destroyed.\nrmlv: Do you wish to continue? y(es) n(o)? `);
      if (!/^y/i.test(a)) continue;
    }
    st.os.lvs.splice(st.os.lvs.indexOf(l), 1);
    ctx.out(`rmlv: Logical volume ${name} is removed.\n`);
  }
  return status;
}

export function extendlv(ctx, args) {
  const p = getopt(args, '', 'ytcxueswbL');
  if (p.bad) return badFlag(ctx, 'extendlv', p, 'extendlv LogicalVolume NumberOfLPs [PhysicalVolume ...]');
  if (p.rest.length < 2) return usage(ctx, 'extendlv LogicalVolume NumberOfLPs [PhysicalVolume ...]');
  const st = ctx.state;
  const l = lvOf(st, p.rest[0]);
  if (!l) {
    ctx.err(`0516-306 extendlv: Unable to find ${p.rest[0]} in the Device Configuration Database.\n`);
    return 1;
  }
  const n = Number(p.rest[1]);
  if (!Number.isInteger(n) || n < 1) return usage(ctx, 'extendlv LogicalVolume NumberOfLPs [PhysicalVolume ...]');
  const add = allocate(st, vgOf(st, l.vg), n);
  if (!add) {
    ctx.err(NOT_ALLOC + 'extendlv: Unable to extend logical volume.\n');
    return 1;
  }
  for (const [k, v] of Object.entries(add)) l.alloc[k] = (l.alloc[k] ?? 0) + v;
  l.lps += n;
  return 0;
}

let pvidSeq = 0;
function newPvid(pv) {
  if (pv.pvid === 'none') pv.pvid = `00f9c4a2${(0xa1b2c3d4 + 0x10203 * ++pvidSeq).toString(16).padStart(8, '0')}`;
}

function checkDisks(ctx, cmd, names, force) {
  const st = ctx.state;
  for (const n of names) {
    const pv = pvOf(st, n);
    if (!pv) {
      ctx.err(`${cmd}: Unable to find physical volume ${n} in the Device Configuration Database.\n`);
      return false;
    }
    if (pv.vg && !force) {
      ctx.err(`0516-1398 ${cmd}: The physical volume ${n}, appears to belong to another volume group. Use the force option to add this physical volume to a volume group.\n`);
      return false;
    }
  }
  return true;
}

export function mkvg(ctx, args) {
  const p = getopt(args, 'fBSt', 'ysVnPiq');
  if (p.bad) return badFlag(ctx, 'mkvg', p, 'mkvg [-f] [-s PPsize] [-y VGname] PhysicalVolume ...');
  if (!p.rest.length) return usage(ctx, 'mkvg [-f] [-s PPsize] [-y VGname] PhysicalVolume ...');
  const st = ctx.state;
  const pp = p.vals.s ? Number(p.vals.s) : 128;
  if (!Number.isInteger(pp) || pp < 1 || (pp & (pp - 1)) !== 0 || pp > 131072) {
    ctx.err(`mkvg: Invalid physical partition size ${p.vals.s}.\n`);
    return 1;
  }
  let name = p.vals.y;
  if (!name) {
    let i = 0;
    while (vgOf(st, `vg${String(i).padStart(2, '0')}`)) i++;
    name = `vg${String(i).padStart(2, '0')}`;
  }
  if (vgOf(st, name)) {
    ctx.err(`mkvg: The volume group name ${name} already exists.\n`);
    return 1;
  }
  if (!checkDisks(ctx, 'mkvg', p.rest, p.flags.has('f'))) {
    ctx.err('0516-862 mkvg: Unable to create volume group.\n');
    return 1;
  }
  for (const n of p.rest) {
    const pv = pvOf(st, n);
    if (pv.pvid === 'none') ctx.out('0516-1254 mkvg: Changing the PVID in the ODM.\n');
    newPvid(pv);
    pv.vg = name;
  }
  const seq = st.os.vgs.length + 1;
  st.os.vgs.push({ name, vgid: `00f9c4a200004c000000019${seq}${pvidSeq.toString(16).padStart(8, '0')}`.slice(0, 32).padEnd(32, '0'), pp, pvs: [...p.rest], maxlvs: 256 });
  ctx.out(name + '\n');
  return 0;
}

export function extendvg(ctx, args) {
  const p = getopt(args, 'fBt', 'P');
  if (p.bad) return badFlag(ctx, 'extendvg', p, 'extendvg [-f] VolumeGroup PhysicalVolume ...');
  if (p.rest.length < 2) return usage(ctx, 'extendvg [-f] VolumeGroup PhysicalVolume ...');
  const st = ctx.state;
  const vg = vgOf(st, p.rest[0]);
  if (!vg) return noVg(ctx, 'extendvg', p.rest[0]);
  const disks = p.rest.slice(1);
  if (!checkDisks(ctx, 'extendvg', disks, p.flags.has('f'))) {
    ctx.err('0516-792 extendvg: Unable to extend volume group.\n');
    return 1;
  }
  for (const n of disks) {
    const pv = pvOf(st, n);
    if (pv.pvid === 'none') ctx.out('0516-1254 extendvg: Changing the PVID in the ODM.\n');
    newPvid(pv);
    pv.vg = vg.name;
    vg.pvs.push(n);
  }
  return 0;
}

export function reducevg(ctx, args) {
  const p = getopt(args, 'df');
  if (p.bad) return badFlag(ctx, 'reducevg', p, 'reducevg [-d] [-f] VolumeGroup PhysicalVolume ...');
  if (p.rest.length < 2) return usage(ctx, 'reducevg [-d] [-f] VolumeGroup PhysicalVolume ...');
  const st = ctx.state;
  const vg = vgOf(st, p.rest[0]);
  if (!vg) return noVg(ctx, 'reducevg', p.rest[0]);
  for (const n of p.rest.slice(1)) {
    const pv = pvOf(st, n);
    if (!pv || pv.vg !== vg.name) {
      ctx.err(`0516-304 reducevg: Unable to find device id ${n} in the Device Configuration Database.\n`);
      return 1;
    }
    if (pvUsed(st, pv) && !p.flags.has('d')) {
      ctx.err('0516-016 ldeletepv: Cannot delete physical volume with allocated partitions.\n\tUse either migratepv to move the partitions or\n\treducevg with the -d option to delete the partitions.\n0516-884 reducevg: Unable to remove physical volume ' + n + '.\n');
      return 1;
    }
    for (const l of [...st.os.lvs]) {
      if (l.vg === vg.name && l.alloc[n]) {
        const f = st.os.fss.find((x) => x.lv === l.name);
        if (f) st.os.fss.splice(st.os.fss.indexOf(f), 1);
        st.os.mounted = st.os.mounted.filter((m) => m !== l.mount);
        st.os.lvs.splice(st.os.lvs.indexOf(l), 1);
      }
    }
    vg.pvs.splice(vg.pvs.indexOf(n), 1);
    pv.vg = null;
  }
  if (!vg.pvs.length) st.os.vgs.splice(st.os.vgs.indexOf(vg), 1);
  syncFiles(st, ctx.vfs);
  return 0;
}

function attrList(args) {
  const out = {};
  for (let i = 0; i < args.length; i++) {
    const v = args[i] === '-a' ? args[++i] : /^-a./.test(args[i]) ? args[i].slice(2) : null;
    if (v) {
      const [k, ...r] = v.split('=');
      out[k] = r.join('=');
    }
  }
  return out;
}

export function crfs(ctx, args) {
  const p = getopt(args, 'B', 'vgmaApdnuPtlxkTw');
  if (p.bad) return badFlag(ctx, 'crfs', p, 'crfs -v VfsType {-g VolumeGroup | -d Device} -m MountPoint [-a Attribute=Value] [-A {yes|no}] [-p {ro|rw}]');
  const st = ctx.state;
  const a = attrList(args);
  if (p.vals.v !== 'jfs2') {
    ctx.err(p.vals.v ? `crfs: -v ${p.vals.v} 는 시뮬레이터가 지원하지 않습니다. jfs2만 지원합니다\n` : 'Usage: crfs -v VfsType {-g VolumeGroup | -d Device} -m MountPoint [-a Attribute=Value]\n');
    return 2;
  }
  const mount = p.vals.m;
  if (!mount || !mount.startsWith('/')) {
    ctx.err('crfs: A mount point starting with / is required (-m).\n');
    return 1;
  }
  if (st.os.fss.some((f) => f.mount === mount)) {
    ctx.err(`crfs: ${mount} already exists as a file system mount point.\n`);
    return 1;
  }
  let lv;
  let vg;
  if (p.vals.d) {
    lv = lvOf(st, p.vals.d.replace('/dev/', ''));
    if (!lv) {
      ctx.err(`0516-306 crfs: Unable to find ${p.vals.d} in the Device Configuration Database.\n`);
      return 1;
    }
    vg = vgOf(st, lv.vg);
  } else {
    vg = vgOf(st, p.vals.g ?? '');
    if (!vg) return noVg(ctx, 'crfs', p.vals.g ?? '');
    if (!a.size) {
      ctx.err('crfs: The size attribute is required (-a size=...).\n');
      return 1;
    }
    const sz = parseSize(vg, a.size);
    if (!sz) {
      ctx.err(`crfs: Invalid size ${a.size}.\n`);
      return 1;
    }
    let log = a.logname === 'INLINE' ? 'INLINE' : null;
    if (!log) {
      let ll = st.os.lvs.find((l) => l.vg === vg.name && l.type === 'jfs2log');
      if (!ll) {
        ll = makeLv(st, vg, nextName(st, 'loglv'), 'jfs2log', 1);
        if (!ll) {
          ctx.err(NOT_ALLOC + '0516-822 mklv: Unable to create logical volume.\n');
          return 1;
        }
      }
      log = `/dev/${ll.name}`;
    }
    lv = makeLv(st, vg, nextName(st, 'fslv'), 'jfs2', sz.lps, mount);
    if (!lv) {
      ctx.err(NOT_ALLOC + '0516-822 mklv: Unable to create logical volume.\n');
      return 1;
    }
    lv.usedMB = 1;
    st.os.fss.push({ lv: lv.name, mount, log, auto: p.vals.A !== 'no' });
  }
  if (p.vals.d) {
    lv.mount = mount;
    st.os.fss.push({ lv: lv.name, mount, log: '/dev/hd8', auto: p.vals.A !== 'no' });
  }
  ctx.vfs.mkdirp(mount, '/');
  const size512 = lvMB(st, lv) * 2048;
  ctx.out(`File system created successfully.\n${size512 / 2 - 300} kilobytes total disk space.\nNew File System size is ${size512}\n`);
  syncFiles(st, ctx.vfs);
  return 0;
}

export function chfs(ctx, args) {
  const p = getopt(args, '', 'aAmpt');
  if (p.bad) return badFlag(ctx, 'chfs', p, 'chfs [-m NewMountPoint] [-A {yes|no}] [-a Attribute=Value] FileSystem');
  if (p.rest.length !== 1) return usage(ctx, 'chfs [-m NewMountPoint] [-A {yes|no}] [-a Attribute=Value] FileSystem');
  const st = ctx.state;
  const f = st.os.fss.find((x) => x.mount === p.rest[0] || `/dev/${x.lv}` === p.rest[0]);
  if (!f) {
    ctx.err(`chfs: ${p.rest[0]} is not a known file system.\n`);
    return 1;
  }
  const lv = lvOf(st, f.lv);
  const vg = vgOf(st, lv.vg);
  const a = attrList(args);
  if (p.vals.A) f.auto = p.vals.A === 'yes';
  if (a.size) {
    const sz = parseSize(vg, a.size);
    if (!sz) {
      ctx.err(`chfs: Invalid size ${a.size}.\n`);
      return 1;
    }
    const target = sz.rel ? lv.lps + sz.lps : sz.lps;
    if (target > lv.lps) {
      const add = allocate(st, vg, target - lv.lps);
      if (!add) {
        ctx.err(NOT_ALLOC + `chfs: Unable to extend ${f.mount}.\n`);
        return 1;
      }
      for (const [k, v] of Object.entries(add)) lv.alloc[k] = (lv.alloc[k] ?? 0) + v;
    } else if (target < lv.lps) {
      if (target * vg.pp < lv.usedMB) {
        ctx.err('chfs: 새 크기가 사용 중인 용량보다 작습니다.\n');
        return 1;
      }
      let drop = lv.lps - target;
      for (const k of Object.keys(lv.alloc).reverse()) {
        const d = Math.min(drop, lv.alloc[k]);
        lv.alloc[k] -= d;
        drop -= d;
        if (!lv.alloc[k]) delete lv.alloc[k];
      }
    }
    lv.lps = target;
    ctx.out(`Filesystem size changed to ${lvMB(st, lv) * 2048}\n`);
  }
  if (p.vals.m && p.vals.m !== f.mount) {
    if (st.os.mounted.includes(f.mount)) {
      ctx.err('chfs: 마운트된 파일시스템의 마운트 위치는 바꿀 수 없습니다. 먼저 umount 하세요.\n');
      return 1;
    }
    f.mount = p.vals.m;
    lv.mount = p.vals.m;
    ctx.vfs.mkdirp(p.vals.m, '/');
  }
  syncFiles(st, ctx.vfs);
  return 0;
}

export function rmfs(ctx, args) {
  const p = getopt(args, 'rip');
  if (p.bad) return badFlag(ctx, 'rmfs', p, 'rmfs [-r] [-i] FileSystem');
  if (p.rest.length !== 1) return usage(ctx, 'rmfs [-r] [-i] FileSystem');
  const st = ctx.state;
  const f = st.os.fss.find((x) => x.mount === p.rest[0] || `/dev/${x.lv}` === p.rest[0]);
  if (!f) {
    ctx.err(`rmfs: ${p.rest[0]} is not a known file system.\n`);
    return 1;
  }
  if (st.os.mounted.includes(f.mount)) {
    ctx.err(`rmfs: ${f.mount} is mounted. Unmount it first.\n`);
    return 1;
  }
  const lv = lvOf(st, f.lv);
  st.os.fss.splice(st.os.fss.indexOf(f), 1);
  st.os.lvs.splice(st.os.lvs.indexOf(lv), 1);
  if (p.flags.has('r')) {
    try {
      ctx.vfs.remove(f.mount, '/');
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`rmfs: ${f.mount} 마운트 디렉터리를 지우지 못했습니다(${e.message}).\n`);
    }
  }
  ctx.out(`rmlv: Logical volume ${f.lv} is removed.\n`);
  syncFiles(st, ctx.vfs);
  return 0;
}

export function mount(ctx, args) {
  const st = ctx.state;
  const o = st.os;
  if (!args.length) {
    const t = o.mountedAt ?? {};
    const when = (m) => {
      const d = t[m] ?? o.boot;
      return `${shortDate(d, st.tz)} ${clock(d, st.tz).slice(0, 5)}`;
    };
    ctx.out('  node       mounted        mounted over    vfs       date        options      \n-------- ---------------  ---------------  ------ ------------ ---------------\n');
    for (const f of o.fss.filter((x) => o.mounted.includes(x.mount))) {
      ctx.out(`${' '.repeat(9)}${pad('/dev/' + f.lv, 17)}${pad(f.mount, Math.max(17, f.mount.length + 1))}${pad('jfs2', 7)}${when(f.mount)} ${pad(`rw,log=${f.log}`, 15)}\n`);
    }
    ctx.out(`${' '.repeat(9)}${pad('/proc', 17)}${pad('/proc', 17)}${pad('procfs', 7)}${when('/proc')} rw             \n`);
    return 0;
  }
  const arg = args.filter((a) => !a.startsWith('-'));
  const target = arg[arg.length - 1];
  const f = o.fss.find((x) => x.mount === target || `/dev/${x.lv}` === arg[0]);
  if (!f) {
    ctx.err(`mount: 0506-324 Cannot mount ${arg.length > 1 ? `${arg[0]} on ${target}` : target}: A file or directory in the path name does not exist.\n`);
    return 1;
  }
  if (o.mounted.includes(f.mount)) {
    ctx.err(`mount: 0506-324 Cannot mount /dev/${f.lv} on ${f.mount}: The requested resource is busy.\n`);
    return 1;
  }
  o.mounted.push(f.mount);
  (o.mountedAt ??= {})[f.mount] = ctx.vfs.now();
  return 0;
}

export function umount(ctx, args) {
  const p = getopt(args, 'f');
  if (p.bad) return badFlag(ctx, 'umount', p, 'umount [-f] {-a | -t Type | FileSystem | Device}');
  if (!p.rest.length) return usage(ctx, 'umount [-f] {-a | -t Type | FileSystem | Device}');
  const o = ctx.state.os;
  for (const a of p.rest) {
    const f = o.fss.find((x) => x.mount === a || `/dev/${x.lv}` === a);
    if (!f || !o.mounted.includes(f.mount)) {
      ctx.err('umount: 0506-347 Cannot find anything to unmount.\n');
      return 1;
    }
    const cwd = ctx.state.cwd;
    if ((f.mount !== '/' && (cwd === f.mount || cwd.startsWith(f.mount + '/'))) || ['/', '/usr', '/var'].includes(f.mount)) {
      ctx.err(`umount: 0506-349 Cannot unmount /dev/${f.lv}: The requested resource is busy.\n`);
      return 1;
    }
    o.mounted = o.mounted.filter((m) => m !== f.mount);
  }
  return 0;
}

