import { FsError } from '../../vfs.js';
import { coreCommands as core } from '../../commands/index.js';
import { lsDate, modeString, columns } from '../../commands/util.js';
import { getopts, badOpt, wrap, pad, lpad } from './lib.js';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const msg = (e) => (e instanceof FsError ? e.message : null);

function readText(ctx, f) {
  return f === '-' ? ctx.stdin : ctx.vfs.readFile(f, ctx.state.cwd);
}

// ---- ls ----
const entriesOf = (node) => Object.entries(node.children).map(([name, n]) => ({ name, node: n }));
const dirSize = (node) => Object.keys(node.children).length + 2;
const sizeOf = (ctx, n) => (n.type === 'd' ? dirSize(n) : ctx.vfs.size(n));
const blocksOf = (ctx, n) => (n.type === 'l' ? 0 : n.type === 'd' ? 2 : Math.ceil(ctx.vfs.size(n) / 512));

function human(n) {
  if (n < 1024) return String(n);
  let v = n / 1024;
  for (const u of ['K', 'M', 'G', 'T']) {
    if (v < 1024 || u === 'T') return (v < 10 ? v.toFixed(1) : String(Math.round(v))) + u;
    v /= 1024;
  }
  return String(n);
}

function suffix(n, flags) {
  if (!flags.has('F') && !flags.has('p')) return '';
  if (n.type === 'd') return '/';
  if (flags.has('p')) return '';
  if (n.type === 'l') return '@';
  return n.mode & 0o111 ? '*' : '';
}

function lsLine(ctx, e, flags, widths) {
  const n = e.node;
  const acl = n.acl?.length ? '+' : ' ';
  const sz = flags.has('h') ? human(sizeOf(ctx, n)) : String(sizeOf(ctx, n));
  const owner = flags.has('n') ? String(ctx.state.users[n.owner]?.uid ?? n.owner) : n.owner;
  const group = flags.has('n') ? String(ctx.state.gids[n.group] ?? n.group) : n.group;
  const link = n.type === 'l' ? ` -> ${n.target}` : '';
  return `${modeString(n, false)}${acl}${lpad(ctx.vfs.nlink(n), widths.nl)} ${pad(owner, widths.o)} ${pad(group, widths.g)} ${lpad(sz, widths.s)} ${lsDate(n.mtime, ctx.vfs.now(), ctx.state.tz)} ${e.name}${suffix(n, flags)}${link}\n`;
}

function renderList(ctx, list, flags) {
  if (flags.has('l') || flags.has('n')) {
    const sz = (e) => (flags.has('h') ? human(sizeOf(ctx, e.node)) : String(sizeOf(ctx, e.node)));
    const widths = {
      nl: Math.max(2, ...list.map((e) => String(ctx.vfs.nlink(e.node)).length)),
      o: Math.max(8, ...list.map((e) => String(e.node.owner).length)),
      g: Math.max(8, ...list.map((e) => String(e.node.group).length)),
      s: Math.max(7, ...list.map((e) => sz(e).length)),
    };
    return list.map((e) => lsLine(ctx, e, flags, widths)).join('');
  }
  const names = list.map((e) => e.name + suffix(e.node, flags));
  if (!ctx.isTty || flags.has('1')) return names.map((n) => n + '\n').join('');
  return columns(names.map((t) => ({ text: t, len: t.length })), ctx.cols);
}

function sortList(list, flags) {
  list.sort((a, b) => cmp(a.name, b.name));
  if (flags.has('t')) list.sort((a, b) => b.node.mtime - a.node.mtime);
  if (flags.has('r')) list.reverse();
  return list;
}

