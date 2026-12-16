// 네트워크: ip, ss, ping, ufw, netplan, curl, wget, resolvectl, hostname
import { isRoot, table, yes, broadcast, network, validIp, parts, clock, isoDay, logEvent } from '../lib.js';

const IF_LO = 'lo';

function ifaces(state) {
  const n = state.os.net;
  return [
    { idx: 1, name: IF_LO, flags: '<LOOPBACK,UP,LOWER_UP>', mtu: 65536, qdisc: 'noqueue', state: 'UNKNOWN', mac: '00:00:00:00:00:00', brd: '00:00:00:00:00:00', v4: [{ cidr: '127.0.0.1/8', lines: 'scope host lo' }], v6: [{ cidr: '::1/128', scope: 'host noprefixroute' }] },
    {
      idx: 2, name: n.ifname, flags: n.up ? '<BROADCAST,MULTICAST,UP,LOWER_UP>' : '<BROADCAST,MULTICAST>', mtu: 1500, qdisc: 'fq_codel', state: n.up ? 'UP' : 'DOWN', mac: n.mac, brd: 'ff:ff:ff:ff:ff:ff',
      v4: n.up || n.extra?.length ? [{ cidr: `${n.ip}/${n.prefix}`, dyn: n.dhcp }, ...(n.extra ?? []).map((c) => ({ cidr: c, dyn: false }))] : [],
      v6: n.up ? [{ cidr: linkLocal(n.mac) + '/64', scope: 'link' }] : [],
    },
  ];
}

function linkLocal(mac) {
  const b = mac.split(':').map((x) => parseInt(x, 16));
  b[0] ^= 2;
  const h = (x) => x.toString(16);
  return `fe80::${h((b[0] << 8) | b[1])}:${h((b[2] << 8) | 0xff)}:fe${h(b[3]).padStart(2, '0')}:${h((b[4] << 8) | b[5])}`;
}

function ipAddrText(ctx, list, { v4 = true, v6 = true }) {
  let out = '';
  for (const i of list) {
    out += `${i.idx}: ${i.name}: ${i.flags} mtu ${i.mtu} qdisc ${i.qdisc} state ${i.state} group default qlen ${i.name === IF_LO ? 1000 : 1000}\n`;
    out += `    link/${i.name === IF_LO ? 'loopback' : 'ether'} ${i.mac} brd ${i.brd}\n`;
    if (v4) {
      for (const a of i.v4) {
        if (i.name === IF_LO) {
          out += `    inet ${a.cidr} scope host lo\n       valid_lft forever preferred_lft forever\n`;
          continue;
        }
        const [ip, p] = a.cidr.split('/');
        out += `    inet ${a.cidr} ${a.dyn ? 'metric 100 ' : ''}brd ${broadcast(ip, Number(p))} scope global ${a.dyn ? 'dynamic ' : ''}${i.name}\n       valid_lft ${a.dyn ? '86123sec preferred_lft 86123sec' : 'forever preferred_lft forever'}\n`;
      }
    }
    if (v6) for (const a of i.v6) out += `    inet6 ${a.cidr} scope ${a.scope} \n       valid_lft forever preferred_lft forever\n`;
  }
  return out;
}

function routes(state) {
  const n = state.os.net;
  if (!n.up) return [];
  const net = `${network(n.ip, n.prefix)}/${n.prefix}`;
  if (n.dhcp) return [`default via ${n.gw} dev ${n.ifname} proto dhcp src ${n.ip} metric 100 `, `${net} dev ${n.ifname} proto kernel scope link src ${n.ip} metric 100 `, `${n.gw} dev ${n.ifname} proto dhcp scope link src ${n.ip} metric 100 `];
  return [...(n.gw ? [`default via ${n.gw} dev ${n.ifname} proto static `] : []), `${net} dev ${n.ifname} proto kernel scope link src ${n.ip} `];
}

