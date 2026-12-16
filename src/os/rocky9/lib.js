import { parseArgs } from '../../commands/util.js';
import { FsError } from '../../vfs.js';

export { parseArgs, FsError };

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const pad = (s, n) => String(s).padEnd(n);
export const padL = (s, n) => String(s).padStart(n);
export const z2 = (n) => String(n).padStart(2, '0');

export function parts(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' });
  const o = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  const wd = WD.indexOf(o.weekday);
  return { Y: Number(o.year), M: Number(o.month), D: Number(o.day), h: Number(o.hour), m: Number(o.minute), s: Number(o.second), wd };
}

export function offsetMin(d, tz) {
  const p = parts(d, tz);
  return Math.round((Date.UTC(p.Y, p.M - 1, p.D, p.h, p.m, p.s) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
}

export function tzAbbr(state, tz) {
  if (tz === 'UTC') return 'UTC';
  if (tz === 'Asia/Seoul') return 'KST';
  if (tz === 'Asia/Tokyo') return 'JST';
  const off = offsetMin(state.now ? state.now() : new Date(), tz);
  const sign = off < 0 ? '-' : '+';
  return `${sign}${z2(Math.floor(Math.abs(off) / 60))}${Math.abs(off) % 60 ? z2(Math.abs(off) % 60) : ''}`;
}

export function zone(state) {
  return { tz: state.tz, abbr: state.tz === 'Asia/Seoul' ? 'KST' : state.tz === 'UTC' ? 'UTC' : state.tz === 'Asia/Tokyo' ? 'JST' : tzAbbr(state, state.tz) };
}

export function strftime(d, state, fmt, utc = false) {
  const tz = utc ? 'UTC' : state.tz;
  const p = parts(d, tz);
  const off = offsetMin(d, tz);
  const abbr = utc ? 'UTC' : zone(state).abbr;
  const h12 = p.h % 12 || 12;
  const yday = Math.floor((Date.UTC(p.Y, p.M - 1, p.D) - Date.UTC(p.Y, 0, 1)) / 86400000) + 1;
  const map = {
    Y: p.Y, y: z2(p.Y % 100), m: z2(p.M), d: z2(p.D), e: String(p.D).padStart(2, ' '), H: z2(p.h), M: z2(p.m), S: z2(p.s), I: z2(h12), l: String(h12).padStart(2, ' '),
    p: p.h < 12 ? 'AM' : 'PM', b: MON[p.M - 1], h: MON[p.M - 1], B: MONL[p.M - 1], a: WD[p.wd], A: WDL[p.wd], u: p.wd || 7, w: p.wd, j: String(yday).padStart(3, '0'),
    Z: abbr, z: `${off < 0 ? '-' : '+'}${z2(Math.floor(Math.abs(off) / 60))}${z2(Math.abs(off) % 60)}`, s: Math.floor(d.getTime() / 1000), n: '\n', t: '\t', '%': '%',
  };
  map.F = `${map.Y}-${map.m}-${map.d}`;
  map.T = `${map.H}:${map.M}:${map.S}`;
  map.R = `${map.H}:${map.M}`;
  map.D = `${map.m}/${map.d}/${map.y}`;
  map.c = `${map.a} ${map.b} ${map.e} ${map.T} ${map.Y}`;
  map.x = map.D;
  map.X = map.T;
  map.r = `${map.I}:${map.M}:${map.S} ${map.p}`;
  map.N = '000000000';
  return fmt.replace(/%([A-Za-z%])/g, (m, c) => (c in map ? String(map[c]) : m));
}

// systemd의 상대 시각 표기("3 days ago", "5min ago")
export function ago(from, now) {
  const s = Math.max(0, Math.floor((now - from) / 1000));
  const day = 86400;
  if (s >= 365 * day) return `${Math.floor(s / (365 * day))} years ${Math.floor((s % (365 * day)) / (30 * day))} months ago`;
  if (s >= 30 * day) return `${Math.floor(s / (30 * day))} months ${Math.floor((s % (30 * day)) / day)} days ago`;
  if (s >= 7 * day) return `${Math.floor(s / (7 * day))} weeks ${Math.floor((s % (7 * day)) / day)} days ago`;
  if (s >= 2 * day) return `${Math.floor(s / day)} days ago`;
  if (s >= 25 * 3600) return `1 day ${Math.floor((s - day) / 3600)}h ago`;
  if (s >= 6 * 3600) return `${Math.floor(s / 3600)}h ago`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}min ago`;
  if (s >= 300) return `${Math.floor(s / 60)}min ago`;
  if (s >= 60) return `${Math.floor(s / 60)}min ${s % 60}s ago`;
  return `${s}s ago`;
}

export function upText(ms) {
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const hm = h ? `${h}:${z2(m)}` : `${m} min`;
  if (d) return `${d} day${d > 1 ? 's' : ''}, ${hm}`;
  return hm;
}

export const isRoot = (ctx) => ctx.state.user === 'root';

export function needRoot(ctx, name, msg) {
  if (isRoot(ctx)) return false;
  ctx.err(msg ?? `${name}: Permission denied.\n`);
  return true;
}

export function readText(vfs, path) {
  const n = vfs.stat(path, '/');
  return n && n.type === 'f' ? n.content : '';
}

export function writeText(vfs, path, content, opts = {}) {
  vfs.writeFile(path, '/', content, opts);
}

export function lines(text) {
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

export function editLines(vfs, path, fn) {
  const next = fn(lines(readText(vfs, path)));
  const n = vfs.stat(path, '/');
  const keep = n ? { owner: n.owner, group: n.group, mode: n.mode } : {};
  vfs.writeFile(path, '/', next.length ? next.join('\n') + '\n' : '', keep);
  const nn = vfs.stat(path, '/');
  if (n) nn.mode = n.mode;
}

export function appendLine(vfs, path, line) {
  editLines(vfs, path, (l) => [...l, line]);
}

export function ensureDir(vfs, path, opts) {
  vfs.mkdirp(path, '/', opts);
}

export function putFile(vfs, path, content, { owner = 'root', group = 'root', mode = 0o644 } = {}) {
  const i = path.lastIndexOf('/');
  if (i > 0) vfs.mkdirp(path.slice(0, i), '/');
  vfs.writeFile(path, '/', content, { owner, group, mode });
  const n = vfs.stat(path, '/');
  n.mode = mode;
  n.owner = owner;
  n.group = group;
  return n;
}

export function human1024(kb) {
  const units = ['K', 'M', 'G', 'T'];
  let v = kb;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v < 10 && i > 0 ? (Math.ceil(v * 10) / 10).toFixed(1) : Math.ceil(v)}${units[i]}`;
}

// 일반 목록 표: 열 너비를 내용에 맞춘다
export function table(rows, { sep = ' ', right = [], trim = true } = {}) {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, String(c).length)));
  return rows
    .map((r) => {
      const s = r.map((c, i) => (i === r.length - 1 && !right.includes(i) ? String(c) : right.includes(i) ? String(c).padStart(w[i]) : String(c).padEnd(w[i]))).join(sep);
      return trim ? s.replace(/\s+$/, '') : s;
    })
    .join('\n') + '\n';
}

export function daysSince1970(d) {
  return Math.floor(d.getTime() / 86400000);
}

// 짧은 의사 난수(결정적)
export function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function uuidFrom(seed) {
  let s = '';
  for (let i = 0; i < 32; i++) s += (hash(seed + i) % 16).toString(16);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export function resolvePath(ctx, p) {
  return ctx.vfs.abs(p, ctx.state.cwd);
}

export function readInput(ctx, name, files, each) {
  let status = 0;
  const list = files.length ? files : ['-'];
  for (const f of list) {
    let text;
    if (f === '-') text = ctx.stdin;
    else {
      try {
        text = ctx.vfs.readFile(f, ctx.state.cwd);
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        ctx.err(`${name}: ${f}: ${e.message}\n`);
        status = 1;
        continue;
      }
    }
    each(f, text);
  }
  return status;
}

export function usageErr(ctx, name, msg) {
  ctx.err(`${name}: ${msg}\nTry '${name} --help' for more information.\n`);
  return 1;
}

// 소요 시간이 있는 동작을 짧게 흉내 낸다. 브라우저에서만 기다리고 노드 테스트에서는 바로 지나간다.
export const pause = (ms) => (globalThis.document ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());
