import { nextId, writeShadow, groupRows, writeGroups, syncPasswdFile, hashFor, passwdStatus, mailDirFor } from '../ops.js';
import { logAuto } from '../state.js';
import { passwdRows } from '../state.js';
import { strftime, pad, isRoot, daysSince1970, readText, lines, z2 } from '../lib.js';
import { binPath } from '../paths.js';

function parseOpts(args, { valued = '', flags = '', long = {} }) {
  const o = { v: {}, f: new Set(), rest: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      o.rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const [k, val] = a.slice(2).split('=');
      const m = long[k];
      if (!m) return { error: `unrecognized option '${a}'` };
      if (valued.includes(m)) o.v[m] = val ?? args[++i];
      else o.f.add(m);
    } else if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valued.includes(c)) {
          o.v[c] = a.slice(j + 1) || args[++i];
          break;
        }
        if (!flags.includes(c)) return { error: `invalid option -- '${c}'` };
        o.f.add(c);
      }
    } else o.rest.push(a);
  }
  return o;
}

const tty = (ctx) => ctx.state.os.sessions[0]?.tty ?? 'pts/0';
const pidOf = (ctx) => ctx.state.os.nextPid++;
const NAME_RE = /^[a-z_][a-z0-9_-]*\$?$/;

function copySkel(ctx, home, name) {
  const { vfs } = ctx;
  vfs.mkdirp(home, '/', { owner: name, group: name, mode: 0o700 });
  const skel = vfs.stat('/etc/skel', '/');
  const h = vfs.stat(home, '/');
  h.mode = 0o700;
  h.owner = name;
  h.group = name;
  for (const [k, n] of Object.entries(skel?.children ?? {})) {
    const c = vfs.clone(n, { owner: name });
    c.group = name;
    h.children[k] = c;
  }
}

export function useradd(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { valued: 'cdegGsukKp', flags: 'mMrNoU', long: { 'create-home': 'm', 'no-create-home': 'M', system: 'r', home: 'd', 'home-dir': 'd', shell: 's', gid: 'g', groups: 'G', comment: 'c', uid: 'u', 'no-user-group': 'N', 'user-group': 'U', expiredate: 'e' } });
  if (p.error) {
    ctx.err(`useradd: ${p.error}\n`);
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err('useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.\n'.split('\n')[0] + '\n');
    return 1;
  }
  if (p.rest.length !== 1) {
    ctx.err('Usage: useradd [options] LOGIN\n       useradd -D\n       useradd -D [options]\n\nOptions:\n  -c, --comment COMMENT         GECOS field of the new account\n  -d, --home-dir HOME_DIR       home directory of the new account\n  -g, --gid GROUP               name or ID of the primary group of the new account\n  -G, --groups GROUPS           list of supplementary groups of the new account\n  -m, --create-home             create the user\'s home directory\n  -s, --shell SHELL             login shell of the new account\n  -u, --uid UID                 user ID of the new account\n');
    return 2;
  }
  const name = p.rest[0];
  if (!NAME_RE.test(name) || name.length > 32) {
    ctx.err(`useradd: invalid user name '${name}'\n`);
    return 3;
  }
  if (state.users[name]) {
    ctx.err(`useradd: user '${name}' already exists\n`);
    return 9;
  }
  const prow = passwdRows(vfs);
  const grows = groupRows(vfs);
  const sys = p.f.has('r');
  let uid;
  if (p.v.u !== undefined) {
    uid = Number(p.v.u);
    if (!/^\d+$/.test(p.v.u)) {
      ctx.err(`useradd: invalid user ID '${p.v.u}'\n`);
      return 3;
    }
    if (prow.some((r) => Number(r[2]) === uid) && !p.f.has('o')) {
      ctx.err(`useradd: UID ${uid} is not unique\n`);
      return 4;
    }
  } else if (sys) {
    uid = 999;
    while (prow.some((r) => Number(r[2]) === uid)) uid--;
  } else uid = nextId(prow, 2);
  let gid;
  let gname = name;
  let makeGroup = !p.f.has('N') && p.v.g === undefined;
  if (p.v.g !== undefined) {
    const g = grows.find((r) => r[0] === p.v.g || r[2] === p.v.g);
    if (!g) {
      ctx.err(`useradd: group '${p.v.g}' does not exist\n`);
      return 6;
    }
    gid = Number(g[2]);
    gname = g[0];
  } else if (p.f.has('N')) {
    gid = 100;
    gname = 'users';
  } else {
    if (grows.some((r) => r[0] === name)) {
      gid = Number(grows.find((r) => r[0] === name)[2]);
      makeGroup = false;
    } else if (!sys && !grows.some((r) => Number(r[2]) === uid)) gid = uid;
    else gid = sys ? (() => { let g = 999; while (grows.some((r) => Number(r[2]) === g)) g--; return g; })() : nextId(grows, 2);
  }
  const extra = p.v.G ? p.v.G.split(',').filter(Boolean) : [];
  for (const g of extra) if (!grows.some((r) => r[0] === g)) {
    ctx.err(`useradd: group '${g}' does not exist\n`);
    return 6;
  }
  const shell = p.v.s ?? '/bin/bash';
  const home = p.v.d ?? `/home/${name}`;
  const pid = pidOf(ctx);
  if (makeGroup) {
    grows.push([name, 'x', String(gid), '']);
    logAuto(state, vfs, 'useradd', pid, `new group: name=${name}, GID=${gid}`);
  }
  for (const g of extra) {
    const row = grows.find((r) => r[0] === g);
    row[3] = [...row[3].split(',').filter(Boolean), name].join(',');
    logAuto(state, vfs, 'useradd', pid, `add '${name}' to group '${g}'`);
    logAuto(state, vfs, 'useradd', pid, `add '${name}' to shadow group '${g}'`);
  }
  prow.push([name, 'x', String(uid), String(gid), p.v.c ?? '', home, shell]);
  state.users[name] = { uid, gid, groups: [gname] };
  state.os.userInfo[name] = { comment: p.v.c ?? '', home, shell };
  state.os.shadow[name] = { hash: '!!', last: daysSince1970(vfs.now()), min: 0, max: 99999, warn: 7, inact: -1, expire: p.v.e ? daysSince1970(new Date(p.v.e)) : -1 };
  syncPasswdFile(state, vfs, prow);
  writeGroups(state, vfs, grows);
  state.users[name].groups = [gname, ...grows.filter((r) => r[3].split(',').includes(name) && r[0] !== gname).map((r) => r[0])];
  logAuto(state, vfs, 'useradd', pid, `new user: name=${name}, UID=${uid}, GID=${gid}, home=${home}, shell=${shell}, from=/dev/${tty(ctx)}`);
  if (!sys && !p.f.has('M') || p.f.has('m')) {
    copySkel(ctx, home, name);
    mailDirFor(vfs, name);
    vfs.stat(`/var/spool/mail/${name}`, '/').group = 'mail';
  }
  return 0;
}

