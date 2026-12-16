import { SYSTEM_USERS, SYSTEM_GROUPS, KERNEL } from './state.js';
import { isoZ, p2, parts } from './lib.js';

const osRelease = `PRETTY_NAME="Ubuntu 24.04 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
`;

const bashrc = `# ~/.bashrc: executed by bash(1) for non-login shells.

# If not running interactively, don't do anything
case $- in
    *i*) ;;
      *) return;;
esac

# don't put duplicate lines or lines starting with space in the history.
HISTCONTROL=ignoreboth

# append to the history file, don't overwrite it
shopt -s histappend

# for setting history length see HISTSIZE and HISTFILESIZE in bash(1)
HISTSIZE=1000
HISTFILESIZE=2000

# check the window size after each command and, if necessary,
# update the values of LINES and COLUMNS.
shopt -s checkwinsize

# make less more friendly for non-text input files, see lesspipe(1)
[ -x /usr/bin/lesspipe ] && eval "$(SHELL=/bin/sh lesspipe)"

if [ -x /usr/bin/dircolors ]; then
    test -r ~/.dircolors && eval "$(dircolors -b ~/.dircolors)" || eval "$(dircolors -b)"
    alias ls='ls --color=auto'
    alias grep='grep --color=auto'
    alias fgrep='fgrep --color=auto'
    alias egrep='egrep --color=auto'
fi

# some more ls aliases
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'

# Alias definitions.
if [ -f ~/.bash_aliases ]; then
    . ~/.bash_aliases
fi
`;

const profileRc = `# ~/.profile: executed by the command interpreter for login shells.

# if running bash
if [ -n "$BASH_VERSION" ]; then
    # include .bashrc if it exists
    if [ -f "$HOME/.bashrc" ]; then
        . "$HOME/.bashrc"
    fi
fi

# set PATH so it includes user's private bin if it exists
if [ -d "$HOME/bin" ] ; then
    PATH="$HOME/bin:$PATH"
fi
`;

const bashLogout = `# ~/.bash_logout: executed by bash(1) when login shell exits.

# when leaving the console clear the screen to increase privacy

if [ "$SHLVL" = 1 ]; then
    [ -x /usr/bin/clear_console ] && /usr/bin/clear_console -q
fi
`;

const sshdConfig = `Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#PermitRootLogin prohibit-password
#PubkeyAuthentication yes
#PasswordAuthentication yes
KbdInteractiveAuthentication no
UsePAM yes
X11Forwarding yes
PrintMotd no
AcceptEnv LANG LC_*
Subsystem\tsftp\t/usr/lib/openssh/sftp-server
`;

export const SKEL = { '.bash_logout': bashLogout, '.bashrc': bashrc, '.profile': profileRc };

export function accountFiles(state) {
  const info = state.os?.userinfo;
  const users = info ? Object.keys(info) : SYSTEM_USERS.map((u) => u[0]);
  const gidOf = (n) => (info ? state.users[n].gid : SYSTEM_USERS.find((u) => u[0] === n)[2]);
  const uidOf = (n) => (info ? state.users[n].uid : SYSTEM_USERS.find((u) => u[0] === n)[1]);
  const home = (n) => (info ? info[n].home : SYSTEM_USERS.find((u) => u[0] === n)[4]);
  const shell = (n) => (info ? info[n].shell : SYSTEM_USERS.find((u) => u[0] === n)[5]);
  const gecos = (n) => (info ? info[n].gecos : SYSTEM_USERS.find((u) => u[0] === n)[3]);
  const passwd = users.map((n) => `${n}:x:${uidOf(n)}:${gidOf(n)}:${gecos(n)}:${home(n)}:${shell(n)}`).join('\n') + '\n';
  const gids = info ? state.gids : SYSTEM_GROUPS;
  const names = info ? state.groups : Object.keys(SYSTEM_GROUPS);
  const supp = { ubuntu: ['adm', 'cdrom', 'sudo', 'dip', 'lxd'], syslog: ['adm'] };
  const members = (g) => users.filter((u) => (info ? state.users[u].groups.slice(1) : (supp[u] ?? [])).includes(g)).join(',');
  const group = names.map((g) => `${g}:x:${gids[g]}:${members(g)}`).join('\n') + '\n';
  const pw = state.os?.passwords ?? {};
  const locked = state.os?.locked ?? new Set();
  const shadow = users.map((n) => {
    let h = '*';
    if (n === 'ubuntu' || (n in pw && pw[n] !== undefined)) h = '$y$j9T$Fc3pZx0Qk2Vn7sT1a8Lw6.$p0R3mXw8eN1uYh4sJ2cKq9dBvA5tGz7oL6iEfHnMj31';
    else if (!SYSTEM_USERS.some((u) => u[0] === n)) h = '!';
    if (locked.has(n)) h = '!' + (h === '*' ? '' : h);
    return `${n}:${h}:20438:0:99999:7:::`;
  }).join('\n') + '\n';
  return { passwd, group, shadow };
}

