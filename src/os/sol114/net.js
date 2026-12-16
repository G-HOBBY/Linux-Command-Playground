import { getopts, badOpt, pad, lpad, table } from './lib.js';
import { unsupported } from './sys.js';

const PORTS = {
  'svc:/network/ssh:default': [['tcp', 22]],
  'svc:/network/rpc/bind:default': [['tcp', 111], ['udp', 111]],
  'svc:/network/http:apache24': [['tcp', 80]],
  'svc:/network/nfs/server:default': [['tcp', 2049]],
  'svc:/network/ftp:default': [['tcp', 21]],
  'svc:/network/telnet:default': [['tcp', 23]],
  'svc:/network/smtp:sendmail': [['tcp', 25]],
  'svc:/network/ntp:default': [['udp', 123]],
  'svc:/application/management/net-snmp:default': [['udp', 161]],
};

export function listeningPorts(os) {
  const out = [];
  for (const [f, list] of Object.entries(PORTS)) {
    const s = os.services[f];
    if (s && s.state === 'online') for (const [proto, port] of list) out.push({ proto, port });
  }
  return out.sort((a, b) => a.port - b.port);
}

const ipToInt = (ip) => ip.split('.').reduce((a, x) => a * 256 + Number(x), 0);
const maskOf = (len) => (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0);
const intToIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
const hexMask = (len) => maskOf(len).toString(16).padStart(8, '0');

function v4Addrs(os) {
  return os.addrs.filter((a) => a.obj.includes('/v4') && a.addr.includes('.')).map((a) => {
    const [ip, len] = a.addr.split('/');
    return { ...a, ip, len: Number(len ?? 24), iface: a.obj.split('/')[0] };
  });
}

function isDown(os, iface) {
  return os.ifdown?.includes(iface);
}

function ifFlags(os, iface, dhcp) {
  if (iface === 'lo0') return '2001000849<UP,LOOPBACK,RUNNING,MULTICAST,IPv4,VIRTUAL>';
  return isDown(os, iface) ? '1000842<BROADCAST,MULTICAST,IPv4>' : dhcp ? '1004843<UP,BROADCAST,RUNNING,MULTICAST,DHCP,IPv4>' : '1000843<UP,BROADCAST,RUNNING,MULTICAST,IPv4>';
}

function ifconfigShow(ctx, name) {
  const os = ctx.state.os;
  const idx = os.ifs.indexOf(name) + 1;
  const link = os.links.find((l) => l.name === name);
  const as = v4Addrs(os).filter((a) => a.iface === name);
  const dhcp = as.some((a) => a.type === 'dhcp');
  ctx.out(`${name}: flags=${ifFlags(os, name, dhcp)} mtu ${name === 'lo0' ? 8232 : link?.mtu ?? 1500} index ${idx}\n`);
  for (const a of as) {
    const bc = name === 'lo0' ? '' : ` broadcast ${intToIp((ipToInt(a.ip) | (~maskOf(a.len) >>> 0)) >>> 0)}`;
    ctx.out(`        inet ${a.ip} netmask ${hexMask(a.len)}${bc}\n`);
  }
  if (link) ctx.out(`        ether ${link.mac}\n`);
}