export function usermod(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { valued: 'cdegGlsu', flags: 'aLUmo', long: { append: 'a', groups: 'G', shell: 's', home: 'd', login: 'l', lock: 'L', unlock: 'U', comment: 'c', gid: 'g', uid: 'u', 'move-home': 'm' } });
  if (p.error) {
    ctx.err(`usermod: ${p.error}\n`);
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err('usermod: Permission denied.\n');
    return 1;
  }
  if (p.rest.length !== 1) {
    ctx.err('Usage: usermod [options] LOGIN\n');
    return 2;
  }
  const name = p.rest[0];
  if (!state.users[name]) {
    ctx.err(`usermod: user '${name}' does not exist\n`);
    return 6;
  }
  if (p.f.has('a') && p.v.G === undefined) {
    ctx.err("usermod: '-a' option requires '-G' option\n");
    return 2;
  }
  const prow = passwdRows(vfs);
  const grows = groupRows(vfs);
  const row = prow.find((r) => r[0] === name);
  if (p.v.G !== undefined) {
    const list = p.v.G.split(',').filter(Boolean);
    for (const g of list) if (!grows.some((r) => r[0] === g)) {
      ctx.err(`usermod: group '${g}' does not exist\n`);
      return 6;
    }
    for (const r of grows) {
      const members = r[3].split(',').filter(Boolean);
      const has = members.includes(name);
      if (list.includes(r[0]) && !has) members.push(name);
      else if (!p.f.has('a') && !list.includes(r[0]) && has) members.splice(members.indexOf(name), 1);
      r[3] = members.join(',');
    }
  }
  if (p.v.g !== undefined) {
    const g = grows.find((r) => r[0] === p.v.g || r[2] === p.v.g);
    if (!g) {
      ctx.err(`usermod: group '${p.v.g}' does not exist\n`);
      return 6;
    }
    row[3] = g[2];
    state.users[name].gid = Number(g[2]);
    state.users[name].groups[0] = g[0];
  }
  if (p.v.s !== undefined) {
    row[6] = p.v.s;
    state.os.userInfo[name].shell = p.v.s;
  }
  if (p.v.c !== undefined) {
    row[4] = p.v.c;
    state.os.userInfo[name].comment = p.v.c;
  }
  if (p.v.u !== undefined) {
    row[2] = p.v.u;
    state.users[name].uid = Number(p.v.u);
  }
  if (p.v.d !== undefined) {
    if (p.f.has('m') && vfs.stat(row[5], '/')) {
      const node = vfs.stat(row[5], '/', false);
      vfs.mkdirp(p.v.d.replace(/\/[^/]*$/, '') || '/', '/');
      vfs.put(p.v.d, '/', node);
      vfs.remove(row[5], '/');
    }
    row[5] = p.v.d;
    state.os.userInfo[name].home = p.v.d;
  }
  const sh = state.os.shadow[name];
  if (p.f.has('L') && !sh.hash.startsWith('!')) sh.hash = '!' + sh.hash;
  if (p.f.has('U')) {
    if (sh.hash === '!!') {
      ctx.err('usermod: unlocking the user\'s password would result in a passwordless account.\nYou should set a password with usermod -p to unlock this user\'s password.\n');
      return 1;
    }
    sh.hash = sh.hash.replace(/^!/, '');
  }
  if (p.v.e !== undefined) sh.expire = p.v.e === '' || p.v.e === '-1' ? -1 : daysSince1970(new Date(p.v.e));
  if (p.v.l !== undefined) {
    if (state.users[p.v.l]) {
      ctx.err(`usermod: user '${p.v.l}' already exists\n`);
      return 9;
    }
    row[0] = p.v.l;
    state.users[p.v.l] = state.users[name];
    delete state.users[name];
    state.os.userInfo[p.v.l] = state.os.userInfo[name];
    delete state.os.userInfo[name];
    state.os.shadow[p.v.l] = sh;
    delete state.os.shadow[name];
    if (state.os.passwords[name] !== undefined) {
      state.os.passwords[p.v.l] = state.os.passwords[name];
      delete state.os.passwords[name];
    }
    for (const r of grows) r[3] = r[3].split(',').map((m) => (m === name ? p.v.l : m)).join(',');
  }
  syncPasswdFile(state, vfs, prow);
  writeGroups(state, vfs, grows);
  const u = state.users[p.v.l ?? name];
  u.groups = [u.groups[0], ...grows.filter((r) => r[3].split(',').includes(p.v.l ?? name) && r[0] !== u.groups[0]).map((r) => r[0])];
  logAuto(state, vfs, 'usermod', pidOf(ctx), p.v.l ? `changed user: old name=${name}, new name=${p.v.l}` : p.v.G !== undefined ? `add '${name}' to group '${p.v.G}'` : 'change user');
  return 0;
}

