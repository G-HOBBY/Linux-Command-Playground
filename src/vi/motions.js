// 이동(모션) 정의. 각 함수는 (ed, n, hasN, ctx) -> 결과 | null
// 결과: { row, col, type: 'excl'|'incl'|'line', jump, vert, want, reg1, setTop }
import { cls, firstNonBlank, colAtVcol, vcolOf, isWhite } from './util.js';
import { findMatch, compile } from './regex.js';

export const M = {};

// ---- 위치 걷기(vim 의 inc/dec 와 같은 규칙) ----
export function inc(L, p) {
  const line = L[p.row];
  if (p.col < line.length) {
    p.col++;
    return p.col < line.length ? 0 : 2;
  }
  if (p.row < L.length - 1) {
    p.row++;
    p.col = 0;
    return 1;
  }
  return -1;
}

export function dec(L, p) {
  if (p.col > 0) {
    p.col--;
    return 0;
  }
  if (p.row > 0) {
    p.row--;
    p.col = L[p.row].length;
    return 1;
  }
  return -1;
}

export function incl(L, p) {
  let r = inc(L, p);
  if (r >= 1 && p.col) r = inc(L, p);
  return r;
}

export function decl(L, p) {
  let r = dec(L, p);
  if (r === 1 && p.col) r = dec(L, p);
  return r;
}

const clsAt = (L, p, big) => cls(L[p.row][p.col], big);

function skipChars(L, p, c, dir, big) {
  while (clsAt(L, p, big) === c) {
    if ((dir > 0 ? inc(L, p) : dec(L, p)) === -1) return true;
  }
  return false;
}

export function fwdWord(L, p, count, big, eol) {
  while (--count >= 0) {
    const sclass = clsAt(L, p, big);
    const lastLine = p.row === L.length - 1;
    let i = inc(L, p);
    if (i === -1 || (i >= 1 && lastLine)) return false;
    if (i >= 1 && eol && count === 0) return true;
    if (sclass !== 0) {
      while (clsAt(L, p, big) === sclass) {
        i = inc(L, p);
        if (i === -1 || (i >= 1 && eol && count === 0)) return true;
      }
    }
    while (clsAt(L, p, big) === 0) {
      if (p.col === 0 && L[p.row] === '') break;
      i = inc(L, p);
      if (i === -1 || (i >= 1 && lastLine)) return true;
    }
  }
  return true;
}

export function bckWord(L, p, count, big, stop) {
  while (--count >= 0) {
    const sclass = clsAt(L, p, big);
    if (dec(L, p) === -1) return false;
    let finished = false;
    if (!stop || sclass === clsAt(L, p, big) || sclass === 0) {
      while (clsAt(L, p, big) === 0) {
        if (p.col === 0 && L[p.row] === '') {
          finished = true;
          break;
        }
        if (dec(L, p) === -1) return true;
      }
      if (!finished && skipChars(L, p, clsAt(L, p, big), -1, big)) return true;
    }
    if (!finished) inc(L, p);
    stop = false;
  }
  return true;
}

export function endWord(L, p, count, big, stop, empty) {
  while (--count >= 0) {
    const sclass = clsAt(L, p, big);
    if (inc(L, p) === -1) return false;
    let finished = false;
    if (clsAt(L, p, big) === sclass && sclass !== 0) {
      if (skipChars(L, p, sclass, 1, big)) return false;
    } else if (!stop || sclass === 0) {
      while (clsAt(L, p, big) === 0) {
        if (empty && p.col === 0 && L[p.row] === '') {
          finished = true;
          break;
        }
        if (inc(L, p) === -1) return false;
      }
      if (!finished && skipChars(L, p, clsAt(L, p, big), 1, big)) return false;
    }
    if (!finished) dec(L, p);
    stop = false;
  }
  return true;
}

export function bckendWord(L, p, count, big, eol) {
  while (--count >= 0) {
    const sclass = clsAt(L, p, big);
    let i = dec(L, p);
    if (i === -1) return false;
    if (eol && i === 1) return true;
    if (sclass !== 0) {
      while (clsAt(L, p, big) === sclass) {
        i = dec(L, p);
        if (i === -1 || (eol && i === 1)) return true;
      }
    }
    while (clsAt(L, p, big) === 0) {
      if (p.col === 0 && L[p.row] === '') break;
      i = dec(L, p);
      if (i === -1 || (eol && i === 1)) return true;
    }
  }
  return true;
}

