// 네트워크 관리·진단·원격 접속 명령
export const netw = String.raw`
## 네트워크
snoop § snoop [-d 링크] [-c 개수] [-o 파일] [-i 파일] [-V|-v] [호스트|조건] § 패킷을 캡처하고 해석한다. § -d=>링크 이름(net0) ;; -c=>패킷 수 ;; -o=>파일로 저장 ;; -i=>저장한 파일 읽기 ;; -v=>자세히 § snoop -d net0 -c 5=>5개 캡처 ;; snoop -o /tmp/cap.snoop host 192.168.10.1=>파일로 저장
ssh § ssh [-p 포트] [-i 키파일] [-l 사용자] [사용자@]호스트 [명령] § 보안 셸로 원격 접속한다. § -p=>포트 ;; -i=>키 파일 ;; -l=>로그인 이름 ;; -v=>디버그 § ssh kim@192.168.10.20=>접속 ;; ssh -p 2222 kim@host uptime=>포트 지정 후 명령
scp § scp [-pr] [-P 포트] 원본 대상 § ssh 로 파일을 복사한다. § -r=>디렉터리째 ;; -P=>포트 ;; -p=>시각 보존 § scp /tmp/a.txt kim@host:/tmp/=>보내기 ;; scp kim@host:/etc/hosts /tmp/=>받기
sftp § sftp [-P 포트] [사용자@]호스트 § ssh 기반 대화형 파일 전송. § -P=>포트 ;; -b=>배치 파일 § sftp kim@host=>접속 ;; sftp -b /tmp/cmds kim@host=>배치
ssh-keygen § ssh-keygen [-t 종류] [-b 비트] [-f 파일] [-N 암호] [-l] § ssh 키 쌍을 만들고 관리한다. § -t=>종류(rsa, ecdsa, ed25519) ;; -b=>비트 수 ;; -f=>파일 ;; -l=>지문 보기 § ssh-keygen -t ed25519=>키 만들기 ;; ssh-keygen -l -f ~/.ssh/id_ed25519.pub=>지문
ssh-agent § ssh-agent [명령] § 개인 키를 메모리에 두는 에이전트. § -k=>에이전트 종료 ;; -s=>sh 문법 출력 § eval $(ssh-agent -s)=>시작 ;; ssh-agent -k=>종료
ssh-add § ssh-add [-lLdD] [키파일] § ssh-agent 에 키를 넣고 뺀다. § -l=>목록 ;; -d=>삭제 ;; -D=>모두 삭제 § ssh-add ~/.ssh/id_rsa=>키 추가 ;; ssh-add -l=>목록
ssh-keyscan § ssh-keyscan [-t 종류] [-p 포트] 호스트... § 호스트의 공개 키를 가져온다. § -t=>종류 ;; -p=>포트 § ssh-keyscan host1=>키 가져오기 ;; ssh-keyscan -t ed25519 host1=>종류 지정
ftp § ftp [-inv] [호스트] § 파일 전송 프로토콜 클라이언트. § -i=>대화 끄기 ;; -n=>자동 로그인 안 함 ;; -v=>응답 표시 § ftp filer=>접속 ;; ftp -n filer=>자동 로그인 없이
telnet § telnet [호스트 [포트]] § telnet 클라이언트. 암호화되지 않으므로 ssh 를 권한다. § -l=>사용자 § telnet filer 25=>포트 접속 ;; telnet filer=>접속
rlogin § rlogin [-l 사용자] 호스트 § 원격 로그인(r 계열, 보안상 비권장). § -l=>사용자 § rlogin host=>접속 ;; rlogin -l kim host=>사용자 지정
rsh § rsh [-l 사용자] 호스트 [명령] § 원격 셸(r 계열, 보안상 비권장). § -l=>사용자 § rsh host uptime=>명령 실행 ;; rsh -l kim host ls=>사용자 지정
rcp § rcp [-pr] 원본 대상 § 원격 복사(r 계열, 보안상 비권장). § -r=>디렉터리째 ;; -p=>시각 보존 § rcp /tmp/a host:/tmp/a=>복사 ;; rcp -r /tmp/d host:/tmp/=>디렉터리
tftp § tftp [호스트] § 단순 파일 전송 클라이언트. § =>옵션 없음 § tftp filer=>접속 ;; tftp=>대화형
lftp § lftp [-u 사용자] [호스트] § 고급 FTP/SFTP 클라이언트. § -u=>사용자[,암호] § lftp -u kim sftp://host=>SFTP 접속 ;; lftp ftp://host=>FTP 접속
curl § curl [-ILOosSv] [-X 메서드] [-o 파일] URL § URL 로 전송하는 도구(web/curl). § -I=>헤더만 ;; -o=>파일로 저장 ;; -L=>리다이렉트 따라감 ;; -s=>조용히 § curl -I http://localhost/=>헤더 ;; curl -o /tmp/p.html http://localhost/=>파일로
wget § wget [-q] [-O 파일] URL § URL 에서 파일을 받는다(web/wget). § -O=>저장 파일 ;; -q=>조용히 ;; -c=>이어받기 § wget -O /tmp/p.html http://localhost/=>받기 ;; wget -q http://localhost/=>조용히
nc § nc [-lkuvz] [-w 초] [호스트] 포트 § TCP/UDP 연결을 열거나 듣는다. § -l=>수신 ;; -z=>포트 검사 ;; -u=>UDP ;; -v=>자세히 § nc -zv localhost 22=>포트 열림 확인 ;; nc -l 9000=>9000 포트 수신
ncat § ncat [옵션] [호스트 [포트]] § nmap 프로젝트의 netcat 대체 도구. § -l=>수신 ;; -k=>연결 유지 ;; --ssl=>TLS § ncat -l 9000=>수신 ;; ncat localhost 22=>접속
nmap § nmap [-sT|-sU|-sS] [-p 포트] 대상 § 포트와 호스트를 탐색한다. § -p=>포트 지정 ;; -sT=>TCP 연결 ;; -sU=>UDP ;; -O=>OS 탐지 § nmap -p 22,80 localhost=>포트 검사 ;; nmap -sT 192.168.10.0/24=>대역 탐색
nslookup § nslookup [-옵션] [이름 [서버]] § DNS 에 질의한다. § -type=>레코드 종류 § nslookup www.example.com=>조회 ;; nslookup -type=mx example.com=>MX 레코드
dig § dig [@서버] 이름 [종류] [+short] § DNS 질의 도구. § +short=>답만 ;; +trace=>위임 추적 ;; -x=>역조회 § dig www.example.com=>조회 ;; dig +short example.com MX=>MX 요약
host § host [-t 종류] 이름 [서버] § 간단한 DNS 조회. § -t=>레코드 종류 ;; -a=>전체 § host www.example.com=>조회 ;; host -t mx example.com=>MX
getent § getent hosts|services|protocols|networks [키] § 이름 서비스 설정에 따라 항목을 조회한다. § =>옵션 없음 § getent hosts localhost=>호스트 ;; getent services ssh=>서비스
mtr § mtr [-nr] [-c 횟수] 호스트 § 경로 추적과 ping 을 합친 도구. § -n=>숫자 주소 ;; -r=>보고서 ;; -c=>횟수 § mtr -nr -c 3 192.168.10.1=>보고서 ;; mtr localhost=>대화형
fping § fping [-aAgqu] [-c 횟수] [호스트...] § 여러 호스트에 ICMP 를 보낸다. § -a=>응답한 호스트만 ;; -u=>응답 없는 호스트만 ;; -c=>횟수 § fping -a 192.168.10.1 192.168.10.2=>응답 호스트 ;; fping -g 192.168.10.0/28=>대역
arping § arping [-I 링크] 주소 § ARP 요청을 보내 주소 응답을 확인한다. § -I=>링크 § arping 192.168.10.1=>응답 확인 ;; arping -I net0 192.168.10.1=>링크 지정
iperf3 § iperf3 [-s|-c 서버] [-t 초] [-P 수] § 네트워크 처리량을 잰다. § -s=>서버 ;; -c=>클라이언트 ;; -t=>시간 ;; -P=>병렬 스트림 § iperf3 -s=>서버 실행 ;; iperf3 -c 192.168.10.20 -t 5=>5초 측정
tcpdump § tcpdump [-ilnqvw] [-i 인터페이스] [-c 수] [식] § 패킷을 캡처한다(snoop 대안). § -i=>인터페이스 ;; -c=>패킷 수 ;; -n=>이름 해석 안 함 ;; -w=>파일 저장 § tcpdump -i net0 -c 5=>5개 캡처 ;; tcpdump -n port 22=>ssh 만
nicstat § nicstat [-hnsxz] [간격 [횟수]] § 인터페이스별 처리량과 사용률. § -x=>확장 ;; -z=>0 항목 생략 ;; -s=>요약 § nicstat 1 3=>3회 ;; nicstat -x=>확장
netstat § netstat [-aAnrisvmP] [-f 주소족] [-p 프로토콜] § 네트워크 상태와 라우팅 표. § -r=>라우팅 ;; -i=>인터페이스 ;; -a=>모든 소켓 ;; -P=>프로토콜 § netstat -rn=>라우팅 표 ;; netstat -an -f inet=>IPv4 소켓
ipstat § ipstat [-nrv] [-i 간격] § IP 레벨 통계를 보인다. § -n=>숫자 ;; -r=>라우팅 ;; -v=>자세히 § ipstat=>통계 ;; ipstat -n=>숫자로
tcpstat § tcpstat [-nv] [-i 간격] § TCP 연결 통계를 보인다. § -n=>숫자 ;; -v=>자세히 § tcpstat=>통계 ;; tcpstat -n=>숫자로
ifparse § ifparse [-af|-ai|-s] ifconfig 인자... § ifconfig 인자를 분석해 나눠 출력한다. § -s=>쉘 문법 § ifparse inet 10.0.0.5 up=>분석 ;; ifparse -ai 10.0.0.5=>주소
rwho § rwho [-a] § rwhod 가 모은 네트워크 사용자 목록. § -a=>유휴 포함 § rwho=>목록 ;; rwho -a=>유휴 포함
ruptime § ruptime [-alrtu] § 네트워크 호스트 상태 목록. § -a=>모두 ;; -l=>부하순 ;; -u=>사용자 수순 § ruptime=>상태 ;; ruptime -l=>부하순
rusers § rusers [-ahl] [호스트...] § 원격 호스트의 로그인 사용자를 본다. § -l=>길게 ;; -a=>모두 § rusers host1=>사용자 ;; rusers -l host1=>길게
spray § spray [-c 수] [-d 지연] 호스트 § 호스트로 패킷을 연속 전송해 손실률을 잰다. § -c=>패킷 수 ;; -d=>지연 § spray -c 100 host1=>100개 ;; spray -d 20 host1=>지연 지정
## 네트워크 | 8
ipmpstat § ipmpstat [-n] [-o 필드] [-g|-a|-i|-p|-t] § IPMP 그룹 상태를 본다. § -g=>그룹 ;; -a=>주소 ;; -i=>인터페이스 ;; -p=>프로브 ;; -t=>대상 § ipmpstat -g=>그룹 ;; ipmpstat -i=>인터페이스
if_mpadm § if_mpadm -d|-r 인터페이스 § IPMP 그룹의 인터페이스를 오프라인·온라인으로 돌린다. § -d=>오프라인 ;; -r=>복귀 § if_mpadm -d net0=>오프라인 ;; if_mpadm -r net0=>복귀
in.mpathd § in.mpathd § IPMP 오류 탐지 데몬. § =>옵션 없음 § svcs network/ipmp=>서비스 상태 ;; ipmpstat -g=>그룹 상태
netcfg § netcfg [-c] [명령] § NCP, NCU, 위치 등 네트워크 프로파일을 설정한다(대화형 또는 명령). § -c=>명령 지정 ;; -f=>파일 § netcfg list=>프로파일 목록 ;; netcfg "select ncp DefaultFixed; list"=>NCP 보기
netadm § netadm list|enable|disable [-p 종류] [-c 클래스] [이름] § 네트워크 프로파일을 켜고 끈다. § list=>목록 ;; enable=>활성화 ;; disable=>비활성화 ;; -p=>종류 § netadm list=>프로파일 ;; netadm enable -p ncp DefaultFixed=>활성화
nwamcfg § nwamcfg [-f 파일] [명령] § 네트워크 자동 구성(NWAM) 프로파일 설정. 11.4 에서 netcfg 로 대체된다. § -f=>명령 파일 § nwamcfg list=>목록 ;; nwamcfg -?=>사용법
nwamd § nwamd § NWAM 데몬. § =>옵션 없음 § svcs network/physical=>서비스 상태 ;; ps -ef | grep nwamd=>프로세스
dlstat § dlstat [-ainrt] [-i 간격] [-l 링크] [show-link|show-phys|show-aggr] § 데이터 링크 통계. § -i=>간격 ;; -r=>수신 ;; -t=>송신 ;; -a=>집합체 § dlstat=>링크별 통계 ;; dlstat -i 1=>1초 간격
flowadm § flowadm add-flow|remove-flow|show-flow|set-flowprop|show-flowprop [옵션] § 네트워크 흐름(QoS 단위)을 관리한다. § add-flow=>흐름 추가 ;; show-flow=>목록 ;; set-flowprop=>속성 ;; remove-flow=>삭제 § flowadm show-flow=>흐름 목록 ;; flowadm add-flow -l net0 -a transport=tcp,local_port=80 webflow=>흐름 추가
flowstat § flowstat [-ar] [-i 간격] [-l 링크] [흐름] § 흐름 통계. § -r=>수신 ;; -t=>송신 ;; -i=>간격 § flowstat=>통계 ;; flowstat -i 1=>1초 간격
lldpadm § lldpadm show-agent|set-agentprop|show-agentprop|show-nbr [옵션] § LLDP 에이전트와 이웃 정보를 다룬다. § show-agent=>에이전트 ;; show-nbr=>이웃 ;; set-agentprop=>속성 § lldpadm show-agent=>에이전트 ;; lldpadm show-nbr=>이웃 목록
lldpd § lldpd § LLDP 데몬. § =>옵션 없음 § svcs network/lldp=>서비스 상태 ;; lldpadm show-agent=>에이전트
vrrpadm § vrrpadm create-router|delete-router|show-router|enable-router|disable-router [옵션] § VRRP 라우터를 관리한다. § create-router=>생성 ;; show-router=>목록 ;; enable-router=>켜기 § vrrpadm show-router=>목록 ;; vrrpadm create-router -V 1 -A inet -l net0 vrrp1=>생성
vrrpd § vrrpd § VRRP 데몬. § =>옵션 없음 § svcs network/vrrp=>서비스 상태 ;; ps -ef | grep vrrpd=>프로세스
ilbadm § ilbadm create-servergroup|create-rule|show-rule|show-server|... [옵션] § 통합 부하 분산기(ILB)를 관리한다. § create-servergroup=>서버 그룹 ;; create-rule=>규칙 ;; show-rule=>규칙 목록 ;; show-server=>서버 상태 § ilbadm show-rule=>규칙 ;; ilbadm create-servergroup -s server=10.0.0.1,10.0.0.2 sg1=>서버 그룹
ilbd § ilbd § ILB 데몬. § =>옵션 없음 § svcs network/loadbalancer/ilb=>서비스 상태 ;; ilbadm show-rule=>규칙
evsadm § evsadm create-evs|show-evs|add-vport|show-vport|... § 탄력적 가상 스위치(EVS)를 관리한다. § create-evs=>스위치 ;; show-evs=>목록 ;; add-vport=>포트 추가 § evsadm show-evs=>스위치 목록 ;; evsadm create-evs tenant1=>스위치 만들기
evsstat § evsstat [-i 간격] § EVS 통계. § -i=>간격 § evsstat=>통계 ;; evsstat -i 1=>1초 간격
ikeadm § ikeadm [-n] get|set|dump|read|write|add|del [대상] § IKE(IPsec 키 교환) 데몬을 관리한다. § dump=>상태 덤프 ;; get=>속성 ;; read=>설정 읽기 ;; -n=>숫자 § ikeadm dump p1=>1단계 SA ;; ikeadm get debug=>디버그 수준
ikecert § ikecert certlocal|certdb|certrldb [옵션] § IKE 인증서와 키 DB 를 관리한다. § certlocal=>로컬 키·인증서 ;; certdb=>공개 인증서 DB ;; -l=>목록 § ikecert certlocal -l=>로컬 목록 ;; ikecert certdb -l=>공개 DB
ikev2cert § ikev2cert certlocal|certdb [옵션] § IKEv2 인증서와 키 DB 를 관리한다. § certlocal=>로컬 ;; certdb=>공개 DB ;; -l=>목록 § ikev2cert certlocal -l=>로컬 목록 ;; ikev2cert certdb -l=>공개 DB
in.iked § in.iked [-d] § IKE 데몬(svc:/network/ipsec/ike). § -d=>디버그 § svcs ike=>서비스 상태 ;; ikeadm dump p1=>SA
in.ikev2d § in.ikev2d [-d] § IKEv2 데몬. § -d=>디버그 § svcs ike:ikev2=>서비스 상태 ;; ikeadm dump p1=>SA
ipsecconf § ipsecconf [-lan] [-f 파일] § IPsec 정책을 보고 설정한다. § -l=>정책 목록 ;; -a=>파일에서 추가 ;; -d=>삭제 ;; -n=>구문 확인 § ipsecconf -l=>정책 ;; ipsecconf -n -a /etc/inet/ipsecinit.conf=>구문 확인
ipseckey § ipseckey [-nvp] [명령] § IPsec SA 키를 수동으로 관리한다. § dump=>SA 덤프 ;; flush=>SA 삭제 ;; add=>SA 추가 § ipseckey dump=>SA 목록 ;; ipseckey flush=>모두 삭제
ipsecalgs § ipsecalgs [-l|-s] § IPsec 알고리즘 목록을 다룬다. § -l=>목록 ;; -s=>커널에 동기화 § ipsecalgs -l=>알고리즘 목록 ;; ipsecalgs -s=>동기화
ipqosconf § ipqosconf -a|-c|-l|-L|-s 파일 § IPQoS 정책을 설정한다. § -l=>현재 설정 ;; -a=>파일 적용 ;; -c=>구문 검사 § ipqosconf -l=>설정 보기 ;; ipqosconf -c /etc/inet/ipqosinit.conf=>구문 검사
ipaddrsel § ipaddrsel [-d|-f 파일] § IPv6 기본 주소 선택 정책을 본다·바꾼다. § -d=>기본값으로 ;; -f=>파일 적용 § ipaddrsel=>정책 ;; ipaddrsel -d=>기본값
ipmgmtd § ipmgmtd § IP 관리 데몬. 영구 주소 설정을 저장한다. § =>옵션 없음 § svcs network/ip-interface-management=>서비스 상태 ;; ps -ef | grep ipmgmtd=>프로세스
dlmgmtd § dlmgmtd § 데이터 링크 관리 데몬. § =>옵션 없음 § svcs network/datalink-management=>서비스 상태 ;; ps -ef | grep dlmgmtd=>프로세스
dhcpagent § dhcpagent § DHCP 클라이언트 데몬. § =>옵션 없음 § svcs network/physical=>서비스 상태 ;; ipadm show-addr -o addrobj,type=>DHCP 주소
dhcpd § dhcpd [-f] [-t] [-c 설정] § ISC DHCP 서버. § -t=>설정 시험 ;; -c=>설정 파일 § dhcpd -t=>설정 시험 ;; svcs dhcp/server=>서비스 상태
dhcrelay § dhcrelay [-d] [-i 인터페이스] 서버... § DHCP 릴레이 에이전트. § -i=>인터페이스 ;; -d=>전면 실행 § dhcrelay -i net0 192.168.10.5=>릴레이 ;; svcs dhcp/relay=>서비스 상태
dhcpinfo § dhcpinfo [-i 인터페이스] [-n 횟수] 코드|이름 § DHCP 로 받은 옵션 값을 본다. § -i=>인터페이스 ;; -c=>코드 ;; -n=>횟수 § dhcpinfo -i net0 Router=>라우터 ;; dhcpinfo DNSserv=>DNS 서버
route § route [-fn] add|delete|get|change|flush|monitor [-net|-host|-inet6] 대상 게이트웨이 § 라우팅 표를 다룬다. § -n=>숫자 ;; -f=>표 지우기 ;; -p=>영구 설정 § route -n get default=>기본 경로 ;; route add -net 10.1.0.0/16 192.168.10.254=>경로 추가
routeadm § routeadm [-e|-d 옵션] [-u] [-l 서비스] § 라우팅·포워딩 설정. § -e=>켜기 ;; -d=>끄기 ;; -u=>즉시 적용 ;; -p=>영구 설정 § routeadm=>설정 보기 ;; routeadm -e ipv4-forwarding -u=>포워딩 켜기
in.routed § in.routed [-s|-q] [-t] § RIP 라우팅 데몬(svc:/network/routing/route). § -s=>라우터로 동작 ;; -q=>정보 안 보냄 § svcs route=>서비스 상태 ;; routeadm=>라우팅 설정
in.ndpd § in.ndpd § IPv6 이웃 탐지·자동 구성 데몬. § =>옵션 없음 § svcs ndp=>서비스 상태 ;; netstat -p -f inet6=>이웃 캐시
in.ripngd § in.ripngd § IPv6 RIPng 라우팅 데몬. § =>옵션 없음 § svcs ripng=>서비스 상태 ;; routeadm=>설정
routed § routed § RIP 라우팅 데몬의 별칭(in.routed). § =>옵션 없음 § svcs route=>서비스 상태 ;; man in.routed=>문서
rtquery § rtquery [-n] [-p|-1] 호스트 § RIP 라우팅 표를 질의한다. § -n=>숫자 ;; -1=>RIPv1 ;; -p=>RIPv2 § rtquery -n 192.168.10.254=>표 조회 ;; rtquery -1 192.168.10.254=>RIPv1
zebra § zebra [-d] [-f 설정] § Quagga 라우팅 데몬(quagga). § -d=>데몬 ;; -f=>설정 § svcs quagga:zebra=>서비스 상태 ;; zebra -?=>사용법
ripd § ripd [-d] [-f 설정] § Quagga RIP 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:ripd=>서비스 상태 ;; ripd -?=>사용법
ripngd § ripngd [-d] [-f 설정] § Quagga RIPng 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:ripngd=>서비스 상태 ;; ripngd -?=>사용법
ospfd § ospfd [-d] [-f 설정] § Quagga OSPF 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:ospfd=>서비스 상태 ;; ospfd -?=>사용법
ospf6d § ospf6d [-d] [-f 설정] § Quagga OSPFv3 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:ospf6d=>서비스 상태 ;; ospf6d -?=>사용법
bgpd § bgpd [-d] [-f 설정] § Quagga BGP 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:bgpd=>서비스 상태 ;; bgpd -?=>사용법
isisd § isisd [-d] [-f 설정] § Quagga IS-IS 데몬. § -d=>데몬 ;; -f=>설정 § svcs quagga:isisd=>서비스 상태 ;; isisd -?=>사용법
pfctl § pfctl [-e|-d] [-f 파일] [-s 종류] § Packet Filter(PF) 방화벽을 관리한다. § -e=>켜기 ;; -d=>끄기 ;; -f=>규칙 파일 ;; -s=>상태 표시(rules, info) § pfctl -s rules=>규칙 보기 ;; pfctl -f /etc/firewall/pf.conf=>규칙 적용
pflogd § pflogd [-d] [-f 파일] § PF 패킷 로그 데몬. § -f=>로그 파일 ;; -d=>디버그 § svcs firewall:default=>서비스 상태 ;; pflogd -?=>사용법
sendmail § sendmail [-bd] [-q간격] [-v] [수신자] § 메일 전송 에이전트. § -bd=>데몬 ;; -q=>큐 처리 간격 ;; -v=>자세히 § sendmail -bp=>큐 보기 ;; svcs sendmail=>서비스 상태
newaliases § newaliases § /etc/mail/aliases 를 데이터베이스로 만든다. § =>옵션 없음 § newaliases=>갱신 ;; ls /etc/mail/aliases*=>파일 확인
mail.local § mail.local [-d] 사용자 § sendmail 이 쓰는 로컬 메일 전달 에이전트. § -d=>전달 § echo hi | mail.local root=>전달 ;; mail.local -?=>사용법
mailq § mailq [-v] § 메일 큐를 본다. § -v=>자세히 § mailq=>큐 ;; mailq -v=>자세히
mailstats § mailstats [-p] [-C 설정] § sendmail 통계를 본다. § -p=>프로그램 방식 § mailstats=>통계 ;; mailstats -p=>기계 형식
mail § mail [-ehpqr] [-f 파일] [사용자...] § 간단한 메일 읽기·보내기. § -e=>메일 있는지 검사 ;; -f=>메일함 파일 ;; -p=>모두 출력 § mail -e=>메일 유무 ;; echo hi | mail root=>보내기
mailx § mailx [-s 제목] [-f 파일] [수신자...] § 메일 클라이언트. § -s=>제목 ;; -f=>메일함 ;; -H=>헤더만 § mailx -H=>헤더 목록 ;; echo body | mailx -s test root=>메일 보내기
`;
