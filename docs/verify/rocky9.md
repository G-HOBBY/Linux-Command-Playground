# Rocky Linux 9 출력 대조표

출력은 실제 Rocky 서버(9.x)로 대조하기 전까지 모두 가안이다. 버전 문자열, 프로세스 번호, 메모리 수치, 패키지 크기는 기억에 기댄 값이라 근거를 달지 않았다.
근거 level은 `profile.verifyLevels`(명령 이름 -> real/doc/guess)에 있다. real은 sort, uniq, cut, tr, sed, awk, tar 같이 입력이 같으면 출력이 정해지는 동작, 나머지는 guess다. 지금 구현 763개 중 real 61개, doc 0개, guess 702개(92%)다.

## 먼저 볼 값

| 항목 | 확인할 점 |
|---|---|
| 버전 | `VER`(9.9), 코드명(Blue Onyx), 커널 5.14.0-611.el9.x86_64, systemd 252-51.el9_6.2, NetworkManager 1.52.0, chrony 4.6.1, 패키지별 버전-릴리스 |
| 설치 직후 상태 | 기본 설치 패키지 목록(70개 안팎, `rpm -qa | wc -l`은 실제로는 300~400개), 부팅 시 켜진 서비스, 열린 포트(sshd만), 프로세스 번호와 시작 시각 |
| 시각 | 서버 시각을 2026-12-16 09:30(KST), 부팅 2일 4시간 전으로 고정했다. 상대 시각 표기("2 days ago")는 이 값에서 계산한다 |
| root 비밀번호 | 시뮬레이터 약속으로 rocky다. 실제 서버와 무관하다 |

## 패키지

| 명령 | 확인할 점 |
|---|---|
| dnf install | 트랜잭션 표 열 너비, "Installing dependencies:" 구역, 다운로드 속도와 시간 줄, "Running scriptlet" 줄 유무, 첫 실행 때 메타데이터 줄("Last metadata expiration check"), Installed 목록 열 배치 |
| dnf remove | "Removing unused dependencies" 구역 표기, 보호 패키지(bash, systemd 등) 제거 거부 문구, 의존 패키지 연쇄 제거 질문 |
| dnf update, check-update | 갱신 대상 5개(openssl, openssl-libs, curl, libcurl, tzdata)는 임의로 정한 값이다. check-update 종료 코드 100 |
| dnf search, info, list, provides | 검색 결과 형식("Name Matched: ..."), info의 항목과 순서, list의 3열 간격 |
| dnf repolist, history, autoremove, makecache, clean | repolist의 저장소 id와 이름(baseos, appstream, extras), history 열(ID, Command line, Date and time, Action(s), Altered), clean 문구 |
| dnf -y, --assumeno | v:doc. -y는 "Is this ok" 줄을 출력하지 않고 바로 진행, --assumeno는 표만 보이고 "Operation aborted."로 끝나는지 |
| dnf 메타데이터 내려받기 | v:guess. clean all 또는 48시간 경과 뒤 첫 명령에서 저장소별 `이름  속도 | 크기  00:00` 줄을 내고 이어서 "Last metadata expiration check: 0:00:01 ago"를 내는지, 저장소 순서(BaseOS, AppStream, Extras), 저장소 크기·속도 값 |
| dnf reinstall | v:doc. "Reinstalling:" 구역, "Reinstall  1 Package", 단계(Reinstalling, Cleanup, Verifying 2회, 번호 k/2n), 끝 목록 "Reinstalled:". 설치돼 있지 않을 때 문구, 저장소가 꺼진 패키지의 "Installed package ... not available." 문구(guess) |
| dnf downgrade | v:guess. 갱신으로 올라간 패키지만 이전 버전으로 돌린다(저장소의 옛 버전 목록은 없다). "Downgrading:", "Downgrade  1 Package", "Downgraded:". 더 내릴 수 없을 때 "Package X of lowest version already installed, cannot downgrade it." |
| dnf history undo, redo | v:guess. 설치 취소는 제거 트랜잭션, 제거 취소는 설치, 갱신 취소는 downgrade로 처리한다. 기록이 없는 1번(최초 설치)은 지원하지 않는다고 답한다. 실제의 "Last metadata expiration check" 줄 유무, history 표에 남는 명령 문구(`history undo 3`) |
| dnf autoremove | v:doc. 표 제목 "Removing unused dependencies:"만 나오는지, 의존 패키지가 없을 때 "Nothing to do." 앞의 메타데이터 줄 유무(여기서는 내지 않는다) |
| dnf clean | v:doc. `all`, `metadata`, `dbcache`는 "N files removed"(저장소당 9개, 기본 27개), `packages`는 0개, `expire-cache`는 출력 없음. 인자 없는 `dnf clean`, `headers`의 실제 출력 |
| EPEL GPG 키 가져오기 | v:guess. epel-release 설치 뒤 EPEL 패키지를 처음 설치할 때 "Importing GPG key 0x3228467C:" 블록(Userid, Fingerprint, From)과 "Is this ok [y/N]:", "Key imported successfully". 키 ID, 지문, 거절했을 때 "Key import failed (code 2)" / "Error: GPG check FAILED" |
| dnf module, group, distro-sync 등 | 구현하지 않는다. 호출하면 지원하지 않는다고 답한다(출력을 지어내지 않음) |
| yum | dnf로 연결되는 안내 문구가 있는지(Rocky 9는 yum이 dnf 링크) |
| rpm | -qa 정렬 순서, -qi 필드(Group, Signature, Packager 등), -ql 파일 수, -qf 없는 파일 문구, -e 의존성 오류 문구 |

