// 카탈로그의 텍스트·시간 계열 명령 중 실제로 동작하는 것들.
import { FsError } from '../../vfs.js';
import { getopts, badOpt, lpad } from './lib.js';

function readInput(ctx, files, name) {
  if (!files.length) return ctx.stdin ?? '';
  let text = '';
  for (const f of files) {
    try {
      text += f === '-' ? ctx.stdin : ctx.vfs.readFile(f, ctx.state.cwd);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`${name}: ${f}: ${e.message}\n`);
      return null;
    }
  }
  return text;
}

const lines = (t) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'));

// ---- sed ----
function parseSedCmd(script) {
  const m = /^(?:(\d+|\$|\/[^/]*\/))?(?:,(\d+|\$))?\s*(s(.)(.*?)\4(.*?)\4([gp]*)|[pd])$/.exec(script.trim());
  if (!m) return null;
  return { addr: m[1], addr2: m[2], kind: m[3][0], re: m[5], to: m[6], flags: m[7] ?? '' };
}

async function sed(ctx, args) {
  const scripts = [];
  const files = [];
  let quiet = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') quiet = true;
    else if (a === '-e') scripts.push(args[++i]);
    else if (a.startsWith('-') && a !== '-') return badOpt(ctx, 'sed', 'sed [-n] script [file...]', a[1]);
    else if (!scripts.length) scripts.push(a);
    else files.push(a);
  }
  if (!scripts.length) {
    ctx.err('Usage: sed [-n] [-e script] ... [-f script_file] ... [file ...]\n');
    return 2;
  }
  const cmds = scripts.flatMap((s) => s.split(';')).map(parseSedCmd);
  if (cmds.some((c) => !c)) {
    ctx.err('sed: 이 스크립트 형식은 시뮬레이터가 지원하지 않습니다 (s///[g], p, d 와 줄 번호·/패턴/ 주소만 지원)\n');
    return 2;
  }
  const text = readInput(ctx, files, 'sed');
  if (text === null) return 2;
  const all = lines(text);
  const hit = (c, line, n) => {
    if (!c.addr) return true;
    const test = (x) => (x === '$' ? n === all.length : x.startsWith('/') ? new RegExp(x.slice(1, -1)).test(line) : n === Number(x));
    if (c.addr2) return n >= Number(c.addr) && (c.addr2 === '$' ? true : n <= Number(c.addr2));
    return test(c.addr);
  };
  const out = [];
  all.forEach((orig, idx) => {
    let line = orig;
    let del = false;
    let printed = false;
    for (const c of cmds) {
      if (!hit(c, line, idx + 1)) continue;
      if (c.kind === 'd') {
        del = true;
        break;
      }
      if (c.kind === 'p') {
        out.push(line);
        continue;
      }
      const re = new RegExp(c.re, c.flags.includes('g') ? 'g' : '');
      const next = line.replace(re, c.to.replace(/&/g, '$&'));
      if (next !== line && c.flags.includes('p')) printed = true;
      line = next;
    }
    if (printed) out.push(line);
    if (!del && !quiet) out.push(line);
  });
  if (out.length) ctx.out(out.join('\n') + '\n');
  return 0;
}

// ---- awk ----
function awkField(expr, fields, line, nr) {
  const e = expr.trim();
  if (/^".*"$/.test(e)) return e.slice(1, -1);
  if (e === '$0') return line;
  if (e === '$NF') return fields[fields.length - 1] ?? '';
  if (e === 'NR') return String(nr);
  if (e === 'NF') return String(fields.length);
  const m = /^\$(\d+)$/.exec(e);
  return m ? (fields[Number(m[1]) - 1] ?? '') : null;
}

