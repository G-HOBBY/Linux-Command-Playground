import { listeners } from '../ops.js';
import { NET } from '../state.js';
import { FW_SERVICES, FW_ZONES, FW_ZONE_TARGET } from '../data.js';
import { pad, padL, isRoot, readText, lines, putFile, hash } from '../lib.js';

// ---------- ip ----------
function maskBits(prefix) {
  const m = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return [m >>> 24, (m >>> 16) & 255, (m >>> 8) & 255, m & 255];
}
const ipToN = (ip) => ip.split('.').reduce((a, b) => ((a << 8) | Number(b)) >>> 0, 0);
const nToIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
function bcast(cidr) {
  const [ip, p] = cidr.split('/');
  const hostMask = p === '32' ? 0 : (0xffffffff >>> Number(p));
  return nToIp((ipToN(ip) | hostMask) >>> 0);
}
const validIp = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every((n) => Number(n) <= 255);
const validCidr = (s) => /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(s) && validIp(s.split('/')[0]) && Number(s.split('/')[1] ?? 32) <= 32;

function flagsOf(i) {
  if (i.type === 'loopback') return `<LOOPBACK${i.up ? ',UP,LOWER_UP' : ''}>`;
  return `<BROADCAST,MULTICAST${i.up ? ',UP,LOWER_UP' : ''}>`;
}

function ifaceBlock(name, i, flags, state) {
  const hdr = `${i.idx}: ${name}: ${flagsOf(i)} mtu ${i.mtu} qdisc ${i.type === 'loopback' ? 'noqueue' : 'mq'} state ${i.type === 'loopback' ? 'UNKNOWN' : i.up ? 'UP' : 'DOWN'} group default qlen 1000\n`;
  let out = hdr + (i.type === 'loopback' ? `    link/loopback ${i.mac} brd 00:00:00:00:00:00\n` : `    link/ether ${i.mac} brd ff:ff:ff:ff:ff:ff\n    altname enp11s0\n`);
  return out;
}

function addrLines(name, i, want4, want6) {
  let out = '';
  if (want4) {
    i.addrs.forEach((a, k) => {
      if (i.type === 'loopback') out += `    inet ${a} scope host lo\n       valid_lft forever preferred_lft forever\n`;
      else out += `    inet ${a} brd ${bcast(a)} scope global ${i.nm && k === 0 ? 'noprefixroute ' : ''}${name}\n       valid_lft forever preferred_lft forever\n`;
    });
  }
  if (want6) {
    if (i.type === 'loopback') out += '    inet6 ::1/128 scope host \n       valid_lft forever preferred_lft forever\n';
    else if (i.up) out += `    inet6 ${NET.ll}/64 scope link noprefixroute \n       valid_lft forever preferred_lft forever\n`;
  }
  return out;
}

function routes(state) {
  const eth = state.os.ifaces[NET.iface];
  if (!eth.up || !eth.addrs.length) return state.os.extraRoutes ?? [];
  const [a] = eth.addrs;
  const [ip, p] = a.split('/');
  const net = nToIp((ipToN(ip) & ((0xffffffff << (32 - Number(p))) >>> 0)) >>> 0);
  const gw = state.os.gw === undefined ? NET.gw : state.os.gw;
  const out = [];
  if (gw) out.push(`default via ${gw} dev ${NET.iface} proto static metric 100 `);
  out.push(`${net}/${p} dev ${NET.iface} proto kernel scope link src ${ip} metric 100 `);
  return [...out, ...(state.os.extraRoutes ?? [])];
}

