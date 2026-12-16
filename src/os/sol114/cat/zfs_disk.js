// 디스크·파일시스템·SVM·COMSTAR·공유 명령
export const zfsDisk = String.raw`
## 디스크·ZFS | 8
fdisk § fdisk [-ginW] [-b 마스터부트] [-F 파일] [-I|-n|-o|-s] 장치 § x86 디스크의 fdisk 파티션을 본다·바꾼다. SPARC 에서는 쓰지 않는다. § -g=>디스크 지오메트리 출력 ;; -W=>설정을 파일로 ;; -F=>파일의 설정 사용 ;; -n=>레이블만 § fdisk -W - /dev/rdsk/c1t0d0p0=>현재 설정 ;; fdisk -g /dev/rdsk/c1t0d0p0=>지오메트리
fmthard § fmthard -s 파일|- [-u] [-n] 장치 § 디스크 레이블(VTOC)을 파일 내용으로 쓴다. § -s=>VTOC 파일 ;; -n=>쓰지 않고 확인만 ;; -u=>부트 정보 갱신 § prtvtoc /dev/rdsk/c1t0d0s2 | fmthard -s - /dev/rdsk/c1t1d0s2=>레이블 복사 ;; fmthard -n -s /tmp/vtoc /dev/rdsk/c1t1d0s2=>확인만
newfs § newfs [-Nv] [-b 크기] [-i 바이트] [-m 비율] [-T] 장치 § UFS 파일시스템을 만든다. § -N=>만들지 않고 파라미터만 출력 ;; -v=>mkfs 명령 표시 ;; -b=>블록 크기 § newfs -N /dev/rdsk/c1t3d0s0=>시험 ;; newfs /dev/rdsk/c1t3d0s0=>생성
mkfs § mkfs [-F 유형] [-V] [-m] [-o 옵션] 장치 § 파일시스템을 만든다. 보통 newfs 나 zfs create 를 쓴다. § -F=>유형 ;; -m=>생성 명령 출력 ;; -V=>명령만 출력 § mkfs -F ufs -m /dev/rdsk/c1t3d0s0=>생성 명령 보기 ;; mkfs -F pcfs /dev/rdsk/c1t3d0p0:c=>PCFS 생성
fsck § fsck [-F 유형] [-m] [-n|N] [-y|Y] [장치...] § 파일시스템을 검사한다. UFS 가 대상이며 ZFS 에는 필요 없다. § -F=>유형 ;; -m=>검사 필요 여부만 ;; -n=>수정하지 않음 ;; -y=>모두 yes § fsck -F ufs -n /dev/rdsk/c1t3d0s0=>읽기 전용 검사 ;; fsck -m /dev/rdsk/c1t3d0s0=>상태 확인
fsdb § fsdb [-F 유형] [-o 옵션] 장치 § 파일시스템 디버거. § -F=>유형 ;; -o=>옵션 § fsdb -F ufs /dev/rdsk/c1t3d0s0=>UFS 디버깅 ;; fsdb -o p=/ /dev/rdsk/c1t3d0s0=>프롬프트 지정
fsirand § fsirand [-p] 장치 § UFS inode 의 generation 번호를 무작위로 바꾼다. § -p=>번호만 출력 § fsirand -p /dev/rdsk/c1t3d0s0=>출력 ;; fsirand /dev/rdsk/c1t3d0s0=>변경
tunefs § tunefs [-a 수] [-d ms] [-e 수] [-m 비율] [-o s|t] 장치 § UFS 파라미터를 바꾼다. § -m=>예약 공간 비율 ;; -o=>s(공간)|t(시간) 최적화 ;; -a=>maxcontig § tunefs -m 5 /dev/rdsk/c1t3d0s0=>예약 5% ;; tunefs -o t /dev/rdsk/c1t3d0s0=>시간 최적화
growfs § growfs [-Nv] [-M 마운트지점] 장치 § UFS 를 마운트한 채로 키운다. § -N=>시험 ;; -M=>마운트 지점 § growfs -M /export/data /dev/rdsk/c1t3d0s0=>확장 ;; growfs -N -M /export/data /dev/rdsk/c1t3d0s0=>시험
lockfs § lockfs [-adefhnuw] [-c 문자열] [마운트지점...] § UFS 에 잠금을 걸어 일관된 백업이나 스냅샷을 만든다. § -w=>쓰기 잠금 ;; -u=>잠금 해제 ;; -f=>변경 내용 플러시 ;; -a=>접근 시각 변경 잠금 § lockfs=>현재 잠금 ;; lockfs -w /export/data=>쓰기 잠금
clri § clri 장치 inode § UFS 의 inode 를 지운다. § =>옵션 없음 § clri /dev/rdsk/c1t3d0s0 12=>inode 12 삭제 ;; clri /dev/rdsk/c1t3d0s0 2=>inode 2
labelit § labelit [-F 유형] 장치 [레이블 볼륨] § 파일시스템 레이블과 볼륨 이름을 보거나 붙인다. § -F=>유형 § labelit /dev/rdsk/c1t3d0s0=>현재 레이블 ;; labelit /dev/rdsk/c1t3d0s0 data vol1=>레이블 지정
volcopy § volcopy [-F 유형] 레이블 입력 입력볼륨 출력 출력볼륨 § 파일시스템을 볼륨 이름을 확인하며 복사한다. § -F=>유형 § volcopy -F ufs data /dev/rdsk/c1t3d0s0 v1 /dev/rdsk/c1t4d0s0 v2=>복사 ;; volcopy -F ufs data /dev/rdsk/c1t3d0s0 v1 /dev/rmt/0 t1=>테이프로
mountall § mountall [-F 유형] [-l|-r] [파일] § /etc/vfstab 의 파일시스템을 마운트한다. § -l=>로컬만 ;; -r=>원격만 ;; -F=>유형 § mountall -l=>로컬 마운트 ;; mountall -F ufs=>UFS 만
umountall § umountall [-k] [-l|-r] [-F 유형] § 마운트된 파일시스템을 모두 해제한다. § -k=>사용 프로세스 종료 ;; -l=>로컬 ;; -r=>원격 § umountall -l=>로컬 해제 ;; umountall -r=>원격 해제
mount_ufs § mount_ufs [-o 옵션] 장치 마운트지점 § UFS 를 마운트한다. § -o=>옵션(ro, rw, logging 등) § mount -F ufs -o ro /dev/dsk/c1t3d0s0 /mnt=>읽기 전용 마운트 ;; mount -F ufs /dev/dsk/c1t3d0s0 /mnt=>마운트
mount_tmpfs § mount_tmpfs [-o 옵션] swap 마운트지점 § tmpfs 를 마운트한다. § -o=>옵션(size=) § mount -F tmpfs -o size=512m swap /mnt/ram=>크기 지정 ;; mount -F tmpfs swap /mnt/ram=>기본
mount_hsfs § mount_hsfs [-o 옵션] 장치 마운트지점 § ISO9660(HSFS) 파일시스템을 마운트한다. § -o=>옵션 § mount -F hsfs /dev/dsk/c0t0d0s0 /mnt=>CD 마운트 ;; mount -F hsfs -o ro /tmp/a.iso /mnt=>읽기 전용
mount_pcfs § mount_pcfs [-o 옵션] 장치:드라이브 마운트지점 § FAT 파일시스템을 마운트한다. § -o=>옵션 § mount -F pcfs /dev/dsk/c1t0d0p0:c /mnt=>FAT 마운트 ;; mount -F pcfs -o ro /dev/dsk/c1t0d0p0:c /mnt=>읽기 전용
mount_nfs § mount_nfs [-o 옵션] 서버:경로 마운트지점 § NFS 공유를 마운트한다. § -o=>옵션(vers=4, ro 등) § mount -F nfs -o vers=4 filer:/export /mnt=>NFSv4 ;; mount -F nfs filer:/export /mnt=>기본
mount_smbfs § mount_smbfs [-o 옵션] //사용자@서버/공유 마운트지점 § SMB 공유를 마운트한다. § -o=>옵션 § mount -F smbfs //kim@filer/data /mnt=>SMB 마운트 ;; mount -F smbfs -o noprompt //kim@filer/data /mnt=>묻지 않고
umount_smbfs § umount_smbfs 마운트지점 § SMB 마운트를 해제한다. § =>옵션 없음 § umount -F smbfs /mnt=>해제 ;; umount /mnt=>일반 해제
lofiadm § lofiadm [-a 파일 [장치]] [-d 파일|장치] [-l] [-C 알고리즘] § 파일을 블록 장치처럼 쓰는 lofi 장치를 관리한다. § -a=>장치 추가 ;; -d=>장치 삭제 ;; -l=>목록 ;; -C=>압축 § lofiadm -a /tmp/disk.img=>장치 만들기 ;; lofiadm=>목록
ramdiskadm § ramdiskadm [-a 이름 크기] [-d 이름] § RAM 디스크를 만들고 지운다. § -a=>추가 ;; -d=>삭제 § ramdiskadm -a rd1 100m=>100MB 만들기 ;; ramdiskadm=>목록
raidctl § raidctl [-l] [-c 디스크...] [-d] 볼륨 § 하드웨어 RAID 컨트롤러 볼륨을 관리한다. § -l=>목록 ;; -c=>생성 ;; -d=>삭제 § raidctl -l=>RAID 목록 ;; raidctl -l c1t0d0=>볼륨 상세
luxadm § luxadm probe|display|inquiry|led [옵션] § FC 장치와 어레이를 관리한다. § probe=>장치 탐색 ;; display=>정보 ;; inquiry=>조회 § luxadm probe=>FC 장치 탐색 ;; luxadm display /dev/rdsk/c1t0d0s2=>정보
fcinfo § fcinfo hba-port|remote-port|lu [옵션] § Fibre Channel HBA 포트와 LUN 을 본다. § hba-port=>HBA 포트 ;; remote-port=>원격 포트 ;; lu=>논리 장치 ;; -l=>자세히 § fcinfo hba-port=>HBA 목록 ;; fcinfo lu -v=>LUN 자세히
fcadm § fcadm [subcommand] [옵션] § FC 포트 관리 도구. § hba-port=>포트 정보 ;; logical-unit=>논리 장치 § fcadm hba-port=>포트 정보 ;; fcadm logical-unit=>LUN 정보
hbainfo § hbainfo [-iltvm] § HBA 정보를 본다. § -i=>어댑터 ;; -l=>링크 상태 ;; -t=>대상 § hbainfo -i=>HBA 정보 ;; hbainfo -l=>링크
mpathadm § mpathadm list|show [옵션] § 다중 경로(MPxIO) 장치와 초기자 포트를 본다. § list lu=>논리 장치 ;; show lu=>논리 장치 상세 ;; list initiator-port=>초기자 포트 § mpathadm list lu=>다중 경로 LUN ;; mpathadm show lu /dev/rdsk/c0t5000C500d0s2=>상세
stmsboot § stmsboot [-e|-d|-u|-L] [-D 드라이버] § 다중 경로 I/O(MPxIO)를 켜거나 끈다. 재부팅이 필요하다. § -e=>켜기 ;; -d=>끄기 ;; -u=>vfstab 갱신 ;; -L=>장치 이름 대응표 § stmsboot -L=>이름 대응 ;; stmsboot -e=>켜기
fwflash § fwflash [-l|-c 클래스|-f 파일] [-d 장치] § 장치 펌웨어를 조회·갱신한다. § -l=>장치 목록 ;; -f=>펌웨어 파일 ;; -c=>클래스 § fwflash -l=>목록 ;; fwflash -c NVMe -l=>NVMe 목록
nvmeadm § nvmeadm list|identify|get-logpage|format [옵션] § NVMe 장치를 관리한다. § list=>목록 ;; identify=>식별 정보 ;; get-logpage=>로그 페이지 ;; format=>포맷 § nvmeadm list=>NVMe 목록 ;; nvmeadm identify nvme0=>식별
diskscan § diskscan [-n] [장치] § 디스크 장치를 스캔한다. § -n=>적용하지 않고 보기 § diskscan=>스캔 ;; diskscan -n=>시험
smartctl § smartctl [-a|-H|-i] 장치 § S.M.A.R.T 디스크 상태를 본다. § -a=>모두 ;; -H=>건강 상태 ;; -i=>정보 § smartctl -H /dev/rdsk/c1t0d0=>건강 상태 ;; smartctl -i /dev/rdsk/c1t0d0=>정보
ufsrestore § ufsrestore [i|r|t|x|R]f 덤프 [파일...] § ufsdump 로 만든 덤프에서 복원한다. § i=>대화형 ;; r=>전체 복원 ;; t=>목록 ;; x=>일부 추출 § ufsrestore tf /dev/rmt/0=>목록 ;; ufsrestore xf /tmp/dump.out /etc/hosts=>일부 복원
ufsdump § ufsdump [0-9][cfsuvw...] 대상 파일시스템 § UFS 를 덤프한다. § 0-9=>덤프 레벨 ;; u=>덤프 기록 갱신 ;; f=>대상 지정 ;; v=>검증 § ufsdump 0uf /tmp/dump.out /export/data=>전체 덤프 ;; ufsdump 1uf /dev/rmt/0 /export/data=>증분 덤프
fsstat § fsstat [-FiT] [유형|마운트지점...] [간격] § 파일시스템 작업 통계를 본다. § -F=>유형 목록 ;; -i=>I/O 통계 ;; -T=>시각 표시 § fsstat zfs=>ZFS 통계 ;; fsstat -F=>유형별
zdb § zdb [-bcdhiPsv] [-e] 풀[/데이터셋] § ZFS 내부 구조를 읽어 진단한다. § -b=>블록 통계 ;; -c=>체크섬 검증 ;; -d=>데이터셋 ;; -h=>이력 ;; -C=>풀 구성 § zdb -C rpool=>풀 구성 ;; zdb -d rpool=>데이터셋 정보
zstreamdump § zstreamdump [-v] § zfs send 스트림 내용을 해석한다. § -v=>자세히 § zfs send rpool/data@s1 | zstreamdump=>스트림 요약 ;; zstreamdump -v < /tmp/s1.zfs=>자세히
## SVM·COMSTAR·iSCSI | 8
metainit § metainit [-f] 장치 [개수 조각...] § SVM 메타 장치를 만든다. § -f=>강제 ;; -a=>모두 ;; -n=>시험 § metainit d10 1 1 c1t1d0s0=>연결 장치 ;; metainit d20 -m d10=>미러
metastat § metastat [-acpt] [-s 세트] [장치] § SVM 메타 장치 상태. § -c=>한 줄 요약 ;; -p=>metainit 형식 ;; -t=>시각 § metastat=>전체 ;; metastat -c=>요약
metadb § metadb [-afdiprs] [-c 수] [-l 크기] [슬라이스...] § SVM 상태 데이터베이스 복제본을 관리한다. § -a=>추가 ;; -f=>강제 ;; -d=>삭제 ;; -i=>플래그 설명 ;; -c=>복제본 수 § metadb -a -f -c 3 c1t0d0s7=>복제본 만들기 ;; metadb -i=>복제본 상태
metaclear § metaclear [-fr] 장치|-a § SVM 메타 장치를 지운다. § -r=>하위 장치도 ;; -a=>모두 ;; -f=>강제 § metaclear d20=>삭제 ;; metaclear -r d20=>하위 포함
metadetach § metadetach 미러 서브미러 § 미러에서 서브미러를 떼어 낸다. § -f=>강제 § metadetach d20 d11=>떼기 ;; metadetach -f d20 d11=>강제
metattach § metattach 장치 조각 § 미러에 서브미러를 붙이거나 장치를 확장한다. § =>옵션 없음 § metattach d20 d11=>서브미러 붙이기 ;; metattach d10 c1t2d0s0=>연결 장치 확장
metaoffline § metaoffline 미러 서브미러 § 서브미러를 오프라인으로 돌린다. § =>옵션 없음 § metaoffline d20 d11=>오프라인 ;; metastat d20=>확인
metaonline § metaonline 미러 서브미러 § 오프라인 서브미러를 다시 켠다. § =>옵션 없음 § metaonline d20 d11=>온라인 ;; metastat d20=>확인
metaparam § metaparam [-r 읽기정책] [-w 쓰기정책] [-p 패스] 미러 § 미러 매개변수를 바꾼다. § -r=>읽기 정책 ;; -w=>쓰기 정책 ;; -p=>재동기 패스 § metaparam -r geometric d20=>읽기 정책 ;; metaparam -p 2 d20=>패스 번호
metarename § metarename [-f] 이전 새이름 § SVM 장치 이름을 바꾸거나 맞바꾼다. § -x=>교환 ;; -f=>강제 § metarename d20 d21=>이름 변경 ;; metarename -x d20 d21=>교환
metareplace § metareplace [-e] 장치 이전 새 § 서브미러나 RAID5 의 구성 요소를 교체한다. § -e=>같은 장치 활성화 § metareplace d20 c1t1d0s0 c1t2d0s0=>교체 ;; metareplace -e d20 c1t1d0s0=>재활성
metaset § metaset -s 세트 [-a|-d] [-h 호스트] [-t] § SVM 디스크 세트를 관리한다. § -a=>추가 ;; -d=>삭제 ;; -h=>호스트 ;; -t=>소유권 가져오기 § metaset -s ds1 -a -h hostA hostB=>세트 만들기 ;; metaset=>세트 목록
metasync § metasync [-r] [-s 세트] 미러 § 미러 재동기화를 한다. § -r=>재동기 ;; -s=>세트 § metasync d20=>재동기 ;; metasync -r=>부팅 시 재동기
metahs § metahs -a|-d 풀 장치 § 핫 스페어 풀을 관리한다. § -a=>추가 ;; -d=>삭제 ;; -i=>정보 § metahs -a hsp001 c1t5d0s0=>핫 스페어 추가 ;; metahs -i=>정보
metaimport § metaimport [-nrv] [-s 세트] [장치...] § 디스크 세트를 다른 시스템으로 가져온다. § -r=>세트 탐색 ;; -n=>시험 § metaimport -r=>탐색 ;; metaimport -s ds1 c1t6d0=>가져오기
metarecover § metarecover [-n] [-v] 장치 -p -d § 소프트 파티션 정보를 복구한다. § -n=>시험 ;; -p=>소프트 파티션 ;; -d=>디스크 § metarecover c1t0d0s0 -p -d=>복구 ;; metarecover -n -v c1t0d0s0 -p=>시험
metadevadm § metadevadm [-nrv] [-h 호스트] [장치] § SVM 이 쓰는 장치 ID 를 관리한다. § -r=>이름 재설정 ;; -v=>자세히 § metadevadm -r=>ID 갱신 ;; metadevadm -vr c1t0d0=>자세히
metassist § metassist create|layout|... § 요구 조건에서 SVM 구성을 자동으로 만든다. § create=>만들기 ;; -F=>요청 파일 § metassist create -s ds1 -S 10gb=>10GB 볼륨 ;; metassist create -F /tmp/req.xml=>파일로
medstat § medstat [-s 세트] § 디스크 세트 중재자(mediator) 상태를 본다. § -s=>세트 § medstat -s ds1=>중재자 상태 ;; medstat=>전체
stmfadm § stmfadm list-lu|create-lu|add-view|list-target|... § COMSTAR 프레임워크(논리 장치와 뷰)를 관리한다. § create-lu=>논리 장치 만들기 ;; list-lu=>LU 목록 ;; add-view=>뷰 추가 ;; list-target=>타겟 목록 § stmfadm create-lu /dev/zvol/rdsk/rpool/vol1=>LU 만들기 ;; stmfadm list-lu=>목록
sbdadm § sbdadm create-lu|list-lu|delete-lu|import-lu [옵션] § SCSI 블록 장치(COMSTAR 백업 저장소)를 관리한다. § create-lu=>만들기 ;; list-lu=>목록 ;; delete-lu=>삭제 § sbdadm create-lu /dev/zvol/rdsk/rpool/vol1=>LU 만들기 ;; sbdadm list-lu=>목록
itadm § itadm create-target|list-target|delete-target|create-tpg|list-tpg [옵션] § iSCSI 타겟과 포털 그룹을 관리한다. § create-target=>타겟 ;; list-target=>목록 ;; create-tpg=>포털 그룹 § itadm create-target=>타겟 만들기 ;; itadm list-target -v=>자세히
srptadm § srptadm list-target|modify-target|... § SRP(InfiniBand SCSI) 타겟을 관리한다. § list-target=>목록 ;; modify-target=>수정 § srptadm list-target=>목록 ;; srptadm modify-target -e=>켜기
iscsiadm § iscsiadm list|add|modify|remove|discover [옵션] § iSCSI 초기자를 관리한다. § list=>조회 ;; add=>추가 ;; modify=>수정 ;; remove=>삭제 ;; modify discovery=>탐색 방식 § iscsiadm list initiator-node=>초기자 정보 ;; iscsiadm modify discovery --sendtargets enable=>SendTargets 탐색
## 파일 공유·NFS·SMB | 8
share § share [-F nfs] [-o 옵션] [-d 설명] 경로 § 파일 시스템을 공유한다. 11.4 에서는 zfs set share.nfs 가 기본 방식이다. § -F=>프로토콜 ;; -o=>옵션(ro, rw, anon 등) ;; -d=>설명 § share=>공유 목록 ;; share -F nfs -o ro /export/data=>읽기 전용 공유
unshare § unshare [-F 프로토콜] [-o 옵션] 경로|공유이름 § 공유를 해제한다. § -F=>프로토콜 § unshare /export/data=>해제 ;; unshare -F nfs /export/data=>NFS 만
shareall § shareall [-F 프로토콜] [파일] § 공유 파일의 모든 공유를 켠다. § -F=>프로토콜 § shareall=>전체 공유 ;; shareall -F nfs=>NFS 만
unshareall § unshareall [-F 프로토콜] § 모든 공유를 해제한다. § -F=>프로토콜 § unshareall=>전체 해제 ;; unshareall -F nfs=>NFS 만
sharectl § sharectl get|set|status [-p 속성[=값]] 프로토콜 § 공유 프로토콜(NFS, SMB) 전역 속성을 다룬다. § get=>조회 ;; set=>설정 ;; status=>상태 ;; -p=>속성 § sharectl get nfs=>NFS 속성 ;; sharectl status=>프로토콜 상태
showmount § showmount [-ade] [호스트] § NFS 서버의 마운트 정보와 공유 목록을 본다. § -e=>공유 목록 ;; -a=>클라이언트와 경로 ;; -d=>마운트된 디렉터리 § showmount -e filer=>공유 목록 ;; showmount -a filer=>마운트 클라이언트
dfshares § dfshares [-F nfs] [호스트] § 원격 호스트의 공유 자원을 본다. § -F=>프로토콜 § dfshares filer=>공유 목록 ;; dfshares -F nfs filer=>NFS 만
dfmounts § dfmounts [-F nfs] [호스트] § 로컬 공유를 마운트한 클라이언트를 본다. § -F=>프로토콜 § dfmounts=>클라이언트 ;; dfmounts -F nfs=>NFS 만
nfsstat § nfsstat [-cmnrsz] [-v 버전] § NFS 와 RPC 통계. § -c=>클라이언트 ;; -s=>서버 ;; -m=>마운트별 ;; -z=>통계 초기화 § nfsstat -s=>서버 통계 ;; nfsstat -m=>마운트 정보
nfsd § nfsd [-a] [-c 수] [-l 큐] [-p 프로토콜] § NFS 서버 데몬. 서비스는 svc:/network/nfs/server. § -a=>모든 전송 ;; -c=>연결 수 § svcs nfs/server=>서비스 상태 ;; ps -ef | grep nfsd=>프로세스
mountd § mountd [-v] [-r] § NFS 마운트 요청을 처리하는 데몬. § -v=>자세히 ;; -r=>원격 마운트 거부 § svcs nfs/mountd=>서비스 상태 ;; ps -ef | grep mountd=>프로세스
nfs4cbd § nfs4cbd § NFSv4 콜백 데몬. § =>옵션 없음 § svcs nfs/cbd=>서비스 상태 ;; ps -ef | grep nfs4cbd=>프로세스
nfsmapid § nfsmapid § NFSv4 사용자·그룹 이름과 ID 를 변환하는 데몬. § =>옵션 없음 § svcs nfs/mapid=>서비스 상태 ;; sharectl get -p nfsmapid_domain nfs=>도메인 설정
nfslogd § nfslogd § NFS 서버 로그 데몬. § =>옵션 없음 § svcs nfs/server=>서비스 상태 ;; ps -ef | grep nfslogd=>프로세스
nfsref § nfsref add|remove|lookup 경로 [위치...] § NFSv4 참조(referral)를 만들고 지운다. § add=>추가 ;; remove=>삭제 ;; lookup=>조회 § nfsref add /export/ref filer:/export/data=>참조 추가 ;; nfsref lookup /export/ref=>조회
nfssnoop § nfssnoop § NFS 서버 요청을 추적하는 도구(DTrace 기반). § =>옵션 없음 § nfssnoop=>추적 ;; nfssnoop -?=>사용법
lockd § lockd [-g 초] [-t 초] § NFS 잠금 관리 데몬. § -g=>유예 시간 ;; -t=>시간 초과 § svcs nfs/nlockmgr=>서비스 상태 ;; ps -ef | grep lockd=>프로세스
statd § statd § NFS 상태 모니터 데몬. § =>옵션 없음 § svcs nfs/status=>서비스 상태 ;; ps -ef | grep statd=>프로세스
clear_locks § clear_locks [-s] 호스트 § NFS 클라이언트가 잡은 잠금을 해제한다. § -s=>서버 쪽 잠금 § clear_locks client1=>잠금 해제 ;; clear_locks -s client1=>서버 잠금
automount § automount [-t 초] [-v] § autofs 마운트 지점을 설정 파일과 맞춘다. § -v=>자세히 ;; -t=>유지 시간 § automount -v=>다시 읽기 ;; svcs autofs=>서비스 상태
automountd § automountd § autofs 마운트 데몬. § =>옵션 없음 § svcs autofs=>서비스 상태 ;; ps -ef | grep automountd=>프로세스
smbadm § smbadm join|list|enable-user|add-member|... [옵션] § SMB 서버 도메인 가입과 로컬 그룹을 관리한다. § join=>도메인 가입 ;; list=>상태 ;; enable-user=>사용자 켜기 ;; add-member=>그룹원 추가 § smbadm list=>상태 ;; smbadm join -u administrator example.com=>도메인 가입
smbstat § smbstat [-acnrtuz] [간격] § SMB 서버 통계. § -r=>요청 ;; -u=>사용자 ;; -z=>초기화 § smbstat -r=>요청 통계 ;; smbstat 5=>5초 간격
rpcinfo § rpcinfo [-p 호스트] [-s] § RPC 서비스 등록 상태를 본다. § -p=>포트맵 목록 ;; -s=>요약 ;; -T=>전송 지정 § rpcinfo -s=>요약 ;; rpcinfo -p filer=>호스트의 서비스
rpcbind § rpcbind [-d] [-w] § RPC 포트 매핑 데몬. § -d=>디버그 ;; -w=>상태 파일 보존 § svcs rpc/bind=>서비스 상태 ;; rpcinfo -s=>등록 서비스
`;