async function awk(ctx, args) {
  let sep = null;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('-F')) sep = args[i].length > 2 ? args[i].slice(2) : args[++i];
    else rest.push(args[i]);
  }
  const prog = rest.shift();
  if (prog === undefined) {
    ctx.err('Usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]\n');
    return 2;
  }
  const m = /^\s*(?:(\/.*\/|NR\s*==\s*\d+|NR\s*[<>]=?\s*\d+)\s*)?\{\s*print(?:\s+(.*?))?\s*\}\s*$/.exec(prog);
  if (!m) {
    ctx.err("awk: 이 프로그램은 시뮬레이터가 지원하지 않습니다 ('{print $1,$3}', '/패턴/ {print}', 'NR==3 {print}' 형태만 지원)\n");
    return 2;
  }
  const text = readInput(ctx, rest, 'awk');
  if (text === null) return 2;
  const out = [];
  lines(text).forEach((line, i) => {
    const nr = i + 1;
    const cond = m[1];
    if (cond) {
      if (cond.startsWith('/')) {
        if (!new RegExp(cond.slice(1, -1)).test(line)) return;
      } else {
        const [, op, n] = /NR\s*(==|<=|>=|<|>)\s*(\d+)/.exec(cond);
        const v = Number(n);
        const ok = { '==': nr === v, '<=': nr <= v, '>=': nr >= v, '<': nr < v, '>': nr > v }[op];
        if (!ok) return;
      }
    }
    const fields = sep === null ? line.trim().split(/\s+/).filter(Boolean) : line.split(sep);
    if (!m[2]) return out.push(line);
    const parts = m[2].split(',').map((x) => awkField(x, fields, line, nr));
    out.push(parts.some((p) => p === null) ? null : parts.join(' '));
  });
  if (out.includes(null)) {
    ctx.err('awk: print 인자는 $N, $NF, $0, NR, 문자열만 지원합니다\n');
    return 2;
  }
  if (out.length) ctx.out(out.join('\n') + '\n');
  return 0;
}

// ---- xargs ----
async function xargs(ctx, args) {
  const p = getopts(args, '', 'n');
  if (p.bad) return badOpt(ctx, 'xargs', 'xargs [-t] [-p] [-e[eofstr]] [-E eofstr] [-I replstr] [-i[replstr]] [-L #] [-l[#]] [-n # [-x]] [-s size] [cmd [args ...]]', p.bad);
  const base = p.rest.length ? p.rest : ['echo'];
  const items = (ctx.stdin ?? '').split(/\s+/).filter(Boolean);
  const n = p.vals.n ? Number(p.vals.n) : items.length || 1;
  for (let i = 0; i < Math.max(items.length, 1); i += n) {
    await ctx.shell.run([...base, ...items.slice(i, i + n)].join(' '));
  }
  return 0;
}

// ---- expr ----
function expr(ctx, args) {
  const ops = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b };
  if (args.length === 1) {
    ctx.out(`${args[0]}\n`);
    return args[0] === '' || args[0] === '0' ? 1 : 0;
  }
  if (args.length === 3 && Object.hasOwn(ops, args[1])) {
    const [a, b] = [Number(args[0]), Number(args[2])];
    if (Number.isNaN(a) || Number.isNaN(b)) {
      ctx.err('expr: non-numeric argument\n');
      return 2;
    }
    if ((args[1] === '/' || args[1] === '%') && b === 0) {
      ctx.err('expr: division by zero\n');
      return 2;
    }
    const r = ops[args[1]](a, b);
    ctx.out(`${r}\n`);
    return r === 0 ? 1 : 0;
  }
  if (args.length === 3 && ['=', '!=', '<', '>', '<=', '>='].includes(args[1])) {
    const [a, b] = [args[0], args[2]];
    const num = !Number.isNaN(Number(a)) && !Number.isNaN(Number(b));
    const x = num ? Number(a) : a;
    const y = num ? Number(b) : b;
    const r = { '=': x === y, '!=': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[args[1]];
    ctx.out(r ? '1\n' : '0\n');
    return r ? 0 : 1;
  }
  if (args.length === 0) {
    ctx.err('expr: syntax error\n');
    return 2;
  }
  ctx.err('expr: 이 식은 시뮬레이터가 지원하지 않습니다 (정수 사칙연산과 비교만 지원)\n');
  return 2;
}

