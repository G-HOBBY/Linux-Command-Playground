import { FsError, pad, padL, strftime, hash, lines } from '../lib.js';
import { modeString, byName, parseArgs, lsDate, columns } from '../../../commands/util.js';
import { coreCommands } from '../../../commands/index.js';

const typeName = (ctx, n) => (n.type === 'd' ? 'directory' : n.type === 'l' ? 'symbolic link' : ctx.vfs.size(n) === 0 ? 'regular empty file' : 'regular file');

export function ln(ctx, args) {
  const f = new Set();
  const rest = [];
  for (const a of args) {
    if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (!'sfvnT'.includes(c)) {
          ctx.err(`ln: invalid option -- '${c}'\nTry 'ln --help' for more information.\n`);
          return 1;
        }
        f.add(c);
      }
    } else rest.push(a);
  }
  if (!rest.length) {
    ctx.err("ln: missing file operand\nTry 'ln --help' for more information.\n");
    return 1;
  }
  const { vfs, state } = ctx;
  const target = rest[0];
  let link = rest[1];
  if (link === undefined) link = target.replace(/\/+$/, '').slice(target.lastIndexOf('/') + 1) || target;
  const d = vfs.stat(link, state.cwd);
  let dest = link;
  if (d?.type === 'd') dest = `${link.replace(/\/+$/, '')}/${target.replace(/\/+$/, '').slice(target.lastIndexOf('/') + 1)}`;
  const abs = vfs.abs(dest, state.cwd);
  const existing = vfs.stat(abs, '/', false);
  if (existing) {
    if (!f.has('f')) {
      ctx.err(`ln: failed to create ${f.has('s') ? 'symbolic' : 'hard'} link '${dest}': File exists\n`);
      return 1;
    }
    vfs.remove(abs, '/');
  }
  try {
    if (f.has('s')) vfs.symlink(abs, target);
    else {
      const src = vfs.stat(target, state.cwd, false);
      if (!src) {
        ctx.err(`ln: failed to access '${target}': No such file or directory\n`);
        return 1;
      }
      if (src.type === 'd') {
        ctx.err(`ln: ${target}: hard link not allowed for directory\n`);
        return 1;
      }
      vfs.put(abs, '/', src);
    }
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    ctx.err(`ln: failed to create ${f.has('s') ? 'symbolic' : 'hard'} link '${dest}': ${e.message}\n`);
    return 1;
  }
  if (f.has('v')) ctx.out(f.has('s') ? `'${dest}' -> '${target}'\n` : `'${dest}' => '${target}'\n`);
  return 0;
}

function seContext(path, node) {
  const table = [['/root', 'unconfined_u:object_r:admin_home_t:s0'], ['/home', 'unconfined_u:object_r:user_home_t:s0'], ['/etc', 'system_u:object_r:etc_t:s0'], ['/var/log', 'system_u:object_r:var_log_t:s0'], ['/var/spool/mail', 'system_u:object_r:mail_spool_t:s0'], ['/var/www', 'system_u:object_r:httpd_sys_content_t:s0'], ['/var', 'system_u:object_r:var_t:s0'], ['/tmp', 'system_u:object_r:tmp_t:s0'], ['/usr/bin', 'system_u:object_r:bin_t:s0'], ['/usr/sbin', 'system_u:object_r:bin_t:s0'], ['/usr', 'system_u:object_r:usr_t:s0'], ['/boot', 'system_u:object_r:boot_t:s0'], ['/dev', 'system_u:object_r:device_t:s0'], ['/proc', 'system_u:object_r:proc_t:s0'], ['/sys', 'system_u:object_r:sysfs_t:s0']];
  if (path === '/') return 'system_u:object_r:root_t:s0';
  const hit = table.find(([p]) => path === p || path.startsWith(p + '/'));
  return hit ? hit[1] : 'unconfined_u:object_r:default_t:s0';
}

// ls -Z: 엔진 ls는 -Z를 모르므로 여기서 SELinux 열을 붙여 출력한다. -Z가 없으면 엔진 ls로 넘긴다.
const LS_COLOR = { d: '\x1b[01;34m', l: '\x1b[01;36m', x: '\x1b[01;32m', end: '\x1b[0m' };

