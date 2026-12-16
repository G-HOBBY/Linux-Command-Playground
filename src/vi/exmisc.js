// Ex 명령 보조: 버퍼 목록, 출력, 정렬 맞춤, undo 이동, :normal 등
import { tr } from './messages.js';
import { firstNonBlank, tokenize, isThen, eachSeq } from './util.js';
import { helpText } from './exhelp.js';
import { parseRange, bufName, switchBuffer, showFileInfo } from './ex.js';

export function bufList(ed) {
  return ed.bufs.map((b, i) => {
    const cur = b === ed.b;
    const alt = !cur && b === ed.altBuf;
    const flags = `${String(b.id).padStart(3)} ${cur ? '%' : alt ? '#' : ' '}${cur ? 'a' : 'h'} ${b.readonly ? '=' : ' '}${b.modified ? '+' : ' '}`;
    const nm = `"${bufName(ed, b)}"`;
    const row = cur ? ed.row : b.lastPos ? b.lastPos.row : 0;
    return `${flags} ${nm.padEnd(30)}line ${row + 1}`;
  });
}

export function gotoBuf(ed, c, nb) {
  if (!nb) return;
  if (nb === ed.b) return;
  if (ed.b.modified && !c.bang && !ed.o.hidden) return ed.fail(tr(ed, 'E37: No write since last change (add ! to override)', 'No write since last change (:quit! overrides)'));
  switchBuffer(ed, nb);
  showFileInfo(ed);
}

export function lineRange(c) {
  return [c.line1, c.line2];
}

export function takeRegCount(ed, arg, line2) {
  let reg = null;
  let count = null;
  let a = arg.trim();
  const m = /^([^\d\s]\s*)?(\d+)?$/.exec(a);
  if (a !== '' && !m) return { err: 'E488: Trailing characters: ' + a };
  if (m && m[1]) reg = m[1].trim();
  if (m && m[2]) count = parseInt(m[2], 10);
  return { reg, count };
}

export function printLines(ed, c, mode) {
  const L = ed.b.lines;
  let l1 = c.line1;
  let l2 = c.line2;
  const m = /^(\d+)$/.exec(c.arg.trim());
  if (m) {
    l1 = l2;
    l2 = Math.min(L.length, l1 + parseInt(m[1], 10) - 1);
  }
  const out = [];
  for (let r = l1; r <= l2; r++) {
    let t = L[r - 1];
    if (mode === 'list') t = t.replace(/\t/g, '^I') + '$';
    if (mode === 'number') t = String(r).padStart(3) + ' ' + t;
    out.push(t);
  }
  ed.row = l2 - 1;
  ed.col = firstNonBlank(L[ed.row]);
  ed.updateWant();
  ed.showOut(out);
}
export function alignCmd(ed, c) {
  const b = ed.b;
  const width = parseInt(c.arg, 10) || (ed.o.textwidth || 80);
  for (let r = c.line1 - 1; r <= c.line2 - 1; r++) {
    const t = b.lines[r].trim();
    if (c.full === 'left') b.setLine(r, ' '.repeat(parseInt(c.arg, 10) || 0) + t);
    else if (c.full === 'right') b.setLine(r, ' '.repeat(Math.max(0, width - t.length)) + t);
    else b.setLine(r, ' '.repeat(Math.max(0, Math.floor((width - t.length) / 2))) + t);
  }
  ed.row = c.line2 - 1;
  return undefined;
}

export function evalAddr(ed, arg) {
  const t = arg.trim();
  if (t === '') {
    ed.setErr('E14: Invalid address');
    return null;
  }
  const rg = parseRange(ed, t);
  if (rg.rest.trim() !== '' || rg.count === 0) {
    ed.setErr('E14: Invalid address');
    return null;
  }
  const a = rg.addrs[rg.count >= 2 ? 1 : 0];
  if (a < 0 || a > ed.b.lines.length) {
    ed.setErr(tr(ed, 'E16: Invalid range'));
    return null;
  }
  return a;
}

