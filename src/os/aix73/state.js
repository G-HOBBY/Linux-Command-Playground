// AIX 7.3 가상 시스템 상태. 모든 수치와 이름은 시뮬레이터용 가안이다(docs/verify/aix73.md 참고).
import { z2 } from './lib.js';
import { baseRpms, repoRpms, placeRpmFiles } from './rpm-data.js';

export const SERIAL = '00F9C4A24C00';
export const MODEL = 'IBM,9009-22A';
export const MACHINE_SN = '78C4A2X';
export const OSLEVEL = '7300-02-01-2346';

const fs = (name, level, desc, path = 'usr') => ({ name, level, desc, path, state: 'COMMITTED' });

export function baseFilesets() {
  const L = '7.3.2.0';
  return [
    fs('bos.64bit', L, 'Base Operating System 64 bit Runtime'),
    fs('bos.acct', L, 'Accounting Services'),
    fs('bos.adt.base', L, 'Base Application Development Toolkit'),
    fs('bos.adt.include', L, 'Base Application Development Include Files'),
    fs('bos.adt.lib', L, 'Base Application Development Libraries'),
    fs('bos.adt.libm', L, 'Base Application Development Math Library'),
    fs('bos.diag.rte', L, 'Hardware Diagnostics'),
    fs('bos.mp64', L, 'Base Operating System 64-bit Multiprocessor Runtime'),
    fs('bos.net.nfs.client', L, 'Network File System Client'),
    fs('bos.net.nfs.server', L, 'Network File System Server'),
    fs('bos.net.tcp.client', L, 'TCP/IP Client Support'),
    fs('bos.net.tcp.server', L, 'TCP/IP Server'),
    fs('bos.perf.libperfstat', L, 'Performance Statistics Library Interface'),
    fs('bos.perf.perfstat', L, 'Performance Statistics Interface'),
    fs('bos.perf.tools', L, 'Base Performance Tools'),
    fs('bos.rte', L, 'Base Operating System Runtime'),
    fs('bos.rte.commands', L, 'Commands'),
    fs('bos.rte.control', L, 'System Control Commands'),
    fs('bos.rte.filesystem', L, 'Filesystem Administration'),
    fs('bos.rte.install', L, 'LPP Install Commands'),
    fs('bos.rte.libc', L, 'libc Library'),
    fs('bos.rte.lvm', L, 'Logical Volume Manager'),
    fs('bos.rte.net', L, 'Network'),
    fs('bos.rte.security', L, 'Base Security Function'),
    fs('bos.rte.shell', L, 'Shells (bsh, ksh, csh)'),
    fs('bos.rte.tty', L, 'Base TTY Support and Commands'),
    fs('bos.sysmgt.serv_aid', L, 'Software Error Logging and Dump Service Aids'),
    fs('bos.sysmgt.smit', L, 'System Management Interface Tool (SMIT)'),
    fs('bos.sysmgt.sysbr', L, 'System Backup and BOS Install Utilities'),
    fs('bos.sysmgt.trace', L, 'Software Trace Service Aids'),
    fs('devices.chrp.base.rte', L, 'Common Hardware Reference Platform Runtime'),
    fs('devices.common.IBM.ethernet.rte', L, 'Common Ethernet Runtime'),
    fs('devices.common.IBM.mpio.rte', L, 'MPIO Disk Management'),
    fs('devices.vdevice.IBM.l-lan.rte', L, 'Virtual I/O Ethernet Support'),
    fs('devices.vdevice.IBM.vscsi.rte', L, 'Virtual SCSI Client Support'),
    fs('openssh.base.client', '9.9.1019.1000', 'Open Secure Shell Commands'),
    fs('openssh.base.server', '9.9.1019.1000', 'Open Secure Shell Server'),
    fs('openssl.base', '3.0.15.1000', 'Open Secure Socket Layer'),
    fs('perfagent.tools', L, 'Local Performance Analysis & Control Commands'),
    fs('rpm.rte', '4.18.1.1', 'RPM Package Manager'),
    fs('rsct.core.rmc', '3.3.0.0', 'RSCT Resource Monitoring and Control'),
  ];
}

