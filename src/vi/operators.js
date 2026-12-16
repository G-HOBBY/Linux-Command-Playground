// 연산자 구현. 범위 표현(rg):
//   { type:'char', s, e }  e 는 미포함 끝(반개구간)
//   { type:'line', s, e }  행 s.row..e.row 포함
//   { type:'block', r1, r2, v1, v2, eol }  가상 열 v1..v2 포함
import { firstNonBlank, vcolOf, colAtVcol, cw, isWhite, indentWidth, makeIndent, plural, cmpPos } from './util.js';
import { effectiveSw } from './options.js';
import { startInsert } from './insert.js';
import { tr } from './messages.js';

const WSRE = /^[ \t]*/;

// ---- 범위 만들기 ----
function inIndent0(L, p) {
  return p.col <= WSRE.exec(L[p.row])[0].length;
}

// 모션 결과(res)와 현재 커서로 범위를 만든다. p: 파싱 결과(force 포함)
export function motionRange(ed, res, p, op) {
  const L = ed.b.lines;
  let s = { row: ed.row, col: ed.col };
  let e = { row: res.row, col: res.col };
  if (cmpPos(e, s) < 0) [s, e] = [e, s];
  let type = res.type === 'line' ? 'line' : 'char';
  let incl = res.type === 'incl';
  let forced = false;
  if (p.force === 'v') {
    forced = true;
    if (type === 'line') {
      type = 'char';
      incl = false;
    } else incl = !incl;
  } else if (p.force === 'V') {
    forced = true;
    type = 'line';
  } else if (p.force === 'Ctrl-v') {
    const v1 = vcolOf(L[s.row], s.col, ed.o.tabstop);
    const v2 = vcolOf(L[e.row], e.col, ed.o.tabstop);
    return { type: 'block', r1: s.row, r2: e.row, v1: Math.min(v1, v2), v2: Math.max(v1, v2), eol: false };
  }
  return finishRange(ed, op, { type, s, e, incl, forced });
}

// 텍스트 오브젝트 결과 {start,end,incl,type} 를 범위로
export function objectRange(ed, o, p, op) {
  if (o.type === 'line') return { type: 'line', s: { row: o.start.row, col: 0 }, e: { row: o.end.row, col: 0 } };
  return finishRange(ed, op, { type: 'char', s: o.start, e: o.end, incl: o.incl, forced: false });
}

export function finishRange(ed, op, r) {
  const L = ed.b.lines;
  if (r.type === 'char') {
    if (!r.incl && r.e.col === 0 && r.e.row > r.s.row && !r.forced) {
      r.e = { row: r.e.row - 1, col: 0 };
      if (inIndent0(L, r.s)) {
        r.type = 'line';
      } else {
        const len = L[r.e.row].length;
        if (len) {
          r.e.col = len - 1;
          r.incl = true;
        } else r.incl = false;
      }
    }
    if (op === 'd' && r.type === 'char' && r.e.row > r.s.row && !r.forced) {
      const tail = L[r.e.row].slice(r.e.col + (r.incl ? 1 : 0));
      if (/^[ \t]*$/.test(tail) && inIndent0(L, r.s)) r.type = 'line';
    }
  }
  if (r.type === 'line') return { type: 'line', s: r.s, e: r.e };
  let e = { row: r.e.row, col: r.e.col + (r.incl ? 1 : 0) };
  const len = L[e.row].length;
  if (e.col > len) {
    if (e.row < L.length - 1) e = { row: e.row + 1, col: 0 };
    else e.col = len;
  }
  return { type: 'char', s: r.s, e };
}

// ---- 텍스트 읽기/지우기 ----
export function blockCols(ed, row, rg) {
  const line = ed.b.lines[row];
  const ts = ed.o.tabstop;
  const c1 = colAtVcol(line, rg.v1, ts);
  const c2 = rg.eol ? line.length : Math.min(colAtVcol(line, rg.v2, ts) + 1, line.length);
  return [Math.min(c1, line.length), Math.max(c2, Math.min(c1, line.length))];
}

