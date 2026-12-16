// 사용자와 그룹: mkuser, chuser, lsuser, rmuser, passwd, mkgroup 등
import { getopt, badFlag, usage } from './lib.js';
import { syncFiles } from './state.js';

const KNOWN = new Set(['id', 'pgrp', 'groups', 'home', 'shell', 'gecos', 'login', 'su', 'rlogin', 'daemon', 'admin', 'sugroups', 'admgroups', 'tpath', 'ttys', 'expires', 'auth1', 'auth2', 'umask', 'registry', 'SYSTEM', 'logintimes', 'loginretries', 'pwdwarntime', 'account_locked', 'minage', 'maxage', 'maxexpired', 'minalpha', 'minother', 'mindiff', 'maxrepeats', 'minlen', 'histexpire', 'histsize', 'pwdchecks', 'dictionlist', 'fsize', 'cpu', 'data', 'stack', 'core', 'rss', 'nofiles', 'roles']);

function attrRows(u) {
  const base = [
    ['id', u.id], ['pgrp', u.pgrp], ['groups', u.groups.join(',')], ['home', u.home], ['shell', u.shell], ['gecos', u.gecos], ['login', 'true'], ['su', 'true'], ['rlogin', 'true'], ['daemon', 'true'],
    ['admin', u.admin ? 'true' : 'false'], ['sugroups', 'ALL'], ['admgroups', ''], ['tpath', 'nosak'], ['ttys', 'ALL'], ['expires', '0'], ['auth1', 'SYSTEM'], ['auth2', 'NONE'], ['umask', '22'],
    ['registry', 'files'], ['SYSTEM', 'compat'], ['logintimes', ''], ['loginretries', '0'], ['pwdwarntime', '0'], ['account_locked', u.locked ? 'true' : 'false'], ['minage', '0'], ['maxage', '0'],
    ['maxexpired', '-1'], ['minalpha', '0'], ['minother', '0'], ['mindiff', '0'], ['maxrepeats', '8'], ['minlen', '0'], ['histexpire', '0'], ['histsize', '0'], ['pwdchecks', ''], ['dictionlist', ''],
    ['fsize', '2097151'], ['cpu', '-1'], ['data', '262144'], ['stack', '65536'], ['core', '2097151'], ['rss', '65536'], ['nofiles', '2000'], ['roles', ''],
  ];
  return base.map(([k, v]) => [k, k in u.extra ? u.extra[k] : String(v)]);
}

function noUser(ctx, name) {
  ctx.err(`3004-687 User "${name}" does not exist.\n`);
  return 1;
}

export function lsuser(ctx, args) {
  const ai = args.indexOf('-a');
  let wantAttrs = [];
  let argv = args;
  if (ai >= 0) {
    const after = args.slice(ai + 1);
    wantAttrs = after.slice(0, -1).flatMap((x) => x.split(','));
    argv = [...args.slice(0, ai), ...after.slice(-1)];
  }
  const p = getopt(argv, 'cfC', 'R');
  if (p.bad) return badFlag(ctx, 'lsuser', p, 'lsuser [-R load_module] [-c | -f] [-a List] {ALL | Name [,Name]...}');
  const o = ctx.state.os;
  const rest = p.rest;
  const names = [];
  for (const r of rest) {
    if (r === 'ALL') names.push(...Object.keys(o.users));
    else names.push(...r.split(','));
  }
  if (!names.length) return usage(ctx, 'lsuser [-R load_module] [-c | -f] [-a List] {ALL | Name [,Name]...}');
  let status = 0;
  const shown = [];
  for (const n of names) {
    if (!o.users[n]) status = noUser(ctx, n);
    else shown.push(n);
  }
  const pick = (n) => {
    const rows = attrRows(o.users[n]);
    return wantAttrs.length ? rows.filter(([k]) => wantAttrs.includes(k)) : rows;
  };
  if (p.flags.has('c')) {
    if (shown.length) ctx.out(`#name:${pick(shown[0]).map(([k]) => k).join(':')}\n`);
    for (const n of shown) ctx.out(`${n}:${pick(n).map(([, v]) => v).join(':')}\n`);
  } else if (p.flags.has('f')) {
    for (const n of shown) ctx.out(`${n}:\n${pick(n).map(([k, v]) => `\t${k}=${v}\n`).join('')}`);
  } else {
    for (const n of shown) ctx.out(`${n} ${pick(n).map(([k, v]) => `${k}=${v}`).join(' ')}\n`);
  }
  return status;
}

