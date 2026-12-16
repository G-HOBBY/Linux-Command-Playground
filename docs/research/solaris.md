# Oracle Solaris 11.4 명령어 자료조사

- 대상: Oracle Solaris 11.4 (기준일 2026-12). Solaris 10 차이는 표시하지 않음.
- 근거: docs.oracle.com의 Oracle Solaris 11.4 Reference Library man page.
- 출처 약어
  - [U1] `https://docs.oracle.com/cd/E86824_01/html/E54763/<이름>-1.html` (section 1, 사용자 명령)
  - [U8] `https://docs.oracle.com/cd/E88353_01/html/E72487/<이름>-8.html` (section 8, 관리 명령)
  - 목차 페이지 확인: section 1 목차 `E88353_01/html/E37839/index.html`, section 8 목차 `E88353_01/html/E72487/index.html`
- 주의
  - 옵션 설명은 man page를 WebFetch로 읽은 요약이다. 긴 페이지는 뒷부분(옵션 목록 후반)을 못 읽은 경우가 있어 "미확인"으로 표시했다.
  - 실제 Solaris 11.4 장비에서 `man <이름>` 으로 한 번 더 대조하는 것을 권장한다.
  - section 1 목차 페이지(E37839)의 개별 링크는 목차만 반환되므로 쓰지 않았다. 개별 명령은 E86824_01/E54763 경로를 사용했다.

---

## 1. 카테고리별 명령 목록

형식: `이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처`

### 1-1. 파일·디렉터리

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ls | 디렉터리 내용 목록 | -l 긴 형식, -a 숨김 포함, -R 재귀, -1 한 열, -% 시각 종류 | [U1] |
| cp | 파일 복사 | -r 재귀, -p 속성 보존, -i 덮어쓰기 확인 | [U1] |
| mv | 파일 이동·이름 변경 | -f 확인 없이, -i 덮어쓰기 확인 | [U1] |
| rm | 파일 삭제 | -f 확인 없이, -i 삭제 전 확인, -r 재귀 | [U1] |
| mkdir | 디렉터리 생성 | -p 상위 포함 생성, -m 권한 지정 | [U1] |
| rmdir | 빈 디렉터리 삭제 | -p 상위까지, -s 오류 숨김 | [U1] |
| find | 조건으로 파일 검색 | -name 이름, -type 종류, -mtime 수정일, -exec 실행 | [U1] |
| pwd | 현재 디렉터리 출력 | (미확인) | 미확인 |
| cd | 작업 디렉터리 변경 (쉘 내장) | 미확인 | 내장 |
| ln | 링크 생성 | -s 심볼릭 링크, -f 강제 | [U1] |
| cat | 파일 내용 출력 | 미확인 | 미조사 |
| more | 화면 단위 파일 보기 | -s 빈 줄 압축, -f 접기 안 함 | [U1] |
| head | 앞부분 출력 | 미조사 | 미조사 |
| tail | 뒷부분 출력 | 미조사 | 미조사 |
| touch | 파일 생성·시각 갱신 | 미조사 | 미조사 |
| file | 파일 종류 판별 | 미조사 | 미조사 |
| du | 디스크 사용량 요약 | -h 가독형, -s 총합, -a 파일별, -k 킬로바이트 | [U1] |
| stat | 파일 상세 정보 | 미조사 | 미조사 |
| basename | 경로 끝 이름 출력 | 옵션 없음 (피연산자 string, suffix) | [U1] |
| dirname | 경로 상위 디렉터리 출력 | 옵션 없음 (피연산자 string) | [U1] |
| chgrp | 그룹 변경 | 미조사 | 미조사 |
| chmod | 권한 변경 | -R 재귀, A+ ACL 추가, A= ACL 교체 | [U1] |
| chown | 소유자 변경 | -R 재귀, -h 링크 자체, -f 오류 숨김 | [U1] |
| getfacl | ACL 조회 | -a 파일 ACL, -d 기본 ACL | [U1] |
| setfacl | ACL 수정 | -m 추가·수정, -s 전체 교체, -f 파일 읽기 | [U1] |
| umask | 파일 생성 마스크 (쉘 내장, /usr/bin/umask 페이지 기준) | -S 기호 형식 | [U1] |
| tar | 아카이브 생성·추출·목록 | c 생성, x 추출, t 목록, r 추가 (f, z 미확인) | [U1] |
| cpio | 파일 아카이브 복사·추출 | -i 추출, -o 생성, -p 디렉터리 복사, -u 덮어쓰기 | [U1] |
| pax | 이식형 아카이브 교환 | -r 추출, -w 생성, -f 파일, -x 형식 | [U1] |
| gzip | gzip 압축·해제 | -d 해제, -c 표준출력, -N 이름 복원 | [U1] |
| gunzip | gzip 해제 | 미조사 | 미조사 |
| xz | xz 압축·해제 | -d 해제, -c 표준출력, -k 원본 유지 | [U1] |
| bzip2 / unzip / compress / zcat / truncate / split / readlink / mktemp | 각 기능은 명칭대로 | 미조사 | 미조사 |
| compress | 압축·해제 | -c 표준출력, -f 강제, -v 압축률, -b 비트 | [U1] |
| dd | 블록 단위 변환 복사 | if 입력, of 출력, bs 블록 크기, count 개수, conv | [U8] |
| ipcs | IPC 상태 보고 | -m 공유 메모리, -q 메시지, -s 세마포어, -p PID | [U1] |

