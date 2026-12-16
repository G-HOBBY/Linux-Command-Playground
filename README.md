# 리눅스 명령어 훈련장

브라우저에서 Rocky Linux 9, Ubuntu 24.04, HP-UX 11i v3, IBM AIX 7.3, Oracle Solaris 11.4의 명령을 입력해 보는 시뮬레이터. 서버 없이 정적 파일만 쓴다. 실제 명령은 실행하지 않고, 가상 파일시스템과 OS별 상태를 흉내 낸다.

## 실행
```
cd "d:\[Vibe_Coding]\개발_리눅스 명령어 시뮬레이터"
python -m http.server 8081
```
브라우저에서 http://localhost:8081 (3000, 5173, 8080은 다른 용도와 겹칠 수 있어 피한다). `file://`로 직접 열면 JS 모듈이 막힌다.

## 테스트
```
node tests/shell.test.js        엔진(파서, 가상 파일시스템, 공통 명령)
node tests/os/<id>.test.js      OS별 (rocky9, ubuntu2404, hpux1131, aix73, sol114)
node tests/smoke.test.js        모든 OS의 카탈로그 예제를 실행해 예외 확인
```

## 구조
```
index.html, style.css
src/main.js          OS 전환, 화면 연결
src/terminal.js      입력줄, 히스토리, Tab 완성
src/reference.js     오른쪽 명령어 참고 패널
src/shell.js         파서·실행(파이프, 리다이렉션, 변수, $(), for/if 한 줄, test)
src/vfs.js           가상 파일시스템
src/spec.js          선언형(고정 출력) 명령 실행기
src/commands/        공통 명령(GNU 계열)
src/os/<id>/         OS별 프로필, 상태, 명령, 카탈로그
src/os/registry.js   OS 목록
docs/                조사(research), 설계, 작성지침(05), 검증 표(verify), 엔진 요청(requests)
```

## 출력 정확도
OS별 출력 중 상당수는 공식 문서와 기억에 기댄 가안이다. 명령별 확인 항목은 `docs/verify/<id>.md`에 있다. 실제 서버 출력과 대조해 고친다. 화면 상태줄의 "일부 출력은 실제 장비와 대조 전입니다"가 그 표시다.

## 제약
- 기술지원이 끝난 OS는 원칙적으로 넣지 않는다. HP-UX 11i v3는 사용자 요청으로 포함했고, 표준 지원이 2025-12-31에 끝났다(조사 자료 기준).
- 로그인, 계정, 인증 기능은 만들지 않았다.
- 편집기(vi), 대화형 화면(top, smitty 등)은 안내 수준이다.

## 화면

| 화면 | 설명 |
|---|---|
| ![Rocky 명령 실행](docs/images/01-rocky-명령.png) | Rocky Linux 9에서 `cat /etc/os-release`, `df -h`, `systemctl status sshd`를 실행한 모습. 오른쪽은 용도별 명령어 참고 패널입니다. |
| ![dnf 설치](docs/images/02-rocky-dnf.png) | `yum install -y nginx`가 줄 단위로 진행되는 모습. |
| ![vi 편집기](docs/images/03-vi편집기.png) | 전체 화면 vi/vim 편집기. `vipractice`로 연습 과제를 풀 수 있습니다. |
| ![AIX](docs/images/04-aix.png) | IBM AIX 7.3 (ksh)에서 `ps -ef`, `lsvg -o`를 실행한 모습. 상단 탭으로 OS를 바꿉니다. |
