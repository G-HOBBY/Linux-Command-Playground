# IBM AIX 7.3 명령어 조사

- 대상: IBM AIX 7.3 (IBM Power), 기준일 2026-12-16
- 출처 표기
  - [확인]: IBM 문서 페이지 본문을 직접 읽어 확인한 항목
  - [목차]: IBM 7.3 문서 목차 페이지에 이름이 있는 것만 확인한 항목 (옵션 미확인)
  - [검색]: 검색 결과 요약에만 있고 원문을 열지 않은 항목
  - [기억]: 출처 미확인. 일반 UNIX/AIX 지식에서 옮긴 항목. 옵션과 존재 여부를 실기나 `man`으로 확인해야 함
- 확인한 IBM 페이지 URL 형식
  - 명령 페이지: `https://www.ibm.com/docs/en/aix/7.3?topic=<글자>-<명령>-command` (예: `topic=p-ps-command`)
  - df: `https://www.ibm.com/docs/ssw_aix_73/d_commands/df.html`
  - 목차: `https://www.ibm.com/docs/en/aix/7.3?topic=reference-commands`
- 이 파일의 명령 목록은 조사 시점에 원문을 전부 읽은 것이 아니다. 확인 칸이 [기억]인 항목은 IBM 페이지 대조가 끝나지 않았다.

---

## 1. 카테고리별 명령 목록

표 형식: `명령 | 한 줄 설명 | 자주 쓰는 옵션 | 출처`

### 1-1. 파일·디렉터리

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ls | 디렉터리 목록 | -l, -a, -R, -d, -i | [기억] |
| cp | 파일·디렉터리 복사 | -r, -p, -i, -f | [기억] |
| mv | 이동·이름 변경 | -i, -f | [기억] |
| rm | 파일 삭제 | -r, -f, -i | [기억] |
| mkdir | 디렉터리 생성 | -p, -m | [기억] |
| rmdir | 빈 디렉터리 삭제 | -p | [기억] |
| ln | 링크 생성 | -s, -f | [기억] |
| chmod | 권한 변경 | -R, 숫자 모드, 기호 모드 | [기억] |
| chown | 소유자 변경 | -R | [기억] |
| chgrp | 그룹 변경 | -R | [기억] |
| touch | 시각 갱신 또는 빈 파일 생성 | -t, -a, -m | [기억] |
| du | 디렉터리 사용량 | -s, -k, -m, -a | [기억] |
| find | 파일 검색 | -name, -type, -mtime, -exec, -ls | [기억] |
| file | 파일 종류 판별 | -L, -b | [기억] |
| pwd | 현재 경로 출력 | -P, -L | [기억] |
| dd | 블록 단위 복사 | if=, of=, bs=, count= | [기억] |
| umask | 새 파일 기본 권한 설정 | -S | [기억] |
| cksum | CRC 체크섬 계산 | (파일 인자) | [기억] |

### 1-2. 텍스트 처리

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| grep | 패턴 검색 | -i, -v, -n, -r, -c, -E, -w | [기억] |
| egrep, fgrep | 확장 정규식 검색, 고정 문자열 검색 | -i, -n, -c | [기억] |
| sed | 스트림 편집 | -e, -n, -f, s/// 치환 | [기억] |
| awk | 필드 단위 패턴 처리 | -F, -f, -v | [기억] |
| sort | 정렬 | -n, -r, -k, -t, -u | [기억] |
| uniq | 인접 중복 제거 | -c, -d, -u | [기억] |
| cut | 필드·문자 추출 | -d, -f, -c | [기억] |
| paste | 여러 파일 열 결합 | -d, -s | [기억] |
| join | 공통 키로 두 파일 결합 | -1, -2, -t | [기억] |
| tr | 문자 변환·삭제 | -d, -s, -c | [기억] |
| wc | 줄·단어·바이트 수 | -l, -w, -c, -m | [기억] |
| head | 앞부분 출력 | -n, -c | [기억] |
| tail | 뒷부분 출력 | -n, -f, -c | [기억] |
| diff | 두 파일 차이 | -u, -r, -b, -i | [기억] |
| cmp | 바이트 단위 비교 | -s, -l | [기억] |
| more, pg | 페이지 단위 보기 | 공백·q 키 조작 | [기억] |
| vi | 텍스트 편집기 | -R, +번호 | [기억] |
| iconv | 문자셋 변환 | -f, -t, -c | [기억] |
| tee | 표준 입력을 파일과 화면으로 분기 | -a | [기억] |
| xargs | 입력을 인자로 전달 | -n, -I, -p | [기억] |

