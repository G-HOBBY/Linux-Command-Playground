// 쉘, 단말, 도움말, 버전 관리, 전원, 기타 유틸리티.
export const groups = [
  {
    name: '쉘·단말·도움말',
    lines: `
man :: man [-k 키워드] [-w] [-f 이름] [[섹션] 이름] :: 매뉴얼 페이지를 보여 준다. 섹션은 1(명령), 1M(관리 명령), 2(시스템 호출), 3(라이브러리), 4(파일 형식), 5(기타), 7(장치), 9(용어)로 나뉜다. :: -k => 키워드로 검색 ;; -f => 이름이 일치하는 항목 요약 ;; -w => 매뉴얼 파일 경로만 :: man ls => ls 매뉴얼 ;; man 1M ioscan => 1M 섹션의 ioscan
which :: which 명령... :: PATH에서 명령의 위치를 찾는다. :: ::  which ls => ls 경로 ;; which swlist ioscan => 여러 명령
whereis :: whereis [-bms] [-u] [-B 경로] 명령... :: 명령의 실행 파일, 소스, 매뉴얼 위치를 찾는다. :: -b => 실행 파일만 ;; -m => 매뉴얼만 ;; -s => 소스만 :: whereis ls => 위치 ;; whereis -b swlist => 실행 파일만
xargs :: xargs [-ptx] [-e 문자] [-i 대치] [-l 줄수] [-n 개수] [-s 크기] [명령 [인자...]] :: 표준 입력으로 받은 문자열을 명령의 인자로 넘겨 실행한다. :: -n => 한 번에 넘길 인자 수 ;; -i => 대치 문자열 사용 ;; -p => 실행 전 확인 ;; -t => 실행 명령 표시 :: ls /etc | xargs -n 5 echo => 5개씩 묶음 ;; find /tmp -type f | xargs ls -l => 찾은 파일 자세히
yes :: yes [문자열] :: 문자열(기본 y)을 계속 출력한다. 파이프로 질문에 응답할 때 쓴다. :: ::  yes | head -n 3 => y 세 줄 ;; yes ok | head -n 2 => 지정 문자열
sh :: sh [-aefhikmnprstuvx] [-c 문자열] [스크립트 [인자...]] :: POSIX 쉘(/usr/bin/sh). 기본 root 로그인 쉘은 /sbin/sh이다. :: -c => 문자열을 명령으로 실행 ;; -x => 실행하는 명령을 출력 ;; -n => 문법만 검사 ;; -e => 오류 시 종료 :: sh -c "echo hello" => 문자열 실행 ;; sh -n /tmp/a.sh => 문법 검사
ksh :: ksh [-aefhikmnprstuvx] [-c 문자열] [스크립트 [인자...]] :: Korn 쉘. :: -c => 문자열을 명령으로 실행 ;; -x => 실행하는 명령 출력 ;; -n => 문법만 검사 :: ksh -c "echo hello" => 문자열 실행 ;; ksh -n /tmp/a.ksh => 문법 검사
csh :: csh [-cefinstvVxX] [스크립트 [인자...]] :: C 쉘. :: -c => 문자열 실행 ;; -f => .cshrc 읽지 않음 ;; -n => 문법만 검사 ;; -x => 명령 출력 :: csh -c "echo hello" => 문자열 실행 ;; csh -f => 빠른 시작
keysh :: keysh :: 소프트키(F1~F8)가 있는 문맥 인식 쉘. ::  :: keysh => 실행 ;; keysh -? => 사용법 확인
line :: line :: 표준 입력에서 한 줄을 읽어 출력한다. :: ::  echo hello | line => hello ;; line < /etc/hosts => 첫 줄
leave :: leave :: 지정한 시각이 되면 알림을 준다. ::  :: leave => 실행 ;; leave -? => 사용법 확인
script :: script [-a] [파일] :: 단말 세션의 입출력을 파일(기본 typescript)에 기록한다. :: -a => 이어 붙임 :: script /tmp/session.log => 기록 시작 ;; script -a /tmp/session.log => 이어서 기록
stty :: stty [-a] [-g] [설정...] :: 단말의 입출력 설정을 보고 바꾼다. :: -a => 전체 설정 ;; -g => 복원용 문자열 :: stty -a => 전체 설정 ;; stty erase ^H => 지우기 문자
tput :: tput [-T 단말] 기능 [인자...] :: terminfo 기능(커서 이동, 지우기, 줄 수)을 출력한다. :: -T => 단말 종류 :: tput clear => 화면 지우기 ;; tput cols => 열 수
tset :: tset [-IQqrs] [-e 문자] [-k 문자] [-m 매핑] [단말] :: 단말 종류를 설정하고 초기화한다. :: -s => 쉘 환경 변수 형태 ;; -Q => 조용히 ;; -I => 초기화 문자열 생략 :: tset -s vt100 => TERM 설정 ;; tset -Q => 조용히
tabs :: tabs [-종류|-n] [-T 단말] :: 단말의 탭 위치를 설정한다. :: -T => 단말 종류 :: tabs -8 => 탭 8칸 ;; tabs -T vt100 => 단말 지정
ttytype :: ttytype [-s|-n] :: 현재 단말의 종류를 /etc/ttytype 에서 찾아 출력한다. :: -s => 쉘 변수 형식 ;; -n => 단말 이름 :: ttytype => 단말 종류 ;; ttytype -s => TERM 형식
tic :: tic [-v] [-c] [-o 디렉터리] 파일 :: terminfo 소스 파일을 컴파일한다. :: -v => 자세히 ;; -c => 문법 검사만 ;; -o => 출력 디렉터리 :: tic /tmp/term.src => 컴파일 ;; tic -c /tmp/term.src => 검사
infocmp :: infocmp [-d] [-c] [-n] [단말1 [단말2]] :: terminfo 정의를 출력하거나 두 단말 정의를 비교한다. :: -d => 다른 항목만 ;; -c => 같은 항목만 ;; -n => 공통 없는 항목 :: infocmp vt100 => vt100 정의 ;; infocmp -d vt100 vt220 => 차이
captoinfo :: captoinfo [-v] [-1] [파일] :: termcap 정의를 terminfo 형식으로 바꾼다. :: -v => 자세히 ;; -1 => 한 줄씩 :: captoinfo /etc/termcap => 변환 ;; captoinfo -1 /etc/termcap => 한 줄씩
untic :: untic [-v] 파일 :: 컴파일된 terminfo를 소스 형식으로 되돌린다. :: -v => 자세히 :: untic /usr/share/lib/terminfo/v/vt100 => 복원 ;; untic -v /usr/share/lib/terminfo/v/vt220 => 자세히
getty :: getty :: 직렬 회선에서 로그인 프롬프트를 띄운다. inittab에서 호출된다. ::  :: getty => 실행 ;; getty -? => 사용법 확인
uugetty :: uugetty :: 모뎀과 양방향 회선용 getty. ::  :: uugetty => 실행 ;; uugetty -? => 사용법 확인
login :: login [-p] [사용자 [환경변수=값...]] :: 시스템에 로그인한다. :: -p => 환경 유지 :: login tester => 사용자 지정 로그인 ;; login -p tester => 환경 유지
getopt :: getopt 옵션문자열 인자... :: 쉘 스크립트에서 옵션을 해석해 표준 형태로 정리한다. :: ::  getopt ab:c -a -b val file => 옵션 정리 ;; getopt ab -a => 단순 정리
printenv :: printenv [이름] :: 환경 변수를 출력한다. :: ::  printenv => 전체 ;; printenv PATH => 한 개
locale :: locale [-a] [-m] [-c] [-k] [이름...] :: 현재 로케일 설정과 설치된 로케일을 보여 준다. :: -a => 설치된 로케일 ;; -m => 문자 맵 ;; -c => 카테고리 이름 ;; -k => 키워드 값 :: locale => 현재 로케일 ;; locale -a => 설치된 목록
localedef :: localedef [-c] [-f 문자맵] [-i 소스] 이름 :: 로케일 정의를 컴파일해 로케일을 만든다. :: -f => 문자 맵 ;; -i => 로케일 소스 ;; -c => 경고 무시하고 생성 :: localedef -f ko_KR.eucKR -i ko_KR ko_KR.eucKR => 로케일 생성 ;; localedef -c -i C C.test => 경고 무시
dspcat :: dspcat [-g] 카탈로그 [집합 [번호]] :: 메시지 카탈로그(.cat)의 내용을 출력한다. :: -g => 소스 형식 :: dspcat /usr/lib/nls/msg/C/ls.cat => 카탈로그 보기 ;; dspcat -g /usr/lib/nls/msg/C/ls.cat => 소스 형식
gencat :: gencat 카탈로그 소스... :: 메시지 소스(.msg)에서 카탈로그(.cat)를 만든다. :: ::  gencat my.cat my.msg => 카탈로그 생성 ;; gencat -? => 사용법
ctags :: ctags [-aBFtuvwx] 파일... :: 소스 파일에서 함수 위치 색인(tags)을 만든다. :: -a => 기존 파일에 추가 ;; -x => 사람이 읽는 형식 ;; -u => 갱신 ;; -v => vgrind용 :: ctags *.c => tags 생성 ;; ctags -x main.c => 목록 출력
ident :: ident [-q] [-V] 파일... :: RCS 키워드(\$Id\$ 등)를 파일에서 뽑아 낸다. :: -q => 경고 생략 ;; -V => 버전 :: ident /tmp/a.c => 키워드 ;; ident -q /tmp/a.c => 경고 생략
pr :: pr [-adfFmrt] [-e 문자] [-h 머리글] [-l 줄수] [-n] [-o 들여쓰기] [-s 문자] [-w 폭] [+쪽] [-열수] [파일...] :: 파일을 쪽과 머리글을 붙여 인쇄용으로 정리한다. :: -t => 머리글, 꼬리글 생략 ;; -h => 머리글 문구 ;; -l => 쪽당 줄 수 ;; -n => 줄 번호 ;; -m => 여러 파일 나란히 :: pr -h "보고서" /tmp/a.txt => 머리글 지정 ;; pr -2 -t /tmp/a.txt => 두 열로
patch :: patch [-bfNRs] [-d 디렉터리] [-i 패치파일] [-p 수] [-o 출력] [원본] :: diff 패치 파일을 원본에 적용한다. :: -R => 반대로 적용 ;; -b => 백업 ;; -p => 경로 앞 수 ;; -N => 이미 적용된 것은 무시 ;; -i => 패치 파일 :: patch -p0 -i /tmp/fix.diff => 패치 적용 ;; patch -R -i /tmp/fix.diff => 되돌리기
`,
  },
  {
    name: '버전 관리·UUCP·전원',
    lines: `
ci :: ci [-f] [-l] [-u] [-r 리비전] [-m 메시지] 파일... :: RCS에 새 리비전을 체크인한다. :: -l => 체크인 후 잠금 유지 ;; -u => 체크인 후 읽기 사본 유지 ;; -m => 로그 메시지 ;; -r => 리비전 :: ci -u -m"fix" /tmp/a.c => 체크인 ;; ci -l /tmp/a.c => 잠금 유지
co :: co [-l] [-u] [-r 리비전] 파일... :: RCS에서 리비전을 체크아웃한다. :: -l => 수정용으로 잠금 ;; -u => 읽기 전용 ;; -r => 리비전 :: co -l /tmp/a.c => 수정용 체크아웃 ;; co -r1.1 /tmp/a.c => 지정 리비전
rcs :: rcs [-a 사용자] [-l] [-u] [-m 리비전:메시지] [-o 범위] 파일... :: RCS 파일의 속성(잠금, 접근 목록)을 관리한다. :: -l => 잠금 ;; -u => 잠금 해제 ;; -o => 리비전 삭제 :: rcs -u /tmp/a.c => 잠금 해제 ;; rcs -l /tmp/a.c => 잠금
rcsdiff :: rcsdiff [-r 리비전] [diff옵션] 파일... :: 작업 파일과 RCS 리비전을 비교한다. :: -r => 리비전 :: rcsdiff /tmp/a.c => 최신과 비교 ;; rcsdiff -r1.1 -r1.2 /tmp/a.c => 두 리비전
rcsmerge :: rcsmerge [-p] [-r 리비전] 파일 :: 리비전 사이의 변경을 작업 파일에 병합한다. :: -p => 표준 출력으로 :: rcsmerge -r1.1 -r1.2 /tmp/a.c => 병합 ;; rcsmerge -p -r1.2 /tmp/a.c => 출력만
rlog :: rlog [-h] [-l] [-L] [-r 리비전] [-R] 파일... :: RCS 파일의 변경 이력을 보여 준다. :: -h => 머리글만 ;; -r => 리비전 ;; -l => 잠긴 것 ;; -R => 이름만 :: rlog /tmp/a.c => 이력 ;; rlog -h /tmp/a.c => 머리글만
sccs :: sccs [-r] [-d 경로] [-p 경로] 명령 파일... :: SCCS 명령(get, delta, admin 등)을 하나의 인터페이스로 실행한다. :: -d => 루트 경로 ;; -p => SCCS 하위 디렉터리 :: sccs create /tmp/a.c => SCCS 파일 생성 ;; sccs edit /tmp/a.c => 수정용 가져오기
admin :: admin [-i파일] [-n] [-r 릴리스] [-t 설명] s.파일... :: SCCS 파일을 만들고 관리한다. :: -n => 새 파일 ;; -i => 초기 텍스트 파일 ;; -r => 초기 릴리스 :: admin -n s.a.c => 빈 SCCS 파일 ;; admin -i/tmp/a.c s.a.c => 초기 내용
get :: get [-e] [-p] [-r SID] [-k] s.파일... :: SCCS 파일에서 리비전을 가져온다. :: -e => 수정용 ;; -p => 표준 출력으로 ;; -r => SID ;; -k => 키워드 확장 안 함 :: get -p s.a.c => 내용 보기 ;; get -e s.a.c => 수정용 가져오기
delta :: delta [-n] [-s] [-r SID] [-y 설명] s.파일... :: 수정한 내용을 SCCS 파일에 새 델타로 저장한다. :: -y => 설명 ;; -r => SID ;; -n => 작업 파일 유지 :: delta -y"fix" s.a.c => 델타 추가 ;; delta -n s.a.c => 작업 파일 유지
prs :: prs [-a] [-d 형식] [-r SID] s.파일... :: SCCS 델타의 이력을 출력한다. :: -d => 출력 형식 ;; -r => SID ;; -a => 삭제된 델타도 :: prs s.a.c => 이력 ;; prs -a s.a.c => 모든 델타
unget :: unget [-n] [-r SID] [-s] s.파일... :: get -e로 잠근 SCCS 편집을 취소한다. :: -n => 작업 파일 유지 ;; -s => 조용히 :: unget s.a.c => 편집 취소 ;; unget -n s.a.c => 파일 유지
uucp :: uucp [-c] [-C] [-d] [-m] [-r] [-j] 원본 호스트!대상 :: UUCP로 호스트 사이에 파일을 복사한다. :: -m => 완료 시 메일 ;; -C => 스풀로 복사 ;; -r => 큐에만 넣음 ;; -j => 작업 번호 표시 :: uucp /tmp/a.txt srv1!/tmp/ => 전송 ;; uucp -m /tmp/a.txt srv1!~/ => 완료 메일
uux :: uux [-n] [-p] [-r] [-z] "호스트!명령 인자" :: 원격 호스트에서 명령을 UUCP로 실행한다. :: -p => 표준 입력 사용 ;; -r => 큐에만 ;; -z => 성공 시 메일 :: uux "srv1!date" => 원격 실행 ;; uux -r "srv1!who" => 큐에만
uustat :: uustat [-a] [-k 작업] [-m] [-p] [-q] [-r 작업] [-s 호스트] [-u 사용자] :: UUCP 작업 상태를 보거나 취소한다. :: -a => 모든 작업 ;; -k => 작업 취소 ;; -q => 큐 요약 ;; -s => 호스트별 :: uustat -a => 전체 목록 ;; uustat -q => 큐 요약
uuto :: uuto :: 파일을 원격 사용자에게 UUCP로 보낸다. ::  :: uuto => 실행 ;; uuto -? => 사용법 확인
uupath :: uupath :: 호스트까지의 UUCP 경로를 찾는다. ::  :: uupath => 실행 ;; uupath -? => 사용법 확인
uucico :: uucico :: UUCP 전송 데몬. ::  :: uucico => 실행 ;; uucico -? => 사용법 확인
uusched :: uusched :: UUCP 작업 스케줄러. ::  :: uusched => 실행 ;; uusched -? => 사용법 확인
uuxqt :: uuxqt :: UUCP로 받은 원격 실행 요청을 처리한다. ::  :: uuxqt => 실행 ;; uuxqt -? => 사용법 확인
uucheck :: uucheck :: UUCP 설정 파일의 오류를 점검한다. ::  :: uucheck => 실행 ;; uucheck -? => 사용법 확인
uuclean :: uuclean :: 오래된 UUCP 스풀 파일을 지운다. ::  :: uuclean => 실행 ;; uuclean -? => 사용법 확인
uucleanup :: uucleanup :: UUCP 스풀을 정리하고 오래된 작업을 알린다. ::  :: uucleanup => 실행 ;; uucleanup -? => 사용법 확인
uucpd :: uucpd :: TCP/IP 연결에서 UUCP 요청을 받는 데몬. ::  :: uucpd => 실행 ;; uucpd -? => 사용법 확인
uuls :: uuls :: UUCP 공용 디렉터리의 내용을 본다. ::  :: uuls => 실행 ;; uuls -? => 사용법 확인
uusnap :: uusnap :: UUCP 호스트별 큐 상태 요약. ::  :: uusnap => 실행 ;; uusnap -? => 사용법 확인
uusub :: uusub :: UUCP 하위 네트워크를 관리한다. ::  :: uusub => 실행 ;; uusub -? => 사용법 확인
cu :: cu [-s 속도] [-l 회선] [-h] [-t] [-e|-o] 전화번호|호스트 :: 다른 시스템에 직렬 회선이나 모뎀으로 연결한다. :: -s => 속도 ;; -l => 회선 ;; -h => 반이중 ;; -t => 자동 응답 단말 :: cu -s 9600 -l /dev/tty0p1 => 직렬 회선 ;; cu srv1 => UUCP 시스템 이름
reboot :: reboot [-h] [-n] [-q] [-r] [-s 수] [-t 시각] :: 시스템을 즉시 재부팅한다. :: -h => 정지 ;; -n => sync 생략 ;; -q => 빠르게 ;; -r => 재부팅 :: reboot => 재부팅 ;; reboot -h => 정지
halt :: halt [-n] [-q] :: 시스템을 즉시 정지한다. :: -n => sync 생략 ;; -q => 빠르게 :: halt => 정지 ;; halt -q => 빠르게
softpower :: softpower :: 소프트 전원 끄기 기능을 켜고 상태를 본다. ::  :: softpower => 실행 ;; softpower -? => 사용법 확인
power_onoff :: power_onoff :: 지정한 시각에 서버 전원을 켜고 끄도록 예약한다. ::  :: power_onoff => 실행 ;; power_onoff -? => 사용법 확인
ups_mond :: ups_mond :: 무정전 전원 장치(UPS) 감시 데몬. ::  :: ups_mond => 실행 ;; ups_mond -? => 사용법 확인
rc :: rc :: 런레벨 전환 때 /sbin/rc?.d 의 시작, 종료 스크립트를 순서대로 실행하는 제어 스크립트. :: ::  rc => 현재 런레벨 처리 ;; rc -? => 사용법
ch_rc :: ch_rc [-a|-l|-p] [-R 루트] [-A] [-v] [-f 파일] [-h] 변수=값 :: /etc/rc.config.d의 설정 변수를 조회하고 바꾼다. :: -l => 목록 ;; -a => 변경 ;; -p => 값 출력 ;; -R => 루트 경로 :: ch_rc -l -p => 전체 변수 ;; ch_rc -a -p CRON=1 => 변수 변경
envd :: envd :: 시스템 환경(온도, 팬) 감시 데몬. ::  :: envd => 실행 ;; envd -? => 사용법 확인
syncer :: syncer :: 주기적으로 sync를 호출하는 데몬. ::  :: syncer => 실행 ;; syncer -? => 사용법 확인
sync :: sync :: 버퍼 캐시의 변경 내용을 디스크에 기록한다. :: ::  sync => 기록 ;; sync && echo done => 완료 확인
syslogd :: syslogd [-d] [-f 설정] [-m 분] [-D] [-N] :: 시스템 로그 데몬. 설정은 /etc/syslog.conf. :: -d => 디버그 ;; -f => 설정 파일 ;; -m => 표식 주기 ;; -N => 원격 수신 안 함 :: syslogd -f /etc/syslog.conf => 설정 지정 ;; syslogd -d => 디버그
cron :: cron :: 예약 작업을 실행하는 데몬. /etc/cron.d 와 crontab 파일을 읽는다. :: ::  cron => 시작 ;; cron -? => 사용법
batch :: batch :: 시스템 부하가 낮을 때 표준 입력의 명령을 실행하도록 예약한다. :: ::  echo "/tmp/job.sh" | batch => 부하 낮을 때 실행 ;; batch -? => 사용법
shl :: shl :: 여러 쉘 층(layer)을 번갈아 쓰는 도구. ::  :: shl => 실행 ;; shl -? => 사용법 확인
mt :: mt [-f 장치] 명령 [횟수] :: 테이프를 제어한다(되감기, 건너뛰기, 상태 등). :: -f => 테이프 장치 :: mt -f /dev/rmt/0m rewind => 되감기 ;; mt -f /dev/rmt/0m status => 상태
rmt :: rmt :: 원격 테이프 서버 프로그램. rdump, ftio 같은 도구가 원격 테이프에 접근할 때 호출한다. :: ::  rmt -? => 사용법 ;; mt -f /dev/rmt/0m status => 테이프 상태
ftio :: ftio [-oidtxZ] [-f 장치] [-n 수] [-V] :: fbackup과 비슷한 빠른 테이프 입출력 도구. cpio와 호환되는 형식을 쓴다. :: -o => 쓰기 ;; -i => 읽기 ;; -f => 장치 ;; -t => 목록 :: find /etc | ftio -o -f /dev/rmt/0m => 테이프에 쓰기 ;; ftio -i -f /dev/rmt/0m => 읽기
pack :: pack [-f] 파일... :: 파일을 허프만 방식으로 압축해 .z 파일로 만든다. :: -f => 강제 :: pack /tmp/a.txt => 압축 ;; pack -f /tmp/a.txt => 강제
unpack :: unpack 파일.z... :: pack으로 압축한 파일을 푼다. :: ::  unpack /tmp/a.txt.z => 풀기 ;; unpack -? => 사용법
`,
  },
];
