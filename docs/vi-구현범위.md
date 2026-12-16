# vi/vim 구현 범위

대상: `src/vi/` (편집기 코어). ○ 구현, △ 일부만 구현(차이를 적음), × 미구현.
기준 문서: `docs/research/vi-A-명령.md`, `vi-B-OS별.md`, `vi-C-학습.md`.
테스트: `node tests/vi/editor.test.js` (519건).

## 모드

| 항목 | 상태 | 비고 |
|---|---|---|
| Normal, Insert, Replace(R) | ○ | |
| Visual v, V, Ctrl-v | ○ | vi 풍미에서는 꺼짐 |
| 명령줄(: / ?) | ○ | 기록(Up/Down), Ctrl-r Ctrl-w, Ctrl-u/w |
| 연산자 대기(operator-pending) | ○ | showcmd 칸에 입력 중인 키 표시 |
| 가상 바꾸기 gR | △ | R 과 같게 동작(탭 폭 처리 생략) |
| Select 모드 gh gH | × | |
| Ex 모드(Q) | × | 안내 메시지만 |
| 창 분할(:split :vsplit :new 등) | × | 지원하지 않는다는 메시지 |

## 이동

| 항목 | 상태 | 비고 |
|---|---|---|
| h j k l, 방향키, Backspace, Space | ○ | whichwrap 반영 |
| 0 ^ $ g_ + - _ \| Home End Enter | ○ | |
| w W b B e E ge gE | ○ | vim 소스 포팅(문자 종류, 빈 줄 규칙) |
| f F t T ; , | ○ | cpo 의 ; 동작은 기본값만 |
| gg G {n}G H M L | ○ | startofline 반영 |
| % (matchpairs) | ○ | |
| ( ) { } [[ ]] [] ][ | ○ | |
| [( [{ ]) ]} | ○ | |
| Ctrl-d u f b e y, PageUp/Down | ○ | |
| ' ` 마크 a-z A-Z [ ] < > ' ^ . " | ○ | 줄 변경에 따라 자동 보정 |
| Ctrl-o Ctrl-i(Tab) g; g, | ○ | 점프 목록, 변경 목록 |
| gj gk g0 g^ g$ | △ | 화면 줄이 아닌 논리 줄 기준 |
| z-계열 zt zz zb z<CR> z. z- | ○ | |
| 접기 zo zc za zR zM 등 | × | 키는 받고 아무 일도 하지 않는다 |

## 편집

| 항목 | 상태 | 비고 |
|---|---|---|
| i a I A o O gI gi s S C x X D Y | ○ | 개수 반복 포함 |
| r{c} r<CR> R ~ g~ gu gU g? | ○ | tildeop 지원 |
| d c y < > = ! gq gw | ○ | 강제 모션 v V Ctrl-v 포함 |
| = (들여쓰기) | △ | 중괄호/괄호 깊이만 계산(cindent 아님) |
| gq 서식 | △ | textwidth 기준 단어 줄바꿈, 주석 서식 없음 |
| p P gp gP ]p [p | ○ | 문자/줄/블록 레지스터 |
| J gJ | ○ | joinspaces 반영 |
| u Ctrl-r U . | ○ | vi 풍미에서 u 는 토글, Ctrl-r 없음 |
| Ctrl-a Ctrl-x | ○ | 십진, 16진, 2진, 8진(nrformats) |
| q{r} @{r} @@ @: | ○ | 매크로는 vi 풍미에서 꺼짐 |
| & g& | ○ | |
| 텍스트 오브젝트 iw aw iW aW is as ip ap ib ab iB aB i( a( i[ a[ i{ a{ i< a< it at i" a" i' a' i` a` | ○ | vi 풍미에서 꺼짐 |
| Visual: d x X D y Y c s C S R J gJ u U ~ > < = ! gq gw p P I A o O r : gv Ctrl-a Ctrl-x g Ctrl-a | ○ | 블록 I/A/c/$ 포함, `.` 반복은 같은 크기로 |
| Insert 의 Ctrl-w u t d r v q o n p a e y @ [ c h j m | ○ | Ctrl-x 하위 모드 × |
| Insert 의 Ctrl-k(다이그래프) | × | |
| 자동 들여쓰기 autoindent, smartindent | ○ / △ | smartindent 는 `{` 뒤 들여쓰기만 |
| textwidth 자동 줄바꿈, softtabstop, expandtab | ○ | |
| 단어 완성 Ctrl-n Ctrl-p | △ | 현재 버퍼의 키워드만 |
| 레지스터 " 0-9 a-z A-Z - _ . : % # / * + | ○ | * 과 + 는 이름 없는 레지스터로 대체 |

## 검색

| 항목 | 상태 | 비고 |
|---|---|---|
| / ? n N * # g* g# gn gN gd | ○ | 오프셋 e s b +n -n, `;` 연결 검색 |
| 정규식 magic \v \m \M \V | ○ | JS RegExp 로 번역 |
| \< \> \zs \ze \@= \@! \@<= \{n,m} \{-} \( \) \\| \1 \c \C 문자 클래스 | ○ | |
| 여러 줄 패턴 \n | ○ | 버퍼 전체를 이어 붙여 검색 |
| \%V \%[] \%d123 \%^ \%$ 등 드문 항목 | △ | 일부만. 미지원 항목은 오류 메시지 |
| hlsearch incsearch ignorecase smartcase wrapscan magic | ○ | |
| 검색 메시지(E486, E384, E385, search hit BOTTOM) | ○ | vi 풍미는 짧은 문구 |

## Ex 명령 (98개 이름)

| 항목 | 상태 | 비고 |
|---|---|---|
| 범위 `N . $ % 'm /pat/ ?pat? \/ \? \& +n -n , ;` | ○ | |
| :w :w! :w {file} :w >> :{range}w :wq :x :q :q! :qa :wa :wqa :xa :up | ○ | |
| :e :e! :e {file} :enew :r :r! :sav :f :ls :b :bn :bp :bd :bf :bl | ○ | 버퍼 여러 개 지원 |
| :s (플래그 g c i I n & r e p # l, 개수, ~ & \u \U \l \L \e \E \r \n \0-\9) | ○ | :s///c 확인 프롬프트 |
| :& :&& :~ | ○ | |
| :g :v :g! | ○ | 보조 명령은 어떤 Ex 명령이든 가능 |
| :d :y :pu :m :t :co :j :> :< :normal :k :mark :marks :reg :di | ○ | |
| :sort (! n u i r x o b f) | △ | 기본 비교와 주요 플래그 |
| :retab :left :right :center | ○ | |
| :u :red :earlier :later :undol | ○ | |
| :noh :set(모든 형식 no inv ? & ! = += -= ^=) :setl :setg | ○ | |
| :!cmd :{range}!cmd :r !cmd | ○ | io.run 필요(비동기) |
| :ver :help :intro :pwd :cd :jumps :changes :startinsert :stopinsert :echo | ○ / △ | :help 는 짧은 안내만 |
| :source :mksession :syntax :digraphs | △ | 받고 무시하거나 간단한 메시지 |
| :map :abbreviate :autocmd :function :let :if :for 등 스크립트 | × | E492 |
| :split :vsplit :new :only :close :wincmd | × | 지원하지 않는다는 메시지 |
| :cquit :suspend :stop | △ | 종료 코드 보관 / 무시 |
| 알 수 없는 명령 | ○ | `E492: Not an editor command: xxx` (vi 는 `xxx: Not an editor command`) |

## 옵션

○ 구현: autoindent autowrite background backspace backup binary cindent cmdheight colorcolumn compatible cpoptions cursorcolumn cursorline display edcompatible encoding endofline errorbells expandtab fileencoding fileformat fixendofline formatoptions hidden history hlsearch ignorecase incsearch iskeyword joinspaces laststatus lazyredraw list listchars magic matchpairs mesg modifiable modified mouse novice nrformats number numberwidth paste prompt readonly redraw relativenumber report ruler scroll scrolloff shiftround shiftwidth shortmess showcmd showmatch showmode sidescroll smartcase smartindent softtabstop startofline swapfile syntax tabstop terse textwidth tildeop undolevels warn whichwrap wildmenu wrap wrapmargin wrapscan write

△ 값은 저장·표시하지만 동작이 없는 것: autowrite backup cindent colorcolumn cursorcolumn display(truncate 만) errorbells lazyredraw mesg mouse novice prompt redraw showmatch sidescroll swapfile syntax terse wildmenu. (cursorline 은 밑줄로만 표시)

× 목록에 없는 옵션은 `E518: Unknown option: xxx`.

## 화면

| 항목 | 상태 | 비고 |
|---|---|---|
| 줄 번호 number relativenumber, 폭 numberwidth | ○ | |
| 긴 줄 wrap, 마지막 줄이 걸치면 `@@@`(display=truncate) 또는 `@` | ○ | |
| nowrap 가로 스크롤 | ○ | 커서가 벗어나면 가운데로 |
| 탭 펼침, list 모드(`^I`, `$`), 제어문자 `^X` | ○ | |
| 전각 문자 2칸, 줄 끝 걸침 시 `>` 채움 | ○ | 서로게이트 쌍(이모지)은 한 칸씩 |
| `~` 빈 줄(파란색) | ○ | |
| 커서 칸 반전(`\x1b[7m`), 비주얼 선택, hlsearch 강조 | ○ | |
| ruler(`1,1           All` 18칸), Top/Bot/NN% | ○ | 탭 뒤 `1,2-9`, 빈 줄 `0-1`, 빈 버퍼 `0,0-1` |
| showmode `-- INSERT --` `-- REPLACE --` `-- VISUAL (LINE/BLOCK) --` `-- (insert) --`, recording @a | ○ | |
| showcmd(입력 중인 키, 비주얼 선택 크기) | ○ | vim 만 |
| Press ENTER or type command to continue | ○ | 출력이 길면 위로 밀어 올림 |
| 시작 화면 | ○ | 어떤 키든 누르면 사라짐. 24행 기준 6행째부터 |
| laststatus=2 상태줄 | ○ | 창은 하나뿐 |
| vi 풍미 showmode(`INPUT MODE` `APPEND MODE` `OPEN MODE` `CHANGE MODE` `REPLACE MODE`) | △ | 문구는 문헌 기준, 위치는 오른쪽 아래(미확인) |
| 색 구문 강조, 접기 표시, 부호 열 | × | |
| 마우스 | × | |

## 풍미 차이

| 항목 | vim | vim-tiny | vi |
|---|---|---|---|
| compatible | 꺼짐 | 켜짐 | 켜짐 |
| backspace | indent,eol,start | 빈 값 | 빈 값 |
| scrolloff | 5 | 0 | 0 |
| incsearch / showcmd | 켜짐 | 꺼짐 | 꺼짐 |
| u | 여러 단계, Ctrl-r 로 다시 실행 | 같음 | 토글, Ctrl-r 없음 |
| Visual, 텍스트 오브젝트, g-계열, `*` `#`, Ctrl-a/x, 매크로 | 있음 | 있음 | 없음(벨) |
| 메시지 | `E37: ...` 형식 | 같음 | `E` 번호 없는 짧은 문구 |
| report | 2 | 2 | 5 |

## 입출력 연결

| io 함수 | 쓰임 |
|---|---|
| write(path, text, {append}) | :w 계열. 문자열을 돌려주면 오류 메시지 |
| read(path), exists(path) | :e :r :sav |
| run(cmd, stdin) → Promise | :! :r! 필터. 사용하는 키 입력만 Promise 를 돌려준다 |
| listFiles() | 경로 완성(현재 미사용) |

## 연습 모드

`src/vi/practice.js`: 과제 30개(`{id,title,goal,start,check(text),hint,solution,vimOnly}`), 키 문자열 변환 `keysOf`, 결과 출력 `gradeResult`.
`vimOnly` 과제는 vi 풍미에서 풀 수 없다(텍스트 오브젝트, 비주얼, 매크로). 테스트는 모든 과제를 실제 키 입력으로 풀어 검증한다.
