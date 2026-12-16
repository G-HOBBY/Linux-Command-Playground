// 시스템 관리, 커널, 보안, 성능, 프로세스, 사용자 도구. man(1), man(1M) 기준.
export const groups = [
  {
    name: '커널·시스템 설정',
    lines: `
kcmodule :: kcmodule [-v] [-B] [모듈[=상태]...] :: 커널 모듈의 상태(static, loaded, unused)를 조회하고 바꾼다. 11i v3 전용. :: -v => 자세히 ;; -B => 변경 후 재부팅 없이 적용하지 않음 ;; -C => 변경 사유 메모 :: kcmodule => 모듈 목록 ;; kcmodule -v fcd => fcd 모듈 상세
kconfig :: kconfig [-n 설정] [-s|-c|-d|-e|-r|-t|-i|-x|-l ...] :: 커널 설정(구성) 사본을 저장, 복사, 삭제, 내보내기, 불러오기 한다. :: -s => 현재 설정 저장 ;; -c => 설정 복사 ;; -d => 설정 삭제 ;; -e => 설정 내보내기 ;; -i => 설정 가져오기 :: kconfig => 저장된 설정 목록 ;; kconfig -s before_change => 현재 설정을 저장
kcpath :: kcpath [-b] [-c] [-d] [-g] [-k] [-l] [-m] [-n] [-o] [-t] :: 커널 설정에 쓰이는 파일과 디렉터리 경로를 보여 준다. :: -k => 현재 부팅 커널 경로 ;; -c => 현재 설정 파일 경로 ;; -n => 다음 부팅 커널 경로 :: kcpath => 경로 목록 ;; kcpath -k => 부팅 커널 경로
kclog :: kclog [-n 개수] [-v] :: kctune, kcmodule 같은 커널 설정 변경 기록을 보여 준다. :: -n => 최근 N개만 ;; -v => 자세히 :: kclog => 변경 기록 ;; kclog -n 5 => 최근 5건
kcweb :: kcweb :: 웹 브라우저로 커널 설정을 관리하는 서비스를 띄운다. ::  :: kcweb => 실행 ;; kcweb -? => 사용법 확인
kmtune :: kmtune [-l] [-q 이름] [-r] [-s 이름=값] [-u] [-S 파일] :: 구형 커널 튜너블 도구. 11i v3에서는 kctune이 대신하며 호환용으로만 남아 있다. :: -l => 전체 목록 ;; -q => 한 항목 조회 ;; -s => 값 설정 ;; -r => 기본값으로 재설정 :: kmtune -q maxuprc => maxuprc 조회 ;; kmtune -l => 전체 튜너블
mk_kernel :: mk_kernel [-o 커널] [-s 시스템파일] :: 시스템 파일로 커널을 새로 빌드한다. 11i v3에서는 kconfig, kcmodule 사용을 권한다. :: -o => 결과 커널 파일 ;; -s => 입력 시스템 파일 :: mk_kernel -s /stand/system => 현재 시스템 파일로 빌드 ;; mk_kernel -o /stand/build/vmunix_test => 출력 경로 지정
create_sysfile :: create_sysfile 파일 :: 현재 설정에서 시스템 파일을 만든다. :: ::  create_sysfile /tmp/system.new => 시스템 파일 생성 ;; create_sysfile /stand/system.bak => 백업용 생성
setuname :: setuname [-s 이름] [-n 노드이름] [-t] :: uname이 반환하는 시스템 이름과 노드 이름을 바꾼다. :: -s => 시스템 이름 ;; -n => 노드 이름 ;; -t => 임시 변경 :: setuname -n hpux01 => 노드 이름 변경 ;; setuname -s HP-UX -t => 임시 변경
set_parms :: set_parms [initial|hostname|timezone|addl_netwrk|root_passwd|ip_address] :: 호스트 이름, 시간대, IP, root 암호를 설정하는 대화형 도구. :: initial => 최초 설정 전체 ;; hostname => 호스트 이름 ;; timezone => 시간대 ;; ip_address => IP 주소 :: set_parms hostname => 호스트 이름 설정 ;; set_parms timezone => 시간대 설정
crashconf :: crashconf [-v] [-a|-d|-s 장치] [-c 클래스] [-i 설정] [-l] [-r] :: 커널 덤프 장치와 덤프할 메모리 범위를 설정하고 조회한다. :: -v => 자세히 ;; -a => 덤프 장치 추가 ;; -d => 덤프 장치 삭제 ;; -r => 덤프 설정 읽기 :: crashconf => 현재 덤프 설정 ;; crashconf -v => 클래스별 상세
savecrash :: savecrash [-r] [-v] [-p] [디렉터리] :: 부팅 후 덤프 장치의 메모리 덤프를 /var/adm/crash 로 옮겨 저장한다. :: -r => 저장 후 덤프 영역 비움 ;; -v => 자세히 ;; -p => 부분 덤프 :: savecrash -r /var/adm/crash => 덤프 저장 ;; savecrash -v => 진행 상황 표시
crashutil :: crashutil [-v] [-d 대상] [원본 [대상]] :: 크래시 덤프를 분석용 파일 형식으로 변환한다. :: -v => 자세히 :: crashutil /var/adm/crash/crash.0 => 덤프 변환 ;; crashutil -v /var/adm/crash/crash.1 => 자세히
livedump :: livedump [-d 디렉터리] [-c 클래스] [-v] :: 시스템을 멈추지 않고 메모리 덤프를 만든다. :: -d => 저장 위치 ;; -c => 덤프 클래스 ;; -v => 자세히 :: livedump => 라이브 덤프 생성 ;; livedump -d /var/adm/crash => 저장 위치 지정
dmesg :: dmesg [-] :: 커널 메시지 버퍼를 출력한다. :: -  => 마지막 호출 이후 새 메시지 :: dmesg => 커널 메시지 ;; dmesg | tail => 마지막 부분
getmemwindow :: getmemwindow :: 프로세스가 속한 메모리 윈도우를 확인한다. ::  :: getmemwindow => 실행 ;; getmemwindow -? => 사용법 확인
setmemwindow :: setmemwindow :: 지정한 메모리 윈도우에서 명령을 실행한다. ::  :: setmemwindow => 실행 ;; setmemwindow -? => 사용법 확인
coreadm :: coreadm [-e 옵션] [-d 옵션] [-g 패턴] [-i 패턴] :: 코어 파일 이름과 생성 방식을 설정한다. :: -e => 기능 켜기 ;; -d => 기능 끄기 ;; -g => 전역 코어 파일 패턴 ;; -i => 기본 프로세스 코어 패턴 :: coreadm => 현재 설정 ;; coreadm -g /var/core/core.%p -e global => 전역 패턴 사용
ioinit :: ioinit [-i] [-r] [-f 파일] :: 부팅 시 /etc/ioconfig의 장치 인스턴스를 초기화한다. :: -i => 정보 출력 ;; -r => 인스턴스 재설정 ;; -f => 설정 파일 :: ioinit -i => 현재 상태 ;; ioinit -f /etc/ioconfig => 지정 파일
io_redirect_dsf :: io_redirect_dsf -d 장치 -n 새장치 [-p|-x] :: 디스크 교체 후 이전 장치 파일이 새 디스크를 가리키게 한다. :: -d => 기존 장치 파일 ;; -n => 새 장치 파일 ;; -p => 미리보기 :: io_redirect_dsf -d /dev/disk/disk5 -n /dev/disk/disk9 => 장치 교체 ;; io_redirect_dsf -p -d /dev/disk/disk5 -n /dev/disk/disk9 => 변경 없이 점검
iofind :: iofind [-C 클래스] [-H 경로] [-I 인스턴스] :: 장치를 하드웨어 경로나 클래스로 찾는다. :: -C => 장치 클래스 ;; -H => 하드웨어 경로 ;; -I => 인스턴스 번호 :: iofind -C disk => 디스크 찾기 ;; iofind -H 0/1/1/0 => 경로로 찾기
mksf :: mksf [-d 드라이버] [-C 클래스] [-H 경로] [-I 인스턴스] [-r] [-s 섹션] [-v] 장치파일 :: 장치 파일(special file)을 하나 만든다. insf가 대량 생성이라면 mksf는 단건이다. :: -d => 드라이버 ;; -C => 클래스 ;; -H => 하드웨어 경로 ;; -I => 인스턴스 ;; -r => 문자 장치로 :: mksf -d sdisk -I 2 /dev/dsk/c0t2d0 => 장치 파일 생성 ;; mksf -v -C disk -I 3 /dev/rdsk/c0t3d0 => 자세히
rmsf :: rmsf [-a] [-d 드라이버] [-C 클래스] [-H 경로] [-I 인스턴스] [-k] [-q] [-v] [장치파일...] :: 장치 파일을 지운다. :: -a => 전체 인스턴스 ;; -k => 커널 정보도 삭제 ;; -v => 자세히 :: rmsf -a /dev/disk/disk5 => 디스크 장치 파일 삭제 ;; rmsf -k -H 0/1/1/0.1.0 => 하드웨어 경로 기준
lsdev :: lsdev [-d 드라이버] [-C 클래스] [-h] :: 커널에 포함된 드라이버와 장치의 major 번호를 보여 준다. :: -d => 드라이버 ;; -C => 클래스 ;; -h => 머리글 생략 :: lsdev => 전체 드라이버 ;; lsdev -C disk => 디스크 클래스
`,
  },
  {
    name: '프로세스·성능·계정 통계',
    lines: `
ipcs :: ipcs [-abcmopqst] [-C 코어] [-N 네임리스트] :: IPC(메시지 큐, 공유 메모리, 세마포어) 상태를 보여 준다. :: -m => 공유 메모리 ;; -q => 메시지 큐 ;; -s => 세마포어 ;; -a => 모든 항목 ;; -b => 크기 정보 :: ipcs => 기본 목록 ;; ipcs -m => 공유 메모리만
ipcrm :: ipcrm [-m ID|-q ID|-s ID|-M 키|-Q 키|-S 키] :: IPC 자원을 삭제한다. :: -m => 공유 메모리 ID ;; -q => 메시지 큐 ID ;; -s => 세마포어 ID :: ipcrm -m 1234 => 공유 메모리 삭제 ;; ipcrm -q 5 => 메시지 큐 삭제
pipcs :: pipcs [-bcmopqst] :: ipcs와 같되 프로세스 사이 공유(POSIX) IPC 항목을 보여 준다. :: -m => 공유 메모리 ;; -q => 메시지 큐 ;; -s => 세마포어 :: pipcs => 목록 ;; pipcs -m => 공유 메모리
pipcrm :: pipcrm [-m 이름|-q 이름|-s 이름] :: POSIX IPC 객체를 삭제한다. :: -m => 공유 메모리 ;; -q => 메시지 큐 ;; -s => 세마포어 :: pipcrm -m /shm1 => 공유 메모리 삭제 ;; pipcrm -q /mq1 => 큐 삭제
pgrep :: pgrep [-flnvx] [-d 구분자] [-g 그룹ID] [-P 부모PID] [-u 사용자] [-t 단말] 패턴 :: 프로세스 이름 패턴으로 PID를 찾는다. :: -f => 전체 명령줄에서 찾기 ;; -l => 이름도 출력 ;; -u => 사용자 ;; -x => 정확히 일치 ;; -n => 가장 최근 것 :: pgrep -l cron => cron 찾기 ;; pgrep -u root sshd => root의 sshd
pkill :: pkill [-신호] [-fnvx] [-g 그룹ID] [-P 부모PID] [-u 사용자] [-t 단말] 패턴 :: 프로세스 이름 패턴으로 신호를 보낸다. :: -f => 전체 명령줄 ;; -u => 사용자 ;; -x => 정확히 일치 ;; -n => 가장 최근 것 :: pkill -HUP syslogd => syslogd 재설정 ;; pkill -u tester => tester의 프로세스 종료
killall :: killall :: 시스템 종료 직전에 모든 프로세스에 신호를 보내는 용도(shutdown이 호출). 이름 지정 기능은 없으므로 일반 용도로는 pkill을 쓴다. ::  :: killall => 실행 ;; killall -? => 사용법 확인
pmap :: pmap [-a] [-l] PID... :: 프로세스의 메모리 맵을 보여 준다. :: -a => 상세 ;; -l => 긴 형식 :: pmap 1234 => 메모리 맵 ;; pmap -a 1234 => 상세 정보
pstack :: pstack PID... :: 프로세스 스레드의 스택 트레이스를 출력한다. :: ::  pstack 1234 => 스택 조회 ;; pstack 1 => init
ptree :: ptree [-a] PID... :: 프로세스의 부모, 자식 트리를 보여 준다. :: -a => 모든 프로세스 :: ptree 1234 => 트리 ;; ptree -a => 전체 트리
pldd :: pldd PID... :: 프로세스가 로드한 공유 라이브러리를 보여 준다. :: ::  pldd 1234 => 로드된 라이브러리 ;; pldd 1 => init
fuser :: fuser [-ckKu] 파일|장치... :: 파일이나 마운트 지점을 사용 중인 프로세스를 찾는다. :: -c => 마운트 지점 전체 ;; -k => 해당 프로세스에 SIGKILL ;; -u => 사용자 이름 표시 ;; -f => 파일만 :: fuser -cu /home => /home 사용 프로세스 ;; fuser -ku /dev/vg01/lvol1 => 사용 프로세스 종료
renice :: renice [-n 증감] [-g|-p|-u] ID... :: 실행 중인 프로세스의 우선순위(nice 값)를 바꾼다. :: -n => 증감값 ;; -p => PID ;; -u => 사용자 ;; -g => 프로세스 그룹 :: renice -n 5 -p 1234 => nice 값 5 증가 ;; renice -n -5 -u oracle => oracle 우선순위 상승
nohup :: nohup 명령 [인자...] :: 로그아웃해도 끊기지 않게 명령을 실행한다. 출력은 nohup.out에 저장된다. :: ::  nohup /tmp/job.sh & => 백그라운드 실행 ;; nohup make all & => 빌드 유지
time :: time 명령 :: 명령 실행에 걸린 시간(real, user, sys)을 출력한다. :: ::  time ls /etc => 걸린 시간 ;; time sleep 1 => 대기 시간
timex :: timex [-o] [-p] [-s] 명령 :: 명령의 실행 시간과 시스템 활동을 보고한다. :: -o => 읽기, 쓰기 블록 수 ;; -p => 프로세스 계정 정보 ;; -s => sar 요약 포함 :: timex ls /etc => 시간 ;; timex -s /tmp/job.sh => sar 요약 포함
psrset :: psrset [-c|-d|-a|-r|-b|-u|-i|-p|-e|-f|-n|-q ...] :: 프로세서 셋(CPU 묶음)을 만들고 프로세스를 묶는다. :: -c => 셋 생성 ;; -d => 셋 삭제 ;; -a => 프로세서 추가 ;; -b => 프로세스 바인드 ;; -p => 목록 :: psrset => 현재 셋 ;; psrset -c 2 3 => CPU 2, 3으로 셋 생성
mpsched :: mpsched [-c CPU] [-s] [-p PID] [-q] [명령] :: 프로세스를 특정 CPU에 묶어 실행하거나 현재 배치를 확인한다. :: -c => 사용할 CPU ;; -p => 실행 중인 PID ;; -s => 시스템 정보 ;; -q => 조회 :: mpsched -s => 프로세서 구성 ;; mpsched -c 1 /tmp/job.sh => CPU 1에서 실행
rtprio :: rtprio 우선순위 명령 :: 실시간 우선순위로 명령을 실행한다. :: -t => 시분할로 되돌림 ;; -p => 기존 PID에 적용 :: rtprio 100 /tmp/job.sh => 실시간 우선순위로 실행 ;; rtprio -t -p 1234 => 일반 우선순위로 되돌림
rtsched :: rtsched [-s 정책] [-p 우선순위] 명령 :: 실시간 스케줄링 정책으로 명령을 실행한다. :: -s => 정책(SCHED_FIFO 등) ;; -p => 우선순위 ;; -t => 정책 조회 :: rtsched -s SCHED_RR -p 120 /tmp/job.sh => RR 정책 ;; rtsched -t => 정책 확인
serialize :: serialize :: 시스템에서 대용량 작업끼리 동시에 돌지 않도록 차례로 실행한다. ::  :: serialize => 실행 ;; serialize -? => 사용법 확인
sa1 :: sa1 [간격 횟수] :: sar용 활동 데이터를 /var/adm/sa 에 수집한다. cron이 호출한다. :: ::  sa1 => 한 번 수집 ;; sa1 60 10 => 60초 간격 10회
acctcom :: acctcom [-abfhikmqrtv] [-C 초] [-e 시각] [-S 시각] [-u 사용자] [파일] :: 프로세스 회계 기록을 보여 준다. :: -u => 사용자 ;; -C => CPU 시간 기준 ;; -b => 역순 ;; -f => 플래그 표시 :: acctcom => 전체 ;; acctcom -u root => root의 기록
acctcms :: acctcms [-aoips] [-c 임계] 파일... :: 프로세스 회계 기록을 명령별로 요약한다. :: -a => 평균 표시 ;; -p => 그룹별 합계 ;; -s => 이미 요약된 입력 :: acctcms /var/adm/pacct => 명령별 요약 ;; acctcms -a /var/adm/pacct => 평균 포함
acctcon :: acctcon :: 로그인 기록(utmp)을 접속 시간 단위로 요약한다. ::  :: acctcon => 실행 ;; acctcon -? => 사용법 확인
acctmerg :: acctmerg :: 회계 기록을 병합한다. ::  :: acctmerg => 실행 ;; acctmerg -? => 사용법 확인
acctprc :: acctprc :: 프로세스 회계 기록을 사용자 단위로 요약한다. 1단계와 2단계로 나뉜다. ::  :: acctprc => 실행 ;; acctprc -? => 사용법 확인
runacct :: runacct [MMDD [상태]] :: 매일 cron에서 돌려 하루치 회계 보고를 만든다. :: ::  runacct => 오늘 집계 ;; runacct 1216 => 지정 날짜
fwtmp :: fwtmp [-ic] :: wtmp 이진 파일과 텍스트를 서로 변환한다. :: -ic => 텍스트에서 이진으로 :: fwtmp < /var/adm/wtmp > /tmp/wtmp.txt => 텍스트로 ;; fwtmp -ic < /tmp/wtmp.txt > /tmp/wtmp.new => 이진으로
lastcomm :: lastcomm [-f 파일] [명령] [사용자] [단말] :: 마지막으로 실행된 명령을 보여 준다. :: -f => 회계 파일 지정 :: lastcomm => 최근 명령 ;; lastcomm root => root의 명령
sadc :: sadc [간격 횟수] [파일] :: sar의 시스템 활동 수집기. 이진 파일에 기록한다. :: ::  sadc 60 5 /tmp/sa.out => 60초 5회 ;; sadc /var/adm/sa/sa16 => 일일 파일
utmpd :: utmpd :: utmp 파일을 정리하는 데몬. 죽은 프로세스의 로그인 기록을 지운다. ::  :: utmpd => 실행 ;; utmpd -? => 사용법 확인
gpm :: gpm :: GlancePlus의 X11 화면판(별도 제품). ::  :: gpm => 실행 ;; gpm -? => 사용법 확인
midaemon :: midaemon :: GlancePlus와 OpenView Performance Agent가 쓰는 계측 데몬. ::  :: midaemon => 실행 ;; midaemon -? => 사용법 확인
scopeux :: scopeux :: OpenView Performance Agent의 데이터 수집기. ::  :: scopeux => 실행 ;; scopeux -? => 사용법 확인
extract :: extract :: Performance Agent 로그에서 데이터를 뽑아 낸다. ::  :: extract => 실행 ;; extract -? => 사용법 확인
perfstat :: perfstat :: 성능 데이터 수집 구성요소의 상태를 확인한다. ::  :: perfstat => 실행 ;; perfstat -? => 사용법 확인
ttd :: ttd :: 트랜잭션 추적 데몬(Performance Agent). ::  :: ttd => 실행 ;; ttd -? => 사용법 확인
`,
  },
  {
    name: '보안·감사·권한',
    lines: `
audsys :: audsys [-n|-f] [-c 파일 -s 크기] [-x 파일 -z 크기] :: 감사(audit) 시스템을 켜고, 끄고, 로그 파일을 지정한다. :: -n => 켜기 ;; -f => 끄기 ;; -c => 현재 감사 파일 ;; -s => 파일 크기(MB) ;; -x => 보조 파일 :: audsys => 현재 상태 ;; audsys -n -c /.secure/etc/audfile1 -s 1 => 감사 시작
audevent :: audevent [-P|-F] [-p|-e 이벤트] [-s 성공실패] :: 감사할 이벤트를 설정한다. :: -P => 성공 시 감사 ;; -F => 실패 시 감사 ;; -e => 이벤트 이름 ;; -p => 시스템 호출 :: audevent => 현재 설정 ;; audevent -P -F -e login => 로그인 성공, 실패 모두
audusr :: audusr [-a|-d] [-A|-D] [-e 이벤트] 사용자... :: 사용자별 감사 여부를 설정한다. :: -a => 사용자 추가 ;; -d => 삭제 ;; -A => 전체 사용자 ;; -D => 전체 해제 :: audusr -a tester => tester 감사 ;; audusr -d tester => 감사 해제
audisp :: audisp [-u 사용자] [-s 시작] [-e 끝] [-p PID] [-x] [파일] :: 감사 로그를 읽기 쉬운 형태로 출력한다. :: -u => 사용자 ;; -s => 시작 시각 ;; -e => 끝 시각 ;; -p => PID :: audisp /.secure/etc/audfile1 => 로그 보기 ;; audisp -u tester /.secure/etc/audfile1 => 사용자 지정
audomon :: audomon [-p 퍼센트] [-t 분] [-w 퍼센트] :: 감사 파일의 크기를 감시하며 가득 차면 전환한다. :: -p => 전환 기준 퍼센트 ;; -t => 점검 주기(분) ;; -w => 경고 퍼센트 :: audomon => 기본 감시 ;; audomon -t 5 => 5분마다
getprpw :: getprpw [-m 필드] [-r] [-l] 사용자 :: 보호된 암호 데이터베이스(Trusted System)의 항목을 조회한다. :: -m => 필드 이름(예: lockout) ;; -r => 원시 값 :: getprpw root => 전체 항목 ;; getprpw -m lockout tester => 잠금 상태
modprpw :: modprpw [-k|-l|-m|-v|-x ...] 사용자 :: 보호된 암호 데이터베이스를 수정한다. :: -k => 잠금 해제 ;; -l => 계정 잠금 ;; -m => 필드 변경 ;; -v => 암호 만료 규칙 :: modprpw -k tester => 잠금 해제 ;; modprpw -m exptm=7776000 tester => 암호 만료 시간 설정
userdbget :: userdbget [-a|-r|-s] [-u|-g 이름] 필드 :: 사용자 DB(/var/adm/userdb)의 보안 속성을 조회한다. :: -u => 사용자 ;; -g => 그룹 ;; -a => 전체 :: userdbget -u tester => tester 속성 ;; userdbget -a => 전체 항목
userdbset :: userdbset -u|-g 이름 필드=값 :: 사용자 DB의 보안 속성을 설정한다. :: -u => 사용자 ;; -g => 그룹 :: userdbset -u tester max_logins=3 => 최대 동시 로그인 ;; userdbset -u tester login_attempts=5 => 로그인 시도 제한
userdbck :: userdbck :: 사용자 DB의 형식과 일관성을 점검한다. ::  :: userdbck => 실행 ;; userdbck -? => 사용법 확인
userstat :: userstat :: 사용자의 로그인 상태(잠김, 만료, 최근 시도)를 확인한다. ::  :: userstat => 실행 ;; userstat -? => 사용법 확인
pwck :: pwck [파일] :: /etc/passwd의 형식과 항목을 점검한다. :: ::  pwck => 기본 파일 점검 ;; pwck /tmp/passwd.bak => 지정 파일
grpck :: grpck [파일] :: /etc/group의 형식과 항목을 점검한다. :: ::  grpck => 기본 파일 점검 ;; grpck /tmp/group.bak => 지정 파일
pwconv :: pwconv :: /etc/passwd 에서 /etc/shadow 를 만들어 shadow 암호를 켠다. :: ::  pwconv => shadow 변환 ;; ls -l /etc/shadow => 결과 확인
pwunconv :: pwunconv :: shadow 암호를 해제하고 /etc/passwd 에 암호를 되돌린다. :: ::  pwunconv => shadow 해제 ;; grep root /etc/passwd => 결과 확인
vipw :: vipw :: /etc/passwd를 잠그고 vi로 편집한다. :: ::  vipw => 편집 시작 ;; vipw -? => 사용법
pwgrd :: pwgrd [-d] [-p 포트] :: passwd, group 조회를 캐시하는 데몬. :: -d => 디버그 :: pwgrd => 시작 ;; pwgr_stat => 캐시 통계
pwgr_stat :: pwgr_stat [-v] :: pwgrd 캐시의 적중률 같은 통계를 출력한다. :: -v => 자세히 :: pwgr_stat => 통계 ;; pwgr_stat -v => 자세히
getprivgrp :: getprivgrp [그룹...] :: 그룹에 부여한 권한(CHOWN, MPCTL 등)을 보여 준다. :: ::  getprivgrp => 전체 권한 ;; getprivgrp users => users 그룹
setprivgrp :: setprivgrp [-f 파일] [-g] 그룹 [권한...] :: 그룹에 특별 권한을 부여하거나 회수한다. :: -f => 설정 파일 ;; -g => 전체 그룹 대상 :: setprivgrp users MPCTL => MPCTL 부여 ;; setprivgrp users => 권한 모두 회수
privrun :: privrun :: 권한 있는 명령을 일반 사용자가 실행하게 한다(HP-UX 보안 확장). ::  :: privrun => 실행 ;; privrun -? => 사용법 확인
privedit :: privedit :: 권한 정의 파일(/etc/security/...)을 안전하게 편집한다. ::  :: privedit => 실행 ;; privedit -? => 사용법 확인
cmdprivadm :: cmdprivadm :: 명령 권한(command privilege) 규칙을 관리한다. ::  :: cmdprivadm => 실행 ;; cmdprivadm -? => 사용법 확인
roleadm :: roleadm [add|modify|delete|list ...] :: 역할 기반 접근 제어(RBAC)의 역할을 관리한다. :: add => 사용자에게 역할 추가 ;; delete => 역할 삭제 ;; list => 목록 :: roleadm list => 역할 목록 ;; roleadm add tester operator => 역할 부여
authadm :: authadm :: 권한(authorization)을 관리한다. ::  :: authadm => 실행 ;; authadm -? => 사용법 확인
authck :: authck :: 권한과 역할 DB의 일관성을 점검한다. ::  :: authck => 실행 ;; authck -? => 사용법 확인
getrules :: getrules :: 시스템 구획 보안 규칙(Compartment 규칙)을 조회한다. ::  :: getrules => 실행 ;; getrules -? => 사용법 확인
setrules :: setrules :: 구획 보안 규칙을 적용한다. ::  :: setrules => 실행 ;; setrules -? => 사용법 확인
getfilexsec :: getfilexsec :: 파일의 확장 보안 속성(secure level)을 확인한다. ::  :: getfilexsec => 실행 ;; getfilexsec -? => 사용법 확인
setfilexsec :: setfilexsec :: 파일의 확장 보안 속성을 지정한다. ::  :: setfilexsec => 실행 ;; setfilexsec -? => 사용법 확인
getprocxsec :: getprocxsec :: 프로세스의 확장 보안 속성을 확인한다. ::  :: getprocxsec => 실행 ;; getprocxsec -? => 사용법 확인
bastille :: bastille [-c|-b|-r|-l|-n] :: HP-UX Bastille 보안 강화 도구. 질문에 답해 시스템을 단계적으로 잠근다. :: -c => 텍스트 대화 모드 ;; -b => 설정 적용 ;; -r => 되돌리기 ;; -l => 설정 목록 :: bastille -c => 텍스트 대화 ;; bastille -b => 저장 설정 적용
bastille_drift :: bastille_drift :: 현재 시스템이 마지막 Bastille 설정에서 벗어난 부분을 보여 준다. :: ::  bastille_drift => 변경 점검 ;; bastille_drift | more => 쪽 나눔
sysdiff :: sysdiff [-c|-s|-d] :: 시스템 설정 스냅샷을 만들고 비교한다. :: -c => 스냅샷 생성 ;; -s => 저장 ;; -d => 비교 :: sysdiff -c => 스냅샷 생성 ;; sysdiff -d => 이전과 비교
security_patch_check :: security_patch_check [-c 카탈로그] [-r] [-d] :: HP 보안 패치 카탈로그와 설치된 패치를 대조해 누락 패치를 보여 준다. :: -c => 카탈로그 파일 ;; -r => 보고서 형식 ;; -d => 카탈로그 내려받기 :: security_patch_check => 점검 ;; security_patch_check -r => 보고서 형식
nsquery :: nsquery [-r] [-l] 데이터베이스 이름 :: nsswitch.conf 순서에 따라 이름 조회(passwd, hosts, group 등)를 한다. :: -r => 원시 조회 ;; -l => 조회 소스 목록 :: nsquery passwd root => passwd 조회 ;; nsquery hosts hpux1131 => hosts 조회
newgrp :: newgrp [-] [그룹] :: 로그인 중 유효 그룹을 바꾼다. :: -  => 로그인 환경 다시 초기화 :: newgrp users => users로 전환 ;; newgrp - => 초기화
chsh :: chsh 사용자 [쉘] :: 로그인 쉘을 바꾼다. :: ::  chsh tester /usr/bin/ksh => 쉘 변경 ;; chsh tester => 현재 쉘 확인
chfn :: chfn [사용자 [GECOS]] :: 계정 설명(GECOS, 이름 필드)을 바꾼다. :: ::  chfn tester => 변경 시작 ;; chfn tester "Test User" => 직접 지정
listusers :: listusers [-g 그룹] [-l 이름] :: 시스템 계정 목록과 실제 이름을 출력한다. :: -g => 그룹 ;; -l => 계정 이름 :: listusers => 전체 ;; listusers -g users => users 그룹
whodo :: whodo [-h] [-l] :: 단말별로 누가 무슨 프로세스를 실행하는지 보여 준다. :: -h => 머리글 생략 ;; -l => 길게 :: whodo => 현황 ;; whodo -l => 상세
users :: users :: 로그인한 사용자 이름만 한 줄로 출력한다. :: ::  users => 접속자 ;; users | wc -w => 접속자 수
finger :: finger [-bfhilmpqsw] [사용자[@호스트]...] :: 사용자 정보와 접속 상태를 보여 준다. :: -l => 긴 형식 ;; -s => 짧은 형식 ;; -m => 이름 정확 일치 ;; -p => plan 파일 생략 :: finger => 접속자 ;; finger -l root => root 상세
mesg :: mesg [y|n] :: 다른 사용자의 write, talk 메시지 수신을 허용하거나 막는다. :: y => 허용 ;; n => 차단 :: mesg => 현재 상태 ;; mesg n => 차단
wall :: wall [-a] [메시지파일] :: 모든 로그인 사용자 단말에 메시지를 보낸다. :: -a => 콘솔 포함 :: echo "점검 시작" | wall => 전체 공지 ;; wall -a /tmp/notice.txt => 콘솔에도
write :: write 사용자 [단말] :: 다른 로그인 사용자의 단말로 메시지를 보낸다. :: ::  write tester => 메시지 작성 ;; write root pts/0 => 단말 지정
logger :: logger [-i] [-f 파일] [-p 우선순위] [-t 태그] [메시지] :: syslog에 메시지를 남긴다. :: -p => 우선순위(facility.level) ;; -t => 태그 ;; -f => 파일 내용 ;; -i => PID 기록 :: logger -p user.notice "backup done" => 메시지 기록 ;; logger -t backup -f /tmp/msg => 태그와 파일
`,
  },
];
