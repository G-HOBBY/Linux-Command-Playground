// 텍스트 오브젝트. 반환 { start, end, incl, type } (end 는 incl 이 false 면 미포함)
import { cls, isWhite, firstNonBlank } from './util.js';
import { inc, dec, incl, decl, fwdWord, endWord, sentenceStarts } from './motions.js';

const cp = (p) => ({ row: p.row, col: p.col });
const cmp = (a, b) => a.row - b.row || a.col - b.col;

function backInLine(L, p, big) {
  const sclass = cls(L[p.row][p.col], big);
  for (;;) {
    if (p.col === 0) break;
    dec(L, p);
    if (cls(L[p.row][p.col], big) !== sclass) {
      inc(L, p);
      break;
    }
  }
}

function oneLeft(p) {
  if (p.col === 0) return false;
  p.col--;
  return true;
}

function currentWord(ed, count, include, big) {
  const L = ed.b.lines;
  const p = { row: ed.row, col: ed.col };
  let inclusive = true;
  let includeWhite = false;
  if (L[p.row] === '') {
    // 빈 줄 위: 빈 줄 하나를 단어로 취급
    return { start: cp(p), end: cp(p), incl: false, empty: true };
  }
  backInLine(L, p, big);
  let start = cp(p);
  const c0 = () => cls(L[p.row][p.col], big);
  if ((c0() === 0) === include) {
    if (!endWord(L, p, 1, big, true, true)) return null;
  } else {
    fwdWord(L, p, 1, big, true);
    if (p.col === 0) decl(L, p);
    else oneLeft(p);
    if (include) includeWhite = true;
  }
  count--;
  while (count > 0) {
    inclusive = true;
    if (incl(L, p) === -1) return null;
    if (include !== (c0() === 0)) {
      if (!fwdWord(L, p, 1, big, true) && count > 1) return null;
      if (!oneLeft(p)) inclusive = false;
    } else if (!endWord(L, p, 1, big, true, true)) return null;
    count--;
  }
  if (includeWhite && (c0() !== 0 || (p.col === 0 && !inclusive))) {
    const save = cp(p);
    const q = cp(start);
    if (oneLeft(q)) {
      backInLine(L, q, big);
      if (cls(L[q.row][q.col], big) === 0 && q.col > 0) start = cp(q);
    }
    p.row = save.row;
    p.col = save.col;
  }
  return { start, end: cp(p), incl: inclusive };
}

function currentPara(ed, count, include) {
  const L = ed.b.lines;
  const blank = (r) => /^\s*$/.test(L[r]);
  let r = ed.row;
  const kind = blank(r);
  let s = r;
  while (s > 0 && blank(s - 1) === kind) s--;
  let e = r;
  const run = (from, k) => {
    let x = from;
    while (x + 1 < L.length && blank(x + 1) === k) x++;
    return x;
  };
  e = run(r, kind);
  let curKind = kind;
  let n = count;
  if (include) {
    // ap: 문단 + 뒤따르는 빈 줄(또는 빈 줄 + 뒤따르는 문단)
    if (e + 1 >= L.length) {
      // 뒤가 없으면 앞쪽 빈 줄 포함
      if (!kind && s > 0) {
        let q = s - 1;
        while (q > 0 && blank(q - 1)) q--;
        s = q;
      } else if (kind) return null;
    } else {
      e = run(e + 1, !curKind);
    }
    n--;
    while (n > 0) {
      if (e + 1 >= L.length) return null;
      e = run(e + 1, curKind);
      if (e + 1 < L.length) e = run(e + 1, !curKind);
      n--;
    }
  } else {
    n--;
    while (n > 0) {
      if (e + 1 >= L.length) return null;
      curKind = !curKind;
      e = run(e + 1, curKind);
      n--;
    }
  }
  return { start: { row: s, col: 0 }, end: { row: e, col: 0 }, incl: true, type: 'line' };
}

