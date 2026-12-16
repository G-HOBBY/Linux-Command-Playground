// OS 상태. 값은 실제 Solaris 11.4 장비 출력으로 대조하기 전까지 가안이다(docs/verify/sol114.md).
export const BOOT = new Date('2026-12-01T09:00:00+09:00');
export const BRANCH = '11.4.42.0.0.111.0';
export const UNAME_VERSION = '11.4.42.0.0.151.0';
export const PLATFORM = 'SUNW,SPARC-Enterprise-T5120';

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

// [이름, uid, 기본 그룹, 설명, 홈, 쉘]
export const ACCOUNTS = [
  ['root', 0, 'root', 'Super-User', '/root', '/usr/bin/bash'],
  ['daemon', 1, 'other', '', '/', ''],
  ['bin', 2, 'bin', '', '/', ''],
  ['sys', 3, 'sys', '', '/', ''],
  ['adm', 4, 'adm', 'Admin', '/var/adm', ''],
  ['dladm', 15, 'sys', 'Datalink Admin', '/', ''],
  ['netadm', 16, 'netadm', 'Network Admin', '/', ''],
  ['netcfg', 17, 'netadm', 'Network Configuration Admin', '/', ''],
  ['sshd', 22, 'sshd', 'sshd privsep', '/var/empty', ''],
  ['smmsp', 25, 'smmsp', 'SendMail Message Submission Program', '/', ''],
  ['lp', 71, 'lp', 'Line Printer Admin', '/', ''],
  ['webservd', 80, 'webservd', 'WebServer Reserved UID', '/', ''],
  ['svctag', 95, 'staff', 'Service Tag UID', '/', ''],
  ['nobody', 60001, 'nobody', 'NFS Anonymous Access User', '/', ''],
  ['noaccess', 60002, 'noaccess', 'No Access User', '/', ''],
  ['nobody4', 65534, 'nogroup', 'SunOS 4.x NFS Anonymous Access User', '/', ''],
  ['kim', 1001, 'staff', 'Kim', '/export/home/kim', '/usr/bin/bash'],
];

export const GROUPS = [
  ['root', 0], ['other', 1], ['bin', 2], ['sys', 3], ['adm', 4], ['uucp', 5], ['mail', 6], ['tty', 7], ['lp', 8],
  ['nuucp', 9], ['staff', 10], ['daemon', 12], ['sysadmin', 14], ['smmsp', 25], ['sshd', 22], ['netadm', 65],
  ['webservd', 80], ['nobody', 60001], ['noaccess', 60002], ['nogroup', 65534],
];

