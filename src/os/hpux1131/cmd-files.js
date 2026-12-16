import { FsError } from '../../vfs.js';
import { lsDate, modeString, columns } from '../../commands/util.js';
import { coreCommands, getopts, badOpt, wrap, pad, lpad } from './lib.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function sizeOf(ctx, node) {
  if (node.type === 'd') {
    const n = Object.keys(node.children).length;
    return n <= 4 ? 96 : 1024 * Math.ceil(n / 32);
  }
  return ctx.vfs.size(node);
}

function modeOf(node) {
  if (node.dev) return node.dev.kind + modeString({ ...node, type: 'f' }, false).slice(1);
  const m = modeString(node, false);
  return m + (node.acl ? '+' : '');
}

function suffix(node, flagF) {
  if (!flagF) return '';
  if (node.type === 'd') return '/';
  if (node.type === 'l') return '@';
  if (node.mode & 0o111 && !node.dev) return '*';
  return '';
}

function lsRows(ctx, entries, f) {
  const now = ctx.vfs.now();
  return entries.map(({ name, node }) => {
    const sz = node.dev ? `${node.dev.major} ${node.dev.minor}` : String(sizeOf(ctx, node));
    const label = name + suffix(node, f.has('F')) + (node.type === 'l' ? ` -> ${node.target}` : '');
    return { mode: modeOf(node), nl: String(node.type === 'd' ? ctx.vfs.nlink(node) : 1), o: node.owner, g: node.group, sz, date: lsDate(node.mtime, now, ctx.state.tz), label };
  });
}

function lsRender(ctx, entries, f) {
  if (f.has('l')) {
    const rows = lsRows(ctx, entries, f);
    const sw = Math.max(...rows.map((r) => r.sz.length), 0);
    return rows.map((r) => `${r.mode} ${lpad(r.nl, 3)} ${pad(r.o, 9)} ${pad(r.g, 8)} ${lpad(r.sz, Math.max(sw, 7))} ${r.date} ${r.label}\n`).join('');
  }
  const names = entries.map((e) => e.name + suffix(e.node, f.has('F')));
  if (!ctx.isTty || f.has('1')) return names.map((n) => n + '\n').join('');
  return columns(names.map((n) => ({ text: n, len: n.length })), ctx.cols);
}

function lsList(ctx, node, abs, f) {
  const list = Object.entries(node.children).map(([name, n]) => ({ name, node: n }));
  const hidden = f.has('a') ? list.concat([{ name: '.', node }, { name: '..', node: ctx.vfs.stat(abs + '/..', '/') ?? node }]) : list;
  const shown = f.has('a') || f.has('A') ? hidden : list.filter((e) => !e.name.startsWith('.'));
  shown.sort((a, b) => cmp(a.name, b.name));
  if (f.has('t')) shown.sort((a, b) => b.node.mtime - a.node.mtime);
  if (f.has('r')) shown.reverse();
  return shown;
}

export function ls(ctx, args) {
  const usage = 'ls [-1ARadlrtF] [files]';
  const p = getopts(args, 'laAdR1trF');
  if (p.bad) return badOpt(ctx, 'ls', usage, p.bad, 2);
  const f = p.flags;
  const paths = p.rest.length ? p.rest : ['.'];
  let status = 0;
  const files = [];
  const dirs = [];
  for (const path of paths) {
    const r = ctx.vfs.lookup(path, ctx.state.cwd, !f.has('l') || path.endsWith('/'));
    if (!r) {
      ctx.err(`${path} not found\n`);
      status = 2;
    } else if (r.node.type === 'd' && !f.has('d')) dirs.push({ path, r });
    else files.push({ name: path, node: r.node });
  }
  files.sort((a, b) => cmp(a.name, b.name));
  let first = true;
  if (files.length) {
    ctx.out(lsRender(ctx, files, f));
    first = false;
  }
  dirs.sort((a, b) => cmp(a.path, b.path));
  const walk = (shown, abs, node) => {
    const entries = lsList(ctx, node, abs, f);
    if (!first) ctx.out('\n');
    if (paths.length > 1 || f.has('R')) ctx.out(`${shown}:\n`);
    if (f.has('l')) ctx.out(`total ${entries.reduce((a, e) => a + Math.ceil(sizeOf(ctx, e.node) / 1024) * 2, 0)}\n`);
    ctx.out(lsRender(ctx, entries, f));
    first = false;
    if (f.has('R')) {
      for (const e of entries) {
        if (e.node.type === 'd' && e.name !== '.' && e.name !== '..') walk(`${shown.replace(/\/$/, '')}/${e.name}`, `${abs.replace(/\/$/, '')}/${e.name}`, e.node);
      }
    }
  };
  for (const d of dirs) walk(d.path, d.r.path, d.r.node);
  return status;
}

