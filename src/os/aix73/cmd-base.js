// 기본 명령: 공통 명령을 AIX 규칙으로 감싼 것과 AIX 형식으로 직접 만든 것.
import * as shFs from '../../commands/fs.js';
import * as shText from '../../commands/text.js';
import * as shSys from '../../commands/sys.js';
import { modeString, columns, byName, dateParts } from '../../commands/util.js';
import { FsError } from '../../vfs.js';
import { getopt, badFlag, usage, aixDate, shortDate, clock, dateLine, pad, lpad, z2 } from './lib.js';
import { SERIAL, MODEL, MACHINE_SN, lvOf, lvMB } from './state.js';

const ENOENT = 'A file or directory in the path name does not exist.';
const EACCES = 'The file access permissions do not allow the specified action.';

function unsupported(ctx, name, p, list) {
  const bad = [...p.flags].filter((c) => list.includes(c));
  if (!bad.length) return false;
  ctx.err(`${name}: -${bad[0]} 옵션은 시뮬레이터가 아직 지원하지 않습니다\n`);
  return true;
}

function withCtx(ctx, errMap, askMap) {
  return {
    ...ctx,
    err: (s) => ctx.err(errMap ? errMap(s) : s),
    ask: askMap ? (q) => ctx.ask(askMap(q)) : ctx.ask,
  };
}

const generic = (s) => s.replaceAll('No such file or directory', ENOENT).replaceAll('Permission denied', EACCES);

// 공통 명령의 GNU식 오류 문구를 AIX 문구로 바꾼다. 번호와 문구는 모두 추정이다.
function aixErrors(name) {
  return (s) =>
    generic(
      s
        .replace(/^cat: (.+): .*\n/gm, 'cat: 0652-050 Cannot open $1.\n')
        .replace(/^(head|tail|wc): (.+): (?:No such file or directory|Permission denied|Is a directory)\n/gm, '$1: 0652-050 Cannot open $2.\n')
        .replace(/^(head|tail): invalid number of lines: ‘(.+)’\n/gm, '$1: Not a valid line count: $2\n')
        .replace(/^rm: cannot remove '(.+)': No such file or directory\n/gm, 'rm: 0653-509 $1 not found.\n')
        .replace(/^rm: cannot remove '(.+)': Is a directory\n/gm, 'rm: 0653-603 Cannot remove directory $1.\n')
        .replace(/^cp: cannot stat '(.+)': .*\n/gm, `cp: $1: ${ENOENT}\n`)
        .replace(/^mv: cannot stat '(.+)': .*\n/gm, `mv: 0653-401 Cannot rename $1:\n\t${ENOENT}\n`)
        .replace(/^mkdir: cannot create directory ‘(.+)’: File exists\n/gm, 'mkdir: 0653-357 $1 exists.\n')
        .replace(/^mkdir: cannot create directory ‘(.+)’: (.*)\n/gm, 'mkdir: 0653-358 Cannot create $1.\n\t$2\n')
        .replace(/^grep: (.+): No such file or directory\n/gm, 'grep: 0652-033 Cannot open $1.\n')
        .replace(/^find: ‘(.+)’: .*\n/gm, 'find: 0652-081 There is no such file or directory.\n')
        .replace(/^touch: cannot touch '(.+)': (.*)\n/gm, 'touch: 0652-046 Cannot create $1.\n')
        .replace(/^(chmod|chown): cannot access '(.+)': .*\n/gm, `$1: $2: ${ENOENT}\n`)
        .replace(/^chown: invalid user: ‘(.+)’\n/gm, 'chown: Unknown user name: $1\n')
        .replace(/\nTry '.+ --help' for more information\.\n/g, '\n')
        .replace(/'([^']+)'/g, '$1'),
    );
}

const rmPrompt = (q) =>
  q
    .replace(/^rm: descend into directory '(.+)'\? $/, 'rm: Examine files in directory $1 (yes/no)? ')
    .replace(/^rm: remove directory '(.+)'\? $/, 'rm: Remove directory $1 (yes/no)? ')
    .replace(/^rm: remove .+ '(.+)'\? $/, 'rm: Remove $1 (yes/no)? ');
const cpPrompt = (q) => q.replace(/^(cp|mv): overwrite '(.+)'\? $/, '$1: Overwrite $2 (yes/no)? ');

// 감싼 공통 명령: 지원하는 옵션만 통과시키고 AIX 오류 문구로 바꾼다.
function wrap(name, shared, { flags = '', valued = '', usageText, nosupport = '', ask, pre }) {
  return async (ctx, args) => {
    const p = getopt(args, flags + nosupport, valued);
    if (p.bad) return badFlag(ctx, name, p, usageText);
    if (unsupported(ctx, name, p, nosupport)) return 2;
    const c = withCtx(ctx, aixErrors(name), ask);
    return shared(c, pre ? pre(args, p, c) : args);
  };
}

export const cat = wrap('cat', shFs.cat, { flags: 'n', nosupport: 'bsequtv', usageText: 'cat [-n] [-bqsuvet] [File ...]' });
export const cp = wrap('cp', shFs.cp, { flags: 'ifrR', nosupport: 'hpHLPeE', usageText: 'cp [-fhipHILPr] [-eoption] [-E{force|ignore|warn}] src target', ask: cpPrompt });
export const mv = wrap('mv', shFs.mv, { flags: 'if', nosupport: 'IE', usageText: 'mv [-i | -f] [-E{force|ignore|warn}] src target', ask: cpPrompt });
export const rm = wrap('rm', shFs.rm, { flags: 'fiRr', nosupport: 'e', usageText: 'rm [-firRe] [-E{force|ignore|warn}] [--] File ...', ask: rmPrompt });
export const head = wrap('head', shText.head, { flags: '0123456789', valued: 'n', nosupport: 'c', usageText: 'head [-Count | -n Count] [-c Number] [File ...]' });
export const wc = wrap('wc', shText.wc, { flags: 'lwc', nosupport: 'mCk', usageText: 'wc [-c | -m | -C] [-l] [-w] [File ...]' });
export const pwd = wrap('pwd', shSys.pwd, { flags: '', nosupport: 'LP', usageText: 'pwd [-L | -P]' });

