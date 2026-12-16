# AIX 7.3 동작 조사: 여러 단계 또는 상태 변경 명령

사용자 지적("yum update 는 업데이트 목록을 찾고 설치하는데 시뮬레이션이 없다")에 따라 카탈로그 명령 중 정적 출력이나 "지원하지 않습니다"로 처리되던 것을 조사했다. 출력 근거는 모두 guess다(실제 AIX 7.3 장비 대조 전). 표의 "전"은 이번 작업 전, "후"는 이번 작업 후 상태다.

## 결과 표

| 명령 | 전 | 후 | 근거 |
|---|---|---|---|
| yum, dnf | 안내형(사용법만) | 구현. install, update, remove, check-update, list, info, search, repolist, clean, makecache. 의존 패키지 해석, 확인 질문, Downloading, Running transaction, Installed/Upgraded/Removed, Complete! 순서로 진행. `clean all` 뒤 첫 명령은 저장소 메타데이터를 다시 받음. rpm -qa, lslpp -L, /opt/freeware/bin 에 반영 | guess |
| rpm | 안내형 | 구현. -qa, -q, -qi, -ql, -qf, -qR, -ivh, -Uvh, -F, -e(의존성 오류 포함). -ivh 는 이름-버전-릴리스.ppc.rpm 형식의 가상 파일이 있어야 설치 | guess |
| lslpp -L | installp 파일셋만 | RPM 을 유형 R 로 함께 표시 | guess |
| installp 설치 | 정상 경로만. 이미 설치된 경우 지어낸 한 줄 | 선행 파일셋 누락 시 FAILURES, -g 면 Requisites 와 함께 설치, 이미 설치되면 WARNINGS(Already Installed), -p 미리보기, ROOT 파트 요약 줄 | guess |
| installp update_all | 없음(fileset 이름 없음 오류) | 매체의 서비스팩 레벨(7.3.2.2)을 APPLIED 로 적용. oslevel -s 가 `7300-02-02-2420`, instfix -i 에 `7300-02-02_AIX_SP` 추가 | guess |
| installp -r, -c | -r 은 파일셋을 삭제 | -r 은 이전 레벨(COMMITTED)로 복원하고 oslevel 도 되돌림. -c all 로 APPLIED 전체 확정, 확정 뒤에는 -r 불가 | guess |
| installp -u | 있음 | 변경 없음(Pre-deinstall Verification, Deinstalling Software, 요약) | guess |
| installp -C | "지원하지 않음" | 그대로. 설치가 중간에 끊긴 상태(BROKEN)를 만들 방법이 없어 정리할 대상이 없다. 정확한 출력도 모름 | 미구현 |
| geninstall | 안내형 | 구현. installp 를 감싼다(-I 옵션 문자열, -u, -p). R: 접두 RPM 과 -f 목록 파일은 지원하지 않음 | guess |
| install_all_updates | 안내형 | 구현. 진행 문구와 `Result = SUCCESS`, update_all 과 같은 상태 변화 | guess |
| oslevel | -s, -r, -q, 무옵션 | 위 installp 결과를 따라 -s, -r 값 변동. -l, -g(레벨 비교 목록)는 파일셋별 레벨 매핑을 몰라 지원하지 않음 | guess |
| instfix | -i, -k | 서비스팩 키워드가 update_all 로 늘고 -r 로 줄어듦. -k 는 기존 키워드만 조회 | guess |
| smitty, smit | fast path 에 해당하는 명령을 안내 | update_all, commit, reject, remove, reboot, rpm, mksysb, savevg fast path 추가. curses 메뉴는 만들 수 없어 그대로 안내형 | guess |
| emgr | -l 만 | 그대로. 임시 수정(efix) 설치, 제거, 검증 출력 형식을 정확히 모름 | 미구현 |
| nim, nimclient | 안내형 | 그대로. NIM 마스터와 통신해야 하는 명령이라 단일 장비에서 재현할 상태가 없음 | 미구현 |
| shutdown -r, reboot | 안내형 | 확인 질문(ctx.ask) 뒤 부팅 직후 상태로 되돌림. 서비스 PID 재할당, 사용자가 시작한 서비스 중지, 마운트 재구성, uptime·who -b 초기화, errpt 에 SYSTEM SHUTDOWN BY USER / ERROR LOGGING TURNED ON 추가. 세션은 끊지 않음 | guess |
| shutdown(정지), halt | 안내형 | 세션이 끊기므로 지원하지 않는다고 안내 | 미구현 |
| savevg | 안내형 | 구현. 마운트된 VG 의 파일시스템 내용을 아카이브 파일로 저장. tar -t 로 확인 가능. rootvg 는 mksysb 로 안내, 없는 VG 는 0516-306 | guess |
| mksysb | 최종 줄만 | 진행 줄(`N of M files (P%)`) 추가 | guess |
| rmdev -d, cfgmgr | cfgmgr 이 삭제된 디스크를 못 찾음 | rmdev -dl 로 지운 디스크를 cfgmgr 이 다시 구성(lsdev, lspv 반영) | guess |

## 이미 상태를 바꾸고 있어 손대지 않은 것

아래는 조사에서 다른 명령과 일관되게 동작하는 것을 확인했다.

| 명령 | 확인한 동작 |
|---|---|
| mkuser, chuser, rmuser, passwd | /etc/passwd 와 /etc/group 갱신, 홈 디렉터리 생성, lsuser·id 반영, passwd 는 ctx.ask 로 입력 |
| mkvg, extendvg, mklv, extendlv, rmlv, crfs, chfs, rmfs, mount, umount | lsvg, lslv, lsfs, df 가 같은 상태를 보여 줌 |
| chdev, lsattr, mkdev, rmdev(-l) | 속성과 Available/Defined 상태 유지 |
| startsrc, stopsrc, refresh, lssrc | 서비스 PID·상태가 lssrc, ps -ef 에 반영 |
| errpt, errclear, errlogger | 로그 추가·삭제 반영 |
| crontab | -l, 파일 등록은 상태 반영. -e 는 편집기가 필요해 지원하지 않음 |

## 못 한 것

| 항목 | 이유 |
|---|---|
| varyonvg, varyoffvg, importvg, exportvg, chvg, chlv, mirrorvg, syncvg, migratepv, reorgvg | 안내형. LVM 상태 모델(VG 활성 여부, 미러 복사본)이 없어 출력 지어내기를 피함 |
| mkps, chps, swapon | 안내형. lsps 만 구현 |
| alog, trcrpt, snap, fsck, mkcd, alt_disk_copy, updateios, suma | 안내형 |
| installp -C, emgr 설치, nim | 위 표 참고 |
| 재부팅 시 세션 종료, chdev -P 의 재부팅 후 적용 | 엔진에 세션을 닫는 공식 방법이 없음. chdev -P 는 즉시 반영으로 둠 |
| 옛 yum 3.x 출력(Setting up Update Process) | dnf 4 형식 하나만 구현 |

## 확인할 점(실제 서버 대조)

docs/verify/aix73.md 표에 명령별로 정리했다. 특히 dnf 표 열 너비와 속도·크기 수치, 저장소 이름(AIX_Toolbox, AIX_Toolbox_noarch, AIX_Toolbox_73), installp FAILURES·WARNINGS 문구, install_all_updates 진행 문구, shutdown -Fr 출력은 기억에 의존한 추정이다. 패키지 목록과 버전, 서비스팩 레벨 번호(7.3.2.2, 7300-02-02-2420)는 임의 값이다.