// ---- 공용 ----
export function lastCol(ed, row) {
  return Math.max(ed.b.lines[row].length - 1, 0);
}

function colFromWant(ed, row) {
  const line = ed.b.lines[row];
  if (ed.want === Infinity) return lastCol(ed, row);
  return Math.min(colAtVcol(line, ed.want, ed.o.tabstop, ed.o.list), lastCol(ed, row));
}

function sol(ed, row) {
  if (ed.o.startofline) return firstNonBlank(ed.b.lines[row]);
  return colFromWant(ed, row);
}

const lineRes = (ed, row, jump) => ({ row, col: sol(ed, row), type: 'line', jump, vert: !ed.o.startofline });

// ---- 문자·줄 ----
function moveH(ed, n, wrapOK) {
  let row = ed.row;
  let col = ed.col;
  if (col === 0 && !(wrapOK && row > 0)) return null;
  for (let k = 0; k < n; k++) {
    if (col > 0) col--;
    else if (wrapOK && row > 0) {
      row--;
      col = Math.max(ed.b.lines[row].length - 1, 0);
    } else break;
  }
  return { row, col, type: 'excl' };
}
M.h = M.Backspace = M['Ctrl-h'] = M.ArrowLeft = (ed, n, hn, c) =>
  moveH(ed, n, (c.key[0] === 'Backspace' || c.key[0] === 'Ctrl-h') && ed.o.whichwrap.includes('b'));

function moveL(ed, n, op, wrapOK) {
  let row = ed.row;
  let col = ed.col;
  const L = ed.b.lines;
  let moved = false;
  for (let k = 0; k < n; k++) {
    const len = L[row].length;
    const maxc = op && k === n - 1 ? len : Math.max(len - 1, 0);
    if (col < maxc) {
      col++;
      moved = true;
    } else if (wrapOK && row < L.length - 1) {
      row++;
      col = 0;
      moved = true;
    } else break;
  }
  if (!moved) return null;
  return { row, col, type: 'excl' };
}
M.l = M.ArrowRight = (ed, n, hn, c) => moveL(ed, n, c.op, false);
M[' '] = (ed, n, hn, c) => moveL(ed, n, c.op, ed.o.whichwrap.includes('s'));

function moveJ(ed, n, dir) {
  const last = ed.b.lines.length - 1;
  if ((dir > 0 && ed.row >= last) || (dir < 0 && ed.row <= 0)) return null;
  const row = Math.max(0, Math.min(last, ed.row + dir * n));
  return { row, col: colFromWant(ed, row), type: 'line', vert: true };
}
M.j = M.ArrowDown = M['Ctrl-n'] = M['Ctrl-j'] = (ed, n) => moveJ(ed, n, 1);
M.k = M.ArrowUp = M['Ctrl-p'] = (ed, n) => moveJ(ed, n, -1);
M.gj = M.j;
M.gk = M.k;

M['0'] = M.Home = M.g0 = (ed) => ({ row: ed.row, col: 0, type: 'excl' });
M['^'] = M['g^'] = (ed) => ({ row: ed.row, col: firstNonBlank(ed.b.lines[ed.row]), type: 'excl' });
M.$ = M.End = M['g$'] = (ed, n) => {
  const row = ed.row + n - 1;
  if (row > ed.b.lines.length - 1) return null;
  return { row, col: lastCol(ed, row), type: 'incl', want: Infinity };
};
M.g_ = (ed, n) => {
  const row = ed.row + n - 1;
  if (row > ed.b.lines.length - 1) return null;
  const l = ed.b.lines[row];
  let c = l.length - 1;
  while (c > 0 && isWhite(l[c])) c--;
  return { row, col: Math.max(c, 0), type: 'incl' };
};
M['+'] = M.Enter = (ed, n) => {
  const row = ed.row + n;
  if (row > ed.b.lines.length - 1) return null;
  return { row, col: firstNonBlank(ed.b.lines[row]), type: 'line' };
};
M['-'] = (ed, n) => {
  const row = ed.row - n;
  if (row < 0) return null;
  return { row, col: firstNonBlank(ed.b.lines[row]), type: 'line' };
};
M._ = (ed, n) => {
  const row = ed.row + n - 1;
  if (row > ed.b.lines.length - 1) return null;
  return { row, col: firstNonBlank(ed.b.lines[row]), type: 'line' };
};
M['|'] = (ed, n) => {
  const line = ed.b.lines[ed.row];
  return { row: ed.row, col: Math.min(colAtVcol(line, n - 1, ed.o.tabstop, ed.o.list), lastCol(ed, ed.row)), type: 'excl' };
};
M.gg = (ed, n, hn) => {
  const row = hn ? Math.min(n, ed.b.lines.length) - 1 : 0;
  return lineRes(ed, row, true);
};
M.G = (ed, n, hn) => {
  const row = hn ? Math.min(n, ed.b.lines.length) - 1 : ed.b.lines.length - 1;
  return lineRes(ed, row, true);
};
M['%'] = (ed, n, hn, c) => {
  if (hn) {
    if (n > 100) return null;
    const row = Math.floor((n * ed.b.lines.length + 99) / 100) - 1;
    return lineRes(ed, Math.min(Math.max(row, 0), ed.b.lines.length - 1), true);
  }
  const r = matchBracket(ed, { row: ed.row, col: ed.col });
  if (!r) return null;
  return { row: r.row, col: r.col, type: 'incl', jump: true, reg1: true };
};

