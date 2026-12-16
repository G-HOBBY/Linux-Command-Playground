import { FsError, readInput, padL, strftime, lines } from '../lib.js';
import { byName } from '../../../commands/util.js';
import { grep } from '../../../commands/text.js';
import { formatPrintf } from './awk.js';

const enc = new TextEncoder();

// ---------- 정규식 변환 ----------
const POSIX = { digit: '0-9', alpha: 'a-zA-Z', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: ' \\t\\n\\r\\f\\v', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9a-fA-F' };

export function toRegex(pat, ere, flags = '') {
  let out = '';
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === '[') {
      let j = i + 1;
      if (pat[j] === '^') j++;
      if (pat[j] === ']') j++;
      while (j < pat.length && pat[j] !== ']') {
        if (pat[j] === '[' && pat[j + 1] === ':') j = pat.indexOf(':]', j) + 2;
        else j++;
      }
      const body = pat.slice(i, j + 1).replace(/\[:(\w+):\]/g, (m, k) => POSIX[k] ?? m);
      out += body.replace(/\\(?![dDwWsSnrtbfv\\\]\[^-])/g, '\\\\');
      i = j;
    } else if (c === '\\' && i + 1 < pat.length) {
      const d = pat[++i];
      if (!ere && '(){}|+?'.includes(d)) out += d;
      else if (d === '<' || d === '>') out += '\\b';
      else out += '\\' + d;
    } else if (!ere && '(){}|+?'.includes(c)) out += '\\' + c;
    else out += c;
  }
  return new RegExp(out, flags);
}

