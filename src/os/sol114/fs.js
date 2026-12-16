import { setFile } from './lib.js';

const INSTALLED = new Date('2026-08-01T10:15:00+09:00');

const release = `                             Oracle Solaris 11.4 SPARC
  Copyright (c) 1983, 2026, Oracle and/or its affiliates.
                            Assembled 01 August 2026
`;

const bashrc = `# ~/.bashrc
PS1='\\u@\\h:\\w\\$ '
`;

const profile = `# ~/.profile
export PATH=/usr/bin:/usr/sbin
`;

const sshdConfig = `# sshd_config (simulated)
Port 22
PermitRootLogin no
PubkeyAuthentication yes
`;

const messages = `Dec  1 09:00:12 solaris genunix: [ID 723699 kern.notice] system booted
Dec  1 09:00:20 solaris svc.startd[11]: [ID 652011 daemon.warning] svc:/system/early-manifest-import:default: Method "start" completed
Dec 10 09:12:33 solaris svc.startd[11]: [ID 748625 daemon.error] network/ntp:default failed: transitioned to maintenance (see 'svcs -xv' for details)
Dec 16 09:15:03 solaris sshd[1920]: [ID 800047 auth.info] Accepted publickey for root from 192.168.10.5
`;

const files = {
  '/etc/release': release,
  '/etc/nodename': 'solaris\n',
  '/etc/inet/hosts': '#\n# Internet host table\n#\n::1 localhost\n127.0.0.1 localhost loghost\n192.168.10.21 solaris\n192.168.10.1 gateway\n',
  '/etc/shells': '/usr/bin/bash\n/usr/bin/ksh93\n/usr/bin/sh\n/usr/bin/pfbash\n/sbin/sh\n',
  '/etc/nsswitch.conf': 'passwd:     files\ngroup:      files\nhosts:      files dns\nipnodes:    files dns\n',
  '/etc/resolv.conf': 'nameserver 192.168.10.1\n',
  '/etc/motd': 'Oracle Corporation      SunOS 5.11      11.4    August 2026\n',
  '/etc/vfstab': '#device\tdevice\tmount\tFS\tfsck\tmount\tmount\n#to mount\tto fsck\tpoint\ttype\tpass\tat boot\toptions\n/devices\t-\t/devices\tdevfs\t-\tno\t-\n/proc\t-\t/proc\tproc\t-\tno\t-\nswap\t-\t/tmp\ttmpfs\t-\tyes\t-\n',
  '/etc/system': '* Solaris system file (simulated)\n',
  '/etc/inet/ntp.client': 'driftfile /var/ntp/ntp.drift\nserver 192.168.10.1 iburst\n',
  '/etc/ssh/sshd_config': sshdConfig,
  '/etc/default/login': '#ident\t"%Z%%M%\t%I%\t%E% SMI"\nCONSOLE=/dev/console\nPASSREQ=YES\n',
  '/etc/skel/.profile': profile,
  '/etc/skel/.bashrc': bashrc,
  '/root/.profile': profile,
  '/root/.bashrc': bashrc,
  '/export/home/kim/.profile': profile,
  '/export/home/kim/.bashrc': bashrc,
  '/var/adm/messages': messages,
  '/usr/share/lib/zoneinfo/README': 'zoneinfo (simulated)\n',
};

export function buildFs(vfs) {
  const dirs = ['dev', 'devices', 'etc', 'etc/inet', 'etc/ssh', 'etc/default', 'etc/skel', 'etc/cron.d', 'etc/zones', 'etc/security', 'export', 'export/home', 'home', 'kernel', 'mnt', 'net', 'opt', 'platform', 'proc', 'root', 'rpool', 'system', 'system/zones', 'system/volatile', 'tmp', 'usr', 'usr/bin', 'usr/sbin', 'usr/lib', 'usr/share', 'usr/gnu', 'usr/gnu/bin', 'usr/xpg4', 'usr/xpg4/bin', 'usr/ucb', 'usr/local', 'var', 'var/adm', 'var/crash', 'var/cores', 'var/log', 'var/share', 'var/spool', 'var/svc', 'var/svc/log', 'var/tmp', 'var/ntp', 'sbin'];
  for (const d of dirs) vfs.mkdirp('/' + d, '/', { owner: 'root', group: 'root' });
  vfs.stat('/tmp', '/').mode = 0o1777;
  vfs.stat('/var/tmp', '/').mode = 0o1777;
  vfs.stat('/root', '/').mode = 0o700;
  vfs.symlink('/bin', 'usr/bin');
  vfs.symlink('/lib', 'usr/lib');
  vfs.symlink('/etc/hosts', 'inet/hosts');
  vfs.symlink('/var/run', '../system/volatile');
  for (const [path, content] of Object.entries(files)) setFile(vfs, path, content, path.startsWith('/export/home/kim/') ? { owner: 'kim', group: 'staff' } : {});
  const kim = vfs.stat('/export/home/kim', '/');
  kim.owner = 'kim';
  kim.group = 'staff';
  const setTime = (n) => {
    n.mtime = INSTALLED;
    for (const c of Object.values(n.children ?? {})) setTime(c);
  };
  setTime(vfs.root);
  for (const p of ['/var/adm/messages', '/etc/nodename']) vfs.stat(p, '/').mtime = new Date('2026-12-16T09:15:03+09:00');
}
