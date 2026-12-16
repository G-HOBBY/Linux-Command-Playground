// 패키지 데이터. 버전과 크기는 실제 저장소 값으로 대조하기 전까지 가안이다.
// p(이름, 버전, 분류, 설치크기KiB, 내려받기KiB, 한 줄 설명, 추가)
const P = {};
function p(name, ver, section, inst, dl, desc, x = {}) {
  P[name] = { name, ver, section, inst, dl, desc, arch: 'amd64', repo: 'noble', deps: [], files: [], long: [], priority: 'optional', ...x };
}

// 기본 설치(최소 서버)
p('adduser', '3.137ubuntu1', 'admin', 234, 0, 'add and remove users and groups', { arch: 'all', priority: 'important' });
p('apparmor', '4.0.1really4.0.1-0ubuntu0.24.04.3', 'admin', 1692, 0, 'user-space parser utility for AppArmor mandatory access control', { repo: 'noble-updates,noble-security' });
p('apt', '2.7.14build2', 'admin', 4048, 0, 'commandline package manager', { priority: 'important' });
p('base-files', '13ubuntu10', 'admin', 394, 0, 'Debian base system miscellaneous files', { priority: 'required' });
p('bash', '5.2.21-2ubuntu4', 'shells', 1876, 0, 'GNU Bourne Again SHell', { priority: 'required' });
p('ca-certificates', '20240203', 'misc', 154, 0, 'Common CA certificates', { arch: 'all' });
p('coreutils', '9.4-3ubuntu6', 'utils', 7194, 0, 'GNU core utilities', { priority: 'required' });
p('cron', '3.0pl1-184ubuntu2', 'admin', 244, 0, 'process scheduling daemon', { priority: 'important' });
p('curl', '8.5.0-2ubuntu10', 'web', 524, 0, 'command line tool for transferring data with URL syntax', { repo: 'noble-updates,noble-security' });
p('dbus', '1.14.10-4ubuntu4', 'devel', 480, 0, 'simple interprocess messaging system (system message bus)', { priority: 'important' });
p('dpkg', '1.22.6ubuntu6', 'admin', 6636, 0, 'Debian package management system', { priority: 'required' });
p('findutils', '4.9.0-5build1', 'utils', 1688, 0, 'utilities for finding files--find, xargs', { priority: 'required' });
p('gawk', '1:5.2.1-2build3', 'interpreters', 2000, 0, 'GNU awk, a pattern scanning and processing language');
p('grep', '3.11-4build1', 'utils', 637, 0, 'GNU grep, egrep and fgrep', { priority: 'required' });
p('gzip', '1.12-1ubuntu3', 'utils', 241, 0, 'GNU compression utilities', { priority: 'required' });
p('iproute2', '6.1.0-1ubuntu6', 'net', 3166, 0, 'networking and traffic control tools', { priority: 'important' });
p('iputils-ping', '3:20240117-1build1', 'net', 144, 0, 'Tools to test the reachability of network hosts', { priority: 'important' });
p('less', '590-2ubuntu2', 'text', 391, 0, 'pager program similar to more', { priority: 'important' });
p('libc6', '2.39-0ubuntu8', 'libs', 13024, 0, 'GNU C Library: Shared libraries', { priority: 'required', repo: 'noble-updates,noble-security' });
p('lsb-release', '12.0-2', 'misc', 28, 0, 'Linux Standard Base version reporting utility', { arch: 'all' });
p('man-db', '2.12.0-4build2', 'doc', 2336, 0, 'tools for reading manual pages', { priority: 'important' });
p('nano', '7.2-2build1', 'editors', 2158, 0, 'small, friendly text editor inspired by Pico', { priority: 'important' });
p('netplan.io', '1.0-2ubuntu1', 'admin', 396, 0, 'YAML network configuration abstraction for various backends', { repo: 'noble-updates,noble-security' });
p('openssh-server', '1:9.6p1-3ubuntu13', 'net', 2189, 0, 'secure shell (SSH) server, for secure access from remote machines', { repo: 'noble-updates,noble-security', svc: 'ssh' });
p('openssl', '3.0.13-0ubuntu3', 'utils', 1426, 0, 'Secure Sockets Layer toolkit - cryptographic utility', { repo: 'noble-updates,noble-security' });
p('passwd', '1:4.13+dfsg1-4ubuntu3', 'admin', 2536, 0, 'change and administer password and group data', { priority: 'required' });
p('procps', '2:4.0.4-4ubuntu3', 'admin', 2158, 0, '/proc file system utilities', { priority: 'important' });
p('python3', '3.12.3-0ubuntu2', 'python', 94, 0, 'interactive high-level object-oriented language (default python3 version)', { priority: 'important' });
p('rsyslog', '8.2312.0-3ubuntu9', 'admin', 2318, 0, 'reliable system and kernel logging daemon', { svc: 'rsyslog' });
p('sed', '4.9-2build1', 'utils', 329, 0, 'GNU stream editor for filtering/transforming text', { priority: 'required' });
p('snapd', '2.62+24.04', 'devel', 117324, 0, 'Daemon and tooling that enable snap packages', { svc: 'snapd' });
p('sudo', '1.9.15p5-3ubuntu5', 'admin', 3270, 0, 'Provide limited super user privileges to specific users', { priority: 'important' });
p('systemd', '255.4-1ubuntu8', 'admin', 15056, 0, 'system and service manager', { priority: 'important', repo: 'noble-updates,noble-security' });
p('systemd-timesyncd', '255.4-1ubuntu8', 'admin', 140, 0, 'minimalistic service to synchronize local time with NTP servers', { svc: 'systemd-timesyncd', repo: 'noble-updates,noble-security' });
p('tar', '1.35+dfsg-3build1', 'utils', 3000, 0, 'GNU version of the tar archiving utility', { priority: 'required' });
p('tzdata', '2024a-2ubuntu1', 'libs', 1258, 0, 'time zone and daylight-saving time data', { arch: 'all', priority: 'required', repo: 'noble-updates' });
p('ubuntu-server', '1.539', 'metapackages', 54, 0, 'Ubuntu Server system', { arch: 'all', deps: ['openssh-server', 'ufw', 'netplan.io', 'snapd'] });
p('ufw', '0.36.2-6', 'net', 849, 0, 'program for managing a Netfilter firewall', { arch: 'all', svc: 'ufw' });
p('unattended-upgrades', '2.9.1+nmu4ubuntu1', 'admin', 313, 0, 'automatic installation of security upgrades', { arch: 'all', svc: 'unattended-upgrades' });
p('util-linux', '2.39.3-9ubuntu6', 'utils', 3524, 0, 'miscellaneous system utilities', { priority: 'required' });
p('vim-tiny', '2:9.1.0016-1ubuntu7', 'editors', 1479, 0, 'Vi IMproved - enhanced vi editor - compact version');
p('wget', '1.21.4-1ubuntu4', 'web', 1008, 0, 'retrieves files from the web');

