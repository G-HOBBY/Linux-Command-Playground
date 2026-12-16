import { coreCommands } from '../../commands/index.js';
import { dateParts } from '../../commands/util.js';

export { coreCommands };

// 옵션 파서. HP-UX(POSIX getopt)처럼 첫 피연산자에서 옵션 해석을 멈춘다.
export function getopts(args, allowed, valued = '', { digits = false } = {}) {
  const flags = new Set();
  const vals = {};
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      i++;
      break;
    }
    if (a === '-' || !a.startsWith('-')) break;
    for (let j = 1; j < a.length; j++) {
      const c = a[j];
      if (digits && /\d/.test(c)) {
        vals.num = a.slice(j);
        break;
      }
      if (valued.includes(c)) {
        vals[c] = a.slice(j + 1) || args[++i];
        break;
      }
      if (!allowed.includes(c)) return { bad: c };
      flags.add(c);
    }
  }
  return { flags, vals, rest: args.slice(i) };
}

export function badOpt(ctx, name, usage, c, status = 2) {
  ctx.err(`${name}: illegal option -- ${c}\nusage: ${usage}\n`);
  return status;
}

// GNU 전용 옵션을 거부하고, 공통 명령의 출력 문구를 HP-UX 문구로 바꿔서 실행한다.
export function wrap(name, { opts = '', valued = '', digits = false, usage, strip = '', tr = [], ask = [], status = 2 }, impl) {
  return async (ctx, args) => {
    const p = getopts(args, opts, valued, { digits });
    if (p.bad) return badOpt(ctx, name, usage ?? `${name} [-${opts}] ...`, p.bad, status);
    const kept = [...p.flags].filter((c) => !strip.includes(c)).join('');
    const out = [];
    if (kept) out.push('-' + kept);
    for (const [k, v] of Object.entries(p.vals)) {
      if (k === 'num') out.push('-' + v);
      else if (!strip.includes(k)) out.push('-' + k, v);
    }
    out.push(...p.rest);
    const fix = (s, rules) => rules.reduce((acc, [re, to]) => acc.replace(re, to), s.replace(/Try '[^']*' for more information\.\n/g, ''));
    const ctx2 = { ...ctx, err: (s) => ctx.err(fix(s, tr)), ask: (q) => ctx.ask(fix(q, ask)) };
    return impl(ctx2, out, p, ctx);
  };
}

export const pad = (s, n) => String(s).padEnd(n);
export const lpad = (s, n) => String(s).padStart(n);

export function kv(rows, w = 28) {
  return rows.map(([k, v]) => k.padEnd(w) + v + '\n').join('');
}

export function hpDate(d, tz, tzAbbr) {
  const p = dateParts(d, tz);
  return `${p.wd} ${p.mon} ${String(p.day).padStart(2, ' ')} ${p.hh}:${p.mm}:${p.ss} ${tzAbbr} ${p.year}`;
}

export function sessionStamp(d, tz, tzAbbr) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const o = {};
  for (const x of f.formatToParts(d)) o[x.type] = x.value;
  return `${o.month}/${o.day}/${o.year} ${o.hour}:${o.minute}:${o.second} ${tzAbbr}`;
}

export function dateStr(ctx) {
  return hpDate(ctx.vfs.now(), ctx.state.tz, ctx.profile.tzAbbr);
}

export function uptimeParts(ctx) {
  const ms = ctx.vfs.now() - ctx.state.os.boot;
  const mins = Math.floor(ms / 60000);
  return { days: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60 };
}

export function newPid(state) {
  return state.os.nextPid++;
}

export const noArgs = (ctx, name, args, usage) => {
  if (!args.length) return false;
  ctx.err(`usage: ${usage ?? name}\n`);
  return true;
};
