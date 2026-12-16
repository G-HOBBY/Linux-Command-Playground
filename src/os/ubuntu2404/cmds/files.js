// 파일 도구: ln, stat, file, rmdir, tar, gzip, gunzip, zcat, mktemp, crontab
import { allowed, isRoot, parts as dateParts, p2, tzOffset } from '../lib.js';
import { check } from './guard.js';

const SYM = { d: 'directory', f: 'regular file', l: 'symbolic link' };

const modeStr = (n) => {
  const t = n.type === 'd' ? 'd' : n.type === 'l' ? 'l' : '-';
  const b = (m, r, w, x, sp, ch) => `${m & r ? 'r' : '-'}${m & w ? 'w' : '-'}${sp ? (m & x ? ch : ch.toUpperCase()) : m & x ? 'x' : '-'}`;
  const m = n.mode;
  return t + b(m, 0o400, 0o200, 0o100, m & 0o4000, 's') + b(m, 0o40, 0o20, 0o10, m & 0o2000, 's') + b(m, 0o4, 0o2, 0o1, m & 0o1000, 't');
};

export function ln(ctx, args) {
  const sym = args.includes('-s') || args.includes('--symbolic');
  const force = args.includes('-f') || args.includes('--force');
  const rest = args.filter((a) => !a.startsWith('-'));
  if (!rest.length) {
    ctx.err("ln: missing file operand\nTry 'ln --help' for more information.\n");
    return 1;
  }
  const [target, link0] = rest;
  const { vfs, state } = ctx;
  let link = link0 ?? target.split('/').pop();
  const dest = vfs.stat(link, state.cwd);
  if (dest && dest.type === 'd') link = `${link.replace(/\/$/, '')}/${target.split('/').pop()}`;
  const ex = vfs.stat(link, state.cwd, false);
  if (ex && !force) {
    ctx.err(`ln: failed to create ${sym ? 'symbolic' : 'hard'} link '${link}': File exists\n`);
    return 1;
  }
  const parent = vfs.abs(link, state.cwd).replace(/\/[^/]*$/, '') || '/';
  const pn = vfs.stat(parent, '/');
  if (!pn) {
    ctx.err(`ln: failed to create ${sym ? 'symbolic' : 'hard'} link '${link}': No such file or directory\n`);
    return 1;
  }
  if (!allowed(ctx, pn, 2)) {
    ctx.err(`ln: failed to create ${sym ? 'symbolic' : 'hard'} link '${link}': Permission denied\n`);
    return 1;
  }
  if (sym) {
    if (ex) vfs.remove(link, state.cwd);
    vfs.symlink(vfs.abs(link, state.cwd), target);
    const n = vfs.stat(link, state.cwd, false);
    n.owner = state.user;
    n.group = state.user;
    return 0;
  }
  const src = vfs.stat(target, state.cwd);
  if (!src) {
    ctx.err(`ln: failed to access '${target}': No such file or directory\n`);
    return 1;
  }
  if (src.type === 'd') {
    ctx.err(`ln: ${target}: hard link not allowed for directory\n`);
    return 1;
  }
  vfs.put(link, state.cwd, src);
  return 0;
}

const inodeOf = (path) => {
  let h = 262144;
  for (const c of path) h = (h * 31 + c.charCodeAt(0)) % 1048576;
  return h + 262144;
};

function stampLong(d, tz) {
  const x = dateParts(d, tz);
  return `${x.year}-${p2(x.mo)}-${p2(x.day)} ${x.hh}:${x.mm}:${x.ss}.${String(d.getMilliseconds()).padStart(3, '0')}000000 ${tzOffset(d, tz).replace(':', '')}`;
}

