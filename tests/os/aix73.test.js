import assert from 'node:assert/strict';
import { makeSession, runTests } from '../helpers.js';
import { flattenCatalog } from '../../src/session.js';
import { profile } from '../../src/os/aix73/index.js';
import { commands } from '../../src/os/aix73/commands.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const S = (answers) => makeSession('aix73', answers);

t('프롬프트, uname, id, notFound', async () => {
  const { run, sh } = await S();
  assert.equal(sh.prompt(), 'root@aix73:/ # ');
  await run('cd /etc');
  assert.equal(sh.prompt(), 'root@aix73:/etc # ');
  assert.match(await run('uname -a'), /^AIX aix73 3 7 00F9C4A24C00\n$/);
  assert.equal(await run('uname'), 'AIX\n');
  assert.match(await run('oslevel -s'), /^7300-02-01-2346\n$/);
  assert.match(await run('id'), /^uid=0\(root\) gid=0\(system\) groups=/);
});

t('GNU 전용 명령은 not found', async () => {
  const { run } = await S();
  for (const c of ['free', 'lsblk', 'systemctl status sshd', 'ip addr', 'ss -tln']) {
    assert.equal(await run(c), `ksh: ${c.split(' ')[0]}:  not found.\n`);
  }
});

t('GNU 옵션은 거부한다', async () => {
  const { run } = await S();
  const o = await run('grep -r root /etc');
  assert.doesNotMatch(o, /hosts:|passwd:/);
  assert.ok(o.length > 0);
});