export function matchBracket(ed, start) {
  const L = ed.b.lines;
  const pairs = ed.o.matchpairs.split(',').map((s) => s.split(':'));
  const open = pairs.map((x) => x[0]);
  const close = pairs.map((x) => x[1]);
  const line = L[start.row];
  let c = start.col;
  while (c < line.length && !open.includes(line[c]) && !close.includes(line[c])) c++;
  if (c >= line.length) return null;
  const ch = line[c];
  const isOpen = open.includes(ch);
  const mate = isOpen ? close[open.indexOf(ch)] : open[close.indexOf(ch)];
  let depth = 0;
  let row = start.row;
  let col = c;
  const dir = isOpen ? 1 : -1;
  for (;;) {
    const l = L[row];
    const x = l[col];
    if (x !== undefined && (col === 0 || l[col - 1] !== '\\')) {
      if (x === ch) depth++;
      else if (x === mate) {
        depth--;
        if (depth === 0) return { row, col };
      }
    }
    col += dir;
    if (col >= l.length || col < 0) {
      row += dir;
      if (row < 0 || row >= L.length) return null;
      col = dir > 0 ? 0 : L[row].length - 1;
      while (col < 0 && row >= 0) {
        row--;
        if (row < 0) return null;
        col = L[row].length - 1;
      }
    }
  }
}

// ---- 화면 기준 ----
M.H = (ed, n) => {
  const v = ed.view;
  let row = v.top + n - 1;
  if (v.top > 0) row = Math.max(row, v.top + ed.o.scrolloff);
  return lineRes(ed, Math.max(0, Math.min(row, v.bot, ed.b.lines.length - 1)), true);
};
M.L = (ed, n) => {
  const v = ed.view;
  let row = v.bot - n + 1;
  if (v.bot < ed.b.lines.length - 1) row = Math.min(row, v.bot - ed.o.scrolloff);
  return lineRes(ed, Math.max(0, Math.min(row, ed.b.lines.length - 1)), true);
};
M.M = (ed) => {
  const v = ed.view;
  const bot = Math.min(v.bot, ed.b.lines.length - 1);
  return lineRes(ed, v.top + Math.floor((bot - v.top) / 2), true);
};

