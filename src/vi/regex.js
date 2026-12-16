// vim 정규식 -> JS RegExp 변환, 버퍼 검색
// 지원하지 않는 것(미확인 또는 범위 밖): \%V \%[ ] \%23l \%23c, \& 결합, 후방탐색의 줄 경계 세부 동작
const WORD = '0-9A-Za-z_\\u00c0-\\uffff';

const CLASS_ESC = {
  s: ' \\t', d: '0-9', w: '0-9A-Za-z_', a: 'A-Za-z', l: 'a-z', u: 'A-Z', x: '0-9A-Fa-f',
  o: '0-7', h: 'A-Za-z_', i: '0-9A-Za-z_\\u00c0-\\uffff', k: WORD, f: '0-9A-Za-z_\\/.\\-+,#$%~=\\u00c0-\\uffff', p: ' -~\\u00a0-\\uffff',
};

const POSIX = {
  alpha: 'A-Za-z', digit: '0-9', alnum: '0-9A-Za-z', lower: 'a-z', upper: 'A-Z', space: ' \\t\\r\\f\\v',
  blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9A-Fa-f', cntrl: '\\x00-\\x1f\\x7f',
  print: ' -~', graph: '!-~', return: '\\r', tab: '\\t', escape: '\\x1b', backspace: '\\x08',
};

function escLit(c) {
  return /[\\^$.*+?()[\]{}|\/-]/.test(c) ? '\\' + c : c;
}

export function escapeForVim(s, magicSlash = true) {
  return s.replace(/[\\\/.*$^~\[\]]/g, '\\$&');
}

function parseCollection(p, i, state) {
  // i 는 '[' 다음 위치. 닫는 ']' 가 없으면 null
  let j = i;
  let neg = false;
  if (p[j] === '^') {
    neg = true;
    j++;
  }
  let body = '';
  let hasNl = false;
  let first = true;
  let prev = null;
  const lit = (c) => '\\' + c;
  const piece = (c) => (/[\\\]\[^\-]/.test(c) ? lit(c) : c);
  while (j < p.length) {
    let c = p[j];
    if (c === ']' && !first) {
      if (neg && !hasNl) body += '\\n';
      return { src: '[' + (neg ? '^' : '') + body + ']', next: j + 1, nl: hasNl || neg };
    }
    first = false;
    if (c === '[' && p[j + 1] === ':') {
      const m = /^\[:([a-z]+):\]/.exec(p.slice(j));
      if (m && POSIX[m[1]]) {
        body += POSIX[m[1]];
        j += m[0].length;
        prev = null;
        continue;
      }
    }
    let ch = c;
    if (c === '\\' && j + 1 < p.length) {
      const e = p[j + 1];
      const map = { e: '\x1b', t: '\t', r: '\r', b: '\b', n: '\n', '\\': '\\', ']': ']', '^': '^', '-': '-' };
      if (e in map) {
        ch = map[e];
        if (e === 'n') hasNl = true;
        j++;
      } else ch = '\\';
    }
    if (p[j + 1] === '-' && p[j + 2] !== undefined && p[j + 2] !== ']') {
      let hi = p[j + 2];
      let adv = 3;
      if (hi === '\\' && p[j + 3] !== undefined) {
        const map = { e: '\x1b', t: '\t', r: '\r', b: '\b', '\\': '\\', ']': ']', '^': '^', '-': '-' };
        if (p[j + 3] in map) {
          hi = map[p[j + 3]];
          adv = 4;
        }
      }
      body += piece(ch) + '-' + piece(hi);
      j += adv;
      continue;
    }
    body += ch === '\n' ? '\\n' : ch === '\t' ? '\\t' : ch === '\r' ? '\\r' : ch === '\x1b' ? '\\x1b' : ch === '\b' ? '\\x08' : piece(ch);
    j++;
  }
  return null;
}