export const BASE = Object.keys(P);
export const BASE_AUTO = ['adduser', 'apparmor', 'base-files', 'bash', 'ca-certificates', 'coreutils', 'cron', 'dbus', 'dpkg', 'findutils', 'gawk', 'grep', 'gzip', 'iproute2', 'iputils-ping', 'less', 'libc6', 'lsb-release', 'man-db', 'openssl', 'passwd', 'procps', 'python3', 'rsyslog', 'sed', 'systemd', 'systemd-timesyncd', 'tar', 'tzdata', 'util-linux'];

// 설치 가능한 패키지
p('nginx', '1.24.0-2ubuntu7', 'httpd', 1596, 564, 'small, powerful, scalable web/proxy server', {
  repo: 'noble-updates,noble-security', deps: ['nginx-common'], svc: 'nginx', homepage: 'https://nginx.org',
  long: ['Nginx ("engine x") is a high-performance web and reverse proxy server', 'created by Igor Sysoev.'],
  files: ['/usr/sbin/nginx', '/usr/share/nginx/modules-available', '/var/www/html/index.nginx-debian.html', '/var/log/nginx/access.log', '/var/log/nginx/error.log'],
});
p('nginx-common', '1.24.0-2ubuntu7', 'httpd', 438, 31, 'small, powerful, scalable web/proxy server - common files', {
  arch: 'all', repo: 'noble-updates,noble-security',
  files: ['/etc/nginx/nginx.conf', '/etc/nginx/sites-available/default', '/etc/nginx/sites-enabled/default', '/etc/nginx/mime.types', '/etc/init.d/nginx', '/usr/share/doc/nginx-common/copyright'],
});
p('apache2', '2.4.58-1ubuntu8', 'httpd', 459, 90, 'Apache HTTP Server', {
  repo: 'noble-updates,noble-security', deps: ['apache2-bin', 'apache2-data', 'apache2-utils'], svc: 'apache2', homepage: 'https://httpd.apache.org/',
  files: ['/usr/sbin/apache2ctl', '/etc/apache2/apache2.conf', '/etc/apache2/sites-available/000-default.conf', '/etc/init.d/apache2'],
});
p('apache2-bin', '2.4.58-1ubuntu8', 'httpd', 5100, 1330, 'Apache HTTP Server (modules and other binary files)', { repo: 'noble-updates,noble-security', files: ['/usr/sbin/apache2'] });
p('apache2-data', '2.4.58-1ubuntu8', 'httpd', 600, 160, 'Apache HTTP Server (common files)', { arch: 'all', repo: 'noble-updates,noble-security', files: ['/var/www/html/index.html'] });
p('apache2-utils', '2.4.58-1ubuntu8', 'httpd', 400, 90, 'Apache HTTP Server (utility programs for web servers)', { repo: 'noble-updates,noble-security', files: ['/usr/bin/htpasswd'] });
p('mysql-server', '8.0.36-0ubuntu0.24.04.1', 'database', 129, 9776, 'MySQL database server (metapackage depending on the latest version)', {
  arch: 'all', repo: 'noble-updates,noble-security', deps: ['mysql-server-core-8.0'], svc: 'mysql', files: ['/etc/mysql/my.cnf', '/var/lib/mysql/ibdata1'],
});
p('mysql-server-core-8.0', '8.0.36-0ubuntu0.24.04.1', 'database', 74500, 21000, 'MySQL database server binaries', { repo: 'noble-updates,noble-security', files: ['/usr/sbin/mysqld'] });
p('postgresql', '16+257build1.1', 'database', 111, 14, 'object-relational SQL database (supported version)', { arch: 'all', deps: ['postgresql-16'], svc: 'postgresql', files: ['/etc/postgresql/16/main/postgresql.conf'] });
p('postgresql-16', '16.4-0ubuntu0.24.04.2', 'database', 52000, 15000, 'The World\'s Most Advanced Open Source Relational Database', { repo: 'noble-updates,noble-security', files: ['/usr/lib/postgresql/16/bin/postgres'] });
p('redis-server', '5:7.0.15-1build2', 'database', 3150, 70, 'Persistent key-value database with network interface', { svc: 'redis-server', files: ['/etc/redis/redis.conf', '/usr/bin/redis-server'] });
p('fail2ban', '1.0.2-3ubuntu0.1', 'net', 2230, 410, 'ban hosts that cause multiple authentication errors', { arch: 'all', repo: 'noble-updates,noble-security', svc: 'fail2ban', files: ['/etc/fail2ban/jail.conf', '/usr/bin/fail2ban-client'] });
p('vsftpd', '3.0.5-0ubuntu3', 'net', 330, 119, 'lightweight, efficient FTP server written for security', { svc: 'vsftpd', files: ['/etc/vsftpd.conf', '/usr/sbin/vsftpd'] });
p('docker.io', '24.0.7-0ubuntu4.1', 'admin', 128000, 29000, 'Linux container runtime', { repo: 'noble-updates', deps: ['containerd'], svc: 'docker', files: ['/usr/bin/docker', '/usr/bin/dockerd'] });
p('containerd', '1.7.12-0ubuntu4.1', 'admin', 98000, 38000, 'daemon to control runC', { repo: 'noble-updates', svc: 'containerd', files: ['/usr/bin/containerd'] });
p('tree', '2.1.1-2ubuntu3', 'utils', 114, 47, 'displays directory tree, in color', { files: ['/usr/bin/tree', '/usr/share/man/man1/tree.1.gz'] });
p('git', '1:2.43.0-1ubuntu7.1', 'vcs', 18000, 3680, 'fast, scalable, distributed revision control system', { repo: 'noble-updates,noble-security', deps: ['git-man'], files: ['/usr/bin/git'] });
p('git-man', '1:2.43.0-1ubuntu7.1', 'doc', 1900, 1100, 'fast, scalable, distributed revision control system (manual pages)', { arch: 'all', repo: 'noble-updates,noble-security', files: ['/usr/share/man/man1/git.1.gz'] });
p('net-tools', '2.10-0.1ubuntu4', 'net', 1018, 204, 'NET-3 networking toolkit', { files: ['/usr/sbin/ifconfig', '/usr/bin/netstat', '/usr/sbin/route', '/usr/sbin/arp'] });
p('htop', '3.3.0-4build1', 'utils', 440, 171, 'interactive processes viewer', { files: ['/usr/bin/htop'] });
p('rsync', '3.2.7-1ubuntu1.2', 'net', 773, 439, 'fast, versatile, remote (and local) file-copying tool', { repo: 'noble-updates,noble-security', svc: 'rsync', files: ['/usr/bin/rsync'] });
p('build-essential', '12.10ubuntu1', 'devel', 20, 4796, 'Informational list of build-essential packages', { arch: 'all', files: ['/usr/share/doc/build-essential/list'] });
p('python3-pip', '24.0+dfsg-1ubuntu1', 'python', 4000, 1300, 'Python package installer', { arch: 'all', files: ['/usr/bin/pip3'] });
p('unzip', '6.0-28ubuntu4', 'utils', 390, 174, 'De-archiver for .zip files', { files: ['/usr/bin/unzip'] });
p('zip', '3.0-13ubuntu0.1', 'utils', 620, 175, 'Archiver for .zip files', { files: ['/usr/bin/zip'] });
p('jq', '1.7.1-3build1', 'utils', 190, 65, 'lightweight and flexible command-line JSON processor', { files: ['/usr/bin/jq'] });
p('tmux', '3.4-1ubuntu0.1', 'admin', 1000, 450, 'terminal multiplexer', { repo: 'noble-updates,noble-security', files: ['/usr/bin/tmux'] });
p('nmap', '7.94+git20230807.3be01efb1+dfsg-3build2', 'net', 4400, 1400, 'The Network Mapper', { files: ['/usr/bin/nmap'] });
p('traceroute', '1:2.1.5-1', 'net', 120, 42, 'Traces the route taken by packets over an IPv4/IPv6 network', { files: ['/usr/bin/traceroute'] });
p('dnsutils', '1:9.18.28-0ubuntu0.24.04.1', 'net', 120, 18, 'Transitional package for bind9-dnsutils', { arch: 'all', repo: 'noble-updates,noble-security', files: ['/usr/share/doc/dnsutils/copyright'] });

