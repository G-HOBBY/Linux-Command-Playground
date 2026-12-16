// 패키지 도구, Ubuntu 전용 도구, 부팅과 로케일
export default String.raw`
## 패키지(apt·dpkg 계열)
@apt-config :: apt-config dump [패턴] :: apt의 설정값을 보여 준다.
o dump :: 전체 설정 출력
o shell 변수 항목 :: 셸 변수로 출력
e apt-config dump APT::Install-Recommends :: 추천 패키지 설치 여부 :: APT::Install-Recommends "true";
e apt-config shell CACHE Dir::Cache :: 캐시 경로 :: CACHE='/var/cache/apt/'
@apt-key :: apt-key list :: 예전 방식의 apt 서명 키를 다룬다. 24.04에서는 더 이상 쓰지 않는 방식이다.
o list :: 키 목록
o --version :: 버전
e apt-key list :: 키 목록(경고 포함) :: Warning: apt-key is deprecated. Manage keyring files in trusted.gpg.d instead (see apt-key(8)).
e apt-key --version :: 버전 :: apt-key 2.7.14
@apt-cdrom :: apt-cdrom add :: 설치 CD를 apt 저장소로 등록한다.
e apt-cdrom --version :: 버전 :: apt-cdrom 2.7.14
e sudo apt-cdrom add :: CD 등록 :: Using CD-ROM mount point /media/cdrom/\nUnmounting CD-ROM...\nE: Failed to mount the cdrom.
@apt-ftparchive :: apt-ftparchive packages 디렉터리 :: 로컬 저장소 색인(Packages)을 만든다.
e apt-ftparchive --version :: 버전 :: apt-ftparchive 2.7.14
e apt-ftparchive packages . :: 색인 만들기 ::
@apt-extracttemplates :: apt-extracttemplates 파일.deb :: deb 파일에서 debconf 템플릿을 꺼낸다.
e apt-extracttemplates --version :: 버전 :: apt-extracttemplates 2.7.14
e apt-extracttemplates --help :: 도움말 ::
@apt-sortpkgs :: apt-sortpkgs 파일 :: 패키지 목록 파일을 정렬해 보여 준다.
e apt-sortpkgs --version :: 버전 :: apt-sortpkgs 2.7.14
e apt-sortpkgs --help :: 도움말 ::
@add-apt-repository :: add-apt-repository [-r] 저장소 :: PPA나 저장소를 apt 소스에 추가한다.
o -r :: 저장소 제거
o -y :: 묻지 않고 진행
o -s :: 소스 저장소도 추가
e sudo add-apt-repository universe :: universe 저장소 켜기 :: 'universe' distribution component is already enabled for all sources.
e sudo add-apt-repository -y ppa:deadsnakes/ppa :: PPA 추가 :: Repository: 'Types: deb\nURIs: https://ppa.launchpadcontent.net/deadsnakes/ppa/ubuntu/\nSuites: noble\nComponents: main\n'\nDescription:\nMore info: https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa
@apt-add-repository :: apt-add-repository 저장소 :: add-apt-repository와 같다.
e sudo apt-add-repository universe :: universe 저장소 켜기 :: 'universe' distribution component is already enabled for all sources.
e apt-add-repository --help :: 도움말 ::
@dpkg-deb :: dpkg-deb -I|-c|-x|-b 파일.deb :: deb 패키지 파일을 열어 보거나 만든다.
o -I :: 제어 정보
o -c :: 포함된 파일 목록
o -x 대상 :: 압축 풀기
o -b 디렉터리 :: 패키지 만들기
e dpkg-deb -I tree.deb :: 제어 정보 :: dpkg-deb: error: failed to read archive 'tree.deb': No such file or directory
e dpkg-deb --version :: 버전 :: Debian 'dpkg-deb' package archive backend version 1.22.6 (amd64).
@dpkg-divert :: dpkg-divert --add --rename 파일 :: 패키지가 덮어쓰는 파일을 다른 곳으로 비켜 둔다.
o --list :: 현재 목록
o --add :: 추가
o --remove :: 제거
e dpkg-divert --list :: 목록 :: local diversion of /etc/init.d/ssh to /etc/init.d/ssh.dpkg-divert
e dpkg-divert --version :: 버전 :: Debian dpkg-divert version 1.22.6 (amd64).
@dpkg-statoverride :: dpkg-statoverride --list :: 패키지 파일의 소유자와 권한을 덮어쓰는 규칙을 관리한다.
o --list :: 목록
o --add :: 규칙 추가
e dpkg-statoverride --list :: 규칙 목록 :: root crontab 2755 /usr/bin/crontab\nroot shadow 2755 /usr/bin/chage
e dpkg-statoverride --version :: 버전 :: Debian dpkg-statoverride version 1.22.6 (amd64).
@dpkg-trigger :: dpkg-trigger [--no-await] 트리거 :: dpkg 트리거를 직접 발생시킨다.
e dpkg-trigger --help :: 도움말 ::
e dpkg-trigger --version :: 버전 :: Debian dpkg-trigger package trigger utility version 1.22.6 (amd64).
@dpkg-split :: dpkg-split --split|--join 파일 :: 큰 deb 파일을 나누거나 합친다.
e dpkg-split --version :: 버전 :: Debian dpkg-split package split utility version 1.22.6 (amd64).
e dpkg-split --help :: 도움말 ::
@dpkg-realpath :: dpkg-realpath 경로 :: 패키지 관리자가 보는 실제 경로를 보여 준다. usr-merge 때문에 /bin이 /usr/bin이 된다.
e dpkg-realpath /bin/ls :: 실제 경로 :: /usr/bin/ls
e dpkg-realpath --version :: 버전 :: Debian dpkg-realpath version 1.22.6 (amd64).
@dpkg-reconfigure :: dpkg-reconfigure [-f 방식] 패키지 :: 설치된 패키지의 설정 질문을 다시 띄운다.
o -f noninteractive :: 질문 없이 기본값
o -p low :: 질문 우선순위 낮춤
e sudo dpkg-reconfigure tzdata :: 시간대 다시 설정 ::
e sudo dpkg-reconfigure -f noninteractive tzdata :: 질문 없이 :: Current default time zone: 'Etc/UTC'\nLocal time is now:      Wed Dec 16 00:30:00 UTC 2026.\nUniversal Time is now:  Wed Dec 16 00:30:00 UTC 2026.
@dpkg-preconfigure :: dpkg-preconfigure 파일.deb :: 설치 전에 debconf 질문을 미리 처리한다.
e dpkg-preconfigure --help :: 도움말 ::
e dpkg-preconfigure --apt :: apt 훅 모드 ::
@dpkg-architecture :: dpkg-architecture [-q 변수] :: 빌드 아키텍처 정보를 보여 준다.
o -q 변수 :: 한 변수만(DEB_HOST_ARCH 등)
o -l :: 모든 변수
e dpkg-architecture -q DEB_HOST_ARCH :: 호스트 아키텍처 :: amd64
e dpkg-architecture -q DEB_HOST_MULTIARCH :: 멀티아크 경로 :: x86_64-linux-gnu
@dpkg-buildflags :: dpkg-buildflags --get CFLAGS :: 패키지 빌드에 권장되는 컴파일러 플래그를 보여 준다.
o --get 이름 :: 한 값
o --query :: 전체
e dpkg-buildflags --get CFLAGS :: C 플래그 :: -g -O2 -fno-omit-frame-pointer -mno-omit-leaf-frame-pointer -ffile-prefix-map=/build=. -fstack-protector-strong -fstack-clash-protection -Wformat -Werror=format-security -fcf-protection
e dpkg-buildflags --get LDFLAGS :: 링커 플래그 :: -Wl,-Bsymbolic-functions -Wl,-z,relro
@dpkg-buildpackage :: dpkg-buildpackage -us -uc :: 소스 디렉터리에서 deb 패키지를 만든다.
o -us -uc :: 서명 생략
o -b :: 바이너리만
e dpkg-buildpackage --version :: 버전 :: Debian dpkg-buildpackage version 1.22.6 (amd64).
e dpkg-buildpackage -us -uc -b :: 서명 없이 빌드 :: dpkg-buildpackage: error: cannot find debian/changelog
@dpkg-source :: dpkg-source -x 파일.dsc :: 소스 패키지를 풀거나 만든다.
o -x :: 풀기
o -b :: 만들기
e dpkg-source --version :: 버전 :: Debian dpkg-source version 1.22.6 (amd64).
e dpkg-source -x hello.dsc :: 소스 풀기 :: dpkg-source: error: cannot open file hello.dsc: No such file or directory
@dpkg-name :: dpkg-name 파일.deb :: deb 파일 이름을 이름_버전_아키텍처.deb로 바꾼다.
e dpkg-name --help :: 도움말 ::
e dpkg-name pkg.deb :: 이름 정리 :: dpkg-name: error: cannot find 'pkg.deb'
@dpkg-shlibdeps :: dpkg-shlibdeps 실행파일 :: 실행 파일이 쓰는 공유 라이브러리에서 의존성을 계산한다.
e dpkg-shlibdeps --version :: 버전 :: Debian dpkg-shlibdeps version 1.22.6 (amd64).
e dpkg-shlibdeps -O /usr/bin/ls :: 의존성 계산 :: dpkg-shlibdeps: error: cannot find library libselinux.so.1 needed by /usr/bin/ls
@dpkg-scanpackages :: dpkg-scanpackages 디렉터리 :: 디렉터리의 deb 파일로 Packages 색인을 만든다.
e dpkg-scanpackages --version :: 버전 :: Debian dpkg-scanpackages version 1.22.6 (amd64).
e dpkg-scanpackages . :: 색인 생성 :: dpkg-scanpackages: warning: no binary packages found in .
@dpkg-scansources :: dpkg-scansources 디렉터리 :: 소스 패키지 색인(Sources)을 만든다.
e dpkg-scansources --version :: 버전 :: Debian dpkg-scansources version 1.22.6 (amd64).
e dpkg-scansources . :: 색인 생성 ::
@dpkg-parsechangelog :: dpkg-parsechangelog [-S 필드] :: debian/changelog를 읽어 정보를 뽑는다.
o -S 필드 :: 한 필드만(Version 등)
e dpkg-parsechangelog --version :: 버전 :: Debian dpkg-parsechangelog version 1.22.6 (amd64).
e dpkg-parsechangelog -S Version :: 버전 필드 :: dpkg-parsechangelog: error: cannot open debian/changelog file: No such file or directory
@dpkg-vendor :: dpkg-vendor --is ubuntu :: 배포판 공급자를 확인한다.
o --is 이름 :: 맞으면 종료 코드 0
o --query Vendor :: 공급자 이름
e dpkg-vendor --query Vendor :: 공급자 :: Ubuntu
e dpkg-vendor --derives-from debian :: 데비안 파생 여부 ::
@dpkg-maintscript-helper :: dpkg-maintscript-helper rm_conffile 파일 버전 -- 인자 :: 패키지 설치 스크립트에서 설정 파일을 안전하게 지우거나 옮긴다.
e dpkg-maintscript-helper --version :: 버전 :: Debian dpkg-maintscript-helper version 1.22.6 (amd64).
e dpkg-maintscript-helper supports rm_conffile :: 기능 지원 여부 ::
@dpkg-gencontrol :: dpkg-gencontrol :: 패키지의 control 파일을 만든다. 패키지 빌드 과정에서 쓰인다.
e dpkg-gencontrol --version :: 버전 :: Debian dpkg-gencontrol version 1.22.6 (amd64).
e dpkg-gencontrol -h :: 도움말 ::
@dpkg-checkbuilddeps :: dpkg-checkbuilddeps :: 빌드에 필요한 패키지가 모두 설치됐는지 확인한다.
e dpkg-checkbuilddeps --version :: 버전 :: Debian dpkg-checkbuilddeps version 1.22.6 (amd64).
e dpkg-checkbuilddeps :: 확인 :: dpkg-checkbuilddeps: error: cannot open debian/control: No such file or directory
@update-alternatives :: update-alternatives --display|--config|--set 이름 :: 같은 기능을 하는 여러 프로그램 중 기본값을 고른다.
o --display 이름 :: 현재 선택과 후보
o --config 이름 :: 선택 메뉴
o --set 이름 경로 :: 바로 지정
o --list 이름 :: 후보 경로
e update-alternatives --display editor :: editor 후보 :: editor - auto mode\n  link best version is /bin/nano\n  link currently points to /bin/nano\n  link editor is /usr/bin/editor\n/bin/nano - priority 40\n/usr/bin/vim.tiny - priority 15
e update-alternatives --list editor :: 후보 경로 :: /bin/nano\n/usr/bin/vim.tiny
@start-stop-daemon :: start-stop-daemon --start|--stop --exec 파일 :: 데몬 프로세스를 시작하거나 멈추는 보조 도구. 예전 init 스크립트에서 쓴다.
o --start :: 시작
o --stop :: 중지
o --pidfile 파일 :: PID 파일
e start-stop-daemon --version :: 버전 :: start-stop-daemon 1.22.6 (Debian dpkg)
e sudo start-stop-daemon --stop --pidfile /run/none.pid :: 없는 PID 파일 ::
@debconf :: debconf 명령 :: debconf 질문 시스템을 거쳐 스크립트를 실행한다.
e debconf --help :: 도움말 ::
e debconf --version :: 버전 :: 
@debconf-show :: debconf-show 패키지 :: 패키지에 저장된 debconf 답변을 보여 준다.
e sudo debconf-show tzdata :: tzdata 답변 :: * tzdata/Areas: Etc\n  tzdata/Zones/Etc: UTC
e debconf-show --listowners :: 소유 패키지 목록 :: adduser\nbase-passwd\ncloud-init\ndebconf
@debconf-set-selections :: debconf-set-selections 파일 :: 설치 질문의 답을 미리 지정한다. 무인 설치에서 쓴다.
o -c :: 검사만
e debconf-set-selections --help :: 도움말 ::
e debconf-set-selections --checkonly /dev/null :: 형식 검사 ::
@debconf-communicate :: debconf-communicate [패키지] :: debconf 프로토콜로 질문 값을 읽고 쓴다.
e debconf-communicate --help :: 도움말 ::
e debconf-communicate tzdata :: 대화 모드(표준 입력) ::
@debconf-copydb :: debconf-copydb 원본 대상 :: debconf 데이터베이스를 복사한다.
e debconf-copydb --help :: 도움말 ::
e debconf-copydb --version :: 버전 ::
@debconf-escape :: debconf-escape -e|-u :: debconf 값의 줄바꿈 등을 이스케이프하거나 풀어 준다.
e debconf-escape --help :: 도움말 ::
e debconf-escape -e :: 이스케이프(표준 입력) ::
@debconf-apt-progress :: debconf-apt-progress -- apt 명령 :: apt 진행 상황을 debconf 진행 표시줄로 보여 준다.
e debconf-apt-progress --help :: 도움말 ::
e debconf-apt-progress --no-progress -- apt-get update :: 진행 표시 없이 ::

## Ubuntu 서비스·유지보수
@pro :: pro status|attach|enable 서비스 :: Ubuntu Pro 구독 상태를 보고 ESM, Livepatch 같은 서비스를 켠다.
o status :: 현재 상태
o attach 토큰 :: 구독 연결
o enable 서비스 :: 서비스 켜기
e pro status :: 상태 :: SERVICE          ENTITLED  STATUS    DESCRIPTION\nanbox-cloud      yes       disabled  Scalable Cloud Android\nesm-apps         yes       enabled   Expanded Security Maintenance for Applications\nesm-infra        yes       enabled   Expanded Security Maintenance for Infrastructure\nlivepatch        yes       disabled  Canonical Livepatch service\n\nThis machine is NOT attached to an Ubuntu Pro subscription.
e pro --version :: 버전 :: 33.2~24.04
@ua :: ua status :: pro의 옛 이름.
e ua status :: 상태 :: SERVICE          ENTITLED  STATUS    DESCRIPTION\nesm-apps         yes       enabled   Expanded Security Maintenance for Applications\nesm-infra        yes       enabled   Expanded Security Maintenance for Infrastructure\n\nThis machine is NOT attached to an Ubuntu Pro subscription.
e ua version :: 버전 :: 33.2~24.04
@ubuntu-advantage :: ubuntu-advantage status :: pro의 옛 이름(ua).
e ubuntu-advantage status :: 상태 :: SERVICE          ENTITLED  STATUS    DESCRIPTION\nesm-apps         yes       enabled   Expanded Security Maintenance for Applications\n\nThis machine is NOT attached to an Ubuntu Pro subscription.
e ubuntu-advantage version :: 버전 :: 33.2~24.04
@ubuntu-security-status :: ubuntu-security-status [--thirdparty|--unavailable] :: 설치된 패키지가 보안 업데이트 대상인지 요약해 보여 준다.
o --thirdparty :: 외부 저장소 패키지
o --unavailable :: 업데이트가 끊긴 패키지
e ubuntu-security-status :: 요약 :: 262 packages installed, of which:\n262 receive package updates with LTS until 4/2029\n\n0 packages are from third parties
e ubuntu-security-status --unavailable :: 끊긴 패키지 ::
@!do-release-upgrade :: do-release-upgrade [-c|-d] :: 다음 Ubuntu 릴리스로 업그레이드한다.
o -c :: 새 릴리스가 있는지만 확인
o -d :: 개발 릴리스로
e do-release-upgrade -c :: 새 릴리스 확인 :: Checking for a new Ubuntu release\nThere is no development version of an LTS available.\nTo upgrade to the latest non-LTS development release\nset Prompt=normal in /etc/update-manager/release-upgrades.
e do-release-upgrade --version :: 버전 :: do-release-upgrade 24.04.1
@!unattended-upgrade :: unattended-upgrade [-d] [--dry-run] :: 보안 업데이트를 자동으로 설치한다.
o -d :: 자세한 출력
o --dry-run :: 시험 실행
e sudo unattended-upgrade --dry-run :: 시험 실행 ::
e unattended-upgrade --version :: 버전 :: unattended-upgrade 2.9.1+nmu4ubuntu1
@!unattended-upgrades :: unattended-upgrades [-d] :: unattended-upgrade의 다른 이름.
e sudo unattended-upgrades --dry-run :: 시험 실행 ::
e unattended-upgrades --version :: 버전 :: unattended-upgrade 2.9.1+nmu4ubuntu1
@!needrestart :: needrestart [-r a|l|i] [-b] :: 업데이트 뒤 다시 시작해야 하는 서비스와 커널을 알려 준다.
o -r l :: 목록만
o -r a :: 자동으로 재시작
o -b :: 기계가 읽는 출력
e sudo needrestart -r l :: 재시작 필요 서비스 :: Scanning processes...\nScanning linux images...\n\nRunning kernel seems to be up-to-date.\n\nNo services need to be restarted.\n\nNo containers need to be restarted.\n\nNo user sessions are running outdated binaries.
e needrestart --version :: 버전 :: needrestart 3.6
@ubuntu-drivers :: ubuntu-drivers devices|list|install :: 하드웨어에 맞는 독점 드라이버(NVIDIA 등)를 찾고 설치한다.
o devices :: 드라이버가 필요한 장치
o list :: 설치 후보
o install :: 자동 설치
e ubuntu-drivers devices :: 장치 목록 ::
e ubuntu-drivers list :: 후보 목록 ::
@ubuntu-bug :: ubuntu-bug 패키지 :: 버그 보고서를 만들어 Launchpad로 보낸다.
e ubuntu-bug --help :: 도움말 ::
e ubuntu-bug -p bash :: 패키지로 보고 ::
@apport-cli :: apport-cli [-c 파일] [패키지] :: 터미널에서 충돌 보고서를 다룬다.
o -c 파일 :: 보고서 파일
e apport-cli --version :: 버전 :: 2.28.1
e apport-cli --help :: 도움말 ::
@apport-bug :: apport-bug 패키지 :: 버그 보고서를 만든다.
e apport-bug --help :: 도움말 ::
e apport-bug --version :: 버전 :: 2.28.1
@apport-collect :: apport-collect 버그번호 :: 기존 Launchpad 버그에 이 시스템 정보를 덧붙인다.
e apport-collect --help :: 도움말 ::
e apport-collect 12345 :: 정보 보내기 ::
@apport-unpack :: apport-unpack 보고서 대상 :: 충돌 보고서를 풀어 항목별 파일로 만든다.
e apport-unpack --help :: 도움말 ::
e apport-unpack report.crash out :: 보고서 풀기 ::
@apport-retrace :: apport-retrace 보고서 :: 충돌 보고서의 스택을 심볼 정보로 다시 해석한다.
e apport-retrace --help :: 도움말 ::
e apport-retrace report.crash :: 다시 해석 ::
@lxc :: lxc list|launch|exec 이름 :: LXD 컨테이너와 가상 머신을 다루는 클라이언트(snap으로 제공).
o list :: 인스턴스 목록
o launch 이미지 이름 :: 새로 만들어 시작
o exec 이름 -- 명령 :: 안에서 명령 실행
e lxc list :: 인스턴스 목록 :: If this is your first time running LXD on this machine, you should also run: lxd init\nTo start your first container, try: lxc launch ubuntu:24.04\nOr for a virtual machine: lxc launch ubuntu:24.04 --vm\n\n+------+-------+------+------+------+-----------+\n| NAME | STATE | IPV4 | IPV6 | TYPE | SNAPSHOTS |\n+------+-------+------+------+------+-----------+
e lxc --version :: 버전 :: 5.21.2
@lxd :: lxd init|--version :: LXD 데몬과 초기 설정.
o init :: 대화형 초기 설정
o --version :: 버전
e lxd --version :: 버전 :: 5.21.2 LTS
e sudo lxd init --dump :: 현재 설정 :: config: {}\nnetworks: []\nstorage_pools: []
@cloud-id :: cloud-id [-l|-j] :: cloud-init이 알아낸 클라우드 종류를 보여 준다.
o -l :: 긴 형식
o -j :: JSON
e cloud-id :: 클라우드 종류 :: nocloud
e cloud-id -l :: 긴 형식 :: nocloud
@!cloud-init-per :: cloud-init-per once|instance|always 이름 명령 :: 한 번만, 인스턴스마다, 매번 실행되게 명령을 감싼다.
e cloud-init-per --help :: 도움말 ::
e sudo cloud-init-per once demo echo hi :: 한 번만 실행 :: hi
@ssh-import-id :: ssh-import-id gh:사용자|lp:사용자 :: GitHub이나 Launchpad에서 공개 키를 가져와 authorized_keys에 넣는다.
e ssh-import-id --help :: 도움말 ::
e ssh-import-id gh:octocat :: GitHub 키 가져오기 :: 2026-12-16 00:30:00,000 INFO Authorized key ['256', 'SHA256:...', 'octocat@github/1', '(ED25519)']\n2026-12-16 00:30:00,001 INFO [1] SSH keys [Authorized]
@update-motd :: update-motd :: 로그인 때 보이는 메시지(motd)를 갱신한다. 24.04에서는 /etc/update-motd.d를 직접 쓴다.
e update-motd --help :: 도움말 ::
e update-motd :: 실행 :: 
@snapctl :: snapctl get|set|services :: snap 안에서 snap 설정과 서비스를 다루는 도구.
e snapctl --help :: 도움말 ::
e snapctl get name :: 설정 읽기 :: error: cannot invoke snapctl operation commands (here "get") from outside of a snap
@pollinate :: pollinate [-r] :: 서버가 처음 부팅할 때 무작위 시드를 가져와 엔트로피를 채운다.
e pollinate --help :: 도움말 ::
e sudo pollinate -r :: 다시 실행 ::
@ec2metadata :: ec2metadata --instance-id :: 클라우드 인스턴스 메타데이터를 조회한다.
e ec2metadata --help :: 도움말 ::
e ec2metadata --instance-id :: 인스턴스 ID :: ec2metadata: unable to connect to metadata service

## 부팅·로케일·시간
@!update-grub :: update-grub :: GRUB 설정 파일(/boot/grub/grub.cfg)을 다시 만든다.
e sudo update-grub :: 설정 생성 :: Sourcing file '/etc/default/grub'\nGenerating grub configuration file ...\nFound linux image: /boot/vmlinuz-6.8.0-31-generic\nFound initrd image: /boot/initrd.img-6.8.0-31-generic\nWarning: os-prober will not be executed to detect other bootable partitions.\nAdding boot menu entry for UEFI Firmware Settings ...\ndone
e update-grub --help :: 도움말 ::
@!grub-install :: grub-install [--target=형식] 장치 :: GRUB 부트로더를 디스크에 설치한다.
e sudo grub-install /dev/sda :: BIOS 설치 :: Installing for i386-pc platform.\nInstallation finished. No error reported.
e grub-install --version :: 버전 :: grub-install (GRUB) 2.12-1ubuntu7
@!grub-mkconfig :: grub-mkconfig -o 파일 :: GRUB 설정을 생성한다.
o -o 파일 :: 출력 파일
e sudo grub-mkconfig -o /boot/grub/grub.cfg :: 설정 생성 :: Sourcing file '/etc/default/grub'\nGenerating grub configuration file ...\ndone
e grub-mkconfig --version :: 버전 :: grub-mkconfig (GRUB) 2.12-1ubuntu7
@!grub-probe :: grub-probe -t fs 경로 :: 경로나 장치의 파일 시스템 정보를 GRUB 관점에서 알려 준다.
o -t fs :: 파일 시스템 종류
o -t device :: 장치 이름
e sudo grub-probe -t fs /boot :: /boot 파일 시스템 :: ext2
e sudo grub-probe -t device /boot :: /boot 장치 :: /dev/sda2
@!grub-editenv :: grub-editenv list :: GRUB 환경 블록(grubenv)을 보거나 바꾼다.
o list :: 변수 목록
o set 이름=값 :: 값 지정
e sudo grub-editenv list :: 변수 목록 :: recordfail=1
e sudo grub-editenv - set recordfail=0 :: 변수 변경 ::
@!grub-reboot :: grub-reboot 항목 :: 다음 부팅 한 번만 쓸 GRUB 항목을 정한다.
e sudo grub-reboot 1 :: 다음 부팅 항목 ::
e grub-reboot --version :: 버전 :: grub-reboot (GRUB) 2.12-1ubuntu7
@!grub-set-default :: grub-set-default 항목 :: 기본 부팅 항목을 정한다.
e sudo grub-set-default 0 :: 첫 항목을 기본으로 ::
e grub-set-default --version :: 버전 :: grub-set-default (GRUB) 2.12-1ubuntu7
@!update-initramfs :: update-initramfs -u [-k 커널] :: 부팅용 초기 램디스크(initramfs)를 만든다.
o -u :: 갱신
o -c :: 새로 생성
o -k 버전 :: 커널 지정
e sudo update-initramfs -u :: 현재 커널 갱신 :: update-initramfs: Generating /boot/initrd.img-6.8.0-31-generic
e sudo update-initramfs -u -k all :: 모든 커널 갱신 :: update-initramfs: Generating /boot/initrd.img-6.8.0-31-generic
@!mkinitramfs :: mkinitramfs -o 출력 [커널버전] :: initramfs 이미지를 만든다.
o -o 파일 :: 출력 파일
e sudo mkinitramfs -o /tmp/initrd.img 6.8.0-31-generic :: 이미지 만들기 ::
e mkinitramfs --help :: 도움말 ::
@lsinitramfs :: lsinitramfs [-l] 이미지 :: initramfs 이미지의 파일 목록을 보여 준다.
o -l :: 자세히
e lsinitramfs /boot/initrd.img :: 파일 목록 :: lsinitramfs: cannot open /boot/initrd.img: No such file or directory
e lsinitramfs --help :: 도움말 ::
@unmkinitramfs :: unmkinitramfs 이미지 대상 :: initramfs 이미지를 디렉터리에 푼다.
e unmkinitramfs --help :: 도움말 ::
e unmkinitramfs /boot/initrd.img /tmp/initrd :: 풀기 ::
@!update-ca-certificates :: update-ca-certificates [--fresh] :: 신뢰하는 CA 인증서 묶음을 갱신한다.
o --fresh :: 처음부터 다시 만들기
e sudo update-ca-certificates :: 인증서 갱신 :: Updating certificates in /etc/ssl/certs...\n0 added, 0 removed; done.\nRunning hooks in /etc/ca-certificates/update.d...\ndone.
e sudo update-ca-certificates --fresh :: 새로 만들기 :: Clearing symlinks in /etc/ssl/certs...\ndone.\nUpdating certificates in /etc/ssl/certs...\n146 added, 0 removed; done.
@!update-rc.d :: update-rc.d 이름 enable|disable|defaults :: SysV init 스크립트의 자동 시작을 설정한다. 내부적으로 systemd가 처리한다.
o enable :: 켜기
o disable :: 끄기
e sudo update-rc.d ssh enable :: 자동 시작 켜기 ::
e update-rc.d --help :: 도움말 ::
@!invoke-rc.d :: invoke-rc.d 이름 start|stop|restart :: 정책을 확인한 뒤 init 스크립트를 실행한다.
e invoke-rc.d --help :: 도움말 ::
e sudo invoke-rc.d ssh restart :: ssh 재시작 ::
@!update-locale :: update-locale LANG=값 :: 시스템 기본 로케일(/etc/default/locale)을 바꾼다.
e sudo update-locale LANG=en_US.UTF-8 :: 기본 로케일 지정 ::
e update-locale --help :: 도움말 ::
@!locale-gen :: locale-gen [로케일] :: 지정한 로케일 데이터를 만든다.
e sudo locale-gen en_US.UTF-8 :: 로케일 생성 :: Generating locales (this might take a while)...\n  en_US.UTF-8... done\nGeneration complete.
e locale-gen --help :: 도움말 ::
@localedef :: localedef -i 입력 -f 문자셋 이름 :: 로케일 정의 파일을 컴파일한다.
o -i 파일 :: 로케일 정의
o -f 문자셋 :: 문자 집합
e localedef --list-archive :: 설치된 로케일 :: C.utf8\nen_US.utf8
e localedef --version :: 버전 :: localedef (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
@tzselect :: tzselect :: 질문에 답해 시간대 이름을 찾는다. 설정은 하지 않고 이름만 알려 준다.
e tzselect --help :: 도움말 ::
e tzselect --version :: 버전 :: tzselect (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
@zdump :: zdump [-v] 시간대 :: 시간대의 현재 시각이나 전환 시점을 보여 준다.
o -v :: 전환 시점 전부
e zdump Asia/Seoul :: 서울 시각 :: Asia/Seoul  Wed Dec 16 09:30:00 2026 KST
e zdump UTC :: UTC 시각 :: UTC  Wed Dec 16 00:30:00 2026 UTC
@zic :: zic -d 대상 파일 :: 시간대 정의 파일을 컴파일해 zoneinfo를 만든다.
e zic --version :: 버전 :: zic (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
e zic --help :: 도움말 ::
@!hwclock :: hwclock [-r|-w|-s] :: 하드웨어 시계를 읽거나 시스템 시계와 맞춘다.
o -r :: 하드웨어 시계 읽기
o -w :: 시스템 시각을 하드웨어에 쓰기
o -s :: 하드웨어 시각을 시스템에
e sudo hwclock -r :: 하드웨어 시계 :: 2026-12-16 00:30:00.123456+00:00
e hwclock --version :: 버전 :: hwclock from util-linux 2.39.3
@loadkeys :: loadkeys 키맵 :: 콘솔 키보드 배열을 적재한다.
e loadkeys --version :: 버전 :: loadkeys from kbd 2.6.4
e sudo loadkeys us :: 미국 배열 ::
@setfont :: setfont [글꼴] :: 콘솔 글꼴을 바꾼다.
e setfont --version :: 버전 :: setfont from kbd 2.6.4
e setfont -h :: 도움말 ::
@showkey :: showkey [-a|-k|-s] :: 입력한 키의 코드를 보여 준다.
o -a :: ASCII 코드
o -k :: 키코드
e showkey --version :: 버전 :: showkey from kbd 2.6.4
e showkey -a :: 문자 코드 보기 :: Press any keys - Ctrl-D will terminate this program
@chvt :: chvt 번호 :: 활성 가상 콘솔을 바꾼다.
e chvt --help :: 도움말 ::
e sudo chvt 2 :: tty2로 전환 :: chvt: couldn't get a file descriptor referring to the console
@dumpkeys :: dumpkeys :: 현재 콘솔 키 배열을 출력한다.
e dumpkeys --version :: 버전 :: dumpkeys from kbd 2.6.4
e dumpkeys -h :: 도움말 ::
@openvt :: openvt [-c 번호] 명령 :: 새 가상 콘솔에서 명령을 실행한다.
e openvt --version :: 버전 :: openvt from kbd 2.6.4
e openvt -h :: 도움말 ::
@fgconsole :: fgconsole :: 활성 가상 콘솔 번호를 보여 준다.
e fgconsole --version :: 버전 :: fgconsole from kbd 2.6.4
e fgconsole :: 현재 콘솔 :: Couldn't get a file descriptor referring to the console.
`;