function applyAttrs(ctx, cmd, u, sets) {
  const o = ctx.state.os;
  for (const [k, v] of sets) {
    if (!KNOWN.has(k)) {
      ctx.err(`${cmd}: Invalid attribute: ${k}\n`);
      return false;
    }
    if (k === 'id') {
      if (!/^\d+$/.test(v) || Object.entries(o.users).some(([, x]) => x !== u && x.id === Number(v))) {
        ctx.err(`${cmd}: The user id ${v} is not valid or already in use.\n`);
        return false;
      }
      u.id = Number(v);
    } else if (k === 'pgrp') {
      if (!o.groupsAttr[v]) {
        ctx.err(`${cmd}: Group "${v}" does not exist.\n`);
        return false;
      }
      u.pgrp = v;
    } else if (k === 'groups') {
      const list = v.split(',').filter(Boolean);
      const bad = list.find((g) => !o.groupsAttr[g]);
      if (bad) {
        ctx.err(`${cmd}: Group "${bad}" does not exist.\n`);
        return false;
      }
      u.groups = list;
    } else if (k === 'home' || k === 'shell' || k === 'gecos') u[k] = v;
    else if (k === 'admin') u.admin = v === 'true';
    else if (k === 'account_locked') {
      u.locked = v === 'true';
      u.extra[k] = v;
    } else u.extra[k] = v;
  }
  return true;
}

function memberships(o, name, u) {
  const all = new Set([u.pgrp, ...u.groups]);
  for (const [g, a] of Object.entries(o.groupsAttr)) {
    const has = a.users.includes(name);
    if (all.has(g) && !has) a.users.push(name);
    else if (!all.has(g) && has) a.users.splice(a.users.indexOf(name), 1);
  }
}

