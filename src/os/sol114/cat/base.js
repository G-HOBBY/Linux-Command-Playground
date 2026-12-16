// 표준 유닉스 사용자 명령(man 섹션 1)
export const base = String.raw`
## 파일·디렉터리
tar § tar c|x|t[vf...] [아카이브] [파일...] § 아카이브를 만들거나 푼다. 첫 인자에 옵션 문자를 붙여 쓰고 앞에 -를 붙이지 않는 것이 전통 형식이다. § c=>생성 ;; x=>추출 ;; t=>목록 ;; v=>자세히 ;; f=>아카이브 파일 지정 § tar cvf /tmp/etc.tar /etc/hosts=>hosts 를 묶기 ;; tar tvf /tmp/etc.tar=>묶음 내용 보기
cpio § cpio -o|-i|-p [옵션] § 표준 입력의 파일 이름 목록으로 아카이브를 만들거나(-o) 푼다(-i). § -o=>아카이브 생성 ;; -i=>추출 ;; -p=>디렉터리로 복사 ;; -t=>목록 ;; -d=>필요한 디렉터리 생성 § find /etc -name hosts | cpio -ov > /tmp/a.cpio=>find 결과를 묶기 ;; cpio -it < /tmp/a.cpio=>목록 보기
gzip § gzip [-cdfv] [파일...] § gzip 으로 압축한다. 원본은 .gz 파일로 바뀐다. § -d=>해제 ;; -c=>표준 출력으로 ;; -f=>덮어쓰기 ;; -v=>압축률 표시 § gzip /tmp/a.txt=>a.txt.gz 만들기 ;; gzip -d /tmp/a.txt.gz=>해제
gunzip § gunzip [-cfv] [파일...] § .gz 파일을 푼다. gzip -d 와 같다. § -c=>표준 출력으로 ;; -f=>덮어쓰기 § gunzip /tmp/a.txt.gz=>해제 ;; gunzip -c /tmp/a.txt.gz=>내용만 보기
gzcat § gzcat 파일.gz... § 압축을 풀어 표준 출력으로 보낸다. § =>옵션 없음 § gzcat /tmp/a.txt.gz=>압축 파일 내용 보기 ;; gzcat /tmp/a.txt.gz | head -n 3=>앞부분만
zcat § zcat 파일.Z... § compress 로 압축한 .Z 파일을 풀어 표준 출력으로 보낸다. § =>옵션 없음 § zcat /tmp/a.txt.Z=>내용 보기 ;; zcat /tmp/a.txt.Z | wc -l=>줄 수
compress § compress [-cfv] [파일...] § 전통적인 LZW(.Z) 압축. § -c=>표준 출력으로 ;; -f=>덮어쓰기 ;; -v=>압축률 표시 § compress /tmp/a.txt=>a.txt.Z 만들기 ;; compress -c /tmp/a.txt > /tmp/b.Z=>원본 유지
uncompress § uncompress [-cfv] [파일...] § compress 로 만든 .Z 파일을 푼다. § -c=>표준 출력으로 ;; -f=>덮어쓰기 § uncompress /tmp/a.txt.Z=>해제 ;; uncompress -c /tmp/a.txt.Z=>내용만 보기
bzip2 § bzip2 [-cdfkvz] [파일...] § bzip2 로 압축한다. § -d=>해제 ;; -k=>원본 유지 ;; -c=>표준 출력으로 ;; -v=>자세히 § bzip2 /tmp/a.txt=>a.txt.bz2 만들기 ;; bzip2 -dk /tmp/a.txt.bz2=>원본을 지우지 않고 해제
bunzip2 § bunzip2 [-cfkv] [파일...] § .bz2 파일을 푼다. § -k=>압축 파일 유지 ;; -c=>표준 출력으로 § bunzip2 /tmp/a.txt.bz2=>해제 ;; bunzip2 -c /tmp/a.txt.bz2=>내용만 보기
bzcat § bzcat 파일.bz2... § bz2 압축을 풀어 표준 출력으로 보낸다. § =>옵션 없음 § bzcat /tmp/a.txt.bz2=>내용 보기 ;; bzcat /tmp/a.txt.bz2 | wc -l=>줄 수
unzip § unzip [-lptv] 파일.zip [파일...] [-d 디렉터리] § zip 아카이브를 푼다(compress/unzip 패키지). § -l=>목록 ;; -t=>무결성 검사 ;; -p=>표준 출력으로 ;; -d=>풀 디렉터리 § unzip -l /tmp/a.zip=>목록 ;; unzip /tmp/a.zip -d /tmp/out=>풀기
zip § zip [-rqj] 파일.zip 파일... § zip 아카이브를 만든다. § -r=>디렉터리째 ;; -q=>조용히 ;; -j=>경로 없이 파일만 § zip /tmp/a.zip /etc/hosts=>하나 묶기 ;; zip -r /tmp/etc.zip /etc/skel=>디렉터리째
pax § pax [-cdnv] [-f 아카이브] [-rw] [패턴...] § POSIX 아카이브 도구. 읽기(-r), 쓰기(-w), 복사(-rw)를 한다. § -r=>아카이브 읽기 ;; -w=>쓰기 ;; -f=>아카이브 파일 ;; -v=>자세히 § pax -wf /tmp/a.pax /etc/hosts=>묶기 ;; pax -f /tmp/a.pax=>목록
dd § dd if=입력 of=출력 [bs=크기] [count=N] § 블록 단위로 복사하고 변환한다. 끝나면 읽고 쓴 레코드 수를 stderr 로 알린다. § if=>입력 파일 ;; of=>출력 파일 ;; bs=>블록 크기 ;; count=>복사할 블록 수 ;; conv=>변환(noerror, sync 등) § dd if=/dev/zero of=/tmp/z bs=1024 count=4=>4KB 파일 ;; dd if=/etc/hosts of=/tmp/h=>파일 복사
diff § diff [-bcdeifhnu] 파일1 파일2 § 두 텍스트 파일의 차이를 보인다. § -u=>unified 형식 ;; -c=>context 형식 ;; -b=>공백 양 무시 ;; -i=>대소문자 무시 § diff /etc/hosts /tmp/hosts.bak=>차이 보기 ;; diff -u /etc/hosts /tmp/hosts.bak=>unified 형식
cmp § cmp [-ls] 파일1 파일2 § 두 파일을 바이트 단위로 비교한다. 같으면 출력이 없다. § -l=>다른 바이트를 모두 표시 ;; -s=>출력 없이 종료 코드만 § cmp /etc/hosts /tmp/hosts.bak=>비교 ;; cmp -s /etc/hosts /etc/hosts=>같은지만 확인
diff3 § diff3 [-ex3EX] 파일1 파일2 파일3 § 세 파일의 차이를 비교한다. § -e=>ed 스크립트 출력 ;; -3=>3번 파일만 다른 곳 § diff3 a b c=>세 파일 비교 ;; diff3 -e a b c=>ed 스크립트
sdiff § sdiff [-l] [-s] [-o 출력] 파일1 파일2 § 두 파일을 나란히 놓고 비교한다. § -s=>같은 줄은 생략 ;; -w=>줄 너비 지정 § sdiff -s a b=>다른 줄만 ;; sdiff a b=>나란히 보기
comm § comm [-123] 파일1 파일2 § 정렬된 두 파일에서 공통·고유 줄을 열 세 개로 보인다. § -1=>1열 생략 ;; -2=>2열 생략 ;; -3=>3열 생략 § comm -12 a b=>두 파일 공통 줄 ;; comm -23 a b=>a 에만 있는 줄
dircmp § dircmp [-ds] [-w 폭] 디렉터리1 디렉터리2 § 두 디렉터리의 내용을 비교한다. § -d=>다른 파일의 diff 도 출력 ;; -s=>같은 파일 메시지 생략 § dircmp /etc /tmp/etc.bak=>디렉터리 비교 ;; dircmp -d /etc /tmp/etc.bak=>diff 포함
split § split [-l 줄수|-b 바이트] [파일 [접두어]] § 큰 파일을 여러 파일로 나눈다. 기본 접두어는 x. § -l=>줄 수 기준 ;; -b=>바이트 기준 § split -l 100 /var/adm/messages /tmp/m.=>100줄씩 ;; split -b 1m /tmp/big /tmp/big.=>1MB씩
csplit § csplit [-ks] [-f 접두어] 파일 인자... § 줄 번호나 정규식으로 파일을 나눈다. § -f=>출력 파일 접두어 ;; -k=>오류 시 파일 유지 ;; -s=>크기 출력 생략 § csplit -f part /tmp/a 10=>10번째 줄 앞에서 나눔 ;; csplit /tmp/a '/^#/' '{*}'=>패턴마다 나눔
mktemp § mktemp [-dqu] [-p 디렉터리] [템플릿] § 임시 파일이나 디렉터리를 안전하게 만든다. § -d=>디렉터리로 ;; -p=>상위 디렉터리 ;; -u=>이름만 출력 § mktemp /tmp/work.XXXXXX=>임시 파일 ;; mktemp -d=>임시 디렉터리
mkfifo § mkfifo [-m 모드] 이름... § 이름 있는 파이프(FIFO)를 만든다. § -m=>권한 § mkfifo /tmp/pipe1=>FIFO 만들기 ;; mkfifo -m 600 /tmp/pipe2=>권한 지정
mknod § mknod 이름 b|c 주번호 부번호 § 특수 파일(블록·문자 장치)을 만든다. 일반적으로는 devfsadm 이 /dev 를 관리한다. § b=>블록 장치 ;; c=>문자 장치 ;; p=>FIFO § mknod /tmp/fifo p=>FIFO ;; mknod /tmp/dev c 13 2=>문자 장치
mkfile § mkfile [-nv] 크기[b|k|m|g] 파일... § 지정한 크기의 파일을 만든다. 가상 디스크나 스왑 파일에 쓴다. § -n=>디스크 공간을 바로 할당하지 않음 ;; -v=>자세히 § mkfile 10m /tmp/swapfile=>10MB 파일 ;; mkfile -n 1g /tmp/sparse=>희소 파일
install § install [-cdf] [-g 그룹] [-m 모드] [-o 소유자] 원본 대상 § 파일을 복사하면서 권한과 소유자를 지정한다. 대상 디렉터리를 /usr/sbin 등으로 쓸 수 있다. § -m=>권한 ;; -o=>소유자 ;; -g=>그룹 ;; -d=>디렉터리 만들기 § install -m 755 /tmp/run.sh /usr/local/bin=>설치 ;; install -d -m 750 /var/myapp=>디렉터리 만들기
link § link 파일1 파일2 § 하드 링크를 만든다. § =>옵션 없음 § link /tmp/a /tmp/b=>하드 링크 ;; ls -li /tmp/a /tmp/b=>inode 확인
unlink § unlink 파일 § 파일 하나를 지운다. § =>옵션 없음 § unlink /tmp/b=>삭제 ;; ls /tmp/b=>삭제 확인
ncheck § ncheck [-F 유형] [-a] [-i inode,...] [-s] [특수파일] § inode 번호에 대응하는 경로를 찾는다(UFS). § -i=>inode 번호 지정 ;; -a=>. 과 .. 항목 포함 § ncheck -i 2 /dev/rdsk/c1t3d0s0=>inode 2 확인 ;; ncheck -s /dev/rdsk/c1t3d0s0=>특수 파일만
pwdx § pwdx pid... § 프로세스의 작업 디렉터리를 보인다. § =>옵션 없음 § pwdx 1=>init 의 작업 디렉터리 ;; pwdx $$=>현재 쉘
chroot § chroot 새루트 명령 [인자...] § 새 루트 디렉터리에서 명령을 실행한다. § =>옵션 없음 § chroot /tmp/root /bin/ls=>새 루트에서 ls ;; chroot /export/chroot /usr/bin/bash=>쉘
pathchk § pathchk [-p] 경로... § 경로 이름이 유효하고 이식 가능한지 검사한다. § -p=>POSIX 이식성 검사 § pathchk /tmp/a.txt=>검사 ;; pathchk -p /tmp/a b=>이식성 검사
fuser § fuser [-cdfkn] 파일|마운트지점 § 파일을 쓰는 프로세스를 찾는다. § -c=>마운트 지점 전체 ;; -u=>사용자 표시 ;; -k=>해당 프로세스를 KILL ;; -f=>파일만 § fuser -c /export/home=>마운트 지점을 쓰는 PID ;; fuser -u /var/adm/messages=>사용자 포함
ff § ff [-F 유형] [-I] [-i inode] [-p 접두어] 장치 § 파일 시스템의 파일 이름을 inode 순으로 나열한다(UFS). § -I=>inode 번호 출력 ;; -p=>경로 접두어 § ff /dev/rdsk/c1t3d0s0=>목록 ;; ff -I /dev/rdsk/c1t3d0s0=>inode 포함
quot § quot [-acfhnv] 파일시스템|-a § 사용자별 디스크 사용량(UFS). § -a=>모든 마운트된 UFS ;; -f=>파일 수도 표시 ;; -h=>크기 추정 § quot -a=>전체 ;; quot -f /export/home=>파일 수 포함
fssnap § fssnap [-F ufs] [-o 옵션] 마운트지점 § UFS 읽기 전용 스냅샷을 관리한다. § -d=>스냅샷 삭제 ;; -i=>정보 보기 ;; -o=>옵션(bs=백업 저장소) § fssnap -F ufs -o bs=/var/tmp /export/home=>스냅샷 만들기 ;; fssnap -i=>정보 보기
## 텍스트 보기·처리
cksum § cksum [파일...] § 순환 중복 검사(CRC) 값과 바이트 수를 출력한다. § =>옵션 없음 § cksum /etc/hosts=>검사값 ;; cksum /etc/passwd /etc/group=>여러 파일
sum § sum [-r] [파일...] § 파일의 체크섬과 블록 수를 출력한다. § -r=>다른 알고리즘 § sum /etc/hosts=>체크섬 ;; sum -r /etc/hosts=>-r 알고리즘
md5sum § md5sum [-bcw] [파일...] § MD5 해시를 계산하거나 검사한다. § -c=>목록 파일의 해시를 검사 ;; -b=>이진 모드 § md5sum /etc/hosts=>해시 ;; md5sum -c /tmp/list.md5=>검사
digest § digest -a 알고리즘 [-v] 파일... § 암호화 프레임워크의 해시를 계산한다. 알고리즘은 md5, sha1, sha256, sha512 등. § -a=>알고리즘 지정 ;; -l=>알고리즘 목록 ;; -v=>자세히 § digest -a sha256 /etc/hosts=>SHA-256 해시 ;; digest -l=>쓸 수 있는 알고리즘
base64 § base64 [-d] [파일] § Base64 로 인코딩하거나 디코딩한다. § -d=>디코딩 § echo hello | base64=>인코딩=>aGVsbG8K ;; echo aGVsbG8K | base64 -d=>디코딩
od § od [-bcdosx] [파일] § 파일을 8진수나 16진수 등으로 덤프한다. § -c=>문자 ;; -x=>16진 2바이트 ;; -b=>8진 1바이트 ;; -d=>10진 § od -c /etc/release=>문자 덤프 ;; od -x /etc/hosts=>16진 덤프
hexdump § hexdump [-C] [파일] § 파일을 16진수로 덤프한다. § -C=>16진과 ASCII 를 나란히 § hexdump -C /etc/release=>정형 덤프 ;; hexdump /etc/hosts=>기본 덤프
strings § strings [-a] [-n 길이] 파일... § 바이너리 파일에서 읽을 수 있는 문자열을 뽑는다. § -a=>파일 전체 검색 ;; -n=>최소 길이 § strings /usr/bin/ls=>문자열 ;; strings -n 8 /usr/bin/ls=>8자 이상
nl § nl [-b 유형] [-n 형식] [파일] § 줄 번호를 붙여 출력한다. § -b a=>빈 줄도 번호 ;; -n rz=>0 채움 § nl /etc/shells=>번호 붙이기 ;; nl -b a /etc/shells=>빈 줄 포함
pr § pr [-dFt] [-h 머리글] [-l 줄수] [-N] [파일...] § 인쇄용으로 쪽을 나눠 머리글을 붙인다. § -t=>머리글 생략 ;; -h=>머리글 지정 ;; -l=>쪽당 줄 수 § pr -t -2 /etc/shells=>2단 출력 ;; pr -h Shells /etc/shells=>머리글 지정
fold § fold [-bs] [-w 폭] [파일...] § 긴 줄을 지정한 폭으로 접는다. § -w=>폭(기본 80) ;; -s=>공백에서 접기 ;; -b=>바이트 단위 § fold -w 40 /etc/release=>40자로 접기 ;; fold -s -w 30 /etc/release=>단어 경계에서
fmt § fmt [-cs] [-w 폭] [파일...] § 문단을 지정한 폭으로 다시 맞춘다. § -w=>폭 ;; -s=>짧은 줄 합치지 않음 ;; -c=>첫 두 줄 들여쓰기 유지 § fmt -w 60 /etc/release=>폭 맞추기 ;; fmt -s /etc/release=>줄 유지
expand § expand [-t 폭] [파일...] § 탭을 공백으로 바꾼다. § -t=>탭 폭 § expand /etc/hosts=>탭 변환 ;; expand -t 4 /etc/hosts=>폭 4
unexpand § unexpand [-a] [-t 폭] [파일...] § 공백을 탭으로 바꾼다. § -a=>모든 공백 § unexpand /etc/hosts=>앞쪽 공백 변환 ;; unexpand -a /etc/hosts=>모두 변환
paste § paste [-s] [-d 구분자] 파일... § 파일을 줄 단위로 나란히 붙인다. § -d=>구분자 ;; -s=>한 파일을 한 줄로 § paste a b=>나란히 ;; paste -s -d, a=>쉼표로 한 줄에
join § join [-a 번호] [-j 필드] [-t 문자] 파일1 파일2 § 공통 필드를 기준으로 두 파일을 합친다. § -t=>구분자 ;; -a=>짝 없는 줄도 출력 ;; -j=>필드 지정 § join a b=>첫 필드 기준 ;; join -t: a b=>콜론 구분
tsort § tsort [파일] § 위상 정렬을 한다. § =>옵션 없음 § tsort deps.txt=>의존 순서 ;; echo 'a b b c' | tsort=>순서 확인
look § look [-df] 문자열 [파일] § 정렬된 파일에서 문자열로 시작하는 줄을 찾는다. § -d=>사전 순 ;; -f=>대소문자 무시 § look ro /usr/share/lib/dict/words=>ro 로 시작하는 단어 ;; look -f Ro /usr/share/lib/dict/words=>대소문자 무시
col § col [-bfpx] § 역방향 줄바꿈과 반줄 이동을 걸러낸다. man 출력에서 서식을 지울 때 쓴다. § -b=>백스페이스 처리 ;; -x=>탭을 공백으로 § man ls | col -b=>서식 제거 ;; col -x < /tmp/a=>탭 변환
colrm § colrm [시작 [끝]] § 표준 입력에서 지정한 열 범위를 지운다. § =>옵션 없음 § colrm 3 5 < /etc/shells=>3~5열 삭제 ;; colrm 10 < /etc/hosts=>10열부터 삭제
column § column [-tx] [-c 폭] [-s 구분자] [파일...] § 입력을 열로 정렬한다. § -t=>표 형태로 ;; -s=>구분자 ;; -x=>가로 채움 § column -t /etc/hosts=>표로 정리 ;; ls /etc | column -c 80=>열로 나열
line § line § 표준 입력에서 한 줄을 읽어 출력한다. § =>옵션 없음 § echo hi | line=>한 줄 읽기 ;; line < /etc/hosts=>첫 줄
printf § printf 형식 [인자...] § 형식에 맞춰 출력한다(bash 내장도 있다). § =>옵션 없음 § printf '%s=%d\n' a 1=>형식 출력 ;; printf '%5.2f\n' 3.14159=>소수 자릿수
iconv § iconv -f 입력인코딩 -t 출력인코딩 [파일...] § 문자 인코딩을 바꾼다. § -f=>입력 인코딩 ;; -t=>출력 인코딩 ;; -l=>지원 인코딩 목록 § iconv -f EUC-KR -t UTF-8 /tmp/ko.txt=>EUC-KR 에서 UTF-8 ;; iconv -l=>목록
dos2unix § dos2unix [-ascii|-iso|-7] 원본 [대상] § CR/LF 줄바꿈을 LF 로 바꾼다. § -ascii=>ASCII 변환 ;; -iso=>ISO 변환 § dos2unix /tmp/a.txt /tmp/b.txt=>변환해 저장 ;; dos2unix -ascii /tmp/a.txt /tmp/b.txt=>ASCII 변환
unix2dos § unix2dos [-ascii|-iso|-7] 원본 [대상] § LF 줄바꿈을 CR/LF 로 바꾼다. § -ascii=>ASCII 변환 ;; -iso=>ISO 변환 § unix2dos /tmp/a.txt /tmp/b.txt=>변환해 저장 ;; unix2dos -ascii /tmp/a.txt /tmp/b.txt=>ASCII 변환
uuencode § uuencode [원본] 대상이름 § 바이너리를 텍스트(uuencode)로 바꾼다. § =>옵션 없음 § uuencode /tmp/a.bin a.bin > /tmp/a.uu=>인코딩 ;; uuencode a.bin a.bin | mailx root=>메일로 보내기
uudecode § uudecode [-p] [파일...] § uuencode 파일을 원래대로 푼다. § -p=>표준 출력으로 § uudecode /tmp/a.uu=>풀기 ;; uudecode -p /tmp/a.uu=>화면으로
ed § ed [-s] [파일] § 줄 편집기. § -s=>진단 메시지 생략 ;; -p=>프롬프트 지정 § ed /tmp/a.txt=>편집 시작 ;; ed -s /tmp/a.txt=>조용히
ex § ex [-rsv] [파일...] § 줄 편집기. vi 의 ex 모드와 같다. § -s=>조용히 ;; -r=>복구 § ex /tmp/a.txt=>편집 ;; ex -s /tmp/a.txt=>조용히
vi § vi [-rR] [파일...] § 화면 편집기. § -R=>읽기 전용 ;; -r=>복구 § vi /etc/hosts=>파일 편집 ;; vi -R /etc/hosts=>읽기 전용
view § view [파일...] § 읽기 전용으로 여는 vi. § =>옵션 없음 § view /etc/hosts=>읽기 전용 ;; view /etc/release=>버전 파일
nano § nano [파일] § 간단한 화면 편집기(editor/nano 패키지). § -w=>줄 바꿈 안 함 ;; -m=>마우스 § nano /tmp/a.txt=>편집 ;; nano -w /tmp/a.txt=>줄바꿈 없이
emacs § emacs [-nw] [파일] § Emacs 편집기(editor/emacs 패키지). § -nw=>터미널에서 § emacs -nw /tmp/a.txt=>터미널에서 편집 ;; emacs --version=>버전
gettext § gettext [-n] 메시지 § 번역된 메시지를 찾아 출력한다. § -n=>줄바꿈 생략 § gettext "hello"=>번역 메시지 ;; gettext -n "hello"=>줄바꿈 없이
bc § bc [-l] [파일...] § 임의 정밀도 계산기. § -l=>수학 라이브러리 § echo '2^10' | bc=>거듭제곱=>1024 ;; echo 'scale=2; 10/3' | bc -l=>소수점
dc § dc [파일] § 역폴란드 표기 계산기. § =>옵션 없음 § echo '2 3 + p' | dc=>덧셈=>5 ;; echo '10 3 / p' | dc=>나눗셈
factor § factor [수...] § 정수를 소인수분해한다. § =>옵션 없음 § factor 360=>소인수분해=>360: 2 2 2 3 3 5 ;; factor 97=>소수=>97: 97
banner § banner 문자열 § 큰 글씨로 출력한다. § =>옵션 없음 § banner hi=>큰 글씨 ;; banner SOLARIS=>대문자
getconf § getconf [-v 규격] 이름 [경로] § 시스템 설정값을 조회한다. § -a=>모두 보기 ;; -v=>규격 지정 § getconf PAGESIZE=>페이지 크기=>8192 ;; getconf ARG_MAX=>인자 최대 길이
getopt § getopt 옵션문자열 인자... § 명령줄 옵션을 파싱해 정규화한다. § =>옵션 없음 § getopt ab: -a -b val file=>정규화 ;; getopt abc -ab x=>묶인 옵션
## 쉘 내장·작업 제어
alias § alias [이름[=값]] § 명령 별칭을 정의하거나 목록을 본다(bash 내장). § -p=>목록 출력 § alias ll='ls -l'=>별칭 정의 ;; alias=>목록
unalias § unalias [-a] 이름... § 별칭을 지운다(bash 내장). § -a=>전부 § unalias ll=>삭제 ;; unalias -a=>모두 삭제
jobs § jobs [-lnprs] § 현재 쉘의 백그라운드 작업 목록(bash 내장). § -l=>PID 포함 ;; -p=>PID만 § jobs=>작업 목록 ;; jobs -l=>PID 포함
bg § bg [작업] § 정지된 작업을 백그라운드로 보낸다(bash 내장). § =>옵션 없음 § bg %1=>1번 작업 ;; bg=>현재 작업
fg § fg [작업] § 작업을 포그라운드로 가져온다(bash 내장). § =>옵션 없음 § fg %1=>1번 작업 ;; fg=>현재 작업
wait § wait [pid|작업...] § 백그라운드 작업이 끝나길 기다린다(bash 내장). § =>옵션 없음 § wait=>모두 기다림 ;; wait 1234=>해당 PID
disown § disown [-ahr] [작업...] § 작업을 쉘의 작업 목록에서 뺀다(bash 내장). § -a=>모두 ;; -h=>SIGHUP 보내지 않음 § disown %1=>1번 작업 ;; disown -a=>모두
nohup § nohup 명령 [인자...] § 로그아웃해도 명령이 끝나지 않게 한다. 출력은 nohup.out 으로 간다. § =>옵션 없음 § nohup sleep 100 &=>백그라운드 실행 ;; nohup ./run.sh=>스크립트 실행
exec § exec [명령] § 현재 쉘을 명령으로 바꾼다(bash 내장). § =>옵션 없음 § exec ls=>쉘 대신 ls ;; exec 3< /etc/hosts=>파일 기술자 열기
source § source 파일 § 파일의 명령을 현재 쉘에서 실행한다(bash 내장). § =>옵션 없음 § source ~/.bashrc=>설정 다시 읽기 ;; . /etc/profile=>점 명령
test § test 식 § 조건을 검사하고 종료 코드로 알린다. 대괄호 [ ] 형태로도 쓴다. § -f=>일반 파일 ;; -d=>디렉터리 ;; -r=>읽기 가능 ;; -z=>빈 문자열 § test -f /etc/hosts=>파일이 있는가 ;; test -d /tmp=>디렉터리인가
let § let 식... § 산술식을 계산한다(bash 내장). § =>옵션 없음 § let x=3+4=>변수에 저장 ;; let "y = x * 2"=>식 사용
read § read [-p 문구] [-r] 변수... § 한 줄을 읽어 변수에 넣는다(bash 내장). § -r=>백슬래시 해석 안 함 ;; -p=>프롬프트 § read name=>입력 읽기 ;; read -p "OK? " a=>질문
shift § shift [n] § 위치 매개변수를 앞으로 민다(bash 내장). § =>옵션 없음 § shift=>하나 밀기 ;; shift 2=>둘
trap § trap [명령] 신호... § 신호를 받을 때 실행할 명령을 정한다(bash 내장). § -l=>신호 목록 § trap 'echo bye' EXIT=>종료 때 출력 ;; trap -l=>목록
set § set [옵션] [인자...] § 쉘 옵션과 위치 매개변수를 설정한다(bash 내장). § -e=>오류에서 종료 ;; -x=>실행 추적 ;; -o=>옵션 이름으로 § set -x=>추적 켜기 ;; set +x=>끄기
command § command [-pVv] 명령 § 별칭이나 함수를 건너뛰고 명령을 실행하거나 종류를 알린다(bash 내장). § -v=>경로나 종류 출력 ;; -p=>기본 PATH 사용 § command -v ls=>ls 위치 ;; command -p ls=>기본 경로로
hash § hash [-r] [명령] § 명령 경로 캐시를 보거나 지운다(bash 내장). § -r=>캐시 비우기 § hash=>캐시 보기 ;; hash -r=>비우기
whence § whence [-pv] 명령 § 명령의 종류를 알려 준다(ksh93 내장). § -v=>자세히 ;; -p=>경로만 § whence -v ls=>ls 종류 ;; whence cd=>cd 종류
builtin § builtin 이름 [인자...] § 내장 명령을 직접 실행한다(bash 내장). § =>옵션 없음 § builtin echo hi=>내장 echo ;; builtin pwd=>내장 pwd
pushd § pushd [디렉터리] § 디렉터리 스택에 넣고 이동한다(bash 내장). § =>옵션 없음 § pushd /tmp=>이동 ;; pushd=>맨 위 두 개 교체
popd § popd § 디렉터리 스택에서 꺼내 이동한다(bash 내장). § =>옵션 없음 § popd=>이전으로 ;; dirs=>스택 보기
dirs § dirs [-lpv] § 디렉터리 스택을 보인다(bash 내장). § -v=>번호 붙여 ;; -p=>한 줄씩 § dirs=>스택 ;; dirs -v=>번호 포함
declare § declare [-aAfFirx] [이름[=값]] § 변수와 속성을 정한다(bash 내장). § -x=>환경 변수로 내보냄 ;; -i=>정수 ;; -a=>배열 § declare -x A=1=>내보내기 ;; declare -p=>목록
local § local 이름[=값] § 함수 안의 지역 변수를 만든다(bash 내장). § =>옵션 없음 § local x=1=>지역 변수 ;; local=>목록
eval § eval [인자...] § 인자를 이어 붙여 쉘 명령으로 실행한다(bash 내장). § =>옵션 없음 § eval 'echo $HOME'=>변수 해석 ;; eval ls=>명령 실행
ksh § ksh [-c 명령] [스크립트] § Korn 셸(ksh88 계열). 11.4 의 /usr/bin/ksh 는 ksh93 이다. § -c=>명령 한 줄 § ksh -c 'echo hi'=>한 줄 실행 ;; ksh --version=>버전
ksh93 § ksh93 [-c 명령] [스크립트] § Korn Shell 93. § -c=>명령 한 줄 § ksh93 -c 'echo $SHELL'=>한 줄 실행 ;; ksh93 --version=>버전
sh § sh [-c 명령] [스크립트] § 표준 셸. 11.4 에서 /usr/bin/sh 는 ksh93 으로 연결된다. § -c=>명령 한 줄 § sh -c 'echo hi'=>한 줄 실행 ;; sh -n script.sh=>문법 검사
csh § csh [-c 명령] [스크립트] § C 셸. § -c=>명령 한 줄 ;; -f=>시작 파일 읽지 않음 § csh -c 'echo hi'=>한 줄 실행 ;; csh -f=>빠른 시작
zsh § zsh [-c 명령] § Z 셸(shell/zsh 패키지). § -c=>명령 한 줄 § zsh -c 'echo hi'=>한 줄 실행 ;; zsh --version=>버전
jsh § jsh [-c 명령] § 작업 제어 기능이 있는 Bourne 셸. § -c=>명령 한 줄 § jsh -c 'echo hi'=>한 줄 실행 ;; jsh=>대화형
rksh § rksh [-c 명령] § 제한된 Korn 셸. cd 와 PATH 변경이 막힌다. § -c=>명령 한 줄 § rksh -c 'echo hi'=>한 줄 실행 ;; rksh=>대화형
pfksh § pfksh § 프로파일 셸. 권한 프로파일에 지정된 명령에 속성을 적용하며 ksh 로 동작한다. § =>옵션 없음 § pfksh=>시작 ;; pfksh -c 'id'=>한 줄
pfbash § pfbash § 프로파일 셸. 권한 프로파일에 지정된 명령에 속성을 적용하며 bash 로 동작한다. § =>옵션 없음 § pfbash=>시작 ;; pfbash -c 'id'=>한 줄
## 프로세스·성능
at § at [-m] [-f 파일] [-q 큐] 시각 § 지정한 시각에 한 번 실행할 작업을 등록한다. § -f=>명령 파일 ;; -m=>끝나면 메일 ;; -l=>목록 ;; -r=>삭제 § echo 'ls /' | at now + 1 minute=>1분 뒤 실행 ;; at -l=>작업 목록
atq § atq [-c] [-n] [사용자] § 대기 중인 at 작업 목록. § -c=>등록 시각순 ;; -n=>개수만 § atq=>목록 ;; atq -c=>등록순
atrm § atrm [-afi] [작업번호...] § at 작업을 지운다. § -a=>모두 ;; -i=>묻고 지움 § atrm 1234567890.a=>작업 삭제 ;; atrm -a=>모두 삭제
batch § batch § 시스템 부하가 낮을 때 실행할 작업을 등록한다. § =>옵션 없음 § echo 'ls /' | batch=>작업 등록 ;; batch < /tmp/job.sh=>파일로
nice § nice [-n 증분] 명령 § 우선순위를 바꿔 명령을 실행한다. § -n=>증분(기본 10) § nice -n 5 ls=>우선순위 낮춰 실행 ;; nice date=>기본 증분
renice § renice [-n 증분] [-g|-p|-u] ID... § 실행 중인 프로세스의 우선순위를 바꾼다. § -p=>PID ;; -u=>사용자 ;; -g=>프로세스 그룹 § renice -n 5 -p 1234=>PID 1234 ;; renice -n 10 -u kim=>kim 의 프로세스
priocntl § priocntl -l | -d [-i 유형 ID] | -s [-c 클래스] [-i 유형 ID] § 프로세스 스케줄링 클래스와 우선순위를 본다·바꾼다. § -l=>클래스 목록 ;; -d=>현재 설정 ;; -s=>설정 변경 ;; -c=>클래스(TS, FSS, RT, IA, FX) § priocntl -l=>클래스 목록 ;; priocntl -d -i pid 1=>PID 1 설정
w § w [-hlsuw] [사용자] § 로그인한 사용자와 그들이 하는 일. § -h=>머리글 생략 ;; -l=>길게 ;; -s=>짧게 § w=>접속자 ;; w -s=>짧게
users § users § 로그인한 사용자 이름을 한 줄로 보인다. § =>옵션 없음 § users=>사용자 이름 ;; users | wc -w=>접속 수
whodo § whodo [-hl] [사용자] § 접속한 사용자와 그 프로세스를 보인다. § -h=>머리글 생략 ;; -l=>길게 § whodo=>접속자별 프로세스 ;; whodo -l=>길게
finger § finger [-bfhilmpqsw] [사용자...] § 사용자 정보를 보인다. § -s=>짧게 ;; -l=>길게 ;; -m=>정확히 일치 § finger root=>root 정보 ;; finger -s=>접속자 요약
listusers § listusers [-g 그룹] [-l 로그인] § 시스템의 사용자 목록. § -g=>그룹 필터 ;; -l=>로그인 필터 § listusers=>전체 ;; listusers -g staff=>staff 그룹
lastcomm § lastcomm [명령] [사용자] [터미널] § 실행했던 명령의 기록(프로세스 어카운팅). § =>옵션 없음 § lastcomm=>최근 명령 ;; lastcomm root=>root 기록
acctcom § acctcom [-abfhikmqrtv] [파일] § 프로세스 어카운팅 기록을 본다. § -a=>평균 통계 ;; -f=>플래그 ;; -u=>사용자 ;; -v=>자세히 § acctcom=>기록 보기 ;; acctcom -u root=>root 기록
mesg § mesg [y|n] § 다른 사용자의 write 메시지 수신을 켜거나 끈다. § y=>허용 ;; n=>차단 § mesg=>현재 설정 ;; mesg n=>차단
write § write 사용자 [터미널] § 로그인한 다른 사용자 터미널로 메시지를 보낸다. § =>옵션 없음 § write kim=>메시지 보내기 ;; write kim pts/2=>터미널 지정
wall § wall [-a] [-g 그룹] [파일] § 로그인한 모든 사용자에게 메시지를 보낸다. § -a=>모든 터미널 ;; -g=>그룹 § echo 'reboot at 22:00' | wall=>공지 ;; wall /tmp/notice=>파일 내용
newgrp § newgrp [-l | -] [그룹] § 현재 쉘의 그룹 ID 를 바꾼다. § -=>환경 초기화 § newgrp staff=>staff 로 ;; newgrp=>기본 그룹으로
sleep § sleep 초 § 지정한 시간 쉰다. § =>옵션 없음 § sleep 1=>1초 ;; sleep 0=>바로 끝남
yes § yes [문자열] § 문자열을 계속 출력한다. § =>옵션 없음 § yes | head -n 2=>두 줄만 ;; yes ok | head -n 3=>ok 세 줄
tput § tput [-T 터미널] 기능 § 터미널 기능 값을 출력한다. § -T=>터미널 종류 § tput cols=>열 수=>80 ;; tput clear=>화면 지우기
stty § stty [-a|-g] [설정...] § 터미널 입출력 설정을 보고 바꾼다. § -a=>전체 보기 ;; -g=>저장용 형식 § stty -a=>전체 ;; stty sane=>기본값으로
script § script [-a] [파일] § 터미널 세션을 파일에 기록한다. § -a=>덧붙임 § script /tmp/session.log=>기록 시작 ;; exit=>기록 끝
reset § reset § 터미널을 초기화한다. § =>옵션 없음 § reset=>초기화 ;; stty sane=>설정만 복구
tset § tset [-eIQs] [-m 매핑] [터미널] § 터미널 종류를 설정한다. § -s=>환경 변수 설정문 출력 ;; -Q=>메시지 생략 § tset -s vt100=>설정문 출력 ;; tset -Q xterm=>조용히
tabs § tabs [-n | -a | -f ...] § 터미널의 탭 정지 위치를 설정한다. § -8=>8칸마다 ;; -4=>4칸마다 § tabs -4=>4칸 탭 ;; tabs -8=>8칸 탭
infocmp § infocmp [-d] [터미널...] § terminfo 항목을 비교하거나 출력한다. § -d=>다른 항목만 ;; -1=>한 줄에 하나 § infocmp xterm=>xterm 항목 ;; infocmp -1 vt100=>한 줄씩
tic § tic [-v] 파일 § terminfo 소스를 컴파일한다. § -v=>자세히 § tic xterm.src=>컴파일 ;; tic -v xterm.src=>자세히
captoinfo § captoinfo [-1] [파일] § termcap 설명을 terminfo 형식으로 바꾼다. § -1=>한 줄씩 § captoinfo /etc/termcap=>변환 ;; captoinfo -1 /etc/termcap=>한 줄씩
## 시스템 정보·설정
arch § arch [-k] § 하드웨어 종류를 출력한다. § -k=>커널 구조 § arch=>sun4 ;; arch -k=>sun4v
logname § logname § 로그인 이름을 출력한다. § =>옵션 없음 § logname=>root ;; echo $(logname)=>변수로
pagesize § pagesize [-a] § 메모리 페이지 크기를 출력한다. § -a=>가능한 모든 크기 § pagesize=>기본 크기=>8192 ;; pagesize -a=>지원 크기
nproc § nproc [--all] § 쓸 수 있는 프로세서 수를 출력한다(GNU coreutils). § --all=>설치된 전체 § nproc=>수 ;; nproc --all=>전체
cal § cal [[월] 년] § 달력을 출력한다. § =>옵션 없음 § cal 12 2026=>2026년 12월 ;; cal 2 2028=>2028년 2월
calendar § calendar [-] § 오늘과 내일의 일정을 ~/calendar 에서 찾아 보인다. § -=>모든 사용자 § calendar=>일정 보기 ;; calendar -=>전체
sync § sync § 메모리의 파일시스템 변경을 디스크로 내보낸다. § =>옵션 없음 § sync=>동기화 ;; sync; echo $?=>종료 코드 확인
expr § expr 식 § 산술·문자열 식을 계산한다. § =>옵션 없음 § expr 2 + 3=>덧셈=>5 ;; expr 10 / 3=>정수 나눗셈=>3
tzselect § tzselect § 대화형으로 시간대를 고른다. § =>옵션 없음 § tzselect=>시작 ;; tzselect 2>/dev/null=>조용히
zdump § zdump [-v] [-c 연도] [시간대...] § 시간대의 현재 시각을 출력한다. § -v=>전환 시점 모두 ;; -c=>연도 범위 § zdump Asia/Seoul=>서울 시각 ;; zdump -v -c 2025,2026 Asia/Seoul=>전환 시점
ipcs § ipcs [-abcmopqst] § System V IPC 상태(공유 메모리, 세마포어, 큐). § -m=>공유 메모리 ;; -q=>메시지 큐 ;; -s=>세마포어 ;; -a=>자세히 § ipcs=>전체 ;; ipcs -m=>공유 메모리
ipcrm § ipcrm [-m id | -q id | -s id] § IPC 자원을 지운다. § -m=>공유 메모리 ;; -q=>메시지 큐 ;; -s=>세마포어 § ipcrm -m 1234=>공유 메모리 삭제 ;; ipcrm -q 5=>큐 삭제
newtask § newtask [-p 프로젝트] [-c pid|명령] § 새 태스크를 만들어 명령을 실행한다. § -p=>프로젝트 ;; -c=>기존 프로세스 이동 § newtask -p default ls=>태스크로 실행 ;; newtask -c 1234=>이동
projects § projects [-d] [사용자] § 사용자가 속한 프로젝트를 보인다. § -d=>기본 프로젝트 § projects=>목록 ;; projects -d=>기본 프로젝트
getzonepath § getzonepath 존이름 § 존의 경로를 출력한다. § =>옵션 없음 § getzonepath zone1=>zone1 경로 ;; getzonepath global=>전역 존
`;