export function ls(ctx, args) {
  const p = getopts(args, 'aAdFRrtlh1npCL');
  if (p.bad) return badOpt(ctx, 'ls', 'ls [-aAbcCdeEfFghHilLmnopqrRsStuUvVx1@/%] [file ...]', p.bad);
  const { flags } = p;
  const paths = p.rest.length ? p.rest : ['.'];
  const files = [];
  const dirs = [];
  let status = 0;
  for (const path of paths) {
    const r = ctx.vfs.lookup(path, ctx.state.cwd, !(flags.has('l') && !path.endsWith('/') && !flags.has('L')));
    if (!r) {
      ctx.err(`ls: cannot access ${path}: No such file or directory\n`);
      status = 2;
    } else if (r.node.type === 'd' && !flags.has('d')) dirs.push({ path, abs: r.path, node: r.node });
    else files.push({ name: path, node: r.node });
  }
  files.sort((a, b) => cmp(a.name, b.name));
  let first = true;
  if (files.length) {
    ctx.out(renderList(ctx, files, flags));
    first = false;
  }
  dirs.sort((a, b) => cmp(a.path, b.path));
  const showDir = (d, header) => {
    let list = entriesOf(d.node);
    if (flags.has('a')) list.push({ name: '.', node: d.node }, { name: '..', node: ctx.vfs.stat(d.abs + '/..', '/') ?? d.node });
    if (!flags.has('a') && !flags.has('A')) list = list.filter((e) => !e.name.startsWith('.'));
    sortList(list, flags);
    if (!first) ctx.out('\n');
    if (header) ctx.out(`${d.path}:\n`);
    if (flags.has('l') || flags.has('n')) ctx.out(`total ${list.reduce((a, e) => a + blocksOf(ctx, e.node), 0)}\n`);
    ctx.out(renderList(ctx, list, flags));
    first = false;
    if (flags.has('R')) {
      for (const e of list) {
        if (e.node.type === 'd' && e.name !== '.' && e.name !== '..') showDir({ path: `${d.path.replace(/\/$/, '')}/${e.name}`, abs: `${d.abs}/${e.name}`, node: e.node }, true);
      }
    }
  };
  for (const d of dirs) showDir(d, paths.length > 1 || flags.has('R'));
  return status;
}

// ---- cat ----
export function cat(ctx, args) {
  const p = getopts(args, 'nbsuvet');
  if (p.bad) return badOpt(ctx, 'cat', 'cat [ -nbsuvet ] [ - ] [ file ] ...', p.bad, 2);
  const f = p.flags;
  let status = 0;
  let n = 0;
  let prevBlank = false;
  const emit = (text) => {
    if (!f.has('n') && !f.has('b') && !f.has('s') && !f.has('e') && !f.has('t')) return ctx.out(text);
    const lines = text.split('\n');
    const tail = lines.pop();
    const outLines = [];
    const each = (l, nl) => {
      const blank = l === '';
      if (f.has('s') && blank && prevBlank) return;
      prevBlank = blank;
      let s = l;
      if (f.has('t')) s = s.replace(/\t/g, '^I');
      if (f.has('e') && nl) s += '$';
      if (f.has('b') ? !blank : f.has('n')) s = `${lpad(++n, 6)}\t${s}`;
      outLines.push(s + (nl ? '\n' : ''));
    };
    for (const l of lines) each(l, true);
    if (tail) each(tail, false);
    ctx.out(outLines.join(''));
  };
  for (const file of p.rest.length ? p.rest : ['-']) {
    try {
      emit(readText(ctx, file));
    } catch (e) {
      const m = msg(e);
      if (!m) throw e;
      ctx.err(e.code === 'EISDIR' ? `cat: input/output error\n` : `cat: cannot open ${file}: ${m}\n`);
      status = 2;
    }
  }
  return status;
}

// ---- 공통 명령을 감싼 것 ----
export const rm = wrap('rm', {
  opts: 'fiRr',
  usage: 'rm [-fiRr] file ...',
  tr: [
    [/rm: cannot remove '(.*)': No such file or directory/, 'rm: $1: No such file or directory'],
    [/rm: cannot remove '(.*)': Is a directory/, 'rm: $1 is a directory'],
    [/rm: refusing to remove '\.' or '\.\.' directory: skipping '(.*)'/, 'rm: cannot remove . or ..'],
    [/rm: it is dangerous to operate recursively on '\/'\nrm: use --no-preserve-root to override this failsafe/, 'rm of / is not allowed'],
    [/rm: missing operand/, 'usage: rm [-fiRr] file ...'],
  ],
  ask: [
    [/rm: remove (?:regular (?:empty )?file|symbolic link|directory) '(.*)'\? /, 'rm: remove $1: (yes/no)? '],
    [/rm: descend into directory '(.*)'\? /, 'rm: examine files in directory $1: (yes/no)? '],
  ],
}, (c, a) => core.rm(c, a));

const CP_USAGE = 'Usage: cp [-f] [-i] [-p] [-@] f1 f2\n       cp [-f] [-i] [-p] [-@] f1 ... fn d1\n       cp [-r|-R] [-H|-L|-P] [-f] [-i] [-p] [-@] d1 d2';
const cpTr = (name) => [
  [new RegExp(`${name}: cannot stat '(.*)': No such file or directory`), `${name}: cannot access $1`],
  [/cp: -r not specified; omitting directory '(.*)'/, 'cp: $1: is a directory (-r 옵션 필요)'],
  [new RegExp(`${name}: '(.*)' and '(.*)' are the same file`), `${name}: $1 and $2 are identical (not copied).`],
  [new RegExp(`${name}: target '(.*)' is not a directory`), `${name}: $1: Not a directory`],
  [new RegExp(`${name}: missing (?:file operand|destination file operand after '.*')`), name === 'cp' ? CP_USAGE : 'Usage: mv [-f] [-i] [-@] f1 f2\n       mv [-f] [-i] [-@] f1 ... fn d1\n       mv [-f] [-i] [-@] d1 d2'],
];
const cpAsk = (name) => [[new RegExp(`${name}: overwrite '(.*)'\\? `), `${name}: overwrite $1 (y/n)? `]];

