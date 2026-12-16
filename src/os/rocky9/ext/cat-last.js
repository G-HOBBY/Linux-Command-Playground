const noFull = (c) => ({ err: `${c}: 전체 화면 프로그램은 이 시뮬레이터에서 열 수 없습니다.`, status: 1 });

export const lastGroup = {
  name: '검색·대체 명령·기타',
  commands: [
    ['locate', 'locate [-i] [-c] 패턴', '미리 만든 DB(mlocate)에서 파일 이름을 빠르게 찾는다. 새 파일은 updatedb 후에 보인다.', [['-i', '대소문자 무시'], ['-c', '개수만'], ['-n N', '최대 N개'], ['-e', '실제 존재하는 것만']], [['locate -c sshd_config', '일치 개수', { err: 'locate: can not stat () `/var/lib/mlocate/mlocate.db\': No such file or directory', status: 1 }], ['locate -V', '버전', 'mlocate 0.26']], { ver: 'mlocate 0.26' }],
    ['updatedb', 'updatedb', 'locate가 쓰는 파일 이름 DB를 갱신한다.', [['-U DIR', '검색 시작 위치'], ['-o FILE', 'DB 출력 위치']], [['updatedb', 'DB 갱신'], ['updatedb -U /etc -o /tmp/etc.db', '/etc만 별도 DB로']], { s: true, ver: 'mlocate 0.26' }],
    ['alternatives', 'alternatives --display|--config|--set 이름', '같은 기능을 하는 여러 프로그램 중 기본값을 정한다.', [['--display NAME', '현재 상태'], ['--list', '전체 목록'], ['--set NAME PATH', '지정'], ['--config NAME', '대화식 선택']], [['alternatives --display python', 'python 대체 상태', { err: 'alternatives: error: no alternatives for python', status: 2 }], ['alternatives --list', '전체 목록', 'libnssckbi.so.x86_64\tauto\t/usr/lib64/pkcs11/p11-kit-trust.so\nbuilder\tauto\t/usr/bin/builder-hook-dnf-sample\nlibwbclient.so.0.15-64\tauto\t/usr/lib64/samba/wbclient/libwbclient.so.0.15\n']], { s: true, ver: 'alternatives version 1.24' }],
    ['update-alternatives', 'update-alternatives --display 이름', 'alternatives의 Debian식 호환 이름.', [['--display NAME', '상태'], ['--list NAME', '후보 목록']], [['update-alternatives --list', '전체 목록', 'libnssckbi.so.x86_64\tauto\t/usr/lib64/pkcs11/p11-kit-trust.so\nbuilder\tauto\t/usr/bin/builder-hook-dnf-sample\nlibwbclient.so.0.15-64\tauto\t/usr/lib64/samba/wbclient/libwbclient.so.0.15\n']], { s: true }],
    ['sg', 'sg 그룹 -c "명령"', '다른 그룹 권한으로 명령을 실행한다.', [['-c CMD', '명령 문자열']], [['sg wheel -c id', 'wheel 그룹으로 id', 'uid=0(root) gid=10(wheel) groups=10(wheel),0(root) context=unconfined_u:unconfined_r:unconfined_t:s0-s0:c0.c1023']]],
    ['kexec', 'kexec -l 커널 --initrd=... | -e', '재부팅 없이 다른 커널로 바로 넘어간다.', [['-l', '커널 적재'], ['-e', '즉시 전환'], ['-u', '적재 해제'], ['-p', '크래시 커널 적재']], [['kexec --version', '버전', 'kexec-tools 2.0.29'], ['kexec -e', '전환', { err: 'kexec: 적재된 커널이 없습니다. 먼저 kexec -l을 실행합니다.', status: 1 }]], { s: true, ver: 'kexec-tools 2.0.29' }],
    ['pam_timestamp_check', 'pam_timestamp_check [-k] 사용자', 'pam_timestamp의 인증 캐시를 확인하고 지운다.', [['-k', '캐시 삭제'], ['-d', '대기']], [['pam_timestamp_check -k root', '캐시 삭제']], { s: true }],
    ['unix_chkpwd', 'unix_chkpwd 사용자 nullok', 'PAM이 암호 확인에 쓰는 보조 프로그램이다. 직접 실행하지 않는다.', [], [['unix_chkpwd --help', '도움말']], { s: true }],
    ['rpcbind', 'rpcbind [-w]', 'RPC 포트 매퍼 데몬.', [['-w', '시작 때 상태 복원']], [['rpcbind --version', '버전', 'rpcbind 1.2.6']], { s: true, ver: 'rpcbind 1.2.6' }],
    ['ncdu', 'ncdu [경로]', '디스크 사용량을 탐색하는 화면 도구(EPEL).', [['-x', '다른 파일시스템 제외'], ['-o FILE', '스캔 결과 저장']], [['ncdu /var', '탐색 화면', noFull('ncdu')], ['ncdu --version', '버전', 'ncdu 1.20']], { ver: 'ncdu 1.20' }],
    ['atop', 'atop [-r 파일] [간격]', '프로세스 기록까지 남기는 성능 모니터(EPEL).', [['-r FILE', '기록 재생'], ['-w FILE', '기록 저장']], [['atop', '화면 모니터', noFull('atop')], ['atop -V', '버전', 'Version: 2.11.0 - Max 2024']], { ver: 'Version: 2.11.0 - Max 2024' }],
    ['nmon', 'nmon', '화면 성능 모니터(EPEL).', [['-f', '파일로 수집']], [['nmon', '화면 모니터', noFull('nmon')]]],
    ['ftp', 'ftp [호스트]', 'FTP 클라이언트.', [['-n', '자동 로그인 끔']], [['ftp 192.168.10.1', 'FTP 접속', { err: 'ftp: connect: Network is unreachable', status: 1 }]]],
    ['lftp', 'lftp [-u 사용자] 호스트', '기능이 많은 FTP·SFTP 클라이언트.', [['-u USER', '사용자']], [['lftp --version', '버전', 'LFTP | Version 4.9.2 | Copyright (c) 1996-2020 Alexander V. Lukyanov']], { ver: 'LFTP | Version 4.9.2 | Copyright (c) 1996-2020 Alexander V. Lukyanov' }],
    ['rndc', 'rndc status|reload|flush', 'BIND(named) 데몬을 원격 제어한다.', [['status', '상태'], ['reload', '존 다시 읽기'], ['flush', '캐시 비우기']], [['rndc status', '상태', { err: 'rndc: connect failed: 127.0.0.1#953: connection refused', status: 1 }]]],
    ['mailx', 'mailx [-s 제목] 수신자', 'mail의 다른 이름.', [['-s SUBJ', '제목']], [['mailx -V', '버전', 'v14.9.22']], { ver: 's-nail v14.9.22' }],
    ['whois', 'whois 도메인', '도메인·IP의 등록 정보를 조회한다.', [['-h HOST', '조회 서버']], [['whois rockylinux.org', '등록 정보', { err: 'whois: Name or service not known', status: 2 }]], { ver: 'Version 5.5.13' }],
    ['firewall-offline-cmd', 'firewall-offline-cmd --add-service=이름', 'firewalld가 꺼진 상태에서 설정 파일을 직접 고친다.', [['--add-service=S', '서비스 추가'], ['--add-port=P', '포트 추가'], ['--get-default-zone', '기본 존']], [['firewall-offline-cmd --get-default-zone', '기본 존', 'public'], ['firewall-offline-cmd --add-service=http', 'http 추가', 'success']], { s: true, ver: '1.4.4' }],
    ['firewall-config', 'firewall-config', 'firewalld 그래픽 설정 도구.', [], [['firewall-config', 'GUI', noFull('firewall-config')]]],
    ['firewalld', 'firewalld [--nofork] [--nopid]', 'firewalld 데몬 본체. 보통 systemctl로 제어한다.', [['--nofork', '포그라운드'], ['--debug=N', '디버그']], [['firewalld --version', '버전', '1.3.4']], { s: true, ver: '1.3.4' }],
    ['nm-online', 'nm-online [-t 초] [-s]', 'NetworkManager의 네트워크 연결 완료를 기다린다.', [['-t N', '제한 시간'], ['-q', '조용히'], ['-s', '시작 대기']], [['nm-online', '연결 확인', 'Connecting... 0%\nConnecting... 100%']], { ver: 'nm-online' }],
    ['NetworkManager', 'NetworkManager [--print-config]', 'NetworkManager 데몬 본체.', [['--print-config', '설정 출력'], ['--version', '버전']], [['NetworkManager --version', '버전', '1.52.0-2.el9']], { s: true, ver: '1.52.0-2.el9' }],
  ],
};