export function stat(ctx, args) {
  const { vfs, state } = ctx;
  const fi = args.indexOf('-c') >= 0 ? args.indexOf('-c') : args.findIndex((a) => a.startsWith('--format='));
  const fmt = fi < 0 ? null : args[fi] === '-c' ? args[fi + 1] : args[fi].slice(9);
  const files = args.filter((a, i) => !a.startsWith('-') && !(fi >= 0 && args[fi] === '-c' && i === fi + 1));
  const deref = args.includes('-L');
  if (!files.length) {
    ctx.err("stat: missing operand\nTry 'stat --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const f of files) {
    const r = vfs.lookup(f, state.cwd, deref);
    if (!r) {
      ctx.err(`stat: cannot statx '${f}': No such file or directory\n`);
      st = 1;
      continue;
    }
    const n = r.node;
    if (!check(ctx, f, 0)) {
      ctx.err(`stat: cannot statx '${f}': Permission denied\n`);
      st = 1;
      continue;
    }
    const size = vfs.size(n);
    const blocks = n.type === 'l' ? 0 : Math.max(8, Math.ceil(size / 4096) * 8);
    const q = (x) => (/^[\w./,@%+=:-]+$/.test(x) ? x : `'${x}'`);
    const shown = n.type === 'l' ? `${q(f)} -> ${q(n.target)}` : q(f);
    const ukey = state.users[n.owner]?.uid ?? 0;
    const gkey = state.gids?.[n.group] ?? ukey;
    const mt = new Date(n.mtime);
    if (fmt) {
      ctx.out(
        fmt
          .replace(/%n/g, f)
          .replace(/%s/g, String(size))
          .replace(/%U/g, n.owner)
          .replace(/%G/g, n.group)
          .replace(/%u/g, String(ukey))
          .replace(/%g/g, String(gkey))
          .replace(/%a/g, (n.mode & 0o7777).toString(8))
          .replace(/%A/g, modeStr(n))
          .replace(/%F/g, SYM[n.type] + (n.type === 'f' && size === 0 ? ' empty file' : ''))
          .replace(/%Y/g, String(Math.floor(mt.getTime() / 1000)))
          .replace(/%y/g, stampLong(mt, state.tz))
          .replace(/%i/g, String(inodeOf(r.path))) + '\n',
      );
      continue;
    }
    const kind = SYM[n.type] + (n.type === 'f' && size === 0 ? ' empty file' : '');
    const when = stampLong(mt, state.tz);
    ctx.out(
      `  File: ${shown}\n  Size: ${String(size).padEnd(10)}\tBlocks: ${String(blocks).padEnd(10)} IO Block: 4096   ${kind}\nDevice: 252,0\tInode: ${String(inodeOf(r.path)).padEnd(10)} Links: ${vfs.nlink(n)}\nAccess: (${(n.mode & 0o7777).toString(8).padStart(4, '0')}/${modeStr(n)})  Uid: (${String(ukey).padStart(5)}/${n.owner.padStart(8)})   Gid: (${String(gkey).padStart(5)}/${n.group.padStart(8)})\nAccess: ${when}\nModify: ${when}\nChange: ${when}\n Birth: -\n`,
    );
  }
  return st;
}

function describe(ctx, n, f) {
  if (n.type === 'd') return 'directory';
  if (n.type === 'l') return `symbolic link to ${n.target}`;
  const c = n.content;
  if (c === '') return 'empty';
  if (c.startsWith('\x7fELF')) return 'ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked, interpreter /lib64/ld-linux-x86-64.so.2, BuildID[sha1]=3a5f0c7d9e1b2a4c6d8e0f1a3b5c7d9e1f2a4b6c, for GNU/Linux 3.2.0, stripped';
  if (c.startsWith('\x1f\x8b')) return 'gzip compressed data, from Unix';
  if (c.startsWith('ustar\0')) return 'POSIX tar archive (GNU)';
  if (c.startsWith('#!')) {
    const sh = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(c);
    const prog = (sh[2] ?? sh[1]).split('/').pop();
    const name = prog === 'bash' ? 'Bourne-Again shell script' : prog === 'sh' ? 'POSIX shell script' : prog.startsWith('python') ? 'Python script' : `${prog} script`;
    return `${name}, ${/[^\x00-\x7f]/.test(c) ? 'Unicode text, UTF-8 text' : 'ASCII text'} executable`;
  }
  if (f.endsWith('.sh')) return 'ASCII text';
  const nonAscii = /[^\x00-\x7f]/.test(c);
  const long = c.split('\n').some((l) => l.length > 300) ? ', with very long lines (' + Math.max(...c.split('\n').map((l) => l.length)) + ')' : '';
  return `${nonAscii ? 'Unicode text, UTF-8 text' : 'ASCII text'}${long}`;
}

export function file(ctx, args) {
  const brief = args.includes('-b') || args.includes('--brief');
  const mime = args.includes('-i') || args.includes('--mime');
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err('Usage: file [-bchi...] [--apple] [--extension] [--mime-encoding] [--mime-type]\n            [-e testname] [-F separator] [-f namefile] [-m magicfiles] file ...\n       file -C [-m magicfile]\nTry `file --help\' for more information.\n');
    return 1;
  }
  for (const f of files) {
    const n = ctx.vfs.stat(f, ctx.state.cwd, false);
    let d;
    if (!n) d = 'cannot open `' + f + "' (No such file or directory)";
    else if (!check(ctx, f, 4) && n.type !== 'd') d = 'cannot open `' + f + "' (Permission denied)";
    else if (mime) {
      d = n.type === 'd' ? 'inode/directory; charset=binary' : n.type === 'l' ? 'inode/symlink; charset=binary' : n.content === '' ? 'inode/x-empty; charset=binary' : n.content.startsWith('\x7fELF') ? 'application/x-pie-executable; charset=binary' : 'text/plain; charset=us-ascii';
    } else d = describe(ctx, n, f);
    ctx.out(brief ? `${d}\n` : `${f}: ${d}\n`);
  }
  return 0;
}

