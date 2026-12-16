// 카탈로그의 원래 카테고리는 OS마다 제각각이라, 화면에서는 용도 12가지로 다시 묶는다.
// 판정 순서: 명령 이름 목록 -> 원래 카테고리 이름의 키워드 -> 기타.

export const purposes = [
  { id: 'file', name: '파일·디렉터리', hint: '목록, 복사, 이동, 검색, 링크' },
  { id: 'text', name: '텍스트 처리', hint: '보기, 검색, 정렬, 치환, 편집기' },
  { id: 'archive', name: '압축·백업', hint: 'tar, gzip, 덤프, 복구' },
  { id: 'user', name: '사용자·권한', hint: '계정, 그룹, 소유권, 퍼미션, 쿼터' },
  { id: 'proc', name: '프로세스·성능', hint: '프로세스, CPU, 메모리, I/O, 추적' },
  { id: 'sys', name: '시스템·셸 환경', hint: '시스템 정보, 시간, 변수, 셸 내장' },
  { id: 'disk', name: '디스크·파일시스템', hint: '마운트, 파티션, LVM, ZFS, RAID' },
  { id: 'net', name: '네트워크·원격', hint: '주소, 라우팅, ssh, NFS, 메일' },
  { id: 'pkg', name: '패키지·소프트웨어', hint: '설치, 업데이트, 저장소, 패치' },
  { id: 'svc', name: '서비스·부팅·예약', hint: '서비스, 부팅, cron, 로그' },
  { id: 'sec', name: '보안·감사·암호', hint: 'SELinux, 감사, 암호화, 방화벽' },
  { id: 'virt', name: '가상화·클러스터', hint: '컨테이너, 존, 파티션, HA' },
  { id: 'hw', name: '하드웨어·커널', hint: '장치, 모듈, 커널 파라미터, 펌웨어' },
  { id: 'misc', name: '개발·기타', hint: '컴파일러, 인쇄, 문서, 그 밖' },
];

const names = (s) => s.split(/\s+/).filter(Boolean);

