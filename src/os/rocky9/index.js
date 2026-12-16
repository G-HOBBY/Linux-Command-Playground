import { categories } from './catalog.js';
import { extCategories, extSpecs } from './ext/index.js';
import { realCommands } from './ext/real.js';
import { initState } from './state.js';
import { binPath } from './paths.js';
import { uuidFrom } from './lib.js';
import { coreCommands } from '../../commands/index.js';
import { installVi } from '../../vi/command.js';
import * as pkg from './commands/pkg.js';
import * as systemd from './commands/systemd.js';
import * as users from './commands/users.js';
import * as proc from './commands/proc.js';
import * as net from './commands/net.js';
import * as disk from './commands/disk.js';
import * as text from './commands/textcmds.js';
import * as awkmod from './commands/awk.js';
import * as files from './commands/files.js';
import * as sh from './commands/shellcmds.js';

// 출력값은 실제 Rocky 서버 출력으로 대조하기 전까지 가안이다(unverified). docs/verify/rocky9.md 참고.
const VER = '9.9';
const NAME = 'Blue Onyx';
const INSTALLED = new Date('2026-05-12T09:23:00+09:00');

const osRelease = `NAME="Rocky Linux"
VERSION="${VER} (${NAME})"
ID="rocky"
ID_LIKE="rhel centos fedora"
VERSION_ID="${VER}"
PLATFORM_ID="platform:el9"
PRETTY_NAME="Rocky Linux ${VER} (${NAME})"
ANSI_COLOR="0;32"
LOGO="fedora-logo-icon"
CPE_NAME="cpe:/o:rocky:rocky:9::baseos"
HOME_URL="https://rockylinux.org/"
VENDOR_NAME="RESF"
VENDOR_URL="https://resf.org/"
BUG_REPORT_URL="https://bugs.rockylinux.org/"
SUPPORT_END="2032-05-31"
ROCKY_SUPPORT_PRODUCT="Rocky-Linux-9"
ROCKY_SUPPORT_PRODUCT_VERSION="${VER}"
REDHAT_SUPPORT_PRODUCT="Rocky Linux"
REDHAT_SUPPORT_PRODUCT_VERSION="${VER}"
`;

const passwd = `root:x:0:0:root:/root:/bin/bash
bin:x:1:1:bin:/bin:/sbin/nologin
daemon:x:2:2:daemon:/sbin:/sbin/nologin
adm:x:3:4:adm:/var/adm:/sbin/nologin
lp:x:4:7:lp:/var/spool/lpd:/sbin/nologin
sync:x:5:0:sync:/sbin:/bin/sync
shutdown:x:6:0:shutdown:/sbin:/sbin/shutdown
halt:x:7:0:halt:/sbin:/sbin/halt
mail:x:8:12:mail:/var/spool/mail:/sbin/nologin
operator:x:11:0:operator:/root:/sbin/nologin
games:x:12:100:games:/usr/games:/sbin/nologin
ftp:x:14:50:FTP User:/var/ftp:/sbin/nologin
nobody:x:65534:65534:Kernel Overflow User:/:/sbin/nologin
dbus:x:81:81:System message bus:/:/sbin/nologin
sshd:x:74:74:Privilege-separated SSH:/usr/share/empty.sshd:/usr/sbin/nologin
`;

const group = `root:x:0:
bin:x:1:
daemon:x:2:
sys:x:3:
adm:x:4:
tty:x:5:
disk:x:6:
lp:x:7:
mem:x:8:
kmem:x:9:
wheel:x:10:
cdrom:x:11:
mail:x:12:
man:x:15:
dialout:x:18:
floppy:x:19:
games:x:20:
utmp:x:22:
tape:x:33:
utempter:x:35:
kvm:x:36:
video:x:39:
ftp:x:50:
lock:x:54:
audio:x:63:
sshd:x:74:
dbus:x:81:
users:x:100:
systemd-journal:x:190:
input:x:999:
render:x:998:
nobody:x:65534:
`;

const bashrc = `# .bashrc

# User specific aliases and functions

alias rm='rm -i'
alias cp='cp -i'
alias mv='mv -i'

# Source global definitions
if [ -f /etc/bashrc ]; then
\t. /etc/bashrc
fi
`;