export function userdel(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { flags: 'rfZ', long: { remove: 'r', force: 'f' } });
  if (p.error) {
    ctx.err(`userdel: ${p.error}\n`);
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err('userdel: Permission denied.\n');
    return 1;
  }
  const name = p.rest[0];
  if (!name) {
    ctx.err('Usage: userdel [options] LOGIN\n');
    return 2;
  }
  if (!state.users[name]) {
    ctx.err(`userdel: user '${name}' does not exist\n`);
    return 6;
  }
  if (name === 'root' || state.os.sessions.some((s) => s.user === name) && !p.f.has('f')) {
    ctx.err(`userdel: user ${name} is currently used by process ${state.os.sessions[0].bashPid}\n`);
    return 8;
  }
  const info = state.os.userInfo[name];
  const gname = state.users[name].groups[0];
  const prow = passwdRows(vfs).filter((r) => r[0] !== name);
  let grows = groupRows(vfs);
  for (const r of grows) r[3] = r[3].split(',').filter((m) => m && m !== name).join(',');
  const stillPrimary = prow.some((r) => Number(r[3]) === state.gids[gname]);
  if (!stillPrimary && gname === name) grows = grows.filter((r) => r[0] !== name);
  delete state.users[name];
  delete state.os.userInfo[name];
  delete state.os.shadow[name];
  delete state.os.passwords[name];
  syncPasswdFile(state, vfs, prow);
  writeGroups(state, vfs, grows);
  logAuto(state, vfs, 'userdel', pidOf(ctx), `delete user '${name}'`);
  if (!stillPrimary && gname === name) logAuto(state, vfs, 'userdel', pidOf(ctx), `removed group '${name}' owned by '${name}'`);
  if (p.f.has('r')) {
    if (vfs.stat(info.home, '/', false)) vfs.remove(info.home, '/');
    else ctx.err(`userdel: ${name} home directory (${info.home}) not found\n`);
    if (vfs.stat(`/var/spool/mail/${name}`, '/', false)) vfs.remove(`/var/spool/mail/${name}`, '/');
    else ctx.err(`userdel: ${name} mail spool (/var/spool/mail/${name}) not found\n`);
  }
  return 0;
}

