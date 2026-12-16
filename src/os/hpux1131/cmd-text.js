import { FsError } from '../../vfs.js';
import { coreCommands, getopts, badOpt, wrap, lpad } from './lib.js';

function lines(text) {
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

function readAll(ctx, name, files, each) {
  let status = 0;
  for (const f of files.length ? files : ['-']) {
    try {
      each(f, f === '-' ? ctx.stdin : ctx.vfs.readFile(f, ctx.state.cwd));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`${name}: cannot open ${f}\n`);
      status = 1;
    }
  }
  return status;
}

export function echo(ctx, args) {
  let s = args.join(' ');
  let nl = true;
  const c = s.indexOf('\\c');
  if (c >= 0) {
    s = s.slice(0, c);
    nl = false;
  }
  s = s.replace(/\\(0[0-7]{1,3}|[nt\\bfr])/g, (m, k) => {
    if (k[0] === '0') return String.fromCharCode(parseInt(k.slice(1), 8));
    return { n: '\n', t: '\t', '\\': '\\', b: '\b', f: '\f', r: '\r' }[k];
  });
  ctx.out(s + (nl ? '\n' : ''));
  return 0;
}

const headTailTr = (n) => [[new RegExp(`^${n}: (.*): No such file or directory$`, 'gm'), `${n}: cannot open $1`]];
export const head = wrap('head', { opts: '', valued: 'n', digits: true, usage: 'head [-n count] [file ...]' }, (ctx, a) => coreCommands.head(ctx, a));
export const tail = wrap('tail', { opts: 'fr', valued: 'n', digits: true, usage: 'tail [-f | -r] [-n number] [file]', strip: 'fr', tr: headTailTr('tail') }, (ctx, a) => coreCommands.tail(ctx, a));

export function wc(ctx, args) {
  const p = getopts(args, 'lwcm');
  if (p.bad) return badOpt(ctx, 'wc', 'wc [-c|-m] [-lw] [file ...]', p.bad, 2);
  const f = p.flags;
  const cols = [];
  const any = f.size > 0;
  if (!any || f.has('l')) cols.push('l');
  if (!any || f.has('w')) cols.push('w');
  if (!any || f.has('c') || f.has('m')) cols.push('c');
  const rows = [];
  const status = readAll(ctx, 'wc', p.rest, (name, text) => {
    rows.push({ name: p.rest.length ? name : '', l: (text.match(/\n/g) || []).length, w: text.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(text).length });
  });
  if (rows.length > 1) rows.push({ name: 'total', l: rows.reduce((a, r) => a + r.l, 0), w: rows.reduce((a, r) => a + r.w, 0), c: rows.reduce((a, r) => a + r.c, 0) });
  for (const r of rows) ctx.out(cols.map((k) => lpad(r[k], 8)).join('') + (r.name ? ` ${r.name}` : '') + '\n');
  return status;
}

const grepImpl = (extra) => wrap('grep', {
  opts: 'ivnclhEFqs',
  valued: 'e',
  usage: 'grep [-E|-F] [-c|-l|-q] [-bhinsvx] -e pattern_list ... [-f pattern_file] ... [file ...]',
  strip: 'qs',
  status: 2,
  tr: [[/^grep: (.*): No such file or directory$/gm, "grep: can't open $1"], [/^Usage: grep.*\n/gm, 'usage: grep [-E|-F] [-c|-l|-q] [-bhinsvx] -e pattern_list ... [file ...]\n']],
}, (ctx, a, p, raw) => {
  const c2 = { ...ctx, out: p.flags.has('q') ? () => {} : ctx.out, err: p.flags.has('s') ? () => {} : ctx.err };
  const args = extra ? [extra, ...a] : a;
  return coreCommands.grep({ ...c2, isTty: false }, args);
});

export const grep = grepImpl('');
export const egrep = grepImpl('-E');
export const fgrep = grepImpl('-F');

function splitFields(line, sep) {
  return sep ? line.split(sep) : line.trim().split(/\s+/);
}

export function sort(ctx, args) {
  const p = getopts(args, 'nruSbfdc', 'tko');
  if (p.bad) return badOpt(ctx, 'sort', 'sort [-m] [-o output] [-bdfinru] [-t char] [-k keydef] [file ...]', p.bad, 2);
  const f = p.flags;
  let all = [];
  const st = readAll(ctx, 'sort', p.rest, (_, t) => all.push(...lines(t)));
  const key = (l) => {
    if (!p.vals.k) return l;
    const [a, b] = p.vals.k.split(',');
    const fs = splitFields(l, p.vals.t);
    return fs.slice(Number(a) - 1, b ? Number(b) : Number(a)).join(p.vals.t ?? ' ');
  };
  const num = (s) => {
    const m = /^\s*(-?\d+(?:\.\d+)?)/.exec(s);
    return m ? Number(m[1]) : 0;
  };
  const norm = (s) => (f.has('f') ? s.toLowerCase() : s);
  all.sort((x, y) => {
    const a = key(x);
    const b = key(y);
    let r = f.has('n') ? num(a) - num(b) : norm(a) < norm(b) ? -1 : norm(a) > norm(b) ? 1 : 0;
    if (r === 0 && p.vals.k) r = x < y ? -1 : x > y ? 1 : 0;
    return f.has('r') ? -r : r;
  });
  if (f.has('u')) all = all.filter((l, i) => i === 0 || key(l) !== key(all[i - 1]));
  const out = all.length ? all.join('\n') + '\n' : '';
  if (p.vals.o) ctx.vfs.writeFile(p.vals.o, ctx.state.cwd, out, { owner: ctx.state.user, group: 'sys' });
  else ctx.out(out);
  return st;
}

