import { getopts, badOpt, pad, lpad } from './lib.js';
import { unsupported } from './sys.js';
import { createDataset, destroyDataset } from './zfs.js';

const zoneOf = (os, name) => os.zones.find((z) => z.name === name);

export async function zoneadm(ctx, args) {
  const os = ctx.state.os;
  const zname = args[0] === '-z' ? args[1] : null;
  const rest = args[0] === '-z' ? args.slice(2) : args;
  const sub = rest[0] ?? 'list';
  const sargs = rest.slice(1);
  if (sub === 'list') {
    const p = getopts(sargs, 'civp');
    if (p.bad) return badOpt(ctx, 'zoneadm list', 'zoneadm list [-cipv]', p.bad);
    let list = os.zones;
    if (zname) {
      list = list.filter((z) => z.name === zname);
      if (!list.length) {
        ctx.err(`zoneadm: ${zname}: No such zone configured\n`);
        return 1;
      }
    } else if (!p.flags.has('c') && !p.flags.has('i')) list = list.filter((z) => z.status === 'running');
    else if (p.flags.has('i') && !p.flags.has('c')) list = list.filter((z) => z.status !== 'configured');
    if (p.flags.has('p')) {
      for (const z of list) ctx.out(`${z.id}:${z.name}:${z.status}:${z.path}::${z.brand}:${z.ip}:\n`);
      return 0;
    }
    if (p.flags.has('v')) {
      ctx.out(`${lpad('ID', 4)} ${pad('NAME', 16)} ${pad('STATUS', 12)} ${pad('PATH', 28)} ${pad('BRAND', 10)} IP\n`);
      for (const z of list) ctx.out(`${lpad(z.id, 4)} ${pad(z.name, 16)} ${pad(z.status, 12)} ${pad(z.path, 28)} ${pad(z.brand, 10)} ${z.ip}\n`);
      return 0;
    }
    for (const z of list) ctx.out(z.name + '\n');
    return 0;
  }
  if (ctx.state.user !== 'root') {
    ctx.err('zoneadm: must be root\n');
    return 1;
  }
  if (!zname) {
    ctx.err(`zoneadm: no zone specified (-z 옵션 필요)\n`);
    return 1;
  }
  const z = zoneOf(os, zname);
  if (!z || z.name === 'global') {
    ctx.err(z ? `zoneadm: zone 'global': ${sub} 는 전역 존에 할 수 없습니다\n` : `zoneadm: ${zname}: No such zone configured\n`);
    return 1;
  }
  const need = (...states) => {
    if (states.includes(z.status)) return true;
    ctx.err(`zoneadm: zone '${z.name}': must be in ${states.map((s) => `'${s}'`).join(' or ')} state, but is '${z.status}'\n`);
    return false;
  };
  const nextId = () => 1 + Math.max(0, ...os.zones.filter((x) => typeof x.id === 'number').map((x) => x.id));
  switch (sub) {
    case 'install':
      if (!need('configured')) return 1;
      createDataset(ctx, 'rpool/VARSHARE/zones', {});
      createDataset(ctx, `rpool/VARSHARE/zones/${z.name}`, { mountpoint: z.path });
      ctx.vfs.mkdirp(`${z.path}/root`, '/', { owner: 'root', group: 'root' });
      ctx.out(`The following ZFS file system(s) have been created:\n    rpool/VARSHARE/zones/${z.name}\nProgress being logged to /var/log/zones/zoneadm.${'20261216T093000Z'}.${z.name}.install\n       Image: Preparing at ${z.path}/root.\n\n Install Log: /system/volatile/install.${z.name}/install_log\n AI Manifest: /tmp/manifest.xml\n  Zonename: ${z.name}\nInstallation: Starting ...\n\n        Creating IPS image\nStartup linked: 1/1 done\n        Installing packages from:\n            solaris\n                origin:  ${os.pkg.publishers[0].origin}\n\nDOWNLOAD                                PKGS         FILES    XFER (MB)   SPEED\nCompleted                            ${pad('292/292', 13)}${pad('46232/46232', 12)}${pad('330.9/330.9', 12)} 7.4M/s\n\nPHASE                                          ITEMS\nInstalling new actions                   ${pad('64287/64287', 12)}\nUpdating package state database                 Done\nUpdating package cache                           0/0\nUpdating image state                            Done\nCreating fast lookup database                   Done\nUpdating package cache                           2/2\nInstallation: Succeeded\n`);
      z.status = 'installed';
      return 0;
    case 'boot':
      if (!need('installed', 'ready')) return 1;
      z.status = 'running';
      z.id = nextId();
      return 0;
    case 'ready':
      if (!need('installed')) return 1;
      z.status = 'ready';
      z.id = nextId();
      return 0;
    case 'halt':
      if (!need('running', 'ready')) return 1;
      z.status = 'installed';
      z.id = '-';
      return 0;
    case 'reboot':
      if (!need('running')) return 1;
      z.id = nextId();
      return 0;
    case 'shutdown':
      if (!need('running')) return 1;
      z.status = 'installed';
      z.id = '-';
      return 0;
    case 'uninstall': {
      if (!need('installed')) return 1;
      if (!sargs.includes('-F')) {
        const a = await ctx.ask(`Are you sure you want to uninstall zone ${z.name} (y/[n])? `);
        if (!/^y/i.test(a)) return 1;
      }
      z.status = 'configured';
      destroyDataset(ctx, `rpool/VARSHARE/zones/${z.name}`);
      return 0;
    }
    case 'clone': {
      if (!need('configured')) return 1;
      const src = zoneOf(os, sargs.filter((x) => !x.startsWith('-')).pop());
      if (!src || src.status !== 'installed') {
        ctx.err(`zoneadm: 복제 원본 존은 installed 상태여야 합니다\n`);
        return 1;
      }
      createDataset(ctx, 'rpool/VARSHARE/zones', {});
      createDataset(ctx, `rpool/VARSHARE/zones/${z.name}`, { mountpoint: z.path });
      ctx.vfs.mkdirp(`${z.path}/root`, '/', { owner: 'root', group: 'root' });
      z.status = 'installed';
      ctx.out(`The following ZFS file system(s) have been created:\n    rpool/VARSHARE/zones/${z.name}\nCloning zone ${src.name} ... Done.\n`);
      return 0;
    }
    case 'verify':
      return 0;
    default:
      return unsupported(ctx, 'zoneadm', `하위 명령 ${sub}`);
  }
}

