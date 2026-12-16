import { SERVICES, BOOT } from './state.js';

const INSTALLED = BOOT;

const motd = '';

const profileSh = `# @(#)B.11.31_LR
# Default (example of) system-wide profile.

trap "" 1 2 3
PATH=/usr/sbin:/usr/bin:/usr/ccs/bin:/usr/contrib/bin:/opt/nettladm/bin:/opt/fcms/bin:/opt/pd/bin:/usr/bin/X11:/usr/contrib/bin/X11:/opt/upgrade/bin:/opt/hparray/bin:/opt/resmon/bin:/opt/ssh/bin:/opt/hpsmh/bin:/sbin
export PATH
export TZ=KST-9
`;

const netconf = `# netconf: configuration values for core networking subsystems
HOSTNAME="hpux1131"
OPERATING_SYSTEM=HP-UX
LOOPBACK_ADDRESS=127.0.0.1

INTERFACE_NAME[0]="lan0"
IP_ADDRESS[0]="10.1.70.26"
SUBNET_MASK[0]="255.255.255.0"
BROADCAST_ADDRESS[0]=""
INTERFACE_STATE[0]=""
DHCP_ENABLE[0]=0
INTERFACE_MODULES[0]=""

ROUTE_DESTINATION[0]="default"
ROUTE_MASK[0]=""
ROUTE_GATEWAY[0]="10.1.70.1"
ROUTE_COUNT[0]="1"
ROUTE_ARGS[0]=""
`;

const inittab = `init:3:initdefault:
ioin::sysinit:/sbin/ioinitrc >/dev/console 2>&1
tape::sysinit:/sbin/mtinit > /dev/console 2>&1
muxi::sysinit:/sbin/dasetup </dev/console >/dev/console 2>&1 # mux initialization
stty::sysinit:/sbin/stty 9600 clocal icanon echo opost onlcr ienqak ixon icrnl ignpar </dev/systty >/dev/systty 2>&1
brcl:123456:wait:/sbin/brc >/dev/console 2>&1 # sets up bootrc
bchk::bootwait:/sbin/bcheckrc </dev/console >/dev/console 2>&1 # fsck, etc.
link::wait:/sbin/sh -c "/sbin/rm -f /dev/syscon; /sbin/ln /dev/systty /dev/syscon" >/dev/console 2>&1
slib::wait:/sbin/sh -c "/sbin/ldlibsetup </dev/console >/dev/console 2>&1"
sysi::bootwait:/sbin/sh -c "/sbin/sysinit </dev/console >/dev/console 2>&1"
cprt::bootwait:/sbin/cat /etc/copyright </dev/console >/dev/console 2>&1
sqnc::wait:/sbin/rc </dev/console >/dev/console 2>&1 # system initialization
cons:123456:respawn:/usr/sbin/getty -h console console
`;

const hosts = `# @(#)B.11.31_LR
127.0.0.1       localhost       loopback
10.1.70.26      hpux1131
10.1.70.1       gateway
`;

const fstab = `/dev/vg00/lvol3 / vxfs delaylog 0 1
/dev/vg00/lvol1 /stand vxfs tranflush 0 1
/dev/vg00/lvol4 /home vxfs delaylog 0 2
/dev/vg00/lvol5 /opt vxfs delaylog 0 2
/dev/vg00/lvol6 /tmp vxfs delaylog 0 2
/dev/vg00/lvol7 /usr vxfs delaylog 0 2
/dev/vg00/lvol8 /var vxfs delaylog 0 2
`;

const crontab = `#ident "@(#)root	1.6	96/10/09 SMI"
0 * * * * /usr/lib/sa/sa1
30 1 * * * /usr/sbin/logrotate_syslog
`;

const dirs = [
  'stand', 'sbin', 'sbin/init.d', 'sbin/rc1.d', 'sbin/rc2.d', 'sbin/rc3.d', 'etc', 'etc/rc.config.d', 'etc/lvmconf', 'etc/opt',
  'dev', 'dev/dsk', 'dev/rdsk', 'dev/disk', 'dev/rdisk', 'dev/vg00', 'home', 'net', 'opt', 'opt/ssh', 'opt/ssh/sbin', 'tmp', 'mnt',
  'usr', 'usr/bin', 'usr/sbin', 'usr/lbin', 'usr/lib', 'usr/local', 'usr/local/bin', 'usr/local/etc', 'usr/contrib', 'usr/share',
  'var', 'var/adm', 'var/adm/syslog', 'var/adm/crash', 'var/opt', 'var/tmp', 'var/spool', 'var/spool/cron', 'var/spool/cron/crontabs',
  'var/sw', 'var/empty', 'var/mail', 'var/spool/uucppublic', 'lost+found',
];

