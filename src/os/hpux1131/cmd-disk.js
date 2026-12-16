import { dateParts } from '../../commands/util.js';
import { getopts, badOpt, pad, lpad, kv } from './lib.js';
import { peTotal, peAlloc, pvAlloc, findLv, pvKey } from './state.js';

const vgPath = (n) => `/dev/${n}`;
const saved = (n) => `Volume Group configuration for /dev/${n} has been saved in /etc/lvmconf/${n}.conf\n`;

function saveConf(ctx, vgName) {
  ctx.vfs.writeFile(`/etc/lvmconf/${vgName}.conf`, '/', 'binary LVM configuration backup\n', { owner: 'root', group: 'sys', mode: 0o600 });
}

function pvPath(key) {
  return `/dev/disk/${key}`;
}

// ---------- ioscan ----------
const LAN_DESC = 'HP AB290A PCI/PCI-X 1000Base-T Dual-port LAN Adapter';

function ioRows(ctx, agile) {
  const { disks, net } = ctx.state.os;
  const rows = [];
  disks.forEach((d, i) => {
    rows.push({ cls: 'disk', i, hw: agile ? `64000/0xfa00/0x${i.toString(16)}` : d.hw, drv: agile ? 'esdisk' : 'sdisk', state: 'CLAIMED', type: 'DEVICE', desc: d.desc, dsf: agile ? [`/dev/disk/${d.id}`, `/dev/rdisk/${d.id}`] : [`/dev/dsk/${d.legacy}`, `/dev/rdsk/${d.legacy}`], parts: agile ? d.parts : [] });
  });
  if (net.ifs.lan0?.hw) rows.push({ cls: 'lan', i: 0, hw: net.ifs.lan0.hw, drv: 'igelan', state: 'CLAIMED', type: 'INTERFACE', desc: LAN_DESC, dsf: [] });
  rows.push({ cls: 'processor', i: 0, hw: '120', drv: 'processor', state: 'CLAIMED', type: 'PROCESSOR', desc: 'Processor', dsf: [] });
  return rows;
}

export function ioscan(ctx, args) {
  const p = getopts(args, 'fnNkuFeP', 'Cm');
  if (p.bad) return badOpt(ctx, 'ioscan', 'ioscan [-k|-u] [-d driver|-C class|-I instance] [-H hw_path] [-f[-n]] [-N] [-m dsf|hwpath|lun]', p.bad, 1);
  const agile = p.flags.has('N');
  if (p.vals.m) {
    if (p.vals.m !== 'dsf') {
      ctx.err(`ioscan: Option "-m ${p.vals.m}" is not supported by this simulator\n`);
      return 1;
    }
    ctx.out('Persistent DSF           Legacy DSF(s)\n========================================\n');
    for (const d of ctx.state.os.disks) {
      ctx.out(`/dev/rdisk/${d.id}${' '.repeat(Math.max(1, 25 - `/dev/rdisk/${d.id}`.length))}/dev/rdsk/${d.legacy}\n`);
      for (const part of d.parts) ctx.out(`/dev/rdisk/${part}${' '.repeat(Math.max(1, 25 - `/dev/rdisk/${part}`.length))}/dev/rdsk/${d.legacy}s${part.slice(-1)}\n`);
    }
    return 0;
  }
  let rows = ioRows(ctx, agile);
  if (p.vals.C) {
    if (!['disk', 'lan', 'processor'].includes(p.vals.C)) {
      ctx.err(`ioscan: Invalid class: ${p.vals.C}\n`);
      return 1;
    }
    rows = rows.filter((r) => r.cls === p.vals.C);
  }
  if (p.flags.has('f')) {
    ctx.out('Class     I  H/W Path        Driver   S/W State   H/W Type     Description\n');
    ctx.out('=========================================================================\n');
    for (const r of rows) {
      ctx.out(`${pad(r.cls, 9)} ${lpad(r.i, 2)}  ${pad(r.hw, 15)} ${pad(r.drv, 8)} ${pad(r.state, 11)} ${pad(r.type, 12)} ${r.desc}\n`);
      if (p.flags.has('n') && r.dsf.length) {
        ctx.out(`${' '.repeat(26)}${r.dsf.join('   ')}\n`);
        if (r.parts.length) for (const part of r.parts) ctx.out(`${' '.repeat(26)}/dev/disk/${part}   /dev/rdisk/${part}\n`);
      }
    }
  } else {
    ctx.out('H/W Path        Class     Description\n');
    ctx.out('==============================================\n');
    for (const r of rows) ctx.out(`${pad(r.hw, 15)} ${pad(r.cls, 9)} ${r.desc}\n`);
  }
  return 0;
}

export function insf(ctx, args) {
  const p = getopts(args, 'evq', 'CHdI');
  if (p.bad) return badOpt(ctx, 'insf', 'insf [-C class] [-d driver] [-e] [-H hw_path] [-v] [-q]', p.bad, 1);
  return 0;
}

