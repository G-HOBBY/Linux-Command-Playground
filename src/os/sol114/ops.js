// 상태를 바꾸는 관리 명령: NFS 공유(share 계열), netadm 프로파일.
import { getopts, badOpt } from './lib.js';
import { enableNfsServer } from './zfs.js';
import { findServices } from './smf.js';

const ZFS_OPTS = 'sec=sys,rw';

const sharenfsOf = (os, ds) => {
  for (let n = ds.name; n; n = n.includes('/') ? n.slice(0, n.lastIndexOf('/')) : '') {
    const v = os.datasets[n]?.props.sharenfs;
    if (v !== undefined) return v;
  }
  return 'off';
};

// 직접 만든 공유와 zfs sharenfs 속성이 켜진 데이터셋의 공유를 합친 목록
export function shareList(os) {
  const rows = (os.shares ?? []).map((s) => ({ ...s, zfs: null }));
  for (const ds of Object.values(os.datasets)) {
    if (!ds.mounted || ds.type !== 'filesystem') continue;
    const v = sharenfsOf(os, ds);
    if (v === 'off') continue;
    rows.push({ name: `-@${ds.name}`, path: ds.mounted, proto: 'nfs', opts: v === 'on' ? ZFS_OPTS : `sec=sys,${v}`, desc: '', zfs: ds.name });
  }
  return rows.sort((a, b) => (a.path < b.path ? -1 : 1));
}

const needRoot = (ctx, name) => {
  if (ctx.state.user === 'root') return false;
  ctx.err(`${name}: Permission denied\n`);
  return true;
};

export function share(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, '', 'Fod');
  if (p.bad) return badOpt(ctx, 'share', 'share [-F fstype] [-o specific_options] [-d description] [pathname [resource]]', p.bad, 1);
  if (p.vals.F && p.vals.F !== 'nfs') {
    ctx.err(`share: ${p.vals.F} 공유는 이 시뮬레이터에서 지원하지 않습니다 (nfs 만 지원)\n`);
    return 2;
  }
  if (!p.rest.length) {
    for (const s of shareList(os)) ctx.out(`${s.name}\t${s.path}\t${s.proto}\t${s.opts}${s.desc ? `\t${s.desc}` : ''}\n`);
    return 0;
  }
  if (needRoot(ctx, 'share')) return 1;
  const path = ctx.vfs.abs(p.rest[0], ctx.state.cwd);
  const node = ctx.vfs.stat(path, '/', false);
  if (!node || node.type !== 'd') {
    ctx.err(`Could not share: ${path}: path doesn't exist\n`);
    return 1;
  }
  const given = p.vals.o ?? 'rw';
  const opts = /(^|,)sec=/.test(given) ? given : `sec=sys,${given}`;
  const name = p.rest[1] ?? path.slice(1).replace(/\//g, '_');
  const list = (os.shares ??= []);
  const old = list.findIndex((s) => s.path === path);
  const row = { name, path, proto: 'nfs', opts, desc: p.vals.d ?? '' };
  if (old >= 0) list[old] = row;
  else list.push(row);
  enableNfsServer(ctx);
  return 0;
}

export function unshare(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, '', 'Fo');
  if (p.bad) return badOpt(ctx, 'unshare', 'unshare [-F fstype] [-o specific_options] [pathname | resource]', p.bad, 1);
  if (!p.rest.length) {
    ctx.err('usage: unshare [-F fstype] [-o specific_options] [pathname | resource]\n');
    return 1;
  }
  if (needRoot(ctx, 'unshare')) return 1;
  const key = p.rest[0];
  const abs = key.startsWith('/') ? ctx.vfs.abs(key, ctx.state.cwd) : key;
  const hit = (os.shares ?? []).find((s) => s.path === abs || s.name === key);
  if (!hit) {
    const z = shareList(os).find((s) => s.zfs && (s.path === abs || s.name === key));
    ctx.err(z ? `unshare: ${abs}: ZFS 속성으로 공유된 항목입니다 (zfs set sharenfs=off ${z.zfs})\n` : `unshare: ${key}: not shared\n`);
    return 1;
  }
  os.shares = os.shares.filter((s) => s !== hit);
  return 0;
}

export function shareall(ctx) {
  if (needRoot(ctx, 'shareall')) return 1;
  if (shareList(ctx.state.os).length) enableNfsServer(ctx);
  return 0;
}

export function unshareall(ctx) {
  if (needRoot(ctx, 'unshareall')) return 1;
  ctx.state.os.shares = [];
  return 0;
}