### 1-3. 권한·사용자

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| mkuser | 사용자 생성 | -a(관리자 계정), -R(I&A 로드 모듈), `속성=값` | [확인] `topic=m-mkuser-command` |
| chuser | 사용자 속성 변경 | `속성=값`, -R | [목차] 속성 목록은 chuser 참조 (IBM 문서 안내) |
| lsuser | 사용자 속성 조회 | -a 목록, -f(스탠자), -c(콜론), -C, ALL | [확인] `topic=l-lsuser-command` |
| rmuser | 사용자 삭제 | -p | [기억] (-p 의미 미확인) |
| chsh | 로그인 쉘 변경 | 쉘 경로 지정 | [기억] |
| passwd | 암호 변경 | 사용자명 | [기억] |
| pwdadm | 암호 관리 | -q, -c | [기억] |
| pwdck | /etc/passwd 암호 항목 검사 | -y, -n | [기억] |
| usrck | 사용자 속성 검사 | -p, -t, -y, -n | [기억] |
| grpck | 그룹 정의 검사 | -y, -n | [기억] |
| mkgroup | 그룹 생성 | -a, `id=` | [기억] |
| chgroup | 그룹 속성 변경 | `속성=값` | [기억] |
| lsgroup | 그룹 조회 | -a 목록, -f, ALL | [기억] |
| rmgroup | 그룹 삭제 | (그룹명) | [기억] |
| id | 사용자·그룹 ID 출력 | -u, -g, -G, -n | [기억] |
| groups | 소속 그룹 출력 | (사용자명) | [기억] |
| whoami | 현재 사용자명 | 없음 | [기억] |
| su | 사용자 전환 | -, -l | [기억] |
| newgrp | 그룹 전환 | (그룹명) | [기억] |
| smitty | 텍스트 기반 관리 메뉴 (SMIT) | fast path 인자 (예: `smitty mkuser`) | [목차] smit 항목 존재 |

### 1-4. 프로세스·시스템

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ps | 프로세스 상태 | -e, -f, -ef, -o, -u, -p, -l, -m | [확인] `topic=p-ps-command` |
| topas | 실시간 성능 모니터 (curses) | -C(교차 파티션), -L(LPAR), -M(메모리 토폴로지), -P(프로세스), -i 간격 | [확인] `topic=t-topas-command` |
| nmon | 성능 모니터 (대화형, 파일 저장) | -f(파일 저장), -s(간격), -c(횟수) | [기억] 설치 여부 미확인 |
| vmstat | 메모리·CPU·I/O 통계 | -f, -s, -v, -i, -I, -w, -t, -l, -h | [확인] `topic=v-vmstat-command` |
| iostat | 디스크·터미널 I/O 통계 | 간격 횟수, -d, -t, -a | [기억] |
| sar | 성능 수집·출력 | -u, -P ALL, -d, -q, 간격 횟수 | [기억] |
| oslevel | 설치된 AIX 레벨 | -s(SP), -r(TL), -q, -l, -g | [확인] `topic=o-oslevel-command` |
| prtconf | 시스템 구성 정보 | -c, -k, -L, -m, -s, -v | [확인] `topic=p-prtconf-command` |
| lsattr | 장치 속성 조회 | -E, -D, -R, -H, -F, -a, -O, -l | [확인] `topic=l-lsattr-command` |
| lscfg | 하드웨어 VPD 조회 | -v, -p, -l 장치명 | [기억] |
| bootinfo | 부트 장치·크기 정보 | -b, -c, -f, -K, -p, -r, -s, -T, -y | [기억] 7.3 페이지 404, 원문 미확인 |
| uname | 시스템 식별자 | -a, -m, -M, -L, -n, -p, -r, -u, -v | [확인] `topic=u-uname-command` |
| errpt | 오류 로그 보고 | -a, -A, -d, -s, -e, -J, -K, -T, -S, -g | [확인] `topic=e-errpt-command` |
| alog | 시스템 로그(binary) 조회 | -t 로그 타입, -o, -f | [기억] |
| svmon | 메모리 사용 상세 | -G, -P pid, -U user, -C 명령 | [기억] |
| trace, trcrpt | 트레이스 기록, 트레이스 출력 | -a, -j 훅ID, -o | [기억] |
| tprof | CPU 프로파일링 | -x sleep, -p | [기억] |
| kill | 신호 전송 | -9, -15, -l | [기억] |
| nice, renice | 우선순위 설정 | -n, -p, -u | [기억] |
| shutdown | 시스템 종료·재부팅 | -F, -r, -m | [목차] |
| date | 날짜·시각 설정·출력 | MMDDhhmm, +형식 | [목차] |
| setclock | 하드웨어 시계 설정 | (시각 인자) | [목차] |
| who | 접속자·부팅 시각 | -b, -r, -a | [기억] |
| time | 명령 실행 시간 측정 | 없음 | [기억] |
| fuser | 파일을 쓰는 프로세스 | -u, -k | [기억] |
| proctree | 프로세스 트리 | pid | [기억] |
| procfiles | 프로세스 열린 파일 | pid | [기억] |
| truss | 시스템 콜 추적 | -p, -c, -o | [기억] |
| filemon | 파일 I/O 모니터 | -O, -o | [기억] |
| lsps | 페이징 공간 조회 | -a, -s, -t | [기억] |
| bindprocessor | 프로세스 CPU 바인딩 | -q, -b, -u | [기억] |
| sysdumpdev | 덤프 장치 설정 | -l, -e | [기억] |

