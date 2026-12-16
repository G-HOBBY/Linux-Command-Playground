import { BASE, BASE_AUTO, PKGS, UPGRADES, PKG_SERVICES } from './pkgs.js';
import { tzAbbr } from './lib.js';
import { KERNEL_LOG } from './kernel.js';

export const KERNEL = '6.8.0-31-generic';
export const VERSION = '24.04';
export const HOST_NAME = 'ubuntu';

// [이름, uid, gid, gecos, 홈, 쉘]
export const SYSTEM_USERS = [
  ['root', 0, 0, 'root', '/root', '/bin/bash'],
  ['daemon', 1, 1, 'daemon', '/usr/sbin', '/usr/sbin/nologin'],
  ['bin', 2, 2, 'bin', '/bin', '/usr/sbin/nologin'],
  ['sys', 3, 3, 'sys', '/dev', '/usr/sbin/nologin'],
  ['sync', 4, 65534, 'sync', '/bin', '/bin/sync'],
  ['games', 5, 60, 'games', '/usr/games', '/usr/sbin/nologin'],
  ['man', 6, 12, 'man', '/var/cache/man', '/usr/sbin/nologin'],
  ['lp', 7, 7, 'lp', '/var/spool/lpd', '/usr/sbin/nologin'],
  ['mail', 8, 8, 'mail', '/var/mail', '/usr/sbin/nologin'],
  ['news', 9, 9, 'news', '/var/spool/news', '/usr/sbin/nologin'],
  ['uucp', 10, 10, 'uucp', '/var/spool/uucp', '/usr/sbin/nologin'],
  ['proxy', 13, 13, 'proxy', '/bin', '/usr/sbin/nologin'],
  ['www-data', 33, 33, 'www-data', '/var/www', '/usr/sbin/nologin'],
  ['backup', 34, 34, 'backup', '/var/backups', '/usr/sbin/nologin'],
  ['list', 38, 38, 'Mailing List Manager', '/var/list', '/usr/sbin/nologin'],
  ['irc', 39, 39, 'ircd', '/run/ircd', '/usr/sbin/nologin'],
  ['_apt', 42, 65534, '', '/nonexistent', '/usr/sbin/nologin'],
  ['nobody', 65534, 65534, 'nobody', '/nonexistent', '/usr/sbin/nologin'],
  ['systemd-network', 998, 998, 'systemd Network Management', '/', '/usr/sbin/nologin'],
  ['systemd-timesync', 996, 996, 'systemd Time Synchronization', '/', '/usr/sbin/nologin'],
  ['systemd-resolve', 991, 991, 'systemd Resolver', '/', '/usr/sbin/nologin'],
  ['messagebus', 100, 101, '', '/nonexistent', '/usr/sbin/nologin'],
  ['syslog', 101, 102, '', '/nonexistent', '/usr/sbin/nologin'],
  ['sshd', 102, 65534, '', '/run/sshd', '/usr/sbin/nologin'],
  ['polkitd', 990, 990, 'User for polkitd', '/', '/usr/sbin/nologin'],
  ['ubuntu', 1000, 1000, 'Ubuntu', '/home/ubuntu', '/bin/bash'],
];

export const SYSTEM_GROUPS = {
  root: 0, daemon: 1, bin: 2, sys: 3, adm: 4, tty: 5, disk: 6, lp: 7, mail: 8, news: 9, uucp: 10, man: 12, proxy: 13, kmem: 15, dialout: 20, fax: 21, voice: 22,
  cdrom: 24, floppy: 25, tape: 26, sudo: 27, audio: 29, dip: 30, 'www-data': 33, backup: 34, operator: 37, list: 38, irc: 39, src: 40, shadow: 42, utmp: 43,
  video: 44, sasl: 45, plugdev: 46, staff: 50, games: 60, users: 100, messagebus: 101, syslog: 102, ssh: 104, lxd: 110, 'systemd-resolve': 991, 'systemd-timesync': 996,
  'systemd-network': 998, polkitd: 990, 'systemd-journal': 999, ubuntu: 1000, nogroup: 65534,
};

const SUPP = { ubuntu: ['adm', 'cdrom', 'sudo', 'dip', 'lxd'], syslog: ['adm'] };

export function profileUsers() {
  const byGid = Object.fromEntries(Object.entries(SYSTEM_GROUPS).map(([n, g]) => [g, n]));
  const users = {};
  for (const [name, uid, gid] of SYSTEM_USERS) users[name] = { uid, gid, groups: [byGid[gid], ...(SUPP[name] ?? [])] };
  return users;
}

const SVC = (unit, desc, o = {}) => ({
  unit, desc, file: `/usr/lib/systemd/system/${unit}.service`, enabled: true, active: 'active', sub: 'running', pid: null, user: 'root', cmd: null,
  listen: [], docs: [], tasks: 1, mem: '1.0M', preset: 'enabled', masked: false, sysv: false, oneshot: false, trig: null, ...o,
});

