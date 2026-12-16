// SRC(System Resource Controller)와 /etc/inittab
import { getopt, badFlag, usage, pad } from './lib.js';
import { syncFiles } from './state.js';

const HDR = 'Subsystem         Group            PID          Status \n';
const line = (s) => ` ${pad(s.name, 17)}${pad(s.group, 17)}${pad(s.pid ?? '', 13)}${s.pid ? 'active' : 'inoperative'}\n`;
const SIGNAL_ONLY = ['sshd'];

function select(ctx, p) {
  const o = ctx.state.os;
  if (p.vals.s !== undefined) {
    const s = o.srv.find((x) => x.name === p.vals.s);
    if (!s) {
      ctx.err(`0513-085 The ${p.vals.s} Subsystem is not on file.\n`);
      return null;
    }
    return [s];
  }
  if (p.vals.g !== undefined) {
    const list = o.srv.filter((x) => x.group === p.vals.g);
    if (!list.length) {
      ctx.err(`0513-086 The ${p.vals.g} Group is not on file.\n`);
      return null;
    }
    return list;
  }
  return undefined;
}

export function lssrc(ctx, args) {
  const p = getopt(args, 'alt', 'sgp');
  if (p.bad) return badFlag(ctx, 'lssrc', p, 'lssrc [-h Host] {-a | -g Group | -s Subsystem | -p SubsystemPID}');
  const o = ctx.state.os;
  if (p.vals.p !== undefined) {
    const s = o.srv.find((x) => String(x.pid) === p.vals.p);
    if (!s) {
      ctx.err(`lssrc: PID ${p.vals.p} does not belong to any active subsystem.\n`);
      return 1;
    }
    ctx.out(HDR + line(s));
    return 0;
  }
  const sel = select(ctx, p);
  if (sel === null) return 1;
  if (sel) {
    ctx.out(HDR + sel.map(line).join(''));
    return 0;
  }
  if (p.flags.has('a')) {
    ctx.out(HDR + o.srv.map(line).join(''));
    return 0;
  }
  return usage(ctx, 'lssrc [-h Host] {-a | -g Group | -s Subsystem | -p SubsystemPID}');
}

function start(ctx, s) {
  const o = ctx.state.os;
  if (s.pid) {
    ctx.err(`0513-029 The ${s.name} Subsystem is already active.\nMultiple instances are not supported.\n`);
    return 1;
  }
  o.nextPid += 131074;
  s.pid = o.nextPid;
  s.since = ctx.vfs.now();
  ctx.out(`0513-059 The ${s.name} Subsystem has been started. Subsystem PID is ${s.pid}.\n`);
  return 0;
}

export function startsrc(ctx, args) {
  const p = getopt(args, '', 'sgae');
  if (p.bad) return badFlag(ctx, 'startsrc', p, 'startsrc [-a Argument] [-e Environment] [-h Host] {-s Subsystem | -g Group | -t Type}');
  const sel = select(ctx, p);
  if (sel === null) return 1;
  if (!sel) return usage(ctx, 'startsrc [-a Argument] [-e Environment] [-h Host] {-s Subsystem | -g Group | -t Type}');
  let status = 0;
  for (const s of sel) status |= start(ctx, s);
  return status;
}

export function stopsrc(ctx, args) {
  const p = getopt(args, 'fcSa', 'sg');
  if (p.bad) return badFlag(ctx, 'stopsrc', p, 'stopsrc [-f | -c | -S] [-h Host] {-a | -g Group | -s Subsystem}');
  const o = ctx.state.os;
  let sel;
  if (p.flags.has('a')) sel = o.srv;
  else {
    sel = select(ctx, p);
    if (sel === null) return 1;
  }
  if (!sel) return usage(ctx, 'stopsrc [-f | -c | -S] [-h Host] {-a | -g Group | -s Subsystem | -p SubsystemPID}');
  let status = 0;
  for (const s of sel) {
    if (!s.pid) {
      ctx.err(`0513-004 The Subsystem or Group, ${p.vals.s ?? p.vals.g}, is currently inoperative.\n`);
      status = 1;
      continue;
    }
    s.pid = null;
    ctx.out(`0513-044 The ${s.name} Subsystem was requested to stop.\n`);
  }
  return status;
}

