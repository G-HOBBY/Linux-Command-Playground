// :set 옵션 정의와 처리
// [이름, 약어, 종류(b/n/s), 기본값]
const DEFS = [
  ['autoindent', 'ai', 'b', false], ['autowrite', 'aw', 'b', false], ['background', 'bg', 's', 'dark'],
  ['backspace', 'bs', 's', 'indent,eol,start'], ['backup', 'bk', 'b', false], ['binary', 'bin', 'b', false],
  ['cindent', 'cin', 'b', false], ['cmdheight', 'ch', 'n', 1], ['colorcolumn', 'cc', 's', ''],
  ['compatible', 'cp', 'b', false], ['cpoptions', 'cpo', 's', 'aABceFs'], ['cursorcolumn', 'cuc', 'b', false],
  ['cursorline', 'cul', 'b', false], ['display', 'dy', 's', 'truncate'], ['edcompatible', 'ed', 'b', false],
  ['encoding', 'enc', 's', 'utf-8'], ['endofline', 'eol', 'b', true], ['equalprg', 'ep', 's', ''],
  ['errorbells', 'eb', 'b', false], ['expandtab', 'et', 'b', false], ['fileencoding', 'fenc', 's', 'utf-8'],
  ['fileformat', 'ff', 's', 'unix'], ['fixendofline', 'fixeol', 'b', true], ['formatoptions', 'fo', 's', 'tcq'],
  ['hidden', 'hid', 'b', false], ['history', 'hi', 'n', 200], ['hlsearch', 'hls', 'b', false],
  ['ignorecase', 'ic', 'b', false], ['incsearch', 'is', 'b', true], ['iskeyword', 'isk', 's', '@,48-57,_,192-255'],
  ['joinspaces', 'js', 'b', true], ['laststatus', 'ls', 'n', 1], ['lazyredraw', 'lz', 'b', false],
  ['list', 'list', 'b', false], ['listchars', 'lcs', 's', 'eol:$'], ['magic', 'magic', 'b', true],
  ['matchpairs', 'mps', 's', '(:),{:},[:]'], ['mesg', 'mesg', 'b', true], ['modifiable', 'ma', 'b', true],
  ['modified', 'mod', 'b', false], ['mouse', 'mouse', 's', ''], ['novice', 'novice', 'b', false],
  ['nrformats', 'nf', 's', 'bin,hex'], ['number', 'nu', 'b', false], ['numberwidth', 'nuw', 'n', 4],
  ['paste', 'paste', 'b', false], ['prompt', 'prompt', 'b', true], ['readonly', 'ro', 'b', false],
  ['redraw', 'redraw', 'b', false], ['relativenumber', 'rnu', 'b', false], ['report', 'report', 'n', 2],
  ['ruler', 'ru', 'b', true], ['scroll', 'scr', 'n', 0], ['scrolloff', 'so', 'n', 5],
  ['shiftround', 'sr', 'b', false], ['shiftwidth', 'sw', 'n', 8], ['shortmess', 'shm', 's', 'filnxtToOS'],
  ['showcmd', 'sc', 'b', true], ['showmatch', 'sm', 'b', false], ['showmode', 'smd', 'b', true],
  ['sidescroll', 'ss', 'n', 0], ['smartcase', 'scs', 'b', false], ['smartindent', 'si', 'b', false],
  ['softtabstop', 'sts', 'n', 0], ['startofline', 'sol', 'b', true], ['swapfile', 'swf', 'b', true],
  ['syntax', 'syn', 's', ''], ['tabstop', 'ts', 'n', 8], ['terse', 'terse', 'b', false],
  ['textwidth', 'tw', 'n', 0], ['tildeop', 'top', 'b', false], ['undolevels', 'ul', 'n', 1000],
  ['warn', 'warn', 'b', true], ['whichwrap', 'ww', 's', 'b,s'], ['wildmenu', 'wmnu', 'b', true],
  ['wrap', 'wrap', 'b', true], ['wrapmargin', 'wm', 'n', 0], ['wrapscan', 'ws', 'b', true],
  ['write', 'write', 'b', true],
];

const BY_NAME = new Map();
for (const d of DEFS) {
  BY_NAME.set(d[0], d);
  BY_NAME.set(d[1], d);
}

export function findOption(name) {
  return BY_NAME.get(name) || null;
}

const COMMA_LIST = new Set(['backspace', 'nrformats', 'whichwrap', 'iskeyword', 'matchpairs', 'listchars', 'display', 'formatoptions_x', 'mouse_x']);

// 풍미(flavor)별 기본값. compatible 이거나 전통 vi 이면 vi 쪽 값
export function defaultsFor(flavor) {
  const o = {};
  for (const d of DEFS) o[d[0]] = d[3];
  const vi = flavor.kind === 'vi';
  const compat = vi || !!flavor.compatible;
  o.compatible = compat;
  o.ruler = !!flavor.ruler;
  o.showmode = !!flavor.showmode;
  if (compat) {
    o.backspace = '';
    o.scrolloff = 0;
    o.incsearch = false;
    o.showcmd = false;
    o.nrformats = 'octal,hex';
    o.history = vi ? 0 : 50;
    o.whichwrap = '';
    o.display = '';
    o.shortmess = 'S';
    o.wildmenu = false;
    o.endofline = true;
  } else if (flavor.kind !== 'vim') {
    o.scrolloff = 0;
  }
  if (vi) o.report = 5;
  return o;
}

