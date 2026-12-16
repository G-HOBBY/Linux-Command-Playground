import { flattenCatalog } from '../../session.js';
import { categories } from './catalog.js';
import { specs } from './specs.js';
import { buildFs } from './fs.js';
import { ACCOUNTS, GROUPS, UNAME_VERSION, initialOs } from './state.js';
import * as F from './files.js';
import * as S from './sys.js';
import * as P from './procs.js';
import * as M from './smf.js';
import * as U from './users.js';
import * as N from './net.js';
import * as Z from './zones.js';
import * as FM from './fma.js';
import * as O from './ops.js';
import { pkgFull as pkg } from './pkgx.js';
import { zfs, zpool, beadm, bootadm, mount, umount, installZfs, syncMounts } from './zfs.js';
import { setFile } from './lib.js';
import { verifyLevels, addGuess } from './verify.js';
import { build } from './dsl.js';
import { blocks } from './cat/index.js';
import { extraCommands } from './extra.js';
import { extraOuts } from './outs.js';
import './sub.js';
import { installVi } from '../../vi/command.js';

function man(ctx, args) {
  const name = args.filter((a) => !a.startsWith('-')).pop();
  if (!name) {
    ctx.err('What manual page do you want?\n');
    return 1;
  }
  const c = flattenCatalog(allCategories).find((x) => x.name === name);
  if (!c) {
    ctx.err(`No manual entry for ${name}.\n`);
    return 1;
  }
  const sec = S.dirOf(name) === '/usr/sbin' ? 8 : 1;
  const head = `${SECTIONS[sec]}${' '.repeat(Math.max(2, 70 - SECTIONS[sec].length - name.length - 3))}${name}(${sec})`;
  ctx.out(`${head}\n\nNAME\n       ${name} - ${c.desc}\n\nSYNOPSIS\n       ${c.usage}\n`);
  if (c.options.length) ctx.out(`\nOPTIONS\n${c.options.map(([o, d]) => `       ${o}\n              ${d}`).join('\n')}\n`);
  if (c.examples.length) ctx.out(`\nEXAMPLES\n${c.examples.map(([e, d]) => `       ${e}\n              ${d}`).join('\n')}\n`);
  ctx.out('\n(시뮬레이터 요약 도움말입니다. 실제 man 페이지와 내용이 다릅니다)\n');
  return 0;
}

async function bash(ctx, args) {
  if (args[0] === '--version') {
    ctx.out('GNU bash, version 5.1.8(1)-release (sparc-sun-solaris2.11)\nCopyright (C) 2020 Free Software Foundation, Inc.\nLicense GPLv3+: GNU GPL version 3 or later <http://gnu.org/licenses/gpl.html>\n\nThis is free software; you are free to change and redistribute it.\nThere is NO WARRANTY, to the extent permitted by law.\n');
    return 0;
  }
  if (args[0] === '-c') {
    if (args[1] === undefined) {
      ctx.err('bash: -c: option requires an argument\n');
      return 2;
    }
    await ctx.shell.run(args[1]);
    return 0;
  }
  if (args.length) {
    ctx.err(`bash: ${args[0]}: 이 옵션과 스크립트 실행은 이 시뮬레이터에서 지원하지 않습니다 (-c, --version 만 지원)\n`);
    return 2;
  }
  ctx.out('이미 bash 에서 작업 중입니다. 하위 셸 진입은 시뮬레이터에서 지원하지 않습니다 (bash -c \'명령\' 은 사용 가능)\n');
  return 0;
}

const SECTIONS = { 1: 'User Commands', 8: 'System Administration Commands' };

const commands = {
  bash,
  ls: F.ls, cat: F.cat, cp: F.cp, mv: F.mv, rm: F.rm, mkdir: F.mkdir, rmdir: F.rmdir, touch: F.touch, chmod: F.chmod, chown: F.chown, chgrp: F.chgrp, ln: F.ln,
  find: F.find, head: F.head, tail: F.tail, wc: F.wc, grep: F.grep, egrep: F.egrep, fgrep: F.fgrep, more: F.more, less: F.less, sort: F.sort, uniq: F.uniq, cut: F.cut,
  tr: F.tr, tee: F.tee, basename: F.basename, dirname: F.dirname, du: F.du, file: F.file, getfacl: F.getfacl, setfacl: F.setfacl, df: F.df,
  uname: S.uname, id: S.id, date: S.date, uptime: S.uptime, who: S.who, last: S.last, hostid: S.hostid, groups: S.groups, zonename: S.zonename, whoami: S.whoami, hostname: S.hostname,
  isainfo: S.isainfo, psrinfo: S.psrinfo, prtconf: S.prtconf, prtdiag: S.prtdiag, showrev: S.showrev, modinfo: S.modinfo, swap: S.swap, format: S.format, prtvtoc: S.prtvtoc,
  cfgadm: S.cfgadm, devfsadm: S.devfsadm, coreadm: S.coreadm, dumpadm: S.dumpadm, virtinfo: S.virtinfo, sysdef: S.sysdef, dmesg: S.dmesg,
  reboot: S.reboot, halt: S.halt, poweroff: S.halt, init: S.init, shutdown: S.shutdown,
  env: S.env, export: S.exportCmd, unset: S.unset, which: S.which, type: S.type, true: S.trueCmd, false: S.falseCmd, sleep: S.sleep, logger: S.logger, crontab: S.crontab, logadm: S.logadm, ppriv: S.ppriv, time: S.time,
  ps: P.ps, pgrep: P.pgrep, pkill: P.pkill, kill: P.kill, ptree: P.ptree, pargs: P.pargs, prstat: P.prstat, vmstat: P.vmstat, iostat: P.iostat, mpstat: P.mpstat,
  svcs: M.svcs, svcadm: M.svcadm, svccfg: M.svccfg, svcprop: M.svcprop, inetadm: M.inetadm,
  pkg, zfs, zpool, beadm, bootadm, mount, umount,
  ifconfig: N.ifconfig, ipadm: N.ipadm, dladm: N.dladm, netstat: N.netstat, route: N.route, routeadm: N.routeadm, ping: N.ping, traceroute: N.traceroute, arp: N.arp,
  zoneadm: Z.zoneadm, zonecfg: Z.zonecfg, zlogin: Z.zlogin,
  useradd: U.useradd, usermod: U.usermod, userdel: U.userdel, groupadd: U.groupadd, groupdel: U.groupdel, roleadd: U.roleadd, roles: U.roles, profiles: U.profiles, auths: U.auths,
  logins: U.logins, getent: U.getent, passwd: U.passwd, pfexec: U.pfexec, sudo: U.sudo, su: U.su, exit: U.exit,
  fmadm: FM.fmadm, fmdump: FM.fmdump, fmstat: FM.fmstat,
  share: O.share, unshare: O.unshare, shareall: O.shareall, unshareall: O.unshareall, showmount: O.showmount, netadm: O.netadm,
  man,
  ...extraCommands,
};