export function ip(ctx, args) {
  const { state } = ctx;
  const os = state.os;
  const opts = new Set();
  const rest = [];
  for (const a of args) {
    if (a === '-4' || a === '-6' || a === '-br' || a === '-brief' || a === '-o' || a === '-s' || a === '-c' || a === '-d' || a === '-h' || a === '-4o' || a === '-br4') opts.add(a.replace(/^-/, ''));
    else rest.push(a);
  }
  const obj = rest[0];
  const act = rest[1];
  const full = (s, ...names) => names.some((n) => n.startsWith(s) && s.length >= 1);
  const is = (cand, ...names) => cand && names.some((n) => n === cand || (n.startsWith(cand) && cand.length >= 1 && n.length > cand.length && names[0].startsWith(cand)));
  if (!obj) {
    ctx.err('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\n       ip [ -force ] -batch filename\nwhere  OBJECT := { address | link | route | neighbor | rule | maddress | mroute | tunnel | netns | tcp_metrics | token | xfrm }\n       OPTIONS := { -V[ersion] | -s[tatistics] | -d[etails] | -r[esolve] | -h[uman-readable] | -iec | -f[amily] { inet | inet6 | link } | -4 | -6 | -B | -0 | -l[oops] { maximum-addr-flush-attempts } | -o[neline] | -t[imestamp] | -ts[hort] | -b[atch] [filename] | -rc[vbuf] [size] | -n[etns] name | -N[umeric] | -a[ll] | -c[olor]}\n');
    return 255;
  }
  const brief = opts.has('br') || opts.has('brief') || opts.has('br4');
  const only4 = opts.has('4') || opts.has('4o') || opts.has('br4');
  const only6 = opts.has('6');
  if (['address', 'addr', 'a', 'ad', 'add'].includes(obj) && !['add', 'del', 'delete'].includes(act) || obj === 'a' || (obj.startsWith('addr') && !['add', 'del'].includes(act))) {
    let devs = Object.entries(os.ifaces);
    const di = rest.indexOf('dev');
    const wanted = di >= 0 ? rest[di + 1] : act && act !== 'show' && act !== 'list' ? act : null;
    if (wanted) devs = devs.filter(([n]) => n === wanted);
    if (wanted && !devs.length) {
      ctx.err(`Device "${wanted}" does not exist.\n`);
      return 1;
    }
    if (brief) {
      for (const [n, i] of devs) {
        const addrs = [...(only6 ? [] : i.addrs), ...(only4 ? [] : i.type === 'loopback' ? ['::1/128'] : i.up ? [`${NET.ll}/64`] : [])];
        ctx.out(`${pad(n, 16)} ${pad(i.type === 'loopback' ? 'UNKNOWN' : i.up ? 'UP' : 'DOWN', 14)} ${addrs.join(' ')} \n`);
      }
      return 0;
    }
    for (const [n, i] of devs) {
      ctx.out(ifaceBlock(n, i, opts, state));
      ctx.out(addrLines(n, i, !only6, !only4));
    }
    return 0;
  }
  if (['address', 'addr', 'a'].includes(obj) && ['add', 'del', 'delete'].includes(act)) {
    if (!isRoot(ctx)) {
      ctx.err('RTNETLINK answers: Operation not permitted\n');
      return 2;
    }
    const cidr = rest[2];
    const di = rest.indexOf('dev');
    const dev = di >= 0 ? rest[di + 1] : null;
    if (!cidr || !dev) {
      ctx.err('Usage: ip address {add|change|replace} IFADDR dev IFNAME\n');
      return 1;
    }
    const i = os.ifaces[dev];
    if (!i) {
      ctx.err(`Cannot find device "${dev}"\n`);
      return 1;
    }
    if (!validCidr(cidr)) {
      ctx.err(`Error: inet prefix is expected rather than "${cidr}".\n`);
      return 1;
    }
    const full = cidr.includes('/') ? cidr : `${cidr}/32`;
    if (act === 'add') {
      if (i.addrs.includes(full)) {
        ctx.err('RTNETLINK answers: File exists\n');
        return 2;
      }
      i.addrs.push(full);
    } else {
      if (!i.addrs.includes(full)) {
        ctx.err('RTNETLINK answers: Cannot assign requested address\n');
        return 2;
      }
      i.addrs.splice(i.addrs.indexOf(full), 1);
    }
    return 0;
  }
  if (['link', 'l'].includes(obj) || obj.startsWith('li')) {
    if (act === 'set') {
      if (!isRoot(ctx)) {
        ctx.err('RTNETLINK answers: Operation not permitted\n');
        return 2;
      }
      const dev = rest[2] === 'dev' ? rest[3] : rest[2];
      const i = os.ifaces[dev];
      if (!i) {
        ctx.err(`Cannot find device "${dev}"\n`);
        return 1;
      }
      if (rest.includes('up')) i.up = true;
      else if (rest.includes('down')) i.up = false;
      else if (rest.includes('mtu')) i.mtu = Number(rest[rest.indexOf('mtu') + 1]);
      return 0;
    }
    for (const [n, i] of Object.entries(os.ifaces)) {
      if (brief) ctx.out(`${pad(n, 16)} ${pad(i.type === 'loopback' ? 'UNKNOWN' : i.up ? 'UP' : 'DOWN', 14)} ${i.mac} ${flagsOf(i)} \n`);
      else ctx.out(ifaceBlock(n, i, opts, state).replace(/ group default/, ' mode DEFAULT group default'));
    }
    return 0;
  }
  if (['route', 'r', 'ro'].includes(obj) || obj.startsWith('rou')) {
    if (act === 'add' || act === 'del' || act === 'delete') {
      if (!isRoot(ctx)) {
        ctx.err('RTNETLINK answers: Operation not permitted\n');
        return 2;
      }
      if (rest[2] === 'default' && rest[3] === 'via') {
        if (act === 'add') {
          if (os.gw !== undefined && os.gw !== null || os.gw === undefined) {
            ctx.err('RTNETLINK answers: File exists\n');
            return 2;
          }
          os.gw = rest[4];
        } else os.gw = null;
        return 0;
      }
      os.extraRoutes ??= [];
      const spec = rest.slice(2).join(' ');
      if (act === 'add') os.extraRoutes.push(`${spec} `);
      else os.extraRoutes = os.extraRoutes.filter((r) => !r.startsWith(spec));
      return 0;
    }
    if (act === 'get') {
      const dst = rest[2];
      if (!validIp(dst ?? '')) {
        ctx.err(`Error: any valid address is expected rather than "${dst}".\n`);
        return 1;
      }
      const eth = os.ifaces[NET.iface];
      if (!eth.up) {
        ctx.err('RTNETLINK answers: Network is unreachable\n');
        return 2;
      }
      if (dst.startsWith('127.')) ctx.out(`local ${dst} dev lo src ${dst} uid 0 \n    cache <local> \n`);
      else if (ipToN(dst) >>> 8 === ipToN(NET.ip) >>> 8) ctx.out(`${dst} dev ${NET.iface} src ${NET.ip} uid 0 \n    cache \n`);
      else ctx.out(`${dst} via ${os.gw ?? NET.gw} dev ${NET.iface} src ${NET.ip} uid 0 \n    cache \n`);
      return 0;
    }
    ctx.out(routes(state).map((r) => r + '\n').join(''));
    return 0;
  }
  if (obj === 'neigh' || obj === 'neighbor' || obj === 'n') {
    if (os.ifaces[NET.iface].up) ctx.out(`${NET.gw} dev ${NET.iface} lladdr 00:50:56:aa:bb:cc REACHABLE \n192.168.10.5 dev ${NET.iface} lladdr 00:0c:29:11:22:33 STALE \n`);
    return 0;
  }
  ctx.err(`Object "${obj}" is unknown, try "ip help".\n`);
  return 1;
}