export function ip(ctx, args) {
  const { state } = ctx;
  const n = state.os.net;
  const opts = new Set();
  const rest = [];
  for (const a of args) {
    if (a === '-br' || a === '-brief' || a === '--brief') opts.add('br');
    else if (a === '-4') opts.add('4');
    else if (a === '-6') opts.add('6');
    else if (/^-(c|color|s|stats|o|oneline|d|details)$/.test(a)) opts.add(a.replace(/^-/, ''));
    else rest.push(a);
  }
  const obj = rest[0] ?? '';
  const sub = rest[1] ?? 'show';
  const is = (full, ...abbr) => [full, ...abbr].includes(obj);
  if (!obj) {
    ctx.err('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\n       ip [ -force ] -batch filename\nwhere  OBJECT := { address | addrlabel | amtrelay | fou | help | ila | ioam | l2tp | link |\n                   macsec | maddress | monitor | mptcp | mroute | mrule | neighbor | neighbour |\n                   netconf | netns | nexthop | ntable | ntbl | route | rule | sr | stats | tap |\n                   tcpmetrics | token | tunnel | tuntap | vrf | vxlan | xfrm }\n       OPTIONS := { -V[ersion] | -s[tatistics] | -d[etails] | -r[esolve] |\n                    -h[uman-readable] | -iec | -j[son] | -p[retty] |\n                    -f[amily] { inet | inet6 | mpls | bridge | link } |\n                    -4 | -6 | -M | -B | -0 |\n                    -l[oops] { maximum-addr-flush-attempts } | -br[ief] |\n                    -o[neline] | -t[imestamp] | -ts[hort] | -b[atch] [filename] |\n                    -rc[vbuf] [size] | -n[etns] name | -N[umeric] | -a[ll] |\n                    -c[olor]}\n');
    return 1;
  }
  const list = ifaces(state);
  if (is('address', 'addr', 'a')) {
    if (sub === 'show' || sub === 'list' || sub === 'ls' || sub === 's' || sub === 'l' || !['add', 'del', 'delete', 'flush'].includes(sub)) {
      const dev = rest.includes('dev') ? rest[rest.indexOf('dev') + 1] : (rest[1] && !['show', 'list', 'ls', 's', 'l'].includes(rest[1]) ? rest[1] : rest[2] && rest[1] !== 'dev' ? rest[2] : null);
      const target = dev ? list.filter((i) => i.name === dev) : list;
      if (dev && !target.length) {
        ctx.err(`Device "${dev}" does not exist.\n`);
        return 1;
      }
      if (opts.has('br')) {
        for (const i of target) {
          const addrs = [...(opts.has('6') ? [] : i.v4.map((a) => a.cidr)), ...(opts.has('4') ? [] : i.v6.map((a) => a.cidr))];
          ctx.out(`${i.name.padEnd(16)} ${i.state.padEnd(14)} ${addrs.join(' ')} \n`.replace(/ {2,}\n$/, ' \n'));
        }
        return 0;
      }
      ctx.out(ipAddrText(ctx, target, { v4: !opts.has('6'), v6: !opts.has('4') }));
      return 0;
    }
    if (!isRoot(ctx)) {
      ctx.err('RTNETLINK answers: Operation not permitted\n');
      return 2;
    }
    const cidr = rest[2];
    const dev = rest[rest.indexOf('dev') + 1];
    if (!cidr || !dev) {
      ctx.err('Usage: ip address {add|change|replace} IFADDR dev IFNAME [ LIFETIME ]\n');
      return 1;
    }
    if (dev !== n.ifname && dev !== IF_LO) {
      ctx.err(`Cannot find device "${dev}"\n`);
      return 1;
    }
    const [addr, p] = cidr.split('/');
    if (!validIp(addr) || !(Number(p) >= 0 && Number(p) <= 32)) {
      ctx.err(`Error: any valid prefix is expected rather than "${cidr}".\n`);
      return 1;
    }
    n.extra ??= [];
    if (sub === 'add') {
      if (n.extra.includes(cidr) || cidr === `${n.ip}/${n.prefix}`) {
        ctx.err('RTNETLINK answers: File exists\n');
        return 2;
      }
      n.extra.push(cidr);
    } else if (n.extra.includes(cidr)) n.extra = n.extra.filter((c) => c !== cidr);
    else {
      ctx.err('RTNETLINK answers: Cannot assign requested address\n');
      return 2;
    }
    return 0;
  }
  if (is('link', 'l')) {
    if (sub === 'set') {
      if (!isRoot(ctx)) {
        ctx.err('RTNETLINK answers: Operation not permitted\n');
        return 2;
      }
      const dev = rest[2] === 'dev' ? rest[3] : rest[2];
      if (dev !== n.ifname) {
        ctx.err(`Cannot find device "${dev}"\n`);
        return 1;
      }
      if (rest.includes('up')) n.up = true;
      else if (rest.includes('down')) n.up = false;
      return 0;
    }
    if (opts.has('br')) {
      for (const i of list) ctx.out(`${i.name.padEnd(16)} ${i.state.padEnd(14)} ${i.mac} ${i.flags} \n`);
      return 0;
    }
    for (const i of list) ctx.out(`${i.idx}: ${i.name}: ${i.flags} mtu ${i.mtu} qdisc ${i.qdisc} state ${i.state} mode DEFAULT group default qlen 1000\n    link/${i.name === IF_LO ? 'loopback' : 'ether'} ${i.mac} brd ${i.brd}\n`);
    return 0;
  }
  if (is('route', 'r', 'ro')) {
    if (sub === 'show' || sub === 'list' || sub === 'ls' || !sub) {
      for (const r of routes(state)) ctx.out(r + '\n');
      return 0;
    }
    if (!isRoot(ctx)) {
      ctx.err('RTNETLINK answers: Operation not permitted\n');
      return 2;
    }
    ctx.err(`ip route ${sub}: 이 하위 명령은 시뮬레이터가 아직 지원하지 않습니다\n`);
    return 2;
  }
  if (is('neighbour', 'neighbor', 'neigh', 'n')) {
    if (n.up) ctx.out(`${n.gw} dev ${n.ifname} lladdr 52:54:00:12:35:02 REACHABLE \n`);
    return 0;
  }
  ctx.err(`Object "${obj}" is unknown, try "ip help".\n`);
  return 1;
}

// ---- ss ----
const SERV = { 22: 'ssh', 80: 'http', 443: 'https', 53: 'domain', 3306: 'mysql', 5432: 'postgresql', 21: 'ftp', 68: 'bootpc', 123: 'ntp', 6379: 'redis' };

export function ss(ctx, args) {
  const { state } = ctx;
  const f = new Set();
  for (const a of args) {
    if (a.startsWith('--')) f.add(a.slice(2));
    else if (a.startsWith('-')) for (const c of a.slice(1)) f.add(c);
  }
  const has = (k, l) => f.has(k) || f.has(l);
  if (has('s', 'summary')) {
    ctx.out('Total: 189\nTCP:   4 (estab 1, closed 0, orphaned 0, timewait 0)\n\nTransport Total     IP        IPv6\nRAW\t  1         0         1        \nUDP\t  3         2         1        \nTCP\t  4         3         1        \nINET\t  8         5         3        \nFRAG\t  0         0         0        \n');
    return 0;
  }
  let tcp = has('t', 'tcp');
  let udp = has('u', 'udp');
  if (!tcp && !udp) {
    tcp = true;
    udp = true;
  }
  const listen = has('l', 'listening');
  const all = has('a', 'all');
  const num = has('n', 'numeric');
  const proc = has('p', 'processes');
  const noHead = has('H', 'no-header');
  const v4only = has('4', 'ipv4');
  const v6only = has('6', 'ipv6');
  const showProc = proc && isRoot(ctx);
  const rows = [];
  const portName = (p) => (num ? String(p) : SERV[p] ?? String(p));
  const svcs = Object.values(state.os.services).filter((s) => s.active === 'active');
  const addrOf = (a) => (a === '*' ? '*' : a);
  if (tcp && (listen || all || !udp || true)) {
    if (listen || all) {
      for (const s of svcs) {
        for (const [pr, addr, port, pname] of s.listen) {
          if (pr !== 'tcp') continue;
          const v6 = addr.startsWith('[');
          if ((v4only && v6) || (v6only && !v6)) continue;
          const peer = v6 ? '[::]:*' : '0.0.0.0:*';
          rows.push(['tcp', 'LISTEN', '0', port === 22 || port === 80 ? '511' : '4096', `${addrOf(addr)}:${portName(port)}`, peer, showProc ? `users:(("${pname}",pid=${s.pid ?? 0},fd=${port === 22 ? 3 : 6}))` : '']);
        }
      }
    }
    if (!listen || all) {
      const l = state.os.logins.find((x) => x.out === null);
      if (l && state.os.net.up) rows.push(['tcp', 'ESTAB', '0', '0', `${state.os.net.ip}:${portName(22)}`, `${l.from}:51234`, showProc ? 'users:(("sshd",pid=1100,fd=4),("sshd",pid=1180,fd=4))' : '']);
    }
  }
  if (udp && (listen || all)) {
    rows.push(['udp', 'UNCONN', '0', '0', `127.0.0.54:${portName(53)}`, '0.0.0.0:*', showProc ? 'users:(("systemd-resolve",pid=592,fd=15))' : '']);
    rows.push(['udp', 'UNCONN', '0', '0', `127.0.0.53%lo:${portName(53)}`, '0.0.0.0:*', showProc ? 'users:(("systemd-resolve",pid=592,fd=13))' : '']);
    rows.push(['udp', 'UNCONN', '0', '0', `${state.os.net.ip}%${state.os.net.ifname}:${portName(68)}`, '0.0.0.0:*', showProc ? 'users:(("systemd-network",pid=590,fd=22))' : '']);
  }
  const both = tcp && udp;
  const cols = [...(both ? [{ h: 'Netid' }] : []), { h: 'State' }, { h: 'Recv-Q', align: 'r' }, { h: 'Send-Q', align: 'r' }, { h: 'Local Address:Port', align: 'r' }, { h: 'Peer Address:Port', align: 'r' }, { h: 'Process' }];
  const data = rows.map((r) => (both ? r : r.slice(1)));
  const out = table(cols, data, { sep: ' ' });
  ctx.out(noHead ? out.split('\n').slice(1).join('\n') : out);
  return 0;
}

