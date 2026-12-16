import { FsError } from '../vfs.js';
import { parseArgs } from './util.js';

export function echo(ctx, args) {
  let nl = true;
  let esc = false;
  let i = 0;
  for (; i < args.length; i++) {
    const m = args[i].match(/^-([neE]+)$/);
    if (!m) break;
    if (m[1].includes('n')) nl = false;
    if (m[1].includes('e')) esc = true;
    if (m[1].includes('E')) esc = false;
  }
  let s = args.slice(i).join(' ');
  if (esc) s = s.replace(/\\([nt\\])/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));
  ctx.out(s + (nl ? '\n' : ''));
  return 0;
}

function readInputs(ctx, name, files, each) {
  let status = 0;
  const list = files.length ? files : ['-'];
  for (const f of list) {
    try {
      each(f === '-' ? '(standard input)' : f, f === '-' ? ctx.stdin : ctx.vfs.readFile(f, ctx.state.cwd), list.length > 1);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`${name}: ${f}: ${e.message}\n`);
      status = 1;
    }
  }
  return status;
}

function lines(text) {
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

function headTail(name) {
  return (ctx, args) => {
    const norm = args.map((a, i) => (/^-\d+$/.test(a) && !/^(-n|--lines)$/.test(args[i - 1] ?? '') ? `-n${a.slice(1)}` : a));
    const p = parseArgs(norm, { short: 'q', valued: 'n', long: { lines: 'n' } });
    if (p.error) {
      ctx.err(`${name}: ${p.error}\nTry '${name} --help' for more information.\n`);
      return 1;
    }
    const m = /^([+-]?)(\d+)$/.exec(p.vals.n ?? '10');
    if (!m) {
      ctx.err(`${name}: invalid number of lines: \u2018${p.vals.n}\u2019\n`);
      return 1;
    }
    const sign = m[1];
    const n = Number(m[2]);
    let first = true;
    return readInputs(ctx, name, p.rest, (label, text, multi) => {
      if (multi) ctx.out(`${first ? '' : '\n'}==> ${label} <==\n`);
      first = false;
      const l = lines(text);
      let sel;
      if (name === 'head') sel = sign === '-' ? l.slice(0, Math.max(0, l.length - n)) : l.slice(0, n);
      else if (sign === '+') sel = l.slice(Math.max(0, n - 1));
      else sel = n === 0 ? [] : l.slice(-n);
      if (sel.length) ctx.out(sel.join('\n') + '\n');
    });
  };
}

export const head = headTail('head');
export const tail = headTail('tail');

export function wc(ctx, args) {
  const p = parseArgs(args, { short: 'lwc', long: { lines: 'l', words: 'w', bytes: 'c' } });
  if (p.error) {
    ctx.err(`wc: ${p.error}\nTry 'wc --help' for more information.\n`);
    return 1;
  }
  const any = p.flags.size > 0;
  const cols = [];
  if (!any || p.flags.has('l')) cols.push('l');
  if (!any || p.flags.has('w')) cols.push('w');
  if (!any || p.flags.has('c')) cols.push('c');
  const rows = [];
  const status = readInputs(ctx, 'wc', p.rest, (label, text) => {
    const bytes = new TextEncoder().encode(text).length;
    rows.push({
      label: p.rest.length ? label : '',
      l: (text.match(/\n/g) || []).length,
      w: text.split(/\s+/).filter(Boolean).length,
      c: bytes,
    });
  });
  if (rows.length > 1) rows.push({ label: 'total', l: 0, w: 0, c: 0, ...Object.fromEntries(['l', 'w', 'c'].map((k) => [k, rows.reduce((a, r) => a + r[k], 0)])) });
  const width = cols.length === 1 && rows.length === 1 ? 0 : p.rest.length ? String(Math.max(...rows.map((r) => r.c))).length : 7;
  for (const r of rows) {
    ctx.out(cols.map((k) => String(r[k]).padStart(width)).join(' ') + (r.label ? ` ${r.label}` : '') + '\n');
  }
  return status;
}

function bre(pat) {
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
}

export function grep(ctx, args) {
  let color = false;
  const clean = args.filter((a) => {
    const m = a.match(/^--color(?:=(.*))?$/);
    if (!m) return true;
    color = m[1] === 'always' || ((m[1] === undefined || m[1] === 'auto') && ctx.isTty);
    return false;
  });
  const p = parseArgs(clean, {
    short: 'ivncErRFlLhHqsxw',
    valued: 'e',
    long: { 'ignore-case': 'i', 'invert-match': 'v', 'line-number': 'n', count: 'c', 'extended-regexp': 'E', recursive: 'r', 'fixed-strings': 'F', 'files-with-matches': 'l' },
  });
  if (p.error) {
    ctx.err(`grep: ${p.error}\nUsage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n`);
    return 2;
  }
  const rest = [...p.rest];
  const pattern = p.vals.e ?? rest.shift();
  if (pattern === undefined) {
    ctx.err("Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n");
    return 2;
  }
  const f = p.flags;
  let re;
  try {
    const posix = { digit: '0-9', alpha: 'a-zA-Z', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: ' \\t\\n\\r\\f\\v', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~' };
    const cls = (s) => s.replace(/\[:(\w+):\]/g, (m, k) => posix[k] ?? m);
    const src = f.has('F') ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : cls(f.has('E') ? pattern : bre(pattern));
    const wrapped = f.has('x') ? `^(?:${src})$` : f.has('w') ? '\\b(?:' + src + ')\\b' : src;
    re = new RegExp(wrapped, f.has('i') ? 'i' : '');
  } catch {
    ctx.err('grep: Invalid regular expression\n');
    return 2;
  }
  const recursive = f.has('r') || f.has('R');
  const targets = [];
  let status = 1;
  const collect = (shown, abs, node) => {
    if (node.type === 'd') {
      for (const k of Object.keys(node.children).sort()) collect(shown === '' ? k : `${shown.replace(/\/$/, '')}/${k}`, `${abs}/${k}`, node.children[k]);
    } else targets.push({ shown, text: node.content ?? '' });
  };
  if (!rest.length && !recursive) targets.push({ shown: '(standard input)', text: ctx.stdin });
  for (const t of rest.length ? rest : recursive ? ['.'] : []) {
    const r = ctx.vfs.lookup(t, ctx.state.cwd);
    if (!r) {
      if (!f.has('s')) ctx.err(`grep: ${t}: No such file or directory\n`);
      status = 2;
    } else if (r.node.type === 'd' && !recursive) {
      ctx.err(`grep: ${t}: Is a directory\n`);
      status = 2;
    } else collect(t === '.' && !rest.length ? '' : t, r.path, r.node);
  }
  const prefix = (targets.length > 1 || recursive) && !f.has('h');
  const g = new RegExp(re.source, re.flags + 'g');
  for (const t of targets) {
    let count = 0;
    for (const [idx, line] of lines(t.text).entries()) {
      if (re.test(line) === f.has('v')) continue;
      count++;
      if (f.has('c') || f.has('l')) continue;
      let shown = line;
      if (color && !f.has('v')) shown = line.replace(g, (m) => (m ? `\x1b[01;31m${m}\x1b[0m` : m));
      const nm = prefix ? (color ? `\x1b[35m${t.shown}\x1b[0m\x1b[36m:\x1b[0m` : `${t.shown}:`) : '';
      const ln = f.has('n') ? (color ? `\x1b[32m${idx + 1}\x1b[0m\x1b[36m:\x1b[0m` : `${idx + 1}:`) : '';
      if (!f.has('q')) ctx.out(`${nm}${ln}${shown}\n`);
    }
    if (count && status !== 2) status = 0;
    if (f.has('c') && !f.has('q')) ctx.out(`${prefix ? t.shown + ':' : ''}${count}\n`);
    if (f.has('l') && count && !f.has('q')) ctx.out(`${t.shown}\n`);
  }
  return status;
}
