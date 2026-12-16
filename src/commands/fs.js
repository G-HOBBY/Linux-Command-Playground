import { FsError } from '../vfs.js';
import { parseArgs, lsDate, modeString, columns, byName } from './util.js';

const C = { dir: '\x1b[01;34m', link: '\x1b[01;36m', exe: '\x1b[01;32m', end: '\x1b[0m' };

function paint(name, node, color) {
  if (!color) return name;
  if (node.type === 'd') return C.dir + name + C.end;
  if (node.type === 'l') return C.link + name + C.end;
  if (node.mode & 0o111) return C.exe + name + C.end;
  return name;
}

function human(n) {
  if (n < 1024) return String(n);
  let v = n / 1024;
  for (const u of ['K', 'M', 'G', 'T']) {
    if (v < 1024 || u === 'T') return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u;
    v /= 1024;
  }
}

function lsEntries(ctx, node, abs, flags) {
  const list = Object.entries(node.children).map(([name, n]) => ({ name, node: n }));
  if (flags.has('a')) {
    list.push({ name: '.', node }, { name: '..', node: ctx.vfs.stat(abs + '/..', '/') ?? node });
  }
  const shown = flags.has('a') || flags.has('A') ? list : list.filter((e) => !e.name.startsWith('.'));
  shown.sort((a, b) => byName(a.name, b.name));
  if (flags.has('t')) shown.sort((a, b) => b.node.mtime - a.node.mtime);
  if (flags.has('r')) shown.reverse();
  return shown;
}

function render(ctx, entries, flags, color) {
  const { vfs, profile, state } = ctx;
  if (flags.has('l')) {
    const now = vfs.now();
    const rows = entries.map(({ name, node }) => {
      const sz = vfs.size(node);
      return [
        modeString(node, profile.lsSelinuxDot),
        String(vfs.nlink(node)),
        node.owner,
        node.group,
        flags.has('h') ? human(sz) : String(sz),
        lsDate(node.mtime, now, state.tz),
        paint(name, node, color) + (node.type === 'l' ? ` -> ${node.target}` : ''),
      ];
    });
    const w = [1, 2, 3, 4].map((c) => Math.max(...rows.map((r) => r[c].length), 0));
    return rows
      .map((r) => `${r[0]} ${r[1].padStart(w[0])} ${r[2].padEnd(w[1])} ${r[3].padEnd(w[2])} ${r[4].padStart(w[3])} ${r[5]} ${r[6]}\n`)
      .join('');
  }
  if (!ctx.isTty || flags.has('1')) return entries.map((e) => paint(e.name, e.node, color) + '\n').join('');
  return columns(
    entries.map((e) => ({ text: paint(e.name, e.node, color), len: e.name.length })),
    ctx.cols,
  );
}

function blocks(ctx, entries) {
  return entries.reduce((a, e) => a + Math.ceil(ctx.vfs.size(e.node) / 4096) * 4, 0);
}

export function ls(ctx, args) {
  let color = false;
  const clean = args.filter((a) => {
    const m = a.match(/^--color(?:=(.*))?$/);
    if (!m) return true;
    color = m[1] === 'always' || ((m[1] === undefined || m[1] === 'auto') && ctx.isTty);
    return false;
  });
  const p = parseArgs(clean, {
    short: 'lahAd1rt',
    long: { all: 'a', 'almost-all': 'A', 'human-readable': 'h', directory: 'd' },
  });
  if (p.error) {
    ctx.err(`ls: ${p.error}\nTry 'ls --help' for more information.\n`);
    return 2;
  }
  const { flags } = p;
  const paths = p.rest.length ? p.rest : ['.'];
  const files = [];
  const dirs = [];
  let status = 0;
  for (const path of paths) {
    const r = ctx.vfs.lookup(path, ctx.state.cwd, !flags.has('l') || path.endsWith('/'));
    if (!r) {
      ctx.err(`ls: cannot access '${path}': No such file or directory\n`);
      status = 2;
    } else if (r.node.type === 'd' && !flags.has('d')) dirs.push({ path, r });
    else files.push({ name: path, node: r.node });
  }
  files.sort((a, b) => byName(a.name, b.name));
  let first = true;
  if (files.length) {
    ctx.out(render(ctx, files, flags, color));
    first = false;
  }
  dirs.sort((a, b) => byName(a.path, b.path));
  for (const d of dirs) {
    const entries = lsEntries(ctx, d.r.node, d.r.path, flags);
    if (!first) ctx.out('\n');
    if (paths.length > 1) ctx.out(`${d.path}:\n`);
    if (flags.has('l')) ctx.out(`total ${blocks(ctx, entries)}\n`);
    ctx.out(render(ctx, entries, flags, color));
    first = false;
  }
  return status;
}

