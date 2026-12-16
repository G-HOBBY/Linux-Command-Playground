import { FsError } from '../../vfs.js';
import { dateParts } from '../../commands/util.js';
import { getopts, badOpt, pad, dateStr } from './lib.js';
import { doReboot } from './reboot.js';

const UNSUPPORTED = (name, why) => `${name}: ${why}은(는) 시뮬레이터가 지원하지 않습니다\n`;

// ---------- shutdown, reboot ----------
export async function shutdown(ctx, args) {
  const p = getopts(args, 'hrRHy', 'd');
  if (p.bad) return badOpt(ctx, 'shutdown', 'shutdown [-h | -r | -R | -H] [-y] [grace]', p.bad, 1);
  if (p.rest.length > 1 || (p.rest[0] !== undefined && !/^\d+$/.test(p.rest[0]))) {
    ctx.err('usage: shutdown [-h | -r | -R | -H] [-y] [grace]\n');
    return 1;
  }
  if (!p.flags.has('r')) {
    ctx.err(UNSUPPORTED('shutdown', '정지(-h)와 단일 사용자 모드 전환'));
    return 1;
  }
  if (p.flags.has('R') || p.flags.has('h') || p.flags.has('H')) {
    ctx.err(UNSUPPORTED('shutdown', '-r과 함께 쓴 -R, -h, -H'));
    return 1;
  }
  const grace = p.rest[0] === undefined ? 60 : Number(p.rest[0]);
  ctx.out(`\nSHUTDOWN PROGRAM\n${dateStr(ctx)}\n\n`);
  if (!p.flags.has('y')) {
    const a = await ctx.ask("Do you want to continue? (You must respond with 'y' or 'n'.): ");
    if (!/^y/i.test(a)) {
      ctx.out('Shutdown aborted.\n');
      return 1;
    }
  }
  ctx.out(`\nBroadcast Message from root (pts/0) ${dateStr(ctx)}...\n\tSYSTEM BEING BROUGHT DOWN ${grace > 0 ? `IN ${grace} SECONDS` : 'NOW'} ! ! !\n\n`);
  ctx.out('System shutdown time has arrived\n');
  doReboot(ctx);
  return 0;
}

export function reboot(ctx, args) {
  const p = getopts(args, 'hnqr', 'st');
  if (p.bad) return badOpt(ctx, 'reboot', 'reboot [-h] [-n] [-q] [-r] [-s 수] [-t 시각]', p.bad, 1);
  if (p.flags.has('h') || p.vals.s || p.vals.t) {
    ctx.err(UNSUPPORTED('reboot', '-h, -s, -t'));
    return 1;
  }
  doReboot(ctx);
  return 0;
}

// ---------- at ----------
const atDate = (ctx, d) => {
  const p = dateParts(d, ctx.state.tz);
  return `${p.wd} ${p.mon} ${String(p.day).padStart(2)} ${p.hh}:${p.mm}:${p.ss} ${p.year}`;
};

// now, now + N unit, HH:MM, HHMM 형식만 해석한다.
function atTime(ctx, words) {
  const now = ctx.vfs.now();
  const text = words.join(' ').trim().toLowerCase();
  let m = /^now(?:\s*\+\s*(\d+)\s*(minute|hour|day|week)s?)?$/.exec(text);
  if (m) {
    const unit = { minute: 60, hour: 3600, day: 86400, week: 604800 }[m[2] ?? 'minute'] ?? 0;
    return new Date(now.getTime() + (m[1] ? Number(m[1]) * unit * 1000 : 0));
  }
  m = /^(\d{1,2}):?(\d{2})$/.exec(text);
  if (m && Number(m[1]) < 24 && Number(m[2]) < 60) {
    const p = dateParts(now, ctx.state.tz);
    const diffSec = (Number(m[1]) * 60 + Number(m[2]) - Number(p.hh) * 60 - Number(p.mm)) * 60 - Number(p.ss);
    const base = new Date(now.getTime() + diffSec * 1000);
    return base <= now ? new Date(base.getTime() + 86400000) : base;
  }
  return null;
}

const AT_DIR = '/var/spool/cron/atjobs';