const usrBin = ['awk', 'basename', 'cat', 'chgrp', 'chmod', 'chown', 'cp', 'cut', 'date', 'dirname', 'du', 'echo', 'egrep', 'env', 'expr', 'fgrep', 'file', 'find', 'getacl', 'grep', 'groups', 'head', 'id', 'kill', 'last', 'ln', 'logins', 'ls', 'mkdir', 'more', 'mv', 'passwd', 'pg', 'ps', 'rm', 'rmdir', 'sed', 'setacl', 'sleep', 'sort', 'swinstall', 'tail', 'tar', 'tee', 'touch', 'tr', 'uname', 'uniq', 'vi', 'w', 'wc', 'who', 'crontab', 'getconf', 'sar', 'vmstat', 'iostat', 'top', 'model', 'netstat', 'bdf', 'ping', 'swlist', 'swremove', 'swverify'];
const usrSbin = ['arp', 'cron', 'diskinfo', 'extendfs', 'fsadm', 'fsck', 'fstyp', 'groupadd', 'groupdel', 'groupmod', 'ifconfig', 'inetd', 'insf', 'ioscan', 'kctune', 'lanscan', 'lvcreate', 'lvdisplay', 'lvextend', 'lvlnboot', 'lvreduce', 'lvremove', 'machinfo', 'mkfs', 'mount', 'newfs', 'nwmgr', 'pvcreate', 'pvdisplay', 'swagentd', 'swapinfo', 'swapon', 'syslogd', 'umount', 'useradd', 'userdel', 'usermod', 'vgcfgbackup', 'vgchange', 'vgcreate', 'vgdisplay', 'vgextend', 'vgremove', 'xntpd', 'sendmail'];

function rcScript(name, svc) {
  return `#!/sbin/sh
# ${svc.desc}
PATH=/usr/sbin:/usr/bin:/sbin
export PATH
. /etc/rc.config.d/${svc.cfgFile ?? svc.script}
case $1 in
  start_msg) echo "Start ${svc.desc}";;
  stop_msg)  echo "Stop ${svc.desc}";;
  start)     ${svc.cmd} ;;
  stop)      kill \`cat /var/run/${svc.script}.pid\` ;;
  *)         echo "usage: $0 {start|stop|start_msg|stop_msg}"; exit 1 ;;
esac
`;
}

