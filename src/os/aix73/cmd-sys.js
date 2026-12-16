// 시스템 정보, 장치, 오류 로그, 부팅 관련 명령
import { getopt, badFlag, usage, pad, lpad, z2, dateLine } from './lib.js';
import { MODEL, MACHINE_SN, SERIAL, devOf, pvOf, vgStats, lvMB, devAttrList, ts, syncFiles } from './state.js';

export function oslevel(ctx, args) {
  const p = getopt(args, 'srqf');
  if (p.bad) return badFlag(ctx, 'oslevel', p, 'oslevel [-q] [-r] [-s] [-f] [-l Level | -g Level]');
  const lv = ctx.state.os.oslevel;
  if (p.flags.has('s')) ctx.out(lv + '\n');
  else if (p.flags.has('r')) ctx.out(lv.split('-').slice(0, 2).join('-') + '\n');
  else if (p.flags.has('q')) ctx.out('Known Maintenance Levels\n------------------------\n' + ctx.state.os.fixes.map((f) => f.split('_')[0]).reverse().join('\n') + '\n');
  else ctx.out('7.3.0.0\n');
  return 0;
}

export function prtconf(ctx, args) {
  const p = getopt(args, 'ckLmsvp');
  if (p.bad) return badFlag(ctx, 'prtconf', p, 'prtconf [-c] [-k] [-L] [-m] [-s] [-v]');
  const st = ctx.state;
  const o = st.os;
  const one = { c: 'CPU Type: 64-bit', k: 'Kernel Type: 64-bit', L: `LPAR Info: ${o.lpar.id} ${o.lpar.name}`, m: `Memory Size: ${o.mem} MB`, s: 'Processor Clock Speed: 2750 MHz', p: 'Processor Type: PowerPC_POWER9' };
  const pick = [...p.flags].find((c) => one[c]);
  if (pick) {
    ctx.out(one[pick] + '\n');
    return 0;
  }
  const net = o.ifs.en0;
  const paging = o.lvs.find((l) => l.type === 'paging');
  const pgMB = paging ? lvMB(st, paging) : 0;
  const lines = [
    `System Model: ${MODEL}`, `Machine Serial Number: ${MACHINE_SN}`, 'Processor Type: PowerPC_POWER9', 'Processor Implementation Mode: POWER 9', 'Processor Version: PV_9_Compat',
    `Number Of Processors: ${o.ncpu}`, 'Processor Clock Speed: 2750 MHz', one.c, one.k, one.L, one.m, `Good Memory Size: ${o.mem} MB`,
    'Platform Firmware level: VL950_145', 'Firmware Version: IBM,VL950_145', 'Console Login: enable', 'Auto Restart: true', 'Full Core: false',
    'NX Crypto Acceleration: Capable and Enabled', 'In-Core Crypto Acceleration: Not Capable, but Enabled', '',
    'Network Information', `\tHost Name: ${st.hostname}`, `\tIP Address: ${net.ip}`, `\tSub Netmask: ${net.mask}`, `\tGateway: ${o.gateway}`, '\tName Server: 10.10.10.2', '\tDomain Name: lab.local', '',
    'Paging Space Information', `\tTotal Paging Space: ${pgMB}MB`, `\tPercent Used: ${paging ? Math.max(1, Math.round((paging.usedMB / pgMB) * 100)) : 0}%`, '',
    'Volume Groups Information',
    '==============================================================================',
  ];
  for (const vg of o.vgs) {
    lines.push(`${vg.name}:`, 'PV_NAME           PV STATE          TOTAL PPs   FREE PPs    FREE DISTRIBUTION');
    for (const pv of vgStats(st, vg).pvs) {
      const tot = vgStats(st, { ...vg, pvs: [pv.name] }).total;
      const free = tot - vgStats(st, { ...vg, pvs: [pv.name] }).used;
      lines.push(`${pad(pv.name, 18)}${pad('active', 18)}${pad(tot, 12)}${pad(free, 12)}${freeDist(tot, free)}`);
    }
    lines.push('==============================================================================');
  }
  lines.push('', 'INSTALLED RESOURCE LIST', '', 'The following resources are installed on the machine.', '+/- = Added or deleted from Resource List.', '*   = Diagnostic support not available.', '', '  Model Architecture: chrp', '  Model Implementation: Multiple Processor, PCI Bus', '');
  for (const d of o.devices.filter((x) => ['sys', 'planar', 'bus', 'processor', 'memory', 'disk', 'adapter'].includes(x.cls) && x.state === 'Available')) lines.push(`+ ${pad(d.name, 20)}${pad('', 52)}${d.desc}`);
  ctx.out(lines.join('\n') + '\n');
  return 0;
}

