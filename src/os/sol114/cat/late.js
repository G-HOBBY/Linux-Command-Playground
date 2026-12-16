// 목록을 다시 훑어 채운 누락분
export const late = String.raw`
## 프로세스·성능
top § top [-bCHIST] [-d 횟수] [-n 줄수] [-s 초] [-u 사용자] § 프로세스를 실시간으로 보여 준다. 11.4 에서는 prstat 이 기본 도구이고 top 은 별도 패키지다. § -b=>일괄 모드 ;; -d=>화면 갱신 횟수 ;; -n=>표시할 프로세스 수 ;; -u=>사용자 지정 § top -b -n 5 -d 1=>일괄 출력 ;; top -u root=>root 프로세스
fmd § fmd [-o 옵션=값] [-R 루트] § 장애 관리 데몬(svc:/system/fmd). 직접 실행하지 않고 SMF 로 다룬다. § -o=>옵션 ;; -R=>루트 § svcs fmd=>서비스 상태 ;; fmadm config=>모듈 목록
isaexec § isaexec 명령 [인자...] § 프로세서 구조에 맞는 실행 파일을 골라 실행한다. § =>옵션 없음 § isaexec /usr/bin/ls=>구조에 맞는 ls ;; isaexec -?=>사용법
## 디스크·ZFS
mt § mt [-f 장치] 명령 [횟수] § 자기 테이프를 제어한다. § -f=>테이프 장치 ;; rewind=>되감기 ;; status=>상태 ;; fsf=>파일 건너뛰기 § mt -f /dev/rmt/0 status=>테이프 상태 ;; mt -f /dev/rmt/0 rewind=>되감기
eject § eject [-dfnqt] [장치|별명] § 이동식 미디어를 꺼낸다. § -d=>기본 장치 이름 ;; -l=>장치 목록 ;; -q=>미디어 있는지 조회 § eject -l=>장치 목록 ;; eject cdrom=>CD 꺼내기
rmformat § rmformat [-DeUl] [-s 파일] [장치] § 이동식 미디어 정보를 보고 포맷한다. § -l=>장치 목록 ;; -D=>미디어 포맷 ;; -U=>UDFS 포맷 § rmformat -l=>이동식 장치 ;; rmformat -s /tmp/slices /dev/rdsk/c2t0d0p0=>슬라이스 설정
rmmount § rmmount [-D] § 이동식 미디어를 마운트하는 도구. 리무버블 볼륨 관리자가 부른다. § -D=>디버그 § svcs rmvolmgr=>서비스 상태 ;; rmmount -?=>사용법
rmvolmgr § rmvolmgr [-s] § 이동식 볼륨 관리 데몬. § -s=>시스템 모드 § svcs rmvolmgr=>서비스 상태 ;; ps -ef | grep rmvolmgr=>프로세스
cdrw § cdrw [-iCdlpsx] [-m 모드] 파일 § CD/DVD 를 굽거나 읽는다. § -l=>장치 목록 ;; -i=>이미지 굽기 ;; -d=>장치 § cdrw -l=>장치 목록 ;; cdrw -i image.iso=>이미지 굽기
cdrecord § cdrecord [-v] [dev=장치] [speed=N] 이미지 § CD 를 굽는다. § -scanbus=>장치 탐색 ;; -v=>자세히 § cdrecord -scanbus=>탐색 ;; cdrecord -v dev=0,0,0 image.iso=>굽기
mkisofs § mkisofs [-R] [-J] [-V 레이블] -o 출력 디렉터리 § ISO9660 이미지를 만든다. § -o=>출력 파일 ;; -R=>Rock Ridge ;; -J=>Joliet ;; -V=>볼륨 레이블 § mkisofs -R -J -o /tmp/a.iso /export/data=>이미지 만들기 ;; mkisofs -V DATA -o /tmp/a.iso /export/data=>레이블 지정
## 네트워크
asradm § asradm register|enable|disable|status|test [옵션] § Oracle Auto Service Request 를 설정한다. § status=>상태 ;; register=>등록 ;; test=>시험 § asradm status=>상태 ;; asradm test=>연결 시험
ftpcount § ftpcount [-s 서버] § ProFTPD 에 접속 중인 사용자 수를 센다. § -s=>서버 § ftpcount=>접속 수 ;; ftpcount -s ftp1=>서버 지정
ftpwho § ftpwho [-v] [-s 서버] § ProFTPD 접속자를 본다. § -v=>자세히 § ftpwho=>접속자 ;; ftpwho -v=>자세히
ftptop § ftptop [-d 초] [-s 서버] § ProFTPD 세션을 실시간으로 본다. § -d=>갱신 간격 § ftptop=>시작 ;; ftptop -d 5=>5초 간격
htpasswd § htpasswd [-bcDn] 파일 사용자 [암호] § Apache 기본 인증용 암호 파일을 관리한다. § -c=>파일 새로 만들기 ;; -b=>명령줄 암호 ;; -D=>사용자 삭제 § htpasswd -c /etc/apache2/2.4/.htpasswd kim=>새 파일 ;; htpasswd -D /etc/apache2/2.4/.htpasswd kim=>삭제
htdigest § htdigest [-c] 파일 영역 사용자 § Apache 다이제스트 인증 암호 파일을 관리한다. § -c=>새로 만들기 § htdigest -c /etc/apache2/2.4/.htdigest realm kim=>새 파일 ;; htdigest /etc/apache2/2.4/.htdigest realm lee=>추가
ab § ab [-c 동시수] [-n 요청수] URL § Apache 서버 부하를 시험한다. § -n=>요청 수 ;; -c=>동시 접속 수 ;; -k=>keep-alive § ab -n 100 -c 10 http://localhost/=>부하 시험 ;; ab -V=>버전
lynx § lynx [-dump] [-source] URL § 텍스트 웹 브라우저. § -dump=>텍스트로 출력 ;; -source=>HTML 원문 § lynx -dump http://localhost/=>텍스트 출력 ;; lynx -version=>버전
links § links [-dump] [URL] § 텍스트 웹 브라우저. § -dump=>텍스트로 출력 § links -dump http://localhost/=>텍스트 출력 ;; links -version=>버전
mutt § mutt [-s 제목] [-a 첨부] 수신자 § 텍스트 메일 클라이언트. § -s=>제목 ;; -a=>첨부 ;; -f=>메일함 § mutt -f /var/mail/root=>메일함 열기 ;; mutt -s hi root=>보내기
## 압축·백업
lz4 § lz4 [-cdfkz] [-1..9] 파일 § LZ4 로 빠르게 압축한다. § -d=>해제 ;; -c=>표준 출력 ;; -k=>원본 유지 § lz4 /tmp/a=>압축 ;; lz4 -d /tmp/a.lz4=>해제
7z § 7z a|x|l|t 아카이브 [파일...] § 7-Zip 아카이브를 만들고 푼다. § a=>추가 ;; x=>경로 유지해 추출 ;; l=>목록 ;; t=>검사 § 7z a /tmp/a.7z /etc/hosts=>압축 ;; 7z l /tmp/a.7z=>목록
rmt § rmt § 원격 테이프 서버. ufsdump, tar 가 원격 테이프로 쓸 때 부른다. § =>옵션 없음 § ufsdump 0uf host:/dev/rmt/0 /export/data=>원격 테이프 덤프 ;; rmt -?=>사용법
unpack § unpack 파일.z... § pack 으로 줄인 파일을 푼다. § =>옵션 없음 § unpack /tmp/a.z=>해제 ;; pcat /tmp/a.z=>화면으로
pcat § pcat 파일.z... § pack 파일을 풀어 표준 출력으로 보낸다. § =>옵션 없음 § pcat /tmp/a.z=>내용 보기 ;; pcat /tmp/a.z | wc -l=>줄 수
bdiff § bdiff 파일1 파일2 [줄수] [-s] § 큰 파일의 차이를 나눠서 비교한다. § -s=>진단 메시지 생략 § bdiff /tmp/big1 /tmp/big2=>비교 ;; bdiff /tmp/big1 /tmp/big2 500=>500줄 단위
jq § jq [-rc] 필터 [파일] § JSON 을 걸러 낸다. § -r=>따옴표 없이 ;; -c=>한 줄로 ;; -e=>결과로 종료 코드 § echo '{"a":1}' | jq .a=>값 뽑기 ;; jq --version=>버전
node § node [-e 코드] [스크립트] § Node.js 실행 환경. § -e=>코드 한 줄 ;; -v=>버전 § node -v=>버전 ;; node -e 'console.log(1)'=>한 줄 실행
npm § npm install|ls|run|-v [패키지] § Node.js 패키지 관리자. § install=>설치 ;; ls=>목록 ;; run=>스크립트 실행 § npm -v=>버전 ;; npm ls=>설치된 패키지
`;