export function ifconfig(ctx, args) {
  const os = ctx.state.os;
  const [first, ...rest] = args;
  if (!first) {
    ctx.err('usage: ifconfig <interface> | -a[ 4 | 6 | D ][ u | d ]\n');
    return 1;
  }
  if (/^-a[46Dud]*$/.test(first) || first === '-a') {
    for (const n of os.ifs) ifconfigShow(ctx, n);
    if (!first.includes('4')) ctx.out(`lo0: flags=2002000849<UP,LOOPBACK,RUNNING,MULTICAST,IPv6,VIRTUAL> mtu 8252 index 1\n        inet6 ::1/128\n`);
    return 0;
  }
  if (first.startsWith('-')) return unsupported(ctx, 'ifconfig', first);
  if (!os.ifs.includes(first) && rest[0] !== 'plumb') {
    ctx.err(`ifconfig: status: SIOCGLIFFLAGS: ${first}: no such interface\n`);
    return 1;
  }
  if (!rest.length) {
    ifconfigShow(ctx, first);
    return 0;
  }
  if (ctx.state.user !== 'root') {
    ctx.err('ifconfig: setifflags: SIOCSLIFFLAGS: Permission denied\n');
    return 1;
  }
  let i = 0;
  let addr = null;
  let mask = 24;
  while (i < rest.length) {
    const t = rest[i++];
    if (t === 'plumb') {
      if (!os.links.some((l) => l.name === first)) {
        ctx.err(`ifconfig: plumb: SIOCSLIFNAME: ${first}: no such interface\n`);
        return 1;
      }
      if (!os.ifs.includes(first)) os.ifs.push(first);
    } else if (t === 'unplumb') {
      os.ifs = os.ifs.filter((x) => x !== first);
      os.addrs = os.addrs.filter((a) => !a.obj.startsWith(first + '/'));
    } else if (t === 'up') os.ifdown = (os.ifdown ?? []).filter((x) => x !== first);
    else if (t === 'down') os.ifdown = [...new Set([...(os.ifdown ?? []), first])];
    else if (t === 'netmask') {
      const m = rest[i++] ?? '';
      const bits = /^[0-9a-f]{8}$/i.test(m) ? parseInt(m, 16).toString(2).replace(/0/g, '').length : m.includes('.') ? ipToInt(m).toString(2).replace(/0/g, '').length : NaN;
      if (Number.isNaN(bits)) {
        ctx.err(`ifconfig: ${m}: bad address\n`);
        return 1;
      }
      mask = bits;
    } else if (/^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(t)) {
      const [ip, len] = t.split('/');
      addr = ip;
      if (len) mask = Number(len);
    } else if (['broadcast', '+', 'mtu', 'metric'].includes(t)) i += t === 'broadcast' || t === 'mtu' || t === 'metric' ? 1 : 0;
    else {
      ctx.err(`ifconfig: ${t}: bad address\n`);
      return 1;
    }
  }
  if (addr) {
    os.addrs = os.addrs.filter((a) => !(a.obj === `${first}/v4` && a.type === 'static'));
    os.addrs.push({ obj: `${first}/v4`, type: 'static', state: 'ok', addr: `${addr}/${mask}` });
  }
  return 0;
}

const ipadmUsage = 'usage: ipadm <subcommand> <args> ...\nipadm show-if [-p] [-o <field>,...] [<ifname>]\nipadm show-addr [-p] [-o <field>,...] [<addrobj>]\nipadm create-ip [-t] <ifname>\nipadm create-addr [-t] -T static -a <addr> <addrobj>\nipadm delete-addr [-t] <addrobj>\nipadm delete-ip [-t] <ifname>\n';