const BY_NAME = {
  file: names(`ls ll dir vdir cd pwd mkdir rmdir touch rm cp mv ln link unlink stat file find locate updatedb mlocate tree realpath readlink basename dirname mktemp install shred truncate fallocate dd lsof fuser namei rename pushd popd dirs chattr lsattr getfacl setfacl sync du df ncdu rsync cpio pax pathchk mkfifo mknod chcon restorecon ln_s which whereis type`),
  text: names(`cat tac more less most head tail wc grep egrep fgrep rgrep zgrep zcat zless zmore sed awk gawk nawk cut paste join comm sort uniq tr fold fmt nl pr column expand unexpand rev tee xargs diff diff3 sdiff cmp patch colordiff vi vim view ex nano pico ed emacs vimdiff strings od hexdump xxd split csplit look spell aspell iconv dos2unix unix2dos col colrm ul bc dc expr factor seq printf echo yes cmp base64 md5sum sha1sum sha224sum sha256sum sha384sum sha512sum cksum sum b2sum shuf tsort numfmt ptx sdiff jq nroff troff man apropos whatis info pinfo`),
  archive: names(`tar gzip gunzip zip unzip bzip2 bunzip2 xz unxz lzma unlzma zstd unzstd lz4 compress uncompress pack unpack pcat zcat bzcat xzcat 7z 7za dump restore ufsdump ufsrestore cpio pax backup restore mksysb savevg restvg mkcd savewpar restwpar zipinfo zipcloak zipsplit funzip rsync dd fbackup frecover fbackup mt tcopy tapeinfo ar`),
  user: names(`id whoami who w users last lastb lastlog finger groups logname useradd userdel usermod groupadd groupdel groupmod passwd chage chpasswd newgrp su sudo visudo sudoedit vipw vigr pwck grpck pwconv pwunconv grpconv grpunconv getent chmod chown chgrp umask login logins sg runuser pkexec nologin lid lsuser mkuser chuser rmuser mkgroup chgroup rmgroup lsgroup chfn chsh quota quotacheck quotaon quotaoff edquota repquota setquota roleadd roledel rolemod profiles auths roles ppriv pfexec userattr usermod logname getfacl setfacl lslogins`),
  proc: names(`ps top htop atop pgrep pkill kill killall pidof pstree nice renice nohup jobs bg fg disown wait time timeout watch uptime vmstat iostat mpstat sar pidstat free sysctl lsof strace ltrace perf iotop iftop nmon topas svmon prstat ptree pargs pstack pmap pfiles psrinfo glance swapinfo kstat truss dtrace tprof netpmon lparstat mpstat uptime fuser pwdx ionice taskset chrt cpulimit schedtool nproc vmtap psrset pbind priocntl proc pwait prun pstop ppgsz sleep at atq atrm batch stdbuf`),
  sys: names(`uname hostname hostnamectl date cal timedatectl hwclock uptime env printenv export unset set alias unalias history clear reset tput stty tty reboot shutdown halt poweroff init telinit locale localectl loadkeys setfont echo test true false exit logout source exec eval read declare local readonly shift trap ulimit umask hash help command builtin let getopts bind complete compgen enable fc caller mapfile readarray shopt typeset sh bash ksh csh tcsh zsh dash fish getconf arch lsb_release nproc id banner uuidgen cal ncal sleep bc script scriptreplay screen tmux wall write mesg talk`),
  disk: names(`mount umount mountpoint findmnt lsblk blkid fdisk sfdisk cfdisk gdisk sgdisk parted partprobe mkfs mke2fs mkfs.ext4 mkfs.xfs mkfs.vfat mkfs.btrfs fsck e2fsck xfs_repair xfs_growfs xfs_info xfs_db xfs_admin tune2fs resize2fs dumpe2fs e2label mkswap swapon swapoff swap swapinfo lvm pvcreate pvs pvdisplay pvremove pvresize pvmove vgcreate vgs vgdisplay vgremove vgextend vgreduce vgchange lvcreate lvs lvdisplay lvremove lvextend lvreduce lvresize lvchange mdadm multipath iscsiadm smartctl hdparm sdparm wipefs losetup dmsetup cryptsetup blockdev partx zpool zfs format fmthard prtvtoc devfsadm cfgadm metadb metainit metastat metaset mkvg extendvg lsvg lslv mklv chlv rmlv crfs chfs rmfs lspv varyonvg varyoffvg importvg exportvg reducevg syncvg lsfs fsck_ufs newfs tunefs fstyp fsdb ncheck vxdisk vxdg vxvol vxassist vxprint vxfs vgscan vgimport vgexport vgcfgbackup vgcfgrestore pvchange lvsplit lvmerge bdf iostat quotacheck df du`),
  net: names(`ip ifconfig route netstat ss ping ping6 traceroute traceroute6 tracepath mtr arp arping nslookup dig host whois curl wget ssh scp sftp ssh-keygen ssh-copy-id ssh-agent ssh-add sshd telnet ftp tftp nc ncat nmap tcpdump tshark ethtool nmcli nmtui nm-online hostname dhclient dhcpcd resolvectl networkctl iwconfig iw rsync nfsstat showmount exportfs mount.nfs rpcinfo rpcbind ypbind ypcat ypmatch ypwhich yppasswd ldapsearch ldapadd ldapmodify ldapdelete kinit klist kdestroy kpasswd mail mailx sendmail postfix postqueue mutt mailq newaliases rlogin rsh rcp rexec nwmgr lanscan lanadmin linkloop ndd dladm ipadm entstat netpmon mktcpip chdev no lsnim nim ipcalc iptraf nethogs vnstat bmon sockstat inetadm netcat telnetd ftpd sendmail rcmd rwho rup ruptime finger talk ntalk wall elinks lynx w3m ifup ifdown brctl bridge tc ipmpstat nwamcfg routeadm snoop`),
  pkg: names(`rpm dnf yum microdnf apt apt-get apt-cache apt-file aptitude dpkg dpkg-query dpkg-reconfigure snap flatpak pip pip3 npm gem cargo pkg pkgadd pkgrm pkginfo pkgchk pkgmk pkgtrans pkgparam swinstall swremove swlist swverify swcopy swpackage swreg swacl swconfig swjob swmodify installp lslpp instfix inutoc geninstall emgr oslevel updatep installer yumdownloader createrepo repoquery reposync repotrack rpm2cpio rpmbuild rpmdb rpmverify rpmquery rpmsign add-apt-repository ppa-purge update-alternatives alien do-release-upgrade unattended-upgrade needrestart debconf dpkg-deb sd beadm patchadd patchrm showrev smpatch pkgutil nimadm bffcreate rpm.rte`),
  svc: names(`systemctl service chkconfig journalctl journalctl systemd-analyze loginctl machinectl busctl hostnamectl timedatectl localectl cron crontab at atq atrm batch anacron logrotate logger dmesg rsyslogd syslogd syslog-ng lastlog last init telinit runlevel who inittab rc svcs svcadm svccfg svcprop inetadm inetconv lssrc startsrc stopsrc refresh chssys mkssys rmssys errpt errclear errlogger alog shutdown reboot halt poweroff wall sysv-rc-conf update-rc.d invoke-rc.d insserv telinit systemd-run systemd-cat systemd-escape systemd-path systemd-tmpfiles systemd-sysusers coredumpctl bootctl kernel-install dracut mkinitrd mkinitramfs update-grub grub2-mkconfig grub2-install grub-install bootlist savebase bosboot cronadm fmadm fmdump mdb prtconf eeprom boot bootadm acctadm cfgmgr`),
  sec: names(`getenforce setenforce sestatus semanage semodule setsebool getsebool restorecon chcon ausearch aureport auditctl auditd augenrules ausyscall aulast aulastlog autrace audit auditconfig praudit auditreduce auditstat openssl gpg gpg2 gpgv certutil update-ca-trust update-ca-certificates keytool ssh-keygen ssh-keyscan fail2ban-client firewall-cmd firewall-offline-cmd iptables ip6tables nft ufw apparmor_status aa-status aa-enforce aa-complain aa-genprof aa-logprof aa-disable aa-unconfined apparmor_parser fapolicyd-cli usbguard clamscan freshclam chkrootkit rkhunter lynis aide aide.wrapper tripwire john hashcat pam_tally2 faillock pam-auth-update authselect authconfig realm sssd sss_cache sssctl getcert ipa pwscore pwmake cracklib-check mkpasswd passwd lsrole mkrole chrole rmrole setkst lskst lssec chsec mkaudit audit trustchk setsecattr mkgroup ppriv privileges cryptoadm digest encrypt decrypt mac kmfcfg pktool sigverify elfsign svcadm`),
  virt: names(`docker podman buildah skopeo crictl runc containerd kubectl kubeadm minikube virsh virt-install virt-manager virt-viewer qemu-img qemu-system-x86_64 qemu-kvm lxc lxd lxc-ls multipass vagrant zoneadm zonecfg zlogin zonestat dispadmin ldm virtinfo mkwpar lswpar startwpar stopwpar rmwpar chwpar syncwpar wparexec lparstat lparcfg drmgr lsslot vparcreate vparstatus vparmodify vparboot parstatus parcreate parmodify parremove hpvmcreate hpvmstatus hpvmmodify hpvmstart hpvmstop cmviewcl cmrunpkg cmhaltpkg cmrunnode cmhaltnode cmapplyconf cmcheckconf cmquerycl clstat clRGmove cldump clmgr cllsnode poolcfg pooladm poolbind psrset kz kzonecfg kzadm`),
  hw: names(`lscpu lsmem lsblk lspci lsusb lshw lsscsi lsmod modprobe insmod rmmod modinfo depmod dmidecode biosdecode hwinfo lsdev lscfg lsattr lsparent lsconn mkdev rmdev chdev cfgmgr ioscan insf rmsf lssf mksf scsimgr fcmsutil prtconf prtdiag prtpicl psrinfo cpustat busstat kmdb mdb modinfo modload modunload devfsadm devlinks drvconfig add_drv rem_drv update_drv sysdef eeprom uname dmesg udevadm udevd lsinitrd dracut sysctl kctune kmtune kcmodule kconfig vmo ioo schedo nfso raso lvmo no tunsave tuncheck tunrestore bootinfo lsmcode diag bosboot bootlist lsslot ipmitool sensors fwupdmgr efibootmgr mokutil nvme smartctl evmctl setpci acpi acpid cpupower cpufreq-info tuned tuned-adm numactl numastat`),
  misc: names(`gcc g++ cc c++ cpp ld as ar nm objdump readelf strip strings ldd ldconfig make cmake autoconf automake ctags gdb valgrind git svn cvs hg python python3 perl ruby php node java javac lua tclsh expect m4 yacc lex bison flex lpr lp lpstat lpq lprm cancel lpadmin lpc cupsd enable disable accept reject man info help apropos whatis banner cal factor script groff nroff troff tbl eqn pic neqn refer soelim pdflatex latex tex dvips ps2pdf gs convert identify xdg-open xclip xsel qdaemon qprt qchk qcan qmov enq splp piobe`),
};

