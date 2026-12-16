# vi/vim 명령·메시지 조사 (A: 명령 체계)

조사일 2026-12-16. 기준은 Vim 9.x(master 소스, 9.0.0000 태그 비교). "(미확인)"은 출처 없이 기억으로 쓴 항목.
영어 문구는 소스(errors.h, screen.c 등)에서 그대로 옮겼다. `%s`, `%ld`는 치환 자리.

## 출처

| 약칭 | URL |
|---|---|
| [motion] | https://vimhelp.org/motion.txt.html |
| [change] | https://vimhelp.org/change.txt.html |
| [insert] | https://vimhelp.org/insert.txt.html |
| [intro] | https://vimhelp.org/intro.txt.html |
| [visual] | https://vimhelp.org/visual.txt.html |
| [cmdline] | https://vimhelp.org/cmdline.txt.html |
| [pattern] | https://vimhelp.org/pattern.txt.html |
| [undo] | https://vimhelp.org/undo.txt.html |
| [repeat] | https://vimhelp.org/repeat.txt.html |
| [editing] | https://vimhelp.org/editing.txt.html |
| [options] | https://vimhelp.org/options.txt.html |
| [message] | https://vimhelp.org/message.txt.html |
| [starting] | https://vimhelp.org/starting.txt.html |
| [usr_03] | https://vimhelp.org/usr_03.txt.html |
| [usr_11] | https://vimhelp.org/usr_11.txt.html (swap 안내) |
| [scroll] | https://raw.githubusercontent.com/vim/vim/master/runtime/doc/scroll.txt |
| [errors.h] | https://raw.githubusercontent.com/vim/vim/master/src/errors.h (E/W 문구 원문) |
| [version.c] | https://raw.githubusercontent.com/vim/vim/master/src/version.c , 9.0 판: .../v9.0.0000/src/version.c |
| [screen.c] | https://raw.githubusercontent.com/vim/vim/master/src/screen.c (showmode) |
| [fileio] | .../src/fileio.c , .../src/bufwrite.c , .../src/buffer.c (파일 정보 메시지) |
| [undo.c] | .../src/undo.c , .../src/misc1.c (msgmore), .../src/register.c (yank 메시지) |
| [memline] | .../src/memline.c (스왑 ATTENTION) |
| [defaults] | https://raw.githubusercontent.com/vim/vim/master/runtime/defaults.vim |
| [POSIX] | https://pubs.opengroup.org/onlinepubs/9699919799/utilities/vi.html |
| [exvi] | https://ex-vi.sourceforge.net/vi.html |
| [colostate] | https://www.cs.colostate.edu/helpdocs/vi.html |
| [wiki] | https://en.wikipedia.org/wiki/Vi_(text_editor) |
| [vimtutor] | https://github.com/vim/vim/blob/master/runtime/tutor/tutor1 (내려받음, 상세 대조는 안 함) |

---

## 1. 모드와 전환 키 [intro][screen.c]

| 모드 | 상태줄 표시 | 들어가기 | 나가기 |
|---|---|---|---|
| Normal | (표시 없음) | 시작 상태, `<Esc>`, `CTRL-[`, `CTRL-C`, `CTRL-\ CTRL-N` | - |
| Insert | `-- INSERT --` | `i a I A o O s S c C` 등 | `<Esc>` |
| Replace | `-- REPLACE --` | `R` | `<Esc>`, `<Insert>`로 Insert와 전환 |
| Virtual Replace | `-- VREPLACE --` | `gR` | `<Esc>` |
| Visual 문자 | `-- VISUAL --` | `v` | `<Esc>`, `v` 다시 |
| Visual 줄 | `-- VISUAL LINE --` | `V` | `<Esc>`, `V` |
| Visual 블록 | `-- VISUAL BLOCK --` | `CTRL-V` | `<Esc>`, `CTRL-V` |
| Select | `-- SELECT --`, `-- SELECT LINE --`, `-- SELECT BLOCK --` | `gh` `gH` `g CTRL-H` | 시뮬레이터 범위 밖 |
| Insert-Normal | `-- (insert) --` | Insert에서 `CTRL-O` | 명령 1개 실행 후 자동 복귀 |
| Insert-Visual | `-- (insert) VISUAL --` | Insert에서 `CTRL-O v` | 선택 종료 시 복귀 |
| Command-line | 화면 맨 아래 `:` `/` `?` `!` 입력줄 | Normal에서 `:` `/` `?` `!` | `<CR>` 실행, `<Esc>`·`CTRL-C` 취소, 빈 줄에서 `<BS>` |
| Ex 모드 | `:` 프롬프트 줄 단위 | `Q` | `:vi` / `:visual` |
| Operator-pending | 표시 없음(showcmd에 `d` 등) | `d y c > < = g~ gu gU !` 입력 후 | 모션 입력 시 실행, `<Esc>` 취소 |

상태줄 문구 조립 규칙 [screen.c showmode]: `--` + ` INSERT`/` REPLACE`/` VREPLACE`/` (insert)`/` VISUAL`... + ` --`. 'paste'가 켜진 Insert는 `-- INSERT (paste) --`. 매크로 기록 중이면 모드 뒤에 `recording @a`가 붙는다(Normal에서는 `recording @a`만 표시; shortmess에 `q`가 있으면 `recording`). 'showmode' 기본 on(Vim).
Visual에서 showcmd 칸은 선택 크기를 보인다: 한 줄 안 문자 수, 여러 줄이면 줄 수, 블록이면 `{줄}x{열}` [options 'showcmd'].
`<Esc>` 두 번이면 어느 모드에서든 Normal 복귀(Ex 모드 제외) [intro].

---

## 2. 이동 [motion][scroll][POSIX]

타입: E=exclusive, I=inclusive, L=linewise. 연산자(`d` 등)와 함께 쓸 때 영향.

### 2.1 문자·줄 이동

| 키 | 동작 | 타입 |
|---|---|---|
| `h` `<Left>` `CTRL-H` `<BS>` | 왼쪽 [count]칸 | E |
| `l` `<Right>` `<Space>` | 오른쪽 [count]칸 | E |
| `k` `<Up>` `CTRL-P` | [count]줄 위, 같은 텍스트 열 유지 | L |
| `j` `<Down>` `CTRL-J` `CTRL-N` | [count]줄 아래 | L |
| `0` | 줄의 첫 문자(열 1). 카운트 못 받음(숫자 입력으로 해석) | E |
| `^` | 줄의 첫 비공백 문자. count 무시 | E |
| `$` `<End>` | 줄 끝. count가 있으면 count-1줄 아래의 줄 끝 | I |
| `g_` | 줄의 마지막 비공백 문자. count-1줄 아래 | I |
| `+` `<CR>` `CTRL-M` | [count]줄 아래 첫 비공백 | L |
| `-` | [count]줄 위 첫 비공백 | L |
| `_` | count-1줄 아래 첫 비공백(count 없으면 현재 줄) | L |
| `\|` | 화면 열 [count](기본 1)로 이동 | E |
| `gg` | [count]줄(기본 첫 줄)의 첫 비공백 | L |
| `G` | [count]줄(기본 마지막 줄)의 첫 비공백. jump | L |
| `{n}%` | 파일의 n% 지점 줄 | L |
| `H` `M` `L` | 창 맨 위 [count]번째 / 중간 / 맨 아래 [count]번째 줄의 첫 비공백 | L |

'startofline'(기본 on)이 꺼져 있으면 `gg G CTRL-D CTRL-U CTRL-F CTRL-B`가 열을 유지한다 [motion].
`h`는 줄 시작에서, `l`은 줄 마지막 문자에서 더 못 가고(beep), 연산자와 함께일 때만 `l`이 줄 끝 너머 한 칸을 포함한다(`dl`이 마지막 글자를 지우는 이유) (미확인, 일반 동작 지식).
'cpoptions'에 `-`가 있을 때만 `k`가 위쪽 줄이 모자라면 오류 [motion].

### 2.2 단어 이동

정의 [motion][POSIX]:
- word: 글자·숫자·밑줄(`'iskeyword'`, 기본 `@,48-57,_,192-255`)의 연속, 또는 그 외 공백 아닌 문자의 연속. 공백으로 구분. **빈 줄도 word 하나.**
- WORD: 공백이 아닌 문자의 연속. 빈 줄도 WORD 하나.
- POSIX vi의 "word"는 글자·숫자·밑줄 연속 또는 그 외 비공백 연속, "bigword"는 공백 구분 비공백 연속 [POSIX].

| 키 | 동작 | 타입 |
|---|---|---|
| `w` | [count] word 앞으로(다음 word 시작). 줄 경계를 넘는다 | E |
| `W` | [count] WORD 앞으로 | E |
| `b` | [count] word 뒤로(word 시작) | E |
| `B` | [count] WORD 뒤로 | E |
| `e` | 단어 끝으로. 빈 줄에서 멈추지 않음 | I |
| `E` | WORD 끝으로. 빈 줄에서 멈추지 않음 | I |
| `ge` | 이전 단어 끝으로 | I |
| `gE` | 이전 WORD 끝으로 | I |

특수 규칙: `cw`는 `ce`처럼 동작한다(커서가 단어 위일 때 뒤따르는 공백을 안 지움) (미확인, [colostate]는 `cw`만 언급). `dw`가 줄 마지막 단어이면 다음 줄로 넘어가지 않고 줄 끝까지만 지운다(exclusive 예외 규칙 2.5 참고).

### 2.3 문자 검색, 괄호, 문장·문단·섹션