function zoneInfo(z) {
  const c = z.cfg;
  const lines = [`zonename: ${z.name}`, `zonepath: ${c.zonepath ?? ''}`, `brand: ${z.brand}`, `autoboot: ${c.autoboot ?? 'false'}`, 'autoshutdown: shutdown', 'bootargs:', 'file-mac-profile:', 'pool:', 'limitpriv:', 'scheduling-class:', `ip-type: ${c['ip-type'] ?? 'exclusive'}`, 'hostid:', 'tenant:', 'fs-allowed:'];
  for (const n of c.nets ?? []) lines.push('net:', `\taddress: ${n.address ?? ''}`, `\tphysical: ${n.physical ?? ''}`);
  if (!(c.nets ?? []).length && (c['ip-type'] ?? 'exclusive') === 'exclusive') lines.push('anet:', '\tlinkname: net0', '\tlower-link: auto', '\tallowed-address not specified');
  return lines.join('\n') + '\n';
}

export function zonecfg(ctx, args) {
  const os = ctx.state.os;
  if (args[0] !== '-z' || !args[1]) {
    ctx.err('usage:\tzonecfg -z zonename [-f cmd_file | subcommand]\n');
    return 1;
  }
  const name = args[1];
  const cmdText = args.slice(2).join(' ');
  if (!cmdText) {
    ctx.err('zonecfg: 대화형 모드는 이 시뮬레이터에서 지원하지 않습니다. 명령을 따옴표로 함께 입력하세요 (예: zonecfg -z z2 "create; set zonepath=/system/zones/z2")\n');
    return 1;
  }
  if (ctx.state.user !== 'root') {
    ctx.err('zonecfg: must be root\n');
    return 1;
  }
  let z = zoneOf(os, name);
  let block = null;
  for (const raw of cmdText.split(';').map((x) => x.trim()).filter(Boolean)) {
    const [cmd, ...a] = raw.split(/\s+/);
    if (cmd === 'create') {
      if (z) {
        ctx.err(`${name}: Zone already exists\nUse 'delete' to remove it or 'info' to examine it.\n`);
        return 1;
      }
      z = { id: '-', name, status: 'configured', path: `/system/zones/${name}`, brand: 'solaris', ip: 'excl', cfg: { zonepath: `/system/zones/${name}`, brand: 'solaris', 'ip-type': 'exclusive', autoboot: 'false' } };
      os.zones.push(z);
      continue;
    }
    if (!z) {
      ctx.err(`${name}: No such zone configured\nUse 'create' to begin configuring a new zone.\n`);
      return 1;
    }
    if (cmd === 'set') {
      const [k, v] = a.join(' ').split('=').map((x) => x.trim());
      if (block) block[k] = v;
      else {
        if (z.status !== 'configured' && k === 'zonepath') {
          ctx.err('zonecfg: zonepath 는 configured 상태에서만 바꿀 수 있습니다\n');
          return 1;
        }
        z.cfg[k] = v;
        if (k === 'zonepath') z.path = v;
        if (k === 'ip-type') z.ip = v === 'shared' ? 'shared' : 'excl';
      }
    } else if (cmd === 'add') {
      if (a[0] !== 'net') {
        ctx.err(`zonecfg: add ${a[0] ?? ''} 는 이 시뮬레이터에서 지원하지 않습니다 (net 만 지원)\n`);
        return 1;
      }
      block = {};
    } else if (cmd === 'end') {
      if (block) (z.cfg.nets ??= []).push(block);
      block = null;
    } else if (cmd === 'info') ctx.out(zoneInfo(z));
    else if (cmd === 'export') ctx.out(`create -b\nset brand=${z.brand}\nset zonepath=${z.cfg.zonepath}\nset autoboot=${z.cfg.autoboot ?? 'false'}\nset ip-type=${z.cfg['ip-type'] ?? 'exclusive'}\n`);
    else if (cmd === 'delete') {
      if (z.status !== 'configured') {
        ctx.err(`zonecfg: zone '${name}' 은 configured 상태에서만 삭제할 수 있습니다\n`);
        return 1;
      }
      os.zones = os.zones.filter((x) => x !== z);
    } else if (['commit', 'verify', 'exit'].includes(cmd)) continue;
    else {
      ctx.err(`zonecfg: 하위 명령 '${cmd}' 는 이 시뮬레이터에서 지원하지 않습니다\n`);
      return 1;
    }
  }
  return 0;
}