export const tail = wrap('tail', shText.tail, {
  flags: '0123456789',
  valued: 'n',
  nosupport: 'fcbkr',
  usageText: 'tail [-f] [-c Number | -n Number | -m Number | -b Number | -k Number] [File]',
  // 옛 형식 `tail +2 파일`은 -n+2로 바꾼다. `-n +2`처럼 -n 뒤의 +2는 이미 값이므로 그대로 둔다.
  pre: (args) => args.map((a, i) => (/^\+\d+$/.test(a) && args[i - 1] !== '-n' ? `-n${a}` : a)),
});

export async function mkdir(ctx, args) {
  const p = getopt(args, 'p', 'm');
  if (p.bad) return badFlag(ctx, 'mkdir', p, 'mkdir [-m Mode] [-p] Directory ...');
  const c = withCtx(ctx, aixErrors('mkdir'));
  const st = await shFs.mkdir(c, [...(p.flags.has('p') ? ['-p'] : []), ...p.rest]);
  if (p.vals.m && !st) return shFs.chmod(c, [p.vals.m, ...p.rest]);
  return st;
}

export async function touch(ctx, args) {
  const p = getopt(args, 'c', 'rt');
  if (p.bad) return badFlag(ctx, 'touch', p, 'touch [-a] [-c] [-m] [-f] [-r RefFile | -t Time] File ...');
  if (p.vals.r || p.vals.t) {
    ctx.err('touch: -r, -t 옵션은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  const files = p.flags.has('c') ? p.rest.filter((f) => ctx.vfs.stat(f, ctx.state.cwd)) : p.rest;
  if (!p.rest.length) return usage(ctx, 'touch [-a] [-c] [-m] [-f] [-r RefFile | -t Time] File ...');
  return shFs.touch(withCtx(ctx, aixErrors('touch')), files);
}

function fileMode(name, shared, flagLetters) {
  return async (ctx, args) => {
    const p = getopt(args.filter((a) => a !== '-R'), 'f' + flagLetters);
    if (p.bad) return badFlag(ctx, name, p, `${name} [-R] [-f] ${name === 'chmod' ? 'Mode' : 'Owner[:Group]'} File ...`);
    const c = withCtx(ctx, p.flags.has('f') ? () => '' : aixErrors(name));
    const rec = args.includes('-R') ? ['-R'] : [];
    return shared(c, [...rec, ...p.rest]);
  };
}
export const chmod = fileMode('chmod', shFs.chmod, '');
export const chown = fileMode('chown', shFs.chown, '');

const FIND_UNSUPPORTED = ['-mtime', '-size', '-user', '-group', '-perm', '-exec', '-ls', '-newer', '-links', '-inum', '-atime', '-ctime', '-o', '-a', '-not', '-ok', '-xdev', '-depth', '-prune', '-nouser', '-nogroup', '-follow', '-fstype'];
export function find(ctx, args) {
  if (!args.length || args[0].startsWith('-')) return usage(ctx, 'find [-H | -L] Path ... [Expression]');
  const bad = args.find((a) => FIND_UNSUPPORTED.includes(a));
  if (bad) {
    ctx.err(`find: ${bad} 조건은 시뮬레이터가 아직 지원하지 않습니다\n`);
    return 2;
  }
  const unknown = args.find((a, i) => a.startsWith('-') && !['-name', '-type', '-print'].includes(a) && !['-name', '-type'].includes(args[i - 1]));
  if (unknown) {
    ctx.err('find: 0652-017 There is a missing conjunction.\n');
    return 1;
  }
  return shFs.find(withCtx(ctx, aixErrors('find')), args.filter((a) => a !== '-print'));
}

const breToEre = (pat) => {
  let out = '';
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === '\\' && i + 1 < pat.length) {
      const d = pat[++i];
      out += '+?|(){}'.includes(d) ? d : '\\' + d;
    } else if ('+?|(){}'.includes(c)) out += '\\' + c;
    else out += c;
  }
  return out;
};

export async function grep(ctx, args) {
  const p = getopt(args, 'cEFhilnqsvwxy', 'e');
  if (p.bad) return badFlag(ctx, 'grep', p, 'grep [-E|-F] [-c|-l|-q] [-insvxbhwy] [-p[Separator]] -e Pattern ... [-f File] ... [File ...]');
  const f = p.flags;
  const rest = [...p.rest];
  let pat = p.vals.e ?? rest.shift();
  if (pat === undefined) return usage(ctx, 'grep [-E|-F] [-c|-l|-q] [-insvxbhwy] -e Pattern ... [File ...]');
  const out = ['-' + [...f].filter((c) => 'chilnv'.includes(c)).join('')];
  if (f.has('y')) out[0] += 'i';
  let ere = f.has('E');
  if (f.has('w') || f.has('x')) {
    const body = f.has('F') ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : f.has('E') ? pat : breToEre(pat);
    pat = f.has('x') ? `^(${body})$` : `(^|[^A-Za-z0-9_])(${body})($|[^A-Za-z0-9_])`;
    ere = true;
  } else if (f.has('F')) out[0] += 'F';
  if (ere) out[0] += 'E';
  const argv = out[0] === '-' ? [] : [out[0]];
  const quiet = f.has('q');
  const c = {
    ...withCtx(ctx, aixErrors('grep')),
    out: quiet ? () => {} : ctx.out,
    err: f.has('s') ? () => {} : (s) => ctx.err(aixErrors('grep')(s)),
  };
  return shText.grep(c, [...argv, '--color=never', '-e', pat, ...rest]);
}

const ESC = { a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\' };
function expandEscapes(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\\') {
      out += s[i];
      continue;
    }
    const d = s[++i];
    if (d === 'c') return { text: out, stop: true };
    if (d in ESC) out += ESC[d];
    else if (/[0-7]/.test(d ?? '')) {
      const m = s.slice(i).match(/^0?([0-7]{1,3})/);
      out += String.fromCharCode(parseInt(m[1], 8));
      i += m[0].length - 1;
    } else out += '\\' + (d ?? '');
  }
  return { text: out, stop: false };
}

export function echo(ctx, args) {
  const r = expandEscapes(args.join(' '));
  ctx.out(r.text + (r.stop ? '' : '\n'));
  return 0;
}

export function print(ctx, args) {
  const p = getopt(args, 'nrR', 's');
  if (p.bad) return badFlag(ctx, 'print', p);
  const text = p.rest.join(' ');
  const r = p.flags.has('r') || p.flags.has('R') ? { text, stop: false } : expandEscapes(text);
  ctx.out(r.text + (p.flags.has('n') || r.stop ? '' : '\n'));
  return 0;
}

