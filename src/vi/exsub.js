// :s, :g, :sort, :retab 와 확인 프롬프트
import { compile, findMatch, joined, offToPos, expandReplacement } from './regex.js';
import { Abort, isThen, eachSeq, firstNonBlank, plural, cw } from './util.js';
import { tr } from './messages.js';

const END = '\x00';

function parseFlags(s, prev) {
  const f = { g: false, c: false, i: null, n: false, e: false, p: false, hash: false, l: false, r: false, count: null, rest: '' };
  let k = 0;
  if (s[0] === '&') {
    if (prev) Object.assign(f, prev, { count: null, rest: '' });
    k = 1;
  }
  for (; k < s.length; k++) {
    const ch = s[k];
    if (ch === 'g') f.g = !f.g;
    else if (ch === 'c') f.c = !f.c;
    else if (ch === 'i') f.i = true;
    else if (ch === 'I') f.i = false;
    else if (ch === 'n') f.n = true;
    else if (ch === 'e') f.e = true;
    else if (ch === 'p') f.p = true;
    else if (ch === '#') f.hash = true;
    else if (ch === 'l') f.l = true;
    else if (ch === 'r') f.r = true;
    else break;
  }
  let rest = s.slice(k).replace(/^\s+/, '');
  const m = /^(\d+)/.exec(rest);
  if (m) {
    f.count = parseInt(m[1], 10);
    rest = rest.slice(m[0].length).replace(/^\s+/, '');
  }
  f.rest = rest;
  return f;
}

export function substitute(ed, c) {
  const arg = c.arg;
  if (arg === '' || /^[&cegriIp0-9]/.test(arg)) {
    const f = parseFlags(arg, null);
    return runRepeat(ed, c, f, false, arg[0] === '&' ? ed.lastSub && ed.lastSub.flags : null);
  }
  const d = arg[0];
  if (/[A-Za-z0-9]/.test(d)) return ed.fail('E146: Regular expressions can\'t be delimited by letters');
  if (d === '\\') {
    ed.setErr('E10: \\ should be followed by /, ? or &');
    return undefined;
  }
  let i = 1;
  let pat = '';
  while (i < arg.length && arg[i] !== d) {
    if (arg[i] === '\\' && i + 1 < arg.length) {
      pat += arg[i] + arg[i + 1];
      i += 2;
    } else pat += arg[i++];
  }
  let rep = '';
  let hadRepDelim = false;
  if (i < arg.length) {
    i++;
    while (i < arg.length && arg[i] !== d) {
      if (arg[i] === '\\' && i + 1 < arg.length) {
        rep += arg[i] + arg[i + 1];
        i += 2;
      } else rep += arg[i++];
    }
    if (i < arg.length) {
      hadRepDelim = true;
      i++;
    }
  }
  const prev = ed.lastSub ? ed.lastSub.flags : null;
  const f = hadRepDelim ? parseFlags(arg.slice(i), prev) : parseFlags('', prev);
  if (f.rest.startsWith('|')) c.next = f.rest.slice(1);
  else if (f.rest && !f.rest.startsWith('"')) return ed.fail(tr(ed, 'E488: Trailing characters: ' + f.rest));
  if (pat === '') {
    const p = ed.lastSearch ? ed.lastSearch.pat : ed.lastSub ? ed.lastSub.pat : null;
    if (!p) return ed.fail(tr(ed, 'E35: No previous regular expression'));
    pat = p;
  }
  // 치환부의 ~ 는 이전 치환 문자열
  if (ed.o.magic) {
    let out = '';
    for (let k = 0; k < rep.length; k++) {
      if (rep[k] === '\\' && k + 1 < rep.length) {
        out += rep[k] + rep[k + 1];
        k++;
      } else if (rep[k] === '~') out += ed.lastSub ? ed.lastSub.rep : '';
      else out += rep[k];
    }
    rep = out;
  }
  return runSub(ed, c, pat, rep, f);
}

function runRepeat(ed, c, f, tilde, prevFlags) {
  if (!ed.lastSub) return ed.fail(tr(ed, 'E35: No previous regular expression'));
  const flags = f;
  if (f.rest.startsWith('|')) c.next = f.rest.slice(1);
  let pat = ed.lastSub.pat;
  if (tilde || f.r) pat = ed.lastSearch ? ed.lastSearch.pat : pat;
  return runSub(ed, c, pat, ed.lastSub.rep, flags);
}

export function repeatSub(ed, c) {
  const name = c.full;
  const arg = c.arg;
  let keep = name === '&&';
  const f = parseFlags(keep ? '&' + arg : arg, keep ? ed.lastSub && ed.lastSub.flags : null);
  return runRepeat(ed, c, f, name === '~', null);
}