// ---------- ss, netstat ----------
const SERVICE_NAME = { 22: 'ssh', 80: 'http', 443: 'https', 25: 'smtp', 53: 'domain', 21: 'ftp', 3306: 'mysql', 5432: 'postgresql', 139: 'netbios-ssn', 445: 'microsoft-ds', 2049: 'nfs', 11211: 'memcache', 6379: 'redis' };

function sockets(ctx) {
  const { state } = ctx;
  const out = [];
  for (const l of listeners(state)) {
    const backlog = { 'sshd.service': 128, 'httpd.service': 511, 'nginx.service': 511, 'mariadb.service': 80, 'postgresql.service': 244 }[l.unit] ?? 128;
    out.push({ proto: l.proto, state: l.proto === 'udp' ? 'UNCONN' : 'LISTEN', rq: 0, sq: l.proto === 'udp' ? 0 : backlog, la: l.addr === '*' ? '*' : l.addr, lp: l.port, pa: l.proto === 'udp' ? '0.0.0.0' : l.addr.startsWith('[') ? '[::]' : '0.0.0.0', pp: '*', comm: l.comm, pid: l.pid, fd: 3 });
  }
  if (state.os.services['sshd.service']?.active) for (const s of state.os.sessions) out.push({ proto: 'tcp', state: 'ESTAB', rq: 0, sq: 0, la: NET.ip, lp: 22, pa: s.from, pp: 51234, comm: 'sshd', pid: s.sshPid, fd: 4 });
  if (state.os.services['chronyd.service']?.active) out.push({ proto: 'udp', state: 'UNCONN', rq: 0, sq: 0, la: NET.ip, lp: 68, pa: '0.0.0.0', pp: '*', comm: 'NetworkManager', pid: state.os.services['NetworkManager.service'].pid, fd: 25, skip: true });
  return out.filter((s) => !s.skip);
}

export function ss(ctx, args) {
  const f = new Set();
  for (const a of args) {
    if (a.startsWith('--')) {
      const m = { listening: 'l', numeric: 'n', processes: 'p', all: 'a', tcp: 't', udp: 'u', summary: 's' }[a.slice(2)];
      if (m) f.add(m);
      else {
        ctx.err(`ss: unrecognized option '${a}'\nUsage: ss [ OPTIONS ]\n`);
        return 1;
      }
    } else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
  }
  if (f.has('s')) {
    const t = sockets(ctx);
    const tcp = t.filter((x) => x.proto === 'tcp');
    ctx.out(`Total: ${180 + t.length}\nTCP:   ${tcp.length} (estab ${tcp.filter((x) => x.state === 'ESTAB').length}, closed 0, orphaned 0, timewait 0)\n\nTransport Total     IP        IPv6\nRAW\t  1         0         1        \nUDP\t  ${t.length - tcp.length}         ${t.length - tcp.length}         0        \nTCP\t  ${tcp.length}         ${tcp.length}         0        \nINET\t  ${t.length + 1}         ${t.length}         1        \nFRAG\t  0         0         0        \n`);
    return 0;
  }
  let list = sockets(ctx);
  const wantT = f.has('t');
  const wantU = f.has('u');
  if (wantT || wantU) list = list.filter((s) => (wantT && s.proto === 'tcp') || (wantU && s.proto === 'udp'));
  if (f.has('a')) list = list;
  else if (f.has('l')) list = list.filter((s) => s.state === 'LISTEN' || s.state === 'UNCONN');
  else list = list.filter((s) => s.state === 'ESTAB');
  if (f.has('4')) list = list.filter((s) => !s.la.startsWith('['));
  if (f.has('6')) list = list.filter((s) => s.la.startsWith('['));
  const port = (p) => (f.has('n') ? String(p) : SERVICE_NAME[p] ?? String(p));
  const rows = list.map((s) => ({ net: s.proto, st: s.state, rq: String(s.rq), sq: String(s.sq), l: `${s.la}:${port(s.lp)}`, p: `${s.pa}:${s.pp === '*' ? '*' : port(s.pp)}`, proc: `users:(("${s.comm}",pid=${s.pid},fd=${s.fd}))` }));
  const showNet = !wantT && !wantU;
  const w = (k, h) => Math.max(h.length, ...rows.map((r) => r[k].length));
  const wl = w('l', 'Local Address:Port');
  const wp = w('p', 'Peer Address:Port');
  const head = `${showNet ? 'Netid ' : ''}${pad('State', 8)}${pad('Recv-Q', 8)}${pad('Send-Q', 8)}${padL('Local Address:Port', wl + 1)} ${padL('Peer Address:Port', wp)} ${f.has('p') ? 'Process' : ''}`.trimEnd();
  ctx.out(head + '\n');
  for (const r of rows) ctx.out(`${showNet ? pad(r.net, 6) : ''}${pad(r.st, 8)}${pad(r.rq, 8)}${pad(r.sq, 8)}${padL(r.l, wl + 1)} ${padL(r.p, wp)} ${f.has('p') ? r.proc : ''}`.trimEnd() + '\n');
  return 0;
}