export function ls(ctx, args) {
  const hasZ = args.some((a) => a === '--context' || (/^-[A-Za-z]+$/.test(a) && a.includes('Z')));
  if (!hasZ) return coreCommands.ls(ctx, args);
  let color = false;
  const clean = [];
  for (const a of args) {
    const m = a.match(/^--color(?:=(.*))?$/);
    if (m) color = m[1] === 'always' || ((m[1] === undefined || m[1] === 'auto') && ctx.isTty);
    else if (a === '--context') continue;
    else clean.push(/^-[A-Za-z]+$/.test(a) ? a.replace('Z', '') : a);
  }
  const p = parseArgs(clean.filter((a) => a !== '-'), { short: 'lahAd1rt', long: { all: 'a', 'almost-all': 'A', 'human-readable': 'h', directory: 'd' } });
  if (p.error) {
    ctx.err(`ls: ${p.error}\nTry 'ls --help' for more information.\n`);
    return 2;
  }
  const { vfs, state } = ctx;
  const { flags } = p;
  const paint = (name, n) => {
    if (!color) return name;
    if (n.type === 'd') return LS_COLOR.d + name + LS_COLOR.end;
    if (n.type === 'l') return LS_COLOR.l + name + LS_COLOR.end;
    return n.mode & 0o111 ? LS_COLOR.x + name + LS_COLOR.end : name;
  };
  const human = (n) => {
    if (n < 1024) return String(n);
    let v = n / 1024;
    for (const u of ['K', 'M', 'G', 'T']) {
      if (v < 1024 || u === 'T') return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u;
      v /= 1024;
    }
  };
  const render = (items) => {
    if (flags.has('l')) {
      const now = vfs.now();
      const rows = items.map((e) => [modeString(e.node, true), String(vfs.nlink(e.node)), e.node.owner, e.node.group, e.ctx, flags.has('h') ? human(vfs.size(e.node)) : String(vfs.size(e.node)), lsDate(e.node.mtime, now, state.tz), paint(e.name, e.node) + (e.node.type === 'l' ? ` -> ${e.node.target}` : '')]);
      const w = [1, 2, 3, 4, 5].map((c) => Math.max(...rows.map((r) => r[c].length), 0));
      return rows.map((r) => `${r[0]} ${r[1].padStart(w[0])} ${r[2].padEnd(w[1])} ${r[3].padEnd(w[2])} ${r[4].padEnd(w[3])} ${r[5].padStart(w[4])} ${r[6]} ${r[7]}\n`).join('');
    }
    if (!ctx.isTty || flags.has('1')) return items.map((e) => `${e.ctx} ${paint(e.name, e.node)}\n`).join('');
    return columns(items.map((e) => ({ text: `${e.ctx} ${paint(e.name, e.node)}`, len: e.ctx.length + 1 + e.name.length })), ctx.cols);
  };
  const order = (list) => {
    list.sort((a, b) => byName(a.name, b.name));
    if (flags.has('t')) list.sort((a, b) => b.node.mtime - a.node.mtime);
    if (flags.has('r')) list.reverse();
    return list;
  };
  const paths = p.rest.length ? p.rest : ['.'];
  const fileItems = [];
  const dirItems = [];
  let status = 0;
  for (const path of paths) {
    const r = vfs.lookup(path, state.cwd, !flags.has('l') || path.endsWith('/'));
    if (!r) {
      ctx.err(`ls: cannot access '${path}': No such file or directory\n`);
      status = 2;
    } else if (r.node.type === 'd' && !flags.has('d')) dirItems.push({ path, r });
    else fileItems.push({ name: path, node: r.node, ctx: seContext(vfs.abs(path, state.cwd), r.node) });
  }
  let first = true;
  if (fileItems.length) {
    ctx.out(render(order(fileItems)));
    first = false;
  }
  dirItems.sort((a, b) => byName(a.path, b.path));
  for (const d of dirItems) {
    const base = d.r.path === '/' ? '' : d.r.path;
    const list = Object.entries(d.r.node.children).map(([name, node]) => ({ name, node, ctx: seContext(`${base}/${name}`, node) }));
    if (flags.has('a')) {
      list.push({ name: '.', node: d.r.node, ctx: seContext(d.r.path, d.r.node) });
      const up = vfs.stat(d.r.path + '/..', '/') ?? d.r.node;
      list.push({ name: '..', node: up, ctx: seContext(d.r.path.replace(/\/[^/]*$/, '') || '/', up) });
    }
    const shown = flags.has('a') || flags.has('A') ? list : list.filter((e) => !e.name.startsWith('.'));
    if (!first) ctx.out('\n');
    if (paths.length > 1) ctx.out(`${d.path}:\n`);
    if (flags.has('l')) ctx.out(`total ${shown.reduce((a, e) => a + Math.ceil(vfs.size(e.node) / 4096) * 4, 0)}\n`);
    ctx.out(render(order(shown)));
    first = false;
  }
  return status;
}