export function mediaFilesets() {
  return [
    { ...fs('bos.sysmgt.nim.master', '7.3.2.0', 'Network Install Manager - Master Tools'), requires: ['bos.sysmgt.nim.client'] },
    fs('bos.sysmgt.nim.client', '7.3.2.0', 'Network Install Manager - Client Tools'),
    fs('bos.compat.cmds', '7.3.0.0', 'AIX 3.2 Compatibility Commands'),
    fs('bos.suma', '7.3.2.0', 'Service Update Management Assistant (SUMA)'),
    { ...fs('bos.net.ipsec.rte', '7.3.2.0', 'IP Security Runtime Commands'), requires: ['bos.net.tcp.client'] },
    fs('bos.cifs_fs.rte', '7.3.2.0', 'Common Internet File System Client'),
    fs('rsct.opt.storagerm', '3.3.0.0', 'RSCT Storage Resource Manager'),
    fs('Java8_64.jre', '8.0.0.645', 'Java SDK 64-bit JRE'),
  ];
}

// SP 매체에 들어 있는 갱신 레벨. update_all 이 이 목록을 설치된 파일셋과 비교한다.
export function updateFilesets() {
  const L = '7.3.2.2';
  return [
    fs('bos.rte.install', L, 'LPP Install Commands'),
    fs('bos.rte.libc', L, 'libc Library'),
    fs('bos.rte.commands', L, 'Commands'),
    fs('bos.rte.lvm', L, 'Logical Volume Manager'),
    fs('bos.net.tcp.client', L, 'TCP/IP Client Support'),
    fs('bos.net.tcp.server', L, 'TCP/IP Server'),
    fs('bos.sysmgt.sysbr', L, 'System Backup and BOS Install Utilities'),
    fs('openssh.base.server', '9.9.1019.1100', 'Open Secure Shell Server'),
    fs('openssh.base.client', '9.9.1019.1100', 'Open Secure Shell Commands'),
  ];
}

export const SP_LEVELS = { '7.3.2.0': '7300-02-01-2346', '7.3.2.2': '7300-02-02-2420' };

export function baseServices() {
  const s = (name, group, cmd, pid = null) => ({ name, group, cmd, pid });
  return [
    s('syslogd', 'ras', '/usr/sbin/syslogd', 5243004),
    s('portmap', 'portmap', '/usr/sbin/portmap', 5439916),
    s('inetd', 'tcpip', '/usr/sbin/inetd', 5636498),
    s('sshd', 'tcpip', '/usr/sbin/sshd -D', 5898618),
    s('qdaemon', 'spooler', '/usr/sbin/qdaemon', 6029704),
    s('writesrv', 'spooler', '/usr/bin/writesrv', 6160782),
    s('ctrmc', 'rsct', '/usr/sbin/rsct/bin/rmcd -a IBM.LPCommands -r', 6291844),
    s('IBM.MgmtDomainRM', 'rsct_rm', '/usr/sbin/rsct/bin/IBM.MgmtDomainRMd', 6553980),
    s('sendmail', 'mail', '/usr/lib/sendmail -bd -q30m'),
    s('snmpd', 'tcpip', '/usr/sbin/snmpd'),
    s('xntpd', 'tcpip', '/usr/sbin/xntpd'),
    s('biod', 'nfs', '/usr/sbin/biod 6'),
    s('nfsd', 'nfs', '/usr/sbin/nfsd 3891'),
    s('rpc.lockd', 'nfs', '/usr/sbin/rpc.lockd'),
    s('rpc.statd', 'nfs', '/usr/sbin/rpc.statd'),
    s('rpc.mountd', 'nfs', '/usr/sbin/rpc.mountd'),
    s('lpd', 'spooler', '/usr/sbin/lpd'),
    s('named', 'tcpip', '/usr/sbin/named'),
    s('dhcpcd', 'tcpip', '/usr/sbin/dhcpcd'),
    s('routed', 'tcpip', '/usr/sbin/routed'),
  ];
}

