import { BASE_PACKAGES, BASE_DEPS, UNITS, BOOT_ENABLED, BOOT_ACTIVE, REPOS, FW_ZONES, FW_ZONE_DEFAULT_SERVICES, SELINUX_BOOLEANS, UPDATES } from './data.js';
import { writeShadow } from './ops.js';
import { strftime, daysSince1970, uuidFrom, putFile, readText, lines } from './lib.js';

export const INSTALLED = new Date('2026-05-12T09:23:00+09:00');
export const MEM = { totalKB: 3813116, cacheKB: 388776, baseUsedKB: 300000, swapKB: 4194300, shared: 8444 };
export const NET = { iface: 'ens192', mac: '00:50:56:9a:1b:2c', ip: '192.168.10.25', prefix: 24, gw: '192.168.10.1', dns: '192.168.10.1', ll: 'fe80::250:56ff:fe9a:1b2c' };

export function unitFileText(name, u) {
  const base = name.replace(/\.service$/, '');
  return `[Unit]
Description=${u.desc}
After=network.target

[Service]
Type=${u.oneshot ? 'oneshot' : 'simple'}
ExecStart=${u.exec ?? '/usr/bin/' + base}

[Install]
WantedBy=multi-user.target
`;
}

export function unitPath(name) {
  return `/usr/lib/systemd/system/${name.replace(/^([^@]*@)[^.]*\./, '$1.')}`;
}

export function enableLinkPath(name) {
  return name.startsWith('getty@') ? `/etc/systemd/system/getty.target.wants/${name}` : `/etc/systemd/system/multi-user.target.wants/${name}`;
}

function newPid(os) {
  return os.nextPid++;
}

export function syslogDate(d, state) {
  return strftime(d, state, '%b %e %T');
}

// 저널과 /var/log 파일에 한 줄을 남긴다. file: messages | secure | cron | null
export function logEvent(state, vfs, { ident, pid, msg, unit = null, prio = 6, file = 'messages', kernel = false }) {
  const t = vfs.now();
  state.os.journal.push({ t, ident, pid, msg, unit, prio, kernel });
  if (!file) return;
  const path = `/var/log/${file}`;
  const node = vfs.stat(path, '/');
  const line = `${syslogDate(t, state)} ${state.hostname} ${ident}${pid ? `[${pid}]` : ''}: ${msg}\n`;
  if (node) {
    node.content += line;
    node.mtime = t;
  } else putFile(vfs, path, line, { mode: 0o600 });
}

function fileOf(ident) {
  if (['sshd', 'sudo', 'su', 'useradd', 'usermod', 'userdel', 'groupadd', 'groupdel', 'groupmod', 'passwd', 'chage', 'gpasswd', 'login'].includes(ident)) return 'secure';
  if (ident === 'CROND' || ident === 'crontab') return 'cron';
  return 'messages';
}

export function logAuto(state, vfs, ident, pid, msg, extra = {}) {
  logEvent(state, vfs, { ident, pid, msg, file: fileOf(ident), ...extra });
}