export function diskinfo(ctx, args) {
  const p = getopts(args, 'v');
  if (p.bad) return badOpt(ctx, 'diskinfo', 'diskinfo [-b|-v] RawDeviceFile', p.bad, 1);
  if (p.rest.length !== 1) {
    ctx.err('usage: diskinfo [-b|-v] RawDeviceFile\n');
    return 1;
  }
  const dev = p.rest[0];
  const node = ctx.vfs.stat(dev, ctx.state.cwd);
  if (!node) {
    ctx.err(`diskinfo: Could not stat ${dev}: No such file or directory\n`);
    return 1;
  }
  if (node.dev?.kind !== 'c') {
    ctx.err('diskinfo: Character device required\n');
    return 1;
  }
  const base = dev.slice(dev.lastIndexOf('/') + 1);
  const d = ctx.state.os.disks.find((x) => x.id === base || x.legacy === base);
  if (!d) {
    ctx.err(`diskinfo: ${dev}: not a disk\n`);
    return 1;
  }
  const [vendor, ...pid] = d.desc.split(/\s+/);
  ctx.out(`SCSI describe of ${dev}:\n             vendor: ${vendor}\n         product id: ${pid.join(' ')}\n               type: direct access\n               size: ${d.mb * 1024} Kbytes\n   bytes per sector: 512\n`);
  return 0;
}

export function fstyp(ctx, args) {
  const p = getopts(args, 'v');
  if (p.bad) return badOpt(ctx, 'fstyp', 'fstyp [-v] special', p.bad, 2);
  const f = findLv(ctx.state, p.rest[0] ?? '');
  if (!p.rest.length) {
    ctx.err('usage: fstyp [-v] special\n');
    return 2;
  }
  if (!f || !f.lv.fs) {
    ctx.err(`fstyp: ${p.rest[0]}: Cannot determine file system type\n`);
    return 1;
  }
  ctx.out(f.lv.fs + '\n');
  if (p.flags.has('v')) ctx.out(`version: 7\nf_bsize: 8192\nf_blocks: ${f.lv.fsMB * 128}\n`);
  return 0;
}

// ---------- LVM ----------
export function pvcreate(ctx, args) {
  const p = getopts(args, 'fB', 'sbt');
  if (p.bad) return badOpt(ctx, 'pvcreate', 'pvcreate [-f] [-B] [-t disk_type] pv_path', p.bad, 1);
  const dev = p.rest[0];
  if (!dev) {
    ctx.err('usage: pvcreate [-f] [-B] [-t disk_type] pv_path\n');
    return 1;
  }
  if (!/\/(rdisk|rdsk)\//.test(dev)) {
    ctx.err('pvcreate: Not a character device.\n');
    return 1;
  }
  const key = pvKey(ctx.state, dev);
  if (!key) {
    ctx.err(`pvcreate: Could not stat raw device "${dev}": No such file or directory\n`);
    return 1;
  }
  const pv = ctx.state.os.pvs[key];
  if (pv.vg) {
    ctx.err(`pvcreate: The physical volume "${dev}" is already recognized as an LVM physical volume.\n`);
    return 1;
  }
  pv.init = true;
  ctx.out(`Physical volume "${dev}" has been successfully created.\n`);
  return 0;
}

function pvBlock(ctx, key) {
  const { os } = ctx.state;
  const pv = os.pvs[key];
  const vg = os.vgs[pv.vg];
  const per = Math.floor(pv.mb / vg.pe);
  const alloc = pvAlloc(ctx.state, pv.vg)[key];
  return { vg, per, alloc };
}

export function pvdisplay(ctx, args) {
  const p = getopts(args, 'vs');
  if (p.bad) return badOpt(ctx, 'pvdisplay', 'pvdisplay [-v] [-s] pv_path ...', p.bad, 1);
  if (!p.rest.length) {
    ctx.err('usage: pvdisplay [-v] [-s] pv_path ...\n');
    return 1;
  }
  let status = 0;
  for (const dev of p.rest) {
    const key = pvKey(ctx.state, dev);
    const pv = key && ctx.state.os.pvs[key];
    if (!pv) {
      ctx.err(`pvdisplay: Couldn't open "${dev}": No such file or directory\n`);
      status = 1;
      continue;
    }
    if (!pv.vg) {
      ctx.err(`pvdisplay: Couldn't find the volume group to which\nphysical volume "${dev}" belongs.\npvdisplay: Cannot display physical volume "${dev}".\n`);
      status = 1;
      continue;
    }
    const { vg, per, alloc } = pvBlock(ctx, key);
    ctx.out('--- Physical volumes ---\n');
    ctx.out(kv([
      ['PV Name', dev],
      ['VG Name', vgPath(pv.vg)],
      ['PV Status', 'available'],
      ['Allocatable', 'yes'],
      ['VGDA', '2'],
      ['Cur LV', String(vg.lvs.length)],
      ['PE Size (Mbytes)', String(vg.pe)],
      ['Total PE', String(per)],
      ['Free PE', String(per - alloc)],
      ['Allocated PE', String(alloc)],
      ['Stale PE', '0'],
      ['IO Timeout (Seconds)', 'default'],
      ['Autoswitch', 'On'],
      ['Proactive Polling', 'On'],
    ]));
    ctx.out('\n');
  }
  return status;
}

