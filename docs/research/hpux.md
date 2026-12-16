# HP-UX 11i v3 (11.31) 자료조사

기준일: 2026-12-16
대상: HP-UX 11i v3 (11.31), HPE Integrity(IA-64) 및 PA-RISC(HP 9000)

## 0. 확인 범위와 한계

- 공식 man page 원문(docs.hpe.com, HPE Support Center)은 이번 조사에서 직접 열람하지 못했다. 검색 결과 대부분이 HPE 커뮤니티 포럼, nixdoc.net 등 2차 사이트였다.
- 따라서 아래 (1) 명령 목록의 옵션과 설명은 **기억 기반**이다. 시뮬레이터에 넣기 전에 실기(11i v3 장비)의 `man <명령>` 또는 HPE Edition 30 (2025-05) HP-UX Reference로 대조해야 한다. 경로(`/usr/sbin` 등)도 같다.
- 출처를 확인한 내용만 `[출처]`로 표시한다. 나머지 출력 예시는 `미확인`으로 두었다.

## 0-1. 지원 종료 상태 (출처 확인)

| 항목 | 내용 | 출처 |
|---|---|---|
| 표준 지원(Integrity) | 2025-12-31 종료 | The Register 2026-01-05 기사, HPE 지원 매트릭스 인용 https://tollbit.theregister.com/2026/01/05/hpux_end_of_life/ |
| 현재 상태 | "Mature Software Product Support without Sustaining Engineering through at least 31-Dec-2028" (정식 엔지니어링 지원 없음, 유지 지원만) | 같은 기사 |
| 마지막 릴리스 | HP-UX 11i v3 release 2505.11iv3, 2025-05-22 (Integrity) | 같은 기사 |
| HP 9000(PA-RISC) | 별도 기사 내용 없음. 2차 자료(Invgate)에는 2021-03-31 EOL로 기재됨 (미확인, 공식 확인 필요) | https://invgate.com/itdb/hp-ux-11i-v3 |
| 최신 매뉴얼 | HP-UX 11i v3 Installation and Update Guide, Edition 30 May 2025 (10-160002-255) | 검색 결과의 HPE 문서 목록 |

2026-12 기준으로 HP-UX 11i v3는 표준 지원 종료 상태이며, 2028-12-31까지 유지 지원만 남아 있다. 시뮬레이터 화면에는 "지원 종료(표준) / 유지 지원 2028-12-31까지"로 표기하는 것을 권한다.

## 1. 카테고리별 명령 목록

표기 규칙: `이름 | 한 줄 설명 | 자주 쓰는 옵션`. 옵션은 기억 기반이며 man 대조 대상이다. 번들이 아닌 명령(top, lsof 등)은 설명에 "(별도 설치)"를 적었다.

### 1-1. 파일·디렉터리 (22)

- ls | 디렉터리 목록 | -l 상세, -a 숨김 포함, -d 디렉터리 자체, -R 재귀, -t 시간순
- ll | ls -l 별칭(셸 설정에 따라 없을 수 있음) | 미확인: 기본 셸 설정 여부
- cp | 파일 복사 | -r 재귀, -p 속성 보존, -i 덮어쓰기 확인, -f 강제
- mv | 이동·이름 변경 | -i 확인, -f 강제
- rm | 삭제 | -r 재귀, -f 강제, -i 확인
- rmdir | 빈 디렉터리 삭제 | -p 상위까지
- mkdir | 디렉터리 생성 | -p 상위 포함, -m 권한
- ln | 링크 생성 | -s 심볼릭, -f 강제
- find | 파일 검색 | -name, -type, -mtime, -size, -exec, -print
- file | 파일 종류 판별 | -L 링크 추적
- du | 디렉터리 사용량 | -s 합계, -k 킬로바이트, -h 미확인(HP-UX 미지원 가능성)
- bdf | 마운트된 파일시스템 용량(df 대응) | -i inode, -l 로컬만, -k 킬로바이트(기본), -t 종류
- df | 파일시스템 용량 (HP-UX에서는 bdf 권장) | -k, -i (옵션 세부 미확인)
- chmod | 권한 변경 | -R 재귀, 8진수 또는 u+x 형식
- chown | 소유자 변경 | -R 재귀
- chgrp | 그룹 변경 | -R 재귀
- touch | 시간 갱신·빈 파일 생성 | -a 접근시간, -m 수정시간
- cmp | 두 파일 바이트 비교 | -l 차이 목록, -s 출력 없음
- diff | 두 파일 차이 | -u 통합 형식, -r 재귀, -b 공백 무시
- pwd | 현재 경로 | -P 실경로
- basename | 경로 끝 이름 | suffix 인자
- dirname | 상위 경로 | 인자 1개
- getacl | 파일 ACL 조회 | -v 상세 (HP-UX ACL, 미확인 세부)
- setacl | 파일 ACL 설정 | -m 수정, -d 기본 ACL, -r 재귀 (미확인 세부)

