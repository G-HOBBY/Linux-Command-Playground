// 목록 대조에서 빠졌던 명령: join, udev, D-Bus, FUSE, 콘솔 도구, 펄·dpkg-dev 보조 도구 등
export default String.raw`
## 텍스트·파일 보충
@join :: join [-t 구분자] [-1 필드] [-2 필드] 파일1 파일2 :: 두 파일에서 같은 키 필드를 가진 줄을 이어 붙인다. 입력은 키로 정렬돼 있어야 한다.
o -t 구분자 :: 필드 구분자
o -1 필드 :: 첫 파일의 키 필드
o -2 필드 :: 둘째 파일의 키 필드
o -a 1|2 :: 짝이 없는 줄도 출력
o -v 1|2 :: 짝이 없는 줄만 출력
e join a.txt b.txt :: 첫 필드로 합치기 ::
e join -t : -1 1 -2 1 a.txt b.txt :: 콜론 구분 ::
@attr :: attr -l|-g|-s 이름 파일 :: 파일의 확장 속성을 보거나 바꾸는 간단한 도구.
o -l :: 목록
o -g 이름 :: 값 읽기
o -s 이름 -V 값 :: 값 쓰기
e attr -l /etc/hostname :: 속성 목록 ::
e attr --help :: 도움말 ::
@chacl :: chacl [-R] ACL 파일 :: 파일의 ACL을 바꾼다. setfacl의 옛 도구.
o -l :: ACL 보기
e chacl -l /etc/hostname :: ACL 보기 :: /etc/hostname [u::rw-,g::r--,o::r--]
e chacl --help :: 도움말 ::
@pv :: pv [-pterb] [파일] :: 파이프로 흐르는 데이터의 진행률, 속도, 경과 시간을 보여 준다.
o -p :: 진행 막대
o -t :: 경과 시간
o -e :: 예상 남은 시간
o -s 크기 :: 전체 크기 지정
e pv --version :: 버전 :: pv 1.8.5\nCopyright 2023 Andrew Wood\nLicense GPLv3+: GNU GPL version 3 or later <https://www.gnu.org/licenses/gpl-3.0.html>.
e pv /etc/hostname :: 파일 읽으며 진행 표시 :: ubuntu
@shasum :: shasum [-a 1|256|512] [파일] :: 펄로 만든 SHA 해시 도구. sha1sum과 비슷하다.
o -a 256 :: SHA-256
e shasum -a 256 /etc/hostname :: SHA-256 해시 ::
e shasum --version :: 버전 :: 6.02
@lsirq :: lsirq [-s 열] :: 인터럽트(IRQ) 카운터를 보여 준다.
o -s 열 :: 정렬 열
e lsirq :: IRQ 목록 :: IRQ  TOTAL NAME\n  0     42 IO-APIC    2-edge      timer\n  1     11 IO-APIC    1-edge      i8042\n 12    152 IO-APIC   12-edge      i8042\n 14      0 IO-APIC   14-edge      ata_piix\n 15  10876 IO-APIC   15-edge      ata_piix
e lsirq --version :: 버전 :: lsirq from util-linux 2.39.3
@irqtop :: irqtop [-d 초] :: 인터럽트 사용량을 top처럼 실시간으로 보여 준다.
e irqtop --version :: 버전 :: irqtop from util-linux 2.39.3
e irqtop -d 2 :: 2초마다 갱신(대화형) ::
@lsfd :: lsfd [-p PID] :: 열린 파일 기술자를 보여 준다. lsof의 util-linux 판.
o -p PID :: 프로세스 하나
e lsfd -p 1 :: init의 파일 기술자 :: COMMAND PID USER ASSOC  MODE TYPE NAME\nsystemd   1 root cwd   r-x  DIR  /\nsystemd   1 root rtd   r-x  DIR  /
e lsfd --version :: 버전 :: lsfd from util-linux 2.39.3
@uuidparse :: uuidparse UUID... :: UUID의 종류와 만든 시각을 해석한다.
e uuidparse 3f5a1c0e-8d6b-4e92-a7c4-0b9d2e1f6a38 :: UUID 해석 :: UUID                                 VARIANT   TYPE       TIME\n3f5a1c0e-8d6b-4e92-a7c4-0b9d2e1f6a38 DCE       random
e uuidparse --version :: 버전 :: uuidparse from util-linux 2.39.3
@fincore :: fincore 파일 :: 파일 내용 중 얼마나 메모리 캐시에 올라와 있는지 보여 준다.
o -b :: 바이트 단위
e fincore /etc/hostname :: 캐시 상태 :: RES PAGES  SIZE FILE\n4K     1    7B /etc/hostname
e fincore --version :: 버전 :: fincore from util-linux 2.39.3

## udev·D-Bus·FUSE
@!udevadm :: udevadm info|trigger|settle|monitor :: udev 장치 관리자를 조회하고 제어한다.
o info -q all -n 장치 :: 장치 속성
o trigger :: 이벤트 다시 발생
o settle :: 처리 끝날 때까지 대기
o monitor :: 이벤트 실시간 확인
e udevadm --version :: 버전 :: 255
e sudo udevadm info -q name -n /dev/sda :: 장치 이름 :: sda
@systemd-hwdb :: systemd-hwdb update|query :: 하드웨어 데이터베이스(hwdb.bin)를 갱신하거나 조회한다.
o update :: 데이터베이스 갱신
o query 패턴 :: 조회
e systemd-hwdb --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
e sudo systemd-hwdb update :: 갱신 ::
@oomctl :: oomctl [dump] :: systemd-oomd의 메모리 압박 상태를 보여 준다.
o dump :: 상태 덤프
e oomctl :: 상태 :: Dry Run: no\nSwap Used Limit: 90.00%\nDefault Memory Pressure Limit: 60.00%\nDefault Memory Pressure Duration: 30s\nSystem Context:\n\tMemory: Used: 421.3M Total: 1.9G\n\tSwap: Used: 0B Total: 2.0G
e oomctl --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@userdbctl :: userdbctl [user|group] [이름] :: systemd 사용자 데이터베이스를 조회한다.
o user :: 사용자 목록
o group :: 그룹 목록
e userdbctl user ubuntu :: ubuntu 정보 :: User name: ubuntu\n    Disposition: regular\n           UID: 1000\n           GID: 1000\n         Realname: Ubuntu\n    Home Directory: /home/ubuntu\n           Shell: /bin/bash
e userdbctl --version :: 버전 :: systemd 255 (255.4-1ubuntu8)
@dbus-send :: dbus-send --system --print-reply --dest=이름 경로 메서드 :: D-Bus로 메시지를 보내 메서드를 호출한다.
o --system :: 시스템 버스
o --session :: 세션 버스
o --print-reply :: 응답 출력
e dbus-send --version :: 버전 :: D-Bus Message Bus Daemon 1.14.10
e dbus-send --system --print-reply --dest=org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus.ListNames :: 이름 목록 :: method return time=1797381000.123456 sender=org.freedesktop.DBus -> destination=:1.45 serial=3 reply_serial=2\n   array [\n      string "org.freedesktop.DBus"\n      string "org.freedesktop.systemd1"\n   ]
@dbus-monitor :: dbus-monitor [--system] :: D-Bus 메시지를 실시간으로 감시한다.
o --system :: 시스템 버스
e dbus-monitor --version :: 버전 :: D-Bus Message Bus Daemon 1.14.10
e dbus-monitor --system :: 시스템 버스 감시(대화형) ::
@dbus-uuidgen :: dbus-uuidgen [--ensure] :: D-Bus용 머신 UUID를 만든다.
o --get :: 현재 ID 출력
e dbus-uuidgen --get :: 머신 ID :: 4f1c2a9e7b3d4c68a05e1d92b7f3c8a4
e dbus-uuidgen --version :: 버전 :: D-Bus Message Bus Daemon 1.14.10
@dbus-daemon :: dbus-daemon --system :: D-Bus 메시지 버스 데몬. 보통 systemd가 시작한다.
e dbus-daemon --version :: 버전 :: D-Bus Message Bus Daemon 1.14.10
e dbus-daemon --help :: 도움말 ::
@gdbus :: gdbus introspect|call|monitor :: GLib 기반 D-Bus 도구. 서비스를 조회하고 호출한다.
o introspect :: 객체 구조 확인
o call :: 메서드 호출
e gdbus --version :: 버전 :: gdbus 2.80.0
e gdbus introspect --system --dest org.freedesktop.hostname1 --object-path /org/freedesktop/hostname1 :: hostname1 구조 :: node /org/freedesktop/hostname1 {\n  interface org.freedesktop.hostname1 {
@gio :: gio list|info|mount|open :: GLib 파일 입출력 도구. 파일 정보와 마운트를 다룬다.
o list :: 디렉터리 목록
o info :: 파일 속성
e gio --version :: 버전 :: 2.80.0
e gio info /etc/hostname :: 파일 정보 :: uri: file:///etc/hostname\ndisplay name: hostname\nname: hostname\nsize: 7\ntype: regular
@fusermount3 :: fusermount3 -u 마운트지점 :: FUSE 마운트를 사용자 권한으로 풀거나 만든다.
o -u :: 언마운트
o -z :: 지연 언마운트
e fusermount3 --version :: 버전 :: fusermount3 version: 3.14.0
e fusermount3 -u /mnt/fuse :: 언마운트 :: fusermount3: failed to unmount /mnt/fuse: Invalid argument
@fusermount :: fusermount -u 마운트지점 :: fusermount3의 다른 이름.
e fusermount --version :: 버전 :: fusermount3 version: 3.14.0
e fusermount -u /mnt/fuse :: 언마운트 :: fusermount3: failed to unmount /mnt/fuse: Invalid argument
@mkdosfs :: mkdosfs 장치 :: mkfs.fat의 다른 이름.
e mkdosfs --version :: 버전 :: mkfs.fat 4.2 (2021-01-31)
e sudo mkdosfs /dev/sdb1 :: 포맷 :: mkfs.fat 4.2 (2021-01-31)\nmkdosfs: unable to open /dev/sdb1: No such file or directory
@dosfsck :: dosfsck 장치 :: fsck.fat의 다른 이름.
e dosfsck --version :: 버전 :: fsck.fat 4.2 (2021-01-31)
e sudo dosfsck -n /dev/sdb1 :: 읽기 전용 점검 :: fsck.fat 4.2 (2021-01-31)\nopen: No such file or directory
@dosfslabel :: dosfslabel 장치 [새레이블] :: fatlabel의 다른 이름.
e dosfslabel --version :: 버전 :: fatlabel 4.2 (2021-01-31)
e sudo dosfslabel /dev/sdb1 :: 레이블 보기 :: open: No such file or directory
@!blkdeactivate :: blkdeactivate [-u] :: 블록 장치(LVM, 멀티패스)를 의존 순서대로 비활성화한다.
o -u :: 마운트도 해제
e blkdeactivate --help :: 도움말 ::
e sudo blkdeactivate -u :: 비활성화 ::
@!lvmpolld :: lvmpolld :: LVM 장기 작업(pvmove 등) 진행 상황을 추적하는 데몬.
e lvmpolld --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)
e lvmpolld --help :: 도움말 ::
@!iptables-nft :: iptables-nft -L :: nf_tables 백엔드를 쓰는 iptables.
e iptables-nft --version :: 버전 :: iptables v1.8.10 (nf_tables)
e sudo iptables-nft -L -n :: 규칙 목록 :: Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination
@!ip6tables-nft :: ip6tables-nft -L :: nf_tables 백엔드를 쓰는 ip6tables.
e ip6tables-nft --version :: 버전 :: ip6tables v1.8.10 (nf_tables)
e sudo ip6tables-nft -L -n :: 규칙 목록 :: Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination
@!xtables-nft-multi :: xtables-nft-multi iptables -L :: iptables 계열 nft 명령을 하나로 묶은 실행 파일.
e xtables-nft-multi iptables --version :: 버전 :: iptables v1.8.10 (nf_tables)
e xtables-nft-multi --help :: 도움말 ::
@!xtables-legacy-multi :: xtables-legacy-multi iptables -L :: iptables 계열 legacy 명령을 하나로 묶은 실행 파일.
e xtables-legacy-multi iptables --version :: 버전 :: iptables v1.8.10 (legacy)
e xtables-legacy-multi --help :: 도움말 ::
@traceroute6 :: traceroute6 [-n] 호스트 :: IPv6 경로를 추적한다.
o -n :: 이름 변환 없이
e traceroute6 -n ::1 :: 로컬 경로 :: traceroute to ::1 (::1), 30 hops max, 80 byte packets\n 1  ::1  0.060 ms  0.020 ms  0.015 ms
e traceroute6 --version :: 버전 :: Modern traceroute for Linux, version 2.1.5
@traceroute-nanog :: traceroute-nanog [-n] 호스트 :: NANOG 판 traceroute.
e traceroute-nanog --version :: 버전 :: Modern traceroute for Linux, version 2.1.5
e traceroute-nanog --help :: 도움말 ::
@usbhid-dump :: usbhid-dump [-s 버스:장치] :: USB HID 장치의 리포트 디스크립터를 덤프한다.
e usbhid-dump --version :: 버전 :: usbhid-dump 1.4
e usbhid-dump :: 장치 없음 ::

## 콘솔·키보드(kbd)
@kbdinfo :: kbdinfo gettable|getmode :: 콘솔 모드와 키맵 정보를 보여 준다.
e kbdinfo --version :: 버전 :: kbdinfo from kbd 2.6.4
e kbdinfo getmode :: 키보드 모드 :: Couldn't get a file descriptor referring to the console.
@kbd_mode :: kbd_mode [-a|-u|-k|-s] :: 콘솔 키보드 모드를 보거나 바꾼다.
o -u :: 유니코드 모드
o -a :: ASCII 모드
e kbd_mode --version :: 버전 :: kbd_mode from kbd 2.6.4
e kbd_mode :: 현재 모드 :: Couldn't get a file descriptor referring to the console.
@setleds :: setleds [+num|-num|+caps|-caps] :: 키보드 LED(NumLock, CapsLock) 상태를 바꾼다.
o +num :: NumLock 켜기
e setleds --version :: 버전 :: setleds from kbd 2.6.4
e setleds +num :: NumLock 켜기 :: Couldn't get a file descriptor referring to the console.
@getkeycodes :: getkeycodes :: 커널의 스캔코드와 키코드 매핑을 보여 준다.
e getkeycodes --version :: 버전 :: getkeycodes from kbd 2.6.4
e getkeycodes :: 매핑 :: Couldn't get a file descriptor referring to the console.
@setkeycodes :: setkeycodes 스캔코드 키코드 :: 스캔코드에 키코드를 지정한다.
e setkeycodes --version :: 버전 :: setkeycodes from kbd 2.6.4
e setkeycodes e06a 112 :: 매핑 추가 :: Couldn't get a file descriptor referring to the console.
@showconsolefont :: showconsolefont :: 현재 콘솔 글꼴의 글자 표를 보여 준다.
e showconsolefont --version :: 버전 :: showconsolefont from kbd 2.6.4
e showconsolefont :: 글자 표 :: Couldn't get a file descriptor referring to the console.
@unicode_start :: unicode_start [글꼴] :: 콘솔을 유니코드 모드로 바꾼다.
e unicode_start --version :: 버전 :: unicode_start from kbd 2.6.4
e unicode_start :: 유니코드 모드 ::
@unicode_stop :: unicode_stop :: 콘솔 유니코드 모드를 끈다.
e unicode_stop --version :: 버전 :: unicode_stop from kbd 2.6.4
e unicode_stop :: 모드 끄기 ::
@kbdrate :: kbdrate [-r 속도] [-d 지연] :: 키 반복 속도와 지연을 정한다.
o -r 속도 :: 초당 반복 횟수
o -d 지연 :: 지연(ms)
e kbdrate --version :: 버전 :: kbdrate from kbd 2.6.4
e sudo kbdrate -r 30 -d 250 :: 반복 속도 지정 :: Typematic Rate set to 30.0 cps (delay = 250 ms)
@setvtrgb :: setvtrgb 파일 :: 콘솔 16색 팔레트를 바꾼다.
e setvtrgb --version :: 버전 :: setvtrgb from kbd 2.6.4
e setvtrgb -h :: 도움말 ::
@deallocvt :: deallocvt [번호] :: 사용하지 않는 가상 콘솔을 해제한다.
e deallocvt --version :: 버전 :: deallocvt from kbd 2.6.4
e deallocvt :: 모두 해제 :: Couldn't get a file descriptor referring to the console.
@loadunimap :: loadunimap 파일 :: 콘솔 유니코드 매핑을 적재한다.
e loadunimap --version :: 버전 :: loadunimap from kbd 2.6.4
e loadunimap -h :: 도움말 ::
@sensors-detect :: sensors-detect :: 사용할 수 있는 하드웨어 모니터링 칩을 찾아 모듈 설정을 안내한다.
o --auto :: 질문에 기본값으로 답함
e sensors-detect --version :: 버전 :: sensors-detect version 3.6.0
e sudo sensors-detect --auto :: 자동 검색 :: # sensors-detect version 3.6.0\n# System: innotek GmbH VirtualBox [1.2]\nSorry, no sensors were detected.

## 펄·dpkg-dev·기타 보조
@cpan :: cpan [모듈] :: 펄 모듈을 CPAN에서 내려받아 설치한다.
o -l :: 설치된 모듈 목록
e cpan -v :: 버전 :: Loading internal null logger. Install Log::Log4perl for logging messages\nThis is CPAN.pm, version 2.36
e cpan -h :: 도움말 ::
@json_pp :: json_pp [-json_opt 옵션] :: JSON을 보기 좋게 정리한다(펄판).
o -json_opt pretty :: 들여쓰기
e json_pp --help :: 도움말 ::
e json_pp -V :: 버전 :: 4.16
@piconv :: piconv -f 원래 -t 바꿀 [파일] :: 펄로 만든 iconv.
e piconv -l :: 지원 목록 ::
e piconv --help :: 도움말 ::
@pod2man :: pod2man 파일.pod :: POD 문서를 man 페이지로 바꾼다.
e pod2man --help :: 도움말 ::
e pod2man nofile.pod :: 파일 없음 :: pod2man: unable to open nofile.pod: No such file or directory
@pod2text :: pod2text 파일.pod :: POD 문서를 일반 텍스트로 바꾼다.
e pod2text --help :: 도움말 ::
e pod2text nofile.pod :: 파일 없음 :: pod2text: unable to open nofile.pod: No such file or directory
@pod2html :: pod2html 파일.pod :: POD 문서를 HTML로 바꾼다.
e pod2html --help :: 도움말 ::
e pod2html --infile=nofile.pod :: 파일 없음 :: pod2html: could not open nofile.pod
@pod2usage :: pod2usage 파일 :: 스크립트의 POD에서 사용법 문구를 뽑아 보여 준다.
e pod2usage --help :: 도움말 ::
e pod2usage nofile.pl :: 파일 없음 :: pod2usage: nofile.pl: No such file or directory
@podchecker :: podchecker 파일.pod :: POD 문서의 문법을 검사한다.
e podchecker --help :: 도움말 ::
e podchecker nofile.pod :: 파일 없음 :: podchecker: unable to open nofile.pod: No such file or directory
@prove :: prove [-v] 테스트... :: 펄 테스트를 실행해 결과를 요약한다.
o -v :: 자세히
e prove --version :: 버전 :: TAP::Harness v3.48 and Perl v5.38.2
e prove t/nofile.t :: 파일 없음 :: Cannot detect source of 't/nofile.t'! at /usr/share/perl/5.38/App/Prove.pm line 521.
@zipdetails :: zipdetails 파일.zip :: zip 파일의 내부 구조를 자세히 보여 준다.
e zipdetails --help :: 도움말 ::
e zipdetails docs.zip :: 구조 보기 :: Can't open 'docs.zip': No such file or directory
@corelist :: corelist 모듈 :: 펄 모듈이 어떤 펄 버전부터 표준에 들어갔는지 보여 준다.
e corelist strict :: strict 모듈 :: Data for 2023-11-29\nstrict was first released with perl 5
e corelist -v :: 버전 ::
@h2ph :: h2ph 헤더.h :: C 헤더를 펄 헤더(.ph)로 바꾼다.
e h2ph --help :: 도움말 ::
e h2ph -a sys/types.h :: 헤더 변환 :: h2ph: can't find sys/types.h
@pdb3 :: pdb3 스크립트.py :: 파이썬 디버거(pdb)를 실행한다.
e pdb3 --help :: 도움말 ::
e pdb3 nofile.py :: 파일 없음 :: Error: nofile.py does not exist
@gawkbug :: gawkbug :: gawk 버그 보고서를 만든다.
e gawkbug --help :: 도움말 ::
e gawkbug --version :: 버전 :: gawkbug: gawk 5.2.1
@iconvconfig :: iconvconfig :: iconv 모듈 설정 캐시를 다시 만든다.
e iconvconfig --version :: 버전 :: iconvconfig (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
e sudo iconvconfig :: 캐시 갱신 ::
@pldd :: pldd PID :: 프로세스가 적재한 공유 라이브러리를 보여 준다.
e pldd 1 :: init의 라이브러리 :: 1:\t/usr/lib/systemd/systemd\nlinux-vdso.so.1\n/lib/x86_64-linux-gnu/libc.so.6
e pldd --version :: 버전 :: pldd (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
@helpztags :: helpztags 디렉터리 :: vim 도움말 디렉터리의 태그 색인을 만든다.
e helpztags --help :: 도움말 ::
e helpztags /usr/share/vim/vimfiles/doc :: 태그 색인 ::
@!shadowconfig :: shadowconfig on|off :: 섀도 비밀번호 사용 여부를 켜고 끈다.
e shadowconfig --help :: 도움말 ::
e sudo shadowconfig on :: 켜기 ::
@!smartd :: smartd [-q onecheck] :: SMART 상태를 주기적으로 감시하는 데몬.
o -q onecheck :: 한 번만 검사
e smartd --version :: 버전 :: smartd 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-31-generic] (local build)
e sudo smartd -q onecheck :: 한 번 검사 :: smartd 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-31-generic] (local build)\nDevice: /dev/sda, opened\nDevice: /dev/sda, not capable of SMART self-check
@!update-smart-drivedb :: update-smart-drivedb :: smartmontools 드라이브 데이터베이스를 내려받아 갱신한다.
e update-smart-drivedb --help :: 도움말 ::
e sudo update-smart-drivedb :: 갱신 :: curl: (6) Could not resolve host: raw.githubusercontent.com
@systemd :: systemd [--version|--test] :: 시스템과 서비스 관리자(PID 1). 직접 실행하지 않는다.
o --version :: 버전
e systemd --version :: 버전 :: systemd 255 (255.4-1ubuntu8)\n+PAM +AUDIT +SELINUX +APPARMOR +IMA +SMACK +SECCOMP +GCRYPT -GNUTLS +OPENSSL +ACL +BLKID +CURL +ELFUTILS +FIDO2 +IDN2 -IDN +IPTC +KMOD +LIBCRYPTSETUP +LIBFDISK +PCRE2 -PWQUALITY +P11KIT +QRENCODE +TPM2 +BZIP2 +LZ4 +XZ +ZLIB +ZSTD -BPF_FRAMEWORK -XKBCOMMON +UTMP +SYSVINIT default-hierarchy=unified
e systemd --test :: 일반 사용자 실행 :: Trying to run as user instance, but the system has not been booted with systemd.
@!xfs_scrub_all :: xfs_scrub_all :: 마운트된 모든 XFS를 온라인으로 검사한다.
e xfs_scrub_all --help :: 도움말 ::
e sudo xfs_scrub_all :: 전체 검사 ::
@!e2mmpstatus :: e2mmpstatus 장치 :: ext4 다중 마운트 보호(MMP) 상태를 보여 준다.
e e2mmpstatus --help :: 도움말 ::
e sudo e2mmpstatus /dev/sda2 :: MMP 상태 :: e2mmpstatus: MMP feature is not enabled on /dev/sda2
@dpkg-genchanges :: dpkg-genchanges :: 패키지 빌드 결과를 설명하는 .changes 파일을 만든다.
e dpkg-genchanges --version :: 버전 :: Debian dpkg-genchanges version 1.22.6 (amd64).
e dpkg-genchanges -h :: 도움말 ::
@dpkg-genbuildinfo :: dpkg-genbuildinfo :: 빌드 환경을 기록한 .buildinfo 파일을 만든다.
e dpkg-genbuildinfo --version :: 버전 :: Debian dpkg-genbuildinfo version 1.22.6 (amd64).
e dpkg-genbuildinfo -h :: 도움말 ::
@dpkg-gensymbols :: dpkg-gensymbols -p패키지 :: 공유 라이브러리의 심볼 파일을 만들고 비교한다.
e dpkg-gensymbols --version :: 버전 :: Debian dpkg-gensymbols version 1.22.6 (amd64).
e dpkg-gensymbols -h :: 도움말 ::
@dpkg-mergechangelogs :: dpkg-mergechangelogs 옛 현재 새 :: debian/changelog 세 갈래를 병합한다.
e dpkg-mergechangelogs --version :: 버전 :: Debian dpkg-mergechangelogs version 1.22.6 (amd64).
e dpkg-mergechangelogs -h :: 도움말 ::
@dpkg-distaddfile :: dpkg-distaddfile 파일 섹션 우선순위 :: 빌드 결과 목록(debian/files)에 파일을 추가한다.
e dpkg-distaddfile --version :: 버전 :: Debian dpkg-distaddfile version 1.22.6 (amd64).
e dpkg-distaddfile -h :: 도움말 ::
`;