### 1-2. 텍스트 처리

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| grep | 패턴과 일치하는 줄 검색 | -i 대소문자 무시, -v 불일치, -n 줄 번호, -c 개수, -l 파일명 | [U1] |
| fgrep | 고정 문자열로 줄 검색 | -x 줄 전체 일치, -i, -l, -c | [U1] |
| egrep | 확장 정규식 검색 | 미조사 | 미조사 |
| sed | 스트림 편집기 | -e 편집 명령, -f 스크립트 파일, -n 자동 출력 끔 | [U1] |
| awk | 패턴-동작 텍스트 처리 언어 | -F 필드 구분자, -f 프로그램 파일, -v 변수 | [U1] |
| nawk | 구 awk | 미조사 | 미조사 |
| sort | 줄 정렬·병합 | -k 정렬 키, -n 숫자, -u 중복 제거, -o 출력 파일 | [U1] |
| uniq | 인접 중복 줄 처리 | -c 횟수, -d 중복만, -u 고유만 | [U1] |
| cut | 필드·문자 잘라내기 | -f 필드, -d 구분자, -c 문자 위치 | [U1] |
| paste | 줄 옆으로 붙이기 | 미조사 | 미조사 |
| join | 공통 필드로 두 파일 결합 | 미조사 | 미조사 |
| comm | 정렬된 두 파일 비교 | 미조사 | 미조사 |
| tr | 문자 치환·삭제·압축 | -d 삭제, -s 연속 압축, -c 여집합 | [U1] |
| wc | 줄·단어·바이트 수 | -l 줄, -w 단어, -c 바이트, -m 문자 | [U1] |
| diff | 두 파일 차이 | -u 통합 형식, -c 문맥 형식, -i 대소문자 무시, -w 공백 무시 | [U1] |
| cmp | 두 파일 바이트 비교 | -l 차이 바이트, -s 상태만 | [U1] |
| xargs | 표준입력을 인자로 실행 | -0 널 구분, -I 치환 문자열, -L N줄씩, -E 종료 문자열 | [U1] |
| tee | 표준입력을 파일과 출력으로 분기 | 미조사 | 미조사 |
| iconv | 문자 인코딩 변환 | 미조사 | 미조사 |
| od | 진법 덤프 | 미조사 | 미조사 |
| strings | 파일 안 출력 가능 문자열 | 미조사 | 미조사 |
| digest | 해시값 계산 (md5, sha256 등) | -a 알고리즘, -l 목록, -v 상세 | [U1] |
| printf / echo / expr / bc / env / date / cal / yes / true / false / test / sleep | 기본 유틸리티 | 미조사 | 미조사 |
| vi / ed | 편집기 | 미조사 | 미조사 |

### 1-3. 권한·사용자 (RBAC 포함)

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| id | 사용자·그룹 ID 출력 | -u 유효 UID, -g 유효 GID, -G 그룹 ID | [U8] |
| whoami / groups | 현재 사용자·그룹 이름 | 미조사 | 미조사 |
| passwd | 비밀번호·계정 속성 변경 | -s 속성 조회, -l 계정 잠금, -d 삭제 | [U1] |
| su | 사용자 전환 | - 로그인 환경, -c 명령 실행, -r 제한 셸 | [U8] |
| sudo | 권한 상승 명령 실행 | -l 허용 목록, -u 사용자, -i 로그인 셸 | [U8] |
| useradd | 사용자·역할 로그인 추가 | -m 홈 생성, -u UID, -G 보조 그룹 | [U8] |
| usermod | 사용자·역할 로그인 수정 | -G 보조 그룹, -R 역할 할당, -s 셸 변경 | [U8] |
| userdel | 사용자 로그인 삭제 | -r 홈 삭제, -S 저장소 | [U8] |
| groupadd | 그룹 추가 | -g GID, -o 중복 GID, -U 사용자 추가 | [U8] |
| groupmod / groupdel | 그룹 수정·삭제 | 미조사 | 미조사 |
| roleadd / rolemod / roledel | 역할(role) 추가·수정·삭제 | 미조사 | 미조사 |
| logins | 로그인 계정 조회 | 미조사 | 미조사 |
| last / who / w / finger | 접속 이력·사용자 조회 | 미조사 | 미조사 |
| profiles | 권한 프로파일 조회·관리 | -p 프로파일 속성 관리 (나머지 미확인) | [U1] |
| auths | 사용자 권한(authorization) 조회 | -u 사용자, -t 설명, -S 저장소 | [U1] |
| pfexec | 프로파일 권한으로 명령 실행 | -P 추가 권한 지정 (나머지 미확인) | [U1] |
| pfsh / pfksh / roles / ppriv | 프로파일 셸, 역할 조회, 프로세스 권한 | ppriv: -e 권한 지정 실행, -s 권한 집합, -l 목록, -q 검사 | [U1] |
| user_attr / prof_attr / auth_attr / exec_attr | RBAC 설정 파일 (section 4/5) | 페이지 확인 실패 | 미확인 |

RBAC 개요: 11.4 권한 DB 설명은 `https://docs.oracle.com/cd/E37838_01/html/E61023/rbacref-6.html` (조사 에이전트 보고 기준, 본문 직접 확인 안 함).

