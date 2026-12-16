# IBM AIX 7.3 출력 대조표

출력은 실제 AIX 7.3 장비로 대조하기 전까지 가안이다(프로필에 unverified 표시). 근거 level은 `profile.verifyLevels`(명령 이름 -> real/doc/guess, 원본은 `src/os/aix73/verify.js`)에 있다. real은 sort, uniq, cut, tee처럼 입력이 같으면 출력이 정해지는 동작이고 나머지는 guess다. 카탈로그 777개, 동작 구현 147개(real 8, doc 0, guess 139), 안내형 630개(전부 guess). 파일셋 이름 일부는 실제 존재하는 이름이고, 레벨 번호와 설명 문구는 임의로 정한 값이다.

## 공통

| 항목 | 확인할 점 |
|---|---|
| 프롬프트 | `user@host:cwd #` 형식은 흔한 PS1 설정을 고른 추정. 기본 ksh 프롬프트는 `#`만 나오는 경우가 많다 |
| 쉘 오류 | `ksh: free:  not found.`의 공백 2칸, 마침표 |
| extendfs | AIX에 extendfs 명령은 없다고 보고 `chfs -a size=+NG`와 `extendlv`로 구현했다. 실제 확인 필요 |

## 명령별

| 명령 | 근거 | 확인할 점 |
|---|---|---|
| export | guess | 인자 없을 때 `export NAME=값` 목록 형식(ksh 구현에 따라 `export NAME` 또는 `typeset -x`), 정렬 순서 |
| cat | guess | (근거 없는 가안) |
| cp | guess | `rm: Remove x (yes/no)?` 확인 문구, `0653-509` 계열 오류 문구와 번호 |
| mv | guess | `rm: Remove x (yes/no)?` 확인 문구, `0653-509` 계열 오류 문구와 번호 |
| rm | guess | `rm: Remove x (yes/no)?` 확인 문구, `0653-509` 계열 오류 문구와 번호 |
| mkdir | guess | 오류 문구와 `0653-xxx` 번호 |
| touch | guess | 오류 문구와 `0653-xxx` 번호 |
| chmod | guess | 오류 문구, `chown user:group` 지원 |
| chown | guess | 오류 문구, `chown user:group` 지원 |
| head | guess | (근거 없는 가안) |
| tail | guess | `tail -n +N`, 옛 형식 `tail +N`, 없는 파일 문구 `0652-050`, 잘못된 줄 수 문구(근거 없음) |
| wc | guess | (근거 없는 가안) |
| grep | guess | -r 등 GNU 전용 옵션을 거부할 때의 usage 문구, find -exec 범위 |
| find | guess | -r 등 GNU 전용 옵션을 거부할 때의 usage 문구, find -exec 범위 |
| echo | guess | 백슬래시 이스케이프를 기본으로 해석하는지, `print` 옵션(-n, -r) |
| print | guess | 백슬래시 이스케이프를 기본으로 해석하는지, `print` 옵션(-n, -r) |
| pwd | guess | (근거 없는 가안) |
| history | guess | 번호 뒤 구분이 탭인지 공백인지 |
| date | guess | 기본 출력 `Wed Dec 16 09:30:00 KST 2026`, `+형식` 지원 범위 |
| uname | guess | `uname -a`의 `AIX aix73 3 7 00F9C4A24C00` 형식. 상태바가 `uname -r` 값 3을 그대로 보여 준다 |
| id | guess | (근거 없는 가안) |
| groups | guess | (근거 없는 가안) |
| ls | guess | -l 열 너비와 일자 0 채움(`Dec 02`), total 계산, 색 없음, 심볼릭 링크 표기 |
| ln | guess | 오류 문구와 `0653-xxx` 번호 |
| rmdir | guess | 오류 문구와 `0653-xxx` 번호 |
| chgrp | guess | 오류 문구, `chown user:group` 지원 |
| du | guess | 기본 단위(512바이트 블록)와 -k, -sk 출력 |
| sort | real | 옵션 지원 범위 |
| uniq | real | 옵션 지원 범위 |
| cut | real | 옵션 지원 범위 |
| tee | real | 옵션 지원 범위 |
| more | guess | 페이지 처리 방식 |
| pg | guess | 페이지 처리 방식 |
| ps | guess | `-ef` 헤더 정렬, STIME 표기(당일 시각/이전 `Dec 02`), PID 값, BSD형 `ps aux` 지원 범위와 열, `ps -aux`는 -u가 사용자 목록을 받는다고 보고 거부하지 않음 |
| kill | guess | `kill: 99: 0403-003 The specified process does not exist.` 문구, 쉘 내장 여부 |
| sleep | guess | (근거 없는 가안) |
| who | guess | 출력 열과 한도 기본값 |
| uptime | guess | 출력 열과 한도 기본값 |
| env | guess | 출력 열과 한도 기본값 |
| whence | guess | 출력 열과 한도 기본값 |
| umask | guess | 출력 열과 한도 기본값 |
| ulimit | guess | 출력 열과 한도 기본값 |
| df | guess | 기본 512바이트 블록 열 이름, -g/-m/-k 열 이름과 소수 자릿수, Iused 열, /proc 줄 |
| oslevel | guess | `-s`, `-r` 출력, `7300-02-01-2346` 값. installp 로 서비스팩(7.3.2.2)을 적용하면 `7300-02-02-2420` 으로 바뀌는데 이 값은 임의. `-l`, `-g` 는 지원하지 않음 |
| prtconf | guess | 항목과 순서, 장비 모델·시리얼 값 |
| lsdev | guess | `-C`/`-Cc`/`-P` 열, 상태 문구, 설명 문구 |
| lsattr | guess | `-El`/`-Rl`/`-Dl` 열, 속성 이름과 기본값(sys0, en0, ent0, hdisk) |
| chdev | guess | 성공 문구(`en0 changed`, `Defined`/`Available`), 오류 번호 |
| mkdev | guess | 성공 문구(`en0 changed`, `Defined`/`Available`), 오류 번호 |
| rmdev | guess | 성공 문구(`en0 changed`, `Defined`/`Available`), 오류 번호 |
| lscfg | guess | `-vl` 출력 형식, 위치 코드 |
| cfgmgr | guess | 성공 문구(`en0 changed`, `Defined`/`Available`), 오류 번호 |
| errpt | guess | 요약 열 형식, `-a` 상세, IDENTIFIER와 LABEL 값(OPMSG AA8AB241 등), `-s/-e` 시각 형식 |
| errclear | guess | 문구와 삭제 범위 |
| errlogger | guess | 문구와 삭제 범위 |
| bootinfo | guess | 옵션과 출력(`hdisk0 blv=hd5 pathid=0`) |
| bootlist | guess | 옵션과 출력(`hdisk0 blv=hd5 pathid=0`) |
| lsps | guess | `-a`/`-s` 열 정렬과 값 |
| smitty | guess | 대화형 메뉴를 재현하지 않고 fast path 에 해당하는 명령만 안내한다(curses 화면은 만들지 않음) |
| smit | guess | 대화형 메뉴를 재현하지 않고 안내 문구만 출력 |
| crontab | guess | `-l` 출력, 기본 항목 두 줄, 편집 방식 |
| bosboot | guess | 출력 문구 |
| lsvg | guess | 기본 목록, `lsvg VG`의 라벨 정렬(두 열), PP 수 계산(`floor(size/pp)-1`), -l/-p/-o 열 |
| lspv | guess | 목록(PVID 값), `lspv hdiskN` 상세 라벨, USED PPs 분포(region 4칸) 표기 |
| lslv | guess | 상세 라벨 정렬과 값, -l/-m 출력 |
| lsfs | guess | 열 이름과 너비, Size 단위(512바이트 블록), `-q` 출력 |
| mklv | guess | 이름 자동 부여(`lv00`), PP 반올림, `0516-xxx` 오류 번호와 문구 |
| rmlv | guess | 이름 자동 부여(`lv00`), PP 반올림, `0516-xxx` 오류 번호와 문구 |
| extendlv | guess | 이름 자동 부여(`lv00`), PP 반올림, `0516-xxx` 오류 번호와 문구 |
| mkvg | guess | 출력 문구, `0516-xxx` 번호, 마지막 디스크 제거 시 동작 |
| extendvg | guess | 출력 문구, `0516-xxx` 번호, 마지막 디스크 제거 시 동작 |
| reducevg | guess | 출력 문구, `0516-xxx` 번호, 마지막 디스크 제거 시 동작 |
| crfs | guess | 성공 문구(`File system created successfully.` 뒤 kilobytes 줄), 로그 LV 자동 생성 이름, `rmfs` 시 LV 삭제 문구 |
| chfs | guess | 성공 문구(`File system created successfully.` 뒤 kilobytes 줄), 로그 LV 자동 생성 이름, `rmfs` 시 LV 삭제 문구 |
| rmfs | guess | 성공 문구(`File system created successfully.` 뒤 kilobytes 줄), 로그 LV 자동 생성 이름, `rmfs` 시 LV 삭제 문구 |
| mount | guess | 열 정렬, 옵션 열(`rw,log=...`), 마운트 일시 표기 |
| umount | guess | 열 정렬, 옵션 열(`rw,log=...`), 마운트 일시 표기 |
| lslpp | guess | `-l` 열 너비와 긴 이름 줄바꿈, Path 구분, `-h` 이력, `-L` 출력 |
| installp | guess | 요약 표 형식(Pre-installation Verification, Installation Summary), 레벨 번호, ROOT 파트 줄, update_all 동작, 선행 파일셋 누락 FAILURES 문구와 `-g` 의 Requisites 구역, 이미 설치된 경우 WARNINGS(Already Installed) 문구, `-p` 미리보기 출력, `-r` 로 이전 레벨 복원. `-C` 는 지원하지 않음 |
| geninstall | guess | `-I` 옵션 문자열을 installp 옵션으로 넘기는 방식과 자체 출력 유무. `R:` 접두 RPM 은 지원하지 않음 |
| install_all_updates | guess | 진행 문구(Initializing system parameters 등)와 `Result = SUCCESS` 줄, 설치 요약 위치 |
| instfix | guess | `-i` 출력 문구, ML 이름 형식, 서비스팩 키워드(`7300-02-02_AIX_SP`) 형식 |
| emgr | guess | 출력 문구, 파일셋 검사 결과 |
| lppchk | guess | 출력 문구, 파일셋 검사 결과 |
| lssrc | guess | `-a`/`-g`/`-s` 열(Subsystem, Group, PID, Status), 상태 문구(`active`, `inoperative`) |
| startsrc | guess | `0513-059`, `0513-044` 등 메시지 번호와 문구 |
| stopsrc | guess | `0513-059`, `0513-044` 등 메시지 번호와 문구 |
| refresh | guess | `0513-059`, `0513-044` 등 메시지 번호와 문구 |
| lsitab | guess | inittab 줄 형식, 오류 문구 |
| mkitab | guess | inittab 줄 형식, 오류 문구 |
| chitab | guess | inittab 줄 형식, 오류 문구 |
| rmitab | guess | inittab 줄 형식, 오류 문구 |
| lsuser | guess | 속성 목록과 순서, 기본값, `ALL` 처리, `-a` 출력 |
| mkuser | guess | 기본 그룹(staff), 홈 디렉터리 생성 여부, 오류 번호 `3004-xxx` |
| chuser | guess | 기본 그룹(staff), 홈 디렉터리 생성 여부, 오류 번호 `3004-xxx` |
| rmuser | guess | 기본 그룹(staff), 홈 디렉터리 생성 여부, 오류 번호 `3004-xxx` |
| passwd | guess | 비밀번호 변경 대화 문구 |
| lsgroup | guess | 속성 목록, gid 자동 부여 규칙 |
| mkgroup | guess | 속성 목록, gid 자동 부여 규칙 |
| chgroup | guess | 속성 목록, gid 자동 부여 규칙 |
| rmgroup | guess | 속성 목록, gid 자동 부여 규칙 |
| ifconfig | guess | 플래그 문자열, `tcp_sendspace` 줄 위치, rfc1323 값(1로 고정 표시) |
| entstat | guess | 통계 항목과 순서(축약본) |
| netstat | guess | `-in`, `-rn`, `-an` 열 형식 |
| no | guess | `-a`, `-o` 출력 형식과 기본값 |
| ping | guess | 기본 횟수(4회로 둠, AIX는 중단할 때까지 보내는지), 통계 문구 |
| mktcpip | guess | 인자 요건과 출력 |
| hostname | guess | 변경 시 프롬프트 반영 여부 |
| vmstat | guess | 헤더 구성, System configuration 줄, 열 값(가안 수치) |
| iostat | guess | tty/disk 블록 형식, 열 값 |
| topas | guess | 정적 한 화면으로 출력한다. 실제는 대화형 화면 |
| lparstat | guess | System configuration 줄, 수치 |
| svmon | guess | `-G` 표 형식, 수치 |
| sar | guess | 헤더, 평균 줄, 수치 |
| backup | guess | 아카이브는 시뮬레이터 전용 형식이다. 실제 포맷과 출력 문구 확인 필요 |
| restore | guess | 아카이브는 시뮬레이터 전용 형식이다. 실제 포맷과 출력 문구 확인 필요 |
| mksysb | guess | 아카이브는 시뮬레이터 전용 형식이다. 진행 줄(`N of M files (P%)`) 형식과 실제 출력 문구 확인 필요 |
| savevg | guess | 아카이브는 시뮬레이터 전용 형식이다. 정보 파일 경로(`/tmp/vgdata/VG/VG.data`)와 출력 문구, 없는 VG 오류 번호 `0516-306` |
| tar | guess | 아카이브는 시뮬레이터 전용 형식이다. 실제 포맷과 출력 문구 확인 필요 |
| locale | guess | 근거 없는 가안 |
| sync | guess | 근거 없는 가안 |
| bindprocessor | guess | 근거 없는 가안 |
| sysdumpdev | guess | 근거 없는 가안 |
| cd | guess | 없는 디렉터리 문구 |
| clear | guess | 화면 지우기 동작 |
| whoami | guess | 출력 |
| basename | real | POSIX 규칙대로 접미사를 뗀다 |
| dirname | real | POSIX 규칙대로 디렉터리 부분을 낸다 |
| true | real | 종료 코드 0 |
| false | real | 종료 코드 1 |
| tty | guess | /dev/pts/0 값, 터미널이 아닐 때 문구 not a tty |
| logname | guess | 로그인 이름 출력 |
| getconf | guess | 변수별 값(PAGESIZE, ARG_MAX, OPEN_MAX 등)과 잘못된 변수 오류 문구 |
| lsvgfs | guess | 출력 순서 |
| odmget | guess | CuDv, CuAt stanza 필드 값(status, chgstatus, connwhere, PdDvLn 등), 조건식은 name=만 지원 |
| lsparent | guess | 출력 열과 부모 장치 값 |
| rpm | guess | `-qa` 정렬과 NVR 표기, `-qi` 필드, `-ivh`/`-Uvh` 진행 막대 형식, 의존성 오류 문구, 패키지 목록과 버전은 가안 |
| dnf | guess | AIX Toolbox 의 dnf(4.x) 기준 표 형식, Transaction Summary, Downloading Packages 줄, 저장소 이름(AIX_Toolbox, AIX_Toolbox_noarch, AIX_Toolbox_73), 속도와 크기 수치는 가안 |
| yum | guess | dnf 와 같은 구현. 옛 yum 3.x 출력 형식(Setting up Update Process 등)은 아님 |
| shutdown | guess | `-Fr` 출력(SHUTDOWN PROGRAM, Wait for Rebooting), 확인 질문은 시뮬레이터가 추가한 것. 정지(halt)는 지원하지 않음 |
| reboot | guess | 실제는 출력 거의 없이 세션이 끊김. 시뮬레이터는 확인 질문 후 부팅 직후 상태로 되돌림 |
| halt | guess | 시뮬레이터는 지원하지 않음(안내 문구만) |

