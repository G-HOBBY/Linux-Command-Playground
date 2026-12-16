import { dateParts } from '../../commands/util.js';
import { getopts, badOpt, pad, lpad, zNum, parseSize, table, ymdhm } from './lib.js';
import { findServices, startService } from './smf.js';

const KB = 1024;
const GB = 1024 ** 3;
const parentName = (n) => (n.includes('/') ? n.slice(0, n.lastIndexOf('/')) : '');
const poolName = (n) => n.split('/')[0].split('@')[0];

const DEFAULTS = { compression: 'off', atime: 'on', readonly: 'off', quota: 'none', reservation: 'none', recordsize: '128K', canmount: 'on', sharenfs: 'off', sharesmb: 'off', checksum: 'on', dedup: 'off', copies: '1', sync: 'standard', snapdir: 'hidden', primarycache: 'all', secondarycache: 'all', logbias: 'latency', refquota: 'none', refreservation: 'none', xattr: 'on', devices: 'on', exec: 'on', setuid: 'on', nbmand: 'off', encryption: 'off' };
const NOT_INHERITED = new Set(['quota', 'reservation', 'refquota', 'refreservation', 'canmount']);
const VALID_VALUES = {
  compression: /^(on|off|lzjb|lz4|zle|gzip(-[1-9])?)$/, atime: /^(on|off)$/, readonly: /^(on|off)$/, canmount: /^(on|off|noauto)$/, checksum: /^(on|off|fletcher2|fletcher4|sha256|sha512)$/,
  dedup: /^(on|off|verify)$/, copies: /^[123]$/, sync: /^(standard|always|disabled)$/, snapdir: /^(hidden|visible)$/, exec: /^(on|off)$/, setuid: /^(on|off)$/, devices: /^(on|off)$/,
};

export const usedOf = (os, ds) => ds.own + Object.values(os.datasets).filter((d) => parentName(d.name) === ds.name).reduce((a, c) => a + usedOf(os, c), 0);
const availOf = (os, name) => {
  const pool = os.pools[poolName(name)];
  const root = os.datasets[pool.name];
  let avail = Math.max(0, pool.size - usedOf(os, root));
  for (let n = name.split('@')[0]; n; n = parentName(n)) {
    const ds = os.datasets[n];
    const q = ds?.props.quota;
    if (q && q !== 'none') avail = Math.min(avail, Math.max(0, (parseSize(q) ?? Infinity) - usedOf(os, ds)));
  }
  return avail;
};

function propOf(os, ds, prop) {
  if (prop === 'mountpoint') {
    const mp = mountpointOf(os, ds.name);
    const local = ds.props.mountpoint;
    return [mp ?? '-', ds.type === 'volume' ? 'default' : local ? 'local' : parentName(ds.name) ? `inherited from ${ancestorWith(os, ds, 'mountpoint')}` : 'default'];
  }
  if (ds.props[prop] !== undefined) return [ds.props[prop], 'local'];
  if (prop in DEFAULTS) {
    if (!NOT_INHERITED.has(prop)) {
      let p = parentName(ds.name);
      while (p) {
        if (os.datasets[p]?.props[prop] !== undefined) return [os.datasets[p].props[prop], `inherited from ${p}`];
        p = parentName(p);
      }
    }
    return [DEFAULTS[prop], 'default'];
  }
  return null;
}

function ancestorWith(os, ds, prop) {
  let p = parentName(ds.name);
  while (p) {
    if (os.datasets[p]?.props[prop] !== undefined) return p;
    p = parentName(p);
  }
  return ds.name;
}

export function mountpointOf(os, name) {
  const ds = os.datasets[name];
  if (!ds || ds.type === 'volume') return null;
  const local = ds.props.mountpoint;
  if (local !== undefined) return local;
  const p = parentName(name);
  if (!p) return `/${name}`;
  const pm = mountpointOf(os, p);
  if (!pm || pm === 'legacy' || pm === 'none') return pm;
  return `${pm === '/' ? '' : pm}/${name.slice(name.lastIndexOf('/') + 1)}`;
}

const mountable = (os, ds) => {
  const mp = mountpointOf(os, ds.name);
  return ds.type === 'filesystem' && mp && mp.startsWith('/') && (propOf(os, ds, 'canmount')?.[0] ?? 'on') === 'on';
};

// 데이터셋의 마운트 위치를 가상 파일시스템에 맞춘다.
export function syncMounts(vfs, os) {
  const list = Object.values(os.datasets).sort((a, b) => a.name.split('/').length - b.name.split('/').length || (a.name < b.name ? -1 : 1));
  for (const ds of list) {
    if (ds.unmounted || !mountable(os, ds)) {
      ds.mounted = null;
      continue;
    }
    const mp = mountpointOf(os, ds.name);
    if (ds.mounted === mp) continue;
    const old = ds.mounted && ds.mounted !== '/' ? vfs.stat(ds.mounted, '/', false) : null;
    if (!vfs.stat(mp, '/', false)) {
      if (old) {
        vfs.mkdirp(mp.slice(0, mp.lastIndexOf('/')) || '/', '/');
        vfs.put(mp, '/', old);
        vfs.remove(ds.mounted, '/');
      } else vfs.mkdirp(mp, '/', { owner: 'root', group: 'root' });
    }
    ds.mounted = mp;
  }
}

export function mountTable(ctx) {
  const os = ctx.state.os;
  const t = [];
  const zfsRow = (ds) => {
    const used = ds.refer;
    const avail = availOf(os, ds.name);
    return { fs: ds.name, mp: ds.mounted, type: 'zfs', size: used + avail, used };
  };
  const mounted = Object.values(os.datasets).filter((d) => d.mounted);
  const root = mounted.find((d) => d.mounted === '/');
  if (root) t.push(zfsRow(root));
  const pseudo = [['/devices', 'devfs'], ['/dev', 'dev'], ['/system/contract', 'ctfs'], ['/proc', 'proc'], ['/etc/mnttab', 'mntfs'], ['/system/volatile', 'tmpfs'], ['/system/object', 'objfs'], ['/etc/dfs/sharetab', 'sharefs']];
  for (const [mp, type] of pseudo) t.push({ fs: type === 'tmpfs' ? 'swap' : mp.split('/').pop() === 'devices' ? '/devices' : type === 'devfs' ? '/devices' : type === 'dev' ? '/dev' : type === 'mntfs' ? 'mnttab' : type === 'sharefs' ? 'sharefs' : type, mp, type, size: type === 'tmpfs' ? 3.5 * GB : 0, used: type === 'tmpfs' ? 1.2 * KB * KB : 0 });
  t.push({ fs: 'fd', mp: '/dev/fd', type: 'fd', size: 0, used: 0 });
  for (const ds of mounted) if (ds !== root) t.push(zfsRow(ds));
  t.push({ fs: 'swap', mp: '/tmp', type: 'tmpfs', size: 3.5 * GB, used: 80 * KB });
  for (const m of os.extraMounts ?? []) t.push({ fs: m.fs, mp: m.mp, type: m.type, size: m.size, used: 0, at: m.at });
  return t;
}

function newDataset(os, name, o = {}) {
  const ds = { name, type: 'filesystem', own: 31 * KB, refer: 31 * KB, props: {}, origin: null, mounted: null, created: o.created, ...o };
  os.datasets[name] = ds;
  return ds;
}

export function installZfs(os) {
  os.mountTable = mountTable;
  os.addDataset = (name, { own, mountpoint, origin }) => {
    const ds = newDataset(os, name, { own, refer: own, origin: origin ?? null, created: os.boot });
    ds.props.mountpoint = mountpoint;
    ds.props.canmount = 'noauto';
  };
  for (const ds of Object.values(os.datasets)) ds.created ??= os.boot;
  for (const ds of Object.values(os.datasets)) ds.mounted = mountable(os, ds) ? mountpointOf(os, ds.name) : null;
}

export function record(ctx, pool, cmd) {
  const p = ctx.state.os.pools[pool];
  if (!p) return;
  const a = dateParts(ctx.vfs.now(), ctx.state.tz);
  const mi = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(a.mon) + 1;
  p.history.push(`${a.year}-${String(mi).padStart(2, '0')}-${String(a.day).padStart(2, '0')}.${a.hh}:${a.mm}:${a.ss} ${cmd}`);
}

export function needRoot(ctx, name) {
  if (ctx.state.user === 'root') return false;
  ctx.err(`cannot ${name}: permission denied\n`);
  return true;
}

