# vi 편집기 OS별 조사 (B)

조사일 2026-12-16. 표기: [확인] 웹 문서에서 직접 확인, [일반] 웹에서 못 찾아 일반 지식으로 적음(구현 시 재검증), (미확인) 근거 없음.
실제 서버에서 `vi --version` 등을 돌린 원문은 구하지 못했다. 웹으로 확인한 범위와 아닌 범위를 구분해 적는다.

## 0. 요약 (구현에 영향이 큰 결론)

| OS | `vi`의 실체 | 계열 |
|---|---|---|
| Rocky 9 | vim-minimal 패키지의 `/usr/bin/vi` (vim 8.2.2637 계열 소형 빌드). `vim`은 vim-enhanced를 따로 깔아야 함 | vim |
| Ubuntu 24.04 | vim-tiny 패키지(2:9.1.0016-1ubuntu7.x)의 `vi`. 기본 compatible 모드 | vim(소형, vi 호환) |
| AIX 7.3 | IBM 전통 vi (ex 기반, BSD 계보). vim 아님 | 전통 vi |
| Solaris 11.4 | `/usr/bin/vi` + `/usr/xpg4|6|7/bin/vi`. ex 기반 전통 vi. vim은 별도 패키지 `editor/vim` | 전통 vi |
| HP-UX 11i v3 | 전통 vi(ex 기반, UC Berkeley 계보). vim 없음(미확인: 기본 설치 여부) | 전통 vi |

시뮬레이터 구현 관점: vim형 2종(Rocky, Ubuntu)과 전통 vi형 3종(AIX, HP-UX, Solaris)으로 나누고, 메시지·undo·showmode를 계열별로 갈라야 한다.

## 1. OS별 vi의 실체

### Rocky Linux 9
- vim-minimal 패키지가 `vi, view, ex, rvi, rview` 명령을 제공한다. 온라인 도움말(`:help`)은 vim-common이 깔려 있어야 나온다. [확인] https://yum.oracle.com/repowatch/oraclelinux9.x86_64/ol9_baseos_latest/b73ffc0db47401152934f9b99208342feaa61640d1ba6ba6e8cbd657f0bcaf50 (RHEL9 동일 패키지 설명, Oracle Linux 9 페이지)
- 버전: vim-minimal 8.2.2637 빌드가 Rocky 9 미러에 있다. [확인] https://mirror.seas.harvard.edu/rocky/9/BaseOS/x86_64/os/Packages/v/ , 보안 패치로 빌드 번호만 올라간다 (RHSA https://access.redhat.com/errata/RHSA-2025:7440 ).
- `vim`/`/usr/bin/vim` 명령은 vim-enhanced 패키지에 있다. 최소 설치에서는 `vi`만 답하고 `vim`은 `bash: vim: command not found`. [확인 일부] https://computingforgeeks.com/?p=194268 , 정확한 에러 문구는 [일반].
- vim-enhanced 설치 시 `/etc/profile.d/vim.sh`가 `alias vi=vim`(및 vim-enhanced 쪽 alias)을 로그인 셸에 넣는 것으로 알려져 있다 [일반]. Fedora 버그 기록에서 "vi 별칭은 셸을 다시 읽어야 하고 sudo 아래에서는 안 먹는다"는 점이 확인된다. https://bugzilla.redhat.com/show_bug.cgi?id=2439657 (Fedora 42 이후 변경 이야기이며 RHEL/Rocky 9는 해당 여부 미확인)
- 과거(Fedora 42 이전) `/usr/bin/vi`는 vim이 있으면 vim을 실행하는 셸 스크립트였고, 이후 "sudo NOEXEC 때문에 vi는 실제 바이너리여야 한다"는 이유로 바뀌었다. Rocky 9의 `/usr/bin/vi`가 바이너리인지 스크립트인지는 (미확인).
- Rocky 문서: vim-minimal은 컨테이너/클라우드 이미지에 들어가는 축소판. `dnf swap vim-minimal vim` 또는 `dnf install --allowerasing vim`으로 교체. https://docs.rockylinux.org/gemstones/dnf-swap

