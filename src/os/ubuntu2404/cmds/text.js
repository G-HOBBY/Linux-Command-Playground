// 텍스트 처리: sort, uniq, cut, tr, sed, awk, diff, tee, xargs, less, more, nl, tac, rev, paste, basename, dirname, realpath, readlink, seq, base64
import { allowed } from '../lib.js';
import { execLine } from './core.js';

function readInputs(ctx, name, files) {
  const list = [];
  let ok = true;
  if (!files.length) return { list: [{ name: '-', text: ctx.stdin ?? '' }], ok };
  for (const f of files) {
    if (f === '-') {
      list.push({ name: '-', text: ctx.stdin ?? '' });
      continue;
    }
    const node = ctx.vfs.stat(f, ctx.state.cwd);
    if (!node) {
      ctx.err(`${name}: ${f}: No such file or directory\n`);
      ok = false;
    } else if (node.type === 'd') {
      ctx.err(`${name}: ${f}: Is a directory\n`);
      ok = false;
    } else if (!allowed(ctx, node, 4)) {
      ctx.err(`${name}: ${f}: Permission denied\n`);
      ok = false;
    } else list.push({ name: f, text: node.content });
  }
  return { list, ok };
}

const lines = (t) => {
  if (t === '') return [];
  const a = t.split('\n');
  if (a[a.length - 1] === '') a.pop();
  return a;
};

function opts(ctx, name, args, short, valued = '') {
  const flags = new Set();
  const vals = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--') && a.length > 2) {
      const [k, v] = a.slice(2).split('=');
      flags.add(k);
      if (v !== undefined) vals[k] = v;
    } else if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valued.includes(c)) {
          vals[c] = a.slice(j + 1) || args[++i];
          break;
        }
        if (!short.includes(c)) {
          ctx.err(`${name}: invalid option -- '${c}'\nTry '${name} --help' for more information.\n`);
          return null;
        }
        flags.add(c);
      }
    } else rest.push(a);
  }
  return { flags, vals, rest };
}

export function sort(ctx, args) {
  const o = opts(ctx, 'sort', args, 'nrufbhVcCsMdi', 'tkoT');
  if (!o) return 2;
  const { flags: f, vals, rest } = o;
  const { list, ok } = readInputs(ctx, 'sort', rest);
  let ls = list.flatMap((i) => lines(i.text));
  const key = vals.k ? Number(vals.k.split(/[,.]/)[0]) : null;
  const sep = vals.t ?? null;
  const field = (l) => {
    if (!key) return l;
    const p = sep === null ? l.trim().split(/\s+/) : l.split(sep);
    return p.slice(key - 1).join(sep ?? ' ');
  };
  const num = (s) => {
    const m = /^\s*(-?\d+(\.\d+)?)/.exec(s);
    return m ? Number(m[1]) : 0;
  };
  const hum = (s) => {
    const m = /^\s*(\d+(\.\d+)?)([KMGT]?)/i.exec(s);
    if (!m) return 0;
    return Number(m[1]) * 1024 ** ('KMGT'.indexOf(m[3].toUpperCase()) + 1);
  };
  const ver = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  let cmp = (a, b) => {
    const x = field(a);
    const y = field(b);
    if (f.has('n') || f.has('numeric-sort')) return num(x) - num(y);
    if (f.has('h')) return hum(x) - hum(y);
    if (f.has('V')) return ver(x, y);
    if (f.has('M')) return MON.indexOf(x.trim().slice(0, 3).toLowerCase()) - MON.indexOf(y.trim().slice(0, 3).toLowerCase());
    const xx = f.has('f') ? x.toLowerCase() : x;
    const yy = f.has('f') ? y.toLowerCase() : y;
    return xx.localeCompare(yy, 'en', { sensitivity: 'variant' });
  };
  if (f.has('c') || f.has('C')) {
    for (let i = 1; i < ls.length; i++) {
      if (cmp(ls[i - 1], ls[i]) > 0) {
        if (f.has('c')) ctx.err(`sort: ${rest[0] ?? '-'}:${i + 1}: disorder: ${ls[i]}\n`);
        return 1;
      }
    }
    return 0;
  }
  ls = ls.map((l, i) => [l, i]).sort((a, b) => cmp(a[0], b[0]) || (f.has('s') ? a[1] - b[1] : a[0].localeCompare(b[0], 'en'))).map((x) => x[0]);
  if (f.has('r') || f.has('reverse')) ls.reverse();
  if (f.has('u') || f.has('unique')) ls = ls.filter((l, i) => i === 0 || cmp(ls[i - 1], l) !== 0);
  const text = ls.length ? ls.join('\n') + '\n' : '';
  if (vals.o) ctx.vfs.writeFile(vals.o, ctx.state.cwd, text, { owner: ctx.state.user, group: ctx.state.user });
  else ctx.out(text);
  return ok ? 0 : 2;
}

