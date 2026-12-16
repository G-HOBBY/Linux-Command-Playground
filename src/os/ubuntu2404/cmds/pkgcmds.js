// apt로 설치해야 쓸 수 있는 명령: tree, git, nginx, ifconfig, netstat
import { isRoot } from '../lib.js';
import { CMD_PKG } from '../pkgs.js';
import { isInst } from './pkg.js';

export function cnfText(state, name) {
  const pkg = CMD_PKG[name];
  if (!pkg) return null;
  const apt = state.user === 'root' ? 'apt' : 'sudo apt';
  return `Command '${name}' not found, but can be installed with:\n${apt} install ${pkg}\n`;
}

const needs = (name, fn) => async (ctx, args) => {
  const pkg = CMD_PKG[name];
  if (!isInst(ctx.state, pkg)) {
    ctx.err(cnfText(ctx.state, name));
    return 127;
  }
  return fn(ctx, args);
};

function treeOf(ctx, path, shown, prefix, opt, depth, count) {
  const n = ctx.vfs.stat(path, '/', false);
  const kids = Object.keys(n.children)
    .filter((k) => (opt.all || !k.startsWith('.')) && (!opt.dirsOnly || n.children[k].type === 'd'))
    .sort((a, b) => a.localeCompare(b, 'en'));
  kids.forEach((k, i) => {
    const c = n.children[k];
    const last = i === kids.length - 1;
    const suffix = c.type === 'l' ? ` -> ${c.target}` : '';
    ctx.out(`${prefix}${last ? '└── ' : '├── '}${k}${suffix}\n`);
    if (c.type === 'd') {
      count.d++;
      if (opt.level === null || depth < opt.level) treeOf(ctx, `${path.replace(/\/$/, '')}/${k}`, k, prefix + (last ? '    ' : '│   '), opt, depth + 1, count);
    } else count.f++;
  });
}

export const tree = needs('tree', (ctx, args) => {
  const opt = { all: args.includes('-a'), dirsOnly: args.includes('-d'), level: null };
  const li = args.indexOf('-L');
  if (li >= 0) opt.level = Number(args[li + 1]);
  const dirs = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-L');
  const count = { d: 0, f: 0 };
  for (const d of dirs.length ? dirs : ['.']) {
    const r = ctx.vfs.lookup(d, ctx.state.cwd);
    if (!r) {
      ctx.out(`${d} [error opening dir]\n\n0 directories, 0 files\n`);
      return 2;
    }
    ctx.out(`${d}\n`);
    if (r.node.type === 'd') treeOf(ctx, r.path, d, '', opt, 1, count);
  }
  ctx.out(`\n${count.d} director${count.d === 1 ? 'y' : 'ies'}${opt.dirsOnly ? '' : `, ${count.f} file${count.f === 1 ? '' : 's'}`}\n`);
  return 0;
});

export const git = needs('git', (ctx, args) => {
  const { vfs, state } = ctx;
  const sub = args[0];
  if (!sub || sub === 'help' || sub === '--help') {
    ctx.out('usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>]\n           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]\n           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--bare]\n           [--git-dir=<path>] [--work-tree=<path>] [--namespace=<name>]\n           [--config-env=<name>=<envvar>] <command> [<args>]\n');
    return sub ? 0 : 1;
  }
  if (sub === '--version' || sub === 'version') {
    ctx.out('git version 2.43.0\n');
    return 0;
  }
  if (sub === 'init') {
    const dir = args[1] ?? '.';
    const abs = vfs.abs(dir, state.cwd);
    if (!vfs.stat(abs, '/')) vfs.mkdirp(abs, '/', { owner: state.user, group: state.user });
    for (const sd of ['.git', '.git/objects', '.git/refs']) vfs.mkdirp(`${abs}/${sd}`, '/', { owner: state.user, group: state.user });
    vfs.writeFile(`${abs}/.git/HEAD`, '/', 'ref: refs/heads/master\n', { owner: state.user, group: state.user });
    ctx.out(`hint: Using 'master' as the name for the initial branch. This default branch name\nhint: is subject to change. To configure the initial branch name to use in all\nhint: of your new repositories, which will suppress this warning, call:\nhint: \nhint: \tgit config --global init.defaultBranch <name>\nhint: \nhint: Names commonly chosen instead of 'master' are 'main', 'trunk' and\nhint: 'development'. The just-created branch can be renamed via this command:\nhint: \nhint: \tgit branch -m <name>\nInitialized empty Git repository in ${abs}/.git/\n`);
    return 0;
  }
  const inRepo = vfs.lookup('.git', state.cwd) !== null;
  if (['status', 'log', 'add', 'commit', 'diff', 'branch'].includes(sub)) {
    if (!inRepo) {
      ctx.err('fatal: not a git repository (or any of the parent directories): .git\n');
      return 128;
    }
    if (sub === 'status') {
      ctx.out('On branch master\n\nNo commits yet\n\nnothing to commit (create/copy files and use "git add" to track)\n');
      return 0;
    }
    if (sub === 'log') {
      ctx.err("fatal: your current branch 'master' does not have any commits yet\n");
      return 128;
    }
    return 0;
  }
  if (sub === 'clone') {
    ctx.err(`Cloning into '${(args[1] ?? '').split('/').pop().replace(/\.git$/, '')}'...\nfatal: unable to access '${args[1]}': Could not resolve host: ${(args[1] ?? '').split('/')[2] ?? ''}\n`);
    return 128;
  }
  if (sub === 'config') {
    if (args[1] === '--global' && args[2] && args[3]) {
      vfs.writeFile(`${state.user === 'root' ? '/root' : `/home/${state.user}`}/.gitconfig`, '/', `[${args[2].split('.')[0]}]\n\t${args[2].split('.')[1]} = ${args[3]}\n`, { append: true, owner: state.user, group: state.user });
      return 0;
    }
    return 0;
  }
  ctx.err(`git: '${sub}' is not a git command. See 'git --help'.\n`);
  return 1;
});

