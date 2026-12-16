// 명령 위치. which, type, sudo 로그에 쓴다.
export const SBIN = new Set([
  'useradd', 'usermod', 'userdel', 'groupadd', 'groupmod', 'groupdel', 'ip', 'ss', 'setenforce', 'getenforce', 'sestatus', 'getsebool', 'setsebool', 'restorecon', 'lsmod', 'sysctl', 'fdisk', 'blkid',
  'lvs', 'vgs', 'pvs', 'ifconfig', 'route', 'chronyd', 'crond', 'sshd', 'lsof', 'tcpdump', 'iotop', 'reboot', 'shutdown', 'poweroff', 'halt', 'mkfs.xfs', 'xfs_repair', 'lastlog', 'fuser',
]);

export const BUILTINS = new Set(['cd', 'echo', 'pwd', 'alias', 'unalias', 'export', 'unset', 'history', 'type', 'umask', 'exit', 'logout', 'printf', 'true', 'false', 'kill', 'ulimit', 'source', 'set', 'read', 'test', 'help']);

export function binPath(name) {
  return `${SBIN.has(name) ? '/usr/sbin' : '/usr/bin'}/${name}`;
}
