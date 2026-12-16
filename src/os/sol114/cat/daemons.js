// 네트워크 서비스·서버 소프트웨어(웹, DNS, SNMP, 파일 전송, 데이터베이스 등)
export const daemons = String.raw`
## 서버 소프트웨어 | 8
sshd § sshd [-dDeiqt] [-f 설정] [-p 포트] § 보안 셸 서버 데몬(svc:/network/ssh). § -t=>설정 검사 ;; -f=>설정 파일 ;; -p=>포트 ;; -d=>디버그 § sshd -t=>설정 검사 ;; svcs ssh=>서비스 상태
httpd § httpd [-D 이름] [-f 설정] [-k 동작] [-t] [-v] § Apache HTTP 서버 데몬. 패키지는 web/server/apache-24. § -t=>설정 문법 검사 ;; -v=>버전 ;; -k=>start, stop, restart, graceful ;; -S=>가상 호스트 목록 § httpd -t=>문법 검사 ;; httpd -v=>버전
apachectl § apachectl start|stop|restart|graceful|configtest|status § Apache 제어 스크립트. 일반적으로는 svcadm 으로 apache24 서비스를 다룬다. § configtest=>설정 검사 ;; graceful=>부드러운 재시작 ;; status=>상태 § apachectl configtest=>설정 검사 ;; apachectl -v=>버전
lighttpd § lighttpd [-f 설정] [-D] [-t] § 경량 웹 서버 데몬. § -f=>설정 ;; -t=>설정 검사 ;; -D=>전면 실행 § lighttpd -t -f /etc/lighttpd/lighttpd.conf=>검사 ;; lighttpd -v=>버전
squid § squid [-f 설정] [-k 동작] [-N] § Squid 캐싱 프록시 서버. § -k=>parse, reconfigure, shutdown ;; -f=>설정 § squid -k parse=>설정 검사 ;; squid -v=>버전
privoxy § privoxy [--no-daemon] [설정] § 필터링 프록시. § --no-daemon=>전면 실행 § privoxy --version=>버전 ;; svcs privoxy=>서비스 상태
named § named [-4|-6] [-c 설정] [-f] [-g] § BIND DNS 서버 데몬. § -c=>설정 파일 ;; -f=>전면 실행 ;; -g=>전면 + 로그 § named -g=>전면 실행 ;; svcs dns/server=>서비스 상태
rndc § rndc [-s 서버] [-p 포트] 명령 § named 를 제어한다. § reload=>설정 다시 읽기 ;; status=>상태 ;; flush=>캐시 비우기 ;; reconfig=>설정만 다시 § rndc status=>상태 ;; rndc reload=>다시 읽기
rndc-confgen § rndc-confgen [-a] [-k 키이름] [-b 비트] § rndc 설정과 키를 만든다. § -a=>rndc.key 만 생성 ;; -k=>키 이름 § rndc-confgen -a=>rndc.key 생성 ;; rndc-confgen=>설정 출력
named-checkconf § named-checkconf [-jvz] [파일] § named.conf 문법을 검사한다. § -z=>존 로드 검사 ;; -j=>저널 읽기 § named-checkconf /etc/named.conf=>검사 ;; named-checkconf -z=>존 포함
named-checkzone § named-checkzone [-dj] [-c 클래스] 존 파일 § 존 파일을 검사한다. § -d=>자세히 ;; -c=>클래스 § named-checkzone example.com /var/named/example.com.zone=>존 검사 ;; named-checkzone -d example.com /var/named/example.com.zone=>자세히
named-compilezone § named-compilezone [-f 형식] [-F 형식] [-o 출력] 존 파일 § 존 파일을 다른 형식으로 컴파일한다. § -f=>입력 형식 ;; -F=>출력 형식 ;; -o=>출력 파일 § named-compilezone -F raw -o /tmp/z.raw example.com z.zone=>raw 로 ;; named-compilezone -o /tmp/z.txt example.com z.zone=>텍스트
dnsmasq § dnsmasq [-d] [-C 설정] [--test] § 경량 DNS·DHCP 서버. § --test=>설정 검사 ;; -d=>전면 실행 ;; -C=>설정 파일 § dnsmasq --test=>설정 검사 ;; svcs dnsmasq=>서비스 상태
dnssec-keygen § dnssec-keygen [-a 알고리즘] [-b 비트] [-n 유형] 이름 § DNSSEC 키를 만든다. § -a=>알고리즘 ;; -b=>비트 ;; -n=>이름 유형 § dnssec-keygen -a RSASHA256 -b 2048 -n ZONE example.com=>키 만들기 ;; dnssec-keygen -a ECDSAP256SHA256 -n ZONE example.com=>ECDSA
dnssec-signzone § dnssec-signzone [-o 존] [-k KSK] [-S] 존파일 [ZSK...] § 존 파일에 DNSSEC 서명을 한다. § -o=>존 이름 ;; -S=>키 자동 선택 ;; -k=>KSK § dnssec-signzone -o example.com -S example.com.zone=>서명 ;; dnssec-signzone -3 - example.com.zone=>NSEC3
named-journalprint § named-journalprint 저널파일 § named 저널을 텍스트로 보인다. § =>옵션 없음 § named-journalprint /var/named/z.jnl=>저널 출력 ;; named-journalprint -?=>사용법
snmpd § snmpd [-f] [-c 설정] [-Lo] § SNMP 에이전트 데몬. § -f=>전면 실행 ;; -c=>설정 ;; -Lo=>표준 출력 로그 § svcs snmp=>서비스 상태 ;; snmpd -v=>버전
snmptrapd § snmptrapd [-f] [-Lo] § SNMP 트랩 수신 데몬. § -f=>전면 실행 ;; -Lo=>표준 출력 로그 § svcs snmp=>서비스 상태 ;; snmptrapd -v=>버전
proftpd § proftpd [-n] [-t] [-c 설정] § ProFTPD FTP 서버. § -t=>설정 검사 ;; -n=>전면 실행 ;; -c=>설정 파일 § proftpd -t=>설정 검사 ;; svcs ftp=>서비스 상태
ftpshut § ftpshut [-l 분] [-d 분] 시각 [메시지] § ProFTPD 서버를 예약 종료한다. § -l=>접속 거부 시작(분 전) ;; -d=>접속 끊기(분 전) § ftpshut -l 5 -d 1 +10 "maintenance"=>10분 뒤 종료 예약 ;; ftpshut now=>즉시
ftpscrub § ftpscrub [-nv] 디렉터리 § ProFTPD 업로드 임시 파일을 정리한다. § -n=>지우지 않고 표시 ;; -v=>자세히 § ftpscrub -n /var/ftp=>시험 ;; ftpscrub /var/ftp=>정리
ftpdctl § ftpdctl [-s 소켓] 동작 § ProFTPD 서버에 제어 명령을 보낸다. § -s=>소켓 § ftpdctl restart=>재시작 ;; ftpdctl -?=>사용법
tftpd § tftpd [-s 디렉터리] § 단순 파일 전송 서버(inetd 서비스). § -s=>루트 디렉터리 § inetadm | grep tftp=>서비스 보기 ;; svcs tftp/udp6=>서비스 상태
in.telnetd § in.telnetd § telnet 서버(inetd 서비스). § =>옵션 없음 § svcs telnet=>서비스 상태 ;; inetadm | grep telnet=>inetd 목록
in.rlogind § in.rlogind § rlogin 서버. § =>옵션 없음 § svcs login:rlogin=>서비스 상태 ;; inetadm | grep rlogin=>inetd 목록
in.rshd § in.rshd § rsh 서버. § =>옵션 없음 § svcs shell=>서비스 상태 ;; inetadm | grep shell=>inetd 목록
in.rexecd § in.rexecd § rexec 서버. § =>옵션 없음 § svcs rexec=>서비스 상태 ;; inetadm | grep rexec=>inetd 목록
in.talkd § in.talkd § talk 서버. § =>옵션 없음 § svcs talk=>서비스 상태 ;; inetadm | grep talk=>inetd 목록
in.fingerd § in.fingerd § finger 서버. § =>옵션 없음 § svcs finger=>서비스 상태 ;; inetadm | grep finger=>inetd 목록
in.rwhod § in.rwhod § rwho 데몬. § =>옵션 없음 § svcs rwho=>서비스 상태 ;; rwho=>접속자
in.rarpd § in.rarpd [-a] [-d] 장치 § RARP 서버. § -a=>모든 인터페이스 ;; -d=>디버그 § svcs rarp=>서비스 상태 ;; in.rarpd -a=>전체
mysqld § mysqld [--defaults-file=파일] [--user=사용자] § MySQL 서버 데몬. § --defaults-file=>설정 파일 ;; --user=>실행 사용자 ;; --verbose --help=>옵션 목록 § svcs mysql=>서비스 상태 ;; mysqld --version=>버전
mysql § mysql [-h 호스트] [-u 사용자] [-p] [DB] [-e 쿼리] § MySQL 명령줄 클라이언트. § -h=>호스트 ;; -u=>사용자 ;; -p=>암호 입력 ;; -e=>쿼리 실행 § mysql -u root -p=>접속 ;; mysql -e 'select version()'=>쿼리 한 줄
mysqladmin § mysqladmin [-u 사용자] [-p] 명령 § MySQL 서버 관리 도구. § ping=>응답 확인 ;; status=>상태 ;; shutdown=>종료 ;; version=>버전 § mysqladmin ping=>응답 확인 ;; mysqladmin -u root -p status=>상태
mysqldump § mysqldump [-u 사용자] [-p] [--all-databases|DB [표...]] § MySQL 데이터베이스를 SQL 로 내려받는다. § --all-databases=>전체 ;; --single-transaction=>일관된 백업 ;; -r=>출력 파일 § mysqldump -u root -p --all-databases > /tmp/all.sql=>전체 백업 ;; mysqldump -u root -p mydb=>하나
mysqlcheck § mysqlcheck [-u 사용자] [-p] [-c|-r|-o] [DB] § MySQL 표를 검사·복구·최적화한다. § -c=>검사 ;; -r=>복구 ;; -o=>최적화 § mysqlcheck -u root -p -c mydb=>검사 ;; mysqlcheck -u root -p --all-databases=>전체
mysqlshow § mysqlshow [-u 사용자] [-p] [DB [표]] § MySQL 데이터베이스와 표 정보를 본다. § -u=>사용자 § mysqlshow -u root -p=>DB 목록 ;; mysqlshow -u root -p mysql=>표 목록
mysqlimport § mysqlimport [-u 사용자] [-p] DB 파일... § 텍스트 파일을 표로 적재한다. § --local=>클라이언트 파일 ;; --delete=>먼저 비우기 § mysqlimport -u root -p --local mydb /tmp/t.txt=>적재 ;; mysqlimport --help=>도움말
mysqld_safe § mysqld_safe [옵션] § MySQL 서버를 감시하며 실행하는 스크립트. § --defaults-file=>설정 파일 § mysqld_safe=>시작 ;; svcs mysql=>서비스 상태
mysql_secure_installation § mysql_secure_installation § MySQL 초기 보안 설정을 대화형으로 한다. § =>옵션 없음 § mysql_secure_installation=>시작 ;; mysql_secure_installation -?=>사용법
rabbitmqctl § rabbitmqctl [-n 노드] 명령 § RabbitMQ 서버를 관리한다. § status=>상태 ;; list_queues=>큐 목록 ;; stop=>종료 § rabbitmqctl status=>상태 ;; rabbitmqctl list_queues=>큐 목록
rabbitmq-server § rabbitmq-server [-detached] § RabbitMQ 서버를 시작한다. § -detached=>백그라운드 § rabbitmq-server -detached=>시작 ;; svcs rabbitmq=>서비스 상태
rabbitmq-plugins § rabbitmq-plugins list|enable|disable [플러그인] § RabbitMQ 플러그인을 관리한다. § list=>목록 ;; enable=>켜기 ;; disable=>끄기 § rabbitmq-plugins list=>목록 ;; rabbitmq-plugins enable rabbitmq_management=>관리 플러그인
memcached § memcached [-d] [-m MB] [-p 포트] [-u 사용자] § 메모리 캐시 서버. § -m=>메모리 MB ;; -p=>포트 ;; -d=>데몬 § memcached -m 64 -p 11211 -u nobody=>실행 ;; svcs memcached=>서비스 상태
php-fpm § php-fpm [-t] [-y 설정] [--daemonize] § PHP FastCGI 프로세스 관리자. § -t=>설정 검사 ;; -y=>설정 파일 § php-fpm -t=>설정 검사 ;; svcs php-fpm=>서비스 상태
tomcat8 § tomcat8 § Apache Tomcat 8 서비스. SMF 로 관리한다. § =>옵션 없음 § svcs tomcat8=>서비스 상태 ;; svcadm enable tomcat8=>켜기
puppet § puppet 하위명령 [옵션] § Puppet 구성 관리 도구. § agent=>에이전트 ;; apply=>매니페스트 적용 ;; resource=>자원 조회 ;; module=>모듈 관리 § puppet --version=>버전 ;; puppet apply -e 'notice(1)'=>한 줄 적용
facter § facter [-p] [-j] [팩트...] § 시스템 팩트(속성)를 수집해 보인다. § -j=>JSON ;; -p=>Puppet 팩트 포함 § facter os=>OS 팩트 ;; facter -j=>JSON 출력
samba § samba [-D] [-i] § Samba 서버 데몬. § -i=>전면 실행 ;; -D=>데몬 § svcs samba=>서비스 상태 ;; samba --version=>버전
smbd § smbd [-D] [-F] [-s 설정] § Samba 파일 공유 데몬. § -F=>전면 실행 ;; -s=>설정 파일 ;; -D=>데몬 § smbd -b=>빌드 옵션 ;; svcs samba=>서비스 상태
nmbd § nmbd [-D] [-F] § Samba NetBIOS 이름 서버 데몬. § -F=>전면 실행 ;; -D=>데몬 § svcs wins=>서비스 상태 ;; nmbd --version=>버전
winbindd § winbindd [-D] [-F] § Samba winbind 데몬. § -F=>전면 실행 ;; -D=>데몬 § svcs winbind=>서비스 상태 ;; winbindd --version=>버전
samba-tool § samba-tool 하위명령 [옵션] § Samba AD 관리 도구. § domain=>도메인 ;; user=>사용자 ;; dns=>DNS § samba-tool user list=>사용자 목록 ;; samba-tool domain info=>도메인 정보
smbpasswd § smbpasswd [-a|-d|-e|-x] 사용자 § Samba 사용자 암호를 관리한다. § -a=>추가 ;; -d=>비활성 ;; -e=>활성 ;; -x=>삭제 § smbpasswd -a kim=>사용자 추가 ;; smbpasswd -d kim=>비활성
pdbedit § pdbedit [-L|-a|-x|-r] [-u 사용자] § Samba 사용자 DB 를 관리한다. § -L=>목록 ;; -a=>추가 ;; -x=>삭제 ;; -v=>자세히 § pdbedit -L=>목록 ;; pdbedit -Lv kim=>자세히
nmblookup § nmblookup [-A] [-S] 이름 § NetBIOS 이름을 질의한다. § -A=>주소로 조회 ;; -S=>이름 표 § nmblookup -A 192.168.10.30=>주소로 ;; nmblookup filer=>이름으로
smbspool § smbspool 작업 사용자 제목 부수 옵션 [파일] § SMB 프린터로 인쇄한다. § =>옵션 없음 § smbspool -?=>사용법 ;; smbspool=>실행
ntlm_auth § ntlm_auth [--helper-protocol=형식] § NTLM 인증을 돕는 보조 명령. § --username=>사용자 § ntlm_auth --version=>버전 ;; ntlm_auth -?=>사용법
`;