export function ipadm(ctx, args) {
  const os = ctx.state.os;
  const [sub = 'show-if', ...rest] = args;
  const priv = () => {
    if (ctx.state.user === 'root') return false;
    ctx.err('ipadm: Insufficient privileges\n');
    return true;
  };
  if (sub === 'show-if') {
    const p = getopts(rest, 'p', 'o');
    const rows = [['IFNAME', 'CLASS', 'STATE', 'ACTIVE', 'OVER']];
    for (const n of os.ifs) {
      if (p.rest[0] && p.rest[0] !== n) continue;
      rows.push([n, n === 'lo0' ? 'loopback' : 'ip', isDown(os, n) ? 'disabled' : 'ok', isDown(os, n) ? 'no' : 'yes', '--']);
    }
    if (p.rest[0] && rows.length === 1) {
      ctx.err(`ipadm: Could not get interface(s): Interface does not exist\n`);
      return 1;
    }
    ctx.out(table(rows, { gap: 1 }) + '\n');
    return 0;
  }
  if (sub === 'show-addr') {
    const p = getopts(rest, 'p', 'o');
    const list = os.addrs.filter((a) => !p.rest[0] || a.obj === p.rest[0] || a.obj.startsWith(p.rest[0] + '/'));
    if (p.rest[0] && !list.length) {
      ctx.err(`ipadm: Could not get address: Address object not found\n`);
      return 1;
    }
    ctx.out(table([['ADDROBJ', 'TYPE', 'STATE', 'ADDR'], ...list.map((a) => [a.obj, a.type, a.state, a.addr])], { gap: 1 }) + '\n');
    return 0;
  }
  if (sub === 'create-ip') {
    if (priv()) return 1;
    const name = rest.filter((x) => !x.startsWith('-')).pop();
    if (!name) {
      ctx.err(ipadmUsage);
      return 1;
    }
    if (!os.links.some((l) => l.name === name)) {
      ctx.err(`ipadm: cannot create interface ${name}: Interface does not exist\n`);
      return 1;
    }
    if (os.ifs.includes(name)) {
      ctx.err(`ipadm: cannot create interface ${name}: Interface already exists\n`);
      return 1;
    }
    os.ifs.push(name);
    return 0;
  }
  if (sub === 'create-addr') {
    if (priv()) return 1;
    const p = getopts(rest, 't', 'Taidn');
    const obj = p.rest[0];
    if (!obj || !obj.includes('/')) {
      ctx.err(ipadmUsage);
      return 1;
    }
    const [iface] = obj.split('/');
    if (!os.ifs.includes(iface)) {
      ctx.err(`ipadm: cannot create address: Interface does not exist\n`);
      return 1;
    }
    if (os.addrs.some((a) => a.obj === obj)) {
      ctx.err(`ipadm: cannot create address: Address object already exists\n`);
      return 1;
    }
    const type = p.vals.T ?? 'static';
    if (type === 'static') {
      if (!p.vals.a || !/^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(p.vals.a)) {
        ctx.err('ipadm: cannot create address: Invalid argument provided\n');
        return 1;
      }
      os.addrs.push({ obj, type, state: 'ok', addr: p.vals.a.includes('/') ? p.vals.a : `${p.vals.a}/24` });
    } else if (type === 'dhcp') os.addrs.push({ obj, type, state: 'ok', addr: '192.168.20.77/24' });
    else {
      ctx.err(`ipadm: cannot create address: ${type} 유형은 이 시뮬레이터에서 지원하지 않습니다\n`);
      return 1;
    }
    return 0;
  }
  if (sub === 'delete-addr') {
    if (priv()) return 1;
    const obj = rest.filter((x) => !x.startsWith('-')).pop();
    if (!os.addrs.some((a) => a.obj === obj)) {
      ctx.err('ipadm: Could not delete address: Address object not found\n');
      return 1;
    }
    os.addrs = os.addrs.filter((a) => a.obj !== obj);
    return 0;
  }
  if (sub === 'delete-ip') {
    if (priv()) return 1;
    const name = rest.filter((x) => !x.startsWith('-')).pop();
    if (!os.ifs.includes(name) || name === 'lo0') {
      ctx.err(`ipadm: cannot delete interface ${name ?? ''}: Interface does not exist\n`);
      return 1;
    }
    os.ifs = os.ifs.filter((x) => x !== name);
    os.addrs = os.addrs.filter((a) => !a.obj.startsWith(name + '/'));
    return 0;
  }
  if (sub === 'enable-if' || sub === 'disable-if') {
    if (priv()) return 1;
    const name = rest.filter((x) => !x.startsWith('-')).pop();
    if (!os.ifs.includes(name)) {
      ctx.err('ipadm: Could not change interface state: Interface does not exist\n');
      return 1;
    }
    os.ifdown = sub === 'disable-if' ? [...new Set([...(os.ifdown ?? []), name])] : (os.ifdown ?? []).filter((x) => x !== name);
    return 0;
  }
  if (sub === 'show-prop' || sub === 'set-prop') {
    if (sub === 'set-prop') {
      if (priv()) return 1;
      const p = getopts(rest, 't', 'p');
      const [k, v] = (p.vals.p ?? '').split('=');
      if (k !== 'forwarding' || !['on', 'off'].includes(v) || !['ipv4', 'ip'].includes(p.rest[0] ?? '')) return unsupported(ctx, 'ipadm', 'set-prop 은 -p forwarding=on|off ipv4');
      os.ipforward = v === 'on';
      return 0;
    }
    const cur = os.ipforward ? 'on' : 'off';
    ctx.out(`PROTO PROPERTY              PERM CURRENT      PERSISTENT   DEFAULT      POSSIBLE\nipv4  forwarding            rw   ${pad(cur, 12)}${pad(cur === 'on' ? 'on' : '--', 13)}${pad('off', 13)}on,off\n`);
    return 0;
  }
  ctx.err(`ipadm: unknown subcommand '${sub}'\n${ipadmUsage}`);
  return 1;
}

