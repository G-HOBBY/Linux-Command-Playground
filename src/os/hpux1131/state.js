// OS 상태. 값은 실제 장비 출력으로 대조하기 전까지 가안이다(docs/verify/hpux1131.md).
export const BOOT = new Date('2026-11-12T09:23:00+09:00');

export const USERS = [
  ['root', 0, 'sys', 'Super-User', '/', '/sbin/sh'],
  ['daemon', 1, 'daemon', '', '/', '/sbin/sh'],
  ['bin', 2, 'bin', '', '/usr/bin', '/sbin/sh'],
  ['sys', 3, 'sys', '', '/', ''],
  ['adm', 4, 'adm', '', '/var/adm', '/sbin/sh'],
  ['uucp', 5, 'sys', '', '/var/spool/uucppublic', '/usr/lbin/uucp/uucico'],
  ['lp', 9, 'lp', '', '/var/spool/lp', '/sbin/sh'],
  ['nuucp', 11, 'nuucp', '', '/var/spool/uucppublic', '/usr/lbin/uucp/uucico'],
  ['hpdb', 27, 'other', 'ALLBASE', '/', '/sbin/sh'],
  ['www', 30, 'other', '', '/', ''],
  ['nobody', 60001, 'nogroup', '', '/', ''],
  ['sshd', 102, 'sshd', 'sshd privsep', '/var/empty', '/bin/false'],
];

export const GROUPS = [
  ['root', 0, ['root']],
  ['other', 1, ['root', 'hpdb']],
  ['bin', 2, ['root', 'bin']],
  ['sys', 3, ['root', 'uucp']],
  ['adm', 4, ['root', 'adm']],
  ['daemon', 5, ['root', 'daemon']],
  ['mail', 6, ['root']],
  ['lp', 7, ['root', 'lp']],
  ['tty', 10, []],
  ['nuucp', 11, ['nuucp']],
  ['users', 20, []],
  ['nogroup', 60000, []],
  ['sshd', 102, []],
];

export const SERVICES = {
  syslogd: { script: 'syslogd', cmd: '/usr/sbin/syslogd -D', desc: 'system message logging', running: true, ports: [], cfg: ['SYSLOGD_OPTS', 'SYSLOGD=1'] },
  cron: { script: 'cron', cmd: '/usr/sbin/cron', desc: 'clock daemon (cron)', running: true, ports: [], cfg: ['CRON', '1'] },
  inetd: { script: 'inetd', cmd: '/usr/sbin/inetd', desc: 'internet services daemon (inetd)', running: true, ports: [['tcp', 23, 'telnet'], ['tcp', 21, 'ftp']], cfg: ['INETD', '1'] },
  sshd: { script: 'secsh', cmd: '/opt/ssh/sbin/sshd', desc: 'HP-UX Secure Shell daemon (sshd)', running: true, ports: [['tcp', 22, 'ssh']], cfg: ['SSHD_START', '1'], cfgFile: 'sshd' },
  swagentd: { script: 'swagentd', cmd: '/usr/sbin/swagentd -r', desc: 'SD agent daemon (swagentd)', running: true, ports: [['tcp', 2121, 'swagentd']], cfg: ['SWAGENTD', '1'] },
  sendmail: { script: 'sendmail', cmd: '/usr/sbin/sendmail -bd -q30m', desc: 'sendmail', running: true, ports: [['tcp', 25, 'smtp']], cfg: ['SENDMAIL_SERVER', '1'] },
  xntpd: { script: 'xntpd', cmd: '/usr/sbin/xntpd', desc: 'network time protocol (xntpd)', running: false, ports: [], cfg: ['XNTPD', '0'] },
};

const KERNEL_PROCS = [
  [0, 0, 'swapper', 'Nov 12', '?', '0:03'],
  [1, 0, 'init', 'Nov 12', '?', '0:01'],
  [2, 0, 'vhand', 'Nov 12', '?', '0:00'],
  [3, 0, 'statdaemon', 'Nov 12', '?', '0:11'],
  [4, 0, 'unhashdaemon', 'Nov 12', '?', '0:00'],
];