### 1-4. 프로세스·시스템·성능

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ps | 프로세스 상태 출력 | -e 전체 프로세스, -f 전체 형식, -o 출력 형식, -p PID, -u 사용자 | [U1] |
| prstat | 활성 프로세스 통계 | -n 줄 수, -s 정렬 기준, -u 사용자, -c 누적 출력, -p PID | [U8] |
| pgrep | 조건에 맞는 PID 검색 | -f 전체 인자 매칭, -l 이름 출력, -n 최신, -o 최고(오래된), -P 부모 PID | [U1] |
| pkill | 조건에 맞는 프로세스에 신호 | -f, -n, -o, -P 부모 PID, -g 그룹 ID | [U1] |
| kill | 프로세스에 신호 전송 | -l 신호 목록, -s 신호 지정 | [U1] |
| pstack | 프로세스 스택 추적 | -F 강제, -n 간략, -r 레지스터, -v 상세 | [U1] |
| pargs | 인자·환경변수 출력 | -a 인자, -e 환경변수, -x 보조 벡터, -l 한 줄 | [U1] |
| pfiles | 열린 파일 정보 | -F 강제, -n 간략, -r 레지스터, -v 상세 | [U1] |
| pwdx | 프로세스 작업 디렉터리 | 미확인 | [U1] |
| ptree | 프로세스 트리 | -a 전체, -c 계약 정보, -z 영역 지정 | [U1] |
| pflags | 프로세스 플래그 | -F, -n, -r, -v | [U1] |
| pldd | 링크된 공유 라이브러리 | -F (나머지 미확인) | [U1] |
| pmap | 프로세스 주소 공간 | -x 상세, -A 주소 범위, -L lgroup, -S swap 예약량 | [U1] |
| nice | 우선순위 바꿔 실행 | -n 증분 | [U1] |
| timeout | 지정 시간 후 명령 종료 | -s 신호, -k 강제 종료 대기, --foreground | [U1] |
| nohup | SIGHUP 무시하고 실행 | 미확인 (요약 결과 신뢰 불가) | [U1] |
| time | 명령 실행 시간 측정 | -p POSIX 형식 | [U1] |
| uname | 시스템 정보 출력 | -a 전체, -s OS 이름, -r 릴리스, -n 노드 이름, -m 하드웨어 | [U1] |
| uptime | 가동 시간·실행 큐 | 미확인 | [U1] |
| isainfo | 명령어 집합 구조 정보 | -b 비트 수, -k 커널 ISA, -n 기본 ISA, -v 상세, -x 확장 | [U1] |
| psrinfo | 프로세서 정보 | -v 상세, -p 물리 프로세서 수, -s 온라인 상태, -t 트리 | [U8] |
| prtconf | 시스템 구성·장치 트리 | -v 상세, -p 펌웨어 트리, -D 드라이버명, -P 의사 장치, -d 벤더·장치 ID | [U8] |
| prtdiag | 시스템 구성·FRU 진단 | -v 상세, -l 로그 출력 | [U8] |
| sysdef | 시스템 장치·커널 설정 | -i kmem, -n 네임리스트, -h 호스트 ID, -d 장치 트리, -D 드라이버명 | [U8] |
| dmesg | 진단 메시지 출력 | 미확인 | [U8] |
| modinfo | 커널 모듈 정보 | -i 모듈 ID, -a 전체, -c 로드 상태, -o 필드, -p 기계 판독 | [U8] |
| modload / modunload | 커널 모듈 적재·해제 | 미조사 | 미조사 |
| kstat | 커널 통계 조회 | 미조사 | 미조사 |
| coreadm | 코어 파일 경로·옵션 관리 | -g 전역 패턴, -p 프로세스별 패턴, -e 옵션 켜기, -d 끄기, -G 내용 | [U8] |
| dumpadm | 크래시 덤프 설정 | -d 덤프 장치, -s 저장 경로, -n 자동 저장 끄기, -c 내용, -z 압축 | [U8] |
| savecore | 크래시 덤프 저장 | 미조사 | 미조사 |
| reboot | 시스템 재시작 | -f 빠른 재부팅, -d 크래시 덤프, -p 펌웨어 재부팅, -q 즉시, -n 동기화 생략 | [U8] |
| halt / shutdown / init / poweroff | 정지·재부팅·실행 수준 | 미조사 | 미조사 |
| vmstat | 가상 메모리·CPU 통계 | -w 와이드, -p 페이징 상세, -S swap, -i 인터럽트, -s 이벤트 총계 | [U8] |
| iostat | 디스크·CPU I/O 통계 | -x 확장, -n 설명형 이름, -c CPU, -d 처리량, -D 읽기/쓰기 사용률, -T 시간 | [U8] |
| mpstat | CPU별 통계 | -a 세트별 집계, -A 집계 기준, -f 필터, -k 정렬 키, -o 행 수 | [U8] |
| sar / cpustat / trapstat / lockstat / intrstat / plockstat / latencytop | 성능 세부 분석 | 미조사 | 미조사 |
| cron / crontab | 주기 작업 스케줄러 / 사용자 작업 관리 | crontab: -e 편집, -l 목록, -r 삭제 | [U1] |
| at / atq / atrm | 일회성 예약 작업 | 미조사 | 미조사 |
| logadm | 로그 로테이션 | -p 주기, -s 크기, -C 보관 수, -t 파일명 템플릿, -c 복사 후 비움 | [U8] |
| logger | syslog 메시지 기록 | 미조사 | 미조사 |

### 1-5. 패키지 (IPS `pkg` 중심, 구버전 포함)

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| pkg | IPS 패키지 관리자 | 전역: -n 시뮬레이션, -v 상세, -r 전 영역, --accept 라이선스 동의, --be-name BE 이름 | [U1] |
| pkg list | 설치된 패키지 목록 | -a 전체 후보, -H 헤더 생략, -v 상세 | [U1] |
| pkg info | 패키지 상세 정보 | -r 원격 정보 | [U1] |
| pkg install | 패키지 설치 | -n 시뮬레이션, --accept, --be-name | [U1] |
| pkg exact-install | 정확히 일치하도록 설치 | 미확인 | [U1] |
| pkg uninstall | 패키지 제거 | -n 시뮬레이션 | [U1] |
| pkg update | 패키지 업데이트 | -n 시뮬레이션, --be-name | [U1] |
| pkg search | 패키지 검색 | -r 원격, -l 로컬 | [U1] |
| pkg publisher | 게시자(저장소) 표시 | -P 기본 게시자 | [U1] |
| pkg set-publisher | 게시자 설정 | -g URI 추가, -G URI 제거, -O 원본 URI | [U1] |
| pkg refresh | 카탈로그 새로고침 | --full 전체 | [U1] |
| pkg verify | 설치 무결성 검증 | -v 상세 | [U1] |
| pkg fix | 손상 복구 | 미확인 | [U1] |
| pkg history | 작업 이력 | -H 헤더 생략, -l 상세 | [U1] |
| pkg contents | 패키지 내용 출력 | -r 원격, -m 매니페스트 | [U1] |
| pkg freeze / pkg unfreeze | 버전 고정·해제 | 미확인 | [U1] |
| pkg mediator | 미디에이터 표시·설정 | 미확인 | [U1] |
| pkg variant / pkg facet | 변형·패싯 표시 | 미확인 | [U1] |
| pkg image-create | 새 이미지(설치 루트) 생성 | -p 게시자, -f 강제 | [U1] |
| pkg property / pkg set-property | 이미지 속성 조회·설정 | 미확인 | [U1] |
| pkg revert | 이전 상태 복원 | 미확인 | [U1] |
| pkg avoid / pkg unavoid | 설치 회피 설정·해제 | 미확인 | [U1] |
| pkg change-variant | 변형 값 변경 | 미확인 | [U1] |
| pkg version | 버전 표시 | 미확인 | [U1] |
| pkgadd / pkginfo / pkgrm / pkgchk / pkgparam / pkgtrans / pkgmk / pkgproto / installf / pkgask | 구버전 SVR4 패키지 도구 | 미조사 | 미조사 |