### 1-5. 소프트웨어

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| installp | 설치·업데이트·제거·커밋 | -a, -c, -u, -r, -l, -L, -d, -q, -C | [확인] `topic=i-installp-command` |
| lslpp | 설치된 fileset 조회 | -l, -L, -h, -f, -w, -c, -p, -a, -O | [확인] `topic=l-lslpp-command` |
| instfix | APAR·수정 적용 여부 확인 | -i, -k APAR, -ik, -a | [목차] (옵션 미확인) |
| geninstall | 설치 통합 명령 (RPM 포함) | (옵션 미확인) | [목차] |
| emgr | 임시 수정(interim fix) 관리 | -l, -i, -r, -X | [목차] (옵션 미확인) |
| epkg | 임시 수정 패키지 생성 | (옵션 미확인) | [목차] |
| nim | NIM 서버·클라이언트 작업 | -o define, -o showres | [기억] |
| lsnim | NIM 객체 조회 | -l, -t | [기억] |
| nimdef | NIM 정의 | (옵션 미확인) | [목차] |
| installios | NIM으로 설치 이미지 설치 | (옵션 미확인) | [목차] |
| mkcd | 설치 CD 이미지 생성 | (옵션 미확인) | [목차] |
| suma | 서비스 업데이트 관리 | -c, -a Action= | [기억] |
| install_all_updates | 업데이트 일괄 설치 | -d, -x | [기억] |
| updtvpkg | RPM 가상 패키지 DB 갱신 (Toolbox) | 없음 | [검색] |
| rpm | RPM 패키지 관리 | -qa, -qi, -ql, -i, -e, -U | [기억] |
| dnf | AIX Toolbox 패키지 관리 (7.3에서 권장) | install, update, search, list | [검색] IBM 지원 페이지 요약 |
| yum | 7.3에서 미지원 (YUM은 32비트 rpm 전용) | - | [검색] |
| bosboot | 부트 이미지 생성 | -a, -d | [기억] |
| bootlist | 부트 장치 순서 | -m normal -o, -o | [기억] |

