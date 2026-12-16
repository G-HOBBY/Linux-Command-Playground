import { dateParts } from '../../commands/util.js';
import { FsError } from '../../vfs.js';
import { getopts, badOpt, pad, lpad, mdyhms, uptimeParts, table, MON, setFile, rmQuiet } from './lib.js';
import { PLATFORM } from './state.js';
import { procList } from './procs.js';

const p2 = (n) => String(n).padStart(2, '0');
const CPUS = 8;
const MEM_MB = 16384;

export function unsupported(ctx, name, what) {
  ctx.err(`${name}: ${what} 는 이 시뮬레이터에서 지원하지 않습니다\n`);
  return 2;
}

// ---- uname, id, date ----
export function uname(ctx, args) {
  const p = getopts(args, 'asnrvmpiX', 'S');
  if (p.bad) return badOpt(ctx, 'uname', 'uname [-aimnprsvX]\n       uname [-S system_name]', p.bad);
  const u = { ...ctx.profile.uname, version: ctx.state.os.unameVersion ?? ctx.profile.uname.version };
  const f = p.flags;
  if (p.vals.S !== undefined) {
    if (ctx.state.user !== 'root') {
      ctx.err('uname: error in setting name: Not owner\n');
      return 1;
    }
    ctx.state.hostname = p.vals.S;
    return 0;
  }
  const out = [];
  if (f.has('a')) out.push(u.sysname, ctx.state.hostname, u.release, u.version, u.machine, 'sparc', PLATFORM);
  else {
    if (!f.size) out.push(u.sysname);
    if (f.has('s')) out.push(u.sysname);
    if (f.has('n')) out.push(ctx.state.hostname);
    if (f.has('r')) out.push(u.release);
    if (f.has('v')) out.push(u.version);
    if (f.has('m')) out.push(u.machine);
    if (f.has('p')) out.push('sparc');
    if (f.has('i')) out.push(PLATFORM);
  }
  ctx.out(out.join(' ') + '\n');
  return 0;
}

export function id(ctx, args) {
  const p = getopts(args, 'aGgnpruG');
  if (p.bad) return badOpt(ctx, 'id', 'id [-p] [user]\n       id -a [-p] [user]\n       id -G [-n] [user]\n       id -g [-nr] [user]\n       id -u [-nr] [user]', p.bad);
  const name = p.rest[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`id: invalid user name: "${name}"\n`);
    return 1;
  }
  const gname = u.groups[0];
  const f = p.flags;
  if (f.has('u')) ctx.out((f.has('n') ? name : u.uid) + '\n');
  else if (f.has('g')) ctx.out((f.has('n') ? gname : u.gid) + '\n');
  else if (f.has('G')) ctx.out(u.groups.map((g) => (f.has('n') ? g : ctx.state.gids[g])).join(' ') + '\n');
  else {
    let s = `uid=${u.uid}(${name}) gid=${u.gid}(${gname})`;
    if (f.has('a')) s += ` groups=${u.groups.map((g) => `${ctx.state.gids[g]}(${g})`).join(',')}`;
    ctx.out(s + '\n');
  }
  return 0;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function strftime(ctx, fmt, d) {
  const a = dateParts(d, ctx.state.tz);
  const mi = MON.indexOf(a.mon);
  const h = Number(a.hh);
  const wdi = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(a.wd);
  const doy = Math.round((Date.UTC(a.year, mi, a.day) - Date.UTC(a.year, 0, 0)) / 86400000);
  const map = {
    Y: a.year, y: String(a.year).slice(2), m: p2(mi + 1), d: p2(a.day), e: String(a.day).padStart(2), H: a.hh, M: a.mm, S: a.ss,
    I: p2(h % 12 || 12), p: h < 12 ? 'AM' : 'PM', b: a.mon, h: a.mon, B: MONTHS[mi], a: a.wd, A: DAYS[wdi], Z: ctx.profile.tzAbbr,
    j: String(doy).padStart(3, '0'), T: `${a.hh}:${a.mm}:${a.ss}`, D: `${p2(mi + 1)}/${p2(a.day)}/${String(a.year).slice(2)}`,
    R: `${a.hh}:${a.mm}`, n: '\n', t: '\t', '%': '%',
    C: String(a.year).slice(0, 2), k: String(h).padStart(2), l: String(h % 12 || 12).padStart(2),
    r: `${p2(h % 12 || 12)}:${a.mm}:${a.ss} ${h < 12 ? 'AM' : 'PM'}`, w: wdi, u: wdi || 7,
    c: `${a.wd} ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} ${a.year}`,
    x: `${p2(mi + 1)}/${p2(a.day)}/${String(a.year).slice(2)}`, X: `${a.hh}:${a.mm}:${a.ss}`,
  };
  // %F, %s, %U 등 위 목록에 없는 지정자는 Solaris date가 거부한다(추정: verify 문서 참고)
  let bad = false;
  const out = fmt.replace(/%(.?)/g, (m, c) => {
    if (c in map) return String(map[c]);
    bad = true;
    return m;
  });
  return bad ? null : out;
}

