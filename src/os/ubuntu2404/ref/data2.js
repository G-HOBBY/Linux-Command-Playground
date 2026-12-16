// util-linux, 커널 모듈, 하드웨어 조회
export default String.raw`
## 시스템 도구(util-linux) :: {n} from util-linux 2.39.3
@lsmem :: lsmem [-a] [-o 열] :: 메모리 블록 범위와 온라인 상태를 보여 준다.
o -a :: 오프라인 블록도 표시
o --summary :: 요약만
e lsmem :: 메모리 블록 :: RANGE                                 SIZE  STATE REMOVABLE BLOCK\n0x0000000000000000-0x000000007fffffff    2G online       yes  0-15\n\nMemory block size:       128M\nTotal online memory:       2G\nTotal offline memory:      0B
e lsmem --summary :: 요약만 :: Memory block size:       128M\nTotal online memory:       2G\nTotal offline memory:      0B
@lsns :: lsns [-t 종류] :: 프로세스가 속한 네임스페이스 목록을 보여 준다.
o -t 종류 :: mnt, net, pid 등으로 제한
e sudo lsns -t net :: 네트워크 네임스페이스 ::
e lsns --version :: 버전 :: lsns from util-linux 2.39.3
@lslocks :: lslocks [-p PID] :: 시스템에 걸린 파일 잠금을 보여 준다.
o -p PID :: 특정 프로세스만
e lslocks :: 잠금 목록 :: COMMAND           PID  TYPE SIZE MODE  M START END PATH\ncron            1087 FLOCK   4B WRITE 0     0   0 /run/crond.pid
e lslocks --version :: 버전 :: lslocks from util-linux 2.39.3
@lslogins :: lslogins [-u] [사용자] :: 계정 정보를 목록으로 보여 준다.
o -u :: 일반 사용자만
o -s :: 시스템 계정만
e lslogins -u :: 일반 사용자 :: UID USER   PROC PWD-LOCK PWD-DENY LAST-LOGIN GECOS\n1000 ubuntu    4         0        0 Dec16 00:12 Ubuntu
e lslogins ubuntu :: 사용자 하나 :: Username:                          ubuntu\nUID:                               1000\nPrimary group:                     ubuntu
@lsipc :: lsipc [-m|-q|-s] :: 공유 메모리, 메시지 큐, 세마포어를 요약해 보여 준다.
o -m :: 공유 메모리
o -q :: 메시지 큐
o -s :: 세마포어
e lsipc -m :: 공유 메모리 목록 :: KEY        ID      PERMS  OWNER SIZE NATTCH STATUS CTIME COMMAND
e lsipc --version :: 버전 :: lsipc from util-linux 2.39.3
@ipcs :: ipcs [-m|-q|-s|-a] :: 시스템 V IPC 자원 상태를 보여 준다.
o -a :: 모두
o -m :: 공유 메모리
e ipcs -a :: 전체 :: \n------ Message Queues --------\nkey        msqid      owner      perms      used-bytes   messages\n\n------ Shared Memory Segments --------\nkey        shmid      owner      perms      bytes      nattch     status\n\n------ Semaphore Arrays --------\nkey        semid      owner      perms      nsems
e ipcs -m :: 공유 메모리만 :: \n------ Shared Memory Segments --------\nkey        shmid      owner      perms      bytes      nattch     status
@ipcrm :: ipcrm [-m ID|-q ID|-s ID] :: IPC 자원을 지운다.
o -m ID :: 공유 메모리 삭제
o -q ID :: 메시지 큐 삭제
e ipcrm -m 0 :: 공유 메모리 삭제 :: ipcrm: invalid id: 0
e ipcrm --version :: 버전 :: ipcrm from util-linux 2.39.3
@ipcmk :: ipcmk [-M 크기|-Q|-S 개수] :: IPC 자원을 만든다.
o -M 크기 :: 공유 메모리
o -Q :: 메시지 큐
e ipcmk -M 1024 :: 1KiB 공유 메모리 :: Shared memory id: 0
e ipcmk -Q :: 메시지 큐 :: Message queue id: 0
@mcookie :: mcookie :: 무작위 128비트 쿠키(32자리 16진)를 만든다.
e mcookie :: 새 쿠키 :: 9b5c1e3f4a7d2c8e0f6b1a3d5e7c9f21
e mcookie --version :: 버전 :: mcookie from util-linux 2.39.3
@mountpoint :: mountpoint [-q] 경로 :: 경로가 마운트 지점인지 알려 준다.
o -q :: 출력 없이 종료 코드만
o -d :: 장치 번호 출력
e mountpoint /boot :: 마운트 지점 :: /boot is a mountpoint
e mountpoint /home :: 일반 디렉터리 :: /home is not a mountpoint
@namei :: namei [-lmov] 경로 :: 경로의 각 구성 요소를 따라가며 종류와 권한을 보여 준다.
o -l :: 긴 형식
o -m :: 권한만
e namei /etc/hostname :: 경로 추적 :: f: /etc/hostname\n d /\n d etc\n - hostname
e namei -l /etc/hostname :: 권한과 소유자 :: f: /etc/hostname\ndrwxr-xr-x root root /\ndrwxr-xr-x root root etc\n-rw-r--r-- root root hostname
@!nsenter :: nsenter -t PID [-n|-m|-p] 명령 :: 다른 프로세스의 네임스페이스에 들어가 명령을 실행한다.
o -t PID :: 대상 프로세스
o -n :: 네트워크 네임스페이스
o -m :: 마운트 네임스페이스
e sudo nsenter -t 1 -n ip addr :: 호스트 네트워크에서 확인 ::
e nsenter --version :: 버전 :: nsenter from util-linux 2.39.3
@!unshare :: unshare [-mnpuiU] 명령 :: 새 네임스페이스를 만들어 명령을 실행한다.
o -n :: 새 네트워크 네임스페이스
o -m :: 새 마운트 네임스페이스
o -p -f :: 새 PID 네임스페이스
e sudo unshare -n ip link :: 격리된 네트워크 :: 1: lo: <LOOPBACK> mtu 65536 qdisc noop state DOWN mode DEFAULT group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
e unshare --version :: 버전 :: unshare from util-linux 2.39.3
@setsid :: setsid [-f] 명령 :: 새 세션을 만들어 명령을 실행한다. 터미널에서 분리할 때 쓴다.
o -f :: 항상 fork
o -w :: 끝날 때까지 기다림
e setsid -f sleep 100 :: 분리해서 실행 ::
e setsid --version :: 버전 :: setsid from util-linux 2.39.3
@taskset :: taskset [-cp] [CPU목록] [PID|명령] :: 프로세스의 CPU 친화도를 보거나 지정한다.
o -c :: CPU를 번호 목록으로
o -p PID :: 실행 중인 프로세스
e taskset -p 1 :: init의 친화도 :: pid 1's current affinity mask: 1
e taskset -c 0 echo hi :: CPU 0에서 실행 :: hi
@chrt :: chrt [-fr] 우선순위 명령 :: 실시간 스케줄링 정책과 우선순위를 보거나 지정한다.
o -p PID :: 실행 중인 프로세스
o -f :: SCHED_FIFO
o -m :: 정책별 우선순위 범위
e chrt -p 1 :: init의 정책 :: pid 1's current scheduling policy: SCHED_OTHER\npid 1's current scheduling priority: 0
e chrt -m :: 우선순위 범위 :: SCHED_OTHER min/max priority\t: 0/0\nSCHED_FIFO min/max priority\t: 1/99\nSCHED_RR min/max priority\t: 1/99\nSCHED_BATCH min/max priority\t: 0/0\nSCHED_IDLE min/max priority\t: 0/0\nSCHED_DEADLINE min/max priority\t: 0/0
@ionice :: ionice [-c 클래스] [-n 값] [-p PID] [명령] :: 디스크 I/O 우선순위를 보거나 지정한다.
o -c 3 :: idle 클래스
o -n 값 :: 0(높음)에서 7(낮음)
o -p PID :: 실행 중인 프로세스
e ionice -p 1 :: init의 I/O 우선순위 :: none: prio 4
e ionice -c 3 echo idle :: idle 클래스로 실행 :: idle
@!renice :: renice -n 값 -p PID :: 실행 중인 프로세스의 nice 값을 바꾼다.
o -n 값 :: 새 nice 값
o -p PID :: 대상 프로세스
o -u 사용자 :: 사용자의 모든 프로세스
e sudo renice -n 5 -p 1 :: nice 5로 :: 1 (process ID) old priority 0, new priority 5
e renice --version :: 버전 :: renice from util-linux 2.39.3
@choom :: choom -p PID [-n 값] :: OOM 킬러가 보는 oom_score_adj를 보거나 바꾼다.
o -p PID :: 대상 프로세스
o -n 값 :: 조정값(-1000..1000)
e choom -p 1 :: init의 OOM 점수 :: pid 1's current OOM score: 0\npid 1's current OOM score adjust value: 0
e choom --version :: 버전 :: choom from util-linux 2.39.3
@prlimit :: prlimit [--pid PID] [--nofile] :: 프로세스의 자원 제한을 보거나 바꾼다.
o --pid PID :: 대상 프로세스
o --nofile :: 열린 파일 수 제한
e prlimit --pid 1 --nofile :: init의 파일 수 제한 :: RESOURCE DESCRIPTION               SOFT   HARD UNITS\nNOFILE   max number of open files 1024 524288 files
e prlimit --version :: 버전 :: prlimit from util-linux 2.39.3
@flock :: flock [-nx] 잠금파일 명령 :: 파일 잠금을 잡고 명령을 실행한다. 크론 중복 실행 방지에 쓴다.
o -n :: 잠금을 못 잡으면 바로 실패
o -w 초 :: 대기 제한 시간
e flock -n /tmp/job.lock echo run :: 잠금 잡고 실행 :: run
e flock --version :: 버전 :: flock from util-linux 2.39.3
@fallocate :: fallocate -l 크기 파일 :: 파일 공간을 미리 할당한다. 큰 빈 파일을 빠르게 만든다.
o -l 크기 :: 크기(K, M, G)
o -d :: 구멍 뚫기(0으로 된 구간 반환)
e fallocate -l 1M big.img :: 1MiB 파일 ::
e fallocate --version :: 버전 :: fallocate from util-linux 2.39.3
@getopt :: getopt -o 짧은옵션 -l 긴옵션 -- 인자... :: 스크립트에서 옵션을 정규화해 준다.
o -o 문자열 :: 짧은 옵션 정의
o -l 목록 :: 긴 옵션 정의
e getopt -o ab -- -a -b x :: 옵션 정규화 :: " -a -b -- 'x'"
e getopt --version :: 버전 :: getopt from util-linux 2.39.3
@hardlink :: hardlink [-nv] 디렉터리 :: 내용이 같은 파일을 하드 링크로 합쳐 공간을 줄인다.
o -n :: 실제로 바꾸지 않고 시험
o -v :: 자세히
e hardlink -n /usr/share/doc :: 시험 실행 :: Mode:     dry-run\nFiles:    3126\nLinked:   0 files\nCompared: 0 files\nSaved:    0 B\nDuration: 0.04 seconds
e hardlink --version :: 버전 :: hardlink from util-linux 2.39.3
@look :: look 접두어 [파일] :: 정렬된 파일에서 접두어로 시작하는 줄을 찾는다.
e look ubu /etc/hostname :: ubu로 시작하는 줄 :: ubuntu
e look --version :: 버전 :: look from util-linux 2.39.3
@col :: col [-bx] :: 줄 바꿈 제어 문자를 정리한다. man 출력을 일반 텍스트로 바꿀 때 쓴다.
o -b :: 백스페이스 제거
o -x :: 탭을 공백으로
e col --version :: 버전 :: col from util-linux 2.39.3
e col -bx :: 입력 정리(표준 입력 필요) ::
@colcrt :: colcrt [-] [파일] :: nroff 출력의 밑줄을 별도 줄로 보여 준다.
e colcrt --version :: 버전 :: colcrt from util-linux 2.39.3
e colcrt - :: 밑줄 없이 ::
@colrm :: colrm [시작 [끝]] :: 각 줄에서 지정한 열 범위를 지운다.
e colrm --version :: 버전 :: colrm from util-linux 2.39.3
e colrm 3 :: 3열부터 삭제(표준 입력) ::
@ul :: ul [-t 터미널] :: 밑줄 문자를 터미널 제어 문자로 바꾼다.
o -i :: 밑줄을 _ 줄로 표시
e ul --version :: 버전 :: ul from util-linux 2.39.3
e ul -i :: 밑줄을 별도 줄로 ::
@rename :: rename [-nv] 's/찾기/바꿀말/' 파일... :: 파일 이름을 펄 치환식으로 한꺼번에 바꾼다(rename 패키지).
o -v :: 바뀐 이름 출력
o -n :: 시험만
e rename -v 's/.txt/.md/' a.txt :: 확장자 바꾸기 :: a.txt renamed as a.md
e rename -n 's/log/bak/' app.log :: 시험 실행 :: rename(app.log, app.bak)
@rename.ul :: rename.ul 찾기 바꿀말 파일... :: 파일 이름의 첫 일치 문자열을 바꾼다(util-linux 판).
o -v :: 바뀐 이름 출력
o -n :: 시험만
e rename.ul -v .txt .md a.txt :: 확장자 바꾸기 :: a.txt -> a.md
e rename.ul -n log bak app.log :: 시험 실행 :: app.log -> app.bak
@script :: script [-a] [-c 명령] [파일] :: 터미널 세션을 파일로 기록한다.
o -a :: 파일에 이어쓰기
o -c 명령 :: 명령 하나만 기록
o -q :: 시작과 종료 메시지 생략
e script -q session.log :: 기록 시작 ::
e script -c "ls /etc/hostname" out.log :: 명령 기록 :: Script started, output log file is 'out.log'.\n/etc/hostname\nScript done.
@scriptreplay :: scriptreplay -t 타이밍파일 [로그] :: script가 기록한 세션을 재생한다.
o -t 파일 :: 타이밍 파일
e scriptreplay --version :: 버전 :: scriptreplay from util-linux 2.39.3
e scriptreplay -t time.log session.log :: 재생 ::
@scriptlive :: scriptlive -t 타이밍파일 [로그] :: 기록된 세션을 재생하면서 실제로 명령을 다시 실행한다.
e scriptlive --version :: 버전 :: scriptlive from util-linux 2.39.3
e scriptlive -t time.log session.log :: 재실행 ::
@wall :: wall [메시지] :: 로그인한 모든 사용자 터미널에 메시지를 보낸다.
o -n :: 헤더 생략
e wall hello :: 전체 공지 :: \nBroadcast message from ubuntu@ubuntu (pts/0) (Wed Dec 16 00:30:00 2026):\n\nhello\n
e wall --version :: 버전 :: wall from util-linux 2.39.3
@write :: write 사용자 [tty] :: 다른 사용자 터미널에 메시지를 보낸다.
e write ubuntu :: 자기 자신에게 ::
e write --version :: 버전 :: write from util-linux 2.39.3
@mesg :: mesg [y|n] :: 다른 사용자의 write 메시지 수신 여부를 보거나 바꾼다.
e mesg :: 현재 상태 :: is y
e mesg n :: 수신 거부 ::
@setterm :: setterm [옵션] :: 터미널 속성을 바꾼다.
o --cursor on|off :: 커서 표시
o --blank 분 :: 화면 보호 시간
e setterm --cursor on :: 커서 켜기 ::
e setterm --version :: 버전 :: setterm from util-linux 2.39.3
@utmpdump :: utmpdump [파일] :: utmp/wtmp 기록을 텍스트로 풀어 보여 준다.
o -r :: 텍스트를 이진으로
e utmpdump /var/log/wtmp :: 로그인 기록 덤프 :: Utmp dump of /var/log/wtmp
e utmpdump --version :: 버전 :: utmpdump from util-linux 2.39.3
@!lastb :: lastb [-n 개수] :: 실패한 로그인 기록(btmp)을 보여 준다.
o -n 개수 :: 개수 제한
e sudo lastb -n 3 :: 최근 실패 3건 :: \nbtmp begins Mon Dec  1 00:01:14 2026
e sudo lastb :: 전체 실패 기록 :: \nbtmp begins Mon Dec  1 00:01:14 2026
@runuser :: runuser -u 사용자 -- 명령 :: root가 다른 사용자로 명령을 실행한다. PAM 인증이 없다.
o -u 사용자 :: 대상 사용자
o -l :: 로그인 셸
e sudo runuser -u ubuntu -- id :: ubuntu로 실행 :: uid=1000(ubuntu) gid=1000(ubuntu) groups=1000(ubuntu),4(adm),24(cdrom),27(sudo),30(dip),110(lxd)
e runuser --version :: 버전 :: runuser from util-linux 2.39.3
@setarch :: setarch 아키텍처 명령 :: 프로그램이 보는 아키텍처를 바꿔 실행한다.
o --list :: 지원 아키텍처 목록
o -R :: 주소 무작위화 끄기
e setarch --list :: 지원 목록 :: i386\ni486\ni586\ni686\nx86_64
e setarch x86_64 uname -m :: x86_64로 실행 :: x86_64
@setpriv :: setpriv [--dump] 명령 :: 권한(capability)과 보안 속성을 지정해 명령을 실행한다.
o --dump :: 현재 권한 상태 출력
e setpriv --dump :: 현재 상태 :: uid: 1000\neuid: 1000\ngid: 1000\negid: 1000\nSupplementary groups: 4,24,27,30,110,1000
e setpriv --version :: 버전 :: setpriv from util-linux 2.39.3
@x86_64 :: x86_64 [명령] :: setarch x86_64와 같다.
e x86_64 uname -m :: x86_64로 실행 :: x86_64
e x86_64 echo ok :: 명령 실행 :: ok
@linux64 :: linux64 [명령] :: 64비트 실행 환경으로 명령을 실행한다.
e linux64 uname -m :: 64비트 :: x86_64
e linux64 echo ok :: 명령 실행 :: ok
@linux32 :: linux32 [명령] :: 32비트 실행 환경으로 명령을 실행한다.
e linux32 uname -m :: 32비트로 보임 :: i686
e linux32 echo ok :: 명령 실행 :: ok
@i386 :: i386 [명령] :: setarch i386과 같다.
e i386 uname -m :: 32비트로 보임 :: i686
e i386 echo ok :: 명령 실행 :: ok
@!rtcwake :: rtcwake -m 모드 -s 초 :: 지정한 시간 뒤에 깨어나도록 RTC 알람을 설정하고 절전한다.
o -m 모드 :: standby, mem, disk, off, no
o -s 초 :: 몇 초 뒤
e sudo rtcwake -m no -s 60 :: 알람만 설정 :: rtcwake: assuming RTC uses UTC ...\nrtcwake: wakeup using /dev/rtc0 at Wed Dec 16 00:31:00 2026
e rtcwake --version :: 버전 :: rtcwake from util-linux 2.39.3
@!wdctl :: wdctl [-x] :: 하드웨어 워치독 상태를 보여 준다.
o -x :: 한 줄씩 키=값
e sudo wdctl :: 워치독 상태 :: wdctl: No default device is available.: No such file or directory
e wdctl --version :: 버전 :: wdctl from util-linux 2.39.3
@!chcpu :: chcpu -e|-d CPU목록 :: CPU를 켜거나 끈다.
o -e :: 켜기
o -d :: 끄기
e sudo chcpu -e 0 :: CPU 0 켜기 :: CPU 0 is already enabled
e chcpu --version :: 버전 :: chcpu from util-linux 2.39.3
@!chmem :: chmem -e|-d 크기 :: 메모리 블록을 켜거나 끈다.
o -e 크기 :: 메모리 켜기
o -d 크기 :: 메모리 끄기
e sudo chmem -e 128M :: 128MiB 켜기 :: chmem: Memory Block 0 is already enabled
e chmem --version :: 버전 :: chmem from util-linux 2.39.3
@!ctrlaltdel :: ctrlaltdel hard|soft :: Ctrl+Alt+Del 키 동작을 정한다.
e sudo ctrlaltdel :: 현재 설정 :: soft
e ctrlaltdel --version :: 버전 :: ctrlaltdel from util-linux 2.39.3
@!readprofile :: readprofile [-m 맵] :: 커널 프로파일 정보를 읽는다.
e readprofile --version :: 버전 :: readprofile from util-linux 2.39.3
e sudo readprofile :: 프로파일 읽기 :: readprofile: /proc/profile: No such file or directory
@ldattach :: ldattach 종류 장치 :: 직렬 장치에 라인 규율을 붙인다.
e ldattach --version :: 버전 :: ldattach from util-linux 2.39.3
e ldattach GSM0710 /dev/ttyS0 :: 직렬 포트에 연결 :: ldattach: cannot open /dev/ttyS0: Permission denied
@agetty :: agetty [옵션] 포트 보레이트 :: 콘솔 로그인 프롬프트를 띄우는 프로그램. systemd가 호출한다.
e agetty --version :: 버전 :: agetty from util-linux 2.39.3
e agetty --help :: 도움말 ::
@getty :: getty 포트 :: agetty의 다른 이름.
e getty --version :: 버전 :: agetty from util-linux 2.39.3
e getty --help :: 도움말 ::
@sulogin :: sulogin [장치] :: 복구 모드에서 root 비밀번호를 물어 셸을 연다.
e sulogin --version :: 버전 :: sulogin from util-linux 2.39.3
e sulogin --help :: 도움말 ::
@!pivot_root :: pivot_root 새루트 이전루트보관 :: 루트 파일 시스템을 바꾼다.
e pivot_root --version :: 버전 :: pivot_root from util-linux 2.39.3
e pivot_root /newroot /newroot/oldroot :: 루트 교체 :: pivot_root: failed to change root from '/newroot' to '/newroot/oldroot': Operation not permitted
@!switch_root :: switch_root 새루트 init :: initramfs에서 실제 루트로 넘어간다.
e switch_root --version :: 버전 :: switch_root from util-linux 2.39.3
e switch_root /sysroot /sbin/init :: 루트 전환 :: switch_root: not running in an initrd
@uuidd :: uuidd [-p] :: UUID 생성 데몬. 시간 기반 UUID 충돌을 막는다.
e uuidd --version :: 버전 :: uuidd from util-linux 2.39.3
e uuidd --help :: 도움말 ::
@uclampset :: uclampset -m 최소 -M 최대 -p PID :: CPU 사용률 보정값(uclamp)을 보거나 바꾼다.
e uclampset --version :: 버전 :: uclampset from util-linux 2.39.3
e uclampset -p 1 :: init의 값 :: uclampset: failed to get uclamp: Operation not supported
@isosize :: isosize 파일 :: ISO9660 이미지의 크기를 바이트로 보여 준다.
o -d 크기 :: 지정한 단위로 나눠 출력
e isosize --version :: 버전 :: isosize from util-linux 2.39.3
e isosize ubuntu.iso :: 이미지 크기 :: isosize: cannot open ubuntu.iso: No such file or directory
@blkdiscard :: blkdiscard 장치 :: SSD 블록을 버려(TRIM) 비운다. 데이터가 모두 지워진다.
o -o 위치 :: 시작 위치
o -l 길이 :: 길이
e blkdiscard --version :: 버전 :: blkdiscard from util-linux 2.39.3
e sudo blkdiscard -o 0 -l 1M /dev/sdb :: 앞 1MiB 비우기 :: blkdiscard: /dev/sdb: BLKDISCARD ioctl failed: Operation not supported
@blkzone :: blkzone report 장치 :: ZNS/SMR 디스크의 영역(zone) 정보를 다룬다.
e blkzone --version :: 버전 :: blkzone from util-linux 2.39.3
e sudo blkzone report /dev/sda :: 영역 보고 :: blkzone: /dev/sda: unable to determine zone size
@blockdev :: blockdev --getsize64|--getbsz|--report 장치 :: 블록 장치 속성을 보거나 바꾼다.
o --getsize64 :: 바이트 크기
o --getbsz :: 블록 크기
o --report :: 요약 표
e sudo blockdev --getsize64 /dev/sda :: 디스크 크기 :: 26843545600
e sudo blockdev --getbsz /dev/sda :: 블록 크기 :: 4096
@swapoff :: swapoff [-a] [장치] :: 스왑 사용을 끈다.
o -a :: 모두
e sudo swapoff -a :: 스왑 전체 끄기 ::
e sudo swapoff /swap.img :: 스왑 파일 끄기 ::
@!mkswap :: mkswap [-L 이름] 장치 :: 장치나 파일을 스왑 영역으로 포맷한다.
o -L 이름 :: 레이블
o -U UUID :: UUID 지정
e sudo mkswap /swapfile2 :: 스왑 파일 포맷 :: Setting up swapspace version 1, size = 1024 MiB (1073737728 bytes)\nno label, UUID=3f5a1c0e-8d6b-4e92-a7c4-0b9d2e1f6a38
e sudo mkswap -L swap2 /swapfile2 :: 레이블 지정 :: Setting up swapspace version 1, size = 1024 MiB (1073737728 bytes)\nLABEL=swap2, UUID=3f5a1c0e-8d6b-4e92-a7c4-0b9d2e1f6a38
@!swaplabel :: swaplabel [-L 이름] 장치 :: 스왑 영역의 레이블과 UUID를 보거나 바꾼다.
o -L 이름 :: 레이블 지정
e sudo swaplabel /swap.img :: 스왑 정보 :: UUID:  7d2a5e19-0c8f-4b36-9a14-e5f3b7c1d208
e swaplabel --version :: 버전 :: swaplabel from util-linux 2.39.3
@!zramctl :: zramctl [-f] [-s 크기] :: zram 압축 메모리 장치를 만들고 관리한다.
o -f :: 빈 장치 찾기
o -s 크기 :: 크기 지정
e zramctl :: zram 장치 목록 ::
e sudo zramctl -f -s 512M :: 512MiB zram 만들기 :: /dev/zram0
@!wipefs :: wipefs [-a] 장치 :: 장치의 파일 시스템, RAID 서명을 보거나 지운다.
o -a :: 모든 서명 삭제
o -n :: 시험만
e sudo wipefs /dev/sda2 :: 서명 보기 :: DEVICE OFFSET TYPE UUID                                 LABEL\nsda2   0x438  ext4 6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34
e sudo wipefs -n -a /dev/sdb :: 시험 삭제 ::
@!partx :: partx -s|-a|-d 장치 :: 커널의 파티션 목록을 보거나 갱신한다.
o -s :: 파티션 표 출력
o -a :: 커널에 추가
o -d :: 커널에서 삭제
e sudo partx -s /dev/sda :: 파티션 표 :: NR   START      END  SECTORS SIZE NAME UUID\n 1    2048     4095     2048   1M      \n 2    4096  4198399  4194304   2G      \n 3 4198400 52426751 48228352  23G
e partx --version :: 버전 :: partx from util-linux 2.39.3
@!addpart :: addpart 장치 번호 시작 길이 :: 커널에 파티션 하나를 알린다.
e addpart --version :: 버전 :: addpart from util-linux 2.39.3
e sudo addpart /dev/sdb 1 2048 1048576 :: 파티션 추가 :: addpart: /dev/sdb: BLKPG: No such device or address
@!delpart :: delpart 장치 번호 :: 커널에서 파티션 하나를 뺀다.
e delpart --version :: 버전 :: delpart from util-linux 2.39.3
e sudo delpart /dev/sdb 1 :: 파티션 제거 :: delpart: /dev/sdb: BLKPG: No such device or address
@!resizepart :: resizepart 장치 번호 크기 :: 커널이 알고 있는 파티션 크기를 바꾼다.
e resizepart --version :: 버전 :: resizepart from util-linux 2.39.3
e sudo resizepart /dev/sdb 1 2097152 :: 크기 변경 :: resizepart: /dev/sdb: BLKPG: No such device or address
@!findfs :: findfs LABEL=이름|UUID=값 :: 레이블이나 UUID로 장치 이름을 찾는다.
e sudo findfs UUID=6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34 :: UUID로 찾기 :: /dev/sda2
e findfs --version :: 버전 :: findfs from util-linux 2.39.3
@!fsck :: fsck [-fnp] [장치] :: 파일 시스템을 검사하고 고친다. 마운트된 장치는 검사하지 않는다.
o -n :: 읽기 전용 점검
o -f :: 깨끗해 보여도 강제 검사
o -y :: 모든 질문에 yes
e sudo fsck -n /dev/sda2 :: 읽기 전용 점검 :: fsck from util-linux 2.39.3\ne2fsck 1.47.0 (5-Feb-2023)\nWarning!  /dev/sda2 is mounted.\n/dev/sda2: clean, 312/131072 files, 134205/524288 blocks
e fsck --version :: 버전 :: fsck from util-linux 2.39.3
@!mkfs :: mkfs [-t 형식] 장치 :: 파일 시스템을 만든다. mkfs.ext4 등으로 넘긴다.
o -t 형식 :: ext4, xfs 등
e sudo mkfs -t ext4 /dev/sdb1 :: ext4로 포맷 :: mke2fs 1.47.0 (5-Feb-2023)\nThe file /dev/sdb1 does not exist and no size was specified.
e mkfs --version :: 버전 :: mkfs from util-linux 2.39.3
@!fstrim :: fstrim [-av] [마운트지점] :: 마운트된 파일 시스템의 사용하지 않는 블록을 TRIM한다.
o -a :: 지원하는 모든 파일 시스템
o -v :: 자세히
e sudo fstrim -av :: 전체 TRIM :: /boot: 1.7 GiB (1824579584 bytes) trimmed on /dev/sda2\n/: 9.3 GiB (9990103040 bytes) trimmed on /dev/mapper/ubuntu--vg-ubuntu--lv
e fstrim --version :: 버전 :: fstrim from util-linux 2.39.3
@!fsfreeze :: fsfreeze -f|-u 마운트지점 :: 파일 시스템 쓰기를 멈추거나 풀어 일관된 백업을 돕는다.
o -f :: 동결
o -u :: 해동
e sudo fsfreeze -f /boot :: /boot 동결 ::
e sudo fsfreeze -u /boot :: 동결 해제 ::
@!losetup :: losetup [-fP] [-a] [파일] :: 파일을 루프 장치로 연결하거나 목록을 본다.
o -a :: 전체 목록
o -f :: 빈 루프 장치 찾기
o -P :: 파티션 스캔
o -d :: 연결 해제
e losetup -a :: 루프 장치 목록 :: /dev/loop0: [2049]:1048577 (/var/lib/snapd/snaps/core22_1380.snap)\n/dev/loop1: [2049]:1048578 (/var/lib/snapd/snaps/lxd_29351.snap)\n/dev/loop2: [2049]:1048579 (/var/lib/snapd/snaps/snapd_21759.snap)
e sudo losetup -f :: 빈 장치 :: /dev/loop3
@!cfdisk :: cfdisk [장치] :: 화면에서 파티션을 편집하는 도구.
e cfdisk --version :: 버전 :: cfdisk from util-linux 2.39.3
e sudo cfdisk /dev/sdb :: 파티션 편집 :: cfdisk: cannot open /dev/sdb: No such file or directory
@!sfdisk :: sfdisk [-l|-d] 장치 :: 스크립트로 파티션 표를 다룬다. -d로 덤프, 입력으로 복원한다.
o -l :: 목록
o -d :: 스크립트로 덤프
e sudo sfdisk -l /dev/sda :: 파티션 목록 :: Disk /dev/sda: 25 GiB, 26843545600 bytes, 52428800 sectors\nDisk model: VBOX HARDDISK   \nUnits: sectors of 1 * 512 = 512 bytes\nDevice       Start      End  Sectors Size Type\n/dev/sda1     2048     4095     2048   1M BIOS boot\n/dev/sda2     4096  4198399  4194304   2G Linux filesystem\n/dev/sda3  4198400 52426751 48228352  23G Linux filesystem
e sudo sfdisk -d /dev/sda :: 스크립트로 덤프 :: label: gpt\ndevice: /dev/sda\nunit: sectors\nfirst-lba: 34\nlast-lba: 52428766\nsector-size: 512\n\n/dev/sda1 : start=        2048, size=        2048, type=21686148-6449-6E6F-744E-656564454649\n/dev/sda2 : start=        4096, size=     4194304, type=0FC63DAF-8483-4772-8E79-3D69D8477DE4\n/dev/sda3 : start=     4198400, size=    48228352, type=0FC63DAF-8483-4772-8E79-3D69D8477DE4

## 커널 모듈·하드웨어 조회
@!insmod :: insmod 파일.ko :: 커널 모듈 파일을 직접 적재한다. 의존 모듈은 처리하지 않는다.
e sudo insmod /lib/modules/6.8.0-31-generic/kernel/drivers/net/dummy.ko :: 모듈 적재 :: insmod: ERROR: could not insert module /lib/modules/6.8.0-31-generic/kernel/drivers/net/dummy.ko: No such file or directory
e insmod --version :: 버전 :: kmod version 31
@!rmmod :: rmmod [-f] 모듈 :: 적재된 커널 모듈을 뺀다.
o -f :: 강제 제거
o -v :: 자세히
e sudo rmmod dummy :: 모듈 제거 :: rmmod: ERROR: Module dummy is not currently loaded
e rmmod --version :: 버전 :: kmod version 31
@!modprobe :: modprobe [-r] 모듈 :: 의존 관계를 따라 커널 모듈을 적재하거나 제거한다.
o -r :: 모듈 제거
o -n :: 시험만
o -c :: 현재 설정 출력
e sudo modprobe br_netfilter :: 모듈 적재 ::
e sudo modprobe -r br_netfilter :: 모듈 제거 ::
@modinfo :: modinfo [-F 필드] 모듈 :: 커널 모듈의 정보를 보여 준다.
o -F 필드 :: 한 필드만(version, description, author)
o -p :: 매개변수 목록
e modinfo -F description ext4 :: 설명만 :: Fourth Extended Filesystem
e modinfo -F license ext4 :: 라이선스 :: GPL
@!depmod :: depmod [-a] :: 모듈 의존성 목록(modules.dep)을 다시 만든다.
o -a :: 전체 모듈
e sudo depmod -a :: 의존성 갱신 ::
e depmod --version :: 버전 :: kmod version 31
@kmod :: kmod 하위명령 :: 모듈 관리 명령(lsmod, modprobe 등)의 통합 프로그램.
e kmod list :: 적재 목록 :: Module                  Size  Used by\nsunrpc                835584  0
e kmod --version :: 버전 :: kmod version 31
@lspci :: lspci [-v] [-k] :: PCI 장치 목록을 보여 준다.
o -v :: 자세히
o -k :: 사용 중인 드라이버
o -nn :: 번호까지
e lspci :: PCI 장치 :: 00:00.0 Host bridge: Intel Corporation 440FX - 82441FX PMC [Natoma] (rev 02)\n00:01.0 ISA bridge: Intel Corporation 82371SB PIIX3 ISA [Natoma/Triton II]\n00:02.0 VGA compatible controller: VMware SVGA II Adapter\n00:03.0 Ethernet controller: Intel Corporation 82540EM Gigabit Ethernet Controller (rev 02)\n00:04.0 System peripheral: InnoTek Systemberatung GmbH VirtualBox Guest Service\n00:0d.0 SATA controller: Intel Corporation 82801HM/HEM (ICH8M/ICH8M-E) SATA Controller [AHCI mode] (rev 02)
e lspci -k :: 드라이버까지 :: 00:03.0 Ethernet controller: Intel Corporation 82540EM Gigabit Ethernet Controller (rev 02)\n\tKernel driver in use: e1000\n\tKernel modules: e1000
@lsusb :: lsusb [-t] [-v] :: USB 장치 목록을 보여 준다.
o -t :: 트리 형태
o -v :: 자세히
e lsusb :: USB 장치 :: Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub\nBus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub
e lsusb -t :: 트리 :: /:  Bus 001.Port 001: Dev 001, Class=root_hub, Driver=ehci-pci/1p, 480M\n/:  Bus 002.Port 001: Dev 001, Class=root_hub, Driver=xhci_hcd/4p, 5000M
@usb-devices :: usb-devices :: USB 장치 정보를 /sys에서 읽어 자세히 보여 준다.
e usb-devices :: USB 정보 :: T:  Bus=01 Lev=00 Prnt=00 Port=00 Cnt=00 Dev#=  1 Spd=480 MxCh= 1\nD:  Ver= 2.00 Cls=09(hub  ) Sub=00 Prot=00 MxPS=64 #Cfgs=  1
e usb-devices --version :: 도움말 확인 ::
@usbreset :: usbreset 장치 :: USB 장치를 재설정한다.
e usbreset --help :: 도움말 ::
e usbreset 1d6b:0002 :: 장치 재설정 :: Cannot open device 1d6b:0002
@!lshw :: lshw [-short] [-class 종류] :: 하드웨어 구성을 자세히 보여 준다.
o -short :: 한 줄 요약
o -class disk :: 디스크만
e sudo lshw -short :: 요약 :: H/W path      Device      Class       Description\n====================================================\n                          system      VirtualBox\n/0                        bus         VirtualBox\n/0/0                      memory      128KiB BIOS\n/0/1                      memory      2GiB System Memory\n/0/2                      processor   Intel(R) Core(TM) i7-10700 CPU @ 2.90GHz
e sudo lshw -class disk :: 디스크만 ::
@!dmidecode :: dmidecode [-t 종류] :: BIOS가 알려 주는 하드웨어 정보(DMI/SMBIOS)를 보여 준다.
o -t system :: 시스템 정보
o -t memory :: 메모리 정보
o -s 키워드 :: 한 값만
e sudo dmidecode -s system-product-name :: 제품 이름 :: VirtualBox
e sudo dmidecode -t system :: 시스템 정보 :: # dmidecode 3.5\nGetting SMBIOS data from sysfs.\nSMBIOS 2.5 present.\n\nHandle 0x0001, DMI type 1, 27 bytes\nSystem Information\n\tManufacturer: innotek GmbH\n\tProduct Name: VirtualBox
@!biosdecode :: biosdecode :: BIOS 구조를 해석해 보여 준다.
e sudo biosdecode :: BIOS 정보 :: # biosdecode 3.5\nSMBIOS 2.5 present.\n\tStructure Table Length: 1053 bytes\n\tStructure Table Address: 0x000E1000\n\tNumber Of Structures: 25
e biosdecode --version :: 버전 :: 3.5
@sensors :: sensors :: 온도, 전압, 팬 속도 센서 값을 보여 준다. lm-sensors 패키지가 필요하다.
e sensors :: 센서 값 :: No sensors found!\nMake sure you loaded all the kernel modules needed for your sensors.
e sensors --version :: 버전 :: sensors version 3.6.0 with libsensors version 3.6.0
@!hdparm :: hdparm [-I] [-tT] 장치 :: SATA 디스크 설정과 정보를 보거나 속도를 잰다.
o -I :: 장치 식별 정보
o -tT :: 읽기 속도 측정
o -W :: 쓰기 캐시 설정
e sudo hdparm -I /dev/sda :: 장치 정보 :: /dev/sda:\n\nATA device, with non-removable media\n\tModel Number:       VBOX HARDDISK\n\tFirmware Revision:  1.0\n\tTransport:          Serial
e sudo hdparm -tT /dev/sda :: 속도 측정 :: /dev/sda:\n Timing cached reads:   16452 MB in  1.99 seconds = 8267.83 MB/sec\n Timing buffered disk reads: 1512 MB in  3.00 seconds = 503.84 MB/sec
@!smartctl :: smartctl -a|-H|-i 장치 :: 디스크의 SMART 정보를 읽는다. smartmontools가 필요하다.
o -H :: 건강 상태만
o -a :: 전체 정보
o -i :: 장치 정보
e sudo smartctl -H /dev/sda :: 건강 상태 :: smartctl 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-31-generic] (local build)\nCopyright (C) 2002-23, Bruce Allen, Christian Franke, www.smartmontools.org\n\n=== START OF READ SMART DATA SECTION ===\nSMART overall-health self-assessment test result: PASSED
e smartctl --version :: 버전 :: smartctl 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-31-generic] (local build)
@!nvme :: nvme list|smart-log 장치 :: NVMe 장치를 조회하고 관리한다. nvme-cli가 필요하다.
o list :: 장치 목록
o smart-log 장치 :: 건강 정보
e sudo nvme list :: NVMe 목록 :: Node                  Generic               SN                   Model                                    Namespace Usage                      Format           FW Rev\n--------------------- --------------------- -------------------- ---------------------------------------- --------- -------------------------- ---------------- --------
e nvme version :: 버전 :: nvme version 2.8 (git 2.8)
@lsscsi :: lsscsi [-s] :: SCSI/SATA 장치 목록을 보여 준다.
o -s :: 크기 표시
e lsscsi :: 장치 목록 :: [0:0:0:0]    disk    ATA      VBOX HARDDISK    1.0   /dev/sda
e lsscsi -s :: 크기와 함께 :: [0:0:0:0]    disk    ATA      VBOX HARDDISK    1.0   /dev/sda   26.8GB
@!eject :: eject [장치] :: 이동식 매체를 꺼낸다.
o -t :: 닫기
e eject --version :: 버전 :: eject version 2.39.3
e sudo eject /dev/sr0 :: 광학 드라이브 꺼내기 :: eject: unable to find or open device for: '/dev/sr0'
@!ipmitool :: ipmitool [옵션] 하위명령 :: 서버 관리 컨트롤러(BMC)와 통신한다.
e ipmitool --version :: 버전 :: ipmitool version 1.8.19
e sudo ipmitool sensor :: 센서 목록 :: Could not open device at /dev/ipmi0 or /dev/ipmi/0 or /dev/ipmidev/0: No such file or directory
@!powertop :: powertop [--html] :: 전력 사용을 분석한다.
e powertop --version :: 버전 :: PowerTOP 2.15
e sudo powertop --html=report.html :: 보고서 만들기 :: Cannot load from file
@!cpupower :: cpupower frequency-info :: CPU 주파수와 전력 정책을 보거나 바꾼다. linux-tools 패키지가 필요하다.
e cpupower --version :: 버전 :: 6.8.12
e cpupower frequency-info :: 주파수 정보 :: analyzing CPU 0:\n  no or unknown cpufreq driver is active on this CPU\n  CPUs which run at the same hardware frequency: Not Available
`;
