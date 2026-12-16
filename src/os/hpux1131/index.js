import { categories } from './catalog.js';
import { build } from './fs.js';
import { USERS, GROUPS, initState, syncAccounts } from './state.js';
import { commands } from './commands.js';
import { specs } from './specs.js';
import { verifyLevels, verifyRows } from './verify.js';
import { extCategories, extSpecs, referenceSpecs, extVerifyRows } from './ext-all.js';
import { installVi } from '../../vi/command.js';

// 출력값은 실제 HP-UX 11i v3 장비로 대조하기 전까지 가안이다(unverified).
const users = Object.fromEntries(USERS.map(([n, uid, g, gecos, home, shell]) => [n, { uid, gid: GROUPS.find((x) => x[0] === g)[1], groups: [g], gecos, home, shell }]));

const INHERIT = ['cat', 'cp', 'mv', 'rm', 'mkdir', 'chmod', 'chown', 'head', 'tail', 'wc', 'grep', 'find', 'echo', 'pwd', 'cd', 'id', 'date', 'touch', 'clear', 'hostname', 'uname'];
const implemented = new Set([...INHERIT, ...Object.keys(commands), ...specs.map((x) => x.name)]);
const allSpecs = [...specs, ...referenceSpecs(categories, implemented), ...extSpecs];
const allCategories = [...categories, ...extCategories];
const levels = { ...verifyLevels };
installVi('hpux1131', { commands, catalog: allCategories, verifyLevels: levels });
const extNames = allSpecs.map((sp) => sp.name).filter((n) => !levels[n]);
for (const n of extNames) levels[n] = 'guess';
export const verifyTable = [...verifyRows, ...extVerifyRows(extNames)];

export const profile = {
  id: 'hpux1131',
  label: 'HP-UX 11i v3 (11.31)',
  short: 'HP-UX 11.31',
  accent: '#d9a62e',
  unverified: true,
  hostname: 'hpux1131',
  tz: 'Asia/Seoul',
  tzAbbr: 'KST',
  user: 'root',
  home: '/',
  shName: 'sh',
  machineId: '1892635418',
  prompt: (state) => `${state.hostname}:${state.cwd}${state.user === 'root' ? '#' : '$'} `,
  notFound: (name) => `sh: ${name}: not found.\n`,
  env: {
    SHELL: '/sbin/sh',
    LANG: 'C',
    TERM: 'vt100',
    PATH: '/usr/sbin:/usr/bin:/usr/ccs/bin:/usr/contrib/bin:/opt/ssh/bin:/sbin',
  },
  users,
  groups: Object.fromEntries(GROUPS.map(([n, gid]) => [n, gid])),
  uname: { sysname: 'HP-UX', release: 'B.11.31', version: 'U', machine: 'ia64' },
  aliases: { ll: 'ls -l' },
  inherit: INHERIT,
  commands,
  specs: allSpecs,
  verifyLevels: levels,
  catalog: allCategories,
  build(vfs, state) {
    build(vfs, state);
  },
  initState(state, vfs) {
    initState(state, vfs);
    syncAccounts(state, vfs);
  },
};