export async function passwd(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { flags: 'luSedxnw', long: { lock: 'l', unlock: 'u', status: 'S', expire: 'e', delete: 'd', stdin: '$' } });
  const stdin = args.includes('--stdin');
  const flags = new Set(args.filter((a) => /^-[a-zA-Z]+$/.test(a)).flatMap((a) => [...a.slice(1)]));
  for (const [l, s] of [['--lock', 'l'], ['--unlock', 'u'], ['--status', 'S'], ['--expire', 'e'], ['--delete', 'd']]) if (args.includes(l)) flags.add(s);
  const rest = args.filter((a) => !a.startsWith('-'));
  const target = rest[0] ?? state.user;
  if (p.error && !stdin) {
    ctx.err(`passwd: ${p.error}\n`);
    return 2;
  }
  if (!state.users[target]) {
    ctx.err(`passwd: Unknown user name '${target}'.\n`);
    return 1;
  }
  if (target !== state.user && !isRoot(ctx)) {
    ctx.err('passwd: You may not view or modify password information for ' + target + '.\n');
    return 1;
  }
  const sh = state.os.shadow[target];
  const pid = pidOf(ctx);
  if (flags.has('S')) {
    const dt = strftime(new Date(sh.last * 86400000 + 43200000), state, '%Y-%m-%d');
    const st = passwdStatus(sh);
    ctx.out(`${target} ${st} ${dt} ${sh.min} ${sh.max} ${sh.warn} ${sh.inact} (${st === 'PS' ? 'Password set, SHA512 crypt.' : st === 'NP' ? 'Empty password.' : 'Password locked.'})\n`);
    return 0;
  }
  if (!isRoot(ctx) && (flags.has('l') || flags.has('u') || flags.has('e') || flags.has('d'))) {
    ctx.err('passwd: Permission denied.\n');
    return 1;
  }
  if (flags.has('l')) {
    ctx.out(`Locking password for user ${target}.\n`);
    if (!sh.hash.startsWith('!')) sh.hash = '!' + sh.hash;
    writeShadow(state, vfs);
    ctx.out('passwd: Success\n');
    return 0;
  }
  if (flags.has('u')) {
    ctx.out(`Unlocking password for user ${target}.\n`);
    if (sh.hash === '!!') {
      ctx.out('passwd: Warning: unlocked password would be empty.\npasswd: Unsafe operation (use -f to force)\n');
      return 1;
    }
    sh.hash = sh.hash.replace(/^!/, '');
    writeShadow(state, vfs);
    ctx.out('passwd: Success\n');
    return 0;
  }
  if (flags.has('e')) {
    ctx.out(`Expiring password for user ${target}.\n`);
    sh.last = 0;
    writeShadow(state, vfs);
    ctx.out('passwd: Success\n');
    return 0;
  }
  if (flags.has('d')) {
    ctx.out(`Removing password for user ${target}.\n`);
    sh.hash = '';
    delete state.os.passwords[target];
    writeShadow(state, vfs);
    ctx.out('passwd: Success\n');
    return 0;
  }
  const finish = (pw) => {
    state.os.passwords[target] = pw;
    sh.hash = hashFor(pw);
    sh.last = daysSince1970(vfs.now());
    writeShadow(state, vfs);
    logAuto(state, vfs, 'passwd', pid, `pam_unix(passwd:chauthtok): password changed for ${target}`);
    ctx.out('passwd: all authentication tokens updated successfully.\n');
    return 0;
  };
  if (stdin) {
    if (!isRoot(ctx)) {
      ctx.err('passwd: Permission denied.\n');
      return 1;
    }
    ctx.out(`Changing password for user ${target}.\n`);
    return finish(ctx.stdin.split('\n')[0]);
  }
  ctx.out(`Changing password for user ${target}.\n`);
  if (!isRoot(ctx)) {
    const cur = await ctx.ask('Current password: ');
    if (cur !== state.os.passwords[target]) {
      ctx.err('passwd: Authentication token manipulation error\n');
      return 10;
    }
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const a = await ctx.ask('New password: ');
    let weak = null;
    if (a.length < 8) weak = 'The password is shorter than 8 characters';
    else if (/^(.)\1+$/.test(a) || ['password', '12345678', 'qwertyui'].includes(a.toLowerCase())) weak = 'The password fails the dictionary check - it is based on a dictionary word';
    if (weak) {
      ctx.out(`BAD PASSWORD: ${weak}\n`);
      if (!isRoot(ctx)) continue;
    }
    const b = await ctx.ask('Retype new password: ');
    if (a !== b) {
      ctx.out('Sorry, passwords do not match.\n');
      ctx.err('passwd: Authentication token manipulation error\n');
      return 10;
    }
    return finish(a);
  }
  ctx.err('passwd: Have exhausted maximum number of retries for service\n');
  return 10;
}

export function groupadd(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { valued: 'g', flags: 'rf', long: { gid: 'g', system: 'r', force: 'f' } });
  if (p.error) {
    ctx.err(`groupadd: ${p.error}\n`);
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err('groupadd: Permission denied.\n');
    return 1;
  }
  const name = p.rest[0];
  if (!name) {
    ctx.err('Usage: groupadd [options] GROUP\n');
    return 2;
  }
  if (!NAME_RE.test(name)) {
    ctx.err(`groupadd: '${name}' is not a valid group name\n`);
    return 3;
  }
  const rows = groupRows(vfs);
  if (rows.some((r) => r[0] === name)) {
    if (p.f.has('f')) return 0;
    ctx.err(`groupadd: group '${name}' already exists\n`);
    return 9;
  }
  let gid;
  if (p.v.g !== undefined) {
    gid = Number(p.v.g);
    if (!/^\d+$/.test(p.v.g)) {
      ctx.err(`groupadd: invalid group ID '${p.v.g}'\n`);
      return 3;
    }
    if (rows.some((r) => Number(r[2]) === gid)) {
      ctx.err(`groupadd: GID '${gid}' already exists\n`);
      return 4;
    }
  } else if (p.f.has('r')) {
    gid = 999;
    while (rows.some((r) => Number(r[2]) === gid)) gid--;
  } else gid = nextId(rows, 2);
  rows.push([name, 'x', String(gid), '']);
  writeGroups(state, vfs, rows);
  logAuto(state, vfs, 'groupadd', pidOf(ctx), `group added to /etc/group: name=${name}, GID=${gid}`);
  logAuto(state, vfs, 'groupadd', pidOf(ctx), `new group: name=${name}, GID=${gid}`);
  return 0;
}

export function groupmod(ctx, args) {
  const { state, vfs } = ctx;
  const p = parseOpts(args, { valued: 'gn', long: { gid: 'g', 'new-name': 'n' } });
  if (p.error) {
    ctx.err(`groupmod: ${p.error}\n`);
    return 2;
  }
  if (!isRoot(ctx)) {
    ctx.err('groupmod: Permission denied.\n');
    return 1;
  }
  const rows = groupRows(vfs);
  const r = rows.find((x) => x[0] === p.rest[0]);
  if (!r) {
    ctx.err(`groupmod: group '${p.rest[0] ?? ''}' does not exist\n`);
    return 6;
  }
  if (p.v.n) {
    if (rows.some((x) => x[0] === p.v.n)) {
      ctx.err(`groupmod: group '${p.v.n}' already exists\n`);
      return 9;
    }
    r[0] = p.v.n;
  }
  if (p.v.g) r[2] = p.v.g;
  const prow = passwdRows(vfs);
  writeGroups(state, vfs, rows);
  syncPasswdFile(state, vfs, prow);
  return 0;
}