export function rmdir(ctx, args) {
  const { vfs, state } = ctx;
  const parents = args.includes('-p') || args.includes('--parents');
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err("rmdir: missing operand\nTry 'rmdir --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const f of files) {
    const n = vfs.stat(f, state.cwd, false);
    if (!n) {
      ctx.err(`rmdir: failed to remove '${f}': No such file or directory\n`);
      st = 1;
    } else if (n.type !== 'd') {
      ctx.err(`rmdir: failed to remove '${f}': Not a directory\n`);
      st = 1;
    } else if (Object.keys(n.children).length) {
      ctx.err(`rmdir: failed to remove '${f}': Directory not empty\n`);
      st = 1;
    } else {
      const abs = vfs.abs(f, state.cwd);
      const parent = vfs.stat(abs.replace(/\/[^/]*$/, '') || '/', '/');
      if (!allowed(ctx, parent, 2)) {
        ctx.err(`rmdir: failed to remove '${f}': Permission denied\n`);
        st = 1;
        continue;
      }
      if (abs === state.cwd) {
        vfs.remove(f, state.cwd);
        continue;
      }
      vfs.remove(f, state.cwd);
      if (parents) {
        let cur = abs.replace(/\/[^/]*$/, '');
        while (cur && cur !== '/') {
          const d = vfs.stat(cur, '/');
          if (!d || Object.keys(d.children).length) break;
          vfs.remove(cur, '/');
          cur = cur.replace(/\/[^/]*$/, '');
        }
      }
    }
  }
  return st;
}

function walkEntries(ctx, path, shown, out) {
  const n = ctx.vfs.stat(path, '/', false);
  out.push({ path: shown, node: n });
  if (n.type === 'd') for (const k of Object.keys(n.children).sort()) walkEntries(ctx, `${path.replace(/\/$/, '')}/${k}`, `${shown.replace(/\/$/, '')}/${k}`, out);
}

