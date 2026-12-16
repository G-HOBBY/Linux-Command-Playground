// 기존 카탈로그 항목에 예제를 보태는 줄. 사용법·설명 칸은 형식을 맞추려고 둔 것이라 쓰이지 않는다.
export const old = String.raw`
## 파일·디렉터리
pwd § x § x § =>x § cd /etc=>이동 ;; pwd=>현재 위치
rmdir § x § x § =>x § mkdir /tmp/d1=>디렉터리 만들기 ;; rmdir /tmp/d1=>빈 디렉터리 삭제
touch § x § x § =>x § touch /tmp/t1=>빈 파일 ;; ls -l /tmp/t1=>생성 확인
mv § x § x § =>x § touch /tmp/m1=>파일 만들기 ;; mv /tmp/m1 /tmp/m2=>이름 바꾸기
ln § x § x § =>x § ln -s /etc/hosts /tmp/h=>링크 ;; ls -l /tmp/h=>링크 확인
du § x § x § =>x § du -sk /etc=>KB 합계 ;; du -s /etc/inet=>512바이트 블록
file § x § x § =>x § file /etc/hosts=>텍스트 확인 ;; file /usr/bin/ls=>실행 파일
echo § x § x § =>x § echo hello=>출력 ;; echo "a b"=>공백 포함
more § x § x § =>x § more /etc/shells=>파일 보기 ;; more /etc/release=>버전 파일
less § x § x § =>x § less /etc/shells=>파일 보기 ;; less /etc/hosts=>hosts
head § x § x § =>x § head -n 2 /etc/shells=>앞 2줄 ;; head /etc/passwd=>기본 10줄
tail § x § x § =>x § tail -n 2 /etc/shells=>뒤 2줄 ;; tail /etc/passwd=>기본 10줄
wc § x § x § =>x § wc -l /etc/shells=>줄 수 ;; wc /etc/hosts=>줄 단어 바이트
egrep § x § x § =>x § egrep "root|daemon" /etc/passwd=>둘 중 하나 ;; egrep -c root /etc/passwd=>개수
fgrep § x § x § =>x § fgrep -n root /etc/passwd=>줄 번호 ;; fgrep -c bash /etc/shells=>개수
uniq § x § x § =>x § sort /etc/shells | uniq=>중복 제거 ;; sort /etc/shells | uniq -d=>중복 줄만
cut § x § x § =>x § cut -d: -f1,3 /etc/passwd=>이름과 UID ;; cut -c1-5 /etc/passwd=>앞 5글자
tr § x § x § =>x § echo abc | tr a-c A-C=>대문자 ;; echo a--b | tr -s -=>연속 문자 압축
tee § x § x § =>x § echo hi | tee /tmp/a.txt=>화면과 파일 ;; echo more | tee -a /tmp/a.txt=>덧붙임
basename § x § x § =>x § basename /etc/passwd=>passwd ;; basename /tmp/a.txt .txt=>접미사 제거
dirname § x § x § =>x § dirname /etc/passwd=>/etc ;; dirname /a/b/c=>/a/b
sed § x § x § =>x § echo hello | sed 's/l/L/g'=>치환 ;; sed -n 1,2p /etc/shells=>1~2줄만
awk § x § x § =>x § awk -F: '{print $1}' /etc/passwd=>첫 필드 ;; echo a b c | awk '{print $2}'=>둘째 필드
xargs § x § x § =>x § echo a b | xargs echo=>인자로 전달 ;; echo /etc/hosts | xargs ls -l=>파일 목록
## 권한·사용자·RBAC
chown § x § x § =>x § touch /tmp/o1=>파일 만들기 ;; chown kim /tmp/o1=>소유자 변경
chgrp § x § x § =>x § touch /tmp/g1=>파일 만들기 ;; chgrp staff /tmp/g1=>그룹 변경
getfacl § x § x § =>x § getfacl /etc/hosts=>ACL 보기 ;; getfacl /tmp=>디렉터리
setfacl § x § x § =>x § setfacl -m user:kim:rw- /etc/hosts=>ACL 추가 ;; getfacl /etc/hosts=>확인
whoami § x § x § =>x § whoami=>현재 사용자 ;; id=>번호 포함
groups § x § x § =>x § groups=>내 그룹 ;; groups root=>root 의 그룹
usermod § x § x § =>x § usermod -s /usr/bin/bash kim=>쉘 변경 ;; grep kim /etc/passwd=>확인
userdel § x § x § =>x § useradd -m tmpuser=>사용자 만들기 ;; userdel -r tmpuser=>홈까지 삭제
groupadd § x § x § =>x § groupadd ops=>그룹 추가 ;; grep ops /etc/group=>확인
groupdel § x § x § =>x § groupadd opsx=>그룹 추가 ;; groupdel opsx=>삭제
roleadd § x § x § =>x § roleadd -P "Network Management" netrole=>역할 추가 ;; roles=>역할 목록
roles § x § x § =>x § roles=>root 의 역할 ;; roles kim=>kim 의 역할
profiles § x § x § =>x § profiles=>root 의 프로파일 ;; profiles kim=>kim 의 프로파일
auths § x § x § =>x § auths=>root 의 권한 ;; auths kim=>kim 의 권한
logins § x § x § =>x § logins=>전체 계정 ;; logins -l root=>root 만
sudo § x § x § =>x § sudo -l=>허용된 명령 ;; sudo id=>root 로 실행
pfexec § x § x § =>x § pfexec id=>프로파일 권한으로 ;; pfexec zpool list=>풀 목록
## 프로세스·성능
pgrep § x § x § =>x § pgrep -l cron=>cron PID ;; pgrep -u root=>root 프로세스
pkill § x § x § =>x § pkill -l=>사용 안내 ;; pgrep cron=>PID 확인
kill § x § x § =>x § kill -l=>신호 목록 ;; kill -0 1=>존재 확인
ptree § x § x § =>x § ptree 1=>init 부터 ;; ptree $$=>현재 쉘
prstat § x § x § =>x § prstat -n 3 1 1=>3개만 ;; prstat -u root 1 1=>root 만
vmstat § x § x § =>x § vmstat 1 2=>2회 ;; vmstat=>한 번
iostat § x § x § =>x § iostat=>기본 ;; iostat -xn 1 1=>확장
mpstat § x § x § =>x § mpstat 1 1=>1회 ;; mpstat=>한 번
uptime § x § x § =>x § uptime=>가동 시간 ;; uptime | wc -w=>단어 수
time § x § x § =>x § time ls /etc=>시간 측정 ;; time sleep 1=>sleep 시간
## 시스템 정보·설정
hostname § x § x § =>x § hostname=>호스트 이름 ;; uname -n=>같은 값
hostid § x § x § =>x § hostid=>호스트 ID ;; hostid | wc -c=>자릿수
isalist § x § x § =>x § isalist=>목록 ;; isainfo -b=>비트 수
prtdiag § x § x § =>x § prtdiag=>요약 ;; prtdiag | head -n 5=>앞부분
showrev § x § x § =>x § showrev=>요약 ;; showrev | grep -i host=>호스트
modinfo § x § x § =>x § modinfo=>모듈 목록 ;; modinfo | head -n 5=>앞부분
dmesg § x § x § =>x § dmesg=>최근 메시지 ;; dmesg | tail -n 3=>마지막 3줄
virtinfo § x § x § =>x § virtinfo=>가상화 정보 ;; zonename=>존 이름
zonename § x § x § =>x § zonename=>global ;; zoneadm list=>실행 중 존
last § x § x § =>x § last=>기록 ;; last -n 3=>3개
env § x § x § =>x § env=>환경 변수 ;; env | grep PATH=>PATH
export § x § x § =>x § export LANG=C=>설정 ;; env | grep LANG=>확인
unset § x § x § =>x § export FOO=1=>설정 ;; unset FOO=>삭제
which § x § x § =>x § which pkg=>위치 ;; which zfs=>zfs 위치
type § x § x § =>x § type cd=>내장 ;; type pkg=>외부 명령
man § x § x § =>x § man zfs=>zfs 도움말 ;; man pkg=>pkg 도움말
tty § x § x § =>x § tty=>터미널 ;; tty | wc -c=>길이
ulimit § x § x § =>x § ulimit -n=>파일 수 ;; ulimit -a=>전체
umask § x § x § =>x § umask=>현재 값 ;; umask -S=>기호 형식
locale § x § x § =>x § locale=>설정 ;; locale | head -n 2=>앞 2줄
domainname § x § x § =>x § domainname=>도메인 ;; domainname | wc -c=>길이
eeprom § x § x § =>x § eeprom=>전체 ;; eeprom boot-device=>부팅 장치
true § x § x § =>x § true=>성공 ;; true; echo $?=>종료 코드 0
false § x § x § =>x § false=>실패 ;; false; echo $?=>종료 코드 1
clear § x § x § =>x § clear=>화면 지움 ;; clear | wc -c=>출력 확인
history § x § x § =>x § history=>기록 ;; history | tail -n 3=>마지막 3개
logger § x § x § =>x § logger -t test hello=>로그 남기기 ;; tail -n 1 /var/adm/messages=>확인
crontab § x § x § =>x § crontab -l=>작업 목록 ;; crontab -l | wc -l=>줄 수
logadm § x § x § =>x § logadm=>설정 ;; logadm | wc -l=>줄 수
coreadm § x § x § =>x § coreadm=>설정 ;; coreadm | head -n 2=>앞 2줄
dumpadm § x § x § =>x § dumpadm=>설정 ;; dumpadm | head -n 2=>앞 2줄
shutdown § x § x § =>x § shutdown -y -g0 -i6=>재부팅 ;; shutdown -y -g0 -i0=>정지
## 서비스(SMF)
inetadm § x § x § =>x § inetadm=>목록 ;; inetadm | wc -l=>줄 수
## 네트워크
traceroute § x § x § =>x § traceroute gateway=>경로 ;; traceroute 192.168.10.1=>주소로
arp § x § x § =>x § arp -a=>ARP 표 ;; arp -an=>숫자로
routeadm § x § x § =>x § routeadm=>설정 ;; routeadm | head -n 3=>앞 3줄
## 디스크·ZFS
mount § x § x § =>x § mount=>마운트 목록 ;; mount | grep zfs=>ZFS 마운트
umount § x § x § =>x § umount /export/home=>마운트 해제 ;; mount | grep export=>확인
format § x § x § =>x § format=>디스크 목록 ;; format -?=>사용법
prtvtoc § x § x § =>x § prtvtoc /dev/rdsk/c1t0d0s2=>파티션 맵 ;; prtvtoc /dev/rdsk/c1t1d0s2=>두 번째 디스크
cfgadm § x § x § =>x § cfgadm -al=>목록 ;; cfgadm=>요약
fstyp § x § x § =>x § fstyp /dev/dsk/c1t0d0s0=>zfs ;; fstyp /dev/dsk/c1t1d0s0=>알 수 없음
devfsadm § x § x § =>x § devfsadm=>출력 없이 끝남 ;; devfsadm -C=>정리
## 존(Zones)
zlogin § x § x § =>x § zlogin zone1 hostname=>존 이름 ;; zlogin zone1 uname -a=>존에서 uname
## 장애·보안
fmdump § x § x § =>x § fmdump=>진단 로그 ;; fmdump -e=>에러 로그
fmstat § x § x § =>x § fmstat=>통계 ;; fmstat | head -n 3=>앞 3줄
auditconfig § x § x § =>x § auditconfig -getpolicy=>정책 ;; auditconfig -getcond=>상태
`;
