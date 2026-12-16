// zfs, zpool 하위명령 중 zfs.js 에 없던 것들(send/receive, hold, allow, share, attach, replace 등).
import { zfs, zpoolExtra, zfsExtra, record, needRoot, vdevSize, checkVdevs, diskName } from './zfs.js';
import { getopts, badOpt, pad, mdyhms } from './lib.js';

const poolOf = (n) => n.split(/[/@]/)[0];

function noSuchPool(ctx, name) {
  ctx.err(name ? `cannot open '${name}': no such pool\n` : 'missing pool name argument\n');
  return name ? 1 : 2;
}

function snapNames(ctx, names, cmd) {
  const os = ctx.state.os;
  for (const n of names) {
    if (!os.snapshots[n]) {
      ctx.err(`cannot ${cmd} '${n}': dataset does not exist\n`);
      return false;
    }
  }
  return true;
}

// ---- zfs ----
zfsExtra.inherit = (ctx, args) => {
  const p = getopts(args, 'rS');
  if (p.bad) return badOpt(ctx, 'zfs inherit', 'zfs inherit [-rS] <property> <filesystem|volume|snapshot> ...', p.bad);
  if (needRoot(ctx, 'inherit')) return 1;
  const [prop, ...names] = p.rest;
  if (!prop || !names.length) {
    ctx.err('missing property argument\nusage:\n\tinherit [-rS] <property> <filesystem|volume|snapshot> ...\n');
    return 2;
  }
  const os = ctx.state.os;
  for (const n of names) {
    if (!os.datasets[n]) {
      ctx.err(`cannot open '${n}': dataset does not exist\n`);
      return 1;
    }
    delete os.datasets[n].props[prop];
  }
  record(ctx, poolOf(names[0]), `zfs inherit ${args.join(' ')}`);
  return 0;
};

zfsExtra.send = (ctx, args) => {
  const p = getopts(args, 'RDPenpvLcw', 'iI');
  if (p.bad) return badOpt(ctx, 'zfs send', 'zfs send [-DnPpRvLe] [-[iI] snapshot] <snapshot>', p.bad);
  const [snap] = p.rest;
  if (!snap) {
    ctx.err('missing snapshot argument\nusage:\n\tsend [-DnPpRvLe] [-[iI] snapshot] <snapshot>\n');
    return 2;
  }
  if (!snapNames(ctx, [snap], 'open')) return 1;
  if (ctx.isTty) {
    ctx.err('Error: Stream can not be written to a terminal.\nYou must redirect standard output.\n');
    return 1;
  }
  const s = ctx.state.os.snapshots[snap];
  if (p.flags.has('v')) ctx.err(`full send of ${snap} estimated size is ${Math.max(s.refer, 1)}\n`);
  ctx.out(`ZFSSTREAM ${snap} ${s.refer}\n`);
  return 0;
};

zfsExtra.receive = async (ctx, args) => {
  const p = getopts(args, 'FnuvdeK');
  if (p.bad) return badOpt(ctx, 'zfs receive', 'zfs receive [-vnFu] <filesystem|volume|snapshot>', p.bad);
  if (needRoot(ctx, 'receive')) return 1;
  const [target] = p.rest;
  if (!target) {
    ctx.err('missing snapshot argument\nusage:\n\treceive [-vnFu] <filesystem|volume|snapshot>\n\treceive [-vnFu] [-d | -e] <filesystem>\n');
    return 2;
  }
  const m = /^ZFSSTREAM (\S+@\S+) (\d+)/.exec(ctx.stdin ?? '');
  if (!m) {
    ctx.err('cannot receive: failed to read from stream\n');
    return 1;
  }
  const os = ctx.state.os;
  const [srcDs, srcSnap] = m[1].split('@');
  let dest = target;
  let snapName = srcSnap;
  if (target.includes('@')) [dest, snapName] = target.split('@');
  else if (p.flags.has('d')) dest = `${target}/${srcDs.split('/').slice(1).join('/')}`;
  else if (p.flags.has('e')) dest = `${target}/${srcDs.split('/').pop()}`;
  if (!os.pools[poolOf(dest)]) return noSuchPool(ctx, poolOf(dest));
  if (os.datasets[dest] && !p.flags.has('F')) {
    ctx.err(`cannot receive new filesystem stream: destination '${dest}' exists\nmust specify -F to overwrite it\n`);
    return 1;
  }
  if (os.snapshots[`${dest}@${snapName}`]) {
    ctx.err(`cannot receive new filesystem stream: destination has snapshot '${dest}@${snapName}'\n`);
    return 1;
  }
  if (p.flags.has('v')) ctx.out(`receiving full stream of ${m[1]} into ${dest}@${snapName}\nreceived ${m[2]}B stream in 1 seconds (${m[2]}B/sec)\n`);
  if (p.flags.has('n')) return 0;
  if (!os.datasets[dest]) {
    const r = await zfs(ctx, ['create', '-p', dest]);
    if (r !== 0) return r;
  }
  const r2 = await zfs(ctx, ['snapshot', `${dest}@${snapName}`]);
  if (r2 !== 0) return r2;
  os.snapshots[`${dest}@${snapName}`].refer = Number(m[2]);
  record(ctx, poolOf(dest), `zfs receive ${args.join(' ')}`);
  return 0;
};
zfsExtra.recv = zfsExtra.receive;

