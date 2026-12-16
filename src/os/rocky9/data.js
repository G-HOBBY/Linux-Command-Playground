// 패키지, 서비스, 방화벽 서비스 같은 정적 데이터. 버전·크기는 모두 가안(guess)이다.

// [이름, 버전, 릴리스, 저장소, 다운로드KB, 설치KB, 요약, 옵션]
// 옵션: deps(함께 설치), files, svc(유닛 이름), users([[이름,uid,gid,홈,쉘,설명]]), noarch, desc
const P = (name, ver, rel, repo, dl, inst, summary, o = {}) => ({ name, ver, rel, repo, dl, inst, summary, arch: o.noarch ? 'noarch' : 'x86_64', ...o });

const httpdConf = `ServerRoot "/etc/httpd"

Listen 80

Include conf.modules.d/*.conf

User apache
Group apache

ServerAdmin root@localhost

<Directory />
    AllowOverride none
    Require all denied
</Directory>

DocumentRoot "/var/www/html"

<Directory "/var/www">
    AllowOverride None
    Require all granted
</Directory>

<Directory "/var/www/html">
    Options Indexes FollowSymLinks
    AllowOverride None
    Require all granted
</Directory>

<IfModule dir_module>
    DirectoryIndex index.html
</IfModule>

ErrorLog "logs/error_log"
LogLevel warn

IncludeOptional conf.d/*.conf
`;

const nginxConf = `user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    include /etc/nginx/conf.d/*.conf;

    server {
        listen       80;
        listen       [::]:80;
        server_name  _;
        root         /usr/share/nginx/html;
    }
}
`;

const myCnf = `[client-server]

!includedir /etc/my.cnf.d
`;

