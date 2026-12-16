// 프로세스, 성능, systemd 보조, 로그, 예약 작업
export default String.raw`
## 프로세스·성능 :: {n} from procps-ng 4.0.4
@pmap :: pmap [-x] PID :: 프로세스의 메모리 매핑을 보여 준다.
o -x :: 자세한 열(RSS, Dirty)
e pmap 1 :: init의 메모리 맵 :: 1:   /sbin/init\n000070a4f2c00000   1584K r---- libc.so.6\ntotal            167264K
e pmap -x 1 :: 자세히 :: 1:   /sbin/init\nAddress           Kbytes     RSS   Dirty Mode  Mapping\ntotal kB          167264   12872    3948
@pwdx :: pwdx PID... :: 프로세스의 현재 작업 디렉터리를 보여 준다.
e pwdx 1 :: init의 작업 디렉터리 :: 1: /
e pwdx 1 1087 :: 여러 프로세스 :: 1: /\n1087: /var/spool/cron
@skill :: skill [-신호] 대상 :: 사용자, 터미널, 명령 이름으로 프로세스에 신호를 보낸다.
e skill --version :: 버전 :: skill from procps-ng 4.0.4
e skill -STOP -u nobody :: nobody 프로세스 멈춤 ::
@snice :: snice [+-n] 대상 :: 사용자나 터미널 단위로 프로세스 우선순위를 바꾼다.
e snice --version :: 버전 :: snice from procps-ng 4.0.4
e snice -v -u nobody :: nobody 프로세스 상태 ::
@slabtop :: slabtop [-o] :: 커널 slab 캐시 사용량을 보여 준다.
o -o :: 한 번만 출력
o -s 열 :: 정렬 기준
e sudo slabtop -o :: 한 번 출력 :: Active / Total Objects (% used)    : 118842 / 123417 (96.3%)\nActive / Total Slabs (% used)      : 3571 / 3571 (100.0%)\nActive / Total Caches (% used)     : 121 / 206 (58.7%)
e slabtop --version :: 버전 :: slabtop from procps-ng 4.0.4
@tload :: tload [-d 초] [tty] :: 평균 부하를 터미널에 그래프로 보여 준다.
e tload --version :: 버전 :: tload from procps-ng 4.0.4
e tload -d 2 :: 2초마다 갱신(대화형) ::
@watch :: watch [-n 초] [-d] 명령 :: 명령을 주기적으로 다시 실행해 화면을 갱신한다.
o -n 초 :: 간격(기본 2초)
o -d :: 바뀐 부분 강조
o -t :: 머리글 숨김
e watch -n 5 df -h :: 5초마다 디스크 확인 :: Every 5.0s: df -h                                ubuntu: Wed Dec 16 00:30:00 2026\n\nFilesystem                         Size  Used Avail Use% Mounted on\n/dev/mapper/ubuntu--vg-ubuntu--lv   12G  4.8G  6.2G  44% /
e watch -t date :: 머리글 없이 :: Wed Dec 16 00:30:00 UTC 2026
@pidwait :: pidwait 패턴 :: 이름이 맞는 프로세스가 끝날 때까지 기다린다.
e pidwait --version :: 버전 :: pidwait from procps-ng 4.0.4
e pidwait -x nonexistent :: 대상 없음 :: pidwait: no matching processes
## 프로세스 도구(psmisc) :: {n} (PSmisc) 23.7
@fuser :: fuser [-vmk] 파일|포트/tcp :: 파일이나 포트를 쓰는 프로세스를 찾는다.
o -v :: 자세히
o -m :: 마운트 지점 전체
o -k :: 해당 프로세스 종료
e fuser -v /var/log/syslog :: syslog 사용 프로세스 :: \n                     USER        PID ACCESS COMMAND\n/var/log/syslog:     syslog     1021 F.... rsyslogd
e fuser 22/tcp :: 22번 포트 사용 프로세스 :: 22/tcp:                981
@killall :: killall [-신호] 이름 :: 이름이 같은 프로세스에 모두 신호를 보낸다.
o -9 :: 강제 종료
o -u 사용자 :: 해당 사용자의 것만
o -v :: 보낸 결과 출력
e killall nginx :: nginx 종료 :: nginx: no process found
e killall -9 myapp :: 강제 종료 :: myapp: no process found
@pstree :: pstree [-p] [-u] [PID|사용자] :: 프로세스를 트리로 보여 준다.
o -p :: PID 표시
o -u :: 사용자 전환 표시
o -a :: 명령줄 인자 표시
e pstree :: 전체 트리 :: systemd─┬─agetty\n        ├─cron\n        ├─dbus-daemon\n        ├─rsyslogd───3*[{rsyslogd}]\n        ├─sshd───sshd───sshd───bash───pstree\n        └─systemd-journal
e pstree -p 1 :: PID와 함께 :: systemd(1)─┬─agetty(1130)\n           ├─cron(1087)\n           └─sshd(981)
@prtstat :: prtstat PID :: 프로세스의 /proc/PID/stat 정보를 읽기 쉽게 보여 준다.
e prtstat 1 :: init 정보 :: Process: systemd              State: S (sleeping)\n  CPU#:  0  TTY: 0:0  Threads: 1\nPolicy: normal    Nice: 0  Priority: 20
e prtstat --version :: 버전 :: prtstat (PSmisc) 23.7
@pslog :: pslog PID :: 프로세스가 연 로그 파일 경로를 보여 준다.
e pslog 1 :: init의 로그 :: 1: no log files
e pslog --version :: 버전 :: pslog (PSmisc) 23.7
@peekfd :: peekfd PID [fd...] :: 프로세스의 파일 기술자로 오가는 데이터를 엿본다.
e peekfd --version :: 버전 :: peekfd (PSmisc) 23.7
e sudo peekfd 1087 0 :: cron 입력 엿보기 ::
## 추적·모니터링
@lsof :: lsof [-i] [-p PID] [-u 사용자] :: 열린 파일과 소켓을 프로세스별로 보여 준다.
o -i :: 네트워크 연결만
o -p PID :: 프로세스 하나
o -u 사용자 :: 사용자 하나
o +D 경로 :: 디렉터리 아래 전체
e sudo lsof -i :22 :: 22번 포트 :: COMMAND PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\nsshd    981 root    3u  IPv4  20111      0t0  TCP *:ssh (LISTEN)\nsshd    981 root    4u  IPv6  20113      0t0  TCP *:ssh (LISTEN)
e lsof -u ubuntu :: ubuntu가 연 파일 :: COMMAND  PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\nbash    1650 ubuntu  cwd    DIR  252,0     4096 2621 /home/ubuntu
@strace :: strace [-p PID] [-f] [-e 시스템콜] 명령 :: 프로세스가 호출하는 시스템 콜을 추적한다.
o -p PID :: 실행 중인 프로세스에 붙기
o -f :: 자식 프로세스도 추적
o -e trace=file :: 파일 관련 호출만
o -c :: 호출 통계
e strace -e trace=openat cat /etc/hostname :: 열기 호출만 :: openat(AT_FDCWD, "/etc/hostname", O_RDONLY) = 3\nubuntu\n+++ exited with 0 +++
e strace -c ls :: 통계 :: % time     seconds  usecs/call     calls    errors syscall\n------ ----------- ----------- --------- --------- ----------------\n100.00    0.000412           9        43         3 total
@ltrace :: ltrace [-p PID] 명령 :: 프로세스가 호출하는 라이브러리 함수를 추적한다.
o -c :: 호출 통계
e ltrace --version :: 버전 :: ltrace version 0.7.3.
e ltrace -c ls :: 라이브러리 호출 통계 ::
@perf :: perf stat|top|record 명령 :: 커널과 CPU 성능 카운터로 프로파일링한다. linux-tools가 필요하다.
o stat :: 이벤트 통계
o top :: 실시간 상위 함수
o record :: 샘플 기록
e perf --version :: 버전 :: perf version 6.8.12
e perf stat ls :: 통계 :: WARNING: perf not found for kernel 6.8.0-31\n\n  You may need to install the following packages for this specific kernel:\n    linux-tools-6.8.0-31-generic\n    linux-cloud-tools-6.8.0-31-generic
@bpftrace :: bpftrace -e 'program' :: 한 줄 스크립트로 커널을 동적으로 추적한다(eBPF).
o -e 식 :: 실행할 프로그램
o -l :: 사용 가능한 프로브 목록
e bpftrace --version :: 버전 :: bpftrace v0.20.2
e sudo bpftrace -l 'tracepoint:syscalls:sys_enter_open*' :: 프로브 찾기 :: tracepoint:syscalls:sys_enter_open\ntracepoint:syscalls:sys_enter_open_by_handle_at\ntracepoint:syscalls:sys_enter_openat\ntracepoint:syscalls:sys_enter_openat2
@htop :: htop [-u 사용자] :: 색과 막대로 보는 대화형 프로세스 뷰어. 설치가 필요하다.
o -u 사용자 :: 사용자 프로세스만
o -d 단위 :: 갱신 주기(1/10초)
e htop --version :: 버전 :: htop 3.3.0
e htop -u ubuntu :: ubuntu 프로세스 ::
@iotop :: iotop [-oPa] :: 프로세스별 디스크 I/O를 실시간으로 보여 준다.
o -o :: I/O 있는 프로세스만
o -b :: 일괄 출력
e sudo iotop -b -n 1 :: 한 번 출력 :: Total DISK READ:         0.00 B/s | Total DISK WRITE:         0.00 B/s\nCurrent DISK READ:       0.00 B/s | Current DISK WRITE:       0.00 B/s\n    TID  PRIO  USER     DISK READ DISK WRITE>    COMMAND
e iotop --version :: 버전 :: iotop 0.6
@iftop :: iftop [-i 인터페이스] :: 연결별 네트워크 대역폭을 실시간으로 보여 준다.
o -i 이름 :: 인터페이스
o -n :: 이름 조회 안 함
e iftop --version :: 버전 :: iftop: display bandwidth usage on an interface by host\n\nCopyright (c) 2002 Paul Warren <pdw@ex-parrot.com> and contributors
e sudo iftop -i enp0s3 -t -s 1 :: 텍스트 모드 한 번 :: interface: enp0s3\nIP address is: 192.168.0.50
@nethogs :: nethogs [인터페이스] :: 프로세스별 네트워크 사용량을 보여 준다.
o -t :: 추적 모드
e nethogs -V :: 버전 :: version 0.8.7
e sudo nethogs -t enp0s3 :: 텍스트 추적 :: Refreshing:\nunknown TCP/0/0\t0\t0
@nload :: nload [인터페이스] :: 인터페이스별 송수신 그래프를 보여 준다.
e nload --version :: 버전 :: nload version 0.7.4
e nload enp0s3 :: 인터페이스 대역폭 ::
@vnstat :: vnstat [-d|-m|-h] :: 인터페이스별 네트워크 사용량을 일/월/시간 단위로 기록해 보여 준다.
o -d :: 일별
o -m :: 월별
o -h :: 시간별
e vnstat --version :: 버전 :: vnStat 2.12 by Teemu Toivola <tst at iki dot fi>
e vnstat -d :: 일별 사용량 :: Error: Unable to read database "/var/lib/vnstat/vnstat.db": No such file or directory

## 통계 수집(sysstat) :: sysstat version 12.6.1
@sar :: sar [-u|-r|-b|-n DEV] [간격 [횟수]] :: 시스템 활동(CPU, 메모리, 디스크, 네트워크) 통계를 수집하고 보여 준다.
o -u :: CPU 사용률
o -r :: 메모리 사용률
o -b :: 디스크 I/O
o -n DEV :: 네트워크 인터페이스
e sar -u 1 1 :: CPU 한 번 측정 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM     CPU     %user     %nice   %system   %iowait    %steal     %idle\n12:30:01 AM     all      0.50      0.00      0.50      0.00      0.00     99.00\nAverage:        all      0.50      0.00      0.50      0.00      0.00     99.00
e sar -r 1 1 :: 메모리 한 번 측정 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM kbmemfree   kbavail kbmemused  %memused kbbuffers  kbcached  kbcommit   %commit  kbactive   kbinact   kbdirty\n12:30:01 AM    802316   1301988    741212     47.84     42980    559712   1423676     39.27    392036    501884       112
@iostat :: iostat [-xz] [-d] [간격 [횟수]] :: CPU 사용률과 디스크별 입출력 통계를 보여 준다.
o -x :: 확장 통계
o -d :: 디스크만
o -z :: 활동 없는 장치 생략
e iostat -d :: 디스크 통계 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\nDevice             tps    kB_read/s    kB_wrtn/s    kB_dscd/s    kB_read    kB_wrtn    kB_dscd\nsda               4.12        98.31        41.07         0.00     812340     339012          0
e iostat -x 1 1 :: 확장 통계 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\navg-cpu:  %user   %nice %system %iowait  %steal   %idle\n           0.52    0.01    0.43    0.08    0.00   98.96
@mpstat :: mpstat [-P ALL] [간격 [횟수]] :: CPU별 사용률을 보여 준다.
o -P ALL :: 모든 CPU
e mpstat :: 전체 평균 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM  CPU    %usr   %nice    %sys %iowait    %irq   %soft  %steal  %guest  %gnice   %idle\n12:30:00 AM  all    0.52    0.01    0.43    0.08    0.00    0.03    0.00    0.00    0.00   98.93
e mpstat -P ALL :: CPU별 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM  CPU    %usr   %nice    %sys %iowait    %irq   %soft  %steal  %guest  %gnice   %idle\n12:30:00 AM  all    0.52    0.01    0.43    0.08    0.00    0.03    0.00    0.00    0.00   98.93\n12:30:00 AM    0    0.52    0.01    0.43    0.08    0.00    0.03    0.00    0.00    0.00   98.93
@pidstat :: pidstat [-u|-r|-d] [간격 [횟수]] :: 프로세스별 CPU, 메모리, I/O 통계를 보여 준다.
o -u :: CPU
o -r :: 메모리
o -d :: 디스크 I/O
e pidstat 1 1 :: CPU 한 번 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM   UID       PID    %usr %system  %guest   %wait    %CPU   CPU  Command\nAverage:        0         1    0.00    0.00    0.00    0.00    0.00     -  systemd
e pidstat -r 1 1 :: 메모리 :: Linux 6.8.0-31-generic (ubuntu) \t12/16/2026 \t_x86_64_\t(1 CPU)\n\n12:30:00 AM   UID       PID  minflt/s  majflt/s     VSZ     RSS   %MEM  Command\nAverage:        0         1      0.00      0.00  167264   12872   0.83  systemd
@sadf :: sadf [-d] [파일] :: sar 데이터를 CSV, JSON 등으로 바꿔 출력한다.
o -d :: 세미콜론 구분 데이터
o -j :: JSON
e sadf --version :: 버전 :: sysstat version 12.6.1
e sadf -d :: 데이터 덤프 :: Cannot open /var/log/sysstat/sa16: No such file or directory
@cifsiostat :: cifsiostat [간격] :: CIFS(SMB) 마운트의 입출력 통계를 보여 준다.
e cifsiostat --version :: 버전 :: sysstat version 12.6.1
e cifsiostat :: 통계 ::
@nfsiostat :: nfsiostat [간격] :: NFS 마운트의 입출력 통계를 보여 준다.
e nfsiostat --version :: 버전 :: nfsiostat 1.0
e nfsiostat :: 통계 ::

## systemd 보조 :: systemd 255 (255.4-1ubuntu8)
@busctl :: busctl [list|tree|introspect] :: D-Bus 서비스를 조회하고 호출한다.
o list :: 이름 목록
o tree :: 객체 트리
e busctl list :: D-Bus 이름 목록 :: NAME                          PID PROCESS         USER    CONNECTION    UNIT            SESSION DESCRIPTION\n:1.0                           1 systemd         root    :1.0          init.scope      -       -\norg.freedesktop.systemd1        1 systemd         root    :1.0          init.scope      -       -
e busctl --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@networkctl :: networkctl [list|status] :: systemd-networkd가 관리하는 링크 상태를 보여 준다.
o list :: 링크 목록
o status :: 상태 상세
e networkctl list :: 링크 목록 :: IDX LINK   TYPE     OPERATIONAL SETUP\n  1 lo     loopback carrier     unmanaged\n  2 enp0s3 ether    routable    configured\n\n2 links listed.
e networkctl status :: 전체 상태 :: ●        State: routable\n  Online state: online\n     Address: 192.168.0.50 on enp0s3\n     Gateway: 192.168.0.1 on enp0s3
@localectl :: localectl [status|set-locale|set-keymap] :: 시스템 로케일과 키보드 배열을 보거나 바꾼다.
o status :: 현재 설정
o list-locales :: 사용 가능한 로케일
e localectl status :: 로케일 상태 :: System Locale: LANG=en_US.UTF-8\n    VC Keymap: n/a\n   X11 Layout: n/a
e localectl list-locales :: 로케일 목록 :: C.UTF-8\nen_US.UTF-8
@systemd-cat :: systemd-cat [-t 식별자] 명령 :: 명령의 출력을 저널에 보낸다.
o -t 식별자 :: 저널 식별자
o -p 우선순위 :: 우선순위
e systemd-cat -t myjob echo hello :: 저널에 기록 :: hello
e systemd-cat --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-run :: systemd-run [--unit=이름] [--on-active=시간] 명령 :: 명령을 임시 서비스나 타이머로 실행한다.
o --unit=이름 :: 유닛 이름
o --on-active=시간 :: 지정 시간 뒤 실행
o --scope :: 스코프로 실행
e sudo systemd-run --unit=demo sleep 60 :: 임시 서비스 :: Running as unit: demo.service
e sudo systemd-run --on-active=30 /bin/true :: 30초 뒤 실행 :: Running timer as unit: run-r3b1c2d4e5f60718.timer\nWill run service as unit: run-r3b1c2d4e5f60718.service
@systemd-cgls :: systemd-cgls [유닛] :: cgroup 계층을 트리로 보여 준다.
e systemd-cgls --no-pager :: 전체 트리 :: Control group /:\n-.slice\n├─user.slice\n│ └─user-1000.slice\n│   ├─session-1.scope\n│   └─user@1000.service\n├─init.scope\n│ └─1 /sbin/init\n└─system.slice\n  ├─cron.service\n  ├─ssh.service\n  └─rsyslog.service
e systemd-cgls --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-cgtop :: systemd-cgtop [-n 횟수] :: cgroup별 자원 사용량을 top처럼 보여 준다.
o -n 횟수 :: 갱신 횟수
o -m :: 메모리 순
e systemd-cgtop -n 1 :: 한 번 출력 :: CGroup                                  Tasks   %CPU   Memory  Input/s Output/s\n/                                          71    1.4   421.3M        -        -\nsystem.slice                               24    0.3   212.5M        -        -
e systemd-cgtop --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-delta :: systemd-delta [--type=종류] :: 기본 설정과 덮어쓴 설정의 차이를 보여 준다.
o --type=overridden :: 덮어쓴 것만
e systemd-delta --type=overridden :: 덮어쓴 유닛 :: [OVERRIDDEN] /etc/systemd/system/getty@tty1.service.d/override.conf → /usr/lib/systemd/system/getty@.service\n\n1 overridden configuration files found.
e systemd-delta --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-detect-virt :: systemd-detect-virt [-c|-v] :: 가상화 환경(VM, 컨테이너)을 알려 준다.
o -v :: VM만 확인
o -c :: 컨테이너만 확인
e systemd-detect-virt :: 가상화 종류 :: oracle
e systemd-detect-virt -c :: 컨테이너 여부 :: none
@systemd-escape :: systemd-escape [-p] 문자열 :: 유닛 이름에 쓸 수 있게 문자열을 이스케이프한다.
o -p :: 경로로 처리
o -u :: 역변환
e systemd-escape -p /var/lib/app :: 경로 이스케이프 :: var-lib-app
e systemd-escape "a b" :: 공백 이스케이프 :: a\\x20b
@systemd-id128 :: systemd-id128 new|machine-id :: 128비트 ID를 만들거나 보여 준다.
o new :: 새 ID
o machine-id :: 이 시스템의 머신 ID
e systemd-id128 machine-id :: 머신 ID :: 4f1c2a9e7b3d4c68a05e1d92b7f3c8a4
e systemd-id128 --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-inhibit :: systemd-inhibit --what=종류 명령 :: 절전, 종료 같은 동작을 명령이 끝날 때까지 막는다.
o --what=shutdown :: 종료 억제
o --list :: 현재 억제 목록
e systemd-inhibit --list :: 억제 목록 :: WHO                 UID USER   PID COMM            WHAT     WHY                       MODE\nUnattended Upgrades Shutdown 0 root 892 unattended-upgr shutdown Stop ongoing upgrades or perform upgrades before shutdown delay\n\n1 inhibitors listed.
e systemd-inhibit --what=shutdown echo safe :: 종료 막고 실행 :: safe
@systemd-machine-id-setup :: systemd-machine-id-setup :: /etc/machine-id를 만들거나 확인한다.
e sudo systemd-machine-id-setup --print :: 현재 ID :: 4f1c2a9e7b3d4c68a05e1d92b7f3c8a4
e systemd-machine-id-setup --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-mount :: systemd-mount [--list] 장치 경로 :: 마운트와 자동 마운트를 systemd 유닛으로 만든다.
o --list :: 마운트 가능한 장치 목록
e systemd-mount --list :: 목록 :: 0 listed.
e systemd-mount --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-umount :: systemd-umount 경로 :: systemd-mount로 만든 마운트를 푼다.
e systemd-umount --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo systemd-umount /mnt/data :: 언마운트 :: Failed to stop mnt-data.mount: Unit mnt-data.mount not loaded.
@systemd-notify :: systemd-notify --ready|--status=문자열 :: 서비스가 systemd에 상태를 알린다.
o --ready :: 준비 완료
o --status=문자열 :: 상태 메시지
e systemd-notify --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-notify --ready :: 준비 알림(서비스 밖) ::
@systemd-path :: systemd-path [이름] :: systemd가 쓰는 표준 경로를 보여 준다.
e systemd-path temporary :: 임시 경로 :: /tmp
e systemd-path system-state-logs :: 로그 경로 :: /var/log
@systemd-ask-password :: systemd-ask-password [안내문] :: 비밀번호를 물어 표준 출력으로 내보낸다.
e systemd-ask-password --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-ask-password --help :: 도움말 ::
@systemd-tmpfiles :: systemd-tmpfiles --create|--clean :: 임시 파일과 디렉터리를 설정에 맞게 만들고 정리한다.
o --create :: 설정대로 생성
o --clean :: 오래된 파일 삭제
e sudo systemd-tmpfiles --create :: 생성 ::
e systemd-tmpfiles --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-sysusers :: systemd-sysusers [설정] :: 선언된 시스템 사용자와 그룹을 만든다.
e systemd-sysusers --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo systemd-sysusers :: 설정 적용 ::
@systemd-creds :: systemd-creds encrypt|decrypt :: 서비스 자격 증명을 암호화한다.
e systemd-creds --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-creds has-tpm2 :: TPM2 확인 :: no
@systemd-socket-activate :: systemd-socket-activate -l 포트 명령 :: 소켓 활성화를 흉내 내어 명령을 시험한다.
e systemd-socket-activate --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-socket-activate -l 8080 cat :: 8080 포트 대기 :: Listening on [::]:8080 as 3.
@systemd-firstboot :: systemd-firstboot [--prompt] :: 첫 부팅 때 호스트 이름, 시간대 등을 정한다.
e systemd-firstboot --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo systemd-firstboot --timezone=UTC :: 시간대 지정 :: Failed to set timezone: File exists
@systemd-repart :: systemd-repart [장치] :: 정의된 규칙대로 파티션을 만들거나 늘린다.
e systemd-repart --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo systemd-repart --dry-run=yes :: 시험 실행 :: Root file system is not on a block device.
@systemd-sysext :: systemd-sysext status|merge|unmerge :: 시스템 확장 이미지를 /usr에 겹쳐 붙인다.
o status :: 상태
e systemd-sysext status :: 상태 :: HIERARCHY EXTENSIONS SINCE\n/opt      none       -\n/usr      none       -
e systemd-sysext --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-confext :: systemd-confext status|merge :: /etc에 설정 확장 이미지를 겹쳐 붙인다.
o status :: 상태
e systemd-confext status :: 상태 :: HIERARCHY EXTENSIONS SINCE\n/etc      none       -
e systemd-confext --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-cryptsetup :: systemd-cryptsetup attach 이름 장치 :: systemd가 암호화 장치를 여는 도구. 직접 쓰는 일은 드물다.
e systemd-cryptsetup --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-cryptsetup --help :: 도움말 ::
@systemd-cryptenroll :: systemd-cryptenroll [--tpm2-device=auto] 장치 :: LUKS 장치에 TPM2, FIDO2 같은 열쇠를 등록한다.
e systemd-cryptenroll --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-cryptenroll --tpm2-device=list :: TPM2 장치 목록 :: No suitable TPM2 devices found.
@systemd-ac-power :: systemd-ac-power [-v] :: AC 전원이 연결됐는지 알려 준다.
o -v :: 결과를 글자로 출력
e systemd-ac-power -v :: 전원 상태 :: yes
e systemd-ac-power --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@systemd-stdio-bridge :: systemd-stdio-bridge :: 표준 입출력을 D-Bus 버스에 연결한다.
e systemd-stdio-bridge --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-stdio-bridge --help :: 도움말 ::
@systemd-tty-ask-password-agent :: systemd-tty-ask-password-agent --query :: 대기 중인 비밀번호 요청에 터미널로 답한다.
e systemd-tty-ask-password-agent --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e systemd-tty-ask-password-agent --list :: 요청 목록 ::
@varlinkctl :: varlinkctl info|call 주소 :: Varlink 인터페이스를 조회하고 호출한다.
e varlinkctl --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e varlinkctl info /run/systemd/io.systemd.Hostname :: 서비스 정보 :: Vendor: The systemd Project\n  Product: systemd (systemd-hostnamed)\n  Version: 255.4-1ubuntu8
@kernel-install :: kernel-install add|remove 버전 이미지 :: 부팅 항목에 커널을 추가하거나 뺀다.
e kernel-install --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo kernel-install inspect :: 설정 확인 ::
@runlevel :: runlevel :: 이전과 현재 런레벨을 보여 준다. systemd에서는 호환용이다.
e runlevel :: 현재 런레벨 :: N 5
e runlevel --help :: 도움말 ::
@!telinit :: telinit 런레벨 :: 런레벨을 바꾼다. systemd 타깃으로 대응된다.
e sudo telinit 3 :: 멀티유저 모드 ::
e telinit --help :: 도움말 ::
@!init :: init [0-6] :: 런레벨을 바꾼다. 0은 종료, 6은 재부팅. 실제 init은 systemd다.
e sudo init 0 :: 종료 ::
e init --help :: 도움말 ::
@!halt :: halt [-p] :: 시스템을 멈춘다.
o -p :: 전원 끄기
e sudo halt -p :: 전원 끄기 ::
e halt --help :: 도움말 ::

## 로그·예약 작업
@logrotate :: logrotate [-df] 설정파일 :: 로그 파일을 설정대로 순환, 압축, 삭제한다.
o -d :: 시험(바꾸지 않음)
o -f :: 강제 실행
o -v :: 자세히
e sudo logrotate -d /etc/logrotate.conf :: 시험 실행 :: WARNING: logrotate in debug mode does nothing except printing debug messages!  Consider using verbose mode (-v) instead if this is not what you want.\n\nreading config file /etc/logrotate.conf\nSkipping 'apt' because parent directory has insecure permissions
e logrotate --version :: 버전 :: logrotate 3.21.0
@!anacron :: anacron [-fn] :: 꺼져 있어서 놓친 정기 작업을 나중에 실행한다.
o -f :: 시간 무시하고 실행
o -n :: 대기 없이 즉시
e sudo anacron -T :: 설정 검사 ::
e anacron --version :: 버전 :: anacron 2.3
@at :: at 시각 :: 지정한 시각에 한 번 실행할 작업을 예약한다. 표준 입력으로 명령을 받는다.
o -l :: 예약 목록
o -d 번호 :: 예약 삭제
o -f 파일 :: 명령 파일
e at -l :: 예약 목록 ::
e at now + 1 minute :: 1분 뒤 예약 :: warning: commands will be executed using /bin/sh\njob 1 at Wed Dec 16 00:31:00 2026
@atq :: atq :: 예약된 at 작업을 보여 준다.
e atq :: 대기 목록 ::
e atq -q a :: 큐 a만 ::
@atrm :: atrm 작업번호... :: 예약된 at 작업을 지운다.
e atrm 1 :: 작업 삭제 :: Cannot find jobid 1
e atrm --help :: 도움말 ::
@batch :: batch :: 시스템 부하가 낮아지면 실행할 작업을 예약한다.
e batch :: 대기 입력(표준 입력 필요) :: warning: commands will be executed using /bin/sh
e batch --help :: 도움말 ::
@!atd :: atd [-l 부하] :: at 작업을 실행하는 데몬.
e atd -V :: 버전 :: atd 3.2.5
e atd --help :: 도움말 ::
@!cron :: cron [-f] :: 정기 작업을 실행하는 데몬. 보통 systemd가 시작한다.
e cron --help :: 도움말 ::
e cron -V :: 버전 :: cron 3.0pl1
@run-parts :: run-parts [--test] 디렉터리 :: 디렉터리 안의 실행 파일을 순서대로 실행한다. cron.daily 등에 쓰인다.
o --test :: 실행하지 않고 목록만
o --list :: 이름 목록
e run-parts --test /etc/cron.daily :: 실행 대상 :: /etc/cron.daily/apport\n/etc/cron.daily/apt-compat\n/etc/cron.daily/dpkg\n/etc/cron.daily/logrotate\n/etc/cron.daily/man-db
e run-parts --list /etc/update-motd.d :: 이름 목록 :: /etc/update-motd.d/00-header\n/etc/update-motd.d/10-help-text
@!rsyslogd :: rsyslogd [-N 레벨] :: 시스템 로그 데몬. -N1로 설정만 검사한다.
o -N1 :: 설정 검사
e sudo rsyslogd -N1 :: 설정 검사 :: rsyslogd: version 8.2312.0, config validation run (level 1), master config /etc/rsyslog.conf\nrsyslogd: End of config validation run. Bye.
e rsyslogd -v :: 버전 :: rsyslogd  8.2312.0 (aka 2023.12) compiled with:
@savelog :: savelog [-n] [-c 개수] 파일 :: 로그 파일을 번호를 붙여 보관하고 새 파일을 만든다.
o -c 개수 :: 보관 개수
e savelog --help :: 도움말 ::
e sudo savelog -c 3 /var/log/test.log :: 3개 보관 ::
@lastlog :: lastlog [-u 사용자] :: 모든 사용자의 마지막 로그인 시각을 보여 준다.
o -u 사용자 :: 한 사용자
o -t 일수 :: 최근 며칠
e lastlog -u ubuntu :: ubuntu의 마지막 로그인 :: Username         Port     From             Latest\nubuntu           pts/0    192.168.0.10     Wed Dec 16 00:12:41 +0000 2026
e lastlog -t 1 :: 최근 하루 :: Username         Port     From             Latest\nubuntu           pts/0    192.168.0.10     Wed Dec 16 00:12:41 +0000 2026
@!faillog :: faillog [-a] [-u 사용자] :: 로그인 실패 횟수를 보여 준다.
o -a :: 전체
o -r :: 초기화
e sudo faillog -a :: 전체 :: Login       Failures Maximum Latest                   On\nroot            0        0   01/01/70 00:00:00 +0000\nubuntu          0        0   01/01/70 00:00:00 +0000
e faillog --help :: 도움말 ::
@ausearch :: ausearch [-m 종류] [-ts 시각] :: auditd 로그에서 이벤트를 찾는다.
o -m 종류 :: 메시지 종류(USER_LOGIN 등)
o -ts 시각 :: 시작 시각(today, recent)
e sudo ausearch -m USER_LOGIN -ts today :: 오늘 로그인 :: <no matches>
e ausearch --version :: 버전 :: ausearch version 3.1.2
`;