export function dladm(ctx, args) {
  const os = ctx.state.os;
  const [sub, ...rest] = args;
  if (!sub) {
    ctx.err('usage: dladm <subcommand> <args> ...\n');
    return 1;
  }
  const p = getopts(rest, 'pP', 'oltmc');
  if (sub === 'show-link') {
    const rows = [['LINK', 'CLASS', 'MTU', 'STATE', 'OVER']];
    for (const l of os.links) if (!p.rest[0] || p.rest[0] === l.name) rows.push([l.name, l.cls, l.mtu, l.state, l.over]);
    if (p.rest[0] && rows.length === 1) {
      ctx.err(`dladm: link ${p.rest[0]} not found\n`);
      return 1;
    }
    ctx.out(table(rows, { gap: 2 }) + '\n');
    return 0;
  }
  if (sub === 'show-phys') {
    const rows = [['LINK', 'MEDIA', 'STATE', 'SPEED', 'DUPLEX', 'DEVICE']];
    for (const l of os.links.filter((x) => x.cls === 'phys')) rows.push([l.name, l.media, l.state, l.speed, l.duplex, l.device]);
    ctx.out(table(rows, { gap: 2 }) + '\n');
    return 0;
  }
  if (sub === 'show-vnic') {
    const rows = [['LINK', 'OVER', 'SPEED', 'MACADDRESS', 'MACADDRTYPE', 'VIDS']];
    for (const l of os.links.filter((x) => x.cls === 'vnic')) rows.push([l.name, l.over, l.speed, l.mac, 'random', 0]);
    ctx.out(rows.length > 1 ? table(rows, { gap: 2 }) + '\n' : '');
    return 0;
  }
  if (sub === 'create-vnic') {
    if (ctx.state.user !== 'root') {
      ctx.err('dladm: Insufficient privileges\n');
      return 1;
    }
    const q = getopts(rest, 't', 'lm');
    const name = q.rest[0];
    if (!q.vals.l || !name) {
      ctx.err('usage: dladm create-vnic [-t] -l <link> [-m <value>] <vnic-link>\n');
      return 1;
    }
    if (!os.links.some((l) => l.name === q.vals.l && l.cls === 'phys')) {
      ctx.err(`dladm: invalid link name '${q.vals.l}'\n`);
      return 1;
    }
    if (os.links.some((l) => l.name === name)) {
      ctx.err(`dladm: vnic creation over ${q.vals.l} failed: object already exists\n`);
      return 1;
    }
    os.links.push({ name, cls: 'vnic', media: 'Ethernet', state: 'up', speed: 1000, duplex: 'full', device: '', mtu: 1500, mac: `2:8:20:${(os.links.length * 17).toString(16)}:5a:1${os.links.length}`, over: q.vals.l });
    return 0;
  }
  if (sub === 'delete-vnic') {
    if (ctx.state.user !== 'root') {
      ctx.err('dladm: Insufficient privileges\n');
      return 1;
    }
    const name = rest.filter((x) => !x.startsWith('-')).pop();
    const l = os.links.find((x) => x.name === name && x.cls === 'vnic');
    if (!l) {
      ctx.err(`dladm: vnic deletion failed: link ${name ?? ''} not found\n`);
      return 1;
    }
    os.links = os.links.filter((x) => x !== l);
    os.ifs = os.ifs.filter((x) => x !== name);
    os.addrs = os.addrs.filter((a) => !a.obj.startsWith(name + '/'));
    return 0;
  }
  if (sub === 'show-aggr') {
    const rows = [['LINK', 'MODE', 'POLICY', 'ADDRPOLICY', 'LACPACTIVITY', 'LACPTIMER', 'FLAGS']];
    for (const l of os.links.filter((x) => x.cls === 'aggr' && (!p.rest[0] || p.rest[0] === x.name))) rows.push([l.name, 'trunk', l.policy ?? 'L4', 'auto', 'off', 'short', '-----']);
    if (p.rest[0] && rows.length === 1) {
      ctx.err(`dladm: link ${p.rest[0]} is not an aggregation\n`);
      return 1;
    }
    ctx.out(rows.length > 1 ? table(rows, { gap: 2 }) + '\n' : '');
    return 0;
  }
  if (sub === 'show-vlan') {
    const rows = [['LINK', 'VID', 'OVER', 'FLAGS']];
    for (const l of os.links.filter((x) => x.cls === 'vlan' && (!p.rest[0] || p.rest[0] === x.name))) rows.push([l.name, l.vid, l.over, '-----']);
    ctx.out(rows.length > 1 ? table(rows, { gap: 2 }) + '\n' : '');
    return 0;
  }
  if (['create-aggr', 'delete-aggr', 'create-vlan', 'delete-vlan', 'rename-link'].includes(sub)) return dladmChange(ctx, sub, rest);
  return unsupported(ctx, 'dladm', `하위 명령 ${sub}`);
}