export const PKGS = P;

// 패키지가 제공하는 명령 (설치 여부에 따라 동작이 갈리는 명령)
export const CMD_PKG = { nginx: 'nginx', tree: 'tree', git: 'git', ifconfig: 'net-tools', netstat: 'net-tools', htop: 'htop', jq: 'jq', unzip: 'unzip', zip: 'zip', tmux: 'tmux', nmap: 'nmap', traceroute: 'traceroute', rsync: 'rsync', dig: 'dnsutils', nslookup: 'dnsutils' };

// 설치 후 기본 업그레이드 대상 (apt update 후 표시)
export const UPGRADES = { openssl: '3.0.13-0ubuntu3.5', libc6: '2.39-0ubuntu8.4', tzdata: '2025b-0ubuntu0.24.04.1', systemd: '255.4-1ubuntu8.6', curl: '8.5.0-2ubuntu10.6' };
export const UPGRADE_REPO = 'noble-updates,noble-security';

// 패키지 파일 내용
export const FILE_BODY = {
  '/var/www/html/index.nginx-debian.html': `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>

<p>For online documentation and support please refer to
<a href="http://nginx.org/">nginx.org</a>.<br/>
Commercial support is available at
<a href="http://nginx.com/">nginx.com</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
`,
  '/etc/nginx/nginx.conf': `user www-data;
worker_processes auto;
pid /run/nginx.pid;
error_log /var/log/nginx/error.log;
include /etc/nginx/modules-enabled/*.conf;

events {
\tworker_connections 768;
}

http {
\tsendfile on;
\ttcp_nopush on;
\ttypes_hash_max_size 2048;
\tinclude /etc/nginx/mime.types;
\tdefault_type application/octet-stream;
\taccess_log /var/log/nginx/access.log;
\tgzip on;
\tinclude /etc/nginx/conf.d/*.conf;
\tinclude /etc/nginx/sites-enabled/*;
}
`,
  '/etc/nginx/sites-available/default': `server {
\tlisten 80 default_server;
\tlisten [::]:80 default_server;

\troot /var/www/html;
\tindex index.html index.htm index.nginx-debian.html;
\tserver_name _;

\tlocation / {
\t\ttry_files $uri $uri/ =404;
\t}
}
`,
  '/etc/redis/redis.conf': 'bind 127.0.0.1 -::1\nport 6379\ndaemonize no\n',
  '/etc/vsftpd.conf': 'listen=NO\nlisten_ipv6=YES\nanonymous_enable=NO\nlocal_enable=YES\n',
  '/etc/mysql/my.cnf': '!includedir /etc/mysql/conf.d/\n!includedir /etc/mysql/mysql.conf.d/\n',
};