function currentSentence(ed, count, include) {
  const L = ed.b.lines;
  const st = sentenceStarts(L);
  const cur = { row: ed.row, col: ed.col };
  let idx = -1;
  for (let i = 0; i < st.length; i++) if (cmp(st[i], cur) <= 0) idx = i;
  if (idx < 0) return null;
  const endOf = (i) => {
    // i 번째 문장의 마지막 문자 위치(끝 공백 제외)
    const nx = st[i + 1];
    let p = nx ? { row: nx.row, col: nx.col } : { row: L.length - 1, col: L[L.length - 1].length };
    decl(L, p);
    if (nx) {
      // 공백/줄바꿈 건너뛰어 뒤로
      while ((p.col >= L[p.row].length || isWhite(L[p.row][p.col])) && (p.row > st[i].row || p.col > st[i].col)) {
        if (dec(L, p) === -1) break;
        if (p.col >= L[p.row].length && p.col > 0) p.col = L[p.row].length - 1;
      }
    } else if (p.col >= L[p.row].length) p.col = Math.max(L[p.row].length - 1, 0);
    return p;
  };
  let first = idx;
  let last = idx + count - 1;
  if (last >= st.length) last = st.length - 1;
  const s = { row: st[first].row, col: st[first].col };
  const e = endOf(last);
  if (L[s.row] === '' && s.row === e.row) return { start: s, end: s, incl: false, empty: true };
  if (include) {
    const nx = st[last + 1];
    let tail = cp(e);
    const lineLen = L[tail.row].length;
    if (tail.col + 1 < lineLen && isWhite(L[tail.row][tail.col + 1])) {
      while (tail.col + 1 < lineLen && isWhite(L[tail.row][tail.col + 1])) tail.col++;
      return { start: s, end: tail, incl: true };
    }
    // 뒤 공백이 없으면 앞 공백 포함
    const q = cp(s);
    while (q.col > 0 && isWhite(L[q.row][q.col - 1])) q.col--;
    return { start: q, end: e, incl: true };
  }
  return { start: s, end: e, incl: true };
}

function currentQuote(ed, q, include, count) {
  const line = ed.b.lines[ed.row];
  const pos = [];
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') {
      i++;
      continue;
    }
    if (line[i] === q) pos.push(i);
  }
  const pairs = [];
  for (let i = 0; i + 1 < pos.length; i += 2) pairs.push([pos[i], pos[i + 1]]);
  const col = ed.col;
  let pr = pairs.find(([s, e]) => col >= s && col <= e);
  if (!pr) pr = pairs.find(([s]) => s > col);
  if (!pr) return null;
  let [s, e] = pr;
  const row = ed.row;
  if (include) {
    let e2 = e;
    if (isWhite(line[e + 1])) {
      while (isWhite(line[e2 + 1])) e2++;
      return { start: { row, col: s }, end: { row, col: e2 }, incl: true };
    }
    let s2 = s;
    while (s2 > 0 && isWhite(line[s2 - 1])) s2--;
    return { start: { row, col: s2 }, end: { row, col: e }, incl: true };
  }
  if (count >= 2) return { start: { row, col: s }, end: { row, col: e }, incl: true };
  return { start: { row, col: s + 1 }, end: { row, col: e }, incl: false };
}

// 괄호 블록. open/close 문자
function findOpen(L, p, open, close) {
  // p 위치(포함)에서 거슬러 올라가며 짝 없는 open 을 찾는다
  let depth = 0;
  const q = cp(p);
  for (;;) {
    const ch = L[q.row][q.col];
    if (ch === close && !(q.row === p.row && q.col === p.col)) depth++;
    else if (ch === open) {
      if (depth === 0) return cp(q);
      depth--;
    }
    if (q.col === 0) {
      if (q.row === 0) return null;
      q.row--;
      q.col = L[q.row].length - 1;
      while (q.col < 0) {
        if (q.row === 0) return null;
        q.row--;
        q.col = L[q.row].length - 1;
      }
    } else q.col--;
  }
}
function findClose(L, p, open, close) {
  let depth = 0;
  const q = cp(p);
  q.col++;
  for (;;) {
    while (q.col >= L[q.row].length) {
      if (q.row >= L.length - 1) return null;
      q.row++;
      q.col = 0;
    }
    const ch = L[q.row][q.col];
    if (ch === open) depth++;
    else if (ch === close) {
      if (depth === 0) return cp(q);
      depth--;
    }
    q.col++;
  }
}