function baseInittab() {
  const t = (id, rl, action, cmd) => ({ id, rl, action, cmd });
  return [
    t('init', '2', 'initdefault', ''),
    t('brc', '', 'sysinit', '/sbin/rc.boot 3 >/dev/console 2>&1 # Phase 3 of system boot'),
    t('powerfail', '', 'powerfail', '/etc/rc.powerfail 2>&1 | alog -tboot > /dev/console # Power Failure Detection'),
    t('rc', '23456789', 'wait', '/etc/rc 2>&1 | alog -tboot > /dev/console # Multi-User checks'),
    t('fbcheck', '23456789', 'wait', '/usr/sbin/fbcheck 2>&1 | alog -tboot > /dev/console # run /etc/firstboot'),
    t('srcmstr', '23456789', 'respawn', '/usr/sbin/srcmstr # System Resource Controller'),
    t('rctcpip', '23456789', 'wait', '/etc/rc.tcpip > /dev/console 2>&1 # Start TCP/IP daemons'),
    t('rcnfs', '23456789', 'wait', '/etc/rc.nfs > /dev/console 2>&1 # Start NFS Daemons'),
    t('cron', '23456789', 'respawn', '/usr/sbin/cron'),
    t('piobe', '2', 'wait', '/usr/lib/lpd/pio/etc/pioinit >/dev/null 2>&1 # pb cleanup'),
    t('qdaemon', '23456789', 'wait', '/usr/bin/startsrc -sqdaemon'),
    t('writesrv', '23456789', 'wait', '/usr/bin/startsrc -swritesrv'),
    t('uprintfd', '23456789', 'respawn', '/usr/sbin/uprintfd'),
    t('shdaemon', '2', 'off', '/usr/sbin/shdaemon >/dev/console 2>&1 # High availability daemon'),
    t('l2', '2', 'wait', '/etc/rc.d/rc 2'),
    t('l3', '3', 'wait', '/etc/rc.d/rc 3'),
    t('tty0', '2', 'off', '/usr/sbin/getty /dev/tty0 __tty1 # Console'),
  ];
}

const dev = (name, cls, sub, type, loc, desc, state = 'Available') => ({ name, cls, sub, type, loc, desc, state });

function baseDevices() {
  return [
    dev('L2cache0', 'memory', 'sys', 'L2cache_rspc', '00-00', 'L2 Cache'),
    dev('en0', 'if', 'EN', 'en', '', 'Standard Ethernet Network Interface'),
    dev('ent0', 'adapter', 'vdevice', 'IBM,l-lan', '', 'Virtual I/O Ethernet Adapter (l-lan)'),
    dev('et0', 'if', 'IE3', 'et', '', 'IEEE 802.3 Ethernet Network Interface', 'Defined'),
    dev('cd0', 'cdrom', 'vscsi', 'vopt', '', 'Virtual SCSI Optical Served by VIO Server'),
    dev('hdisk0', 'disk', 'vscsi', 'vdisk', '', 'Virtual SCSI Disk Drive'),
    dev('hdisk1', 'disk', 'vscsi', 'vdisk', '', 'Virtual SCSI Disk Drive'),
    dev('hdisk2', 'disk', 'vscsi', 'vdisk', '', 'Virtual SCSI Disk Drive'),
    dev('inet0', 'tcpip', 'TCPIP', 'inet', '', 'Internet Network Extension'),
    dev('lo0', 'if', 'LO', 'lo', '', 'Loopback Network Interface'),
    dev('lvdd', 'lvm', 'lvm', 'lvdd', '', 'LVM Device Driver'),
    dev('mem0', 'memory', 'sys', 'totmem', '00-00', 'Memory'),
    dev('proc0', 'processor', 'sys', 'proc_rspc', '00-00', 'Processor'),
    dev('proc8', 'processor', 'sys', 'proc_rspc', '00-08', 'Processor'),
    dev('pty0', 'pseudo', 'pty', 'pty', '', 'Asynchronous Pseudo-Terminal'),
    dev('sys0', 'sys', 'node', 'chrp', '', 'System Object'),
    dev('sysplanar0', 'planar', 'sys', 'sysplanar_rspc', '', 'System Planar'),
    dev('vio0', 'bus', 'vdevice', 'vio', '', 'Virtual I/O Bus'),
    dev('vsa0', 'adapter', 'vdevice', 'hvterm1', '', 'LPAR Virtual Serial Adapter'),
    dev('vscsi0', 'adapter', 'vdevice', 'IBM,v-scsi', '', 'Virtual SCSI Client Adapter'),
    dev('vty0', 'tty', 'vsa', 'tty', '', 'Asynchronous Terminal'),
  ];
}