export function textOf(ed, rg) {
  const L = ed.b.lines;
  if (rg.type === 'line') return { lines: L.slice(rg.s.row, rg.e.row + 1), type: 'line' };
  if (rg.type === 'block') {
    const lines = [];
    for (let r = rg.r1; r <= rg.r2; r++) {
      const [a, b] = blockCols(ed, r, rg);
      lines.push(L[r].slice(a, b));
    }
    return { lines, type: 'block', width: rg.v2 - rg.v1 + 1 };
  }
  const { s, e } = rg;
  if (s.row === e.row) return { lines: [L[s.row].slice(s.col, e.col)], type: 'char' };
  const out = [L[s.row].slice(s.col)];
  for (let r = s.row + 1; r < e.row; r++) out.push(L[r]);
  out.push(L[e.row].slice(0, e.col));
  return { lines: out, type: 'char' };
}

export function deleteRg(ed, rg) {
  const b = ed.b;
  const L = b.lines;
  if (rg.type === 'line') {
    const n = rg.e.row - rg.s.row + 1;
    b.deleteLines(rg.s.row, n);
    ed.row = Math.min(rg.s.row, b.lines.length - 1);
    ed.col = firstNonBlank(b.lines[ed.row]);
    return;
  }
  if (rg.type === 'block') {
    for (let r = rg.r1; r <= rg.r2; r++) {
      const [a, c] = blockCols(ed, r, rg);
      b.setLine(r, L[r].slice(0, a) + L[r].slice(c));
    }
    ed.row = rg.r1;
    ed.col = blockCols(ed, rg.r1, rg)[0];
    return;
  }
  const { s, e } = rg;
  const head = L[s.row].slice(0, s.col);
  const tail = L[e.row].slice(e.col);
  b.setLine(s.row, head + tail);
  if (e.row > s.row) b.deleteLines(s.row + 1, e.row - s.row);
  ed.row = s.row;
  ed.col = s.col;
}

// ---- 연산자 본체 ----
export function opDelete(ed, rg, p) {
  const content = textOf(ed, rg);
  const small = rg.type === 'char' && rg.s.row === rg.e.row;
  ed.regs.del(p.reg, content, small, p.reg1);
  const before = ed.b.lines.length;
  deleteRg(ed, rg);
  ed.clamp();
  ed.updateWant();
  if (!ed.b.empty) ed.report(ed.b.lines.length - before);
  else ed.report(-content.lines.length);
}

export function yankMsg(ed, rg, content, p) {
  const n = rg.type === 'line' ? rg.e.row - rg.s.row + 1 : rg.type === 'block' ? rg.r2 - rg.r1 + 1 : rg.e.row - rg.s.row + 1;
  const lines = rg.type === 'char' && n === 1 ? 0 : n;
  if (lines > ed.o.report) {
    const into = p.reg && p.reg !== '"' ? ` into "${p.reg}` : '';
    if (rg.type === 'block') ed.setMsg(`block of ${n} lines yanked${into}`);
    else ed.setMsg(`${n} lines yanked${into}`);
  }
}

export function opYank(ed, rg, p) {
  const content = textOf(ed, rg);
  ed.regs.yank(p.reg, content);
  if (rg.type === 'line') {
    const srow = rg.s.row;
    if (srow !== ed.row) {
      ed.row = srow;
      ed.col = rg.s.col;
    }
  } else if (rg.type === 'block') {
    ed.row = rg.r1;
    ed.col = blockCols(ed, rg.r1, rg)[0];
  } else {
    ed.row = rg.s.row;
    ed.col = rg.s.col;
  }
  ed.clamp();
  ed.updateWant();
  yankMsg(ed, rg, content, p);
}

