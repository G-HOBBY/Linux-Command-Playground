import { getopts, badOpt, pad, lpad } from './lib.js';

const toInt = (ip) => ip.split('.').reduce((a, o) => a * 256 + Number(o), 0);
const toIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
const validIp = (s) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every((o) => Number(o) <= 255);

function parseMask(s) {
  if (/^0x[0-9a-f]{8}$/i.test(s)) return toIp(parseInt(s, 16));
  return validIp(s) ? s : null;
}

const hexMask = (m) => toInt(m).toString(16).padStart(8, '0');
const netOf = (ip, mask) => toIp(Number(BigInt(toInt(ip)) & BigInt(toInt(mask))));
const bcastOf = (ip, mask) => toIp(Number((BigInt(toInt(ip)) | (~BigInt(toInt(mask)) & 0xffffffffn)) & 0xffffffffn));

function flagsOf(name, i) {
  if (name === 'lo0') return i.up ? '849<UP,LOOPBACK,RUNNING,MULTICAST,CKO>' : '848<LOOPBACK,MULTICAST,CKO>';
  return i.up ? '1843<UP,BROADCAST,RUNNING,MULTICAST,CKO>' : '1842<BROADCAST,MULTICAST,CKO>';
}

export function lanscan(ctx, args) {
  const p = getopts(args, 'apvniq');
  if (p.bad) return badOpt(ctx, 'lanscan', 'lanscan [-ainpqv] [-s [-w wait_sec]] [-t [-f] [-w wait_sec]]', p.bad, 1);
  const ifs = Object.entries(ctx.state.os.net.ifs).filter(([, i]) => i.hw);
  if (p.flags.has('a')) {
    for (const [, i] of ifs) ctx.out(i.mac + '\n');
    return 0;
  }
  if (p.flags.has('p')) {
    for (const [, i] of ifs) ctx.out(i.ppa + '\n');
    return 0;
  }
  ctx.out('Hardware Station        Crd Hdw   Net-Interface  NM  MAC       HP-DLPI DLPI\nPath     Address        In# State NamePPA        ID  Type      Support Mjr#\n');
  ifs.forEach(([name, i], k) => ctx.out(`${pad(i.hw, 8)} ${i.mac} ${pad(i.ppa, 3)} UP    ${pad(`${name} snap${i.ppa}`, 14)} ${pad(k + 1, 3)} ETHER     Yes     119\n`));
  return 0;
}

export function ifconfig(ctx, args) {
  const { ifs } = ctx.state.os.net;
  if (!args.length || args[0].startsWith('-')) {
    ctx.err('usage:\tifconfig interface [af [address [dest_addr]] [up] [down] [netmask mask] [broadcast addr] [metric n] [plumb] [unplumb]]\n');
    return 1;
  }
  const name = args[0];
  const i = ifs[name];
  const rest = args.slice(1);
  if (!i || (!i.plumbed && !rest.includes('plumb'))) {
    ctx.err('ifconfig: no such interface\n');
    return 1;
  }
  for (let k = 0; k < rest.length; k++) {
    const t = rest[k];
    if (t === 'plumb') i.plumbed = true;
    else if (t === 'unplumb') {
      i.plumbed = false;
      i.up = false;
      i.ip = null;
      i.mask = null;
    } else if (t === 'up') i.up = true;
    else if (t === 'down') i.up = false;
    else if (t === 'inet') continue;
    else if (t === 'netmask') {
      const m = parseMask(rest[++k] ?? '');
      if (!m) {
        ctx.err(`ifconfig: ${rest[k]}: bad value\n`);
        return 1;
      }
      i.mask = m;
    } else if (t === 'broadcast' || t === 'metric') k++;
    else if (validIp(t)) {
      i.ip = t;
      i.mask ??= '255.255.255.0';
    } else {
      ctx.err(`ifconfig: ${t}: bad address\n`);
      return 1;
    }
  }
  if (!rest.length || (rest.length === 1 && rest[0] === 'inet')) {
    ctx.out(`${name}: flags=${flagsOf(name, i)}\n`);
    if (i.ip) ctx.out(`\t${name === 'lo0' ? 'inet' : 'inet'} ${i.ip} netmask ${hexMask(i.mask)}${name === 'lo0' ? '' : ` broadcast ${bcastOf(i.ip, i.mask)}`}\n`);
  }
  return 0;
}

