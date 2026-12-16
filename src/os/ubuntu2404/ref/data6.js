// 네트워크 도구: iproute2 보조, 방화벽, 진단, 이름 해석, 전송
export default String.raw`
## 네트워크 도구
@bridge :: bridge link|fdb|vlan [show] :: 리눅스 브리지의 포트, 포워딩 테이블, VLAN을 조회하고 설정한다.
o link show :: 브리지 포트 상태
o fdb show :: MAC 주소 테이블
o vlan show :: VLAN 설정
e bridge link show :: 브리지 포트 ::
e bridge fdb show :: MAC 테이블 :: 33:33:00:00:00:01 dev enp0s3 self permanent\n01:00:5e:00:00:01 dev enp0s3 self permanent
@tc :: tc qdisc|class|filter show :: 트래픽 제어(대역폭 제한, 지연 주입)를 설정한다.
o qdisc show :: 큐 규칙 목록
o -s :: 통계 포함
e tc qdisc show :: 큐 규칙 :: qdisc noqueue 0: dev lo root refcnt 2\nqdisc fq_codel 0: dev enp0s3 root refcnt 2 limit 10240p flows 1024 quantum 1514 target 5ms interval 100ms memory_limit 32Mb ecn drop_batch 64
e tc -s qdisc show dev enp0s3 :: 통계 포함 :: qdisc fq_codel 0: root refcnt 2 limit 10240p flows 1024 quantum 1514 target 5ms interval 100ms memory_limit 32Mb ecn drop_batch 64\n Sent 1254893 bytes 9632 pkt (dropped 0, overlimits 0 requeues 0)
@nstat :: nstat [-az] :: 커널 네트워크 통계 카운터의 변화량을 보여 준다.
o -a :: 절대값
o -z :: 0인 항목도
e nstat -a :: 절대값 :: #kernel\nIpInReceives                    9421               0.0\nIpInDelivers                    9421               0.0\nIpOutRequests                   8017               0.0\nTcpActiveOpens                  41                 0.0
e nstat --version :: 버전 :: nstat utility, iproute2-6.1.0
@lnstat :: lnstat [-f 파일] :: 커널 네트워크 통계(conntrack, arp 캐시 등)를 보여 준다.
o -f 파일 :: 특정 통계 파일
e lnstat -f arp_cache :: ARP 캐시 통계 :: arp_cache|\n entries|\n       2|
e lnstat --version :: 버전 :: lnstat utility, iproute2-6.1.0
@ctstat :: ctstat :: conntrack 통계를 보여 준다. lnstat -f nf_conntrack의 다른 이름.
e ctstat --version :: 버전 :: ctstat utility, iproute2-6.1.0
e ctstat -h :: 도움말 ::
@rtstat :: rtstat :: 라우팅 캐시 통계를 보여 준다.
e rtstat --version :: 버전 :: rtstat utility, iproute2-6.1.0
e rtstat -h :: 도움말 ::
@rdma :: rdma link|dev show :: RDMA 장치와 링크를 조회한다.
o link show :: 링크 목록
o dev show :: 장치 목록
e rdma link show :: 링크 목록 ::
e rdma dev show :: 장치 목록 ::
@genl :: genl ctrl list :: generic netlink 패밀리를 조회한다.
e genl ctrl list :: 패밀리 목록 :: 0x0010 genl ctrl\n0x0011 devlink
e genl -h :: 도움말 ::
@routel :: routel :: 라우팅 테이블을 알아보기 쉬운 표로 보여 준다.
e routel :: 라우팅 표 :: ip route 출력을 표로 바꾼다.
e routel --help :: 도움말 ::
@route :: route [-n] [add|del] :: 라우팅 테이블을 보거나 고친다(net-tools). 현재는 ip route를 쓴다.
o -n :: 이름 변환 없이
e route -n :: 라우팅 표 :: Kernel IP routing table\nDestination     Gateway         Genmask         Flags Metric Ref    Use Iface\n0.0.0.0         192.168.0.1     0.0.0.0         UG    100    0        0 enp0s3\n192.168.0.0     0.0.0.0         255.255.255.0   U     100    0        0 enp0s3
e route --version :: 버전 :: net-tools 2.10
@arp :: arp [-n] [-a] :: ARP 캐시를 보거나 고친다(net-tools).
o -n :: 이름 변환 없이
o -a :: BSD 형식
e arp -n :: ARP 캐시 :: Address                  HWtype  HWaddress           Flags Mask            Iface\n192.168.0.1              ether   52:54:00:12:35:02   C                     enp0s3
e arp -a :: BSD 형식 :: _gateway (192.168.0.1) at 52:54:00:12:35:02 [ether] on enp0s3
@arping :: arping [-c 횟수] [-I 인터페이스] IP :: ARP 요청으로 같은 네트워크의 호스트를 확인한다.
o -c 횟수 :: 보낼 횟수
o -I 이름 :: 인터페이스
e sudo arping -c 1 -I enp0s3 192.168.0.1 :: 게이트웨이 확인 :: ARPING 192.168.0.1 from 192.168.0.50 enp0s3\nUnicast reply from 192.168.0.1 [52:54:00:12:35:02]  0.612ms\nSent 1 probes (1 broadcast(s))\nReceived 1 response(s)
e arping --version :: 버전 :: arping from iputils 20240117
@mii-tool :: mii-tool [인터페이스] :: 링크 속도와 연결 상태를 보여 준다. 오래된 도구라 ethtool을 권한다.
o -v :: 자세히
e sudo mii-tool enp0s3 :: 링크 상태 :: SIOCGMIIPHY on 'enp0s3' failed: Operation not supported
e mii-tool --version :: 버전 :: net-tools 2.10
@ethtool :: ethtool [-i|-S|-k] 인터페이스 :: 네트워크 카드의 속도, 드라이버, 통계, 오프로드 설정을 보여 준다.
o -i :: 드라이버 정보
o -S :: 통계
o -k :: 오프로드 설정
o -s :: 속도·듀플렉스 설정
e ethtool enp0s3 :: 링크 정보 :: Settings for enp0s3:\n\tSupported ports: [ TP ]\n\tSpeed: 1000Mb/s\n\tDuplex: Full\n\tPort: Twisted Pair\n\tAuto-negotiation: on\n\tLink detected: yes
e ethtool -i enp0s3 :: 드라이버 :: driver: e1000\nversion: 6.8.0-31-generic\nfirmware-version: \nbus-info: 0000:00:03.0
@iptables :: iptables [-t 테이블] -L|-A|-D ... :: IPv4 패킷 필터(netfilter)의 규칙을 보거나 고친다. Ubuntu 24.04에서는 nft 백엔드를 쓴다.
o -L -n -v :: 규칙을 숫자 주소로 자세히
o -A 체인 :: 규칙 추가
o -D 체인 :: 규칙 삭제
o -F :: 규칙 비우기
o -t nat :: nat 테이블
e sudo iptables -L -n :: 규칙 목록 :: Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain FORWARD (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain OUTPUT (policy ACCEPT)\ntarget     prot opt source               destination
e iptables --version :: 버전 :: iptables v1.8.10 (nf_tables)
@ip6tables :: ip6tables [-t 테이블] -L :: IPv6 패킷 필터 규칙을 다룬다.
o -L -n :: 규칙 목록
e sudo ip6tables -L -n :: 규칙 목록 :: Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain FORWARD (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain OUTPUT (policy ACCEPT)\ntarget     prot opt source               destination
e ip6tables --version :: 버전 :: ip6tables v1.8.10 (nf_tables)
@iptables-save :: iptables-save :: 현재 iptables 규칙을 복원 가능한 텍스트로 내보낸다.
o -t 테이블 :: 한 테이블만
e sudo iptables-save :: 규칙 내보내기 :: # Generated by iptables-save v1.8.10 (nf_tables) on Wed Dec 16 00:30:00 2026\n*filter\n:INPUT ACCEPT [0:0]\n:FORWARD ACCEPT [0:0]\n:OUTPUT ACCEPT [0:0]\nCOMMIT\n# Completed on Wed Dec 16 00:30:00 2026
e iptables-save --version :: 버전 :: iptables-save v1.8.10 (nf_tables)
@iptables-restore :: iptables-restore [-n] 파일 :: iptables-save로 저장한 규칙을 적용한다.
o -n :: 기존 규칙을 비우지 않음
e iptables-restore --version :: 버전 :: iptables-restore v1.8.10 (nf_tables)
e sudo iptables-restore rules.v4 :: 규칙 복원 :: iptables-restore: can't open 'rules.v4': No such file or directory
@ip6tables-save :: ip6tables-save :: IPv6 규칙을 텍스트로 내보낸다.
e sudo ip6tables-save :: 규칙 내보내기 :: # Generated by ip6tables-save v1.8.10 (nf_tables) on Wed Dec 16 00:30:00 2026\n*filter\n:INPUT ACCEPT [0:0]\n:FORWARD ACCEPT [0:0]\n:OUTPUT ACCEPT [0:0]\nCOMMIT\n# Completed on Wed Dec 16 00:30:00 2026
e ip6tables-save --version :: 버전 :: ip6tables-save v1.8.10 (nf_tables)
@ip6tables-restore :: ip6tables-restore 파일 :: ip6tables-save 규칙을 적용한다.
e ip6tables-restore --version :: 버전 :: ip6tables-restore v1.8.10 (nf_tables)
e sudo ip6tables-restore rules.v6 :: 규칙 복원 :: ip6tables-restore: can't open 'rules.v6': No such file or directory
@iptables-legacy :: iptables-legacy -L :: nft 대신 옛 xtables 백엔드를 쓰는 iptables.
e iptables-legacy --version :: 버전 :: iptables v1.8.10 (legacy)
e sudo iptables-legacy -L -n :: 규칙 목록 :: Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination
@nft :: nft list ruleset|add rule ... :: nftables 규칙을 보고 고친다. iptables의 후속이다.
o list ruleset :: 전체 규칙
o list tables :: 테이블 목록
o add table inet 이름 :: 테이블 만들기
o -f 파일 :: 파일의 규칙 적용
e sudo nft list ruleset :: 전체 규칙 ::
e nft --version :: 버전 :: nftables v1.0.9 (Old Doris #2)
@ipset :: ipset create|add|list ... :: 주소 집합을 만들어 방화벽 규칙에서 한꺼번에 쓴다.
o create 이름 hash:ip :: IP 집합 만들기
o add 이름 IP :: 주소 추가
o list :: 목록
e sudo ipset list :: 집합 목록 ::
e ipset --version :: 버전 :: ipset v7.19, protocol version: 7
@conntrack :: conntrack -L|-S|-F :: 커널의 연결 추적 테이블을 보거나 지운다.
o -L :: 연결 목록
o -S :: 통계
o -F :: 비우기
e sudo conntrack -L :: 연결 목록 :: conntrack v1.4.8 (conntrack-tools): 0 flow entries have been shown.
e conntrack --version :: 버전 :: conntrack v1.4.8 (conntrack-tools)
@tracepath :: tracepath [-n] 호스트 :: 경로 MTU를 알아내며 경로를 추적한다. root 권한이 필요 없다.
o -n :: 이름 변환 없이
e tracepath -n 192.168.0.1 :: 게이트웨이 경로 :: 1?: [LOCALHOST]                      pmtu 1500\n1:  192.168.0.1                                           0.612ms reached\n     Resume: pmtu 1500 hops 1 back 1
e tracepath --version :: 버전 :: tracepath from iputils 20240117
@traceroute :: traceroute [-n] 호스트 :: 목적지까지 거치는 라우터를 보여 준다. 설치가 필요하다.
o -n :: 이름 변환 없이
o -m 횟수 :: 최대 홉 수
o -I :: ICMP 사용
e traceroute -n 192.168.0.1 :: 게이트웨이 :: traceroute to 192.168.0.1 (192.168.0.1), 30 hops max, 60 byte packets\n 1  192.168.0.1  0.612 ms  0.580 ms  0.561 ms
e traceroute --version :: 버전 :: Modern traceroute for Linux, version 2.1.5
@mtr :: mtr [-rwn] [-c 횟수] 호스트 :: ping과 traceroute를 합친 경로 추적 도구.
o -r :: 보고서 형식
o -w :: 넓게 출력
o -n :: 이름 변환 없이
o -c 횟수 :: 보낼 횟수
e mtr -rn -c 3 192.168.0.1 :: 보고서 :: Start: 2026-12-16T00:30:00+0000\nHOST: ubuntu       Loss%   Snt   Last   Avg  Best  Wrst StDev\n  1.|-- 192.168.0.1   0.0%     3    0.6   0.6   0.5   0.7   0.1
e mtr --version :: 버전 :: mtr 0.95
@mtr-packet :: mtr-packet :: mtr가 내부에서 쓰는 패킷 송수신 프로그램. 직접 쓰지 않는다.
e mtr-packet --version :: 버전 :: mtr-packet 0.95
e mtr-packet --help :: 도움말 ::
@nc :: nc [-lzv] [호스트] [포트] :: TCP/UDP로 연결하거나 포트를 열어 데이터를 주고받는다(netcat).
o -l :: 연결을 기다림
o -z :: 데이터 없이 포트만 확인
o -v :: 자세히
o -u :: UDP
e nc -zv localhost 22 :: 22번 포트 확인 :: nc: connect to localhost (127.0.0.1) port 22 (tcp) failed: Connection refused
e nc -h :: 도움말 ::
@netcat :: netcat [-lzv] [호스트] [포트] :: nc의 다른 이름.
o -z :: 포트만 확인
e netcat -zv localhost 80 :: 80번 포트 확인 :: nc: connect to localhost (127.0.0.1) port 80 (tcp) failed: Connection refused
e netcat -h :: 도움말 ::
@nc.openbsd :: nc.openbsd [-lzv] [호스트] [포트] :: OpenBSD 판 netcat. nc가 이것을 가리킨다.
e nc.openbsd -zv localhost 443 :: 443번 포트 확인 :: nc: connect to localhost (127.0.0.1) port 443 (tcp) failed: Connection refused
e nc.openbsd -h :: 도움말 ::
@ncat :: ncat [옵션] 호스트 포트 :: nmap에 딸린 netcat. SSL, 접근 제어를 지원한다.
o --ssl :: TLS로 연결
o -l :: 대기
e ncat --version :: 버전 :: Ncat: Version 7.94SVN ( https://nmap.org/ncat )
e ncat -zv localhost 22 :: 포트 확인 :: Ncat: Version 7.94SVN ( https://nmap.org/ncat )\nNcat: Connection refused.
@nmap :: nmap [옵션] 대상 :: 호스트와 포트를 스캔해 열린 서비스를 찾는다. 설치가 필요하다.
o -sV :: 서비스 버전 탐지
o -p 포트 :: 포트 지정
o -sn :: 핑 스캔만(호스트 발견)
o -A :: 종합 탐지
e nmap -p 22,80 localhost :: 두 포트 확인 :: Starting Nmap 7.94SVN ( https://nmap.org ) at 2026-12-16 00:30 UTC\nNmap scan report for localhost (127.0.0.1)\nHost is up (0.00010s latency).\n\nPORT   STATE  SERVICE\n22/tcp open   ssh\n80/tcp closed http\n\nNmap done: 1 IP address (1 host up) scanned in 0.05 seconds
e nmap --version :: 버전 :: Nmap version 7.94SVN ( https://nmap.org )\nPlatform: x86_64-pc-linux-gnu\nCompiled with: liblua-5.4.6 openssl-3.0.13 libssh2-1.11.0 libz-1.3 libpcre2-10.42 libpcap-1.10.4 nmap-libdnet-1.12 ipv6\nCompiled without:\nAvailable nsock engines: epoll poll select
@nping :: nping [--tcp|--udp|--icmp] 대상 :: 사용자가 만든 패킷을 보내 네트워크 응답을 시험한다.
o --tcp -p 포트 :: TCP 패킷
o -c 횟수 :: 보낼 횟수
e nping --version :: 버전 :: Nping version 0.7.94SVN ( https://nmap.org/nping )
e sudo nping --tcp -p 22 -c 1 localhost :: TCP 패킷 한 번 :: Starting Nping 0.7.94SVN ( https://nmap.org/nping ) at 2026-12-16 00:30 UTC\nRCVD (0.0010s) TCP 127.0.0.1:22 > 127.0.0.1:12345 SA ttl=64
@socat :: socat 주소1 주소2 :: 두 데이터 통로(소켓, 파일, 프로세스 등)를 이어 주는 범용 중계 도구.
o TCP-LISTEN:포트,fork :: TCP 대기
o TCP:호스트:포트 :: TCP 연결
e socat -V :: 버전 :: socat by Gerhard Rieger and contributors - see www.dest-unreach.org\nsocat version 1.8.0.0 on Mar 14 2024 12:00:00
e socat - TCP:localhost:22 :: 22번 포트에 연결 :: 2026/12/16 00:30:00 socat[2400] E connect(5, AF=2 127.0.0.1:22, 16): Connection refused
@telnet :: telnet 호스트 [포트] :: 텔넷 프로토콜로 연결한다. 포트 연결 시험에도 쓴다.
e telnet localhost 22 :: 22번 포트 연결 :: Trying 127.0.0.1...\ntelnet: Unable to connect to remote host: Connection refused
e telnet --help :: 도움말 ::
@ftp :: ftp [호스트] :: FTP 서버에 접속해 파일을 주고받는다.
e ftp localhost :: 로컬 접속 :: ftp: Can't connect to 'localhost:ftp': Connection refused\nftp: Can't connect to 'localhost:21'
e ftp --help :: 도움말 ::
@tcpdump :: tcpdump [-i 인터페이스] [-nn] [필터] :: 인터페이스를 지나는 패킷을 캡처해 보여 준다.
o -i 이름 :: 인터페이스
o -nn :: 이름 변환 없이
o -c 개수 :: 개수만큼만
o -w 파일 :: 파일로 저장
e sudo tcpdump -i enp0s3 -nn -c 1 :: 패킷 하나 :: tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\nlistening on enp0s3, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n00:30:00.123456 IP 192.168.0.10.51234 > 192.168.0.50.22: Flags [P.], seq 1:53, ack 1, win 501, length 52\n1 packet captured
e tcpdump --version :: 버전 :: tcpdump version 4.99.4\nlibpcap version 1.10.4 (with TPACKET_V3)\nOpenSSL 3.0.13 30 Jan 2024
@dig :: dig [@서버] 이름 [종류] :: DNS 서버에 직접 질의해 레코드를 자세히 보여 준다. 설치가 필요하다.
o +short :: 값만
o +trace :: 루트부터 추적
o -x IP :: 역방향 조회
e dig +short localhost :: 값만 :: 127.0.0.1
e dig -v :: 버전 :: DiG 9.18.28-0ubuntu0.24.04.1-Ubuntu
@nslookup :: nslookup 이름 [서버] :: DNS 이름을 조회한다. 설치가 필요하다.
o -type=MX :: 레코드 종류
e nslookup localhost :: 로컬 이름 조회 :: Server:\t\t127.0.0.53\nAddress:\t127.0.0.53#53\n\nName:\tlocalhost\nAddress: 127.0.0.1\nName:\tlocalhost\nAddress: ::1
e nslookup -version :: 버전 :: nslookup 9.18.28-0ubuntu0.24.04.1-Ubuntu
@host :: host [-t 종류] 이름 :: DNS 이름을 간단히 조회한다.
o -t MX :: 레코드 종류
o -a :: 모든 레코드
e host localhost :: 로컬 이름 :: localhost has address 127.0.0.1\nlocalhost has IPv6 address ::1
e host -V :: 버전 :: host 9.18.28-0ubuntu0.24.04.1-Ubuntu
@rsync :: rsync [-avz] 원본 대상 :: 변경된 부분만 전송하는 파일 동기화 도구. 로컬과 SSH 사이 모두 쓴다. 설치가 필요하다.
o -a :: 권한, 시간 등 그대로(아카이브)
o -v :: 자세히
o -z :: 전송 압축
o --delete :: 원본에 없는 파일 삭제
o -n :: 시험
e rsync -avn /etc/ssh/ /tmp/ssh_copy/ :: 시험 실행 :: sending incremental file list\n./\nssh_config\nsshd_config\n\nsent 213 bytes  received 28 bytes  482.00 bytes/sec\ntotal size is 3,264  speedup is 13.54 (DRY RUN)
e rsync --version :: 버전 :: rsync  version 3.2.7  protocol version 31
@rrsync :: rrsync 디렉터리 :: SSH 키로 들어온 rsync가 지정한 디렉터리만 쓰도록 제한한다.
e rrsync --help :: 도움말 ::
e rrsync -ro /srv :: 읽기 전용 제한 ::
@rsync-ssl :: rsync-ssl 원본 대상 :: TLS로 감싼 rsync 데몬 접속을 한다.
e rsync-ssl --help :: 도움말 ::
e rsync-ssl rsync://localhost/mod/ :: 모듈 목록 ::
@brctl :: brctl show|addbr|addif :: 이더넷 브리지를 만들고 관리한다. 요즘은 ip link와 bridge를 쓴다.
o show :: 브리지 목록
o addbr 이름 :: 브리지 만들기
e brctl show :: 브리지 목록 :: bridge name\tbridge id\t\tSTP enabled\tinterfaces
e brctl --version :: 버전 :: bridge-utils, 1.7.1
@wg :: wg show|genkey|pubkey :: WireGuard VPN 인터페이스의 상태를 보고 키를 만든다.
o show :: 상태
o genkey :: 개인 키 만들기
o pubkey :: 공개 키 계산
e wg genkey :: 개인 키 :: yAnz5TF+lXXJte14tji3zlMNq+hd2rYUIgJBgB3fBmk=
e wg show :: 상태 ::
@wg-quick :: wg-quick up|down 설정이름 :: WireGuard 설정 파일로 인터페이스를 켜고 끈다.
o up :: 켜기
o down :: 끄기
e sudo wg-quick up wg0 :: wg0 켜기 :: wg-quick: 'wg0' does not exist
e wg-quick --help :: 도움말 ::
@openvpn :: openvpn --config 파일 :: OpenVPN 클라이언트와 서버.
o --config 파일 :: 설정 파일
e openvpn --version :: 버전 :: OpenVPN 2.6.9 x86_64-pc-linux-gnu [SSL (OpenSSL)] [LZO] [LZ4] [EPOLL] [PKCS11] [MH/PKTINFO] [AEAD] [DCO]
e openvpn --config client.ovpn :: 설정으로 접속 :: Options error: In [CMD-LINE]:1: Error opening configuration file: client.ovpn
@systemd-resolve :: systemd-resolve 이름 :: resolvectl의 옛 이름.
e systemd-resolve --status :: 상태 :: Global\n       Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\n resolv.conf mode: stub
e systemd-resolve localhost :: 이름 조회 :: localhost: 127.0.0.1\n                ::1\n\n-- Information acquired via synthetic record
@dhclient :: dhclient [-r] [인터페이스] :: DHCP로 IP 주소를 받는다. Ubuntu 24.04는 systemd-networkd가 기본이다.
o -r :: 주소 반환
o -v :: 자세히
e sudo dhclient -v enp0s3 :: 주소 요청 :: Internet Systems Consortium DHCP Client 4.4.3-P1\nCopyright 2004-2022 Internet Systems Consortium.\nListening on LPF/enp0s3/08:00:27:ab:cd:ef
e dhclient --version :: 버전 :: isc-dhclient-4.4.3-P1
@domainname :: domainname [이름] :: NIS 도메인 이름을 보거나 정한다.
e domainname :: 도메인 이름 :: (none)
e domainname --help :: 도움말 ::
@dnsdomainname :: dnsdomainname :: 호스트의 DNS 도메인 이름을 보여 준다.
e dnsdomainname :: DNS 도메인 ::
e dnsdomainname --help :: 도움말 ::
@nisdomainname :: nisdomainname :: NIS 도메인 이름을 보여 준다.
e nisdomainname :: 도메인 이름 :: (none)
e nisdomainname --help :: 도움말 ::
@ypdomainname :: ypdomainname :: NIS(YP) 도메인 이름을 보여 준다.
e ypdomainname :: 도메인 이름 :: (none)
e ypdomainname --help :: 도움말 ::
@ping6 :: ping6 [-c 횟수] 주소 :: IPv6 ping. ping -6과 같다.
o -c 횟수 :: 보낼 횟수
e ping6 -c 1 ::1 :: 로컬 IPv6 :: PING ::1(::1) 56 data bytes\n64 bytes from ::1: icmp_seq=1 ttl=64 time=0.040 ms\n\n--- ::1 ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss, time 0ms\nrtt min/avg/max/mdev = 0.040/0.040/0.040/0.000 ms
e ping6 --version :: 버전 :: ping from iputils 20240117
@showmount :: showmount -e 서버 :: NFS 서버가 내보낸 디렉터리 목록을 보여 준다.
o -e :: 내보내기 목록
e showmount -e localhost :: 로컬 NFS :: clnt_create: RPC: Program not registered
e showmount --version :: 버전 :: showmount for 2.6.4
@!exportfs :: exportfs [-arv] :: NFS 서버가 내보내는 디렉터리를 관리한다.
o -a :: 모두
o -r :: 다시 내보내기
o -v :: 자세히
e sudo exportfs -v :: 현재 내보내기 ::
e exportfs --help :: 도움말 ::
@nfsstat :: nfsstat [-cs] :: NFS 통계를 보여 준다.
o -c :: 클라이언트
o -s :: 서버
e nfsstat -c :: 클라이언트 통계 :: Client rpc stats:\ncalls      retrans    authrefrsh\n0          0          0
e nfsstat --version :: 버전 :: nfsstat 2.6.4
@rpcinfo :: rpcinfo -p [호스트] :: RPC 서비스 등록 상태를 보여 준다.
o -p :: 포트매퍼 목록
e rpcinfo -p :: 포트매퍼 목록 :: rpcinfo: can't contact portmapper: RPC: Remote system error - No such file or directory
e rpcinfo --help :: 도움말 ::
@smbclient :: smbclient -L 서버 :: SMB/CIFS 서버에 접속하는 클라이언트.
o -L 서버 :: 공유 목록
o -U 사용자 :: 사용자
e smbclient --version :: 버전 :: Version 4.19.5-Ubuntu
e smbclient -L localhost -N :: 공유 목록 :: do_connect: Connection to localhost failed (Error NT_STATUS_CONNECTION_REFUSED)
@!iscsiadm :: iscsiadm -m session|discovery :: iSCSI 이니시에이터를 관리한다.
o -m session :: 세션 목록
o -m discovery :: 타깃 탐색
e sudo iscsiadm -m session :: 세션 목록 :: iscsiadm: No active sessions.
e iscsiadm --version :: 버전 :: iscsiadm version 2.1.9
@!multipath :: multipath -ll :: 다중 경로 장치 맵을 보여 준다.
o -ll :: 자세한 토폴로지
o -v2 :: 자세히
e sudo multipath -ll :: 토폴로지 ::
e multipath -h :: 도움말 ::
@!multipathd :: multipathd show paths :: 다중 경로 데몬을 제어한다.
e sudo multipathd show paths :: 경로 목록 :: hcil    dev dev_t pri dm_st chk_st dev_st next_check
e multipathd --version :: 버전 :: multipath-tools v0.9.4
@lftp :: lftp [호스트] :: FTP, SFTP, HTTP를 지원하는 고급 파일 전송 클라이언트.
e lftp --version :: 버전 :: LFTP | Version 4.9.2 | Copyright (c) 1996-2020 Alexander V. Lukyanov
e lftp -c "ls" localhost :: 목록 :: ls: Fatal error: Connection refused
@sshfs :: sshfs 사용자@호스트:경로 마운트지점 :: SSH로 원격 디렉터리를 마운트한다.
e sshfs --version :: 버전 :: SSHFS version 3.7.3\nFUSE library version 3.14.0
e sshfs ubuntu@localhost:/ /mnt :: 마운트 시도 :: read: Connection reset by peer
`;