### 1-2. 텍스트 처리 (26)

- cat | 파일 내용 출력 | -n 줄번호, -v 제어문자
- more | 페이지 단위 출력 | -n 줄수, +번호
- pg | 페이지 출력 (SysV 계열) | -n 역방향 미확인
- head | 앞부분 출력 | -n 줄수
- tail | 뒷부분 출력 | -n 줄수, -f 추적
- grep | 패턴 검색 | -i 대소문자 무시, -v 제외, -n 줄번호, -c 개수, -l 파일명, -r 재귀(미확인 지원 여부)
- egrep | 확장 정규식 grep | -i, -v, -c
- fgrep | 고정 문자열 검색 | -i, -x, -l
- sed | 스트림 편집 | -e 스크립트, -n 출력 억제, -f 파일 스크립트 (sed -i 미지원, 기억)
- awk | 패턴 처리 (nawk 기반) | -F 구분자, -v 변수. POSIX 동작은 /usr/xpg4/bin/awk 쪽 (미확인 경로)
- sort | 정렬 | -n 숫자, -r 역순, -k 필드, -t 구분자, -u 중복 제거
- uniq | 인접 중복 제거 | -c 개수, -d 중복만, -u 유일만
- cut | 필드·문자 자르기 | -d 구분자, -f 필드, -c 문자 범위
- paste | 파일 열 결합 | -d 구분자, -s 세로 결합
- join | 공통 필드로 결합 | -t 구분자, -1, -2 필드 지정
- tr | 문자 변환·삭제 | -d 삭제, -s 압축
- wc | 줄·단어·바이트 수 | -l 줄, -w 단어, -c 바이트
- tee | 출력 분기 저장 | -a 덧붙임
- od | 8진 덤프 | -c 문자, -x 16진, -A 주소 형식
- expand | 탭을 공백으로 | -t 탭 간격
- unexpand | 공백을 탭으로 | -a 전체
- fold | 줄 접기 | -w 폭, -s 공백 기준
- fmt | 문단 정리 | -w 폭
- nl | 줄번호 붙이기 | -ba 전체 줄 번호
- pr | 인쇄 형식 변환 | -h 머리글, -l 페이지 길이, -n 열 번호
- comm | 정렬된 두 파일 비교 | -1, -2, -3 열 숨김
- strings | 바이너리에서 문자열 추출 | -n 최소 길이
- vi | 기본 편집기 | -R 읽기 전용 (vim은 별도 설치)
- ex | 행 편집기 (vi 기반) | -R
- ed | 행 편집기 | -p 프롬프트

### 1-3. 권한·사용자 (22)

- id | UID/GID/그룹 확인 | -u UID, -g GID, -G 그룹 목록, -n 이름
- groups | 소속 그룹 목록 | 사용자명 인자
- whoami | 현재 사용자 이름 | 인자 없음
- who | 로그인 사용자 목록 | -r 런레벨, -b 부팅 시각, -a 전체
- w | 로그인 사용자와 작업 | -h 헤더 없음
- last | 로그인 이력 | -n 개수, -f 파일 지정(미확인)
- logins | 계정 정보 목록 (HP-UX 전용 성격, 미확인) | -u 계정 상세, -x 확장
- passwd | 비밀번호 변경·정책 설정 | -l 잠금, -u 잠금 해제, -s 상태, -x 최대 기간
- useradd | 사용자 추가 | -u UID, -g 기본 그룹, -G 보조 그룹, -d 홈, -m 홈 생성, -s 셸
- usermod | 사용자 수정 | -l 이름 변경, -G 그룹, -s 셸, -L 잠금, -U 해제
- userdel | 사용자 삭제 | -r 홈 디렉터리까지
- groupadd | 그룹 추가 | -g GID
- groupmod | 그룹 수정 | -g, -n 이름
- groupdel | 그룹 삭제 | 그룹명 인자
- sam | 구형 시스템 관리 GUI/TUI (11i v3에서는 smh 권장) | -r 원격 (미확인)
- smh | 11i v3 시스템 관리 도구(SMH) | -r 원격, -c 텍스트 모드 (미확인, man 대조)
- chage | 비밀번호 기간 정책 | -M 최대, -m 최소, -W 경고 일수 (미확인)
- pwck | 패스워드 파일 점검 | 인자 없음 또는 파일
- grpck | 그룹 파일 점검 | 인자 없음 또는 파일
- getprpw | 보호 패스워드 조회 (trusted 모드) | 사용자명
- setprpw | 보호 패스워드 설정 (trusted 모드) | -l 잠금 (미확인)
- su | 사용자 전환 | - 로그인 셸, -c 명령
- newgrp | 그룹 변경 | 그룹명

### 1-4. 프로세스·시스템 (36)

