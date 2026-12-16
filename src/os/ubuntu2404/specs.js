// 선언형 명령. v가 guess인 항목은 docs/verify/ubuntu2404.md에 모아 둔다.
import { parts, logEvent, isRoot } from './lib.js';

const LSB = {
  i: ['Distributor ID', 'Ubuntu'],
  d: ['Description', 'Ubuntu 24.04 LTS'],
  r: ['Release', '24.04'],
  c: ['Codename', 'noble'],
};

const lsbOut = (args) => {
  const keys = [];
  let short = false;
  for (const a of args) {
    if (a === '-s' || a === '--short') short = true;
    else if (a === '-a' || a === '--all') keys.push('i', 'd', 'r', 'c');
    else if (/^-[sidrca]+$/.test(a)) {
      for (const ch of a.slice(1)) {
        if (ch === 's') short = true;
        else if (ch === 'a') keys.push('i', 'd', 'r', 'c');
        else keys.push(ch);
      }
    }
    else if (a.startsWith('--')) {
      const m = { id: 'i', description: 'd', release: 'r', codename: 'c' }[a.slice(2)];
      if (m) keys.push(m);
    }
  }
  const uniq = [...new Set(keys)];
  if (!uniq.length) return null;
  return uniq.map((k) => (short ? LSB[k][1] : `${LSB[k][0]}:\t${LSB[k][1]}`)).join('\n') + '\n';
};

function calendar(ctx, args) {
  const d = ctx.vfs.now();
  const p = parts(d, ctx.state.tz);
  const nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
  let y = p.year;
  let m = p.mo;
  if (nums.length === 1) y = nums[0];
  else if (nums.length === 2) [m, y] = nums;
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const title = `${names[m - 1]} ${y}`;
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let out = `${' '.repeat(Math.floor((20 - title.length) / 2))}${title}\nSu Mo Tu We Th Fr Sa\n`;
  let line = '   '.repeat(first);
  for (let day = 1; day <= days; day++) {
    line += String(day).padStart(2) + ((first + day) % 7 === 0 ? '' : ' ');
    if ((first + day) % 7 === 0) {
      out += `${line.trimEnd()}\n`;
      line = '';
    }
  }
  if (line) out += `${line.trimEnd()}\n`;
  return out;
}

const installed = (ctx, pkg) => ctx.state.os.packages[pkg]?.status === 'ii';

const DOCKER_CNF = (ctx) => `Command 'docker' not found, but can be installed with:\n${isRoot(ctx) ? '' : 'sudo '}apt install docker.io\n`;