export function mkuser(ctx, args) {
  const p = getopt(args, 'a', 'R');
  const sets = p.rest.filter((a) => a.includes('=')).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]);
  const names = p.rest.filter((a) => !a.includes('='));
  if (p.bad) return badFlag(ctx, 'mkuser', p, 'mkuser [-R load_module] [-a] [Attribute=Value ...] Name');
  if (names.length !== 1) return usage(ctx, 'mkuser [-R load_module] [-a] [Attribute=Value ...] Name');
  const o = ctx.state.os;
  const name = names[0];
  if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(name)) {
    ctx.err(`mkuser: The user name "${name}" is not valid.\n`);
    return 1;
  }
  if (o.users[name]) {
    ctx.err(`mkuser: User "${name}" already exists.\n`);
    return 1;
  }
  let id = 200;
  while (Object.values(o.users).some((x) => x.id === id)) id++;
  const u = { id, pgrp: 'staff', groups: ['staff'], home: `/home/${name}`, shell: '/usr/bin/ksh', gecos: '', pwset: false, locked: false, admin: p.flags.has('a'), extra: {} };
  const home = sets.find(([k]) => k === 'home')?.[1] ?? u.home;
  if (!applyAttrs(ctx, 'mkuser', u, sets)) return 1;
  if (!sets.some(([k]) => k === 'groups')) u.groups = [...new Set([u.pgrp, ...u.groups])];
  o.users[name] = u;
  memberships(o, name, u);
  try {
    ctx.vfs.mkdirp(u.home, '/', { owner: name, group: u.pgrp, mode: 0o755 });
    const node = ctx.vfs.stat(u.home, '/');
    node.owner = name;
    node.group = u.pgrp;
    ctx.vfs.writeFile(`${u.home}/.profile`, '/', '', { owner: name, group: u.pgrp });
  } catch (e) {
    delete o.users[name];
    memberships(o, name, { pgrp: '', groups: [] });
    ctx.err(`mkuser: ${home} 홈 디렉터리를 만들 수 없습니다: ${e.message}\n`);
    return 1;
  }
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function chuser(ctx, args) {
  const p = getopt(args, '', 'R');
  if (p.bad) return badFlag(ctx, 'chuser', p, 'chuser [-R load_module] Attribute=Value ... Name');
  const sets = p.rest.filter((a) => a.includes('=')).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]);
  const names = p.rest.filter((a) => !a.includes('='));
  if (names.length !== 1 || !sets.length) return usage(ctx, 'chuser [-R load_module] Attribute=Value ... Name');
  const o = ctx.state.os;
  const u = o.users[names[0]];
  if (!u) return noUser(ctx, names[0]);
  const copy = { ...u, groups: [...u.groups], extra: { ...u.extra } };
  if (!applyAttrs(ctx, 'chuser', copy, sets)) return 1;
  if (sets.some(([k]) => k === 'pgrp') && !sets.some(([k]) => k === 'groups')) copy.groups = [...new Set([copy.pgrp, ...copy.groups])];
  Object.assign(u, copy);
  memberships(o, names[0], u);
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function rmuser(ctx, args) {
  const p = getopt(args, 'p', 'R');
  if (p.bad) return badFlag(ctx, 'rmuser', p, 'rmuser [-R load_module] [-p] Name');
  if (p.rest.length !== 1) return usage(ctx, 'rmuser [-R load_module] [-p] Name');
  const o = ctx.state.os;
  const name = p.rest[0];
  if (!o.users[name]) return noUser(ctx, name);
  if (name === 'root' || o.users[name].id < 100) {
    ctx.err(`rmuser: The user "${name}" is a system account and cannot be removed.\n`);
    return 1;
  }
  delete o.users[name];
  for (const a of Object.values(o.groupsAttr)) a.users = a.users.filter((x) => x !== name);
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export async function passwd(ctx, args) {
  const p = getopt(args, '');
  if (p.bad) return badFlag(ctx, 'passwd', p, 'passwd [-R load_module] [-f | -n | -u] [User]');
  const o = ctx.state.os;
  const name = p.rest[0] ?? ctx.state.user;
  const u = o.users[name];
  if (!u) {
    ctx.err(`passwd: 3004-687 User "${name}" does not exist.\n`);
    return 1;
  }
  ctx.out(`Changing password for "${name}"\n`);
  const a = await ctx.ask(`${name}'s New password:\n`);
  const b = await ctx.ask('Enter the new password again:\n');
  if (!a || a !== b) {
    ctx.err('Passwords do not match. The password was not changed.\n');
    return 1;
  }
  u.pwset = true;
  u.locked = false;
  delete u.extra.account_locked;
  return 0;
}

// ---- 그룹 ----

const grpRow = (n, a) => `${n} id=${a.id} admin=${a.admin ? 'true' : 'false'} users=${a.users.join(',')} registry=files\n`;

export function lsgroup(ctx, args) {
  const p = getopt(args, 'cf', 'aR');
  if (p.bad) return badFlag(ctx, 'lsgroup', p, 'lsgroup [-R load_module] [-c | -f] [-a List] {ALL | Group [,Group]...}');
  const o = ctx.state.os;
  const names = p.rest.flatMap((r) => (r === 'ALL' ? Object.keys(o.groupsAttr) : r.split(',')));
  if (!names.length) return usage(ctx, 'lsgroup [-R load_module] [-c | -f] [-a List] {ALL | Group [,Group]...}');
  let status = 0;
  for (const n of names) {
    const a = o.groupsAttr[n];
    if (!a) {
      ctx.err(`3004-688 Group "${n}" does not exist.\n`);
      status = 1;
    } else if (p.flags.has('c')) ctx.out(`#name:id:admin:users:registry\n${n}:${a.id}:${a.admin ? 'true' : 'false'}:${a.users.join(',')}:files\n`);
    else ctx.out(grpRow(n, a));
  }
  return status;
}

export function mkgroup(ctx, args) {
  const p = getopt(args, 'aA', 'R');
  if (p.bad) return badFlag(ctx, 'mkgroup', p, 'mkgroup [-R load_module] [-a | -A] [Attribute=Value ...] Group');
  const sets = Object.fromEntries(p.rest.filter((a) => a.includes('=')).map((a) => a.split('=')));
  const names = p.rest.filter((a) => !a.includes('='));
  if (names.length !== 1) return usage(ctx, 'mkgroup [-R load_module] [-a | -A] [Attribute=Value ...] Group');
  const o = ctx.state.os;
  if (o.groupsAttr[names[0]]) {
    ctx.err(`mkgroup: Group "${names[0]}" already exists.\n`);
    return 1;
  }
  let id = 200;
  while (Object.values(o.groupsAttr).some((g) => g.id === id)) id++;
  if (sets.id) {
    if (Object.values(o.groupsAttr).some((g) => g.id === Number(sets.id))) {
      ctx.err(`mkgroup: The group id ${sets.id} is already in use.\n`);
      return 1;
    }
    id = Number(sets.id);
  }
  o.groupsAttr[names[0]] = { id, admin: p.flags.has('a'), users: sets.users ? sets.users.split(',') : [] };
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function chgroup(ctx, args) {
  const p = getopt(args, '', 'R');
  if (p.bad) return badFlag(ctx, 'chgroup', p, 'chgroup [-R load_module] Attribute=Value ... Group');
  const sets = Object.fromEntries(p.rest.filter((a) => a.includes('=')).map((a) => a.split('=')));
  const names = p.rest.filter((a) => !a.includes('='));
  if (names.length !== 1 || !Object.keys(sets).length) return usage(ctx, 'chgroup [-R load_module] Attribute=Value ... Group');
  const g = ctx.state.os.groupsAttr[names[0]];
  if (!g) {
    ctx.err(`3004-688 Group "${names[0]}" does not exist.\n`);
    return 1;
  }
  for (const [k, v] of Object.entries(sets)) {
    if (k === 'users') g.users = v.split(',').filter(Boolean);
    else if (k === 'id') g.id = Number(v);
    else if (k === 'admin') g.admin = v === 'true';
    else {
      ctx.err(`chgroup: Invalid attribute: ${k}\n`);
      return 1;
    }
  }
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function rmgroup(ctx, args) {
  const p = getopt(args, '', 'R');
  if (p.bad) return badFlag(ctx, 'rmgroup', p, 'rmgroup [-R load_module] Group');
  if (p.rest.length !== 1) return usage(ctx, 'rmgroup [-R load_module] Group');
  const o = ctx.state.os;
  const g = p.rest[0];
  if (!o.groupsAttr[g]) {
    ctx.err(`3004-688 Group "${g}" does not exist.\n`);
    return 1;
  }
  const owner = Object.entries(o.users).find(([, u]) => u.pgrp === g);
  if (owner) {
    ctx.err(`rmgroup: Group "${g}" is the primary group of user "${owner[0]}" and cannot be removed.\n`);
    return 1;
  }
  delete o.groupsAttr[g];
  for (const u of Object.values(o.users)) u.groups = u.groups.filter((x) => x !== g);
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}
