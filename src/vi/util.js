// vi 공용 도구: 문자 폭, 문자 종류, 키 이름 변환, 순차 실행
// 한계: UTF-16 서로게이트 쌍(이모지 등 BMP 밖 문자)은 한 칸씩 따로 취급한다.

export class Abort extends Error {}

export function isWide(c) {
  return (
    (c >= 0x1100 && c <= 0x115f) ||
    (c >= 0x2e80 && c <= 0xa4cf && c !== 0x303f) ||
    (c >= 0xac00 && c <= 0xd7a3) ||
    (c >= 0xf900 && c <= 0xfaff) ||
    (c >= 0xfe30 && c <= 0xfe6f) ||
    (c >= 0xff00 && c <= 0xff60) ||
    (c >= 0xffe0 && c <= 0xffe6)
  );
}

// 화면 칸 수. vcol 은 이 문자가 시작하는 가상 열(탭 계산용)
export function cw(ch, vcol, ts, list) {
  if (ch === '\t') return list ? 2 : ts - (vcol % ts);
  const c = ch.charCodeAt(0);
  if (c < 32 || c === 127) return 2;
  if (c >= 0x300 && c <= 0x36f) return 0;
  return isWide(c) ? 2 : 1;
}

export function strWidth(s) {
  let w = 0;
  for (const ch of s) w += cw(ch, w, 8, false);
  return w;
}

// 문자 index col 이 시작하는 가상 열(0부터)
export function vcolOf(line, col, ts, list = false) {
  let v = 0;
  for (let i = 0; i < col && i < line.length; i++) v += cw(line[i], v, ts, list);
  return v;
}

// 문자 index col 이 차지하는 가상 열 범위의 마지막 칸
export function vcolEnd(line, col, ts, list = false) {
  const s = vcolOf(line, col, ts, list);
  if (col >= line.length) return s;
  return s + Math.max(cw(line[col], s, ts, list), 1) - 1;
}

// 가상 열 v(0부터)에 해당하는 문자 index. 줄보다 길면 줄 길이(끝 다음 위치)
export function colAtVcol(line, v, ts, list = false) {
  let x = 0;
  for (let i = 0; i < line.length; i++) {
    const w = cw(line[i], x, ts, list);
    if (v < x + Math.max(w, 1)) return i;
    x += w;
  }
  return line.length;
}

export function firstNonBlank(line) {
  let i = 0;
  while (i < line.length && (line[i] === ' ' || line[i] === '\t')) i++;
  return i;
}

export function isWhite(ch) {
  return ch === ' ' || ch === '\t';
}

// 단어 문자 종류. 0 공백, 1 구두점, 2 단어, 그 외는 문자 체계별 구분
export function cls(ch, big) {
  if (ch === undefined || ch === '' || ch === ' ' || ch === '\t' || ch === '\0') return 0;
  if (big) return 1;
  const c = ch.charCodeAt(0);
  if (c < 0x80) return ch === '_' || (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 2 : 1;
  if (c < 0x100) return c >= 0xc0 ? 2 : 1;
  if (c >= 0xac00 && c <= 0xd7a3) return 0xac00;
  if (c >= 0x1100 && c <= 0x11ff) return 0xac00;
  if (c >= 0x3130 && c <= 0x318f) return 0xac00;
  if (c >= 0x3040 && c <= 0x309f) return 0x3040;
  if (c >= 0x30a0 && c <= 0x30ff) return 0x30a0;
  if (c >= 0x4e00 && c <= 0x9fff) return 0x4e00;
  if ((c >= 0x2000 && c <= 0x206f) || (c >= 0x3000 && c <= 0x303f) || (c >= 0xff00 && c <= 0xff0f) || (c >= 0x2190 && c <= 0x2bff)) return 1;
  return 2;
}

export function isWordChar(ch) {
  return cls(ch, false) >= 2;
}

// UTF-8 바이트 수
const enc = new TextEncoder();
export function byteLen(s) {
  return enc.encode(s).length;
}

// 키 이름 <-> 문자(매크로·레지스터 저장용)
const NAMED = {
  ArrowUp: '', ArrowDown: '', ArrowLeft: '', ArrowRight: '',
  Home: '', End: '', PageUp: '', PageDown: '', Delete: '', Insert: '',
};
const NAMED_REV = Object.fromEntries(Object.entries(NAMED).map(([k, v]) => [v, k]));

export function normKey(name) {
  if (name === 'Space') return ' ';
  if (name === 'Esc') return 'Escape';
  if (name === 'Return') return 'Enter';
  if (name === 'Del') return 'Delete';
  const m = /^(?:Ctrl|C)-(.)$/i.exec(name);
  if (m) {
    const c = m[1];
    if (c === '[') return 'Escape';
    if (c === 'm' || c === 'M') return 'Enter';
    if (c === 'i' || c === 'I') return 'Tab';
    return 'Ctrl-' + (/[A-Za-z]/.test(c) ? c.toLowerCase() : c);
  }
  return name;
}

export function keyToChar(name) {
  if (name.length === 1) return name;
  if (name === 'Escape') return '\x1b';
  if (name === 'Enter') return '\r';
  if (name === 'Backspace') return '\x7f';
  if (name === 'Tab') return '\t';
  if (NAMED[name]) return NAMED[name];
  const m = /^Ctrl-(.)$/.exec(name);
  if (m) {
    const c = m[1];
    if (c === '@') return '\0';
    if (c === '?') return '\x7f';
    if (/[a-z]/.test(c)) return String.fromCharCode(c.charCodeAt(0) - 96);
    if (c === '\\') return '\x1c';
    if (c === ']') return '\x1d';
    if (c === '^') return '\x1e';
    if (c === '_') return '\x1f';
  }
  return '';
}

export function charToKey(ch) {
  if (ch === '\x1b') return 'Escape';
  if (ch === '\r') return 'Enter';
  if (ch === '\n') return 'Ctrl-j';
  if (ch === '\x7f') return 'Backspace';
  if (ch === '\t') return 'Tab';
  if (NAMED_REV[ch]) return NAMED_REV[ch];
  const c = ch.charCodeAt(0);
  if (c === 0) return 'Ctrl-@';
  if (c >= 1 && c <= 26) return 'Ctrl-' + String.fromCharCode(c + 96);
  if (c === 0x1c) return 'Ctrl-\\';
  if (c === 0x1d) return 'Ctrl-]';
  if (c === 0x1e) return 'Ctrl-^';
  if (c === 0x1f) return 'Ctrl-_';
  return ch;
}

export function tokenize(str) {
  return Array.from(str, charToKey);
}

// 항목마다 fn 실행. Promise 를 돌려주면 끝난 뒤 이어서 실행(없으면 동기)
export function eachSeq(arr, fn, i = 0) {
  for (; i < arr.length; i++) {
    const r = fn(arr[i], i);
    if (r && typeof r.then === 'function') return r.then(() => eachSeq(arr, fn, i + 1));
  }
  return undefined;
}

export function isThen(r) {
  return r && typeof r.then === 'function';
}

export function plural(n, one, many) {
  return n === 1 ? one : many;
}

export function cmpPos(a, b) {
  return a.row - b.row || a.col - b.col;
}

export function indentWidth(line, ts) {
  let v = 0;
  for (const ch of line) {
    if (ch === ' ') v++;
    else if (ch === '\t') v += ts - (v % ts);
    else break;
  }
  return v;
}

export function makeIndent(width, ts, expandtab) {
  if (width <= 0) return '';
  if (expandtab) return ' '.repeat(width);
  return '\t'.repeat(Math.floor(width / ts)) + ' '.repeat(width % ts);
}
