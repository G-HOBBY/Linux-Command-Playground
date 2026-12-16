// :version 과 :help 문구
// 기능 목록(+/-)과 컴파일 날짜는 실제 장비 출력을 확인하지 못해 근사값이다(미확인).

export function versionText(ed) {
  const f = ed.flavor;
  if (f.kind === 'vi') return [`Version ${f.version}`];
  const ver = String(f.version);
  const mm = /^(\d+)\.(\d+)/.exec(ver);
  const major = mm ? `${mm[1]}.${mm[2]}` : ver;
  const patch = /\.(\d+)$/.exec(ver);
  const size = f.kind === 'vim-tiny' ? 'Small' : f.name && /minimal/.test(f.name) ? 'Small' : 'Huge';
  const lines = [
    `VIM - Vi IMproved ${major} (2021 Aug 15, compiled)`,
    patch && ver.split('.').length > 2 ? `Included patches: 1-${patch[1]}` : 'Included patches: 1',
    `${size} version without GUI.  Features included (+) or not (-):`,
  ];
  if (size === 'Huge') {
    lines.push('+acl               +file_in_path      +mouse_urxvt       -tag_any_white', '+autocmd           +find_in_path      +mouse_xterm       +termguicolors', '+cmdline_compl     +folding           +multi_byte        +title', '+eval              +syntax            +viminfo           +wildmenu');
  } else {
    lines.push('-acl               -file_in_path      -mouse_urxvt       -tag_any_white', '-autocmd           -find_in_path      -mouse_xterm       -termguicolors', '-cmdline_compl     -folding           +multi_byte        -title', '-eval              -syntax            -viminfo           -wildmenu');
  }
  lines.push('   system vimrc file: "/etc/vimrc"', '     user vimrc file: "$HOME/.vimrc"');
  return lines;
}

const HELP = [
  '*help.txt*  Simulated help for Vim',
  '',
  'Modes     i a o  insert     v V CTRL-V  visual     :  command-line     <Esc>  back to Normal',
  'Move      h j k l  w b e  0 ^ $  gg G  H M L  f t ; ,  %  { }  /pat ?pat n N * #',
  'Edit      x dd dw cw cc yy p P J  r R ~  u CTRL-R U  .  >> <<  CTRL-A CTRL-X',
  'Objects   iw aw  i" a"  i( a(  i{ a{  ip ap  it at',
  'Files     :w  :q  :wq  :x  ZZ  :q!  :e file  :r file  :w file',
  'Ex        :s/a/b/g  :%s  :g/pat/d  :v/pat/d  :m  :t  :d  :y  :normal  :sort  :set',
  'Registers "ayy  "ap  :reg    Macros  qa ... q  @a  @@',
  '',
  'Press :q to leave this screen.',
];

export function helpText(ed, topic) {
  if (!topic) return HELP;
  const t = topic.toLowerCase();
  const hit = HELP.filter((l) => l.toLowerCase().includes(t));
  if (!hit.length && !/^(:|[a-z]+$|.)/.test(topic)) return null;
  return hit.length ? hit : HELP;
}