// 반환 { src, multi, ic, error }
export function translate(pat, ed) {
  let level = ed.o.magic ? 'm' : 'M';
  let multi = false;
  let ic = null;
  const top = { items: [], kind: 'top' };
  const stack = [top];
  let i = 0;
  const n = pat.length;
  const cur = () => stack[stack.length - 1];
  const push = (s) => cur().items.push(s);
  const lastAtomIdx = () => {
    const it = cur().items;
    if (!it.length) return -1;
    const l = it[it.length - 1];
    if (typeof l !== 'string' || l === '|') return -1;
    return it.length - 1;
  };
  const err = (e) => ({ error: e });
  const atStart = () => {
    const it = cur().items;
    return it.length === 0 || it[it.length - 1] === '|';
  };
  const dollarSpecial = (k) => {
    if (k >= n) return true;
    const rest = pat.slice(k);
    if (level === 'v') return rest[0] === '|' || rest[0] === ')' || rest[0] === '\n';
    return rest.startsWith('\\|') || rest.startsWith('\\)') || rest.startsWith('\\&') || rest.startsWith('\\n');
  };
  const quant = (q) => {
    const k = lastAtomIdx();
    if (k < 0) {
      push(escLit(q[0]) + q.slice(1));
      return;
    }
    cur().items[k] += q;
  };

  while (i < n) {
    const c = pat[i];
    let esc = false;
    let ch = c;
    if (c === '\\') {
      if (i + 1 >= n) {
        push('\\\\');
        i++;
        continue;
      }
      esc = true;
      ch = pat[i + 1];
      i += 2;
    } else i++;

    // 이 문자가 "특수 의미"인지 판정
    const grpChars = '()|+=?{@%<>&';
    let special = false;
    if (grpChars.includes(ch)) special = level === 'v' ? !esc : esc;
    else if ('.*[~'.includes(ch)) special = level === 'm' || level === 'v' ? !esc : esc;
    else if (ch === '^' || ch === '$') special = !esc;
    else special = false;

    if (!special && !esc) {
      // 일반 글자
      if (ch === '^' || ch === '$') {
        push('\\' + ch);
      } else push(escLit(ch));
      continue;
    }

    if (esc && !special) {
      // 백슬래시 + 글자: 문자 클래스, 이스케이프 등
      const lc = ch.toLowerCase();
      if ('sdwalu'.includes(lc) || 'xohikfp'.includes(lc)) {
        const base = CLASS_ESC[lc];
        const neg = ch !== lc && ch !== 'x' || (ch === 'X' || ch === 'O' || ch === 'H' || ch === 'S' || ch === 'D' || ch === 'W' || ch === 'A' || ch === 'L' || ch === 'U');
        const isUpper = ch !== lc;
        // 'i k f p' 의 대문자는 숫자 제외 변형이라 단순화
        if (isUpper && 'ikfp'.includes(lc)) push('[' + base + ']');
        else push('[' + (isUpper ? '^' : '') + base + ']');
        continue;
      }
      if (ch === '_') {
        const nx = pat[i];
        i++;
        if (nx === undefined) return err('E63: Invalid use of \\_');
        multi = true;
        if (nx === '^') {
          push('^');
        } else if (nx === '$') {
          push('$');
        } else if (nx === '.') {
          push('[\\s\\S]');
        } else if (nx === '[') {
          const r = parseCollection(pat, i, null);
          if (!r) return err('E769: Missing ] after \\_[');
          i = r.next;
          push(r.src.replace(/^\[(\^?)/, '[$1\\n'));
        } else {
          const l2 = nx.toLowerCase();
          if (CLASS_ESC[l2]) push('[' + (nx !== l2 ? '^' : '') + CLASS_ESC[l2] + (nx === l2 ? '\\n' : '') + ']' + '');
          else return err('E63: Invalid use of \\_');
        }
        continue;
      }
      switch (ch) {
        case 'n': multi = true; push('\\n'); break;
        case 't': push('\\t'); break;
        case 'e': push('\\x1b'); break;
        case 'r': push('\\r'); break;
        case 'b': push('\\x08'); break;
        case 'c': ic = true; break;
        case 'C': ic = false; break;
        case 'v': level = 'v'; break;
        case 'm': level = 'm'; break;
        case 'M': level = 'M'; break;
        case 'V': level = 'V'; break;
        case 'z': {
          const nx = pat[i++];
          if (nx === 's') push({ zs: true });
          else if (nx === 'e') push({ ze: true });
          else return err('E68: Invalid character after \\z');
          break;
        }
        case '1': case '2': case '3': case '4': case '5': case '6': case '7': case '8': case '9':
          push('\\' + ch);
          break;
        case '/': push('\\/'); break;
        default:
          push(escLit(ch));
      }
      continue;
    }

    // 여기부터 특수 의미
    if (ch === '^') {
      if (atStart()) push('^');
      else push('\\^');
    } else if (ch === '$') {
      if (dollarSpecial(i)) push('$');
      else push('\\$');
    } else if (ch === '.') push('[^\\n]');
    else if (ch === '*') {
      if (lastAtomIdx() < 0) push('\\*');
      else quant('*');
    } else if (ch === '~') {
      const r = ed.lastSub ? ed.lastSub.rep : '';
      push(r ? [...r].map(escLit).join('') : '(?:)');
    } else if (ch === '[') {
      const r = parseCollection(pat, i, null);
      if (!r) push('\\[');
      else {
        i = r.next;
        if (r.nl) multi = multi || /\\n/.test(r.src) && false;
        push(r.src);
        if (/\\n/.test(r.src)) multi = true;
      }
    } else if (ch === '(') {
      stack.push({ items: [], kind: 'cap' });
    } else if (ch === ')') {
      if (stack.length === 1) return err('E55: Unmatched ' + (level === 'v' ? '' : '\\') + ')');
      const g = stack.pop();
      const inner = joinItems(g.items);
      push((g.kind === 'cap' ? '(' : '(?:') + inner.src + ')');
    } else if (ch === '|') push('|');
    else if (ch === '+') quant('+');
    else if (ch === '=' || ch === '?') quant('?');
    else if (ch === '{') {
      let j = i;
      let body = '';
      while (j < n && pat[j] !== '}') {
        if (pat[j] === '\\' && pat[j + 1] === '}') {
          j++;
          break;
        }
        body += pat[j];
        j++;
      }
      if (j >= n) return err('E554: Syntax error in ' + (level === 'v' ? '' : '\\') + '{...}');
      i = j + 1;
      let lazy = false;
      if (body.startsWith('-')) {
        lazy = true;
        body = body.slice(1);
      }
      let q;
      if (body === '') q = '*';
      else if (/^\d+$/.test(body)) q = '{' + body + '}';
      else if (/^\d+,$/.test(body)) q = '{' + body + '}';
      else if (/^,\d+$/.test(body)) q = '{0' + body + '}';
      else if (/^\d+,\d+$/.test(body)) q = '{' + body + '}';
      else return err('E554: Syntax error in ' + (level === 'v' ? '' : '\\') + '{...}');
      quant(q + (lazy ? '?' : ''));
    } else if (ch === '@') {
      let rest = pat.slice(i);
      const m = /^(\d*)(=|!|<=|<!|>)/.exec(rest);
      if (!m) return err('E59: Invalid character after ' + (level === 'v' ? '' : '\\') + '@');
      i += m[0].length;
      const k = lastAtomIdx();
      if (k < 0) return err('E64: @ follows nothing');
      const a = cur().items[k];
      const op = m[2];
      cur().items[k] = op === '=' ? `(?=${a})` : op === '!' ? `(?!${a})` : op === '<=' ? `(?<=${a})` : op === '<!' ? `(?<!${a})` : `(?:${a})`;
    } else if (ch === '%') {
      const nx = pat[i++];
      if (nx === '(') stack.push({ items: [], kind: 'nocap' });
      else if (nx === '^') push('(?<![\\s\\S])');
      else if (nx === '$') push('(?![\\s\\S])');
      else if (nx === 'd') {
        const m = /^\d+/.exec(pat.slice(i));
        if (!m) return err('E678: Invalid character after \\%[dxouU]');
        i += m[0].length;
        push(escLit(String.fromCharCode(+m[0])));
      } else if (nx === 'x' || nx === 'u' || nx === 'U' || nx === 'o') {
        const re = nx === 'x' ? /^[0-9a-fA-F]{1,2}/ : nx === 'o' ? /^[0-7]{1,4}/ : /^[0-9a-fA-F]{1,8}/;
        const m = re.exec(pat.slice(i));
        if (!m) return err('E678: Invalid character after \\%[dxouU]');
        i += m[0].length;
        push(escLit(String.fromCodePoint(parseInt(m[0], nx === 'o' ? 8 : 16))));
      } else return err('E71: Invalid character after ' + (level === 'v' ? '' : '\\') + '%');
    } else if (ch === '<') {
      push(`(?<![${WORD}])(?=[${WORD}])`);
    } else if (ch === '>') {
      push(`(?<=[${WORD}])(?![${WORD}])`);
    } else if (ch === '&') {
      push('&');
    }
  }
  if (stack.length > 1) return err('E54: Unmatched ' + (level === 'v' ? '' : '\\') + '(');
  const r = joinItems(top.items);
  return { src: r.src, multi, ic };
}

function joinItems(items) {
  const zi = items.findIndex((x) => typeof x === 'object' && x.zs);
  const ei = items.findIndex((x) => typeof x === 'object' && x.ze);
  const str = (a) => a.filter((x) => typeof x === 'string').join('');
  if (zi < 0 && ei < 0) return { src: str(items) };
  let s = '';
  const pre = zi >= 0 ? items.slice(0, zi) : [];
  const mid = items.slice(zi >= 0 ? zi + 1 : 0, ei >= 0 ? ei : items.length);
  const post = ei >= 0 ? items.slice(ei + 1) : [];
  if (zi >= 0) s += `(?<=${str(pre)})`;
  s += str(mid);
  if (ei >= 0) s += `(?=${str(post)})`;
  return { src: s };
}

const cache = new Map();

// 컴파일. 반환 { re, multi, src } 또는 { error }
export function compile(ed, pat, opts = {}) {
  const key = [pat, ed.o.magic, ed.o.ignorecase, ed.o.smartcase, !!opts.noSmart, ed.lastSub ? ed.lastSub.rep : ''].join('\x01');
  if (cache.has(key)) return cache.get(key);
  const t = translate(pat, ed);
  let res;
  if (t.error) res = { error: t.error };
  else {
    let ic = t.ic;
    if (ic == null) {
      ic = !!ed.o.ignorecase;
      if (ic && ed.o.smartcase && !opts.noSmart && /(^|[^\\])[A-Z]/.test(pat.replace(/\\[A-Za-z]/g, ''))) ic = false;
    }
    try {
      res = { re: new RegExp(t.src, 'g' + (ic ? 'i' : '') + (t.multi ? 'm' : '')), multi: t.multi, src: t.src };
    } catch (e) {
      res = { error: 'E383: Invalid search string: ' + pat };
    }
  }
  if (cache.size > 200) cache.clear();
  cache.set(key, res);
  return res;
}

// 버퍼 전체를 \n 으로 이은 문자열(여러 줄 패턴용)과 줄 시작 오프셋
export function joined(b) {
  if (b._jt === b.tick && b._jl === b.lines.length) return b._j;
  const starts = [];
  let off = 0;
  for (const l of b.lines) {
    starts.push(off);
    off += l.length + 1;
  }
  b._j = { text: b.lines.join('\n'), starts };
  b._jt = b.tick;
  b._jl = b.lines.length;
  return b._j;
}

export function offToPos(j, off) {
  let lo = 0;
  let hi = j.starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (j.starts[mid] <= off) lo = mid;
    else hi = mid - 1;
  }
  return { row: lo, col: off - j.starts[lo] };
}

