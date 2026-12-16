// Visual 모드(v, V, Ctrl-v): 선택 범위 계산과 연산자 적용
import { M } from './motions.js';
import { textObject } from './objects.js';
import {
  opDelete, opYank, opChange, opShift, opCase, opFormat, opIndent, doPut, joinLines, incNumber, textOf, deleteRg, blockCols,
} from './operators.js';
import { startInsert } from './insert.js';
import { openCmdline, searchNext, searchWord } from './cmdline.js';
import { moveTo, motionKey } from './normal.js';
import { vcolOf, vcolEnd, colAtVcol, cmpPos } from './util.js';

export function enterVisual(ed, type) {
  ed.mode = 'visual';
  ed.vis = { type, anchor: { row: ed.row, col: ed.col }, dollar: false };
  ed.clearMsg();
}

export function exitVisual(ed) {
  const v = ed.vis;
  if (!v) {
    ed.mode = 'normal';
    return;
  }
  const a = v.anchor;
  const c = { row: ed.row, col: ed.col };
  let s = a;
  let e = c;
  if (cmpPos(e, s) < 0) [s, e] = [e, s];
  ed.b.marks['<'] = { row: s.row, col: v.type === 'V' ? 0 : s.col };
  ed.b.marks['>'] = { row: e.row, col: v.type === 'V' ? Math.max(ed.b.lines[e.row].length - 1, 0) : e.col };
  ed.lastVis = { type: v.type, anchor: { ...a }, cursor: c, dollar: v.dollar };
  ed.mode = 'normal';
  ed.vis = null;
  ed.clamp();
}

export function visualMove(ed, res) {
  moveTo(ed, res);
  if (ed.vis) ed.vis.dollar = ed.want === Infinity;
}

function selRange(ed) {
  const v = ed.vis;
  const L = ed.b.lines;
  const ts = ed.o.tabstop;
  const a = v.anchor;
  const c = { row: ed.row, col: ed.col };
  let s = a;
  let e = c;
  if (cmpPos(e, s) < 0) [s, e] = [e, s];
  if (v.type === 'V') return { type: 'line', s: { row: s.row, col: 0 }, e: { row: e.row, col: 0 } };
  if (v.type === 'b') {
    const la = L[a.row];
    const lc = L[c.row];
    const left = Math.min(vcolOf(la, a.col, ts), vcolOf(lc, c.col, ts));
    const right = Math.max(vcolEnd(la, a.col, ts, false), vcolEnd(lc, c.col, ts, false));
    return { type: 'block', r1: s.row, r2: e.row, v1: left, v2: right, eol: v.dollar };
  }
  const len = L[e.row].length;
  let ee = { row: e.row, col: e.col + 1 };
  if (len === 0 || (v.dollar && e.row < L.length - 1)) {
    if (e.row < L.length - 1) ee = { row: e.row + 1, col: 0 };
    else ee.col = len;
  }
  return { type: 'char', s: { ...s }, e: ee };
}

function toLine(rg) {
  if (rg.type === 'line') return rg;
  if (rg.type === 'block') return { type: 'line', s: { row: rg.r1, col: 0 }, e: { row: rg.r2, col: 0 } };
  const endRow = rg.e.col === 0 && rg.e.row > rg.s.row ? rg.e.row - 1 : rg.e.row;
  return { type: 'line', s: { row: rg.s.row, col: 0 }, e: { row: endRow, col: 0 } };
}

function segments(ed, rg) {
  const L = ed.b.lines;
  const out = [];
  if (rg.type === 'line') {
    for (let r = rg.s.row; r <= rg.e.row; r++) out.push({ row: r, a: 0, b: L[r].length });
  } else if (rg.type === 'block') {
    for (let r = rg.r1; r <= rg.r2; r++) {
      const [a, b] = blockCols(ed, r, rg);
      out.push({ row: r, a, b });
    }
  } else {
    for (let r = rg.s.row; r <= rg.e.row; r++) {
      out.push({ row: r, a: r === rg.s.row ? rg.s.col : 0, b: r === rg.e.row ? rg.e.col : L[r].length });
    }
  }
  return out;
}