export const cp = wrap('cp', { opts: 'rRifpHLP', strip: 'pHLP', usage: CP_USAGE, tr: cpTr('cp'), ask: cpAsk('cp') }, (c, a) => core.cp(c, a));
export const mv = wrap('mv', { opts: 'fi', usage: 'mv [-f] [-i] f1 f2', tr: cpTr('mv'), ask: cpAsk('mv') }, (c, a) => core.mv(c, a));

export const mkdir = wrap('mkdir', {
  opts: 'p',
  valued: 'm',
  usage: 'mkdir [-m mode] [-p] dirname ...',
  tr: [
    [/mkdir: cannot create directory ‘(.*)’: (.*)\n/g, 'mkdir: Failed to make directory "$1"; $2\n'],
    [/mkdir: missing operand\n/, 'Usage: mkdir [-m mode] [-p] dirname ...\n'],
  ],
}, async (c, a, p) => {
  const st = await core.mkdir(c, a);
  if (p.vals.m && /^[0-7]{3,4}$/.test(p.vals.m)) {
    for (const d of p.rest) {
      const n = c.vfs.stat(d, c.state.cwd);
      if (n) n.mode = parseInt(p.vals.m, 8);
    }
  }
  return st;
});

export function rmdir(ctx, args) {
  const p = getopts(args, 'ps');
  if (p.bad) return badOpt(ctx, 'rmdir', 'rmdir [-ps] dirname ...', p.bad);
  if (!p.rest.length) {
    ctx.err('usage: rmdir [-ps] dirname ...\n');
    return 2;
  }
  let status = 0;
  for (const d of p.rest) {
    const r = ctx.vfs.lookup(d, ctx.state.cwd, false);
    let err = null;
    if (!r) err = 'No such file or directory';
    else if (r.node.type !== 'd') err = 'Not a directory';
    else if (Object.keys(r.node.children).length) err = 'Directory not empty';
    if (err) {
      if (!p.flags.has('s')) ctx.err(`rmdir: ${d}: ${err}\n`);
      status = 2;
    } else ctx.vfs.remove(r.path, '/');
  }
  return status;
}

export function touch(ctx, args) {
  const p = getopts(args, 'acm', 'rt');
  if (p.bad) return badOpt(ctx, 'touch', 'touch [-acm] [-r ref_file | -t [[CC]YY]MMDDhhmm[.SS]] file...', p.bad);
  if (!p.rest.length) {
    ctx.err('usage: touch [-acm] [-r ref_file | -t [[CC]YY]MMDDhhmm[.SS]] file...\n');
    return 2;
  }
  let status = 0;
  for (const f of p.rest) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (n) n.mtime = ctx.vfs.now();
    else if (!p.flags.has('c')) {
      try {
        ctx.vfs.writeFile(f, ctx.state.cwd, '', { owner: ctx.state.user, group: ctx.state.user === 'root' ? 'root' : 'staff' });
      } catch (e) {
        if (!msg(e)) throw e;
        ctx.err(`touch: ${f} cannot create\n`);
        status = 1;
      }
    }
  }
  return status;
}

// ---- ACL (NFSv4 스타일). node.acl에 항목 문자열을 둔다 ----
function aclChange(ctx, spec, nodes) {
  const m = /^A(\d*)([+=-])(.*)$/.exec(spec);
  for (const n of nodes) {
    n.acl ??= [];
    if (m[2] === '=') n.acl = m[3] ? m[3].split(',') : [];
    else if (m[2] === '+') n.acl.push(...m[3].split(','));
    else n.acl = n.acl.filter((e) => !m[3].split(',').includes(e));
  }
}

function collect(ctx, path, rec) {
  const r = ctx.vfs.lookup(path, ctx.state.cwd);
  if (!r) return null;
  const out = [r.node];
  if (rec && r.node.type === 'd') for (const k of Object.keys(r.node.children)) out.push(...(collect(ctx, `${r.path}/${k}`, true) ?? []));
  return out;
}