export function showOpt(def, val) {
  const [name, , type] = def;
  if (type === 'b') return val ? '  ' + name : 'no' + name;
  return '  ' + name + '=' + val;
}

function splitTokens(s) {
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) {
      cur += s[i + 1];
      i++;
    } else if (c === ' ' || c === '\t') {
      if (cur) out.push(cur);
      cur = '';
    } else cur += c;
  }
  if (cur) out.push(cur);
  return out;
}

const BS_NUM = ['', 'indent,eol', 'indent,eol,start', 'indent,eol,nostop'];

// 반환: { lines: string[], error: string|null }
export function setOptions(ed, arg) {
  const out = [];
  const toks = splitTokens(arg);
  if (toks.length === 0) {
    return { lines: listOptions(ed, false), error: null, listing: true };
  }
  for (const tok of toks) {
    if (tok === 'all') return { lines: listOptions(ed, true), error: null, listing: true };
    if (tok === 'all&') {
      const dflt = defaultsFor(ed.flavor);
      for (const k of Object.keys(dflt)) ed.o[k] = dflt[k];
      continue;
    }
    const m = /^([a-zA-Z0-9_]*)(.*)$/.exec(tok);
    let name = m[1];
    const rest = m[2];
    let def = findOption(name);
    let neg = false;
    let inv = false;
    if (!def && name.startsWith('no')) {
      const d = findOption(name.slice(2));
      if (d) {
        def = d;
        neg = true;
      }
    }
    if (!def && name.startsWith('inv')) {
      const d = findOption(name.slice(3));
      if (d) {
        def = d;
        inv = true;
      }
    }
    if (!def) return { lines: out, error: 'E518: Unknown option: ' + name };
    const [full, , type] = def;
    const cur = ed.o[full];
    let op = '';
    let val = '';
    if (rest === '') op = '';
    else if (rest === '?' || rest === '!' || rest === '&' || rest === '&vim' || rest === '&vi') op = rest[0] + (rest.length > 1 ? rest.slice(1) : '');
    else {
      const mm = /^([+\-^]?[=:])(.*)$/.exec(rest);
      if (!mm) return { lines: out, error: 'E488: Trailing characters: ' + rest };
      op = mm[1];
      val = mm[2];
    }
    if (op === '?') {
      out.push(showOpt(def, cur));
      continue;
    }
    if (op[0] === '&') {
      const d = defaultsFor(ed.flavor);
      setValue(ed, full, op === '&vi' ? defaultsFor({ ...ed.flavor, kind: 'vi' })[full] : d[full]);
      continue;
    }
    if (type === 'b') {
      if (op === '!' || inv) setValue(ed, full, !cur);
      else if (op === '') setValue(ed, full, !neg);
      else return { lines: out, error: 'E474: Invalid argument: ' + tok };
      continue;
    }
    if (neg || inv || op === '!') return { lines: out, error: 'E474: Invalid argument: ' + tok };
    if (op === '') {
      out.push(showOpt(def, cur));
      continue;
    }
    if (type === 'n') {
      if (!/^-?\d+$/.test(val)) return { lines: out, error: 'E521: Number required after =: ' + tok };
      const n = parseInt(val, 10);
      let nv = n;
      if (op[0] === '+') nv = cur + n;
      else if (op[0] === '-') nv = cur - n;
      else if (op[0] === '^') nv = cur * n;
      if ((full === 'tabstop' || full === 'numberwidth') && nv <= 0) return { lines: out, error: 'E487: Argument must be positive: ' + tok };
      if (nv < 0 && full !== 'undolevels') return { lines: out, error: 'E487: Argument must be positive: ' + tok };
      setValue(ed, full, nv);
      continue;
    }
    let sv = val;
    if (full === 'backspace' && /^[0-3]$/.test(val)) sv = BS_NUM[+val];
    const sep = COMMA_LIST.has(full) ? ',' : '';
    if (op[0] === '+') sv = !cur ? sv : cur.split(sep || '\0').includes(sv) ? cur : cur + sep + sv;
    else if (op[0] === '^') sv = !cur ? sv : sv + sep + cur;
    else if (op[0] === '-') {
      if (sep) sv = cur.split(',').filter((x) => x !== sv).join(',');
      else sv = cur.split(sv).join('');
    }
    if (full === 'fileformat' && !['unix', 'dos', 'mac'].includes(sv)) return { lines: out, error: 'E474: Invalid argument: ' + tok };
    setValue(ed, full, sv);
  }
  return { lines: out, error: null };
}

function setValue(ed, full, v) {
  ed.o[full] = v;
  if (full === 'readonly') ed.b.readonly = v;
  if (full === 'modified' && !v) ed.b.markSaved();
  if (full === 'compatible' && v) {
    ed.o.backspace = '';
    ed.o.incsearch = false;
  }
}

function listOptions(ed, all) {
  const dflt = defaultsFor(ed.flavor);
  const items = [];
  for (const d of [...DEFS].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const full = d[0];
    if (!all && ed.o[full] === dflt[full]) continue;
    items.push(showOpt(d, ed.o[full]));
  }
  const cols = Math.max(1, Math.floor(ed.size.cols / 20));
  const lines = ['--- Options ---'];
  for (let i = 0; i < items.length; i += cols) {
    lines.push(items.slice(i, i + cols).map((s) => s.padEnd(20)).join('').trimEnd());
  }
  return lines;
}

export function effectiveSw(o) {
  return o.shiftwidth > 0 ? o.shiftwidth : o.tabstop;
}