function repKeys(ed, rg, type) {
  const rep = (k, n) => Array.from({ length: Math.max(n, 0) }, () => k);
  if (type === 'V') return ['V', ...rep('j', rg.e.row - rg.s.row)];
  if (type === 'b') return ['Ctrl-v', ...rep('j', rg.r2 - rg.r1), ...rep('l', rg.v2 - rg.v1)];
  if (rg.s.row === rg.e.row) return ['v', ...rep('l', rg.e.col - rg.s.col - 1)];
  return ['v', ...rep('j', rg.e.row - rg.s.row), '0', ...rep('l', rg.e.col - 1)];
}

function digitsOf(n) {
  return String(n).split('');
}

function blockInsert(ed, rg, append) {
  const b = ed.b;
  const ts = ed.o.tabstop;
  const row = rg.r1;
  let line = b.lines[row];
  const v = append ? rg.v2 + 1 : rg.v1;
  let col;
  if (append && rg.eol) col = line.length;
  else {
    const lw = vcolOf(line, line.length, ts);
    if (lw < v) {
      line += ' '.repeat(v - lw);
      b.setLine(row, line);
    }
    col = colAtVcol(line, v, ts);
  }
  ed.row = row;
  ed.col = col;
  startInsert(ed, {
    kind: 'c',
    count: 1,
    block: { r1: rg.r1 + 1, r2: rg.r2, v, append, eol: append && rg.eol, pad: false, startCol: col, lenBefore: b.lines[row].length, origCol: col },
  });
}

function visPut(ed, p, rg, keep) {
  const c = ed.regs.get(p.reg);
  if (!c) {
    ed.setErr(`E353: Nothing in register ${p.reg || '"'}`);
    return;
  }
  const b = ed.b;
  const content = { lines: c.lines.slice(), type: c.type, width: c.width };
  const text = textOf(ed, rg);
  if (!keep) ed.regs.del(null, text, rg.type === 'char' && rg.s.row === rg.e.row, false);
  deleteRg(ed, rg);
  let before = true;
  if (rg.type === 'line') {
    if (content.type !== 'line') content.type = 'line';
    if (rg.s.row >= b.lines.length || (b.lines.length === 1 && b.lines[0] === '' && rg.s.row > 0)) before = false;
    if (rg.s.row > b.lines.length - 1) {
      ed.row = b.lines.length - 1;
      before = false;
    }
  } else if (content.type === 'line') {
    const row = ed.row;
    const line = b.lines[row];
    const col = rg.type === 'block' ? ed.col : rg.s.col;
    b.setLine(row, line.slice(0, col));
    b.insertLines(row + 1, [line.slice(col)]);
    ed.row = row;
    before = false;
  } else {
    const len = b.lines[ed.row].length;
    if (len > 0 && ed.col >= len) {
      ed.col = len - 1;
      before = false;
    }
  }
  ed.regs.r['\x01'] = content;
  doPut(ed, { reg: '\x01', count: p.n, before });
  delete ed.regs.r['\x01'];
}

function numberOp(ed, rg, delta, progressive) {
  let n = 0;
  for (const sg of segments(ed, rg)) {
    const d = progressive ? delta * (n + 1) : delta;
    if (incNumber(ed, d, sg.row, sg.a)) n++;
  }
  if (!n) return ed.beep();
  ed.row = rg.type === 'block' ? rg.r1 : rg.s.row;
  ed.col = rg.type === 'block' ? blockCols(ed, rg.r1, rg)[0] : rg.type === 'line' ? 0 : rg.s.col;
  ed.clamp();
  ed.updateWant();
  return undefined;
}

function pickRange(ed, p, rg, vtype) {
  const k = p.vop;
  const lineOnly = ['X', 'D', 'Y', 'S', 'R', 'C'].includes(k);
  if (!lineOnly) return rg;
  if (vtype === 'b' && (k === 'D' || k === 'C')) return { ...rg, eol: true };
  if (vtype === 'b' && k === 'Y') return rg;
  return toLine(rg);
}