export const cat = wrap('cat', { opts: 'usvte', usage: 'cat [-estuv] [file ...]', strip: 'usvte', status: 1, tr: [[/^cat: (.*): No such file or directory$/gm, 'cat: cannot open $1'], [/^cat: (.*): Is a directory$/gm, 'cat: cannot open $1: Is a directory']] }, (ctx, a) => coreCommands.cat(ctx, a));

export const cp = wrap('cp', { opts: 'prRif', usage: 'cp [-fiprR] source target', strip: 'p', tr: [[/^cp: cannot stat '(.*)': No such file or directory$/gm, 'cp: cannot access $1'], [/^cp: -r not specified; omitting directory '(.*)'$/gm, 'cp: $1: is a directory'], [/cp: cannot create (?:regular file|directory) '(.*)': (.*)/g, 'cp: cannot create $1: $2']], ask: [[/cp: overwrite '(.*)'\? $/, 'cp: overwrite $1 (y/n)? ']] }, (ctx, a) => coreCommands.cp(ctx, a));

export const mv = wrap('mv', { opts: 'fi', usage: 'mv [-fi] source target', tr: [[/^mv: cannot stat '(.*)': No such file or directory$/gm, 'mv: cannot access $1']], ask: [[/mv: overwrite '(.*)'\? $/, 'mv: overwrite $1 (y/n)? ']] }, (ctx, a) => coreCommands.mv(ctx, a));

export const rm = wrap('rm', {
  opts: 'frRi',
  usage: 'rm [-fiRr] file ...',
  tr: [
    [/^rm: cannot remove '(.*)': No such file or directory$/gm, 'rm: $1 non-existent'],
    [/^rm: cannot remove '(.*)': Is a directory$/gm, 'rm: $1 is a directory'],
    [/^rm: missing operand$/gm, 'usage: rm [-fiRr] file ...'],
  ],
  ask: [
    [/rm: remove (?:regular (?:empty )?file|symbolic link) '(.*)'\? $/, 'rm: remove $1: (y/n)? '],
    [/rm: (?:descend into directory|remove directory) '(.*)'\? $/, 'directory $1: ? (y/n)? '],
  ],
}, (ctx, a) => coreCommands.rm(ctx, a));

export const mkdir = (ctx, args) => {
  const p = getopts(args, 'p', 'm');
  if (p.bad) return badOpt(ctx, 'mkdir', 'mkdir [-m mode] [-p] dirname ...', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: mkdir [-m mode] [-p] dirname ...\n');
    return 2;
  }
  const ctx2 = { ...ctx, err: (s) => ctx.err(s.replace(/mkdir: cannot create directory ‘(.*)’: (.*)/g, 'mkdir: cannot create $1: $2')) };
  const st = coreCommands.mkdir(ctx2, [...(p.flags.has('p') ? ['-p'] : []), ...p.rest]);
  if (p.vals.m) coreCommands.chmod(ctx, [p.vals.m, ...p.rest]);
  return st;
};

export function rmdir(ctx, args) {
  const p = getopts(args, 'ps');
  if (p.bad) return badOpt(ctx, 'rmdir', 'rmdir [-ps] dirname ...', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: rmdir [-ps] dirname ...\n');
    return 2;
  }
  let status = 0;
  for (const d of p.rest) {
    const r = ctx.vfs.lookup(d, ctx.state.cwd, false);
    if (!r) ctx.err(`rmdir: ${d}: No such file or directory\n`);
    else if (r.node.type !== 'd') ctx.err(`rmdir: ${d}: Not a directory\n`);
    else if (Object.keys(r.node.children).length) ctx.err(`rmdir: ${d}: Directory not empty\n`);
    else {
      ctx.vfs.remove(r.path, '/');
      continue;
    }
    status = 2;
  }
  return status;
}