### Ubuntu 24.04
- 기본 설치 에디터는 vim-tiny. 설명 문구 "Vi IMproved - enhanced vi editor - compact version", 버전 2:9.1.0016-1ubuntu7.x. [확인] https://packages.ubuntu.com/noble/vim-tiny
- 관리자(Micah Cowan) 답변: 기본 `vi`는 전통 방식 vi이며 showmode 기본 꺼짐. 모드 표시를 원하면 `.vimrc`에 `set showmode`, 또는 `update-alternatives`로 vim.full(vim.basic)을 vi로 지정. [확인] https://bugs.launchpad.net/ubuntu/+source/vim/+bug/118817
- vim-tiny는 compatible 모드로 돌도록 한다. vim-tiny는 바이너리를 `vi` 이름으로만 설치한다(`vim`은 없음). `~/.vimrc`가 생기면 incompatible로 바뀐다. [확인] https://bugs.launchpad.net/ubuntu/+source/vim/+bug/491615/comments/13
- insert 모드에서 방향키가 A/B/C/D로 찍힌다(`/etc/vim/vimrc.tiny`가 compatible 설정). `set nocp`로 해결. 2025년 Ubuntu 버그 #2107647이 `set compatible` 제거를 제안(24.04에 반영됐는지 미확인). [확인] https://bugs.launchpad.net/ubuntu/+source/vim/+bug/491615 , https://www.cyberciti.biz/faq/howto-fix-vim-up-down-keys-inserting-a-b-c-d-character-on-remote-ssh-session/ (접속 403, 검색 요약으로만 확인)
- `vim.tiny` / `vim.basic`: vim-tiny는 `/usr/bin/vim.tiny`, vim 패키지는 `/usr/bin/vim.basic`, 이를 `/etc/alternatives/vi`, `vim`이 가리킴 [일반]. 기본 상태에서 `which vim`은 없음(vim.tiny만 존재) [일반].
- "vi: not compatible" 문구는 어디서도 확인하지 못함 (미확인). 흔한 메시지는 아래 vim `:version`의 "-compatible 관련 설명"이 아니라 `E319`류가 아님. 구현에 쓰지 말 것.
- `update-alternatives --config vi`의 선택 목록 예: `/usr/bin/vim.tiny`, `/usr/bin/vim.basic` [일반].
- 2:9.1.0016은 Vim 9.1 패치 16 기준. `:version` 첫 줄은 `VIM - Vi IMproved 9.1 (2023 Jan 02, compiled ...)`, 그 아래 `Small version without GUI.  Features included (+) or not (-):` 형식 [일반 + 아래 확인 한계 참조].

### AIX 7.3
- `vi`는 "ex 편집기 기반 전체 화면 편집기". 구문: `{ vi | vedit } [-l] [-R] [-t Tag] [-v] [-w Number] [-y Number] [-r [File]] [{ + | -c } Subcommand] [File ...]`. [확인] https://www.ibm.com/docs/en/aix/7.3?topic=v-vi-command , https://www.ibm.com/docs/ssw_aix_72/v_commands/vi.html
- 지원 옵션 [확인]: `-c Subcommand`(편집 전 ex 명령, `+`와 동시 사용 불가), `-l`(LISP), `-r [File]`(복구, 파일 없으면 저장된 파일 목록), `-R`(readonly), `-t Tag`(ctags 필요), `-w Number`, `-y Number`(기본 최대 1,048,560행).
- 관련 명령: `vedit`(초보자용: report=1, showmode, novice), `ex`(vi에서 `Q`), `tvi`(`/etc/.exrc`만 읽음), `ctags`. `view`는 이 페이지에 안 나옴(AIX에 view 존재 여부 미확인, 일반적으로 vi의 링크로 존재 [일반]).
- 버전 표기: IBM 문서에 vi 버전 번호 출력 방법 없음. `vi --version`은 지원하지 않는 것으로 추정 [일반] (미확인). 에러 형태는 (미확인).
- ksh `set -o vi`는 명령행 편집용으로 입력 모드/제어 모드(Esc)가 있고 `viraw` 옵션이 있다. [확인] https://www.ibm.com/docs/ssw_aix_72/osmanagement/korn_shell_vi_editing_mode.html
- 모드: 명령 모드, 텍스트 입력 모드(a i o c s R로 진입, Esc로 복귀), 마지막 줄 모드(`: / ? ! !!`). [확인 IBM vi 페이지]
- 옵션 기본값 [확인]: report 5, terse off, showmode off, prompt on, warn on.
- 라이선스 등 구현 계열(ex-vi/nvi 계열 IBM 독자 구현)은 (미확인).