export function history(ctx) {
  const list = ctx.state.history;
  const start = Math.max(0, list.length - 16);
  ctx.out(list.slice(start).map((l, i) => `${start + i + 1}\t${l}\n`).join(''));
  return 0;
}

export function date(ctx, args) {
  const p = getopt(args, 'u');
  if (p.bad) return badFlag(ctx, 'date', p, 'date [-u] [+Format] | date [mmddHHMM[[cc]yy]]');
  const tz = p.flags.has('u') ? 'UTC' : ctx.state.tz;
  const abbr = p.flags.has('u') ? 'UTC' : ctx.profile.tzAbbr;
  const now = ctx.vfs.now();
  const fmt = p.rest.find((a) => a.startsWith('+'));
  if (p.rest.some((a) => !a.startsWith('+'))) {
    ctx.err('date: 날짜 설정은 시뮬레이터가 지원하지 않습니다\n');
    return 1;
  }
  if (!fmt) {
    ctx.out(dateLine(now, tz, abbr) + '\n');
    return 0;
  }
  const d = dateParts(now, tz);
  const idx = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(d.mon);
  const full = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const wdFull = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const map = {
    Y: d.year, y: String(d.year).slice(2), m: z2(idx + 1), d: z2(d.day), e: String(d.day).padStart(2), H: d.hh, M: d.mm, S: d.ss,
    a: d.wd, A: wdFull[d.wd], b: d.mon, B: full[idx], h: d.mon, Z: abbr, T: `${d.hh}:${d.mm}:${d.ss}`, D: `${z2(idx + 1)}/${z2(d.day)}/${String(d.year).slice(2)}`,
    R: `${d.hh}:${d.mm}`, n: '\n', t: '\t', '%': '%',
  };
  ctx.out(fmt.slice(1).replace(/%(.)/g, (m, c) => (c in map ? map[c] : m)) + '\n');
  return 0;
}

export function uname(ctx, args) {
  const p = getopt(args, 'amMnprsSuvLxT');
  if (p.bad) return badFlag(ctx, 'uname', p, 'uname [-a] [-f] [-l] [-L] [-m] [-M] [-n] [-p] [-r] [-s] [-u] [-v] [-x]');
  const o = ctx.state.os;
  const v = { s: 'AIX', n: ctx.state.hostname, r: '3', v: '7', m: SERIAL, M: MODEL, p: 'powerpc', u: `IBM,02${MACHINE_SN}`, L: `${o.lpar.id} ${o.lpar.name}` };
  const f = p.flags;
  if (f.has('a')) ctx.out(`${v.s} ${v.n} ${v.r} ${v.v} ${v.m}\n`);
  else if (f.has('x')) ctx.out(`System= AIX\nNode= ${v.n}\nRelease= 3\nVersion= 7\nMachine= ${v.m}\nNodeId= ${v.m}\nLpar= ${v.L}\n`);
  else {
    const order = 'snrvmMpuL';
    const sel = [...f].filter((c) => order.includes(c));
    ctx.out((sel.length ? order.split('').filter((c) => sel.includes(c)) : ['s']).map((c) => v[c]).join(' ') + '\n');
  }
  return 0;
}

export function id(ctx, args) {
  const p = getopt(args, 'GgunrR');
  if (p.bad) return badFlag(ctx, 'id', p, 'id [-G [-n]] [-g [-n] [-r]] [-u [-n] [-r]] [User]');
  const name = p.rest[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`id: Invalid user name: ${name}\n`);
    return 1;
  }
  const gname = (g) => Object.keys(ctx.state.gids).find((k) => ctx.state.gids[k] === g);
  const f = p.flags;
  const named = f.has('n');
  const primary = u.groups[0];
  if (f.has('u')) ctx.out(named ? name + '\n' : u.uid + '\n');
  else if (f.has('g')) ctx.out(named ? primary + '\n' : u.gid + '\n');
  else if (f.has('G')) ctx.out(u.groups.map((g) => (named ? g : ctx.state.gids[g])).join(' ') + '\n');
  else {
    const rest = u.groups.slice(1).map((g) => `${ctx.state.gids[g]}(${g})`).join(',');
    ctx.out(`uid=${u.uid}(${name}) gid=${u.gid}(${gname(u.gid) ?? primary})${rest ? ` groups=${rest}` : ''}\n`);
  }
  return 0;
}

export function groups(ctx, args) {
  const name = args[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`groups: Invalid user name: ${name}\n`);
    return 1;
  }
  ctx.out(u.groups.join(' ') + '\n');
  return 0;
}

// ---- ls ----

const inodes = new WeakMap();
let inoSeq = 4096;
const inode = (n) => {
  if (!inodes.has(n)) inodes.set(n, (inoSeq += 7));
  return inodes.get(n);
};

function nodeSize(ctx, n) {
  if (n.type === 'd') return 256 * Math.max(1, Math.ceil(Object.keys(n.children).length / 8));
  return ctx.vfs.size(n);
}

function groupOf(ctx, n) {
  if (n.group === 'root') return 'system';
  const u = ctx.state.os.users[n.owner];
  return u && n.group === n.owner ? u.pgrp : n.group;
}

function suffix(n, f) {
  if (f.has('F')) return n.type === 'd' ? '/' : n.type === 'l' ? '@' : n.mode & 0o111 ? '*' : '';
  if (f.has('p')) return n.type === 'd' ? '/' : '';
  return '';
}

function alignRows(rows) {
  const nc = rows[0]?.length ?? 0;
  const w = Array.from({ length: nc }, (_, c) => Math.max(...rows.map((r) => r[c][0].length)));
  return rows.map((r) => r.map(([text, k], c) => (k === 'e' ? text : (k === 'r' ? text.padStart(w[c]) : text.padEnd(w[c])) + ' ')).join('') + '\n').join('');
}

