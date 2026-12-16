// IPS 저장소 도구, SVR4 패키지, SMF 도구, 부트 환경, 설치 서버
export const ipsSmf = String.raw`
## 패키지(IPS)
pkgadd § pkgadd [-nv] [-d 장치] [-a 관리파일] [-R 루트] [패키지...] § SVR4 패키지를 설치한다. IPS 시스템에서도 옛 패키지에 쓴다. § -d=>패키지 위치 ;; -a=>관리 파일 ;; -n=>비대화형 ;; -R=>설치 루트 § pkgadd -d /tmp/pkgs SUNWfoo=>설치 ;; pkgadd -n -d /tmp/pkgs all=>묻지 않고 전부
pkginfo § pkginfo [-lqrx] [-c 범주] [패키지...] § SVR4 패키지 정보를 본다. § -l=>자세히 ;; -x=>확장 형식 ;; -q=>출력 없이 종료 코드만 ;; -c=>범주 § pkginfo=>설치된 SVR4 패키지 ;; pkginfo -l SUNWfoo=>자세히
pkgrm § pkgrm [-nv] [-a 관리파일] [-R 루트] 패키지... § SVR4 패키지를 제거한다. § -n=>비대화형 ;; -R=>루트 ;; -v=>자세히 § pkgrm SUNWfoo=>제거 ;; pkgrm -n SUNWfoo=>묻지 않고
pkgchk § pkgchk [-lnpq] [-a] [-c] [-R 루트] [패키지...] § SVR4 패키지 설치 상태를 검사한다. § -l=>자세히 ;; -a=>속성만 ;; -c=>내용만 ;; -p=>경로 지정 § pkgchk SUNWfoo=>검사 ;; pkgchk -l -p /usr/bin/ls=>파일 정보
pkgadm § pkgadm 하위명령 § SVR4 패키지 서명 인증서와 키 저장소를 관리한다. § addcert=>인증서 추가 ;; removecert=>인증서 삭제 ;; listcert=>인증서 목록 ;; dbstatus=>패키지 DB 상태 § pkgadm listcert=>인증서 목록 ;; pkgadm dbstatus=>DB 형식
pkgask § pkgask [-d 장치] [-R 루트] 응답파일 패키지... § 설치용 응답 파일을 만든다. § -d=>패키지 위치 ;; -R=>루트 § pkgask -d /tmp/pkgs /tmp/resp SUNWfoo=>응답 파일 ;; pkgask -R /a /tmp/resp SUNWfoo=>다른 루트
pkgcond § pkgcond [-nv] 조건 [인자] § 패키지 스크립트가 실행 환경을 판단할 때 쓰는 조건 검사. § -n=>조건 부정 ;; -v=>자세히 § pkgcond is_global_zone=>전역 존 여부 ;; pkgcond is_what=>환경 요약
installf § installf [-c 클래스] 패키지 경로 [종류 [주 부 모드 소유자 그룹]] § 설치 중 패키지에 파일을 추가로 등록한다. § -f=>마무리 § installf SUNWfoo /etc/foo.conf=>파일 등록 ;; installf -f SUNWfoo=>마무리
removef § removef [-f] 패키지 경로... § 설치된 패키지에서 파일을 빼서 등록한다. § -f=>마무리 § removef SUNWfoo /etc/foo.conf=>파일 제외 ;; removef -f SUNWfoo=>마무리
pkgrepo § pkgrepo 하위명령 [-s 저장소] § IPS 저장소를 만들고 관리한다. § create=>저장소 만들기 ;; info=>정보 ;; list=>패키지 목록 ;; refresh=>인덱스 갱신 ;; set=>속성 설정 ;; get=>속성 보기 ;; verify=>검증 § pkgrepo create /export/repo=>저장소 만들기 ;; pkgrepo -s /export/repo refresh=>갱신
pkgsend § pkgsend [-s 저장소] publish [-b 빌드디렉터리] [-d 루트] 매니페스트... § 저장소에 패키지를 게시한다. § publish=>게시 ;; generate=>매니페스트 생성 ;; -s=>저장소 ;; -d=>소스 루트 § pkgsend -s /export/repo publish -d proto app.p5m=>게시 ;; pkgsend generate proto=>매니페스트 생성
pkgrecv § pkgrecv -s 원본 [-d 대상] [-m 방식] [-r] [패키지...] § 저장소에서 패키지를 받아 다른 저장소나 아카이브에 쓴다. § -s=>원본 ;; -d=>대상 ;; -r=>의존 패키지 포함 ;; -n=>시험 § pkgrecv -s http://pkg.oracle.com/solaris/release -d /export/repo -r entire=>받기 ;; pkgrecv -s /export/repo --newest=>최신 목록
pkgdepend § pkgdepend generate|resolve [-md 디렉터리] 매니페스트 § 패키지 의존성을 분석해 매니페스트에 넣는다. § generate=>의존 분석 ;; resolve=>해결 ;; -d=>프로토타입 디렉터리 ;; -m=>매니페스트 지정 § pkgdepend generate -md proto app.p5m=>분석 ;; pkgdepend resolve -m app.p5m.dep=>해결
pkgdiff § pkgdiff [-i 속성] [-o 속성] 매니페스트1 매니페스트2 § 두 패키지 매니페스트의 차이를 보인다. § -i=>무시할 속성 ;; -o=>비교할 속성만 § pkgdiff a.p5m b.p5m=>차이 ;; pkgdiff -i path a.p5m b.p5m=>경로 속성 무시
pkgfmt § pkgfmt [-cdu] [파일...] § 매니페스트를 표준 서식으로 정리한다. § -c=>검사만 ;; -d=>차이 표시 ;; -u=>줄 길이 제한 없이 § pkgfmt app.p5m=>정리 ;; pkgfmt -c app.p5m=>서식 검사
pkglint § pkglint [-c 캐시] [-r 저장소] [-p 정규식] 매니페스트... § 매니페스트와 저장소의 문제를 검사한다. § -c=>캐시 디렉터리 ;; -r=>참조 저장소 ;; -p=>패턴 § pkglint app.p5m=>매니페스트 검사 ;; pkglint -c /tmp/lint -r http://pkg.oracle.com/solaris/release app.p5m=>저장소와 비교
pkgmerge § pkgmerge -s 원본,변종 -d 대상 § 변종(아키텍처)별 저장소를 하나로 합친다. § -s=>원본 저장소 ;; -d=>대상 ;; -n=>시험 § pkgmerge -s arch=sparc,/repo/sparc -s arch=i386,/repo/x86 -d /repo/merged=>병합 ;; pkgmerge -n -s arch=sparc,/repo/sparc -d /repo/m=>시험
pkgmogrify § pkgmogrify [-DvO] [-I 경로] [-P 파일] 매니페스트... § 규칙에 따라 매니페스트를 변환한다. § -D=>매크로 정의 ;; -I=>포함 경로 ;; -O=>출력 파일 § pkgmogrify -DARCH=sparc app.p5m rules=>변환 ;; pkgmogrify -O out.p5m app.p5m rules=>파일로
pkgsign § pkgsign -s 저장소 -k 키 -c 인증서 패키지... § 패키지에 서명한다. § -s=>저장소 ;; -k=>개인키 ;; -c=>인증서 ;; -a=>해시 알고리즘 § pkgsign -s /export/repo -k key.pem -c cert.pem '*'=>모두 서명 ;; pkgsign -s /export/repo -a sha256 -k key.pem -c cert.pem app=>알고리즘 지정
pkgsurf § pkgsurf -s 대상저장소 -r 참조저장소 § 저장소에서 바뀌지 않은 패키지 버전을 참조 저장소 것으로 맞춘다. § -s=>대상 ;; -r=>참조 ;; -n=>시험 § pkgsurf -s /export/dev -r /export/ref=>정리 ;; pkgsurf -n -s /export/dev -r /export/ref=>시험
pkg.depotd § pkg.depotd [-d 저장소] [-p 포트] [--readonly] § IPS 저장소 서버 데몬. § -d=>저장소 디렉터리 ;; -p=>포트 ;; --readonly=>읽기 전용 § svcs pkg/server=>서비스 상태 ;; svccfg -s pkg/server listprop pkg=>설정
pkg.depot-config § pkg.depot-config -S|-c 저장소... § 저장소 서버(depot)용 Apache 설정을 만든다. § -c=>설정 디렉터리 ;; -S=>서비스 설정 § svcs pkg/depot=>서비스 상태 ;; pkg.depot-config -?=>사용법
pkg.sysrepo § pkg.sysrepo -c 캐시 -l 로그 -p 포트 § 시스템 저장소(프록시)를 설정한다. § -c=>캐시 ;; -l=>로그 ;; -p=>포트 § svcs pkg/system-repository=>서비스 상태 ;; pkg.sysrepo -?=>사용법
## 패키지(IPS) | 8
installadm § installadm create-service|create-client|create-manifest|list|delete-service ... § 자동 설치(AI) 서버를 관리한다. § create-service=>설치 서비스 만들기 ;; create-client=>클라이언트 등록 ;; create-manifest=>매니페스트 추가 ;; list=>목록 ;; delete-service=>서비스 삭제 § installadm list=>서비스 목록 ;; installadm create-service -n s11-sparc -a sparc=>서비스 만들기
archiveadm § archiveadm create|info|list|deploy 옵션 § 유니파이드 아카이브(시스템 이미지)를 만들고 확인한다. § create=>아카이브 만들기 ;; info=>정보 ;; list=>목록 ;; -z=>존 지정 § archiveadm create /export/ua/sys.uar=>아카이브 만들기 ;; archiveadm info /export/ua/sys.uar=>정보
aimanifest § aimanifest load|add|set|get|delete [옵션] § AI 매니페스트를 스크립트로 편집한다. § load=>불러오기 ;; add=>요소 추가 ;; set=>값 변경 ;; get=>값 읽기 ;; delete=>삭제 § aimanifest load /tmp/ai.xml=>불러오기 ;; aimanifest get /auto_install/ai_instance=>값 읽기
ai-wizard § ai-wizard § 자동 설치 구성 마법사(AI 서버 도구). § =>옵션 없음 § ai-wizard=>시작 ;; ai-wizard -?=>사용법
distro_const § distro_const build 매니페스트 § 배포 이미지(ISO)를 만든다. § build=>빌드 ;; -p=>빌드 단계 지정 ;; -l=>단계 목록 § distro_const build /tmp/ai_image.xml=>빌드 ;; distro_const build -l /tmp/ai_image.xml=>단계 목록
## 서비스(SMF) | 8
svc.startd § svc.startd § SMF 마스터 재시작 데몬. 서비스를 시작하고 감시한다. § =>옵션 없음 § svcs -p svc:/system/svc/restarter:default=>데몬 확인 ;; ps -ef | grep svc.startd=>프로세스
svc.configd § svc.configd § SMF 설정 저장소 데몬. § =>옵션 없음 § svcs -p svc:/system/svc/repository=>데몬 확인 ;; ps -ef | grep svc.configd=>프로세스
svc.periodicd § svc.periodicd § 주기 실행 서비스를 처리하는 SMF 데몬. § =>옵션 없음 § svcs -p svc:/system/svc/periodicd=>데몬 확인 ;; ps -ef | grep periodicd=>프로세스
svc.zones § svc.zones § 존 안에서 SMF 와 존 관리 서비스를 잇는 데몬. § =>옵션 없음 § ps -ef | grep svc.zones=>프로세스 ;; svcs -a | grep zones=>존 서비스
inetd § inetd [-s] [-t] § 인터넷 서비스 데몬. SMF 로 관리하며 inetadm 으로 설정한다. § -s=>단독 실행 ;; -t=>추적 § svcs inetd=>서비스 상태 ;; inetadm=>inetd 서비스 목록
inetconv § inetconv [-n] [-f] [-o 디렉터리] [-i 파일] § inetd.conf 를 SMF 매니페스트로 바꾼다. § -n=>변환하지 않고 확인만 ;; -i=>변환할 파일 ;; -o=>출력 디렉터리 § inetconv -n -i /etc/inet/inetd.conf=>변환 시험 ;; inetconv -i /etc/inet/inetd.conf=>변환
syseventd § syseventd § 커널 이벤트를 받아 처리하는 데몬. § =>옵션 없음 § svcs sysevent=>서비스 상태 ;; ps -ef | grep syseventd=>프로세스
syseventadm § syseventadm add|remove|list [옵션] § 시스템 이벤트 처리기를 등록·삭제·조회한다. § add=>등록 ;; remove=>삭제 ;; list=>목록 § syseventadm list=>등록 목록 ;; syseventadm add -c EC_dev_add -s ESC_disk -- /usr/local/bin/h.sh=>등록
syseventconfd § syseventconfd § 시스템 이벤트 처리기를 실행하는 데몬. § =>옵션 없음 § ps -ef | grep syseventconfd=>프로세스 ;; svcs sysevent=>서비스 상태
svcbundle § svcbundle -s service-name=이름 [-s 키=값...] [-o 파일] § SMF 매니페스트를 간단한 선언으로 만든다. § -s=>속성 지정 ;; -o=>출력 파일 ;; -i=>설치 위치 § svcbundle -s service-name=site/hello -s start-method=/usr/bin/true=>매니페스트 만들기 ;; svcbundle -o /tmp/h.xml -s service-name=site/hello -s start-method=/usr/bin/true=>파일로
## 서비스(SMF)
svcs § svcs [-aHpvVZ] [-l|-x|-d|-D] [-o 열,...] [-R] [서비스...] § 서비스 상태를 본다. § -a=>비활성 포함 ;; -x=>문제 설명 ;; -l=>자세히 ;; -d=>의존하는 서비스 ;; -D=>이 서비스에 의존하는 서비스 ;; -o=>열 지정 § svcs -o fmri,state=>열 지정 ;; svcs -d ssh=>의존하는 서비스
## 부트 환경
beadm § beadm list|create|activate|destroy|rename|mount|unmount|snapshot|describe [옵션] § 부트 환경(BE)을 관리한다. § list [-a|-d|-s|-H]=>목록 ;; create [-e 원본] 이름=>만들기 ;; activate=>다음 부팅 지정 ;; destroy [-F]=>삭제 ;; rename=>이름 변경 ;; mount/unmount=>마운트 ;; describe=>설명 § beadm list -a=>전체 ;; beadm create -e solaris backup=>복제
## 부트 환경 | 8
bootadm § bootadm list-menu|set-menu|update-archive|install-bootloader|generate-menu [옵션] § 부트 메뉴와 부트 아카이브를 관리한다. § list-menu=>메뉴 보기 ;; set-menu=>메뉴 설정 ;; update-archive=>아카이브 갱신 ;; install-bootloader=>부트로더 설치 § bootadm list-menu=>부트 메뉴 ;; bootadm update-archive=>아카이브 갱신
`;