export const REPO_PACKAGES = [
  P('httpd', '2.4.62', '4.el9', 'appstream', 47, 60, 'Apache HTTP Server', {
    deps: ['httpd-core', 'httpd-filesystem', 'httpd-tools', 'mod_http2', 'mod_lua', 'apr', 'apr-util', 'apr-util-bdb', 'apr-util-openssl', 'mailcap', 'rocky-logos-httpd'],
    svc: 'httpd.service', users: [['apache', 48, 48, '/usr/share/httpd', '/sbin/nologin', 'Apache']],
    files: ['/usr/sbin/httpd', '/etc/httpd/conf/httpd.conf', '/var/www/html/', '/usr/lib/systemd/system/httpd.service'],
    desc: 'The Apache HTTP Server is a powerful and flexible HTTP/1.1 compliant web server.',
    content: { '/etc/httpd/conf/httpd.conf': httpdConf }, url: 'https://httpd.apache.org/', license: 'ASL 2.0',
  }),
  P('httpd-core', '2.4.62', '4.el9', 'appstream', 1400, 4500, 'httpd minimal core', { files: ['/usr/sbin/httpd'] }),
  P('httpd-filesystem', '2.4.62', '4.el9', 'appstream', 12, 0, 'The basic directory layout for the Apache HTTP server', { noarch: true, files: ['/etc/httpd/', '/var/www/html/'] }),
  P('httpd-tools', '2.4.62', '4.el9', 'appstream', 82, 190, 'Tools for use with the Apache HTTP Server', { files: ['/usr/bin/ab', '/usr/bin/htpasswd'] }),
  P('mod_http2', '2.0.26', '1.el9', 'appstream', 165, 450, 'module implementing HTTP/2 for the Apache HTTP Server', { files: ['/usr/lib64/httpd/modules/mod_http2.so'] }),
  P('mod_lua', '2.4.62', '4.el9', 'appstream', 60, 130, 'Lua scripting support for the Apache HTTP Server', { files: ['/usr/lib64/httpd/modules/mod_lua.so'] }),
  P('apr', '1.7.0', '12.el9_3', 'appstream', 123, 310, 'Apache Portable Runtime library', { files: ['/usr/lib64/libapr-1.so.0'] }),
  P('apr-util', '1.6.1', '23.el9', 'appstream', 95, 220, 'Apache Portable Runtime Utility library', { files: ['/usr/lib64/libaprutil-1.so.0'] }),
  P('apr-util-bdb', '1.6.1', '23.el9', 'appstream', 13, 14, 'APR utility library Berkeley DB driver', { files: [] }),
  P('apr-util-openssl', '1.6.1', '23.el9', 'appstream', 15, 17, 'APR utility library OpenSSL crypto support', { files: [] }),
  P('mailcap', '2.1.49', '5.el9', 'baseos', 33, 78, 'MIME helper programs and MIME types', { noarch: true, files: ['/etc/mime.types'] }),
  P('rocky-logos-httpd', '90.16', '1.el9', 'baseos', 24, 39, 'Rocky Linux related files for httpd', { noarch: true, files: [] }),

  P('nginx', '1.20.1', '22.el9_6.3', 'appstream', 36, 90, 'A high performance web server and reverse proxy server', {
    deps: ['nginx-core', 'nginx-filesystem', 'rocky-logos-httpd'],
    svc: 'nginx.service', users: [['nginx', 989, 989, '/var/lib/nginx', '/sbin/nologin', 'Nginx web server']],
    files: ['/usr/sbin/nginx', '/etc/nginx/nginx.conf', '/usr/share/nginx/html/index.html', '/usr/lib/systemd/system/nginx.service'],
    desc: 'Nginx is a web server and a reverse proxy server for HTTP, SMTP, POP3 and IMAP protocols.',
    content: { '/etc/nginx/nginx.conf': nginxConf, '/usr/share/nginx/html/index.html': '<!DOCTYPE html>\n<html><head><title>Test Page</title></head><body><h1>HTTP Server Test Page</h1></body></html>\n' },
    url: 'https://nginx.org', license: 'BSD',
  }),
  P('nginx-core', '1.20.1', '22.el9_6.3', 'appstream', 566, 1500, 'nginx minimal core', { files: ['/usr/sbin/nginx'] }),
  P('nginx-filesystem', '1.20.1', '22.el9_6.3', 'appstream', 12, 0, 'The basic directory layout for the Nginx server', { noarch: true, files: ['/etc/nginx/', '/var/log/nginx/'] }),

  P('mariadb-server', '10.5.29', '1.el9_6', 'appstream', 10000, 53000, 'The MariaDB server and related files', {
    deps: ['mariadb', 'mariadb-common', 'mariadb-errmsg', 'mariadb-server-utils', 'mysql-selinux', 'perl-DBI', 'perl-DBD-MariaDB'],
    svc: 'mariadb.service', users: [['mysql', 27, 27, '/var/lib/mysql', '/sbin/nologin', 'MySQL server']],
    files: ['/usr/libexec/mariadbd', '/etc/my.cnf', '/var/lib/mysql/', '/usr/lib/systemd/system/mariadb.service'],
    desc: 'MariaDB is a community developed fork from MySQL - a multi-user, multi-threaded SQL database server.',
    content: { '/etc/my.cnf': myCnf }, url: 'http://mariadb.org', license: 'GPLv2 with exceptions and LGPLv2 and BSD',
  }),
  P('mariadb', '10.5.29', '1.el9_6', 'appstream', 1600, 17000, 'A very fast and robust SQL database server', { files: ['/usr/bin/mariadb', '/usr/bin/mysql'] }),
  P('mariadb-common', '10.5.29', '1.el9_6', 'appstream', 30, 70, 'The shared files required by server and client', { files: ['/etc/my.cnf.d/'] }),
  P('mariadb-errmsg', '10.5.29', '1.el9_6', 'appstream', 220, 1000, 'The error messages files required by server and embedded', { files: [] }),
  P('mariadb-server-utils', '10.5.29', '1.el9_6', 'appstream', 235, 800, 'Non-essential server utilities for MariaDB/MySQL applications', { files: [] }),
  P('mysql-selinux', '1.0.12', '1.el9', 'appstream', 35, 70, 'SELinux policy modules for MariaDB and MySQL packages', { noarch: true, files: [] }),
  P('perl-DBI', '1.643', '9.el9', 'appstream', 700, 2000, 'A database access API for perl', { files: [] }),
  P('perl-DBD-MariaDB', '1.21', '16.el9_0', 'appstream', 150, 360, 'MariaDB and MySQL driver for the Perl DBI', { files: [] }),

  P('postgresql-server', '13.20', '1.el9_5', 'appstream', 5800, 24000, 'The programs needed to create and run a PostgreSQL server', {
    deps: ['postgresql', 'libpq'],
    svc: 'postgresql.service', users: [['postgres', 26, 26, '/var/lib/pgsql', '/bin/bash', 'PostgreSQL Server']],
    files: ['/usr/bin/postgres', '/usr/bin/postgresql-setup', '/usr/lib/systemd/system/postgresql.service'],
    desc: 'PostgreSQL is an advanced Object-Relational database management system (DBMS).', license: 'PostgreSQL',
  }),
  P('postgresql', '13.20', '1.el9_5', 'appstream', 1500, 5300, 'PostgreSQL client programs', { files: ['/usr/bin/psql'] }),
  P('libpq', '13.20', '1.el9_5', 'appstream', 195, 500, 'PostgreSQL client library', { files: [] }),

  P('vsftpd', '3.0.5', '6.el9', 'appstream', 170, 350, 'Very Secure Ftp Daemon', { svc: 'vsftpd.service', files: ['/usr/sbin/vsftpd', '/etc/vsftpd/vsftpd.conf'], content: { '/etc/vsftpd/vsftpd.conf': 'anonymous_enable=NO\nlocal_enable=YES\nwrite_enable=YES\nlisten=NO\nlisten_ipv6=YES\n' } }),
  P('bind', '9.16.23', '31.el9_6.2', 'appstream', 520, 1200, 'The Berkeley Internet Name Domain (BIND) DNS server', { deps: ['bind-libs', 'bind-license', 'bind-utils'], svc: 'named.service', users: [['named', 25, 25, '/var/named', '/sbin/nologin', 'Named']], files: ['/usr/sbin/named', '/etc/named.conf'] }),
  P('bind-libs', '9.16.23', '31.el9_6.2', 'appstream', 1200, 3500, 'Libraries used by the BIND DNS packages', { files: [] }),
  P('bind-license', '9.16.23', '31.el9_6.2', 'appstream', 14, 27, 'License of the BIND DNS suite', { noarch: true, files: [] }),
  P('bind-utils', '9.16.23', '31.el9_6.2', 'appstream', 210, 520, 'Utilities for querying DNS name servers', { deps: ['bind-libs', 'bind-license'], files: ['/usr/bin/dig', '/usr/bin/nslookup', '/usr/bin/host'] }),
  P('net-tools', '2.0', '0.64.20160912git.el9', 'baseos', 305, 940, 'Basic networking tools', { files: ['/usr/sbin/ifconfig', '/usr/bin/netstat', '/usr/sbin/route'] }),
  P('tree', '1.8.0', '10.el9', 'baseos', 55, 108, 'File system tree viewer', { files: ['/usr/bin/tree'] }),
  P('wget', '1.21.1', '8.el9_4', 'appstream', 780, 3000, 'A utility for retrieving files using the HTTP or FTP protocols', { files: ['/usr/bin/wget'] }),
  P('git', '2.47.3', '1.el9_6', 'appstream', 52, 40, 'Fast Version Control System', { deps: ['git-core', 'git-core-doc', 'perl-Git', 'perl-Error', 'perl-TermReadKey'], files: ['/usr/bin/git'] }),
  P('git-core', '2.47.3', '1.el9_6', 'appstream', 4700, 21000, 'Core package of git with minimal functionality', { files: ['/usr/bin/git'] }),
  P('git-core-doc', '2.47.3', '1.el9_6', 'appstream', 2900, 17000, 'Documentation files for git-core', { noarch: true, files: [] }),
  P('perl-Git', '2.47.3', '1.el9_6', 'appstream', 40, 40, 'Perl interface to Git', { noarch: true, files: [] }),
  P('perl-Error', '0.17029', '7.el9', 'appstream', 46, 77, 'Error/exception handling in an OO-ish way', { noarch: true, files: [] }),
  P('perl-TermReadKey', '2.38', '11.el9', 'appstream', 41, 70, 'A perl module for simple terminal control', { files: [] }),
  P('lsof', '4.94.0', '3.el9', 'baseos', 230, 470, 'A utility which lists open files on a Linux/UNIX system', { files: ['/usr/sbin/lsof'] }),
  P('rsync', '3.2.5', '3.el9_6.1', 'baseos', 410, 800, 'A program for synchronizing files over a network', { files: ['/usr/bin/rsync'] }),
  P('zip', '3.0', '35.el9', 'appstream', 270, 700, 'A file compression and packaging utility compatible with PKZIP', { files: ['/usr/bin/zip'] }),
  P('unzip', '6.0', '58.el9_5', 'baseos', 175, 380, 'A utility for unpacking zip files', { files: ['/usr/bin/unzip'] }),
  P('psmisc', '23.4', '3.el9', 'baseos', 240, 680, 'Utilities for managing processes on your system', { files: ['/usr/bin/killall', '/usr/bin/pstree', '/usr/sbin/fuser'] }),
  P('sysstat', '12.5.4', '9.el9', 'appstream', 410, 1600, 'Collection of performance monitoring tools for Linux', { svc: 'sysstat.service', files: ['/usr/bin/iostat', '/usr/bin/sar', '/usr/bin/mpstat'] }),
  P('tcpdump', '4.99.0', '9.el9', 'appstream', 520, 1300, 'A network traffic monitoring tool', { files: ['/usr/sbin/tcpdump'] }),
  P('telnet', '0.17', '85.el9', 'appstream', 65, 105, 'The client program for the telnet remote login protocol', { files: ['/usr/bin/telnet'] }),
  P('nmap-ncat', '7.92', '3.el9', 'appstream', 230, 470, 'Nmap\'s Netcat replacement', { epoch: 3, files: ['/usr/bin/nc', '/usr/bin/ncat'] }),
  P('tmux', '3.2a', '5.el9', 'appstream', 480, 1100, 'A terminal multiplexer', { files: ['/usr/bin/tmux'] }),
  P('bash-completion', '2.11', '5.el9', 'baseos', 290, 960, 'Programmable completion for Bash', { noarch: true, epoch: 1, files: [] }),
  P('jq', '1.6', '17.el9', 'appstream', 190, 310, 'Command-line JSON processor', { files: ['/usr/bin/jq'] }),
  P('bc', '1.07.1', '14.el9', 'baseos', 120, 230, 'GNU\'s bc (a numeric processing language) and dc (a calculator)', { files: ['/usr/bin/bc'] }),
  P('redis', '7.2.10', '1.el9_6', 'appstream', 1300, 4300, 'A persistent key-value database', { svc: 'redis.service', users: [['redis', 988, 988, '/var/lib/redis', '/sbin/nologin', 'Redis Database Server']], files: ['/usr/bin/redis-server', '/usr/bin/redis-cli', '/etc/redis/redis.conf'] }),
  P('memcached', '1.6.9', '9.el9', 'appstream', 120, 190, 'High Performance, Distributed Memory Object Cache', { svc: 'memcached.service', users: [['memcached', 987, 987, '/run/memcached', '/sbin/nologin', 'Memcached daemon']], files: ['/usr/bin/memcached'] }),
  P('samba', '4.21.3', '7.el9_6', 'baseos', 900, 2700, 'Server and Client software to interoperate with Windows machines', { svc: 'smb.service', files: ['/usr/sbin/smbd', '/etc/samba/smb.conf'] }),
  P('nfs-utils', '2.5.4', '38.el9', 'baseos', 430, 1200, 'NFS utilities and supporting clients and daemons for the kernel NFS server', { epoch: 1, svc: 'nfs-server.service', files: ['/usr/sbin/exportfs', '/usr/sbin/showmount'] }),
  P('postfix', '3.5.25', '1.el9', 'appstream', 1500, 4400, 'Postfix Mail Transport Agent', { epoch: 2, svc: 'postfix.service', users: [['postfix', 89, 89, '/var/spool/postfix', '/sbin/nologin', '']], files: ['/usr/sbin/postfix', '/etc/postfix/main.cf'] }),
  P('podman', '5.4.0', '14.el9_6', 'appstream', 17000, 54000, 'Manage Pods, Containers and Container Images', { epoch: 6, files: ['/usr/bin/podman'] }),
  P('java-17-openjdk', '17.0.15.0.6', '2.el9', 'appstream', 280, 750, 'OpenJDK 17 Runtime Environment', { epoch: 1, files: ['/usr/lib/jvm/java-17-openjdk/bin/java'] }),
  P('dos2unix', '7.4.2', '4.el9', 'appstream', 76, 215, 'Convert text file line endings between CRLF and LF', { files: ['/usr/bin/dos2unix', '/usr/bin/unix2dos'] }),
  P('traceroute', '2.1.0', '19.el9', 'baseos', 63, 120, 'Traces the route taken by packets over an IPv4/IPv6 network', { epoch: 3, files: ['/usr/bin/traceroute'] }),
  P('bzip2', '1.0.8', '10.el9_5', 'baseos', 55, 100, 'A file compression utility', { files: ['/usr/bin/bzip2'] }),
  P('epel-release', '9', '10.el9', 'extras', 19, 26, 'Extra Packages for Enterprise Linux repository configuration', { noarch: true, files: ['/etc/yum.repos.d/epel.repo'], repoAdd: 'epel' }),
  P('htop', '3.3.0', '1.el9', 'epel', 175, 410, 'Interactive process viewer', { files: ['/usr/bin/htop'] }),
  P('fail2ban', '1.1.0', '6.el9', 'epel', 8, 10, 'Daemon to ban hosts that cause multiple authentication errors', { noarch: true, svc: 'fail2ban.service', files: ['/usr/bin/fail2ban-client'] }),
  P('ncdu', '1.17', '1.el9', 'epel', 52, 98, 'Text-based disk usage viewer', { files: ['/usr/bin/ncdu'] }),
  P('iotop', '0.6', '28.el9', 'epel', 52, 120, 'Top like utility for I/O', { noarch: true, files: ['/usr/sbin/iotop'] }),
];

