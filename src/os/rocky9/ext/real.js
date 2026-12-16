import { FsError } from '../lib.js';
import { coreCommands } from '../../../commands/index.js';

const enc = new TextEncoder();
const hex = (bytes) => [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('');

export function sha1(bytes) {
  const len = bytes.length;
  const total = (((len + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor((len * 8) / 2 ** 32));
  dv.setUint32(total - 4, (len * 8) >>> 0);
  let h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  const w = new Array(80);
  const rol = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) {
      let f;
      let k;
      if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
      else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
      else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
      else { f = b ^ c ^ d; k = 0xca62c1d6; }
      const t = (rol(a, 5) + (f >>> 0) + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rol(b, 30);
      b = a;
      a = t;
    }
    h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e].map((x) => x >>> 0);
  }
  const out = new Uint8Array(20);
  const o = new DataView(out.buffer);
  h.forEach((x, i) => o.setUint32(i * 4, x));
  return hex(out);
}

const M64 = (1n << 64n) - 1n;
const primes = (() => {
  const p = [];
  for (let n = 2; p.length < 80; n++) if (p.every((q) => n % q)) p.push(n);
  return p;
})();
function iroot(n, k) {
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / k));
  for (;;) {
    const y = ((BigInt(k) - 1n) * x + n / x ** (BigInt(k) - 1n)) / BigInt(k);
    if (y >= x) return x;
    x = y;
  }
}
const K512 = primes.map((p) => iroot(BigInt(p) << 192n, 3) & M64);
const H512 = primes.slice(0, 8).map((p) => iroot(BigInt(p) << 128n, 2) & M64);
const H384 = primes.slice(8, 16).map((p) => iroot(BigInt(p) << 128n, 2) & M64);
const ror = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64;

function sha512core(bytes, init, outBytes) {
  const len = bytes.length;
  const total = (((len + 16) >> 7) + 1) << 7;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setBigUint64(total - 8, BigInt(len) * 8n);
  let h = [...init];
  const w = new Array(80);
  for (let o = 0; o < total; o += 128) {
    for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8);
    for (let i = 16; i < 80; i++) {
      const s0 = ror(w[i - 15], 1) ^ ror(w[i - 15], 8) ^ (w[i - 15] >> 7n);
      const s1 = ror(w[i - 2], 19) ^ ror(w[i - 2], 61) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & M64;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 80; i++) {
      const S1 = ror(e, 14) ^ ror(e, 18) ^ ror(e, 41);
      const ch = (e & f) ^ (~e & M64 & g);
      const t1 = (hh + S1 + ch + K512[i] + w[i]) & M64;
      const S0 = ror(a, 28) ^ ror(a, 34) ^ ror(a, 39);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) & M64;
      hh = g; g = f; f = e; e = (d + t1) & M64; d = c; c = b; b = a; a = (t1 + t2) & M64;
    }
    h = h.map((x, i) => (x + [a, b, c, d, e, f, g, hh][i]) & M64);
  }
  return h.map((x) => x.toString(16).padStart(16, '0')).join('').slice(0, outBytes * 2);
}
export const sha512 = (b) => sha512core(b, H512, 64);
export const sha384 = (b) => sha512core(b, H384, 48);

function readOne(ctx, name, f) {
  try {
    return ctx.vfs.readFile(f, ctx.state.cwd);
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    ctx.err(`${name}: ${f}: ${e.message}\n`);
    return null;
  }
}

function sums(name, fn) {
  return (ctx, args) => {
    const files = args.filter((a) => !a.startsWith('-'));
    let st = 0;
    if (!files.length) {
      ctx.out(`${fn(enc.encode(ctx.stdin ?? ''))}  -\n`);
      return 0;
    }
    for (const f of files) {
      const text = readOne(ctx, name, f);
      if (text === null) st = 1;
      else ctx.out(`${fn(enc.encode(text))}  ${f}\n`);
    }
    return st;
  };
}

const CRC = (() => {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i << 24;
    for (let j = 0; j < 8; j++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
    t[i] = c >>> 0;
  }
  return t;
})();

export function cksumOf(bytes) {
  let crc = 0;
  for (const b of bytes) crc = ((crc << 8) ^ CRC[((crc >>> 24) ^ b) & 0xff]) >>> 0;
  let n = bytes.length;
  while (n > 0) {
    crc = ((crc << 8) ^ CRC[((crc >>> 24) ^ (n & 0xff)) & 0xff]) >>> 0;
    n = Math.floor(n / 256);
  }
  return (~crc) >>> 0;
}

function cksum(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  if (!files.length) {
    const b = enc.encode(ctx.stdin ?? '');
    ctx.out(`${cksumOf(b)} ${b.length}\n`);
    return 0;
  }
  let st = 0;
  for (const f of files) {
    const text = readOne(ctx, 'cksum', f);
    if (text === null) st = 1;
    else {
      const b = enc.encode(text);
      ctx.out(`${cksumOf(b)} ${b.length} ${f}\n`);
    }
  }
  return st;
}