| 키 | 동작 | 타입 |
|---|---|---|
| `f{c}` | 오른쪽 [count]번째 `{c}` 위로 | I |
| `F{c}` | 왼쪽 [count]번째 `{c}` 위로 | E |
| `t{c}` | 오른쪽 [count]번째 `{c}` 바로 앞으로 | I |
| `T{c}` | 왼쪽 [count]번째 `{c}` 바로 뒤로 | E |
| `;` | 마지막 f/t/F/T를 [count]번 반복 | 원래 명령 따름 |
| `,` | 반대 방향으로 반복 | 원래 명령 따름 |
| `%` | 커서 위 또는 오른쪽에서 처음 만나는 `( ) [ ] { }`(그리고 `/* */`, `#if/#else/#endif`)의 짝으로. count 붙이면 N% 줄 이동 | I |
| `(` `)` | [count] 문장 뒤로/앞으로 | E |
| `{` `}` | [count] 문단 뒤로/앞으로 | E |
| `[[` `]]` | [count] 섹션 뒤로/앞으로(첫 열의 `{`). `]]`는 연산자 뒤에서 첫 열 `}` 아래도 정지 | E |
| `[]` `][` | 첫 열의 `}`로 뒤로/앞으로 | E |
| `[(` `[{` `])` `]}` | 짝 없는 괄호로 | E |

- 문장: `.` `!` `?` 뒤에 줄 끝/공백/탭이 오면 끝. 사이에 `)` `]` `"` `'`가 끼어도 됨. 문단·섹션 경계도 문장 경계 [motion].
- 문단: 빈 줄 뒤에서 시작. 공백만 있는 줄은 경계 아님. `'paragraphs'` 기본 `IPLPPPQPP TPHPLIPpLpItpplpipbp` 의 nroff 매크로도 경계 [motion].
- `f t F T`는 현재 줄 안에서만 움직이고 `<Esc>`로 취소한다 [usr_03].
- `;` 는 `t`를 반복할 때 이미 바로 앞이면 다음 일치로 넘어간다(cpo `;` 플래그가 없을 때) (미확인).

### 2.4 스크롤 [scroll]

| 키 | 동작 |
|---|---|
| `CTRL-E` | 창을 [count]줄 아래로(텍스트가 위로) |
| `CTRL-Y` | 창을 [count]줄 위로 |
| `CTRL-D` | 'scroll'(기본 창 높이의 절반)만큼 아래로 스크롤하고 커서도 같은 줄 수 이동. count를 주면 'scroll'을 count로 바꿈. 마지막 줄이면 beep |
| `CTRL-U` | 위로 반 화면. 첫 줄이면 beep |
| `CTRL-F` `<PageDown>` | [count] 페이지 앞으로 |
| `CTRL-B` `<PageUp>` | [count] 페이지 뒤로 |
| `zt` / `z<CR>` | 커서 줄을 창 맨 위로(`z<CR>`는 첫 비공백으로 커서 이동) |
| `zz` / `z.` | 창 가운데로 |
| `zb` / `z-` | 창 맨 아래로 |
| `{n}zt` 등 | n번째 줄을 대상으로 |

'scrolloff' 기본 0(defaults.vim이 5로 바꿈) [options][defaults].

### 2.5 exclusive/inclusive, 강제 지정 [motion]

- exclusive: 문서 끝쪽 마지막 글자를 포함하지 않음. inclusive: 양끝 포함. linewise: 시작·끝 줄 전체.
- 예외 1: exclusive 모션이 열 1에서 끝나면 끝을 이전 줄 끝으로 옮기고 inclusive로 바꾼다(`d}`가 빈 줄을 안 지우는 이유).
- 예외 2: 예외 1이 적용되면서 시작이 첫 비공백 이전이면 linewise가 된다.
- 연산자 뒤에 `v`: 문자 단위 강제(linewise 모션은 exclusive로, 문자 모션은 inclusive/exclusive 전환). `V`: 줄 단위. `CTRL-V`: 블록. 예: `dj`=두 줄 삭제, `dvj`=커서에서 아래 줄 같은 열 앞까지.
- count는 곱해진다: `2d3w`는 6단어 삭제. `3dd`는 3줄. `2y3y`는 6줄 yank.

### 2.6 마크·점프 [motion][usr_03]

| 키 | 동작 |
|---|---|
| `m{a-z}` | 버퍼 마크 설정 |
| `m{A-Z}` | 파일 마크 설정(다른 버퍼에서도 이동) |
| `` `{m} `` | 마크 위치로(정확한 열), exclusive |
| `'{m}` | 마크 줄의 첫 비공백으로, linewise |
| `` `` `` / `''` | 마지막 점프 이전 위치. `m'` `` m` ``로도 설정 |
| `` `[ `` `` `] `` | 직전에 바꾸거나 yank한 텍스트의 시작/끝 |
| `` `< `` `` `> `` | 마지막 Visual 영역 시작/끝 |
| `` `. `` | 마지막 변경 위치 |
| `` `^ `` | Insert 모드가 마지막으로 끝난 위치 |
| `` `" `` | 버퍼를 마지막으로 나갈 때 커서 위치 |
| `CTRL-O` / `CTRL-I`(`<Tab>`) | 점프 목록에서 이전/다음. 창마다 최대 100개 |
| `g;` / `g,` | 변경 목록에서 이전/다음 변경 위치 |
| `:marks` `:jumps` `:changes` | 목록 출력 |

점프로 치는 명령: `'` `` ` `` `G` `/` `?` `n` `N` `%` `(` `)` `[[` `]]` `{` `}` `:s` `:tag` `L` `M` `H`. `j k f t w e`는 점프가 아님 [usr_03][motion].
마크 오류: `E20: Mark not set`, `E78: Unknown mark`, `E19: Mark has invalid line number`, `E283: No marks matching "%s"`.

---

## 3. 편집 [change][insert]

### 3.1 삽입 진입

| 키 | 동작 |
|---|---|
| `i` / `a` | 커서 앞/뒤에 삽입 |
| `I` / `A` | 줄 첫 비공백 앞 / 줄 끝에 삽입 |
| `gI` | 열 1에 삽입 (미확인: change 문서 범위 밖, insert.txt 표기) |
| `o` / `O` | 아래/위에 새 줄 열고 삽입. 'autoindent'면 들여쓰기 복사 |
| `s` / `S` | `cl` / `cc`와 같음 |
| `c{모션}` `cc` `C` | 모션 텍스트 삭제 후 삽입 / 줄 전체(들여쓰기 유지는 autoindent일 때) / `c$` |
| count | `3ihi<Esc>`는 삽입 텍스트를 3번 반복 (미확인) |

### 3.2 삭제·복사·붙여넣기·결합

| 키 | 동작 |
|---|---|
| `x` `<Del>` | 커서 위 [count]글자 삭제(`dl`) |
| `X` | 커서 앞 [count]글자(`dh`) |
| `d{모션}` | 삭제. 모션이 여러 줄에 걸치고 시작 앞이 공백뿐이고 끝 뒤에 비공백이 없으면 linewise로 승격(d-special) |
| `dd` | [count]줄 삭제 |
| `D` | `d$`. count면 count-1줄 더 |
| `y{모션}` `yy` | yank. `Y`=`yy`(vi 호환, Neovim과 다름) |
| `p` / `P` | 커서 뒤/앞에 붙임. 줄 단위 레지스터는 아래/위 줄에 |
| `gp` / `gP` | 붙인 뒤 커서를 새 텍스트 뒤로 |
| `]p` `[p` | 현재 줄 들여쓰기에 맞춰 붙임 |
| `J` | [count]줄 결합(최소 2). 다음 줄 앞 공백 제거 후 공백 한 칸(`.`/`!`/`?` 뒤는 'joinspaces' on이면 두 칸). 끝 공백이 있거나 다음 줄이 `)`로 시작하면 공백 없음. 마지막 줄이면 실패 |
| `gJ` | 공백 추가·제거 없이 결합 |
| Visual `p` | 선택을 대체. 선택했던 텍스트는 무명 레지스터로 |
| Visual `P` | 대체하되 무명 레지스터 유지 |

### 3.3 교체·대소문자

| 키 | 동작 |
|---|---|
| `r{c}` | [count]글자를 `{c}`로. `r<CR>`은 줄 나눔(autoindent 적용). `CTRL-V <CR>`은 리터럴 CR |
| `R` | Replace 모드. count면 입력을 count번 반복. `<BS>`는 원래 글자 복원 |
| `gR` | Virtual Replace(화면 칸 기준) |
| `~` | 커서 아래 [count]글자 대소문자 토글 후 오른쪽 이동 ('tildeop' off 기본) |
| `g~{모션}` `g~~` `g~g~` | 토글 |
| `gU{모션}` `gUU` `gUgU` | 대문자 |
| `gu{모션}` `guu` `gugu` | 소문자 |
| `g?{모션}` `g??` | ROT13 |
| Visual `~ U u g?` | 선택 영역에 적용 |

### 3.4 들여쓰기·필터

| 키 | 동작 |
|---|---|
| `>{모션}` `>>` | 'shiftwidth'만큼 오른쪽. 빈 줄은 건너뜀 |
| `<{모션}` `<<` | 왼쪽. 0 아래로는 안 내려감 |
| `=` `==` | 'equalprg'/'indentexpr'/C 들여쓰기로 재정렬 |
| `!{모션}{cmd}` `!!` | 줄을 외부 명령에 통과시켜 대체 |
| `:>` `:<` | Ex 형식. `:> 3`은 3줄, `:>>`는 두 번 |

'shiftround' off 기본. 'expandtab' off면 가능한 한 탭 사용 [change].
시프트 메시지: `3 lines >ed 1 time`, `3 lines <ed 1 time` (ops.c의 `%ld lines %sed %d time(s)` 형식, 'report' 초과 시).

### 3.5 Undo/Redo/반복 [undo][repeat]

| 키 | 동작 |
|---|---|
| `u` | [count]개 변경 취소. 여러 번 누르면 계속 거슬러 올라감(vi는 1단계 토글) |
| `CTRL-R` | [count]개 다시 실행 |
| `U` | 가장 최근에 변경한 줄 전체의 최근 변경들을 취소. U 자체도 undo 가능한 변경 |
| `.` | 마지막 변경 반복. 새 count가 이전 count를 대체. Ex 명령줄 명령은 반복 안 함. 번호 레지스터(`"1p`)는 반복마다 번호 증가 |
| `:undo` `:u` | 한 단계. `:undo {N}`은 N번 변경 직후 상태로 |
| `:redo` `:red` | 다시 실행 |
| `:earlier {N}[smhdf]` `:later` | 시간/쓰기 단위 이동 |
| `:undolist` | undo 트리 말단 목록 |
| `g-` `g+` | 텍스트 상태 단위 이동 |
| `:undojoin` | 직전 undo 블록에 합침 |
| Insert `CTRL-G u` | undo 블록 새로 시작 |