export const nginx = needs('nginx', (ctx, args) => {
  if (args.includes('-v')) {
    ctx.err('nginx version: nginx/1.24.0 (Ubuntu)\n');
    return 0;
  }
  if (args.includes('-V')) {
    ctx.err('nginx version: nginx/1.24.0 (Ubuntu)\nbuilt with OpenSSL 3.0.13 30 Jan 2024\nTLS SNI support enabled\nconfigure arguments: --with-cc-opt=\'-g -O2 -fno-omit-frame-pointer -mno-omit-leaf-frame-pointer -ffile-prefix-map=/build/nginx-AoTv4W/nginx-1.24.0=. -flto=auto -ffat-lto-objects -flto=auto -ffat-lto-objects -fstack-protector-strong -fstack-clash-protection -Wformat -Werror=format-security -fcf-protection -fdebug-prefix-map=/build/nginx-AoTv4W/nginx-1.24.0=/usr/src/nginx-1.24.0-2ubuntu7 -fPIC -Wdate-time -D_FORTIFY_SOURCE=3\' --prefix=/usr/share/nginx --conf-path=/etc/nginx/nginx.conf --http-log-path=/var/log/nginx/access.log --error-log-path=/var/log/nginx/error.log --lock-path=/var/lock/nginx.lock --pid-path=/run/nginx.pid --modules-path=/usr/lib/nginx/modules --http-client-body-temp-path=/var/lib/nginx/body --with-http_ssl_module --with-http_v2_module\n');
    return 0;
  }
  if (args.includes('-t')) {
    if (!isRoot(ctx)) {
      ctx.err('nginx: [warn] the "user" directive makes sense only if the master process runs with super-user privileges, ignored in /etc/nginx/nginx.conf:1\nnginx: [emerg] open() "/var/log/nginx/error.log" failed (13: Permission denied)\nnginx: configuration file /etc/nginx/nginx.conf test failed\n');
      return 1;
    }
    ctx.err('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n');
    return 0;
  }
  ctx.err('nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied)\n');
  return 1;
});

export const ifconfig = needs('ifconfig', (ctx, args) => {
  const n = ctx.state.os.net;
  const pfx = n.prefix;
  const mask = [0, 0, 0, 0].map((_, i) => Math.min(255, Math.max(0, 256 - 2 ** (8 - Math.max(0, Math.min(8, pfx - i * 8)))))).join('.');
  const bc = n.ip.split('.').map((x, i) => (Number(x) | (255 - Number(mask.split('.')[i]))) & 255).join('.');
  const rx = 128394;
  const eth = `${n.ifname}: flags=${n.up ? '4163<UP,BROADCAST,RUNNING,MULTICAST>' : '4099<UP,BROADCAST,MULTICAST>'}  mtu 1500\n        inet ${n.ip}  netmask ${mask}  broadcast ${bc}\n        inet6 fe80::a00:27ff:fe3a:5c1e  prefixlen 64  scopeid 0x20<link>\n        ether ${n.mac}  txqueuelen 1000  (Ethernet)\n        RX packets ${rx}  bytes 182640128 (182.6 MB)\n        RX errors 0  dropped 0  overruns 0  frame 0\n        TX packets 62107  bytes 5120733 (5.1 MB)\n        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0\n\n`;
  const lo = 'lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n        inet6 ::1  prefixlen 128  scopeid 0x10<host>\n        loop  txqueuelen 1000  (Local Loopback)\n        RX packets 1174  bytes 98213 (98.2 KB)\n        RX errors 0  dropped 0  overruns 0  frame 0\n        TX packets 1174  bytes 98213 (98.2 KB)\n        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0\n\n';
  const name = args.find((a) => !a.startsWith('-'));
  if (name) {
    if (name === n.ifname) ctx.out(eth);
    else if (name === 'lo') ctx.out(lo);
    else {
      ctx.err(`${name}: error fetching interface information: Device not found\n`);
      return 1;
    }
    return 0;
  }
  ctx.out(eth + lo);
  return 0;
});