function bootJournal(os, state, boot, now) {
  const J = os.journal;
  const add = (sec, ident, pid, msg, unit = null, prio = 6, kernel = false) => J.push({ t: new Date(boot.getTime() + sec * 1000), ident, pid, msg, unit, prio, kernel });
  add(0, 'kernel', 0, 'Linux version 5.14.0-611.el9.x86_64 #1 SMP PREEMPT_DYNAMIC Tue Nov 11 08:00:00 UTC 2026', null, 6, true);
  add(0, 'kernel', 0, 'Command line: BOOT_IMAGE=(hd0,msdos1)/vmlinuz-5.14.0-611.el9.x86_64 root=/dev/mapper/rl-root ro crashkernel=1G-4G:192M,4G-64G:256M,64G-:512M resume=/dev/mapper/rl-swap rd.lvm.lv=rl/root rd.lvm.lv=rl/swap rhgb quiet', null, 6, true);
  add(1, 'kernel', 0, 'x86/fpu: Supporting XSAVE feature 0x001: \'x87 floating point registers\'', null, 6, true);
  add(2, 'kernel', 0, 'XFS (dm-0): Mounting V5 Filesystem', null, 6, true);
  add(3, 'kernel', 0, 'XFS (dm-0): Ending clean mount', null, 6, true);
  add(4, 'systemd', 1, 'systemd 252-51.el9_6.2 running in system mode (+PAM +AUDIT +SELINUX -APPARMOR +IMA +SMACK +SECCOMP +GCRYPT +GNUTLS +OPENSSL +ACL +BLKID +CURL +ELFUTILS +FIDO2 +IDN2 -IDN -IPTC +KMOD +LIBCRYPTSETUP +LIBFDISK +PCRE2 -PWQUALITY +P11KIT -QRENCODE +TPM2 +BZIP2 +LZ4 +XZ +ZLIB +ZSTD -BPF_FRAMEWORK +XKBCOMMON +UTMP +SYSVINIT default-hierarchy=unified)');
  add(4, 'systemd', 1, 'Detected virtualization vmware.');
  add(4, 'systemd', 1, 'Detected architecture x86-64.');
  add(5, 'systemd', 1, `Hostname set to <${state.hostname}>.`);
  let s = 6;
  for (const name of BOOT_ACTIVE) {
    const u = UNITS[name];
    if (name.startsWith('systemd-')) continue;
    add(s, 'systemd', 1, `Starting ${u.desc}...`, name);
    s += 1;
    if (u.ready) add(s, 'sshd', os.services[name].pid, u.ready, name);
    if (name === 'sshd.service') add(s, 'sshd', os.services[name].pid, 'Server listening on :: port 22.', name);
    if (name === 'chronyd.service') add(s, 'chronyd', os.services[name].pid, 'chronyd version 4.6.1 starting (+CMDMON +NTP +REFCLOCK +RTC +PRIVDROP +SCFILTER +SIGND +ASYNCDNS +NTS +SECHASH +IPV6 +DEBUG)', name);
    if (name === 'NetworkManager.service') add(s, 'NetworkManager', os.services[name].pid, '<info>  [1765850001.1234] NetworkManager (version 1.52.0-3.el9_6) is starting... (boot:1a2b3c4d)', name);
    if (name === 'firewalld.service') add(s, 'firewalld', os.services[name].pid, 'WARNING: AllowZoneDrifting is enabled. This is considered an insecure configuration option. It will be removed in a future release. Please consider disabling it now.', name, 4);
    add(s, 'systemd', 1, `Started ${u.desc}.`, name);
    s += 1;
  }
  add(s, 'systemd', 1, 'Reached target Multi-User System.');
  add(s + 1, 'systemd', 1, 'Startup finished in 1.021s (kernel) + 4.885s (initrd) + 12.731s (userspace) = 18.637s.');
  const login = new Date(now.getTime() - 15 * 60000);
  const secs = (login - boot) / 1000;
  add(secs, 'sshd', 1388, 'Accepted password for root from 192.168.10.5 port 51234 ssh2', 'sshd.service');
  add(secs, 'sshd', 1388, 'pam_unix(sshd:session): session opened for user root(uid=0) by (uid=0)', 'sshd.service');
  add(secs, 'systemd-logind', 812, 'New session 1 of user root.');
  add(secs, 'systemd', 1, 'Started Session 1 of User root.');
}

function bootLogFiles(os, state, vfs) {
  const byFile = { messages: '', secure: '', cron: '' };
  for (const e of os.journal) {
    if (e.kernel && !e.t) continue;
    const f = e.kernel ? 'messages' : fileOf(e.ident);
    byFile[f] += `${syslogDate(e.t, state)} ${state.hostname} ${e.ident}${e.pid ? `[${e.pid}]` : ''}: ${e.msg}\n`;
  }
  byFile.cron += `${syslogDate(new Date(os.boot.getTime() + 20000), state)} ${state.hostname} crond[${os.services['crond.service'].pid}]: (CRON) STARTUP (1.5.7)\n`;
  for (const [f, text] of Object.entries(byFile)) putFile(vfs, `/var/log/${f}`, text, { mode: 0o600 });
  putFile(vfs, '/var/log/dnf.log', `${strftime(INSTALLED, state, '%Y-%m-%dT%H:%M:%S%z')} INFO --- logging initialized ---\n`, { mode: 0o644 });
  putFile(vfs, '/var/log/lastlog', '', { mode: 0o644 });
  putFile(vfs, '/var/log/wtmp', '', { mode: 0o664 });
}