const lookup = (() => {
  const m = new Map();
  for (const [id, list] of Object.entries(BY_NAME)) for (const n of list) if (!m.has(n)) m.set(n, id);
  return m;
})();

// 같은 이름이 여러 용도에 걸치는 경우, 원래 카테고리 쪽 힌트가 더 정확하다.
const BY_CATEGORY = [
  [/가상화|컨테이너|존\(|wpar|vpar|npartition|클러스터|serviceguard|powerha|ldoms|integrity vm/i, 'virt'],
  [/압축|백업|아카이브/, 'archive'],
  [/패키지|소프트웨어|sd-ux|ips|배포/i, 'pkg'],
  [/보안|감사|selinux|암호|접근 제어|ssh|kerberos|rbac|apparmor/i, 'sec'],
  [/사용자|그룹|권한|계정|쿼터/, 'user'],
  [/서비스|systemd|smf|src|로그|예약|스케줄|부팅|inittab|rc 스크립트|오류 로그/i, 'svc'],
  [/네트워크|nfs|nis|메일|접속|통신|원격|iscsi|공유|smb|인증|이름 서비스/i, 'net'],
  [/디스크|lvm|파일 ?시스템|저장소|zfs|svm|vxvm|파티션|fuse/i, 'disk'],
  [/프로세스|성능|모니터|추적|통계|accounting|정산|wlm/i, 'proc'],
  [/장치|하드웨어|커널|모듈|udev|콘솔|odm|덤프|펌웨어/i, 'hw'],
  [/텍스트|편집|검색|변환|문서/, 'text'],
  [/파일·디렉터리/, 'file'],
  [/셸|쉘|내장|환경|시스템 정보|시스템 관리|시스템 설정|시스템 도구|시간/, 'sys'],
  [/개발|컴파일러|인쇄|펄|서버 소프트웨어|toolbox/i, 'misc'],
];

// 이름 목록으로 정하되, 원래 카테고리가 이미 뚜렷한 용도면 카테고리를 먼저 따른다.
const STRONG = new Set(['virt', 'pkg', 'sec', 'archive', 'svc']);

export function purposeOf(name, category) {
  let byCat = 'misc';
  for (const [re, id] of BY_CATEGORY) {
    if (re.test(category)) {
      byCat = id;
      break;
    }
  }
  const byName = lookup.get(name);
  if (!byName) return byCat;
  if (STRONG.has(byCat) && byCat !== byName) return byCat;
  return byName;
}

// 원래 카테고리 배열을 용도별 배열로 바꾼다. 같은 이름이 두 번 나오면 먼저 나온 것만 남긴다.
export function regroup(categories) {
  const seen = new Set();
  const bucket = new Map(purposes.map((p) => [p.id, []]));
  for (const c of categories) {
    for (const cmd of c.commands) {
      if (seen.has(cmd[0])) continue;
      seen.add(cmd[0]);
      bucket.get(purposeOf(cmd[0], c.name)).push(cmd);
    }
  }
  return purposes
    .map((p) => ({ ...p, commands: bucket.get(p.id).sort((a, b) => a[0].localeCompare(b[0])) }))
    .filter((p) => p.commands.length);
}