function renderLs(ctx, entries, f) {
  const { state, vfs } = ctx;
  const label = (e) => e.name + suffix(e.node, f);
  if (f.has('l') || f.has('n') || f.has('o') || f.has('g')) {
    const now = vfs.now();
    const rows = entries.map(({ name, node }) => {
      const u = state.os.users[node.owner];
      const owner = f.has('n') ? String(u ? u.id : 0) : node.owner;
      const grp = f.has('n') ? String(state.gids[groupOf(ctx, node)] ?? 0) : groupOf(ctx, node);
      const cells = [];
      if (f.has('i')) cells.push([String(inode(node)), 'r']);
      if (f.has('s')) cells.push([String(Math.ceil(nodeSize(ctx, node) / 1024)), 'r']);
      cells.push([modeString(node, false), 'l'], [String(vfs.nlink(node)), 'r']);
      if (!f.has('g')) cells.push([owner, 'l']);
      if (!f.has('o')) cells.push([grp, 'l']);
      cells.push([String(nodeSize(ctx, node)), 'r'], [aixDate(node.mtime, now, state.tz), 'l'], [label({ name, node }) + (node.type === 'l' ? ` -> ${node.target}` : ''), 'e']);
      return cells;
    });
    return alignRows(rows);
  }
  const items = entries.map((e) => {
    const lead = (f.has('i') ? inode(e.node) + ' ' : '') + (f.has('s') ? Math.ceil(nodeSize(ctx, e.node) / 1024) + ' ' : '');
    return lead + label(e);
  });
  if (f.has('m')) return items.join(', ') + '\n';
  if (!ctx.isTty || f.has('1') || !(f.has('C') || f.has('x') || ctx.isTty)) return items.map((t) => t + '\n').join('');
  return columns(items.map((t) => ({ text: t, len: t.length })), ctx.cols);
}

function lsList(ctx, node, abs, f) {
  const list = Object.entries(node.children).map(([name, n]) => ({ name, node: n }));
  if (f.has('a')) list.push({ name: '.', node }, { name: '..', node: ctx.vfs.stat(abs + '/..', '/') ?? node });
  const shown = f.has('a') || f.has('A') ? list : list.filter((e) => !e.name.startsWith('.'));
  shown.sort((a, b) => byName(a.name, b.name));
  if (f.has('S')) shown.sort((a, b) => nodeSize(ctx, b.node) - nodeSize(ctx, a.node));
  if (f.has('t') || f.has('u') || f.has('c')) shown.sort((a, b) => b.node.mtime - a.node.mtime);
  if (f.has('r')) shown.reverse();
  return shown;
}

export function ls(ctx, args) {
  const p = getopt(args, 'aAdlnogRrtSiusFpq1CmxLcbf');
  if (p.bad) return badFlag(ctx, 'ls', p, 'ls [-1ACFHLNRSabcdefgilmnopqrstuxEUX] [File ...]');
  const f = p.flags;
  const paths = p.rest.length ? p.rest : ['.'];
  const files = [];
  const dirs = [];
  let status = 0;
  const long = f.has('l') || f.has('n') || f.has('o') || f.has('g');
  for (const path of paths) {
    const r = ctx.vfs.lookup(path, ctx.state.cwd, !long || f.has('L') || path.endsWith('/'));
    if (!r) {
      ctx.err(`ls: 0653-341 The file ${path} does not exist.\n`);
      status = 2;
    } else if (r.node.type === 'd' && !f.has('d')) dirs.push({ path, r });
    else files.push({ name: path, node: r.node });
  }
  files.sort((a, b) => byName(a.name, b.name));
  let first = true;
  if (files.length) {
    ctx.out(renderLs(ctx, files, f));
    first = false;
  }
  dirs.sort((a, b) => byName(a.path, b.path));
  const emit = (path, r, header) => {
    const entries = lsList(ctx, r.node, r.path, f);
    if (!first) ctx.out('\n');
    if (header) ctx.out(`${path}:\n`);
    if (long || f.has('s')) ctx.out(`total ${entries.reduce((a, e) => a + Math.ceil(nodeSize(ctx, e.node) / 1024), 0)}\n`);
    ctx.out(renderLs(ctx, entries, f));
    first = false;
    if (f.has('R')) {
      for (const e of entries) {
        if (e.node.type !== 'd' || e.name === '.' || e.name === '..') continue;
        emit(`${path.replace(/\/$/, '')}/${e.name}`, { node: e.node, path: `${r.path.replace(/\/$/, '')}/${e.name}` }, true);
      }
    }
  };
  for (const d of dirs) emit(d.path, d.r, paths.length > 1 || f.has('R'));
  return status;
}

// ---- 파일 보조 명령 ----

export function ln(ctx, args) {
  const p = getopt(args, 'sf');
  if (p.bad) return badFlag(ctx, 'ln', p, 'ln [-f | -i] [-s] {SourceFile [TargetFile] | SourceFile ... TargetDirectory}');
  const { vfs, state } = ctx;
  if (p.rest.length < 1) return usage(ctx, 'ln [-f | -i] [-s] {SourceFile [TargetFile] | SourceFile ... TargetDirectory}');
  const src = p.rest[0];
  let dest = p.rest[1] ?? src.slice(src.lastIndexOf('/') + 1);
  const dnode = vfs.stat(dest, state.cwd);
  if (dnode?.type === 'd') dest = `${dest.replace(/\/$/, '')}/${src.slice(src.lastIndexOf('/') + 1)}`;
  const abs = vfs.abs(dest, state.cwd);
  if (vfs.stat(abs, '/', false)) {
    if (!p.flags.has('f')) {
      ctx.err(`ln: ${dest} exists.\n`);
      return 1;
    }
    vfs.remove(abs, '/');
  }
  try {
    if (p.flags.has('s')) vfs.symlink(abs, src);
    else {
      const n = vfs.stat(src, state.cwd);
      if (!n || n.type === 'd') {
        ctx.err(n ? `ln: ${src} is a directory.\n` : `ln: ${src}: ${ENOENT}\n`);
        return 1;
      }
      vfs.put(abs, '/', n);
    }
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    ctx.err(`ln: ${dest}: ${e.message === 'No such file or directory' ? ENOENT : e.message}\n`);
    return 1;
  }
  return 0;
}

export function rmdir(ctx, args) {
  const p = getopt(args, 'p');
  if (p.bad) return badFlag(ctx, 'rmdir', p, 'rmdir [-p] Directory ...');
  if (!p.rest.length) return usage(ctx, 'rmdir [-p] Directory ...');
  let status = 0;
  for (const d of p.rest) {
    let path = ctx.vfs.abs(d, ctx.state.cwd);
    for (;;) {
      const r = ctx.vfs.lookup(path, '/', false);
      if (!r) {
        ctx.err(`rmdir: ${d}: ${ENOENT}\n`);
        status = 1;
        break;
      }
      if (r.node.type !== 'd') {
        ctx.err(`rmdir: ${d}: A path name component is not a directory.\n`);
        status = 1;
        break;
      }
      if (Object.keys(r.node.children).length) {
        ctx.err(`rmdir: ${d}: Directory not empty\n`);
        status = 1;
        break;
      }
      ctx.vfs.remove(path, '/');
      if (!p.flags.has('p')) break;
      path = path.slice(0, path.lastIndexOf('/')) || '/';
      if (path === '/') break;
    }
  }
  return status;
}