// 장치 속성 기본값. chdev로 바꾼 값은 d.attrs에 덮어쓴다.
export function defaultAttrs(d, st) {
  const A = (attr, value, desc, user = 'True') => ({ attr, value: String(value), desc, user });
  switch (d.name) {
    case 'sys0':
      return [
        A('autorestart', 'true', 'Automatically REBOOT OS after a crash'),
        A('boottype', 'disk', 'N/A', 'False'),
        A('conslogin', 'enable', 'System Console Login'),
        A('cpuguard', 'enable', 'CPU Guard'),
        A('fwversion', 'IBM,VL950_145', 'Firmware version and revision levels', 'False'),
        A('ghostdev', 0, 'Recreate ODM devices on system change / modify PVID'),
        A('iostat', 'false', 'Continuously maintain DISK I/O history'),
        A('keylock', 'normal', 'State of system keylock at boot time', 'False'),
        A('max_capacity', '4.00', 'Maximum potential processor capacity', 'False'),
        A('maxbuf', 20, 'Maximum number of pages in block I/O BUFFER CACHE'),
        A('maxmbuf', 0, 'Maximum Kbytes of real memory allowed for MBUFS'),
        A('maxpout', 8193, 'HIGH water mark for pending write I/Os per file'),
        A('maxuproc', 4096, 'Maximum number of PROCESSES allowed per user'),
        A('minpout', 4096, 'LOW water mark for pending write I/Os per file'),
        A('modelname', MODEL, 'Machine name', 'False'),
        A('ncargs', 1024, 'ARG/ENV list size in 4K byte blocks'),
        A('pre430core', 'false', 'Use pre-430 style CORE dump'),
        A('pre520tune', 'disable', 'Pre-520 tuning compatibility mode'),
        A('realmem', st.os.mem * 1024, 'Amount of usable physical memory in Kbytes', 'False'),
        A('sed_config', 'select', 'Stack Execution Disable (SED) Mode'),
        A('systemid', `IBM,02${MACHINE_SN}`, 'Hardware system identifier', 'False'),
      ];
    case 'inet0':
      return [A('hostname', st.hostname, 'Host Name'), A('rout6', '', 'ipv6 route'), A('route', '', 'Route')];
    case 'mem0':
      return [A('goodsize', st.os.mem, 'Amount of usable physical memory in Mbytes', 'False'), A('size', st.os.mem, 'Total amount of physical memory in Mbytes', 'False')];
    case 'ent0':
      return [
        A('chksum_offload', 'yes', 'Enable Transmit Checksum Offload'),
        A('jumbo_frames', 'no', 'Enable Transmit Jumbo Frames'),
        A('lso_ipv4', 'yes', 'Enable Large Send Offload for IPv4'),
        A('mac_addr', '0x' + st.os.ifs.en0.mac.replaceAll(':', ''), 'Hardware address', 'False'),
        A('media_speed', 'Auto_Negotiation', 'Media Speed'),
        A('use_alt_addr', 'no', 'Enable Alternate Ethernet Address'),
      ];
    case 'en0': {
      const i = st.os.ifs.en0;
      return [
        A('mtu', i.mtu, 'Maximum IP Packet Size for This Device'),
        A('netaddr', i.ip, 'Internet Address'),
        A('netmask', i.mask, 'Subnet Mask'),
        A('state', i.up ? 'up' : 'down', 'Current Interface Status'),
        A('tcp_recvspace', '', 'Set Socket Buffer Space for Receiving'),
        A('tcp_sendspace', '', 'Set Socket Buffer Space for Sending'),
      ];
    }
    case 'proc0':
    case 'proc8':
      return [
        A('frequency', 2750000000, 'Processor Speed', 'False'),
        A('smt_enabled', 'true', 'Processor SMT enabled', 'False'),
        A('smt_threads', 4, 'Number of SMT threads', 'False'),
        A('state', 'enable', 'Processor state', 'False'),
        A('type', 'PowerPC_POWER9', 'Processor type', 'False'),
      ];
    default:
      if (d.cls === 'disk') {
        const pv = st.os.pvs.find((p) => p.name === d.name);
        return [
          A('PCM', 'PCM/friend/vscsi', 'Path Control Module', 'False'),
          A('algorithm', 'fail_over', 'Algorithm'),
          A('hcheck_interval', 0, 'Health Check Interval'),
          A('pvid', pv && pv.pvid !== 'none' ? pv.pvid + '0000000000000000' : 'none', 'Physical volume identifier', 'False'),
          A('queue_depth', 3, 'Queue DEPTH'),
          A('reserve_policy', 'no_reserve', 'Reserve Policy'),
        ];
      }
      return [];
  }
}

