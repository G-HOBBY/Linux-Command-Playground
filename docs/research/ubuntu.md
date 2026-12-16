# Ubuntu Server 명령어 조사

- 대상: Ubuntu Server 24.04 LTS (26.04 차이는 해당 항목에 표시)
- 기준일: 2026-12
- 표기 규칙
  - `[확인]`: 아래 출처 URL을 직접 열어 내용을 확인함
  - `[미확인]`: 공식 출처로 대조하지 않음. 일반 지식으로 적었으므로 구현 전에 man 페이지(`man 명령`) 또는 manpages.ubuntu.com에서 옵션을 다시 확인할 것
  - 아래 목록의 옵션은 대부분 `[미확인]`이다. 개별 man 페이지 대조는 이번 조사 범위에서 하지 않았다.

## 출처

| 출처 | 확인 내용 | 상태 |
|---|---|---|
| https://manpages.ubuntu.com/manpages/noble/man1/ls.1.html | ls 매뉴얼 페이지, 패키지 coreutils 9.4-3ubuntu6.3 | [확인] |
| https://manpages.ubuntu.com/manpages/noble/en/ | 인덱스 페이지. coreutils, util-linux, apt, systemd 등 명령 목록은 나오지 않음 (인덱스에 목록이 없음) | [확인] 목록 없음 |
| https://ubuntu.com/server/docs/ | 서버 문서 대분류(Getting started, Networking, Security, Managing your system, Data and storage 등). netplan, ufw, apt, LVM, 사용자 관리 페이지 링크 확인 | [확인] |
| https://documentation.ubuntu.com/release-notes/26.04/summary-for-lts-users/ | 26.04 변경점 (아래 3절 참고) | [확인] |
| https://documentation.ubuntu.com/release-notes/26.04/ | 26.04 릴리스 노트 (검색 결과에 노출, 본문 미열람) | [미확인] |
| canonical-ubuntu-server-documentation.readthedocs-hosted.com 의 user-management, firewalls 페이지 | 로그인 페이지로 리다이렉트되어 본문 확인 실패 | 실패 |

## 1. 카테고리별 명령 목록

형식: `이름 | 한 줄 설명 | 자주 쓰는 옵션`

### 1-1. 파일·디렉터리

- ls | 디렉터리 내용 나열 | `-l` 상세, `-a` 숨김 포함, `-h` 사람이 읽는 크기, `-t` 시간순, `-R` 재귀 [확인: coreutils]
- cd | 작업 디렉터리 변경 | `-` 이전 디렉터리, `-P` 심볼릭 링크 무시, `~` 홈
- pwd | 현재 경로 출력 | `-P` 실제 경로, `-L` 링크 경로
- mkdir | 디렉터리 생성 | `-p` 상위 함께 생성, `-m` 권한 지정, `-v` 자세히
- rmdir | 빈 디렉터리 삭제 | `-p` 상위까지, `-v`
- cp | 파일·디렉터리 복사 | `-r` 재귀, `-a` 속성 보존 재귀, `-i` 덮어쓰기 확인, `-u` 최신만, `-v`
- mv | 이동·이름 변경 | `-i` 확인, `-n` 덮어쓰기 금지, `-u`, `-v`, `-t` 대상 디렉터리
- rm | 파일 삭제 | `-r` 재귀, `-f` 강제, `-i` 확인, `-I` 3개 이상일 때 확인, `-v`
- ln | 링크 생성 | `-s` 심볼릭, `-f` 덮어쓰기, `-v`, `-r` 상대 경로
- touch | 빈 파일 생성 또는 시간 갱신 | `-c` 없으면 만들지 않음, `-t` 시간 지정, `-d` 날짜 지정, `-a`/`-m`
- find | 조건으로 파일 검색 | `-name`, `-type f/d/l`, `-mtime`, `-size`, `-exec ... {} \;`, `-delete`
- locate | DB 기반 빠른 파일 검색 | `-i` 대소문자 무시, `-c` 개수, `-r` 정규식. `mlocate` 또는 `plocate` 설치 여부 [미확인]
- updatedb | locate DB 갱신 | 옵션 거의 없음. 자동 갱신 주기 [미확인]
- stat | 파일 메타데이터 출력 | `-c` 포맷 지정, `-f` 파일시스템 정보, `-L` 링크 대상
- file | 파일 종류 판별 | `-b` 이름 제외, `-i` MIME 타입, `-z` 압축 내부
- tree | 디렉터리 트리 출력 | `-L` 깊이, `-a` 숨김, `-d` 디렉터리만, `-h` 크기. 기본 설치 여부 [미확인] (`tree` 패키지)
- du | 디렉터리 사용량 | `-h`, `-s` 합계만, `-d N` 깊이, `-a` 파일 포함, `--max-depth`
- readlink | 심볼릭 링크 대상 출력 | `-f` 최종 경로, `-n` 줄바꿈 제외
- realpath | 절대 경로 출력 | `-e` 존재 확인, `-s` 링크 유지, `-m`
- basename | 경로에서 파일명 추출 | `-s 접미사` 제거, `-a` 여러 개
- dirname | 경로에서 디렉터리 추출 | `-z` NUL 구분
- install | 복사 + 권한·소유자 지정 | `-m` 권한, `-o`/`-g` 소유자, `-d` 디렉터리 생성, `-D` 상위 생성
- shred | 파일 덮어쓰기 후 삭제 | `-n` 덮어쓰기 횟수, `-u` 삭제, `-v`, `-z` 마지막 0 덮어쓰기. 저널링·CoW 파일시스템에서는 효과가 제한됨 [미확인]
- mktemp | 임시 파일·디렉터리 생성 | `-d` 디렉터리, `-p` 경로, `-t` 템플릿
- chmod | 권한 변경 | `-R` 재귀, `-v`, `u+x` 기호 방식, `755` 숫자 방식, `--reference`
- chown | 소유자·그룹 변경 | `-R` 재귀, `-v`, `--reference`, `user:group` 형식
- chgrp | 그룹 변경 | `-R`, `-v`, `--reference`
- getfacl | ACL 조회 | `-R` 재귀, `-p` 접두어 제거, `-n` 숫자 ID
- setfacl | ACL 설정 | `-m` 추가, `-x` 제거, `-R`, `-b` 전체 제거, `-d` 기본 ACL
- lsattr | ext 속성 조회 | `-R`, `-a` 숨김 포함, `-d` 디렉터리 자체
- chattr | ext 속성 변경 | `+i` 변경 불가, `+a` 추가만, `-i` 해제, `-R`
- truncate | 파일 크기 조정 | `-s` 크기, `-c` 없으면 생성 안 함, `-r` 참조 파일
- fallocate | 공간 미리 할당 | `-l` 크기, `-o` 오프셋, `-n` 크기 변경 없이 할당 [미확인]
- dd | 블록 단위 복사·변환 | `if=`, `of=`, `bs=`, `status=progress`, `conv=fsync`
- split | 파일 분할 | `-b` 바이트, `-l` 줄, `-d` 숫자 접미사, `-a` 접미사 길이
- csplit | 패턴 기준 분할 | `-f` 접두어, `-n` 자릿수, `-s` 조용히
- namei | 경로 요소별 권한 추적 | `-l` 긴 형식, `-m` 모드, `-x` 표 형식
- which | 실행 파일 위치 | `-a` 모든 후보, `-s` 결과 없이 종료 코드만
- whereis | 바이너리·매뉴얼·소스 위치 | `-b` 바이너리만, `-m` 매뉴얼만, `-s` 소스만
- type | 명령 종류 판별 (쉘 내장) | `-a` 모든 위치, `-t` 한 단어, `-p` 경로
- rsync | 증분 동기화·복사 | `-a` 보존, `-v`, `-z` 압축, `--delete`, `-n` 드라이런, `-e ssh`
- scp | SSH로 파일 복사 | `-r` 재귀, `-P` 포트, `-i` 키, `-p` 시간·권한 보존
- sftp | SSH 파일 전송 세션 | `-P` 포트, `-i` 키, `-b` 배치 파일
- tee | 표준 입력을 파일과 출력에 동시에 | `-a` 추가, `-p` 오류 처리
- cat | 파일 내용 출력·연결 | `-n` 줄 번호, `-A` 보이지 않는 문자, `-s` 빈 줄 압축
- tac | 줄 역순 출력 | `-s` 구분자, `-b` 앞에서
- nl | 줄 번호 붙이기 | `-b a` 모든 줄, `-w` 폭, `-s` 구분 문자
- head | 앞부분 출력 | `-n N` 줄 수, `-c N` 바이트, `-q` 제목 생략
- tail | 뒷부분 출력·추적 | `-n N`, `-f` 추적, `-F` 재생성 추적, `-c N`
- watch | 주기 실행 결과 갱신 | `-n` 간격 초, `-d` 변경 강조, `-p` 정확한 간격, `-e` 오류 시 중지