### Solaris 11.4
- `vi(1)` 구문 [확인] https://docs.oracle.com/cd/E88353_01/html/E37839/vi-1.html : `/usr/xpg4/bin/vi [-|-s] [-l] [-L] [-R] [-r [filename]] [-S] [-t tag] [-v] [-V] [-wn] [+command | -c command] filename...` (`/usr/xpg6/bin/vi`, `/usr/xpg7/bin/vi` 동일).
- 옵션 [확인]: `-`/`-s`(대화형 출력 억제), `-l`, `-L`(크래시 후 저장된 파일 목록), `-r filename`, `-R`, `-S`, `-t tag`, `-v`, `-V`(ex 명령이 stdin이면 stderr로 에코), `-wn`, `+command`/`-c command`. 참고: `-t`와 `-c`를 같이 주면 `-t`를 먼저 처리(Oracle 페이지 요약).
- See Also: Intro(1), ctags(1), ed(1), ex(1). 이 페이지는 `view`, `vedit`, `edit`를 따로 안 다룸. 이전 릴리스 페이지(E54763)에는 `/usr/sunos/bin/{vi,view,vedit}`, `/usr/bin/vedit`, `/usr/xpg4|6/bin/{view,vedit}`가 있고 view는 "readonly 플래그 설정", vedit는 "report=1, showmode와 novice 설정, magic 끔"이라고 적혀 있다. [확인] https://docs.oracle.com/cd/E86824_01/html/E54763/vi-1.html (Solaris 11.3 문서 추정, 11.4 동일 여부는 (미확인))
- vim은 별도 패키지 `editor/vim`(man 페이지에 vim(1), evim(1), vimdiff(1), vimtutor(1)). 기본 설치 여부와 `/usr/bin/vim` 경로는 (미확인). [확인] https://docs.oracle.com/cd/E56342_01/html/E54074/vim-1.html (SunOS 5.11, 2006 Apr 11자 man) , Oracle 11.4 목차에 vim(1), vimdiff(1), vimtutor(1), evim(1)이 있음 https://docs.oracle.com/cd/E88353_01/html/E37839/vim-1.html
- Solaris Express 문서: "VIM은 /usr/bin/vi의 System V vi보다 기능이 많다". https://docs.oracle.com/cd/E19082-01/820-0724/ggdsc/index.html (검색 결과 문장)

### HP-UX 11i v3
- 11i v3 man vi 구문(2007년 2월 미러): `vi [-] [-l] [-r] [-R] [-t tag] [-v] [-V] [-w size] [-x] [-C] [+command] [file]...`. `-c`는 기본 구문에 없고 XPG4 구문에 `vi [-rR] [-c command] [-t tag] [-w size] [file ...]`이 있다(11i v2 미러 기준). [확인] https://www.unix.com/man-page/hpux/1/VI/ , https://nixdoc.net/man-pages/HP-UX/man1/vi.1.html (검색 결과 요약) . 11i v3에서 `-c` 지원 여부 (미확인).
- 이 man 페이지는 vi/view/vedit 세 가지 "personality"를 함께 설명한다. view는 readonly, vedit는 초보자용 (report=1, nomagic, novice, showmode). `-x` 암호화(키 입력 요구), `-C`도 존재. [확인] https://www.unix.com/man-page/hpux/1/VI/ 및 https://typewritten.org/Manual/HP/HP-UX/6.00/man1/vi.html
- 구현 계열: UC Berkeley 개발 + Toshiba 16비트 확장. "showmode" 옵션은 이 man에 언급 없음. [확인] 위 페이지. 상태줄 형식·버전 표기는 (미확인).
- 터미널 인식 실패 시 "I don't know what kind of terminal you are on - all I have is 'xxx'." 후 open 모드 `[open mode]`. [확인 일부] https://community.hpe.com/t5/operating-system-hp-ux/term-problem/m-p/5068714

## 2. 버전/도움말 출력 원문

웹에서 실제 출력 원문을 구하지 못했다. 아래는 구조 설명이다.

