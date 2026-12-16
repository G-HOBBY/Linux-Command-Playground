# Rocky Linux 9 명령어 자료조사

기준: Rocky Linux 9 (RHEL 9 계열), 기준일 2026-12

## 0. 조사 범위와 한계

- 확인한 출처 (실제로 열어서 읽은 페이지)
  - man7 man-pages: ps(1), df(1), free(1), ss(8), lsblk(8), systemctl(1) 일부 (https://man7.org/linux/man-pages/)
  - firewalld 공식 man: firewall-cmd (https://firewalld.org/documentation/man-pages/firewall-cmd.html)
  - Rocky Linux 문서 홈 (https://docs.rockylinux.org/) 릴리스 노트 경로 확인
  - man7 section 1 목록 (https://man7.org/linux/man-pages/man1/) 은 일부만 읽음 (끝까지 못 읽음)
- 읽지 못한 출처
  - GNU coreutils 매뉴얼 색인: 429 응답으로 실패
  - man7 systemctl 8 경로: 404. 1 경로로 대체해 읽음
  - docs.redhat.com RHEL 9 문서: 403으로 실패
- 따라서 아래 명령 목록(섹션 1)은 위 출처에서 확인한 것과 일반 지식을 섞은 것이다. 옵션 설명은 출처로 확인한 것만 "확인"으로 표시하고, 나머지는 "미확인"으로 둔다.
- 섹션 2의 출력 예시는 실제 Rocky 9 실행 결과가 아니다. 출처가 있는 것은 컬럼 구조만 가져왔고, 값은 비워 두었다. 값 예시를 지어내지 않았다.

표기: `이름 | 한 줄 설명 | 자주 쓰는 옵션`
패키지 표기: (기본) 은 Rocky 9 Minimal 설치에 기본 포함된다는 뜻이 아니라 BaseOS/AppStream에 있다는 뜻이다. (추가설치) 는 별도 설치가 필요하다. (EPEL) 은 EPEL 저장소가 필요하다. 세 표기 모두 미확인이면 표기를 생략했다.

---

## 1. 카테고리별 명령 목록

### 1-1. 파일·디렉터리

- ls | 디렉터리 내용 나열 | -l, -a, -h, -t, -R, -d
- cp | 파일·디렉터리 복사 | -r, -p, -a, -i, -u, -v
- mv | 이동 또는 이름 변경 | -i, -n, -u, -v, -t
- rm | 파일·디렉터리 삭제 | -r, -f, -i, -v, --preserve-root
- mkdir | 디렉터리 생성 | -p, -m, -v
- rmdir | 빈 디렉터리 삭제 | -p, -v
- touch | 빈 파일 생성 또는 수정 시각 갱신 | -c, -t, -d, -a, -m
- ln | 하드·심볼릭 링크 생성 | -s, -f, -n, -v, -r
- readlink | 심볼릭 링크 대상 출력 | -f, -e, -n, -v
- realpath | 절대 경로 출력 | -e, -m, -s, -q
- basename | 경로에서 마지막 이름 추출 | -s, -a, -z
- dirname | 경로에서 디렉터리 부분 추출 | -z
- pwd | 현재 작업 디렉터리 출력 (쉘 내장과 외부 명령 모두 있음) | -L, -P
- find | 조건에 맞는 파일 검색 및 실행 | -name, -iname, -type, -mtime, -size, -maxdepth, -exec, -delete
- locate | updatedb 인덱스로 파일 검색 (mlocate, 추가설치 가능성 미확인) | -i, -c, -r, -l
- updatedb | locate 인덱스 갱신 | -U, -e
- which | 실행 파일 경로 찾기 | -a
- whereis | 바이너리·매뉴얼·소스 위치 찾기 | -b, -m, -s
- file | 파일 종류 판별 | -b, -i, -z, -L, -f
- stat | 파일 메타데이터 출력 | -c, -f, --printf, -L
- du | 디렉터리별 사용량 | -h, -s, -d, -c, --max-depth
- df | 파일시스템별 사용량 | -h, -T, -i, -x, --output, -t
- tree | 디렉터리 트리 출력 (추가설치 미확인) | -L, -a, -d, -h, -f
- mktemp | 임시 파일 또는 디렉터리 생성 | -d, -p, -t, --suffix
- shred | 덮어쓰기 후 삭제 | -u, -n, -v, -z
- truncate | 파일 크기 조정 | -s, -c, -o, -r
- split | 파일 분할 | -l, -b, -d, -a, --additional-suffix
- csplit | 패턴 기준 파일 분할 | -f, -n, -s, -k
- dd | 블록 단위 복사·변환 | if, of, bs, count, status=progress, conv, iflag
- install | 복사하면서 권한·소유자 지정 | -m, -d, -D, -o, -g, -v
- rsync | 증분 동기화 복사 (추가설치 미확인) | -a, -v, -z, -n, --delete, -e, --progress
- mkfifo | 명명된 파이프 생성 | -m
- mknod | 장치 파일 생성 | -m, b, c, p
- sync | 메모리 버퍼를 디스크에 기록 | -f, -d
- namei | 경로의 각 단계 권한 표시 (util-linux) | -l, -m, -x
- chattr | ext·xfs 등의 파일 속성 설정 | +i, -i, +a, -R, -v
- lsattr | 파일 속성 조회 | -R, -a, -d, -v
- ls -Z (ls 옵션) | SELinux 컨텍스트 표시 | -Z, -lZ
- ln -s (ln 옵션) | 심볼릭 링크 생성 | -s, -f, -v

### 1-2. 텍스트 처리

- cat | 파일 내용 출력 또는 이어붙이기 | -n, -b, -s, -A, -E
- tac | 줄 순서 뒤집어 출력 | -s, -r, -b
- head | 앞부분 출력 | -n, -c, -q, -v
- tail | 뒷부분 출력 | -n, -f, -F, -c, --pid
- less | 페이지 단위 보기 | -N, -S, -i, -R, +F
- more | 간단한 페이지 보기 | -d, -s, -num
- grep | 패턴 검색 | -i, -v, -r, -n, -E, -w, -c, -l, -A, -B, -C, --color
- egrep | grep -E 와 같음 (deprecated 경고 있음, 미확인) | 위와 같음
- fgrep | grep -F 와 같음 | -i, -r, -l
- sed | 스트림 편집 | -i, -n, -e, -E, -r, -s, --debug
- awk | 필드 단위 처리 (gawk) | -F, -v, -f, 'print', NR, NF
- cut | 열 또는 바이트 단위 추출 | -d, -f, -c, -b, -s, --complement
- paste | 파일을 줄 단위로 옆에 붙임 | -d, -s, -z
- join | 두 정렬 파일을 공통 필드로 결합 | -t, -1, -2, -a, -v, -o
- sort | 정렬 | -n, -r, -k, -t, -u, -h, -V, -f
- uniq | 연속 중복 줄 처리 | -c, -d, -u, -i, -f, -s
- wc | 줄·단어·바이트 수 | -l, -w, -c, -m, -L
- tr | 문자 치환·삭제 | -d, -s, -c, -t
- column | 열 맞춤 출력 (util-linux) | -t, -s, -c, -n, -x
- fold | 긴 줄 접기 | -w, -s, -b
- fmt | 문단 재정렬 | -w, -u, -s
- nl | 줄 번호 붙이기 | -b, -n, -w, -s, -v
- od | 8진·16진 덤프 | -A, -t, -x, -c, -N
- hexdump | 16진 덤프 (util-linux) | -C, -n, -s, -v
- xxd | 16진 덤프 및 역변환 (vim-common, 추가설치 미확인) | -r, -l, -s, -g, -p
- strings | 파일의 출력 가능한 문자열 추출 (binutils) | -n, -t, -a, -e
- diff | 두 파일 차이 | -u, -r, -q, -y, -i, -w, -b
- diff3 | 세 파일 비교 | -m, -e, -A
- cmp | 두 파일 바이트 비교 | -s, -l, -b, -i
- comm | 정렬된 두 파일의 공통·차이 줄 | -1, -2, -3, --nocheck-order
- expand | 탭을 공백으로 | -t, -i
- unexpand | 공백을 탭으로 | -a, -t
- rev | 줄 단위 문자 뒤집기 (util-linux) | (옵션 거의 없음)
- tee | 입력을 파일과 표준 출력에 동시에 | -a, -i, -p
- xargs | 표준 입력을 인자로 변환해 실행 | -n, -0, -I, -P, -r, -p
- iconv | 문자 인코딩 변환 | -f, -t, -l, -o, -c
- base64 | Base64 인코딩 및 디코딩 | -d, -w, -i
- md5sum | MD5 체크섬 | -c, --check, -b, --tag
- sha256sum | SHA-256 체크섬 | -c, --check, --status, -b
- sha512sum | SHA-512 체크섬 | -c, --check, --status
- cksum | CRC 체크섬 | -a, -c
- vi / vim | 텍스트 편집기 (vim-enhanced, 추가설치 미확인) | -R, -c, -b, +N, -O
- vi (vim-minimal) | Rocky 최소 설치에서 제공되는 vi 계열 | -R, +N
- nano | 간단한 편집기 (추가설치 미확인) | -w, -c, -l, -B, -S
- jq | JSON 처리 (저장소·패키지 위치 미확인) | -r, -c, -S, -e, .key
- printf | 형식 지정 출력 (셸 내장과 외부 명령 모두 있음) | %s, %d, %q, %b, \n
- seq | 숫자열 출력 | -s, -w, -f
- echo | 문자열 출력 | -n, -e, -E

### 1-3. 권한·사용자

- chmod | 파일 권한 변경 | -R, -v, --reference, 숫자 모드(755), 기호 모드(u+x)
- chown | 소유자·그룹 변경 | -R, -v, -h, --reference, --from
- chgrp | 그룹 변경 | -R, -v, -h, --reference
- umask | 새 파일 기본 권한 마스크 (셸 내장) | -S, 값 (예: 022)
- id | 사용자·그룹 ID 출력 | -u, -g, -G, -n, -Z
- whoami | 현재 사용자 이름 | (옵션 없음)
- groups | 사용자가 속한 그룹 | (옵션 없음)
- useradd | 사용자 추가 | -m, -G, -g, -s, -c, -d, -u, -e, -p
- usermod | 사용자 속성 변경 | -aG, -L, -U, -s, -d -m, -l, -e
- userdel | 사용자 삭제 | -r, -f
- groupadd | 그룹 추가 | -g, -r, -f
- groupmod | 그룹 속성 변경 | -n, -g
- groupdel | 그룹 삭제 | -f
- gpasswd | 그룹 멤버·관리자 설정 | -a, -d, -M, -A
- passwd | 비밀번호 설정, 잠금, 만료 | -l, -u, -e, -S, -n, -x, --stdin
- chage | 비밀번호 만료 정책 확인·설정 | -l, -M, -m, -W, -E, -d
- chsh | 로그인 셸 변경 | -s, -l
- chfn | 전체 이름 등 사용자 정보 변경 | -f, -r, -o
- su | 다른 사용자로 전환 | -, -l, -c, -s
- runuser | 권한 제한 없이 사용자 전환 (root 전용 성격) | -l, -c, -u
- sudo | 권한 상승 실행 | -l, -u, -i, -s, -k, -v, -E
- sudoedit | sudo 로 파일 편집 (sudo 에 포함) | -u, -b
- visudo | sudoers 를 안전하게 편집 | -c, -f, -s
- newgrp | 새 그룹으로 전환 | -
- getent | NSS 데이터베이스 조회 (passwd, group, hosts 등) | passwd, group, hosts, -s
- lastlog | 사용자별 마지막 로그인 | -u, -t, -b
- faillock | 로그인 실패 잠금 조회·해제 (pam, 옵션 미확인) | --user, --reset
- pwck | passwd·shadow 일관성 검사 | -r, -s
- grpck | group·gshadow 일관성 검사 | -r, -s
- getfacl | ACL 조회 | -R, -c, -p, -e
- setfacl | ACL 설정 | -m, -x, -R, -b, -d
- namei | 위 1-1 참고 | -l
- lsof (권한 점검용) | 파일을 연 프로세스 확인 (1-4 참고) | -u, -i, +D

### 1-4. 프로세스·시스템

- ps | 프로세스 스냅샷 | aux, -ef, -o, -u, -p, -C, --sort, -L, -H, -Z
- top | 실시간 프로세스·자원 보기 | -b, -n, -d, -u, -p, -o, -H, -1
- htop | 대화형 프로세스 뷰어 (EPEL, 미확인) | -u, -p, -d, -t
- pgrep | 이름·조건으로 PID 찾기 | -l, -f, -u, -x, -n, -o
- pkill | 조건으로 프로세스에 신호 보내기 | -f, -u, -x, -9, -n
- pidof | 프로그램 이름으로 PID | -s, -o, -x
- kill | 프로세스에 신호 보내기 (셸 내장과 외부 명령 있음) | -l, -9, -15, -TERM, -s
- killall | 이름으로 프로세스 종료 (psmisc, 추가설치 미확인) | -9, -u, -i, -w, -r
- nice | 우선순위 지정해 실행 | -n
- renice | 실행 중 우선순위 변경 | -n, -p, -u, -g
- nohup | 터미널 종료 후에도 실행 유지 | (옵션 없음), 리다이렉션 함께 사용
- jobs | 백그라운드 작업 목록 (셸 내장) | -l, -p, -r, -s
- bg | 정지된 작업을 백그라운드로 (셸 내장) | %번호
- fg | 작업을 전경으로 (셸 내장) | %번호
- uptime | 가동 시간과 부하 평균 | -p, -s, -V
- free | 메모리·스왑 사용량 | -h, -m, -g, -w, -s, -c, --si
- vmstat | 메모리·I/O·CPU 통계 | -s, -S, -d, -w, -t
- iostat | 디스크 I/O 통계 (sysstat, 추가설치 미확인) | -x, -d, -m, -h, 간격 횟수
- mpstat | CPU별 통계 (sysstat, 추가설치 미확인) | -P, -u, 간격 횟수
- sar | 시스템 활동 기록·조회 (sysstat, 추가설치 미확인) | -u, -r, -d, -n, -f
- lscpu | CPU 구조 정보 (util-linux) | -e, -p, -J, -a
- lsmem | 메모리 블록 정보 (util-linux) | -b, -J, -o
- lsblk | 블록 장치 트리 | -f, -p, -o, -t, -m, -a, -d, -J
- lsns | 네임스페이스 목록 (util-linux) | -t, -p, -o
- lsof | 열린 파일 목록 | -p, -u, -i, -c, +D, -t
- fuser | 파일·포트를 쓰는 프로세스 (psmisc) | -v, -k, -m, -n tcp
- strace | 시스템 콜 추적 (추가설치 미확인) | -p, -f, -e, -o, -c, -tt
- ltrace | 라이브러리 호출 추적 (추가설치 미확인) | -p, -f, -S, -o
- watch | 주기적으로 명령 실행해 화면 갱신 (procps) | -n, -d, -t, -e, -g
- time | 실행 시간 측정 (셸 내장과 외부 있음) | -p, -f, -o, -v
- sleep | 지정 시간 대기 | 초, -s 등 (미확인 옵션 제외)
- env | 환경변수 설정 후 실행, 또는 목록 출력 | -i, -u, -0, -C
- printenv | 환경변수 출력 | -0, 변수명
- uname | 커널·시스템 정보 | -a, -r, -m, -n, -s, -o
- hostname | 호스트 이름 조회·설정 | -f, -s, -i, -I, -d
- hostnamectl | systemd 호스트 이름 관리 | status, set-hostname, set-chassis, set-location
- timedatectl | 시간대·NTP 설정 (systemd) | status, set-timezone, list-timezones, set-ntp, set-time
- date | 날짜·시간 출력·설정 | +FORMAT, -d, -u, -s, -r, --iso-8601
- cal | 달력 출력 (util-linux) | -3, -y, -m, -j
- dmesg | 커널 링 버퍼 메시지 (util-linux) | -T, -H, -w, -l, --level, -x
- sysctl | 커널 파라미터 조회·설정 | -a, -w, -p, -n, --system
- lsmod | 로드된 커널 모듈 | (옵션 없음)
- modprobe | 커널 모듈 로드·해제 | -r, -v, -n, -c
- modinfo | 커널 모듈 정보 | -p, -F, -n
- insmod | 모듈 직접 삽입 | (경로 인자)
- rmmod | 모듈 제거 | -f, -v
- lspci | PCI 장치 목록 (pciutils, 추가설치 미확인) | -v, -vv, -k, -nn, -s
- lsusb | USB 장치 목록 (usbutils, 추가설치 미확인) | -t, -v, -s
- lshw | 하드웨어 상세 (추가설치 미확인) | -short, -class, -json, -html
- dmidecode | DMI(SMBIOS) 정보 | -t, -s, -q
- nproc | 사용 가능한 CPU 수 (coreutils) | --all, --ignore
- arch | 머신 아키텍처 (coreutils) | (옵션 없음)
- tuned-adm | tuned 성능 프로필 관리 | active, list, profile, recommend, verify
- tuned | tuned 데몬 (systemd 서비스로 운용) | -d, -l, -p, -s
- reboot | 재부팅 | -f, -n, --reboot (systemd 연동)
- shutdown | 종료·재부팅 예약 | -r, -h, -c, now, +m
- poweroff | 시스템 종료 | -f, -p, --no-wall
- halt | 시스템 정지 | -f, -p, --no-wall
- w | 로그인 사용자와 현재 작업 | -h, -s, -u, -i
- who | 로그인 사용자 목록 | -a, -b, -r, -H, -u, -m
- users | 로그인 사용자 이름 목록 | (옵션 없음)
- last | 로그인 기록 | -n, -f, -x, -s, -a
- lastb | 실패한 로그인 기록 (root 권한 필요) | -n, -a, -s
- tty | 현재 터미널 이름 | -s, -l
- stty | 터미널 설정 조회·변경 | -a, -g, -echo, sane
- clear | 화면 지우기 | -x
- reset | 터미널 초기화 | -q
- tput | 터미널 기능 조회 (ncurses) | cols, lines, setaf, bold, clear
- locale | 로케일 정보 | -a, -m, -c
- localectl | 키맵·로케일 관리 (systemd) | status, set-locale, set-keymap, list-keymaps
- chronyc | chrony 시간 동기화 상태 (chrony 기본 설치) | sources, tracking, sourcestats, makestep
- chronyd | chrony 데몬 (systemd 서비스) | -q, -s, -d
- ntpstat | NTP 동기화 상태 (미확인) | -h, -m
- ipcs | 공유 메모리·세마포어·메시지 큐 확인 (util-linux) | -m, -s, -q, -a
- ipcrm | IPC 자원 제거 | -m, -s, -q
- taskset | CPU 친화도 조회·설정 (util-linux) | -c, -p, -a
- chrt | 실시간 스케줄링 정책 설정 (util-linux) | -p, -f, -r, -o
- ionice | I/O 우선순위 설정 (util-linux) | -c, -n, -p
- numactl | NUMA 정책 확인·설정 (추가설치 미확인) | --hardware, --show, --cpunodebind, --membind
- pstree | 프로세스 트리 (psmisc) | -p, -u, -a, -n
- perf | 성능 프로파일러 (추가설치 미확인) | stat, top, record, report
- getconf | 시스템 설정 값 조회 | -a, PAGESIZE 같은 변수명
- ulimit | 자원 제한 조회·설정 (셸 내장) | -a, -n, -u, -S, -H
- nsenter | 네임스페이스 진입 (util-linux) | -t, -m, -n, -p
- unshare | 새 네임스페이스 생성 (util-linux) | -f, -p, -m, -n, --fork
- pidof (1-4 중복 제외) | (위 항목 참고)
- sysctl -a (1-4 중복 제외) | (위 항목 참고)

### 1-5. 패키지 (dnf, rpm, yum 호환)

- dnf | 패키지 관리자 (Rocky 9 기본) | install, remove, update, search, info, list, provides, history
- dnf install | 패키지 설치 | -y, --nogpgcheck, --allowerasing, --setopt
- dnf remove | 패키지 제거 | -y, --oldinstallonly
- dnf erase | remove 와 같음 | -y
- dnf update | 설치된 패키지 업데이트 (upgrade 와 같음) | -y, --security, --advisory, --bugfix, --exclude
- dnf upgrade | 업그레이드 (update 와 같음) | --security, --refresh, -y, --skip-broken
- dnf check-update | 업데이트 가능 목록 | --security, --refresh, -q
- dnf list | 설치·사용 가능 패키지 목록 | --installed, --available, --upgrades, --extras, --showduplicates
- dnf info | 패키지 상세 정보 | --installed, --available, --all
- dnf search | 패키지 이름·설명 검색 | -a, --all, --showduplicates
- dnf provides | 파일을 제공하는 패키지 찾기 (whatprovides 와 같음) | '*/bin/ls', --quiet
- dnf repolist | 활성 저장소 목록 | --all, --enabled, --disabled, -v
- dnf repoquery | 저장소 질의 (dnf-plugins-core, 미확인) | -i, -l, --requires, --whatprovides
- dnf history | 트랜잭션 기록 조회·되돌리기 | list, info, undo, rollback, redo
- dnf module | 모듈 스트림 관리 (Rocky 9 AppStream) | list, enable, disable, reset, install
- dnf group | 패키지 그룹 관리 | list, install, remove, info, --with-optional
- dnf groupinstall | 그룹 설치 (group install 과 같음) | -y
- dnf clean | 캐시 정리 | all, packages, metadata, dbcache
- dnf makecache | 메타데이터 캐시 생성 | --refresh, timer
- dnf autoremove | 쓸모없는 의존성 패키지 제거 | -y
- dnf downgrade | 이전 버전으로 되돌림 | -y, --allowerasing
- dnf reinstall | 같은 버전 재설치 | -y
- dnf config-manager | 저장소 활성화·비활성화 (dnf-plugins-core, 미확인) | --set-enabled, --set-disabled, --add-repo
- dnf deplist | 의존성 목록 (미확인, 플러그인 여부 미확인) | 패키지명
- dnf needs-restarting | 재시작이 필요한 서비스·프로세스 확인 (dnf-utils 계열, 미확인) | -r, -s
- dnf versionlock | 버전 고정 (plugin, 미확인) | add, delete, list, clear
- dnf download | 설치 없이 RPM 다운로드 (dnf-plugins-core, 미확인) | --resolve, --destdir
- dnf copr | COPR 저장소 (미확인, 저장소 외부 출처 주의) | enable, disable, list
- dnf-3 | dnf 3 버전 명시 호출 (미확인) | (dnf 와 같음)
- yum | dnf 의 호환 명령 (Rocky 9에서 dnf 심볼릭 링크) | install, update, remove, search, info, list, history
- rpm | 설치된 RPM 조회·설치·제거 | -qa, -qi, -ql, -qf, -qc, -qR, -ivh, -Uvh, -e, -V, -K
- rpm -qa | 설치된 패키지 전체 목록 | 옵션과 함께 사용
- rpm -qi | 패키지 정보 | (패키지명 인자)
- rpm -ql | 패키지가 설치한 파일 목록 | (패키지명)
- rpm -qf | 파일이 속한 패키지 | (파일 경로)
- rpm -qc | 설정 파일 목록 | (패키지명)
- rpm -qR | 패키지 의존성 목록 | (패키지명)
- rpm -qp | 설치 전 .rpm 파일 조회 | -qpi, -qpl
- rpm -V | 설치 파일 무결성 검사 | -a, 패키지명
- rpm -K | 서명·체크섬 검증 | --checksig
- rpm -ivh | 신규 설치 | -v, -h
- rpm -Uvh | 설치 또는 업그레이드 | -v, -h, --nodeps
- rpm -e | 패키지 제거 | --nodeps, -v
- rpm2cpio | RPM을 cpio 아카이브로 변환 (rpm 패키지 제공) | (파일) | cpio -idmv 와 함께
- rpm --import | GPG 키 가져오기 | (키 파일 경로)
- rpm -qa --last | 설치 순서로 정렬 (미확인, 옵션 검증 필요) | --last
- yumdownloader | 패키지 다운로드 (yum-utils 계열, 미확인) | --destdir, --resolve
- repoquery | 저장소 질의 (yum-utils 계열, 미확인) | -i, -l, --whatprovides

### 1-6. 서비스 (systemd)

- systemctl | systemd 서비스·유닛 제어 | status, start, stop, restart, enable, disable, --now, --failed
- systemctl status | 유닛 상태와 최근 로그 | -l, --no-pager, -n
- systemctl start | 유닛 시작 | (유닛 이름)
- systemctl stop | 유닛 정지 | (유닛 이름)
- systemctl restart | 정지 후 시작 | (유닛 이름)
- systemctl reload | 재로드 가능한 유닛의 설정 다시 읽기 | (유닛 이름)
- systemctl reload-or-restart | reload 가능하면 reload, 아니면 restart | (유닛 이름)
- systemctl enable | 부팅 시 자동 시작 등록 | --now, --now --user
- systemctl disable | 자동 시작 해제 | --now
- systemctl mask | 유닛 시작 자체를 차단 | --now, --runtime
- systemctl unmask | 차단 해제 | (유닛 이름)
- systemctl is-active | 활성 여부 (종료 코드로 판단) | (유닛 이름)
- systemctl is-enabled | 자동 시작 여부 | (유닛 이름)
- systemctl is-failed | 실패 상태 여부 | (유닛 이름)
- systemctl list-units | 로드된 유닛 목록 | --type=service, --state=failed, --all, --no-pager
- systemctl list-unit-files | 설치된 유닛 파일과 활성 상태 | --type=service, --state=enabled
- systemctl list-dependencies | 유닛의 의존성 트리 | --reverse, --all
- systemctl list-timers | 타이머 목록 | --all
- systemctl list-sockets | 소켓 목록 | --all
- systemctl show | 유닛 속성 출력 | -p, --property=
- systemctl cat | 유닛 파일과 드롭인 출력 | (유닛 이름)
- systemctl edit | 드롭인 생성·편집 | --full, --runtime
- systemctl daemon-reload | unit 파일 변경 후 systemd 재로드 | (옵션 없음)
- systemctl reset-failed | 실패 상태와 시작 제한 카운터 초기화 | (유닛 이름)
- systemctl get-default | 기본 부팅 타깃 확인 | (옵션 없음)
- systemctl set-default | 기본 부팅 타깃 변경 | multi-user.target, graphical.target
- systemctl isolate | 특정 타깃 활성화 | (타깃 이름)
- systemctl kill | 유닛 프로세스에 신호 보내기 | -s, --kill-whom
- systemctl is-system-running | 시스템 전체 상태 (running, degraded 등) | (옵션 없음)
- systemctl set-property | 유닛 리소스 제한 실행 중 변경 | --runtime, MemoryMax=, CPUQuota=
- systemctl rescue | 복구 타깃 전환 | (옵션 없음)
- systemctl emergency | 긴급 타깃 전환 | (옵션 없음)
- journalctl | systemd 저널 조회 | -u, -f, -n, -b, --since, --until, -p, -k, --no-pager, -o
- journalctl -u | 특정 유닛 로그 | (유닛 이름)
- journalctl -f | 실시간 로그 | (옵션 없음)
- journalctl -b | 현재 또는 이전 부팅 로그 | -1, -0, --list-boots
- journalctl --disk-usage | 저널 사용량 | (옵션 없음)
- journalctl --vacuum-time | 오래된 저널 삭제 | --vacuum-size, --vacuum-files
- systemd-analyze | 부팅 시간 분석 | blame, critical-chain, time, verify, security
- loginctl | 로그인 세션·사용자 관리 | list-sessions, list-users, show-session, terminate-session
- machinectl | 로컬 컨테이너·VM 관리 | list, status, shell, login
- systemd-cgls | cgroup 트리 출력 | --no-pager, -a
- systemd-cgtop | cgroup 자원 사용 (top 형식) | -m, -c, -d
- systemd-delta | 오버라이드 파일 목록 | --type=extended
- systemd-detect-virt | 가상화 환경 판별 | -v, -c, -r
- systemd-run | 일회성 유닛으로 명령 실행 | --scope, --unit, --on-calendar, -p
- systemd-tmpfiles | tmpfiles 규칙 적용 | --create, --clean, --remove
- systemd-sysusers | sysusers 규칙 적용 | --root
- systemd-escape | 유닛 이름 이스케이프 | --unescape, --path, --template
- systemd-inhibit | 절전·종료 금지 잠금 | --what, --who, --why
- systemd-nspawn | 컨테이너 실행 | -D, -b, -M, -U
- systemd-mount | 임시 마운트 유닛 생성 | --type, --what, --where
- systemd-umount | 임시 언마운트 | (경로)
- busctl | D-Bus 조회 | list, status, introspect, call, monitor
- networkctl | systemd-networkd 상태 (NetworkManager 와 별개) | list, status, lldp, -a
- resolvectl | systemd-resolved 상태·질의 | status, query, flush-caches, statistics
- coredumpctl | 코어 덤프 조회 (systemd-coredump) | list, info, debug, -1, --since
- crond | cron 데몬 (cronie) | (systemd 서비스로 운용)
- crontab | 사용자 cron 작업 편집·조회 | -e, -l, -r, -u, -i
- at | 일회성 작업 예약 (at 패키지, 미확인) | -l, -r, -f, -m, 시각 지정
- atq | at 작업 목록 | (옵션 없음)
- atrm | at 작업 제거 | (작업 번호)

### 1-7. 네트워크

- ip | iproute2 네트워크 설정 | addr, link, route, neigh, rule, -s, -br, -4, -6
- ip addr | 주소 조회·설정 | show, add, del, flush, -4, -6, -br
- ip a | ip addr 축약 | -br, -4, -6, dev 이름
- ip link | 링크(인터페이스) 조회·설정 | show, set, up, down, add, del, -s
- ip route | 라우팅 테이블 | show, add, del, default, -n, get
- ip neigh | ARP/이웃 테이블 | show, flush, -s
- ip rule | 정책 라우팅 규칙 | show, add, del
- ip -s link | 인터페이스 통계 | -s, -d, -br
- ss | 소켓 통계 (netstat 대체) | -t, -u, -l, -p, -n, -a, -s, -4, -6, -o, -e, -i
- ss -tlnp | TCP 리스닝 소켓과 프로세스 | 조합 옵션
- ss -ulnp | UDP 리스닝 소켓과 프로세스 | 조합 옵션
- ss -s | 소켓 요약 통계 | (옵션 없음)
- nmcli | NetworkManager 제어 | general, device, connection, con, radio, dev
- nmcli con show | 연결 프로필 목록 | --active, id, -f
- nmcli dev status | 장치 상태 | (옵션 없음)
- nmcli con up | 연결 활성화 | (프로필 이름), --ask
- nmcli con down | 연결 비활성화 | (프로필 이름)
- nmcli con mod | 연결 설정 변경 | ipv4.addresses, ipv4.gateway, ipv4.dns, ipv4.method manual, ipv4.method auto
- nmcli con add | 연결 생성 | type ethernet, con-name, ifname, ipv4.method
- nmcli con delete | 연결 삭제 | (프로필 이름)
- nmcli con reload | NM 프로필 재로드 | (옵션 없음)
- nmcli general hostname | NM 호스트 이름 | set, -h
- nmcli radio | 무선·WWAN 전원 | wifi, wwan, all
- nmtui | NetworkManager 텍스트 UI (ncurses) | (옵션 없음)
- ping | ICMP 응답 확인 | -c, -i, -W, -s, -4, -6
- ping6 | IPv6 ping | -c, -i
- traceroute | 경로 추적 (추가설치 미확인) | -n, -I, -T, -p, -m
- tracepath | 경로와 MTU 추적 (iputils) | -n, -p, -m
- mtr | 경로 추적과 지속 측정 (추가설치 미확인) | -r, -c, -n, -b, -T
- dig | DNS 질의 (bind-utils) | +short, @서버, A, MX, +trace, -x, +noall +answer
- nslookup | DNS 질의 (bind-utils, 미확인) | -type=, server
- host | DNS 질의 (bind-utils) | -t, -a, -v, server
- curl | URL 전송 | -I, -v, -o, -O, -L, -s, -k, -X, -H, -d, -u, -w, --resolve
- wget | 파일 다운로드 | -O, -c, -r, -np, -q, --no-check-certificate, -P
- ssh | 원격 셸 접속 | -p, -i, -L, -R, -D, -J, -v, -o, -N, -T
- scp | 원격 파일 복사 (SFTP 기반 동작 여부는 버전 의존, 미확인) | -r, -P, -i, -p, -C
- sftp | 대화형 파일 전송 | -P, -i, -b, -r
- ssh-keygen | SSH 키 생성·관리 | -t ed25519, -b, -f, -C, -p, -l, -R
- ssh-copy-id | 공개키 원격 등록 (openssh-clients) | -i, -p, -f
- ssh-agent | 키 에이전트 | -s, -k, -t
- ssh-add | 에이전트에 키 등록 | -l, -d, -D, -t
- sshd | SSH 서버 | -t, -T, -D, -d, -f
- sshd -T | 적용 중인 sshd 설정 출력 | -C (match 조건)
- nc | netcat (nmap-ncat) | -l, -z, -v, -u, -w, -p
- ncat | nmap-ncat 프로그램 | --ssl, -l, --exec
- telnet | 텔넷 클라이언트 (기본 미설치 가능성, 미확인) | host port
- tcpdump | 패킷 캡처 | -i, -n, -nn, -w, -r, -c, -s, host, port
- ethtool | NIC 설정·상태 | -i, -S, -s, -k, -g, -a
- arp | ARP 테이블 (net-tools, Rocky 9 기본 미설치, 미확인) | -n, -a, -d
- ifconfig | 인터페이스 설정 (net-tools, 기본 미설치) | -a, up, down, mtu
- route | 라우팅 테이블 (net-tools, 기본 미설치) | -n, add, del
- netstat | 소켓 정보 (net-tools, 기본 미설치) | -tlnp, -anp, -r
- hostnamectl | 호스트 이름 (1-4 참고) | status, set-hostname
- resolvectl | DNS 상태 (1-6 참고) | status, query
- iftop | 인터페이스 트래픽 (EPEL, 미확인) | -i, -n, -P
- iperf3 | 대역폭 측정 (EPEL 또는 저장소 확인 필요, 미확인) | -s, -c, -t, -p, -P
- socat | 양방향 연결 중계 (미확인) | TCP-LISTEN, TCP:, -d
- whois | 도메인 등록 정보 (추가설치 미확인) | -h, -p
- openssl | 암호·인증서 도구 | s_client, x509, req, genrsa, verify, enc
- openssl s_client | TLS 접속 확인 | -connect, -servername, -showcerts, -tls1_2
- openssl x509 | 인증서 내용 확인 | -in, -text, -noout, -dates, -subject
- bridge | 브리지 정보 (iproute2) | link, fdb, vlan
- tc | 트래픽 제어 (iproute2) | qdisc, class, filter
- nft | nftables 규칙 조회·설정 | list ruleset, add table, add rule, -a, -f
- iptables | iptables 규칙 (nft 백엔드) | -L, -S, -A, -D, -I, -t, -n, -v
- ip6tables | IPv6 iptables | -L, -S, -A, -D

### 1-8. 방화벽·SELinux

- firewall-cmd | firewalld 제어 | --state, --reload, --list-all, --add-service, --add-port, --permanent, --zone
- firewall-cmd --state | firewalld 실행 여부 | (옵션 없음)
- firewall-cmd --reload | 영구 설정으로 재로드 | (옵션 없음)
- firewall-cmd --list-all | 영역의 전체 설정 | --zone=
- firewall-cmd --list-all-zones | 모든 영역 설정 | (옵션 없음)
- firewall-cmd --get-active-zones | 활성 영역과 인터페이스 | (옵션 없음)
- firewall-cmd --get-default-zone | 기본 영역 | (옵션 없음)
- firewall-cmd --set-default-zone | 기본 영역 변경 | (영역 이름)
- firewall-cmd --add-service | 서비스 허용 추가 | --permanent, --zone
- firewall-cmd --remove-service | 서비스 허용 제거 | --permanent, --zone
- firewall-cmd --add-port | 포트 허용 추가 | 8080/tcp, --permanent, --zone
- firewall-cmd --remove-port | 포트 허용 제거 | 8080/tcp, --permanent
- firewall-cmd --list-services | 허용된 서비스 목록 | --zone=
- firewall-cmd --list-ports | 허용된 포트 목록 | --zone=
- firewall-cmd --add-rich-rule | rich rule 추가 | --permanent, --remove-rich-rule
- firewall-cmd --add-source | 소스 IP를 영역에 연결 | --permanent, --zone
- firewall-cmd --add-interface | 인터페이스를 영역에 연결 | --permanent, --zone
- firewall-cmd --change-interface | 인터페이스 영역 변경 | --zone
- firewall-cmd --runtime-to-permanent | 실행 중 설정을 영구 설정으로 저장 | (옵션 없음)
- firewall-cmd --info-zone | 영역 정보 | --zone=
- firewall-cmd --query-service | 서비스 허용 여부 질의 | (서비스 이름)
- firewall-cmd --panic-on | 모든 연결 차단 | --panic-off
- firewall-cmd --permanent | 영구 설정에 반영 | --zone
- firewall-offline-cmd | firewalld 정지 상태에서 설정 변경 | --zone, --add-service
- firewall-config | 방화벽 GUI (추가설치 미확인) | (옵션 없음)
- getenforce | SELinux 모드 확인 | (옵션 없음)
- setenforce | SELinux 모드 임시 변경 | 0, 1, Enforcing, Permissive
- sestatus | SELinux 전체 상태 | -v, -b
- getsebool | SELinux boolean 조회 | -a
- setsebool | SELinux boolean 설정 | -P (영구)
- semanage | SELinux 정책 관리 (policycoreutils-python-utils) | fcontext, port, boolean, login, user, permissive, -a, -m, -d, -l
- semanage fcontext | 파일 컨텍스트 규칙 | -a, -m, -d, -l, -t
- semanage port | 포트 라벨 | -a, -m, -d, -l, -t
- semanage permissive | 도메인을 permissive로 | -a, -d, -l
- restorecon | 파일 컨텍스트 복원 | -R, -v, -F, -n
- chcon | 컨텍스트 임시 변경 | -t, -R, -u, -r, --reference
- matchpathcon | 기본 컨텍스트 조회 | -V, -n
- seinfo | 정책 정보 (setools-console, 미확인) | -t, -a, -r
- sesearch | 정책 규칙 검색 (setools-console, 미확인) | -A, -s, -t, -c
- audit2allow | 거부 로그를 정책 규칙으로 (policycoreutils) | -a, -M, -w, -l
- audit2why | 거부 원인 설명 (policycoreutils) | -a, -i
- sealert | SELinux 경고 분석 (setroubleshoot-server, 추가설치 미확인) | -l, -a
- ausearch | 감사 로그 검색 (audit) | -m, -ts, -te, -c, -i, -x
- aureport | 감사 보고서 (audit) | -l, -f, -u, --summary
- auditctl | 감사 규칙 관리 (audit) | -l, -w, -a, -D, -s
- semodule | SELinux 모듈 관리 | -l, -i, -r, -B
- selinuxenabled | SELinux 활성 여부 (종료 코드) | (옵션 없음)
- seaudit | 감사 GUI (미확인) | (미확인)
- fixfiles | 파일 라벨 복구 스크립트 (미확인) | relabel, check, -F
- ausearch -m AVC | SELinux 거부 기록 검색 | -m AVC, -ts recent
- id -Z | 현재 프로세스 SELinux 컨텍스트 | (옵션 없음)
- ps -Z | 프로세스 SELinux 컨텍스트 | -Z, -e, -o

### 1-9. 디스크·LVM·XFS

- lsblk | 블록 장치 트리 (1-4 참고) | -f, -p, -o, -t, -m, -J
- blkid | 블록 장치 UUID·타입 | -o, -s, -t, -L, -U
- fdisk | MBR·GPT 파티션 관리 (대화형 명령 포함) | -l, -u, -x, 장치 경로
- gdisk | GPT 파티션 관리 (gdisk 패키지, 미확인) | -l
- parted | 파티션 관리 (GPT 지원) | -l, -s, mklabel, mkpart, print, resizepart
- partprobe | 커널에 파티션 테이블 재로드 (parted) | (장치 경로)
- sfdisk | 스크립트 형 파티션 관리 | -d, -l, --json
- cfdisk | 파티션 관리 TUI | (장치 경로)
- wipefs | 파일시스템 서명 제거 | -a, -n, -o, --all
- mkfs.xfs | XFS 파일시스템 생성 (xfsprogs) | -f, -L, -b size, -d agcount, -m crc=1
- mkfs.ext4 | ext4 생성 (e2fsprogs) | -L, -m, -F, -j
- mkfs.vfat | FAT 생성 (dosfstools, 추가설치 미확인) | -n, -F
- mkfs | 공통 래퍼 | -t, -L
- fsck | 파일시스템 검사 래퍼 | -y, -n, -a, -t
- xfs_repair | XFS 복구 (마운트 해제 필요) | -n, -L (로그 삭제 주의), -v
- xfs_info | XFS 정보 조회 (마운트 지점 가능) | (경로 또는 장치)
- xfs_growfs | XFS 확장 (마운트 상태에서) | -d, -D size
- xfs_admin | XFS 레이블·UUID 관리 | -L, -U, -l, -u
- xfs_db | XFS 저수준 디버거 (주의 필요) | -r, -c
- xfs_copy | XFS 복사 (xfsprogs, 미확인) | (인자 미확인)
- xfs_freeze | XFS 쓰기 정지·재개 (스냅샷용) | -f, -u
- xfs_quota | XFS 할당량 관리 (xfsprogs, 미확인) | -x, report, limit
- xfsdump | XFS 덤프 (xfsdump 패키지, 미확인) | -l, -f, -s, -L, -M
- xfsrestore | XFS 복원 (xfsdump 패키지, 미확인) | -f, -r, -s
- mount | 파일시스템 마운트 | -t, -o, -a, --bind, -o remount, -L, -U
- umount | 파일시스템 언마운트 | -l, -f, -R, -a
- findmnt | 마운트 정보 트리 | -t, -o, -D, -J, --verify
- fstrim | 미사용 블록 TRIM (SSD) | -a, -v, -n
- tune2fs | ext 파일시스템 튜닝 | -l, -L, -m, -c, -i, -O
- e2label | ext 레이블 | (장치, 레이블)
- dumpe2fs | ext 파일시스템 정보 | -h, -i
- resize2fs | ext 크기 조정 | -p, -f, 장치 크기
- mdadm | Linux RAID 관리 (추가설치 미확인) | --detail, --examine, --create, --add, --fail, --remove
- mdstat | /proc/mdstat 조회 (cat 과 함께 사용) | (파일 경로)
- smartctl | SMART 진단 (smartmontools, 추가설치 미확인) | -a, -H, -t short, -x, -d
- hdparm | 디스크 설정 조회·변경 (추가설치 미확인) | -I, -t, -T, -W, -S
- lsscsi | SCSI 장치 목록 (추가설치 미확인) | -s, -g, -t
- udevadm | udev 장치 정보·트리거 | info, trigger, settle, monitor, control
- losetup | 루프 장치 연결 | -f, -d, -a, -P, -r
- swapon | 스왑 활성화 | -a, -s, -v, --show
- swapoff | 스왑 비활성화 | -a, -v
- mkswap | 스왑 영역 생성 | -L, -U, -f
- swaplabel | 스왑 레이블 (util-linux) | -L, -U
- pvs | PV 목록 (LVM2) | -o, --units, --separator, -a
- pvcreate | PV 생성 | -f, -y, --uuid
- pvdisplay | PV 상세 | -m, -v, --units
- pvremove | PV 제거 | -f, -y
- pvmove | 데이터 이동 | -i, -n, -b
- pvresize | PV 크기 조정 | --setphysicalvolumesize, -y
- vgs | VG 목록 | -o, --units, --noheadings
- vgcreate | VG 생성 | -s (PE 크기), -y
- vgextend | VG에 PV 추가 | -y
- vgreduce | VG에서 PV 제거 | -a, --removemissing
- vgdisplay | VG 상세 | -v, -s
- vgchange | VG 활성·비활성 | -ay, -an, -a y
- vgscan | VG 검색 | --mknodes
- vgimport | VG 가져오기 | -a
- vgexport | VG 내보내기 | -a
- lvs | LV 목록 | -a, -o, --units, --noheadings
- lvcreate | LV 생성 | -L, -l, -n, -s, --type, -y
- lvextend | LV 확장 | -L +size, -l +100%FREE, -r (파일시스템 함께 확장)
- lvreduce | LV 축소 (주의) | -L, -r, -f
- lvremove | LV 삭제 | -f, -y
- lvdisplay | LV 상세 | -m, -a
- lvresize | LV 크기 조정 | -L, -l, -r
- lvconvert | LV 변환 (미러·스냅샷 등) | --type, -m, --splitmirrors
- lvm | LVM 명령 셸 | (인자 없음)
- lvmdiskscan | 디스크 스캔 | (옵션 없음)
- stratis | Stratis 풀·파일시스템 관리 (RHEL 9 계열 제공 여부 Rocky 확인 필요, 미확인) | pool, filesystem, create, list
- quotaon | 할당량 활성화 | -u, -g, -a
- quotaoff | 할당량 비활성화 | -u, -g, -a
- quota | 사용자 할당량 조회 (quota 패키지) | -u, -g, -s, -v
- repquota | 할당량 보고서 | -a, -s, -u, -g
- edquota | 할당량 편집 | -u, -g, -p, -t

### 1-10. 압축·백업

- tar | 아카이브 생성·추출·조회 | -c, -x, -t, -v, -f, -z, -j, -J, -C, --exclude, -p, --zstd
- tar -czf | gzip 압축 아카이브 생성 | -c, -z, -f 파일명
- tar -xzf | gzip 압축 아카이브 추출 | -x, -z, -f, -C 대상 디렉터리
- tar -tvf | 아카이브 내용 목록 | -t, -v, -f
- tar -cJf | xz 압축 생성 | -J, -f
- tar --zstd | zstd 압축 | --zstd, -c, -f
- tar --exclude | 제외 패턴 | --exclude=패턴
- tar -r / -u | 아카이브에 추가 또는 갱신 (비압축만 가능) | -r, -u, -f
- gzip | gzip 압축 | -d, -k, -l, -9, -c, -t, -v
- gunzip | gzip 해제 | -k, -c, -l
- zcat | gzip 스트림 출력 | (파일)
- bzip2 | bzip2 압축 | -d, -k, -c, -9, -t
- bunzip2 | bzip2 해제 | -k, -c
- bzcat | bzip2 스트림 출력 | (파일)
- xz | xz 압축 | -d, -k, -c, -9, -T, -l
- unxz | xz 해제 | -k, -c
- xzcat | xz 스트림 출력 | (파일)
- lzma | lzma 압축 (xz-lzma-compat) | -d, -k, -c
- zstd | zstd 압축 (추가설치 미확인) | -d, -k, -c, -19, -T
- unzstd | zstd 해제 | -k, -c
- zip | ZIP 생성 (추가설치 미확인) | -r, -e, -9, -x, -q
- unzip | ZIP 해제 (추가설치 미확인) | -l, -d, -o, -q, -x
- cpio | cpio 아카이브 (coreutils 아님, 패키지 제공) | -o, -i, -t, -d, -v, --no-absolute-filenames
- find | 백업 대상 목록 생성 (1-1 참고) | -print0 와 함께 cpio/xargs 사용
- rsync | 증분 백업 (1-1 참고) | -avz, --delete, --link-dest, -e ssh
- dump | 파일시스템 증분 덤프 (dump 패키지, 미확인) | -0, -u, -f
- restore | dump 복원 (dump 패키지, 미확인) | -r, -x, -t, -f
- borg | 중복 제거 백업 (EPEL, 미확인) | init, create, list, extract, prune
- restic | 백업 도구 (EPEL, 미확인) | init, backup, snapshots, restore
- pigz | 병렬 gzip (EPEL, 미확인) | -p, -d, -k
- 7z | p7zip 압축 (EPEL, 미확인) | a, x, l, -p
- bsdtar | libarchive 기반 tar (미확인 패키지 위치) | -c, -x, -t, -f
- mt | 테이프 장치 제어 (mt-st, 미확인) | -f, status, rewind, fsf
- ddrescue | 손상 디스크 복구 (추가설치 미확인) | -f, -n, 로그 파일
- cp -a | 권한·링크 포함 복사 (1-1 참고) | -a, -p
- gpg | 암호화·서명 (gnupg2, 기본 여부 미확인) | -c, -e, -d, -r, --list-keys

### 1-11. 쉘 내장 (bash 기준)

- cd | 디렉터리 변경 | -P, -L, -, ~
- pwd | 현재 디렉터리 출력 | -L, -P
- echo | 문자열 출력 | -n, -e, -E
- printf | 형식 출력 | %s, %d, %q, %b, -v
- read | 입력을 변수에 저장 | -r, -p, -s, -t, -n, -a
- export | 환경변수 내보내기 | -n, -p, -f
- unset | 변수 해제 | -v, -f
- set | 셸 옵션 설정, 위치 인자 설정 | -e, -u, -x, -o pipefail, -o, --
- alias | 별칭 정의·조회 | -p
- unalias | 별칭 제거 | -a
- source | 스크립트를 현재 셸에서 실행 (. 과 동일) | (파일)
- . | source 와 동일 | (파일)
- history | 명령 히스토리 | -c, -d, -a, -r, -w, 개수
- type | 명령 종류 확인 | -a, -t, -p
- command | 명령 탐색·실행 우회 | -v, -V, -p
- builtin | 셸 내장만 실행 | (명령 이름)
- exit | 셸 종료 | (상태 코드)
- return | 함수에서 반환 | (상태 코드)
- shift | 위치 인자 이동 | (횟수)
- test | 조건 검사 (외부 명령 [ 도 같음) | -f, -d, -e, -z, -n, -eq, -ne, -lt
- [ | test 와 같음, 마지막 ] 필요 | (조건) ]
- [[ | bash 확장 조건 검사 | =~, ==, <, >
- eval | 문자열을 명령으로 실행 | (문자열)
- exec | 현재 셸을 다른 명령으로 교체 | -a, -c, -l
- trap | 신호·종료 시 동작 지정 | -l, -p, EXIT, ERR, INT
- wait | 백그라운드 작업 대기 | -n, PID
- kill | 신호 전송 (셸 내장) | -l, -s, -9
- umask | 기본 권한 마스크 (1-3 참고) | -S
- ulimit | 자원 제한 (1-4 참고) | -a, -n, -u
- hash | 명령 경로 캐시 | -r, -l, -d
- let | 산술 계산 | (식)
- declare | 변수 속성 선언 | -a, -A, -i, -r, -x, -p, -f
- typeset | declare 와 같음 | (위와 같음)
- local | 함수 내부 지역 변수 | -r, -i
- readonly | 읽기 전용 변수 | -p, -a, -f
- getopts | 옵션 파싱 | 'opts:', OPTARG, OPTIND
- times | 셸과 자식 프로세스 누적 시간 | (옵션 없음)
- pushd | 디렉터리 스택에 넣고 이동 | -n, +N
- popd | 디렉터리 스택에서 꺼내 이동 | -n, +N
- dirs | 디렉터리 스택 출력 | -c, -v, -p
- help | 셸 내장 도움말 | -d, -m, -s
- fc | 히스토리 편집·재실행 | -l, -e, -s
- bind | readline 키 바인딩 | -p, -P, -q, -x
- complete | 자동완성 설정 | -F, -W, -C, -p
- shopt | 셸 확장 옵션 | -s, -u, -p, -q
- enable | 내장 명령 활성·비활성 | -n, -f, -d, -a
- true | 성공 종료 | (옵션 없음)
- false | 실패 종료 | (옵션 없음)
- disown | 작업 테이블에서 제거 | -h, -a, -r
- suspend | 셸 일시 정지 (로그인 셸 제외) | -f
- logout | 로그인 셸 종료 | (옵션 없음)
- caller | 호출 위치 표시 | (인자)
- mapfile | 파일을 배열로 읽기 (readarray 와 같음) | -t, -n, -d
- readarray | mapfile 과 같음 | -t, -n, -d

### 1-12. 기타 (로그·스케줄·문서·진단)

- man | 매뉴얼 보기 | -k, -f, -a, -w, 섹션 번호
- apropos | man 페이지 검색 (man -k 와 같음) | -s, -e
- whatis | 명령 한 줄 설명 | -l, -s
- info | GNU info 문서 | -f, -n, -k
- logger | syslog 에 메시지 기록 | -t, -p, -i
- mail | 메일 발송·읽기 (mailx) | -s, -a, -r
- mailx | mail 과 같음 (mailx 패키지) | -s, -a
- wall | 모든 로그인 사용자에게 메시지 | (메시지 또는 파일)
- write | 특정 사용자에게 메시지 | (사용자 tty)
- mesg | 메시지 수신 허용·차단 | y, n
- script | 터미널 세션 기록 (util-linux) | -a, -c, -f, -q, -t
- scriptreplay | 기록 재생 | (타이밍 파일, 세션 파일)
- seq | 숫자열 (1-2 참고) | -s, -w, -f
- yes | 문자열 무한 출력 | (문자열)
- factor | 소인수분해 | (숫자)
- bc | 임의 정밀도 계산기 | -l, -q, -i
- expr | 산술·문자열 식 (coreutils) | +, -, *, /, %, match, length
- numfmt | 숫자 형식 변환 | --to=iec, --from=iec, --field
- shuf | 무작위 섞기 | -n, -e, -i, -r
- tsort | 위상 정렬 | (입력 쌍)
- pr | 인쇄용 페이지 형식 | -h, -l, -n, -t, -w
- stdbuf | 표준 스트림 버퍼링 변경 | -o, -e, -i
- runcon | SELinux 컨텍스트로 명령 실행 | -t, -u, -r
- chcon (1-8 참고) | 컨텍스트 변경 | -t, -R
- hwclock | 하드웨어 시계 조회·설정 (util-linux) | -r, -s, -w, --systohc, --hctosys
- ldd | 공유 라이브러리 의존성 | -v, -u, -r
- ldconfig | 공유 라이브러리 캐시 갱신 | -p, -v, -n
- objdump | 오브젝트 파일 분석 (binutils) | -d, -h, -x, -s, -t
- nm | 심볼 목록 (binutils) | -D, -C, -n, -u
- readelf | ELF 분석 (binutils) | -h, -S, -d, -s
- ldconfig -p | 캐시에 등록된 라이브러리 목록 | (옵션 없음)
- lsb_release | LSB 정보 (Rocky 9 기본 미설치 여부 미확인) | -a, -d, -r, -i
- cat /etc/os-release | 배포판 정보 (명령 아님, 파일) | (파일 경로)
- cat /etc/redhat-release | Rocky 버전 문자열 (파일) | (파일 경로)
- rpm -q rocky-release | Rocky 릴리스 패키지 버전 | -q
- sleep (1-4 중복 제외) | (위 항목 참고)
- which (1-1 중복 제외) | (위 항목 참고)
- time (1-4 중복 제외) | (위 항목 참고)
- xargs (1-2 중복 제외) | (위 항목 참고)
- parallel | 병렬 실행 (EPEL, 미확인) | -j, --pipe, -a
- make | 빌드 도구 (추가설치 미확인) | -j, -C, -n, install
- gcc | C 컴파일러 (추가설치 미확인) | -o, -O2, -Wall, -g, -c
- python3 | Python 3 인터프리터 (기본 설치 여부 미확인) | -c, -m, -V, -u
- rsyslogd | syslog 데몬 (rsyslog) | (systemd 서비스 운용)
- logrotate | 로그 순환 | -d, -f, -v
- tail -f (1-2 참고) | 로그 추적 | -f, -n
- journalctl (1-6 참고) | 저널 조회 | -u, -f, -p
- sosreport | 진단 수집 도구 (sos 패키지, 미확인) | --batch, -o, --all-logs
- cron (cronie) | 스케줄러 데몬 | (systemd 서비스)
- anacron | 불규칙 실행 cron (미확인) | -s, -f, -n
- hostnamectl (1-4 중복 제외) | (위 항목 참고)
- nohup (1-4 중복 제외) | (위 항목 참고)
- alternatives | 심볼릭 링크 대안 관리 (chkconfig 대체) | --display, --set, --config, --list
- update-alternatives | alternatives 와 같음 (Debian 계열 명칭이지만 RHEL 계열에서도 alternatives 로 제공) | --display, --set

---

## 2. 자주 쓰는 30개 명령의 출력 예시

원칙: 아래 출력은 실제 Rocky 9에서 실행한 결과가 아니다. 출처가 있는 것은 헤더(컬럼 구조)만 옮겼고 값은 `…`로 비웠다. 출처를 확인하지 못한 명령은 "미확인"으로 표시했다. 값 예시는 만들지 않았다.

### 2-1. ps aux
출처: https://man7.org/linux/man-pages/man1/ps.1.html (BSD 스타일 옵션 확인)
```
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
…
```
컬럼 정의(USER, PID, %CPU, %MEM, VSZ, RSS, TTY, STAT, START, TIME, COMMAND)는 man ps 기준. 헤더 줄 세부 폭은 미확인.

### 2-2. df -hT
출처: https://man7.org/linux/man-pages/man1/df.1.html (-h, -T 옵션 확인)
```
Filesystem     Type  Size  Used Avail Use% Mounted on
…
```
컬럼 이름은 옵션 설명 기준이며, 정확한 헤더 문자열은 미확인.

### 2-3. free -h
출처: https://man7.org/linux/man-pages/man1/free.1.html (-h, -w, available 컬럼 확인)
```
               total        used        free      shared  buff/cache   available
Mem:           …
Swap:          …
```
헤더 나열 순서는 미확인 (기억 기반).

### 2-4. ip a
출처: 미확인. ip 옵션(-br, -4, -6)만 man7 ip 페이지로 확인하지 않음. 출력 형식 미확인.

### 2-5. ss -tlnp
출처: https://man7.org/linux/man-pages/man8/ss.8.html (-t, -l, -n, -p 옵션 확인)
```
State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process
…
```
헤더 문자열은 미확인 (기억 기반).

### 2-6. systemctl status <유닛>
출처: https://man7.org/linux/man-pages/man1/systemctl.1.html (status 동사 확인). 출력 형식 미확인.

### 2-7. dnf install
출처: 미확인. 출력 형식 미확인.

### 2-8. dnf list
출처: 미확인.

### 2-9. dnf info
출처: 미확인.

### 2-10. dnf search
출처: 미확인.

### 2-11. dnf repolist
출처: 미확인.

### 2-12. rpm -qa
출처: 미확인. 정렬 여부 등 미확인.

### 2-13. firewall-cmd --list-all
출처: https://firewalld.org/documentation/man-pages/firewall-cmd.html (--list-all 설명 확인). 출력 형식 미확인.

### 2-14. nmcli
출처: 미확인 (nmcli 페이지 미조회). 예: nmcli dev status, nmcli con show 출력 미확인.

### 2-15. getenforce
출처: 미확인. 출력은 Enforcing, Permissive, Disabled 중 하나라는 점만 기억 기반 (미확인).

### 2-16. lsblk
출처: https://man7.org/linux/man-pages/man8/lsblk.8.html (-f, -p, -o, -t, -m, -J 옵션 확인)
```
NAME  MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS
…
```
헤더 기본 컬럼 이름은 미확인 (기억 기반).

### 2-17. uptime
출처: 미확인. 형식 미확인.

### 2-18. top (첫 화면)
출처: man7 top 페이지 미조회. 첫 화면 헤더(top -, 작업/CPU/메모리/스왑 줄, 프로세스 표) 구성은 미확인.

### 2-19. journalctl
출처: man7 journalctl 미조회. 기본 출력 형식 미확인.

### 2-20. who
출처: 미확인.

### 2-21. last
출처: 미확인.

### 2-22. w
출처: 미확인.

### 2-23. lscpu
출처: 미확인.

### 2-24. ip route
출처: 미확인.

### 2-25. nmcli con show
출처: 미확인.

### 2-26. systemctl list-units --type=service --state=failed
출처: systemctl list-units 설명 확인 (https://man7.org/linux/man-pages/man1/systemctl.1.html). 출력 형식 미확인.

### 2-27. sestatus
출처: 미확인.

### 2-28. firewall-cmd --state
출처: https://firewalld.org/documentation/man-pages/firewall-cmd.html (--state 설명 확인). 출력 문자열 미확인.

### 2-29. lvs / pvs / vgs
출처: 미확인.

### 2-30. timedatectl
출처: 미확인.

---

## 3. 다른 OS와 구분되는 점

확인된 항목
- 없음. 이번 조사에서 "다른 배포판과 다른 점"을 설명하는 출처 페이지를 읽지 못했다.

미확인 항목 (기억 기반, 검증 필요)
- 패키지 관리자: dnf (Rocky 9). Debian 계열 apt와 명령 이름이 다르다. yum은 dnf로 링크된 호환 명령이다.
- 패키지 형식: .rpm, rpm -qa 등 RPM 기반.
- 기본 파일시스템: XFS (설치 기본값으로 알려짐, 미확인).
- 방화벽: firewalld 기본 사용 (iptables 직접 설정 대신 firewall-cmd).
- 보안 모듈: SELinux enforcing 기본 (getenforce, setenforce, semanage, restorecon 사용 빈도 높음).
- 네트워크 관리: NetworkManager 기반 nmcli/nmtui. ifconfig, netstat, route 등 net-tools는 기본 미설치 (미확인).
- 로그: journalctl 기본, rsyslog 병행 여부 미확인.
- 시간 동기화: chronyd (chronyc) 기본 (미확인).
- 서비스: systemd 기반 systemctl. SysV init 스크립트 명령 (service, chkconfig)은 기본 사용을 권하지 않음 (미확인).
- Rocky 전용: Rocky 릴리스 버전 파일과 패키지 (/etc/rocky-release, rocky-release 패키지) (미확인, 실제 경로는 확인 필요).

## 4. 시뮬레이터 구현 시 검증할 목록

- 위 "미확인" 표시 명령 전체의 옵션을 man 페이지로 재확인
- 2장 30개의 실제 출력 형식은 Rocky 9 VM에서 직접 실행해서 캡처해야 함. 캡처 전까지 값 예시를 넣지 않는다.
- coreutils 전체 명령은 GNU coreutils 매뉴얼 (https://www.gnu.org/software/coreutils/manual/) 로 다시 대조 (이번 조사에서 429로 실패)
- RHEL 9 문서 (https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9) 는 403으로 실패. 재시도 필요
- Rocky 릴리스 노트: https://docs.rockylinux.org/releases/release_notes/9_9/ 확인 (경로 확인됨, 내용 미조회)