export function date(ctx, args) {
  const p = getopts(args, 'u');
  if (p.bad) return badOpt(ctx, 'date', 'date [-u] [+format]', p.bad);
  const d = ctx.vfs.now();
  const fmt = p.rest[0]?.startsWith('+') ? p.rest[0].slice(1) : '%a %b %e %H:%M:%S %Z %Y';
  if (p.rest[0] && !p.rest[0].startsWith('+')) {
    ctx.err('date: 시각 설정은 이 시뮬레이터에서 지원하지 않습니다\n');
    return 1;
  }
  const s = strftime(p.flags.has('u') ? { ...ctx, state: { ...ctx.state, tz: 'UTC' }, profile: { tzAbbr: 'UTC' } } : ctx, fmt, d);
  if (s === null) {
    ctx.err('date: bad conversion\n');
    return 1;
  }
  ctx.out(s + '\n');
  return 0;
}

export function uptime(ctx) {
  const o = ctx.state.os;
  const { days, hours, mins } = uptimeParts(o.boot, ctx.vfs.now());
  const a = dateParts(ctx.vfs.now(), ctx.state.tz);
  const h = Number(a.hh);
  const users = o.logins.length;
  const up = `${days ? `${days} day(s), ` : ''}${hours}:${p2(mins)}`;
  ctx.out(` ${h % 12 || 12}:${a.mm}${h < 12 ? 'am' : 'pm'}  up ${up},  ${users} user${users === 1 ? '' : 's'},  load average: 0.05, 0.03, 0.02\n`);
  return 0;
}

function whoRow(l, ctx, withHost = true) {
  const a = dateParts(l.at, ctx.state.tz);
  return `${pad(l.user, 10)} ${pad(l.tty, 12)} ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}${withHost && l.host ? `   (${l.host})` : ''}\n`;
}

export function who(ctx, args) {
  const p = getopts(args, 'bqHTuam');
  const am = args.join(' ') === 'am i' || args.join(' ') === 'am I';
  if (!am && p.bad) return badOpt(ctx, 'who', 'who [-abdHlmpqrstTu] [am i] [utmpx_like_file]', p.bad);
  const o = ctx.state.os;
  if (am) {
    const l = o.logins[o.logins.length - 1];
    ctx.out(whoRow({ ...l, user: ctx.state.user }, ctx));
    return 0;
  }
  if (p.flags.has('b')) {
    const a = dateParts(o.boot, ctx.state.tz);
    ctx.out(`   .       system boot  ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}\n`);
    return 0;
  }
  if (p.flags.has('q')) {
    ctx.out(o.logins.map((l) => l.user).join(' ') + `\n# users=${o.logins.length}\n`);
    return 0;
  }
  if (p.flags.has('H')) ctx.out('NAME       LINE         TIME\n');
  for (const l of o.logins) ctx.out(whoRow(l, ctx));
  return 0;
}

export function last(ctx, args) {
  const p = getopts(args, '', 'n');
  if (p.bad) return badOpt(ctx, 'last', 'last [-n number] [-f filename] [-a] [-l] [name | tty ...]', p.bad, 1);
  const o = ctx.state.os;
  const d = (x) => {
    const a = dateParts(x, ctx.state.tz);
    return `${a.wd} ${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}`;
  };
  const rows = [...o.logins].reverse().map((l) => `${pad(l.user, 8)} ${pad(l.tty, 12)} ${pad(l.host, 16)} ${d(l.at)}   still logged in\n`);
  rows.push(`${pad('reboot', 8)} ${pad('system boot', 12)} ${pad('', 16)} ${d(o.boot)}\n`);
  ctx.out(rows.join('') + `\nwtmp begins ${d(new Date('2026-08-01T10:20:00+09:00'))}\n`);
  return 0;
}

