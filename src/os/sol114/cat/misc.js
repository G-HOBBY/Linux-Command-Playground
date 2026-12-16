// 개발 도구, 링커·ELF 도구, 인쇄, 도움말
export const misc = String.raw`
## 개발 도구
ar § ar [-dmpqrtx] [-v] 아카이브 [파일...] § 정적 라이브러리(아카이브)를 만들고 다룬다. § -r=>추가·교체 ;; -t=>목록 ;; -x=>추출 ;; -d=>삭제 ;; -v=>자세히 § ar rv libfoo.a a.o b.o=>라이브러리 만들기 ;; ar t libfoo.a=>목록
as § as [-P] [-o 출력] 파일.s § 어셈블러. § -o=>출력 파일 ;; -P=>cpp 전처리 § as -o a.o a.s=>어셈블 ;; as -P -o a.o a.S=>전처리 후
ld § ld [-o 출력] [-L 경로] [-l 라이브러리] [-R 경로] 파일... § 링크 편집기. § -o=>출력 ;; -L=>라이브러리 검색 경로 ;; -l=>라이브러리 ;; -R=>실행 시 경로 ;; -G=>공유 객체 § ld -o prog a.o -lc=>링크 ;; ld -G -o libfoo.so a.o=>공유 라이브러리
ldd § ldd [-ruU] [-d|-r] 파일... § 실행 파일이 쓰는 공유 라이브러리를 본다. § -r=>재배치 확인 ;; -u=>안 쓰는 의존성 ;; -U=>안 쓰는 의존성(전체) § ldd /usr/bin/ls=>라이브러리 ;; ldd -r /usr/bin/ls=>재배치 확인
nm § nm [-ADgnoPprsuvx] 파일... § 객체 파일의 심볼 표를 본다. § -g=>전역만 ;; -u=>미정의만 ;; -C=>C++ 이름 풀기 ;; -h=>머리글 생략 § nm /usr/bin/ls=>심볼 ;; nm -g libfoo.a=>전역 심볼
size § size [-fFnoVx] 파일... § 객체 파일 섹션 크기를 본다. § -f=>섹션별 ;; -F=>로드 가능 섹션 ;; -x=>16진수 § size /usr/bin/ls=>크기 ;; size -f /usr/bin/ls=>섹션별
strip § strip [-lVx] 파일... § 심볼 표와 디버그 정보를 지운다. § -l=>줄 번호 정보만 ;; -x=>지역 심볼 § strip prog=>제거 ;; strip -x prog=>지역 심볼만
mcs § mcs [-a 문자열] [-c] [-d] [-n 이름] [-p] 파일... § ELF 의 주석 섹션을 다룬다. § -p=>출력 ;; -a=>추가 ;; -d=>삭제 ;; -c=>중복 압축 § mcs -p /usr/bin/ls=>주석 보기 ;; mcs -a "built by me" prog=>주석 추가
elfdump § elfdump [-cdeghiklmnprsuyCGIN] 파일 § ELF 파일의 각 부분을 출력한다. § -c=>섹션 헤더 ;; -d=>동적 섹션 ;; -s=>심볼 표 ;; -e=>ELF 헤더 ;; -G=>GOT § elfdump -e /usr/bin/ls=>ELF 헤더 ;; elfdump -d /usr/bin/ls=>동적 섹션
elfedit § elfedit [-adhoprw] [-e 명령] 파일 § ELF 파일을 편집한다. § -e=>명령 실행 ;; -o=>출력 형식 ;; -r=>읽기 전용 § elfedit -e 'dyn:runpath' /usr/bin/ls=>runpath 보기 ;; elfedit -r=>읽기 전용
elffile § elffile 파일... § ELF 파일의 종류와 아키텍처를 알려 준다. § =>옵션 없음 § elffile /usr/bin/ls=>종류 ;; elffile /usr/lib/libc.so.1=>라이브러리
elfwrap § elfwrap [-64] [-o 출력] [-z 옵션] 파일... § 데이터 파일을 ELF 객체로 감싼다. § -o=>출력 ;; -64=>64비트 § elfwrap -o data.o data.bin=>감싸기 ;; elfwrap -64 -o data.o data.bin=>64비트
crle § crle [-64] [-c 설정] [-l 경로] [-s 경로] § 런타임 링커 설정 파일을 만든다. § -l=>기본 라이브러리 경로 ;; -s=>신뢰 경로 ;; -c=>설정 파일 § crle=>현재 설정 ;; crle -l /lib:/usr/lib:/opt/lib=>경로 추가
lari § lari [-bCDsV] 파일... § 링크 에디터가 보는 라이브러리 인터페이스 정보를 정리한다. § -s=>심볼 ;; -b=>바인딩 § lari /usr/bin/ls=>인터페이스 ;; lari -s /usr/bin/ls=>심볼
objdump § objdump [-dhsx] 파일 § 객체 파일 정보를 보인다(binutils). § -d=>역어셈블 ;; -h=>섹션 헤더 ;; -s=>섹션 내용 § objdump -h /usr/bin/ls=>섹션 헤더 ;; objdump -d /usr/bin/ls=>역어셈블
objcopy § objcopy [-O 형식] [-S] 입력 [출력] § 객체 파일을 변환하거나 일부를 복사한다(binutils). § -O=>출력 형식 ;; -S=>심볼 제거 § objcopy -S a.o b.o=>심볼 제거 ;; objcopy -O binary a.out a.bin=>이진 변환
addr2line § addr2line [-e 파일] 주소... § 주소를 소스 파일과 줄 번호로 바꾼다(binutils). § -e=>실행 파일 ;; -f=>함수 이름 § addr2line -e a.out 0x1000=>줄 번호 ;; addr2line -f -e a.out 0x1000=>함수 포함
c++filt § c++filt [-n] [이름...] § C++ 맹글링 이름을 읽기 쉽게 바꾼다. § -n=>밑줄 처리 안 함 § c++filt _ZN3foo3barEv=>디맹글 ;; echo _Z3fooi | c++filt=>표준 입력
gprof § gprof [-bsz] [실행파일 [gmon.out]] § 프로그램 호출 프로파일을 보인다. § -b=>설명 생략 ;; -s=>합산 ;; -z=>호출 안 된 함수도 § gprof a.out=>프로파일 ;; gprof -b a.out gmon.out=>요약
gcc § gcc [-c] [-g] [-O2] [-o 출력] [-I 경로] [-L 경로] 파일... § GNU C 컴파일러. 11.4 의 기본 컴파일러. § -o=>출력 ;; -c=>컴파일만 ;; -g=>디버그 정보 ;; -O2=>최적화 ;; -m64=>64비트 § gcc -o hello hello.c=>컴파일 ;; gcc --version=>버전
g++ § g++ [-c] [-g] [-O2] [-o 출력] 파일... § GNU C++ 컴파일러. § -o=>출력 ;; -std=>표준 지정 ;; -g=>디버그 § g++ -o hello hello.cpp=>컴파일 ;; g++ --version=>버전
cpp § cpp [-D이름] [-I경로] [파일] § C 전처리기. § -D=>매크로 정의 ;; -I=>포함 경로 § cpp -DDEBUG a.c=>전처리 ;; cpp -I/usr/include a.c=>경로 지정
make § make [-f 파일] [-j] [-n] [타깃...] § 빌드 자동화. 11.4 의 /usr/bin/make 는 Solaris make 이며 GNU make 는 gmake 이다. § -f=>메이크파일 ;; -n=>실행하지 않고 표시 ;; -s=>조용히 ;; -k=>오류가 나도 계속 § make -n=>명령만 표시 ;; make -f Makefile all=>all 타깃
gmake § gmake [-f 파일] [-j 수] [-n] [타깃...] § GNU make. § -j=>병렬 ;; -n=>시험 ;; -C=>디렉터리 이동 § gmake -j4=>4개 병렬 ;; gmake -C src=>src 에서
m4 § m4 [-DeUs] [-I 경로] [파일...] § 매크로 처리기. § -D=>매크로 정의 ;; -U=>해제 ;; -I=>포함 경로 § m4 -DNAME=Sol a.m4=>정의하고 처리 ;; echo 'define(X,1)X' | m4=>변환
lex § lex [-ctvn] [파일] § 어휘 분석기 생성기. § -t=>표준 출력으로 ;; -v=>통계 § lex a.l=>lex.yy.c 생성 ;; lex -t a.l > a.c=>파일로
yacc § yacc [-dltv] [파일] § 구문 분석기 생성기. § -d=>헤더 생성 ;; -v=>상태 파일 § yacc -d a.y=>y.tab.c 생성 ;; yacc -v a.y=>y.output 생성
flex § flex [-8bCfIt] [파일] § 빠른 어휘 분석기 생성기. § -t=>표준 출력으로 ;; -i=>대소문자 무시 § flex a.l=>lex.yy.c 생성 ;; flex -t a.l=>표준 출력
bison § bison [-dvy] [-o 출력] 파일 § 구문 분석기 생성기. § -d=>헤더 생성 ;; -v=>보고서 ;; -y=>yacc 호환 § bison -d a.y=>a.tab.c 생성 ;; bison -y a.y=>y.tab.c 생성
ctags § ctags [-aBFtuvwx] 파일... § 소스 파일의 태그 색인을 만든다. § -f=>출력 파일 ;; -a=>덧붙임 ;; -x=>화면에 목록 § ctags a.c=>tags 생성 ;; ctags -x a.c=>목록 출력
indent § indent [옵션] 파일 [출력] § C 소스 서식을 정리한다. § -kr=>K&R 스타일 ;; -i=>들여쓰기 칸 ;; -l=>줄 길이 § indent -kr a.c=>정리 ;; indent -i4 a.c b.c=>4칸
patch § patch [-bflRtu] [-p 수] [-i 패치파일] [파일] § 패치 파일을 적용한다. § -p=>경로 앞 요소 제거 수 ;; -R=>역방향 ;; -i=>패치 파일 ;; -b=>백업 § patch -p1 < fix.patch=>패치 적용 ;; patch -R -p1 < fix.patch=>되돌리기
git § git 하위명령 [옵션] § 분산 버전 관리. § clone=>복제 ;; status=>상태 ;; add=>스테이징 ;; commit=>커밋 ;; log=>이력 ;; diff=>차이 § git --version=>버전 ;; git status=>상태
cvs § cvs [-d 저장소] 명령 [옵션] § 동시 버전 관리 시스템. § checkout=>가져오기 ;; update=>갱신 ;; commit=>커밋 § cvs -d /cvsroot checkout mod=>가져오기 ;; cvs update=>갱신
perl § perl [-e 코드] [-n|-p] [-i] [스크립트] § Perl 인터프리터. § -e=>코드 한 줄 ;; -n=>입력 줄 반복 ;; -p=>반복하며 출력 ;; -v=>버전 § perl -v=>버전 ;; perl -e 'print "hi\n"'=>한 줄 실행
python3 § python3 [-c 코드] [-m 모듈] [스크립트] § Python 3 인터프리터. § -c=>코드 한 줄 ;; -m=>모듈 실행 ;; -V=>버전 § python3 --version=>버전 ;; python3 -c 'print(1+1)'=>한 줄 실행
ruby § ruby [-e 코드] [스크립트] § Ruby 인터프리터. § -e=>코드 한 줄 ;; -v=>버전 § ruby -v=>버전 ;; ruby -e 'puts 1'=>한 줄 실행
java § java [-jar 파일|클래스] [인자...] § Java 실행 환경. § -version=>버전 ;; -jar=>JAR 실행 ;; -cp=>클래스 경로 ;; -Xmx=>힙 최대 § java -version=>버전 ;; java -jar app.jar=>JAR 실행
javac § javac [-d 디렉터리] [-cp 경로] 파일.java § Java 컴파일러. § -d=>출력 디렉터리 ;; -cp=>클래스 경로 ;; -version=>버전 § javac -version=>버전 ;; javac Hello.java=>컴파일
gdb § gdb [-q] [프로그램 [코어|pid]] § GNU 디버거. § -q=>조용히 ;; -p=>PID 에 붙기 ;; -batch=>명령 실행 후 종료 § gdb --version=>버전 ;; gdb -q /usr/bin/ls=>프로그램 열기
## 인쇄·도움말
lp § lp [-d 프린터] [-n 부수] [-t 제목] [파일...] § 파일을 프린터 큐에 보낸다. § -d=>프린터 ;; -n=>부수 ;; -t=>제목 ;; -o=>옵션 § lp -d laser1 /etc/hosts=>인쇄 ;; lp -n 2 /etc/hosts=>2부
lpstat § lpstat [-adoprstu] [-P 프린터] § 인쇄 상태를 본다. § -a=>수락 상태 ;; -o=>요청 목록 ;; -p=>프린터 ;; -t=>전체 § lpstat -t=>전체 상태 ;; lpstat -p=>프린터
lpq § lpq [-P 프린터] [-a] [-l] § 인쇄 대기열을 본다. § -P=>프린터 ;; -a=>모든 프린터 ;; -l=>자세히 § lpq=>대기열 ;; lpq -P laser1=>프린터 지정
lpr § lpr [-P 프린터] [-# 부수] [파일...] § 파일을 인쇄한다(BSD 형식). § -P=>프린터 ;; -#=>부수 ;; -m=>끝나면 메일 § lpr -P laser1 /etc/hosts=>인쇄 ;; lpr /etc/hosts=>기본 프린터
lprm § lprm [-P 프린터] [-] [작업번호...] § 인쇄 작업을 취소한다(BSD 형식). § -=>내 모든 작업 ;; -P=>프린터 § lprm 12=>작업 12 취소 ;; lprm -=>모두 취소
cancel § cancel [요청ID...|프린터] § 인쇄 요청을 취소한다. § -u=>사용자 § cancel laser1-12=>요청 취소 ;; cancel -u kim=>kim 요청 모두
lpadmin § lpadmin -p 프린터 [-v 장치] [-m 모델] [-E] [-x 프린터] § 프린터를 추가하고 설정한다(CUPS). § -p=>프린터 이름 ;; -v=>장치 URI ;; -E=>켜기 ;; -x=>삭제 ;; -d=>기본 프린터 § lpadmin -p laser1 -E -v ipp://printer1/ipp/print=>추가 ;; lpadmin -x laser1=>삭제
lpc § lpc status [프린터] § 프린터 큐 상태를 본다. § status=>상태 § lpc status=>전체 상태 ;; lpc status laser1=>프린터
lpinfo § lpinfo [-m|-v] § 사용 가능한 프린터 드라이버와 장치를 나열한다. § -m=>드라이버 ;; -v=>장치 § lpinfo -v=>장치 목록 ;; lpinfo -m=>드라이버 목록
lpmove § lpmove 요청ID 대상 | 원본 대상 § 인쇄 요청을 다른 프린터로 옮긴다. § =>옵션 없음 § lpmove laser1-12 laser2=>요청 이동 ;; lpmove laser1 laser2=>큐 전체 이동
lpoptions § lpoptions [-d 프린터] [-p 프린터] [-o 옵션] § 프린터 기본 옵션을 본다·바꾼다. § -d=>기본 프린터 ;; -o=>옵션 ;; -l=>목록 § lpoptions -d laser1=>기본 프린터 ;; lpoptions -l=>옵션 목록
cupsctl § cupsctl [--[no-]debug-logging] [--[no-]remote-admin] [이름=값] § CUPS 서버 설정을 바꾼다. § --remote-admin=>원격 관리 ;; --debug-logging=>디버그 로그 § cupsctl=>설정 보기 ;; cupsctl --remote-admin=>원격 관리 켜기
cupsaccept § cupsaccept 프린터... § 프린터 큐가 요청을 받도록 한다. § =>옵션 없음 § cupsaccept laser1=>수락 ;; cupsreject laser1=>거부
cupsenable § cupsenable 프린터... § 프린터를 켠다. § =>옵션 없음 § cupsenable laser1=>켜기 ;; cupsdisable laser1=>끄기
cupsfilter § cupsfilter [-m MIME] [-p PPD] 파일 § CUPS 필터로 파일을 변환한다. § -m=>출력 MIME ;; -p=>PPD § cupsfilter -m application/pdf a.txt=>PDF 변환 ;; cupsfilter -p /tmp/p.ppd a.txt=>PPD 지정
cupsd § cupsd [-c 설정] [-f] [-t] § CUPS 스케줄러 데몬. § -t=>설정 검사 ;; -f=>전면 실행 ;; -c=>설정 파일 § cupsd -t=>설정 검사 ;; svcs cups/scheduler=>서비스 상태
apropos § apropos 키워드... § 설명서 요약에서 키워드를 찾는다. § =>옵션 없음 § apropos zfs=>zfs 관련 ;; apropos snapshot=>snapshot 관련
catman § catman [-nptw] [-M 경로] [섹션] § 설명서 색인(windex)을 만든다. § -w=>색인만 ;; -n=>색인 만들지 않음 § catman -w=>색인 생성 ;; catman -w -M /usr/share/man=>경로 지정
info § info [-f 파일] [항목] § GNU Info 문서를 본다. § -f=>파일 ;; -o=>출력 파일 § info coreutils=>coreutils 문서 ;; info -f ls=>ls 문서
whatis § whatis 명령... § 설명서의 한 줄 요약을 보인다. § =>옵션 없음 § whatis ls=>ls 요약 ;; whatis zfs=>zfs 요약
help § help [명령] § bash 내장 명령 도움말(bash 내장). § -d=>짧은 설명 ;; -s=>사용법만 § help cd=>cd 도움말 ;; help -d=>내장 목록
`;