t('ls -l 은 색이 없고 일이 0으로 채워진다', async () => {
  const { run } = await S();
  const o = await run('ls -l /etc');
  assert.doesNotMatch(o, /\u001b\[/);
  assert.match(o, /^total \d+\n/);
  assert.match(o, /-rw-r--r-- {1,2}1 root +system +\d+ [A-Z][a-z]{2} \d{2} /);
});

t('ps -ef 형식', async () => {
  const { run } = await S();
  const o = await run('ps -ef');
  assert.match(o.split('\n')[0], /^\s+UID\s+PID\s+PPID\s+C\s+STIME\s+TTY\s+TIME CMD$/);
  assert.match(o, /\/usr\/sbin\/srcmstr/);
});

t('ps aux 는 BSD형, tail -n +2, export 목록, verifyLevels', async () => {
  const { run } = await S();
  const a = await run('ps aux');
  assert.match(a.split('\n')[0], /^USER\s+PID\s+%CPU/);
  assert.match(a, /srcmstr/);
  assert.match(await run('ps -u root'), /srcmstr/);
  assert.equal(await run('tail -n +2 /etc/hosts'), (await run('tail +2 /etc/hosts')));
  assert.doesNotMatch(await run('tail -n +2 /etc/hosts'), /Cannot open/);
  assert.match(await run('tail /nofile'), /^tail: 0652-050 Cannot open \/nofile\./);
  await run('export FOO=bar');
  assert.match(await run('export'), /^export FOO=bar$/m);
  for (const n of Object.keys(commands)) assert.ok(profile.verifyLevels[n], `verifyLevels 누락: ${n}`);
  assert.ok(Object.values(profile.verifyLevels).every((v) => ['real', 'doc', 'guess'].includes(v)));
});

t('df -g, df -m', async () => {
  const { run } = await S();
  const g = await run('df -g');
  assert.match(g.split('\n')[0], /^Filesystem\s+GB blocks\s+Free %Used\s+Iused %Iused Mounted on$/);
  assert.match(g, /\/dev\/hd4 .* \/\n/);
  assert.match(await run('df -m'), /MB blocks/);
});

t('mkuser 후 lsuser, /etc/passwd 가 함께 바뀐다', async () => {
  const { run } = await S();
  assert.equal(await run('mkuser bob'), '');
  assert.match(await run('lsuser bob'), /^bob id=\d+ pgrp=staff /);
  assert.match(await run('grep bob /etc/passwd'), /^bob:!:\d+:\d+:/);
  assert.match(await run('lsuser -a id ALL'), /bob id=/);
  assert.equal(await run('rmuser bob'), '');
  assert.doesNotMatch(await run('cat /etc/passwd'), /^bob:/m);
});

t('mkgroup, chuser', async () => {
  const { run } = await S();
  await run('mkgroup dev1');
  assert.match(await run('lsgroup dev1'), /^dev1 id=\d+ /);
  assert.match(await run('grep dev1 /etc/group'), /^dev1:!:\d+:/);
  await run('chuser shell=/usr/bin/ksh93 guest');
  assert.equal(await run('lsuser -a shell guest'), 'guest shell=/usr/bin/ksh93\n');
});

t('crfs 후 lsfs, mount, df, lsvg 가 함께 바뀐다', async () => {
  const { run } = await S();
  const before = await run('lsvg datavg');
  const o = await run('crfs -v jfs2 -g datavg -m /app -a size=1G');
  assert.match(o, /created successfully/);
  assert.match(await run('lsfs'), /\/app/);
  assert.doesNotMatch(await run('df -g'), /\/app/);
  assert.notEqual(await run('lsvg datavg'), before);
  assert.equal(await run('mount /app'), '');
  assert.match(await run('df -g'), /\/app/);
  assert.match(await run('mount'), /\/app/);
  assert.equal(await run('umount /app'), '');
  assert.doesNotMatch(await run('mount'), /\/app/);
  assert.match(await run('rmfs /app'), /fslv00 is removed/);
  assert.doesNotMatch(await run('lsfs'), /\/app/);
});

t('mklv, rmlv 가 lsvg -l 에 반영된다', async () => {
  const { run } = await S();
  await run('mklv -y testlv datavg 4');
  assert.match(await run('lsvg -l datavg'), /testlv/);
  assert.match(await run('lslv testlv'), /LOGICAL VOLUME:\s+testlv/);
  await run('rmlv -f testlv');
  assert.doesNotMatch(await run('lsvg -l datavg'), /testlv/);
});

t('startsrc, stopsrc 가 ps 와 lssrc 에 반영된다', async () => {
  const { run } = await S();
  const before = await run('lssrc -s sshd');
  assert.match(before, /sshd/);
  await run('stopsrc -s sshd');
  assert.match(await run('lssrc -s sshd'), /inoperative/);
  assert.doesNotMatch(await run('ps -ef'), /sshd -D/);
  await run('startsrc -s sshd');
  assert.match(await run('lssrc -s sshd'), /active/);
  assert.match(await run('ps -ef'), /sshd -D/);
});

t('installp 후 lslpp 에 나타난다', async () => {
  const { run } = await S();
  const before = await run('lslpp -l');
  const o = await run('installp -acgXd /dev/cd0 bos.suma');
  assert.ok(o.length > 0);
  const after = await run('lslpp -l');
  assert.notEqual(after, before);
});

t('inittab 명령', async () => {
  const { run } = await S();
  await run('mkitab "test:2:once:/usr/bin/true"');
  assert.match(await run('lsitab test'), /^test:2:once:/);
  assert.match(await run('cat /etc/inittab'), /^test:2:once:/m);
  await run('rmitab test');
  assert.doesNotMatch(await run('cat /etc/inittab'), /^test:/m);
});

t('errlogger 후 errpt 에 나타난다', async () => {
  const { run } = await S();
  await run('errlogger hello');
  assert.match(await run('errpt -a'), /OPMSG/);
});

t('tar 로 묶고 풀기', async () => {
  const { run } = await S();
  await run('cd /tmp');
  await run('echo data > f1');
  await run('tar -cvf a.tar f1');
  await run('rm f1');
  await run('tar -xvf a.tar');
  assert.match(await run('cat f1'), /data/);
});

t('lsdev, lsattr, chdev', async () => {
  const { run } = await S();
  assert.match(await run('lsdev -Cc adapter'), /^ent0 +Available/m);
  assert.match(await run('lsattr -El sys0'), /maxuproc/);
});

t('ifconfig, netstat, no', async () => {
  const { run } = await S();
  assert.match(await run('ifconfig en0'), /^en0: flags=/);
  assert.match(await run('netstat -in'), /en0/);
  assert.match(await run('no -a'), /rfc1323/);
});

t('성능 명령은 AIX 형식으로 출력한다', async () => {
  const { run } = await S();
  assert.match(await run('vmstat 1 1'), /System configuration:/);
  assert.match(await run('iostat'), /tty:/);
  assert.match(await run('lparstat'), /System configuration:/);
});

t('모든 구현 명령이 카탈로그에 있고 규모를 만족한다', async () => {
  const flat = flattenCatalog(profile.catalog);
  const names = new Set(flat.map((e) => e.name));
  const impl = Object.keys(commands);
  assert.ok(impl.length >= 100, `구현 ${impl.length}`);
  assert.ok(names.size >= 700, `카탈로그 ${names.size}`);
  const missing = impl.filter((n) => !names.has(n));
  assert.deepEqual(missing, []);
});

t('보조 명령: basename, dirname, getconf, odmget, lsvgfs', async () => {
  const { run } = await S();
  assert.equal(await run('basename /tmp/a.txt .txt'), 'a\n');
  assert.equal(await run('dirname /usr/bin/ksh'), '/usr/bin\n');
  assert.equal(await run('getconf KERNEL_BITMODE'), '64\n');
  assert.match(await run('getconf NOPE'), /Invalid argument/);
  assert.match(await run('odmget -q "name=hdisk0" CuDv'), /^CuDv:\n\tname = "hdisk0"/);
  assert.match(await run('lsvgfs rootvg'), /^\/\n\/usr\n/);
  assert.equal(await run('true; echo $?'), '0\n');
});

t('안내형 명령은 사용법만 알리고 출력을 지어내지 않는다', async () => {
  const { run } = await S();
  assert.match(await run('mkwpar -?'), /^Usage: mkwpar /);
  const o = await run('lswpar');
  assert.match(o, /안내형/);
  assert.match(o, /Usage: lswpar /);
});

const SKIP = /^(vi|view|vim|top|less|more|man|smit|smitty|topas|nmon|ssh|scp|sftp|passwd|su|ftp|telnet|talk|crontab|tmux|sudo|sh|ksh|ksh93|bsh|csh|rksh|bash|python3|perl|java|ed|ex|cu|tip|rlogin|bc|dc|units|dbx|adb|kdb|diag|login|read|wait|sleep|trap|cat|sort|head|tail|wc|cut|tee|grep|find|nl|od|pr|fold|expand|unexpand|paste|join|comm|cmp|split|sum|cksum|uniq|tr|sed|awk|xargs|diff|bdiff|sdiff|diff3|strings|fgrep|egrep|dd|pax|cpio|uudecode|uuencode|csplit|compress|uncompress|zcat|pack|unpack|pcat|iconv|pg|col|colrm|ul|look|spell|more|tsort|bsh|factor|banner|cal)$/;

t('카탈로그 700개 이상, 항목마다 예제 2개 이상, 모든 명령이 -? 에 응답한다', async () => {
  const { run } = await S();
  const flat = flattenCatalog(profile.catalog);
  assert.ok(flat.length >= 700, `카탈로그 ${flat.length}`);
  assert.equal(new Set(flat.map((e) => e.name)).size, flat.length);
  for (const e of flat) {
    assert.ok(e.examples.length >= 2, `예제 부족: ${e.name}`);
    assert.ok(e.desc && e.usage, `설명 누락: ${e.name}`);
  }
  for (const e of flat) {
    if (SKIP.test(e.name)) continue;
    const o = await run(`${e.name} -? </dev/null`);
    assert.doesNotMatch(o, /not found|아직 구현되지 않은/, e.name);
  }
});

t('등록된 모든 명령에 verifyLevels 가 있다', () => {
  for (const n of [...Object.keys(commands), ...profile.specs.map((s) => s.name)]) assert.ok(profile.verifyLevels[n], `verifyLevels 누락: ${n}`);
});

t('inherit 는 all 이 아니다', () => {
  assert.notEqual(profile.inherit, 'all');
  assert.ok(Array.isArray(profile.inherit));
});

t('yum install: 의존 패키지까지 설치하고 rpm, lslpp, ls 에 반영된다', async () => {
  const { run } = await S(['y']);
  const o = await run('yum install wget');
  assert.match(o, /Dependencies resolved\./);
  assert.match(o, /Installing dependencies:\n pcre2/);
  assert.match(o, /Install {2}2 Packages/);
  assert.match(o, /Is this ok \[y\/N\]: y/);
  assert.match(o, /Installed:\n {2}wget-1\.21\.4-1\.ppc\n {2}pcre2-10\.42-1\.ppc\n\nComplete!/);
  assert.equal(await run('rpm -q wget'), 'wget-1.21.4-1\n');
  assert.match(await run('rpm -qa'), /^pcre2-10\.42-1$/m);
  assert.match(await run('lslpp -L wget'), /wget +1\.21\.4-1 +C +R /);
  assert.match(await run('ls /opt/freeware/bin'), /wget/);
  assert.match(await run('yum install wget'), /Package wget-1\.21\.4-1\.ppc is already installed\.[\s\S]*Nothing to do\./);
});

t('yum install 거절하면 상태가 바뀌지 않는다', async () => {
  const { run } = await S(['n']);
  const o = await run('yum install nano');
  assert.match(o, /Operation aborted\./);
  assert.match(await run('rpm -q nano'), /package nano is not installed/);
});

t('yum update 는 check-update 목록대로 올리고 다음 확인은 비어 있다', async () => {
  const { run } = await S(['y']);
  const c = await run('yum check-update');
  assert.match(c, /^bash\.ppc +5\.2\.32-1 +AIX_Toolbox$/m);
  const u = await run('yum update');
  assert.match(u, /Upgrading:\n bash/);
  assert.match(u, /Upgrading +: bash-5\.2\.32-1\.ppc/);
  assert.match(u, /Cleanup +: bash-5\.1\.16-1\.ppc/);
  assert.match(u, /Upgraded:\n/);
  assert.equal(await run('rpm -q bash'), 'bash-5.2.32-1\n');
  assert.equal(await run('yum check-update'), 'Last metadata expiration check: 0:12:00 ago on Wed 16 Dec 2026 09:18:00 AM KST.\n');
});

t('yum remove 는 의존하는 패키지도 지우고 보호 패키지는 거부한다', async () => {
  const { run } = await S(['y']);
  const o = await run('yum remove openssl');
  assert.match(o, /Removing dependent packages:\n[\s\S]*libcurl/);
  assert.match(o, /Erasing {10}: curl-8\.4\.0-1\.ppc/);
  assert.equal(await run('rpm -q curl'), 'package curl is not installed\n');
  assert.doesNotMatch(await run('ls /opt/freeware/bin'), /curl|openssl/);
  const p = await run('yum remove dnf');
  assert.match(p, /protected packages: dnf/);
});

t('yum clean all 뒤에는 저장소 메타데이터를 다시 받는다', async () => {
  const { run } = await S(['y']);
  await run('yum clean all');
  const o = await run('yum install nano');
  assert.match(o, /AIX 7\.3 specific repository/);
  assert.match(o, /Installing:\n nano/);
  assert.doesNotMatch(await run('yum list installed'), /^$\nAIX generic/m);
  assert.match(await run('yum list installed'), /Last metadata expiration check/);
});

t('rpm -ivh, -e 와 의존성 검사', async () => {
  const { run } = await S();
  assert.match(await run('rpm -ivh /tmp/nope-1.0-1.ppc.rpm'), /No such file or directory/);
  await run('touch /tmp/gawk-5.3.0-1.ppc.rpm');
  const o = await run('rpm -ivh /tmp/gawk-5.3.0-1.ppc.rpm');
  assert.match(o, /^Preparing\.\.\. +#+ \[100%\]\nUpdating \/ installing\.\.\.\n {3}1:gawk-5\.3\.0-1 +#+ \[100%\]\n$/);
  assert.equal(await run('rpm -q gawk'), 'gawk-5.3.0-1\n');
  assert.match(await run('rpm -qf /opt/freeware/bin/gawk'), /gawk-5\.3\.0-1/);
  assert.equal(await run('rpm -e gawk'), '');
  assert.equal(await run('rpm -q gawk'), 'package gawk is not installed\n');
  const d = await run('rpm -e zlib');
  assert.match(d, /error: Failed dependencies:\n\tzlib is needed by \(installed\) openssl-3\.0\.12-1\.ppc/);
  assert.equal(await run('rpm -q zlib'), 'zlib-1.2.13-1\n');
});

t('installp: 선행 파일셋이 없으면 FAILURES, -g 면 함께 설치', async () => {
  const { run } = await S();
  const f = await run('installp -aXYd /dev/cd0 bos.sysmgt.nim.master');
  assert.match(f, /FAILURES/);
  assert.match(f, /MISSING REQUISITES/);
  assert.match(await run('lslpp -L bos.sysmgt.nim.master'), /not installed/);
  const g = await run('installp -agXYd /dev/cd0 bos.sysmgt.nim.master');
  assert.match(g, /Requisites\n {2}----------\n {2}bos\.sysmgt\.nim\.client/);
  assert.match(g, /Total to be installed/);
  assert.match(await run('lslpp -L bos.sysmgt.nim.client'), / A +F /);
  assert.match(await run('installp -aXYd /dev/cd0 bos.sysmgt.nim.client'), /Already Installed/);
});

t('installp update_all 은 oslevel 과 instfix 를 바꾸고 -r 로 되돌린다', async () => {
  const { run } = await S();
  assert.equal(await run('oslevel -s'), '7300-02-01-2346\n');
  const o = await run('installp -agXYd /dev/cd0 update_all');
  assert.match(o, /bos\.rte\.install +7\.3\.2\.2 +USR +APPLY +SUCCESS/);
  assert.match(o, /bos\.rte\.install +7\.3\.2\.2 +ROOT +APPLY +SUCCESS/);
  assert.equal(await run('oslevel -s'), '7300-02-02-2420\n');
  assert.match(await run('instfix -i'), /7300-02-02_AIX_SP/);
  assert.match(await run('lslpp -l bos.rte.install'), /7\.3\.2\.2 +APPLIED/);
  assert.match(await run('installp -agXYd /dev/cd0 update_all'), /No software could be installed\./);
  const r = await run('installp -r bos.rte.install');
  assert.match(r, /REJECT +SUCCESS/);
  assert.equal(await run('oslevel -s'), '7300-02-01-2346\n');
  assert.match(await run('lslpp -l bos.rte.install'), /7\.3\.2\.0 +COMMITTED/);
});

t('installp -c all 로 확정하면 되돌릴 수 없다', async () => {
  const { run } = await S();
  await run('installp -agXYd /dev/cd0 update_all');
  assert.match(await run('installp -c all'), /COMMIT +SUCCESS/);
  assert.match(await run('installp -r bos.rte.install'), /COMMITTED and cannot be rejected/);
  assert.equal(await run('oslevel -s'), '7300-02-02-2420\n');
});

t('install_all_updates 와 geninstall', async () => {
  const { run } = await S();
  const o = await run('install_all_updates -d /dev/cd0 -Y');
  assert.match(o, /Initializing system parameters\./);
  assert.match(o, /Result = SUCCESS/);
  assert.equal(await run('oslevel -s'), '7300-02-02-2420\n');
  assert.match(await run('install_all_updates -d /dev/cd0 -Y'), /No updates are needed\./);
  const g = await run('geninstall -d /dev/cd0 bos.compat.cmds');
  assert.match(g, /bos\.compat\.cmds +7\.3\.0\.0 +USR +APPLY +SUCCESS/);
  assert.match(await run('lslpp -L bos.compat.cmds'), /bos\.compat\.cmds/);
  assert.match(await run('geninstall -u bos.compat.cmds'), /DEINSTALL/);
  assert.match(await run('lslpp -L bos.compat.cmds'), /not installed/);
});

t('shutdown -Fr 은 확인 뒤 부팅 직후 상태로 되돌린다', async () => {
  const { run } = await S(['y']);
  await run('stopsrc -s sshd');
  await run('startsrc -s xntpd');
  const o = await run('shutdown -Fr');
  assert.match(o, /\(y\/n\) y\n/);
  assert.match(o, /SHUTDOWN PROGRAM\nWed Dec 16 09:30:00 KST 2026/);
  assert.match(o, /Wait for 'Rebooting\.\.\.' before stopping\./);
  assert.match(await run('lssrc -s sshd'), /active/);
  assert.match(await run('lssrc -s xntpd'), /inoperative/);
  assert.match(await run('who -b'), /Dec 16 09:30/);
  assert.match(await run('uptime'), /up 0 days, {2}0:00/);
  assert.match(await run('errpt'), /SYSTEM SHUTDOWN BY USER/);
});

t('shutdown 은 거절하면 아무것도 바꾸지 않고, halt 는 지원하지 않는다', async () => {
  const { run } = await S(['n']);
  const o = await run('reboot');
  assert.match(o, /재부팅을 취소했습니다/);
  assert.match(await run('uptime'), /up 14 days/);
  assert.match(await run('shutdown'), /쓸 수 없/);
  assert.match(await run('halt'), /쓸 수 없/);
});

t('savevg 는 마운트된 VG 의 파일을 담는다', async () => {
  const { run } = await S();
  await run('echo hello > /data/note.txt');
  const o = await run('savevg -f /tmp/datavg.sv datavg');
  assert.match(o, /Creating information file \(\/tmp\/vgdata\/datavg\/datavg\.data\) for datavg\./);
  assert.match(o, /0512-038 savevg: Backup Completed Successfully\./);
  assert.match(await run('tar -tf /tmp/datavg.sv'), /\/data\/note\.txt/);
  assert.match(await run('savevg -f /tmp/x.sv nodevg'), /0516-306/);
  assert.match(await run('savevg -f /tmp/x.sv rootvg'), /mksysb/);
});

t('smitty fast path 에 update_all, commit 이 있다', async () => {
  const { run } = await S();
  assert.match(await run('smitty update_all'), /install_all_updates/);
  assert.match(await run('smitty commit'), /installp -c all/);
});

t('rmdev -dl 로 지운 디스크를 cfgmgr 이 다시 구성한다', async () => {
  const { run } = await S();
  assert.equal(await run('rmdev -dl hdisk2'), 'hdisk2 deleted\n');
  assert.doesNotMatch(await run('lsdev -Cc disk'), /hdisk2/);
  assert.equal(await run('cfgmgr'), '');
  assert.match(await run('lsdev -Cc disk'), /hdisk2 +Available/);
  assert.match(await run('lspv'), /hdisk2 +none +None/);
});

await runTests(tests);