export const chmod = wrap('chmod', {
  opts: 'Rf',
  usage: 'chmod [-fR] <absolute-mode> file ...',
  tr: [
    [/chmod: cannot access '(.*)': No such file or directory/, "chmod: WARNING: can't access $1"],
    [/chmod: invalid mode: ‘(.*)’/, 'chmod: invalid mode: $1'],
    [/chmod: changing permissions of '(.*)': Operation not permitted/, 'chmod: $1: Not owner'],
    [/chmod: missing operand after '.*'/, 'Usage: chmod [-fR] <absolute-mode> file ...'],
    [/chmod: missing operand/, 'Usage: chmod [-fR] <absolute-mode> file ...'],
  ],
}, (c, a, p) => {
  const [spec, ...files] = p.rest;
  if (spec && /^A\d*[+=-]/.test(spec) && files.length) {
    let status = 0;
    for (const f of files) {
      const nodes = collect(c, f, p.flags.has('R'));
      if (!nodes) {
        c.err(`chmod: WARNING: can't access ${f}\n`);
        status = 2;
      } else aclChange(c, spec, nodes);
    }
    return status;
  }
  return core.chmod(c, a);
});

export const chown = wrap('chown', {
  opts: 'RhfHLP',
  strip: 'hfHLP',
  usage: 'chown [-fhR] owner[:group] file...',
  tr: [
    [/chown: invalid user: ‘([^:.]*)[^’]*’/, 'chown: unknown user id $1'],
    [/chown: invalid group: ‘[^:.]*[:.]([^’]*)’/, 'chown: unknown group id $1'],
    [/chown: cannot access '(.*)': No such file or directory/, 'chown: $1: No such file or directory'],
    [/chown: changing ownership of '(.*)': Operation not permitted/, 'chown: $1: Not owner'],
    [/chown: missing operand( after '.*')?/, 'Usage: chown [-fhR] owner[:group] file...'],
  ],
}, (c, a) => core.chown(c, a));

export function chgrp(ctx, args) {
  const p = getopts(args, 'Rfh');
  if (p.bad) return badOpt(ctx, 'chgrp', 'chgrp [-fhR] group file...', p.bad);
  if (p.rest.length < 2) {
    ctx.err('Usage: chgrp [-fhR] group file...\n');
    return 2;
  }
  const [g, ...files] = p.rest;
  if (!ctx.state.groups.includes(g)) {
    ctx.err(`chgrp: unknown group: ${g}\n`);
    return 2;
  }
  let status = 0;
  for (const f of files) {
    const nodes = collect(ctx, f, p.flags.has('R'));
    if (!nodes) {
      ctx.err(`chgrp: ${f}: No such file or directory\n`);
      status = 2;
    } else for (const n of nodes) n.group = g;
  }
  return status;
}

export function ln(ctx, args) {
  const p = getopts(args, 'sf');
  if (p.bad) return badOpt(ctx, 'ln', 'ln [-fs] [-L|-P] file1 file2', p.bad);
  if (p.rest.length < 2) {
    ctx.err('Usage: ln [-f] [-n] [-s] f1\n       ln [-f] [-n] [-s] f1 f2\n       ln [-f] [-n] [-s] f1 ... fn d1\n');
    return 2;
  }
  if (!p.flags.has('s')) {
    ctx.err('ln: 이 시뮬레이터는 하드 링크를 지원하지 않습니다. 심볼릭 링크는 ln -s 를 사용하세요\n');
    return 1;
  }
  const [target, link] = p.rest;
  let dest = link;
  const d = ctx.vfs.stat(link, ctx.state.cwd);
  if (d?.type === 'd') dest = `${link.replace(/\/$/, '')}/${target.slice(target.lastIndexOf('/') + 1)}`;
  else if (d && !p.flags.has('f')) {
    ctx.err(`ln: ${link} exists\n`);
    return 2;
  }
  try {
    const abs = ctx.vfs.abs(dest, ctx.state.cwd);
    if (d && d.type !== 'd') ctx.vfs.remove(abs, '/');
    ctx.vfs.symlink(abs, target);
  } catch (e) {
    if (!msg(e)) throw e;
    ctx.err(`ln: cannot create ${dest}: ${e.message}\n`);
    return 2;
  }
  return 0;
}

// ---- 텍스트 ----
export const head = wrap('head', {
  valued: 'n',
  digits: true,
  usage: 'head [-n number | -number] [file...]',
  tr: [[/head: (.*): No such file or directory/, 'head: cannot open $1']],
}, (c, a) => core.head(c, a));

export const tail = wrap('tail', {
  opts: 'f',
  valued: 'n',
  digits: true,
  usage: 'tail [+/-[n][lbc][f]] [file]\n       tail [-f|-F] [-c number | -n number] [file...]',
  strip: 'f',
  tr: [[/tail: (.*): No such file or directory/, 'tail: cannot open input']],
}, (c, a) => core.tail(c, a));