export function netstat(ctx, args) {
  const f = new Set();
  for (const a of args) if (a.startsWith('-') && !a.startsWith('--')) for (const c of a.slice(1)) f.add(c);
  if (f.has('r')) {
    ctx.out(`Kernel IP routing table\nDestination     Gateway         Genmask         Flags   MSS Window  irtt Iface\n0.0.0.0         ${NET.gw}    0.0.0.0         UG        0 0          0 ${NET.iface}\n192.168.10.0    0.0.0.0         255.255.255.0   U         0 0          0 ${NET.iface}\n`);
    return 0;
  }
  let list = sockets(ctx);
  const t = f.has('t');
  const u = f.has('u');
  if (t || u) list = list.filter((s) => (t && s.proto === 'tcp') || (u && s.proto === 'udp'));
  list = f.has('a') ? list : f.has('l') ? list.filter((s) => s.state !== 'ESTAB') : list.filter((s) => s.state === 'ESTAB');
  ctx.out(f.has('a') ? 'Active Internet connections (servers and established)\n' : f.has('l') ? 'Active Internet connections (only servers)\n' : 'Active Internet connections (w/o servers)\n');
  ctx.out(`Proto Recv-Q Send-Q Local Address           Foreign Address         State       ${f.has('p') ? 'PID/Program name    ' : ''}\n`.replace(/ +\n$/, f.has('p') ? '\n' : ' \n'));
  const num = f.has('n');
  for (const s of list) {
    const v6 = s.la.startsWith('[') || s.la === '*';
    const la = s.la === '*' ? ':::' : s.la.startsWith('[') ? s.la.replace('[::]', '::').replace(/^\[(.*)\]$/, '$1') : s.la;
    const local = `${la.endsWith(':') ? la : `${la}:`}${num ? s.lp : SERVICE_NAME[s.lp] ?? s.lp}`;
    const foreign = `${s.proto === 'udp' || s.state === 'LISTEN' ? (v6 ? ':::' : '0.0.0.0:') : s.pa + ':'}${s.pp === '*' ? '*' : s.pp}`;
    ctx.out(`${pad(s.proto + (v6 ? '6' : ''), 6)}${padL(s.rq, 6)} ${padL(s.sq, 6)} ${pad(local, 23)} ${pad(foreign, 23)} ${pad(s.proto === 'udp' ? '' : s.state, 11)} ${f.has('p') ? pad(`${s.pid}/${s.comm}`, 19) : ''}`.trimEnd() + (f.has('p') ? ' '.repeat(Math.max(0, 0)) : '') + '\n');
  }
  return 0;
}

export function ifconfig(ctx, args) {
  const { state } = ctx;
  const wantName = args.find((a) => !a.startsWith('-'));
  const all = Object.entries(state.os.ifaces).filter(([n, i]) => (wantName ? n === wantName : args.includes('-a') || i.up));
  if (wantName && !all.length) {
    ctx.err(`${wantName}: error fetching interface information: Device not found\n`);
    return 1;
  }
  const blocks = all.map(([n, i]) => {
    const [ipaddr, p] = (i.addrs[0] ?? '0.0.0.0/0').split('/');
    const mask = maskBits(Number(p)).join('.');
    let o = i.type === 'loopback' ? `${n}: flags=73<UP,LOOPBACK,RUNNING>  mtu ${i.mtu}\n` : `${n}: flags=${i.up ? '4163<UP,BROADCAST,RUNNING,MULTICAST>' : '4099<UP,BROADCAST,MULTICAST>'}  mtu ${i.mtu}\n`;
    if (i.addrs.length) o += `        inet ${ipaddr}  netmask ${mask}${i.type === 'loopback' ? '' : `  broadcast ${bcast(i.addrs[0])}`}\n`;
    if (i.type === 'loopback') o += '        inet6 ::1  prefixlen 128  scopeid 0x10<host>\n        loop  txqueuelen 1000  (Local Loopback)\n';
    else o += `        inet6 ${NET.ll}  prefixlen 64  scopeid 0x20<link>\n        ether ${i.mac}  txqueuelen 1000  (Ethernet)\n`;
    o += `        RX packets ${i.type === 'loopback' ? 96 : 41230}  bytes ${i.type === 'loopback' ? 8304 : 52164330} (${i.type === 'loopback' ? '8.1 KiB' : '49.7 MiB'})\n        RX errors 0  dropped 0  overruns 0  frame 0\n        TX packets ${i.type === 'loopback' ? 96 : 20418}  bytes ${i.type === 'loopback' ? 8304 : 2481226} (${i.type === 'loopback' ? '8.1 KiB' : '2.3 MiB'})\n        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0\n`;
    return o;
  });
  ctx.out(blocks.join('\n') + '\n');
  return 0;
}

// ---------- ping ----------
export async function ping(ctx, args) {
  const { state } = ctx;
  let count = 4;
  let size = 56;
  let host = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-c') count = Number(args[++i]);
    else if (/^-c\d+$/.test(a)) count = Number(a.slice(2));
    else if (a === '-s') size = Number(args[++i]);
    else if (a === '-i' || a === '-W' || a === '-w' || a === '-t' || a === '-I') i++;
    else if (a.startsWith('-')) continue;
    else host = a;
  }
  if (!host) {
    ctx.err('ping: usage error: Destination address required\n');
    return 2;
  }
  if (!Number.isInteger(count) || count < 1) {
    ctx.err(`ping: invalid argument: '${count}'\n`);
    return 2;
  }
  const eth = state.os.ifaces[NET.iface];
  const hostsLines = lines(readText(ctx.vfs, '/etc/hosts')).map((l) => l.trim().split(/\s+/));
  let addr = host;
  let label = host;
  if (!validIp(host)) {
    const row = hostsLines.find((r) => r.slice(1).includes(host) && validIp(r[0]));
    if (host === state.hostname || host === 'localhost') addr = host === 'localhost' ? '127.0.0.1' : NET.ip;
    else if (row) addr = row[0];
    else {
      ctx.err(`ping: ${host}: Name or service not known\n`);
      return 2;
    }
  }
  const isLocal = addr.startsWith('127.') || state.os.ifaces[NET.iface].addrs.some((a) => a.split('/')[0] === addr);
  const sameNet = ipToN(addr) >>> 8 === ipToN(NET.ip) >>> 8;
  if (!isLocal && (!eth.up || !eth.addrs.length)) {
    ctx.err('ping: connect: Network is unreachable\n');
    return 2;
  }
  const name = host === addr ? `${addr} (${addr})` : `${host} (${addr})`;
  ctx.out(`PING ${name} ${size}(${size + 28}) bytes of data.\n`);
  const times = [];
  const seed = hash(addr);
  const ttl = isLocal || sameNet ? 64 : 117;
  const base = isLocal ? 0.04 : sameNet ? 0.35 : 4.1;
  const from = host === addr ? addr : `${host} (${addr})`;
  for (let i = 1; i <= count; i++) {
    const t = base + ((seed >> (i % 8)) % 30) / (isLocal ? 1000 : sameNet ? 300 : 100);
    times.push(t);
    ctx.out(`${size + 8} bytes from ${from}: icmp_seq=${i} ttl=${ttl} time=${t.toFixed(isLocal ? 3 : 2)} ms\n`);
  }
  const mn = Math.min(...times);
  const mx = Math.max(...times);
  const avg = times.reduce((a, b) => a + b, 0) / count;
  const mdev = Math.sqrt(times.reduce((a, b) => a + (b - avg) ** 2, 0) / count);
  ctx.out(`\n--- ${host} ping statistics ---\n${count} packets transmitted, ${count} received, 0% packet loss, time ${(count - 1) * 1000 + (seed % 5)}ms\nrtt min/avg/max/mdev = ${mn.toFixed(3)}/${avg.toFixed(3)}/${mx.toFixed(3)}/${mdev.toFixed(3)} ms\n`);
  return 0;
}