function baseServices() {
  const s = {};
  const add = (u, d, o) => { s[u] = SVC(u, d, o); };
  add('ssh', 'OpenBSD Secure Shell server', { docs: ['man:sshd(8)', 'man:sshd_config(5)'], tasks: 1, mem: '3.1M', cmd: 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', listen: [['tcp', '0.0.0.0', 22, 'sshd'], ['tcp', '[::]', 22, 'sshd']], trig: 'ssh.socket', pid: 815, before: 'ExecStartPre=/usr/sbin/sshd -t' });
  add('cron', 'Regular background program processing daemon', { docs: ['man:cron(8)'], cmd: '/usr/sbin/cron -f -P', mem: '1.1M', pid: 640 });
  add('rsyslog', 'System Logging Service', { docs: ['man:rsyslogd(8)', 'man:rsyslog.conf(5)', 'https://www.rsyslog.com/doc/'], cmd: '/usr/sbin/rsyslogd -n -iNONE', user: 'syslog', tasks: 4, mem: '2.4M', trig: 'syslog.socket', pid: 650 });
  add('systemd-journald', 'Journal Service', { file: '/usr/lib/systemd/system/systemd-journald.service', docs: ['man:systemd-journald.service(8)', 'man:journald.conf(5)'], cmd: '/usr/lib/systemd/systemd-journald', mem: '16.2M', pid: 312, preset: 'static', enabled: null });
  add('systemd-udevd', 'Rule-based Manager for Device Events and Files', { docs: ['man:systemd-udevd.service(8)'], cmd: '/usr/lib/systemd/systemd-udevd', mem: '6.2M', pid: 355, preset: 'static', enabled: null });
  add('systemd-networkd', 'Network Configuration', { docs: ['man:systemd-networkd.service(8)'], cmd: '/usr/lib/systemd/systemd-networkd', mem: '3.9M', pid: 590, user: 'systemd-network', preset: 'enabled' });
  add('systemd-resolved', 'Network Name Resolution', { docs: ['man:systemd-resolved.service(8)'], cmd: '/usr/lib/systemd/systemd-resolved', user: 'systemd-resolve', mem: '8.1M', pid: 592, listen: [['tcp', '127.0.0.54', 53, 'systemd-resolve'], ['tcp', '127.0.0.53%lo', 53, 'systemd-resolve']] });
  add('systemd-timesyncd', 'Network Time Synchronization', { docs: ['man:systemd-timesyncd.service(8)'], cmd: '/usr/lib/systemd/systemd-timesyncd', user: 'systemd-timesync', mem: '2.2M', pid: 593 });
  add('systemd-logind', 'User Login Management', { docs: ['man:sd-login(3)', 'man:systemd-logind.service(8)'], cmd: '/usr/lib/systemd/systemd-logind', mem: '4.9M', pid: 655, preset: 'static', enabled: null });
  add('dbus', 'D-Bus System Message Bus', { docs: ['man:dbus-daemon(1)'], cmd: '@dbus-daemon --system --address=systemd: --nofork --nopidfile --systemd-activation --syslog-only', user: 'messagebus', mem: '2.0M', pid: 641, preset: 'static', enabled: null });
  add('snapd', 'Snap Daemon', { cmd: '/usr/lib/snapd/snapd', tasks: 9, mem: '32.4M', pid: 660 });
  add('ufw', 'Uncomplicated firewall', { docs: ['man:ufw(8)'], active: 'active', sub: 'exited', oneshot: true, mem: '0B', tasks: 0 });
  add('apparmor', 'Load AppArmor profiles', { docs: ['man:apparmor(7)', 'https://gitlab.com/apparmor/apparmor/wikis/home/'], active: 'active', sub: 'exited', oneshot: true, mem: '0B', tasks: 0 });
  add('unattended-upgrades', 'Unattended Upgrades Shutdown', { docs: ['man:unattended-upgrade(8)'], cmd: '/usr/bin/python3 /usr/share/unattended-upgrades/unattended-upgrade-shutdown --wait-for-signal', tasks: 2, mem: '9.8M' });
  add('getty@tty1', 'Getty on tty1', { file: '/usr/lib/systemd/system/getty@.service', docs: ['man:agetty(8)', 'man:systemd-getty-generator(8)'], cmd: '/sbin/agetty -o -p -- \\u --noclear - linux', mem: '208.0K', pid: 700 });
  return s;
}

function baseProcs(boot) {
  const t = boot.getTime() + 8000;
  const k = (pid, name, extra = {}) => ({ pid, ppid: 2, user: 'root', tty: '?', stat: 'S', start: t, time: '0:00', vsz: 0, rss: 0, cpu: 0, mem: 0, cmd: `[${name}]`, ...extra });
  const s = (pid, user, cmd, extra = {}) => ({ pid, ppid: 1, user, tty: '?', stat: 'Ss', start: t + 3000, time: '0:00', vsz: 18000, rss: 7000, cpu: 0, mem: 0.3, cmd, ...extra });
  return [
    { pid: 1, ppid: 0, user: 'root', tty: '?', stat: 'Ss', start: t, time: '0:03', vsz: 22420, rss: 13440, cpu: 0.1, mem: 0.6, cmd: '/sbin/init' },
    k(2, 'kthreadd', { ppid: 0 }), k(14, 'rcu_sched', { stat: 'I' }), k(16, 'ksoftirqd/0'), k(38, 'kworker/0:1-events', { stat: 'I' }),
    s(312, 'root', '/usr/lib/systemd/systemd-journald', { vsz: 49628, rss: 17060, mem: 0.8 }),
    s(355, 'root', '/usr/lib/systemd/systemd-udevd', { vsz: 31800, rss: 7800 }),
    s(590, 'systemd-network', '/usr/lib/systemd/systemd-networkd', { vsz: 21708, rss: 8320 }),
    s(592, 'systemd-resolve', '/usr/lib/systemd/systemd-resolved', { vsz: 25240, rss: 12160, mem: 0.6 }),
    s(593, 'systemd-timesync', '/usr/lib/systemd/systemd-timesyncd', { vsz: 91024, rss: 6528, stat: 'Ssl' }),
    s(640, 'root', '/usr/sbin/cron -f -P'),
    s(641, 'messagebus', '@dbus-daemon --system --address=systemd: --nofork --nopidfile --systemd-activation --syslog-only', { vsz: 9684, rss: 5120, stat: 'Ss' }),
    s(650, 'syslog', '/usr/sbin/rsyslogd -n -iNONE', { vsz: 222404, rss: 5632, stat: 'Ssl' }),
    s(655, 'root', '/usr/lib/systemd/systemd-logind', { vsz: 16684, rss: 8192 }),
    s(660, 'root', '/usr/lib/snapd/snapd', { vsz: 1535432, rss: 25600, mem: 1.2, stat: 'Ssl' }),
    s(700, 'root', '/sbin/agetty -o -p -- \\u --noclear - linux', { tty: 'tty1', vsz: 6120, rss: 1920, stat: 'Ss+' }),
    s(815, 'root', 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', { vsz: 15440, rss: 6400 }),
    s(1100, 'root', 'sshd: ubuntu [priv]', { ppid: 815, start: boot.getTime() + 60 * 1000, vsz: 17000, rss: 10624 }),
    s(1110, 'ubuntu', '/usr/lib/systemd/systemd --user', { start: boot.getTime() + 61 * 1000, vsz: 20336, rss: 11136 }),
    s(1112, 'ubuntu', '(sd-pam)', { ppid: 1110, start: boot.getTime() + 61 * 1000, vsz: 21156, rss: 3328 }),
    s(1180, 'ubuntu', 'sshd: ubuntu@pts/0', { ppid: 1100, start: boot.getTime() + 62 * 1000, vsz: 17424, rss: 7040, tty: '?' }),
    s(1181, 'ubuntu', '-bash', { ppid: 1180, tty: 'pts/0', start: boot.getTime() + 62 * 1000, vsz: 9208, rss: 5248, stat: 'Ss' }),
  ];
}

function bootJournal(boot, host, tz) {
  const T = (s) => boot.getTime() + Math.round(s * 1000);
  const J = (s, ident, pid, msg, o = {}) => ({ t: T(s), ident, pid, msg, unit: null, prio: 6, ...o });
  return [
    ...KERNEL_LOG.map(([sec, msg]) => J(sec, 'kernel', null, msg)),
    J(3, 'systemd', 1, 'Started systemd-journald.service - Journal Service.', { unit: 'systemd-journald.service' }),
    J(5, 'systemd', 1, 'Starting systemd-networkd.service - Network Configuration...', { unit: 'systemd-networkd.service' }),
    J(6, 'systemd-networkd', 590, 'enp0s3: Gained carrier', { unit: 'systemd-networkd.service' }),
    J(7, 'systemd-networkd', 590, 'enp0s3: DHCPv4 address 192.168.0.50/24, gateway 192.168.0.1 acquired from 192.168.0.1', { unit: 'systemd-networkd.service' }),
    J(7, 'systemd', 1, 'Started systemd-networkd.service - Network Configuration.', { unit: 'systemd-networkd.service' }),
    J(8, 'systemd', 1, 'Started cron.service - Regular background program processing daemon.', { unit: 'cron.service' }),
    J(8, 'cron', 640, '(CRON) INFO (pidfile fd = 3)', { unit: 'cron.service' }),
    J(8, 'cron', 640, '(CRON) INFO (Running @reboot jobs)', { unit: 'cron.service' }),
    J(9, 'systemd', 1, 'Started rsyslog.service - System Logging Service.', { unit: 'rsyslog.service' }),
    J(9, 'systemd', 1, 'Started snapd.service - Snap Daemon.', { unit: 'snapd.service' }),
    J(10, 'systemd', 1, 'Starting ssh.service - OpenBSD Secure Shell server...', { unit: 'ssh.service' }),
    J(11, 'sshd', 815, 'Server listening on 0.0.0.0 port 22.', { unit: 'ssh.service' }),
    J(11, 'sshd', 815, 'Server listening on :: port 22.', { unit: 'ssh.service' }),
    J(11, 'systemd', 1, 'Started ssh.service - OpenBSD Secure Shell server.', { unit: 'ssh.service' }),
    J(12, 'systemd', 1, 'Reached target multi-user.target - Multi-User System.'),
    J(60, 'sshd', 1100, 'Accepted publickey for ubuntu from 192.168.0.10 port 51234 ssh2: ED25519 SHA256:Qe0Yf8e3mJm1XkZc4B0yU2n1wG6s4kq9pZQvT0a3F5E', { unit: 'ssh.service' }),
    J(60, 'sshd', 1100, 'pam_unix(sshd:session): session opened for user ubuntu(uid=1000) by (uid=0)', { unit: 'ssh.service' }),
    J(60, 'systemd-logind', 655, 'New session 1 of user ubuntu.', { unit: 'systemd-logind.service' }),
  ].map((e) => ({ ...e, host, tz }));
}

const LOGROWS = (boot) => [
  { user: 'ubuntu', tty: 'pts/0', from: '192.168.0.10', login: boot.getTime() + 60000, out: null },
];

export function initState(state, vfs) {
  const now = vfs.now();
  const boot = new Date(now.getTime() - (2 * 3600 + 17 * 60 + 41) * 1000);
  const packages = {};
  for (const n of BASE) packages[n] = { ver: PKGS[n].ver, status: 'ii', auto: BASE_AUTO.includes(n), hold: false, base: true };
  const services = baseServices();
  const userinfo = {};
  for (const [name, uid, gid, gecos, home, shell] of SYSTEM_USERS) userinfo[name] = { gecos: name === 'ubuntu' ? 'Ubuntu' : gecos, home, shell, created: false };
  state.os = {
    boot,
    tzAbbr: tzAbbr(now, state.tz),
    packages,
    upgradable: { ...UPGRADES },
    listsFresh: false,
    services,
    procs: baseProcs(boot),
    nextPid: 1300,
    journal: bootJournal(boot, state.hostname, state.tz),
    userinfo,
    passwords: { ubuntu: null },
    locked: new Set(),
    sudoAuth: false,
    stack: [],
    crontabs: {},
    logins: LOGROWS(boot),
    ufw: { enabled: false, logging: 'low', defaults: { incoming: 'deny', outgoing: 'allow', routed: 'disabled' }, rules: [] },
    netplan: { network: { ethernets: { enp0s3: { dhcp4: true } }, version: 2 } },
    net: { ifname: 'enp0s3', mac: '08:00:27:3a:5c:1e', ip: '192.168.0.50', prefix: 24, gw: '192.168.0.1', dhcp: true, up: true, dns: ['127.0.0.53'] },
    mem: { total: 2012284, used: 337420, free: 1044532, shared: 1228, cache: 787840, avail: 1674864 },
    disk: { rootSize: 11758760, rootUsed: 5316204, bootSize: 1992552, bootUsed: 183616 },
    timeSync: true,
    ntpActive: true,
    dmesgRestrict: true,
    lastApt: null,
    holds: new Set(),
    snaps: {
      core22: { ver: '20240111', rev: '1380', track: 'latest/stable', pub: 'canonical✓', notes: 'base' },
      lxd: { ver: '5.21.1-d46c406', rev: '29351', track: '5.21/stable/…', pub: 'canonical✓', notes: '-' },
      snapd: { ver: '2.62', rev: '21759', track: 'latest/stable', pub: 'canonical✓', notes: 'snapd' },
    },
    ctr: null,
  };
  // 서비스 파일 PID를 실제 프로세스와 맞춘다.
  for (const sv of Object.values(services)) {
    if (sv.pid && !state.os.procs.some((p) => p.pid === sv.pid)) sv.pid = null;
  }
  setActive(state);
}

// 모듈 안에서 notFound 같은 상태 없는 함수가 참조할 현재 상태
let activeState = null;
export function setActive(s) { activeState = s; }
export function getActive() { return activeState; }

export function pkgServiceDef(name) {
  return PKG_SERVICES[name] ?? null;
}