export function wc(ctx, args) {
  const p = getopts(args, 'lwcmC');
  if (p.bad) return badOpt(ctx, 'wc', 'wc [-c | -m | -C] [-lw] [file ...]', p.bad);
  const f = p.flags;
  const cols = [];
  if (!f.size || f.has('l')) cols.push('l');
  if (!f.size || f.has('w')) cols.push('w');
  if (!f.size || f.has('c') || f.has('m') || f.has('C')) cols.push('c');
  const rows = [];
  let status = 0;
  for (const file of p.rest.length ? p.rest : ['-']) {
    try {
      const t = readText(ctx, file);
      rows.push({ name: file === '-' ? '' : file, l: (t.match(/\n/g) || []).length, w: t.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(t).length });
    } catch (e) {
      if (!msg(e)) throw e;
      ctx.err(`wc: cannot open ${file}\n`);
      status = 2;
    }
  }
  if (rows.length > 1) rows.push({ name: 'total', ...Object.fromEntries(['l', 'w', 'c'].map((k) => [k, rows.reduce((a, r) => a + r[k], 0)])) });
  for (const r of rows) ctx.out(cols.map((k) => lpad(r[k], 7)).join('') + (r.name ? ` ${r.name}` : '') + '\n');
  return status;
}

const grepWrap = (name, extra, usage) =>
  wrap(name, {
    opts: 'ivncEFlhqs',
    valued: 'e',
    strip: 'qs',
    unsup: 'wxbf',
    usage,
    tr: [
      [/grep: (.*): No such file or directory/, "grep: can't open $1"],
      [/Usage: grep \[OPTION\]\.\.\. PATTERNS \[FILE\]\.\.\.\n/, 'Usage: grep [-c|-l|-q] [-bhinsvwx] pattern_list [file ...]\n'],
    ],
  }, (c, a, p) => core.grep({ ...c, out: p.flags.has('q') ? () => {} : c.out, err: p.flags.has('s') ? () => {} : c.err }, [...extra, ...a]));

export const grep = grepWrap('grep', [], 'grep [-c|-l|-q] [-bhinsvwx] pattern_list [file ...]');
export const egrep = grepWrap('egrep', ['-E'], 'egrep [-bchilnsv] pattern_list [file ...]');
export const fgrep = grepWrap('fgrep', ['-F'], 'fgrep [-bchilnsvx] string [file ...]');

export const find = (ctx, args) => {
  const usage = 'find: [-E] [path...] [operand_expression...]\n';
  if (!args.length) {
    ctx.err(usage);
    return 1;
  }
  if (args.includes('-maxdepth')) {
    ctx.err(`find: bad option -maxdepth\n${usage}`);
    return 1;
  }
  const rules = [
    [/find: unknown predicate `(.*)'\n/, `find: bad option $1\n${usage}`],
    [/find: ‘(.*)’: No such file or directory/, 'find: cannot read dir $1: No such file or directory'],
  ];
  return core.find({ ...ctx, err: (s) => ctx.err(rules.reduce((acc, [re, to]) => acc.replace(re, to), s)) }, args.filter((x) => x !== '-print'));
};

function lineOf(t) {
  const l = t.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

export function more(ctx, args) {
  const p = getopts(args, 'cdflrsuw');
  if (p.bad) return badOpt(ctx, 'more', 'more [-cdflrsuw] [-lines] [+linenumber | +/pattern] [file ...]', p.bad);
  let status = 0;
  for (const f of p.rest.length ? p.rest : ['-']) {
    try {
      ctx.out(readText(ctx, f));
    } catch (e) {
      if (!msg(e)) throw e;
      ctx.err(`more: cannot open ${f}\n`);
      status = 1;
    }
  }
  return status;
}

export function less(ctx, args) {
  const p = getopts(args, 'eEfFgGiImMnNqQrsSuUVwX');
  if (p.bad) return badOpt(ctx, 'less', 'less [options] file ...', p.bad, 1);
  return more(ctx, p.rest);
}

export function sort(ctx, args) {
  const p = getopts(args, 'rnuf', 'tk');
  if (p.bad) return badOpt(ctx, 'sort', 'sort [-cmu] [-o output] [-T directory] [-y [kmem]] [-z recsz] [-dfiMnr] [-b] [-t char] [-k keydef] [+pos1 [-pos2]] [file...]', p.bad);
  const lines = [];
  let status = 0;
  for (const f of p.rest.length ? p.rest : ['-']) {
    try {
      lines.push(...lineOf(readText(ctx, f)));
    } catch (e) {
      if (!msg(e)) throw e;
      ctx.err(`sort: can't open ${f}\n`);
      status = 2;
    }
  }
  const sep = p.vals.t;
  const key = p.vals.k ? Number(p.vals.k.split(',')[0]) : 0;
  const keyOf = (l) => {
    if (!key) return l;
    const parts = sep ? l.split(sep) : l.trim().split(/\s+/);
    return parts.slice(key - 1).join(sep ?? ' ');
  };
  const f = p.flags;
  const c = (a, b) => {
    let x = keyOf(a);
    let y = keyOf(b);
    if (f.has('f')) [x, y] = [x.toLowerCase(), y.toLowerCase()];
    if (f.has('n')) return (parseFloat(x) || 0) - (parseFloat(y) || 0);
    return cmp(x, y);
  };
  lines.sort(f.has('r') ? (a, b) => c(b, a) : c);
  const out = f.has('u') ? lines.filter((l, i) => i === 0 || c(lines[i - 1], l) !== 0) : lines;
  if (out.length) ctx.out(out.join('\n') + '\n');
  return status;
}