// 링크 구성을 바꾸는 dladm 하위 명령. 성공하면 출력은 없다.
function dladmChange(ctx, sub, rest) {
  const os = ctx.state.os;
  if (ctx.state.user !== 'root') {
    ctx.err('dladm: Insufficient privileges\n');
    return 1;
  }
  const links = [];
  let vid = null;
  const names = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '-l') links.push(rest[++i]);
    else if (a === '-v') vid = rest[++i];
    else if (['-P', '-L', '-T', '-u', '-m', '-R'].includes(a)) i++;
    else if (!a.startsWith('-')) names.push(a);
  }
  const find = (n) => os.links.find((l) => l.name === n);
  const drop = (l) => {
    os.links = os.links.filter((x) => x !== l);
    os.ifs = os.ifs.filter((x) => x !== l.name);
    os.addrs = os.addrs.filter((a) => !a.obj.startsWith(l.name + '/'));
  };
  if (sub === 'create-aggr') {
    const [name] = names;
    if (!links.length || !name || links.some((x) => !x)) {
      ctx.err('usage: dladm create-aggr [-t] [-R root] [-P policy] [-L mode] [-T timer] [-u address] -l ether-link1 [-l ether-link2...] aggr-link\n');
      return 1;
    }
    for (const n of links) {
      const m = find(n);
      if (!m || m.cls !== 'phys') {
        ctx.err(`dladm: invalid link name '${n}'\n`);
        return 1;
      }
      if (os.ifs.includes(n) || m.inAggr) {
        ctx.err('dladm: aggregation creation failed: link busy\n');
        return 1;
      }
    }
    if (find(name)) {
      ctx.err('dladm: aggregation creation failed: object already exists\n');
      return 1;
    }
    const mem = links.map(find);
    for (const m of mem) m.inAggr = name;
    os.links.push({ name, cls: 'aggr', media: 'Ethernet', state: mem.some((m) => m.state === 'up') ? 'up' : 'down', speed: mem.reduce((a, m) => a + m.speed, 0), duplex: 'full', device: '', mtu: 1500, mac: mem[0].mac, over: links.join(' ') });
    return 0;
  }
  if (sub === 'create-vlan') {
    const [name] = names;
    const v = Number(vid);
    if (!links.length || !name || vid === null) {
      ctx.err('usage: dladm create-vlan [-ft] [-R root] -l ether-link -v vid vlan-link\n');
      return 1;
    }
    const base = find(links[0]);
    if (!base || !['phys', 'aggr'].includes(base.cls)) {
      ctx.err(`dladm: invalid link name '${links[0]}'\n`);
      return 1;
    }
    if (!Number.isInteger(v) || v < 1 || v > 4094) {
      ctx.err(`dladm: invalid VLAN identifier\n`);
      return 1;
    }
    if (find(name)) {
      ctx.err('dladm: VLAN creation failed: object already exists\n');
      return 1;
    }
    os.links.push({ name, cls: 'vlan', media: 'Ethernet', state: base.state, speed: base.speed, duplex: base.duplex, device: '', mtu: base.mtu, mac: base.mac, over: base.name, vid: v });
    return 0;
  }
  if (sub === 'delete-aggr' || sub === 'delete-vlan') {
    const cls = sub === 'delete-aggr' ? 'aggr' : 'vlan';
    const l = find(names[0]);
    if (!l || l.cls !== cls) {
      ctx.err(`dladm: ${cls === 'aggr' ? 'aggregation' : 'VLAN'} deletion failed: link ${names[0] ?? ''} not found\n`);
      return 1;
    }
    if (os.links.some((x) => x.over.split(' ').includes(l.name) && x.cls !== 'phys') || os.ifs.includes(l.name)) {
      ctx.err(`dladm: ${cls === 'aggr' ? 'aggregation' : 'VLAN'} deletion failed: link busy\n`);
      return 1;
    }
    for (const m of os.links) if (m.inAggr === l.name) delete m.inAggr;
    drop(l);
    return 0;
  }
  const [from, to] = names;
  const l = find(from);
  if (!l || !to) {
    ctx.err(from ? `dladm: rename operation failed: link ${from} not found\n` : 'usage: dladm rename-link [-R root] link new-link\n');
    return 1;
  }
  if (os.ifs.includes(from)) {
    ctx.err('dladm: rename operation failed: link busy\n');
    return 1;
  }
  if (find(to)) {
    ctx.err('dladm: rename operation failed: object already exists\n');
    return 1;
  }
  for (const x of os.links) {
    if (x.over.split(' ').includes(from)) x.over = x.over.split(' ').map((n) => (n === from ? to : n)).join(' ');
    if (x.inAggr === from) x.inAggr = to;
  }
  l.name = to;
  return 0;
}

