// 선언형 명령. 출력은 실제 Solaris 11.4 장비와 대조하기 전까지 추정이다.
export const specs = [
  { name: 'isalist', v: 'guess', cases: [{ when: [], out: 'sparcv9+vis2 sparcv9+vis sparcv9 sparcv8plus+vis2 sparcv8plus+vis sparcv8plus sparcv8 sparcv8-fsmuld sparcv7 sparc\n' }] },
  {
    name: 'locale', v: 'guess',
    cases: [{ when: [], out: 'LANG=en_US.UTF-8\nLC_CTYPE="en_US.UTF-8"\nLC_NUMERIC="en_US.UTF-8"\nLC_TIME="en_US.UTF-8"\nLC_COLLATE="en_US.UTF-8"\nLC_MONETARY="en_US.UTF-8"\nLC_MESSAGES="en_US.UTF-8"\nLC_ALL=\n' }],
  },
  {
    name: 'eeprom', v: 'guess',
    cases: [
      { when: ['auto-boot?'], out: 'auto-boot?=true\n' },
      { when: ['boot-device'], out: 'boot-device=disk net\n' },
      { when: ['diag-switch?'], out: 'diag-switch?=false\n' },
      { when: [], out: 'auto-boot?=true\nboot-device=disk net\ndiag-switch?=false\nlocal-mac-address?=true\nuse-nvramrc?=false\n' },
    ],
  },
  {
    name: 'auditconfig', v: 'guess',
    cases: [
      { when: ['-getpolicy'], out: 'configured audit policies = cnt\nactive audit policies = cnt\n' },
      { when: ['-getcond'], out: 'audit condition = noaudit\n' },
    ],
  },
  { name: 'ulimit', v: 'guess', cases: [{ when: ['-n'], out: '256\n' }, { when: ['-a'], out: 'core file size          (blocks, -c) unlimited\ndata seg size           (kbytes, -d) unlimited\nfile size               (blocks, -f) unlimited\nopen files                      (-n) 256\nstack size              (kbytes, -s) 8192\ncpu time               (seconds, -t) unlimited\nvirtual memory          (kbytes, -v) unlimited\n' }, { when: [], out: 'unlimited\n' }] },
  { name: 'umask', v: 'guess', cases: [{ when: [], out: '0022\n' }, { when: ['-S'], out: 'u=rwx,g=rx,o=rx\n' }] },
  { name: 'tty', v: 'guess', cases: [{ when: [], out: '/dev/pts/1\n' }] },
  { name: 'domainname', v: 'guess', cases: [{ when: [], out: '\n' }] },
  {
    name: 'fstyp', v: 'guess',
    cases: [
      { when: /^\/dev\/(r?dsk\/)?c1t0d0(s\d)?$/, out: 'zfs\n' },
      { when: /^\/dev\/(r?dsk\/)?c1t[123]d0(s\d)?$/, err: 'fstyp: Unknown_fstyp (no matches)\n', status: 1 },
      { when: [], err: 'Usage: fstyp [-a|-v] [-o specific_options] special\n', status: 1 },
    ],
  },
  {
    name: 'kstat', v: 'guess',
    cases: [
      { when: ['-p', 'unix:0:system_misc:ncpus'], out: 'unix:0:system_misc:ncpus\t8\n' },
      { when: ['-p', 'unix:0:system_misc:boot_time'], out: (ctx) => `unix:0:system_misc:boot_time\t${Math.floor(ctx.state.os.boot.getTime() / 1000)}\n` },
    ],
  },
];