### 1-2. 텍스트 처리

- grep | 패턴 검색 | `-i` 대소문자 무시, `-r` 재귀, `-n` 줄 번호, `-E` 확장 정규식, `-v` 반대, `-l` 파일명만
- egrep | `grep -E` 별칭 | `grep -E`와 동일 [미확인: 최신 버전 경고 여부]
- fgrep | `grep -F` 별칭 | `-F` 고정 문자열, `-i`, `-x`
- sed | 스트림 편집 | `-i` 파일 직접 수정, `-n` 출력 억제, `-E` 확장 정규식, `-e` 스크립트, `s///g`
- awk | 필드 단위 처리 | `-F` 구분자, `-v 변수=값`, `-f` 스크립트 파일. Ubuntu 기본 awk 구현체가 `mawk`인지 `gawk`인지 [미확인]
- tr | 문자 변환·삭제 | `-d` 삭제, `-s` 중복 압축, `-c` 보수, `[:upper:]` 클래스
- cut | 열·필드 추출 | `-d` 구분자, `-f` 필드, `-c` 문자 위치, `--complement`
- sort | 정렬 | `-n` 숫자, `-r` 역순, `-k` 키, `-t` 구분자, `-u` 중복 제거, `-h` 사람 읽는 크기
- uniq | 연속 중복 처리 | `-c` 개수, `-d` 중복만, `-u` 유일만, `-i`, `-f` 필드 건너뛰기
- wc | 줄·단어·바이트 수 | `-l` 줄, `-w` 단어, `-c` 바이트, `-m` 문자
- paste | 파일을 열 단위로 합치기 | `-d` 구분자, `-s` 세로 합치기
- join | 공통 필드 기준 결합 | `-t` 구분자, `-1`/`-2` 필드 번호, `-a` 짝 없는 줄 출력
- comm | 정렬된 두 파일 비교 | `-1`/`-2`/`-3` 열 숨김, `--output-delimiter`
- column | 열 정렬 출력 | `-t` 표 형식, `-s` 구분자, `-c` 폭
- fold | 긴 줄 접기 | `-w` 폭, `-s` 단어 단위
- fmt | 문단 재정렬 | `-w` 폭, `-u` 균일 공백
- pr | 인쇄용 페이지 형식 | `-h` 제목, `-l` 페이지 길이, `-2` 두 열
- expand | 탭을 공백으로 | `-t` 탭 폭
- unexpand | 공백을 탭으로 | `-a` 모든 위치, `-t` 탭 폭
- od | 8진수·16진수 덤프 | `-A` 주소 형식, `-t x1` 16진수, `-c` 문자
- hexdump | 16진수 덤프 | `-C` 표준 형식, `-n` 바이트 수, `-s` 오프셋 [미확인: util-linux 기본 포함 여부]
- xxd | 16진수 덤프·역변환 | `-r` 역변환, `-l` 길이, `-g` 그룹 크기 [미확인: vim-common 패키지]
- strings | 바이너리에서 문자열 추출 | `-n` 최소 길이, `-t x` 오프셋 표시 (binutils)
- diff | 두 파일 차이 | `-u` 통합 형식, `-r` 디렉터리 재귀, `-q` 차이 여부만, `-w` 공백 무시, `-y` 나란히
- cmp | 바이너리 비교 | `-s` 조용히, `-l` 모든 차이, `-n` 바이트 수
- patch | diff 결과 적용 | `-p N` 경로 깎기, `-R` 되돌리기, `--dry-run`, `-i` 입력 파일
- base64 | Base64 인코딩·디코딩 | `-d` 디코딩, `-w` 줄 폭, `-i` 무시
- md5sum | MD5 해시 | `-c` 검증, `--tag`, `-b` 바이너리 모드
- sha256sum | SHA-256 해시 | `-c` 검증, `--check --ignore-missing`, `-z`
- sha512sum | SHA-512 해시 | `-c`, `--status`
- iconv | 문자 인코딩 변환 | `-f` 원본, `-t` 대상, `-o` 출력 파일, `-l` 목록
- printf | 형식 지정 출력 (쉘 내장 및 바이너리) | `%s`, `%d`, `\n`, `-v` 변수에 저장 (쉘 내장)
- echo | 문자열 출력 | `-n` 줄바꿈 제외, `-e` 이스케이프 해석, `-E` 해석 끔
- seq | 숫자 순서 생성 | `-s` 구분자, `-w` 폭 맞춤, `-f` 형식
- yes | 같은 문자열 무한 출력 | 인자 지정, `--help`
- xargs | 표준 입력을 인자로 변환 | `-I {}` 치환, `-n` 개수, `-0` NUL 구분, `-P` 병렬
- envsubst | 환경변수 치환 (gettext) | 입력 파일 지정, `$VAR` 치환 대상 지정 인자 [미확인: gettext-base 패키지]
- vi | 텍스트 편집기 (vim.tiny 또는 vim 심볼릭) | `-R` 읽기 전용, `+N` 줄 이동 [미확인: 기본 설치 여부]
- nano | 간단한 편집기 | `-l` 줄 번호, `-w` 자동 줄바꿈 끔, `-B` 백업, `-Y` 문법 강조 [미확인]
- jq | JSON 처리 (기본 미설치 가능성 있음) | `-r` 원시 출력, `-c` 한 줄, `-s` 슬러프, `-e` 종료 코드 [미확인: 설치 필요 여부]

### 1-3. 권한·사용자

- id | 사용자 UID·GID·그룹 출력 | `-u` UID, `-g` GID, `-G` 모든 그룹 GID, `-n` 이름으로, `user` 대상
- whoami | 현재 사용자 이름 | 옵션 거의 없음
- groups | 사용자가 속한 그룹 | 사용자 이름 인자
- who | 로그인 사용자 목록 | `-a` 모두, `-b` 부팅 시각, `-r` 실행 레벨, `-H` 헤더
- w | 로그인 사용자와 작업 상태 | `-h` 헤더 없음, `-s` 간략, `-i` IP 대신 호스트
- users | 로그인 사용자 이름 | 옵션 거의 없음
- last | 로그인 기록 | `-n N` 줄 수, `-x` 종료 기록, `-F` 전체 시각, `-i` IP
- lastb | 실패한 로그인 기록 | `-n`, `-i`, `-F` (root 권한 필요 [미확인])
- useradd | 사용자 생성 (저수준) | `-m` 홈 생성, `-s` 쉘, `-G` 추가 그룹, `-u` UID, `-c` 설명
- adduser | 사용자 생성 (대화식, Ubuntu 기본 제공) | `--system`, `--home`, `--shell`, `--disabled-password`, `--gecos` [미확인]
- usermod | 사용자 속성 변경 | `-aG` 그룹 추가, `-s` 쉘, `-L` 잠금, `-U` 잠금 해제, `-l` 이름 변경
- userdel | 사용자 삭제 | `-r` 홈과 메일 삭제, `-f` 강제
- deluser | 사용자 삭제 (Ubuntu 제공 래퍼) | `--remove-home`, `--remove-all-files`, `--backup` [미확인]
- passwd | 비밀번호 변경·잠금 | `-l` 잠금, `-u` 잠금 해제, `-e` 만료, `-S` 상태 조회, `-d` 비밀번호 제거
- chage | 비밀번호 만료 정책 | `-l` 목록, `-M` 최대 일수, `-m` 최소 일수, `-E` 계정 만료일, `-W` 경고
- chpasswd | 여러 사용자 비밀번호 일괄 설정 | 표준 입력 `user:pass` 형식, `-e` 암호화된 값, `-c` 방식
- newusers | 여러 사용자 일괄 생성 | 입력 파일 형식 `name:passwd:uid:gid:gecos:home:shell`
- groupadd | 그룹 생성 | `-g` GID, `-r` 시스템 그룹, `-f` 이미 있으면 성공
- addgroup | 그룹 생성 (Ubuntu 래퍼) | `--system`, `--gid` [미확인]
- groupmod | 그룹 변경 | `-n` 이름 변경, `-g` GID
- groupdel | 그룹 삭제 | 그룹 이름 인자
- delgroup | 그룹 삭제 (Ubuntu 래퍼) | `--system` [미확인]
- gpasswd | 그룹 관리 | `-a` 사용자 추가, `-d` 사용자 제거, `-M` 멤버 설정, `-A` 관리자 지정
- su | 다른 사용자로 전환 | `-` 로그인 쉘, `-c 명령`, `-l` 로그인, `-s` 쉘 지정
- sudo | 권한 상승 실행 | `-u 사용자`, `-i` 로그인 쉘, `-l` 권한 목록, `-k` 캐시 초기화, `-E` 환경 유지
- visudo | sudoers 안전 편집 | `-c` 문법 검사, `-f` 파일 지정, `-s`, `-q`
- newgrp | 그룹 전환 (새 쉘) | 그룹 이름 인자, `-` 로그인 환경
- getent | NSS 데이터베이스 조회 | `passwd`, `group`, `shadow`, `hosts` 등 DB 이름 인자
- faillock | 로그인 실패 기록 조회·초기화 | `--user` 사용자 지정, `--reset` 초기화 [미확인: 패키지 및 PAM 설정 여부]
- umask | 기본 파일 권한 마스크 (쉘 내장) | `-S` 기호 표기, `-p` 재사용 형식
- pam_tally2 | 구형 로그인 실패 카운터 | Ubuntu 24.04 기본 여부 [미확인, faillock으로 대체되었는지 확인 필요]
- logname | 로그인 이름 출력 | 옵션 거의 없음 [미확인]
- lsb_release | 배포판 정보 (기타 절 참고)