export function chgrp(ctx, args) {
  const p = getopt(args.filter((a) => a !== '-R'), 'f');
  if (p.bad) return badFlag(ctx, 'chgrp', p, 'chgrp [-R] [-f] Group File ...');
  if (p.rest.length < 2) return usage(ctx, 'chgrp [-R] [-f] Group File ...');
  const [g, ...files] = p.rest;
  if (!ctx.state.groups.includes(g)) {
    ctx.err(`chgrp: Unknown group id: ${g}\n`);
    return 1;
  }
  let status = 0;
  const rec = args.includes('-R');
  const apply = (n) => {
    n.group = g;
    if (rec && n.type === 'd') for (const c of Object.values(n.children)) apply(c);
  };
  for (const f of files) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n) {
      ctx.err(`chgrp: ${f}: ${ENOENT}\n`);
      status = 1;
    } else apply(n);
  }
  return status;
}

export function du(ctx, args) {
  const p = getopt(args, 'askmgrx');
  if (p.bad) return badFlag(ctx, 'du', p, 'du [-a] [-d] [-k | -m | -g] [-r] [-s] [-x] [File ...]');
  const unit = p.flags.has('g') ? 1024 * 1024 * 1024 : p.flags.has('m') ? 1048576 : p.flags.has('k') ? 1024 : 512;
  const blocks = (n) => (n.type === 'd' ? 8 : n.type === 'l' ? 0 : Math.ceil(ctx.vfs.size(n) / 4096) * 8);
  const fmt = (b) => (unit >= 1048576 ? (b * 512 / unit).toFixed(2) : String(Math.ceil((b * 512) / unit)));
  let status = 0;
  const walk = (shown, node, top) => {
    let total = blocks(node);
    if (node.type === 'd') {
      for (const k of Object.keys(node.children).sort(byName)) total += walk(`${shown.replace(/\/$/, '')}/${k}`, node.children[k], false);
    }
    if ((!p.flags.has('s') || top) && (node.type === 'd' || p.flags.has('a') || top)) ctx.out(`${fmt(total)}\t${shown}\n`);
    return total;
  };
  for (const t of p.rest.length ? p.rest : ['.']) {
    const r = ctx.vfs.lookup(t, ctx.state.cwd, false);
    if (!r) {
      ctx.err(`du: ${t}: ${ENOENT}\n`);
      status = 1;
    } else walk(t, r.node, true);
  }
  return status;
}

// ---- 텍스트 도구 ----

function inputs(ctx, name, files) {
  if (!files.length) return [ctx.stdin];
  const out = [];
  for (const f of files) {
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n || n.type === 'd') {
      ctx.err(`${name}: 0652-050 Cannot open ${f}.\n`);
      return null;
    }
    out.push(n.content);
  }
  return out;
}

const linesOf = (text) => {
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
};

export function sort(ctx, args) {
  const p = getopt(args, 'nrufbd', 'tk');
  if (p.bad) return badFlag(ctx, 'sort', p, 'sort [-A] [-b] [-d] [-f] [-i] [-I] [-m] [-n] [-r] [-u] [-t Char] [-k KeyDefinition] [File ...]');
  const data = inputs(ctx, 'sort', p.rest);
  if (!data) return 2;
  let lines = data.flatMap(linesOf);
  const sep = p.vals.t;
  const key = p.vals.k ? Number(p.vals.k.split(',')[0]) : 0;
  const field = (l) => {
    if (!key) return l;
    const parts = sep ? l.split(sep) : l.trim().split(/\s+/);
    return parts.slice(key - 1).join(sep ?? ' ');
  };
  const num = (s) => parseFloat(s) || 0;
  lines.sort((a, b) => {
    let x = field(a);
    let y = field(b);
    if (p.flags.has('f')) [x, y] = [x.toLowerCase(), y.toLowerCase()];
    if (p.flags.has('n')) return num(x) - num(y);
    return x < y ? -1 : x > y ? 1 : 0;
  });
  if (p.flags.has('r')) lines.reverse();
  if (p.flags.has('u')) lines = lines.filter((l, i) => i === 0 || field(l) !== field(lines[i - 1]));
  ctx.out(lines.map((l) => l + '\n').join(''));
  return 0;
}

export function uniq(ctx, args) {
  const p = getopt(args, 'cdu');
  if (p.bad) return badFlag(ctx, 'uniq', p, 'uniq [-c | -d | -u] [InFile [OutFile]]');
  const data = inputs(ctx, 'uniq', p.rest.slice(0, 1));
  if (!data) return 1;
  const groups = [];
  for (const l of linesOf(data[0])) {
    if (groups.length && groups[groups.length - 1].l === l) groups[groups.length - 1].n++;
    else groups.push({ l, n: 1 });
  }
  for (const g of groups) {
    if (p.flags.has('d') && g.n < 2) continue;
    if (p.flags.has('u') && g.n > 1) continue;
    ctx.out((p.flags.has('c') ? `${lpad(g.n, 4)} ` : '') + g.l + '\n');
  }
  return 0;
}

export function cut(ctx, args) {
  const p = getopt(args, 's', 'cfd');
  if (p.bad) return badFlag(ctx, 'cut', p, 'cut -b List | -c List | -f List [-d Delimiter] [-s] [File ...]');
  const spec = p.vals.c ?? p.vals.f;
  if (!spec) return usage(ctx, 'cut -b List [-n] [File ...] | -c List [File ...] | -f List [-d Delimiter] [-s] [File ...]');
  const picks = (n) => {
    const set = new Set();
    for (const part of spec.split(',')) {
      const [a, b] = part.split('-');
      const lo = a === '' ? 1 : Number(a);
      const hi = b === undefined ? lo : b === '' ? n : Number(b);
      for (let i = lo; i <= Math.min(hi, n); i++) set.add(i);
    }
    return [...set].sort((x, y) => x - y);
  };
  const data = inputs(ctx, 'cut', p.rest);
  if (!data) return 1;
  const d = p.vals.d ?? '\t';
  for (const l of data.flatMap(linesOf)) {
    if (p.vals.c) ctx.out(picks(l.length).map((i) => l[i - 1]).join('') + '\n');
    else if (!l.includes(d)) {
      if (!p.flags.has('s')) ctx.out(l + '\n');
    } else {
      const parts = l.split(d);
      ctx.out(picks(parts.length).map((i) => parts[i - 1]).join(d) + '\n');
    }
  }
  return 0;
}