export function build(vfs) {
  for (const d of dirs) vfs.mkdirp('/' + d, '/');
  vfs.stat('/tmp', '/').mode = 0o1777;
  vfs.stat('/var/tmp', '/').mode = 0o1777;
  vfs.stat('/stand', '/').mode = 0o755;
  vfs.stat('/lost+found', '/').mode = 0o700;
  vfs.symlink('/bin', 'usr/bin');
  vfs.symlink('/lib', 'usr/lib');
  vfs.symlink('/sbin/rc3.d/S100sshd', '../init.d/secsh');

  const w = (path, content, mode = 0o644, owner = 'root', group = 'sys') => {
    vfs.writeFile(path, '/', content, { owner, group, mode });
  };
  w('/etc/profile', profileSh);
  w('/etc/hosts', hosts);
  w('/etc/inittab', inittab);
  w('/etc/fstab', fstab);
  w('/etc/motd', motd);
  w('/etc/shells', '/sbin/sh\n/usr/bin/sh\n/usr/bin/ksh\n/usr/bin/csh\n/usr/bin/keysh\n/usr/bin/rksh\n/usr/bin/rsh\n/usr/bin/posix/sh\n/bin/sh\n');
  w('/etc/passwd', '');
  w('/etc/group', '');
  w('/etc/hostname', 'hpux1131\n');
  w('/etc/rc.config.d/netconf', netconf);
  w('/etc/rc.config.d/cron', 'CRON=1\n');
  w('/etc/rc.config.d/syslogd', 'SYSLOGD_OPTS="-D"\n');
  w('/etc/rc.config.d/swagentd', 'SWAGENTD=1\n');
  w('/etc/rc.config.d/sendmail', 'export SENDMAIL_SERVER=1\nexport SENDMAIL_SERVER_NAME=""\n');
  w('/etc/rc.config.d/sshd', '# Set to 1 to start the HP-UX Secure Shell daemon\nexport SSHD_START=1\n');
  w('/etc/rc.config.d/xntpd', 'export XNTPD=0\nexport XNTPD_ARGS=\n');
  w('/etc/rc.config.d/nfsconf', 'NFS_CLIENT=0\nNFS_SERVER=0\nNUM_NFSD=16\nNUM_NFSIOD=16\n');
  vfs.mkdirp('/etc/skel', '/');
  w('/etc/skel/.profile', '# default .profile for new users\nPATH=$PATH:.\nexport PATH\n');
  w('/var/spool/cron/crontabs/root', crontab, 0o600);
  w('/var/adm/syslog/syslog.log', 'Dec 16 09:12:03 hpux1131 sshd[4010]: Accepted password for root from 10.1.70.100 port 51442 ssh2\nDec 16 09:12:03 hpux1131 inetd[1137]: Reading configuration\n');
  w('/etc/lvmconf/vg00.conf', 'binary LVM configuration backup\n', 0o600);

  for (const name of usrBin) w(`/usr/bin/${name}`, `binary ${name}\n`, 0o555, 'bin', 'bin');
  for (const name of usrSbin) w(`/usr/sbin/${name}`, `binary ${name}\n`, 0o555, 'root', 'sys');
  for (const [name, svc] of Object.entries(SERVICES)) w(`/sbin/init.d/${svc.script}`, rcScript(name, svc), 0o555, 'root', 'sys');
  w('/opt/ssh/sbin/sshd', 'binary sshd\n', 0o555, 'root', 'sys');
  w('/stand/vmunix', 'kernel\n', 0o555, 'root', 'sys');
  w('/stand/bootconf', '0\t/dev/disk/disk1_p2\n');
  for (const f of ['sudo', 'lsof', 'gzip']) w(`/var/tmp/${f}.depot`, `SD depot (${f})\n`);

  const dev = (path, kind, major, minor, mode, group = 'sys') => {
    const n = vfs.writeFile(path, '/', '', { owner: 'bin', group, mode });
    n.dev = { kind, major, minor };
  };
  const disks = [['disk1', 'c2t0d0', 1], ['disk2', 'c2t1d0', 2], ['disk3', 'c2t2d0', 3]];
  for (const [id, leg, n] of disks) {
    const hex = '0x' + String(n).padStart(6, '0');
    dev(`/dev/disk/${id}`, 'b', 64, hex, 0o640);
    dev(`/dev/rdisk/${id}`, 'c', 188, hex, 0o640);
    const l = '0x' + (0x020000 + (n - 1) * 0x100).toString(16).padStart(6, '0');
    dev(`/dev/dsk/${leg}`, 'b', 1, l, 0o640);
    dev(`/dev/rdsk/${leg}`, 'c', 188, l, 0o640);
  }
  for (const p of [1, 2, 3]) {
    const hex = '0x' + String(0x000001 + p * 0x10000).toString(16).padStart(6, '0');
    dev(`/dev/disk/disk1_p${p}`, 'b', 64, hex, 0o640);
    dev(`/dev/rdisk/disk1_p${p}`, 'c', 188, hex, 0o640);
  }
  dev('/dev/vg00/group', 'c', 64, '0x000000', 0o640, 'sys');
  for (let i = 1; i <= 8; i++) {
    const hex = '0x00' + String(i).padStart(2, '0') + '00';
    dev(`/dev/vg00/lvol${i}`, 'b', 64, hex, 0o640);
    dev(`/dev/vg00/rlvol${i}`, 'c', 64, hex, 0o640);
  }
  dev('/dev/console', 'c', 0, '0x000000', 0o622, 'sys');
  dev('/dev/null', 'c', 3, '0x000002', 0o666, 'sys');
  dev('/dev/tty', 'c', 207, '0x000000', 0o666, 'sys');

  const setTime = (n) => {
    n.mtime = INSTALLED;
    for (const c of Object.values(n.children ?? {})) setTime(c);
  };
  setTime(vfs.root);
  vfs.stat('/var/adm/syslog/syslog.log', '/').mtime = new Date('2026-12-16T09:12:03+09:00');
  for (const l of ['/bin', '/lib', '/sbin/rc3.d/S100sshd']) vfs.stat(l, '/', false).mode = 0o755;
  vfs.root.owner = 'root';
  vfs.root.group = 'root';
}
