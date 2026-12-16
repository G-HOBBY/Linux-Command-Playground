// 계정 관리: useradd, adduser, usermod, userdel, deluser, passwd, group*, gpasswd, getent, chage, chpasswd
import { isRoot, isoDay, yesDefault } from '../lib.js';
import { SKEL, accountFiles, writeAccounts } from '../fs.js';
import { SYSTEM_USERS } from '../state.js';
import { checkPassword } from './core.js';

const NAME_RE = /^[a-z_][a-z0-9_-]*\$?$/;
const denied = (tool, file) => `${tool}: Permission denied.\n${tool}: cannot lock ${file}; try again later.\n`;

function sync(ctx) {
  writeAccounts(ctx.state, ctx.vfs);
}

function nextUid(state, system) {
  const used = new Set(Object.values(state.users).map((u) => u.uid));
  let n = system ? 100 : 1000;
  const max = system ? 999 : 60000;
  while (used.has(n) && n < max) n++;
  return n;
}

function nextGid(state, prefer, system) {
  const used = new Set(Object.values(state.gids));
  if (prefer !== undefined && !used.has(prefer)) return prefer;
  let n = system ? 100 : 1000;
  while (used.has(n)) n++;
  return n;
}

function addGroup(state, name, gid) {
  state.groups.push(name);
  state.gids[name] = gid;
}

function makeHome(ctx, name, home, mode = 0o750) {
  const { vfs } = ctx;
  if (!vfs.stat(home, '/')) {
    vfs.mkdirp(home.slice(0, home.lastIndexOf('/')) || '/', '/');
    vfs.mkdir(home, '/', { owner: name, group: name, mode });
    for (const [f, c] of Object.entries(SKEL)) vfs.writeFile(`${home}/${f}`, '/', c, { owner: name, group: name });
  }
}

function makeMail(ctx, name) {
  const p = `/var/mail/${name}`;
  if (!ctx.vfs.stat(p, '/')) {
    ctx.vfs.writeFile(p, '/', '', { owner: name, group: 'mail', mode: 0o660 });
  }
}

function createUser(ctx, name, { uid, gidName, groups = [], gecos = '', home, shell, system = false, noGroup = false, mkhome = true, mail = true }) {
  const { state } = ctx;
  const u = uid ?? nextUid(state, system);
  let primary = gidName;
  if (!primary) {
    if (noGroup) primary = 'users';
    else {
      primary = name;
      addGroup(state, name, nextGid(state, u, system));
    }
  }
  state.users[name] = { uid: u, gid: state.gids[primary], groups: [primary, ...groups.filter((g) => g !== primary)] };
  state.os.userinfo[name] = { gecos, home, shell, created: true };
  if (mkhome) makeHome(ctx, name, home);
  if (mail && !system) makeMail(ctx, name);
  sync(ctx);
}

function parseGroups(ctx, list, tool) {
  const names = list.split(',').filter(Boolean);
  for (const g of names) {
    if (!ctx.state.groups.includes(g)) {
      ctx.err(`${tool}: group '${g}' does not exist\n`);
      return null;
    }
  }
  return names;
}