## 서비스, 로그

| 명령 | 확인할 점 |
|---|---|
| systemctl status | 첫 줄 점 색, Loaded 줄의 preset 표기(enabled/disabled), Active 줄의 상대 시각, Tasks 수, Memory·CPU 줄, CGroup 트리, 하단 로그 줄 수 |
| systemctl start/stop/restart/enable/disable | enable의 "Created symlink ... →" 문구와 경로, disable의 "Removed ..." 문구, 포트 충돌 시 "Job for x.service failed" 안내 |
| systemctl list-units, list-unit-files | 열 폭, 상태 문자열(loaded active running), 끝줄 요약("N loaded units listed.") |
| systemctl is-active/is-enabled/is-failed, get-default, mask | 단어 출력과 종료 코드, 없는 유닛 문구 |
| journalctl | 줄 형식(날짜 호스트 식별자[pid]), -u 필터 시 "-- Logs begin at" 줄 유무, -p 우선순위 이름, -k 커널 줄 형식, --disk-usage 수치 |
| hostnamectl, timedatectl, chronyc | hostnamectl의 Chassis·Virtualization·Hardware 줄, timedatectl의 줄 순서와 문구, chronyc tracking 필드 값 |
| crontab | 잘못된 줄 오류 문구(`"-":1: bad minute`), -e를 편집기 없이 거절하는 문구는 시뮬레이터 안내다 |

## 사용자

| 명령 | 확인할 점 |
|---|---|
| useradd | 홈 디렉터리 생성과 /etc/skel 복사, 메일 파일, UID 시작(1000), 같은 이름 그룹 생성, 이미 있음 오류 문구, 비 root 거부 문구 |
| usermod, userdel, groupadd, groupmod, groupdel | -aG 동작, -L 잠금이 shadow에 !로 표시되는 방식, userdel -r 안내, 주 그룹 삭제 거부 문구 |
| passwd | 입력 프롬프트 문구, 너무 짧은/사전 단어 경고, `--stdin`, -S 출력 형식(`dev1 PS 2026-12-16 0 99999 7 -1 (Password set, SHA512 crypt.)`) |
| chage, gpasswd, getent, groups | chage -l 항목 순서와 날짜 형식, getent group 구성원 표기 |
| su, sudo | sudo 첫 사용 안내 문구와 비밀번호 3회 실패 문구, wheel이 아닐 때 "is not in the sudoers file" 문구와 로그, su 비밀번호 오류 문구("Authentication failure"), `su -` 후 프롬프트와 홈 |
| who, w, last, lastlog | 열 폭, last의 reboot 줄과 "wtmp begins" 날짜, lastlog의 Never logged in 열 위치 |

## 프로세스, 시스템

| 명령 | 확인할 점 |
|---|---|
| ps | aux/ef 열 폭과 START 표기(같은 날이면 시:분, 아니면 월일), 커널 스레드 목록과 PID, 서비스별 명령줄 |
| top | 헤더 숫자(Tasks, %Cpu, MiB Mem), 정렬 기준, 열 폭. 배치 한 번 출력만 지원한다 |
| kill, pkill, pgrep, killall | 시그널 이름 목록 순서, 없는 PID 문구, -9로 죽은 서비스의 상태(failed) |
| free, uptime, vmstat | free의 단위 반올림, uptime의 "load average" 값(고정값), 설치한 서비스 만큼 used가 늘어나는 정도 |
| lscpu, lsmod, dmesg, sysctl | lscpu의 항목, lsmod 모듈 이름과 크기, dmesg 줄 형식과 내용 |
| uname, id, hostname | 공통 명령을 상속한 것으로 근거 level은 guess다. uname -a의 커널 버전·빌드 문자열, id의 `context=` 값(unconfined_u:unconfined_r:unconfined_t:s0-s0:c0.c1023), hostname 기본값(rocky9) |
| date, cal, env, printenv, umask | date 기본 형식(AM/PM, KST), env의 변수 목록과 순서(실제로는 로그인 방식마다 다르다) |
| which, type, whereis, man | which의 alias 줄 표기, man은 카탈로그 내용으로 만든 간이 출력이다 |