- ps | 프로세스 목록 | -ef 전체 전통형, -u 사용자, -p PID, -o 필드, -l 상세
- top | 실시간 프로세스 모니터 (별도 설치) | -d 간격, -u 사용자 (미확인)
- glance | HP GlancePlus 성능 모니터 (별도 제품) | -j 프로세스 뷰 (미확인)
- vmstat | 가상메모리·CPU 통계 | 간격 인자(예: 5), 횟수 인자
- sar | 시스템 활동 보고 | -u CPU, -d 디스크, -q 실행큐, -r 메모리, 간격과 횟수
- iostat | 디스크 I/O 통계 | 간격과 횟수 (옵션 세부 미확인)
- swapinfo | 스왑 공간 사용량 | -t 합계, -m MB 단위, -a 전체 (미확인 세부)
- machinfo | CPU·메모리·펌웨어 등 시스템 상세 (Integrity/PA-RISC 공통, 경로 미확인) | 인자 없음 또는 -v 상세 (미확인)
- model | 기계 모델명 출력 | 인자 없음
- getconf | POSIX 시스템 설정 조회 | 변수명 (예: PAGESIZE, CLK_TCK), -a 전체
- uname | 커널·호스트 정보 | -a 전체, -r 릴리스, -m 머신, -n 호스트명
- uptime | 가동 시간·부하 | 인자 없음
- kill | 시그널 전송 | -9 강제, -l 목록, -TERM 시그널명
- nice | 우선순위 조정 실행 | -n 증감값
- renice | 실행 중 우선순위 변경 | -n 값, -p PID, -u 사용자
- nohup | 로그아웃 후에도 실행 | 명령과 인자
- time | 실행 시간 측정 | 명령 인자
- timex | 시스템 측정 포함 실행 (미확인) | -s 시스템 시간 포함
- sysdef | 커널에 로드된 설정·드라이버 목록 | -i 현재 값 (미확인)
- kctune | 커널 튜너블 파라미터 조회·설정 (11i v3) | 파라미터명, -h 도움말, -S 저장 (미확인)
- shutdown | 시스템 종료·재부팅 | -r 재부팅, -h 정지, -y 확인 생략 (미확인), 시간 인자
- reboot | 재부팅 | -r 재부팅, -h 정지 (미확인)
- init | 런레벨 전환 | 0~6, s (단일 사용자) (세부 미확인)
- telinit | init과 동일 역할 | 런레벨
- crontab | 사용자 예약 작업 편집·조회 | -l 목록, -e 편집, -r 삭제
- at | 일회성 예약 실행 | -f 파일, -l 목록, -r 취소
- batch | 부하 여유 시 실행 | 인자 없음 (미확인 세부)
- date | 날짜·시각 | +format, -u UTC, MMDDhhmmYY 설정
- hostname | 호스트명 | 인자 없으면 출력 (설정 시 root)
- prmconfig | PRM(Process Resource Manager) 설정 조회·변경 | -l 목록, -r 재설정 (미확인)
- prmlist | PRM 그룹 상태 조회 | -g 그룹 (미확인)
- parstatus | nPar 파티션 상태 (nPartition 시스템) | -P 파티션, -C 셀 (미확인)
- vparstatus | vPar 상태 | -v 상세 (미확인)
- lpstat | 프린터 큐 상태 | -t 전체, -o 큐 (미확인 세부)

### 1-5. 소프트웨어 관리 (18)

- swlist | 설치된 소프트웨어 목록 | -l product 레벨 목록, -l fileset 파일셋, -a 속성 (기억)
- swinstall | 소프트웨어 설치 | -s depot 경로, -x 옵션 설정, -i 대화형 (기억)
- swremove | 소프트웨어 제거 | -x 옵션, -s 소스 (기억)
- swverify | 설치 무결성 검사 | -l 레벨, -v 상세 (기억)
- swmodify | 설치 정보 수정 | -x 옵션 (미확인)
- swacl | 설치 항목 접근 제어 | -l 목록 (미확인)
- swreg | 레지스트리 등록 상태 변경 | -l 등록 목록, -u 해제 (미확인)
- swask | 질의 응답 파일 생성 | -s depot (미확인)
- swconfig | 설치 후 구성 실행 | -x 옵션 (미확인)
- swagent | 설치 에이전트(소프트웨어 관리 데몬 역할 프로세스) (미확인) | 인자 없음
- swagentd | 원격 설치 에이전트 데몬 (미확인) | -r 재시작 (미확인)
- swjob | 작업 조회 | 인자 없음 (미확인)
- swpackage | depot 패키지 생성 | -s 원본, -d 대상 depot (미확인)
- swcopy | depot 복사 | -s 원본 depot, -x 옵션 (미확인)
- swsign | 패키지 서명 | -k 키 파일 (미확인)
- swcluster | 클러스터 노드 설치 상태 (미확인) | -l (미확인)
- depot | depot 디렉터리 형식(설치 원본). 명령 아님 | 경로 예: /var/spool/depot (관례, 미확인)
- instl_adm | Ignite-UX 설치 원본 관리 (미확인) | -d (미확인)

