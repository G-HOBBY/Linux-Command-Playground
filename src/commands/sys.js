import { dateParts } from './util.js';

export function pwd(ctx) {
  ctx.out(ctx.state.cwd + '\n');
  return 0;
}

export function cd(ctx, args) {
  const { vfs, state } = ctx;
  if (args.length > 1) {
    ctx.err(`${ctx.shell.sh}: cd: too many arguments\n`);
    return 1;
  }
  let target = args[0] ?? state.env.HOME;
  if (target === '-') {
    target = state.oldpwd;
    if (!target) {
      ctx.err(`${ctx.shell.sh}: cd: OLDPWD not set\n`);
      return 1;
    }
    ctx.out(target + '\n');
  }
  const r = vfs.lookup(target, state.cwd);
  if (!r) {
    ctx.err(`${ctx.shell.sh}: cd: ${args[0]}: No such file or directory\n`);
    return 1;
  }
  if (r.node.type !== 'd') {
    ctx.err(`${ctx.shell.sh}: cd: ${args[0]}: Not a directory\n`);
    return 1;
  }
  state.oldpwd = state.cwd;
  state.cwd = r.path;
  return 0;
}

export function whoami(ctx) {
  ctx.out(ctx.state.user + '\n');
  return 0;
}

export function hostname(ctx) {
  ctx.out(ctx.state.hostname + '\n');
  return 0;
}

export function uname(ctx, args) {
  const u = ctx.profile.uname;
  const parts = { s: u.sysname, n: ctx.state.hostname, r: u.release, v: u.version, m: u.machine };
  const flags = new Set();
  for (const a of args) {
    if (a === '--all') flags.add('a');
    else if (/^-[snrvmpioa]+$/.test(a)) for (const c of a.slice(1)) flags.add(c);
    else {
      ctx.err(`uname: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'uname --help' for more information.\n`);
      return 1;
    }
  }
  if (!flags.size) flags.add('s');
  const out = [];
  if (flags.has('a')) out.push(parts.s, parts.n, parts.r, parts.v, parts.m, parts.m, parts.m, 'GNU/Linux');
  else {
    for (const k of 'snrvm') if (flags.has(k)) out.push(parts[k]);
    for (const k of 'pi') if (flags.has(k)) out.push(parts.m);
    if (flags.has('o')) out.push('GNU/Linux');
  }
  ctx.out(out.join(' ') + '\n');
  return 0;
}

export function id(ctx, args) {
  const name = args[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`id: ‘${name}’: no such user\n`);
    return 1;
  }
  const groups = u.groups.map((g) => `${ctx.state.gids[g]}(${g})`).join(',');
  const selinux = args.length ? '' : ` context=${ctx.profile.selinuxContext}`;
  ctx.out(`uid=${u.uid}(${name}) gid=${u.gid}(${u.groups[0]}) groups=${groups}${selinux}\n`);
  return 0;
}

export function clear(ctx) {
  if (!ctx.shell.cap) ctx.term.clear();
  return 0;
}

export function date(ctx) {
  const d = dateParts(ctx.vfs.now(), ctx.state.tz);
  const h = Number(d.hh);
  const h12 = String(h % 12 || 12).padStart(2, '0');
  const day = String(d.day).padStart(2, ' ');
  ctx.out(`${d.wd} ${d.mon} ${day} ${h12}:${d.mm}:${d.ss} ${h < 12 ? 'AM' : 'PM'} ${ctx.profile.tzAbbr} ${d.year}\n`);
  return 0;
}

export function history(ctx) {
  ctx.out(ctx.state.history.map((l, i) => `${String(i + 1).padStart(5)}  ${l}\n`).join(''));
  return 0;
}
