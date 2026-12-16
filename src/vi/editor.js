// vi/vim 편집기 코어. createEditor(opts) -> editor
// 키 하나씩 받아 동기로 처리하고, io.run 이 필요한 ex 명령만 Promise 를 돌려준다.
import { Buf } from './buffer.js';
import { Registers } from './registers.js';
import { defaultsFor } from './options.js';
import { Abort, normKey, isThen, firstNonBlank, vcolEnd, byteLen, eachSeq, tokenize, keyToChar } from './util.js';
import { openMsg, agoText, HIT_ENTER, tr, fileInfo } from './messages.js';
import { normalKey } from './normal.js';
import { insertKey } from './insert.js';
import { cmdlineKey, confirmKey } from './cmdline.js';
import { exec as exExec } from './ex.js';
import { renderFrame, fixView } from './screen.js';

class Editor {
  constructor(opts = {}) {
    this.flavor = opts.flavor || { kind: 'vim', version: '9.0', showmode: true, ruler: true, compatible: false, name: 'vim' };
    this.io = opts.io || {};
    this.now = opts.now || (() => Date.now());
    this.o = defaultsFor(this.flavor);
    this.size = { rows: 24, cols: 80 };
    this.view = { top: 0, bot: 0, h: 22, w: 80 };
    this.regs = new Registers(this);
    this.bufs = [];
    this.fmarks = {};
    this.mode = 'normal';
    this.vis = null;
    this.pend = [];
    this.cl = null;
    this.ins = null;
    this.hit = null;
    this.msg = null;
    this.restoreInsert = false;
    this.lastSearch = null;
    this.lastSub = null;
    this.lastFind = null;
    this.lastInsert = null;
    this.lastCmdline = null;
    this.hlOff = false;
    this.last = null;
    this.dotRec = null;
    this.rec = null;
    this.lastMacro = null;
    this.nested = 0;
    this.inDot = false;
    this.noRec = 0;
    this.beeped = false;
    this.quit = false;
    this.want = 0;
    this.row = 0;
    this.col = 0;
    this.history = { ':': [], '/': [] };
    this.lastVis = null;
    this.altName = null;
    this.exitCode = 0;
    this.uTime = 0;
    this.intro = !!opts.startupScreen && !opts.filename;
    this.readyP = undefined;

    const b = new Buf(opts.filename || null, opts.text || '', { readonly: !!opts.readonly, isNew: !!opts.isNew, id: 1 });
    this.nextBufId = 2;
    this.origText = opts.text || '';
    this.attach(b);
    this.o.readonly = !!opts.readonly;
    this.bufs.push(b);
    this.b = b;
    if (opts.filename) {
      if (opts.isNew) this.setMsg(openMsg(this, opts.filename, 0, 0, { isNew: true }));
      else this.setMsg(openMsg(this, opts.filename, b.empty ? 0 : b.lines.length, byteLen(b.text()), { readonly: !!opts.readonly, noeol: b.noeol }));
    }
    const cmds = opts.initCommands || [];
    if (cmds.length) {
      const r = eachSeq(cmds, (c) => this.ex(c));
      if (isThen(r)) this.readyP = r.catch((e) => {
        if (!(e instanceof Abort)) throw e;
      });
    }
    fixView(this);
  }

  attach(b) {
    b.guard = (bb) => this.guardMod(bb);
    b.getCursor = () => ({ row: this.row, col: this.col });
  }

  guardMod(b) {
    if (!this.o.modifiable) {
      this.setErr("E21: Cannot make changes, 'modifiable' is off");
      return false;
    }
    if (b.readonly && !b.warnedRO) {
      b.warnedRO = true;
      this.setWarn(tr(this, 'W10: Warning: Changing a readonly file', 'Warning: Changing a readonly file'));
    }
    return true;
  }

  get lines() {
    return this.b.lines;
  }

