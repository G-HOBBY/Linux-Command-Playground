// 부팅 커널 로그. [부팅 후 초, 메시지]. 실제 장비 로그로 대조하기 전까지 가안이다.
export const KERNEL_LOG = [
  [0.0, 'Linux version 6.8.0-31-generic (buildd@lcy02-amd64-080) (x86_64-linux-gnu-gcc-13 (Ubuntu 13.2.0-23ubuntu4) 13.2.0, GNU ld (GNU Binutils for Ubuntu) 2.42) #31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024 (Ubuntu 6.8.0-31.31-generic 6.8.1)'],
  [0.0, 'Command line: BOOT_IMAGE=/vmlinuz-6.8.0-31-generic root=/dev/mapper/ubuntu--vg-ubuntu--lv ro'],
  [0.011, 'DMI: innotek GmbH VirtualBox/VirtualBox, BIOS VirtualBox 12/01/2006'],
  [0.012, 'Hypervisor detected: KVM'],
  [0.234, 'smpboot: Allowing 1 CPUs, 0 hotplug CPUs'],
  [0.520, 'Memory: 1907404K/2096696K available (22528K kernel code, 4368K rwdata, 14192K rodata, 4888K init, 17708K bss, 189032K reserved, 0K cma-reserved)'],
  [1.120, 'systemd[1]: Inserted module \'autofs4\''],
  [1.401, 'EXT4-fs (dm-0): mounted filesystem with ordered data mode. Quota mode: none.'],
  [2.310, 'e1000: enp0s3 NIC Link is Up 1000 Mbps Full Duplex, Flow Control: RX'],
  [2.855, 'Adding 2097148k swap on /swap.img.  Priority:-2 extents:6 across:2260988k FS'],
  [3.100, 'audit: type=1400 audit(1765840343.201:2): apparmor="STATUS" operation="profile_load" profile="unconfined" name="/usr/bin/man" pid=612 comm="apparmor_parser"'],
];