export async function zlogin(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, 'CEQS', 'le');
  if (p.bad) return badOpt(ctx, 'zlogin', 'zlogin [-dEQ] [-e c] [-l user] zonename [command [args ...]]\n       zlogin -C [-dE] [-e c] zonename', p.bad, 1);
  const [name, ...cmd] = p.rest;
  if (!name) {
    ctx.err('usage: zlogin [-dEQ] [-e c] [-l user] zonename [command [args ...]]\n');
    return 1;
  }
  const z = zoneOf(os, name);
  if (!z) {
    ctx.err(`zlogin: ${name}: unknown zone\n`);
    return 1;
  }
  if (z.name === 'global') {
    ctx.err('zlogin: 전역 존에서는 사용할 수 없습니다\n');
    return 1;
  }
  if (z.status !== 'running') {
    ctx.err(`zlogin: zone '${name}' is not running\n`);
    return 1;
  }
  if (!cmd.length) {
    ctx.out(`[Connected to zone '${name}' pts/2]\nOracle Solaris 11.4\n(시뮬레이터: 존 안의 대화형 쉘은 지원하지 않아 바로 연결을 닫습니다)\n[Connection to zone '${name}' pts/2 closed]\n`);
    return 0;
  }
  const c = cmd[0];
  if (c === 'hostname' || c === 'zonename') ctx.out(name + '\n');
  else if (c === 'whoami') ctx.out('root\n');
  else if (c === 'uname') ctx.out(cmd.includes('-a') ? `SunOS ${name} 5.11 ${ctx.profile.uname.version} sun4v sparc sun4v\n` : 'SunOS\n');
  else {
    ctx.err(`zlogin: 존 안에서 '${c}' 는 시뮬레이션되지 않습니다 (hostname, zonename, whoami, uname 만 지원)\n`);
    return 1;
  }
  return 0;
}
