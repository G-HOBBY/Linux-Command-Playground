// 재부팅과 종료: shutdown, reboot, halt. 재부팅은 세션을 끊지 않고 부팅 후 상태로 되돌린다.
import { getopt, badFlag, needRoot, dateLine } from './lib.js';
import { baseServices } from './state.js';

function reboot(ctx) {
  const o = ctx.state.os;
  const now = ctx.vfs.now();
  o.errlog.push({ id: '2BFA76F6', t: 'T', c: 'S', res: 'SYSPROC', desc: 'SYSTEM SHUTDOWN BY USER', when: now, seq: o.errSeq++ });
  o.errlog.push({ id: '9DBCFDEE', t: 'T', c: 'O', res: 'errdemon', desc: 'ERROR LOGGING TURNED ON', when: now, seq: o.errSeq++ });
  o.boot = now;
  const atBoot = new Set(baseServices().filter((s) => s.pid).map((s) => s.name));
  for (const s of o.srv) {
    s.pid = atBoot.has(s.name) ? o.nextPid++ : null;
    delete s.since;
  }
  o.mounted = o.fss.filter((f) => f.auto).map((f) => f.mount);
}

const NOTE = '(시뮬레이터: 재부팅을 마친 것으로 처리합니다. 서비스, 마운트, uptime이 부팅 직후 상태로 돌아갑니다)\n';

async function confirmReboot(ctx) {
  const a = await ctx.ask('시뮬레이터 확인: 시스템을 재부팅합니다. 계속할까요? (y/n) ');
  if (/^y(es)?$/i.test(String(a).trim())) return true;
  ctx.out('재부팅을 취소했습니다.\n');
  return false;
}

export async function shutdown(ctx, args) {
  const p = getopt(args, 'FrmhdkniV', 't');
  if (p.bad) return badFlag(ctx, 'shutdown', p, 'shutdown [-d | -h | -m | -r] [-F] [-i] [-k] [-n] [-t mmddHHMM | +Minutes]');
  if (needRoot(ctx, 'shutdown')) return 1;
  if (p.flags.has('m')) {
    ctx.err('shutdown: -m(유지보수 모드)는 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  }
  if (!p.flags.has('r')) {
    ctx.err('shutdown: 정지(halt)하면 세션이 끊겨 시뮬레이터에서는 쓸 수 없습니다. 재부팅은 shutdown -Fr 을 쓰세요\n');
    return 2;
  }
  if (p.flags.has('k')) {
    ctx.out('Shutdown is simulated only: no processes were stopped (-k).\n');
    return 0;
  }
  if (!(await confirmReboot(ctx))) return 1;
  const now = ctx.vfs.now();
  ctx.out(`\nSHUTDOWN PROGRAM\n${dateLine(now, ctx.state.tz, ctx.profile.tzAbbr)}\n\n\nWait for 'Rebooting...' before stopping.\nError reporting has stopped.\n${NOTE}`);
  reboot(ctx);
  return 0;
}

export async function rebootCmd(ctx, args) {
  const p = getopt(args, 'lnqy');
  if (p.bad) return badFlag(ctx, 'reboot', p, 'reboot [-lnqq]');
  if (needRoot(ctx, 'reboot')) return 1;
  if (!(await confirmReboot(ctx))) return 1;
  ctx.out(NOTE);
  reboot(ctx);
  return 0;
}

export function halt(ctx, args) {
  const p = getopt(args, 'lnqy');
  if (p.bad) return badFlag(ctx, 'halt', p, 'halt [-lnqy]');
  if (needRoot(ctx, 'halt')) return 1;
  ctx.err('halt: 정지하면 세션이 끊겨 시뮬레이터에서는 쓸 수 없습니다. 재부팅은 shutdown -Fr 을 쓰세요\n');
  return 2;
}
