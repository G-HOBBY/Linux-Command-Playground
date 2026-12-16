import { getopts, badOpt, pad } from './lib.js';
import { unsupported } from './sys.js';

export function fmadm(ctx, args) {
  const os = ctx.state.os;
  const [sub = 'faulty'] = args;
  if (sub === 'faulty' || sub === 'list') {
    const faults = os.faults.filter((f) => f.status === 'faulty' || args.includes('-a'));
    if (!faults.length) return 0;
    ctx.out('--------------- ------------------------------------  -------------- ---------\nTIME            EVENT-ID                              MSG-ID         SEVERITY\n--------------- ------------------------------------  -------------- ---------\n');
    for (const f of faults) ctx.out(`${pad(f.time, 16)}${pad(f.uuid, 38)}${pad(f.msgid, 15)}${f.severity}\n\nProblem Status    : ${f.status}\nFRU               : ${f.fru}\n`);
    return 0;
  }
  if (sub === 'config') {
    ctx.out('MODULE                   VERSION STATUS  DESCRIPTION\nbuiltin                      1.0 active  Built-in FMD Module\nsyslog-msgs                  1.1 active  Syslog Messaging Agent\nzfs-diagnosis                1.0 active  ZFS Diagnosis Engine\nzfs-retire                   1.0 active  ZFS Retire Agent\n');
    return 0;
  }
  if (['repaired', 'replaced', 'acquit'].includes(sub)) {
    if (ctx.state.user !== 'root') {
      ctx.err(`fmadm: Insufficient privileges\n`);
      return 1;
    }
    const target = args[1];
    const f = os.faults.find((x) => x.fru === target || x.uuid === target);
    if (!f) {
      ctx.err(`fmadm: ${target ?? ''}: no matching resource\n`);
      return 1;
    }
    f.status = sub === 'acquit' ? 'acquitted' : 'repaired';
    return 0;
  }
  return unsupported(ctx, 'fmadm', `하위 명령 ${sub}`);
}

export function fmdump(ctx, args) {
  const p = getopts(args, 'evVfm', 'ucn');
  if (p.bad) return badOpt(ctx, 'fmdump', 'fmdump [-efmvVp] [-c class] [-R root] [-t time] [-T time] [-u uuid] [file]', p.bad);
  if (p.flags.has('e')) {
    ctx.out('TIME                           CLASS\n');
    return 0;
  }
  ctx.out('TIME                 UUID                                 SUNW-MSG-ID\n');
  for (const f of ctx.state.os.faults) ctx.out(`${pad(f.time, 21)}${pad(f.uuid, 37)}${f.msgid}\n`);
  return 0;
}

export function fmstat(ctx) {
  ctx.out('module             ev_recv ev_acpt wait  svc_t  %w  %b  open solve  memsz  bufsz\nsyslog-msgs              0       0  0.0    0.0   0   0     0     0      0      0\nzfs-diagnosis            0       0  0.0    0.0   0   0     0     0   120b      0\nzfs-retire               0       0  0.0    0.0   0   0     0     0      0      0\n');
  return 0;
}