export function uniq(ctx, args) {
  const o = opts(ctx, 'uniq', args, 'cdui', 'fsw');
  if (!o) return 1;
  const { flags: f, rest } = o;
  const { list, ok } = readInputs(ctx, 'uniq', rest.slice(0, 1));
  const ls = lines(list[0]?.text ?? '');
  const norm = (l) => (f.has('i') ? l.toLowerCase() : l);
  const groups = [];
  for (const l of ls) {
    const g = groups[groups.length - 1];
    if (g && norm(g.l) === norm(l)) g.n++;
    else groups.push({ l, n: 1 });
  }
  for (const g of groups) {
    if (f.has('d') && g.n < 2) continue;
    if (f.has('u') && g.n > 1) continue;
    ctx.out(f.has('c') ? `${String(g.n).padStart(7)} ${g.l}\n` : `${g.l}\n`);
  }
  return ok ? 0 : 1;
}

function rangeSel(spec) {
  const r = [];
  for (const part of spec.split(',')) {
    const m = /^(\d*)-(\d*)$/.exec(part);
    if (m) r.push([m[1] ? Number(m[1]) : 1, m[2] ? Number(m[2]) : Infinity]);
    else r.push([Number(part), Number(part)]);
  }
  return (i) => r.some(([a, b]) => i >= a && i <= b);
}

export function cut(ctx, args) {
  const o = opts(ctx, 'cut', args, 's', 'dfcb');
  if (!o) return 1;
  const { flags, vals, rest } = o;
  const spec = vals.f ?? vals.c ?? vals.b;
  if (!spec) {
    ctx.err("cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.\n");
    return 1;
  }
  const sel = rangeSel(spec);
  const { list, ok } = readInputs(ctx, 'cut', rest);
  const d = vals.d ?? '\t';
  for (const l of list.flatMap((i) => lines(i.text))) {
    if (vals.f) {
      if (!l.includes(d)) {
        if (!flags.has('s')) ctx.out(l + '\n');
        continue;
      }
      ctx.out(l.split(d).filter((_, i) => sel(i + 1)).join(d) + '\n');
    } else ctx.out([...l].filter((_, i) => sel(i + 1)).join('') + '\n');
  }
  return ok ? 0 : 1;
}

const CLASS = { '[:lower:]': 'abcdefghijklmnopqrstuvwxyz', '[:upper:]': 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '[:digit:]': '0123456789', '[:space:]': ' \t\n\r\f\v', '[:alpha:]': 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', '[:alnum:]': 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', '[:punct:]': '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' };

function expandSet(s) {
  let out = s;
  for (const [k, v] of Object.entries(CLASS)) out = out.split(k).join(v);
  out = out.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
  const chars = [...out];
  const r = [];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i + 1] === '-' && i + 2 < chars.length) {
      for (let c = chars[i].codePointAt(0); c <= chars[i + 2].codePointAt(0); c++) r.push(String.fromCodePoint(c));
      i += 2;
    } else r.push(chars[i]);
  }
  return r;
}