export function useradd(ctx, args) {
  const { state } = ctx;
  const o = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const val = () => args[++i];
    if (a === '-m' || a === '--create-home') o.m = true;
    else if (a === '-M' || a === '--no-create-home') o.M = true;
    else if (a === '-r' || a === '--system') o.r = true;
    else if (a === '-N' || a === '--no-user-group') o.N = true;
    else if (a === '-s' || a === '--shell') o.s = val();
    else if (a === '-G' || a === '--groups') o.G = val();
    else if (a === '-g' || a === '--gid') o.g = val();
    else if (a === '-u' || a === '--uid') o.u = val();
    else if (a === '-d' || a === '--home-dir') o.d = val();
    else if (a === '-c' || a === '--comment') o.c = val();
    else if (a === '-e' || a === '-p' || a === '-k' || a === '-f') val();
    else if (a.startsWith('-')) {
      ctx.err(`useradd: invalid option -- '${a.replace(/^-+/, '')}'\n`);
      return 2;
    } else rest.push(a);
  }
  if (rest.length !== 1) {
    ctx.err('Usage: useradd [options] LOGIN\n       useradd -D\n       useradd -D [options]\n\nOptions:\n  -b, --base-dir BASE_DIR       base directory for the home directory of the\n                                new account\n  -c, --comment COMMENT         GECOS field of the new account\n  -d, --home-dir HOME_DIR       home directory of the new account\n  -g, --gid GROUP               name or ID of the primary group of the new\n                                account\n  -G, --groups GROUPS           list of supplementary groups of the new\n                                account\n  -m, --create-home             create the user\'s home directory\n  -s, --shell SHELL             login shell of the new account\n  -u, --uid UID                 user ID of the new account\n');
    return 2;
  }
  const name = rest[0];
  if (!isRoot(ctx)) {
    ctx.err(denied('useradd', '/etc/passwd'));
    return 1;
  }
  if (!NAME_RE.test(name)) {
    ctx.err(`useradd: invalid user name '${name}'\n`);
    return 3;
  }
  if (state.users[name]) {
    ctx.err(`useradd: user '${name}' already exists\n`);
    return 9;
  }
  const supp = o.G ? parseGroups(ctx, o.G, 'useradd') : [];
  if (!supp) return 6;
  let gidName;
  if (o.g) {
    gidName = state.groups.find((g) => g === o.g || String(state.gids[g]) === o.g);
    if (!gidName) {
      ctx.err(`useradd: group '${o.g}' does not exist\n`);
      return 6;
    }
  }
  if (o.u && Object.values(state.users).some((u) => String(u.uid) === o.u)) {
    ctx.err(`useradd: UID ${o.u} is not unique\n`);
    return 4;
  }
  const home = o.d ?? `/home/${name}`;
  createUser(ctx, name, { uid: o.u ? Number(o.u) : undefined, gidName, groups: supp, gecos: o.c ?? '', home, shell: o.s ?? '/bin/sh', system: Boolean(o.r), noGroup: Boolean(o.N), mkhome: Boolean(o.m) && !o.M, mail: !o.r });
  return 0;
}

async function promptPassword(ctx, user, { retry = true } = {}) {
  for (let t = 0; t < 3; t++) {
    const p1 = await ctx.ask('New password: ');
    const bad = p1.length < 8 ? 'BAD PASSWORD: The password is shorter than 8 characters' : null;
    if (bad && !isRoot(ctx)) {
      ctx.out(`${bad}\n`);
      if (t < 2) continue;
      ctx.err('passwd: Have exhausted maximum number of retries for service\npasswd: password unchanged\n');
      return false;
    }
    if (bad) ctx.out(`${bad}\n`);
    const p2 = await ctx.ask('Retype new password: ');
    if (p1 !== p2) {
      ctx.out('Sorry, passwords do not match.\n');
      ctx.err('passwd: Authentication token manipulation error\npasswd: password unchanged\n');
      if (!retry) return false;
      const again = await ctx.ask('Try again? [y/N] ');
      if (/^y/i.test(again)) continue;
      return false;
    }
    ctx.state.os.passwords[user] = p1;
    ctx.state.os.locked.delete(user);
    writeAccounts(ctx.state, ctx.vfs);
    ctx.out('passwd: password updated successfully\n');
    return true;
  }
  return false;
}