// ---- ping ----
const HOSTS = { localhost: '127.0.0.1', 'ip6-localhost': '::1', 'google.com': '142.250.76.46', 'naver.com': '223.130.200.104', 'ubuntu.com': '185.125.190.20', 'archive.ubuntu.com': '185.125.190.36', 'security.ubuntu.com': '185.125.190.82', 'github.com': '20.200.245.247', 'dns.google': '8.8.8.8', 'one.one.one.one': '1.1.1.1' };

export function resolveHost(state, h) {
  if (validIp(h)) return h;
  if (h === state.hostname) return state.os.net.ip;
  return HOSTS[h] ?? null;
}

export async function ping(ctx, args) {
  const { state } = ctx;
  let count = null;
  let host = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-c') count = Number(args[++i]);
    else if (/^-c\d+$/.test(a)) count = Number(a.slice(2));
    else if (['-i', '-W', '-w', '-s', '-t', '-I'].includes(a)) i++;
    else if (a.startsWith('-')) continue;
    else host = a;
  }
  if (!host) {
    ctx.err('ping: usage error: Destination address required\n');
    return 2;
  }
  if (count !== null && !(count >= 1)) {
    ctx.err(`ping: invalid argument: '${count}'\n`);
    return 2;
  }
  const addr = resolveHost(state, host);
  if (!addr) {
    ctx.err(`ping: ${host}: Name or service not known\n`);
    return 2;
  }
  const local = addr.startsWith('127.') || addr === '::1' || addr === state.os.net.ip;
  const gw = addr === state.os.net.gw;
  if (!local && !state.os.net.up) {
    ctx.err('ping: connect: Network is unreachable\n');
    return 2;
  }
  const n = count ?? 5;
  const named = !validIp(host);
  ctx.out(`PING ${host} (${addr}) 56(84) bytes of data.\n`);
  const times = [];
  for (let s = 1; s <= n; s++) {
    const t = local ? 0.03 + (s % 3) * 0.004 : gw ? 0.52 + (s % 4) * 0.07 : 30.9 + ((s * 7) % 11) / 10;
    times.push(t);
    const from = local && named ? `${host} (${addr})` : addr === '127.0.0.1' ? 'localhost (127.0.0.1)' : addr;
    ctx.out(`64 bytes from ${local && host === 'localhost' ? 'localhost (127.0.0.1)' : from}: icmp_seq=${s} ttl=${local || gw ? 64 : 118} time=${t.toFixed(local ? 3 : 1)} ms\n`);
  }
  if (count === null) ctx.out('^C\n');
  const min = Math.min(...times);
  const max = Math.max(...times);
  const avg = times.reduce((a, b) => a + b, 0) / n;
  const mdev = Math.sqrt(times.reduce((a, b) => a + (b - avg) ** 2, 0) / n);
  const d = local ? 3 : 1;
  ctx.out(`\n--- ${host} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss, time ${(n - 1) * 1001 + 3}ms\nrtt min/avg/max/mdev = ${min.toFixed(d + (local ? 0 : 0))}/${avg.toFixed(d)}/${max.toFixed(d)}/${mdev.toFixed(d)} ms\n`);
  return 0;
}

export function hostname(ctx, args) {
  const { state } = ctx;
  const flag = args.find((a) => a.startsWith('-'));
  const name = args.find((a) => !a.startsWith('-'));
  if (name) {
    if (!isRoot(ctx)) {
      ctx.err('hostname: you must be root to change the host name\n');
      return 1;
    }
    state.hostname = name;
    return 0;
  }
  if (flag === '-I' || flag === '--all-ip-addresses') ctx.out(state.os.net.up ? `${state.os.net.ip} \n` : '\n');
  else if (flag === '-i' || flag === '--ip-address') ctx.out('127.0.1.1\n');
  else if (flag === '-s' || flag === '--short') ctx.out(state.hostname.split('.')[0] + '\n');
  else if (flag === '-d' || flag === '--domain') ctx.out('\n');
  else if (flag === '-f' || flag === '--fqdn' || flag === '--long') ctx.out(state.hostname + '\n');
  else if (flag) {
    ctx.err(`hostname: invalid option -- '${flag.replace(/^-+/, '')}'\nUsage: hostname [-b] {hostname|-F file}         set host name (from file)\n       hostname [-a|-A|-d|-f|-i|-I|-s|-y]       display formatted name\n       hostname                                 display host name\n`);
    return 1;
  } else ctx.out(state.hostname + '\n');
  return 0;
}

