// 화면 그리기: 스크롤 계산(fixView)과 한 화면 문자열 만들기(renderFrame)
import { cw, vcolOf, vcolEnd, byteLen, cmpPos, keyToChar } from './util.js';
import { compile, lineMatches } from './regex.js';
import { splitPattern } from './cmdline.js';
import { HIT_ENTER } from './messages.js';

const RESET = '\x1b[0m';
const REV = '\x1b[7m';
const SEL = '\x1b[47;30m';
const HLS = '\x1b[43;30m';
const BLUE = '\x1b[34m';
const NUMC = '\x1b[33m';
const ERRC = '\x1b[97;41m';
const WARNC = '\x1b[31m';

function numWidth(ed) {
  if (!ed.o.number && !ed.o.relativenumber) return 0;
  const digits = String(ed.b.lines.length).length;
  return Math.max(ed.o.numberwidth, digits + 1);
}

// 한 줄을 칸(cell)들로 펼친다. cell: {t, w, col, v}
function cellsOf(ed, line) {
  const ts = ed.o.tabstop;
  const list = ed.o.list;
  const cells = [];
  let v = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\t' && !list) {
      const w = ts - (v % ts);
      for (let k = 0; k < w; k++) cells.push({ t: ' ', w: 1, col: i, v: v + k, tab: k === w - 1 ? 'last' : 'mid' });
      v += w;
      continue;
    }
    const c = ch.charCodeAt(0);
    if (ch === '\t' || c < 32 || c === 127) {
      const t = ch === '\t' ? '^I' : '^' + String.fromCharCode(c === 127 ? 63 : c + 64);
      cells.push({ t, w: 2, col: i, v });
      v += 2;
      continue;
    }
    const w = cw(ch, v, ts, false);
    if (w === 0) {
      if (cells.length) cells[cells.length - 1].t += ch;
      else cells.push({ t: ch, w: 1, col: i, v });
      continue;
    }
    cells.push({ t: ch, w, col: i, v });
    v += w;
  }
  if (list && /eol:/.test(ed.o.listchars)) cells.push({ t: '$', w: 1, col: -1, v });
  return cells;
}