export function initState(state, vfs) {
  const procs = KERNEL_PROCS.map(([pid, ppid, cmd, start, tty, time]) => ({ pid, ppid, user: 'root', cmd, start: BOOT, tty, time, c: 0 }));
  let pid = 1100;
  const services = structuredClone(SERVICES);
  for (const [name, s] of Object.entries(services)) {
    if (!s.running) continue;
    s.pid = pid;
    procs.push({ pid, ppid: 1, user: 'root', cmd: s.cmd, start: BOOT, tty: '?', time: '0:00', c: 0, svc: name });
    pid += 37;
  }
  procs.push({ pid: 4010, ppid: 1, user: 'root', cmd: 'sshd: root@pts/0', start: new Date('2026-12-16T09:12:00+09:00'), tty: '?', time: '0:00', c: 0 });
  procs.push({ pid: 4021, ppid: 4010, user: 'root', cmd: '-sh', start: new Date('2026-12-16T09:12:00+09:00'), tty: 'pts/0', time: '0:00', c: 0, shell: true });

  state.os = {
    boot: BOOT,
    runlevel: 3,
    nextPid: 5200,
    shellPid: 4021,
    umask: '0022',
    procs,
    services,
    members: Object.fromEntries(GROUPS.map(([n, , m]) => [n, [...m]])),
    nextUid: 103,
    nextGid: 103,
    lock: new Set(),
    packages: [
      { tag: 'HPUX11i-OE-Ent', rev: 'B.11.31.2505', kind: 'bundle', desc: 'HP-UX Enterprise Operating Environment Component', files: [] },
      { tag: 'OS-Core', rev: 'B.11.31', kind: 'product', desc: 'HP-UX Core Operating System', files: [], core: true },
      { tag: 'LVM', rev: 'B.11.31', kind: 'product', desc: 'HP-UX Logical Volume Manager', files: [], core: true },
      { tag: 'Networking', rev: 'B.11.31', kind: 'product', desc: 'HP-UX Networking', files: [], core: true },
      { tag: 'SW-DIST', rev: 'D.11.31.1303', kind: 'product', desc: 'HP-UX Software Distributor', files: [], core: true },
      { tag: 'T1471AA', rev: 'A.07.00.001', kind: 'product', desc: 'HP-UX Secure Shell', files: [], core: true },
      { tag: 'PHCO_40100', rev: '1.0', kind: 'patch', desc: 'sample base patch', files: [], core: true },
    ],
    depots: {
      '/var/tmp/sudo.depot': [
        { tag: 'sudo', rev: '1.9.5.1', kind: 'product', desc: 'sudo - execute a command as another user', files: [['/usr/local/bin/sudo', 'binary sudo\n', 0o4755], ['/usr/local/etc/sudoers', 'root ALL=(ALL) ALL\n', 0o440]] },
      ],
      '/var/tmp/lsof.depot': [
        { tag: 'lsof', rev: '4.94.0', kind: 'product', desc: 'lsof - list open files', files: [['/usr/local/bin/lsof', 'binary lsof\n', 0o755]] },
      ],
      '/var/tmp/gzip.depot': [
        { tag: 'gzip', rev: '1.10', kind: 'product', desc: 'gzip - GNU compression utility', files: [['/usr/local/bin/gzip', 'binary gzip\n', 0o755], ['/usr/local/bin/gunzip', 'binary gunzip\n', 0o755]] },
      ],
      '/var/tmp/gzip-addon.depot': [
        { tag: 'gzip-doc', rev: '1.10', kind: 'product', desc: 'gzip documentation', requires: ['gzip'], files: [['/usr/local/share/doc/gzip/README', 'gzip documentation\n', 0o644]] },
      ],
      '/var/tmp/patches.depot': [
        { tag: 'PHCO_41001', rev: '1.0', kind: 'patch', desc: 'sample command patch', files: [['/usr/lbin/patch_41001.marker', 'PHCO_41001\n', 0o444]] },
        { tag: 'PHSS_42002', rev: '1.0', kind: 'patch', desc: 'sample software patch', requires: ['PHCO_41001'], files: [['/usr/lbin/patch_42002.marker', 'PHSS_42002\n', 0o444]] },
        { tag: 'PHKL_43001', rev: '1.0', kind: 'patch', desc: 'sample kernel patch (reboot required)', reboot: true, files: [['/usr/lbin/patch_43001.marker', 'PHKL_43001\n', 0o444]] },
      ],
    },
    sdJobs: [],
    atJobs: [],
    cluster: {
      name: 'cluster1',
      nodes: [{ name: 'hpux1131', up: true }, { name: 'hpux1132', up: true }],
      pkgs: [
        { name: 'pkg1', state: 'running', node: 'hpux1131', autorun: true },
        { name: 'pkg2', state: 'halted', node: null, autorun: false },
      ],
    },
    disks: [
      { id: 'disk1', legacy: 'c2t0d0', hw: '0/1/1/0.0x0.0x0', mb: 140014, desc: 'HP      DG146BB976', parts: ['disk1_p1', 'disk1_p2', 'disk1_p3'] },
      { id: 'disk2', legacy: 'c2t1d0', hw: '0/1/1/0.0x1.0x0', mb: 140014, desc: 'HP      DG146BB976', parts: [] },
      { id: 'disk3', legacy: 'c2t2d0', hw: '0/1/1/0.0x2.0x0', mb: 286102, desc: 'HP      DG300BB976', parts: [] },
    ],
    pvs: {
      disk1_p2: { mb: 139000, vg: 'vg00', init: true },
      disk2: { mb: 140014, vg: null, init: false },
      disk3: { mb: 286102, vg: null, init: false },
    },
    vgs: {
      vg00: {
        pe: 32,
        active: true,
        pvs: ['disk1_p2'],
        lvs: [
          { name: 'lvol1', mb: 1792, fs: 'vxfs', fsMB: 1792, used: 345678, mp: '/stand' },
          { name: 'lvol2', mb: 4096, fs: null, swap: true },
          { name: 'lvol3', mb: 2048, fs: 'vxfs', fsMB: 2048, used: 612345, mp: '/' },
          { name: 'lvol4', mb: 1024, fs: 'vxfs', fsMB: 1024, used: 28640, mp: '/home' },
          { name: 'lvol5', mb: 3072, fs: 'vxfs', fsMB: 3072, used: 1215432, mp: '/opt' },
          { name: 'lvol6', mb: 2048, fs: 'vxfs', fsMB: 2048, used: 104856, mp: '/tmp' },
          { name: 'lvol7', mb: 4096, fs: 'vxfs', fsMB: 4096, used: 1923456, mp: '/usr' },
          { name: 'lvol8', mb: 4096, fs: 'vxfs', fsMB: 4096, used: 856120, mp: '/var' },
        ],
      },
    },
    mounts: [],
    swaps: [{ dev: '/dev/vg00/lvol2', pri: 1 }],
    net: {
      gw: '10.1.70.1',
      peers: ['10.1.70.100'],
      ifs: {
        lan0: { ppa: 0, hw: '0/1/2/0', mac: '0x001A4B3C5D6E', ip: '10.1.70.26', mask: '255.255.255.0', mtu: 1500, up: true, plumbed: true, ipkts: 1284467, opkts: 983120 },
        lan1: { ppa: 1, hw: '0/1/2/1', mac: '0x001A4B3C5D6F', ip: null, mask: null, mtu: 1500, up: false, plumbed: false, ipkts: 0, opkts: 0 },
        lo0: { ppa: -1, ip: '127.0.0.1', mask: '255.0.0.0', mtu: 32808, up: true, plumbed: true, ipkts: 8734, opkts: 8734 },
      },
    },
    tunables: {
      dbc_max_pct: 50,
      maxfiles: 256,
      maxfiles_lim: 4096,
      maxuprc: 256,
      max_thread_proc: 256,
      msgmni: 512,
      ncsize: 8192,
      nkthread: 8416,
      nproc: 4200,
      semmni: 2048,
      shmmax: 1073741824,
      shmseg: 120,
    },
    tunableDefaults: { dbc_max_pct: 50, maxfiles: 256, maxfiles_lim: 4096, maxuprc: 256, max_thread_proc: 256, msgmni: 512, ncsize: 8192, nkthread: 8416, nproc: 4200, semmni: 2048, shmmax: 1073741824, shmseg: 120 },
    sessionSeq: 0,
  };
  const order = ['/', '/stand', '/var', '/usr', '/tmp', '/opt', '/home'];
  for (const mp of order) {
    const lv = state.os.vgs.vg00.lvs.find((l) => l.mp === mp);
    state.os.mounts.push({ dev: `/dev/vg00/${lv.name}`, mp, at: BOOT });
  }
}