function vgNameOf(path) {
  const m = /^(?:\/dev\/)?(vg[A-Za-z0-9_]+)$/.exec(path ?? '');
  return m?.[1] ?? null;
}

function mkLvDev(ctx, vgName, lvName, idx, vgIdx) {
  const hex = '0x' + String(vgIdx).padStart(2, '0') + String(idx).padStart(2, '0') + '00';
  for (const [n, kind] of [[lvName, 'b'], [`r${lvName}`, 'c']]) {
    const node = ctx.vfs.writeFile(`/dev/${vgName}/${n}`, '/', '', { owner: 'root', group: 'sys', mode: 0o640 });
    node.dev = { kind, major: 64, minor: hex };
  }
}

function vgIndex(ctx, vgName) {
  return Object.keys(ctx.state.os.vgs).indexOf(vgName);
}

export function vgcreate(ctx, args) {
  const p = getopts(args, 'f', 'slpeV');
  if (p.bad) return badOpt(ctx, 'vgcreate', 'vgcreate [-V version] [-s pe_size] [-e max_pe] [-l max_lv] [-p max_pv] vg_name pv_path ...', p.bad, 1);
  const { os } = ctx.state;
  const name = vgNameOf(p.rest[0]);
  if (!name || p.rest.length < 2) {
    ctx.err(`${name ? 'usage' : 'vgcreate: Invalid volume group name'}: vgcreate [-V version] [-s pe_size] vg_name pv_path ...\n`);
    return 1;
  }
  if (os.vgs[name]) {
    ctx.err(`vgcreate: Volume group "${p.rest[0]}" already exists.\n`);
    return 1;
  }
  const pe = p.vals.s ? Number(p.vals.s) : 4;
  if (![1, 2, 4, 8, 16, 32, 64, 128, 256].includes(pe)) {
    ctx.err(`vgcreate: Invalid physical extent size ${p.vals.s}\n`);
    return 1;
  }
  const keys = [];
  for (const dev of p.rest.slice(1)) {
    const key = pvKey(ctx.state, dev);
    if (!key) {
      ctx.err(`vgcreate: Couldn't open "${dev}": No such file or directory\n`);
      return 1;
    }
    const pv = os.pvs[key];
    if (!pv.init) {
      ctx.err(`vgcreate: "${dev}" is not an LVM physical volume. Run pvcreate first.\n`);
      return 1;
    }
    if (pv.vg) {
      ctx.err(`vgcreate: The physical volume "${dev}" belongs to volume group "${vgPath(pv.vg)}".\n`);
      return 1;
    }
    keys.push(key);
  }
  os.vgs[name] = { pe, pvs: keys, lvs: [], active: true };
  for (const k of keys) os.pvs[k].vg = name;
  ctx.vfs.mkdirp(`/dev/${name}`, '/');
  const g = ctx.vfs.writeFile(`/dev/${name}/group`, '/', '', { owner: 'root', group: 'sys', mode: 0o640 });
  g.dev = { kind: 'c', major: 64, minor: `0x${String(vgIndex(ctx, name)).padStart(2, '0')}0000` };
  saveConf(ctx, name);
  ctx.out(`Volume group "${vgPath(name)}" has been successfully created.\n${saved(name)}`);
  return 0;
}

export function vgextend(ctx, args) {
  const p = getopts(args, 'f');
  if (p.bad) return badOpt(ctx, 'vgextend', 'vgextend vg_name pv_path ...', p.bad, 1);
  const { os } = ctx.state;
  const name = vgNameOf(p.rest[0]);
  if (!name || p.rest.length < 2) {
    ctx.err('usage: vgextend vg_name pv_path ...\n');
    return 1;
  }
  if (!os.vgs[name]) {
    ctx.err(`vgextend: Volume group "${p.rest[0]}" does not exist.\n`);
    return 1;
  }
  for (const dev of p.rest.slice(1)) {
    const key = pvKey(ctx.state, dev);
    const pv = key && os.pvs[key];
    if (!pv || !pv.init) {
      ctx.err(`vgextend: "${dev}" is not an LVM physical volume.\n`);
      return 1;
    }
    if (pv.vg) {
      ctx.err(`vgextend: The physical volume "${dev}" belongs to volume group "${vgPath(pv.vg)}".\n`);
      return 1;
    }
    pv.vg = name;
    os.vgs[name].pvs.push(key);
  }
  saveConf(ctx, name);
  ctx.out(`Volume group "${vgPath(name)}" has been successfully extended.\n${saved(name)}`);
  return 0;
}

export function vgremove(ctx, args) {
  const { os } = ctx.state;
  const name = vgNameOf(args[0]);
  if (!name || args.length !== 1) {
    ctx.err('usage: vgremove vg_name\n');
    return 1;
  }
  const vg = os.vgs[name];
  if (!vg) {
    ctx.err(`vgremove: Volume group "${args[0]}" does not exist.\n`);
    return 1;
  }
  if (name === 'vg00' || vg.lvs.length) {
    ctx.err(`vgremove: Couldn't remove volume group "${args[0]}":\nLogical volume(s) are still present or the volume group is in use.\n`);
    return 1;
  }
  for (const k of vg.pvs) os.pvs[k].vg = null;
  delete os.vgs[name];
  for (const f of ['group']) ctx.vfs.remove(`/dev/${name}/${f}`, '/');
  ctx.vfs.remove(`/dev/${name}`, '/');
  ctx.out(`Volume group "${vgPath(name)}" has been successfully removed.\n`);
  return 0;
}