### 1-6. 서비스 (rc 스크립트, 런레벨) (12)

- /sbin/init.d/<서비스명> | 서비스 시작·중지 스크립트 (rc 스크립트) | start, stop, restart 인자
- /etc/rc.config.d/<서비스명> | 서비스 설정 변수 파일 (예: netconf) | 변수 편집 후 init.d 재시작
- /etc/rc.config.d/netconf | 네트워크 인터페이스·라우팅 설정 파일 | HOSTNAME, INTERFACE_NAME, IP_ADDRESS, SUBNET_MASK 등 (변수명 기억 기반)
- /sbin/rc0.d ~ /sbin/rc3.d | 런레벨별 시작·중지 심볼릭 링크 디렉터리 | S번호 시작, K번호 중지 (기억)
- /etc/inittab | 런레벨별 프로세스 정의 | init 대상 (기억)
- set_parms | 최초 부팅 후 설정 마법사 | initial_boot 등 (미확인)
- rcinfo | rc 서비스 목록 (미확인) | -l (미확인)
- /sbin/init.d/cron | cron 서비스 (예시) | start, stop (기억)
- /sbin/init.d/sendmail | 메일 서비스 (예시, 미확인) | start, stop
- /sbin/init.d/ntpd | NTP 서비스 (예시, 미확인) | start, stop
- /sbin/init.d/sshd | SSH 서비스 (예시, 미확인) | start, stop
- /etc/rc.config.d/ | 서비스 설정 전체 디렉터리 | 파일별 변수

### 1-7. 네트워크 (15)

- lanscan | LAN 인터페이스 목록(경로, MAC, PPA) | -v 상세 (미확인), -i 인터페이스 (미확인)
- lanadmin | LAN 카드 관리 (속도, 모드, MTU) | -g 상태, -X 설정, -x 속성 (미확인)
- linkloop | 링크 레벨 연결 확인 | -i PPA, MAC 주소 (미확인)
- ifconfig | 인터페이스 IP 설정·상태 | <iface> 상태, <iface> up/down, inet, netmask (기억)
- netstat | 네트워크 소켓·경로·인터페이스 통계 | -in 인터페이스(숫자), -rn 라우팅, -an 소켓, -s 프로토콜 통계, -p 프로토콜
- nwmgr | 11i v3 신규 네트워크 관리 도구 (미확인 세부) | -S 인터페이스 조회, -c 설정 (미확인)
- ndd | 커널 네트워크 파라미터 조회·설정 | -h 도움말, -get, -set (미확인)
- arp | ARP 캐시 | -a 전체, -d 삭제, -s 추가
- route | 라우팅 테이블 | add, delete, -n 숫자 (미확인)
- ping | 연결 확인 | -n 숫자 주소, 횟수 -n (미확인)
- traceroute | 경로 추적 | -n (미확인)
- nslookup | DNS 질의 | 호스트명, -type (미확인)
- ftp | FTP 클라이언트 | -n 자동 로그인 금지 (미확인)
- telnet | 원격 접속 (Telnet) | 호스트, 포트 (기억)
- iptrace | 패킷 추적 (미확인) | -a 전체 (미확인)

### 1-8. 디스크·LVM·파일시스템 (40)