### 1-6. 서비스 (SRC, inittab, cron)

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| lssrc | 서브시스템 상태 | -a, -s, -g, -l, -p, -S, -t | [확인] `topic=l-lssrc-command` (-O는 원문에 없음) |
| startsrc | 서브시스템 시작 | -s, -g, -a, -e | [기억] |
| stopsrc | 서브시스템 중지 | -s, -g, -f, -c | [기억] |
| refresh | 서브시스템 설정 재로드 | -s | [기억] |
| mkssys | SRC 서브시스템 등록 | -s, -p, -u, -a, -n | [기억] |
| chssys | 서브시스템 정의 변경 | -s, -a, -p | [기억] |
| rmssys | 서브시스템 정의 삭제 | -s | [기억] |
| lsitab | inittab 항목 조회 | 항목 id | [기억] |
| mkitab | inittab 항목 추가 | `'id:level:action:command'` | [기억] |
| chitab | inittab 항목 변경 | - | [기억] |
| rmitab | inittab 항목 삭제 | 항목 id | [기억] |
| init, telinit | 런레벨 전환 | 런레벨 번호 | [기억] |
| cron | 주기 실행 데몬 | (데몬) | [목차] |
| crontab | 사용자 cron 테이블 편집 | -l, -e, -r | [기억] |

### 1-7. 네트워크

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| ifconfig | IP 인터페이스 조회·설정 (재부팅 시 소실) | -a, -l, -u, -d | [확인] `topic=i-ifconfig-command` |
| lsdev | 장치 목록 (예: 네트워크 인터페이스) | -C, -P, -c, -S, -s, -t, -H, -F | [확인] `topic=l-lsdev-command` |
| entstat | 이더넷 어댑터 통계 | -d, -r | [기억] |
| netstat | 소켓·라우팅·인터페이스 통계 | -i, -n, -r, -s, -a, -D, -v, -p | [확인] `topic=n-netstat-command` |
| chdev | 장치 속성 변경 | -l, -a, -P(재부팅 후 적용), -T | [기억] (-P, -T는 lsattr 페이지에 언급) |
| mktcpip | TCP/IP 초기 설정 | -h, -a, -m, -i, -t | [기억] |
| no | 네트워크 튜닝 파라미터 | -a, -o, -d, -r | [기억] |
| nfso | NFS 튜닝 파라미터 | -a, -o | [기억] |
| ping | 연결 확인 | -c 횟수, -s 크기 | [기억] |
| traceroute | 경로 추적 | -n, -m | [기억] |
| host, nslookup | DNS 조회 | (호스트명) | [기억] |
| route | 라우팅 테이블 조작 | add, delete, -n | [기억] |
| hostname | 호스트명 출력·설정 | (이름) | [기억] |
| arp | ARP 테이블 | -a, -d, -s | [기억] |
| mkdev, rmdev | 장치 생성·제거 | -l, -d, -p | [기억] |
| iptrace | 패킷 추적 시작 | -i, -a, -b | [기억] |
| ipreport | iptrace 결과 출력 | -r, -s | [기억] |
| tcpdump | 패킷 캡처 | -i, -w, -n | [기억] |

### 1-8. 디스크·LVM·JFS2

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| lsvg | 볼륨 그룹 조회 | -o, -l, -p, -i, -M, -L | [확인] `topic=l-lsvg-command` |
| lspv | 물리 볼륨 조회 | -l, -p, -M, -P, -u | [확인] `topic=l-lspv-command` |
| lslv | 논리 볼륨 조회 | -l, -m, -n | [기억] |
| mkvg | 볼륨 그룹 생성 | -y, -s(PP 크기) | [기억] |
| extendvg | 볼륨 그룹에 PV 추가 | -f | [기억] |
| reducevg | 볼륨 그룹에서 PV 제거 | -d | [기억] |
| chvg | 볼륨 그룹 속성 변경 | -a, -Q | [기억] |
| importvg | 볼륨 그룹 가져오기 | -y, -n | [기억] |
| exportvg | 볼륨 그룹 내보내기 | (VG명) | [기억] |
| varyonvg, varyoffvg | 볼륨 그룹 활성·비활성 | -n | [기억] |
| mklv | 논리 볼륨 생성 | -y, -t(유형), -c(사본 수) | [기억] |
| chlv | 논리 볼륨 변경 | -n, -L | [기억] |
| rmlv | 논리 볼륨 삭제 | -f | [기억] |
| mirrorvg, unmirrorvg | 미러 구성·해제 | -S, -c | [기억] |
| syncvg | 미러 동기화 | -p, -v | [기억] |
| migratepv | PV 간 PP 이동 | -l | [기억] |
| replacepv | 디스크 교체 | (원본, 대상) | [기억] |
| crfs | 파일시스템 생성 | -v jfs2, -g, -m, -a size | [기억] |
| chfs | 파일시스템 크기·속성 변경 | -a size=+1G | [기억] |
| rmfs | 파일시스템 삭제 | -r | [기억] |
| lsfs | 파일시스템 설정 조회 | -a, -c, -l, -q, -v | [확인] `topic=l-lsfs-command` |
| mount, umount | 마운트·해제 | -t, -a, -v | [기억] |
| fsck | 파일시스템 검사 | -y, -n, -p | [목차] |
| df | 파일시스템 용량 | -g, -m, -k, -I, -P, -i, -t, -v | [확인] `ssw_aix_73/d_commands/df.html` |
| du | 디렉터리 사용량 | -s, -k | [기억] |
| cfgmgr | 장치 자동 구성 | -v, -l 장치 | [기억] |
| lsdev -Cc disk | 디스크 장치 목록 | -C, -c disk, -S | [확인] lsdev 페이지 |
| lspath, chpath | MPIO 경로 조회·변경 | -l hdisk, -s, -e | [기억] |
| lvmstat | LV I/O 통계 | -v, -l | [기억] |