export function at(ctx, args) {
  const p = getopts(args, 'lmr', 'fq');
  if (p.bad) return badOpt(ctx, 'at', 'at [-m] [-f file] [-q queue] time [date] [+ increment]\n       at -r job ...\n       at -l [job ...]', p.bad, 1);
  const { os } = ctx.state;
  if (p.flags.has('l')) {
    for (const j of os.atJobs.filter((x) => !p.rest.length || p.rest.includes(x.id))) ctx.out(`${j.user}.${j.id}\t${atDate(ctx, new Date(j.at))}\n`);
    return 0;
  }
  if (p.flags.has('r')) {
    if (!p.rest.length) {
      ctx.err('usage: at -r job ...\n');
      return 1;
    }
    let status = 0;
    for (const id of p.rest) {
      const i = os.atJobs.findIndex((x) => x.id === id);
      if (i < 0) {
        ctx.err(`at: ${id}: no such job\n`);
        status = 1;
        continue;
      }
      os.atJobs.splice(i, 1);
      ctx.vfs.remove(`${AT_DIR}/${id}`, '/');
    }
    return status;
  }
  const when = atTime(ctx, p.rest);
  if (!p.rest.length || !when) {
    ctx.err(p.rest.length ? 'at: bad time specification\n' : 'usage: at [-m] [-f file] [-q queue] time [date] [+ increment]\n');
    return 1;
  }
  let script = ctx.stdin ?? '';
  if (p.vals.f) {
    try {
      script = ctx.vfs.readFile(p.vals.f, ctx.state.cwd);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`at: cannot open ${p.vals.f}\n`);
      return 1;
    }
  }
  if (!script.trim()) {
    ctx.err('at: no commands specified (give them on standard input or with -f)\n');
    return 1;
  }
  let epoch = Math.floor(when.getTime() / 1000);
  while (os.atJobs.some((x) => x.id === `${epoch}.a`)) epoch++;
  const id = `${epoch}.a`;
  ctx.vfs.mkdirp(AT_DIR, '/', { owner: 'root', group: 'sys' });
  ctx.vfs.writeFile(`${AT_DIR}/${id}`, '/', `#! /usr/bin/sh\n# at job ${id}\n${script.endsWith('\n') ? script : script + '\n'}`, { owner: ctx.state.user, group: 'sys', mode: 0o755 });
  os.atJobs.push({ id, user: ctx.state.user, at: new Date(epoch * 1000).toISOString() });
  ctx.err(`job ${id} at ${atDate(ctx, new Date(epoch * 1000))}\n`);
  return 0;
}

// ---------- ServiceGuard ----------
const W = 13;

function table(rows, indent) {
  return rows.map((r) => ' '.repeat(indent) + r.map((c, i) => (i === r.length - 1 ? c : pad(c, W))).join('') + '\n').join('');
}

function pkgRows(pkgs) {
  return [['PACKAGE', 'STATUS', 'STATE', 'AUTO_RUN', 'NODE'], ...pkgs.map((k) => [k.name, k.state === 'running' ? 'up' : 'down', k.state, k.autorun ? 'enabled' : 'disabled', k.node ?? 'unowned'])];
}

export function cmviewcl(ctx, args) {
  const p = getopts(args, '', 'p');
  if (p.bad || p.rest.length || (args.length && !p.vals.p)) {
    ctx.err('cmviewcl: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n사용법: cmviewcl [-p 패키지]\n');
    return 2;
  }
  const cl = ctx.state.os.cluster;
  if (p.vals.p) {
    const k = cl.pkgs.find((x) => x.name === p.vals.p);
    if (!k) {
      ctx.err(`cmviewcl: Unable to find package ${p.vals.p}.\n`);
      return 1;
    }
    ctx.out(`\n${table(pkgRows([k]), 4)}`);
    return 0;
  }
  const up = cl.nodes.some((n) => n.up);
  let out = table([['CLUSTER', 'STATUS'], [cl.name, up ? 'up' : 'down']], 0);
  for (const n of cl.nodes) {
    out += `\n${table([['NODE', 'STATUS', 'STATE'], [n.name, n.up ? 'up' : 'down', n.up ? 'running' : 'halted']], 2)}`;
    const mine = cl.pkgs.filter((k) => k.node === n.name);
    if (mine.length) out += `\n${table(pkgRows(mine), 4)}`;
  }
  const un = cl.pkgs.filter((k) => !k.node);
  if (un.length) out += `\nUNOWNED_PACKAGES\n\n${table(pkgRows(un), 4)}`;
  ctx.out(out);
  return 0;
}

