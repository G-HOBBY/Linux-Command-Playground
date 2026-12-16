// AIX Toolbox RPM 가상 저장소와 설치 상태. 패키지 이름과 레벨은 시뮬레이터용 가안이다(docs/verify/aix73.md 참고).

export const REPOS = [
  { id: 'AIX_Toolbox', name: 'AIX generic repository' },
  { id: 'AIX_Toolbox_noarch', name: 'AIX noarch repository' },
  { id: 'AIX_Toolbox_73', name: 'AIX 7.3 specific repository' },
];

const p = (name, version, release, arch, repo, sizeKB, summary, requires = [], kind = 'bin') => ({ name, version, release, arch, repo, sizeKB, summary, requires, kind });

// 저장소에 올라 있는 최신 패키지
export function repoRpms() {
  return [
    p('AIX-rpm', '7.3.2.0', '1', 'ppc', 'AIX_Toolbox_73', 12, 'Virtual package reflecting the AIX RPM database', [], 'virtual'),
    p('bash', '5.2.32', '1', 'ppc', 'AIX_Toolbox', 7340, 'The GNU Bourne Again shell', ['readline']),
    p('readline', '8.2', '1', 'ppc', 'AIX_Toolbox', 520, 'A library for editing typed command lines', [], 'lib'),
    p('zlib', '1.3.1', '1', 'ppc', 'AIX_Toolbox', 150, 'The compression and decompression library', [], 'lib'),
    p('openssl', '3.0.15', '1', 'ppc', 'AIX_Toolbox', 9420, 'Secure Sockets Layer and cryptography toolkit', ['zlib']),
    p('libcurl', '8.9.1', '1', 'ppc', 'AIX_Toolbox', 640, 'A library for getting files from web servers', ['openssl', 'zlib'], 'lib'),
    p('curl', '8.9.1', '1', 'ppc', 'AIX_Toolbox', 1180, 'A utility for getting files from remote servers', ['libcurl']),
    p('pcre2', '10.42', '1', 'ppc', 'AIX_Toolbox', 780, 'Perl-compatible regular expression library', [], 'lib'),
    p('wget', '1.21.4', '1', 'ppc', 'AIX_Toolbox', 3420, 'A utility for retrieving files using the HTTP or FTP protocols', ['openssl', 'pcre2']),
    p('git', '2.45.2', '1', 'ppc', 'AIX_Toolbox', 41200, 'Fast distributed version control system', ['libcurl', 'pcre2', 'zlib']),
    p('vim-common', '9.1.0', '1', 'ppc', 'AIX_Toolbox', 22700, 'The common files needed by any version of the VIM editor', [], 'data'),
    p('vim-enhanced', '9.1.0', '1', 'ppc', 'AIX_Toolbox', 3830, 'A version of the VIM editor with scripting support', ['vim-common']),
    p('nano', '7.2', '1', 'ppc', 'AIX_Toolbox', 2210, 'A small text editor'),
    p('gawk', '5.3.0', '1', 'ppc', 'AIX_Toolbox', 2940, 'The GNU version of the awk text processing utility'),
    p('rsync', '3.3.0', '1', 'ppc', 'AIX_Toolbox', 1370, 'A program for synchronizing files over a network', ['zlib']),
    p('sudo', '1.9.15', '1', 'ppc', 'AIX_Toolbox', 5100, 'Allows restricted root access for specified users'),
    p('tmux', '3.4', '1', 'ppc', 'AIX_Toolbox', 760, 'A terminal multiplexer'),
    p('lsof', '4.99.3', '1', 'ppc', 'AIX_Toolbox', 450, 'A utility which lists open files on a Unix system'),
    p('unzip', '6.0', '4', 'ppc', 'AIX_Toolbox', 360, 'A utility for unpacking zip files'),
    p('zip', '3.0', '3', 'ppc', 'AIX_Toolbox', 400, 'A file compression and packaging utility compatible with PKZIP'),
    p('ca-certificates', '2024.2.69', '1', 'noarch', 'AIX_Toolbox_noarch', 1980, 'The Mozilla CA root certificate bundle', [], 'data'),
  ];
}

// 처음부터 설치되어 있는 패키지. 일부는 저장소에 더 새로운 레벨이 있다.
export function baseRpms() {
  return [
    { ...p('AIX-rpm', '7.3.2.0', '1', 'ppc', 'AIX_Toolbox_73', 12, 'Virtual package reflecting the AIX RPM database', [], 'virtual') },
    { ...p('bash', '5.1.16', '1', 'ppc', 'AIX_Toolbox', 7010, 'The GNU Bourne Again shell', ['readline']) },
    { ...p('readline', '8.1', '1', 'ppc', 'AIX_Toolbox', 500, 'A library for editing typed command lines', [], 'lib') },
    { ...p('zlib', '1.2.13', '1', 'ppc', 'AIX_Toolbox', 140, 'The compression and decompression library', [], 'lib') },
    { ...p('openssl', '3.0.12', '1', 'ppc', 'AIX_Toolbox', 9280, 'Secure Sockets Layer and cryptography toolkit', ['zlib']) },
    { ...p('libcurl', '8.4.0', '1', 'ppc', 'AIX_Toolbox', 620, 'A library for getting files from web servers', ['openssl', 'zlib'], 'lib') },
    { ...p('curl', '8.4.0', '1', 'ppc', 'AIX_Toolbox', 1150, 'A utility for getting files from remote servers', ['libcurl']) },
    { ...p('dnf', '4.14.0', '2', 'noarch', 'AIX_Toolbox_noarch', 2880, 'Package manager', [], 'dnf') },
    { ...p('ca-certificates', '2023.2.60', '1', 'noarch', 'AIX_Toolbox_noarch', 1950, 'The Mozilla CA root certificate bundle', [], 'data') },
  ];
}

export const PROTECTED = ['AIX-rpm', 'dnf'];

export const nvr = (r) => `${r.name}-${r.version}-${r.release}`;
export const nvra = (r) => `${nvr(r)}.${r.arch}`;

// 숫자 구간 단위 버전 비교. a가 크면 양수.
export function cmpVer(a, b) {
  const x = a.split(/[.-]/);
  const y = b.split(/[.-]/);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const m = Number(x[i] ?? 0);
    const n = Number(y[i] ?? 0);
    if (m !== n) return m - n;
  }
  return 0;
}
export const cmpRpm = (a, b) => cmpVer(`${a.version}-${a.release}`, `${b.version}-${b.release}`);

export function rpmFiles(r) {
  if (r.kind === 'virtual') return [];
  if (r.kind === 'lib') return [`/opt/freeware/lib/${r.name}.a`];
  if (r.kind === 'data') return [`/opt/freeware/share/${r.name}/README`];
  return [`/opt/freeware/bin/${r.name}`, `/opt/freeware/share/doc/${r.name}-${r.version}/README`];
}

export function placeRpmFiles(vfs, r) {
  for (const f of rpmFiles(r)) {
    const dir = f.slice(0, f.lastIndexOf('/'));
    vfs.mkdirp(dir, '/', { owner: 'root', group: 'system' });
    const bin = f.startsWith('/opt/freeware/bin/');
    vfs.writeFile(f, '/', `${r.name} ${r.version}-${r.release}\n`, { owner: 'root', group: 'system', mode: bin ? 0o755 : 0o644 });
  }
}

export function removeRpmFiles(vfs, r) {
  for (const f of rpmFiles(r)) {
    if (vfs.stat(f, '/', false)) vfs.remove(f, '/');
  }
}

export function sizeText(kb) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} M`;
  return `${kb} k`;
}