// ---- zfs ----
function listZfs(ctx, args) {
  const p = getopts(args, 'rH', 'tods');
  if (p.bad) return badOpt(ctx, 'zfs list', 'zfs list [-r|-d depth] [-Hp] [-o property[,...]] [-t type[,...]] [filesystem|volume|snapshot] ...', p.bad);
  const os = ctx.state.os;
  const types = (p.vals.t ?? 'filesystem,volume').split(',');
  const all = types.includes('all');
  const wantFs = all || types.includes('filesystem') || types.includes('volume');
  const wantSnap = all || types.includes('snapshot');
  const cols = (p.vals.o ?? 'name,used,avail,refer,mountpoint').split(',');
  let roots = p.rest;
  const out = [];
  const matches = (name) => !roots.length || roots.some((r) => name === r || (p.flags.has('r') && name.startsWith(r + '/')) || (p.vals.d && name.startsWith(r + '/') && name.split('/').length - r.split('/').length <= Number(p.vals.d)));
  for (const r of roots) {
    if (!os.datasets[r] && !os.snapshots[r]) {
      ctx.err(`cannot open '${r}': dataset does not exist\n`);
      return 1;
    }
  }
  const names = Object.keys(os.datasets).sort();
  for (const n of names) {
    const ds = os.datasets[n];
    if (wantFs && matches(n) && (all || types.includes(ds.type))) out.push({ kind: 'ds', ds });
    if (wantSnap) {
      for (const s of Object.values(os.snapshots).filter((x) => x.ds === n).sort((a, b) => a.created - b.created)) if (matches(n) || roots.includes(s.name)) out.push({ kind: 'snap', s });
    }
  }
  if (!out.length) {
    if (!p.rest.length) ctx.out('no datasets available\n');
    return 0;
  }
  const val = (e, c) => {
    const d = e.kind === 'ds' ? e.ds : os.datasets[e.s.ds];
    if (c === 'name') return e.kind === 'ds' ? d.name : e.s.name;
    if (c === 'used') return zNum(e.kind === 'ds' ? usedOf(os, d) : e.s.used ?? 0);
    if (c === 'avail' || c === 'available') return e.kind === 'ds' ? zNum(availOf(os, d.name)) : '-';
    if (c === 'refer' || c === 'referenced') return zNum(e.kind === 'ds' ? d.refer : e.s.refer);
    if (c === 'mountpoint') return e.kind === 'ds' ? (d.type === 'volume' ? '-' : mountpointOf(os, d.name) ?? 'none') : '-';
    if (c === 'type') return e.kind === 'ds' ? d.type : 'snapshot';
    if (c === 'origin') return d.origin ?? '-';
    if (c === 'compression' || c === 'quota' || c === 'compressratio') return c === 'compressratio' ? '1.00x' : propOf(os, d, c)[0];
    return '-';
  };
  const rows = out.map((e) => cols.map((c) => val(e, c)));
  if (p.flags.has('H')) {
    ctx.out(rows.map((r) => r.join('\t')).join('\n') + '\n');
    return 0;
  }
  const head = cols.map((c) => c.toUpperCase().replace('AVAILABLE', 'AVAIL').replace('REFERENCED', 'REFER'));
  const all2 = [head, ...rows];
  const w = cols.map((_, i) => Math.max(...all2.map((r) => r[i].length)));
  const right = (c) => ['used', 'avail', 'available', 'refer', 'referenced'].includes(c);
  ctx.out(all2.map((r) => r.map((c, i) => (i === r.length - 1 ? (right(cols[i]) ? lpad(c, w[i]) : c) : right(cols[i]) ? lpad(c, w[i]) : pad(c, w[i])) ).join('  ')).join('\n') + '\n');
  return 0;
}

function createZfs(ctx, args) {
  const p = getopts(args, 'pu', 'oV');
  if (p.bad) return badOpt(ctx, 'zfs create', 'zfs create [-pu] [-o property=value]... filesystem\n       zfs create [-ps] [-b blocksize] [-o property=value]... -V size volume', p.bad);
  if (needRoot(ctx, 'create')) return 1;
  const os = ctx.state.os;
  const name = p.rest[0];
  if (!name || p.rest.length > 1) {
    ctx.err('missing dataset argument\nusage:\n\tcreate [-pu] [-o property=value] ... <filesystem>\n\tcreate [-ps] [-b blocksize] [-o property=value] ... -V <size> <volume>\n');
    return 2;
  }
  if (!os.pools[poolName(name)]) {
    ctx.err(`cannot create '${name}': no such pool '${poolName(name)}'\n`);
    return 1;
  }
  if (os.datasets[name]) {
    ctx.err(`cannot create '${name}': dataset already exists\n`);
    return 1;
  }
  const par = parentName(name);
  if (!os.datasets[par]) {
    if (!p.flags.has('p')) {
      ctx.err(`cannot create '${name}': parent does not exist\n`);
      return 1;
    }
    const chain = [];
    for (let q = par; q && !os.datasets[q]; q = parentName(q)) chain.unshift(q);
    for (const q of chain) newDataset(os, q, { created: ctx.vfs.now(), own: 31 * KB, refer: 31 * KB });
  }
  const o = { created: ctx.vfs.now() };
  if (p.vals.V) {
    const sz = parseSize(p.vals.V);
    if (!sz) {
      ctx.err(`cannot create '${name}': 'volsize' must be a number\n`);
      return 1;
    }
    Object.assign(o, { type: 'volume', own: 64 * KB, refer: 64 * KB });
    o.props = { volsize: p.vals.V };
  }
  const ds = newDataset(os, name, o);
  if (!ds.props) ds.props = {};
  const optArgs = args.filter((a, i) => args[i - 1] === '-o');
  for (const kv of optArgs) {
    const [k, v] = kv.split('=');
    if (!(k in DEFAULTS) && k !== 'mountpoint') {
      delete os.datasets[name];
      ctx.err(`cannot create '${name}': invalid property '${k}'\n`);
      return 2;
    }
    ds.props[k] = v;
  }
  syncMounts(ctx.vfs, os);
  record(ctx, poolName(name), `zfs create ${args.join(' ')}`);
  return 0;
}

function childrenOf(os, name) {
  return Object.values(os.datasets).filter((d) => d.name.startsWith(name + '/')).map((d) => d.name).sort();
}
function snapsOf(os, name) {
  return Object.values(os.snapshots).filter((s) => s.ds === name).sort((a, b) => a.created - b.created);
}

function destroyZfs(ctx, args) {
  const p = getopts(args, 'rRfnvpd');
  if (p.bad) return badOpt(ctx, 'zfs destroy', 'zfs destroy [-fnpRrv] <filesystem|volume>\n       zfs destroy [-dnpRrv] <filesystem|volume>@<snap>[%<snap>][,...]', p.bad);
  if (needRoot(ctx, 'destroy')) return 1;
  const os = ctx.state.os;
  const name = p.rest[0];
  if (!name) {
    ctx.err('missing dataset argument\nusage:\n\tdestroy [-fnpRrv] <filesystem|volume>\n\tdestroy [-dnpRrv] <filesystem|volume>@<snap>[%<snap>][,...]\n');
    return 2;
  }
  if (name.includes('@')) {
    const s = os.snapshots[name];
    if (!s) {
      ctx.err(`could not find any snapshots to destroy; check snapshot names.\n`);
      return 1;
    }
    if (s.holds?.length) {
      ctx.err(`cannot destroy snapshot ${name}: dataset is busy\n`);
      return 1;
    }
    const clones = Object.values(os.datasets).filter((d) => d.origin === name);
    if (clones.length && !p.flags.has('R')) {
      ctx.err(`cannot destroy '${name}': snapshot has dependent clones\nuse '-R' to destroy the following datasets:\n${clones.map((c) => c.name).join('\n')}\n`);
      return 1;
    }
    if (destroyReport(ctx, p, [name, ...clones.map((c) => c.name)], (s.used ?? 0) + clones.reduce((a, c) => a + c.own, 0))) return 0;
    for (const c of clones) removeDataset(ctx, c.name);
    delete os.snapshots[name];
    record(ctx, poolName(name), `zfs destroy ${args.join(' ')}`);
    return 0;
  }
  const ds = os.datasets[name];
  if (!ds) {
    ctx.err(`cannot open '${name}': dataset does not exist\n`);
    return 1;
  }
  if (ds.mounted === '/' || name === poolName(name) && Object.values(os.bes).some((b) => b.active) && os.pools[name].props.bootfs) {
    ctx.err(`cannot destroy '${name}': dataset is busy\n`);
    return 1;
  }
  const kids = childrenOf(os, name);
  const snaps = snapsOf(os, name);
  if ((kids.length || snaps.length) && !p.flags.has('r') && !p.flags.has('R')) {
    ctx.err(`cannot destroy '${name}': filesystem has ${kids.length ? 'children' : 'children'}\nuse '-r' to destroy the following datasets:\n${[...kids, ...snaps.map((s) => s.name)].join('\n')}\n`);
    return 1;
  }
  const dependents = Object.values(os.datasets).filter((d) => d.origin && (snaps.some((s) => s.name === d.origin) || kids.some((k) => d.origin.startsWith(k + '@'))));
  if (dependents.length && !p.flags.has('R')) {
    ctx.err(`cannot destroy '${name}': filesystem has dependent clones\nuse '-R' to destroy the following datasets:\n${dependents.map((d) => d.name).join('\n')}\n`);
    return 1;
  }
  const victims = [...snaps.map((x) => x.name), ...dependents.map((d) => d.name), ...[...kids].reverse(), name];
  const reclaim = [ds, ...kids.map((k) => os.datasets[k]), ...dependents].reduce((a, d) => a + d.own, 0);
  if (destroyReport(ctx, p, victims, reclaim)) return 0;
  for (const d of dependents) removeDataset(ctx, d.name);
  for (const k of [...kids].reverse()) removeDataset(ctx, k);
  removeDataset(ctx, name);
  record(ctx, poolName(name), `zfs destroy ${args.join(' ')}`);
  return 0;
}