  // ---- 메시지 ----
  setMsg(text) {
    this.msg = { text, kind: 'info' };
    this.hit = null;
  }
  setErr(text) {
    this.msg = { text, kind: 'error' };
    this.hit = null;
    this.beeped = true;
  }
  setWarn(text) {
    this.msg = { text, kind: 'warn' };
    this.hit = null;
  }
  clearMsg() {
    this.msg = null;
  }
  fail(text) {
    if (text) this.setErr(text);
    else this.beep();
    return null;
  }
  beep() {
    this.beeped = true;
  }
  // 여러 줄 출력: 한 줄이면 명령줄에, 여러 줄이면 Press ENTER 프롬프트
  showLines(lines) {
    if (lines.length === 1 && lines[0].length < this.size.cols) {
      this.setMsg(lines[0]);
      return;
    }
    this.msg = null;
    this.hit = { lines };
  }
  // :print 류 출력. :g 안에서는 모아 두었다가 한 번에 보여준다
  showOut(lines) {
    if (this.inGlobal && this.gOut) {
      this.gOut.push(...lines);
      return;
    }
    this.showLines(lines.length === 1 ? lines : [':' + this.lastCmdline, ...lines]);
  }
  message() {
    if (this.hit) return this.hit.lines.join('\n');
    return this.msg ? this.msg.text : '';
  }
  // 줄 수 변화 보고(report 보다 클 때만)
  report(delta, what) {
    const n = Math.abs(delta);
    if (n <= this.o.report) return;
    if (what) this.setMsg(what);
    else if (delta > 0) this.setMsg(n === 1 ? '1 more line' : `${n} more lines`);
    else this.setMsg(n === 1 ? '1 line less' : `${n} fewer lines`);
  }

  // ---- 커서 ----
  clamp() {
    const L = this.b.lines;
    if (this.row > L.length - 1) this.row = L.length - 1;
    if (this.row < 0) this.row = 0;
    const len = L[this.row].length;
    const max = this.mode === 'insert' || this.mode === 'replace' || this.restoreInsert || (this.mode === 'visual' && false) ? len : Math.max(len - 1, 0);
    if (this.col > max) this.col = max;
    if (this.col < 0) this.col = 0;
  }
  setPos(row, col) {
    this.row = row;
    this.col = col;
    this.clamp();
    this.updateWant();
  }
  updateWant() {
    this.want = vcolEnd(this.b.lines[this.row], this.col, this.o.tabstop, this.o.list);
  }
  pos() {
    return { row: this.row, col: this.col };
  }
  pushJump() {
    const b = this.b;
    b.marks["'"] = { row: this.row, col: this.col };
    b.jumps = b.jumps.filter((p) => p.row !== this.row);
    b.jumps.push({ row: this.row, col: this.col });
    if (b.jumps.length > 100) b.jumps.shift();
    b.jumpIdx = b.jumps.length;
  }

  // ---- undo ----
  commit() {
    const b = this.b;
    const was = b.dirty;
    if (b.commit(this.now())) {
      this.clamp();
      b.marks['.'] = { row: this.row, col: this.col };
      const last = b.changes[b.changes.length - 1];
      if (!last || last.row !== this.row) b.changes.push({ row: this.row, col: this.col });
      b.chIdx = b.changes.length;
    }
    return was;
  }

  undoMsg(info, dirWord) {
    const d = info.oldCount - info.newCount;
    let desc;
    if (d === -1) desc = '1 more line';
    else if (d < 0) desc = `${-d} more lines`;
    else if (d === 1) desc = '1 line less';
    else if (d > 1) desc = `${d} fewer lines`;
    else desc = info.newCount === 1 ? '1 change' : `${info.newCount} changes`;
    return `${desc}; ${dirWord} #${info.seq}  ${agoText(this.now(), info.time)}`;
  }

  undoStep(dir, n) {
    const b = this.b;
    let info = null;
    let old = 0;
    let nw = 0;
    for (let i = 0; i < n; i++) {
      const s = b.step(dir);
      if (!s) {
        if (!info) {
          this.setErr(dir < 0 ? 'Already at oldest change' : 'Already at newest change');
          return;
        }
        break;
      }
      info = s;
      old += s.oldCount;
      nw += s.newCount;
    }
    info = { ...info, oldCount: old, newCount: nw };
    this.row = Math.min(info.row, b.lines.length - 1);
    if (info.before && info.before.row === this.row) this.col = info.before.col;
    else this.col = firstNonBlank(b.lines[this.row]);
    this.clamp();
    this.updateWant();
    if (this.flavor.kind !== 'vi') this.setMsg(this.undoMsg(info, dir < 0 ? 'before' : 'after'));
    else this.clearMsg();
  }

  undo(n) {
    const b = this.b;
    if (this.flavor.kind === 'vi') {
      if (b.u.viUndone) {
        this.undoStep(1, 1);
        b.u.viUndone = false;
      } else if (b.u.cur === 0) this.setErr('Already at oldest change');
      else {
        this.undoStep(-1, 1);
        b.u.viUndone = true;
      }
      return;
    }
    this.undoStep(-1, n);
  }

