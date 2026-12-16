# vi/vim 학습 조사 (C: 학습·연습 과제)

조사일 2026-12-16. 코드는 수정하지 않았다. 출처는 각 항목 끝 또는 맨 아래 목록에 둔다.
표시: [확인] = 이번에 페이지에서 직접 확인, [지식] = 페이지로 확인하지 못해 기존 지식으로 적음(구현 전 vim 9 실물로 재확인 필요).

---

## 1. 학습 순서와 단계별 키 목록

사이트에 넣을 기준 순서. vimtutor 1장(1.1~1.7), Vim 사용자 매뉴얼 usr_02~04, 한글 자료(ZDNet, it-server-room, 레드햇 한글 블로그)의 순서를 겹쳐 정리했다.
공통 흐름은 "모드 이해 → 입력/저장/종료 → 이동 → 삭제·되돌리기 → 검색 → 연산자+모션 → 비주얼 → ex/설정"이다.

### 단계 0. 생존 키 (첫 5분)
| 키 | 동작 |
|---|---|
| `vi 파일명` | 파일 열기 |
| `i` | 커서 앞에 입력 시작 (입력 모드) |
| `Esc` | 명령 모드로 복귀. 헷갈리면 두 번 누른다 |
| `:wq` / `ZZ` / `:x` | 저장 후 종료 |
| `:q!` | 저장하지 않고 종료 |
| `u` | 직전 변경 취소 |
| `:help` | 도움말 |
- usr_02는 생존 키를 `Esc`, `u`, `:q!`, `:help` 4개로 잡는다 [확인]. 평범한 `:q`는 수정 후 E37로 거부된다 [확인].
- 한글 자료도 "열기 → i → 수정 → Esc → :wq, 실수하면 :q!" 흐름이 거의 같다 [확인: velog, 레드햇].

### 단계 1. 기본 편집
| 키 | 동작 |
|---|---|
| `h j k l` | 좌 하 상 우 (방향키도 됨) |
| `x` / `X` | 커서 글자 / 앞 글자 삭제 |
| `a` `A` | 커서 뒤 / 줄 끝에서 입력 |
| `I` | 줄 첫 글자 앞에서 입력 |
| `o` `O` | 아래 / 위에 새 줄 열고 입력 |
| `dd` | 줄 삭제 |
| `r글자` | 한 글자 바꾸기 |
| `J` | 다음 줄을 현재 줄에 붙이기 |
| `u` / `Ctrl-R` | 취소 / 다시 실행 |
| `U` | 그 줄에서 한 변경 전부 취소 |
| `3x`, `9k` | 숫자 + 명령 (반복) |
| `yy`, `p`, `P` | 줄 복사, 아래/위 붙여넣기 |
| `:w` | 저장 |
- usr_02 순서: i/Esc → hjkl → x → dd → J → u/Ctrl-R/U → a/o/O → 카운트 → 종료 → 도움말 [확인].

### 단계 2. 이동과 검색
| 분류 | 키 |
|---|---|
| 단어 | `w` `b` `e` `ge`, 대문자 `W B E`(공백 기준) |
| 줄 안 | `0` `^` `$` |
| 글자 찾기 | `f글자` `F글자` `t글자` `T글자`, `;` `,` |
| 괄호 | `%` |
| 줄 이동 | `gg` `G` `33G` `50%` `H` `M` `L` |
| 현재 위치 | `Ctrl-G`, `:set number`, `:set ruler` |
| 스크롤 | `Ctrl-F` `Ctrl-B` `Ctrl-D` `Ctrl-U` `Ctrl-E` `Ctrl-Y`, `zz` `zt` `zb` |
| 검색 | `/문자열` `?문자열` `n` `N` `*` `#` |
| 되돌아가기 | `` `` `` , `Ctrl-O` `Ctrl-I`, `ma` + `` `a `` / `'a` |
- usr_03의 10개 절(단어 이동, 줄 처음/끝, 글자 찾기, 괄호, 줄 지정, 위치 확인, 스크롤, 검색, 패턴, 마크)을 그대로 쓸 수 있다 [확인].
- 문단·문장(`{ } ( )`)은 한글 자료(ZDNet, wikibooks)에서 단어 이동 다음에 소개한다 [확인].

### 단계 3. 연산자 + 모션
| 항목 | 키 |
|---|---|
| 연산자 | `d` 삭제, `c` 변경(삭제 후 입력), `y` 복사, `>` `<` 들여쓰기, `gU` `gu` `~` 대소문자 |
| 조합 | `dw` `de` `d$` `d0` `dG` `dgg` `d2w` `2dd` `c$` `cw` `y$` `yw` |
| 줄 단축 | `D`=`d$`, `C`=`c$`, `s`=`cl`, `S`=`cc`, `dd` `cc` `yy` `>>` |
| 반복 | `.` (직전 변경 반복) |
| 텍스트 객체 | `iw aw` `is as` `ip ap` `i( a(` `i" a"` `i{ a{` `it at` |
| 붙이기 | `p` `P`, 레지스터 `"ayy` `"ap` |
- usr_04는 "연산자+모션 → c → 단축(x X D C s S) → 카운트 → `.` → 비주얼 → 텍스트 객체 → 복사/붙여넣기 → R" 순서 [확인].
- 설명 방식은 "동사(d, c, y) + 명사(모션, 객체)" 비유가 한글 자료에서도 쓰인다 (daleseo: `ci(` 예) [확인].

### 단계 4. 비주얼과 매크로
| 키 | 동작 |
|---|---|
| `v` `V` `Ctrl-V` | 글자 / 줄 / 사각형 선택 |
| 선택 후 | `d` `y` `c` `>` `<` `~` `u` `U` `J` `o`(끝 바꾸기) |
| 블록 입력 | `Ctrl-V` 선택 후 `I` 또는 `A` 로 입력, `Esc` 로 전체 적용 |
| 매크로 | `qa` … `q`, `@a`, `@@`, `3@a` |
| 레지스터 | `:reg`, `"0` `"-` `"_` |
- showcmd 칸에 비주얼 크기가 표시된다 (글자 수 / 줄 수 / `{줄}x{칸}`) [확인: vimhelp options 'showcmd'].
- vim-adventures는 매크로를 유료 챌린지 쪽에서만 가르친다 [확인].

