// 고정 출력 명령. 출력은 모두 추정(guess)이다.
export const specs = [
  {
    name: 'locale',
    v: 'guess',
    cases: [{ when: [], out: 'LANG=en_US\nLC_COLLATE="en_US"\nLC_CTYPE="en_US"\nLC_MONETARY="en_US"\nLC_NUMERIC="en_US"\nLC_TIME="en_US"\nLC_MESSAGES="en_US"\nLC_ALL=\n' }],
  },
  { name: 'sync', v: 'guess', cases: [{ when: [], out: '' }] },
  {
    name: 'bindprocessor',
    v: 'guess',
    cases: [{ when: '-q', out: 'The available processors are:  0 1 2 3 4 5 6 7\n' }],
  },
  {
    name: 'sysdumpdev',
    v: 'guess',
    cases: [
      {
        when: '-l',
        out: 'primary              /dev/lg_dumplv\nsecondary            /dev/sysdumpnull\ncopy directory       /var/adm/ras\nforced copy flag     TRUE\nalways allow dump    FALSE\ndump compression     ON\ntype of dump         fw-assisted\nfull memory dump     disallow\n',
      },
    ],
  },
];