export async function adduser(ctx, args) {
  const { state } = ctx;
  const o = { names: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--system') o.system = true;
    else if (a === '--disabled-password' || a === '--disabled-login') o.disabled = true;
    else if (a === '--no-create-home') o.nohome = true;
    else if (a === '--gecos') o.gecos = args[++i];
    else if (a.startsWith('--gecos=')) o.gecos = a.slice(8);
    else if (a === '--home') o.home = args[++i];
    else if (a === '--shell') o.shell = args[++i];
    else if (a === '--ingroup') o.ingroup = args[++i];
    else if (a === '--uid') o.uid = args[++i];
    else if (a === '--group') o.group = true;
    else if (a.startsWith('-')) {
      ctx.err(`adduser: Unknown option: ${a}\n`);
      return 1;
    } else o.names.push(a);
  }
  if (!o.names.length) {
    ctx.err('adduser: Only one or two names allowed.\n');
    return 1;
  }
  if (!isRoot(ctx)) {
    ctx.err('adduser: Only root may add a user or group to the system.\n');
    return 1;
  }
  if (o.names.length === 2) {
    const [u, g] = o.names;
    if (!state.users[u]) {
      ctx.err(`fatal: The user \`${u}' does not exist.\n`);
      return 1;
    }
    if (!state.groups.includes(g)) {
      ctx.err(`fatal: The group \`${g}' does not exist.\n`);
      return 1;
    }
    if (!state.users[u].groups.includes(g)) state.users[u].groups.push(g);
    sync(ctx);
    ctx.out(`info: Adding user \`${u}' to group \`${g}' ...\n`);
    return 0;
  }
  const name = o.names[0];
  if (o.group || (o.system && args.includes('--group'))) {
    return addgroup(ctx, [name]);
  }
  if (!NAME_RE.test(name)) {
    ctx.err(`fatal: Allowed characters for usernames: lowercase letters, digits, underscore, dash.\nfatal: Invalid username \`${name}'.\n`);
    return 1;
  }
  if (state.users[name]) {
    ctx.err(`fatal: The user \`${name}' already exists.\n`);
    return 1;
  }
  const home = o.home ?? (o.system ? `/home/${name}` : `/home/${name}`);
  const uid = o.uid ? Number(o.uid) : nextUid(state, o.system);
  ctx.out(`info: Adding ${o.system ? 'system ' : ''}user \`${name}' ...\ninfo: Selecting UID/GID from range ${o.system ? '100 to 999' : '1000 to 59999'} ...\n`);
  let gidName = o.ingroup;
  if (gidName && !state.groups.includes(gidName)) {
    ctx.err(`fatal: The group \`${gidName}' does not exist.\n`);
    return 1;
  }
  let gid = null;
  if (!gidName) {
    gid = nextGid(state, uid, o.system);
    ctx.out(`info: Adding new group \`${name}' (${gid}) ...\n`);
  }
  ctx.out(`info: Adding new user \`${name}' (${uid}) with group \`${gidName ?? name} (${gid ?? state.gids[gidName]})' ...\n`);
  const mk = !o.nohome && !o.system;
  if (mk) ctx.out(`info: Creating home directory \`${home}' ...\ninfo: Copying files from \`/etc/skel' ...\n`);
  createUser(ctx, name, { uid, gidName, groups: [], gecos: o.gecos ?? '', home, shell: o.shell ?? (o.system ? '/usr/sbin/nologin' : '/bin/bash'), system: Boolean(o.system), mkhome: mk, mail: !o.system });
  if (gid !== null && state.gids[name] !== gid) state.gids[name] = gid;
  if (o.system || o.disabled) return 0;
  await promptPassword(ctx, name);
  if (o.gecos === undefined) {
    ctx.out(`Changing the user information for ${name}\nEnter the new value, or press ENTER for the default\n`);
    const fields = [];
    for (const f of ['Full Name', 'Room Number', 'Work Phone', 'Home Phone', 'Other']) fields.push(await ctx.ask(`\t${f} []: `));
    const ok = await ctx.ask('Is the information correct? [Y/n] ');
    if (yesDefault(ok)) {
      state.os.userinfo[name].gecos = fields.slice(0, 4).join(',') + (fields[4] ? `,${fields[4]}` : '');
      sync(ctx);
    }
  }
  return 0;
}

