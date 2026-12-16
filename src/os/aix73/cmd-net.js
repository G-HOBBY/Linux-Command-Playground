// 네트워크: ifconfig, entstat, netstat, no, ping, mktcpip, hostname
import { getopt, badFlag, usage, pad, lpad } from './lib.js';

const toLong = (ip) => ip.split('.').reduce((a, b) => a * 256 + Number(b), 0);
const toIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const validIp = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every((x) => Number(x) < 256);
const hexMask = (m) => '0x' + toLong(m).toString(16).padStart(8, '0');
const bcast = (ip, m) => toIp(((toLong(ip) | (~toLong(m) >>> 0)) >>> 0));
const prefix = (m) => toLong(m).toString(2).replaceAll('0', '').length;
const network = (ip, m) => toIp((toLong(ip) & toLong(m)) >>> 0);

function ifBlock(st, name) {
  const i = st.os.ifs[name];
  const no = st.os.no;
  if (name === 'lo0') {
    return `lo0: flags=e08084b,c0<UP,BROADCAST,LOOPBACK,RUNNING,SIMPLEX,MULTICAST,GROUPRT,64BIT>\n        inet 127.0.0.1 netmask 0xff000000 broadcast 127.255.255.255\n        inet6 ::1%1/0\n         tcp_sendspace 131072 tcp_recvspace 131072 rfc1323 1\n`;
  }
  const flags = i.up ? '1e084863,14c0<UP,BROADCAST,NOTRAILERS,RUNNING,SIMPLEX,MULTICAST,GROUPRT,64BIT,CHECKSUM_OFFLOAD(ACTIVE),LARGESEND,CHAIN>' : '1e084862,14c0<BROADCAST,NOTRAILERS,SIMPLEX,MULTICAST,GROUPRT,64BIT,CHECKSUM_OFFLOAD(ACTIVE),LARGESEND,CHAIN>';
  const inet = i.ip ? `        inet ${i.ip} netmask ${hexMask(i.mask)} broadcast ${bcast(i.ip, i.mask)}\n` : '';
  return `${name}: flags=${flags}\n${inet}         tcp_sendspace ${no.tcp_sendspace.cur} tcp_recvspace ${no.tcp_recvspace.cur} rfc1323 1\n`;
}

export function ifconfig(ctx, args) {
  const st = ctx.state;
  const names = Object.keys(st.os.ifs);
  if (args[0] === '-l') {
    ctx.out(names.join(' ') + '\n');
    return 0;
  }
  if (args[0] === '-a' || !args.length) {
    if (!args.length) return usage(ctx, 'ifconfig Interface [AddressFamily [Address [DestinationAddress]] [Parameters...]]\n       ifconfig -a [-L] [-d] [-u] [AddressFamily]');
    ctx.out(names.map((n) => ifBlock(st, n)).join(''));
    return 0;
  }
  const name = args[0];
  const i = st.os.ifs[name];
  if (!i) {
    ctx.err(`ifconfig: ${name}: no such interface\n`);
    return 1;
  }
  if (args.length === 1) {
    ctx.out(ifBlock(st, name));
    return 0;
  }
  if (name === 'lo0') {
    ctx.err('ifconfig: lo0 설정 변경은 시뮬레이터가 지원하지 않습니다\n');
    return 1;
  }
  const rest = args.slice(1);
  for (let k = 0; k < rest.length; k++) {
    const a = rest[k];
    if (a === 'inet') {
      if (!validIp(rest[k + 1] ?? '')) {
        ctx.err(`ifconfig: ${rest[k + 1] ?? ''}: bad value\n`);
        return 1;
      }
      i.ip = rest[++k];
    } else if (a === 'netmask') {
      const m = rest[++k] ?? '';
      const val = /^0x[0-9a-f]{8}$/i.test(m) ? toIp(parseInt(m, 16)) : m;
      if (!validIp(val)) {
        ctx.err(`ifconfig: ${m}: bad value\n`);
        return 1;
      }
      i.mask = val;
    } else if (a === 'up') i.up = true;
    else if (a === 'down') i.up = false;
    else if (a === 'mtu') i.mtu = Number(rest[++k]);
    else if (validIp(a) && k === 0) i.ip = a;
    else {
      ctx.err(`ifconfig: ${a}: 시뮬레이터가 지원하지 않는 인자입니다\n`);
      return 1;
    }
  }
  return 0;
}

