// 명령줄(: / ?) 입력과 검색 실행
import { compile, escapeForVim } from './regex.js';
import { searchMotion } from './motions.js';
import { applyMotion } from './normal.js';
import { subConfirmKey } from './exsub.js';
import { EX_NAMES } from './ex.js';
import { isWordChar, isWhite } from './util.js';
import { SEARCH_BOTTOM, SEARCH_TOP, hasShm, tr } from './messages.js';

export function openCmdline(ed, type, init = '', ctx = null) {
  ed.mode = 'cmdline';
  ed.cl = { type, text: init, pos: init.length, hidx: -1, saved: '', ctx, wait: null, prefix: null };
  ed.clearMsg();
}

function closeCmdline(ed) {
  const ctx = ed.cl && ed.cl.ctx;
  ed.cl = null;
  ed.mode = ctx && ctx.p && ctx.p.visual && ed.vis ? 'visual' : 'normal';
}

export function wordUnderCursor(ed, big) {
  const line = ed.b.lines[ed.row];
  let c = ed.col;
  const isW = big ? (ch) => ch !== undefined && !isWhite(ch) : isWordChar;
  if (!isW(line[c])) {
    let k = c;
    while (k < line.length && !isW(line[k])) k++;
    if (k >= line.length) return null;
    c = k;
  }
  let s = c;
  let e = c;
  while (s > 0 && isW(line[s - 1])) s--;
  while (e < line.length && isW(line[e])) e++;
  return { text: line.slice(s, e), start: s, end: e };
}

function insertAt(cl, s) {
  cl.text = cl.text.slice(0, cl.pos) + s + cl.text.slice(cl.pos);
  cl.pos += s.length;
}

function history(ed, cl, dir, prefixFilter) {
  const h = ed.history[cl.type === ':' ? ':' : '/'];
  if (cl.hidx === -1) {
    cl.saved = cl.text;
    cl.prefix = prefixFilter ? cl.text : '';
  }
  let i = cl.hidx;
  for (;;) {
    i = i === -1 ? (dir < 0 ? h.length - 1 : -1) : i + dir;
    if (i < 0 && dir < 0 && cl.hidx !== -1) return ed.beep();
    if (i >= h.length || i < -1) {
      cl.hidx = -1;
      cl.text = cl.saved;
      cl.pos = cl.text.length;
      return;
    }
    if (i === -1) {
      cl.hidx = -1;
      cl.text = cl.saved;
      cl.pos = cl.text.length;
      return;
    }
    if (h[i].startsWith(cl.prefix)) {
      cl.hidx = i;
      cl.text = h[i];
      cl.pos = cl.text.length;
      return;
    }
  }
}