export function touch(ctx, args) {
  const p = getopts(args, 'acm', 't');
  if (p.bad) return badOpt(ctx, 'touch', 'touch [-a] [-c] [-m] [-t time] file ...', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: touch [-a] [-c] [-m] [-t time] file ...\n');
    return 2;
  }
  const files = p.flags.has('c') ? p.rest.filter((f) => ctx.vfs.stat(f, ctx.state.cwd)) : p.rest;
  if (!files.length) return 0;
  const ctx2 = { ...ctx, err: (s) => ctx.err(s.replace(/touch: cannot touch '(.*)': (.*)/g, 'touch: $1 cannot create')) };
  return coreCommands.touch(ctx2, files);
}

export function ln(ctx, args) {
  const p = getopts(args, 'sf');
  if (p.bad) return badOpt(ctx, 'ln', 'ln [-f] [-s] source_file [target]', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: ln [-f] [-s] source_file [target]\n');
    return 2;
  }
  const [src, dst0] = p.rest;
  const { vfs, state } = ctx;
  let dst = dst0 ?? src.slice(src.lastIndexOf('/') + 1);
  if (vfs.stat(dst, state.cwd)?.type === 'd') dst = `${dst.replace(/\/$/, '')}/${src.slice(src.lastIndexOf('/') + 1)}`;
  if (vfs.stat(dst, state.cwd, false)) {
    if (!p.flags.has('f')) {
      ctx.err(`ln: ${dst} exists\n`);
      return 2;
    }
    vfs.remove(dst, state.cwd);
  }
  try {
    if (p.flags.has('s')) {
      vfs.symlink(vfs.abs(dst, state.cwd), src);
      vfs.stat(dst, state.cwd, false).mode = 0o755;
    }
    else {
      const node = vfs.stat(src, state.cwd);
      if (!node) {
        ctx.err(`ln: cannot access ${src}\n`);
        return 2;
      }
      if (node.type === 'd') {
        ctx.err(`ln: ${src} is a directory\n`);
        return 2;
      }
      vfs.put(dst, state.cwd, node);
    }
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    ctx.err(`ln: cannot create ${dst}: ${e.message}\n`);
    return 2;
  }
  return 0;
}

export const chmod = wrap('chmod', { opts: 'Rf', usage: 'chmod [-R] mode file ...', strip: 'f', tr: [[/^chmod: cannot access '(.*)': No such file or directory$/gm, "chmod: can't access $1"], [/^chmod: invalid mode: ‘.*’$/gm, 'chmod: invalid mode'], [/^chmod: changing permissions of '(.*)': Operation not permitted$/gm, 'chmod: $1: Not owner']] }, (ctx, a) => coreCommands.chmod(ctx, a));

export const chown = wrap('chown', { opts: 'Rh', usage: 'chown [-R] [-h] owner[:group] file ...', strip: 'h', tr: [[/^chown: cannot access '(.*)': No such file or directory$/gm, "chown: can't access $1"], [/^chown: invalid user: ‘(.*)’$/gm, 'chown: unknown user id $1'], [/^chown: invalid group: ‘(.*)’$/gm, 'chown: unknown group id $1'], [/^chown: changing ownership of '(.*)': Operation not permitted$/gm, 'chown: $1: Not owner']] }, (ctx, a) => coreCommands.chown(ctx, a));

export const chgrp = wrap('chgrp', { opts: 'Rh', usage: 'chgrp [-R] [-h] group file ...', strip: 'h', tr: [[/^chown: /gm, 'chgrp: '], [/^chgrp: invalid group: ‘:?(.*)’$/gm, 'chgrp: unknown group id $1']] }, (ctx, a) => {
  const rec = a[0] === '-R';
  const rest = rec ? a.slice(1) : a;
  if (rest.length < 2) {
    ctx.err('usage: chgrp [-R] [-h] group file ...\n');
    return 2;
  }
  return coreCommands.chown(ctx, [...(rec ? ['-R'] : []), ':' + rest[0], ...rest.slice(1)]);
});