function scrollH(ed) {
  return Math.max(ed.view.h, 1);
}
M['Ctrl-d'] = (ed, n, hn) => {
  const last = ed.b.lines.length - 1;
  if (ed.row >= last) return null;
  if (hn) ed.o.scroll = n;
  const amt = ed.o.scroll > 0 ? ed.o.scroll : Math.floor(scrollH(ed) / 2);
  const row = Math.min(last, ed.row + amt);
  const top = Math.min(ed.view.top + amt, Math.max(last - scrollH(ed) + 1, ed.view.top));
  const r = lineRes(ed, row, false);
  r.setTop = top;
  return r;
};
M['Ctrl-u'] = (ed, n, hn) => {
  if (ed.row <= 0) return null;
  if (hn) ed.o.scroll = n;
  const amt = ed.o.scroll > 0 ? ed.o.scroll : Math.floor(scrollH(ed) / 2);
  const r = lineRes(ed, Math.max(0, ed.row - amt), false);
  r.setTop = Math.max(0, ed.view.top - amt);
  return r;
};
M['Ctrl-f'] = M.PageDown = (ed, n) => {
  const last = ed.b.lines.length - 1;
  let top = ed.view.top;
  if (ed.view.bot >= last && top >= last) return null;
  for (let k = 0; k < n; k++) top = Math.min(Math.max(ed.view.bot - 1, top + 1), last);
  const so = ed.o.scrolloff;
  const row = Math.min(Math.max(ed.row, top + so), last);
  const r = lineRes(ed, row, false);
  r.setTop = top;
  return r;
};
M['Ctrl-b'] = M.PageUp = (ed, n) => {
  if (ed.view.top <= 0) return null;
  let top = ed.view.top;
  const h = scrollH(ed);
  for (let k = 0; k < n; k++) top = Math.max(0, top - h + 2);
  const bot = top + h - 1;
  const row = Math.min(ed.row, bot - ed.o.scrolloff);
  const r = lineRes(ed, Math.max(row, 0), false);
  r.setTop = top;
  return r;
};
M['Ctrl-e'] = (ed, n) => {
  const last = ed.b.lines.length - 1;
  const top = Math.min(ed.view.top + n, last);
  const row = Math.min(Math.max(ed.row, top + (top > 0 ? ed.o.scrolloff : 0)), last);
  return { row, col: colFromWantKeep(ed, row), type: 'line', vert: true, setTop: top, scrollOnly: true };
};
M['Ctrl-y'] = (ed, n) => {
  const top = Math.max(ed.view.top - n, 0);
  const bot = top + scrollH(ed) - 1;
  const row = Math.min(ed.row, bot - ed.o.scrolloff);
  return { row: Math.max(row, 0), col: colFromWantKeep(ed, Math.max(row, 0)), type: 'line', vert: true, setTop: top, scrollOnly: true };
};
function colFromWantKeep(ed, row) {
  return colFromWant(ed, row);
}

// ---- 단어 ----
function wordMotion(big) {
  return (ed, n, hn, c) => {
    const L = ed.b.lines;
    const p = { row: ed.row, col: ed.col };
    fwdWord(L, p, n, big, c.op);
    let incl = false;
    if (p.row !== ed.row || p.col !== ed.col) {
      if (p.col > 0 && p.col >= L[p.row].length && !c.op) {
        p.col--;
      } else if (p.col > 0 && p.col >= L[p.row].length) {
        p.col--;
        incl = true;
      }
    } else if (!c.op) return null;
    return { row: p.row, col: p.col, type: incl ? 'incl' : 'excl' };
  };
}
M.w = wordMotion(false);
M.W = wordMotion(true);
function backMotion(big) {
  return (ed, n) => {
    const p = { row: ed.row, col: ed.col };
    bckWord(ed.b.lines, p, n, big, false);
    if (p.row === ed.row && p.col === ed.col) return null;
    return { row: p.row, col: p.col, type: 'excl' };
  };
}
M.b = backMotion(false);
M.B = backMotion(true);
function endMotion(big) {
  return (ed, n) => {
    const p = { row: ed.row, col: ed.col };
    endWord(ed.b.lines, p, n, big, false, false);
    if (p.col >= ed.b.lines[p.row].length && p.col > 0) p.col = ed.b.lines[p.row].length - 1;
    if (p.row === ed.row && p.col === ed.col) return null;
    return { row: p.row, col: p.col, type: 'incl' };
  };
}
M.e = endMotion(false);
M.E = endMotion(true);
function geMotion(big) {
  return (ed, n) => {
    const p = { row: ed.row, col: ed.col };
    bckendWord(ed.b.lines, p, n, big, false);
    if (p.col >= ed.b.lines[p.row].length && p.col > 0) p.col = ed.b.lines[p.row].length - 1;
    if (p.row === ed.row && p.col === ed.col) return null;
    return { row: p.row, col: p.col, type: 'incl' };
  };
}
M.ge = geMotion(false);
M.gE = geMotion(true);

// ---- 문자 찾기 ----
export function charSearch(ed, n, ch, dir, till, rep) {
  const line = ed.b.lines[ed.row];
  let col = ed.col;
  let stop = !(rep && till && n === 1);
  for (let k = 0; k < n; k++) {
    for (;;) {
      col += dir;
      if (col < 0 || col >= line.length) return null;
      if (line[col] === ch && stop) break;
      stop = true;
    }
  }
  if (till) col -= dir;
  return { row: ed.row, col, type: dir > 0 ? 'incl' : 'excl' };
}
for (const [k, dir, till] of [['f', 1, false], ['F', -1, false], ['t', 1, true], ['T', -1, true]]) {
  M[k] = (ed, n, hn, c) => {
    const ch = c.key[1];
    if (ch === undefined || ch.length > 1) return null;
    ed.lastFind = { ch, dir, till };
    const r = charSearch(ed, n, ch, dir, till, false);
    return r;
  };
}
M[';'] = (ed, n) => {
  const f = ed.lastFind;
  if (!f) return null;
  return charSearch(ed, n, f.ch, f.dir, f.till, true);
};
M[','] = (ed, n) => {
  const f = ed.lastFind;
  if (!f) return null;
  return charSearch(ed, n, f.ch, -f.dir, f.till, true);
};