export function showmount(ctx, args) {
  const p = getopts(args, 'ade');
  if (p.bad) return badOpt(ctx, 'showmount', 'showmount [-ade] [hostname]', p.bad, 1);
  const os = ctx.state.os;
  const host = p.rest[0] ?? ctx.state.hostname;
  const local = [ctx.state.hostname, 'localhost', '127.0.0.1'].includes(host);
  if (!p.flags.has('e') || p.flags.size > 1) {
    ctx.err('showmount: -e 만 지원합니다 (공유 목록 보기)\n');
    return 2;
  }
  if (!local) {
    if (host === 'filer') {
      ctx.out('export list for filer:\n/export/data (everyone)\n');
      return 0;
    }
    ctx.err(`showmount: ${host}: RPC: Program not registered\n`);
    return 1;
  }
  const [nfs] = findServices(os, 'svc:/network/nfs/server:default');
  if (!nfs || nfs.state !== 'online') {
    ctx.err(`showmount: ${host}: RPC: Program not registered\n`);
    return 1;
  }
  ctx.out(`export list for ${host}:\n`);
  for (const s of shareList(os).filter((x) => x.proto === 'nfs')) {
    const who = /(^|,)(rw|ro)=([^,]+)/.exec(s.opts);
    ctx.out(`${s.path} ${who ? `(${who[3]})` : '(everyone)'}\n`);
  }
  return 0;
}

// ---- netadm: 네트워크 프로파일 ----
const TYPES = ['ncp', 'loc'];

function profiles(os) {
  os.netProfiles ??= {
    ncp: { Automatic: 'disabled', DefaultFixed: 'online' },
    loc: { Automatic: 'offline', NoNet: 'offline', DefaultFixed: 'online' },
  };
  return os.netProfiles;
}

export function netadm(ctx, args) {
  const os = ctx.state.os;
  const prof = profiles(os);
  const [sub, ...rest] = args;
  if (!['list', 'enable', 'disable'].includes(sub ?? '')) {
    ctx.err(sub ? `netadm: unknown subcommand '${sub}'\n` : 'usage: netadm list [-p profile-type] [-c ncu-class] [profile-name]\n       netadm enable [-p profile-type] [-c ncu-class] profile-name\n       netadm disable [-p profile-type] [-c ncu-class] profile-name\n');
    return 2;
  }
  const p = getopts(rest, '', 'pc');
  if (p.bad) return badOpt(ctx, `netadm ${sub}`, `netadm ${sub} [-p profile-type] [-c ncu-class] [profile-name]`, p.bad, 2);
  if (p.vals.c) {
    ctx.err('netadm: -c (NCU 클래스) 는 이 시뮬레이터에서 지원하지 않습니다\n');
    return 2;
  }
  const type = p.vals.p;
  if (type && !TYPES.includes(type)) {
    ctx.err(`netadm: ${type} 프로파일 종류는 이 시뮬레이터에서 지원하지 않습니다 (ncp, loc)\n`);
    return 2;
  }
  const name = p.rest[0];
  if (sub === 'list') {
    const rows = [['TYPE', 'PROFILE', 'STATE']];
    for (const t of TYPES) {
      if (type && type !== t) continue;
      for (const [n, st] of Object.entries(prof[t])) if (!name || name === n) rows.push([t, n, st]);
    }
    if (name && rows.length === 1) {
      ctx.err(`netadm: ${name}: no such profile\n`);
      return 1;
    }
    const w = [12, 15];
    ctx.out(rows.map((r) => `${r[0].padEnd(w[0])}${r[1].padEnd(w[1])}${r[2]}`).join('\n') + '\n');
    return 0;
  }
  if (ctx.state.user !== 'root') {
    ctx.err('netadm: Insufficient privileges\n');
    return 1;
  }
  if (!type || !name) {
    ctx.err(`usage: netadm ${sub} -p profile-type profile-name\n`);
    return 2;
  }
  if (prof[type][name] === undefined) {
    ctx.err(`netadm: ${name}: no such ${type} profile\n`);
    return 1;
  }
  if (sub === 'enable') {
    ctx.out(`Enabling ${type} '${name}'\n`);
    for (const n of Object.keys(prof[type])) prof[type][n] = n === name ? 'online' : type === 'ncp' ? 'disabled' : 'offline';
  } else {
    ctx.out(`Disabling ${type} '${name}'\n`);
    prof[type][name] = type === 'ncp' ? 'disabled' : 'offline';
  }
  return 0;
}