// -n(실행 안 함) 이나 -v(자세히) 일 때 대상과 회수 용량을 출력한다. -n 이면 true(실제 삭제 생략).
function destroyReport(ctx, p, names, reclaim) {
  const dry = p.flags.has('n');
  if (p.flags.has('v')) {
    for (const n of names) ctx.out(`${dry ? 'would' : 'will'} destroy ${n}\n`);
    ctx.out(`${dry ? 'would' : 'will'} reclaim ${zNum(reclaim)}\n`);
  }
  return dry;
}

function removeDataset(ctx, name) {
  const os = ctx.state.os;
  const ds = os.datasets[name];
  if (!ds) return;
  for (const s of snapsOf(os, name)) delete os.snapshots[s.name];
  if (ds.mounted && ds.mounted !== '/' && ctx.vfs.stat(ds.mounted, '/', false)) {
    const inside = ctx.state.cwd === ds.mounted || ctx.state.cwd.startsWith(ds.mounted + '/');
    if (inside) ctx.state.cwd = '/';
    const hasMountedKid = Object.values(os.datasets).some((d) => d.name.startsWith(name + '/') && d.mounted);
    if (!hasMountedKid) ctx.vfs.remove(ds.mounted, '/');
  }
  delete os.datasets[name];
}

// 공유를 만들면 NFS 서버 서비스가 꺼져 있을 때 함께 켠다.
export function enableNfsServer(ctx) {
  const [s] = findServices(ctx.state.os, 'svc:/network/nfs/server:default');
  if (s && s.state === 'disabled') startService(ctx, s);
}

function setZfs(ctx, args) {
  if (needRoot(ctx, 'set')) return 1;
  const os = ctx.state.os;
  if (args.length < 2 || !args[0].includes('=')) {
    ctx.err('missing property=value argument\nusage:\n\tset <property=value> ... <filesystem|volume|snapshot> ...\n');
    return 2;
  }
  const kv = args.filter((a) => a.includes('='));
  const names = args.filter((a) => !a.includes('='));
  for (const n of names) {
    const ds = os.datasets[n];
    if (!ds) {
      ctx.err(`cannot open '${n}': dataset does not exist\n`);
      return 1;
    }
    for (const x of kv) {
      const i = x.indexOf('=');
      const k = x.slice(0, i);
      const v = x.slice(i + 1);
      if (!(k in DEFAULTS) && !['mountpoint', 'volsize'].includes(k)) {
        ctx.err(`cannot set property for '${n}': invalid property '${k}'\n`);
        return 2;
      }
      if (VALID_VALUES[k] && !VALID_VALUES[k].test(v)) {
        ctx.err(`cannot set property for '${n}': '${k}' must be one of ${VALID_VALUES[k].source.replace(/[()^$]/g, '').replace(/\|/g, ', ')}\n`);
        return 2;
      }
      if ((k === 'quota' || k === 'reservation') && v !== 'none' && !parseSize(v)) {
        ctx.err(`cannot set property for '${n}': '${k}' must be a number\n`);
        return 2;
      }
      if (k === 'quota' && v !== 'none' && parseSize(v) < usedOf(os, ds)) {
        ctx.err(`cannot set property for '${n}': size is less than current used or reserved space\n`);
        return 1;
      }
      if (k === 'mountpoint' && !(v === 'none' || v === 'legacy' || v.startsWith('/'))) {
        ctx.err(`cannot set property for '${n}': 'mountpoint' must be an absolute path, 'legacy', or 'none'\n`);
        return 2;
      }
      ds.props[k] = v;
      if (k === 'sharenfs' && v !== 'off') enableNfsServer(ctx);
    }
  }
  syncMounts(ctx.vfs, os);
  record(ctx, poolName(names[0]), `zfs set ${args.join(' ')}`);
  return 0;
}

function getZfs(ctx, args) {
  const p = getopts(args, 'rHp', 'osdt');
  if (p.bad) return badOpt(ctx, 'zfs get', 'zfs get [-rHp] [-d max] [-o "all" | field[,...]] [-t type[,...]] [-s source[,...]] <"all" | property[,...]> [filesystem|volume|snapshot] ...', p.bad);
  const os = ctx.state.os;
  const [propSpec, ...names] = p.rest;
  if (!propSpec) {
    ctx.err('missing property argument\nusage:\n\tget [-rHp] [-d max] [-o "all" | field[,...]] [-t type[,...]] [-s source[,...]] <"all" | property[,...]> [filesystem|volume|snapshot] ...\n');
    return 2;
  }
  const targets = names.length ? names : Object.keys(os.datasets).sort();
  const rows = [];
  for (const n of targets) {
    if (!os.datasets[n]) {
      ctx.err(`cannot open '${n}': dataset does not exist\n`);
      return 1;
    }
    const list = p.flags.has('r') ? [n, ...childrenOf(os, n)] : [n];
    for (const t of list) {
      const ds = os.datasets[t];
      const base = ['type', 'creation', 'used', 'available', 'referenced', 'compressratio', 'mounted', 'origin', 'mountpoint'];
      const props = propSpec === 'all' ? [...base, ...Object.keys(DEFAULTS)] : propSpec.split(',');
      for (const k of props) {
        let v;
        let src = '-';
        if (k === 'type') v = ds.type;
        else if (k === 'creation') v = ymdhm(ds.created, ctx.state.tz);
        else if (k === 'used') v = p.flags.has('p') ? String(Math.round(usedOf(os, ds))) : zNum(usedOf(os, ds));
        else if (k === 'available') v = p.flags.has('p') ? String(Math.round(availOf(os, t))) : zNum(availOf(os, t));
        else if (k === 'referenced') v = p.flags.has('p') ? String(Math.round(ds.refer)) : zNum(ds.refer);
        else if (k === 'compressratio') v = '1.00x';
        else if (k === 'mounted') v = ds.mounted ? 'yes' : 'no';
        else if (k === 'origin') v = ds.origin ?? '-';
        else if (k === 'name') v = t;
        else {
          const r = propOf(os, ds, k);
          if (!r) {
            ctx.err(`cannot open '${t}': invalid property '${k}'\n`);
            return 2;
          }
          [v, src] = r;
        }
        if (propSpec === 'all' && v === '-' && k === 'origin') continue;
        rows.push([t, k, v, src]);
      }
    }
  }
  if (p.flags.has('H')) ctx.out(rows.map((r) => r.join('\t')).join('\n') + '\n');
  else ctx.out(table([['NAME', 'PROPERTY', 'VALUE', 'SOURCE'], ...rows], { gap: 2 }) + '\n');
  return 0;
}