// 설치된 기본 패키지. [이름, 버전, 릴리스, 요약, files]
const B = (name, ver, rel, summary, files = [], o = {}) => ({ name, ver, rel, summary, files, repo: 'baseos', arch: o.noarch ? 'noarch' : 'x86_64', ...o });
export const BASE_PACKAGES = [
  B('rocky-release', '9.9', '1.5.el9', 'Rocky Linux release files', ['/etc/os-release', '/etc/rocky-release', '/etc/redhat-release', '/etc/system-release'], { noarch: true }),
  B('rocky-repos', '9.9', '1.5.el9', 'Rocky Linux package repositories', ['/etc/yum.repos.d/rocky.repo', '/etc/yum.repos.d/rocky-extras.repo'], { noarch: true }),
  B('rocky-gpg-keys', '9.9', '1.5.el9', 'Rocky Linux GPG keys', [], { noarch: true }),
  B('setup', '2.13.7', '10.el9', 'A set of system configuration and setup files', ['/etc/passwd', '/etc/group', '/etc/hosts', '/etc/shells', '/etc/profile'], { noarch: true }),
  B('filesystem', '3.16', '5.el9', 'The basic directory layout for a Linux system', ['/', '/etc', '/usr', '/var', '/boot', '/home', '/root', '/tmp']),
  B('basesystem', '11', '13.el9', 'The skeleton package which defines a simple Rocky Linux system', [], { noarch: true }),
  B('glibc', '2.34', '168.el9_6.23', 'The GNU libc libraries', ['/lib64/libc.so.6', '/lib64/ld-linux-x86-64.so.2']),
  B('glibc-common', '2.34', '168.el9_6.23', 'Common binaries and locale data for glibc', ['/usr/bin/locale', '/usr/bin/getent']),
  B('bash', '5.1.8', '9.el9', 'The GNU Bourne Again shell', ['/usr/bin/bash', '/usr/bin/sh', '/etc/skel/.bashrc', '/etc/skel/.bash_profile', '/etc/skel/.bash_logout']),
  B('coreutils', '8.32', '39.el9', 'A set of basic GNU tools commonly used in shell scripts', ['/usr/bin/ls', '/usr/bin/cat', '/usr/bin/cp', '/usr/bin/mv', '/usr/bin/rm', '/usr/bin/mkdir', '/usr/bin/chmod', '/usr/bin/chown', '/usr/bin/sort', '/usr/bin/uniq', '/usr/bin/cut', '/usr/bin/df', '/usr/bin/du', '/usr/bin/ln', '/usr/bin/stat', '/usr/bin/id', '/usr/bin/whoami', '/usr/bin/date', '/usr/bin/echo', '/usr/bin/head', '/usr/bin/tail', '/usr/bin/wc', '/usr/bin/touch', '/usr/bin/uname', '/usr/bin/sleep', '/usr/bin/tee', '/usr/bin/tr']),
  B('coreutils-common', '8.32', '39.el9', 'coreutils common optional components', [], {}),
  B('util-linux', '2.37.4', '21.el9', 'A collection of basic system utilities', ['/usr/bin/lsblk', '/usr/bin/mount', '/usr/bin/umount', '/usr/bin/findmnt', '/usr/bin/dmesg', '/usr/bin/cal', '/usr/bin/rev', '/usr/bin/column', '/usr/sbin/blkid', '/usr/sbin/fdisk']),
  B('procps-ng', '3.3.17', '14.el9', 'System and process monitoring utilities', ['/usr/bin/ps', '/usr/bin/top', '/usr/bin/free', '/usr/bin/uptime', '/usr/bin/pgrep', '/usr/bin/pkill', '/usr/bin/vmstat', '/usr/bin/w', '/usr/sbin/sysctl']),
  B('findutils', '4.8.0', '7.el9', 'The GNU versions of find utilities', ['/usr/bin/find', '/usr/bin/xargs'], { epoch: 1 }),
  B('grep', '3.6', '5.el9', 'Pattern matching utilities', ['/usr/bin/grep', '/usr/bin/egrep', '/usr/bin/fgrep']),
  B('sed', '4.8', '9.el9', 'A GNU stream text editor', ['/usr/bin/sed']),
  B('gawk', '5.1.0', '6.el9', 'The GNU version of the AWK text processing utility', ['/usr/bin/gawk', '/usr/bin/awk']),
  B('diffutils', '3.7', '12.el9', 'A GNU collection of diff utilities', ['/usr/bin/diff', '/usr/bin/cmp']),
  B('tar', '1.34', '7.el9', 'A GNU file archiving program', ['/usr/bin/tar'], { epoch: 2 }),
  B('gzip', '1.12', '1.el9', 'The GNU data compression program', ['/usr/bin/gzip', '/usr/bin/gunzip', '/usr/bin/zcat']),
  B('xz', '5.2.5', '8.el9_0', 'Utilities for managing LZMA compressed files', ['/usr/bin/xz']),
  B('less', '590', '6.el9_6', 'A text file browser similar to more, but better', ['/usr/bin/less']),
  B('which', '2.21', '30.el9_6', 'Displays where a particular program in your path is located', ['/usr/bin/which']),
  B('man-db', '2.9.3', '7.el9', 'Tools for searching and reading man pages', ['/usr/bin/man', '/usr/bin/whereis']),
  B('shadow-utils', '4.9', '12.el9', 'Utilities to manage accounts and shadow account files', ['/usr/sbin/useradd', '/usr/sbin/usermod', '/usr/sbin/userdel', '/usr/sbin/groupadd', '/usr/sbin/groupmod', '/usr/sbin/groupdel', '/usr/bin/chage', '/usr/bin/gpasswd', '/usr/bin/passwd'], { epoch: 2 }),
  B('passwd', '0.80', '12.el9', 'An utility for setting or changing passwords using PAM', ['/usr/bin/passwd']),
  B('sudo', '1.9.5p2', '12.el9_6', 'Allows restricted root access for specified users', ['/usr/bin/sudo', '/etc/sudoers']),
  B('pam', '1.5.1', '23.el9', 'An extensible library which provides authentication for applications', ['/etc/pam.d/system-auth']),
  B('authselect', '1.2.6', '3.el9', 'Configures authentication and identity sources from supported profiles', ['/usr/bin/authselect']),
  B('openssh', '8.7p1', '46.el9', 'An open source implementation of SSH protocol version 2', ['/usr/bin/ssh-keygen']),
  B('openssh-clients', '8.7p1', '46.el9', 'An open source SSH client applications', ['/usr/bin/ssh', '/usr/bin/scp', '/etc/ssh/ssh_config']),
  B('openssh-server', '8.7p1', '46.el9', 'An open source SSH server daemon', ['/usr/sbin/sshd', '/etc/ssh/sshd_config', '/usr/lib/systemd/system/sshd.service'], { svc: 'sshd.service' }),
  B('iproute', '6.2.0', '6.el9_4', 'Advanced IP routing and network device configuration tools', ['/usr/sbin/ip', '/usr/sbin/ss']),
  B('iputils', '20210202', '11.el9_6.1', 'Network monitoring tools including ping', ['/usr/bin/ping']),
  B('NetworkManager', '1.52.0', '3.el9_6', 'Network connection manager and user applications', ['/usr/sbin/NetworkManager', '/usr/bin/nmcli', '/usr/lib/systemd/system/NetworkManager.service'], { epoch: 1, svc: 'NetworkManager.service' }),
  B('firewalld', '1.3.4', '15.el9_6', 'A firewall daemon with D-Bus interface providing a dynamic firewall', ['/usr/bin/firewall-cmd', '/usr/sbin/firewalld', '/usr/lib/systemd/system/firewalld.service'], { noarch: true, svc: 'firewalld.service' }),
  B('chrony', '4.6.1', '2.el9', 'An NTP client/server', ['/usr/sbin/chronyd', '/usr/bin/chronyc', '/etc/chrony.conf', '/usr/lib/systemd/system/chronyd.service'], { svc: 'chronyd.service' }),
  B('cronie', '1.5.7', '14.el9', 'Cron daemon for executing programs at set times', ['/usr/sbin/crond', '/usr/bin/crontab', '/etc/crontab', '/usr/lib/systemd/system/crond.service'], { svc: 'crond.service' }),
  B('rsyslog', '8.2310.0', '4.el9', 'Enhanced system logging and kernel message trapping daemon', ['/usr/sbin/rsyslogd', '/etc/rsyslog.conf', '/usr/lib/systemd/system/rsyslog.service'], { svc: 'rsyslog.service' }),
  B('audit', '3.1.5', '4.el9', 'User space tools for kernel auditing', ['/usr/sbin/auditd', '/usr/sbin/auditctl', '/usr/lib/systemd/system/auditd.service'], { svc: 'auditd.service' }),
  B('tuned', '2.25.1', '1.el9', 'A dynamic adaptive system tuning daemon', ['/usr/sbin/tuned', '/usr/lib/systemd/system/tuned.service'], { noarch: true, svc: 'tuned.service' }),
  B('irqbalance', '1.9.4', '2.el9', 'IRQ balancing daemon', ['/usr/sbin/irqbalance', '/usr/lib/systemd/system/irqbalance.service'], { epoch: 2, svc: 'irqbalance.service' }),
  B('dbus-broker', '28', '7.el9', 'Linux D-Bus Message Broker', ['/usr/bin/dbus-broker-launch'], { svc: 'dbus-broker.service' }),
  B('polkit', '0.117', '14.el9_6', 'An authorization framework', ['/usr/bin/pkexec', '/usr/lib/polkit-1/polkitd'], { svc: 'polkit.service' }),
  B('systemd', '252', '51.el9_6.2', 'System and Service Manager', ['/usr/bin/systemctl', '/usr/bin/journalctl', '/usr/bin/hostnamectl', '/usr/bin/timedatectl', '/usr/lib/systemd/systemd']),
  B('systemd-udev', '252', '51.el9_6.2', 'Rule-based device node and kernel event manager', ['/usr/lib/systemd/systemd-udevd']),
  B('kmod', '28', '10.el9', 'Linux kernel module management utilities', ['/usr/sbin/lsmod', '/usr/sbin/modprobe']),
  B('kernel', '5.14.0', '611.el9', 'The Linux kernel', []),
  B('kernel-core', '5.14.0', '611.el9', 'The kernel meta package', ['/boot/vmlinuz-5.14.0-611.el9.x86_64']),
  B('kernel-modules', '5.14.0', '611.el9', 'kernel modules to match the core kernel', []),
  B('kernel-tools', '5.14.0', '611.el9', 'Assorted kernel tools', ['/usr/bin/cpupower']),
  B('selinux-policy', '38.1.53', '2.el9_6.1', 'SELinux policy configuration', ['/etc/selinux/config'], { noarch: true }),
  B('selinux-policy-targeted', '38.1.53', '2.el9_6.1', 'SELinux targeted policy', [], { noarch: true }),
  B('libselinux', '3.6', '3.el9', 'SELinux library and simple utilities', ['/usr/sbin/getenforce', '/usr/sbin/setenforce']),
  B('libselinux-utils', '3.6', '3.el9', 'SELinux libselinux utilities', ['/usr/sbin/getenforce', '/usr/sbin/setenforce', '/usr/sbin/getsebool']),
  B('policycoreutils', '3.6', '2.1.el9', 'SELinux policy core utilities', ['/usr/sbin/sestatus', '/usr/sbin/restorecon', '/usr/sbin/setsebool', '/usr/sbin/semodule']),
  B('openssl', '3.2.2', '6.el9_5.1', 'Utilities from the general purpose cryptography library with TLS implementation', ['/usr/bin/openssl'], { epoch: 1 }),
  B('openssl-libs', '3.2.2', '6.el9_5.1', 'A general purpose cryptography library with TLS implementation', ['/usr/lib64/libssl.so.3'], { epoch: 1 }),
  B('curl', '7.76.1', '31.el9', 'A utility for getting files from remote servers (FTP, HTTP, and others)', ['/usr/bin/curl']),
  B('libcurl', '7.76.1', '31.el9', 'A library for getting files from web servers', ['/usr/lib64/libcurl.so.4']),
  B('ca-certificates', '2024.2.69_v8.0.303', '91.4.el9_4', 'The Mozilla CA root certificate bundle', ['/etc/pki/tls/certs/ca-bundle.crt'], { noarch: true }),
  B('python3', '3.9.21', '2.el9_6.2', 'Python 3.9 interpreter', ['/usr/bin/python3']),
  B('python3-libs', '3.9.21', '2.el9_6.2', 'Python runtime libraries', []),
  B('python3-dnf', '4.14.0', '29.el9', 'Python 3 interface to DNF', [], { noarch: true }),
  B('dnf', '4.14.0', '29.el9', 'Package manager', ['/usr/bin/dnf', '/usr/bin/yum', '/etc/dnf/dnf.conf'], { noarch: true }),
  B('yum', '4.14.0', '29.el9', 'Package manager', ['/usr/bin/yum'], { noarch: true }),
  B('rpm', '4.16.1.3', '37.el9', 'The RPM package management system', ['/usr/bin/rpm']),
  B('e2fsprogs', '1.46.5', '7.el9', 'Utilities for managing ext2, ext3, and ext4 file systems', ['/usr/sbin/mke2fs', '/usr/sbin/tune2fs']),
  B('xfsprogs', '6.4.0', '7.el9', 'Utilities for managing the XFS filesystem', ['/usr/sbin/mkfs.xfs', '/usr/sbin/xfs_repair']),
  B('lvm2', '2.03.24', '2.el9', 'Userland logical volume management tools', ['/usr/sbin/lvs', '/usr/sbin/vgs', '/usr/sbin/pvs'], { epoch: 9 }),
  B('device-mapper', '1.02.198', '2.el9', 'Device mapper library', [], { epoch: 9 }),
  B('dracut', '057', '88.git20250311.el9_6', 'Initramfs generator using udev', ['/usr/bin/dracut']),
  B('grub2-common', '2.06', '114.el9_6.rocky.0.1', 'Common files for grub2', [], { noarch: true, epoch: 1 }),
  B('tzdata', '2025b', '1.el9', 'Timezone data', ['/usr/share/zoneinfo/Asia/Seoul'], { noarch: true }),
  B('vim-minimal', '8.2.2637', '21.el9', 'A minimal version of the VIM editor', ['/usr/bin/vi'], { epoch: 2 }),
  B('hostname', '3.23', '6.el9', 'Utility to set/show the host name or domain name', ['/usr/bin/hostname']),
  B('sssd-client', '2.9.6', '4.el9_6.2', 'SSSD Client libraries for NSS and PAM', []),
  B('logrotate', '3.18.0', '12.el9', 'Rotates, compresses, removes and mails system log files', ['/usr/sbin/logrotate']),
  B('man-pages', '5.10', '10.el9', 'Linux kernel and C library user-space interface documentation', [], { noarch: true }),
];