export function stat(ctx, args) {
  const { vfs, state } = ctx;
  let fmt = null;
  const files = [];
  let follow = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-c' || a === '--format') fmt = args[++i];
    else if (a.startsWith('--format=')) fmt = a.slice(9);
    else if (/^-c./.test(a)) fmt = a.slice(2);
    else if (a === '-L') follow = true;
    else if (a.startsWith('-') && a.length > 1) {
      ctx.err(`stat: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'stat --help' for more information.\n`);
      return 1;
    } else files.push(a);
  }
  if (!files.length) {
    ctx.err("stat: missing operand\nTry 'stat --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const p of files) {
    const r = vfs.lookup(p, state.cwd, follow);
    if (!r) {
      ctx.err(`stat: cannot statx '${p}': No such file or directory\n`);
      st = 1;
      continue;
    }
    const n = r.node;
    const size = vfs.size(n);
    const uid = state.users[n.owner]?.uid ?? 0;
    const gid = state.gids[n.group] ?? 0;
    const when = (d) => strftime(d, state, '%Y-%m-%d %H:%M:%S.000000000 %z');
    const perm = n.mode & 0o7777;
    const octal = perm.toString(8).padStart(4, '0');
    const inode = 33554432 + (hash(r.path) % 9000000);
    const nameShown = n.type === 'l' ? `'${p}' -> '${n.target}'` : p;
    if (fmt) {
      const out = fmt.replace(/%([a-zA-Z%])/g, (m, c) => ({ n: p, s: size, U: n.owner, G: n.group, a: octal.replace(/^0/, ''), A: modeString(n, false), F: typeName(ctx, n), y: when(n.mtime), Y: Math.floor(n.mtime / 1000), i: inode, h: vfs.nlink(n), u: uid, g: gid, N: nameShown, '%': '%' })[c] ?? m);
      ctx.out(out + '\n');
      continue;
    }
    ctx.out(`  File: ${nameShown}\n  Size: ${pad(size, 10)}\tBlocks: ${pad(Math.ceil(size / 4096) * 8, 10)} IO Block: 4096   ${typeName(ctx, n)}\nDevice: fd00h/64768d\tInode: ${pad(inode, 11)} Links: ${vfs.nlink(n)}\nAccess: (${octal}/${modeString(n, false)})  Uid: (${padL(uid, 5)}/${padL(n.owner, 8)})   Gid: (${padL(gid, 5)}/${padL(n.group, 8)})\nContext: ${seContext(r.path, n)}\nAccess: ${when(n.mtime)}\nModify: ${when(n.mtime)}\nChange: ${when(n.mtime)}\n Birth: ${when(n.mtime)}\n`);
  }
  return st;
}

