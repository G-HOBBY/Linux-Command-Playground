// 성능 통계: vmstat, iostat, topas, lparstat, svmon, sar. 수치는 고정 시나리오다(가안).
import { getopt, badFlag, usage, pad, lpad, z2 } from './lib.js';
import { SERIAL, lvMB } from './state.js';
import { dateParts } from '../../commands/util.js';

const lcpu = (o) => o.ncpu * o.smt;

function intervalArgs(ctx, rest, name) {
  if (rest.length > 2 || rest.some((x) => !/^\d+$/.test(x))) {
    usage(ctx, `${name} [Options] [Interval] [Count]`);
    return null;
  }
  const interval = rest[0] ? Number(rest[0]) : 0;
  const count = rest[1] ? Number(rest[1]) : interval ? 5 : 1;
  return { interval, count };
}

// 줄마다 조금씩 다른 값을 만든다(무작위 없이 결정적).
const wave = (i, base, amp) => base + ((i * 7 + 3) % (amp + 1));

export function vmstat(ctx, args) {
  const p = getopt(args, 'fsviIwtlhS');
  if (p.bad) return badFlag(ctx, 'vmstat', p, 'vmstat [-fsviItlwh] [Drives] [Interval [Count]]');
  const o = ctx.state.os;
  const pages = o.mem * 256;
  if (p.flags.has('s')) {
    ctx.out(`${lpad(5671234, 18)} total address trans. faults\n${lpad(120345, 18)} page ins\n${lpad(98211, 18)} page outs\n${lpad(0, 18)} paging space page ins\n${lpad(0, 18)} paging space page outs\n${lpad(0, 18)} total reclaims\n${lpad(3319911, 18)} zero filled pages faults\n${lpad(918273, 18)} executable filled pages faults\n${lpad(48211, 18)} pages examined by clock\n${lpad(0, 18)} revolutions of the clock hand\n${lpad(0, 18)} pages freed by the clock\n${lpad(2211334, 18)} cpu context switches\n${lpad(8821, 18)} device interrupts\n${lpad(61230, 18)} software interrupts\n${lpad(402334, 18)} traps\n${lpad(5003412, 18)} syscalls\n`);
    return 0;
  }
  if (p.flags.has('v')) {
    ctx.out(`${lpad(pages, 22)} memory pages\n${lpad(Math.floor(pages * 0.93), 22)} lruable pages\n${lpad(Math.floor(pages * 0.27), 22)} free pages\n${lpad(2, 22)} memory pools\n${lpad(Math.floor(pages * 0.06), 22)} pinned pages\n${lpad('90.0', 22)} maxpin percentage\n${lpad('3.0', 22)} minperm percentage\n${lpad('90.0', 22)} maxperm percentage\n${lpad('8.2', 22)} numperm percentage\n${lpad('0.0', 22)} numclient percentage\n${lpad('90.0', 22)} maxclient percentage\n${lpad(0, 22)} pending disk I/Os blocked with no pbuf\n${lpad(0, 22)} paging space I/Os blocked with no psbuf\n${lpad(2228, 22)} filesystem I/Os blocked with no fsbuf\n${lpad(0, 22)} client filesystem I/Os blocked with no fsbuf\n${lpad(0, 22)} external pager filesystem I/Os blocked with no fsbuf\n`);
    return 0;
  }
  const ia = intervalArgs(ctx, p.rest, 'vmstat');
  if (!ia) return 2;
  ctx.out(`\nSystem configuration: lcpu=${lcpu(o)} mem=${o.mem}MB ent=${o.ent.toFixed(2)}\n\nkthr    memory              page              faults              cpu\n----- ----------- ------------------------ ------------ -----------------------\n r  b   avm   fre  re  pi  po  fr   sr  cy  in   sy  cs us sy id wa    pc    ec\n`);
  for (let i = 0; i < ia.count; i++) {
    const us = wave(i, 0, 1);
    const sy = wave(i, 1, 1);
    const id = 100 - us - sy;
    ctx.out(`${lpad(1, 2)} ${lpad(0, 2)} ${lpad(412345 + i * 13, 6)} ${lpad(Math.floor(pages * 0.27) - i * 5, 6)} ${lpad(0, 3)} ${lpad(0, 3)} ${lpad(0, 3)} ${lpad(0, 3)} ${lpad(0, 4)} ${lpad(0, 3)} ${lpad(wave(i, 12, 9), 3)} ${lpad(wave(i, 340, 120), 4)} ${lpad(wave(i, 580, 200), 3)} ${lpad(us, 2)} ${lpad(sy, 2)} ${lpad(id, 2)} ${lpad(0, 2)} ${lpad((0.01 + us / 100).toFixed(2), 5)} ${lpad(((0.01 + us / 100) * 100 / o.ent).toFixed(1), 5)}\n`);
  }
  return 0;
}