function currentBlock(ed, open, close, include, count) {
  const L = ed.b.lines;
  let p = { row: ed.row, col: ed.col };
  const ch = L[p.row][p.col];
  if (ch === close) {
    // 닫는 괄호 위: 그 괄호의 짝을 안쪽으로 본다
    const o = findOpen(L, p, open, close);
    if (!o) return null;
    p = o;
  } else if (ch !== open) {
    const o = findOpen(L, p, open, close);
    if (!o) {
      // 커서가 괄호 밖이면 같은 줄의 다음 open 을 찾는다(ib 의 동작)
      const line = L[p.row];
      const k = line.indexOf(open, p.col);
      if (k < 0) return null;
      p = { row: p.row, col: k };
    } else p = o;
  }
  let o = cp(p);
  for (let k = 1; k < count; k++) {
    const prev = cp(o);
    prev.col--;
    if (prev.col < 0) {
      if (prev.row === 0) return null;
      prev.row--;
      prev.col = L[prev.row].length - 1;
    }
    const oo = findOpen(L, prev, open, close);
    if (!oo) return null;
    o = oo;
  }
  const c = findClose(L, o, open, close);
  if (!c) return null;
  if (include) return { start: o, end: c, incl: true };
  const s = cp(o);
  incl(L, s);
  const e = cp(c);
  let sol = e.col === 0;
  decl(L, e);
  while (inIndent(L, e, 1)) {
    sol = true;
    if (decl(L, e) !== 0) break;
  }
  if (cmp(s, c) > 0 || (s.row === c.row && s.col >= c.col)) return { start: s, end: s, incl: false, empty: true };
  if (sol) {
    incl(L, e);
    return { start: s, end: e, incl: false };
  }
  if (cmp(s, e) <= 0) return { start: s, end: e, incl: true };
  return { start: s, end: s, incl: false, empty: true };
}

function inIndent(L, p, extra) {
  const line = L[p.row];
  let col = 0;
  while (col < line.length && isWhite(line[col])) col++;
  return col >= p.col + extra;
}

function currentTag(ed, include, count) {
  const L = ed.b.lines;
  const text = L.join('\n');
  const starts = [];
  let off = 0;
  for (const l of L) {
    starts.push(off);
    off += l.length + 1;
  }
  const toPos = (o) => {
    let r = 0;
    while (r + 1 < starts.length && starts[r + 1] <= o) r++;
    return { row: r, col: o - starts[r] };
  };
  const cursor = starts[ed.row] + ed.col;
  const re = /<(\/?)([A-Za-z][^\s>\/]*)([^>]*?)(\/?)>/g;
  const stack = [];
  const pairs = [];
  let m;
  while ((m = re.exec(text))) {
    if (m[4] === '/') continue;
    const name = m[2].toLowerCase();
    if (m[1] === '') stack.push({ name, s: m.index, e: m.index + m[0].length });
    else {
      let k = stack.length - 1;
      while (k >= 0 && stack[k].name !== name) k--;
      if (k >= 0) {
        const o = stack[k];
        stack.length = k;
        pairs.push({ os: o.s, oe: o.e, cs: m.index, ce: m.index + m[0].length });
      }
    }
  }
  const inside = pairs.filter((p) => p.os <= cursor && cursor < p.ce).sort((a, b) => a.ce - a.os - (b.ce - b.os));
  const pr = inside[count - 1];
  if (!pr) return null;
  if (include) return { start: toPos(pr.os), end: toPos(pr.ce - 1), incl: true };
  if (pr.oe >= pr.cs) return { start: toPos(pr.oe), end: toPos(pr.oe), incl: false, empty: true };
  return { start: toPos(pr.oe), end: toPos(pr.cs), incl: false };
}

const BLOCKS = { '(': ['(', ')'], ')': ['(', ')'], b: ['(', ')'], '{': ['{', '}'], '}': ['{', '}'], B: ['{', '}'], '[': ['[', ']'], ']': ['[', ']'], '<': ['<', '>'], '>': ['<', '>'] };

export function textObject(ed, kind, ch, count) {
  const include = kind === 'a';
  if (ch === 'w' || ch === 'W') return currentWord(ed, count, include, ch === 'W');
  if (ch === 'p') return currentPara(ed, count, include);
  if (ch === 's') return currentSentence(ed, count, include);
  if (ch === '"' || ch === "'" || ch === '`') return currentQuote(ed, ch, include, count);
  if (BLOCKS[ch]) return currentBlock(ed, BLOCKS[ch][0], BLOCKS[ch][1], include, count);
  if (ch === 't') return currentTag(ed, include, count);
  return null;
}

export const OBJECT_CHARS = 'wWpsbB()[]{}<>"\'`t';
