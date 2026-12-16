// 개발 도구, 편집기, 터미널과 문서 도구, 보조 유틸리티
export default String.raw`
## 컴파일러·바이너리 도구
@gcc :: gcc [-o 출력] 소스.c :: C 컴파일러. build-essential 설치가 필요하다.
o -o 파일 :: 출력 파일 이름
o -Wall :: 주요 경고 켜기
o -O2 :: 최적화
o -c :: 컴파일만(링크 안 함)
o -g :: 디버그 정보
e gcc --version :: 버전 :: gcc (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.
e gcc -o hello hello.c :: 컴파일 :: gcc: error: hello.c: No such file or directory\ngcc: fatal error: no input files\ncompilation terminated.
@g++ :: g++ [-o 출력] 소스.cpp :: C++ 컴파일러.
o -std=c++17 :: C++ 표준
o -o 파일 :: 출력 파일
e g++ --version :: 버전 :: g++ (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.
e g++ -std=c++17 -o app app.cpp :: C++17로 컴파일 :: g++: error: app.cpp: No such file or directory\ng++: fatal error: no input files\ncompilation terminated.
@cc :: cc [-o 출력] 소스.c :: gcc의 다른 이름(C 컴파일러).
e cc --version :: 버전 :: cc (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.
e cc -o hello hello.c :: 컴파일 :: cc: error: hello.c: No such file or directory\ncc: fatal error: no input files\ncompilation terminated.
@c++ :: c++ [-o 출력] 소스.cpp :: g++의 다른 이름(C++ 컴파일러).
e c++ --version :: 버전 :: c++ (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.
e c++ -o app app.cpp :: 컴파일 :: c++: error: app.cpp: No such file or directory\nc++: fatal error: no input files\ncompilation terminated.
@cpp :: cpp [옵션] 파일 :: C 전처리기만 실행한다.
o -P :: 줄 표시 제거
e cpp --version :: 버전 :: cpp (Ubuntu 13.2.0-23ubuntu4) 13.2.0\nCopyright (C) 2023 Free Software Foundation, Inc.
e cpp hello.c :: 전처리 :: cpp: error: hello.c: No such file or directory
@make :: make [-j N] [대상] :: Makefile의 규칙대로 빌드한다.
o -j N :: 동시 작업 수
o -n :: 실행하지 않고 명령만 출력
o -f 파일 :: Makefile 지정
o -C 디렉터리 :: 디렉터리로 이동해 실행
e make --version :: 버전 :: GNU Make 4.3\nBuilt for x86_64-pc-linux-gnu\nCopyright (C) 1988-2020 Free Software Foundation, Inc.
e make :: Makefile 없을 때 :: make: *** No targets specified and no makefile found.  Stop.
@gmake :: gmake [대상] :: GNU make의 다른 이름.
e gmake --version :: 버전 :: GNU Make 4.3\nBuilt for x86_64-pc-linux-gnu\nCopyright (C) 1988-2020 Free Software Foundation, Inc.
e gmake :: Makefile 없을 때 :: gmake: *** No targets specified and no makefile found.  Stop.
@ld :: ld [옵션] 오브젝트... :: 링커. 오브젝트 파일을 묶어 실행 파일이나 라이브러리를 만든다.
o -o 파일 :: 출력 파일
o -l 이름 :: 라이브러리 연결
e ld --version :: 버전 :: GNU ld (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e ld -o out a.o :: 링크 :: ld: cannot find a.o: No such file or directory
@as :: as [-o 출력] 파일.s :: GNU 어셈블러.
e as --version :: 버전 :: GNU assembler (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e as -o a.o a.s :: 어셈블 :: as: a.s: No such file or directory
@nm :: nm [-D] 파일 :: 오브젝트 파일이나 라이브러리의 심볼 목록을 보여 준다.
o -D :: 동적 심볼
o -C :: C++ 이름 해독
e nm --version :: 버전 :: GNU nm (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e nm /bin/ls :: ls 심볼 :: nm: /bin/ls: file format not recognized
@objdump :: objdump -d|-x|-h 파일 :: 오브젝트 파일을 역어셈블하고 헤더를 보여 준다.
o -d :: 역어셈블
o -h :: 섹션 헤더
o -x :: 모든 헤더
e objdump --version :: 버전 :: GNU objdump (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e objdump -h /bin/ls :: 섹션 헤더 :: objdump: /bin/ls: file format not recognized
@objcopy :: objcopy [옵션] 입력 [출력] :: 오브젝트 파일을 변환하거나 섹션을 떼어 낸다.
o -O binary :: 순수 이진으로
e objcopy --version :: 버전 :: GNU objcopy (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e objcopy -O binary a.out a.bin :: 이진으로 :: objcopy: 'a.out': No such file
@strip :: strip [-s] 파일 :: 실행 파일에서 심볼과 디버그 정보를 제거해 크기를 줄인다.
o -s :: 모든 심볼 제거
e strip --version :: 버전 :: GNU strip (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e strip a.out :: 심볼 제거 :: strip: 'a.out': No such file
@readelf :: readelf -h|-d|-S 파일 :: ELF 실행 파일의 헤더, 동적 정보, 섹션을 보여 준다.
o -h :: ELF 헤더
o -d :: 동적 섹션
o -S :: 섹션 목록
e readelf --version :: 버전 :: GNU readelf (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e readelf -h /bin/ls :: ELF 헤더 :: readelf: Error: Not an ELF file - it has the wrong magic bytes at the start
@ranlib :: ranlib 라이브러리.a :: 정적 라이브러리에 심볼 색인을 만든다.
e ranlib --version :: 버전 :: GNU ranlib (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e ranlib libx.a :: 색인 생성 :: ranlib: libx.a: No such file
@size :: size 파일 :: 오브젝트 파일의 text, data, bss 크기를 보여 준다.
e size --version :: 버전 :: GNU size (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e size /bin/ls :: 섹션 크기 :: size: /bin/ls: file format not recognized
@addr2line :: addr2line -e 실행파일 주소 :: 주소를 소스 파일과 줄 번호로 바꿔 준다.
o -e 파일 :: 대상 실행 파일
o -f :: 함수 이름 포함
e addr2line --version :: 버전 :: GNU addr2line (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e addr2line -e a.out 0x401136 :: 주소 변환 :: addr2line: 'a.out': No such file
@c++filt :: c++filt [이름] :: 컴파일러가 바꾼 C++ 심볼 이름을 읽기 쉽게 되돌린다.
e c++filt --version :: 버전 :: GNU c++filt (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e c++filt _ZNSt6vectorIiSaIiEE9push_backEOi :: 심볼 해독 :: std::vector<int, std::allocator<int> >::push_back(int&&)
@gprof :: gprof 실행파일 gmon.out :: 프로그램 실행 시간 프로파일을 보고서로 만든다.
e gprof --version :: 버전 :: GNU gprof (GNU Binutils for Ubuntu) 2.42\nCopyright (C) 2024 Free Software Foundation, Inc.
e gprof a.out gmon.out :: 보고서 :: gprof: a.out: No such file or directory
@gdb :: gdb [프로그램] [코어] :: GNU 디버거.
o -batch :: 대화 없이 실행
o -p PID :: 실행 중인 프로세스에 붙기
e gdb --version :: 버전 :: GNU gdb (Ubuntu 15.0.50.20240403-0ubuntu1) 15.0.50.20240403-git\nCopyright (C) 2024 Free Software Foundation, Inc.
e gdb -batch -ex "info registers" :: 레지스터 보기 :: The program has no registers now.
@ldd :: ldd 실행파일 :: 실행 파일이 쓰는 공유 라이브러리를 보여 준다.
e ldd /bin/ls :: ls의 라이브러리 :: \tlinux-vdso.so.1 (0x00007ffd9a1fe000)\n\tlibselinux.so.1 => /lib/x86_64-linux-gnu/libselinux.so.1 (0x000072f1c8a00000)\n\tlibc.so.6 => /lib/x86_64-linux-gnu/libc.so.6 (0x000072f1c8600000)\n\tlibpcre2-8.so.0 => /lib/x86_64-linux-gnu/libpcre2-8.so.0 (0x000072f1c8550000)\n\t/lib64/ld-linux-x86-64.so.2 (0x000072f1c8b3a000)
e ldd --version :: 버전 :: ldd (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
@ldconfig :: ldconfig [-p] :: 공유 라이브러리 캐시를 다시 만들거나 목록을 본다.
o -p :: 캐시 목록
o -v :: 자세히
e ldconfig -p :: 캐시 목록 :: 1204 libs found in cache \'/etc/ld.so.cache'
e ldconfig --version :: 버전 :: ldconfig (Ubuntu GLIBC 2.39-0ubuntu8) 2.39
@ld.so :: ld.so [--list] 프로그램 :: 동적 링커. 프로그램이 쓸 라이브러리를 찾아 적재한다.
e ld.so --version :: 버전 :: ld.so (Ubuntu GLIBC 2.39-0ubuntu8) stable release version 2.39.
e ld.so --help :: 도움말 ::
@iconv :: iconv -f 원래문자셋 -t 바꿀문자셋 [파일] :: 파일의 문자 인코딩을 바꾼다.
o -f 문자셋 :: 입력 인코딩
o -t 문자셋 :: 출력 인코딩
o -l :: 지원 목록
e iconv -f UTF-8 -t ASCII//TRANSLIT /etc/hostname :: ASCII로 변환 :: ubuntu
e iconv --version :: 버전 :: iconv (Ubuntu GLIBC 2.39-0ubuntu8) 2.39\nCopyright (C) 2024 Free Software Foundation, Inc.
@pkg-config :: pkg-config --cflags|--libs 패키지 :: 라이브러리의 컴파일 옵션과 링크 옵션을 알려 준다.
o --cflags :: 컴파일 옵션
o --libs :: 링크 옵션
o --exists :: 존재 확인
e pkg-config --version :: 버전 :: 1.8.1
e pkg-config --exists zlib :: zlib 확인 ::
@python3 :: python3 [-c 코드] [스크립트] :: 파이썬 3 인터프리터.
o -c 코드 :: 코드 실행
o -m 모듈 :: 모듈 실행(venv, http.server 등)
o -V :: 버전
e python3 --version :: 버전 :: Python 3.12.3
e python3 -c "print(1+1)" :: 한 줄 실행 :: 2
@python3.12 :: python3.12 [-c 코드] :: python3의 실제 실행 파일.
e python3.12 --version :: 버전 :: Python 3.12.3
e python3.12 -c "print('hi')" :: 한 줄 실행 :: hi
@python :: python [-c 코드] :: python3를 가리키는 이름. python-is-python3 패키지가 있어야 한다.
e python --version :: 버전 :: Python 3.12.3
e python -c "print(2*3)" :: 한 줄 실행 :: 6
@pydoc3 :: pydoc3 이름 :: 파이썬 모듈과 함수의 문서를 보여 준다.
e pydoc3 --help :: 도움말 ::
e pydoc3 os.path.join :: 함수 문서 :: Help on function join in os.path:\n\nos.path.join = join(a, *p)\n    Join two or more pathname components, inserting '/' as needed.
@python3-config :: python3-config --includes|--ldflags :: 파이썬 확장 모듈 빌드용 컴파일 옵션을 알려 준다.
e python3-config --includes :: 포함 경로 :: -I/usr/include/python3.12 -I/usr/include/python3.12
e python3-config --help :: 도움말 ::
@perl :: perl [-e 코드] [스크립트] :: 펄 인터프리터. 텍스트 처리와 시스템 스크립트에 많이 쓴다.
o -e 코드 :: 코드 실행
o -n :: 입력을 줄 단위로 처리
o -p :: 줄 단위 처리 후 출력
o -i :: 파일 제자리 수정
e perl -v :: 버전 :: \nThis is perl 5, version 38, subversion 2 (v5.38.2) built for x86_64-linux-gnu-thread-multi\n\nCopyright 1987-2023, Larry Wall
e perl -e 'print "hi\n"' :: 한 줄 실행 :: hi
@perldoc :: perldoc 이름 :: 펄 모듈과 함수의 문서를 보여 준다.
e perldoc -v :: 버전 ::
e perldoc -f print :: 함수 문서 :: perldoc: could not find perlfunc.pod. Install perl-doc package.
@perlbug :: perlbug :: 펄 버그 보고서를 만든다.
e perlbug --help :: 도움말 ::
e perlbug -h :: 도움말 ::
@perlthanks :: perlthanks :: 펄 개발자에게 감사 메일을 보낸다.
e perlthanks --help :: 도움말 ::
e perlthanks -h :: 도움말 ::
@sqlite3 :: sqlite3 [DB파일] ["SQL"] :: SQLite 데이터베이스 셸.
o -header :: 열 이름 출력
o -csv :: CSV로 출력
e sqlite3 --version :: 버전 :: 3.45.1 2024-01-30 16:01:20 e876e51a0ed5c5b3126f52e532044363a014bc594cfefa87ffb5b82257ccalt1 (64-bit)
e sqlite3 :memory: "select 1+1" :: 메모리 DB 계산 :: 2
@m4 :: m4 [파일] :: 매크로 처리기. autoconf가 쓴다.
e m4 --version :: 버전 :: m4 (GNU M4) 1.4.19\nCopyright (C) 2021 Free Software Foundation, Inc.
e m4 --help :: 도움말 ::
@gettext :: gettext 메시지 :: 번역 카탈로그에서 메시지를 찾아 번역한다.
o -e :: 이스케이프 해석
e gettext --version :: 버전 :: gettext (GNU gettext-runtime) 0.21\nCopyright (C) 1995-1997, 2000-2016, 2018-2020 Free Software Foundation, Inc.
e gettext "Hello" :: 메시지 번역 :: Hello
@ngettext :: ngettext 단수 복수 개수 :: 개수에 맞는 단수·복수 번역을 고른다.
e ngettext "file" "files" 2 :: 복수 선택 :: files
e ngettext --version :: 버전 :: ngettext (GNU gettext-runtime) 0.21\nCopyright (C) 1995-1997, 2000-2016, 2018-2020 Free Software Foundation, Inc.
@envsubst :: envsubst [변수목록] :: 입력 속의 $VAR 참조를 환경 변수 값으로 바꾼다. 템플릿 처리에 쓴다.
e envsubst --version :: 버전 :: envsubst (GNU gettext-runtime) 0.21\nCopyright (C) 2003-2007, 2012, 2014-2020 Free Software Foundation, Inc.
e envsubst --help :: 도움말 ::
@msgfmt :: msgfmt -o 출력.mo 입력.po :: .po 번역 파일을 .mo로 컴파일한다.
e msgfmt --version :: 버전 :: msgfmt (GNU gettext-tools) 0.21\nCopyright (C) 1995-2020 Free Software Foundation, Inc.
e msgfmt -o ko.mo ko.po :: 컴파일 :: msgfmt: error while opening "ko.po" for reading: No such file or directory
@msgmerge :: msgmerge 옛.po 새.pot :: 번역 파일을 새 템플릿에 맞춰 갱신한다.
e msgmerge --version :: 버전 :: msgmerge (GNU gettext-tools) 0.21\nCopyright (C) 1995-2020 Free Software Foundation, Inc.
e msgmerge ko.po app.pot :: 갱신 :: msgmerge: error while opening "ko.po" for reading: No such file or directory
@msgcat :: msgcat 파일.po... :: 여러 .po 파일을 하나로 합친다.
e msgcat --version :: 버전 :: msgcat (GNU gettext-tools) 0.21\nCopyright (C) 1995-2020 Free Software Foundation, Inc.
e msgcat a.po b.po :: 합치기 :: msgcat: error while opening "a.po" for reading: No such file or directory
@msgunfmt :: msgunfmt 파일.mo :: .mo 파일을 .po 텍스트로 되돌린다.
e msgunfmt --version :: 버전 :: msgunfmt (GNU gettext-tools) 0.21\nCopyright (C) 1995-2020 Free Software Foundation, Inc.
e msgunfmt ko.mo :: 되돌리기 :: msgunfmt: error while opening "ko.mo" for reading: No such file or directory
@xgettext :: xgettext -o 출력.pot 소스... :: 소스에서 번역할 문자열을 뽑아 .pot 파일을 만든다.
e xgettext --version :: 버전 :: xgettext (GNU gettext-tools) 0.21\nCopyright (C) 1995-2020 Free Software Foundation, Inc.
e xgettext -o app.pot main.c :: 문자열 추출 :: xgettext: error while opening "main.c" for reading: No such file or directory

## 편집기·비교
@vim :: vim [파일] :: 모드 방식의 텍스트 편집기. 설치가 필요하다(기본은 vim-tiny의 vi).
o :wq :: 저장하고 종료
o :q! :: 저장 없이 종료
o /패턴 :: 검색
o -R :: 읽기 전용
e vim --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e vim -R /etc/hostname :: 읽기 전용으로 열기(편집기 실행) ::
@vim.basic :: vim.basic [파일] :: vim 패키지의 실제 실행 파일.
e vim.basic --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e vim.basic -R /etc/hostname :: 읽기 전용으로 열기(편집기 실행) ::
@vim.tiny :: vim.tiny [파일] :: 기능을 줄인 vim. 기본 설치의 vi가 이것을 가리킨다.
e vim.tiny --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e vim.tiny /etc/hostname :: 파일 열기(편집기 실행) ::
@view :: view 파일 :: 읽기 전용으로 vim을 연다.
e view --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e view /etc/hostname :: 읽기 전용으로 열기(편집기 실행) ::
@ex :: ex [파일] :: vi의 줄 편집 모드. 스크립트에서 파일을 고칠 때 쓴다.
e ex --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e ex -s /etc/hostname :: 조용한 모드(편집기 실행) ::
@rvim :: rvim [파일] :: 제한 모드 vim. 셸 실행이 막힌다.
e rvim --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e rvim /etc/hostname :: 제한 모드로 열기(편집기 실행) ::
@rview :: rview [파일] :: 읽기 전용 제한 모드 vim.
e rview --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e rview /etc/hostname :: 열기(편집기 실행) ::
@vimdiff :: vimdiff 파일1 파일2 :: 두 파일을 나란히 놓고 차이를 vim으로 본다.
e vimdiff --version :: 버전 :: VIM - Vi IMproved 9.1 (2024 Jan 02, compiled Apr 05 2024 15:42:10)\nIncluded patches: 1-16, 647, 678, 697
e vimdiff a.txt b.txt :: 비교(편집기 실행) ::
@vimtutor :: vimtutor [언어] :: vim 사용법 연습 문서를 연다.
e vimtutor --help :: 도움말 ::
e vimtutor ko :: 한국어 연습(편집기 실행) ::
@ed :: ed [파일] :: 가장 단순한 줄 편집기.
o -s :: 조용히
e ed --version :: 버전 :: GNU ed 1.20.1\nCopyright (C) 2006-2024 Free Software Foundation, Inc.
e ed -s :: 조용한 모드(표준 입력 필요) ::
@red :: red [파일] :: 제한 모드 ed.
e red --version :: 버전 :: GNU ed 1.20.1\nCopyright (C) 2006-2024 Free Software Foundation, Inc.
e red -s :: 조용한 모드(표준 입력 필요) ::
@rnano :: rnano [파일] :: 제한 모드 nano.
e rnano --version :: 버전 :: GNU nano, version 7.2\n(C) 1999-2011, 2013-2023 Free Software Foundation, Inc.
e rnano /etc/hostname :: 제한 모드로 열기(편집기 실행) ::
@diff3 :: diff3 내것 공통 상대것 :: 파일 세 개를 비교한다. 병합 충돌 확인에 쓴다.
o -m :: 병합 결과 출력
e diff3 --version :: 버전 :: diff3 (GNU diffutils) 3.10\nCopyright (C) 2023 Free Software Foundation, Inc.
e diff3 a b c :: 세 파일 비교 :: diff3: a: No such file or directory
@sdiff :: sdiff 파일1 파일2 :: 두 파일을 나란히 놓고 차이를 보여 준다.
o -s :: 같은 줄 숨김
o -w 폭 :: 출력 폭
e sdiff --version :: 버전 :: sdiff (GNU diffutils) 3.10\nCopyright (C) 2023 Free Software Foundation, Inc.
e sdiff a b :: 나란히 비교 :: sdiff: a: No such file or directory
@patch :: patch [-p 수] < 패치파일 :: diff로 만든 패치를 파일에 적용한다.
o -p1 :: 경로 앞 한 단계 제거
o -R :: 되돌리기
o --dry-run :: 시험
e patch --version :: 버전 :: GNU patch 2.7.6\nCopyright (C) 2003, 2009-2012 Free Software Foundation, Inc.
e patch -p1 --dry-run :: 시험 적용(표준 입력 필요) :: patch: **** Only garbage was found in the patch input.
@screen :: screen [-S 이름] [-r] :: 터미널 세션을 유지하는 멀티플렉서. 연결이 끊겨도 작업이 남는다.
o -S 이름 :: 세션 이름 지정
o -ls :: 세션 목록
o -r :: 세션에 다시 붙기
e screen -ls :: 세션 목록 :: No Sockets found in /run/screen/S-ubuntu.
e screen --version :: 버전 :: Screen version 4.09.01 (GNU) 20-Aug-23
@tmux :: tmux [new -s 이름|attach|ls] :: 터미널 멀티플렉서. 창과 세션을 나누고 유지한다. 설치가 필요하다.
o new -s 이름 :: 새 세션
o attach -t 이름 :: 세션에 붙기
o ls :: 세션 목록
e tmux -V :: 버전 :: tmux 3.4
e tmux ls :: 세션 목록 :: no server running on /tmp/tmux-1000/default
@jq :: jq [옵션] 필터 [파일] :: JSON을 걸러 내고 바꾼다. 설치가 필요하다.
o -r :: 문자열을 따옴표 없이
o -c :: 한 줄로
o . :: 전체를 보기 좋게
e jq --version :: 버전 :: jq-1.7.1
e jq . nofile.json :: 파일 없음 :: jq: error: Could not open nofile.json: No such file or directory
@ncdu :: ncdu [경로] :: 디스크 사용량을 대화형 화면으로 탐색한다.
o -x :: 다른 파일 시스템 건너뜀
e ncdu --version :: 버전 :: ncdu 1.19
e ncdu -x / :: 루트 탐색(대화형) ::
@dc :: dc [-e 식] :: 역폴란드 표기법 계산기.
o -e 식 :: 식 실행
e dc --version :: 버전 :: dc (GNU bc 1.07.1) 1.4.1\nCopyright 1994, 1997, 1998, 2000, 2001, 2004, 2005, 2006, 2008, 2012-2017 Free Software Foundation, Inc.
e dc -e "2 3 + p" :: 2+3 :: 5
@ssh-argv0 :: ssh-argv0 :: 예전 ssh 호환용 보조 스크립트. 직접 쓰는 일은 없다.
e ssh-argv0 --help :: 도움말 ::
e ssh-argv0 -h :: 도움말 ::

## 터미널·문서·검색
@tput :: tput cols|lines|colors|clear|bold :: 터미널 기능을 조회하고 제어한다. 스크립트에서 색과 화면 크기를 다룬다.
o cols :: 열 수
o lines :: 줄 수
o colors :: 색 수
o sgr0 :: 서식 초기화
e tput cols :: 열 수 :: 80
e tput colors :: 색 수 :: 256
@tset :: tset [-q] :: 터미널 종류를 설정한다.
o -q :: 종류만 출력
e tset -q :: 종류 확인 :: xterm-256color
e tset --version :: 버전 :: ncurses 6.4.20240113
@reset :: reset :: 터미널 상태를 초기화한다. 화면이 깨졌을 때 쓴다.
e reset -V :: 버전 :: ncurses 6.4.20240113
e reset -q :: 종류만 출력 :: xterm-256color
@tic :: tic 파일 :: terminfo 소스를 컴파일해 설치한다.
o -x :: 확장 기능 포함
e tic -V :: 버전 :: ncurses 6.4.20240113
e tic -x term.src :: 컴파일 :: "term.src", line 0: no such file
@toe :: toe [-a] :: 시스템에 설치된 terminfo 항목을 나열한다.
o -a :: 모든 항목
e toe -V :: 버전 :: ncurses 6.4.20240113
e toe :: 항목 목록 :: ansi            ansi/pc-term compatible with color\nlinux           Linux console\nvt100           DEC VT100 (w/advanced video)\nxterm           xterm terminal emulator (X Window System)
@infocmp :: infocmp [터미널] :: terminfo 항목을 사람이 읽는 형식으로 보여 주거나 비교한다.
o -1 :: 한 줄에 하나씩
e infocmp -V :: 버전 :: ncurses 6.4.20240113
e infocmp xterm-256color :: xterm-256color 정의 :: #\tReconstructed via infocmp from file: /usr/share/terminfo/x/xterm-256color\nxterm-256color|xterm with 256 colors,\n\tam, bce, ccc, km, mc5i, mir, msgr, npc, xenl,\n\tcolors#0x100, cols#80, it#8, lines#24, pairs#0x10000,
@infotocap :: infotocap 파일 :: terminfo를 옛 termcap 형식으로 바꾼다.
e infotocap -V :: 버전 :: ncurses 6.4.20240113
e infotocap -h :: 도움말 ::
@captoinfo :: captoinfo 파일 :: termcap을 terminfo 형식으로 바꾼다.
e captoinfo -V :: 버전 :: ncurses 6.4.20240113
e captoinfo -h :: 도움말 ::
@info :: info [명령] :: GNU info 문서를 본다.
o -k 단어 :: 문서 검색
e info --version :: 버전 :: info (GNU texinfo) 7.1
e info ls :: ls 문서 :: info: No menu item 'ls' in node '(dir)Top'.
@apropos :: apropos 단어 :: 매뉴얼 페이지의 이름과 설명에서 단어를 찾는다.
o -s 섹션 :: 섹션 제한
e apropos --version :: 버전 :: apropos, version 2.12.0
e apropos nothingmatches :: 결과 없음 :: nothingmatches: nothing appropriate.
@whatis :: whatis 명령 :: 명령의 한 줄 설명을 보여 준다.
e whatis ls :: ls 설명 :: ls (1)               - list directory contents
e whatis --version :: 버전 :: whatis, version 2.12.0
@manpath :: manpath :: 매뉴얼 검색 경로를 보여 준다.
e manpath :: 검색 경로 :: /usr/local/man:/usr/local/share/man:/usr/share/man
e manpath --version :: 버전 :: manpath, version 2.12.0
@!mandb :: mandb [-q] :: 매뉴얼 색인 데이터베이스를 갱신한다.
o -q :: 조용히
e sudo mandb -q :: 색인 갱신 ::
e mandb --version :: 버전 :: mandb, version 2.12.0
@catman :: catman [-M 경로] :: 매뉴얼 페이지를 미리 형식화해 캐시한다.
e catman --version :: 버전 :: catman, version 2.12.0
e catman --help :: 도움말 ::
@lexgrog :: lexgrog 매뉴얼파일 :: 매뉴얼 페이지의 이름과 설명 줄을 뽑는다.
e lexgrog --version :: 버전 :: lexgrog, version 2.12.0
e lexgrog /usr/share/man/man1/ls.1.gz :: ls 설명 줄 :: /usr/share/man/man1/ls.1.gz: "ls - list directory contents"
@accessdb :: accessdb :: 매뉴얼 색인 데이터베이스 내용을 덤프한다.
e accessdb --version :: 버전 :: accessdb, version 2.12.0
e accessdb :: 색인 덤프 :: $version$ -> "2.5.0"
@man-recode :: man-recode -t 문자셋 파일 :: 매뉴얼 페이지의 인코딩을 바꾼다.
e man-recode --version :: 버전 :: man-recode, version 2.12.0
e man-recode --help :: 도움말 ::
@locate :: locate [-i] 패턴 :: 미리 만든 색인에서 파일을 빠르게 찾는다. plocate 패키지가 필요하다.
o -i :: 대소문자 무시
o -c :: 개수만
e locate hostname :: 이름으로 찾기 :: /etc/hostname\n/usr/bin/hostname
e locate --version :: 버전 :: plocate 1.1.19
@plocate :: plocate [-i] 패턴 :: locate의 실제 프로그램.
e plocate hostname :: 이름으로 찾기 :: /etc/hostname\n/usr/bin/hostname
e plocate --version :: 버전 :: plocate 1.1.19
@!updatedb :: updatedb :: locate 색인을 다시 만든다.
e sudo updatedb :: 색인 갱신 ::
e updatedb --version :: 버전 :: plocate 1.1.19
@lessecho :: lessecho 문자열 :: less가 쓰는 보조 도구. 문자열을 이스케이프해 출력한다.
e lessecho abc :: 출력 :: abc
e lessecho --help :: 도움말 ::
@lesskey :: lesskey 파일 :: less의 키 설정 파일을 만든다.
e lesskey --version :: 버전 :: lesskey  version 633 (GNU regular expressions)
e lesskey --help :: 도움말 ::
@lesspipe :: lesspipe 파일 :: less가 압축 파일 등을 보기 위해 호출하는 입력 필터.
e lesspipe --help :: 도움말 ::
e lesspipe :: 환경 변수 설정문 출력 :: LESSOPEN="| /usr/bin/lesspipe %s"; export LESSOPEN\nLESSCLOSE="/usr/bin/lesspipe %s %s"; export LESSCLOSE
@lessfile :: lessfile 파일 :: lesspipe의 임시 파일 방식 필터.
e lessfile --help :: 도움말 ::
e lessfile /etc/hostname :: 필터 출력 ::
@mawk :: mawk [-F 구분자] '프로그램' [파일] :: 가벼운 awk 구현. Ubuntu의 기본 awk이다.
o -F 구분자 :: 필드 구분자
e mawk -W version :: 버전 :: mawk 1.3.4 20240123\nCopyright 2008-2023,2024, Thomas E. Dickey\nCopyright 1991-1996,2014, Michael D. Brennan
e mawk 'BEGIN{print 1+2}' :: 간단한 계산 :: 3
@gawk :: gawk [-F 구분자] '프로그램' [파일] :: GNU awk. gawk 패키지가 필요하다.
o -F 구분자 :: 필드 구분자
e gawk --version :: 버전 :: GNU Awk 5.2.1, API 3.2, PMA Avenue 8.0.0\nCopyright (C) 1989, 1991-2022 Free Software Foundation, Inc.
e gawk 'BEGIN{print 1+2}' :: 간단한 계산 :: 3
@run-one :: run-one 명령 :: 같은 명령이 이미 실행 중이면 새로 실행하지 않는다. 크론 중복 방지에 쓴다.
e run-one echo once :: 한 번 실행 :: once
e run-one --help :: 도움말 ::
@run-one-constantly :: run-one-constantly 명령 :: 명령이 끝나면 즉시 다시 실행하되, 하나만 돌게 한다.
e run-one-constantly --help :: 도움말 ::
e run-one-constantly true :: 반복 실행(끝나지 않음) ::
@run-one-until-failure :: run-one-until-failure 명령 :: 명령이 실패할 때까지 반복 실행한다.
e run-one-until-failure --help :: 도움말 ::
e run-one-until-failure false :: 바로 실패 ::
@run-one-until-success :: run-one-until-success 명령 :: 명령이 성공할 때까지 반복 실행한다.
e run-one-until-success --help :: 도움말 ::
e run-one-until-success true :: 바로 성공 ::
@run-this-one :: run-this-one 명령 :: 같은 명령이 이미 실행 중이면 그것을 끝내고 새로 실행한다.
e run-this-one --help :: 도움말 ::
e run-this-one echo once :: 실행 :: once
@keep-one-running :: keep-one-running 명령 :: 명령이 죽으면 다시 실행해 하나가 계속 돌게 한다.
e keep-one-running --help :: 도움말 ::
e keep-one-running true :: 계속 실행(끝나지 않음) ::
@rbash :: rbash [스크립트] :: 제한 모드 bash. cd, 경로 지정 실행, 리다이렉션이 막힌다.
e rbash --version :: 버전 :: GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)\nCopyright (C) 2022 Free Software Foundation, Inc.
e rbash -c "cd /tmp" :: cd 시도 :: rbash: line 1: cd: restricted
@dash :: dash [-c 명령] :: 가볍고 빠른 POSIX 셸. /bin/sh가 가리킨다.
o -c 명령 :: 명령 실행
e dash -c "echo hi" :: 명령 실행 :: hi
e dash --help :: 도움말 ::
@bashbug :: bashbug :: bash 버그 보고서를 만든다.
e bashbug --help :: 도움말 ::
e bashbug --version :: 버전 :: bashbug, version 5.2.21(1)-release
`;