export function hostid(ctx) {
  ctx.out('84a3c1d2\n');
  return 0;
}

export function groups(ctx, args) {
  const name = args[0] ?? ctx.state.user;
  const u = ctx.state.users[name];
  if (!u) {
    ctx.err(`groups: ${name} : No such user\n`);
    return 1;
  }
  ctx.out(u.groups.join(' ') + '\n');
  return 0;
}

export function zonename(ctx) {
  ctx.out('global\n');
  return 0;
}

export function whoami(ctx) {
  ctx.out(ctx.state.user + '\n');
  return 0;
}

export function hostname(ctx, args) {
  if (args.length) {
    if (ctx.state.user !== 'root') {
      ctx.err('hostname: error in setting name: Not owner\n');
      return 1;
    }
    ctx.state.hostname = args[0];
    ctx.vfs.writeFile('/etc/nodename', '/', args[0] + '\n');
    return 0;
  }
  ctx.out(ctx.state.hostname + '\n');
  return 0;
}

// ---- 하드웨어·시스템 정보 ----
export function isainfo(ctx, args) {
  const p = getopts(args, 'bknvx');
  if (p.bad) return badOpt(ctx, 'isainfo', 'isainfo [-b | -k | -n | -v | -x]', p.bad);
  const f = p.flags;
  if (f.has('b')) ctx.out('64\n');
  else if (f.has('k') || f.has('n')) ctx.out('sparcv9\n');
  else if (f.has('v')) ctx.out('64-bit sparcv9 applications\n         vis2 vis popc\n32-bit sparc applications\n         vis2 vis popc v8plus div32 mul32\n');
  else if (f.has('x')) ctx.out('sparcv9: vis2 vis popc\nsparc: vis2 vis popc v8plus div32 mul32\n');
  else ctx.out('sparcv9 sparc\n');
  return 0;
}

export function psrinfo(ctx, args) {
  const p = getopts(args, 'vpsit');
  if (p.bad) return badOpt(ctx, 'psrinfo', 'psrinfo [-v] [-p] [processor_id ...]', p.bad);
  const since = mdyhms(ctx.state.os.boot, ctx.state.tz);
  const nowS = mdyhms(ctx.vfs.now(), ctx.state.tz);
  if (p.flags.has('p')) {
    ctx.out('1\n');
    return 0;
  }
  const ids = p.rest.length ? p.rest.map(Number) : [...Array(CPUS).keys()];
  for (const i of ids) {
    if (!(i >= 0 && i < CPUS)) {
      ctx.err(`psrinfo: processor ${p.rest[0]}: Invalid argument\n`);
      return 1;
    }
    if (p.flags.has('v')) {
      ctx.out(`Status of virtual processor ${i} as of: ${nowS}\n  on-line since ${since}.\n  The sparcv9 processor operates at 1165 MHz,\n        and has a sparcv9 floating point processor.\n`);
    } else ctx.out(`${i}\ton-line   since ${since}\n`);
  }
  return 0;
}

export function prtconf(ctx, args) {
  const p = getopts(args, 'vpDPbVFd');
  if (p.bad) return badOpt(ctx, 'prtconf', 'prtconf [-bvpF] [-D] [-P] [-V] [device_path]', p.bad);
  if (p.flags.size || p.rest.length) return unsupported(ctx, 'prtconf', '옵션과 장치 경로');
  ctx.out(`System Configuration:  Oracle Corporation  sun4v
Memory size: ${MEM_MB} Megabytes
System Peripherals (Software Nodes):

${PLATFORM}
    scsi_vhci, instance #0
    packages (driver not attached)
        SUNW,builtin-drivers (driver not attached)
        deblocker (driver not attached)
        disk-label (driver not attached)
        terminal-emulator (driver not attached)
        obp-tftp (driver not attached)
        dropins (driver not attached)
        kbd-translator (driver not attached)
        ufs-file-system (driver not attached)
    channel-devices, instance #0
        virtual-channel-client, instance #0
        virtual-channel-client, instance #1
    cpu (driver not attached)
    iscsi, instance #0
    pci, instance #0
        pci, instance #0
            network, instance #0
            network, instance #1
    pseudo, instance #0
`);
  return 0;
}