  redo(n) {
    if (this.flavor.kind === 'vi') return this.beep();
    this.undoStep(1, n);
  }

  lineUndo() {
    const b = this.b;
    const ul = b.uLine;
    if (!ul || ul.row >= b.lines.length) return this.beep();
    const cur = b.lines[ul.row];
    b.setLine(ul.row, ul.text);
    b.uLine = { row: ul.row, text: cur };
    this.row = ul.row;
    this.col = 0;
    this.clamp();
    this.updateWant();
  }

  // ---- 키 처리 ----
  async key(name, size) {
    if (size) this.size = size;
    if (this.readyP) {
      await this.readyP;
      this.readyP = undefined;
    }
    const r = this.feed(normKey(name));
    if (isThen(r)) await r;
    return this.quit;
  }

  feed(k) {
    this.intro = false;
    if (this.rec && !this.noRec && !this.nested) this.rec.keys.push(k);
    let r;
    try {
      r = this.dispatch(k);
    } catch (e) {
      if (!(e instanceof Abort)) throw e;
    }
    if (isThen(r)) {
      return r.then(
        () => this.finish(),
        (e) => {
          if (!(e instanceof Abort)) throw e;
          this.finish();
        }
      );
    }
    this.finish();
    return undefined;
  }

  dispatch(k) {
    if (this.hit) {
      const h = this.hit;
      if (k === 'Enter' || k === ' ' || k === 'Escape' || k === 'Ctrl-c' || k === 'Ctrl-j') {
        this.hit = null;
        return undefined;
      }
      this.hit = null;
      if (h.keep) return undefined;
    }
    switch (this.mode) {
      case 'insert':
      case 'replace':
        return insertKey(this, k);
      case 'cmdline':
        return cmdlineKey(this, k);
      case 'confirm':
        return confirmKey(this, k);
      default:
        return normalKey(this, k);
    }
  }

  finish() {
    if (this.nested) return;
    if (this.mode === 'normal' || this.mode === 'visual') {
      if (!this.pend.length) this.commit();
    }
    if (this.restoreInsert && this.mode === 'normal' && !this.pend.length && !this.hit) {
      if (this.ctrlOSkip) this.ctrlOSkip = false;
      else {
        this.restoreInsert = false;
        this.mode = 'insert';
      }
    }
    if (this.mode === 'normal') this.clamp();
    fixView(this);
  }

  // 키 목록 실행(매크로, :normal, 점 반복). Promise 를 돌려줄 수 있다
  feedKeys(keys, o = {}) {
    const prevNoRec = this.noRec;
    this.noRec++;
    const abortOnBeep = !!o.abortOnBeep;
    let stop = false;
    this.macroAborted = false;
    const done = () => {
      this.noRec = prevNoRec;
      this.macroAborted = stop;
    };
    const r = eachSeq(keys, (k) => {
      if (stop) return undefined;
      this.beeped = false;
      const x = this.feed(k);
      const after = () => {
        if (abortOnBeep && this.beeped) stop = true;
      };
      if (isThen(x)) return x.then(after);
      after();
      return undefined;
    });
    if (isThen(r)) return r.then(done, (e) => {
      done();
      throw e;
    });
    done();
    return undefined;
  }

  // :normal 끝: 미완성 명령 정리
  normalEnd() {
    if (this.mode === 'insert' || this.mode === 'replace') this.feed('Escape');
    if (this.mode === 'cmdline') {
      this.cl = null;
      this.mode = 'normal';
    }
    if (this.mode === 'confirm') this.mode = 'normal';
    if (this.mode === 'visual') this.feed('Escape');
    this.pend = [];
  }

  ex(line) {
    return exExec(this, line);
  }

  macroKeys(reg) {
    const c = this.regs.get(reg);
    if (!c) return null;
    let text = c.lines.join('\n');
    if (c.type === 'line') text += '\n';
    return tokenize(text);
  }

  // ---- 외부 조회용 ----
  frame(rows, cols) {
    if (rows && cols) this.size = { rows, cols };
    fixView(this);
    return renderFrame(this);
  }
  text() {
    return this.b.text();
  }
  cursor() {
    return { row: this.row, col: this.col };
  }
  modeName() {
    if (this.mode === 'visual') return 'visual' + (this.vis.type === 'V' ? '-line' : this.vis.type === 'b' ? '-block' : '');
    return this.mode;
  }
}

export function createEditor(opts) {
  return new Editor(opts);
}