const bashProfile = `# .bash_profile

# Get the aliases and functions
if [ -f ~/.bashrc ]; then
\t. ~/.bashrc
fi

# User specific environment and startup programs
`;

const skelBashrc = `# .bashrc

# Source global definitions
if [ -f /etc/bashrc ]; then
\t. /etc/bashrc
fi

# User specific environment
if ! [[ "$PATH" =~ "$HOME/.local/bin:$HOME/bin:" ]]
then
    PATH="$HOME/.local/bin:$HOME/bin:$PATH"
fi
export PATH

# User specific aliases and functions
`;

const selinuxConfig = `# This file controls the state of SELinux on the system.
# SELINUX= can take one of these three values:
#     enforcing - SELinux security policy is enforced.
#     permissive - SELinux prints warnings instead of enforcing.
#     disabled - No SELinux policy is loaded.
# See also:
# https://docs.fedoraproject.org/en-US/quick-docs/getting-started-with-selinux/#getting-started-with-selinux-selinux-states-and-modes
#
# NOTE: In earlier Fedora kernel builds, SELINUX=disabled would also
# fully disable SELinux during boot. If you need a system with SELinux
# fully disabled instead of one with SELinux enabled but not enforcing,
# the "selinux=0" kernel parameter can be used.
SELINUX=enforcing
# SELINUXTYPE= can take one of these three values:
#     targeted - Targeted processes are protected,
#     minimum - Modification of targeted policy. Only selected processes are protected.
#     mls - Multi Level Security protection.
SELINUXTYPE=targeted
`;

const sshdConfig = `#	$OpenBSD: sshd_config,v 1.104 2021/07/02 05:11:21 dtucker Exp $

# Include the crypto policy and the drop-in configs
Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#AddressFamily any
#ListenAddress 0.0.0.0
#ListenAddress ::

#PermitRootLogin prohibit-password
#PubkeyAuthentication yes
AuthorizedKeysFile	.ssh/authorized_keys
#PasswordAuthentication yes
#PermitEmptyPasswords no
KbdInteractiveAuthentication no
UsePAM yes
X11Forwarding yes
PrintMotd no
AcceptEnv LANG LC_CTYPE LC_NUMERIC LC_TIME LC_COLLATE LC_MONETARY LC_MESSAGES
AcceptEnv LC_PAPER LC_NAME LC_ADDRESS LC_TELEPHONE LC_MEASUREMENT
AcceptEnv LC_IDENTIFICATION LC_ALL LANGUAGE
AcceptEnv XMODIFIERS
Subsystem	sftp	/usr/libexec/openssh/sftp-server
`;

const rockyRepo = (id, label, path, enabled = 1) => `[${id}]
name=Rocky Linux $releasever - ${label}
mirrorlist=https://mirrors.rockylinux.org/mirrorlist?arch=$basearch&repo=${path}-$releasever$rltype
#baseurl=http://dl.rockylinux.org/$contentdir/$releasever/${path}/$basearch/os/
gpgcheck=1
enabled=${enabled}
countme=1
metadata_expire=6h
gpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9
`;