### 1-6. 서비스 (SMF)

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| svcs | 서비스 상태 조회 (`svcs -x`는 문제 서비스 설명) | -a 전체, -x 문제 서비스, -v 상세, -L 로그 경로, -H 헤더 생략 | [U1] |
| svcadm | 서비스 제어 (enable, disable, restart, refresh, clear) | -v 상세, -s 동기 대기, -T 대기 제한, -r 의존성 포함, -t 임시 적용 | [U8] |
| svccfg | SMF 저장소 가져오기·수정 | -f 명령 파일, -s FMRI 대상, -v 상세, -n 검사만, -a 값 추출 | [U8] |
| svcprop | 서비스 속성 값 출력 | 미조사 | 미조사 |
| svcbundle | SMF 매니페스트 생성 | 미조사 | 미조사 |
| inetadm | inetd 서비스 조회·설정 | -l 속성 조회, -e 활성화, -d 비활성화, -m 속성 변경, -p 기본값 | [U8] |
| inetconv / svc.startd / svc.configd | 변환·SMF 데몬 | 미조사 | 미조사 |

### 1-7. 네트워크

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ipadm | IP 인터페이스·주소·TCP/IP 속성 관리 | -t 임시 적용, -p 속성 지정·출력, -m IPv4/IPv6, -o 출력 필드 (하위명령: show-addr, create-addr, show-if 등) | [U8] |
| dladm | 데이터 링크(NIC·VNIC·aggr) 관리 | show-link 링크 조회, show-phys 물리 링크, create-vnic VNIC, create-aggr 집계 | [U8] |
| ifconfig | 인터페이스 설정 (구식) | plumb 연결, addif 논리 IF, up/down 상태, mtu 설정 | [U8] |
| netstat | 소켓·경로·통계 | -a 모든 소켓, -n 숫자 주소, -r 라우팅 표, -s 프로토콜 통계, -i 인터페이스 | [U8] |
| route | 라우팅 테이블 조작 | -p 재부팅 후 유지, -n 숫자 출력, -f 게이트웨이 비움, -v 상세 | [U8] |
| routeadm | IP 포워딩·라우팅 설정 | -e 활성화, -d 비활성화, -u 즉시 적용, -p 설정 출력 | [U8] |
| snoop | 패킷 캡처·표시 | -d 데이터링크, -o 파일 저장, -i 파일 읽기, -c 캡처 개수 | [U8] |
| traceroute | 목적지까지 경로 추적 | -n 숫자 주소, -m 최대 홉, -q 프로브 수, -w 대기 시간 | [U8] |
| arp | ARP 테이블 표시·제어 | -a 전체, -s 추가, -d 삭제, -f 파일 등록 | [U8] |
| flowadm | 흐름 대역폭·우선순위 | add-flow 흐름 추가, set-flowprop maxbw 설정, show-flow 조회, -t 임시 | [U8] |
| dlstat / ipstat / ipqosconf | 링크 통계 / IP 통계 / IPQoS 설정 | ipqosconf: -a 설정 파일 적용, -l 조회, -f 초기화, -c 부팅 파일 저장 | [U8] |
| ipfilter (ipf, ipnat, ipfstat) | 방화벽 | 문서 확인 실패 (404) | 미확인 |
| ping / netadm / nwamcfg / netcfg | ping 및 네트워크 구성 | 문서 확인 실패 또는 미조사 | 미확인 |
| ssh | 보안 셸 원격 접속 | -p 포트, -l 사용자, -i 키 파일, -L 로컬 포워딩, -D SOCKS | [U1] |
| scp | ssh 기반 파일 복사 | -r 재귀, -P 포트, -i 개인키, -p 시간·권한 보존 | [U1] |
| nslookup / dig / host / telnet / ftp / wget / curl / nc / tcpdump | 네트워크 보조 도구 | 미조사 | 미조사 |