export function entstat(ctx, args) {
  const p = getopt(args, 'dr');
  if (p.bad) return badFlag(ctx, 'entstat', p, 'entstat [-d] [-r] [-t] Device_Name');
  const name = p.rest[0];
  if (!name) return usage(ctx, 'entstat [-d] [-r] [-t] Device_Name');
  const dev = ctx.state.os.devices.find((d) => d.name === name);
  if (!dev || dev.cls !== 'adapter' || !name.startsWith('ent')) {
    ctx.err(`0909-003 Unable to connect to device ${name}, errno = 19\n`);
    return 1;
  }
  const i = ctx.state.os.ifs.en0;
  const up = Math.floor((ctx.vfs.now() - ctx.state.os.boot) / 1000);
  const l = (a, b) => `${pad(a, 46)}${b}\n`;
  ctx.out(`-------------------------------------------------------------\nETHERNET STATISTICS (${name}) :\nDevice Type: ${dev.desc}\nHardware Address: ${i.mac}\nElapsed Time: ${Math.floor(up / 86400)} days ${Math.floor((up % 86400) / 3600)} hours ${Math.floor((up % 3600) / 60)} minutes ${up % 60} seconds\n\n`);
  ctx.out(l('Transmit Statistics:', 'Receive Statistics:') + l('--------------------', '-------------------'));
  ctx.out(l(`Packets: ${i.opkts}`, `Packets: ${i.ipkts}`) + l(`Bytes: ${i.opkts * 612}`, `Bytes: ${i.ipkts * 744}`) + l('Interrupts: 0', `Interrupts: ${Math.floor(i.ipkts / 3)}`) + l(`Transmit Errors: ${i.oerrs}`, `Receive Errors: ${i.ierrs}`) + l('Packets Dropped: 0', 'Packets Dropped: 0') + l('', 'Bad Packets: 0'));
  ctx.out('Max Packets on S/W Transmit Queue: 12\nS/W Transmit Queue Overflow: 0\nCurrent S/W+H/W Transmit Queue Length: 0\n\n');
  ctx.out(l('Broadcast Packets: 42', 'Broadcast Packets: 8211') + l('Multicast Packets: 1', 'Multicast Packets: 0') + l('No Carrier Sense: 0', 'CRC Errors: 0') + l('DMA Underrun: 0', 'DMA Overrun: 0') + l('Lost CTS Errors: 0', 'Alignment Errors: 0') + l('Max Collision Errors: 0', 'No Resource Errors: 0') + l('Late Collision Errors: 0', 'Receive Collision Errors: 0') + l('Deferred: 0', 'Packet Too Short Errors: 0') + l('SQE Test: 0', 'Packet Too Long Errors: 0') + l('Timeout Errors: 0', 'Packets Discarded by Adapter: 0') + l('Single Collision Count: 0', 'Receiver Start Count: 0') + 'Multiple Collision Count: 0\nCurrent HW Transmit Queue Length: 0\n\n');
  ctx.out('General Statistics:\n-------------------\n' + l('No mbuf Errors: 0', 'Adapter Reset Count: 0') + `Adapter Data Rate: 20000\nDriver Flags: ${i.up ? 'Up Broadcast Running' : 'Broadcast'}\n\tSimplex 64BitSupport ChecksumOffload\n\tDataRateSet\n`);
  return 0;
}

const PORTS = { sshd: [['tcp4', 22]], portmap: [['tcp4', 111], ['udp4', 111]], syslogd: [['udp4', 514]], snmpd: [['udp4', 161]], sendmail: [['tcp4', 25]], xntpd: [['udp4', 123]], nfsd: [['tcp4', 2049]], named: [['udp4', 53], ['tcp4', 53]] };