function countIn(lines) {
  return lines.length;
}

export function runSub(ed, c, pat, rep, f) {
  const b = ed.b;
  const comp = compile(ed, pat);
  if (comp.error) return ed.fail(comp.error);
  ed.lastSub = { pat, rep, flags: { g: f.g, c: f.c, i: f.i, n: f.n, e: f.e, p: f.p, hash: f.hash, l: f.l, r: false } };
  ed.lastSearch = { pat, dir: ed.lastSearch ? ed.lastSearch.dir : 1, off: '', star: false };
  ed.hlOff = false;
  let re = comp.re;
  if (f.i !== null) {
    const flags = 'g' + (f.i ? 'i' : '') + (comp.multi ? 'm' : '');
    re = new RegExp(comp.src, flags);
  }
  let l1 = c.given ? c.line1 : ed.row + 1;
  let l2 = c.given ? c.line2 : ed.row + 1;
  if (f.count != null) {
    l1 = l2;
    l2 = Math.min(b.lines.length, l1 + f.count - 1);
  }
  const st = {
    re, comp, rep, f, pat,
    row: l1 - 1,
    endObj: { row: l2 - 1 },
    nsubs: 0,
    nlines: 0,
    lastRow: -1,
    startLines: b.lines.length,
    col: 0,
  };
  if (comp.multi) return subMulti(ed, st);
  if (f.c && !f.n) {
    b.track.add(st.endObj);
    ed.sub = st;
    st.matchCol = 0;
    return subStep(ed);
  }
  b.track.add(st.endObj);
  const nonEmpty = () => st.nsubs > 0;
  for (; st.row <= st.endObj.row; st.row++) {
    const line = b.lines[st.row];
    re.lastIndex = 0;
    let out = '';
    let last = 0;
    let m;
    let hit = 0;
    while ((m = re.exec(line))) {
      hit++;
      if (!f.n) out += line.slice(last, m.index) + expandReplacement(rep, m, ed);
      last = m.index + m[0].length;
      if (!f.g) break;
      if (m[0].length === 0) re.lastIndex++;
      if (re.lastIndex > line.length) break;
    }
    if (!hit) continue;
    st.nsubs += hit;
    st.nlines++;
    st.lastRow = st.row;
    if (f.n) continue;
    out += line.slice(last);
    const newLines = out.split('\n');
    if (newLines.length === 1) b.setLine(st.row, out);
    else {
      b.setLine(st.row, newLines[0]);
      b.insertLines(st.row + 1, newLines.slice(1));
      st.row += newLines.length - 1;
      st.lastRow = st.row;
    }
  }
  b.track.delete(st.endObj);
  return subFinish(ed, st);
}

function subFinish(ed, st) {
  const b = ed.b;
  b.track.delete(st.endObj);
  ed.sub = null;
  if (ed.mode === 'confirm') ed.mode = 'normal';
  if (st.nsubs === 0) {
    if (!st.f.e) ed.setErr(tr(ed, `E486: Pattern not found: ${st.pat}`, 'Pattern not found'));
    return undefined;
  }
  if (st.f.n) {
    ed.setMsg(`${st.nsubs} ${plural(st.nsubs, 'match', 'matches')} on ${st.nlines} ${plural(st.nlines, 'line', 'lines')}`);
    return undefined;
  }
  if (!ed.gOut && st.lastRow >= 0) {
    ed.row = Math.min(st.lastRow, b.lines.length - 1);
    ed.col = firstNonBlank(b.lines[ed.row]);
    ed.updateWant();
  }
  if (ed.inGlobal) {
    ed.globalSubs = (ed.globalSubs || 0) + st.nsubs;
    ed.globalSubLines = (ed.globalSubLines || 0) + st.nlines;
    return undefined;
  }
  if (st.nsubs > ed.o.report) ed.setMsg(`${st.nsubs} ${plural(st.nsubs, 'substitution', 'substitutions')} on ${st.nlines} ${plural(st.nlines, 'line', 'lines')}`);
  return undefined;
}