'undolevels' 기본: Unix 1000(Vi 호환 모드는 1000이 아니라 0이 vi 방식) [options].
undo 메시지 형식 [undo.c]: `%ld %s; %s #%ld  %s` → `1 line less; before #2  4 seconds ago`, `3 more lines; after #1  ...`, `1 change; before #1  ...`, `2 changes; ...`. 구성어: `more line`, `more lines`, `line less`, `fewer lines`, `change`, `changes`, `before`/`after`. 끝 한계: `Already at oldest change`, `Already at newest change`. 아무것도 없으면 `Nothing to undo`.
'shortmess'에 `u`가 있으면 이 메시지를 안 낸다.

### 3.6 매크로·숫자 증감

| 키 | 동작 |
|---|---|
| `q{0-9a-zA-Z"}` | 기록 시작. 대문자는 해당 레지스터에 덧붙임 |
| `q` | 기록 중이면 종료. 매핑·`:normal` 안에서는 안 됨 |
| `@{reg}` | 레지스터를 [count]번 실행 |
| `@@` | 직전 `@{reg}` 반복 |
| `@:` | 직전 명령줄 명령 [count]번 반복 |
| `:@{reg}` `:*{reg}` | 레지스터를 Ex 명령으로 실행 |
| `CTRL-A` | 커서 위/뒤 첫 숫자에 [count] 더함 |
| `CTRL-X` | [count] 뺌 |
| Visual `g CTRL-A` | 줄마다 count씩 누적 증가(수열 만들기) |

CTRL-A/X [change]: 십진수는 앞 `-`를 부호로 본다. 'nrformats' 기본 `bin,octal,hex`(defaults.vim은 octal 제거). `0x` 16진, `0b` 2진, 앞 `0` 8진(8·9가 섞이면 십진). 16진은 마지막 알파벳의 대소문자를 따른다. 앞의 0 자리수 유지(`0077`→`0100`, `0x100` CTRL-X→`0x0ff`). 숫자 위가 아니면 같은 줄에서 오른쪽 첫 숫자를 찾는다. 'alpha'가 nrformats에 있으면 글자도 증감.

---

## 4. 연산자+모션, 텍스트 오브젝트, 레지스터

### 4.1 연산자 [change][motion]

연산자: `d c y > < = ! g~ gu gU g? gq gw zf`. 문법 `[count][연산자][count]{모션}`. 연산자를 두 번(`dd`, `cc`, `yy`, `>>`, `<<`, `==`, `g~~`, `gUU`, `guu`)이면 현재 줄(count면 count줄). `g~g~`·`gUgU`·`gugu`도 같다.
`.`은 연산자+모션 전체를 반복. 모션 타입(2.1~2.5)이 범위의 포함 여부를 결정한다.

### 4.2 텍스트 오브젝트 [motion]

연산자 뒤 또는 Visual에서만 쓴다. `a`는 공백 포함, `i`는 안쪽.

| 키 | 대상 | 규칙 |
|---|---|---|
| `iw` / `aw` | word | `aw`: 앞뒤 공백 포함(세지는 않음). 뒤 공백 우선, 없거나 커서가 앞 공백이면 앞 공백. `iw`: 사이 공백도 1개로 셈 |
| `iW` / `aW` | WORD | 동일 |
| `is` / `as` | 문장 | |
| `ip` / `ap` | 문단 | 공백만 있는 줄도 경계. Visual이면 linewise |
| `i(` `i)` `ib` / `a(` `a)` `ab` | `()` 블록 | `i`는 괄호 제외. 커서가 `()` 밖이면 다음 `(`를 찾음(`ib`). 빈 `()`는 오류. 커서가 안에 있거나 괄호 위일 때 해당 블록. count면 바깥으로 count단계 |
| `i{` `i}` `iB` / `a{` `a}` `aB` | `{}` 블록 | |
| `i[` `i]` / `a[` `a]` | `[]` 블록 | |
| `i<` `i>` / `a<` `a>` | `<>` 블록 | |
| `i"` `i'` `` i` `` / `a"` `a'` `` a` `` | 따옴표 문자열 | 한 줄 안에서만. 커서가 따옴표 위면 줄 처음부터 세어 쌍을 판단. `a`는 뒤 공백(없으면 앞 공백) 포함. `i`에 count 2면 따옴표 포함. `'quoteescape'`(기본 `\`)로 이스케이프 건너뜀 |
| `it` / `at` | 태그 블록 `<a>..</a>` | `it`을 반복하면 태그 포함으로 확장. `<br>` 같은 닫는 태그 없는 태그, `<aaa/>`는 무시. 대소문자 무시 |

`gn` / `gN`은 마지막 검색 패턴 일치를 선택하는 오브젝트(`dgn`). 오브젝트는 커서 위치와 무관하게 오브젝트 전체에 작용(`daw`)하고, 모션(`dw`)은 커서부터 목적지까지 작용 [motion].

### 4.3 레지스터 [change]

| 레지스터 | 내용·규칙 |
|---|---|
| `""` | 무명. 마지막 삭제·변경·yank. 붙여넣기 기본값. `"_`로 한 동작은 안 채움 |
| `"0` | 마지막 yank(레지스터를 지정하지 않았을 때만) |
| `"1`~`"9` | 한 줄 이상 삭제·변경 시 `"1`에 넣고 기존을 한 칸씩(`"1`→`"2`...) 민다. `"9`는 버림. `%` `(` `)` `` ` `` `/` `?` `n` `N` `{` `}` 모션은 한 줄 안이어도 `"1` 사용(그리고 `"-`도) |
| `"-` | 한 줄 미만 삭제(레지스터 미지정 시) |
| `"a`~`"z` | 이름 있는 레지스터. 소문자는 덮어씀 |
| `"A`~`"Z` | 대문자는 해당 레지스터에 덧붙임 |
| `"_` | 블랙홀. 버림 |
| `"+` `"*` | 시스템 클립보드/선택 영역 |
| `".` | 마지막 삽입한 텍스트(읽기 전용) |
| `":` | 마지막 명령줄(읽기 전용) |
| `"%` | 현재 파일명(읽기 전용) |
| `"#` | 대체 파일명 |
| `"/` | 마지막 검색 패턴 |
| `"=` | 식 레지스터 |

선택: `"ayy`, `"ap`, 삽입 모드에서 `CTRL-R {reg}`, 명령줄에서 `CTRL-R {reg}`, `:registers` / `:display`로 목록. 존재하지 않는 이름은 `E354: Invalid register name: '%s'`, 비어 있으면 `E353: Nothing in register %s`.

---

## 5. Visual 모드 [visual]

| 키 | 동작 |
|---|---|
| `v` `V` `CTRL-V` | 문자/줄/블록 Visual 시작. 다른 종류 키를 누르면 종류 전환, 같은 키를 누르면 종료 |
| `<Esc>` `CTRL-C` | 종료 |
| `o` | 선택의 반대쪽 끝으로 커서 이동 |
| `O` | 블록 모드에서 같은 줄의 반대쪽 모서리로 |
| `gv` | 이전 선택 영역 다시 선택 |
| `{n}v` | 이전 선택 크기를 재사용 |
| `$` | 블록 모드에서 모든 줄을 가장 긴 줄 끝까지 |
| `d` `x` `<Del>` | 삭제 |
| `X` `D` | 줄 단위로 삭제(블록 모드 `D`는 줄 끝까지) |
| `y` | yank. 커서는 선택 시작으로 |
| `c` `s` | 삭제 후 Insert |
| `C` `S` `R` | 줄 단위로 변경(블록에서는 `C`가 줄 끝까지) |
| `r{c}` | 선택한 글자 전부를 `{c}`로 |
| `J` `gJ` | 줄 결합 |
| `u` `U` `~` `g?` | 소문자/대문자/토글/ROT13 |
| `>` `<` | 시프트. count는 `3>`처럼 시프트 횟수 |
| `=` `!` `gq` | 줄 단위 재정렬/필터/서식 |
| `p` `P` | 붙여넣기로 대체 |
| `:` | `:'<,'>`가 미리 채워진 명령줄 |
| `I` `A` (블록) | 각 줄에 삽입/덧붙임. `I`는 블록에 닿지 않는 짧은 줄을 건너뜀. `A`는 `$` 선택이면 각 줄 끝, 아니면 모자란 줄을 공백으로 채워 열을 맞춤 |
| `c` (블록) | 블록 안만 변경 |
| `iw aw ip i( it` 등 | 선택 확장(4.2) |
| `*` `#` `n` `N` `%` | 모션이므로 선택 확장 |
| `.` | 같은 크기 텍스트에 마지막 작업 반복 |

마크 `'<` `'>`는 마지막 Visual 영역의 시작/끝이고 Visual을 끝낸 뒤에도 남는다. 선택 정렬은 항상 시작<=끝.
`aw` 등을 줄 단위 Visual에서 쓰면 문자 단위로 바뀐다.

---

## 6. 검색·치환·정규식

### 6.1 검색 [pattern]