export const netstat = needs('netstat', (ctx, args) => {
  const f = new Set(args.filter((a) => a.startsWith('-') && !a.startsWith('--')).flatMap((a) => [...a.slice(1)]));
  const root = isRoot(ctx);
  const rows = [];
  const svcs = Object.values(ctx.state.os.services).filter((s) => s.active === 'active');
  const listen = f.has('l') || f.has('a');
  const wantTcp = f.has('t') || !f.has('u');
  const wantUdp = f.has('u') || !f.has('t');
  if (f.has('r')) {
    const n = ctx.state.os.net;
    ctx.out(`Kernel IP routing table\nDestination     Gateway         Genmask         Flags   MSS Window  irtt Iface\n0.0.0.0         ${n.gw}     0.0.0.0         UG        0 0          0 ${n.ifname}\n192.168.0.0     0.0.0.0         255.255.255.0   U         0 0          0 ${n.ifname}\n`);
    return 0;
  }
  if (listen && wantTcp) {
    for (const s of svcs) {
      for (const [pr, addr, port, pname] of s.listen) {
        if (pr !== 'tcp') continue;
        const v6 = addr.startsWith('[');
        const local = v6 ? `${addr === '[::]' ? ':::' : `${addr.slice(0, -1)}:`}${port}`.replace(/^\[(.*)\]:/, '$1:') : `${addr}:${port}`;
        rows.push([v6 ? 'tcp6' : 'tcp', '0', '0', local.replace('[::1]', '::1'), v6 ? ':::*' : '0.0.0.0:*', 'LISTEN', f.has('p') ? (root ? `${s.pid ?? 0}/${pname}` : '-') : '']);
      }
    }
  }
  if (listen && wantUdp) {
    rows.push(['udp', '0', '0', '127.0.0.54:53', '0.0.0.0:*', '', f.has('p') ? (root ? '592/systemd-resolve' : '-') : '']);
    rows.push(['udp', '0', '0', '127.0.0.53:53', '0.0.0.0:*', '', f.has('p') ? (root ? '592/systemd-resolve' : '-') : '']);
  }
  if (!listen) {
    const l = ctx.state.os.logins.find((x) => x.out === null);
    if (l) rows.push(['tcp', '0', '0', `${ctx.state.os.net.ip}:22`, `${l.from}:51234`, 'ESTABLISHED', f.has('p') ? (root ? '1100/sshd: ubuntu [p' : '-') : '']);
  }
  const hasProg = f.has('p');
  const cols = [{ h: 'Proto' }, { h: 'Recv-Q', align: 'r' }, { h: 'Send-Q', align: 'r' }, { h: 'Local Address' }, { h: 'Foreign Address' }, { h: 'State' }, ...(hasProg ? [{ h: 'PID/Program name' }] : [])];
  ctx.out(`${listen ? 'Active Internet connections (only servers)' : 'Active Internet connections (w/o servers)'}\n`);
  if (hasProg && !root) ctx.out("(Not all processes could be identified, non-owned process info\n will not be shown, you would have to be root to see it all.)\n");
  const data = rows.map((r) => (hasProg ? r : r.slice(0, 6)));
  const wide = (r) => `${r[0].padEnd(5)} ${r[1].padStart(6)} ${r[2].padStart(6)} ${r[3].padEnd(23)} ${r[4].padEnd(23)} ${hasProg ? r[5].padEnd(11) + ' ' + r[6] : r[5]}`.trimEnd();
  ctx.out(`${[wide(cols.map((c) => c.h)), ...data.map(wide)].join('\n')}\n`);
  return 0;
});
