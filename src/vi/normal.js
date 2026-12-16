// Normal 모드: 키 해석, 연산자+모션 합성, 명령 표
import { M, endWord, getMarkPos, gnRange } from './motions.js';
import { textObject } from './objects.js';
import {
  motionRange, objectRange, opDelete, opYank, opChange, opShift, opCase, opFormat, opIndent, doPut, joinLines, incNumber, textOf,
} from './operators.js';
import { startInsert } from './insert.js';
import { openCmdline, searchNext, searchWord } from './cmdline.js';
import { execVisual, enterVisual, exitVisual, visualMove } from './visual.js';
import { firstNonBlank, isWhite, keyToChar, vcolEnd, eachSeq, isThen, cmpPos, makeIndent, indentWidth } from './util.js';
import { fileInfo, tr } from './messages.js';
import { effectiveSw } from './options.js';

export const MORE = Symbol('more');

function isDigit(k) {
  return k.length === 1 && k >= '0' && k <= '9';
}

const ARG1 = new Set(['f', 'F', 't', 'T', 'r', 'm', "'", '`', '@']);

function tokLen(ed, keys, i) {
  const k = keys[i];
  let need = 1;
  if (ARG1.has(k)) need = 2;
  else if (k === 'q') need = ed.rec ? 1 : 2;
  else if (k === 'Z' || k === 'g' || k === 'z' || k === '[' || k === ']' || k === 'Ctrl-w') need = 2;
  if (i + need > keys.length) return MORE;
  return need;
}

export function motionKey(key) {
  const k0 = key[0];
  if (key.length === 1) return k0;
  if (ARG1.has(k0) || k0 === 'q') return k0;
  return key.join('');
}