function expr(ctx, args) {
  const toks = [...args];
  const bad = (m) => {
    ctx.err(`expr: ${m}\n`);
    return 2;
  };
  if (!toks.length) return bad('missing operand');
  const num = (s) => /^-?\d+$/.test(s);
  const bin = {
    '|': (a, b) => (a !== '' && a !== '0' ? a : b),
    '&': (a, b) => (a !== '' && a !== '0' && b !== '' && b !== '0' ? a : '0'),
    '=': (a, b) => (a === b ? 1 : 0),
    '!=': (a, b) => (a !== b ? 1 : 0),
    '<': (a, b) => ((num(a) && num(b) ? Number(a) < Number(b) : a < b) ? 1 : 0),
    '>': (a, b) => ((num(a) && num(b) ? Number(a) > Number(b) : a > b) ? 1 : 0),
    '<=': (a, b) => ((num(a) && num(b) ? Number(a) <= Number(b) : a <= b) ? 1 : 0),
    '>=': (a, b) => ((num(a) && num(b) ? Number(a) >= Number(b) : a >= b) ? 1 : 0),
  };
  const levels = [['|'], ['&'], ['=', '!=', '<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
  let i = 0;
  let div0 = false;
  let nonInt = false;
  const arith = (op, a, b) => {
    if (!num(a) || !num(b)) {
      nonInt = true;
      return 0;
    }
    const x = BigInt(a);
    const y = BigInt(b);
    if ((op === '/' || op === '%') && y === 0n) {
      div0 = true;
      return 0;
    }
    return String(op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : x % y);
  };
  const parse = (lv) => {
    if (lv === levels.length) return primary();
    let left = parse(lv + 1);
    while (i < toks.length && levels[lv].includes(toks[i])) {
      const op = toks[i++];
      const right = parse(lv + 1);
      left = bin[op] ? bin[op](String(left), String(right)) : arith(op, String(left), String(right));
    }
    return left;
  };
  const primary = () => {
    const t = toks[i++];
    if (t === undefined) throw new Error('syntax error: missing argument');
    if (t === '(') {
      const v = parse(0);
      if (toks[i++] !== ')') throw new Error("syntax error: expecting ')'");
      return v;
    }
    if (t === 'length') return [...String(primary())].length;
    if (t === 'substr') {
      const s = String(primary());
      const p = Number(primary());
      const l = Number(primary());
      return p < 1 || l < 1 ? '' : [...s].slice(p - 1, p - 1 + l).join('');
    }
    if (t === 'index') {
      const s = String(primary());
      const c = String(primary());
      const k = [...s].findIndex((x) => c.includes(x));
      return k + 1;
    }
    return t;
  };
  let v;
  try {
    v = parse(0);
    if (i < toks.length) throw new Error(`syntax error: unexpected argument '${toks[i]}'`);
  } catch (e) {
    return bad(e.message);
  }
  if (div0) return bad('division by zero');
  if (nonInt) return bad('non-integer argument');
  ctx.out(`${v}\n`);
  return String(v) === '' || String(v) === '0' ? 1 : 0;
}

function factor(ctx, args) {
  const items = args.length ? args : String(ctx.stdin ?? '').split(/\s+/).filter(Boolean);
  let st = 0;
  for (const a of items) {
    if (!/^\+?\d+$/.test(a)) {
      ctx.err(`factor: ‘${a}’ is not a valid positive integer\n`);
      st = 1;
      continue;
    }
    let n = BigInt(a);
    const fs = [];
    for (let p = 2n; p * p <= n; p += p === 2n ? 1n : 2n) while (n % p === 0n) { fs.push(p); n /= p; }
    if (n > 1n || !fs.length) fs.push(n);
    ctx.out(`${BigInt(a)}: ${fs.join(' ')}\n`);
  }
  return st;
}

const tilde = (p, home) => (p === home ? '~' : p.startsWith(`${home}/`) ? `~${p.slice(home.length)}` : p);
const stackLine = (ctx) => [ctx.state.cwd, ...(ctx.state.dirstack ?? [])].map((p) => tilde(p, ctx.state.env.HOME)).join(' ');

async function goto(ctx, dir) {
  const out = [];
  const sub = { ...ctx, out: (s) => out.push(s), err: ctx.err };
  const st = await coreCommands.cd(sub, [dir]);
  return st;
}

async function pushd(ctx, args) {
  const st = ctx.state;
  st.dirstack ??= [];
  const dir = args.find((a) => !a.startsWith('-'));
  if (!dir) {
    if (!st.dirstack.length) {
      ctx.err(`${ctx.shell.sh}: pushd: no other directory\n`);
      return 1;
    }
    const top = st.dirstack[0];
    const prev = st.cwd;
    if ((await goto(ctx, top)) !== 0) return 1;
    st.dirstack[0] = prev;
    ctx.out(`${stackLine(ctx)}\n`);
    return 0;
  }
  const prev = st.cwd;
  if ((await goto(ctx, dir)) !== 0) return 1;
  st.dirstack.unshift(prev);
  ctx.out(`${stackLine(ctx)}\n`);
  return 0;
}

async function popd(ctx) {
  const st = ctx.state;
  st.dirstack ??= [];
  if (!st.dirstack.length) {
    ctx.err(`${ctx.shell.sh}: popd: directory stack empty\n`);
    return 1;
  }
  const top = st.dirstack[0];
  if ((await goto(ctx, top)) !== 0) return 1;
  st.dirstack.shift();
  ctx.out(`${stackLine(ctx)}\n`);
  return 0;
}

function dirs(ctx, args) {
  const st = ctx.state;
  st.dirstack ??= [];
  if (args.includes('-c')) {
    st.dirstack = [];
    return 0;
  }
  const all = [st.cwd, ...st.dirstack].map((p) => tilde(p, st.env.HOME));
  if (args.includes('-v')) ctx.out(all.map((p, i) => `${String(i).padStart(2)}  ${p}\n`).join(''));
  else ctx.out(`${all.join(' ')}\n`);
  return 0;
}

export const realCommands = {
  sha1sum: sums('sha1sum', sha1),
  sha384sum: sums('sha384sum', sha384),
  sha512sum: sums('sha512sum', sha512),
  cksum,
  expr,
  factor,
  pushd,
  popd,
  dirs,
};