export function vgByName(state, name) {
  return state.os.vgs[name] ?? null;
}

export function peTotal(state, vg) {
  return vg.pvs.reduce((a, k) => a + Math.floor(state.os.pvs[k].mb / vg.pe), 0);
}

export function peAlloc(vg) {
  return vg.lvs.reduce((a, lv) => a + Math.ceil(lv.mb / vg.pe), 0);
}

// LV를 PV 순서대로 채워 PV별 할당 PE를 계산한다.
export function pvAlloc(state, vgName) {
  const vg = state.os.vgs[vgName];
  const left = Object.fromEntries(vg.pvs.map((k) => [k, Math.floor(state.os.pvs[k].mb / vg.pe)]));
  const used = Object.fromEntries(vg.pvs.map((k) => [k, 0]));
  for (const lv of vg.lvs) {
    let need = Math.ceil(lv.mb / vg.pe);
    for (const k of vg.pvs) {
      const take = Math.min(need, left[k]);
      left[k] -= take;
      used[k] += take;
      need -= take;
    }
  }
  return used;
}

export function findLv(state, path) {
  const m = /^\/dev\/(vg[^/]+)\/([^/]+)$/.exec(path);
  const vg = m && state.os.vgs[m[1]];
  if (!vg) return null;
  const lv = vg.lvs.find((l) => l.name === m[2]) ?? vg.lvs.find((l) => `r${l.name}` === m[2]);
  return lv ? { vg, vgName: m[1], lv, raw: !vg.lvs.some((l) => l.name === m[2]) } : null;
}

// /dev/disk/disk2, /dev/rdisk/disk2, /dev/dsk/c2t1d0 같은 경로를 PV 키로 바꾼다.
export function pvKey(state, path) {
  const base = path.slice(path.lastIndexOf('/') + 1);
  if (state.os.pvs[base]) return base;
  const leg = state.os.disks.find((d) => d.legacy === base.replace(/s\d+$/, ''));
  if (leg && state.os.pvs[leg.id]) return leg.id;
  return null;
}

export function syncAccounts(state, vfs) {
  const lines = Object.entries(state.users).map(([n, u]) => `${n}:${u.locked ? '*LK*' : '*'}:${u.uid}:${state.gids[u.groups[0]]}:${u.gecos ?? ''}:${u.home ?? '/'}:${u.shell ?? ''}`);
  vfs.writeFile('/etc/passwd', '/', lines.join('\n') + '\n');
  const members = state.os.members;
  const g = state.groups.map((n) => `${n}::${state.gids[n]}:${(members[n] ?? []).join(',')}`);
  vfs.writeFile('/etc/group', '/', g.join('\n') + '\n');
}