export function file(ctx, args) {
  const { vfs, state } = ctx;
  const brief = args.includes('-b');
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err('Usage: file [OPTION...] [FILE...]\nDetermine type of FILEs.\n');
    return 1;
  }
  for (const p of files) {
    const n = vfs.stat(p, state.cwd, false);
    let t;
    if (!n) t = 'cannot open `' + p + "' (No such file or directory)";
    else if (n.type === 'd') t = 'directory';
    else if (n.type === 'l') t = `symbolic link to ${n.target}`;
    else if (n.sim?.kind === 'tar') t = n.sim.gz ? `gzip compressed data, from Unix, original size modulo 2^32 ${Math.ceil(n.sim.entries.length * 1024)}` : 'POSIX tar archive (GNU)';
    else if (n.sim?.kind === 'gz') t = `gzip compressed data, was "${n.sim.name}", last modified: ${strftime(n.sim.mtime, state, '%a %b %e %H:%M:%S %Y')}, from Unix, original size modulo 2^32 ${n.sim.orig.length}`;
    else if (n.content === '') t = 'empty';
    else if (n.content.startsWith('\x7fELF')) t = /\.so/.test(p) ? 'ELF 64-bit LSB shared object, x86-64, version 1 (SYSV), dynamically linked, stripped' : 'ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked, interpreter /lib64/ld-linux-x86-64.so.2, for GNU/Linux 3.2.0, stripped';
    else if (/^#!\s*\/(usr\/)?bin\/(env )?(ba)?sh/.test(n.content)) t = n.content.startsWith('#!/bin/bash') ? 'Bourne-Again shell script, ASCII text executable' : 'POSIX shell script, ASCII text executable';
    else if (/^#!.*python/.test(n.content)) t = 'Python script, ASCII text executable';
    else if (n.content.includes('\0')) t = 'data';
    else {
      const ascii = /^[\x00-\x7f]*$/.test(n.content);
      const longLines = n.content.split('\n').some((l) => l.length > 300);
      t = (ascii ? 'ASCII text' : 'Unicode text, UTF-8 text') + (longLines ? ', with very long lines' : '');
      if (!n.content.endsWith('\n')) t += ', with no line terminators';
    }
    ctx.out(brief ? `${t}\n` : `${p}: ${t}\n`);
  }
  return 0;
}

export function rmdir(ctx, args) {
  const { vfs, state } = ctx;
  const parents = args.includes('-p') || args.includes('--parents');
  const dirs = args.filter((a) => !a.startsWith('-'));
  if (!dirs.length) {
    ctx.err("rmdir: missing operand\nTry 'rmdir --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const d of dirs) {
    let cur = d.replace(/\/+$/, '') || d;
    for (;;) {
      const n = vfs.stat(cur, state.cwd, false);
      let err = null;
      if (!n) err = 'No such file or directory';
      else if (n.type !== 'd') err = 'Not a directory';
      else if (Object.keys(n.children).length) err = 'Directory not empty';
      if (err) {
        ctx.err(`rmdir: failed to remove '${cur}': ${err}\n`);
        st = 1;
        break;
      }
      vfs.remove(cur, state.cwd);
      if (!parents || !cur.includes('/')) break;
      cur = cur.slice(0, cur.lastIndexOf('/'));
      if (!cur) break;
    }
  }
  return st;
}

export function readlink(ctx, args) {
  const { vfs, state } = ctx;
  const canon = args.includes('-f') || args.includes('-e') || args.includes('-m');
  const files = args.filter((a) => !a.startsWith('-'));
  let st = 0;
  for (const p of files) {
    if (canon) {
      const r = vfs.lookup(p, state.cwd);
      if (r) ctx.out(r.path + '\n');
      else if (args.includes('-m')) ctx.out(vfs.abs(p, state.cwd) + '\n');
      else st = 1;
      continue;
    }
    const n = vfs.stat(p, state.cwd, false);
    if (n?.type === 'l') ctx.out(n.target + '\n');
    else st = 1;
  }
  return st;
}

export function realpath(ctx, args) {
  const { vfs, state } = ctx;
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err("realpath: missing operand\nTry 'realpath --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const p of files) {
    const r = vfs.lookup(p, state.cwd);
    if (r) ctx.out(r.path + '\n');
    else if (args.includes('-m') || args.includes('-s')) ctx.out(vfs.abs(p, state.cwd) + '\n');
    else {
      ctx.err(`realpath: ${p}: No such file or directory\n`);
      st = 1;
    }
  }
  return st;
}

let tmpCounter = 0;
export function mktemp(ctx, args) {
  const { vfs, state } = ctx;
  const dir = args.includes('-d');
  const tpl = args.find((a) => !a.startsWith('-')) ?? '/tmp/tmp.XXXXXXXXXX';
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const seed = hash(`${vfs.now().getTime()}-${tmpCounter++}`);
  let k = 0;
  const path = tpl.replace(/X+$/, (m) => [...m].map((_, i) => chars[(seed >>> ((i * 3) % 24)) % 62 === 0 ? (i + seed) % 62 : (seed + i * 7 + k++ * 13) % 62]).join(''));
  if (!/X{3,}$/.test(tpl) && tpl === path && !args.find((a) => !a.startsWith('-'))) return 1;
  if (path === tpl) {
    ctx.err(`mktemp: too few X's in template ‘${tpl}’\n`);
    return 1;
  }
  try {
    if (dir) {
      vfs.mkdir(path, state.cwd, { owner: state.user, group: state.user, mode: 0o700 });
    } else {
      const n = vfs.writeFile(path, state.cwd, '', { owner: state.user, group: state.user, mode: 0o600 });
      n.mode = 0o600;
    }
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    ctx.err(`mktemp: failed to create ${dir ? 'directory' : 'file'} via template ‘${tpl}’: ${e.message}\n`);
    return 1;
  }
  ctx.out(path + '\n');
  return 0;
}

export function chgrp(ctx, args) {
  const rec = args.includes('-R');
  const rest = args.filter((a) => a !== '-R');
  if (rest.length < 2) {
    ctx.err(rest.length ? `chgrp: missing operand after ‘${rest[0]}’\nTry 'chgrp --help' for more information.\n` : "chgrp: missing operand\nTry 'chgrp --help' for more information.\n");
    return 1;
  }
  const [g, ...files] = rest;
  if (!ctx.state.groups.includes(g)) {
    ctx.err(`chgrp: invalid group: ‘${g}’\n`);
    return 1;
  }
  let st = 0;
  const apply = (n) => {
    n.group = g;
    if (rec && n.type === 'd') Object.values(n.children).forEach(apply);
  };
  for (const f of files) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n) {
      ctx.err(`chgrp: cannot access '${f}': No such file or directory\n`);
      st = 1;
    } else if (ctx.state.user !== 'root' && n.owner !== ctx.state.user) {
      ctx.err(`chgrp: changing group of '${f}': Operation not permitted\n`);
      st = 1;
    } else apply(n);
  }
  return st;
}