export function writeAccounts(state, vfs) {
  const a = accountFiles(state);
  vfs.writeFile('/etc/passwd', '/', a.passwd, { mode: 0o644 });
  vfs.writeFile('/etc/group', '/', a.group, { mode: 0o644 });
  vfs.writeFile('/etc/shadow', '/', a.shadow, { owner: 'root', group: 'shadow', mode: 0o640 });
  vfs.stat('/etc/shadow', '/').mode = 0o640;
  vfs.stat('/etc/shadow', '/').group = 'shadow';
}

const SBIN = ['useradd', 'userdel', 'usermod', 'groupadd', 'groupdel', 'groupmod', 'adduser', 'deluser', 'addgroup', 'delgroup', 'ufw', 'netplan', 'ip', 'cron', 'chpasswd', 'visudo', 'fdisk', 'mount', 'umount', 'swapon', 'swapoff', 'blkid', 'ifconfig', 'route', 'arp', 'apparmor_status', 'aa-status', 'sysctl', 'nginx', 'ldconfig', 'service'];

export function buildFs(vfs, names, extraSbin = []) {
  const dirs = ['bin.usr-is-merged', 'boot', 'cdrom', 'dev', 'etc', 'home', 'media', 'mnt', 'opt', 'proc', 'root', 'run', 'snap', 'srv', 'sys', 'tmp', 'usr', 'usr/bin', 'usr/sbin', 'usr/lib', 'usr/lib64', 'usr/local', 'usr/local/bin', 'usr/share', 'usr/games', 'var', 'var/log', 'var/log/apt', 'var/tmp', 'var/lib', 'var/lib/dpkg', 'var/cache', 'var/spool', 'var/mail', 'var/www', 'run/systemd', 'run/systemd/resolve', 'etc/apt', 'etc/apt/sources.list.d', 'etc/netplan', 'etc/ssh', 'etc/ssh/sshd_config.d', 'etc/ufw', 'etc/default', 'etc/cron.d', 'etc/skel', 'etc/sudoers.d', 'etc/update-motd.d', 'etc/systemd', 'etc/systemd/system', 'usr/share/zoneinfo', 'usr/share/zoneinfo/Etc', 'usr/share/doc'];
  for (const d of dirs) vfs.mkdir('/' + d, '/');
  vfs.stat('/root', '/').mode = 0o700;
  vfs.stat('/tmp', '/').mode = 0o1777;
  vfs.stat('/var/tmp', '/').mode = 0o1777;
  vfs.stat('/var/mail', '/').mode = 0o2775;
  vfs.stat('/var/mail', '/').group = 'mail';
  vfs.stat('/etc/sudoers.d', '/').mode = 0o750;
  vfs.stat('/etc/ufw', '/').mode = 0o755;
  for (const [l, t] of [['bin', 'usr/bin'], ['sbin', 'usr/sbin'], ['lib', 'usr/lib'], ['lib64', 'usr/lib64']]) vfs.symlink('/' + l, t);
  vfs.symlink('/etc/localtime', '/usr/share/zoneinfo/Etc/UTC');
  vfs.symlink('/etc/resolv.conf', '../run/systemd/resolve/stub-resolv.conf');
  vfs.symlink('/etc/mtab', '../proc/self/mounts');

  const files = {
    '/etc/os-release': osRelease,
    '/etc/lsb-release': 'DISTRIB_ID=Ubuntu\nDISTRIB_RELEASE=24.04\nDISTRIB_CODENAME=noble\nDISTRIB_DESCRIPTION="Ubuntu 24.04 LTS"\n',
    '/etc/issue': 'Ubuntu 24.04 LTS \\n \\l\n\n',
    '/etc/issue.net': 'Ubuntu 24.04 LTS\n',
    '/etc/hostname': 'ubuntu\n',
    '/etc/hosts': '127.0.0.1 localhost\n127.0.1.1 ubuntu\n\n# The following lines are desirable for IPv6 capable hosts\n::1     ip6-localhost ip6-loopback\nfe00::0 ip6-localnet\nff00::0 ip6-mcastprefix\nff02::1 ip6-allnodes\nff02::2 ip6-allrouters\n',
    '/etc/timezone': 'Etc/UTC\n',
    '/etc/machine-id': '4f1c2a9e7b3d4c68a05e1d92b7f3c8a4\n',
    '/etc/shells': '# /etc/shells: valid login shells\n/bin/sh\n/bin/bash\n/usr/bin/bash\n/bin/rbash\n/usr/bin/rbash\n/usr/bin/sh\n/bin/dash\n/usr/bin/dash\n',
    '/etc/fstab': '# /etc/fstab: static file system information.\n#\n# Use \'blkid\' to print the universally unique identifier for a\n# device; this may be used with UUID= as a more robust way to name devices\n# that works even if disks are added and removed. See fstab(5).\n#\n# <file system> <mount point>   <type>  <options>       <dump>  <pass>\n# / was on /dev/ubuntu-vg/ubuntu-lv during curtin installation\n/dev/disk/by-id/dm-uuid-LVM-Zc9sQ1xVYkq2WnD7dT0hFvR4oM8aBePjJbU3tLgI6yNcXsHw5K9rEoA2uZpQdG1v / ext4 defaults 0 1\n# /boot was on /dev/sda2 during curtin installation\n/dev/disk/by-uuid/6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34 /boot ext4 defaults 0 1\n/swap.img\tnone\tswap\tsw\t0\t0\n',
    '/etc/apt/sources.list.d/ubuntu.sources': 'Types: deb\nURIs: http://archive.ubuntu.com/ubuntu/\nSuites: noble noble-updates noble-backports\nComponents: main restricted universe multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n\n## Ubuntu security updates. Aside from URIs and Suites,\n## this should mirror your choices in the previous section.\nTypes: deb\nURIs: http://security.ubuntu.com/ubuntu/\nSuites: noble-security\nComponents: main restricted universe multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n',
    '/etc/netplan/50-cloud-init.yaml': "# This is the network config written by 'subiquity'\nnetwork:\n  ethernets:\n    enp0s3:\n      dhcp4: true\n  version: 2\n",
    '/etc/ssh/sshd_config': sshdConfig,
    '/etc/sudoers': '#\n# This file MUST be edited with the \'visudo\' command as root.\n#\nDefaults\tenv_reset\nDefaults\tmail_badpass\nDefaults\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin"\nDefaults\tuse_pty\n\n# User privilege specification\nroot\tALL=(ALL:ALL) ALL\n\n# Members of the admin group may gain root privileges\n%admin ALL=(ALL) ALL\n\n# Allow members of group sudo to execute any command\n%sudo\tALL=(ALL:ALL) ALL\n\n@includedir /etc/sudoers.d\n',
    '/etc/default/ufw': 'IPV6=yes\nDEFAULT_INPUT_POLICY="DROP"\nDEFAULT_OUTPUT_POLICY="ACCEPT"\nDEFAULT_FORWARD_POLICY="DROP"\n',
    '/etc/ufw/ufw.conf': 'ENABLED=no\nLOGLEVEL=low\n',
    '/etc/crontab': '# /etc/crontab: system-wide crontab\nSHELL=/bin/sh\n\n# Example of job definition:\n# .---------------- minute (0 - 59)\n# |  .------------- hour (0 - 23)\n# |  |  .---------- day of month (1 - 31)\n# |  |  |  .------- month (1 - 12) OR jan,feb,mar,apr ...\n# |  |  |  |  .---- day of week (0 - 6) (Sunday=0 or 7) OR sun,mon,tue,wed,thu,fri,sat\n# |  |  |  |  |\n# *  *  *  *  * user-name command to be executed\n17 *\t* * *\troot    cd / && run-parts --report /etc/cron.hourly\n25 6\t* * *\troot\ttest -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.daily; }\n',
    '/etc/skel/.bashrc': bashrc,
    '/etc/skel/.profile': profileRc,
    '/etc/skel/.bash_logout': bashLogout,
    '/run/systemd/resolve/stub-resolv.conf': '# This is /run/systemd/resolve/stub-resolv.conf managed by man:systemd-resolved(8).\n# Do not edit.\n\nnameserver 127.0.0.53\noptions edns0 trust-ad\nsearch .\n',
    '/proc/version': `Linux version ${KERNEL} (buildd@lcy02-amd64-080) (x86_64-linux-gnu-gcc-13 (Ubuntu 13.2.0-23ubuntu4) 13.2.0, GNU ld (GNU Binutils for Ubuntu) 2.42) #31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024\n`,
    '/proc/loadavg': '0.00 0.01 0.00 1/112 1342\n',
    '/proc/uptime': '8261.37 8190.52\n',
    '/proc/meminfo': 'MemTotal:        2012284 kB\nMemFree:         1044532 kB\nMemAvailable:    1674864 kB\nBuffers:           58232 kB\nCached:           701844 kB\nSwapTotal:       2097148 kB\nSwapFree:        2097148 kB\n',
    '/proc/cpuinfo': 'processor\t: 0\nvendor_id\t: GenuineIntel\ncpu family\t: 6\nmodel\t\t: 142\nmodel name\t: Intel(R) Core(TM) i5-8250U CPU @ 1.60GHz\ncpu MHz\t\t: 1800.000\ncache size\t: 6144 KB\ncpu cores\t: 1\n',
    '/var/log/dpkg.log': '',
    '/var/log/apt/history.log': '',
    '/var/log/syslog': '',
    '/var/log/auth.log': '',
    '/var/log/kern.log': '',
    '/var/lib/dpkg/status': '',
  };
  for (const [path, content] of Object.entries(files)) vfs.writeFile(path, '/', content);
  for (const f of ['/var/log/syslog', '/var/log/auth.log', '/var/log/kern.log']) {
    const n = vfs.stat(f, '/');
    n.owner = 'syslog';
    n.group = 'adm';
    n.mode = 0o640;
  }
  vfs.stat('/etc/sudoers', '/').mode = 0o440;
  vfs.stat('/etc/netplan/50-cloud-init.yaml', '/').mode = 0o600;
  vfs.stat('/etc/ssh/sshd_config', '/').mode = 0o644;
  writeAccounts({ os: null, users: null }, vfs);

  const sbin = new Set([...SBIN, ...extraSbin]);
  for (const n of names) {
    const dir = sbin.has(n) ? '/usr/sbin/' : '/usr/bin/';
    vfs.writeFile(dir + n, '/', '\x7fELF', { mode: 0o755 });
  }
  vfs.writeFile('/usr/bin/sudo', '/', '\x7fELF', { mode: 0o4755 });
  vfs.writeFile('/usr/bin/passwd', '/', '\x7fELF', { mode: 0o4755 });
  vfs.stat('/usr/bin/sudo', '/').mode = 0o4755;

  // 홈 디렉터리
  const owner = { owner: 'ubuntu', group: 'ubuntu' };
  vfs.mkdir('/home/ubuntu', '/', { ...owner, mode: 0o750 });
  vfs.mkdir('/home/ubuntu/.cache', '/', { ...owner, mode: 0o700 });
  vfs.mkdir('/home/ubuntu/.ssh', '/', { ...owner, mode: 0o700 });
  vfs.writeFile('/home/ubuntu/.cache/motd.legal-displayed', '/', '', { ...owner });
  vfs.writeFile('/home/ubuntu/.ssh/authorized_keys', '/', 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK9v2q8mR1tXyB4sJ0wLzP7nEaH3dCfUgQ5kYoVxWlTe ubuntu@workstation\n', { ...owner, mode: 0o600 });
  for (const [name, content] of Object.entries(SKEL)) vfs.writeFile(`/home/ubuntu/${name}`, '/', content, { ...owner });
  vfs.writeFile('/root/.bashrc', '/', '# ~/.bashrc: executed by bash(1) for non-login shells.\n\nexport PS1=\'\\h:\\w\\$ \'\numask 022\n', { mode: 0o644 });
  vfs.writeFile('/root/.profile', '/', '# ~/.profile: executed by Bourne-compatible login shells.\n\nif [ "$BASH" ]; then\n  if [ -f ~/.bashrc ]; then\n    . ~/.bashrc\n  fi\nfi\n\nmesg n 2> /dev/null || true\n', { mode: 0o644 });

  const setTime = (n, t) => {
    n.mtime = t;
    for (const c of Object.values(n.children ?? {})) setTime(c, t);
  };
  setTime(vfs.root, new Date('2026-12-15T22:12:00Z'));
}

// 부팅 직후 로그 파일 내용을 저널에서 만든다.
export function writeBootLogs(state, vfs) {
  const tz = state.tz;
  const sys = [];
  const auth = [];
  for (const e of state.os.journal) {
    const line = `${isoZ(new Date(e.t), tz)} ${state.hostname} ${e.ident}${e.pid ? `[${e.pid}]` : ''}: ${e.msg}\n`;
    if (e.ident === 'kernel') vfs.writeFile('/var/log/kern.log', '/', line, { append: true });
    if (e.ident === 'sshd' || e.ident === 'systemd-logind') auth.push(line);
    sys.push(line);
  }
  vfs.writeFile('/var/log/syslog', '/', sys.join(''));
  vfs.writeFile('/var/log/auth.log', '/', auth.join(''));
  const d = state.os.boot;
  const x = parts(d, tz);
  vfs.writeFile('/var/log/dpkg.log', '/', `${x.year}-${p2(x.mo)}-${p2(x.day)} ${x.hh}:${x.mm}:${x.ss} startup archives unpack\n`);
}