export function iostat(ctx, args) {
  const p = getopt(args, 'dtDaslmT');
  if (p.bad) return badFlag(ctx, 'iostat', p, 'iostat [-s] [-T] [-d | -t] [-a | -m] [-l] [Drives] [Interval [Count]]');
  const o = ctx.state.os;
  const ia = intervalArgs(ctx, p.rest, 'iostat');
  if (!ia) return 2;
  const disks = o.pvs.map((x) => x.name);
  ctx.out(`\nSystem configuration: lcpu=${lcpu(o)} drives=${disks.length + 1} ent=${o.ent.toFixed(2)} paths=${disks.length} vdisks=${disks.length}\n\n`);
  for (let i = 0; i < ia.count; i++) {
    if (!p.flags.has('d')) ctx.out(`tty:      tin         tout    avg-cpu: % user % sys % idle % iowait physc % entc\n          0.0         0.4               0.${wave(i, 1, 3)}   0.${wave(i, 2, 3)}   99.${wave(i, 0, 4)}      0.0   0.0     1.2\n\n`);
    ctx.out('Disks:         % tm_act     Kbps      tps    Kb_read   Kb_wrtn\n');
    disks.forEach((d, k) => ctx.out(`${pad(d, 15)}${lpad(k === 0 ? (0.2 + i / 10).toFixed(1) : '0.0', 8)}${lpad(k === 0 ? '3.5' : '0.0', 10)}${lpad(k === 0 ? '0.5' : '0.0', 9)}${lpad(k === 0 ? 123456 + i * 40 : 0, 11)}${lpad(k === 0 ? 654321 + i * 96 : 0, 10)}\n`));
    ctx.out(`${pad('cd0', 15)}${lpad('0.0', 8)}${lpad('0.0', 10)}${lpad('0.0', 9)}${lpad(0, 11)}${lpad(0, 10)}\n`);
    if (i < ia.count - 1) ctx.out('\n');
  }
  return 0;
}

export function topas(ctx, args) {
  if (args.length) {
    ctx.err('topas: 시뮬레이터는 옵션 없는 기본 화면 한 장만 보여줍니다\n');
    return 2;
  }
  const o = ctx.state.os;
  const d = dateParts(ctx.vfs.now(), ctx.state.tz);
  ctx.out(`Topas Monitor for host:    ${pad(ctx.state.hostname, 14)} Interval:   2         ${d.wd} ${d.mon} ${String(d.day).padStart(2)} ${d.hh}:${d.mm}:${d.ss} ${d.year}\n`);
  ctx.out(`===============================================================================\n`);
  ctx.out(`CPU  User%  Kern%  Wait%  Idle%  Physc   Entc%      Network  BPS  I-Pkts O-Pkts B-In  B-Out\n`);
  ctx.out(`ALL    0.3    0.5    0.0   99.2   0.01     1.2      Total   1.9K   12.0   9.0  1.2K   0.7K\n`);
  ctx.out(`\nDisk    Busy%     KBPS     TPS KB-R ART  KB-W AWT      Memory   ${pad('', 6)}\n`);
  ctx.out(`hdisk0    0.2      3.5     0.5  0.0 0.0   3.5 0.0     Real,MB   ${o.mem}\n`);
  ctx.out(`\nFileSystem          KBPS     TPS KB-R KB-W      Name            PID  CPU%  PgSp Owner\n`);
  ctx.out(`Total                0.0     0.0  0.0  0.0      syslogd     5243004   0.0   1.2 root\n`);
  return 0;
}