// 영역 5개에 사용분을 앞에서부터 채워 free, used distribution 표기를 만든다.
export function dist(total, free) {
  const per = Math.ceil(total / 5);
  const sizes = [0, 1, 2, 3, 4].map((i) => Math.min(per, total - per * i));
  let used = total - free;
  const u = sizes.map((s) => {
    const x = Math.min(used, s);
    used -= x;
    return x;
  });
  const f = sizes.map((s, i) => s - u[i]);
  const fmt = (a) => a.map((n) => z2(n)).join('..');
  return { free: fmt(f), used: fmt(u) };
}
export const freeDist = (total, free) => dist(total, free).free;

// ---- 장치 ----

const STATE_LETTER = { a: 'Available', d: 'Defined', s: 'Stopped' };

export function lsdev(ctx, args) {
  const p = getopt(args, 'CPHx', 'cslStF');
  if (p.bad) return badFlag(ctx, 'lsdev', p, 'lsdev {-C | -P} [-c Class] [-s Subclass] [-t Type] [-f File] [-F Format | -r ColumnName] [-h] [-H] [-l Name] [-S State]');
  if (p.flags.has('P')) {
    ctx.err('lsdev: -P 옵션은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  let list = ctx.state.os.devices;
  const v = p.vals;
  if (v.c) list = list.filter((d) => d.cls === v.c);
  if (v.s) list = list.filter((d) => d.sub === v.s);
  if (v.t) list = list.filter((d) => d.type === v.t);
  if (v.l) list = list.filter((d) => d.name === v.l);
  if (v.S) list = list.filter((d) => d.state === STATE_LETTER[v.S]);
  if (v.l && !list.length) {
    ctx.err(`lsdev: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${v.l}\n`);
    return 1;
  }
  list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  if (v.F) {
    const f = v.F.split(':');
    const val = (d, k) => ({ name: d.name, status: d.state, location: d.loc, description: d.desc, class: d.cls, subclass: d.sub, type: d.type }[k] ?? '');
    for (const d of list) ctx.out(f.map((k) => val(d, k)).join(':') + '\n');
    return 0;
  }
  const w1 = Math.max(...list.map((d) => d.name.length), 0) + 1;
  const w3 = Math.max(...list.map((d) => d.loc.length), 0);
  if (p.flags.has('H')) ctx.out(`${pad('name', w1)}${pad('status', 10)}${pad('location', w3 + 1)}description\n`);
  for (const d of list) ctx.out(`${pad(d.name, w1)}${pad(d.state, 10)}${pad(d.loc, w3 + 1)}${d.desc}\n`);
  return 0;
}

export function lsattr(ctx, args) {
  const p = getopt(args, 'EDHOR', 'lap');
  if (p.bad) return badFlag(ctx, 'lsattr', p, 'lsattr -E -l Name [-a Attribute] ... [-H]');
  if (p.flags.has('D') || p.flags.has('R')) {
    ctx.err('lsattr: -D, -R 옵션은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  if (!p.vals.l) return usage(ctx, 'lsattr -E -l Name [-a Attribute] ... [-H]');
  const d = devOf(ctx.state, p.vals.l);
  if (!d) {
    ctx.err(`lsattr: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${p.vals.l}\n`);
    return 1;
  }
  const wanted = [];
  for (let i = 0; i < args.length; i++) if (args[i] === '-a' && args[i + 1]) wanted.push(args[++i]);
  for (const a of args) if (/^-a./.test(a)) wanted.push(a.slice(2));
  let attrs = devAttrList(ctx.state, d);
  if (wanted.length) {
    const miss = wanted.find((w) => !attrs.some((a) => a.attr === w));
    if (miss) {
      ctx.err(`lsattr: ${d.name} does not have an attribute named ${miss}.\n`);
      return 1;
    }
    attrs = attrs.filter((a) => wanted.includes(a.attr));
  }
  const rows = [...(p.flags.has('H') ? [{ attr: 'attribute', value: 'value', desc: 'description', user: 'user_settable' }] : []), ...attrs];
  const w1 = Math.max(...rows.map((r) => r.attr.length)) + 1;
  const w2 = Math.max(...rows.map((r) => r.value.length)) + 1;
  const w3 = Math.max(...rows.map((r) => r.desc.length)) + 1;
  for (const r of rows) ctx.out(`${pad(r.attr, w1)}${pad(r.value, w2)}${pad(r.desc, w3)}${r.user}\n`);
  return 0;
}

export function chdev(ctx, args) {
  const p = getopt(args, 'PTU', 'la');
  if (p.bad) return badFlag(ctx, 'chdev', p, 'chdev -l Name [-a Attribute=Value ...] [-P | -T | -U]');
  if (!p.vals.l) return usage(ctx, 'chdev -l Name [-a Attribute=Value ...] [-P | -T | -U]');
  const st = ctx.state;
  const d = devOf(st, p.vals.l);
  if (!d) {
    ctx.err(`chdev: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${p.vals.l}\n`);
    return 1;
  }
  const sets = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-a') sets.push(args[++i]);
    else if (/^-a./.test(args[i])) sets.push(args[i].slice(2));
  }
  const attrs = devAttrList(st, d);
  for (const s of sets.filter(Boolean)) {
    const [k, ...rest] = s.split('=');
    const val = rest.join('=');
    const a = attrs.find((x) => x.attr === k);
    if (!a) {
      ctx.err(`chdev: ${d.name} does not have an attribute named ${k}.\n`);
      return 1;
    }
    if (a.user === 'False') {
      ctx.err(`chdev: ${k} is not a changeable attribute of ${d.name}.\n`);
      return 1;
    }
    (st.os.devAttrs[d.name] ??= {})[k] = val;
    if (d.name === 'en0') {
      const i = st.os.ifs.en0;
      if (k === 'netaddr') i.ip = val;
      else if (k === 'netmask') i.mask = val;
      else if (k === 'mtu') i.mtu = Number(val);
      else if (k === 'state') i.up = val === 'up';
    }
    if (d.name === 'inet0' && k === 'hostname') st.hostname = val;
  }
  ctx.out(`${d.name} changed\n`);
  return 0;
}

export function mkdev(ctx, args) {
  const p = getopt(args, '', 'l');
  if (p.bad || !p.vals.l) return usage(ctx, 'mkdev -l Name');
  const d = devOf(ctx.state, p.vals.l);
  if (!d) {
    ctx.err(`mkdev: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${p.vals.l}\n`);
    return 1;
  }
  d.state = 'Available';
  ctx.out(`${d.name} Available\n`);
  return 0;
}

export function rmdev(ctx, args) {
  const p = getopt(args, 'dR', 'l');
  if (p.bad || !p.vals.l) return usage(ctx, 'rmdev [-d | -S] [-R] -l Name');
  const st = ctx.state;
  const d = devOf(st, p.vals.l);
  if (!d) {
    ctx.err(`rmdev: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${p.vals.l}\n`);
    return 1;
  }
  const pv = pvOf(st, d.name);
  if (pv?.vg) {
    ctx.err(`rmdev: ${d.name} is in use by volume group ${pv.vg}.\n`);
    return 1;
  }
  if (p.flags.has('d')) {
    st.os.devices.splice(st.os.devices.indexOf(d), 1);
    if (pv) st.os.pvs.splice(st.os.pvs.indexOf(pv), 1);
    // 하드웨어는 그대로 있으므로 cfgmgr 이 다시 찾아 구성한다.
    if (d.cls === 'disk') (st.os.hwGone ??= []).push({ dev: d, pv });
    ctx.out(`${d.name} deleted\n`);
  } else {
    d.state = 'Defined';
    ctx.out(`${d.name} Defined\n`);
  }
  return 0;
}

export function lscfg(ctx, args) {
  const p = getopt(args, 'vp', 'l');
  if (p.bad) return badFlag(ctx, 'lscfg', p, 'lscfg [-v] [-p] [-l Name]');
  const o = ctx.state.os;
  const loc = (d) => `U9009.22A.${MACHINE_SN}-V5-C${2 + o.devices.indexOf(d) % 7}-T1`;
  if (p.vals.l) {
    const d = devOf(ctx.state, p.vals.l);
    if (!d) {
      ctx.err(`lscfg: 0514-519 The following device was not found in the customized\n\tdevice configuration database:\n\t${p.vals.l}\n`);
      return 1;
    }
    const mark = d.state === 'Available' ? '' : '-';
    ctx.out(`  ${pad(d.name, 16)} ${pad(loc(d), 46)}${d.desc}${mark}\n`);
    if (p.flags.has('v')) {
      const extra = d.cls === 'adapter' && d.name === 'ent0' ? [`        Network Address.............${o.ifs.en0.mac.replaceAll(':', '').toUpperCase()}`, `        Displayable Message.........${d.desc}`, `        Hardware Location Code......${loc(d)}`, '', '  PLATFORM SPECIFIC', '', '  Name:  l-lan', '  Node:  l-lan@30000003', '  Device Type:  network', `    Physical Location: ${loc(d)}`] : d.cls === 'disk' ? [`        Hardware Location Code......${loc(d)}`, '', '  PLATFORM SPECIFIC', '', '  Name:  disk', '  Node:  disk@8100000000000000', '  Device Type:  block'] : [];
      if (extra.length) ctx.out('\n' + extra.join('\n') + '\n\n');
    }
    return 0;
  }
  if (p.flags.has('v')) {
    ctx.err('lscfg: -v 만으로는 시뮬레이터가 지원하지 않습니다. -l 장치명과 함께 쓰세요\n');
    return 2;
  }
  const lines = ['INSTALLED RESOURCE LIST', '', 'The following resources are installed on the machine.', '+/- = Added or deleted from Resource List.', '*   = Diagnostic support not available.', '', '  Model Architecture: chrp', '  Model Implementation: Multiple Processor, PCI Bus', ''];
  for (const d of o.devices.filter((x) => ['sys', 'planar', 'bus', 'adapter', 'processor', 'memory', 'disk', 'cdrom', 'tty'].includes(x.cls))) lines.push(`${d.state === 'Available' ? '+' : '-'} ${pad(d.name, 20)}${pad('', 52)}${d.desc}`);
  ctx.out(lines.join('\n') + '\n');
  return 0;
}

export function cfgmgr(ctx, args) {
  const p = getopt(args, 'vsS', 'ldi');
  if (p.bad) return badFlag(ctx, 'cfgmgr', p, 'cfgmgr [-f | -s] [-n] [-v] [-i Device] [-l Name] [-p Phase]');
  const o = ctx.state.os;
  for (const d of o.devices) if (d.state === 'Defined' && d.cls === 'disk') d.state = 'Available';
  for (const g of o.hwGone ?? []) {
    o.devices.push({ ...g.dev, state: 'Available' });
    if (g.pv) o.pvs.push({ ...g.pv, vg: null, pvid: 'none' });
  }
  o.hwGone = [];
  return 0;
}

// ---- 오류 로그 ----

const TYPE_WORD = { P: 'PERM', T: 'TEMP', U: 'UNKN', I: 'INFO', N: 'PEND' };
const LABELS = { '9DBCFDEE': 'ERRLOG_ON', '2BFA76F6': 'REBOOT_ID', A924A5FC: 'CORE_DUMP', AA8AB241: 'OPMSG' };

export function errpt(ctx, args) {
  const p = getopt(args, 'aAJKq', 'sedTNj');
  if (p.bad) return badFlag(ctx, 'errpt', p, 'errpt [-a] [-A] [-s StartDate] [-e EndDate] [-d ErrorClassList] [-T ErrorTypeList] [-N ResourceNameList] [-j ErrorID[,ErrorID]]');
  const st = ctx.state;
  const tz = st.tz;
  let list = [...st.os.errlog].sort((a, b) => b.when - a.when || b.seq - a.seq);
  const v = p.vals;
  if (v.s) list = list.filter((e) => key(ts(e.when, tz)) >= key(v.s.padEnd(10, '0')));
  if (v.e) list = list.filter((e) => key(ts(e.when, tz)) <= key(v.e.padEnd(10, '0')));
  if (v.d) list = list.filter((e) => v.d.split(',').includes(e.c));
  if (v.T) list = list.filter((e) => v.T.split(',').some((t) => TYPE_WORD[e.t] === t));
  if (v.N) list = list.filter((e) => v.N.split(',').includes(e.res));
  if (v.j) list = list.filter((e) => v.j.split(',').includes(e.id));
  if (!list.length) return 0;
  if (p.flags.has('a') || p.flags.has('A')) {
    for (const e of list) {
      ctx.out('---------------------------------------------------------------------------\n');
      ctx.out(`LABEL:          ${LABELS[e.id] ?? e.id}\nIDENTIFIER:     ${e.id}\n\n`);
      if (p.flags.has('A')) {
        ctx.out(`Date/Time:       ${dateLine(e.when, tz, ctx.profile.tzAbbr).replace(/ KST \d+$/, '')}\nType:            ${TYPE_WORD[e.t]}\nResource Name:   ${e.res}\n\nDescription\n${e.desc}\n\n`);
        continue;
      }
      ctx.out(`Date/Time:       ${dateLine(e.when, tz, ctx.profile.tzAbbr)}\nSequence Number: ${e.seq}\nMachine Id:      ${SERIAL}\nNode Id:         ${st.hostname}\nClass:           ${e.c}\nType:            ${TYPE_WORD[e.t]}\nWPAR:            Global\nResource Name:   ${e.res}\nResource Class:  NONE\nResource Type:   NONE\nLocation:        \n\nDescription\n${e.desc}\n\n`);
      if (e.msg !== undefined) ctx.out(`User Causes\nERRLOGGER COMMAND\n\n\tRecommended Actions\n\tREVIEW DETAILED DATA\n\nDetail Data\nMESSAGE FROM ERRLOGGER COMMAND\n${e.msg}\n`);
    }
    return 0;
  }
  ctx.out('IDENTIFIER TIMESTAMP  T C RESOURCE_NAME  DESCRIPTION\n');
  for (const e of list) ctx.out(`${pad(e.id, 10)} ${ts(e.when, tz)} ${e.t} ${e.c} ${pad(e.res, 14)} ${e.desc}\n`);
  return 0;
}

// MMDDhhmmYY를 YYMMDDhhmm로 바꿔 문자열 비교가 시간순이 되게 한다.
const key = (t) => t.slice(8) + t.slice(0, 8);

export function errclear(ctx, args) {
  const p = getopt(args, 'J', 'dNjT');
  if (p.bad) return badFlag(ctx, 'errclear', p, 'errclear [-d ErrorClassList] [-N ResourceNameList] [-j ID] Days');
  const days = Number(p.rest[0]);
  if (!p.rest.length || !Number.isFinite(days)) return usage(ctx, 'errclear [-d ErrorClassList] [-N ResourceNameList] [-j ID] Days');
  const limit = ctx.vfs.now() - days * 86400000;
  const o = ctx.state.os;
  o.errlog = o.errlog.filter((e) => {
    const match = (!p.vals.d || p.vals.d.split(',').includes(e.c)) && (!p.vals.N || p.vals.N.split(',').includes(e.res)) && (!p.vals.j || p.vals.j.split(',').includes(e.id));
    return !(match && e.when <= limit);
  });
  return 0;
}

export function errlogger(ctx, args) {
  if (!args.length) return usage(ctx, 'errlogger "Message"');
  const o = ctx.state.os;
  o.errlog.push({ id: 'AA8AB241', t: 'T', c: 'O', res: 'OPERATOR', desc: 'OPERATOR NOTIFICATION', when: ctx.vfs.now(), seq: o.errSeq++, msg: args.join(' ') });
  return 0;
}

// ---- 부팅, 페이징 ----

export function bootinfo(ctx, args) {
  const p = getopt(args, 'bKkpryzTMs', 'c');
  if (p.bad) return badFlag(ctx, 'bootinfo', p, 'bootinfo -b | -K | -p | -r | -y | -z | -T');
  const o = ctx.state.os;
  const first = [...p.flags][0];
  const map = { b: o.bootlist[0], K: '64', y: '64', r: String(o.mem * 1024), p: 'chrp', T: 'chrp', z: '1' };
  if (!first || !(first in map)) return usage(ctx, 'bootinfo -b | -K | -p | -r | -y | -z | -T');
  ctx.out(map[first] + '\n');
  return 0;
}

export function bootlist(ctx, args) {
  const p = getopt(args, 'o', 'm');
  if (p.bad || !p.vals.m) return usage(ctx, 'bootlist -m Mode [-o] [Device ...]');
  const o = ctx.state.os;
  if (p.flags.has('o')) {
    ctx.out(o.bootlist.map((d) => `${d} blv=hd5 pathid=0`).join('\n') + '\n');
    return 0;
  }
  for (const d of p.rest) {
    if (!devOf(ctx.state, d) || !pvOf(ctx.state, d)) {
      ctx.err(`bootlist: Invalid device ${d}.\n`);
      return 1;
    }
  }
  o.bootlist = p.rest;
  return 0;
}

export function lsps(ctx, args) {
  const p = getopt(args, 'asc', 't');
  if (p.bad) return badFlag(ctx, 'lsps', p, 'lsps [-c | -l] {-a | -s | PagingSpace ...}');
  const st = ctx.state;
  const spaces = st.os.lvs.filter((l) => l.type === 'paging');
  const row = (l) => {
    const mb = lvMB(st, l);
    return { l, mb, pct: Math.max(1, Math.round((l.usedMB / mb) * 100)), pv: Object.keys(l.alloc)[0] };
  };
  if (p.flags.has('s')) {
    const t = spaces.map(row);
    const total = t.reduce((a, r) => a + r.mb, 0);
    const used = t.reduce((a, r) => a + r.l.usedMB, 0);
    ctx.out(`Total Paging Space   Percent Used\n${lpad(total + 'MB', 12)}               ${Math.max(1, Math.round((used / total) * 100))}%\n`);
    return 0;
  }
  const pick = p.flags.has('a') ? spaces : spaces.filter((l) => p.rest.includes(l.name));
  if (!p.flags.has('a') && !p.rest.length) return usage(ctx, 'lsps [-c | -l] {-a | -s | PagingSpace ...}');
  const bad = p.rest.find((r) => !spaces.some((l) => l.name === r));
  if (bad && !p.flags.has('a')) {
    ctx.err(`lsps: Paging space ${bad} does not exist.\n`);
    return 1;
  }
  ctx.out('Page Space      Physical Volume   Volume Group    Size %Used Active  Auto  Type Chksum\n');
  for (const l of pick) {
    const r = row(l);
    ctx.out(`${pad(l.name, 16)}${pad(r.pv, 18)}${pad(l.vg, 10)}${lpad(r.mb + 'MB', 6)}${lpad(r.pct, 6)}${lpad('yes', 7)}${lpad('yes', 6)}${lpad('lv', 5)}${lpad('0', 7)}\n`);
  }
  return 0;
}

// ---- smit, cron ----

const FASTPATH = {
  mkuser: 'mkuser [속성=값 ...] 사용자명',
  chuser: 'chuser 속성=값 사용자명',
  rmuser: 'rmuser [-p] 사용자명',
  user: 'lsuser ALL / mkuser / chuser / rmuser',
  mkgroup: 'mkgroup [속성=값 ...] 그룹명',
  mkvg: 'mkvg -y VG이름 hdiskN',
  extendvg: 'extendvg VG이름 hdiskN',
  mklv: 'mklv -y LV이름 -t jfs2 VG이름 LP수',
  crfs: 'crfs -v jfs2 -g VG이름 -m 마운트위치 -a size=크기',
  jfs2: 'crfs -v jfs2 -g VG이름 -m 마운트위치 -a size=크기',
  chfs: 'chfs -a size=+크기 마운트위치',
  tcpip: 'mktcpip 또는 chdev -l en0 -a netaddr=주소 -a netmask=마스크 -a state=up',
  mktcpip: 'mktcpip -h 호스트 -a 주소 -m 마스크 -i en0',
  install_latest: 'installp -aXYgd 장치또는디렉터리 fileset',
  update_all: 'install_all_updates -d 장치또는디렉터리 -Y',
  commit: 'installp -c all',
  reject: 'installp -r fileset',
  remove: 'installp -u fileset',
  reboot: 'shutdown -Fr',
  rpm: 'rpm -qa / dnf install 패키지',
  savevg: 'savevg -f 파일 VG이름',
  installp: 'installp -aXYgd 장치또는디렉터리 fileset',
  errpt: 'errpt [-a]',
  mksysb: 'mksysb -i 파일',
  dev: 'lsdev -C / cfgmgr',
};

const smitCmd = (name) => (ctx, args) => {
  if (!args.length) {
    ctx.out(`${name}: 이 시뮬레이터는 curses 메뉴 화면을 지원하지 않습니다.\n작업 이름(fast path)을 주면 같은 일을 하는 명령을 알려 줍니다. 예: ${name} mkuser\n`);
    return 0;
  }
  const fp = args[args.length - 1];
  if (!(fp in FASTPATH)) {
    ctx.err(`${name}: 알 수 없는 fast path: ${fp}\n`);
    return 1;
  }
  ctx.out(`${name} ${fp} 에 해당하는 명령: ${FASTPATH[fp]}\n`);
  return 0;
};
export const smitty = smitCmd('smitty');
export const smit = smitCmd('smit');

export function crontab(ctx, args) {
  const p = getopt(args, 'lre');
  if (p.bad) return badFlag(ctx, 'crontab', p, 'crontab [-e [UserName] | -l [UserName] | -r [UserName] | -v [UserName] | File]');
  const o = ctx.state.os;
  if (p.flags.has('l')) {
    if (o.cron === null) {
      ctx.err('crontab: 0481-103 Cannot open a file in the /var/spool/cron/crontabs directory.\n');
      return 1;
    }
    ctx.out(o.cron);
    return 0;
  }
  if (p.flags.has('r')) {
    o.cron = null;
    ctx.vfs.remove('/var/spool/cron/crontabs/root', '/');
    return 0;
  }
  if (p.flags.has('e')) {
    ctx.err('crontab: -e 는 편집기가 필요해 시뮬레이터가 지원하지 않습니다. crontab 파일 형식으로 저장한 뒤 crontab 파일명 으로 등록하세요\n');
    return 2;
  }
  if (p.rest.length === 1) {
    const n = ctx.vfs.stat(p.rest[0], ctx.state.cwd);
    if (!n || n.type !== 'f') {
      ctx.err(`crontab: ${p.rest[0]}: A file or directory in the path name does not exist.\n`);
      return 1;
    }
    o.cron = n.content;
    syncFiles(ctx.state, ctx.vfs);
    return 0;
  }
  return usage(ctx, 'crontab [-e [UserName] | -l [UserName] | -r [UserName] | -v [UserName] | File]');
}

export function bosboot(ctx, args) {
  const p = getopt(args, 'a', 'd');
  if (p.bad) return badFlag(ctx, 'bosboot', p, 'bosboot -a [-d Device]');
  if (!p.vals.d) return usage(ctx, 'bosboot -a [-d Device]');
  const name = p.vals.d.replace('/dev/', '');
  if (!pvOf(ctx.state, name)) {
    ctx.err(`bosboot: Invalid or no boot device specified!\n`);
    return 1;
  }
  ctx.out('\nbosboot: Boot image is 61984 512 byte blocks.\n');
  return 0;
}