export function uniq(ctx, args) {
  const p = getopts(args, 'cdu');
  if (p.bad) return badOpt(ctx, 'uniq', 'uniq [-c|-d|-u] [-f fields] [-s char] [input_file [output_file]]', p.bad);
  let text;
  try {
    text = readText(ctx, p.rest[0] ?? '-');
  } catch (e) {
    if (!msg(e)) throw e;
    ctx.err(`uniq: ${p.rest[0]}: No such file or directory\n`);
    return 1;
  }
  const groups = [];
  for (const l of lineOf(text)) {
    if (groups.length && groups[groups.length - 1].l === l) groups[groups.length - 1].n++;
    else groups.push({ l, n: 1 });
  }
  for (const g of groups) {
    if (p.flags.has('d') && g.n < 2) continue;
    if (p.flags.has('u') && g.n > 1) continue;
    ctx.out(`${p.flags.has('c') ? lpad(g.n, 4) + ' ' : ''}${g.l}\n`);
  }
  return 0;
}

export function cut(ctx, args) {
  const p = getopts(args, 's', 'dfcb');
  if (p.bad) return badOpt(ctx, 'cut', 'cut -b list [-n] [file ...]\n       cut -c list [file ...]\n       cut -f list [-d delim] [-s] [file ...]', p.bad);
  const spec = p.vals.f ?? p.vals.c ?? p.vals.b;
  if (!spec) {
    ctx.err('cut: bad list for c/f option\nusage: cut -b list [-n] [file ...]\n       cut -c list [file ...]\n       cut -f list [-d delim] [-s] [file ...]\n');
    return 2;
  }
  const idx = new Set();
  for (const part of spec.split(',')) {
    const m = /^(\d*)(-?)(\d*)$/.exec(part);
    if (!m) continue;
    const lo = m[1] ? Number(m[1]) : 1;
    const hi = m[2] ? (m[3] ? Number(m[3]) : 9999) : lo;
    for (let i = lo; i <= hi; i++) idx.add(i);
  }
  const delim = p.vals.d ?? '\t';
  let status = 0;
  for (const f of p.rest.length ? p.rest : ['-']) {
    let text;
    try {
      text = readText(ctx, f);
    } catch (e) {
      if (!msg(e)) throw e;
      ctx.err(`cut: cannot open ${f}\n`);
      status = 2;
      continue;
    }
    for (const l of lineOf(text)) {
      if (p.vals.f) {
        if (!l.includes(delim)) {
          if (!p.flags.has('s')) ctx.out(l + '\n');
          continue;
        }
        ctx.out(l.split(delim).filter((_, i) => idx.has(i + 1)).join(delim) + '\n');
      } else ctx.out([...l].filter((_, i) => idx.has(i + 1)).join('') + '\n');
    }
  }
  return status;
}

function expandSet(s) {
  const out = [];
  const t = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  for (let i = 0; i < t.length; i++) {
    if (t[i + 1] === '-' && i + 2 < t.length) {
      for (let c = t.charCodeAt(i); c <= t.charCodeAt(i + 2); c++) out.push(String.fromCharCode(c));
      i += 2;
    } else out.push(t[i]);
  }
  return out;
}

export function tr(ctx, args) {
  const p = getopts(args, 'cds');
  if (p.bad) return badOpt(ctx, 'tr', 'tr [-cds] [string1 [string2]]', p.bad);
  const [a, b] = p.rest;
  if (a === undefined) {
    ctx.err('usage: tr [-cds] [string1 [string2]]\n');
    return 1;
  }
  const from = expandSet(a);
  const to = b === undefined ? [] : expandSet(b);
  const inSet = (ch) => from.includes(ch) !== p.flags.has('c');
  let out = '';
  for (const ch of ctx.stdin) {
    if (!inSet(ch)) {
      out += ch;
      continue;
    }
    if (p.flags.has('d')) continue;
    if (!to.length) {
      out += ch;
      continue;
    }
    const i = p.flags.has('c') ? to.length - 1 : from.indexOf(ch);
    out += to[Math.min(i, to.length - 1)];
  }
  if (p.flags.has('s') && to.length) out = out.replace(/(.)\1+/gs, (m, c) => (to.includes(c) ? c : m));
  ctx.out(out);
  return 0;
}