export const PROTECTED = new Set(['dnf', 'yum', 'systemd', 'kernel', 'kernel-core', 'bash', 'glibc', 'rpm', 'sudo', 'shadow-utils', 'coreutils', 'filesystem', 'setup', 'rocky-release', 'python3-dnf', 'util-linux', 'openssh-server']);

// 설치된 기본 패키지의 의존 관계(역의존 계산용)
export const BASE_DEPS = {
  'openssh-server': ['openssh', 'openssl-libs'],
  'openssh-clients': ['openssh'],
  dnf: ['python3-dnf', 'rpm', 'yum'],
  yum: ['dnf'],
  'python3-dnf': ['python3', 'python3-libs'],
  curl: ['libcurl'],
  kernel: ['kernel-core', 'kernel-modules'],
  'selinux-policy-targeted': ['selinux-policy'],
  firewalld: ['python3'],
  'policycoreutils': ['libselinux-utils'],
};

// 업데이트 가능한 패키지 [이름, 새 버전, 새 릴리스]
export const UPDATES = [
  ['openssl', '3.2.2', '6.el9_5.2'],
  ['openssl-libs', '3.2.2', '6.el9_5.2'],
  ['curl', '7.76.1', '31.el9_6.1'],
  ['libcurl', '7.76.1', '31.el9_6.1'],
  ['tzdata', '2025c', '1.el9'],
];