// ---------- nmcli ----------
function nmTable(rows) {
  const w = [];
  for (const r of rows) r.forEach((c, i) => (w[i] = Math.max(w[i] ?? 0, c.length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c.padEnd(w[i]) + ' ' : c.padEnd(w[i] + 2))).join('')).join('\n') + '\n';
}

export function nmcli(ctx, args) {
  const { state } = ctx;
  const os = state.os;
  const conn = os.nm.conn;
  const terse = args.includes('-t') || args.includes('--terse');
  const a = args.filter((x) => !x.startsWith('-') || /^-\d/.test(x));
  const [obj, verb, ...rest] = a;
  const nmUp = os.services['NetworkManager.service']?.active;
  if (!nmUp) {
    ctx.err('Error: NetworkManager is not running.\n');
    return 8;
  }
  const eth = os.ifaces[NET.iface];
  const devRows = () => [['DEVICE', 'TYPE', 'STATE', 'CONNECTION'], [NET.iface, 'ethernet', eth.up ? 'connected' : 'disconnected', eth.up ? conn.name : '--'], ['lo', 'loopback', 'connected (externally)', 'lo']];
  if (!obj) {
    const addr = eth.addrs[0] ?? '';
    ctx.out(`${NET.iface}: ${eth.up ? `connected to ${conn.name}` : 'disconnected'}\n        "VMware VMXNET3"\n        ethernet (vmxnet3), ${eth.mac.toUpperCase()}, hw, mtu ${eth.mtu}\n`);
    if (eth.up) ctx.out(`        ip4 default\n        inet4 ${addr}\n        route4 ${addr.replace(/\.\d+\//, '.0/')} metric 100\n        route4 default via ${os.gw ?? NET.gw} metric 100\n        inet6 ${NET.ll}/64\n        route6 fe80::/64 metric 1024\n`);
    ctx.out(`\nlo: connected (externally) to lo\n        "lo"\n        loopback (unknown), 00:00:00:00:00:00, sw, mtu 65536\n        inet4 127.0.0.1/8\n        inet6 ::1/128\n\nDNS configuration:\n        servers: ${conn.dns ?? NET.dns}\n        interface: ${NET.iface}\n\nUse "nmcli device show" to get complete information about known devices and\n"nmcli connection show" to get an overview on active connection profiles.\n\nConsult nmcli(1) and nmcli-examples(7) manual pages for complete usage details.\n`);
    return 0;
  }
  const o = 'general'.startsWith(obj) && obj.length >= 1 && obj[0] === 'g' ? 'general' : 'device'.startsWith(obj) && obj[0] === 'd' ? 'device' : 'connection'.startsWith(obj) && obj[0] === 'c' ? 'connection' : 'networking'.startsWith(obj) && obj[0] === 'n' ? 'networking' : obj;
  if (o === 'general') {
    if (!verb || verb === 'status') {
      ctx.out(nmTable([['STATE', 'CONNECTIVITY', 'WIFI-HW', 'WIFI', 'WWAN-HW', 'WWAN'], [eth.up ? 'connected' : 'disconnected', eth.up ? 'full' : 'none', 'missing', 'enabled', 'missing', 'enabled']]));
      return 0;
    }
    if (verb === 'hostname') {
      ctx.out(state.hostname + '\n');
      return 0;
    }
  }
  if (o === 'networking') {
    ctx.out('enabled\n');
    return 0;
  }
  if (o === 'device') {
    if (!verb || verb === 'status') {
      ctx.out(terse ? devRows().slice(1).map((r) => r.join(':')).join('\n') + '\n' : nmTable(devRows()));
      return 0;
    }
    if (verb === 'show') {
      const name = rest[0] ?? NET.iface;
      const d = os.ifaces[name];
      if (!d) {
        ctx.err(`Error: Device '${name}' not found.\n`);
        return 10;
      }
      const rows = [['GENERAL.DEVICE', name], ['GENERAL.TYPE', d.type], ['GENERAL.HWADDR', d.mac.toUpperCase()], ['GENERAL.MTU', d.mtu], ['GENERAL.STATE', d.up ? '100 (connected)' : '30 (disconnected)'], ['GENERAL.CONNECTION', d.up && name === NET.iface ? conn.name : '--'], ['IP4.ADDRESS[1]', d.addrs[0] ?? ''], ['IP4.GATEWAY', name === NET.iface ? os.gw ?? NET.gw : '--'], ['IP4.DNS[1]', name === NET.iface ? conn.dns ?? NET.dns : '']];
      const w = Math.max(...rows.map((r) => r[0].length)) + 1;
      ctx.out(rows.map(([k, v]) => `${pad(k + ':', w + 12)}${v}\n`).join(''));
      return 0;
    }
  }
  if (o === 'connection') {
    if (!verb || verb === 'show') {
      const name = rest[0];
      if (name) {
        if (name !== conn.name) {
          ctx.err(`Error: ${name} - no such connection profile.\n`);
          return 10;
        }
        const rows = [['connection.id', conn.name], ['connection.uuid', conn.uuid], ['connection.type', '802-3-ethernet'], ['connection.interface-name', NET.iface], ['connection.autoconnect', conn.autoconnect ? 'yes' : 'no'], ['ipv4.method', conn.method], ['ipv4.dns', conn.dns ?? '--'], ['ipv4.addresses', conn.addr ?? '--'], ['ipv4.gateway', conn.gw ?? '--'], ['ipv6.method', 'auto']];
        ctx.out(rows.map(([k, v]) => `${pad(k + ':', 40)}${v}\n`).join(''));
        return 0;
      }
      ctx.out(terse ? `${conn.name}:${conn.uuid}:802-3-ethernet:${eth.up ? NET.iface : ''}\n` : nmTable([['NAME', 'UUID', 'TYPE', 'DEVICE'], [conn.name, conn.uuid, 'ethernet', eth.up ? NET.iface : '--']]));
      return 0;
    }
    if (verb === 'modify' || verb === 'mod') {
      if (!isRoot(ctx)) {
        ctx.err(`Error: Failed to modify connection '${rest[0]}': Insufficient privileges\n`);
        return 4;
      }
      const [name, ...kv] = rest;
      if (name !== conn.name) {
        ctx.err(`Error: unknown connection '${name}'.\nError: cannot modify connection '${name}': ...\n`.split('\n')[0] + '\n');
        return 10;
      }
      for (let i = 0; i < kv.length; i += 2) {
        const k = kv[i].replace(/^\+/, '');
        const v = kv[i + 1];
        if (v === undefined) {
          ctx.err(`Error: failed to modify ${k}: missing value.\n`);
          return 2;
        }
        if (k === 'ipv4.addresses') conn.addr = v;
        else if (k === 'ipv4.gateway') conn.gw = v;
        else if (k === 'ipv4.dns') conn.dns = v;
        else if (k === 'ipv4.method') conn.method = v;
        else if (k === 'connection.autoconnect') conn.autoconnect = v === 'yes';
        else {
          ctx.err(`Error: invalid or not allowed setting '${k.split('.')[0]}': 'ipv4' 외 설정은 시뮬레이터가 지원하지 않습니다.\n`.replace(/'ipv4' 외.*$/, 'property is not supported.'));
          return 2;
        }
      }
      return 0;
    }
    if (verb === 'up' || verb === 'down') {
      const name = rest[0];
      if (name !== conn.name) {
        ctx.err(`Error: unknown connection '${name}'.\n`);
        return 10;
      }
      if (!isRoot(ctx)) {
        ctx.err(`Error: Connection activation failed: Not authorized to control networking.\n`);
        return 4;
      }
      if (verb === 'down') {
        eth.up = false;
        ctx.out(`Connection '${conn.name}' successfully deactivated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/${os.nextPid++ % 9 + 1})\n`);
        return 0;
      }
      eth.up = true;
      if (conn.method === 'manual' && conn.addr) {
        eth.addrs = [conn.addr.includes('/') ? conn.addr : `${conn.addr}/24`];
        os.gw = conn.gw ?? null;
      }
      const dns = conn.dns ?? NET.dns;
      putFile(ctx.vfs, '/etc/resolv.conf', `# Generated by NetworkManager\nnameserver ${dns.split(/[ ,]/)[0]}\n`);
      ctx.out(`Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/${os.nextPid++ % 9 + 1})\n`);
      return 0;
    }
  }
  ctx.err(`Error: 이 하위 명령은 시뮬레이터가 아직 지원하지 않습니다 (${a.join(' ')}).\n`.replace(/ \(.*\)\.\n/, '.\n'));
  return 2;
}