export function vgchange(ctx, args) {
  const p = getopts(args, 'q', 'a');
  if (p.bad) return badOpt(ctx, 'vgchange', 'vgchange -a y|n vg_name ...', p.bad, 1);
  const { os } = ctx.state;
  if (!['y', 'n'].includes(p.vals.a) || !p.rest.length) {
    ctx.err('usage: vgchange -a y|n vg_name ...\n');
    return 1;
  }
  for (const path of p.rest) {
    const name = vgNameOf(path);
    const vg = name && os.vgs[name];
    if (!vg) {
      ctx.err(`vgchange: Volume group "${path}" does not exist.\n`);
      return 1;
    }
    if (p.vals.a === 'n' && (name === 'vg00' || os.mounts.some((m) => m.dev.startsWith(`/dev/${name}/`)))) {
      ctx.err(`vgchange: Couldn't deactivate volume group "${path}":\nDevice busy\n`);
      return 1;
    }
    vg.active = p.vals.a === 'y';
    ctx.out(`Volume group "${path}" has been successfully changed.\n`);
  }
  return 0;
}

function vgBlock(ctx, name) {
  const vg = ctx.state.os.vgs[name];
  const tot = peTotal(ctx.state, vg);
  const alloc = peAlloc(vg);
  return [
    ['VG Name', vgPath(name)],
    ['VG Write Access', 'read/write'],
    ['VG Status', 'available'],
    ['Max LV', '255'],
    ['Cur LV', String(vg.lvs.length)],
    ['Open LV', String(vg.lvs.filter((l) => l.swap || ctx.state.os.mounts.some((m) => m.dev === `/dev/${name}/${l.name}`)).length)],
    ['Max PV', '16'],
    ['Cur PV', String(vg.pvs.length)],
    ['Act PV', String(vg.pvs.length)],
    ['Max PE per PV', String(Math.max(4350, Math.ceil(Math.max(...vg.pvs.map((k) => ctx.state.os.pvs[k].mb)) / vg.pe)))],
    ['VGDA', String(vg.pvs.length * 2)],
    ['PE Size (Mbytes)', String(vg.pe)],
    ['Total PE', String(tot)],
    ['Alloc PE', String(alloc)],
    ['Free PE', String(tot - alloc)],
    ['Total PVG', '0'],
    ['Total Spare PVs', '0'],
    ['Total Spare PVs in use', '0'],
    ['VG Version', '1.0'],
    ['VG Max Size', `${vg.pvs.length * 16 * 4350 * vg.pe}m`],
    ['VG Max Extents', String(vg.pvs.length * 4350)],
  ];
}

function lvBlock(ctx, vgName, lv) {
  const vg = ctx.state.os.vgs[vgName];
  const le = Math.ceil(lv.mb / vg.pe);
  const rows = [
    ['LV Name', `/dev/${vgName}/${lv.name}`],
    ['VG Name', vgPath(vgName)],
    ['LV Permission', 'read/write'],
    ['LV Status', 'available/syncd'],
    ['Mirror copies', '0'],
    ['Consistency Recovery', 'MWC'],
    ['Schedule', 'parallel'],
    ['LV Size (Mbytes)', String(lv.mb)],
    ['Current LE', String(le)],
    ['Allocated PE', String(le)],
    ['Stripes', '0'],
    ['Stripe Size (Kbytes)', '0'],
    ['Bad block', 'on'],
    ['Allocation', 'strict'],
    ['IO Timeout (Seconds)', 'default'],
  ];
  return rows;
}

export function vgdisplay(ctx, args) {
  const p = getopts(args, 'vA');
  if (p.bad) return badOpt(ctx, 'vgdisplay', 'vgdisplay [-v] [vg_name ...]', p.bad, 1);
  const { os } = ctx.state;
  const names = p.rest.length ? p.rest.map(vgNameOf) : Object.keys(os.vgs);
  let status = 0;
  for (const [i, name] of names.entries()) {
    const vg = name && os.vgs[name];
    if (!vg) {
      ctx.err(`vgdisplay: Volume group not activated.\nvgdisplay: Cannot display volume group "${p.rest[i]}".\n`);
      status = 1;
      continue;
    }
    if (!vg.active) {
      ctx.err(`vgdisplay: Volume group not activated.\nvgdisplay: Cannot display volume group "${vgPath(name)}".\n`);
      status = 1;
      continue;
    }
    ctx.out('--- Volume groups ---\n');
    ctx.out(kv(vgBlock(ctx, name)));
    ctx.out('\n');
    if (p.flags.has('v')) {
      ctx.out('   --- Logical volumes ---\n');
      for (const lv of vg.lvs) {
        const le = Math.ceil(lv.mb / vg.pe);
        ctx.out(kv([
          ['LV Name', `/dev/${name}/${lv.name}`],
          ['LV Status', 'available/syncd'],
          ['LV Size (Mbytes)', String(lv.mb)],
          ['Current LE', String(le)],
          ['Allocated PE', String(le)],
          ['Used PV', String(vg.pvs.length > 1 ? 2 : 1)],
        ]).replace(/^/gm, '   ').replace(/ +\n/g, '\n').replace(/^   (\S)/gm, '   $1') + '\n');
      }
      ctx.out('   --- Physical volumes ---\n');
      for (const k of vg.pvs) {
        const { per, alloc } = pvBlock(ctx, k);
        ctx.out(kv([
          ['PV Name', pvPath(k)],
          ['PV Status', 'available'],
          ['Total PE', String(per)],
          ['Free PE', String(per - alloc)],
          ['Autoswitch', 'On'],
          ['Proactive Polling', 'On'],
        ]).replace(/^/gm, '   ') + '\n');
      }
    }
  }
  return status;
}