export function cat(ctx, args) {
  const p = parseArgs(args, { short: 'nA', long: { number: 'n' } });
  if (p.error) {
    ctx.err(`cat: ${p.error}\nTry 'cat --help' for more information.\n`);
    return 1;
  }
  let status = 0;
  let n = 0;
  const emit = (text) => {
    if (!p.flags.has('n')) return ctx.out(text);
    const lines = text.split('\n');
    const tail = lines.pop();
    ctx.out(lines.map((l) => `${String(++n).padStart(6)}\t${l}\n`).join(''));
    if (tail) ctx.out(`${String(++n).padStart(6)}\t${tail}`);
  };
  const files = p.rest.length ? p.rest : ['-'];
  for (const f of files) {
    if (f === '-') {
      emit(ctx.stdin);
      continue;
    }
    try {
      emit(ctx.vfs.readFile(f, ctx.state.cwd));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`cat: ${f}: ${e.message}\n`);
      status = 1;
    }
  }
  return status;
}

export function mkdir(ctx, args) {
  const p = parseArgs(args, { short: 'pv', long: { parents: 'p', verbose: 'v' } });
  if (p.error) {
    ctx.err(`mkdir: ${p.error}\nTry 'mkdir --help' for more information.\n`);
    return 1;
  }
  if (!p.rest.length) {
    ctx.err("mkdir: missing operand\nTry 'mkdir --help' for more information.\n");
    return 1;
  }
  let status = 0;
  const opts = { owner: ctx.state.user, group: ctx.state.user };
  for (const d of p.rest) {
    try {
      if (p.flags.has('p')) ctx.vfs.mkdirp(d, ctx.state.cwd, opts);
      else ctx.vfs.mkdir(d, ctx.state.cwd, opts);
      if (p.flags.has('v')) ctx.out(`mkdir: created directory '${d}'\n`);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`mkdir: cannot create directory ‘${d}’: ${e.message}\n`);
      status = 1;
    }
  }
  return status;
}

export function touch(ctx, args) {
  if (!args.length) {
    ctx.err("touch: missing file operand\nTry 'touch --help' for more information.\n");
    return 1;
  }
  let status = 0;
  for (const f of args) {
    try {
      const n = ctx.vfs.stat(f, ctx.state.cwd);
      if (n) n.mtime = ctx.vfs.now();
      else ctx.vfs.writeFile(f, ctx.state.cwd, '', { owner: ctx.state.user, group: ctx.state.user });
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`touch: cannot touch '${f}': ${e.message}\n`);
      status = 1;
    }
  }
  return status;
}

const yes = (s) => /^y/i.test(s);

function kind(ctx, n) {
  if (n.type === 'd') return 'directory';
  if (n.type === 'l') return 'symbolic link';
  return ctx.vfs.size(n) === 0 ? 'regular empty file' : 'regular file';
}

async function removeNode(ctx, abs, shown, node, o) {
  if (node.type === 'd') {
    if (!o.r) {
      ctx.err(`rm: cannot remove '${shown}': Is a directory\n`);
      return 1;
    }
    if (o.i && !yes(await ctx.ask(`rm: descend into directory '${shown}'? `))) return 0;
    let st = 0;
    for (const name of Object.keys(node.children)) {
      st |= await removeNode(ctx, `${abs}/${name}`, `${shown.replace(/\/+$/, '')}/${name}`, node.children[name], o);
    }
    if (Object.keys(node.children).length) return st;
    if (o.i && !yes(await ctx.ask(`rm: remove directory '${shown}'? `))) return st;
    ctx.vfs.remove(abs, '/');
    return st;
  }
  if (o.i && !yes(await ctx.ask(`rm: remove ${kind(ctx, node)} '${shown}'? `))) return 0;
  ctx.vfs.remove(abs, '/');
  return 0;
}