zfsExtra.hold = (ctx, args) => {
  const p = getopts(args, 'r');
  if (p.bad) return badOpt(ctx, 'zfs hold', 'zfs hold [-r] <tag> <snapshot> ...', p.bad);
  if (needRoot(ctx, 'hold')) return 1;
  const [tag, ...snaps] = p.rest;
  if (!tag || !snaps.length) {
    ctx.err('missing tag argument\nusage:\n\thold [-r] <tag> <snapshot> ...\n');
    return 2;
  }
  if (!snapNames(ctx, snaps, 'hold')) return 1;
  const os = ctx.state.os;
  for (const n of snaps) {
    const s = os.snapshots[n];
    s.holds ??= [];
    if (s.holds.some((h) => h.tag === tag)) {
      ctx.err(`cannot hold snapshot '${n}': tag already exists on this dataset\n`);
      return 1;
    }
    s.holds.push({ tag, at: ctx.vfs.now() });
  }
  return 0;
};

zfsExtra.holds = (ctx, args) => {
  const p = getopts(args, 'rH');
  if (p.bad) return badOpt(ctx, 'zfs holds', 'zfs holds [-rH] <snapshot> ...', p.bad);
  if (!p.rest.length) {
    ctx.err('missing snapshot argument\nusage:\n\tholds [-rH] <snapshot> ...\n');
    return 2;
  }
  if (!snapNames(ctx, p.rest, 'open')) return 1;
  const os = ctx.state.os;
  const rows = [];
  for (const n of p.rest) for (const h of os.snapshots[n].holds ?? []) rows.push([n, h.tag, mdyhms(h.at, ctx.state.tz)]);
  if (!p.flags.has('H')) {
    if (!rows.length) return 0;
    const w = Math.max(4, ...rows.map((r) => r[0].length)) + 2;
    const w2 = Math.max(3, ...rows.map((r) => r[1].length)) + 2;
    ctx.out(`${pad('NAME', w)}${pad('TAG', w2)}TIMESTAMP\n`);
    for (const r of rows) ctx.out(`${pad(r[0], w)}${pad(r[1], w2)}${r[2]}\n`);
  } else for (const r of rows) ctx.out(`${r[0]}\t${r[1]}\t${r[2]}\n`);
  return 0;
};

zfsExtra.release = (ctx, args) => {
  const p = getopts(args, 'r');
  if (p.bad) return badOpt(ctx, 'zfs release', 'zfs release [-r] <tag> <snapshot> ...', p.bad);
  if (needRoot(ctx, 'release')) return 1;
  const [tag, ...snaps] = p.rest;
  if (!tag || !snaps.length) {
    ctx.err('missing tag argument\nusage:\n\trelease [-r] <tag> <snapshot> ...\n');
    return 2;
  }
  if (!snapNames(ctx, snaps, 'release')) return 1;
  const os = ctx.state.os;
  for (const n of snaps) {
    const s = os.snapshots[n];
    if (!s.holds?.some((h) => h.tag === tag)) {
      ctx.err(`cannot release hold from snapshot '${n}': no such tag on this dataset\n`);
      return 1;
    }
    s.holds = s.holds.filter((h) => h.tag !== tag);
  }
  return 0;
};

