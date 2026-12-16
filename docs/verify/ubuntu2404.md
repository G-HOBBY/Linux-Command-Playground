# Ubuntu Server 24.04 LTS 출력 대조표

출력은 실제 Ubuntu 서버(24.04.x)로 대조하기 전까지 대부분 가안이다. 버전 문자열, 프로세스 번호, 메모리와 디스크 수치, 패키지 크기는 기억에 기댄 값이라 출처를 달지 않았다.
근거 level은 `profile.verifyLevels`(명령 이름 -> real/doc/guess)에 있다. real은 sort, uniq, cut, tr, sed, awk처럼 입력만으로 출력이 정해지고 이 서버의 별칭, 환경, 권한, 시각, 내부 형식에 기대지 않는 동작이다. 공식 문서나 실기 출력 근거를 못 붙인 명령(ls, cat, date, tar 등)은 모두 guess로 두었고, guess인 명령은 아래 표에 전부 들어 있다. 구현 1045개 중 guess 978개(94%), real 67개, doc 0개.

## 먼저 볼 값

| 항목 | 확인할 점 |
|---|---|
| 버전 | 커널 6.8.0-31-generic과 `uname -v`의 빌드 시각, sudo 1.9.15p5, OpenSSH 9.6p1, systemd 255.4, apt 2.7.14, 패키지별 버전 문자열 |
| 설치 직후 상태 | 기본 설치 패키지 목록(42개로 줄였다. 실제는 `dpkg -l | wc -l`이 500개 안팎), 켜져 있는 서비스, 열린 포트(22, 53), 프로세스 번호와 시작 시각 |
| 시각 | 서버 시각을 2026-12-16 00:30(UTC), 부팅 2시간 17분 전으로 고정했다. 시간대는 클라우드 이미지처럼 Etc/UTC다 |
| 계정 | 기본 계정 ubuntu(uid 1000, 그룹 adm cdrom sudo dip lxd). 비밀번호는 시뮬레이터 약속으로 아무 값이나 통과한다. root는 비밀번호가 잠겨 있다 |
| 네트워크 | enp0s3, 192.168.0.50/24, 게이트웨이 192.168.0.1, DHCP, DNS 127.0.0.53. 인터페이스 이름과 netplan 파일명(50-cloud-init.yaml)은 설치 방식에 따라 다르다 |
| 디스크 | 25G 디스크, LVM 루트 약 12G, /boot 2G, swap.img 2G. 사용량과 UUID는 임의 값이다 |
| 기본 별칭 | ls, grep, fgrep, egrep(색), ll, la, l. 실제 .bashrc에는 alert, dir, vdir 별칭도 있는데 넣지 않았다 |
| 로케일 | LANG=en_US.UTF-8로 두었다. 클라우드 이미지는 C.UTF-8인 경우가 있다 |

## 패키지

| 명령 | 확인할 점 |
|---|---|
| apt update | Hit/Get 줄의 저장소 이름과 크기, 업그레이드 가능 개수(5, 임의), 마지막 안내 문구 |
| apt install | "The following additional packages will be installed" 구역 줄바꿈 폭, 용량 문구, Get/Selecting/Preparing/Unpacking/Setting up 줄 순서, 마지막 needrestart 출력(Scanning processes... 이하), "(Reading database ... N files" 숫자 |
| apt remove, purge, autoremove | "The following packages will be REMOVED"의 `*` 표시(purge), 용량 문구, 보호 패키지 제거 거부 문구 |
| apt list, search, show, policy | 목록의 저장소 이름 조합(noble-updates,noble-security), `[installed,automatic]` 표기, show의 필드 순서와 `Download-Size`, policy 표 들여쓰기 |
| apt 권한 오류 | 일반 사용자의 lock 파일 오류 문구, "Are you root?" 줄 |
| dpkg -l | 이름 열 너비(파이프일 때 80칸 자르기), 헤더 `||/` 줄, 설명 잘림 |
| dpkg -L, -S, -s | 파일 목록은 패키지별로 일부만 넣었다. -S의 없는 파일 문구, -s의 항목 |
| snap list, info | 기본 snap 3개(core22, lxd, snapd)와 리비전 번호, info 항목, 네트워크 필요한 하위 명령의 오류 문구 |
| apt-mark | hold/showhold 출력 문구 |
| git, tree, nginx, ifconfig, netstat | 설치 전 "not found, but can be installed with" 두 줄, nginx -t 오류 문구, ifconfig 패킷 수 |