export function tee(ctx, args) {
  const p = getopt(args, 'ai');
  if (p.bad) return badFlag(ctx, 'tee', p, 'tee [-a] [-i] [File ...]');
  for (const f of p.rest) {
    ctx.vfs.writeFile(f, ctx.state.cwd, ctx.stdin, { append: p.flags.has('a'), owner: ctx.state.user, group: ctx.state.user });
  }
  ctx.out(ctx.stdin);
  return 0;
}

function pager(name) {
  return (ctx, args) => {
    const data = inputs(ctx, name, args.filter((a) => !a.startsWith('-')));
    if (!data) return 1;
    ctx.out(data.join(''));
    return 0;
  };
}
export const more = pager('more');
export const pg = pager('pg');

// ---- 프로세스, 세션 ----

export function procRows(ctx) {
  const o = ctx.state.os;
  const rows = o.procs.map((x) => ({ ...x }));
  const srcm = 3211264;
  for (const s of o.srv) if (s.pid) rows.push({ pid: s.pid, ppid: srcm, user: 'root', cmd: s.cmd, tty: '-', stime: s.since ?? o.boot, time: '0:00' });
  rows.sort((a, b) => a.pid - b.pid);
  return rows;
}

const stimeOf = (d, now, tz) => (now - d < 86400000 ? clock(d, tz) : shortDate(d, tz));

export function ps(ctx, args) {
  // BSD형(`ps aux`)은 대시 없는 첫 인자의 a, u, x 조합이다. -u(사용자 목록)와 섞이지 않게 먼저 떼어 낸다.
  const bsdFlags = /^[aux]+$/.test(args[0] ?? '') ? args[0] : '';
  const bsd = bsdFlags !== '';
  const rest = bsd ? args.slice(1) : args;
  const norm = rest.map((a, i) => (!bsd && i === 0 && /^[a-zA-Z]+$/.test(a) && !a.startsWith('-') ? '-' + a : a));
  const p = getopt(norm, 'efelAaxuUkmdgNT', 'opPtuU');
  if (p.bad) return badFlag(ctx, 'ps', p, 'ps [-A] [-M] [-N] [-a] [-d] [-e] [-f] [-k] [-l] [-m] [-o Format] [-p ProcessList] [-t TTYList] [-u UserList]');
  const { state, vfs } = ctx;
  const now = vfs.now();
  const me = { pid: state.os.nextPid, ppid: 5111112, user: state.user, cmd: args.length ? `ps ${args.join(' ')}` : 'ps', tty: 'pts/0', stime: now, time: '0:00' };
  let rows = [...procRows(ctx), me];
  const f = p.flags;
  const all = f.has('e') || f.has('A') || f.has('a') || f.has('d') || f.has('k') || /[ax]/.test(bsdFlags);
  if (p.vals.p) {
    const want = p.vals.p.split(/[ ,]+/).map(Number);
    rows = rows.filter((r) => want.includes(r.pid));
  } else if (p.vals.u || p.vals.U) {
    const want = (p.vals.u ?? p.vals.U).split(/[ ,]+/);
    rows = rows.filter((r) => want.includes(r.user));
  } else if (!all) rows = rows.filter((r) => r.tty === 'pts/0' && r.user === state.user);
  if (bsd && !bsdFlags.includes('x')) rows = rows.filter((r) => r.tty !== '-');
  const uidOf = (u) => state.os.users[u]?.id ?? 0;
  if (p.vals.o) {
    const cols = p.vals.o.split(/[ ,]+/);
    const H = { user: 'USER', pid: 'PID', ppid: 'PPID', comm: 'COMMAND', args: 'COMMAND', etime: 'ELAPSED', time: 'TIME', tty: 'TT', vsz: 'VSZ', rssize: 'RSS', pcpu: '%CPU', pmem: '%MEM', group: 'GROUP', nice: 'NI' };
    const val = (r, c) => ({ user: r.user, pid: r.pid, ppid: r.ppid, comm: r.cmd.split(' ')[0].split('/').pop(), args: r.cmd, etime: '14-03:22:10', time: r.time, tty: r.tty, vsz: 1128, rssize: 1128, pcpu: '0.0', pmem: '0.0', group: 'system', nice: 20 }[c] ?? '-');
    const bad = cols.find((c) => !(c in H));
    if (bad) {
      ctx.err(`ps: ${bad} is not a valid format specifier.\n`);
      return 1;
    }
    const table = [cols.map((c) => H[c]), ...rows.map((r) => cols.map((c) => String(val(r, c))))];
    const w = cols.map((_, i) => Math.max(...table.map((t) => t[i].length)));
    for (const t of table) ctx.out(t.map((c, i) => (i === t.length - 1 ? c : /^(user|comm|args|group)$/.test(cols[i]) ? pad(c, w[i] + 1) : lpad(c, w[i]) + ' ')).join('') + '\n');
    return 0;
  }
  if (bsd) {
    ctx.out('USER        PID %CPU %MEM   SZ  RSS    TTY STAT    STIME  TIME COMMAND\n');
    for (const r of rows) ctx.out(`${pad(r.user, 8)} ${lpad(r.pid, 8)}  0.0  0.0  708  720 ${lpad(r.tty, 6)} A    ${lpad(stimeOf(r.stime, now, state.tz), 8)}  ${lpad(r.time, 4)} ${r.cmd}\n`);
    return 0;
  }
  if (f.has('l')) {
    ctx.out('       F S      UID     PID    PPID   C PRI NI ADDR    SZ    WCHAN    TTY  TIME CMD\n');
    for (const r of rows) ctx.out(`${lpad(240001, 8)} A ${lpad(uidOf(r.user), 8)} ${lpad(r.pid, 8)} ${lpad(r.ppid, 7)}   0  60 20 ${pad('', 4)} ${lpad(1128, 5)} ${pad('', 8)} ${lpad(r.tty, 6)} ${lpad(r.time, 5)} ${r.cmd.split(' ')[0]}\n`);
    return 0;
  }
  if (f.has('f')) {
    ctx.out('     UID     PID    PPID   C    STIME    TTY  TIME CMD\n');
    for (const r of rows) ctx.out(`${lpad(r.user, 8)} ${lpad(r.pid, 8)} ${lpad(r.ppid, 7)}   0 ${lpad(stimeOf(r.stime, now, state.tz), 9)} ${lpad(r.tty, 6)} ${lpad(r.time, 5)} ${r.cmd}\n`);
    return 0;
  }
  ctx.out('     PID    TTY  TIME CMD\n');
  for (const r of rows) ctx.out(`${lpad(r.pid, 8)} ${lpad(r.tty, 6)} ${lpad(r.time, 5)} ${all ? r.cmd.split(' ')[0] : r.cmd.replace(/^-/, '').split(' ')[0]}\n`);
  return 0;
}