- ioscan | 하드웨어 스캔·장치 목록 | -f 상세, -n 장치 파일 표시, -C 클래스(disk, tape, lan), -k 커널 축약 (기억)
- insf | 장치 파일 생성 | -e 전체, -C 클래스, -H 하드웨어 경로 (기억)
- rmsf | 장치 파일 삭제 | -H 하드웨어 경로 (기억)
- mksf | 장치 파일 수동 생성 | -m 마이너, -C 클래스 (미확인)
- lssf | 장치 파일 정보 조회 | 장치 파일 인자 (미확인)
- diskinfo | 디스크 용량·기하 정보 | -v 상세, -s 크기 (미확인)
- scsimgr | SCSI 장치 관리 (11i v3) | get_info, scan (미확인)
- pvcreate | 물리볼륨 생성 | -f 강제 (미확인)
- pvdisplay | 물리볼륨 정보 | -v 상세, -s 요약 (미확인)
- pvmove | 물리볼륨 데이터 이동 | 원본 PV, 대상 PV (미확인)
- vgcreate | 볼륨그룹 생성 | -s PE 크기(MB), -V 버전(미확인), -A autoactivate (미확인)
- vgdisplay | 볼륨그룹 정보 | -v 상세 (기억)
- vgscan | 볼륨그룹 탐색 | -v (미확인)
- vgextend | 볼륨그룹에 PV 추가 | VG명, PV 경로 (기억)
- vgreduce | 볼륨그룹에서 PV 제거 | VG명, PV 경로 (미확인)
- vgchange | 볼륨그룹 활성·비활성 | -a y 활성, -a n 비활성 (미확인)
- vgexport | 볼륨그룹 내보내기 | -m 맵 파일, -p 미리보기 (미확인)
- vgimport | 볼륨그룹 가져오기 | -m 맵 파일, -s 스캔 (미확인)
- vgcfgbackup | LVM 설정 백업 | VG명 (미확인)
- vgcfgrestore | LVM 설정 복원 | -n VG명, -R (미확인)
- lvcreate | 논리볼륨 생성 | -L 크기(MB), -l 개수, -n 이름 (미확인)
- lvdisplay | 논리볼륨 정보 | -v 상세 (기억)
- lvextend | 논리볼륨 확장 | -L 크기, -l 개수 (미확인)
- lvreduce | 논리볼륨 축소 | -L 크기 (미확인)
- lvremove | 논리볼륨 삭제 | 경로 (미확인)
- lvchange | 논리볼륨 속성 변경 | -a, -C, -r (미확인)
- lvlnboot | 부팅 볼륨 등록 | -r 루트, -s 스왑, -d 덤프 (미확인)
- lvrmboot | 부팅 볼륨 해제 | -r, -s, -d (미확인)
- mkboot | 부팅 영역 설치 | -a 부팅 로더 (미확인)
- setboot | 부팅 경로 설정 (PA-RISC/Integrity 차이 있음) | -p 1차 경로 (미확인)
- newfs | HFS 파일시스템 생성 | -F FStype, -b 블록 크기 (미확인)
- mkfs | 파일시스템 생성 (VxFS 등) | -F vxfs, 크기 인자 (미확인)
- extendfs | 파일시스템 확장 | -F vxfs, 크기 (기억)
- fsadm | VxFS 온라인 조정 | -F vxfs, -b 새 크기, -d 조각 모음 (미확인)
- fsck | 파일시스템 검사·복구 | -F vxfs, -y 자동 응답, -n 점검만 (미확인)
- mount | 파일시스템 마운트 | -F FStype, -o 옵션, -a /etc/fstab 전체 (미확인)
- umount | 언마운트 | -a 전체 (미확인)
- fstyp | 파일시스템 종류 확인 | 장치 파일 (미확인)
- vxdump | VxFS 덤프 백업 | -0 레벨, -f 대상 (미확인)
- vxrestore | VxFS 복원 | -x 파일, -f 대상 (미확인)
- vxupgrade | VxFS 디스크 레이아웃 버전 변경 | -n 버전 (미확인)
- vxdisk | VxVM 디스크 관리 (별도 제품) | list (미확인)
- vxprint | VxVM 객체 출력 (별도 제품) | -ht (미확인)

### 1-9. 보안 (12)

- ipfilter | 호스트 방화벽 (HP-UX IPFilter) 제어 | 설정 파일 /etc/opt/ipf/ipf.conf (기억, 미확인)
- ipfstat | ipfilter 상태·통계 | -i 입력, -o 출력, -hio (미확인)
- ipf | ipfilter 규칙 로드 | -f 파일, -Fa 규칙 제거 (미확인)
- swlist | 설치된 패치 목록 확인 | -l patch, 패치 번호 (기억)
- swverify | 패치 무결성 검사 | -l 레벨 (기억)
- swinstall | 보안 패치 설치 | -s depot (기억)
- secpatchcheck | 보안 패치 점검 도구 (이름·경로 미확인) | 미확인
- tsconvert | 일반 시스템을 Trusted 모드로 전환 | 미확인 (주의: 되돌리기 어려움, man 대조 필요)
- getprdef | 기본 보안 정책 조회 (trusted 모드) | -r 기본 값 (미확인)
- setprdef | 기본 보안 정책 설정 (trusted 모드) | 미확인
- getprpw | 사용자 보호 패스워드 조회 | 사용자명 (미확인)
- pwck | 패스워드 파일 검사 | 인자 없음 (미확인)

### 1-10. 서비스가드·클러스터 (15)

