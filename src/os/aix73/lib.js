import { dateParts } from '../../commands/util.js';

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const pad = (s, n) => String(s).padEnd(n);
export const lpad = (s, n) => String(s).padStart(n);
export const z2 = (n) => String(n).padStart(2, '0');

// POSIX getopt 비슷한 해석. flags: 문자 모음, valued: 값을 받는 문자 모음.
// 알 수 없는 옵션은 { bad: 'x' }를 돌려준다.
export function getopt(args, flags, valued = '') {
  const set = new Set();
  const vals = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.length > 1 && a[0] === '-') {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valued.includes(c)) {
          const v = a.slice(j + 1) || args[++i];
          if (v === undefined) return { bad: c, missing: true };
          vals[c] = v;
          set.add(c);
          break;
        }
        if (!flags.includes(c)) return { bad: c };
        set.add(c);
      }
    } else rest.push(a);
  }
  return { flags: set, vals, rest };
}

export function badFlag(ctx, name, p, usage) {
  ctx.err(p.missing ? `${name}: A parameter must be specified with the -${p.bad} option.\n` : `${name}: Not a recognized flag: ${p.bad}\n`);
  if (usage) ctx.err(`Usage: ${usage}\n`);
  return 2;
}

export function usage(ctx, text) {
  ctx.err(`Usage: ${text}\n`);
  return 2;
}

export function aixDate(d, now, tz) {
  const p = dateParts(d, tz);
  const day = z2(p.day);
  if (d > now || now - d > 182.62 * 86400000) return `${p.mon} ${day}  ${p.year}`;
  return `${p.mon} ${day} ${p.hh}:${p.mm}`;
}

// ps, who 등에서 쓰는 짧은 날짜: "Dec 01"
export function shortDate(d, tz) {
  const p = dateParts(d, tz);
  return `${p.mon} ${z2(p.day)}`;
}

export function clock(d, tz) {
  const p = dateParts(d, tz);
  return `${p.hh}:${p.mm}:${p.ss}`;
}

export function dateLine(d, tz, abbr) {
  const p = dateParts(d, tz);
  return `${p.wd} ${p.mon} ${String(p.day).padStart(2, ' ')} ${p.hh}:${p.mm}:${p.ss} ${abbr} ${p.year}`;
}

// 표: rows는 배열의 배열, widths는 각 열 너비(마지막 열은 패딩 없음)
export function table(rows, widths) {
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? String(c) : pad(c, widths[i]))).join('')).join('\n') + '\n';
}

export const sizeToMB = (s) => {
  const m = /^(\d+(?:\.\d+)?)([KMGT]?)$/i.exec(String(s));
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toUpperCase();
  return u === 'K' ? n / 1024 : u === 'G' ? n * 1024 : u === 'T' ? n * 1048576 : n;
};

// 왼쪽 열: 라벨(최소 20칸) 뒤에 값을 붙이고 w칸으로 맞춘다.
export const lbl = (label, value, w) => pad(pad(label + ':', Math.max(20, label.length + 2)) + value, w);

export function readFile(ctx, path) {
  return ctx.vfs.stat(path, ctx.state.cwd)?.content ?? null;
}

export function isRoot(ctx) {
  return ctx.state.user === 'root';
}

export function needRoot(ctx, name) {
  if (isRoot(ctx)) return false;
  ctx.err(`${name}: 3004-692 Error while executing command: you must be root to run this command.\n`);
  return true;
}