### 1-4. 프로세스·시스템

- ps | 프로세스 목록 | `aux` BSD 형식, `-ef` System V 형식, `-o` 열 지정, `--forest` 트리, `-u` 사용자
- top | 실시간 프로세스·자원 | `-b` 배치 모드, `-n` 반복 횟수, `-p` PID, `-o` 정렬 키, `-u` 사용자
- htop | 대화형 프로세스 보기 (기본 미설치 가능) | `-u` 사용자, `-p` PID, `-d` 갱신 간격 [미확인: 설치 필요]
- pgrep | 이름·속성으로 PID 찾기 | `-l` 이름 표시, `-u` 사용자, `-f` 전체 명령줄, `-x` 정확히 일치
- pkill | 조건으로 프로세스 종료 | `-f` 전체 명령줄, `-u` 사용자, `-9` SIGKILL, `-x`
- kill | 신호 보내기 | `-l` 신호 목록, `-9` SIGKILL, `-15` SIGTERM, `-HUP` 설정 다시 읽기
- killall | 이름으로 종료 | `-9`, `-i` 확인, `-u` 사용자, `-w` 종료 대기
- nice | 우선순위 지정하여 실행 | `-n 값` (-20~19)
- renice | 실행 중 우선순위 변경 | `-n 값`, `-p` PID, `-u` 사용자, `-g` 그룹
- jobs | 백그라운드 작업 목록 (쉘 내장) | `-l` PID 포함, `-p` PID만, `-r` 실행 중만
- bg | 중지된 작업 백그라운드 실행 (쉘 내장) | `%번호`
- fg | 작업 전경으로 가져오기 (쉘 내장) | `%번호`
- nohup | 터미널 종료 후에도 실행 | `nohup 명령 &`, 출력은 `nohup.out`에 기록됨
- timeout | 제한 시간 후 종료 | `-s 신호`, `-k` 강제 종료 대기, `--preserve-status`
- uptime | 가동 시간과 부하 | `-p` 사람이 읽는 형식, `-s` 부팅 시각, `-V`
- uname | 커널 정보 | `-a` 전체, `-r` 커널 릴리스, `-m` 아키텍처, `-s` 커널 이름, `-o` OS
- hostname | 호스트 이름 | `-I` IP 목록, `-f` FQDN, `-s` 짧은 이름, `-i` 주소 (`-I` 권장 [미확인])
- hostnamectl | systemd 호스트 이름 설정·조회 | `status`, `set-hostname`, `--static`, `--pretty`
- timedatectl | 시간·시간대·NTP 상태 | `status`, `set-timezone`, `set-ntp true/false`, `list-timezones`
- date | 날짜·시간 출력·설정 | `+%F %T` 형식, `-d` 임의 날짜, `-u` UTC, `-s` 설정 (root)
- cal | 달력 출력 | `-3` 세 달, `-y` 연도, `-m` 월요일 시작 [미확인: util-linux]
- lscpu | CPU 정보 | `-e` 확장 표, `-p` 파싱용, `-J` JSON
- lsmem | 메모리 블록 정보 | `-o` 열, `-J` JSON, `-s` 요약
- lsusb | USB 장치 목록 | `-v` 상세, `-t` 트리, `-s 버스:장치`
- lspci | PCI 장치 목록 | `-v` 상세, `-k` 드라이버 사용 여부, `-nn` ID 표시 (pciutils)
- lshw | 하드웨어 상세 (기본 미설치) | `-short`, `-class network`, `-json` [미확인: 설치 필요]
- dmidecode | DMI(BIOS, 메인보드) 정보 | `-t 종류`, `-s 키워드`, `--type` (root)
- dmesg | 커널 링 버퍼 로그 | `-T` 시각, `-w` 추적, `-l 레벨`, `-H` 페이지 출력 (`-H` 사용 여부 [미확인])
- free | 메모리 사용량 | `-h` 사람이 읽는 단위, `-m` MB, `-s N` 반복, `-w` 버퍼 분리
- vmstat | 가상 메모리·CPU 통계 | `-s` 요약, `-d` 디스크, `1 5` 간격·횟수, `-w` 넓은 출력
- iostat | 장치 입출력 통계 (sysstat) | `-x` 확장, `-h` 사람 읽는 형식, `-d` 장치, `1 5` 간격·횟수 [미확인: sysstat 설치 필요]
- mpstat | CPU별 통계 (sysstat) | `-P ALL`, `1 5` 간격·횟수 [미확인]
- sar | 과거·실시간 성능 기록 (sysstat) | `-u` CPU, `-r` 메모리, `-n DEV` 네트워크, `-f` 파일 [미확인]
- sysctl | 커널 파라미터 조회·설정 | `-a` 전체, `-w` 설정, `-p` 파일 적용, `--system`, `-n` 값만
- lsof | 열린 파일·포트 | `-i :포트` 네트워크, `-p PID`, `-u 사용자`, `+D 디렉터리`, `-t` PID만
- strace | 시스템 콜 추적 | `-p PID`, `-f` 자식 프로세스, `-e trace=open`, `-c` 요약, `-o` 파일
- time | 실행 시간 측정 | `-p` POSIX 형식, `-v` 상세 (`/usr/bin/time` 과 쉘 내장 차이 [미확인])
- env | 환경변수 조회·실행 | `-i` 빈 환경, `-u 이름` 제거, `-0` NUL 구분
- printenv | 환경변수 출력 | `-0`, 변수 이름 인자
- ulimit | 프로세스 자원 한계 (쉘 내장) | `-n` 파일 디스크립터, `-u` 프로세스 수, `-a` 전체, `-S`/`-H`
- reboot | 재부팅 | `--force`, `--no-wall`, `-f` (systemd 동작 [미확인])
- shutdown | 예약 종료·재부팅 | `-r` 재부팅, `-h` 정지, `now`, `+분`, `-c` 취소
- poweroff | 전원 끄기 (systemctl 별칭) | 옵션 거의 없음
- halt | 시스템 정지 (systemctl 별칭) | `--force`, `--no-wall`
- sleep | 지정 시간 대기 | `N[s|m|h|d]` 단위
- lsns | 네임스페이스 목록 | `-t 종류`, `-p PID`, `-o` 열 [미확인]
- locale | 로케일 설정 조회 | `-a` 사용 가능 목록, `-m` 목록
- locale-gen | 로케일 생성 | `ko_KR.UTF-8`, `--purge` [미확인]
- localectl | 키보드·로케일 설정 (systemd) | `status`, `set-locale`, `set-keymap`, `list-locales`
- update-locale | 기본 로케일 기록 | `LANG=...` 인자 [미확인]

### 1-5. 패키지 (apt, dpkg, snap)