### 1-9. 보안 (RBAC 포함)

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| lssec | 보안 속성 파일 조회 (/etc/security) | -f, -s, -c | [기억] |
| chsec | 보안 속성 변경 | -f, -s, -a | [기억] |
| trustchk | 시스템 파일 무결성 검사 | -p, -t, -n, -y | [기억] |
| lsauth | 권한(authorization) 조회 | - | [기억] |
| mkauth | 권한 생성 | - | [기억] |
| lsrole, mkrole, chrole, rmrole | 역할(role) 조회·생성·변경·삭제 | - | [기억] |
| lssecattr | 명령별 보안 속성 조회 | - | [기억] |
| setsecattr | 명령별 보안 속성 설정 | -c, -a | [기억] |
| setkst | 커널 보안 테이블 갱신 | - | [기억] |
| aclget, aclput | ACL 읽기·쓰기 | -o | [기억] |
| auditselect | 감사 이벤트 선택 | - | [기억] |
| audit | 감사 시작·중지 | start, shutdown | [기억] |

### 1-10. PowerVM·HA

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| lparstat | LPAR 통계·설정 | -i, -h, -d, -m, -E, -c, 간격 횟수 | [확인] `topic=l-lparstat-command` |
| lsmap | VIOS 가상 SCSI·NPIV 매핑 | -vadapter, -all, -npiv | [기억] |
| mkvdev, rmvdev | 가상 장치 생성·삭제 (VIOS) | -vdev, -vadapter | [기억] |
| lsdev -virtual | 가상 장치 목록 | -virtual | [기억] |
| vfcmap | 가상 FC 매핑 | - | [기억] |
| lsnports | NPIV 포트 조회 | - | [기억] |
| viosecure | VIOS 보안 설정 | - | [기억] |
| clRGinfo | PowerHA 리소스 그룹 상태 | -m | [기억] |
| cllsif | PowerHA 인터페이스 목록 | - | [기억] |
| clstat | PowerHA 클러스터 상태 | -o | [기억] |
| cldisp | PowerHA 설정 표시 | - | [기억] |
| clmgr | PowerHA 통합 관리 | query cluster | [기억] |
| lscluster | CAA 클러스터 상태 | -m, -i | [기억] |

### 1-11. 압축·백업

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| tar | 아카이브 생성·풀기 | -c, -x, -t, -v, -f | [목차] |
| cpio | 아카이브 복사 | -o, -i, -p, -v | [목차] |
| backup | 파일 백업 (레벨 지정) | -i, -f, -0~-9 | [목차] |
| restore | 백업 복원 | -x, -T, -f, -v | [기억] |
| mksysb | 시스템 전체 백업 | -i, -e | [기억] |
| savevg | 볼륨 그룹 백업 | -f, -i | [기억] |
| restvg | 볼륨 그룹 복원 | -f, -n | [기억] |
| alt_disk_copy | 대체 디스크에 시스템 복제 | -d, -O | [기억] |
| compress, uncompress | 압축·해제 (.Z) | -v, -c | [목차] |
| pack, unpack | 압축·해제 (.z) | - | [목차] |
| mkszfile | 시스템 파일 크기 정보 생성 | - | [기억] |