const textFiles = {
  '/etc/os-release': osRelease,
  '/etc/rocky-release': `Rocky Linux release ${VER} (${NAME})\n`,
  '/etc/redhat-release': `Rocky Linux release ${VER} (${NAME})\n`,
  '/etc/hostname': 'rocky9\n',
  '/etc/hosts': '127.0.0.1   localhost localhost.localdomain localhost4 localhost4.localdomain4\n::1         localhost localhost.localdomain localhost6 localhost6.localdomain6\n',
  '/etc/passwd': passwd,
  '/etc/group': group,
  '/etc/shells': '/bin/sh\n/bin/bash\n/usr/bin/sh\n/usr/bin/bash\n',
  '/etc/issue': '\\S\nKernel \\r on an \\m\n\n',
  '/etc/issue.net': '\\S\nKernel \\r on an \\m\n',
  '/etc/motd': '',
  '/etc/resolv.conf': '# Generated by NetworkManager\nnameserver 192.168.10.1\n',
  '/etc/fstab': `#
# /etc/fstab
# Created by anaconda on Tue May 12 09:20:11 2026
#
# Accessible filesystems, by reference, are maintained under '/dev/disk/'.
# See man pages fstab(5), findfs(8), mount(8) and/or blkid(8) for more info.
#
# After editing this file, run 'systemctl daemon-reload' to update systemd
# units generated from this file.
#
/dev/mapper/rl-root     /                       xfs     defaults        0 0
UUID=5b7c1f0e-3a4d-4e8b-9c21-7d2f6a0b8e13 /boot                   xfs     defaults        0 0
/dev/mapper/rl-swap     none                    swap    defaults        0 0
`,
  '/etc/crontab': 'SHELL=/bin/bash\nPATH=/sbin:/bin:/usr/sbin:/usr/bin\nMAILTO=root\n\n# For details see man 4 crontabs\n\n# Example of job definition:\n# .---------------- minute (0 - 59)\n# |  .------------- hour (0 - 23)\n# |  |  .---------- day of month (1 - 31)\n# |  |  |  .------- month (1 - 12) OR jan,feb,mar,apr ...\n# |  |  |  |  .---- day of week (0 - 6) (Sunday=0 or 7) OR sun,mon,tue,wed,thu,fri,sat\n# |  |  |  |  |\n# *  *  *  *  * user-name  command to be executed\n\n',
  '/etc/sudoers': `## Sudoers allows particular users to run various commands as
## the root user, without needing the root password.
Defaults   !visiblepw
Defaults    always_set_home
Defaults    match_group_by_gid
Defaults    always_query_group_plugin
Defaults    env_reset
Defaults    secure_path = /sbin:/bin:/usr/sbin:/usr/bin

## Allow root to run any commands anywhere
root\tALL=(ALL) \tALL

## Allows members of the 'sys' group to run networking, software,
## service management apps and more.
# %sys ALL = NETWORKING, SOFTWARE, SERVICES, STORAGE, DELEGATING, PROCESSES, LOCATE, DRIVERS

## Allows people in group wheel to run all commands
%wheel\tALL=(ALL)\tALL

## Same thing without a password
# %wheel\tALL=(ALL)\tNOPASSWD: ALL

## Read drop-in files from /etc/sudoers.d
#includedir /etc/sudoers.d
`,
  '/etc/selinux/config': selinuxConfig,
  '/etc/ssh/sshd_config': sshdConfig,
  '/etc/yum.repos.d/rocky.repo': `${rockyRepo('baseos', 'BaseOS', 'BaseOS')}
${rockyRepo('appstream', 'AppStream', 'AppStream')}
${rockyRepo('crb', 'CRB', 'CRB', 0)}
`.replace(/\n\n$/, '\n'),
  '/etc/yum.repos.d/rocky-extras.repo': `${rockyRepo('extras', 'Extras', 'extras')}
${rockyRepo('plus', 'Plus', 'plus', 0)}
`,
  '/etc/chrony.conf': '# Use public servers from the pool.ntp.org project.\npool 2.rocky.pool.ntp.org iburst\n\ndriftfile /var/lib/chrony/drift\nmakestep 1.0 3\nrtcsync\nkeyfile /etc/chrony.keys\nleapsectz right/UTC\nlogdir /var/log/chrony\n',
  '/etc/sysctl.conf': '# sysctl settings are defined through files in\n# /usr/lib/sysctl.d/, /run/sysctl.d/, and /etc/sysctl.d/.\n#\n# Vendors settings live in /usr/lib/sysctl.d/.\n# To override a whole file, create a new file with the same in\n# /etc/sysctl.d/ and put new settings there. To override\n# only specific settings, add a file with a lexically later\n# name in /etc/sysctl.d/ and put new settings there.\n#\n# For more information, see sysctl.conf(5) and sysctl.d(5).\n',
  '/etc/login.defs': 'MAIL_DIR\t/var/spool/mail\nPASS_MAX_DAYS\t99999\nPASS_MIN_DAYS\t0\nPASS_WARN_AGE\t7\nUID_MIN\t\t\t 1000\nUID_MAX\t\t\t60000\nGID_MIN\t\t\t 1000\nGID_MAX\t\t\t60000\nCREATE_HOME\tyes\nUMASK\t\t022\nUSERGROUPS_ENAB yes\nENCRYPT_METHOD SHA512\n',
  '/etc/profile': '# /etc/profile\n\n# System wide environment and startup programs, for login setup\n# Functions and aliases go in /etc/bashrc\n\npathmunge () {\n    case ":${PATH}:" in\n        *:"$1":*)\n            ;;\n        *)\n            if [ "$2" = "after" ] ; then\n                PATH=$PATH:$1\n            else\n                PATH=$1:$PATH\n            fi\n    esac\n}\n',
  '/etc/bashrc': '# /etc/bashrc\n\n# System wide functions and aliases\n# Environment stuff goes in /etc/profile\n',
  '/etc/skel/.bash_logout': '# ~/.bash_logout\n',
  '/etc/skel/.bash_profile': bashProfile,
  '/etc/skel/.bashrc': skelBashrc,
  '/etc/security/limits.conf': '# /etc/security/limits.conf\n#\n#This file sets the resource limits for the users logged in via PAM.\n',
  '/etc/logrotate.conf': '# see "man logrotate" for details\n\n# global options do not affect preceding include directives\n\n# rotate log files weekly\nweekly\n\n# keep 4 weeks worth of backlogs\nrotate 4\n\n# create new (empty) log files after rotating old ones\ncreate\n\n# use date as a suffix of the rotated file\ndateext\n\n# include all in logrotate.d\ninclude /etc/logrotate.d\n',
  '/root/.bash_logout': '# ~/.bash_logout\n',
  '/root/.bash_profile': bashProfile,
  '/root/.bashrc': bashrc,
  '/usr/share/zoneinfo/Asia/Seoul': 'TZif2\n',
  '/var/spool/mail/root': '',
};

