// OS별 vi 계열 명령의 종류와 표기. 근거는 docs/research/vi-B-OS별.md.
// guess: true 는 버전·기본 옵션·메시지를 실제 장비에서 확인하지 못했다는 표시다.

// 편집기 코어에 넘기는 필드: kind, version, showmode, ruler, compatible, name
const VIM_FULL = {
  kind: 'vim',
  showmode: true,
  ruler: true,
  compatible: false,
  name: 'VIM',
  size: 'Huge',
};
const VIM_SMALL = { ...VIM_FULL, kind: 'vim-tiny', size: 'Small' };
const TRAD = { kind: 'vi', version: '', showmode: false, ruler: false, compatible: true, name: 'vi', size: '' };

// 전통 vi 의 명령행 옵션. flags: 값이 없는 옵션, valued: 값이 필요한 옵션, usage: 잘못된 옵션일 때 출력할 문구
const TRAD_OPTS = {
  aix73: {
    flags: 'lRv',
    valued: 'wytc',
    usage: 'Usage: vi [-l] [-R] [-v] [-r [file]] [-t tag] [-w number] [-y number] [+ | -c subcommand] [file ...]\n',
  },
  sol114: {
    flags: 'lLRSvVsC',
    valued: 'wtc',
    usage: 'Usage: vi [ - | -s ] [-l] [-L] [-R] [-r [file]] [-S] [-t tag] [-v] [-V] [-w n] [+command | -c command] file...\n',
  },
  hpux1131: {
    flags: 'lrRvVxC',
    valued: 'wt',
    usage: 'Usage: vi [-] [-l] [-r] [-R] [-t tag] [-v] [-V] [-w size] [-x] [-C] [+command] [file]...\n',
  },
};

// 버전 출력에 쓰는 빌드 정보(vim 계열만)
const BUILD = {
  rocky9: {
    ver: '8.2',
    date: '2019 Dec 12',
    compiled: 'Aug 15 2025 00:00:00',
    patches: '1-2637',
    by: '<bugzilla@redhat.com>',
    dirs: { sys: '/etc/virc', fallback: '/usr/share/vim' },
  },
  ubuntu2404: {
    ver: '9.1',
    date: '2024 Jan 02',
    compiled: 'Apr  5 2024 15:42:10',
    patches: '1-16, 647, 678, 697',
    by: 'team+vim@tracker.debian.org',
    dirs: { sys: '/etc/vim/vimrc', fallback: '/usr/share/vim' },
  },
  aix73: { ver: '9.0', date: '2022 Jun 28', compiled: 'Mar 14 2024 10:20:31', patches: '1-2092', by: '', dirs: { sys: '/opt/freeware/etc/vimrc', fallback: '/opt/freeware/share/vim' } },
  sol114: { ver: '9.0', date: '2022 Jun 28', compiled: 'Mar 14 2024 10:20:31', patches: '1-2092', by: '', dirs: { sys: '/etc/vim/vimrc', fallback: '/usr/share/vim' } },
};