export function usermod(ctx, args) {
  const { state } = ctx;
  const o = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (/^-[aGsdclLUugm]+$/.test(a) && a.length > 2 && /^-a/.test(a)) {
      for (const c of a.slice(1)) {
        if (c === 'a') o.a = true;
        if (c === 'G') o.G = args[++i];
      }
    } else if (a === '-a' || a === '--append') o.a = true;
    else if (a === '-G' || a === '--groups') o.G = args[++i];
    else if (a === '-s' || a === '--shell') o.s = args[++i];
    else if (a === '-d' || a === '--home') o.d = args[++i];
    else if (a === '-c' || a === '--comment') o.c = args[++i];
    else if (a === '-l' || a === '--login') o.l = args[++i];
    else if (a === '-L' || a === '--lock') o.L = true;
    else if (a === '-U' || a === '--unlock') o.U = true;
    else if (a === '-u' || a === '--uid') o.u = args[++i];
    else if (a === '-g' || a === '--gid') o.g = args[++i];
    else if (a === '-m' || a === '--move-home') o.m = true;
    else if (a.startsWith('-')) {
      ctx.err(`usermod: invalid option -- '${a.replace(/^-+/, '')}'\n`);
      return 2;
    } else rest.push(a);
  }
  if (rest.length !== 1) {
    ctx.err('Usage: usermod [options] LOGIN\n');
    return 2;
  }
  const name = rest[0];
  if (!isRoot(ctx)) {
    ctx.err(denied('usermod', '/etc/passwd'));
    return 1;
  }
  if (!state.users[name]) {
    ctx.err(`usermod: user '${name}' does not exist\n`);
    return 6;
  }
  if (o.a && o.G === undefined) {
    ctx.err("usermod: option '-a' requires option '-G'\n");
    return 2;
  }
  const busy = state.os.procs.some((p) => p.user === name && p.tty !== '?') || state.os.procs.some((p) => p.user === name);
  if ((o.l || o.u || (o.d && o.m)) && busy) {
    const pid = state.os.procs.find((p) => p.user === name).pid;
    ctx.err(`usermod: user ${name} is currently used by process ${pid}\n`);
    return 8;
  }
  const u = state.users[name];
  if (o.G !== undefined) {
    const g = parseGroups(ctx, o.G, 'usermod');
    if (!g) return 6;
    u.groups = o.a ? [...new Set([...u.groups, ...g])] : [u.groups[0], ...g.filter((x) => x !== u.groups[0])];
  }
  if (o.g) {
    const gn = state.groups.find((x) => x === o.g || String(state.gids[x]) === o.g);
    if (!gn) {
      ctx.err(`usermod: group '${o.g}' does not exist\n`);
      return 6;
    }
    u.groups = [gn, ...u.groups.slice(1).filter((x) => x !== gn)];
    u.gid = state.gids[gn];
  }
  const info = state.os.userinfo[name];
  if (o.s) info.shell = o.s;
  if (o.c !== undefined) info.gecos = o.c;
  if (o.u) u.uid = Number(o.u);
  if (o.d) {
    if (o.m && ctx.vfs.stat(info.home, '/')) {
      const node = ctx.vfs.stat(info.home, '/');
      ctx.vfs.mkdirp(o.d.slice(0, o.d.lastIndexOf('/')) || '/', '/');
      ctx.vfs.put(o.d, '/', node);
      ctx.vfs.remove(info.home, '/');
    }
    info.home = o.d;
  }
  if (o.L) state.os.locked.add(name);
  if (o.U) state.os.locked.delete(name);
  if (o.l) {
    state.users[o.l] = u;
    delete state.users[name];
    state.os.userinfo[o.l] = info;
    delete state.os.userinfo[name];
    if (name in state.os.passwords) {
      state.os.passwords[o.l] = state.os.passwords[name];
      delete state.os.passwords[name];
    }
  }
  sync(ctx);
  return 0;
}