export function posToOff(j, row, col) {
  return j.starts[row] + col;
}

// 한 줄 안의 모든 일치 [{col, len}]
export function lineMatches(comp, line) {
  const out = [];
  const re = comp.re;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(line))) {
    out.push({ col: m.index, len: m[0].length, m });
    if (m[0].length === 0) re.lastIndex++;
    if (re.lastIndex > line.length) break;
  }
  return out;
}

// 일치 하나 찾기. 반환 { row, col, endRow, endCol, wrapped, m } 또는 null
export function findMatch(ed, comp, from, dir, o = {}) {
  const b = ed.b;
  const wrap = o.wrap !== undefined ? o.wrap : ed.o.wrapscan;
  const accept = !!o.accept;
  const re = comp.re;
  if (comp.multi) {
    const j = joined(b);
    const startOff = posToOff(j, from.row, from.col);
    const all = [];
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(j.text))) {
      all.push(m);
      if (m[0].length === 0) re.lastIndex++;
      if (re.lastIndex > j.text.length) break;
    }
    const mk = (m, wrapped) => {
      const p = offToPos(j, m.index);
      const e = offToPos(j, m.index + m[0].length);
      return { row: p.row, col: p.col, endRow: e.row, endCol: e.col, wrapped, m };
    };
    if (dir > 0) {
      for (const m of all) if (accept ? m.index >= startOff : m.index > startOff) return mk(m, false);
      if (wrap && all.length) return mk(all[0], true);
    } else {
      for (let k = all.length - 1; k >= 0; k--) if (all[k].index < startOff) return mk(all[k], false);
      if (wrap && all.length) return mk(all[all.length - 1], true);
    }
    return null;
  }
  const lines = b.lines;
  const mkRow = (r, mm, wrapped) => ({ row: r, col: mm.col, endRow: r, endCol: mm.col + mm.len, wrapped, m: mm.m });
  if (dir > 0) {
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 1 && !wrap) return null;
      const r0 = pass === 0 ? from.row : 0;
      const r1 = pass === 0 ? lines.length - 1 : from.row;
      for (let r = r0; r <= r1; r++) {
        const ms = lineMatches(comp, lines[r]);
        for (const mm of ms) {
          if (pass === 0 && r === from.row && (accept ? mm.col < from.col : mm.col <= from.col)) continue;
          return mkRow(r, mm, pass === 1);
        }
      }
    }
  } else {
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 1 && !wrap) return null;
      const r0 = pass === 0 ? from.row : lines.length - 1;
      const r1 = pass === 0 ? 0 : from.row;
      for (let r = r0; r >= r1; r--) {
        const ms = lineMatches(comp, lines[r]);
        for (let k = ms.length - 1; k >= 0; k--) {
          const mm = ms[k];
          if (pass === 0 && r === from.row && mm.col >= from.col) continue;
          return mkRow(r, mm, pass === 1);
        }
      }
    }
  }
  return null;
}

