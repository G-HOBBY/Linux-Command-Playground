// 카탈로그에만 있던 명령의 선언형 출력. 키는 기존 카탈로그 예제 입력.
// 외부망·다른 장비·편집기처럼 시뮬레이터 안에서 끝낼 수 없는 동작은 가상 환경 상태와 어긋나지 않는 실패 출력을 낸다.
const noRoute = (host) => ({ err: `ssh: connect to host ${host} port 22: No route to host`, status: 255 });
const dnsFail = { err: ';; communications error to 192.168.10.1#53: timed out\n;; no servers could be reached', status: 9 };
const noEditor = { err: '전체 화면 편집기는 이 시뮬레이터에서 열 수 없습니다. 파일 내용은 cat, sed, echo >로 다룹니다.', status: 1 };

const tr = Array.from({ length: 30 }, (_, i) => `${String(i + 1).padStart(2)}  * * *`).join('\n');

export const existing = {
  curl: { out: { 'curl -I http://localhost': { err: 'curl: (7) Failed to connect to localhost port 80: Connection refused', status: 7 } }, extra: { ver: 'curl 7.76.1 (x86_64-redhat-linux-gnu) libcurl/7.76.1' } },
  wget: { out: { 'wget http://example.com/a.tar.gz': { err: '--2026-12-16 09:30:00--  http://example.com/a.tar.gz\nResolving example.com (example.com)... failed: Temporary failure in name resolution.\nwget: unable to resolve host address ‘example.com’', status: 4 } } },
  ssh: { out: { 'ssh root@192.168.10.30': noRoute('192.168.10.30') }, extra: { ver: 'OpenSSH_8.7p1' } },
  scp: { out: { 'scp a.txt root@192.168.10.30:/tmp/': { err: 'ssh: connect to host 192.168.10.30 port 22: No route to host\nscp: Connection closed', status: 255 } } },
  rsync: { out: { 'rsync -avz /etc/ /backup/etc/': { err: 'rsync: [receiver] mkdir "/backup/etc" failed: No such file or directory (2)\nrsync error: error in file IO (code 11) at main.c(795) [Receiver=3.2.5]', status: 11 } }, extra: { ver: 'rsync  version 3.2.5  protocol version 31' } },
  dig: { out: { 'dig rockylinux.org +short': dnsFail } },
  nslookup: { out: { 'nslookup rockylinux.org': dnsFail } },
  traceroute: { out: { 'traceroute 8.8.8.8': `traceroute to 8.8.8.8 (8.8.8.8), 30 hops max, 60 byte packets\n${tr}` } },
  tcpdump: { out: { 'tcpdump -i ens192 -nn port 22': 'tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\nlistening on ens192, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n^C\n0 packets captured\n0 packets received by filter\n0 packets dropped by kernel' } },
  nc: { out: { 'nc -zv 192.168.10.1 22': 'Ncat: Version 7.92 ( https://nmap.org/ncat )\nNcat: Connected to 192.168.10.1:22.\nNcat: 0 bytes sent, 0 bytes received in 0.01 seconds.' } },
  telnet: { out: { 'telnet 192.168.10.1 22': "Trying 192.168.10.1...\nConnected to 192.168.10.1.\nEscape character is '^]'.\nSSH-2.0-OpenSSH_8.7\nConnection closed by foreign host." } },
  fdisk: {
    out: {
      'fdisk -l': `Disk /dev/sda: 40 GiB, 42949672960 bytes, 83886080 sectors
Units: sectors of 1 * 512 = 512 bytes
Sector size (logical/physical): 512 bytes / 512 bytes
I/O size (minimum/optimal): 512 bytes / 512 bytes
Disklabel type: dos
Disk identifier: 0x6f1f8d2a

Device     Boot   Start      End  Sectors Size Id Type
/dev/sda1  *       2048  2099199  2097152   1G 83 Linux
/dev/sda2       2099200 83886079 81786880  39G 8e Linux LVM


Disk /dev/mapper/rl-root: 35 GiB, 37576769536 bytes, 73392128 sectors
Units: sectors of 1 * 512 = 512 bytes
Sector size (logical/physical): 512 bytes / 512 bytes
I/O size (minimum/optimal): 512 bytes / 512 bytes


Disk /dev/mapper/rl-swap: 4 GiB, 4294967296 bytes, 8388608 sectors
Units: sectors of 1 * 512 = 512 bytes
Sector size (logical/physical): 512 bytes / 512 bytes
I/O size (minimum/optimal): 512 bytes / 512 bytes
`,
    },
  },
  parted: { out: { 'parted /dev/sda print': 'Model: VMware Virtual disk (scsi)\nDisk /dev/sda: 42.9GB\nSector size (logical/physical): 512B/512B\nPartition Table: msdos\nDisk Flags: \n\nNumber  Start   End     Size    Type     File system  Flags\n 1      1049kB  1075MB  1074MB  primary  xfs          boot\n 2      1075MB  42.9GB  41.9GB  primary               lvm\n\n' } },
  'mkfs.xfs': { out: { 'mkfs.xfs /dev/sdb1': { err: 'mkfs.xfs: cannot open /dev/sdb1: No such file or directory', status: 1 } } },
  xfs_repair: { out: { 'xfs_repair /dev/sdb1': { err: 'xfs_repair: cannot open /dev/sdb1: No such file or directory', status: 1 } } },
  lsof: { out: { 'lsof -i :80': { out: '', status: 1 } } },
  zip: { out: { 'zip -r a.zip dir': { err: '\tzip warning: name not matched: dir\n\nzip error: Nothing to do! (a.zip)', status: 12 } } },
  unzip: { out: { 'unzip a.zip': { err: 'unzip:  cannot find or open a.zip, a.zip.zip or a.zip.ZIP.', status: 9 } } },
  bzip2: { out: { 'bzip2 a.txt': { err: 'bzip2: Can\'t open input file a.txt: No such file or directory.', status: 1 } } },
  xz: { out: { 'xz a.txt': { err: 'xz: a.txt: No such file or directory', status: 1 } } },
  semanage: { out: { 'semanage port -l': 'SELinux Port Type              Proto    Port Number\n\nafs3_callback_port_t           tcp      7001\nhttp_port_t                    tcp      80, 81, 443, 488, 8008, 8009, 8443, 9000\nssh_port_t                     tcp      22\n' } },
  chcon: { out: { 'chcon -t httpd_sys_content_t /var/www/html': '' } },
  ausearch: { out: { 'ausearch -m avc -ts recent': { err: '<no matches>', status: 1 } } },
  vim: { out: { 'vim /etc/hosts': noEditor }, extra: { ver: 'VIM - Vi IMproved 8.2' } },
  nano: { out: { 'nano a.txt': noEditor }, extra: { ver: ' GNU nano version 5.6.1' } },
  git: {
    out: { 'git status': { err: 'fatal: not a git repository (or any of the parent directories): .git', status: 128 } },
    extra: { ver: 'git version 2.47.3' },
  },
  htop: { out: { htop: { err: '전체 화면 화면 갱신 프로그램은 이 시뮬레이터에서 열 수 없습니다. ps aux, free, uptime으로 확인합니다.', status: 1 } } },
  shutdown: { out: { 'shutdown -r now': '(시뮬레이터는 실제로 재부팅하지 않고 세션을 유지합니다)' } },
  reboot: { out: { reboot: '(시뮬레이터는 실제로 재부팅하지 않고 세션을 유지합니다)' } },
  strace: { out: { 'strace ls': { err: 'strace: 시스템 호출 추적은 시뮬레이터에서 재현할 수 없습니다. 실제 서버에서 확인합니다.', status: 1 } } },
};