- apt | 패키지 관리 통합 명령 | `update`, `upgrade`, `full-upgrade`, `install`, `remove`, `purge`, `autoremove`, `search`, `show`, `list` (스크립트에서는 `apt-get`·`apt-cache` 권장)
- apt update | 패키지 목록 갱신 | 옵션 거의 없음 (`-q` 조용히)
- apt upgrade | 설치된 패키지 업그레이드 | `-y` 확인 생략, `--dry-run` 시뮬레이션 [미확인: 옵션 이름]
- apt full-upgrade | 의존성 변경 포함 업그레이드 | `-y`, `--dry-run`
- apt install | 패키지 설치 | `-y`, `--no-install-recommends`, `--reinstall`, `-t 배포판/저장소`
- apt remove | 패키지 제거 (설정 유지) | `-y`, `--dry-run`
- apt purge | 패키지와 설정 제거 | `-y`, `--auto-remove`
- apt autoremove | 자동 설치 후 불필요 패키지 제거 | `-y`, `--dry-run`, `--purge`
- apt autoclean | 오래된 패키지 캐시 제거 | 옵션 거의 없음
- apt clean | 캐시 전체 제거 | 옵션 거의 없음
- apt list | 패키지 목록 | `--installed`, `--upgradable`, `--all-versions`
- apt search | 패키지 검색 | `-n` 이름만, 정규식 인자
- apt show | 패키지 상세 정보 | `-a` 모든 버전, 패키지 이름 인자
- apt policy | 버전·저장소 우선순위 | 패키지 이름 인자
- apt depends | 의존성 조회 | `--recurse`, `--installed`
- apt rdepends | 역의존성 조회 | `--recurse`
- apt-cache | 캐시 조회 | `policy`, `madison`, `showpkg`, `search`, `depends`
- apt-get | 저수준 패키지 도구 | `-y`, `-s` 시뮬레이션, `--reinstall`, `-f install` 깨진 의존성 복구
- apt-mark | 자동·수동 설치, 고정 표시 | `hold`, `unhold`, `showhold`, `auto`, `manual`, `showmanual`
- apt-file | 설치 전 파일 소속 조회 (기본 미설치) | `update`, `search 경로`, `list 패키지` [미확인: 설치 필요]
- apt history | 설치·제거 이력 (26.04 신규 하위 명령) | `list`, `info`, `undo`, `redo`, `rollback` [확인: 26.04 summary]
- apt edit-sources | 저장소 편집 (Ubuntu 제공) | 옵션 거의 없음, 편집기 열림 [미확인]
- add-apt-repository | PPA·저장소 추가 (기타 절 참고)
- apt-key | 구형 GPG 키 관리 (26.04에서 제거) | 대체: `/etc/apt/keyrings` 와 `signed-by` [확인: 26.04 summary]
- dpkg | 저수준 .deb 관리 | `-l` 목록, `-L` 파일 목록, `-S` 파일 소속, `-i` 설치, `-r` 제거, `-s` 상태
- dpkg -l | 설치된 패키지 목록 | 패턴 인자, `grep '^ii'` 필터
- dpkg -L | 패키지가 설치한 파일 | 패키지 이름 인자
- dpkg -S | 파일이 속한 패키지 | 경로 인자
- dpkg -i | 로컬 .deb 설치 | 파일 인자, `--force-confnew`
- dpkg -r | 패키지 제거 | `-P`는 설정까지 제거 (`purge`)
- dpkg -s | 패키지 상태·정보 | 패키지 이름 인자
- dpkg -P | 설정까지 제거 | 패키지 이름 인자
- dpkg --get-selections | 설치 목록 내보내기 | 패턴 인자, `--set-selections` 로 복원
- dpkg-query | 패키지 질의 | `-W -f='${Package}\t${Version}\n'` 형식
- dpkg-reconfigure | 패키지 설정 재구성 | `tzdata`, `locales`, `-plow` 우선순위 [미확인]
- dpkg-deb | .deb 내용 조회·생성 | `-I` 정보, `-c` 목록, `-x` 추출, `-b` 빌드
- snap | snap 패키지 관리 | `list`, `find`, `info`, `install`, `remove`, `refresh`, `revert`, `enable`, `disable`, `connect`, `interfaces`, `changes`, `services`, `logs`
- snap list | 설치된 snap 목록 | 이름 인자, `--all` [미확인]
- snap find | 스토어 검색 | `--section`, 검색어 인자
- snap info | snap 상세 | `--verbose`, 이름 인자 [미확인]
- snap install | snap 설치 | `--classic`, `--channel=stable/edge`, `--devmode`(개발용) [미확인]
- snap remove | snap 제거 | `--purge` 데이터까지 제거 [미확인]
- snap refresh | snap 업데이트 | `--list` 업데이트 목록, `--hold` 보류, `--channel` [미확인]
- snap revert | 이전 리비전으로 되돌리기 | 이름 인자
- snap connect | 인터페이스 연결 | `snap:interface snap:slot` [미확인]
- snap services | snap 서비스 상태 | 이름 인자 [미확인]
- snap logs | snap 서비스 로그 | `-n`, `-f` (journalctl 래퍼) [미확인]
- snap changes | 최근 작업 기록 | 옵션 거의 없음 [미확인]
- unattended-upgrades | 보안 업데이트 자동 적용 | `dpkg-reconfigure -plow unattended-upgrades` 활성화, `/etc/apt/apt.conf.d/50unattended-upgrades` 설정 [미확인]
- do-release-upgrade | 배포판 버전 업그레이드 | `-c` 확인만, `-d` 개발 버전, `-f DistUpgradeViewNonInteractive` [미확인]
- ubuntu-drivers | 드라이버 탐지·설치 | `devices`, `install`, `autoinstall` (서버 환경에서는 필요성 낮음 [미확인])

### 1-6. 서비스 (systemd)

- systemctl | systemd 유닛 관리 | `status`, `start`, `stop`, `restart`, `reload`, `enable`, `disable`, `is-active`, `is-enabled`, `daemon-reload`
- systemctl status | 유닛 상태·최근 로그 | `-l` 긴 줄, `--no-pager`, `-n N` 로그 줄 수
- systemctl start | 서비스 시작 | 유닛 이름 인자
- systemctl stop | 서비스 중지 | 유닛 이름 인자
- systemctl restart | 재시작 | 유닛 이름 인자
- systemctl reload | 설정 다시 읽기 (지원 시) | 유닛 이름 인자
- systemctl enable | 부팅 시 자동 시작 등록 | `--now` 즉시 시작 동시, `--user`
- systemctl disable | 자동 시작 해제 | `--now`
- systemctl is-active | 활성 여부 (종료 코드) | 유닛 이름 인자, `--quiet`
- systemctl is-enabled | 자동 시작 여부 | 유닛 이름 인자
- systemctl daemon-reload | unit 파일 변경 반영 | 옵션 거의 없음
- systemctl list-units | 로드된 유닛 목록 | `--type=service`, `--state=failed`, `--all`
- systemctl list-unit-files | 유닛 파일 목록과 상태 | `--type=service`, `--state=enabled`
- systemctl mask | 유닛 시작 차단 (심볼릭 링크 /dev/null) | `--now`
- systemctl unmask | 차단 해제 | 유닛 이름 인자
- systemctl edit | drop-in 재정의 파일 편집 | `--full` 전체 복사본, `--runtime`
- systemctl cat | 유닛 파일 내용 출력 | 유닛 이름 인자
- systemctl show | 유닛 속성 출력 | `-p 속성`, `--value`
- systemctl --failed | 실패한 유닛 목록 | `--failed` 는 `list-units --failed` 와 같음
- systemctl --user | 사용자 세션 유닛 관리 | `--user` 플래그 조합
- journalctl | systemd 저널 조회 | `-u 유닛`, `-f` 추적, `-b` 부팅, `-n N`, `--since`, `-p 우선순위`, `-k` 커널, `--no-pager`
- journalctl -u | 특정 유닛 로그 | 유닛 이름 인자
- journalctl -f | 실시간 로그 추적 | `-u`, `-n` 함께 사용
- journalctl -b | 부팅별 로그 | `-b -1` 이전 부팅, `--list-boots`
- journalctl --since | 시간 범위 시작 | `"2026-12-01 00:00"`, `"1 hour ago"`
- journalctl -p | 우선순위 필터 | `err`, `warning`, `emerg` 등
- journalctl --disk-usage | 저널 용량 | 옵션 없음
- journalctl --vacuum-time | 저널 보관 기간 정리 | `--vacuum-time=7d`, `--vacuum-size=500M`
- systemd-analyze | 부팅 시간 분석 | `blame`, `critical-chain`, `time`, `verify 파일` [미확인]
- systemd-cgls | cgroup 트리 | 옵션 거의 없음
- systemd-cgtop | cgroup 자원 사용 | `-m` 메모리 정렬, `-c` CPU 정렬
- systemd-run | 임시 유닛으로 실행 | `--unit`, `--scope`, `-p 속성`, `--user`
- systemd-tmpfiles | 임시 파일 규칙 적용 | `--create`, `--clean`, `--remove`
- systemd-resolve | 구형 DNS 질의 (resolvectl 로 대체) | `resolvectl` 로 대체 [미확인: 26.04 제거 여부]
- resolvectl | systemd-resolved 상태·질의 | `status`, `query 호스트`, `flush-caches`, `statistics`
- networkctl | systemd-networkd 장치 상태 | `status`, `list`, `lldp`, `up`, `down`, `reconfigure` [미확인]
- loginctl | 로그인 세션 관리 | `list-sessions`, `show-session`, `list-users`, `enable-linger`
- machinectl | 컨테이너·VM 관리 | `list`, `shell`, `status` [미확인]
- systemd-inhibit | 종료·절전 잠금 | `--list`, `--what` [미확인]