// ---- cal ----
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function cal(ctx, args) {
  const now = ctx.vfs.now();
  let month = now.getMonth() + 1;
  let year = now.getFullYear();
  if (args.length === 1) year = Number(args[0]);
  else if (args.length === 2) [month, year] = args.map(Number);
  else if (args.length > 2) {
    ctx.err('Usage: cal [ [month] year]\n');
    return 1;
  }
  if (!(month >= 1 && month <= 12) || !(year >= 1 && year <= 9999) || args.length === 1 && args[0].length > 4) {
    ctx.err('Usage: cal [ [month] year]\n');
    return 1;
  }
  if (args.length === 1) {
    ctx.err('cal: 연간 달력은 시뮬레이터가 지원하지 않습니다 (cal 월 연도)\n');
    return 2;
  }
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const title = `${MONTHS[month - 1]} ${year}`;
  const rows = [`${' '.repeat(Math.max(0, Math.floor((20 - title.length) / 2)))}${title}`, ' S  M Tu  W Th  F  S'];
  let row = ' '.repeat(first * 3);
  for (let d = 1; d <= days; d++) {
    row += lpad(d, 2) + ' ';
    if ((first + d) % 7 === 0 || d === days) {
      rows.push(row.replace(/ +$/, ''));
      row = '';
    }
  }
  ctx.out(rows.join('\n') + '\n');
  return 0;
}

function logname(ctx) {
  ctx.out(`${ctx.state.user}\n`);
  return 0;
}

function pagesize(ctx) {
  ctx.out('8192\n');
  return 0;
}

function sync() {
  return 0;
}

function base64(ctx, args) {
  const dec = args.includes('-d');
  const files = args.filter((a) => !a.startsWith('-'));
  const text = readInput(ctx, files, 'base64');
  if (text === null) return 1;
  const bytes = new TextEncoder();
  if (dec) {
    try {
      ctx.out(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0))));
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      ctx.err('base64: invalid input\n');
      return 1;
    }
    return 0;
  }
  const b = btoa(String.fromCharCode(...bytes.encode(text)));
  ctx.out(b.replace(/(.{76})/g, '$1\n').replace(/\n?$/, '\n'));
  return 0;
}

function bc(ctx, args) {
  const files = args.filter((a) => !a.startsWith('-'));
  const text = readInput(ctx, files, 'bc');
  if (text === null) return 1;
  let scale = args.includes('-l') ? 20 : 0;
  for (const raw of text.split(/[\n;]/)) {
    const line = raw.trim();
    if (!line || line === 'quit') continue;
    const sc = /^scale\s*=\s*(\d+)$/.exec(line);
    if (sc) {
      scale = Number(sc[1]);
      continue;
    }
    if (!/^[\d\s+\-*/%^().]+$/.test(line)) {
      ctx.err('bc: 이 식은 시뮬레이터가 지원하지 않습니다 (숫자, + - * / % ^, 괄호, scale= 만 지원)\n');
      return 1;
    }
    let v;
    try {
      v = Function(`"use strict"; return (${line.replace(/\^/g, '**')});`)();
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      ctx.err('bc: syntax error\n');
      return 1;
    }
    if (!Number.isFinite(v)) {
      ctx.err('Divide by 0\n');
      return 1;
    }
    const f = 10 ** scale;
    const t = Math.trunc(v * f) / f;
    ctx.out(`${scale ? t.toFixed(scale).replace(/^(-?)0\./, '$1.') : Math.trunc(v)}\n`);
  }
  return 0;
}

export const extraCommands = { sed, awk, xargs, expr, cal, logname, pagesize, sync, base64, bc };