## 네트워크

| 명령 | 확인할 점 |
|---|---|
| ip | addr/link/route의 줄 형식, `-br` 열 폭, altname(enp11s0) 줄, add/del 후 반영 |
| ss, netstat | 열 폭, 프로세스 열 형식, 서비스 설치·시작·중지가 포트 목록에 반영되는지. netstat은 net-tools 설치 후에만 존재한다 |
| ping | 지연 시간은 고정값이다. 요약 줄 형식 |
| nmcli | device/connection 표 열 폭, modify 후 up 해야 반영되는 동작, 연결 UUID는 임의 값 |
| firewall-cmd | --list-all 줄 순서와 `forward: yes` 줄, 런타임/영구 분리와 --reload 동작, 오류 코드 문구(INVALID_SERVICE 등), firewalld 중지 시 "not running" 문구 |

## 디스크

| 명령 | 확인할 점 |
|---|---|
| df | 장치 이름(rl-root), 크기와 사용량(35G, 2.5G)은 임의 값, -i의 inode 수 |
| du | 디렉터리 크기 계산 방식(파일 내용 길이 기준, 실제 블록 단위와 다르다) |
| lsblk | 트리 문자와 열 폭, MOUNTPOINTS 열, -f의 UUID(임의 값) |
| mount, umount, findmnt | tmpfs 마운트 후 df 반영, 오류 문구("not mounted", "mount point is busy"), mount 목록의 옵션 문자열 |
| blkid, lvs, vgs, pvs | UUID와 크기는 임의 값 |

## 텍스트, 파일, 압축

| 명령 | 확인할 점 |
|---|---|
| sort, uniq, cut, tr, tee, xargs, seq, nl, rev, tac | GNU coreutils 동작과 일치하는지(드문 옵션은 일부만 지원한다) |
| sed, awk | sed는 치환, 삭제, 줄 출력, 주소 범위, -i, -n, -E를 지원한다. awk는 BEGIN/END, 패턴, 배열, printf, 사용자 함수를 지원한다. gawk 확장 함수는 확인하지 않았다 |
| diff, cmp | normal·unified 형식 줄 번호와 헤더 시각. 끝 줄바꿈이 없는 파일의 안내 줄은 구현하지 않았다 |
| md5sum, sha256sum, base64 | 해시 값은 알고리즘 구현이라 실제와 같다. 파일 이름 열 형식 |
| less, more | 화면을 넘기지 않고 전체를 출력한다 |
| ln, readlink, realpath, stat, file | stat의 Device·Inode·Birth 줄 값(임의 값), file의 판별 문구(ASCII text, ELF 등) |
| rmdir, mktemp, chgrp, tree | 오류 문구, mktemp 이름의 무작위 부분(결정적 값), tree는 tree 패키지를 설치해야 나온다 |
| tar, gzip, gunzip, zcat | 묶인 내용은 시뮬레이터 메모리의 노드로 보관한다. 압축 파일 크기는 추정식이고 실제 gzip 결과와 다르다. tar -t 출력 순서, "Removing leading `/'" 문구 |

## SELinux

| 명령 | 확인할 점 |
|---|---|
| getenforce, setenforce | 모드 전환과 커널 audit 로그 줄(`type=1404`), 비 root 오류 문구 |
| sestatus | 줄 순서와 열 정렬, 설정 파일(/etc/selinux/config)을 sed로 바꾸면 "Mode from config file"에 반영되는 동작, `Max kernel policy version` 값 |
| getsebool, setsebool | 불리언 목록은 일부 15개뿐이다. -P 동작은 활성 값과 같이 처리한다 |
| restorecon | 문맥 추적을 하지 않아 변경 줄을 출력하지 않는다 |
| ls -Z, ls -lZ, stat | 컨텍스트는 경로 접두어 표(/root, /home, /etc, /var/log 등)로 정한 값이라 chcon·restorecon으로 바뀌지 않는다. -Z 없는 ls는 공통 ls를 그대로 쓴다 |