export function lparstat(ctx, args) {
  const p = getopt(args, 'ihHEmbcdeGnoOpPrsStuvVwxX');
  if (p.bad) return badFlag(ctx, 'lparstat', p, 'lparstat [-i] [-H] [-E] [Interval [Count]]');
  const o = ctx.state.os;
  if (p.flags.has('i')) {
    const t = [
      ['Node Name', ctx.state.hostname], ['Partition Name', o.lpar.name], ['Partition Number', o.lpar.id], ['Type', `Shared-SMT-${o.smt}`], ['Mode', 'Uncapped'],
      ['Entitled Capacity', o.ent.toFixed(2)], ['Partition Group-ID', 32768 + o.lpar.id], ['Shared Pool ID', 0], ['Online Virtual CPUs', o.ncpu], ['Maximum Virtual CPUs', 4], ['Minimum Virtual CPUs', 1],
      ['Online Memory', `${o.mem} MB`], ['Maximum Memory', `${o.mem * 2} MB`], ['Minimum Memory', '2048 MB'], ['Variable Capacity Weight', 128], ['Minimum Capacity', '0.10'], ['Maximum Capacity', '4.00'],
      ['Capacity Increment', '0.01'], ['Maximum Physical CPUs in system', 16], ['Active Physical CPUs in system', 16], ['Active CPUs in Pool', 16], ['Shared Physical CPUs in system', 16],
      ['Maximum Capacity of Pool', 1600], ['Entitled Capacity of Pool', 1000], ['Unallocated Capacity', '0.00'], ['Physical CPU Percentage', `${(o.ent / o.ncpu * 100).toFixed(2)}%`],
      ['Unallocated Weight', 0], ['Memory Mode', 'Dedicated'], ['Total I/O Memory Entitlement', '-'], ['Desired Virtual CPUs', o.ncpu], ['Desired Memory', `${o.mem} MB`],
    ];
    ctx.out(t.map(([k, v]) => `${pad(k, 43)}: ${v}\n`).join(''));
    return 0;
  }
  const ia = intervalArgs(ctx, p.rest, 'lparstat');
  if (!ia) return 2;
  ctx.out(`\nSystem configuration: type=Shared mode=Uncapped smt=${o.smt} lcpu=${lcpu(o)} mem=${o.mem}MB psize=16 ent=${o.ent.toFixed(2)} \n\n%user  %sys  %wait  %idle physc %entc  lbusy  vcsw phint\n-----  ----- ----- ----- ----- ----- ------ ----- -----\n`);
  for (let i = 0; i < ia.count; i++) ctx.out(`${lpad(`0.${wave(i, 2, 3)}`, 5)}  ${lpad(`0.${wave(i, 3, 3)}`, 5)} ${lpad('0.0', 5)} ${lpad(`99.${wave(i, 0, 4)}`, 5)} ${lpad('0.01', 5)} ${lpad('1.2', 5)} ${lpad('0.5', 6)} ${lpad(1234 + i * 11, 5)} ${lpad(0, 5)}\n`);
  return 0;
}

