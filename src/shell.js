import { globToRegex, byName } from './commands/util.js';
import { FsError } from './vfs.js';
import { paceFor } from './pace.js';

class ShellError extends Error {}
export class Interrupt extends Error {}

function marker(name) {
  return `\u0002${name}\u0003`;
}

function expandVar(line, i, subs) {
  const rest = line.slice(i + 1);
  if (rest[0] === '?') return { v: marker('?'), i: i + 2 };
  if (rest[0] === '(') {
    let depth = 0;
    let j = i + 1;
    let q = null;
    for (; j < line.length; j++) {
      const ch = line[j];
      if (q) {
        if (ch === q) q = null;
        continue;
      }
      if (ch === "'" || ch === '"') q = ch;
      else if (ch === '(') depth++;
      else if (ch === ')' && --depth === 0) break;
    }
    if (j >= line.length) throw new ShellError("unexpected EOF while looking for matching `)'");
    subs.push(line.slice(i + 2, j));
    return { v: `\u0004${subs.length - 1}\u0005`, i: j + 1 };
  }
  let m = rest.match(/^\{([A-Za-z_][A-Za-z0-9_]*)(:-[^}]*)?\}/);
  if (m) return { v: marker(m[1] + (m[2] ?? '')), i: i + 1 + m[0].length };
  m = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
  if (m) return { v: marker(m[0]), i: i + 1 + m[0].length };
  return { v: '$', i: i + 1 };
}

function backtick(line, i, subs) {
  const j = line.indexOf('`', i + 1);
  if (j < 0) throw new ShellError("unexpected EOF while looking for matching ``'");
  subs.push(line.slice(i + 1, j));
  return { v: `\u0004${subs.length - 1}\u0005`, i: j + 1 };
}

export function tokenize(line, env) {
  const toks = [];
  const subs = (toks.subs = []);
  const n = line.length;
  let i = 0;
  while (i < n) {
    const c = line[i];
    if (c === ' ' || c === '\t') {
      i++;
      continue;
    }
    if (c === '#') break;
    if (c === '|') {
      if (line[i + 1] === '|') {
        toks.push({ op: '||' });
        i += 2;
      } else {
        toks.push({ op: '|' });
        i++;
      }
      continue;
    }
    if (c === '&') {
      if (line[i + 1] !== '&') throw new ShellError('background jobs are not supported');
      toks.push({ op: '&&' });
      i += 2;
      continue;
    }
    if (c === ';') {
      toks.push({ op: ';' });
      i++;
      continue;
    }
    if (line.startsWith('2>&1', i)) {
      toks.push({ op: '2>&1' });
      i += 4;
      continue;
    }
    if (c === '2' && line[i + 1] === '>') {
      const app = line[i + 2] === '>';
      toks.push({ op: app ? '2>>' : '2>' });
      i += app ? 3 : 2;
      continue;
    }
    if (c === '>') {
      if (line[i + 1] === '>') {
        toks.push({ op: '>>' });
        i += 2;
      } else {
        toks.push({ op: '>' });
        i++;
      }
      continue;
    }
    if (c === '<') {
      toks.push({ op: '<' });
      i++;
      continue;
    }
    let val = '';
    let glob = false;
    let quoted = false;
    while (i < n && !' \t|&;<>'.includes(line[i])) {
      const d = line[i];
      if (d === "'" || d === '"' || d === '\\') quoted = true;
      if (d === "'") {
        const j = line.indexOf("'", i + 1);
        if (j < 0) throw new ShellError("unexpected EOF while looking for matching `''");
        val += line.slice(i + 1, j);
        i = j + 1;
      } else if (d === '"') {
        i++;
        while (i < n && line[i] !== '"') {
          if (line[i] === '\\' && '"\\$`'.includes(line[i + 1] ?? '')) {
            val += line[i + 1];
            i += 2;
          } else if (line[i] === '$') {
            const r = expandVar(line, i, subs);
            val += r.v;
            i = r.i;
            } else if (line[i] === '`') {
            const r = backtick(line, i, subs);
            val += r.v;
            i = r.i;
          } else val += line[i++];
        }
        if (i >= n) throw new ShellError('unexpected EOF while looking for matching `"\'');
        i++;
      } else if (d === '`') {
        const r = backtick(line, i, subs);
        val += r.v;
        i = r.i;
      } else if (d === '\\') {
        val += line[i + 1] ?? '';
        i += 2;
      } else if (d === '$') {
        const r = expandVar(line, i, subs);
        val += r.v;
        i = r.i;
      } else if (d === '~' && val === '' && (i + 1 >= n || ' \t/|&;<>'.includes(line[i + 1]))) {
        val += env.HOME;
        i++;
      } else {
        if (d === '*' || d === '?') glob = true;
        val += d;
        i++;
      }
    }
    if (val !== '' || quoted) toks.push({ word: val, glob, quoted });
  }
  return toks;
}