export function groupdel(ctx, args) {
  const { state, vfs } = ctx;
  if (!isRoot(ctx)) {
    ctx.err('groupdel: Permission denied.\n');
    return 1;
  }
  const name = args.find((a) => !a.startsWith('-'));
  if (!name) {
    ctx.err('Usage: groupdel [options] GROUP\n');
    return 2;
  }
  const rows = groupRows(vfs);
  const r = rows.find((x) => x[0] === name);
  if (!r) {
    ctx.err(`groupdel: group '${name}' does not exist\n`);
    return 6;
  }
  const prim = Object.entries(state.users).find(([, u]) => u.groups[0] === name);
  if (prim) {
    ctx.err(`groupdel: cannot remove the primary group of user '${prim[0]}'\n`);
    return 8;
  }
  writeGroups(state, vfs, rows.filter((x) => x[0] !== name));
  logAuto(state, vfs, 'groupdel', pidOf(ctx), `group removed from /etc/group: name=${name}`);
  return 0;
}

export function groups(ctx, args) {
  const { state } = ctx;
  const users = args.length ? args : [state.user];
  let st = 0;
  for (const n of users) {
    const u = state.users[n];
    if (!u) {
      ctx.err(`groups: ‘${n}’: no such user\n`);
      st = 1;
      continue;
    }
    ctx.out(`${args.length ? n + ' : ' : ''}${u.groups.join(' ')}\n`);
  }
  return st;
}

export function gpasswd(ctx, args) {
  const { state, vfs } = ctx;
  if (!isRoot(ctx)) {
    ctx.err('gpasswd: Permission denied.\n');
    return 1;
  }
  const op = args.find((a) => ['-a', '-d', '-M'].includes(a));
  const rest = args.filter((a) => !a.startsWith('-'));
  if (!op || rest.length < 2) {
    ctx.err('Usage: gpasswd [option] GROUP\n');
    return 2;
  }
  const [user, group] = op === '-M' ? [null, rest[1] ?? rest[0]] : rest;
  const rows = groupRows(vfs);
  const g = rows.find((r) => r[0] === (op === '-M' ? rest[1] : group));
  if (!g) {
    ctx.err(`gpasswd: group '${op === '-M' ? rest[1] : group}' does not exist\n`);
    return 3;
  }
  if (op === '-M') g[3] = rest[0];
  else {
    if (!state.users[user]) {
      ctx.err(`gpasswd: user '${user}' does not exist\n`);
      return 3;
    }
    const m = g[3].split(',').filter(Boolean);
    if (op === '-a') {
      ctx.out(`Adding user ${user} to group ${group}\n`);
      if (!m.includes(user)) m.push(user);
    } else {
      if (!m.includes(user)) {
        ctx.err(`gpasswd: user '${user}' is not a member of '${group}'\n`);
        return 3;
      }
      ctx.out(`Removing user ${user} from group ${group}\n`);
      m.splice(m.indexOf(user), 1);
    }
    g[3] = m.join(',');
  }
  writeGroups(state, vfs, rows);
  return 0;
}

export function chage(ctx, args) {
  const { state, vfs } = ctx;
  const vals = {};
  let list = false;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-l' || args[i] === '--list') list = true;
    else if (/^-[mMWIEd]$/.test(args[i])) vals[args[i][1]] = args[++i];
    else rest.push(args[i]);
  }
  const name = rest[0] ?? state.user;
  if (!state.users[name]) {
    ctx.err(`chage: user '${name}' does not exist\n`);
    return 1;
  }
  if (!isRoot(ctx) && (name !== state.user || !list)) {
    ctx.err('chage: Permission denied.\n');
    return 1;
  }
  const sh = state.os.shadow[name];
  if (!list && !Object.keys(vals).length) {
    ctx.err('Usage: chage [options] LOGIN\n');
    return 2;
  }
  if (Object.keys(vals).length) {
    if ('m' in vals) sh.min = Number(vals.m);
    if ('M' in vals) sh.max = Number(vals.M);
    if ('W' in vals) sh.warn = Number(vals.W);
    if ('I' in vals) sh.inact = Number(vals.I);
    if ('d' in vals) sh.last = /^\d+$/.test(vals.d) ? Number(vals.d) : daysSince1970(new Date(vals.d));
    if ('E' in vals) sh.expire = vals.E === '-1' ? -1 : /^\d+$/.test(vals.E) ? Number(vals.E) : daysSince1970(new Date(vals.E));
    writeShadow(state, vfs);
    return 0;
  }
  const dt = (d) => strftime(new Date(d * 86400000 + 43200000), state, '%b %d, %Y');
  const expires = sh.max >= 99999 || sh.max < 0 ? 'never' : dt(sh.last + sh.max);
  ctx.out(`Last password change\t\t\t\t\t: ${sh.last === 0 ? 'password must be changed' : dt(sh.last)}\nPassword expires\t\t\t\t\t: ${expires}\nPassword inactive\t\t\t\t\t: ${sh.inact < 0 ? 'never' : dt(sh.last + sh.max + sh.inact)}\nAccount expires\t\t\t\t\t\t: ${sh.expire < 0 ? 'never' : dt(sh.expire)}\nMinimum number of days between password change\t\t: ${sh.min < 0 ? 0 : sh.min}\nMaximum number of days between password change\t\t: ${sh.max < 0 ? 99999 : sh.max}\nNumber of days of warning before password expires\t: ${sh.warn < 0 ? 7 : sh.warn}\n`);
  return 0;
}