export function uniq(ctx, args) {
  const p = getopts(args, 'cdu');
  if (p.bad) return badOpt(ctx, 'uniq', 'uniq [-c|-d|-u] [input [output]]', p.bad, 2);
  const src = [];
  const st = readAll(ctx, 'uniq', p.rest.slice(0, 1), (_, t) => src.push(...lines(t)));
  const groups = [];
  for (const l of src) {
    if (groups.length && groups[groups.length - 1].l === l) groups[groups.length - 1].n++;
    else groups.push({ l, n: 1 });
  }
  for (const g of groups) {
    if (p.flags.has('d') && g.n < 2) continue;
    if (p.flags.has('u') && g.n > 1) continue;
    ctx.out(p.flags.has('c') ? `${lpad(g.n, 4)} ${g.l}\n` : `${g.l}\n`);
  }
  return st;
}

export function cut(ctx, args) {
  const p = getopts(args, 'ns', 'cdf');
  if (p.bad) return badOpt(ctx, 'cut', 'cut -b list [-n] [file ...]  |  cut -c list [file ...]  |  cut -f list [-d delim] [-s] [file ...]', p.bad, 2);
  const spec = p.vals.c ?? p.vals.f;
  if (!spec) {
    ctx.err('cut: option -c or -f must be specified\n');
    return 2;
  }
  const ranges = spec.split(',').map((r) => {
    const [a, b] = r.split('-');
    return [a === '' ? 1 : Number(a), b === undefined ? Number(a) : b === '' ? Infinity : Number(b)];
  });
  const inR = (i) => ranges.some(([a, b]) => i >= a && i <= b);
  const delim = p.vals.d ?? '\t';
  return readAll(ctx, 'cut', p.rest, (_, t) => {
    for (const l of lines(t)) {
      if (p.vals.c) ctx.out([...l].filter((_, i) => inR(i + 1)).join('') + '\n');
      else if (!l.includes(delim)) {
        if (!p.flags.has('s')) ctx.out(l + '\n');
      } else ctx.out(l.split(delim).filter((_, i) => inR(i + 1)).join(delim) + '\n');
    }
  });
}

function expandSet(s) {
  const classes = { '[:upper:]': 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '[:lower:]': 'abcdefghijklmnopqrstuvwxyz', '[:digit:]': '0123456789', '[:space:]': ' \t\n', '[:alpha:]': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz' };
  let t = s;
  for (const [k, v] of Object.entries(classes)) t = t.split(k).join(v);
  t = t.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  const out = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i + 1] === '-' && i + 2 < t.length) {
      for (let c = t.charCodeAt(i); c <= t.charCodeAt(i + 2); c++) out.push(String.fromCharCode(c));
      i += 2;
    } else out.push(t[i]);
  }
  return out;
}

export function tr(ctx, args) {
  const p = getopts(args, 'dsc');
  if (p.bad) return badOpt(ctx, 'tr', 'tr [-cds] [string1 [string2]]', p.bad, 2);
  if (!p.rest.length) {
    ctx.err('usage: tr [-cds] [string1 [string2]]\n');
    return 2;
  }
  const a = expandSet(p.rest[0]);
  const b = p.rest[1] ? expandSet(p.rest[1]) : [];
  let out = '';
  let prev = null;
  for (const ch of ctx.stdin) {
    const inA = a.includes(ch) !== p.flags.has('c');
    let o = ch;
    if (inA && p.flags.has('d')) continue;
    if (inA && b.length) o = b[Math.min(a.indexOf(ch), b.length - 1)] ?? b[b.length - 1];
    if (p.flags.has('s') && inA && prev === o) continue;
    out += o;
    prev = inA ? o : null;
  }
  ctx.out(out);
  return 0;
}

export function tee(ctx, args) {
  const p = getopts(args, 'ai');
  if (p.bad) return badOpt(ctx, 'tee', 'tee [-a] [-i] [file ...]', p.bad, 2);
  ctx.out(ctx.stdin);
  for (const f of p.rest) {
    try {
      ctx.vfs.writeFile(f, ctx.state.cwd, ctx.stdin, { append: p.flags.has('a'), owner: ctx.state.user, group: 'sys' });
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`tee: cannot open ${f}\n`);
    }
  }
  return 0;
}

const pager = (name) => (ctx, args) => {
  const p = getopts(args, 'cdfsu', 'n');
  if (p.bad) return badOpt(ctx, name, `${name} [-cdflsu] [-n number] [+linenumber | +/pattern/] [file ...]`, p.bad, 1);
  return readAll(ctx, name, p.rest, (_, t) => ctx.out(t));
};
export const more = pager('more');
export const pg = pager('pg');

export function env(ctx, args) {
  if (args.length) {
    ctx.err('env: command execution is not supported in this simulator\n');
    return 126;
  }
  const e = { ...ctx.state.env, LOGNAME: ctx.state.user, PWD: ctx.state.cwd, TZ: 'KST-9', TERM: 'vt100' };
  for (const k of Object.keys(e)) ctx.out(`${k}=${e[k]}\n`);
  return 0;
}

export function exportCmd(ctx, args) {
  if (!args.length) {
    for (const k of Object.keys(ctx.state.env).sort()) ctx.out(`export ${k}\n`);
    return 0;
  }
  for (const a of args) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(a);
    if (!m) {
      ctx.err(`sh: export: ${a}: bad variable name\n`);
      return 1;
    }
    if (m[2] !== undefined) ctx.state.env[m[1]] = m[2];
  }
  return 0;
}

export function unset(ctx, args) {
  for (const a of args) delete ctx.state.env[a];
  return 0;
}