export function execVisual(ed, p) {
  if (p.obj) return visObject(ed, p);
  if (!p.vop) return visMotion(ed, p);
  const k = p.vop;
  const vtype = ed.vis.type;
  if (k === 'v' || k === 'V' || k === 'Ctrl-v') {
    const t = k === 'v' ? 'v' : k === 'V' ? 'V' : 'b';
    if (t === vtype) exitVisual(ed);
    else ed.vis.type = t;
    return undefined;
  }
  if (k === 'o' || k === 'O') {
    const v = ed.vis;
    if (k === 'O' && vtype === 'b') {
      const t = v.anchor.col;
      v.anchor.col = ed.col;
      ed.col = t;
    } else {
      const a = v.anchor;
      v.anchor = { row: ed.row, col: ed.col };
      ed.row = a.row;
      ed.col = a.col;
    }
    ed.clamp();
    ed.updateWant();
    return undefined;
  }
  if (k === 'gv') {
    const lv = ed.lastVis;
    if (!lv) return ed.beep();
    const cur = { type: vtype, anchor: { ...ed.vis.anchor }, cursor: { row: ed.row, col: ed.col } };
    ed.vis = { type: lv.type, anchor: { ...lv.anchor }, dollar: lv.dollar };
    ed.row = Math.min(lv.cursor.row, ed.b.lines.length - 1);
    ed.col = lv.cursor.col;
    ed.lastVis = { ...cur, dollar: false };
    ed.clamp();
    return undefined;
  }
  const rg0 = selRange(ed);
  if (k === ':') {
    exitVisual(ed);
    openCmdline(ed, ':', "'<,'>");
    return undefined;
  }
  const rg = pickRange(ed, p, rg0, vtype);
  const keys = repKeys(ed, rg0, vtype);
  const lead = [];
  if (p.hn) lead.push(...digitsOf(p.n));
  const rec = { reg: p.reg, count: null, key: p.key, visRep: { keys: [...keys, ...lead, ...p.key] } };
  exitVisual(ed);
  const record = () => {
    if (!ed.inDot) ed.last = rec;
  };
  const startsInsert = k === 'c' || k === 's' || k === 'C' || k === 'S' || k === 'R';
  if (startsInsert) ed.dotRec = ed.inDot ? null : rec;
  switch (k) {
    case 'd':
    case 'x':
    case 'Delete':
    case 'X':
    case 'D':
      opDelete(ed, rg, p);
      record();
      return undefined;
    case 'y':
    case 'Y':
      opYank(ed, rg, p);
      return undefined;
    case 'c':
    case 's':
    case 'C':
    case 'S':
    case 'R':
      return opChange(ed, rg, p);
    case 'J':
    case 'gJ': {
      const r1 = rg0.type === 'block' ? rg0.r1 : rg0.s.row;
      const r2 = rg0.type === 'block' ? rg0.r2 : rg0.e.row;
      const endRow = rg0.type === 'char' && rg0.e.col === 0 && r2 > r1 ? r2 - 1 : r2;
      if (!joinLines(ed, r1, Math.max(endRow - r1 + 1, 2), k === 'J')) return ed.beep();
      record();
      return undefined;
    }
    case 'u':
    case 'gu':
      opCase(ed, rg, p, 'u');
      break;
    case 'U':
    case 'gU':
      opCase(ed, rg, p, 'U');
      break;
    case '~':
    case 'g~':
      opCase(ed, rg, p, '~');
      break;
    case 'g?':
      opCase(ed, rg, p, '?');
      break;
    case '>':
    case '<':
      opShift(ed, rg, { ...p, shiftAmt: p.n }, k === '>' ? 1 : -1);
      break;
    case '=':
      opIndent(ed, rg);
      break;
    case 'gq':
      opFormat(ed, toLine(rg0), p, false);
      break;
    case 'gw': {
      const r0 = ed.row;
      const c0 = ed.col;
      opFormat(ed, toLine(rg0), p, true);
      ed.setPos(Math.min(r0, ed.b.lines.length - 1), c0);
      break;
    }
    case '!': {
      const r1 = rg0.type === 'block' ? rg0.r1 : rg0.s.row;
      const r2 = rg0.type === 'block' ? rg0.r2 : rg0.e.row;
      ed.row = r1;
      openCmdline(ed, ':', r1 === r2 ? '.!' : `.,.+${r2 - r1}!`);
      return undefined;
    }
    case 'p':
    case 'P':
      visPut(ed, p, rg0, k === 'P');
      record();
      return undefined;
    case 'I':
    case 'A':
      if (vtype === 'b') {
        blockInsert(ed, rg0, k === 'A');
        return undefined;
      }
      if (k === 'I') {
        ed.row = rg0.s.row;
        ed.col = rg0.type === 'line' ? 0 : rg0.s.col;
      } else if (rg0.type === 'line') {
        ed.row = rg0.e.row;
        ed.col = ed.b.lines[ed.row].length;
      } else {
        const endRow = rg0.e.col === 0 && rg0.e.row > rg0.s.row ? rg0.e.row - 1 : rg0.e.row;
        ed.row = endRow;
        ed.col = rg0.e.col === 0 && rg0.e.row > rg0.s.row ? ed.b.lines[endRow].length : rg0.e.col;
      }
      ed.dotRec = null;
      startInsert(ed, { kind: k === 'I' ? 'I' : 'A', count: 1 });
      return undefined;
    case 'r': {
      const ch = p.key[1];
      const c = ch === 'Tab' ? '\t' : ch;
      if ([...c].length !== 1) return ed.beep();
      for (const sg of segments(ed, rg0)) {
        const line = ed.b.lines[sg.row];
        const n = [...line.slice(sg.a, sg.b)].length;
        ed.b.setLine(sg.row, line.slice(0, sg.a) + c.repeat(n) + line.slice(sg.b));
      }
      ed.row = rg0.type === 'block' ? rg0.r1 : rg0.s.row;
      ed.col = rg0.type === 'block' ? blockCols(ed, rg0.r1, rg0)[0] : rg0.type === 'line' ? 0 : rg0.s.col;
      ed.clamp();
      ed.updateWant();
      record();
      return undefined;
    }
    case 'Ctrl-a':
      numberOp(ed, rg0, p.n, false);
      record();
      return undefined;
    case 'Ctrl-x':
      numberOp(ed, rg0, -p.n, false);
      record();
      return undefined;
    default:
      if (p.key[0] === 'g' && p.key[1] === 'Ctrl-a') {
        numberOp(ed, rg0, p.n, true);
        record();
        return undefined;
      }
      if (p.key[0] === 'g' && p.key[1] === 'Ctrl-x') {
        numberOp(ed, rg0, -p.n, true);
        record();
        return undefined;
      }
      return ed.beep();
  }
  record();
  return undefined;
}