export function getent(ctx, args) {
  const { vfs } = ctx;
  const [db, ...keys] = args;
  const read = (p) => lines(readText(vfs, p));
  if (db === 'passwd' || db === 'group') {
    const rows = read(`/etc/${db}`);
    const pick = keys.length ? keys.map((k) => rows.find((r) => r.split(':')[0] === k || r.split(':')[db === 'passwd' ? 2 : 2] === k)) : rows;
    if (pick.some((x) => !x)) return 2;
    ctx.out(pick.map((r) => r + '\n').join(''));
    return 0;
  }
  if (db === 'hosts') {
    const rows = read('/etc/hosts').map((l) => l.trim().split(/\s+/));
    const pick = keys.length ? keys.map((k) => rows.find((r) => r.slice(1).includes(k) || r[0] === k)) : rows;
    if (pick.some((x) => !x)) return 2;
    ctx.out(pick.map((r) => `${r[0].padEnd(15)} ${r.slice(1).join(' ')}\n`).join(''));
    return 0;
  }
  if (!db) {
    ctx.err('Usage: getent [OPTION...] database [key ...]\n');
    return 1;
  }
  ctx.err(`Unknown database: ${db}\n`);
  return 1;
}

// ---------- su, sudo ----------
export function enterUser(ctx, user, login) {
  const { state } = ctx;
  const info = state.os.userInfo[user];
  state.os.suStack.push({ user: state.user, cwd: state.cwd, oldpwd: state.oldpwd, home: state.env.HOME, path: state.env.PATH, shell: state.env.SHELL });
  state.user = user;
  state.env.HOME = info.home;
  state.env.SHELL = info.shell;
  if (login) {
    state.env.PATH = user === 'root' ? '/root/.local/bin:/root/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin' : `${info.home}/.local/bin:${info.home}/bin:/usr/local/bin:/usr/bin:/usr/local/sbin:/usr/sbin`;
    state.oldpwd = null;
    state.cwd = ctx.vfs.stat(info.home, '/') ? info.home : '/';
  }
}

export function leaveUser(ctx) {
  const { state } = ctx;
  const prev = state.os.suStack.pop();
  if (!prev) return false;
  state.user = prev.user;
  state.cwd = prev.cwd;
  state.oldpwd = prev.oldpwd;
  state.env.HOME = prev.home;
  state.env.PATH = prev.path;
  state.env.SHELL = prev.shell;
  return true;
}

async function runAs(ctx, user, line) {
  const { state } = ctx;
  const saved = state.user;
  state.user = user;
  const hist = state.history.length;
  const st = state.status;
  try {
    await ctx.shell.exec(line);
  } finally {
    state.history.length = hist;
    state.user = saved;
  }
  const r = state.status;
  state.status = st;
  return r;
}

export async function su(ctx, args) {
  const { state, vfs } = ctx;
  let login = false;
  let cmd = null;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-' || a === '-l' || a === '--login') login = true;
    else if (a === '-c' || a === '--command') cmd = args[++i];
    else if (a.startsWith('-') && a.length > 1) {
      ctx.err(`su: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'su --help' for more information.\n`);
      return 1;
    } else rest.push(a);
  }
  const target = rest[0] ?? 'root';
  if (!state.users[target]) {
    ctx.err(`su: user ${target} does not exist or the user entry does not contain all the required fields\n`);
    return 1;
  }
  const pid = pidOf(ctx);
  if (!isRoot(ctx)) {
    const pw = await ctx.ask('Password: ');
    if (state.os.passwords[target] === undefined || pw !== state.os.passwords[target]) {
      ctx.err('su: Authentication failure\n');
      logAuto(state, vfs, 'su', pid, `pam_unix(su${login ? '-l' : ''}:auth): authentication failure; logname=${state.user} uid=${state.users[state.user].uid} euid=${state.users[state.user].uid} tty=${tty(ctx)} ruser=${state.user} rhost=  user=${target}`);
      return 1;
    }
  }
  logAuto(state, vfs, 'su', pid, `(to ${target}) ${state.user} on ${tty(ctx)}`);
  logAuto(state, vfs, 'su', pid, `pam_unix(su${login ? '-l' : ''}:session): session opened for user ${target}(uid=${state.users[target].uid}) by ${state.user}(uid=${state.users[state.user].uid})`);
  if (cmd !== null) {
    const saved = { user: state.user, home: state.env.HOME, cwd: state.cwd };
    state.user = target;
    state.env.HOME = state.os.userInfo[target].home;
    if (login) state.cwd = state.os.userInfo[target].home;
    const hist = state.history.length;
    const st = state.status;
    try {
      await ctx.shell.exec(cmd);
    } finally {
      state.history.length = hist;
      state.user = saved.user;
      state.env.HOME = saved.home;
      state.cwd = saved.cwd;
    }
    const r = state.status;
    state.status = st;
    return r;
  }
  enterUser(ctx, target, login);
  return 0;
}