// 이름별 flavor. 이 표에 없는 이름은 그 OS 에 없는 명령이다.
const TABLE = {
  // vim-minimal 이 vi/view/ex/rvi/rview, vim-enhanced 가 vim/vimdiff/vimtutor 를 준다. 카탈로그에 vim 이 이미 있어 vim-enhanced 가 설치된 것으로 가정한다.
  // vi 는 vim-enhanced 의 /etc/profile.d/vim.sh 별칭을 따라 같은 vim 으로 둔다(별칭 여부 미확인).
  rocky9: {
    vi: { ...VIM_FULL, version: '8.2.2637', guess: true },
    vim: { ...VIM_FULL, version: '8.2.2637', guess: true },
    view: { ...VIM_FULL, version: '8.2.2637', guess: true },
    ex: { ...VIM_FULL, version: '8.2.2637', guess: true },
    rvi: { ...VIM_FULL, version: '8.2.2637', guess: true },
    rview: { ...VIM_FULL, version: '8.2.2637', guess: true },
    vimdiff: { ...VIM_FULL, version: '8.2.2637', guess: true },
    vimtutor: { ...VIM_FULL, version: '8.2.2637', guess: true },
  },
  // 기본 설치는 vim-tiny: compatible, showmode 꺼짐. vim 등은 vim 패키지가 있는 것으로 가정한다.
  ubuntu2404: {
    vi: { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    view: { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    ex: { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    rvi: { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    rview: { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    'vim.tiny': { ...VIM_SMALL, version: '9.1.0016', showmode: false, ruler: false, compatible: true, guess: true },
    vim: { ...VIM_FULL, version: '9.1.0016', guess: true },
    'vim.basic': { ...VIM_FULL, version: '9.1.0016', guess: true },
    rvim: { ...VIM_FULL, version: '9.1.0016', guess: true },
    vimdiff: { ...VIM_FULL, version: '9.1.0016', guess: true },
    vimtutor: { ...VIM_FULL, version: '9.1.0016', guess: true },
  },
  // AIX 는 ex 기반 전통 vi. vim 은 AIX Toolbox 패키지로 가정한다.
  aix73: {
    vi: { ...TRAD, guess: true },
    view: { ...TRAD, guess: true },
    vedit: { ...TRAD, guess: true },
    ex: { ...TRAD, guess: true },
    vim: { ...VIM_FULL, version: '9.0', guess: true },
  },
  hpux1131: {
    vi: { ...TRAD, guess: true },
    view: { ...TRAD, guess: true },
    vedit: { ...TRAD, guess: true },
    ex: { ...TRAD, guess: true },
  },
  // vim, vimdiff, vimtutor 는 editor/vim 패키지(기본 설치 여부 미확인)
  sol114: {
    vi: { ...TRAD, guess: true },
    view: { ...TRAD, guess: true },
    vedit: { ...TRAD, guess: true },
    ex: { ...TRAD, guess: true },
    vim: { ...VIM_FULL, version: '9.0', guess: true },
    vimdiff: { ...VIM_FULL, version: '9.0', guess: true },
    vimtutor: { ...VIM_FULL, version: '9.0', guess: true },
  },
};

export function viNames(osId) {
  return Object.keys(TABLE[osId] ?? {});
}

export function flavorFor(osId, name) {
  return TABLE[osId]?.[name] ?? null;
}

export function tradOpts(osId) {
  return TRAD_OPTS[osId] ?? TRAD_OPTS.aix73;
}

export function buildInfo(osId) {
  return BUILD[osId] ?? BUILD.rocky9;
}

// 카탈로그 항목: [이름, 사용법, 설명, 옵션, 예제]
const VIM_OPTS = () => [
  ['+N', 'N번째 줄에서 시작(+ 만 쓰면 마지막 줄)'],
  ['+/패턴', '패턴을 처음 찾은 곳에서 시작'],
  ['-c 명령', '파일을 연 뒤 ex 명령 실행(+명령 도 같다)'],
  ['-R', '읽기 전용(:w! 로는 쓸 수 있다)'],
  ['-r [파일]', '스왑 파일 복구. 시뮬레이터는 스왑 파일이 없다는 안내만 낸다'],
  ['-u NONE', 'vimrc 없이 시작(compatible 모드)'],
  ['-N, -C', 'nocompatible, compatible 로 시작'],
  ['-o, -O, -p', '분할·탭 열기. 시뮬레이터는 첫 번째 파일만 연다'],
  ['--version', '버전과 빌드 정보 출력'],
  ['-', '표준 입력을 버퍼로 읽는다(ls | vi -)'],
];

const TRAD_CAT_OPTS = {
  aix73: [
    ['+N', 'N번째 줄에서 시작'],
    ['+/패턴', '패턴을 처음 찾은 곳에서 시작'],
    ['-c 명령', '편집 전에 ex 명령 실행(+ 와 같이 쓸 수 없다)'],
    ['-R', '읽기 전용'],
    ['-r [파일]', '복구. 파일 없이 쓰면 저장된 파일 목록'],
    ['-t 태그', '태그가 정의된 곳에서 시작'],
    ['-w 줄수', '창 크기'],
    ['-l', 'LISP 모드'],
  ],
  sol114: [
    ['+N', 'N번째 줄에서 시작'],
    ['+/패턴', '패턴을 처음 찾은 곳에서 시작'],
    ['-c 명령', '편집 전에 ex 명령 실행'],
    ['-R', '읽기 전용'],
    ['-r 파일', '크래시 후 저장된 파일 복구'],
    ['-L', '크래시 후 저장된 파일 목록'],
    ['-t 태그', '태그가 정의된 곳에서 시작'],
    ['-wN', '창 크기'],
  ],
  hpux1131: [
    ['+N', 'N번째 줄에서 시작'],
    ['+/패턴', '패턴을 처음 찾은 곳에서 시작'],
    ['-R', '읽기 전용'],
    ['-r', '복구용으로 저장된 파일 목록'],
    ['-t 태그', '태그가 정의된 곳에서 시작'],
    ['-w 크기', '창 크기'],
    ['-x', '암호화(키 입력 필요). 시뮬레이터는 지원하지 않는다'],
    ['-l', 'LISP 모드'],
  ],
};

const EX_EX = [['ex /etc/hosts', '줄 편집 모드로 열기'], ['ex -s /etc/hosts', '메시지 없이 열기']];

export function viCatalog(osId) {
  const fl = TABLE[osId] ?? {};
  const out = {};
  const vimish = (n) => fl[n]?.kind !== 'vi';
  const vimUsage = (n) => `${n} [옵션] [파일...]`;
  for (const name of Object.keys(fl)) {
    const small = fl[name].size === 'Small';
    const opts = vimish(name) ? VIM_OPTS() : TRAD_CAT_OPTS[osId];
    let desc;
    let examples;
    switch (name) {
      case 'vi':
        desc = vimish(name)
          ? `화면 편집기. ${small ? 'vim-tiny 의 vi(compatible 모드, 모드 표시 없음)' : 'vim 으로 동작한다'}. 키 입력은 브라우저 터미널에서 직접 한다.`
          : '화면 편집기(ex 기반 전통 vi). 키 입력은 브라우저 터미널에서 직접 한다.';
        examples = [['vi /etc/hosts', '파일 열기'], ['vi +10 /etc/hosts', '10번째 줄에서 열기'], ['vi -R /etc/hosts', '읽기 전용으로 열기'], ...(osId === 'hpux1131' ? [] : [['vi -c "set nu" /etc/hosts', '열자마자 줄 번호 켜기']])];
        break;
      case 'view':
        desc = '읽기 전용으로 vi 를 연다. :w! 로는 저장할 수 있다.';
        examples = [['view /etc/hosts', '읽기 전용으로 열기'], ['view +10 /etc/hosts', '10번째 줄에서 열기']];
        break;
      case 'vedit':
        desc = '초보자용 vi. report=1, showmode 가 켜진 상태로 시작한다.';
        examples = [['vedit /etc/hosts', '초보자 설정으로 열기'], ['vedit newfile.txt', '새 파일 만들기']];
        break;
      case 'ex':
        desc = 'vi 의 줄 편집 모드. p 로 출력, w 로 저장, vi 로 화면 편집 전환, q 로 종료한다(s 치환 등은 미지원).';
        examples = EX_EX;
        break;
      case 'rvi':
      case 'rview':
      case 'rvim':
        desc = '제한 모드 편집기. 셸 실행(:!)이 막힌다.';
        examples = [[`${name} /etc/hosts`, '제한 모드로 열기'], [`${name} -R /etc/hosts`, '읽기 전용 제한 모드']];
        break;
      case 'vim.tiny':
        desc = 'vim-tiny 의 실제 실행 파일. 기본 vi 가 이것을 가리킨다.';
        examples = [['vim.tiny /etc/hosts', '파일 열기'], ['vim.tiny --version', '버전 확인']];
        break;
      case 'vim.basic':
        desc = 'vim 패키지의 실제 실행 파일.';
        examples = [['vim.basic /etc/hosts', '파일 열기'], ['vim.basic --version', '버전 확인']];
        break;
      case 'vim':
        desc = osId === 'ubuntu2404' ? 'vim 패키지의 편집기. 기본 설치(vim-tiny)에는 없어 설치한 것으로 가정한다.' : '개선된 vi 편집기. 키 입력은 브라우저 터미널에서 직접 한다.';
        examples = [['vim /etc/hosts', '파일 열기'], ['vim +/root /etc/passwd', 'root 를 찾은 곳에서 열기'], ['vim -R /etc/hosts', '읽기 전용으로 열기'], ['vim --version', '버전 확인']];
        break;
      case 'vimdiff':
        desc = '두 파일을 나란히 비교하는 vim. 시뮬레이터는 비교 화면을 지원하지 않는다.';
        examples = [['vimdiff a.txt b.txt', '두 파일 비교(안내만 출력)'], ['vimdiff --version', '버전 확인']];
        break;
      case 'vimtutor':
        desc = 'vim 연습 문서를 /tmp/tutor 로 복사해 연다(레슨 1.1~1.3 일부).';
        examples = [['vimtutor', '연습 문서 열기'], ['vimtutor ko', '언어 지정(영문 문서가 열린다)']];
        break;
      default:
        continue;
    }
    const usage = name === 'vimtutor' ? 'vimtutor [언어]' : name === 'vimdiff' ? 'vimdiff 파일1 파일2' : vimUsage(name);
    out[name] = [name, usage, desc, name === 'vimtutor' || name === 'ex' ? [] : opts, examples];
  }
  return out;
}