### 1-8. 디스크·파일시스템·ZFS

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| format | 디스크 파티션·유지보수 | -d 디스크 지정, -e 전문가 모드, -f 명령 파일, -L 레이블 | [U8] |
| fdisk | x86 MBR 파티션 관리 | -B 전체 사용, -F 파일 읽기, -W 파일 저장, -E EFI | [U8] |
| prtvtoc | 디스크 형상·파티션 출력 | -h 헤더 생략, -f 여유 공간, -s 요약 | [U8] |
| diskinfo | 디스크 정보 | 미확인 (본문 미확보) | 미확인 |
| cfgadm | 동적 재구성 연결 지점 | -l 상태 목록, -c 상태 변경, -t 검사, -f 강제 | [U8] |
| devfsadm | /dev 장치 링크 관리 | -C 잔여 링크 정리, -c 클래스, -i 드라이버, -n 노드 추가 안 함 | [U8] |
| devinfo / devprop | 장치 정보·속성 | devinfo: -i 기본 정보, -p 파티션. devprop: -n 장치 경로, -a 속성 나열, -v 이름=값 | [U8] |
| luxadm | 구식 FC 스토리지 관리 | -e 전문가, -v 상세, -r 오류 정보, -F 강제 | [U8] |
| fsck | 파일시스템 검사·복구 | -F 종류, -m 마운트 점검, -n 모두 아니오, -y 모두 예 | [U8] |
| newfs / mkfs | UFS 생성 | newfs: -N 미리보기, -v 상세, -m 여유 비율. mkfs: -F 종류, -V 실행 없이 출력 | [U8] |
| mount | 파일시스템 마운트 | -F 종류, -a 병렬, -o 옵션, -r 읽기 전용, -O 덮어쓰기 | [U8] |
| umount | 마운트 해제 | -F 종류, -f 강제, -a 일괄 | [U8] |
| mountall / umountall | 일괄 마운트·해제 | mountall: -l 로컬, -r 원격, -n 미리보기. umountall: -k 프로세스 종료, -h 호스트, -r 원격 | [U8] |
| df | 파일시스템 남은 공간 | -k 킬로바이트, -h 가독형(1024 기준), -P 512바이트 블록, -F 유형, -e 여유 inode | [U8] |
| fsstat | 파일시스템별 커널 작업 통계 | -F 전체, -f 작업별, -i I/O 활동 | [U8] |
| swap | 스왑 영역 관리 | -a 추가, -d 삭제, -l 목록, -s 사용량 | [U8] |
| growfs | UFS 확장 | -M 마운트 지점, -s 섹터 수 | [U8] |
| lockfs | UFS 잠금 | -w 쓰기 잠금, -u 해제, -f 플러시, -a 전체 | [U8] |
| ufsdump / ufsrestore | UFS 증분 덤프·복원 | 0~9 덤프 레벨, f 대상, u 기록 갱신. ufsrestore: x 추출, r 전체 복원, t 목차 | [U8] |
| tunefs | UFS 튜닝 | -a 연속 블록, -m 최소 여유, -o 공간·시간 | [U8] |
| fstyp | 파일시스템 유형 판별 | -a 전체 속성, -v 상세 | [U8] |
| zpool list | 풀 목록·용량 | -H 스크립트용, -o 속성, -T 시간 | [U8] |
| zpool status | 풀·장치 상태 | -x 오류 풀만, -v 데이터 오류, -S 섹션, -T 시간, -l | [U8] |
| zpool create | 풀 생성 | -f 강제, -n 미리보기, -m 마운트 지점, -o 속성, -O 파일시스템 속성 | [U8] |
| zpool import / export | 풀 가져오기·분리 | import: -d 검색 경로, -f 강제, -a 모두, -D 삭제된 풀. export: -f 강제 | [U8] |
| zpool add / replace / attach / detach | vdev 추가·장치 교체·미러 확장·분리 | add: -f, -n 미리보기, -o. replace: -f | [U8] |
| zpool scrub | 무결성 검사 | -s 중지 | [U8] |
| zpool set / get | 풀 속성 | set: property=value 형식. get: -H, -o 필드 | [U8] |
| zpool iostat | 풀·장치별 I/O | -v 장치별, -T 시간, -l 위치 | [U8] |
| zpool history | 명령 이력 | -i 내부 이벤트, -l 상세 | [U8] |
| zpool online / offline / clear / remove / split / upgrade / reguid / monitor | 기타 풀 관리 | 각 하위명령 세부 옵션 미확인 | [U8] |
| zfs list | 데이터셋 목록 | -r 재귀, -H 스크립트용, -o 필드, -t 종류, -d 깊이 | [U8] |
| zfs create | 파일시스템·볼륨 생성 | -p 상위 자동 생성, -o 속성, -V 볼륨 크기 | [U8] |
| zfs destroy | 데이터셋·스냅샷 삭제 | -r 자식 재귀, -R 종속 포함, -f 강제 언마운트, -d 지연 | [U8] |
| zfs set / get | 속성 설정·조회 | set: property=value. get: -r 재귀, -H, -p 정확한 값, -s 출처 | [U8] |
| zfs snapshot | 읽기 전용 스냅샷 | -r 재귀 | [U8] |
| zfs rollback | 스냅샷으로 되돌리기 | -r 최근 스냅샷 삭제, -R 클론 포함, -f 강제 | [U8] |
| zfs clone | 스냅샷으로 쓰기 가능 복제 | -p 상위 생성, -o 속성 | [U8] |
| zfs promote | 클론·원본 의존 역전 | 옵션 없음 (인자: 클론) | [U8] |
| zfs send | 스냅샷 스트림 생성 | -R 복제, -i/-I 증분, -n 실행 없이, -w 암호화 원본 상태 | [U8] |
| zfs receive | 스트림 수신·복원 | -F 롤백 후 수신, -u 마운트 안 함, -d 경로명, -n | [U8] |
| zfs mount | 마운트 | -a 전체, -o 옵션, -v 상세 | [U8] |
| zfs allow | 권한 위임 | 미확인 (문법만 확인) | [U8] |
| zfs rename | 이름·위치 변경 | -p 상위 생성, -r 스냅샷 재귀 | [U8] |
| zfs bookmark | 북마크 | 페이지 항목 확인 실패 | 미확인 |
| zdb | ZFS 진단 디버거 | Oracle 지원 엔지니어 지시 하에 사용 (옵션 미확인) | [U8] |
| beadm list | 부트 환경(BE) 목록·상세 | -a 전체, -d 하위 데이터셋, -s 스냅샷, -H 파싱용, -o 필드 | [U8] |
| beadm create / destroy / activate / mount / unmount / rename | BE 생성·삭제·다음 부팅 지정·마운트·해제·이름 변경 | create: -a 활성화, -d 설명, -e 기존 BE 복제. destroy: -f 강제, -F 확인 없이, -O 고아 BE. mount: -b 부트 풀 포함. unmount: -f | [U8] |
| bootadm | 부트 아카이브·GRUB 메뉴 | -f 강제, -v 상세, -R 대체 루트, -P 부트 풀 | [U8] |
| installadm | 네트워크 자동 설치 서비스 | -n 서비스명, -d 이미지 경로, -M 매니페스트, -y | [U8] |
| fwflash | 펌웨어 조회·기록 | -l 목록, -f 이미지, -d 장치, -y 확인 생략 | [U8] |