export function cpuInfoText() {
  let out = '';
  for (let i = 0; i < 2; i++) {
    out += `processor\t: ${i}
vendor_id\t: GenuineIntel
cpu family\t: 6
model\t\t: 85
model name\t: Intel(R) Xeon(R) Gold 6248R CPU @ 3.00GHz
stepping\t: 7
cpu MHz\t\t: 2999.998
cache size\t: 36608 KB
physical id\t: ${i}
siblings\t: 1
core id\t\t: 0
cpu cores\t: 1
flags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush mmx fxsr sse sse2 ss syscall nx pdpe1gb rdtscp lm constant_tsc arch_perfmon nopl xtopology tsc_reliable nonstop_tsc cpuid pni pclmulqdq ssse3 fma cx16 pcid sse4_1 sse4_2 x2apic movbe popcnt aes xsave avx f16c rdrand hypervisor lahf_lm abm 3dnowprefetch ssbd ibrs ibpb stibp fsgsbase avx2 bmi2 invpcid avx512f avx512dq avx512cd avx512bw avx512vl
bogomips\t: 5999.99
address sizes\t: 43 bits physical, 48 bits virtual

`;
  }
  return out;
}

export function memStats(state) {
  const used = MEM.baseUsedKB + svcRss(state);
  const cache = state.os.cacheKB;
  const free = MEM.totalKB - used - cache;
  return { total: MEM.totalKB, used, free, shared: MEM.shared, cache, avail: free + Math.floor(cache * 0.8), swapTotal: MEM.swapKB, swapUsed: 0 };
}

function svcRss(state) {
  let r = 0;
  for (const [name, s] of Object.entries(state.os.services)) {
    const u = UNITS[name];
    if (!s.active || !u || u.static || BOOT_ENABLED.includes(name)) continue;
    r += u.rss + (u.workers ?? 0) * 6000;
  }
  return r;
}

export function loadAvg(state) {
  const n = Object.values(state.os.services).filter((s) => s.active).length;
  return [0.0 + (n % 3) * 0.01, 0.01, 0.05];
}

// 프로세스 표. 서비스 상태에서 계산한다.
export function procList(state) {
  const os = state.os;
  const boot = os.boot;
  const total = MEM.totalKB;
  const out = [];
  const add = (p) => out.push({ ppid: 1, user: 'root', cpu: 0, vsz: 0, rss: 0, tty: '?', stat: 'S', start: boot, time: '0:00', comm: '', ...p, mem: Math.round(((p.rss ?? 0) / total) * 1000) / 10 });
  add({ pid: 1, ppid: 0, vsz: 173412, rss: 17400, stat: 'Ss', time: '0:03', cmd: '/usr/lib/systemd/systemd --switched-root --system --deserialize 31', comm: 'systemd' });
  const kthreads = [[2, 'kthreadd', 0], [3, 'rcu_gp', 2], [4, 'rcu_par_gp', 2], [6, 'kworker/0:0H-events_highpri', 2], [9, 'mm_percpu_wq', 2], [10, 'rcu_tasks_kthre', 2], [12, 'ksoftirqd/0', 2], [13, 'rcu_preempt', 2], [14, 'migration/0', 2], [15, 'cpuhp/0', 2], [16, 'cpuhp/1', 2], [17, 'migration/1', 2], [18, 'ksoftirqd/1', 2], [25, 'kdevtmpfs', 2], [27, 'kauditd', 2], [102, 'kswapd0', 2], [175, 'xfsaild/dm-0', 2], [240, 'kworker/1:1H-kblockd', 2]];
  for (const [pid, name] of kthreads) add({ pid, ppid: 2, stat: pid === 2 ? 'S' : 'I<', cmd: `[${name}]`, comm: name });
  for (const [name, s] of Object.entries(os.services)) {
    const u = UNITS[name];
    if (!s.active || !u || u.oneshot) continue;
    const root = u.user === 'root';
    add({ pid: s.pid, user: u.user, ppid: 1, vsz: u.rss * 5 + 8000, rss: u.rss, tty: u.tty ?? '?', stat: u.tty ? 'Ss+' : 'Ssl', start: s.since, time: '0:00', cmd: u.cmd, comm: u.comm, unit: name, root });
    for (let i = 0; i < (u.workers ?? 0); i++) {
      add({ pid: s.pid + 1 + i, user: u.workerUser ?? u.user, ppid: s.pid, vsz: u.rss * 5 + 8000, rss: Math.floor(u.rss * 0.6), stat: 'S', start: s.since, cmd: u.workerCmd ?? u.cmd, comm: u.comm, unit: name });
    }
  }
  for (const s of os.sessions) {
    add({ pid: s.sshPid, ppid: os.services['sshd.service']?.pid ?? 1, vsz: 19400, rss: 7600, stat: 'Ss', start: s.login, cmd: `sshd: ${s.user} [priv]`, comm: 'sshd' });
    add({ pid: s.sshPid + 4, user: s.user, ppid: s.sshPid, vsz: 19600, rss: 5500, stat: 'S', start: s.login, cmd: `sshd: ${s.user}@${s.tty}`, comm: 'sshd' });
    add({ pid: s.bashPid, user: s.user, ppid: s.sshPid + 4, vsz: 227660, rss: 5300, tty: s.tty, stat: 'Ss', start: s.login, cmd: '-bash', comm: 'bash', session: true });
  }
  return out.sort((a, b) => a.pid - b.pid);
}

