// 출력 근거 등급. 실제 Solaris 11.4 장비와 대조 전이라 표준 동작만 real, 나머지는 guess(docs/verify/sol114.md).
const REAL = new Set(['true', 'false', 'pwd', 'cd', 'echo', 'clear']);

export const verifyNames = [
  'ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'touch', 'chmod', 'chown', 'chgrp', 'ln', 'find', 'head', 'tail', 'wc', 'grep', 'egrep', 'fgrep', 'more', 'less', 'sort', 'uniq', 'cut', 'tr', 'tee', 'basename', 'dirname', 'du', 'file', 'getfacl', 'setfacl', 'df',
  'uname', 'id', 'date', 'uptime', 'who', 'last', 'hostid', 'groups', 'zonename', 'whoami', 'hostname', 'isainfo', 'psrinfo', 'prtconf', 'prtdiag', 'showrev', 'modinfo', 'swap', 'format', 'prtvtoc', 'cfgadm', 'devfsadm', 'coreadm', 'dumpadm', 'virtinfo', 'sysdef', 'dmesg',
  'reboot', 'halt', 'poweroff', 'init', 'shutdown', 'env', 'export', 'unset', 'which', 'type', 'true', 'false', 'sleep', 'logger', 'crontab', 'logadm', 'ppriv', 'time',
  'ps', 'pgrep', 'pkill', 'kill', 'ptree', 'pargs', 'prstat', 'vmstat', 'iostat', 'mpstat', 'svcs', 'svcadm', 'svccfg', 'svcprop', 'inetadm',
  'pkg', 'zfs', 'zpool', 'beadm', 'bootadm', 'mount', 'umount', 'ifconfig', 'ipadm', 'dladm', 'netstat', 'route', 'routeadm', 'ping', 'traceroute', 'arp',
  'zoneadm', 'zonecfg', 'zlogin', 'useradd', 'usermod', 'userdel', 'groupadd', 'groupdel', 'roleadd', 'roles', 'profiles', 'auths', 'logins', 'getent', 'passwd', 'pfexec', 'sudo', 'su', 'exit',
  'fmadm', 'fmdump', 'fmstat', 'man', 'bash', 'isalist', 'locale', 'eeprom', 'auditconfig', 'ulimit', 'umask', 'tty', 'domainname', 'fstyp', 'kstat', 'pwd', 'cd', 'echo', 'clear', 'history', 'share', 'unshare', 'shareall', 'unshareall', 'showmount', 'netadm',
];

export const verifyLevels = Object.fromEntries(verifyNames.map((n) => [n, REAL.has(n) ? 'real' : 'guess']));

export const addGuess = (names) => names.forEach((n) => { verifyLevels[n] ??= 'guess'; });