export function tr(ctx, args) {
  const o = opts(ctx, 'tr', args, 'dcs');
  if (!o) return 1;
  const { flags: f, rest } = o;
  if (!rest.length) {
    ctx.err("tr: missing operand\nTry 'tr --help' for more information.\n");
    return 1;
  }
  if (rest.length < 2 && !f.has('d') && !f.has('s')) {
    ctx.err(`tr: missing operand after '${rest[0]}'\nTwo strings must be given when translating.\nTry 'tr --help' for more information.\n`);
    return 1;
  }
  let set1 = expandSet(rest[0]);
  const set2 = rest[1] ? expandSet(rest[1]) : [];
  const inSet1 = (c) => (f.has('c') ? !set1.includes(c) : set1.includes(c));
  let out = '';
  let last = null;
  for (const c of [...(ctx.stdin ?? '')]) {
    let r = c;
    if (f.has('d')) {
      if (inSet1(c)) continue;
    } else if (inSet1(c) && set2.length) {
      const i = set1.indexOf(c);
      r = f.has('c') ? set2[set2.length - 1] : set2[Math.min(i, set2.length - 1)];
    }
    if (f.has('s') && last === r && (set2.length ? set2.includes(r) : set1.includes(r))) continue;
    out += r;
    last = r;
  }
  ctx.out(out);
  return 0;
}

function sedScript(script) {
  const cmds = [];
  for (const part of script.split(/;|\n/)) {
    const t = part.trim();
    if (!t) continue;
    const m = /^(?:(\d+|\$|\/(?:[^/\\]|\\.)*\/)(?:,(\d+|\$|\/(?:[^/\\]|\\.)*\/))?)?\s*(!?)\s*(.*)$/.exec(t);
    const [, a1, a2, neg, rest] = m;
    const c = { a1, a2, neg: neg === '!', op: rest[0], arg: rest };
    if (rest[0] === 's') {
      const d = rest[1];
      const esc = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const sm = new RegExp(`^s${esc}((?:[^${esc}\\\\]|\\\\.)*)${esc}((?:[^${esc}\\\\]|\\\\.)*)${esc}([gpiI0-9]*)$`).exec(rest);
      if (!sm) throw new Error('unterminated `s\' command');
      c.re = sm[1].replace(/\\\(/g, '\u0001').replace(/\\\)/g, '\u0002').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/\u0001/g, '(').replace(/\u0002/g, ')').replace(/\\\+/g, '+').replace(/\\\?/g, '?').replace(/\\\|/g, '|').replace(/\\\{/g, '{').replace(/\\\}/g, '}');
      c.rep = sm[2];
      c.flags = sm[3];
    } else if (!['p', 'd', 'q'].includes(rest[0])) throw new Error(`unknown command: \`${rest[0]}'`);
    cmds.push(c);
  }
  return cmds;
}

function sedAddr(a, line, total, text) {
  if (a === undefined) return false;
  if (a === '$') return line === total;
  if (a.startsWith('/')) return new RegExp(a.slice(1, -1)).test(text);
  return Number(a) === line;
}

function sedApply(cmds, quiet, text) {
  const ls = lines(text);
  const out = [];
  const range = new Map();
  let quit = false;
  ls.forEach((orig, idx) => {
    if (quit) return;
    let l = orig;
    const n = idx + 1;
    let deleted = false;
    for (const [ci, c] of cmds.entries()) {
      let hit = c.a1 === undefined;
      if (!hit && c.a2 === undefined) hit = sedAddr(c.a1, n, ls.length, l);
      else if (!hit) {
        if (range.get(ci)) {
          hit = true;
          if (sedAddr(c.a2, n, ls.length, l) || (/^\d+$/.test(c.a2) && n >= Number(c.a2))) range.set(ci, false);
        } else if (sedAddr(c.a1, n, ls.length, l)) {
          hit = true;
          if (!(/^\d+$/.test(c.a2) && Number(c.a2) <= n)) range.set(ci, true);
        }
      }
      if (c.neg) hit = !hit;
      if (!hit) continue;
      if (c.op === 'd') {
        deleted = true;
        break;
      }
      if (c.op === 'p') out.push(l);
      else if (c.op === 'q') {
        quit = true;
        break;
      } else if (c.op === 's') {
        const re = new RegExp(c.re, (c.flags.includes('g') ? 'g' : '') + (/[iI]/.test(c.flags) ? 'i' : ''));
        const rep = c.rep.replace(/\\(\d)/g, '$$$1').replace(/(?<!\\)&/g, '$$&').replace(/\\&/g, '&');
        const before = l;
        l = l.replace(re, rep);
        if (c.flags.includes('p') && l !== before) out.push(l);
      }
    }
    if (!deleted && !quiet) out.push(l);
    if (quit && !quiet && !deleted) return;
  });
  return out.length ? out.join('\n') + '\n' : '';
}