zfsExtra.upgrade = (ctx, args) => {
  if (args.length && args[0] !== '-a' && args[0] !== '-r') {
    ctx.err('zfs upgrade: 이 옵션 조합은 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  }
  ctx.out('This system is currently running ZFS filesystem version 6.\n\nAll filesystems are formatted with the current version.\n');
  return 0;
};

zfsExtra.allow = (ctx, args) => {
  const os = ctx.state.os;
  const ds = args[args.length - 1];
  if (!ds || !os.datasets[ds]) {
    ctx.err(ds ? `cannot open '${ds}': dataset does not exist\n` : 'missing dataset argument\nusage:\n\tallow <filesystem|volume>\n\tallow [-ldug] <"everyone"|user|group>[,...] <perm>|@<setname>[,...] <filesystem|volume>\n');
    return ds ? 1 : 2;
  }
  const d = os.datasets[ds];
  d.allow ??= [];
  const rest = args.slice(0, -1);
  if (!rest.length) {
    if (!d.allow.length) return 0;
    ctx.out(`---- Permissions on ${ds} ${'-'.repeat(Math.max(4, 55 - ds.length))}\nLocal+Descendent permissions:\n${d.allow.map((a) => `\t${a.who} ${a.perms}`).join('\n')}\n`);
    return 0;
  }
  if (needRoot(ctx, 'allow')) return 1;
  const flags = rest.filter((a) => /^-[ldug]+$/.test(a)).join('');
  const body = rest.filter((a) => !/^-[ldug]+$/.test(a));
  if (body.length < 2) {
    ctx.err('missing permission list\nusage:\n\tallow [-ldug] <"everyone"|user|group>[,...] <perm>|@<setname>[,...] <filesystem|volume>\n');
    return 2;
  }
  const kind = flags.includes('g') ? 'group' : body[0] === 'everyone' ? 'everyone' : 'user';
  for (const w of body[0].split(',')) d.allow.push({ who: kind === 'everyone' ? 'everyone' : `${kind} ${w}`, perms: body[1] });
  return 0;
};

zfsExtra.unallow = (ctx, args) => {
  const os = ctx.state.os;
  const ds = args[args.length - 1];
  if (!ds || !os.datasets[ds]) {
    ctx.err(ds ? `cannot open '${ds}': dataset does not exist\n` : 'missing dataset argument\nusage:\n\tunallow [-rldug] <"everyone"|user|group>[,...] [<perm>|@<setname>[,...]] <filesystem|volume>\n');
    return ds ? 1 : 2;
  }
  if (needRoot(ctx, 'unallow')) return 1;
  const body = args.slice(0, -1).filter((a) => !/^-[rldug]+$/.test(a));
  const who = body[0];
  os.datasets[ds].allow = (os.datasets[ds].allow ?? []).filter((a) => !a.who.endsWith(who ?? '\0') || (body[1] && a.perms !== body[1]));
  return 0;
};

zfsExtra.share = (ctx, args) => {
  const p = getopts(args, 'a');
  if (p.bad) return badOpt(ctx, 'zfs share', 'zfs share -a | <filesystem>', p.bad);
  if (needRoot(ctx, 'share')) return 1;
  const os = ctx.state.os;
  if (p.flags.has('a')) return 0;
  const [ds] = p.rest;
  if (!ds) {
    ctx.err('missing filesystem argument\nusage:\n\tshare <-a | filesystem>\n');
    return 2;
  }
  if (!os.datasets[ds]) {
    ctx.err(`cannot open '${ds}': dataset does not exist\n`);
    return 1;
  }
  const v = os.datasets[ds].props.sharenfs ?? os.datasets[ds].props['share.nfs'];
  if (!v || v === 'off') {
    ctx.err(`cannot share '${ds}': legacy share\nuse share(8) to share this filesystem, or set the sharenfs property\n`);
    return 1;
  }
  os.datasets[ds].shared = true;
  return 0;
};

zfsExtra.unshare = (ctx, args) => {
  const p = getopts(args, 'a');
  if (p.bad) return badOpt(ctx, 'zfs unshare', 'zfs unshare -a | <filesystem>', p.bad);
  if (needRoot(ctx, 'unshare')) return 1;
  const os = ctx.state.os;
  if (p.flags.has('a')) {
    for (const d of Object.values(os.datasets)) d.shared = false;
    return 0;
  }
  const [ds] = p.rest;
  if (!ds || !os.datasets[ds]) {
    ctx.err(ds ? `cannot open '${ds}': dataset does not exist\n` : 'missing filesystem argument\nusage:\n\tunshare <-a | filesystem>\n');
    return ds ? 1 : 2;
  }
  os.datasets[ds].shared = false;
  return 0;
};

// ---- zpool ----
function poolArg(ctx, name) {
  const pl = ctx.state.os.pools[name];
  if (!pl) noSuchPool(ctx, name);
  return pl;
}

function findVdev(pl, dev) {
  const d = diskName(dev ?? '');
  return pl.vdevs.find((v) => v.disks.includes(d));
}

function refreshHealth(pl) {
  pl.health = pl.offline?.length ? 'DEGRADED' : 'ONLINE';
}

zpoolExtra.offline = (ctx, args) => {
  const p = getopts(args, 'ft');
  if (p.bad) return badOpt(ctx, 'zpool offline', 'zpool offline [-ft] <pool> <device> ...', p.bad);
  if (needRoot(ctx, 'offline')) return 1;
  const [name, ...devs] = p.rest;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!devs.length) {
    ctx.err('missing device name\nusage: offline [-ft] <pool> <device> ...\n');
    return 2;
  }
  for (const dev of devs) {
    const v = findVdev(pl, dev);
    if (!v) {
      ctx.err(`cannot offline ${dev}: no such device in pool\n`);
      return 1;
    }
    if (v.type === 'disk' || v.type === 'raidz' && v.disks.filter((d) => !pl.offline?.includes(d)).length < 2 || v.type === 'mirror' && v.disks.every((d) => d === diskName(dev) || pl.offline?.includes(d))) {
      ctx.err(`cannot offline ${dev}: no valid replicas\n`);
      return 1;
    }
    pl.offline ??= [];
    if (!pl.offline.includes(diskName(dev))) pl.offline.push(diskName(dev));
  }
  refreshHealth(pl);
  record(ctx, name, `zpool offline ${args.join(' ')}`);
  return 0;
};

zpoolExtra.online = (ctx, args) => {
  const p = getopts(args, 'e');
  if (p.bad) return badOpt(ctx, 'zpool online', 'zpool online [-e] <pool> <device> ...', p.bad);
  if (needRoot(ctx, 'online')) return 1;
  const [name, ...devs] = p.rest;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!devs.length) {
    ctx.err('missing device name\nusage: online [-e] <pool> <device> ...\n');
    return 2;
  }
  for (const dev of devs) {
    if (!findVdev(pl, dev)) {
      ctx.err(`cannot online ${dev}: no such device in pool\n`);
      return 1;
    }
    pl.offline = (pl.offline ?? []).filter((d) => d !== diskName(dev));
  }
  refreshHealth(pl);
  record(ctx, name, `zpool online ${args.join(' ')}`);
  return 0;
};