// ---- 문단·섹션 ----
function startPS(L, row, what, both) {
  const l = L[row];
  if (what === '') return l === '';
  return l[0] === what || (both && l[0] === '}');
}
function findPar(ed, dir, count, what, both) {
  const L = ed.b.lines;
  let curr = ed.row;
  while (count--) {
    let didSkip = false;
    for (let first = true; ; first = false) {
      if (L[curr] !== '') didSkip = true;
      if (!first && didSkip && startPS(L, curr, what, both)) break;
      curr += dir;
      if (curr < 0 || curr > L.length - 1) {
        if (count) return null;
        curr -= dir;
        break;
      }
    }
  }
  if (both && L[curr][0] === '}') curr++;
  if (curr > L.length - 1) curr = L.length - 1;
  if (curr === L.length - 1 && what !== '}' && dir > 0) {
    const len = L[curr].length;
    if (len) return { row: curr, col: len - 1, type: 'incl', jump: true, reg1: true };
  }
  return { row: curr, col: 0, type: 'excl', jump: true, reg1: true };
}
M['}'] = (ed, n) => findPar(ed, 1, n, '', false);
M['{'] = (ed, n) => findPar(ed, -1, n, '', false);
M[']]'] = (ed, n, hn, c) => findPar(ed, 1, n, '{', c.op);
M['[['] = (ed, n) => findPar(ed, -1, n, '{', false);
M[']['] = (ed, n) => findPar(ed, 1, n, '}', false);
M['[]'] = (ed, n) => findPar(ed, -1, n, '}', false);

// [( [{ ]) ]} : 짝이 없는 괄호로 이동
function unmatched(open, close, dir) {
  return (ed, n) => {
    const L = ed.b.lines;
    let row = ed.row;
    let col = ed.col;
    let found = null;
    let depth = 0;
    let left = n;
    const stepIn = dir < 0 ? open : close;
    const stepOut = dir < 0 ? close : open;
    for (;;) {
      col += dir;
      if (col < 0 || col >= L[row].length) {
        row += dir;
        if (row < 0 || row >= L.length) break;
        col = dir > 0 ? -1 : L[row].length;
        continue;
      }
      const ch = L[row][col];
      if (ch === stepOut) depth++;
      else if (ch === stepIn) {
        if (depth > 0) depth--;
        else {
          found = { row, col };
          if (--left === 0) break;
        }
      }
    }
    if (!found || left > 0) return null;
    return { row: found.row, col: found.col, type: 'excl', jump: true };
  };
}
M['[('] = unmatched('(', ')', -1);
M['[{'] = unmatched('{', '}', -1);
M['])'] = unmatched('(', ')', 1);
M[']}'] = unmatched('{', '}', 1);

// ---- 문장 ----
export function sentenceStarts(L) {
  const starts = [];
  let needStart = true;
  let prevEmpty = false;
  for (let r = 0; r < L.length; r++) {
    const line = L[r];
    if (line === '') {
      if (!prevEmpty) starts.push({ row: r, col: 0 });
      prevEmpty = true;
      needStart = true;
      continue;
    }
    prevEmpty = false;
    for (let c = 0; c < line.length; c++) {
      if (needStart) {
        if (!isWhite(line[c])) {
          starts.push({ row: r, col: c });
          needStart = false;
        } else continue;
      }
      const ch = line[c];
      if (ch === '.' || ch === '!' || ch === '?') {
        let j = c + 1;
        while (j < line.length && ')]"\''.includes(line[j])) j++;
        if (j >= line.length || isWhite(line[j])) {
          needStart = true;
          c = j - 1;
        }
      }
    }
  }
  return starts;
}
const cmp = (a, b) => a.row - b.row || a.col - b.col;
M[')'] = (ed, n) => {
  const L = ed.b.lines;
  const st = sentenceStarts(L);
  const p = { row: ed.row, col: ed.col };
  for (let k = 0; k < n; k++) {
    const nx = st.find((s) => cmp(s, p) > 0);
    if (!nx) {
      const lr = L.length - 1;
      const e = { row: lr, col: Math.max(L[lr].length - 1, 0) };
      if (cmp(e, p) <= 0) return k === 0 ? null : { row: p.row, col: p.col, type: 'excl', jump: true, reg1: true };
      p.row = e.row;
      p.col = e.col;
      return { row: p.row, col: p.col, type: 'incl', jump: true, reg1: true };
    }
    p.row = nx.row;
    p.col = nx.col;
  }
  return { row: p.row, col: p.col, type: 'excl', jump: true, reg1: true };
};
M['('] = (ed, n) => {
  const st = sentenceStarts(ed.b.lines);
  const p = { row: ed.row, col: ed.col };
  for (let k = 0; k < n; k++) {
    let pv = null;
    for (const s of st) if (cmp(s, p) < 0) pv = s;
    if (!pv) {
      if (cmp({ row: 0, col: 0 }, p) === 0) return k === 0 ? null : { row: 0, col: 0, type: 'excl', jump: true, reg1: true };
      pv = { row: 0, col: 0 };
    }
    p.row = pv.row;
    p.col = pv.col;
  }
  return { row: p.row, col: p.col, type: 'excl', jump: true, reg1: true };
};