function packTar(entries, gz) {
  const data = entries.map((e) => ({ p: e.path, t: e.node.type, m: e.node.mode, o: e.node.owner, g: e.node.group, c: e.node.content ?? null, l: e.node.target ?? null, mt: new Date(e.node.mtime).getTime() }));
  return `${gz ? '\x1f\x8b\b\0' : 'ustar\0'}${JSON.stringify(data)}`;
}

function unpackTar(content) {
  const body = content.startsWith('ustar\0') ? content.slice(6) : content.startsWith('\x1f\x8b\b\0') ? content.slice(4) : null;
  if (body === null) return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export function tar(ctx, args) {
  const { vfs, state } = ctx;
  let flags = '';
  const rest = [];
  let archive = null;
  let dir = null;
  const list = [...args];
  if (list[0] && !list[0].startsWith('-') && /^[cxtzvfjJCpP]+$/.test(list[0])) list[0] = `-${list[0]}`;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a === '-C' || a === '--directory') dir = list[++i];
    else if (a === '-f' || a === '--file') archive = list[++i];
    else if (a.startsWith('--file=')) archive = a.slice(7);
    else if (a.startsWith('--') && a.length > 2) {
      const map = { create: 'c', extract: 'x', list: 't', verbose: 'v', gzip: 'z', 'strip-components': '' };
      flags += map[a.slice(2).split('=')[0]] ?? '';
    } else if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (c === 'f') archive = a.slice(j + 1) || list[++i];
        else if (c === 'C') dir = a.slice(j + 1) || list[++i];
        else flags += c;
        if (c === 'f' || c === 'C') break;
      }
    } else rest.push(a);
  }
  const mode = ['c', 'x', 't'].filter((m) => flags.includes(m));
  if (mode.length !== 1) {
    ctx.err(mode.length ? "tar: You may not specify more than one '-Acdtrux', '--delete' or  '--test-label' option\nTry 'tar --help' or 'tar --usage' for more information.\n" : "tar: You must specify one of the '-Acdtrux', '--delete' or  '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.\n");
    return 2;
  }
  if (!archive) {
    ctx.err('tar: Refusing to read archive contents from terminal (missing -f option?)\ntar: Error is not recoverable: exiting now\n');
    return 2;
  }
  const verbose = flags.includes('v');
  const base = dir ?? state.cwd;
  if (flags.includes('c')) {
    if (!rest.length) {
      ctx.err('tar: Cowardly refusing to create an empty archive\nTry \'tar --help\' or \'tar --usage\' for more information.\n');
      return 2;
    }
    const entries = [];
    let st = 0;
    for (const r of rest) {
      const n = vfs.stat(r, base, false);
      if (!n) {
        ctx.err(`tar: ${r}: Cannot stat: No such file or directory\n`);
        st = 2;
        continue;
      }
      const t = [];
      walkEntries(ctx, vfs.abs(r, base), r.replace(/^\//, '') + (n.type === 'd' && !r.endsWith('/') ? '/' : ''), t);
      for (const e of t) {
        if (!check(ctx, e.path, 4) && e.node.type === 'f') {
          ctx.err(`tar: ${e.path}: Cannot open: Permission denied\n`);
          st = 2;
          continue;
        }
        entries.push({ path: e.node.type === 'd' && !e.path.endsWith('/') ? `${e.path}/` : e.path, node: e.node });
        if (verbose) ctx.out(`${entries[entries.length - 1].path}\n`);
      }
    }
    if (rest.some((r) => r.startsWith('/'))) ctx.err("tar: Removing leading `/' from member names\n");
    vfs.writeFile(archive, state.cwd, packTar(entries, flags.includes('z') || flags.includes('j') || flags.includes('J')), { owner: state.user, group: state.user });
    return st;
  }
  const node = vfs.stat(archive, state.cwd);
  if (!node) {
    ctx.err(`tar: ${archive}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n`);
    return 2;
  }
  const entries = unpackTar(node.content);
  if (!entries) {
    ctx.err('\ntar: This does not look like a tar archive\ntar: Skipping to next header\ntar: Exiting with failure status due to previous errors\n'.replace(/^\n/, ''));
    return 2;
  }
  if (flags.includes('t')) {
    for (const e of entries) {
      if (verbose) {
        const n = { type: e.t, mode: e.m };
        const d = new Date(e.mt);
        const x = dateParts(d, state.tz);
        ctx.out(`${modeStr(n)} ${e.o}/${e.g} ${String(e.c ? new TextEncoder().encode(e.c).length : 0).padStart(8)} ${x.year}-${p2(x.mo)}-${p2(x.day)} ${x.hh}:${x.mm} ${e.p}${e.l ? ` -> ${e.l}` : ''}\n`);
      } else ctx.out(`${e.p}\n`);
    }
    return 0;
  }
  const destDir = vfs.stat(base, '/');
  if (!destDir || (!allowed(ctx, destDir, 2) && !isRoot(ctx))) {
    ctx.err(`tar: ${entries[0]?.p ?? ''}: Cannot open: Permission denied\ntar: Exiting with failure status due to previous errors\n`);
    return 2;
  }
  for (const e of entries) {
    const target = vfs.abs(e.p, base);
    if (verbose) ctx.out(`${e.p}\n`);
    const own = isRoot(ctx) ? { owner: e.o, group: e.g } : { owner: state.user, group: state.user };
    if (e.t === 'd') vfs.mkdirp(target, '/', { ...own, mode: e.m });
    else if (e.t === 'l') vfs.symlink(target, e.l);
    else {
      vfs.mkdirp(target.replace(/\/[^/]*$/, '') || '/', '/', { owner: state.user, group: state.user });
      vfs.writeFile(target, '/', e.c ?? '', { ...own, mode: e.m });
    }
  }
  return 0;
}

export function gzip(ctx, args) {
  const { vfs, state } = ctx;
  const letters = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).flatMap((a) => [...a.slice(1)]);
  const dec = letters.includes('d') || args.includes('--decompress');
  const keep = letters.includes('k') || args.includes('--keep');
  const toOut = letters.includes('c') || args.includes('--stdout');
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err('gzip: compressed data not written to a terminal. Use -f to force compression.\nFor help, type: gzip -h\n');
    return 1;
  }
  let st = 0;
  for (const f of files) {
    const n = vfs.stat(f, state.cwd);
    if (!n) {
      ctx.err(`gzip: ${f}: No such file or directory\n`);
      st = 1;
      continue;
    }
    if (n.type === 'd') {
      ctx.err(`gzip: ${f} is a directory -- ignored\n`);
      st = 1;
      continue;
    }
    if (!check(ctx, f, 4)) {
      ctx.err(`gzip: ${f}: Permission denied\n`);
      st = 1;
      continue;
    }
    if (dec) {
      if (!f.endsWith('.gz') || !n.content.startsWith('\x1f\x8b\b\0')) {
        ctx.err(f.endsWith('.gz') ? `gzip: ${f}: not in gzip format\n` : `gzip: ${f}: unknown suffix -- ignored\n`);
        st = 1;
        continue;
      }
      const body = n.content.slice(4);
      const inner = body.startsWith('{"name"') ? JSON.parse(body) : null;
      const data = inner ? inner.data : body;
      if (toOut) ctx.out(data);
      else {
        vfs.writeFile(f.slice(0, -3), state.cwd, data, { owner: n.owner, group: n.group, mode: n.mode });
        if (!keep) vfs.remove(f, state.cwd);
      }
    } else {
      if (f.endsWith('.gz')) {
        ctx.err(`gzip: ${f} already has .gz suffix -- unchanged\n`);
        st = 2;
        continue;
      }
      const packed = `\x1f\x8b\b\0${JSON.stringify({ name: f.split('/').pop(), data: n.content })}`;
      if (toOut) ctx.out(packed);
      else {
        vfs.writeFile(`${f}.gz`, state.cwd, packed, { owner: n.owner, group: n.group, mode: n.mode });
        if (!keep) vfs.remove(f, state.cwd);
      }
    }
  }
  return st;
}

