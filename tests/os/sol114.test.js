import assert from 'node:assert/strict';
import { makeSession, runTests } from '../helpers.js';
import { flattenCatalog } from '../../src/session.js';
import { profile } from '../../src/os/sol114/index.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const S = (answers) => makeSession('sol114', answers);

t('프롬프트, uname, /etc/release', async () => {
  const { run, sh } = await S();
  assert.equal(sh.prompt(), 'root@solaris:~# ');
  assert.match(await run('uname -a'), /^SunOS solaris 5\.11 11\.4\.[\d.]+ sun4v sparc /);
  assert.match(await run('cat /etc/release'), /Oracle Solaris 11\.4/);
  assert.match(await run('id'), /^uid=0\(root\) gid=0\(root\)/);
});

t('GNU 전용 명령은 command not found', async () => {
  const { run } = await S();
  for (const c of ['free', 'lsblk', 'systemctl status sshd', 'ip addr', 'ss -tln']) {
    assert.equal(await run(c), `bash: ${c.split(' ')[0]}: command not found\n`);
  }
});

t('GNU 옵션은 거부한다', async () => {
  const { run } = await S();
  assert.match(await run('ls --color'), /illegal option/);
  assert.match(await run('ps aux'), /./);
  assert.doesNotMatch(await run('ls -l /etc'), /\u001b\[/);
});

t('pkg install 이 파일과 서비스를 만든다', async () => {
  const { run } = await S();
  assert.match(await run('ls /etc/apache2/2.4/httpd.conf'), /No such file/);
  await run('pkg install apache-24');
  assert.doesNotMatch(await run('ls /etc/apache2/2.4/httpd.conf'), /No such file/);
  assert.match(await run('svcs -a'), /svc:\/network\/http:apache24/);
  await run('svcadm enable apache24');
  assert.match(await run('svcs apache24'), /^STATE\s+STIME\s+FMRI\nonline /);
});

t('pkg verify, fix', async () => {
  const { run } = await S();
  await run('pkg install apache-24');
  await run('rm /etc/apache2/2.4/httpd.conf');
  assert.match(await run('pkg verify apache-24'), /Missing: regular file does not exist/);
  await run('pkg fix apache-24');
  assert.doesNotMatch(await run('ls /etc/apache2/2.4/httpd.conf'), /No such file/);
});

t('SMF: ntp 는 설정 파일이 있어야 clear 된다', async () => {
  const { run } = await S();
  assert.match(await run('svcs ntp'), /maintenance/);
  await run('svcadm clear ntp');
  assert.match(await run('svcs ntp'), /maintenance/);
  await run('cp /etc/inet/ntp.client /etc/inet/ntp.conf');
  await run('svcadm clear ntp');
  assert.match(await run('svcs ntp'), /online/);
});

t('zpool, zfs 가 df, ls 와 연동된다', async () => {
  const { run } = await S();
  await run('zpool create tank mirror c1t1d0 c1t2d0');
  assert.match(await run('zpool list'), /tank\s+19\.8G/);
  await run('zfs create tank/data');
  assert.match(await run('zfs list'), /tank\/data\s.*\/tank\/data/);
  assert.match(await run('ls -ld /tank/data'), /^drwxr-xr-x/);
  assert.match(await run('df -h'), /tank\/data/);
  await run('zfs snapshot tank/data@s1');
  assert.match(await run('zfs list -t snapshot'), /tank\/data@s1/);
  assert.match(await run('zfs destroy tank/data'), /filesystem has children/);
  await run('zfs destroy -r tank/data');
  assert.doesNotMatch(await run('zfs list'), /tank\/data/);
  await run('zpool destroy tank');
  assert.doesNotMatch(await run('zpool list'), /tank/);
});

t('useradd -m 이 데이터셋과 /etc/passwd 를 만든다', async () => {
  const { run } = await S();
  await run('useradd -m bob');
  assert.match(await run('zfs list'), /rpool\/export\/home\/bob/);
  assert.match(await run('grep bob /etc/passwd'), /^bob:x:\d+:\d+::\/export\/home\/bob:/);
  assert.match(await run('ls -d /export/home/bob'), /bob/);
});

t('ls -l 의 ACL 표시', async () => {
  const { run } = await S();
  await run('chmod A+user:kim:read_data:allow /root/.profile');
  assert.match(await run('ls -l /root/.profile'), /^-rw-r--r--\+ /);
});

t('zoneadm, beadm, pkg update', async () => {
  const { run } = await S();
  assert.match(await run('zoneadm list -cv'), /zone1\s+installed/);
  await run('zoneadm -z zone1 boot');
  assert.match(await run('zoneadm list -cv'), /zone1\s+running/);
  assert.match(await run('beadm list'), /solaris\s+NR/);
  await run('pkg update');
  assert.match(await run('beadm list'), /solaris-1\s+-R/);
  await run('reboot');
  assert.match(await run('beadm list'), /solaris-1\s+NR/);
});

t('ipadm 으로 인터페이스와 주소 생성', async () => {
  const { run } = await S();
  await run('ipadm create-ip net1');
  assert.match(await run('ipadm show-if'), /net1\s+ip/);
  await run('ipadm create-addr -T static -a 10.0.0.5/24 net1/v4');
  assert.match(await run('ifconfig net1'), /inet 10\.0\.0\.5 netmask ffffff00/);
});

t('date 형식, man 헤더, bash, verifyLevels', async () => {
  const { run } = await S();
  assert.match(await run('date +%Y-%m-%d'), /^\d{4}-\d\d-\d\d\n$/);
  assert.match(await run('date +%F'), /bad conversion/);
  assert.match(await run('man ls'), /^User Commands\s+ls\(1\)\n/);
  assert.match(await run('man zfs'), /^System Administration Commands\s+zfs\(8\)\n/);
  assert.match(await run('bash --version'), /^GNU bash/);
  assert.equal(await run("bash -c 'echo hi'"), 'hi\n');
  const names = new Set([...Object.keys(profile.commands), ...profile.specs.map((s) => s.name), ...profile.inherit]);
  for (const n of names) assert.ok(profile.verifyLevels[n], `verifyLevels ${n}`);
});

t('카탈로그와 구현 수', async () => {
  const flat = flattenCatalog(profile.catalog);
  assert.ok(flat.length >= 700, `catalog ${flat.length}`);
  assert.equal(new Set(flat.map((c) => c.name)).size, flat.length, '카탈로그 이름 중복');
  const impl = new Set([...Object.keys(profile.commands), ...Object.keys(profile.specs ?? {})]);
  assert.ok(impl.size >= 700, `impl ${impl.size}`);
  const all = new Set([...Object.keys(profile.commands), ...profile.specs.map((x) => x.name), ...profile.inherit]);
  const missing = flat.filter((c) => !all.has(c.name)).map((c) => c.name);
  assert.deepEqual(missing, [], '구현 없는 카탈로그');
  assert.ok(profile.unverified);
});

t('zpool offline, online, attach, detach', async () => {
  const { run } = await S();
  await run('zpool create tank mirror c1t1d0 c1t2d0');
  await run('zpool offline tank c1t1d0');
  assert.match(await run('zpool status tank'), /state: DEGRADED[\s\S]*c1t1d0\s+OFFLINE/);
  assert.match(await run('zpool offline tank c1t2d0'), /no valid replicas/);
  await run('zpool online tank c1t1d0');
  assert.match(await run('zpool status -x'), /all pools are healthy/);
  await run('zpool attach tank c1t1d0 c1t3d0');
  assert.match(await run('zpool status tank'), /c1t3d0\s+ONLINE/);
  await run('zpool detach tank c1t3d0');
  assert.doesNotMatch(await run('zpool status tank'), /c1t3d0/);
  assert.match(await run('zpool remove tank c1t1d0'), /only inactive hot spares/);
});

t('zfs hold, send, receive, inherit', async () => {
  const { run } = await S();
  await run('zpool create tank c1t1d0');
  await run('zfs create tank/a');
  await run('zfs snapshot tank/a@s1');
  await run('zfs hold keep tank/a@s1');
  assert.match(await run('zfs holds tank/a@s1'), /tank\/a@s1\s+keep/);
  assert.match(await run('zfs destroy tank/a@s1'), /dataset is busy/);
  await run('zfs release keep tank/a@s1');
  assert.match(await run('zfs send tank/a@s1'), /^Error: Stream can not be written to a terminal|^ZFSSTREAM/);
  await run('zfs send tank/a@s1 > /tmp/s1.zfs');
  assert.match(await run('zfs receive tank/b < /tmp/s1.zfs'), /^$/);
  assert.match(await run('zfs list -t snapshot'), /tank\/b@s1/);
  assert.match(await run('zfs receive tank/b < /tmp/s1.zfs'), /destination 'tank\/b' exists/);
  await run('zfs set compression=lz4 tank/a');
  await run('zfs inherit compression tank/a');
  assert.match(await run('zfs get -H -o value compression tank/a'), /off/);
});

t('pkg variant, facet, mediator, avoid, property', async () => {
  const { run } = await S();
  assert.match(await run('pkg variant'), /variant\.arch\s+sparc/);
  await run('pkg change-facet facet.locale.ko=True');
  assert.match(await run('pkg facet'), /facet\.locale\.ko\s+True/);
  assert.match(await run('pkg mediator'), /java\s+system\s+1\.8/);
  await run('pkg set-mediator -V 11 java');
  assert.match(await run('pkg mediator'), /java\s+local\s+11/);
  await run('pkg avoid web/server/apache-24');
  assert.match(await run('pkg avoid'), /web\/server\/apache-24/);
  await run('pkg unavoid web/server/apache-24');
  assert.equal(await run('pkg avoid'), '');
  assert.match(await run('pkg property'), /flush-content-cache-on-success\s+True/);
  assert.match(await run('pkg set-property foo bar'), /no such property/);
});

t('실제 동작하는 텍스트 명령 sed, awk, expr, cal', async () => {
  const { run } = await S();
  assert.equal(await run("echo hello | sed 's/l/L/g'"), 'heLLo\n');
  assert.equal(await run("echo a b c | awk '{print $2}'"), 'b\n');
  assert.equal(await run('expr 7 / 2'), '3\n');
  assert.match(await run('cal 12 2026'), /^ {3}December 2026\n S  M Tu  W Th  F  S\n {7}1  2  3  4  5\n/);
  assert.equal(await run('echo hello | base64'), 'aGVsbG8K\n');
});

t('선언형 명령: -? 사용법, 지원하지 않는 조합 안내, 섹션 8 표시', async () => {
  const { run } = await S();
  assert.match(await run('ldm -?'), /^usage: ldm /);
  assert.match(await run('stmfadm create-lu'), /지원하지 않습니다/);
  assert.equal(await run('stmfadm list-lu'), '');
  assert.match(await run('man stmfadm'), /^System Administration Commands\s+stmfadm\(8\)\n/);
  assert.match(await run('man gzip'), /^User Commands\s+gzip\(1\)\n/);
  assert.match(await run('ls /usr/sbin/stmfadm'), /stmfadm/);
});

t('pkg update: 목록, 드라이런, BE 생성, 재부팅 뒤에야 새 버전', async () => {
  const { run, sh } = await S();
  assert.match(await run('pkg list -u'), /^NAME \(PUBLISHER\)\s+VERSION\s+IFO\n/);
  assert.match(await run('pkg update -n'), /Packages to update:\s+20\n\s+Create boot environment: Yes/);
  assert.doesNotMatch(await run('beadm list'), /solaris-1/);
  const out = await run('pkg update');
  assert.match(out, /DOWNLOAD\s+PKGS\s+FILES\s+XFER \(MB\)\s+SPEED\n/);
  assert.match(out, /PHASE\s+ITEMS\nRemoving old actions/);
  assert.match(out, /Reboot when ready to switch to this updated BE\./);
  assert.match(await run('beadm list'), /solaris\s+N-\s+\/[\s\S]*solaris-1\s+-R/);
  assert.match(await run('zfs list -r rpool/ROOT'), /rpool\/ROOT\/solaris-1/);
  assert.match(await run('pkg list entire'), /11\.4-11\.4\.42\.0\.0\.111\.0/);
  assert.match(await run('pkg history'), /update\s+pkg\s+Succeeded/);
  assert.match(await run('uname -v'), /^11\.4\.42\./);
  await run('reboot');
  assert.match(await run('pkg list entire'), /11\.4-11\.4\.43\.0\.0\.111\.0/);
  assert.match(await run('uname -v'), /^11\.4\.43\./);
  assert.match(await run('beadm list'), /solaris\s+-\s+-[\s\S]*solaris-1\s+NR\s+\//);
  assert.match(await run('pkg list -u'), /no packages have newer versions available/);
  assert.equal(sh.state.os.pkg.pending, null);
});

t('pkg update 인자, refresh', async () => {
  const { run } = await S();
  assert.match(await run('pkg update nano'), /'nano' matches no installed packages/);
  assert.match(await run('pkg update --no-be-activate'), /지원하지 않습니다/);
  await run('pkg refresh');
  assert.match(await run('pkg history'), /refresh-publishers/);
  assert.match(await run('pkg refresh nopub'), /no publishers match/);
  assert.match(await run('pkg update entire'), /A clone of solaris exists and has been updated and activated\./);
});

t('zfs destroy -n 은 지우지 않고 -v 는 대상과 회수 용량을 보인다', async () => {
  const { run } = await S();
  await run('zpool create tank c1t1d0');
  await run('zfs create tank/a');
  await run('zfs snapshot tank/a@s1');
  assert.equal(await run('zfs destroy -n tank/a@s1'), '');
  assert.match(await run('zfs list -t snapshot'), /tank\/a@s1/);
  assert.equal(await run('zfs destroy -nv tank/a@s1'), 'would destroy tank/a@s1\nwould reclaim 0\n');
  assert.match(await run('zfs destroy -nvr tank/a'), /would destroy tank\/a@s1\nwould destroy tank\/a\nwould reclaim 31K/);
  assert.match(await run('zfs list tank/a'), /tank\/a/);
  assert.equal(await run('zfs destroy -v tank/a@s1'), 'will destroy tank/a@s1\nwill reclaim 0\n');
  assert.doesNotMatch(await run('zfs list -t snapshot'), /tank\/a@s1/);
});

t('quota 는 AVAIL 과 df 에 반영된다', async () => {
  const { run } = await S();
  await run('zpool create tank c1t1d0');
  await run('zfs create tank/a');
  await run('zfs set quota=500M tank/a');
  assert.match(await run('zfs list tank/a'), /tank\/a\s+31K\s+500M\s+31K/);
  assert.match(await run('df -h /tank/a'), /tank\/a\s+500M\s+31K\s+500M/);
  await run('zfs set quota=none tank/a');
  assert.match(await run('zfs list tank/a'), /19\.\dG/);
});

t('zpool scrub: 진행 중, 중복 시작 거부, 취소, 완료', async () => {
  const { run, sh } = await S();
  assert.match(await run('zpool status rpool'), /scan: none requested/);
  await run('zpool scrub rpool');
  const st = await run('zpool status rpool');
  assert.match(st, /scan: scrub in progress since Wed Dec 16 09:30:00 2026\n    \S+ scanned out of \S+ at 125M\/s, 0h\dm to go\n    0 repaired, \d+\.\d\d% done\n/);
  assert.match(await run('zpool scrub rpool'), /currently scrubbing; use 'zpool scrub -s'/);
  await run('zpool scrub -s rpool');
  assert.match(await run('zpool status rpool'), /scan: scrub canceled on /);
  assert.match(await run('zpool scrub -s rpool'), /there is no active scrub/);
  await run('zpool scrub rpool');
  sh.state.os.pools.rpool.scrubRun.start = new Date('2026-12-16T08:00:00+09:00');
  assert.match(await run('zpool status rpool'), /scan: scrub repaired 0 in 0h1m with 0 errors on /);
  assert.equal(sh.state.os.pools.rpool.scrubRun, null);
});

t('share, unshare, showmount, zfs sharenfs 와 nfs/server 연동', async () => {
  const { run } = await S();
  assert.match(await run('svcs nfs/server'), /^STATE\s+STIME\s+FMRI\ndisabled /);
  assert.equal(await run('share'), '');
  assert.match(await run('showmount -e'), /RPC: Program not registered/);
  assert.equal(await run('share -F nfs -o ro /tmp'), '');
  assert.match(await run('svcs nfs/server'), /\nonline /);
  assert.equal(await run('share'), 'tmp\t/tmp\tnfs\tsec=sys,ro\n');
  assert.equal(await run('showmount -e'), 'export list for solaris:\n/tmp (everyone)\n');
  assert.match(await run('share /nonexistent'), /path doesn't exist/);
  assert.match(await run('share -F smb /tmp'), /지원하지 않습니다/);
  await run('zpool create tank c1t1d0');
  await run('zfs create tank/a');
  await run('zfs set sharenfs=on tank/a');
  assert.equal(await run('share'), '-@tank/a\t/tank/a\tnfs\tsec=sys,rw\ntmp\t/tmp\tnfs\tsec=sys,ro\n');
  assert.match(await run('unshare /tank/a'), /zfs set sharenfs=off tank\/a/);
  await run('unshare /tmp');
  await run('zfs set sharenfs=off tank/a');
  assert.equal(await run('share'), '');
  assert.match(await run('unshare /tmp'), /not shared/);
});

t('mount -F tmpfs 와 umount, 재부팅 시 소멸', async () => {
  const { run } = await S();
  assert.match(await run('mount -F tmpfs swap /nodir'), /No such file or directory/);
  await run('mkdir /scratch');
  await run('mount -F tmpfs -o size=64m swap /scratch');
  assert.match(await run('mount'), /\/scratch on swap read\/write/);
  assert.match(await run('df -h /scratch'), /swap\s+64M\s+0K\s+64M\s+0%\s+\/scratch/);
  assert.match(await run('mount -F tmpfs swap /scratch'), /already mounted/);
  await run('umount /scratch');
  assert.doesNotMatch(await run('mount'), /\/scratch/);
  await run('mount -F tmpfs swap /scratch');
  await run('reboot');
  assert.doesNotMatch(await run('mount'), /\/scratch/);
});

t('crontab: 표준 입력, 파일, 검증, 스풀 파일, -e 편집기', async () => {
  const { run, sh } = await S();
  assert.match(await run('ls /var/spool/cron/crontabs'), /root/);
  await run("echo '0 1 * * * /usr/bin/true' | crontab");
  assert.equal(await run('crontab -l'), '0 1 * * * /usr/bin/true\n');
  assert.equal(await run('cat /var/spool/cron/crontabs/root'), '0 1 * * * /usr/bin/true\n');
  assert.match(await run("echo '0 99 * * * x' | crontab"), /number out of bounds[\s\S]*no crontab file generated/);
  assert.match(await run("echo 'bad line' | crontab"), /unexpected character found in line[\s\S]*no crontab file generated/);
  assert.equal(await run('crontab -l'), '0 1 * * * /usr/bin/true\n');
  await run("echo '*/5 * * * 1-5 /usr/bin/date' > /tmp/ct");
  await run('crontab /tmp/ct');
  assert.equal(await run('crontab -l'), '*/5 * * * 1-5 /usr/bin/date\n');
  assert.match(await run('crontab /tmp/none'), /No such file/);
  assert.match(await run('crontab -e'), /전체 화면 편집기가 필요/);
  sh.term.runApp = async () => sh.vfs.writeFile('/var/tmp/crontab.edit', '/', '5 5 * * * /usr/bin/uptime\n');
  await run('crontab -e');
  assert.equal(await run('crontab -l'), '5 5 * * * /usr/bin/uptime\n');
  await run('crontab -r');
  assert.match(await run('crontab -l'), /can't open your crontab file/);
  assert.match(await run('ls /var/spool/cron/crontabs/root'), /No such file/);
});

t('dladm create-aggr, create-vlan, rename-link 와 show-*', async () => {
  const { run } = await S();
  assert.match(await run('dladm create-aggr -l net0 -l net1 aggr0'), /link busy/);
  await run('ipadm delete-addr net0/v4');
  await run('ipadm delete-ip net0');
  assert.equal(await run('dladm create-aggr -l net0 -l net1 aggr0'), '');
  assert.match(await run('dladm show-link'), /aggr0\s+aggr\s+1500\s+up\s+net0 net1/);
  assert.match(await run('dladm show-aggr'), /^LINK\s+MODE\s+POLICY\s+ADDRPOLICY\s+LACPACTIVITY\s+LACPTIMER\s+FLAGS\naggr0\s+trunk/);
  await run('dladm create-vlan -l aggr0 -v 100 vlan100');
  assert.match(await run('dladm show-vlan'), /^LINK\s+VID\s+OVER\s+FLAGS\nvlan100\s+100\s+aggr0/);
  assert.match(await run('dladm create-vlan -l aggr0 -v 5000 v5'), /invalid VLAN identifier/);
  assert.match(await run('dladm delete-aggr aggr0'), /link busy/);
  await run('dladm delete-vlan vlan100');
  await run('dladm delete-aggr aggr0');
  assert.doesNotMatch(await run('dladm show-link'), /aggr0/);
  await run('dladm rename-link net1 lan1');
  assert.match(await run('dladm show-link'), /lan1\s+phys/);
  assert.match(await run('dladm rename-link lan1 net0'), /object already exists/);
});

t('netadm list, enable, disable', async () => {
  const { run } = await S();
  assert.equal(await run('netadm list'), 'TYPE        PROFILE        STATE\nncp         Automatic      disabled\nncp         DefaultFixed   online\nloc         Automatic      offline\nloc         NoNet          offline\nloc         DefaultFixed   online\n');
  assert.equal(await run('netadm enable -p ncp Automatic'), "Enabling ncp 'Automatic'\n");
  assert.match(await run('netadm list -p ncp'), /Automatic\s+online\nncp\s+DefaultFixed\s+disabled/);
  assert.equal(await run('netadm disable -p ncp Automatic'), "Disabling ncp 'Automatic'\n");
  assert.match(await run('netadm enable -p ncp Nope'), /no such ncp profile/);
});

t('shutdown -i5 출력, logins -l, svcadm enable -r', async () => {
  const { run, sh } = await S();
  assert.match(await run('shutdown -y -i5 -g0'), /^Shutdown started\.    \w{3} \w{3}\s+\d+ [\d:]+ KST 2026\n\nChanging to init state 5 - please wait\n/);
  assert.match(await run('logins -l kim'), /^kim\s+1001\s+staff\s+10\s+Kim\n$/);
  assert.match(await run('logins -l nobodyx'), /was not found/);
  sh.state.os.services['svc:/network/ssh:default'].deps.push(['require_all', 'none', 'svc:/network/ftp:default']);
  await run('svcadm enable -r ssh');
  assert.match(await run('svcs ftp'), /\nonline /);
});

runTests(tests);