export function userdel(ctx, args) {
  const { state, vfs } = ctx;
  const flags = new Set(args.filter((a) => a.startsWith('-')).flatMap((a) => (a.startsWith('--') ? [a.slice(2)] : [...a.slice(1)])));
  const names = args.filter((a) => !a.startsWith('-'));
  if (names.length !== 1) {
    ctx.err('Usage: userdel [options] LOGIN\n');
    return 2;
  }
  const name = names[0];
  if (!isRoot(ctx)) {
    ctx.err(denied('userdel', '/etc/passwd'));
    return 1;
  }
  if (!state.users[name]) {
    ctx.err(`userdel: user '${name}' does not exist\n`);
    return 6;
  }
  if (state.os.procs.some((p) => p.user === name) && !flags.has('f') && !flags.has('force')) {
    ctx.err(`userdel: user ${name} is currently used by process ${state.os.procs.find((p) => p.user === name).pid}\n`);
    return 8;
  }
  const info = state.os.userinfo[name];
  const priv = state.users[name].groups[0];
  delete state.users[name];
  delete state.os.userinfo[name];
  delete state.os.passwords[name];
  state.os.locked.delete(name);
  delete state.os.crontabs[name];
  if (priv === name && !Object.values(state.users).some((u) => u.groups[0] === name)) {
    state.groups = state.groups.filter((g) => g !== name);
    delete state.gids[name];
  }
  for (const u of Object.values(state.users)) u.groups = u.groups.filter((g) => state.groups.includes(g));
  if (flags.has('r') || flags.has('remove')) {
    if (vfs.stat(info.home, '/')) removeTree(vfs, info.home);
    else ctx.err(`userdel: ${name} home directory (${info.home}) not found\n`);
    const mail = `/var/mail/${name}`;
    if (vfs.stat(mail, '/')) vfs.remove(mail, '/');
    else ctx.err(`userdel: ${name} mail spool (${mail}) not found\n`);
  }
  sync(ctx);
  return 0;
}

function removeTree(vfs, path) {
  const n = vfs.stat(path, '/', false);
  if (n?.type === 'd') for (const k of Object.keys(n.children)) removeTree(vfs, `${path}/${k}`);
  vfs.remove(path, '/');
}

export function deluser(ctx, args) {
  const { state } = ctx;
  const flags = args.filter((a) => a.startsWith('-'));
  const names = args.filter((a) => !a.startsWith('-'));
  if (!isRoot(ctx)) {
    ctx.err('deluser: Only root may remove a user or group from the system.\n');
    return 1;
  }
  if (flags.includes('--group')) return delgroup(ctx, names);
  if (names.length === 2) {
    const [u, g] = names;
    if (!state.users[u]) {
      ctx.err(`fatal: The user \`${u}' does not exist.\n`);
      return 1;
    }
    if (!state.groups.includes(g)) {
      ctx.err(`fatal: The group \`${g}' does not exist.\n`);
      return 1;
    }
    if (!state.users[u].groups.slice(1).includes(g)) {
      ctx.err(`fatal: The user \`${u}' is not a member of group \`${g}'.\n`);
      return 1;
    }
    state.users[u].groups = state.users[u].groups.filter((x, i) => i === 0 || x !== g);
    sync(ctx);
    ctx.out(`info: Removing user \`${u}' from group \`${g}' ...\n`);
    return 0;
  }
  if (names.length !== 1) {
    ctx.err('deluser: Only one or two names allowed.\n');
    return 1;
  }
  const name = names[0];
  if (!state.users[name]) {
    ctx.err(`fatal: The user \`${name}' does not exist.\n`);
    return 1;
  }
  if (state.os.procs.some((p) => p.user === name)) {
    ctx.err(`/usr/sbin/deluser: ${name} is still logged in? (process ${state.os.procs.find((p) => p.user === name).pid})\n`);
    return 1;
  }
  const rmHome = flags.includes('--remove-home') || flags.includes('--remove-all-files');
  if (rmHome) ctx.out("info: Looking for files to backup/remove ...\ninfo: Removing files ...\ninfo: Removing crontab ...\n");
  ctx.out(`info: Removing user \`${name}' ...\n`);
  userdel(ctx, rmHome ? ['-r', name] : [name]);
  return 0;
}