### 1-12. 쉘 내장 (ksh)

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| alias | 별칭 정의 | (이름=값) | [목차] |
| history | 명령 이력 | -n, -r | [목차] |
| r | 이력 명령 재실행 (alias) | 문자열 치환 | [목차] |
| typeset | 변수 속성 지정 | -i, -r, -x, -l, -u | [기억] |
| print | 출력 (echo 대체) | -r, -n | [기억] |
| read | 입력 읽기 | -r, -p, -s | [기억] |
| test, [ | 조건 검사 | -f, -d, -z, -n | [기억] |
| set | 쉘 옵션·위치 인자 | -o, -x, -e | [기억] |
| export | 환경 변수 내보내기 | (이름=값) | [기억] |
| unalias | 별칭 해제 | (이름) | [기억] |
| whence | 명령 위치 | -v, -p | [기억] |
| jobs, bg, fg | 작업 제어 | (작업 번호) | [기억] |
| trap | 신호 처리기 | (신호 번호) | [기억] |
| ulimit | 자원 제한 | -a, -n, -s | [기억] |
| umask | 권한 마스크 (ksh 내장) | -S | [기억] |

### 1-13. 기타

| 명령 | 설명 | 자주 쓰는 옵션 | 출처 |
|---|---|---|---|
| man | 매뉴얼 보기 | -k, -a | [목차] |
| whatis | 명령 한 줄 설명 | - | [목차] |
| whereis | 명령 위치 찾기 | -b, -m, -s | [목차] |
| smit | 메뉴 관리 (smitty와 같은 계열) | fast path | [목차] |
| lpr, lp, lpstat, qchk | 인쇄 요청·상태 | -P, -d | [기억] |
| at | 일회성 예약 실행 | -f, -l, -r | [기억] |
| mail, mailx | 메일 | -s, -f | [기억] |
| bc | 계산기 | -l | [기억] |
| env | 환경 출력·실행 | -i | [기억] |
| script | 세션 기록 | -a | [기억] |
| wall | 전체 사용자에게 메시지 | - | [기억] |
| nohup | 로그아웃 후에도 실행 | - | [기억] |

---

## 2. 자주 쓰는 25개 명령과 출력 예시

원칙: IBM 페이지에 실제 실행 결과가 있으면 그대로 인용했다. 없으면 "출력 미확인"으로 표시했다. 실제 호스트에서 찍은 출력은 아니므로 실기 검증 전에는 사용하지 않는다.

| 번호 | 명령 | 출력 예시 상태 |
|---|---|---|
| 1 | oslevel -s | 출력 형식 확인 (IBM 페이지 예시는 옛 버전 `6.1.0.0`) |
| 2 | uname -a | 미확인 (페이지에 예시 없음) |
| 3 | prtconf | 일부 확인 (`prtconf -s`: `Processor Clock Speed: 332 MHz`) |
| 4 | lsvg | 미확인 (페이지에 출력 없음) |
| 5 | lsvg -l rootvg | 미확인 |
| 6 | lspv | 미확인 (`PP RANGE: ?` 표기 존재 확인) |
| 7 | lsfs | 미확인 |
| 8 | df -g | 헤더 확인 (아래) |
| 9 | lsdev -Cc disk | 행 형식 일부 확인 (아래) |
| 10 | lslpp -l | 미확인 (`lslpp -w` 예시만 확인) |
| 11 | errpt \| head | 형식 확인 (`errpt -A` 예시, 아래) |
| 12 | lssrc -a | 미확인 (페이지에 예시 없음) |
| 13 | lsattr -El sys0 | 헤더 확인 (`lsattr -l rmt0 -E -O` 예시, 아래) |
| 14 | ifconfig -a | 형식 확인 (`sl1` 예시, 아래) |
| 15 | netstat -in | 형식 확인 (`netstat -i` 예시, 아래) |
| 16 | vmstat 1 3 | 미확인 (페이지에 출력 없음) |
| 17 | topas | 2007년 예시 헤더만 확인 (아래) |
| 18 | lparstat -i | 미확인 (페이지에 출력 없음) |
| 19 | ls -l | 미확인 (기억 기반, 일반 POSIX 형식) |
| 20 | id | 미확인 |
| 21 | who -b | 미확인 |
| 22 | ps -ef | 미확인 (`ps -lm` 예시 확인, 아래) |
| 23 | lsuser | 확인 (아래) |
| 24 | lslpp -w | 확인 (아래) |
| 25 | mkuser | 출력 없음 (사용 예시만 확인) |

확인된 출력 원문

```
# df -g  (IBM AIX 7.3 df 페이지 예시 헤더)
https://www.ibm.com/docs/ssw_aix_73/d_commands/df.html
Filesystem    GB blocks   Free     %Used    Iused  %Iused  Mounted on
```

```
# ps -lm  (IBM ps 페이지 예시)
https://www.ibm.com/docs/en/aix/7.3?topic=p-ps-command
         F S UID  PID PPID  C PRI NI ADDR  SZ WCHAN   TTY  TIME  CMD
    240003 A  26 8984 7190  1  60 20 2974 312       pts/1  0:00  -ksh
       400 S   -    -    -  1  60  -    -   -           -     -  -
```

```
# lsattr -l rmt0 -E -O  (IBM lsattr 페이지 예시 헤더)
https://www.ibm.com/docs/en/aix/7.3?topic=l-lsattr-command
#mode:block_size:extfm:ret:density_set_1:density_set_2:compress:size_in_mb:ret_error
```

```
# errpt -A  (IBM errpt 페이지 예시, 한 항목)
https://www.ibm.com/docs/en/aix/7.3?topic=e-errpt-command
LABEL:           STOK_RCVRY_EXIT
Date/Time:       Tue Dec 14 15:25:33
Type:            TEMP
Resource Name:   tok0
Description
PROBLEM RESOLVED
```

```
# ifconfig sl1  (IBM ifconfig 페이지 예시)
https://www.ibm.com/docs/en/aix/7.3?topic=i-ifconfig-command
sl1:  flags=51<UP,POINTOPOINT,RUNNING>
            inet  192.9.201.3  -->  192.9.354.7  netmask  ffffff00
```

```
# netstat -i -f inet  (IBM netstat 페이지 예시 일부)
https://www.ibm.com/docs/en/aix/7.3?topic=n-netstat-command
Name Mtu    Network     Address           Ipkts  Ierrs  Opkts  Oerrs  Coll
lo0  16896  127         localhost         5161      0    5193      0     0
```

```
# lsdev -C -c adapter -S a  (IBM lsdev 페이지 예시 한 줄)
https://www.ibm.com/docs/en/aix/7.3?topic=l-lsdev-command
sa0     Available 01-S1    Standard I/O Serial Port
# lsdev -C -c disk -x  (예시 한 줄)
hdisk1 Exported  01-08-00-2,0 Other SCSI Disk Drive
```

```
# lslpp -w /usr/sbin/installp  (IBM lslpp 페이지 예시)
https://www.ibm.com/docs/en/aix/7.3?topic=l-lslpp-command
File                               Fileset                
  Type
-----------------------------------------------------------------
/usr/sbin/installp                 bos.rte.install          File
```

```
# lsuser -f -a id pgrp groups admgroups smith  (IBM lsuser 페이지 예시)
https://www.ibm.com/docs/en/aix/7.3?topic=l-lsuser-command
smith:
   ID=2457
   pgrp=system
   groups=system,finance,staff,accounting
   admgroups=finance,accounting
```

```
# topas -W  (IBM topas 페이지 예시 헤더, 2007년 샘플이라 현재 화면과 다를 수 있음)
https://www.ibm.com/docs/en/aix/7.3?topic=t-topas-command
Topas Monitor for host:    ptoolsl3    Interval:   2    Mon Feb 12 06:25:11 2007
```

---

## 3. Linux와 다른 점

| 항목 | AIX 7.3 | Linux (참고) | 출처 |
|---|---|---|---|
| ps 형식 | `ps -ef`는 표준 형식. `ps -lm`은 스레드 포함 긴 형식. 옵션 체계가 BSD 형식(`ps aux`)과 X/Open 형식 둘 다 지원 | `ps aux`, `ps -ef` 일반적 | ps 페이지 확인 (AIX 쪽 구체 열 이름은 미확인) |
| 디스크 용량 | `df -g`(GB), `df -m`(MB). 기본 단위 512바이트 블록 | `df -h` | df 페이지 확인 |
| 디스크 목록 | `lsdev -Cc disk`, `lspv`, `lsvg`. `lsblk`는 없음 | `lsblk`, `fdisk -l` | lsdev, lspv 페이지 확인 |
| 네트워크 설정 | `ifconfig`, `chdev`, `mktcpip`. `ip addr` 없음 | `ip addr` | ifconfig 페이지 확인 |
| 소켓 조회 | `netstat`. `ss` 없음 | `ss -tnlp` | netstat 페이지 확인 |
| 서비스 관리 | SRC: `lssrc`, `startsrc`, `stopsrc`. `/etc/inittab` 기반 | `systemctl` | lssrc 페이지 확인 |
| 사용자 생성 | `mkuser`, `chuser`, `lsuser` (속성은 `속성=값`) | `useradd`, `usermod` | mkuser, lsuser 페이지 확인 |
| 메모리 | `svmon`, `vmstat -v`. `free` 없음 | `free -m` | [기억] |
| 오류 로그 | `errpt`. 파일 기반 아님 | `journalctl`, `dmesg` | errpt 페이지 확인 |
| 관리 도구 | `smitty`/`smit` 텍스트 메뉴 | `nmtui` 등 배포판별 도구 | smit 목차 확인 |
| 기본 쉘 | ksh 계열 (root 기본 쉘 포함). 프롬프트 기본값 `$`, root `#` | bash 기본 | [기억] 기본값 미확인 |
| 패키지 | `installp`(bff), `lslpp`, RPM은 Toolbox 추가 설치 | `apt`, `dnf`, `rpm` 기본 제공 | installp, lslpp 페이지 확인. Toolbox 설명은 검색 요약 |
| 명령 옵션 차이 | `sed`, `awk`, `xargs`, `find`, `ls` 등 GNU와 옵션이 다를 수 있음 | GNU coreutils | [기억] 항목별 미확인 |
| 파티션 정보 | `lparstat`, `prtconf -L`, `uname -L` | 해당 없음 | 페이지 확인 |

---

## 4. 버전과 지원 상태 (7.2와 차이)

| 항목 | 내용 | 출처 |
|---|---|---|
| AIX 7.3 출시 | 2021년 12월 | [검색] IBM 지원 페이지 요약 |
| AIX 7.2 상태 | IBM 이력 페이지는 "Supported"로 표시, 종료일 없음 | [검색] `https://www.ibm.com/support/pages/brief-history-aix` |
| 7.3 TL0 수정 지원 종료 | 2024-12-31 | [검색] |
| 7.3 TL1 수정 지원 종료 | 2025-12-31 | [검색] |
| 7.3 TL2 수정 지원 종료 | 2026-11-30 (endoflife.ai 기재) | [검색] 제3자 사이트, 미확인 |
| 기준일 2026-12 적용 | 7.3 최신 TL과 7.2 수정 지원 종료일은 IBM Software Lifecycle 페이지에서 재확인 필요 | 미확인 |
| 7.3 신규 기능 (검색 요약) | hd5 최소 40MB, 새 설치 paging space 512MB, `lparstat -G`(HCALL 통계 초기화), `autofsinstall`(TL4) | [검색] 릴리스 노트 미열람 |
| 7.3 하드웨어 | POWER8, POWER9, POWER10 지원 (검색 요약) | [검색] |
| 패키지 관리 | 7.3에서 DNF 권장, YUM 미지원. 7.1/7.2에서 올린 뒤에는 `dnf_aixtoolbox.sh` 재실행 필요 | [검색] IBM Toolbox 안내 요약 |

---

## 5. 미확인 항목 목록 (검수용)

- 1-x 표의 [기억] 항목 대부분은 IBM 페이지에서 옵션을 대조하지 않았다.
- 존재 여부가 불확실한 명령: nmon(기본 설치 여부), lscfg, bootinfo(7.3 페이지 404), trcrpt, lsmap, cllsif 등.
- 실기 출력 예시는 25개 중 상당수가 미확인이다. 시뮬레이터 구현 전에 실제 AIX 7.3 장비에서 캡처하거나 IBM 페이지를 직접 열어 확인해야 한다.
- 7.3 TL 번호와 수정 지원 종료일은 기준일 2026-12 기준으로 재확인이 필요하다.