// 설치되지 않은 패키지의 명령은 command not found로 응답한다.
const BUILTIN_NAMES = new Set(['cd', 'alias', 'unalias', 'umask', 'type', 'exit', 'logout', 'history', 'true', 'false', 'echo', 'pwd', 'printf', 'kill', 'clear']);
const GATED = { netstat: 'net-tools', ifconfig: 'net-tools', tree: 'tree', killall: 'psmisc' };
function gate(name, pkgName, fn) {
  return async (ctx, args) => {
    if (!ctx.state.os.packages[pkgName]) {
      ctx.err(`bash: ${name}: command not found\n`);
      return 127;
    }
    return fn(ctx, args);
  };
}

const raw = {
  dnf: (c, a) => pkg.dnf(c, a, 'dnf'),
  yum: pkg.yum,
  rpm: pkg.rpm,
  systemctl: systemd.systemctl,
  journalctl: systemd.journalctl,
  hostnamectl: systemd.hostnamectl,
  timedatectl: systemd.timedatectl,
  chronyc: systemd.chronyc,
  useradd: users.useradd,
  usermod: users.usermod,
  userdel: users.userdel,
  passwd: users.passwd,
  groupadd: users.groupadd,
  groupmod: users.groupmod,
  groupdel: users.groupdel,
  groups: users.groups,
  gpasswd: users.gpasswd,
  chage: users.chage,
  getent: users.getent,
  su: users.su,
  exit: users.exit,
  logout: users.exit,
  sudo: users.sudo,
  who: users.who,
  w: users.w,
  last: users.last,
  lastlog: users.lastlog,
  ps: proc.ps,
  kill: proc.kill,
  pgrep: proc.pgrep,
  pkill: proc.pkill,
  killall: proc.killall,
  free: proc.free,
  uptime: proc.uptime,
  vmstat: proc.vmstat,
  lscpu: proc.lscpu,
  lsmod: proc.lsmod,
  dmesg: proc.dmesg,
  nproc: proc.nproc,
  arch: proc.arch,
  sysctl: proc.sysctl,
  top: proc.top,
  ip: net.ip,
  ss: net.ss,
  netstat: net.netstat,
  ifconfig: net.ifconfig,
  ping: net.ping,
  nmcli: net.nmcli,
  'firewall-cmd': net.firewallCmd,
  df: disk.df,
  du: disk.du,
  lsblk: disk.lsblk,
  mount: disk.mount,
  umount: disk.umount,
  findmnt: disk.findmnt,
  blkid: disk.blkid,
  lvs: disk.lvs,
  vgs: disk.vgs,
  pvs: disk.pvs,
  md5sum: text.md5sum,
  sha256sum: text.sha256sum,
  base64: text.base64,
  sort: text.sort,
  uniq: text.uniq,
  cut: text.cut,
  tr: text.tr,
  tee: text.tee,
  xargs: text.xargs,
  tac: text.tac,
  rev: text.rev,
  nl: text.nl,
  seq: text.seq,
  printf: text.printf,
  basename: text.basename,
  dirname: text.dirname,
  egrep: text.egrep,
  fgrep: text.fgrep,
  less: text.pager('less'),
  more: text.pager('more'),
  sed: text.sed,
  diff: text.diff,
  cmp: text.cmp,
  awk: awkmod.awk,
  ls: files.ls,
  ln: files.ln,
  stat: files.stat,
  file: files.file,
  rmdir: files.rmdir,
  readlink: files.readlink,
  realpath: files.realpath,
  mktemp: files.mktemp,
  chgrp: files.chgrp,
  tree: files.tree,
  tar: files.tar,
  gzip: files.gzip,
  gunzip: files.gunzip,
  zcat: files.zcat,
  cal: files.cal,
  sleep: files.sleep,
  true: files.trueCmd,
  false: files.falseCmd,
  sync: files.sync,
  env: sh.env,
  printenv: sh.printenv,
  alias: sh.alias,
  unalias: sh.unalias,
  which: sh.which,
  type: sh.type,
  whereis: sh.whereis,
  man: sh.man,
  umask: sh.umask,
  date: sh.date,
  getenforce: sh.getenforce,
  setenforce: sh.setenforce,
  sestatus: sh.sestatus,
  getsebool: sh.getsebool,
  setsebool: sh.setsebool,
  restorecon: sh.restorecon,
  crontab: sh.crontab,
};