## 서비스와 로그

| 명령 | 확인할 점 |
|---|---|
| systemctl status | `●` 색, Loaded/Active/Docs/Process/Main PID/Tasks/Memory/CPU/CGroup 줄 구성과 CPU 시간, 로그 꼬리 줄 수와 "Warning: some journal files were not opened" 같은 안내 |
| systemctl stop ssh | "Stopping 'ssh.service', but its triggering units are still active: ssh.socket" 문구 |
| systemctl (일반 사용자) | polkit 인증 문구(`==== AUTHENTICATING FOR ...`)와 비밀번호 틀렸을 때 문구 |
| systemctl list-units, list-unit-files | 유닛 목록 일부만 있다. 열 폭과 요약 줄(`N loaded units listed.`) |
| systemctl mask, enable, disable | 심볼릭 링크 생성/삭제 안내 줄(`Created symlink ...`, `Removed ...`) |
| systemctl 시작 실패 | 포트 충돌일 때 오류 문구와 `journalctl -xeu` 안내 |
| service --status-all | `[ + ]`, `[ - ]` 표기와 대상 서비스 |
| journalctl | 기본 출력 형식(Dec 16 00:30:00 host unit[pid]: msg), -o 형식 이름, `-- No entries --`, 일반 사용자 힌트 문구, --disk-usage 문구, 부팅 목록 |
| hostnamectl | 항목 순서, 가상화 환경에 따른 Chassis/Virtualization/Hardware 줄 |
| timedatectl | 항목 정렬, set-timezone 시 필요한 권한 문구, list-timezones 일부만 있음 |
| dmesg | 일반 사용자 거부 문구(`read kernel buffer failed: Operation not permitted`)와 커널 로그 내용 10줄 |
| loginctl, systemd-analyze | 세션 열, 부팅 시간 문구 |
| crontab | 편집기를 열 수 없어 `-e` 안내를 한국어로 넣었다. 잘못된 줄의 오류 문구 |

## 계정

| 명령 | 확인할 점 |
|---|---|
| useradd | 기본 쉘이 /bin/sh인 점, -m 없을 때 홈 미생성, 권한 오류 문구, 도움말 길이 |
| adduser | info 줄 문구, 비밀번호 질문, BAD PASSWORD 안내 조건, GECOS 질문 5개와 확인 질문, `Adding new group` 번호 |
| usermod, userdel, deluser | -aG 없이 -G 쓸 때 동작, userdel -r의 메일함 안내, 로그인 중 사용자 삭제 거부 |
| groupadd, groupdel, gpasswd | 오류 문구와 종료 코드, gpasswd 안내 문구 |
| passwd | `-S` 출력 열(날짜 형식), 비밀번호 규칙 문구(BAD PASSWORD), 잠긴 계정 표시 |
| chage -l | 날짜 형식과 탭 간격 |
| sudo | 처음 실행 때 비밀번호 질문, `sudo -l` 출력, 실패 문구, sudo 그룹이 아닐 때 문구, `.sudo_as_admin_successful` 생성 |
| su | root 비밀번호가 잠겨 있을 때 `su: Authentication failure`, `su -`의 홈 이동 |
| id, groups | 그룹 번호 목록(lxd 110은 임의), id의 없는 사용자 문구 따옴표 |
| who, w, last, users | 접속 기록 줄(192.168.0.10 pts/0은 임의), w 열 폭 |

## 네트워크와 방화벽

| 명령 | 확인할 점 |
|---|---|
| ip addr, link, route, neigh | 열 구성, `metric 100`, `valid_lft` 값, 경로 목록 문구, -br 열 간격 |
| ss | 열 폭, 기본 listen 목록(22, 53), `-p` 프로세스 문자열 |
| ping | 통계 줄, TTL과 시간 값, 이름 해석 실패 문구(`Temporary failure in name resolution`) |
| ufw | status 열 간격, `Rules updated (v6)`, enable 확인 질문, verbose 항목, numbered 번호 간격, limit 문구, delete 오류 문구, `Skipping adding existing rule` |
| netplan | get, set, apply 문구, 권한 경고(`Permissions for ... are too open`) 조건, try 제한 시간 안내 |
| resolvectl | status 항목 구성 |
| curl, wget | localhost nginx 응답 헤더 값(ETag, Date), 연결 거부와 이름 해석 실패 문구, wget 진행 표시 |
| ssh | 이름 해석 실패 문구와 종료 코드 255 |