// ---------- firewall-cmd ----------
const svcNames = Object.keys(FW_SERVICES);
const ALL_SERVICES = [...new Set([...svcNames, 'mdns', 'samba-client', 'dhcp', 'ssh', 'amqp', 'ldap', 'ldaps', 'kerberos', 'vnc-server', 'wireguard'])].sort();

function zoneText(name, z, active, fw) {
  const target = FW_ZONE_TARGET[name] ?? 'default';
  const L = (k, v) => `  ${k}: ${v}\n`;
  let o = `${name}${active ? ' (active)' : ''}\n`;
  o += L('target', target) + L('icmp-block-inversion', 'no') + L('interfaces', z.interfaces.join(' ')) + L('sources', z.sources.join(' ')) + L('services', [...z.services].sort().join(' '));
  o += L('ports', [...z.ports].sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b)).join(' ')) + L('protocols', z.protocols.join(' ')) + L('forward', 'yes') + L('masquerade', z.masquerade ? 'yes' : 'no');
  o += L('forward-ports', '') .replace(/: \n$/, ': \n') + L('source-ports', z.sourcePorts.join(' ')) + L('icmp-blocks', z.icmpBlocks.join(' '));
  o += '  rich rules: \n' + z.rich.map((r) => `\t${r}\n`).join('');
  return o;
}

function fwOut(ctx, text, status = 0) {
  ctx.out(text);
  return status;
}