- `vim --version` / `:version` (vim 계열): 첫 줄 `VIM - Vi IMproved <ver> (<date>, compiled <date>)`, 이어서 `Included patches: 1-NNN`, `Modified by <...>`, `Compiled by <...>`, 그 다음 `Small version without GUI.  Features included (+) or not (-):`(vim-tiny / vim-minimal 소형 빌드) 또는 `Huge version without GUI.` (vim-enhanced). 이어서 `+acl`, `-syntax` 같은 기능 목록, `system vimrc file: "$VIM/vimrc"` 등. 기능 목록 규칙은 `+`는 포함, `-`는 제외. [확인 규칙만] https://vimhelp.org/various.txt.html . 실제 문구와 기능 목록은 [일반]/(미확인). 구현 시 문구를 근사값으로 쓰되 "시뮬레이션" 허용 범위를 사용자와 정할 것.
- `vim --version`에서 소형 빌드는 기본적으로 `-syntax` `-eval` 등 `-`가 많다 [일반] (정확한 목록 미확인).
- `vi --version` (vim 계열): vim과 같은 출력. 호환 모드는 `-C`/`compatible`로 별도.
- 전통 vi(AIX, Solaris, HP-UX): `vi --version`, `vi -V`는 vim 방식이 아니다. Solaris `-V`는 "ex 명령을 stdin에서 읽을 때 stderr로 에코하는 verbose"이며(위 확인), AIX는 `-V` 옵션이 문서에 없다. `--version`을 주면 "Usage: vi [-eIlRrsv] ..." 류의 오류 또는 파일 이름으로 해석되는 동작일 것으로 보이나 (미확인).
- `:help` (전통 vi): 도움말 없음. 전통 vi는 `:help` 명령이 없고 "Not an editor command: help" 형태의 에러. 문구 (미확인). Vim은 vim-common(Rocky) 설치 없으면 `E149: Sorry, no help for help.txt`, Ubuntu vim-tiny는 소형 빌드라 help 없음 [일반].
- Ctrl-G 상태줄:
  - 전통 vi 예: `"practice" line 3 of 6 --50%--`. [확인] https://www.oreilly.com/library/view/learning-the-vi/9780596529833/ch03s04.html (구현마다 [Modified]나 열 번호가 붙을 수 있다고 O'Reilly가 명시)
  - AIX는 현재 파일 이름, 현재 줄, 전체 줄 수, 백분율을 표시. [확인] https://www.ibm.com/docs/en/aix/7.3?topic=v-vi-command
  - Vim: `"file" 12 lines --25%--` 또는 modified면 `"file" [Modified] 12 lines --25%--` [일반]. 사용자가 제시한 `"file" [Modified] line 3 of 10 --30%--`은 nvi/전통 vi 계열 형식과 비슷하나 AIX/Solaris/HP-UX 원문은 (미확인).

## 3. 전통 vi와 vim의 동작 차이

