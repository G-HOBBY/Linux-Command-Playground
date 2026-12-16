# rocky9 엔진·공통 명령 요청

Rocky 9 프로필을 확장하면서 엔진이나 공통 명령에서 부족했던 점. 프로필 쪽에서 우회해 두었고 엔진 코드는 고치지 않았다.

| 위치 | 내용 |
|---|---|
| src/main.js | 출력 근거(v)가 `profile.specs`의 v만 읽힌다. rocky9는 거의 모두 코드형 명령이라 프로필에 `verifyLevels`(명령 이름 -> real/doc/guess)를 두었다(hpux1131와 같은 방식). 이 필드를 읽어 참고 패널에 표시해 주면 된다. |
| src/terminal.js, 엔진 `ctx.ask` | 비밀번호 입력을 가릴 방법이 없다. `ctx.ask(q, { hidden: true })` 같은 옵션이 있으면 passwd, su, sudo가 실제처럼 입력을 가릴 수 있다. 지금은 입력이 화면에 그대로 보인다. |
| src/shell.js | 별칭이 `this.profile.aliases`(모든 세션이 공유하는 프로필 객체)에서 읽힌다. alias, unalias는 `ctx.shell.profile`을 얕은 복사본으로 바꿔 세션별로 처리했다. 세션이 별칭 표를 직접 갖게 하면 이 우회가 필요 없다. |
| src/shell.js | `ctx.shell.run(line)`은 출력이 곧바로 터미널로 나가 캡처할 수 없다. `su -c '명령'`, `sudo 명령`, `env A=b 명령`은 이 때문에 파이프에 연결되지 않는다. 출력을 캡처하는 중첩 실행 API(`ctx.shell.capture(line)`은 있으나 stderr·종료 코드가 없다)가 필요하다. |
| src/shell.js | 쉘 내장 `export`가 `declare -x` 목록만 출력하고 `-p`, `-n`, 값 없이 이름만 넘기는 경우를 처리하지 않는다. `unset`도 함수·옵션이 없다. |
| src/commands/sys.js | 공통 `date`는 서식(`+%F`), `-u`, `-d`를 받지 않는다. rocky9는 `date`를 프로필 명령으로 다시 구현했다. 공통 쪽에 옮겨 주면 다른 OS도 쓸 수 있다. |
| src/commands/fs.js | 공통 `ls`는 SELinux 문맥(`-Z`)과 심볼릭 링크 대상 색을 지원하지 않는다. `cp -p`, `touch -t`, `find -exec`도 없다. |
| src/vfs.js | 노드에 tar·gzip 내용을 담을 자리가 없어 프로필이 노드에 `sim` 필드를 붙여 보관한다(`clone`이 얕은 복사라 유지된다). 공통 `cp`, `mv`는 문제없지만 `cat`은 가짜 바이트열을 그대로 출력한다. |
| 시각 | 프로필이 `vfs.now()`를 서버 시각으로 쓰고 부팅 시각(2일 4시간 전)을 `state.os.boot`에 둔다. 테스트 시각이 바뀌면 상대 시각 표기가 같이 바뀐다. |
| tests/shell.test.js | 이전에는 `ps aux`가 구현되지 않았음을 확인하는 항목이 있어 ps를 구현하면 실패했다. 지금 파일에는 그 항목이 없다. rocky9 프로필의 `/etc/passwd`는 15줄, `/root`는 숨김 파일 3개만, `/home`·`/mnt`는 빈 디렉터리여야 이 테스트가 통과한다. 이 조건을 바꾸지 말아 달라. |
| src/spec.js, src/main.js | 확장 선언형 명령 592개(`src/os/rocky9/ext`)는 `profile.specs`로 넘기지만 케이스마다 `v`를 따로 줄 수 없고 명령 단위 `v`만 쓴다. 선언형 케이스가 가상 파일시스템·상태를 읽는 `when`을 쓸 수 있게 `ctx`가 이미 넘어가므로 문제는 없으나, 파일 존재 여부를 보고 출력을 바꾸는 공통 헬퍼가 있으면 zip, bzip2, xz, rename 같은 명령을 실제 동작으로 바꿀 수 있다. |
| src/shell.js | `time`, `ulimit`, `read`, `source`, `eval`, `exec`, `set`, `jobs`, `trap` 같은 bash 내장 명령은 쉘이 처리하지 않아 프로필의 정적 출력으로 대신했다. 쉘이 직접 처리해 주면 이 항목들을 실제 동작으로 바꿀 수 있다. |
| 엔진 ctx | 대기 API(`ctx.sleep(ms)`)가 없다. rocky9는 `lib.js`의 `pause`(브라우저에서만 setTimeout)로 다운로드·트랜잭션 줄 사이에 수십~수백 ms를 둔다. 엔진이 ctx.sleep을 주면서 Ctrl+C로 끊을 수 있게 해 주면 그쪽으로 바꾼다. |
