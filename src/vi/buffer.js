// 버퍼: 줄 배열 + 마크 + undo 상태 목록
// undo 는 변경 단위마다 줄 배열 전체를 저장하는 단순 스택(순번 포함)이다.
import { Abort } from './util.js';



export class Buf {
  constructor(name, text, o = {}) {
    this.id = o.id || 0;
    this.name = name;
    this.readonly = !!o.readonly;
    this.isNew = !!o.isNew;
    this.marks = {};
    this.jumps = [];
    this.jumpIdx = 0;
    this.changes = [];
    this.chIdx = 0;
    this.track = new Set();
    this.guard = null;
    this.getCursor = () => ({ row: 0, col: 0 });
    this.dirty = false;
    this.tick = 0;
    this.curBefore = null;
    this.uLine = null;
    this.warnedRO = false;
    this.load(text);
  }

  load(text) {
    if (text === '' || text == null) {
      this.lines = [''];
      this.empty = true;
      this.noeol = false;
    } else {
      this.noeol = !text.endsWith('\n');
      const t = this.noeol ? text : text.slice(0, -1);
      this.lines = t.split('\n');
      this.empty = false;
    }
    this.dirty = false;
    this.u = { states: [{ lines: this.lines.slice(), seq: 0, time: 0, before: null, empty: this.empty }], cur: 0, saved: 0, seqLast: 0, viUndone: false };
    this.uLine = null;
  }

  text() {
    return this.empty ? '' : this.lines.join('\n') + '\n';
  }

  get modified() {
    return this.dirty || this.u.cur !== this.u.saved;
  }

  markSaved() {
    this.u.saved = this.u.cur;
    this.dirty = false;
  }

  pre() {
    if (this.guard && !this.guard(this)) throw new Abort();
    if (!this.dirty) this.curBefore = this.getCursor();
    this.dirty = true;
    this.tick++;
    this.empty = false;
  }

  forPos(fn) {
    for (const k of Object.keys(this.marks)) fn(this.marks[k]);
    for (const p of this.jumps) fn(p);
    for (const p of this.changes) fn(p);
    for (const p of this.track) fn(p);
  }

  setLine(r, s) {
    if (this.lines[r] === s) return;
    this.pre();
    if (!this.uLine || this.uLine.row !== r) this.uLine = { row: r, text: this.lines[r] };
    this.lines[r] = s;
  }

  insertLines(at, arr) {
    if (!arr.length) return;
    this.pre();
    this.uLine = null;
    this.lines.splice(at, 0, ...arr);
    const n = arr.length;
    this.forPos((p) => {
      if (p.row >= at) p.row += n;
    });
  }

  deleteLines(at, n) {
    if (n <= 0) return;
    this.pre();
    this.uLine = null;
    this.lines.splice(at, n);
    if (this.lines.length === 0) {
      this.lines = [''];
      this.empty = true;
    }
    this.forPos((p) => {
      if (p.row >= at + n) p.row -= n;
      else if (p.row >= at) p.row = -1;
    });
    for (const k of Object.keys(this.marks)) if (this.marks[k].row < 0) delete this.marks[k];
    this.jumps = this.jumps.filter((p) => p.row >= 0);
    this.changes = this.changes.filter((p) => p.row >= 0);
    for (const p of [...this.track]) if (p.row < 0) this.track.delete(p);
  }

  // 전체 교체(필터, :e! 등). 마크는 유지한다
  replaceAll(arr) {
    this.pre();
    this.uLine = null;
    this.lines = arr.length ? arr.slice() : [''];
    this.empty = arr.length === 0;
  }

  // 변경을 undo 상태로 확정한다. 변경이 없으면 false
  commit(time) {
    if (!this.dirty) return false;
    const u = this.u;
    u.states.length = u.cur + 1;
    if (u.saved > u.cur) u.saved = -1;
    u.seqLast += 1;
    u.states.push({ lines: this.lines.slice(), seq: u.seqLast, time, before: this.curBefore, empty: this.empty });
    u.cur = u.states.length - 1;
    this.dirty = false;
    u.viUndone = false;
    return true;
  }

  // undo/redo 한 단계. dir -1 undo, +1 redo. 돌려주는 값은 메시지 재료
  step(dir) {
    const u = this.u;
    const from = u.states[u.cur];
    const to = u.states[u.cur + dir];
    if (!to) return null;
    const a = from.lines;
    const b = to.lines;
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let s = 0;
    while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const oldCount = a.length - p - s;
    const newCount = b.length - p - s;
    const moved = dir < 0 ? from : to;
    u.cur += dir;
    this.lines = to.lines.slice();
    this.empty = to.empty;
    this.dirty = false;
    this.tick++;
    this.uLine = null;
    const before = moved.before;
    let row = newCount === 0 ? Math.max(p - 1, 0) : p;
    row = Math.min(row, this.lines.length - 1);
    // 마크는 줄 수 변화에 맞춰 보정하지 않고 범위 안으로만 자른다
    this.forPos((q) => {
      if (q.row > this.lines.length - 1) q.row = this.lines.length - 1;
    });
    return { oldCount, newCount, row, before, seq: moved.seq, time: moved.time };
  }
}