export function kill(ctx, args) {
  const sigs = ['HUP', 'INT', 'QUIT', 'ILL', 'TRAP', 'ABRT', 'EMT', 'FPE', 'KILL', 'BUS', 'SEGV', 'SYS', 'PIPE', 'ALRM', 'TERM', 'URG', 'STOP', 'TSTP', 'CONT', 'CHLD', 'TTIN', 'TTOU', 'IO', 'XCPU', 'XFSZ'];
  if (args[0] === '-l') {
    ctx.out(sigs.join(' ') + '\n');
    return 0;
  }
  let sig = 15;
  let rest = args;
  const m = /^-(?:s)?(\w*)$/.exec(args[0] ?? '');
  if (m && args[0] !== '-') {
    let name = m[1];
    if (args[0] === '-s') [name, rest] = [args[1], args.slice(1)];
    const idx = /^\d+$/.test(name) ? Number(name) : sigs.indexOf(name.replace(/^SIG/, '')) + 1;
    if (!idx && name !== '0') {
      ctx.err(`ksh: kill: ${name}: bad signal specification.\n`);
      return 1;
    }
    sig = idx;
    rest = args.slice(args[0] === '-s' ? 2 : 1);
  }
  if (!rest.length) return usage(ctx, 'kill [-s SignalName | -SignalNumber] ProcessID ...');
  const o = ctx.state.os;
  let status = 0;
  for (const a of rest) {
    const pid = Number(a);
    const proc = o.procs.find((x) => x.pid === pid);
    const srv = o.srv.find((s) => s.pid === pid);
    if (!Number.isInteger(pid) || (!proc && !srv)) {
      ctx.err(`ksh: kill: ${a}: 0403-003 The specified process does not exist.\n`);
      status = 1;
      continue;
    }
    if (sig === 0 || sig === 1 || pid === 1 || sig === 17 || sig === 19) continue;
    if (proc) o.procs.splice(o.procs.indexOf(proc), 1);
    else srv.pid = null;
  }
  return status;
}

export async function sleep(ctx, args) {
  if (!/^\d+$/.test(args[0] ?? '')) return usage(ctx, 'sleep Seconds');
  return 0;
}

export function who(ctx, args) {
  const o = ctx.state.os;
  const tz = ctx.state.tz;
  const login = new Date(ctx.vfs.now() - 20 * 60000);
  const p = getopt(args, 'bHTuqmr');
  if (p.bad) return badFlag(ctx, 'who', p, 'who [-a | -bdHlmpqrstTu] [File] | who am { i | I }');
  const stamp = (d) => {
    const x = dateParts(d, tz);
    return `${x.mon} ${String(x.day).padStart(2, ' ')} ${x.hh}:${x.mm}`;
  };
  if (p.flags.has('b')) ctx.out(`   .        system boot ${stamp(o.boot)}\n`);
  else if (p.flags.has('q')) ctx.out(`${ctx.state.user}\n# users=1\n`);
  else if (args.join(' ').replace(/\s+/g, ' ') === 'am i' || p.flags.has('m')) ctx.out(`${pad(ctx.state.user, 10)} ${pad('pts/0', 12)} ${stamp(login)}     (10.10.10.5)\n`);
  else ctx.out(`${p.flags.has('H') ? 'Name       State    Time             Idle Comment\n' : ''}${pad(ctx.state.user, 10)} ${pad('pts/0', 12)} ${stamp(login)}     (10.10.10.5)\n`);
  return 0;
}

export function uptime(ctx) {
  const o = ctx.state.os;
  const secs = Math.floor((ctx.vfs.now() - o.boot) / 1000);
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const x = dateParts(ctx.vfs.now(), ctx.state.tz);
  const h12 = Number(x.hh) % 12 || 12;
  ctx.out(`  ${z2(h12)}:${x.mm}${Number(x.hh) < 12 ? 'AM' : 'PM'}   up ${d} day${d === 1 ? '' : 's'},  ${h}:${z2(m)},  1 user,  load average: 0.12, 0.09, 0.07\n`);
  return 0;
}

export function env(ctx) {
  const e = ctx.shell.env;
  ctx.out(Object.entries(e).map(([k, v]) => `${k}=${v}\n`).join(''));
  return 0;
}

// ksh의 export: 인자가 없으면 `export NAME=값` 목록. 엔진 내장(bash식 declare -x 목록)보다 이쪽이 우선한다.
export function exportCmd(ctx, args) {
  const e = ctx.state.env;
  const list = args[0] === '-p' ? args.slice(1) : args;
  if (!list.length) {
    const q = (v) => (/^[\w./:@%+,=-]*$/.test(v) ? v : `'${v.replaceAll("'", "'\\''")}'`);
    ctx.out(Object.keys(ctx.shell.env).sort().map((k) => `export ${k}=${q(ctx.shell.env[k])}\n`).join(''));
    return 0;
  }
  let status = 0;
  for (const a of list) {
    const eq = a.indexOf('=');
    const name = eq > 0 ? a.slice(0, eq) : a;
    if (!/^[A-Za-z_]\w*$/.test(name)) {
      ctx.err(`ksh: export: ${a}: is not an identifier\n`);
      status = 1;
    } else if (eq > 0) e[name] = a.slice(eq + 1);
  }
  return status;
}