function wrapCells(ed, cells, avail) {
  if (!ed.o.wrap) return [cells];
  const rows = [[]];
  let used = 0;
  for (const c of cells) {
    if (used + c.w > avail && used > 0) {
      if (c.w === 2 && used === avail - 1) rows[rows.length - 1].push({ t: '>', w: 1, col: -1, v: -1, fill: true });
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(c);
    used += c.w;
  }
  return rows;
}

function lineRowCount(ed, row, avail) {
  if (!ed.o.wrap) return 1;
  return wrapCells(ed, cellsOf(ed, ed.b.lines[row]), avail).length;
}

export function fixView(ed) {
  const { rows, cols } = ed.size;
  const status = ed.o.laststatus === 2 ? 1 : 0;
  const h = Math.max(rows - 1 - status, 1);
  const v = ed.view;
  v.h = h;
  v.w = cols;
  const L = ed.b.lines;
  const n = L.length;
  const avail = Math.max(cols - numWidth(ed), 1);
  const ht = (r) => lineRowCount(ed, r, avail);
  if (ed.row > n - 1) ed.row = n - 1;
  const row = ed.row;
  const so = Math.min(ed.o.scrolloff, Math.floor((h - 1) / 2));
  if (v.top > n - 1) v.top = n - 1;
  if (v.top < 0) v.top = 0;
  const sumH = (a, b) => {
    let s = 0;
    for (let r = a; r <= b; r++) s += ht(r);
    return s;
  };
  const bottomTop = () => {
    let t = n - 1;
    let used = ht(t);
    while (t > 0 && used + ht(t - 1) <= h) {
      t--;
      used += ht(t);
    }
    return t;
  };
  const centered = () => {
    let t = row;
    let used = ht(row);
    const half = Math.floor((h - 1) / 2);
    let above = 0;
    while (t > 0 && above < half && used + ht(t - 1) <= h) {
      t--;
      above += ht(t);
      used += ht(t);
    }
    return Math.min(t, bottomTop());
  };
  const upLimit = Math.max(0, row - so);
  if (v.top > upLimit) {
    v.top = v.top - upLimit >= h ? centered() : upLimit;
  } else {
    const bottomRow = Math.min(row + so, n - 1);
    if (sumH(v.top, bottomRow) > h) {
      let t = bottomRow;
      let used = ht(t);
      while (t > 0 && used + ht(t - 1) <= h) {
        t--;
        used += ht(t);
      }
      v.top = t - v.top >= h ? centered() : t;
    }
  }
  let used = 0;
  let bot = v.top;
  for (let r = v.top; r < n; r++) {
    used += ht(r);
    if (used > h) break;
    bot = r;
  }
  v.bot = bot;
  if (!ed.o.wrap) {
    const vc = vcolOf(L[row], ed.col, ed.o.tabstop, ed.o.list);
    if (v.left === undefined) v.left = 0;
    if (vc < v.left || vc >= v.left + avail) v.left = Math.max(0, vc - Math.floor(avail / 2));
  } else v.left = 0;
}

// ---- 하이라이트 ----
function searchPattern(ed) {
  if (ed.mode === 'cmdline' && ed.cl && (ed.cl.type === '/' || ed.cl.type === '?') && ed.o.incsearch && ed.cl.text) {
    return splitPattern(ed.cl.text, ed.cl.type).pat;
  }
  if (ed.o.hlsearch && !ed.hlOff && ed.lastSearch) return ed.lastSearch.pat;
  return null;
}

function visSelector(ed) {
  const v = ed.vis;
  if (ed.mode !== 'visual' || !v) return null;
  const L = ed.b.lines;
  const a = v.anchor;
  const c = { row: ed.row, col: ed.col };
  let s = a;
  let e = c;
  if (cmpPos(e, s) < 0) [s, e] = [e, s];
  const ts = ed.o.tabstop;
  if (v.type === 'V') return (r) => r >= s.row && r <= e.row;
  if (v.type === 'b') {
    const left = Math.min(vcolOf(L[a.row], a.col, ts), vcolOf(L[c.row], c.col, ts));
    const right = Math.max(vcolEnd(L[a.row], a.col, ts), vcolEnd(L[c.row], c.col, ts));
    return (r, cell) => r >= s.row && r <= e.row && cell.v >= left && (v.dollar || cell.v <= right);
  }
  return (r, cell) => {
    if (r < s.row || r > e.row) return false;
    const col = cell.col < 0 ? L[r].length : cell.col;
    if (r === s.row && col < s.col) return false;
    if (r === e.row && col > e.col) return false;
    return true;
  };
}

function composeRow(cells, styleOf, from, avail) {
  let out = '';
  let cur = '';
  let used = 0;
  for (const c of cells) {
    if (c.v !== undefined && from > 0 && c.v >= 0 && c.v < from) continue;
    if (used + c.w > avail) break;
    const st = styleOf(c);
    if (st !== cur) {
      out += RESET + st;
      cur = st;
    }
    out += c.t;
    used += c.w;
  }
  if (cur) out += RESET;
  return out;
}

function showCmdText(ed) {
  let s = '';
  for (const k of ed.pend) {
    const ch = keyToChar(k);
    s += ch.length === 1 && ch.charCodeAt(0) < 32 ? '^' + String.fromCharCode(ch.charCodeAt(0) + 64) : k.length === 1 ? k : ch;
  }
  if (ed.mode === 'visual' && !s) {
    const v = ed.vis;
    const a = v.anchor;
    const rowsN = Math.abs(ed.row - a.row) + 1;
    if (v.type === 'V' || (v.type === 'v' && rowsN > 1)) s = String(rowsN);
    else if (v.type === 'b') {
      const L = ed.b.lines;
      const ts = ed.o.tabstop;
      const w = Math.abs(vcolOf(L[ed.row], ed.col, ts) - vcolOf(L[a.row], a.col, ts)) + 1;
      s = `${rowsN}x${w}`;
    } else s = String(Math.abs(ed.col - a.col) + 1);
  }
  return s.slice(-10);
}

function rulerText(ed) {
  const L = ed.b.lines;
  const line = L[ed.row];
  let pos;
  if (ed.b.empty) pos = '0,0-1';
  else if (line === '') pos = `${ed.row + 1},0-1`;
  else {
    const ts = ed.o.tabstop;
    const bc = byteLen(line.slice(0, ed.col)) + 1;
    const insert = ed.mode === 'insert' || ed.mode === 'replace' || ed.restoreInsert;
    const onTab = line[ed.col] === '\t' && !ed.o.list;
    const vc = (insert || !onTab ? vcolOf(line, ed.col, ts, ed.o.list) : vcolEnd(line, ed.col, ts, ed.o.list)) + 1;
    pos = bc === vc ? `${ed.row + 1},${bc}` : `${ed.row + 1},${bc}-${vc}`;
  }
  const above = ed.view.top;
  const below = L.length - 1 - ed.view.bot;
  let rel;
  if (below <= 0) rel = above === 0 ? 'All' : 'Bot';
  else if (above === 0) rel = 'Top';
  else rel = Math.floor((above * 100) / (above + below)) + '%';
  return pos.padEnd(14) + rel;
}

function modeText(ed) {
  const vi = ed.flavor.kind === 'vi';
  const rec = ed.rec ? `recording @${ed.rec.reg}` : '';
  if (vi) {
    if (ed.mode === 'replace') return 'REPLACE MODE';
    if (ed.mode === 'insert') {
      const k = ed.ins ? ed.ins.kind : 'i';
      if (k === 'a' || k === 'A') return 'APPEND MODE';
      if (k === 'o' || k === 'O') return 'OPEN MODE';
      if (k === 'c' || k === 's') return 'CHANGE MODE';
      return 'INPUT MODE';
    }
    return '';
  }
  let m = '';
  if (ed.mode === 'insert') m = ed.o.paste ? '-- INSERT (paste) --' : '-- INSERT --';
  else if (ed.mode === 'replace') m = '-- REPLACE --';
  else if (ed.mode === 'visual') m = ed.vis.type === 'V' ? '-- VISUAL LINE --' : ed.vis.type === 'b' ? '-- VISUAL BLOCK --' : '-- VISUAL --';
  else if (ed.restoreInsert) m = '-- (insert) --';
  return m + rec;
}

const INTRO = [
  'VIM - Vi IMproved',
  '',
  'version @',
  'by Bram Moolenaar et al.',
  'Vim is open source and freely distributable',
  '',
  'Help poor children in Uganda!',
  'type  :help iccf<Enter>       for information ',
  '',
  'type  :q<Enter>               to exit         ',
  'type  :help<Enter>  or  <F1>  for on-line help',
  'type  :help version9<Enter>   for version info',
];

function introLines(ed) {
  const out = INTRO.map((t) => (t === 'version @' ? `version ${ed.flavor.version || '9.0'}` : t));
  if (ed.flavor.compatible) out.push('', 'Running in Vi compatible mode', 'type  :set nocp<Enter>        for Vim defaults', 'type  :help cp-default<Enter> for info on this');
  return out;
}

function clip(s, w) {
  let out = '';
  let used = 0;
  for (const ch of s) {
    const x = cw(ch, used, 8, false);
    if (used + x > w) break;
    out += ch;
    used += x;
  }
  return out;
}

function padTo(s, w) {
  let used = 0;
  for (const ch of s) used += cw(ch, used, 8, false);
  return used < w ? s + ' '.repeat(w - used) : s;
}

function textRows(ed, rows, cols, h) {
  const L = ed.b.lines;
  const numw = numWidth(ed);
  const avail = Math.max(cols - numw, 1);
  const out = [];
  const sel = visSelector(ed);
  const pat = searchPattern(ed);
  let comp = null;
  if (pat) {
    comp = compile(ed, pat);
    if (comp.error) comp = null;
  }
  const hitCursor = !!ed.hit || ed.mode === 'cmdline';
  const normalLike = ed.mode === 'normal' || ed.mode === 'visual' || ed.mode === 'confirm';
  const curLine = ed.o.cursorline;
  const trunc = /truncate/.test(ed.o.display);
  let r = ed.view.top;
  while (out.length < h) {
    if (r >= L.length) {
      out.push(BLUE + '~' + RESET);
      continue;
    }
    const line = L[r];
    const cells = cellsOf(ed, line);
    const isCur = r === ed.row;
    if (isCur && !hitCursor) {
      const idx = cells.findIndex((c) => c.col === ed.col);
      if (idx < 0) {
        const last = cells.length && cells[cells.length - 1].col === -1 ? cells.length - 1 : cells.length;
        cells.splice(last, 0, { t: ' ', w: 1, col: ed.col, v: last ? cells[last - 1].v + cells[last - 1].w : 0, cursor: true });
      }
    }
    if (sel && ed.mode === 'visual' && ed.vis.type !== 'V' && line === '' && r >= Math.min(ed.vis.anchor.row, ed.row) && r < Math.max(ed.vis.anchor.row, ed.row)) {
      cells.push({ t: ' ', w: 1, col: 0, v: 0, eolSel: true });
    }
    const matches = comp ? lineMatches(comp, line) : [];
    const inMatch = (col) => matches.some((m) => col >= m.col && col < m.col + Math.max(m.len, 1));
    const cursorCell = (() => {
      if (!isCur || hitCursor) return null;
      const cs = cells.filter((c) => c.col === ed.col);
      if (!cs.length) return null;
      if (normalLike && cs[0].tab) return cs[cs.length - 1];
      return cs[0];
    })();
    const styleOf = (c) => {
      let st = '';
      if (sel && c.col !== undefined && !c.fill && sel(r, c)) st = SEL;
      else if (c.col >= 0 && matches.length && inMatch(c.col)) st = HLS;
      else if (curLine && isCur) st = '\x1b[4m';
      if (cursorCell === c || (cursorCell && c.col === cursorCell.col && c.t.length && cursorCell.w === 2 && c === cursorCell)) st = REV;
      return st;
    };
    const wrapped = wrapCells(ed, cells, avail);
    const left = ed.o.wrap ? 0 : ed.view.left || 0;
    let numLabel = '';
    if (numw) {
      let n = r + 1;
      let txt;
      if (ed.o.relativenumber) {
        const d = Math.abs(r - ed.row);
        txt = d === 0 && ed.o.number ? String(n).padEnd(numw - 1) : String(d).padStart(numw - 1);
      } else txt = String(n).padStart(numw - 1);
      numLabel = NUMC + txt + ' ' + RESET;
    }
    const need = wrapped.length;
    if (out.length + need > h && r !== ed.view.top && ed.o.wrap) {
      const free = h - out.length;
      if (trunc) {
        for (let i = 0; i < free; i++) {
          if (i === free - 1) out.push(BLUE + '@@@' + RESET);
          else out.push((i === 0 ? numLabel : ' '.repeat(numw)) + composeRow(wrapped[i], styleOf, 0, avail));
        }
      } else for (let i = 0; i < free; i++) out.push(BLUE + '@' + RESET);
      break;
    }
    for (let i = 0; i < wrapped.length && out.length < h; i++) {
      out.push((i === 0 ? numLabel : ' '.repeat(numw)) + composeRow(wrapped[i], styleOf, left, avail));
    }
    r++;
  }
  return out;
}

function statusLine(ed, cols) {
  const b = ed.b;
  let name = b.name || '[No Name]';
  if (b.modified) name += ' [+]';
  if (ed.o.readonly) name += ' [RO]';
  const ruler = rulerText(ed);
  const left = padTo(clip(name, cols - 19), cols - 18);
  return REV + (left + ruler.padEnd(18)).slice(0, cols) + RESET;
}

function bottomLine(ed, cols) {
  const vi = ed.flavor.kind === 'vi';
  if (ed.mode === 'cmdline' && ed.cl) {
    const cl = ed.cl;
    const pre = cl.prefix || cl.type;
    const before = pre + cl.text.slice(0, cl.pos);
    const at = cl.text[cl.pos];
    const rest = cl.text.slice(cl.pos + 1);
    return clip(before, cols - 1) + REV + (at === undefined ? ' ' : at) + RESET + clip(rest, Math.max(cols - 1 - before.length, 0));
  }
  let left = '';
  let style = '';
  if (ed.mode === 'confirm' && ed.conf && ed.conf.prompt && !ed.msg) left = ed.conf.prompt;
  else if (ed.msg) {
    left = ed.msg.text.split('\n').pop();
    style = ed.msg.kind === 'error' ? ERRC : ed.msg.kind === 'warn' ? WARNC : '';
  } else if (ed.o.showmode && !vi) left = modeText(ed);
  else if (ed.rec) left = `recording @${ed.rec.reg}`;
  const cells = Array.from({ length: cols }, () => ' ');
  const put = (col, s, st) => {
    let c = col;
    for (const ch of s) {
      const w = cw(ch, 0, 8, false);
      if (c + w > cols) break;
      cells[c] = st ? st + ch + RESET : ch;
      if (w === 2) cells[c + 1] = '';
      c += w;
    }
  };
  let leftW = 0;
  for (const ch of left) leftW += cw(ch, leftW, 8, false);
  const rulerOn = ed.o.ruler && ed.o.laststatus !== 2;
  const rulerCol = cols - 18;
  put(0, clip(left, cols - 1), style);
  if (ed.o.showcmd && ed.mode !== 'insert' && ed.mode !== 'replace') {
    const sc = showCmdText(ed);
    if (sc && cols - 28 > 0) put(cols - 28, sc);
  }
  if (rulerOn && leftW < rulerCol) put(rulerCol, rulerText(ed));
  if (vi && ed.o.showmode && !ed.msg) {
    const m = modeText(ed);
    if (m) put(Math.max(cols - m.length - 1, 0), m);
  }
  return cells.join('');
}

function wrapText(s, cols) {
  const out = [];
  let cur = '';
  let used = 0;
  for (const ch of s) {
    const w = cw(ch, used, 8, false);
    if (used + w > cols) {
      out.push(cur);
      cur = '';
      used = 0;
    }
    cur += ch;
    used += w;
  }
  out.push(cur);
  return out;
}

export function renderFrame(ed) {
  const { rows, cols } = ed.size;
  const status = ed.o.laststatus === 2 ? 1 : 0;
  const h = Math.max(rows - 1 - status, 1);
  const body = textRows(ed, rows, cols, h);
  if (ed.intro && ed.b.lines.length === 1 && ed.b.lines[0] === '' && cols >= 50 && rows >= 14 && !ed.b.name) {
    const lines = introLines(ed);
    const start = Math.max(Math.floor((rows - 12) / 2) - 1, 1);
    for (let i = 0; i < lines.length && start + i < h; i++) {
      const t = lines[i];
      if (!t) continue;
      const pad = Math.max(Math.floor((cols - t.length) / 2), 1);
      body[start + i] = BLUE + '~' + RESET + ' '.repeat(pad - 1) + t;
    }
  }
  const all = body.slice();
  if (status) all.push(statusLine(ed, cols));
  if (ed.hit) {
    const lines = [];
    for (const l of ed.hit.lines) for (const piece of wrapText(l, cols)) lines.push(piece);
    lines.push(HIT_ENTER);
    const joined = all.concat(lines);
    return joined.slice(Math.max(joined.length - rows, 0)).concat(joined.length < rows ? Array.from({ length: rows - joined.length }, () => '') : []);
  }
  all.push(bottomLine(ed, cols));
  return all.slice(0, rows);
}
