# rocky9 동작 전수조사

여러 단계로 진행되거나 상태를 바꾸는 명령 중 정적 한 줄 출력이거나 "지원하지 않습니다"로 처리되던 것을 모았다. 조사 기준은 `src/os/rocky9`의 코드형 명령(136개)과 선언형 명령(607개)이다. 엔진에는 대기(sleep) API가 없어서, 브라우저에서만 `setTimeout`으로 수십~수백 ms 기다리는 `pause`(`src/os/rocky9/lib.js`)를 쓴다. 노드 테스트에서는 기다리지 않는다.

상태 열: 구현됨(조사 전부터 상태 반영), 이번 구현, 미구현(지원하지 않는다고 답함), 불가(엔진 제약).

## 1. 패키지 관리자 (우선순위 1)

| 동작 | 실제 동작 | 상태 | 근거 |
|---|---|---|---|
| dnf install | 메타데이터 확인, 의존성 해석 표, Transaction Summary, 크기, Is this ok, 다운로드 줄, 트랜잭션 검사, Installing 줄, Complete! | 구현됨. 이번에 -y에서 확인 줄 제거, 단일 패키지 다운로드 줄 형식, 단계별 지연 추가 | doc |
| dnf update/upgrade | 갱신 목록 표, 확인, 다운로드, Upgrading/Cleanup/Verifying, Upgraded 목록 | 구현됨. 이번에 갱신 전 버전 보관, 일치 없는 인자의 "No match"와 "No packages marked for update", 지연 추가 | doc |
| dnf update 후 상태 | rpm -q, check-update, history에 반영 | 구현됨 | - |
| 이미 최신 | "Dependencies resolved. Nothing to do. Complete!" | 구현됨 | doc |
| -y / --assumeno | -y는 질문 줄 없이 진행, --assumeno는 표 출력 뒤 중단 | 이번 수정(이전에는 -y에도 질문 줄을 찍음) | doc |
| 메타데이터 새로고침 | clean 또는 48시간 경과 뒤 첫 명령이 저장소별 내려받기 줄을 출력, 새로 켠 저장소도 같음 | 이번 구현 | guess |
| dnf makecache | 저장소별 내려받기 줄 + Metadata cache created. | 이번 구현(이전에는 고정 문구) | guess |
| dnf clean all/metadata/packages/dbcache/expire-cache | "N files removed", 이후 메타데이터 다시 내려받음 | 이번 구현(이전에는 고정 "27 files removed") | doc/guess |
| dnf reinstall | Reinstalling 표, Cleanup, Reinstalled. 지워진 파일 복구 | 이번 구현(이전에는 "already installed"로 끝남) | doc |
| dnf downgrade | Downgrading 표, Downgraded | 이번 구현. 갱신으로 올라간 패키지만 가능(저장소에 옛 버전 목록이 없음) | guess |
| dnf history undo / redo | 설치 취소=제거, 제거 취소=설치, 갱신 취소=downgrade, redo=같은 명령 재실행 | 이번 구현. 최초 기록(1번)은 상세 기록이 없어 거절 | guess |
| dnf history info | 트랜잭션 상세(Packages Altered 목록 포함) | 부분 구현(Altered 목록 없음) | - |
| dnf history rollback | 지정 시점까지 일괄 되돌림 | 미구현 | - |
| dnf autoremove | 쓰지 않는 의존 패키지 표와 확인 | 이번 구현(이전에는 항상 Nothing to do) | doc |
| EPEL GPG 키 가져오기 | 첫 설치 때 Importing GPG key 블록과 확인 | 이번 구현 | guess |
| dnf remove | 의존 패키지 연쇄 제거 표, Erasing, Removed | 구현됨. 이번에 단계 지연과 history 기록 추가 | doc |
| dnf config-manager | 저장소 켜기/끄기 | 구현됨. 켠 저장소는 다음 명령에서 메타데이터를 내려받음 | doc |
| dnf module list/enable/disable/reset/install | 모듈 스트림 표, 상태 변경 | 미구현. 출력 형식과 AppStream 모듈 목록을 확신할 수 없음 | - |
| dnf group list/install/remove | 그룹 표, 패키지 묶음 설치 | 미구현. 그룹별 패키지 목록이 없음 | - |
| dnf distro-sync, swap, mark, repoquery, download, deplist, versionlock, needs-restarting, updateinfo | - | 미구현("지원하지 않습니다") | - |
| dnf update --security, -x | 옵션 | 미구현(알 수 없는 옵션 오류) | - |
| rpm -e | 제거(--nodeps 포함) | 구현됨. 이번에 --nodeps 추가 | doc |
| rpm -i / -U / -F / -V / --import | 설치, 갱신, 검증, 키 가져오기 | 미구현. .rpm 파일 개념이 없고 변경 파일 비교 기준(원본 해시)이 없음 | - |
| yum | dnf와 같음 | 구현됨 | - |
| yum-config-manager, yumdownloader, reposync, createrepo, repoquery, package-cleanup, needs-restarting | 선언형 | 미구현(예제 한 줄만) | - |