// 치환문 전개. m 은 RegExp 일치 배열. 반환 문자열(줄바꿈은 \n 으로 들어감)
export function expandReplacement(rep, m, ed) {
  let out = '';
  let oneShot = null; // 'u' | 'l'
  let mode = null; // 'U' | 'L'
  const add = (s) => {
    for (const ch of s) {
      let c = ch;
      if (oneShot === 'u') c = c.toUpperCase();
      else if (oneShot === 'l') c = c.toLowerCase();
      else if (mode === 'U') c = c.toUpperCase();
      else if (mode === 'L') c = c.toLowerCase();
      oneShot = null;
      out += c;
    }
  };
  const magic = ed.o.magic;
  for (let i = 0; i < rep.length; i++) {
    const c = rep[i];
    if (c === '\\' && i + 1 < rep.length) {
      const e = rep[++i];
      if (e >= '0' && e <= '9') add(m[+e] ?? '');
      else if (e === 'n') out += '\0';
      else if (e === 'r') out += '\n';
      else if (e === 't') add('\t');
      else if (e === 'u') oneShot = 'u';
      else if (e === 'l') oneShot = 'l';
      else if (e === 'U') mode = 'U';
      else if (e === 'L') mode = 'L';
      else if (e === 'e' || e === 'E') {
        mode = null;
        oneShot = null;
      } else if (e === '&') add(magic ? '&' : m[0]);
      else if (e === '\n') out += '\n';
      else add(e);
    } else if (c === '&' && magic) add(m[0]);
    else if (c === '\r') out += '\n';
    else add(c);
  }
  return out;
}