## 시스템 상태

| 명령 | 확인할 점 |
|---|---|
| ps | 열 폭, 기본 프로세스 목록과 번호, START 열 표기, `-o` 형식 이름 |
| top | 요약 5줄 문구와 수치, 열 머리 |
| free, df, lsblk, du | 수치 반올림 규칙, 마운트 목록 순서, lsblk 나무 문자, du의 블록 단위(4K 올림) |
| mount, findmnt, blkid, fdisk | 마운트 옵션 문자열, UUID 값, fdisk 출력 형식 |
| uptime, vmstat, lscpu, lsmod, sysctl | 가동 시간 표기(`up  2:17`), vmstat 열, lscpu 항목과 CPU 모델, 모듈 목록 |
| aa-status, cloud-init status | 프로필 수와 이름, 프로세스 목록 |
| reboot, poweroff, shutdown | 일반 사용자 거부 문구, root일 때 아무 출력 없이 끝나는 점(실제는 연결이 끊긴다) |

## 파일과 쉘

| 명령 | 확인할 점 |
|---|---|
| ls | 기본 별칭 색, `ls -l`의 total, 권한 오류 문구(`cannot open directory`) |
| mkdir, touch, rm, cat 권한 오류 | mkdir의 따옴표 모양(‘ ’)과 touch/rm의 따옴표('), 문구 |
| stat | 항목 간격, Birth 줄을 `-`로 둔 점, inode 값은 경로에서 계산한 임의 값 |
| file | ELF 설명 문자열(BuildID는 임의), 스크립트 설명 |
| tar, gzip | 시뮬레이터 내부 형식이라 실제 파일 크기와 다르다. `tar -tvf` 열 간격 |
| man | 카탈로그 요약을 보여 준다. 실제 매뉴얼과 다르다 |
| cal | 달 제목 가운데 맞춤 |
| date | `date` 기본 출력의 12시간제(`12:30:00 AM`) |
| 명령 없음 | 설치 안내 문구(`Command 'x' not found, but can be installed with:`). 패키지 이름이 CMD_PKG에 있을 때만 쓴다. 그 밖에는 `x: command not found`만 출력하고 `did you mean` 추천은 넣지 않았다 |

## 표에 따로 없던 guess 명령

| 명령 | 확인할 점 |
|---|---|
| hostname, uname, arch 외 시스템 정보 | `uname -a` 필드 순서와 빌드 시각, `hostname -I` 출력 |
| lsb_release, locale | `lsb_release -a`의 항목과 Codename(noble), locale 변수 목록 |
| env, printenv, alias, unalias, type, which, umask, history | 환경변수 기본값과 순서, 기본 별칭, 명령 경로(/usr/bin), umask 기본값(0002), history 번호 간격 |
| getconf, logger, mktemp | getconf 변수 값, logger가 syslog에 남기는 줄, mktemp 이름 길이 |
| chown | 권한 오류 문구와 `-R`, `-v` 출력 |
| exit, logout, bash, sh | 중첩 쉘과 로그아웃 때 문구(`logout`) |
| logname, whereis, getent | whereis 경로 목록, getent passwd 항목 순서 |
| apt-get, apt-cache, dpkg-query | apt와 출력이 갈리는 부분(진행 표시줄 유무), -W 형식 |
| addgroup, delgroup, groupmod, chpasswd | adduser 계열 안내 문구와 오류 문구 |
| kill, pkill, pgrep, pidof | 프로세스 번호, 권한 오류 문구(`Operation not permitted`), 종료 코드 |
| nproc, swapon, umount | swapon --show 열, umount의 busy 문구 |
| docker, apparmor_status | docker 미설치 안내 문구, aa-status와의 출력 차이 |

## 동작 조사로 추가한 명령 (상세는 ubuntu2404-동작조사.md)

| 명령 | 확인할 점 |
|---|---|
| apt upgrade (hold) | kept back 문구 위치와 개수 계산(guess 아님, apt 동작 설명 기준 doc). `apt install pkg=ver` 오류 문구 `E: Version '9' for 'nginx' was not found` |
| apt install ./x.deb, apt rdepends, apt-get check, dpkg --configure -a | 오류 문구와 출력 모양(guess) |
| snap changes | 열 간격과 시각 표기(`today at 00:30 UTC`), 이력이 없을 때 문구(guess) |
| lvs, vgs, pvs, lvscan, lvcreate, lvremove, lvextend, resize2fs | 열 폭과 앞 두 칸 들여쓰기, `<23.00g` 표기 규칙, 오류 문구(doc). 비root 경고 문구(guess) |
| mount -o remount,ro, mount -a, swapon -a | remount 실패 문구(guess), mount -a 무출력(doc) |
| shutdown, reboot, poweroff | 예약 문구는 stderr, 연결 종료 두 줄은 ssh 클라이언트 문구를 흉내낸 것(guess) |

## 참조 명령(자동 생성 카탈로그)

아래 분류의 명령은 `src/os/ubuntu2404/ref/data*.js`의 텍스트 정의에서 만든다. 도움말(`--help`)은 시뮬레이터가 쓴 한국어 요약이고 실제 명령의 출력과 다르다. 예제 출력과 옵션 목록은 기억과 패키지 문서에 기댄 가안이며 모두 guess다. 정의에 없는 옵션 조합은 "지원하지 않습니다"를 낸다. real로 표시된 명령은 입력만으로 결과가 정해져 실제 계산으로 구현했다.

| 분류 | 명령 | 확인할 점 |
|---|---|---|
| 파일·디렉터리 | cd, pwd, rmdir, cp, mv, ln, find, chmod, basename, dirname, realpath, readlink | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: cd, pwd, rmdir, cp, mv, ln, find, chmod, basename, dirname, realpath, readlink |
| 텍스트 보기·처리 | cat, echo, printf, head, tail, less, more, wc, grep, egrep, fgrep, sort, uniq, cut, tr, sed, awk, diff, tee, xargs, nl, tac, rev, paste, seq, base64, vi, nano | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: echo, printf, head, tail, less, more, wc, grep, egrep, fgrep, sort, uniq, cut, tr, sed, awk, diff, tee, xargs, nl, tac, rev, paste, seq, base64 |
| 프로세스·시스템 상태 | tty, arch, sleep, clear, cloud-init | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: tty, arch, sleep, clear |
| 쉘 환경·도구 | export, unset, true, false, test, [ | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: export, unset, true, false, test, [ |
| 셸 내장 | source, ., eval, exec, builtin, command, set, hash, pushd, popd, dirs, jobs, fg, bg, wait, let, ulimit, times, return, :, read, declare, typeset, shopt, trap, readonly, local, getopts, complete, compgen, bind, help, caller, mapfile, readarray, disown, suspend, fc, time | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 코어유틸 보충 | md5sum, sha1sum, sha224sum, sha256sum, sha384sum, sha512sum, b2sum, cksum, base32, basenc, comm, expand, unexpand, fold, fmt, factor, shuf, tsort, truncate, unlink, sync, nice, nohup, timeout, yes, split, csplit, pr, ptx, od, dd, install, mkfifo, mknod, shred, stty, stdbuf, numfmt, sum, pathchk, pinky, hostid, dircolors, chroot, chcon, runcon, dir, vdir | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: md5sum, sha1sum, sha256sum, sha384sum, sha512sum, cksum, base32, comm, expand, unexpand, fold, factor, tsort |
| 텍스트·변환 도구 | cmp, column, strings, xxd, hexdump, hd, uuidgen, bc, expr | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: cmp, expr |
| 시스템 도구(util-linux) | lsmem, lsns, lslocks, lslogins, lsipc, ipcs, ipcrm, ipcmk, mcookie, mountpoint, namei, nsenter, unshare, setsid, taskset, chrt, ionice, renice, choom, prlimit, flock, fallocate, getopt, hardlink, look, col, colcrt, colrm, ul, rename, rename.ul, script, scriptreplay, scriptlive, wall, write, mesg, setterm, utmpdump, lastb, runuser, setarch, setpriv, x86_64, linux64, linux32, i386, rtcwake, wdctl, chcpu, chmem, ctrlaltdel, readprofile, ldattach, agetty, getty, sulogin, pivot_root, switch_root, uuidd, uclampset, isosize, blkdiscard, blkzone, blockdev, swapoff, mkswap, swaplabel, zramctl, wipefs, partx, addpart, delpart, resizepart, findfs, fsck, mkfs, fstrim, fsfreeze, losetup, cfdisk, sfdisk | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 커널 모듈·하드웨어 조회 | insmod, rmmod, modprobe, modinfo, depmod, kmod, lspci, lsusb, usb-devices, usbreset, lshw, dmidecode, biosdecode, sensors, hdparm, smartctl, nvme, lsscsi, eject, ipmitool, powertop, cpupower | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 프로세스·성능 | pmap, pwdx, skill, snice, slabtop, tload, watch, pidwait | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 프로세스 도구(psmisc) | fuser, killall, pstree, prtstat, pslog, peekfd | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 추적·모니터링 | lsof, strace, ltrace, perf, bpftrace, htop, iotop, iftop, nethogs, nload, vnstat | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 통계 수집(sysstat) | sar, iostat, mpstat, pidstat, sadf, cifsiostat, nfsiostat | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| systemd 보조 | busctl, networkctl, localectl, systemd-cat, systemd-run, systemd-cgls, systemd-cgtop, systemd-delta, systemd-detect-virt, systemd-escape, systemd-id128, systemd-inhibit, systemd-machine-id-setup, systemd-mount, systemd-umount, systemd-notify, systemd-path, systemd-ask-password, systemd-tmpfiles, systemd-sysusers, systemd-creds, systemd-socket-activate, systemd-firstboot, systemd-repart, systemd-sysext, systemd-confext, systemd-cryptsetup, systemd-cryptenroll, systemd-ac-power, systemd-stdio-bridge, systemd-tty-ask-password-agent, varlinkctl, kernel-install, runlevel, telinit, init, halt | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 로그·예약 작업 | logrotate, anacron, at, atq, atrm, batch, atd, cron, run-parts, rsyslogd, savelog, lastlog, faillog, ausearch | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 패키지(apt·dpkg 계열) | apt-config, apt-key, apt-cdrom, apt-ftparchive, apt-extracttemplates, apt-sortpkgs, add-apt-repository, apt-add-repository, dpkg-deb, dpkg-divert, dpkg-statoverride, dpkg-trigger, dpkg-split, dpkg-realpath, dpkg-reconfigure, dpkg-preconfigure, dpkg-architecture, dpkg-buildflags, dpkg-buildpackage, dpkg-source, dpkg-name, dpkg-shlibdeps, dpkg-scanpackages, dpkg-scansources, dpkg-parsechangelog, dpkg-vendor, dpkg-maintscript-helper, dpkg-gencontrol, dpkg-checkbuilddeps, update-alternatives, start-stop-daemon, debconf, debconf-show, debconf-set-selections, debconf-communicate, debconf-copydb, debconf-escape, debconf-apt-progress | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| Ubuntu 서비스·유지보수 | pro, ua, ubuntu-advantage, ubuntu-security-status, do-release-upgrade, unattended-upgrade, unattended-upgrades, needrestart, ubuntu-drivers, ubuntu-bug, apport-cli, apport-bug, apport-collect, apport-unpack, apport-retrace, lxc, lxd, cloud-id, cloud-init-per, ssh-import-id, update-motd, snapctl, pollinate, ec2metadata | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 부팅·로케일·시간 | update-grub, grub-install, grub-mkconfig, grub-probe, grub-editenv, grub-reboot, grub-set-default, update-initramfs, mkinitramfs, lsinitramfs, unmkinitramfs, update-ca-certificates, update-rc.d, invoke-rc.d, update-locale, locale-gen, localedef, tzselect, zdump, zic, hwclock, loadkeys, setfont, showkey, chvt, dumpkeys, openvt, fgconsole | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 계정·권한 보조 | chfn, chsh, chgpasswd, expiry, newusers, groupmems, grpck, pwck, pwconv, pwunconv, grpconv, grpunconv, vipw, vigr, cppw, cpgr, newgrp, sg, login, nologin, sudoedit, sudoreplay, cvtsudoers, sudo_logsrvd, sudo_sendlog, pam-auth-update, mkpasswd, whois | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 접근 제어·보안 | getfacl, setfacl, getcap, setcap, capsh, getpcaps, getfattr, setfattr, chattr, lsattr, apparmor_parser, aa-enabled, aa-complain, aa-enforce, aa-disable, aa-unconfined, aa-genprof, aa-logprof, aa-exec, aa-load, aa-remove-unknown, aa-teardown, aa-features-abi, aa-notify, fail2ban-client, fail2ban-regex, fail2ban-server | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| SSH·암호화 | ssh-agent, ssh-add, ssh-copy-id, ssh-keyscan, sftp, slogin, sshd, ssh-keysign, openssl, gpg, gpgv, gpgconf, gpg-agent, gpg-connect-agent, gpgsm, gpgtar, gpg-wks-client, certtool, c_rehash | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 감사·시간 동기화 | auditctl, auditd, augenrules, aureport, aulast, aulastlog, ausyscall, autrace, auvirt, chronyc, chronyd | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 네트워크 도구 | bridge, tc, nstat, lnstat, ctstat, rtstat, rdma, genl, routel, arp, arping, mii-tool, ethtool, iptables, ip6tables, iptables-save, iptables-restore, ip6tables-save, ip6tables-restore, iptables-legacy, nft, ipset, conntrack, tracepath, traceroute, mtr, mtr-packet, nc, netcat, nc.openbsd, ncat, nmap, nping, socat, telnet, ftp, tcpdump, dig, nslookup, host, rsync, rrsync, rsync-ssl, brctl, wg, wg-quick, openvpn, systemd-resolve, dhclient, domainname, dnsdomainname, nisdomainname, ypdomainname, ping6, showmount, exportfs, nfsstat, rpcinfo, smbclient, iscsiadm, multipath, multipathd, lftp, sshfs | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| LVM | pvcreate, pvs, pvdisplay, pvscan, pvresize, pvmove, pvremove, pvchange, pvck, vgcreate, vgs, vgdisplay, vgscan, vgextend, vgreduce, vgremove, vgrename, vgchange, vgexport, vgimport, vgmerge, vgsplit, vgcfgbackup, vgcfgrestore, vgck, vgconvert, vgmknodes, vgimportclone, lvcreate, lvs, lvdisplay, lvscan, lvextend, lvreduce, lvresize, lvremove, lvrename, lvchange, lvconvert, lvm, lvmdiskscan, lvmconfig, lvmdump, fsadm, dmsetup | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 파일 시스템·파티션 | mdadm, mke2fs, mkfs.ext4, mkfs.ext3, mkfs.ext2, e2fsck, fsck.ext4, fsck.ext3, fsck.ext2, tune2fs, resize2fs, dumpe2fs, debugfs, e2label, e4defrag, filefrag, badblocks, e2image, e2freefrag, e2undo, e2scrub, e2scrub_all, e4crypt, mklost+found, mkfs.xfs, xfs_repair, xfs_growfs, xfs_info, xfs_admin, xfs_db, xfs_fsr, xfs_io, xfs_quota, xfs_freeze, xfs_bmap, xfs_copy, xfs_logprint, xfs_metadump, xfs_mdrestore, xfs_ncheck, xfs_estimate, xfs_spaceman, xfs_scrub, xfs_rtcp, xfs_mkfile, mkfs.vfat, mkfs.fat, mkfs.msdos, fsck.fat, fatlabel, mkfs.minix, mkfs.cramfs, mkfs.bfs, fsck.minix, fsck.cramfs, parted, partprobe, gdisk, sgdisk, cgdisk, fixparts, cryptsetup, veritysetup, integritysetup, luksformat, quota, quotacheck, quotaon, quotaoff, edquota, repquota, setquota | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 압축·아카이브 | bzip2, bunzip2, bzcat, bzip2recover, bzcmp, bzdiff, bzgrep, bzegrep, bzfgrep, bzless, bzmore, bzexe, gzexe, uncompress, zcmp, zdiff, zgrep, zegrep, zfgrep, zless, zmore, zforce, znew, xz, unxz, xzcat, lzma, unlzma, lzcat, lzmainfo, xzcmp, xzdiff, xzgrep, xzegrep, xzfgrep, xzless, xzmore, zstd, unzstd, zstdcat, zstdmt, pzstd, zstdgrep, zstdless, zip, unzip, zipinfo, funzip, unzipsfx, zipcloak, zipnote, zipsplit, cpio, mt-gnu, tarcat, ar | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 컴파일러·바이너리 도구 | gcc, g++, cc, c++, cpp, make, gmake, ld, as, nm, objdump, objcopy, strip, readelf, ranlib, size, addr2line, c++filt, gprof, gdb, ldd, ldconfig, ld.so, iconv, pkg-config, python3, python3.12, python, pydoc3, python3-config, perl, perldoc, perlbug, perlthanks, sqlite3, m4, gettext, ngettext, envsubst, msgfmt, msgmerge, msgcat, msgunfmt, xgettext | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| vi 계열 | vi, vim.tiny, view, ex, rvi, rview, vim, vim.basic, rvim, vimdiff, vimtutor | vi 계열은 src/vi 의 편집기로 실제로 연다. 모든 항목이 가안(guess)이다. 확인할 점: `vi --version` 원문과 기능 목록, 시작 화면, 상태줄 문구(`"file" 12L, 345B`, `[New]`, `[readonly]`), /etc/virc 와 vim.sh 별칭 유무. vi 는 vim-tiny(compatible, showmode 꺼짐), vim 류는 vim 패키지가 설치된 것으로 가정. 버전 2:9.1.0016 은 패키지 페이지 기준 |
| 편집기·비교 | ed, red, rnano, diff3, sdiff, patch, screen, tmux, jq, ncdu, dc, ssh-argv0 | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 터미널·문서·검색 | tput, tset, reset, tic, toe, infocmp, infotocap, captoinfo, apropos, whatis, manpath, mandb, catman, lexgrog, accessdb, man-recode, locate, plocate, updatedb, lessecho, lesskey, lesspipe, lessfile, mawk, gawk, run-one, run-one-constantly, run-one-until-failure, run-one-until-success, run-this-one, keep-one-running, rbash, dash, bashbug | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 텍스트·파일 보충 | join, attr, chacl, pv, shasum, lsirq, irqtop, lsfd, uuidparse, fincore | 예제 출력 형식, 옵션 목록, 버전 문자열. 실제 계산: join |
| udev·D-Bus·FUSE | udevadm, systemd-hwdb, oomctl, userdbctl, dbus-send, dbus-monitor, dbus-uuidgen, dbus-daemon, gdbus, gio, fusermount3, fusermount, mkdosfs, dosfsck, dosfslabel, blkdeactivate, lvmpolld, iptables-nft, ip6tables-nft, xtables-nft-multi, xtables-legacy-multi, traceroute6, traceroute-nanog, usbhid-dump | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 콘솔·키보드(kbd) | kbdinfo, kbd_mode, setleds, getkeycodes, setkeycodes, showconsolefont, unicode_start, unicode_stop, kbdrate, setvtrgb, deallocvt, loadunimap, sensors-detect | 예제 출력 형식, 옵션 목록, 버전 문자열 |
| 펄·dpkg-dev·기타 보조 | cpan, json_pp, piconv, pod2man, pod2text, pod2html, pod2usage, podchecker, prove, zipdetails, corelist, h2ph, pdb3, gawkbug, iconvconfig, pldd, helpztags, shadowconfig, smartd, update-smart-drivedb, systemd, xfs_scrub_all, e2mmpstatus, dpkg-genchanges, dpkg-genbuildinfo, dpkg-gensymbols, dpkg-mergechangelogs, dpkg-distaddfile | 예제 출력 형식, 옵션 목록, 버전 문자열 |

`source`는 한 줄씩 실행하며 if, case, for 같은 블록은 건너뛴다(엔진에 복합 명령이 없다). md5sum 계열은 MD5를 직접 계산하고 나머지는 `crypto.subtle`을 쓴다. bc는 Number 기반이라 큰 수와 소수 자릿수에서 실제와 다를 수 있다.
