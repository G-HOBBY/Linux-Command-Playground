// Ex 명령 해석과 실행
import { Buf } from './buffer.js';
import { findMatch, compile } from './regex.js';
import { Abort, isThen, eachSeq, tokenize, byteLen, firstNonBlank, plural } from './util.js';
import { openMsg, writeMsg, fileInfo, tr, stripE, flagMod } from './messages.js';
import { setOptions } from './options.js';
import { doPut, joinLines, shiftRows, opFormat } from './operators.js';
import { substitute, globalCmd, repeatSub, sortCmd, retabCmd } from './exsub.js';
import { versionText, helpText } from './exhelp.js';
import { getMarkPos } from './motions.js';
import { startInsert } from './insert.js';
import { bufList, gotoBuf, lineRange, takeRegCount, printLines, alignCmd, evalAddr, showMarks, undoTo, earlierLater, helpCmd, normalCmd } from './exmisc.js';

// [이름, 최소 약어 길이]
const CMDS = [
  ['append', 1], ['substitute', 1], ['global', 1], ['vglobal', 1], ['delete', 1], ['yank', 1], ['move', 1], ['copy', 2], ['t', 1],
  ['join', 1], ['normal', 4], ['write', 1], ['wq', 2], ['wall', 2], ['wqall', 3], ['xit', 1], ['xall', 2], ['exit', 3],
  ['quit', 1], ['qall', 2], ['quitall', 5], ['cquit', 2], ['update', 2], ['edit', 1], ['enew', 3], ['visual', 2], ['view', 3],
  ['read', 1], ['saveas', 3], ['file', 1], ['files', 5], ['ls', 2], ['buffers', 7], ['buffer', 1], ['bnext', 2], ['bprevious', 2],
  ['bNext', 2], ['bdelete', 2], ['bfirst', 2], ['blast', 2], ['bwipeout', 2], ['bunload', 3], ['put', 2], ['print', 1], ['number', 2], ['list', 1],
  ['set', 2], ['setlocal', 4], ['setglobal', 4], ['mark', 2], ['k', 1], ['marks', 5], ['registers', 3], ['display', 2],
  ['undo', 1], ['redo', 3], ['earlier', 2], ['later', 3], ['nohlsearch', 3], ['sort', 3], ['retab', 3], ['version', 2],
  ['help', 1], ['intro', 3], ['pwd', 2], ['cd', 2], ['jumps', 2], ['changes', 7], ['startinsert', 4], ['stopinsert', 5],
  ['split', 2], ['vsplit', 2], ['new', 3], ['vnew', 3], ['only', 2], ['close', 3], ['wincmd', 4], ['echo', 2], ['source', 2],
  ['silent', 3], ['left', 2], ['right', 2], ['center', 2], ['undojoin', 5], ['undolist', 5], ['digraphs', 3], ['syntax', 2],
  ['redraw', 4], ['stop', 2], ['suspend', 3], ['mksession', 3], ['next', 1], ['previous', 4], ['args', 2], ['Next', 1], ['first', 3], ['last', 2], ['rewind', 3],
];
export const EX_NAMES = CMDS.map((c) => c[0]);

const NORANGE = new Set(['quit', 'qall', 'quitall', 'cquit', 'edit', 'enew', 'visual', 'view', 'set', 'setlocal', 'setglobal', 'help', 'version', 'file', 'ls', 'buffers', 'files', 'buffer', 'bnext', 'bprevious', 'bNext', 'bdelete', 'registers', 'display', 'marks', 'nohlsearch', 'intro', 'only', 'close', 'pwd', 'cd', 'syntax', 'wincmd', 'undojoin', 'jumps', 'changes', 'startinsert', 'stopinsert', 'echo', 'redraw', 'wall', 'wqall', 'xall', 'next', 'previous', 'args', 'first', 'last', 'rewind', 'Next', 'earlier', 'later', 'undolist', 'digraphs', 'source']);
const NOBANG = new Set(['set', 'setlocal', 'setglobal', 'delete', 'yank', 'move', 'copy', 't', 'print', 'number', 'list', 'mark', 'k', 'marks', 'registers', 'display', 'undo', 'redo', 'nohlsearch', 'pwd', 'version', 'put_', 'earlier', 'later', 'help', 'normal_', 'echo', 'substitute']);

function resolve(name) {
  for (const [full, min] of CMDS) if (name === full) return full;
  for (const [full, min] of CMDS) if (name.length >= min && full.startsWith(name)) return full;
  return null;
}

// ---- 범위 ----
function lineOfSearch(ed, pat, dir, from) {
  const comp = compile(ed, pat);
  if (comp.error) throw new Abort(ed.setErr(comp.error));
  ed.lastSearch = { pat, dir, off: '', star: false };
  const m = findMatch(ed, comp, dir > 0 ? { row: from, col: 1e9 } : { row: from, col: 0 }, dir, {});
  if (!m) {
    ed.setErr(tr(ed, `E486: Pattern not found: ${pat}`, 'Pattern not found'));
    throw new Abort();
  }
  return m.row + 1;
}