export const gunzip = (ctx, args) => gzip(ctx, ['-d', ...args]);
export const zcat = (ctx, args) => gzip(ctx, ['-dc', ...args]);

let tmpSeq = 0;

export function mktemp(ctx, args) {
  const dir = args.includes('-d');
  const tmpdirFlag = args.find((a) => a === '-t');
  const tpl = args.find((a) => !a.startsWith('-')) ?? 'tmp.XXXXXXXXXX';
  const alpha = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  tmpSeq++;
  const fill = (s) => s.replace(/X+$/, (m) => [...m].map((_, i) => alpha[(tmpSeq * 7 + i * 13 + i * i) % alpha.length]).join(''));
  if (!/XXX$/.test(tpl)) {
    ctx.err(`mktemp: too few X's in template '${tpl}'\n`);
    return 1;
  }
  const path = tpl.startsWith('/') ? fill(tpl) : tmpdirFlag || !tpl.includes('/') ? `/tmp/${fill(tpl)}` : fill(tpl);
  if (dir) ctx.vfs.mkdir(path, '/', { owner: ctx.state.user, group: ctx.state.user, mode: 0o700 });
  else ctx.vfs.writeFile(path, '/', '', { owner: ctx.state.user, group: ctx.state.user, mode: 0o600 });
  ctx.out(path + '\n');
  return 0;
}