export function tree(ctx, args) {
  const { vfs, state } = ctx;
  const showAll = args.includes('-a');
  const dirsOnly = args.includes('-d');
  const li = args.indexOf('-L');
  const maxDepth = li >= 0 ? Number(args[li + 1]) : Infinity;
  const start = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '-L') ?? '.';
  const r = vfs.lookup(start, state.cwd);
  if (!r) {
    ctx.out(`${start} [error opening dir]\n\n0 directories, 0 files\n`);
    return 2;
  }
  let dirs = 0;
  let files = 0;
  const walk = (node, prefix, depth) => {
    if (node.type !== 'd' || depth >= maxDepth) return;
    const names = Object.keys(node.children).filter((n) => showAll || !n.startsWith('.')).filter((n) => !dirsOnly || node.children[n].type === 'd').sort(byName);
    names.forEach((n, i) => {
      const c = node.children[n];
      const last = i === names.length - 1;
      ctx.out(`${prefix}${last ? '└── ' : '├── '}${n}${c.type === 'l' ? ` -> ${c.target}` : ''}\n`);
      if (c.type === 'd') {
        dirs++;
        walk(c, prefix + (last ? '    ' : '│   '), depth + 1);
      } else files++;
    });
  };
  ctx.out(start + '\n');
  walk(r.node, '', 0);
  ctx.out(`\n${dirs} director${dirs === 1 ? 'y' : 'ies'}${dirsOnly ? '' : `, ${files} file${files === 1 ? '' : 's'}`}\n`);
  return 0;
}

// ---------- tar, gzip ----------
const estGz = (n) => Math.max(24, Math.ceil(n * 0.45) + 22);

function tarSize(entries) {
  const raw = entries.reduce((a, e) => a + 512 + (e.type === 'f' ? Math.ceil(e.content.length / 512) * 512 : 0), 0) + 1024;
  return Math.ceil(raw / 10240) * 10240;
}

function makeArchive(ctx, entries, gz, owner) {
  const { vfs } = ctx;
  const n = vfs.mk('f', 0o644, owner, owner);
  n.sim = { kind: 'tar', entries, gz };
  const size = tarSize(entries);
  n.content = '\0'.repeat(gz ? estGz(entries.reduce((a, e) => a + (e.content?.length ?? 0) + 100, 0)) : size);
  return n;
}