function snapshotZfs(ctx, args) {
  const p = getopts(args, 'r', 'o');
  if (p.bad) return badOpt(ctx, 'zfs snapshot', 'zfs snapshot [-r] [-o property=value]... <filesystem|volume>@<snap> ...', p.bad);
  if (needRoot(ctx, 'create snapshot')) return 1;
  const os = ctx.state.os;
  if (!p.rest.length) {
    ctx.err('missing snapshot argument\nusage:\n\tsnapshot [-r] [-o property=value] ... <filesystem|volume>@<snap> ...\n');
    return 2;
  }
  for (const full of p.rest) {
    const [dsn, snap] = full.split('@');
    if (!snap) {
      ctx.err(`cannot create snapshot '${full}': missing '@' delimiter in snapshot name\n`);
      return 1;
    }
    if (!os.datasets[dsn]) {
      ctx.err(`cannot open '${dsn}': dataset does not exist\n`);
      return 1;
    }
    const targets = p.flags.has('r') ? [dsn, ...childrenOf(os, dsn)] : [dsn];
    for (const t of targets) {
      const name = `${t}@${snap}`;
      if (os.snapshots[name]) {
        ctx.err(`cannot create snapshot '${name}': dataset already exists\n`);
        return 1;
      }
      os.snapshots[name] = { name, ds: t, snap, refer: os.datasets[t].refer, used: 0, created: ctx.vfs.now(), content: snapshotTree(ctx, os.datasets[t]) };
    }
    record(ctx, poolName(dsn), `zfs snapshot ${args.join(' ')}`);
  }
  return 0;
}

function snapshotTree(ctx, ds) {
  if (!ds.mounted) return null;
  const n = ctx.vfs.stat(ds.mounted, '/', false);
  return n ? ctx.vfs.clone(n) : null;
}

function cloneZfs(ctx, args) {
  const p = getopts(args, 'p', 'o');
  if (p.bad) return badOpt(ctx, 'zfs clone', 'zfs clone [-p] [-o property=value]... <snapshot> <filesystem|volume>', p.bad);
  if (needRoot(ctx, 'create')) return 1;
  const os = ctx.state.os;
  const [snap, name] = p.rest;
  if (!snap || !name) {
    ctx.err('missing source dataset argument\nusage:\n\tclone [-p] [-o property=value] ... <snapshot> <filesystem|volume>\n');
    return 2;
  }
  const s = os.snapshots[snap];
  if (!s) {
    ctx.err(`cannot open '${snap}': dataset does not exist\n`);
    return 1;
  }
  if (os.datasets[name]) {
    ctx.err(`cannot create '${name}': dataset already exists\n`);
    return 1;
  }
  if (!os.datasets[parentName(name)] && !p.flags.has('p')) {
    ctx.err(`cannot create '${name}': parent does not exist\n`);
    return 1;
  }
  const src = os.datasets[s.ds];
  const ds = newDataset(os, name, { type: src.type, own: 0, refer: s.refer, origin: snap, created: ctx.vfs.now() });
  syncMounts(ctx.vfs, os);
  if (s.content && ds.mounted) {
    const target = ctx.vfs.stat(ds.mounted, '/', false);
    if (target) target.children = ctx.vfs.clone(s.content).children;
  }
  record(ctx, poolName(name), `zfs clone ${args.join(' ')}`);
  return 0;
}

function rollbackZfs(ctx, args) {
  const p = getopts(args, 'rRf');
  if (p.bad) return badOpt(ctx, 'zfs rollback', 'zfs rollback [-rRf] <snapshot>', p.bad);
  if (needRoot(ctx, 'rollback')) return 1;
  const os = ctx.state.os;
  const name = p.rest[0];
  const s = name && os.snapshots[name];
  if (!s) {
    ctx.err(name ? `cannot open '${name}': dataset does not exist\n` : 'missing snapshot argument\nusage:\n\trollback [-rRf] <snapshot>\n');
    return name ? 1 : 2;
  }
  const later = snapsOf(os, s.ds).filter((x) => x.created > s.created || (x.created.getTime() === s.created.getTime() && x.name > s.name));
  if (later.length && !p.flags.has('r') && !p.flags.has('R')) {
    ctx.err(`cannot rollback to '${name}': more recent snapshots or bookmarks exist\nuse '-r' to force deletion of the following snapshots and bookmarks:\n${later.map((x) => x.name).join('\n')}\n`);
    return 1;
  }
  for (const x of later) delete os.snapshots[x.name];
  const ds = os.datasets[s.ds];
  if (s.content && ds.mounted) {
    const target = ctx.vfs.stat(ds.mounted, '/', false);
    if (target) {
      const keep = Object.entries(target.children).filter(([, v]) => v.zfsMount);
      target.children = ctx.vfs.clone(s.content).children;
      for (const [k, v] of keep) target.children[k] = v;
    }
  }
  record(ctx, poolName(name), `zfs rollback ${args.join(' ')}`);
  return 0;
}

function renameZfs(ctx, args) {
  const p = getopts(args, 'pru');
  if (p.bad) return badOpt(ctx, 'zfs rename', 'zfs rename [-f] <filesystem|volume|snapshot> <filesystem|volume|snapshot>', p.bad);
  if (needRoot(ctx, 'rename')) return 1;
  const os = ctx.state.os;
  const [from, to] = p.rest;
  if (!from || !to) {
    ctx.err('missing source dataset argument\nusage:\n\trename [-f] <filesystem|volume|snapshot> <filesystem|volume|snapshot>\n');
    return 2;
  }
  if (from.includes('@')) {
    const s = os.snapshots[from];
    if (!s) {
      ctx.err(`cannot open '${from}': dataset does not exist\n`);
      return 1;
    }
    const nn = to.includes('@') ? to : `${s.ds}@${to}`;
    delete os.snapshots[from];
    os.snapshots[nn] = { ...s, name: nn, snap: nn.split('@')[1] };
    for (const d of Object.values(os.datasets)) if (d.origin === from) d.origin = nn;
    return 0;
  }
  const ds = os.datasets[from];
  if (!ds) {
    ctx.err(`cannot open '${from}': dataset does not exist\n`);
    return 1;
  }
  if (os.datasets[to]) {
    ctx.err(`cannot rename to '${to}': dataset already exists\n`);
    return 1;
  }
  if (!os.datasets[parentName(to)]) {
    ctx.err(`cannot create '${to}': parent does not exist\n`);
    return 1;
  }
  for (const n of [from, ...childrenOf(os, from)]) {
    const d = os.datasets[n];
    delete os.datasets[n];
    d.name = to + n.slice(from.length);
    os.datasets[d.name] = d;
    for (const s of Object.values(os.snapshots).filter((x) => x.ds === n)) {
      delete os.snapshots[s.name];
      os.snapshots[`${d.name}@${s.snap}`] = { ...s, name: `${d.name}@${s.snap}`, ds: d.name };
    }
  }
  syncMounts(ctx.vfs, os);
  record(ctx, poolName(to), `zfs rename ${args.join(' ')}`);
  return 0;
}

function mountZfs(ctx, args, un) {
  const os = ctx.state.os;
  const p = getopts(args, 'avfO', 'o');
  if (p.bad) return badOpt(ctx, un ? 'zfs unmount' : 'zfs mount', un ? 'zfs unmount [-f] -a | <filesystem|mountpoint>' : 'zfs mount [-vO] [-o opts] <-a | filesystem>', p.bad);
  if (!un && !p.rest.length && !p.flags.has('a')) {
    const rows = Object.values(os.datasets).filter((d) => d.mounted).sort((a, b) => a.name.localeCompare(b.name)).map((d) => [d.name, d.mounted]);
    const w = Math.max(30, ...rows.map((r) => r[0].length + 2));
    ctx.out(rows.map((r) => pad(r[0], w) + r[1]).join('\n') + '\n');
    return 0;
  }
  if (needRoot(ctx, un ? 'unmount' : 'mount')) return 1;
  const targets = p.flags.has('a') ? Object.values(os.datasets) : p.rest.map((n) => os.datasets[n] ?? Object.values(os.datasets).find((d) => d.mounted === n));
  for (const [i, ds] of targets.entries()) {
    if (!ds) {
      ctx.err(`cannot open '${p.rest[i]}': dataset does not exist\n`);
      return 1;
    }
    if (un) {
      if (ds.mounted === '/' || ctx.state.cwd === ds.mounted || ctx.state.cwd.startsWith(ds.mounted + '/')) {
        ctx.err(`cannot unmount '${ds.mounted}': Device busy\n`);
        return 1;
      }
      ds.unmounted = true;
    } else {
      if (ds.mounted) {
        ctx.err(`cannot mount '${ds.name}': filesystem already mounted\n`);
        return 1;
      }
      ds.unmounted = false;
    }
  }
  syncMounts(ctx.vfs, os);
  return 0;
}

