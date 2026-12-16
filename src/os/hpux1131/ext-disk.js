// 디스크, LVM, 파일시스템, VxVM/VxFS, 백업, 장치 도구.
export const groups = [
  {
    name: 'LVM 추가 명령',
    lines: `
pvchange :: pvchange [-a y|n|N] [-A y|n] [-s] [-t 초] PV경로 :: PV의 속성(할당 허용, 자동 백업, I/O 시간 제한)을 바꾼다. :: -a => 할당 허용(y/n) ;; -A => 설정 자동 백업 ;; -t => I/O 타임아웃 초 ;; -s => 대체 링크 수동 선택 :: pvchange -a n /dev/disk/disk4 => 새 할당 막기 ;; pvchange -t 60 /dev/disk/disk4 => 타임아웃 60초
pvremove :: pvremove [-f] [-y] PV경로 :: PV의 LVM 헤더를 지워 LVM 디스크가 아니게 만든다. :: -f => 강제 ;; -y => 질문 없이 진행 :: pvremove /dev/rdisk/disk4 => LVM 정보 삭제 ;; pvremove -f /dev/rdisk/disk4 => 강제 삭제
pvck :: pvck [-B] [-f] [-y] PV경로 :: PV의 LVM 메타데이터를 점검한다. :: -B => 부트 영역 점검 ;; -f => 강제 :: pvck /dev/rdisk/disk4 => 메타데이터 점검 ;; pvck -B /dev/rdisk/disk1_p2 => 부트 영역
vgreduce :: vgreduce [-A y|n] [-f] /dev/vgNN PV경로... :: 볼륨 그룹에서 PV를 뺀다. 그 PV에 할당된 익스텐트가 없어야 한다. :: -f => 장애 PV 강제 제거 ;; -A => 설정 자동 백업 :: vgreduce /dev/vg01 /dev/disk/disk4 => PV 제거 ;; vgreduce -f /dev/vg01 => 접근 불가 PV 모두 제거
vgscan :: vgscan [-a] [-B] [-k] [-N] [-p] [-v] :: 디스크를 스캔해 /etc/lvmtab 에 없는 볼륨 그룹을 찾거나 재구성한다. :: -v => 자세히 ;; -p => 변경 없이 미리보기 ;; -a => 에이전트 장치 대상 :: vgscan -v => 스캔 ;; vgscan -p -v => 미리보기
vgsync :: vgsync [-P] [-T] /dev/vgNN :: 미러된 논리 볼륨의 오래된 복사본을 동기화한다. :: -P => 병렬 동기화 ;; -T => 스레드 수 :: vgsync /dev/vg01 => 동기화 ;; vgsync -P /dev/vg01 => 병렬
vgchgid :: vgchgid [-f] [-P 파일] PV경로... :: 복제한 디스크 세트의 VGID를 바꿔서 원본과 같은 서버에서 import 할 수 있게 한다. :: -f => 강제 ;; -P => PV 목록 파일 :: vgchgid /dev/rdisk/disk8 => VGID 변경 ;; vgchgid -f /dev/rdisk/disk8 => 강제
vgmodify :: vgmodify [-r] [-a] [-p 최대PV] [-e 최대PE] [-t] [-n] [-v] [-E] [-B y|n] /dev/vgNN :: 볼륨 그룹의 최대 PV 수, 최대 PE 수 같은 값을 재구성 없이 바꾼다. :: -r => 미리보기 ;; -t => 최대값 후보 표시 ;; -e => 최대 PE 수 ;; -p => 최대 PV 수 ;; -v => 자세히 :: vgmodify -t -v /dev/vg01 => 후보 값 확인 ;; vgmodify -r -e 20000 /dev/vg01 => 변경 미리보기
lvmerge :: lvmerge 분리LV 원본LV :: lvsplit으로 나눈 미러 복사본을 다시 합친다. :: ::  lvmerge /dev/vg01/data_bk /dev/vg01/data => 합치기 ;; lvmerge -? => 사용법
lvsplit :: lvsplit [-s 접미사] [-l] /dev/vgNN/lv :: 미러 LV의 복사본 하나를 떼어 백업용 LV로 만든다. :: -s => 새 LV 이름 접미사 ;; -l => 분리 후 일관성 유지 :: lvsplit /dev/vg01/data => 복사본 분리 ;; lvsplit -s _bk /dev/vg01/data => 접미사 지정
lvsync :: lvsync [-T] /dev/vgNN/lv... :: 논리 볼륨의 미러를 동기화한다. :: -T => 병렬 동기화 :: lvsync /dev/vg01/data => 동기화 ;; lvsync -T /dev/vg01/data => 병렬
lvrmboot :: lvrmboot [-r] [-v] [-A y|n] /dev/vgNN :: 부트 정보에서 루트, 스왑, 덤프 볼륨 지정을 제거한다. :: -r => 루트 제거 ;; -v => 자세히 :: lvrmboot -r /dev/vg00 => 루트 지정 해제 ;; lvrmboot -v /dev/vg00 => 자세히
lvmchk :: lvmchk :: LVM 메타데이터의 일관성을 점검한다. ::  :: lvmchk => 실행 ;; lvmchk -? => 사용법 확인
lvmadm :: lvmadm :: 시스템이 지원하는 LVM 버전과 한계값을 보여 준다. ::  :: lvmadm => 실행 ;; lvmadm -? => 사용법 확인
lvmpud :: lvmpud :: LVM의 PV 이벤트(경로 변경) 처리용 데몬. ::  :: lvmpud => 실행 ;; lvmpud -? => 사용법 확인
`,
  },
  {
    name: '장치·디스크·부팅',
    lines: `
scsictl :: scsictl [-a] [-c 명령] [-m 모드[=값]] 장치 :: SCSI 장치의 모드 페이지를 조회하고 바꾼다. 11i v3에서는 scsimgr를 권한다. :: -a => 모든 모드 ;; -m => 모드 조회와 설정 ;; -c => 명령 실행 :: scsictl -a /dev/rdisk/disk1 => 모드 보기 ;; scsictl -m queue_depth /dev/rdisk/disk1 => 큐 깊이
pdc :: pdc :: 프로세서 의존 코드(펌웨어) 정보 확인 및 부팅 경로 설정. ::  :: pdc => 실행 ;; pdc -? => 사용법 확인
idisk :: idisk [-p] [-w] [-f 파티션파일] 디스크 :: Integrity(IA-64) 디스크를 EFI, HPUX, HPSERVICE 파티션으로 나눈다. :: -p => 현재 파티션 표시 ;; -w => 쓰기 ;; -f => 파티션 설정 파일 :: idisk -p /dev/rdisk/disk1 => 파티션 보기 ;; idisk -f /tmp/partfile -w /dev/rdisk/disk1 => 파티션 쓰기
efi_ls :: efi_ls [-d 장치] [경로] :: EFI 파티션의 파일 목록을 본다. :: -d => 장치 파일 :: efi_ls -d /dev/rdisk/disk1_p1 => EFI 루트 ;; efi_ls -d /dev/rdisk/disk1_p1 /EFI/HPUX => 하위 디렉터리
efi_cp :: efi_cp [-d 장치] [-u] 원본 대상 :: EFI 파티션과 일반 파일시스템 사이에 파일을 복사한다. :: -d => 장치 ;; -u => 텍스트 변환 :: efi_cp -d /dev/rdisk/disk1_p1 /tmp/auto /EFI/HPUX/AUTO => AUTO 파일 쓰기 ;; efi_cp -d /dev/rdisk/disk1_p1 /EFI/HPUX/AUTO /tmp/auto.bak => 읽기
efi_mkdir :: efi_mkdir [-d 장치] 디렉터리 :: EFI 파티션에 디렉터리를 만든다. :: -d => 장치 :: efi_mkdir -d /dev/rdisk/disk1_p1 /EFI/HPUX/BK => 디렉터리 생성 ;; efi_mkdir -d /dev/rdisk/disk1_p1 /EFI/TEST => 다른 디렉터리
efi_rm :: efi_rm [-d 장치] 파일... :: EFI 파티션의 파일을 지운다. :: -d => 장치 :: efi_rm -d /dev/rdisk/disk1_p1 /EFI/HPUX/AUTO => 파일 삭제 ;; efi_rm -d /dev/rdisk/disk1_p1 /EFI/TEST/a => 다른 파일
efi_rmdir :: efi_rmdir [-d 장치] 디렉터리 :: EFI 파티션의 빈 디렉터리를 지운다. :: -d => 장치 :: efi_rmdir -d /dev/rdisk/disk1_p1 /EFI/HPUX/BK => 삭제 ;; efi_rmdir -d /dev/rdisk/disk1_p1 /EFI/TEST => 다른 디렉터리
efi_fsinit :: efi_fsinit -d 장치 :: EFI 파티션의 파일시스템을 초기화한다. :: -d => 장치 :: efi_fsinit -d /dev/rdisk/disk1_p1 => 초기화 ;; efi_fsinit -d /dev/rdisk/disk2_p1 => 다른 디스크
hpux :: hpux [-i] [부팅모드] [경로] :: HP-UX 초기 부트 로더 명령(EFI 쉘 또는 ISL에서 실행). :: -lq => 쿼럼 무시 ;; -is => 싱글 유저 ;; -lm => LVM 유지 보수 모드 :: hpux => 기본 부팅 ;; hpux -is => 싱글 유저 부팅
isl :: isl :: PA-RISC 서버의 초기 시스템 로더. 부팅 경로에서 hpux 명령을 받는다. ::  :: isl => 실행 ;; isl -? => 사용법 확인
lifls :: lifls [-c] [-l] [-i] 장치 :: LIF(Logical Interchange Format) 볼륨의 파일 목록을 본다. PA-RISC 부트 영역에 쓴다. :: -l => 자세히 ;; -c => 코드 형태 :: lifls /dev/rdisk/disk1 => LIF 목록 ;; lifls -l /dev/rdisk/disk1 => 자세히
lifcp :: lifcp [-r|-a] 원본 대상 :: LIF 볼륨과 일반 파일 사이에 파일을 복사한다. :: -r => 원시 모드 ;; -a => ASCII :: lifcp /dev/rdisk/disk1:AUTO /tmp/AUTO => AUTO 꺼내기 ;; lifcp -r /tmp/AUTO /dev/rdisk/disk1:AUTO => 쓰기
lifinit :: lifinit [-v] [-n 이름] [-K 크기] 장치 :: LIF 볼륨을 초기화한다. :: -n => 볼륨 이름 ;; -K => 크기(KB) :: lifinit /dev/rdisk/disk1 => 초기화 ;; lifinit -K 2048 /dev/rdisk/disk1 => 크기 지정
lifrename :: lifrename 장치:이전 장치:새이름 :: LIF 파일 이름을 바꾼다. :: ::  lifrename /dev/rdisk/disk1:AUTO /dev/rdisk/disk1:AUTO.BK => 이름 변경 ;; lifrename -? => 사용법
lifrm :: lifrm 장치:파일 :: LIF 볼륨의 파일을 지운다. :: ::  lifrm /dev/rdisk/disk1:AUTO => 삭제 ;; lifrm -? => 사용법
mediainit :: mediainit [-v] [-i 인터리브] [-f 형식] 장치 :: 디스크나 테이프 매체를 초기화(포맷)한다. :: -v => 자세히 ;; -f => 형식 :: mediainit /dev/rdisk/disk4 => 초기화 ;; mediainit -v /dev/rdisk/disk4 => 자세히
fcmsutil :: fcmsutil 장치 [옵션] :: Fibre Channel HBA 정보, 포트 상태, 통계를 조회한다. :: -? => 사용법 ;; get_stats => 통계 ;; npiv_info => NPIV 정보 ;; vpd => 제품 정보 ;; echo => 연결 테스트 :: fcmsutil /dev/fcd0 => HBA 정보 ;; fcmsutil /dev/fcd0 get_stats => 통계
iscsiutil :: iscsiutil :: iSCSI 개시자(initiator)를 설정한다. ::  :: iscsiutil => 실행 ;; iscsiutil -? => 사용법 확인
td :: td :: 장치 진단 도구. 지원 장치 상태를 확인한다. ::  :: td => 실행 ;; td -? => 사용법 확인
stm :: stm [-t] [-x] [-c] :: Support Tools Manager. 하드웨어 진단과 점검 도구(cstm, mstm, xstm과 같은 제품). :: -c => 명령줄 모드 ;; -t => 터미널 모드 :: stm => 시작 ;; stm -c => 명령줄
cstm :: cstm [-f 명령파일] [-F] :: Support Tools Manager의 명령줄 인터페이스. 장치 정보와 로그 조회에 쓴다. :: -f => 명령 파일 ;; -F => 이전 실행 결과 :: cstm => 시작 ;; cstm -f /tmp/stm.cmd => 명령 파일로 실행
mstm :: mstm :: Support Tools Manager의 메뉴 인터페이스(텍스트 메뉴). :: ::  mstm => 메뉴 시작 ;; mstm -? => 사용법
xstm :: xstm [-display 호스트:0] :: Support Tools Manager의 X11 그래픽 인터페이스. :: -display => 표시 서버 :: xstm => 시작 ;; xstm -display 10.1.70.5:0 => 원격 표시
autopush :: autopush :: STREAMS 장치에 자동으로 올릴 모듈을 설정한다. ::  :: autopush => 실행 ;; autopush -? => 사용법 확인
strchg :: strchg :: STREAMS 스택의 모듈을 올리거나 내린다. ::  :: strchg => 실행 ;; strchg -? => 사용법 확인
strclean :: strclean :: STREAMS 오류 로그를 정리한다. ::  :: strclean => 실행 ;; strclean -? => 사용법 확인
strerr :: strerr :: STREAMS 오류 로그 데몬. 오류를 /var/adm/streams 에 기록한다. ::  :: strerr => 실행 ;; strerr -? => 사용법 확인
strvf :: strvf :: STREAMS 구성을 검증한다. ::  :: strvf => 실행 ;; strvf -? => 사용법 확인
`,
  },
  {
    name: '파일시스템 점검·관리',
    lines: `
fsdb :: fsdb [-F 종류] [-p 프롬프트] [-z 번호] 장치 :: 파일시스템 디버거. inode 구조를 직접 보고 고친다. 위험하므로 마운트 해제 후 쓴다. :: -F => 파일시스템 종류 ;; -p => 프롬프트 ;; -z => inode 번호 :: fsdb -F vxfs /dev/vg01/rdata => vxfs 열기 ;; fsdb -F hfs /dev/vg00/rlvol4 => hfs 열기
fsirand :: fsirand [-F 종류] [-p] 장치 :: inode의 generation 번호를 난수로 다시 채운다. NFS 공유 FS 보안용. :: -p => 현재 값 출력 ;; -F => 종류 :: fsirand -p /dev/vg01/rdata => 값 보기 ;; fsirand /dev/vg01/rdata => 재설정
fsclean :: fsclean [-F 종류] [-v] 장치 :: 파일시스템이 정상 마운트 해제 상태인지(clean) 확인한다. :: -v => 자세히 ;; -F => 종류 :: fsclean /dev/vg00/rlvol3 => 상태 확인 ;; fsclean -v /dev/vg01/rdata => 자세히
fsdaemon :: fsdaemon :: 파일시스템 점검 보조 데몬. ::  :: fsdaemon => 실행 ;; fsdaemon -? => 사용법 확인
fstadm :: fstadm :: /etc/fstab 항목을 정리하고 관련 설정을 확인한다. ::  :: fstadm => 실행 ;; fstadm -? => 사용법 확인
ff :: ff [-F 종류] [-a 일수] [-c 일수] [-i inode,...] [-l] [-m 일수] [-n 파일] [-p 접두어] [-s] [-u] 장치 :: 파일시스템 안의 파일 이름 목록을 inode 순으로 출력한다. :: -a => 접근 후 N일 이내 ;; -m => 수정 후 N일 이내 ;; -i => inode 지정 ;; -l => 링크 정보 ;; -s => 크기 ;; -u => 소유자 :: ff -F vxfs /dev/vg01/rdata => 전체 목록 ;; ff -F vxfs -m 1 /dev/vg01/rdata => 1일 이내 변경
ncheck :: ncheck [-F 종류] [-a] [-i inode,...] [-s] 장치 :: inode 번호에 대응하는 경로 이름을 찾는다. :: -i => inode 지정 ;; -a => . 과 .. 포함 ;; -s => 특수 파일과 setuid만 :: ncheck -F vxfs -i 1234 /dev/vg01/rdata => inode로 경로 찾기 ;; ncheck -F vxfs -s /dev/vg00/rlvol3 => setuid 파일
clri :: clri [-F 종류] 장치 inode... :: inode를 지운다(0으로 채운다). 복구 작업 직전 단계에서 쓴다. :: -F => 종류 :: clri /dev/vg01/rdata 1234 => inode 지우기 ;; clri -F hfs /dev/vg00/rlvol4 55 => hfs inode
dcopy :: dcopy :: 파일시스템을 inode 재배치와 단편 정리 없이 새 장치로 복사해 디렉터리 순서를 최적화한다. ::  :: dcopy => 실행 ;; dcopy -? => 사용법 확인
dumpfs :: dumpfs 장치 :: 슈퍼블록과 실린더 그룹 정보를 출력한다. :: ::  dumpfs /dev/vg00/rlvol3 => 슈퍼블록 ;; dumpfs /dev/vg01/rdata => 데이터 볼륨
quot :: quot [-F 종류] [-acfnv] [장치] :: 파일시스템에서 사용자별 점유 블록 수를 보여 준다. :: -a => 마운트된 모든 FS ;; -c => 크기별 ;; -f => 파일 수 포함 ;; -n => ncheck와 결합 ;; -v => 오래된 파일 수 :: quot -a => 전체 ;; quot -f /dev/vg01/data => 파일 수 포함
tunefs :: tunefs [-F 종류] [-a 수] [-d 수] [-e 수] [-m 퍼센트] [-o s|t] 장치 :: HFS 파일시스템의 튜닝 값을 바꾼다. :: -m => 예약 공간 퍼센트 ;; -a => 연속 블록 수 ;; -o => 최적화 방식 ;; -e => 파일당 최대 블록 :: tunefs -m 5 /dev/vg00/rlvol4 => 예약 5% ;; tunefs -o t /dev/vg00/rlvol4 => 시간 최적화
mountall :: mountall [-F 종류] [-l|-r] [-f 파일] [-n] :: /etc/fstab의 파일시스템을 한꺼번에 마운트한다. :: -l => 로컬만 ;; -r => 원격만 ;; -F => 종류 ;; -f => fstab 대체 파일 :: mountall => 전체 마운트 ;; mountall -l => 로컬만
umountall :: umountall [-F 종류] [-k] [-l|-r] :: 마운트된 파일시스템을 한꺼번에 해제한다. :: -k => 사용 프로세스 종료 ;; -l => 로컬 ;; -r => 원격 :: umountall => 전체 해제 ;; umountall -k => 사용 프로세스 종료
mount_cdfs :: mount_cdfs [-o 옵션] 장치 위치 :: CD-ROM/DVD(cdfs)를 마운트한다. :: -o => 옵션(ro, rr 등) :: mount_cdfs /dev/disk/disk3 /cdrom => 마운트 ;; mount -F cdfs /dev/disk/disk3 /cdrom => mount로 같은 동작
mount_hfs :: mount_hfs [-o 옵션] 장치 위치 :: HFS 파일시스템을 마운트한다. :: -o => 옵션 :: mount_hfs /dev/vg00/lvol4 /home => 마운트 ;; mount -F hfs /dev/vg00/lvol4 /home => mount로 같은 동작
mount_lofs :: mount_lofs 원본디렉터리 위치 :: 디렉터리를 다른 위치에 루프백으로 마운트한다. :: ::  mount_lofs /usr/local /mnt/local => 루프백 ;; mount -F lofs /usr/local /mnt/local => mount로 같은 동작
mount_nfs :: mount_nfs [-o 옵션] 서버:경로 위치 :: NFS 파일시스템을 마운트한다. :: -o => 옵션(vers, proto, hard, soft, rsize, wsize 등) :: mount_nfs -o vers=3 srv1:/export /mnt => NFS v3 ;; mount -F nfs srv1:/export /mnt => mount로 같은 동작
mount_cachefs :: mount_cachefs [-o 옵션] 백파일시스템 위치 :: CacheFS 파일시스템을 마운트한다. :: -o => 옵션(backfstype, cachedir 등) :: mount_cachefs -o backfstype=nfs,cachedir=/cache srv1:/e /mnt => CacheFS 마운트 ;; mount -F cachefs -o backfstype=nfs srv1:/e /mnt => mount로 같은 동작
cfsadmin :: cfsadmin -c|-d|-l|-u|-s 인자 :: CacheFS 캐시를 만들고 관리한다. :: -c => 캐시 생성 ;; -d => 삭제 ;; -l => 목록 ;; -u => 갱신 :: cfsadmin -c /cache => 캐시 생성 ;; cfsadmin -l /cache => 목록
cachefsstat :: cachefsstat [-z] [경로] :: CacheFS 적중률 통계를 출력한다. :: -z => 통계 초기화 :: cachefsstat => 전체 ;; cachefsstat /mnt => 특정 마운트
cachefspack :: cachefspack [-p|-u|-i|-s|-f] 경로 :: CacheFS 캐시에 항상 유지할 파일을 고정한다. :: -p => 고정 ;; -u => 고정 해제 ;; -i => 고정 목록 :: cachefspack -p /mnt/data => 고정 ;; cachefspack -i => 목록
fsck_hfs :: fsck_hfs [-F hfs] [-y|-n] [-p] 장치 :: HFS 파일시스템 점검(fsck -F hfs와 같은 동작). :: -y => 모두 yes ;; -n => 모두 no ;; -p => 자동 복구 :: fsck_hfs -n /dev/vg00/rlvol4 => 점검만 ;; fsck -F hfs -n /dev/vg00/rlvol4 => fsck로 같은 동작
newfs_hfs :: newfs_hfs [-b 크기] [-f 크기] [-L] 장치 :: HFS 파일시스템을 만든다. :: -b => 블록 크기 ;; -f => 단편 크기 ;; -L => 긴 파일 이름 :: newfs_hfs /dev/vg01/rdata => 생성 ;; newfs -F hfs /dev/vg01/rdata => newfs로 같은 동작
volcopy :: volcopy [-F 종류] [-a] [-s] 파일시스템 원본 볼륨 대상 볼륨 :: 레이블이 있는 파일시스템을 장치 사이로 복사한다. :: -a => 확인 질문 ;; -s => 크기 확인 :: volcopy -F hfs data /dev/vg01/rdata vol1 /dev/vg02/rdata vol2 => 복사 ;; volcopy -a data /dev/vg01/rdata vol1 /dev/vg02/rdata vol2 => 확인 질문
vxfsconvert :: vxfsconvert [-s|-e|-y|-n] 장치 :: HFS 파일시스템을 VxFS로 변환한다. :: -s => 변환 후 적용 안 함 ;; -e => 오류 시 종료 ;; -y => 모두 yes ;; -n => 모두 no :: vxfsconvert /dev/vg01/rdata => 변환 ;; vxfsconvert -e /dev/vg01/rdata => 오류 시 종료
vxupgrade :: vxupgrade [-n 버전] [-r 장치] 위치 :: VxFS의 디스크 레이아웃 버전을 확인하거나 올린다. :: -n => 새 버전 ;; -r => raw 장치 :: vxupgrade /data => 현재 버전 ;; vxupgrade -n 7 /data => 버전 7로
vxfsstat :: vxfsstat [-b|-i|-v|-w] 위치 :: VxFS의 버퍼, inode, I/O 통계를 보여 준다. :: -b => 버퍼 캐시 ;; -i => inode 캐시 ;; -v => 전체 상세 ;; -w => 시간 간격 :: vxfsstat /data => 기본 통계 ;; vxfsstat -b /data => 버퍼 통계
vxtunefs :: vxtunefs [-s] [-f 파일] [-o 매개변수=값] 위치 :: VxFS의 I/O 튜닝 값(read_pref_io, write_pref_io 등)을 보고 바꾼다. :: -o => 매개변수 설정 ;; -s => 설정 저장 :: vxtunefs /data => 현재 값 ;; vxtunefs -o write_nstream=4 /data => 값 변경
vxdump :: vxdump [옵션] 장치 :: VxFS 파일시스템 백업(레벨 덤프). :: 0-9 => 덤프 레벨 ;; f => 출력 장치 ;; u => 기록 갱신 ;; v => 진행 표시 :: vxdump 0uf /dev/rmt/0m /data => 전체 백업 ;; vxdump 1uf /dev/rmt/0m /data => 증분 백업
vxrestore :: vxrestore [옵션] [파일...] :: vxdump로 백업한 내용을 복원한다. :: rf => 전체 복원 ;; xf => 일부 복원 ;; tf => 목록 보기 ;; i => 대화형 :: vxrestore tf /dev/rmt/0m => 목록 ;; vxrestore rf /dev/rmt/0m => 전체 복원
dump :: dump [옵션] 파일시스템 :: HFS 파일시스템 레벨 덤프(11i v3에서는 vxdump를 권한다). :: 0-9 => 덤프 레벨 ;; f => 장치 ;; u => 기록 갱신 :: dump 0uf /dev/rmt/0m /home => 전체 ;; dump 1uf /dev/rmt/0m /home => 증분
restore :: restore [옵션] [파일...] :: dump로 만든 백업을 복원한다. :: rf => 전체 ;; tf => 목록 ;; xf => 일부 ;; i => 대화형 :: restore tf /dev/rmt/0m => 목록 ;; restore xf /dev/rmt/0m ./etc/hosts => 일부 복원
`,
  },
  {
    name: 'VxVM·VxFS(Veritas)',
    lines: `
vxdisk :: vxdisk [-o 옵션] list|init|online|offline|rm|scandisks [디스크] :: VxVM 디스크를 조회하고 관리한다. :: list => 디스크 목록 ;; init => 초기화 ;; online => 온라인 ;; offline => 오프라인 ;; scandisks => 다시 스캔 :: vxdisk list => 목록 ;; vxdisk -o alldgs list => 모든 디스크 그룹 포함
vxdg :: vxdg [-g 그룹] list|init|import|deport|destroy|adddisk|rmdisk ... :: VxVM 디스크 그룹을 만들고 관리한다. :: list => 그룹 목록 ;; init => 새 그룹 ;; import => 가져오기 ;; deport => 내보내기 ;; adddisk => 디스크 추가 :: vxdg list => 그룹 목록 ;; vxdg import datadg => 그룹 가져오기
vxprint :: vxprint [-g 그룹] [-ht] [-v|-p|-s|-d] [객체] :: VxVM 객체(볼륨, 플렉스, 서브디스크)의 구성을 보여 준다. :: -g => 디스크 그룹 ;; -h => 계층 구조 ;; -t => 표 형식 ;; -v => 볼륨만 :: vxprint -ht => 전체 계층 ;; vxprint -g datadg -v => 볼륨만
vxassist :: vxassist [-g 그룹] make|remove|growto|growby|shrinkto|mirror|snapshot ... :: 볼륨을 만들고, 늘리고, 미러링한다. 고수준 관리 도구. :: make => 볼륨 생성 ;; growto => 지정 크기로 확장 ;; mirror => 미러 추가 ;; remove => 삭제 :: vxassist -g datadg make vol01 1g => 1GB 볼륨 ;; vxassist -g datadg growto vol01 2g => 2GB로 확장
vxvol :: vxvol [-g 그룹] start|stop|startall|stopall|set|rdpol ... :: 볼륨의 시작, 정지, 읽기 정책을 관리한다. :: start => 시작 ;; stop => 정지 ;; startall => 전체 시작 ;; rdpol => 읽기 정책 :: vxvol -g datadg start vol01 => 시작 ;; vxvol -g datadg stop vol01 => 정지
vxinfo :: vxinfo [-g 그룹] [-p] [볼륨] :: 볼륨의 상태를 간단히 요약한다. :: -g => 그룹 ;; -p => 플렉스 정보 :: vxinfo => 전체 볼륨 ;; vxinfo -g datadg vol01 => 특정 볼륨
vxstat :: vxstat [-g 그룹] [-i 초] [-c 횟수] [-d|-v|-p|-s] [객체] :: VxVM 객체의 I/O 통계를 보여 준다. :: -i => 간격(초) ;; -c => 횟수 ;; -d => 디스크 ;; -v => 볼륨 :: vxstat -g datadg => 통계 ;; vxstat -g datadg -i 5 -c 3 => 5초 간격 3번
vxtask :: vxtask [-l] [-h] list|monitor|pause|resume|abort [작업] :: 진행 중인 VxVM 작업(재동기화, 재구성)을 조회하고 제어한다. :: list => 작업 목록 ;; monitor => 감시 ;; abort => 중단 ;; -l => 길게 :: vxtask list => 작업 목록 ;; vxtask monitor => 진행 감시
vxdctl :: vxdctl [mode|enable|disable|license|support|stop|-k stop] :: vxconfigd 데몬의 모드와 상태를 확인하고 제어한다. :: mode => 현재 모드 ;; enable => 활성 ;; license => 라이선스 ;; support => 지원 버전 :: vxdctl mode => 모드 확인 ;; vxdctl enable => 디스크 다시 인식
vxrecover :: vxrecover [-g 그룹] [-b] [-s] [-n] [볼륨...] :: 디스크 복구 후 볼륨을 재동기화하고 시작한다. :: -b => 백그라운드 ;; -s => 시작만 ;; -n => 재동기화 안 함 ;; -g => 그룹 :: vxrecover -g datadg -sb => 시작과 백그라운드 복구 ;; vxrecover -s => 볼륨 시작
vxdiskadm :: vxdiskadm :: 메뉴로 VxVM 디스크를 추가, 제거, 교체하는 대화형 도구. :: ::  vxdiskadm => 메뉴 시작 ;; vxdiskadm -? => 사용법
vxdiskadd :: vxdiskadd 디스크... :: 디스크를 VxVM 제어로 가져와 디스크 그룹에 넣는다. :: ::  vxdiskadd disk4 => 디스크 추가 ;; vxdiskadd -? => 사용법
vxedit :: vxedit [-g 그룹] [-f] [-r] set|rm|rename ... :: VxVM 객체의 속성을 바꾸고 지운다. :: -r => 하위 객체까지 ;; -f => 강제 :: vxedit -g datadg rm vol01 => 볼륨 삭제 ;; vxedit -g datadg rename vol01 vol02 => 이름 변경
vxmake :: vxmake [-g 그룹] [-d 설명파일] sd|plex|vol 이름 ... :: 서브디스크, 플렉스, 볼륨을 직접 구성한다. :: -d => 설명 파일 ;; sd => 서브디스크 ;; plex => 플렉스 ;; vol => 볼륨 :: vxmake -g datadg -d /tmp/desc => 설명 파일 사용 ;; vxmake -g datadg sd sd01 disk=d1 len=1g => 서브디스크
vxplex :: vxplex [-g 그룹] att|dis|det|mv|cp|rm 인자 :: 볼륨에 플렉스(미러)를 붙이고 떼는 저수준 도구. :: att => 붙이기 ;; dis => 분리 ;; det => 끊기 ;; rm => 삭제 :: vxplex -g datadg att vol01 vol01-02 => 플렉스 붙이기 ;; vxplex -g datadg dis vol01-02 => 분리
vxsd :: vxsd [-g 그룹] assoc|dis|mv|split|join 인자 :: 서브디스크를 플렉스에 연결, 분리, 이동한다. :: assoc => 연결 ;; dis => 분리 ;; mv => 이동 :: vxsd -g datadg assoc vol01-01 sd01 => 연결 ;; vxsd -g datadg dis sd01 => 분리
vxmend :: vxmend [-g 그룹] fix|off|on|clear ... :: 플렉스나 볼륨의 상태를 수동으로 고친다. :: fix => 상태 조정 ;; off => 플렉스 끄기 ;; on => 켜기 ;; clear => 상태 초기화 :: vxmend -g datadg off vol01-01 => 플렉스 끄기 ;; vxmend -g datadg fix clean vol01-01 => clean 상태로
vxresize :: vxresize [-g 그룹] [-F 종류] [-b] 볼륨 새크기 :: 볼륨과 그 위의 파일시스템 크기를 함께 바꾼다. :: -F => 파일시스템 종류 ;; -b => 백그라운드 :: vxresize -g datadg -F vxfs vol01 2g => 2GB로 변경 ;; vxresize -g datadg -F vxfs vol01 +500m => 500MB 확장
vxevac :: vxevac [-g 그룹] 원본디스크 [대상디스크] :: 디스크의 서브디스크를 다른 디스크로 옮긴다. :: -g => 그룹 :: vxevac -g datadg disk01 disk02 => 이동 ;; vxevac -g datadg disk01 => 자동 선택
vxrelocd :: vxrelocd :: 디스크 장애 시 서브디스크를 자동 재배치하는 데몬. ::  :: vxrelocd => 실행 ;; vxrelocd -? => 사용법 확인
vxconfigd :: vxconfigd :: VxVM 구성 데몬. 구성 정보를 커널과 동기화한다. ::  :: vxconfigd => 실행 ;; vxconfigd -? => 사용법 확인
vxdisksetup :: vxdisksetup -i 디스크 [format=cdsdisk|hpdisk] :: 디스크를 VxVM에서 쓸 수 있도록 초기화한다. :: -i => 초기화 ;; format= => 디스크 형식 :: vxdisksetup -i disk4 => 초기화 ;; vxdisksetup -i disk4 format=cdsdisk => cdsdisk 형식
vxlicrep :: vxlicrep [-e] [-s] :: Veritas 라이선스 정보를 보여 준다. :: -e => 만료 정보 ;; -s => 요약 :: vxlicrep => 전체 ;; vxlicrep -e => 만료 보기
vxlicinst :: vxlicinst [-k 키] :: Veritas 라이선스 키를 설치한다. :: -k => 라이선스 키 :: vxlicinst -k XXXX-XXXX => 키 설치 ;; vxlicinst => 대화형
vxdmpadm :: vxdmpadm list|getsubpaths|listenclosure|iostat|start|stop|setattr ... :: DMP(다중 경로)의 구성과 상태를 보여 주고 제어한다. :: listenclosure => 인클로저 목록 ;; getsubpaths => 하위 경로 ;; iostat => 경로별 I/O ;; setattr => 속성 변경 :: vxdmpadm listenclosure all => 인클로저 목록 ;; vxdmpadm getsubpaths ctlr=c2 => 컨트롤러 경로
vxprivutil :: vxprivutil [-g 그룹] [-d] scan|dumpconfig|list 디스크 :: VxVM 디스크의 private 영역을 읽고 덤프한다. :: scan => 영역 읽기 ;; dumpconfig => 구성 덤프 ;; list => 목록 :: vxprivutil scan /dev/rdisk/disk4 => 영역 확인 ;; vxprivutil dumpconfig /dev/rdisk/disk4 => 구성 덤프
vxenable :: vxenable [-g 그룹] [-r] 볼륨 :: 비활성 VxVM 볼륨을 켠다. :: -g => 그룹 ;; -r => 재귀 :: vxenable -g datadg vol01 => 볼륨 켜기 ;; vxenable -g datadg -r => 전체
vxsnap :: vxsnap [-g 그룹] prepare|make|refresh|restore|dis|reattach ... :: 볼륨의 스냅샷(공간 최적화, 전체 크기)을 만든다. :: prepare => 준비 ;; make => 생성 ;; refresh => 갱신 ;; restore => 복원 :: vxsnap -g datadg prepare vol01 => 준비 ;; vxsnap -g datadg make source=vol01/newvol=snap01 => 스냅샷 생성
vxcached :: vxcached :: 캐시 객체의 자동 확장을 관리하는 데몬. ::  :: vxcached => 실행 ;; vxcached -? => 사용법 확인
vxdco :: vxdco :: 볼륨의 데이터 변경 객체(DCO) 정보를 확인하고 바꾼다. ::  :: vxdco => 실행 ;; vxdco -? => 사용법 확인
`,
  },
];