function collect(ctx, abs, shown, node, exclude, out, verbose) {
  if (exclude.some((x) => new RegExp('^' + x.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$').test(shown.slice(shown.lastIndexOf('/') + 1)))) return;
  const e = { path: shown, type: node.type, mode: node.mode, owner: node.owner, group: node.group, mtime: node.mtime };
  if (node.type === 'f') e.content = node.content;
  if (node.type === 'f' && node.sim) e.sim = node.sim;
  if (node.type === 'l') e.target = node.target;
  out.push(e);
  if (verbose) ctx.out(`${shown}${node.type === 'd' ? '/' : ''}\n`);
  if (node.type === 'd') for (const k of Object.keys(node.children).sort()) collect(ctx, `${abs}/${k}`, `${shown.replace(/\/$/, '')}/${k}`, node.children[k], exclude, out, verbose);
}

export function tar(ctx, args) {
  const { vfs, state } = ctx;
  const toks = [...args];
  const f = new Set();
  let archive = null;
  let dir = null;
  const exclude = [];
  let strip = 0;
  const paths = [];
  const takeVal = [];
  if (toks[0] && !toks[0].startsWith('-')) toks[0] = '-' + toks[0];
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (k === 'exclude') exclude.push(v ?? toks[++i]);
      else if (k === 'file') archive = v ?? toks[++i];
      else if (k === 'directory') dir = v ?? toks[++i];
      else if (k === 'strip-components') strip = Number(v ?? toks[++i]);
      else if (k === 'create') f.add('c');
      else if (k === 'extract' || k === 'get') f.add('x');
      else if (k === 'list') f.add('t');
      else if (k === 'verbose') f.add('v');
      else if (k === 'gzip') f.add('z');
      else if (['same-owner', 'preserve-permissions', 'no-same-owner', 'numeric-owner'].includes(k)) continue;
      else {
        ctx.err(`tar: unrecognized option '${a}'\nTry 'tar --help' or 'tar --usage' for more information.\n`);
        return 64;
      }
    } else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (c === 'f') archive = toks[++i];
        else if (c === 'C') dir = toks[++i];
        else if ('cxtvzjJpkrASh'.includes(c)) f.add(c);
        else {
          ctx.err(`tar: invalid option -- '${c}'\nTry 'tar --help' or 'tar --usage' for more information.\n`);
          return 64;
        }
      }
    } else paths.push(a);
  }
  void takeVal;
  const modes = ['c', 'x', 't'].filter((m) => f.has(m));
  if (modes.length !== 1) {
    ctx.err(modes.length ? 'tar: You may not specify more than one \'-Acdtrux\', \'--delete\' or  \'--test-label\' option\nTry \'tar --help\' or \'tar --usage\' for more information.\n' : "tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.\n");
    return 2;
  }
  if (!archive) {
    ctx.err('tar: Refusing to read archive contents from terminal (missing -f option?)\ntar: Error is not recoverable: exiting now\n');
    return 2;
  }
  const base = dir ? vfs.abs(dir, state.cwd) : state.cwd;
  if (f.has('c')) {
    if (!paths.length) {
      ctx.err('tar: Cowardly refusing to create an empty archive\nTry \'tar --help\' or \'tar --usage\' for more information.\n');
      return 2;
    }
    const entries = [];
    let st = 0;
    let warned = false;
    for (const p of paths) {
      const r = vfs.lookup(p, base, false);
      if (!r) {
        ctx.err(`tar: ${p}: Cannot stat: No such file or directory\n`);
        st = 2;
        continue;
      }
      let shown = p;
      if (shown.startsWith('/')) {
        if (!warned) ctx.err("tar: Removing leading `/' from member names\n");
        warned = true;
        shown = shown.replace(/^\/+/, '');
      }
      collect(ctx, r.path, shown, r.node, exclude, entries, f.has('v'));
    }
    if (st) ctx.err('tar: Exiting with failure status due to previous errors\n');
    try {
      const node = makeArchive(ctx, entries, f.has('z') || f.has('j') || f.has('J'), state.user);
      vfs.put(archive, state.cwd, node);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`tar: ${archive}: Cannot open: ${e.message}\ntar: Error is not recoverable: exiting now\n`);
      return 2;
    }
    return st;
  }
  const node = vfs.stat(archive, state.cwd);
  if (!node) {
    ctx.err(`tar: ${archive}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n`);
    return 2;
  }
  if (node.sim?.kind !== 'tar') {
    ctx.err(`tar: This does not look like a tar archive\ntar: Skipping to next header\ntar: Exiting with failure status due to previous errors\n`);
    return 2;
  }
  let entries = node.sim.entries;
  if (paths.length) entries = entries.filter((e) => paths.some((p) => e.path === p || e.path.startsWith(p.replace(/\/$/, '') + '/')));
  if (f.has('t')) {
    for (const e of entries) {
      if (f.has('v')) ctx.out(`${modeString({ type: e.type, mode: e.mode }, false)} ${e.owner}/${e.group} ${padL(e.type === 'f' ? e.content.length : 0, 7)} ${strftime(e.mtime, state, '%Y-%m-%d %H:%M')} ${e.path}${e.type === 'd' ? '/' : ''}${e.type === 'l' ? ` -> ${e.target}` : ''}\n`);
      else ctx.out(`${e.path}${e.type === 'd' ? '/' : ''}\n`);
    }
    return 0;
  }
  let st = 0;
  for (const e of entries) {
    let p = e.path;
    if (strip) {
      p = p.split('/').slice(strip).join('/');
      if (!p) continue;
    }
    const abs = vfs.abs(p, base);
    try {
      if (e.type === 'd') {
        if (!vfs.stat(abs, '/')) vfs.mkdirp(abs, '/', { owner: e.owner, group: e.group, mode: e.mode });
        const d = vfs.stat(abs, '/');
        d.mode = e.mode;
        d.mtime = e.mtime;
      } else {
        vfs.mkdirp(abs.slice(0, abs.lastIndexOf('/')) || '/', '/', { owner: state.user, group: state.user });
        if (vfs.stat(abs, '/', false)) vfs.remove(abs, '/');
        if (e.type === 'l') vfs.symlink(abs, e.target);
        else {
          const n = vfs.mk('f', e.mode, e.owner, e.group);
          n.content = e.content;
          n.mtime = e.mtime;
          if (e.sim) n.sim = e.sim;
          vfs.put(abs, '/', n);
        }
      }
      if (f.has('v')) ctx.out(`${e.path}${e.type === 'd' ? '/' : ''}\n`);
    } catch (er) {
      if (!(er instanceof FsError)) throw er;
      ctx.err(`tar: ${e.path}: Cannot open: ${er.message}\n`);
      st = 2;
    }
  }
  if (st) ctx.err('tar: Exiting with failure status due to previous errors\n');
  return st;
}