function readDelimited(s, i, d) {
  let pat = '';
  while (i < s.length) {
    if (s[i] === '\\' && i + 1 < s.length) {
      if (s[i + 1] === d) pat += d;
      else pat += s[i] + s[i + 1];
      i += 2;
      continue;
    }
    if (s[i] === d) return { pat, next: i + 1 };
    pat += s[i];
    i++;
  }
  return { pat, next: i };
}

// 반환 { lines: number[], rest }
export function parseRange(ed, s) {
  const addrs = [];
  let i = 0;
  const last = ed.b.lines.length;
  let cur = ed.row + 1;
  const ws = () => {
    while (s[i] === ' ' || s[i] === '\t') i++;
  };
  let pendingSep = false;
  for (;;) {
    ws();
    let a = null;
    const c = s[i];
    if (c === '%') {
      i++;
      addrs.push(1, last);
      ws();
      if (s[i] === ',' || s[i] === ';') {
        i++;
        continue;
      }
      break;
    }
    if (c === '*') {
      i++;
      const m1 = ed.b.marks['<'];
      const m2 = ed.b.marks['>'];
      if (!m1 || !m2) {
        ed.setErr('E20: Mark not set');
        throw new Abort();
      }
      addrs.push(m1.row + 1, m2.row + 1);
      break;
    }
    if (c === '.') {
      a = cur;
      i++;
    } else if (c === '$') {
      a = last;
      i++;
    } else if (c >= '0' && c <= '9') {
      let n = '';
      while (s[i] >= '0' && s[i] <= '9') n += s[i++];
      a = parseInt(n, 10);
    } else if (c === "'") {
      const name = s[i + 1];
      i += 2;
      const p = getMarkPos(ed, name);
      if (p === undefined) {
        ed.setErr('E78: Unknown mark');
        throw new Abort();
      }
      if (!p) {
        ed.setErr('E20: Mark not set');
        throw new Abort();
      }
      a = p.row + 1;
    } else if (c === '/' || c === '?') {
      const r = readDelimited(s, i + 1, c);
      i = r.next;
      a = lineOfSearch(ed, r.pat === '' && ed.lastSearch ? ed.lastSearch.pat : r.pat, c === '/' ? 1 : -1, cur - 1);
    } else if (c === '\\' && (s[i + 1] === '/' || s[i + 1] === '?' || s[i + 1] === '&')) {
      const pat = s[i + 1] === '&' ? (ed.lastSub ? ed.lastSub.pat : null) : ed.lastSearch ? ed.lastSearch.pat : null;
      if (!pat) {
        ed.setErr('E35: No previous regular expression');
        throw new Abort();
      }
      a = lineOfSearch(ed, pat, s[i + 1] === '?' ? -1 : 1, cur - 1);
      i += 2;
    }
    // 오프셋 +n -n
    ws();
    while (s[i] === '+' || s[i] === '-') {
      const sign = s[i] === '+' ? 1 : -1;
      i++;
      let n = '';
      while (s[i] >= '0' && s[i] <= '9') n += s[i++];
      if (a === null) a = cur;
      a += sign * (n === '' ? 1 : parseInt(n, 10));
      ws();
    }
    if (a === null && (s[i] === ',' || s[i] === ';')) a = cur;
    if (a !== null) addrs.push(a);
    ws();
    if (s[i] === ',' || s[i] === ';') {
      if (s[i] === ';') {
        if (a !== null) {
          if (a < 0 || a > last) {
            ed.setErr('E16: Invalid range');
            throw new Abort();
          }
          cur = Math.max(a, 1);
        }
      }
      i++;
      ws();
      // 뒤에 주소가 없으면 현재 줄(, 다음에 아무것도 없을 때)
      if (!/^[.$%0-9'\/?\\+\-*]/.test(s.slice(i))) {
        addrs.push(cur);
        break;
      }
      continue;
    }
    break;
  }
  return { addrs: addrs.slice(-2), count: addrs.length, rest: s.slice(i) };
}

// ---- 실행 ----
export function exec(ed, line) {
  ed.hit = ed.hit && ed.hit.keep ? ed.hit : null;
  let text = line.replace(/^[\s:]+/, '');
  if (text === '' || text[0] === '"') return undefined;
  ed.msg = null;
  try {
    return execOne(ed, text, line);
  } catch (e) {
    if (e instanceof Abort) return undefined;
    throw e;
  }
}

function execOne(ed, text, fullLine) {
  const rg = parseRange(ed, text);
  let rest = rg.rest.replace(/^\s+/, '');
  const last = ed.b.lines.length;
  let line1 = rg.count >= 2 ? rg.addrs[0] : rg.count === 1 ? rg.addrs[0] : ed.row + 1;
  let line2 = rg.count >= 1 ? rg.addrs[rg.count >= 2 ? 1 : 0] : ed.row + 1;
  if (rg.count === 1) line1 = line2;
  const given = rg.count;
  // 명령 이름
  let name = '';
  let m;
  if ((m = /^[a-zA-Z]+/.exec(rest))) {
    name = m[0];
    rest = rest.slice(name.length);
  } else if (rest !== '') {
    name = rest[0];
    rest = rest.slice(1);
    if ((name === '&' && rest[0] === '&') || (name === '<' || name === '>') && rest[0] === name) {
      let k = 0;
      while (rest[k] === name) k++;
      name += rest.slice(0, k);
      rest = rest.slice(k);
    }
  }
  // 주소만 있는 줄: 이동
  if (name === '') {
    if (!given) return undefined;
    const tgt = Math.min(Math.max(line2, 1), last);
    if (line2 < 0) return ed.fail('E16: Invalid range');
    ed.pushJump();
    ed.row = tgt - 1;
    ed.col = firstNonBlank(ed.b.lines[ed.row]);
    ed.clamp();
    ed.updateWant();
    return undefined;
  }
  let full;
  if (/^[a-zA-Z]+$/.test(name)) {
    full = resolve(name);
    // :ka 형태
    if (!full && name[0] === 'k') {
      rest = name.slice(1) + rest;
      full = 'k';
    }
    if (!full && /^s[a-z]*$/.test(name) && false) full = 'substitute';
  } else if (name === '&' || name === '&&' || name === '~') full = name;
  else if (name[0] === '<' || name[0] === '>') full = name;
  else if ('!=#@*'.includes(name)) full = name;
  else if (name === '&') full = '&';
  if (!full) {
    const nm = name + rest.split(/[\s|]/)[0];
    return ed.fail(ed.flavor.kind === 'vi' ? `${name}: Not an editor command` : `E492: Not an editor command: ${fullLine.replace(/^\s+/, '')}`);
  }
  let bang = false;
  if (rest[0] === '!' && !'!='.includes(full) && full !== '&' && !full.startsWith('<') && !full.startsWith('>') && full !== 'normal') {
    bang = true;
    rest = rest.slice(1);
  } else if (rest[0] === '!' && full === 'normal') {
    bang = true;
    rest = rest.slice(1);
  }
  if (bang && NOBANG.has(full)) return ed.fail(tr(ed, 'E477: No ! allowed'));
  if (given && NORANGE.has(full)) return ed.fail(tr(ed, 'E481: No range allowed'));
  if (given) {
    if (line1 < 0 || line2 < 0 || line1 > last || line2 > last) {
      const zeroOK = ['read', 'put', 'move', 'copy', 't', 'k', 'mark'].includes(full);
      if (!(zeroOK && line2 === 0 && line1 === 0)) return ed.fail(tr(ed, 'E16: Invalid range'));
    }
    if (line1 > line2) {
      // 거꾸로 된 범위는 확인한다
      return askYN(ed, 'Backwards range given, OK to swap (y/n)?', () => {
        const swapped = `${line2},${line1}${text.slice(text.length - (rg.rest.length))}`;
        return runCmd(ed, full, line2, line1, given, bang, rest);
      });
    }
  }
  return runCmd(ed, full, line1, line2, given, bang, rest);
}

function splitBar(arg) {
  // 이스케이프되지 않은 | 에서 나눈다
  for (let i = 0; i < arg.length; i++) {
    if (arg[i] === '\\' && arg[i + 1] === '|') {
      arg = arg.slice(0, i) + arg.slice(i + 1);
      continue;
    }
    if (arg[i] === '|') return [arg.slice(0, i), arg.slice(i + 1)];
    if (arg[i] === '"' && false) return [arg.slice(0, i), null];
  }
  return [arg, null];
}

const NOBAR = new Set(['global', 'vglobal', 'normal', '!', 'substitute', '&', '&&', '~', '@', '*', 'echo', 'silent']);

function runCmd(ed, full, line1, line2, given, bang, rest) {
  let arg = rest;
  let next = null;
  if (!NOBAR.has(full)) [arg, next] = splitBar(rest);
  const c = { line1, line2, given, bang, arg: arg.replace(/^\s+/, ''), raw: arg, full, next: null };
  const r = handle(ed, c);
  const nx = c.next != null ? c.next : next;
  const after = () => (nx != null && nx.trim() !== '' ? exec(ed, nx) : undefined);
  if (isThen(r)) return r.then(after);
  return after();
}

export function askYN(ed, prompt, onYes, onNo) {
  ed.conf = { type: 'yn', prompt, onYes, onNo };
  ed.mode = 'confirm';
  ed.msg = null;
  return undefined;
}

// ---- 명령 처리기 ----
export function bufName(ed, b) {
  return b.name || '[No Name]';
}

function allModifiedOther(ed) {
  return ed.bufs.filter((b) => b !== ed.b && b.modified);
}

function checkQuit(ed, bang, all) {
  if (bang) return true;
  if (ed.b.modified || (all && false)) {
    ed.setErr(tr(ed, 'E37: No write since last change (add ! to override)', 'No write since last change (:quit! overrides)'));
    return false;
  }
  const o = all ? ed.bufs.filter((b) => b.modified) : allModifiedOther(ed);
  if (o.length) {
    const b = o[0];
    ed.setErr(tr(ed, `E162: No write since last change for buffer "${bufName(ed, b)}"`));
    return false;
  }
  return true;
}

function showOutput(ed, lines, echo) {
  const all = echo ? [echo, ...lines] : lines;
  ed.showLines(all.length === 1 && !echo ? all : all);
}

function expandPercent(ed, cmd) {
  return cmd.replace(/(\\)?%/g, (m, bs) => (bs ? '%' : ed.b.name || ''));
}

function rowsText(ed, l1, l2) {
  const ls = ed.b.lines.slice(l1 - 1, l2);
  return ls.join('\n') + '\n';
}

function writeFile(ed, c, o = {}) {
  const b = ed.b;
  let arg = c.arg;
  let append = false;
  if (arg.startsWith('>>')) {
    append = true;
    arg = arg.slice(2).trim();
  }
  const whole = !c.given || (c.line1 === 1 && c.line2 === b.lines.length);
  const file = arg || b.name;
  if (!file) return ed.fail(tr(ed, 'E32: No file name', 'No filename'));
  const own = file === b.name;
  if (!ed.o.write && !c.bang) return ed.fail('E142: File not written: Writing is disabled by \'write\' option');
  if (own && b.readonly && !c.bang && !append) return ed.fail(tr(ed, "E45: 'readonly' option is set (add ! to override)", `"${file}" Read-only file, not written; use ! to override`));
  if (!own && !append && ed.io.exists && ed.io.exists(file) && !c.bang) return ed.fail(tr(ed, 'E13: File exists (add ! to override)', `"${file}" File exists - use "w! ${file}" to overwrite`));
  if (o.onlyIfModified && !b.modified) return true;
  const existed = ed.io.exists ? ed.io.exists(file) : true;
  const lines = whole ? b.lines : b.lines.slice(c.line1 - 1, c.line2);
  const text = whole && b.empty ? '' : lines.join('\n') + '\n';
  const err = ed.io.write ? ed.io.write(file, text, { append }) : tr(ed, "E212: Can't open file for writing");
  if (err) {
    ed.setErr(`"${file}" ${err}`);
    return false;
  }
  const n = whole && b.empty ? 0 : lines.length;
  ed.setMsg(writeMsg(ed, file, n, byteLen(text), { isNew: !existed && !append, append }));
  if (whole && (own || !b.name) && !append) {
    if (!b.name) b.name = file;
    b.markSaved();
    b.isNew = false;
    b.noeol = false;
  }
  return true;
}

function doQuit(ed) {
  ed.quit = true;
}

export function showFileInfo(ed) {
  ed.setMsg(fileInfo(ed));
}

function loadFileInto(ed, name) {
  const text = ed.io.read ? ed.io.read(name) : null;
  return text;
}

export function switchBuffer(ed, nb) {
  const cur = ed.b;
  cur.lastPos = { row: ed.row, col: ed.col };
  ed.altName = cur.name;
  ed.altBuf = cur;
  ed.attach(nb);
  ed.b = nb;
  const p = nb.lastPos || { row: 0, col: 0 };
  ed.row = Math.min(p.row, nb.lines.length - 1);
  ed.col = p.col;
  ed.o.readonly = nb.readonly;
  ed.mode = 'normal';
  ed.clamp();
  ed.updateWant();
  ed.view.top = 0;
}

function editFile(ed, c) {
  const b = ed.b;
  let name = c.arg.replace(/^\+\S*\s*/, '');
  name = name.trim();
  if (name === '#') {
    if (!ed.altName) return ed.fail(tr(ed, 'E23: No alternate file'));
    name = ed.altName;
  }
  if (name === '' || name === b.name) {
    if (b.modified && !c.bang) return ed.fail(tr(ed, 'E37: No write since last change (add ! to override)', 'No write since last change (:quit! overrides)'));
    if (!b.name) {
      if (c.bang) return;
      return ed.fail(tr(ed, 'E32: No file name', 'No filename'));
    }
    const text = loadFileInto(ed, b.name);
    const row = ed.row;
    b.isNew = text == null;
    b.load(text == null ? '' : text);
    b.tick++;
    b.marks = {};
    ed.row = Math.min(row, b.lines.length - 1);
    ed.col = 0;
    ed.clamp();
    ed.updateWant();
    ed.setMsg(text == null ? openMsg(ed, b.name, 0, 0, { isNew: true }) : openMsg(ed, b.name, b.empty ? 0 : b.lines.length, byteLen(b.text()), { readonly: b.readonly, noeol: b.noeol }));
    return;
  }
  if (b.modified && !c.bang && !ed.o.hidden) return ed.fail(tr(ed, 'E37: No write since last change (add ! to override)', 'No write since last change (:quit! overrides)'));
  if (b.modified && c.bang && !ed.o.hidden) {
    // 현재 버퍼의 변경은 버린다
    const t = b.name ? loadFileInto(ed, b.name) : null;
    b.load(t == null ? '' : t);
  }
  let nb = ed.bufs.find((x) => x.name === name);
  if (nb) {
    switchBuffer(ed, nb);
    showFileInfo(ed);
    return;
  }
  const text = loadFileInto(ed, name);
  nb = new Buf(name, text == null ? '' : text, { isNew: text == null, readonly: false, id: ed.nextBufId++ });
  ed.bufs.push(nb);
  switchBuffer(ed, nb);
  if (text == null) ed.setMsg(openMsg(ed, name, 0, 0, { isNew: true }));
  else ed.setMsg(openMsg(ed, name, nb.empty ? 0 : nb.lines.length, byteLen(nb.text()), { noeol: nb.noeol }));
}

function readCmd(ed, c) {
  const b = ed.b;
  let arg = c.arg;
  const at = c.given ? c.line2 : ed.row + 1;
  if (arg.startsWith('!')) {
    const cmd = expandPercent(ed, arg.slice(1));
    if (!ed.io.run) return ed.fail('E145: Shell commands not allowed here');
    return ed.io.run(cmd, '').then((r) => {
      const lines = r.out.replace(/\n$/, '').split('\n');
      if (r.out === '') return;
      b.insertLines(at, lines);
      ed.row = at;
      ed.col = firstNonBlank(b.lines[ed.row]);
      ed.clamp();
      ed.updateWant();
      ed.report(lines.length);
    });
  }
  let file = arg.trim();
  if (file === '') file = b.name;
  if (!file) return ed.fail(tr(ed, 'E32: No file name', 'No filename'));
  const text = ed.io.read ? ed.io.read(file) : null;
  if (text == null) return ed.fail(tr(ed, `E484: Can't open file ${file}`, `${file}: No such file or directory`));
  if (text === '') {
    ed.setMsg(openMsg(ed, file, 0, 0, {}));
    return;
  }
  const noeol = !text.endsWith('\n');
  const lines = (noeol ? text : text.slice(0, -1)).split('\n');
  b.insertLines(at, lines);
  ed.row = at;
  ed.col = firstNonBlank(b.lines[ed.row]);
  ed.clamp();
  ed.updateWant();
  ed.setMsg(openMsg(ed, file, lines.length, byteLen(text), { noeol }));
}

function filterLines(ed, c, cmd) {
  const b = ed.b;
  if (!ed.io.run) return ed.fail('E145: Shell commands not allowed here');
  const l1 = c.line1;
  const l2 = c.line2;
  const input = rowsText(ed, l1, l2);
  return ed.io.run(expandPercent(ed, cmd), input).then((r) => {
    const outLines = r.out === '' ? [] : r.out.replace(/\n$/, '').split('\n');
    const n = l2 - l1 + 1;
    for (let i = 0; i < Math.min(n, outLines.length); i++) b.setLine(l1 - 1 + i, outLines[i]);
    if (outLines.length > n) b.insertLines(l1 - 1 + n, outLines.slice(n));
    else if (outLines.length < n) b.deleteLines(l1 - 1 + outLines.length, n - outLines.length);
    ed.row = Math.min(l1 - 1, b.lines.length - 1);
    ed.col = firstNonBlank(b.lines[ed.row]);
    ed.clamp();
    ed.updateWant();
    if (n > ed.o.report) ed.setMsg(`${n} lines filtered`);
  });
}


function handle(ed, c) {
  const b = ed.b;
  const L = b.lines;
  const f = c.full;
  const arg = c.arg;
  switch (f) {
    case 'write': {
      if (arg.startsWith('!')) {
        if (!ed.io.run) return ed.fail('E145: Shell commands not allowed here');
        const l1 = c.given ? c.line1 : 1;
        const l2 = c.given ? c.line2 : L.length;
        return ed.io.run(expandPercent(ed, arg.slice(1)), rowsText(ed, l1, l2)).then((r) => {
          ed.showLines([':w ' + arg, ...r.out.replace(/\n$/, '').split('\n')]);
        });
      }
      writeFile(ed, c);
      return undefined;
    }
    case 'update':
      writeFile(ed, c, { onlyIfModified: true });
      return undefined;
    case 'saveas': {
      const file = arg.trim();
      if (!file) return ed.fail('E471: Argument required');
      const old = b.name;
      const cc = { ...c, given: false, arg: file };
      if (writeFile(ed, cc)) {
        ed.altName = old;
        b.name = file;
        b.markSaved();
      }
      return undefined;
    }
    case 'wq': {
      if (writeFile(ed, c)) {
        if (checkQuit(ed, true)) doQuit(ed);
      }
      return undefined;
    }
    case 'xit':
    case 'exit': {
      if (b.modified || !b.name || b.isNew && false) {
        if (!writeFile(ed, c)) return undefined;
      }
      if (checkQuit(ed, c.bang)) doQuit(ed);
      return undefined;
    }
    case 'wall': {
      for (const x of ed.bufs) {
        if (!x.modified) continue;
        if (!x.name) return ed.fail(tr(ed, 'E141: No file name for buffer ' + x.id));
        const err = ed.io.write(x.name, x.text(), { append: false });
        if (err) return ed.fail(`"${x.name}" ${err}`);
        x.markSaved();
      }
      return undefined;
    }
    case 'wqall':
    case 'xall': {
      for (const x of ed.bufs) {
        if (!x.modified) continue;
        if (!x.name) return ed.fail('E141: No file name for buffer ' + x.id);
        const err = ed.io.write(x.name, x.text(), { append: false });
        if (err) return ed.fail(`"${x.name}" ${err}`);
        x.markSaved();
      }
      doQuit(ed);
      return undefined;
    }
    case 'quit':
      if (checkQuit(ed, c.bang)) doQuit(ed);
      return undefined;
    case 'qall':
    case 'quitall':
      if (checkQuit(ed, c.bang, true)) doQuit(ed);
      return undefined;
    case 'cquit':
      ed.exitCode = 1;
      doQuit(ed);
      return undefined;
    case 'edit':
    case 'visual':
    case 'view':
      if (f === 'view') b.readonly = true;
      editFile(ed, c);
      return undefined;
    case 'enew': {
      if (b.modified && !c.bang && !ed.o.hidden) return ed.fail(tr(ed, 'E37: No write since last change (add ! to override)', 'No write since last change (:quit! overrides)'));
      const nb = new Buf(null, '', { id: ed.nextBufId++ });
      ed.bufs.push(nb);
      switchBuffer(ed, nb);
      return undefined;
    }
    case 'read':
      return readCmd(ed, c);
    case 'file':
    case 'files':
      if (f === 'files') {
        ed.showLines([':' + ed.lastCmdline, ...bufList(ed)]);
        return undefined;
      }
      if (arg.trim()) {
        ed.altName = b.name;
        b.name = arg.trim();
      }
      showFileInfo(ed);
      return undefined;
    case 'ls':
    case 'buffers':
      ed.showLines([':' + ed.lastCmdline, ...bufList(ed)]);
      return undefined;
    case 'buffer': {
      const a = arg.trim();
      if (a === '') return undefined;
      let nb = null;
      if (a === '#') {
        nb = ed.altBuf;
        if (!nb) return ed.fail(tr(ed, 'E23: No alternate file'));
      } else if (/^\d+$/.test(a)) {
        nb = ed.bufs.find((x) => x.id === +a);
        if (!nb) return ed.fail(tr(ed, `E86: Buffer ${a} does not exist`));
      } else {
        const hits = ed.bufs.filter((x) => (x.name || '').includes(a));
        const exact = ed.bufs.find((x) => x.name === a);
        if (exact) nb = exact;
        else if (hits.length === 1) nb = hits[0];
        else if (hits.length > 1) return ed.fail(`E93: More than one match for ${a}`);
        else return ed.fail(`E94: No matching buffer for ${a}`);
      }
      return gotoBuf(ed, c, nb);
    }
    case 'bnext':
    case 'bprevious':
    case 'bNext':
    case 'bfirst':
    case 'blast': {
      const i = ed.bufs.indexOf(b);
      let j = i;
      if (f === 'bnext') j = i + 1;
      else if (f === 'bfirst') j = 0;
      else if (f === 'blast') j = ed.bufs.length - 1;
      else j = i - 1;
      if (j >= ed.bufs.length) j = 0;
      if (j < 0) j = ed.bufs.length - 1;
      return gotoBuf(ed, c, ed.bufs[j]);
    }
    case 'bdelete':
    case 'bwipeout':
    case 'bunload': {
      let target = b;
      const a = arg.trim();
      if (/^\d+$/.test(a)) {
        target = ed.bufs.find((x) => x.id === +a);
        if (!target) return ed.fail(tr(ed, `E516: No buffers were deleted: ${f === 'bdelete' ? 'bd' : f} ${a}`));
      }
      if (target.modified && !c.bang) return ed.fail(tr(ed, `E89: No write since last change for buffer ${target.id} (add ! to override)`));
      if (ed.bufs.length === 1) {
        if (target === b) {
          target.load('');
          target.name = null;
          ed.row = 0;
          ed.col = 0;
        }
        return undefined;
      }
      const idx = ed.bufs.indexOf(target);
      ed.bufs.splice(idx, 1);
      if (target === b) {
        const nb = ed.altBuf && ed.bufs.includes(ed.altBuf) ? ed.altBuf : ed.bufs[Math.min(idx, ed.bufs.length - 1)];
        switchBuffer(ed, nb);
        showFileInfo(ed);
      }
      return undefined;
    }
    case 'delete':
    case 'yank': {
      const t = takeRegCount(ed, arg, c.line2);
      if (t.err) return ed.fail(t.err);
      let l1 = c.line1;
      let l2 = c.line2;
      if (t.count != null) {
        l1 = l2;
        l2 = Math.min(L.length, l1 + t.count - 1);
      }
      const lines = L.slice(l1 - 1, l2);
      if (f === 'yank') {
        ed.regs.yank(t.reg, { lines, type: 'line' });
        if (lines.length > ed.o.report) ed.setMsg(`${lines.length} lines yanked${t.reg ? ` into "${t.reg}` : ''}`);
        return undefined;
      }
      ed.regs.del(t.reg, { lines, type: 'line' }, false, false);
      b.deleteLines(l1 - 1, l2 - l1 + 1);
      ed.row = Math.min(l1 - 1, b.lines.length - 1);
      ed.col = firstNonBlank(b.lines[ed.row]);
      ed.updateWant();
      ed.report(-lines.length);
      return undefined;
    }
    case 'put': {
      const reg = arg.trim() || null;
      const cc = ed.regs.get(reg);
      if (!cc) return ed.fail(`E353: Nothing in register ${reg || '"'}`);
      const lines = cc.lines.slice();
      const at = c.line2; // 0 이면 맨 앞
      const row = c.bang ? Math.max(at - 1, 0) : at;
      b.insertLines(row, lines);
      ed.row = row + lines.length - 1;
      ed.col = firstNonBlank(b.lines[ed.row]);
      ed.updateWant();
      ed.report(lines.length);
      return undefined;
    }
    case 'move': {
      const dest = evalAddr(ed, arg);
      if (dest == null) return undefined;
      if (dest >= c.line1 && dest < c.line2) return ed.fail(tr(ed, 'E134: Cannot move a range of lines into itself'));
      const n = c.line2 - c.line1 + 1;
      const lines = L.slice(c.line1 - 1, c.line2);
      if (dest === c.line1 - 1 || dest === c.line2) {
        ed.row = c.line2 - 1;
        return undefined;
      }
      if (dest > c.line2) {
        b.insertLines(dest, lines);
        b.deleteLines(c.line1 - 1, n);
        ed.row = dest - 1;
      } else {
        b.deleteLines(c.line1 - 1, n);
        b.insertLines(dest, lines);
        ed.row = dest + n - 1;
      }
      ed.col = firstNonBlank(b.lines[ed.row]);
      ed.updateWant();
      if (n > ed.o.report) ed.setMsg(`${n} lines moved`);
      return undefined;
    }
    case 'copy':
    case 't': {
      const dest = evalAddr(ed, arg);
      if (dest == null) return undefined;
      const lines = L.slice(c.line1 - 1, c.line2);
      b.insertLines(dest, lines);
      ed.row = dest + lines.length - 1;
      ed.col = firstNonBlank(b.lines[ed.row]);
      ed.updateWant();
      ed.report(lines.length);
      return undefined;
    }
    case 'join': {
      let l1 = c.line1;
      let l2 = c.line2;
      const m = /^(\d+)\s*$/.exec(arg);
      let count;
      if (m) {
        l1 = l2;
        count = parseInt(m[1], 10);
      } else if (arg.trim() !== '') return ed.fail('E488: Trailing characters: ' + arg.trim());
      else count = l1 === l2 ? 2 : l2 - l1 + 1;
      if (!joinLines(ed, l1 - 1, count, !c.bang)) return ed.fail();
      return undefined;
    }
    case '>':
    case '<':
    case '>>':
    case '<<':
    default:
      break;
  }
  if (f[0] === '>' || f[0] === '<') {
    const amt = f.length;
    let l1 = c.line1;
    let l2 = c.line2;
    const m = /^(\d+)\s*$/.exec(arg);
    if (m) {
      l1 = l2;
      l2 = Math.min(L.length, l1 + parseInt(m[1], 10) - 1);
    }
    shiftRows(ed, l1 - 1, l2 - 1, f[0] === '>' ? 1 : -1, amt);
    ed.row = l2 - 1;
    ed.col = firstNonBlank(b.lines[ed.row]);
    ed.updateWant();
    const n = l2 - l1 + 1;
    if (n > ed.o.report) ed.setMsg(`${n} ${plural(n, 'line', 'lines')} ${f[0]}ed ${amt} ${plural(amt, 'time', 'times')}`);
    return undefined;
  }
  switch (f) {
    case 'normal':
      return normalCmd(ed, c);
    case 'substitute':
    case '&':
    case '&&':
    case '~':
      return f === 'substitute' ? substitute(ed, c) : repeatSub(ed, c);
    case 'global':
    case 'vglobal':
      return globalCmd(ed, c);
    case 'sort':
      return sortCmd(ed, c);
    case 'retab':
      return retabCmd(ed, c);
    case 'print':
      return printLines(ed, c, 'print');
    case 'number':
    case '#':
      return printLines(ed, c, 'number');
    case 'list':
      return printLines(ed, c, 'list');
    case '=':
      ed.setMsg(String(c.given ? c.line2 : L.length));
      return undefined;
    case 'set':
    case 'setlocal':
    case 'setglobal': {
      const r = setOptions(ed, arg);
      if (r.error) return ed.fail(r.error);
      if (r.lines.length === 1 && !r.listing) ed.setMsg(r.lines[0]);
      else if (r.lines.length) ed.showLines([':' + ed.lastCmdline, ...r.lines]);
      return undefined;
    }
    case 'mark':
    case 'k': {
      const name = arg.trim();
      if (name.length !== 1 || !/[a-zA-Z'`\[\]<>]/.test(name)) return ed.fail(name === '' ? 'E471: Argument required' : 'E191: Argument must be a letter or forward/backward quote');
      const pos = { row: c.line2 - 1, col: 0 };
      if (/[A-Z]/.test(name)) ed.fmarks[name] = { ...pos, buf: b.id };
      else b.marks[name === '`' ? "'" : name] = pos;
      return undefined;
    }
    case 'marks':
      return showMarks(ed);
    case 'registers':
    case 'display':
      ed.showLines([':' + ed.lastCmdline, ...ed.regs.list(arg.trim() || null)]);
      return undefined;
    case 'undo': {
      const a = arg.trim();
      if (/^\d+$/.test(a)) return undoTo(ed, parseInt(a, 10));
      ed.commit();
      ed.undo(1);
      return undefined;
    }
    case 'redo':
      ed.commit();
      ed.redo(1);
      return undefined;
    case 'earlier':
    case 'later':
      return earlierLater(ed, f === 'earlier' ? -1 : 1, arg.trim());
    case 'undojoin':
    case 'undolist':
    case 'digraphs':
      return undefined;
    case 'nohlsearch':
      ed.hlOff = true;
      return undefined;
    case 'version':
      ed.showLines([':' + ed.lastCmdline, ...versionText(ed)]);
      return undefined;
    case 'help':
      return helpCmd(ed, arg.trim());
    case 'intro':
      ed.intro = true;
      return undefined;
    case 'pwd':
      ed.setMsg(ed.io.cwd ? ed.io.cwd() : '.');
      return undefined;
    case 'cd':
      return undefined;
    case 'jumps':
    case 'changes': {
      const list = f === 'jumps' ? b.jumps : b.changes;
      const out = [f === 'jumps' ? ' jump line  col file/text' : 'change line  col text'];
      list.forEach((p, i) => out.push(`${String(list.length - i).padStart(3)} ${String(p.row + 1).padStart(5)} ${String(p.col).padStart(4)} ${L[p.row] || ''}`));
      out.push('>');
      ed.showLines([':' + f, ...out]);
      return undefined;
    }
    case 'startinsert': {
      if (c.bang) ed.col = L[ed.row].length;
      ed.mode = 'insert';
      startInsert(ed, { kind: c.bang ? 'A' : 'i', count: 1 });
      return undefined;
    }
    case 'stopinsert':
      return undefined;
    case 'split':
    case 'vsplit':
    case 'new':
    case 'vnew':
    case 'only':
    case 'close':
    case 'wincmd':
      ed.setMsg(f === 'only' ? 'Already only one window' : 'Window splitting is not supported in this simulator');
      return undefined;
    case 'echo': {
      let t = arg.trim();
      const m = /^(["'])(.*)\1$/.exec(t);
      if (m) t = m[2];
      ed.setMsg(t);
      return undefined;
    }
    case 'silent': {
      const saved = ed.msg;
      const r = exec(ed, arg.replace(/^!/, ''));
      const restore = () => {
        ed.msg = saved;
        if (ed.hit && !ed.hit.keep) ed.hit = null;
      };
      if (isThen(r)) return r.then(restore);
      restore();
      return undefined;
    }
    case 'source': {
      const file = arg.trim();
      const t = ed.io.read ? ed.io.read(file) : null;
      if (t == null) return ed.fail(tr(ed, `E484: Can't open file ${file}`));
      return eachSeq(t.split('\n'), (l) => exec(ed, l));
    }
    case '@':
    case '*': {
      let r = arg.trim()[0] || '@';
      if (r === '@' || (r === ':' && false)) r = ed.lastAtReg || ':';
      let text;
      if (r === ':') {
        if (ed.lastCmdline == null) return ed.fail('E30: No previous command line');
        text = ed.lastCmdline;
      } else {
        const cc = ed.regs.get(r);
        if (!cc) return ed.fail(`E748: No previously used register`);
        text = cc.lines.join('\n');
      }
      ed.lastAtReg = r;
      return eachSeq(text.split('\n'), (l) => exec(ed, l));
    }
    case '!': {
      const cmd = expandPercent(ed, arg + (c.raw.startsWith(' ') ? '' : ''));
      const full = c.raw.replace(/^\s+/, '');
      if (c.given) return filterLines(ed, c, full);
      if (!ed.io.run) return ed.fail('E145: Shell commands not allowed here');
      const text = expandPercent(ed, full);
      return ed.io.run(text, '').then((r) => {
        const lines = r.out === '' ? [] : r.out.replace(/\n$/, '').split('\n');
        ed.hit = { lines: [':!' + full, ...lines, ''].slice(0, -1).concat(lines.length ? [] : []) };
        ed.hit.lines = [':!' + full, ...lines];
      });
    }
    case 'left':
    case 'right':
    case 'center':
      return alignCmd(ed, c);
    case 'redraw':
    case 'syntax':
    case 'stop':
    case 'suspend':
    case 'mksession':
      return undefined;
    case 'append':
      return ed.fail(tr(ed, 'E492: Not an editor command: append'));
    case 'next':
    case 'previous':
    case 'Next':
    case 'first':
    case 'last':
    case 'rewind':
    case 'args':
      return ed.fail(tr(ed, 'E163: There is only one file to edit'));
    default:
      return ed.fail(tr(ed, `E492: Not an editor command: ${f}`));
  }
}