export const find = (ctx, args) => {
  const badArg = args.find((a) => ['-maxdepth', '-mindepth', '-iname', '-delete'].includes(a));
  if (badArg) {
    ctx.err(`find: bad option ${badArg}
usage: find path-list [predicate-list]
`);
    return 2;
  }
  const ctx2 = { ...ctx, err: (s) => ctx.err(s.replace(/find: unknown predicate `(.*)'/g, 'find: bad option $1').replace(/find: ‘(.*)’: No such file or directory/g, 'find: cannot stat $1')) };
  return coreCommands.find(ctx2, args.filter((a) => a !== '-print'));
};

export function file(ctx, args) {
  if (!args.length) {
    ctx.err('usage: file [-cdhiLm] [-f ffile] [-M mfile] file ...\n');
    return 2;
  }
  for (const f of args) {
    const n = ctx.vfs.stat(f, ctx.state.cwd, false);
    let kind;
    if (!n) kind = 'cannot open';
    else if (n.dev) kind = n.dev.kind === 'b' ? 'block special' : 'character special';
    else if (n.type === 'd') kind = 'directory';
    else if (n.type === 'l') kind = `symbolic link to ${n.target}`;
    else if (!n.content) kind = 'empty';
    else if (n.content.startsWith('binary ')) kind = 'ELF-64 executable object file - IA64';
    else if (n.content.startsWith('#!')) kind = 'commands text';
    else kind = 'ascii text';
    ctx.out(`${f}:\t${kind}\n`);
  }
  return 0;
}

function blocks512(ctx, node) {
  if (node.type === 'd') return 2;
  return Math.ceil(ctx.vfs.size(node) / 1024) * 2;
}

export function du(ctx, args) {
  const p = getopts(args, 'askrx');
  if (p.bad) return badOpt(ctx, 'du', 'du [-a] [-r] [-s] [-k] [-x] [file ...]', p.bad, 2);
  const unit = p.flags.has('k') ? 2 : 1;
  const show = (n) => Math.ceil(n / unit);
  let status = 0;
  for (const path of p.rest.length ? p.rest : ['.']) {
    const r = ctx.vfs.lookup(path, ctx.state.cwd);
    if (!r) {
      ctx.err(`du: ${path}: No such file or directory\n`);
      status = 1;
      continue;
    }
    const walk = (shown, node) => {
      let total = blocks512(ctx, node);
      if (node.type === 'd') {
        for (const k of Object.keys(node.children).sort()) {
          const c = node.children[k];
          const sub = walk(`${shown.replace(/\/$/, '')}/${k}`, c);
          total += sub;
        }
      }
      if (node.type === 'd' ? !p.flags.has('s') || shown === path : p.flags.has('a') && !p.flags.has('s')) ctx.out(`${show(total)}\t${shown}\n`);
      return total;
    };
    walk(path, r.node);
  }
  return status;
}

function bdfRows(ctx) {
  const { os } = ctx.state;
  const rows = [];
  for (const m of os.mounts) {
    const lvInfo = Object.entries(os.vgs).flatMap(([vn, vg]) => vg.lvs.map((lv) => ({ vn, lv }))).find((x) => `/dev/${x.vn}/${x.lv.name}` === m.dev);
    if (!lvInfo || !lvInfo.lv.fs) continue;
    const kb = lvInfo.lv.fsMB * 1024;
    const used = lvInfo.lv.used;
    const avail = kb - used;
    rows.push({ dev: m.dev, kb, used, avail, pct: Math.ceil((used / (used + avail)) * 100), mp: m.mp, fs: lvInfo.lv.fs });
  }
  return rows;
}

export function bdf(ctx, args) {
  const p = getopts(args, 'ilqP', 't');
  if (p.bad) return badOpt(ctx, 'bdf', 'bdf [-b] [-i] [-l] [-t type] [-P] [filesystem|file] ...', p.bad, 2);
  const wantFs = p.vals.t;
  let rows = bdfRows(ctx).filter((r) => !wantFs || r.fs === wantFs);
  const st = ctx.state;
  const targets = p.rest;
  if (targets.length) {
    const sel = [];
    for (const t of targets) {
      const exists = ctx.vfs.stat(t, st.cwd);
      const abs = exists ? ctx.vfs.abs(t, st.cwd) : null;
      const hit = rows.find((r) => r.dev === t || r.mp === abs) ?? (abs === null ? undefined : [...rows].filter((r) => abs === r.mp || abs.startsWith(r.mp === '/' ? '/' : r.mp + '/')).sort((a, b) => b.mp.length - a.mp.length)[0]);
      if (!hit) {
        ctx.err(`bdf: ${t}: No such file or directory\n`);
        return 1;
      }
      sel.push(hit);
    }
    rows = sel;
  }
  const inode = p.flags.has('i');
  ctx.out(inode ? 'Filesystem          kbytes    used   avail %used  iused  ifree %iuse Mounted on\n' : 'Filesystem          kbytes    used   avail %used Mounted on\n');
  for (const r of rows) {
    const base = `${pad(r.dev, 18)} ${lpad(r.kb, 8)} ${lpad(r.used, 7)} ${lpad(r.avail, 7)} ${lpad(r.pct + '%', 4)}`;
    if (inode) {
      const iused = Math.ceil(r.used / 16);
      ctx.out(`${base} ${lpad(iused, 6)} ${lpad(Math.floor(r.kb / 4), 6)} ${lpad(Math.ceil((iused / (iused + r.kb / 4)) * 100) + '%', 4)}   ${r.mp}\n`);
    } else ctx.out(`${base}   ${r.mp}\n`);
  }
  return 0;
}

export function df(ctx, args) {
  const p = getopts(args, 'kPlgbeinV', 'F');
  if (p.bad) return badOpt(ctx, 'df', 'df [-F FStype] [-befgiklnPtV] [filesystem|file] ...', p.bad, 2);
  let rows = bdfRows(ctx);
  if (p.rest.length) {
    const sel = [];
    for (const t of p.rest) {
      const abs = ctx.vfs.stat(t, ctx.state.cwd) ? ctx.vfs.abs(t, ctx.state.cwd) : null;
      const hit = rows.find((r) => r.dev === t || r.mp === abs) ?? (abs === null ? undefined : [...rows].filter((r) => abs.startsWith(r.mp === '/' ? '/' : r.mp + '/')).sort((a, b) => b.mp.length - a.mp.length)[0]);
      if (!hit) {
        ctx.err(`df: ${t}: No such file or directory\n`);
        return 1;
      }
      sel.push(hit);
    }
    rows = sel;
  }
  if (p.flags.has('k')) {
    ctx.out('Filesystem          kbytes    used   avail %used Mounted on\n');
    for (const r of rows) ctx.out(`${pad(r.dev, 18)} ${lpad(r.kb, 8)} ${lpad(r.used, 7)} ${lpad(r.avail, 7)} ${lpad(r.pct + '%', 4)}   ${r.mp}\n`);
    return 0;
  }
  for (const r of rows) ctx.out(`${pad(r.mp, 22)}(${pad(r.dev, 22)}):${lpad(r.avail * 2, 10)} blocks ${lpad(Math.floor(r.kb / 4), 9)} i-nodes\n`);
  return 0;
}

export function basename(ctx, args) {
  if (!args.length) {
    ctx.err('usage: basename string [suffix]\n');
    return 1;
  }
  let b = args[0].replace(/\/+$/, '');
  b = b === '' ? (args[0].startsWith('/') ? '/' : '') : b.slice(b.lastIndexOf('/') + 1);
  if (args[1] && b.endsWith(args[1]) && b !== args[1]) b = b.slice(0, -args[1].length);
  ctx.out(b + '\n');
  return 0;
}

export function dirname(ctx, args) {
  if (args.length !== 1) {
    ctx.err('usage: dirname string\n');
    return 1;
  }
  const s = args[0].replace(/\/+$/, '');
  const i = s.lastIndexOf('/');
  ctx.out((i < 0 ? '.' : i === 0 ? '/' : s.slice(0, i)) + '\n');
  return 0;
}

const permStr = (b) => (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-');

export function getacl(ctx, args) {
  const p = getopts(args, 'dv');
  if (p.bad) return badOpt(ctx, 'getacl', 'getacl [-d] [-n] file ...', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: getacl [-d] [-n] file ...\n');
    return 2;
  }
  let status = 0;
  for (const f of p.rest) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n) {
      ctx.err(`getacl: ${f}: No such file or directory\n`);
      status = 1;
      continue;
    }
    const m = n.mode;
    const extra = n.acl ?? [];
    ctx.out(`# file: ${f}\n# owner: ${n.owner}\n# group: ${n.group}\nuser::${permStr((m >> 6) & 7)}\n`);
    for (const e of extra.filter((x) => x.kind === 'user')) ctx.out(`user:${e.name}:${e.perm}\n`);
    ctx.out(`group::${permStr((m >> 3) & 7)}\n`);
    for (const e of extra.filter((x) => x.kind === 'group')) ctx.out(`group:${e.name}:${e.perm}\n`);
    ctx.out(`class:${permStr((m >> 3) & 7)}\nother:${permStr(m & 7)}\n`);
  }
  return status;
}

export function setacl(ctx, args) {
  const p = getopts(args, 'f', 'mds');
  if (p.bad) return badOpt(ctx, 'setacl', 'setacl -m acl_entries file ...', p.bad, 2);
  const spec = p.vals.m ?? p.vals.d ?? p.vals.s;
  if (!spec || !p.rest.length) {
    ctx.err('usage: setacl -m acl_entries file ...\n       setacl -d acl_entries file ...\n       setacl -s acl_entries file ...\n');
    return 2;
  }
  const entries = [];
  for (const part of spec.split(',')) {
    const m = /^(user|group):([^:]*):([r-][w-][x-])$/.exec(part);
    if (!m) {
      ctx.err(`setacl: invalid ACL entry: ${part}\n`);
      return 2;
    }
    if (m[1] === 'user' && !ctx.state.users[m[2]]) {
      ctx.err(`setacl: unknown user ${m[2]}\n`);
      return 1;
    }
    if (m[1] === 'group' && !ctx.state.groups.includes(m[2])) {
      ctx.err(`setacl: unknown group ${m[2]}\n`);
      return 1;
    }
    entries.push({ kind: m[1], name: m[2], perm: m[3] });
  }
  let status = 0;
  for (const f of p.rest) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n) {
      ctx.err(`setacl: ${f}: No such file or directory\n`);
      status = 1;
      continue;
    }
    let acl = n.acl ?? [];
    if (p.vals.d !== undefined) acl = acl.filter((a) => !entries.some((e) => e.kind === a.kind && e.name === a.name));
    else if (p.vals.s !== undefined) acl = entries;
    else {
      acl = acl.filter((a) => !entries.some((e) => e.kind === a.kind && e.name === a.name));
      acl.push(...entries);
    }
    if (acl.length) n.acl = acl;
    else delete n.acl;
  }
  return status;
}