export function exit(ctx) {
  if (leaveUser(ctx)) {
    ctx.out('exit\n');
    return 0;
  }
  ctx.out('logout\n');
  return 0;
}

const LECTURE = '\nWe trust you have received the usual lecture from the local System\nAdministrator. It usually boils down to these three things:\n\n    #1) Respect the privacy of others.\n    #2) Think before you type.\n    #3) With great power comes great responsibility.\n\n';

export async function sudo(ctx, args) {
  const { state, vfs } = ctx;
  const me = state.user;
  let asUser = 'root';
  let login = false;
  let shellMode = false;
  let i = 0;
  const flags = new Set();
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-u' || a === '--user') asUser = args[++i];
    else if (a.startsWith('--user=')) asUser = a.slice(7);
    else if (a === '-i' || a === '--login') login = true;
    else if (a === '-s' || a === '--shell') shellMode = true;
    else if (['-l', '-k', '-K', '-v', '-V', '-n', '-H', '-E', '-b', '-S', '--list', '--version', '--reset-timestamp', '--validate'].includes(a)) flags.add(a.replace(/^-+/, '')[0]);
    else if (a.startsWith('-')) {
      ctx.err(`sudo: invalid option -- '${a.replace(/^-+/, '')}'\nusage: sudo -h | -K | -k | -V\n`);
      return 1;
    } else break;
  }
  const cmdArgs = args.slice(i);
  if (flags.has('V')) {
    ctx.out('Sudo version 1.9.5p2\nSudoers policy plugin version 1.9.5p2\nSudoers file grammar version 48\nSudoers I/O plugin version 1.9.5p2\nSudoers audit plugin version 1.9.5p2\n');
    return 0;
  }
  if (flags.has('k') || flags.has('K')) {
    state.os.sudoCache = null;
    return 0;
  }
  if (!state.users[asUser]) {
    ctx.err(`sudo: unknown user ${asUser}\nsudo: error initializing audit plugin sudoers_audit\n`);
    return 1;
  }
  const inWheel = state.users[me].groups.includes('wheel') || me === 'root';
  const now = vfs.now();
  const cached = state.os.sudoCache && state.os.sudoCache.user === me && state.os.sudoCache.until > now;
  const pid = pidOf(ctx);
  const cmdText = cmdArgs.length ? `${binPath(cmdArgs[0])}${cmdArgs.length > 1 ? ' ' + cmdArgs.slice(1).join(' ') : ''}` : '';
  if (me !== 'root' && !cached) {
    if (!state.os.sudoLecture[me]) {
      ctx.err(LECTURE.slice(1));
      state.os.sudoLecture[me] = true;
    }
    let ok = false;
    for (let t = 0; t < 3; t++) {
      const pw = await ctx.ask(`[sudo] password for ${me}: `);
      if (state.os.passwords[me] !== undefined && pw === state.os.passwords[me]) {
        ok = true;
        break;
      }
      if (t < 2) ctx.err('Sorry, try again.\n');
    }
    if (!ok) {
      ctx.err('sudo: 3 incorrect password attempts\n');
      logAuto(state, vfs, 'sudo', pid, `pam_unix(sudo:auth): authentication failure; logname=${me} uid=${state.users[me].uid} euid=0 tty=/dev/${tty(ctx)} ruser=${me} rhost=  user=${me}`);
      return 1;
    }
    if (!inWheel) {
      ctx.err(`${me} is not in the sudoers file.  This incident will be reported.\n`);
      logAuto(state, vfs, 'sudo', pid, `${pad(me, 0)} : user NOT in sudoers ; TTY=${tty(ctx)} ; PWD=${state.cwd} ; USER=${asUser} ; COMMAND=${cmdText}`);
      return 1;
    }
  }
  if (me !== 'root') state.os.sudoCache = { user: me, until: new Date(now.getTime() + 5 * 60000) };
  if (flags.has('v')) return 0;
  if (flags.has('l')) {
    ctx.out(`Matching Defaults entries for ${me} on ${state.hostname}:\n    !visiblepw, always_set_home, match_group_by_gid, always_query_group_plugin, env_reset, env_keep="COLORS DISPLAY HOSTNAME HISTSIZE KDEDIR LS_COLORS", env_keep+="MAIL PS1 PS2 QTDIR USERNAME LANG LC_ADDRESS LC_CTYPE", env_keep+="LC_COLLATE LC_IDENTIFICATION LC_MEASUREMENT LC_MESSAGES", env_keep+="LC_MONETARY LC_NAME LC_NUMERIC LC_PAPER LC_TELEPHONE", env_keep+="LC_TIME LC_ALL LANGUAGE LINGUAS _XKB_CHARSET XAUTHORITY", secure_path=/sbin\\:/bin\\:/usr/sbin\\:/usr/bin\n\nUser ${me} may run the following commands on ${state.hostname}:\n    (ALL) ALL\n`);
    return 0;
  }
  if (!cmdArgs.length && !login && !shellMode) {
    ctx.err('usage: sudo -h | -K | -k | -V\nusage: sudo -v [-ABkNnS] [-g group] [-h host] [-p prompt] [-u user]\nusage: sudo -l [-ABkNnS] [-g group] [-h host] [-p prompt] [-U user [-u user] [command]]\n');
    return 1;
  }
  if (login || shellMode || ['su', 'bash', 'sh'].includes(cmdArgs[0]) && (cmdArgs.length === 1 || (cmdArgs.length === 2 && cmdArgs[1] === '-'))) {
    logAuto(state, vfs, 'sudo', pid, `${me} : TTY=${tty(ctx)} ; PWD=${state.cwd} ; USER=${asUser} ; COMMAND=${login ? '/bin/bash' : cmdText || '/bin/bash'}`);
    const isLogin = login || cmdArgs[1] === '-';
    enterUser(ctx, asUser, isLogin);
    return 0;
  }
  logAuto(state, vfs, 'sudo', pid, `${me} : TTY=${tty(ctx)} ; PWD=${state.cwd} ; USER=${asUser} ; COMMAND=${cmdText}`);
  logAuto(state, vfs, 'sudo', pid, `pam_unix(sudo:session): session opened for user ${asUser}(uid=${state.users[asUser].uid}) by ${me}(uid=${state.users[me].uid})`);
  const fn = Object.hasOwn(ctx.shell.commands, cmdArgs[0]) ? ctx.shell.commands[cmdArgs[0]] : null;
  if (!fn) {
    ctx.err(`sudo: ${cmdArgs[0]}: command not found\n`);
    return 1;
  }
  state.user = asUser;
  try {
    return (await fn(ctx, cmdArgs.slice(1))) ?? 0;
  } finally {
    state.user = me;
  }
}