function parse(toks) {
  const seq = [];
  let sep = null;
  let pipeline = [];
  let cmd = { argv: [], redirs: [] };
  const endCmd = () => {
    if (!cmd.argv.length && !cmd.redirs.length) throw new ShellError("syntax error near unexpected token `|'");
    pipeline.push(cmd);
    cmd = { argv: [], redirs: [] };
  };
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.word !== undefined) cmd.argv.push(t);
    else if (t.op === '2>&1') cmd.redirs.push({ op: '2>&1' });
    else if (['>', '>>', '<', '2>', '2>>'].includes(t.op)) {
      const target = toks[++k];
      if (!target || target.word === undefined) throw new ShellError("syntax error near unexpected token `newline'");
      cmd.redirs.push({ op: t.op, target: target.word });
    } else if (t.op === '|') {
      if (!cmd.argv.length) throw new ShellError("syntax error near unexpected token `|'");
      endCmd();
    } else {
      if (!cmd.argv.length && !cmd.redirs.length) {
        if (t.op === ';' && !pipeline.length) throw new ShellError("syntax error near unexpected token `;'");
        throw new ShellError(`syntax error near unexpected token \`${t.op}'`);
      }
      endCmd();
      seq.push({ sep, pipeline });
      sep = t.op;
      pipeline = [];
    }
  }
  if (cmd.argv.length || cmd.redirs.length) endCmd();
  else if (pipeline.length) throw new ShellError("syntax error near unexpected token `newline'");
  if (pipeline.length) seq.push({ sep, pipeline });
  return seq;
}

