import assert from 'node:assert/strict';
import { makeSession, runTests } from '../helpers.js';
import { flattenCatalog } from '../../src/session.js';
import { coreCommands } from '../../src/commands/index.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const S = (answers) => makeSession('ubuntu2404', answers);
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

t('프롬프트, id, uname, os-release', async () => {
  const { run, sh } = await S();
  assert.equal(sh.prompt(), 'ubuntu@ubuntu:~$ ');
  assert.equal(await run('whoami'), 'ubuntu\n');
  assert.equal(await run('id'), 'uid=1000(ubuntu) gid=1000(ubuntu) groups=1000(ubuntu),4(adm),24(cdrom),27(sudo),30(dip),110(lxd)\n');
  assert.match(await run('uname -a'), /^Linux ubuntu 6\.8\.0-31-generic #31-Ubuntu SMP PREEMPT_DYNAMIC .* x86_64 x86_64 x86_64 GNU\/Linux\n$/);
  assert.match(await run('cat /etc/os-release'), /PRETTY_NAME="Ubuntu 24\.04 LTS"[\s\S]*VERSION="24\.04 LTS \(Noble Numbat\)"/);
  assert.equal(await run('lsb_release -sc'), 'noble\n');
  await run('cd /etc');
  assert.equal(sh.prompt(), 'ubuntu@ubuntu:/etc$ ');
  assert.equal(await run('date +%Z'), 'UTC\n');
});

t('sudo 비밀번호 질문과 root 전환', async () => {
  const { run, sh } = await S(['pw']);
  const out = await run('sudo whoami');
  assert.equal(out, '[sudo] password for ubuntu: pw\nroot\n');
  assert.equal(await run('sudo whoami'), 'root\n');
  await run('sudo -i');
  assert.equal(sh.prompt(), 'root@ubuntu:~# ');
  assert.equal(await run('pwd'), '/root\n');
  assert.equal(await run('exit'), 'logout\n');
  assert.equal(sh.prompt(), 'ubuntu@ubuntu:~$ ');
  await run('sudo su');
  assert.equal(sh.prompt(), 'root@ubuntu:/home/ubuntu# ');
  await run('exit');
  assert.equal(sh.prompt(), 'ubuntu@ubuntu:~$ ');
});

t('sudo 없이는 root 파일을 못 읽는다', async () => {
  const { run } = await S();
  assert.equal(await run('cat /etc/shadow'), 'cat: /etc/shadow: Permission denied\n');
  assert.equal(await run('ls /root'), "ls: cannot open directory '/root': Permission denied\n");
  assert.match(await run('sudo cat /etc/shadow'), /^\[sudo\] password for ubuntu: n\nroot:\*:/);
  assert.equal(await run('useradd x'), 'useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.\n');
  assert.equal(await run('ufw status'), 'ERROR: You need to be root to run this script\n');
});

t('ls 기본 별칭과 type', async () => {
  const { run } = await S();
  assert.equal(await run('type ls'), "ls is aliased to `ls --color=auto'\n");
  assert.match(await run('ls -la'), /\x1b\[01;34m\.\x1b\[0m/);
  const ll = plain(await run('ll'));
  assert.match(ll, /^total \d+\n/);
  assert.match(ll, /\.bashrc\n/);
});

t('apt install이 dpkg, systemctl, ss, curl에 반영된다', async () => {
  const { run } = await S();
  assert.match(await run('systemctl status nginx'), /Unit nginx\.service could not be found\./);
  assert.match(await run('nginx -v'), /Command 'nginx' not found, but can be installed with:\nsudo apt install nginx\n/);
  const inst = await run('sudo apt install -y nginx');
  assert.match(inst, /The following NEW packages will be installed:\n {2}nginx-common nginx\n/);
  assert.match(inst, /Setting up nginx \(1\.24\.0-2ubuntu7\) \.\.\./);
  assert.match(await run('dpkg -l nginx'), /^ii {2}nginx 1\.24\.0-2ubuntu7 amd64 /m);
  assert.match(plain(await run('systemctl status nginx')), /Active: active \(running\)/);
  assert.match(await run('ss -tln'), /0\.0\.0\.0:80 /);
  assert.match(await run('curl -s localhost'), /<title>Welcome to nginx!<\/title>/);
  assert.equal(await run('nginx -v'), 'nginx version: nginx/1.24.0 (Ubuntu)\n');
  assert.match(await run('dpkg -S /usr/sbin/nginx'), /^nginx: \/usr\/sbin\/nginx\n/);
  await run('sudo systemctl stop nginx');
  assert.equal(await run('systemctl is-active nginx'), 'inactive\n');
  assert.doesNotMatch(await run('ss -tln'), /:80 /);
  const rm = await run('sudo apt purge -y nginx');
  assert.match(rm, /The following packages will be REMOVED:\n {2}nginx\*/);
  assert.match(await run('dpkg -l nginx'), /no packages found matching nginx/);
});

t('apt update, upgrade, list', async () => {
  const { run } = await S();
  assert.match(await run('apt list --upgradable'), /^Listing\.\.\. Done\n/);
  const up = await run('sudo apt update');
  assert.match(up, /Hit:1 http:\/\/archive\.ubuntu\.com\/ubuntu noble InRelease/);
  assert.match(up, /5 packages can be upgraded\. Run 'apt list --upgradable' to see them\./);
  assert.match(await run('sudo apt upgrade -y'), /5 upgraded, 0 newly installed, 0 to remove and 0 not upgraded\./);
  assert.match(await run('apt list --upgradable'), /^Listing\.\.\. Done\n$/);
  assert.match(await run('apt install tree'), /E: Could not open lock file \/var\/lib\/dpkg\/lock-frontend - open \(13: Permission denied\)/);
});

t('설치 안 된 명령은 설치 안내, 모르는 명령은 command not found', async () => {
  const { run, sh } = await S();
  assert.equal(await run('tree'), "Command 'tree' not found, but can be installed with:\nsudo apt install tree\n");
  assert.equal(sh.state.status, 127);
  assert.equal(await run('htop'), "Command 'htop' not found, but can be installed with:\nsudo apt install htop\n");
  assert.equal(await run('qwerty'), 'qwerty: command not found\n');
  await run('sudo apt install -y tree');
  assert.match(await run('tree -L 1 /etc'), /^\/etc\n.*\n/);
});

t('ufw 규칙이 상태에 남는다', async () => {
  const { run } = await S(['pw', 'y']);
  assert.equal(await run('sudo ufw status'), '[sudo] password for ubuntu: pw\nStatus: inactive\n');
  assert.equal(await run('sudo ufw allow 22/tcp'), 'Rules updated\nRules updated (v6)\n');
  assert.match(await run('sudo ufw enable'), /Command may disrupt existing ssh connections\. Proceed with operation \(y\|n\)\? y\nFirewall is active and enabled on system startup\n/);
  const st = await run('sudo ufw status');
  assert.equal(st, ['Status: active', '', 'To                         Action      From', '--                         ------      ----', '22/tcp                     ALLOW       Anywhere', '22/tcp (v6)                ALLOW       Anywhere (v6)', ''].join('\n'));
  await run('sudo ufw allow 80/tcp');
  assert.match(await run('sudo ufw status numbered'), /\[ 1\] 22\/tcp[\s\S]*\[ 3\] 80\/tcp/);
  await run('sudo ufw deny 3306');
  assert.match(await run('sudo ufw status verbose'), /Default: deny \(incoming\), allow \(outgoing\), disabled \(routed\)/);
});

t('계정 생성이 passwd, group, id, getent에 반영된다', async () => {
  const { run } = await S();
  await run('sudo groupadd dev');
  assert.match(await run('getent group dev'), /^dev:x:1001:\n$/);
  await run('sudo useradd -m -s /bin/bash -G dev alice');
  assert.match(await run('getent passwd alice'), /^alice:x:1001:1002::\/home\/alice:\/bin\/bash\n$/);
  assert.match(await run('id alice'), /^uid=1001\(alice\) gid=1002\(alice\) groups=1002\(alice\),1001\(dev\)\n$/);
  assert.match(await run('ls -ld /home/alice'), /^drwxr-x--- 2 alice alice 4096 /);
  await run('sudo usermod -aG sudo alice');
  assert.match(await run('id alice'), /27\(sudo\)/);
  assert.match(await run('sudo grep alice /etc/shadow'), /^alice:!:/);
  assert.equal(await run('sudo userdel -r alice'), '');
  assert.equal(await run('id alice'), 'id: ‘alice’: no such user\n');
});

t('adduser는 대화형으로 계정을 만든다', async () => {
  const { run } = await S(['pw', 'Passw0rd!', 'Passw0rd!', 'Alice Kim', '', '', '', '', 'y']);
  const out = await run('sudo adduser alice');
  assert.match(out, /info: Adding user `alice' \.\.\./);
  assert.match(out, /New password: /);
  assert.match(out, /passwd: password updated successfully/);
  assert.match(out, /Is the information correct\? \[Y\/n\] y/);
  assert.match(await run('getent passwd alice'), /^alice:x:1001:1001:Alice Kim,,,:\/home\/alice:\/bin\/bash\n$/);
});

t('systemctl: 권한, 상태, enable', async () => {
  const { run } = await S(['ubuntu']);
  assert.match(plain(await run('systemctl status ssh')), /^● ssh\.service - OpenBSD Secure Shell server\n {5}Loaded: loaded \(\/usr\/lib\/systemd\/system\/ssh\.service; enabled; preset: enabled\)\n {5}Active: active \(running\)/);
  assert.equal(await run('systemctl is-enabled ssh'), 'enabled\n');
  const denied = await run('systemctl restart ssh');
  assert.match(denied, /==== AUTHENTICATING FOR org\.freedesktop\.systemd1\.manage-units ====/);
  assert.match(denied, /Authentication is required to restart 'ssh\.service'\./);
  await run('sudo systemctl disable ssh');
  assert.equal(await run('systemctl is-enabled ssh'), 'disabled\n');
  await run('sudo systemctl stop cron');
  assert.equal(await run('systemctl is-active cron'), 'inactive\n');
  assert.match(await run('journalctl -u cron -n 2'), /cron\.service/);
});

t('hostnamectl과 timedatectl', async () => {
  const { run, sh } = await S();
  assert.match(await run('hostnamectl'), /Static hostname: ubuntu\n/);
  await run('sudo hostnamectl set-hostname web01');
  assert.equal(await run('hostname'), 'web01\n');
  assert.equal(sh.prompt(), 'ubuntu@ubuntu:~$ ');
  assert.match(await run('timedatectl'), /Time zone: Etc\/UTC \(UTC, \+0000\)/);
  await run('sudo timedatectl set-timezone Asia/Seoul');
  assert.equal(await run('date +%Z'), 'KST\n');
});

t('ps, free, df, lsblk, ip, ss 모양', async () => {
  const { run } = await S();
  assert.match(await run('ps aux'), /^USER {9}PID %CPU %MEM {4}VSZ {3}RSS TTY {6}STAT START {3}TIME COMMAND\nroot {11}1 /);
  assert.match(await run('free -h'), /^ {15}total {8}used {8}free {6}shared {2}buff\/cache {3}available\nMem:/);
  assert.match(await run('df -h /'), /^Filesystem {25}Size {2}Used Avail Use% Mounted on\n\/dev\/mapper\/ubuntu--vg-ubuntu--lv /);
  assert.match(await run('lsblk'), /^NAME {22}MAJ:MIN RM {2}SIZE RO TYPE MOUNTPOINTS\n/);
  assert.equal(await run('ip -br a'), ['lo               UNKNOWN        127.0.0.1/8 ::1/128 ', 'enp0s3           UP             192.168.0.50/24 fe80::a00:27ff:fe3a:5c1e/64 ', ''].join('\n'));
  assert.match(await run('ss -tln'), /^State {2}Recv-Q Send-Q Local Address:Port Peer Address:Port Process\nLISTEN/);
  assert.match(await run('uptime'), /^ \d\d:\d\d:\d\d up {2}2:17, {2}1 user, {2}load average: /);
});

t('kill이 프로세스 목록과 서비스 상태에 반영된다', async () => {
  const { run } = await S(['pw']);
  const pid = (await run('pgrep cron')).trim();
  assert.match(pid, /^\d+$/);
  assert.equal(await run(`kill ${pid}`), `bash: kill: (${pid}) - Operation not permitted\n`);
  assert.equal(await run(`sudo kill ${pid}`), '[sudo] password for ubuntu: pw\n');
  assert.equal(await run('pgrep cron'), '');
  assert.equal(await run('systemctl is-active cron'), 'inactive\n');
});

t('텍스트 도구', async () => {
  const { run } = await S();
  await run('printf "b\\na\\nb\\n" > f.txt');
  assert.equal(await run('sort f.txt | uniq -c'), '      1 a\n      2 b\n');
  assert.equal(await run('cut -d: -f1 /etc/passwd | head -n 2'), 'root\ndaemon\n');
  assert.equal(await run("sed 's/b/X/' f.txt"), 'X\na\nX\n');
  assert.equal(await run("awk -F: '{print $1}' /etc/passwd | head -n 1"), 'root\n');
  assert.equal(await run('echo abc | tr a-z A-Z'), 'ABC\n');
  assert.equal(await run('seq 1 3 | xargs -n1 echo n'), 'n 1\nn 2\nn 3\n');
});

t('tar, gzip, ln, stat', async () => {
  const { run } = await S();
  await run('mkdir d && echo hi > d/a.txt');
  assert.equal(await run('tar -czf d.tgz d'), '');
  assert.equal(await run('tar -tzf d.tgz'), 'd/\nd/a.txt\n');
  await run('rm -r d');
  await run('tar -xzf d.tgz');
  assert.equal(await run('cat d/a.txt'), 'hi\n');
  await run('ln -s d/a.txt link');
  assert.match(plain(await run('ls -l link')), /link -> d\/a\.txt\n$/);
  assert.match(await run('stat d/a.txt'), /^ {2}File: d\/a\.txt\n {2}Size: 3 /);
  assert.equal(await run('file d/a.txt'), 'd/a.txt: ASCII text\n');
  await run('gzip -k d/a.txt');
  assert.equal(await run('zcat d/a.txt.gz'), 'hi\n');
});

t('crontab과 logger', async () => {
  const { run } = await S();
  assert.equal(await run('crontab -l'), 'no crontab for ubuntu\n');
  await run('echo "0 3 * * * /bin/true" > c.txt');
  await run('crontab c.txt');
  assert.equal(await run('crontab -l'), '0 3 * * * /bin/true\n');
  await run('logger hello');
  assert.match(await run('sudo tail -n 1 /var/log/syslog'), /ubuntu: hello\n$/);
});

t('netplan과 ip가 같은 상태를 본다', async () => {
  const { run } = await S();
  assert.match(await run('sudo netplan get'), /enp0s3:\n {6}dhcp4: true/);
  await run('sudo ip addr add 192.168.0.60/24 dev enp0s3');
  assert.match(await run('ip -4 a show enp0s3'), /inet 192\.168\.0\.60\/24/);
  assert.equal(await run('ping -c 1 localhost | head -n 1'), 'PING localhost (127.0.0.1) 56(84) bytes of data.\n');
});

t('dmesg는 일반 사용자에게 막혀 있다', async () => {
  const { run } = await S();
  assert.equal(await run('dmesg'), 'dmesg: read kernel buffer failed: Operation not permitted\n');
  assert.match(await run('sudo dmesg | head -n 1'), /Linux version 6\.8\.0-31-generic/);
});

t('which, whereis, man, history', async () => {
  const { run } = await S();
  assert.equal(await run('which ls'), '/usr/bin/ls\n');
  assert.equal(await run('which cd'), '');
  assert.match(await run('man ls'), /^LS\(1\)/);
  assert.match(await run('history'), /1 {2}which ls|which cd/);
});

t('카탈로그가 구현 명령을 모두 포함하고 규모를 채운다', async () => {
  const { profile } = await S();
  const cat = flattenCatalog(profile.catalog).map((c) => c.name);
  const impl = new Set([...Object.keys(coreCommands), ...Object.keys(profile.commands), ...profile.specs.map((s) => s.name)]);
  assert.deepEqual([...impl].filter((n) => !cat.includes(n)), []);
  assert.equal(new Set(cat).size, cat.length);
  assert.ok(impl.size >= 120, `구현 ${impl.size}`);
  assert.ok(cat.length >= 150, `카탈로그 ${cat.length}`);
  for (const c of flattenCatalog(profile.catalog)) {
    assert.ok(c.desc && c.usage, c.name);
    assert.doesNotMatch(c.desc + c.usage, /[\u{1F300}-\u{1FAFF}]/u, c.name);
  }
});

t('확장 카탈로그는 1000개 이상이고 모든 예제가 응답한다', async () => {
  const { run, profile } = await S(Array(3000).fill('n'));
  const cat = flattenCatalog(profile.catalog);
  assert.ok(cat.length >= 1000, `카탈로그 ${cat.length}`);
  const impl = new Set([...Object.keys(profile.commands), ...profile.specs.map((s) => s.name), ...Object.keys(coreCommands)]);
  assert.deepEqual(cat.filter((c) => !impl.has(c.name)).map((c) => c.name), []);
  const bad = [];
  for (const c of cat) {
    for (const [ex] of c.examples) {
      if (/^(vi|vim|nano|top|less|more|man|ssh|scp|passwd|su|sudo -i)\b/.test(ex)) continue;
      const out = await run(ex);
      if (/지원하지 않습니다|아직 구현|command not found|internal error/.test(out)) bad.push(`${ex} -> ${out.split('\n')[0]}`);
    }
  }
  assert.deepEqual(bad, []);
  const lv = profile.verifyLevels;
  assert.deepEqual(Object.keys(lv).filter((n) => !['real', 'doc', 'guess'].includes(lv[n])), []);
});

t('--help와 --version은 모든 확장 명령에서 응답한다', async () => {
  const { run } = await S();
  assert.match(await run('lvs --help'), /^사용법: lvs/);
  assert.equal(await run('sha256sum --version'), 'sha256sum (GNU coreutils) 9.4\n');
  assert.match(await run('pvs --help'), /옵션/);
});

t('해시, 체크섬, 인코딩 명령', async () => {
  const { run } = await S();
  await run('echo -n hello > h.txt');
  assert.equal(await run('md5sum h.txt'), '5d41402abc4b2a76b9719d911017c592  h.txt\n');
  assert.equal(await run('sha1sum h.txt'), 'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d  h.txt\n');
  assert.equal(await run('sha256sum h.txt'), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824  h.txt\n');
  assert.equal(await run('cksum h.txt'), '3287646509 5 h.txt\n');
  assert.equal(await run('base32 h.txt'), 'NBSWY3DP\n');
  await run('sha256sum h.txt > sums.txt');
  assert.equal(await run('sha256sum -c sums.txt'), 'h.txt: OK\n');
  assert.equal(await run('xxd h.txt'), '00000000: 6865 6c6c 6f                             hello\n');
});

t('expr, factor, bc, let', async () => {
  const { run } = await S();
  assert.equal(await run('expr 2 + 3 \\* 4'), '14\n');
  assert.equal(await run('expr length hello'), '5\n');
  assert.equal(await run('expr 5 % 0'), 'expr: division by zero\n');
  assert.equal(await run('factor 60 97'), '60: 2 2 3 5\n97: 97\n');
  await run("echo 'scale=3; 10/3; 2^10' > b.txt");
  assert.equal(await run('bc b.txt'), '3.333\n1024\n');
  await run('let x=5+3');
  assert.equal(await run('echo $x'), '8\n');
});

t('join, comm, fold, tsort, cmp', async () => {
  const { run } = await S();
  await run("printf 'a 1\\nb 2\\n' > x1");
  await run("printf 'a x\\nc y\\n' > x2");
  assert.equal(await run('join x1 x2'), 'a 1 x\n');
  assert.equal(await run('join -a 1 x1 x2'), 'a 1 x\nb 2\n');
  await run("printf 'a\\nb\\nc\\n' > c1");
  await run("printf 'b\\nc\\nd\\n' > c2");
  assert.equal(await run('comm -12 c1 c2'), 'b\nc\n');
  assert.equal(await run('comm -23 c1 c2'), 'a\n');
  assert.equal(await run('fold -w 3 c1'), 'a\nb\nc\n');
  assert.match(await run('cmp c1 c2'), /c1 c2 differ: byte 1, line 1/);
});

t('bash 내장: pushd/popd, source, set, command, timeout', async () => {
  const { run, sh } = await S();
  assert.equal(await run('pushd /tmp'), '/tmp ~\n');
  assert.equal(sh.state.cwd, '/tmp');
  assert.equal(await run('popd'), '~\n');
  assert.equal(sh.state.cwd, '/home/ubuntu');
  assert.equal(await run('popd'), 'bash: popd: directory stack empty\n');
  await run("echo 'FOO=bar' > env.sh");
  await run('source env.sh');
  assert.equal(await run('echo $FOO'), 'bar\n');
  assert.equal(await run('command -v ls'), '/usr/bin/ls\n');
  assert.equal(await run('timeout 5 echo ok'), 'ok\n');
  await run('timeout 1 sleep 3');
  assert.equal(await run('echo $?'), '124\n');
  assert.equal(await run('shopt -s globstar'), '');
  assert.equal(await run('shopt -p globstar'), 'shopt -s globstar\n');
  assert.equal(await run('ulimit -n'), '1024\n');
});

t('chgrp와 ssh-keygen은 파일 시스템을 바꾼다', async () => {
  const { run } = await S();
  await run('touch f.txt');
  assert.equal(await run('chgrp adm f.txt'), '');
  assert.match(await run('ls -l f.txt'), /ubuntu adm/);
  assert.equal(await run('chgrp nogroup2 f.txt'), "chgrp: invalid group: ‘nogroup2’\n");
  const out = await run("ssh-keygen -t ed25519 -f k1 -N ''");
  assert.match(out, /Your public key has been saved in k1\.pub/);
  assert.match(out, /SHA256:\S+ ubuntu@ubuntu/);
  assert.match(await run('cat k1'), /BEGIN OPENSSH PRIVATE KEY/);
  assert.match(await run('cat k1.pub'), /^ssh-ed25519 \S+ ubuntu@ubuntu\n$/);
  assert.match(await run('ssh-keygen -l -f k1.pub'), /^256 SHA256:\S+ ubuntu@ubuntu \(ED25519\)\n$/);
});

t('root가 필요한 확장 명령은 일반 사용자에게 안내만 한다', async () => {
  const { run } = await S(['pw']);
  assert.match(await run('sudo lvs'), /ubuntu-vg/);
  assert.match(await run('lvs --help'), /^사용법/);
});

t('패키지가 필요한 확장 명령은 설치 전에 안내한다', async () => {
  const { run } = await S(['pw']);
  assert.match(await run('htop --version'), /Command 'htop' not found, but can be installed with:\nsudo apt install htop/);
  await run('sudo apt install -y htop');
  assert.equal(await run('htop --version'), 'htop 3.3.0\n');
});

t('편집기와 scp는 안내 메시지를 낸다', async () => {
  const { run } = await S();
  assert.match(await run('vi'), /전체 화면 편집기를 열 수 없습니다/);
  assert.match(await run('nano --version'), /GNU nano, version 7\.2/);
  assert.match(await run('scp a.txt u@host:/tmp'), /Could not resolve hostname host/);
  assert.equal(await run('visudo -c'), 'visudo: /etc/sudoers: Permission denied\n');
});

t('apt: hold한 패키지는 upgrade에서 kept back, 나머지는 설치되어 dpkg와 맞는다', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  await run('sudo apt-mark hold curl');
  const out = await run('sudo apt upgrade -y');
  assert.match(out, /The following packages have been kept back:\n  curl\n/);
  assert.match(out, /4 upgraded, 0 newly installed, 0 to remove and 1 not upgraded\./);
  assert.match(out, /Setting up libc6 \(2\.39-0ubuntu8\.4\)/);
  assert.match(await run('dpkg -l libc6'), /2\.39-0ubuntu8\.4/);
  assert.match(await run('apt list --upgradable'), /curl\/noble-updates/);
  assert.doesNotMatch(await run('apt list --upgradable'), /libc6/);
  assert.match(await run('sudo apt upgrade -y'), /0 upgraded, 0 newly installed, 0 to remove and 1 not upgraded\./);
});

t('apt: 이름=버전, .deb, rdepends, check, 지원하지 않는 하위 명령', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  assert.equal(await run('sudo apt install nginx=9'), "E: Version '9' for 'nginx' was not found\n");
  assert.equal(await run('sudo apt install ./a.deb'), 'E: Unsupported file ./a.deb given on commandline\n');
  assert.match(await run('sudo apt install nginx=1.24.0-2ubuntu7 -s'), /Inst nginx \(1\.24\.0-2ubuntu7/);
  assert.match(await run('apt rdepends nginx-common'), /^nginx-common\nReverse Depends:\n  nginx\n$/);
  assert.match(await run('sudo apt-get check'), /^Reading package lists\.\.\. Done\n/);
  assert.match(await run('sudo apt-get source curl'), /지원하지 않습니다/);
  assert.equal(await run('sudo dpkg --configure -a'), '');
});

t('snap: 설치와 제거가 snap changes에 남는다', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  assert.equal(await run('snap changes'), 'No changes found.\n');
  assert.equal(await run('sudo snap install hello-world'), 'hello-world 6.4 from Canonical✓ installed\n');
  await run('sudo snap remove hello-world');
  const ch = await run('snap changes');
  assert.match(ch, /^ID +Status +Spawn +Ready +Summary\n1 +Done +today at 00:30 UTC +today at 00:30 UTC +Install "hello-world" snap\n2 +Done .*Remove "hello-world" snap\n$/);
});

t('LVM: lvcreate, lvextend -r, resize2fs가 lvs, vgs, df에 이어진다', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  assert.match(await run('sudo vgs'), /ubuntu-vg +1 +1 +0 wz--n- <23\.00g <11\.00g\n$/);
  assert.equal(await run('sudo lvcreate -L 5G -n data ubuntu-vg'), '  Logical volume "data" created.\n');
  assert.match(await run('sudo lvs'), /data +ubuntu-vg -wi-a----- +5\.00g\n$/);
  assert.match(await run('sudo lvcreate -L 9G -n big ubuntu-vg'), /has insufficient free space \(1535 extents\): 2304 required\./);
  assert.match(await run('sudo lvremove ubuntu-vg/ubuntu-lv'), /contains a filesystem in use/);
  const rm = await run('sudo lvremove ubuntu-vg/data');
  assert.match(rm, /Do you really want to remove active logical volume ubuntu-vg\/data\? \[y\/n\]: n\n/);
  assert.match(rm, /not removed\./);
  assert.match(await run('sudo lvremove -f ubuntu-vg/data'), /Logical volume "data" successfully removed\./);
  const before = await run('df -h /');
  const ext = await run('sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv');
  assert.match(ext, /changed from 12\.00 GiB \(3072 extents\) to <23\.00 GiB \(5887 extents\)\./);
  assert.match(ext, /old_desc_blocks = 2, new_desc_blocks = 3\nThe filesystem on \/dev\/ubuntu-vg\/ubuntu-lv is now 6028288 \(4k\) blocks long\./);
  assert.notEqual(await run('df -h /'), before);
  assert.match(await run('sudo vgs'), /<23\.00g +0\.00g\n$/);
  assert.match(await run('sudo resize2fs /dev/ubuntu-vg/ubuntu-lv'), /Nothing to do!/);
  assert.match(await run('lvs'), /WARNING: Running as a non-root user/);
});

t('mount -a는 조용하고 remount,ro는 mount 출력과 쓰기에 반영된다', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  assert.equal(await run('sudo mount -a'), '');
  assert.equal(await run('sudo swapon -a'), '');
  assert.equal(await run('sudo mount -o remount,ro /'), '');
  assert.match(plain(await run('mount')), /ubuntu--lv on \/ type ext4 \(ro,relatime\)/);
  assert.equal(await run('touch /tmp/x'), "touch: cannot touch '/tmp/x': Read-only file system\n");
  assert.equal(await run('sudo mount -o remount,rw /'), '');
  assert.equal(await run('touch /tmp/x'), '');
  assert.match(await run('sudo mount -o remount,ro /nope'), /mount point not mounted or bad option/);
});

t('shutdown과 reboot: 예약, 취소, 재부팅 뒤 uptime 초기화', async () => {
  const { run } = await S(['pw']);
  await run('sudo true');
  assert.match(await run('shutdown now'), /Interactive authentication required/);
  assert.match(await run('sudo shutdown +5'), /^Shutdown scheduled for Wed 2026-12-16 00:35:00 UTC, use 'shutdown -c' to cancel\.\n$/);
  assert.equal(await run('sudo shutdown -c'), '');
  assert.match(await run('sudo shutdown abc'), /Failed to parse time specification: abc/);
  assert.match(await run('uptime'), /up\s+2:17/);
  assert.match(await run('sudo reboot'), /closed by remote host/);
  assert.match(await run('uptime'), /up 0 min/);
  assert.match(await run('uptime -s'), /^2026-12-16 00:30:00\n$/);
});

runTests(tests);