- cmviewcl | 클러스터·패키지·노드 상태 조회 | -v 상세, -f line 형식, -p 패키지, -n 노드 (미확인)
- cmquerycl | 클러스터 설정 파일 생성 | -C 파일, -n 노드 (미확인)
- cmcheckconf | 설정 파일 점검 | -C 클러스터 파일, -P 패키지 파일 (미확인)
- cmapplyconf | 설정 적용 | -C 클러스터 파일, -P 패키지 파일 (미확인)
- cmruncl | 클러스터 시작 | -v 상세 (미확인)
- cmhaltcl | 클러스터 중지 | -f 강제 (미확인)
- cmrunnode | 노드 시작 | 노드명 (미확인)
- cmhaltnode | 노드 중지 | -f 강제 (미확인)
- cmrunpkg | 패키지 시작 | -n 노드, -v 상세 (미확인)
- cmhaltpkg | 패키지 중지 | -v 상세 (미확인)
- cmmodpkg | 패키지 활성 노드 변경 | -e 활성, -d 비활성 (미확인)
- cmgetconf | 현재 설정 파일 추출 | -c 클러스터 파일, -p 패키지 (미확인)
- cmmakepkg | 패키지 설정 파일 생성 | -p 패키지 파일, -t 템플릿 (미확인)
- cmscancl | 여러 노드 설정 스캔 (미확인) | -l 로그 (미확인)
- cmdeleteconf | 설정 삭제 (주의) | -c 클러스터 (미확인)

### 1-11. 압축·백업 (14)

- tar | 아카이브 생성·풀기 | -c 생성, -x 풀기, -t 목록, -v 상세, -f 파일, -C 디렉터리 (기억; -z 미지원 기억)
- cpio | 아카이브 (복사 모드 포함) | -o 생성, -i 풀기, -p 복사, -v, -d 디렉터리 생성, -t 목록
- pax | POSIX 아카이브 | -r 읽기, -w 쓰기, -x 형식 (미확인)
- fbackup | 파일 백업 (HP 전용) | -f 장치, -i 대상, -v 상세 (미확인)
- frecover | fbackup 복원 | -r 복원, -x 추출, -f 장치 (미확인)
- make_tape_recovery | 테이프 복구 매체 생성 (Ignite-UX) | -a 장치 (미확인)
- make_net_recovery | 네트워크 복구 이미지 생성 (Ignite-UX) | -s 서버 (미확인)
- ignite | Ignite-UX 시스템 복구·설치 도구 (미확인) | GUI 또는 CLI (미확인)
- dd | 블록 단위 복사 | if, of, bs, count (기억)
- gzip | 압축 | -d 해제, -9 최고 압축, -c 표준 출력 (미확인)
- gunzip | 압축 해제 | -c (미확인)
- compress | 구형 압축 | -d 해제 (미확인)
- uncompress | 구형 압축 해제 | -c (미확인)
- dump | 파일시스템 덤프 | -0 레벨, -f 장치 (미확인)
- restore | 덤프 복원 | -r, -x, -f 장치 (미확인)

### 1-12. 쉘 내장 (POSIX sh 기준) (24)

- cd | 디렉터리 변경 | -P 실경로, -L 논리 경로 (POSIX)
- pwd | 현재 경로 | -P 실경로, -L 논리 경로
- export | 환경변수 내보내기 | -p 목록, 이름=값
- set | 셸 옵션·위치 매개변수 | -e 오류 시 종료, -x 추적, -u 미정의 오류, -o 옵션명
- unset | 변수 해제 | -v 변수
- read | 입력 읽기 | -r 백슬래시 무시, -p 프롬프트 (ksh)
- test | 조건 검사 ([ ]와 동일) | -f 파일, -d 디렉터리, -z 빈 문자열, -n 비어 있지 않음
- alias | 별칭 정의 | 이름=명령 (ksh, POSIX sh 미지원 가능성 미확인)
- eval | 명령 재해석 실행 | 문자열 인자
- exec | 현재 셸을 명령으로 교체 | 명령과 인자
- exit | 셸 종료 | 종료 코드
- trap | 시그널 처리 등록 | 명령 시그널, -l 목록
- wait | 백그라운드 작업 대기 | PID
- jobs | 작업 목록 | -l PID 포함
- fg | 포그라운드 전환 | %번호
- bg | 백그라운드 전환 | %번호
- umask | 생성 권한 마스크 | -S 기호 형식
- type | 명령 종류 확인 | 명령명
- command | 명령 실행·확인 | -v 경로 또는 이름, -p 기본 PATH
- hash | 명령 해시 테이블 | -r 초기화
- getopts | 옵션 파싱 | 옵션 문자열 변수명
- shift | 위치 매개변수 이동 | 횟수
- return | 함수 반환 | 종료 코드
- printf | 형식 출력 | %s, %d, \n
- echo | 문자열 출력 | -n 개행 없음 (미확인, 이식성 주의)
- times | 셸 누적 시간 | 인자 없음
- let | 산술 계산 (ksh) | 식 목록

### 1-13. 기타 (17)