function parseSize(ctx, name, p, vg) {
  if (p.vals.L !== undefined) {
    const n = Number(p.vals.L);
    if (!Number.isInteger(n) || n <= 0) return { err: `${name}: Illegal logical volume size "${p.vals.L}".\n` };
    const mb = Math.ceil(n / vg.pe) * vg.pe;
    return { mb, warn: mb !== n ? `Warning: rounding up logical volume size to extent boundary at size "${mb}" MB.
` : '' };
  }
  if (p.vals.l !== undefined) {
    const n = Number(p.vals.l);
    if (!Number.isInteger(n) || n <= 0) return { err: `${name}: Illegal number of logical extents "${p.vals.l}".\n` };
    return { mb: n * vg.pe };
  }
  return { err: `usage: ${name} -L size_in_Mbytes lv_path\n` };
}

export function lvcreate(ctx, args) {
  const p = getopts(args, 'rC', 'LlnmsiIpDM');
  if (p.bad) return badOpt(ctx, 'lvcreate', 'lvcreate [-L lv_size | -l le_number] [-n lv_name] vg_name', p.bad, 1);
  const { os } = ctx.state;
  const name = vgNameOf(p.rest[0]);
  const vg = name && os.vgs[name];
  if (!vg) {
    ctx.err(`lvcreate: ${p.rest.length ? `Volume group "${p.rest[0]}" does not exist.` : 'usage: lvcreate [-L lv_size | -l le_number] [-n lv_name] vg_name'}\n`);
    return 1;
  }
  const sz = parseSize(ctx, 'lvcreate', p, vg);
  if (sz.err) {
    ctx.err(sz.err);
    return 1;
  }
  let lvName = p.vals.n;
  if (!lvName) {
    let i = 1;
    while (vg.lvs.some((l) => l.name === `lvol${i}`)) i++;
    lvName = `lvol${i}`;
  }
  if (vg.lvs.some((l) => l.name === lvName)) {
    ctx.err(`lvcreate: Logical volume "/dev/${name}/${lvName}" already exists.\n`);
    return 1;
  }
  const free = peTotal(ctx.state, vg) - peAlloc(vg);
  if (Math.ceil(sz.mb / vg.pe) > free) {
    ctx.err(`lvcreate: Not enough free physical extents available.\nLogical volume "/dev/${name}/${lvName}" could not be created.\n`);
    return 1;
  }
  if (sz.warn) ctx.err(sz.warn);
  vg.lvs.push({ name: lvName, mb: sz.mb, fs: null });
  mkLvDev(ctx, name, lvName, vg.lvs.length, vgIndex(ctx, name));
  saveConf(ctx, name);
  ctx.out(`Logical volume "/dev/${name}/${lvName}" has been successfully created with\ncharacter device "/dev/${name}/r${lvName}".\nLogical volume "/dev/${name}/${lvName}" has been successfully extended.\n${saved(name)}`);
  return 0;
}

function lvArg(ctx, name, path) {
  const f = findLv(ctx.state, path ?? '');
  if (!f) {
    ctx.err(path ? `${name}: Couldn't open logical volume "${path}": No such file or directory\n` : `usage: ${name} lv_path\n`);
    return null;
  }
  return f;
}

export function lvdisplay(ctx, args) {
  const p = getopts(args, 'vk');
  if (p.bad) return badOpt(ctx, 'lvdisplay', 'lvdisplay [-v] lv_path ...', p.bad, 1);
  if (!p.rest.length) {
    ctx.err('usage: lvdisplay [-v] lv_path ...\n');
    return 1;
  }
  let status = 0;
  for (const path of p.rest) {
    const f = findLv(ctx.state, path);
    if (!f) {
      ctx.err(`lvdisplay: Couldn't query logical volume "${path}":\nThe path name for the logical volume does not exist.\nlvdisplay: Cannot display logical volume "${path}".\n`);
      status = 1;
      continue;
    }
    ctx.out('--- Logical volumes ---\n');
    ctx.out(kv(lvBlock(ctx, f.vgName, f.lv)));
    ctx.out('\n');
  }
  return status;
}