const BUILTINS = ['cd', 'print', 'whence', 'kill', 'echo', 'pwd', 'umask', 'ulimit', 'history', 'alias', 'type', 'sleep'];
export function whence(ctx, args) {
  const p = getopt(args, 'vp');
  if (p.bad) return badFlag(ctx, 'whence', p, 'whence [-pv] Name ...');
  let status = 0;
  for (const n of p.rest) {
    const path = ['/usr/bin/', '/usr/sbin/'].map((d) => d + n).find((x) => ctx.vfs.stat(x, '/'));
    if (BUILTINS.includes(n) && !p.flags.has('p')) ctx.out(p.flags.has('v') ? `${n} is a shell builtin\n` : `${n}\n`);
    else if (path) ctx.out(p.flags.has('v') ? `${n} is ${path}\n` : `${path}\n`);
    else {
      if (p.flags.has('v')) ctx.out(`${n} not found\n`);
      status = 1;
    }
  }
  return status;
}

export function umask(ctx, args) {
  const o = ctx.state.os;
  if (!args.length) ctx.out(o.umask + '\n');
  else if (args[0] === '-S') {
    const m = parseInt(o.umask, 8);
    const sym = (b) => ['r', 'w', 'x'].filter((c, i) => !((b >> (2 - i)) & 1)).join('');
    ctx.out(`u=${sym((m >> 6) & 7)},g=${sym((m >> 3) & 7)},o=${sym(m & 7)}\n`);
  } else if (/^[0-7]{3,4}$/.test(args[0])) o.umask = args[0].padStart(3, '0');
  else {
    ctx.err(`ksh: umask: ${args[0]}: bad mask value.\n`);
    return 1;
  }
  return 0;
}

export function ulimit(ctx, args) {
  if (args[0] === '-a') {
    ctx.out('time(seconds)        unlimited\nfile(blocks)         unlimited\ndata(kbytes)         unlimited\nstack(kbytes)        4194304\nmemory(kbytes)       unlimited\ncoredump(blocks)     unlimited\nnofiles(descriptors) 2000\nthreads(per process) unlimited\nprocesses(per user)  unlimited\n');
    return 0;
  }
  const map = { '-n': '2000', '-s': '4194304', '-f': 'unlimited', '-d': 'unlimited', '-t': 'unlimited', '-c': 'unlimited', '-m': 'unlimited', '-u': 'unlimited' };
  if (!args.length) ctx.out('unlimited\n');
  else if (map[args[0]]) ctx.out(map[args[0]] + '\n');
  else {
    ctx.err(`ksh: ulimit: ${args[0]}: bad option\n`);
    return 1;
  }
  return 0;
}

// ---- df ----

export function dfRows(ctx) {
  const st = ctx.state;
  return st.os.fss
    .filter((f) => st.os.mounted.includes(f.mount))
    .map((f) => {
      const lv = lvOf(st, f.lv);
      const sizeMB = lvMB(st, lv);
      return { dev: `/dev/${f.lv}`, mount: f.mount, sizeMB, usedMB: Math.min(lv.usedMB, sizeMB) };
    });
}

export function df(ctx, args) {
  const p = getopt(args, 'kmgPIitv');
  if (p.bad) return badFlag(ctx, 'df', p, 'df [-P] [-I | -i] [-k | -m | -g | -t] [-v] [FileSystem | File ...]');
  const f = p.flags;
  let rows = dfRows(ctx);
  if (p.rest.length) {
    const sel = [];
    for (const a of p.rest) {
      const r = ctx.vfs.lookup(a, ctx.state.cwd);
      const hit = r && rows.filter((x) => r.path === x.mount || r.path.startsWith(x.mount === '/' ? '/' : x.mount + '/') || x.dev === a).sort((x, y) => y.mount.length - x.mount.length)[0];
      const byDev = rows.find((x) => x.dev === a || x.mount === a);
      const h = byDev ?? hit;
      if (!h) {
        ctx.err(`df: ${a} is not a valid file system or path.\n`);
        return 1;
      }
      sel.push(h);
    }
    rows = [...new Set(sel)];
  }
  const unitHdr = f.has('g') ? 'GB blocks' : f.has('m') ? 'MB blocks' : f.has('k') ? '1024-blocks' : '512-blocks';
  const conv = (mb) => (f.has('g') ? (mb / 1024).toFixed(2) : f.has('m') ? mb.toFixed(2) : f.has('k') ? String(Math.round(mb * 1024)) : String(Math.round(mb * 2048)));
  const w = Math.max(10, unitHdr.length);
  const inode = (r) => {
    const used = 50 + Math.round(r.usedMB * 9);
    const pct = Math.max(1, Math.floor((used / (r.sizeMB * 512)) * 100));
    return { used, pct };
  };
  if (f.has('P')) {
    return dfPosix(ctx, rows, f, conv, unitHdr);
  }
  ctx.out(`${pad('Filesystem', 14)}${lpad(unitHdr, w)}${lpad('Free', 10)}${lpad('%Used', 6)}${lpad('Iused', 9)}${lpad('%Iused', 7)} Mounted on\n`);
  for (const r of rows) {
    const i = inode(r);
    const pct = Math.ceil((r.usedMB / r.sizeMB) * 100);
    ctx.out(`${pad(r.dev, 14)}${lpad(conv(r.sizeMB), w)}${lpad(conv(r.sizeMB - r.usedMB), 10)}${lpad(pct + '%', 6)}${lpad(i.used, 9)}${lpad(i.pct + '%', 7)} ${r.mount}\n`);
  }
  if (!p.rest.length) ctx.out(`${pad('/proc', 14)}${lpad('-', w)}${lpad('-', 10)}${lpad('-', 6)}${lpad('-', 9)}${lpad('-', 7)} /proc\n`);
  return 0;
}

function dfPosix(ctx, rows, f, conv, unitHdr) {
  const hdr = ['Filesystem', unitHdr, 'Used', 'Available', 'Capacity', 'Mounted on'];
  const body = rows.map((r) => [r.dev, conv(r.sizeMB), conv(r.usedMB), conv(r.sizeMB - r.usedMB), Math.ceil((r.usedMB / r.sizeMB) * 100) + '%', r.mount]);
  const w = hdr.map((h, i) => Math.max(h.length, ...body.map((b) => b[i].length)));
  const line = (c) => c.map((x, i) => (i === 0 ? pad(x, w[0]) : i === c.length - 1 ? ` ${x}` : ` ${lpad(x, w[i])}`)).join('');
  ctx.out(line(hdr) + '\n');
  for (const b of body) ctx.out(line(b) + '\n');
  return 0;
}