function pkgArgs(ctx, name, usage, p) {
  if (!p.rest.length) {
    ctx.err(`usage: ${usage}\n`);
    return null;
  }
  const cl = ctx.state.os.cluster;
  const list = [];
  for (const n of p.rest) {
    const k = cl.pkgs.find((x) => x.name === n);
    if (!k) {
      ctx.err(`${name}: Unable to find package ${n}.\n`);
      return null;
    }
    list.push(k);
  }
  return list;
}

function startPkg(ctx, k, nodeName) {
  const cl = ctx.state.os.cluster;
  const n = cl.nodes.find((x) => x.name === nodeName);
  if (!n || !n.up) return `Unable to run package ${k.name} on node ${nodeName}: the node is not an active cluster member.\n`;
  k.state = 'running';
  k.node = nodeName;
  return null;
}

export function cmrunpkg(ctx, args) {
  const usage = 'cmrunpkg [-v] [-n node_name] package_name ...';
  const p = getopts(args, 'v', 'n');
  if (p.bad) return badOpt(ctx, 'cmrunpkg', usage, p.bad, 1);
  const list = pkgArgs(ctx, 'cmrunpkg', usage, p);
  if (!list) return 1;
  const node = p.vals.n ?? ctx.state.hostname;
  for (const k of list) {
    if (k.state === 'running') {
      ctx.err(`cmrunpkg: Package ${k.name} is already running.\n`);
      return 1;
    }
    const e = startPkg(ctx, k, node);
    if (e) {
      ctx.err(`cmrunpkg: ${e}`);
      return 1;
    }
    ctx.out(`Running package ${k.name} on node ${node}\nSuccessfully started package ${k.name} on node ${node}\n`);
  }
  ctx.out('cmrunpkg: All specified packages are running\n');
  return 0;
}

export function cmhaltpkg(ctx, args) {
  const usage = 'cmhaltpkg [-v] [-n node_name] [-s] package_name ...';
  const p = getopts(args, 'vs', 'n');
  if (p.bad) return badOpt(ctx, 'cmhaltpkg', usage, p.bad, 1);
  const list = pkgArgs(ctx, 'cmhaltpkg', usage, p);
  if (!list) return 1;
  for (const k of list) {
    if (k.state !== 'running') {
      ctx.err(`cmhaltpkg: Package ${k.name} is not running.\n`);
      return 1;
    }
    ctx.out(`Halting package ${k.name} on node ${k.node}\nSuccessfully halted package ${k.name}\n`);
    k.state = 'halted';
    k.node = null;
    k.autorun = false;
  }
  ctx.out('cmhaltpkg: Completed successfully on all packages specified.\n');
  return 0;
}

export function cmmodpkg(ctx, args) {
  const usage = 'cmmodpkg [-v] [-e|-d] [-n node_name] [-R] package_name ...';
  const p = getopts(args, 'vedR', 'n');
  if (p.bad) return badOpt(ctx, 'cmmodpkg', usage, p.bad, 1);
  if (p.flags.has('e') === p.flags.has('d')) {
    ctx.err(`usage: ${usage}\n`);
    return 1;
  }
  if (p.vals.n || p.flags.has('R')) {
    ctx.err(UNSUPPORTED('cmmodpkg', '-n, -R'));
    return 2;
  }
  const list = pkgArgs(ctx, 'cmmodpkg', usage, p);
  if (!list) return 1;
  const cl = ctx.state.os.cluster;
  for (const k of list) {
    if (p.flags.has('d')) {
      k.autorun = false;
      ctx.out(`Disabling switching for package ${k.name}.\n`);
      continue;
    }
    k.autorun = true;
    ctx.out(`Enabling switching for package ${k.name}.\n`);
    if (k.state === 'halted') {
      const n = cl.nodes.find((x) => x.up);
      if (!n) {
        ctx.err(`cmmodpkg: No cluster node is available to run package ${k.name}.\n`);
        return 1;
      }
      startPkg(ctx, k, n.name);
      ctx.out(`cmmodpkg: Successfully enabled package ${k.name} to run on node ${n.name}.\n`);
    }
  }
  ctx.out('cmmodpkg: Completed successfully on all packages specified.\n');
  return 0;
}