## 2. systemctl, 서비스

| 동작 | 상태 |
|---|---|
| start, stop, restart, reload, enable, disable, mask, unmask, daemon-reload, reset-failed, set-default, status, is-active, is-enabled | 구현됨. state.os.services와 프로세스·포트·journalctl에 반영 |
| isolate, rescue/emergency 전환, kill, edit, cat, list-dependencies, list-timers, show-environment | 미구현("Unknown command verb"). isolate는 세션이 끊기는 동작이라 안내만 필요 |
| service, chkconfig(SysV 호환) | 선언형 한 줄. 미구현 |
| systemd-run, systemd-tmpfiles, loginctl, machinectl, coredumpctl, localectl, networkctl, resolvectl | 선언형 한 줄. 미구현 |
| shutdown, reboot, halt, poweroff | 고정 안내 한 줄("세션을 유지합니다"). 실제로는 세션 종료, 재접속, uptime 초기화. 미구현 |

## 3. 사용자, 계정

| 동작 | 상태 |
|---|---|
| useradd, usermod, userdel, groupadd, groupmod, groupdel, gpasswd, chage, passwd, su, sudo | 구현됨. passwd 새 암호 묻기 포함. 암호 입력 숨김은 엔진 요청 사항(docs/requests/rocky9.md) |
| chpasswd, newusers, visudo, vipw, vigr, pwck, grpck, pwconv, newgrp, chsh, chfn, groupmems, faillock | 선언형 한 줄. 상태를 바꾸는 chpasswd, chsh, newusers가 우선 대상이었으나 이번에는 미구현 |

## 4. 디스크, 마운트, LVM

| 동작 | 상태 |
|---|---|
| mount, umount | 구현됨(tmpfs, bind, 알려진 장치). 상태는 state.os.mounts에 반영되어 df, findmnt에 보임 |
| fstab 편집 후 mount -a | mount -a가 아무것도 하지 않고 성공 |
| fdisk, parted, sfdisk, gdisk, partprobe | 예제 입력(fdisk -l, parted print)만 고정 출력. 파티션 생성 대화형 입력(n, p, w)과 상태 변경 미구현 |
| mkfs.xfs, mkfs.ext4, mkfs, mke2fs, mkswap, wipefs, xfs_growfs, resize2fs, tune2fs, fsck | 추가 디스크(sdb)가 없어 "장치 없음" 오류만 낸다. 대상 디스크 모델을 만들어야 구현 가능 |
| pvcreate, vgcreate, lvcreate, lvextend, lvreduce, lvremove, vgextend, vgremove, pvremove | 위와 같은 이유로 미구현. lvs, vgs, pvs는 rl 볼륨 그룹 고정 출력 |
| swapon, swapoff | 선언형 한 줄. free 출력에 반영되지 않음 |
| dd, truncate, fallocate | 선언형 한 줄. 파일을 만들거나 크기를 바꾸지 않음 |
| 디스크 모델이 필요한 묶음 | 디스크 목록·파티션 표·LVM 구성을 state에 두고 lsblk, df, blkid, fdisk, mount, lvs가 같이 읽게 하는 설계가 선행되어야 한다. 다음 작업 후보 |