export function opChange(ed, rg, p) {
  const b = ed.b;
  const content = textOf(ed, rg);
  const small = rg.type === 'char' && rg.s.row === rg.e.row;
  ed.regs.del(p.reg, content, small, p.reg1);
  if (rg.type === 'line') {
    const indent = ed.o.autoindent && !ed.o.paste ? WSRE.exec(b.lines[rg.s.row])[0] : '';
    const n = rg.e.row - rg.s.row + 1;
    b.setLine(rg.s.row, indent);
    if (n > 1) b.deleteLines(rg.s.row + 1, n - 1);
    ed.row = rg.s.row;
    ed.col = indent.length;
    ed.report(-(n - 1));
    ed.mode = 'insert';
    startInsert(ed, { kind: 'c', count: 1, keepMode: true, aiLine: indent.length > 0 });
    return;
  }
  if (rg.type === 'block') {
    deleteRg(ed, rg);
    ed.row = rg.r1;
    ed.col = blockCols(ed, rg.r1, rg)[0];
    startInsert(ed, {
      kind: 'c',
      count: 1,
      block: { r1: rg.r1 + 1, r2: rg.r2, v: rg.v1, append: false, eol: false, pad: false, startCol: ed.col, lenBefore: b.lines[ed.row].length, origCol: ed.col },
    });
    return;
  }
  const before = b.lines.length;
  deleteRg(ed, rg);
  ed.report(b.lines.length - before);
  startInsert(ed, { kind: 'c', count: 1 });
}

export function shiftRows(ed, r1, r2, dir, amt) {
  const b = ed.b;
  const sw = effectiveSw(ed.o);
  const ts = ed.o.tabstop;
  let changed = 0;
  for (let r = r1; r <= r2; r++) {
    const line = b.lines[r];
    if (dir > 0 && line === '') continue;
    const ws = WSRE.exec(line)[0];
    const w = indentWidth(ws, ts);
    let nw = dir > 0 ? w + sw * amt : Math.max(0, w - sw * amt);
    if (ed.o.shiftround) {
      nw = dir > 0 ? Math.floor(w / sw) * sw + sw * amt : Math.max(0, Math.ceil(w / sw) * sw - sw * amt);
    }
    b.setLine(r, makeIndent(nw, ts, ed.o.expandtab) + line.slice(ws.length));
    changed++;
  }
  return changed;
}

export function opShift(ed, rg, p, dir) {
  const r1 = rg.type === 'block' ? rg.r1 : rg.s.row;
  const r2 = rg.type === 'block' ? rg.r2 : rg.e.row;
  const amt = p.shiftAmt || 1;
  shiftRows(ed, r1, r2, dir, amt);
  ed.row = r1;
  ed.col = firstNonBlank(ed.b.lines[r1]);
  ed.updateWant();
  const n = r2 - r1 + 1;
  if (n > ed.o.report) ed.setMsg(`${n} ${plural(n, 'line', 'lines')} ${dir > 0 ? '>' : '<'}ed ${amt} ${plural(amt, 'time', 'times')}`);
}

function rot13(c) {
  return c.replace(/[a-zA-Z]/g, (x) => String.fromCharCode(((x.charCodeAt(0) - (x <= 'Z' ? 65 : 97) + 13) % 26) + (x <= 'Z' ? 65 : 97)));
}

export function caseFn(kind) {
  return (s) => {
    let out = '';
    for (const ch of s) {
      let r = ch;
      if (kind === 'u') r = ch.toLowerCase();
      else if (kind === 'U') r = ch.toUpperCase();
      else if (kind === '~') r = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
      else if (kind === '?') r = rot13(ch);
      out += r.length === 1 ? r : ch;
    }
    return out;
  };
}

export function opCase(ed, rg, p, kind) {
  const b = ed.b;
  const f = caseFn(kind);
  let r1;
  let r2;
  if (rg.type === 'line') {
    r1 = rg.s.row;
    r2 = rg.e.row;
    for (let r = r1; r <= r2; r++) b.setLine(r, f(b.lines[r]));
    ed.row = r1;
    if (ed.row !== rg.s.row) ed.col = 0;
  } else if (rg.type === 'block') {
    r1 = rg.r1;
    r2 = rg.r2;
    for (let r = r1; r <= r2; r++) {
      const [a, c] = blockCols(ed, r, rg);
      const l = b.lines[r];
      b.setLine(r, l.slice(0, a) + f(l.slice(a, c)) + l.slice(c));
    }
    ed.row = r1;
    ed.col = blockCols(ed, r1, rg)[0];
  } else {
    r1 = rg.s.row;
    r2 = rg.e.row;
    for (let r = r1; r <= r2; r++) {
      const l = b.lines[r];
      const a = r === rg.s.row ? rg.s.col : 0;
      const c = r === rg.e.row ? rg.e.col : l.length;
      b.setLine(r, l.slice(0, a) + f(l.slice(a, c)) + l.slice(c));
    }
    ed.row = rg.s.row;
    ed.col = rg.s.col;
  }
  if (rg.type === 'line') ed.col = p.keepCol != null ? p.keepCol : rg.s.row === ed.row ? ed.col : 0;
  ed.clamp();
  ed.updateWant();
  const n = r2 - r1 + 1;
  if (n > ed.o.report) ed.setMsg(`${n} lines changed`);
}

