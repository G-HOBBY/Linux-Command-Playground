const dirs = [
  'admin', 'audit', 'dev', 'etc', 'etc/security', 'etc/ssh', 'home', 'lost+found', 'opt', 'proc', 'sbin', 'tmp', 'usr', 'usr/bin', 'usr/sbin',
  'usr/lib', 'usr/lpp', 'usr/sys', 'usr/sys/inst.images', 'usr/local', 'usr/share', 'var', 'var/adm', 'var/adm/ras', 'var/adm/sa', 'var/spool',
  'var/spool/cron', 'var/tmp', 'var/empty', 'home/guest',
];

const usrBin = ['awk', 'cat', 'chmod', 'chown', 'cp', 'date', 'df', 'du', 'echo', 'find', 'grep', 'head', 'id', 'kill', 'ksh', 'ln', 'ls', 'mkdir', 'more', 'mv', 'ps', 'pwd', 'rm', 'sed', 'sort', 'tail', 'tar', 'uname', 'vi', 'wc', 'who'];
const usrSbin = ['cron', 'errpt', 'ifconfig', 'installp', 'lsattr', 'lscfg', 'lsdev', 'lslpp', 'lsvg', 'mount', 'netstat', 'sshd', 'srcmstr', 'syslogd', 'mkuser', 'lsuser', 'lssrc', 'startsrc', 'stopsrc'];

const profileFile = `PATH=/usr/bin:/etc:/usr/sbin:/usr/ucb:$HOME/bin:/usr/bin/X11:/sbin:.

export PATH

if [ -s "$MAIL" ]           # This is at Shell startup.  In normal
then echo "$MAILMSG"        # operation, the Shell checks
fi                          # periodically.
`;

const environment = `# /etc/environment
#
# Set the PATH
PATH=/usr/bin:/etc:/usr/sbin:/usr/ucb:/usr/bin/X11:/sbin
TZ=KST-9
LANG=en_US
LOCPATH=/usr/lib/nls/loc
NLSPATH=/usr/lib/nls/msg/%L/%N:/usr/lib/nls/msg/%L/%N.cat
`;

export function buildFs(vfs) {
  for (const d of dirs) vfs.mkdir('/' + d, '/');
  vfs.symlink('/bin', 'usr/bin');
  vfs.symlink('/lib', 'usr/lib');
  vfs.stat('/tmp', '/').mode = 0o1777;
  vfs.stat('/var/tmp', '/').mode = 0o1777;
  vfs.stat('/etc/security', '/').mode = 0o750;
  vfs.stat('/home/guest', '/').owner = 'guest';
  for (const n of usrBin) vfs.writeFile(`/usr/bin/${n}`, '/', '', { mode: 0o755 });
  for (const n of usrSbin) vfs.writeFile(`/usr/sbin/${n}`, '/', '', { mode: 0o755 });
  const files = {
    '/.profile': profileFile,
    '/.sh_history': '',
    '/smit.log': '',
    '/etc/environment': environment,
    '/etc/hosts': '127.0.0.1       loopback localhost      # loopback (lo0) name/address\n10.10.10.21     aix73\n10.10.10.1      gateway\n',
    '/etc/resolv.conf': 'nameserver 10.10.10.2\ndomain lab.local\n',
    '/etc/netsvc.conf': 'hosts=local,bind\n',
    '/etc/shells': '/usr/bin/sh\n/usr/bin/bsh\n/usr/bin/csh\n/usr/bin/ksh\n/usr/bin/tsh\n/usr/bin/ksh93\n/usr/bin/rksh\n/usr/bin/rksh93\n/usr/sbin/uucp/uucico\n/usr/sbin/sliplogin\n/usr/sbin/snappd\n',
    '/etc/ssh/sshd_config': '#Port 22\nPermitRootLogin yes\nSubsystem sftp /usr/sbin/sftp-server\n',
    '/etc/security/user': 'default:\n\tadmin = false\n\tlogin = true\n\tsu = true\n\trlogin = true\n\tumask = 022\n\tloginretries = 0\n\tmaxage = 0\n\nroot:\n\tadmin = true\n\trlogin = true\n',
    '/etc/qconfig': '',
    '/home/guest/.profile': '',
  };
  for (const [p, c] of Object.entries(files)) vfs.writeFile(p, '/', c);
  vfs.stat('/etc/security/user', '/').group = 'security';
  const fix = (n) => {
    if (n.group === 'root') n.group = 'system';
    for (const c of Object.values(n.children ?? {})) fix(c);
  };
  fix(vfs.root);
  const stamp = new Date(vfs.now().getTime() - 14 * 86400000);
  const setTime = (n) => {
    n.mtime = stamp;
    for (const c of Object.values(n.children ?? {})) setTime(c);
  };
  setTime(vfs.root);
}
