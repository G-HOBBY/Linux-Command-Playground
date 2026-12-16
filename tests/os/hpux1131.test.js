import assert from 'node:assert/strict';
import { makeSession, runTests } from '../helpers.js';
import { flattenCatalog } from '../../src/session.js';
import { createSession } from '../../src/session.js';
import { profile as hpux } from '../../src/os/hpux1131/index.js';
import { buildCommands } from '../../src/spec.js';
import { coreCommands } from '../../src/commands/index.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);
const S = (answers) => makeSession('hpux1131', answers);

t('prompt, uname, id, hostname', async () => {
  const { run, sh } = await S();
  assert.equal(sh.prompt(), 'hpux1131:/# ');
  assert.equal(await run('uname -a'), 'HP-UX hpux1131 B.11.31 U ia64 1892635418 unlimited-user license\n');
  assert.equal(await run('uname -r'), 'B.11.31\n');
  assert.equal(await run('id'), 'uid=0(root) gid=3(sys)\n');
  assert.equal(await run('whoami'), 'sh: whoami: not found.\n');
  await run('cd /etc');
  assert.equal(sh.prompt(), 'hpux1131:/etc# ');
  await run('hostname hp02');
  assert.equal(sh.prompt(), 'hpux1131:/etc# '.replace('hpux1131', 'hp02'));
  assert.match(await run('uname -n'), /^hp02\n$/);
});

t('GNU 전용 명령은 not found', async () => {
  const { run, sh } = await S();
  for (const c of ['free', 'lsblk', 'systemctl status sshd', 'ip addr', 'ss -tln', 'dnf install x']) {
    assert.equal(await run(c), `sh: ${c.split(' ')[0]}: not found.\n`);
    assert.equal(sh.state.status, 127);
  }
});

t('GNU 옵션은 거부된다', async () => {
  const { run } = await S();
  assert.match(await run('ls --color=auto /'), /^ls: illegal option -- -\n/);
  assert.match(await run('ls -h /'), /illegal option -- h/);
  assert.match(await run('cat -n /etc/hosts'), /^cat: illegal option -- n\n/);
  assert.match(await run('grep -r root /etc'), /^grep: illegal option -- r\n/);
  assert.match(await run('find /etc -maxdepth 1'), /^find: bad option -maxdepth\n/);
  assert.match(await run('ps aux'), /^ps: aux: illegal argument\n/);
  assert.match(await run('df -h'), /^df: illegal option -- h\n/);
  assert.match(await run('uname -o'), /^uname: illegal option -- o\n/);
  assert.match(await run('ifconfig -a'), /^usage:\tifconfig interface/);
});

t('없는 파일 오류 문구', async () => {
  const { run } = await S();
  assert.equal(await run('cat /nope'), 'cat: cannot open /nope\n');
  assert.equal(await run('ls /nope'), '/nope not found\n');
  assert.equal(await run('rm /nope'), 'rm: /nope non-existent\n');
  assert.equal(await run('grep x /nope'), "grep: can't open /nope\n");
  assert.equal(await run('cd /nope'), 'sh: /nope: bad directory\n');
});

t('ls -l 형식, 색 없음, 장치 파일', async () => {
  const { run } = await S();
  const o = await run('ls -l /etc/hosts');
  assert.match(o, /^-rw-r--r--   1 root      sys\s+\d+ Nov 12 09:23 \/etc\/hosts\n$/);
  assert.doesNotMatch(await run('ls -l /'), /\x1b/);
  assert.match(await run('ls -l /dev/disk/disk1'), /^brw-r-----   1 bin       sys\s+64 0x000001 /);
  assert.equal(await run('ll /etc/hosts'), o);
});

t('bdf와 df', async () => {
  const { run } = await S();
  const o = await run('bdf');
  assert.match(o, /^Filesystem          kbytes    used   avail %used Mounted on\n\/dev\/vg00\/lvol3 /);
  assert.match(o, /\/dev\/vg00\/lvol1 +1835008 .* \/stand\n/);
  assert.match(await run('bdf /home'), /lvol4 .* \/home\n$/);
  assert.match(await run('df -k'), /^Filesystem/);
  const one = await run('df -k /home');
  assert.equal(one.trim().split('\n').length, 2);
  assert.match(one, /lvol4 .* \/home\n$/);
  const dfp = await run('df /home');
  assert.equal(dfp.trim().split('\n').length, 1);
  assert.match(dfp, /^\/home\s+\(.*lvol4.*\):\s+\d+ blocks\s+\d+ i-nodes\n$/);
  assert.match(await run('df /nonexist'), /^df: \/nonexist: No such file or directory\n/);
});

t('swinstall, swlist, swverify, swremove가 파일과 목록에 반영', async () => {
  const { run } = await S();
  assert.match(await run('swlist'), /HPUX11i-OE-Ent +B\.11\.31\.2505/);
  assert.doesNotMatch(await run('swlist -l product'), /sudo/);
  assert.equal(await run('ls /usr/local/bin/sudo'), '/usr/local/bin/sudo not found\n');
  const inst = await run('swinstall -s /var/tmp/sudo.depot sudo');
  assert.match(inst, /BEGIN swinstall SESSION/);
  assert.match(inst, /Analysis and Execution succeeded/);
  assert.match(await run('swlist -l product'), /sudo +1\.9\.5\.1/);
  assert.match(await run('ls -l /usr/local/bin/sudo'), /^-rwsr-xr-x/);
  assert.match(await run('swverify sudo'), /Verification succeeded/);
  await run('rm /usr/local/bin/sudo');
  assert.match(await run('swverify sudo'), /File "\/usr\/local\/bin\/sudo" is missing/);
  assert.match(await run('swinstall -s /var/tmp/sudo.depot sudo'), /already has the same revision/);
  await run('swremove sudo');
  assert.doesNotMatch(await run('swlist -l product'), /sudo/);
  assert.match(await run('swremove OS-Core'), /cannot be removed/);
  assert.match(await run('swinstall -s /var/tmp/nope.depot x'), /Could not contact the source/);
  assert.match(await run('swinstall sudo'), /source must be specified/);
});