export function lvextend(ctx, args) {
  const p = getopts(args, '', 'Ll');
  if (p.bad) return badOpt(ctx, 'lvextend', 'lvextend -L lv_size | -l le_number lv_path', p.bad, 1);
  const f = lvArg(ctx, 'lvextend', p.rest[0]);
  if (!f) return 1;
  const sz = parseSize(ctx, 'lvextend', p, f.vg);
  if (sz.err) {
    ctx.err(sz.err);
    return 1;
  }
  if (sz.mb <= f.lv.mb) {
    ctx.err(`lvextend: New size "${sz.mb}" is not larger than the current size "${f.lv.mb}".\nlvextend: Couldn't extend logical volume "${p.rest[0]}".\n`);
    return 1;
  }
  const free = peTotal(ctx.state, f.vg) - peAlloc(f.vg);
  if ((sz.mb - f.lv.mb) / f.vg.pe > free) {
    ctx.err(`lvextend: Not enough free physical extents available.\nLogical volume "${p.rest[0]}" could not be extended.\nFailure possibly caused by contiguous allocation policy.\n`);
    return 1;
  }
  if (sz.warn) ctx.err(sz.warn);
  f.lv.mb = sz.mb;
  saveConf(ctx, f.vgName);
  ctx.out(`Logical volume "/dev/${f.vgName}/${f.lv.name}" has been successfully extended.\n${saved(f.vgName)}`);
  return 0;
}

export async function lvreduce(ctx, args) {
  const p = getopts(args, 'f', 'Ll');
  if (p.bad) return badOpt(ctx, 'lvreduce', 'lvreduce [-f] -L lv_size | -l le_number lv_path', p.bad, 1);
  const f = lvArg(ctx, 'lvreduce', p.rest[0]);
  if (!f) return 1;
  const sz = parseSize(ctx, 'lvreduce', p, f.vg);
  if (sz.err) {
    ctx.err(sz.err);
    return 1;
  }
  if (sz.mb >= f.lv.mb) {
    ctx.err(`lvreduce: New size "${sz.mb}" is not smaller than the current size "${f.lv.mb}".\nlvreduce: Couldn't reduce logical volume "${p.rest[0]}".\n`);
    return 1;
  }
  if (f.lv.fs || f.lv.swap) {
    ctx.err(`lvreduce: Couldn't reduce logical volume "${p.rest[0]}": it holds a file system or swap.\n`);
    return 1;
  }
  if (!p.flags.has('f')) {
    const a = await ctx.ask('When a logical volume is reduced useful data might get lost;\ndo you really want the command to proceed (y/n) : ');
    if (!/^y/i.test(a)) {
      ctx.err(`lvreduce: Couldn't reduce logical volume "${p.rest[0]}".\n`);
      return 1;
    }
  }
  f.lv.mb = sz.mb;
  saveConf(ctx, f.vgName);
  ctx.out(`Logical volume "/dev/${f.vgName}/${f.lv.name}" has been successfully reduced.\n${saved(f.vgName)}`);
  return 0;
}

export async function lvremove(ctx, args) {
  const p = getopts(args, 'f');
  if (p.bad) return badOpt(ctx, 'lvremove', 'lvremove [-f] lv_path ...', p.bad, 1);
  if (!p.rest.length) {
    ctx.err('usage: lvremove [-f] lv_path ...\n');
    return 1;
  }
  let status = 0;
  for (const path of p.rest) {
    const f = lvArg(ctx, 'lvremove', path);
    if (!f) {
      status = 1;
      continue;
    }
    const devPath = `/dev/${f.vgName}/${f.lv.name}`;
    if (ctx.state.os.mounts.some((m) => m.dev === devPath) || ctx.state.os.swaps.some((s) => s.dev === devPath) || f.vgName === 'vg00') {
      ctx.err(`lvremove: Couldn't delete logical volume "${path}":\nDevice busy\n`);
      status = 1;
      continue;
    }
    if (f.lv.fs && !p.flags.has('f')) {
      const a = await ctx.ask(`The logical volume "${devPath}" is not empty;\ndo you really want to delete the logical volume (y/n) : `);
      if (!/^y/i.test(a)) {
        ctx.err(`lvremove: Logical volume "${devPath}" was not removed.\n`);
        status = 1;
        continue;
      }
    }
    f.vg.lvs = f.vg.lvs.filter((l) => l !== f.lv);
    ctx.vfs.remove(devPath, '/');
    ctx.vfs.remove(`/dev/${f.vgName}/r${f.lv.name}`, '/');
    saveConf(ctx, f.vgName);
    ctx.out(`Logical volume "${devPath}" has been successfully removed.\n${saved(f.vgName)}`);
  }
  return status;
}

export function vgcfgbackup(ctx, args) {
  const name = vgNameOf(args[0]);
  if (!name || !ctx.state.os.vgs[name]) {
    ctx.err(args[0] ? `vgcfgbackup: Volume group "${args[0]}" does not exist.\n` : 'usage: vgcfgbackup [-f file] vg_name\n');
    return 1;
  }
  saveConf(ctx, name);
  ctx.out(saved(name));
  return 0;
}