### 1-7. 네트워크 (netplan, ip, ss)

- netplan | YAML 기반 네트워크 설정 | `get`, `set`, `apply`, `try`, `generate`, `status`, `info`, `ip`(없는 하위 명령 [미확인]) — 설정 파일은 `/etc/netplan/*.yaml` 기준
- netplan get | 설정 값 조회 | 키 경로 인자 (예: `ethernets.enp0s3`), `all`
- netplan set | 설정 값 변경 | `키=값` 형식, `--root-dir`, 변경 뒤 `apply` 필요
- netplan apply | 설정 즉시 적용 | 옵션 거의 없음
- netplan try | 제한 시간 내 확인 후 적용 | `--timeout=초`. 응답이 없으면 이전 설정으로 되돌림 [미확인: 옵션 이름]
- netplan generate | 백엔드 설정 생성 (적용 안 함) | `--root-dir`
- netplan status | 장치 상태 | `--all`, `--diff` [미확인]
- netplan info | 지원 기능·버전 | 옵션 없음 [미확인]
- ip a | 주소 목록 (ip addr) | `show dev 장치`, `-br` 간략, `-4`/`-6`, `-c` 색상 [미확인: -br 지원 여부]
- ip addr add | 주소 추가 | `192.168.0.10/24 dev enp0s3` 형식, `del`
- ip link | 링크(인터페이스) 상태 | `show`, `set dev up/down`, `set mtu`
- ip route | 라우팅 테이블 | `show`, `add default via`, `del`, `get 주소`
- ip neigh | ARP/이웃 테이블 | `show`, `flush dev`
- ip rule | 정책 라우팅 규칙 | `show`, `add`, `del`
- ip -s | 통계 포함 출력 | `-s link show dev`, `-s -s`
- ip -br | 간략 출력 | `ip -br a`, `ip -br l` [미확인]
- ip netns | 네트워크 네임스페이스 | `list`, `exec`, `add` [미확인]
- ss | 소켓 조회 (netstat 대체) | `-t` TCP, `-u` UDP, `-l` 대기, `-n` 숫자, `-p` 프로세스, `-a` 전체, `-s` 요약, `-i` 내부 정보
- ss -tlnp | TCP 대기 포트와 프로세스 | 조합 명령 (`-t -l -n -p`)
- ss -tunap | 모든 TCP·UDP 소켓과 프로세스 | 조합 명령
- ss -s | 소켓 요약 | 옵션 없음
- ping | ICMP 응답 확인 | `-c N` 횟수, `-i` 간격, `-4`/`-6`, `-W` 시간 제한, `-I` 장치
- traceroute | 경로 추적 | `-n` 숫자, `-I` ICMP, `-T` TCP, `-m` 최대 홉, `-p` 포트 [미확인: 기본 설치 여부]
- tracepath | 경로와 MTU 추적 | `-n`, `-m`
- mtr | 경로 추적과 ping 결합 | `-r` 보고서, `-c N`, `-n` 숫자, `-T` TCP [미확인: 설치 필요]
- dig | DNS 질의 | `@서버`, `+short`, `A`/`MX`/`NS` 질의 유형, `+trace`, `-x` 역방향
- nslookup | DNS 질의 (bind9-dnsutils) | `호스트 서버`, `-type=MX` [미확인: 설치 필요 여부]
- host | 간단한 DNS 질의 | `-t 유형`, `-a` 모든 레코드
- curl | URL 전송 | `-I` 헤더, `-L` 리다이렉트, `-o` 파일, `-s` 조용히, `-X` 메서드, `-H` 헤더, `-d` 본문, `-k` 인증서 무시 (주의)
- wget | 파일 다운로드 | `-O` 파일, `-c` 이어받기, `-r` 재귀, `-q` 조용히, `--no-check-certificate` (주의)
- nc | netcat | `-z` 포트 확인, `-v`, `-l` 대기, `-u` UDP, `-w` 시간
- arp | ARP 테이블 (구식, ip neigh 권장) | `-n`, `-a` [미확인: net-tools 패키지]
- route | 라우팅 테이블 (구식, ip route 권장) | `-n` [미확인: net-tools 패키지]
- ifconfig | 인터페이스 설정 (구식) | 기본 미설치 가능. 설치 시 `-a` [미확인]
- hostname -I | IP 주소 목록 | `-I` 모든 IP 출력
- nmcli | NetworkManager CLI (서버 기본 아님) | `device status`, `connection show`, `device wifi` [미확인: 서버 기본 설치 여부]
- networkctl | systemd-networkd 상태 (1-6절 참고)
- iw | 무선 장치 설정 | `dev`, `scan`, `link` [미확인]
- ethtool | NIC 설정·통계 | `-i` 드라이버, `-S` 통계, `-g` 링 버퍼, `-s` 속도 설정, `-k` 오프로드
- bridge | 브리지·FDB 조회 | `link show`, `fdb show`, `vlan` [미확인]
- tc | 트래픽 제어 | `qdisc show`, `class`, `filter` [미확인]
- iptables | IPv4 방화벽 (24.04 에서 nft 백엔드) | `-L -n -v`, `-A`, `-D`, `-I`, `-t nat`, `-S` [미확인: 24.04 기본 백엔드 여부]
- nft | nftables 규칙 | `list ruleset`, `add table`, `add rule`, `flush ruleset` [미확인]
- ssh | 원격 접속 | `-p` 포트, `-i` 키, `-L` 로컬 포워딩, `-J` 점프 호스트, `-v` 디버그, `-o` 옵션
- ssh-keygen | SSH 키 생성·관리 | `-t ed25519`, `-C` 주석, `-f` 파일, `-p` 암호 변경, `-l` 지문
- ssh-copy-id | 공개키 배포 | `-i 키 파일`, `-p` 포트 [미확인: 설치 여부]
- ssh-agent | 키 에이전트 | `eval "$(ssh-agent)"`, `-k` 종료 [미확인]
- ssh-add | 키를 에이전트에 등록 | `-l` 목록, `-d` 제거, `-D` 전체 제거 [미확인]
- wg | WireGuard 상태 (기본 미설치) | `show`, `genkey`, `pubkey` [미확인: 설치 필요]
- tcpdump | 패킷 캡처 (기본 미설치 가능) | `-i 장치`, `-n` 숫자, `-w` 파일, `-r` 읽기, `port 80` 필터, `-c N` [미확인: 설치 필요]
- resolvconf | DNS 설정 관리 (구식) | `-a`, `-d` [미확인]
- hostnamectl | (1-4절 참고)

### 1-8. 방화벽·AppArmor (ufw)

- ufw | 간편 방화벽 프론트엔드 | `status`, `enable`, `disable`, `allow`, `deny`, `reject`, `limit`, `delete`, `reset`, `app`, `logging`, `default`, `route`
- ufw status | 방화벽 상태 | `verbose`, `numbered`
- ufw status verbose | 상세 상태와 기본 정책 | 옵션은 `verbose` 자체가 옵션
- ufw enable | 방화벽 켜기 | 옵션 없음 (원격 접속 중이면 SSH 허용 먼저 필요)
- ufw disable | 방화벽 끄기 | 옵션 없음
- ufw allow | 허용 규칙 추가 | `22/tcp`, `OpenSSH`, `from 192.168.0.0/24`, `to any port 80 proto tcp`
- ufw deny | 차단 규칙 추가 | `from IP`, `port N`
- ufw reject | 거부 응답 규칙 | `from`, `port`
- ufw limit | 짧은 시간 반복 접속 제한 | `ssh` 기본 사용 예
- ufw delete | 규칙 삭제 | 규칙 번호(`numbered` 기준) 또는 규칙 문자열
- ufw reset | 모든 규칙 초기화 | 확인 질문에 응답
- ufw app list | 애플리케이션 프로필 목록 | 옵션 없음
- ufw app info | 프로필 상세 | 프로필 이름 인자
- ufw logging | 로그 수준 설정 | `on`, `off`, `low`, `medium`, `high`
- ufw default | 기본 정책 | `deny incoming`, `allow outgoing`, `deny routed`
- ufw route | 전달 규칙 | `allow`, `deny` [미확인]
- ufw show | 규칙 상세 출력 | `raw`, `builtins`, `user` [미확인]
- aa-status | AppArmor 프로필 상태 | 옵션 없음. `apparmor_status` 와 같은 기능 [미확인: 별칭 여부]
- apparmor_status | AppArmor 상태 | 옵션 없음
- aa-enforce | 프로필을 강제 모드로 | 프로필 파일 인자
- aa-complain | 프로필을 경고 모드로 | 프로필 파일 인자
- aa-disable | 프로필 비활성화 | 프로필 파일 인자
- aa-genprof | 새 프로필 생성 대화식 | 프로그램 경로 인자 [미확인: apparmor-utils]
- aa-logprof | 로그로 프로필 보정 | 옵션 거의 없음 [미확인]
- aa-unconfined | 보호 없는 프로세스 목록 | 옵션 없음 [미확인]
- iptables -L | (1-7절 참고)

