// 상태를 거의 쓰지 않는 보조 명령과 ODM 조회
import { getopt, badFlag, usage } from './lib.js';
import { devAttrList } from './state.js';

export function basename(ctx, args) {
  if (!args.length) return usage(ctx, 'basename String [Suffix]');
  let base = args[0].replace(/\/+$/, '');
  base = base === '' ? (args[0].startsWith('/') ? '/' : '') : base.slice(base.lastIndexOf('/') + 1);
  const suf = args[1];
  if (suf && base !== suf && base.endsWith(suf)) base = base.slice(0, -suf.length);
  ctx.out(base + '\n');
  return 0;
}

export function dirname(ctx, args) {
  if (args.length !== 1) return usage(ctx, 'dirname String');
  const s = args[0].replace(/\/+$/, '');
  if (s === '') ctx.out(args[0].startsWith('/') ? '/\n' : '.\n');
  else {
    const i = s.lastIndexOf('/');
    ctx.out((i < 0 ? '.' : i === 0 ? '/' : s.slice(0, i).replace(/\/+$/, '') || '/') + '\n');
  }
  return 0;
}

export const trueCmd = () => 0;
export const falseCmd = () => 1;

export function tty(ctx, args) {
  const p = getopt(args, 's');
  if (p.bad) return badFlag(ctx, 'tty', p, 'tty [-s]');
  if (!ctx.isTty) {
    if (!p.flags.has('s')) ctx.out('not a tty\n');
    return 1;
  }
  if (!p.flags.has('s')) ctx.out('/dev/pts/0\n');
  return 0;
}

export function logname(ctx) {
  ctx.out(ctx.state.user + '\n');
  return 0;
}

export function getconf(ctx, args) {
  if (!args.length) return usage(ctx, 'getconf [-v Specification] SystemVariable | getconf [-v Specification] PathVariable PathName');
  const o = ctx.state.os;
  const table = {
    KERNEL_BITMODE: '64',
    HARDWARE_BITMODE: '64',
    LONG_BIT: '64',
    WORD_BIT: '32',
    PAGESIZE: '4096',
    PAGE_SIZE: '4096',
    _NPROCESSORS_CONF: String(o.ncpu * o.smt),
    _NPROCESSORS_ONLN: String(o.ncpu * o.smt),
    ARG_MAX: '1048576',
    CHILD_MAX: '128',
    OPEN_MAX: '32767',
    PATH: '/usr/bin',
    _POSIX_VERSION: '200112',
  };
  const v = table[args[0]];
  if (v === undefined) {
    ctx.err(`getconf: Invalid argument (${args[0]})\n`);
    return 2;
  }
  ctx.out(v + '\n');
  return 0;
}

export function lsvgfs(ctx, args) {
  if (!args.length) return usage(ctx, 'lsvgfs VolumeGroup ...');
  const st = ctx.state;
  let status = 0;
  for (const name of args) {
    const vg = st.os.vgs.find((v) => v.name === name);
    if (!vg) {
      ctx.err(`0516-306 lsvgfs: Unable to find volume group ${name} in the Device Configuration Database.\n`);
      status = 1;
      continue;
    }
    const lvNames = new Set(st.os.lvs.filter((l) => l.vg === vg.name).map((l) => l.name));
    for (const f of st.os.fss) if (lvNames.has(f.lv)) ctx.out(f.mount + '\n');
  }
  return status;
}

// ODM 조회는 장치(CuDv)와 속성(CuAt)만 흉내 낸다. 필드 값은 추정이다.
function stanza(cls, fields) {
  return `${cls}:\n` + fields.map(([k, v]) => `\t${k} = ${typeof v === 'number' ? v : `"${v}"`}\n`).join('') + '\n';
}

export function odmget(ctx, args) {
  const p = getopt(args, '', 'q');
  if (p.bad) return badFlag(ctx, 'odmget', p, 'odmget [-q Criteria] ObjectClass ...');
  if (!p.rest.length) return usage(ctx, 'odmget [-q Criteria] ObjectClass ...');
  const m = p.vals.q === undefined ? null : /^\s*name\s*=\s*"?([\w.-]+)"?\s*$/.exec(p.vals.q);
  if (p.vals.q !== undefined && !m) {
    ctx.err('odmget: 이 조건식은 시뮬레이터가 아직 지원하지 않습니다(name=장치이름 만 가능)\n');
    return 2;
  }
  const st = ctx.state;
  const devs = st.os.devices.filter((d) => !m || d.name === m[1]);
  let status = 0;
  for (const cls of p.rest) {
    if (cls === 'CuDv') {
      for (const d of devs) ctx.out(stanza('CuDv', [['name', d.name], ['status', d.state === 'Available' ? 1 : 0], ['chgstatus', 2], ['ddins', ''], ['location', d.loc], ['parent', ''], ['connwhere', ''], ['PdDvLn', `${d.cls}/${d.sub}/${d.type}`]]));
    } else if (cls === 'CuAt') {
      for (const d of devs) for (const a of devAttrList(st, d)) ctx.out(stanza('CuAt', [['name', d.name], ['attribute', a.attr], ['value', a.value], ['type', 'R'], ['generic', a.user === 'True' ? 'D' : ''], ['rep', 's'], ['nls_index', 0]]));
    } else {
      ctx.err(`odmget: 0518-507 Cannot open the ${cls} object class (이 클래스는 시뮬레이터가 지원하지 않습니다).\n`);
      status = 1;
    }
  }
  return status;
}

export function lsparent(ctx, args) {
  const p = getopt(args, 'CP', 'lkfF');
  if (p.bad) return badFlag(ctx, 'lsparent', p, 'lsparent {-C | -P} [-l Name] [-k Connection]');
  if (!p.flags.has('C') && !p.flags.has('P')) return usage(ctx, 'lsparent {-C | -P} [-l Name] [-k Connection]');
  if (p.vals.l === undefined) {
    ctx.err('lsparent: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다(-l 필요)\n');
    return 2;
  }
  const d = ctx.state.os.devices.find((x) => x.name === p.vals.l);
  if (!d) {
    ctx.err(`lsparent: 0514-519 The following device was not found in the customized device configuration database:\n        ${p.vals.l}\n`);
    return 1;
  }
  const parents = { disk: 'vscsi0', cdrom: 'vscsi0', adapter: 'vio0', if: 'ent0' };
  ctx.out((parents[d.cls] ?? 'sysplanar0') + '\n');
  return 0;
}