export function lvlnboot(ctx, args) {
  const p = getopts(args, 'vrsRd', 'd');
  if (p.bad) return badOpt(ctx, 'lvlnboot', 'lvlnboot [-v] [-r root_lv | -s swap_lv | -d dump_lv | -R] [vg_name]', p.bad, 1);
  if (p.flags.has('v')) {
    ctx.out(`Boot Definitions for Volume Group /dev/vg00:\nPhysical Volumes belonging in Root Volume Group:\n\t/dev/disk/disk1_p2 -- Boot Disk\nBoot: lvol1     on:\t/dev/disk/disk1_p2\nRoot: lvol3     on:\t/dev/disk/disk1_p2\nSwap: lvol2     on:\t/dev/disk/disk1_p2\nDump: lvol2     on:\t/dev/disk/disk1_p2, 0\n`);
    return 0;
  }
  ctx.out(saved('vg00'));
  return 0;
}

// ---------- 파일시스템 ----------
function fsArgs(ctx, name, p) {
  const dev = p.rest[0];
  const f = findLv(ctx.state, dev ?? '');
  if (!dev) {
    ctx.err(`usage: ${name} [-F FStype] [-o specific_options] special\n`);
    return null;
  }
  if (!f) {
    ctx.err(`${name}: ${dev}: No such file or directory\n`);
    return null;
  }
  return f;
}

function makeFs(ctx, name, args) {
  const p = getopts(args, 'Vq', 'Fobsmn');
  if (p.bad) return badOpt(ctx, name, `${name} [-F FStype] [-o specific_options] special [size]`, p.bad, 1);
  const type = p.vals.F ?? 'vxfs';
  if (!['vxfs', 'hfs'].includes(type)) {
    ctx.err(`${name}: ${type}: unknown file system type\n`);
    return 1;
  }
  const f = fsArgs(ctx, name, p);
  if (!f) return 1;
  const devPath = `/dev/${f.vgName}/${f.lv.name}`;
  if (ctx.state.os.mounts.some((m) => m.dev === devPath)) {
    ctx.err(`${name}: ${devPath} is mounted, cannot create a file system on it\n`);
    return 1;
  }
  if (f.lv.swap) {
    ctx.err(`${name}: ${devPath}: Device busy\n`);
    return 1;
  }
  f.lv.fs = type;
  f.lv.fsMB = f.lv.mb;
  f.lv.used = Math.ceil(f.lv.mb * 4 + 1000);
  if (type === 'vxfs') ctx.out(`    version 7 layout\n    ${f.lv.mb * 2048} sectors, ${f.lv.mb * 1024} blocks of size 1024, log size 1024 blocks\n    largefiles supported\n`);
  else ctx.out(`${devPath.replace('/dev/', '/dev/').replace(f.lv.name, `r${f.lv.name}`)}:\t${f.lv.mb * 2048} sectors in ${Math.ceil(f.lv.mb * 2)} cylinders of 16 tracks, 32 sectors\n`);
  return 0;
}

export const newfs = (ctx, args) => makeFs(ctx, 'newfs', args);
export const mkfs = (ctx, args) => makeFs(ctx, 'mkfs', args);

export function extendfs(ctx, args) {
  const p = getopts(args, 'qN', 'Fs');
  if (p.bad) return badOpt(ctx, 'extendfs', 'extendfs [-F FStype] [-q] [-s size] special', p.bad, 1);
  const f = fsArgs(ctx, 'extendfs', p);
  if (!f) return 1;
  if (!f.lv.fs) {
    ctx.err(`extendfs: ${p.rest[0]}: no file system\n`);
    return 1;
  }
  if (ctx.state.os.mounts.some((m) => m.dev === `/dev/${f.vgName}/${f.lv.name}`)) {
    ctx.err(`extendfs: ${p.rest[0]}: the file system is mounted; use fsadm -b to extend it online
`);
    return 1;
  }
  if (f.lv.fsMB >= f.lv.mb) {
    ctx.err(`extendfs: ${p.rest[0]}: the file system already fills the logical volume\n`);
    return 1;
  }
  f.lv.fsMB = f.lv.mb;
  return 0;
}

export function fsadm(ctx, args) {
  const p = getopts(args, '', 'Fb');
  if (p.bad) return badOpt(ctx, 'fsadm', 'fsadm [-F vxfs] [-b newsize] mount_point | special', p.bad, 1);
  const { os } = ctx.state;
  const t = p.rest[0];
  const m = os.mounts.find((x) => x.mp === t || x.dev === t);
  if (!t || !m) {
    ctx.err(`fsadm: ${t ?? ''}: ${t ? 'not mounted' : 'usage: fsadm [-F vxfs] -b newsize mount_point'}\n`);
    return 1;
  }
  const f = findLv(ctx.state, m.dev);
  if (!p.vals.b) {
    ctx.err('fsadm: -b newsize is required in this simulator\n');
    return 1;
  }
  const mm = /^(\d+)([mMgG]?)$/.exec(p.vals.b);
  if (!mm) {
    ctx.err(`fsadm: invalid size ${p.vals.b}\n`);
    return 1;
  }
  const mb = mm[2] ? Number(mm[1]) * (mm[2].toLowerCase() === 'g' ? 1024 : 1) : Math.floor(Number(mm[1]) / 2048);
  if (mb > f.lv.mb) {
    ctx.err(`vxfs fsadm: new size ${mb} MB exceeds the logical volume (${f.lv.mb} MB)\n`);
    return 1;
  }
  const old = f.lv.fsMB;
  f.lv.fsMB = mb;
  ctx.out(`vxfs fsadm: ${m.dev.replace(f.lv.name, `r${f.lv.name}`)} is currently ${old * 2048} sectors - size will be ${mb >= old ? 'increased' : 'reduced'}\n`);
  return 0;
}