// 최상위 ';'로 문장을 나눈다. 따옴표, $( ), for/if 블록 안의 ';'는 건드리지 않는다.
export function splitTop(line) {
  const parts = [];
  let start = 0;
  let paren = 0;
  let kw = 0;
  let atCmd = true;
  let q = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === q) q = '';
      else if (c === '\\' && q === '"') i++;
      continue;
    }
    if (c === "'" || c === '"') { q = c; atCmd = false; continue; }
    if (c === '\\') { i++; atCmd = false; continue; }
    if (c === '$' && line[i + 1] === '(') { paren++; i++; continue; }
    if (paren) {
      if (c === '(') paren++;
      else if (c === ')') paren--;
      continue;
    }
    if (c === ';' || c === '&' || c === '|' || c === '\n') {
      if (c === ';' && kw === 0) {
        parts.push(line.slice(start, i));
        start = i + 1;
      }
      atCmd = true;
      continue;
    }
    if (/\s/.test(c)) continue;
    const m = /^[A-Za-z_][\w-]*/.exec(line.slice(i));
    if (m && (i === 0 || /[\s;&|(]/.test(line[i - 1]))) {
      const w = m[0];
      if (atCmd && /^(for|while|until|if)$/.test(w)) kw++;
      else if (atCmd && /^(done|fi)$/.test(w)) kw = Math.max(0, kw - 1);
      atCmd = /^(do|then|else|elif|!)$/.test(w);
      i += w.length - 1;
      continue;
    }
    atCmd = false;
  }
  parts.push(line.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

export class Shell {
  constructor({ vfs, state, profile, commands, term, known = [] }) {
    this.known = new Set(known);
    this.vfs = vfs;
    this.state = state;
    this.profile = profile;
    this.commands = commands;
    this.term = term;
  }

  get env() {
    return { ...this.state.env, USER: this.state.user, PWD: this.state.cwd };
  }

  get sh() {
    return this.profile.shName ?? 'bash';
  }

  prompt() {
    if (this.profile.prompt) return this.profile.prompt(this.state);
    const { user, hostname, cwd, env } = this.state;
    const dir = cwd === env.HOME ? '~' : cwd === '/' ? '/' : cwd.slice(cwd.lastIndexOf('/') + 1);
    return `[${user}@${hostname} ${dir}]${user === 'root' ? '#' : '$'} `;
  }

  aliases() {
    const a = { ...this.profile.aliases };
    if (this.state.user === 'root') Object.assign(a, this.profile.rootAliases);
    return a;
  }

  glob(word) {
    const cwd = this.state.cwd;
    const i = word.lastIndexOf('/');
    const dirPart = i >= 0 ? word.slice(0, i + 1) : '';
    const pat = word.slice(i + 1);
    if (/[*?]/.test(dirPart)) return [word];
    const dir = this.vfs.stat(dirPart || '.', cwd);
    if (!dir || dir.type !== 'd') return [word];
    const re = globToRegex(pat);
    const names = Object.keys(dir.children);
    if (pat.startsWith('.')) names.push('.', '..');
    const hits = names.filter((nm) => re.test(nm) && (pat.startsWith('.') || !nm.startsWith('.'))).sort(byName);
    return hits.length ? hits.map((h) => dirPart + h) : [word];
  }

  write(s) {
    if (this.cap) this.cap.push(s);
    else this.term.print(s);
  }

  // 명령 치환은 서브셸처럼 실행한다: cd, 변수, 사용자 전환은 본 세션에 남지 않는다.
  async capture(line) {
    const buf = [];
    const prev = this.cap;
    const s = this.state;
    const keep = { cwd: s.cwd, oldpwd: s.oldpwd, user: s.user, env: { ...s.env } };
    this.cap = buf;
    try {
      await this.run(line);
    } finally {
      this.cap = prev;
      Object.assign(s, { cwd: keep.cwd, oldpwd: keep.oldpwd, user: keep.user });
      s.env = keep.env;
    }
    return buf.join('').replace(/\n+$/, '');
  }

  async expandWord(word, subs) {
    const text = word.replace(/\u0002([^\u0003]*)\u0003/g, (_, ref) => {
      if (ref === '?') return String(this.state.status);
      const cut = ref.indexOf(':-');
      if (cut < 0) return this.env[ref] ?? '';
      return this.env[ref.slice(0, cut)] || ref.slice(cut + 2);
    });
    const re = /\u0004(\d+)\u0005/g;
    let res = '';
    let last = 0;
    let m;
    while ((m = re.exec(text))) {
      res += text.slice(last, m.index) + (await this.capture(subs[Number(m[1])]));
      last = m.index + m[0].length;
    }
    return res + text.slice(last);
  }

  async expand(argv, subs) {
    if (!argv.length) return [];
    const al = this.aliases();
    let words = argv;
    if (!argv[0].glob && !argv[0].quoted && Object.hasOwn(al, argv[0].word)) {
      const head = al[argv[0].word].split(' ').map((w) => ({ word: w, glob: /[*?]/.test(w) }));
      words = [...head, ...argv.slice(1)];
    }
    const out = [];
    for (const t of words) {
      const w = await this.expandWord(t.word, subs);
      if (t.glob) out.push(...this.glob(w));
      else if (!t.quoted && /[\u0002\u0004]/.test(t.word) && !/^[A-Za-z_]\w*=/.test(t.word)) out.push(...w.split(/\s+/).filter(Boolean));
      else out.push(w);
    }
    return out;
  }

  async exec(line) {
    if (!line.trim()) return;
    this.state.history.push(line);
    await this.run(line);
  }

  async run(line) {
    this.depth = (this.depth || 0) + 1;
    try {
      for (const part of splitTop(line)) {
        if (await this.compound(part)) continue;
        const toks = tokenize(part, this.env);
        for (const { sep, pipeline } of parse(toks)) {
          if (sep === '&&' && this.state.status !== 0) continue;
          if (sep === '||' && this.state.status === 0) continue;
          this.state.status = await this.runPipeline(pipeline, toks.subs);
        }
      }
    } catch (e) {
      if (e instanceof ShellError) {
        this.term.print(`${this.sh}: ${e.message}\n`);
        this.state.status = 2;
      } else if (e instanceof Interrupt) {
        if (this.depth > 1) throw e;
        this.state.status = 130;
      } else throw e;
    } finally {
      this.depth--;
    }
  }

  async compound(line) {
    let m = line.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+(.*?)\s*;\s*do\s+(.*?)\s*;?\s*done\s*$/s);
    if (m) {
      const toks = tokenize(m[2], this.env);
      const items = await this.expand(toks.filter((t) => t.word !== undefined), toks.subs);
      for (const it of items) {
        this.state.env[m[1]] = it;
        await this.run(m[3]);
      }
      return true;
    }
    m = line.match(/^\s*if\s+(.*?)\s*;\s*then\s+(.*?)\s*(?:;\s*else\s+(.*?)\s*)?;?\s*fi\s*$/s);
    if (m) {
      await this.run(m[1]);
      if (this.state.status === 0) await this.run(m[2]);
      else if (m[3]) await this.run(m[3]);
      return true;
    }
    return false;
  }

  evalTest(a) {
    const { vfs, state } = this;
    if (a[0] === '!') return !this.evalTest(a.slice(1));
    if (a.length === 0) return false;
    if (a.length === 1) return a[0] !== '';
    if (a.length === 2) {
      const n = vfs.stat(a[1], state.cwd);
      switch (a[0]) {
        case '-e': return Boolean(n);
        case '-f': return n?.type === 'f';
        case '-d': return n?.type === 'd';
        case '-L': return vfs.stat(a[1], state.cwd, false)?.type === 'l';
        case '-s': return Boolean(n) && vfs.size(n) > 0;
        case '-r': case '-w': case '-x': return Boolean(n);
        case '-z': return a[1] === '';
        case '-n': return a[1] !== '';
        default: throw new ShellError(`${a[0]}: unary operator expected`);
      }
    }
    const [l, op, r] = a;
    switch (op) {
      case '=': case '==': return l === r;
      case '!=': return l !== r;
      case '-eq': return Number(l) === Number(r);
      case '-ne': return Number(l) !== Number(r);
      case '-lt': return Number(l) < Number(r);
      case '-le': return Number(l) <= Number(r);
      case '-gt': return Number(l) > Number(r);
      case '-ge': return Number(l) >= Number(r);
      default: throw new ShellError(`${op}: binary operator expected`);
    }
  }

  // 쉘 내장: 같은 이름의 명령을 프로필이 직접 정의하면 그쪽이 우선한다.
  builtin(name, args, ctx) {
    if (Object.hasOwn(this.commands, name)) return undefined;
    const env = this.state.env;
    if (name === 'export') {
      if (!args.length) {
        ctx.out(Object.keys(env).sort().map((k) => `declare -x ${k}="${env[k]}"\n`).join(''));
        return 0;
      }
      for (const a of args) {
        const eq = a.indexOf('=');
        if (eq > 0) env[a.slice(0, eq)] = a.slice(eq + 1);
      }
      return 0;
    }
    if (name === 'unset') {
      for (const a of args) delete env[a];
      return 0;
    }
    if (name === 'test' || name === '[') {
      let a = args;
      if (name === '[') {
        if (a[a.length - 1] !== ']') {
          ctx.err(`${this.sh}: [: missing \`]'\n`);
          return 2;
        }
        a = a.slice(0, -1);
      }
      try {
        return this.evalTest(a) ? 0 : 1;
      } catch (e) {
        if (!(e instanceof ShellError)) throw e;
        ctx.err(`${this.sh}: ${name}: ${e.message}\n`);
        return 2;
      }
    }
    return undefined;
  }

  async runPipeline(cmds, subs = []) {
    let input = '';
    let status = 0;
    for (let k = 0; k < cmds.length; k++) {
      const cmd = cmds[k];
      const last = k === cmds.length - 1;
      let argv = await this.expand(cmd.argv, subs);
      const asg = {};
      while (argv.length && /^[A-Za-z_]\w*=/.test(argv[0])) {
        const eq = argv[0].indexOf('=');
        asg[argv[0].slice(0, eq)] = argv[0].slice(eq + 1);
        argv = argv.slice(1);
      }
      let stdin = input;
      let outFile = null;
      let errFile = null;
      let mergeErr = false;
      let failed = false;
      for (const r of cmd.redirs) {
        if (r.op === '2>&1') {
          mergeErr = true;
          continue;
        }
        const target = await this.expandWord(r.target, subs);
        try {
          if (r.op === '<') stdin = this.vfs.readFile(target, this.state.cwd);
          else {
            const dev = target === '/dev/null';
            const append = r.op.endsWith('>>');
            if (!dev) {
              this.vfs.writeFile(target, this.state.cwd, append ? this.vfs.stat(target, this.state.cwd)?.content ?? '' : '', {
                owner: this.state.user,
                group: this.state.user,
              });
            }
            if (r.op.startsWith('2')) errFile = { target, dev };
            else outFile = { target, dev };
          }
        } catch (e) {
          if (!(e instanceof FsError)) throw e;
          this.term.print(`${this.sh}: ${target}: ${e.message}\n`);
          failed = true;
        }
      }
      if (failed) {
        status = 1;
        input = '';
        continue;
      }
      if (!argv.length) {
        Object.assign(this.state.env, asg);
        status = 0;
        continue;
      }
      const saved = {};
      for (const [name, v] of Object.entries(asg)) {
        saved[name] = this.state.env[name];
        this.state.env[name] = v;
      }
      const buf = [];
      const errBuf = [];
      const direct = last && !outFile;
      const out = (s) => (direct ? this.write(s) : buf.push(s));
      const ctx = {
        vfs: this.vfs,
        state: this.state,
        profile: this.profile,
        shell: this,
        term: this.term,
        stdin,
        cols: this.term.cols ?? 80,
        isTty: direct && !this.cap,
        out,
        err: (s) => (mergeErr ? out(s) : errFile ? errBuf.push(s) : this.term.print(s)),
        ask: (q) => this.term.ask(q),
      };
      this.term.setPace?.(direct && !this.cap ? paceFor(argv[0], argv.slice(1)) : null);
      try {
        const built = this.builtin(argv[0], argv.slice(1), ctx);
        const fn = Object.hasOwn(this.commands, argv[0]) ? this.commands[argv[0]] : null;
        if (built !== undefined) status = built;
        else if (!fn) {
          ctx.err(
            this.known.has(argv[0])
              ? `${this.sh}: ${argv[0]}: 시뮬레이터에 아직 구현되지 않은 명령입니다 (사용법은 오른쪽 참고 패널에서 볼 수 있습니다)\n`
              : this.profile.notFound
                ? this.profile.notFound(argv[0])
                : `${this.sh}: ${argv[0]}: command not found\n`,
          );
          status = 127;
        } else status = (await fn(ctx, argv.slice(1))) ?? 0;
      } finally {
        for (const [name, v] of Object.entries(saved)) {
          if (v === undefined) delete this.state.env[name];
          else this.state.env[name] = v;
        }
      }
      const text = buf.join('');
      const sink = (f, s) => {
        if (!f.dev) this.vfs.writeFile(f.target, this.state.cwd, s, { append: true, owner: this.state.user, group: this.state.user });
      };
      if (errFile) sink(errFile, errBuf.join(''));
      if (outFile) {
        sink(outFile, text);
        input = '';
      } else input = status === 127 && !buf.length ? '' : text;
    }
    return status;
  }

  complete(line) {
    const m = line.match(/^(.*?)([^\s]*)$/s);
    const head = m[1];
    const word = m[2];
    let cands;
    if (!head.trim() && !word.includes('/')) {
      const names = new Set([...Object.keys(this.commands), ...Object.keys(this.aliases())]);
      cands = [...names].filter((n) => n.startsWith(word)).sort(byName);
      return { value: head + word, cands: cands.map((c) => c + ' ') , head, word };
    }
    const i = word.lastIndexOf('/');
    const dirPart = i >= 0 ? word.slice(0, i + 1) : '';
    const base = word.slice(i + 1);
    const dir = this.vfs.stat(dirPart || '.', this.state.cwd);
    if (!dir || dir.type !== 'd') return { cands: [], head, word };
    cands = Object.keys(dir.children)
      .filter((n) => n.startsWith(base) && (base.startsWith('.') || !n.startsWith('.')))
      .sort(byName)
      .map((n) => dirPart + n + (this.vfs.stat(dirPart + n, this.state.cwd)?.type === 'd' ? '/' : ' '));
    return { cands, head, word };
  }
}
