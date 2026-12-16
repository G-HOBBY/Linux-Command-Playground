import { getopts, badOpt, pad, setFile } from './lib.js';
import { ACCOUNTS } from './state.js';
import { createDataset, destroyDataset } from './zfs.js';
import { unsupported } from './sys.js';

export const DEFAULT_PROFILES = ['Basic Solaris User', 'All'];
const DEFAULT_AUTHS = ['solaris.device.cdrw', 'solaris.profmgr.read', 'solaris.jobs.users', 'solaris.mail.mailq', 'solaris.admin.usb.read', 'solaris.admin.printer.read', 'solaris.admin.printer.modify', 'solaris.admin.printer.delete', 'solaris.network.autoconf.read', 'solaris.network.autoconf.wlan', 'solaris.network.autoconf.select', 'solaris.network.autoconf.write'];

export function initAccounts(state) {
  state.os.acct = {};
  for (const [name, uid, grp, gecos, home, shell] of ACCOUNTS) {
    state.os.acct[name] = { gecos, home, shell, locked: shell === '' && name !== 'root', roles: [], profiles: [], auths: [], type: 'normal', fixedUid: uid, grp };
  }
  state.users.kim.groups = ['staff', 'sysadmin'];
  state.os.suStack = [];
}

export function syncAccounts(vfs, state) {
  const acct = state.os.acct;
  const names = Object.keys(state.users);
  const passwd = names.map((n) => `${n}:x:${state.users[n].uid}:${state.users[n].gid}:${acct[n]?.gecos ?? ''}:${acct[n]?.home ?? '/'}:${acct[n]?.shell ?? ''}`).join('\n') + '\n';
  const shadow = names.map((n) => `${n}:${n === 'root' || n === 'kim' ? '$5$simulated$hash' : acct[n]?.locked ? '*LK*' : 'NP'}:20000::::::`).join('\n') + '\n';
  const members = (g) => names.filter((n) => state.users[n].groups.includes(g) && state.users[n].groups[0] !== g);
  const group = state.groups.map((g) => `${g}::${state.gids[g]}:${members(g).join(',')}`).join('\n') + '\n';
  const attr = names
    .filter((n) => acct[n]?.roles.length || acct[n]?.profiles.length || acct[n]?.auths.length || acct[n]?.type === 'role')
    .map((n) => {
      const a = acct[n];
      const kv = [`type=${a.type}`];
      if (a.roles.length) kv.push(`roles=${a.roles.join(',')}`);
      if (a.profiles.length) kv.push(`profiles=${a.profiles.join(',')}`);
      if (a.auths.length) kv.push(`auths=${a.auths.join(',')}`);
      return `${n}::::${kv.join(';')}`;
    })
    .join('\n');
  setFile(vfs, '/etc/passwd', passwd);
  setFile(vfs, '/etc/shadow', shadow, { mode: 0o400 });
  setFile(vfs, '/etc/group', group);
  setFile(vfs, '/etc/user_attr', `# user_attr\n${attr}${attr ? '\n' : ''}`);
}

const root = (ctx, name) => {
  if (ctx.state.user === 'root') return true;
  ctx.err(`UX: ${name}: ERROR: Permission denied.\n`);
  return false;
};

const csv = (s) => (s ? s.split(',').filter(Boolean) : []);

function userSet(ctx, name, args) {
  const st = ctx.state;
  const o = st.os;
  const p = getopts(args, 'mUo', 'ugGdscRPAlbkeEf');
  if (p.bad) return { err: p.bad };
  const lst = p.vals;
  const info = { p };
  if (lst.G) {
    const bad = csv(lst.G).find((g) => !st.groups.includes(g));
    if (bad) return { msg: `UX: ${name}: ERROR: Unknown group ${bad}. Choose another.\n` };
  }
  if (lst.g && !st.groups.includes(lst.g) && !/^\d+$/.test(lst.g)) return { msg: `UX: ${name}: ERROR: Unknown group ${lst.g}. Choose another.\n` };
  if (lst.R) {
    const bad = csv(lst.R).find((r) => o.acct[r]?.type !== 'role');
    if (bad) return { msg: `UX: ${name}: ERROR: ${bad} does not exist.\n` };
  }
  if (lst.s && !ctxHasShell(ctx, lst.s)) return { msg: `UX: ${name}: ERROR: Invalid shell: ${lst.s}.\n` };
  return info;
}

