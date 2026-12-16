import { categories } from './cat-fix.js';
import { guideSpecs } from './guide.js';
import { commands } from './commands.js';
import { specs as baseSpecs } from './specs.js';
import { verifyLevels } from './verify.js';
import { buildFs } from './fs.js';
import { initState, SERIAL } from './state.js';
import { installVi } from '../../vi/command.js';

const INHERIT = ['cat', 'cp', 'mv', 'rm', 'mkdir', 'chmod', 'chown', 'head', 'tail', 'wc', 'grep', 'find', 'echo', 'pwd', 'cd', 'id', 'date', 'touch', 'clear', 'whoami', 'hostname', 'history', 'uname'];
const implemented = new Set([...INHERIT, ...Object.keys(commands), ...baseSpecs.map((s) => s.name)]);
const guides = guideSpecs(categories.flatMap((c) => c.commands), implemented);
const specs = [...baseSpecs, ...guides];
const levels = { ...verifyLevels, ...Object.fromEntries(guides.map((g) => [g.name, 'guess'])) };
installVi('aix73', { commands, catalog: categories, verifyLevels: levels });

export const profile = {
  id: 'aix73',
  label: 'IBM AIX 7.3',
  short: 'AIX 7.3',
  accent: '#4c82d6',
  unverified: true,
  hostname: 'aix73',
  tz: 'Asia/Seoul',
  tzAbbr: 'KST',
  user: 'root',
  home: '/',
  shName: 'ksh',
  // 프롬프트 형식은 흔히 쓰는 PS1 설정을 고른 추정이다.
  prompt: (st) => `${st.user}@${st.hostname}:${st.cwd} ${st.user === 'root' ? '#' : '$'} `,
  notFound: (name) => `ksh: ${name}:  not found.\n`,
  env: {
    SHELL: '/usr/bin/ksh',
    LANG: 'en_US',
    LOGNAME: 'root',
    TZ: 'KST-9',
    PATH: '/usr/bin:/etc:/usr/sbin:/usr/ucb:/usr/bin/X11:/sbin:.',
  },
  uname: { sysname: 'AIX', release: '3', version: '7', machine: SERIAL },
  users: { root: { uid: 0, gid: 0, groups: ['system'] } },
  groups: { system: 0 },
  aliases: {},
  rootAliases: {},
  // 공통 명령 중 AIX에도 있는 것. 같은 이름을 commands.js에서 AIX 규칙으로 감싼 것은 감싼 쪽이 쓰인다.
  inherit: INHERIT,
  commands,
  specs,
  verifyLevels: levels,
  catalog: categories,
  build: (vfs) => buildFs(vfs),
  initState,
};
