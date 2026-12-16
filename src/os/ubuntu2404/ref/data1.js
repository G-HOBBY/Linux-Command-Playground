// 셸 내장과 coreutils 보충. 형식은 gen.js 머리말 참고.
export default String.raw`
## 셸 내장
@source :: source 파일 [인자...] :: 파일의 명령을 현재 셸에서 실행한다. 환경 변수 설정 파일을 읽을 때 쓴다. 시뮬레이터에서는 if, case, for 같은 여러 줄 블록과 함수 정의를 건너뛴다. .(점)도 같은 명령이다.
e source /etc/os-release :: 변수 파일 읽기 ::
e source ~/.bashrc :: 설정 다시 읽기 ::
@. :: . 파일 [인자...] :: source와 같다.
e . /etc/os-release :: 점으로 읽기 ::
@eval :: eval [인자...] :: 인자를 이어 붙여 명령으로 다시 실행한다.
e eval echo hello :: 문자열을 명령으로 실행 :: hello
e eval ls /etc/hostname :: 명령 조합 실행 :: /etc/hostname
@exec :: exec 명령 [인자...] :: 현재 셸을 명령으로 바꿔 실행한다. 시뮬레이터에서는 그냥 실행한다.
e exec echo done :: 명령 실행 :: done
@builtin :: builtin 내장명령 [인자...] :: 같은 이름의 함수나 별칭을 무시하고 셸 내장 명령을 실행한다.
e builtin echo hi :: 내장 echo 실행 :: hi
@command :: command [-vV] 명령 [인자...] :: 별칭과 함수를 건너뛰고 명령을 실행하거나, -v로 어디 있는지 보여 준다.
o -v :: 경로만 출력
o -V :: 설명문으로 출력
e command -v ls :: ls 위치 :: /usr/bin/ls
e command -V ls :: ls 설명 :: ls is /usr/bin/ls
@set :: set [-eux] [-o 옵션] :: 셸 옵션을 바꾸거나 변수 목록을 보여 준다.
o -e :: 명령이 실패하면 즉시 종료
o -u :: 정의되지 않은 변수 사용을 오류로
o -o pipefail :: 파이프 중간 실패도 오류로
e set -e :: 오류 시 종료 켜기 ::
e set -o pipefail :: pipefail 켜기 ::
@hash :: hash [-r] [이름...] :: 셸이 기억한 명령 경로를 보거나 지운다.
o -r :: 기억한 경로 모두 지움
e hash :: 현재 목록 :: hash: hash table empty
e hash -r :: 목록 비우기 ::
@pushd :: pushd [디렉터리] :: 현재 디렉터리를 스택에 넣고 이동한다.
e pushd /tmp :: /tmp로 이동 :: /tmp ~
e pushd /etc :: /etc로 이동 :: /etc ~
@popd :: popd :: 스택 맨 위 디렉터리로 돌아간다.
e popd :: 스택이 비어 있을 때 :: bash: popd: directory stack empty
@dirs :: dirs [-cpv] :: 디렉터리 스택을 보여 준다.
o -v :: 번호를 붙여 한 줄씩
o -c :: 스택 비우기
e dirs :: 현재 스택 :: ~
e dirs -v :: 번호와 함께 :: " 0  ~"
@jobs :: jobs [-l] :: 백그라운드 작업 목록을 보여 준다. 시뮬레이터는 백그라운드 작업이 없다.
e jobs :: 작업 없음 ::
@fg :: fg [작업] :: 백그라운드 작업을 앞으로 가져온다.
e fg :: 작업이 없을 때 ::
@bg :: bg [작업] :: 멈춘 작업을 백그라운드에서 다시 실행한다.
e bg :: 작업이 없을 때 ::
@wait :: wait [작업|PID] :: 백그라운드 작업이 끝나길 기다린다.
e wait :: 기다릴 작업 없음 ::
@let :: let 식... :: 산술식을 계산해 변수에 저장한다. 결과가 0이면 종료 코드 1.
e let x=5+3 :: x에 8 저장 ::
e let y=x*2 :: 다른 변수로 계산 ::
@ulimit :: ulimit [-a] [-n|-s|-u] :: 프로세스 자원 제한을 보여 준다.
o -a :: 전체 목록
o -n :: 열 수 있는 파일 수
o -s :: 스택 크기
e ulimit -n :: 열린 파일 수 제한 :: 1024
e ulimit -s :: 스택 크기 :: 8192
@times :: times :: 셸과 자식 프로세스가 쓴 CPU 시간을 보여 준다.
e times :: 누적 시간 :: 0m0.012s 0m0.008s\n0m0.000s 0m0.000s
@return :: return [코드] :: 함수나 source한 파일에서 빠져나온다. 함수 밖에서는 오류.
e return :: 함수 밖 호출 ::
@: :: : [인자...] :: 아무 일도 하지 않고 성공(0)을 돌려준다.
e : :: 항상 성공 ::
@read :: read [-p 안내문] [-r] 변수... :: 입력 한 줄을 읽어 변수에 넣는다.
o -p 안내문 :: 입력 전에 안내문 출력
o -r :: 백슬래시를 문자로 취급
e read -p "이름: " name :: 안내문을 띄우고 입력 ::
e read line :: 한 줄 읽기 ::
@declare :: declare [-xpirA] 이름[=값] :: 변수를 선언하거나 속성을 보여 준다.
o -p :: 선언 형식으로 출력
o -x :: 환경 변수로 내보내기
e declare -p HOME :: HOME 선언 보기 :: declare -x HOME="/home/ubuntu"
e declare greeting=hi :: 변수 선언 ::
@typeset :: typeset [-xpir] 이름[=값] :: declare와 같다.
e typeset -p HOME :: HOME 선언 보기 :: declare -x HOME="/home/ubuntu"
@shopt :: shopt [-pqsu] [옵션...] :: bash 동작 옵션을 켜고 끄거나 상태를 본다.
o -s :: 옵션 켜기
o -u :: 옵션 끄기
o -p :: 재입력 가능한 형식으로 출력
e shopt -s globstar :: ** 패턴 켜기 ::
e shopt -p globstar :: 상태 보기 :: shopt -u globstar
@trap :: trap [동작] 신호... :: 신호나 EXIT가 발생할 때 실행할 명령을 정한다.
o -l :: 신호 이름 목록
e trap 'echo bye' EXIT :: 종료 시 메시지 ::
e trap - EXIT :: 트랩 해제 ::
@readonly :: readonly 이름[=값] :: 변수를 읽기 전용으로 만든다.
o -p :: 읽기 전용 변수 목록
e readonly PI=3 :: 상수 선언 ::
e readonly -p :: 목록 보기 :: declare -r BASHOPTS="checkwinsize:cmdhist:complete_fullquote:extquote:force_fignore:globasciiranges:hostcomplete:interactive_comments:progcomp:promptvars:sourcepath"
@local :: local 이름[=값] :: 함수 안에서 지역 변수를 선언한다. 함수 밖에서는 오류.
e local x=1 :: 함수 밖에서 사용 ::
@getopts :: getopts 옵션문자열 변수 [인자...] :: 스크립트의 옵션을 하나씩 해석한다.
e getopts ab: opt -a :: 옵션 -a 해석 ::
@complete :: complete [-F 함수] 명령 :: 명령의 탭 완성 규칙을 지정하거나 본다.
o -p :: 등록된 규칙 출력
e complete -p :: 규칙 목록 :: complete -F _longopt tee
e complete -W "start stop" myctl :: 단어 목록 지정 ::
@compgen :: compgen [-abcdfkv] [단어] :: 완성 후보를 출력한다.
o -c :: 명령 이름
o -b :: 내장 명령
o -f :: 파일 이름
e compgen -b cd :: cd로 시작하는 내장 :: cd
e compgen -c ssh-k :: ssh-k로 시작하는 명령 :: ssh-keygen\nssh-keyscan
@bind :: bind [-lpsv] :: readline 키 바인딩을 보거나 바꾼다.
o -l :: 함수 이름 목록
o -p :: 현재 바인딩 목록
e bind -l :: 함수 목록 보기 ::
e bind '"\C-l": clear-screen' :: 키 연결 ::
@enable :: enable [-a] [-n] [이름...] :: 셸 내장 명령을 켜고 끈다.
o -n :: 내장 명령 끄기
o -a :: 모두 표시
e enable -n test :: test 내장 끄기 ::
e enable :: 켜진 내장 보기 ::
@help :: help [-d] [패턴] :: 셸 내장 명령의 도움말을 보여 준다.
o -d :: 한 줄 설명
o -s :: 사용법만
e help -d cd :: 한 줄 설명 :: cd - Change the shell working directory.
e help -d pwd :: pwd 한 줄 설명 :: pwd - Print the name of the current working directory.
@caller :: caller [번호] :: 현재 함수를 부른 위치를 보여 준다.
e caller :: 함수 밖 호출 ::
@mapfile :: mapfile [-t] 배열 :: 입력의 줄을 배열 변수에 담는다.
o -t :: 줄 끝 개행 제거
e mapfile -t lines :: 표준 입력을 배열로 ::
@readarray :: readarray [-t] 배열 :: mapfile과 같다.
e readarray -t lines :: 표준 입력을 배열로 ::
@disown :: disown [-ah] [작업] :: 작업을 셸의 작업 목록에서 뺀다.
o -a :: 모든 작업
e disown -a :: 모든 작업 분리 ::
@suspend :: suspend [-f] :: 셸 실행을 멈춘다. 로그인 셸에서는 -f가 필요하다.
e suspend :: 멈추기 시도 ::
@fc :: fc [-ln] [범위] :: 히스토리의 명령을 편집하거나 다시 실행한다.
o -l :: 목록 출력
o -n :: 번호 숨김
e fc -l :: 최근 명령 목록 ::
e fc -ln -1 :: 직전 명령 ::
@time :: time 명령 [인자...] :: 명령 실행 시간을 real, user, sys로 보여 준다.
e time ls /etc/hostname :: ls 시간 측정 :: /etc/hostname
e time sleep 1 :: sleep 시간 측정 ::

## 코어유틸 보충 :: {n} (GNU coreutils) 9.4
@md5sum :: md5sum [파일...] :: 파일의 MD5 해시를 계산한다. -c로 해시 목록을 검증한다.
o -c :: 해시 파일로 검증
e md5sum /etc/hostname :: 파일 해시 ::
e md5sum -c sums.md5 :: 목록 검증 ::
@sha1sum :: sha1sum [파일...] :: 파일의 SHA-1 해시를 계산한다.
o -c :: 해시 파일로 검증
e sha1sum /etc/hostname :: 파일 해시 ::
e sha1sum -c sums.sha1 :: 목록 검증 ::
@sha224sum :: sha224sum [파일...] :: 파일의 SHA-224 해시를 계산한다.
o -c :: 해시 파일로 검증
e sha224sum /etc/hostname :: 파일 해시 :: 3c3a0a0b1a4de1e1e8b1b2f9c1e0b8c9f0f6c9d6d7f5a0b3e2c1d4f  /etc/hostname
e sha224sum --version :: 버전 확인 :: sha224sum (GNU coreutils) 9.4
@sha256sum :: sha256sum [파일...] :: 파일의 SHA-256 해시를 계산한다. 다운로드한 파일 검증에 많이 쓴다.
o -c :: 해시 파일로 검증
e sha256sum /etc/hostname :: 파일 해시 ::
e sha256sum -c SHA256SUMS :: 목록 검증 ::
@sha384sum :: sha384sum [파일...] :: 파일의 SHA-384 해시를 계산한다.
o -c :: 해시 파일로 검증
e sha384sum /etc/hostname :: 파일 해시 ::
e sha384sum -c sums.sha384 :: 목록 검증 ::
@sha512sum :: sha512sum [파일...] :: 파일의 SHA-512 해시를 계산한다.
o -c :: 해시 파일로 검증
e sha512sum /etc/hostname :: 파일 해시 ::
e sha512sum -c sums.sha512 :: 목록 검증 ::
@b2sum :: b2sum [파일...] :: 파일의 BLAKE2 해시를 계산한다.
o -c :: 해시 파일로 검증
o -l 비트 :: 해시 길이
e b2sum --version :: 버전 확인 :: b2sum (GNU coreutils) 9.4
e b2sum -l 256 /etc/hostname :: 256비트 해시 ::
@cksum :: cksum [파일...] :: CRC 체크섬과 바이트 수를 출력한다.
e cksum /etc/hostname :: CRC와 크기 ::
e cksum /etc/hosts :: hosts 파일 ::
@base32 :: base32 [-d] [-w 폭] [파일] :: Base32로 인코딩하거나 디코딩한다.
o -d :: 디코딩
o -w 폭 :: 줄 길이
e base32 /etc/hostname :: 인코딩 ::
e base32 -d /etc/hostname :: 디코딩 시도 ::
@basenc :: basenc --base64|--base32|--base16 [파일] :: 여러 방식으로 인코딩한다.
o --base64 :: Base64
o --base16 :: 16진
e basenc --base16 /etc/hostname :: 16진으로 :: 7562756E74750A
e basenc --base64 /etc/hostname :: Base64로 :: dWJ1bnR1Cg==
@comm :: comm [-123] 파일1 파일2 :: 정렬된 두 파일을 비교해 고유 줄과 공통 줄을 3열로 보여 준다.
o -1 :: 첫 파일에만 있는 줄 숨김
o -2 :: 둘째 파일에만 있는 줄 숨김
o -3 :: 공통 줄 숨김
e comm -12 a.txt b.txt :: 공통 줄만 ::
e comm -23 a.txt b.txt :: a에만 있는 줄 ::
@expand :: expand [-t 칸] [파일] :: 탭을 공백으로 바꾼다.
o -t 칸 :: 탭 간격
e expand -t 4 /etc/fstab :: 탭을 4칸으로 ::
e expand /etc/hostname :: 기본 8칸 :: ubuntu
@unexpand :: unexpand [-a] [-t 칸] [파일] :: 공백을 탭으로 바꾼다. 기본은 줄 앞 공백만.
o -a :: 모든 공백 연속 구간
e unexpand -a /etc/hostname :: 모든 구간 변환 :: ubuntu
e unexpand -t 4 /etc/hostname :: 4칸 간격 :: ubuntu
@fold :: fold [-w 폭] [-s] [파일] :: 긴 줄을 지정한 폭으로 접는다.
o -w 폭 :: 줄 폭(기본 80)
o -s :: 공백에서 끊기
e fold -w 5 /etc/hostname :: 5자씩 접기 :: ubunt\nu
e fold -s -w 20 /etc/os-release :: 공백에서 접기 ::
@fmt :: fmt [-w 폭] [파일] :: 문단을 지정한 폭에 맞춰 다시 줄바꿈한다.
o -w 폭 :: 최대 줄 폭
o -u :: 단어 사이 공백 하나로
e fmt -w 40 /etc/os-release :: 40자 폭으로 정리 ::
e fmt -u /etc/hostname :: 공백 정리 :: ubuntu
@factor :: factor [수...] :: 수를 소인수분해한다.
e factor 60 :: 60 분해 :: 60: 2 2 3 5
e factor 97 :: 소수 :: 97: 97
@shuf :: shuf [-n 개수] [-e 항목...] [파일] :: 줄이나 항목을 무작위로 섞는다.
o -n 개수 :: 앞에서 N개만
o -e :: 인자를 항목으로
o -i 시작-끝 :: 범위의 수를 섞음
e shuf -i 1-1 :: 범위에서 하나 :: 1
e shuf -n 1 -e only :: 하나만 :: only
@tsort :: tsort [파일] :: 'A B' 쌍의 의존 관계를 위상 정렬한다.
e tsort deps.txt :: 의존 순서 ::
e tsort --version :: 버전 :: tsort (GNU coreutils) 9.4
@truncate :: truncate -s 크기 파일... :: 파일 크기를 지정한 값으로 늘리거나 줄인다.
o -s 크기 :: 크기(K, M, G, +, -)
e truncate -s 1K blob.bin :: 1KiB로 ::
e truncate -s 0 a.log :: 비우기 ::
@unlink :: unlink 파일 :: 파일 하나를 지운다. rm과 달리 옵션이 없다.
e unlink a.txt :: 삭제 ::
e unlink nofile :: 없는 파일 :: unlink: cannot unlink 'nofile': No such file or directory
@sync :: sync [파일...] :: 캐시된 쓰기를 디스크에 반영한다.
e sync :: 전체 반영 ::
e sync /etc/hostname :: 파일만 반영 ::
@nice :: nice [-n 값] [명령] :: 우선순위를 조정해 명령을 실행한다. 인자 없이 쓰면 현재 값.
o -n 값 :: 조정값(-20..19)
e nice :: 현재 nice 값 :: 0
e nice -n 10 echo low :: 낮은 우선순위로 실행 :: low
@nohup :: nohup 명령 [인자...] :: 로그아웃해도 끊기지 않게 명령을 실행하고 출력을 nohup.out에 남긴다.
e nohup echo hi :: 출력은 nohup.out로 ::
e nohup ls :: 목록을 파일에 ::
@timeout :: timeout 시간 명령 [인자...] :: 제한 시간이 지나면 명령을 끝낸다. 시간 초과 종료 코드는 124.
o -k 시간 :: 신호 후 강제 종료까지 대기
o -s 신호 :: 보낼 신호
e timeout 5 echo ok :: 5초 안에 끝남 :: ok
e timeout 1 sleep 3 :: 시간 초과 ::
@yes :: yes [문자열] :: 문자열을 계속 출력한다. 파이프로 자동 응답에 쓴다.
e yes --version :: 버전 확인 :: yes (GNU coreutils) 9.4
e yes --help :: 도움말 ::
@split :: split [-l 줄|-b 크기] [파일 [접두어]] :: 파일을 조각으로 나눈다.
o -l 줄 :: 줄 수 기준
o -b 크기 :: 바이트 기준
o -d :: 숫자 접미사
e split -l 100 big.log part_ :: 100줄씩 나누기 ::
e split -b 1M data.bin chunk :: 1MiB씩 ::
@csplit :: csplit 파일 패턴... :: 패턴이 나오는 곳에서 파일을 나눈다.
o -f 접두어 :: 출력 파일 접두어
e csplit -f part /etc/hosts 3 :: 3번째 줄에서 분할 ::
e csplit --version :: 버전 :: csplit (GNU coreutils) 9.4
@pr :: pr [-n] [-h 제목] [파일] :: 인쇄용으로 쪽 나눔과 머리글을 붙인다.
o -n :: 줄 번호
o -h 제목 :: 머리글
e pr -n /etc/hostname :: 줄 번호 ::
e pr -h 제목 /etc/hostname :: 머리글 지정 ::
@ptx :: ptx [파일] :: 용어 색인(permuted index)을 만든다.
e ptx --version :: 버전 :: ptx (GNU coreutils) 9.4
e ptx /etc/hostname :: 색인 ::
@od :: od [-A 진법] [-t 형식] [파일] :: 파일을 8진, 16진 등으로 덤프한다.
o -A x :: 주소를 16진으로
o -t x1 :: 바이트를 16진으로
o -c :: 문자로
e od -c /etc/hostname :: 문자로 덤프 :: 0000000   u   b   u   n   t   u  \n\n0000007
e od -A x -t x1 /etc/hostname :: 16진 덤프 :: 000000 75 62 75 6e 74 75 0a\n000007
@dd :: dd if=입력 of=출력 [bs=크기 count=횟수] :: 블록 단위로 파일이나 장치를 복사한다.
o if= :: 입력 파일
o of= :: 출력 파일
o bs= :: 블록 크기
o count= :: 복사할 블록 수
o status=progress :: 진행 표시
e dd if=/dev/zero of=blank.img bs=1M count=1 :: 1MiB 빈 파일 :: 1+0 records in\n1+0 records out\n1048576 bytes (1.0 MB, 1.0 MiB) copied, 0.00123 s, 852 MB/s
e dd if=/etc/hostname of=copy.txt :: 파일 복사 :: 0+1 records in\n0+1 records out\n7 bytes copied, 0.0001 s, 70 kB/s
@install :: install [-m 모드] [-d] 원본 대상 :: 파일을 복사하면서 권한과 소유자를 지정한다.
o -m 모드 :: 권한
o -d :: 디렉터리 만들기
o -o 사용자 :: 소유자
e install -m 755 run.sh /usr/local/bin/run.sh :: 실행 권한으로 설치 ::
e install -d -m 700 secretdir :: 디렉터리 생성 ::
@mkfifo :: mkfifo 이름... :: 이름 있는 파이프(FIFO)를 만든다.
o -m 모드 :: 권한
e mkfifo mypipe :: FIFO 생성 ::
e mkfifo -m 600 secure.pipe :: 권한 지정 ::
@mknod :: mknod 이름 종류 [주번호 부번호] :: 장치 파일이나 FIFO를 만든다.
o -m 모드 :: 권한
e mknod mypipe p :: FIFO 만들기 ::
e mknod --version :: 버전 :: mknod (GNU coreutils) 9.4
@link :: link 파일 링크이름 :: 하드 링크를 하나 만든다. ln의 단순형.
e link a.txt b.txt :: 하드 링크 ::
e link --version :: 버전 :: link (GNU coreutils) 9.4
@shred :: shred [-u] [-n 횟수] 파일... :: 파일 내용을 여러 번 덮어써 복구를 어렵게 한다.
o -u :: 덮어쓴 뒤 삭제
o -n 횟수 :: 덮어쓰기 횟수
o -v :: 진행 표시
e shred -u secret.txt :: 덮어쓰고 삭제 ::
e shred -n 1 -v secret.txt :: 한 번 덮어쓰기 :: shred: secret.txt: pass 1/1 (random)...
@stty :: stty [-a] [설정...] :: 터미널 설정을 보거나 바꾼다.
o -a :: 전체 설정 출력
o size :: 행과 열 크기
e stty size :: 터미널 크기 :: 24 80
e stty -echo :: 입력 숨기기 ::
@stdbuf :: stdbuf -oL|-o0 명령 :: 명령의 표준 출력 버퍼 방식을 바꿔 실행한다.
o -oL :: 줄 단위 버퍼
o -o0 :: 버퍼 없음
e stdbuf -oL echo hi :: 줄 버퍼로 실행 :: hi
e stdbuf --version :: 버전 :: stdbuf (GNU coreutils) 9.4
@numfmt :: numfmt --to=iec|si [수] :: 숫자를 사람이 읽기 쉬운 단위로 바꾼다.
o --to=iec :: 1024 단위(Ki, Mi)
o --to=si :: 1000 단위(K, M)
e numfmt --to=iec 2048 :: KiB로 :: 2.0K
e numfmt --to=si 1500000 :: SI 단위로 :: 1.5M
@sum :: sum [파일...] :: 옛 방식 체크섬과 블록 수를 출력한다.
o -s :: System V 방식
e sum /etc/hostname :: 체크섬 ::
e sum --version :: 버전 :: sum (GNU coreutils) 9.4
@pathchk :: pathchk [-p] 경로 :: 경로 이름이 이식 가능한지 검사한다.
o -p :: POSIX 규칙으로 검사
e pathchk -p /etc/hostname :: 정상 경로 ::
e pathchk --version :: 버전 :: pathchk (GNU coreutils) 9.4
@pinky :: pinky [사용자] :: 로그인한 사용자의 간단한 정보를 보여 준다.
o -l :: 긴 형식
e pinky :: 로그인 사용자 :: Login    Name                 TTY      Idle   When         Where\nubuntu   ubuntu               pts/0           Dec 16 00:12 192.168.0.10
e pinky --version :: 버전 :: pinky (GNU coreutils) 9.4
@hostid :: hostid :: 호스트의 숫자 식별자를 16진으로 출력한다.
e hostid :: 호스트 ID :: 007f0101
e hostid --version :: 버전 :: hostid (GNU coreutils) 9.4
@dircolors :: dircolors [-b] [파일] :: ls 색상 설정(LS_COLORS)을 만든다.
o -b :: 셸 명령 형식 출력
o -p :: 기본 설정 출력
e dircolors -b :: LS_COLORS 설정 ::
e dircolors --version :: 버전 :: dircolors (GNU coreutils) 9.4
@chroot :: chroot 새루트 [명령] :: 루트 디렉터리를 바꿔 명령을 실행한다.
e sudo chroot /srv/jail /bin/bash :: 격리 환경 셸 ::
e chroot --version :: 버전 :: chroot (GNU coreutils) 9.4
@chcon :: chcon [-R] 컨텍스트 파일 :: SELinux 보안 컨텍스트를 바꾼다. Ubuntu는 기본적으로 AppArmor라 쓸 일이 거의 없다.
o -R :: 하위까지
e chcon --version :: 버전 :: chcon (GNU coreutils) 9.4
e chcon -t httpd_sys_content_t index.html :: 형식 지정 :: chcon: failed to change context of 'index.html' to ‘unconfined_u:object_r:httpd_sys_content_t:s0’: Operation not supported
@runcon :: runcon 컨텍스트 명령 :: 지정한 SELinux 컨텍스트로 명령을 실행한다.
e runcon --version :: 버전 :: runcon (GNU coreutils) 9.4
e runcon -t user_t ls :: 컨텍스트 지정 :: runcon: ls: Operation not supported
@dir :: dir [옵션] [경로] :: ls -C -b와 같다. 열 단위로 목록을 보여 준다.
e dir /etc/ssh :: 목록 ::
e dir --version :: 버전 :: dir (GNU coreutils) 9.4
@vdir :: vdir [옵션] [경로] :: ls -l -b와 같다.
e vdir /etc/hostname :: 자세한 목록 :: -rw-r--r-- 1 root root 7 Dec 15 22:12 /etc/hostname
e vdir --version :: 버전 :: vdir (GNU coreutils) 9.4

## 텍스트·변환 도구
@cmp :: cmp [-s] 파일1 파일2 :: 두 파일을 바이트 단위로 비교한다. 다르면 처음 다른 위치를 알려 준다.
o -s :: 출력 없이 종료 코드만
e cmp a.txt b.txt :: 두 파일 비교 ::
e cmp -s a.txt b.txt :: 종료 코드만 ::
@column :: column [-t] [-s 구분자] [파일] :: 입력을 열로 정렬해 보여 준다.
o -t :: 표 형태로 정렬
o -s 문자 :: 열 구분 문자
e column -t -s : /etc/hostname :: 콜론 구분 표 :: ubuntu
e column /etc/hostname :: 열 채우기 :: ubuntu
@strings :: strings [-n 길이] 파일 :: 이진 파일에서 읽을 수 있는 문자열을 뽑는다.
o -n 길이 :: 최소 길이(기본 4)
e strings /etc/hostname :: 문자열 추출 :: ubuntu
e strings -n 8 /etc/os-release :: 8자 이상만 ::
@xxd :: xxd [-l 길이] [-c 열] [파일] :: 16진 덤프를 보여 준다.
o -l 길이 :: 앞 N바이트만
o -c 열 :: 한 줄 바이트 수
e xxd /etc/hostname :: 16진 덤프 :: 00000000: 7562 756e 7475 0a                      ubuntu.
e xxd -l 4 /etc/hostname :: 앞 4바이트 :: 00000000: 7562 756e                                ubun
@hexdump :: hexdump -C [파일] :: 16진 덤프를 보여 준다. 시뮬레이터는 -C 형식만 지원한다.
o -C :: 16진과 ASCII를 나란히
e hexdump -C /etc/hostname :: 16진 덤프 :: 00000000  75 62 75 6e 74 75 0a                              |ubuntu.|\n00000007
e hexdump --version :: 버전 :: hexdump from util-linux 2.39.3
@hd :: hd [파일] :: hexdump -C와 같다.
e hd /etc/hostname :: 16진 덤프 :: 00000000  75 62 75 6e 74 75 0a                              |ubuntu.|\n00000007
e hd --version :: 버전 :: hd from util-linux 2.39.3
@uuidgen :: uuidgen [-r] :: 무작위 UUID를 만든다.
o -r :: 무작위 방식
e uuidgen :: 새 UUID ::
e uuidgen -r :: 무작위 UUID ::
@bc :: bc [-l] [파일] :: 임의 정밀도 계산기. 표준 입력의 식을 계산한다.
o -l :: 수학 라이브러리, scale=20
e bc --version :: 버전 :: bc 1.07.1
e bc --help :: 도움말 ::
@expr :: expr 식 :: 정수 계산과 문자열 연산을 한다. 연산자는 공백으로 띄우고 *는 \* 로 쓴다.
o length 문자열 :: 길이
o substr 문자열 위치 길이 :: 부분 문자열
e expr 2 + 3 :: 더하기 :: 5
e expr length hello :: 문자열 길이 :: 5
`;