export const zfsExtra = {};
export const zpoolExtra = {};

export async function zfs(ctx, args) {
  const [sub, ...rest] = args;
  const t = { list: listZfs, create: createZfs, destroy: destroyZfs, set: setZfs, get: getZfs, snapshot: snapshotZfs, clone: cloneZfs, rollback: rollbackZfs, rename: renameZfs, mount: (c, a) => mountZfs(c, a, false), unmount: (c, a) => mountZfs(c, a, true), umount: (c, a) => mountZfs(c, a, true), ...zfsExtra };
  if (!sub) {
    ctx.err('missing command\nusage: zfs command args ...\nwhere \'command\' is one of the following:\n\n\tcreate | destroy | snapshot | rollback | clone | rename | list | set | get | mount | unmount\n');
    return 2;
  }
  if (!t[sub]) {
    ctx.err(`unrecognized command '${sub}'\nusage: zfs command args ...\n`);
    return 2;
  }
  return t[sub](ctx, rest);
}

// ---- zpool ----
export function vdevSpec(args) {
  const vdevs = [];
  let cur = null;
  for (const a of args) {
    if (['mirror', 'raidz', 'raidz1', 'raidz2', 'raidz3'].includes(a)) {
      cur = { type: a === 'raidz1' ? 'raidz' : a, disks: [] };
      vdevs.push(cur);
    } else if (['spare', 'log', 'cache'].includes(a)) cur = { type: a, disks: [] }, vdevs.push(cur);
    else if (cur) cur.disks.push(a);
    else vdevs.push({ type: 'disk', disks: [a] });
  }
  return vdevs;
}

export const diskName = (d) => d.replace(/^\/dev\/r?dsk\//, '').replace(/s\d+$/, '');

export function vdevSize(os, v) {
  const sizes = v.disks.map((d) => os.disks.find((x) => x.name === diskName(d))?.size ?? 0);
  const min = Math.min(...sizes);
  if (v.type === 'mirror') return min;
  if (v.type === 'raidz') return min * (sizes.length - 1);
  if (v.type === 'raidz2') return min * (sizes.length - 2);
  if (v.type === 'disk') return sizes[0];
  return 0;
}

export function checkVdevs(ctx, vdevs) {
  const os = ctx.state.os;
  const min = { mirror: 2, raidz: 2, raidz2: 3 };
  for (const v of vdevs) {
    if (min[v.type] && v.disks.length < min[v.type]) {
      ctx.err(`invalid vdev specification: ${v.type} requires at least ${min[v.type]} devices\n`);
      return 1;
    }
    for (const d of v.disks) {
      const dn = diskName(d);
      const disk = os.disks.find((x) => x.name === dn);
      if (!disk) {
        ctx.err(`cannot open '${d}': no such device in /dev/dsk\nmust be a full path or shorthand device name\n`);
        return 1;
      }
      if (disk.pool) {
        ctx.err(`invalid vdev specification\nuse '-f' to override the following errors:\n/dev/dsk/${dn}s0 is part of active pool '${disk.pool}'\n`);
        return 1;
      }
    }
  }
  return 0;
}

const OFFLINE_NOTE = "status: One or more devices has been taken offline by the administrator.\n\tSufficient replicas exist for the pool to continue functioning in a\n\tdegraded state.\naction: Online the device using 'zpool online' or replace the device with\n\t'zpool replace'.\n";

function statusVdevs(pool) {
  const rows = [[pool.name, pool.health]];
  for (const v of pool.vdevs) {
    const st = (d) => (pool.offline?.includes(d) ? 'OFFLINE' : 'ONLINE');
    if (v.type === 'disk') rows.push(['  ' + v.disks[0], st(v.disks[0])]);
    else {
      const vst = v.disks.some((d) => pool.offline?.includes(d)) && v.type !== 'spare' ? 'DEGRADED' : 'ONLINE';
      rows.push(['  ' + (v.type === 'mirror' ? 'mirror-0' : v.type === 'raidz' ? 'raidz1-0' : v.type + '-0'), vst]);
      for (const d of v.disks) rows.push(['    ' + d, st(d)]);
    }
  }
  return rows;
}

function zpoolList(ctx, args) {
  const p = getopts(args, 'H', 'o');
  if (p.bad) return badOpt(ctx, 'zpool list', 'zpool list [-Hv] [-o property[,...]] [-T d|u] [pool] ... [interval [count]]', p.bad);
  const os = ctx.state.os;
  const names = p.rest.length ? p.rest : Object.keys(os.pools);
  for (const n of names) {
    if (!os.pools[n]) {
      ctx.err(`cannot open '${n}': no such pool\n`);
      return 1;
    }
  }
  if (!names.length) {
    ctx.out('no pools available\n');
    return 0;
  }
  const rows = names.map((n) => {
    const pl = os.pools[n];
    const alloc = usedOf(os, os.datasets[n]);
    return [n, zNum(pl.size), zNum(alloc), zNum(pl.size - alloc), `${Math.round((alloc / pl.size) * 100)}%`, '1.00x', pl.health, pl.altroot];
  });
  if (p.flags.has('H')) {
    ctx.out(rows.map((r) => r.join('\t')).join('\n') + '\n');
    return 0;
  }
  const all = [['NAME', 'SIZE', 'ALLOC', 'FREE', 'CAP', 'DEDUP', 'HEALTH', 'ALTROOT'], ...rows];
  const w = all[0].map((_, i) => Math.max(...all.map((r) => r[i].length)));
  ctx.out(all.map((r) => r.map((c, i) => (i === 0 || i >= 6 ? pad(c, w[i]) : lpad(c, w[i]))).join('  ').trimEnd()).join('\n') + '\n');
  return 0;
}

function zpoolStatus(ctx, args) {
  const p = getopts(args, 'xvDl');
  if (p.bad) return badOpt(ctx, 'zpool status', 'zpool status [-vx] [-T d|u] [pool] ... [interval [count]]', p.bad);
  const os = ctx.state.os;
  const names = p.rest.length ? p.rest : Object.keys(os.pools);
  if (!names.length) {
    ctx.out('no pools available\n');
    return 0;
  }
  if (p.flags.has('x') && names.every((n) => os.pools[n]?.health === 'ONLINE')) {
    ctx.out(p.rest.length ? `pool '${p.rest[0]}' is healthy\n` : 'all pools are healthy\n');
    return 0;
  }
  for (const n of names) {
    const pl = os.pools[n];
    if (!pl) {
      ctx.err(`cannot open '${n}': no such pool\n`);
      return 1;
    }
    const scan = scanLine(ctx, pl);
    const rows = statusVdevs(pl);
    const w = Math.max(10, ...rows.map((r) => r[0].length)) + 2;
    ctx.out(`  pool: ${n}\n state: ${pl.health}\n${pl.offline?.length ? OFFLINE_NOTE : ''}  scan: ${scan}\nconfig:\n\n        ${pad('NAME', w)}${pad('STATE', 10)}READ WRITE CKSUM\n`);
    for (const r of rows) ctx.out(`        ${pad(r[0], w)}${pad(r[1], 10)}${lpad(0, 4)} ${lpad(0, 5)} ${lpad(0, 5)}\n`);
    ctx.out('\nerrors: No known data errors\n');
    if (names.length > 1 && n !== names[names.length - 1]) ctx.out('\n');
  }
  return 0;
}

function zpoolCreate(ctx, args) {
  const p = getopts(args, 'fn', 'moRO');
  if (p.bad) return badOpt(ctx, 'zpool create', 'zpool create [-fn] [-o property=value] ... [-O file-system-property=value] ... [-m mountpoint] [-R root] <pool> <vdev> ...', p.bad);
  if (needRoot(ctx, 'create pool')) return 1;
  const os = ctx.state.os;
  const [name, ...specs] = p.rest;
  if (!name || !specs.length) {
    ctx.err('missing pool name argument\nusage: create [-fnd] [-B] [-o property=value] ... [-O file-system-property=value] ... [-m mountpoint] [-R root] <pool> <vdev> ...\n');
    return 2;
  }
  if (os.pools[name] || os.datasets[name]) {
    ctx.err(`cannot create '${name}': pool already exists\n`);
    return 1;
  }
  if (!/^[A-Za-z][\w.:-]*$/.test(name) || ['mirror', 'raidz', 'spare', 'log', 'cache'].includes(name)) {
    ctx.err(`cannot create '${name}': invalid pool name\n`);
    return 1;
  }
  const vdevs = vdevSpec(specs);
  const bad = checkVdevs(ctx, vdevs);
  if (bad) return bad;
  const data = vdevs.filter((v) => !['spare', 'log', 'cache'].includes(v.type));
  const size = data.reduce((a, v) => a + vdevSize(os, v), 0);
  if (p.flags.has('n')) {
    ctx.out(`would create '${name}' with the following layout:\n\n\t${name}\n${vdevs.map((v) => (v.type === 'disk' ? `\t  ${v.disks[0]}` : `\t  ${v.type}\n${v.disks.map((d) => `\t    ${d}`).join('\n')}`)).join('\n')}\n`);
    return 0;
  }
  for (const v of vdevs) for (const d of v.disks) os.disks.find((x) => x.name === diskName(d)).pool = name;
  os.pools[name] = { name, size: size * 0.99, health: 'ONLINE', vdevs: vdevs.map((v) => ({ ...v, disks: v.disks.map(diskName) })), altroot: '-', scrub: null, scan: null, history: [], props: { autoexpand: 'off', autoreplace: 'off', listsnapshots: 'off', version: '51' } };
  const ds = newDataset(os, name, { own: 107 * KB, refer: 107 * KB, created: ctx.vfs.now() });
  if (p.vals.m) ds.props.mountpoint = p.vals.m;
  syncMounts(ctx.vfs, os);
  record(ctx, name, `zpool create ${args.join(' ')}`);
  return 0;
}

function zpoolDestroy(ctx, args) {
  const p = getopts(args, 'f');
  if (p.bad) return badOpt(ctx, 'zpool destroy', 'zpool destroy [-f] <pool>', p.bad);
  if (needRoot(ctx, 'destroy pool')) return 1;
  const os = ctx.state.os;
  const name = p.rest[0];
  if (!name) {
    ctx.err('missing pool argument\nusage: destroy [-f] <pool>\n');
    return 2;
  }
  if (!os.pools[name]) {
    ctx.err(`cannot open '${name}': no such pool\n`);
    return 1;
  }
  if (os.pools[name].props.bootfs) {
    ctx.err(`cannot destroy '${name}': pool is busy\n`);
    return 1;
  }
  for (const k of [...childrenOf(os, name)].reverse()) removeDataset(ctx, k);
  removeDataset(ctx, name);
  for (const d of os.disks) if (d.pool === name) d.pool = null;
  delete os.pools[name];
  return 0;
}

function zpoolAdd(ctx, args) {
  const p = getopts(args, 'fn');
  if (p.bad) return badOpt(ctx, 'zpool add', 'zpool add [-fn] [-o property=value] <pool> <vdev> ...', p.bad);
  if (needRoot(ctx, 'add to pool')) return 1;
  const os = ctx.state.os;
  const [name, ...specs] = p.rest;
  const pl = os.pools[name];
  if (!pl) {
    ctx.err(name ? `cannot open '${name}': no such pool\n` : 'missing pool name argument\nusage: add [-fn] [-o property=value] <pool> <vdev> ...\n');
    return name ? 1 : 2;
  }
  const vdevs = vdevSpec(specs);
  const bad = checkVdevs(ctx, vdevs);
  if (bad) return bad;
  for (const v of vdevs) for (const d of v.disks) os.disks.find((x) => x.name === diskName(d)).pool = name;
  pl.vdevs.push(...vdevs.map((v) => ({ ...v, disks: v.disks.map(diskName) })));
  pl.size += vdevs.reduce((a, v) => a + vdevSize(os, v), 0) * 0.99;
  record(ctx, name, `zpool add ${args.join(' ')}`);
  return 0;
}

function zpoolIostat(ctx, args) {
  const p = getopts(args, 'vl');
  if (p.bad) return badOpt(ctx, 'zpool iostat', 'zpool iostat [-v] [-T d|u] [pool] ... [interval [count]]', p.bad);
  const os = ctx.state.os;
  const names = p.rest.filter((x) => os.pools[x]);
  const list = names.length ? names : Object.keys(os.pools);
  ctx.out('               capacity     operations    bandwidth\npool        alloc   free   read  write   read  write\n----------  -----  -----  -----  -----  -----  -----\n');
  for (const n of list) {
    const pl = os.pools[n];
    const a = usedOf(os, os.datasets[n]);
    ctx.out(`${pad(n, 10)}  ${lpad(zNum(a), 5)}  ${lpad(zNum(pl.size - a), 5)}  ${lpad(2, 5)}  ${lpad(5, 5)}  ${lpad('45.6K', 5)}  ${lpad('102K', 5)}\n`);
    if (p.flags.has('v')) for (const r of statusVdevs(pl).slice(1)) ctx.out(`${pad(r[0].replace(/^ /, ''), 10)}  ${lpad('-', 5)}  ${lpad('-', 5)}  ${lpad(2, 5)}  ${lpad(5, 5)}  ${lpad('45.6K', 5)}  ${lpad('102K', 5)}\n`);
  }
  return 0;
}

function zpoolHistory(ctx, args) {
  const os = ctx.state.os;
  const names = args.filter((a) => !a.startsWith('-'));
  const list = names.length ? names : Object.keys(os.pools);
  for (const n of list) {
    if (!os.pools[n]) {
      ctx.err(`cannot open '${n}': no such pool\n`);
      return 1;
    }
    ctx.out(`History for '${n}':\n${os.pools[n].history.join('\n')}${os.pools[n].history.length ? '\n' : ''}\n`);
  }
  return 0;
}

function zpoolScrub(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, 's');
  const pl = os.pools[p.rest[0]];
  if (!pl) {
    ctx.err(p.rest[0] ? `cannot open '${p.rest[0]}': no such pool\n` : 'missing pool name argument\nusage: scrub [-s] <pool> ...\n');
    return p.rest[0] ? 1 : 2;
  }
  if (needRoot(ctx, 'scrub')) return 1;
  finishScrub(ctx, pl);
  if (p.flags.has('s')) {
    if (!pl.scrubRun) {
      ctx.err(`cannot cancel scrubbing ${pl.name}: there is no active scrub\n`);
      return 1;
    }
    pl.scrubRun = null;
    pl.scanCancel = scanDate(ctx, ctx.vfs.now());
  } else {
    if (pl.scrubRun) {
      ctx.err(`cannot scrub ${pl.name}: currently scrubbing; use 'zpool scrub -s' to cancel current scrub\n`);
      return 1;
    }
    pl.scrubRun = { start: ctx.vfs.now() };
    pl.scanCancel = null;
  }
  record(ctx, pl.name, `zpool scrub ${args.join(' ')}`);
  return 0;
}

