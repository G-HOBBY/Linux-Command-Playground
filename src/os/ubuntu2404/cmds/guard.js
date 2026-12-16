// 공통 명령에 일반 사용자 권한 검사와 ls -F 처리를 덧씌운다.
import { coreCommands } from '../../../commands/index.js';
import { columns } from '../../../commands/util.js';
import { allowed } from '../lib.js';

const ANSI = /\x1b\[[0-9;]*m/g;
const isOpt = (a) => a.startsWith('-') && a.length > 1;

// 경로의 상위 디렉터리 실행(x) 권한과 대상의 권한 비트를 확인한다.
export function check(ctx, path, bit) {
  const { vfs, state } = ctx;
  const abs = vfs.abs(path, state.cwd);
  const parts = abs.split('/').filter(Boolean);
  let cur = '';
  for (let i = 0; i < parts.length; i++) {
    const dir = vfs.stat(cur || '/', '/');
    if (dir && dir.type === 'd' && !allowed(ctx, dir, 1)) return false;
    cur += '/' + parts[i];
  }
  const n = vfs.stat(abs, '/');
  return !n || bit === 0 || allowed(ctx, n, bit);
}

function parentWritable(ctx, path) {
  const { vfs, state } = ctx;
  const abs = vfs.abs(path, state.cwd);
  const parent = abs.slice(0, abs.lastIndexOf('/')) || '/';
  const dir = vfs.stat(parent, '/');
  if (!dir) return true;
  return check(ctx, parent, 1) && allowed(ctx, dir, 2);
}

function reader(name, fn, msg, { valued = [], skipPattern = false, fail = 1 } = {}) {
  return async (ctx, args) => {
    if (ctx.state.user === 'root') return fn(ctx, args);
    const keep = [];
    let denied = 0;
    let files = 0;
    let patternDone = !skipPattern;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (valued.includes(a)) {
        keep.push(a, args[++i]);
        if (a === '-e') patternDone = true;
        continue;
      }
      if (isOpt(a) || a === '--') {
        keep.push(a);
        continue;
      }
      if (!patternDone) {
        patternDone = true;
        keep.push(a);
        continue;
      }
      files++;
      if (check(ctx, a, 4)) keep.push(a);
      else {
        ctx.err(msg(a));
        denied++;
      }
    }
    if (files && denied === files) return fail;
    const st = await fn(ctx, keep);
    return denied ? fail : st;
  };
}

const VIRTUAL = ['/run', '/dev', '/proc', '/sys'];

// mount -o remount,ro 로 읽기 전용이 된 마운트 아래인지 확인한다.
function readOnlyAt(ctx, path) {
  const ro = ctx.state.os?.mntRo;
  if (!ro) return false;
  const abs = ctx.vfs.abs(path, ctx.state.cwd);
  const under = (m) => abs === m || abs.startsWith(`${m}/`);
  if (ro['/boot'] && under('/boot')) return true;
  return Boolean(ro['/']) && !under('/boot') && !VIRTUAL.some(under);
}

function writer(name, fn, msg, pick) {
  return async (ctx, args) => {
    const isRootUser = ctx.state.user === 'root';
    if (isRootUser && !ctx.state.os?.mntRo) return fn(ctx, args);
    const keep = [];
    let denied = 0;
    let n = 0;
    for (const a of args) {
      if (isOpt(a) || !pick(a)) {
        keep.push(a);
        continue;
      }
      n++;
      if (readOnlyAt(ctx, a)) {
        ctx.err(msg(a).replace('Permission denied', 'Read-only file system'));
        denied++;
      } else if (isRootUser || parentWritable(ctx, a)) keep.push(a);
      else {
        ctx.err(msg(a));
        denied++;
      }
    }
    if (n && denied === n) return 1;
    const st = await fn(ctx, keep);
    return denied ? 1 : st;
  };
}

function classifyChar(perm) {
  if (perm[0] === 'd') return '/';
  if (perm[0] === 'l') return '@';
  if (perm[0] === '-' && /[xsSt]/.test(perm.slice(1, 10).replace(/[rw-]/g, ''))) return '*';
  return '';
}