| 항목 | 전통 vi (AIX/HP-UX/Solaris) | vim (Rocky/Ubuntu) |
|---|---|---|
| 파일 열 때 | 마지막 줄에 `"file" 12 lines, 345 characters` ([확인] IBM: 파일 이름, 줄 수, 문자 수 표시. Oracle 가이드도 같은 요지 https://docs.oracle.com/cd/E19683-01/806-7612/editorvi-4/index.html ) | `"file" 12L, 345B` [일반] |
| 새 파일 | Oracle 가이드: 상태줄에 새 파일임을 표시. 문구 `"file" [New file]` [일반] | `"file" [New]` (vim 8/9) [일반] |
| 읽기 전용 | `"file" [Read only] 12 lines, 345 characters` [일반 + Oracle 요약] | `"file" [readonly] 12L, 345B` [일반] |
| Ctrl-G | `"file" line 3 of 10 --30%--` | `"file" 10 lines --30%--`, modified 시 `[Modified]` [일반] |
| undo | `u` 한 번에 직전 변경만, 다시 `u`하면 redo(토글). `U`는 줄 단위 복원. 다단계 undo 없음 [일반] | 다단계 undo (`u`), `Ctrl-R` redo [일반] |
| `.` 반복 | 직전 변경 명령 반복 | 동일, 일부 명령 차이 [일반] |
| 수정 후 Esc 커서 | 커서가 한 칸 왼쪽으로 이동(양쪽 동일) [일반] | 동일 [일반] |
| insert 모드 방향키 | 지원 안 함. 방향키 이스케이프 시퀀스가 문자열로 입력되거나 입력이 끝남. 터미널 종류에 따라 다름 [일반] | Rocky vim-minimal: /etc/virc가 `set nocompatible`이 아닐 수 있음(미확인). Ubuntu vim-tiny: compatible이라 `A B C D`가 입력됨 [확인 위 Launchpad] |
| Backspace | 입력 시작 지점 이전은 지우지 못함 (insert에서 새로 입력한 글자만) [일반] | Rocky/Ubuntu 기본(`set backspace`)은 설정에 따라 다름 (미확인). vim defaults.vim 적용 시 `backspace=indent,eol,start`는 vim 8.0+ defaults에 포함 [일반] |
| showmode | 기본 꺼짐(AIX [확인], Ubuntu vim-tiny도 off [확인]). `:set showmode` 시 오른쪽 아래에 `INPUT MODE`, `REPLACE MODE` 같은 문구(전통 vi) [일반, Usenet에 "APPEND MODE" 예 https://www.tuhs.org/Usenet/comp.sys.sun/1989-April/011735.html ] | `-- INSERT --`, `-- REPLACE --`, `-- VISUAL --`. Rocky/Ubuntu 기본 표시 여부는 아래 4항 참고 |
| ruler/상태줄 | 기본 없음(`:set ruler`가 있는 구현도 있음) [일반] | Rocky: defaults.vim 적용 시 ruler 켜짐 |
| `:set number` | `:set nu` 지원 | 지원 |
| 쓰기 경고 | `No write since last change (:quit! overrides)` [확인 Oracle 가이드: https://docs.oracle.com/cd/E19683-01/806-7612/editorvi-14762/index.html ] | `E37: No write since last change (add ! to override)` [확인] https://vimhelp.org/message.txt.html |
| 파일 존재 시 `:w file` | `"file" File exists - use "w! file" to overwrite` (nvi 계열) [일반] | `E13: File exists (add ! to override)` [일반] |
| 읽기 전용 쓰기 | `"file" Read-only file, not written; use ! to override` (유사) [일반] | `E45: 'readonly' option is set (add ! to override)` [확인 일부] https://vimhelp.org/message.txt.html |
| 터미널 크기 | `-w N` 창 크기 지정, 저속 회선용. `LINES`/`COLUMNS` 환경변수 사용 [일반] | `LINES/COLUMNS`/termios 따름 [일반] |
| TERM 미설정 | HP-UX: `I don't know what kind of terminal you are on - all I have is 'xxx'.` 후 `[open mode]` [확인] https://community.hpe.com/t5/operating-system-hp-ux/term-problem/m-p/5068714 . AIX: "0602-108 ... 터미널 타입 인식 불가" 형식 메시지(한국어 AIX는 번역됨) [확인 일부 검색 결과] | `E437: terminal capability "cm" required` 등 [일반] |
| "Press ENTER" | `Hit return to continue` [일반] | `Press ENTER or type command to continue` [확인] https://vimhelp.org/message.txt.html |
| 모드 이름(문서) | 명령 모드, 텍스트 입력 모드, 마지막 줄 모드 [확인 IBM] | Normal, Insert, Visual, Command-line |

주의: [일반] 표시된 전통 vi 메시지는 nvi/ex-vi 계열 지식이라 AIX/Solaris/HP-UX 독자 구현 문구와 다를 수 있다. 사용자가 실제 장비의 화면을 확인할 수 있으면 이 표 [일반] 칸을 채울 것.

## 4. 기본 설정 파일

- Vim 공통: `~/.vimrc`가 없으면 `$VIMRUNTIME/defaults.vim`이 로드된다. `skip_defaults_vim`으로 막는다. 시스템 vimrc(`$VIM/vimrc`)는 compatible 모드로 읽힌다. [확인] https://vimhelp.org/starting.txt.html
- defaults.vim이 켜는 항목 [확인] https://raw.githubusercontent.com/vim/vim/master/runtime/defaults.vim (최신 master이므로 8.2 버전과 세부 차이가 있을 수 있음): `nocompatible`, `ttimeout` + `ttimeoutlen=100`, `display=truncate`, `scrolloff=5`, `incsearch`, `nrformats-=octal`, `nolangremap`, `mouse=a`(xterm 계열) 또는 `mouse=nvi`, `syntax on`(색 2개 초과일 때), `filetype plugin indent on`, `map Q gq`, `inoremap <C-U> <C-G>u<C-U>`, 마지막 커서 위치 복원 autocmd. `ruler`, `showcmd`, `wildmenu`, `history=200`, `backspace=indent,eol,start`도 포함되나 이번 조회에서 직접 확인은 못 함(미확인).
- Rocky 9: `/etc/vimrc`(vim-common)가 있고 `set nocompatible` 및 `/etc/vimrc.local` 읽기 등이 CentOS 8/9 소스에 있다. [확인] https://git.centos.org/rpms/vim/raw/c8s/f/SOURCES/vimrc (본문 전체 확인은 못 함). `/etc/virc`는 vim-minimal(vi)용 설정이며 내용은 (미확인). 사용자 `~/.vimrc`가 없으면 defaults.vim이 켜져 syntax/ruler 등이 켜지는지도 vi(소형) 빌드가 eval을 포함하는지에 따라 달라짐 (미확인).
- Ubuntu 24.04: `/etc/vim/vimrc`(vim-common, `source $VIMRUNTIME/defaults.vim` 및 주석 처리된 `syntax on` 등)와 vim-tiny용 `/etc/vim/vimrc.tiny`(`set nocompatible`이 아닌 `set compatible`) [일반+확인 일부]. 파일 내용 원문 조회는 실패 (https://sources.debian.org/ 404).
- 전통 vi: `~/.exrc`, `./.exrc`(`exrc` 옵션), `EXINIT` 환경변수. AIX는 `.profile`에서 EXINIT 설정, `tvi`는 `/etc/.exrc`만 읽음. [확인] IBM. 기본 syntax/색 없음.

## 5. 스왑 파일, 옵션

- Vim 스왑: 이름은 `.file.swp`(앞에 점, 확장자 .swp). 이미 있으면 `.swo`, `.swn`. [확인] https://vimhelp.org/recover.txt.html
- 충돌 시 경고: `E325: ATTENTION` / `Found a swap file by the name "..."` 이후 `(O)pen Read-Only, (E)dit anyway, (R)ecover, (D)elete it, (Q)uit, (A)bort:`. 다른 Vim이 같은 파일을 열고 있으면 `(D)elete it`이 안 나올 수 있다. [확인] https://engineering.purdue.edu/ece264/23sp/resources/vim_swap_warnings , https://neovim.io/doc/user/usr_11/
- 복구: `vim -r file` 또는 `:recover`. `vim -r`만 주면 swap 목록. [확인] https://vimhelp.org/starting.txt.html
- 전통 vi(AIX, Solaris): 편집 중 `/var/tmp`(또는 `/usr/preserve`)에 임시 버퍼를 두고, 비정상 종료 시 메일로 알림 후 `vi -r`로 복구한다 [일반]. `-r`만 쓰면 저장된 파일 목록(AIX [확인]), Solaris는 `-L`이 목록, `-r filename`이 복구 [확인]. 전통 vi는 `.swp` 파일을 쓰지 않는다 [일반].
- 명령행 옵션 지원표:

| 옵션 | vim (Rocky/Ubuntu) | AIX | Solaris | HP-UX |
|---|---|---|---|---|
| `-R` / `view` | O [확인 vim.1] | O [확인] | O [확인] | O [확인] |
| `-r [file]` | O (목록/복구) | O | O (`-L`로 목록) | O |
| `+N file` | O [확인 vimhelp] | O (`+ Subcommand`) | O (`+command`) | O (`+ command`) |
| `+/pat file` | O [확인 vimhelp] | O (`+/pat` 형태로 `+` 뒤 서브명령) | O | O |
| `-c cmd` | O [확인] | O [확인] | O [확인] | 11i v3 미확인 (XPG4 구문에 있음) |
| `-O[N]` (세로 분할) | vim O, vim-tiny는 분할창(+windows) 없을 수 있음 (미확인) | X (미확인) | X (미확인) | X (미확인) |
| `-o[N]` | vim O | X | X | X |
| `-V[N]` | vim: verbose [확인 vim.1] | 문서에 없음 | stdin 에코 verbose [확인] | verbose [확인] |
| `-t tag` | O | O [확인] | O [확인] | O [확인] |
| `-w N` | O(`-w scriptout`로 의미 다름) | O(창 크기) [확인] | O [확인] | O [확인] |
| `-x` (암호화) | `-x` vim O | 문서에 없음 | 문서에 없음 | O [확인] |
| `--version` | O | X (미확인) | X (미확인) | X (미확인) |

## 6. 관련 명령 존재 여부

| 명령 | Rocky 9 | Ubuntu 24.04 | AIX 7.3 | Solaris 11.4 | HP-UX 11i v3 |
|---|---|---|---|---|---|
| vi | O (vim-minimal) | O (vim-tiny) | O | O | O |
| view | O (vim-minimal) [확인] | vim-tiny가 `view` 링크 제공 [일반] | 미확인 | man 구버전에 O [확인 E54763], 11.4 (미확인) | O [확인] |
| ex | O (vim-minimal) [확인] | O [일반] | O [확인] | O [확인 ex(1)] | O [확인] |
| rvi, rview | O (vim-minimal) [확인] | rvim 등은 vim-tiny에 일부 [일반] | X (미확인) | X (미확인) | X (미확인) |
| vedit | X | X | O [확인] | O [확인 E54763] | O [확인] |
| vim | vim-enhanced 필요 [확인] | vim-tiny는 `vim` 없음 [확인], vim 패키지로 설치 [일반] | X [일반] | editor/vim 패키지(기본 설치 미확인) | X (미확인) |
| vimdiff | vim-enhanced [일반] | vim 패키지 [일반] | X | editor/vim 있으면 O [확인 man 목록] | X |
| vimtutor | vim-enhanced [일반] | vim 패키지 [일반] | X | editor/vim 있으면 O [확인 man 목록] | X |
| gvim | X(별도 vim-X11) [일반] | X | X | gvim man 있음 (미확인 설치) | X |
| tvi | X | X | O [확인] | 미확인 | 미확인 |

## 7. 사용자가 자주 겪는 상황과 화면 문구

- 저장 안 하고 `:q`: vim `E37: No write since last change (add ! to override)` [확인 vimhelp message.txt]. 전통 vi `No write since last change (:quit! overrides)` [확인 Oracle].
- `:wq` 권한 거부(root 소유 파일): vim `"file" E212: Can't open file for writing` [확인 vimhelp message.txt]. 읽기 전용 옵션 걸린 경우 `E45: 'readonly' option is set (add ! to override)`.
- `:w !sudo tee %`: Vim이 버퍼를 `tee`에 넘겨 root로 씀. 매핑 `cmap w!! w !sudo tee > /dev/null %`가 유명. 쓰기 후 `W11: Warning: File "x" has changed since editing started` 및 `[O]K, (L)oad File:` 프롬프트가 나올 수 있음 [일반]. 권한은 tee의 umask를 따름. [확인] https://susam.net/vim-sudo-write-trick.html , https://www.baeldung.com/linux/root-vi-vim-save-file . 전통 vi에서도 `:w !sudo tee file`은 ex 명령이라 동작하나 `%` 확장은 `:w !cmd %`에서 구현별 차이가 있음 (미확인).
- 읽기 전용 파일 열기: `view`/`vi -R` 시 vim은 `"file" [readonly]` 표시 [일반], 전통 vi는 `[Read only]` [확인 일부 UNAM vi 가이드 https://redes.fi-b.unam.mx/datos/pdf/libros/VI/appd_01.htm ]. `:w!` 로 덮어쓰기 가능(`-R`은 `:w!`로 덮어쓸 수 있음) [확인] https://vimhelp.org/starting.txt.html .
- 스왑파일 경고: 위 5항 `E325: ATTENTION`.
- 한글/UTF-8: vim은 `fileencodings`, `encoding` 따름(Rocky/Ubuntu의 로케일 UTF-8이면 정상 표시) [일반]. vim-tiny/minimal은 `+multi_byte`가 있는지 (미확인). 전통 vi(AIX/HP-UX/Solaris)는 로케일(`LANG=ko_KR.UTF-8` 등)에 따라 멀티바이트 지원, 한 글자 삭제·커서 이동 단위가 구현마다 다름 (미확인).
- Ctrl-S로 화면 멈춤: 터미널 XOFF(flow control) 때문이며 Vim 버그가 아니다. Ctrl-Q로 풀린다. `stty -ixon` 또는 `stty stop undef`로 해제(해결책은 환경마다 달라 확인 필요). 화면에 별도 문구 없음. [확인] https://groups.google.com/g/vim_dev/c/i_JGd76yCoA/m/3ktYaR1jAQAJ
- insert 모드 방향키가 `A B C D`로 입력됨: Ubuntu vim-tiny의 compatible 모드가 원인. `:set nocp` 또는 `~/.vimrc` 생성으로 해결. [확인] 위 Launchpad
- 에러 코드(vim): E37(미저장 종료), E45(readonly), E212(쓸 수 없음), E32(파일 이름 없음), E492(없는 명령). [확인] https://vimhelp.org/message.txt.html
- Vim `Press ENTER or type command to continue`: 메시지가 화면을 넘길 때. [확인] 위 동일.

## 출처 목록 (조회한 곳)
1. https://www.ibm.com/docs/en/aix/7.3?topic=v-vi-command (AIX 7.3 vi)
2. https://www.ibm.com/docs/ssw_aix_72/v_commands/vi.html (AIX vi 명령)
3. https://www.ibm.com/docs/ssw_aix_72/osmanagement/korn_shell_vi_editing_mode.html (ksh vi)
4. https://docs.oracle.com/cd/E88353_01/html/E37839/vi-1.html (Solaris 11.4 vi(1))
5. https://docs.oracle.com/cd/E88353_01/html/E37839/vim-1.html (Solaris 11.4 vim 목차)
6. https://docs.oracle.com/cd/E86824_01/html/E54763/vi-1.html (Solaris vi/view/vedit)
7. https://docs.oracle.com/cd/E56342_01/html/E54074/vim-1.html (Solaris vim(1))
8. https://docs.oracle.com/cd/E19683-01/806-7612/editorvi-14762/index.html (Solaris Advanced User's Guide)
9. https://docs.oracle.com/cd/E19683-01/806-7612/editorvi-4/index.html (상태줄)
10. https://www.unix.com/man-page/hpux/1/VI/ (HP-UX vi)
11. https://nixdoc.net/man-pages/HP-UX/man1/vi.1.html
12. https://typewritten.org/Manual/HP/HP-UX/6.00/man1/vi.html
13. https://community.hpe.com/t5/operating-system-hp-ux/term-problem/m-p/5068714 (HPE 커뮤니티)
14. https://packages.ubuntu.com/noble/vim-tiny (Ubuntu 패키지)
15. https://manpages.ubuntu.com/manpages/noble/man1/vim.1.html (vim.1)
16. https://bugs.launchpad.net/ubuntu/+source/vim/+bug/118817
17. https://bugs.launchpad.net/ubuntu/+source/vim/+bug/491615/comments/13
18. https://bugzilla.redhat.com/show_bug.cgi?id=2439657 (Red Hat Bugzilla)
19. https://docs.rockylinux.org/gemstones/dnf-swap (Rocky 문서)
20. https://forums.rockylinux.org/t/vimrc-inconsistent-when-using-screen/5159 (Rocky 포럼, 검색 결과로만 확인)
21. https://git.centos.org/rpms/vim/raw/c8s/f/SOURCES/vimrc (CentOS 소스, 검색 결과로만 확인)
22. https://vimhelp.org/starting.txt.html , recover.txt.html , message.txt.html , various.txt.html (Vim 공식 도움말)
23. https://raw.githubusercontent.com/vim/vim/master/runtime/defaults.vim
24. https://www.oreilly.com/library/view/learning-the-vi/9780596529833/ch03s04.html (O'Reilly Ctrl-G)
25. https://www.tuhs.org/Usenet/comp.sys.sun/1989-April/011735.html (showmode Usenet)
26. https://engineering.purdue.edu/ece264/23sp/resources/vim_swap_warnings , https://neovim.io/doc/user/usr_11/ (swap 경고)
27. https://susam.net/vim-sudo-write-trick.html , https://www.baeldung.com/linux/root-vi-vim-save-file (sudo tee)
28. https://groups.google.com/g/vim_dev/c/i_JGd76yCoA/m/3ktYaR1jAQAJ (Ctrl-S)
29. https://computingforgeeks.com/?p=194268 (Rocky vi/vim)

## 미해결 목록 (실제 장비 확인 필요)
- Rocky 9 `vi --version` 원문, `/etc/virc` 내용, `/usr/bin/vi` 형태, `/etc/profile.d/vim.sh` 존재 시 alias.
- Ubuntu 24.04 `vim.tiny --version` 기능 목록(+/-) 원문, `/etc/vim/vimrc.tiny` 내용.
- AIX/Solaris/HP-UX 전통 vi의 읽기 전용, 새 파일, Ctrl-G, showmode 문구 실제 원문, `vi --version` 오류 형태, view 존재 여부.
- Solaris 11.4 기본 설치에 vim 포함 여부.