- man | 매뉴얼 보기 | 명령명, -k 키워드 검색, -a 전체 (미확인)
- whereis | 명령 위치 | -b 바이너리 (미확인)
- which | 명령 경로 | 명령명 (미확인 여부)
- env | 환경 출력·실행 | -i 빈 환경
- printenv | 환경변수 출력 | 변수명 (미확인)
- yes | 반복 출력 | 문자열
- xargs | 표준 입력을 인자로 변환 | -n 개수, -I 치환 문자열
- tput | 터미널 기능 조회 | cup, cols, clear (미확인)
- stty | 터미널 설정 | -a 전체, sane (미확인)
- script | 세션 기록 | -a 추가, 파일명 (미확인)
- lp | 인쇄 요청 | -d 프린터명, -n 부수 (미확인)
- cancel | 인쇄 작업 취소 | 작업 ID 또는 프린터 (미확인)
- mail | 메일 송수신 | -s 제목, -f 파일 (미확인)
- mailx | 메일 송수신 (확장) | -s, -r 발신 (미확인)
- sleep | 지연 | 초
- expr | 식 계산 | 연산자 피연산자 (미확인)
- cal | 달력 | 월, 연도 (미확인)

### 1-14. 집계

위 목록 합계는 약 270개이며, 항목 중 "(기억)"은 기억 기반 확신도가 높은 것, "(미확인)"은 옵션 또는 경로 재확인이 필요한 것이다. 시뮬레이터에 넣을 때 "(미확인)"을 포함한 항목은 출력 예시를 만들지 말고 man 대조 후에 확정한다.

## 2. 자주 쓰는 25개 명령 (출력 예시)

출처 확인된 출력 조각은 출처 URL을 붙였다. 장비 캡처가 없는 항목은 `미확인`이다. 지어낸 출력은 넣지 않았다.

| # | 명령 | 용도 | 출력 예시 상태 |
|---|---|---|---|
| 1 | uname -a | 커널·호스트 | 미확인 |
| 2 | model | 기계 모델 | 미확인 |
| 3 | machinfo | 시스템 상세 | 미확인 |
| 4 | swapinfo -tm | 스왑 사용량 | 미확인 |
| 5 | bdf | 파일시스템 용량 | 미확인 |
| 6 | ioscan -fnC disk | 디스크 목록 | 부분 확인 (아래) |
| 7 | vgdisplay -v | 볼륨그룹 상세 | 미확인 |
| 8 | lvdisplay | 논리볼륨 | 미확인 |
| 9 | swlist | 설치 소프트웨어 | 미확인 |
| 10 | lanscan | LAN 목록 | 부분 확인 (아래) |
| 11 | netstat -in | 인터페이스 통계 | 부분 확인 (아래) |
| 12 | ifconfig lan0 | 인터페이스 IP | 부분 확인 (아래) |
| 13 | ps -ef | 프로세스 목록 | 미확인 |
| 14 | top | 실시간 모니터 | 미확인 (별도 설치) |
| 15 | vmstat | 가상메모리 | 미확인 |
| 16 | sar | 활동 보고 | 미확인 |
| 17 | who -r | 런레벨 확인 | 미확인 |
| 18 | ll | 상세 목록 (별칭) | 미확인 |
| 19 | cat /etc/rc.config.d/netconf | 네트워크 설정 파일 | 미확인 (내용은 설정값에 따라 다름) |
| 20 | getconf PAGESIZE | 페이지 크기 | 미확인 |
| 21 | ioscan -fnN -C lan | LAN 장치 목록 | 미확인 |
| 22 | lanadmin -g 0 | LAN 카드 상세 | 부분 확인 (아래) |
| 23 | cmviewcl -v | 클러스터 상태 | 미확인 |
| 24 | ls -l | 파일 목록 | 미확인 |
| 25 | df / bdf 차이 | 용량 조회 | 미확인 |

### 2-1. 확인된 출력 조각