| 키 | 동작 |
|---|---|
| `/pat<CR>` | 앞으로 [count]번째 일치. 모션은 exclusive |
| `?pat<CR>` | 뒤로 |
| `/<CR>` `?<CR>` | 마지막 패턴 재사용 |
| `//{offset}` | 마지막 패턴에 새 오프셋 |
| `n` / `N` | 같은/반대 방향 반복 |
| `*` / `#` | 커서 아래 단어를 `\<단어\>`로 앞/뒤 검색. 'ignorecase'는 따르고 'smartcase'는 무시 |
| `g*` / `g#` | `\<` `\>` 없이 |
| `gd` / `gD` | 지역/전역 선언 찾기 |
| `:noh[lsearch]` | 다음 검색 전까지 하이라이트 끔 |

`*`의 단어 선택 순서: 커서 아래 키워드 → 커서 뒤 첫 키워드 → 커서 아래 WORD → 뒤 첫 WORD.
오프셋: `/pat/+1` `/pat/-1`(줄, linewise) `/pat/e` `/pat/e+1` `/pat/s-2` `/pat/b+1`(문자), `/pat1/;/pat2/` 체인.
n 은 마지막 검색 방향 기준. 검색 이력은 Up/Down.
메시지: 줄 넘어 되돌아감 `search hit BOTTOM, continuing at TOP` / `search hit TOP, continuing at BOTTOM`(shortmess `s` 있으면 생략). 'wrapscan' off일 때 실패: `E385: Search hit BOTTOM without match for: %s` / `E384: Search hit TOP without match for: %s`. 못 찾음: `E486: Pattern not found: %s`. 이전 패턴 없음: `E35: No previous regular expression`. 검색 횟수 표시 `[1/5]` `[1/>99]`('shortmess'의 `S`가 없으면; Vim 기본 shortmess에 S가 있어 기본은 안 보임... 아래 주의 참고).

주의: Vim 기본 shortmess는 `filnxtToOS`로 `S`(검색 카운트 숨김)를 포함한다 [options]. 따라서 기본 설정에서는 `[1/5]`가 나오지 않는다. 검색 시 줄 끝에 `/pat` 가 명령줄에 그대로 표시된다(미확인).

### 6.2 `:s` [change]

`:[range]s[ubstitute]/{pat}/{rep}/[flags] [count]` 기본: 범위 없으면 현재 줄, 줄당 첫 일치만.

| 플래그 | 의미 |
|---|---|
| `g` | 줄의 모든 일치 |
| `c` | 확인. `y` 예, `n` 아니오, `a` 전부, `q`/`<Esc>` 종료, `l` 이것만 하고 종료, `CTRL-E` `CTRL-Y` 스크롤. 프롬프트 `replace with %s (y/n/a/q/l/^E/^Y)?` |
| `i` / `I` | 대소문자 무시 / 구분 |
| `n` | 치환하지 않고 일치 개수만 셈 (`3 matches on 2 lines`) |
| `e` | 못 찾아도 오류 안 냄 |
| `&` | 반드시 맨 앞. 이전 플래그 유지 |
| `p` `#` `l` | 마지막 치환 줄을 `:print`/`:number`/`:list` 형식으로 출력 |
| `r` | `:&r`처럼 직전 검색 패턴 사용 |

- 구분자: 영숫자 아닌 단일 바이트 문자(`\ " |` 제외). 패턴이 비면 마지막 검색/치환 패턴 사용.
- 치환부: `&`(전체 일치, magic), `\&`, `\0`~`\9`, `~`(이전 치환 문자열), `\u \U \l \L \e \E` 대소문자, `\r` 줄바꿈, `\n` NUL, `\t` 탭, `\=` 식. 빈 치환은 삭제.
- `[count]`: 범위 마지막 줄부터 count줄.
- `:&` 마지막 `:s` 반복(플래그 제외), `:&&` 플래그까지, `&` 노멀 명령은 `:s`와 같음, `g&`는 `:%s//~/&`. `:~`는 같은 치환문 + 직전 검색 패턴.
- 메시지: `%ld substitution on %ld line`, `%ld substitutions on %ld lines`(치환 수가 'report'(기본 2) 초과일 때), 못 찾으면 `E486: Pattern not found: %s`. `n` 플래그: `%ld match on %ld line`, `%ld matches on %ld lines`.

### 6.3 `:g` / `:v` [repeat]

`:[range]g[lobal][!]/{pat}/[cmd]` 기본 cmd `:p`, 기본 범위 전체(`1,$`). `:g!`와 `:v[global]`은 일치하지 않는 줄. 두 번 훑음(표시 후 실행). 한 줄의 오류는 그 줄만 중단. 전체가 한 번에 undo. `:g`는 검색·치환 패턴을 설정. 재귀 사용은 범위 없이 한 줄에만(`E147: Cannot do :global recursive with a range`). 패턴 없음: `E148: Regular expression missing from :global`. `:v`로 모든 줄 일치하면 `E538: Pattern found in every line: %s`(Vim9 스크립트에서만) [errors.h]. `:g/pat/normal ...`처럼 `:normal`을 cmd로 쓸 수 있다.
`:g` 안에서 `msgmore` 같은 줄 수 보고는 끝난 뒤 한 번만 낸다(global_busy 동안 억제) [misc1.c].

### 6.4 정규식 (magic 기본) [pattern]