// ---- 마크 ----
export function getMarkPos(ed, name) {
  const b = ed.b;
  if (/[a-z]/.test(name)) return b.marks[name] || null;
  if (/[A-Z]/.test(name)) return ed.fmarks[name] && ed.fmarks[name].buf === b.id ? ed.fmarks[name] : null;
  if (name === "'" || name === '`') return b.marks["'"] || { row: 0, col: 0 };
  if ('[]<>.^"'.includes(name)) return b.marks[name] || null;
  return undefined;
}
function markMotion(exact) {
  return (ed, n, hn, c) => {
    const name = c.key[1];
    if (name === undefined) return null;
    const p = getMarkPos(ed, name);
    if (p === undefined) return ed.fail('E78: Unknown mark');
    if (p === null) return ed.fail('E20: Mark not set');
    if (p.row > ed.b.lines.length - 1) return ed.fail('E19: Mark has invalid line number');
    const row = p.row;
    if (exact) return { row, col: Math.min(p.col, Math.max(ed.b.lines[row].length, 0)), type: 'excl', jump: true };
    return { row, col: firstNonBlank(ed.b.lines[row]), type: 'line', jump: true };
  };
}
M["'"] = markMotion(false);
M['`'] = markMotion(true);
M["g'"] = M["'"];
M['g`'] = M['`'];

// ---- 검색 ----
export function searchMotion(ed, comp, dir, n, off) {
  let from = { row: ed.row, col: ed.col };
  let m = null;
  let wrapped = false;
  const startPos = { row: ed.row, col: ed.col };
  for (let k = 0; k < n; k++) {
    let f = from;
    // 줄 오프셋(+n/-n)이 붙은 이전 검색은 같은 일치를 되찾지 않도록 한 줄 건너뜀
    m = findMatch(ed, comp, f, dir, {});
    if (!m) return { fail: true };
    if (m.wrapped) wrapped = true;
    from = { row: m.row, col: m.col };
  }
  let row = m.row;
  let col = m.col;
  let type = 'excl';
  if (off) {
    const o = /^([esb]?)([+-]?)(\d*)$/.exec(off);
    if (o) {
      const num = o[3] === '' ? (o[2] ? 1 : 0) : parseInt(o[3], 10);
      const d = o[2] === '-' ? -num : num;
      if (o[1] === '') {
        if (off !== '') {
          row = Math.max(0, Math.min(ed.b.lines.length - 1, m.row + d));
          col = firstNonBlank(ed.b.lines[row]);
          type = 'line';
        }
      } else if (o[1] === 'e') {
        row = m.endRow;
        col = Math.max(m.endCol - 1, 0) + d;
        type = 'incl';
      } else {
        col = m.col + d;
      }
    }
  }
  col = Math.max(0, col);
  return { row, col, type, wrapped, jump: true, reg1: true, startPos };
}

export function gnRange(ed, back) {
  const pat = ed.lastSearch && ed.lastSearch.pat;
  if (!pat) return null;
  const comp = compile(ed, pat);
  if (comp.error) return null;
  const f = findMatch(ed, comp, { row: ed.row, col: ed.col }, back ? -1 : 1, { accept: true });
  if (!f) return null;
  return { start: { row: f.row, col: f.col }, end: { row: f.endRow, col: f.endCol }, incl: false };
}