// errpt 타임스탬프: MMDDhhmmYY
export function ts(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const o = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return `${o.month}${o.day}${o.hour}${o.minute}${o.year}`;
}

const NO_DEFAULTS = {
  arpqsize: 12, arpt_killc: 20, clean_partial_conns: 0, ipforwarding: 0, ipqmaxlen: 512, ipsendredirects: 1, ipsrcrouteforward: 1,
  rfc1323: 0, sb_max: 1048576, somaxconn: 1024, tcp_ephemeral_high: 65535, tcp_ephemeral_low: 32768, tcp_keepidle: 14400,
  tcp_keepinit: 150, tcp_keepintvl: 150, tcp_mssdflt: 1460, tcp_nodelayack: 0, tcp_recvspace: 262144, tcp_sendspace: 262144,
  udp_ephemeral_high: 65535, udp_ephemeral_low: 32768, udp_recvspace: 655360, udp_sendspace: 65536,
};

export function initState(state, vfs) {
  const now = vfs.now();
  const day = 86400000;
  const att = (id, pgrp, groups, home, shell, gecos = '') => ({ id, pgrp, groups, home, shell, gecos, pwset: true, locked: false, extra: {} });
  const ifs = {
    en0: { ip: '10.10.10.21', mask: '255.255.255.0', mtu: 1500, up: true, mac: 'fa:16:3e:12:34:56', ipkts: 4861022, opkts: 3190447, ierrs: 0, oerrs: 0, coll: 0 },
    lo0: { ip: '127.0.0.1', mask: '255.0.0.0', mtu: 16896, up: true, mac: '', ipkts: 85316, opkts: 85316, ierrs: 0, oerrs: 0, coll: 0 },
  };
  const old = new Date(now - 14 * day);
  const proc = (pid, ppid, user, cmd, tty, stime, time = '0:00') => ({ pid, ppid, user, cmd, tty, stime, time });
  const os = {
    model: MODEL,
    serial: SERIAL,
    lpar: { id: 5, name: 'aix73' },
    oslevel: OSLEVEL,
    mem: 8192,
    ncpu: 2,
    smt: 4,
    ent: 1.0,
    boot: new Date(now.getTime() - (14 * day + 3 * 3600000 + 22 * 60000)),
    umask: '022',
    gateway: '10.10.10.1',
    ifs,
    no: Object.fromEntries(Object.entries(NO_DEFAULTS).map(([k, v]) => [k, { cur: v, def: v }])),
    filesets: baseFilesets(),
    media: mediaFilesets(),
    updates: updateFilesets(),
    rpms: baseRpms().map((r) => ({ ...r, installed: new Date(now - 40 * day) })),
    rpmRepo: repoRpms(),
    rpmMeta: new Date(now - 12 * 60000),
    fixes: ['7300-00_AIX_ML', '7300-01_AIX_ML', '7300-02_AIX_ML'],
    srv: baseServices(),
    inittab: baseInittab(),
    nextPid: 7340034,
    procs: [
      proc(1, 0, 'root', '/etc/init', '-', old),
      proc(3211264, 1, 'root', '/usr/sbin/srcmstr', '-', old),
      proc(3604830, 1, 'root', '/usr/sbin/cron', '-', old),
      proc(4063570, 1, 'root', '/usr/sbin/uprintfd', '-', old),
      proc(4784390, 5898618, 'root', 'sshd: root@pts/0', '-', new Date(now - 20 * 60000)),
      proc(5111112, 4784390, 'root', '-ksh', 'pts/0', new Date(now - 20 * 60000)),
    ],
    users: {
      root: att(0, 'system', ['system', 'bin', 'sys', 'security', 'cron', 'audit', 'lp'], '/', '/usr/bin/ksh'),
      daemon: att(1, 'staff', ['staff'], '/etc', ''),
      bin: att(2, 'bin', ['bin', 'sys'], '/bin', ''),
      sys: att(3, 'sys', ['sys'], '/usr/sys', ''),
      adm: att(4, 'adm', ['adm'], '/var/adm', ''),
      uucp: att(5, 'uucp', ['uucp'], '/usr/lib/uucp', '/usr/sbin/uucp/uucico'),
      guest: att(100, 'usr', ['usr'], '/home/guest', '/usr/bin/ksh'),
      nobody: att(4294967294, 'nobody', ['nobody'], '/', '/usr/bin/ksh'),
      lpd: att(9, 'nobody', ['nobody'], '/', '/usr/bin/ksh'),
      lp: att(11, 'lp', ['lp'], '/var/spool/lp', '/usr/bin/ksh'),
      invscout: att(200, 'invscout', ['invscout'], '/var/adm/invscout', '/usr/bin/ksh'),
      nuucp: att(6, 'uucp', ['uucp'], '/var/spool/uucppublic', '/usr/sbin/uucp/uucico'),
      sshd: att(207, 'sshd', ['sshd'], '/var/empty', '/usr/bin/ksh', 'sshd privsep'),
    },
    groupsAttr: {
      system: { id: 0, users: ['root'] },
      staff: { id: 1, users: ['daemon'] },
      bin: { id: 2, users: ['root', 'bin'] },
      sys: { id: 3, users: ['root', 'bin', 'sys'] },
      adm: { id: 4, users: ['adm'] },
      uucp: { id: 5, users: ['uucp', 'nuucp'] },
      mail: { id: 6, users: [] },
      security: { id: 7, users: ['root'] },
      cron: { id: 8, users: ['root'] },
      printq: { id: 9, users: ['lp'] },
      audit: { id: 10, users: ['root'] },
      lp: { id: 11, users: ['root', 'lp'] },
      usr: { id: 100, users: ['guest'] },
      nobody: { id: 4294967294, users: ['nobody', 'lpd'] },
      invscout: { id: 200, users: ['invscout'] },
      sshd: { id: 201, users: ['sshd'] },
    },
    pvs: [
      { name: 'hdisk0', pvid: '00f9c4a2d8a5c3e1', vg: 'rootvg', sizeMB: 102400 },
      { name: 'hdisk1', pvid: '00f9c4a2e1f2a3b4', vg: 'datavg', sizeMB: 51200 },
      { name: 'hdisk2', pvid: 'none', vg: null, sizeMB: 51200 },
    ],
    vgs: [
      { name: 'rootvg', vgid: '00f9c4a200004c000000018d3e1f2a3b', pp: 128, pvs: ['hdisk0'], maxlvs: 256 },
      { name: 'datavg', vgid: '00f9c4a200004c000000018e5a6b7c8d', pp: 128, pvs: ['hdisk1'], maxlvs: 256 },
    ],
    lvs: [],
    fss: [],
    mounted: [],
    lvSeq: { lv: 0, fslv: 0, loglv: 1 },
    devices: baseDevices(),
    devAttrs: {},
    errlog: [
      { id: '2BFA76F6', t: 'T', c: 'S', res: 'SYSPROC', desc: 'SYSTEM SHUTDOWN BY USER', when: new Date(now - (14 * day + 3 * 3600000 + 25 * 60000)), seq: 1 },
      { id: '9DBCFDEE', t: 'T', c: 'O', res: 'errdemon', desc: 'ERROR LOGGING TURNED ON', when: new Date(now - (14 * day + 3 * 3600000 + 20 * 60000)), seq: 2 },
      { id: 'A924A5FC', t: 'P', c: 'S', res: 'SYSPROC', desc: 'SOFTWARE PROGRAM ABNORMALLY TERMINATED', when: new Date(now - 3 * day), seq: 3 },
    ],
    errSeq: 4,
    bootlist: ['hdisk0'],
    cron: '0 3 * * * /usr/sbin/skulker\n45 2 * * 0 /usr/lib/ras/dumpcheck >/dev/null 2>&1\n',
  };
  state.os = os;
  state.users = {};
  state.groups = [];
  state.gids = {};
  for (const [g, a] of Object.entries(os.groupsAttr)) {
    state.groups.push(g);
    state.gids[g] = a.id;
  }
  for (const [u, a] of Object.entries(os.users)) state.users[u] = { uid: a.id, gid: os.groupsAttr[a.pgrp].id, groups: a.groups };

  const lv = (name, type, lps, mount, usedMB = 0) => ({ name, vg: 'rootvg', type, lps, alloc: { hdisk0: lps }, mount, usedMB });
  os.lvs.push(
    lv('hd5', 'boot', 1, 'N/A'),
    lv('hd6', 'paging', 16, 'N/A', 20),
    lv('hd8', 'jfs2log', 1, 'N/A'),
    lv('hd4', 'jfs2', 4, '/', 310),
    lv('hd2', 'jfs2', 16, '/usr', 1480),
    lv('hd9var', 'jfs2', 8, '/var', 420),
    lv('hd3', 'jfs2', 8, '/tmp', 12),
    lv('hd1', 'jfs2', 8, '/home', 8),
    lv('hd10opt', 'jfs2', 8, '/opt', 150),
    lv('hd11admin', 'jfs2', 1, '/admin', 1),
    lv('lg_dumplv', 'sysdump', 8, 'N/A'),
    lv('livedump', 'jfs2', 2, '/var/adm/ras/livedump', 1),
    { name: 'datalv', vg: 'datavg', type: 'jfs2', lps: 40, alloc: { hdisk1: 40 }, mount: '/data', usedMB: 1240 },
    { name: 'loglv00', vg: 'datavg', type: 'jfs2log', lps: 1, alloc: { hdisk1: 1 }, mount: 'N/A', usedMB: 0 },
  );
  for (const l of os.lvs) {
    if (l.type === 'jfs2') os.fss.push({ lv: l.name, mount: l.mount, log: l.vg === 'rootvg' ? '/dev/hd8' : '/dev/loglv00', auto: true });
  }
  os.mounted = os.fss.map((f) => f.mount);
  for (const r of os.rpms) placeRpmFiles(vfs, r);
  vfs.mkdirp('/data', '/');
  vfs.mkdirp('/var/adm/ras/livedump', '/');
  vfs.mkdirp('/var/spool/cron/crontabs', '/');
  syncFiles(state, vfs);
}