export function parse(ed, keys) {
  const vis = ed.mode === 'visual';
  const vi = ed.flavor.kind === 'vi';
  const n = keys.length;
  let i = 0;
  let reg = null;
  let count = null;
  for (;;) {
    if (i >= n) return MORE;
    const k = keys[i];
    if (k === '"') {
      if (i + 1 >= n) return MORE;
      reg = keys[i + 1];
      i += 2;
      continue;
    }
    if (isDigit(k) && (k !== '0' || count !== null)) {
      count = (count || 0) * 10 + +k;
      i++;
      continue;
    }
    break;
  }
  const k = keys[i];
  const p = { reg, count, count2: null, op: null, force: null, key: null, obj: null, linewise: false, visual: vis };
  if (reg !== null && !/^[a-zA-Z0-9"\-_.:%#\/*+]$/.test(reg)) {
    ed.setErr(tr(ed, `E354: Invalid register name: '${reg}'`));
    return null;
  }
  if (vis) return parseVisual(ed, keys, i, p, vi);
  let opLen = 0;
  if ('dcy<>=!'.includes(k) && k.length === 1) {
    p.op = k;
    opLen = 1;
  } else if (k === '~' && ed.o.tildeop) {
    p.op = 'g~';
    opLen = 1;
  } else if (k === 'g' && !vi) {
    if (i + 1 >= n) return MORE;
    const k2 = keys[i + 1];
    if (k2.length === 1 && '~uU?qw'.includes(k2)) {
      p.op = 'g' + k2;
      opLen = 2;
    }
  }
  if (p.op) {
    i += opLen;
    for (;;) {
      if (i >= n) return MORE;
      const kk = keys[i];
      if (isDigit(kk) && (kk !== '0' || p.count2 !== null)) {
        p.count2 = (p.count2 || 0) * 10 + +kk;
        i++;
        continue;
      }
      if (kk === 'v' || kk === 'V' || kk === 'Ctrl-v') {
        p.force = kk;
        i++;
        continue;
      }
      break;
    }
    const kk = keys[i];
    const last = p.op[p.op.length - 1];
    if (kk === last) {
      p.linewise = true;
      p.key = [kk];
      return p;
    }
    if (p.op.length === 2 && kk === 'g') {
      if (i + 1 >= n) return MORE;
      if (keys[i + 1] === last) {
        p.linewise = true;
        p.key = [kk, keys[i + 1]];
        return p;
      }
    }
    if ((kk === 'i' || kk === 'a') && !vi) {
      if (i + 1 >= n) return MORE;
      p.obj = [kk, keys[i + 1]];
      return p;
    }
    const len = tokLen(ed, keys, i);
    if (len === MORE) return MORE;
    p.key = keys.slice(i, i + len);
    return p;
  }
  const len = tokLen(ed, keys, i);
  if (len === MORE) return MORE;
  p.key = keys.slice(i, i + len);
  return p;
}

const VOPS = new Set(['d', 'x', 'X', 'D', 'y', 'Y', 'c', 's', 'C', 'S', 'R', 'J', 'u', 'U', '~', '>', '<', '=', '!', 'p', 'P', 'I', 'A', 'o', 'O', ':', 'Delete', 'Ctrl-a', 'Ctrl-x', 'r', 'v', 'V', 'Ctrl-v']);

function parseVisual(ed, keys, i, p, vi) {
  const n = keys.length;
  const k = keys[i];
  if (k === 'g') {
    if (i + 1 >= n) return MORE;
    const k2 = keys[i + 1];
    if (['J', 'u', 'U', '~', '?', 'q', 'w', 'v', 'Ctrl-a', 'Ctrl-x'].includes(k2) && !vi) {
      p.vop = 'g' + k2;
      p.key = [k, k2];
      return p;
    }
  }
  if ((k === 'i' || k === 'a') && !vi) {
    if (i + 1 >= n) return MORE;
    p.obj = [k, keys[i + 1]];
    return p;
  }
  if (VOPS.has(k) && !(vi && ['v', 'V', 'Ctrl-v'].includes(k))) {
    if (k === 'r') {
      if (i + 1 >= n) return MORE;
      p.vop = 'r';
      p.key = ['r', keys[i + 1]];
      return p;
    }
    p.vop = k;
    p.key = [k];
    return p;
  }
  const len = tokLen(ed, keys, i);
  if (len === MORE) return MORE;
  p.key = keys.slice(i, i + len);
  return p;
}

export function normalKey(ed, k) {
  if (k === 'Escape' || k === 'Ctrl-c') {
    if (ed.pend.length) {
      ed.pend = [];
      return undefined;
    }
    if (ed.mode === 'visual') {
      exitVisual(ed);
      return undefined;
    }
    if (k === 'Ctrl-c' && ed.flavor.kind !== 'vi') ed.setMsg('Type  :qa!  and press <Enter> to abandon all changes and exit Vim');
    return undefined;
  }
  ed.pend.push(k);
  const p = parse(ed, ed.pend);
  if (p === MORE) return undefined;
  ed.pend = [];
  if (!p) return ed.beep();
  p.n = (p.count ?? 1) * (p.count2 ?? 1);
  p.hn = p.count !== null || p.count2 !== null;
  if (p.visual) return execVisual(ed, p);
  if (p.op) return execOp(ed, p);
  return execCmd(ed, p);
}

// ---- 이동 적용 ----
export function moveTo(ed, res) {
  if (res.jump) ed.pushJump();
  ed.row = res.row;
  ed.col = res.col;
  if (res.setTop !== undefined) ed.view.top = res.setTop;
  ed.clamp();
  if (res.want !== undefined) ed.want = res.want;
  else if (!res.vert) ed.updateWant();
}

export function applyMotion(ed, p, res) {
  if (p.op) return runOp(ed, p, motionRange(ed, res, p, p.op));
  if (p.visual) return visualMove(ed, res);
  moveTo(ed, res);
  return undefined;
}

function recordDot(ed, p) {
  if (ed.inDot) return;
  if (p.noDot) return;
  ed.last = p;
}

function runOp(ed, p, rg) {
  const op = p.op;
  if (!rg) return ed.beep();
  if (op !== 'y') {
    if (op === 'c') {
      if (!ed.inDot) ed.dotRec = p;
    } else if (op !== '!') recordDot(ed, p);
  }
  switch (op) {
    case 'd':
      if (rg.type === 'char' && rg.s.row === rg.e.row && rg.s.col === rg.e.col) return ed.beep();
      return opDelete(ed, rg, p);
    case 'y':
      return opYank(ed, rg, p);
    case 'c':
      return opChange(ed, rg, p);
    case '>':
    case '<':
      return opShift(ed, rg, p, op === '>' ? 1 : -1);
    case 'g~':
      return opCase(ed, rg, p, '~');
    case 'gu':
      return opCase(ed, rg, p, 'u');
    case 'gU':
      return opCase(ed, rg, p, 'U');
    case 'g?':
      return opCase(ed, rg, p, '?');
    case 'gq':
      return opFormat(ed, rg, p, false);
    case 'gw': {
      const r0 = ed.row;
      const c0 = ed.col;
      opFormat(ed, rg, p, true);
      ed.setPos(Math.min(r0, ed.b.lines.length - 1), c0);
      return undefined;
    }
    case '=':
      return opIndent(ed, rg);
    case '!': {
      const r1 = rg.type === 'block' ? rg.r1 : rg.s.row;
      const r2 = rg.type === 'block' ? rg.r2 : rg.e.row;
      ed.row = r1;
      ed.col = firstNonBlank(ed.b.lines[r1]);
      openCmdline(ed, ':', r1 === r2 ? '.!' : `.,.+${r2 - r1}!`);
      return undefined;
    }
    default:
      return ed.beep();
  }
}

function execOp(ed, p) {
  const op = p.op;
  const L = ed.b.lines;
  if (p.linewise) {
    const last = L.length - 1;
    if (p.n > 1 && ed.row >= last) return ed.beep();
    const endRow = Math.min(ed.row + p.n - 1, last);
    return applyMotion(ed, p, { row: endRow, col: ed.col, type: 'line' });
  }
  if (p.obj) {
    const o = textObject(ed, p.obj[0], p.obj[1], p.n);
    if (!o) return ed.beep();
    return runOp(ed, p, objectRange(ed, o, p, op));
  }
  const mk = motionKey(p.key);
  if (mk === '/' || mk === '?') {
    openCmdline(ed, mk, '', { p, count: p.n });
    return undefined;
  }
  if (mk === 'n' || mk === 'N') return searchNext(ed, p, p.n, mk === 'N');
  if (mk === '*' || mk === '#' || mk === 'g*' || mk === 'g#') return searchWord(ed, p, p.n, mk[mk.length - 1] === '*' ? 1 : -1, mk.length === 1);
  if (mk === 'gn' || mk === 'gN') {
    const r = gnRange(ed, mk === 'gN');
    if (!r) return ed.beep();
    return runOp(ed, p, objectRange(ed, { start: r.start, end: r.end, incl: false, type: 'char' }, p, op));
  }
  if (op === 'c' && (mk === 'w' || mk === 'W')) {
    const ch = L[ed.row][ed.col];
    if (ch !== undefined && !isWhite(ch)) {
      const pp = { row: ed.row, col: ed.col };
      endWord(L, pp, p.n, mk === 'W', true, false);
      if (pp.col >= L[pp.row].length && pp.col > 0) pp.col = L[pp.row].length - 1;
      return applyMotion(ed, p, { row: pp.row, col: pp.col, type: 'incl' });
    }
  }
  const fn = M[mk];
  if (!fn) return ed.beep();
  const res = fn(ed, p.n, p.hn, { op: true, key: p.key, p });
  if (!res) return ed.beep();
  if (res.jump) ed.b.marks["'"] = { row: ed.row, col: ed.col };
  return applyMotion(ed, p, res);
}

// ---- 명령 ----
const CMD = {};

function viaOp(ed, p, op, mk, extra = {}) {
  const q = { ...p, op, key: Array.isArray(mk) ? mk : [mk], obj: null, linewise: false, force: null, count2: null, visual: false, ...extra };
  q.n = p.n;
  q.hn = p.hn;
  if (extra.linewise) q.key = [op[op.length - 1]];
  return execOp(ed, q);
}

CMD.x = CMD.Delete = (ed, p) => viaOp(ed, p, 'd', 'l');
CMD.X = (ed, p) => viaOp(ed, p, 'd', 'h');
CMD.D = (ed, p) => viaOp(ed, p, 'd', '$');
CMD.C = (ed, p) => viaOp(ed, p, 'c', '$');
CMD.s = (ed, p) => {
  if (ed.b.lines[ed.row] === '') {
    ed.dotRec = ed.inDot ? null : p;
    ed.mode = 'insert';
    startInsert(ed, { kind: 's', count: 1 });
    return undefined;
  }
  return viaOp(ed, p, 'c', 'l');
};
CMD.S = (ed, p) => viaOp(ed, p, 'c', 'c', { linewise: true });
CMD.Y = (ed, p) => viaOp(ed, p, 'y', 'y', { linewise: true });

function insCmd(kind, prep) {
  return (ed, p) => {
    ed.dotRec = ed.inDot ? null : p;
    prep(ed, p);
    startInsert(ed, { kind, count: p.n, aiLine: p.aiLine });
    return undefined;
  };
}
CMD.i = CMD.Insert = insCmd('i', () => {});
CMD.a = insCmd('a', (ed) => {
  if (ed.b.lines[ed.row].length) ed.col++;
});
CMD.I = insCmd('I', (ed) => {
  ed.col = firstNonBlank(ed.b.lines[ed.row]);
});
CMD.A = insCmd('A', (ed) => {
  ed.col = ed.b.lines[ed.row].length;
});
CMD.gI = insCmd('I', (ed) => {
  ed.col = 0;
});
CMD.gi = insCmd('i', (ed) => {
  const m = ed.b.marks['^'];
  if (m) {
    ed.row = Math.min(m.row, ed.b.lines.length - 1);
    ed.col = Math.min(m.col, ed.b.lines[ed.row].length);
  } else ed.col = ed.b.lines[ed.row].length;
});
function openLine(below) {
  return (ed, p) => {
    ed.dotRec = ed.inDot ? null : p;
    const b = ed.b;
    const cur = b.lines[ed.row];
    let indent = ed.o.autoindent && !ed.o.paste ? /^[ \t]*/.exec(cur)[0] : '';
    if (ed.o.autoindent && !ed.o.paste && (ed.o.smartindent || ed.o.cindent) && below && /\{\s*$/.test(cur)) {
      indent = makeIndent(indentWidth(indent, ed.o.tabstop) + effectiveSw(ed.o), ed.o.tabstop, ed.o.expandtab);
    }
    b.insertLines(below ? ed.row + 1 : ed.row, [indent]);
    if (below) ed.row++;
    ed.col = indent.length;
    startInsert(ed, { kind: below ? 'o' : 'O', count: p.n, aiLine: indent.length > 0 });
    return undefined;
  };
}
CMD.o = openLine(true);
CMD.O = openLine(false);
CMD.R = (ed, p) => {
  ed.dotRec = ed.inDot ? null : p;
  startInsert(ed, { kind: 'R', count: p.n, replace: true });
  return undefined;
};

CMD.r = (ed, p) => {
  const ch = p.key[1];
  const b = ed.b;
  const line = b.lines[ed.row];
  if (ed.col + p.n > line.length) return ed.beep();
  if (ch === 'Enter' || ch === 'Ctrl-j') {
    const ind = ed.o.autoindent ? /^[ \t]*/.exec(line)[0] : '';
    b.setLine(ed.row, line.slice(0, ed.col));
    b.insertLines(ed.row + 1, [ind + line.slice(ed.col + p.n)]);
    ed.row++;
    ed.col = ind.length;
  } else {
    let c = ch;
    if (c === 'Tab') c = '\t';
    else if (c.length > 1) {
      if ([...c].length !== 1) return ed.beep();
    }
    b.setLine(ed.row, line.slice(0, ed.col) + c.repeat(p.n) + line.slice(ed.col + p.n));
    ed.col += p.n - 1;
  }
  recordDot(ed, p);
  ed.updateWant();
  return undefined;
};

// gR (가상 바꾸기)는 탭 폭 처리를 생략하고 R 과 같게 동작한다 (미확인 항목은 보수적으로 구현)
CMD.gR = CMD.R;

CMD['~'] = (ed, p) => {
  const b = ed.b;
  const line = b.lines[ed.row];
  if (line === '') return ed.beep();
  const end = Math.min(ed.col + p.n, line.length);
  const seg = line.slice(ed.col, end);
  let out = '';
  for (const c of seg) {
    const r = c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase();
    out += r.length === 1 ? r : c;
  }
  b.setLine(ed.row, line.slice(0, ed.col) + out + line.slice(end));
  ed.col = Math.min(end, line.length - 1);
  recordDot(ed, p);
  ed.updateWant();
  return undefined;
};

CMD.J = (ed, p) => {
  if (!joinLines(ed, ed.row, Math.max(p.n, 2), true)) return ed.beep();
  recordDot(ed, p);
  return undefined;
};
CMD.gJ = (ed, p) => {
  if (!joinLines(ed, ed.row, Math.max(p.n, 2), false)) return ed.beep();
  recordDot(ed, p);
  return undefined;
};

function putCmd(before, g, indent) {
  return (ed, p) => {
    if (doPut(ed, { reg: p.reg, count: p.n, before, gcursor: g, indent })) recordDot(ed, p);
    return undefined;
  };
}
CMD.p = putCmd(false, false, false);
CMD.P = putCmd(true, false, false);
CMD.gp = putCmd(false, true, false);
CMD.gP = putCmd(true, true, false);
CMD[']p'] = putCmd(false, false, true);
CMD['[p'] = CMD['[P'] = CMD[']P'] = putCmd(true, false, true);

CMD.u = (ed, p) => {
  ed.commit();
  ed.undo(p.n);
  return undefined;
};
CMD['Ctrl-r'] = (ed, p) => {
  ed.commit();
  ed.redo(p.n);
  return undefined;
};
CMD.U = (ed) => {
  ed.lineUndo();
  return undefined;
};

function digits(n) {
  return String(n).split('');
}

CMD['.'] = (ed, p) => {
  const L = ed.last;
  if (!L) return ed.beep();
  const nc = p.hn ? p.n : null;
  const keys = [];
  let reg = L.reg;
  if (reg && /^[1-8]$/.test(reg)) {
    reg = String(+reg + 1);
    L.reg = reg;
  }
  if (reg) keys.push('"', reg);
  if (L.visRep) {
    if (nc != null) keys.push(...digits(nc));
    keys.push(...L.visRep.keys);
  } else {
    if (nc != null) keys.push(...digits(nc));
    else if (L.count != null) keys.push(...digits(L.count));
    if (L.op) {
      keys.push(...(L.op.length === 2 ? [L.op[0], L.op[1]] : [L.op]));
      if (nc == null && L.count2 != null) keys.push(...digits(L.count2));
      if (L.force) keys.push(L.force);
      if (L.linewise) keys.push(...L.key);
      else if (L.obj) keys.push(...L.obj);
      else keys.push(...L.key);
    } else keys.push(...L.key);
  }
  if (L.ins) keys.push(...L.ins, 'Escape');
  if (nc != null) {
    L.count = nc;
    L.count2 = null;
  }
  const prev = ed.inDot;
  ed.inDot = true;
  const nestedBefore = ed.nested;
  ed.nested++;
  const done = () => {
    ed.nested = nestedBefore;
    ed.inDot = prev;
  };
  let r;
  try {
    r = ed.feedKeys(keys, {});
  } catch (e) {
    done();
    throw e;
  }
  if (isThen(r)) return r.then(done, (e) => {
    done();
    throw e;
  });
  done();
  return undefined;
};

// ---- 매크로 ----
CMD.q = (ed, p) => {
  if (ed.rec) {
    const keys = ed.rec.keys.slice(0, -1);
    const text = keys.map(keyToChar).join('');
    ed.regs.store(ed.rec.reg === '"' ? '"' : ed.rec.reg, { lines: [text], type: 'char' });
    ed.rec = null;
    ed.clearMsg();
    return undefined;
  }
  if (ed.flavor.kind === 'vi') return ed.beep();
  const r = p.key[1];
  if (!/^[a-zA-Z0-9"]$/.test(r)) return ed.beep();
  ed.rec = { reg: r, keys: [] };
  ed.clearMsg();
  return undefined;
};

CMD['@'] = (ed, p) => {
  let r = p.key[1];
  if (r === '@') {
    if (!ed.lastMacro) return ed.fail('E748: No previously used register');
    r = ed.lastMacro;
  }
  if (r === ':') {
    if (ed.lastCmdline == null) return ed.fail('E30: No previous command line');
    const reps = Array.from({ length: p.n });
    ed.lastMacro = ':';
    return eachSeq(reps, () => ed.ex(ed.lastCmdline));
  }
  const keys = ed.macroKeys(r);
  if (!keys) return ed.fail(tr(ed, `E353: Nothing in register ${r}`));
  ed.lastMacro = r;
  const reps = Array.from({ length: p.n });
  let stop = false;
  return eachSeq(reps, () => {
    if (stop) return undefined;
    const x = ed.feedKeys(keys, { abortOnBeep: true });
    const after = () => {
      if (ed.macroAborted) stop = true;
    };
    if (isThen(x)) return x.then(after);
    after();
    return undefined;
  });
};

// ---- 마크, 점프 ----
CMD.m = (ed, p) => {
  const name = p.key[1];
  const pos = { row: ed.row, col: ed.col };
  if (/[a-z]/.test(name) || '[]<>'.includes(name)) ed.b.marks[name] = pos;
  else if (/[A-Z]/.test(name)) ed.fmarks[name] = { ...pos, buf: ed.b.id };
  else if (name === "'" || name === '`') ed.b.marks["'"] = pos;
  else return ed.beep();
  return undefined;
};

function gotoPos(ed, q) {
  if (!q) return;
  ed.row = Math.min(q.row, ed.b.lines.length - 1);
  ed.col = q.col;
  ed.clamp();
  ed.updateWant();
}
CMD['Ctrl-o'] = (ed, p) => {
  const b = ed.b;
  if (b.jumpIdx >= b.jumps.length) {
    const cur = { row: ed.row, col: ed.col };
    b.jumps = b.jumps.filter((q) => q.row !== cur.row);
    b.jumps.push(cur);
    b.jumpIdx = b.jumps.length - 1;
  }
  const idx = b.jumpIdx - p.n;
  if (idx < 0) return ed.beep();
  b.jumpIdx = idx;
  gotoPos(ed, b.jumps[idx]);
  return undefined;
};
CMD.Tab = CMD['Ctrl-i'] = (ed, p) => {
  const b = ed.b;
  const idx = b.jumpIdx + p.n;
  if (idx >= b.jumps.length) return ed.beep();
  b.jumpIdx = idx;
  gotoPos(ed, b.jumps[idx]);
  return undefined;
};
CMD['g;'] = (ed, p) => {
  const b = ed.b;
  if (!b.changes.length) return ed.fail('E664: Changelist is empty');
  const idx = b.chIdx - p.n;
  if (idx < 0) return ed.fail('E662: At start of changelist');
  b.chIdx = idx;
  gotoPos(ed, b.changes[idx]);
  return undefined;
};
CMD['g,'] = (ed, p) => {
  const b = ed.b;
  if (!b.changes.length) return ed.fail('E664: Changelist is empty');
  const idx = b.chIdx + p.n;
  if (idx >= b.changes.length) return ed.fail('E663: At end of changelist');
  b.chIdx = idx;
  gotoPos(ed, b.changes[idx]);
  return undefined;
};

// ---- 비주얼 시작 ----
CMD.v = (ed, p) => enterVisual(ed, 'v');
CMD.V = (ed, p) => enterVisual(ed, 'V');
CMD['Ctrl-v'] = (ed, p) => enterVisual(ed, 'b');
CMD.gv = (ed) => {
  const lv = ed.lastVis;
  if (!lv) return ed.beep();
  ed.mode = 'visual';
  ed.vis = { type: lv.type, anchor: { ...lv.anchor } };
  ed.row = Math.min(lv.cursor.row, ed.b.lines.length - 1);
  ed.col = lv.cursor.col;
  if (lv.dollar) ed.want = Infinity;
  ed.clamp();
  return undefined;
};

// ---- 명령줄, 검색 ----
CMD[':'] = (ed, p) => {
  openCmdline(ed, ':', p.hn ? (p.n === 1 ? '.' : `.,.+${p.n - 1}`) : '');
  return undefined;
};
CMD['/'] = (ed, p) => {
  openCmdline(ed, '/', '', { p, count: p.n });
  return undefined;
};
CMD['?'] = (ed, p) => {
  openCmdline(ed, '?', '', { p, count: p.n });
  return undefined;
};
CMD.n = (ed, p) => searchNext(ed, p, p.n, false);
CMD.N = (ed, p) => searchNext(ed, p, p.n, true);
CMD['*'] = (ed, p) => searchWord(ed, p, p.n, 1, true);
CMD['#'] = (ed, p) => searchWord(ed, p, p.n, -1, true);
CMD['g*'] = (ed, p) => searchWord(ed, p, p.n, 1, false);
CMD['g#'] = (ed, p) => searchWord(ed, p, p.n, -1, false);
CMD.gn = CMD.gN = (ed, p) => {
  const r = gnRange(ed, p.key[1] === 'N');
  if (!r) return ed.beep();
  enterVisual(ed, 'v');
  ed.vis.anchor = { row: r.start.row, col: r.start.col };
  ed.row = r.end.row;
  ed.col = Math.max(r.end.col - 1, 0);
  ed.clamp();
  return undefined;
};
CMD.gd = CMD.gD = (ed, p) => {
  const w = /[A-Za-z0-9_]+/.exec(ed.b.lines[ed.row].slice(ed.col)) || /[A-Za-z0-9_]+/.exec(ed.b.lines[ed.row]);
  if (!w) return ed.fail('E348: No string under cursor');
  const re = new RegExp('\\b' + w[0] + '\\b');
  for (let r = 0; r < ed.b.lines.length; r++) {
    const m = re.exec(ed.b.lines[r]);
    if (m) {
      ed.pushJump();
      ed.row = r;
      ed.col = m.index;
      ed.updateWant();
      ed.lastSearch = { pat: '\\<' + w[0] + '\\>', dir: 1, off: '', star: true };
      return undefined;
    }
  }
  return ed.beep();
};

// ---- 수 증감 ----
CMD['Ctrl-a'] = (ed, p) => {
  if (!incNumber(ed, p.n)) return ed.beep();
  recordDot(ed, p);
  return undefined;
};
CMD['Ctrl-x'] = (ed, p) => {
  if (!incNumber(ed, -p.n)) return ed.beep();
  recordDot(ed, p);
  return undefined;
};

// ---- 정보, 종료 ----
CMD['Ctrl-g'] = (ed) => {
  ed.setMsg(fileInfo(ed));
  return undefined;
};
CMD.ga = (ed) => {
  const ch = ed.b.lines[ed.row][ed.col];
  if (ch === undefined) return ed.setMsg('NUL');
  const c = ch.codePointAt(0);
  ed.setMsg(`<${ch}>  ${c},  Hex ${c.toString(16).padStart(2, '0')},  Oct ${c.toString(8).padStart(3, '0')}`);
  return undefined;
};
CMD.ZZ = (ed) => ed.ex('x');
CMD.ZQ = (ed) => ed.ex('q!');
CMD['&'] = (ed, p) => {
  recordDot(ed, p);
  return ed.ex('s');
};
CMD['g&'] = (ed) => ed.ex('%s//~/&');
CMD['Ctrl-^'] = (ed) => ed.ex('b #');
CMD['Ctrl-l'] = (ed) => {
  ed.clearMsg();
  return undefined;
};

// ---- 화면 이동 ----
function scrollCmd(kind, cr) {
  return (ed, p) => {
    if (p.hn && (kind === 't' || kind === 'z' || kind === 'b')) ed.row = Math.min(p.n, ed.b.lines.length) - 1;
    const h = Math.max(ed.view.h, 1);
    const so = ed.o.scrolloff;
    if (kind === 't') ed.view.top = Math.max(0, ed.row - so);
    else if (kind === 'z') ed.view.top = Math.max(0, ed.row - Math.floor((h - 1) / 2));
    else ed.view.top = Math.max(0, ed.row - (h - 1) + so);
    if (cr) ed.col = firstNonBlank(ed.b.lines[ed.row]);
    ed.clamp();
    return undefined;
  };
}
CMD.zt = scrollCmd('t', false);
CMD.zz = scrollCmd('z', false);
CMD.zb = scrollCmd('b', false);
CMD['zEnter'] = scrollCmd('t', true);
CMD['z.'] = scrollCmd('z', true);
CMD['z-'] = scrollCmd('b', true);
for (const k of ['zo', 'zc', 'zO', 'zC', 'za', 'zA', 'zR', 'zM', 'zE', 'zd', 'zD', 'zv', 'zx', 'zn', 'zN', 'zi', 'zr', 'zm', 'zh', 'zl', 'zH', 'zL', 'zs', 'ze', 'zj', 'zk']) {
  CMD[k] = () => undefined;
}
CMD['Ctrl-w'] = () => undefined;
CMD['Ctrl-z'] = () => undefined;
CMD.K = (ed) => ed.fail('E149: Sorry, no help for the word under cursor');
CMD.Q = (ed) => {
  ed.setMsg('Ex mode is not supported in this simulator');
  return undefined;
};

function execCmd(ed, p) {
  const mk = motionKey(p.key);
  const fn = CMD[mk];
  if (fn) {
    if (ed.flavor.kind === 'vi' && (mk[0] === 'g' && mk.length > 1 || mk === 'Ctrl-a' || mk === 'Ctrl-x' || mk === '*' || mk === '#' || mk === 'Ctrl-r' || mk === 'v' || mk === 'V' || mk === 'Ctrl-v')) return ed.beep();
    return fn(ed, p);
  }
  const mf = M[mk];
  if (!mf) return ed.beep();
  if (ed.flavor.kind === 'vi' && mk[0] === 'g' && mk.length > 1) return ed.beep();
  const res = mf(ed, p.n, p.hn, { op: false, key: p.key, p });
  if (!res) return ed.beep();
  moveTo(ed, res);
  return undefined;
}

export { CMD };
