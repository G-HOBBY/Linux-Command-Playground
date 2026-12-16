import { categories as baseCategories } from './catalog.js';
import { specs as baseSpecs } from './specs.js';
import { parseRef } from './ref/gen.js';
import { REF_SOURCES } from './ref/index.js';
import { makeSpecCommand } from '../../spec.js';
import { names as more1 } from './cmds/more.js';
import { names as more2 } from './cmds/more2.js';
import { initState as initOsState, profileUsers, SYSTEM_GROUPS, KERNEL, getActive } from './state.js';
import { buildFs, writeAccounts, writeBootLogs } from './fs.js';
import { guardedCommands } from './cmds/guard.js';
import * as core from './cmds/core.js';
import * as pkg from './cmds/pkg.js';
import * as svc from './cmds/svc.js';
import * as users from './cmds/users.js';
import * as net from './cmds/net.js';
import * as proc from './cmds/proc.js';
import * as text from './cmds/text.js';
import * as files from './cmds/files.js';
import * as pc from './cmds/pkgcmds.js';
import * as ops from './cmds/ops.js';
import { CMD_PKG } from './pkgs.js';
import { coreCommands } from '../../commands/index.js';
import { installVi } from '../../vi/command.js';

// 상태를 바꾸는 명령도 --help, --version 은 참고 명령 데이터의 출력을 그대로 쓴다.
function viaSpec(name, fn) {
  let help = null;
  return (ctx, args) => {
    if (args.length === 1 && ['--help', '--version', '-V'].includes(args[0])) {
      help ??= makeSpecCommand(refSpecs.find((s) => s.name === name));
      return help(ctx, args);
    }
    return fn(ctx, args);
  };
}

// 출력값은 실제 Ubuntu 서버 출력으로 대조하기 전까지 일부가 가안이다. docs/verify/ubuntu2404.md 참고.
const commands = {
  ...guardedCommands(),
  sudo: core.sudo, su: core.su, exit: core.exit, logout: core.logout, bash: core.bash, sh: core.bash,
  id: core.id, groups: core.groups, logname: core.logname, date: core.date, uptime: core.uptime,
  who: core.who, users: core.users, w: core.w, last: core.last,
  export: core.exportCmd, unset: core.unset, alias: core.alias, unalias: core.unalias,
  type: core.type, which: core.which, whereis: core.whereis, env: core.env, printenv: core.printenv,
  umask: core.umask, true: core.trueCmd, false: core.falseCmd, sleep: core.sleep,
  test: core.testCmd('test'), '[': core.testCmd('['), printf: core.printf, man: core.man,
  egrep: core.egrep, fgrep: core.fgrep,
  apt: pkg.apt, 'apt-get': pkg.aptGet, 'apt-cache': pkg.aptCache, 'apt-mark': pkg.aptMarkCmd,
  dpkg: pkg.dpkg, 'dpkg-query': pkg.dpkgQuery, snap: pkg.snap,
  systemctl: svc.systemctl, service: svc.service, journalctl: svc.journalctl, hostnamectl: svc.hostnamectl,
  timedatectl: svc.timedatectl, dmesg: svc.dmesg, loginctl: svc.loginctl, 'systemd-analyze': svc.systemdAnalyze,
  useradd: users.useradd, adduser: users.adduser, usermod: users.usermod, userdel: users.userdel,
  deluser: users.deluser, groupadd: users.groupadd, addgroup: users.addgroup, groupdel: users.groupdel,
  delgroup: users.delgroup, groupmod: users.groupmod, gpasswd: users.gpasswd, passwd: users.passwd,
  chpasswd: users.chpasswd, chage: users.chage, getent: users.getent,
  ip: net.ip, ss: net.ss, ping: net.ping, hostname: net.hostname, ufw: net.ufw, netplan: net.netplan,
  resolvectl: net.resolvectl, curl: net.curl, wget: net.wget,
  ps: proc.ps, top: proc.top, kill: proc.kill, pkill: proc.pkill, pgrep: proc.pgrep, pidof: proc.pidof,
  free: proc.free, df: proc.df, du: proc.du, lsblk: proc.lsblk, mount: proc.mount, umount: proc.umount,
  findmnt: proc.findmnt, lscpu: proc.lscpu, lsmod: proc.lsmod, vmstat: proc.vmstat, nproc: proc.nproc,
  blkid: proc.blkid, swapon: proc.swapon, sysctl: proc.sysctl,
  sort: text.sort, uniq: text.uniq, cut: text.cut, tr: text.tr, sed: text.sed, awk: text.awk,
  diff: text.diff, tee: text.tee, xargs: text.xargs, less: text.less, more: text.more, nl: text.nl,
  tac: text.tac, rev: text.rev, paste: text.paste, basename: text.basename, dirname: text.dirname,
  realpath: text.realpath, readlink: text.readlink, seq: text.seq, base64: text.base64,
  ln: files.ln, stat: files.stat, file: files.file, rmdir: files.rmdir, tar: files.tar,
  gzip: files.gzip, gunzip: files.gunzip, zcat: files.zcat, mktemp: files.mktemp, crontab: files.crontab,
  lvs: viaSpec('lvs', ops.lvs), vgs: viaSpec('vgs', ops.vgs), pvs: viaSpec('pvs', ops.pvs), lvscan: viaSpec('lvscan', ops.lvscan),
  lvcreate: viaSpec('lvcreate', ops.lvcreate), lvremove: viaSpec('lvremove', ops.lvremove), lvextend: viaSpec('lvextend', ops.lvextend),
  resize2fs: viaSpec('resize2fs', ops.resize2fs), shutdown: ops.shutdown, reboot: ops.reboot, poweroff: ops.poweroff,
  tree: pc.tree, git: pc.git, nginx: pc.nginx, ifconfig: pc.ifconfig, netstat: pc.netstat,
};