export function sed(ctx, args) {
  const scripts = [];
  const files = [];
  let quiet = false;
  let inplace = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n' || a === '--quiet' || a === '--silent') quiet = true;
    else if (a === '-e') scripts.push(args[++i]);
    else if (a === '-i' || a.startsWith('-i') || a === '--in-place') inplace = true;
    else if (a === '-E' || a === '-r' || a === '--regexp-extended') continue;
    else if (a.startsWith('-') && a.length > 1) {
      ctx.err(`sed: invalid option -- '${a.replace(/^-+/, '')}'\nUsage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n`);
      return 1;
    } else if (!scripts.length) scripts.push(a);
    else files.push(a);
  }
  if (!scripts.length) {
    ctx.err('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n');
    return 1;
  }
  let cmds;
  try {
    cmds = sedScript(scripts.join('\n'));
  } catch (e) {
    ctx.err(`sed: -e expression #1, char ${scripts.join(';').length}: ${e.message}\n`);
    return 1;
  }
  const { list, ok } = readInputs(ctx, 'sed', files);
  for (const i of list) {
    const res = sedApply(cmds, quiet, i.text);
    if (inplace && i.name !== '-') {
      if (!allowed(ctx, ctx.vfs.stat(i.name, ctx.state.cwd), 2)) {
        ctx.err(`sed: couldn't open temporary file ${i.name.replace(/[^/]*$/, '')}sedXXXXXX: Permission denied\n`);
        return 4;
      }
      ctx.vfs.writeFile(i.name, ctx.state.cwd, res, { owner: ctx.vfs.stat(i.name, ctx.state.cwd).owner, group: ctx.vfs.stat(i.name, ctx.state.cwd).group, mode: ctx.vfs.stat(i.name, ctx.state.cwd).mode });
    } else ctx.out(res);
  }
  return ok ? 0 : 2;
}

function awkExpr(expr, ctx) {
  const e = expr.trim();
  const str = /^"((?:[^"\\]|\\.)*)"$/.exec(e);
  if (str) return () => str[1].replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  return (env) => {
    const js = e
      .replace(/\$NF/g, 'env.f[env.f.length]')
      .replace(/\$(\d+)/g, (_, n) => (n === '0' ? 'env.rec' : `env.f[${Number(n)}]`))
      .replace(/\bNR\b/g, 'env.nr')
      .replace(/\bNF\b/g, 'env.nf')
      .replace(/\b([a-zA-Z_]\w*)\b(?!\s*\()/g, (m, n) => (['env', 'Math', 'f', 'rec', 'nr', 'nf'].includes(n) ? m : `env.v.${n}`));
    try {
      const r = new Function('env', `return (${js});`)(env);
      return r === undefined || Number.isNaN(r) ? '' : r;
    } catch {
      ctx.err(`awk: syntax error at source line 1\n`);
      return '';
    }
  };
}