### 1-9. 장애 관리 (FMA)

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| fmadm faulty | 결함 리소스 목록 | -a 비활성 포함, -f FRU 정보, -s 한 줄 요약 | [U8] |
| fmadm repaired | 수리 완료 알림 | 인자: FMRI 또는 label (`repair` 하위명령은 페이지에 없음) | [U8] |
| fmadm config | fmd 구성·모듈 정보 | 미확인 | [U8] |
| fmdump | 결함 관리 로그 조회 | -e 에러 로그, -f 실시간, -V 상세, -c 클래스, -u UUID | [U8] |
| fmstat | fmd 모듈 통계 | -m 모듈, -t 전송 통계, -s SERD, -z 0값 생략 | [U8] |
| fmd | 결함 관리 데몬 | -f 설정 파일, -R 루트 디렉터리, -V 버전 | [U8] |
| prtfru / fmadm list-faulty | 페이지 확인 실패 (list-fault 등은 있음) | 미확인 | 미확인 |

### 1-10. 가상화 (Zones, LDOM)

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| zoneadm list | 존 목록·상태 | -c 구성 존, -v 상세, -p 기계 판독 (`zoneadm list -cv`의 -c는 구성된 모든 존) | [U8] |
| zoneadm boot / halt | 존 부팅·정지 | boot: -s 단일 사용자, -w 쓰기 가능 루트, -R 중단 무시. halt 옵션 미확인 | [U8] |
| zoneadm install / attach / detach / clone | 존 설치·연결·분리·복제 | install: -a 아카이브, -m AI 매니페스트, -c 프로파일. attach: -n 검증, -u 패키지 업데이트, -F 강제. detach: -n 매니페스트 생성 | [U8] |
| zonecfg create / set / add / info / commit / export | 존 구성 | create: -b 빈 구성, -t 템플릿, -a 아카이브, -F 덮어쓰기. info: -a 전체, -i 식별자 포함. commit: -n 드라이런. export: -f 파일, -r 재가져오기 | [U8] |
| zlogin | 존 접속 | -C 콘솔, -l 사용자, -e 이스케이프 문자 | [U1] |
| zoneadmd / zonestatd | 존 관리·자원 모니터링 데몬 | 미확인 | [U8] |
| zonename | 현재 존 이름 출력 | 미확인 (페이지 확인 실패) | 미확인 |
| virtinfo | 가상 환경 정보 | -c 클래스, -o 필드, -H 스크립트용, -p 파싱용 | [U8] |
| ldm | Oracle VM Server for SPARC 명령 | Solaris 11.4 man page 세트에 없음 (별도 문서) | 문서 없음 |

### 1-11. 보안·감사

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| auditconfig | 감사 매개변수 조회·설정 | -getpolicy 정책, -setpolicy, -getcond 상태, -setclass | [U8] |
| auditd | 감사 데몬 | 미확인 | [U8] |
| auditreduce | 감사 기록 병합·선택 | -d 날짜, -u 사용자, -c 클래스, -O 출력 파일 | [U8] |
| praudit | 감사 기록 출력 | -a 전체, -c 클래스, -i ID, -h HTML | [U1] |
| auditrecord | 감사 레코드 형식 | -a 전체, -c 클래스, -e 이벤트, -i ID | [U8] |
| audit | 감사 서비스 시작·종료 | -s 시작, -n 새 파일, -t 종료, -v 설정 검증 | [U8] |
| bart | 파일 매니페스트 생성·비교 | create: -n 체크섬 생략, -R 루트, -r 규칙 파일. compare: -i 무시 속성, -p 기계 판독 | [U8] |
| ppriv | 프로세스 권한 조회·변경 | -e 권한 지정 실행, -s 권한 집합, -l 목록, -q 검사 | [U1] |
| privs | 권한 목록 | 미조사 | 미조사 |
| ipsecconf | 전역 IPsec 정책 | -a 파일 추가, -l 목록, -d 삭제, -F 전체 삭제, -c 검사 | [U8] |
| ikeadm | IKE 매개변수·상태 | -n 이름 변환 안 함, -p 키 값 금지, -v 버전 | [U8] |
| cryptoadm | 암호화 프레임워크 관리 | -m 메커니즘, -p 정책, -v 상세, provider= | [U8] |
| smbios | SMBIOS 정보 | -s 요약, -x 16진수, -i ID, -w 파일 저장 | [U8] |
| eeprom | EEPROM·UEFI 변수 | -f 장치, -u UEFI 접근, -x 16진수, -d 삭제 | [U8] |
| zstreamdump | zfs send 스트림 분석 | -C 체크섬 생략, -v 헤더 | [U8] |

### 1-12. 쉘 및 기타

| 이름 | 한 줄 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ksh93 | Korn 셸 (11.4 기본 사용자 쉘 계열) | 옵션 의미 미확인 (본문 뒷부분 미확인) | [U1] |
| sh | Bourne 계열 표준 셸 | 옵션 의미 미확인 | [U1] |
| bash / zsh / csh / rksh | 기타 셸 | 미조사 | 미조사 |
| man | 매뉴얼 보기 | 미조사 | 미조사 |
| which / type / alias / history | 명령 위치·쉘 내장 확인 | 미조사 | 미조사 |
| sleep / watch / timeout | 지연·반복 실행·시간 제한 | timeout은 위 1-4 참고 | 미조사 |
| less / column / rev / fold / expand / unexpand / nl / pr | 출력 보조 유틸리티 | 미조사 | 미조사 |

---

## 2. 자주 쓰는 25개 명령 출력 예시

주의: 출처 확인된 출력은 URL을 붙였다. 나머지는 형식 예시이며 "미확인"이다. 실제 장비 출력과 다를 수 있다.