function complete(ed, cl) {
  if (cl.type !== ':') return;
  const m = /^(\s*[\d.,;%$'<>+\-a-z]*?)([a-zA-Z]+)$/.exec(cl.text.slice(0, cl.pos));
  if (m && !/\s/.test(cl.text.slice(0, cl.pos).trimStart())) {
    const word = m[2];
    const cands = EX_NAMES.filter((n) => n.startsWith(word));
    if (cands.length === 1) {
      cl.text = m[1] + cands[0] + ' ' + cl.text.slice(cl.pos);
      cl.pos = (m[1] + cands[0]).length + 1;
    } else if (cands.length > 1) {
      let p = cands[0];
      for (const c of cands) while (!c.startsWith(p)) p = p.slice(0, -1);
      if (p.length > word.length) {
        cl.text = m[1] + p + cl.text.slice(cl.pos);
        cl.pos = (m[1] + p).length;
      } else ed.showLines([':' + cl.text, cands.join('  ')]);
    }
    return;
  }
  const fm = /(\S*)$/.exec(cl.text.slice(0, cl.pos));
  if (fm && ed.io.listFiles) {
    const part = fm[1];
    const files = ed.io.listFiles() || [];
    const cands = files.filter((f) => f.startsWith(part));
    if (cands.length === 1) {
      const start = cl.pos - part.length;
      cl.text = cl.text.slice(0, start) + cands[0] + cl.text.slice(cl.pos);
      cl.pos = start + cands[0].length;
    } else if (cands.length > 1) {
      let p = cands[0];
      for (const c of cands) while (!c.startsWith(p)) p = p.slice(0, -1);
      if (p.length > part.length) {
        const start = cl.pos - part.length;
        cl.text = cl.text.slice(0, start) + p + cl.text.slice(cl.pos);
        cl.pos = start + p.length;
      }
    }
  }
}

export function cmdlineKey(ed, k) {
  const cl = ed.cl;
  if (cl.wait === 'r') {
    cl.wait = null;
    if (k === 'Ctrl-w' || k === 'Ctrl-a') {
      const w = wordUnderCursor(ed, k === 'Ctrl-a');
      if (w) insertAt(cl, w.text);
      return;
    }
    if (k === 'Ctrl-r' || k === 'Ctrl-o' || k === 'Ctrl-p') {
      cl.wait = 'r';
      return;
    }
    const c = ed.regs.get(k);
    if (c) insertAt(cl, c.lines.join('\r'));
    return;
  }
  if (cl.wait === 'v') {
    cl.wait = null;
    if (k === 'Escape') return insertAt(cl, '\x1b');
    if (k === 'Enter') return insertAt(cl, '\r');
    if (k === 'Tab') return insertAt(cl, '\t');
    if (k.length === 1) insertAt(cl, k);
    return;
  }
  switch (k) {
    case 'Escape':
    case 'Ctrl-c':
      closeCmdline(ed);
      if (ed.restoreInsert) ed.ctrlOSkip = false;
      return;
    case 'Enter':
    case 'Ctrl-j':
      return execute(ed);
    case 'Backspace':
    case 'Ctrl-h':
      if (cl.text === '') return closeCmdline(ed);
      if (cl.pos === 0) return;
      cl.text = cl.text.slice(0, cl.pos - 1) + cl.text.slice(cl.pos);
      cl.pos--;
      return;
    case 'Delete':
      cl.text = cl.text.slice(0, cl.pos) + cl.text.slice(cl.pos + 1);
      return;
    case 'Ctrl-u':
      cl.text = cl.text.slice(cl.pos);
      cl.pos = 0;
      return;
    case 'Ctrl-w': {
      let p = cl.pos;
      while (p > 0 && isWhite(cl.text[p - 1])) p--;
      if (p > 0) {
        const w = isWordChar(cl.text[p - 1]);
        while (p > 0 && !isWhite(cl.text[p - 1]) && isWordChar(cl.text[p - 1]) === w) p--;
      }
      cl.text = cl.text.slice(0, p) + cl.text.slice(cl.pos);
      cl.pos = p;
      return;
    }
    case 'Ctrl-b':
    case 'Home':
      cl.pos = 0;
      return;
    case 'Ctrl-e':
    case 'End':
      cl.pos = cl.text.length;
      return;
    case 'ArrowLeft':
      cl.pos = Math.max(0, cl.pos - 1);
      return;
    case 'ArrowRight':
      cl.pos = Math.min(cl.text.length, cl.pos + 1);
      return;
    case 'ArrowUp':
      return history(ed, cl, -1, true);
    case 'ArrowDown':
      return history(ed, cl, 1, true);
    case 'Ctrl-p':
      return history(ed, cl, -1, false);
    case 'Ctrl-n':
      return history(ed, cl, 1, false);
    case 'Ctrl-r':
      cl.wait = 'r';
      return;
    case 'Ctrl-v':
    case 'Ctrl-q':
      cl.wait = 'v';
      return;
    case 'Tab':
      return complete(ed, cl);
    default:
      if ([...k].length === 1) insertAt(cl, k);
  }
}

function execute(ed) {
  const cl = ed.cl;
  const { type, text, ctx } = cl;
  closeCmdline(ed);
  if (text !== '' || type !== ':') {
    const h = ed.history[type === ':' ? ':' : '/'];
    const i = h.indexOf(text);
    if (i >= 0) h.splice(i, 1);
    if (text !== '') h.push(text);
  }
  if (type === ':') {
    if (text.trim() === '') return undefined;
    ed.lastCmdline = text;
    return ed.ex(text);
  }
  return doSearch(ed, text, type, ctx);
}

// "pat/off;/pat2/off2" 형태 해석
export function splitPattern(text, delim) {
  let pat = '';
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '\\' && i + 1 < text.length) {
      pat += c + text[i + 1];
      i += 2;
      continue;
    }
    if (c === delim) break;
    pat += c;
    i++;
  }
  let rest = i < text.length ? text.slice(i + 1) : '';
  // 구분자가 \/ 로 이스케이프된 경우 패턴에서는 / 로
  pat = pat.split('\\' + delim).join(delim === '/' || delim === '?' ? delim : '\\' + delim);
  return { pat, rest, hadDelim: i < text.length };
}