export function refresh(ctx, args) {
  const p = getopt(args, '', 'sgh');
  if (p.bad) return badFlag(ctx, 'refresh', p, 'refresh [-h Host] {-s Subsystem | -g Group}');
  const sel = select(ctx, p);
  if (sel === null) return 1;
  if (!sel) return usage(ctx, 'refresh [-h Host] {-s Subsystem | -g Group}');
  let status = 0;
  for (const s of sel) {
    if (!s.pid) {
      ctx.err(`0513-004 The Subsystem or Group, ${s.name}, is currently inoperative.\n`);
      status = 1;
    } else if (SIGNAL_ONLY.includes(s.name)) {
      ctx.err(`0513-005 The Subsystem, ${s.name}, only supports signal communication.\n`);
      status = 1;
    } else ctx.out('0513-095 The request for subsystem refresh was completed successfully.\n');
  }
  return status;
}

// ---- inittab ----

const text = (t) => `${t.id}:${t.rl}:${t.action}:${t.cmd}`;

function parseEntry(ctx, cmd, raw) {
  const parts = raw.split(':');
  if (parts.length < 4) {
    ctx.err(`${cmd}: inittab 항목 형식이 잘못되었습니다. 'id:runlevel:action:command' 형식이어야 합니다.\n`);
    return null;
  }
  const [id, rl, action, ...rest] = parts;
  if (!id || id.length > 14) {
    ctx.err(`${cmd}: 항목 id는 1~14자여야 합니다.\n`);
    return null;
  }
  if (!['respawn', 'wait', 'once', 'boot', 'bootwait', 'powerfail', 'powerwait', 'off', 'hold', 'ondemand', 'initdefault', 'sysinit'].includes(action)) {
    ctx.err(`${cmd}: 알 수 없는 action: ${action}\n`);
    return null;
  }
  return { id, rl, action, cmd: rest.join(':') };
}

export function lsitab(ctx, args) {
  const p = getopt(args, 'a');
  if (p.bad) return badFlag(ctx, 'lsitab', p, 'lsitab {-a | Identifier}');
  const o = ctx.state.os;
  if (p.flags.has('a')) {
    ctx.out(o.inittab.map((t) => text(t) + '\n').join(''));
    return 0;
  }
  if (p.rest.length !== 1) return usage(ctx, 'lsitab {-a | Identifier}');
  const t = o.inittab.find((x) => x.id === p.rest[0]);
  if (!t) return 1;
  ctx.out(text(t) + '\n');
  return 0;
}

export function mkitab(ctx, args) {
  const p = getopt(args, '', 'i');
  if (p.bad) return badFlag(ctx, 'mkitab', p, 'mkitab [-i Identifier] {[Identifier]:[RunLevel]:[Action]:[Command]}');
  if (p.rest.length !== 1) return usage(ctx, 'mkitab [-i Identifier] {[Identifier]:[RunLevel]:[Action]:[Command]}');
  const o = ctx.state.os;
  const e = parseEntry(ctx, 'mkitab', p.rest[0]);
  if (!e) return 1;
  if (o.inittab.some((x) => x.id === e.id)) {
    ctx.err(`mkitab: 항목 ${e.id} 은(는) 이미 있습니다.\n`);
    return 1;
  }
  if (p.vals.i) {
    const at = o.inittab.findIndex((x) => x.id === p.vals.i);
    if (at < 0) {
      ctx.err(`mkitab: 기준 항목 ${p.vals.i} 이(가) 없습니다.\n`);
      return 1;
    }
    o.inittab.splice(at + 1, 0, e);
  } else o.inittab.push(e);
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function chitab(ctx, args) {
  if (args.length !== 1) return usage(ctx, 'chitab {[Identifier]:[RunLevel]:[Action]:[Command]}');
  const o = ctx.state.os;
  const e = parseEntry(ctx, 'chitab', args[0]);
  if (!e) return 1;
  const at = o.inittab.findIndex((x) => x.id === e.id);
  if (at < 0) {
    ctx.err(`chitab: 항목 ${e.id} 이(가) 없습니다.\n`);
    return 1;
  }
  o.inittab[at] = e;
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}

export function rmitab(ctx, args) {
  if (args.length !== 1) return usage(ctx, 'rmitab Identifier');
  const o = ctx.state.os;
  const at = o.inittab.findIndex((x) => x.id === args[0]);
  if (at < 0) {
    ctx.err(`rmitab: 항목 ${args[0]} 이(가) 없습니다.\n`);
    return 1;
  }
  o.inittab.splice(at, 1);
  syncFiles(ctx.state, ctx.vfs);
  return 0;
}
