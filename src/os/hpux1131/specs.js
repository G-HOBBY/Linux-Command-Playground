export const specs = [
  { name: 'tty', v: 'guess', cases: [{ when: true, out: '/dev/pts/0\n' }] },
  { name: 'logname', v: 'guess', cases: [{ when: true, out: (ctx) => ctx.state.user + '\n' }] },
  { name: 'true', v: 'real', cases: [{ when: true }] },
  { name: 'false', v: 'real', cases: [{ when: true, status: 1 }] },
  {
    name: 'setboot',
    v: 'guess',
    cases: [
      { when: (a) => a.length === 0, out: 'Primary bootpath : 0/1/1/0.0x0.0x0 (/dev/rdisk/disk1)\nHA Alternate bootpath :\nAlternate bootpath : 0/1/1/0.0x1.0x0 (/dev/rdisk/disk2)\n\nAutoboot is ON (enabled)\nAutosearch is ON (enabled)\n' },
    ],
  },
  {
    name: 'lssf',
    v: 'guess',
    cases: [
      { when: ['/dev/disk/disk1'], out: 'esdisk section 0 lun 0x4000000000000000 path 0/1/1/0.0x0.0x0 /dev/disk/disk1\n' },
      { when: ['/dev/rdisk/disk1'], out: 'esdisk section 0 lun 0x4000000000000000 path 0/1/1/0.0x0.0x0 /dev/rdisk/disk1\n' },
    ],
  },
];