function ctxHasShell(ctx, sh) {
  const t = ctx.vfs.stat('/etc/shells', '/')?.content ?? '';
  return t.split('\n').includes(sh);
}

function nextUid(st) {
  const used = new Set(Object.values(st.users).map((u) => u.uid));
  let uid = 100;
  while (used.has(uid)) uid++;
  return uid;
}

const gidOf = (st, g) => (/^\d+$/.test(g) ? Number(g) : st.gids[g]);
const gnameOf = (st, g) => (/^\d+$/.test(g) ? st.groups.find((x) => st.gids[x] === Number(g)) : g);

export function useradd(ctx, args) {
  if (!root(ctx, 'useradd')) return 1;
  const st = ctx.state;
  const os = st.os;
  if (args[0] === '-D') {
    ctx.out('group=staff,10 project=user.root,1 basedir=/home skel=/etc/skel shell=/usr/bin/bash inactive=0 expire= auths= profiles= roles= limitpriv= defaultpriv= projname=\n');
    return 0;
  }
  const name = args[args.length - 1];
  const r = userSet(ctx, 'useradd', args.slice(0, -1));
  if (r.err || !name || name.startsWith('-')) {
    ctx.err('UX: useradd: ERROR: invalid syntax.\nusage:  useradd [-u uid [-o] | -g group | -G group[[,group]...] | -d dir | -s shell | -c comment | -m [-z|Z] | -k skel_dir | -b base_dir] [-A authorization [, authorization]] [-P profile [, profile]] [-R role [, role]] login\n');
    return 2;
  }
  if (r.msg) {
    ctx.err(r.msg);
    return 3;
  }
  if (!/^[A-Za-z][A-Za-z0-9._-]{0,31}$/.test(name)) {
    ctx.err(`UX: useradd: ERROR: ${name} is not a valid user name.\n`);
    return 3;
  }
  if (st.users[name]) {
    ctx.err(`UX: useradd: ERROR: ${name} is already in use.  Choose another.\n`);
    return 9;
  }
  const v = r.p.vals;
  if (v.u && Object.values(st.users).some((u) => u.uid === Number(v.u)) && !r.p.flags.has('o')) {
    ctx.err(`UX: useradd: ERROR: uid ${v.u} is already in use.  Choose another.\n`);
    return 4;
  }
  const grp = gnameOf(st, v.g ?? 'staff');
  const home = v.d ?? `/export/home/${name}`;
  const groups = [grp, ...csv(v.G).filter((g) => g !== grp)];
  st.users[name] = { uid: v.u ? Number(v.u) : nextUid(st), gid: gidOf(st, v.g ?? 'staff'), groups };
  os.acct[name] = { gecos: v.c ?? '', home, shell: v.s ?? '/usr/bin/bash', locked: true, roles: csv(v.R), profiles: csv(v.P), auths: csv(v.A), type: 'normal' };
  if (r.p.flags.has('m')) {
    if (home.startsWith('/export/home/') && os.datasets['rpool/export/home']) createDataset(ctx, `rpool/export/home/${name}`, {});
    else ctx.vfs.mkdirp(home, '/', { owner: name, group: grp });
    const h = ctx.vfs.stat(home, '/');
    h.owner = name;
    h.group = grp;
    h.mode = 0o755;
    for (const f of ['.profile', '.bashrc']) setFile(ctx.vfs, `${home}/${f}`, ctx.vfs.stat(`/etc/skel/${f}`, '/')?.content ?? '', { owner: name, group: grp });
  }
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function usermod(ctx, args) {
  if (!root(ctx, 'usermod')) return 1;
  const st = ctx.state;
  const name = args[args.length - 1];
  const r = userSet(ctx, 'usermod', args.slice(0, -1));
  if (r.err || !name || name.startsWith('-') || args.length < 2) {
    ctx.err('UX: usermod: ERROR: invalid syntax.\nusage:  usermod [-u uid [-o] | -g group | -G group[[,group]...] | -d dir [-m] | -s shell | -c comment | -l new_logname] [-A authorization [, authorization]] [-P profile [, profile]] [-R role [, role]] login\n');
    return 2;
  }
  if (r.msg) {
    ctx.err(r.msg);
    return 3;
  }
  const u = st.users[name];
  if (!u) {
    ctx.err(`UX: usermod: ERROR: ${name} does not exist.\n`);
    return 6;
  }
  const a = st.os.acct[name];
  const v = r.p.vals;
  if (v.u) u.uid = Number(v.u);
  if (v.g) {
    u.gid = gidOf(st, v.g);
    u.groups = [gnameOf(st, v.g), ...u.groups.slice(1).filter((g) => g !== gnameOf(st, v.g))];
  }
  if (v.G) u.groups = [u.groups[0], ...csv(v.G).filter((g) => g !== u.groups[0])];
  if (v.s) a.shell = v.s;
  if (v.c !== undefined) a.gecos = v.c;
  if (v.R !== undefined) a.roles = csv(v.R);
  if (v.P !== undefined) a.profiles = csv(v.P);
  if (v.A !== undefined) a.auths = csv(v.A);
  if (v.d) {
    const old = a.home;
    a.home = v.d;
    if (r.p.flags.has('m') && ctx.vfs.stat(old, '/', false) && !ctx.vfs.stat(v.d, '/', false)) {
      ctx.vfs.mkdirp(v.d.slice(0, v.d.lastIndexOf('/')) || '/', '/');
      ctx.vfs.put(v.d, '/', ctx.vfs.stat(old, '/', false));
      ctx.vfs.remove(old, '/');
    }
  }
  if (v.l) {
    if (st.users[v.l]) {
      ctx.err(`UX: usermod: ERROR: ${v.l} is already in use.  Choose another.\n`);
      return 9;
    }
    st.users[v.l] = u;
    st.os.acct[v.l] = a;
    delete st.users[name];
    delete st.os.acct[name];
  }
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function userdel(ctx, args) {
  if (!root(ctx, 'userdel')) return 1;
  const st = ctx.state;
  const p = getopts(args, 'r');
  if (p.bad || p.rest.length !== 1) {
    ctx.err('UX: userdel: ERROR: invalid syntax.\nusage: userdel [-r] login\n');
    return 2;
  }
  const name = p.rest[0];
  if (!st.users[name]) {
    ctx.err(`UX: userdel: ERROR: ${name} does not exist.\n`);
    return 6;
  }
  if (name === 'root' || st.user === name) {
    ctx.err(`UX: userdel: ERROR: ${name} is in use.  Cannot delete.\n`);
    return 8;
  }
  const home = st.os.acct[name].home;
  if (p.flags.has('r') && home && home !== '/') {
    if (st.os.datasets[`rpool/export/home/${name}`]) destroyDataset(ctx, `rpool/export/home/${name}`);
    else if (ctx.vfs.stat(home, '/', false)) ctx.vfs.remove(home, '/');
  }
  delete st.users[name];
  delete st.os.acct[name];
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function groupadd(ctx, args) {
  if (!root(ctx, 'groupadd')) return 1;
  const st = ctx.state;
  const p = getopts(args, 'o', 'g');
  const name = p.rest[0];
  if (p.bad || !name) {
    ctx.err('UX: groupadd: ERROR: invalid syntax.\nusage:  groupadd [-g gid [-o]] group\n');
    return 2;
  }
  if (st.groups.includes(name)) {
    ctx.err(`UX: groupadd: ERROR: ${name} is already in use.  Choose another.\n`);
    return 9;
  }
  const used = new Set(Object.values(st.gids));
  let gid = p.vals.g ? Number(p.vals.g) : 100;
  if (!p.vals.g) while (used.has(gid)) gid++;
  else if (used.has(gid) && !p.flags.has('o')) {
    ctx.err(`UX: groupadd: ERROR: ${gid} is already in use.  Choose another.\n`);
    return 4;
  }
  st.groups.push(name);
  st.gids[name] = gid;
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function groupdel(ctx, args) {
  if (!root(ctx, 'groupdel')) return 1;
  const st = ctx.state;
  const name = args[0];
  if (!name) {
    ctx.err('UX: groupdel: ERROR: invalid syntax.\nusage:  groupdel group\n');
    return 2;
  }
  if (!st.groups.includes(name)) {
    ctx.err(`UX: groupdel: ERROR: ${name} does not exist.\n`);
    return 6;
  }
  if (Object.values(st.users).some((u) => u.groups[0] === name)) {
    ctx.err(`UX: groupdel: ERROR: Cannot remove user's primary group.\n`);
    return 10;
  }
  st.groups = st.groups.filter((g) => g !== name);
  delete st.gids[name];
  for (const u of Object.values(st.users)) u.groups = u.groups.filter((g) => g !== name);
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function roleadd(ctx, args) {
  if (!root(ctx, 'roleadd')) return 1;
  const name = args[args.length - 1];
  if (!name || name.startsWith('-')) {
    ctx.err('UX: roleadd: ERROR: invalid syntax.\nusage:  roleadd [-u uid [-o] | -g group | -G group[[,group]...] | -d dir | -s shell | -c comment | -m] [-A authorization [, authorization]] [-P profile [, profile]] role\n');
    return 2;
  }
  const st = ctx.state;
  if (st.users[name]) {
    ctx.err(`UX: roleadd: ERROR: ${name} is already in use.  Choose another.\n`);
    return 9;
  }
  const p = getopts(args.slice(0, -1), 'm', 'ugGdscPA');
  st.users[name] = { uid: nextUid(st), gid: 10, groups: ['staff'] };
  st.os.acct[name] = { gecos: p.vals.c ?? '', home: p.vals.d ?? `/export/home/${name}`, shell: p.vals.s ?? '/usr/bin/pfbash', locked: true, roles: [], profiles: csv(p.vals.P), auths: csv(p.vals.A), type: 'role' };
  syncAccounts(ctx.vfs, st);
  return 0;
}

export function roles(ctx, args) {
  const st = ctx.state;
  const names = args.length ? args : [st.user];
  for (const n of names) {
    if (!st.users[n]) {
      ctx.err(`roles: ${n} : No such user\n`);
      return 1;
    }
    const r = st.os.acct[n].roles;
    ctx.out(`${names.length > 1 ? `${n} : ` : ''}${r.length ? r.join(',') : 'No roles'}\n`);
  }
  return 0;
}

export function profiles(ctx, args) {
  const st = ctx.state;
  const names = args.filter((a) => !a.startsWith('-'));
  const list = names.length ? names : [st.user];
  for (const n of list) {
    const a = st.os.acct[n];
    if (!a) {
      ctx.err(`profiles: ${n} : No such user\n`);
      return 1;
    }
    if (names.length) ctx.out(`${n}:\n`);
    for (const x of [...a.profiles, ...(n === 'root' ? ['Console User'] : []), ...DEFAULT_PROFILES]) ctx.out(`          ${x}\n`);
  }
  return 0;
}

export function auths(ctx, args) {
  const st = ctx.state;
  const names = args.filter((a) => !a.startsWith('-'));
  const list = names.length ? names : [st.user];
  for (const n of list) {
    const a = st.os.acct[n];
    if (!a) {
      ctx.err(`auths: ${n} : No such user\n`);
      return 1;
    }
    const all = n === 'root' ? ['solaris.*', 'solaris.grant', ...DEFAULT_AUTHS] : [...a.auths, ...DEFAULT_AUTHS];
    ctx.out(`${names.length ? `${n} : ` : ''}${all.join(',')}\n`);
  }
  return 0;
}

export function logins(ctx, args) {
  const p = getopts(args, 'adlmopstuxy', 'gl');
  if (p.bad) return badOpt(ctx, 'logins', 'logins [-admopstux] [-g groups] [-l logins]', p.bad);
  const st = ctx.state;
  const only = p.vals.l ? p.vals.l.split(',') : null;
  const grp = p.vals.g ? p.vals.g.split(',') : null;
  const missing = (only ?? []).find((n) => !st.users[n]);
  if (missing) {
    ctx.err(`logins: ${missing} was not found\n`);
    return 1;
  }
  for (const n of Object.keys(st.users).sort((a, b) => st.users[a].uid - st.users[b].uid)) {
    const u = st.users[n];
    if (only && !only.includes(n)) continue;
    if (grp && !u.groups.some((g) => grp.includes(g))) continue;
    ctx.out(`${pad(n, 16)}${pad(u.uid, 8)}${pad(u.groups[0], 16)}${pad(u.gid, 8)}${st.os.acct[n].gecos}\n`);
  }
  return 0;
}

export function getent(ctx, args) {
  const [db, key] = args;
  if (!db || !['passwd', 'group'].includes(db)) {
    ctx.err(db ? `getent: ${db}: 이 데이터베이스는 지원하지 않습니다 (passwd, group)\n` : 'usage: getent database [ key ... ]\n');
    return 2;
  }
  const lines = (ctx.vfs.stat(`/etc/${db}`, '/')?.content ?? '').split('\n').filter(Boolean);
  const hit = key ? lines.filter((l) => l.split(':')[0] === key || l.split(':')[db === 'passwd' ? 2 : 2] === key) : lines;
  if (key && !hit.length) return 2;
  ctx.out(hit.join('\n') + '\n');
  return 0;
}

export function passwd(ctx, args) {
  const name = args.find((a) => !a.startsWith('-')) ?? ctx.state.user;
  if (!ctx.state.users[name]) {
    ctx.err(`passwd: Unknown user name '${name}'.\n`);
    return 1;
  }
  return unsupported(ctx, 'passwd', '암호 변경(인증은 이 시뮬레이터 범위 밖)');
}

async function elevated(ctx, args, name) {
  const fn = ctx.shell.commands[args[0]];
  if (!fn) {
    ctx.err(`${name}: ${args[0]}: command not found\n`);
    return 1;
  }
  const prev = ctx.state.user;
  ctx.state.user = 'root';
  try {
    return await fn(ctx, args.slice(1));
  } finally {
    ctx.state.user = prev;
  }
}

export async function pfexec(ctx, args) {
  if (!args.length) {
    ctx.err('usage: pfexec [-P privs] [cmd [args ...]]\n');
    return 1;
  }
  const a = ctx.state.os.acct[ctx.state.user];
  if (ctx.state.user !== 'root' && !a.profiles.some((x) => /Administrator|Management|Service Management/.test(x))) {
    ctx.err(`pfexec: ${args[0]}: Permission denied\n`);
    return 1;
  }
  return elevated(ctx, args, 'pfexec');
}

export async function sudo(ctx, args) {
  if (!args.length || args[0] === '-V') {
    ctx.err('usage: sudo [-AbEHnPS] [-g group] [-u user] command\n');
    return 1;
  }
  if (args[0] === '-l') {
    ctx.out(`User ${ctx.state.user} may run the following commands on ${ctx.state.hostname}:\n    (ALL) ALL\n`);
    return 0;
  }
  const u = ctx.state.users[ctx.state.user];
  if (ctx.state.user !== 'root' && !u.groups.includes('sysadmin')) {
    ctx.err(`${ctx.state.user} is not in the sudoers file.  This incident will be reported.\n`);
    return 1;
  }
  return elevated(ctx, args, 'sudo');
}

export function su(ctx, args) {
  const rest = args.filter((a) => a !== '-' && a !== '-l');
  const target = rest[0] ?? 'root';
  const st = ctx.state;
  if (!st.users[target]) {
    ctx.err('su: Unknown id: ' + target + '\n');
    return 1;
  }
  if (st.user !== 'root') {
    ctx.err('su: Sorry\n');
    return 1;
  }
  st.os.suStack.push({ user: st.user, cwd: st.cwd, home: st.env.HOME });
  st.user = target;
  if (args.includes('-')) {
    st.env.HOME = st.os.acct[target].home;
    st.cwd = st.env.HOME;
  }
  return 0;
}

export function exit(ctx) {
  const st = ctx.state;
  const prev = st.os.suStack.pop();
  if (!prev) {
    ctx.out('logout\n');
    return 0;
  }
  st.user = prev.user;
  st.cwd = prev.cwd;
  st.env.HOME = prev.home;
  return 0;
}