**2-1. beadm list (출처 확인)**
출처: https://docs.oracle.com/cd/E88353_01/html/E72487/beadm-8.html (EXAMPLES, Example 14)
```
BE Name      Flags Mountpoint Space   Policy      Created
-----------  ----- ---------- ------- ----------- ----------------
11.4.15.4.0  -     -          1.83G   auto,static 2019-10-02 02:37
11.4.16.4.0  N     /          211.10M auto,static 2019-11-04 02:21
11.4.17.4.0  R     -          8.08G   auto,static 2019-12-17 02:40
app-upgrade  -     -          58.33M  static      2019-11-11 14:38
```

**2-2. zoneadm list -p (출처 확인, -cv 출력은 미확인)**
출처: https://docs.oracle.com/cd/E88353_01/html/E72487/zoneadm-8.html (-p 옵션 설명 중 예시)
```
# zoneadm -z myzone list -p
-:myzone:incomplete:::::-::no-config:
```

**2-3. zfs list (미확인 형식 예시)**
```
NAME                    USED  AVAIL  REFER  MOUNTPOINT
rpool                  12.3G  50.1G    97K  /rpool
rpool/ROOT             5.1G  50.1G    31K  legacy
rpool/ROOT/solaris     5.1G  50.1G  5.1G   /
```

**2-4. zpool list (미확인 형식 예시)**
```
NAME    SIZE  ALLOC   FREE  CAP  DEDUP    HEALTH  ALTROOT
rpool  59.5G  12.3G  47.2G   20%  1.00x    ONLINE  -
```

**2-5. zpool status (미확인 형식 예시)**
```
  pool: rpool
 state: ONLINE
config:

        NAME        STATE     READ WRITE CKSUM
        rpool       ONLINE       0     0     0
          c1t0d0s0  ONLINE       0     0     0

errors: No known data errors
```

**2-6. svcs -a | head (미확인 형식 예시)**
```
STATE          STIME    FMRI
legacy_run     Dec_01   lrc:/etc/rc2_d/S20sysetup
online         Dec_01   svc:/system/svc/restarter:default
online         Dec_01   svc:/network/physical:default
```