| 패턴 | 의미 |
|---|---|
| `.` | 개행 제외 아무 한 글자 |
| `*` | 앞 원자 0회 이상(최장) |
| `\+` | 1회 이상 |
| `\=` `\?` | 0 또는 1회 |
| `\{n,m}` `\{n}` `\{n,}` `\{,m}` `\{}` | 반복 횟수 |
| `\{-n,m}` `\{-}` | 최단 일치 |
| `\|` | 대안 |
| `\(...\)` | 그룹(`\1`~`\9`로 참조) |
| `\%(...\)` | 캡처 없는 그룹 |
| `^` `$` | 줄 처음/끝(패턴 시작·끝 위치에서만 특수) |
| `\<` `\>` | 단어 처음/끝 |
| `\zs` `\ze` | 일치 시작/끝 지정 |
| `\n` | 줄 끝 개행 |
| `\_s` `\_.` `\_^` `\_$` | 개행 포함 변형 |
| `[abc]` `[^abc]` `[a-z]` | 문자 집합. `[:alpha:]` `[:digit:]` 등 |
| `\s \S` | 공백(스페이스·탭) / 비공백 |
| `\d \D` | 숫자 / 비숫자 |
| `\w \W` | `[0-9A-Za-z_]` / 반대 |
| `\a \A \l \L \u \U \x \X \o \O \h \H` | 알파벳, 소문자, 대문자, 16진 숫자, 8진 숫자, 단어 머리 `[A-Za-z_]` |
| `\i \k \f \p` | 식별자/키워드/파일명/출력 가능 문자 |
| `\@=` `\@!` `\@<=` `\@<!` `\@>` | 전방/후방 탐색 |
| `\c` `\C` | 대소문자 무시/구분(패턴 전체) |
| `\v` `\m` `\M` `\V` | 매직 수준: very magic은 `( ) \| + = ? { @ % < >`에 백슬래시 불필요, `\V`는 `\`와 구분자만 특수 |
| `\e \t \r \b` | Esc, 탭, CR, BS |
| `~` | 마지막 치환 문자열 |
| `\%^` `\%$` | 파일 처음/끝 |
| `\%23l` `\%23c` `\%V` | 23번째 줄/열, Visual 영역 안 |

대소문자: 'ignorecase' 기본 off, 'smartcase' 기본 off(켜져 있고 'ic'도 켜진 경우 패턴에 대문자가 있으면 구분). 'magic' 기본 on. POSIX vi의 `:s`/검색은 BRE 계열(`\(\)`, `\{\}`, `\<\>`는 vi 확장)이다 (미확인, [POSIX]에서 정규식 장은 읽지 않음).
정규식 오류 예: `E486: Pattern not found: %s`, `E54: Unmatched \(`(실제 문구 `E54: Unmatched %s(`), `E55: Unmatched %s)`, `E64: %s%c follows nothing`, `E65: Illegal back reference`, `E486`... [errors.h].

---

## 7. Ex 명령

### 7.1 범위 문법 [cmdline]

| 표기 | 의미 |
|---|---|
| `N` | 줄 번호 |
| `.` | 현재 줄 |
| `$` | 마지막 줄 |
| `%` | 전체(`1,$`) |
| `*` | 마지막 Visual 영역(`'<,'>`) |
| `'x` | 마크 x가 있는 줄. `'<` `'>` `'[` `']` `''` |
| `/pat/` `?pat?` | 현재 줄 아래/위에서 처음 일치하는 줄 |
| `\/` `\?` `\&` | 마지막 검색/치환 패턴으로 앞/뒤/치환 패턴 |
| `+n` `-n` | 앞 지정자에 더하고 뺌. `+`/`-`만 쓰면 1. `.+3`, `$-1`, `/pat/+2` |
| `,` | 지정자 구분. 각 지정자는 원래 커서 기준 |
| `;` | 구분. 다음 지정자 계산 전에 커서를 앞 줄로 옮김(`/a/;/b/`는 a 이후 b) |
| `:3` | 3번 줄로 이동 |
| `3:d` | count 3 앞에 두면 `.,.+2d` |

- 기본 범위는 현재 줄. `:w` `:g` 는 전체 파일. 범위와 count: `:d 4`는 현재 줄부터 4줄.
- 거꾸로 된 범위: 확인 프롬프트 `Backwards range given, OK to swap (y/n)?`(E493 `Backwards range given`). `:silent`이면 묻지 않고 교환.
- 오류: `E16: Invalid range`, `E20: Mark not set`, `E481: No range allowed`, `E477: No ! allowed`, `E492: Not an editor command: %s`.
- `|`로 명령 연결. `:g`, `:normal`은 `|`를 인수로 취급하므로 뒤에 다른 명령을 못 붙임. 인수에 `|`를 쓰려면 `\|`.
- 명령줄 특수 문자: `%` 현재 파일명, `#` 대체 파일명, `<cword>`, `<cWORD>`, `<cfile>`.
- 명령줄 편집 키: `CTRL-B`/`<Home>` 처음, `CTRL-E`/`<End>` 끝, `CTRL-W` 앞 단어 삭제, `CTRL-U` 커서 앞 전체 삭제, `CTRL-R {reg}` 레지스터 삽입, `CTRL-R CTRL-W` 커서 단어, `CTRL-V` 리터럴, `CTRL-C`/`<Esc>` 취소, `<Tab>` 완성, Up/Down 이력(입력한 접두어로 필터). 'history' 기본 200(Vim) [cmdline][options].

### 7.2 파일·종료 [editing]

| 명령 | 동작 |
|---|---|
| `:w[rite]` | 현재 파일에 저장. 'readonly'면 실패 |
| `:w!` | 강제 저장 |
| `:w {file}` | 다른 이름으로 저장(이미 있으면 `E13: File exists (add ! to override)`) |
| `:w! {file}` | 덮어씀 |
| `:{range}w [{file}]` | 일부 줄 저장 |
| `:w >> [{file}]` | 덧붙여 저장(메시지 `appended`) |
| `:w !{cmd}` | 줄을 cmd의 표준입력으로(저장 아님) |
| `:up[date]` | 변경됐을 때만 저장 |
| `:sav[eas][!] {file}` | 다른 이름으로 저장하고 현재 파일명 변경, 이전 이름은 대체 파일 |
| `:wa[ll]` | 변경된 버퍼 전부 저장 |
| `:q[uit]` | 종료. 변경 있으면 `E37` |
| `:q!` | 버리고 종료. `ZQ`와 같음 |
| `:wq` `:wq!` | 저장 후 종료. 읽기 전용이거나 이름이 없으면 실패 |
| `:x[it]` `:exi[t]` `ZZ` | 변경됐을 때만 저장하고 종료 |
| `:qa[ll]` `:qa!` | 모든 창 종료 |
| `:wqa[ll]` `:xa[ll]` | 전부 저장 후 종료 |
| `:cq[uit]` | 저장 없이 오류 코드로 종료 |
| `:e[dit]` | 현재 파일 다시 열기(변경 있으면 실패) |
| `:e!` | 변경을 버리고 다시 읽음 |
| `:e {file}` | 파일 열기. 변경 있으면 'hidden'/'autowrite' 아니면 `E37` |
| `:e #` | 대체 파일 열기. 없으면 `E23: No alternate file` |
| `CTRL-^` | 대체 파일로 전환 |
| `:enew[!]` | 이름 없는 새 버퍼 |
| `:r {file}` | 파일 내용을 현재 줄 아래에 삽입. `:0r`은 맨 앞 |
| `:r !{cmd}` | 명령 출력을 삽입 |
| `:f[ile]` / `CTRL-G` | 파일 정보 출력 |
| `:f {name}` | 현재 파일명 변경 |
| `:pwd` `:cd {dir}` | 작업 디렉터리 |
| `:ls` `:buffers` `:files` | 버퍼 목록 |
| `:b {N\|name}` `:bn` `:bp` `:bd` | 버퍼 이동·삭제 |
| `:sp` `:vsp` `:new` `:vnew` `:only` `:close` | 창 분할(간단히). 시뮬레이터에서는 다루지 않아도 됨 |
| `:help [topic]` `:h` | 도움말 |
| `:intro` | 시작 화면 다시 표시 |
| `:ve[rsion]` | 버전 |

Normal 모드 `ZZ` = `:x`, `ZQ` = `:q!` [editing][POSIX].

### 7.3 줄 명령 [change][editing]

| 명령 | 동작 |
|---|---|
| `:[range]d [x] [count]` | 삭제(레지스터 x) |
| `:[range]y [x] [count]` | yank |
| `:[range]m {addr}` | {addr} 줄 아래로 이동. `:m0`은 맨 앞. 범위 안으로 이동 시 `E134: Cannot move a range of lines into itself`. 메시지 `%ld line moved`, `%ld lines moved` |
| `:[range]t {addr}` `:co` `:copy` | {addr} 줄 아래에 복사 |
| `:[range]j[!] [count]` | 결합(`!`는 공백 가감 없음) |
| `:[range]> [count]` `:<` | 시프트 |
| `:[range]p[rint]` `:nu[mber]` `:#` `:l[ist]` | 출력 |
| `:[range]normal {cmds}` | 각 줄에서 노멀 명령 실행. 명령은 완결돼야 함. 재귀 한도 `E192: Recursive use of :normal too deep` |
| `:[range]!{cmd}` | 줄을 필터링해 대체 |
| `:%!{cmd}` | 전체를 필터링 |
| `:.=` | 현재 줄 번호 출력 |
| `:=` | 마지막 줄 번호(총 줄 수) 출력 |
| `:[range]s` `:&` `:&&` `:g` `:v` | 6.2, 6.3 |
| `:[range]pu[t] [x]` | 레지스터를 줄 단위로 붙임(`:pu!`는 위) |
| `:[range]k{a-z}` `:ma[rk] {a-z}` | 마크 설정(`:ka`, `:k a`) |
| `:marks` `:jumps` `:changes` | 목록 |
| `:reg[isters]` `:di[splay]` | 레지스터 목록 |
| `:u[ndo]` `:red[o]` | undo/redo |
| `:noh[lsearch]` | 하이라이트 끔 |
| `:sor[t][!] [n] [i] [u] [/pat/]` | 정렬 (미확인: 이번 조사에서 문서 확인 안 함) |
| `:ret[ab][!] [N]` | 탭 재설정 |
| `:!{cmd}` | 셸 명령 실행(완료 후 `Press ENTER or type command to continue`) |
| `:@{reg}` `:*{reg}` | 레지스터 실행 |
| `:so[urce] {file}` | 파일 실행 |
| `:star[tinsert]` | Insert 모드로 시작 (미확인) |

명령 이름은 약어 허용: 위 표의 대괄호가 약어 경계(`:w[rite]`는 `:w`, `:wr`, `:write`). 모호하면 `E464: Ambiguous use of user-defined command` 등.

### 7.4 :set 문법 [options]

| 형식 | 동작 |
|---|---|
| `:set` | 기본값과 다른 옵션만 표시 |
| `:set all` | 전부 표시 |
| `:set opt?` | 값 표시 |
| `:set opt` | bool은 켬. 숫자·문자열은 값 표시 |
| `:set noopt` | bool 끔 |
| `:set opt!` `:set invopt` | bool 토글 |
| `:set opt&` | 기본값으로. `&vi`/`&vim`은 Vi/Vim 기본 |
| `:set all&` | 전부 기본값(부작용 많음) |
| `:set opt=val` `opt:val` | 값 지정. `=` 앞의 공백은 가능, 뒤는 불가 |
| `:set opt+=val` | 숫자는 더함, 문자열/목록은 덧붙임 |
| `:set opt^=val` | 숫자는 곱함, 문자열은 앞에 붙임 |
| `:set opt-=val` | 숫자는 뺌, 문자열은 제거 |
| `:setlocal` `:setglobal` | 지역/전역 |
| 여러 개 | `:set nu ts=4 sw=4` |

표시 형식 [option.c showoneopt]: bool 켬 `  number`(앞 공백 2칸), 끔 `nonumber`, 값 `  tabstop=8`(앞 공백 2칸 + `이름=값`). 약어가 아니라 정식 이름으로 출력.
오류: `E518: Unknown option: %s`(소스 상 `E518: Unknown option` + `: 이름` 덧붙임, 정확한 조립은 미확인), `E355: Unknown option: %s`, `E474: Invalid argument`, `E475: Invalid argument: %s`, `E487: Argument must be positive`, `E521: Number required after =`, `E488: Trailing characters`.

---

## 8. 자주 쓰는 옵션 (이름 / 약어 / 타입 / 기본값 / 설명) [options][defaults]

"Vim 기본" = nocompatible일 때. defaults.vim이 바꾸는 값은 별도 표기. vi 호환 시 값이 다르면 표기.

| 이름 | 약어 | 타입 | 기본값 | 설명 |
|---|---|---|---|---|
| number | nu | bool | off | 줄 번호 표시 |
| relativenumber | rnu | bool | off | 커서 줄 기준 상대 줄 번호 |
| list | list | bool | off | 탭을 `^I`, 줄 끝을 `$`로 표시('listchars' 기본 `eol:$`) |
| listchars | lcs | string | `eol:$` | list 표시 문자 지정 |
| hlsearch | hls | bool | off | 검색 일치 강조(`:noh`로 임시 끔) |
| incsearch | is | bool | off(defaults.vim이 reltime 있으면 on) | 입력 중 실시간 검색 |
| ignorecase | ic | bool | off | 검색에서 대소문자 무시 |
| smartcase | scs | bool | off | 'ic'가 켜진 상태에서 패턴에 대문자가 있으면 구분 |
| wrapscan | ws | bool | on | 파일 끝에서 처음으로 이어서 검색 |
| magic | magic | bool | on | 정규식 특수 문자 해석 |
| autoindent | ai | bool | off | 새 줄에 현재 줄 들여쓰기 복사 |
| smartindent | si | bool | off | C 비슷한 자동 들여쓰기 |
| cindent | cin | bool | off | C 들여쓰기 |
| expandtab | et | bool | off | 탭 키로 공백 삽입 |
| tabstop | ts | number | 8 | 탭이 차지하는 칸 수 |
| shiftwidth | sw | number | 8 | `>>` `<<` 자동 들여쓰기 폭(0이면 'ts') |
| softtabstop | sts | number | 0 | 탭 키·BS가 칸으로 취급하는 폭 |
| shiftround | sr | bool | off | 들여쓰기를 sw 배수로 맞춤 (미확인: 기본값 off는 change 문서에서 확인) |
| wrap | wrap | bool | on | 긴 줄을 화면에서 접음 |
| textwidth | tw | number | 0 | 삽입 중 자동 줄바꿈 폭 |
| ruler | ru | bool | Vim on / Vi off | 상태줄 오른쪽에 `줄,열  위치` 표시 |
| showmode | smd | bool | Vim on / Vi off | `-- INSERT --` 등 표시 |
| showcmd | sc | bool | Vim on / Vi off | 입력 중인 명령 표시 |
| showmatch | sm | bool | off | 닫는 괄호 입력 시 짝으로 잠깐 이동 |
| syntax | syn | string | 빈 값 | 구문 강조 언어(defaults.vim은 `syntax on` 실행) |
| paste | paste | bool | off | 붙여넣기 모드(자동 들여쓰기 등 해제) |
| cursorline | cul | bool | off | 커서 줄 강조 |
| laststatus | ls | number | 1 | 0 안 보임, 1 창 2개 이상일 때, 2 항상 |
| cmdheight | ch | number | 1 | 명령줄 높이 |
| mouse | mouse | string | `""`(GUI/Win32는 `a`, defaults.vim은 `a` 또는 `nvi`) | 마우스 사용 모드 |
| encoding | enc | string | Win `utf-8`, 그 외 로캘 따름(Unix 기본 환경에서 utf-8 가능) | 내부 문자 인코딩 |
| fileformat | ff | string | Unix `unix`, Win `dos` | 줄바꿈 형식(`unix` LF, `dos` CRLF, `mac` CR) |
| fileencoding | fenc | string | (미확인) | 파일 저장 인코딩 |
| write | write | bool | on | off면 파일 쓰기 금지(`E142: File not written: Writing is disabled by 'write' option`) |
| modifiable | ma | bool | on | off면 변경 불가(`E21: Cannot make changes, 'modifiable' is off`) |
| readonly | ro | bool | off | 읽기 전용(`:w`는 `E45: 'readonly' option is set (add ! to override)`) |
| modified | mod | bool | off | 버퍼 변경 여부(상태줄 `[+]`) |
| report | report | number | 2 | 이 값보다 많은 줄이 바뀔 때 메시지 표시(`:s`는 치환 수 기준) |
| shortmess | shm | string | Vim `filnxtToOS`, Vi `S`, POSIX `AS` | 메시지 약식 플래그(아래) |
| undolevels | ul | number | Unix/Win 1000 | undo 기억 개수. 0은 vi 호환, 음수는 undo 끔 |
| hidden | hid | bool | off | 저장 안 한 버퍼를 숨길 수 있게 함 |
| startofline | sol | bool | on | 이동 시 줄 첫 비공백으로 |
| scrolloff | so | number | 0(defaults.vim은 5) | 커서 위아래 여유 줄 |
| history | hi | number | Vim 200 / Vi 0 | 명령줄 이력 수 |
| wildmenu | wmnu | bool | on | 명령줄 완성 메뉴 |
| backspace | bs | string | Vim `indent,eol,start` | Insert에서 BS가 지울 수 있는 대상 |
| tildeop | top | bool | off | `~`를 연산자로 |
| joinspaces | js | bool | on | `J`가 `.` 뒤에 공백 두 칸 |
| nrformats | nf | string | `bin,octal,hex`(defaults.vim은 octal 제거) | CTRL-A/X 숫자 형식 |
| iskeyword | isk | string | `@,48-57,_,192-255` | word 구성 문자 |
| compatible | cp | bool | off(vimrc 없으면 on) | vi 호환 |
| nowrite 관련 | - | - | - | `'write'` off 가 아니라 'buftype=nowrite' 버퍼는 저장 불가(`E382: Cannot write, 'buftype' option is set`) |

shortmess 플래그 [options]: `f` `(3 of 5)`, `i` `[noeol]`, `l` `999L, 888B`, `m` `[+]`, `n` `[New]`, `r` `[RO]`, `w` `[w]`/`[a]`, `x` `[dos]`/`[unix]`/`[mac]`, `a` 위 전부, `o` `O` 읽기 메시지 덮어쓰기, `s` 검색 되감김 메시지 숨김, `t` 파일 메시지 앞쪽 자름, `T` 다른 메시지 중간 자름, `W` written 숨김, `A` ATTENTION 숨김, `I` 시작 화면 숨김, `c` 완성 메시지 숨김, `q` `recording`만, `F` 파일 정보 숨김, `S` 검색 카운트 숨김, `u` undo 메시지 숨김.
기본 `filnxtToOS`이므로 실제 화면에는 `"file" 12L, 345B`, `[noeol]`, `[New]`, `[dos]`가 나오고 `[w]`가 아닌 `written`이 나온다.

defaults.vim이 켜는 것: `nocompatible`, `ttimeout`, `display=truncate`, `scrolloff=5`, `incsearch`, `nrformats-=octal`, `mouse=a|nvi`, `filetype plugin indent on`, `syntax on`, 마지막 커서 위치 복원 autocmd [defaults].

---

## 9. 상태줄·메시지 원문 (영어)

### 9.1 모드·상태

| 상황 | 문구 | 출처 |
|---|---|---|
| Insert | `-- INSERT --` | screen.c |
| Replace | `-- REPLACE --` | screen.c |
| Virtual Replace | `-- VREPLACE --` | screen.c |
| Visual | `-- VISUAL --` `-- VISUAL LINE --` `-- VISUAL BLOCK --` | screen.c |
| Select | `-- SELECT --` `-- SELECT LINE --` `-- SELECT BLOCK --` | screen.c |
| Insert-Normal | `-- (insert) --` | screen.c |
| Insert 'paste' | `-- INSERT (paste) --` | screen.c |
| 매크로 기록 | `recording @a` (shortmess q면 `recording`) | screen.c |
| 눈에 보이는 더 보기 | `-- More --` , `-- More -- SPACE/d/j: screen/page/line down, b/u/k: up, q: quit` | message.txt |
| 계속 | `Press ENTER or type command to continue` | message.c |
| 파일 상태 `[+]` | 변경됨. shortmess에 `m`이 없으면 `[Modified]` | buffer.c |
| 읽기 전용 | `[readonly]`(shortmess `r`이면 `[RO]`) | buffer.c |
| 새 파일 | `[New]`(shortmess `n`이 있어서 기본). 없으면 `[New File]` | bufwrite.c |
| 마지막 줄 개행 없음 | `[noeol]`(shortmess `i`). 없으면 `[Incomplete last line]` | fileio.c |
| 줄바꿈 형식 | `[dos]` `[unix]` `[mac]`(shortmess `x`). 없으면 `[dos format]` 등 | fileio.c |
| 변환 | `[converted]` `[NOT converted]` `[CONVERSION ERROR in line %ld]` | fileio.c |
| 읽기 오류 | `[Read errors]` | buffer.c |
| 편집 안 됨 | `[Not edited]` | buffer.c |
| 특수 | `[Device]` `[fifo]` `[socket]` `[New DIRECTORY]` `[Permission Denied]` | fileio.c |
| 마지막 변경 후 저장 안 함(`:ls` 등) | `[No write since last change]` | ex_cmds.c |
| 빈 버퍼 | `--No lines in buffer--` | globals.h |

### 9.2 파일 열기·저장·정보 메시지 형식

| 상황 | 문구 |
|---|---|
| 파일 열기(shortmess `l`) | `"file" 12L, 345B` |
| 파일 열기(shortmess에 l 없음) | `"file" 12 lines, 345 bytes` (1줄이면 `1 line, 1 byte`) |
| 존재하지 않는 파일 열기 | `"file" [New]` |
| 저장 | `"file" 3L, 20B written` |
| 새 파일 저장 | `"file" [New] 3L, 20B written` |
| `:w >>` | `"file" 3L, 20B appended` |
| noeol 저장 | `"file" [noeol] 3L, 20B written` |
| dos 저장 | `"file" [dos] 3L, 20B written` |
| 변경됨+저장 후 | `[+]`는 파일 정보(CTRL-G)에서만: `"file" [Modified] 12 lines --50%--` |
| CTRL-G(ruler on) | `"file" 12 lines --50%--` (1줄이면 `1 line --100%--`) |
| CTRL-G(ruler off) | `"file" line 6 of 12 --50%-- col 5` |
| CTRL-G 빈 버퍼 | `"file" --No lines in buffer--` |
| 변경 있음 + CTRL-G | `"file" [Modified] 12 lines --50%--`(shortmess `m`이면 ` [+]`) |
| 읽기 전용 CTRL-G | `"file" [readonly] 12 lines --50%--` |
| 이름 없는 버퍼 | `"[No Name]" --No lines in buffer--` |
| 인수 목록 | `(file 2 of 3)` / shortmess `f`면 `(2 of 3)` |

파일 정보 조립식 [buffer.c fileinfo]: `"{이름}"` + (변경: ` [Modified]`/` [+]`, 아니면 ` `) + `[Not edited]` + `[New]` + `[Read errors]` + `[readonly]` + (플래그가 하나라도 있으면 ` `) + 줄수 정보 + 인수 위치.
저장 메시지 조립식 [bufwrite.c]: `"{이름}"` + ` ` + `[New]` + `[noeol]` + `[dos]` 등 + ` 3L, 20B` + ` written`(또는 ` appended`). 사이 공백은 앞 항목이 있으면 한 칸.
`written` 문구는 shortmess에 `w`가 있으면 `[w]`, `W`가 있으면 아예 생략.

### 9.3 줄 수 보고 ('report' 기본 2, 변화 줄 수가 이 값보다 클 때만) [misc1.c][register.c][undo.c]

| 상황 | 문구 |
|---|---|
| 줄 삭제 | `3 fewer lines`, 1줄이면 `1 line less` |
| 줄 추가(put 등) | `3 more lines`, 1줄이면 `1 more line` |
| yank | `3 lines yanked`, 이름 지정 시 `3 lines yanked into "a`, 블록은 `block of 3 lines yanked` |
| 시프트 | `3 lines >ed 1 time`, `3 lines <ed 1 time` |
| 대소문자 등 | `3 lines changed` |
| 이동 | `3 lines moved` |
| 치환 | `5 substitutions on 3 lines`, `1 substitution on 1 line` |
| 중단 | `(Interrupted)` 덧붙음 |
| undo/redo | `3 fewer lines; before #2  4 seconds ago`, `1 line less; ...`, `2 more lines; after #1 ...`, `1 change; ...`, `4 changes; ...` |
| undo 한계 | `Already at oldest change` , `Already at newest change` |
| undo 없음 | `Nothing to undo` |

1줄 yank(`yy`)나 1~2줄 삭제는 report 이하라 메시지가 나오지 않는다. 문자 단위 한 줄 yank는 yanklines=0으로 취급.

### 9.4 E/W 코드 원문 [errors.h][fileio.c][message.txt]

자주 나올 것:

| 코드 | 문구 |
|---|---|
| E13 | `E13: File exists (add ! to override)` |
| E16 | `E16: Invalid range` |
| E17 | `E17: "%s" is a directory` |
| E19 | `E19: Mark has invalid line number` |
| E20 | `E20: Mark not set` |
| E21 | `E21: Cannot make changes, 'modifiable' is off` |
| E23 | `E23: No alternate file` |
| E24 | `E24: No such abbreviation` |
| E31 | `E31: No such mapping` |
| E32 | `E32: No file name` |
| E33 | `E33: No previous substitute regular expression` |
| E34 | `E34: No previous command` |
| E35 | `E35: No previous regular expression` |
| E37 | `E37: No write since last change` / `E37: No write since last change (add ! to override)` |
| E38 | `E38: Null argument` |
| E39 | `E39: Number expected` |
| E45 | `E45: 'readonly' option is set (add ! to override)` |
| E47 | `E47: Error while reading errorfile` |
| E73 | `E73: Tag stack empty` |
| E74 | `E74: Command too complex` |
| E77 | `E77: Too many file names` |
| E78 | `E78: Unknown mark` |
| E79 | `E79: Cannot expand wildcards` |
| E80 | `E80: Error while writing` |
| E84 | `E84: No modified buffer found` |
| E86 | `E86: Buffer %ld does not exist` |
| E87 | `E87: Cannot go beyond last buffer` |
| E88 | `E88: Cannot go before first buffer` |
| E89 | `E89: No write since last change for buffer %d (add ! to override)` |
| E90 | `E90: Cannot unload last buffer` |
| E92 | `E92: Buffer %d not found` |
| E93 | `E93: More than one match for %s` |
| E94 | `E94: No matching buffer for %s` |
| E95 | `E95: Buffer with this name already exists` |
| E134 | `E134: Cannot move a range of lines into itself` |
| E139 | `E139: File is loaded in another buffer` |
| E141 | `E141: No file name for buffer %ld` |
| E142 | `E142: File not written: Writing is disabled by 'write' option` |
| E145 | `E145: Shell commands and some functionality not allowed in rvim` |
| E147 | `E147: Cannot do :global recursive with a range` |
| E148 | `E148: Regular expression missing from :global` |
| E149 | `E149: Sorry, no help for %s` |
| E162 | `E162: No write since last change for buffer "%s"` |
| E163 | `E163: There is only one file to edit` |
| E164 | `E164: Cannot go before first file` |
| E165 | `E165: Cannot go beyond last file` |
| E166 | `E166: Can't open linked file for writing` |
| E173 | `E173: %d more file to edit` / `E173: %d more files to edit` |
| E186 | `E186: No previous directory` |
| E190 | `E190: Cannot open "%s" for writing` |
| E192 | `E192: Recursive use of :normal too deep` |
| E194 | `E194: No alternate file name to substitute for '#'` |
| E208 | `E208: Error writing to "%s"` |
| E209 | `E209: Error closing "%s"` |
| E210 | `E210: Error reading "%s"` |
| E211 | `E211: File "%s" no longer available` |
| E212 | `E212: Can't open file for writing` |
| E213 | `E213: Cannot convert (add ! to write without conversion)` |
| E325 | `E325: ATTENTION` (10장) |
| E348 | `E348: No string under cursor` |
| E349 | `E349: No identifier under cursor` |
| E353 | `E353: Nothing in register %s` |
| E354 | `E354: Invalid register name: '%s'` |
| E355 | `E355: Unknown option: %s` |
| E382 | `E382: Cannot write, 'buftype' option is set` |
| E384 | `E384: Search hit TOP without match for: %s` |
| E385 | `E385: Search hit BOTTOM without match for: %s` |
| E386 | `E386: Expected '?' or '/'  after ';'` |
| E387 | `E387: Match is on current line` |
| E388 | `E388: Couldn't find definition` |
| E389 | `E389: Couldn't find pattern` |
| E446 | `E446: No file name under cursor` |
| E471 | `E471: Argument required` |
| E474 | `E474: Invalid argument` |
| E475 | `E475: Invalid argument: %s` |
| E476 | `E476: Invalid command` |
| E477 | `E477: No ! allowed` |
| E478 | `E478: Don't panic!` |
| E479 | `E479: No match` |
| E480 | `E480: No match: %s` |
| E481 | `E481: No range allowed` |
| E482 | `E482: Can't create file %s` |
| E484 | `E484: Can't open file %s` |
| E485 | `E485: Can't read file %s` |
| E486 | `E486: Pattern not found` / `E486: Pattern not found: %s` |
| E487 | `E487: Argument must be positive` |
| E488 | `E488: Trailing characters` / `E488: Trailing characters: %s` |
| E492 | `E492: Not an editor command` (뒤에 `: ` + 입력한 명령줄이 붙어 `E492: Not an editor command: xxx`) |
| E493 | `E493: Backwards range given` |
| E494 | `E494: Use w or w>>` |
| E499 | `E499: Empty file name for '%' or '#', only works with ":p:h"` |
| E501 | `E501: At end-of-file` |
| E503 | `E503: "%s" is not a file or writable device` |
| E505 | `E505: "%s" is read-only (add ! to override)` |
| E512 | `E512: Close failed` |
| E514 | `E514: Write error (file system full?)` |
| E518 | `E518: Unknown option` (`:set foo`에서 이름이 붙음, 정확한 조립 미확인) |
| E519 | `E519: Option not supported` |
| E521 | `E521: Number required after =` |
| E538 | `E538: Pattern found in every line: %s` |
| E539 | `E539: Illegal character <%s>` |
| E662 | `E662: At start of changelist` |
| E663 | `E663: At end of changelist` |
| E664 | `E664: Changelist is empty` |
| E1513 | `E1513: Cannot switch buffer. 'winfixbuf' is enabled` |
| W10 | `W10: Warning: Changing a readonly file` |
| W11 | `W11: Warning: File "%s" has changed since editing started` |
| W12 | `W12: Warning: File "%s" has changed and the buffer was changed in Vim as well` |
| W13 | `W13: Warning: File "%s" has been created after editing started` |
| W14 | `W14: Warning: List of file names overflow` |
| W16 | `W16: Warning: Mode of file "%s" has changed since editing started` |

정규식 관련: `E50: Too many \z(`, `E51: Too many %s(`, `E53: Unmatched %s%%(`, `E54: Unmatched %s(`, `E55: Unmatched %s)`, `E59: Invalid character after %s@`, `E60: Too many complex %s{...}s`, `E61: Nested %s*`, `E62: Nested %s%c`, `E63: Invalid use of \_`, `E64: %s%c follows nothing`, `E65: Illegal back reference`, `E69: Missing ] after %s%%[`, `E70: Empty %s%%[]`, `E71: Invalid character after %s%%`, `E76: Too many [`, `E654: Missing delimiter after search pattern: %s`, `E682: Invalid search pattern or delimiter`, `E146: Regular expressions can't be delimited by letters`, `E10: \ should be followed by /, ? or &`, `E401: Pattern delimiter not found: %s`, `E402: Garbage after pattern: %s`. (`%s`는 `\`일 때 magic에 따라 `\` 또는 빈 문자열.)

그 밖의 입력 오류: `E15: Invalid expression: "%s"`, `E29: No inserted text yet`, `E30: No previous command line`, `E42: No Errors`, `E49: Invalid scroll size`, `E75: Name too long`, `E91: 'shell' option is empty`, `E170: Missing :endwhile`, `E174: Command already exists: add ! to replace it: %s`, `E183: User defined commands must start with an uppercase letter`, `E184: No such user-defined command: %s`, `E464: Ambiguous use of user-defined command`, `E470: Command aborted`, `E472: Command failed`, `E510: Can't make backup file (add ! to write anyway)`.

시뮬레이터에서 쓸 문구 우선순위: E37, E32, E492, E486, E21, E212(권한 없음), E45(읽기 전용 :w), E13(`:w existing`), E484/E485(읽을 수 없는 파일), E23, E16, E20, E78, E353, E354, E355/E518, E474/E475, E488, E471, E481, E477, E384/E385, E35, E33, E134, E162, E89, W10.
읽기 전용 파일 첫 수정 시 W10 경고가 상태줄에 뜬다: `W10: Warning: Changing a readonly file`(bufwrite 호출 쪽에서 첫 변경 때 한 번).

Linux 권한 관련(파일 열기): 존재하지 않음 `"file" [New]`, 디렉터리 `"dir" is a directory`(소스상 `E17: "%s" is a directory`), 읽기 권한 없음 `"file" [Permission Denied]`, 쓰기 권한 없음 `E212: Can't open file for writing`.

---

## 10. 스왑파일 안내 (E325) [memline.c][usr_11]

### 10.1 이름
`.{파일명}.swp`(같은 디렉터리, 유닉스). 이미 있으면 `.swo`, `.swn`...로 끝 글자를 하나씩 줄여 `.saa`까지(그래도 없으면 `E326`). 파일 편집이 끝나면 삭제. `:swapname`으로 확인 [recover.txt 요약].

### 10.2 화면 원문 (소스 attention_message + swapfile_info 조립)

빈 줄 포함 그대로. `<...>` 는 값. 'shortmess'의 `A`가 있으면 이 메시지를 안 낸다.

```
E325: ATTENTION
Found a swap file by the name ".main.c.swp"
          owned by: <user>   dated: <Mon Dec 16 10:23:45 2026>
         file name: ~/work/main.c
          modified: YES
         user name: <user>   host name: <host>
        process ID: <1234> (STILL RUNNING)
While opening file "main.c"
             dated: <Mon Dec 16 09:50:02 2026>

(1) Another program may be editing the same file.  If this is the case,
    be careful not to end up with two different instances of the same
    file when making changes.  Quit, or continue with caution.
(2) An edit session for this file crashed.
    If this is the case, use ":recover" or "vim -r main.c"
    to recover the changes (see ":help recovery").
    If you did this already, delete the swap file ".main.c.swp"
    to avoid this message.

```

변형:
- 원본 파일이 없으면 `While opening file "x"` 다음 줄이 `      CANNOT BE FOUND`.
- 스왑 파일이 원본보다 오래됐으면 `dated:` 줄 끝에 `      NEWER than swap file!`.
- `modified:` 값은 `YES` 또는 `no`.
- `file name:` 값이 비면 `[No Name]`.
- `user name:` 이 없으면 `host name:` 줄이 새 줄 `         host name: `로 시작.
- `process ID:` 는 PID가 0이 아닐 때만. 프로세스가 살아 있으면 ` (STILL RUNNING)`.
- 스왑이 Vim 3.0이면 `         [from Vim version 3.0]`, 스왑이 아니면 `         [does not look like a Vim swap file]`, 다른 컴퓨터용이면 `\n         [not usable on this computer]`.
- 소유자 이름을 못 얻으면 `             dated: ` 로 시작.

### 10.3 프롬프트 (콘솔)

```
Swap file ".main.c.swp" already exists!
[O]pen Read-Only, (E)dit anyway, (R)ecover, (D)elete it, (Q)uit, (A)bort:
```

- 프로세스가 아직 실행 중이면 `(D)elete it`이 빠진다: `[O]pen Read-Only, (E)dit anyway, (R)ecover, (Q)uit, (A)bort:`.
- 소스 라벨 순서는 `&Open Read-Only`, `&Edit anyway`, `&Recover`, `&Delete it`, `&Quit`, `&Abort`. 콘솔 대화상자는 첫 항목을 대괄호로 표시한다. 정확한 한 줄 조립 형태는 usr_11 문서의 표기를 따랐다(문서는 `(Q)uit, (A)bort, (D)elete it` 순서로 적혀 있어 소스 순서와 다르다). 어느 쪽이 실제 화면인지는 미확인.
- GUI 창 제목: `VIM - ATTENTION`.

| 선택 | 동작 |
|---|---|
| `O` | 읽기 전용으로 열기('readonly' 설정) |
| `E` | 그대로 편집. 같은 파일을 두 인스턴스가 편집할 위험 |
| `R` | 스왑에서 복구 |
| `D` | 스왑 삭제 후 편집 |
| `Q` | 종료 |
| `A` | 중단. 나머지 명령도 취소(스크립트용) |
| `<Esc>` `CTRL-C` | 선택 취소 (미확인) |

### 10.4 복구 메시지 [usr_11]

```
Using swap file ".main.c.swp"
Original file "~/work/main.c"
Recovery completed. You should check if everything is OK.
(You might want to write out this file under another name
and run diff with the original file to check for changes)
You may want to delete the .swp file now.
```
내용이 같으면 `Recovery completed. Buffer contents equals file contents.`
기타: `Swap files found:`, `Found a swap file that is not useful, deleting it`(verbose), `E768: Swap file exists: %s (:silent! overrides)`, `E303: Unable to open swap file for "%s", recovery impossible`.

---

## 11. 시작 화면 (인수 없이 `vim`) [version.c]

### 11.1 원문 배열 (Vim 9.0.0000 태그)

```
VIM - Vi IMproved

version 9.0.<patch>
by Bram Moolenaar et al.
Vim is open source and freely distributable

Help poor children in Uganda!
type  :help iccf<Enter>       for information 

type  :q<Enter>               to exit         
type  :help<Enter>  or  <F1>  for on-line help
type  :help version9<Enter>   for version info
```

- 줄 3은 `version ` 뒤에 실제 버전 문자열(`9.0.xxxx`)이 붙는다. 모든 줄은 가운데 정렬(`do_intro_line`).
- 'compatible'일 때만 아래가 추가: 빈 줄, `Running in Vi compatible mode`, `type  :set nocp<Enter>        for Vim defaults`, `type  :help cp-default<Enter> for info on this`.
- 4번째 줄 `by Bram Moolenaar et al.` 뒤에 `MODIFIED_BY` 정의 시 `Modified by <이름>` 줄이 하나 더 들어간다(배포판 빌드).
- 시간(`time(NULL)`의 비트)에 따라 4번 중 2번은 `Help poor children in Uganda!`/`type  :help iccf<Enter>       for information `이 그대로, 1번은 `Sponsor Vim development!` + `type  :help sponsor<Enter>    for information `, 1번은 `Become a registered Vim user!` + `type  :help register<Enter>   for information `(9.0 판)로 바뀐다.
- 최신 master는 `iccf` 줄이 `type  :help Kuwasha<Enter>    for information `로 바뀌고 sponsor 쪽 문구는 `Sponsor Vim development!`만 남는다(`Become a registered Vim user!`는 없음). 사용자가 요청한 "`:help iccf<Enter> for information`"은 9.0 계열 원문과 일치.
- 표시 조건: 인수 없이 시작하고 버퍼가 비어 있을 때, 화면이 `Rows` 기준 시작 행 `blanklines/2 >= 2`이고 `Columns >= 50`일 때(또는 `:intro`). `shortmess`의 `I`가 있으면 안 보임. 화면이 다시 그려지면(입력 등) 사라진다.
- 세로 위치: `blanklines = Rows - (줄 수 - 1)`, nocompatible이면 +4, 시작 행 = `blanklines / 2`. 24행 터미널에서 대략 5~6행째부터 출력.
- `:intro`로 다시 표시하며 뒤에 `Press ENTER or type command to continue`가 붙는다.

### 11.2 빈 버퍼 화면

- 1행은 빈 줄(커서 위치, 상태: 줄 0). 그 아래 모든 행에 `~`(NonText 하이라이트, 파란색)가 열 1에 하나씩 표시. 시작 화면 문구는 이 `~` 위에 겹쳐 그려진다.
- 맨 아래 줄: 'ruler' on이면 오른쪽에 `0,0-1          All`. 'showmode'가 on이어도 Normal에서는 비어 있음.
- 파일이 있는 버퍼에서 마지막 줄 아래 빈 행도 `~`.
- 루러 형식 [drawscreen.c]: `{줄},{열}` (바이트 열과 화면 열이 다르면 `{열}-{화면열}`, 예 탭 뒤 `1,2-9`) + 공백 채움 + `All`/`Top`/`Bot`/`NN%`. 표준 루러 폭 18칸(COL_RULER 17 + 1)이고 상태줄이 없으면 명령줄 오른쪽 끝에서 18칸 안. 빈 버퍼는 줄 `0`, 빈 줄은 열 `0-1`.
- 파일을 열면 그 줄이 `"file" 12L, 345B`로 아래 줄에 표시.

---

## 12. 시뮬레이터 구현 시 참고

- 모드는 Normal / Insert / Replace / Visual(문자·줄·블록) / Command-line 5개면 충분. Select, Ex 모드, Operator-pending 표시는 생략 가능(pending은 showcmd 칸에 입력 중인 키로 표현).
- `:q`에서 변경이 있으면 `E37: No write since last change (add ! to override)` 한 줄이 명령줄에 빨간 글씨로 나오고 편집 상태 유지.
- 메시지 우선순위: `-- INSERT --`는 같은 줄에 보이다가 `<Esc>` 후 지워진다. 파일 정보 메시지(`"file" 12L, 345B`)는 다른 명령 입력 전까지 남는다(keep_msg).
- 한 번에 바뀐 줄 수가 'report'(2) 이하면 `3 fewer lines`류 메시지는 없다. `dd`는 메시지 없음, `3dd`부터 `3 fewer lines`.
- 개별 줄 `u`의 메시지는 항상 `N change(s)/line less/...; before #N  시간` 형태를 낸다(shortmess `u`가 없으므로).
- 정확도 높음: 9, 10, 11장(소스 직접 인용). 낮음("(미확인)" 표기): `:sort`, `:startinsert`, `gI`, `cw` 특수 규칙, `;`의 `t` 반복, 스왑 프롬프트 한 줄 조립, `:set foo` 오류 문구 조립.
- 스왑파일은 이 시뮬레이터에서 파일 기반 상태(예: `.name.swp` 가상 파일)가 필요하다. 원본이 리눅스 이관 후 실제 Vim과 비교할 때는 `vim -u NONE`(vimrc 없음, compatible 모드)에서는 showmode·ruler가 꺼지므로 `vim -u DEFAULTS`로 비교.