function awkStmts(body, ctx) {
  const out = [];
  for (const s of body.split(';').map((x) => x.trim()).filter(Boolean)) {
    const pm = /^printf?\s*(.*)$/.exec(s);
    if (pm) {
      const isF = s.startsWith('printf');
      const parts = pm[1] === '' ? ['$0'] : splitTop(pm[1]);
      if (isF) {
        const fmt = awkExpr(parts[0], ctx);
        const rest = parts.slice(1).map((x) => awkExpr(x, ctx));
        out.push((env) => {
          let i = 0;
          env.out += String(fmt(env)).replace(/%(-?\d*)(\.\d+)?([sdf])/g, (_, w, p, t) => {
            const v = rest[i++]?.(env) ?? '';
            let r = t === 'd' ? String(Math.trunc(Number(v))) : t === 'f' ? Number(v).toFixed(p ? Number(p.slice(1)) : 6) : String(v);
            const width = Math.abs(Number(w) || 0);
            r = w.startsWith('-') ? r.padEnd(width) : r.padStart(width);
            return r;
          });
        });
      } else {
        const exprs = parts.map((x) => awkExpr(x, ctx));
        out.push((env) => { env.out += exprs.map((x) => x(env)).join(' ') + '\n'; });
      }
      continue;
    }
    const am = /^([a-zA-Z_]\w*)\s*(\+=|-=|=|\+\+)\s*(.*)$/.exec(s);
    if (am) {
      const [, name, op, rhs] = am;
      const ex = op === '++' ? null : awkExpr(rhs, ctx);
      out.push((env) => {
        const cur = Number(env.v[name] ?? 0);
        env.v[name] = op === '+=' ? cur + Number(ex(env)) : op === '-=' ? cur - Number(ex(env)) : op === '++' ? cur + 1 : ex(env);
      });
      continue;
    }
    const im = /^([a-zA-Z_]\w*)\+\+$/.exec(s);
    if (im) out.push((env) => { env.v[im[1]] = Number(env.v[im[1]] ?? 0) + 1; });
  }
  return out;
}

function splitTop(s) {
  const parts = [];
  let cur = '';
  let q = false;
  for (const c of s) {
    if (c === '"') q = !q;
    if (c === ',' && !q) {
      parts.push(cur);
      cur = '';
    } else cur += c;
  }
  parts.push(cur);
  return parts.map((x) => x.trim());
}