### 단계 5. ex 명령과 설정
| 명령 | 동작 |
|---|---|
| `:w 이름` `:wq` `:x` `:q!` `:e!` `:e 파일` `:r 파일` | 파일 |
| `:!cmd` `:r !cmd` | 외부 명령 (vimtutor 1.5) |
| `:s/old/new/` `:s/old/new/g` `:%s/old/new/gc` `:2,4s/…/…/` | 치환 |
| `:g/패턴/d` `:v/패턴/d` | 패턴 줄 처리 |
| `:m` `:t` `:d` `:y` `:>` `:normal` | 줄 이동·복사·삭제 |
| `:set ic hls is nu ai et ts=4 sw=4 paste` | 옵션 |
| `:noh` | 검색 강조 끄기 |
| `:sp` `:vsp` `:n` `:prev` `:ls` `:b` | 창·버퍼 |
- vimtutor 1.6의 옵션은 `ic`(대소문자 무시), `hls`, `is`(점진 검색), `\c` [확인].
- ZDNet 글은 `ts=4 sw=4 ai et cindent syntax on` 같은 vim 설정을 마지막 단원에 둔다 [확인].
- 사이트 범위 제안: 0~3단계는 필수, 4는 비주얼(v, V)+매크로 기본, 5는 `:s` `:g` `:set` 일부만.

---

## 2. 한국어 용어, 설명 방식, 한글 치트시트

### 용어
| 한글 | 영문 | 비고 |
|---|---|---|
| 명령 모드 (= 일반 모드) | command / normal mode | vi 시작 시 기본. 글자 입력 불가 |
| 입력 모드 (= 삽입 모드) | input / insert mode | `i a o` 등으로 진입, `Esc` 로 복귀 |
| 마지막 행 모드 (= ex 모드, 콜론 모드) | last line / ex mode | `:` 로 진입. 저장·종료·치환 |
| 비주얼 모드 (= 선택 모드) | visual mode | vim 전용. 일부 자료만 4번째 모드로 소개 |
- 위 세 모드 용어는 위키독스·it-server-room·ZDNet이 공통으로 쓴다 (it-server-room: "명령 모드(Command Mode)"처럼 영문 병기) [확인].
- ZDNet은 "명령어 모드 / 입력 모드"로 표기하고 ex를 "줄 단위 명령 체계"로 설명한다 [확인]. 레드햇 한글 블로그는 "명령 모드 / 삽입 모드"로 모드를 둘만 소개한다 [확인].
- 한 자료는 모드를 명령·입력·EX·비주얼 4개로 센다 (위키독스 검색 요약) [확인].
- 기타 용어: yank = 복사, put = 붙여넣기, 커서, 버퍼, 레지스터, 줄, 단어, 문단.
- 사이트에서는 "명령 모드 / 입력 모드 / 마지막 행 모드"를 기본 용어로 쓰고, 화면 하단 표시(`-- INSERT --`, `-- 끼워넣기 --`)는 vim 쪽 표기와 맞춰 둘 것.

### 한글 자료의 설명 방식
1. 개념(모드)을 먼저 설명하고 키 목록으로 들어간다 (it-server-room, 레드햇, ZDNet).
2. 목록은 "범주별 표" (모드 전환, 이동, 삭제, 복사/붙여넣기, 저장/종료) 형식이 가장 흔하다.
3. 명령 옆에 `# 설명` 주석을 붙이거나, `예제 / 실전 예제` 코드 블록을 둔다 (it-server-room).
4. "열기 → i → 수정 → Esc → :wq" 한 줄 흐름을 먼저 외우게 한다 (velog).
5. "헷갈리면 Esc" 를 반복한다 (레드햇, 위키독스).
6. 학습 동기: "초반 학습 곡선은 있지만 익숙해지면 빠르다".
7. 연습용으로는 vimtutor, Vim Adventures를 추천한다 (daleseo, velog).
- 우리 사이트 적용: 이 흐름에서 3, 4번(한 줄 흐름 + 예제)을 가져오고 "힌트 → 정답 키" 2단계 공개를 권한다.

### 한글 치트시트 표 (사이트용 초안)
**모드 전환**
| 키 | 동작 |
|---|---|
| `i` / `a` | 커서 앞 / 뒤에서 입력 |
| `I` / `A` | 줄 처음 / 끝에서 입력 |
| `o` / `O` | 아래 / 위에 새 줄 |
| `R` | 덮어쓰기 입력 |
| `Esc` | 명령 모드로 |
| `:` | 마지막 행 모드로 |
| `v` `V` `Ctrl-V` | 글자 / 줄 / 블록 선택 |

**이동**
| 키 | 동작 |
|---|---|
| `h j k l` | 좌 하 상 우 |
| `w` `b` `e` | 다음 단어 / 이전 단어 / 단어 끝 |
| `0` `^` `$` | 줄 처음 / 첫 글자 / 줄 끝 |
| `gg` `G` `{n}G` | 첫 줄 / 마지막 줄 / n번 줄 |
| `{` `}` | 이전 / 다음 문단 |
| `%` | 짝 괄호 |
| `Ctrl-F` `Ctrl-B` | 한 화면 아래 / 위 |
| `Ctrl-D` `Ctrl-U` | 반 화면 아래 / 위 |
| `H` `M` `L` | 화면 위 / 가운데 / 아래 |

**편집**
| 키 | 동작 |
|---|---|
| `x` | 글자 삭제 |
| `dd` | 줄 삭제 |
| `dw` `d$` `D` | 단어 / 줄 끝까지 삭제 |
| `cw` `cc` `C` | 단어 / 줄 / 줄 끝 바꾸기 |
| `r` | 한 글자 바꾸기 |
| `J` | 줄 합치기 |
| `.` | 직전 변경 반복 |
| `u` / `Ctrl-R` | 취소 / 다시 실행 |
| `>>` `<<` | 들여쓰기 / 내어쓰기 |

**복사·붙여넣기**
| 키 | 동작 |
|---|---|
| `yy` `yw` `y$` | 줄 / 단어 / 줄 끝까지 복사 |
| `p` `P` | 뒤(아래) / 앞(위)에 붙여넣기 |
| `dd` 후 `p` | 줄 잘라 옮기기 |

**검색·치환**
| 키 | 동작 |
|---|---|
| `/문자열` `?문자열` | 앞으로 / 뒤로 검색 |
| `n` `N` | 같은 / 반대 방향 다음 결과 |
| `*` `#` | 커서 단어를 앞으로 / 뒤로 검색 |
| `:s/a/b/` | 현재 줄 첫 번째 치환 |
| `:%s/a/b/g` | 파일 전체 치환 |
| `:%s/a/b/gc` | 확인하며 치환 |
| `:noh` | 검색 강조 끄기 |