### 1-9. 디스크·LVM·ext4

- lsblk | 블록 장치 트리 | `-f` 파일시스템, `-o 열`, `-p` 전체 경로, `-d` 디스크만, `-J` JSON
- blkid | UUID·타입 조회 | `-o list`, `UUID=` 필터, `-s` 필드
- fdisk | MBR/GPT 파티션 | `-l` 목록, `-u`, `-h` 도움 (대화식 편집 주의)
- parted | 파티션 편집 | `-l` 목록, `print`, `mkpart`, `resizepart`, `--script`
- gdisk | GPT 편집 | `-l` 목록 [미확인]
- sgdisk | GPT 스크립트 | `-p` 출력, `-n`, `-d`, `-Z` 지우기 [미확인]
- mkfs.ext4 | ext4 파일시스템 생성 | `-L` 라벨, `-m` 예약 비율, `-O` 기능, `-b` 블록 크기, `-t` 종류
- mkfs.xfs | XFS 생성 [미확인: xfsprogs 설치 여부]
- mkfs.vfat | FAT 생성 | `-n` 라벨, `-F` FAT 종류
- mkswap | 스왑 영역 생성 | `-L` 라벨, `-U` UUID
- swapon | 스왑 활성 | `-a` fstab 전체, `-s` 요약, `--show`
- swapoff | 스왑 비활성 | `-a`
- fsck | 파일시스템 검사 | `-y` 자동 수정, `-n` 읽기 전용, `-f` 강제, `-t` 종류 (마운트 상태에서 실행 금지)
- e2fsck | ext2/3/4 검사 | `-f` 강제, `-y`, `-n`, `-p` 자동
- tune2fs | ext 파라미터 조정 | `-l` 정보, `-L` 라벨, `-m` 예약 비율, `-c`/`-i` 점검 주기, `-O` 기능
- resize2fs | ext 크기 조정 | 장치, 크기 인자, `-p` 진행
- mount | 파일시스템 마운트 | `-t` 종류, `-o` 옵션, `-a` fstab, `--bind`, `-o remount`
- umount | 마운트 해제 | `-l` 지연, `-f` 강제, `-R` 재귀
- findmnt | 마운트 목록 | `-t` 종류, `-o` 열, `--verify` (fstab 검사), `-R` 트리
- df | 디스크 여유 공간 | `-h` 사람 읽는 단위, `-T` 파일시스템 종류, `-i` inode, `-x` 제외
- dumpe2fs | ext 메타데이터 | `-h` 헤더만 [미확인]
- debugfs | ext 저수준 디버그 | `-R` 명령, 읽기 전용 권장 [미확인]
- xfs_info | XFS 정보 | 마운트 지점 인자 [미확인]
- e2label | ext 라벨 조회·설정 | 장치, 라벨 인자
- pvs | PV 목록 | `-o 열`, `--units G`, `--noheadings`
- pvcreate | PV 생성 | `--force`, `--setphysicalvolumesize` [미확인]
- pvdisplay | PV 상세 | 장치 인자
- pvremove | PV 제거 | `-f`
- vgs | VG 목록 | `-o 열`, `--units G`
- vgcreate | VG 생성 | `vg이름 장치`, `-s` PE 크기
- vgextend | VG에 PV 추가 | `vg 장치`
- vgdisplay | VG 상세 | VG 이름 인자
- vgchange | VG 활성·비활성 | `-ay` 활성, `-an` 비활성
- vgreduce | VG에서 PV 제거 | `vg 장치`
- lvs | LV 목록 | `-a` 숨김 포함, `-o 열`, `--units`
- lvcreate | LV 생성 | `-L 크기`, `-l 퍼센트`, `-n 이름`, `-i` 스트라이프, `--type`
- lvextend | LV 확장 | `-L +크기`, `-r` 파일시스템도 함께 확장
- lvreduce | LV 축소 (주의) | `-L 크기`, `-r`
- lvdisplay | LV 상세 | LV 경로 인자
- lvremove | LV 삭제 | `-f` 확인 생략
- pvmove | PV 데이터 이동 | 장치 인자
- lvm | LVM 대화식 셸 | 옵션 거의 없음
- mdadm | 소프트웨어 RAID | `--detail`, `--create`, `--assemble`, `--add`, `--fail`, `--examine` [미확인]
- cryptsetup | LUKS 암호화 | `luksFormat`, `open`, `close`, `status`, `luksAddKey` [미확인]
- smartctl | SMART 상태 (smartmontools) | `-a` 전체, `-H` 상태, `-t short` 자체 검사, `-d` 장치 종류 [미확인: 설치 필요]
- hdparm | 디스크 설정·성능 | `-I` 정보, `-t` 읽기 시험, `-T` 캐시 시험 [미확인]
- fstrim | SSD TRIM | `-a` 전체, `-v` 상세
- losetup | 루프 장치 | `-a` 목록, `-f` 빈 장치, `-d` 해제, `-P` 파티션 인식
- partprobe | 커널에 파티션 다시 읽기 | 장치 인자
- growpart | 파티션 확장 (cloud-guest-utils) | `장치 파티션번호` [미확인: 설치 여부]
- wipefs | 파일시스템 시그니처 조회·삭제 | `-a` 전체 삭제 (주의), `-n` 시험
- sync | 버퍼를 디스크에 기록 | 옵션 거의 없음

### 1-10. 압축·백업

- tar | 아카이브 생성·풀기 | `-c` 생성, `-x` 풀기, `-t` 목록, `-z` gzip, `-J` xz, `--zstd`, `-f` 파일, `-C` 경로, `-v`, `--exclude`, `-p`
- gzip | gzip 압축 | `-d` 해제, `-k` 원본 유지, `-9` 최고 압축, `-l` 정보, `-c` 표준 출력
- gunzip | gzip 해제 | `-k`, `-c`
- zcat | gzip 내용 출력 | 파일 인자
- bzip2 | bzip2 압축 | `-d`, `-k`, `-9`
- xz | xz 압축 | `-d`, `-k`, `-T` 스레드, `-9`, `-l`
- zstd | zstd 압축 | `-d`, `-k`, `-19`, `-T0` (기본 설치 여부 [미확인])
- zip | zip 생성 | `-r` 재귀, `-e` 암호, `-x` 제외, `-q` 조용히
- unzip | zip 해제 | `-l` 목록, `-d` 경로, `-o` 덮어쓰기, `-x` 제외 [미확인: 기본 설치 여부]
- 7z | 7-Zip 호환 (p7zip-full) | `x`, `a`, `l`, `-p` 암호 [미확인: 설치 필요]
- cpio | 아카이브 처리 | `-i` 풀기, `-o` 만들기, `-t` 목록, `-d` 디렉터리 생성 [미확인]
- rsync | (1-1절 참고) 백업용 `--link-dest`, `--delete`, `-n`
- dd | (1-1절 참고) 디스크 이미지 `bs=4M status=progress`
- gpg | 암호화·서명 | `-c` 대칭, `-e` 공개키 암호화, `-d` 복호화, `--gen-key`, `-o` 출력
- sha256sum | (1-2절 참고) 백업 무결성 확인

### 1-11. 쉘 내장 (bash 기준)