export async function gzip(ctx, args, mode = 'gzip') {
  const { vfs, state } = ctx;
  const f = new Set();
  const files = [];
  for (const a of args) {
    if (a === '--decompress' || a === '--uncompress') f.add('d');
    else if (a === '--keep') f.add('k');
    else if (a === '--stdout' || a === '--to-stdout') f.add('c');
    else if (a === '--list') f.add('l');
    else if (a === '--force') f.add('f');
    else if (/^-[0-9]$/.test(a) || a === '--fast' || a === '--best') continue;
    else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (!'dkcvlf123456789tr'.includes(c)) {
          ctx.err(`gzip: invalid option -- '${c}'\nTry \`gzip --help' for more information.\n`);
          return 1;
        }
        f.add(c);
      }
    } else files.push(a);
  }
  if (mode === 'gunzip') f.add('d');
  if (mode === 'zcat') {
    f.add('d');
    f.add('c');
  }
  if (!files.length) {
    ctx.err(`gzip: compressed data ${f.has('d') ? 'not read from' : 'not written to'} a terminal. Use -f to force ${f.has('d') ? 'decompression' : 'compression'}.\nFor help, type: gzip -h\n`);
    return 1;
  }
  let st = 0;
  if (f.has('l')) ctx.out('         compressed        uncompressed  ratio uncompressed_name\n');
  for (const p of files) {
    const n = vfs.stat(p, state.cwd, false);
    if (!n) {
      ctx.err(`gzip: ${p}: No such file or directory\n`);
      st = 1;
      continue;
    }
    if (n.type === 'd') {
      ctx.err(`gzip: ${p} is a directory -- ignored\n`);
      st = 1;
      continue;
    }
    if (f.has('l')) {
      const orig = n.sim ? (n.sim.kind === 'tar' ? tarSize(n.sim.entries) : n.sim.orig.length) : 0;
      if (!n.sim) {
        ctx.err(`gzip: ${p}: not in gzip format\n`);
        st = 1;
        continue;
      }
      ctx.out(`${padL(n.content.length, 18)} ${padL(orig, 19)} ${padL(((1 - n.content.length / orig) * 100).toFixed(1), 5)}% ${p.replace(/\.gz$/, '')}\n`);
      continue;
    }
    if (f.has('d')) {
      if (!/\.(gz|tgz)$/.test(p) && !f.has('c')) {
        ctx.err(`gzip: ${p}: unknown suffix -- ignored\n`);
        st = 1;
        continue;
      }
      if (!n.sim || !(n.sim.kind === 'gz' || n.sim.gz)) {
        ctx.err(`gzip: ${p}: not in gzip format\n`);
        st = 1;
        continue;
      }
      if (f.has('c')) {
        if (n.sim.kind === 'gz') ctx.out(n.sim.orig);
        continue;
      }
      const outName = p.replace(/\.tgz$/, '.tar').replace(/\.gz$/, '');
      const abs = vfs.abs(outName, state.cwd);
      if (vfs.stat(abs, '/', false) && !f.has('f')) {
        const ans = await ctx.ask(`gzip: ${outName} already exists; do you wish to overwrite (y or n)? `);
        if (!/^y/i.test(ans)) {
          ctx.out('\tnot overwritten\n');
          continue;
        }
      }
      let node;
      if (n.sim.kind === 'tar') node = makeArchive(ctx, n.sim.entries, false, n.owner);
      else {
        node = vfs.mk('f', n.mode, n.owner, n.group);
        node.content = n.sim.orig;
        node.mtime = n.sim.mtime;
      }
      vfs.put(abs, '/', node);
      if (!f.has('k')) vfs.remove(vfs.abs(p, state.cwd), '/');
      if (f.has('v')) ctx.out(`${p}:\t${'60.0'}% -- replaced with ${outName}\n`);
      continue;
    }
    if (/\.gz$/.test(p)) {
      ctx.err(`gzip: ${p} already has .gz suffix -- unchanged\n`);
      st = 1;
      continue;
    }
    let node;
    if (n.sim?.kind === 'tar') {
      node = vfs.mk('f', n.mode, n.owner, n.group);
      node.sim = { kind: 'tar', entries: n.sim.entries, gz: true };
      node.content = '\0'.repeat(estGz(n.content.length / 10));
    } else {
      node = vfs.mk('f', n.mode, n.owner, n.group);
      node.sim = { kind: 'gz', orig: n.content, name: p.slice(p.lastIndexOf('/') + 1), mtime: n.mtime };
      node.content = '\0'.repeat(estGz(n.content.length));
    }
    node.mtime = n.mtime;
    if (f.has('c')) {
      ctx.out(node.content);
      continue;
    }
    const out = `${p}.gz`;
    if (vfs.stat(out, state.cwd, false) && !f.has('f')) {
      const ans = await ctx.ask(`gzip: ${out} already exists; do you wish to overwrite (y or n)? `);
      if (!/^y/i.test(ans)) {
        ctx.out('\tnot overwritten\n');
        continue;
      }
    }
    vfs.put(out, state.cwd, node);
    if (!f.has('k')) vfs.remove(p, state.cwd);
    if (f.has('v')) ctx.out(`${p}:\t${(100 - (node.content.length / Math.max(1, n.content.length)) * 100).toFixed(1)}% -- replaced with ${out}\n`);
  }
  return st;
}