export const specs = [
  {
    name: 'lsb_release',
    v: 'guess',
    cases: [
      { when: (a) => lsbOut(a) !== null && a.some((x) => x === '-a' || x === '--all' || /^-[sidrc]*a[sidrc]*$/.test(x)), out: (c, a) => lsbOut(a), err: 'No LSB modules are available.\n' },
      { when: (a) => lsbOut(a) !== null, out: (c, a) => lsbOut(a), v: 'real' },
      { when: { has: '-h' }, out: 'Usage: lsb_release [options]\n\nOptions:\n  -h, --help         show this help message and exit\n  -v, --version      show LSB modules this system supports\n  -i, --id           show distributor ID\n  -d, --description  show description of this distribution\n  -r, --release      show release number of this distribution\n  -c, --codename     show code name of this distribution\n  -a, --all          show all of the above information\n  -s, --short        show requested information in a short format\n' },
      { when: { has: '-v' }, out: 'No LSB modules are available.\n' },
      { when: (a) => a.length === 0, out: 'No LSB modules are available.\n' },
    ],
  },
  {
    name: 'locale',
    v: 'guess',
    cases: [
      { when: { has: '-a' }, out: 'C\nC.utf8\nen_US.utf8\nPOSIX\n' },
      { when: (a) => a.length === 0, out: (c) => { const l = c.state.env.LANG ?? 'en_US.UTF-8'; return `LANG=${l}\nLANGUAGE=\nLC_CTYPE="${l}"\nLC_NUMERIC="${l}"\nLC_TIME="${l}"\nLC_COLLATE="${l}"\nLC_MONETARY="${l}"\nLC_MESSAGES="${l}"\nLC_PAPER="${l}"\nLC_NAME="${l}"\nLC_ADDRESS="${l}"\nLC_TELEPHONE="${l}"\nLC_MEASUREMENT="${l}"\nLC_IDENTIFICATION="${l}"\nLC_ALL=\n`; } },
    ],
  },
  { name: 'arch', v: 'real', cases: [{ out: 'x86_64\n' }] },
  { name: 'tty', v: 'real', cases: [{ out: '/dev/pts/0\n' }] },
  {
    name: 'getconf',
    v: 'real',
    cases: [
      { when: 'LONG_BIT', out: '64\n' },
      { when: 'PAGE_SIZE', out: '4096\n' },
      { when: 'PAGESIZE', out: '4096\n' },
      { when: 'NPROCESSORS_ONLN', out: '1\n' },
      { when: 'ARG_MAX', out: '2097152\n' },
    ],
    fallback: 'getconf: Unrecognized variable\n',
    fallbackStatus: 1,
  },
  {
    name: 'cal',
    v: 'real',
    cases: [{ out: (c, a) => calendar(c, a) }],
  },
  {
    name: 'logger',
    v: 'real',
    cases: [
      {
        when: (a) => a.length > 0,
        effect: (state, args, ctx) => {
          const tagIdx = args.indexOf('-t');
          const tag = tagIdx >= 0 ? args[tagIdx + 1] : state.user;
          const msg = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-t').join(' ');
          logEvent(ctx, { ident: tag, pid: null, msg });
        },
        out: '',
      },
    ],
    fallback: 'logger: no message\n',
    fallbackStatus: 1,
  },
  {
    name: 'aa-status',
    v: 'guess',
    cases: [
      { when: (a, c) => !isRoot(c), err: 'apparmor_status: You need to be root to run this script\n', status: 1 },
      {
        out: 'apparmor module is loaded.\n119 profiles are loaded.\n17 profiles are in enforce mode.\n   /snap/snapd/21759/usr/lib/snapd/snap-confine\n   /usr/bin/man\n   /usr/lib/NetworkManager/nm-dhcp-client.action\n   /usr/sbin/tcpdump\n   lsb_release\n   man_filter\n   man_groff\n   nvidia_modprobe\n   snap-update-ns.lxd\n   snap.lxd.activate\n   snap.lxd.benchmark\n   snap.lxd.buginfo\n   snap.lxd.check-kernel\n   snap.lxd.daemon\n   snap.lxd.hook.install\n   snap.lxd.lxc\n   snap.lxd.lxd\n102 profiles are in complain mode.\n   1password\n   Discord\n   MongoDB Compass\n0 profiles are in prompt mode.\n0 profiles are in kill mode.\n0 profiles are in unconfined mode.\n3 processes have profiles defined.\n3 processes are in enforce mode.\n   /usr/sbin/cron (1087) \n   /usr/sbin/rsyslogd (1021) rsyslogd\n   /usr/lib/snapd/snapd (781) \n0 processes are in complain mode.\n0 processes are unconfined but have a profile defined.\n0 processes are in mixed mode.\n0 processes are in kill mode.\n',
      },
    ],
  },
  {
    name: 'cloud-init',
    v: 'guess',
    cases: [
      { when: 'status', out: 'status: done\n' },
      { when: 'status --long', out: 'status: done\nextended_status: done\nboot_status_code: enabled-by-generator\nlast_update: Wed, 16 Dec 2026 00:12:46 +0000\ndetail: DataSourceNoCloud [seed=/var/lib/cloud/seed/nocloud][dsmode=net]\nerrors: []\nrecoverable_errors: {}\n' },
      { when: { has: '--version' }, err: 'cloud-init 24.1.3-0ubuntu3.3\n' },
    ],
  },
  {
    name: 'fdisk',
    v: 'guess',
    cases: [
      { when: (a, c) => !isRoot(c), err: (c, a) => `fdisk: cannot open ${a.find((x) => x.startsWith('/dev/')) ?? '/dev/sda'}: Permission denied\n`, status: 1 },
      {
        when: { has: '-l' },
        out: 'Disk /dev/sda: 25 GiB, 26843545600 bytes, 52428800 sectors\nDisk model: VBOX HARDDISK   \nUnits: sectors of 1 * 512 = 512 bytes\nSector size (logical/physical): 512 bytes / 512 bytes\nI/O size (minimum/optimal): 512 bytes / 512 bytes\nDisklabel type: gpt\nDisk identifier: 7A1C5E3B-0D94-4F2A-8B6C-91E4D3A57F20\n\nDevice       Start      End  Sectors Size Type\n/dev/sda1     2048     4095     2048   1M BIOS boot\n/dev/sda2     4096  4198399  4194304   2G Linux filesystem\n/dev/sda3  4198400 52426751 48228352  23G Linux filesystem\n\n\nDisk /dev/mapper/ubuntu--vg-ubuntu--lv: 12 GiB, 12884901888 bytes, 25165824 sectors\nUnits: sectors of 1 * 512 = 512 bytes\nSector size (logical/physical): 512 bytes / 512 bytes\nI/O size (minimum/optimal): 512 bytes / 512 bytes\n',
      },
    ],
  },
  {
    name: 'ssh',
    v: 'guess',
    cases: [
      { when: (a) => a.length === 0, err: 'usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]\n           [-c cipher_spec] [-D [bind_address:]port] [-E log_file]\n           [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file]\n           [-J destination] [-L address] [-l login_name] [-m mac_spec]\n           [-O ctl_cmd] [-o option] [-P tag] [-p port] [-R address]\n           [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]]\n           destination [command [argument ...]]\n', status: 255 },
      { when: { has: '-V' }, err: 'OpenSSH_9.6p1 Ubuntu-3ubuntu13.5, OpenSSL 3.0.13 30 Jan 2024\n' },
      {
        when: (a) => /^(.*@)?(localhost|127\.0\.0\.1)$/.test(a.filter((x) => !x.startsWith('-')).pop() ?? ''),
        err: (c, a) => `ssh: connect to host ${(a.filter((x) => !x.startsWith('-')).pop() ?? '').replace(/^.*@/, '')} port 22: Connection refused\n`,
        status: 255,
      },
      { err: (c, a) => `ssh: Could not resolve hostname ${(a.filter((x) => !x.startsWith('-')).pop() ?? '').replace(/^.*@/, '')}: Temporary failure in name resolution\n`, status: 255 },
    ],
  },
  {
    name: 'docker',
    v: 'guess',
    cases: [
      { when: (a, c) => !installed(c, 'docker.io'), err: (c) => DOCKER_CNF(c), status: 127 },
      { when: { has: '--version' }, out: 'Docker version 24.0.7, build 24.0.7-0ubuntu4.1\n' },
      { when: (a, c) => !isRoot(c) && !c.state.users[c.state.user].groups.includes('docker'), err: 'permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: Get "http://%2Fvar%2Frun%2Fdocker.sock/v1.43/containers/json": dial unix /var/run/docker.sock: connect: permission denied\n', status: 1 },
      { when: 'ps', out: 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES\n' },
      { when: 'images', out: 'REPOSITORY   TAG       IMAGE ID   CREATED   SIZE\n' },
    ],
  },
];

specs.push({ ...specs.find((s) => s.name === 'aa-status'), name: 'apparmor_status' });

const NO_EDITOR = (n) => `${n}: 시뮬레이터에는 화면 편집기가 없어 열 수 없습니다. 파일은 echo, cat, sed로 다룹니다\n`;
const VIM_VER = 'VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr  5 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697\n';

specs.push(
  { name: 'vi', v: 'guess', cases: [{ when: { args: ['--version'] }, out: VIM_VER }], fallback: NO_EDITOR('vi'), fallbackStatus: 1 },
  { name: 'nano', v: 'guess', cases: [{ when: { args: ['--version'] }, out: ' GNU nano, version 7.2\n (C) 1999-2011, 2013-2023 Free Software Foundation, Inc.\n' }], fallback: NO_EDITOR('nano'), fallbackStatus: 1 },
  {
    name: 'visudo',
    v: 'guess',
    cases: [
      { when: (a, c) => !isRoot(c), err: 'visudo: /etc/sudoers: Permission denied\n', status: 1 },
      { when: { has: '-c' }, out: '/etc/sudoers: parsed OK\n/etc/sudoers.d/README: parsed OK\n' },
      { when: { args: ['--version'] }, out: 'visudo version 1.9.15p5\nsudoers policy plugin version 1.9.15p5\nsudoers file grammar version 50\n' },
    ],
    fallback: NO_EDITOR('visudo'),
    fallbackStatus: 1,
  },
  {
    name: 'scp',
    v: 'guess',
    cases: [
      { when: (a) => a.length === 0, err: 'usage: scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config]\n           [-i identity_file] [-J destination] [-l limit] [-o ssh_option]\n           [-P port] [-S program] source ... target\n', status: 1 },
      {
        when: (a) => a.some((x) => /^([^@/:]+@)?[^/:]+:/.test(x)),
        err: (c, a) => `ssh: Could not resolve hostname ${a.find((x) => /^([^@/:]+@)?[^/:]+:/.test(x)).replace(/^[^@]*@/, '').split(':')[0]}: Temporary failure in name resolution\nscp: Connection closed\n`,
        status: 255,
      },
    ],
    fallbackStatus: 255,
  },
);
