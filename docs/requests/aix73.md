# aix73 엔진·공통 명령 요청

AIX 프로필을 만들면서 엔진에서 부족했던 점. 프로필 쪽에서는 우회해 두었고 코드는 고치지 않았다.

| 위치 | 내용 |
|---|---|
| src/main.js | 상태바가 `profile.uname`의 sysname과 release를 조합해 `AIX 3`으로 보인다. AIX는 `uname -r`이 3, `uname -v`가 7이라 release를 바꿀 수 없다. 상태바에 표시할 문자열을 프로필 필드(예: `statusText`)로 받으면 `AIX 7.3`으로 보일 수 있다. |
| src/shell.js | 따옴표 없는 백슬래시를 토큰화에서 지워서 `echo a\tb`가 AIX ksh와 다르게 동작한다. 프로필의 `echo`는 따옴표 안의 이스케이프만 처리한다. |
| src/shell.js | `$(...)`, 백그라운드 실행, `for`/`if`, 변수 대입이 없다. `for fs in ...; do ...; done` 같은 관리 한 줄 명령은 재현되지 않는다. |
| src/os/registry.js, src/session.js | `state.users/groups/gids`를 프로필 선언값으로 덮어쓴 뒤 `build`를 부른다. mkuser 등 프로필 명령이 바꾼 사용자는 `state.os`와 `/etc/passwd`에 따로 두고 `syncFiles`로 맞춘다. 사용자 상태를 `state.os`에 위임할 수 있는 공식 훅이 있으면 단순해진다. |
| src/main.js, src/reference.js | 구현 여부를 `Object.keys(commands)`로 판정해, 사용법만 응답하는 안내형 명령(aix73 643개, `spec.guide: true`)도 "구현"으로 표시된다. 프로필 필드(예: `guideOnly` 이름 배열)를 받아 참고용으로 구분해 주면 좋다. |
| src/spec.js | 안내형 명령은 `-?`에서 `Usage:` 줄만 낸다. `fallback` 문구에 사용법을 넣어 우회했다. 선언형 spec에 `usage` 필드가 있으면 중복을 줄일 수 있다. |
| src/session.js, src/main.js | `reboot`, `shutdown -Fr` 은 세션을 닫지 못해 프로필에서 부팅 직후 상태로 되돌리는 것으로 대신했다. 명령이 `ctx.requestReconnect()` 같은 훅으로 터미널을 초기화하고 부팅 문구를 다시 보여 줄 수 있으면 실제 동작에 가까워진다. |
| src/shell.js | `yum update; rpm -qa` 같은 `;` 연결과 `$?` 가 없으면 `yum check-update` 의 종료 코드 100(업데이트 있음)을 확인할 수 없다. |