export const vgOf = (st, name) => st.os.vgs.find((v) => v.name === name);
export const lvOf = (st, name) => st.os.lvs.find((l) => l.name === name);
export const pvOf = (st, name) => st.os.pvs.find((p) => p.name === name);
export const devOf = (st, name) => st.os.devices.find((d) => d.name === name);
export const fsOf = (st, mount) => st.os.fss.find((f) => f.mount === mount);

export function pvTotal(st, pv) {
  const vg = pv.vg ? vgOf(st, pv.vg) : null;
  return vg ? Math.floor(pv.sizeMB / vg.pp) - 1 : 0;
}

export function pvUsed(st, pv) {
  return st.os.lvs.reduce((a, l) => a + (l.alloc[pv.name] ?? 0), 0);
}

export function vgStats(st, vg) {
  const pvs = vg.pvs.map((n) => pvOf(st, n));
  const total = pvs.reduce((a, p) => a + pvTotal(st, p), 0);
  const used = pvs.reduce((a, p) => a + pvUsed(st, p), 0);
  return { pvs, total, used, free: total - used };
}

export function allocate(st, vg, n) {
  const alloc = {};
  let need = n;
  for (const p of vgStats(st, vg).pvs) {
    const take = Math.min(pvTotal(st, p) - pvUsed(st, p), need);
    if (take > 0) {
      alloc[p.name] = take;
      need -= take;
    }
  }
  return need > 0 ? null : alloc;
}

