import { findLv } from './state.js';

// /etc/rc.config.d 의 서비스 설정 변수 값을 읽는다.
export function rcVar(ctx, svc) {
  const f = `/etc/rc.config.d/${svc.cfgFile ?? svc.script}`;
  const n = ctx.vfs.stat(f, '/');
  const name = svc.cfg[0];
  const m = n && new RegExp(`^(?:export\\s+)?${name}=(\\S+)`, 'm').exec(n.content);
  return { file: f, name, value: m ? m[1] : null };
}

function parseFstab(ctx) {
  const n = ctx.vfs.stat('/etc/fstab', '/');
  if (!n) return [];
  return n.content
    .split('\n')
    .map((l) => l.trim().split(/\s+/))
    .filter((f) => f.length >= 3 && !f[0].startsWith('#'))
    .map(([dev, mp, type, opts]) => ({ dev, mp, type, opts }));
}

// 재부팅 후 상태: 부팅 시각, 프로세스, 마운트, 스왑, 서비스를 /etc/fstab 과 rc.config.d 기준으로 다시 만든다.
export function doReboot(ctx) {
  const { state, vfs } = ctx;
  const os = state.os;
  const now = vfs.now();
  os.boot = now;
  os.runlevel = 3;
  os.rebootPending = false;

  os.procs = os.procs.filter((x) => !x.svc).map((x) => (x.pid <= 4 ? { ...x, start: now } : x));
  for (const [key, svc] of Object.entries(os.services)) {
    const on = rcVar(ctx, svc).value === '1';
    svc.running = on;
    if (!on) continue;
    const pid = os.nextPid++;
    svc.pid = pid;
    os.procs.push({ pid, ppid: 1, user: 'root', cmd: svc.cmd, start: now, tty: '?', time: '0:00', c: 0, svc: key });
  }

  for (const vg of Object.values(os.vgs)) vg.active = true;
  const tab = parseFstab(ctx);
  for (const vg of Object.values(os.vgs)) for (const lv of vg.lvs) delete lv.mp;
  os.mounts = [];
  for (const e of tab.filter((t) => t.type !== 'swap')) {
    const f = findLv(state, e.dev);
    if (!f || !f.lv.fs || !vfs.stat(e.mp, '/')) continue;
    os.mounts.push({ dev: `/dev/${f.vgName}/${f.lv.name}`, mp: e.mp, at: now });
    f.lv.mp = e.mp;
  }
  os.swaps = os.swaps.filter((s) => s.dev === '/dev/vg00/lvol2');
  for (const e of tab.filter((t) => t.type === 'swap')) {
    if (findLv(state, e.dev) && !os.swaps.some((s) => s.dev === e.dev)) os.swaps.push({ dev: e.dev, pri: 1 });
  }
  for (const [vn, vg] of Object.entries(os.vgs)) for (const lv of vg.lvs) if (!lv.fs) lv.swap = os.swaps.some((s) => s.dev === `/dev/${vn}/${lv.name}`);
  ctx.out('\n(시뮬레이터) 재부팅을 마치고 같은 세션으로 돌아왔습니다. 부팅 시각, 프로세스, 마운트가 초기화됐습니다.\n');
}