const more = { ...more1, ...more2 };
const ref = parseRef(REF_SOURCES, new Set(Object.keys(more)));
const refSpecs = ref.specs;
for (const [n, fn] of Object.entries(more)) {
  const help = ref.helpers[n] ? makeSpecCommand(ref.helpers[n]) : null;
  commands[n] = help ? (ctx, args) => (args.length === 1 && (args[0] === '--help' || args[0] === '--version') ? help(ctx, args) : fn(ctx, args)) : fn;
}
for (const s of ref.specs) {
  if (!Object.hasOwn(CMD_PKG, s.name)) continue;
  const run = makeSpecCommand(s);
  commands[s.name] = (ctx, args) => {
    if (pkg.isInst(ctx.state, CMD_PKG[s.name])) return run(ctx, args);
    ctx.err(pc.cnfText(ctx.state, s.name));
    return 127;
  };
}
const categories = [...baseCategories, ...ref.categories];
const specs = [...baseSpecs, ...ref.specs];

const DEFAULT_ALIASES = {
  ls: 'ls --color=auto',
  grep: 'grep --color=auto',
  fgrep: 'fgrep --color=auto',
  egrep: 'egrep --color=auto',
  ll: 'ls --color=auto -alF',
  la: 'ls --color=auto -A',
  l: 'ls --color=auto -CF',
};

const aliases = { ...DEFAULT_ALIASES };

const NOBIN = new Set([':', 'time', 'typeset', ...core.BUILTINS].filter((n) => !['kill', 'test', '[', 'printf', 'true', 'false', 'echo', 'pwd'].includes(n)));

const PLAIN_ROOT = { ls: 'ls', grep: 'grep', fgrep: 'fgrep', egrep: 'egrep' };

function prompt(state) {
  const home = state.os?.userinfo?.[state.user]?.home ?? (state.user === 'root' ? '/root' : `/home/${state.user}`);
  let cwd = state.cwd;
  if (cwd === home) cwd = '~';
  else if (cwd.startsWith(`${home}/`)) cwd = `~${cwd.slice(home.length)}`;
  const host = state.os?.promptHost ?? state.hostname;
  return `${state.user}@${host}:${cwd}${state.user === 'root' ? '#' : '$'} `;
}

