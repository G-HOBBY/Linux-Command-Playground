// 감사, 암호화, Kerberos, 이름 서비스(LDAP, NIS), 규정 준수
export const secur = String.raw`
## 감사·암호 | 8
audit § audit [-nst] § 감사 데몬(auditd)을 제어한다. § -n=>새 감사 파일로 전환 ;; -s=>감사 서비스 재설정 ;; -t=>감사 종료 § audit -n=>새 파일로 ;; audit -s=>설정 반영
auditd § auditd § 감사 기록을 파일에 쓰는 데몬(svc:/system/auditd). § =>옵션 없음 § svcs auditd=>서비스 상태 ;; auditconfig -getcond=>감사 상태
auditconfig § auditconfig -getpolicy|-setpolicy|-getflags|-setflags|-getcond|-setcond|-lsevent|-lsclass|-getplugin|-setplugin § 감사 설정을 보고 바꾼다. § -getpolicy=>정책 보기 ;; -setpolicy=>정책 설정 ;; -getflags=>사전 선택 클래스 ;; -getcond=>감사 상태 ;; -lsevent=>이벤트 목록 ;; -lsclass=>클래스 목록 § auditconfig -getpolicy=>정책 ;; auditconfig -getflags=>플래그
auditreduce § auditreduce [-abcdegjlmoruv 옵션] [파일...] § 감사 기록을 조건으로 걸러 합친다. § -u=>사용자 ;; -c=>클래스 ;; -a=>이 날짜 이후 ;; -b=>이 날짜 이전 ;; -d=>날짜 § auditreduce -u root=>root 기록 ;; auditreduce -c lo=>로그인 클래스
auditrecord § auditrecord [-d] [-a|-c 클래스|-e 이벤트|-i ID] § 감사 이벤트 형식을 설명한다. § -a=>전체 ;; -c=>클래스 ;; -e=>이벤트 ;; -d=>상세 § auditrecord -c lo=>로그인 이벤트 ;; auditrecord -e AUE_login=>login 이벤트
auditstat § auditstat [-c 횟수] [-h 줄수] [-i 간격] [-n] [-v] § 커널 감사 통계. § -i=>간격 ;; -c=>횟수 ;; -v=>자세히 § auditstat=>통계 ;; auditstat -i 5 -c 3=>5초 간격
audit_warn § audit_warn 인자 § 감사 시스템 경고를 처리하는 스크립트. 관리자에게 메일을 보낸다. § =>옵션 없음 § cat /etc/security/audit_warn=>스크립트 보기 ;; audit_warn soft /var/audit=>시험
praudit § praudit [-lrsx] [-d 구분자] [파일...] § 이진 감사 기록을 읽을 수 있는 형태로 바꾼다. § -l=>한 줄에 하나 ;; -r=>원본 숫자 ;; -s=>짧게 ;; -x=>XML § praudit -l /var/audit/20261216.not_terminated.solaris=>한 줄씩 ;; auditreduce -u root | praudit=>root 기록
bart § bart create|compare [-r 루트] [-p 규칙] § 파일 매니페스트를 만들고 비교해 변경을 찾는다. § create=>매니페스트 생성 ;; compare=>비교 ;; -r=>루트 ;; -R=>기준 디렉터리 § bart create -R /etc > /tmp/etc.m=>매니페스트 만들기 ;; bart compare /tmp/etc.m /tmp/etc2.m=>비교
cryptoadm § cryptoadm list|enable|disable|install|uninstall|start|stop [옵션] § 암호화 프레임워크 제공자와 메커니즘을 관리한다. § list=>목록 ;; list -m=>메커니즘 ;; list -p=>정책 ;; disable=>끄기 ;; enable=>켜기 § cryptoadm list=>제공자 ;; cryptoadm list -m=>메커니즘
kcfd § kcfd § 커널 암호화 프레임워크 데몬. § =>옵션 없음 § svcs cryptosvc=>서비스 상태 ;; cryptoadm list=>제공자
tpmadm § tpmadm status|init|clear|auth [옵션] § TPM(신뢰 플랫폼 모듈)을 관리한다. § status=>상태 ;; init=>초기화 ;; clear=>소유권 해제 § tpmadm status=>상태 ;; tpmadm init=>초기화
tcsd § tcsd § TPM 서비스 데몬. § =>옵션 없음 § svcs tcsd=>서비스 상태 ;; tpmadm status=>TPM 상태
sxadm § sxadm info|exec|enable|disable [-p 프로세스] § 보안 확장(ASLR, NXHEAP 등) 상태를 보고 설정한다. § info=>상태 ;; exec=>확장 지정해 실행 ;; enable/disable=>전역 설정 § sxadm info=>상태 ;; sxadm exec -s aslr=enable /usr/bin/ls=>ASLR 켜고 실행
compliance § compliance assess|list|report|delete [옵션] § 보안 규정(벤치마크) 준수 여부를 점검하고 보고서를 만든다. § assess=>평가 실행 ;; list=>결과 목록 ;; report=>보고서 ;; delete=>결과 삭제 ;; -b=>벤치마크 § compliance assess -b solaris=>평가 ;; compliance list=>결과 목록
compliance-tailor § compliance-tailor [옵션] § 규정 준수 벤치마크를 조직에 맞게 조정한다. § -l=>목록 § compliance-tailor -l=>목록 ;; compliance-tailor -?=>사용법
compliance-roster § compliance-roster [옵션] § 규정 준수 평가 대상 호스트 명단을 관리한다. § =>옵션 없음 § compliance-roster -?=>사용법 ;; compliance-roster list=>목록
oscap § oscap [모듈] [하위명령] [옵션] § OpenSCAP 평가 도구. § xccdf eval=>평가 ;; oval eval=>OVAL ;; info=>문서 정보 § oscap info /usr/share/openscap/s.xml=>문서 정보 ;; oscap xccdf eval --profile standard s.xml=>평가
oscap-ssh § oscap-ssh 사용자@호스트 포트 하위명령 § ssh 로 원격 호스트를 평가한다. § =>옵션 없음 § oscap-ssh root@host 22 xccdf eval s.xml=>원격 평가 ;; oscap-ssh -?=>사용법
## 감사·암호
encrypt § encrypt -a 알고리즘 [-k 키파일] [-i 입력] [-o 출력] § 파일을 암호화한다. § -a=>알고리즘 ;; -k=>키 파일 ;; -l=>목록 ;; -i=>입력 ;; -o=>출력 § encrypt -a aes -k /tmp/key -i /tmp/a -o /tmp/a.enc=>암호화 ;; encrypt -l=>알고리즘 목록
decrypt § decrypt -a 알고리즘 [-k 키파일] [-i 입력] [-o 출력] § 암호화한 파일을 푼다. § -a=>알고리즘 ;; -k=>키 파일 ;; -l=>목록 § decrypt -a aes -k /tmp/key -i /tmp/a.enc -o /tmp/a=>복호화 ;; decrypt -l=>알고리즘 목록
mac § mac -a 알고리즘 [-k 키파일] 파일... § 메시지 인증 코드를 계산한다. § -a=>알고리즘 ;; -k=>키 파일 ;; -l=>목록 § mac -a sha256_hmac -k /tmp/key /etc/hosts=>MAC ;; mac -l=>목록
elfsign § elfsign sign|verify|list [-k 키] [-c 인증서] [-e 파일] § ELF 바이너리에 서명하고 검증한다. § sign=>서명 ;; verify=>검증 ;; list=>서명 정보 § elfsign verify -e /usr/bin/ls=>검증 ;; elfsign list -f signer -e /usr/bin/ls=>서명자
pktool § pktool list|gencert|genkeypair|gencsr|import|export|sign|verify [옵션] § PKI 키와 인증서를 다룬다. § list=>목록 ;; gencert=>인증서 생성 ;; genkeypair=>키 쌍 생성 ;; gencsr=>CSR 생성 ;; import=>가져오기 § pktool list=>목록 ;; pktool genkeypair keystore=file outkey=/tmp/k.pem=>키 쌍
kmfcfg § kmfcfg list|create|modify|delete [옵션] § KMF 정책 데이터베이스를 관리한다. § list=>목록 ;; create=>정책 만들기 § kmfcfg list=>정책 목록 ;; kmfcfg list policy=default=>기본 정책
openssl § openssl 명령 [옵션] § OpenSSL 도구. § version=>버전 ;; x509=>인증서 처리 ;; req=>CSR ;; s_client=>TLS 클라이언트 ;; genrsa=>RSA 키 § openssl version=>버전 ;; openssl x509 -in /tmp/c.pem -noout -text=>인증서 보기
gpg2 § gpg2 [옵션] 명령 § GnuPG 암호화·서명 도구. § --list-keys=>공개 키 목록 ;; --gen-key=>키 만들기 ;; --encrypt=>암호화 ;; --verify=>서명 검증 § gpg2 --list-keys=>키 목록 ;; gpg2 --version=>버전
gpgconf § gpgconf [--list-components|--list-options 구성요소] § GnuPG 구성 요소와 옵션을 본다. § --list-components=>구성 요소 목록 ;; --kill=>데몬 종료 § gpgconf --list-components=>구성 요소 ;; gpgconf --kill gpg-agent=>에이전트 종료
gpg-agent § gpg-agent [--daemon] § GnuPG 개인 키 에이전트. § --daemon=>데몬 실행 § gpg-agent --daemon=>시작 ;; gpgconf --kill gpg-agent=>종료
ppriv § ppriv [-De] [-s 집합=권한] [-l [-v]] [pid|명령] § 프로세스 권한을 본다·바꾼다. § -l=>시스템 권한 목록 ;; -v=>자세히 ;; -D=>디버그 ;; -s=>집합 설정 § ppriv $$=>현재 쉘 권한 ;; ppriv -l=>권한 목록
## 인증·이름 서비스
kinit § kinit [-ARV] [-l 수명] [-r 갱신] [-f] [-p] [-k [-t 키탭]] [주체] § Kerberos 티켓을 얻는다. § -k=>키탭 사용 ;; -t=>키탭 파일 ;; -l=>유효 시간 ;; -R=>갱신 ;; -f=>전달 가능 § kinit kim@EXAMPLE.COM=>티켓 받기 ;; kinit -k -t /etc/krb5/krb5.keytab host/solaris=>키탭으로
klist § klist [-efk] [-t] [-c 캐시] § Kerberos 티켓 캐시나 키탭을 본다. § -e=>암호화 유형 ;; -f=>플래그 ;; -k=>키탭 ;; -t=>키탭 시각 § klist=>티켓 목록 ;; klist -k=>키탭 목록
kdestroy § kdestroy [-q] [-c 캐시] § Kerberos 티켓 캐시를 지운다. § -q=>조용히 ;; -c=>캐시 지정 § kdestroy=>삭제 ;; kdestroy -q=>조용히
kpasswd § kpasswd [주체] § Kerberos 암호를 바꾼다. § =>옵션 없음 § kpasswd=>암호 변경 ;; kpasswd kim@EXAMPLE.COM=>주체 지정
kswitch § kswitch -c 캐시|-p 주체 § 현재 Kerberos 캐시를 바꾼다. § -c=>캐시 ;; -p=>주체 § kswitch -p kim@EXAMPLE.COM=>주체 전환 ;; kswitch -c FILE:/tmp/krb5cc_100=>캐시 전환
kvno § kvno [-ek] [-q] 서비스주체... § 서비스 주체의 키 버전 번호를 알린다. § -e=>암호화 유형 ;; -k=>키탭 § kvno host/solaris@EXAMPLE.COM=>키 버전 ;; kvno -q host/solaris@EXAMPLE.COM=>조용히
kadmin § kadmin [-p 주체] [-q 명령] § Kerberos 관리 도구(원격). § -p=>관리 주체 ;; -q=>명령 한 번 실행 § kadmin -p admin/admin -q listprincs=>주체 목록 ;; kadmin -q "getprinc kim"=>주체 정보
kadmin.local § kadmin.local [-q 명령] § KDC 에서 로컬로 쓰는 Kerberos 관리 도구. § -q=>명령 한 번 실행 § kadmin.local -q listprincs=>주체 목록 ;; kadmin.local -q "addprinc kim"=>주체 추가
kadmind § kadmind § Kerberos 관리 서버 데몬. § =>옵션 없음 § svcs security/kadmin=>서비스 상태 ;; ps -ef | grep kadmind=>프로세스
krb5kdc § krb5kdc § Kerberos 키 배포 센터 데몬. § =>옵션 없음 § svcs security/krb5kdc=>서비스 상태 ;; ps -ef | grep krb5kdc=>프로세스
kdb5_util § kdb5_util create|destroy|dump|load|stash|list_mkeys [옵션] § Kerberos 데이터베이스를 관리한다. § create=>생성 ;; dump=>덤프 ;; load=>적재 ;; stash=>마스터 키 저장 § kdb5_util create -s=>DB 만들기 ;; kdb5_util dump /tmp/kdc.dump=>덤프
kdb5_ldap_util § kdb5_ldap_util [옵션] 명령 § LDAP 에 Kerberos 데이터를 저장할 때 쓰는 관리 도구. § create=>영역 생성 ;; view=>영역 보기 ;; destroy=>삭제 § kdb5_ldap_util -D cn=admin view=>영역 보기 ;; kdb5_ldap_util -?=>사용법
kprop § kprop [-r 영역] [-f 파일] [-d] 슬레이브 § Kerberos DB 를 슬레이브 KDC 로 전파한다. § -r=>영역 ;; -f=>덤프 파일 ;; -d=>디버그 § kprop -f /var/krb5/slave_datatrans kdc2=>전파 ;; kprop -d kdc2=>디버그
kpropd § kpropd [-d] [-r 영역] § 슬레이브 KDC 에서 전파를 받는 데몬. § -d=>디버그 ;; -S=>독립 실행 § svcs security/krb5_prop=>서비스 상태 ;; ps -ef | grep kpropd=>프로세스
kproplog § kproplog [-h|-e 수|-R] § KDC 갱신 로그를 본다. § -h=>헤더 ;; -e=>항목 수 § kproplog -h=>헤더 ;; kproplog -e 5=>5개
ktutil § ktutil § Kerberos 키탭을 대화형으로 편집한다. § =>옵션 없음 § ktutil=>시작 ;; ktutil -?=>사용법
k5srvutil § k5srvutil list|change|delete|get [-f 키탭] § 키탭 항목을 관리한다. § list=>목록 ;; change=>키 갱신 ;; delete=>삭제 § k5srvutil list=>목록 ;; k5srvutil change=>갱신
kclient § kclient [-n 영역] [-k KDC] [-p 프로파일] § 시스템을 Kerberos 클라이언트로 설정한다. § -n=>영역 ;; -k=>KDC 호스트 ;; -p=>프로파일 § kclient -n EXAMPLE.COM -k kdc.example.com=>설정 ;; kclient -p /tmp/kc.profile=>프로파일로
kdcmgr § kdcmgr create|destroy|status [옵션] § 마스터 KDC 를 자동으로 구성한다. § create=>구성 ;; destroy=>해제 ;; status=>상태 § kdcmgr status=>상태 ;; kdcmgr create master=>마스터 구성
ldapclient § ldapclient init|manual|list|uninit [옵션] § LDAP 클라이언트를 설정한다. § init=>서버에서 프로파일 받기 ;; manual=>직접 설정 ;; list=>현재 설정 ;; uninit=>해제 § ldapclient list=>설정 ;; ldapclient init -a profileName=default 192.168.10.30=>초기화
ldaplist § ldaplist [-dlv] [-h 호스트] [컨테이너 [키]] § LDAP 이름 서비스 컨테이너를 본다. § -l=>모든 속성 ;; -d=>DN 만 ;; -v=>자세히 § ldaplist passwd=>passwd 컨테이너 ;; ldaplist -l hosts=>hosts 자세히
ldapaddent § ldapaddent [-cdpv] [-a 인증] [-D DN] [-f 파일] 데이터베이스 § 파일 내용을 LDAP 이름 서비스에 넣는다. § -f=>입력 파일 ;; -d=>덤프 ;; -c=>컨테이너 만들기 § ldapaddent -d passwd=>내려받기 ;; ldapaddent -f /etc/hosts hosts=>적재
ldap_cachemgr § ldap_cachemgr [-g] [-l 수준] § LDAP 클라이언트 캐시 데몬. § -g=>통계 ;; -l=>로그 수준 § ldap_cachemgr -g=>통계 ;; svcs ldap/client=>서비스 상태
ldapsearch § ldapsearch [-h 호스트] [-b 기준DN] [-D 바인드DN] [-w 암호] [-s 범위] [필터] [속성...] § LDAP 디렉터리를 검색한다. § -h=>서버 ;; -b=>검색 기준 ;; -D=>바인드 DN ;; -s=>범위(base, one, sub) § ldapsearch -h ldap1 -b dc=example,dc=com uid=kim=>사용자 검색 ;; ldapsearch -x -b "" -s base=>루트 DSE
ldapmodify § ldapmodify [-h 호스트] [-D DN] [-w 암호] [-f 파일] § LDAP 항목을 수정한다. § -f=>LDIF 파일 ;; -a=>추가 § ldapmodify -h ldap1 -D cn=admin -f /tmp/m.ldif=>수정 ;; ldapmodify -a -f /tmp/add.ldif=>추가
ldapdelete § ldapdelete [-h 호스트] [-D DN] [-w 암호] DN... § LDAP 항목을 지운다. § -D=>바인드 DN § ldapdelete -h ldap1 -D cn=admin uid=kim,ou=people,dc=example,dc=com=>삭제 ;; ldapdelete -?=>사용법
ldappasswd § ldappasswd [-h 호스트] [-D DN] [-s 새암호] [DN] § LDAP 사용자 암호를 바꾼다. § -s=>새 암호 ;; -D=>바인드 DN § ldappasswd -h ldap1 -D cn=admin -s new uid=kim,dc=example,dc=com=>암호 변경 ;; ldappasswd -?=>사용법
ldapwhoami § ldapwhoami [-h 호스트] [-D DN] [-w 암호] § 현재 LDAP 인증 신원을 본다. § -D=>바인드 DN § ldapwhoami -h ldap1=>신원 ;; ldapwhoami -D cn=admin -w pw=>인증
ldapcompare § ldapcompare [-h 호스트] DN 속성:값 § 항목의 속성 값이 같은지 확인한다. § =>옵션 없음 § ldapcompare -h ldap1 uid=kim,dc=example,dc=com cn:Kim=>비교 ;; ldapcompare -?=>사용법
ldapmodrdn § ldapmodrdn [-h 호스트] [-r] DN 새RDN § 항목의 RDN 이름을 바꾼다. § -r=>이전 값 삭제 § ldapmodrdn -r uid=kim,dc=example,dc=com uid=kim2=>이름 변경 ;; ldapmodrdn -?=>사용법
ldapexop § ldapexop [-h 호스트] 연산 § LDAP 확장 연산을 실행한다. § =>옵션 없음 § ldapexop -h ldap1 whoami=>whoami ;; ldapexop -?=>사용법
ldapurl § ldapurl [-h 호스트] [-b 기준] § LDAP URL 을 만들거나 분해한다. § -h=>호스트 ;; -b=>기준 DN § ldapurl -h ldap1 -b dc=example,dc=com=>URL 만들기 ;; ldapurl -H ldap://ldap1/dc=example=>분해
idsconfig § idsconfig [-v] [-i 파일] [-j 암호파일] § Oracle Directory Server 를 LDAP 이름 서비스용으로 설정한다. § -v=>자세히 ;; -i=>설정 파일 § idsconfig=>대화형 ;; idsconfig -v=>자세히
ldapservercfg § ldapservercfg [옵션] § LDAP 서버 설정을 돕는 보조 명령. § =>옵션 없음 § ldapservercfg -?=>사용법 ;; ldapservercfg=>도움말
slapd § slapd [-d 수준] [-f 설정] [-h URL] § OpenLDAP 서버 데몬. § -f=>설정 파일 ;; -h=>수신 URL ;; -d=>디버그 § svcs ldap/server=>서비스 상태 ;; slapd -V=>버전
slapadd § slapadd [-b 접미사] [-f 설정] [-l LDIF] § LDIF 파일을 서버 DB 에 넣는다. § -l=>LDIF 파일 ;; -b=>접미사 § slapadd -l /tmp/data.ldif=>적재 ;; slapadd -n 1 -l /tmp/data.ldif=>1번 DB
slapcat § slapcat [-b 접미사] [-l 출력] § 서버 DB 를 LDIF 로 내려받는다. § -l=>출력 파일 ;; -b=>접미사 § slapcat -l /tmp/out.ldif=>덤프 ;; slapcat -n 1=>1번 DB
slapindex § slapindex [-b 접미사] [-f 설정] § 서버 인덱스를 다시 만든다. § -b=>접미사 § slapindex=>인덱스 ;; slapindex -n 1=>1번 DB
slappasswd § slappasswd [-h 방식] [-s 암호] § 암호 해시를 만든다. § -h=>해시 방식 ;; -s=>암호 § slappasswd -s secret=>해시 출력 ;; slappasswd -h {SSHA} -s secret=>SSHA
slaptest § slaptest [-f 설정] [-u] § slapd 설정을 검사한다. § -f=>설정 파일 ;; -u=>오류가 있어도 계속 § slaptest -f /etc/openldap/slapd.conf=>설정 검사 ;; slaptest -u=>계속
slapacl § slapacl [-b DN] [-D 바인드DN] § slapd ACL 을 시험한다. § -b=>대상 DN ;; -D=>바인드 DN § slapacl -b dc=example,dc=com=>시험 ;; slapacl -?=>사용법
slapauth § slapauth [-U 사용자] § authz 매핑을 시험한다. § -U=>사용자 ID § slapauth -U kim=>매핑 ;; slapauth -?=>사용법
slapdn § slapdn [-N|-P] DN § DN 이 문법에 맞는지 검사한다. § -N=>정규화 ;; -P=>보기 좋게 § slapdn uid=kim,dc=example=>검사 ;; slapdn -N uid=Kim=>정규화
slapschema § slapschema [-b 접미사] § 서버 DB 가 스키마에 맞는지 검사한다. § -b=>접미사 § slapschema=>검사 ;; slapschema -n 1=>1번 DB
nscd § nscd [-g] [-i 캐시] [-e 캐시,예/아니오] § 이름 서비스 캐시 데몬. § -g=>통계 ;; -i=>캐시 비우기 ;; -e=>캐시 켜고 끄기 § nscd -g=>통계 ;; nscd -i hosts=>hosts 캐시 비우기
nscfg § nscfg import|export|unconfig|... [옵션] § 이름 서비스 설정을 SMF 저장소로 옮기고 다룬다. § import=>가져오기 ;; export=>내보내기 ;; unconfig=>해제 § nscfg import svc:/system/name-service/switch:default=>가져오기 ;; nscfg export svc:/system/name-service/switch:default=>내보내기
idmap § idmap list|add|remove|show|dump|flush|get-namemap|set-namemap [옵션] § 윈도우 SID 와 유닉스 UID/GID 의 매핑을 관리한다. § list=>목록 ;; add=>규칙 추가 ;; show=>조회 ;; dump=>덤프 § idmap list=>규칙 목록 ;; idmap show -c winuser:kim@example.com=>매핑 조회
idmapd § idmapd § ID 매핑 데몬. § =>옵션 없음 § svcs idmap=>서비스 상태 ;; idmap list=>규칙
ypbind § ypbind [-broadcast] [-ypset|-ypsetme] § NIS 서버에 바인딩하는 데몬. § -broadcast=>브로드캐스트로 찾기 § svcs nis/client=>서비스 상태 ;; ypwhich=>바인딩된 서버
ypwhich § ypwhich [-d 도메인] [-m [맵]] [호스트] § 바인딩된 NIS 서버나 맵 마스터를 보인다. § -m=>맵 마스터 § ypwhich=>서버 ;; ypwhich -m passwd=>맵 마스터
ypcat § ypcat [-kt] [-d 도메인] 맵 § NIS 맵 전체를 출력한다. § -k=>키도 ;; -t=>별칭 변환 안 함 § ypcat passwd=>passwd 맵 ;; ypcat -k hosts=>키 포함
ypmatch § ypmatch [-kt] [-d 도메인] 키... 맵 § NIS 맵에서 키로 값을 찾는다. § -k=>키도 § ypmatch kim passwd=>kim 찾기 ;; ypmatch -k kim passwd=>키 포함
yppasswd § yppasswd [-e|-g|-s] [사용자] § NIS 암호나 쉘을 바꾼다. § -e=>쉘 ;; -g=>GECOS ;; -s=>쉘 § yppasswd=>암호 변경 ;; yppasswd -s kim=>쉘 변경
ypinit § ypinit -m|-s 마스터|-c § NIS 서버나 클라이언트를 초기화한다. § -m=>마스터 ;; -s=>슬레이브 ;; -c=>클라이언트 § ypinit -m=>마스터 만들기 ;; ypinit -c=>클라이언트 설정
ypmake § ypmake § NIS 맵을 새로 만든다. § =>옵션 없음 § cd /var/yp; make=>맵 갱신 ;; ypmake=>실행
yppoll § yppoll [-h 호스트] [-d 도메인] 맵 § NIS 맵의 순서 번호를 확인한다. § -h=>호스트 ;; -d=>도메인 § yppoll passwd=>순서 번호 ;; yppoll -h nis1 hosts=>호스트 지정
yppush § yppush [-d 도메인] [-v] 맵 § 슬레이브 서버에 NIS 맵을 밀어 넣는다. § -v=>자세히 § yppush passwd=>밀어 넣기 ;; yppush -v hosts=>자세히
ypserv § ypserv [-d] § NIS 서버 데몬. § -d=>DNS 사용 § svcs nis/server=>서비스 상태 ;; ypwhich=>서버 확인
ypset § ypset [-h 호스트] [-d 도메인] 서버 § ypbind 가 쓸 서버를 지정한다. § -d=>도메인 § ypset nis1=>서버 지정 ;; ypset -d example nis1=>도메인 지정
ypxfr § ypxfr [-f] [-h 호스트] [-d 도메인] [-s 도메인] 맵 § NIS 맵을 마스터에서 받아 온다. § -f=>강제 ;; -h=>호스트 § ypxfr passwd=>맵 받기 ;; ypxfr -f hosts=>강제
rpc.yppasswdd § rpc.yppasswdd [-D 디렉터리] [-m] § NIS 암호 변경 요청을 처리하는 데몬. § -D=>디렉터리 ;; -m=>맵 갱신 § svcs nis/passwd=>서비스 상태 ;; ps -ef | grep yppasswdd=>프로세스
keyserv § keyserv [-d] [-n] § 보안 RPC 키 서버 데몬. § -d=>기본 키 허용 ;; -n=>암호 묻지 않음 § svcs rpc/keyserv=>서비스 상태 ;; keylogin=>키 등록
keylogin § keylogin [-r] § 보안 RPC 개인 키를 키 서버에 복호화해 맡긴다. § -r=>root 키 § keylogin=>로그인 ;; keylogin -r=>root 용
keylogout § keylogout [-f] § 키 서버에서 개인 키를 지운다. § -f=>모두 § keylogout=>로그아웃 ;; keylogout -f=>강제
chkey § chkey [-p] [-s 소스] [-u 사용자] § 보안 RPC 키 쌍을 바꾼다. § -p=>암호 다시 입력 ;; -s=>이름 서비스 § chkey=>키 변경 ;; chkey -p=>암호 변경
newkey § newkey -h 호스트|-u 사용자 [-s 소스] § 호스트나 사용자의 보안 RPC 키 쌍을 만든다. § -h=>호스트 ;; -u=>사용자 § newkey -u kim=>사용자 키 ;; newkey -h host1=>호스트 키
`;