export function netstat(ctx, args) {
  const p = getopt(args, 'inrasdDvlmC', 'fp');
  if (p.bad) return badFlag(ctx, 'netstat', p, 'netstat [-n] [-i | -r | -a] [-f Family]');
  const st = ctx.state;
  const o = st.os;
  const f = p.flags;
  if (f.has('i')) {
    const e = o.ifs.en0;
    const l = o.ifs.lo0;
    const host = f.has('n') ? e.ip : st.hostname;
    ctx.out('Name  Mtu   Network     Address            Ipkts Ierrs    Opkts Oerrs  Coll\n');
    ctx.out(`${pad('en0', 6)}${pad(e.mtu, 6)}${pad('link#2', 12)}${pad(e.mac.replaceAll(':', '.'), 19)}${lpad(e.ipkts, 6)}${lpad(e.ierrs, 6)}${lpad(e.opkts, 9)}${lpad(e.oerrs, 6)}${lpad(e.coll, 6)}\n`);
    ctx.out(`${pad('en0', 6)}${pad(e.mtu, 6)}${pad(network(e.ip, e.mask).replace(/(\.0)+$/, ''), 12)}${pad(host, 19)}${lpad(e.ipkts, 6)}${lpad(e.ierrs, 6)}${lpad(e.opkts, 9)}${lpad(e.oerrs, 6)}${lpad(e.coll, 6)}\n`);
    ctx.out(`${pad('lo0', 6)}${pad(l.mtu, 6)}${pad('link#1', 31)}${lpad(l.ipkts, 6)}${lpad(l.ierrs, 6)}${lpad(l.opkts, 9)}${lpad(l.oerrs, 6)}${lpad(l.coll, 6)}\n`);
    ctx.out(`${pad('lo0', 6)}${pad(l.mtu, 6)}${pad('127', 12)}${pad(f.has('n') ? '127.0.0.1' : 'loopback', 19)}${lpad(l.ipkts, 6)}${lpad(l.ierrs, 6)}${lpad(l.opkts, 9)}${lpad(l.oerrs, 6)}${lpad(l.coll, 6)}\n`);
    ctx.out(`${pad('lo0', 6)}${pad(l.mtu, 6)}${pad('::1%1', 12)}${pad('', 19)}${lpad(l.ipkts, 6)}${lpad(l.ierrs, 6)}${lpad(l.opkts, 9)}${lpad(l.oerrs, 6)}${lpad(l.coll, 6)}\n`);
    return 0;
  }
  if (f.has('r')) {
    const e = o.ifs.en0;
    const net = network(e.ip, e.mask);
    ctx.out('Routing tables\nDestination        Gateway           Flags   Refs     Use  If   Exp  Groups\n\nRoute Tree for Protocol Family 2 (Internet):\n');
    const row = (d, g, fl, r, u, ifn) => `${pad(d, 19)}${pad(g, 18)}${pad(fl, 8)}${lpad(r, 3)}${lpad(u, 10)} ${pad(ifn, 5)}   -      -\n`;
    ctx.out(row('default', o.gateway, 'UG', 2, 18723, 'en0'));
    ctx.out(row(`${net.replace(/(\.0)+$/, '')}/${prefix(e.mask)}`, e.ip, 'U', 3, 9012, 'en0'));
    ctx.out(row(e.ip, '127.0.0.1', 'UGHS', 0, 123, 'lo0'));
    ctx.out(row(bcast(e.ip, e.mask), e.ip, 'UHSb', 0, 4, 'en0'));
    ctx.out(row('127/8', '127.0.0.1', 'U', 3, 311, 'lo0'));
    ctx.out('\nRoute Tree for Protocol Family 24 (Internet v6):\n' + row('::1%1', '::1%1', 'UH', 1, 123, 'lo0'));
    return 0;
  }
  if (f.has('a')) {
    const e = o.ifs.en0;
    ctx.out('Active Internet connections (including servers)\nProto Recv-Q Send-Q  Local Address          Foreign Address        (state)\n');
    for (const s of o.srv.filter((x) => x.pid && PORTS[x.name])) {
      for (const [proto, port] of PORTS[s.name]) ctx.out(`${pad(proto, 6)}${lpad(0, 6)}${lpad(0, 7)}  ${pad('*.' + port, 23)}${pad('*.*', 23)}${proto.startsWith('tcp') ? 'LISTEN' : ''}`.replace(/ +$/, '') + '\n');
    }
    if (o.srv.some((x) => x.name === 'sshd' && x.pid)) ctx.out(`${pad('tcp4', 6)}${lpad(0, 6)}${lpad(48, 7)}  ${pad(`${e.ip}.22`, 23)}${pad('10.10.10.5.51234', 23)}ESTABLISHED\n`);
    return 0;
  }
  ctx.err('netstat: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다 (-i, -r, -a 지원)\n');
  return 2;
}