**저장·종료**
| 키 | 동작 |
|---|---|
| `:w` | 저장 |
| `:q` | 종료 (수정했으면 거부됨) |
| `:wq` `:x` `ZZ` | 저장 후 종료 |
| `:q!` | 저장 없이 종료 |
| `:w 이름` | 다른 이름으로 저장 |
| `:e!` | 마지막 저장 상태로 되돌리기 |

---

## 3. vimtutor 레슨 1~7 구조 (연습 모드 설계 참고)

vim 9 의 `tutor1` 은 "Chapter 1"로 1.1~1.7 일곱 레슨이고, 맨 뒤에서 2장(레지스터, 마크, 텍스트 객체)을 안내한다 [확인]. 옛 vimtutor는 "Lesson 1~7"이라 부르며 내용은 같다.

| 레슨 | 제목 | 핵심 키 | 연습 줄 스타일 (원문 표본) |
|---|---|---|---|
| 1.1 | 이동, 종료, 편집, 저장 | `hjkl` `:q!` `x` `i` `A` `:wq` | `---> The ccow jumpedd ovverr thhe mooon.` (글자 중복 삭제) / `---> There is text misng this .` (빠진 글자 삽입) |
| 1.2 | 삭제, 카운트, 취소 | `dw` `de` `d$` `dd` `2dd` `d2w` `0` `u` `U` `Ctrl-R` | `---> There are a some words fun that don't belong paper in this sentence.` (끼어든 단어 삭제) / `---> Somebody typed the end of this line twice. end of this line twice.` |
| 1.3 | 붙이기, 바꾸기, 변경 | `p` `r` `ce` `cc` `c$` | `---> Whan this lime was tuoed in, someone presswd some wrojg keys!` (글자 오류) / 두 줄을 비교해 고치게 함 |
| 1.4 | 위치, 검색, 괄호, 치환 | `Ctrl-G` `G` `gg` `/` `?` `n` `N` `Ctrl-O` `%` `:s/old/new/g` | `---> "errroor" is not the way to spell error;  errroor is an error.` / `---> thee best time to see thee flowers is in thee spring.` |
| 1.5 | 외부 명령, 파일 저장·불러오기 | `:!cmd` `:w 파일` `v` `:r 파일` `:r !ls` | 고칠 줄 없음. 번호 매긴 절차 문장만 제시 |
| 1.6 | 줄 열기, 덧붙이기, 복사, 옵션 | `o` `O` `a` `e` `R` `y` `p` `:set ic hls is` `\c` | `---> Adding 123 to xxx gives you xxx.` / `---> This li will allow you to pract appendi text to a line.` |
| 1.7 | 도움말, 시작 스크립트, 자동완성 | `:help` `Ctrl-W Ctrl-W` `:e ~/.vimrc` `Ctrl-D` `Tab` | 입력할 명령(`:help w`, `:edit FIL`)을 안내하는 줄 |
[확인: vim 원문 tutor1]

### 레슨 구성 형식
- 레슨은 "제목 → 설명 → 번호 매긴 단계(`1. …`) → 연습 줄 → 요약(SUMMARY)" 순서.
- 연습 줄 앞에 `--->` 표식을 붙이고 사용자가 그 줄만 고친다. 정답 줄을 바로 아래에 주는 경우(1.3)도 있다.
- 단계마다 "커서를 ○번 줄로 옮겨라"처럼 위치를 안내하고, 한 레슨당 연습 줄은 보통 4~6개.
- 요약은 레슨마다 마지막에 키와 한 줄 설명을 모은다 (예: 1.2 `dw`, 1.3 `p`, 1.4 `Ctrl-G`, 1.5 `:w FILENAME`, 1.6 `o`, 1.7 `:help`) [확인].
- 한 레슨에서 새 키는 5개 이내 (1.2만 8개 정도)이고, 이미 배운 키를 다음 레슨 연습에 섞는다 (1.6 `y`/`p` 에 1.3 의 `p` 재사용).
- 1.5, 1.7은 텍스트를 고치는 연습이 아니므로 우리 연습 과제 모드에서는 제외하거나 "체크 가능한 파일/설정 상태"로 바꿔야 한다.
- usr_02~04 매뉴얼은 같은 내용을 "짧은 예제 + 화살표/캐럿(`^`, `x`, `-->`)으로 커서 위치 표시" 방식으로 보여준다 [확인].

### 연습 과제 모드 설계 제안
- 과제 한 건 = {초기 텍스트, 초기 커서(기본 1,1), 초기 옵션, 목표 텍스트, 사용 권장 키, 힌트 2단계}.
- 채점은 편집 버퍼의 최종 텍스트 문자열 비교 (줄 끝 공백, 마지막 줄바꿈 포함 여부를 정규화 규칙으로 명시).
- 모드/레지스터/커서 위치는 채점 대상에서 제외. 필요한 과제만 "저장(:w)했는지"를 별도 조건으로 둔다.
- 키 수 제한(예: "최소 N키")은 선택 점수로 따로 두고 통과 조건에는 넣지 않는다.
- 되돌리기 허용: 이미 다 풀면 `u` 한 번에 초기화되므로 "다시 시작" 버튼을 둔다.
- vimtutor처럼 "고칠 줄"만 보여 주고 나머지 줄은 컨텍스트로 두면 입문자가 덜 막힌다.

---

## 4. 연습 과제 30개

공통 가정: 시작 상태는 명령 모드, 커서 1행 1열, `noautoindent`, `ignorecase` 꺼짐, `wrapscan` 켜짐, 마지막 줄 뒤 줄바꿈 있음. 다른 조건은 과제에 적는다.
`<Esc>` 는 Esc 키, `<CR>` 은 Enter. 힌트는 1단계(방향)와 2단계(키 열)로 나눌 수 있게 적었다.
권장 키는 정답 하나의 예시이며, 최종 텍스트만 같으면 정답으로 인정한다.

**과제 1. 글자 지우기 (x)**
- 초기:
```
Thhe quick bbrown fox
jumpss over thee lazy
dogg.
```
- 목표:
```
The quick brown fox
jumps over the lazy
dog.
```
- 키: `x` `j` `0` `f`
- 힌트: 겹친 글자 한쪽만 지운다. `fh` `x`, `fb` `x` 처럼 찾아서 지운다. (예: `fhx` `fbx` `j0` `fsx` `fex` `j0` `$x` 등)