export function groupadd(ctx, args) {
  const { state } = ctx;
  let gid;
  let force = false;
  let system = false;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-g' || a === '--gid') gid = args[++i];
    else if (a === '-f' || a === '--force') force = true;
    else if (a === '-r' || a === '--system') system = true;
    else if (a.startsWith('-')) {
      ctx.err(`groupadd: invalid option -- '${a.replace(/^-+/, '')}'\n`);
      return 2;
    } else rest.push(a);
  }
  if (rest.length !== 1) {
    ctx.err('Usage: groupadd [options] GROUP\n');
    return 2;
  }
  const name = rest[0];
  if (!isRoot(ctx)) {
    ctx.err(denied('groupadd', '/etc/group'));
    return 1;
  }
  if (!/^[a-z_][a-z0-9_-]*$/.test(name)) {
    ctx.err(`groupadd: '${name}' is not a valid group name\n`);
    return 3;
  }
  if (state.groups.includes(name)) {
    if (force) return 0;
    ctx.err(`groupadd: group '${name}' already exists\n`);
    return 9;
  }
  if (gid !== undefined && Object.values(state.gids).includes(Number(gid))) {
    ctx.err(`groupadd: GID '${gid}' already exists\n`);
    return 4;
  }
  addGroup(state, name, gid !== undefined ? Number(gid) : nextGid(state, undefined, system));
  sync(ctx);
  return 0;
}

export function addgroup(ctx, args) {
  const { state } = ctx;
  const names = args.filter((a) => !a.startsWith('-'));
  const system = args.includes('--system');
  if (!isRoot(ctx)) {
    ctx.err('addgroup: Only root may add a user or group to the system.\n');
    return 1;
  }
  if (names.length === 2) return adduserToGroup(ctx, names[0], names[1]);
  const name = names[0];
  if (!name) {
    ctx.err('addgroup: Only one or two names allowed.\n');
    return 1;
  }
  if (state.groups.includes(name)) {
    ctx.err(`fatal: The group \`${name}' already exists.\n`);
    return 1;
  }
  const i = args.indexOf('--gid');
  const gid = nextGid(state, i >= 0 ? Number(args[i + 1]) : undefined, system);
  addGroup(state, name, gid);
  sync(ctx);
  ctx.out(`info: Adding group \`${name}' (GID ${gid}) ...\n`);
  return 0;
}

function adduserToGroup(ctx, u, g) {
  const { state } = ctx;
  if (!state.users[u]) {
    ctx.err(`fatal: The user \`${u}' does not exist.\n`);
    return 1;
  }
  if (!state.groups.includes(g)) {
    ctx.err(`fatal: The group \`${g}' does not exist.\n`);
    return 1;
  }
  if (!state.users[u].groups.includes(g)) state.users[u].groups.push(g);
  sync(ctx);
  ctx.out(`info: Adding user \`${u}' to group \`${g}' ...\n`);
  return 0;
}

export function groupdel(ctx, args) {
  const { state } = ctx;
  const name = args.filter((a) => !a.startsWith('-'))[0];
  if (!name) {
    ctx.err('Usage: groupdel [options] GROUP\n');
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err(denied('groupdel', '/etc/group'));
    return 1;
  }
  if (!state.groups.includes(name)) {
    ctx.err(`groupdel: group '${name}' does not exist\n`);
    return 6;
  }
  const owner = Object.entries(state.users).find(([, u]) => u.groups[0] === name);
  if (owner) {
    ctx.err(`groupdel: cannot remove the primary group of user '${owner[0]}'\n`);
    return 8;
  }
  state.groups = state.groups.filter((g) => g !== name);
  delete state.gids[name];
  for (const u of Object.values(state.users)) u.groups = u.groups.filter((g) => g !== name);
  sync(ctx);
  return 0;
}