export function umask(ctx, args) {
  const os = ctx.state.os;
  if (!args.length) {
    ctx.out(os.umask + '\n');
    return 0;
  }
  if (!/^[0-7]{3,4}$/.test(args[0])) {
    ctx.err(`sh: umask: ${args[0]}: bad number\n`);
    return 1;
  }
  os.umask = args[0].padStart(4, '0');
  return 0;
}

export function cd(ctx, args) {
  const { vfs, state } = ctx;
  if (args.length > 1) {
    ctx.err('sh: cd: bad substitution\n');
    return 1;
  }
  let target = args[0] ?? state.env.HOME;
  if (target === '-') {
    if (!state.oldpwd) {
      ctx.err('sh: cd: no previous directory\n');
      return 1;
    }
    target = state.oldpwd;
    ctx.out(target + '\n');
  }
  const r = vfs.lookup(target, state.cwd);
  if (!r || r.node.type !== 'd') {
    ctx.err(`sh: ${target}: bad directory\n`);
    return 1;
  }
  state.oldpwd = state.cwd;
  state.cwd = r.path;
  return 0;
}

export const pwd = wrap('pwd', { opts: 'LP', usage: 'pwd [-L|-P]', strip: 'LP' }, (ctx, a) => coreCommands.pwd(ctx, a));