**과제 2. 빠진 단어 넣기 (i)**
- 초기:
```
The cat sat on mat.
Dogs bark at the .
Birds sing in morning.
```
- 목표:
```
The cat sat on the mat.
Dogs bark at the moon.
Birds sing in the morning.
```
- 키: `w` `f` `i` `a` `Esc`
- 힌트: `i` 는 커서 앞, `a` 는 커서 뒤에 넣는다. 둘째 줄은 `.` 바로 앞에서 `i`.

**과제 3. 줄 끝에 덧붙이기 (A)**
- 초기:
```
echo hello
echo world
echo vi
```
- 목표:
```
echo hello;
echo world;
echo vi;
```
- 키: `A` `j` `.`
- 힌트: 줄 어디서든 `A` 를 누르면 줄 끝에서 입력 모드. `A;<Esc>j.j.` 처럼 `.` 로 반복.

**과제 4. 위아래에 새 줄 열기 (o, O)**
- 초기:
```
line two
line four
```
- 목표:
```
line one
line two
line three
line four
```
- 키: `O` `o` `j`
- 힌트: 첫 줄 위에 `O`, 그 뒤 `j` 로 내려가 `o`.

**과제 5. 줄 삭제와 개수 (dd, 2dd)**
- 초기:
```
keep 1
delete me
delete me too
keep 2
remove
keep 3
```
- 목표:
```
keep 1
keep 2
keep 3
```
- 키: `j` `2dd` `dd`
- 힌트: 둘째 줄에서 `2dd`. 그 뒤 "remove" 줄은 `dd`.

**과제 6. 단어와 줄 끝 지우기 (dw, D)**
- 초기:
```
Remove the the duplicated word here.
Cut this line after here: and delete all of this tail
Last line stays.
```
- 목표:
```
Remove the duplicated word here.
Cut this line after here:
Last line stays.
```
- 키: `w` `dw` `f:` `l` `D`
- 힌트: 첫 줄은 두 번째 `the` 에서 `dw`. 둘째 줄은 `f:` 로 콜론에 간 뒤 `l` 로 한 칸 오른쪽, `D`.

**과제 7. 취소하기 (u)**
- 초기:
```
alpha
bravo
charlie
delta
```
- 목표:
```
bravo
charlie
delta
```
- 키: `dd` `u` `Ctrl-R`
- 힌트: 첫 줄만 지운다. 실수로 둘째 줄도 지웠다면 `u` 로 돌린다. (`dd` `dd` `u` 도 같은 결과)

**과제 8. 한 글자 바꾸기 (r)**
- 초기:
```
Th1s l1ne has d1g1ts.
Fix every 1 to i.
Th1s l1ne is correct as it is: 1.
```
- 목표:
```
This line has digits.
Fix every 1 to i.
Th1s l1ne is correct as it is: 1.
```
- 키: `f1` `r` `;` `.`
- 힌트: 첫 줄만 고친다. `f1ri` 후 `;.` 를 반복한다. (두 번째, 세 번째 줄은 그대로 둔다)

**과제 9. 단어 바꾸기 (cw)**
- 초기:
```
color: red
size: large
shape: square
```
- 목표:
```
color: blue
size: small
shape: circle
```
- 키: `w` `cw` `j` `0`
- 힌트: 값 단어에서 `cw` 를 쓰면 단어가 지워지고 바로 입력 모드가 된다. `wcwblue<Esc>j0wcwsmall<Esc>...`

**과제 10. 줄 끝까지 바꾸기 (C)**
- 초기:
```
name = alpha
mode = fast
```
- 목표:
```
name = beta
mode = slow
```
- 키: `f=` `w` `C` `j` `0`
- 힌트: `f=` 로 등호까지, `w` 로 값 앞까지 간 뒤 `C` 는 커서부터 줄 끝을 지우고 입력 모드.

**과제 11. 줄 복사해서 여러 번 붙이기 (yy, p)**
- 초기:
```
- apple
- banana
```
- 목표:
```
- apple
- apple
- apple
- banana
```
- 키: `yy` `2p`
- 힌트: 첫 줄에서 `yy`, `2p` 는 두 번 붙인다.

**과제 12. 줄 합치기 (J)**
- 초기:
```
This sentence was
broken into
three lines.
Next paragraph.
```
- 목표:
```
This sentence was broken into three lines.
Next paragraph.
```
- 키: `3J` `J`
- 힌트: `J` 는 다음 줄을 한 칸 띄우고 붙인다. `3J` 는 세 줄을 합친다.

**과제 13. 글자·줄 순서 바꾸기 (xp, ddp)**
- 초기:
```
teh quick brown fox
second line
first line
```
- 목표:
```
the quick brown fox
first line
second line
```
- 키: `l` `x` `p` `j` `dd` `p`
- 힌트: `teh` 의 `e` 에서 `x` 후 `p` 하면 `the`. 줄 바꾸기는 `dd` 후 `p`.

**과제 14. 글자 찾기와 반복 (f, ;, .)**
- 초기:
```
1,2,3,4,5
a,b,c,d,e
x,y,z
```
- 목표:
```
1;2;3;4;5
a;b;c;d;e
x;y;z
```
- 키: `f,` `r;` `;` `.` `j` `0`
- 힌트: `f,r;` 로 첫 쉼표를 바꾼 뒤 `;.` 를 반복한다. 줄이 바뀌면 `j0`.

**과제 15. 검색 후 바꾸기 (/ n cw)**
- 초기:
```
foo is here
bar is there
foo again
baz
foo last
```
- 목표:
```
qux is here
bar is there
qux again
baz
qux last
```
- 키: `cw` `/foo<CR>` `n` `.`
- 힌트: 첫 `foo` 에서 `cwqux<Esc>`, 이후 `/foo<CR>` 로 이동해 `.`, 다음은 `n.`.

**과제 16. 점으로 반복 (.)**
- 초기:
```
TODO: write intro
TODO: write body
TODO: write outro
```
- 목표:
```
DONE: write intro
DONE: write body
DONE: write outro
```
- 키: `cw` `j` `0` `.`
- 힌트: `cwDONE<Esc>` 한 번 하고 `j0.` 를 두 번 반복.

**과제 17. 파일 전체 치환 (:%s)**
- 초기:
```
cat dog cat
cat bird cat
fish cat cat
```
- 목표:
```
owl dog owl
owl bird owl
fish owl owl
```
- 키: `:%s/cat/owl/g<CR>`
- 힌트: `%` 는 모든 줄, 끝의 `g` 는 한 줄 안의 모든 일치.

