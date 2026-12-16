// 메시지 문구. 전통 vi(kind:'vi')는 E 코드 없는 형식을 쓴다.
import { plural } from './util.js';

export function stripE(t) {
  return t.replace(/^[EW]\d+: /, '');
}

// vim 문구와 vi 문구를 flavor 에 맞게 고른다. vi 문구를 생략하면 E 코드만 뗀다
export function tr(ed, vimText, viText) {
  if (ed.flavor.kind !== 'vi') return vimText;
  return viText != null ? viText : stripE(vimText);
}

export function hasShm(ed, flag) {
  const s = ed.o.shortmess || '';
  if (s.includes(flag)) return true;
  if (s.includes('a') && 'filnrwx'.includes(flag)) return true;
  return false;
}

export function linesBytes(ed, n, b) {
  if (ed.flavor.kind === 'vi') return `${n} ${plural(n, 'line', 'lines')}, ${b} ${plural(b, 'character', 'characters')}`;
  if (hasShm(ed, 'l')) return `${n}L, ${b}B`;
  return `${n} ${plural(n, 'line', 'lines')}, ${b} ${plural(b, 'byte', 'bytes')}`;
}

export function flagNew(ed) {
  if (ed.flavor.kind === 'vi') return '[New file]';
  return hasShm(ed, 'n') ? '[New]' : '[New File]';
}

export function flagNoeol(ed) {
  return hasShm(ed, 'i') ? '[noeol]' : '[Incomplete last line]';
}

export function flagRO(ed) {
  if (ed.flavor.kind === 'vi') return '[Read only]';
  return hasShm(ed, 'r') ? '[RO]' : '[readonly]';
}

export function flagMod(ed) {
  return hasShm(ed, 'm') ? '[+]' : '[Modified]';
}

export function openMsg(ed, name, nlines, bytes, o) {
  let s = `"${name}"`;
  if (o.isNew) return s + ' ' + flagNew(ed);
  let flags = '';
  if (o.readonly) flags += flagRO(ed);
  if (o.noeol) flags += flagNoeol(ed);
  if (flags) s += ' ' + flags;
  return s + ' ' + linesBytes(ed, nlines, bytes);
}

export function writeMsg(ed, name, nlines, bytes, o) {
  let s = `"${name}"`;
  let flags = '';
  if (o.isNew) flags += flagNew(ed);
  if (o.noeol) flags += flagNoeol(ed);
  if (flags) s += ' ' + flags;
  s += ' ' + linesBytes(ed, nlines, bytes);
  if (ed.flavor.kind === 'vi') return s;
  if (o.append) return s + ' appended';
  if (ed.o.shortmess.includes('W')) return s;
  return s + (hasShm(ed, 'w') ? ' [w]' : ' written');
}

export function fileInfo(ed) {
  const b = ed.b;
  const name = b.name || '[No Name]';
  let s = `"${name}"`;
  if (b.modified) s += ' ' + flagMod(ed);
  if (b.readonly) s += ' ' + flagRO(ed);
  const total = b.lines.length;
  if (b.empty) return s + ' --No lines in buffer--';
  const pct = Math.floor(((ed.row + 1) * 100) / total);
  if (ed.flavor.kind === 'vi') return `${s} line ${ed.row + 1} of ${total} --${pct}%--`;
  if (ed.o.ruler) return `${s} ${total} ${plural(total, 'line', 'lines')} --${pct}%--`;
  const col = ed.col + 1;
  return `${s} line ${ed.row + 1} of ${total} --${pct}%-- col ${col}`;
}

export function agoText(now, then) {
  const sec = Math.max(0, Math.round((now - then) / 1000));
  if (sec < 100) return `${sec} ${plural(sec, 'second', 'seconds')} ago`;
  const d = new Date(then);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const SEARCH_BOTTOM = 'search hit BOTTOM, continuing at TOP';
export const SEARCH_TOP = 'search hit TOP, continuing at BOTTOM';
export const HIT_ENTER = 'Press ENTER or type command to continue';
