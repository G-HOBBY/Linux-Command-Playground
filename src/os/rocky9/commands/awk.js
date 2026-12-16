import { FsError, lines } from '../lib.js';

// ---------- printf 서식 ----------
function esc(s) {
  return s.replace(/\\(?:([abfnrtv\\"'])|0?([0-7]{1,3})|(x[0-9a-fA-F]{1,2}))/g, (m, c, o, h) => {
    if (c) return { a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\', '"': '"', "'": "'" }[c];
    if (o) return String.fromCharCode(parseInt(o, 8));
    return String.fromCharCode(parseInt(h.slice(1), 16));
  });
}

function fmtOne(spec, conv, arg, bash) {
  const m = /^%([-+ #0]*)(\d+)?(?:\.(\d+))?$/.exec(spec);
  const flags = m[1];
  const width = Number(m[2] ?? 0);
  const prec = m[3] === undefined ? null : Number(m[3]);
  let s;
  const num = () => {
    const n = Number(arg);
    return Number.isNaN(n) ? 0 : n;
  };
  if (conv === 'd' || conv === 'i') {
    s = String(Math.trunc(num()));
    if (flags.includes('+') && !s.startsWith('-')) s = '+' + s;
    if (prec !== null) s = s.replace(/\d+/, (d) => d.padStart(prec, '0'));
  } else if (conv === 'f' || conv === 'F') {
    s = num().toFixed(prec ?? 6);
    if (flags.includes('+') && num() >= 0) s = '+' + s;
  } else if (conv === 'e') s = num().toExponential(prec ?? 6).replace(/e([+-])(\d)$/, 'e$10$2');
  else if (conv === 'g') s = String(Number(num().toPrecision(prec || 6)));
  else if (conv === 'x') s = Math.trunc(num()).toString(16);
  else if (conv === 'X') s = Math.trunc(num()).toString(16).toUpperCase();
  else if (conv === 'o') s = Math.trunc(num()).toString(8);
  else if (conv === 'c') s = typeof arg === 'number' ? String.fromCharCode(arg) : String(arg ?? '')[0] ?? '';
  else {
    s = String(arg ?? '');
    if (bash && conv === 'b') s = esc(s);
    if (prec !== null) s = s.slice(0, prec);
  }
  if (s.length < width) {
    if (flags.includes('-')) s = s.padEnd(width);
    else if (flags.includes('0') && 'dixXofeg'.includes(conv)) {
      const neg = /^[-+]/.test(s) ? s[0] : '';
      s = neg + s.slice(neg.length).padStart(width - neg.length, '0');
    } else s = s.padStart(width);
  }
  return s;
}

export function formatPrintf(fmt, args, bash = false) {
  const f = bash ? esc(fmt) : fmt;
  const re = /%(%|([-+ #0]*\d*(?:\.\d+)?)([diouxXeEfFgGcsb]))/g;
  const used = (str, list) => {
    let k = 0;
    const out = str.replace(re, (m, pct, spec, conv) => {
      if (pct === '%') return '%';
      const a = list[k++];
      return fmtOne('%' + spec, conv, a === undefined ? (conv === 's' || conv === 'c' || conv === 'b' ? '' : 0) : a, bash);
    });
    return { out, k };
  };
  let { out, k } = used(f, args);
  if (bash && args.length > k && k > 0) {
    let pos = k;
    while (pos < args.length) {
      const r = used(f, args.slice(pos));
      out += r.out;
      pos += Math.max(1, r.k);
    }
  }
  return out;
}

// ---------- awk ----------
const NUMRE = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/;
const isNumStr = (s) => typeof s === 'string' && NUMRE.test(s);
const toNum = (v) => (typeof v === 'number' ? v : Number.parseFloat(v) || 0);
const toStr = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6)))) : v === undefined ? '' : String(v));
const truthy = (v) => (typeof v === 'number' ? v !== 0 : v !== '' && v !== undefined);

function lex(src) {
  const toks = [];
  let i = 0;
  let prevValue = false;
  const KW = new Set(['BEGIN', 'END', 'print', 'printf', 'if', 'else', 'while', 'for', 'in', 'next', 'exit', 'delete', 'function', 'do', 'break', 'continue', 'getline']);
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (c === '\n') {
      toks.push({ t: 'nl' });
      i++;
      prevValue = false;
      continue;
    }
    if (/^(\d|\.\d)/.test(c + (src[i + 1] ?? ''))) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(src.slice(i));
      toks.push({ t: 'num', v: Number(m[0]) });
      i += m[0].length;
      prevValue = true;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let s = '';
      while (j < src.length && src[j] !== '"') {
        if (src[j] === '\\') {
          s += esc(src.slice(j, j + 2).replace(/^\\\//, '/'));
          j += 2;
        } else s += src[j++];
      }
      toks.push({ t: 'str', v: s });
      i = j + 1;
      prevValue = true;
      continue;
    }
    if (c === '/' && !prevValue) {
      let j = i + 1;
      let s = '';
      while (j < src.length && src[j] !== '/') {
        if (src[j] === '\\' && src[j + 1] === '/') {
          s += '/';
          j += 2;
        } else {
          s += src[j];
          j++;
        }
      }
      toks.push({ t: 're', v: s });
      i = j + 1;
      prevValue = true;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))[0];
      i += m.length;
      if (KW.has(m)) {
        toks.push({ t: 'kw', v: m });
        prevValue = false;
      } else if (src[i] === '(') {
        toks.push({ t: 'fn', v: m });
        prevValue = false;
      } else {
        toks.push({ t: 'id', v: m });
        prevValue = true;
      }
      continue;
    }
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    const op = ['**='].includes(three) ? three : ['&&', '||', '==', '!=', '<=', '>=', '++', '--', '+=', '-=', '*=', '/=', '%=', '^=', '!~', '>>'].includes(two) ? two : c;
    toks.push({ t: 'op', v: op });
    i += op.length;
    prevValue = op === ')' || op === ']' || op === '++' || op === '--' || op === '$' ? op !== '$' : false;
  }
  toks.push({ t: 'eof' });
  return toks;
}

class Parser {
  constructor(toks) {
    this.toks = toks;
    this.p = 0;
    this.noGt = 0;
    this.noIn = 0;
  }

  get tok() {
    return this.toks[this.p];
  }

  isOp(v) {
    return this.tok.t === 'op' && this.tok.v === v;
  }

  isKw(v) {
    return this.tok.t === 'kw' && this.tok.v === v;
  }

  eat(v) {
    if (!this.isOp(v)) throw new Error(`syntax error at source: expected ${v}`);
    this.p++;
  }

  skipNl() {
    while (this.tok.t === 'nl' || this.isOp(';')) this.p++;
  }

  program() {
    const rules = [];
    this.skipNl();
    while (this.tok.t !== 'eof') {
      const r = { pattern: null, action: null, kind: 'main' };
      if (this.isKw('BEGIN')) {
        this.p++;
        r.kind = 'begin';
      } else if (this.isKw('END')) {
        this.p++;
        r.kind = 'end';
      } else if (!this.isOp('{')) {
        r.pattern = this.expr();
        if (this.isOp(',')) {
          this.p++;
          r.pattern2 = this.expr();
        }
      }
      if (this.isOp('{')) r.action = this.block();
      rules.push(r);
      this.skipNl();
    }
    return rules;
  }

  block() {
    this.eat('{');
    const stmts = [];
    this.skipNl();
    while (!this.isOp('}')) {
      if (this.tok.t === 'eof') throw new Error('syntax error at source line 1: unexpected end');
      stmts.push(this.stmt());
      this.skipNl();
    }
    this.p++;
    return { k: 'block', stmts };
  }

  endStmt() {
    if (this.isOp(';') || this.tok.t === 'nl') this.p++;
  }

  stmt() {
    if (this.isOp('{')) return this.block();
    if (this.isKw('if')) {
      this.p++;
      this.eat('(');
      const c = this.expr();
      this.eat(')');
      this.skipNl();
      const th = this.stmt();
      let el = null;
      const save = this.p;
      this.skipNl();
      if (this.isKw('else')) {
        this.p++;
        this.skipNl();
        el = this.stmt();
      } else this.p = save;
      return { k: 'if', c, th, el };
    }
    if (this.isKw('while')) {
      this.p++;
      this.eat('(');
      const c = this.expr();
      this.eat(')');
      this.skipNl();
      return { k: 'while', c, body: this.stmt() };
    }
    if (this.isKw('for')) {
      this.p++;
      this.eat('(');
      if (this.tok.t === 'id' && this.toks[this.p + 1].t === 'kw' && this.toks[this.p + 1].v === 'in') {
        const v = this.tok.v;
        this.p += 2;
        const arr = this.tok.v;
        this.p++;
        this.eat(')');
        this.skipNl();
        return { k: 'forin', v, arr, body: this.stmt() };
      }
      const init = this.isOp(';') ? null : this.simple();
      this.eat(';');
      const c = this.isOp(';') ? null : this.expr();
      this.eat(';');
      const step = this.isOp(')') ? null : this.simple();
      this.eat(')');
      this.skipNl();
      return { k: 'for', init, c, step, body: this.stmt() };
    }
    const s = this.simple();
    this.endStmt();
    return s;
  }

  simple() {
    if (this.isKw('print') || this.isKw('printf')) {
      const k = this.tok.v;
      this.p++;
      const args = [];
      this.noGt++;
      let paren = false;
      if (this.isOp('(')) {
        const save = this.p;
        this.p++;
        try {
          const list = [this.expr()];
          while (this.isOp(',')) {
            this.p++;
            list.push(this.expr());
          }
          if (this.isOp(')') && !['id', 'num', 'str', 'fn'].includes(this.toks[this.p + 1].t)) {
            this.p++;
            args.push(...list);
            paren = true;
          } else this.p = save;
        } catch {
          this.p = save;
        }
      }
      if (!paren && !(this.tok.t === 'nl' || this.isOp(';') || this.isOp('}') || this.isOp('>') || this.isOp('>>') || this.tok.t === 'eof')) {
        args.push(this.expr());
        while (this.isOp(',')) {
          this.p++;
          this.skipNlInline();
          args.push(this.expr());
        }
      }
      this.noGt--;
      let redir = null;
      if (this.isOp('>') || this.isOp('>>')) {
        redir = { append: this.tok.v === '>>', target: (this.p++, this.noGt++, this.concat()) };
        this.noGt--;
      }
      return { k, args, redir };
    }
    if (this.isKw('next')) {
      this.p++;
      return { k: 'next' };
    }
    if (this.isKw('exit')) {
      this.p++;
      const e = this.isOp('}') || this.isOp(';') || this.tok.t === 'nl' || this.tok.t === 'eof' ? null : this.expr();
      return { k: 'exit', e };
    }
    if (this.isKw('delete')) {
      this.p++;
      const name = this.tok.v;
      this.p++;
      this.eat('[');
      const idx = this.expr();
      this.eat(']');
      return { k: 'delete', name, idx };
    }
    return { k: 'expr', e: this.expr() };
  }

  skipNlInline() {
    while (this.tok.t === 'nl') this.p++;
  }

  expr() {
    return this.assign();
  }

  assign() {
    const l = this.ternary();
    if (this.tok.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '^='].includes(this.tok.v) && ['var', 'field', 'idx'].includes(l.k)) {
      const op = this.tok.v;
      this.p++;
      return { k: 'assign', op, l, r: this.assign() };
    }
    return l;
  }

  ternary() {
    const c = this.or();
    if (this.isOp('?')) {
      this.p++;
      const a = this.assign();
      this.eat(':');
      const b = this.assign();
      return { k: 'tern', c, a, b };
    }
    return c;
  }

  or() {
    let l = this.and();
    while (this.isOp('||')) {
      this.p++;
      l = { k: 'or', l, r: this.and() };
    }
    return l;
  }

  and() {
    let l = this.inop();
    while (this.isOp('&&')) {
      this.p++;
      l = { k: 'and', l, r: this.inop() };
    }
    return l;
  }

  inop() {
    let l = this.match();
    while (this.isKw('in') && !this.noIn) {
      this.p++;
      const arr = this.tok.v;
      this.p++;
      l = { k: 'in', l, arr };
    }
    return l;
  }

  match() {
    let l = this.cmp();
    while (this.isOp('~') || this.isOp('!~')) {
      const neg = this.tok.v === '!~';
      this.p++;
      l = { k: 'match', l, r: this.cmp(), neg };
    }
    return l;
  }

  cmp() {
    let l = this.concat();
    while (this.tok.t === 'op' && ['<', '<=', '==', '!=', '>=', '>'].includes(this.tok.v) && !(this.tok.v === '>' && this.noGt)) {
      const op = this.tok.v;
      this.p++;
      l = { k: 'cmp', op, l, r: this.concat() };
    }
    return l;
  }

  concat() {
    let l = this.add();
    while (this.startsValue()) l = { k: 'cat', l, r: this.add() };
    return l;
  }

  startsValue() {
    const t = this.tok;
    if (['num', 'str', 're', 'id', 'fn'].includes(t.t)) return true;
    if (t.t === 'op') return ['$', '('].includes(t.v);
    return false;
  }

  add() {
    let l = this.mul();
    while (this.isOp('+') || this.isOp('-')) {
      const op = this.tok.v;
      this.p++;
      l = { k: 'bin', op, l, r: this.mul() };
    }
    return l;
  }

  mul() {
    let l = this.unary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const op = this.tok.v;
      this.p++;
      l = { k: 'bin', op, l, r: this.unary() };
    }
    return l;
  }

  unary() {
    if (this.isOp('!')) {
      this.p++;
      return { k: 'not', e: this.unary() };
    }
    if (this.isOp('-')) {
      this.p++;
      return { k: 'neg', e: this.unary() };
    }
    if (this.isOp('+')) {
      this.p++;
      return { k: 'pos', e: this.unary() };
    }
    return this.pow();
  }

  pow() {
    const base = this.postfix();
    if (this.isOp('^') || this.isOp('**')) {
      this.p++;
      return { k: 'bin', op: '^', l: base, r: this.unary() };
    }
    return base;
  }

  postfix() {
    if (this.isOp('++') || this.isOp('--')) {
      const op = this.tok.v;
      this.p++;
      return { k: 'incr', op, pre: true, l: this.primary() };
    }
    const e = this.primary();
    if ((this.isOp('++') || this.isOp('--')) && ['var', 'field', 'idx'].includes(e.k)) {
      const op = this.tok.v;
      this.p++;
      return { k: 'incr', op, pre: false, l: e };
    }
    return e;
  }

  primary() {
    const t = this.tok;
    if (t.t === 'num') {
      this.p++;
      return { k: 'num', v: t.v };
    }
    if (t.t === 'str') {
      this.p++;
      return { k: 'str', v: t.v };
    }
    if (t.t === 're') {
      this.p++;
      return { k: 're', v: t.v };
    }
    if (t.t === 'op' && t.v === '$') {
      this.p++;
      return { k: 'field', e: this.postfixNoIncr() };
    }
    if (t.t === 'op' && t.v === '(') {
      this.p++;
      const save = this.noGt;
      this.noGt = 0;
      const e = this.expr();
      this.noGt = save;
      this.eat(')');
      return { k: 'group', e };
    }
    if (t.t === 'fn') {
      this.p += 2;
      const args = [];
      const save = this.noGt;
      this.noGt = 0;
      while (!this.isOp(')')) {
        args.push(this.expr());
        if (this.isOp(',')) this.p++;
      }
      this.noGt = save;
      this.p++;
      return { k: 'call', name: t.v, args };
    }
    if (t.t === 'id') {
      this.p++;
      if (this.isOp('[')) {
        this.p++;
        const idx = this.expr();
        this.eat(']');
        return { k: 'idx', name: t.v, idx };
      }
      return { k: 'var', name: t.v };
    }
    throw new Error(`syntax error at source line 1\n context is\n\t>>> ${t.v ?? t.t} <<<`);
  }

  postfixNoIncr() {
    if (this.isOp('-')) {
      this.p++;
      return { k: 'neg', e: this.primary() };
    }
    return this.primary();
  }
}