**ioscan (구조만 확인, 11i v2 예)**. 출처: DRD 매뉴얼 Example 2-1/2-2 캡션 (https://manualsdump.com/en/manuals/hp-dynamic_root_disk_drd/286257/10). 본문 출력은 원문 인용 제한으로 확보하지 못했다. 11i v3 Integrity 명령은 `/usr/sbin/ioscan -fNnkC disk`로 같은 문서에 기재되어 있다.

**lanscan (줄 형식 예)**. 출처: HPE 커뮤니티 포럼 게시물 (검색 결과 요약에서 인용, 정확한 URL 미특정, 원문 직접 확인 안 함).

```
0/0/0/0 0x001083F505D0 0 UP lan0
```

**ifconfig lan0 (형식 예)**. 출처: 포럼 게시물 요약 (https://community.hpe.com/t5/operating-system-hp-ux/command-for-finding-out-network-cards/m-p/3554564). 시스템별 값이므로 형식만 참고.

```
inet 10.1.70.26 netmask ffffff00 broadcast 10.1.70.255
```

**netstat -in (열 구성 예)**. 출처: https://community.hpe.com/t5/operating-system-hp-ux/netstat-in/m-p/2976095 요약. 2005년 게시물 기준이라 11i v3 현행 열 구성과 다를 수 있다.

**lanadmin -g 0 (항목 예)**. 출처: 2014 포럼 요약. 릴리스 `B.11.31.1112` 항목 언급. 전체 블록은 미확인.

## 3. Linux와 다른 점

| 구분 | Linux | HP-UX 11i v3 | 상태 |
|---|---|---|---|
| 프로세스 목록 | ps aux, ps -ef | ps -ef 사용 (aux는 BSD 옵션, 미지원 기억) | 기억 |
| 디스크 용량 | df -h | bdf (df도 있으나 bdf 권장), bdf -i로 inode | 기억 |
| 상세 목록 | ls -l, ll(배포판 별칭) | ll은 셸 설정에 따라 없을 수 있음. ACL 표시 시 권한 뒤 `+`로 표시되는지 미확인 | 일부 미확인 |
| 셸 | bash 기본 | root 기본 셸은 /sbin/sh (Bourne 계열), 일반 사용자는 설정에 따름 (미확인) | 일부 미확인 |
| 프롬프트 | `$`, `#` | 일반 `$`, root `#`는 같음. 기본 PS1 문자열은 셸별로 다름 (미확인) | 미확인 |
| 서비스 관리 | systemctl, unit 파일 | /sbin/init.d 스크립트 + /etc/rc.config.d 변수 파일, 런레벨 rc*.d 링크 | 기억 |
| 네트워크 설정 | /etc/network/interfaces, nmcli, ifcfg-* | /etc/rc.config.d/netconf, lanscan/lanadmin/nwmgr | 기억 |
| 패키지 관리 | rpm, dpkg, apt | swlist/swinstall/swremove, depot 형식 | 기억 |
| 디스크 장치 | /dev/sda, /dev/mapper | /dev/dsk/c<n>t<n>d<n>, ioscan + insf로 장치 파일 생성 | 기억 |
| LVM | lvm2 (pvcreate, vgcreate…) | HP LVM: /dev/vgNN/lvolN, lvlnboot로 부팅 볼륨 등록 | 기억 |
| 파일시스템 | ext4, xfs | HFS(newfs), VxFS(JFS, mkfs -F vxfs) | 기억 |
| 사용자 관리 GUI | 없음 또는 cockpit | sam (구) / smh (11i v3) | 기억 |
| 방화벽 | iptables, firewalld, nft | IPFilter (ipfilter, ipfstat) | 기억 |
| 원격 접속 | ssh 기본 | telnet 등 구형 + ssh는 설치 여부 확인 (미확인) | 일부 미확인 |
| sed | sed -i | sed -i 미지원 (기억, 미확인) | 미확인 |
| tar | tar -z | -z 미지원, gzip -dc \| tar 방식 (기억, 미확인) | 미확인 |
| grep | grep -P, -r 지원 | -P 없음. -r 지원 여부 미확인 | 미확인 |
| 상태 확인 | systemctl status | ps -ef \| grep, init.d 스크립트 상태 | 기억 |
| 장치 목록 | lsblk, lspci | ioscan -fnC disk, ioscan -fnC lan | 기억 |
| 커널 파라미터 | sysctl | kctune (11i v3) | 미확인 |
| 런레벨 | systemd targets | init 0~6, s, who -r | 기억 |

## 4. 지원 종료 요약 (재확인)

- 표준 지원(Integrity): 2025-12-31 종료. 근거: The Register 인용 HPE 매트릭스.
- 유지 지원: 2028-12-31까지 (Mature Software Product Support without Sustaining Engineering).
- 마지막 릴리스: 2505.11iv3 (2025-05-22).
- HP 9000 EOL: 2021-03-31 (2차 자료, 미확인).

## 5. 다음 단계 (권장)

1. HPE Support Center에서 "HP-UX Reference 11i v3" Edition 30 (10-160002-255 계열)을 받아 1M/1 섹션 목록과 옵션을 대조한다.
2. (1) 목록의 "(미확인)" 항목을 man 대조로 확정한다.
3. 출력 예시는 실제 11i v3 장비 캡처를 확보한 뒤 채운다. 장비 접속은 이 조사 범위가 아니다.

## 출처

- https://tollbit.theregister.com/2026/01/05/hpux_end_of_life/ (The Register, 지원 종료 인용)
- https://invgate.com/itdb/hp-ux-11i-v3 (HP 9000 EOL, 2차 자료)
- https://manualsdump.com/en/manuals/hp-dynamic_root_disk_drd/286257/10 (ioscan 명령 구조)
- https://community.hpe.com/t5/operating-system-hp-ux/command-for-finding-out-network-cards/m-p/3554564 (ifconfig, lanscan 형식 요약)
- https://community.hpe.com/t5/operating-system-hp-ux/netstat-in/m-p/2976095 (netstat -in 열 구성 요약)
- https://community.hpe.com/t5/operating-system-hp-ux/lan-and-card-information/m-p/3425690 (lanadmin 관련 요약)
