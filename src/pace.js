// 명령별 출력 속도. 실제 장비처럼 줄 단위로, 간격은 무작위로 흘려 보낸다.
// 값은 밀리초이고, 지정하지 않은 명령은 즉시 출력한다(길면 FAST).

export const FAST = { lead: 0, min: 2, max: 12 };

const PKG_PAUSE = /^(Downloading|Running transaction|Installing|Upgrading|Unpacking|Setting up|Get:|Fetched|Reading|Building|Verifying|Preparing|Retrieving|Transaction|Dependencies resolved|Last metadata|Package .* will be|Analysis|Execution|\* )/;

const PKG = { lead: 500, min: 40, max: 260, pause: [250, 900], re: PKG_PAUSE };
const NET = { lead: 200, min: 120, max: 500 };
const SLOW = { lead: 150, min: 30, max: 140 };

const TABLE = {
  yum: PKG, dnf: PKG, microdnf: PKG, apt: PKG, 'apt-get': PKG, aptitude: PKG, dpkg: SLOW,
  pkg: PKG, pkgadd: PKG, pkgrm: PKG, swinstall: PKG, swremove: PKG, swcopy: PKG, swverify: SLOW,
  installp: PKG, geninstall: PKG, emgr: PKG, snap: PKG, pip: PKG, pip3: PKG, npm: PKG,
  ping: { lead: 100, min: 950, max: 1060 },
  traceroute: { lead: 200, min: 250, max: 900 },
  tracepath: { lead: 200, min: 250, max: 900 },
  mtr: NET,
  curl: NET, wget: NET, scp: NET, sftp: NET, rsync: SLOW, ftp: NET,
  nslookup: { lead: 150, min: 20, max: 80 }, dig: { lead: 150, min: 20, max: 80 },
  find: SLOW, du: SLOW, tar: SLOW, zip: SLOW, unzip: SLOW, gzip: SLOW, bzip2: SLOW, xz: SLOW,
  dd: SLOW, fsck: PKG, mkfs: SLOW, newfs: SLOW, mke2fs: SLOW, fdisk: { lead: 0, min: 0, max: 0 },
  'yum-config-manager': SLOW, updatedb: SLOW, mksysb: PKG, cfgmgr: SLOW, ioscan: SLOW,
  sleep: { lead: 0, min: 0, max: 0 }, make: SLOW, gcc: SLOW, git: SLOW, docker: PKG, podman: PKG,
  freshclam: PKG, certbot: PKG, rpm: SLOW,
};

const FAST_ONLY_FOR_SUB = new Set(['list', 'info', 'search', 'show', 'repolist', 'history', 'provides', 'check-update']);

export function paceFor(name, args) {
  const p = TABLE[name];
  if (!p) return null;
  if (['yum', 'dnf', 'apt', 'apt-get', 'pkg', 'rpm', 'dpkg'].includes(name)) {
    const sub = args.find((a) => !a.startsWith('-'));
    if (name === 'rpm' && !args.some((a) => /^-[a-zA-Z]*[iUFe]/.test(a) && !/^-q/.test(a))) return null;
    if (name === 'dpkg' && !args.some((a) => /^(-i|--install|-r|--remove|-P|--purge)$/.test(a))) return null;
    if (sub && FAST_ONLY_FOR_SUB.has(sub)) return null;
  }
  return p;
}

export const rand = (a, b) => a + Math.random() * (b - a);