export function runAwk(ctx, src, opts) {
  const rules = new Parser(lex(src)).program();
  const vars = { NR: 0, NF: 0, FS: opts.fs ?? ' ', OFS: ' ', ORS: '\n', RS: '\n', FILENAME: '', SUBSEP: '\x1c', ...opts.vars };
  const arrays = {};
  let rec = '';
  let fields = [];
  const split = (s) => {
    const fs = vars.FS;
    if (fs === ' ') return s.split(/[ \t\n]+/).filter(Boolean);
    if (s === '') return [];
    if (fs.length === 1 && fs !== '\\') return s.split(fs);
    if (fs === '\t') return s.split('\t');
    return s.split(new RegExp(fs));
  };
  const setRec = (s) => {
    rec = s;
    fields = split(s);
    vars.NF = fields.length;
  };
  const rebuild = () => {
    rec = fields.join(vars.OFS);
    vars.NF = fields.length;
  };
  const getField = (n) => {
    n = Math.trunc(toNum(n));
    if (n === 0) return rec;
    return fields[n - 1] ?? '';
  };
  const setField = (n, v) => {
    n = Math.trunc(toNum(n));
    if (n === 0) {
      setRec(toStr(v));
      return;
    }
    while (fields.length < n) fields.push('');
    fields[n - 1] = toStr(v);
    rebuild();
  };
  const regexOf = (e, ev) => new RegExp(e.k === 're' ? e.v : toStr(ev(e)));
  class Next extends Error {}
  class Exit extends Error {}
  const outFiles = {};
  const emit = (s, redir, ev) => {
    if (!redir) {
      ctx.out(s);
      return;
    }
    const target = toStr(ev(redir.target));
    if (target === '/dev/stdout') ctx.out(s);
    else if (target === '/dev/stderr') ctx.err(s);
    else {
      ctx.vfs.writeFile(target, ctx.state.cwd, s, { append: outFiles[target] || redir.append });
      outFiles[target] = true;
    }
  };
  const ev = (e) => {
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 're': return rec.search(new RegExp(e.v)) >= 0 ? 1 : 0;
      case 'group': return ev(e.e);
      case 'var': return e.name in vars ? vars[e.name] : '';
      case 'field': return getField(ev(e.e));
      case 'idx': return (arrays[e.name] ??= {})[toStr(ev(e.idx))] ?? '';
      case 'assign': {
        let v = ev(e.r);
        if (e.op !== '=') {
          const cur = toNum(ev(e.l));
          const r = toNum(v);
          v = { '+=': cur + r, '-=': cur - r, '*=': cur * r, '/=': cur / r, '%=': cur % r, '^=': cur ** r }[e.op];
        }
        assignTo(e.l, v);
        return v;
      }
      case 'incr': {
        const cur = toNum(ev(e.l));
        const nv = e.op === '++' ? cur + 1 : cur - 1;
        assignTo(e.l, nv);
        return e.pre ? nv : cur;
      }
      case 'tern': return truthy(ev(e.c)) ? ev(e.a) : ev(e.b);
      case 'or': return truthy(ev(e.l)) || truthy(ev(e.r)) ? 1 : 0;
      case 'and': return truthy(ev(e.l)) && truthy(ev(e.r)) ? 1 : 0;
      case 'not': return truthy(ev(e.e)) ? 0 : 1;
      case 'neg': return -toNum(ev(e.e));
      case 'pos': return toNum(ev(e.e));
      case 'in': return toStr(ev(e.l)) in (arrays[e.arr] ??= {}) ? 1 : 0;
      case 'match': {
        const r = regexOf(e.r, ev).test(toStr(ev(e.l)));
        return r !== e.neg ? 1 : 0;
      }
      case 'cmp': {
        const a = ev(e.l);
        const b = ev(e.r);
        const numeric = (typeof a === 'number' || isNumStr(a)) && (typeof b === 'number' || isNumStr(b));
        const x = numeric ? toNum(a) : toStr(a);
        const y = numeric ? toNum(b) : toStr(b);
        return ({ '<': x < y, '<=': x <= y, '==': x === y, '!=': x !== y, '>=': x >= y, '>': x > y })[e.op] ? 1 : 0;
      }
      case 'cat': return toStr(ev(e.l)) + toStr(ev(e.r));
      case 'bin': {
        const a = toNum(ev(e.l));
        const b = toNum(ev(e.r));
        if ((e.op === '/' || e.op === '%') && b === 0) throw new Error('division by zero');
        return { '+': a + b, '-': a - b, '*': a * b, '/': a / b, '%': a % b, '^': a ** b }[e.op];
      }
      case 'call': return call(e);
      default: throw new Error(`unsupported expression ${e.k}`);
    }
  };
  const assignTo = (l, v) => {
    if (l.k === 'var') {
      vars[l.name] = v;
      if (l.name === 'NF') {
        fields = fields.slice(0, toNum(v));
        while (fields.length < toNum(v)) fields.push('');
        rebuild();
      }
    } else if (l.k === 'field') setField(ev(l.e), v);
    else (arrays[l.name] ??= {})[toStr(ev(l.idx))] = v;
  };
  const call = (e) => {
    const a = e.args;
    const arg = (i) => ev(a[i]);
    switch (e.name) {
      case 'length': return a.length ? (a[0].k === 'var' && arrays[a[0].name] ? Object.keys(arrays[a[0].name]).length : toStr(arg(0)).length) : rec.length;
      case 'substr': {
        const s = toStr(arg(0));
        const m = Math.round(toNum(arg(1)));
        const start = Math.max(m, 1);
        const len = a[2] ? Math.round(toNum(arg(2))) : Infinity;
        const end = m + len;
        return s.slice(start - 1, Number.isFinite(end) ? Math.max(end - 1, 0) : undefined);
      }
      case 'index': return toStr(arg(0)).indexOf(toStr(arg(1))) + 1;
      case 'toupper': return toStr(arg(0)).toUpperCase();
      case 'tolower': return toStr(arg(0)).toLowerCase();
      case 'int': return Math.trunc(toNum(arg(0)));
      case 'sqrt': return Math.sqrt(toNum(arg(0)));
      case 'sin': return Math.sin(toNum(arg(0)));
      case 'cos': return Math.cos(toNum(arg(0)));
      case 'exp': return Math.exp(toNum(arg(0)));
      case 'log': return Math.log(toNum(arg(0)));
      case 'rand': return 0.237788;
      case 'srand': return 0;
      case 'sprintf': return formatPrintf(toStr(arg(0)), a.slice(1).map((x) => ev(x)));
      case 'split': {
        const parts = toStr(arg(0)).length ? (a[2] ? toStr(arg(2)) : vars.FS) === ' ' ? toStr(arg(0)).split(/\s+/).filter(Boolean) : toStr(arg(0)).split(a[2] ? new RegExp(regexOf(a[2], ev).source) : vars.FS) : [];
        const arr = (arrays[a[1].name] = {});
        parts.forEach((p, i) => (arr[String(i + 1)] = p));
        return parts.length;
      }
      case 'sub':
      case 'gsub': {
        const re = new RegExp(regexOf(a[0], ev).source, e.name === 'gsub' ? 'g' : '');
        const target = a[2] ?? { k: 'field', e: { k: 'num', v: 0 } };
        const s = toStr(ev(target));
        let n = 0;
        const rep = toStr(arg(1));
        const r = s.replace(re, (m) => {
          n++;
          return rep.replace(/\\&/g, '\0').replace(/&/g, m).replace(/\0/g, '&');
        });
        if (n) assignTo(target, r);
        return n;
      }
      case 'match': {
        const m = regexOf(a[1], ev).exec(toStr(arg(0)));
        vars.RSTART = m ? m.index + 1 : 0;
        vars.RLENGTH = m ? m[0].length : -1;
        return vars.RSTART;
      }
      case 'system': return 0;
      default: throw new Error(`calling undefined function ${e.name}`);
    }
  };
  const exec = (s) => {
    switch (s.k) {
      case 'block': for (const x of s.stmts) exec(x); break;
      case 'expr': ev(s.e); break;
      case 'print': {
        const list = s.args.length ? s.args.map((x) => toStr(ev(x))) : [rec];
        emit(list.join(vars.OFS) + vars.ORS, s.redir, ev);
        break;
      }
      case 'printf': emit(formatPrintf(toStr(ev(s.args[0])), s.args.slice(1).map((x) => ev(x))), s.redir, ev); break;
      case 'if': if (truthy(ev(s.c))) exec(s.th); else if (s.el) exec(s.el); break;
      case 'while': {
        let guard = 0;
        while (truthy(ev(s.c))) {
          exec(s.body);
          if (++guard > 1e6) throw new Error('loop limit');
        }
        break;
      }
      case 'for': {
        if (s.init) exec(s.init);
        let guard = 0;
        while (!s.c || truthy(ev(s.c))) {
          exec(s.body);
          if (s.step) exec(s.step);
          if (++guard > 1e6) throw new Error('loop limit');
        }
        break;
      }
      case 'forin': for (const k of Object.keys(arrays[s.arr] ?? {})) {
        vars[s.v] = k;
        exec(s.body);
      } break;
      case 'delete': delete (arrays[s.name] ?? {})[toStr(ev(s.idx))]; break;
      case 'next': throw new Next();
      case 'exit': throw Object.assign(new Exit(), { code: s.e ? toNum(ev(s.e)) : 0 });
      default: throw new Error(`unsupported statement ${s.k}`);
    }
  };
  let exitCode = 0;
  const ranges = new Map();
  try {
    for (const r of rules.filter((x) => x.kind === 'begin')) exec(r.action);
    const main = rules.filter((x) => x.kind === 'main');
    const ends = rules.filter((x) => x.kind === 'end');
    if (main.length || ends.length) {
      try {
        for (const { name, text } of opts.inputs) {
          vars.FILENAME = name === '-' ? '' : name;
          for (const l of lines(text)) {
            vars.NR++;
            setRec(l);
            try {
              for (const r of main) {
                let hit = true;
                if (r.pattern2) {
                  if (ranges.get(r)) {
                    if (truthy(ev(r.pattern2))) ranges.delete(r);
                  } else if (truthy(ev(r.pattern))) {
                    if (!truthy(ev(r.pattern2))) ranges.set(r, true);
                  } else hit = false;
                } else if (r.pattern) hit = truthy(ev(r.pattern));
                if (!hit) continue;
                if (r.action) exec(r.action);
                else emit(rec + vars.ORS, null, ev);
              }
            } catch (e) {
              if (!(e instanceof Next)) throw e;
            }
          }
        }
      } catch (e) {
        if (!(e instanceof Exit)) throw e;
        exitCode = e.code;
      }
      for (const r of ends) exec(r.action);
    }
  } catch (e) {
    if (e instanceof Exit) exitCode = e.code;
    else throw e;
  }
  return exitCode;
}