const INHERIT = ['pwd', 'cd', 'echo', 'clear', 'history'];
const implemented = new Set([...Object.keys(commands), ...specs.map((s) => s.name), ...INHERIT]);
const doc = build(blocks, new Set(categories.flatMap((c) => c.commands.map((x) => x[0]))), implemented, extraOuts);
S.addSbin([...doc.sbin]);
addGuess([...doc.names, ...Object.keys(extraCommands)]);
const mergeOld = (t, patch) => {
  if (!patch) return t;
  const [name, usage, desc, options, examples] = t;
  const seen = new Set(examples.map((e) => e[0]));
  const more = patch.examples.filter((e) => !seen.has(e[0]));
  const optSeen = new Set(options.map((o) => o[0]));
  const moreOpts = patch.options.filter((o) => !optSeen.has(o[0]));
  return [name, usage, desc, [...options, ...(options.length < 3 ? moreOpts : [])], [...examples, ...(examples.length < 2 ? more : [])]];
};
const allCategories = categories.map((c) => {
  const extra = doc.catalog.find((d) => d.name === c.name);
  return { name: c.name, commands: [...c.commands.map((t) => mergeOld(t, doc.patches[t[0]])), ...(extra?.commands ?? [])] };
});
for (const d of doc.catalog) if (!categories.some((c) => c.name === d.name)) allCategories.push(d);

installVi('sol114', { commands, catalog: allCategories, verifyLevels });

const gidOf = Object.fromEntries(GROUPS);

export const profile = {
  id: 'sol114',
  label: 'Oracle Solaris 11.4',
  short: 'Solaris 11.4',
  accent: '#d4513f',
  shName: 'bash',
  unverified: true,
  hostname: 'solaris',
  tz: 'Asia/Seoul',
  tzAbbr: 'KST',
  user: 'root',
  home: '/root',
  // 실제로 그대로 쓰는 공통 명령만 상속한다. 나머지(cat, ls, rm 등)는 Solaris 문구·옵션에 맞게 files.js에서 감싸거나 직접 구현한다.
  inherit: INHERIT,
  env: { SHELL: '/usr/bin/bash', LANG: 'en_US.UTF-8', TERM: 'xterm', PATH: '/usr/bin:/usr/sbin' },
  uname: { sysname: 'SunOS', release: '5.11', version: UNAME_VERSION, machine: 'sun4v' },
  prompt(state) {
    const { user, hostname, cwd, env } = state;
    const home = env.HOME;
    const dir = cwd === home ? '~' : home !== '/' && cwd.startsWith(home + '/') ? '~' + cwd.slice(home.length) : cwd;
    return `${user}@${hostname}:${dir}${user === 'root' ? '#' : '$'} `;
  },
  aliases: {},
  rootAliases: {},
  users: Object.fromEntries(ACCOUNTS.map(([n, uid, g]) => [n, { uid, gid: gidOf[g], groups: [g] }])),
  groups: gidOf,
  build(vfs) {
    buildFs(vfs);
  },
  initState(state, vfs) {
    const os = initialOs();
    state.os = os;
    installZfs(os);
    U.initAccounts(state);
    U.syncAccounts(vfs, state);
    syncMounts(vfs, os);
    M.initServiceLogs(vfs, os);
    S.syncCrontabs(vfs, os);
    for (const name of [...Object.keys(commands), ...doc.names]) {
      const dir = S.dirOf(name);
      if (!vfs.stat(`${dir}/${name}`, '/', false)) setFile(vfs, `${dir}/${name}`, '\x7fELF (simulated)\n', { mode: 0o755 });
    }
  },
  commands,
  verifyLevels,
  specs: [...specs, ...doc.specs],
  catalog: allCategories,
};