const SCRUB_RATE = 125 * 1024 * 1024;

function scanDate(ctx, d) {
  const a = dateParts(d, ctx.state.tz);
  return `${a.wd} ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} ${a.year}`;
}

// 점검 시간은 할당 용량을 125MB/s 로 읽는다고 보고 정한다. 끝난 점검은 scan 줄로 확정한다.
function scrubTotal(ctx, pl) {
  return Math.max(1, usedOf(ctx.state.os, ctx.state.os.datasets[pl.name]));
}

function finishScrub(ctx, pl) {
  const run = pl.scrubRun;
  if (!run) return;
  const durMs = (scrubTotal(ctx, pl) / SCRUB_RATE) * 1000;
  const end = new Date(run.start.getTime() + durMs);
  if (ctx.vfs.now() < end) return;
  pl.scan = scanDate(ctx, end);
  pl.scanMin = Math.floor(durMs / 60000);
  pl.scanCancel = null;
  pl.scrubRun = null;
}

function scanLine(ctx, pl) {
  finishScrub(ctx, pl);
  if (pl.scrubRun) {
    const total = scrubTotal(ctx, pl);
    const done = Math.min(total, Math.max(0, ((ctx.vfs.now() - pl.scrubRun.start) / 1000) * SCRUB_RATE));
    const left = Math.max(0, Math.ceil((total - done) / SCRUB_RATE));
    return `scrub in progress since ${scanDate(ctx, pl.scrubRun.start)}\n    ${zNum(done)} scanned out of ${zNum(total)} at ${zNum(SCRUB_RATE)}/s, ${Math.floor(left / 3600)}h${Math.floor((left % 3600) / 60)}m to go\n    0 repaired, ${((done / total) * 100).toFixed(2)}% done`;
  }
  if (pl.scanCancel) return `scrub canceled on ${pl.scanCancel}`;
  return pl.scan ? `scrub repaired 0 in 0h${pl.scanMin ?? 0}m with 0 errors on ${pl.scan}` : 'none requested';
}