export function prtdiag(ctx, args) {
  const p = getopts(args, 'vl');
  if (p.bad) return badOpt(ctx, 'prtdiag', 'prtdiag [-v] [-l]', p.bad);
  let s = `System Configuration:  Oracle Corporation  sun4v SPARC Enterprise T5120
Memory size: ${MEM_MB} Megabytes

================================ Virtual CPUs ================================

CPU ID Frequency Implementation         Status
------ --------- ---------------------- -------
`;
  for (let i = 0; i < CPUS; i++) s += `${pad(i, 7)}${pad('1165 MHz', 10)}${pad('SPARC-T2', 23)}on-line\n`;
  s += `
================================ IO Devices ================================

Slot +            Bus   Name +                            Model
Status            Type  Path
--------------------------------------------------------------------------------
/SYS/MB/PCIE0     PCIE  network-pciex8086,105e            on-board
                        /pci@0/pci@0/pci@2/network@0
`;
  ctx.out(s);
  return 0;
}

export function showrev(ctx, args) {
  const p = getopts(args, 'apcswrC', 'c');
  if (p.bad) return badOpt(ctx, 'showrev', 'showrev [-a] [-p] [-c command] [-s] [-w] [-r]', p.bad);
  if (p.flags.size) return unsupported(ctx, 'showrev', '옵션');
  ctx.out(`Hostname: ${ctx.state.hostname}
Hostid: 84a3c1d2
Release: 5.11
Kernel architecture: sun4v
Application architecture: sparc
Hardware provider: Oracle Corporation
Domain: localdomain
Kernel version: SunOS 5.11 ${ctx.profile.uname.version}
`);
  return 0;
}

export function modinfo(ctx, args) {
  const p = getopts(args, 'cw', 'ipo');
  if (p.bad) return badOpt(ctx, 'modinfo', 'modinfo [-w] [-c] [-i module-id]', p.bad);
  const rows = ctx.state.os.kernelMods.map(([id, , name], i) => ` ${lpad(id, 2)} ${pad((0x1000000 + i * 0x4a000).toString(16), 10)} ${lpad((0x1f000 + i * 0x3100).toString(16), 6)}   - ${lpad(1, 3)}  ${name} (${name} module)`);
  ctx.out(` Id Loadaddr   Size Info Rev Module Name\n${rows.join('\n')}\n`);
  return 0;
}

export function swap(ctx, args) {
  const p = getopts(args, 'lshkad');
  if (p.bad) return badOpt(ctx, 'swap', 'swap -l | -s [-h] | -a swapname | -d swapname', p.bad);
  const o = ctx.state.os;
  if (p.flags.has('l')) {
    const rows = [['swapfile', 'dev', 'swaplo', 'blocks', 'free'], ...o.swap.map((s) => [s.path, s.dev, s.swaplo, s.blocks, s.free])];
    ctx.out(table(rows, { gap: 1 }) + '\n');
    return 0;
  }
  if (p.flags.has('s')) {
    ctx.out('total: 321008k bytes allocated + 118292k reserved = 439300k used, 3863360k available\n');
    return 0;
  }
  return unsupported(ctx, 'swap', '-a, -d 옵션');
}

const FORMAT_HELP = (disks) => `Searching for disks...done


AVAILABLE DISK SELECTIONS:
${disks.map((d, i) => `       ${i}. ${d.name} <${d.desc}>\n          /virtual-devices@100/channel-devices@200/disk@${i}`).join('\n')}
Specify disk (enter its number):
`;

export function format(ctx, args) {
  if (args.length) return unsupported(ctx, 'format', '옵션');
  ctx.out(FORMAT_HELP(ctx.state.os.disks));
  ctx.out('(시뮬레이터는 format의 대화형 메뉴를 지원하지 않습니다. 디스크 목록 확인용입니다.)\n');
  return 0;
}

export function prtvtoc(ctx, args) {
  const p = getopts(args, 'hfs');
  if (p.bad) return badOpt(ctx, 'prtvtoc', 'prtvtoc [-fhs] [-t vfstab] [-m mnttab] device', p.bad);
  const dev = p.rest[0];
  const m = dev && /\/dev\/r?dsk\/(c\d+t\d+d\d+)s\d+$/.exec(dev);
  const d = m && ctx.state.os.disks.find((x) => x.name === m[1]);
  if (!d) {
    ctx.err(`prtvtoc: ${dev ?? ''}: Cannot stat device\n`);
    return 1;
  }
  const sect = Math.floor(d.size / 512);
  ctx.out(`* /dev/rdsk/${d.name}s2 partition map
*
* Dimensions:
*     512 bytes/sector
*     255 sectors/track
*      16 tracks/cylinder
*    4080 sectors/cylinder
*   ${Math.floor(sect / 4080)} cylinders
*
*                          First     Sector    Last
* Partition  Tag  Flags    Sector     Count    Sector  Mount Directory
       0      2    00          0  ${lpad(sect, 9)} ${lpad(sect - 1, 9)}
       2      5    01          0  ${lpad(sect, 9)} ${lpad(sect - 1, 9)}
`);
  return 0;
}