export function tee(ctx, args) {
  const p = getopts(args, 'ai');
  if (p.bad) return badOpt(ctx, 'tee', 'tee [ -a ] [ -i ] [file ...]', p.bad);
  ctx.out(ctx.stdin);
  let status = 0;
  for (const f of p.rest) {
    try {
      ctx.vfs.writeFile(f, ctx.state.cwd, ctx.stdin, { append: p.flags.has('a'), owner: ctx.state.user, group: ctx.state.user });
    } catch (e) {
      if (!msg(e)) throw e;
      ctx.err(`tee: cannot open ${f}: ${e.message}\n`);
      status = 1;
    }
  }
  return status;
}

export function basename(ctx, args) {
  if (!args.length) {
    ctx.err('usage: basename string [ suffix ]\n');
    return 1;
  }
  let b = args[0].replace(/\/+$/, '');
  b = b === '' && args[0].startsWith('/') ? '/' : b.slice(b.lastIndexOf('/') + 1);
  if (args[1] && b.endsWith(args[1]) && b !== args[1]) b = b.slice(0, -args[1].length);
  ctx.out(b + '\n');
  return 0;
}

export function dirname(ctx, args) {
  if (!args.length) {
    ctx.err('usage: dirname string\n');
    return 1;
  }
  const s = args[0].replace(/\/+$/, '');
  const i = s.lastIndexOf('/');
  ctx.out((i < 0 ? '.' : i === 0 ? '/' : s.slice(0, i)) + '\n');
  return 0;
}

export function du(ctx, args) {
  const p = getopts(args, 'ahksdrx');
  if (p.bad) return badOpt(ctx, 'du', 'du [-a] [-d] [-h|-k] [-r] [-s] [-x] [file ...]', p.bad);
  const unit = p.flags.has('k') || p.flags.has('h') ? 2 : 1;
  const fmt = (blocks) => (p.flags.has('h') ? human(blocks * 512) : String(Math.ceil(blocks / unit)));
  let status = 0;
  const walk = (node, shown, top) => {
    let total = blocksOf(ctx, node);
    if (node.type === 'd') {
      for (const k of Object.keys(node.children).sort(cmp)) total += walk(node.children[k], `${shown.replace(/\/$/, '')}/${k}`, false);
    }
    const show = p.flags.has('s') ? top : node.type === 'd' || p.flags.has('a') || top;
    if (show) ctx.out(`${fmt(total)}\t${shown}\n`);
    return total;
  };
  for (const f of p.rest.length ? p.rest : ['.']) {
    const r = ctx.vfs.lookup(f, ctx.state.cwd, false);
    if (!r) {
      ctx.err(`du: ${f}: No such file or directory\n`);
      status = 2;
    } else walk(r.node, f, true);
  }
  return status;
}

export function file(ctx, args) {
  const p = getopts(args, 'hL', 'f');
  if (p.bad) return badOpt(ctx, 'file', 'file [-bdhiLsx] [-m magicfile] [-f filelist] file ...', p.bad);
  if (!p.rest.length) {
    ctx.err('Usage: file [-bdh] [-m magicfile] [-f filelist] file ...\n');
    return 2;
  }
  for (const f of p.rest) {
    const n = ctx.vfs.stat(f, ctx.state.cwd, false);
    let d;
    if (!n) d = 'cannot open: No such file or directory';
    else if (n.type === 'd') d = 'directory';
    else if (n.type === 'l') d = `symbolic link to ${n.target}`;
    else if (n.content === '') d = 'empty file';
    else if (n.content.startsWith('\x7fELF')) d = 'ELF 64-bit MSB executable SPARCV9 Version 1, dynamically linked, not stripped';
    else if (n.content.startsWith('#!')) d = `executable ${n.content.slice(2).split('\n')[0].trim().split(' ')[0]} script`;
    else if (/[^\x09\x0a\x0d\x20-\x7e -￿]/.test(n.content)) d = 'data';
    else d = /^[\x20-\x7e\n\t]*$/.test(n.content) ? 'ascii text' : 'UTF-8 Unicode text';
    ctx.out(`${f}:\t${d}\n`);
  }
  return 0;
}