export function showMarks(ed) {
  const out = ['mark line  col file/text'];
  const b = ed.b;
  for (const k of Object.keys(b.marks).sort()) {
    const p = b.marks[k];
    out.push(` ${k} ${String(p.row + 1).padStart(6)} ${String(p.col).padStart(4)} ${b.lines[p.row] || ''}`);
  }
  ed.showLines([':marks', ...out]);
}

export function undoTo(ed, n) {
  const b = ed.b;
  ed.commit();
  const u = b.u;
  const idx = u.states.findIndex((s) => s.seq === n);
  if (idx < 0) return ed.fail(`E830: Undo number ${n} not found`);
  while (u.cur > idx) b.step(-1);
  while (u.cur < idx) b.step(1);
  ed.setPos(Math.min(ed.row, b.lines.length - 1), 0);
  return undefined;
}

export function earlierLater(ed, dir, a) {
  ed.commit();
  const m = /^(\d*)([smhdf]?)$/.exec(a);
  if (!m) return ed.fail('E475: Invalid argument: ' + a);
  const n = m[1] === '' ? 1 : parseInt(m[1], 10);
  const unit = m[2];
  if (!unit) {
    ed.undoStep(dir, n);
    return undefined;
  }
  if (unit === 'f') {
    ed.undoStep(dir, n);
    return undefined;
  }
  const mult = { s: 1, m: 60, h: 3600, d: 86400 }[unit] * 1000;
  const b = ed.b;
  const target = dir < 0 ? ed.now() - n * mult : ed.now() + n * mult;
  const u = b.u;
  let idx = u.cur;
  if (dir < 0) {
    while (idx > 0 && u.states[idx].time > target) idx--;
  } else {
    while (idx < u.states.length - 1 && u.states[idx + 1].time <= target) idx++;
  }
  while (u.cur > idx) b.step(-1);
  while (u.cur < idx) b.step(1);
  ed.setPos(Math.min(ed.row, b.lines.length - 1), 0);
  return undefined;
}

export function helpCmd(ed, topic) {
  if (ed.flavor.kind === 'vi') return ed.fail(`${'help'}: Not an editor command`);
  const lines = helpText(ed, topic);
  if (!lines) return ed.fail(`E149: Sorry, no help for ${topic}`);
  ed.hit = { lines: [':help' + (topic ? ' ' + topic : ''), ...lines] };
  return undefined;
}

export function normalCmd(ed, c) {
  const raw = c.raw.replace(/^ /, '');
  if (raw === '') return ed.fail('E471: Argument required');
  if ((ed.normalDepth || 0) >= 20) return ed.fail('E192: Recursive use of :normal too deep');
  const keys = tokenize(raw);
  ed.normalDepth = (ed.normalDepth || 0) + 1;
  ed.nested++;
  const done = () => {
    ed.nested--;
    ed.normalDepth--;
  };
  const savedMode = ed.mode;
  const runOne = () => {
    const r = ed.feedKeys(keys, {});
    const fin = () => ed.normalEnd();
    if (isThen(r)) return r.then(fin);
    fin();
    return undefined;
  };
  let r;
  try {
    if (c.given) {
      const marks = [];
      for (let l = c.line1; l <= c.line2; l++) {
        const o = { row: l - 1, col: 0 };
        ed.b.track.add(o);
        marks.push(o);
      }
      r = eachSeq(marks, (o) => {
        ed.b.track.delete(o);
        if (o.row < 0 || o.row >= ed.b.lines.length) return undefined;
        ed.row = o.row;
        ed.col = 0;
        ed.mode = 'normal';
        return runOne();
      });
      const cleanup = () => {
        for (const o of marks) ed.b.track.delete(o);
      };
      if (isThen(r)) return r.then(() => (cleanup(), done()), (e) => (cleanup(), done(), Promise.reject(e)));
      cleanup();
    } else r = runOne();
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
}