function zpoolGetSet(ctx, args, set) {
  const os = ctx.state.os;
  const p = getopts(args, 'Hp', 'o');
  if (set) {
    if (needRoot(ctx, 'set property')) return 1;
    const [kv, name] = p.rest;
    const pl = os.pools[name];
    if (!kv?.includes('=') || !pl) {
      ctx.err(!pl && name ? `cannot open '${name}': no such pool\n` : 'missing property=value argument\nusage: set <property=value> <pool>\n');
      return !pl && name ? 1 : 2;
    }
    const [k, v] = kv.split('=');
    if (!(k in pl.props)) {
      ctx.err(`cannot set property for '${name}': invalid property '${k}'\n`);
      return 2;
    }
    pl.props[k] = v;
    return 0;
  }
  const [spec, ...names] = p.rest;
  if (!spec) {
    ctx.err('missing property argument\nusage: get [-Hp] [-o "all" | field[,...]] <"all" | property[,...]> <pool> ...\n');
    return 2;
  }
  const list = names.length ? names : Object.keys(os.pools);
  const rows = [];
  for (const n of list) {
    const pl = os.pools[n];
    if (!pl) {
      ctx.err(`cannot open '${n}': no such pool\n`);
      return 1;
    }
    const alloc = usedOf(os, os.datasets[n]);
    const all = { size: zNum(pl.size), allocated: zNum(alloc), free: zNum(pl.size - alloc), capacity: `${Math.round((alloc / pl.size) * 100)}%`, health: pl.health, ...pl.props };
    const keys = spec === 'all' ? Object.keys(all) : spec.split(',');
    for (const k of keys) {
      if (!(k in all)) {
        ctx.err(`cannot open '${n}': invalid property '${k}'\n`);
        return 2;
      }
      rows.push([n, k, String(all[k]), k in pl.props ? 'default' : '-']);
    }
  }
  if (p.flags.has('H')) ctx.out(rows.map((r) => r.join('\t')).join('\n') + '\n');
  else ctx.out(table([['NAME', 'PROPERTY', 'VALUE', 'SOURCE'], ...rows], { gap: 2 }) + '\n');
  return 0;
}

function zpoolExportImport(ctx, args, imp) {
  const os = ctx.state.os;
  os.exported ??= {};
  if (needRoot(ctx, imp ? 'import' : 'export')) return 1;
  const p = getopts(args, 'fadD', 'd');
  const name = p.rest[0];
  if (!imp) {
    const pl = os.pools[name];
    if (!pl) {
      ctx.err(name ? `cannot open '${name}': no such pool\n` : 'missing pool argument\nusage: export [-f] <pool> ...\n');
      return name ? 1 : 2;
    }
    if (pl.props.bootfs) {
      ctx.err(`cannot export '${name}': pool is busy\n`);
      return 1;
    }
    const ds = [name, ...childrenOf(os, name)].map((n) => os.datasets[n]);
    for (const d of ds) {
      d.unmounted = true;
    }
    syncMounts(ctx.vfs, os);
    for (const d of [...ds].reverse()) if (ctx.vfs.stat(`/${name}`, '/', false) && d.name === name) ctx.vfs.remove(`/${name}`, '/');
    os.exported[name] = { pool: pl, datasets: ds, snaps: Object.values(os.snapshots).filter((s) => poolName(s.name) === name) };
    for (const d of ds) delete os.datasets[d.name];
    for (const s of os.exported[name].snaps) delete os.snapshots[s.name];
    delete os.pools[name];
    record(ctx, name, 'zpool export ' + args.join(' '));
    return 0;
  }
  const names = Object.keys(os.exported);
  if (!name) {
    if (!names.length) {
      ctx.out('no pools available to import\n');
      return 0;
    }
    for (const n of names) {
      const e = os.exported[n];
      ctx.out(`   pool: ${n}\n     id: ${(1234567890123456789n + BigInt(n.length)).toString()}\n  state: ONLINE\n action: The pool can be imported using its name or numeric identifier.\n config:\n\n\t${pad(n, 12)}ONLINE\n${e.pool.vdevs.map((v) => v.disks.map((d) => `\t  ${pad(d, 10)}ONLINE`).join('\n')).join('\n')}\n`);
    }
    return 0;
  }
  const e = os.exported[name];
  if (!e) {
    ctx.err(`cannot import '${name}': no such pool available\n`);
    return 1;
  }
  os.pools[name] = e.pool;
  for (const d of e.datasets) {
    d.unmounted = false;
    d.mounted = null;
    os.datasets[d.name] = d;
  }
  for (const s of e.snaps) os.snapshots[s.name] = s;
  delete os.exported[name];
  syncMounts(ctx.vfs, os);
  record(ctx, name, 'zpool import ' + args.join(' '));
  return 0;
}

export async function zpool(ctx, args) {
  const [sub, ...rest] = args;
  const t = {
    list: zpoolList, status: zpoolStatus, create: zpoolCreate, destroy: zpoolDestroy, add: zpoolAdd, iostat: zpoolIostat, history: zpoolHistory, scrub: zpoolScrub,
    get: (c, a) => zpoolGetSet(c, a, false), set: (c, a) => zpoolGetSet(c, a, true), export: (c, a) => zpoolExportImport(c, a, false), import: (c, a) => zpoolExportImport(c, a, true),
    clear: () => 0,
    ...zpoolExtra,
  };
  if (!sub) {
    ctx.err('missing command\nusage: zpool command args ...\nwhere \'command\' is one of the following:\n\n\tcreate | destroy | add | list | iostat | status | scrub | import | export | get | set | history\n');
    return 2;
  }
  if (!t[sub]) {
    ctx.err(`unrecognized command '${sub}'\nusage: zpool command args ...\n`);
    return 2;
  }
  return t[sub](ctx, rest);
}

// ---- mount, umount ----
export function mount(ctx, args) {
  const os = ctx.state.os;
  if (!args.length) {
    for (const m of mountTable(ctx)) {
      const opt = m.type === 'zfs' ? 'read/write/setuid/devices/rstchown/nonbmand/exec/xattr/atime/zone=global/sharezone=0' : 'read/write/setuid/devices/rstchown/dev=4400000';
      ctx.out(`${m.mp} on ${m.fs} ${opt} on ${mdyhmsLong(m.at ?? os.boot, ctx.state.tz)}\n`);
    }
    return 0;
  }
  const dsn = args.find((a) => os.datasets[a]);
  if (dsn) return mountZfs(ctx, [dsn], false);
  const fi = args.indexOf('-F');
  if (fi >= 0 && args[fi + 1] === 'tmpfs') return mountTmpfs(ctx, args.filter((_, i) => i !== fi && i !== fi + 1));
  ctx.err('mount: 이 형태의 mount 는 이 시뮬레이터에서 지원하지 않습니다 (zfs mount 를 사용하세요)\n');
  return 2;
}

function mountTmpfs(ctx, args) {
  const os = ctx.state.os;
  if (ctx.state.user !== 'root') {
    ctx.err('mount: must be root\n');
    return 1;
  }
  const p = getopts(args, 'O', 'o');
  const [fs, mp] = p.rest;
  if (!fs || !mp) {
    ctx.err('Usage: mount [-F tmpfs] [-o options] swap mount_point\n');
    return 2;
  }
  const abs = ctx.vfs.abs(mp, ctx.state.cwd);
  const node = ctx.vfs.stat(abs, '/', false);
  if (!node || node.type !== 'd') {
    ctx.err(`mount: ${mp} No such file or directory\n`);
    return 1;
  }
  const rows = (os.extraMounts ??= []);
  if (rows.some((m) => m.mp === abs) || Object.values(os.datasets).some((d) => d.mounted === abs)) {
    ctx.err(`mount: ${fs} is already mounted or ${abs} is busy\n`);
    return 1;
  }
  const sz = /(?:^|,)size=(\d+[kmgKMG]?)/.exec(p.vals.o ?? '');
  rows.push({ fs, mp: abs, type: 'tmpfs', size: sz ? parseSize(sz[1].toUpperCase()) ?? 3.5 * GB : 3.5 * GB, at: ctx.vfs.now() });
  return 0;
}

function mdyhmsLong(d, tz) {
  const a = dateParts(d, tz);
  return `${a.wd} ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} ${a.year}`;
}

