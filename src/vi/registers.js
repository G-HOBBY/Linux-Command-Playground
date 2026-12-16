// 레지스터. 내용은 { lines: string[], type: 'char'|'line'|'block' }
export class Registers {
  constructor(ed) {
    this.ed = ed;
    this.r = {};
    this.ptr = null;
  }

  static valid(name) {
    return /^[a-zA-Z0-9"\-_.:%#\/*+]$/.test(name);
  }

  get(name) {
    if (name == null || name === '"') {
      if (!this.ptr) return null;
      return this.r[this.ptr] || null;
    }
    if (name === '*' || name === '+') return this.r['"'] || (this.ptr ? this.r[this.ptr] : null) || null;
    if (name === '_') return null;
    if (name === '.') return this.ed.lastInsert ? { lines: this.ed.lastInsert.split('\n'), type: 'char' } : null;
    if (name === ':') return this.ed.lastCmdline != null ? { lines: [this.ed.lastCmdline], type: 'char' } : null;
    if (name === '/') return this.ed.lastSearch ? { lines: [this.ed.lastSearch.pat], type: 'char' } : null;
    if (name === '%') return this.ed.b.name ? { lines: [this.ed.b.name], type: 'char' } : null;
    if (name === '#') return this.ed.altName ? { lines: [this.ed.altName], type: 'char' } : null;
    return this.r[name.toLowerCase()] || null;
  }

  store(name, content) {
    if (/[A-Z]/.test(name)) {
      const lo = name.toLowerCase();
      const old = this.r[lo];
      if (!old) this.r[lo] = clone(content);
      else if (old.type === 'line' || content.type === 'line') {
        this.r[lo] = { lines: old.lines.concat(content.lines), type: 'line' };
      } else {
        const l = old.lines.slice();
        l[l.length - 1] += content.lines[0];
        this.r[lo] = { lines: l.concat(content.lines.slice(1)), type: old.type, width: old.width };
      }
      this.ptr = lo;
    } else {
      this.r[name] = clone(content);
      this.ptr = name;
    }
  }

  // 복사(y). 이름이 없으면 "0
  yank(name, content) {
    if (name === '_') return;
    this.store(name || '0', content);
  }

  // 삭제(d, c, x ...). small: 한 줄 안, reg1: % ( ) ` / ? n N { } 모션
  del(name, content, small, reg1) {
    if (name === '_') return;
    if (name) this.store(name, content);
    if (!small || reg1) {
      for (let i = 9; i > 1; i--) {
        if (this.r[String(i - 1)]) this.r[String(i)] = this.r[String(i - 1)];
      }
      this.r['1'] = clone(content);
      if (!name) this.ptr = '1';
    }
    if (!name && small) {
      this.r['-'] = clone(content);
      this.ptr = '-';
    }
  }

  // :registers 출력용 줄
  list(filter) {
    const out = ['Type Name Content'];
    const names = ['"', ...'0123456789'.split(''), ...'abcdefghijklmnopqrstuvwxyz'.split(''), '-', '.', ':', '%', '/'];
    for (const n of names) {
      if (filter && !filter.includes(n)) continue;
      const c = this.get(n);
      if (!c) continue;
      const t = c.type === 'line' ? 'l' : c.type === 'block' ? 'b' : 'c';
      let txt = c.lines.join('^J');
      if (c.type === 'line') txt += '^J';
      txt = txt.replace(/\t/g, '^I').replace(/\x1b/g, '^[');
      out.push(`  ${t}  "${n}   ${txt}`);
    }
    return out;
  }
}

function clone(c) {
  return { lines: c.lines.slice(), type: c.type, width: c.width };
}