const commands = {};
for (const [name, fn] of Object.entries(raw)) commands[name] = GATED[name] ? gate(name, GATED[name], fn) : fn;
Object.assign(commands, realCommands);

// 출력 근거. real은 coreutils처럼 입력만 같으면 출력이 정해진 동작, 나머지는 기억에 의존한 가안(guess)이다.
// main.js는 specs의 v만 읽으므로 이 표는 테스트와 docs/verify/rocky9.md에서 쓴다(요청: docs/requests/rocky9.md).
const REAL = new Set(['ls', 'cat', 'echo', 'head', 'tail', 'wc', 'grep', 'pwd', 'cd', 'mkdir', 'touch', 'rm', 'cp', 'mv', 'chmod', 'chown', 'find', 'clear', 'sort', 'uniq', 'cut', 'tr', 'tee', 'xargs', 'tac', 'rev', 'nl', 'seq', 'printf', 'basename', 'dirname', 'egrep', 'fgrep', 'md5sum', 'sha256sum', 'base64', 'true', 'false', 'sleep', 'sync', 'cmp', 'ln', 'rmdir', 'readlink', 'realpath', 'chgrp', 'sed', 'awk', 'diff', ...Object.keys(realCommands)]);
const specV = Object.fromEntries(extSpecs.map((s) => [s.name, s.v]));
export const verifyLevels = Object.fromEntries([...new Set([...Object.keys(commands), ...Object.keys(coreCommands), ...extSpecs.map((s) => s.name)])].map((n) => [n, REAL.has(n) ? 'real' : specV[n] ?? 'guess']));

installVi('rocky9', { commands, catalog: [...categories, ...extCategories], verifyLevels });