// ---- 서식(gq), 들여쓰기(=) ----
export function opFormat(ed, rg, p, keepCursor) {
  const b = ed.b;
  const r1 = rg.s.row;
  const r2 = rg.e.row;
  const tw = ed.o.textwidth > 0 ? ed.o.textwidth : Math.min(79, ed.size.cols - 1);
  const out = [];
  let para = [];
  const flush = () => {
    if (!para.length) return;
    const ind1 = WSRE.exec(para[0])[0];
    const ind2 = para.length > 1 ? WSRE.exec(para[1])[0] : ind1;
    const words = [];
    for (const l of para) for (const w of l.trim().split(/\s+/)) if (w) words.push(w);
    let cur = ind1;
    let first = true;
    let lineHas = false;
    let prevWord = '';
    for (const w of words) {
      const sep = lineHas ? (ed.o.joinspaces && /[.?!]$/.test(prevWord) ? '  ' : ' ') : '';
      if (lineHas && cw_str(cur + sep + w, ed.o.tabstop) > tw) {
        out.push(cur);
        cur = (first ? ind2 : ind2) + w;
        first = false;
      } else cur += sep + w;
      lineHas = true;
      prevWord = w;
    }
    out.push(cur);
    para = [];
  };
  for (let r = r1; r <= r2; r++) {
    if (/^\s*$/.test(b.lines[r])) {
      flush();
      out.push('');
    } else para.push(b.lines[r]);
  }
  flush();
  const n = r2 - r1 + 1;
  const same = out.length === n && out.every((l, i) => l === b.lines[r1 + i]);
  if (!same) {
    for (let i = 0; i < Math.min(n, out.length); i++) b.setLine(r1 + i, out[i]);
    if (out.length > n) b.insertLines(r1 + n, out.slice(n));
    else if (out.length < n) b.deleteLines(r1 + out.length, n - out.length);
  }
  const lastRow = r1 + out.length - 1;
  if (keepCursor) return;
  ed.row = Math.min(lastRow, b.lines.length - 1);
  ed.col = firstNonBlank(b.lines[ed.row]);
  ed.updateWant();
  ed.report(out.length - n);
}

function cw_str(s, ts) {
  let v = 0;
  for (const ch of s) v += cw(ch, v, ts, false);
  return v;
}

export function opIndent(ed, rg) {
  const b = ed.b;
  const r1 = rg.type === 'block' ? rg.r1 : rg.s.row;
  const r2 = rg.type === 'block' ? rg.r2 : rg.e.row;
  const sw = effectiveSw(ed.o);
  const ts = ed.o.tabstop;
  let depth = 0;
  for (let r = 0; r < r1; r++) depth += braceDelta(b.lines[r]);
  if (depth < 0) depth = 0;
  for (let r = r1; r <= r2; r++) {
    const line = b.lines[r];
    const t = line.trim();
    if (t === '') continue;
    let d = depth;
    if (t[0] === '}' || t[0] === ')') d--;
    b.setLine(r, makeIndent(Math.max(d, 0) * sw, ts, ed.o.expandtab) + t);
    depth += braceDelta(line);
    if (depth < 0) depth = 0;
  }
  ed.row = r1;
  ed.col = firstNonBlank(b.lines[r1]);
  ed.updateWant();
  const n = r2 - r1 + 1;
  if (n > ed.o.report) ed.setMsg(`${n} lines indented `);
}

