// 실제로 동작하는 보충 명령: 해시, 텍스트 도구, 16진 덤프, bc/expr/let, bash 내장 일부
import { allowed } from '../lib.js';
import { execLine } from './core.js';
import { columns } from '../../../commands/util.js';

const enc = new TextEncoder();

function readIn(ctx, name, files) {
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

const splitArgs = (args, valued = "", digitFlags = false) => {
  const flags = new Set();
  const vals = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (/^-[A-Za-z]/.test(a) || (digitFlags && /^-[0-9]+$/.test(a))) {
      for (let j = 1; j < a.length; j++) {
        const ch = a[j];
        if (valued.includes(ch)) {
          vals[ch] = a.slice(j + 1) || args[++i];
          break;
        }
        flags.add(ch);
      }
    } else rest.push(a);
  }
  return { flags, vals, rest };
};

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

function md5(bytes) {
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const n = bytes.length;
  const total = (((n + 8) >> 6) + 1) << 6;
  const m = new Uint8Array(total);
  m.set(bytes);
  m[n] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(total - 8, (n * 8) >>> 0, true);
  dv.setUint32(total - 4, Math.floor((n * 8) / 2 ** 32), true);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  for (let off = 0; off < total; off += 64) {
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
      F = (F + A + K[i] + dv.getUint32(off + g * 4, true)) >>> 0;
      A = D;
      D = C;
      C = B;
      const s = S[(i >> 4) * 4 + (i % 4)];
      B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true));
  return hex(out.buffer);
}

async function digest(algo, text) {
  const bytes = enc.encode(text);
  if (algo === 'md5') return md5(bytes);
  return hex(await globalThis.crypto.subtle.digest(algo, bytes));
}

const hashCmd = (name, algo) => async (ctx, args) => {
  const { flags, rest } = splitArgs(args);
  const { list, ok } = readIn(ctx, name, flags.has('c') ? [] : rest);
  if (flags.has('c')) {
    let bad = 0;
    let st = 0;
    const files = rest.length ? rest : ['-'];
    for (const f of files) {
      const src = readIn(ctx, name, [f]);
      if (!src.ok) { st = 1; continue; }
      for (const line of src.list[0].text.split('\n').filter(Boolean)) {
        const m = line.match(/^([0-9a-f]+) [ *](.+)$/);
        if (!m) continue;
        const node = ctx.vfs.stat(m[2], ctx.state.cwd);
        if (!node || node.type !== 'f') {
          ctx.err(`${name}: ${m[2]}: No such file or directory\n`);
          ctx.out(`${m[2]}: FAILED open or read\n`);
          bad++;
          continue;
        }
        const good = (await digest(algo, node.content)) === m[1];
        ctx.out(`${m[2]}: ${good ? 'OK' : 'FAILED'}\n`);
        if (!good) bad++;
      }
    }
    if (bad) ctx.err(`${name}: WARNING: ${bad} computed checksum${bad > 1 ? 's' : ''} did NOT match\n`);
    return bad || st ? 1 : 0;
  }
  for (const i of list) ctx.out(`${await digest(algo, i.text)}  ${i.name}\n`);
  return ok ? 0 : 1;
};

export const md5sum = hashCmd('md5sum', 'md5');
export const sha1sum = hashCmd('sha1sum', 'SHA-1');
export const sha256sum = hashCmd('sha256sum', 'SHA-256');
export const sha384sum = hashCmd('sha384sum', 'SHA-384');
export const sha512sum = hashCmd('sha512sum', 'SHA-512');