// ---- ufw ----
const APPS = {
  OpenSSH: { title: 'Secure shell server, an rshd replacement', desc: 'OpenSSH is a free implementation of the Secure Shell protocol.', ports: '22/tcp', pkg: 'openssh-server' },
  'Nginx HTTP': { title: 'Web Server', desc: 'Small, but very powerful and efficient web server', ports: '80/tcp', pkg: 'nginx' },
  'Nginx HTTPS': { title: 'Web Server (HTTPS)', desc: 'Small, but very powerful and efficient web server', ports: '443/tcp', pkg: 'nginx' },
  'Nginx Full': { title: 'Web Server (HTTP,HTTPS)', desc: 'Small, but very powerful and efficient web server', ports: '80,443/tcp', pkg: 'nginx' },
  Apache: { title: 'Web Server', desc: 'Apache v2 is the next generation of the omnipresent Apache web server.', ports: '80/tcp', pkg: 'apache2' },
  'Apache Full': { title: 'Web Server (HTTP,HTTPS)', desc: 'Apache v2 is the next generation of the omnipresent Apache web server.', ports: '80,443/tcp', pkg: 'apache2' },
  'Apache Secure': { title: 'Web Server (HTTPS)', desc: 'Apache v2 is the next generation of the omnipresent Apache web server.', ports: '443/tcp', pkg: 'apache2' },
};
const SERVICES = { ssh: '22/tcp', http: '80/tcp', https: '443/tcp', ftp: '21/tcp', smtp: '25/tcp', domain: '53', mysql: '3306/tcp', postgresql: '5432/tcp', telnet: '23/tcp', ntp: '123/udp' };

function availableApps(state) {
  return Object.keys(APPS).filter((a) => state.os.packages[APPS[a].pkg]?.status === 'ii');
}

function parsePortSpec(spec) {
  const m = /^(\d+(?::\d+)?(?:,\d+(?::\d+)?)*)(?:\/(tcp|udp))?$/.exec(spec);
  if (!m) return null;
  for (const p of m[1].split(/[,:]/)) if (Number(p) < 1 || Number(p) > 65535) return { bad: p };
  return { port: m[1], proto: m[2] ?? null };
}

function ruleText(r) {
  if (r.app) return r.app;
  if (r.port) return r.port + (r.proto ? `/${r.proto}` : '');
  return 'Anywhere';
}

function ufwStatusRows(state) {
  const rows = [];
  for (const r of state.os.ufw.rules) {
    rows.push({ r, v6: false });
    if (r.from === 'Anywhere' && !r.v4only) rows.push({ r, v6: true });
  }
  return rows;
}

function actionText(r, long) {
  return long ? `${r.action} ${r.dir === 'out' ? 'OUT' : 'IN'}` : r.action;
}

function ufwStatus(ctx, mode) {
  const { state } = ctx;
  const u = state.os.ufw;
  if (!u.enabled) {
    ctx.out('Status: inactive\n');
    return 0;
  }
  let out = 'Status: active\n';
  if (mode === 'verbose') out += `Logging: ${u.logging === 'off' ? 'off' : `on (${u.logging})`}\nDefault: ${u.defaults.incoming} (incoming), ${u.defaults.outgoing} (outgoing), ${u.defaults.routed} (routed)\nNew profiles: skip\n`;
  const rows = ufwStatusRows(state);
  if (!rows.length) {
    ctx.out(out);
    return 0;
  }
  const numbered = mode === 'numbered';
  const long = mode === 'verbose' || numbered;
  const to = rows.map(({ r, v6 }) => ruleText(r) + (v6 ? ' (v6)' : ''));
  const fr = rows.map(({ r, v6 }) => (r.from === 'Anywhere' ? 'Anywhere' + (v6 ? ' (v6)' : '') : r.from));
  const wTo = Math.max(26, ...to.map((s) => s.length)) + 1;
  const wAct = long ? 12 : 12;
  const pre = numbered ? '     ' : '';
  out += `\n${pre}${'To'.padEnd(wTo)}${'Action'.padEnd(wAct)}From\n${pre}${'--'.padEnd(wTo)}${'------'.padEnd(wAct)}----\n`;
  rows.forEach(({ r }, i) => {
    out += `${numbered ? `[${String(i + 1).padStart(2)}] ` : ''}${to[i].padEnd(wTo)}${actionText(r, long).padEnd(wAct)}${fr[i]}\n`;
  });
  ctx.out(out);
  return 0;
}

function ufwWrite(ctx) {
  const { state, vfs } = ctx;
  vfs.writeFile('/etc/ufw/ufw.conf', '/', `ENABLED=${state.os.ufw.enabled ? 'yes' : 'no'}\nLOGLEVEL=${state.os.ufw.logging}\n`);
}

function parseRule(ctx, action, args) {
  const { state } = ctx;
  let rest = [...args];
  let dir = 'in';
  if (rest[0] === 'in' || rest[0] === 'out') dir = rest.shift();
  const r = { action: action.toUpperCase(), dir, from: 'Anywhere', port: null, proto: null, app: null, v4only: false };
  if (!rest.length) return { err: 'ERROR: Wrong number of arguments' };
  if (rest.includes('from') || rest.includes('to') || rest.includes('proto') || rest.includes('port')) {
    let i = 0;
    while (i < rest.length) {
      const k = rest[i];
      const v = rest[i + 1];
      if (k === 'from') {
        if (v !== 'any') {
          r.from = v;
          r.v4only = !v.includes(':');
        }
        i += 2;
      } else if (k === 'to') {
        i += 2;
      } else if (k === 'port') {
        const ps = parsePortSpec(v);
        if (!ps || ps.bad) return { err: `ERROR: Bad port '${ps?.bad ?? v}'` };
        r.port = ps.port;
        i += 2;
      } else if (k === 'proto') {
        r.proto = v;
        i += 2;
      } else if (k === 'app') {
        r.app = v;
        i += 2;
      } else return { err: 'ERROR: Invalid syntax' };
    }
    if (r.from !== 'Anywhere' && !validIp(r.from.split('/')[0])) return { err: `ERROR: Bad source address` };
    return { r };
  }
  const spec = rest[0];
  if (APPS[spec]) {
    if (!availableApps(state).includes(spec)) return { err: `ERROR: Could not find a profile matching '${spec}'` };
    r.app = spec;
    return { r };
  }
  if (SERVICES[spec]) {
    const ps = parsePortSpec(SERVICES[spec]);
    r.port = ps.port;
    r.proto = ps.proto;
    return { r };
  }
  const ps = parsePortSpec(spec);
  if (!ps) return { err: /^[A-Za-z]/.test(spec) ? `ERROR: Could not find a profile matching '${spec}'` : `ERROR: Bad port '${spec}'` };
  if (ps.bad) return { err: `ERROR: Bad port '${ps.bad}'` };
  r.port = ps.port;
  r.proto = ps.proto;
  return { r };
}