## 안내형 명령 (630개, 전부 guess)

동작이나 출력을 재현하지 않는다. `-?`는 `Usage:` 줄만, 그 밖의 인자는 "지원하지 않습니다" 안내를 낸다. 사용법·옵션·예제는 카탈로그 설명이며 실제 AIX 7.3 문서와 대조해야 한다(옵션 철자, 존재 여부, 파일셋). 실제 출력은 서버에서 확인한다.

file, sed, awk, diff, tr, xargs, su, chsh, pwdadm, nice, fuser, truss, lsmcode, lspath, alog, trcrpt, fsck, varyonvg, importvg, exportvg, chvg, chlv, migratepv, mirrorvg, syncvg, suma, nim, lsnim, updtvpkg, mkssys, chssys, rmssys, telinit, traceroute, route, arp, nfso, host, nslookup, tcpdump, nmon, tprof, filemon, lvmstat, cpio, compress, restvg, alt_disk_copy, mkcd, lsmap, lscluster, clRGinfo, lssec, lsrole, lsauth, trustchk, setkst, expr, test, nl, od, strings, split, csplit, comm, cmp, join, paste, fold, pr, cksum, sum, cal, bc, dc, banner, factor, tsort, uuencode, uudecode, dd, fgrep, egrep, ed, pax, diff3, sdiff, bdiff, dircmp, expand, unexpand, mktemp, istat, link, unlink, pathchk, uncompress, zcat, pack, unpack, pcat, iconv, ksh, ksh93, sh, bsh, csh, rksh, alias, unalias, typeset, read, trap, jobs, bg, fg, wait, command, getopts, type, unset, set, shift, nohup, time, timex, at, atq, atrm, batch, renice, tput, stty, tset, reset, tabs, pgrep, pkill, procfiles, proctree, procstack, procwdx, procldd, procsig, procflags, procmap, procrun, procstop, procwait, ipcs, ipcrm, pstat, skulker, w, users, last, whodo, finger, logins, wall, write, mesg, mail, mailx, sendmail, mailq, newaliases, ftp, telnet, ssh, scp, sftp, ssh-keygen, rlogin, rsh, rcp, rexec, tftp, talk, ruptime, rwho, lp, lpstat, enq, qprt, qchk, qcan, qpri, qhld, qmov, lsque, lsquedev, mkque, mkquedev, chque, chquedev, rmque, rmquedev, qadm, qdaemon, lpd, ar, nm, size, strip, make, m4, lex, yacc, ctags, ld, as, xlc, gcc, dbx, adb, ldd, dump, what, prof, gprof, lint, cflow, cxref, sccs, ldedit, accton, acctcom, runacct, ckpacct, dodisk, monacct, prtacct, acctmerg, acctcms, acctcon1, acctcon2, acctdisk, acctdusg, acctprc1, acctprc2, chargefee, fwtmp, wtmpfix, diskusg, lastlogin, nulladm, startup, shutacct, turnacct, sa, ac, odmadd, odmchange, odmdelete, odmshow, odmcreate, odmdrop, lsconn, lsdisp, lskbd, lsfont, lscons, chcons, swcons, mktty, chtty, rmtty, pdisable, penable, pshare, pdelay, chpath, mkpath, rmpath, lsmpio, lsdevinfo, devrsrv, fcstat, lsslot, drmgr, smtctl, lsvpd, vpdupdate, diag, diagrpt, update_flash, invscout, varyoffvg, unmirrorvg, mklvcopy, rmlvcopy, splitlvcopy, cplv, reorgvg, redefinevg, replacepv, chpv, recreatevg, lquerypv, lqueryvg, readvgda, synclvodm, getlvcb, putlvcb, lvmo, mkps, chps, rmps, swapon, swapoff, crjfs2, lsjfs2, chjfs2, rmjfs2, mkfs, logform, defragfs, fsdb, ncheck, fileplace, snapshot, backsnap, mkfifo, mknod, tctl, tapechk, fastboot, fasthalt, init, savebase, sysdumpstart, snap, dumpcheck, dmpfmt, kdb, trace, trcon, trcoff, trcstop, trcnm, trcevgrp, trcdead, ctctrl, errdemon, errupdate, errinstall, logger, syslogd, setclock, cronadm, lslicense, chlicense, lscore, chcore, vmo, ioo, schedo, raso, tunsave, tunrestore, tuncheck, tundefault, inutoc, bffcreate, gencopy, lppmgr, compare_report, sysck, multibos, alt_disk_install, alt_rootvg_op, alt_disk_mksysb, nimadm, nimclient, nimconfig, nimquery, nimdef, nim_master_setup, mkszfile, mkvgdata, savewpar, restwpar, listvgbackup, restorevgfiles, mkdvd, rdump, rrestore, gzip, gunzip, bzip2, zip, unzip, rsync, chsec, mkrole, chrole, rmrole, mkauth, chauth, rmauth, lssecattr, setsecattr, rmsecattr, lskst, swrole, rolelist, lspriv, lsdom, mkdom, chdom, rmdom, usrck, grpck, pwdck, tcbck, chpasswd, chgrpmem, chfn, newgrp, login, acledit, aclget, aclput, aclconvert, audit, auditpr, auditselect, auditbin, auditmerge, auditstream, efsenable, efskeymgr, efsmgr, rmtcpip, hostid, mknamsv, lsnamsv, chnamsv, rmnamsv, namerslv, hostent, dig, rndc, named, ntpdate, ntpq, ntpdc, ntptrace, xntpd, inetd, snmpinfo, iptrace, ipreport, trpt, netpmon, autoconf6, ndp, ndpd-host, traceroute6, genfilt, lsfilt, chfilt, rmfilt, mkfilt, mvfilt, ipsecstat, cu, tip, uucp, exportfs, mknfsexp, chnfsexp, rmnfsexp, lsnfsexp, mknfsmnt, lsnfsmnt, chnfsmnt, rmnfsmnt, showmount, nfsstat, rpcinfo, chnfs, nfs4cl, nfsd, mountd, biod, automount, mkcluster, chcluster, rmcluster, clcmd, cltopinfo, clmgr, clstat, cldump, cllsif, clRGmove, mkwpar, lswpar, startwpar, stopwpar, rmwpar, chwpar, clogin, syncwpar, wparexec, mkwpardata, wlmcntrl, wlmstat, wlmcheck, wlmassign, lsclass, mkclass, chclass, rmclass, lsrset, mkrset, rmrset, attachrset, detachrset, execrset, mpstat, pprof, curt, splat, emstat, alstat, sadc, sa1, sa2, slibclean, genkld, genkex, genld, hpmstat, hpmcount, pmcycles, locktrace, lsrsrc, lsrsrcdef, mkrsrc, chrsrc, rmrsrc, lscondition, lsresponse, lscomg, rmcctrl, lsrpnode, lsrpdomain, ctsnap, man, apropos, whatis, catman, localedef, gencat, dspcat, dspmsg, perl, java, openssl, curl, wget, bash, sudo, less, lsof, python3, git, tmux, quota, quotacheck, quotaon, quotaoff, edquota, repquota, j2edlimit, lpr, lpq, lprm, lpc, cancel, enable, disable, lsallq, lsallqdev, lsprtsv, domainname, ypcat, ypmatch, ypwhich, yppasswd, ypinit, ypbind, ypserv, ldapsearch, ldapadd, ldapmodify, ldapdelete, mksecldap, secldapclntd, ls-secldapclntd, start-secldapclntd, stop-secldapclntd, kinit, klist, kdestroy, kpasswd, config.krb5, mkkrb5clnt, col, colrm, ul, look, spell, units, lastcomm, which, dscrctl, bindintcpu, errctrl, xmwlm, gettimer, settimer, mkcatdefs, cc, c99, fc, readonly

## vi 계열

| 명령 | 확인할 점 |
|---|---|
| vi, view, vedit, ex | 전통 vi 로 열린다. 옵션 범위는 IBM 7.3 문서 기준. 상태줄, `[New file]`, `[Read only]`, showmode 문구, 잘못된 옵션의 Usage 문구는 가안 |
| vim | AIX Toolbox 설치를 가정한 vim 9.0 가안. 버전·빌드 정보 미확인 |