function routeRows(os) {
  const rows = os.routes.map((r) => ({ dest: r.dest, gw: r.gw, flags: r.flags, ref: 1, use: 12, iface: r.iface }));
  for (const a of v4Addrs(os)) {
    if (a.iface === 'lo0') rows.push({ dest: '127.0.0.1', gw: '127.0.0.1', flags: 'UH', ref: 2, use: 44, iface: 'lo0' });
    else if (!isDown(os, a.iface)) rows.push({ dest: intToIp((ipToInt(a.ip) & maskOf(a.len)) >>> 0), gw: a.ip, flags: 'U', ref: 1, use: 8, iface: a.iface });
  }
  return rows;
}

export function netstat(ctx, args) {
  const os = ctx.state.os;
  const p = getopts(args, 'rinaslpPvR', 'f');
  if (p.bad) return badOpt(ctx, 'netstat', 'netstat [-anv] [-f address_family] [-P protocol]\n       netstat -r [-anv] [-f address_family]\n       netstat -i [-I interface] [-an] [-f address_family] [interval [count]]', p.bad);
  const f = p.flags;
  if (f.has('r')) {
    if (p.vals.f !== 'inet6') {
      ctx.out('Routing Table: IPv4\n  Destination           Gateway           Flags  Ref     Use     Interface\n-------------------- -------------------- ----- ----- ---------- ---------\n');
      for (const r of routeRows(os)) ctx.out(`${pad(r.dest, 21)}${pad(r.gw, 21)}${pad(r.flags, 6)}${lpad(r.ref, 4)}${lpad(r.use, 11)} ${r.iface}\n`);
    }
    if (p.vals.f !== 'inet') ctx.out('\nRouting Table: IPv6\n  Destination/Mask            Gateway                   Flags Ref   Use    If\n--------------------------- --------------------------- ----- --- ------- -----\n::1                         ::1                         UH      2      10 lo0\n');
    return 0;
  }
  if (f.has('i')) {
    ctx.out('Name  Mtu  Net/Dest      Address        Ipkts  Ierrs Opkts  Oerrs Collis Queue\n');
    for (const a of v4Addrs(os)) {
      const net = a.iface === 'lo0' ? 'loopback' : intToIp((ipToInt(a.ip) & maskOf(a.len)) >>> 0);
      ctx.out(`${pad(a.iface, 6)}${pad(a.iface === 'lo0' ? 8232 : 1500, 5)}${pad(net, 14)}${pad(a.iface === 'lo0' ? 'localhost' : a.ip, 15)}${pad(a.iface === 'lo0' ? 14 : 1203, 7)}${pad(0, 6)}${pad(a.iface === 'lo0' ? 14 : 912, 6)}${pad(0, 7)}${pad(0, 7)}0\n`);
    }
    return 0;
  }
  if (f.has('s') || f.has('p') || f.has('R')) return unsupported(ctx, 'netstat', '-s, -p, -R');
  const ports = listeningPorts(os);
  const udp = ports.filter((x) => x.proto === 'udp');
  const tcp = ports.filter((x) => x.proto === 'tcp');
  ctx.out('\nUDP: IPv4\n   Local Address        Remote Address      State\n-------------------- -------------------- ----------\n');
  for (const x of udp) ctx.out(`      *.${pad(x.port, 17)}*.*                 Idle\n`);
  ctx.out('\nTCP: IPv4\n   Local Address        Remote Address    Swind Send-Q Rwind Recv-Q    State\n-------------------- -------------------- ----- ------ ----- ------ -----------\n');
  for (const x of tcp) ctx.out(`      *.${pad(x.port, 17)}*.*                0      0 128000      0 LISTEN\n`);
  return 0;
}