export function awk(ctx, args) {
  let sep = null;
  let prog = null;
  const files = [];
  const pre = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-F') sep = args[++i];
    else if (a.startsWith('-F')) sep = a.slice(2);
    else if (a === '-v') {
      const [k, v] = args[++i].split('=');
      pre[k] = v;
    } else if (prog === null) prog = a;
    else files.push(a);
  }
  if (prog === null) {
    ctx.err('usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]\n');
    return 2;
  }
  const rules = [];
  const re = /(BEGIN|END)?\s*(\/(?:[^/\\]|\\.)*\/|[^{]*?)?\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(prog))) rules.push({ kind: m[1] ?? 'main', pat: (m[2] ?? '').trim(), body: awkStmts(m[3], ctx) });
  if (!rules.length) {
    const bare = prog.trim();
    rules.push({ kind: 'main', pat: bare, body: awkStmts('print', ctx) });
  }
  const env = { v: { ...pre }, f: [], nr: 0, nf: 0, rec: '', out: '' };
  const run = (kind) => {
    for (const r of rules.filter((x) => x.kind === kind)) for (const s of r.body) s(env);
  };
  const { list, ok } = readInputs(ctx, 'awk', files);
  run('BEGIN');
  for (const l of list.flatMap((i) => lines(i.text))) {
    env.nr++;
    env.rec = l;
    const fields = sep === null || sep === ' ' ? l.trim().split(/\s+/).filter(Boolean) : l.split(sep.length > 1 ? new RegExp(sep) : sep);
    env.f = ['', ...fields];
    env.nf = fields.length;
    env.f.length = fields.length + 1;
    for (const r of rules.filter((x) => x.kind === 'main')) {
      let hit = true;
      if (r.pat) hit = r.pat.startsWith('/') ? new RegExp(r.pat.slice(1, -1)).test(l) : Boolean(awkExpr(r.pat.replace(/~\s*\/(.*)\//, '').trim() || '1', ctx)(env)) && (!/~/.test(r.pat) || new RegExp(/~\s*\/(.*)\//.exec(r.pat)?.[1] ?? '').test(env.f[Number(/\$(\d+)\s*~/.exec(r.pat)?.[1] ?? 0)] ?? ''));
      if (hit) for (const s of r.body) s(env);
    }
  }
  run('END');
  ctx.out(env.out);
  return ok ? 0 : 2;
}

function lcsDiff(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push(['=', i, j]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(['-', i, j]); i++; } else { ops.push(['+', i, j]); j++; }
  }
  while (i < n) ops.push(['-', i++, j]);
  while (j < m) ops.push(['+', i, j++]);
  return ops;
}

export function diff(ctx, args) {
  const uni = args.some((a) => a === '-u' || a === '--unified');
  const files = args.filter((a) => !a.startsWith('-'));
  if (files.length !== 2) {
    ctx.err(`diff: missing operand after '${files[files.length - 1] ?? 'diff'}'\ndiff: Try 'diff --help' for more information.\n`);
    return 2;
  }
  const { list, ok } = readInputs(ctx, 'diff', files);
  if (!ok || list.length < 2) return 2;
  const a = lines(list[0].text);
  const b = lines(list[1].text);
  const ops = lcsDiff(a, b);
  if (ops.every((o) => o[0] === '=')) return 0;
  if (uni) {
    const fmt = (f) => {
      const n = ctx.vfs.stat(f, ctx.state.cwd);
      const d = new Date(n.mtime);
      const pad = (x) => String(x).padStart(2, '0');
      return `${f}\t${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.000000000 +0000`;
    };
    ctx.out(`--- ${fmt(files[0])}\n+++ ${fmt(files[1])}\n@@ -1,${a.length} +1,${b.length} @@\n`);
    for (const [k, i, j] of ops) ctx.out(k === '=' ? ` ${a[i]}\n` : k === '-' ? `-${a[i]}\n` : `+${b[j]}\n`);
    return 1;
  }
  let idx = 0;
  while (idx < ops.length) {
    if (ops[idx][0] === '=') { idx++; continue; }
    const start = idx;
    while (idx < ops.length && ops[idx][0] !== '=') idx++;
    const chunk = ops.slice(start, idx);
    const dels = chunk.filter((c) => c[0] === '-');
    const adds = chunk.filter((c) => c[0] === '+');
    const rng = (arr, key, base) => {
      if (!arr.length) return String(base);
      const f = arr[0][key] + 1;
      const l = arr[arr.length - 1][key] + 1;
      return f === l ? String(f) : `${f},${l}`;
    };
    const leftBase = chunk[0][1];
    const rightBase = chunk[0][2];
    const L = rng(dels, 1, leftBase);
    const R = rng(adds, 2, rightBase);
    const kind = dels.length && adds.length ? 'c' : dels.length ? 'd' : 'a';
    ctx.out(`${L}${kind}${R}\n`);
    for (const d of dels) ctx.out(`< ${a[d[1]]}\n`);
    if (kind === 'c') ctx.out('---\n');
    for (const d of adds) ctx.out(`> ${b[d[2]]}\n`);
  }
  return 1;
}

export function tee(ctx, args) {
  const append = args.includes('-a');
  const files = args.filter((a) => !a.startsWith('-'));
  const text = ctx.stdin ?? '';
  let st = 0;
  for (const f of files) {
    const ex = ctx.vfs.stat(f, ctx.state.cwd);
    const dir = ctx.vfs.abs(f, ctx.state.cwd).replace(/\/[^/]*$/, '') || '/';
    const d = ctx.vfs.stat(dir, '/');
    if ((ex && !allowed(ctx, ex, 2)) || (!ex && d && !allowed(ctx, d, 2))) {
      ctx.err(`tee: ${f}: Permission denied\n`);
      st = 1;
      continue;
    }
    try {
      ctx.vfs.writeFile(f, ctx.state.cwd, text, { append, owner: ctx.state.user, group: ctx.state.user });
    } catch {
      ctx.err(`tee: ${f}: No such file or directory\n`);
      st = 1;
    }
  }
  ctx.out(text);
  return st;
}

export async function xargs(ctx, args) {
  let n = null;
  let rep = null;
  let i = 0;
  for (; i < args.length; i++) {
    if (args[i] === '-n') n = Number(args[++i]);
    else if (/^-n\d+$/.test(args[i])) n = Number(args[i].slice(2));
    else if (args[i] === '-I') rep = args[++i];
    else if (args[i].startsWith('-I') && args[i].length > 2) rep = args[i].slice(2);
    else if (args[i] === '-0' || args[i] === '-r' || args[i] === '-t') continue;
    else break;
  }
  const cmd = args.slice(i).length ? args.slice(i) : ['echo'];
  const items = (ctx.stdin ?? '').split(/\s+/).filter(Boolean);
  if (!items.length) return 0;
  const q = (s) => (/^[\w./:=@%+-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`);
  let st = 0;
  if (rep) {
    for (const it of items) st = (await execLine(ctx, cmd.map((c) => q(c.split(rep).join(it))).join(' '))) || st;
    return st ? 123 : 0;
  }
  const groups = [];
  for (let k = 0; k < items.length; k += n ?? items.length) groups.push(items.slice(k, k + (n ?? items.length)));
  for (const g of groups) st = (await execLine(ctx, [...cmd, ...g].map(q).join(' '))) || st;
  return st ? 123 : 0;
}

export async function less(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length && !ctx.stdin) {
    ctx.err('Missing filename ("less --help" for help)\n');
    return 1;
  }
  const { list, ok } = readInputs(ctx, 'less', files);
  for (const i of list) ctx.out(i.text);
  return ok ? 0 : 1;
}

export const more = less;

export function nl(ctx, args) {
  const { list, ok } = readInputs(ctx, 'nl', args.filter((a) => !a.startsWith('-')));
  let n = 1;
  for (const l of list.flatMap((i) => i.text.split('\n').slice(0, -1))) ctx.out(l === '' ? '\n' : `${String(n++).padStart(6)}\t${l}\n`);
  return ok ? 0 : 1;
}

export function tac(ctx, args) {
  const { list, ok } = readInputs(ctx, 'tac', args);
  for (const l of list.flatMap((i) => lines(i.text)).reverse()) ctx.out(l + '\n');
  return ok ? 0 : 1;
}

export function rev(ctx, args) {
  const { list, ok } = readInputs(ctx, 'rev', args);
  for (const l of list.flatMap((i) => lines(i.text))) ctx.out([...l].reverse().join('') + '\n');
  return ok ? 0 : 1;
}

export function paste(ctx, args) {
  const o = opts(ctx, 'paste', args, 's', 'd');
  if (!o) return 1;
  const d = o.vals.d ?? '\t';
  const { list, ok } = readInputs(ctx, 'paste', o.rest);
  const cols = list.map((i) => lines(i.text));
  if (o.flags.has('s')) {
    for (const c of cols) ctx.out(c.join(d) + '\n');
    return ok ? 0 : 1;
  }
  const max = Math.max(0, ...cols.map((c) => c.length));
  for (let r = 0; r < max; r++) ctx.out(cols.map((c) => c[r] ?? '').join(d) + '\n');
  return ok ? 0 : 1;
}

export function basename(ctx, args) {
  const rest = args.filter((a) => !a.startsWith('-') || a.length === 1);
  if (!rest.length) {
    ctx.err("basename: missing operand\nTry 'basename --help' for more information.\n");
    return 1;
  }
  let b = rest[0].replace(/\/+$/, '').split('/').pop() || (rest[0].startsWith('/') ? '/' : '');
  const suf = rest[1] ?? args.find((a, i) => args[i - 1] === '-s');
  if (suf && b.endsWith(suf) && b !== suf) b = b.slice(0, -suf.length);
  ctx.out(b + '\n');
  return 0;
}

export function dirname(ctx, args) {
  if (!args.length) {
    ctx.err("dirname: missing operand\nTry 'dirname --help' for more information.\n");
    return 1;
  }
  for (const a of args) {
    const t = a.replace(/\/+$/, '');
    const i = t.lastIndexOf('/');
    ctx.out((i < 0 ? '.' : i === 0 ? '/' : t.slice(0, i)) + '\n');
  }
  return 0;
}

export function realpath(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    ctx.err("realpath: missing operand\nTry 'realpath --help' for more information.\n");
    return 1;
  }
  let st = 0;
  for (const f of files) {
    const r = ctx.vfs.lookup(f, ctx.state.cwd);
    if (!r && !args.includes('-m')) {
      ctx.err(`realpath: ${f}: No such file or directory\n`);
      st = 1;
    } else ctx.out((r ? r.path : ctx.vfs.abs(f, ctx.state.cwd)) + '\n');
  }
  return st;
}

export function readlink(ctx, args) {
  const f = args.filter((a) => !a.startsWith('-'));
  const canon = args.includes('-f') || args.includes('-e') || args.includes('-m');
  if (!f.length) return 1;
  const n = ctx.vfs.stat(f[0], ctx.state.cwd, false);
  if (canon) {
    const r = ctx.vfs.lookup(f[0], ctx.state.cwd);
    if (!r && args.includes('-e')) return 1;
    ctx.out((r ? r.path : ctx.vfs.abs(f[0], ctx.state.cwd)) + '\n');
    return 0;
  }
  if (!n || n.type !== 'l') return 1;
  ctx.out(n.target + '\n');
  return 0;
}

export function seq(ctx, args) {
  const nums = args.filter((a) => !a.startsWith('-') || /^-\d/.test(a));
  const w = args.includes('-w');
  const sIdx = args.indexOf('-s');
  const sep = sIdx >= 0 ? args[sIdx + 1] : '\n';
  const vals = nums.filter((a) => a !== sep || sIdx < 0).map(Number);
  if (!vals.length || vals.some(Number.isNaN)) {
    ctx.err(vals.length ? `seq: invalid floating point argument: '${nums[0]}'\nTry 'seq --help' for more information.\n` : "seq: missing operand\nTry 'seq --help' for more information.\n");
    return 1;
  }
  const [a, step, b] = vals.length === 1 ? [1, 1, vals[0]] : vals.length === 2 ? [vals[0], 1, vals[1]] : vals;
  const out = [];
  if (step === 0) {
    ctx.err("seq: invalid Zero increment value: '0'\nTry 'seq --help' for more information.\n");
    return 1;
  }
  for (let v = a; step > 0 ? v <= b : v >= b; v += step) out.push(String(v));
  const width = Math.max(...out.map((x) => x.length));
  ctx.out(out.map((x) => (w ? x.padStart(width, '0') : x)).join(sep) + (sep === '\n' ? '\n' : '\n'));
  return 0;
}

export function base64(ctx, args) {
  const dec = args.includes('-d') || args.includes('--decode');
  const files = args.filter((a) => !a.startsWith('-'));
  const { list, ok } = readInputs(ctx, 'base64', files);
  const text = list.map((i) => i.text).join('');
  if (dec) {
    try {
      ctx.out(Buffer.from(text.replace(/\s/g, ''), 'base64').toString('utf8'));
    } catch {
      ctx.err('base64: invalid input\n');
      return 1;
    }
    return ok ? 0 : 1;
  }
  const enc = Buffer.from(text, 'utf8').toString('base64');
  const wrap = args.includes('-w') ? Number(args[args.indexOf('-w') + 1]) : 76;
  ctx.out((wrap > 0 ? enc.replace(new RegExp(`(.{${wrap}})`, 'g'), '$1\n').replace(/\n$/, '') : enc) + '\n');
  return ok ? 0 : 1;
}