export function initState(state, vfs) {
  const now = vfs.now();
  const boot = new Date(now.getTime() - ((2 * 24 + 4) * 3600 + 17 * 60 + 9) * 1000);
  const services = {};
  let pid = 600;
  for (const [name, u] of Object.entries(UNITS)) {
    const installed = BASE_PACKAGES.some((p) => p.name === u.pkg);
    if (!installed) continue;
    const on = BOOT_ACTIVE.includes(name);
    services[name] = { active: on, failed: false, enabled: BOOT_ENABLED.includes(name) ? 'enabled' : u.static ? 'static' : 'disabled', pid: on ? (pid += 29 + (name.length % 7)) : 0, since: new Date(boot.getTime() + 8000 + (pid % 40) * 1000) };
  }
  const packages = {};
  for (const b of BASE_PACKAGES) packages[b.name] = { ...b, installed: INSTALLED, reason: 'user', size: Math.max(50, b.files.length * 200), deps: BASE_DEPS[b.name] ?? [], epoch: b.epoch ?? 0 };
  state.os = {
    boot,
    bootId: uuidFrom('boot').replace(/-/g, ''),
    machineId: uuidFrom('machine').replace(/-/g, ''),
    nextPid: 1500,
    selinux: 'Enforcing',
    selinuxConfig: 'enforcing',
    booleans: { ...SELINUX_BOOLEANS },
    passwords: { root: 'rocky' },
    suStack: [],
    sudoLecture: {},
    sudoCache: null,
    packages,
    repos: Object.fromEntries(REPOS.map(([id, name, on]) => [id, { name, enabled: on }])),
    updates: Object.fromEntries(UPDATES.map(([n, ver, rel]) => [n, { ver, rel }])),
    cacheKB: MEM.cacheKB,
    dnfHistory: [{ id: 1, cmd: '', date: INSTALLED, action: 'Install', altered: 337, flag: 'EE' }],
    metaCheck: new Date(now.getTime() - 12 * 60000 - 34000),
    services,
    journal: [],
    sessions: [{ user: 'root', tty: 'pts/0', from: '192.168.10.5', login: new Date(now.getTime() - 15 * 60000), sshPid: 1388, bashPid: 1393 }],
    wtmp: [],
    ntp: true,
    ifaces: {
      lo: { idx: 1, up: true, mac: '00:00:00:00:00:00', mtu: 65536, addrs: ['127.0.0.1/8'], type: 'loopback' },
      [NET.iface]: { idx: 2, up: true, mac: NET.mac, mtu: 1500, addrs: [`${NET.ip}/${NET.prefix}`], type: 'ethernet' },
    },
    nm: { conn: { name: NET.iface, uuid: uuidFrom('conn-ens192'), device: NET.iface, method: 'auto', addr: null, gw: null, dns: null, autoconnect: true } },
    firewall: makeFirewall(),
    mounts: [],
    cron: { root: [] },
    shadow: { root: { hash: '$6$rounds=100000$simulat$Xk3yQ0v1h8Zr5mWc2nPd7sLtUe9aBf4gHj6KoIpNqRw1VxYz3CuDlEi8MtSbOa5FhGjKn2PqRsTuVwXyZ0123456789abcdefghij', last: daysSince1970(INSTALLED), min: 0, max: 99999, warn: 7, inact: -1, expire: -1, locked: false } },
    umask: '0022',
    env: {},
    unitMasked: {},
    defaultTarget: 'multi-user.target',
    localeLang: 'en_US.UTF-8',
  };
  const os = state.os;
  os.sessions[0].tty = 'pts/0';
  bootJournal(os, state, boot, now);
  loadPasswdDb(state, vfs);
  for (const name of Object.keys(services)) {
    const u = UNITS[name];
    if (u.static) continue;
    putFile(vfs, unitPath(name), unitFileText(name, u));
  }
  for (const name of BOOT_ENABLED) {
    const dir = enableLinkPath(name).replace(/\/[^/]+$/, '');
    vfs.mkdirp(dir, '/');
    vfs.symlink(enableLinkPath(name), unitPath(name));
  }
  populateProc(state, vfs);
  bootLogFiles(os, state, vfs);
  seedMounts(os);
  writeShadow(state, vfs);
  state.user = 'root';
}

