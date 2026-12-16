# ubuntu2404 엔진·공통 명령 요청

Ubuntu 프로필을 만들면서 엔진과 공통 명령에서 부족했던 점. 프로필 쪽에서는 우회해 두었고 코드는 고치지 않았다.

| 위치 | 내용 |
|---|---|
| src/shell.js | 리다이렉션(`>`, `>>`)이 파일 권한을 검사하지 않는다. 일반 사용자가 `echo x > /etc/foo`를 해도 성공한다. `sudo tee`가 필요한 이유를 보여 주는 장면이라 `Permission denied`가 나와야 한다. 프로필이 끼어들 수 있는 쓰기 검사 훅(예: `profile.canWrite(state, path)`)이 필요하다. |
| src/commands/fs.js | cp, mv, chmod, chown, ls -R, ls -i, ls -S가 권한을 검사하지 않거나 지원하지 않는다. 프로필에서 ls, cat, head, tail, wc, grep, mkdir, touch, rm만 감쌌다. |
| src/shell.js | 별칭을 재귀로 풀지 않는다(한 단계). Ubuntu의 `ll`은 `ls -alF`이고 `ls`는 `ls --color=auto`라 `ll`을 `ls --color=auto -alF`로 미리 펼쳐 넣었고, `alias` 출력에서만 색 옵션을 뺀다. |
| src/shell.js | `rootAliases`는 별칭을 덮어쓰기만 해서 root에서 별칭을 없앨 수 없다. Ubuntu root에는 ls 색이 없고 ll도 없다. `ls`를 `ls`로 덮어써 색만 껐고 `ll`은 root에도 남는다. 값이 null이면 삭제하는 규칙이 있으면 된다. |
| src/os/registry.js, src/session.js | `profile.aliases`가 모든 세션이 공유하는 객체라 `alias`/`unalias`로 바꾼 값이 다음 세션에 남는다. initState에서 매번 초기화해 우회했다. 세션별 복사본이 있으면 좋다. |
| src/session.js | `state.gids = profile.groups`로 같은 객체를 쓴다. groupadd가 프로필 선언값을 바꿔 다음 세션의 번호가 밀린다. initState에서 복사해 우회했다. |
| src/session.js | `profile.notFound(name)`이 상태를 받지 못한다. 설치 여부에 따라 문구가 달라서(`Command 'tree' not found, but can be installed with:`) 모듈 변수에 마지막 세션 상태를 저장해 쓴다. 세션이 둘 이상 동시에 있으면 틀린다. `notFound(name, state)`로 받으면 된다. |
| src/commands/sys.js | 공통 `id`가 `context=` 항목(SELinux)을 붙인다. Ubuntu에는 없어서 프로필에서 `id`를 다시 만들었다. `profile.selinuxContext`가 없으면 생략하는 규칙이 있으면 중복이 줄어든다. |
| src/commands/sys.js | 공통 `date`가 시간대 약어를 `profile.tzAbbr` 하나로 고정한다. `timedatectl set-timezone`으로 시간대를 바꾸면 약어가 따라가야 해서 프로필에서 `date`를 다시 만들었다. |
| src/shell.js | `kill`, `history` 같은 내장 이름을 프로필이 정의하면 우선하는 규칙이 있어 쓸 수 있었다. 이 규칙이 문서에 있으면 좋다. |
| src/shell.js | 프로필 명령이 하위 쉘 줄(`sudo bash -c`, `xargs`)을 돌릴 공식 방법이 없다. `shell.exec`을 직접 불러 `term.print`를 잠시 바꿔서 출력을 모았다. `ctx.run(line)` 같은 도우미가 있으면 안전하다. |
| tests/helpers.js | `ask`의 답이 모자라면 'n'을 쓴다. `sudo`처럼 비밀번호를 묻는 명령이 많은 OS에서는 답 개수 세기가 번거롭다. 같은 값을 계속 쓰는 옵션이 있으면 좋다. |
| src/session.js, src/shell.js | 시간이 걸리는 작업(apt Get 줄 사이, lvextend, 재부팅)을 짧게 흉내 낼 `ctx.sleep(ms)`가 없다. 지금은 출력만 한꺼번에 낸다. 테스트에서는 즉시 반환하는 구현이 필요하다. |
| src/shell.js | 리다이렉션(`>`), cp, mv, chmod가 읽기 전용 마운트를 모른다. 프로필은 touch, mkdir, rm만 `Read-only file system`으로 막는다. `profile.canWrite(state, path)` 훅이 있으면 한 곳에서 처리할 수 있다. |
| src/session.js | 로그인 세션을 끊고 새로 시작하는 방법이 없어 reboot 뒤에도 같은 세션이 이어진다. 프로필이 `ctx.restart()` 같은 것을 부를 수 있으면 좋다. |