export function doSearch(ed, text, type, ctx) {
  const dir = type === '/' ? 1 : -1;
  let remaining = text;
  let count = (ctx && ctx.count) || 1;
  let result = null;
  let curDir = dir;
  let first = true;
  const origin = { row: ed.row, col: ed.col };
  let chainPos = null;
  for (;;) {
    const delim = curDir > 0 ? '/' : '?';
    const { pat: p0, rest } = splitPattern(remaining, delim);
    let pat = p0;
    let off = rest;
    let nextChain = null;
    const semi = /;([\/?])/.exec(off);
    if (semi) {
      nextChain = off.slice(semi.index + 1);
      off = off.slice(0, semi.index);
    }
    if (pat === '') {
      if (!ed.lastSearch) return ed.fail(tr(ed, 'E35: No previous regular expression'));
      pat = ed.lastSearch.pat;
      if (off === '' && first && remaining === '') off = ed.lastSearch.off || '';
    }
    ed.lastSearch = { pat, dir: curDir, off, star: false };
    ed.hlOff = false;
    const comp = compile(ed, pat);
    if (comp.error) return ed.fail(comp.error);
    const saveRow = ed.row;
    const saveCol = ed.col;
    if (chainPos) {
      ed.row = chainPos.row;
      ed.col = chainPos.col;
    }
    const res = searchMotion(ed, comp, curDir, first ? count : 1, off);
    ed.row = saveRow;
    ed.col = saveCol;
    if (res.fail) {
      if (!ed.o.wrapscan) return ed.fail(curDir > 0 ? `E385: Search hit BOTTOM without match for: ${pat}` : `E384: Search hit TOP without match for: ${pat}`);
      return ed.fail(tr(ed, `E486: Pattern not found: ${pat}`, 'Pattern not found'));
    }
    result = res;
    first = false;
    if (!nextChain) break;
    chainPos = { row: res.row, col: res.col };
    curDir = nextChain[0] === '/' ? 1 : -1;
    remaining = nextChain.slice(1);
  }
  if (result.wrapped && !hasShm(ed, 's')) ed.setWarn(dir > 0 ? SEARCH_BOTTOM : SEARCH_TOP);
  return finishSearch(ed, result, ctx);
}

function finishSearch(ed, res, ctx) {
  if (ctx && ctx.p) return applyMotion(ed, ctx.p, res);
  return applyMotion(ed, { visual: ctx && ctx.visual, key: ['/'] }, res);
}

// n / N
export function searchNext(ed, p, n, reverse) {
  const ls = ed.lastSearch;
  if (!ls) return ed.fail(tr(ed, 'E35: No previous regular expression'));
  const dir = reverse ? -ls.dir : ls.dir;
  const comp = compile(ed, ls.pat, { noSmart: ls.star });
  if (comp.error) return ed.fail(comp.error);
  ed.hlOff = false;
  const res = searchMotion(ed, comp, dir, n, ls.off);
  if (res.fail) {
    if (!ed.o.wrapscan) return ed.fail(dir > 0 ? `E385: Search hit BOTTOM without match for: ${ls.pat}` : `E384: Search hit TOP without match for: ${ls.pat}`);
    return ed.fail(tr(ed, `E486: Pattern not found: ${ls.pat}`, 'Pattern not found'));
  }
  if (res.wrapped && !hasShm(ed, 's')) ed.setWarn(dir > 0 ? SEARCH_BOTTOM : SEARCH_TOP);
  else ed.clearMsg();
  return applyMotion(ed, p, res);
}

// * # g* g#
export function searchWord(ed, p, n, dir, whole) {
  const w = wordUnderCursor(ed, false) || wordUnderCursor(ed, true);
  if (!w) return ed.fail(tr(ed, 'E348: No string under cursor'));
  const isKw = isWordChar(w.text[0]);
  let pat = escapeForVim(w.text);
  if (whole && isKw) pat = '\\<' + pat + '\\>';
  ed.lastSearch = { pat, dir, off: '', star: true };
  ed.hlOff = false;
  const comp = compile(ed, pat, { noSmart: true });
  if (comp.error) return ed.fail(comp.error);
  const saveCol = ed.col;
  ed.col = dir > 0 ? w.start : w.start;
  const res = searchMotion(ed, comp, dir, n, '');
  ed.col = saveCol;
  if (res.fail) return ed.fail(tr(ed, `E486: Pattern not found: ${pat}`, 'Pattern not found'));
  if (res.wrapped && !hasShm(ed, 's')) ed.setWarn(dir > 0 ? SEARCH_BOTTOM : SEARCH_TOP);
  else ed.setMsg((dir > 0 ? '/' : '?') + pat);
  return applyMotion(ed, p, res);
}

export function confirmKey(ed, k) {
  return subConfirmKey(ed, k);
}