export function netstat(ctx, args) {
  const p = getopts(args, 'inrasdp', 'p');
  if (p.bad) return badOpt(ctx, 'netstat', 'netstat [-aAn] [-f address_family] [-i] [-r] [-s] [-p protocol]', p.bad, 1);
  const { os } = ctx.state;
  if (p.flags.has('i')) {
    ctx.out('Name      Mtu  Network         Address         Ipkts Ierrs Opkts Oerrs Coll\n');
    for (const [name, i] of Object.entries(os.net.ifs)) {
      if (!i.plumbed || !i.ip) continue;
      const net = name === 'lo0' ? '127.0.0.0' : netOf(i.ip, i.mask);
      ctx.out(`${pad(name, 9)} ${pad(i.mtu, 5)}${pad(net, 16)}${pad(i.ip, 16)}${pad(i.ipkts, 6)}${pad(0, 6)}${pad(i.opkts, 6)}${pad(0, 6)}0\n`);
    }
    return 0;
  }
  if (p.flags.has('r')) {
    ctx.out('Routing tables\nDest/Netmask                    Gateway                     Flags   Refs Interface  Pmtu\n');
    const lo = os.net.ifs.lo0;
    const row = (d, g, f, r, itf, pm) => ctx.out(`${pad(d, 31)} ${pad(g, 27)} ${pad(f, 7)} ${lpad(r, 3)} ${pad(itf, 9)} ${lpad(pm, 6)}\n`);
    row('127.0.0.1/255.255.255.255', '127.0.0.1', 'UH', 0, 'lo0', lo.mtu);
    const l0 = os.net.ifs.lan0;
    if (l0.plumbed && l0.ip) {
      row(`${netOf(l0.ip, l0.mask)}/${l0.mask}`, l0.ip, 'U', 2, 'lan0', l0.mtu);
      row('127.0.0.0/255.0.0.0', '127.0.0.1', 'U', 0, 'lo0', lo.mtu);
      if (l0.up) row('default/0.0.0.0', os.net.gw, 'UG', 0, 'lan0', l0.mtu);
    } else row('127.0.0.0/255.0.0.0', '127.0.0.1', 'U', 0, 'lo0', lo.mtu);
    return 0;
  }
  if (p.flags.has('s')) {
    ctx.err('netstat: -s is not supported in this simulator\n');
    return 1;
  }
  ctx.out('Active Internet connections' + (p.flags.has('a') ? ' (including servers)' : '') + '\nProto Recv-Q Send-Q  Local Address          Foreign Address        (state)\n');
  const l0 = os.net.ifs.lan0;
  if (l0.ip) ctx.out(`tcp        0      0  ${pad(`${l0.ip}.22`, 22)} ${pad('10.1.70.100.51442', 22)} ESTABLISHED\n`);
  if (p.flags.has('a')) {
    for (const s of Object.values(os.services)) {
      if (!s.running) continue;
      for (const [proto, port] of s.ports) ctx.out(`${proto}        0      0  ${pad(`*.${port}`, 22)} ${pad('*.*', 22)} LISTEN\n`);
    }
  }
  return 0;
}

function resolveHost(ctx, h) {
  if (validIp(h)) return h;
  const hosts = ctx.vfs.stat('/etc/hosts', '/')?.content ?? '';
  for (const l of hosts.split('\n')) {
    const f = l.replace(/#.*/, '').trim().split(/\s+/);
    if (f.length > 1 && f.slice(1).includes(h)) return f[0];
  }
  return null;
}

export function ping(ctx, args) {
  const rest0 = [...args];
  let count = null;
  let host = null;
  for (let i = 0; i < rest0.length; i++) {
    const a = rest0[i];
    if (a === '-n') count = Number(rest0[++i]);
    else if (a.startsWith('-')) {
      ctx.err(`ping: illegal option -- ${a.slice(1, 2)}\nusage: ping [-oprv] [-i address] [-t ttl] host [-n count]\n`);
      return 2;
    } else host = a;
  }
  if (!host) {
    ctx.err('usage: ping [-oprv] [-i address] [-t ttl] host [-n count]\n');
    return 2;
  }
  const ip = resolveHost(ctx, host);
  if (!ip) {
    ctx.err(`ping: unknown host ${host}\n`);
    return 1;
  }
  const { ifs, gw, peers } = ctx.state.os.net;
  const mine = Object.values(ifs).filter((i) => i.plumbed && i.up && i.ip).map((i) => i.ip);
  const lan = ifs.lan0;
  const lanUp = lan.plumbed && lan.up && lan.ip;
  const sameNet = lanUp && netOf(ip, lan.mask) === netOf(lan.ip, lan.mask);
  const reachable = mine.includes(ip) || (lanUp && (ip === gw || (sameNet && peers.includes(ip))));
  const n = Number.isInteger(count) && count > 0 ? count : 3;
  if (!lanUp && !mine.includes(ip)) {
    ctx.err('ping: sendto: Network is unreachable\n');
    return 1;
  }
  ctx.out(`PING ${host}: 64 byte packets\n`);
  if (!reachable) {
    ctx.err(`----${host} PING Statistics----\n${n} packets transmitted, 0 packets received, 100% packet loss\n`);
    return 1;
  }
  for (let i = 0; i < n; i++) ctx.out(`64 bytes from ${ip}: icmp_seq=${i}. time=${i === 0 ? 1 : 0}. ms\n`);
  ctx.out(`\n----${host} PING Statistics----\n${n} packets transmitted, ${n} packets received, 0% packet loss\nround-trip (ms)  min/avg/max = 0/0/1\n`);
  return 0;
}

export function arp(ctx, args) {
  const p = getopts(args, 'an');
  if (p.bad) return badOpt(ctx, 'arp', 'arp hostname | arp -a | arp -d hostname | arp -s hostname ether_addr', p.bad, 1);
  const { os } = ctx.state;
  if (!p.flags.has('a') && !p.rest.length) {
    ctx.err('usage: arp hostname\n       arp -a\n');
    return 1;
  }
  if (os.net.ifs.lan0.up && os.net.ifs.lan0.plumbed) ctx.out(`gateway (${os.net.gw}) at 0:1b:21:3a:5c:7e ether\n`);
  return 0;
}

export function nwmgr(ctx, args) {
  const p = getopts(args, '', 'Sc');
  if (p.bad) return badOpt(ctx, 'nwmgr', 'nwmgr [-S class] [-c class] [-v]', p.bad, 1);
  ctx.out('Name/            Interface Station          Sub-   Interface   Related\nClassInstance    State     Address          system Type        Interface\n================ ========= ================ ====== =========== =========\n');
  for (const [name, i] of Object.entries(ctx.state.os.net.ifs)) {
    if (!i.hw) continue;
    ctx.out(`${pad(name, 16)} ${pad('UP', 9)} ${pad(i.mac, 16)} igelan 1000Base-T\n`);
  }
  return 0;
}