t('useradd, passwd, userdel이 /etc/passwd와 id에 반영', async () => {
  const { run } = await S();
  assert.equal(await run('useradd -m -c "Test User" tester'), '');
  assert.match(await run('grep tester /etc/passwd'), /^tester:\*:103:20:Test User:\/home\/tester:\/sbin\/sh\n$/);
  assert.equal(await run('id tester'), 'uid=103(tester) gid=20(users)\n');
  assert.match(await run('ls -ld /home/tester'), /^drwxr-xr-x +\d+ tester +users /);
  assert.match(await run('useradd tester'), /already exists/);
  assert.match(await run('logins -l tester'), /^tester +103 +users +20 +Test User\n$/);
  await run('groupadd -g 300 dba');
  await run('usermod -G dba tester');
  assert.equal(await run('id -a tester'), 'uid=103(tester) gid=20(users) groups=20(users),300(dba)\n');
  assert.match(await run('grep dba /etc/group'), /^dba::300:tester\n$/);
  assert.match(await run('groupdel users'), /primary group/);
  await run('userdel -r tester');
  assert.equal(await run('grep tester /etc/passwd'), '');
  assert.equal(await run('ls /home/tester'), '/home/tester not found\n');
  assert.equal(await run('id tester'), 'id: invalid user name: "tester"\n');
});

t('passwd 질문', async () => {
  const { run } = await S(['secret1', 'secret1']);
  await run('useradd tester');
  assert.equal(await run('passwd tester'), 'Changing password for tester\nNew password: secret1\nRe-enter new password: secret1\n');
  assert.equal(await run('passwd -s tester'), 'tester    PS\n');
  await run('passwd -l tester');
  assert.equal(await run('passwd -s tester'), 'tester    LK\n');
});