function visMotion(ed, p) {
  const mk = motionKey(p.key);
  if (mk === '/' || mk === '?') {
    openCmdline(ed, mk, '', { p, count: p.n });
    return undefined;
  }
  if (mk === 'n' || mk === 'N') return searchNext(ed, p, p.n, mk === 'N');
  if (mk === '*' || mk === '#' || mk === 'g*' || mk === 'g#') return searchWord(ed, p, p.n, mk[mk.length - 1] === '*' ? 1 : -1, mk.length === 1);
  if (mk === 'm' || mk === '@' || mk === 'q' || mk === 'Z') return ed.beep();
  if (mk === 'Ctrl-g' || mk === 'Ctrl-w') return undefined;
  const fn = M[mk];
  if (!fn) return ed.beep();
  const res = fn(ed, p.n, p.hn, { op: false, key: p.key, p, visual: true });
  if (!res) return ed.beep();
  if (res.jump) ed.pushJump();
  visualMove(ed, { ...res, jump: false });
  return undefined;
}

function visObject(ed, p) {
  const o = textObject(ed, p.obj[0], p.obj[1], p.n);
  if (!o) return ed.beep();
  const v = ed.vis;
  if (o.type === 'line') {
    v.type = 'V';
    v.anchor = { row: o.start.row, col: 0 };
    ed.row = o.end.row;
    ed.col = 0;
  } else {
    if (cmpPos(v.anchor, { row: ed.row, col: ed.col }) === 0) v.anchor = { ...o.start };
    let col = o.incl ? o.end.col : o.end.col - 1;
    let row = o.end.row;
    if (col < 0 && row > o.start.row) {
      row--;
      col = Math.max(ed.b.lines[row].length - 1, 0);
    }
    ed.row = row;
    ed.col = Math.max(col, 0);
  }
  ed.clamp();
  ed.updateWant();
  return undefined;
}
