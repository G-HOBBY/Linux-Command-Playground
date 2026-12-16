// 네트워크, NFS, NIS, DNS, 메일, 인쇄, 원격 접속, 디렉터리 서비스.
export const groups = [
  {
    name: '네트워크 진단·설정(추가)',
    lines: `
netfmt :: netfmt [-c 설정] [-f 파일] [-n] [-N] [-t 종류] [-l] 로그파일 :: nettl이 남긴 이진 추적, 로그 파일을 텍스트로 풀어 보여 준다. :: -f => 입력 파일 ;; -c => 필터 설정 파일 ;; -N => 상세 형식 ;; -t => 종류 :: netfmt -f /var/adm/nettl.LOG00 => 로그 보기 ;; netfmt -N -f /var/adm/nettl.TRC0 => 추적 상세
nettl :: nettl -start|-stop|-status [-e 서브시스템] [-s 종류] [-tn 추적종류] [-f 파일] :: 네트워크 추적과 로깅 기능을 켜고 끈다. :: -start => 시작 ;; -stop => 정지 ;; -status => 상태 ;; -e => 서브시스템 ;; -tn => 추적 종류 ;; -f => 출력 파일 :: nettl -status => 상태 ;; nettl -tn pduin pduout -e ns_ls_ip -f /tmp/trc => IP 패킷 추적
nettladm :: nettladm :: nettl 로깅과 추적을 메뉴로 설정하는 도구. ::  :: nettladm => 실행 ;; nettladm -? => 사용법 확인
nettlconf :: nettlconf :: nettl 서브시스템 설정을 수정한다. ::  :: nettlconf => 실행 ;; nettlconf -? => 사용법 확인
ndp :: ndp [-a] [-d 호스트] [-s 호스트 MAC] [-n] :: IPv6 이웃 캐시(NDP)를 보고 관리한다. IPv4의 arp에 해당한다. :: -a => 전체 목록 ;; -d => 항목 삭제 ;; -s => 정적 항목 추가 ;; -n => 이름 변환 안 함 :: ndp -a => 이웃 캐시 ;; ndp -an => 숫자로
rtradvd :: rtradvd :: IPv6 라우터 광고 데몬. ::  :: rtradvd => 실행 ;; rtradvd -? => 사용법 확인
ripquery :: ripquery :: RIP 라우팅 정보를 질의한다. ::  :: ripquery => 실행 ;; ripquery -? => 사용법 확인
gated :: gated [-c] [-f 설정파일] [-t 추적옵션] :: 다중 프로토콜 라우팅 데몬(OSPF, RIP, BGP). :: -c => 설정 검사만 ;; -f => 설정 파일 ;; -t => 추적 :: gated -c => 설정 검사 ;; gated -f /etc/gated.conf => 파일 지정
gdc :: gdc [-q] [-n] 명령 :: gated를 제어한다(start, stop, reconfig, checkconf, dump 등). :: -q => 조용히 ;; -n => 변경 없이 점검 :: gdc checkconf => 설정 검사 ;; gdc reconfig => 설정 다시 읽기
ospf_monitor :: ospf_monitor :: OSPF 상태를 조회하는 대화형 도구. ::  :: ospf_monitor => 실행 ;; ospf_monitor -? => 사용법 확인
mrouted :: mrouted :: 멀티캐스트 라우팅 데몬(DVMRP). ::  :: mrouted => 실행 ;; mrouted -? => 사용법 확인
mrinfo :: mrinfo :: 멀티캐스트 라우터의 인터페이스와 이웃 정보를 질의한다. ::  :: mrinfo => 실행 ;; mrinfo -? => 사용법 확인
map-mbone :: map-mbone :: 멀티캐스트 백본의 연결 구조를 그려 준다. ::  :: map-mbone => 실행 ;; map-mbone -? => 사용법 확인
bgpd :: bgpd :: BGP 라우팅 데몬. ::  :: bgpd => 실행 ;; bgpd -? => 사용법 확인
domainname :: domainname [이름] :: NIS 도메인 이름을 보거나 설정한다. :: ::  domainname => 현재 도메인 ;; domainname nisdom => 설정
host :: host [-a] [-l] [-t 종류] [-v] 이름 [서버] :: DNS에서 호스트 이름과 주소를 조회한다. :: -t => 레코드 종류 ;; -a => 모든 레코드 ;; -l => 영역 전송 ;; -v => 자세히 :: host hpux1131 => 주소 조회 ;; host -t mx example.com => MX 레코드
dig :: dig [@서버] [이름] [종류] [+옵션] :: DNS 질의 도구. :: +short => 짧게 ;; +trace => 위임 추적 ;; -x => 역방향 조회 ;; -t => 레코드 종류 :: dig hpux1131 => 조회 ;; dig -x 10.1.70.60 => 역방향
named :: named [-c 설정] [-d 레벨] [-f] [-u 사용자] :: BIND DNS 네임 서버 데몬. :: -c => 설정 파일 ;; -d => 디버그 레벨 ;; -f => 포그라운드 ;; -u => 실행 사용자 :: named => 시작 ;; named -c /etc/named.conf => 설정 지정
rndc :: rndc [-c 설정] [-s 서버] [-p 포트] 명령 :: named를 원격 제어한다(reload, stats, flush, status 등). :: -c => 설정 파일 ;; -s => 서버 ;; -p => 포트 :: rndc reload => 영역 다시 읽기 ;; rndc status => 상태
rndc-confgen :: rndc-confgen [-a] [-b 비트] [-k 이름] :: rndc 키와 설정을 만든다. :: -a => rndc.key 자동 생성 ;; -b => 키 길이 ;; -k => 키 이름 :: rndc-confgen -a => 키 파일 생성 ;; rndc-confgen -b 256 => 길이 지정
named-checkconf :: named-checkconf [-z] [-j] [설정파일] :: named 설정 파일의 문법을 검사한다. :: -z => 영역 파일도 로드 ;; -j => 저널 읽기 :: named-checkconf => 기본 설정 검사 ;; named-checkconf -z /etc/named.conf => 영역까지
named-checkzone :: named-checkzone [-d] [-q] 영역 파일 :: 영역 파일의 문법과 일관성을 검사한다. :: -d => 자세히 ;; -q => 조용히 :: named-checkzone example.com /var/named/example.com => 영역 검사 ;; named-checkzone -q example.com db.example => 조용히
nsupdate :: nsupdate [-d] [-k 키파일] [파일] :: 동적 DNS 갱신을 보낸다. :: -d => 디버그 ;; -k => 키 파일 :: nsupdate => 대화형 ;; nsupdate -k /etc/ddns.key /tmp/upd.txt => 파일로
dnssec-keygen :: dnssec-keygen -a 알고리즘 -b 비트 -n 유형 이름 :: DNSSEC 키를 만든다. :: -a => 알고리즘 ;; -b => 키 길이 ;; -n => 이름 유형 :: dnssec-keygen -a RSASHA1 -b 1024 -n ZONE example.com => 영역 키 ;; dnssec-keygen -a HMAC-MD5 -b 128 -n HOST key1 => 호스트 키
hosts_to_named :: hosts_to_named [-d 도메인] [-n 네트워크] [-b 파일] [-f 파일] :: /etc/hosts를 DNS 영역 파일로 변환한다. :: -d => 도메인 ;; -n => 네트워크 ;; -b => 부트 파일 ;; -f => 입력 파일 :: hosts_to_named -d example.com -n 10.1.70 => 영역 생성 ;; hosts_to_named -f /etc/hosts => 입력 지정
whois :: whois [-h 서버] 이름 :: 도메인 등록 정보를 조회한다. :: -h => whois 서버 :: whois example.com => 도메인 정보 ;; whois -h whois.iana.org com => 서버 지정
dhcpclient :: dhcpclient [-b|-d 레벨|-f|-m|-n|-l 리스파일] [인터페이스] :: DHCP 클라이언트 데몬. :: -b => 백그라운드 ;; -d => 디버그 ;; -n => 임대 요청 안 함 :: dhcpclient -b lan0 => lan0에서 시작 ;; dhcpclient -d 1 lan0 => 디버그
dhcptools :: dhcptools [-h] [-v] [-x 파일] :: DHCP 서버 설정 파일을 점검하는 도구. :: -h => 도움말 ;; -v => 자세히 ;; -x => 설정 확인 :: dhcptools -v => 자세히 ;; dhcptools -x /etc/dhcpdb => 점검
bootpd :: bootpd [-d 레벨] [-s|-i|-t 분] [설정] :: BOOTP와 DHCP 서버 데몬. :: -d => 디버그 ;; -s => 독립 실행 ;; -t => 타임아웃 :: bootpd -s => 독립 실행 ;; bootpd -d 2 => 디버그
bootpquery :: bootpquery [-s 서버] MAC :: BOOTP 서버에 부트 정보를 질의한다. :: -s => 서버 :: bootpquery 0x001A4B112233 => MAC으로 질의 ;; bootpquery -s 10.1.70.1 0x001A4B112233 => 서버 지정
rarpd :: rarpd :: 역방향 ARP(RARP) 요청에 답하는 데몬. ::  :: rarpd => 실행 ;; rarpd -? => 사용법 확인
rarpc :: rarpc :: RARP로 자기 IP 주소를 요청한다. ::  :: rarpc => 실행 ;; rarpc -? => 사용법 확인
slpd :: slpd :: Service Location Protocol(SLP) 데몬. ::  :: slpd => 실행 ;; slpd -? => 사용법 확인
slpdc :: slpdc :: SLP 데몬에 서비스를 조회하거나 등록한다. ::  :: slpdc => 실행 ;; slpdc -? => 사용법 확인
snmpd :: snmpd :: SNMP 에이전트 데몬(HP-UX 11i v3 부속 제품). ::  :: snmpd => 실행 ;; snmpd -? => 사용법 확인
pppd :: pppd [옵션] :: PPP 데몬. 점대점 연결을 만든다. :: debug => 디버그 ;; noauth => 인증 안 함 ;; passive => 수동 대기 :: pppd debug => 디버그 시작 ;; pppd noauth => 인증 없이
pppoec :: pppoec :: PPPoE 클라이언트. ::  :: pppoec => 실행 ;; pppoec -? => 사용법 확인
ipf :: ipf [-A|-D|-E|-F|-I|-V|-f 파일|-n|-v] :: IPFilter 방화벽 규칙을 적재하고 관리한다. :: -f => 규칙 파일 ;; -E => 활성화 ;; -D => 비활성화 ;; -F => 비우기 ;; -v => 자세히 :: ipf -f /etc/opt/ipf/ipf.conf => 규칙 적재 ;; ipf -E => 활성화
ipfstat :: ipfstat [-h] [-i|-o] [-n] [-s] [-v] :: IPFilter의 규칙과 통계를 보여 준다. :: -i => 입력 규칙 ;; -o => 출력 규칙 ;; -n => 번호 표시 ;; -h => 적중 횟수 ;; -s => 상태 :: ipfstat -io => 전체 규칙 ;; ipfstat -s => 상태 테이블
ipnat :: ipnat [-C|-F|-l|-n|-r|-s|-f 파일|-v] :: IPFilter의 NAT 규칙을 관리한다. :: -f => 규칙 파일 ;; -l => 목록 ;; -C => 규칙 삭제 ;; -s => 통계 :: ipnat -l => NAT 목록 ;; ipnat -f /etc/opt/ipf/ipnat.conf => 규칙 적재
ipmon :: ipmon [-a] [-n] [-s] [-o 항목] [파일] :: IPFilter의 로그 패킷을 보여 준다. :: -a => 모든 로그 ;; -s => syslog로 ;; -n => 이름 변환 :: ipmon -a => 모든 로그 ;; ipmon -s => syslog로 전송
ippool :: ippool [-f 파일|-l|-F|-v] :: IPFilter의 주소 풀을 관리한다. :: -f => 파일 ;; -l => 목록 ;; -F => 비우기 :: ippool -l => 풀 목록 ;; ippool -f /etc/opt/ipf/ippool.conf => 풀 적재
`,
  },
  {
    name: 'NFS·NIS·자동 마운트',
    lines: `
showmount :: showmount [-a] [-d] [-e] [호스트] :: NFS 서버가 내보낸 디렉터리와 마운트한 클라이언트를 보여 준다. :: -e => 내보낸 목록 ;; -a => 클라이언트와 경로 ;; -d => 마운트된 디렉터리만 :: showmount -e srv1 => export 목록 ;; showmount -a => 마운트한 클라이언트
exportfs :: exportfs [-a] [-i] [-u] [-v] [-o 옵션] [디렉터리] :: NFS 공유(export) 목록을 적용하거나 확인한다. :: -a => 전체 ;; -u => 공유 해제 ;; -v => 자세히 ;; -i => /etc/exports 무시 ;; -o => 옵션 :: exportfs => 현재 공유 ;; exportfs -a => 전체 적용
share :: share [-F nfs] [-o 옵션] [-d 설명] [경로] :: NFS로 디렉터리를 공유한다. :: -F => 종류 ;; -o => 옵션(ro, rw, root=, anon= 등) ;; -d => 설명 :: share => 공유 목록 ;; share -F nfs -o ro /data => 읽기 전용 공유
unshare :: unshare [-F nfs] 경로 :: 공유를 해제한다. :: -F => 종류 :: unshare /data => 공유 해제 ;; unshare -F nfs /data => 종류 지정
shareall :: shareall [-F nfs] [파일] :: /etc/dfs/dfstab 의 공유를 한꺼번에 적용한다. :: -F => 종류 :: shareall => 전체 공유 ;; shareall -F nfs => NFS만
unshareall :: unshareall [-F nfs] :: 모든 공유를 한꺼번에 해제한다. :: -F => 종류 :: unshareall => 전체 해제 ;; unshareall -F nfs => NFS만
nfsstat :: nfsstat [-cnrsmzS] :: NFS와 RPC 통계를 출력한다. :: -c => 클라이언트 ;; -s => 서버 ;; -n => NFS만 ;; -r => RPC만 ;; -m => 마운트 정보 ;; -z => 초기화 :: nfsstat => 전체 통계 ;; nfsstat -m => 마운트별 정보
nfsd :: nfsd [-a] [-l] [-p 프로토콜] [개수] :: NFS 서버 데몬. :: -a => 모든 전송에 대해 ;; -l => 로그 ;; -p => 프로토콜 :: nfsd 16 => 스레드 16개 ;; nfsd -a 8 => 전송 전체
mountd :: mountd :: NFS 마운트 요청을 처리하는 데몬. ::  :: mountd => 실행 ;; mountd -? => 사용법 확인
biod :: biod :: NFS 클라이언트의 비동기 블록 I/O 데몬. ::  :: biod => 실행 ;; biod -? => 사용법 확인
statd :: statd :: NFS 잠금용 상태 모니터 데몬. ::  :: statd => 실행 ;; statd -? => 사용법 확인
lockd :: lockd :: NFS 네트워크 잠금 관리자 데몬. ::  :: lockd => 실행 ;; lockd -? => 사용법 확인
clear_locks :: clear_locks [-s] 호스트 :: 특정 클라이언트나 서버가 남긴 NFS 잠금을 지운다. :: -s => 서버 측 잠금 삭제 :: clear_locks client1 => 클라이언트 잠금 삭제 ;; clear_locks -s client1 => 서버 쪽 잠금 삭제
nfs4cbd :: nfs4cbd :: NFSv4 콜백 데몬. ::  :: nfs4cbd => 실행 ;; nfs4cbd -? => 사용법 확인
nfsmapid :: nfsmapid :: NFSv4 소유자 문자열을 UID, GID로 대응시키는 데몬. ::  :: nfsmapid => 실행 ;; nfsmapid -? => 사용법 확인
nfslogd :: nfslogd :: NFS 서버 로그(전송 기록)를 처리하는 데몬. ::  :: nfslogd => 실행 ;; nfslogd -? => 사용법 확인
pcnfsd :: pcnfsd :: PC-NFS 인증과 인쇄를 처리하는 데몬. ::  :: pcnfsd => 실행 ;; pcnfsd -? => 사용법 확인
rquotad :: rquotad :: 원격 쿼터 조회를 처리하는 데몬. ::  :: rquotad => 실행 ;; rquotad -? => 사용법 확인
automount :: automount [-v] [-D 이름=값] [-f 마스터맵] [-M 위치] [-T] :: 맵에 따라 NFS를 필요할 때 마운트하는 구형 자동 마운터. :: -v => 자세히 ;; -T => 추적 ;; -f => 마스터 맵 ;; -D => 변수 :: automount -v => 자세히 ;; automount -f /etc/auto_master => 마스터 맵 지정
automountd :: automountd :: autofs 요청을 처리하는 데몬. ::  :: automountd => 실행 ;; automountd -? => 사용법 확인
ypcat :: ypcat [-k] [-t] [-d 도메인] 맵 :: NIS 맵 전체를 출력한다. :: -k => 키도 출력 ;; -t => 별칭 변환 안 함 ;; -d => 도메인 :: ypcat passwd => passwd 맵 ;; ypcat -k hosts => 키 포함
ypmatch :: ypmatch [-k] [-t] [-d 도메인] 키... 맵 :: NIS 맵에서 키에 해당하는 값을 찾는다. :: -k => 키도 출력 ;; -d => 도메인 :: ypmatch root passwd => root 검색 ;; ypmatch -k hpux1131 hosts => 호스트 검색
ypwhich :: ypwhich [-d 도메인] [-m [맵]] [-V1|-V2] [호스트] :: 현재 연결된 NIS 서버나 맵 마스터를 보여 준다. :: -m => 맵 마스터 ;; -d => 도메인 :: ypwhich => 연결 서버 ;; ypwhich -m passwd => 마스터 서버
ypbind :: ypbind [-ypset|-ypsetme] [-broadcast] :: NIS 클라이언트가 서버에 연결하는 데몬. :: -broadcast => 방송으로 찾기 ;; -ypset => ypset 허용 :: ypbind => 시작 ;; ypbind -broadcast => 방송 사용
yppasswd :: yppasswd [-e|-s|-g] [사용자] :: NIS 암호를 바꾼다. :: -e => 로그인 쉘 변경 ;; -g => GECOS 변경 :: yppasswd => 내 암호 변경 ;; yppasswd tester => 사용자 지정
yppasswdd :: yppasswdd :: NIS 마스터에서 암호 변경 요청을 처리하는 데몬. ::  :: yppasswdd => 실행 ;; yppasswdd -? => 사용법 확인
ypinit :: ypinit [-m|-s 마스터] :: NIS 서버를 초기화한다. :: -m => 마스터 ;; -s => 슬레이브 :: ypinit -m => 마스터 초기화 ;; ypinit -s nismaster => 슬레이브 초기화
ypmake :: ypmake [맵] :: NIS 마스터에서 맵을 만들고 서버에 전달한다. :: ::  ypmake => 변경된 맵만 ;; ypmake passwd => passwd 맵만
yppoll :: yppoll [-h 호스트] [-d 도메인] 맵 :: NIS 맵의 순서 번호와 마스터 정보를 조회한다. :: -h => 호스트 ;; -d => 도메인 :: yppoll passwd => 맵 정보 ;; yppoll -h nis1 hosts => 서버 지정
yppush :: yppush [-d 도메인] [-v] 맵 :: NIS 마스터가 슬레이브에게 맵을 보낸다. :: -d => 도메인 ;; -v => 자세히 :: yppush passwd => 맵 전달 ;; yppush -v hosts => 자세히
ypserv :: ypserv [-v] [-d] :: NIS 서버 데몬. :: -v => 버전 2/1 ;; -d => DNS 사용 :: ypserv => 시작 ;; ypserv -d => DNS 조회 허용
ypset :: ypset [-h 호스트] [-d 도메인] 서버 :: ypbind가 연결할 NIS 서버를 지정한다. :: -h => 호스트 ;; -d => 도메인 :: ypset nis1 => 서버 지정 ;; ypset -d nisdom nis1 => 도메인 지정
ypxfr :: ypxfr [-f] [-c] [-d 도메인] [-h 호스트] 맵 :: NIS 슬레이브가 마스터에서 맵을 가져온다. :: -f => 강제 ;; -c => 데몬에 알리지 않음 ;; -h => 마스터 :: ypxfr passwd => 가져오기 ;; ypxfr -f hosts => 강제
ypupdated :: ypupdated :: NIS 맵 갱신 요청을 처리하는 데몬. ::  :: ypupdated => 실행 ;; ypupdated -? => 사용법 확인
makedbm :: makedbm [-i 이름] [-o 이름] [-m 이름] [-l] [-u] 입력 DBM :: 텍스트 파일로 NIS 맵(dbm)을 만든다. :: -u => 맵을 텍스트로 풀기 ;; -l => 소문자로 변환 ;; -i => 맵 이름 :: makedbm /etc/hosts /var/yp/dom/hosts.byname => 맵 생성 ;; makedbm -u /var/yp/dom/hosts.byname => 풀기
rpcinfo :: rpcinfo [-p 호스트] [-u|-t 호스트 프로그램] [-b 프로그램 버전] [-d 프로그램 버전] [-s] :: RPC 서비스 등록 상황을 조회한다. :: -p => 포트맵 조회 ;; -t => TCP 호출 ;; -u => UDP 호출 ;; -s => 요약 ;; -d => 삭제 :: rpcinfo -p => 등록 목록 ;; rpcinfo -t srv1 nfs 3 => NFS 응답 확인
rpcbind :: rpcbind [-d] [-w] :: RPC 프로그램 번호를 주소로 대응시키는 서비스(포트맵). :: -d => 디버그 ;; -w => 시작 시 상태 저장 :: rpcbind => 시작 ;; rpcbind -d => 디버그
keyserv :: keyserv :: Secure RPC 키 서버 데몬. ::  :: keyserv => 실행 ;; keyserv -? => 사용법 확인
keylogin :: keylogin [-r] :: Secure RPC 비밀 키를 키 서버에 올려 로그인한다. :: -r => root 키 :: keylogin => 키 올리기 ;; keylogin -r => root 키
keylogout :: keylogout [-f] :: 키 서버에서 비밀 키를 내린다. :: -f => 강제 :: keylogout => 키 내리기 ;; keylogout -f => 강제
newkey :: newkey [-h 호스트|-u 사용자] :: 공개 키와 비밀 키 쌍을 만든다. :: -h => 호스트 ;; -u => 사용자 :: newkey -u tester => 사용자 키 ;; newkey -h hpux1131 => 호스트 키
chkey :: chkey [-p] [-s 서비스] :: Secure RPC 키 쌍을 새로 만든다. :: -p => 암호만 재설정 ;; -s => 서비스 :: chkey => 키 변경 ;; chkey -p => 암호 재설정
udpublickey :: udpublickey :: 공개 키 데이터베이스를 갱신하는 서비스. ::  :: udpublickey => 실행 ;; udpublickey -? => 사용법 확인
`,
  },
  {
    name: '메일·인쇄·원격 서비스',
    lines: `
sendmail :: sendmail [-bd] [-bp] [-bi] [-q[시간]] [-v] [-C 설정] [수신자...] :: 메일 전송 에이전트(MTA). :: -bd => 데몬 모드 ;; -bp => 큐 목록 ;; -bi => 별칭 DB 재구성 ;; -q => 큐 처리 ;; -v => 자세히 :: sendmail -bp => 큐 보기 ;; sendmail -bd -q30m => 데몬과 30분 큐 처리
newaliases :: newaliases :: /etc/mail/aliases를 변경한 뒤 별칭 데이터베이스를 다시 만든다. :: ::  newaliases => 재구성 ;; sendmail -bi => 같은 동작
mailq :: mailq [-v] :: 대기 중인 메일 큐를 보여 준다. :: -v => 자세히 :: mailq => 큐 보기 ;; mailq -v => 자세히
mailstats :: mailstats [-C 설정] [-o] [-p] [-P] :: sendmail 통계를 출력한다. :: -C => 설정 파일 ;; -o => 이전 형식 ;; -p => 초기화 :: mailstats => 통계 ;; mailstats -p => 통계 초기화
praliases :: praliases [-f 파일] [키] :: 별칭 DB 내용을 출력한다. :: -f => DB 파일 :: praliases => 전체 ;; praliases root => root 별칭
makemap :: makemap [-N] [-d] [-f] [-o] [-r] [-s] 종류 이름 :: sendmail용 키-값 DB(hash, btree)를 텍스트에서 만든다. :: -N => 널 문자 추가 ;; -f => 대소문자 유지 ;; -d => 중복 허용 ;; -r => 덮어쓰기 :: makemap hash /etc/mail/access < /etc/mail/access.txt => access DB 생성 ;; makemap -N hash /etc/mail/virtusertable < /tmp/vt => virtusertable
smrsh :: smrsh :: sendmail이 프로그램 별칭을 실행할 때 쓰는 제한된 쉘. ::  :: smrsh => 실행 ;; smrsh -? => 사용법 확인
mail :: mail [-ehpqrtw] [-f 파일] [사용자...] :: 간단한 메일 읽기, 보내기 프로그램. :: -e => 메일 없으면 종료 코드 1 ;; -f => 지정 파일 ;; -p => 모두 출력 ;; -q => 인터럽트 시 종료 :: mail => 받은 메일 읽기 ;; mail root < /tmp/msg => 메일 보내기
mailx :: mailx [-ehinNUv] [-s 제목] [-c 사용자] [-f 파일] [사용자...] :: 확장 메일 프로그램. :: -s => 제목 ;; -c => 참조 ;; -f => 사서함 파일 ;; -H => 헤더만 :: mailx => 받은 메일 ;; echo "done" | mailx -s "job" root => 제목 지정 전송
vacation :: vacation :: 부재 중 자동 응답을 설정한다. ::  :: vacation => 실행 ;; vacation -? => 사용법 확인
mailfrom :: mailfrom [-f 파일] :: 받은 메일의 보낸 사람 목록을 출력한다. :: -f => 사서함 :: mailfrom => 보낸 사람 목록 ;; mailfrom -f /tmp/mbox => 파일 지정
from :: from [-s 보낸사람] [-f 파일] :: 받은 편지함의 헤더 한 줄 목록을 출력한다. :: -s => 보낸 사람 필터 ;; -f => 사서함 파일 :: from => 전체 목록 ;; from -s root => root가 보낸 것만
readmail :: readmail :: 사서함에서 메시지를 뽑아 낸다. ::  :: readmail => 실행 ;; readmail -? => 사용법 확인
prmail :: prmail :: 사용자의 사서함 내용을 출력한다. ::  :: prmail => 실행 ;; prmail -? => 사용법 확인
lp :: lp [-c] [-d 프린터] [-n 수] [-m] [-s] [-t 제목] [-o 옵션] 파일... :: 출력 요청을 보낸다. :: -d => 프린터 ;; -n => 부수 ;; -m => 완료 시 메일 ;; -s => 메시지 생략 ;; -t => 제목 :: lp -d laser1 /tmp/a.txt => 프린터 지정 ;; lp -n 2 /tmp/a.txt => 2부
lpstat :: lpstat [-a] [-c] [-d] [-o] [-p] [-r] [-s] [-t] [-u 사용자] [-v] :: 인쇄 상태를 보여 준다. :: -t => 전체 ;; -s => 요약 ;; -o => 요청 목록 ;; -p => 프린터 상태 ;; -d => 기본 프린터 :: lpstat -t => 전체 상태 ;; lpstat -o => 대기 요청
cancel :: cancel [요청ID...|프린터...] [-u 사용자] :: 인쇄 요청을 취소한다. :: -u => 사용자 :: cancel laser1-1234 => 요청 취소 ;; cancel laser1 => 프린터의 현재 요청
lpadmin :: lpadmin -p 프린터 [-v 장치] [-m 모델] [-i 인터페이스] [-c 클래스] [-x 프린터] [-d 기본] :: 프린터와 클래스를 설정한다. :: -p => 프린터 이름 ;; -v => 장치 ;; -m => 모델 ;; -x => 삭제 ;; -d => 기본 프린터 :: lpadmin -p laser1 -v /dev/lp -m hplaserjet => 프린터 추가 ;; lpadmin -d laser1 => 기본 프린터 지정
lpsched :: lpsched :: 인쇄 스케줄러를 시작한다. :: ::  lpsched => 시작 ;; lpsched -? => 사용법
lpshut :: lpshut :: 인쇄 스케줄러를 멈춘다. :: ::  lpshut => 정지 ;; lpshut -? => 사용법
lpmove :: lpmove 요청ID 프린터 :: 대기 중인 인쇄 요청을 다른 프린터로 옮긴다. :: ::  lpmove laser1-1234 laser2 => 요청 이동 ;; lpmove laser1 laser2 => 프린터 전체 이동
accept :: accept 프린터... :: 프린터 대기열에 요청 받기를 시작한다. :: ::  accept laser1 => 요청 받기 ;; accept laser1 laser2 => 여러 프린터
reject :: reject [-r 사유] 프린터... :: 프린터 대기열의 요청 받기를 막는다. :: -r => 사유 :: reject laser1 => 요청 막기 ;; reject -r "점검" laser1 => 사유 지정
enable :: enable 프린터... :: 프린터로 출력을 시작하게 한다. :: ::  enable laser1 => 출력 시작 ;; enable laser1 laser2 => 여러 프린터
disable :: disable [-c|-W] [-r 사유] 프린터... :: 프린터 출력을 멈춘다. :: -c => 현재 요청 취소 ;; -W => 현재 요청 끝나면 정지 ;; -r => 사유 :: disable laser1 => 출력 중지 ;; disable -W -r "용지 교체" laser1 => 사유와 함께
lpfilter :: lpfilter -f 필터 -F 파일|-i|-x|-l :: 인쇄 필터를 등록하고 삭제한다. :: -f => 필터 이름 ;; -F => 정의 파일 ;; -x => 삭제 ;; -l => 목록 :: lpfilter -f all -l => 필터 목록 ;; lpfilter -f myfilt -F /tmp/f.def => 필터 등록
rlp :: rlp [-d 프린터] [-S 서버] 파일 :: 원격 서버의 프린터로 인쇄 요청을 보낸다. :: -d => 프린터 ;; -S => 서버 :: rlp -d laser1 -S print1 /tmp/a.txt => 서버 지정 ;; rlp -d laser1 /tmp/b.txt => 프린터만
rlpdaemon :: rlpdaemon :: 원격 인쇄 요청을 받는 데몬(inetd가 호출). ::  :: rlpdaemon => 실행 ;; rlpdaemon -? => 사용법 확인
rlpstat :: rlpstat [-S 서버] [-P 프린터] :: 원격 서버의 인쇄 상태를 조회한다. :: -S => 서버 ;; -P => 프린터 :: rlpstat -S print1 => 서버 상태 ;; rlpstat -S print1 -P laser1 => 프린터 지정
rcancel :: rcancel [-S 서버] [-P 프린터] [요청ID] :: 원격 서버의 인쇄 요청을 취소한다. :: -S => 서버 ;; -P => 프린터 :: rcancel -S print1 laser1-1234 => 요청 취소 ;; rcancel -S print1 -P laser1 => 프린터 지정
rcp :: rcp [-p] 원본 대상 :: 호스트 사이로 파일을 복사한다(평문, 인증은 .rhosts). :: -p => 권한과 시간 보존 ;; -r => 디렉터리째 :: rcp /tmp/a.txt srv1:/tmp => 원격으로 복사 ;; rcp srv1:/etc/hosts /tmp/hosts.srv1 => 원격에서 복사
remsh :: remsh 호스트 [-l 사용자] [-n] [명령] :: 원격 호스트에서 명령을 실행한다(rsh와 같다. HP-UX에서는 remsh). :: -l => 사용자 ;; -n => 입력 차단 :: remsh srv1 uptime => 원격 실행 ;; remsh srv1 -l bin date => 사용자 지정
remshd :: remshd :: remsh와 rcp 요청을 받는 데몬(inetd가 호출). ::  :: remshd => 실행 ;; remshd -? => 사용법 확인
rlogin :: rlogin 호스트 [-l 사용자] [-e 문자] [-7|-8] :: 원격 호스트에 로그인한다. :: -l => 사용자 ;; -e => 이스케이프 문자 ;; -8 => 8비트 통과 :: rlogin srv1 => 원격 로그인 ;; rlogin srv1 -l bin => 사용자 지정
rlogind :: rlogind :: rlogin 요청을 받는 데몬(inetd가 호출). ::  :: rlogind => 실행 ;; rlogind -? => 사용법 확인
rexec :: rexec 호스트 [-l 사용자] [-p 암호] 명령 :: 원격 호스트에서 인증 후 명령을 실행한다. :: -l => 사용자 ;; -p => 암호 ;; -n => 입력 차단 :: rexec srv1 -l bin date => 원격 실행 ;; rexec srv1 hostname => 호스트 이름
rexecd :: rexecd :: rexec 요청을 받는 데몬(inetd가 호출). ::  :: rexecd => 실행 ;; rexecd -? => 사용법 확인
rwho :: rwho [-a] :: 같은 네트워크에서 로그인한 사용자를 보여 준다(rwhod가 필요). :: -a => 유휴 1시간 이상도 :: rwho => 목록 ;; rwho -a => 전체
rwhod :: rwhod :: 네트워크의 호스트 상태를 방송하고 수집하는 데몬. ::  :: rwhod => 실행 ;; rwhod -? => 사용법 확인
ruptime :: ruptime [-alrtu] :: 로컬 네트워크 호스트들의 가동 상태를 보여 준다. :: -a => 유휴 포함 ;; -l => 부하순 ;; -t => 가동 시간순 ;; -u => 사용자 수순 :: ruptime => 호스트 상태 ;; ruptime -l => 부하순
rup :: rup [-h|-l|-t] [호스트...] :: 호스트의 가동 상태를 보여 준다(rstatd 이용). :: -h => 호스트 이름순 ;; -l => 부하순 ;; -t => 가동 시간순 :: rup => 네트워크 전체 ;; rup srv1 => 지정 호스트
rusers :: rusers [-a] [-l] [호스트...] :: 네트워크의 로그인 사용자를 보여 준다. :: -a => 유휴 포함 ;; -l => 길게 :: rusers => 전체 ;; rusers -l srv1 => 지정 호스트
rusersd :: rusersd :: rusers 요청을 처리하는 데몬. ::  :: rusersd => 실행 ;; rusersd -? => 사용법 확인
rstatd :: rstatd :: rup, perfmeter 요청에 시스템 통계를 알려 주는 데몬. ::  :: rstatd => 실행 ;; rstatd -? => 사용법 확인
rwall :: rwall 호스트... :: 원격 호스트의 모든 사용자에게 메시지를 보낸다. :: ::  rwall srv1 => 메시지 입력 ;; echo "점검" | rwall srv1 => 파이프로 전달
rwalld :: rwalld :: rwall 요청을 처리하는 데몬. ::  :: rwalld => 실행 ;; rwalld -? => 사용법 확인
spray :: spray [-c 횟수] [-d 지연] [-l 길이] 호스트 :: 호스트로 UDP 패킷을 보내 응답을 확인한다. :: -c => 패킷 수 ;; -d => 지연 ;; -l => 길이 :: spray srv1 => 기본 시험 ;; spray -c 100 srv1 => 100개
sprayd :: sprayd :: spray 요청을 받는 데몬. ::  :: sprayd => 실행 ;; sprayd -? => 사용법 확인
telnetd :: telnetd :: telnet 요청을 받는 데몬(inetd가 호출). ::  :: telnetd => 실행 ;; telnetd -? => 사용법 확인
ftpd :: ftpd :: FTP 서버 데몬(inetd가 호출). ::  :: ftpd => 실행 ;; ftpd -? => 사용법 확인
ftpcount :: ftpcount [-V] :: 현재 FTP 접속 수를 클래스별로 보여 준다. :: -V => 버전 :: ftpcount => 접속 수 ;; ftpcount -V => 버전
ftpshut :: ftpshut [-l 분] [-d 분] 시각 [경고메시지] :: FTP 서버를 정해진 시각에 종료한다. :: -l => 신규 접속 차단 분 ;; -d => 접속 강제 종료 분 :: ftpshut -l 5 -d 5 1730 "점검" => 17시 30분 종료 ;; ftpshut now => 즉시
ftprestart :: ftprestart [-V] :: 종료 예약한 FTP를 취소하고 다시 받는다. :: -V => 버전 :: ftprestart => 복구 ;; ftprestart -V => 버전
ftpwho :: ftpwho [-V] :: FTP 접속자와 상태를 보여 준다. :: -V => 버전 :: ftpwho => 접속자 ;; ftpwho -V => 버전
fingerd :: fingerd :: finger 요청을 받는 데몬. ::  :: fingerd => 실행 ;; fingerd -? => 사용법 확인
talk :: talk 사용자 [단말] :: 다른 사용자와 화면을 나눠 대화한다. :: ::  talk tester => 대화 요청 ;; talk tester pts/1 => 단말 지정
talkd :: talkd :: talk 요청을 중개하는 데몬. ::  :: talkd => 실행 ;; talkd -? => 사용법 확인
tftp :: tftp [호스트 [포트]] :: 간단한 파일 전송(TFTP) 클라이언트. :: ::  tftp srv1 => 서버 지정 ;; tftp => 대화형
tftpd :: tftpd :: TFTP 서버 데몬(inetd가 호출). ::  :: tftpd => 실행 ;; tftpd -? => 사용법 확인
identd :: identd :: ident(RFC 1413) 서비스 데몬. ::  :: identd => 실행 ;; identd -? => 사용법 확인
inetd :: inetd [-c] [-l] [-s] :: 인터넷 슈퍼 서버 데몬. /etc/inetd.conf 의 서비스를 필요할 때 시작한다. :: -c => 설정 다시 읽기 ;; -l => 연결 로그 ;; -s => 서비스 상태 :: inetd -c => 설정 재적용 ;; inetd -l => 로그 켜기
tcpd :: tcpd :: TCP Wrapper. inetd와 서비스 사이에서 접속 허용 규칙(/etc/hosts.allow, hosts.deny)을 적용한다. :: ::  tcpd -? => 사용법 ;; tcpdchk => 설정 점검
tcpdchk :: tcpdchk [-a] [-d] [-i 파일] [-v] :: TCP Wrapper 설정의 오류를 점검한다. :: -a => 모든 항목 ;; -d => 현재 디렉터리의 파일 ;; -v => 자세히 :: tcpdchk => 점검 ;; tcpdchk -v => 자세히
tcpdmatch :: tcpdmatch [-d] [-i 파일] 데몬 클라이언트 :: 특정 접속이 허용될지 규칙에 따라 예측한다. :: -d => 현재 디렉터리 파일 사용 ;; -i => inetd 설정 :: tcpdmatch sshd 10.1.70.5 => 접속 예측 ;; tcpdmatch -d telnetd srv1 => 로컬 파일 사용
`,
  },
  {
    name: '원격 접속·인증(ssh, Kerberos, LDAP)',
    lines: `
scp :: scp [-pqrv] [-P 포트] [-i 키] 원본 대상 :: ssh로 파일을 복사한다(/opt/ssh/bin). :: -r => 디렉터리째 ;; -p => 권한과 시간 보존 ;; -P => 포트 ;; -i => 키 파일 :: scp /tmp/a.txt srv1:/tmp => 원격으로 복사 ;; scp -r srv1:/etc/rc.config.d /tmp => 디렉터리째
sftp :: sftp [-vq] [-P 포트] [-b 파일] [사용자@]호스트 :: ssh 기반 파일 전송 클라이언트. :: -P => 포트 ;; -b => 일괄 파일 ;; -v => 자세히 :: sftp bin@srv1 => 접속 ;; sftp -b /tmp/cmds srv1 => 일괄 실행
ssh-keygen :: ssh-keygen [-t 종류] [-b 비트] [-f 파일] [-l] [-p] [-C 설명] :: ssh 키 쌍을 만들고 관리한다. :: -t => 키 종류(rsa 등) ;; -b => 길이 ;; -f => 파일 ;; -l => 지문 표시 ;; -p => 암호구 변경 :: ssh-keygen -t rsa -b 2048 => RSA 키 생성 ;; ssh-keygen -l -f ~/.ssh/id_rsa.pub => 지문 보기
ssh-agent :: ssh-agent [-c|-s] [-k] [-a 소켓] [명령] :: 개인 키를 메모리에 두는 인증 에이전트. :: -k => 종료 ;; -s => Bourne 형식 ;; -c => csh 형식 :: ssh-agent => 시작 ;; ssh-agent -k => 종료
ssh-add :: ssh-add [-lLdDxX] [파일...] :: ssh-agent에 키를 넣고 뺀다. :: -l => 목록 ;; -d => 삭제 ;; -D => 모두 삭제 :: ssh-add => 기본 키 추가 ;; ssh-add -l => 목록
sshd :: sshd [-D] [-d] [-e] [-f 설정] [-p 포트] [-t] :: ssh 서버 데몬. 설정은 /opt/ssh/etc/sshd_config. :: -t => 설정 검사 ;; -f => 설정 파일 ;; -p => 포트 ;; -D => 포그라운드 ;; -d => 디버그 :: sshd -t => 설정 검사 ;; sshd -f /opt/ssh/etc/sshd_config -t => 파일 지정
ssh-keyscan :: ssh-keyscan [-t 종류] [-p 포트] [-T 초] 호스트... :: 호스트의 공개 키를 모은다. :: -t => 키 종류 ;; -p => 포트 ;; -T => 타임아웃 :: ssh-keyscan srv1 => 키 수집 ;; ssh-keyscan -t rsa srv1 => RSA만
kinit :: kinit [-l 수명] [-r 갱신수명] [-f] [-p] [-c 캐시] [주체] :: Kerberos 티켓을 받는다. :: -l => 티켓 수명 ;; -r => 갱신 수명 ;; -f => 전달 가능 ;; -c => 캐시 파일 :: kinit tester => 티켓 요청 ;; kinit -l 8h tester => 8시간
klist :: klist [-e] [-f] [-c 캐시] [-k 키탭] :: Kerberos 티켓 캐시나 키탭을 보여 준다. :: -e => 암호 종류 ;; -f => 플래그 ;; -k => 키탭 ;; -c => 캐시 :: klist => 티켓 목록 ;; klist -k /etc/krb5.keytab => 키탭
kdestroy :: kdestroy [-c 캐시] :: Kerberos 티켓 캐시를 지운다. :: -c => 캐시 :: kdestroy => 삭제 ;; kdestroy -c /tmp/krb5cc_0 => 캐시 지정
kpasswd :: kpasswd [주체] :: Kerberos 암호를 바꾼다. :: ::  kpasswd => 내 암호 ;; kpasswd tester => 주체 지정
ktutil :: ktutil :: Kerberos 키탭 파일을 대화형으로 편집한다. :: ::  ktutil => 시작 ;; ktutil -? => 사용법
kvno :: kvno [-c 캐시] [-k 키탭] [-q] 서비스... :: 서비스 주체의 키 버전 번호를 확인한다. :: -c => 캐시 ;; -k => 키탭 ;; -q => 조용히 :: kvno host/hpux1131 => 버전 번호 ;; kvno -q host/hpux1131 => 조용히
ldapsearch :: ldapsearch [-b 기준DN] [-s 범위] [-h 호스트] [-p 포트] [-D 바인드DN] [-w 암호] 필터 [속성...] :: LDAP 디렉터리를 검색한다(LDAP-UX 클라이언트, /opt/ldapux/bin). :: -b => 검색 기준 ;; -s => 범위(base, one, sub) ;; -h => 서버 ;; -D => 바인드 DN ;; -w => 암호 :: ldapsearch -h ldap1 -b dc=example,dc=com uid=tester => 계정 검색 ;; ldapsearch -b dc=example,dc=com -s one objectclass=* => 한 단계만
ldapmodify :: ldapmodify [-a] [-c] [-h 호스트] [-D 바인드DN] [-w 암호] [-f 파일] :: LDAP 항목을 수정한다. :: -a => 항목 추가 ;; -c => 오류 시 계속 ;; -f => LDIF 파일 :: ldapmodify -h ldap1 -D cn=admin -w pw -f /tmp/mod.ldif => 수정 ;; ldapmodify -a -f /tmp/add.ldif => 추가
ldapadd :: ldapadd [-c] [-h 호스트] [-D 바인드DN] [-w 암호] [-f 파일] :: LDAP 항목을 추가한다. :: -c => 오류 시 계속 ;; -f => LDIF 파일 :: ldapadd -h ldap1 -D cn=admin -w pw -f /tmp/add.ldif => 추가 ;; ldapadd -c -f /tmp/add.ldif => 오류 시 계속
ldapdelete :: ldapdelete [-c] [-h 호스트] [-D 바인드DN] [-w 암호] DN... :: LDAP 항목을 삭제한다. :: -c => 오류 시 계속 :: ldapdelete -h ldap1 -D cn=admin -w pw uid=tester,dc=example,dc=com => 삭제 ;; ldapdelete -c uid=old,dc=example,dc=com => 오류 시 계속
ldapclientd :: ldapclientd [-d] :: LDAP-UX 클라이언트 데몬. 조회 결과를 캐시한다. :: -d => 디버그 :: ldapclientd => 시작 ;; ldapclientd -d => 디버그
`,
  },
];
