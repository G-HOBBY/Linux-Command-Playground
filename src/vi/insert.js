// 입력(Insert)·바꾸기(Replace) 모드
import { cls, firstNonBlank, vcolOf, colAtVcol, isWordChar, cw, indentWidth, makeIndent } from './util.js';
import { effectiveSw } from './options.js';

const WS = /^[ \t]*/;

export function startInsert(ed, o) {
  const replace = !!o.replace;
  if (!o.keepMode) ed.mode = replace ? 'replace' : 'insert';
  else ed.mode = replace ? 'replace' : 'insert';
  ed.vis = null;
  ed.restoreInsert = false;
  ed.clearMsg();
  ed.ins = {
    kind: o.kind || 'i',
    count: o.count || 1,
    keys: ed.dotRec ? (ed.dotRec.ins = []) : [],
    text: '',
    startRow: ed.row,
    startCol: ed.col,
    aiLine: !!o.aiLine,
    replaced: [],
    block: o.block || null,
    wait: null,
    comp: null,
    rep: false,
    lineKind: o.lineKind || null,
  };
  if (ed.inDot && ed.dotRec) ed.dotRec = null;
}

function bsHas(ed, what) {
  return ed.o.backspace.split(',').includes(what);
}

function editLine(ed, row, text) {
  ed.b.setLine(row, text);
}

function insertStr(ed, s) {
  const line = ed.b.lines[ed.row];
  editLine(ed, ed.row, line.slice(0, ed.col) + s + line.slice(ed.col));
  ed.col += s.length;
}

function autoIndentOf(ed, line) {
  if (!ed.o.autoindent || ed.o.paste) return '';
  return WS.exec(line)[0];
}