export function delgroup(ctx, args) {
  const { state } = ctx;
  const name = args.filter((a) => !a.startsWith('-'))[0];
  if (!isRoot(ctx)) {
    ctx.err('delgroup: Only root may remove a user or group from the system.\n');
    return 1;
  }
  if (!name || !state.groups.includes(name)) {
    ctx.err(`fatal: The group \`${name ?? ''}' does not exist.\n`);
    return 1;
  }
  const owner = Object.entries(state.users).find(([, u]) => u.groups[0] === name);
  if (owner) {
    ctx.err(`/usr/sbin/delgroup: \`${name}' still has \`${owner[0]}' as a member.\n`);
    return 8;
  }
  ctx.out(`info: Removing group \`${name}' ...\n`);
  return groupdel(ctx, [name]);
}

export function groupmod(ctx, args) {
  const { state } = ctx;
  let n;
  let g;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-n' || args[i] === '--new-name') n = args[++i];
    else if (args[i] === '-g' || args[i] === '--gid') g = args[++i];
    else rest.push(args[i]);
  }
  if (!isRoot(ctx)) {
    ctx.err(denied('groupmod', '/etc/group'));
    return 1;
  }
  const name = rest[0];
  if (!name || !state.groups.includes(name)) {
    ctx.err(`groupmod: group '${name ?? ''}' does not exist\n`);
    return 6;
  }
  if (n) {
    if (state.groups.includes(n)) {
      ctx.err(`groupmod: group '${n}' already exists\n`);
      return 9;
    }
    state.groups = state.groups.map((x) => (x === name ? n : x));
    state.gids[n] = state.gids[name];
    delete state.gids[name];
    for (const u of Object.values(state.users)) u.groups = u.groups.map((x) => (x === name ? n : x));
  }
  if (g) {
    const key = n ?? name;
    state.gids[key] = Number(g);
    for (const u of Object.values(state.users)) if (u.groups[0] === key) u.gid = Number(g);
  }
  sync(ctx);
  return 0;
}

export function gpasswd(ctx, args) {
  const { state } = ctx;
  const op = args[0];
  const [user, group] = op === '-a' || op === '-d' ? [args[1], args[2]] : [null, args[0]];
  if (!isRoot(ctx)) {
    ctx.err('gpasswd: Permission denied.\n');
    return 1;
  }
  if (!group || !state.groups.includes(group)) {
    ctx.err(`gpasswd: group '${group ?? ''}' does not exist in /etc/group\n`);
    return 3;
  }
  if (op === '-a') {
    if (!state.users[user]) {
      ctx.err(`gpasswd: user '${user}' does not exist\n`);
      return 3;
    }
    if (!state.users[user].groups.includes(group)) state.users[user].groups.push(group);
    ctx.out(`Adding user ${user} to group ${group}\n`);
  } else if (op === '-d') {
    if (!state.users[user]?.groups.slice(1).includes(group)) {
      ctx.err(`gpasswd: user '${user}' is not a member of '${group}'\n`);
      return 3;
    }
    state.users[user].groups = state.users[user].groups.filter((g, i) => i === 0 || g !== group);
    ctx.out(`Removing user ${user} from group ${group}\n`);
  } else {
    ctx.err('Usage: gpasswd [option] GROUP\n');
    return 2;
  }
  sync(ctx);
  return 0;
}

export async function passwd(ctx, args) {
  const { state } = ctx;
  const flags = args.filter((a) => a.startsWith('-'));
  const target = args.find((a) => !a.startsWith('-')) ?? state.user;
  if (!state.users[target]) {
    ctx.err(`passwd: user '${target}' does not exist\n`);
    return 1;
  }
  if (target !== state.user && !isRoot(ctx)) {
    ctx.err(`passwd: You may not view or modify password information for ${target}.\n`);
    return 1;
  }
  const f = flags[0];
  if (f === '-S' || f === '--status') {
    const pw = state.os.passwords[target];
    const code = state.os.locked.has(target) ? 'L' : pw === undefined ? (SYSTEM_USERS.some((u) => u[0] === target) ? 'L' : 'L') : 'P';
    ctx.out(`${target} ${code} ${isoDay(ctx.vfs.now(), state.tz)} 0 99999 7 -1\n`);
    return 0;
  }
  if (f) {
    if (!isRoot(ctx)) {
      ctx.err('passwd: Permission denied.\n');
      return 1;
    }
    if (f === '-l' || f === '--lock') state.os.locked.add(target);
    else if (f === '-u' || f === '--unlock') state.os.locked.delete(target);
    else if (f === '-d' || f === '--delete') state.os.passwords[target] = null;
    else if (f !== '-e' && f !== '--expire') {
      ctx.err(`passwd: invalid option -- '${f.replace(/^-+/, '')}'\n`);
      return 2;
    }
    writeAccounts(state, ctx.vfs);
    ctx.out('passwd: password expiry information changed.\n');
    return 0;
  }
  ctx.out(`Changing password for ${target}.\n`);
  if (!isRoot(ctx)) {
    const cur = await ctx.ask('Current password: ');
    if (!checkPassword(state, target, cur)) {
      ctx.err('passwd: Authentication token manipulation error\npasswd: password unchanged\n');
      return 10;
    }
  }
  return (await promptPassword(ctx, target, { retry: false })) ? 0 : 10;
}