// 서비스가 딸린 패키지
export const PKG_SERVICES = {
  nginx: { unit: 'nginx', desc: 'A high performance web server and a reverse proxy server', sysv: true, cmd: 'nginx: master process /usr/sbin/nginx -g daemon on; master_process on;', listen: [['tcp', '0.0.0.0', 80, 'nginx'], ['tcp', '[::]', 80, 'nginx']], docs: ['man:nginx(8)'], tasks: 2, mem: '5.4M', user: 'root', before: 'ExecStartPre=/usr/sbin/nginx -t -q -g daemon on; master_process on;' },
  apache2: { unit: 'apache2', desc: 'The Apache HTTP Server', sysv: true, cmd: '/usr/sbin/apache2 -k start', listen: [['tcp', '*', 80, 'apache2']], docs: ['https://httpd.apache.org/docs/2.4/'], tasks: 55, mem: '9.4M', user: 'root' },
  mysql: { unit: 'mysql', desc: 'MySQL Community Server', sysv: true, cmd: '/usr/sbin/mysqld', listen: [['tcp', '127.0.0.1', 3306, 'mysqld'], ['tcp', '127.0.0.1', 33060, 'mysqld']], tasks: 37, mem: '365.1M', user: 'mysql' },
  postgresql: { unit: 'postgresql', desc: 'PostgreSQL RDBMS', sysv: true, oneshot: true, cmd: null, listen: [], tasks: 0, mem: '0B', user: 'postgres' },
  'redis-server': { unit: 'redis-server', desc: 'Advanced key-value store', sysv: true, cmd: '/usr/bin/redis-server 127.0.0.1:6379', listen: [['tcp', '127.0.0.1', 6379, 'redis-server'], ['tcp', '[::1]', 6379, 'redis-server']], tasks: 5, mem: '4.4M', user: 'redis' },
  fail2ban: { unit: 'fail2ban', desc: 'Fail2Ban Service', cmd: '/usr/bin/python3 /usr/bin/fail2ban-server -xf start', listen: [], tasks: 5, mem: '19.2M', user: 'root' },
  vsftpd: { unit: 'vsftpd', desc: 'vsftpd FTP server', sysv: true, cmd: '/usr/sbin/vsftpd /etc/vsftpd.conf', listen: [['tcp', '[::]', 21, 'vsftpd']], tasks: 1, mem: '1.1M', user: 'root' },
  docker: { unit: 'docker', desc: 'Docker Application Container Engine', cmd: '/usr/bin/dockerd -H fd:// --containerd=/run/containerd/containerd.sock', listen: [], tasks: 9, mem: '28.6M', user: 'root' },
  containerd: { unit: 'containerd', desc: 'containerd container runtime', cmd: '/usr/bin/containerd', listen: [], tasks: 9, mem: '14.3M', user: 'root' },
  rsync: { unit: 'rsync', desc: 'fast remote file copy program daemon', cmd: '/usr/bin/rsync --daemon --no-detach', listen: [], tasks: 1, mem: '1.0M', user: 'root', defaultEnabled: false },
};