export function cfgadm(ctx, args) {
  const p = getopts(args, 'alv', 'co');
  if (p.bad) return badOpt(ctx, 'cfgadm', 'cfgadm [-f] [-y|-n] [-v] [-o hardware_opts] -c function ap_id [ap_id...]', p.bad);
  const rows = [['Ap_Id', 'Type', 'Receptacle', 'Occupant', 'Condition'], ['c1', 'scsi-sas', 'connected', 'configured', 'unknown']];
  for (const d of ctx.state.os.disks) rows.push([`c1::dsk/${d.name}`, 'disk', 'connected', 'configured', 'unknown']);
  ctx.out(table(rows, { gap: 2 }) + '\n');
  return 0;
}

export function devfsadm() {
  return 0;
}

export function coreadm(ctx, args) {
  const o = ctx.state.os.coreadm;
  const p = getopts(args, '', 'gieGIdp');
  if (p.bad) return badOpt(ctx, 'coreadm', 'coreadm [-g pattern] [-i pattern] [-G content] [-I content] [-e option] [-d option]', p.bad);
  if (args.length) {
    if (ctx.state.user !== 'root') {
      ctx.err('coreadm: Insufficient privileges\n');
      return 1;
    }
    if (p.vals.g !== undefined) o.pattern = p.vals.g;
    if (p.vals.i !== undefined) o.init = p.vals.i;
    if (p.vals.e === 'global') o.global = 'enabled';
    if (p.vals.d === 'global') o.global = 'disabled';
    return 0;
  }
  ctx.out(`     global core file pattern: ${o.pattern}
     global core file content: default
       init core file pattern: ${o.init}
       init core file content: default
            global core dumps: ${o.global}
       per-process core dumps: enabled
      global setid core dumps: disabled
 per-process setid core dumps: disabled
     global core dump logging: disabled
`);
  return 0;
}

export function dumpadm(ctx, args) {
  const d = ctx.state.os.dump;
  const p = getopts(args, 'nyuz', 'dsc');
  if (p.bad) return badOpt(ctx, 'dumpadm', 'dumpadm [-nuy] [-c content-type] [-d dump-device] [-m min {k|m|%}] [-s savecore-dir] [-r root-dir] [-z on|off]', p.bad);
  if (args.length) {
    if (ctx.state.user !== 'root') {
      ctx.err('dumpadm: must be root to configure dump\n');
      return 1;
    }
    if (p.vals.s) d.savedir = p.vals.s;
    if (p.vals.d) d.device = p.vals.d;
    if (p.flags.has('n')) d.savecore = 'no';
    if (p.flags.has('y')) d.savecore = 'yes';
  }
  ctx.out(`  Dump content: kernel pages
   Dump device: ${d.device} (dedicated)
Savecore directory: ${d.savedir}
  Savecore enabled: ${d.savecore}
   Save compressed: on
`);
  return 0;
}

export function virtinfo(ctx, args) {
  if (args.length) return unsupported(ctx, 'virtinfo', '옵션');
  ctx.out('NAME            CLASS\nlogical-domain  current\nnon-global-zone supported\n');
  return 0;
}

export function sysdef(ctx) {
  ctx.out(`* Hostid\n*\n  84a3c1d2\n*\n* sun4v Configuration\n*\n* Devices\n*\n  packages (driver not attached)\n  cpu (driver not attached)\n*\n* System Configuration\n*\n  ${PLATFORM}\n`);
  return 0;
}

export function dmesg(ctx) {
  const n = ctx.vfs.stat('/var/adm/messages', '/');
  const lines = (n?.content ?? '').split('\n').filter(Boolean).slice(-20);
  ctx.out(lines.join('\n') + '\n');
  return 0;
}

