import { FAST, rand } from './pace.js';
import { columns } from './commands/util.js';
import { Interrupt } from './shell.js';

const ANSI = /\x1b\[([0-9;]*)([a-zA-Z])/g;

function toNodes(text) {
  const frag = document.createDocumentFragment();
  let cls = [];
  let last = 0;
  const push = (s) => {
    if (!s) return;
    if (!cls.length) frag.append(s);
    else {
      const sp = document.createElement('span');
      sp.className = cls.join(' ');
      sp.textContent = s;
      frag.append(sp);
    }
  };
  for (const m of text.matchAll(ANSI)) {
    push(text.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[2] !== 'm') continue;
    cls = [];
    for (const code of (m[1] || '0').split(';')) {
      if (code === '1' || code === '01') cls.push('b');
      else if (code === '7') cls.push('rv');
      else if (code === '4') cls.push('ul');
      else if (/^3[0-7]$/.test(code)) cls.push('c' + code);
    }
  }
  push(text.slice(last));
  return frag;
}

const PLAIN = new Set(["Escape", "Enter", "Backspace", "Tab", "Delete", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown", "Insert"]);

function keyName(e) {
  if (e.isComposing || e.key === "Process") return null;
  if (e.ctrlKey && !e.altKey && e.key.length === 1) return "Ctrl-" + e.key.toLowerCase();
  if (e.altKey || e.metaKey) return null;
  if (PLAIN.has(e.key)) return e.key;
  return e.key.length === 1 ? e.key : null;
}

export class Terminal {
  constructor({ screen, out, ps1, input }) {
    this.screen = screen;
    this.outEl = out;
    this.ps1 = ps1;
    this.input = input;
    this.shell = null;
    this.asking = null;
    this.histPos = 0;
    this.draft = '';
    this.lastTab = null;
    this.busy = false;
    this.q = [];
    this.pace = null;
    this.instant = /[?&]fast=1/.test(location.search);
    this.cols = 80;
    this.measure();
    new ResizeObserver(() => this.measure()).observe(this.screen);
    this.screen.addEventListener('mouseup', () => {
      if (!getSelection().toString()) this.input.focus();
    });
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      const a = document.activeElement;
      if (a === this.input || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      if (!this.shell || this.screen.classList.contains('fullscreen')) return;
      this.input.focus();
      this.onKey(e);
    });
  }

  measure() {
    const probe = document.createElement('span');
    probe.textContent = 'M'.repeat(20);
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    this.outEl.append(probe);
    const w = probe.getBoundingClientRect().width / 20;
    probe.remove();
    const avail = this.outEl.clientWidth;
    if (w > 0 && avail > 0) this.cols = Math.max(20, Math.floor(avail / w));
  }

  attach(shell) {
    if (this.asking) {
      const { reject } = this.asking;
      this.asking = null;
      reject(new Interrupt());
    }
    this.shell = shell;
    this.busy = false;
    this.histPos = shell.state.history.length;
    this.draft = '';
    this.lastTab = null;
    this.showPrompt();
  }

  showPrompt() {
    this.ps1.textContent = this.shell.prompt();
    this.input.value = '';
    this.input.focus();
    this.scroll();
  }

  append(text) {
    this.outEl.append(toNodes(text));
    this.scroll();
  }

  // 명령 하나가 시작될 때 호출한다. null이면 즉시 출력.
  setPace(p) {
    this.pace = this.instant ? null : p;
    this.leadDone = false;
  }

  print(text) {
    if (this.instant || (!this.pace && !this.q.length && text.length < 2000)) {
      this.append(text);
      return;
    }
    const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    let p = this.pace;
    if (!p && lines.length > 30) p = FAST;
    for (const l of lines) {
      let wait = 0;
      if (p && l.endsWith('\n')) {
        wait = rand(p.min, p.max);
        if (p.pause && p.re.test(l) && Math.random() < 0.45) wait += rand(p.pause[0], p.pause[1]);
        if (!this.leadDone) {
          wait += p.lead;
          this.leadDone = true;
        }
      }
      this.q.push({ text: l, wait });
    }
    this.drain();
  }

  drain() {
    if (this.draining) return;
    this.draining = (async () => {
      while (this.q.length) {
        const it = this.q.shift();
        if (it.wait > 0) await new Promise((r) => setTimeout(r, it.wait));
        this.append(it.text);
      }
      this.draining = null;
    })();
  }

  flush() {
    return this.draining ?? Promise.resolve();
  }

  abortOutput() {
    this.q.length = 0;
  }

  clear() {
    this.outEl.textContent = '';
  }

  scroll() {
    this.screen.scrollTop = this.screen.scrollHeight;
  }

  async ask(question) {
    await this.flush();
    this.ps1.textContent = question;
    this.input.value = '';
    this.input.focus();
    return new Promise((resolve, reject) => {
      this.asking = { resolve, reject };
    });
  }

  async onKey(e) {
    if (this.busy && !this.asking && e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      this.abortOutput();
      this.print('^C\n');
      return;
    }
    if ((this.busy && !this.asking) || !this.shell) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = this.input.value;
      this.print(this.ps1.textContent + value + '\n');
      this.lastTab = null;
      if (this.asking) {
        const { resolve } = this.asking;
        this.asking = null;
        this.input.value = '';
        resolve(value);
        return;
      }
      this.busy = true;
      this.input.value = '';
      this.histPos = this.shell.state.history.length + 1;
      try {
        await this.shell.exec(value);
        await this.flush();
      } catch (err) {
        this.print(`${this.shell.sh}: internal error: ${err.message}\n`);
      }
      this.histPos = this.shell.state.history.length;
      this.busy = false;
      this.showPrompt();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.asking) return;
      const h = this.shell.state.history;
      if (this.histPos === h.length) this.draft = this.input.value;
      this.histPos = Math.min(h.length, Math.max(0, this.histPos + (e.key === 'ArrowUp' ? -1 : 1)));
      this.input.value = this.histPos === h.length ? this.draft : h[this.histPos];
    } else if (e.key === 'Tab') {
      if (!this.asking && this.input.value.trim()) {
        e.preventDefault();
        this.complete();
      }
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      this.clear();
    } else if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      this.print(this.ps1.textContent + this.input.value + '^C\n');
      if (this.asking) {
        const { reject } = this.asking;
        this.asking = null;
        reject(new Interrupt());
        return;
      }
      this.showPrompt();
    }
  }

  // 전체 화면 프로그램(vi 등). app: { frame(rows, cols) -> string[], key(name, size) -> true면 종료 }
  runApp(app) {
    return new Promise((resolve) => {
      const view = document.createElement("pre");
      view.className = "app";
      this.screen.append(view);
      this.screen.classList.add("fullscreen");
      const probe = document.createElement("span");
      probe.textContent = "M".repeat(20);
      probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
      view.append(probe);
      const box = probe.getBoundingClientRect();
      probe.remove();
      const cw = box.width / 20 || 8;
      const lh = box.height || 21;
      const size = {
        cols: Math.max(20, Math.floor(this.screen.clientWidth / cw) - 2),
        rows: Math.max(5, Math.floor(this.screen.clientHeight / lh) - 1),
      };
      const draw = () => {
        view.replaceChildren(toNodes(app.frame(size.rows, size.cols).join('\n')));
      };
      const finish = () => {
        document.removeEventListener("keydown", onKey, true);
        view.remove();
        this.screen.classList.remove("fullscreen");
        this.input.focus();
        resolve();
      };
      let queue = Promise.resolve();
      const onKey = (e) => {
        const name = keyName(e);
        if (!name) return;
        e.preventDefault();
        e.stopPropagation();
        queue = queue.then(async () => {
          if (await app.key(name, size)) finish();
          else draw();
        });
      };
      document.addEventListener("keydown", onKey, true);
      draw();
    });
  }

  runLine(line) {
    if (this.busy || this.asking) return;
    this.input.value = line;
    this.input.focus();
    this.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  }

  complete() {
    const value = this.input.value;
    const { cands, head, word } = this.shell.complete(value);
    if (!cands.length) return;
    if (cands.length === 1) {
      this.input.value = head + cands[0];
      return;
    }
    let prefix = cands[0];
    for (const c of cands) while (!c.startsWith(prefix)) prefix = prefix.slice(0, -1);
    if (prefix.length > word.length) {
      const dir = word.slice(0, word.lastIndexOf('/') + 1);
      this.input.value = head + (prefix.startsWith(dir) ? prefix : dir + prefix);
      return;
    }
    if (this.lastTab === value) {
      const names = cands.map((c) => c.trimEnd().replace(/^.*\/(?=.)/, ''));
      this.print(this.ps1.textContent + value + '\n');
      this.print(columns(names.map((n) => ({ text: n, len: n.length })), this.cols));
    }
    this.lastTab = value;
  }
}