// ---- getfacl / setfacl ----
function trivialAcl(n) {
  const isDir = n.type === 'd';
  const bits = (sh) => {
    const m = (n.mode >> sh) & 7;
    return `${m & 4 ? 'r' : '-'}${m & 2 ? 'w' : '-'}${m & 1 ? 'x' : '-'}`;
  };
  const e = (who, b) => {
    const [r, w, x] = b.split('');
    return `${who}:${r}${w}${x}${w === 'w' && !isDir ? 'p' : '-'}${isDir && w === 'w' ? 'd' : '-'}-a${who === 'owner@' ? 'A' : '-'}${who === 'owner@' ? 'W' : '-'}R${who === 'owner@' ? 'cCo' : 'c--'}s:-------:allow`;
  };
  return [e('owner@', bits(6)), e('group@', bits(3)), e('everyone@', bits(0))];
}

export function getfacl(ctx, args) {
  const p = getopts(args, 'adv');
  if (p.bad) return badOpt(ctx, 'getfacl', 'getfacl [-ad] file ...', p.bad);
  if (!p.rest.length) {
    ctx.err('usage: getfacl [-ad] file ...\n');
    return 2;
  }
  let status = 0;
  for (const f of p.rest) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n) {
      ctx.err(`${f}: No such file or directory\n`);
      status = 1;
      continue;
    }
    ctx.out(`# file: ${f}\n`);
    for (const e of [...(n.acl ?? []), ...trivialAcl(n)]) ctx.out(`${lpad(e.split(':')[0] === 'owner@' || e.startsWith('group@') ? '' : '', 0)}        ${e}\n`);
  }
  return status;
}

export function setfacl(ctx, args) {
  const p = getopts(args, 'Rn', 'msdf');
  if (p.bad) return badOpt(ctx, 'setfacl', 'setfacl [-R] -m acl_spec file ...', p.bad);
  const spec = p.vals.m ?? p.vals.s;
  if (!spec || !p.rest.length) {
    ctx.err('usage: setfacl [-R] -m acl_spec file ...\n       setfacl [-R] -s acl_spec file ...\n');
    return 2;
  }
  let status = 0;
  for (const f of p.rest) {
    const nodes = collect(ctx, f, p.flags.has('R'));
    if (!nodes) {
      ctx.err(`${f}: No such file or directory\n`);
      status = 1;
      continue;
    }
    for (const n of nodes) {
      if (p.vals.s) n.acl = [];
      n.acl ??= [];
      n.acl.push(...spec.split(','));
    }
  }
  return status;
}

// ---- df ----
export function df(ctx, args) {
  const p = getopts(args, 'ahkblePg', 'Ft');
  if (p.bad) return badOpt(ctx, 'df', 'df [-F FSType] [-abeghklntVvZ] [-o FSType-specific_options] [directory | block_device | resource ...]', p.bad);
  const mounts = ctx.state.os.mountTable(ctx);
  let list = mounts;
  if (p.vals.F) list = list.filter((m) => m.type === p.vals.F);
  if (p.rest.length) {
    list = [];
    for (const t of p.rest) {
      const r = ctx.vfs.lookup(t, ctx.state.cwd);
      if (!r) {
        ctx.err(`df: ${t}: No such file or directory\n`);
        continue;
      }
      const best = mounts.filter((m) => r.path === m.mp || r.path.startsWith(m.mp.replace(/\/$/, '') + '/')).sort((a, b) => b.mp.length - a.mp.length)[0];
      if (best && !list.includes(best)) list.push(best);
    }
  }
  const K = 1024;
  if (p.flags.has('h') || p.flags.has('k')) {
    const hdr = p.flags.has('h') ? ['Filesystem', 'Size', 'Used', 'Available', 'Capacity', 'Mounted on'] : ['Filesystem', 'kbytes', 'used', 'avail', 'capacity', 'Mounted on'];
    const rows = [hdr];
    for (const m of list) {
      const cap = m.size ? Math.round((m.used / m.size) * 100) : 0;
      const f = (v) => (p.flags.has('h') ? (v === 0 ? '0K' : human(v)) : String(Math.round(v / K)));
      rows.push([m.fs, f(m.size), f(m.used), f(m.size - m.used), `${cap}%`, m.mp]);
    }
    const w = [0, 1, 2, 3, 4].map((i) => Math.max(...rows.map((r) => r[i].length)));
    for (const r of rows) ctx.out(`${pad(r[0], w[0])}  ${lpad(r[1], w[1])}  ${lpad(r[2], w[2])}  ${lpad(r[3], w[3])}  ${lpad(r[4], w[4])}   ${r[5]}\n`);
    return 0;
  }
  for (const m of list) {
    const blocks = Math.round((m.size - m.used) / 512);
    ctx.out(`${pad(m.mp, 19)}(${pad(m.fs, 20)}):${lpad(blocks, 9)} blocks ${lpad(m.size ? Math.round(blocks / 2) : 0, 9)} files\n`);
  }
  return 0;
}