export function newline(ed, fromReplay) {
  const b = ed.b;
  const line = b.lines[ed.row];
  let head = line.slice(0, ed.col);
  let tail = line.slice(ed.col);
  let indent = autoIndentOf(ed, line);
  if (ed.ins && ed.ins.aiLine && /^[ \t]*$/.test(head)) head = '';
  if (indent && (ed.o.smartindent || ed.o.cindent) && !ed.o.paste && /\{\s*$/.test(head)) {
    indent = makeIndent(indentWidth(indent, ed.o.tabstop) + effectiveSw(ed.o), ed.o.tabstop, ed.o.expandtab);
  } else if (!indent && (ed.o.smartindent || ed.o.cindent) && ed.o.autoindent && /\{\s*$/.test(head)) {
    indent = makeIndent(effectiveSw(ed.o), ed.o.tabstop, ed.o.expandtab);
  }
  if (ed.o.autoindent && !ed.o.paste) tail = tail.replace(/^[ \t]+/, '');
  b.setLine(ed.row, head);
  b.insertLines(ed.row + 1, [indent + tail]);
  ed.row++;
  ed.col = indent.length;
  if (ed.ins) ed.ins.aiLine = indent.length > 0;
  if (ed.ins && !ed.ins.rep) ed.ins.text += '\n';
}

function wrapIfNeeded(ed) {
  const tw = ed.o.paste ? 0 : ed.o.textwidth > 0 ? ed.o.textwidth : ed.o.wrapmargin > 0 ? ed.size.cols - ed.o.wrapmargin : 0;
  if (!tw) return;
  const line = ed.b.lines[ed.row];
  if (vcolOf(line, ed.col, ed.o.tabstop) <= tw) return;
  // tw 안에 들어오는 마지막 공백 위치에서 나눈다
  let brk = -1;
  for (let i = 0; i < ed.col; i++) {
    if ((line[i] === ' ' || line[i] === '\t') && vcolOf(line, i, ed.o.tabstop) <= tw && line.slice(0, i).trim() !== '') brk = i;
  }
  if (brk < 0) return;
  let end = brk;
  while (end > 0 && (line[end - 1] === ' ' || line[end - 1] === '\t')) end--;
  let st = brk;
  while (st < line.length && (line[st] === ' ' || line[st] === '\t')) st++;
  const indent = autoIndentOf(ed, line);
  ed.b.setLine(ed.row, line.slice(0, end));
  ed.b.insertLines(ed.row + 1, [indent + line.slice(st)]);
  ed.col = indent.length + (ed.col - st);
  ed.row++;
}

export function typeChar(ed, ch) {
  const b = ed.b;
  const line = b.lines[ed.row];
  if (ed.mode === 'replace') {
    if (ed.col < line.length) {
      if (ed.ins && !ed.ins.rep) ed.ins.replaced.push(line[ed.col]);
      b.setLine(ed.row, line.slice(0, ed.col) + ch + line.slice(ed.col + 1));
    } else {
      if (ed.ins && !ed.ins.rep) ed.ins.replaced.push(null);
      b.setLine(ed.row, line + ch);
    }
    ed.col++;
  } else {
    // smartindent: 줄 첫 글자로 } 를 치면 한 단계 내어쓰기
    if (ch === '}' && (ed.o.smartindent || ed.o.cindent) && !ed.o.paste && /^[ \t]*$/.test(line.slice(0, ed.col)) && ed.col > 0) {
      const w = Math.max(0, indentWidth(line.slice(0, ed.col), ed.o.tabstop) - effectiveSw(ed.o));
      const ind = makeIndent(w, ed.o.tabstop, ed.o.expandtab);
      b.setLine(ed.row, ind + line.slice(ed.col));
      ed.col = ind.length;
    }
    insertStr(ed, ch);
    if (ch !== ' ' && ch !== '\t') wrapIfNeeded(ed);
  }
  if (ed.ins) {
    ed.ins.aiLine = false;
    if (!ed.ins.rep) ed.ins.text += ch;
  }
}

function insertText(ed, text) {
  for (const ch of text) {
    if (ch === '\n') newline(ed);
    else typeChar(ed, ch);
  }
}

function canBackOver(ed) {
  const i = ed.ins;
  const beyond = ed.row > i.startRow || (ed.row === i.startRow && ed.col > i.startCol);
  return beyond || bsHas(ed, 'start') || (i.aiLine && bsHas(ed, 'indent'));
}

function backspace(ed) {
  const b = ed.b;
  const line = b.lines[ed.row];
  const i = ed.ins;
  if (ed.mode === 'replace') {
    if (!i.replaced.length) {
      if (ed.col > 0) ed.col--;
      return;
    }
    const orig = i.replaced.pop();
    ed.col--;
    if (orig === null) b.setLine(ed.row, line.slice(0, ed.col) + line.slice(ed.col + 1));
    else b.setLine(ed.row, line.slice(0, ed.col) + orig + line.slice(ed.col + 1));
    i.text = i.text.slice(0, -1);
    return;
  }
  if (ed.col === 0) {
    if (ed.row === 0) return ed.beep();
    if (!bsHas(ed, 'eol') || !canBackOver(ed)) return ed.beep();
    const prev = b.lines[ed.row - 1];
    b.setLine(ed.row - 1, prev + line);
    b.deleteLines(ed.row, 1);
    ed.row--;
    ed.col = prev.length;
    i.text = i.text.slice(0, -1);
    return;
  }
  if (!canBackOver(ed)) return ed.beep();
  let n = 1;
  const sts = ed.o.softtabstop;
  if (sts > 0 && line[ed.col - 1] === ' ') {
    const vc = vcolOf(line, ed.col, ed.o.tabstop);
    const target = Math.floor((vc - 1) / sts) * sts;
    let k = ed.col;
    let v = vc;
    while (k > 0 && line[k - 1] === ' ' && v > target) {
      k--;
      v--;
    }
    n = ed.col - k;
  }
  b.setLine(ed.row, line.slice(0, ed.col - n) + line.slice(ed.col));
  ed.col -= n;
  i.aiLine = false;
  i.text = i.text.slice(0, -n);
}

function deleteWordBack(ed) {
  const b = ed.b;
  const i = ed.ins;
  const line = b.lines[ed.row];
  if (ed.col === 0) return backspace(ed);
  if (!canBackOver(ed)) return ed.beep();
  let c = ed.col;
  while (c > 0 && (line[c - 1] === ' ' || line[c - 1] === '\t')) c--;
  if (c > 0) {
    const k = cls(line[c - 1], false);
    while (c > 0 && cls(line[c - 1], false) === k) c--;
  }
  if (ed.row === i.startRow && ed.col > i.startCol && c < i.startCol) c = i.startCol;
  b.setLine(ed.row, line.slice(0, c) + line.slice(ed.col));
  i.text = i.text.slice(0, Math.max(0, i.text.length - (ed.col - c)));
  ed.col = c;
}

function deleteLineBack(ed) {
  const b = ed.b;
  const i = ed.ins;
  const line = b.lines[ed.row];
  if (ed.col === 0) return backspace(ed);
  if (!canBackOver(ed)) return ed.beep();
  let c = 0;
  if (ed.row === i.startRow && ed.col > i.startCol) c = i.startCol;
  else {
    const fnb = firstNonBlank(line);
    c = ed.col > fnb ? fnb : 0;
  }
  b.setLine(ed.row, line.slice(0, c) + line.slice(ed.col));
  i.text = i.text.slice(0, Math.max(0, i.text.length - (ed.col - c)));
  ed.col = c;
}

function shiftIndent(ed, dir) {
  const b = ed.b;
  const line = b.lines[ed.row];
  const ws = WS.exec(line)[0];
  const sw = effectiveSw(ed.o);
  const w = indentWidth(ws, ed.o.tabstop);
  const nw = dir > 0 ? (Math.floor(w / sw) + 1) * sw : Math.max(0, Math.ceil(w / sw) * sw - sw);
  const ni = makeIndent(nw, ed.o.tabstop, ed.o.expandtab);
  b.setLine(ed.row, ni + line.slice(ws.length));
  ed.col = Math.max(0, ed.col + ni.length - ws.length);
}

function insertTab(ed) {
  const line = ed.b.lines[ed.row];
  const ts = ed.o.tabstop;
  const sts = ed.o.softtabstop;
  const vc = vcolOf(line, ed.col, ts);
  if (ed.o.expandtab) {
    const w = sts > 0 ? sts : ts;
    insertStr(ed, ' '.repeat(w - (vc % w)));
    return;
  }
  if (sts > 0 && sts !== ts) {
    const target = vc + (sts - (vc % sts));
    let st = ed.col;
    while (st > 0 && (line[st - 1] === ' ' || line[st - 1] === '\t')) st--;
    const v0 = vcolOf(line, st, ts);
    let run = '';
    let v = v0;
    while (Math.floor(v / ts) * ts + ts <= target) {
      run += '\t';
      v = Math.floor(v / ts) * ts + ts;
    }
    run += ' '.repeat(target - v);
    ed.b.setLine(ed.row, line.slice(0, st) + run + line.slice(ed.col));
    ed.col = st + run.length;
    return;
  }
  insertStr(ed, '\t');
}

function wordsBuf(ed) {
  const out = [];
  ed.b.lines.forEach((l, r) => {
    const re = /[0-9A-Za-z_À-￿]+/g;
    let m;
    while ((m = re.exec(l))) out.push({ w: m[0], row: r, col: m.index });
  });
  return out;
}

function complete(ed, dir) {
  const i = ed.ins;
  const line = ed.b.lines[ed.row];
  if (!i.comp) {
    let s = ed.col;
    while (s > 0 && isWordChar(line[s - 1])) s--;
    const prefix = line.slice(s, ed.col);
    const all = wordsBuf(ed).filter((x) => x.w.startsWith(prefix) && x.w !== prefix && !(x.row === ed.row && x.col === s));
    // 커서 뒤쪽부터(n) 또는 앞쪽부터(p) 가까운 순
    const here = ed.row * 100000 + ed.col;
    const key = (x) => x.row * 100000 + x.col;
    const after = all.filter((x) => key(x) > here);
    const before = all.filter((x) => key(x) < here);
    const ordered = dir > 0 ? after.concat(before) : before.reverse().concat(after.reverse());
    const seen = new Set();
    const list = [];
    for (const x of ordered) if (!seen.has(x.w)) {
      seen.add(x.w);
      list.push(x.w);
    }
    if (!list.length) {
      ed.setErr('-- Keyword completion (^N^P) Pattern not found');
      return;
    }
    i.comp = { prefix, list, idx: -1, start: s };
  }
  const c = i.comp;
  c.idx += dir > 0 ? 1 : -1;
  const total = c.list.length;
  let word;
  if (c.idx >= total || c.idx < -1) {
    c.idx = -1;
    word = c.prefix;
  } else if (c.idx === -1) word = c.prefix;
  else word = c.list[c.idx];
  const cur = ed.b.lines[ed.row];
  ed.b.setLine(ed.row, cur.slice(0, c.start) + word + cur.slice(ed.col));
  ed.col = c.start + word.length;
  ed.setMsg(c.idx >= 0 ? `-- Keyword completion (^N^P) match ${c.idx + 1} of ${total}` : '-- Keyword completion (^N^P)');
}

function literal(ed, k) {
  const i = ed.ins;
  if (i.vbuf != null) {
    const v = i.vbuf;
    const kind = v[0];
    const ch = k.length === 1 ? k : '';
    const lim = { d: 3, o: 3, x: 2, u: 4, U: 8 }[kind];
    const okc = kind === 'd' ? /[0-9]/ : kind === 'o' ? /[0-7]/ : /[0-9a-fA-F]/;
    if (ch && okc.test(ch) && v.length - 1 < lim) {
      i.vbuf = v + ch;
      if (i.vbuf.length - 1 >= lim) return flushLiteral(ed);
      return;
    }
    flushLiteral(ed);
    return insertKey(ed, k);
  }
  if (k === 'Enter') return typeChar(ed, '\r');
  if (k === 'Tab') return typeChar(ed, '\t');
  if (k === 'Escape') return typeChar(ed, '\x1b');
  if (k === 'Backspace') return typeChar(ed, '\x7f');
  if (/^Ctrl-(.)$/.test(k)) {
    const c = k[5];
    if (/[a-z]/.test(c)) return typeChar(ed, String.fromCharCode(c.charCodeAt(0) - 96));
  }
  if (k.length === 1) {
    if (/[0-9]/.test(k)) {
      i.vbuf = 'd' + k;
      i.wait = 'v2';
      return;
    }
    if (k === 'u' || k === 'x' || k === 'o' || k === 'U') {
      i.vbuf = k;
      i.wait = 'v2';
      return;
    }
    return typeChar(ed, k);
  }
}

function flushLiteral(ed) {
  const i = ed.ins;
  const v = i.vbuf;
  i.vbuf = null;
  i.wait = null;
  const kind = v[0];
  const digits = kind === 'd' ? v.slice(1) : v.slice(1);
  if (!digits) return;
  const code = kind === 'd' ? parseInt(digits, 10) : kind === 'o' ? parseInt(digits, 8) : parseInt(digits, 16);
  if (code >= 0 && code < 0x110000) typeChar(ed, String.fromCodePoint(code));
}

export function finishInsert(ed, o = {}) {
  const i = ed.ins;
  const b = ed.b;
  if (!i) {
    ed.mode = 'normal';
    return;
  }
  if (i.vbuf != null) flushLiteral(ed);
  // 반복 입력
  if (i.count > 1 && !o.abort) {
    const keys = i.keys.slice();
    const text = i.text;
    i.rep = true;
    for (let r = 1; r < i.count; r++) {
      if (i.kind === 'o' || i.kind === 'O') {
        const line = b.lines[ed.row];
        const ind = autoIndentOf(ed, line);
        b.insertLines(ed.row + 1, [ind]);
        ed.row++;
        ed.col = ind.length;
      }
      for (const k of keys) insertKey(ed, k);
    }
    i.rep = false;
    i.text = text.repeat(i.count);
  }
  // 자동 들여쓰기만 있는 줄은 비운다
  if (i.aiLine && /^[ \t]+$/.test(b.lines[ed.row])) {
    b.setLine(ed.row, '');
    ed.col = 0;
  }
  ed.lastInsert = i.text;
  b.marks['^'] = { row: ed.row, col: ed.col };
  b.marks[']'] = { row: ed.row, col: Math.max(ed.col - 1, 0) };
  b.marks['['] = { row: i.startRow, col: i.startCol };
  // 블록 삽입을 다른 줄에 복사
  if (i.block && !o.abort) {
    const blk = i.block;
    const first = b.lines[blk.r1 - 1];
    const startCol = blk.append ? blk.origCol : blk.origCol;
    if (ed.row === blk.r1 - 1 && first !== undefined) {
      const ins = first.slice(blk.startCol, blk.startCol + (first.length - blk.lenBefore));
      if (ins) {
        const ts = ed.o.tabstop;
        for (let r = blk.r1; r <= blk.r2; r++) {
          let l = b.lines[r];
          if (blk.eol) {
            b.setLine(r, l + ins);
            continue;
          }
          const lw = vcolOf(l, l.length, ts);
          if (lw < blk.v) {
            if (!blk.append && !blk.pad) continue;
            l += ' '.repeat(blk.v - lw);
          }
          const k = colAtVcol(l, blk.v, ts);
          b.setLine(r, l.slice(0, k) + ins + l.slice(k));
        }
      }
    }
  }
  ed.mode = 'normal';
  ed.restoreInsert = false;
  ed.ins = null;
  ed.clearMsg();
  if (ed.col > 0 && !o.noMove) ed.col--;
  ed.clamp();
  ed.updateWant();
  if (ed.dotRec) {
    if (!ed.inDot) ed.last = ed.dotRec;
    ed.dotRec = null;
  }
}

export function insertKey(ed, k) {
  const i = ed.ins;
  if (!i) {
    ed.mode = 'normal';
    return;
  }
  const record = !i.rep && !i.noRecord;
  if (i.wait) {
    const w = i.wait;
    if (k === 'Escape' && w !== 'v2' && w !== 'v') {
      i.wait = null;
      return;
    }
    if (record) i.keys.push(k);
    if (w === 'r') {
      i.wait = null;
      let name = k;
      if (k === 'Ctrl-r' || k === 'Ctrl-o' || k === 'Ctrl-p') {
        i.wait = 'r';
        return;
      }
      const c = ed.regs.get(name);
      if (!c) return ed.beep();
      let t = c.lines.join('\n');
      if (c.type === 'line') t += '\n';
      const save = i.rep;
      i.rep = true;
      insertText(ed, t);
      i.rep = save;
      if (!save) i.text += t;
      return;
    }
    if (w === 'v') {
      i.wait = null;
      return literal(ed, k);
    }
    if (w === 'v2') {
      i.wait = i.vbuf != null ? 'v2' : null;
      const before = i.vbuf;
      literal(ed, k);
      if (i.vbuf == null) i.wait = null;
      return;
    }
    i.wait = null;
  }
  if (i.comp && k !== 'Ctrl-n' && k !== 'Ctrl-p') i.comp = null;
  switch (k) {
    case 'Escape':
    case 'Ctrl-c':
      return finishInsert(ed, { abort: k === 'Ctrl-c' });
    case 'Enter':
    case 'Ctrl-j':
      if (record) i.keys.push(k);
      return newline(ed);
    case 'Backspace':
    case 'Ctrl-h':
      if (record) i.keys.push(k);
      return backspace(ed);
    case 'Delete': {
      if (record) i.keys.push(k);
      const line = ed.b.lines[ed.row];
      if (ed.col < line.length) ed.b.setLine(ed.row, line.slice(0, ed.col) + line.slice(ed.col + 1));
      else if (ed.row < ed.b.lines.length - 1) {
        ed.b.setLine(ed.row, line + ed.b.lines[ed.row + 1]);
        ed.b.deleteLines(ed.row + 1, 1);
      } else ed.beep();
      return;
    }
    case 'Tab':
      if (record) i.keys.push(k);
      insertTab(ed);
      if (record) i.text += '\t';
      return;
    case 'Ctrl-w':
      if (record) i.keys.push(k);
      return deleteWordBack(ed);
    case 'Ctrl-u':
      if (record) i.keys.push(k);
      return deleteLineBack(ed);
    case 'Ctrl-t':
      if (record) i.keys.push(k);
      return shiftIndent(ed, 1);
    case 'Ctrl-d':
      if (record) i.keys.push(k);
      return shiftIndent(ed, -1);
    case 'Ctrl-r':
      if (record) i.keys.push(k);
      i.wait = 'r';
      return;
    case 'Ctrl-v':
    case 'Ctrl-q':
      if (record) i.keys.push(k);
      i.wait = 'v';
      return;
    case 'Ctrl-n':
      return complete(ed, 1);
    case 'Ctrl-p':
      return complete(ed, -1);
    case 'Ctrl-o':
      if (ed.col >= ed.b.lines[ed.row].length && ed.col > 0 && false) ed.col--;
      ed.restoreInsert = true;
      ed.ctrlOSkip = true;
      ed.mode = 'normal';
      ed.pend = [];
      return;
    case 'Ctrl-a':
      if (record) i.keys.push(k);
      if (ed.lastInsert) insertText(ed, ed.lastInsert);
      return;
    case 'Ctrl-@':
      if (ed.lastInsert) insertText(ed, ed.lastInsert);
      return finishInsert(ed);
    case 'Ctrl-e':
    case 'Ctrl-y': {
      if (record) i.keys.push(k);
      const r = ed.row + (k === 'Ctrl-e' ? 1 : -1);
      const src = ed.b.lines[r];
      if (src === undefined) return ed.beep();
      const vc = vcolOf(ed.b.lines[ed.row], ed.col, ed.o.tabstop);
      const c = colAtVcol(src, vc, ed.o.tabstop);
      if (c >= src.length) return ed.beep();
      return typeChar(ed, src[c]);
    }
    case 'Insert':
      ed.mode = ed.mode === 'insert' ? 'replace' : 'insert';
      return;
    case 'ArrowLeft':
    case 'ArrowRight':
    case 'ArrowUp':
    case 'ArrowDown':
    case 'Home':
    case 'End':
    case 'PageUp':
    case 'PageDown': {
      const len = ed.b.lines[ed.row].length;
      if (k === 'ArrowLeft') ed.col = Math.max(0, ed.col - 1);
      else if (k === 'ArrowRight') ed.col = Math.min(len, ed.col + 1);
      else if (k === 'Home') ed.col = 0;
      else if (k === 'End') ed.col = len;
      else {
        const d = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : k === 'PageUp' ? -(ed.view.h - 2) : ed.view.h - 2;
        const vc = vcolOf(ed.b.lines[ed.row], ed.col, ed.o.tabstop);
        const row = Math.max(0, Math.min(ed.b.lines.length - 1, ed.row + d));
        ed.row = row;
        ed.col = Math.min(colAtVcol(ed.b.lines[row], vc, ed.o.tabstop), ed.b.lines[row].length);
      }
      // 커서를 움직이면 새 입력으로 취급한다(반복·점 반복은 이후 입력만)
      i.keys.length = 0;
      i.text = '';
      i.count = 1;
      i.startRow = ed.row;
      i.startCol = ed.col;
      i.aiLine = false;
      i.replaced = [];
      i.block = null;
      return;
    }
    default:
      if (k.length === 1 || [...k].length === 1) {
        if (record) i.keys.push(k);
        return typeChar(ed, k);
      }
      return undefined;
  }
}