function braceDelta(line) {
  let d = 0;
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '\\') i++;
      else if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'") q = c;
    else if (c === '/' && line[i + 1] === '/') break;
    else if (c === '{' || c === '(') d++;
    else if (c === '}' || c === ')') d--;
  }
  return d;
}

// ---- 붙이기 ----
export function doPut(ed, o) {
  const b = ed.b;
  const regName = o.reg;
  const c = ed.regs.get(regName);
  if (!c || (c.lines.length === 1 && c.lines[0] === '' && c.type !== 'line')) {
    ed.setErr(`E353: Nothing in register ${regName || '"'}`);
    return false;
  }
  const count = o.count || 1;
  const L = b.lines;
  if (c.type === 'line') {
    let lines = [];
    for (let i = 0; i < count; i++) lines = lines.concat(c.lines);
    if (o.indent) {
      const cur = indentWidth(WSRE.exec(L[ed.row])[0], ed.o.tabstop);
      const first = indentWidth(WSRE.exec(lines.find((l) => l.trim() !== '') || '')[0], ed.o.tabstop);
      const delta = cur - first;
      lines = lines.map((l) => (l.trim() === '' ? l : makeIndent(Math.max(0, indentWidth(WSRE.exec(l)[0], ed.o.tabstop) + delta), ed.o.tabstop, ed.o.expandtab) + l.trimStart()));
    }
    const at = o.before ? ed.row : ed.row + 1;
    b.insertLines(at, lines);
    const first = at;
    if (o.gcursor) {
      const row = first + lines.length;
      ed.row = Math.min(row, b.lines.length - 1);
      ed.col = 0;
    } else {
      ed.row = first;
      ed.col = firstNonBlank(b.lines[first]);
    }
    ed.report(lines.length);
    ed.clamp();
    ed.updateWant();
    return true;
  }
  if (c.type === 'block') {
    const ts = ed.o.tabstop;
    const line0 = L[ed.row];
    const vc = vcolOf(line0, ed.col, ts) + (o.before || line0 === '' ? 0 : cw(line0[ed.col] || ' ', 0, ts) );
    const w = c.width || Math.max(...c.lines.map((x) => x.length));
    for (let i = 0; i < c.lines.length; i++) {
      const r = ed.row + i;
      if (r >= b.lines.length) b.insertLines(b.lines.length, ['']);
      let l = b.lines[r];
      let lw = vcolOf(l, l.length, ts);
      if (lw < vc) l += ' '.repeat(vc - lw);
      const k = colAtVcol(l, vc, ts);
      let piece = '';
      for (let t = 0; t < count; t++) piece += c.lines[i].padEnd(w, ' ');
      const rest = l.slice(k);
      if (rest === '') piece = piece.replace(/ +$/, '');
      b.setLine(r, l.slice(0, k) + piece + rest);
    }
    ed.col = colAtVcol(b.lines[ed.row], vc, ts);
    ed.clamp();
    ed.updateWant();
    ed.report(0);
    return true;
  }
  // 문자 단위
  let text = c.lines.join('\n');
  let full = '';
  for (let i = 0; i < count; i++) full += text;
  const line = L[ed.row];
  const ip = line === '' ? 0 : o.before ? ed.col : ed.col + 1;
  const head = line.slice(0, ip);
  const tail = line.slice(ip);
  const parts = full.split('\n');
  if (parts.length === 1) {
    b.setLine(ed.row, head + full + tail);
    const endc = ip + full.length;
    ed.col = o.gcursor ? endc : Math.max(endc - 1, 0);
    if (o.gcursor && endc >= (head + full + tail).length) ed.col = endc;
    if (ed.mode === 'normal') ed.clamp();
    ed.updateWant();
    b.marks['['] = { row: ed.row, col: ip };
    return true;
  }
  const newLines = [head + parts[0], ...parts.slice(1, -1), parts[parts.length - 1] + tail];
  b.setLine(ed.row, newLines[0]);
  b.insertLines(ed.row + 1, newLines.slice(1));
  if (o.gcursor) {
    ed.row = ed.row + newLines.length - 1;
    ed.col = parts[parts.length - 1].length;
  } else ed.col = ip;
  ed.report(newLines.length - 1);
  ed.clamp();
  ed.updateWant();
  return true;
}