export function no(ctx, args) {
  const p = getopt(args, 'apLrFh', 'od');
  if (p.bad) return badFlag(ctx, 'no', p, 'no [-p | -r] {-o Tunable[=NewValue]} | -d Tunable | -a');
  if (p.flags.has('L') || p.flags.has('h') || p.flags.has('F')) {
    ctx.err('no: -L, -h, -F 옵션은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  const t = ctx.state.os.no;
  if (p.flags.has('a')) {
    ctx.out(Object.entries(t).map(([k, v]) => `${lpad(k, 25)} = ${v.cur}\n`).join(''));
    return 0;
  }
  const names = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-o') names.push({ op: 'o', v: args[++i] });
    else if (args[i] === '-d') names.push({ op: 'd', v: args[++i] });
    else if (/^-[opr]*o./.test(args[i])) names.push({ op: 'o', v: args[i].replace(/^-[a-z]*o/, '') });
  }
  if (!names.length) return usage(ctx, 'no [-p | -r] {-o Tunable[=NewValue]} | -d Tunable | -a');
  for (const { op, v } of names) {
    const [k, val] = (v ?? '').split('=');
    if (!(k in t)) {
      ctx.err(`no: ${k} is not a valid tunable parameter name.\n`);
      return 1;
    }
    if (op === 'd') t[k].cur = t[k].def;
    else if (val !== undefined) {
      if (!/^\d+$/.test(val)) {
        ctx.err(`no: ${val} is not a valid value for ${k}.\n`);
        return 1;
      }
      t[k].cur = Number(val);
    } else ctx.out(`${k} = ${t[k].cur}\n`);
  }
  return 0;
}

export function ping(ctx, args) {
  const p = getopt(args, 'n', 'cswi');
  if (p.bad) return badFlag(ctx, 'ping', p, 'ping [-c Count] [-s PacketSize] [-w Timeout] Host');
  const host = p.rest[0];
  if (!host) return usage(ctx, 'ping [-c Count] [-s PacketSize] [-w Timeout] Host');
  const st = ctx.state;
  const o = st.os;
  const hosts = Object.fromEntries((ctx.vfs.stat('/etc/hosts', '/')?.content ?? '').split('\n').filter((l) => l.trim() && !l.startsWith('#')).flatMap((l) => {
    const [ip, ...names] = l.replace(/#.*/, '').trim().split(/\s+/);
    return names.map((n) => [n, ip]);
  }));
  let ip = validIp(host) ? host : host === st.hostname ? o.ifs.en0.ip : hosts[host];
  if (!ip) {
    ctx.err(`0821-062 ping: The host name ${host} could not be resolved.\n`);
    return 1;
  }
  const alive = [o.ifs.en0.ip, '127.0.0.1', o.gateway].includes(ip) && o.ifs.en0.up;
  const count = Number(p.vals.c ?? 4);
  const size = Number(p.vals.s ?? 56);
  ctx.out(`PING ${host}: (${ip}): ${size} data bytes\n`);
  let got = 0;
  if (alive) {
    for (let i = 0; i < count; i++) {
      got++;
      ctx.out(`${size + 8} bytes from ${ip}: icmp_seq=${i} ttl=255 time=${ip === o.gateway ? 1 : 0} ms\n`);
    }
  }
  ctx.out(`\n----${host} PING Statistics----\n${count} packets transmitted, ${got} packets received, ${Math.round(((count - got) / count) * 100)}% packet loss\n`);
  if (got) ctx.out(`round-trip min/avg/max = 0/0/${ip === o.gateway ? 1 : 0} ms\n`);
  return got ? 0 : 1;
}

export function mktcpip(ctx, args) {
  const p = getopt(args, 'S', 'haminrgndsT');
  if (p.bad) return badFlag(ctx, 'mktcpip', p, 'mktcpip -h Hostname -a Address -i Interface [-m SubnetMask] [-g Gateway] [-n NameServer] [-d Domain]');
  const { h, a, i, m, g } = p.vals;
  if (!h || !a || !i) return usage(ctx, 'mktcpip -h Hostname -a Address -i Interface [-m SubnetMask] [-g Gateway] [-n NameServer] [-d Domain]');
  const o = ctx.state.os;
  const ifc = o.ifs[i];
  if (!ifc || i === 'lo0') {
    ctx.err(`mktcpip: 인터페이스 ${i} 이(가) 없습니다.\n`);
    return 1;
  }
  if (!validIp(a) || (m && !validIp(m)) || (g && !validIp(g))) {
    ctx.err('mktcpip: 주소 형식이 올바르지 않습니다.\n');
    return 1;
  }
  ifc.ip = a;
  ifc.mask = m ?? ifc.mask;
  ifc.up = true;
  if (g) o.gateway = g;
  ctx.state.hostname = h;
  return 0;
}

export function hostname(ctx, args) {
  if (args.length > 1 || (args[0] ?? '').startsWith('-')) return usage(ctx, 'hostname [Name]');
  if (args.length) ctx.state.hostname = args[0];
  else ctx.out(ctx.state.hostname + '\n');
  return 0;
}