export const lvMB = (st, l) => l.lps * vgOf(st, l.vg).pp;

export function nextName(st, kind) {
  for (;;) {
    const n = `${kind}${z2(st.os.lvSeq[kind]++)}`;
    if (!lvOf(st, n)) return n;
  }
}

export function devAttrList(st, d) {
  const over = st.os.devAttrs[d.name] ?? {};
  return defaultAttrs(d, st).map((a) => (a.attr in over ? { ...a, value: over[a.attr] } : a));
}

// 상태가 바뀐 뒤 /etc 파일에 반영한다.
export function syncFiles(state, vfs) {
  const o = state.os;
  const passwd = Object.entries(o.users).map(([n, a]) => `${n}:!:${a.id}:${o.groupsAttr[a.pgrp].id}:${a.gecos}:${a.home}:${a.shell}`);
  vfs.writeFile('/etc/passwd', '/', passwd.join('\n') + '\n');
  const group = Object.entries(o.groupsAttr).map(([n, a]) => `${n}:!:${a.id}:${a.users.join(',')}`);
  vfs.writeFile('/etc/group', '/', group.join('\n') + '\n');
  vfs.writeFile('/etc/inittab', '/', o.inittab.map((t) => `${t.id}:${t.rl}:${t.action}:${t.cmd}`).join('\n') + '\n');
  vfs.writeFile('/var/spool/cron/crontabs/root', '/', o.cron);
  vfs.writeFile('/etc/filesystems', '/', filesystemsText(state));
  state.users = {};
  for (const [u, a] of Object.entries(o.users)) state.users[u] = { uid: a.id, gid: o.groupsAttr[a.pgrp].id, groups: a.groups };
  state.groups = Object.keys(o.groupsAttr);
  state.gids = Object.fromEntries(Object.entries(o.groupsAttr).map(([g, a]) => [g, a.id]));
}

function filesystemsText(st) {
  const stanzas = st.os.fss.map((f) => `${f.mount}:\n\tdev\t\t= /dev/${f.lv}\n\tvfs\t\t= jfs2\n\tlog\t\t= ${f.log}\n\tmount\t\t= ${f.auto ? 'true' : 'false'}\n\tcheck\t\t= false\n\tvol\t\t= ${f.lv}\n\tfree\t\t= false\n`);
  return stanzas.join('\n');
}