// ---------- 해시 ----------
function sha256(bytes) {
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const len = bytes.length;
  const total = (((len + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor((len * 8) / 4294967296));
  dv.setUint32(total - 4, (len * 8) >>> 0);
  const w = new Uint32Array(64);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}

function md5(bytes) {
  const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
  const len = bytes.length;
  const total = (((len + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, (len * 8) >>> 0, true);
  dv.setUint32(total - 4, Math.floor((len * 8) / 4294967296), true);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  for (let off = 0; off < total; off += 64) {
    const M = Array.from({ length: 16 }, (_, i) => dv.getUint32(off + i * 4, true));
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F;
      let g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  const out = new Uint8Array(16);
  const o = new DataView(out.buffer);
  [a0, b0, c0, d0].forEach((v, i) => o.setUint32(i * 4, v, true));
  return [...out].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function sumCmd(name, fn) {
  return (ctx, args) => {
    const check = args.includes('-c') || args.includes('--check');
    const files = args.filter((a) => !a.startsWith('-'));
    let st = 0;
    if (check) {
      let bad = 0;
      for (const f of files) {
        let text;
        try {
          text = ctx.vfs.readFile(f, ctx.state.cwd);
        } catch (e) {
          if (!(e instanceof FsError)) throw e;
          ctx.err(`${name}: ${f}: ${e.message}\n`);
          st = 1;
          continue;
        }
        for (const l of lines(text)) {
          const m = /^(\S+) [ *](.+)$/.exec(l);
          if (!m) continue;
          let got;
          try {
            got = fn(enc.encode(ctx.vfs.readFile(m[2], ctx.state.cwd)));
          } catch (e) {
            if (!(e instanceof FsError)) throw e;
            ctx.err(`${name}: ${m[2]}: No such file or directory\n`);
            ctx.out(`${m[2]}: FAILED open or read\n`);
            bad++;
            continue;
          }
          ctx.out(`${m[2]}: ${got === m[1] ? 'OK' : 'FAILED'}\n`);
          if (got !== m[1]) bad++;
        }
      }
      if (bad) {
        ctx.err(`${name}: WARNING: ${bad} computed checksum${bad > 1 ? 's' : ''} did NOT match\n`);
        return 1;
      }
      return st;
    }
    return readInput(ctx, name, files, (f, text) => ctx.out(`${fn(enc.encode(text))}  ${f}\n`));
  };
}

export const md5sum = sumCmd('md5sum', md5);
export const sha256sum = sumCmd('sha256sum', sha256);

export function base64(ctx, args) {
  const decode = args.includes('-d') || args.includes('--decode');
  const files = args.filter((a) => !a.startsWith('-'));
  let bad = 0;
  const st = readInput(ctx, 'base64', files, (f, text) => {
    if (decode) {
      try {
        const bin = atob(text.replace(/\s/g, ''));
        ctx.out(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      } catch {
        ctx.err('base64: invalid input\n');
        bad = 1;
      }
      return;
    }
    const bin = String.fromCharCode(...enc.encode(text));
    const b = btoa(bin);
    ctx.out(args.includes('-w0') || args.includes('-w') ? b + '\n' : (b.match(/.{1,76}/g) ?? []).join('\n') + (b ? '\n' : ''));
  });
  return st || bad;
}

// ---------- sort, uniq, cut, tr, tee, xargs ----------
function numVal(s) {
  const m = /^\s*([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/.exec(s);
  return m ? Number(m[1]) : 0;
}

function humanVal(s) {
  const m = /^\s*([-+]?\d*\.?\d+)([KMGTP]?)/.exec(s);
  if (!m) return 0;
  return Number(m[1]) * 1024 ** ('KMGTP'.indexOf(m[2]) + 1);
}

export function sort(ctx, args) {
  const keys = [];
  let sep = null;
  const f = new Set();
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-k') keys.push(args[++i]);
    else if (/^-k./.test(a)) keys.push(a.slice(2));
    else if (a === '-t') sep = args[++i];
    else if (/^-t./.test(a)) sep = a.slice(2);
    else if (a === '-o') f.add('o:' + args[++i]);
    else if (a.startsWith('--')) {
      const m = { reverse: 'r', numeric: 'n', unique: 'u', 'ignore-case': 'f', 'human-numeric-sort': 'h', 'version-sort': 'V', check: 'c' }[a.slice(2).split('=')[0]];
      if (!m) {
        ctx.err(`sort: unrecognized option '${a}'\nTry 'sort --help' for more information.\n`);
        return 2;
      }
      f.add(m);
    } else if (a.startsWith('-') && a.length > 1) {
      for (const c of a.slice(1)) {
        if (!'rnufhVbcMs'.includes(c)) {
          ctx.err(`sort: invalid option -- '${c}'\nTry 'sort --help' for more information.\n`);
          return 2;
        }
        f.add(c);
      }
    } else rest.push(a);
  }
  const rows = [];
  const st = readInput(ctx, 'sort', rest, (name, text) => rows.push(...lines(text)));
  const keyOf = (line, spec) => {
    if (!spec) return { v: line, n: f.has('n'), h: f.has('h'), V: f.has('V'), r: f.has('r') };
    const m = /^(\d+)(?:\.\d+)?([a-zA-Z]*)(?:,(\d+)(?:\.\d+)?([a-zA-Z]*))?$/.exec(spec);
    const fields = sep ? line.split(sep) : line.split(/\s+/).filter((x, i) => x !== '' || i > 0);
    const from = Number(m?.[1] ?? 1) - 1;
    const to = m?.[3] ? Number(m[3]) : from + 1;
    const fl = (m?.[2] ?? '') + (m?.[4] ?? '');
    const sl = sep ? fields.slice(from, to).join(sep) : (line.trim().split(/\s+/).slice(from, to).join(' '));
    return { v: sl, n: fl.includes('n') || (!fl && f.has('n')), h: fl.includes('h') || f.has('h'), V: fl.includes('V') || f.has('V'), r: fl.includes('r') || (!fl.replace(/[b]/g, '') && f.has('r')) };
  };
  const cmpv = (a, b) => {
    for (const k of keys.length ? keys : [null]) {
      const x = keyOf(a, k);
      const y = keyOf(b, k);
      let r;
      if (x.n) r = numVal(x.v) - numVal(y.v);
      else if (x.h) r = humanVal(x.v) - humanVal(y.v);
      else if (x.V) r = x.v.localeCompare(y.v, 'en', { numeric: true });
      else r = f.has('f') ? byName(x.v.toLowerCase(), y.v.toLowerCase()) : byName(x.v, y.v);
      if (x.r) r = -r;
      if (r) return r;
    }
    if (f.has('u')) return 0;
    return f.has('r') ? (a < b ? 1 : a > b ? -1 : 0) : a < b ? -1 : a > b ? 1 : 0;
  };
  if (f.has('c')) {
    for (let i = 1; i < rows.length; i++) if (cmpv(rows[i - 1], rows[i]) > 0) {
      ctx.err(`sort: -:${i + 1}: disorder: ${rows[i]}\n`);
      return 1;
    }
    return 0;
  }
  rows.sort(cmpv);
  let out = rows;
  if (f.has('u')) out = rows.filter((r, i) => i === 0 || cmpv(rows[i - 1], r) !== 0);
  const text = out.map((l) => l + '\n').join('');
  const o = [...f].find((x) => x.startsWith('o:'));
  if (o) ctx.vfs.writeFile(o.slice(2), ctx.state.cwd, text);
  else ctx.out(text);
  return st;
}

export function uniq(ctx, args) {
  const f = new Set();
  const rest = [];
  for (const a of args) {
    if (a.startsWith('-') && a.length > 1) for (const c of a.slice(1)) f.add(c);
    else rest.push(a);
  }
  let status = 0;
  const groups = [];
  status = readInput(ctx, 'uniq', rest.slice(0, 1), (n, text) => {
    for (const l of lines(text)) {
      const key = f.has('i') ? l.toLowerCase() : l;
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.n++;
      else groups.push({ key, line: l, n: 1 });
    }
  });
  for (const g of groups) {
    if (f.has('d') && g.n < 2) continue;
    if (f.has('u') && g.n > 1) continue;
    ctx.out(`${f.has('c') ? padL(g.n, 7) + ' ' : ''}${g.line}\n`);
  }
  return status;
}

function ranges(spec) {
  return spec.split(',').map((p) => {
    const m = /^(\d*)-(\d*)$/.exec(p);
    if (m) return [m[1] ? Number(m[1]) : 1, m[2] ? Number(m[2]) : Infinity];
    return [Number(p), Number(p)];
  });
}

export function cut(ctx, args) {
  let delim = '\t';
  let fields = null;
  let chars = null;
  let only = false;
  let comp = false;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-d') delim = args[++i];
    else if (a.startsWith('-d')) delim = a.slice(2);
    else if (a === '-f') fields = args[++i];
    else if (a.startsWith('-f')) fields = a.slice(2);
    else if (a === '-c' || a === '-b') chars = args[++i];
    else if (/^-[cb]./.test(a)) chars = a.slice(2);
    else if (a === '-s') only = true;
    else if (a === '--complement') comp = true;
    else if (a.startsWith('--delimiter=')) delim = a.slice(12);
    else if (a.startsWith('--fields=')) fields = a.slice(9);
    else rest.push(a);
  }
  if (fields === null && chars === null) {
    ctx.err("cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.\n");
    return 1;
  }
  const rs = ranges(fields ?? chars);
  const pick = (idx) => rs.some(([a, b]) => idx >= a && idx <= b) !== comp;
  return readInput(ctx, 'cut', rest, (n, text) => {
    for (const l of lines(text)) {
      if (chars !== null) {
        ctx.out([...l].filter((c, i) => pick(i + 1)).join('') + '\n');
        continue;
      }
      if (!l.includes(delim)) {
        if (!only) ctx.out(l + '\n');
        continue;
      }
      ctx.out(l.split(delim).filter((c, i) => pick(i + 1)).join(delim) + '\n');
    }
  });
}

function expandSet(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '[' && s[i + 1] === ':') {
      const e = s.indexOf(':]', i);
      const name = s.slice(i + 2, e);
      const map = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digit: '0123456789', alpha: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', space: ' \t\n\r\f\v', alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', punct: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' };
      out += map[name] ?? '';
      i = e + 1;
    } else if (s[i] === '\\' && i + 1 < s.length) {
      const c = s[++i];
      out += { n: '\n', t: '\t', r: '\r', '\\': '\\' }[c] ?? c;
    } else if (s[i + 1] === '-' && i + 2 < s.length) {
      for (let c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) out += String.fromCharCode(c);
      i += 2;
    } else out += s[i];
  }
  return out;
}

export function tr(ctx, args) {
  const f = new Set();
  const sets = [];
  for (const a of args) {
    if (a.startsWith('-') && a.length > 1 && !sets.length) for (const c of a.slice(1)) f.add(c);
    else sets.push(a);
  }
  if (!sets.length) {
    ctx.err("tr: missing operand\nTry 'tr --help' for more information.\n");
    return 1;
  }
  let s1 = expandSet(sets[0]);
  const s2 = sets[1] !== undefined ? expandSet(sets[1]) : '';
  if (f.has('c')) s1 = [...new Set([...Array(256).keys()].map((c) => String.fromCharCode(c)))].filter((c) => !s1.includes(c)).join('');
  if (!f.has('d') && !f.has('s') && sets.length < 2) {
    ctx.err(`tr: missing operand after ‘${sets[0]}’\nTwo strings must be given when translating.\nTry 'tr --help' for more information.\n`);
    return 1;
  }
  let out = '';
  let prev = null;
  for (const c of ctx.stdin) {
    let r = c;
    const i = s1.indexOf(c);
    if (i >= 0) {
      if (f.has('d')) continue;
      if (s2.length) r = s2[Math.min(i, s2.length - 1)];
      else if (!f.has('s')) r = c;
    }
    if (f.has('s') && (i >= 0 || (s2.length && s2.includes(r) && i >= 0)) && prev === r) continue;
    out += r;
    prev = r;
  }
  ctx.out(out);
  return 0;
}

export function tee(ctx, args) {
  const append = args.includes('-a') || args.includes('--append');
  const files = args.filter((a) => !a.startsWith('-'));
  let st = 0;
  for (const f of files) {
    try {
      ctx.vfs.writeFile(f, ctx.state.cwd, ctx.stdin, { append, owner: ctx.state.user, group: ctx.state.user });
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`tee: ${f}: ${e.message}\n`);
      st = 1;
    }
  }
  ctx.out(ctx.stdin);
  return st;
}

export async function xargs(ctx, args) {
  let n = Infinity;
  let repl = null;
  let zero = false;
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') n = Number(args[++i]);
    else if (/^-n\d+$/.test(a)) n = Number(a.slice(2));
    else if (a === '-I') repl = args[++i];
    else if (a === '-0') zero = true;
    else if (a === '-r' || a === '--no-run-if-empty' || a === '-t') continue;
    else if (a.startsWith('-')) {
      ctx.err(`xargs: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'xargs --help' for more information.\n`);
      return 1;
    } else break;
  }
  const cmd = args.slice(i);
  if (!cmd.length) cmd.push('echo');
  const fn = Object.hasOwn(ctx.shell.commands, cmd[0]) ? ctx.shell.commands[cmd[0]] : null;
  if (!fn) {
    ctx.err(`xargs: ${cmd[0]}: No such file or directory\n`);
    return 127;
  }
  const items = zero ? ctx.stdin.split('\0').filter(Boolean) : repl ? lines(ctx.stdin) : ctx.stdin.split(/\s+/).filter(Boolean);
  const batches = [];
  if (repl) for (const it of items) batches.push(cmd.slice(1).map((c) => c.replaceAll(repl, it)));
  else if (!items.length) batches.push(cmd.slice(1));
  else for (let k = 0; k < items.length; k += n) batches.push([...cmd.slice(1), ...items.slice(k, k + n)]);
  let st = 0;
  for (const b of batches) {
    const r = (await fn({ ...ctx, stdin: '' }, b)) ?? 0;
    if (r) st = 123;
  }
  return st;
}

export function tac(ctx, args) {
  return readInput(ctx, 'tac', args, (f, t) => ctx.out(lines(t).reverse().map((l) => l + '\n').join('')));
}

export function rev(ctx, args) {
  return readInput(ctx, 'rev', args, (f, t) => ctx.out(lines(t).map((l) => [...l].reverse().join('') + '\n').join('')));
}

export function nl(ctx, args) {
  const ba = args.includes('-ba');
  const files = args.filter((a) => !a.startsWith('-'));
  let n = 0;
  return readInput(ctx, 'nl', files, (f, t) => {
    for (const l of lines(t)) ctx.out(l === '' && !ba ? '\n' : `${padL(++n, 6)}\t${l}\n`);
  });
}

export function seq(ctx, args) {
  let sep = '\n';
  const nums = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-s') sep = args[++i];
    else if (args[i] === '-w') continue;
    else nums.push(args[i]);
  }
  if (!nums.length || nums.some((x) => Number.isNaN(Number(x)))) {
    ctx.err(nums.length ? `seq: invalid floating point argument: ‘${nums.find((x) => Number.isNaN(Number(x)))}’\nTry 'seq --help' for more information.\n` : "seq: missing operand\nTry 'seq --help' for more information.\n");
    return 1;
  }
  const [a, b, c] = nums.length === 1 ? [1, 1, Number(nums[0])] : nums.length === 2 ? [Number(nums[0]), 1, Number(nums[1])] : nums.map(Number);
  const out = [];
  for (let x = a; b > 0 ? x <= c : x >= c; x += b) out.push(String(x));
  if (out.length) ctx.out(out.join(sep) + '\n');
  return 0;
}

export function printf(ctx, args) {
  if (!args.length) {
    ctx.err('bash: printf: usage: printf [-v var] format [arguments]\n');
    return 2;
  }
  ctx.out(formatPrintf(args[0], args.slice(1), true));
  return 0;
}

export function basename(ctx, args) {
  if (!args.length) {
    ctx.err("basename: missing operand\nTry 'basename --help' for more information.\n");
    return 1;
  }
  const strip = (p) => {
    const q = p.replace(/\/+$/, '');
    return q === '' ? (p ? '/' : '') : q.slice(q.lastIndexOf('/') + 1);
  };
  const multi = args.includes('-a');
  const rest = args.filter((a) => a !== '-a');
  const names = multi ? rest : [rest[0]];
  for (const p of names) {
    let b = strip(p);
    const suf = !multi && rest[1];
    if (suf && b.endsWith(suf) && b !== suf) b = b.slice(0, -suf.length);
    ctx.out(b + '\n');
  }
  return 0;
}

export function dirname(ctx, args) {
  if (!args.length) {
    ctx.err("dirname: missing operand\nTry 'dirname --help' for more information.\n");
    return 1;
  }
  for (const p of args) {
    const q = p.replace(/\/+$/, '');
    const i = q.lastIndexOf('/');
    ctx.out((i < 0 ? '.' : i === 0 ? '/' : q.slice(0, i).replace(/\/+$/, '') || '/') + '\n');
  }
  return 0;
}

export const egrep = (ctx, args) => grep(ctx, ['-E', ...args]);
export const fgrep = (ctx, args) => grep(ctx, ['-F', ...args]);

export function pager(name) {
  return (ctx, args) => {
    const files = args.filter((a) => !a.startsWith('-') && !a.startsWith('+'));
    if (!files.length && !ctx.stdin) {
      ctx.err(`${name === 'less' ? 'Missing filename ("less --help" for help)' : 'Usage: more [options] file...'}\n`);
      return 1;
    }
    return readInput(ctx, name, files, (f, t) => ctx.out(t));
  };
}

// ---------- sed ----------
function parseSed(script, ere) {
  const cmds = [];
  let i = 0;
  const s = script;
  const skipWs = () => {
    while (i < s.length && /[\s;]/.test(s[i])) i++;
  };
  const readAddr = () => {
    if (s[i] === '$') {
      i++;
      return { t: 'last' };
    }
    if (/\d/.test(s[i] ?? '')) {
      let n = '';
      while (/\d/.test(s[i] ?? '')) n += s[i++];
      return { t: 'n', n: Number(n) };
    }
    if (s[i] === '/') {
      let j = i + 1;
      let re = '';
      while (j < s.length && s[j] !== '/') {
        if (s[j] === '\\' && s[j + 1] === '/') {
          re += '/';
          j += 2;
        } else re += s[j++];
      }
      i = j + 1;
      return { t: 're', re: toRegex(re, ere) };
    }
    return null;
  };
  while (true) {
    skipWs();
    if (i >= s.length) break;
    const c = { a1: null, a2: null, neg: false };
    c.a1 = readAddr();
    if (c.a1 && s[i] === ',') {
      i++;
      c.a2 = readAddr();
    }
    while (s[i] === ' ') i++;
    if (s[i] === '!') {
      c.neg = true;
      i++;
    }
    const op = s[i++];
    if (op === 's') {
      const d = s[i++];
      let pat = '';
      let rep = '';
      while (i < s.length && s[i] !== d) {
        if (s[i] === '\\' && s[i + 1] === d) {
          pat += d;
          i += 2;
        } else if (s[i] === '\\') {
          pat += s[i] + s[i + 1];
          i += 2;
        } else pat += s[i++];
      }
      i++;
      while (i < s.length && s[i] !== d) {
        if (s[i] === '\\' && s[i + 1] === d) {
          rep += d;
          i += 2;
        } else if (s[i] === '\\') {
          rep += s[i] + s[i + 1];
          i += 2;
        } else rep += s[i++];
      }
      i++;
      let fl = '';
      while (i < s.length && /[gpiI0-9]/.test(s[i])) fl += s[i++];
      c.op = 's';
      c.re = toRegex(pat, ere, (fl.includes('i') || fl.includes('I') ? 'i' : '') + (fl.includes('g') ? 'g' : ''));
      c.rep = rep;
      c.p = fl.includes('p');
      c.nth = Number(/\d+/.exec(fl)?.[0] ?? 0);
    } else if (op === 'y') {
      const d = s[i++];
      const j = s.indexOf(d, i);
      const k = s.indexOf(d, j + 1);
      c.op = 'y';
      c.from = s.slice(i, j);
      c.to = s.slice(j + 1, k);
      i = k + 1;
    } else if ('dpqDnN='.includes(op)) c.op = op;
    else if (op === 'a' || op === 'i' || op === 'c') {
      c.op = op;
      if (s[i] === '\\') i++;
      while (s[i] === ' ') i++;
      let t = '';
      while (i < s.length && s[i] !== '\n') t += s[i++];
      c.text = t;
    } else throw new Error(`unknown command: \`${op ?? ''}'`);
    cmds.push(c);
  }
  return cmds;
}

function sedRun(text, cmds, nflag) {
  const ls = lines(text);
  const out = [];
  const matchAddr = (a, n, l) => (a.t === 'n' ? n === a.n : a.t === 'last' ? n === ls.length : a.re.test(l));
  const rangeState = new Map();
  let quit = false;
  for (let idx = 0; idx < ls.length && !quit; idx++) {
    let line = ls[idx];
    const n = idx + 1;
    let deleted = false;
    const pending = [];
    for (const c of cmds) {
      let hit = true;
      if (c.a1 && !c.a2) hit = matchAddr(c.a1, n, line);
      else if (c.a1 && c.a2) {
        const active = rangeState.get(c);
        if (active) {
          hit = true;
          if (matchAddr(c.a2, n, line) || (c.a2.t === 'n' && n >= c.a2.n)) rangeState.delete(c);
        } else if (matchAddr(c.a1, n, line)) {
          hit = true;
          if (!(c.a2.t === 'n' && c.a2.n <= n) && !(c.a2.t === 'last' && n === ls.length)) rangeState.set(c, true);
        } else hit = false;
      }
      if (c.neg) hit = !hit;
      if (!hit) continue;
      if (c.op === 's') {
        let k = 0;
        const g = c.re.global;
        const re = new RegExp(c.re.source, c.re.flags.replace('g', '') + 'g');
        let changed = false;
        line = line.replace(re, (...m) => {
          k++;
          if ((c.nth && k !== c.nth) || (!g && !c.nth && k > 1)) return m[0];
          changed = true;
          const groups = m.slice(1, -2).filter((x) => typeof x === 'string' || x === undefined);
          return c.rep.replace(/\\(\d)|\\n|\\t|\\(.)|&/g, (t, d, e) => (t === '&' ? m[0] : d ? groups[Number(d) - 1] ?? '' : t === '\\n' ? '\n' : t === '\\t' ? '\t' : e));
        });
        if (changed && c.p) out.push(line);
      } else if (c.op === 'd') {
        deleted = true;
        break;
      } else if (c.op === 'p') out.push(line);
      else if (c.op === 'q') {
        quit = true;
        break;
      } else if (c.op === 'y') line = [...line].map((ch) => (c.from.includes(ch) ? c.to[c.from.indexOf(ch)] : ch)).join('');
      else if (c.op === '=') out.push(String(n));
      else if (c.op === 'i') out.push(c.text);
      else if (c.op === 'a') pending.push(c.text);
      else if (c.op === 'c') {
        line = c.text;
      }
    }
    if (!deleted && !nflag) out.push(line);
    out.push(...pending);
  }
  return out.length ? out.join('\n') + '\n' : '';
}

export function sed(ctx, args) {
  const scripts = [];
  let nflag = false;
  let ere = false;
  let inplace = null;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') nflag = true;
    else if (a === '-E' || a === '-r') ere = true;
    else if (a === '-e') scripts.push(args[++i]);
    else if (a.startsWith('-i')) inplace = a.slice(2);
    else if (a === '--in-place') inplace = '';
    else if (a.startsWith('-') && a.length > 1 && !/^-[a-z]*[nEri]+$/.test(a)) {
      ctx.err(`sed: invalid option -- '${a.replace(/^-+/, '')}'\nUsage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n`);
      return 1;
    } else if (/^-[nEr]+$/.test(a)) {
      if (a.includes('n')) nflag = true;
      if (/[Er]/.test(a)) ere = true;
    } else if (!scripts.length) scripts.push(a);
    else files.push(a);
  }
  if (!scripts.length) {
    ctx.err('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n');
    return 1;
  }
  let cmds;
  try {
    cmds = parseSed(scripts.join('\n'), ere);
  } catch (e) {
    ctx.err(`sed: -e expression #1, char ${scripts.join(';').length}: ${e.message}\n`);
    return 1;
  }
  if (inplace !== null) {
    let st = 0;
    for (const f of files) {
      try {
        const t = ctx.vfs.readFile(f, ctx.state.cwd);
        if (inplace) ctx.vfs.writeFile(f + inplace, ctx.state.cwd, t);
        ctx.vfs.writeFile(f, ctx.state.cwd, sedRun(t, cmds, nflag));
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        ctx.err(`sed: can't read ${f}: ${e.message}\n`);
        st = 2;
      }
    }
    return st;
  }
  return readInput(ctx, 'sed', files, (f, t) => ctx.out(sedRun(t, cmds, nflag)));
}

// ---------- diff, cmp ----------
function lcsDiff(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push(['=', i, j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push(['-', i++, j]);
    else ops.push(['+', i, j++]);
  }
  while (i < n) ops.push(['-', i++, j]);
  while (j < m) ops.push(['+', i, j++]);
  return ops;
}

export function diff(ctx, args) {
  const f = new Set();
  let context = 3;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-U') {
      f.add('u');
      context = Number(args[++i]);
    } else if (/^-U\d+$/.test(a)) {
      f.add('u');
      context = Number(a.slice(2));
    } else if (a === '--unified') f.add('u');
    else if (a === '--brief') f.add('q');
    else if (a.startsWith('-') && a.length > 1) for (const c of a.slice(1)) f.add(c);
    else files.push(a);
  }
  if (files.length !== 2) {
    ctx.err(`diff: ${files.length ? `missing operand after ‘${files[0]}’` : 'missing operand'}\ndiff: Try 'diff --help' for more information.\n`);
    return 2;
  }
  const read = (p) => {
    const n = ctx.vfs.stat(p, ctx.state.cwd);
    if (!n) {
      ctx.err(`diff: ${p}: No such file or directory\n`);
      return null;
    }
    if (n.type === 'd') return { dir: true };
    return { text: n.content, mtime: n.mtime };
  };
  const A = read(files[0]);
  const B = read(files[1]);
  if (!A || !B) return 2;
  if (A.dir || B.dir) {
    ctx.err('diff: 디렉터리 비교는 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  const a = lines(A.text);
  const b = lines(B.text);
  const ops = lcsDiff(a, b);
  if (!ops.some((o) => o[0] !== '=')) return 0;
  if (f.has('q')) {
    ctx.out(`Files ${files[0]} and ${files[1]} differ\n`);
    return 1;
  }
  if (f.has('u')) {
    const stamp = (d) => strftime(d, ctx.state, '%Y-%m-%d %H:%M:%S.000000000 %z');
    ctx.out(`--- ${files[0]}\t${stamp(A.mtime)}\n+++ ${files[1]}\t${stamp(B.mtime)}\n`);
    const idxs = ops.map((o, k) => (o[0] !== '=' ? k : -1)).filter((k) => k >= 0);
    const hunks = [];
    for (const k of idxs) {
      const last = hunks[hunks.length - 1];
      if (last && k - last.end <= context * 2) last.end = k;
      else hunks.push({ start: k, end: k });
    }
    for (const h of hunks) {
      const s = Math.max(0, h.start - context);
      const e = Math.min(ops.length - 1, h.end + context);
      const seg = ops.slice(s, e + 1);
      const aStart = seg.find((o) => o[0] !== '+')?.[1] ?? seg[0][1];
      const bStart = seg.find((o) => o[0] !== '-')?.[2] ?? seg[0][2];
      const aLen = seg.filter((o) => o[0] !== '+').length;
      const bLen = seg.filter((o) => o[0] !== '-').length;
      ctx.out(`@@ -${aLen ? aStart + 1 : aStart},${aLen} +${bLen ? bStart + 1 : bStart},${bLen} @@\n`);
      for (const [t, i, j] of seg) ctx.out(`${t === '=' ? ' ' : t}${t === '+' ? b[j] : a[i]}\n`);
    }
    return 1;
  }
  let k = 0;
  while (k < ops.length) {
    if (ops[k][0] === '=') {
      k++;
      continue;
    }
    let e = k;
    while (e < ops.length && ops[e][0] !== '=') e++;
    const seg = ops.slice(k, e);
    const dels = seg.filter((o) => o[0] === '-');
    const adds = seg.filter((o) => o[0] === '+');
    const rng = (arr, base) => (arr.length ? (arr.length > 1 ? `${arr[0] + 1},${arr[arr.length - 1] + 1}` : `${arr[0] + 1}`) : String(base));
    const ar = dels.map((o) => o[1]);
    const br = adds.map((o) => o[2]);
    const aBase = dels.length ? 0 : seg[0][1];
    const bBase = adds.length ? 0 : seg[0][2];
    const op = dels.length && adds.length ? 'c' : dels.length ? 'd' : 'a';
    ctx.out(`${rng(ar, aBase)}${op}${rng(br, bBase)}\n`);
    for (const o of dels) ctx.out(`< ${a[o[1]]}\n`);
    if (dels.length && adds.length) ctx.out('---\n');
    for (const o of adds) ctx.out(`> ${b[o[2]]}\n`);
    k = e;
  }
  return 1;
}

export function cmp(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  if (files.length < 2) {
    ctx.err("cmp: missing operand after ‘" + (files[0] ?? 'cmp') + "’\ncmp: Try 'cmp --help' for more information.\n");
    return 2;
  }
  let a;
  let b;
  for (const [p, set] of [[files[0], (v) => (a = v)], [files[1], (v) => (b = v)]]) {
    try {
      set(ctx.vfs.readFile(p, ctx.state.cwd));
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`cmp: ${p}: ${e.message}\n`);
      return 2;
    }
  }
  if (a === b) return 0;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i >= Math.min(a.length, b.length)) {
    ctx.err(`cmp: EOF on ${a.length < b.length ? files[0] : files[1]} after byte ${i}\n`);
    return 1;
  }
  const line = (a.slice(0, i).match(/\n/g) ?? []).length + 1;
  ctx.out(`${files[0]} ${files[1]} differ: byte ${i + 1}, line ${line}\n`);
  return 1;
}