export function fsck(ctx, args) {
  const p = getopts(args, 'ynNVp', 'Fo');
  if (p.bad) return badOpt(ctx, 'fsck', 'fsck [-F FStype] [-V] [-yY] [-nN] [-o specific_options] [special ...]', p.bad, 1);
  const f = fsArgs(ctx, 'fsck', p);
  if (!f) return 1;
  if (!f.lv.fs) {
    ctx.err(`fsck: ${p.rest[0]}: no file system\n`);
    return 1;
  }
  ctx.out(f.lv.fs === 'vxfs' ? 'file system is clean - log replay is not required\n' : '** Last Mounted on ' + (ctx.state.os.mounts.find((m) => m.dev === `/dev/${f.vgName}/${f.lv.name}`)?.mp ?? '') + '\n** Phase 1 - Check Blocks and Sizes\n** Phase 2 - Check Pathnames\n** Phase 3 - Check Connectivity\n** Phase 4 - Check Reference Counts\n** Phase 5 - Check Cylinder Groups\n');
  return 0;
}

function longDate(ctx, d) {
  const p = dateParts(d, ctx.state.tz);
  return `${p.wd} ${p.mon} ${String(p.day).padStart(2)} ${p.hh}:${p.mm}:${p.ss} ${p.year}`;
}

export function mount(ctx, args) {
  const p = getopts(args, 'rvpa', 'Fo');
  if (p.bad) return badOpt(ctx, 'mount', 'mount [-F FStype] [-o options] special mount_point', p.bad, 2);
  const { os } = ctx.state;
  if (!p.rest.length) {
    os.mounts.forEach((m, i) => ctx.out(`${m.mp} on ${m.dev} ioerror=mwdisable,largefiles,delaylog,dev=4000000${(i + 3).toString(16)} on ${longDate(ctx, m.at)}\n`));
    return 0;
  }
  if (p.rest.length !== 2) {
    ctx.err('usage: mount [-F FStype] [-o options] special mount_point\n');
    return 2;
  }
  const [dev, mp] = p.rest;
  const f = findLv(ctx.state, dev);
  if (!f) {
    ctx.err(`mount: ${dev}: No such file or directory\n`);
    return 1;
  }
  const node = ctx.vfs.stat(mp, ctx.state.cwd);
  if (!node || node.type !== 'd') {
    ctx.err(`mount: ${mp}: ${node ? 'Not a directory' : 'No such file or directory'}\n`);
    return 1;
  }
  const abs = ctx.vfs.abs(mp, ctx.state.cwd);
  const devPath = `/dev/${f.vgName}/${f.lv.name}`;
  if (!f.lv.fs) {
    ctx.err(`mount: ${devPath}: Invalid argument\n`);
    return 1;
  }
  if (os.mounts.some((m) => m.dev === devPath || m.mp === abs)) {
    ctx.err(`vxfs mount: ${devPath} is already mounted, ${abs} is busy, allowable number of mount points exceeded\n`);
    return 1;
  }
  os.mounts.push({ dev: devPath, mp: abs, at: ctx.vfs.now() });
  f.lv.mp = abs;
  return 0;
}

export function umount(ctx, args) {
  const p = getopts(args, 'v');
  if (p.bad) return badOpt(ctx, 'umount', 'umount [-v] special | mount_point', p.bad, 2);
  const { os } = ctx.state;
  if (p.rest.length !== 1) {
    ctx.err('usage: umount [-v] special | mount_point\n');
    return 2;
  }
  const t = p.rest[0];
  const abs = ctx.vfs.stat(t, ctx.state.cwd) ? ctx.vfs.abs(t, ctx.state.cwd) : t;
  const i = os.mounts.findIndex((m) => m.mp === abs || m.dev === t);
  if (i < 0) {
    ctx.err(`umount: cannot unmount ${t} : Invalid argument\n`);
    return 1;
  }
  const m = os.mounts[i];
  const cwdIn = ctx.state.cwd === m.mp || ctx.state.cwd.startsWith(m.mp === '/' ? '//' : m.mp + '/');
  if (['/', '/stand', '/usr', '/var', '/opt', '/tmp', '/home'].includes(m.mp) || cwdIn) {
    ctx.err(`umount: cannot unmount ${m.mp} : Device busy\n`);
    return 1;
  }
  os.mounts.splice(i, 1);
  const f = findLv(ctx.state, m.dev);
  if (f) delete f.lv.mp;
  return 0;
}