// ---- 재부팅·정지 ----
export function reboot(ctx, args) {
  if (ctx.state.user !== 'root') {
    ctx.err('reboot: permission denied\n');
    return 1;
  }
  ctx.out('Shutdown started.    ' + strftime(ctx, '%a %b %e %H:%M:%S %Z %Y', ctx.vfs.now()) + '\n\nChanging to init state 6 - please wait\n');
  bootAgain(ctx);
  ctx.out('(시뮬레이터: 세션은 유지한 채 재부팅 결과만 반영했습니다)\n');
  return 0;
}

// 재부팅 결과를 상태에 반영한다: 다음 부팅 BE 전환, 보류된 pkg update 적용, 서비스 재시작, 임시 마운트 소멸.
function bootAgain(ctx) {
  const o = ctx.state.os;
  const now = ctx.vfs.now();
  o.boot = now;
  const next = o.bes.find((b) => b.nextBoot);
  if (next && !next.active) {
    for (const b of o.bes) {
      b.active = b === next;
      b.mountpoint = b === next ? '/' : '-';
    }
    if (o.pkg.pending) {
      for (const n of Object.keys(o.pkg.installed)) o.pkg.branch[n] = o.pkg.pending.branch;
      o.unameVersion = o.pkg.pending.uname;
      o.pkg.pending = null;
    }
  }
  for (const s of Object.values(o.services)) {
    if (s.state !== 'online' && s.state !== 'degraded') continue;
    s.stime = now;
    if (s.proc) s.pid = o.nextPid += 3;
  }
  for (const z of o.zones) {
    if (z.name === 'global' || z.status === 'installed' || z.status === 'configured') continue;
    if (z.cfg.autoboot === 'true') z.id = 1 + Math.max(0, ...o.zones.filter((x) => typeof x.id === 'number' && x !== z).map((x) => x.id));
    else {
      z.status = 'installed';
      z.id = '-';
    }
  }
  o.extraMounts = [];
  o.extraProcs = [];
  o.logins = [{ user: 'root', tty: 'console', at: now, host: '' }];
}

export function halt(ctx) {
  if (ctx.state.user !== 'root') {
    ctx.err('halt: permission denied\n');
    return 1;
  }
  ctx.out('The system is coming down.  Please wait.\nsystem halted\n(시뮬레이터: 세션은 그대로 유지됩니다.)\n');
  return 0;
}

export function init(ctx, args) {
  if (!/^[0-6sS]$/.test(args[0] ?? '')) {
    ctx.err('Usage: init [0123456SsQqabc]\n');
    return 1;
  }
  if (args[0] === '6') return reboot(ctx, []);
  if (args[0] === '0' || args[0] === '5') return halt(ctx);
  ctx.out(`init: 런레벨 ${args[0]} 전환은 이 시뮬레이터에서 동작하지 않습니다. 서비스는 svcadm milestone 을 사용합니다\n`);
  return 0;
}

export function shutdown(ctx, args) {
  const p = getopts(args, 'y', 'giv');
  if (p.bad) return badOpt(ctx, 'shutdown', 'shutdown [-y] [-g grace-period] [-i init-state] [message]', p.bad);
  const st = p.vals.i ?? 's';
  if (st === '6') return reboot(ctx, []);
  if (st === '0' || st === '5') {
    ctx.out('Shutdown started.    ' + strftime(ctx, '%a %b %e %H:%M:%S %Z %Y', ctx.vfs.now()) + `\n\nChanging to init state ${st} - please wait\n`);
    return halt(ctx);
  }
  ctx.out(`shutdown: 초기 상태 ${st} 는 시뮬레이터에서 처리하지 않습니다\n`);
  return 0;
}

// ---- 쉘 보조 ----
export function env(ctx) {
  const e = ctx.shell.env;
  ctx.out(Object.entries(e).map(([k, v]) => `${k}=${v}\n`).join(''));
  return 0;
}

export function exportCmd(ctx, args) {
  if (!args.length) {
    ctx.out(Object.entries(ctx.state.env).map(([k, v]) => `declare -x ${k}="${v}"\n`).join(''));
    return 0;
  }
  for (const a of args) {
    const i = a.indexOf('=');
    if (i > 0) ctx.state.env[a.slice(0, i)] = a.slice(i + 1);
    else if (!(a in ctx.state.env)) ctx.state.env[a] = '';
  }
  return 0;
}

export function unset(ctx, args) {
  for (const a of args) delete ctx.state.env[a];
  return 0;
}