const sameRule = (a, b) => a.action === b.action && a.from === b.from && a.port === b.port && a.proto === b.proto && a.app === b.app && a.dir === b.dir;
const ruleLabel = (r) => `${r.action.toLowerCase()} ${r.app ? `'${r.app}'` : ''}${r.from !== 'Anywhere' ? `from ${r.from} ` : ''}${r.port ? `${r.from !== 'Anywhere' ? 'to any port ' : ''}${r.port}${r.proto ? (r.from !== 'Anywhere' ? ` proto ${r.proto}` : `/${r.proto}`) : ''}` : ''}`.trim();

export async function ufw(ctx, args) {
  const { state } = ctx;
  const u = state.os.ufw;
  const sub = args[0];
  if (sub === 'version' || sub === '--version') {
    ctx.out('ufw 0.36.2\nCopyright 2008-2023 Canonical Ltd.\n');
    return 0;
  }
  if (!sub || sub === '--help' || sub === 'help') {
    ctx.out('\nUsage: ufw COMMAND\n\nCommands:\n enable                          enables the firewall\n disable                         disables the firewall\n default ARG                     set default policy\n logging LEVEL                   set logging to LEVEL\n allow ARGS                      add allow rule\n deny ARGS                       add deny rule\n reject ARGS                     add reject rule\n limit ARGS                      add limit rule\n delete RULE|NUM                 delete RULE\n insert NUM RULE                 insert RULE at NUM\n prepend RULE                    prepend RULE\n route RULE                      add route RULE\n route delete RULE|NUM           delete route RULE\n route insert NUM RULE           insert route RULE at NUM\n reload                          reload firewall\n reset                           reset firewall\n status                          show firewall status\n status numbered                 show firewall status as numbered list of RULES\n status verbose                  show verbose firewall status\n show ARG                        show firewall report\n version                         display version information\n\nApplication profile commands:\n app list                        list application profiles\n app info PROFILE                show information on PROFILE\n app update PROFILE              update PROFILE\n app default ARG                 set default application policy\n\n');
    return sub ? 0 : 1;
  }
  if (!isRoot(ctx)) {
    ctx.err('ERROR: You need to be root to run this script\n');
    return 1;
  }
  if (sub === 'status') return ufwStatus(ctx, args[1]);
  if (sub === 'enable') {
    if (!u.enabled) {
      const a = await ctx.ask('Command may disrupt existing ssh connections. Proceed with operation (y|n)? ');
      if (!yes(a)) {
        ctx.out('Aborted\n');
        return 0;
      }
    }
    u.enabled = true;
    ufwWrite(ctx);
    ctx.out('Firewall is active and enabled on system startup\n');
    return 0;
  }
  if (sub === 'disable') {
    u.enabled = false;
    ufwWrite(ctx);
    ctx.out('Firewall stopped and disabled on system startup\n');
    return 0;
  }
  if (sub === 'reload') {
    ctx.out(u.enabled ? 'Firewall reloaded\n' : 'Firewall not enabled (skipping reload)\n');
    return 0;
  }
  if (sub === 'reset') {
    const a = await ctx.ask('Resetting all rules to installed defaults. Proceed with operation (y|n)? ');
    if (!yes(a)) {
      ctx.out('Aborted\n');
      return 0;
    }
    const x = parts(ctx.vfs.now(), state.tz);
    const ts = `${x.year}${String(x.mo).padStart(2, '0')}${String(x.day).padStart(2, '0')}_${x.hh}${x.mm}${x.ss}`;
    for (const f of ['user.rules', 'before.rules', 'after.rules', 'user6.rules', 'before6.rules', 'after6.rules']) ctx.out(`Backing up '${f}' to '/etc/ufw/${f}.${ts}'\n`);
    ctx.out('\n');
    u.rules = [];
    u.enabled = false;
    u.defaults = { incoming: 'deny', outgoing: 'allow', routed: 'disabled' };
    ufwWrite(ctx);
    return 0;
  }
  if (sub === 'logging') {
    const l = args[1];
    if (!['on', 'off', 'low', 'medium', 'high', 'full'].includes(l)) {
      ctx.err('ERROR: Invalid logging level\n');
      return 1;
    }
    u.logging = l === 'on' ? 'low' : l;
    ufwWrite(ctx);
    ctx.out(l === 'off' ? 'Logging disabled\n' : 'Logging enabled\n');
    return 0;
  }
  if (sub === 'default') {
    const [, pol, d] = args;
    if (!['allow', 'deny', 'reject'].includes(pol) || !['incoming', 'outgoing', 'routed'].includes(d)) {
      ctx.err('ERROR: Invalid syntax\n');
      return 1;
    }
    u.defaults[d] = pol;
    ctx.out(`Default ${d} policy changed to '${pol}'\n(be sure to update your rules accordingly)\n`);
    return 0;
  }
  if (sub === 'show') {
    if (args[1] === 'added') {
      ctx.out(`Added user rules (see 'ufw status' for running firewall):\n${u.rules.length ? u.rules.map((r) => `ufw ${ruleLabel(r)}`).join('\n') : '(None)'}\n`);
      return 0;
    }
    ctx.err(`ufw show ${args[1] ?? ''}: 이 보고서는 시뮬레이터가 아직 지원하지 않습니다\n`);
    return 1;
  }
  if (sub === 'app') {
    if (args[1] === 'list') {
      const a = availableApps(state);
      ctx.out(a.length ? `Available applications:\n${a.map((x) => `  ${x}`).join('\n')}\n` : 'Available applications:\n');
      return 0;
    }
    if (args[1] === 'info') {
      const p = APPS[args[2]];
      if (!p || !availableApps(state).includes(args[2])) {
        ctx.err(`ERROR: Could not find profile '${args[2] ?? ''}'\n`);
        return 1;
      }
      ctx.out(`Profile: ${args[2]}\nTitle: ${p.title}\nDescription: ${p.desc}\n\n${p.ports.includes(',') ? 'Ports' : 'Port'}:\n  ${p.ports}\n`);
      return 0;
    }
    ctx.err('ERROR: Invalid syntax\n');
    return 1;
  }
  if (['allow', 'deny', 'reject', 'limit'].includes(sub)) {
    const { r, err } = parseRule(ctx, sub, args.slice(1));
    if (err) {
      ctx.err(err + '\n');
      return 1;
    }
    const exists = u.rules.some((x) => sameRule(x, r));
    const v6 = r.from === 'Anywhere' && !r.v4only;
    const word = exists ? 'Skipping adding existing rule' : u.enabled ? 'Rule added' : 'Rules updated';
    if (!exists) u.rules.push(r);
    ctx.out(`${word}${exists || u.enabled ? '' : ''}\n`);
    if (v6) ctx.out(`${exists ? 'Skipping adding existing rule' : u.enabled ? 'Rule added' : 'Rules updated'} (v6)\n`);
    return 0;
  }
  if (sub === 'delete') {
    const rest = args.slice(1);
    if (/^\d+$/.test(rest[0] ?? '')) {
      const rows = ufwStatusRows(state);
      const row = rows[Number(rest[0]) - 1];
      if (!row) {
        ctx.err(`ERROR: Could not find rule '${rest[0]}'\n`);
        return 1;
      }
      const a = await ctx.ask(`Deleting:\n ${ruleLabel(row.r)}${row.v6 ? ' (v6)' : ''}\nProceed with operation (y|n)? `);
      if (!yes(a)) {
        ctx.out('Aborted\n');
        return 0;
      }
      if (!row.v6 || row.r.v4only) {
        const sibling = rows.some((x) => x.r === row.r && x.v6);
        if (!sibling) u.rules = u.rules.filter((x) => x !== row.r);
        else row.r.v4only = false;
      }
      if (row.v6) {
        const sibling = rows.some((x) => x.r === row.r && !x.v6);
        if (!sibling) u.rules = u.rules.filter((x) => x !== row.r);
      }
      ctx.out(`Rule deleted${row.v6 ? ' (v6)' : ''}\n`);
      if (!row.v6 && !row.r.v4only && rows.some((x) => x.r === row.r && x.v6)) {
        /* 번호로 지운 v4 항목만 지운 것처럼 보이도록 v6 짝은 남긴다 */
      }
      return 0;
    }
    const { r, err } = parseRule(ctx, rest[0] ?? '', rest.slice(1));
    if (err) {
      ctx.err(err + '\n');
      return 1;
    }
    const idx = u.rules.findIndex((x) => sameRule(x, r));
    const v6 = r.from === 'Anywhere' && !r.v4only;
    if (idx < 0) {
      ctx.err(`Could not delete non-existent rule${v6 ? '\nCould not delete non-existent rule (v6)' : ''}\n`);
      return 0;
    }
    u.rules.splice(idx, 1);
    ctx.out(`Rule deleted${v6 ? '\nRule deleted (v6)' : ''}\n`);
    return 0;
  }
  ctx.err('ERROR: Invalid syntax\n');
  return 1;
}