function makeFirewall() {
  const zones = {};
  for (const z of FW_ZONES) {
    const base = () => ({ services: [...(FW_ZONE_DEFAULT_SERVICES[z] ?? [])], ports: [], protocols: [], interfaces: z === 'public' ? [NET.iface] : [], sources: [], rich: [], masquerade: false, forwardPorts: [], icmpBlocks: [], sourcePorts: [] });
    zones[z] = { rt: base(), perm: base() };
  }
  return { running: true, defaultZone: 'public', defaultZonePerm: 'public', zones, panic: false };
}

export function passwdRows(vfs) {
  return lines(readText(vfs, '/etc/passwd')).map((l) => l.split(':'));
}

function loadPasswdDb(state, vfs) {
  const os = state.os;
  os.userInfo = {};
  for (const r of passwdRows(vfs)) {
    os.userInfo[r[0]] = { comment: r[4], home: r[5], shell: r[6] };
    const gname = lines(readText(vfs, '/etc/group')).map((g) => g.split(':')).find((g) => g[2] === r[3])?.[0] ?? r[0];
    if (!state.users[r[0]]) state.users[r[0]] = { uid: Number(r[2]), gid: Number(r[3]), groups: [gname] };
    os.shadow[r[0]] ??= { hash: r[0] === 'root' ? '!!' : '*', last: daysSince1970(INSTALLED), min: 0, max: 99999, warn: 7, inact: -1, expire: -1, locked: r[0] !== 'root' };
  }
  for (const g of lines(readText(vfs, '/etc/group'))) {
    const [name, , gid, members] = g.split(':');
    if (!(name in state.gids)) {
      state.gids[name] = Number(gid);
      state.groups.push(name);
    }
    for (const m of (members ?? '').split(',').filter(Boolean)) if (state.users[m] && !state.users[m].groups.includes(name)) state.users[m].groups.push(name);
  }
}

function populateProc(state, vfs) {
  const m = memStats(state);
  const up = (vfs.now() - state.os.boot) / 1000;
  const meminfo = `MemTotal:       ${String(m.total).padStart(8)} kB
MemFree:        ${String(m.free).padStart(8)} kB
MemAvailable:   ${String(m.avail).padStart(8)} kB
Buffers:            2144 kB
Cached:         ${String(m.cache - 2144).padStart(8)} kB
SwapCached:            0 kB
SwapTotal:      ${String(m.swapTotal).padStart(8)} kB
SwapFree:       ${String(m.swapTotal).padStart(8)} kB
Shmem:              ${String(m.shared).padStart(4)} kB
`;
  for (const d of ['proc', 'sys']) vfs.mkdirp('/' + d, '/');
  putFile(vfs, '/proc/meminfo', meminfo);
  putFile(vfs, '/proc/cpuinfo', cpuInfoText());
  putFile(vfs, '/proc/version', 'Linux version 5.14.0-611.el9.x86_64 (mockbuild@build) (gcc (GCC) 11.5.0 20240719 (Red Hat 11.5.0-5), GNU ld version 2.35.2-54.el9) #1 SMP PREEMPT_DYNAMIC Tue Nov 11 08:00:00 UTC 2026\n');
  putFile(vfs, '/proc/uptime', `${up.toFixed(2)} ${(up * 1.9).toFixed(2)}\n`);
  putFile(vfs, '/proc/loadavg', '0.00 0.01 0.05 1/130 1500\n');
  putFile(vfs, '/proc/cmdline', 'BOOT_IMAGE=(hd0,msdos1)/vmlinuz-5.14.0-611.el9.x86_64 root=/dev/mapper/rl-root ro crashkernel=1G-4G:192M,4G-64G:256M,64G-:512M resume=/dev/mapper/rl-swap rd.lvm.lv=rl/root rd.lvm.lv=rl/swap rhgb quiet\n');
}

export function seedMounts(os) {
  os.mounts = [
    { dev: '/dev/mapper/rl-root', mp: '/', type: 'xfs', opts: 'rw,seclabel,relatime,attr2,inode64,logbufs=8,logbsize=32k,noquota', sizeKB: 36678660, usedKB: 2535400 },
    { dev: '/dev/sda1', mp: '/boot', type: 'xfs', opts: 'rw,seclabel,relatime,attr2,inode64,logbufs=8,logbsize=32k,noquota', sizeKB: 1038336, usedKB: 280516 },
  ];
}