t('LVM: pvcreate, vgcreate, lvcreate, newfs, mount, bdf 흐름', async () => {
  const { run } = await S(['y']);
  assert.match(await run('pvdisplay /dev/disk/disk2'), /Couldn't find the volume group/);
  assert.match(await run('vgcreate /dev/vg01 /dev/disk/disk2'), /is not an LVM physical volume/);
  assert.match(await run('pvcreate /dev/disk/disk2'), /Not a character device/);
  assert.equal(await run('pvcreate /dev/rdisk/disk2'), 'Physical volume "/dev/rdisk/disk2" has been successfully created.\n');
  const vg = await run('vgcreate /dev/vg01 /dev/disk/disk2');
  assert.match(vg, /Volume group "\/dev\/vg01" has been successfully created\./);
  assert.match(await run('ls -l /dev/vg01'), /^total 0\ncrw-r-----   1 root      sys\s+64 0x010000 .* group\n$/);
  let d = await run('vgdisplay vg01');
  assert.match(d, /PE Size \(Mbytes\)\s+4\n/);
  assert.match(d, /Total PE\s+35003\n/);
  assert.match(d, /Alloc PE\s+0\n/);
  const lc = await run('lvcreate -L 1022 -n data /dev/vg01');
  assert.match(lc, /Logical volume "\/dev\/vg01\/data" has been successfully created with\ncharacter device "\/dev\/vg01\/rdata"\./);
  d = await run('vgdisplay vg01');
  assert.match(d, /Cur LV\s+1\n/);
  assert.match(d, /Alloc PE\s+256\n/);
  assert.match(await run('lvdisplay /dev/vg01/data'), /LV Size \(Mbytes\)\s+1024\n/);
  assert.match(await run('ls -l /dev/vg01/data /dev/vg01/rdata'), /^brw.*data\ncrw.*rdata\n$/);
  assert.match(await run('mount /dev/vg01/data /data'), /No such file or directory/);
  await run('mkdir /data');
  assert.match(await run('mount /dev/vg01/data /data'), /Invalid argument/);
  const fs = await run('newfs -F vxfs /dev/vg01/rdata');
  assert.match(fs, /version 7 layout\n    2097152 sectors, 1048576 blocks of size 1024/);
  assert.equal(await run('fstyp /dev/vg01/data'), 'vxfs\n');
  assert.equal(await run('mount /dev/vg01/data /data'), '');
  assert.match(await run('bdf'), /\/dev\/vg01\/data\s+1048576\s+\d+\s+\d+\s+\d+%\s+\/data\n/);
  assert.match(await run('mount'), /^\/ on \/dev\/vg00\/lvol3 .*\n[\s\S]*\/data on \/dev\/vg01\/data /);
  assert.match(await run('mount /dev/vg01/data /data'), /already mounted/);
  assert.match(await run('lvremove /dev/vg01/data'), /Device busy/);
  assert.match(await run('lvextend -L 2048 /dev/vg01/data'), /successfully extended/);
  assert.match(await run('bdf /data'), /1048576/);
  assert.match(await run('fsadm -F vxfs -b 2048m /data'), /size will be increased/);
  assert.match(await run('bdf /data'), /\/dev\/vg01\/data\s+2097152/);
  await run('cd /data');
  assert.match(await run('umount /data'), /Device busy/);
  await run('cd /');
  assert.equal(await run('umount /data'), '');
  assert.doesNotMatch(await run('bdf'), /\/data/);
  assert.match(await run('lvremove /dev/vg01/data'), /not empty;\ndo you really want to delete the logical volume \(y\/n\) : y\nLogical volume "\/dev\/vg01\/data" has been successfully removed\./);
  assert.equal(await run('ls /dev/vg01/data'), '/dev/vg01/data not found\n');
  assert.match(await run('lvcreate -L 99999999 -n big /dev/vg01'), /Not enough free physical extents/);
  assert.match(await run('vgremove /dev/vg01'), /successfully removed/);
  assert.match(await run('vgdisplay vg01'), /Cannot display volume group/);
  assert.match(await run('vgremove /dev/vg00'), /Couldn't remove/);
});

t('lvextend 후 extendfs, vg00 보호', async () => {
  const { run } = await S();
  await run('pvcreate /dev/rdisk/disk3');
  await run('vgcreate -s 8 /dev/vg02 /dev/disk/disk3');
  await run('lvcreate -L 100 -n a /dev/vg02');
  await run('newfs -F vxfs /dev/vg02/rlvol1');
  assert.match(await run('newfs -F vxfs /dev/vg02/ra'), /version 7/);
  await run('lvextend -L 200 /dev/vg02/a');
  assert.equal(await run('extendfs -F vxfs /dev/vg02/ra'), '');
  assert.match(await run('extendfs -F vxfs /dev/vg02/ra'), /already fills/);
  assert.match(await run('lvremove /dev/vg00/lvol4'), /Device busy/);
  assert.match(await run('lvreduce -L 50 /dev/vg02/a'), /holds a file system/);
});

t('lvreduce 질문', async () => {
  const { run } = await S(['n', 'y']);
  await run('pvcreate /dev/rdisk/disk2');
  await run('vgcreate /dev/vg01 /dev/disk/disk2');
  await run('lvcreate -L 512 -n scratch /dev/vg01');
  assert.match(await run('lvreduce -L 256 /dev/vg01/scratch'), /do you really want the command to proceed \(y\/n\) : n\n.*Couldn't reduce/s);
  assert.match(await run('lvreduce -L 256 /dev/vg01/scratch'), /successfully reduced/);
  assert.match(await run('lvdisplay /dev/vg01/scratch'), /LV Size \(Mbytes\)\s+256\n/);
});

t('서비스 시작/중지가 ps와 netstat에 반영', async () => {
  const { run } = await S();
  assert.match(await run('ps -ef | grep cron'), /\/usr\/sbin\/cron/);
  assert.equal(await run('/sbin/init.d/cron stop'), 'clock daemon (cron) stopped\n');
  assert.doesNotMatch(await run('ps -ef'), /\/usr\/sbin\/cron/);
  assert.equal(await run('/sbin/init.d/cron stop'), 'clock daemon (cron) is not running\n');
  assert.equal(await run('/sbin/init.d/cron start'), 'clock daemon (cron) started\n');
  assert.match(await run('ps -ef'), /\/usr\/sbin\/cron/);
  assert.match(await run('netstat -an'), /\*\.22 /);
  await run('/sbin/init.d/secsh stop');
  assert.doesNotMatch(await run('netstat -an'), /LISTEN[\s\S]*\*\.22 |\*\.22 +\*\.\* +LISTEN/);
  assert.match(await run('/sbin/init.d/xntpd start'), /not configured to start \(XNTPD is not 1 in \/etc\/rc\.config\.d\/xntpd\)/);
  await run('echo "export XNTPD=1" > /etc/rc.config.d/xntpd');
  assert.match(await run('/sbin/init.d/xntpd start'), /started/);
  assert.match(await run('ps -ef'), /xntpd/);
  assert.match(await run('/sbin/init.d/cron reload'), /usage: \/sbin\/init.d\/cron/);
});

t('kill로 서비스 프로세스 제거', async () => {
  const { run } = await S();
  const pid = (await run('ps -ef | grep inetd')).trim().split(/\s+/)[1];
  assert.equal(await run(`kill -9 ${pid}`), '');
  assert.doesNotMatch(await run('ps -ef'), /inetd/);
  assert.match(await run('netstat -an'), /^Active Internet connections/);
  assert.equal(await run('kill 99999'), 'sh: 99999: The specified process does not exist.\n');
});

t('ifconfig, netstat, lanscan, ping', async () => {
  const { run } = await S();
  assert.equal(await run('ifconfig lan0'), 'lan0: flags=1843<UP,BROADCAST,RUNNING,MULTICAST,CKO>\n\tinet 10.1.70.26 netmask ffffff00 broadcast 10.1.70.255\n');
  assert.match(await run('netstat -in'), /^Name      Mtu  Network         Address         Ipkts Ierrs Opkts Oerrs Coll\nlan0      1500 10\.1\.70\.0 +10\.1\.70\.26 /);
  assert.match(await run('lanscan'), /0\/1\/2\/0  0x001A4B3C5D6E 0   UP    lan0 snap0/);
  assert.equal(await run('ifconfig lan1'), 'ifconfig: no such interface\n');
  await run('ifconfig lan1 plumb');
  await run('ifconfig lan1 inet 192.168.10.5 netmask 255.255.255.0 up');
  assert.match(await run('netstat -in'), /lan1 +1500 192\.168\.10\.0 +192\.168\.10\.5 /);
  assert.match(await run('ifconfig lan1'), /inet 192\.168\.10\.5 netmask ffffff00 broadcast 192\.168\.10\.255/);
  assert.match(await run('ping gateway -n 2'), /^PING gateway: 64 byte packets\n64 bytes from 10\.1\.70\.1: icmp_seq=0\..*\n.*\n\n----gateway PING Statistics----\n2 packets transmitted, 2 packets received, 0% packet loss/);
  assert.match(await run('ping nohost'), /unknown host nohost/);
  await run('ifconfig lan0 down');
  assert.match(await run('ifconfig lan0'), /flags=1842<BROADCAST,MULTICAST,CKO>/);
  assert.match(await run('ping 10.1.70.1 -n 1'), /Network is unreachable/);
  assert.doesNotMatch(await run('netstat -rn'), /default/);
});

t('ioscan, diskinfo, vgdisplay -v, lvlnboot', async () => {
  const { run } = await S();
  const o = await run('ioscan -fnC disk');
  assert.match(o, /^Class     I  H\/W Path/);
  assert.match(o, /\/dev\/dsk\/c2t0d0   \/dev\/rdsk\/c2t0d0/);
  assert.match(await run('ioscan -fnNC disk'), /\/dev\/disk\/disk1   \/dev\/rdisk\/disk1/);
  assert.match(await run('ioscan -m dsf'), /\/dev\/rdisk\/disk1 +\/dev\/rdsk\/c2t0d0/);
  assert.match(await run('diskinfo /dev/rdisk/disk1'), /size: 143374336 Kbytes/);
  assert.equal(await run('diskinfo /dev/disk/disk1'), 'diskinfo: Character device required\n');
  const v = await run('vgdisplay -v vg00');
  assert.match(v, /Cur LV\s+8\n/);
  assert.match(v, /Alloc PE\s+\d+\n/);
  assert.match(v, /\/dev\/vg00\/lvol8/);
  assert.match(await run('lvlnboot -v'), /Root: lvol3 /);
  assert.match(await run('swapinfo -tm'), /^ +Mb +Mb +Mb +PCT +START\/ +Mb\nTYPE .*\ndev +4096 /);
});

t('swapon', async () => {
  const { run } = await S();
  await run('pvcreate /dev/rdisk/disk2');
  await run('vgcreate /dev/vg01 /dev/disk/disk2');
  await run('lvcreate -L 512 -n sw /dev/vg01');
  assert.equal(await run('swapon /dev/vg01/sw'), '');
  assert.match(await run('swapinfo -tm'), /dev +512 .*\/dev\/vg01\/sw/);
  assert.match(await run('swapon /dev/vg00/lvol3'), /Device busy/);
});

t('ACL이 ls -l과 getacl에 반영', async () => {
  const { run } = await S();
  assert.match(await run('getacl /etc/hosts'), /^# file: \/etc\/hosts\n# owner: root\n# group: sys\nuser::rw-\ngroup::r--\nclass:r--\nother:r--\n$/);
  assert.equal(await run('setacl -m user:www:rw- /etc/hosts'), '');
  assert.match(await run('ls -l /etc/hosts'), /^-rw-r--r--\+ /);
  assert.match(await run('getacl /etc/hosts'), /user:www:rw-\n/);
  assert.match(await run('setacl -m user:ghost:r-- /etc/hosts'), /unknown user ghost/);
  await run('setacl -d user:www:rw- /etc/hosts');
  assert.match(await run('ls -l /etc/hosts'), /^-rw-r--r-- /);
});

t('tar 묶기, 목록, 풀기', async () => {
  const { run } = await S();
  assert.equal(await run('tar cvf /tmp/rc.tar /etc/rc.config.d/cron'), 'a /etc/rc.config.d/cron 1 blocks\n');
  assert.equal(await run('tar tf /tmp/rc.tar'), '/etc/rc.config.d/cron\n');
  await run('rm /etc/rc.config.d/cron');
  assert.match(await run('tar xvf /tmp/rc.tar'), /^x \/etc\/rc\.config\.d\/cron, 7 bytes, 1 tape blocks\n$/);
  assert.equal(await run('cat /etc/rc.config.d/cron'), 'CRON=1\n');
  assert.match(await run('tar czf /tmp/x.tar /etc'), /tar: z: unknown option/);
});

t('kctune과 getconf OPEN_MAX', async () => {
  const { run } = await S();
  assert.equal(await run('getconf OPEN_MAX'), '256\n');
  assert.match(await run('kctune maxfiles'), /^Tunable +Value +Expression +Changes\nmaxfiles +256 +Default/);
  const ch = await run('kctune maxfiles=2048');
  assert.match(ch, /requested changes have been applied/);
  assert.match(ch, /maxfiles +2048 +2048 +Immed \(was 256\)/);
  assert.equal(await run('getconf OPEN_MAX'), '2048\n');
  assert.match(await run('kctune nosuch'), /not known/);
});

t('crontab, init, who -r, date', async () => {
  const { run } = await S();
  assert.match(await run('crontab -l'), /sa1/);
  await run('echo "0 5 * * * /usr/bin/true" > /tmp/mycron');
  assert.equal(await run('crontab /tmp/mycron'), '');
  assert.equal(await run('crontab -l'), '0 5 * * * /usr/bin/true\n');
  await run('echo "bad line" > /tmp/bad');
  assert.match(await run('crontab /tmp/bad'), /errors detected/);
  assert.match(await run('who -r'), /run-level 3 /);
  await run('init 2');
  assert.match(await run('who -r'), /run-level 2 /);
  assert.match(await run('init 0'), /not supported/);
  assert.equal(await run('date'), 'Wed Dec 16 09:30:00 KST 2026\n');
  assert.equal(await run('date +%Y-%m-%d'), '2026-12-16\n');
});

t('text 명령', async () => {
  const { run } = await S();
  await run('echo "b 2\\na 1\\nb 2" > /tmp/s');
  assert.equal(await run('sort /tmp/s | uniq -c'), '   1 a 1\n   2 b 2\n');
  assert.equal(await run('cut -d: -f1 /etc/passwd | head -n 2'), 'root\ndaemon\n');
  assert.equal(await run('echo hpux | tr a-z A-Z'), 'HPUX\n');
  assert.equal(await run('wc -l /etc/passwd'), '      12 /etc/passwd\n');
  assert.equal(await run('echo "a\\tb"'), 'a\tb\n');
  assert.equal(await run('grep -c root /etc/passwd'), '1\n');
  assert.equal(await run('egrep "root|sshd" /etc/passwd | wc -l'), '       2\n');
  assert.equal(await run('basename /etc/hosts && dirname /etc/hosts'), 'hosts\n/etc\n');
});

t('mkdir, cp, mv, rm, chmod, chown, ln, du', async () => {
  const { run } = await S();
  assert.equal(await run('mkdir -p /tmp/a/b'), '');
  assert.match(await run('mkdir /tmp/a'), /^mkdir: cannot create \/tmp\/a: File exists\n$/);
  await run('touch /tmp/a/f');
  assert.equal(await run('cp /tmp/a/f /tmp/a/g'), '');
  assert.equal(await run('mv /tmp/a/g /tmp/a/h'), '');
  assert.equal(await run('ls /tmp/a | cat'), 'b\nf\nh\n');
  assert.equal(await run('rm /tmp/a/h'), '');
  assert.equal(await run('rm /tmp/a'), 'rm: /tmp/a is a directory\n');
  await run('chmod 750 /tmp/a/f');
  await run('chown bin:bin /tmp/a/f');
  assert.match(await run('ls -l /tmp/a/f'), /^-rwxr-x---   1 bin       bin\s+0 /);
  assert.match(await run('chown nobodyx /tmp/a/f'), /unknown user id nobodyx/);
  await run('ln -s /tmp/a/f /tmp/lnk');
  assert.match(await run('ls -l /tmp/lnk'), /^lrwxr-xr-x   1 root      root\s+\d+ .* \/tmp\/lnk -> \/tmp\/a\/f\n$/);
  assert.match(await run('du -sk /tmp/a'), /^\d+\t\/tmp\/a\n$/);
  assert.equal(await run('rmdir /tmp/a'), 'rmdir: /tmp/a: Directory not empty\n');
  assert.equal(await run('rm -r /tmp/a'), '');
  assert.equal(await run('rm -i /tmp/lnk'), 'rm: remove /tmp/lnk: (y/n)? n\n');
});

t('ps, top, vmstat, sar, uptime, machinfo, model', async () => {
  const { run } = await S();
  assert.match(await run('ps'), /^   PID TTY       TIME COMMAND\n.*sh\n.*ps\n$/s);
  assert.match(await run('ps -fu root'), /UID   PID  PPID/);
  assert.match(await run('top'), /^System: hpux1131/);
  assert.match(await run('vmstat'), /procs +memory +page/);
  assert.match(await run('sar -u 1 2'), /^HP-UX hpux1131 B\.11\.31 U ia64 +12\/16\/26\n\n09:30:00 +%usr .*\n09:30:01 .*\n09:30:02 .*\n\nAverage/);
  assert.match(await run('uptime'), /up 34 days, 0:07/);
  assert.match(await run('machinfo'), /^CPU info:/);
  assert.equal(await run('model'), 'ia64 hp server rx6600\n');
  assert.equal(await run('getconf PAGESIZE'), '4096\n');
});

t('프로필 규모와 카탈로그 일치', async () => {
  const cmds = buildCommands(hpux, coreCommands);
  const names = Object.keys(cmds);
  const cat = flattenCatalog(hpux.catalog);
  const catNames = new Set(cat.map((c) => c.name));
  assert.ok(names.length >= 500, `구현 ${names.length}`);
  assert.ok(cat.length >= 500, `카탈로그 ${cat.length}`);
  assert.equal(new Set(cat.map((c) => c.name)).size, cat.length, '카탈로그 이름 중복');
  const missing = names.filter((n) => !catNames.has(n));
  assert.deepEqual(missing, []);
  for (const bad of ['free', 'lsblk', 'systemctl', 'ip', 'ss', 'dnf', 'whoami', 'ifup']) assert.ok(!catNames.has(bad) && !names.includes(bad), bad);
  const lv = hpux.verifyLevels;
  const unrated = names.filter((n) => !lv[n]);
  assert.deepEqual(unrated, [], 'verify 누락');
  assert.equal(hpux.accent, '#d9a62e');
  assert.equal(hpux.shName, 'sh');
  assert.ok(!hpux.inherit || Array.isArray(hpux.inherit));
});

t('확장 명령: -? 사용법, 예제 실행, 지원하지 않는 조합 안내', async () => {
  const { run, profile } = await S();
  const cat = flattenCatalog(profile.catalog);
  assert.ok(cat.length >= 500);
  const bad = [];
  for (const c of cat) {
    if (c.examples.length < 1) bad.push(c.name + ' 예제 없음');
    for (const line of [c.name + ' -?', ...c.examples.map((e) => e[0])]) {
      const o = await run(line);
      if (/not found\.\n/.test(o)) bad.push(line + " => not found");
    }
  }
  assert.deepEqual(bad, []);
  assert.match(await run('swacl -?'), /^usage: swacl -l level/);
  assert.match(await run('cmviewcl'), /^CLUSTER +STATUS\ncluster1 +up/);
  assert.equal(await run('parstatus -w'), 'The local partition number is 0.\n');
  assert.match(await run('kcmodule'), /^Module +State +Cause +Notes/);
  assert.match(await run('vxdisk -Z'), /지원하지 않습니다\n사용법: vxdisk/);
  assert.equal(await run('sync'), '');
});

t('확장 명령은 verify 등급과 카탈로그 설명을 갖는다', async () => {
  const { profile } = await S();
  for (const c of flattenCatalog(profile.catalog)) {
    assert.ok(profile.verifyLevels[c.name], c.name);
    assert.ok(c.desc && c.usage, c.name);
    assert.ok(c.examples.length >= 1, c.name + ' 예제 없음');
  }
});

t('bdf는 없는 경로에 오류를 낸다', async () => {
  const { run } = await S();
  assert.equal(await run('bdf /nonexist'), 'bdf: /nonexist: No such file or directory\n');
  assert.match(await run('bdf /etc'), /lvol3 .* \/\n$/);
  assert.match(await run('bdf /nonexist /home'), /^bdf: \/nonexist: No such file or directory\n$/);
});

t('SD-UX: 분석 단계, 미리보기, requisite, 세션 로그', async () => {
  const { run } = await S();
  const pre = await run('swinstall -p -s /var/tmp/sudo.depot sudo');
  assert.match(pre, /Beginning Analysis and Execution/);
  assert.match(pre, /analysis phase succeeded/);
  assert.match(pre, /preview only/);
  assert.doesNotMatch(await run('swlist -l product'), /sudo/);
  assert.equal(await run('ls /usr/local/bin/sudo'), '/usr/local/bin/sudo not found\n');
  const bad = await run('swinstall -s /var/tmp/gzip-addon.depot gzip-doc');
  assert.match(bad, /requisite gzip of gzip-doc,r=1\.10 is not installed/);
  assert.match(bad, /Analysis failed/);
  assert.doesNotMatch(await run('swlist -l product'), /gzip-doc/);
  await run('swinstall -s /var/tmp/gzip.depot gzip');
  assert.match(await run('swinstall -s /var/tmp/gzip-addon.depot gzip-doc'), /Analysis and Execution succeeded/);
  assert.equal(await run('cat /usr/local/share/doc/gzip/README'), 'gzip documentation\n');
  const rm = await run('swremove gzip');
  assert.match(rm, /gzip,r=1\.10 is required by gzip-doc,r=1\.10 and cannot be removed/);
  assert.match(await run('swlist -l product'), /gzip +1\.10/);
  await run('swremove gzip-doc');
  assert.match(await run('swremove gzip'), /Analysis and Execution succeeded/);
  assert.match(await run('swinstall -s /var/tmp/sudo.depot -x nosuch=1 sudo'), /not a valid extended option/);
  assert.match(await run('swinstall -s /var/tmp/sudo.depot -x reinstall=maybe sudo'), /must be true or false/);
  const jobs = await run('swjob -a log hpux1131-0001');
  assert.match(jobs, /BEGIN swinstall SESSION[\s\S]*preview only/);
  assert.match(await run('swjob -a log nope'), /was not found/);
  assert.match(await run('swjob'), /지원하지 않습니다/);
});

t('SD-UX: swagentd 상태가 설치 가능 여부를 정한다', async () => {
  const { run } = await S();
  assert.equal(await run('swagentd -k'), '');
  assert.doesNotMatch(await run('ps -e'), /swagentd/);
  assert.match(await run('swagentd -s'), /not running/);
  assert.match(await run('swinstall -s /var/tmp/sudo.depot sudo'), /Could not connect to the swagentd/);
  assert.match(await run('swlist'), /Could not connect to the swagentd/);
  assert.equal(await run('swagentd -r'), '');
  assert.match(await run('ps -e'), /swagentd/);
  assert.match(await run('swinstall -s /var/tmp/sudo.depot sudo'), /Analysis and Execution succeeded/);
  await run('/sbin/init.d/swagentd stop');
  assert.match(await run('swremove sudo'), /Could not connect to the swagentd/);
  await run('/sbin/init.d/swagentd start');
  assert.match(await run('swremove sudo'), /Analysis and Execution succeeded/);
});

t('SD-UX: swcopy가 depot을 만들고 swlist, swinstall, swremove -d가 따라간다', async () => {
  const { run } = await S();
  assert.match(await run('swlist -l depot'), /\/var\/tmp\/sudo\.depot\n/);
  assert.doesNotMatch(await run('swlist -l depot'), /\/var\/spool\/sw/);
  const cp = await run('swcopy -s /var/tmp/sudo.depot sudo @ /var/spool/sw');
  assert.match(cp, /BEGIN swcopy SESSION/);
  assert.match(cp, /Analysis and Execution succeeded/);
  assert.match(await run('swlist -l depot'), /\/var\/spool\/sw\n/);
  assert.match(await run('swlist -s /var/spool/sw'), /sudo +1\.9\.5\.1/);
  assert.match(await run('swlist -d @ /var/spool/sw'), /sudo +1\.9\.5\.1/);
  assert.match(await run('swcopy -s /var/tmp/sudo.depot sudo @ /var/spool/sw'), /already has the same revision/);
  assert.match(await run('swinstall -s /var/spool/sw sudo'), /Analysis and Execution succeeded/);
  assert.match(await run('swlist -l product'), /sudo/);
  assert.match(await run('swremove -d sudo @ /var/spool/sw'), /Analysis and Execution succeeded/);
  assert.match(await run('swlist -s /var/spool/sw'), /Could not contact the source/);
  assert.match(await run('swcopy -s /var/tmp/nope.depot x'), /Could not contact the source/);
});

t('패치: swlist -l patch, requisite 자동 선택, 재부팅이 필요한 패치', async () => {
  const { run, sh } = await S();
  assert.match(await run('swlist -l patch'), /# Patch\(es\):\n#\n {2}PHCO_40100 +1\.0 /);
  const ins = await run('swinstall -s /var/tmp/patches.depot PHSS_42002');
  assert.match(ins, /PHCO_41001,r=1\.0 was selected automatically/);
  assert.match(ins, /Analysis and Execution succeeded/);
  const pl = await run('swlist -l patch');
  assert.match(pl, /PHCO_41001/);
  assert.match(pl, /PHSS_42002/);
  assert.match(await run('swlist -l product'), /PHSS_42002/);
  assert.match(await run('swlist PHSS_42002'), /PHSS_42002/);
  assert.match(await run('swremove PHCO_41001'), /required by PHSS_42002/);
  assert.match(await run('swverify PHSS_42002'), /Verification succeeded/);
  assert.match(await run('swremove PHCO_40100'), /cannot be removed/);
  await run('swinstall -s /var/tmp/patches.depot PHKL_43001');
  assert.equal(sh.state.os.rebootPending, true);
  assert.match(await run('swlist -l patch'), /PHKL_43001/);
});

t('swinstall -x autoreboot=true는 재부팅 후 부팅 시각과 마운트를 다시 만든다', async () => {
  const { run, sh } = await S();
  await run('pvcreate /dev/rdisk/disk2');
  await run('vgcreate /dev/vg01 /dev/disk/disk2');
  await run('lvcreate -L 512 -n data /dev/vg01');
  await run('newfs -F vxfs /dev/vg01/rdata');
  await run('mkdir /data');
  await run('mount /dev/vg01/data /data');
  assert.match(await run('bdf'), /\/data\n/);
  sh.state.os.boot = new Date('2026-11-12T09:23:00+09:00');
  assert.match(await run('uptime'), /up 34 days/);
  const o = await run('swinstall -s /var/tmp/patches.depot -x autoreboot=true PHKL_43001');
  assert.match(o, /the system will be rebooted/);
  assert.match(o, /재부팅을 마치고/);
  assert.match(await run('uptime'), /up 0 days, 0:00/);
  assert.doesNotMatch(await run('bdf'), /\/data/);
  assert.match(await run('bdf'), /\/stand\n/);
  assert.match(await run('vgdisplay vg01'), /Cur LV\s+1\n/);
  assert.equal(sh.state.os.rebootPending, false);
});

t('shutdown -r: 확인 질문, 재부팅 후 fstab 마운트와 서비스 복원', async () => {
  const { run, sh } = await S(['n', 'y']);
  assert.match(await run('shutdown'), /지원하지 않습니다/);
  assert.match(await run('shutdown -h 0'), /지원하지 않습니다/);
  assert.match(await run('shutdown -r now'), /usage: shutdown/);
  const no = await run('shutdown -r 0');
  assert.match(no, /SHUTDOWN PROGRAM/);
  assert.match(no, /Do you want to continue\? \(You must respond with 'y' or 'n'\.\): n\nShutdown aborted\./);
  await run('pvcreate /dev/rdisk/disk2');
  await run('vgcreate /dev/vg01 /dev/disk/disk2');
  await run('lvcreate -L 512 -n data /dev/vg01');
  await run('newfs -F vxfs /dev/vg01/rdata');
  await run('mkdir /data');
  await run('mount /dev/vg01/data /data');
  await run('echo "/dev/vg01/data /data vxfs delaylog 0 2" >> /etc/fstab');
  await run('/sbin/init.d/cron stop');
  assert.doesNotMatch(await run('ps -ef'), /usr\/sbin\/cron/);
  const yes = await run('shutdown -r 0');
  assert.match(yes, /SYSTEM BEING BROUGHT DOWN NOW/);
  assert.match(await run('bdf'), /\/dev\/vg01\/data .* \/data\n/);
  assert.match(await run('ps -ef'), /usr\/sbin\/cron/);
  assert.match(await run('who -b'), /system boot +Dec 16 09:30/);
  assert.equal(sh.state.os.runlevel, 3);
  assert.match(await run('reboot -h'), /지원하지 않습니다/);
  assert.match(await run('init 6'), /재부팅을 마치고/);
});

t('passwd 상태: 새 계정은 NP, 설정 후 PS, -d로 다시 NP, /etc/skel 복사', async () => {
  const { run } = await S(['secret1', 'secret1']);
  await run('useradd -m tester');
  assert.equal(await run('passwd -s tester'), 'tester    NP\n');
  assert.equal(await run('cat /home/tester/.profile'), '# default .profile for new users\nPATH=$PATH:.\nexport PATH\n');
  assert.match(await run('ls -l /home/tester/.profile'), /^-rw-r--r-- +1 tester +users /);
  await run('passwd tester');
  assert.equal(await run('passwd -s tester'), 'tester    PS\n');
  await run('passwd -d tester');
  assert.equal(await run('passwd -s tester'), 'tester    NP\n');
  await run('passwd -l tester');
  assert.equal(await run('passwd -s tester'), 'tester    LK\n');
  assert.equal(await run('passwd -s root'), 'root      PS\n');
});

t('kctune 첫 변경 때만 backup 안내, crontab 필드 범위 검사', async () => {
  const { run } = await S();
  const a = await run('kctune maxfiles=512');
  assert.match(a, /^ {7}\* The automatic 'backup' configuration has been updated\./);
  assert.match(await run('kctune maxfiles=1024'), /^ {7}\* The requested changes have been applied/);
  await run('echo "99 * * * * /usr/bin/true" > /tmp/c1');
  assert.match(await run('crontab /tmp/c1'), /errors detected/);
  await run('echo "*/5 8-18 1,15 * 1-5 /usr/bin/true" > /tmp/c2');
  assert.equal(await run('crontab /tmp/c2'), '');
  await run('echo "0 24 * * * /usr/bin/true" > /tmp/c3');
  assert.match(await run('crontab /tmp/c3'), /errors detected/);
  assert.equal(await run('crontab -l'), '*/5 8-18 1,15 * 1-5 /usr/bin/true\n');
});

t('at: 예약, 목록, 취소', async () => {
  const { run, sh } = await S();
  const id = `${Math.floor(new Date('2026-12-16T09:35:00+09:00').getTime() / 1000)}.a`;
  assert.equal(await run('echo "ls /tmp" | at now + 5 minutes'), `job ${id} at Wed Dec 16 09:35:00 2026\n`);
  assert.equal(await run('at -l'), `root.${id}\tWed Dec 16 09:35:00 2026\n`);
  assert.match(await run(`cat /var/spool/cron/atjobs/${id}`), /ls \/tmp\n$/);
  assert.equal(sh.state.os.atJobs.length, 1);
  assert.match(await run('echo "date" | at 1000'), /^job \d+\.a at Wed Dec 16 10:00:00 2026\n$/);
  assert.match(await run('echo x | at 25:00'), /bad time specification/);
  assert.match(await run('at now'), /no commands specified/);
  assert.equal(await run(`at -r ${id}`), '');
  assert.equal(await run(`at -r ${id}`), `at: ${id}: no such job\n`);
  assert.equal(sh.state.os.atJobs.length, 1);
});

t('ServiceGuard: cmviewcl이 cmrunpkg, cmhaltpkg, cmmodpkg 결과를 따라간다', async () => {
  const { run } = await S();
  const v0 = await run('cmviewcl');
  assert.match(v0, /^CLUSTER {6}STATUS\ncluster1 {5}up\n/);
  assert.match(v0, /pkg1 +up +running +enabled +hpux1131\n/);
  assert.match(v0, /UNOWNED_PACKAGES\n\n {4}PACKAGE +STATUS +STATE +AUTO_RUN +NODE\n {4}pkg2 +down +halted +disabled +unowned\n/);
  assert.equal(await run('cmrunpkg pkg2'), 'Running package pkg2 on node hpux1131\nSuccessfully started package pkg2 on node hpux1131\ncmrunpkg: All specified packages are running\n');
  assert.match(await run('cmviewcl'), /pkg2 +up +running +disabled +hpux1131\n/);
  assert.doesNotMatch(await run('cmviewcl'), /UNOWNED_PACKAGES/);
  assert.match(await run('cmrunpkg pkg2'), /already running/);
  assert.match(await run('cmhaltpkg pkg1'), /Halting package pkg1 on node hpux1131\nSuccessfully halted package pkg1\ncmhaltpkg: Completed successfully/);
  assert.match(await run('cmviewcl'), /pkg1 +down +halted +disabled +unowned\n/);
  assert.match(await run('cmhaltpkg pkg1'), /not running/);
  const en = await run('cmmodpkg -e pkg1');
  assert.match(en, /Enabling switching for package pkg1\.\ncmmodpkg: Successfully enabled package pkg1 to run on node hpux1131\./);
  assert.match(await run('cmviewcl -p pkg1'), /pkg1 +up +running +enabled +hpux1131\n/);
  await run('cmmodpkg -d pkg1');
  assert.match(await run('cmviewcl -p pkg1'), /disabled/);
  assert.match(await run('cmrunpkg -n hpux9999 pkg3'), /Unable to find package pkg3/);
  assert.match(await run('cmviewcl -v'), /지원하지 않습니다/);
  assert.match(await run('cmmodpkg -e -n hpux1132 pkg1'), /지원하지 않습니다/);
});

await runTests(tests);
