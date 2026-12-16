// 표준 유닉스 유틸리티(/usr/bin). man(1) 기준. 실행 결과는 재현하지 않고 사용법만 안내한다.
export const groups = [
  {
    name: '표준 유틸리티 - 텍스트·변환',
    lines: `
bc :: bc [-l] [파일...] :: 임의 정밀도 계산기. 표준 입력의 식을 계산한다. :: -l => 수학 라이브러리 로드, 소수 자릿수 20 ::  echo "2^10" | bc => 1024 계산 ;; echo "scale=2; 10/3" | bc => 소수 둘째 자리까지
dc :: dc [파일] :: 역폴란드 표기법 계산기. :: ::  echo "2 3 + p" | dc => 5 출력 ;; dc /tmp/calc.dc => 파일의 명령 실행
expr :: expr 식 :: 인자로 받은 식을 계산하고 결과를 출력한다. 연산자 앞뒤에 공백이 필요하다. :: ::  expr 3 + 4 => 7 ;; expr /etc/hosts : '.*' => 문자열 길이 비교
comm :: comm [-123] 파일1 파일2 :: 정렬된 두 파일을 비교해 공통 줄과 고유 줄을 열로 나눠 보여 준다. :: -1 => 파일1에만 있는 줄 숨김 ;; -2 => 파일2에만 있는 줄 숨김 ;; -3 => 공통 줄 숨김 :: comm -12 a.txt b.txt => 공통 줄만 ;; comm -3 a.txt b.txt => 한쪽에만 있는 줄
join :: join [-a 번호] [-e 문자열] [-j 필드] [-t 구분자] 파일1 파일2 :: 공통 필드로 두 정렬 파일의 줄을 합친다. :: -t => 필드 구분자 ;; -a => 짝이 없는 줄도 출력 ;; -j => 합칠 필드 지정 :: join -t: -j1 1 -j2 1 a b => 첫 필드로 합침 ;; join -a 1 a.txt b.txt => 파일1의 짝 없는 줄 포함
paste :: paste [-s] [-d 목록] 파일... :: 파일의 줄을 옆으로 이어 붙인다. :: -d => 구분자 목록 ;; -s => 한 파일을 한 줄로 :: paste a.txt b.txt => 두 파일을 열로 결합 ;; paste -s -d, a.txt => 한 줄로 쉼표 결합
split :: split [-b 크기] [-l 줄수] [파일 [접두어]] :: 큰 파일을 여러 조각으로 나눈다. 조각 이름은 접두어 뒤에 aa, ab 순으로 붙는다. :: -l => 조각당 줄 수 ;; -b => 조각당 바이트 수 :: split -l 1000 /tmp/big.log /tmp/part. => 1000줄씩 나눔 ;; split -b 1m /tmp/big.log => 1MB 단위로 나눔
csplit :: csplit [-s] [-k] [-f 접두어] 파일 인수... :: 줄 번호나 패턴 기준으로 파일을 나눈다. :: -f => 출력 파일 접두어 ;; -s => 바이트 수 출력 생략 ;; -k => 오류가 나도 만든 조각 유지 :: csplit -f part /tmp/a.txt 10 => 10번째 줄 앞에서 나눔 ;; csplit -s /tmp/a.txt '/^END/' => 패턴 위치에서 나눔
nl :: nl [-b 형식] [-n 형식] [-s 구분자] [-w 너비] [파일] :: 줄 번호를 붙여 출력한다. :: -b a => 모든 줄에 번호 ;; -w => 번호 자릿수 ;; -s => 번호와 본문 사이 문자열 :: nl -b a /etc/hosts => 빈 줄 포함 번호 ;; nl -w 3 -s: /etc/hosts => 폭 3, 구분자 콜론
fold :: fold [-bs] [-w 폭] [파일...] :: 긴 줄을 지정한 폭에서 접어 출력한다. :: -w => 폭 지정(기본 80) ;; -s => 공백에서 접음 ;; -b => 바이트 단위로 계산 :: fold -w 40 /etc/hosts => 40자에서 접음 ;; fold -s -w 60 /tmp/a.txt => 단어 경계에서 접음
fmt :: fmt [-cs] [-w 폭] [파일...] :: 문단을 지정한 폭에 맞춰 다시 채운다. :: -w => 폭 지정 ;; -c => 첫 두 줄 들여쓰기 유지 ;; -s => 긴 줄만 나누고 짧은 줄은 합치지 않음 :: fmt -w 60 /tmp/a.txt => 60자 폭으로 정리 ;; fmt -s /tmp/a.txt => 줄 합치기 없이 나누기만
od :: od [-bcdosx] [-A 기수] [-j 건너뛸바이트] [-N 바이트수] [파일] :: 파일 내용을 8진수, 16진수, 문자 등으로 덤프한다. :: -c => 문자 형태 ;; -x => 16진수(2바이트) ;; -b => 8진수 바이트 ;; -j => 시작 위치 건너뛰기 :: od -c /etc/hosts => 문자 덤프 ;; od -x /etc/hosts | head => 16진 덤프 앞부분
rev :: rev [파일...] :: 각 줄의 글자 순서를 뒤집는다. :: ::  echo hpux | rev => xupg 형태로 뒤집음 ;; rev /etc/hostname => 파일 줄 뒤집기
tsort :: tsort [파일] :: 위상 정렬. 'A B' 쌍으로 된 선후 관계를 순서대로 출력한다. :: ::  echo "a b b c" | tsort => a b c 순 ;; tsort deps.txt => 의존 관계 파일 정렬
expand :: expand [-t 목록] [파일...] :: 탭을 공백으로 바꾼다. :: -t => 탭 간격 ;; -tN1,N2 => 여러 탭 위치 :: expand -t 4 /tmp/a.txt => 탭 간격 4 ;; expand /tmp/a.txt => 기본 8칸
ul :: ul [-i] [-t 단말] [파일...] :: 밑줄 문자를 단말에 맞는 표현으로 바꾼다. :: -i => 밑줄을 별도 줄에 표시 ;; -t => 단말 종류 지정 :: ul -t vt100 /tmp/man.out => vt100용 변환 ;; man ls | ul => 도움말 밑줄 처리
col :: col [-bfpx] [-l 줄수] :: 역방향 줄 이동 제어 문자를 걸러 낸다. nroff 출력 정리에 쓴다. :: -b => 역방향 이동 없이 마지막 글자만 ;; -x => 탭을 공백으로 바꾸지 않음 ;; -f => 반 줄 앞으로 이동 허용 :: man ls | col -b > /tmp/ls.txt => 도움말을 평문으로 저장 ;; col -bx < /tmp/nroff.out => 제어 문자 제거
uuencode :: uuencode [원본파일] 대상이름 :: 이진 파일을 7비트 텍스트로 인코딩한다. :: ::  uuencode /tmp/a.tar a.tar > /tmp/a.uu => 인코딩 ;; uuencode a.tar a.tar | mailx root => 메일로 전송
iconv :: iconv -f 원본코드 -t 대상코드 [파일] :: 문자 인코딩을 변환한다. :: -f => 원본 코드 세트 ;; -t => 대상 코드 세트 :: iconv -f eucKR -t utf8 /tmp/a.txt => EUC-KR에서 UTF-8로 ;; iconv -f utf8 -t roman8 /tmp/a.txt => UTF-8에서 roman8로
strings :: strings [-a] [-o] [-n 길이] 파일... :: 이진 파일 안의 인쇄 가능한 문자열을 출력한다. :: -a => 파일 전체 검색 ;; -o => 위치(8진수) 표시 ;; -n => 최소 길이 :: strings /usr/bin/ls | head => 문자열 앞부분 ;; strings -a -n 8 /sbin/init => 8자 이상 전체 검색
what :: what [-s] 파일... :: 파일 안의 @(#) 식별 문자열을 출력한다. 소스 버전 확인에 쓴다. :: -s => 첫 번째 일치만 :: what /usr/bin/ls => 버전 문자열 ;; what -s /sbin/init => 첫 항목만
cksum :: cksum [파일...] :: CRC 체크섬과 바이트 수를 출력한다. :: ::  cksum /etc/hosts => 체크섬, 크기, 이름 ;; cksum /usr/bin/ls /usr/bin/cat => 여러 파일
sum :: sum [-r] 파일... :: 체크섬과 블록 수를 출력한다. :: -r => 다른 알고리즘 사용 :: sum /etc/hosts => 체크섬과 블록 ;; sum -r /etc/hosts => -r 알고리즘
ed :: ed [-s] [-p 프롬프트] [파일] :: 줄 단위 편집기. :: -s => 진단 메시지 생략 ;; -p => 명령 프롬프트 지정 :: ed /etc/hosts => 파일 편집 ;; ed -s /tmp/a.txt => 조용한 모드
ex :: ex [-rRsv] [-t 태그] [-w 크기] [파일...] :: vi의 줄 편집 모드. :: -R => 읽기 전용 ;; -s => 대화형 메시지 생략 ;; -r => 복구 :: ex /etc/hosts => 편집 시작 ;; ex -R /etc/passwd => 읽기 전용으로 열기
view :: view [파일...] :: 읽기 전용으로 여는 vi. :: ::  view /etc/hosts => 읽기 전용 열기 ;; view /etc/inittab => 수정 없이 확인
diff3 :: diff3 [-exEX3] 파일1 파일2 파일3 :: 세 파일의 차이를 비교한다. :: -e => 병합용 ed 스크립트 ;; -3 => 파일3만 다른 부분 :: diff3 a b c => 세 파일 비교 ;; diff3 -e a b c > /tmp/merge.ed => 병합 스크립트 생성
sdiff :: sdiff [-l] [-s] [-w 폭] [-o 출력파일] 파일1 파일2 :: 두 파일을 좌우로 나란히 비교한다. :: -s => 같은 줄은 생략 ;; -w => 출력 폭 ;; -l => 같은 줄은 왼쪽만 :: sdiff -s a.txt b.txt => 다른 줄만 ;; sdiff -w 100 a.txt b.txt => 폭 100
dircmp :: dircmp [-d] [-s] [-w 폭] 디렉터리1 디렉터리2 :: 두 디렉터리의 내용을 비교한다. :: -d => 다른 파일의 diff 표시 ;; -s => 같은 파일 메시지 생략 :: dircmp /etc /tmp/etc.bak => 디렉터리 비교 ;; dircmp -d dir1 dir2 => 차이 내용까지
spell :: spell [-b] [-v] [파일...] :: 철자가 의심되는 단어를 출력한다. :: -b => 영국식 철자 ;; -v => 어근 확장 표시 :: spell /tmp/report.txt => 틀린 단어 목록 ;; echo "teh" | spell => 표준 입력 검사
units :: units [-q] [-v] :: 단위 환산 프로그램. 대화형으로 변환 비율을 알려 준다. :: -q => 프롬프트 문구 생략 ;; -v => 자세히 :: units => 대화형 시작 ;; units -q => 조용히 시작
m4 :: m4 [-e] [-s] [-Dname[=값]] [-Uname] [파일...] :: 매크로 처리기. :: -D => 매크로 정의 ;; -U => 정의 해제 ;; -s => #line 줄 출력 :: m4 -DHOST=hpux01 tmpl.m4 => 매크로 값 지정 ;; m4 defs.m4 file.m4 => 정의 파일과 함께
newform :: newform [-s] [-i 탭] [-o 탭] [-l 길이] [파일...] :: 텍스트 파일의 형식(탭, 줄 길이)을 바꾼다. :: -i => 입력 탭 위치 ;; -o => 출력 탭 위치 ;; -l => 줄 길이 :: newform -i-8 /tmp/a.txt => 탭 간격 해석 지정 ;; newform -l72 /tmp/a.txt => 줄 길이 72
printf :: printf 형식 [인자...] :: C 방식의 형식 문자열로 출력한다. :: ::  printf "%s %d\\n" host 3 => 문자열과 숫자 ;; printf "%5.1f\\n" 3.14159 => 소수 서식
banner :: banner 문자열... :: 문자열을 큰 글씨로 출력한다. :: ::  banner hpux => 큰 글씨 출력 ;; banner "ok" => 두 글자
`,
  },
  {
    name: '표준 유틸리티 - 파일·디스크·쉘',
    lines: `
mkfifo :: mkfifo [-m 모드] 파일... :: 이름 있는 파이프(FIFO)를 만든다. :: -m => 권한 지정 :: mkfifo /tmp/pipe1 => FIFO 생성 ;; mkfifo -m 600 /tmp/pipe2 => 권한 지정
mktemp :: mktemp [-d] [-p 디렉터리] [템플릿] :: 임시 파일이나 디렉터리를 만들고 이름을 출력한다. :: -d => 디렉터리 생성 :: mktemp => 임시 파일 ;; mktemp -d => 임시 디렉터리
pathchk :: pathchk [-p] 경로... :: 경로 이름이 이식 가능한지 검사한다. :: -p => POSIX 이식성 기준으로 검사 :: pathchk /tmp/a.txt => 유효성 검사 ;; pathchk -p /tmp/file name => 이식성 검사
cal :: cal [[월] 연도] :: 달력을 출력한다. :: ::  cal 12 2026 => 2026년 12월 ;; cal 2026 => 2026년 전체
calendar :: calendar [-] :: 홈의 calendar 파일에서 오늘과 내일 일정을 찾아 보여 준다. :: -  => 모든 사용자의 일정을 메일로 :: calendar => 오늘 일정 ;; calendar - => 전체 사용자 대상
chacl :: chacl [-r] [-f 파일] ACL 파일... :: ACL을 수정한다. 형식 (user.group, 모드)로 지정한다. :: -r => 하위까지 ;; -f => 다른 파일의 ACL 복사 :: chacl 'bob.%=rw-' /tmp/a.txt => bob에게 rw 허용 ;; chacl -f /tmp/a.txt /tmp/b.txt => ACL 복사
lsacl :: lsacl 파일... :: 파일의 ACL을 (사용자.그룹, 모드) 형식으로 보여 준다. :: ::  lsacl /etc/hosts => ACL 조회 ;; lsacl /tmp/a.txt /tmp/b.txt => 여러 파일
getaccess :: getaccess [-a] [-u 사용자] [파일...] :: 사용자의 파일 접근 권한을 확인한다. :: -u => 대상 사용자 ;; -a => 모든 접근 권한 표시 :: getaccess /etc/hosts => 현재 사용자의 권한 ;; getaccess -u bin /etc/hosts => bin의 권한
chatr :: chatr [옵션] 실행파일... :: 실행 파일의 속성(공유 라이브러리 경로, 페이지 크기 등)을 보거나 바꾼다. :: +s => 공유 라이브러리 경로 탐색 켜기 ;; +b => 포함할 경로 지정 ;; +pi => 명령 페이지 크기 지정 :: chatr /usr/bin/ls => 속성 조회 ;; chatr +s enable /tmp/a.out => SHLIB_PATH 사용 허용
ldd :: ldd 실행파일 :: 실행 파일이 쓰는 공유 라이브러리를 보여 준다. :: ::  ldd /usr/bin/ls => 의존 라이브러리 ;; ldd /tmp/a.out => 사용자 프로그램
elfdump :: elfdump [-a] [-H] [-s] 파일 :: ELF 파일의 구조를 덤프한다. :: -H => 헤더 ;; -s => 심볼 테이블 ;; -a => 전체 :: elfdump -H /usr/bin/ls => ELF 헤더 ;; elfdump -s /tmp/a.out => 심볼 목록
odump :: odump [옵션] 파일 :: PA-RISC 객체 파일의 구조를 덤프한다. :: -fh => 파일 헤더 ;; -sym => 심볼 테이블 :: odump -fh /usr/bin/ls => 파일 헤더 ;; odump -sym /tmp/a.out => 심볼
nm :: nm [-pxdr] 파일... :: 객체 파일의 심볼 테이블을 출력한다. :: -x => 16진수 ;; -p => 단순 형식 :: nm /tmp/a.o => 심볼 ;; nm -x /tmp/a.out => 16진수 값
size :: size [-f] [-F] 파일... :: 객체 파일 섹션의 크기를 출력한다. :: -f => 섹션별 크기 :: size /usr/bin/ls => 섹션 크기 ;; size -f /tmp/a.out => 섹션 이름과 함께
strip :: strip [-l] [-x] 파일... :: 실행 파일에서 심볼과 디버그 정보를 제거한다. :: -x => 지역 심볼 제거 ;; -l => 줄 번호 정보 제거 :: strip /tmp/a.out => 심볼 제거 ;; strip -x /tmp/a.out => 지역 심볼만
ar :: ar -key [위치] 아카이브 [파일...] :: 정적 라이브러리 아카이브를 만들고 관리한다. :: -r => 파일 추가 또는 교체 ;; -t => 목록 ;; -x => 풀기 ;; -d => 삭제 :: ar -rv libx.a a.o b.o => 라이브러리에 추가 ;; ar -t libx.a => 멤버 목록
ranlib :: ranlib 아카이브... :: 아카이브에 심볼 색인을 만든다. :: ::  ranlib libx.a => 색인 갱신 ;; ranlib /tmp/liby.a => 다른 아카이브
lorder :: lorder 객체파일... :: 객체 파일 사이의 참조 순서를 출력한다. :: ::  lorder a.o b.o c.o | tsort => 링크 순서 ;; lorder *.o => 전체 객체
ld :: ld [옵션] 파일... :: 링커. 객체 파일을 묶어 실행 파일이나 공유 라이브러리를 만든다. :: -o => 출력 파일 ;; -l => 라이브러리 ;; -L => 라이브러리 경로 :: ld -o prog main.o -lc => 링크 ;; ld -b -o libx.sl a.o => 공유 라이브러리
make :: make [-eiknpqrst] [-f 파일] [대상...] :: Makefile 기준으로 파일을 빌드한다. :: -f => Makefile 지정 ;; -n => 실행 없이 명령만 표시 ;; -k => 오류가 나도 계속 ;; -s => 명령 출력 생략 :: make => 기본 대상 ;; make -n install => 명령만 확인
gprof :: gprof [옵션] [실행파일 [gmon.out]] :: 프로파일링 결과를 해석한다. :: -b => 설명 생략 ;; -s => gmon.out 합산 :: gprof a.out gmon.out => 함수별 시간 ;; gprof -b a.out => 간략 출력
prof :: prof [-ctan] [실행파일] :: 프로파일링 정보를 보여 준다. :: -t => 시간순 ;; -c => 호출 횟수순 ;; -n => 이름순 :: prof -t a.out => 시간 기준 ;; prof -n a.out => 이름순
adb :: adb [-w] [-k] [객체파일 [코어파일]] :: 범용 디버거. :: -w => 파일 쓰기 가능 ;; -k => 커널 모드 :: adb /usr/bin/ls => 객체 파일 열기 ;; adb a.out core => 코어 분석
gcore :: gcore [-o 접두어] PID... :: 실행 중인 프로세스의 코어 이미지를 만든다. :: -o => 파일 이름 접두어 :: gcore 1234 => core.1234 생성 ;; gcore -o /tmp/dump 1234 => 지정 접두어
test :: test 식 :: 조건식을 평가해 종료 코드로 알려 준다. [ 식 ] 형태로도 쓴다. :: -f => 일반 파일 ;; -d => 디렉터리 ;; -r => 읽기 가능 ;; -z => 문자열이 비어 있음 :: test -f /etc/hosts && echo yes => 파일 존재 확인 ;; test -d /tmp => 디렉터리 확인
`,
  },
];
