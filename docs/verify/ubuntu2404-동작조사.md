# ubuntu2404 동작 전수조사

대상: 실제로는 여러 단계를 거치거나 상태를 바꾸는데 고정 한 줄 출력이나 "지원하지 않습니다"로 처리되던 명령. 조사 방법은 카탈로그 명령을 하나씩 세션에서 실행해 상태가 따라오는지 확인한 것이다. 근거 v는 real(실기), doc(공식 문서·매뉴얼 형식), guess(추정).

## 이미 상태까지 따라가던 것 (손대지 않음)

| 영역 | 동작 | 연결되는 명령 |
|---|---|---|
| apt update | Hit/Get 줄, Fetched, Reading package lists, "N packages can be upgraded", 비root 잠금 오류, 첫 실행 이후 Hit | apt list --upgradable |
| apt upgrade / full-upgrade / dist-upgrade | 목록, "N upgraded, ...", Need to get, Y/n 질문(ctx.ask), Get/Unpacking/Setting up, needrestart 문구, -y, -s, 최신일 때 "0 upgraded" | dpkg -l, apt list --installed, apt policy, /var/log/apt/history.log, dpkg.log |
| apt install / remove / purge / autoremove | 의존성 추가 설치, 제거 시 의존 패키지, 자동 설치 표시, 서비스 등록·삭제, 파일 생성·삭제, 디스크 사용량 | systemctl, ls, df, dpkg -L, dpkg -S |
| apt 오류 | Unable to locate package, lock-frontend 권한 오류, already the newest version, is not installed | |
| systemctl | start/stop/restart/enable/disable/mask/reload, is-active, status, list-units | journalctl, ps |
| useradd/adduser/userdel/passwd/usermod/groupadd | passwd, group, shadow, 홈 디렉터리, 비밀번호 질문 | id, getent, ls /home |
| ufw, netplan, crontab, hostnamectl, timedatectl | 규칙·설정 저장, 질문, 적용 | ufw status, ip, crontab -l, date |

## 이번에 채운 것

| 영역 | 이전 | 지금 | v |
|---|---|---|---|
| apt-mark hold + upgrade | hold 표시만 하고 upgrade가 무시 | "The following packages have been kept back:" 와 "N not upgraded" 에 반영, 나머지만 업그레이드, apt list --upgradable에 남음 | doc |
| apt install 이름=버전 | "Unable to locate package nginx=1.0" | 후보 버전이면 설치, 아니면 `E: Version 'x' for 'p' was not found` | doc |
| apt install ./파일.deb | Unable to locate | 없는 파일은 `E: Unsupported file ./a.deb given on commandline`, 있는 파일은 지원하지 않는다고 알림 | guess |
| apt -o 옵션 | 다음 인자를 패키지 이름으로 처리 | 값을 건너뜀 | doc |
| apt rdepends, apt-get check | Invalid operation | rdepends는 패키지 데이터 안의 역의존만 출력, check는 3줄 헤더만 출력 | guess |
| apt-get download/source/build-dep, apt satisfy/edit-sources/changelog | Invalid operation | 지원하지 않는다고 명시(저장소 파일·소스를 다루지 않음) | - |
| apt -s upgrade | Inst 줄만 | Conf 줄 추가 | doc |
| dpkg --configure -a | "ignoring request to remove -a" 경고 | 조용히 종료, 패키지 지정 시 Setting up 출력 | guess |
| snap install/remove 후 이력 | snap changes 없음 | snap changes 표(ID, Status, Spawn, Ready, Summary), 없으면 "No changes found." | guess |
| snap install 발행자 표시 | `canonical✓` | `Canonical✓` (설치 문구는 표시 이름 사용) | guess |
| mount -a | 마운트 목록 전체를 출력 | 조용히 종료(fstab 항목은 이미 마운트됨) | doc |
| mount -o remount,ro / | "special device remount,ro does not exist" | 상태 저장. mount, findmnt에 ro 표시, touch/mkdir/rm이 `Read-only file system`으로 거부. /boot, / 만 지원, 그 밖은 `mount point not mounted or bad option` | guess |
| swapon -a | 표를 출력 | 조용히 종료 | doc |
| LVM | lvs/vgs/pvs 고정 출력, lvcreate 등은 예제 문구뿐 | 상태(VG 5887 extent, LV 목록)를 가진다. lvcreate -L/-l(%FREE, %VG), lvremove(질문), lvextend(-L, -l, -r), lvs/vgs/pvs(-o 지원), lvscan. 공간 부족, 이름 중복, 사용 중 LV 오류. 비root는 LVM 경고 | doc |
| resize2fs | 고정 예제 | 루트 LV 크기에 맞춰 df -h /가 바뀜. 이미 같으면 "Nothing to do!" | doc |
| shutdown | 항상 "scheduled" 한 줄 | now는 즉시, +N·hh:mm은 예약 시각 계산, -c 취소, -r, 잘못된 시각 오류 | doc |
| reboot, poweroff, systemctl reboot/poweroff/halt | 빈 출력 | 연결 종료 문구 후, reboot은 uptime 초기화, 프로세스·서비스·로그인 기록을 새 부팅 기준으로 옮김 | guess |

## 아직 못 채운 것

| 영역 | 이유 |
|---|---|
| apt update 진행 표시(0% [Working], Ign/Err), 네트워크 실패 | 엔진에 대기·갱신 출력이 없어 정적 줄로만 가능. 오류 문구 형식이 확실하지 않음 |
| 업그레이드 뒤 서비스 재시작 대화 상자(needrestart), /var/run/reboot-required, 로그인 안내 "System restart required" | 대화 상자는 TUI. 커널 패키지가 목록에 없어 재부팅 필요 상태가 생기지 않음 |
| apt install로 .deb 직접 설치, dpkg -i | 패키지 파일 내용이 없음 |
| do-release-upgrade, unattended-upgrade, add-apt-repository, apt-key | 저장소·네트워크 전제. 형식이 확실하지 않아 "지원하지 않습니다"로 둠 |
| snap refresh 실제 갱신, snap install 진행 줄 | 갱신 대상 데이터 없음. TTY 진행 표시는 형식 확인 못함 |
| fdisk 대화형, parted, mkfs, mount 신규 장치, pvcreate/vgcreate/vgextend, lvreduce/lvresize, lvdisplay/vgdisplay | 추가 디스크 모델이 없음. lvdisplay, vgdisplay는 고정 출력이라 lvcreate 후 값이 어긋남 |
| /etc/fstab 편집이 mount -a에 반영 | mount -a가 fstab을 읽지 않음 |
| 소요 시간 흉내 | 엔진에 sleep/대기 API가 없음(요청 파일에 적음) |