zpoolExtra.attach = (ctx, args) => {
  const p = getopts(args, 'f', 'o');
  if (p.bad) return badOpt(ctx, 'zpool attach', 'zpool attach [-f] [-o property=value] <pool> <device> <new-device>', p.bad);
  if (needRoot(ctx, 'attach')) return 1;
  const [name, cur, next] = p.rest;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!cur || !next) {
    ctx.err('missing <new_device> specification\nusage: attach [-f] [-o property=value] <pool> <device> <new-device>\n');
    return 2;
  }
  const v = findVdev(pl, cur);
  if (!v) {
    ctx.err(`cannot attach ${next} to ${cur}: no such device in pool\n`);
    return 1;
  }
  if (!['disk', 'mirror'].includes(v.type)) {
    ctx.err(`cannot attach ${next} to ${cur}: can only attach to mirrors and top-level disks\n`);
    return 1;
  }
  const os = ctx.state.os;
  const bad = checkVdevs(ctx, [{ type: 'disk', disks: [next] }]);
  if (bad) return bad;
  const nd = diskName(next);
  if ((os.disks.find((x) => x.name === nd)?.size ?? 0) < vdevSize(os, { type: 'disk', disks: v.disks.slice(0, 1) })) {
    ctx.err(`cannot attach ${next} to ${cur}: device is too small\n`);
    return 1;
  }
  os.disks.find((x) => x.name === nd).pool = name;
  if (v.type === 'disk') v.type = 'mirror';
  v.disks.push(nd);
  pl.scan = null;
  record(ctx, name, `zpool attach ${args.join(' ')}`);
  return 0;
};

zpoolExtra.detach = (ctx, args) => {
  if (needRoot(ctx, 'detach')) return 1;
  const [name, dev] = args;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!dev) {
    ctx.err('missing <device> specification\nusage: detach <pool> <device>\n');
    return 2;
  }
  const v = findVdev(pl, dev);
  if (!v) {
    ctx.err(`cannot detach ${dev}: no such device in pool\n`);
    return 1;
  }
  if (v.type !== 'mirror') {
    ctx.err(`cannot detach ${dev}: only applicable to mirror and replacing vdevs\n`);
    return 1;
  }
  const d = diskName(dev);
  if (v.disks.length < 3 && pl.vdevs.length === 1 && v.disks.length === 1) {
    ctx.err(`cannot detach ${dev}: no valid replicas\n`);
    return 1;
  }
  v.disks = v.disks.filter((x) => x !== d);
  if (v.disks.length === 1) v.type = 'disk';
  pl.offline = (pl.offline ?? []).filter((x) => x !== d);
  const disk = ctx.state.os.disks.find((x) => x.name === d);
  if (disk) disk.pool = null;
  refreshHealth(pl);
  record(ctx, name, `zpool detach ${args.join(' ')}`);
  return 0;
};