const SBIN = new Set(['svcadm', 'svccfg', 'zfs', 'zpool', 'dladm', 'ipadm', 'ifconfig', 'prtconf', 'prtdiag', 'psrinfo', 'zoneadm', 'zonecfg', 'beadm', 'fmadm', 'useradd', 'usermod', 'userdel', 'groupadd', 'groupdel', 'mount', 'umount', 'format', 'swap', 'reboot', 'halt', 'shutdown', 'init', 'netstat', 'route', 'prstat', 'vmstat', 'iostat', 'mpstat', 'coreadm', 'dumpadm', 'modinfo', 'cfgadm', 'devfsadm', 'prtvtoc', 'ping', 'arp', 'routeadm', 'inetadm', 'fmdump', 'fmstat', 'zlogin', 'ifconfig', 'sysdef', 'logadm']);
const BUILTIN = new Set(['cd', 'pwd', 'echo', 'export', 'unset', 'history', 'kill', 'type', 'exit', 'su']);
export const addSbin = (names) => names.forEach((n) => SBIN.add(n));
export const dirOf = (n) => (SBIN.has(n) ? '/usr/sbin' : '/usr/bin');

export function which(ctx, args) {
  let st = 0;
  for (const a of args) {
    if (Object.hasOwn(ctx.shell.commands, a)) ctx.out(`${dirOf(a)}/${a}\n`);
    else {
      ctx.out(`no ${a} in ${ctx.state.env.PATH.split(':').join(' ')}\n`);
      st = 1;
    }
  }
  return st;
}

export function type(ctx, args) {
  let st = 0;
  for (const a of args) {
    if (BUILTIN.has(a)) ctx.out(`${a} is a shell builtin\n`);
    else if (Object.hasOwn(ctx.shell.commands, a)) ctx.out(`${a} is ${dirOf(a)}/${a}\n`);
    else {
      ctx.err(`${ctx.shell.sh}: type: ${a}: not found\n`);
      st = 1;
    }
  }
  return st;
}

export const trueCmd = () => 0;
export const falseCmd = () => 1;
export const sleep = (ctx, args) => {
  if (!args.length || !/^\d+$/.test(args[0])) {
    ctx.err('usage: sleep seconds\n');
    return 2;
  }
  return 0;
};

export function logger(ctx, args) {
  const p = getopts(args, 'i', 'tpf');
  if (p.bad) return badOpt(ctx, 'logger', 'logger [-i] [-f file] [-p priority] [-t tag] [message] ...', p.bad);
  const n = ctx.vfs.stat('/var/adm/messages', '/');
  const a = dateParts(ctx.vfs.now(), ctx.state.tz);
  if (n) n.content += `${a.mon} ${String(a.day).padStart(2)} ${a.hh}:${a.mm}:${a.ss} ${ctx.state.hostname} ${p.vals.t ?? ctx.state.user}: ${p.rest.join(' ')}\n`;
  return 0;
}

const CRON_RANGE = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];

// 5개 시간 필드를 검사한다. 문제가 없으면 null, 있으면 Solaris cron 의 오류 문구.
function cronLineError(line) {
  const f = line.trim().split(/\s+/);
  if (f.length < 6) return 'unexpected character found in line.';
  for (let i = 0; i < 5; i++) {
    for (const part of f[i].split(',')) {
      const m = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(part);
      if (!m || (m[2] !== undefined && !/^\d+$/.test(m[2]))) return 'unexpected character found in line.';
      if (m[1] === '*') continue;
      const [lo, hi] = m[1].split('-').map(Number);
      const [min, max] = CRON_RANGE[i];
      if (lo < min || lo > max || (hi !== undefined && (hi < min || hi > max))) return 'number out of bounds.';
    }
  }
  return null;
}

function installCrontab(ctx, owner, text) {
  const lines = text.split('\n').filter((l) => l !== '');
  for (const l of lines) {
    if (l.trimStart().startsWith('#')) continue;
    const e = cronLineError(l);
    if (e) {
      ctx.err(`${l}\ncrontab: error on previous line; ${e}\ncrontab: errors detected in input, no crontab file generated.\n`);
      return 1;
    }
  }
  ctx.state.os.crontab[owner] = lines;
  syncCrontabs(ctx.vfs, ctx.state.os);
  return 0;
}