function lsWrap(ls) {
  return async (ctx, args) => {
    let classify = false;
    const clean = [];
    for (const a of args) {
      if (a === '--classify') classify = true;
      else if (/^-[A-Za-z0-9]+$/.test(a)) {
        const rest = a.slice(1).replace(/[FC]/g, (c) => {
          if (c === 'F') classify = true;
          return '';
        });
        if (rest) clean.push('-' + rest);
      } else clean.push(a);
    }
    const targets = clean.filter((a) => !isOpt(a));
    const denied = new Set();
    let status = 0;
    if (ctx.state.user !== 'root') {
      for (const t of targets) {
        const n = ctx.vfs.stat(t, ctx.state.cwd);
        if (n && n.type === 'd' && !clean.some((a) => /^-[a-zA-Z]*d/.test(a)) && !check(ctx, t, 4)) {
          ctx.err(`ls: cannot open directory '${t}': Permission denied\n`);
          denied.add(t);
          status = 2;
        }
      }
    }
    const args2 = clean.filter((a) => !denied.has(a));
    if (denied.size && !args2.some((a) => !isOpt(a))) return status;
    if (!classify) return (await ls(ctx, args2)) || status;

    const long = args2.some((a) => /^-[a-zA-Z]*l/.test(a) && !a.startsWith('--'));
    const buf = [];
    const cap = { ...ctx, out: (s) => buf.push(s) };
    const flat = long ? args2 : [...args2, '-1'];
    const st = await ls(cap, flat);
    const text = buf.join('');
    const paths = args2.filter((a) => !isOpt(a));
    let base = ctx.state.cwd;
    if (paths.length === 1 && ctx.vfs.stat(paths[0], ctx.state.cwd)?.type === 'd' && !args2.some((a) => /^-[a-zA-Z]*d/.test(a))) base = ctx.vfs.abs(paths[0], ctx.state.cwd);
    const lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    if (long) {
      const re = /^([-dlcbps][rwxsStT-]{9}\S*\s+\d+\s+\S+\s+\S+\s+\d+\s+\w{3}\s+\d+\s+\S+\s)(.*)$/;
      const out = lines.map((l) => {
        const m = re.exec(l);
        if (!m) return l;
        const ind = classifyChar(l);
        const i = m[2].indexOf(' -> ');
        return m[1] + (i < 0 ? m[2] + ind : m[2].slice(0, i) + ind + m[2].slice(i));
      });
      ctx.out(out.join('\n') + '\n');
      return st || status;
    }
    const items = [];
    const passthrough = [];
    for (const l of lines) {
      const plain = l.replace(ANSI, '');
      const node = plain && !plain.endsWith(':') ? ctx.vfs.stat(plain.startsWith('/') ? plain : `${base}/${plain}`, '/', false) : null;
      if (!node) {
        passthrough.push(l);
        continue;
      }
      const ind = node.type === 'd' ? '/' : node.type === 'l' ? '@' : node.mode & 0o111 ? '*' : '';
      items.push({ text: l + ind, len: plain.length + ind.length });
    }
    if (passthrough.length) ctx.out(lines.join('\n') + '\n');
    else if (ctx.isTty && !args2.includes('-1')) ctx.out(columns(items, ctx.cols));
    else ctx.out(items.map((i) => i.text).join('\n') + '\n');
    return st || status;
  };
}

function cdWrap(cd) {
  return (ctx, args) => {
    const t = args[0];
    if (ctx.state.user !== 'root' && t && t !== '-' && ctx.vfs.stat(t, ctx.state.cwd)?.type === 'd' && !check(ctx, t, 1)) {
      ctx.err(`${ctx.shell.sh}: cd: ${t}: Permission denied\n`);
      return 1;
    }
    return cd(ctx, args);
  };
}

export function guardedCommands() {
  const c = coreCommands;
  return {
    ls: lsWrap(c.ls),
    cd: cdWrap(c.cd),
    cat: reader('cat', c.cat, (f) => `cat: ${f}: Permission denied\n`),
    head: reader('head', c.head, (f) => `head: cannot open '${f}' for reading: Permission denied\n`, { valued: ['-n', '-c'] }),
    tail: reader('tail', c.tail, (f) => `tail: cannot open '${f}' for reading: Permission denied\n`, { valued: ['-n', '-c'] }),
    wc: reader('wc', c.wc, (f) => `wc: ${f}: Permission denied\n`),
    grep: reader('grep', c.grep, (f) => `grep: ${f}: Permission denied\n`, { valued: ['-e'], skipPattern: true, fail: 2 }),
    ...writeGuards(),
  };
}

function writeGuards() {
  const c = coreCommands;
  return {
    mkdir: writer('mkdir', c.mkdir, (f) => `mkdir: cannot create directory ‘${f}’: Permission denied\n`, () => true),
    touch: writer('touch', c.touch, (f) => `touch: cannot touch '${f}': Permission denied\n`, () => true),
    rm: writer('rm', c.rm, (f) => `rm: cannot remove '${f}': Permission denied\n`, () => true),
  };
}
