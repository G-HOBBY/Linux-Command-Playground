import assert from 'node:assert/strict';
import { makeSession, runTests } from '../helpers.js';
import { flattenCatalog } from '../../src/session.js';
import { coreCommands } from '../../src/commands/index.js';
import { verifyLevels } from '../../src/os/rocky9/index.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const S = (answers) => makeSession('rocky9', answers);

t('프로필 규모: 구현 600개 이상, 카탈로그 600개 이상, 모두 문서화', async () => {
  const { sh, profile } = await S();
  const catalog = flattenCatalog(profile.catalog);
  const names = new Set(catalog.map((c) => c.name));
  const implemented = Object.keys(sh.commands);
  assert.equal(names.size, catalog.length, '카탈로그 이름 중복');
  assert.deepEqual(implemented.filter((n) => !names.has(n)), [], '카탈로그에 없는 구현 명령');
  for (const n of Object.keys(coreCommands)) assert.ok(Object.hasOwn(sh.commands, n), `공통 명령 ${n} 상속 누락`);
  assert.ok(implemented.length >= 600, `구현 ${implemented.length}개`);
  assert.ok(catalog.length >= 600, `카탈로그 ${catalog.length}개`);
  const levels = implemented.map((n) => verifyLevels[n]);
  assert.ok(levels.every((l) => ['real', 'doc', 'guess'].includes(l)));
  const guess = levels.filter((l) => l === 'guess').length;
  console.log(`구현 ${implemented.length}개, 카탈로그 ${catalog.length}개, guess ${guess}/${implemented.length} (${Math.round((guess / implemented.length) * 100)}%)`);
});