// 사용자별 crontab 을 /var/spool/cron/crontabs 파일로 맞춘다.
export function syncCrontabs(vfs, os) {
  for (const [u, lines] of Object.entries(os.crontab)) {
    setFile(vfs, `/var/spool/cron/crontabs/${u}`, lines.join('\n') + (lines.length ? '\n' : ''), { owner: 'root', group: 'sys', mode: 0o600 });
  }
}

export async function crontab(ctx, args) {
  const p = getopts(args, 'lre');
  if (p.bad) return badOpt(ctx, 'crontab', 'crontab [-l | -r | -e] [file]', p.bad);
  const t = ctx.state.os.crontab;
  const root = ctx.state.user === 'root';
  const who = p.flags.has('l') || p.flags.has('r') || p.flags.has('e') ? p.rest[0] : null;
  if (who && !root) {
    ctx.err('crontab: you must be super-user to access another user\'s crontab file\n');
    return 1;
  }
  if (who && !ctx.state.users[who]) {
    ctx.err(`crontab: ${who}: unknown user\n`);
    return 1;
  }
  const u = who ?? ctx.state.user;
  if (p.flags.has('l')) {
    if (!t[u]) {
      ctx.err(`crontab: can't open your crontab file.\n`);
      return 1;
    }
    ctx.out(t[u].join('\n') + (t[u].length ? '\n' : ''));
    return 0;
  }
  if (p.flags.has('r')) {
    if (!t[u]) {
      ctx.err(`crontab: can't remove ${u}'s crontab file: No such file or directory\n`);
      return 1;
    }
    delete t[u];
    rmQuiet(ctx.vfs, `/var/spool/cron/crontabs/${u}`);
    return 0;
  }
  if (p.flags.has('e')) {
    if (!ctx.term.runApp) {
      ctx.err('crontab: -e 는 전체 화면 편집기가 필요해 이 환경에서는 쓸 수 없습니다 (crontab 파일명이나 표준 입력으로 등록하세요)\n');
      return 1;
    }
    const tmp = '/var/tmp/crontab.edit';
    setFile(ctx.vfs, tmp, (t[u] ?? []).join('\n') + (t[u]?.length ? '\n' : ''), { owner: ctx.state.user, group: 'staff' });
    await ctx.shell.run(`${ctx.state.env.EDITOR ?? 'vi'} ${tmp}`);
    const text = ctx.vfs.readFile(tmp, '/');
    rmQuiet(ctx.vfs, tmp);
    return installCrontab(ctx, u, text);
  }
  if (p.rest[0]) {
    let text;
    try {
      text = ctx.vfs.readFile(p.rest[0], ctx.state.cwd);
    } catch (e) {
      if (!(e instanceof FsError)) throw e;
      ctx.err(`crontab: ${p.rest[0]}: ${e.message}\n`);
      return 1;
    }
    return installCrontab(ctx, ctx.state.user, text);
  }
  if (ctx.stdin) return installCrontab(ctx, ctx.state.user, ctx.stdin);
  ctx.err('usage: crontab [-l | -r | -e] [file]\n');
  return 1;
}

export function logadm(ctx, args) {
  if (!args.length) {
    ctx.out('# Do not edit this file. Use logadm(8) instead.\n/var/adm/messages -C 4 -a \'kill -HUP `cat /var/run/syslog.pid`\'\n/var/log/syslog -C 8 -a \'kill -HUP `cat /var/run/syslog.pid`\'\n');
    return 0;
  }
  return unsupported(ctx, 'logadm', '옵션');
}

export function ppriv(ctx, args) {
  const pid = args.filter((a) => !a.startsWith('-'))[0] ?? '$$';
  const ps = procList(ctx);
  const target = pid === '$$' ? ps.find((x) => x.shell) : ps.find((x) => String(x.pid) === pid);
  if (!target) {
    ctx.err(`ppriv: Invalid process: ${pid}\n`);
    return 1;
  }
  ctx.out(`${target.pid}:\t${target.cmd.split(' ')[0].replace(/^.*\//, '')}\nflags = <none>\n\tE: basic\n\tI: basic\n\tP: basic\n\tL: all\n`);
  return 0;
}

export async function time(ctx, args) {
  if (!args.length) return 0;
  const fn = ctx.shell.commands[args[0]];
  if (!fn) {
    ctx.err(`${ctx.shell.sh}: ${args[0]}: command not found\n`);
    return 127;
  }
  const st = await fn(ctx, args.slice(1));
  ctx.err('\nreal\t0m0.000s\nuser\t0m0.000s\nsys\t0m0.000s\n');
  return st;
}