export function chpasswd(ctx) {
  if (!isRoot(ctx)) {
    ctx.err('chpasswd: Permission denied.\nchpasswd: cannot lock /etc/passwd; try again later.\n');
    return 1;
  }
  let st = 0;
  for (const [i, line] of ctx.stdin.split('\n').filter(Boolean).entries()) {
    const [u, ...p] = line.split(':');
    if (!ctx.state.users[u]) {
      ctx.err(`chpasswd: line ${i + 1}: user '${u}' does not exist\nchpasswd: error detected, changes ignored\n`);
      return 1;
    }
    ctx.state.os.passwords[u] = p.join(':');
  }
  writeAccounts(ctx.state, ctx.vfs);
  return st;
}

export function chage(ctx, args) {
  const { state } = ctx;
  const name = args.filter((a) => !a.startsWith('-')).at(-1) ?? state.user;
  if (!args.includes('-l')) {
    ctx.err('Usage: chage [options] LOGIN\n');
    return 2;
  }
  if (!state.users[name]) {
    ctx.err(`chage: user '${name}' does not exist\n`);
    return 1;
  }
  if (name !== state.user && !isRoot(ctx)) {
    ctx.err('chage: Permission denied\n');
    return 1;
  }
  const d = ctx.vfs.now();
  const m = d.toLocaleString('en-US', { month: 'short', timeZone: state.tz });
  const day = d.toLocaleString('en-US', { day: '2-digit', timeZone: state.tz });
  const y = d.toLocaleString('en-US', { year: 'numeric', timeZone: state.tz });
  ctx.out(`Last password change\t\t\t\t\t: ${m} ${day}, ${y}\nPassword expires\t\t\t\t\t: never\nPassword inactive\t\t\t\t\t: never\nAccount expires\t\t\t\t\t\t: never\nMinimum number of days between password change\t\t: 0\nMaximum number of days between password change\t\t: 99999\nNumber of days of warning before password expires\t: 7\n`);
  return 0;
}

export function getent(ctx, args) {
  const { state } = ctx;
  const [db, key] = args;
  if (!db) {
    ctx.err('Usage: getent [OPTION...] database [key ...]\n');
    return 1;
  }
  const a = accountFiles(state);
  const pick = (text, k) => text.split('\n').filter(Boolean).filter((l) => k === undefined || l.split(':')[0] === k || l.split(':')[2] === k);
  if (db === 'passwd' || db === 'group' || db === 'shadow') {
    if (db === 'shadow' && !isRoot(ctx)) return 2;
    const rows = pick(a[db], key);
    if (key !== undefined && !rows.length) return 2;
    for (const r of rows) ctx.out(r + '\n');
    return 0;
  }
  if (db === 'hosts') {
    if (key === 'localhost' || key === undefined) {
      ctx.out('127.0.0.1       localhost\n');
      return 0;
    }
    return 2;
  }
  ctx.err(`Unknown database: ${db}\nTry \`getent --help' or \`getent --usage' for more information.\n`);
  return 1;
}