zpoolExtra.replace = (ctx, args) => {
  const p = getopts(args, 'f', 'o');
  if (p.bad) return badOpt(ctx, 'zpool replace', 'zpool replace [-f] [-o property=value] <pool> <device> [new-device]', p.bad);
  if (needRoot(ctx, 'replace')) return 1;
  const [name, old, next] = p.rest;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!old) {
    ctx.err('missing <device> specification\nusage: replace [-f] [-o property=value] <pool> <device> [new-device]\n');
    return 2;
  }
  const v = findVdev(pl, old);
  if (!v) {
    ctx.err(`cannot replace ${old} with ${next ?? old}: no such device in pool\n`);
    return 1;
  }
  const od = diskName(old);
  if (!next) {
    pl.offline = (pl.offline ?? []).filter((x) => x !== od);
    refreshHealth(pl);
    pl.scan = null;
    record(ctx, name, `zpool replace ${args.join(' ')}`);
    return 0;
  }
  const bad = checkVdevs(ctx, [{ type: 'disk', disks: [next] }]);
  if (bad) return bad;
  const os = ctx.state.os;
  const nd = diskName(next);
  v.disks = v.disks.map((x) => (x === od ? nd : x));
  os.disks.find((x) => x.name === nd).pool = name;
  const od2 = os.disks.find((x) => x.name === od);
  if (od2) od2.pool = null;
  pl.offline = (pl.offline ?? []).filter((x) => x !== od);
  refreshHealth(pl);
  record(ctx, name, `zpool replace ${args.join(' ')}`);
  return 0;
};

zpoolExtra.remove = (ctx, args) => {
  const p = getopts(args, 'nps');
  if (p.bad) return badOpt(ctx, 'zpool remove', 'zpool remove [-nps] <pool> <device> ...', p.bad);
  if (needRoot(ctx, 'remove')) return 1;
  const [name, ...devs] = p.rest;
  const pl = poolArg(ctx, name);
  if (!pl) return name ? 1 : 2;
  if (!devs.length) {
    ctx.err('missing device name\nusage: remove [-nps] <pool> <device> ...\n');
    return 2;
  }
  const os = ctx.state.os;
  for (const dev of devs) {
    const v = findVdev(pl, dev);
    if (!v) {
      ctx.err(`cannot remove ${dev}: no such device in pool\n`);
      return 1;
    }
    if (!['spare', 'cache', 'log'].includes(v.type)) {
      ctx.err(`cannot remove ${dev}: only inactive hot spares, cache, top-level, or log devices can be removed\n`);
      return 1;
    }
    const d = diskName(dev);
    v.disks = v.disks.filter((x) => x !== d);
    if (!v.disks.length) pl.vdevs = pl.vdevs.filter((x) => x !== v);
    const disk = os.disks.find((x) => x.name === d);
    if (disk) disk.pool = null;
  }
  record(ctx, name, `zpool remove ${args.join(' ')}`);
  return 0;
};

zpoolExtra.upgrade = (ctx, args) => {
  const p = getopts(args, 'av');
  if (p.bad) return badOpt(ctx, 'zpool upgrade', 'zpool upgrade [-v]\nzpool upgrade [-a | pool] ...', p.bad);
  if (p.flags.has('v')) {
    ctx.err('zpool upgrade: -v 의 버전 목록은 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  }
  for (const n of p.rest) if (!poolArg(ctx, n)) return 1;
  ctx.out('This system is currently running ZFS pool version 51.\n\nAll pools are formatted using this version.\n');
  return 0;
};

zpoolExtra.sync = (ctx, args) => {
  for (const n of args) if (!poolArg(ctx, n)) return 1;
  return 0;
};

zpoolExtra.reguid = (ctx, args) => {
  if (needRoot(ctx, 'reguid')) return 1;
  if (!args[0]) {
    ctx.err('missing pool name argument\nusage: reguid <pool>\n');
    return 2;
  }
  if (!poolArg(ctx, args[0])) return 1;
  record(ctx, args[0], `zpool reguid ${args[0]}`);
  return 0;
};