export function firewallCmd(ctx, args) {
  const { state } = ctx;
  const fw = state.os.firewall;
  const opts = { perm: false, zone: null, acts: [] };
  for (const a of args) {
    if (a === '--permanent') opts.perm = true;
    else if (a.startsWith('--zone=')) opts.zone = a.slice(7);
    else if (a.startsWith('--timeout=') || a === '-q' || a === '--quiet') continue;
    else if (a.startsWith('--')) {
      const [k, ...v] = a.slice(2).split('=');
      opts.acts.push([k, v.join('=')]);
    } else {
      ctx.err(`usage: see firewall-cmd man page\nfirewall-cmd: error: unrecognized arguments: ${a}\n`);
      return 2;
    }
  }
  if (!opts.acts.length) {
    ctx.err('usage: see firewall-cmd man page\nfirewall-cmd: error: the following arguments are required\n');
    return 2;
  }
  const first = opts.acts[0][0];
  if (first === 'version') {
    ctx.out('1.3.4\n');
    return 0;
  }
  if (first === 'state') {
    if (!fw.running) {
      ctx.out('not running\n');
      return 252;
    }
    ctx.out('running\n');
    return 0;
  }
  const rootOnly = !['get-default-zone', 'get-zones', 'get-services', 'get-active-zones', 'list-all', 'list-all-zones', 'list-services', 'list-ports', 'query-service', 'query-port', 'query-masquerade', 'info-zone', 'list-rich-rules', 'list-sources', 'list-interfaces', 'list-protocols', 'zone'].includes(first);
  if (rootOnly && !isRoot(ctx)) {
    ctx.err('Authorization failed.\n    Make sure polkit agent is running or run the application as superuser.\n');
    return 2;
  }
  if (!fw.running && !(opts.perm && !['reload', 'complete-reload'].includes(first))) {
    ctx.err('FirewallD is not running\n');
    return 252;
  }
  const defaultZone = opts.perm ? fw.defaultZonePerm : fw.defaultZone;
  const zoneName = opts.zone ?? defaultZone;
  const pick = (zn) => {
    if (!fw.zones[zn]) return null;
    return opts.perm ? fw.zones[zn].perm : fw.zones[zn].rt;
  };
  let status = 0;
  let out = '';
  const needZone = () => {
    const z = pick(zoneName);
    if (!z) {
      ctx.err(`Error: INVALID_ZONE: ${zoneName}\n`);
      return null;
    }
    return z;
  };
  const active = (zn) => fw.zones[zn][opts.perm ? 'perm' : 'rt'].interfaces.length > 0 || fw.zones[zn][opts.perm ? 'perm' : 'rt'].sources.length > 0;
  for (const [act, val] of opts.acts) {
    switch (act) {
      case 'reload':
      case 'complete-reload':
        for (const z of Object.values(fw.zones)) z.rt = structuredClone(z.perm);
        fw.defaultZone = fw.defaultZonePerm;
        out += 'success\n';
        break;
      case 'runtime-to-permanent':
        for (const z of Object.values(fw.zones)) z.perm = structuredClone(z.rt);
        fw.defaultZonePerm = fw.defaultZone;
        out += 'success\n';
        break;
      case 'get-default-zone':
        out += `${fw.defaultZone}\n`;
        break;
      case 'set-default-zone':
        if (!fw.zones[val]) {
          ctx.err(`Error: INVALID_ZONE: ${val}\n`);
          status = 101;
          break;
        }
        if (fw.defaultZone === val) out += `Warning: ZONE_ALREADY_SET: ${val}\nsuccess\n`;
        else {
          for (const z of Object.values(fw.zones)) {
            const moved = z.rt.interfaces.filter((i) => z === fw.zones[fw.defaultZone]);
            void moved;
          }
          const from = fw.zones[fw.defaultZone];
          fw.zones[val].rt.interfaces.push(...from.rt.interfaces);
          from.rt.interfaces = [];
          fw.defaultZone = val;
          fw.defaultZonePerm = val;
          const fromP = fw.zones[val].perm;
          fromP.interfaces = [...fw.zones[val].rt.interfaces];
          out += 'success\n';
        }
        break;
      case 'get-zones':
        out += `${FW_ZONES.join(' ')}\n`;
        break;
      case 'get-services':
        out += `${ALL_SERVICES.join(' ')}\n`;
        break;
      case 'get-active-zones': {
        for (const zn of FW_ZONES) if (active(zn)) {
          const z = pick(zn);
          out += `${zn}\n${z.interfaces.length ? `  interfaces: ${z.interfaces.join(' ')}\n` : ''}${z.sources.length ? `  sources: ${z.sources.join(' ')}\n` : ''}`;
        }
        break;
      }
      case 'list-all':
      case 'info-zone': {
        const z = needZone();
        if (!z) return 101;
        out += zoneText(zoneName, z, active(zoneName), fw);
        break;
      }
      case 'list-all-zones':
        out += FW_ZONES.map((zn) => zoneText(zn, pick(zn), active(zn), fw)).join('\n');
        break;
      case 'list-services': {
        const z = needZone();
        if (!z) return 101;
        out += `${[...z.services].sort().join(' ')}\n`;
        break;
      }
      case 'list-ports': {
        const z = needZone();
        if (!z) return 101;
        out += `${[...z.ports].sort((a, b) => parseInt(a) - parseInt(b)).join(' ')}\n`;
        break;
      }
      case 'list-rich-rules': {
        const z = needZone();
        if (!z) return 101;
        out += z.rich.map((r) => r + '\n').join('');
        break;
      }
      case 'list-sources': {
        const z = needZone();
        if (!z) return 101;
        out += `${z.sources.join(' ')}\n`;
        break;
      }
      case 'list-interfaces': {
        const z = needZone();
        if (!z) return 101;
        out += `${z.interfaces.join(' ')}\n`;
        break;
      }
      case 'query-service':
      case 'query-port':
      case 'query-masquerade': {
        const z = needZone();
        if (!z) return 101;
        const yes = act === 'query-service' ? z.services.includes(val) : act === 'query-port' ? z.ports.includes(val) : z.masquerade;
        out += `${yes ? 'yes' : 'no'}\n`;
        if (!yes) status = 1;
        break;
      }
      case 'add-service':
      case 'remove-service': {
        const z = needZone();
        if (!z) return 101;
        if (!ALL_SERVICES.includes(val)) {
          ctx.err(`Error: INVALID_SERVICE: '${val}' not among existing services\n`);
          status = 101;
          break;
        }
        const has = z.services.includes(val);
        if (act === 'add-service') {
          if (has) out += `Warning: ALREADY_ENABLED: '${val}' already in '${zoneName}'\n`;
          else z.services.push(val);
        } else if (!has) out += `Warning: NOT_ENABLED: '${val}' not in '${zoneName}'\n`;
        else z.services.splice(z.services.indexOf(val), 1);
        out += 'success\n';
        break;
      }
      case 'add-port':
      case 'remove-port': {
        const z = needZone();
        if (!z) return 101;
        if (!/^\d{1,5}(-\d{1,5})?\/(tcp|udp|sctp|dccp)$/.test(val) || parseInt(val) > 65535 || parseInt(val) < 1) {
          ctx.err(`Error: INVALID_PORT: ${val.split('/')[0]}\n`);
          status = 101;
          break;
        }
        const has = z.ports.includes(val);
        if (act === 'add-port') {
          if (has) out += `Warning: ALREADY_ENABLED: '${val}' already in '${zoneName}'\n`;
          else z.ports.push(val);
        } else if (!has) out += `Warning: NOT_ENABLED: '${val}' not in '${zoneName}'\n`;
        else z.ports.splice(z.ports.indexOf(val), 1);
        out += 'success\n';
        break;
      }
      case 'add-source':
      case 'remove-source': {
        const z = needZone();
        if (!z) return 101;
        if (!validCidr(val)) {
          ctx.err(`Error: INVALID_ADDR: ${val}\n`);
          status = 101;
          break;
        }
        if (act === 'add-source') {
          if (z.sources.includes(val)) out += `Warning: ALREADY_ENABLED: '${val}' already bound to '${zoneName}'\n`;
          else z.sources.push(val);
        } else if (!z.sources.includes(val)) {
          ctx.err(`Error: UNKNOWN_SOURCE: ${val}\n`);
          status = 101;
          break;
        } else z.sources.splice(z.sources.indexOf(val), 1);
        out += 'success\n';
        break;
      }
      case 'add-interface':
      case 'remove-interface':
      case 'change-interface': {
        const z = needZone();
        if (!z) return 101;
        if (!state.os.ifaces[val]) {
          ctx.err(`Error: UNKNOWN_INTERFACE: '${val}' is not in any zone\n`.replace(/'.*' is not in any zone/, val));
          status = 101;
          break;
        }
        const bound = FW_ZONES.find((zn) => fw.zones[zn][opts.perm ? 'perm' : 'rt'].interfaces.includes(val));
        if (act === 'add-interface') {
          if (bound && bound !== zoneName) {
            ctx.err(`Error: ZONE_CONFLICT: '${val}' already bound to '${bound}'\n`);
            status = 111;
            break;
          }
          if (bound === zoneName) out += `Warning: ZONE_ALREADY_SET: '${val}' already bound to '${zoneName}'\n`;
          else z.interfaces.push(val);
        } else if (act === 'remove-interface') {
          if (bound !== zoneName) {
            ctx.err(`Error: UNKNOWN_INTERFACE: '${val}' is not in zone '${zoneName}'\n`.replace(/'.*' is not in zone '.*'/, val));
            status = 101;
            break;
          }
          z.interfaces.splice(z.interfaces.indexOf(val), 1);
        } else {
          if (bound) fw.zones[bound][opts.perm ? 'perm' : 'rt'].interfaces.splice(fw.zones[bound][opts.perm ? 'perm' : 'rt'].interfaces.indexOf(val), 1);
          z.interfaces.push(val);
        }
        out += 'success\n';
        break;
      }
      case 'add-masquerade':
      case 'remove-masquerade': {
        const z = needZone();
        if (!z) return 101;
        if (act === 'add-masquerade' && z.masquerade) out += `Warning: ALREADY_ENABLED: masquerade\n`;
        z.masquerade = act === 'add-masquerade';
        out += 'success\n';
        break;
      }
      case 'add-rich-rule':
      case 'remove-rich-rule': {
        const z = needZone();
        if (!z) return 101;
        if (!/^rule\s/.test(val)) {
          ctx.err(`Error: INVALID_RULE: ${val}\n`);
          status = 101;
          break;
        }
        if (act === 'add-rich-rule') {
          if (z.rich.includes(val)) out += `Warning: ALREADY_ENABLED: ${val}\n`;
          else z.rich.push(val);
        } else if (!z.rich.includes(val)) out += `Warning: NOT_ENABLED: ${val}\n`;
        else z.rich.splice(z.rich.indexOf(val), 1);
        out += 'success\n';
        break;
      }
      case 'panic-on':
        fw.panic = true;
        out += 'success\n';
        break;
      case 'panic-off':
        fw.panic = false;
        out += 'success\n';
        break;
      case 'query-panic':
        out += `${fw.panic ? 'yes' : 'no'}\n`;
        if (!fw.panic) status = 1;
        break;
      case 'zone':
        break;
      default:
        ctx.err(`usage: see firewall-cmd man page\nfirewall-cmd: error: unrecognized arguments: --${act}\n`);
        return 2;
    }
  }
  return fwOut(ctx, out, status);
}