export function umount(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, 'f');
  if (p.bad) return badOpt(ctx, 'umount', 'umount [-f] [-V] [-o specific_options] {special | mount_point}', p.bad);
  const t = p.rest[0];
  if (!t) {
    ctx.err('Usage:\numount [-f] [-V] [-o specific_options] {special | mount_point}\n');
    return 2;
  }
  const ex = (os.extraMounts ?? []).find((m) => m.mp === t || m.mp === ctx.vfs.abs(t, ctx.state.cwd));
  if (ex) {
    if (ctx.state.cwd === ex.mp || ctx.state.cwd.startsWith(ex.mp + '/')) {
      ctx.err(`umount: ${ex.mp} busy\n`);
      return 1;
    }
    os.extraMounts = os.extraMounts.filter((m) => m !== ex);
    return 0;
  }
  const ds = os.datasets[t] ?? Object.values(os.datasets).find((d) => d.mounted === t);
  if (!ds || !ds.mounted) {
    ctx.err(`umount: ${t} not mounted\n`);
    return 2;
  }
  return mountZfs(ctx, [ds.name], true);
}

// ---- beadm ----
export function beadm(ctx, args) {
  const os = ctx.state.os;
  const [sub, ...rest] = args;
  if (!sub) {
    ctx.err('Usage:\n\tbeadm subcommand cmd_options\n\n\tsubcommands:\n\n\tbeadm activate beName\n\tbeadm create [-a] [-d description] [-e non-activeBeName | beName@snapshot] [-o property=value] ... [-p zpool] beName\n\tbeadm create beName@snapshot\n\tbeadm destroy [-fF] beName | beName@snapshot\n\tbeadm list [-a | -ds] [-H] [beName]\n\tbeadm mount beName mountpoint\n\tbeadm rename beName newBeName\n\tbeadm unmount [-f] beName\n');
    return 1;
  }
  const flags = (b) => `${b.active ? 'N' : '-'}${b.nextBoot ? 'R' : '-'}`.replace('--', '-');
  if (sub === 'list') {
    const p = getopts(args.slice(1), 'adsH');
    if (p.bad) return badOpt(ctx, 'beadm list', 'beadm list [-a | -ds] [-H] [beName]', p.bad, 1);
    let list = os.bes;
    if (p.rest[0]) {
      list = list.filter((b) => b.name === p.rest[0]);
      if (!list.length) {
        ctx.err(`beadm: BE ${p.rest[0]} does not exist\n`);
        return 1;
      }
    }
    const rows = list.map((b) => [b.name, flags(b), b.active ? '/' : b.mountpoint, zNum(b.space), b.policy, ymdhm(b.created, ctx.state.tz)]);
    if (p.flags.has('H')) {
      ctx.out(rows.map((r) => r.join(';')).join('\n') + '\n');
      return 0;
    }
    const all = [['BE', 'Flags', 'Mountpoint', 'Space', 'Policy', 'Created'], ['--', '-----', '----------', '-----', '------', '-------'], ...rows];
    const w = all[0].map((_, i) => Math.max(...all.map((r) => r[i].length)));
    ctx.out(all.map((r) => r.map((c, i) => (i === r.length - 1 ? c : pad(c, w[i] + 1))).join('')).join('\n') + '\n');
    return 0;
  }
  if (ctx.state.user !== 'root') {
    ctx.err('beadm: Permission denied\n');
    return 1;
  }
  if (sub === 'create') {
    const p = getopts(rest, 'a', 'depo');
    if (p.bad) return badOpt(ctx, 'beadm create', 'beadm create [-a] [-d description] [-e non-activeBeName | beName@snapshot] [-o property=value] ... [-p zpool] beName', p.bad, 1);
    const name = p.rest[0];
    if (!name) {
      ctx.err('beadm: BE 이름을 지정하세요\n');
      return 1;
    }
    if (os.bes.some((b) => b.name === name)) {
      ctx.err(`beadm: BE (${name}) already exists\n`);
      return 1;
    }
    const src = os.bes.find((b) => b.name === (p.vals.e ?? os.bes.find((x) => x.active).name));
    if (!src) {
      ctx.err(`beadm: BE ${p.vals.e} does not exist\n`);
      return 1;
    }
    os.bes.push({ name, active: false, nextBoot: false, mountpoint: '-', space: 120 * 1024 * 1024, policy: 'static', created: ctx.vfs.now(), desc: p.vals.d ?? '' });
    os.addDataset(`rpool/ROOT/${name}`, { own: 120 * 1024 * 1024, mountpoint: '/', origin: `rpool/ROOT/${src.name}@${name}` });
    if (p.flags.has('a')) {
      for (const b of os.bes) b.nextBoot = b.name === name;
    }
    return 0;
  }
  if (sub === 'activate') {
    const b = os.bes.find((x) => x.name === rest[0]);
    if (!b) {
      ctx.err(`beadm: ${rest[0] ?? ''}: BE does not exist\n`);
      return 1;
    }
    for (const x of os.bes) x.nextBoot = x === b;
    return 0;
  }
  if (sub === 'destroy') {
    const p = getopts(rest, 'fF');
    const b = os.bes.find((x) => x.name === p.rest[0]);
    if (!b) {
      ctx.err(`beadm: ${p.rest[0] ?? ''}: BE does not exist\n`);
      return 1;
    }
    if (b.active) {
      ctx.err(`beadm: Unable to destroy ${b.name}.\nCannot destroy the active boot environment.\n`);
      return 1;
    }
    if (b.nextBoot) {
      ctx.err(`beadm: Unable to destroy ${b.name}.\nCannot destroy the boot environment that will be active on the next boot.\n`);
      return 1;
    }
    if (!p.flags.has('F')) {
      return ctx.ask(`Are you sure you want to destroy ${b.name}?  This action cannot be undone(y/[n]): `).then((ans) => {
        if (!/^y(es)?$/i.test(ans.trim())) return 1;
        destroyBe(ctx, b);
        return 0;
      });
    }
    destroyBe(ctx, b);
    return 0;
  }
  if (sub === 'rename') {
    const [from, to] = rest;
    const b = os.bes.find((x) => x.name === from);
    if (!b || !to) {
      ctx.err(`beadm: ${from ?? ''}: BE does not exist\n`);
      return 1;
    }
    if (b.active) {
      ctx.err(`beadm: Renaming the active BE is not supported\n`);
      return 1;
    }
    b.name = to;
    const old = os.datasets[`rpool/ROOT/${from}`];
    if (old) {
      delete os.datasets[old.name];
      old.name = `rpool/ROOT/${to}`;
      os.datasets[old.name] = old;
    }
    return 0;
  }
  if (sub === 'mount' || sub === 'unmount') {
    const b = os.bes.find((x) => x.name === rest[0]);
    if (!b) {
      ctx.err(`beadm: ${rest[0] ?? ''}: BE does not exist\n`);
      return 1;
    }
    if (sub === 'mount') {
      if (!rest[1]) {
        ctx.err('Usage:\n\tbeadm mount beName mountpoint\n');
        return 1;
      }
      ctx.vfs.mkdirp(rest[1], ctx.state.cwd);
      b.mountpoint = ctx.vfs.abs(rest[1], ctx.state.cwd);
    } else b.mountpoint = '-';
    return 0;
  }
  ctx.err(`beadm: unknown subcommand: ${sub}\n`);
  return 1;
}

function destroyBe(ctx, b) {
  const os = ctx.state.os;
  os.bes = os.bes.filter((x) => x !== b);
  delete os.datasets[`rpool/ROOT/${b.name}`];
}

export function bootadm(ctx, args) {
  const sub = args[0];
  if (sub === 'update-archive') return 0;
  ctx.err('bootadm: 이 하위 명령은 이 시뮬레이터에서 지원하지 않습니다 (update-archive 만 지원)\n');
  return 2;
}

// 다른 모듈(zones, users)에서 쓰는 데이터셋 생성·삭제
export function createDataset(ctx, name, props = {}) {
  const os = ctx.state.os;
  if (os.datasets[name]) return os.datasets[name];
  const par = parentName(name);
  if (par && !os.datasets[par]) createDataset(ctx, par, {});
  const ds = newDataset(os, name, { created: ctx.vfs.now(), own: 31 * KB, refer: 31 * KB });
  Object.assign(ds.props, props);
  syncMounts(ctx.vfs, os);
  return ds;
}

export function destroyDataset(ctx, name) {
  const os = ctx.state.os;
  for (const k of [...childrenOf(os, name)].reverse()) removeDataset(ctx, k);
  removeDataset(ctx, name);
}
