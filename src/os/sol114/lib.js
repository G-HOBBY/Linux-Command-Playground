import { dateParts } from '../../commands/util.js';

export const pad = (s, n) => String(s).padEnd(n);
export const lpad = (s, n) => String(s).padStart(n);

// POSIX getopt 방식: 첫 피연산자에서 옵션 해석을 멈춘다. 허용하지 않은 옵션은 bad로 돌려준다.
export function getopts(args, allowed, valued = '', { digits = false } = {}) {
  const flags = new Set();
  const vals = {};
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      i++;
      break;
    }
    if (a === '-' || !a.startsWith('-')) break;
    for (let j = 1; j < a.length; j++) {
      const c = a[j];
      if (digits && /\d/.test(c)) {
        vals.num = a.slice(j);
        break;
      }
      if (valued.includes(c)) {
        vals[c] = a.slice(j + 1) || args[++i];
        break;
      }
      if (!allowed.includes(c)) return { bad: c };
      flags.add(c);
    }
  }
  return { flags, vals, rest: args.slice(i) };
}

export function badOpt(ctx, name, usage, c, status = 2) {
  ctx.err(`${name}: illegal option -- ${c}\nusage: ${usage}\n`);
  return status;
}

// GNU 전용 옵션을 거부하고 공통 명령의 오류 문구를 Solaris 문구로 바꿔서 실행한다.
export function wrap(name, { opts = '', valued = '', digits = false, usage, strip = '', unsup = '', tr = [], ask = [], status = 2 }, impl) {
  return async (ctx, args) => {
    const p = getopts(args, opts + unsup, valued, { digits });
    if (p.bad) return badOpt(ctx, name, usage ?? `${name} [-${opts}] ...`, p.bad, status);
    const nope = [...p.flags].find((c) => unsup.includes(c));
    if (nope) {
      ctx.err(`${name}: -${nope} 옵션은 이 시뮬레이터에서 지원하지 않습니다
`);
      return status;
    }
    const kept = [...p.flags].filter((c) => !strip.includes(c)).join('');
    const out = [];
    if (kept) out.push('-' + kept);
    for (const [k, v] of Object.entries(p.vals)) {
      if (k === 'num') out.push('-' + v);
      else if (!strip.includes(k)) out.push('-' + k, v);
    }
    out.push(...p.rest);
    const fix = (s, rules) => rules.reduce((acc, [re, to]) => acc.replace(re, to), s.replace(/Try '[^']*' for more information\.\n/g, ''));
    const ctx2 = { ...ctx, err: (s) => ctx.err(fix(s, tr)), ask: (q) => ctx.ask(fix(q, ask)) };
    return impl(ctx2, out, p, ctx);
  };
}

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n) => String(n).padStart(2, '0');

// 2026-12-16 09:30 형태
export function ymdhm(d, tz) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const o = {};
  for (const x of f.formatToParts(d)) o[x.type] = x.value;
  return `${o.year}-${o.month}-${o.day} ${o.hour}:${o.minute}`;
}

// Dec_01 또는 09:00:00 (svcs, ps의 STIME)
export function stime(d, now, tz, sep = ' ') {
  const a = dateParts(d, tz);
  const b = dateParts(now, tz);
  if (a.year === b.year && a.mon === b.mon && a.day === b.day) return `${a.hh}:${a.mm}:${a.ss}`;
  return `${a.mon}${sep}${p2(a.day)}`;
}

export function mdyhms(d, tz) {
  const a = dateParts(d, tz);
  const mi = MON.indexOf(a.mon) + 1;
  return `${p2(mi)}/${p2(a.day)}/${a.year} ${a.hh}:${a.mm}:${a.ss}`;
}

export function longDate(d, tz) {
  const a = dateParts(d, tz);
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const h = Number(a.hh);
  return `${names[MON.indexOf(a.mon)]} ${a.day}, ${a.year} ${p2(h % 12 || 12)}:${a.mm}:${a.ss} ${h < 12 ? 'AM' : 'PM'}`;
}

export function uptimeParts(boot, now) {
  const mins = Math.max(0, Math.floor((now - boot) / 60000));
  return { days: Math.floor(mins / 1440), hours: Math.floor((mins % 1440) / 60), mins: mins % 60 };
}

// 바이트 수를 ZFS 식(유효숫자 3자리)으로 표시한다.
export function zNum(bytes) {
  if (bytes < 1024) return bytes === 0 ? '0' : `${bytes}`;
  let v = bytes / 1024;
  for (const u of ['K', 'M', 'G', 'T', 'P']) {
    if (v < 1024 || u === 'P') {
      if (v >= 100) return `${Math.round(v)}${u}`;
      if (v >= 10) return `${v.toFixed(1).replace(/\.0$/, '')}${u}`;
      return `${v.toFixed(2).replace(/\.?0+$/, '')}${u}`;
    }
    v /= 1024;
  }
  return String(bytes);
}

// 128K, 10G, 1.5T 같은 입력을 바이트로 바꾼다.
export function parseSize(s) {
  const m = /^(\d+(?:\.\d+)?)([KMGTP]?)B?$/i.exec(s);
  if (!m) return null;
  const k = { '': 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4, P: 1024 ** 5 }[m[2].toUpperCase()];
  return Math.round(Number(m[1]) * k);
}

export function table(rows, { gap = 2, right = [] } = {}) {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, String(c).length)));
  return rows
    .map((r) =>
      r
        .map((c, i) => (i === r.length - 1 ? String(c) : right.includes(i) ? String(c).padStart(w[i]) : String(c).padEnd(w[i] + gap)))
        .join(''),
    )
    .join('\n');
}

export const isRoot = (ctx) => ctx.state.user === 'root';
export const os = (ctx) => ctx.state.os;
export const now = (ctx) => ctx.vfs.now();

export function permDenied(ctx, name) {
  ctx.err(`${name}: Insufficient privileges\n`);
  return 1;
}

export function ensureDir(vfs, path, owner = 'root', group = 'root') {
  vfs.mkdirp(path, '/', { owner, group });
}

export function setFile(vfs, path, content, o = {}) {
  const parent = path.slice(0, path.lastIndexOf('/')) || '/';
  vfs.mkdirp(parent, '/', { owner: 'root', group: 'root' });
  return vfs.writeFile(path, '/', content, o);
}

export function rmQuiet(vfs, path) {
  if (vfs.stat(path, '/', false)) vfs.remove(path, '/');
}
