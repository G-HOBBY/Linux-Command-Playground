// SD-UX 추가, Serviceguard, nPartition, vPar, Integrity VM, PRM, WLM, Ignite-UX, 관리 웹 도구.
export const groups = [
  {
    name: '소프트웨어 배포·패치(SD-UX 추가)',
    lines: `
swacl :: swacl -l level [-M 항목 -D 항목] [-s 소스] [소프트웨어...] :: SD 객체(호스트, depot, 루트)의 접근 제어 목록(ACL)을 보거나 바꾼다. :: -l => 대상 수준(host, depot, root, product) ;; -M => 항목 추가나 수정 ;; -D => 항목 삭제 ;; -s => 소스 depot :: swacl -l depot => depot ACL 보기 ;; swacl -l host -M user:tester:crw => tester 권한 추가
swreg :: swreg -l level [-u] [-s 소스] 객체 :: depot나 root를 SD 데이터베이스(레지스트리)에 등록하거나 해제한다. :: -l => depot, root, shroot, prroot ;; -u => 등록 해제 ;; -s => 소스 :: swreg -l depot /var/tmp/sudo.depot => depot 등록 ;; swreg -u -l depot /var/tmp/sudo.depot => 등록 해제
swask :: swask [-s 소스] [-c 파일] [소프트웨어...] :: 설치 전에 필요한 사용자 입력(질문)을 미리 받아 응답 파일에 저장한다. :: -s => 소스 ;; -c => 응답 저장 파일 :: swask -s /var/tmp/ora.depot -c /tmp/ora.resp => 응답 파일 작성 ;; swask -s /var/tmp/sudo.depot => 대화형
swconfig :: swconfig [-p] [-u] [-x 옵션] [소프트웨어...] :: 설치된 소프트웨어의 설정 스크립트를 실행하거나 해제한다. :: -p => 미리보기 ;; -u => 설정 해제 ;; -x => 옵션 :: swconfig -p sudo => 미리보기 ;; swconfig -u sudo => 설정 해제
swgettools :: swgettools [-s 소스] [-x 옵션] :: depot에서 최신 SD 도구를 먼저 설치한다. 업데이트나 설치 전 단계에 쓴다. :: -s => 소스 depot ;; -x => 옵션 :: swgettools -s /var/tmp/os.depot => 도구 갱신 ;; swgettools -x autoreboot=true => 옵션 지정
swagentd :: swagentd [-k|-r|-s] :: SD 에이전트 데몬을 시작, 정지, 재시작한다. :: -k => 종료 ;; -r => 재시작 ;; -s => 상태 :: swagentd -r => 재시작 ;; swagentd -k => 종료
swagent :: swagent :: swagentd가 요청마다 띄우는 SD 하위 에이전트. 직접 실행하지 않는다. ::  :: swagent => 실행 ;; swagent -? => 사용법 확인
show_patches :: show_patches [-p 패치] [-e] :: 설치된 패치 정보와 교체 관계를 보여 준다. :: -p => 특정 패치 ;; -e => 영향 받는 제품 :: show_patches => 패치 목록 ;; show_patches -p PHCO_12345 => 지정 패치
check_patches :: check_patches [-s 소스] [-v] :: 패치의 의존성과 충돌을 점검한다. :: -s => 소스 ;; -v => 자세히 :: check_patches => 점검 ;; check_patches -v => 자세히
cleanup :: cleanup [-c 일수] [-p] [-n] :: 패치 설치 후 남은 백업(/var/adm/sw/save)을 정리한다. :: -c => 보관 일수 ;; -p => 미리보기 ;; -n => 변경 없음 :: cleanup -p => 미리보기 ;; cleanup -c 30 => 30일 지난 것
update-ux :: update-ux [-s 소스] [-x 옵션] [-i] [번들...] :: HP-UX OS를 새 릴리스로 업데이트한다. :: -s => 소스 depot ;; -x => 옵션 ;; -i => 설치 ;; -p => 미리보기 :: update-ux -s /var/tmp/os.depot HPUX11i-OE-Ent => OE 업데이트 ;; update-ux -p -s /var/tmp/os.depot => 미리보기
install :: install [-c|-d] 파일 대상 :: 파일을 대상에 복사하고 소유자, 권한을 설정한다. :: -c => 복사 ;; -d => 디렉터리 만들기 :: install -c /tmp/a.sh /usr/local/bin => 복사 ;; install -d /usr/local/lib => 디렉터리
make_net_recovery :: make_net_recovery [-s 서버] [-d 디렉터리] [-A] [-x 옵션] :: 네트워크 서버에 시스템 복구 아카이브를 만든다(Ignite-UX). :: -s => Ignite 서버 ;; -A => 전체 시스템 ;; -d => 저장 디렉터리 :: make_net_recovery -s ignite1 -A => 전체 복구 아카이브 ;; make_net_recovery -s ignite1 -x inc_entire=vg00 => vg00 포함
make_sys_image :: make_sys_image [-d 디렉터리] [-n 이름] [-l 경로] :: 원격 설치용 시스템 이미지를 만든다(Ignite-UX). :: -d => 저장 위치 ;; -n => 이미지 이름 :: make_sys_image -d /var/opt/ignite/archives => 이미지 생성 ;; make_sys_image -n golden => 이름 지정
print_manifest :: print_manifest [-t] [-m] :: Ignite-UX가 모은 시스템 구성 정보를 보기 좋게 출력한다. :: -t => 텍스트 ;; -m => 메일 :: print_manifest => 전체 구성 ;; print_manifest | more => 쪽 나눔
bootsys :: bootsys [-a] [-r] [-i 설정] 호스트... :: Ignite 서버에서 클라이언트를 네트워크 부팅시킨다. :: -a => 설치 시작 ;; -r => 재부팅 :: bootsys -a hpux2 => 설치 부팅 ;; bootsys -r hpux2 => 재부팅
`,
  },
  {
    name: 'Serviceguard(cm 명령)',
    lines: `
cmviewcl :: cmviewcl [-v] [-f 형식] [-l cluster|node|package] [-n 노드] [-p 패키지] [-c 클러스터] :: 클러스터, 노드, 패키지의 상태를 보여 준다. :: -v => 자세히 ;; -f => 출력 형식(line, table) ;; -l => 대상 수준 ;; -p => 패키지 ;; -n => 노드 :: cmviewcl => 클러스터 상태 ;; cmviewcl -v => 자세히
cmquerycl :: cmquerycl [-v] [-C 파일] [-c 클러스터] [-n 노드...] [-w 수준] [-q 쿼럼서버] :: 노드와 네트워크, 디스크를 조사해 클러스터 설정 템플릿을 만든다. :: -C => 출력 파일 ;; -n => 노드 ;; -w => 네트워크 검사 수준(none, local, full) ;; -v => 자세히 :: cmquerycl -v -C /etc/cmcluster/cluster.ascii -n node1 -n node2 => 템플릿 생성 ;; cmquerycl -w full -n node1 -n node2 => 네트워크 전체 검사
cmcheckconf :: cmcheckconf [-v] [-k] [-C 파일] [-P 파일] [-p 파일] :: 클러스터나 패키지 설정 파일의 오류를 적용 전에 점검한다. :: -C => 클러스터 설정 ;; -P => 패키지 설정 ;; -v => 자세히 :: cmcheckconf -v -C /etc/cmcluster/cluster.ascii => 클러스터 점검 ;; cmcheckconf -P /etc/cmcluster/pkg1/pkg1.conf => 패키지 점검
cmapplyconf :: cmapplyconf [-v] [-f] [-k] [-C 파일] [-P 파일] :: 점검한 설정을 클러스터 전체에 적용(배포)한다. :: -C => 클러스터 설정 ;; -P => 패키지 설정 ;; -f => 확인 없이 :: cmapplyconf -v -C /etc/cmcluster/cluster.ascii => 클러스터 적용 ;; cmapplyconf -P /etc/cmcluster/pkg1/pkg1.conf => 패키지 적용
cmruncl :: cmruncl [-v] [-f] [-n 노드...] [-w 수준] :: 클러스터를 시작한다. :: -v => 자세히 ;; -f => 강제 시작 ;; -n => 지정한 노드만 :: cmruncl -v => 클러스터 시작 ;; cmruncl -n node1 => 한 노드로 시작
cmhaltcl :: cmhaltcl [-v] [-f] [-y] :: 클러스터를 멈춘다. 실행 중인 패키지도 함께 정지된다. :: -f => 패키지 정지 포함 ;; -y => 질문 없이 ;; -v => 자세히 :: cmhaltcl -f -v => 강제 정지 ;; cmhaltcl -y => 확인 생략
cmrunnode :: cmrunnode [-v] [-w 수준] [노드...] :: 클러스터에 노드를 참여시킨다. :: -v => 자세히 :: cmrunnode node2 => 노드 시작 ;; cmrunnode -v => 자세히
cmhaltnode :: cmhaltnode [-v] [-f] [-y] [노드...] :: 클러스터에서 노드를 빼고 그 노드의 패키지를 정지(또는 이전)한다. :: -f => 패키지를 다른 노드로 이전 ;; -y => 질문 없이 :: cmhaltnode -f node2 => 패키지 이전 후 정지 ;; cmhaltnode -v node2 => 자세히
cmrunpkg :: cmrunpkg [-v] [-n 노드] 패키지... :: 패키지를 시작한다. :: -n => 시작할 노드 ;; -v => 자세히 :: cmrunpkg pkg1 => 패키지 시작 ;; cmrunpkg -n node2 pkg1 => 노드 지정
cmhaltpkg :: cmhaltpkg [-v] [-n 노드] [-s] 패키지... :: 패키지를 정지한다. :: -s => 노드 전환 안 함 ;; -v => 자세히 :: cmhaltpkg pkg1 => 정지 ;; cmhaltpkg -v pkg1 => 자세히
cmmodpkg :: cmmodpkg [-v] [-e|-d] [-n 노드] [-R] 패키지... :: 패키지의 자동 실행, 노드 전환 허용 여부를 바꾼다. :: -e => 켜기 ;; -d => 끄기 ;; -n => 노드 지정 :: cmmodpkg -e pkg1 => 자동 실행 켜기 ;; cmmodpkg -d -n node2 pkg1 => node2 전환 금지
cmmakepkg :: cmmakepkg [-v] [-n 이름] [-m 모듈] [파일] :: 패키지 설정 파일 템플릿을 만든다. :: -m => 모듈 지정 ;; -n => 패키지 이름 ;; -v => 자세히 :: cmmakepkg -m sg/failover /tmp/pkg1.conf => 페일오버 템플릿 ;; cmmakepkg -n pkg1 => 이름 지정
cmgetconf :: cmgetconf [-v] [-c 클러스터] [-p 패키지] [파일] :: 적용 중인 클러스터나 패키지 설정을 파일로 가져온다. :: -c => 클러스터 ;; -p => 패키지 ;; -v => 자세히 :: cmgetconf /tmp/cluster.ascii => 클러스터 설정 ;; cmgetconf -p pkg1 /tmp/pkg1.conf => 패키지 설정
cmdeleteconf :: cmdeleteconf [-f] [-c 클러스터] [-p 패키지] :: 클러스터나 패키지 설정을 삭제한다. :: -c => 클러스터 ;; -p => 패키지 ;; -f => 확인 없이 :: cmdeleteconf -p pkg1 => 패키지 삭제 ;; cmdeleteconf -c cluster1 => 클러스터 삭제
cmviewconf :: cmviewconf [-v] [-f 형식] :: 클러스터의 설정을 읽기 쉽게 출력한다. :: -v => 자세히 ;; -f => 형식 :: cmviewconf => 설정 보기 ;; cmviewconf -v => 자세히
cmscancl :: cmscancl [-s] [-o 파일] [노드...] :: 노드의 하드웨어와 소프트웨어 구성을 수집해 클러스터 구성 전 점검에 쓴다. :: -s => 요약 ;; -o => 출력 파일 :: cmscancl -s node1 node2 => 요약 ;; cmscancl -o /tmp/scan.out => 파일 저장
cmmodnet :: cmmodnet [-a|-r] -i IP 서브넷 :: Serviceguard가 관리하는 서브넷에 IP를 추가하거나 뺀다. :: -a => 추가 ;; -r => 제거 ;; -i => IP 주소 :: cmmodnet -a -i 10.1.70.200 10.1.70.0 => IP 추가 ;; cmmodnet -r -i 10.1.70.200 10.1.70.0 => IP 제거
cmsetresource :: cmsetresource -r 리소스 -s 값 :: 패키지가 의존하는 사용자 정의 리소스 값을 갱신한다. :: -r => 리소스 이름 ;; -s => 값 :: cmsetresource -r /res/db -s up => 값 설정 ;; cmsetresource -r /res/db -s down => 다운
cmgetresource :: cmgetresource -r 리소스 [-s] :: 사용자 정의 리소스의 현재 값을 읽는다. :: -r => 리소스 이름 ;; -s => 값만 :: cmgetresource -r /res/db => 값 조회 ;; cmgetresource -r /res/db -s => 값만
cmeval :: cmeval [-v] [-c 클러스터설정] [-C 설정] :: 클러스터 구성 변경 전에 영향을 모의 평가한다. :: -v => 자세히 ;; -C => 새 설정 :: cmeval -v -C /tmp/new.ascii => 평가 ;; cmeval -c cluster1 => 클러스터 지정
cmcld :: cmcld :: Serviceguard 클러스터 데몬. 노드 하트비트와 멤버십을 관리하며 직접 실행하지 않는다. ::  :: cmcld => 실행 ;; cmcld -? => 사용법 확인
cmclconfd :: cmclconfd :: Serviceguard 설정 데몬. cmapplyconf 같은 요청을 처리한다(inetd가 호출). ::  :: cmclconfd => 실행 ;; cmclconfd -? => 사용법 확인
cmlvmd :: cmlvmd :: 클러스터에서 공유 VG 사용을 추적하는 데몬. ::  :: cmlvmd => 실행 ;; cmlvmd -? => 사용법 확인
cmsnmpd :: cmsnmpd :: Serviceguard SNMP 하위 에이전트 데몬. ::  :: cmsnmpd => 실행 ;; cmsnmpd -? => 사용법 확인
`,
  },
  {
    name: 'nPartition·vPar·Integrity VM',
    lines: `
parstatus :: parstatus [-w] [-M] [-V] [-P|-C|-B|-X] [-p 번호] [-c 셀] [-b 캐비닛] [-s 슬롯] :: nPartition 서버의 파티션, 셀, 캐비닛 구성을 보여 준다. :: -w => 현재 파티션 번호 ;; -P => 전체 파티션 ;; -C => 셀 ;; -B => 캐비닛 ;; -V => 자세히 ;; -p => 파티션 지정 ;; -M => 스크립트용 :: parstatus -w => 현재 파티션 ;; parstatus -P => 파티션 목록
parcreate :: parcreate -P 이름 -c 셀:종류:... [-b 기본셀] [-r 코어] [-B 부트] [-I IO] :: 새 nPartition을 만든다. :: -P => 파티션 이름 ;; -c => 셀 지정(셀:종류:use-on-next-boot) ;; -b => 부트 셀 ;; -r => 코어 수 :: parcreate -P prod1 -c 0:base:y:ri => 셀 0으로 생성 ;; parcreate -P prod2 -c 1:base:y:ri -c 2:base:y:ri => 셀 두 개
parmodify :: parmodify -p 번호 [-a|-m|-d 셀...] [-P 이름] [-B 부트] [-r 코어] :: nPartition의 구성을 바꾼다. :: -p => 파티션 번호 ;; -a => 셀 추가 ;; -m => 셀 수정 ;; -d => 셀 제거 ;; -P => 이름 변경 :: parmodify -p 1 -a 2:base:y:ri => 셀 추가 ;; parmodify -p 1 -P prod2 => 이름 변경
parremove :: parremove -p 번호 [-F] [-u] :: nPartition을 삭제한다. 비활성 상태여야 한다. :: -p => 파티션 번호 ;; -F => 확인 없이 ;; -u => 마이그레이션 허용 :: parremove -p 1 => 삭제 ;; parremove -F -p 1 => 확인 없이
parunlock :: parunlock -c|-p [-F] :: 구성 정보 잠금이나 파티션 잠금을 푼다. :: -c => 구성 잠금 ;; -p => 파티션 잠금 ;; -F => 확인 없이 :: parunlock -c => 구성 잠금 해제 ;; parunlock -p -F => 파티션 잠금 강제
parolrad :: parolrad [-a|-d|-m] [-c 셀] :: nPartition에서 셀을 온라인으로 추가, 삭제(OL*)한다. :: -a => 추가 ;; -d => 삭제 ;; -m => 이동 ;; -c => 셀 :: parolrad -a -c 3 => 셀 3 추가 ;; parolrad -d -c 3 => 셀 3 삭제
cplxmodify :: cplxmodify :: 컴플렉스(서버 전체)의 이름 같은 속성을 바꾼다. ::  :: cplxmodify => 실행 ;; cplxmodify -? => 사용법 확인
frupower :: frupower [-d|-o|-r|-v] -c 셀|-i 슬롯 :: 셀이나 I/O 슬롯의 전원을 켜고 끄고 상태를 본다. :: -d => 상태 표시 ;; -o => 켜기 ;; -f => 끄기 ;; -c => 셀 번호 ;; -i => I/O 슬롯 :: frupower -d -c 1 => 셀 1 상태 ;; frupower -o -c 1 => 셀 1 켜기
vparcreate :: vparcreate -p 이름 [-a 자원] [-B 부트경로] [-S 속성] :: vPar(가상 파티션)를 만든다. :: -p => 이름 ;; -a => 자원 추가(cpu, mem, io) ;; -B => 부트 경로 ;; -S => 속성 :: vparcreate -p vpar1 -a cpu::2 -a mem::4096 => CPU 2, 메모리 4GB ;; vparcreate -p vpar2 -a io:0/0/1/0 => IO 지정
vparmodify :: vparmodify -p 이름 [-a|-m|-d 자원] [-B 부트경로] [-P 새이름] :: vPar의 자원과 속성을 바꾼다. :: -p => 이름 ;; -a => 추가 ;; -d => 제거 ;; -m => 수정 ;; -P => 이름 변경 :: vparmodify -p vpar1 -a cpu::1 => CPU 추가 ;; vparmodify -p vpar1 -P prod => 이름 변경
vparremove :: vparremove -p 이름 [-f] :: vPar를 삭제한다. :: -p => 이름 ;; -f => 확인 없이 :: vparremove -p vpar2 => 삭제 ;; vparremove -f -p vpar2 => 확인 없이
vparstatus :: vparstatus [-w] [-p 이름] [-v] [-A] [-D] [-R] [-M] :: vPar와 자원 상태를 보여 준다. :: -w => 현재 vPar ;; -p => 이름 ;; -v => 자세히 ;; -A => 사용 가능한 자원 ;; -R => 자원 요약 :: vparstatus => 목록 ;; vparstatus -p vpar1 -v => 상세
vparboot :: vparboot -p 이름 [-o 부트옵션] [-I 부트경로] :: vPar를 부팅한다. :: -p => 이름 ;; -o => 부트 옵션(예: -is) ;; -I => 부트 경로 :: vparboot -p vpar1 => 부팅 ;; vparboot -p vpar1 -o -is => 싱글 유저
vparreset :: vparreset -p 이름 [-h|-t|-d] [-f] :: vPar를 리셋하거나 TOC, 덤프를 만든다. :: -p => 이름 ;; -h => 하드 리셋 ;; -t => TOC ;; -d => 덤프 :: vparreset -p vpar1 -h => 하드 리셋 ;; vparreset -p vpar1 -t => TOC
vparutil :: vparutil :: vPar 모니터와 모니터 사이의 모니터 정보를 확인하고 설정한다. ::  :: vparutil => 실행 ;; vparutil -? => 사용법 확인
vparextract :: vparextract [-b|-k|-m 파일] 경로 :: vPar 환경에서 커널과 설정을 추출한다. :: -b => 부트 로더 ;; -k => 커널 :: vparextract -k /stand/vmunix /tmp/vmunix => 커널 추출 ;; vparextract -b /tmp/loader => 로더 추출
vparenv :: vparenv :: vPar 환경(자원 모드, 부트)을 관리한다. ::  :: vparenv => 실행 ;; vparenv -? => 사용법 확인
vparresources :: vparresources :: vPar의 자원 배분 정보를 출력한다. ::  :: vparresources => 실행 ;; vparresources -? => 사용법 확인
hpvmcreate :: hpvmcreate -P 이름 [-c CPU] [-r 메모리] [-a 장치] [-O OS] :: Integrity VM 가상 머신을 만든다. :: -P => VM 이름 ;; -c => 가상 CPU 수 ;; -r => 메모리 ;; -a => 장치 추가 ;; -O => 게스트 OS :: hpvmcreate -P vm1 -c 2 -r 4G => VM 생성 ;; hpvmcreate -P vm2 -a disk:scsi::disk:/dev/rdisk/disk5 => 디스크 포함
hpvmstart :: hpvmstart -P 이름 [-s] [-F] :: 가상 머신을 시작한다. :: -P => 이름 ;; -s => 정지 상태 유지 ;; -F => 확인 없이 :: hpvmstart -P vm1 => 시작 ;; hpvmstart -P vm1 -F => 확인 없이
hpvmstop :: hpvmstop -P 이름 [-g|-h|-F] :: 가상 머신을 멈춘다. :: -g => 게스트 정상 종료 ;; -h => 하드 정지 ;; -F => 확인 없이 :: hpvmstop -P vm1 -g => 정상 종료 ;; hpvmstop -P vm1 -h => 강제 정지
hpvmstatus :: hpvmstatus [-P 이름] [-v] [-M] [-d] [-r] :: 가상 머신과 호스트의 상태를 보여 준다. :: -P => 이름 ;; -v => 자세히 ;; -r => 자원 ;; -d => 장치 :: hpvmstatus => 목록 ;; hpvmstatus -P vm1 -v => 상세
hpvmmodify :: hpvmmodify -P 이름 [-a|-d|-m 항목] [-c CPU] [-r 메모리] [-N 새이름] :: 가상 머신의 구성을 바꾼다. :: -P => 이름 ;; -a => 장치 추가 ;; -d => 삭제 ;; -c => CPU ;; -r => 메모리 ;; -N => 이름 변경 :: hpvmmodify -P vm1 -r 8G => 메모리 8GB ;; hpvmmodify -P vm1 -c 4 => CPU 4개
hpvmconsole :: hpvmconsole [-P 이름] [-c 명령] [-f] :: 가상 머신의 콘솔에 연결한다. :: -P => 이름 ;; -c => 명령 ;; -f => 강제 :: hpvmconsole -P vm1 => 콘솔 접속 ;; hpvmconsole -P vm1 -c "pc -on" => 전원 켜기
hpvmremove :: hpvmremove -P 이름 [-F] :: 가상 머신을 삭제한다. :: -P => 이름 ;; -F => 확인 없이 :: hpvmremove -P vm1 => 삭제 ;; hpvmremove -P vm1 -F => 확인 없이
hpvmclone :: hpvmclone -P 새이름 -N 원본 [-b|-d 장치] :: 가상 머신 구성을 복제한다. :: -P => 새 VM ;; -N => 원본 VM ;; -d => 디스크 처리 :: hpvmclone -P vm2 -N vm1 => 복제 ;; hpvmclone -P vm3 -N vm1 -b => 부트 디스크 포함
hpvmmigrate :: hpvmmigrate -P 이름 -h 대상호스트 [-o 옵션] :: 가상 머신을 다른 호스트로 이전한다. :: -P => 이름 ;; -h => 대상 호스트 ;; -o => 옵션 :: hpvmmigrate -P vm1 -h hpux2 => 이전 ;; hpvmmigrate -P vm1 -h hpux2 -o offline => 정지 후 이전
hpvmnet :: hpvmnet [-S 이름] [-c|-d|-b|-h|-r|-v|-n 이름] :: 가상 스위치를 만들고 관리한다. :: -S => 스위치 이름 ;; -c => 생성 ;; -b => 시작 ;; -h => 정지 ;; -r => 재시작 ;; -d => 삭제 ;; -v => 자세히 :: hpvmnet => 스위치 목록 ;; hpvmnet -c -S vswitch1 -n 0 => 스위치 생성
hpvmdevmgmt :: hpvmdevmgmt :: Integrity VM의 장치 매핑과 이름을 관리한다. ::  :: hpvmdevmgmt => 실행 ;; hpvmdevmgmt -? => 사용법 확인
hpvmcollect :: hpvmcollect :: VM 성능 데이터를 수집한다. ::  :: hpvmcollect => 실행 ;; hpvmcollect -? => 사용법 확인
hpvminfo :: hpvminfo :: 현재 시스템이 Integrity VM 호스트인지 게스트인지 알려 준다. ::  :: hpvminfo => 실행 ;; hpvminfo -? => 사용법 확인
hpvmhostrdev :: hpvmhostrdev :: VM이 쓰는 호스트 raw 장치 목록을 관리한다. ::  :: hpvmhostrdev => 실행 ;; hpvmhostrdev -? => 사용법 확인
`,
  },
  {
    name: '자원 관리(PRM, WLM)·관리 웹 도구',
    lines: `
prmconfig :: prmconfig [-f 파일] [-s] [-d] :: PRM(Process Resource Manager) 설정을 적용한다. :: -f => 설정 파일 ;; -s => 상태 ;; -d => 해제 :: prmconfig -f /etc/prmconf => 설정 적용 ;; prmconfig -s => 상태
prmlist :: prmlist [-g|-u|-a] [-t] :: PRM 그룹과 사용자의 자원 배분 상태를 출력한다. :: -g => 그룹 ;; -u => 사용자 ;; -a => 응용 프로그램 :: prmlist => 전체 ;; prmlist -g => 그룹별
prmmove :: prmmove 그룹 -p PID... :: 실행 중인 프로세스를 PRM 그룹으로 옮긴다. :: -p => 옮길 PID :: prmmove grp1 -p 1234 => 프로세스 이동 ;; prmmove grp1 -p 1234 5678 => 여러 PID
prmrun :: prmrun [-g 그룹] 명령 :: PRM 그룹을 지정해 명령을 실행한다. :: -g => 그룹 :: prmrun -g grp1 /tmp/job.sh => 그룹 지정 실행 ;; prmrun /tmp/job.sh => 기본 그룹
prmavail :: prmavail [-c|-m|-d|-l] :: PRM이 관리할 수 있는 자원(CPU, 메모리, 디스크 대역)을 보여 준다. :: -c => CPU ;; -m => 메모리 ;; -d => 디스크 ;; -l => 목록 :: prmavail => 전체 ;; prmavail -m => 메모리
prmmonitor :: prmmonitor :: PRM 그룹의 자원 사용량을 감시한다. ::  :: prmmonitor => 실행 ;; prmmonitor -? => 사용법 확인
prmanalyze :: prmanalyze :: PRM 계정 데이터를 분석해 자원 사용 보고서를 만든다. ::  :: prmanalyze => 실행 ;; prmanalyze -? => 사용법 확인
prmloadconf :: prmloadconf :: PRM 설정을 파일에서 불러와 구성한다. ::  :: prmloadconf => 실행 ;; prmloadconf -? => 사용법 확인
prminitconfig :: prminitconfig :: PRM의 초기 설정 파일을 만든다. :: ::  prminitconfig => 초기화 ;; prminitconfig -? => 사용법
wlmd :: wlmd [-a 설정] [-c 설정] [-d] [-p] [-s] [-k] :: Workload Manager 데몬. 설정 파일에 따라 자원 배분을 자동 조정한다. :: -a => 설정 적용 ;; -c => 설정 검사 ;; -d => 디버그 ;; -k => 종료 ;; -s => 상태 :: wlmd -c /opt/wlm/config/config.wlm => 설정 검사 ;; wlmd -a /opt/wlm/config/config.wlm => 설정 적용
wlminfo :: wlminfo [slo|group|host|par|proc|app] [-l 열] [-o 열] [-t] :: WLM이 관리하는 SLO, 그룹, 호스트 정보를 보여 준다. :: -l => 자세히 ;; -o => 출력 열 ;; -t => 시간 :: wlminfo slo => SLO 상태 ;; wlminfo group => 그룹 상태
wlmgui :: wlmgui :: WLM의 그래픽 설정 도구. ::  :: wlmgui => 실행 ;; wlmgui -? => 사용법 확인
wlmpard :: wlmpard :: 파티션 사이 자원을 조정하는 WLM 파티션 중재자 데몬. ::  :: wlmpard => 실행 ;; wlmpard -? => 사용법 확인
wlmcomd :: wlmcomd :: WLM 원격 통신 데몬(wlmgui가 사용). ::  :: wlmcomd => 실행 ;; wlmcomd -? => 사용법 확인
wlmcert :: wlmcert :: WLM 통신용 인증서를 관리한다. ::  :: wlmcert => 실행 ;; wlmcert -? => 사용법 확인
wlmaudit :: wlmaudit :: WLM 감사 데이터를 보고서로 만든다. ::  :: wlmaudit => 실행 ;; wlmaudit -? => 사용법 확인
wlmrcvdc :: wlmrcvdc [-h] [-u] 명령 :: 명령의 출력을 WLM에 성능 지표로 전달한다. :: -h => 도움말 ;; -u => 사용자 지정 :: wlmrcvdc /tmp/metric.sh => 지표 수집 ;; wlmrcvdc -u tester /tmp/metric.sh => 사용자 지정
wlmsend :: wlmsend :: WLM에 성능 지표 값을 직접 보낸다. ::  :: wlmsend => 실행 ;; wlmsend -? => 사용법 확인
hpsmh :: hpsmh [-s|-k|-r] :: HP System Management Homepage 서비스. 웹 관리 화면을 제공한다. :: -s => 시작 ;; -k => 종료 ;; -r => 재시작 :: hpsmh -s => 시작 ;; hpsmh -k => 종료
smhstartconfig :: smhstartconfig :: SMH의 시작 방식(기본 시작 또는 요청 시 시작)을 설정한다. ::  :: smhstartconfig => 실행 ;; smhstartconfig -? => 사용법 확인
ugweb :: ugweb :: 웹으로 사용자, 그룹을 관리하는 SMH 도구. ::  :: ugweb => 실행 ;; ugweb -? => 사용법 확인
fsweb :: fsweb :: 웹으로 파일시스템을 관리하는 SMH 도구. ::  :: fsweb => 실행 ;; fsweb -? => 사용법 확인
pdweb :: pdweb :: 웹으로 주변 장치를 관리하는 SMH 도구. ::  :: pdweb => 실행 ;; pdweb -? => 사용법 확인
ncweb :: ncweb :: 웹으로 네트워크 설정을 관리하는 SMH 도구. ::  :: ncweb => 실행 ;; ncweb -? => 사용법 확인
slweb :: slweb :: 웹으로 소프트웨어(SD-UX)를 관리하는 SMH 도구. ::  :: slweb => 실행 ;; slweb -? => 사용법 확인
secweb :: secweb :: 웹으로 보안 설정을 관리하는 SMH 도구. ::  :: secweb => 실행 ;; secweb -? => 사용법 확인
evweb :: evweb :: 웹으로 이벤트(EVM) 로그를 보는 도구. ::  :: evweb => 실행 ;; evweb -? => 사용법 확인
evmget :: evmget [-A] [-C 이름] [-d] [-m] :: EVM(Event Manager) 이벤트 큐에서 이벤트를 가져온다. :: -A => 모두 ;; -C => 클라이언트 이름 ;; -d => 삭제 :: evmget => 이벤트 가져오기 ;; evmget -A => 전체
evmshow :: evmshow [-d] [-D] [-t 템플릿] [-x] :: EVM 이벤트를 읽기 쉬운 문장으로 출력한다. :: -d => 설명 ;; -D => 상세 설명 ;; -t => 템플릿 :: evmget | evmshow => 이벤트 보기 ;; evmget | evmshow -d => 설명 포함
evmpost :: evmpost [-i 파일] [-r] [-v] [이벤트] :: EVM에 이벤트를 올린다. :: -i => 입력 파일 ;; -r => 원시 ;; -v => 자세히 :: evmpost -i /tmp/event.evt => 이벤트 올리기 ;; evmpost -v => 자세히
evmsort :: evmsort :: EVM 이벤트를 정렬한다. ::  :: evmsort => 실행 ;; evmsort -? => 사용법 확인
evmwatch :: evmwatch [-A] [-f 필터] [-C 이름] :: EVM 이벤트를 실시간으로 지켜본다. :: -A => 모두 ;; -f => 필터 ;; -C => 클라이언트 :: evmwatch => 감시 ;; evmwatch -f '[name *.disk]' => 필터 지정
evminfo :: evminfo :: EVM 서비스의 상태와 버전을 보여 준다. ::  :: evminfo => 실행 ;; evminfo -? => 사용법 확인
evmstart :: evmstart :: EVM 데몬을 시작한다. :: ::  evmstart => 시작 ;; evmstart -? => 사용법
evmstop :: evmstop :: EVM 데몬을 멈춘다. :: ::  evmstop => 정지 ;; evmstop -? => 사용법
evmreload :: evmreload :: EVM 설정과 템플릿을 다시 읽는다. ::  :: evmreload => 실행 ;; evmreload -? => 사용법 확인
evmlogger :: evmlogger :: EVM 이벤트를 로그 파일에 기록하는 데몬. ::  :: evmlogger => 실행 ;; evmlogger -? => 사용법 확인
evmchmgr :: evmchmgr :: EVM 채널 관리자. ::  :: evmchmgr => 실행 ;; evmchmgr -? => 사용법 확인
evmd :: evmd :: EVM 데몬(evmd). 이벤트를 받아 전달한다. ::  :: evmd => 실행 ;; evmd -? => 사용법 확인
`,
  },
];