export const REPOS = [
  ['appstream', 'Rocky Linux 9 - AppStream', true],
  ['baseos', 'Rocky Linux 9 - BaseOS', true],
  ['crb', 'Rocky Linux 9 - CRB', false],
  ['devel', 'Rocky Linux 9 - Devel WARNING! FOR BUILDROOT AND KOJI USE', false],
  ['extras', 'Rocky Linux 9 - Extras', true],
  ['plus', 'Rocky Linux 9 - Plus', false],
  ['epel', 'Extra Packages for Enterprise Linux 9 - x86_64', false],
];

// 서비스 유닛: [이름, 설명, 패키지, 상태 기본값 {on, enabled}, 프로세스, 포트]
export const UNITS = {
  'sshd.service': { desc: 'OpenSSH server daemon', pkg: 'openssh-server', docs: ['man:sshd(8)', 'man:sshd_config(5)'], cmd: '/usr/sbin/sshd -D [listener] 0 of 10-100 startups', comm: 'sshd', user: 'root', rss: 6400, ports: [['tcp', '0.0.0.0', 22], ['tcp', '[::]', 22]], preset: 'enabled', exec: '/usr/sbin/sshd -D $OPTIONS', ready: 'Server listening on 0.0.0.0 port 22.' },
  'crond.service': { desc: 'Command Scheduler', pkg: 'cronie', cmd: '/usr/sbin/crond -n', comm: 'crond', user: 'root', rss: 3100, preset: 'enabled', exec: '/usr/sbin/crond -n $CRONDARGS' },
  'firewalld.service': { desc: 'firewalld - dynamic firewall daemon', pkg: 'firewalld', docs: ['man:firewalld(1)'], cmd: '/usr/bin/python3 -s /usr/sbin/firewalld --nofork --nopid', comm: 'firewalld', user: 'root', rss: 36000, preset: 'enabled', exec: '/usr/sbin/firewalld --nofork --nopid $FIREWALLD_ARGS' },
  'NetworkManager.service': { desc: 'Network Manager', pkg: 'NetworkManager', docs: ['man:NetworkManager(8)'], cmd: '/usr/sbin/NetworkManager --no-daemon', comm: 'NetworkManager', user: 'root', rss: 13000, preset: 'enabled', exec: '/usr/sbin/NetworkManager --no-daemon' },
  'chronyd.service': { desc: 'NTP client/server', pkg: 'chrony', docs: ['man:chronyd(8)', 'man:chrony.conf(5)'], cmd: '/usr/sbin/chronyd -F 2', comm: 'chronyd', user: 'chrony', rss: 3900, ports: [['udp', '127.0.0.1', 323], ['udp', '[::1]', 323]], preset: 'enabled', exec: '/usr/sbin/chronyd $OPTIONS' },
  'auditd.service': { desc: 'Security Auditing Service', pkg: 'audit', docs: ['man:auditd(8)'], cmd: '/sbin/auditd', comm: 'auditd', user: 'root', rss: 5200, preset: 'enabled', exec: '/sbin/auditd' },
  'rsyslog.service': { desc: 'System Logging Service', pkg: 'rsyslog', docs: ['man:rsyslogd(8)'], cmd: '/usr/sbin/rsyslogd -n', comm: 'rsyslogd', user: 'root', rss: 6900, preset: 'enabled', exec: '/usr/sbin/rsyslogd -n $SYSLOGD_OPTIONS' },
  'tuned.service': { desc: 'Dynamic System Tuning Daemon', pkg: 'tuned', docs: ['man:tuned(8)'], cmd: '/usr/bin/python3 -Es /usr/sbin/tuned -l -P', comm: 'tuned', user: 'root', rss: 24000, preset: 'enabled', exec: '/usr/sbin/tuned -l -P' },
  'irqbalance.service': { desc: 'irqbalance daemon', pkg: 'irqbalance', docs: ['man:irqbalance(1)'], cmd: '/usr/sbin/irqbalance --foreground', comm: 'irqbalance', user: 'root', rss: 2900, preset: 'enabled', exec: '/usr/sbin/irqbalance --foreground' },
  'dbus-broker.service': { desc: 'D-Bus System Message Bus', pkg: 'dbus-broker', docs: ['man:dbus-broker-launch(1)'], cmd: '/usr/bin/dbus-broker-launch --scope system --audit', comm: 'dbus-broker-lau', user: 'dbus', rss: 3400, static: true, preset: 'enabled', exec: '/usr/bin/dbus-broker-launch --scope system --audit' },
  'polkit.service': { desc: 'Authorization Manager', pkg: 'polkit', docs: ['man:polkit(8)'], cmd: '/usr/lib/polkit-1/polkitd --no-debug', comm: 'polkitd', user: 'polkitd', rss: 12000, static: true, preset: 'enabled', exec: '/usr/lib/polkit-1/polkitd --no-debug' },
  'systemd-journald.service': { desc: 'Journal Service', pkg: 'systemd', docs: ['man:systemd-journald.service(8)'], cmd: '/usr/lib/systemd/systemd-journald', comm: 'systemd-journal', user: 'root', rss: 12000, static: true, preset: 'disabled' },
  'systemd-logind.service': { desc: 'User Login Management', pkg: 'systemd', docs: ['man:sd-login(3)'], cmd: '/usr/lib/systemd/systemd-logind', comm: 'systemd-logind', user: 'root', rss: 6000, static: true, preset: 'disabled' },
  'systemd-udevd.service': { desc: 'Rule-based Manager for Device Events and Files', pkg: 'systemd-udev', docs: ['man:systemd-udevd.service(8)'], cmd: '/usr/lib/systemd/systemd-udevd', comm: 'systemd-udevd', user: 'root', rss: 12000, static: true, preset: 'disabled' },
  'getty@tty1.service': { desc: 'Getty on tty1', pkg: 'systemd', docs: ['man:agetty(8)'], cmd: '/sbin/agetty -o -p -- \\u --noclear - linux', comm: 'agetty', user: 'root', rss: 1000, tty: 'tty1', preset: 'enabled' },
  'httpd.service': { desc: 'The Apache HTTP Server', pkg: 'httpd', docs: ['man:httpd.service(8)'], cmd: '/usr/sbin/httpd -DFOREGROUND', comm: 'httpd', user: 'root', rss: 11000, ports: [['tcp', '*', 80]], workers: 5, workerUser: 'apache', preset: 'disabled', exec: '/usr/sbin/httpd $OPTIONS -DFOREGROUND', ready: 'Server configured, listening on: port 80' },
  'nginx.service': { desc: 'The nginx HTTP and reverse proxy server', pkg: 'nginx', cmd: 'nginx: master process /usr/sbin/nginx', comm: 'nginx', user: 'root', rss: 3800, ports: [['tcp', '0.0.0.0', 80], ['tcp', '[::]', 80]], workers: 2, workerUser: 'nginx', workerCmd: 'nginx: worker process', preset: 'disabled', exec: '/usr/sbin/nginx' },
  'mariadb.service': { desc: 'MariaDB 10.5 database server', pkg: 'mariadb-server', docs: ['man:mariadbd(8)', 'https://mariadb.com/kb/en/library/systemd/'], cmd: '/usr/libexec/mariadbd --basedir=/usr', comm: 'mariadbd', user: 'mysql', rss: 85000, ports: [['tcp', '*', 3306]], preset: 'disabled', exec: '/usr/libexec/mariadbd --basedir=/usr' },
  'postgresql.service': { desc: 'PostgreSQL database server', pkg: 'postgresql-server', docs: ['man:postgres(1)'], cmd: '/usr/bin/postmaster -D /var/lib/pgsql/data', comm: 'postmaster', user: 'postgres', rss: 18000, ports: [['tcp', '127.0.0.1', 5432], ['tcp', '[::1]', 5432]], preset: 'disabled', exec: '/usr/bin/postmaster -D ${PGDATA}' },
  'vsftpd.service': { desc: 'Vsftpd ftp daemon', pkg: 'vsftpd', cmd: '/usr/sbin/vsftpd /etc/vsftpd/vsftpd.conf', comm: 'vsftpd', user: 'root', rss: 3000, ports: [['tcp', '*', 21]], preset: 'disabled', exec: '/usr/sbin/vsftpd /etc/vsftpd/vsftpd.conf' },
  'named.service': { desc: 'Berkeley Internet Name Domain (DNS)', pkg: 'bind', cmd: '/usr/sbin/named -u named -c /etc/named.conf', comm: 'named', user: 'named', rss: 62000, ports: [['tcp', '127.0.0.1', 53], ['udp', '127.0.0.1', 53]], preset: 'disabled', exec: '/usr/sbin/named -u named -c ${NAMEDCONF} $OPTIONS' },
  'redis.service': { desc: 'Redis persistent key-value database', pkg: 'redis', cmd: '/usr/bin/redis-server 127.0.0.1:6379', comm: 'redis-server', user: 'redis', rss: 9500, ports: [['tcp', '127.0.0.1', 6379]], preset: 'disabled', exec: '/usr/bin/redis-server /etc/redis/redis.conf --supervised systemd --daemonize no' },
  'memcached.service': { desc: 'memcached daemon', pkg: 'memcached', cmd: '/usr/bin/memcached -p 11211 -u memcached -m 64 -c 1024 -l 127.0.0.1,::1', comm: 'memcached', user: 'memcached', rss: 3600, ports: [['tcp', '127.0.0.1', 11211]], preset: 'disabled', exec: '/usr/bin/memcached -p 11211 -u memcached -m 64 -c 1024 -l 127.0.0.1,::1' },
  'smb.service': { desc: 'Samba SMB Daemon', pkg: 'samba', cmd: '/usr/sbin/smbd --foreground --no-process-group', comm: 'smbd', user: 'root', rss: 14000, ports: [['tcp', '0.0.0.0', 445], ['tcp', '0.0.0.0', 139]], preset: 'disabled', exec: '/usr/sbin/smbd --foreground --no-process-group $SMBDOPTIONS' },
  'nfs-server.service': { desc: 'NFS server and services', pkg: 'nfs-utils', cmd: '[nfsd]', comm: 'nfsd', user: 'root', rss: 0, ports: [['tcp', '0.0.0.0', 2049]], preset: 'disabled', exec: '/usr/sbin/exportfs -r' },
  'postfix.service': { desc: 'Postfix Mail Transport Agent', pkg: 'postfix', cmd: '/usr/libexec/postfix/master -w', comm: 'master', user: 'root', rss: 4400, ports: [['tcp', '127.0.0.1', 25]], preset: 'disabled', exec: '/usr/sbin/postfix start' },
  'fail2ban.service': { desc: 'Fail2Ban Service', pkg: 'fail2ban', docs: ['man:fail2ban(1)'], cmd: '/usr/bin/python3 -s /usr/bin/fail2ban-server -xf start', comm: 'fail2ban-server', user: 'root', rss: 24000, preset: 'disabled', exec: '/usr/bin/fail2ban-server -xf start' },
  'sysstat.service': { desc: 'Resets System Activity Logs', pkg: 'sysstat', oneshot: true, preset: 'enabled', exec: '/usr/lib64/sa/sa1 --boot' },
};