export function route(ctx, args) {
  const os = ctx.state.os;
  const a = args.filter((x) => x !== '-n' && x !== '-v' && x !== '-p');
  const [sub, ...rest] = a;
  if (!sub) {
    ctx.err('usage: route [ -fnpqv ] [ -R <root-dir> ] cmd [[ -<modifiers> ] args ]\n');
    return 1;
  }
  if (sub === 'get') {
    const dest = rest.filter((x) => !x.startsWith('-')).pop() ?? 'default';
    const r = os.routes.find((x) => x.dest === dest) ?? (dest === 'default' ? null : os.routes[0]);
    if (!r) {
      ctx.err(`route: writing to routing socket: No such process\nroute: not in table\n`);
      return 1;
    }
    ctx.out(`   route to: ${dest}\ndestination: default\n       mask: default\n    gateway: ${r.gw}\n  interface: ${r.iface}\n      flags: <UP,GATEWAY,DONE,STATIC>\n recvpipe  sendpipe  ssthresh    rtt,ms rttvar,ms  hopcount      mtu     expire\n       0         0         0         0         0         0      1500         0 \n`);
    return 0;
  }
  if (sub === 'add' || sub === 'delete') {
    if (ctx.state.user !== 'root') {
      ctx.err(`route: must be root to alter routing table\n`);
      return 1;
    }
    const q = rest.filter((x) => !x.startsWith('-') && x !== 'net' && x !== 'host');
    const [dest, gw] = q;
    if (!dest || (sub === 'add' && !gw)) {
      ctx.err('usage: route add [-net|-host] destination gateway\n');
      return 1;
    }
    const idx = os.routes.findIndex((r) => r.dest === dest);
    if (sub === 'add') {
      if (idx >= 0) {
        ctx.err(`add net ${dest}: gateway ${gw}: entry exists\n`);
        return 1;
      }
      const iface = v4Addrs(os).find((x) => x.iface !== 'lo0' && (ipToInt(gw) & maskOf(x.len)) >>> 0 === (ipToInt(x.ip) & maskOf(x.len)) >>> 0)?.iface;
      if (!iface) {
        ctx.err(`add net ${dest}: gateway ${gw}: Network is unreachable\n`);
        return 1;
      }
      os.routes.push({ dest, gw, flags: dest === 'default' ? 'UG' : 'UGS', iface });
      ctx.out(`add net ${dest}: gateway ${gw}\n`);
    } else {
      if (idx < 0) {
        ctx.err(`delete net ${dest}: not in table\n`);
        return 1;
      }
      ctx.out(`delete net ${dest}: gateway ${os.routes[idx].gw}\n`);
      os.routes.splice(idx, 1);
    }
    return 0;
  }
  if (sub === 'flush') {
    os.routes = [];
    return 0;
  }
  return unsupported(ctx, 'route', `하위 명령 ${sub}`);
}

export function routeadm(ctx, args) {
  const os = ctx.state.os;
  if (args.length) {
    if (ctx.state.user !== 'root') {
      ctx.err('routeadm: Insufficient privileges\n');
      return 1;
    }
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-e' || args[i] === '-d') {
        if (args[++i] === 'ipv4-forwarding') os.ipforward = args[i - 1] === '-e';
      }
    }
    return 0;
  }
  const f = os.ipforward ? 'enabled ' : 'disabled';
  ctx.out(`              Configuration   Current              Current\n                     Option   Configuration        System State\n---------------------------------------------------------------\n               IPv4 routing   disabled             disabled\n               IPv6 routing   disabled             disabled\n            IPv4 forwarding   ${f}${' '.repeat(13)}${f}\n            IPv6 forwarding   disabled             disabled\n\n           Routing services   "route:default ripng:default"\n`);
  return 0;
}