// ---- 줄 결합 ----
export function joinLines(ed, row, count, spaces) {
  const b = ed.b;
  const L = b.lines;
  if (row + count - 1 > L.length - 1) {
    if (count <= 2) return false;
    count = L.length - row;
  }
  if (count < 2) return false;
  let res = L[row];
  let col = 0;
  for (let i = 1; i < count; i++) {
    let next = L[row + i];
    if (!spaces) {
      col = res.length;
      res += next;
      continue;
    }
    next = next.replace(/^[ \t]+/, '');
    let add = 0;
    if (next !== '' && next[0] !== ')' && res !== '' && res[res.length - 1] !== '\t') {
      let e1 = res[res.length - 1];
      const e2 = res[res.length - 2];
      if (e1 === ' ') e1 = e2;
      else add++;
      if (ed.o.joinspaces && (e1 === '.' || e1 === '?' || e1 === '!')) add++;
    }
    col = res.length;
    if (res[res.length - 1] === ' ' && add === 0 && next === '') col = res.length - 1;
    res += ' '.repeat(add) + next;
  }
  b.setLine(row, res);
  b.deleteLines(row + 1, count - 1);
  ed.row = row;
  ed.col = col;
  ed.clamp();
  ed.updateWant();
  ed.report(-(count - 1));
  return true;
}

// ---- 숫자 증감 ----
export function incNumber(ed, delta, rowArg, colArg) {
  const b = ed.b;
  const row = rowArg ?? ed.row;
  const line = b.lines[row];
  const col0 = colArg ?? ed.col;
  const nf = ed.o.nrformats.split(',');
  const re = /0[xX][0-9a-fA-F]+|0[bB][01]+|\d+/g;
  let m;
  let hit = null;
  while ((m = re.exec(line))) {
    const kindHex = /^0[xX]/.test(m[0]);
    const kindBin = /^0[bB]/.test(m[0]);
    let text = m[0];
    let start = m.index;
    if ((kindHex && !nf.includes('hex')) || (kindBin && !nf.includes('bin'))) {
      // 일반 십진수로 다시 본다
      text = '0';
      re.lastIndex = m.index + 1;
    }
    if (start + text.length > col0) {
      hit = { start, text };
      break;
    }
  }
  if (!hit) return false;
  let { start, text } = hit;
  let repl;
  if (/^0[xX]/.test(text)) {
    const digits = text.slice(2);
    const upper = /[A-F]/.test(digits) && !/[a-f]/.test(digits);
    let v = BigInt('0x' + digits) + BigInt(delta);
    if (v < 0n) v += 1n << 64n;
    let s = v.toString(16);
    if (upper) s = s.toUpperCase();
    repl = text.slice(0, 2) + s.padStart(digits.length, '0');
  } else if (/^0[bB]/.test(text)) {
    const digits = text.slice(2);
    let v = BigInt('0b' + digits) + BigInt(delta);
    if (v < 0n) v += 1n << 64n;
    repl = text.slice(0, 2) + v.toString(2).padStart(digits.length, '0');
  } else if (nf.includes('octal') && /^0[0-7]+$/.test(text)) {
    let v = parseInt(text, 8) + delta;
    if (v < 0) v = 0;
    repl = v.toString(8).padStart(text.length, '0');
  } else {
    let neg = start > 0 && line[start - 1] === '-';
    let v = BigInt(text) * (neg ? -1n : 1n) + BigInt(delta);
    const lead = text.length > 1 && text[0] === '0';
    let s = (v < 0n ? -v : v).toString();
    if (lead) s = s.padStart(text.length, '0');
    repl = (v < 0n ? '-' : '') + s;
    if (neg) {
      start -= 1;
      text = '-' + text;
    }
  }
  b.setLine(row, line.slice(0, start) + repl + line.slice(start + text.length));
  ed.row = row;
  ed.col = start + repl.length - 1;
  ed.clamp();
  ed.updateWant();
  return true;
}