export function crontab(ctx, args) {
  const { state, vfs } = ctx;
  const ui = args.indexOf('-u');
  const user = ui >= 0 ? args[ui + 1] : state.user;
  if (ui >= 0 && user !== state.user && !isRoot(ctx)) {
    ctx.err(`must be privileged to use -u\n`);
    return 1;
  }
  if (!state.users[user]) {
    ctx.err(`crontab: user \`${user}' unknown\n`);
    return 1;
  }
  const tabs = state.os.crontabs;
  const rest = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-u');
  if (args.includes('-l')) {
    if (tabs[user] === undefined) {
      ctx.err(`no crontab for ${user}\n`);
      return 1;
    }
    ctx.out(tabs[user]);
    return 0;
  }
  if (args.includes('-r')) {
    if (tabs[user] === undefined) {
      ctx.err(`no crontab for ${user}\n`);
      return 1;
    }
    delete tabs[user];
    return 0;
  }
  if (args.includes('-e')) {
    ctx.err('crontab: 이 시뮬레이터는 편집기를 열 수 없습니다. 파일에 작업을 적고 "crontab 파일명"으로 등록하세요.\n');
    return 1;
  }
  if (rest.length) {
    const n = vfs.stat(rest[0], state.cwd);
    if (!n) {
      ctx.err(`${rest[0]}: No such file or directory\n`);
      return 1;
    }
    if (!check(ctx, rest[0], 4)) {
      ctx.err(`${rest[0]}: Permission denied\n`);
      return 1;
    }
    const bad = n.content.split('\n').findIndex((l) => l.trim() && !l.startsWith('#') && !/^(@\w+|(\S+\s+){4}\S+)\s+\S/.test(l) && !/^\w+=/.test(l));
    if (bad >= 0) {
      ctx.err(`"${rest[0]}":${bad + 1}: bad minute\nerrors in crontab file, can't install.\ncrontab: errors in crontab file, can't install.\n`);
      return 1;
    }
    tabs[user] = n.content;
    return 0;
  }
  if (ctx.stdin) {
    tabs[user] = ctx.stdin;
    return 0;
  }
  ctx.err('usage:\tcrontab [-u user] file\n\tcrontab [-u user] [-i] {-e | -l | -r}\n\t\t(default operation is replace, per 1003.2)\n\t-e\t(edit user\'s crontab)\n\t-l\t(list user\'s crontab)\n\t-r\t(delete user\'s crontab)\n\t-i\t(prompt before deleting user\'s crontab)\n');
  return 1;
}