**2-7. svcs -xv (미확인 형식 예시)**
```
svc:/network/http:apache24 (Apache HTTP Server 2.4)
 State: maintenance since December 10, 2026 09:12:33 AM KST
Reason: Stop command was executed.
```
(svcs -x 의 synopsis `svcs -x [-v] [-L] [FMRI]...`는 확인함, 출처 https://docs.oracle.com/cd/E86824_01/html/E54763/svcs-1.html)

**2-8. uname -a (미확인 형식 예시)**
```
SunOS host01 5.11 11.4.42.0.0.151.0 sun4v sparc sun4v
```

**2-9. cat /etc/release (미확인 형식 예시)**
```
                             Oracle Solaris 11.4 SPARC
  Copyright (c) 1983, 2026, Oracle and/or its affiliates.  All rights reserved.
                            Assembled 2026-08-01
```

**2-10. pkg list (미확인 형식 예시)**
```
NAME (PUBLISHER)                                  VERSION                    STATE      UPDATE REQUIRED
entire                                            11.4-11.4.42.0.0.151.0     installed  -
library/libc                                      0.5.11-11.4.42.0.0.151.0   installed  -
```

**2-11. pkg publisher (미확인 형식 예시)**
```
PUBLISHER                   TYPE     STATUS   P LOCATION
solaris                     origin   online   F https://pkg.oracle.com/solaris/support/
```

**2-12. df -h (미확인 형식 예시)**
```
Filesystem             Size   Used  Available Capacity  Mounted on
rpool/ROOT/solaris      50G   5.1G       45G    11%    /
/devices                 0K     0K        0K     0%    /devices
```

**2-13. prtconf | head (미확인 형식 예시)**
```
System Configuration:  Oracle Corporation  sun4v
Memory size: 16384 Megabytes
System Peripherals (Software Nodes):

SUNW,SPARC-Enterprise-T5120
    ...
```

**2-14. psrinfo -v (미확인 형식 예시)**
```
Status of virtual processor 0 as of: 12/16/2026 10:00:00
  on-line since 12/01/2026 09:00:00.
  The sparcv9 processor operates at 1165 MHz,
        and has a sparcv9 floating point processor.
```

**2-15. ifconfig -a (미확인 형식 예시, ifconfig는 구식 명령)**
```
lo0: flags=2001000849<UP,LOOPBACK,RUNNING,MULTICAST,IPv4,VIRTUAL> mtu 8232 index 1
        inet 127.0.0.1 netmask ff000000
net0: flags=1004843<UP,BROADCAST,RUNNING,MULTICAST,DHCP,IPv4> mtu 1500 index 2
        inet 192.168.10.21 netmask ffffff00 broadcast 192.168.10.255
```

**2-16. ipadm show-addr (미확인 형식 예시)**
```
ADDROBJ           TYPE     STATE        ADDR
lo0/v4            static   ok           127.0.0.1/8
net0/v4           static   ok           192.168.10.21/24
lo0/v6            static   ok           ::1/128
```

**2-17. dladm show-link (미확인 형식 예시)**
```
LINK        CLASS     MTU    STATE    OVER
net0        phys      1500   up       --
net1        phys      1500   unknown  --
```

**2-18. netstat -rn (미확인 형식 예시)**
```
Routing Table: IPv4
  Destination           Gateway           Flags  Ref     Use     Interface
-------------------- -------------------- ----- ----- ---------- ---------
default              192.168.10.1         UG        1         12 net0
192.168.10.0         192.168.10.21        U         1          8 net0
127.0.0.1            127.0.0.1            UH        2         44 lo0
```

**2-19. prstat (미확인 형식 예시)**
```
   PID USERNAME  SIZE   RSS STATE  PRI NICE      TIME  CPU PROCESS/NLWP
  1234 root     8512K 6200K cpu0    59    0   0:00.01 0.1% prstat/1
   512 root       25M   18M sleep   59    0   0:01.20 0.0% svc.configd/16

Total: 80 processes, 240 lwps, load averages: 0.05, 0.03, 0.01
```

**2-20. vmstat 1 3 (미확인 형식 예시)**
```
 kthr      memory            page            disk          faults      cpu
 r b w   swap  free  re  mf pi po fr de sr ...   in   sy   cs us sy id
 0 0 0 4123456 2987654 2 110 0 0 0 0 0 ...  310  412  198  1  1 98
```

**2-21. zoneadm list -cv (미확인 형식 예시)**
```
  ID NAME             STATUS      PATH                         BRAND    IP
   0 global           running     /                            solaris  shared
   - zone1            installed   /system/zones/zone1          solaris  excl
```

**2-22. ls -l (미확인 형식 예시, ACL 표시 '+'는 출처 확인)**
출처: https://docs.oracle.com/cd/E86824_01/html/E54763/ls-1.html (ls 설명. 권한 칸 뒤 '+'는 비자명 ACL 표시로 기술됨)
```
-rw-r--r--+  1 kim      staff      1024 Dec 16 10:00 notes.txt
drwxr-xr-x   2 root     sys         512 Dec 10 09:12 conf
```

**2-23. id (미확인 형식 예시)**
```
uid=1001(kim) gid=10(staff) groups=10(staff),14(sysadmin)
```

**2-24. ps -ef (미확인 형식 예시)**
```
     UID   PID  PPID   C    STIME TTY         TIME CMD
    root     1     0   0 Dec 01 ?           0:03 /sbin/init
    root   412     1   0 Dec 01 ?           0:00 /usr/lib/saf/ttymon
```

**2-25. iostat -xn (미확인 형식 예시)**
```
                    extended device statistics
    r/s    w/s   kr/s   kw/s wait actv wsvc_t asvc_t  %w  %b device
    0.3    1.2    4.1   12.3  0.0  0.0    0.0    0.5   0   0 c1t0d0
```

**2-26. mpstat (미확인 형식 예시, 25번째 항목은 2-25 iostat로 두고 mpstat 추가 표기)**
```
CPU minf mjf xcal  intr ithr  csw icsw migr smtx  srw syscl  usr sys  wt idl
  0    0   0    3   412  300   90    0    0    0    0    120    1   1   0  98
```

---

## 3. Linux와 다른 점

| 항목 | Linux | Solaris 11.4 | 출처 |
|---|---|---|---|
| 네트워크 설정 | `ip addr`, `nmcli` | `ipadm` (영구 설정), `ifconfig`는 구식이며 ipadm으로 대체됨 | [U8] ifconfig-8 설명 확인 |
| 디스크 사용량 | `df -h` 기본 1024 단위 | `df -k`는 킬로바이트, `-h` 가독형(1024 기준), `-P`는 512바이트 블록 | [U8] df-8 (에이전트 보고 기준) |
| ls -l 권한 칸 | ACL 표시 없음 (getfacl 필요) | 권한 뒤 `+` 표시는 비자명 ACL이 있다는 뜻 | [U1] ls-1 |
| 파일 ACL 관리 | `setfacl` 옵션 체계 다름 | `chmod A+`, `A=` 등 NFSv4 스타일 ACL, `getfacl/setfacl` 병행 | [U1] chmod-1 |
| 루트 계정 | 직접 로그인·sudo | root는 역할(role)이며 `su`/`pfexec`로 전환. 역할 할당은 `usermod -R` | [U8] usermod-8 / rbacref 참고 (본문 미확인) |
| 프로세스 목록 | `ps aux` 흔함 | `ps -ef` 표준 (Solaris ps 옵션은 `-e`, `-f`, `-o`), BSD식 `aux`는 미확인 | [U1] ps-1 (에이전트 보고) |
| 서비스 관리 | systemd `systemctl` | SMF: `svcs`, `svcadm`, `svccfg`, `svcprop` | [U8] svcadm-8 / svccfg-8 |
| 패키지 관리 | `apt`, `dnf`, `yum` | IPS `pkg install/update/publisher` (구버전 pkgadd) | [U1] pkg-1 |
| 파일시스템 | ext4, xfs | ZFS 기본 (`zpool`, `zfs`), UFS 레거시 (`newfs`, `fsck`) | [U8] zpool-8, zfs-8 |
| 프롬프트 형식 | `user@host:~$` | 미확인 (기본 프롬프트 형식은 문서 확인 안 함) | 미확인 |
| 부트 환경 | GRUB 단일 | BE (`beadm list`), 부트 환경 전환 | [U8] beadm-8 |
| 가상화 | KVM, LXC | Zones (`zoneadm`, `zonecfg`, `zlogin`) | [U8] zoneadm-8 |
| ls 장치명 | `/dev/sda` | `c1t0d0s0` 형식 | 미확인 |

---

## 4. 조사 한계 및 미조사 목록

- 확인 실패 (문서 404 또는 본문 미확보): ping, ipf/ipfilter 계열, ipfstat, ipnat, netadm, nwamcfg, diskinfo, prtfru, zonename (section 1), user_attr/prof_attr/auth_attr/exec_attr, zfs bookmark, fmadm list-faulty, ldm (Solaris 11.4 man 세트에 없음).
- 미조사 (시간·길이 제한): 1-1 ~ 1-12 표의 "미조사" 표시 항목 전체, 구버전 pkg 도구, 네트워크 보조 도구(nslookup, dig, curl 등), 셸 보조 유틸리티.
- 옵션 설명은 WebFetch 요약 기반이며, 긴 man page의 뒷부분은 일부 읽지 않았다. 중요 명령은 `man <이름>`으로 대조할 것.
- 자주 쓰는 25개 중 출처가 확인된 출력은 beadm list 한 건뿐이다. 나머지는 형식 예시이며 실제 출력과 다를 수 있다.