- cd | 디렉터리 변경 | `-` 이전, `-P` 실제 경로, `-L` 링크 경로
- pwd | 현재 경로 | `-P`, `-L`
- echo | 문자열 출력 | `-n`, `-e`, `-E`
- printf | 형식 출력 | `-v 변수`, `%s %d %q`, `\n`
- read | 입력 읽기 | `-r` 역슬래시 보존, `-p 프롬프트`, `-s` 숨김, `-t 초`, `-a` 배열
- export | 환경변수 내보내기 | `-n` 해제, `-p` 목록, `NAME=값`
- unset | 변수·함수 제거 | `-v` 변수, `-f` 함수
- set | 쉘 옵션 설정 | `-e` 오류 시 종료, `-u` 미정의 변수 오류, `-x` 추적, `-o pipefail`, `--`
- shopt | bash 세부 옵션 | `-s` 켜기, `-u` 끄기, `-p` 목록, `nullglob`, `globstar`
- alias | 별칭 정의 | 인자 없이 목록, `NAME='명령'`
- unalias | 별칭 제거 | `-a` 전부
- history | 명령 기록 | `N` 최근 N개, `-c` 지우기, `-d N` 삭제, `-a` 추가
- command | 함수·별칭 무시하고 실행 | `-v` 위치 확인, `-V` 상세, `-p` 기본 경로
- builtin | 내장 명령 강제 실행 | 명령 이름 인자
- source | 파일을 현재 쉘에서 실행 | `. 파일` 과 같음, 인자 전달
- exit | 쉘 종료 | 종료 코드 인자
- return | 함수 반환 | 종료 코드 인자
- test | 조건 검사 (`[`) | `-f` 파일, `-d` 디렉터리, `-e` 존재, `-z` 빈 문자열, `-n` 비어있지 않음, `-eq`/`-lt` 숫자 비교
- [[ | 확장 조건 검사 | `=~` 정규식, `==` 패턴, `&&`, `||`
- true | 성공 종료 | 옵션 없음
- false | 실패 종료 | 옵션 없음
- eval | 문자열을 명령으로 실행 | 인자 연결 실행 (주의: 입력 검증 필요)
- exec | 현재 프로세스를 다른 명령으로 교체 | `-a 이름`, `-c` 환경 비움, `-l` 로그인 셸
- trap | 신호·종료 시 동작 지정 | `trap '명령' EXIT`, `-p` 목록, `INT`/`TERM`
- wait | 백그라운드 작업 기다리기 | `-n` 하나만, `%번호` 또는 PID
- jobs | (1-4절 참고)
- umask | (1-3절 참고) `umask -S`
- ulimit | (1-4절 참고) `ulimit -a`
- hash | 명령 경로 캐시 | `-r` 비우기, `-l` 목록 [미확인: 옵션 확인 필요]
- let | 산술 계산 | `let "x=1+2"`
- declare | 변수 속성 지정 | `-a` 배열, `-A` 연관 배열, `-i` 정수, `-r` 읽기 전용, `-x` 내보내기, `-p`
- local | 함수 안 지역 변수 | `-r`, `-i`
- readonly | 읽기 전용 변수 | `-p` 목록, `-f` 함수
- getopts | 옵션 파싱 | `"ab:"` 형식 문자열, `OPTARG`, `OPTIND`
- times | 쉘과 자식 프로세스 누적 시간 | 옵션 없음
- help | 내장 명령 도움말 | `-d` 설명, `-s` 요약, `-m` man 형식
- complete | 자동완성 등록 | `-F 함수`, `-W 단어 목록`, `-p` 목록 [미확인]
- bind | 키 바인딩 | `-P` 목록, `-f` 파일, `-x` 키→명령 [미확인]
- pushd | 디렉터리 스택에 넣고 이동 | `+N`, `-n`
- popd | 디렉터리 스택에서 꺼내 이동 | `+N`, `-n`
- dirs | 디렉터리 스택 출력 | `-v` 번호, `-p` 한 줄씩, `-c` 지우기
- type | (1-1절 참고)
- logout | 로그인 셸 종료 | 옵션 없음 [미확인]
- disown | 작업을 쉘 목록에서 제외 | `-h` 신호 무시, `-a`, `-r` [미확인]
- suspend | 쉘 일시 정지 | `-f` 강제 [미확인]
- enable | 내장 명령 켜고 끄기 | `-n` 끄기, `-f` 외부 로드 [미확인]

### 1-12. 기타 (Ubuntu 고유 및 시스템 공통)

- lsb_release | 배포판 정보 (Ubuntu 제공) | `-a` 전체, `-d` 설명, `-r` 버전, `-c` 코드명, `-i` 배포판 ID, `-s` 값만
- add-apt-repository | PPA 등 저장소 추가 | `-y` 확인 생략, `-r` 제거, `ppa:소유자/이름`, `-n` 목록 갱신 생략 [미확인: software-properties-common 필요]
- ubuntu-drivers | (1-5절 참고)
- ubuntu-bug | 버그 보고 도우미 (서버 기본 미설치 가능) | 패키지 이름 인자 [미확인]
- pro | Ubuntu Pro 관리 (구 ubuntu-advantage) | `status`, `attach 토큰`, `detach`, `enable esm-infra`, `enable livepatch`, `security-status` [미확인: 26.04 명칭 변경 여부는 확인하지 않음]
- ubuntu-advantage | 구 명령 이름 (pro 로 대체) [미확인]
- ubuntu-security-status | 보안 상태 요약 (Ubuntu Pro 연계) [미확인]
- update-motd | 로그인 안내 메시지 갱신 (`/etc/update-motd.d/`) | 옵션 거의 없음 [미확인]
- landscape-sysinfo | 시스템 정보 요약 (Landscape 연계) | 옵션 없음 [미확인]
- needrestart | 재시작이 필요한 서비스 표시 | `-r a` 자동 재시작, `-r l` 목록, `-b` 비대화식 [미확인]
- update-alternatives | 기본 프로그램 선택 | `--display 이름`, `--config 이름`, `--set 이름 경로`, `--list`
- command-not-found | 설치되지 않은 명령 안내 (bash 연계) | `command-not-found 명령` [미확인]
- apport-cli | 크래시 보고 | `--list`, `-f` [미확인: 서버 기본 설치 여부]
- cloud-init | 클라우드 초기화 상태 | `status`, `status --long`, `query`, `clean`, `analyze` [미확인]
- locale | (1-4절 참고)
- dpkg-reconfigure | (1-5절 참고)
- sudo -l | (1-3절 참고)
- service | System V 호환 서비스 명령 (systemctl 래퍼) | `service 이름 status`, `--status-all` [미확인]
- last | (1-3절 참고)
- uptime | (1-4절 참고)
- ufw | (1-8절 참고)
- timeout | (1-4절 참고)
- sensors | 온도 센서 (lm-sensors) | `-s` 자동 감지 후 설정, 옵션 거의 없음 [미확인: 설치 필요]
- nproc | 사용 가능한 CPU 수 | `--all` 전체, `--ignore N`
- stdbuf | 표준 입출력 버퍼 조정 | `-oL` 줄 단위 [미확인]
- tput | 터미널 기능 조회 | `cols`, `lines`, `setaf 번호`, `clear`
- stty | 터미널 설정 | `-a` 전체, `sane`, `-echo` 입력 숨김, `rows N`
- reset | 터미널 초기화 | 옵션 거의 없음
- script | 세션 기록 | `-a` 추가, `-q` 조용히, `-c 명령`, 파일 인자
- screen | 터미널 다중화 (기본 미설치) | `-S 이름`, `-ls`, `-r`, `-d` [미확인]
- tmux | 터미널 다중화 (기본 미설치) | `new -s`, `attach -t`, `ls`, `kill-session` [미확인]
- ncdu | 디스크 사용량 대화형 (기본 미설치) | `-x` 같은 파일시스템, `-o 파일` [미확인]
- logrotate | 로그 회전 | `-d` 시험, `-f` 강제, `-v`, 설정 파일 인자
- crontab | 예약 작업 편집 | `-e` 편집, `-l` 목록, `-r` 삭제, `-u 사용자`
- at | 일회성 예약 실행 | `-l` 목록, `-r` 삭제, `-f 파일`, `시간` 인자 [미확인: 기본 설치 여부]
- hwclock | 하드웨어 시계 | `--show`, `--systohc`, `--hctosys` [미확인]
- ntpq | NTP 상태 (Ubuntu 24.04 기본은 chrony 또는 systemd 기반) | `-p` 피어 목록 [미확인]
- chronyc | chrony 상태 (26.04 신규 설치 기본 시각 동기화) | `sources`, `tracking`, `sourcestats`, `makestep` [확인: 26.04 summary 에서 chrony 가 systemd-timesyncd 를 대체한다고 언급]
- timedatectl | (1-4절 참고)
- sysstat 계열 (sar 등) | (1-4절 참고)
- ldconfig | 공유 라이브러리 캐시 갱신 | `-p` 목록, `-v` 상세
- ldd | 바이너리 의존 라이브러리 | `-v` 버전, `-r` 재배치 [미확인]
- file | (1-1절 참고)
- sudo-rs | 26.04 기본 sudo 구현체 (명령 이름은 sudo) | 옵션은 sudo 와 같음 [확인: 26.04 summary, 25.10 기본 변경]
- pkgcli | 26.04 에서 pkcon 대체 (패키지 관리 GUI 백엔드) [확인: 26.04 summary]

## 2. 자주 쓰는 30개 명령 출력 예시

주의: 아래 예시는 출력 형식을 보여주기 위한 자리표시(`<...>`)가 들어간 형태다. 실제 값은 설치 환경마다 다르다. 출처 URL로 실제 출력을 확인한 것은 없으므로 모든 예시는 `[미확인]`이다. 실제 값이 필요하면 Ubuntu 24.04 VM에서 명령을 직접 실행해 채운다.

### 2-1. 시스템 정보

```text
$ cat /etc/os-release                    [미확인: 형식 예시]
PRETTY_NAME="Ubuntu 24.04.x LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.x LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
```

```text
$ lsb_release -a                         [미확인: 형식 예시]
No LSB modules are available.
Distributor ID: Ubuntu
Description:    Ubuntu 24.04.x LTS
Release:        24.04
Codename:       noble
```

```text
$ uname -a                               [미확인: 형식 예시]
Linux <호스트명> 6.8.0-xx-generic #xx-Ubuntu SMP ... x86_64 x86_64 x86_64 GNU/Linux
```

```text
$ id                                     [미확인: 형식 예시]
uid=1000(<사용자>) gid=1000(<사용자>) groups=1000(<사용자>),27(sudo)
```

```text
$ groups                                 [미확인: 형식 예시]
<사용자> adm cdrom sudo dip plugdev
```

```text
$ lscpu                                  [미확인: 형식 예시, 일부 줄만]
Architecture:            x86_64
CPU(s):                  <N>
Model name:              <CPU 모델>
Thread(s) per core:      <N>
```

```text
$ hostnamectl                            [미확인: 형식 예시]
 Static hostname: <호스트명>
       Icon name: computer-vm
Operating System: Ubuntu 24.04.x LTS
          Kernel: Linux 6.8.0-xx-generic
    Architecture: x86-64
```

### 2-2. 패키지

```text
$ apt update                             [미확인: 형식 예시]
Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease
Get:2 ... 
Reading package lists... Done
Building dependency tree... Done
N packages can be upgraded. Run 'apt list --upgradable' to see them.
```

```text
$ apt list --upgradable                  [미확인: 형식 예시]
Listing... Done
<패키지>/noble-updates <새 버전> amd64 [upgradable from: <이전 버전>]
```

```text
$ apt install <패키지>                   [미확인: 형식 예시, 줄 일부 생략]
Reading package lists... Done
The following NEW packages will be installed:
  <패키지>
0 upgraded, 1 newly installed, 0 to remove and N not upgraded.
```

```text
$ apt search <검색어>                    [미확인: 형식 예시]
<패키지>/noble <버전> amd64
  <짧은 설명>
```

```text
$ apt show <패키지>                      [미확인: 형식 예시]
Package: <패키지>
Version: <버전>
Priority: optional
Section: <분류>
Depends: <의존 패키지 목록>
Description: <설명>
```

```text
$ dpkg -l | head -n 6                    [미확인: 형식 예시]
Desired=Unknown/Install/Remove/Purge/Hold
| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend
|/ Name                 Version          Architecture Description
+++-====================-================-============-=================
ii  <패키지>             <버전>           amd64        <설명>
```

```text
$ snap list                              [미확인: 형식 예시]
Name     Version   Rev   Tracking       Publisher   Notes
core22   <버전>    <리비전>  latest/stable  canonical✓  base
snapd    <버전>    <리비전>  latest/stable  canonical✓  snapd
```

### 2-3. 서비스·로그

```text
$ systemctl status <서비스>.service      [미확인: 형식 예시]
● <서비스>.service - <설명>
     Loaded: loaded (/usr/lib/systemd/system/<서비스>.service; enabled; preset: enabled)
     Active: active (running) since <요일 날짜 시각>; <경과>
   Main PID: <PID>
      Tasks: <N>
     Memory: <크기>
```

```text
$ journalctl -u <서비스>.service -n 5 --no-pager   [미확인: 형식 예시]
<월 일 시:분:초> <호스트명> <프로세스>[PID]: <메시지>
```

### 2-4. 네트워크

```text
$ ip a                                   [미확인: 형식 예시]
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 ...
    inet 127.0.0.1/8 scope host lo
2: <인터페이스>: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 ...
    inet <IP>/<프리픽스> ... scope global <인터페이스>
```

```text
$ ss -tlnp                               [미확인: 형식 예시]
State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      4096   127.0.0.54:53       0.0.0.0:*     users:(("systemd-resolve",pid=<PID>,fd=<FD>))
LISTEN 0      128    0.0.0.0:22          0.0.0.0:*     users:(("sshd",pid=<PID>,fd=<FD>))
```

```text
$ netplan get                            [미확인: 형식 예시]
network:
  ethernets:
    <인터페이스>:
      dhcp4: true
  version: 2
```

### 2-5. 방화벽

```text
$ sudo ufw status verbose                [미확인: 형식 예시]
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere
22/tcp (v6)                ALLOW IN    Anywhere (v6)
```

### 2-6. 디스크·메모리

```text
$ df -hT                                 [미확인: 형식 예시]
Filesystem     Type   Size  Used Avail Use% Mounted on
/dev/<장치>    ext4    <크기> <사용> <여유> <N>% /
tmpfs          tmpfs  <크기> <사용> <여유> <N>% /run
```

```text
$ free -h                                [미확인: 형식 예시]
               total        used        free      shared  buff/cache   available
Mem:           <크기>       <사용>       <여유>    <공유>     <캐시>       <가용>
Swap:          <크기>       <사용>       <여유>
```

## 3. Rocky Linux 9 과 구분되는 점

| 항목 | Ubuntu Server 24.04 | Rocky Linux 9 | 상태 |
|---|---|---|---|
| sudo 권한 | 설치 시 만든 첫 사용자가 `sudo` 그룹에 속해 sudo 사용 | `wheel` 그룹 기반 | Ubuntu: [미확인] / Rocky: [미확인] |
| sudo 구현 | 26.04 부터 sudo-rs 가 기본. 원본 sudo 는 sudo.ws 로 제공 | sudo.ws 기본 | 26.04: [확인] (summary 페이지) |
| root 로그인 | 기본 잠금 (root 비밀번호 로그인 비활성) | root 계정 활성 상태로 설치 | 둘 다 [미확인] (공식 페이지 본문 접근 실패) |
| 프롬프트 | `user@host:~$` | `[user@host ~]$` | [미확인] |
| 패키지 관리자 | apt, dpkg, snap | dnf, rpm, (Flatpak 등) | [미확인] |
| 방화벽 | ufw (iptables/nftables 위) | firewalld | [미확인] |
| 네트워크 설정 | netplan (YAML, 백엔드 networkd 또는 NetworkManager) | NetworkManager, nmcli | [미확인] |
| 보안 모듈 | AppArmor | SELinux | [미확인] |
| 배포판 정보 | lsb_release, /etc/os-release | /etc/os-release | Ubuntu 쪽 lsb_release [미확인] |
| 시각 동기화 | 26.04 신규 설치에서 chrony 가 systemd-timesyncd 대체 | chrony | 26.04: [확인] |
| 코어유틸 | 26.04 에서 rust-coreutils 가 기본. GNU 판은 `gnu` 접두어 (예: gnuls) | GNU coreutils | 26.04: [확인] |
| apt 버전 | 26.04 에서 apt 3.1 (24.04 는 2.7) | 해당 없음 | 26.04: [확인] |
| 키 관리 | 26.04 에서 apt-key 제거 | 해당 없음 | 26.04: [확인] |
| systemd 버전 | 26.04 에서 259 (24.04 는 255) | systemd 252 계열 [미확인] | 26.04: [확인] |
| netplan 버전 | 26.04 에서 1.2 (1.0 에서 업데이트) | 해당 없음 | 26.04: [확인] |
| 패키지 관리 GUI 백엔드 | 26.04 에서 pkcon 제거, pkgcli 로 대체 | 해당 없음 | 26.04: [확인] |
| SSH | 26.04 에서 OpenSSH 10.2p1 (DSA 제거) | OpenSSH 8.x 계열 [미확인] | 26.04: [확인] |

## 4. 구현 시 주의

- 본 문서의 옵션 목록은 대부분 `[미확인]`이다. 시뮬레이터에 옵션을 넣기 전에 Ubuntu 24.04 의 man 페이지(manpages.ubuntu.com/manpages/noble/)에서 각 명령을 대조해야 한다.
- 26.04 기준으로는 coreutils 와 apt 의 출력 형식이 바뀔 수 있다. 시뮬레이터가 24.04 와 26.04 중 하나를 고정할지 먼저 정해야 한다.
- 사용자 관리·방화벽 페이지 본문은 로그인 리다이렉트로 열리지 않았다. 해당 항목은 공식 문서를 직접 열어 확인해야 한다.