export const gunzip = (ctx, args) => gzip(ctx, args, 'gunzip');
export const zcat = (ctx, args) => gzip(ctx, args, 'zcat');

// ---------- cal, sleep, 기타 ----------
export function cal(ctx, args) {
  const { vfs, state } = ctx;
  const now = vfs.now();
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: state.tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const o = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
  let month = Number(o.month);
  let year = Number(o.year);
  if (nums.length === 2) [month, year] = nums;
  else if (nums.length === 1) year = nums[0];
  if (month < 1 || month > 12) {
    ctx.err(`cal: illegal month value: use 1-12\n`);
    return 1;
  }
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const title = `${names[month - 1]} ${year}`;
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const left = Math.floor((20 - title.length) / 2);
  let out = `${' '.repeat(left)}${title}${' '.repeat(20 - title.length - left)}\nSu Mo Tu We Th Fr Sa\n`;
  const cells = [...Array(first).fill('  '), ...Array.from({ length: days }, (_, i) => String(i + 1).padStart(2))];
  for (let i = 0; i < cells.length; i += 7) out += cells.slice(i, i + 7).join(' ').padEnd(20) + '\n';
  ctx.out(out);
  return 0;
}

export function sleep(ctx, args) {
  if (!args.length) {
    ctx.err("sleep: missing operand\nTry 'sleep --help' for more information.\n");
    return 1;
  }
  for (const a of args) if (!/^\d+(\.\d+)?[smhd]?$/.test(a)) {
    ctx.err(`sleep: invalid time interval ‘${a}’\nTry 'sleep --help' for more information.\n`);
    return 1;
  }
  return 0;
}

export const trueCmd = () => 0;
export const falseCmd = () => 1;
export const sync = () => 0;