export function svmon(ctx, args) {
  const p = getopt(args, 'G');
  if (p.bad || (!p.flags.has('G') && args.length)) {
    ctx.err('svmon: 시뮬레이터는 -G 만 지원합니다\n');
    return 2;
  }
  const st = ctx.state;
  const o = st.os;
  const pages = o.mem * 256;
  const paging = o.lvs.find((l) => l.type === 'paging');
  const pgPages = paging ? lvMB(st, paging) * 256 : 0;
  const pgUsed = paging ? paging.usedMB * 256 : 0;
  const inuse = Math.floor(pages * 0.73);
  ctx.out(`               size       inuse        free         pin     virtual  available   mmode\nmemory ${lpad(pages, 11)} ${lpad(inuse, 11)} ${lpad(pages - inuse, 11)} ${lpad(Math.floor(pages * 0.06), 11)} ${lpad(Math.floor(pages * 0.49), 11)} ${lpad(Math.floor(pages * 0.2), 10)}     Ded\npg space ${lpad(pgPages, 9)} ${lpad(pgUsed, 11)}\n\n               work        pers        clnt       other\npin ${lpad(Math.floor(pages * 0.04), 16)} ${lpad(0, 11)} ${lpad(0, 11)} ${lpad(Math.floor(pages * 0.02), 11)}\nin use ${lpad(Math.floor(pages * 0.49), 13)} ${lpad(0, 11)} ${lpad(Math.floor(pages * 0.24), 11)}\n`);
  return 0;
}

export function sar(ctx, args) {
  const p = getopt(args, 'uqdbwymAvcarkP');
  if (p.bad) return badFlag(ctx, 'sar', p, 'sar [-u | -q] [-P ProcessorIdentifier] [Interval [Count]]');
  if ([...p.flags].some((f) => !'uq'.includes(f))) {
    ctx.err('sar: -u, -q 만 지원합니다\n');
    return 2;
  }
  const o = ctx.state.os;
  const ia = intervalArgs(ctx, p.rest, 'sar');
  if (!ia) return 2;
  if (!ia.interval) {
    ctx.err('sar: 시뮬레이터는 간격과 횟수를 줘야 합니다 (예: sar 1 3). 누적 파일(/var/adm/sa) 조회는 지원하지 않습니다\n');
    return 2;
  }
  const d = dateParts(ctx.vfs.now(), ctx.state.tz);
  const idx = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(d.mon) + 1;
  ctx.out(`\nAIX ${ctx.state.hostname} 3 7 ${SERIAL}    ${z2(idx)}/${z2(d.day)}/${String(d.year).slice(2)}\n\nSystem configuration: lcpu=${lcpu(o)} ent=${o.ent.toFixed(2)} mode=Uncapped \n\n`);
  const t0 = Number(d.hh) * 3600 + Number(d.mm) * 60 + Number(d.ss);
  const stamp = (s) => `${z2(Math.floor(s / 3600) % 24)}:${z2(Math.floor(s / 60) % 60)}:${z2(s % 60)}`;
  const q = p.flags.has('q');
  ctx.out(q ? `${stamp(t0 + 1)}  runq-sz %runocc swpq-sz %swpocc\n` : `${stamp(t0 + 1)}    %usr    %sys    %wio   %idle   physc   %entc\n`);
  for (let i = 0; i < ia.count; i++) {
    ctx.out(q ? `${stamp(t0 + 1 + (i + 1) * ia.interval)}${lpad(wave(i, 1, 1), 9)}${lpad(wave(i, 0, 5), 8)}${lpad('-', 8)}${lpad(0, 8)}\n` : `${stamp(t0 + 1 + (i + 1) * ia.interval)}${lpad(wave(i, 0, 1), 8)}${lpad(wave(i, 1, 1), 8)}${lpad(0, 8)}${lpad(100 - wave(i, 0, 1) - wave(i, 1, 1), 8)}${lpad('0.01', 8)}${lpad('1.2', 8)}\n`);
  }
  ctx.out(q ? '\nAverage          1       3       -       0\n' : '\nAverage        0       1       0      99    0.01     1.2\n');
  return 0;
}
