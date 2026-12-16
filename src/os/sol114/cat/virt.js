// 존, 커널 존, Oracle VM Server for SPARC(LDoms), 자원 풀, 프로젝트
export const virt = String.raw`
## 존(Zones) | 8
zonestat § zonestat [-r 자원] [-n 이름] [-T u|d] [-x] [-q] [-R 고급] [간격 [기간 [보고간격]]] § 존별 CPU·메모리·네트워크 사용량을 본다. § -r=>자원(cpu, memory, network) ;; -n=>존 이름 ;; -x=>확장 ;; -q=>요약만 § zonestat 1 3=>1초 간격 3회 ;; zonestat -r memory 1 1=>메모리
zonestatd § zonestatd § zonestat 이 쓰는 자원 통계 수집 데몬. § =>옵션 없음 § svcs zonestat=>서비스 상태 ;; zonestat 1 1=>통계 보기
zoneadmd § zoneadmd -z 존 § 존의 가상 플랫폼(콘솔, 마운트)을 관리하는 존별 데몬. 직접 실행하지 않는다. § -z=>존 이름 § ps -ef | grep zoneadmd=>프로세스 ;; zoneadm list -cv=>존 목록
zonep2vchk § zonep2vchk [-b] [-c] [-s 경로] [-T 대상버전] § 물리 시스템을 존으로 옮기기 전에 문제를 점검한다. § -b=>기본 검사 ;; -s=>정적 검사 ;; -c=>zonecfg 템플릿 출력 § zonep2vchk -b=>기본 검사 ;; zonep2vchk -c=>구성 템플릿
txzonemgr § txzonemgr § Trusted Extensions 존 관리 메뉴. § =>옵션 없음 § txzonemgr=>시작 ;; txzonemgr -?=>사용법
## 존(Zones)
zoneadm § zoneadm [-z 존] list|install|ready|boot|halt|reboot|shutdown|uninstall|clone|attach|detach|move|verify|mark|rename|suspend|resume|apply [옵션] § 존의 상태를 다룬다. § list [-cipv]=>목록 ;; install=>설치 ;; boot=>부팅 ;; shutdown=>정상 종료 ;; halt=>정지 ;; reboot=>재부팅 ;; clone=>복제 ;; attach/detach=>붙이기·떼기 ;; suspend/resume=>커널 존 일시 정지·재개 ;; uninstall=>제거 § zoneadm list -iv=>설치된 존 ;; zoneadm -z zone1 shutdown=>정상 종료
zonecfg § zonecfg -z 존 [명령] | -f 명령파일 § 존 구성을 만들고 고친다. 자원은 add 로 만들고 end 로 닫는다. § create [-t 템플릿]=>새 구성 ;; set=>속성 설정 ;; add net|fs|device|dataset|capped-memory|capped-cpu=>자원 추가 ;; info=>구성 보기 ;; export=>명령으로 내보내기 ;; verify/commit=>검증·저장 ;; delete=>삭제 § zonecfg -z zone1 export=>구성 내보내기 ;; zonecfg -z kz1 "create -t SYSsolaris-kz; commit"=>커널 존 구성
zlogin § zlogin [-CdE] [-l 사용자] 존 [명령] § 존에 접속하거나 명령을 실행한다. 존이 running 이어야 한다. § -C=>콘솔 ;; -l=>사용자 ;; -E=>이스케이프 문자 해제 ;; -S=>안전 모드 § zlogin zone1 uname -a=>존에서 명령 ;; zlogin -C zone1=>콘솔 접속
## 가상화(LDoms·커널존·풀)
ldm § ldm list|add-domain|add-vcpu|add-memory|add-vnet|add-vdisk|bind|start-domain|stop-domain|unbind|migrate-domain|list-services [옵션] § Oracle VM Server for SPARC 논리 도메인을 관리한다. 제어 도메인에서 실행한다. § list [-l|-e|-o]=>도메인 목록 ;; add-domain=>만들기 ;; add-vcpu/add-core=>CPU 추가 ;; add-memory=>메모리 추가 ;; bind/unbind=>자원 묶기 ;; start-domain/stop-domain=>시작·정지 ;; migrate-domain=>이동 § ldm list=>도메인 목록 ;; ldm list-services=>서비스 목록
ldmd § ldmd § 논리 도메인 관리자 데몬(svc:/ldoms/ldmd). § =>옵션 없음 § svcs ldmd=>서비스 상태 ;; ldm list=>도메인 목록
ldmad § ldmad § 게스트 도메인에서 제어 도메인과 통신하는 에이전트. § =>옵션 없음 § svcs ldoms/ldmad=>서비스 상태 ;; ldmad -?=>사용법
ldmconsole § ldmconsole [-l] 도메인 § 도메인 콘솔에 접속한다. § -l=>사용자 § ldmconsole ldg1=>콘솔 접속 ;; ldmconsole -?=>사용법
ldmp2v § ldmp2v collect|prepare|convert [옵션] § 물리 시스템을 논리 도메인으로 옮긴다(P2V). § collect=>수집 ;; prepare=>준비 ;; convert=>변환 § ldmp2v collect -d /tmp/p2v=>수집 ;; ldmp2v convert -d /tmp/p2v ldg1=>변환
ldmpower § ldmpower [-ceiprvx] [-l] [-d 시간] § 논리 도메인의 전력 사용량을 본다. § =>옵션 없음 § ldmpower=>전력 ;; ldmpower -?=>사용법
vntsd § vntsd § 가상 네트워크 터미널 서버 데몬. 도메인 콘솔을 telnet 으로 제공한다. § =>옵션 없음 § svcs vntsd=>서비스 상태 ;; telnet localhost 5000=>콘솔 접속
pooladm § pooladm [-nsc] [-d] [-e] [파일] § 자원 풀 설정을 적용하거나 보인다. § -e=>풀 기능 켜기 ;; -d=>끄기 ;; -c=>설정 저장 ;; -s=>동적 설정 파일로 § pooladm=>현재 설정 ;; pooladm -e=>켜기
poolcfg § poolcfg -c 명령 [파일] § 자원 풀 설정 파일을 만들고 고친다. § -c=>명령 ;; -f=>명령 파일 ;; -d=>실행 중 설정 § poolcfg -c info=>설정 보기 ;; poolcfg -c 'create pool web'=>풀 만들기
poolbind § poolbind -p 풀 [-i 유형] ID § 프로세스·프로젝트·존을 자원 풀에 연결한다. § -p=>풀 이름 ;; -i=>대상 종류(pid, projid, zoneid) ;; -q=>소속 풀 조회 § poolbind -q $$=>현재 쉘의 풀 ;; poolbind -p web -i pid 1234=>PID 연결
poolstat § poolstat [-p 풀] [-r pset|all] [간격 [횟수]] § 자원 풀의 사용량을 본다. § -p=>풀 ;; -r=>자원 종류 § poolstat 1 3=>3회 ;; poolstat -r pset=>프로세서 집합
poold § poold § 자원 풀의 동적 재조정 데몬. § =>옵션 없음 § svcs pools/dynamic=>서비스 상태 ;; poolstat=>사용량
projadd § projadd [-n] [-p 프로젝트ID] [-c 설명] [-U 사용자] [-G 그룹] [-K 속성] 프로젝트 § 프로젝트를 만든다. § -p=>ID ;; -U=>사용자 ;; -K=>자원 제어 속성 ;; -n=>구문만 검사 § projadd -U kim -K "project.cpu-shares=(privileged,20,none)" web=>프로젝트 만들기 ;; projadd -n test=>구문 검사
projmod § projmod [-n] [-c 설명] [-a|-s|-r] [-K 속성] 프로젝트 § 프로젝트 속성을 바꾼다. § -a=>추가 ;; -s=>대체 ;; -r=>삭제 ;; -K=>속성 § projmod -s -K "project.cpu-shares=(privileged,30,none)" web=>대체 ;; projmod -c "Web" web=>설명 변경
projdel § projdel 프로젝트 § 프로젝트를 지운다. § =>옵션 없음 § projdel web=>삭제 ;; projects=>목록 확인
`;
