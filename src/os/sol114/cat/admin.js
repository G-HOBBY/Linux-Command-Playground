// 사용자·RBAC·프로젝트·부팅·장치·모듈·어카운팅 관리 명령
export const admin = String.raw`
## 권한·사용자·RBAC | 8
groupmod § groupmod [-g gid] [-n 새이름] 그룹 § 그룹의 번호나 이름을 바꾼다. § -g=>새 GID ;; -n=>새 이름 § groupmod -n ops2 ops=>이름 바꾸기 ;; groupmod -g 250 ops=>GID 변경
roledel § roledel [-r] 역할 § 역할 계정을 지운다. § -r=>홈 디렉터리도 삭제 § roledel netrole=>역할 삭제 ;; roledel -r netrole=>홈까지
rolemod § rolemod [-P 프로파일,...] [-A 권한,...] [-l 새이름] 역할 § 역할 계정 속성을 바꾼다. § -P=>권한 프로파일 ;; -A=>권한(authorization) ;; -l=>새 이름 § rolemod -P "Network Management" netrole=>프로파일 지정 ;; rolemod -l netrole2 netrole=>이름 변경
useradm § useradm § 사용자 관리 도구. 일상 작업은 useradd, usermod, userdel 로 한다. § =>옵션 없음 § useradm=>도움말 ;; useradm -?=>사용법
account-policy § account-policy 하위명령 § 계정 정책 설정 도구. 자세한 사용법은 man account-policy 를 본다. § =>옵션 없음 § account-policy=>사용법 ;; account-policy -?=>도움말
pwconv § pwconv § /etc/passwd 의 암호를 /etc/shadow 로 옮긴다. § =>옵션 없음 § pwconv=>변환 ;; pwconv; echo $?=>결과
pwck § pwck [파일] § /etc/passwd 의 형식과 값을 검사한다. § =>옵션 없음 § pwck=>검사 ;; pwck /etc/passwd=>파일 지정
grpck § grpck [파일] § /etc/group 의 형식과 값을 검사한다. § =>옵션 없음 § grpck=>검사 ;; grpck /etc/group=>파일 지정
lastlogin § lastlogin [사용자] § 사용자별 마지막 로그인 시각. § =>옵션 없음 § lastlogin=>전체 ;; lastlogin root=>root
visudo § visudo [-cqsV] [-f 파일] § sudoers 파일을 안전하게 편집한다. § -c=>검사만 ;; -f=>파일 지정 ;; -q=>조용히 § visudo -c=>문법 검사 ;; visudo -f /etc/sudoers.d/ops=>다른 파일
sulogin § sulogin § 단일 사용자 모드 root 로그인. § =>옵션 없음 § sulogin=>시작 ;; sulogin -?=>사용법
pfedit § pfedit [-s] [-u 사용자] 파일 § 권한에 따라 시스템 설정 파일을 편집한다. § -s=>표준 입력 내용으로 교체 ;; -u=>사용자 § pfedit /etc/hosts=>편집 ;; pfedit -u root /etc/system=>root 로 편집
## 권한·사용자·RBAC
userattr § userattr 키 [사용자] § 사용자 속성 값을 출력한다. § =>옵션 없음 § userattr roles root=>root 역할 ;; userattr type root=>계정 유형
login § login [-p] [사용자] § 로그인한다. § -p=>환경 변수 유지 § login kim=>kim 으로 ;; login -p kim=>환경 유지
logout § logout § 로그인 쉘을 끝낸다(bash 내장). § =>옵션 없음 § logout=>로그아웃 ;; exit=>같은 효과
sudoreplay § sudoreplay [-l] [-d 디렉터리] ID § 기록해 둔 sudo 세션을 다시 보여 준다. § -l=>세션 목록 ;; -d=>기록 디렉터리 § sudoreplay -l=>목록 ;; sudoreplay 000001=>재생
cvtsudoers § cvtsudoers [-c 파일] [-f 형식] [-o 출력] 파일 § sudoers 를 다른 형식(LDIF, JSON)으로 바꾼다. § -f=>형식 ;; -o=>출력 파일 § cvtsudoers -f json /etc/sudoers=>JSON 변환 ;; cvtsudoers -f ldif /etc/sudoers=>LDIF
## 시스템 정보·설정 | 8
boot § boot [OBP명령] [-m 옵션] § SPARC 시스템을 부팅하는 OBP/ok 프롬프트 명령 설명. § -s=>단일 사용자 ;; -r=>장치 재구성 ;; -v=>자세히 § boot -s=>단일 사용자 부팅 ;; boot -r=>재구성 부팅
uadmin § uadmin cmd fcn § 관리 제어 기능(재부팅, 정지 등). 일반 용도로 쓰지 않는다. § =>옵션 없음 § uadmin 2 1=>재부팅 ;; uadmin 2 0=>정지
savecore § savecore [-Lvd] [디렉터리] § 크래시 덤프를 저장한다. § -L=>살아 있는 시스템의 덤프 ;; -v=>자세히 ;; -d=>덤프 장치 비활성 § savecore -L=>라이브 덤프 ;; savecore -v /var/crash=>저장
bootconfchk § bootconfchk [boot.conf] § SPARC 의 boot.conf 파일을 검사한다. § =>옵션 없음 § bootconfchk /boot/grub/menu.lst=>검사 ;; bootconfchk=>기본 검사
sysconfig § sysconfig configure|create-profile|unconfigure [옵션] § 시스템 구성(호스트 이름, 네트워크, 시간대, 사용자)을 구성 프로파일로 다룬다. § configure=>다시 구성 ;; create-profile=>프로파일 만들기 ;; unconfigure=>구성 해제 ;; -g=>구성 그룹 § sysconfig create-profile -o /tmp/sc.xml=>프로파일 생성 ;; sysconfig configure -g system=>시스템 그룹만
ucodeadm § ucodeadm [-i|-u|-v] 파일 § x86 CPU 마이크로코드를 갱신한다. § -u=>갱신 ;; -v=>버전 보기 § ucodeadm -v=>버전 ;; ucodeadm -u /tmp/ucode.bin=>갱신
ndd § ndd [-set] 드라이버 매개변수 [값] § 드라이버 매개변수를 본다·바꾼다. 11.4 에서는 ipadm/dladm set-prop 이 권장된다. § -set=>값 설정 § ndd /dev/tcp tcp_conn_req_max_q=>값 보기 ;; ndd -set /dev/tcp tcp_conn_req_max_q 256=>값 설정
tzreload § tzreload [-c] § 시간대 정보 변경 내용을 시스템에 반영한다. § -c=>변경 확인만 § tzreload=>반영 ;; tzreload -c=>검사
rtc § rtc [-c] [-z 시간대] § 하드웨어 시계(x86)를 관리한다. § -c=>시계 정정 ;; -z=>시간대 § rtc=>시각 보기 ;; rtc -c=>정정
rdate § rdate 호스트 § 원격 호스트의 시각으로 시스템 시각을 맞춘다. § =>옵션 없음 § rdate timehost=>시각 동기 ;; rdate 192.168.10.1=>주소로
eeprom § eeprom [변수[=값]] § OpenBoot PROM 변수를 본다·바꾼다. § =>옵션 없음 § eeprom=>전체 ;; eeprom auto-boot?=>하나
## 시스템 정보·설정
sysdef § sysdef [-d|-D|-i|-h] § 시스템 정의를 보인다. § -d=>장치 ;; -i=>가상 장치 ;; -h=>호스트 ID § sysdef=>전체 ;; sysdef -h=>호스트 ID
## 장치·모듈 | 8
add_drv § add_drv [-b basedir] [-c 클래스] [-i 식별] [-m 퍼미션] [-n] 드라이버 § 새 장치 드라이버를 시스템에 등록한다. § -m=>장치 파일 권한 ;; -i=>장치 식별 문자열 ;; -n=>드라이버를 올리지 않음 § add_drv -m '* 0660 root sys' mydrv=>등록 ;; add_drv -n mydrv=>올리지 않고 등록
rem_drv § rem_drv [-b basedir] 드라이버 § 장치 드라이버를 시스템에서 지운다. § -b=>기준 디렉터리 § rem_drv mydrv=>삭제 ;; rem_drv -b /a mydrv=>/a 아래에서
update_drv § update_drv [-adf] [-i 식별] [-m 퍼미션] 드라이버 § 등록된 드라이버의 속성을 바꾼다. § -a=>추가 ;; -d=>삭제 ;; -f=>강제 § update_drv -a -i 'pci1234,5678' mydrv=>식별 추가 ;; update_drv -d -i 'pci1234,5678' mydrv=>식별 제거
modload § modload [-p] [-e 인자] 파일 § 커널 모듈을 올린다. § -p=>모듈 경로 기준 ;; -e=>인자 파일 § modload /kernel/drv/sparcv9/mydrv=>모듈 로드 ;; modload -p drv/mydrv=>경로 기준
modunload § modunload -i 모듈ID § 커널 모듈을 내린다. § -i=>모듈 ID § modunload -i 123=>언로드 ;; modinfo | grep mydrv=>ID 확인
devprop § devprop [-n 장치경로] 속성... § 장치 트리 노드의 속성을 본다. § -n=>장치 노드 ;; -v=>자세히 § devprop -n /pci@0 compatible=>속성 보기 ;; devprop -v=>자세히
devinfo § devinfo [-ipvVy] [-d 이름] § 장치 정보를 보인다(SPARC). § -i=>디스크 식별 ;; -p=>PCI 경로 ;; -v=>자세히 § devinfo -i /dev/rdsk/c1t0d0s0=>디스크 정보 ;; devinfo -p /dev/rdsk/c1t0d0s0=>경로
devlinks § devlinks [-d] [-r 루트] [-t 표] § /dev 심볼릭 링크를 만든다. devfsadm 의 옛 이름이다. § -d=>디버그 ;; -r=>루트 지정 § devlinks=>링크 갱신 ;; devlinks -d=>디버그
disks § disks [-C] [-r 루트] § /dev/dsk, /dev/rdsk 링크를 만든다. devfsadm 이 대신한다. § -C=>정리 § disks=>디스크 링크 ;; disks -C=>정리
ports § ports [-r 루트] § 시리얼 포트 링크를 만든다. § -r=>루트 지정 § ports=>포트 링크 ;; ports -r /a=>다른 루트
tapes § tapes [-r 루트] § 테이프 장치 링크를 만든다. § -r=>루트 지정 § tapes=>테이프 링크 ;; tapes -r /a=>다른 루트
drvconfig § drvconfig [-bn] [-i 드라이버] § 장치 파일을 설정한다. 지금은 devfsadm 이 대신한다. § -i=>드라이버 지정 § drvconfig=>설정 ;; drvconfig -i sd=>sd 만
devfsadmd § devfsadmd § devfsadm 데몬. § =>옵션 없음 § devfsadmd=>실행 ;; svcs devfsadm=>서비스 확인
devnm § devnm 파일 § 파일이 있는 장치 이름을 보인다. § =>옵션 없음 § devnm /=>루트 장치 ;; devnm /export/home=>홈 장치
getdevpolicy § getdevpolicy [장치...] § 장치의 접근 정책을 본다. § =>옵션 없음 § getdevpolicy /dev/null=>정책 ;; getdevpolicy=>전체
diskinfo § diskinfo [-oIT] § 시스템의 디스크와 위치 정보를 표로 보인다. § -o=>출력 필드 ;; -I=>초기화 안 함 ;; -T=>터미널 § diskinfo=>표 ;; diskinfo -o cd=>컨트롤러와 디스크
croinfo § croinfo [-hO] [-o 필드] [장치...] § 장치의 섀시·수납장 위치를 보인다. § -o=>출력 필드 ;; -O=>필드 목록 § croinfo=>목록 ;; croinfo -O=>필드 목록
hotplug § hotplug list|enable|disable|online|offline|poweron|poweroff|install|uninstall|set [옵션] § PCIe 핫플러그 커넥터와 장치를 관리한다. § list=>목록 ;; online=>장치 켜기 ;; offline=>장치 끄기 ;; set=>속성 설정 § hotplug list -c=>커넥터 목록 ;; hotplug offline pci.0,0 pci=>PCI 장치 오프라인
hotplugd § hotplugd § 핫플러그 데몬. § =>옵션 없음 § hotplugd=>실행 ;; svcs hotplug=>서비스 확인
mkdevmaps § mkdevmaps § 장치 할당용 장치 맵을 만든다. § =>옵션 없음 § mkdevmaps=>생성 ;; mkdevalloc=>할당 파일
mkdevalloc § mkdevalloc § 장치 할당 파일 device_allocate 를 만든다. § =>옵션 없음 § mkdevalloc=>생성 ;; mkdevalloc | head=>앞부분
allocate § allocate [-U 사용자] [-F] 장치 § 할당 가능한 장치를 사용자에게 할당한다. § -U=>사용자 ;; -F=>강제 ;; -n=>장치 이름 § allocate audio=>오디오 할당 ;; allocate -U kim cdrom=>kim 에게
deallocate § deallocate [-F] 장치 § 장치 할당을 해제한다. § -F=>강제 ;; -I=>모든 장치 초기화 § deallocate cdrom=>해제 ;; deallocate -I=>전체 초기화
list_devices § list_devices [-U 사용자] [-l|-n] [장치] § 할당 가능한 장치와 상태를 본다. § -l=>할당 가능 장치 ;; -n=>할당된 장치 ;; -U=>사용자 § list_devices -l=>가능 장치 ;; list_devices -n=>할당 장치
add_allocatable § add_allocatable -n 이름 -t 유형 -l 장치... § 장치 할당 대상으로 등록한다. § -n=>장치 이름 ;; -t=>장치 유형 ;; -l=>장치 경로 § add_allocatable -n audio -t audio -l /dev/audio=>등록 ;; add_allocatable -n tape0 -t tape -l /dev/rmt/0=>테이프
remove_allocatable § remove_allocatable -n 이름 § 장치 할당 등록을 지운다. § -n=>장치 이름 § remove_allocatable -n audio=>삭제 ;; remove_allocatable -n tape0=>테이프 삭제
## 스케줄·어카운팅 | 8
cron § cron § 정해진 시각에 작업을 실행하는 데몬(svc:/system/cron). § =>옵션 없음 § svcs cron=>서비스 상태 ;; svcadm restart cron=>재시작
acctadm § acctadm [-D 항목] [-d 항목] [-e 항목] [-f 파일] [-x|-n|-r] [프로세스|task|flow|net] § 확장 어카운팅을 설정한다. § -e=>자원 켜기 ;; -d=>끄기 ;; -f=>기록 파일 ;; -x=>XML 형식 ;; -r=>쓸 수 있는 자원 § acctadm=>현재 설정 ;; acctadm -e extended -f /var/adm/exacct/proc process=>프로세스 어카운팅
accton § accton [파일] § 프로세스 어카운팅을 켠다. 파일 없이 부르면 끈다. § =>옵션 없음 § accton /var/adm/pacct=>켜기 ;; accton=>끄기
acct § acct § 어카운팅 패키지 설명용 이름. 실제 도구는 runacct, ckpacct, prdaily 등이다. § =>옵션 없음 § man acct=>도움말 ;; ls /usr/lib/acct=>도구 목록
runacct § runacct [날짜] [상태] § 매일 어카운팅 자료를 처리한다. cron 이 부른다. § =>옵션 없음 § runacct=>실행 ;; runacct 1215=>날짜 지정
ckpacct § ckpacct [최대블록] § pacct 파일 크기를 검사하고 필요하면 새 파일로 바꾼다. § =>옵션 없음 § ckpacct=>검사 ;; ckpacct 500=>500 블록
prdaily § prdaily [-clx] [날짜] § 일일 어카운팅 보고서를 출력한다. § -c=>자원 사용량 ;; -l=>로그인 ;; -x=>확장 § prdaily=>보고서 ;; prdaily -l=>로그인 보고
prtacct § prtacct [-f 필드] [-v] 파일 § 어카운팅 파일을 출력한다. § -f=>필드 ;; -v=>자세히 § prtacct /var/adm/acct/sum/tacct=>합계 ;; prtacct -v /var/adm/acct/sum/tacct=>자세히
monacct § monacct [숫자] § 월별 어카운팅 요약을 만든다. § =>옵션 없음 § monacct=>요약 ;; monacct 1=>한 달
turnacct § turnacct on|off|switch § 어카운팅을 켜거나 끄거나 파일을 교체한다. § on=>켜기 ;; off=>끄기 ;; switch=>파일 교체 § turnacct on=>켜기 ;; turnacct switch=>교체
shutacct § shutacct [이유] § 어카운팅을 끄고 기록을 남긴다. § =>옵션 없음 § shutacct=>끄기 ;; shutacct "maintenance"=>이유 기록
startup § startup § 어카운팅을 시작한다. § =>옵션 없음 § startup=>시작 ;; startup; echo $?=>결과
sar § sar [-aAbcdgkmpqruvwy] [-o 파일] [간격 [횟수]] § 시스템 활동 보고서. § -u=>CPU ;; -b=>버퍼 ;; -d=>디스크 ;; -q=>실행 큐 ;; -r=>빈 메모리 ;; -o=>이진 파일에 저장 § sar -u 1 2=>CPU 사용률 ;; sar -q 1 2=>실행 큐
sadc § sadc [간격 횟수] [파일] § sar 용 자료를 수집한다. § =>옵션 없음 § sadc 1 3 /tmp/sa.out=>3회 수집 ;; sadc=>한 번 수집
sa1 § sa1 [간격 횟수] § sadc 를 불러 일일 자료 파일에 기록한다. cron 이 쓴다. § =>옵션 없음 § sa1 1 3=>3회 ;; sa1=>한 번
sa2 § sa2 [-AbcdgkmpqruvwyD] [-s 시작] [-e 끝] § 일일 sar 보고서를 만든다. § -A=>전체 § sa2 -A=>전체 보고서 ;; sa2 -s 08:00 -e 18:00=>시간 범위
## 로그·시간
syslogd § syslogd [-d] [-f 설정] § 시스템 로그 데몬. 11.4 의 기본 로그 서비스는 rsyslogd 로 바뀌었다. § -d=>디버그 ;; -f=>설정 파일 § svcs system-log=>서비스 상태 ;; syslogd -d=>디버그
rsyslogd § rsyslogd [-dnqQ] [-f 설정] § rsyslog 로그 데몬. § -f=>설정 파일 ;; -n=>백그라운드로 가지 않음 ;; -N 1=>설정 검사 § rsyslogd -N 1=>설정 검사 ;; svcs rsyslog=>서비스 상태
logrotate § logrotate [-dfv] 설정파일 § 로그 파일을 순환한다. § -d=>시험 실행 ;; -f=>강제 ;; -v=>자세히 § logrotate -d /etc/logrotate.conf=>시험 실행 ;; logrotate -f /etc/logrotate.conf=>강제 순환
ntpq § ntpq [-inp] [호스트] § NTP 서버 상태를 질의한다. § -p=>피어 목록 ;; -n=>숫자 주소 ;; -i=>대화형 § ntpq -p=>피어 보기 ;; ntpq -c rv=>변수 보기
ntpd § ntpd [-gnqx] [-c 설정] § NTP 데몬(svc:/network/ntp). § -g=>큰 오차 허용 ;; -q=>한 번 맞추고 종료 ;; -c=>설정 파일 § svcs ntp=>서비스 상태 ;; ntpd -q=>한 번 맞춤
ntpdate § ntpdate [-bqsuv] 서버... § NTP 서버와 시각 차이를 맞춘다. § -q=>조회만 ;; -b=>시각 점프 ;; -u=>비특권 포트 ;; -v=>자세히 § ntpdate -q 192.168.10.1=>차이만 보기 ;; ntpdate -u time.example.com=>맞춤
ntptrace § ntptrace [-vdn] [서버] § NTP 서버 계층을 따라 올라가며 보인다. § -n=>숫자 주소 ;; -v=>자세히 § ntptrace=>기본 추적 ;; ntptrace -n 192.168.10.1=>숫자로
ntp-keygen § ntp-keygen [-IMT] [-p 암호] § NTP 인증 키와 인증서를 만든다. § -M=>대칭 키 ;; -I=>신원 키 ;; -T=>신뢰 인증서 § ntp-keygen -M=>대칭 키 ;; ntp-keygen -T=>신뢰 인증서
ntptime § ntptime [-chr] [-f 주파수] [-o 오프셋] § 커널 시간 변수를 본다. § -c=>시계 상태 § ntptime=>변수 보기 ;; ntptime -c=>시계 상태
`;
