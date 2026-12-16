// 저장소: LVM, ext4, xfs, 파티션, 암호화 디스크, 쿼터 / 압축·아카이브
export default String.raw`
## LVM
@!pvcreate :: pvcreate 장치 :: 디스크나 파티션을 LVM 물리 볼륨(PV)으로 초기화한다.
o -f :: 강제
o -y :: 확인 질문에 yes
e sudo pvcreate /dev/sdb :: 새 디스크를 PV로 :: Physical volume "/dev/sdb" successfully created.
e pvcreate --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!pvs :: pvs [옵션] :: 물리 볼륨을 한 줄씩 요약해 보여 준다.
o -a :: 모든 장치
o -o 필드 :: 출력 열 선택
e sudo pvs :: PV 요약 :: PV         VG        Fmt  Attr PSize   PFree\n/dev/sda3  ubuntu-vg lvm2 a--  <23.00g 11.00g
e sudo pvs -o pv_name,pv_size :: 열 선택 :: PV         PSize\n/dev/sda3  <23.00g
@!pvdisplay :: pvdisplay [장치] :: 물리 볼륨의 상세 정보를 보여 준다.
o -m :: 확장 영역 매핑
e sudo pvdisplay :: 상세 정보 :: --- Physical volume ---\nPV Name               /dev/sda3\nVG Name               ubuntu-vg\nPV Size               <23.00 GiB / not usable 3.00 MiB\nAllocatable           yes\nPE Size               4.00 MiB\nTotal PE              5887\nFree PE               2815
e pvdisplay --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!pvscan :: pvscan :: 모든 장치에서 물리 볼륨을 찾는다.
e sudo pvscan :: PV 찾기 :: PV /dev/sda3   VG ubuntu-vg   lvm2 [<23.00 GiB / 11.00 GiB free]\nTotal: 1 [<23.00 GiB] / in use: 1 [<23.00 GiB] / in no VG: 0 [0   ]
e pvscan --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!pvresize :: pvresize 장치 :: 디스크가 커진 뒤 PV 크기를 맞춘다.
e sudo pvresize /dev/sda3 :: PV 확장 :: Physical volume "/dev/sda3" changed\n1 physical volume(s) resized or updated / 0 physical volume(s) not resized
e pvresize --help :: 도움말 ::
@!pvmove :: pvmove 원본PV [대상PV] :: PV 사이로 데이터를 옮겨 디스크를 비운다.
e sudo pvmove /dev/sdb :: 데이터 이동 :: No data to move for ubuntu-vg.
e pvmove --help :: 도움말 ::
@!pvremove :: pvremove 장치 :: PV 표시를 지운다.
e sudo pvremove /dev/sdb :: PV 해제 :: Labels on physical volume "/dev/sdb" successfully wiped.
e pvremove --help :: 도움말 ::
@!pvchange :: pvchange -x n 장치 :: PV의 속성(할당 허용 등)을 바꾼다.
o -x n :: 할당 금지
e sudo pvchange -x n /dev/sda3 :: 할당 금지 :: Physical volume "/dev/sda3" changed\n1 physical volume changed / 0 physical volumes not changed
e pvchange --help :: 도움말 ::
@!pvck :: pvck 장치 :: PV의 메타데이터를 검사한다.
e sudo pvck /dev/sda3 :: 검사 :: Found label on /dev/sda3, sector 1, type=LVM2 001\nFound text metadata area: offset=4096, size=1044480
e pvck --help :: 도움말 ::
@!vgcreate :: vgcreate 이름 PV... :: 볼륨 그룹(VG)을 만든다.
o -s 크기 :: PE 크기
e sudo vgcreate data-vg /dev/sdb :: VG 만들기 :: Volume group "data-vg" successfully created
e vgcreate --help :: 도움말 ::
@!vgs :: vgs :: 볼륨 그룹을 한 줄씩 요약해 보여 준다.
o -o 필드 :: 열 선택
e sudo vgs :: VG 요약 :: VG        #PV #LV #SN Attr   VSize   VFree\nubuntu-vg   1   1   0 wz--n- <23.00g 11.00g
e sudo vgs -o vg_name,vg_free :: 열 선택 :: VG        VFree\nubuntu-vg 11.00g
@!vgdisplay :: vgdisplay [VG] :: 볼륨 그룹의 상세 정보를 보여 준다.
e sudo vgdisplay :: 상세 정보 :: --- Volume group ---\nVG Name               ubuntu-vg\nSystem ID\nFormat                lvm2\nMetadata Areas        1\nVG Access             read/write\nVG Status             resizable\nVG Size               <23.00 GiB\nPE Size               4.00 MiB\nTotal PE              5887\nAlloc PE / Size       3072 / 12.00 GiB\nFree  PE / Size       2815 / 11.00 GiB
e vgdisplay --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!vgscan :: vgscan :: 모든 장치에서 볼륨 그룹을 찾는다.
e sudo vgscan :: VG 찾기 :: Found volume group "ubuntu-vg" using metadata type lvm2
e vgscan --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!vgextend :: vgextend VG PV... :: VG에 PV를 추가해 용량을 늘린다.
e sudo vgextend ubuntu-vg /dev/sdb :: 디스크 추가 :: Volume group "ubuntu-vg" successfully extended
e vgextend --help :: 도움말 ::
@!vgreduce :: vgreduce VG PV :: VG에서 비어 있는 PV를 뺀다.
o -a :: 비어 있는 PV 모두
e sudo vgreduce ubuntu-vg /dev/sdb :: 디스크 빼기 :: Removed "/dev/sdb" from volume group "ubuntu-vg"
e vgreduce --help :: 도움말 ::
@!vgremove :: vgremove VG :: 볼륨 그룹을 지운다.
o -f :: 논리 볼륨까지 강제로
e sudo vgremove data-vg :: VG 삭제 :: Volume group "data-vg" successfully removed
e vgremove --help :: 도움말 ::
@!vgrename :: vgrename 옛이름 새이름 :: 볼륨 그룹 이름을 바꾼다.
e sudo vgrename data-vg storage-vg :: 이름 변경 :: Volume group "data-vg" successfully renamed to "storage-vg"
e vgrename --help :: 도움말 ::
@!vgchange :: vgchange -a y|n [VG] :: VG를 활성화하거나 비활성화한다.
o -a y :: 활성화
o -a n :: 비활성화
e sudo vgchange -a y :: 모두 활성화 :: 1 logical volume(s) in volume group "ubuntu-vg" now active
e vgchange --help :: 도움말 ::
@!vgexport :: vgexport VG :: 다른 시스템으로 옮기기 위해 VG를 내보낸다.
e sudo vgexport data-vg :: VG 내보내기 :: Volume group "data-vg" successfully exported
e vgexport --help :: 도움말 ::
@!vgimport :: vgimport VG :: 내보낸 VG를 가져온다.
e sudo vgimport data-vg :: VG 가져오기 :: Volume group "data-vg" successfully imported
e vgimport --help :: 도움말 ::
@!vgmerge :: vgmerge 대상VG 원본VG :: 두 VG를 하나로 합친다.
e sudo vgmerge ubuntu-vg data-vg :: VG 합치기 :: Volume group "data-vg" successfully merged into "ubuntu-vg"
e vgmerge --help :: 도움말 ::
@!vgsplit :: vgsplit 원본VG 새VG PV :: PV를 떼어 새 VG를 만든다.
e sudo vgsplit ubuntu-vg new-vg /dev/sdb :: VG 나누기 :: Volume group "new-vg" successfully split from "ubuntu-vg"
e vgsplit --help :: 도움말 ::
@!vgcfgbackup :: vgcfgbackup [VG] :: VG 메타데이터를 /etc/lvm/backup에 저장한다.
e sudo vgcfgbackup :: 메타데이터 백업 :: Volume group "ubuntu-vg" successfully backed up.
e vgcfgbackup --help :: 도움말 ::
@!vgcfgrestore :: vgcfgrestore [-f 파일] VG :: 백업한 메타데이터로 VG를 복원한다.
o -l :: 사용 가능한 백업 목록
e sudo vgcfgrestore -l ubuntu-vg :: 백업 목록 :: \nFile:\t\t/etc/lvm/archive/ubuntu-vg_00000-1234567890.vg\nDescription:\tCreated *before* executing 'vgcreate ubuntu-vg /dev/sda3'
e vgcfgrestore --help :: 도움말 ::
@!vgck :: vgck [VG] :: VG 메타데이터가 올바른지 검사한다.
e sudo vgck :: 검사 ::
e vgck --help :: 도움말 ::
@!vgconvert :: vgconvert -M2 VG :: VG 메타데이터 형식을 바꾼다.
e vgconvert --help :: 도움말 ::
e sudo vgconvert -M2 ubuntu-vg :: 형식 변환 :: Volume group ubuntu-vg already has metadata type lvm2
@!vgmknodes :: vgmknodes [VG] :: 논리 볼륨 장치 파일을 다시 만든다.
e vgmknodes --help :: 도움말 ::
e sudo vgmknodes :: 장치 파일 갱신 ::
@!vgimportclone :: vgimportclone 장치 :: 복제된 디스크의 VG를 이름 충돌 없이 가져온다.
e vgimportclone --help :: 도움말 ::
e sudo vgimportclone /dev/sdc :: 복제 가져오기 ::
@!lvcreate :: lvcreate -L 크기 -n 이름 VG :: 논리 볼륨(LV)을 만든다.
o -L 크기 :: 크기(예: 10G)
o -l 100%FREE :: 남은 공간 전부
o -n 이름 :: 이름
e sudo lvcreate -L 5G -n data ubuntu-vg :: 5GiB LV :: Logical volume "data" created.
e sudo lvcreate -l 100%FREE -n rest ubuntu-vg :: 남은 공간 전부 :: Logical volume "rest" created.
@!lvs :: lvs :: 논리 볼륨을 한 줄씩 요약해 보여 준다.
o -a :: 숨은 LV 포함
e sudo lvs :: LV 요약 :: LV        VG        Attr       LSize   Pool Origin Data%  Meta%  Move Log Cpy%Sync Convert\nubuntu-lv ubuntu-vg -wi-ao---- 12.00g
e sudo lvs -o lv_name,lv_size :: 열 선택 :: LV        LSize\nubuntu-lv 12.00g
@!lvdisplay :: lvdisplay [LV] :: 논리 볼륨의 상세 정보를 보여 준다.
e sudo lvdisplay :: 상세 정보 :: --- Logical volume ---\nLV Path                /dev/ubuntu-vg/ubuntu-lv\nLV Name                ubuntu-lv\nVG Name                ubuntu-vg\nLV Write Access        read/write\nLV Status              available\nLV Size                12.00 GiB\nCurrent LE             3072
e lvdisplay --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!lvscan :: lvscan :: 모든 VG에서 논리 볼륨을 찾는다.
e sudo lvscan :: LV 찾기 :: ACTIVE            '/dev/ubuntu-vg/ubuntu-lv' [12.00 GiB] inherit
e lvscan --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!lvextend :: lvextend -L +크기|-l +100%FREE LV :: 논리 볼륨을 늘린다. 파일 시스템은 따로 늘려야 한다(-r로 함께).
o -L +크기 :: 크기만큼 증가
o -l +100%FREE :: 남은 공간 전부
o -r :: 파일 시스템도 함께
e sudo lvextend -L +2G /dev/ubuntu-vg/ubuntu-lv :: 2GiB 늘리기 :: Size of logical volume ubuntu-vg/ubuntu-lv changed from 12.00 GiB (3072 extents) to 14.00 GiB (3584 extents).\nLogical volume ubuntu-vg/ubuntu-lv successfully resized.
e sudo lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv :: 남은 공간으로 확장하고 파일 시스템도 :: Size of logical volume ubuntu-vg/ubuntu-lv changed from 12.00 GiB (3072 extents) to 23.00 GiB (5887 extents).\nLogical volume ubuntu-vg/ubuntu-lv successfully resized.\nresize2fs 1.47.0 (5-Feb-2023)
@!lvreduce :: lvreduce -L -크기 LV :: 논리 볼륨을 줄인다. 데이터 손실 위험이 있어 파일 시스템부터 줄여야 한다.
o -L -크기 :: 크기만큼 감소
o -r :: 파일 시스템도 함께
e sudo lvreduce -L -1G /dev/ubuntu-vg/data :: 1GiB 줄이기 :: WARNING: Reducing active logical volume to 4.00 GiB.\nTHIS MAY DESTROY YOUR DATA (filesystem etc.)\nDo you really want to reduce ubuntu-vg/data? [y/n]:
e lvreduce --help :: 도움말 ::
@!lvresize :: lvresize -L [+|-]크기 LV :: 논리 볼륨 크기를 늘리거나 줄인다.
o -L 크기 :: 절대 크기 또는 증감
o -r :: 파일 시스템도 함께
e sudo lvresize -r -L 20G /dev/ubuntu-vg/ubuntu-lv :: 20GiB로 :: Size of logical volume ubuntu-vg/ubuntu-lv changed from 12.00 GiB (3072 extents) to 20.00 GiB (5120 extents).\nLogical volume ubuntu-vg/ubuntu-lv successfully resized.
e lvresize --help :: 도움말 ::
@!lvremove :: lvremove LV :: 논리 볼륨을 지운다.
o -f :: 묻지 않고
e sudo lvremove -f /dev/ubuntu-vg/data :: LV 삭제 :: Logical volume "data" successfully removed.
e lvremove --help :: 도움말 ::
@!lvrename :: lvrename VG 옛이름 새이름 :: 논리 볼륨 이름을 바꾼다.
e sudo lvrename ubuntu-vg data data2 :: 이름 변경 :: Renamed "data" to "data2" in volume group "ubuntu-vg"
e lvrename --help :: 도움말 ::
@!lvchange :: lvchange -a y|n LV :: LV의 활성 상태와 속성을 바꾼다.
o -a y :: 활성화
o -a n :: 비활성화
e sudo lvchange -a n /dev/ubuntu-vg/data :: 비활성화 ::
e lvchange --help :: 도움말 ::
@!lvconvert :: lvconvert --type 종류 LV :: LV의 구성(미러, 씬 풀, 스냅샷 병합 등)을 바꾼다.
o --merge :: 스냅샷을 원본에 병합
e lvconvert --help :: 도움말 ::
e sudo lvconvert --merge ubuntu-vg/snap :: 스냅샷 병합 :: Failed to find logical volume "ubuntu-vg/snap"
@!lvm :: lvm [하위명령] :: LVM 명령의 대화형 셸. 하위명령으로 다른 lvm 명령도 부른다.
o version :: 버전
o pvs :: pvs와 같음
e lvm version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
e sudo lvm pvs :: pvs 호출 :: PV         VG        Fmt  Attr PSize   PFree\n/dev/sda3  ubuntu-vg lvm2 a--  <23.00g 11.00g
@!lvmdiskscan :: lvmdiskscan :: LVM으로 쓸 수 있는 장치를 찾는다.
e sudo lvmdiskscan :: 장치 찾기 :: /dev/sda2 [       2.00 GiB]\n/dev/sda3 [     <23.00 GiB] LVM physical volume\n2 disks\n1 partition\n1 LVM physical volume whole disk\n1 LVM physical volume
e lvmdiskscan --version :: 버전 :: LVM version:     2.03.16(2) (2022-05-18)\nLibrary version: 1.02.185 (2022-05-18)\nDriver version:  4.48.0
@!lvmconfig :: lvmconfig [설정이름] :: 적용 중인 LVM 설정을 보여 준다.
o --type current :: 현재 값
e sudo lvmconfig --type current devices/filter :: 장치 필터 설정 ::
e lvmconfig --help :: 도움말 ::
@!lvmdump :: lvmdump [-d 디렉터리] :: LVM 진단 정보를 모아 압축 파일로 만든다.
e lvmdump --help :: 도움말 ::
e sudo lvmdump -d /tmp/lvmdump :: 진단 정보 수집 :: Creating dump directory: /tmp/lvmdump
@!fsadm :: fsadm resize 장치 크기 :: LVM 확장·축소 때 파일 시스템 크기를 함께 맞추는 보조 도구.
e fsadm --help :: 도움말 ::
e sudo fsadm check /dev/ubuntu-vg/ubuntu-lv :: 파일 시스템 검사 :: fsck from util-linux 2.39.3
@!dmsetup :: dmsetup ls|info|table :: 장치 매퍼(device-mapper) 장치를 직접 다룬다.
o ls :: 장치 목록
o info :: 상세 정보
o table :: 매핑 테이블
e sudo dmsetup ls :: 장치 목록 :: ubuntu--vg-ubuntu--lv\t(252:0)
e dmsetup --version :: 버전 :: Library version:   1.02.185 (2022-05-18)\nDriver version:    4.48.0

## 파일 시스템·파티션
@!mdadm :: mdadm --create|--detail|--assemble 장치 :: 소프트웨어 RAID 배열을 만들고 관리한다.
o --detail 장치 :: 배열 상세
o --create :: 배열 만들기
o --examine 장치 :: 구성 디스크 정보
o --stop 장치 :: 배열 중지
e sudo mdadm --detail --scan :: 배열 요약 ::
e mdadm --version :: 버전 :: mdadm - v4.3 - 2024-02-15 Ubuntu 4.3-1ubuntu2
@!mke2fs :: mke2fs [-t 종류] [-L 레이블] 장치 :: ext 파일 시스템을 만든다.
o -t ext4 :: 종류
o -L 이름 :: 레이블
e sudo mke2fs -t ext4 -L data /dev/sdb1 :: ext4 포맷 :: mke2fs 1.47.0 (5-Feb-2023)\nCreating filesystem with 262144 4k blocks and 65536 inodes\nWriting superblocks and filesystem accounting information: done
e mke2fs -V :: 버전 :: mke2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!mkfs.ext4 :: mkfs.ext4 [-L 레이블] 장치 :: ext4 파일 시스템을 만든다.
o -L 이름 :: 레이블
e sudo mkfs.ext4 -L data /dev/sdb1 :: ext4 포맷 :: mke2fs 1.47.0 (5-Feb-2023)\nCreating filesystem with 262144 4k blocks and 65536 inodes\nFilesystem UUID: 0b1d2c3e-4f50-4a61-8b72-9c8d7e6f5a40\nWriting superblocks and filesystem accounting information: done
e mkfs.ext4 -V :: 버전 :: mke2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!mkfs.ext3 :: mkfs.ext3 장치 :: ext3 파일 시스템을 만든다.
e mkfs.ext3 -V :: 버전 :: mke2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
e sudo mkfs.ext3 /dev/sdb1 :: ext3 포맷 :: mke2fs 1.47.0 (5-Feb-2023)\nThe file /dev/sdb1 does not exist and no size was specified.
@!mkfs.ext2 :: mkfs.ext2 장치 :: ext2 파일 시스템을 만든다.
e mkfs.ext2 -V :: 버전 :: mke2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
e sudo mkfs.ext2 /dev/sdb1 :: ext2 포맷 :: mke2fs 1.47.0 (5-Feb-2023)\nThe file /dev/sdb1 does not exist and no size was specified.
@!e2fsck :: e2fsck [-fp] 장치 :: ext 파일 시스템을 검사하고 고친다. 마운트를 해제한 뒤 쓴다.
o -f :: 강제 검사
o -p :: 묻지 않고 자동 수리
o -n :: 읽기 전용
e sudo e2fsck -n /dev/sda2 :: 읽기 전용 점검 :: e2fsck 1.47.0 (5-Feb-2023)\nWarning!  /dev/sda2 is mounted.\nWarning: skipping journal recovery because doing a read-only filesystem check.\n/dev/sda2: clean, 312/131072 files, 134205/524288 blocks
e e2fsck -V :: 버전 :: e2fsck 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!fsck.ext4 :: fsck.ext4 [-fp] 장치 :: e2fsck의 다른 이름.
e sudo fsck.ext4 -n /dev/sda2 :: 읽기 전용 점검 :: e2fsck 1.47.0 (5-Feb-2023)\nWarning!  /dev/sda2 is mounted.\n/dev/sda2: clean, 312/131072 files, 134205/524288 blocks
e fsck.ext4 -V :: 버전 :: e2fsck 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!fsck.ext3 :: fsck.ext3 장치 :: e2fsck의 다른 이름.
e fsck.ext3 -V :: 버전 :: e2fsck 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
e sudo fsck.ext3 -n /dev/sda2 :: 읽기 전용 점검 :: e2fsck 1.47.0 (5-Feb-2023)\n/dev/sda2: clean, 312/131072 files, 134205/524288 blocks
@!fsck.ext2 :: fsck.ext2 장치 :: e2fsck의 다른 이름.
e fsck.ext2 -V :: 버전 :: e2fsck 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
e sudo fsck.ext2 -n /dev/sda2 :: 읽기 전용 점검 :: e2fsck 1.47.0 (5-Feb-2023)\n/dev/sda2: clean, 312/131072 files, 134205/524288 blocks
@!tune2fs :: tune2fs [-l|-L|-c|-m] 장치 :: ext 파일 시스템의 매개변수를 보거나 바꾼다.
o -l :: 슈퍼블록 정보
o -L 이름 :: 레이블 변경
o -m 퍼센트 :: 예약 블록 비율
e sudo tune2fs -l /dev/sda2 :: 슈퍼블록 정보 :: tune2fs 1.47.0 (5-Feb-2023)\nFilesystem volume name:   <none>\nLast mounted on:          /boot\nFilesystem UUID:          6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34\nFilesystem magic number:  0xEF53\nFilesystem features:      has_journal ext_attr resize_inode dir_index filetype needs_recovery extent 64bit flex_bg sparse_super large_file huge_file dir_nlink extra_isize metadata_csum\nBlock count:              524288\nBlock size:               4096
e tune2fs -V :: 버전 :: tune2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!resize2fs :: resize2fs 장치 [크기] :: ext 파일 시스템 크기를 늘리거나 줄인다. 늘릴 때는 마운트한 채로 된다.
o -p :: 진행 표시
o -M :: 최소 크기로 줄이기
e sudo resize2fs /dev/ubuntu-vg/ubuntu-lv :: LV 크기에 맞추기 :: resize2fs 1.47.0 (5-Feb-2023)\nFilesystem at /dev/ubuntu-vg/ubuntu-lv is mounted on /; on-line resizing required\nold_desc_blocks = 2, new_desc_blocks = 3\nThe filesystem on /dev/ubuntu-vg/ubuntu-lv is now 6029312 (4k) blocks long.
e resize2fs -V :: 버전 :: resize2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!dumpe2fs :: dumpe2fs [-h] 장치 :: ext 파일 시스템의 슈퍼블록과 블록 그룹 정보를 보여 준다.
o -h :: 슈퍼블록만
e sudo dumpe2fs -h /dev/sda2 :: 슈퍼블록 :: dumpe2fs 1.47.0 (5-Feb-2023)\nFilesystem volume name:   <none>\nFilesystem UUID:          6c2b8a7e-3f0d-4b19-9a52-1d7e5c0f8b34\nFilesystem state:         clean
e dumpe2fs -V :: 버전 :: dumpe2fs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!debugfs :: debugfs [-w] 장치 :: ext 파일 시스템을 직접 들여다보는 디버거.
o -w :: 쓰기 허용
o -R 명령 :: 명령 하나 실행
e sudo debugfs -R "stats" /dev/sda2 :: 통계 :: debugfs 1.47.0 (5-Feb-2023)\nFilesystem volume name:   <none>\nLast mounted on:          /boot
e debugfs -V :: 버전 :: debugfs 1.47.0 (5-Feb-2023)\n\tUsing EXT2FS Library version 1.47.0
@!e2label :: e2label 장치 [새레이블] :: ext 파일 시스템의 레이블을 보거나 바꾼다.
e sudo e2label /dev/sda2 :: 레이블 보기 ::
e e2label --help :: 도움말 ::
@e4defrag :: e4defrag [-c] 경로 :: ext4 파일의 조각 모음을 한다.
o -c :: 조각화 정도만 확인
e sudo e4defrag -c /var/log :: 조각화 확인 :: <Fragmented files>                             now/best       size/ext\n1. /var/log/syslog                          2/1              4 KB\n Total/best extents				120/110\n Fragmentation score				2\n [0-30 no problem: 31-55 a little bit fragmented: 56- needs defrag]
e e4defrag -V :: 버전 :: e4defrag 1.47.0 (5-Feb-2023)
@filefrag :: filefrag [-v] 파일 :: 파일이 디스크에서 몇 조각으로 나뉘어 있는지 보여 준다.
o -v :: 자세히
e filefrag /var/log/syslog :: 조각 수 :: /var/log/syslog: 3 extents found
e filefrag -v /etc/hostname :: 자세히 :: Filesystem type is: ef53\nFile size of /etc/hostname is 7 (1 block of 4096 bytes)\n ext:     logical_offset:        physical_offset: length:   expected: flags:\n   0:        0..       0:    1049600..   1049600:      1:             last,eof\n/etc/hostname: 1 extent found
@!badblocks :: badblocks [-sv] 장치 :: 디스크의 불량 블록을 찾는다.
o -s :: 진행 표시
o -v :: 자세히
e sudo badblocks -sv /dev/sdb :: 불량 블록 검사 :: badblocks: No such file or directory while trying to determine device size on /dev/sdb
e badblocks -V :: 버전 :: badblocks 1.47.0 (5-Feb-2023)
@!e2image :: e2image 장치 파일 :: ext 파일 시스템의 메타데이터를 파일로 저장한다.
e e2image -V :: 버전 :: e2image 1.47.0 (5-Feb-2023)
e sudo e2image /dev/sda2 /tmp/sda2.e2i :: 메타데이터 저장 :: e2image 1.47.0 (5-Feb-2023)
@!e2freefrag :: e2freefrag 장치 :: 빈 공간의 조각 상태를 보여 준다.
e sudo e2freefrag /dev/sda2 :: 빈 공간 조각 :: Device: /dev/sda2\nBlocksize: 4096 bytes\nTotal blocks: 524288\nFree blocks: 390083 (74.4%)
e e2freefrag -h :: 도움말 ::
@!e2undo :: e2undo 언두파일 장치 :: e2fsprogs가 저장한 언두 파일로 변경을 되돌린다.
e e2undo -h :: 도움말 ::
e sudo e2undo undo.e2undo /dev/sdb1 :: 되돌리기 :: e2undo: No such file or directory while opening undo file 'undo.e2undo'
@!e2scrub :: e2scrub 장치 :: LVM 스냅샷으로 마운트한 ext4를 온라인 검사한다.
e e2scrub -h :: 도움말 ::
e sudo e2scrub -n /dev/ubuntu-vg/ubuntu-lv :: 시험 ::
@!e2scrub_all :: e2scrub_all :: 모든 ext4 LV를 온라인 검사한다.
e e2scrub_all -h :: 도움말 ::
e sudo e2scrub_all -n :: 시험 ::
@!e4crypt :: e4crypt 하위명령 :: ext4 디렉터리 암호화 정책을 설정한다.
e e4crypt --help :: 도움말 ::
e sudo e4crypt get_policy /boot :: 정책 보기 :: Error getting policy for /boot: Inappropriate ioctl for device
@!mklost+found :: mklost+found :: 파일 시스템 루트에 lost+found 디렉터리를 만든다.
e mklost+found --help :: 도움말 ::
e sudo mklost+found :: 현재 위치에 생성 ::
@!mkfs.xfs :: mkfs.xfs [-L 레이블] 장치 :: XFS 파일 시스템을 만든다.
o -L 이름 :: 레이블
o -f :: 기존 파일 시스템 덮어쓰기
e sudo mkfs.xfs -L data /dev/sdb1 :: XFS 포맷 :: mkfs.xfs: cannot open /dev/sdb1: No such file or directory
e mkfs.xfs -V :: 버전 :: mkfs.xfs version 6.6.0
@!xfs_repair :: xfs_repair [-n] 장치 :: XFS 파일 시스템을 검사하고 고친다.
o -n :: 읽기 전용
e sudo xfs_repair -n /dev/sdb1 :: 읽기 전용 점검 :: xfs_repair: cannot open /dev/sdb1: No such file or directory
e xfs_repair -V :: 버전 :: xfs_repair version 6.6.0
@!xfs_growfs :: xfs_growfs 마운트지점 :: 마운트된 XFS를 장치 크기에 맞게 늘린다. 줄이지는 못한다.
o -d :: 데이터 영역을 최대로
e sudo xfs_growfs /data :: XFS 확장 :: xfs_growfs: /data is not a mounted XFS filesystem
e xfs_growfs -V :: 버전 :: xfs_growfs version 6.6.0
@!xfs_info :: xfs_info 마운트지점 :: XFS 파일 시스템의 구성 정보를 보여 준다.
e sudo xfs_info /data :: 구성 정보 :: xfs_info: /data is not a mounted XFS filesystem
e xfs_info -V :: 버전 :: xfs_info version 6.6.0
@!xfs_admin :: xfs_admin -l|-L 이름 장치 :: XFS의 레이블과 UUID를 보거나 바꾼다.
o -l :: 레이블 보기
o -L 이름 :: 레이블 지정
e sudo xfs_admin -l /dev/sdb1 :: 레이블 보기 :: xfs_admin: /dev/sdb1 is not a valid XFS filesystem (unexpected SB magic number 0x00000000)
e xfs_admin -V :: 버전 :: xfs_admin version 6.6.0
@!xfs_db :: xfs_db [-r] 장치 :: XFS 구조를 직접 확인하는 디버거.
o -r :: 읽기 전용
e xfs_db -V :: 버전 :: xfs_db version 6.6.0
e sudo xfs_db -r /dev/sdb1 :: 열기 :: xfs_db: /dev/sdb1 is not a valid XFS filesystem (unexpected SB magic number 0x00000000)
@!xfs_fsr :: xfs_fsr [-v] [경로] :: XFS 조각 모음을 한다.
e xfs_fsr -V :: 버전 :: xfs_fsr version 6.6.0
e sudo xfs_fsr -v /data :: 조각 모음 :: xfs_fsr: /data is not a mounted XFS filesystem
@!xfs_io :: xfs_io [-c 명령] 파일 :: XFS 파일과 디스크 I/O 동작을 시험하는 도구.
o -c 명령 :: 명령 실행
e xfs_io -V :: 버전 :: xfs_io version 6.6.0
e xfs_io -c "stat" /etc/hostname :: 파일 정보 :: fd.path = "/etc/hostname"\nfd.flags = non-sync,non-direct,read-only
@!xfs_quota :: xfs_quota -x -c 'report' 마운트지점 :: XFS 디스크 쿼터를 관리한다.
e xfs_quota -V :: 버전 :: xfs_quota version 6.6.0
e sudo xfs_quota -x -c report /data :: 쿼터 보고 ::
@!xfs_freeze :: xfs_freeze -f|-u 마운트지점 :: XFS 쓰기를 멈추거나 푼다.
e xfs_freeze -V :: 버전 :: xfs_freeze version 6.6.0
e sudo xfs_freeze -f /data :: 동결 :: xfs_freeze: specified file ["/data"] is not on an XFS filesystem
@!xfs_bmap :: xfs_bmap [-v] 파일 :: XFS 파일의 블록 매핑을 보여 준다.
e xfs_bmap -V :: 버전 :: xfs_bmap version 6.6.0
e xfs_bmap -v /data/file :: 블록 매핑 :: /data/file: No such file or directory
@!xfs_copy :: xfs_copy 원본 대상 :: XFS 파일 시스템을 복사한다.
e xfs_copy -V :: 버전 :: xfs_copy version 6.6.0
e sudo xfs_copy /dev/sdb1 /dev/sdc1 :: 복사 :: xfs_copy: cannot open /dev/sdb1
@!xfs_logprint :: xfs_logprint 장치 :: XFS 저널(로그) 내용을 보여 준다.
e xfs_logprint -V :: 버전 :: xfs_logprint version 6.6.0
e sudo xfs_logprint /dev/sdb1 :: 로그 보기 :: xfs_logprint: /dev/sdb1 is not a valid XFS filesystem
@!xfs_metadump :: xfs_metadump 장치 파일 :: XFS 메타데이터를 파일로 덤프한다.
e xfs_metadump -V :: 버전 :: xfs_metadump version 6.6.0
e sudo xfs_metadump /dev/sdb1 meta.dump :: 메타데이터 덤프 :: xfs_metadump: /dev/sdb1 is not a valid XFS filesystem
@!xfs_mdrestore :: xfs_mdrestore 덤프파일 대상 :: xfs_metadump로 만든 덤프를 복원한다.
e xfs_mdrestore -V :: 버전 :: xfs_mdrestore version 6.6.0
e sudo xfs_mdrestore meta.dump out.img :: 복원 :: xfs_mdrestore: cannot open meta.dump
@!xfs_ncheck :: xfs_ncheck 장치 :: inode 번호를 경로로 바꿔 보여 준다.
e xfs_ncheck -V :: 버전 :: xfs_ncheck version 6.6.0
e sudo xfs_ncheck /dev/sdb1 :: 경로 목록 :: xfs_ncheck: /dev/sdb1 is not a valid XFS filesystem
@!xfs_estimate :: xfs_estimate 디렉터리 :: 디렉터리를 XFS에 두면 얼마나 필요한지 추정한다.
e xfs_estimate -V :: 버전 :: xfs_estimate version 6.6.0
e xfs_estimate /etc :: 추정 :: /etc will take about 2.2 megabytes
@!xfs_spaceman :: xfs_spaceman -c 명령 마운트지점 :: XFS 공간 관리 작업을 한다.
e xfs_spaceman -V :: 버전 :: xfs_spaceman version 6.6.0
e sudo xfs_spaceman -c freesp /data :: 빈 공간 분포 :: /data: is not a mounted XFS filesystem
@!xfs_scrub :: xfs_scrub 마운트지점 :: 마운트된 XFS를 온라인으로 검사한다.
e xfs_scrub -V :: 버전 :: xfs_scrub version 6.6.0
e sudo xfs_scrub /data :: 온라인 검사 :: Error: /data: Not a XFS filesystem
@!xfs_rtcp :: xfs_rtcp 원본 대상 :: 실시간 영역(rt)으로 파일을 복사한다.
e xfs_rtcp --help :: 도움말 ::
e xfs_rtcp -V :: 버전 :: xfs_rtcp version 6.6.0
@!xfs_mkfile :: xfs_mkfile 크기 파일 :: 지정한 크기의 빈 파일을 만든다.
e xfs_mkfile --help :: 도움말 ::
e xfs_mkfile 1m blank.img :: 1MiB 파일 ::
@!mkfs.vfat :: mkfs.vfat [-F 12|16|32] 장치 :: FAT 파일 시스템을 만든다.
o -F 32 :: FAT32
o -n 이름 :: 레이블
e sudo mkfs.vfat -F 32 -n DATA /dev/sdb1 :: FAT32 포맷 :: mkfs.fat 4.2 (2021-01-31)\nmkfs.vfat: unable to open /dev/sdb1: No such file or directory
e mkfs.vfat --version :: 버전 :: mkfs.fat 4.2 (2021-01-31)
@!mkfs.fat :: mkfs.fat [-F 32] 장치 :: FAT 파일 시스템을 만든다.
e mkfs.fat --version :: 버전 :: mkfs.fat 4.2 (2021-01-31)
e sudo mkfs.fat -F 32 /dev/sdb1 :: FAT32 포맷 :: mkfs.fat 4.2 (2021-01-31)\nmkfs.fat: unable to open /dev/sdb1: No such file or directory
@!mkfs.msdos :: mkfs.msdos 장치 :: FAT 파일 시스템을 만든다.
e mkfs.msdos --version :: 버전 :: mkfs.fat 4.2 (2021-01-31)
e sudo mkfs.msdos /dev/sdb1 :: 포맷 :: mkfs.fat 4.2 (2021-01-31)\nmkfs.msdos: unable to open /dev/sdb1: No such file or directory
@!fsck.fat :: fsck.fat [-a|-n] 장치 :: FAT 파일 시스템을 검사한다.
o -n :: 읽기 전용
e fsck.fat --version :: 버전 :: fsck.fat 4.2 (2021-01-31)
e sudo fsck.fat -n /dev/sdb1 :: 읽기 전용 점검 :: fsck.fat 4.2 (2021-01-31)\nopen: No such file or directory
@!fatlabel :: fatlabel 장치 [새레이블] :: FAT 파일 시스템의 레이블을 보거나 바꾼다.
e fatlabel --version :: 버전 :: fatlabel 4.2 (2021-01-31)
e sudo fatlabel /dev/sdb1 :: 레이블 보기 :: open: No such file or directory
@!mkfs.minix :: mkfs.minix 장치 :: Minix 파일 시스템을 만든다.
e mkfs.minix --version :: 버전 :: mkfs.minix from util-linux 2.39.3
e sudo mkfs.minix /dev/sdb1 :: 포맷 :: mkfs.minix: cannot open /dev/sdb1: No such file or directory
@!mkfs.cramfs :: mkfs.cramfs 디렉터리 이미지 :: 읽기 전용 압축 파일 시스템 이미지를 만든다.
e mkfs.cramfs --version :: 버전 :: mkfs.cramfs from util-linux 2.39.3
e mkfs.cramfs /tmp/dir out.cramfs :: 이미지 만들기 :: mkfs.cramfs: stat failed on /tmp/dir
@!mkfs.bfs :: mkfs.bfs 장치 :: SCO bfs 파일 시스템을 만든다.
e mkfs.bfs --version :: 버전 :: mkfs.bfs from util-linux 2.39.3
e sudo mkfs.bfs /dev/sdb1 :: 포맷 :: mkfs.bfs: cannot open /dev/sdb1: No such file or directory
@!fsck.minix :: fsck.minix 장치 :: Minix 파일 시스템을 검사한다.
e fsck.minix --version :: 버전 :: fsck.minix from util-linux 2.39.3
e sudo fsck.minix /dev/sdb1 :: 검사 :: fsck.minix: cannot open /dev/sdb1: No such file or directory
@!fsck.cramfs :: fsck.cramfs 파일 :: cramfs 이미지를 검사한다.
e fsck.cramfs --version :: 버전 :: fsck.cramfs from util-linux 2.39.3
e fsck.cramfs out.cramfs :: 검사 :: fsck.cramfs: cannot open out.cramfs
@!parted :: parted [-s] 장치 명령 :: 파티션 표를 보고 만든다. GPT와 MBR 모두 쓴다.
o print :: 파티션 목록
o mklabel gpt :: GPT 표 만들기
o mkpart :: 파티션 만들기
o -s :: 확인 질문 없이
e sudo parted /dev/sda print :: 파티션 보기 :: Model: ATA VBOX HARDDISK (scsi)\nDisk /dev/sda: 26.8GB\nSector size (logical/physical): 512B/512B\nPartition Table: gpt\n\nNumber  Start   End     Size    File system  Name  Flags\n 1      1049kB  2097kB  1049kB                     bios_grub\n 2      2097kB  2150MB  2147MB  ext4\n 3      2150MB  26.8GB  24.7GB
e parted --version :: 버전 :: parted (GNU parted) 3.6\nCopyright (C) 2023 Free Software Foundation, Inc.
@!partprobe :: partprobe [장치] :: 파티션 표 변경을 재부팅 없이 커널에 알린다.
e sudo partprobe /dev/sda :: 커널에 알림 ::
e partprobe --version :: 버전 :: partprobe (GNU parted) 3.6
@!gdisk :: gdisk 장치 :: GPT 파티션 표를 편집하는 대화형 도구.
o -l :: 파티션 목록
e sudo gdisk -l /dev/sda :: 파티션 목록 :: GPT fdisk (gdisk) version 1.0.10\n\nPartition table scan:\n  MBR: protective\n  BSD: not present\n  APM: not present\n  GPT: present\n\nFound valid GPT with protective MBR; using GPT.\nDisk /dev/sda: 52428800 sectors, 25.0 GiB
e gdisk --version :: 버전 :: GPT fdisk (gdisk) version 1.0.10
@!sgdisk :: sgdisk [-p|-n|-d] 장치 :: gdisk를 명령줄에서 쓰는 비대화형 버전.
o -p :: 파티션 표 출력
o -n 번호:시작:끝 :: 파티션 추가
o -d 번호 :: 삭제
e sudo sgdisk -p /dev/sda :: 파티션 표 :: Disk /dev/sda: 52428800 sectors, 25.0 GiB\nSector size (logical/physical): 512/512 bytes\nNumber  Start (sector)    End (sector)  Size       Code  Name\n   1            2048            4095   1024.0 KiB  EF02\n   2            4096         4198399   2.0 GiB     8300\n   3         4198400        52426751   23.0 GiB    8300
e sgdisk --version :: 버전 :: GPT fdisk (sgdisk) version 1.0.10
@!cgdisk :: cgdisk 장치 :: 화면으로 GPT 파티션을 편집한다.
e cgdisk --version :: 버전 :: GPT fdisk (cgdisk) version 1.0.10
e sudo cgdisk /dev/sdb :: 편집 :: Could not open device /dev/sdb
@!fixparts :: fixparts 장치 :: MBR 파티션 표의 문제를 고친다.
e fixparts --version :: 버전 :: FixParts 1.0.10
e sudo fixparts /dev/sdb :: 점검 :: Warning! Unable to open /dev/sdb
@!cryptsetup :: cryptsetup luksFormat|open|close 장치 :: LUKS로 디스크를 암호화하고 열고 닫는다.
o luksFormat :: LUKS로 포맷(데이터 삭제)
o open 장치 이름 :: 복호화 장치로 열기
o close 이름 :: 닫기
o luksDump :: 헤더 정보
e cryptsetup --version :: 버전 :: cryptsetup 2.7.0 flags: UDEV BLKID KEYRING FIPS KERNEL_CAPI HW_OPAL
e sudo cryptsetup luksDump /dev/sdb1 :: 헤더 보기 :: Device /dev/sdb1 does not exist or access denied.
@!veritysetup :: veritysetup format|open 데이터 해시 :: dm-verity로 읽기 전용 장치 무결성을 확인한다.
e veritysetup --version :: 버전 :: veritysetup 2.7.0
e veritysetup --help :: 도움말 ::
@!integritysetup :: integritysetup format|open 장치 :: dm-integrity로 블록 무결성 장치를 만든다.
e integritysetup --version :: 버전 :: integritysetup 2.7.0
e integritysetup --help :: 도움말 ::
@!luksformat :: luksformat 장치 :: 장치를 LUKS로 포맷하고 파일 시스템을 만드는 보조 스크립트.
e luksformat --help :: 도움말 ::
e sudo luksformat -t ext4 /dev/sdb1 :: LUKS 포맷 :: luksformat: cannot open /dev/sdb1
@quota :: quota [-s] [사용자] :: 사용자의 디스크 쿼터 사용량을 보여 준다.
o -s :: 사람이 읽기 쉬운 단위
o -u 사용자 :: 사용자 지정
e quota -s :: 내 쿼터 ::
e quota --version :: 버전 :: Quota utilities version 4.06.
@!quotacheck :: quotacheck -cug 마운트지점 :: 쿼터 데이터베이스를 만들고 검사한다.
o -c :: 새로 만들기
o -u :: 사용자 쿼터
o -g :: 그룹 쿼터
e sudo quotacheck -cug /home :: 쿼터 DB 만들기 :: quotacheck: Quota for users is enabled on mountpoint /home so quotacheck might damage the file.
e quotacheck --version :: 버전 :: quotacheck utility, 4.06.
@!quotaon :: quotaon [-ug] 마운트지점 :: 쿼터를 켠다.
e quotaon --version :: 버전 :: quotaon utility, 4.06.
e sudo quotaon -ug /home :: 쿼터 켜기 :: quotaon: cannot find //aquota.user on /dev/mapper/ubuntu--vg-ubuntu--lv [/]
@!quotaoff :: quotaoff [-ug] 마운트지점 :: 쿼터를 끈다.
e quotaoff --version :: 버전 :: quotaoff utility, 4.06.
e sudo quotaoff -ug /home :: 쿼터 끄기 :: quotaoff: Quota not enforced on /
@!edquota :: edquota [-u 사용자] :: 사용자나 그룹의 쿼터 한도를 편집기로 고친다.
e edquota --version :: 버전 :: edquota utility, 4.06.
e sudo edquota -u ubuntu :: 한도 편집(편집기 실행) :: edquota: Cannot get quota information for user ubuntu
@!repquota :: repquota [-a] :: 파일 시스템의 쿼터 사용 보고서를 보여 준다.
o -a :: 쿼터가 켜진 모든 파일 시스템
e sudo repquota -a :: 보고서 ::
e repquota --version :: 버전 :: repquota utility, 4.06.
@!setquota :: setquota -u 사용자 소프트 하드 소프트i 하드i 파일시스템 :: 명령줄에서 쿼터 한도를 지정한다.
e setquota --version :: 버전 :: setquota utility, 4.06.
e sudo setquota -u ubuntu 1000000 1100000 0 0 / :: 한도 지정 :: setquota: Cannot get quota information for user ubuntu

## 압축·아카이브
@bzip2 :: bzip2 [-dk] 파일 :: bzip2 방식으로 파일을 압축한다. 원본은 지워지고 .bz2가 생긴다.
o -d :: 압축 풀기
o -k :: 원본 유지
o -9 :: 최대 압축
e bzip2 -k a.txt :: 원본 유지하며 압축 ::
e bzip2 --version :: 버전 :: bzip2, a block-sorting file compressor.  Version 1.0.8, 13-Jul-2019.
@bunzip2 :: bunzip2 [-k] 파일.bz2 :: bzip2 파일을 푼다.
o -k :: 압축 파일 유지
e bunzip2 -k a.txt.bz2 :: 압축 풀기 ::
e bunzip2 --version :: 버전 :: bzip2, a block-sorting file compressor.  Version 1.0.8, 13-Jul-2019.
@bzcat :: bzcat 파일.bz2 :: bzip2 파일을 풀어 표준 출력으로 보낸다.
e bzcat a.txt.bz2 :: 내용 보기 ::
e bzcat --version :: 버전 :: bzip2, a block-sorting file compressor.  Version 1.0.8, 13-Jul-2019.
@bzip2recover :: bzip2recover 파일.bz2 :: 손상된 bz2 파일에서 읽을 수 있는 블록을 건진다.
e bzip2recover broken.bz2 :: 복구 :: bzip2recover 1.0.8: extracts blocks from damaged .bz2 files.\nbzip2recover: can't read 'broken.bz2'
e bzip2recover --help :: 도움말 ::
@bzcmp :: bzcmp 파일1.bz2 파일2.bz2 :: 압축된 두 파일을 cmp로 비교한다.
e bzcmp a.bz2 b.bz2 :: 비교 ::
e bzcmp --help :: 도움말 ::
@bzdiff :: bzdiff 파일1.bz2 파일2.bz2 :: 압축된 두 파일을 diff로 비교한다.
e bzdiff a.bz2 b.bz2 :: 비교 ::
e bzdiff --help :: 도움말 ::
@bzgrep :: bzgrep 패턴 파일.bz2 :: 압축된 파일에서 패턴을 찾는다.
e bzgrep error log.bz2 :: 압축 로그 검색 :: bzgrep: log.bz2: No such file or directory
e bzgrep --help :: 도움말 ::
@bzegrep :: bzegrep 패턴 파일.bz2 :: 압축된 파일에서 확장 정규식으로 찾는다.
e bzegrep "err.*" log.bz2 :: 압축 로그 검색 :: bzegrep: log.bz2: No such file or directory
e bzegrep --help :: 도움말 ::
@bzfgrep :: bzfgrep 문자열 파일.bz2 :: 압축된 파일에서 고정 문자열을 찾는다.
e bzfgrep error log.bz2 :: 압축 로그 검색 :: bzfgrep: log.bz2: No such file or directory
e bzfgrep --help :: 도움말 ::
@bzless :: bzless 파일.bz2 :: 압축된 파일을 less로 본다.
e bzless a.txt.bz2 :: 페이지로 보기 ::
e bzless --help :: 도움말 ::
@bzmore :: bzmore 파일.bz2 :: 압축된 파일을 more로 본다.
e bzmore a.txt.bz2 :: 페이지로 보기 ::
e bzmore --help :: 도움말 ::
@bzexe :: bzexe 실행파일 :: 실행 파일을 bzip2로 압축해 스스로 풀리는 실행 파일로 바꾼다.
e bzexe --help :: 도움말 ::
e bzexe /tmp/run.sh :: 압축 :: /tmp/run.sh:\t -3.1%
@gzexe :: gzexe 실행파일 :: 실행 파일을 gzip으로 압축해 스스로 풀리는 실행 파일로 바꾼다.
e gzexe --help :: 도움말 ::
e gzexe /tmp/run.sh :: 압축 :: gzexe: /tmp/run.sh: No such file or directory
@uncompress :: uncompress 파일.Z :: 옛 compress(.Z) 파일을 푼다.
e uncompress a.txt.Z :: 압축 풀기 :: gzip: a.txt.Z: No such file or directory
e uncompress --help :: 도움말 ::
@zcmp :: zcmp 파일1.gz 파일2.gz :: gzip 파일 두 개를 cmp로 비교한다.
e zcmp a.gz b.gz :: 비교 :: zcmp: a.gz: No such file or directory
e zcmp --help :: 도움말 ::
@zdiff :: zdiff 파일1.gz 파일2.gz :: gzip 파일 두 개를 diff로 비교한다.
e zdiff a.gz b.gz :: 비교 :: zdiff: a.gz: No such file or directory
e zdiff --help :: 도움말 ::
@zgrep :: zgrep [옵션] 패턴 파일.gz :: gzip 파일에서 패턴을 찾는다. 로그 로테이션 파일 검색에 쓴다.
o -i :: 대소문자 무시
o -c :: 일치 줄 수
e zgrep error /var/log/syslog.2.gz :: 압축 로그 검색 :: gzip: /var/log/syslog.2.gz: No such file or directory
e zgrep --help :: 도움말 ::
@zegrep :: zegrep 패턴 파일.gz :: gzip 파일에서 확장 정규식으로 찾는다.
e zegrep "err.*" log.gz :: 압축 로그 검색 :: gzip: log.gz: No such file or directory
e zegrep --help :: 도움말 ::
@zfgrep :: zfgrep 문자열 파일.gz :: gzip 파일에서 고정 문자열을 찾는다.
e zfgrep error log.gz :: 압축 로그 검색 :: gzip: log.gz: No such file or directory
e zfgrep --help :: 도움말 ::
@zless :: zless 파일.gz :: gzip 파일을 less로 본다.
e zless /var/log/syslog.2.gz :: 페이지로 보기 :: /var/log/syslog.2.gz: No such file or directory
e zless --help :: 도움말 ::
@zmore :: zmore 파일.gz :: gzip 파일을 more로 본다.
e zmore /var/log/syslog.2.gz :: 페이지로 보기 :: /var/log/syslog.2.gz: No such file or directory
e zmore --help :: 도움말 ::
@zforce :: zforce 파일... :: 이름에 .gz가 없는 gzip 파일에 .gz를 붙인다.
e zforce --help :: 도움말 ::
e zforce a.txt :: 이름 붙이기 ::
@znew :: znew 파일.Z :: .Z 파일을 gzip(.gz)으로 바꾼다.
e znew --help :: 도움말 ::
e znew a.Z :: 변환 :: znew: a.Z: No such file or directory
@xz :: xz [-dkz] [-0..-9] 파일 :: xz 방식으로 압축한다. 압축률이 높고 느리다.
o -d :: 압축 풀기
o -k :: 원본 유지
o -T0 :: 가능한 모든 CPU로
e xz -k a.txt :: 원본 유지하며 압축 ::
e xz --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
@unxz :: unxz [-k] 파일.xz :: xz 파일을 푼다.
e unxz -k a.txt.xz :: 압축 풀기 ::
e unxz --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
@xzcat :: xzcat 파일.xz :: xz 파일을 풀어 표준 출력으로 보낸다.
e xzcat a.txt.xz :: 내용 보기 ::
e xzcat --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
@lzma :: lzma [-dk] 파일 :: 옛 lzma 형식으로 압축한다. xz --format=lzma와 같다.
e lzma --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
e lzma -k a.txt :: 압축 ::
@unlzma :: unlzma 파일.lzma :: lzma 파일을 푼다.
e unlzma --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
e unlzma a.txt.lzma :: 압축 풀기 ::
@lzcat :: lzcat 파일.lzma :: lzma 파일을 풀어 표준 출력으로 보낸다.
e lzcat --version :: 버전 :: xz (XZ Utils) 5.4.5\nliblzma 5.4.5
e lzcat a.txt.lzma :: 내용 보기 ::
@lzmainfo :: lzmainfo 파일.lzma :: lzma 파일의 헤더 정보를 보여 준다.
e lzmainfo --version :: 버전 :: lzmainfo (XZ Utils) 5.4.5
e lzmainfo a.txt.lzma :: 헤더 정보 :: a.txt.lzma\nlzmainfo: a.txt.lzma: File format not recognized
@xzcmp :: xzcmp 파일1.xz 파일2.xz :: xz 파일 두 개를 cmp로 비교한다.
e xzcmp a.xz b.xz :: 비교 :: xzcmp: a.xz: No such file or directory
e xzcmp --help :: 도움말 ::
@xzdiff :: xzdiff 파일1.xz 파일2.xz :: xz 파일 두 개를 diff로 비교한다.
e xzdiff a.xz b.xz :: 비교 :: xzdiff: a.xz: No such file or directory
e xzdiff --help :: 도움말 ::
@xzgrep :: xzgrep 패턴 파일.xz :: xz 파일에서 패턴을 찾는다.
e xzgrep error log.xz :: 압축 로그 검색 :: xzgrep: log.xz: No such file or directory
e xzgrep --help :: 도움말 ::
@xzegrep :: xzegrep 패턴 파일.xz :: xz 파일에서 확장 정규식으로 찾는다.
e xzegrep "err.*" log.xz :: 압축 로그 검색 :: xzegrep: log.xz: No such file or directory
e xzegrep --help :: 도움말 ::
@xzfgrep :: xzfgrep 문자열 파일.xz :: xz 파일에서 고정 문자열을 찾는다.
e xzfgrep error log.xz :: 압축 로그 검색 :: xzfgrep: log.xz: No such file or directory
e xzfgrep --help :: 도움말 ::
@xzless :: xzless 파일.xz :: xz 파일을 less로 본다.
e xzless a.txt.xz :: 페이지로 보기 ::
e xzless --help :: 도움말 ::
@xzmore :: xzmore 파일.xz :: xz 파일을 more로 본다.
e xzmore a.txt.xz :: 페이지로 보기 ::
e xzmore --help :: 도움말 ::
@zstd :: zstd [-dkc] [-레벨] 파일 :: zstd 방식으로 압축한다. 빠르고 압축률도 좋다.
o -d :: 압축 풀기
o -k :: 원본 유지(기본)
o -19 :: 높은 압축 레벨
o -T0 :: 모든 CPU
e zstd a.txt :: 압축 :: a.txt              : Read error (39) : premature end
e zstd --version :: 버전 :: *** Zstandard CLI (64-bit) v1.5.5, by Yann Collet ***
@unzstd :: unzstd 파일.zst :: zstd 파일을 푼다.
e unzstd a.txt.zst :: 압축 풀기 :: a.txt.zst: No such file or directory
e unzstd --version :: 버전 :: *** Zstandard CLI (64-bit) v1.5.5, by Yann Collet ***
@zstdcat :: zstdcat 파일.zst :: zstd 파일을 풀어 표준 출력으로 보낸다.
e zstdcat a.txt.zst :: 내용 보기 :: a.txt.zst: No such file or directory
e zstdcat --version :: 버전 :: *** Zstandard CLI (64-bit) v1.5.5, by Yann Collet ***
@zstdmt :: zstdmt 파일 :: 모든 CPU를 써서 zstd로 압축한다. zstd -T0과 같다.
e zstdmt a.txt :: 병렬 압축 :: a.txt              : Read error (39) : premature end
e zstdmt --version :: 버전 :: *** Zstandard CLI (64-bit) v1.5.5, by Yann Collet ***
@pzstd :: pzstd [-p 스레드] 파일 :: 병렬로 zstd 압축하고 푼다.
e pzstd --version :: 버전 ::
e pzstd a.txt :: 병렬 압축 ::
@zstdgrep :: zstdgrep 패턴 파일.zst :: zstd 파일에서 패턴을 찾는다.
e zstdgrep error log.zst :: 압축 로그 검색 :: log.zst: No such file or directory
e zstdgrep --help :: 도움말 ::
@zstdless :: zstdless 파일.zst :: zstd 파일을 less로 본다.
e zstdless a.txt.zst :: 페이지로 보기 :: a.txt.zst: No such file or directory
e zstdless --help :: 도움말 ::
@zip :: zip [-r] 압축파일.zip 파일... :: zip 파일을 만든다. 설치가 필요하다.
o -r :: 디렉터리 안까지
o -e :: 비밀번호 설정
e zip -r docs.zip /etc/ssh :: 디렉터리 압축 :: \tzip warning: name not matched: /etc/ssh\n\nzip error: Nothing to do! (docs.zip)
e zip --version :: 버전 :: Copyright (c) 1990-2008 Info-ZIP - Type 'zip "-L"' for software license.\nThis is Zip 3.0 (July 5th 2008), by Info-ZIP.
@unzip :: unzip [-l] 압축파일.zip [-d 디렉터리] :: zip 파일을 푼다. 설치가 필요하다.
o -l :: 목록만
o -d 디렉터리 :: 풀 위치
o -o :: 덮어쓰기
e unzip -l docs.zip :: 내용 목록 :: unzip:  cannot find or open docs.zip, docs.zip.zip or docs.zip.ZIP.
e unzip -v :: 버전 :: UnZip 6.00 of 20 April 2009, by Debian. Original by Info-ZIP.
@zipinfo :: zipinfo 파일.zip :: zip 파일의 구성 정보를 보여 준다.
e zipinfo docs.zip :: 구성 정보 :: zipinfo:  cannot find or open docs.zip, docs.zip.zip or docs.zip.ZIP.
e zipinfo -h :: 도움말 ::
@funzip :: funzip [파일.zip] :: zip의 첫 항목을 표준 출력으로 푼다.
e funzip docs.zip :: 첫 항목 풀기 :: funzip:  cannot find docs.zip.
e funzip -h :: 도움말 ::
@unzipsfx :: unzipsfx :: 스스로 풀리는 zip 실행 파일의 앞부분 프로그램.
e unzipsfx --help :: 도움말 ::
e unzipsfx -v :: 버전 ::
@zipcloak :: zipcloak 파일.zip :: zip 파일 항목을 암호화한다.
e zipcloak --help :: 도움말 ::
e zipcloak docs.zip :: 암호화 :: zipcloak error: Could not open input file docs.zip
@zipnote :: zipnote [-w] 파일.zip :: zip 파일의 주석을 보거나 고친다.
o -w :: 주석 쓰기
e zipnote --help :: 도움말 ::
e zipnote docs.zip :: 주석 보기 :: zipnote error: Could not open input file docs.zip
@zipsplit :: zipsplit -n 크기 파일.zip :: 큰 zip 파일을 여러 개로 나눈다.
o -n 크기 :: 조각 크기(바이트)
e zipsplit --help :: 도움말 ::
e zipsplit -n 1000000 docs.zip :: 조각으로 나누기 :: zipsplit error: Could not open input file docs.zip
@cpio :: cpio -o|-i|-t [옵션] :: 아카이브를 만들고 푼다. initramfs와 rpm에서 쓰이는 형식.
o -o :: 만들기(표준 입력의 파일 목록)
o -i :: 풀기
o -t :: 목록
o -d :: 디렉터리 만들기
e cpio --version :: 버전 :: cpio (GNU cpio) 2.15
e cpio -t :: 목록 보기(표준 입력 필요) :: 0 blocks
@mt-gnu :: mt-gnu -f 장치 명령 :: 테이프 장치를 제어한다.
e mt-gnu --version :: 버전 :: mt (GNU cpio) 2.15
e mt-gnu -f /dev/st0 status :: 테이프 상태 :: mt-gnu: /dev/st0: No such file or directory
@tarcat :: tarcat 파일.tar... :: 여러 tar 파일을 하나로 이어 붙인다.
e tarcat --help :: 도움말 ::
e tarcat a.tar b.tar :: 병합 ::
@ar :: ar t|x|r 아카이브 파일 :: 정적 라이브러리(.a)와 deb 같은 ar 아카이브를 만들고 푼다.
o t :: 목록
o x :: 풀기
o r :: 추가
e ar --version :: 버전 :: GNU ar (GNU Binutils for Ubuntu) 2.42
e ar t libx.a :: 목록 :: ar: libx.a: No such file or directory
`;