export async function rm(ctx, args) {
  const p = parseArgs(args, { short: 'rRfiv', long: { recursive: 'r', force: 'f', interactive: 'i' } });
  if (p.error) {
    ctx.err(`rm: ${p.error}\nTry 'rm --help' for more information.\n`);
    return 1;
  }
  if (!p.rest.length) {
    if (p.flags.has('f')) return 0;
    ctx.err("rm: missing operand\nTry 'rm --help' for more information.\n");
    return 1;
  }
  const o = { r: p.flags.has('r') || p.flags.has('R'), i: p.flags.has('i') && !p.flags.has('f') };
  let status = 0;
  for (const f of p.rest) {
    if (/(^|\/)\.\.?\/*$/.test(f)) {
      ctx.err(`rm: refusing to remove '.' or '..' directory: skipping '${f}'\n`);
      status = 1;
      continue;
    }
    const r = ctx.vfs.lookup(f, ctx.state.cwd, false);
    if (!r) {
      if (!p.flags.has('f')) {
        ctx.err(`rm: cannot remove '${f}': No such file or directory\n`);
        status = 1;
      }
      continue;
    }
    if (r.path === '/') {
      ctx.err("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");
      status = 1;
      continue;
    }
    status |= await removeNode(ctx, r.path, f, r.node, o);
  }
  return status;
}

async function copyMove(ctx, args, name) {
  const p = parseArgs(args, { short: 'rRifv', long: { recursive: 'r', interactive: 'i', force: 'f' } });
  if (p.error) {
    ctx.err(`${name}: ${p.error}\nTry '${name} --help' for more information.\n`);
    return 1;
  }
  const { rest } = p;
  if (!rest.length) {
    ctx.err(`${name}: missing file operand\nTry '${name} --help' for more information.\n`);
    return 1;
  }
  if (rest.length === 1) {
    ctx.err(`${name}: missing destination file operand after '${rest[0]}'\nTry '${name} --help' for more information.\n`);
    return 1;
  }
  const { vfs, state } = ctx;
  const dest = rest[rest.length - 1];
  const srcs = rest.slice(0, -1);
  const dnode = vfs.stat(dest, state.cwd);
  const intoDir = dnode?.type === 'd';
  if (srcs.length > 1 && !intoDir) {
    ctx.err(`${name}: target '${dest}' is not a directory\n`);
    return 1;
  }
  const recursive = p.flags.has('r') || p.flags.has('R') || name === 'mv';
  const interactive = p.flags.has('i') && !p.flags.has('f');
  let status = 0;
  for (const s of srcs) {
    const r = vfs.lookup(s, state.cwd, false);
    if (!r) {
      ctx.err(`${name}: cannot stat '${s}': No such file or directory\n`);
      status = 1;
      continue;
    }
    if (r.node.type === 'd' && !recursive) {
      ctx.err(`cp: -r not specified; omitting directory '${s}'\n`);
      status = 1;
      continue;
    }
    const target = intoDir ? `${dest.replace(/\/+$/, '')}/${r.path.slice(r.path.lastIndexOf('/') + 1)}` : dest;
    const abs = vfs.abs(target, state.cwd);
    if (abs === r.path) {
      ctx.err(`${name}: '${s}' and '${target}' are the same file\n`);
      status = 1;
      continue;
    }
    if (r.node.type === 'd' && (abs + '/').startsWith(r.path + '/')) {
      ctx.err(`${name}: cannot ${name === 'mv' ? 'move' : 'copy'} '${s}' to a subdirectory of itself, '${target}'\n`);
      status = 1;
      continue;
    }
    const existing = vfs.stat(target, state.cwd, false);
    if (existing && interactive && !(name === 'cp' && existing.type === 'd' && r.node.type === 'd') && !yes(await ctx.ask(`${name}: overwrite '${target}'? `))) continue;
    try {
      if (existing?.type === 'd' && r.node.type !== 'd') throw Object.assign(new FsError('EISDIR'), { msg: `cannot overwrite directory '${target}' with non-directory` });
      if (name === 'mv' && existing?.type === 'd' && Object.keys(existing.children).length) {
        throw Object.assign(new FsError('ENOTEMPTY'), { msg: `cannot move '${s}' to '${target}': Directory not empty` });
      }
      if (name === 'cp' && existing?.type === 'd' && r.node.type === 'd') {
        const merge = (dst, src) => {
          for (const [k, v] of Object.entries(src.children)) {
            if (dst.children[k]?.type === 'd' && v.type === 'd') merge(dst.children[k], v);
            else dst.children[k] = vfs.clone(v, { owner: state.user });
          }
        };
        merge(existing, r.node);
        continue;
      }
      if (name === 'mv') {
        vfs.put(target, state.cwd, r.node);
        vfs.remove(r.path, '/');
      } else vfs.put(target, state.cwd, vfs.clone(r.node, { owner: state.user }));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`${name}: ${e.msg ? e.msg : `cannot create ${r.node.type === 'd' ? 'directory' : 'regular file'} '${target}': ${e.message}`}\n`);
      status = 1;
    }
  }
  return status;
}

export const cp = (ctx, args) => copyMove(ctx, args, 'cp');
export const mv = (ctx, args) => copyMove(ctx, args, 'mv');

function applyMode(spec, node) {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
  let mode = node.mode;
  for (const clause of spec.split(',')) {
    const m = clause.match(/^([ugoa]*)([+\-=])([rwx]*)$/);
    if (!m) return null;
    const who = m[1] || 'a';
    let bits = 0;
    for (const c of m[3]) bits |= c === 'r' ? 4 : c === 'w' ? 2 : 1;
    for (const [ch, shift] of [['u', 6], ['g', 3], ['o', 0]]) {
      if (!who.includes(ch) && !who.includes('a')) continue;
      const b = bits << shift;
      if (m[2] === '+') mode |= b;
      else if (m[2] === '-') mode &= ~b;
      else mode = (mode & ~(7 << shift)) | b;
    }
  }
  return mode;
}

function walkTree(ctx, path, recursive, fn) {
  const r = ctx.vfs.lookup(path, ctx.state.cwd);
  if (!r) return false;
  fn(r.node);
  if (recursive && r.node.type === 'd') {
    for (const k of Object.keys(r.node.children)) walkTree(ctx, `${r.path}/${k}`, true, fn);
  }
  return true;
}

export function chmod(ctx, args) {
  const rec = args.includes('-R');
  const rest = args.filter((a) => a !== '-R');
  if (rest.length < 2) {
    ctx.err(rest.length ? `chmod: missing operand after '${rest[0]}'\nTry 'chmod --help' for more information.\n` : "chmod: missing operand\nTry 'chmod --help' for more information.\n");
    return 1;
  }
  const [spec, ...files] = rest;
  if (applyMode(spec, { mode: 0 }) === null) {
    ctx.err(`chmod: invalid mode: ‘${spec}’\nTry 'chmod --help' for more information.\n`);
    return 1;
  }
  let status = 0;
  for (const f of files) {
    let denied = false;
    const ok = walkTree(ctx, f, rec, (n) => {
      if (ctx.state.user !== 'root' && n.owner !== ctx.state.user) {
        denied = true;
        return;
      }
      n.mode = applyMode(spec, n);
    });
    if (denied) {
      ctx.err(`chmod: changing permissions of '${f}': Operation not permitted\n`);
      status = 1;
    }
    if (!ok) {
      ctx.err(`chmod: cannot access '${f}': No such file or directory\n`);
      status = 1;
    }
  }
  return status;
}

export function chown(ctx, args) {
  const rec = args.includes('-R');
  const rest = args.filter((a) => a !== '-R');
  if (rest.length < 2) {
    ctx.err(rest.length ? `chown: missing operand after '${rest[0]}'\nTry 'chown --help' for more information.\n` : "chown: missing operand\nTry 'chown --help' for more information.\n");
    return 1;
  }
  const [spec, ...files] = rest;
  const [u, g] = spec.split(/[:.]/);
  if (u && !ctx.state.users[u]) {
    ctx.err(`chown: invalid user: ‘${spec}’\n`);
    return 1;
  }
  if (g && !ctx.state.groups.includes(g)) {
    ctx.err(`chown: invalid group: ‘${spec}’\n`);
    return 1;
  }
  let status = 0;
  for (const f of files) {
    if (ctx.state.user !== 'root') {
      ctx.err(`chown: changing ownership of '${f}': Operation not permitted\n`);
      status = 1;
      continue;
    }
    const ok = walkTree(ctx, f, rec, (n) => {
      if (u) n.owner = u;
      if (g) n.group = g;
    });
    if (!ok) {
      ctx.err(`chown: cannot access '${f}': No such file or directory\n`);
      status = 1;
    }
  }
  return status;
}

export function find(ctx, args) {
  const starts = [];
  let i = 0;
  while (i < args.length && !args[i].startsWith('-')) starts.push(args[i++]);
  let name = null;
  let type = null;
  let maxdepth = Infinity;
  for (; i < args.length; i += 2) {
    const k = args[i];
    const v = args[i + 1];
    if (k === '-name') name = v;
    else if (k === '-type') type = v;
    else if (k === '-maxdepth') maxdepth = Number(v);
    else {
      ctx.err(`find: unknown predicate \`${k}'\n`);
      return 1;
    }
    if (v === undefined) {
      ctx.err(`find: missing argument to \`${k}'\n`);
      return 1;
    }
  }
  const re = name ? new RegExp('^' + name.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
  let status = 0;
  const visit = (shown, abs, node, depth) => {
    const base = shown.slice(shown.lastIndexOf('/') + 1) || shown;
    const t = node.type === 'd' ? 'd' : node.type === 'l' ? 'l' : 'f';
    if ((!re || re.test(base)) && (!type || type === t)) ctx.out(shown + '\n');
    if (node.type === 'd' && depth < maxdepth) {
      for (const k of Object.keys(node.children).sort(byName)) visit(`${shown.replace(/\/$/, '')}/${k}`, `${abs}/${k}`, node.children[k], depth + 1);
    }
  };
  for (const s of starts.length ? starts : ['.']) {
    const r = ctx.vfs.lookup(s, ctx.state.cwd, false);
    if (!r) {
      ctx.err(`find: ‘${s}’: No such file or directory\n`);
      status = 1;
    } else visit(s, r.path, r.node, 0);
  }
  return status;
}
