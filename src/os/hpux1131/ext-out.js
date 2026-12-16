// 출력 형식을 아는 확장 명령의 고정 출력. 실제 장비로 대조하기 전까지 guess다.
import { dateStr } from './lib.js';
export const outCases = {
  sync: [{ when: true }],
  logger: [{ when: (a) => a.length > 0 && a[0] !== '-?' }],
  mesg: [{ when: (a) => a.length === 0, out: 'is y\n' }],
  users: [{ when: (a) => a.length === 0, out: (ctx) => ctx.state.user + '\n' }],
  getprivgrp: [{ when: (a) => a.length === 0, out: 'global privileges: CHOWN\n' }],
  parstatus: [{ when: ['-w'], out: 'The local partition number is 0.\n' }],
  vparstatus: [{ when: ['-w'], out: 'The current virtual partition is vpar1.\n' }],
  ipcs: [
    {
      when: (a) => a.length === 0,
      out: (ctx) => `IPC status from /dev/kmem as of ${dateStr(ctx)}\nT         ID     KEY        MODE        OWNER     GROUP\nMessage Queues:\nShared Memory:\nSemaphores:\n`,
    },
  ],
  cmviewcl: [
    {
      when: (a) => a.length === 0,
      out: 'CLUSTER      STATUS\ncluster1     up\n\n  NODE         STATUS       STATE\n  hpux1131     up           running\n',
    },
  ],
  kcmodule: [
    {
      when: (a) => a.length === 0,
      out: 'Module        State    Cause     Notes\nbtlan         loaded   explicit\nfcd           loaded   explicit\nvxfs          static   best\nlvm           static   best\n',
    },
  ],
};