// 기본으로 켜져 있는 서비스
export const BOOT_ENABLED = ['sshd.service', 'crond.service', 'firewalld.service', 'NetworkManager.service', 'chronyd.service', 'auditd.service', 'rsyslog.service', 'tuned.service', 'irqbalance.service', 'getty@tty1.service'];
export const BOOT_ACTIVE = [...BOOT_ENABLED, 'dbus-broker.service', 'polkit.service', 'systemd-journald.service', 'systemd-logind.service', 'systemd-udevd.service'];

export const FW_SERVICES = {
  ssh: [22, 'tcp'], http: [80, 'tcp'], https: [443, 'tcp'], ftp: [21, 'tcp'], cockpit: [9090, 'tcp'], 'dhcpv6-client': [546, 'udp'], dns: [53, 'tcp'], mysql: [3306, 'tcp'],
  postgresql: [5432, 'tcp'], nfs: [2049, 'tcp'], samba: [445, 'tcp'], smtp: [25, 'tcp'], imap: [143, 'tcp'], imaps: [993, 'tcp'], pop3: [110, 'tcp'], pop3s: [995, 'tcp'],
  ntp: [123, 'udp'], redis: [6379, 'tcp'], 'http3': [443, 'udp'], rdp: [3389, 'tcp'], smtps: [465, 'tcp'], snmp: [161, 'udp'], syslog: [514, 'udp'], tftp: [69, 'udp'], vnc: [5900, 'tcp'],
};
export const FW_ZONES = ['block', 'dmz', 'drop', 'external', 'home', 'internal', 'nm-shared', 'public', 'trusted', 'work'];
export const FW_ZONE_DEFAULT_SERVICES = {
  block: [], dmz: ['ssh'], drop: [], external: ['ssh'], home: ['cockpit', 'dhcpv6-client', 'mdns', 'samba-client', 'ssh'], internal: ['cockpit', 'dhcpv6-client', 'mdns', 'samba-client', 'ssh'],
  'nm-shared': ['dhcp', 'dns', 'ssh'], public: ['cockpit', 'dhcpv6-client', 'ssh'], trusted: [], work: ['cockpit', 'dhcpv6-client', 'ssh'],
};
export const FW_ZONE_TARGET = { block: '%%REJECT%%', drop: 'DROP', trusted: 'ACCEPT', 'nm-shared': 'ACCEPT' };

export const SELINUX_BOOLEANS = {
  httpd_can_network_connect: false, httpd_can_network_connect_db: false, httpd_can_sendmail: false, httpd_enable_homedirs: false, httpd_use_nfs: false,
  ftpd_full_access: false, samba_enable_home_dirs: false, nfs_export_all_rw: true, nfs_export_all_ro: true, ssh_sysadm_login: false, use_nfs_home_dirs: false,
  container_manage_cgroup: false, allow_ftpd_anon_write: false, selinuxuser_ping: true, mysql_connect_any: false,
};