t('카탈로그 예제가 구현 명령이면 실제로 실행된다', async () => {
  const bad = [];
  const { profile } = await S();
  for (const e of flattenCatalog(profile.catalog)) {
    const { run, sh } = await S(['y', 'y', 'y']);
    if (!Object.hasOwn(sh.commands, e.name)) continue;
    for (const [ex] of e.examples) {
      const out = await run(ex);
      if (/구현되지|command not found|지원하지 않습니다/.test(out)) bad.push(`${ex} -> ${out.slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});

t('선언형 명령은 등록된 예제만 답하고 나머지는 미지원 안내를 낸다', async () => {
  const { run } = await S();
  assert.match(await run('rsync -avz /etc /tmp'), /지원하지 않습니다/);
  assert.match(await run('rsync --help'), /사용법: rsync/);
  assert.equal(await run('nosuchcmd'), 'bash: nosuchcmd: command not found\n');
});

t('dnf install이 rpm, 파일, 서비스, 포트, 사용자, 프로세스, 메모리에 반영된다', async () => {
  const { run } = await S(['y']);
  assert.equal(await run('rpm -q httpd'), 'package httpd is not installed\n');
  const freeBefore = await run('free -m');
  const out = await run('dnf install httpd');
  assert.match(out, /Is this ok \[y\/N\]: y/);
  assert.match(out, /Installing dependencies:/);
  assert.match(out, /Complete!/);
  assert.match(await run('rpm -q httpd'), /^httpd-2\.4\.62-4\.el9\.x86_64\n$/);
  assert.match(await run('rpm -ql httpd-core'), /\/usr\/sbin\/httpd/);
  assert.match(await run('ls /etc/httpd'), /conf/);
  assert.match(await run('id apache'), /^uid=48\(apache\)/);
  assert.match(await run('systemctl is-active httpd'), /^inactive\n$/);
  assert.match(await run('systemctl is-enabled httpd'), /^disabled\n$/);
  assert.doesNotMatch(await run('ss -tln'), /:80\b/);
  await run('systemctl enable --now httpd');
  assert.equal(await run('systemctl is-active httpd'), 'active\n');
  assert.match(await run('ss -tlnp'), /:80 .*httpd/);
  assert.match(await run('ps aux'), /\/usr\/sbin\/httpd -DFOREGROUND/);
  assert.match(await run('journalctl -u httpd -n 5'), /Started The Apache HTTP Server/);
  assert.notEqual(await run('free -m'), freeBefore);
  assert.match(await run('dnf history'), /install httpd/);
  await run('systemctl stop httpd');
  assert.doesNotMatch(await run('ss -tln'), /:80\b/);
  assert.doesNotMatch(await run('ps aux'), /httpd -DFOREGROUND/);
});

t('dnf remove는 의존 패키지와 서비스를 정리하고 보호 패키지는 막는다', async () => {
  const { run } = await S(['y', 'y', 'n']);
  await run('dnf install nginx');
  await run('systemctl enable --now nginx');
  const out = await run('dnf remove nginx');
  assert.match(out, /Removing:/);
  assert.equal(await run('rpm -q nginx'), 'package nginx is not installed\n');
  assert.match(await run('systemctl is-active nginx'), /inactive|could not be found/);
  const prot = await run('dnf remove -y bash');
  assert.match(prot, /protected|Problem/i);
  assert.match(await run('rpm -q bash'), /^bash-/);
});

t('dnf 조회 명령: repolist, search, info, list, check-update', async () => {
  const { run } = await S();
  assert.match(await run('dnf repolist'), /baseos\s+Rocky Linux 9 - BaseOS/);
  assert.match(await run('dnf search nginx'), /nginx/);
  assert.match(await run('dnf info bash'), /Name\s+: bash/);
  assert.match(await run('dnf list installed'), /bash\./);
  await run('dnf check-update');
  assert.equal((await run('echo $?')).trim(), '100');
  assert.equal(await run('rpm -qa | wc -l') > '0', true);
  assert.match(await run('rpm -qf /etc/passwd'), /^setup-/);
});

t('systemctl: start/stop/restart/enable/disable, 없는 유닛, 비 root', async () => {
  const { run } = await S();
  assert.equal(await run('systemctl is-active sshd'), 'active\n');
  await run('systemctl stop chronyd');
  assert.equal(await run('systemctl is-active chronyd'), 'inactive\n');
  assert.match(await run('systemctl status chronyd'), /Active: inactive \(dead\)/);
  await run('systemctl start chronyd');
  assert.equal(await run('systemctl is-active chronyd'), 'active\n');
  assert.match(await run('systemctl disable chronyd'), /Removed/);
  assert.equal(await run('systemctl is-enabled chronyd'), 'disabled\n');
  assert.match(await run('systemctl status nosuch'), /Unit nosuch.service could not be found/);
  assert.match(await run('systemctl list-units --type=service'), /sshd\.service\s+loaded active running/);
  assert.match(await run('systemctl get-default'), /multi-user\.target/);
});

t('포트 충돌: nginx가 httpd와 같은 80번을 쓰면 시작에 실패한다', async () => {
  const { run } = await S(['y', 'y']);
  await run('dnf install httpd');
  await run('dnf install nginx');
  await run('systemctl start httpd');
  const out = await run('systemctl start nginx');
  assert.match(out, /Job for nginx\.service failed/);
  assert.equal(await run('systemctl is-active nginx'), 'failed\n');
  assert.equal(await run('systemctl is-failed nginx'), 'failed\n');
});

t('사용자: useradd, passwd, usermod, su, sudo(wheel), userdel', async () => {
  const { run, sh } = await S(['pw1234', 'pw1234', 'rocky', 'pw1234']);
  assert.equal(await run('useradd -G wheel dev1'), '');
  assert.match(await run('id dev1'), /^uid=1000\(dev1\) gid=1000\(dev1\) groups=1000\(dev1\),10\(wheel\)/);
  assert.match(await run('grep --color=never dev1 /etc/passwd'), /^dev1:x:1000:1000::\/home\/dev1:\/bin\/bash\n$/);
  assert.match(await run('grep --color=never ^dev1 /etc/shadow'), /^dev1:!!:/);
  assert.match(await run('ls -a /home/dev1'), /\.bashrc/);
  assert.match(await run('ls -l /var/spool/mail/dev1'), /dev1 mail|dev1 dev1/);
  const pw = await run('passwd dev1');
  assert.match(pw, /New password:/);
  assert.match(pw, /passwd: all authentication tokens updated successfully\./);
  assert.match(await run('passwd -S dev1'), /^dev1 PS /);
  await run('su - dev1');
  assert.equal(sh.state.user, 'dev1');
  assert.equal(sh.prompt(), '[dev1@rocky9 ~]$ ');
  assert.equal(await run('whoami'), 'dev1\n');
  assert.match(await run('useradd x1'), /Permission denied|must be root/i);
  await run('exit');
  assert.equal(sh.state.user, 'root');
  assert.match(await run('usermod -aG users dev1'), /^$/);
  assert.match(await run('groups dev1'), /dev1 : dev1 wheel users/);
  assert.equal(await run('userdel -r dev1'), '');
  assert.equal(await run('id dev1'), 'id: ‘dev1’: no such user\n');
  assert.doesNotMatch(await run('cat /etc/passwd'), /dev1/);
});

t('sudo: wheel이 아니면 거부, wheel이면 안내 문구 후 실행', async () => {
  const { run, sh } = await S(['p', 'p', 'p', 'p']);
  await run('useradd -G wheel adm1');
  await run('useradd plain1');
  await run('passwd --stdin adm1 <<< p').catch(() => null);
  await run('echo p | passwd --stdin adm1');
  await run('echo p | passwd --stdin plain1');
  await run('su - plain1');
  const denied = await run('sudo whoami');
  assert.match(denied, /plain1 is not in the sudoers file/);
  await run('exit');
  await run('su - adm1');
  const ok = await run('sudo whoami');
  assert.match(ok, /trust you have received the usual lecture/);
  assert.match(ok, /root\n$/);
  assert.equal(sh.state.user, 'adm1');
});

t('그룹: groupadd, groupmod, groupdel, gpasswd, getent', async () => {
  const { run } = await S();
  assert.equal(await run('groupadd devs'), '');
  assert.match(await run('getent group devs'), /^devs:x:1000:\n$/);
  assert.equal(await run('groupadd devs'), "groupadd: group 'devs' already exists\n");
  await run('useradd -m u9');
  await run('gpasswd -a u9 devs');
  assert.match(await run('getent group devs'), /^devs:x:1000:u9\n$/);
  await run('groupmod -n teams devs');
  assert.match(await run('getent group teams'), /teams:x:1000/);
  assert.match(await run('groupdel u9'), /cannot remove the primary group of user 'u9'/);
  assert.equal(await run('groupdel teams'), '');
});

t('SELinux: getenforce/setenforce/sestatus/boolean과 설정 파일', async () => {
  const { run } = await S();
  assert.equal(await run('getenforce'), 'Enforcing\n');
  assert.match(await run('sestatus'), /Current mode:\s+enforcing\nMode from config file:\s+enforcing/);
  await run('setenforce 0');
  assert.equal(await run('getenforce'), 'Permissive\n');
  assert.match(await run('sestatus'), /Current mode:\s+permissive/);
  assert.match(await run('journalctl -k -n 3'), /enforcing=0 old_enforcing=1/);
  await run("sed -i 's/SELINUX=enforcing/SELINUX=disabled/' /etc/selinux/config");
  assert.match(await run('sestatus'), /Mode from config file:\s+disabled/);
  assert.equal(await run('getenforce'), 'Permissive\n');
  assert.equal(await run('getsebool httpd_can_network_connect'), 'httpd_can_network_connect --> off\n');
  await run('setsebool -P httpd_can_network_connect on');
  assert.equal(await run('getsebool httpd_can_network_connect'), 'httpd_can_network_connect --> on\n');
  assert.match(await run('getsebool nosuch'), /SELinux boolean nosuch does not exist/);
  assert.match(await run('setenforce'), /usage:  setenforce/);
});

t('firewall-cmd: 런타임과 영구 설정이 분리되고 reload로 맞춰진다', async () => {
  const { run } = await S();
  assert.equal(await run('firewall-cmd --state'), 'running\n');
  assert.match(await run('firewall-cmd --list-all'), /public \(active\)[\s\S]*services: cockpit dhcpv6-client ssh/);
  assert.equal(await run('firewall-cmd --add-service=http'), 'success\n');
  assert.match(await run('firewall-cmd --list-services'), /http/);
  assert.doesNotMatch(await run('firewall-cmd --permanent --list-services'), /http/);
  await run('firewall-cmd --reload');
  assert.doesNotMatch(await run('firewall-cmd --list-services'), /http/);
  await run('firewall-cmd --permanent --add-port=8080/tcp');
  assert.doesNotMatch(await run('firewall-cmd --list-ports'), /8080/);
  await run('firewall-cmd --reload');
  assert.equal(await run('firewall-cmd --list-ports'), '8080/tcp\n');
  assert.match(await run('firewall-cmd --add-service=nosuch'), /INVALID_SERVICE/);
  await run('systemctl stop firewalld');
  assert.match(await run('firewall-cmd --state'), /not running/);
});

t('ps/top/free/uptime/df/lsblk가 서로 맞는 숫자를 보여 준다', async () => {
  const { run } = await S();
  assert.match(await run('ps -ef'), /UID\s+PID\s+PPID/);
  assert.match(await run('ps -C sshd -o pid,comm'), /sshd/);
  assert.match(await run('top -b -n 1'), /^top - 09:30:00 up 2 days,\s+4:17,\s+1 user,\s+load average:/);
  assert.match(await run('free -h'), /^\s+total\s+used\s+free\s+shared\s+buff\/cache\s+available\nMem:\s+3\.6Gi/);
  assert.match(await run('uptime'), /^ 09:30:00 up 2 days,  4:17,  1 user,  load average:/);
  assert.match(await run('uptime -p'), /^up 2 days, 4 hours, 17 minutes\n$/);
  assert.match(await run('df -hT /'), /xfs/);
  assert.match(await run('lsblk'), /rl-root/);
  assert.match(await run('du -sh /etc'), /^\S+\s+\/etc\n$/);
  assert.match(await run('lscpu'), /Architecture:\s+x86_64/);
  assert.match(await run('hostnamectl'), /Operating System: Rocky Linux 9\.9 \(Blue Onyx\)/);
  assert.match(await run('timedatectl'), /Time zone: Asia\/Seoul \(KST, \+0900\)/);
});

t('kill이 서비스 프로세스에 반영된다', async () => {
  const { run } = await S();
  const pid = (await run('pgrep crond')).trim();
  assert.match(pid, /^\d+$/);
  assert.equal(await run(`kill -9 ${pid}`), '');
  assert.doesNotMatch(await run('ps aux'), /crond -n/);
  assert.equal(await run('systemctl is-active crond'), 'failed\n');
  assert.match(await run('kill -9 99999'), /No such process/);
});

t('mount/umount: tmpfs를 붙이면 df와 mount에 보인다', async () => {
  const { run } = await S();
  await run('mount -t tmpfs -o size=64m tmpfs /mnt');
  assert.match(await run('mount'), /tmpfs on \/mnt type tmpfs/);
  assert.match(await run('df -h /mnt'), /tmpfs\s+64M/);
  await run('umount /mnt');
  assert.doesNotMatch(await run('mount'), /on \/mnt type tmpfs/);
  assert.match(await run('umount /mnt'), /not mounted/);
});

t('ip, ss, nmcli: 주소와 연결 설정 변경이 반영된다', async () => {
  const { run } = await S();
  assert.match(await run('ip -br a'), /ens192\s+UP\s+192\.168\.10\.25\/24/);
  assert.match(await run('ip r'), /default via 192\.168\.10\.1 dev ens192/);
  assert.match(await run('ss -tlnp'), /:22 .*sshd/);
  assert.match(await run('nmcli device status'), /ens192\s+ethernet\s+connected/);
  await run('nmcli connection modify ens192 ipv4.addresses 192.168.10.50/24 ipv4.method manual');
  await run('nmcli connection up ens192');
  assert.match(await run('ip -br a'), /192\.168\.10\.50\/24/);
  assert.match(await run('ping -c 2 127.0.0.1'), /2 packets transmitted, 2 received, 0% packet loss/);
});

t('텍스트 도구: sort, uniq, cut, tr, sed, awk, diff', async () => {
  const { run } = await S();
  assert.equal(await run('printf "b\\na\\nb\\n" | sort | uniq -c'), '      1 a\n      2 b\n');
  assert.equal(await run('cut -d: -f1 /etc/passwd | head -n 2'), 'root\nbin\n');
  assert.equal(await run('echo hello | tr a-z A-Z'), 'HELLO\n');
  assert.equal(await run("echo 'a b c' | awk '{print $2}'"), 'b\n');
  assert.equal(await run("awk -F: '$3==0 {print $1}' /etc/passwd"), 'root\n');
  assert.equal(await run("awk -F: '{n++} END {print n}' /etc/passwd"), '15\n');
  assert.equal(await run("echo foo | sed 's/o/0/g'"), 'f00\n');
  await run('echo one > /tmp/a; echo two > /tmp/b');
  assert.match(await run('diff /tmp/a /tmp/b'), /^1c1\n< one\n---\n> two\n$/);
  assert.match(await run('diff -u /tmp/a /tmp/b'), /^--- \/tmp\/a/);
  assert.equal(await run('seq 3 | xargs echo'), '1 2 3\n');
  assert.equal(await run('echo -n abc | md5sum'), '900150983cd24fb0d6963f7d28e17f72  -\n');
  assert.equal(await run('echo hello | base64'), 'aGVsbG8K\n');
  assert.equal(await run('echo "***" | base64 -d; echo $?'), 'base64: invalid input\n1\n');
});

t('ls -Z, ls -lZ: SELinux 컨텍스트 열', async () => {
  const { run } = await S();
  await run('mkdir -p /home/u; echo x > /home/u/f');
  assert.equal(await run('ls -Z /home/u'), 'unconfined_u:object_r:user_home_t:s0 f\n');
  assert.match(await run('ls -lZ /home/u'), /^total \d+\n-rw-r--r--\. 1 root root unconfined_u:object_r:user_home_t:s0 2 \w{3} [ \d]\d [\d: ]{5} f\n$/);
  assert.match(await run('ls -dZ /etc'), /^system_u:object_r:etc_t:s0 (\x1b\[01;34m)?\/etc(\x1b\[0m)?\n$/);
  assert.match(await run('ls -Z /nope; echo $?'), /No such file or directory\n2\n$/);
});

t('verifyLevels: uname, id, hostname은 guess', async () => {
  for (const n of ['uname', 'id', 'hostname']) assert.equal(verifyLevels[n], 'guess', n);
});

t('tar와 gzip: 묶고, 보고, 풀고, 압축한다', async () => {
  const { run } = await S();
  await run('mkdir -p /tmp/p/q; echo data > /tmp/p/q/f.txt; echo top > /tmp/p/g.txt');
  assert.equal(await run('tar -czf /tmp/p.tar.gz -C /tmp p'), '');
  assert.match(await run('file /tmp/p.tar.gz'), /gzip compressed data/);
  assert.equal(await run('tar -tzf /tmp/p.tar.gz'), 'p/\np/g.txt\np/q/\np/q/f.txt\n');
  await run('mkdir /tmp/out');
  await run('tar -xzf /tmp/p.tar.gz -C /tmp/out');
  assert.equal(await run('cat /tmp/out/p/q/f.txt'), 'data\n');
  await run('echo plain > /tmp/z.txt');
  await run('gzip /tmp/z.txt');
  assert.match(await run('ls /tmp'), /z\.txt\.gz/);
  assert.equal(await run('zcat /tmp/z.txt.gz'), 'plain\n');
  await run('gunzip /tmp/z.txt.gz');
  assert.equal(await run('cat /tmp/z.txt'), 'plain\n');
  assert.match(await run('tar -tf /tmp/none.tar'), /Cannot open: No such file or directory/);
});

t('파일 도구: ln, stat, file, rmdir, readlink, realpath, tree 게이트', async () => {
  const { run } = await S(['y']);
  await run('echo x > /tmp/f');
  await run('ln -s /tmp/f /tmp/l');
  assert.equal(await run('readlink /tmp/l'), '/tmp/f\n');
  assert.equal(await run('realpath /tmp/l'), '/tmp/f\n');
  assert.match(await run('stat /tmp/f'), /Size: 2\s+Blocks: \d+\s+IO Block: 4096\s+regular file/);
  assert.equal(await run('stat -c %a /etc/sudoers'), '440\n');
  assert.match(await run('file /etc/passwd'), /ASCII text/);
  assert.equal(await run('mkdir /tmp/d; rmdir /tmp/d'), '');
  assert.match(await run('rmdir /tmp/f'), /Not a directory/);
  assert.equal(await run('tree'), 'bash: tree: command not found\n');
  await run('dnf install tree');
  assert.match(await run('tree -L 1 /etc/ssh'), /sshd_config/);
});

t('환경: env, alias, which, type, date, umask, man, crontab', async () => {
  const { run } = await S();
  assert.match(await run('env'), /^SHELL=\/bin\/bash\n[\s\S]*HOME=\/root\n/);
  assert.equal(await run('printenv HOME'), '/root\n');
  await run('export FOO=bar');
  assert.equal(await run('printenv FOO'), 'bar\n');
  assert.match(await run('alias'), /alias ll='ls -l --color=auto'/);
  await run("alias gs='git status'");
  assert.equal(await run('alias gs'), "alias gs='git status'\n");
  await run('unalias gs');
  assert.equal(await run('alias gs'), 'bash: alias: gs: not found\n');
  assert.equal(await run('which dnf'), '/usr/bin/dnf\n');
  assert.equal(await run('which useradd'), '/usr/sbin/useradd\n');
  assert.match(await run('which nosuch'), /^\/usr\/bin\/which: no nosuch in \(/);
  assert.equal(await run('type cd'), 'cd is a shell builtin\n');
  assert.equal(await run('type dnf'), 'dnf is /usr/bin/dnf\n');
  assert.equal(await run('date +%F'), '2026-12-16\n');
  assert.equal(await run('date -d yesterday +%F'), '2026-12-15\n');
  assert.equal(await run('date'), 'Wed Dec 16 09:30:00 AM KST 2026\n');
  assert.equal(await run('umask'), '0022\n');
  assert.match(await run('man ls'), /^LS\(1\)[\s\S]*NAME\n\s+ls - /);
  assert.equal(await run('man nosuch'), 'No manual entry for nosuch\n');
  assert.equal(await run('crontab -l'), 'no crontab for root\n');
  await run("echo '*/5 * * * * /usr/bin/date' | crontab -");
  assert.equal(await run('crontab -l'), '*/5 * * * * /usr/bin/date\n');
  assert.equal(await run('cat /var/spool/cron/root'), '*/5 * * * * /usr/bin/date\n');
  assert.match(await run('grep --color=never crontab /var/log/cron'), /REPLACE \(root\)/);
  assert.match(await run("echo 'x y z' | crontab -"), /errors in crontab file/);
});

t('로그: dnf 설치와 서비스 시작이 /var/log와 journalctl에 함께 남는다', async () => {
  const { run } = await S(['y']);
  await run('dnf install tree');
  assert.match(await run('cat /var/log/dnf.rpm.log'), /SUBDEBUG Installed:|Installed:/);
  await run('systemctl restart sshd');
  assert.match(await run('journalctl -u sshd -n 3'), /Started OpenSSH server daemon/);
  assert.match(await run('grep --color=never sshd /var/log/messages'), /Started OpenSSH server daemon|Server listening/);
  assert.match(await run('journalctl --disk-usage'), /take up/);
});

t('who, w, last, lastlog', async () => {
  const { run } = await S();
  assert.match(await run('who'), /^root\s+pts\/0\s+2026-12-16 09:15 \(192\.168\.10\.5\)\n$/);
  assert.match(await run('w'), /USER\s+TTY\s+FROM/);
  assert.match(await run('last -n 3'), /root\s+pts\/0/);
  assert.match(await run('lastlog'), /Username\s+Port\s+From\s+Latest/);
});


t('확장 명령: 실제 계산(sha1sum, sha512sum, cksum, expr, factor)', async () => {
  const { run } = await S();
  assert.equal(await run('echo abc | sha1sum'), '03cfd743661f07975fa2f1220c5194cbaff48451  -\n');
  assert.match(await run('echo -n abc | sha512sum'), /^ddaf35a193617aba/);
  assert.equal(await run('echo -n abc | cksum'), '1219131554 3\n');
  assert.equal(await run('expr 3 + 4 \\* 2'), '11\n');
  assert.equal(await run('expr length hello'), '5\n');
  assert.equal(await run('factor 360'), '360: 2 2 2 3 3 5\n');
  assert.match(await run('expr 1 / 0'), /division by zero/);
});

t('확장 명령: pushd, popd, dirs가 디렉터리를 실제로 옮긴다', async () => {
  const { run } = await S();
  assert.equal(await run('pushd /tmp'), '/tmp ~\n');
  assert.equal(await run('pwd'), '/tmp\n');
  assert.equal(await run('dirs -v'), ' 0  /tmp\n 1  ~\n');
  assert.equal(await run('popd'), '~\n');
  assert.equal(await run('pwd'), '/root\n');
  assert.match(await run('popd'), /directory stack empty/);
});

t('확장 선언형 명령: --help, --version, 지원 밖 조합 안내', async () => {
  const { run } = await S();
  assert.match(await run('lslocks --help'), /^사용법: lslocks/);
  assert.equal(await run('ldd --version | head -n 1'), 'ldd (GNU libc) 2.34\n');
  assert.match(await run('lslocks -x -y'), /지원하지 않습니다/);
  assert.match(await run('mcookie --version'), /util-linux 2\.37\.4/);
  assert.match(await run('which pstree'), /\/usr\/bin\/pstree/);
  assert.match(await run('which swapon'), /\/usr\/sbin\/swapon/);
});

t('확장 카탈로그: 모든 항목에 사용법, 설명, 예제가 있다', async () => {
  const { profile } = await S();
  const bad = flattenCatalog(profile.catalog).filter((e) => !e.usage || !e.desc || !e.examples.length).map((e) => e.name);
  assert.deepEqual(bad, []);
});

t('dnf -y는 확인 질문을 출력하지 않고, --assumeno는 중단한다', async () => {
  const { run } = await S();
  const y = await run('dnf install -y tree');
  assert.doesNotMatch(y, /Is this ok/);
  assert.match(y, /Installing:[\s\S]*tree[\s\S]*Transaction Summary[\s\S]*Install  1 Package/);
  assert.match(y, /tree-[\d.]+-[\w.]+\.x86_64\.rpm/);
  assert.match(y, /Running transaction check[\s\S]*Installing\s+: tree[\s\S]*Verifying[\s\S]*Installed:[\s\S]*Complete!/);
  assert.match(await run('rpm -q tree'), /^tree-/);
  const n = await run('dnf install --assumeno bzip2');
  assert.match(n, /Operation aborted\./);
  assert.equal(await run('rpm -q bzip2'), 'package bzip2 is not installed\n');
  assert.match(await run('dnf install tree'), /is already installed\.[\s\S]*Nothing to do\.[\s\S]*Complete!/);
});

t('dnf update: 갱신 목록을 보이고 확인 후 내려받아 적용하며, 이후 rpm과 check-update에 반영된다', async () => {
  const { run } = await S(['n', 'y']);
  assert.match(await run('rpm -q openssl'), /^openssl-3\./);
  const before = await run('rpm -q curl');
  assert.match(await run('dnf check-update'), /openssl/);
  const no = await run('dnf update');
  assert.match(no, /Upgrading:[\s\S]*Upgrade  5 Packages[\s\S]*Is this ok \[y\/N\]: n\nOperation aborted\./);
  assert.equal(await run('rpm -q curl'), before);
  const out = await run('dnf update');
  assert.match(out, /Is this ok \[y\/N\]: y\nDownloading Packages:[\s\S]*Upgrading\s+: [\s\S]*Cleanup\s+: [\s\S]*Upgraded:[\s\S]*Complete!/);
  assert.notEqual(await run('rpm -q curl'), before);
  assert.match(await run('dnf update -y'), /Nothing to do\.[\s\S]*Complete!/);
  assert.doesNotMatch(await run('dnf check-update'), /openssl/);
  assert.match(await run('dnf update -y nosuchpkg'), /No match for argument: nosuchpkg/);
  assert.match(await run('dnf history'), /\bupdate\b/);
});

t('dnf downgrade와 history undo: 갱신을 되돌리고 설치를 취소한다', async () => {
  const { run } = await S();
  assert.match(await run('dnf downgrade -y curl'), /lowest version already installed/);
  const old = await run('rpm -q curl');
  await run('dnf update -y');
  const upd = await run('rpm -q curl');
  assert.notEqual(upd, old);
  const dg = await run('dnf downgrade -y curl');
  assert.match(dg, /Downgrading:[\s\S]*Downgrade  1 Package[\s\S]*Downgraded:/);
  assert.equal(await run('rpm -q curl'), old);
  assert.match(await run('dnf check-update'), /curl/);
  await run('dnf install -y tree');
  const id = (await run('dnf history')).match(/^\s*(\d+) \| install -y tree/m)[1];
  const undo = await run(`dnf history undo -y ${id}`);
  assert.match(undo, /Removing:[\s\S]*tree[\s\S]*Removed:/);
  assert.equal(await run('rpm -q tree'), 'package tree is not installed\n');
  assert.match(await run('dnf history'), new RegExp(`history undo ${id}`));
  assert.match(await run('dnf history undo -y 1'), /상세 기록이 없어/);
});

t('dnf reinstall: 지운 파일을 되살리고 서비스 상태는 유지한다', async () => {
  const { run } = await S();
  await run('dnf install -y nginx');
  await run('systemctl start nginx');
  await run('rm -f /usr/sbin/nginx');
  assert.match(await run('ls /usr/sbin/nginx'), /No such file/);
  const out = await run('dnf reinstall -y nginx');
  assert.match(out, /Reinstalling:[\s\S]*Reinstall  1 Package[\s\S]*Reinstalling\s+: nginx[\s\S]*Cleanup[\s\S]*Reinstalled:[\s\S]*Complete!/);
  assert.match(await run('ls /usr/sbin/nginx'), /\/usr\/sbin\/nginx/);
  assert.match(await run('systemctl is-active nginx'), /^active/);
  assert.match(await run('dnf reinstall -y nosuchpkg'), /No match for argument: nosuchpkg/);
});

t('dnf autoremove는 쓰지 않는 의존 패키지만 제거한다', async () => {
  const { run } = await S();
  assert.match(await run('dnf autoremove -y'), /Nothing to do\./);
  await run('dnf install -y httpd');
  assert.match(await run('dnf autoremove -y'), /Nothing to do\./);
  await run('rpm -e --nodeps httpd');
  const out = await run('dnf autoremove -y');
  assert.match(out, /Removing unused dependencies:[\s\S]*httpd-core[\s\S]*Removed:/);
  assert.equal(await run('rpm -q httpd-core'), 'package httpd-core is not installed\n');
});

t('dnf clean all 뒤에는 저장소 메타데이터를 다시 내려받고, makecache는 항상 내려받는다', async () => {
  const { run } = await S();
  assert.doesNotMatch(await run('dnf list installed bash'), /MB\/s/);
  assert.equal(await run('dnf clean all'), '27 files removed\n');
  assert.equal(await run('dnf clean all'), '0 files removed\n');
  const out = await run('dnf check-update');
  assert.match(out, /Rocky Linux 9 - BaseOS\s+[\d.]+ [MkK]B\/s \|\s+[\d.]+ [MkK]B\s+00:0\d/);
  assert.match(out, /Rocky Linux 9 - AppStream[\s\S]*Last metadata expiration check: 0:00:01 ago/);
  assert.doesNotMatch(await run('dnf check-update'), /MB\/s/);
  const mk = await run('dnf makecache');
  assert.match(mk, /BaseOS[\s\S]*Metadata cache created\./);
  assert.equal(await run('dnf clean packages'), '0 files removed\n');
  assert.match(await run('dnf clean bogus'), /지원하지 않습니다/);
});

t('EPEL: epel-release 설치 후 첫 설치에서 저장소를 내려받고 GPG 키 가져오기를 묻는다', async () => {
  const { run } = await S(['y', 'n', 'y', 'y']);
  await run('dnf install -y epel-release');
  const no = await run('dnf install htop');
  assert.match(no, /Extra Packages for Enterprise Linux 9 - x86_64\s+[\d.]+ MB\/s/);
  assert.match(no, /Importing GPG key 0x3228467C:[\s\S]*Fingerprint:[\s\S]*From\s+: \/etc\/pki\/rpm-gpg\/RPM-GPG-KEY-EPEL-9/);
  assert.match(no, /Is this ok \[y\/N\]: n\n[\s\S]*GPG check FAILED/);
  assert.equal(await run('rpm -q htop'), 'package htop is not installed\n');
  const gpg = await run('dnf install htop');
  assert.match(gpg, /Importing GPG key[\s\S]*Is this ok \[y\/N\]: y\nKey imported successfully[\s\S]*Complete!/);
  assert.match(await run('rpm -q htop'), /^htop-/);
  const again = await run('dnf install -y ncdu');
  assert.doesNotMatch(again, /Importing GPG key/);
});

t('dnf 미구현 하위 명령은 지어내지 않고 지원하지 않는다고 알린다', async () => {
  const { run } = await S();
  assert.match(await run('dnf module list'), /module 동작은 시뮬레이터가 아직 지원하지 않습니다/);
  assert.match(await run('yum groupinstall "Development Tools"'), /지원하지 않습니다/);
  assert.match(await run('dnf bogus'), /No such command: bogus/);
});

runTests(tests);