export function cksum(ctx, args) {
  const { list, ok } = readIn(ctx, 'cksum', args);
  for (const i of list) {
    const bytes = enc.encode(i.text);
    let crc = 0;
    const upd = (b) => {
      crc ^= b << 24;
      for (let k = 0; k < 8; k++) crc = crc & 0x80000000 ? (crc << 1) ^ 0x04c11db7 : crc << 1;
      crc >>>= 0;
    };
    for (const b of bytes) upd(b);
    for (let len = bytes.length; len > 0; len = Math.floor(len / 256)) upd(len & 255);
    crc = ~crc >>> 0;
    ctx.out(`${crc} ${bytes.length}${i.name === '-' && !args.length ? '' : ` ${i.name}`}\n`);
  }
  return ok ? 0 : 1;
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(ctx, args) {
  const { flags, vals, rest } = splitArgs(args, 'w');
  const { list, ok } = readIn(ctx, 'base32', rest);
  const wrap = vals.w === undefined ? 76 : Number(vals.w);
  for (const i of list) {
    if (flags.has('d')) {
      const clean = i.text.replace(/\s+/g, '').replace(/=+$/, '');
      let bits = '';
      for (const ch of clean) {
        const k = B32.indexOf(ch);
        if (k < 0) {
          ctx.err('base32: invalid input\n');
          return 1;
        }
        bits += k.toString(2).padStart(5, '0');
      }
      const bytes = [];
      for (let p = 0; p + 8 <= bits.length; p += 8) bytes.push(parseInt(bits.slice(p, p + 8), 2));
      ctx.out(new TextDecoder().decode(new Uint8Array(bytes)));
    } else {
      const bytes = enc.encode(i.text);
      let bits = [...bytes].map((b) => b.toString(2).padStart(8, '0')).join('');
      while (bits.length % 5) bits += '0';
      let s = '';
      for (let p = 0; p < bits.length; p += 5) s += B32[parseInt(bits.slice(p, p + 5), 2)];
      while (s.length % 8) s += '=';
      if (!s) continue;
      ctx.out((wrap > 0 ? s.match(new RegExp(`.{1,${wrap}}`, 'g')).join('\n') : s) + '\n');
    }
  }
  return ok ? 0 : 1;
}

export function comm(ctx, args) {
  const { flags, rest } = splitArgs(args, "", true);
  if (rest.length !== 2) {
    ctx.err(rest.length < 2 ? "comm: missing operand after 'comm'\nTry 'comm --help' for more information.\n" : `comm: extra operand '${rest[2]}'\nTry 'comm --help' for more information.\n`);
    return 1;
  }
  const { list, ok } = readIn(ctx, 'comm', rest);
  if (!ok) return 1;
  const split = (t) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'));
  const A = split(list[0].text);
  const B = split(list[1].text);
  const show = [!flags.has('1'), !flags.has('2'), !flags.has('3')];
  const pre = (col) => '\t'.repeat(show.slice(0, col).filter(Boolean).length);
  let i = 0;
  let j = 0;
  while (i < A.length || j < B.length) {
    if (j >= B.length || (i < A.length && A[i] < B[j])) {
      if (show[0]) ctx.out(`${A[i]}\n`);
      i++;
    } else if (i >= A.length || B[j] < A[i]) {
      if (show[1]) ctx.out(`${pre(1)}${B[j]}\n`);
      j++;
    } else {
      if (show[2]) ctx.out(`${pre(2)}${A[i]}\n`);
      i++;
      j++;
    }
  }
  return 0;
}

export function expand(ctx, args) {
  const { vals, rest } = splitArgs(args, 't');
  const tab = Number(vals.t ?? 8);
  const { list, ok } = readIn(ctx, 'expand', rest);
  for (const i of list) {
    for (const line of i.text.split('\n')) {
      let col = 0;
      let out = '';
      for (const ch of line) {
        if (ch === '\t') {
          const n = tab - (col % tab);
          out += ' '.repeat(n);
          col += n;
        } else {
          out += ch;
          col++;
        }
      }
      ctx.out(out + '\n');
    }
  }
  return ok ? 0 : 1;
}

export function unexpand(ctx, args) {
  const { flags, vals, rest } = splitArgs(args, 't');
  const tab = Number(vals.t ?? 8);
  const all = flags.has('a');
  const { list, ok } = readIn(ctx, 'unexpand', rest);
  for (const i of list) {
    const lines = i.text.replace(/\n$/, '').split('\n');
    for (const line of lines) {
      const lead = all ? line.length : (line.match(/^ */)[0].length);
      const head = line.slice(0, lead);
      let out = '';
      let col = 0;
      let run = 0;
      for (const ch of head) {
        if (ch === ' ') {
          run++;
          col++;
          if (col % tab === 0) {
            out += run > 1 ? '\t' : ' ';
            run = 0;
          }
        } else {
          out += ' '.repeat(run) + ch;
          run = 0;
          col++;
        }
      }
      ctx.out(`${out}${' '.repeat(run)}${line.slice(lead)}\n`);
    }
  }
  return ok ? 0 : 1;
}

export function fold(ctx, args) {
  const { flags, vals, rest } = splitArgs(args, 'w');
  const w = Number(vals.w ?? 80);
  const { list, ok } = readIn(ctx, 'fold', rest);
  for (const i of list) {
    for (const line of i.text.replace(/\n$/, '').split('\n')) {
      let cur = line;
      while (cur.length > w) {
        let cut = w;
        if (flags.has('s')) {
          const sp = cur.slice(0, w).lastIndexOf(' ');
          if (sp > 0) cut = sp + 1;
        }
        ctx.out(`${cur.slice(0, cut)}\n`);
        cur = cur.slice(cut);
      }
      ctx.out(`${cur}\n`);
    }
  }
  return ok ? 0 : 1;
}

export function factor(ctx, args) {
  const nums = args.length ? args : (ctx.stdin ?? '').split(/\s+/).filter(Boolean);
  let st = 0;
  for (const a of nums) {
    if (!/^\+?\d+$/.test(a)) {
      ctx.err(`factor: ‘${a}’ is not a valid positive integer\n`);
      st = 1;
      continue;
    }
    let n = BigInt(a);
    const f = [];
    for (let p = 2n; p * p <= n; p += p === 2n ? 1n : 2n) {
      while (n % p === 0n) {
        f.push(p);
        n /= p;
      }
    }
    if (n > 1n || !f.length) f.push(n);
    ctx.out(`${a.replace(/^\+/, '')}: ${f.join(' ')}\n`);
  }
  return st;
}

export function shuf(ctx, args) {
  const { flags, vals, rest } = splitArgs(args, 'ni');
  let items;
  if (flags.has('e')) items = rest;
  else if (vals.i) {
    const m = vals.i.match(/^(\d+)-(\d+)$/);
    if (!m) {
      ctx.err(`shuf: invalid input range: ‘${vals.i}’\n`);
      return 1;
    }
    items = [];
    for (let k = Number(m[1]); k <= Number(m[2]); k++) items.push(String(k));
  } else {
    const { list, ok } = readIn(ctx, 'shuf', rest);
    if (!ok) return 1;
    items = list.flatMap((i) => (i.text === '' ? [] : i.text.replace(/\n$/, '').split('\n')));
  }
  for (let k = items.length - 1; k > 0; k--) {
    const r = Math.floor(Math.random() * (k + 1));
    [items[k], items[r]] = [items[r], items[k]];
  }
  const n = vals.n === undefined ? items.length : Number(vals.n);
  for (const it of items.slice(0, n)) ctx.out(`${it}\n`);
  return 0;
}

export function tsort(ctx, args) {
  const { list, ok } = readIn(ctx, 'tsort', args);
  if (!ok) return 1;
  const toks = list.flatMap((i) => i.text.split(/\s+/).filter(Boolean));
  if (toks.length % 2) {
    ctx.err(`tsort: ${list[0].name}: input contains an odd number of tokens\n`);
    return 1;
  }
  const nodes = [];
  const edges = new Map();
  const indeg = new Map();
  const add = (n) => {
    if (!indeg.has(n)) {
      indeg.set(n, 0);
      edges.set(n, []);
      nodes.push(n);
    }
  };
  for (let k = 0; k < toks.length; k += 2) {
    add(toks[k]);
    add(toks[k + 1]);
    if (toks[k] !== toks[k + 1]) {
      edges.get(toks[k]).push(toks[k + 1]);
      indeg.set(toks[k + 1], indeg.get(toks[k + 1]) + 1);
    }
  }
  const queue = nodes.filter((n) => indeg.get(n) === 0);
  const done = [];
  while (queue.length) {
    const n = queue.shift();
    done.push(n);
    for (const m of edges.get(n)) {
      indeg.set(m, indeg.get(m) - 1);
      if (indeg.get(m) === 0) queue.push(m);
    }
  }
  for (const n of done) ctx.out(`${n}\n`);
  if (done.length < nodes.length) {
    ctx.err('tsort: -: input contains a loop:\n');
    for (const n of nodes.filter((x) => !done.includes(x))) ctx.err(`tsort: ${n}\n`);
    return 1;
  }
  return 0;
}

export function cmp(ctx, args) {
  const { flags, rest } = splitArgs(args);
  if (rest.length < 2) {
    ctx.err('cmp: missing operand after ‘cmp’\ncmp: Try \'cmp --help\' for more information.\n');
    return 2;
  }
  const { list, ok } = readIn(ctx, 'cmp', rest.slice(0, 2));
  if (!ok) return 2;
  const [a, b] = list.map((i) => i.text);
  const n = Math.min(a.length, b.length);
  let line = 1;
  for (let k = 0; k < n; k++) {
    if (a[k] !== b[k]) {
      if (!flags.has('s')) ctx.out(`${rest[0]} ${rest[1]} differ: byte ${k + 1}, line ${line}\n`);
      return 1;
    }
    if (a[k] === '\n') line++;
  }
  if (a.length !== b.length) {
    if (!flags.has('s')) ctx.err(`cmp: EOF on ${a.length < b.length ? rest[0] : rest[1]} after byte ${n}, line ${line}\n`);
    return 1;
  }
  return 0;
}

export function column(ctx, args) {
  const { flags, vals, rest } = splitArgs(args, 's');
  const { list, ok } = readIn(ctx, 'column', rest);
  if (!ok) return 1;
  const lines = list.flatMap((i) => (i.text === '' ? [] : i.text.replace(/\n$/, '').split('\n')));
  if (flags.has('t')) {
    const sep = vals.s ? new RegExp(`[${vals.s.replace(/[\]\\^-]/g, '\\$&')}]`) : /[ \t]+/;
    const rows = lines.map((l) => l.trim().split(sep));
    const w = [];
    for (const r of rows) r.forEach((c, k) => { w[k] = Math.max(w[k] ?? 0, c.length); });
    for (const r of rows) ctx.out(r.map((c, k) => (k === r.length - 1 ? c : c.padEnd(w[k] + 2))).join('') + '\n');
  } else {
    ctx.out(columns(lines, ctx.cols ?? 80));
  }
  return 0;
}

export function strings(ctx, args) {
  const { vals, rest } = splitArgs(args, 'n');
  const min = Number(vals.n ?? 4);
  const { list, ok } = readIn(ctx, 'strings', rest);
  for (const i of list) for (const m of i.text.match(/[\x20-\x7e\t]+/g) ?? []) if (m.length >= min) ctx.out(`${m}\n`);
  return ok ? 0 : 1;
}

export function xxd(ctx, args) {
  const { vals, rest } = splitArgs(args, 'lc');
  const { list, ok } = readIn(ctx, 'xxd', rest);
  if (!ok) return 1;
  const cols = Number(vals.c ?? 16);
  let bytes = enc.encode(list[0].text);
  if (vals.l) bytes = bytes.slice(0, Number(vals.l));
  for (let off = 0; off < bytes.length; off += cols) {
    const chunk = bytes.slice(off, off + cols);
    let h = '';
    for (let k = 0; k < chunk.length; k += 2) h += chunk.slice(k, k + 2).reduce((s, b) => s + b.toString(16).padStart(2, '0'), '') + ' ';
    const width = Math.ceil(cols / 2) * 5;
    const asc = [...chunk].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    ctx.out(`${off.toString(16).padStart(8, '0')}: ${h.padEnd(width)} ${asc}\n`);
  }
  return 0;
}

export function hexdump(ctx, args) {
  const { flags, rest } = splitArgs(args);
  if (!flags.has('C')) {
    ctx.err('hexdump: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다 (-C만 지원)\n');
    return 2;
  }
  const { list, ok } = readIn(ctx, 'hexdump', rest);
  if (!ok) return 1;
  const bytes = enc.encode(list[0].text);
  for (let off = 0; off < bytes.length; off += 16) {
    const chunk = bytes.slice(off, off + 16);
    let h = '';
    for (let k = 0; k < 16; k++) {
      h += k < chunk.length ? `${chunk[k].toString(16).padStart(2, '0')} ` : '   ';
      if (k === 7) h += ' ';
    }
    const asc = [...chunk].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    ctx.out(`${off.toString(16).padStart(8, '0')}  ${h} |${asc}|\n`);
  }
  if (bytes.length) ctx.out(`${bytes.length.toString(16).padStart(8, '0')}\n`);
  return 0;
}

export function uuidgen(ctx, args) {
  if (args.length && !(args.length === 1 && args[0] === '-r')) {
    ctx.err('uuidgen: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  ctx.out(`${globalThis.crypto.randomUUID()}\n`);
  return 0;
}

export function truncate(ctx, args) {
  const { vals, rest } = splitArgs(args, 's');
  if (vals.s === undefined || !rest.length) {
    ctx.err('truncate: you must specify either ‘--size’ or ‘--reference’\nTry \'truncate --help\' for more information.\n');
    return 1;
  }
  const m = vals.s.match(/^([+-]?)(\d+)([KMG]?)$/);
  if (!m) {
    ctx.err(`truncate: Invalid number: ‘${vals.s}’\n`);
    return 1;
  }
  const size = Number(m[2]) * { '': 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3 }[m[3]];
  for (const f of rest) {
    const node = ctx.vfs.stat(f, ctx.state.cwd);
    const cur = node ? node.content.length : 0;
    const want = m[1] === '+' ? cur + size : m[1] === '-' ? Math.max(0, cur - size) : size;
    if (want > 4 * 1024 * 1024) {
      ctx.err(`truncate: ${f}: 시뮬레이터는 4M보다 큰 파일을 만들지 않습니다\n`);
      return 1;
    }
    const body = (node ? node.content : '').slice(0, want).padEnd(want, '\0');
    try {
      ctx.vfs.writeFile(f, ctx.state.cwd, body, { owner: ctx.state.user, group: ctx.state.user });
    } catch {
      ctx.err(`truncate: cannot open '${f}' for writing: No such file or directory\n`);
      return 1;
    }
  }
  return 0;
}

export function unlink(ctx, args) {
  if (args.length !== 1) {
    ctx.err(args.length ? `unlink: extra operand '${args[1]}'\nTry 'unlink --help' for more information.\n` : "unlink: missing operand\nTry 'unlink --help' for more information.\n");
    return 1;
  }
  const n = ctx.vfs.stat(args[0], ctx.state.cwd, false);
  if (!n) {
    ctx.err(`unlink: cannot unlink '${args[0]}': No such file or directory\n`);
    return 1;
  }
  if (n.type === 'd') {
    ctx.err(`unlink: cannot unlink '${args[0]}': Is a directory\n`);
    return 1;
  }
  ctx.vfs.remove(args[0], ctx.state.cwd);
  return 0;
}

export const sync = () => 0;

const quote = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`);
const joinCmd = (a) => a.map(quote).join(' ');

export async function nice(ctx, args) {
  if (!args.length) {
    ctx.out('0\n');
    return 0;
  }
  let rest = args;
  if (rest[0] === '-n') rest = rest.slice(2);
  else if (/^-\d+$|^--adjustment=/.test(rest[0])) rest = rest.slice(1);
  if (!rest.length) {
    ctx.err("nice: a command must be given with an adjustment\nTry 'nice --help' for more information.\n");
    return 125;
  }
  return execLine(ctx, joinCmd(rest));
}

export async function nohup(ctx, args) {
  if (!args.length) {
    ctx.err("nohup: missing operand\nTry 'nohup --help' for more information.\n");
    return 125;
  }
  if (!ctx.isTty) return execLine(ctx, joinCmd(args));
  let text = '';
  const st = await execLine({ ...ctx, out: (s) => { text += s; } }, joinCmd(args));
  const home = ctx.state.os?.userinfo?.[ctx.state.user]?.home ?? ctx.state.cwd;
  const target = allowed(ctx, ctx.vfs.stat(ctx.state.cwd, '/'), 2) ? 'nohup.out' : `${home}/nohup.out`;
  ctx.vfs.writeFile(target, ctx.state.cwd, text, { append: true, owner: ctx.state.user, group: ctx.state.user, mode: 0o600 });
  ctx.err(`nohup: ignoring input and appending output to '${target === 'nohup.out' ? 'nohup.out' : target}'\n`);
  return st;
}

export async function timeout(ctx, args) {
  let rest = args;
  while (rest.length && /^(-k|-s|--signal|--kill-after)$/.test(rest[0])) rest = rest.slice(2);
  while (rest.length && /^(--foreground|--preserve-status|-v|--verbose|--signal=.*|--kill-after=.*)$/.test(rest[0])) rest = rest.slice(1);
  if (rest.length < 2) {
    ctx.err(rest.length ? "timeout: missing operand after ‘" + rest[0] + "’\nTry 'timeout --help' for more information.\n" : "timeout: missing operand\nTry 'timeout --help' for more information.\n");
    return 125;
  }
  const m = rest[0].match(/^(\d+(?:\.\d+)?)([smhd]?)$/);
  if (!m) {
    ctx.err(`timeout: invalid time interval ‘${rest[0]}’\nTry 'timeout --help' for more information.\n`);
    return 125;
  }
  const limit = Number(m[1]) * { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2]];
  if (rest[1] === 'sleep' && /^\d+(\.\d+)?$/.test(rest[2] ?? '') && Number(rest[2]) > limit) return 124;
  return execLine(ctx, joinCmd(rest.slice(1)));
}

export async function time(ctx, args) {
  if (!args.length) return 0;
  const st = await execLine(ctx, joinCmd(args));
  ctx.err('\nreal\t0m0.004s\nuser\t0m0.002s\nsys\t0m0.002s\n');
  return st;
}

// ---- 수식: expr, let, bc ----
function tokenizeMath(s) {
  const out = [];
  const re = /\s*(\d+(?:\.\d*)?|\.\d+|[A-Za-z_]\w*|\*\*|<=|>=|==|!=|&&|\|\||[-+*/%^()<>=!])/y;
  let m;
  let pos = 0;
  while (pos < s.length && (m = (re.lastIndex = pos, re.exec(s)))) {
    out.push(m[1]);
    pos = re.lastIndex;
  }
  if (s.slice(pos).trim()) throw new Error(`syntax error`);
  return out;
}

// 값은 { v, d }(수, 소수 자릿수)
function evalMath(tokens, { vars, scale = 0, bc = false }) {
  let p = 0;
  const peek = () => tokens[p];
  const trunc = (v, d) => Math.trunc(v * 10 ** d) / 10 ** d;
  const bin = (op, a, b) => {
    switch (op) {
      case '+': return { v: a.v + b.v, d: Math.max(a.d, b.d) };
      case '-': return { v: a.v - b.v, d: Math.max(a.d, b.d) };
      case '*': {
        const d = bc ? Math.min(a.d + b.d, Math.max(scale, a.d, b.d)) : 0;
        return { v: trunc(a.v * b.v, d), d };
      }
      case '/':
        if (b.v === 0) throw new Error('division by zero');
        return bc ? { v: trunc(a.v / b.v, scale), d: scale } : { v: Math.trunc(a.v / b.v), d: 0 };
      case '%':
        if (b.v === 0) throw new Error('division by zero');
        return bc ? { v: a.v - trunc(a.v / b.v, scale) * b.v, d: Math.max(scale + Math.max(a.d, b.d), 0) } : { v: a.v % b.v, d: 0 };
      case '^': case '**': {
        const e = Math.trunc(b.v);
        const d = e >= 0 ? Math.min(a.d * e, Math.max(scale, a.d)) : scale;
        return { v: trunc(a.v ** e, d), d };
      }
      case '<': return { v: Number(a.v < b.v), d: 0 };
      case '<=': return { v: Number(a.v <= b.v), d: 0 };
      case '>': return { v: Number(a.v > b.v), d: 0 };
      case '>=': return { v: Number(a.v >= b.v), d: 0 };
      case '==': case '=': return { v: Number(a.v === b.v), d: 0 };
      case '!=': return { v: Number(a.v !== b.v), d: 0 };
      case '&&': return { v: Number(a.v !== 0 && b.v !== 0), d: 0 };
      case '||': return { v: Number(a.v !== 0 || b.v !== 0), d: 0 };
      default: throw new Error('syntax error');
    }
  };
  const levels = [['||'], ['&&'], ['==', '!=', '<', '<=', '>', '>=', '='], ['+', '-'], ['*', '/', '%']];
  const parseLevel = (lv) => {
    if (lv === levels.length) return parsePow();
    let left = parseLevel(lv + 1);
    while (levels[lv].includes(peek())) {
      const op = tokens[p++];
      left = bin(op, left, parseLevel(lv + 1));
    }
    return left;
  };
  const parsePow = () => {
    const base = parseUnary();
    if (peek() === '^' || peek() === '**') {
      const op = tokens[p++];
      return bin(op, base, parsePow());
    }
    return base;
  };
  const parseUnary = () => {
    if (peek() === '-') { p++; const x = parseUnary(); return { v: -x.v, d: x.d }; }
    if (peek() === '+') { p++; return parseUnary(); }
    if (peek() === '!') { p++; return { v: Number(parseUnary().v === 0), d: 0 }; }
    return parseAtom();
  };
  const parseAtom = () => {
    const t = tokens[p++];
    if (t === undefined) throw new Error('syntax error');
    if (t === '(') {
      const x = parseLevel(0);
      if (tokens[p++] !== ')') throw new Error('syntax error');
      return x;
    }
    if (/^[\d.]/.test(t)) return { v: Number(t), d: (t.split('.')[1] ?? '').length };
    if (bc && t === 'sqrt' && peek() === '(') {
      p++;
      const x = parseLevel(0);
      p++;
      if (x.v < 0) throw new Error('square root of negative number');
      return { v: trunc(Math.sqrt(x.v), scale), d: scale };
    }
    if (/^[A-Za-z_]/.test(t)) return { v: Number(vars[t] ?? 0) || 0, d: 0 };
    throw new Error('syntax error');
  };
  const r = parseLevel(0);
  if (p < tokens.length) throw new Error('syntax error');
  return r;
}

const fmtBc = (r) => {
  let s = (Math.trunc(r.v * 10 ** r.d) / 10 ** r.d).toFixed(r.d);
  if (/^-?0\./.test(s)) s = s.replace('0.', '.');
  return s === '-0' ? '0' : s;
};

export async function bc(ctx, args) {
  const { flags, rest } = splitArgs(args);
  const { list, ok } = readIn(ctx, 'bc', rest);
  if (!ok) return 1;
  const vars = { scale: flags.has('l') ? 20 : 0 };
  for (const i of list) {
    for (const stmt of i.text.split(/[\n;]/).map((x) => x.trim()).filter(Boolean)) {
      if (stmt === 'quit' || stmt === 'halt') return 0;
      try {
        const m = stmt.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
        const tok = tokenizeMath(m && !/^=/.test(m[2]) ? m[2] : stmt);
        const r = evalMath(tok, { vars, scale: vars.scale, bc: true });
        if (m && !/^=/.test(m[2])) vars[m[1]] = r.v;
        else ctx.out(`${fmtBc(r)}\n`);
      } catch (e) {
        ctx.err(`(standard_in) 1: ${e.message}\n`);
      }
    }
  }
  return 0;
}

export function expr(ctx, args) {
  if (!args.length) {
    ctx.err("expr: missing operand\nTry 'expr --help' for more information.\n");
    return 2;
  }
  try {
    const [first, ...tail] = args;
    let result;
    if (first === 'length' && tail.length === 1) result = String([...tail[0]].length);
    else if (first === 'substr' && tail.length === 3) result = [...tail[0]].slice(Number(tail[1]) - 1, Number(tail[1]) - 1 + Number(tail[2])).join('');
    else if (first === 'index' && tail.length === 2) result = String([...tail[0]].findIndex((c) => tail[1].includes(c)) + 1);
    else if (args.length === 3 && args[1] === ':') {
      const m = args[0].match(new RegExp(`^(?:${args[2]})`));
      result = m ? (m[1] ?? String(m[0].length)) : (/\(/.test(args[2]) ? '' : '0');
    } else {
      const isNum = (x) => /^-?\d+$/.test(x);
      const isOp = (x) => /^(?:[-+*/%()<>]|<=|>=|==|=|!=|&&|\|\|)$/.test(x);
      if (args.length === 1) result = args[0];
      else if (args.every((x) => isNum(x) || isOp(x))) result = String(evalMath(tokenizeMath(args.join(' ')), { vars: {}, scale: 0 }).v);
      else {
        ctx.err(args.some(isNum) && args.some(isOp) ? 'expr: non-integer argument\n' : `expr: syntax error: unexpected argument ‘${args.find((x) => !isNum(x) && !isOp(x))}’\n`);
        return 2;
      }
    }
    ctx.out(`${result}\n`);
    return result === '' || result === '0' ? 1 : 0;
  } catch (e) {
    ctx.err(e.message === 'division by zero' ? 'expr: division by zero\n' : `expr: syntax error: unexpected argument ‘${args[0]}’\n`);
    return 2;
  }
}

export function letCmd(ctx, args) {
  if (!args.length) {
    ctx.err('bash: let: expression expected\n');
    return 1;
  }
  let last = { v: 0 };
  for (const a of args) {
    try {
      const m = a.match(/^([A-Za-z_]\w*)\s*(\+|-|\*|\/|%)?=(.+)$/);
      const tok = tokenizeMath(m ? m[3] : a);
      let r = evalMath(tok, { vars: ctx.state.env, scale: 0 });
      if (m) {
        if (m[2]) r = { v: evalMath(tokenizeMath(`${ctx.state.env[m[1]] ?? 0} ${m[2]} ${r.v}`), { vars: ctx.state.env }).v };
        ctx.state.env[m[1]] = String(r.v);
      }
      last = r;
    } catch (e) {
      ctx.err(`bash: let: ${a}: ${e.message === 'division by zero' ? 'division by 0 (error token is "' + a + '")' : 'syntax error in expression (error token is "' + a + '")'}\n`);
      return 1;
    }
  }
  return last.v === 0 ? 1 : 0;
}

// ---- bash 내장 ----
const homeOf = (ctx) => ctx.state.os?.userinfo?.[ctx.state.user]?.home ?? (ctx.state.user === 'root' ? '/root' : `/home/${ctx.state.user}`);
const tilde = (ctx, p) => {
  const h = homeOf(ctx);
  return p === h ? '~' : p.startsWith(`${h}/`) ? `~${p.slice(h.length)}` : p;
};

export async function source(ctx, args) {
  const f = args[0];
  if (!f) {
    ctx.err('bash: source: filename argument required\nsource: usage: source filename [arguments]\n');
    return 2;
  }
  let node = ctx.vfs.stat(f, ctx.state.cwd);
  if (!node && !f.includes('/')) {
    for (const d of (ctx.state.env.PATH ?? '').split(':')) {
      node = ctx.vfs.stat(`${d}/${f}`, '/');
      if (node) break;
    }
  }
  if (!node || node.type === 'd') {
    ctx.err(f.includes('/') ? `bash: ${f}: ${node ? 'is a directory' : 'No such file or directory'}\n` : `bash: source: ${f}: file not found\n`);
    return 1;
  }
  if (!allowed(ctx, node, 4)) {
    ctx.err(`bash: ${f}: Permission denied\n`);
    return 1;
  }
  let st = 0;
  let depth = 0;
  for (const raw of node.content.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const word = line.split(/\s+/)[0];
    if (/^(if|case|for|while|until)$/.test(word)) depth++;
    if (depth > 0) {
      if (/^(fi|esac|done)$/.test(word)) depth--;
      continue;
    }
    if (/^(function|\{|\}|then|else|elif|do)\b/.test(line) || /\(\)\s*\{?$/.test(line)) continue;
    st = await execLine(ctx, line);
  }
  return st;
}

export async function evalCmd(ctx, args) {
  let st = 0;
  for (const line of args.join(' ').split('\n')) if (line.trim()) st = await execLine(ctx, line);
  return st;
}

export function setCmd(ctx, args) {
  if (!args.length) {
    for (const k of Object.keys(ctx.state.env).sort()) ctx.out(`${k}=${ctx.state.env[k]}\n`);
    return 0;
  }
  if (args.every((a) => /^[-+][A-Za-z]+$/.test(a) || a === '-o' || a === '+o' || /^[a-z]+$/.test(a) || a === '--')) return 0;
  ctx.err(`bash: set: ${args[0]}: invalid option\nset: usage: set [-abefhkmnptuvxBCEHPT] [-o option-name] [--] [-] [arg ...]\n`);
  return 2;
}

export function hash(ctx, args) {
  if (args[0] === '-r') return 0;
  if (!args.length) {
    ctx.out('hash: hash table empty\n');
    return 0;
  }
  let st = 0;
  for (const n of args.filter((a) => !a.startsWith('-'))) {
    const found = (ctx.state.env.PATH ?? '').split(':').some((d) => ctx.vfs.stat(`${d}/${n}`, '/'));
    if (!found) {
      ctx.err(`bash: hash: ${n}: not found\n`);
      st = 1;
    }
  }
  return st;
}

export async function command(ctx, args) {
  const v = args[0] === '-v' || args[0] === '-V';
  if (!v) return args.length ? execLine(ctx, joinCmd(args)) : 0;
  let st = 0;
  for (const n of args.slice(1)) {
    const found = (ctx.state.env.PATH ?? '').split(':').map((d) => `${d}/${n}`).find((p) => ctx.vfs.stat(p, '/'));
    if (found) ctx.out(args[0] === '-v' ? `${found}\n` : `${n} is ${found}\n`);
    else {
      if (args[0] === '-V') ctx.err(`bash: command: ${n}: not found\n`);
      st = 1;
    }
  }
  return st;
}

export function pushd(ctx, args) {
  const st = (ctx.state.os.dirstack ??= []);
  const target = args.find((a) => !a.startsWith('-') || a === '-');
  if (!target) {
    if (!st.length) {
      ctx.err('bash: pushd: no other directory\n');
      return 1;
    }
    const top = st.shift();
    st.unshift(ctx.state.cwd);
    ctx.state.cwd = top;
  } else {
    const abs = ctx.vfs.abs(target === '~' ? homeOf(ctx) : target, ctx.state.cwd);
    const n = ctx.vfs.stat(abs, '/');
    if (!n || n.type !== 'd') {
      ctx.err(`bash: pushd: ${target}: ${n ? 'Not a directory' : 'No such file or directory'}\n`);
      return 1;
    }
    st.unshift(ctx.state.cwd);
    ctx.state.oldpwd = ctx.state.cwd;
    ctx.state.cwd = abs;
  }
  ctx.out(`${[ctx.state.cwd, ...st].map((p) => tilde(ctx, p)).join(' ')}\n`);
  return 0;
}

export function popd(ctx) {
  const st = (ctx.state.os.dirstack ??= []);
  if (!st.length) {
    ctx.err('bash: popd: directory stack empty\n');
    return 1;
  }
  ctx.state.oldpwd = ctx.state.cwd;
  ctx.state.cwd = st.shift();
  ctx.out(`${[ctx.state.cwd, ...st].map((p) => tilde(ctx, p)).join(' ')}\n`);
  return 0;
}

export function dirs(ctx, args) {
  const st = ctx.state.os.dirstack ?? [];
  const all = [ctx.state.cwd, ...st];
  if (args.includes('-c')) {
    ctx.state.os.dirstack = [];
    return 0;
  }
  if (args.includes('-v')) all.forEach((p, i) => ctx.out(`${String(i).padStart(2)}  ${tilde(ctx, p)}\n`));
  else if (args.includes('-p')) all.forEach((p) => ctx.out(`${tilde(ctx, p)}\n`));
  else ctx.out(`${all.map((p) => tilde(ctx, p)).join(' ')}\n`);
  return 0;
}

export const jobs = () => 0;
export const wait = () => 0;
export function fg(ctx) {
  ctx.err('bash: fg: current: no such job\n');
  return 1;
}
export function bg(ctx) {
  ctx.err('bash: bg: current: no such job\n');
  return 1;
}
export function returnCmd(ctx) {
  ctx.err("bash: return: can only `return' from a function or sourced script\n");
  return 1;
}
export const colon = () => 0;
export const times = (ctx) => {
  ctx.out('0m0.012s 0m0.008s\n0m0.000s 0m0.000s\n');
  return 0;
};

export async function execCmd(ctx, args) {
  if (!args.length) return 0;
  return execLine(ctx, joinCmd(args));
}

export async function builtinCmd(ctx, args) {
  if (!args.length) return 0;
  return execLine(ctx, joinCmd(args));
}

const LIMITS = { c: ['core file size', '(blocks, -c)', '0'], d: ['data seg size', '(kbytes, -d)', 'unlimited'], e: ['scheduling priority', '(-e)', '0'], f: ['file size', '(blocks, -f)', 'unlimited'], i: ['pending signals', '(-i)', '7682'], l: ['max locked memory', '(kbytes, -l)', '497448'], m: ['max memory size', '(kbytes, -m)', 'unlimited'], n: ['open files', '(-n)', '1024'], p: ['pipe size', '(512 bytes, -p)', '8'], q: ['POSIX message queues', '(bytes, -q)', '819200'], r: ['real-time priority', '(-r)', '0'], s: ['stack size', '(kbytes, -s)', '8192'], t: ['cpu time', '(seconds, -t)', 'unlimited'], u: ['max user processes', '(-u)', '7682'], v: ['virtual memory', '(kbytes, -v)', 'unlimited'], x: ['file locks', '(-x)', 'unlimited'] };

export function ulimit(ctx, args) {
  if (args.includes('-a')) {
    for (const [n, u, v] of Object.values(LIMITS)) ctx.out(`${n.padEnd(36 - u.length)}${u} ${v}\n`);
    return 0;
  }
  const flag = args.find((a) => /^-[a-z]$/.test(a))?.[1] ?? 'f';
  if (!LIMITS[flag]) {
    ctx.err(`bash: ulimit: ${args[0]}: invalid option\nulimit: usage: ulimit [-SHabcdefiklmnpqrstuvxPRT] [limit]\n`);
    return 2;
  }
  ctx.out(`${LIMITS[flag][2]}\n`);
  return 0;
}

export async function read(ctx, args) {
  let prompt = '';
  const names = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-p') prompt = args[++i] ?? '';
    else if (['-n', '-t', '-d', '-N', '-u', '-a'].includes(a)) i++;
    else if (a.startsWith('-')) continue;
    else names.push(a);
  }
  let line;
  if (ctx.stdin !== undefined && ctx.stdin !== null && ctx.stdin !== '') line = ctx.stdin.split('\n')[0];
  else line = await ctx.ask(prompt);
  if (!names.length) names.push('REPLY');
  const words = names.length === 1 && names[0] === 'REPLY' ? [line] : line.trim().split(/\s+/);
  names.forEach((n, i) => {
    ctx.state.env[n] = i === names.length - 1 ? words.slice(i).join(' ') : (words[i] ?? '');
  });
  return line === '' && ctx.stdin === '' ? 1 : 0;
}

export function declare(ctx, args) {
  const env = ctx.state.env;
  const plain = args.filter((a) => !a.startsWith('-'));
  if (!plain.length && (!args.length || args.includes('-p') || args.includes('-x'))) {
    for (const k of Object.keys(env).sort()) ctx.out(`declare -x ${k}="${env[k]}"\n`);
    return 0;
  }
  let st = 0;
  for (const a of plain) {
    const eq = a.indexOf('=');
    if (eq > 0) env[a.slice(0, eq)] = a.slice(eq + 1);
    else if (args.includes('-p')) {
      if (env[a] === undefined) {
        ctx.err(`bash: declare: ${a}: not found\n`);
        st = 1;
      } else ctx.out(`declare -x ${a}="${env[a]}"\n`);
    } else env[a] ??= '';
  }
  return st;
}


const SHOPT = { autocd: 0, cdable_vars: 0, cdspell: 0, checkhash: 0, checkjobs: 0, checkwinsize: 1, cmdhist: 1, compat31: 0, dirspell: 0, dotglob: 0, execfail: 0, expand_aliases: 1, extglob: 1, failglob: 0, globasciiranges: 1, globstar: 0, histappend: 0, histreedit: 0, histverify: 0, hostcomplete: 1, huponexit: 0, inherit_errexit: 0, interactive_comments: 1, lastpipe: 0, lithist: 0, nocaseglob: 0, nocasematch: 0, nullglob: 0, progcomp: 1, promptvars: 1, sourcepath: 1, xpg_echo: 0 };

export function shopt(ctx, args) {
  const st = (ctx.state.os.shopt ??= { ...SHOPT });
  const set = args.includes('-s');
  const unset = args.includes('-u');
  const print = args.includes('-p');
  const quiet = args.includes('-q');
  const names = args.filter((a) => !a.startsWith('-'));
  let code = 0;
  for (const n of names) {
    if (!(n in st)) {
      ctx.err(`bash: shopt: ${n}: invalid shell option name
`);
      code = 1;
    } else if (set) st[n] = 1;
    else if (unset) st[n] = 0;
    else if (quiet) code = code || (st[n] ? 0 : 1);
    else if (print) ctx.out(`shopt -${st[n] ? 's' : 'u'} ${n}
`);
    else ctx.out(`${n.padEnd(23)}${st[n] ? 'on' : 'off'}
`);
  }
  if (!names.length && !set && !unset) {
    for (const [n, v] of Object.entries(st)) ctx.out(print ? `shopt -${v ? 's' : 'u'} ${n}
` : `${n.padEnd(23)}${v ? 'on' : 'off'}
`);
  }
  return code;
}

export const names = {
  md5sum, sha1sum, sha256sum, sha384sum, sha512sum, cksum, base32, comm, expand, unexpand, fold, factor, shuf, tsort, cmp, column, strings,
  xxd, hexdump, uuidgen, truncate, unlink, sync, nice, nohup, timeout, time, bc, expr, let: letCmd,
  source, '.': source, eval: evalCmd, set: setCmd, hash, command, pushd, popd, dirs, jobs, wait, fg, bg, return: returnCmd, ':': colon, times,
  exec: execCmd, shopt, builtin: builtinCmd, ulimit, read, declare, typeset: declare,
};
