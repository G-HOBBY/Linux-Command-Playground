// 계정 보조, 권한과 보안, SSH, 암호화, 감사, 시간 동기화
export default String.raw`
## 계정·권한 보조
@chfn :: chfn [-f 이름] [사용자] :: 계정의 이름, 전화번호 같은 GECOS 정보를 바꾼다.
o -f 이름 :: 실명
o -r 호실 :: 사무실 호수
e chfn --help :: 도움말 ::
e sudo chfn -f "Ubuntu Admin" ubuntu :: 실명 바꾸기 ::
@chsh :: chsh [-s 셸] [사용자] :: 로그인 셸을 바꾼다.
o -s 셸 :: 새 셸 경로
o -l :: 사용 가능한 셸 목록
e chsh -l :: 셸 목록 :: /bin/sh\n/bin/bash\n/usr/bin/bash\n/bin/rbash\n/usr/bin/rbash\n/usr/bin/sh\n/bin/dash\n/usr/bin/dash
e sudo chsh -s /bin/bash ubuntu :: bash로 바꾸기 ::
@!chgpasswd :: chgpasswd :: 그룹 비밀번호를 한꺼번에 바꾼다. 표준 입력은 그룹:비밀번호 형식이다.
o -e :: 이미 암호화된 값
e chgpasswd --help :: 도움말 ::
e sudo chgpasswd -e :: 암호화 값으로 입력(표준 입력) ::
@expiry :: expiry -c|-f :: 비밀번호 만료 정보를 확인하거나 강제 변경을 요구한다. 로그인 과정에서 쓰인다.
o -c :: 만료 확인
o -f :: 만료 강제
e expiry --help :: 도움말 ::
e expiry -c :: 만료 확인 ::
@!newusers :: newusers 파일 :: passwd 형식 파일로 계정을 한꺼번에 만든다.
o -r :: 시스템 계정으로
e newusers --help :: 도움말 ::
e sudo newusers users.txt :: 일괄 생성 :: newusers: cannot open users.txt
@!groupmems :: groupmems -g 그룹 -a|-d|-l :: 그룹 멤버를 추가, 삭제, 나열한다.
o -a 사용자 :: 추가
o -d 사용자 :: 삭제
o -l :: 목록
e sudo groupmems -g sudo -l :: sudo 그룹 멤버 :: ubuntu
e groupmems --help :: 도움말 ::
@!grpck :: grpck [-r] :: /etc/group 파일의 형식을 검사한다.
o -r :: 읽기 전용
e sudo grpck -r :: 읽기 전용 검사 ::
e grpck --help :: 도움말 ::
@!pwck :: pwck [-r] :: /etc/passwd와 /etc/shadow의 형식을 검사한다.
o -r :: 읽기 전용
e sudo pwck -r :: 읽기 전용 검사 :: user 'lp': directory '/var/spool/lpd' does not exist\nuser 'news': directory '/var/spool/news' does not exist\npwck: no changes
e pwck --help :: 도움말 ::
@!pwconv :: pwconv :: /etc/passwd의 비밀번호를 /etc/shadow로 옮긴다.
e sudo pwconv :: 변환 ::
e pwconv --help :: 도움말 ::
@!pwunconv :: pwunconv :: shadow 비밀번호를 passwd로 되돌린다. 보안상 권하지 않는다.
e pwunconv --help :: 도움말 ::
e sudo pwunconv :: 되돌리기 ::
@!grpconv :: grpconv :: /etc/group의 비밀번호를 /etc/gshadow로 옮긴다.
e sudo grpconv :: 변환 ::
e grpconv --help :: 도움말 ::
@!grpunconv :: grpunconv :: gshadow를 group으로 되돌린다.
e grpunconv --help :: 도움말 ::
e sudo grpunconv :: 되돌리기 ::
@!vipw :: vipw [-s] :: /etc/passwd를 잠그고 편집기로 연다. -s는 shadow.
o -s :: /etc/shadow 편집
e vipw --help :: 도움말 ::
e sudo vipw -s :: shadow 편집(편집기 실행) ::
@!vigr :: vigr [-s] :: /etc/group을 잠그고 편집기로 연다.
o -s :: /etc/gshadow 편집
e vigr --help :: 도움말 ::
e sudo vigr :: group 편집(편집기 실행) ::
@!cppw :: cppw 파일 :: 잠금을 잡고 /etc/passwd를 지정한 파일로 교체한다.
e cppw --help :: 도움말 ::
e sudo cppw new_passwd :: 파일로 교체 :: cppw: cannot open new_passwd
@!cpgr :: cpgr 파일 :: 잠금을 잡고 /etc/group을 지정한 파일로 교체한다.
e cpgr --help :: 도움말 ::
e sudo cpgr new_group :: 파일로 교체 :: cpgr: cannot open new_group
@newgrp :: newgrp [그룹] :: 현재 셸의 그룹 ID를 바꿔 새 셸을 연다.
e newgrp sudo :: sudo 그룹으로 ::
e newgrp --help :: 도움말 ::
@sg :: sg 그룹 -c 명령 :: 지정한 그룹 권한으로 명령을 실행한다.
o -c 명령 :: 실행할 명령
e sg ubuntu -c id :: ubuntu 그룹으로 id :: uid=1000(ubuntu) gid=1000(ubuntu) groups=1000(ubuntu),4(adm),24(cdrom),27(sudo),30(dip),110(lxd)
e sg --help :: 도움말 ::
@login :: login [-p] [사용자] :: 로그인 프로그램. 보통 getty가 호출한다.
e login --help :: 도움말 ::
e login ubuntu :: 이미 로그인한 상태에서 :: login: Cannot possibly work without effective root
@nologin :: nologin :: 로그인을 막는 셸. 서비스 계정의 셸로 쓴다.
e nologin :: 실행 :: This account is currently not available.
e nologin --help :: 도움말 ::
@!sudoedit :: sudoedit 파일 :: sudo -e와 같다. 임시 복사본을 일반 사용자 권한으로 편집한 뒤 되돌려 놓는다.
e sudoedit --help :: 도움말 ::
e sudoedit /etc/hosts :: hosts 편집(편집기 실행) ::
@sudoreplay :: sudoreplay [-l] [ID] :: sudo 입출력 로그를 재생하거나 목록으로 본다.
o -l :: 기록된 세션 목록
e sudoreplay -l :: 세션 목록 :: sudoreplay: unable to open /var/log/sudo-io: No such file or directory
e sudoreplay --version :: 버전 :: sudoreplay version 1.9.15p5
@cvtsudoers :: cvtsudoers -f 형식 파일 :: sudoers 파일을 LDAP, JSON 같은 다른 형식으로 바꾼다.
o -f json :: JSON으로
e cvtsudoers --version :: 버전 :: cvtsudoers version 1.9.15p5
e cvtsudoers -f json /etc/sudoers :: JSON 변환 :: cvtsudoers: /etc/sudoers: Permission denied
@sudo_logsrvd :: sudo_logsrvd :: sudo 입출력 로그를 받는 로그 서버.
e sudo_logsrvd --version :: 버전 :: sudo_logsrvd version 1.9.15p5
e sudo_logsrvd --help :: 도움말 ::
@sudo_sendlog :: sudo_sendlog -h 서버 로그디렉터리 :: 저장된 sudo 로그를 로그 서버로 보낸다.
e sudo_sendlog --version :: 버전 :: sudo_sendlog version 1.9.15p5
e sudo_sendlog --help :: 도움말 ::
@!pam-auth-update :: pam-auth-update [--package] :: PAM 인증 모듈 구성을 메뉴로 고른다.
o --package :: 패키지 설치 스크립트용
o --force :: 수정 사항 덮어쓰기
e sudo pam-auth-update --help :: 도움말 ::
e sudo pam-auth-update --package :: 비대화형 ::
@mkpasswd :: mkpasswd [-m 방식] 비밀번호 :: 비밀번호의 해시를 만든다.
o -m sha-512 :: 해시 방식
o -s :: 표준 입력에서 읽기
e mkpasswd -m sha-512 secret :: SHA-512 해시 :: $6$Zk3dQ1xW$yHn0q4mU2V6r8dKj3b5pGfLz7TcQe1AaNw9sXoRu4iBvC0tYh2MnJ8kEfDl6pQsW3zXaR5uTgV7yBn1cO9wHiK/
e mkpasswd --version :: 버전 :: mkpasswd 5.5.17
@whois :: whois 도메인|IP :: 도메인이나 IP의 등록 정보를 조회한다.
o -h 서버 :: 조회 서버
e whois --version :: 버전 :: Version 5.5.17.\n\nReport bugs to <md@linux.it>.
e whois example.com :: 도메인 조회 :: whois: connect: Network is unreachable

## 접근 제어·보안
@getfacl :: getfacl 파일 :: 파일의 ACL(접근 제어 목록)을 보여 준다.
o -R :: 하위까지
e getfacl /etc/hostname :: ACL 보기 :: getfacl: Removing leading '/' from absolute path names\n# file: etc/hostname\n# owner: root\n# group: root\nuser::rw-\ngroup::r--\nother::r--\n
e getfacl --version :: 버전 :: getfacl 2.3.2
@setfacl :: setfacl -m u:사용자:권한 파일 :: 파일에 사용자나 그룹 단위 ACL을 지정한다.
o -m 규칙 :: ACL 추가·수정
o -x 규칙 :: ACL 삭제
o -b :: ACL 모두 제거
o -R :: 하위까지
e setfacl -m u:ubuntu:rw /tmp/shared.txt :: ubuntu에게 읽기·쓰기 :: setfacl: /tmp/shared.txt: No such file or directory
e setfacl --version :: 버전 :: setfacl 2.3.2
@getcap :: getcap [-r] 경로 :: 파일의 리눅스 capability를 보여 준다.
o -r :: 하위까지
e getcap /usr/bin/ping :: ping의 capability :: /usr/bin/ping cap_net_raw=ep
e getcap -r /usr/bin :: 아래 전체 :: /usr/bin/ping cap_net_raw=ep\n/usr/bin/mtr-packet cap_net_raw=ep
@!setcap :: setcap 권한 파일 :: 파일에 capability를 부여해 root 없이 특정 권한만 쓰게 한다.
o -r :: 제거
o -v :: 확인
e sudo setcap cap_net_bind_service=+ep /usr/local/bin/app :: 낮은 포트 바인딩 허용 :: Failed to set capabilities on file '/usr/local/bin/app': No such file or directory
e setcap -r /usr/local/bin/app :: 제거 ::
@capsh :: capsh --print :: 현재 프로세스의 capability 집합을 보여 준다.
o --print :: 현재 상태
e capsh --print :: 현재 상태 :: Current: =\nBounding set =cap_chown,cap_dac_override,cap_dac_read_search,cap_fowner,cap_fsetid,cap_kill,cap_setgid,cap_setuid\nSecurebits: 00/0x0/1'b0 (no-new-privs=0)
e capsh --version :: 버전 :: capsh 2.66
@getpcaps :: getpcaps PID :: 프로세스의 capability를 보여 준다.
e getpcaps 1 :: init의 capability :: 1: =ep
e getpcaps 1087 :: cron의 capability :: 1087: =ep
@getfattr :: getfattr -d 파일 :: 파일의 확장 속성을 보여 준다.
o -d :: 모든 값 덤프
o -m 패턴 :: 이름 필터
e getfattr -d /etc/hostname :: 확장 속성 ::
e getfattr --version :: 버전 :: getfattr 2.5.2
@setfattr :: setfattr -n 이름 -v 값 파일 :: 파일의 확장 속성을 지정한다.
o -n 이름 :: 속성 이름
o -v 값 :: 속성 값
o -x 이름 :: 속성 삭제
e setfattr -n user.comment -v memo /tmp/x :: 속성 쓰기 :: setfattr: /tmp/x: No such file or directory
e setfattr --version :: 버전 :: setfattr 2.5.2
@chattr :: chattr +i|-i 파일 :: 파일의 ext 속성(변경 불가 i, 추가만 a 등)을 바꾼다.
o +i :: 변경 불가
o +a :: 추가만 가능
o -R :: 하위까지
e sudo chattr +i /etc/hostname :: 수정 못 하게 잠금 ::
e sudo chattr -i /etc/hostname :: 잠금 해제 ::
@lsattr :: lsattr [-aR] 경로 :: 파일의 ext 속성을 보여 준다.
o -a :: 숨김 파일 포함
o -d :: 디렉터리 자체
e lsattr /etc/hostname :: 속성 :: --------------e------- /etc/hostname
e lsattr -d /etc :: 디렉터리 자체 :: --------------e------- /etc
@!apparmor_parser :: apparmor_parser -r|-a|-R 프로파일 :: AppArmor 프로파일을 커널에 적재, 교체, 제거한다.
o -r :: 교체
o -a :: 추가
o -R :: 제거
e sudo apparmor_parser -r /etc/apparmor.d/usr.sbin.tcpdump :: 다시 적재 ::
e apparmor_parser --version :: 버전 :: AppArmor parser version 4.0.1
@!aa-enabled :: aa-enabled :: AppArmor가 켜져 있는지 알려 준다.
e aa-enabled :: 켜짐 여부 :: Yes
e aa-enabled --help :: 도움말 ::
@!aa-complain :: aa-complain 프로파일 :: 프로파일을 학습(complain) 모드로 바꿔 위반을 기록만 한다.
e sudo aa-complain /etc/apparmor.d/usr.sbin.tcpdump :: 학습 모드 :: Setting /etc/apparmor.d/usr.sbin.tcpdump to complain mode.
e aa-complain --help :: 도움말 ::
@!aa-enforce :: aa-enforce 프로파일 :: 프로파일을 강제(enforce) 모드로 바꾼다.
e sudo aa-enforce /etc/apparmor.d/usr.sbin.tcpdump :: 강제 모드 :: Setting /etc/apparmor.d/usr.sbin.tcpdump to enforce mode.
e aa-enforce --help :: 도움말 ::
@!aa-disable :: aa-disable 프로파일 :: 프로파일을 끈다.
e sudo aa-disable /etc/apparmor.d/usr.sbin.tcpdump :: 끄기 :: Disabling /etc/apparmor.d/usr.sbin.tcpdump.
e aa-disable --help :: 도움말 ::
@!aa-unconfined :: aa-unconfined [--paranoid] :: 네트워크를 쓰지만 프로파일이 없는 프로세스를 찾는다.
o --paranoid :: 모든 프로세스 검사
e sudo aa-unconfined :: 제한 없는 프로세스 :: 981 /usr/sbin/sshd not confined\n1087 /usr/sbin/cron (/usr/sbin/cron)
e aa-unconfined --help :: 도움말 ::
@!aa-genprof :: aa-genprof 프로그램 :: 프로그램 실행을 관찰해 AppArmor 프로파일 초안을 만든다.
e aa-genprof --help :: 도움말 ::
e sudo aa-genprof /usr/bin/myapp :: 프로파일 생성 ::
@!aa-logprof :: aa-logprof :: 로그의 위반 기록으로 프로파일을 갱신한다.
e aa-logprof --help :: 도움말 ::
e sudo aa-logprof :: 프로파일 갱신 :: Reading log entries from /var/log/syslog.\nUpdating AppArmor profiles in /etc/apparmor.d.
@!aa-exec :: aa-exec -p 프로파일 명령 :: 지정한 AppArmor 프로파일 아래에서 명령을 실행한다.
o -p 프로파일 :: 적용할 프로파일
e aa-exec --help :: 도움말 ::
e aa-exec -p unconfined ls :: 프로파일 지정 실행 :: aa-exec: ERROR: profile 'unconfined' does not exist
@!aa-load :: aa-load 프로파일 :: 프로파일을 커널에 적재한다. apparmor_parser의 간단한 호출.
e aa-load --help :: 도움말 ::
e sudo aa-load /etc/apparmor.d/usr.sbin.tcpdump :: 적재 ::
@!aa-remove-unknown :: aa-remove-unknown :: 디스크에 파일이 없는 프로파일을 커널에서 제거한다.
e sudo aa-remove-unknown :: 제거 ::
e aa-remove-unknown --help :: 도움말 ::
@!aa-teardown :: aa-teardown :: 적재된 AppArmor 프로파일을 모두 내린다.
e aa-teardown --help :: 도움말 ::
e sudo aa-teardown :: 모두 내리기 :: Unloading AppArmor profiles
@aa-features-abi :: aa-features-abi -x 파일 :: 커널이 지원하는 AppArmor 기능 목록을 보여 준다.
e aa-features-abi --help :: 도움말 ::
e aa-features-abi -x /sys/kernel/security/apparmor/features :: 기능 목록 ::
@aa-notify :: aa-notify -s 1 :: AppArmor 거부 알림을 보여 준다.
e aa-notify --help :: 도움말 ::
e aa-notify -s 1 :: 최근 하루 요약 ::
@fail2ban-client :: fail2ban-client status [감옥] :: fail2ban 데몬의 상태를 조회하고 제어한다.
o status :: 전체 상태
o status sshd :: sshd 감옥 상태
o set 감옥 unbanip IP :: 차단 해제
e sudo fail2ban-client status :: 전체 상태 :: Status\n|- Number of jail:\t1\n'- Jail list:\tsshd
e fail2ban-client --version :: 버전 :: Fail2Ban v1.0.2
@fail2ban-regex :: fail2ban-regex 로그 필터 :: 로그에 필터 정규식이 얼마나 맞는지 시험한다.
e fail2ban-regex --version :: 버전 :: fail2ban-regex v1.0.2
e fail2ban-regex /var/log/auth.log /etc/fail2ban/filter.d/sshd.conf :: sshd 필터 시험 :: ERROR: Failed to open /var/log/auth.log: Permission denied
@fail2ban-server :: fail2ban-server -x :: fail2ban 서버 데몬. 보통 systemd가 시작한다.
e fail2ban-server --version :: 버전 :: Fail2Ban v1.0.2
e fail2ban-server --help :: 도움말 ::

## SSH·암호화
@ssh-agent :: ssh-agent [-k] :: SSH 개인 키를 메모리에 올려 두고 비밀번호 입력을 줄여 주는 에이전트.
o -k :: 실행 중인 에이전트 종료
o -s :: 셸 변수로 출력
e ssh-agent -s :: 에이전트 시작 :: SSH_AUTH_SOCK=/tmp/ssh-XXXXXXk1m2p3/agent.1700; export SSH_AUTH_SOCK;\nSSH_AGENT_PID=1701; export SSH_AGENT_PID;\necho Agent pid 1701;
e ssh-agent -k :: 에이전트 종료 :: SSH_AGENT_PID not set, cannot kill agent
@ssh-add :: ssh-add [-lD] [키파일] :: 에이전트에 개인 키를 등록하거나 목록을 본다.
o -l :: 등록된 키 목록
o -D :: 모두 삭제
o -L :: 공개 키 형태로 출력
e ssh-add -l :: 키 목록 :: Could not open a connection to your authentication agent.
e ssh-add ~/.ssh/id_ed25519 :: 키 등록 :: Could not open a connection to your authentication agent.
@ssh-copy-id :: ssh-copy-id [-i 키] 사용자@호스트 :: 내 공개 키를 원격 서버의 authorized_keys에 넣는다.
o -i 파일 :: 공개 키 파일
o -p 포트 :: SSH 포트
e ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@192.168.0.60 :: 서버에 키 등록 :: /usr/bin/ssh-copy-id: ERROR: No identities found
e ssh-copy-id --help :: 도움말 ::
@ssh-keyscan :: ssh-keyscan [-t 형식] 호스트 :: 원격 서버의 공개 호스트 키를 가져온다.
o -t ed25519 :: 키 종류
o -p 포트 :: 포트
e ssh-keyscan -t ed25519 localhost :: 로컬 호스트 키 :: # localhost:22 SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.5\nlocalhost ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK7mN2bP5xQ9tR3vW8yZ1cD4eF6gH0jK2lM5nO7pQ9rS
e ssh-keyscan --help :: 도움말 ::
@sftp :: sftp [사용자@]호스트 :: SSH 위에서 대화형으로 파일을 주고받는다.
o -P 포트 :: 포트
o -i 키 :: 키 파일
e sftp ubuntu@localhost :: 로컬 접속 :: ssh: connect to host localhost port 22: Connection refused\nConnection closed.
e sftp -h :: 도움말 ::
@slogin :: slogin [사용자@]호스트 :: ssh의 다른 이름.
e slogin -V :: 버전 :: OpenSSH_9.6p1 Ubuntu-3ubuntu13.5, OpenSSL 3.0.13 30 Jan 2024
e slogin localhost :: 로컬 접속 :: ssh: connect to host localhost port 22: Connection refused
@!sshd :: sshd [-t] [-T] :: SSH 서버 데몬. -t로 설정 문법만 검사한다.
o -t :: 설정 검사
o -T :: 적용된 설정 출력
e sudo sshd -t :: 설정 검사 ::
e sshd -V :: 버전 :: sshd: option requires an argument -- V
@ssh-keysign :: ssh-keysign :: 호스트 기반 인증에서 호스트 키로 서명하는 보조 프로그램. 직접 쓰지 않는다.
e ssh-keysign --help :: 도움말 ::
e ssh-keysign :: 실행 ::
@openssl :: openssl 하위명령 [옵션] :: 인증서, 키, 해시, 암호화를 다루는 도구.
o version :: 버전
o req :: 인증서 요청 만들기
o x509 :: 인증서 보기
o rand -hex N :: 무작위 값
o s_client :: TLS 연결 시험
e openssl version :: 버전 :: OpenSSL 3.0.13 30 Jan 2024 (Library: OpenSSL 3.0.13 30 Jan 2024)
e openssl rand -hex 8 :: 무작위 16진 :: 9f3a1c0e5b7d2468
@gpg :: gpg [옵션] 명령 :: 파일 암호화, 서명, 키 관리를 하는 OpenPGP 도구.
o --list-keys :: 공개 키 목록
o --gen-key :: 키 만들기
o -c 파일 :: 비밀번호로 암호화
o -d 파일 :: 복호화
e gpg --version :: 버전 :: gpg (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpg --list-keys :: 키 목록 :: gpg: directory '/home/ubuntu/.gnupg' created\ngpg: keybox '/home/ubuntu/.gnupg/pubring.kbx' created\ngpg: /home/ubuntu/.gnupg/trustdb.gpg: trustdb created
@gpgv :: gpgv [--keyring 파일] 서명 [파일] :: 서명을 검증만 한다. 키 관리는 하지 않는다.
o --keyring 파일 :: 키링 파일
e gpgv --version :: 버전 :: gpgv (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpgv --help :: 도움말 ::
@gpgconf :: gpgconf --list-dirs :: GnuPG 구성 요소의 경로와 설정을 보여 준다.
o --list-dirs :: 디렉터리 목록
o --kill gpg-agent :: 에이전트 종료
e gpgconf --list-dirs homedir :: 홈 디렉터리 :: /home/ubuntu/.gnupg
e gpgconf --kill gpg-agent :: 에이전트 종료 ::
@gpg-agent :: gpg-agent --daemon :: 개인 키를 대신 관리하는 에이전트.
e gpg-agent --version :: 버전 :: gpg-agent (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpg-agent --help :: 도움말 ::
@gpg-connect-agent :: gpg-connect-agent [명령] :: gpg-agent에 직접 명령을 보낸다.
e gpg-connect-agent --version :: 버전 :: gpg-connect-agent (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpg-connect-agent /bye :: 연결 확인 ::
@gpgsm :: gpgsm [옵션] :: X.509 인증서 기반으로 서명과 암호화를 한다.
e gpgsm --version :: 버전 :: gpgsm (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpgsm --list-keys :: 키 목록 ::
@gpgtar :: gpgtar --encrypt|--decrypt :: 디렉터리를 묶어 GnuPG로 암호화하거나 푼다.
o --encrypt :: 암호화
o --decrypt :: 복호화
e gpgtar --version :: 버전 :: gpgtar (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpgtar --help :: 도움말 ::
@gpg-wks-client :: gpg-wks-client :: 웹 키 서비스(WKS)로 공개 키를 등록한다.
e gpg-wks-client --version :: 버전 :: gpg-wks-client (GnuPG) 2.4.4\nlibgcrypt 1.10.3\nCopyright (C) 2024 g10 Code GmbH
e gpg-wks-client --help :: 도움말 ::
@certtool :: certtool --generate-privkey :: GnuTLS로 키와 인증서를 만들고 확인한다.
e certtool --version :: 버전 :: certtool 3.8.3
e certtool --generate-privkey --outfile key.pem :: 개인 키 만들기 ::
@c_rehash :: c_rehash [디렉터리] :: 인증서 디렉터리에 해시 이름의 링크를 만든다.
e c_rehash --help :: 도움말 ::
e sudo c_rehash /etc/ssl/certs :: 링크 갱신 :: Doing /etc/ssl/certs

## 감사·시간 동기화
@!auditctl :: auditctl -l|-s|-w 경로 -p 권한 :: auditd 규칙을 보거나 추가한다.
o -l :: 규칙 목록
o -s :: 상태
o -w 경로 :: 감시할 파일
o -p rwxa :: 감시할 동작
e sudo auditctl -l :: 규칙 목록 :: No rules
e sudo auditctl -w /etc/passwd -p wa -k passwd_changes :: passwd 변경 감시 ::
@!auditd :: auditd [-f] :: 감사 데몬. 보통 systemd가 시작한다.
e auditd --help :: 도움말 ::
e sudo auditd -s nochange :: 설정 변경 없이 ::
@!augenrules :: augenrules [--load] :: /etc/audit/rules.d의 규칙을 합쳐 적용한다.
o --load :: 합친 뒤 적재
e sudo augenrules --load :: 규칙 적재 :: /usr/sbin/augenrules: No change\nNo rules\nenabled 1\nfailure 1\npid 2210\nrate_limit 0
e augenrules --help :: 도움말 ::
@!aureport :: aureport [--login|--failed|--summary] :: 감사 기록을 보고서로 요약한다.
o --login :: 로그인 보고서
o --failed :: 실패 항목
o --summary :: 요약
e sudo aureport --login --summary :: 로그인 요약 :: Login Summary Report\n===========================\ntotal  auid\n===========================\n1  1000
e sudo aureport --failed :: 실패 항목 :: Failed Summary Report\n======================\nTotal failed: 0
@!aulast :: aulast [-n 개수] :: auditd 기록으로 마지막 로그인 목록을 보여 준다.
e sudo aulast -n 3 :: 최근 로그인 :: ubuntu   pts/0        192.168.0.10     Wed Dec 16 00:12   still logged in
e aulast --help :: 도움말 ::
@!aulastlog :: aulastlog :: auditd 기록으로 사용자별 마지막 로그인을 보여 준다.
e sudo aulastlog :: 마지막 로그인 :: Username         Port     From             Latest\nubuntu           pts/0    192.168.0.10     Wed Dec 16 00:12:41 2026
e aulastlog --help :: 도움말 ::
@!ausyscall :: ausyscall [아키텍처] 이름|번호 :: 시스템 콜 이름과 번호를 서로 바꿔 준다.
o --dump :: 전체 목록
e ausyscall x86_64 open :: open의 번호 :: open 2
e ausyscall 1 :: 1번 이름 :: write
@!autrace :: autrace 명령 :: 명령이 부르는 시스템 콜을 감사 시스템으로 기록한다.
e autrace --help :: 도움말 ::
e sudo autrace /bin/true :: 추적 :: Waiting to execute: /bin/true\nCleaning up...\nTrace complete. You can locate the records with 'ausearch -i -p 2300'
@!auvirt :: auvirt --all-events :: 가상 머신 관련 감사 기록을 요약한다.
e auvirt --help :: 도움말 ::
e sudo auvirt --all-events :: 모든 이벤트 ::
@chronyc :: chronyc tracking|sources|makestep :: chrony 시간 동기화의 상태를 보거나 조정한다.
o tracking :: 동기화 상태
o sources :: 시간 서버 목록
o makestep :: 시각을 즉시 맞춤
e chronyc tracking :: 동기화 상태 :: Reference ID    : A9FEA97B (ntp.ubuntu.com)\nStratum         : 3\nRef time (UTC)  : Wed Dec 16 00:28:14 2026\nSystem time     : 0.000012345 seconds fast of NTP time\nLast offset     : +0.000034567 seconds\nLeap status     : Normal
e chronyc sources :: 서버 목록 :: MS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n^* ntp.ubuntu.com                2   6   377    24   +123us[ +456us] +/-   25ms
@!chronyd :: chronyd [-q|-Q] :: chrony 시간 동기화 데몬. -q는 한 번 맞추고 끝난다.
o -q :: 한 번 맞추고 종료
o -Q :: 출력만 하고 시각은 안 바꿈
e chronyd --version :: 버전 :: chronyd (chrony) version 4.5 (+CMDMON +NTP +REFCLOCK +RTC +PRIVDROP +SCFILTER +SIGND +ASYNCDNS +NTS +SECHASH +IPV6 -DEBUG)
e sudo chronyd -Q :: 출력만 :: 2026-12-16T00:30:00Z chronyd version 4.5 starting\nInitial frequency 1.234 ppm
`;