const SVC_LOG = (fmri) => '/var/svc/log/' + fmri.replace(/^svc:\//, '').replace(/\//g, '-') + '.log';

// [fmri, 설명, 상태, 프로세스(사용자, 명령) 또는 null, 의존]
const SERVICE_TABLE = [
  ['svc:/system/early-manifest-import:default', 'early manifest import', 'online', null],
  ['svc:/system/svc/restarter:default', 'SMF master restarter', 'online', ['root', '/usr/sbin/svc.startd']],
  ['svc:/system/filesystem/root:default', 'root filesystem mount', 'online', null],
  ['svc:/system/boot-archive:default', 'check boot archive content', 'online', null],
  ['svc:/system/filesystem/local:default', 'local filesystem mounts', 'online', null],
  ['svc:/system/identity:node', 'system identity', 'online', null],
  ['svc:/system/rbac:default', 'RBAC Service', 'online', null],
  ['svc:/system/coreadm:default', 'core file configuration', 'online', null],
  ['svc:/system/cryptosvc:default', 'cryptographic services', 'online', null],
  ['svc:/system/utmp:default', 'utmpx monitoring', 'online', ['root', '/usr/lib/utmpd']],
  ['svc:/system/name-service/cache:default', 'name service cache daemon', 'online', ['root', '/usr/sbin/nscd']],
  ['svc:/system/fmd:default', 'fault manager', 'online', ['root', '/usr/lib/fm/fmd/fmd']],
  ['svc:/system/system-log:rsyslog', 'system log', 'online', ['root', '/usr/sbin/rsyslogd -n']],
  ['svc:/system/cron:default', 'clock daemon (cron)', 'online', ['root', '/usr/sbin/cron']],
  ['svc:/system/zones:default', 'Solaris Zones', 'online', null],
  ['svc:/system/zones-monitoring:default', 'Zones monitoring', 'online', ['root', '/usr/lib/zones/zonestatd']],
  ['svc:/system/console-login:default', 'console login', 'online', ['root', '/usr/lib/saf/ttymon -g -d /dev/console -l console -T sun -m ldterm,ttcompat -h -p solaris console login: ']],
  ['svc:/system/dbus:default', 'D-Bus message bus', 'online', ['root', '/usr/bin/dbus-daemon --system']],
  ['svc:/system/auditd:default', 'audit daemon', 'disabled', ['root', '/usr/sbin/auditd']],
  ['svc:/network/physical:default', 'physical network interfaces', 'online', null],
  ['svc:/network/netcfgd:default', 'network configuration daemon', 'online', ['netadm', '/lib/inet/netcfgd']],
  ['svc:/network/ip-interface-management:default', 'IP interface management', 'online', ['netadm', '/lib/inet/ipmgmtd']],
  ['svc:/network/location:default', 'network location', 'online', null],
  ['svc:/network/dns/client:default', 'DNS resolver client', 'online', null],
  ['svc:/network/rpc/bind:default', 'RPC bindings', 'online', ['root', '/usr/sbin/rpcbind']],
  ['svc:/network/inetd:default', 'inetd', 'online', ['root', '/usr/lib/inet/inetd start']],
  ['svc:/network/ssh:default', 'SSH server', 'online', ['root', '/usr/lib/ssh/sshd']],
  ['svc:/network/smtp:sendmail', 'sendmail SMTP', 'disabled', ['root', '/usr/lib/sendmail -bd -q15m']],
  ['svc:/network/ftp:default', 'FTP server', 'disabled', null],
  ['svc:/network/telnet:default', 'telnet server', 'disabled', null],
  ['svc:/network/nfs/server:default', 'NFS server', 'disabled', ['root', '/usr/lib/nfs/nfsd']],
  ['svc:/network/ntp:default', 'Network Time Protocol (NTP)', 'maintenance', ['root', '/usr/lib/inet/xntpd']],
  ['svc:/milestone/single-user:default', 'single-user milestone', 'online', null],
  ['svc:/milestone/network:default', 'network milestone', 'online', null],
  ['svc:/milestone/name-services:default', 'name services milestone', 'online', null],
  ['svc:/milestone/multi-user:default', 'multi-user milestone', 'online', null],
  ['svc:/milestone/multi-user-server:default', 'multi-user server milestone', 'online', null],
];

function buildServices() {
  const services = {};
  let pid = 100;
  for (const [fmri, desc, state, proc] of SERVICE_TABLE) {
    const s = {
      fmri,
      desc,
      state,
      enabled: state !== 'disabled',
      stime: BOOT,
      proc: proc ? { user: proc[0], cmd: proc[1] } : null,
      pid: 0,
      log: SVC_LOG(fmri),
      reason: '',
      deps: [],
    };
    if (state === 'online' && proc) s.pid = pid += 7;
    services[fmri] = s;
  }
  const net = ['svc:/network/ssh:default', 'svc:/network/inetd:default', 'svc:/network/rpc/bind:default', 'svc:/network/ntp:default'];
  for (const f of net) services[f].deps = [['require_all', 'none', 'svc:/milestone/network:default'], ['require_all', 'none', 'svc:/system/filesystem/local:default']];
  services['svc:/network/ntp:default'].reason = 'Start method exited with $SMF_EXIT_ERR_CONFIG. (/etc/inet/ntp.conf 없음)';
  services['svc:/network/ntp:default'].stime = new Date('2026-12-10T09:12:33+09:00');
  return services;
}

const BASE_PROCS = [
  [0, 0, 'root', 'sched', 'sched'],
  [1, 0, 'root', '/usr/sbin/init', 'init'],
  [2, 0, 'root', 'pageout', 'pageout'],
  [3, 0, 'root', 'fsflush', 'fsflush'],
  [4, 0, 'root', 'kmem_task', 'kmem_task'],
];

// 패키지 저장소. 이름 -> { ver, summary, desc, cat, size(KB), deps, files, services }
const R = (ver, summary, cat, size, extra = {}) => ({ ver, summary, desc: summary, cat, size, deps: [], files: [], services: [], ...extra });

export function repoCatalog() {
  return {
    entire: R('11.4', 'Incorporation to lock all system packages to the same build', 'Meta Packages/Incorporations', 5),
    'consolidation/osnet/osnet-incorporation': R('11.4', 'Incorporation to constrain core OS packages', 'Meta Packages/Incorporations', 12),
    'system/kernel': R('11.4', 'Core Solaris Kernel', 'System/Core', 51200),
    'system/library': R('11.4', 'Core Solaris Libraries', 'System/Libraries', 20480),
    'system/core-os': R('11.4', 'Core Solaris', 'System/Core', 30720),
    'system/network': R('11.4', 'Core Solaris Network Infrastructure', 'System/Core', 4096),
    'system/file-system/zfs': R('11.4', 'ZFS File System', 'System/File System', 8192),
    'system/zones': R('11.4', 'Solaris Zones', 'System/Virtualization', 6144),
    'system/management/fault-management': R('11.4', 'Fault Management Architecture', 'System/Administration and Configuration', 3072),
    'install/beadm': R('11.4', 'Boot Environment Administration', 'System/Administration and Configuration', 512),
    'package/pkg': R('11.4', 'Image Packaging System', 'System/Packaging', 9216),
    'shell/bash': R('5.1', 'GNU Bourne-Again shell (bash)', 'System/Shells', 2048),
    'shell/ksh93': R('93.21', 'Korn Shell 93', 'System/Shells', 2560),
    'text/less': R('668', 'The less pager', 'Applications/System Utilities', 300),
    'service/network/ssh': R('11.4', 'Secure Shell Server', 'System/Security', 1024),
    'service/network/ssh-common': R('11.4', 'Secure Shell common files', 'System/Security', 512),
    'service/network/ntp': R('4.2.8', 'NTP, Network Time Protocol', 'System/Services', 2048),
    'service/network/nfs': R('11.4', 'Network File System (NFS) server', 'System/Services', 1536),
    'security/sudo': R('1.9.17', 'sudo - authority delegation tool', 'System/Security', 1700),
    'system/network/ipadm': R('11.4', 'IP interface administration', 'System/Core', 256),
    'web/server/apache-24': R('2.4.62', 'Apache Web Server V2.4', 'Web Services/Application and Web Servers', 14336, {
      files: ['/usr/apache2/2.4/bin/httpd', '/etc/apache2/2.4/httpd.conf', '/var/apache2/2.4/htdocs/index.html'],
      services: [['svc:/network/http:apache24', 'Apache 2.4 HTTP server', ['webservd', '/usr/apache2/2.4/bin/httpd -f /etc/apache2/2.4/httpd.conf -k start']]],
    }),
    'web/curl': R('8.9.1', 'curl - command line URL transfer tool', 'Applications/Internet', 1100, { files: ['/usr/bin/curl'] }),
    'web/wget': R('1.21.4', 'wget - command line web file retrieval tool', 'Applications/Internet', 900, { files: ['/usr/bin/wget'] }),
    'developer/versioning/git': R('2.46.0', 'git - the fast distributed version control system', 'Development/Source Code Management', 22528, { files: ['/usr/bin/git'] }),
    'developer/build/gnu-make': R('4.4.1', 'GNU Make', 'Development/GNU', 700, { files: ['/usr/bin/gmake'] }),
    'editor/nano': R('7.2', 'GNU nano text editor', 'Applications/Text Editors', 600, { files: ['/usr/bin/nano'] }),
    'text/tree': R('2.1.1', 'tree - list contents of directories in a tree-like format', 'Applications/System Utilities', 120, { files: ['/usr/bin/tree'] }),
    'utility/tmux': R('3.4', 'tmux - terminal multiplexer', 'Applications/System Utilities', 800, { files: ['/usr/bin/tmux'] }),
    'shell/zsh': R('5.9', 'Z shell (zsh)', 'System/Shells', 5120, { files: ['/usr/bin/zsh'] }),
    'runtime/python-39': R('3.9.18', 'Python 3.9 Runtime', 'Development/Python', 61440, { files: ['/usr/bin/python3.9'] }),
    'system/management/snmp/net-snmp': R('5.9.4', 'Net-SNMP agent and tools', 'System/Administration and Configuration', 6144, {
      services: [['svc:/application/management/net-snmp:default', 'Net-SNMP agent', ['root', '/usr/sbin/snmpd -f']]],
    }),
  };
}

const INSTALLED_DEFAULT = [
  'entire', 'consolidation/osnet/osnet-incorporation', 'system/kernel', 'system/library', 'system/core-os', 'system/network',
  'system/file-system/zfs', 'system/zones', 'system/management/fault-management', 'install/beadm', 'package/pkg', 'shell/bash',
  'shell/ksh93', 'text/less', 'service/network/ssh', 'service/network/ssh-common', 'service/network/ntp', 'service/network/nfs',
  'security/sudo', 'system/network/ipadm',
];

function buildPools() {
  const ds = (name, o) => ({ name, type: 'filesystem', own: 0, refer: 0, props: {}, origin: null, mounted: null, ...o });
  return {
    pools: {
      rpool: { name: 'rpool', size: 59.5 * GB, health: 'ONLINE', vdevs: [{ type: 'disk', disks: ['c1t0d0s0'] }], altroot: '-', scrub: null, history: [], props: { autoexpand: 'off', autoreplace: 'off', bootfs: 'rpool/ROOT/solaris', listsnapshots: 'off', version: '51' } },
    },
    datasets: {
      rpool: ds('rpool', { own: 73.5 * KB, refer: 73.5 * KB, props: { mountpoint: '/rpool' } }),
      'rpool/ROOT': ds('rpool/ROOT', { own: 31 * KB, refer: 31 * KB, props: { mountpoint: 'legacy', canmount: 'off' } }),
      'rpool/ROOT/solaris': ds('rpool/ROOT/solaris', { own: 4.2 * GB, refer: 4.2 * GB, props: { mountpoint: '/' } }),
      'rpool/ROOT/solaris/var': ds('rpool/ROOT/solaris/var', { own: 380 * MB, refer: 380 * MB, props: { mountpoint: '/var' } }),
      'rpool/VARSHARE': ds('rpool/VARSHARE', { own: 1.2 * GB, refer: 1.2 * GB, props: { mountpoint: '/var/share' } }),
      'rpool/export': ds('rpool/export', { own: 32 * KB, refer: 32 * KB, props: { mountpoint: '/export' } }),
      'rpool/export/home': ds('rpool/export/home', { own: 2.6 * GB, refer: 2.6 * GB, props: { mountpoint: '/export/home' } }),
      'rpool/dump': ds('rpool/dump', { type: 'volume', own: 2.0 * GB, refer: 2.0 * GB, props: { volsize: '2G' } }),
      'rpool/swap': ds('rpool/swap', { type: 'volume', own: 2.1 * GB, refer: 2.1 * GB, props: { volsize: '2G' } }),
    },
    snapshots: {},
  };
}

export function initialOs() {
  const services = buildServices();
  const repo = repoCatalog();
  const installed = {};
  for (const n of INSTALLED_DEFAULT) installed[n] = { installedAt: BOOT };
  const zfs = buildPools();
  return {
    release: 'Oracle Solaris 11.4 SPARC',
    boot: BOOT,
    services,
    nextPid: 4100,
    shell: { pid: 4011, at: new Date('2026-12-16T09:15:00+09:00') },
    basePids: BASE_PROCS,
    extraProcs: [],
    pkg: {
      repo,
      installed,
      frozen: {},
      branch: {},
      updateAvailable: true,
      history: [{ at: BOOT, op: 'install', what: 'entire', result: 'Succeeded' }],
      publishers: [
        { name: 'solaris', sticky: true, type: 'origin', status: 'online', preferred: true, origin: 'http://pkg.oracle.com/solaris/release/', proxy: '-' },
      ],
    },
    ...zfs,
    disks: [
      { name: 'c1t0d0', desc: 'ORCL-VIRTUAL-DISK-1.0 cyl 65533 alt 2 hd 16 sec 255', size: 60 * GB, pool: 'rpool' },
      { name: 'c1t1d0', desc: 'ORCL-VIRTUAL-DISK-1.0 cyl 65533 alt 2 hd 16 sec 255', size: 20 * GB, pool: null },
      { name: 'c1t2d0', desc: 'ORCL-VIRTUAL-DISK-1.0 cyl 65533 alt 2 hd 16 sec 255', size: 20 * GB, pool: null },
      { name: 'c1t3d0', desc: 'ORCL-VIRTUAL-DISK-1.0 cyl 65533 alt 2 hd 16 sec 255', size: 20 * GB, pool: null },
    ],
    bes: [
      { name: 'solaris', active: true, nextBoot: true, mountpoint: '/', space: 4.9 * GB, policy: 'static', created: new Date('2026-08-01T10:15:00+09:00'), desc: '' },
    ],
    zones: [
      { id: 0, name: 'global', status: 'running', path: '/', brand: 'solaris', ip: 'shared', cfg: { zonepath: '/' } },
      { id: '-', name: 'zone1', status: 'installed', path: '/system/zones/zone1', brand: 'solaris', ip: 'excl', cfg: { zonepath: '/system/zones/zone1', brand: 'solaris', 'ip-type': 'exclusive', autoboot: 'false' } },
    ],
    links: [
      { name: 'net0', cls: 'phys', media: 'Ethernet', state: 'up', speed: 1000, duplex: 'full', device: 'e1000g0', mtu: 1500, mac: '0:14:4f:fa:12:34', over: '--' },
      { name: 'net1', cls: 'phys', media: 'Ethernet', state: 'unknown', speed: 0, duplex: 'half', device: 'e1000g1', mtu: 1500, mac: '0:14:4f:fa:12:35', over: '--' },
    ],
    ifs: ['lo0', 'net0'],
    addrs: [
      { obj: 'lo0/v4', type: 'static', state: 'ok', addr: '127.0.0.1/8' },
      { obj: 'net0/v4', type: 'static', state: 'ok', addr: '192.168.10.21/24' },
      { obj: 'lo0/v6', type: 'static', state: 'ok', addr: '::1/128' },
    ],
    routes: [{ dest: 'default', gw: '192.168.10.1', flags: 'UG', iface: 'net0' }],
    ipforward: false,
    hosts: { '192.168.10.1': 'gateway', '127.0.0.1': 'localhost' },
    faults: [],
    swap: [{ path: '/dev/zvol/dsk/rpool/swap', dev: '285,1', swaplo: 8, blocks: 4194296, free: 4194296 }],
    acct: {},
    crontab: { root: ['#ident\t"%Z%%M%\t%I%\t%E% SMI"', '10 3 * * 0,4 /etc/cron.d/logchecker', '30 3 * * * [ -x /usr/lib/gss/gsscred_clean ] && /usr/lib/gss/gsscred_clean'] },
    logins: [{ user: 'root', tty: 'console', at: new Date('2026-12-01T09:05:00+09:00'), host: '' }, { user: 'root', tty: 'pts/1', at: new Date('2026-12-16T09:15:00+09:00'), host: '192.168.10.5' }],
    coreadm: { global: 'disabled', init: 'core', pattern: '/var/cores/core.%f.%p' },
    dump: { device: '/dev/zvol/dsk/rpool/dump', savedir: '/var/crash', savecore: 'yes' },
    kernelMods: [
      ['0', 'sparcv9/unix', 'unix', '1'], ['1', 'sparcv9/genunix', 'genunix', '1'], ['2', 'sparcv9/platmod', 'platmod', '1'],
      ['5', 'sparcv9/ufs', 'ufs', '1'], ['8', 'sparcv9/zfs', 'zfs', '1'], ['12', 'sparcv9/ip', 'ip', '1'], ['15', 'sparcv9/tcp', 'tcp', '1'],
      ['20', 'sparcv9/e1000g', 'e1000g', '1'], ['25', 'sparcv9/sd', 'sd', '1'],
    ],
  };
}

export function repoServiceEntry(fmri, desc, proc) {
  return { fmri, desc, state: 'disabled', enabled: false, stime: BOOT, proc: proc ? { user: proc[0], cmd: proc[1] } : null, pid: 0, log: SVC_LOG(fmri), reason: '', deps: [] };
}