// 여러 줄 패턴(\n 포함): 버퍼를 이어 붙인 문자열에서 처리
function subMulti(ed, st) {
  const b = ed.b;
  const { re, rep, f } = st;
  const j = joined(b);
  const startOff = j.starts[st.row];
  const endRow = st.endObj.row;
  const endOff = j.starts[endRow] + b.lines[endRow].length;
  re.lastIndex = startOff;
  let out = '';
  let last = startOff;
  let m;
  let lastMatchRow = -1;
  let consumedUntil = -1;
  while ((m = re.exec(j.text))) {
    if (m.index > endOff) break;
    const pos = offToPos(j, m.index);
    if (pos.row <= consumedUntil && !f.g) {
      if (m[0].length === 0) re.lastIndex++;
      continue;
    }
    if (!f.g && pos.row === lastMatchRow) {
      if (m[0].length === 0) re.lastIndex++;
      continue;
    }
    st.nsubs++;
    if (pos.row !== lastMatchRow) st.nlines++;
    lastMatchRow = pos.row;
    if (!f.n) out += j.text.slice(last, m.index) + expandReplacement(rep, m, ed);
    last = m.index + m[0].length;
    const endPos = offToPos(j, Math.max(last - 0, m.index));
    consumedUntil = m[0].includes('\n') ? endPos.row : pos.row;
    if (!f.g && m[0].includes('\n')) lastMatchRow = -1;
    if (m[0].length === 0) re.lastIndex++;
    if (re.lastIndex > j.text.length) break;
  }
  if (st.nsubs && !f.n) {
    out += j.text.slice(last);
    const startText = j.text.slice(0, startOff);
    const all = (startOff > 0 ? '' : '') + out;
    const full = j.text.slice(0, startOff) + (all === out ? out.slice(0) : all);
    const lines = (j.text.slice(0, startOff) + out.slice(0)).split('\n');
    // out 은 startOff 부터 시작하므로 앞부분을 그대로 이어 붙인다
    const res = (j.text.slice(0, startOff) + out).split('\n');
    const oldLen = b.lines.length;
    b.replaceAll(res);
    st.lastRow = Math.min(lastMatchRow >= 0 ? lastMatchRow : st.row, b.lines.length - 1);
    ed.row = Math.min(st.lastRow, b.lines.length - 1);
  }
  return subFinish(ed, st);
}

// ---- 확인(c) 모드 ----
function subStep(ed) {
  const st = ed.sub;
  const b = ed.b;
  const { re, f } = st;
  for (;;) {
    if (st.row > st.endObj.row || st.row >= b.lines.length) return subFinish(ed, st);
    const line = b.lines[st.row];
    re.lastIndex = st.matchCol;
    const m = re.exec(line);
    if (!m || st.matchCol > line.length) {
      st.row++;
      st.matchCol = 0;
      st.lineHits = 0;
      continue;
    }
    st.cur = { row: st.row, col: m.index, len: m[0].length, m };
    if (st.all) {
      subApply(ed, st);
      continue;
    }
    ed.row = st.row;
    ed.col = m.index;
    ed.mode = 'confirm';
    ed.conf = { type: 'sub' };
    ed.setMsg(`replace with ${st.rep} (y/n/a/q/l/^E/^Y)?`);
    return undefined;
  }
}

function subApply(ed, st) {
  const b = ed.b;
  const { row, col, len, m } = st.cur;
  const line = b.lines[row];
  const text = expandReplacement(st.rep, m, ed);
  const out = line.slice(0, col) + text + line.slice(col + len);
  const parts = out.split('\n');
  st.nsubs++;
  if (st.lastRow !== row || !st.countedRow) {
    st.nlines++;
  }
  st.lastRow = row;
  st.countedRow = true;
  const tailLen = line.length - (col + len);
  if (parts.length === 1) {
    b.setLine(row, out);
    st.matchCol = col + text.length + (len === 0 ? 1 : 0);
  } else {
    b.setLine(row, parts[0]);
    b.insertLines(row + 1, parts.slice(1));
    st.row = row + parts.length - 1;
    st.matchCol = parts[parts.length - 1].length - tailLen;
  }
  if (!st.f.g) {
    st.row++;
    st.matchCol = 0;
    st.countedRow = false;
  }
}

function subSkip(ed, st) {
  const { row, col, len } = st.cur;
  st.matchCol = col + Math.max(len, 1);
  if (!st.f.g) {
    st.row++;
    st.matchCol = 0;
  }
  st.countedRow = st.countedRow && st.f.g;
}