export const profile = {
  id: 'rocky9',
  short: 'Rocky 9',
  accent: '#10b981',
  shName: 'bash',
  inherit: 'all',
  catalog: [...categories, ...extCategories],
  specs: extSpecs,
  commands,
  env: { SHELL: '/bin/bash', LANG: 'en_US.UTF-8', PATH: '/root/.local/bin:/root/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin' },
  label: `Rocky Linux ${VER}`,
  unverified: true,
  hostname: 'rocky9',
  tz: 'Asia/Seoul',
  tzAbbr: 'KST',
  lsSelinuxDot: true,
  selinuxContext: 'unconfined_u:unconfined_r:unconfined_t:s0-s0:c0.c1023',
  uname: {
    sysname: 'Linux',
    release: '5.14.0-611.el9.x86_64',
    version: '#1 SMP PREEMPT_DYNAMIC Tue Nov 11 08:00:00 UTC 2026',
    machine: 'x86_64',
  },
  aliases: { ll: 'ls -l --color=auto', 'l.': 'ls -d .* --color=auto', ls: 'ls --color=auto', grep: 'grep --color=auto' },
  rootAliases: { rm: 'rm -i', cp: 'cp -i', mv: 'mv -i' },
  users: {
    root: { uid: 0, gid: 0, groups: ['root'] },
  },
  groups: { root: 0, bin: 1, daemon: 2, sys: 3, adm: 4, wheel: 10, users: 100, nobody: 65534 },

  build(vfs) {
    const dirs = ['boot', 'dev', 'etc', 'home', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'srv', 'sys', 'tmp', 'usr', 'usr/bin', 'usr/sbin', 'usr/lib', 'usr/lib64', 'usr/local', 'usr/local/bin', 'usr/share', 'var', 'var/log', 'var/tmp', 'var/lib', 'var/cache', 'var/spool', 'var/spool/mail', 'var/spool/cron', 'etc/yum.repos.d', 'etc/sysconfig', 'etc/systemd', 'etc/cron.d', 'etc/pki', 'etc/ssh/sshd_config.d', 'etc/sudoers.d', 'etc/profile.d', 'etc/logrotate.d', 'var/log/audit', 'var/www'];
    for (const d of dirs) vfs.mkdirp('/' + d, '/');
    vfs.stat('/root', '/').mode = 0o550;
    vfs.stat('/tmp', '/').mode = 0o1777;
    vfs.stat('/var/tmp', '/').mode = 0o1777;
    vfs.stat('/var/spool/mail', '/').mode = 0o775;
    vfs.stat('/var/spool/cron', '/').mode = 0o700;
    for (const [l, t] of [['bin', 'usr/bin'], ['sbin', 'usr/sbin'], ['lib', 'usr/lib'], ['lib64', 'usr/lib64']]) vfs.symlink('/' + l, t);
    vfs.symlink('/etc/system-release', 'rocky-release');
    vfs.symlink('/etc/sysconfig/selinux', '../selinux/config');
    vfs.symlink('/etc/localtime', '../usr/share/zoneinfo/Asia/Seoul');
    for (const [path, content] of Object.entries(textFiles)) {
      const i = path.lastIndexOf('/');
      vfs.mkdirp(path.slice(0, i) || '/', '/');
      vfs.writeFile(path, '/', content);
    }
    vfs.writeFile('/etc/machine-id', '/', `${uuidFrom('machine').replace(/-/g, '')}\n`);
    vfs.stat('/root/.bash_profile', '/').mode = 0o644;
    vfs.stat('/etc/sudoers', '/').mode = 0o440;
    vfs.stat('/var/spool/mail/root', '/').mode = 0o660;
    vfs.stat('/var/spool/mail/root', '/').group = 'mail';
    for (const name of new Set([...Object.keys(commands), ...Object.keys(coreCommands), ...extSpecs.map((s) => s.name)])) {
      if (GATED[name] || BUILTIN_NAMES.has(name)) continue;
      vfs.writeFile(binPath(name), '/', '\x7fELF\x02\x01\x01', { mode: 0o755 });
      vfs.stat(binPath(name), '/').mode = 0o755;
    }
    const setTime = (n) => {
      n.mtime = INSTALLED;
      for (const c of Object.values(n.children ?? {})) setTime(c);
    };
    setTime(vfs.root);
  },

  initState,
  verifyLevels,
};