export function awk(ctx, args) {
  let fs = null;
  const vars = {};
  let src = null;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-F') fs = args[++i];
    else if (a.startsWith('-F')) fs = a.slice(2);
    else if (a === '-v') {
      const [k, ...v] = args[++i].split('=');
      vars[k] = isNumStr(v.join('=')) ? Number(v.join('=')) : esc(v.join('='));
    } else if (a === '-f') {
      try {
        src = ctx.vfs.readFile(args[++i], ctx.state.cwd);
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        ctx.err(`awk: fatal: can't open source file \`${args[i]}' for reading: ${e.message}\n`);
        return 2;
      }
    } else if (a === '--version' || a === '-V') {
      ctx.out('GNU Awk 5.1.0, API: 3.0 (GNU MPFR 4.1.0, GNU MP 6.2.0)\nCopyright (C) 1989, 1991-2020 Free Software Foundation.\n');
      return 0;
    } else if (a.startsWith('-') && a.length > 1) {
      ctx.err(`awk: unknown option ${a} ignored\n`);
    } else if (src === null) src = a;
    else files.push(a);
  }
  if (src === null) {
    ctx.err('Usage: awk [POSIX or GNU style options] -f progfile [--] file ...\nUsage: awk [POSIX or GNU style options] [--] \'program\' file ...\n');
    return 2;
  }
  if (fs === 't') fs = '\t';
  const inputs = [];
  let st = 0;
  for (const f of files.length ? files : ['-']) {
    if (f === '-') inputs.push({ name: '-', text: ctx.stdin });
    else {
      try {
        inputs.push({ name: f, text: ctx.vfs.readFile(f, ctx.state.cwd) });
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        ctx.err(`awk: fatal: cannot open file \`${f}' for reading: ${e.message}\n`);
        return 2;
      }
    }
  }
  try {
    st = runAwk(ctx, src, { fs, vars, inputs });
  } catch (e) {
    ctx.err(`awk: ${e.message}\n`);
    return 2;
  }
  return st;
}