export function subConfirmKey(ed, k) {
  const conf = ed.conf;
  if (conf && conf.type === 'yn') {
    ed.conf = null;
    ed.mode = 'normal';
    ed.clearMsg();
    if (k === 'y' || k === 'Y') return conf.onYes ? conf.onYes() : undefined;
    return conf.onNo ? conf.onNo() : undefined;
  }
  const st = ed.sub;
  if (!st) {
    ed.mode = 'normal';
    return undefined;
  }
  if (k === 'y') {
    subApply(ed, st);
    return subStep(ed);
  }
  if (k === 'n') {
    subSkip(ed, st);
    return subStep(ed);
  }
  if (k === 'a') {
    st.all = true;
    subApply(ed, st);
    return subStep(ed);
  }
  if (k === 'l') {
    subApply(ed, st);
    return subFinish(ed, st);
  }
  if (k === 'q' || k === 'Escape' || k === 'Ctrl-c') return subFinish(ed, st);
  return undefined;
}

// ---- :g / :v ----
export function globalCmd(ed, c) {
  const b = ed.b;
  const invert = c.full === 'vglobal' || c.bang;
  const arg = c.raw.replace(/^\s+/, '');
  if (ed.inGlobal && c.given) return ed.fail(tr(ed, 'E147: Cannot do :global recursive with a range'));
  if (arg === '') return ed.fail(tr(ed, 'E148: Regular expression missing from :global'));
  const d = arg[0];
  if (/[A-Za-z0-9\\"|]/.test(d)) return ed.fail(tr(ed, 'E146: Regular expressions can\'t be delimited by letters'));
  let i = 1;
  let pat = '';
  while (i < arg.length && arg[i] !== d) {
    if (arg[i] === '\\' && i + 1 < arg.length) {
      pat += arg[i] + arg[i + 1];
      i += 2;
    } else pat += arg[i++];
  }
  const cmd = i < arg.length ? arg.slice(i + 1) : '';
  if (pat === '') {
    const p = ed.lastSearch ? ed.lastSearch.pat : null;
    if (!p) return ed.fail(tr(ed, 'E35: No previous regular expression'));
    pat = p;
  }
  const comp = compile(ed, pat);
  if (comp.error) return ed.fail(comp.error);
  ed.lastSearch = { pat, dir: 1, off: '', star: false };
  ed.hlOff = false;
  const l1 = ed.inGlobal ? ed.row + 1 : c.given ? c.line1 : 1;
  const l2 = ed.inGlobal ? ed.row + 1 : c.given ? c.line2 : b.lines.length;
  const marks = [];
  for (let r = l1 - 1; r <= l2 - 1; r++) {
    let hit;
    if (comp.multi) {
      const j = joined(b);
      comp.re.lastIndex = j.starts[r];
      const m = comp.re.exec(j.text);
      hit = !!m && m.index <= j.starts[r] + b.lines[r].length;
    } else {
      comp.re.lastIndex = 0;
      hit = comp.re.test(b.lines[r]);
    }
    if (hit !== invert) {
      const o = { row: r };
      marks.push(o);
    }
  }
  if (!marks.length) {
    if (invert) return ed.fail(`E538: Pattern found in every line: ${pat}`.replace(/^E538: /, ''));
    return ed.fail(tr(ed, `E486: Pattern not found: ${pat}`, 'Pattern not found'));
  }
  for (const o of marks) b.track.add(o);
  const before = b.lines.length;
  const wasIn = ed.inGlobal;
  const prevOut = ed.gOut;
  ed.inGlobal = true;
  ed.gOut = [];
  ed.globalSubs = 0;
  ed.globalSubLines = 0;
  ed.nested++;
  const savedBusy = ed.nested;
  const cleanup = () => {
    ed.nested--;
    for (const o of marks) b.track.delete(o);
    ed.inGlobal = wasIn;
    const out = ed.gOut;
    ed.gOut = prevOut;
    ed.msg = null;
    if (ed.globalSubs > ed.o.report) {
      ed.setMsg(`${ed.globalSubs} ${plural(ed.globalSubs, 'substitution', 'substitutions')} on ${ed.globalSubLines} ${plural(ed.globalSubLines, 'line', 'lines')}`);
    } else ed.report(b.lines.length - before);
    if (out.length && !wasIn) {
      ed.showOut(out);
    }
  };
  let r;
  try {
    r = eachSeq(marks, (o) => {
      if (o.row < 0 || o.row >= b.lines.length) return undefined;
      ed.row = o.row;
      ed.col = 0;
      ed.mode = 'normal';
      try {
        return cmd.trim() === '' ? ed.ex('p') : ed.ex(cmd);
      } catch (e) {
        if (e instanceof Abort) return undefined;
        throw e;
      }
    });
  } catch (e) {
    cleanup();
    throw e;
  }
  if (isThen(r)) return r.then(cleanup, (e) => {
    cleanup();
    throw e;
  });
  cleanup();
  return undefined;
}

// ---- :sort ----
export function sortCmd(ed, c) {
  const b = ed.b;
  let arg = c.arg;
  let pat = null;
  const pm = /\/((?:[^\\\/]|\\.)*)\//.exec(arg);
  if (pm) {
    pat = pm[1] === '' && ed.lastSearch ? ed.lastSearch.pat : pm[1];
    arg = arg.replace(pm[0], ' ');
  }
  const flags = arg.replace(/\s+/g, '');
  if (!/^[nixuorbf]*$/.test(flags)) return ed.fail(tr(ed, 'E474: Invalid argument'));
  const num = flags.includes('n');
  const ic = flags.includes('i');
  const uniq = flags.includes('u');
  const useMatch = flags.includes('r');
  const hex = flags.includes('x');
  const l1 = c.given ? c.line1 : 1;
  const l2 = c.given ? c.line2 : b.lines.length;
  let comp = null;
  if (pat) {
    comp = compile(ed, pat);
    if (comp.error) return ed.fail(comp.error);
  }
  const items = b.lines.slice(l1 - 1, l2).map((text, idx) => {
    let key = text;
    if (comp) {
      comp.re.lastIndex = 0;
      const m = comp.re.exec(text);
      if (m) key = useMatch ? m[0] : text.slice(m.index + m[0].length);
      else key = useMatch ? '' : text;
    }
    let nv = null;
    if (num) {
      const mm = /-?\d+/.exec(key);
      nv = mm ? parseInt(mm[0], 10) : null;
    } else if (hex) {
      const mm = /-?(?:0[xX])?[0-9a-fA-F]+/.exec(key);
      nv = mm ? parseInt(mm[0], 16) : null;
    }
    return { text, key: ic ? key.toLowerCase() : key, nv, idx };
  });
  items.sort((a, z) => {
    let r;
    if (num || hex) {
      if (a.nv === null && z.nv === null) r = 0;
      else if (a.nv === null) r = -1;
      else if (z.nv === null) r = 1;
      else r = a.nv - z.nv;
    } else r = a.key < z.key ? -1 : a.key > z.key ? 1 : 0;
    if (c.bang) r = -r;
    return r || a.idx - z.idx;
  });
  let out = items;
  if (uniq) {
    out = [];
    for (const it of items) {
      const p = out[out.length - 1];
      const same = p && ((num || hex) ? p.nv === it.nv : p.key === it.key);
      if (!same) out.push(it);
    }
  }
  const texts = out.map((x) => x.text);
  const n = l2 - l1 + 1;
  for (let i = 0; i < texts.length; i++) b.setLine(l1 - 1 + i, texts[i]);
  if (texts.length < n) b.deleteLines(l1 - 1 + texts.length, n - texts.length);
  ed.row = l1 - 1;
  ed.col = 0;
  ed.clamp();
  ed.updateWant();
  ed.report(texts.length - n);
  return undefined;
}

// ---- :retab ----
export function retabCmd(ed, c) {
  const b = ed.b;
  const m = /^(\d+)?$/.exec(c.arg.trim());
  if (!m) return ed.fail(tr(ed, 'E474: Invalid argument'));
  const oldTs = ed.o.tabstop;
  const newTs = m[1] ? parseInt(m[1], 10) : oldTs;
  const l1 = c.given ? c.line1 : 1;
  const l2 = c.given ? c.line2 : b.lines.length;
  for (let r = l1 - 1; r < l2; r++) {
    const line = b.lines[r];
    let out = '';
    let v = 0;
    let vNew = 0;
    let i = 0;
    while (i < line.length) {
      if (line[i] === '\t' || (c.bang && line[i] === ' ')) {
        let j = i;
        let w0 = v;
        let hasTab = false;
        while (j < line.length && (line[j] === '\t' || line[j] === ' ')) {
          if (line[j] === '\t') {
            hasTab = true;
            v += oldTs - (v % oldTs);
          } else v++;
          j++;
        }
        if (hasTab || (c.bang && j - i > 1)) {
          let w = w0;
          let seg = '';
          if (ed.o.expandtab) seg = ' '.repeat(v - w0);
          else {
            while (Math.floor(w / newTs) * newTs + newTs <= v) {
              seg += '\t';
              w = Math.floor(w / newTs) * newTs + newTs;
            }
            seg += ' '.repeat(v - w);
          }
          out += seg;
        } else out += line.slice(i, j);
        i = j;
        continue;
      }
      out += line[i];
      v += cw(line[i], v, oldTs, false);
      i++;
    }
    b.setLine(r, out);
  }
  ed.o.tabstop = newTs;
  return undefined;
}