function hostsMap(ctx) {
  const m = {};
  const text = ctx.vfs.stat('/etc/inet/hosts', '/')?.content ?? '';
  for (const l of text.split('\n')) {
    const t = l.replace(/#.*/, '').trim().split(/\s+/);
    if (t.length >= 2) for (const n of t.slice(1)) m[n] = t[0];
  }
  return m;
}

export function resolveHost(ctx, host) {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
  return hostsMap(ctx)[host] ?? null;
}

function reachable(ctx, ip) {
  const os = ctx.state.os;
  if (ip.startsWith('127.')) return true;
  const mine = v4Addrs(os).filter((a) => !isDown(os, a.iface));
  if (mine.some((a) => a.ip === ip)) return true;
  if (os.routes.some((r) => r.gw === ip)) return true;
  return Object.values(hostsMap(ctx)).includes(ip) && mine.some((a) => a.iface !== 'lo0' && (ipToInt(ip) & maskOf(a.len)) >>> 0 === (ipToInt(a.ip) & maskOf(a.len)) >>> 0);
}

export function ping(ctx, args) {
  const p = getopts(args, 'sUnlrvi');
  if (p.bad) return badOpt(ctx, 'ping', 'ping host [timeout]\n       ping -s [-l | -U] [-adlLnrRv] [-A addr_family] [-c traffic_class]\n\t[-g gateway [-g gateway ...]] [-F flow_label] [-I interval]\n\t[-i interface] [-P tos] [-p port] [-t ttl] host [data_size] [npackets]', p.bad, 1);
  const host = p.rest[0];
  if (!host) {
    ctx.err('usage: ping host [timeout]\n');
    return 1;
  }
  const ip = resolveHost(ctx, host);
  if (!ip) {
    ctx.err(`ping: unknown host ${host}\n`);
    return 1;
  }
  const ok = reachable(ctx, ip);
  if (!p.flags.has('s')) {
    ctx.out(ok ? `${host} is alive\n` : `no answer from ${host}\n`);
    return ok ? 0 : 1;
  }
  const count = Math.min(Number(p.rest[2] ?? 3) || 3, 10);
  ctx.out(`PING ${host}: 56 data bytes\n`);
  if (!ok) {
    ctx.out(`\n----${host} PING Statistics----\n${count} packets transmitted, 0 packets received, 100% packet loss\n`);
    return 1;
  }
  for (let i = 0; i < count; i++) ctx.out(`64 bytes from ${host === ip ? ip : `${host} (${ip})`}: icmp_seq=${i}. time=${(0.4 + i * 0.05).toFixed(3)} ms\n`);
  ctx.out(`\n----${host} PING Statistics----\n${count} packets transmitted, ${count} packets received, 0% packet loss\nround-trip (ms)  min/avg/max/stddev = 0.400/0.450/0.500/0.050\n`);
  return 0;
}

export function traceroute(ctx, args) {
  const p = getopts(args, 'nvIFS', 'mqwst');
  if (p.bad) return badOpt(ctx, 'traceroute', 'traceroute [-adFIlnSvx] [-A address_family] [-c traffic_class] [-g gateway [-g gateway...] | -r] [-f first_hop] [-L flow_label] [-i iface] [-m max_hop] [-P pause_sec] [-p port] [-Q max_timeout_probes] [-q nqueries] [-s src_addr] [-t tos] [-w wait_time] host [packetlen]', p.bad, 1);
  const host = p.rest[0];
  if (!host) {
    ctx.err('Usage: traceroute host [packetlen]\n');
    return 1;
  }
  const ip = resolveHost(ctx, host);
  if (!ip) {
    ctx.err(`traceroute: unknown host ${host}\n`);
    return 1;
  }
  const os = ctx.state.os;
  const me = v4Addrs(os).find((a) => a.iface !== 'lo0');
  ctx.out(`traceroute: Warning: Multiple interfaces found; using ${me?.ip ?? '127.0.0.1'} @ ${me?.iface ?? 'lo0'}\ntraceroute to ${host} (${ip}), 30 hops max, 40 byte packets\n`);
  const gw = os.routes[0]?.gw;
  if (ip.startsWith('127.') || ip === me?.ip) ctx.out(` 1  ${host} (${ip})  0.2 ms  0.1 ms  0.1 ms\n`);
  else if (reachable(ctx, ip)) ctx.out(` 1  ${host} (${ip})  0.5 ms  0.4 ms  0.4 ms\n`);
  else if (gw) ctx.out(` 1  ${gw} (${gw})  0.5 ms  0.4 ms  0.4 ms\n 2  * * *\n 3  * * *\n`);
  else ctx.out(' 1  * * *\n');
  return 0;
}

export function arp(ctx, args) {
  const p = getopts(args, 'an');
  if (p.bad) return badOpt(ctx, 'arp', 'arp hostname\n       arp -a [-n]\n       arp -d hostname', p.bad, 1);
  const os = ctx.state.os;
  const gw = os.routes[0]?.gw;
  ctx.out('Net to Media Table: IPv4\nDevice   IP Address               Mask      Flags      Phys Addr\n------ -------------------- --------------- -------- ---------------\n');
  if (gw) ctx.out(`${pad('net0', 7)}${pad(p.flags.has('n') ? gw : 'gateway', 21)}${pad('255.255.255.255', 16)}${pad('o', 9)}0:50:56:aa:bb:cc\n`);
  const me = v4Addrs(os).find((a) => a.iface === 'net0');
  if (me) ctx.out(`${pad('net0', 7)}${pad(p.flags.has('n') ? me.ip : ctx.state.hostname, 21)}${pad('255.255.255.255', 16)}${pad('SPLA', 9)}${os.links[0].mac}\n`);
  return 0;
}