// ---- netplan ----
const clone = (o) => JSON.parse(JSON.stringify(o));

function yamlLines(v, indent = 0) {
  const pad = ' '.repeat(indent);
  const out = [];
  for (const [k, val] of Object.entries(v)) {
    if (Array.isArray(val)) {
      out.push(`${pad}${k}:`);
      for (const it of val) {
        if (it && typeof it === 'object') {
          const sub = yamlLines(it, indent + 2);
          out.push(`${pad}- ${sub[0].trimStart()}`, ...sub.slice(1));
        } else out.push(`${pad}- ${scalar(it)}`);
      }
    } else if (val && typeof val === 'object') {
      out.push(`${pad}${k}:`, ...yamlLines(val, indent + 2));
    } else out.push(`${pad}${k}: ${scalar(val)}`);
  }
  return out;
}
const scalar = (x) => (typeof x === 'string' && /[:#{}[\],&*!|>'"%@`]/.test(x) && !/^[\d.:/a-fA-F]+$/.test(x) ? `"${x}"` : String(x));

function parseFlow(s) {
  let i = 0;
  const ws = () => { while (s[i] === ' ') i++; };
  const val = () => {
    ws();
    if (s[i] === '[') {
      i++;
      const arr = [];
      ws();
      while (s[i] !== ']') {
        arr.push(val());
        ws();
        if (s[i] === ',') i++;
        ws();
        if (i >= s.length) throw new Error('unterminated');
      }
      i++;
      return arr;
    }
    if (s[i] === '{') {
      i++;
      const o = {};
      ws();
      while (s[i] !== '}') {
        let k = '';
        while (s[i] !== ':' && i < s.length) k += s[i++];
        i++;
        o[k.trim()] = val();
        ws();
        if (s[i] === ',') i++;
        ws();
        if (i >= s.length) throw new Error('unterminated');
      }
      i++;
      return o;
    }
    let t = '';
    while (i < s.length && !',]}'.includes(s[i])) t += s[i++];
    t = t.trim();
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (/^-?\d+$/.test(t)) return Number(t);
    return t.replace(/^["']|["']$/g, '');
  };
  const r = val();
  return r;
}

function deepMerge(a, b) {
  const out = clone(a);
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = deepMerge(out[k], v);
    else out[k] = clone(v);
  }
  return out;
}

const effective = (state) => deepMerge(state.os.netplan.network, state.os.netplanSet ?? {});

function netplanApply(ctx) {
  const { state } = ctx;
  const eff = effective(state);
  const e = eff.ethernets?.[state.os.net.ifname];
  const n = state.os.net;
  if (!e) return;
  if (e.dhcp4 === false || e.dhcp4 === undefined) {
    const a = (e.addresses ?? []).find((x) => /^\d+\.\d+\.\d+\.\d+\/\d+$/.test(String(x)));
    if (a) {
      n.dhcp = false;
      [n.ip, n.prefix] = String(a).split('/');
      n.prefix = Number(n.prefix);
    }
    const dr = (e.routes ?? []).find((r) => r.to === 'default' || r.to === '0.0.0.0/0');
    n.gw = dr?.via ?? e.gateway4 ?? n.gw;
    if (e.nameservers?.addresses) n.dns = e.nameservers.addresses;
  } else if (e.dhcp4 === true && !n.dhcp) {
    n.dhcp = true;
    n.ip = '192.168.0.50';
    n.prefix = 24;
    n.gw = '192.168.0.1';
  }
  logEvent(ctx, { ident: 'systemd-networkd', pid: 590, unit: 'systemd-networkd.service', msg: `${n.ifname}: Reconfiguring with /run/systemd/network/10-netplan-${n.ifname}.network.` });
}

export async function netplan(ctx, args) {
  const { state, vfs } = ctx;
  const sub = args[0];
  if (!sub) {
    ctx.err('usage: /usr/sbin/netplan  [-h] [--debug] <command> ...\n\nTool for configuring networks through YAML\n\npositional arguments:\n  <command>\n    help      Show this help message\n    apply     Apply current netplan config to running system\n    generate  Generate backend specific configuration files from /etc/netplan/*.yaml\n    get       Get a setting by specifying a nested key like "ethernets.eth0.addresses", or "all"\n    info      Show available feature levels and version of installed netplan\n    ip        Retrieve IP information from the system\n    set       Add new setting by specifying a dotted key=value pair like ethernets.eth0.dhcp4=true\n    rebind    Rebind SR-IOV virtual functions of given interfaces to their driver\n    status    Query networking state of the running system\n    try       Try to apply a new netplan config to running system, with automatic rollback\n');
    return 1;
  }
  const eff = effective(state);
  if (sub === 'get') {
    const key = args[1];
    let node = { network: eff };
    if (key && key !== 'all') {
      node = eff;
      for (const k of key.replace(/^network\./, '').split('.')) node = node?.[k];
      if (node === undefined) {
        ctx.out('null\n');
        return 0;
      }
    }
    if (node === null || typeof node !== 'object') ctx.out(`${scalar(node)}\n`);
    else ctx.out(yamlLines(Array.isArray(node) ? { x: node } : node).join('\n').replace(/^x:\n/, '') + '\n');
    return 0;
  }
  if (sub === 'status') {
    const n = state.os.net;
    ctx.out(`     Online state: ${n.up ? 'online' : 'offline'}\n    DNS Addresses: 127.0.0.53 (stub)\n       DNS Search: .\n\n●  1: lo ethernet UNKNOWN/UP (unmanaged)\n      MAC Address: 00:00:00:00:00:00\n        Addresses: 127.0.0.1/8\n                   ::1/128\n\n●  2: ${n.ifname} ethernet ${n.up ? 'UP' : 'DOWN'} (networkd: ${n.ifname})\n      MAC Address: ${n.mac} (Intel Corporation)\n        Addresses: ${n.ip}/${n.prefix} (${n.dhcp ? 'dhcp' : 'static'})\n                   ${linkLocal(n.mac)}/64 (link)\n    DNS Addresses: ${n.dns.join(', ')}\n           Routes: default via ${n.gw} from ${n.ip} metric 100 (${n.dhcp ? 'dhcp' : 'static'})\n                   ${network(n.ip, n.prefix)}/${n.prefix} from ${n.ip} metric 100 (link)\n\n`);
    return 0;
  }
  if (sub === 'info') {
    ctx.out('features:\n  - dhcp-use-domains\n  - ipv6-mtu\nnetplan.io:\n  website: https://netplan.io/\n  features:\n  - generate\n');
    return 0;
  }
  if (sub === 'ip') {
    ctx.out(`${state.os.net.ip}\n`);
    return 0;
  }
  if (['apply', 'try', 'generate', 'set'].includes(sub) && !isRoot(ctx)) {
    ctx.err(sub === 'set' ? 'Error: Permission denied: need root to write /etc/netplan\n' : `Error: ${sub}: must be run as root\n`);
    return 1;
  }
  if (sub === 'generate') return 0;
  if (sub === 'apply') {
    netplanApply(ctx);
    return 0;
  }
  if (sub === 'try') {
    ctx.out('Do you want to keep these settings?\n\n\nPress ENTER before the timeout to accept the new configuration\n\n\nChanges will revert in 120 seconds\n');
    await ctx.ask('');
    netplanApply(ctx);
    ctx.out('Configuration accepted.\n');
    return 0;
  }
  if (sub === 'set') {
    const kv = args.slice(1).filter((a) => !a.startsWith('--'));
    if (!kv.length || !kv[0].includes('=')) {
      ctx.err('Error: invalid syntax: expected key=value\n');
      return 1;
    }
    const eq = kv[0].indexOf('=');
    const path = kv[0].slice(0, eq).replace(/^network\./, '').split('.');
    let value;
    try {
      value = parseFlow(kv[0].slice(eq + 1));
    } catch (e) {
      if (!(e instanceof Error) || e.message !== 'unterminated') throw e;
      ctx.err('Error: failed to parse value\n');
      return 1;
    }
    const set = state.os.netplanSet ?? {};
    let cur = set;
    path.slice(0, -1).forEach((k) => { cur[k] ??= {}; cur = cur[k]; });
    if (value === '' || value === null) delete cur[path.at(-1)];
    else cur[path.at(-1)] = value;
    state.os.netplanSet = set;
    vfs.writeFile('/etc/netplan/70-netplan-set.yaml', '/', yamlLines({ network: set }).join('\n') + '\n', { mode: 0o600 });
    vfs.stat('/etc/netplan/70-netplan-set.yaml', '/').mode = 0o600;
    return 0;
  }
  ctx.err(`usage: /usr/sbin/netplan  [-h] [--debug] <command> ...\n/usr/sbin/netplan: error: argument <command>: invalid choice: '${sub}'\n`);
  return 2;
}

export function resolvectl(ctx, args) {
  const n = ctx.state.os.net;
  const sub = args[0] ?? 'status';
  if (sub === 'status') {
    ctx.out(`Global\n       Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\nresolv.conf mode: stub\n\nLink 2 (${n.ifname})\n    Current Scopes: DNS\n         Protocols: +DefaultRoute -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\nCurrent DNS Server: ${n.dns[0] === '127.0.0.53' ? n.gw : n.dns[0]}\n       DNS Servers: ${n.dns[0] === '127.0.0.53' ? n.gw : n.dns.join(' ')}\n`);
    return 0;
  }
  ctx.err(`resolvectl ${sub}: 이 하위 명령은 시뮬레이터가 아직 지원하지 않습니다\n`);
  return 1;
}

// ---- curl, wget ----
function httpDate(d) {
  return d.toUTCString();
}

function webServer(ctx) {
  const sv = ctx.state.os.services.nginx;
  const ap = ctx.state.os.services.apache2;
  if (sv?.active === 'active') return 'nginx';
  if (ap?.active === 'active') return 'apache2';
  return null;
}

function fetchUrl(ctx, raw) {
  const m = /^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/.exec(raw);
  if (!m) return { err: 'malformed' };
  const [, scheme = 'http', host, portS, path = '/'] = m;
  const port = Number(portS ?? (scheme === 'https' ? 443 : 80));
  const addr = resolveHost(ctx.state, host);
  if (!addr) return { err: 'resolve', host, port };
  const local = addr.startsWith('127.') || addr === ctx.state.os.net.ip || addr === '::1';
  if (!local) return { err: 'external', host, port };
  const srv = port === 80 ? webServer(ctx) : null;
  if (!srv) return { err: 'refused', host, port, addr };
  return { srv, host, port, path, addr };
}

function pageFor(ctx, f) {
  const { vfs } = ctx;
  if (f.srv === 'nginx') {
    if (f.path === '/' || f.path === '/index.nginx-debian.html') {
      const n = vfs.stat('/var/www/html/index.nginx-debian.html', '/');
      if (n) return { code: 200, text: 'OK', type: 'text/html', body: n.content, mtime: n.mtime, server: 'nginx/1.24.0 (Ubuntu)' };
    }
    return { code: 404, text: 'Not Found', type: 'text/html', body: '<html>\r\n<head><title>404 Not Found</title></head>\r\n<body>\r\n<center><h1>404 Not Found</h1></center>\r\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\r\n</body>\r\n</html>\r\n'.replace(/\r\n/g, '\n'), mtime: null, server: 'nginx/1.24.0 (Ubuntu)' };
  }
  return null;
}

export function curl(ctx, args) {
  const { state, vfs } = ctx;
  let head = false;
  let silent = false;
  let out = null;
  let url = null;
  let remoteName = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-I' || a === '--head') head = true;
    else if (a === '-s' || a === '--silent' || a === '-sS' || a === '-S') silent = true;
    else if (a === '-o' || a === '--output') out = args[++i];
    else if (a === '-O') remoteName = true;
    else if (['-X', '-H', '-d', '-u', '-A', '-m', '-w', '--max-time'].includes(a)) i++;
    else if (a.startsWith('-')) continue;
    else url = a;
  }
  if (!url) {
    ctx.err("curl: try 'curl --help' or 'curl --manual' for more information\n");
    return 2;
  }
  const f = fetchUrl(ctx, url);
  const e = (s) => { if (!silent || f.err !== 'refused') ctx.err(s); };
  if (f.err === 'malformed') {
    ctx.err(`curl: (3) URL rejected: Malformed input to a URL function\n`);
    return 3;
  }
  if (f.err === 'resolve') {
    e(`curl: (6) Could not resolve host: ${f.host}\n`);
    return 6;
  }
  if (f.err === 'external') {
    ctx.err(`curl: ${f.host}: 시뮬레이터는 외부 서버의 응답을 만들지 않습니다 (localhost와 이 서버 주소만 지원)\n`);
    return 7;
  }
  if (f.err === 'refused') {
    e(`curl: (7) Failed to connect to ${f.host} port ${f.port} after 0 ms: Couldn't connect to server\n`);
    return 7;
  }
  const pg = pageFor(ctx, f);
  if (!pg) {
    ctx.err('curl: 이 웹 서버의 응답은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 1;
  }
  if (head) {
    ctx.out(`HTTP/1.1 ${pg.code} ${pg.text}\nServer: ${pg.server}\nDate: ${httpDate(vfs.now())}\nContent-Type: ${pg.type}\nContent-Length: ${new TextEncoder().encode(pg.body).length}\n${pg.mtime ? `Last-Modified: ${httpDate(pg.mtime)}\n` : ''}Connection: keep-alive\n${pg.mtime ? 'ETag: "6580b3a7-267"\n' : ''}${pg.mtime ? 'Accept-Ranges: bytes\n' : ''}\n`.replace(/\n/g, '\r\n').replace(/\r\n/g, '\n'));
    return 0;
  }
  if (remoteName) out = f.path.split('/').pop() || 'index.html';
  if (out) {
    vfs.writeFile(out, state.cwd, pg.body, { owner: state.user, group: state.user });
    if (!silent) ctx.err(`  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n100   ${String(pg.body.length).padEnd(4)}  100   ${String(pg.body.length).padEnd(4)}    0     0  ${pg.body.length * 100}      0 --:--:-- --:--:-- --:--:-- ${pg.body.length * 100}\n`);
  } else ctx.out(pg.body);
  return 0;
}

export function wget(ctx, args) {
  const { state, vfs } = ctx;
  const url = args.filter((a) => !a.startsWith('-')).at(-1);
  const oi = args.indexOf('-O');
  if (!url) {
    ctx.err('wget: missing URL\nUsage: wget [OPTION]... [URL]...\n\nTry `wget --help\' for more options.\n');
    return 1;
  }
  const f = fetchUrl(ctx, url);
  const d = vfs.now();
  const ts = `${isoDay(d, state.tz)} ${clock(d, state.tz)}`;
  ctx.err(`--${ts}--  ${/^https?:/.test(url) ? url : `http://${url}`}\n`);
  if (f.err === 'resolve' || f.err === 'malformed') {
    ctx.err(`Resolving ${f.host ?? url} (${f.host ?? url})... failed: Name or service not known.\nwget: unable to resolve host address ‘${f.host ?? url}’\n`);
    return 4;
  }
  if (f.err === 'external') {
    ctx.err(`wget: ${f.host}: 시뮬레이터는 외부 서버의 응답을 만들지 않습니다\n`);
    return 4;
  }
  if (f.err === 'refused') {
    ctx.err(`Resolving ${f.host} (${f.host})... ${f.addr ?? '127.0.0.1'}\nConnecting to ${f.host} (${f.host})|${f.addr ?? '127.0.0.1'}|:${f.port}... failed: Connection refused.\n`);
    return 4;
  }
  const pg = pageFor(ctx, f);
  ctx.err(`Resolving ${f.host} (${f.host})... ${f.addr}\nConnecting to ${f.host} (${f.host})|${f.addr}|:${f.port}... connected.\nHTTP request sent, awaiting response... ${pg.code} ${pg.text}\n`);
  if (pg.code !== 200) {
    ctx.err(`${ts} ERROR ${pg.code}: ${pg.text}.\n`);
    return 8;
  }
  const name = oi >= 0 ? args[oi + 1] : f.path.split('/').pop() || 'index.html';
  const len = new TextEncoder().encode(pg.body).length;
  vfs.writeFile(name, state.cwd, pg.body, { owner: state.user, group: state.user });
  ctx.err(`Length: ${len} (${len}) [${pg.type}]\nSaving to: ‘${name}’\n\n${name.padEnd(19)} 100%[===================>]     ${len}  --.-KB/s    in 0s      \n\n${ts} (${(len / 10).toFixed(1)} MB/s) - ‘${name}’ saved [${len}/${len}]\n\n`);
  return 0;
}