**과제 18. 줄 범위 지정 치환 (:2,4s)**
- 초기:
```
one 1
two 2
three 3
four 4
five 5
```
- 목표:
```
one 1
two 2;
three 3;
four 4;
five 5
```
- 키: `:2,4s/$/;/<CR>`
- 힌트: 줄 번호 범위를 `:` 바로 뒤에 쓴다. `$` 는 줄 끝.

**과제 19. 끝까지 지우기 (dG)**
- 초기:
```
keep one
keep two
cut here
junk
junk
junk
```
- 목표:
```
keep one
keep two
```
- 키: `jj` `dG` 또는 `3G` `dG`
- 힌트: `G` 는 마지막 줄까지의 이동. 연산자 `d` 와 합치면 현재 줄부터 끝까지 삭제.

**과제 20. 개수와 모션 (d2w)**
- 초기:
```
one two three four five
six seven eight nine ten
alpha beta gamma delta
```
- 목표:
```
one four five
six nine ten
alpha beta delta
```
- 키: `w` `d2w` `j` `0`
- 힌트: 둘째 단어 앞에서 `d2w` (두 단어 삭제). 셋째 줄은 `gamma ` 한 단어만 지운다 (`wwdw`).

**과제 21. 따옴표·괄호 안 바꾸기 (ci", di()**
- 초기:
```
name = "old value"
list = (1, 2, 3)
tag = <b>bold</b>
```
- 목표:
```
name = "new"
list = ()
tag = <b>strong</b>
```
- 키: `ci"` `di(` `cit`
- 힌트: 커서를 괄호/태그 안으로 먼저 옮기면 확실하다 (`f1` `di(`, `fb` `cit`). 입력할 내용: `new`, `strong`. `it` 객체는 vim 전용이므로 vi 호환 모드 사이트에서는 쓰지 말고 `cw` 로 대체할 수 있다.

**과제 22. 단어 객체와 반복 (daw, .)**
- 초기:
```
Delete the extra word.
Delete the extra word.
Delete the extra word.
```
- 목표:
```
Delete the word.
Delete the word.
Delete the word.
```
- 키: `fx` `daw` `j` `0` `.`
- 힌트: `daw` 는 단어와 뒤의 공백을 함께 지운다. `fxdaw` 후 `j0fx.`.

**과제 23. 들여쓰기 (>>, >j)**
- 초기 옵션: `:set sw=4 et` 적용 상태.
- 초기:
```
if x:
y = 1
z = 2
```
- 목표:
```
if x:
    y = 1
    z = 2
```
- 키: `j` `>j`
- 힌트: `>>` 는 한 줄, `>j` 는 현재 줄과 아래 줄. 공백 4칸이 들어간다.

**과제 24. 비주얼 줄 선택해 옮기기 (V, d, p)**
- 초기:
```
1 apple
2 banana
3 cherry
4 durian
5 elder
```
- 목표:
```
1 apple
4 durian
5 elder
2 banana
3 cherry
```
- 키: `j` `V` `j` `d` `j` `p`
- 힌트: 2~3행을 `Vj` 로 선택해 `d`, 커서가 4행에 오면 `j` 로 5행에 가서 `p`.

**과제 25. 블록 선택 앞에 입력 (Ctrl-V, I)**
- 초기:
```
a = 1
b = 2
c = 3
```
- 목표:
```
# a = 1
# b = 2
# c = 3
```
- 키: `Ctrl-V` `jj` `I` `# ` `Esc`
- 힌트: 첫 열을 `Ctrl-V jj` 로 선택하고 `I` 로 입력한 뒤 `Esc` 를 누르는 순간 모든 줄에 적용된다.

**과제 26. 대소문자 바꾸기 (gUU, gUw)**
- 초기:
```
make this loud
quiet please
make this loud too
```
- 목표:
```
MAKE THIS LOUD
QUIET please
make this loud too
```
- 키: `gUU` `j` `gUw`
- 힌트: `gUU` 는 줄 전체 대문자. 단어만은 `gUw`. (`~` 는 한 글자씩 바꿈)

**과제 27. 매크로 (qa … q, @a)**
- 초기:
```
apple
banana
cherry
date
```
- 목표:
```
"apple",
"banana",
"cherry",
"date",
```
- 키: `qa` `I"<Esc>` `A",<Esc>` `j` `q` `3@a`
- 힌트: 첫 줄 처리 끝에 `j` 로 다음 줄로 넘어가는 것까지 녹화. 그 뒤 `3@a`.

**과제 28. 패턴 줄 지우기 (:g/…/d)**
- 초기:
```
ok 1
ERROR 2
ok 3
ERROR 4
ok 5
```
- 목표:
```
ok 1
ok 3
ok 5
```
- 키: `:g/ERROR/d<CR>`
- 힌트: `:g/패턴/명령` 은 패턴이 있는 모든 줄에 명령 실행. 반대로 `:v/패턴/d` 는 없는 줄 삭제.

**과제 29. 캡처 그룹 치환 (:s with \( \))**
- 초기:
```
John Smith
Jane Doe
Kim Lee
```
- 목표:
```
Smith, John
Doe, Jane
Lee, Kim
```
- 키: `:%s/\(\w\+\) \(\w\+\)/\2, \1/<CR>`
- 힌트: `\( \)` 로 묶은 부분은 `\1`, `\2` 로 쓴다. 괄호를 `\` 로 이스케이프해야 한다.

**과제 30. 줄 이동·복사 ex (:m, :t)**
- 초기:
```
first
second
third
```
- 목표:
```
second
third
first
```
- 키: `:1m$<CR>`
- 힌트: `:m` 은 줄을 이동. `$` 는 마지막 줄. (`:t` 는 복사: `:1t$` 라면 first가 맨 뒤에 하나 더 생김)

### 채점 규칙 제안
- 줄 끝 공백은 비교 전에 제거하지 않는다 (공백 실수도 오답). 대신 목표 텍스트에 일부러 공백을 두지 않는다.
- 마지막 줄바꿈 유무는 정규화해서 무시.
- `Ctrl-V`, `cit`, `\w`, `gU` 는 vi 호환이 아닌 vim 기능이므로 과제 21, 25, 26, 29에 "vim 전용" 표시.
- 단계 매핑: 1~4=단계1, 5~12=단계1~3, 13~16=단계2~3, 17~18, 28~30=단계5, 19~23=단계3, 24~25=단계4, 26=단계3~4, 27=단계4.

---

## 5. 입문자가 막히는 상황 Top 20

| # | 화면 증상 | 원인 | 해결 키 |
|---|---|---|---|
| 1 | `Esc` 를 눌러도 vim이 안 닫힌다 | Esc는 명령 모드로 가는 키일 뿐 종료가 아님 | `Esc` 후 `:q!` 또는 `:wq` (Enter 필수) |
| 2 | `:q` 입력 시 `E37: No write since last change (add ! to override)` | 수정 후 저장 안 함 | `:wq` 저장 후 종료, `:q!` 버리고 종료 [확인: usr_02] |
| 3 | `:wq` 가 안 된다. `E45: 'readonly' option is set` 또는 `E212: Can't open file for writing` | 읽기 전용 파일, 권한 없음 | `:w!` (소유자일 때), 권한 없으면 `:w !sudo tee % >/dev/null` 후 `:q!`. 가장 안전한 것은 다른 이름 `:w 이름` [지식] |
| 4 | 입력 모드에서 방향키가 `A B C D` 로 찍힌다 | vi 호환 모드이거나 `$TERM` 과 키 코드가 맞지 않음 | `Esc` 후 `u` 로 지운다. `:set nocompatible`, `vim` 으로 실행, `$TERM` 확인 [확인: shellhacks, cyberciti, redhat 목록 검색 요약] |
| 5 | `Ctrl-S` 를 눌렀더니 화면이 멈췄다 | 터미널 XOFF 흐름 제어 | `Ctrl-Q` 로 해제. 영구 해제는 `stty -ixon` [확인: linuxtoday, vim_dev] |
| 6 | 시작할 때 `E325: ATTENTION` 스왑 파일 경고 | 다른 vim이 열었거나 이전에 비정상 종료 | 다른 창에서 열려 있지 않은지 확인. `R`(복구) 후 내용 확인·저장, 그 뒤 `D`(스왑 삭제). 모르겠으면 `Q`(종료) [확인: Purdue 자료] |
| 7 | 붙여넣었더니 줄마다 들여쓰기가 계단처럼 밀린다 | 자동 들여쓰기가 붙여넣은 글자에도 적용 | 붙여넣기 전 `:set paste`, 후 `:set nopaste` [확인: UCLA, linuxtoday] |
| 8 | 한글 입력 상태라 `j` 가 `ㅓ`, `:wq` 가 `ㅈㅂ` 로 입력된다 | 한글 입력기가 켜진 채 명령 모드 | 한/영 키로 영문 전환. 자동 전환은 Hammerspoon·Karabiner 등(macOS) [확인: 검색 요약, ds31x] |
| 9 | 글자를 쳤는데 입력이 아니라 이상한 일이 일어난다 (줄이 사라지고 커서가 튄다) | 입력 모드 진입(`i`)을 안 했음 | `u` 로 되돌리고 `i` 를 누른 뒤 입력 [확인: wikibooks] |
| 10 | 하단에 `recording @q` 가 뜨고 모든 키가 녹화된다 | 실수로 `q` 를 눌러 매크로 녹화 시작 | `q` 한 번 더 [지식] |
| 11 | `Ctrl-Z` 후 화면이 사라지고 `Stopped` | vim이 백그라운드로 중단됨 | 셸에서 `fg` [지식] |
| 12 | 하단이 `Entering Ex mode. Type "visual" to go to Normal mode.` | `Q` 를 눌러 ex 모드 진입 | `:vi` 입력 후 Enter [지식] |
| 13 | 대문자만 입력되고 명령이 이상하게 동작 | Caps Lock이 켜져 있어 `j` 가 `J` 로 전달 | Caps Lock 끄기 |
| 14 | 검색 후 노란 강조가 계속 남는다 | `hlsearch` 가 켜진 상태 | `:noh` [확인: vimtutor 1.6 옵션] |
| 15 | `u` 를 눌러도 이전 상태로 안 간다 / 한 번에 많이 지워진다 | vi 호환 모드는 undo가 1단계, `U` 는 그 줄 전체 | vim 이면 `u` 반복, `Ctrl-R` 로 다시 실행 [확인: usr_02] |
| 16 | 하단에 `-- VISUAL --` 이 남아 `d` 같은 키가 이상하게 동작 | 선택 모드가 남음 | `Esc` [확인: showmode] |
| 17 | `-- INSERT --` / `-- REPLACE --` 인 줄 모르고 이동키가 글자로 입력 | 입력 모드 / 덮어쓰기 모드 | `Esc`. 하단 모드 표시를 보는 습관 (`:set showmode`) [확인: usr_02] |
| 18 | `Backspace` 가 안 지워지고 `^?` / `^H` 가 입력됨 | 터미널 erase 설정이 다름 | `Ctrl-H` 시도, `:set backspace=indent,eol,start` [지식] |
| 19 | 파일이 안 열리고 `E492: Not an editor command: wq!` 같은 오류 | 오타 또는 콜론 앞에 공백, 한글 모드 | `Esc` 후 `:` 를 다시 입력해 정확히 쓰기 [지식] |
| 20 | 터미널 창에서 `Ctrl-C` 를 눌러도 종료되지 않는다 | vim 은 `Ctrl-C` 가 명령 취소일 뿐 종료가 아님 | `:q!` (`Ctrl-C` 후 하단에 `Type :qa! and press <Enter> to abandon all changes and exit Vim` 안내가 뜸) [지식] |
- 방향키 오류 원인은 자료마다 "vi 호환 모드 / TERM 불일치 / vim 아닌 vi 실행"으로 나뉜다.
- 사이트 연습에서는 1, 2, 3, 4, 7, 8, 10, 12를 "함정 체험" 시나리오로 따로 만들어 볼 만하다.

---

## 6. vim 실제 화면 구성

(기본은 vimhelp.org options.txt의 값, [지식] 표시는 구현 전 실물 확인 필요)

### 맨 아래 두 곳
```
~
~
~
-- INSERT --                                  d2           1,12-19       All
```
1. **명령줄(맨 마지막 줄)**: 왼쪽은 `showmode` 메시지와 `:` 명령 입력, 가운데 오른쪽은 `showcmd`, 맨 오른쪽은 ruler.
2. **상태줄**: 창이 하나면 `laststatus=1` 이라 상태줄이 없고, ruler 가 명령줄 오른쪽에 붙는다. 창을 나누면 각 창 아래에 반전 색의 상태줄이 생긴다 [확인: vimhelp windows.txt, laststatus 0/1/2]. `laststatus=2` 면 항상 있다.

### ruler (`'ruler'`, vim 기본 on) [확인]
- 형식: `줄,열` 그리고 공간이 되면 맨 오른쪽에 위치 표시. 예: `1,1           All`.
- 위치 표시: `Top`(첫 줄이 보임), `Bot`(마지막 줄이 보임), `All`(첫·마지막 줄 모두 보임), `NN%`.
- 빈 줄은 `0-1`, 빈 버퍼는 `0,0-1` [확인].
- 열이 둘이면 `바이트열-화면열` (예: 탭이나 한글이 있을 때 `1,2-9`). 같으면 한 개만 [지식].
- 기본 폭 17칸 (`rulerformat` 으로 변경, 예: `%15(%c%V\ %p%%%)`) [확인].
- 상태줄 있는 창에서는 ruler 가 그 상태줄 안에 표시된다 [지식].

### showcmd (`'showcmd'`, vim 기본 on) [확인]
- 입력 중인 명령을 마지막 줄에 보인다 (예: `2d` 입력 중 `2d`, `"a` 등).
- 비주얼 모드에서는 선택 크기: 한 줄 안이면 글자 수, 여러 줄이면 줄 수, 블록이면 `{줄}x{칸}`.
- 폭은 대략 10칸 안팎이고 ruler 바로 왼쪽에 놓인다 [지식, 폭은 문서에서 확인하지 못함].

### showmode (`'showmode'`) [확인]
- 입력·덮어쓰기·비주얼 모드에서 마지막 줄에 메시지 표시: `-- INSERT --`, `-- REPLACE --`, `-- VISUAL --`, `-- VISUAL LINE --`, `-- VISUAL BLOCK --` [지식: 문자열], 매크로 녹화 중은 `recording @a` [지식].
- 명령 모드는 아무것도 표시 안 한다.

### `~` 빈 줄 [확인]
- 버퍼 끝 뒤의 화면 영역은 `fillchars` 의 `eob` 기본값 `~` 로 채운다. 빈 파일은 첫 줄 빼고 모두 `~`.
- 파일 열 때 하단 메시지: `"file.txt" 3L, 45B` (줄 수, 바이트 수), 새 파일은 `"file.txt" [New]` [지식].
- 저장 시 `"file.txt" 3L, 45B written` [지식].

### 줄 번호 폭 [확인/지식]
- `:set number` 의 `numberwidth` 기본값은 4칸이다 (최소 칸 수) [확인]. 숫자는 오른쪽 정렬되고 뒤에 공백 1칸이 붙어, 3자리 번호(999줄 이하)까지 4칸이다. 1000줄부터는 자동으로 5칸 [지식].
- 번호가 있으면 본문이 그만큼 오른쪽으로 밀려 줄 바꿈 폭이 줄어든다.

### 긴 줄과 `@` 표시 [확인/지식]
- 기본은 긴 줄이 화면 폭에서 꺾여 여러 줄로 보인다(`wrap`). 가로 스크롤하지 않는다.
- 마지막 화면 줄이 완전히 안 들어가면 vi 호환 기본에서는 그 줄 전체를 비우고 각 행 앞에 `@` 만 보인다. `'display'` 에 `lastline` 이 있으면 일부만 보이고 끝에 `@@@`, `truncate` 는 마지막 화면 줄만 `@@@` 로 [확인: display 옵션에 lastline, truncate, uhex 플래그 존재 / 동작 세부는 지식].
- vim 의 defaults.vim 은 `display=truncate` 를 켜 두는 것으로 알려져 있다 [지식].

### 탭 표시 [확인/지식]
- `tabstop` 기본 8: 탭 문자는 8의 배수 열까지 공백처럼 채워서 보인다 [확인]. 한 줄이 탭 하나로 시작하면 다음 글자는 9열째.
- 명령 모드에서 커서는 탭의 맨 오른쪽 칸에, 입력 모드에서는 맨 왼쪽 칸에 놓인다 [지식].
- ZDNet 글도 "tabstop 탭 하나의 공백 수(기본 8), shiftwidth 기본 8" 로 설명한다 [확인].

### 마지막 줄 처리 [지식]
- 파일 끝에 줄바꿈이 없으면 열 때 `[noeol]` 이 보이고, vim은 저장할 때 줄바꿈을 붙인다 (`fixeol`).
- 명령 모드에서 커서는 줄의 마지막 글자 위까지만 갈 수 있고(빈 줄 제외) 입력 모드에서만 줄 끝 뒤로 간다.
- `G` 로 마지막 줄에 가면 마지막 줄이 화면 마지막 줄 위치에 오지 않을 수 있다 (화면 아래에 `~` 가 남지 않고 꽉 찬 상태가 되도록 스크롤).

---

## 7. 오픈소스 JS vim 에뮬레이터 (구조·한계 참고, 코드 복사 금지)

| 이름 | 구현 방식 | 알려진 한계 |
|---|---|---|
| **CodeMirror vim 모드** (CM5 `keymap/vim.js`, 현재는 `@replit/codemirror-vim`) | 순수 JS로 vim 동작을 재작성한 키맵. CM5용(cm5-vim)과 CM6용 패키지를 같은 엔진(`codemirror-vim-core`)에서 만든다 [확인: GitHub 저장소 목차] | 일부 키만 구현. 이슈에 `:s` 의 `/g` 가 첫 일치만 치환, 악센트 문자 입력 깨짐, 일본어 키보드 문제, 이모지 위 커서 사라짐 등 [확인: ecosyste.ms 이슈 목록]. Ctrl 조합이 normal 모드에서 안 되는 사례 [확인: Joplin 포럼]. CM5 데모에는 "활성 유지보수자 없음" 안내가 있었다 [확인] |
| **monaco-vim** | Monaco 편집기 위에 CodeMirror vim 키맵을 잇는 어댑터. `initVimMode(editor, 상태표시 DOM)` 으로 붙이고 `Vim.defineEx` 로 ex 명령 추가 [확인] | "추가 입력을 받는 키(ex, 검색·치환)에서 문제가 있을 수 있다"고 README가 경고 [확인]. webpack/browserify/AMD로만 사용 가능 [확인] |
| **vim-monaco** (pollrobots) | monaco-vim 내부 구현이 맞지 않아 새로 만든 별도 구현. 상태줄이 없으면 모드·명령 입력 방법이 안 보이는 문제를 짚음 [확인: 검색 요약] | 소규모 프로젝트 |
| **vim.js** (coolwanglu) | 진짜 vim C 소스를 Emscripten(asm.js)으로 컴파일. Emterpreter/Asyncify/Streamline.js 변형 [확인] | 정식 feature set은 너무 크고 느려 small + 일부만 사용. 2018-12-09부터 읽기 전용 보관 [확인] |
| **vim.wasm** (rhysd) | vim C 소스를 Emscripten으로 컴파일(Vim 8.2.0055). GUI 프런트 `gui_wasm.c` 추가. vim은 Web Worker, 화면은 메인 스레드 `<canvas>`. 키 입력은 SharedArrayBuffer + `Atomics.wait/notify` 로 전달, 그리기는 `postMessage` [확인] | Chrome 외에는 SharedArrayBuffer 플래그 필요. IME·마우스 미구현(TODO). 파일은 메모리 상(`:export` 로 다운로드). `:quit` 해도 탭이 안 닫힘. 초기 단계라 버그 [확인] |
| **xterm.js 기반** | 브라우저에 xterm.js 터미널을 두고 서버(또는 WebContainer/Wasm)의 진짜 vim에 pty로 연결 | 서버 부하·보안, 키 이벤트 통과, 한글 IME는 xterm.js 처리에 의존 [지식, 이번에 페이지로 확인 못 함] |
| **Neovim wasm** | 조회 실패(404). 정보 없음 | - |

### 우리 사이트에 주는 시사점
- 진짜 vim(wasm)은 정확하지만 크기·SharedArrayBuffer(COOP/COEP 헤더)·IME 문제가 있고, 채점용 텍스트 비교는 JS 쪽에서 편집 상태를 읽기 어렵다. 참고용이라면 구조만 참고하고 별도 엔진을 직접 작성하는 안이 현실적이다.
- 자체 구현 시 필수: 모드 상태기계, 카운트·연산자·모션 파서(`d2w`, `3J`), `.` 반복용 마지막 변경 기록, undo 스택, 레지스터, 검색, ex 파서(`:s` `:g` `:m` `:t` `:w` `:q`), 하단 showmode/showcmd/ruler 렌더링.
- CodeMirror vim 엔진처럼 "ex 명령 등록 API"를 두면 `:w`·`:q` 를 시뮬레이터(가상 파일시스템)와 연결하기 쉽다 (monaco-vim `defineEx` 사례 [확인]).
- 한글 입력: 브라우저에서는 `keydown` 이 IME 중에는 `Process`/`isComposing` 으로 와서 `j` 가 `ㅓ` 로 들어올 수 있으므로, 명령 모드에서는 한글 자모를 대응하는 영문 키로 매핑하거나 안내 문구를 표시해야 한다 [지식].

---

## 출처 (조회 결과 기준)

확인한 페이지:
1. vimtutor 원문 tutor1 https://raw.githubusercontent.com/vim/vim/master/runtime/tutor/tutor1
2. usr_02 https://vimhelp.org/usr_02.txt.html
3. usr_03 https://vimhelp.org/usr_03.txt.html
4. usr_04 https://vimhelp.org/usr_04.txt.html
5. options.txt (ruler, showcmd, number, tabstop, display) https://vimhelp.org/options.txt.html
6. windows.txt (status line) https://vimhelp.org/windows.txt.html
7. ZDNet 코리아 vim 편집기 https://zdnet.co.kr/view/?no=00000039131065
8. it-server-room vi 사용법 https://www.it-server-room.com/%EB%A6%AC%EB%88%85%EC%8A%A4-linux-vi-%EB%AA%85%EB%A0%B9%EC%96%B4-%EC%82%AC%EC%9A%A9%EB%B2%95/
9. 레드햇 한글 블로그 https://www.redhat.com/ko/blog/get-started-vi-editor
10. velog 사용법 및 단축키 https://velog.io/@jiyean99/vi-%EC%82%AC%EC%9A%A9%EB%B2%95-%EB%B0%8F-%EB%8B%A8%EC%B6%95%ED%82%A4
11. daleseo Vim 완벽 가이드 https://daleseo.com/vim/
12. Wikibooks Learning the vi Editor https://en.wikibooks.org/wiki/Learning_the_vi_Editor/Basic_tasks
13. sanctum.geek.nz Vim anti-patterns https://blog.sanctum.geek.nz/?p=282
14. tutsplus 흔한 실수 https://code.tutsplus.com/10-haufige-fehler-beim-wechsel-zu-vim--net-18113a
15. vim-adventures https://vim-adventures.com/
16. OpenVim (쉘만 확인, 본문은 JS 렌더링) https://www.openvim.com/
17. Purdue 스왑 경고 https://engineering.purdue.edu/ece264/23sp/resources/vim_swap_warnings
18. UCLA 붙여넣기 들여쓰기 https://bookstack.kb.ucla.edu/books/macos-windows-and-linux/page/avoiding-increasing-indents-while-pasting-into-vi
19. linuxtoday Ctrl-S https://www.linuxtoday.com/infrastructure/ctrl-s-freezes-vi-and-linux-terminal/
20. vim.wasm https://github.com/rhysd/vim.wasm
21. vim.js https://github.com/coolwanglu/vim.js
22. codemirror-vim https://github.com/replit/codemirror-vim
23. monaco-vim https://github.com/brijeshb42/monaco-vim

검색 결과 요약만 사용 (본문은 접근 차단): 위키독스 https://wikidocs.net/214390 , https://wikidocs.net/288517 , https://wikidocs.net/302521 / ds31x 한글 자동 전환 https://ds31x.tistory.com/500 / shellhacks https://www.shellhacks.com/vi-vim-arrow-keys-dont-work-print-letters-in-insert-mode/ / cyberciti https://www.cyberciti.biz/faq/howto-fix-vim-up-down-keys-inserting-a-b-c-d-character-on-remote-ssh-session/ / vim_dev Ctrl-S https://groups.google.com/g/vim_dev/c/i_JGd76yCoA/m/3ktYaR1jAQAJ / ecosyste.ms codemirror-vim 이슈 https://issues.ecosyste.ms/hosts/GitHub/repositories/replit%2Fcodemirror-vim/issues / Joplin 포럼 https://discourse.joplinapp.org/t/can-i-use-ctrl-shortcuts-in-vim-mode/23122 / vim-monaco https://npmjs.com/package/vim-monaco

접근 실패 (이번 조사에 반영 못 함): Stack Overflow "How do I exit Vim"(차단), 나무위키 vi(403), Vim Tips Wiki(402), vim.rtorr.net(도메인 없음), neovim.wasm(404), CMU vim 노트(404), 한국어 위키백과 vi(동음이의 페이지).
