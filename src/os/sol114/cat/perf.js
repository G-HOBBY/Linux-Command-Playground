// 관측·디버깅·프로세스 도구(/proc 도구, DTrace, 성능 카운터)
export const perf = String.raw`
## 프로세스·성능
pstack § pstack [-F] pid|core... § 프로세스나 코어 파일의 스레드별 스택을 본다. § -F=>강제로 붙기 § pstack 1=>PID 1 스택 ;; pstack $$=>현재 쉘
pfiles § pfiles [-F] [-n] pid... § 프로세스가 연 파일과 소켓을 본다. § -F=>강제 ;; -n=>이름 해석 안 함 § pfiles 1=>PID 1 의 파일 ;; pfiles $$=>현재 쉘
pmap § pmap [-xslF] [-A 주소범위] pid... § 프로세스 주소 공간을 본다. § -x=>자세히 ;; -s=>페이지 크기 ;; -l=>전체 경로 § pmap 1=>PID 1 맵 ;; pmap -x 1=>RSS 포함
pflags § pflags [-r] pid... § 프로세스와 스레드의 /proc 상태 플래그를 보인다. § -r=>레지스터 § pflags 1=>플래그 ;; pflags $$=>현재 쉘
pcred § pcred [-F] pid... § 프로세스의 UID/GID 자격을 본다. § -F=>강제 § pcred 1=>자격 ;; pcred $$=>현재 쉘
pldd § pldd [-F] pid... § 프로세스가 올린 동적 라이브러리를 본다. § -F=>강제 § pldd 1=>라이브러리 ;; pldd $$=>현재 쉘
psig § psig [-n] pid... § 프로세스의 신호 처리 동작을 본다. § -n=>신호 이름을 숫자로 § psig 1=>신호 처리 ;; psig $$=>현재 쉘
pstop § pstop pid... § 프로세스를 정지시킨다. § =>옵션 없음 § pstop 1234=>정지 ;; prun 1234=>재개
prun § prun pid... § 정지된 프로세스를 다시 실행한다. § =>옵션 없음 § prun 1234=>재개 ;; pstop 1234=>정지
pwait § pwait [-v] pid... § 프로세스가 끝나길 기다린다. § -v=>종료 상태 출력 § pwait 1234=>대기 ;; pwait -v 1234=>상태 출력
preap § preap [-F] pid... § 좀비 프로세스를 정리한다. § -F=>강제 § preap 1234=>정리 ;; preap -F 1234=>강제
ptime § ptime [-mp] 명령|pid § 프로세스 시간 통계를 낸다. § -m=>마이크로상태 시간 ;; -p=>이미 실행 중인 PID § ptime ls=>시간 측정 ;; ptime -m ls=>마이크로상태
plimit § plimit [-km] pid... § 실행 중인 프로세스의 자원 제한을 보고 바꾼다. § -k=>KB 단위 ;; -m=>MB 단위 § plimit $$=>제한 보기 ;; plimit -n 1024,2048 $$=>파일 수 변경
ppgsz § ppgsz [-F] -o heap=크기,stack=크기 명령|pid § 프로세스 메모리 페이지 크기를 정한다. § -o=>영역별 크기 § ppgsz -o heap=4M ls=>힙 4MB ;; ppgsz -o stack=64K $$=>스택 설정
pmadvise § pmadvise [-F] -o 영역=조언 pid § 프로세스 메모리 영역에 조언을 준다. § -o=>영역=조언 § pmadvise -o heap=access_lwp $$=>힙 조언 ;; pmadvise -v $$=>자세히
pargs § pargs [-aceFlx] pid|core... § 프로세스의 인자·환경 변수·보조 벡터를 보인다. § -a=>인자 ;; -e=>환경 ;; -x=>보조 벡터 § pargs 1=>인자 ;; pargs -e 1=>환경
gcore § gcore [-F] [-o 접두어] pid... § 실행 중인 프로세스의 코어 파일을 만든다. § -o=>파일 접두어 ;; -p=>개인 메모리 포함 § gcore 1234=>core.1234 ;; gcore -o /tmp/dump 1234=>접두어 지정
pbind § pbind -b 프로세서 pid... | -u pid | -q [pid...] § 프로세스를 특정 프로세서에 묶는다. § -b=>묶기 ;; -u=>풀기 ;; -q=>상태 보기 § pbind -q=>묶음 상태 ;; pbind -b 0 1234=>프로세서 0
psrset § psrset [-c|-d|-a|-r|-i|-n|-p|-q] § 프로세서 집합을 관리한다. § -c=>만들기 ;; -d=>삭제 ;; -a=>프로세서 추가 ;; -b=>프로세스 묶기 § psrset=>집합 목록 ;; psrset -c 4 5=>집합 만들기
psradm § psradm -f|-n|-i|-a 프로세서... § 프로세서를 오프라인·온라인으로 바꾼다. § -f=>오프라인 ;; -n=>온라인 ;; -i=>비활성 인터럽트 ;; -a=>모두 § psradm -f 7=>7 오프라인 ;; psradm -n 7=>온라인
dispadmin § dispadmin -l | -c 클래스 -g | -c 클래스 -s 파일 § 프로세스 스케줄러 클래스 매개변수를 본다·바꾼다. § -l=>클래스 목록 ;; -g=>매개변수 보기 ;; -c=>클래스 § dispadmin -l=>클래스 목록 ;; dispadmin -c FSS -g=>FSS 매개변수
truss § truss [-fcaeil] [-p pid] [-t 호출] 명령 § 시스템 호출과 신호를 추적한다. § -f=>자식도 ;; -c=>호출 횟수 요약 ;; -p=>실행 중인 PID ;; -t=>추적할 호출 ;; -o=>파일 § truss -t open date=>open 만 추적 ;; truss -c ls /=>호출 횟수
apptrace § apptrace [-fF 함수] [-T|-v 함수] 명령 § 공유 라이브러리 함수 호출을 추적한다. § -f=>자식도 ;; -v=>인자 자세히 ;; -T=>함수 이름 § apptrace -v printf date=>printf 추적 ;; apptrace ls=>전체 호출
sotruss § sotruss [-f] [-T] [-F 함수] 명령 § 동적 링크 경계의 라이브러리 호출을 추적한다. § -f=>자식도 ;; -F=>함수 § sotruss ls=>추적 ;; sotruss -T ls=>스레드 ID
dtrace § dtrace [-ln] [-p pid] [-c 명령] [-s 스크립트] [-n 프로브] § 동적 추적. 프로브를 나열하고 D 스크립트를 실행한다. § -l=>프로브 목록 ;; -n=>프로브 이름 ;; -s=>스크립트 ;; -p=>PID ;; -c=>명령 § dtrace -l=>프로브 목록 ;; dtrace -n 'syscall:::entry { @[execname] = count(); }'=>호출 횟수
lockstat § lockstat [-ACHI] [-D 수] [-n 수] 명령 § 커널 잠금 경합과 프로파일을 본다. § -I=>인터럽트 프로파일 ;; -H=>잠금 경합 ;; -D=>항목 수 § lockstat sleep 1=>잠금 경합 ;; lockstat -I -D 10 sleep 1=>프로파일
plockstat § plockstat [-A|-C|-H|-V] [-e 초] [-p pid] [명령] § 사용자 프로세스의 잠금 경합을 본다. § -C=>경합 ;; -H=>보유 ;; -e=>시간 ;; -p=>PID § plockstat -C -e 5 -p 1234=>경합 5초 ;; plockstat -H ls=>보유 시간
intrstat § intrstat [-t] [간격 [횟수]] § 장치별 인터럽트를 CPU 별로 본다. § -t=>합계 § intrstat 1 3=>3회 ;; intrstat=>한 번
cpustat § cpustat [-c 이벤트] [-h] [간격 [횟수]] § CPU 하드웨어 성능 카운터를 센다. § -h=>이벤트 목록 ;; -c=>이벤트 지정 § cpustat -h=>이벤트 목록 ;; cpustat -c pic0=Instr_cnt 1 3=>카운터
cputrack § cputrack [-c 이벤트] [-T 간격] 명령 § 프로세스별 CPU 성능 카운터를 센다. § -c=>이벤트 ;; -T=>간격 § cputrack -c pic0=Instr_cnt ls=>명령 카운터 ;; cputrack -h=>이벤트 목록
busstat § busstat [-e 장치|-l|-w 장치] [간격] § 시스템 버스 성능 카운터. § -l=>장치 목록 ;; -e=>이벤트 목록 § busstat -l=>장치 ;; busstat -e pcmu_p=>이벤트
trapstat § trapstat [-t|-T|-l|-e 항목] [간격] § SPARC 트랩 통계. § -t=>TLB 통계 ;; -T=>CPU 합산 ;; -l=>트랩 목록 § trapstat -t 1 3=>TLB ;; trapstat -l=>트랩 목록
latencytop § latencytop [-k] § 지연 원인을 본다(DTrace 기반). § -k=>커널 심볼 § latencytop=>시작 ;; latencytop -k=>커널 포함
powertop § powertop [-d|-t 초] § 전력 소비와 CPU 상태 전이를 본다. § -t=>간격 § powertop=>시작 ;; powertop -t 5=>5초
numatop § numatop § NUMA 지역성과 메모리 접근을 관찰한다. § =>옵션 없음 § numatop=>시작 ;; numatop -?=>사용법
pginfo § pginfo [-A|-C|-p|-s] § 프로세서 그룹(PG) 계층을 본다. § -A=>전체 ;; -C=>CPU 정보 ;; -p=>PG 정보 § pginfo=>계층 ;; pginfo -C=>CPU 정보
pgstat § pgstat [-A|-C|-p|-s] [간격 [횟수]] § 프로세서 그룹 사용률을 본다. § -A=>전체 ;; -C=>CPU ;; -p=>PG § pgstat 1 3=>3회 ;; pgstat -C=>CPU 별
intrd § intrd § 인터럽트 분산 데몬. § =>옵션 없음 § svcs intrd=>서비스 상태 ;; intrstat=>인터럽트 보기
kstat § kstat [-lpq] [-T u|d] [모듈:인스턴스:이름:통계] [간격 [횟수]] § 커널 통계. § -p=>파싱하기 쉬운 형식 ;; -l=>목록 ;; -m=>모듈 ;; -n=>이름 ;; -s=>통계 § kstat -p unix:0:system_misc:ncpus=>CPU 수 ;; kstat -m cpu_info=>CPU 정보
kstat2 § kstat2 [-lpq] [-m 모듈] [-n 이름] [-s 통계] § 새 kstat2 인터페이스로 커널 통계를 본다(11.4). § -p=>파싱 형식 ;; -m=>모듈 § kstat2 -m unix=>unix 통계 ;; kstat2 -l=>목록
kstat2adm § kstat2adm [-l] [옵션] § kstat2 관리 도구. § -l=>목록 § kstat2adm -l=>목록 ;; kstat2adm -?=>사용법
prtpicl § prtpicl [-cv] [-c 클래스] § PICL 환경 정보 트리를 출력한다. § -v=>자세히 ;; -c=>클래스 § prtpicl=>트리 ;; prtpicl -v -c temperature-sensor=>온도 센서
picld § picld § PICL 데몬. § =>옵션 없음 § svcs picl=>서비스 상태 ;; prtpicl=>트리
smbios § smbios [-BeOsx] [-t 유형] § SMBIOS 정보를 본다. § -t=>구조 유형 ;; -s=>요약 ;; -x=>자세히 § smbios -t SMB_TYPE_SYSTEM=>시스템 정보 ;; smbios -s=>요약
mdb § mdb [-kmuwxFV] [-p pid] [-s 거리] [-I 경로] [파일|코어] § 모듈형 디버거. 커널과 코어 파일을 분석한다. § -k=>커널 ;; -K=>kmdb 로 진입 ;; -p=>PID ;; -w=>쓰기 허용 ;; -S=>디버그 § mdb -k=>라이브 커널 ;; mdb unix.0 vmcore.0=>크래시 덤프 분석
kmdb § kmdb § 커널 모듈형 디버거(부팅 시 -k 로 로드). § =>옵션 없음 § boot -k=>kmdb 로드 부팅 ;; mdb -K=>kmdb 진입
adb § adb [-kw] [-I 경로] [파일 [코어]] § 범용 디버거. § -k=>커널 ;; -w=>쓰기 § adb /usr/bin/ls=>프로그램 열기 ;; adb -k=>커널
dis § dis [-CFLV] [-t 섹션] 파일 § ELF 파일을 역어셈블한다. § -F=>함수 ;; -t=>섹션 ;; -L=>줄 번호 § dis -F main /usr/bin/ls=>main 역어셈블 ;; dis -t .text /usr/bin/ls=>.text
ctrun § ctrun [-l] [-i|-o 이벤트] 명령 § 새 프로세스 계약(contract)에서 명령을 실행한다. § -l=>계약 정보 ;; -i=>무시 이벤트 § ctrun ls=>계약 안에서 ;; ctrun -l ls=>정보 출력
ctstat § ctstat [-a] [-i ID] [-T 유형] § 프로세스 계약 상태를 본다. § -a=>모든 계약 ;; -v=>자세히 § ctstat=>계약 목록 ;; ctstat -v=>자세히
ctwatch § ctwatch [-v] [-i ID] § 계약 이벤트를 지켜본다. § -v=>자세히 § ctwatch=>관찰 ;; ctwatch -v=>자세히
rcapadm § rcapadm [-E|-D] [-i 간격] § 자원 상한 데몬(rcapd)을 설정한다. § -E=>켜기 ;; -D=>끄기 ;; -i=>간격 § rcapadm=>상태 ;; rcapadm -E=>켜기
rcapd § rcapd § 프로젝트·존의 물리 메모리 상한을 적용하는 데몬. § =>옵션 없음 § svcs rcap=>서비스 상태 ;; rcapstat 5 3=>상태 보기
rcapstat § rcapstat [-g] [-p|-z] [간격 [횟수]] § 메모리 상한 상태. § -g=>전역 § rcapstat 5 3=>5초 간격 3회 ;; rcapstat -z=>존별
rctladm § rctladm [-lU] [-e|-d 동작] [제어명] § 시스템 자원 제어의 전역 동작을 본다·바꾼다. § -l=>제어 목록 ;; -e=>동작 켜기 ;; -d=>끄기 § rctladm=>제어 목록 ;; rctladm -e syslog process.max-file-descriptor=>syslog 켜기
prctl § prctl [-n 이름] [-t basic|privileged] [-r] [-x|-i 유형] ID § 실행 중인 프로세스·태스크·프로젝트의 자원 제어를 본다·바꾼다. § -n=>제어 이름 ;; -v=>값 ;; -r=>대체 ;; -i=>ID 종류 § prctl $$=>현재 쉘 제어 ;; prctl -n process.max-file-descriptor $$=>파일 수 제한
daxinfo § daxinfo [-h] [-v] § SPARC DAX(데이터 분석 가속기) 장치 정보. § -v=>자세히 § daxinfo=>정보 ;; daxinfo -v=>자세히
daxstat § daxstat [-h] [간격 [횟수]] § DAX 통계. § -h=>머리글 § daxstat 1 3=>3회 ;; daxstat=>한 번
`;