## 5. 네트워크

| 동작 | 상태 |
|---|---|
| firewall-cmd (--add-*, --remove-*, --permanent, --reload, --list-*) | 구현됨. 런타임/영구 구분 반영 |
| nmcli con mod/up/down, device | 구현됨(ipv4 설정 한정). 그 밖의 속성은 미지원 안내 |
| ip addr add/del, link set | 구현됨(ip 코드형) |
| nmtui, nm-connection-editor | 전체 화면 프로그램이라 안내만 |
| iptables, nft, ip6tables, ipset | 선언형 한 줄. 규칙 추가가 목록에 반영되지 않음. 미구현 |
| ssh, scp, sftp, rsync, curl, wget | 외부망이 없다고 보고 실패 출력. 상대 장비가 없어 구현하지 않는다 |
| ssh-keygen, ssh-copy-id | 선언형 한 줄. 키 파일 생성, ~/.ssh 반영 미구현 |
| hostnamectl set-hostname | 구현됨 |

## 6. 스케줄, 프로세스

| 동작 | 상태 |
|---|---|
| crontab -l/-e/-r/파이프 입력 | 구현됨(state.os.cron) |
| at, atq, atrm, batch | 선언형 한 줄. 미구현. at> 프롬프트와 heredoc 입력, "job 1 at ..." 줄이 필요 |
| kill, pkill, killall, ps, top | 구현됨(프로세스 표 반영) |
| nice, renice, nohup, timeout, time, ionice, setsid, stdbuf | 선언형 한 줄 또는 쉘 내장 미지원. 다른 명령을 감싸 실행해야 하는데 엔진의 중첩 실행이 출력을 캡처하지 못한다(docs/requests/rocky9.md) |
| 백그라운드 작업(&), jobs, bg, fg, wait, disown | 불가. 엔진이 "background jobs are not supported"를 낸다 |

## 7. 파일, 압축, 개발 도구

| 동작 | 상태 |
|---|---|
| tar, gzip, gunzip, zcat | 구현됨(vfs 노드에 보관) |
| zip, unzip, bzip2, bunzip2, xz, unxz, zstd | 선언형 한 줄(없는 파일 오류). 파일 생성과 "adding: ..."/"inflating: ..." 줄 미구현. 다음 후보 |
| cpio, rpm2cpio | 선언형 한 줄 |
| git | `git status`가 저장소 아님 오류만. init, add, commit, log 미구현. 상태가 커서 별도 설계 필요 |
| chattr, lsattr, setfacl, getfacl, setcap, getcap, chcon, semanage, semodule | 선언형 한 줄. 속성·ACL·문맥이 ls, stat에 반영되지 않음 |
| sed -i, install, mkfifo, mknod, split, shred, rename | 일부 선언형 한 줄. 파일 상태를 바꾸지 않음 |
| pip, python3, perl, gcc, make | 선언형 한 줄 |
| podman, buildah, skopeo | 외부망·런타임이 없어 구현하지 않음 |

## 구현 순서

1. 패키지 관리자: 이번에 완료(reinstall, downgrade, history undo/redo, autoremove, clean/makecache, 메타데이터 내려받기, GPG 키, -y/--assumeno 수정).
2. 다음 후보: 디스크 모델(sdb 추가, fdisk/mkfs/LVM/mount 일관 반영), zip/unzip/bzip2/xz 파일 생성, shutdown/reboot 세션 흐름, at, useradd 계열 보조(chpasswd, chsh).
3. 엔진 요청 필요: 암호 입력 숨김, 중첩 실행 캡처(nice, nohup, timeout), 백그라운드 작업.