function notFound(name) {
  const state = getActive();
  if (state && Object.hasOwn(CMD_PKG, name)) {
    if (state.os.packages[CMD_PKG[name]]?.status === 'ii') return `${name}: 시뮬레이터에 아직 구현되지 않은 명령입니다\n`;
    return pc.cnfText(state, name);
  }
  return `${name}: command not found\n`;
}

// 입력만으로 출력이 정해지고 이 서버의 별칭, 환경, 파일 권한, 시각, 내부 형식에 기대지 않는 명령만 real로 둔다. 근거(공식 문서나 실기 출력)를 붙이지 못한 나머지는 guess다.
const REAL = new Set(['echo', 'head', 'tail', 'wc', 'grep', 'pwd', 'cd', 'cp', 'mv', 'chmod', 'find', 'clear', 'sort', 'uniq', 'cut', 'tr', 'tee', 'xargs', 'tac', 'rev', 'nl', 'seq', 'printf', 'basename', 'dirname', 'egrep', 'fgrep', 'base64', 'true', 'false', 'sleep', 'ln', 'rmdir', 'readlink', 'realpath', 'sed', 'awk', 'diff', 'test', '[', 'export', 'unset', 'paste', 'less', 'more', 'arch', 'tty', 'whoami', 'md5sum', 'sha1sum', 'sha256sum', 'sha384sum', 'sha512sum', 'cksum', 'base32', 'comm', 'expand', 'unexpand', 'fold', 'factor', 'tsort', 'cmp', 'join', 'expr']);
export const verifyLevels = Object.fromEntries(
  [...new Set([...Object.keys(coreCommands), ...Object.keys(commands), ...specs.map((s) => s.name)])].map((n) => [n, specs.find((s) => s.name === n)?.v ?? (REAL.has(n) ? 'real' : 'guess')]),
);

installVi('ubuntu2404', { commands, catalog: categories, verifyLevels });

export const profile = {
  id: 'ubuntu2404',
  label: 'Ubuntu Server 24.04 LTS',
  short: 'Ubuntu 24.04',
  accent: '#e8743b',
  shName: 'bash',
  unverified: true,
  inherit: 'all',
  catalog: categories,
  commands,
  specs,
  verifyLevels,
  hostname: 'ubuntu',
  tz: 'Etc/UTC',
  tzAbbr: 'UTC',
  user: 'ubuntu',
  home: '/home/ubuntu',
  prompt,
  notFound,
  env: {
    USER: 'ubuntu',
    LOGNAME: 'ubuntu',
    HOME: '/home/ubuntu',
    SHELL: '/bin/bash',
    LANG: 'en_US.UTF-8',
    TERM: 'xterm-256color',
    PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin',
    XDG_SESSION_TYPE: 'tty',
    MOTD_SHOWN: 'pam',
  },
  uname: {
    sysname: 'Linux',
    release: KERNEL,
    version: '#31-Ubuntu SMP PREEMPT_DYNAMIC Sat Apr 20 00:40:06 UTC 2024',
    machine: 'x86_64',
  },
  aliases,
  rootAliases: PLAIN_ROOT,
  users: profileUsers(),
  groups: SYSTEM_GROUPS,

  build(vfs, state) {
    const names = Object.keys(commands).filter((n) => !Object.hasOwn(CMD_PKG, n) && !NOBIN.has(n));
    for (const s of specs) if (!names.includes(s.name)) names.push(s.name);
    buildFs(vfs, names, ref.sbin);
    writeAccounts(state, vfs);
  },

  initState(state, vfs) {
    for (const k of Object.keys(aliases)) delete aliases[k];
    Object.assign(aliases, DEFAULT_ALIASES);
    state.gids = { ...state.gids };
    initOsState(state, vfs);
    state.os.promptHost = state.hostname;
    writeAccounts(state, vfs);
    for (const f of ['/etc/passwd', '/etc/group', '/etc/shadow']) vfs.stat(f, '/').mtime = new Date('2026-12-15T22:12:00Z');
    writeBootLogs(state, vfs);
  },
};