// ---------- who, w, last, lastlog ----------
export function who(ctx, args) {
  const { state } = ctx;
  if (args.includes('-b')) {
    ctx.out(`         system boot  ${strftime(state.os.boot, state, '%Y-%m-%d %H:%M')}\n`);
    return 0;
  }
  for (const s of state.os.sessions) ctx.out(`${pad(s.user, 8)} ${pad(s.tty, 12)} ${strftime(s.login, state, '%Y-%m-%d %H:%M')} (${s.from})\n`);
  return 0;
}

export function w(ctx, args) {
  const { state, vfs } = ctx;
  const now = vfs.now();
  const up = Math.floor((now - state.os.boot) / 60000);
  const d = Math.floor(up / 1440);
  const h = Math.floor((up % 1440) / 60);
  const m = up % 60;
  const upText = `${d ? `${d} day${d > 1 ? 's' : ''}, ` : ''}${h ? `${h}:${z2(m)}` : `${m} min`}`;
  const noHeader = args.includes('-h');
  const n = state.os.sessions.length;
  if (!noHeader) ctx.out(` ${strftime(now, state, '%H:%M:%S')} up ${upText},  ${n} user${n > 1 ? 's' : ''},  load average: 0.00, 0.01, 0.05\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n`);
  for (const s of state.os.sessions) ctx.out(`${pad(s.user, 8)} ${pad(s.tty, 8)} ${pad(s.from, 16)} ${strftime(s.login, state, '%H:%M')}    0.00s  0.03s  0.00s w\n`);
  return 0;
}

export function last(ctx, args) {
  const { state, vfs } = ctx;
  const nIdx = args.indexOf('-n');
  const limit = nIdx >= 0 ? Number(args[nIdx + 1]) : args.find((a) => /^-\d+$/.test(a)) ? Number(args.find((a) => /^-\d+$/.test(a)).slice(1)) : Infinity;
  const rows = [];
  for (const s of state.os.sessions) rows.push(`${pad(s.user, 8)} ${pad(s.tty, 12)} ${pad(s.from, 16)} ${strftime(s.login, state, '%a %b %e %H:%M')}   still logged in`);
  const b = state.os.boot;
  rows.push(`${pad('root', 8)} ${pad('pts/0', 12)} ${pad('192.168.10.5', 16)} ${strftime(new Date(b.getTime() + 480000), state, '%a %b %e %H:%M')} - ${strftime(new Date(b.getTime() + 3000000), state, '%H:%M')}  (00:42)`);
  rows.push(`${pad('reboot', 8)} ${pad('system boot', 12)} ${pad('5.14.0-611.el9.x', 16)} ${strftime(b, state, '%a %b %e %H:%M')}   still running`);
  const shown = rows.slice(0, limit);
  ctx.out(shown.join('\n') + `\n\nwtmp begins ${strftime(new Date(b.getTime() - 86400000 * 2), state, '%a %b %e %H:%M:%S %Y')}\n`);
  return 0;
}

export function lastlog(ctx) {
  const { state } = ctx;
  const rows = [['Username', 'Port', 'From', 'Latest']];
  const s = state.os.sessions[0];
  for (const r of passwdRows(ctx.vfs)) {
    if (r[0] === 'root') rows.push([r[0], s.tty, s.from, strftime(s.login, state, '%a %b %e %H:%M:%S %z %Y')]);
    else rows.push([r[0], '', '', '**Never logged in**']);
  }
  for (const [n] of Object.entries(state.users)) if (!passwdRows(ctx.vfs).some((r) => r[0] === n)) rows.push([n, '', '', '**Never logged in**']);
  const out = rows.map(([a, b, c, d]) => `${pad(a, 16)} ${pad(b, 8)} ${pad(c, 16)} ${d}`.trimEnd());
  ctx.out(out.join('\n') + '\n');
  return 0;
}