## 엔진 한계로 달라지는 점

| 항목 | 내용 |
|---|---|
| 비밀번호 입력 | 화면에 그대로 보인다. 실제 서버는 입력이 가려진다(`ctx.ask`에 숨김 옵션 없음) |
| su -c, sudo 명령 | 내부에서 `shell.run`으로 실행해 출력이 파이프로 이어지지 않는다 |
| alias | 세션 안에서 바꾼다. 엔진이 프로필 객체를 공유하므로 `ctx.shell.profile`을 복사본으로 바꿔 처리했다 |
| vi, vim, view, ex, rvi, rview, vimdiff, vimtutor | vi 계열은 src/vi 의 편집기로 실제로 연다. 모든 항목이 가안(guess)이다. 확인할 점: `vi --version` 원문과 기능 목록, 시작 화면, 상태줄 문구(`"file" 12L, 345B`, `[New]`, `[readonly]`), /etc/virc 와 vim.sh 별칭 유무. vim-enhanced 가 설치된 것으로 가정(vi 도 vim 으로 동작). 버전 8.2.2637 만 미러 패키지명 기준이고 빌드 일자·패치 목록은 추정. vimdiff 는 비교 화면을 지원하지 않는다. crontab -e는 거절한다 |
| 로그인 | 로그인·계정 인증은 자리만 있다. 접속자 정보(root, pts/0, 192.168.10.5)는 고정 값이다 |

## 확장 명령 (src/os/rocky9/ext)

카탈로그를 763개로 넓히면서 추가한 명령 592개 중 대부분은 선언형(`ext/cat-*.js`)이다. 예제 입력에 한해 고정 출력을 내고, 그 밖의 조합은 "지원하지 않습니다" 안내를 낸다. `--help`는 카탈로그의 사용법·옵션 요약이고 실제 장비의 도움말이 아니다. `--version`은 문자열을 확인한 명령에만 있고 나머지는 버전 정보가 없다는 안내를 낸다.

| 항목 | 확인할 점 |
|---|---|
| 전체 | 선언형 명령은 파일·프로세스·디스크 상태를 읽지 않는다. 같은 예제를 상태가 바뀐 뒤 실행해도 출력이 같다 |
| 실제 계산(real) | sha1sum, sha384sum, sha512sum, cksum, expr, factor, pushd, popd, dirs, dc, numfmt, systemd-escape. 해시·cksum은 Node crypto 값과 대조했다. 나머지 real은 입력이 같으면 출력이 정해지는 동작이다 |
| 버전 문자열 | util-linux 2.37.4, procps-ng 3.3.17, iproute2-6.2.0, systemd 252-51.el9_6.2, e2fsprogs 1.46.5, xfsprogs 6.4.0, LVM 2.03.23, OpenSSH 8.7p1, Python 3.9.21, gcc 11.5.0, git 2.47.3 등은 기억에 의존한 값이다. 패키지 업데이트로 달라진다 |
| 외부망·원격 장비 | ssh, scp, curl, wget, dig, nslookup, dnf 저장소, podman pull은 외부망이 없다고 보고 실패 출력을 낸다(문구와 종료 코드 확인) |
| 존재하지 않는 장치 | sdb 같은 추가 디스크를 쓰는 예제(mkfs, pvcreate, mdadm 등)는 장치가 없다는 오류를 낸다. 가상 디스크는 sda(40G)와 rl-root/rl-swap뿐이다 |
| 전체 화면 프로그램 | nano, htop, ncdu, atop, nmtui, cfdisk, info, watch, tload는 열 수 없다는 안내를 낸다 |
| 장비 값 | lspci, lsusb, lshw, dmidecode, lsscsi, ethtool, smartctl, sensors, ipmitool의 출력은 VMware 가상 서버를 가정한 가안이다 |
| 샘플 값 | iostat, mpstat, sar, pidstat, slabtop, systemd-analyze, systemd-cgls, pstree, lsns, lslocks의 수치와 PID는 임의로 정한 값이다 |
| 설치 여부 | sysstat, iotop, nmap, mtr, traceroute, tcpdump, ncdu, atop, stress, fail2ban, clamscan 등은 기본 설치가 아니다. 시뮬레이터는 설치 여부를 확인하지 않고 항상 실행된다 |
| 이관 메모 | 선언형 출력은 모두 정적 문자열이라 Windows 전용 경로를 쓰지 않는다 |
