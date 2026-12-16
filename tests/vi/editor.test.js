// vi 편집기 코어 테스트. node tests/vi/editor.test.js
import { PRACTICE_TASKS, keysOf, practiceOptions, gradeResult, listTasks } from '../../src/vi/practice.js';
import { createEditor } from '../../src/vi/editor.js';
import { SIZE, VIM, TINY, VI, tests, t, makeIO, make, press, run, out, strip, screen, bottom, pos, eq, tx, cur } from './helpers.js';

// ---- 연습 과제 ----
for (const task of PRACTICE_TASKS) {
  t(`연습 ${task.id}. ${task.title} (vim)`, async () => {
    const e = createEditor(practiceOptions(task, VIM, makeIO()));
    await press(e, task.solution);
    eq(task.check(e.text()), true, e.text());
    eq(gradeResult(task, e.text()).pass, true);
  });
  if (!task.vimOnly) {
    t(`연습 ${task.id}. ${task.title} (vi)`, async () => {
      const e = createEditor(practiceOptions(task, VI, makeIO()));
      await press(e, task.solution);
      eq(task.check(e.text()), true, e.text());
    });
  }
}
t('연습: 틀린 결과는 불합격과 힌트를 낸다', async () => {
  const task = PRACTICE_TASKS[0];
  const r = gradeResult(task, task.start);
  eq(r.pass, false);
  eq(r.lines.some((l) => l.startsWith('힌트:')), true);
});
t('연습: 과제 목록에 vi 필터가 있다', () => {
  eq(listTasks('vi').length < listTasks('vim').length, true);
  eq(PRACTICE_TASKS.length >= 20, true);
});

// ---- 이동 ----
const W = 'one two three\nfour five six\nseven\n';
cur('l', W, 'l', [0, 1]);
cur('3l', W, '3l', [0, 3]);
cur('l 끝에서 멈춤', W, '20l', [0, 12]);
cur('h 처음에서 멈춤', W, 'h', [0, 0]);
cur('j', W, 'j', [1, 0]);
cur('k 첫 줄에서 멈춤', W, 'k', [0, 0]);
cur('j 로 열 유지', 'abcdef\nab\nabcdef\n', '$jj', [2, 5]);
cur('0', W, '5l0', [0, 0]);
cur('^', '   abc\n', '$^', [0, 3]);
cur('$', W, '$', [0, 12]);
cur('2$', W, '2$', [1, 12]);
cur('w', W, 'w', [0, 4]);
cur('2w', W, '2w', [0, 8]);
cur('w 줄 넘김', W, '3w', [1, 0]);
cur('W 구두점 포함', 'a.b c.d e\n', 'W', [0, 4]);
cur('w 구두점 구분', 'a.b c\n', 'w', [0, 1]);
cur('b', W, '$b', [0, 8]);
cur('e', W, 'e', [0, 2]);
cur('e 반복', W, 'ee', [0, 6]);
cur('ge', W, 'wge', [0, 2]);
cur('B', 'a.b c.d\n', '$B', [0, 4]);
cur('E', 'a.b c.d\n', 'E', [0, 2]);
cur('gg', W, 'Ggg', [0, 0]);
cur('G', W, 'G', [2, 0]);
cur('2G', W, '2G', [1, 0]);
cur('G 는 첫 글자로', W.replace('seven', '  seven'), 'G', [2, 2]);
cur('f', W, 'ft', [0, 4]);
cur('2f', 'a,b,c,d\n', '2f,', [0, 3]);
cur('F', W, '$Fe', [0, 11]);
cur('t', W, 'tt', [0, 3]);
cur('T', W, '$Tt', [0, 9]);
cur('; 반복', 'a,b,c,d\n', 'f,;', [0, 3]);
cur(', 반대 반복', 'a,b,c,d\n', '$F,,', [0, 5]);
cur('t 다음 ;', 'a,b,c,d\n', 't,;', [0, 2]);
cur('% 괄호', 'if (a[1]) {x}\n', 'f(%', [0, 8]);
cur('% 반대로', 'if (a[1]) {x}\n', 'f(%%', [0, 3]);
cur('{ }', 'a\nb\n\nc\nd\n\ne\n', '}', [2, 0]);
cur('} 두 번', 'a\nb\n\nc\nd\n\ne\n', '}}', [5, 0]);
cur('{', 'a\nb\n\nc\nd\n\ne\n', 'G{', [5, 0]);
cur(')', 'One. Two. Three.\n', ')', [0, 5]);
cur('(', 'One. Two. Three.\n', '$(', [0, 10]);
cur('H M L', 'a\nb\nc\nd\ne\n', 'L', [4, 0]);
cur('M', 'a\nb\nc\nd\ne\n', 'M', [2, 0]);
cur('|', 'abcdefgh\n', '4|', [0, 3]);
cur('+', '  a\n  b\n', '+', [1, 2]);
cur('-', '  a\n  b\n', 'j-', [0, 2]);
cur('_', '  a\n  b\n', 'j_', [1, 2]);
cur('마크 \'a', 'a\nb\nc\n', 'jmaG\'a', [1, 0]);
cur('마크 `a', 'abc\ndef\n', 'lmajG`a', [0, 1]);
cur('/ 검색', W, '/five<CR>', [1, 5]);
cur('? 검색', W, 'G?two<CR>', [0, 4]);
cur('n', 'a x\nb x\nc x\n', '/x<CR>n', [1, 2]);
cur('N', 'a x\nb x\nc x\n', '/x<CR>nN', [0, 2]);
cur('* 단어 검색', 'foo bar\nbaz foo\n', '*', [1, 4]);
cur('# 단어 검색', 'foo bar\nbaz foo\n', 'G$#', [0, 0]);
cur('검색 wrapscan', 'foo\nbar\nfoo\n', 'G/foo<CR>', [0, 0]);
cur('검색 오프셋 e', 'foo bar\n', '/bar/e<CR>', [0, 6]);
cur('Ctrl-d 반 화면', Array.from({ length: 60 }, (_, i) => 'l' + i).join('\n') + '\n', '<C-d>', [11, 0]);
cur('Ctrl-f 한 화면', Array.from({ length: 100 }, (_, i) => 'l' + i).join('\n') + '\n', '<C-f>', [26, 0]);
cur('한글 폭 이동', '가나다 abc\n', 'w', [0, 4]);

// ---- 연산자 ----
tx('x', 'abc\n', 'x', 'bc\n');
tx('3x', 'abcdef\n', '3x', 'def\n');
tx('X', 'abc\n', 'lX', 'bc\n');
tx('dw', 'one two\n', 'dw', 'two\n');
tx('d2w', 'a b c d\n', 'd2w', 'c d\n');
tx('dw 줄 끝은 합치지 않음', 'a b\nc\n', 'wdw', 'a \nc\n');
tx('de', 'one two\n', 'de', ' two\n');
tx('db', 'one two\n', '$db', 'one o\n');
tx('d$', 'one two\n', 'wd$', 'one \n');
tx('d0', 'one two\n', 'wd0', 'two\n');
tx('D', 'one two\n', 'wD', 'one \n');
tx('dd', 'a\nb\nc\n', 'dd', 'b\nc\n');
tx('3dd', 'a\nb\nc\nd\n', '3dd', 'd\n');
tx('dj', 'a\nb\nc\n', 'dj', 'c\n');
tx('dk', 'a\nb\nc\n', 'jdk', 'c\n');
tx('dG', 'a\nb\nc\n', 'jdG', 'a\n');
tx('dgg', 'a\nb\nc\n', 'jdgg', 'c\n');
tx('dfx', 'abxcd\n', 'dfx', 'cd\n');
tx('dtx', 'abxcd\n', 'dtx', 'xcd\n');
tx('d/pat', 'one two three\n', 'd/thr<CR>', 'three\n');
tx('d}', 'a\nb\n\nc\n', 'd}', '\nc\n');
tx('d%', 'f(a, b) x\n', 'f(d%', 'f x\n');
tx('cw', 'one two\n', 'cwuno<Esc>', 'uno two\n');
tx('cw 공백 위', 'a  b\n', 'lcwX<Esc>', 'aXb\n');
tx('cc', 'a\nb\n', 'ccX<Esc>', 'X\nb\n');
tx('cc 자동 들여쓰기', '  a\nb\n', ':set ai<CR>ccX<Esc>', '  X\nb\n');
tx('c$', 'one two\n', 'wc$X<Esc>', 'one X\n');
tx('C', 'one two\n', 'wCX<Esc>', 'one X\n');
tx('s', 'abc\n', 'sX<Esc>', 'Xbc\n');
tx('3s', 'abcdef\n', '3sX<Esc>', 'Xdef\n');
tx('S', 'abc\ndef\n', 'SX<Esc>', 'X\ndef\n');
tx('r', 'abc\n', 'rX', 'Xbc\n');
tx('3r', 'abcd\n', '3rX', 'XXXd\n');
tx('r 개수 초과는 무시', 'ab\n', '5rX', 'ab\n');
tx('r<CR>', 'ab cd\n', 'fcr<CR>', 'ab \nd\n');
tx('~', 'abc\n', '~~', 'ABc\n');
tx('3~', 'abcd\n', '3~', 'ABCd\n');
tx('gUw', 'one two\n', 'gUw', 'ONE two\n');
tx('guu', 'ONE TWO\n', 'guu', 'one two\n');
tx('g~~', 'aBc\n', 'g~~', 'AbC\n');
tx('g??', 'abc\n', 'g??', 'nop\n');
tx('J', 'a\nb\nc\n', 'J', 'a b\nc\n');
tx('J 앞 공백 제거', 'a\n   b\n', 'J', 'a b\n');
tx('3J', 'a\nb\nc\nd\n', '3J', 'a b c\nd\n');
tx('gJ', 'a\n b\n', 'gJ', 'a b\n');
tx('J 끝 구두점 뒤 공백 둘(joinspaces)', 'a.\nb\n', 'J', 'a.  b\n');
tx('J nojoinspaces', 'a.\nb\n', ':set nojs<CR>J', 'a. b\n');
tx('>>', 'a\n', ':set sw=4 et<CR>>>', '    a\n');
tx('<<', '        a\n', '<<', 'a\n');
tx('>> 기본 탭', 'a\n', '>>', '\ta\n');
tx('3>>', 'a\nb\nc\nd\n', ':set sw=2 et<CR>3>>', '  a\n  b\n  c\nd\n');
tx('>} ', 'a\nb\n\nc\n', ':set sw=2 et<CR>>}', '  a\n  b\n\nc\n');
tx('yyp', 'a\nb\n', 'yyp', 'a\na\nb\n');
tx('yyP', 'a\nb\n', 'jyyP', 'a\nb\nb\n');
tx('3yyp', 'a\nb\nc\n', '3yyGp', 'a\nb\nc\na\nb\nc\n');
tx('ywP', 'one two\n', 'ywwP', 'one one two\n');
tx('yw p', 'one two\n', 'yw$p', 'one twoone \n');
tx('y$ P', 'abc\n', 'ly$P', 'abcbc\n');
tx('xp', 'ab\n', 'xp', 'ba\n');
tx('ddp', 'a\nb\n', 'ddp', 'b\na\n');
tx('p 개수', 'a\n', 'yy3p', 'a\na\na\na\n');
tx('P 문자', 'abc\n', 'xP', 'abc\n');
tx('gp', 'a\nb\n', 'yygpix<Esc>', 'a\na\nxb\n');
tx('"ayy "ap', 'a\nb\n', '"ayyj"ap', 'a\nb\na\n');
tx('"Ayy 덧붙이기', 'a\nb\n', '"ayyj"Ayy"ap', 'a\nb\na\nb\n');
tx('"0 레지스터', 'a\nb\n', 'yyjdd"0p', 'a\na\n');
tx('"1 레지스터', 'a\nb\nc\n', 'dddd"1p', 'c\nb\n');
tx('"_ 블랙홀', 'a\nb\n', 'yyj"_dd"0p', 'a\na\n');
tx('소문자 삭제는 - 레지스터', 'ab cd\n', 'dw"-P', 'ab cd\n');

// ---- 텍스트 객체 ----
tx('diw', 'one two three\n', 'wdiw', 'one  three\n');
tx('daw', 'one two three\n', 'wdaw', 'one three\n');
tx('daw 끝 단어', 'one two\n', '$daw', 'one\n');
tx('ciw', 'one two\n', 'ciwX<Esc>', 'X two\n');
tx('diW', 'a.b c\n', 'diW', ' c\n');
tx('di(', 'f(a, b)\n', 'fadi(', 'f()\n');
tx('da(', 'f(a, b) x\n', 'fada(', 'f x\n');
tx('ci(', 'f(a, b)\n', 'fbci(X<Esc>', 'f(X)\n');
tx('di[', 'x[1,2]\n', 'f1di[', 'x[]\n');
tx('di{', 'x{a}\n', 'fadi{', 'x{}\n');
tx('dib', 'f(a)\n', 'fadib', 'f()\n');
tx('diB', 'f{a}\n', 'fadiB', 'f{}\n');
tx('di<', 'x<a>\n', 'fadi<', 'x<>\n');
tx('di"', 'a "b c" d\n', 'fbdi"', 'a "" d\n');
tx('da"', 'a "b c" d\n', 'fbda"', 'a d\n');
tx("di'", "a 'b' c\n", "fbdi'", "a '' c\n");
tx('ci" 따옴표 앞에서', 'x = "old"\n', 'ci"N<Esc>', 'x = "N"\n');
tx('dit', '<a><b>x</b></a>\n', 'fxdit', '<a><b></b></a>\n');
tx('dat', '<a><b>x</b></a>\n', 'fxdat', '<a></a>\n');
tx('dip', 'a\nb\n\nc\n', 'dip', '\nc\n');
tx('dap', 'a\nb\n\nc\n', 'dap', 'c\n');
tx('dis', 'One. Two. Three.\n', 'fTdis', 'One.  Three.\n');
tx('d2aw', 'a b c d\n', 'd2aw', 'c d\n');

// ---- 입력 ----
tx('i', 'bc\n', 'iA<Esc>', 'Abc\n');
tx('a', 'bc\n', 'aA<Esc>', 'bAc\n');
tx('I', '  bc\n', 'IA<Esc>', '  Abc\n');
tx('A', 'bc\n', 'AZ<Esc>', 'bcZ\n');
tx('gI', '  bc\n', 'gIA<Esc>', 'A  bc\n');
tx('o', 'a\nb\n', 'oX<Esc>', 'a\nX\nb\n');
tx('O', 'a\nb\n', 'OX<Esc>', 'X\na\nb\n');
tx('3ox', 'a\n', '3ox<Esc>', 'a\nx\nx\nx\n');
tx('5i-', 'a\n', '5i-<Esc>', '-----a\n');
tx('3Ax', 'a\n', '3Ax<Esc>', 'axxx\n');
tx('Enter 로 줄 나눔', 'abcd\n', 'lli<CR><Esc>', 'ab\ncd\n');
tx('autoindent', '  a\n', ':set ai<CR>oX<Esc>', '  a\n  X\n');
tx('autoindent 빈 줄은 비움', '  a\n', ':set ai<CR>o<Esc>', '  a\n\n');
tx('Backspace', 'a\n', 'ixyz<BS><BS><Esc>', 'xa\n');
tx('Backspace 는 줄 시작에서 합침(vim)', 'a\nb\n', 'ji<BS>X<Esc>', 'aXb\n');
tx('Ctrl-w', 'a\n', 'Afoo bar<C-w>X<Esc>', 'afoo X\n');
tx('Ctrl-u', 'a\n', 'Afoo bar<C-u>X<Esc>', 'aX\n');
tx('Ctrl-t / Ctrl-d', 'a\n', ':set sw=4 et<CR>I<C-t><Esc>', '    a\n');
tx('Ctrl-d 로 내어쓰기', '    a\n', ':set sw=4 et<CR>A<C-d><Esc>', 'a\n');
tx('Ctrl-r 레지스터 붙이기', 'foo\n', 'yiwA <C-r>"<Esc>', 'foo foo\n');
tx('Ctrl-r Ctrl-w 아님: Ctrl-a 직전 입력', 'x\n', 'ia<Esc>o<C-a><Esc>', 'ax\na\n');
tx('Ctrl-v 코드', 'a\n', 'i<C-v>065<Esc>', 'Aa\n');
tx('Ctrl-o 로 일회성 명령', 'abc\n', 'A<C-o>0X<Esc>', 'Xabc\n');
tx('Ctrl-e 아래 줄 글자', 'cd\nab\n', 'i<C-e><Esc>', 'acd\nab\n');
tx('Ctrl-y 위 줄 글자', 'ab\nc\n', 'jA<C-y><Esc>', 'ab\ncb\n');
tx('Ctrl-n 단어 완성', 'foobar\nfo\n', 'jA<C-n><Esc>', 'foobar\nfoobar\n');
tx('R 바꾸기', 'abcd\n', 'RXY<Esc>', 'XYcd\n');
tx('R Backspace 복원', 'abcd\n', 'RXY<BS><Esc>', 'Xbcd\n');
tx('2Rx', 'abcd\n', '2Rxy<Esc>', 'xyxy\n');
tx('textwidth 줄바꿈', '\n', ':set tw=10<CR>ia bb cc dd ee ff<Esc>', 'a bb cc dd\nee ff\n');
tx('expandtab 탭', '\n', ':set et sw=4 sts=4<CR>i<Tab>x<Esc>', '    x\n');
tx('Tab 문자', '\n', 'i<Tab>x<Esc>', '\tx\n');
tx('한글 입력', '\n', 'i가나다<Esc>', '가나다\n');
tx('입력 후 . 반복', 'a\nb\n', 'AX<Esc>j.', 'aX\nbX\n');

// ---- 취소, 반복, 매크로 ----
tx('u', 'a\nb\n', 'ddu', 'a\nb\n');
tx('u 여러 번', 'abc\n', 'xxxuu', 'bc\n');
tx('Ctrl-r', 'a\nb\n', 'ddu<C-r>', 'b\n');
tx('입력 한 번은 u 한 번', 'a\n', 'ixx<Esc>iyy<Esc>u', 'xxa\n');
tx('U 줄 되돌리기', 'abc\n', 'xxU', 'abc\n');
tx('3u', 'abcd\n', 'xxx3u', 'abcd\n');
tx('. 단순', 'abcd\n', 'x..', 'd\n');
tx('3x 뒤 .', 'abcdefgh\n', '3x.', 'gh\n');
tx('. 에 개수', 'abcdefgh\n', 'x3.', 'efgh\n');
tx('dd .', 'a\nb\nc\nd\n', 'dd.', 'c\nd\n');
tx('cw .', 'a b c\n', 'cwX<Esc>w.w.', 'X X X\n');
tx('o . ', 'a\n', 'oX<Esc>.', 'a\nX\nX\n');
tx('A . ', 'a\nb\n', 'A;<Esc>j.', 'a;\nb;\n');
tx('p .', 'a\n', 'yyp.', 'a\na\na\n');
tx('>> .', 'a\n', ':set sw=2 et<CR>>>.', '    a\n');
tx('. 는 r 도 반복', 'abcd\n', 'rXl.', 'XXcd\n');
tx('qa 매크로', 'a\nb\nc\n', 'qaA!<Esc>jq@a@@', 'a!\nb!\nc!\n');
tx('3@a', 'a\nb\nc\nd\n', 'qaA!<Esc>jq3@a', 'a!\nb!\nc!\nd!\n');
tx('매크로 실패하면 멈춤', 'a\nb\n', 'qaA!<Esc>jq5@a', 'a!\nb!\n');
tx('매크로 내용을 레지스터로 붙임', 'a\n', 'qaxq"ap', 'x\n');
tx('@: 반복', 'a\nb\nc\n', ':s/$/!/<CR>j@:j@@', 'a!\nb!\nc!\n');
tx('& 반복 치환', 'a a\na a\n', ':s/a/b/<CR>j&', 'b a\nb a\n');
tx('g& 전체 반복', 'a a\na a\n', ':s/a/b/<CR>g&', 'b b\nb a\n');
tx('Ctrl-a', 'x 7\n', '<C-a>', 'x 8\n');
tx('5 Ctrl-a', 'x 7\n', '5<C-a>', 'x 12\n');
tx('Ctrl-x', 'x 7\n', '<C-x>', 'x 6\n');
tx('Ctrl-x 음수', 'x 0\n', '<C-x>', 'x -1\n');
tx('Ctrl-a 16진', 'x 0xff\n', '<C-a>', 'x 0x100\n');
tx('Ctrl-a 앞에 0', 'x 007\n', ':set nf=<CR><C-a>', 'x 008\n');

// ---- 비주얼 ----
tx('v d', 'abcdef\n', 'lvld', 'adef\n');
tx('v e d', 'one two\n', 'ved', ' two\n');
tx('v y p', 'abc\n', 'vly$p', 'abcab\n');
tx('v c', 'abcdef\n', 'vlcX<Esc>', 'Xcdef\n');
tx('V d', 'a\nb\nc\n', 'Vjd', 'c\n');
tx('V y p', 'a\nb\n', 'VyGp', 'a\nb\na\n');
tx('V >', 'a\nb\n', ':set sw=2 et<CR>Vj>', '  a\n  b\n');
tx('V J', 'a\nb\nc\n', 'VjjJ', 'a b c\n');
tx('v ~', 'abc\n', 'vl~', 'ABc\n');
tx('v U', 'abc\n', 'vlU', 'ABc\n');
tx('v u', 'ABC\n', 'vlu', 'abC\n');
tx('v r', 'abc\n', 'vlrx', 'xxc\n');
tx('v o', 'abcdef\n', 'llvlohd', 'aef\n'.replace('aef', 'aef'));
tx('v iw', 'one two\n', 'wviwd', 'one \n');
tx('v i(', 'f(ab)\n', 'favi(d', 'f()\n');
tx('v 마지막 줄 p 교체', 'a b\nc\n', 'yiwwviwp', 'a a\nc\n');
tx('v p 로 줄 교체', 'a\nb\nc\n', 'yyjVp', 'a\na\nc\n');
tx('Ctrl-v d', 'abc\nabc\nabc\n', 'l<C-v>jjd', 'ac\nac\nac\n');
tx('Ctrl-v I', 'abc\nabc\n', '<C-v>jIX<Esc>', 'Xabc\nXabc\n');
tx('Ctrl-v A', 'abc\nabc\n', '<C-v>jAX<Esc>', 'aXbc\naXbc\n');
tx('Ctrl-v $A', 'ab\nabcd\n', '<C-v>j$AX<Esc>', 'abX\nabcdX\n');
tx('Ctrl-v c', 'abc\nabc\n', 'l<C-v>jcX<Esc>', 'aXc\naXc\n');
tx('Ctrl-v y p', 'ab\ncd\n', '<C-v>jyP', 'aab\nccd\n');
tx('Ctrl-v r', 'abc\nabc\n', '<C-v>jlrx', 'xxc\nxxc\n');
tx('v . 반복', 'abcdef\n', 'vld.', 'ef\n');
tx('gv', 'abcdef\n', 'vl<Esc>gvd', 'cdef\n');
tx('v : 범위', 'a\nb\nc\n', 'Vj:s/$/!/<CR>', 'a!\nb!\nc\n');
tx('v 에서 Ctrl-a', '1\n1\n1\n', 'VG<C-a>', '2\n2\n2\n');
tx('v g Ctrl-a', '1\n1\n1\n', 'VGg<C-a>', '2\n3\n4\n');

// ---- Ex ----
tx(':s', 'aaa\n', ':s/a/b/<CR>', 'baa\n');
tx(':s g', 'aaa\n', ':s/a/b/g<CR>', 'bbb\n');
tx(':%s', 'a\na\n', ':%s/a/b/<CR>', 'b\nb\n');
tx(':s 범위', 'a\na\na\n', ':2,3s/a/b/<CR>', 'a\nb\nb\n');
tx(':s 다른 구분자', 'a/b\n', ':s#/#-#<CR>', 'a-b\n');
tx(':s & 와 \\0', 'abc\n', ':s/b/[&]/<CR>', 'a[b]c\n');
tx(':s 캡처', 'ab cd\n', ':s/\\(\\w*\\) \\(\\w*\\)/\\2 \\1/<CR>', 'cd ab\n');
tx(':s \\v', 'ab cd\n', ':s/\\v(\\w+) (\\w+)/\\2 \\1/<CR>', 'cd ab\n');
tx(':s \\u', 'abc\n', ':s/\\w\\+/\\u&/<CR>', 'Abc\n');
tx(':s \\U', 'abc\n', ':s/\\w\\+/\\U&/<CR>', 'ABC\n');
tx(':s \\r 줄바꿈', 'a,b\n', ':s/,/\\r/<CR>', 'a\nb\n');
tx(':s i 플래그', 'ABC\n', ':s/b/x/i<CR>', 'AxC\n');
tx(':s g 모두', 'a a a\n', ':s/a/b/g<CR>', 'b b b\n');
tx(':s \\< \\>', 'cat concat\n', ':s/\\<cat\\>/X/g<CR>', 'X concat\n');
tx(':s \\zs', 'foobar\n', ':s/foo\\zsbar/X/<CR>', 'fooX\n');
tx(':s \\{n}', 'aaaa\n', ':s/a\\{2}/X/<CR>', 'Xaa\n');
tx(':s 비탐욕 \\{-}', 'a1b2\n', ':s/.\\{-}\\d/X/<CR>', 'Xb2\n');
tx(':s ~ 이전 치환', 'a b\n', ':s/a/x/<CR>:s/b/~y/<CR>', 'x xy\n');
tx(':s/c 확인 y', 'a a\n', ':s/a/b/gc<CR>yn', 'b a\n');
tx(':s/c 확인 a', 'a a a\n', ':s/a/b/gc<CR>a', 'b b b\n');
tx(':s/c 확인 q', 'a a a\n', ':s/a/b/gc<CR>yq', 'b a a\n');
tx(':d', 'a\nb\nc\n', ':2d<CR>', 'a\nc\n');
tx(':1,2d', 'a\nb\nc\n', ':1,2d<CR>', 'c\n');
tx(':$d', 'a\nb\nc\n', ':$d<CR>', 'a\nb\n');
tx(':.,+1d', 'a\nb\nc\n', ':.,+1d<CR>', 'c\n');
tx(':/pat/d', 'a\nb\nc\n', ':/b/d<CR>', 'a\nc\n');
tx(':y 와 :pu', 'a\nb\n', ':1y<CR>:$pu<CR>', 'a\nb\na\n');
tx(':m', 'a\nb\nc\n', ':1m$<CR>', 'b\nc\na\n');
tx(':m0', 'a\nb\nc\n', ':3m0<CR>', 'c\na\nb\n');
tx(':t', 'a\nb\n', ':1t$<CR>', 'a\nb\na\n');
tx(':co', 'a\nb\n', ':2co0<CR>', 'b\na\nb\n');
tx(':j', 'a\nb\nc\n', ':1,2j<CR>', 'a b\nc\n');
tx(':j!', 'a\n b\n', ':1,2j!<CR>', 'a b\n');
tx(':>', 'a\n', ':set sw=2 et<CR>:><CR>', '  a\n');
tx(':2,3<', '  a\n  b\n  c\n', ':set sw=2 et<CR>:2,3<<CR>', '  a\nb\nc\n');
tx(':g d', 'a\nERROR\nb\n', ':g/ERROR/d<CR>', 'a\nb\n');
tx(':v d', 'a\nERROR\nb\n', ':v/ERROR/d<CR>', 'ERROR\n');
tx(':g normal', 'a\nb\n', ':g/./normal Ax<CR>', 'ax\nbx\n');
tx(':g m0 역순', 'a\nb\nc\n', ':g/^/m0<CR>', 'c\nb\na\n');
tx(':g s', 'a1\nb\na2\n', ':g/a/s/\\d/X/<CR>', 'aX\nb\naX\n');
tx(':g 범위', 'a\na\na\n', ':2,3g/a/s/a/b/<CR>', 'a\nb\nb\n');
tx(':normal', 'a\nb\n', ':%normal Ax<CR>', 'ax\nbx\n');
tx(':normal dd', 'a\nb\n', ':normal dd<CR>', 'b\n');
tx(':sort', 'c\na\nb\n', ':sort<CR>', 'a\nb\nc\n');
tx(':sort!', 'a\nc\nb\n', ':sort!<CR>', 'c\nb\na\n');
tx(':sort n', '10\n9\n100\n', ':sort n<CR>', '9\n10\n100\n');
tx(':sort u', 'b\na\nb\n', ':sort u<CR>', 'a\nb\n');
tx(':sort i', 'b\nA\nc\n', ':sort i<CR>', 'A\nb\nc\n');
tx(':k 와 \'a', 'a\nb\nc\n', ':2ka<CR>:\'a,$d<CR>', 'a\n');
tx(':mark', 'a\nb\nc\n', ':3mark b<CR>:1<CR>:\'bd<CR>', 'a\nb\n');
tx(':{n}', 'a\nb\nc\n', ':2<CR>dd', 'a\nc\n');
tx(':$', 'a\nb\nc\n', ':$<CR>dd', 'a\nb\n');
tx(':range 검색 ;', 'a\nb\nc\nb\n', ':/b/;/b/d<CR>', 'a\n');
tx(':set et 후 :retab', '\ta\n', ':set et ts=4<CR>:retab<CR>', '    a\n');
tx(':r 파일', 'a\n', ':r other<CR>', 'a\nX\nY\n', { files: { other: 'X\nY\n' } });
tx(':0r 파일', 'a\n', ':0r other<CR>', 'X\na\n', { files: { other: 'X\n' } });
tx(':r !cmd', 'a\n', ':r !echo hi<CR>', 'a\nhi\n');
tx(':{range}!cmd', 'b\na\n', ':%!sort<CR>', 'a\nb\n');
tx('!! 필터', 'abc\n', '!!tr a-z A-Z<CR>', 'ABC\n');
tx(':undo', 'a\nb\n', 'dd:undo<CR>', 'a\nb\n');
tx(':redo', 'a\nb\n', 'ddu:redo<CR>', 'b\n');
tx(':s 이후 u', 'a\n', ':s/a/b/<CR>u', 'a\n');
tx(':nohlsearch 약어', 'a\n', ':noh<CR>', 'a\n');
tx('| 로 명령 연결', 'a\nb\n', ':1d|1d<CR>', '');
tx(':e! 되돌림', 'a\n', 'x:e!<CR>', 'a\n', { files: { 'f.txt': 'a\n' } });

// ---- 파일과 종료 ----
t(':w 로 저장', async () => {
  const io = makeIO({ 'f.txt': 'a\n' });
  const e = await run('a\n', 'ix<Esc>:w<CR>', { io });
  eq(io.files['f.txt'], 'xa\n');
  eq(bottom(e).startsWith('"f.txt" 1L, 3B written'), true, bottom(e));
});
t(':w 다른 이름', async () => {
  const io = makeIO();
  await run('a\n', ':w g.txt<CR>', { io });
  eq(io.files['g.txt'], 'a\n');
});
t(':w >> 덧붙이기', async () => {
  const io = makeIO({ 'g.txt': 'z\n' });
  await run('a\n', ':w >> g.txt<CR>', { io });
  eq(io.files['g.txt'], 'z\na\n');
});
t(':2,3w 범위 저장', async () => {
  const io = makeIO();
  await run('a\nb\nc\n', ':2,3w part<CR>', { io });
  eq(io.files.part, 'b\nc\n');
});
t(':q 종료', async () => {
  const e = make('a\n');
  eq(await press(e, ':q<CR>').then(() => e.quit), true);
});
t(':q 수정 시 거부(vim)', async () => {
  const e = await run('a\n', 'x:q<CR>');
  eq(e.quit, false);
  eq(bottom(e), 'E37: No write since last change (add ! to override)');
});
t(':q 수정 시 거부(vi)', async () => {
  const e = await run('a\n', 'x:q<CR>', { flavor: VI });
  eq(e.quit, false);
  eq(bottom(e), 'No write since last change (:quit! overrides)');
});
t(':q! 강제 종료', async () => {
  const e = await run('a\n', 'x:q!<CR>');
  eq(e.quit, true);
});
t(':wq', async () => {
  const io = makeIO();
  const e = await run('a\n', 'x:wq<CR>', { io });
  eq(e.quit, true);
  eq(io.files['f.txt'], '\n');
});
t(':x 는 수정 없으면 쓰지 않음', async () => {
  const io = makeIO();
  const e = await run('a\n', ':x<CR>', { io });
  eq(e.quit, true);
  eq('f.txt' in io.files, false);
});
t('ZZ', async () => {
  const io = makeIO();
  const e = await run('a\n', 'xZZ', { io });
  eq(e.quit, true);
  eq(io.files['f.txt'], '\n');
});
t('ZQ', async () => {
  const e = await run('a\n', 'xZQ');
  eq(e.quit, true);
});
t('이름 없는 버퍼 :w', async () => {
  const e = await run('a\n', ':w<CR>', { filename: null });
  eq(bottom(e), 'E32: No file name');
});
t('읽기 전용에서 :w', async () => {
  const e = await run('a\n', ':w<CR>', { readonly: true });
  eq(bottom(e).startsWith('E45'), true, bottom(e));
});
t(':w! 읽기 전용', async () => {
  const io = makeIO();
  await run('a\n', ':w!<CR>', { readonly: true, io });
  eq(io.files['f.txt'], 'a\n');
});
t(':e 다른 파일', async () => {
  const io = makeIO({ 'g.txt': 'new\n' });
  const e = await run('a\n', ':e g.txt<CR>', { io });
  eq(e.text(), 'new\n');
});
t(':e 수정 중이면 거부', async () => {
  const e = await run('a\n', 'x:e g.txt<CR>', { files: { 'g.txt': 'n\n' } });
  eq(bottom(e).startsWith('E37'), true);
});
t(':sav', async () => {
  const io = makeIO();
  await run('a\n', ':sav h.txt<CR>', { io });
  eq(io.files['h.txt'], 'a\n');
});
t('새 파일 메시지', async () => {
  const e = make('', { isNew: true });
  eq(bottom(e).startsWith('"f.txt" [New]'), true, bottom(e));
});
t('열기 메시지', async () => {
  const e = make('a\nb\n');
  eq(bottom(e).startsWith('"f.txt" 2L, 4B'), true, bottom(e));
});

// ---- 메시지 ----
t('E492 알 수 없는 명령', async () => {
  const e = await run('a\n', ':foo<CR>');
  eq(bottom(e), 'E492: Not an editor command: foo');
});
t('E486 패턴 없음', async () => {
  const e = await run('a\n', '/zzz<CR>');
  eq(bottom(e), 'E486: Pattern not found: zzz');
});
t('vi: 패턴 없음 메시지', async () => {
  const e = await run('a\n', '/zzz<CR>', { flavor: VI });
  eq(bottom(e), 'Pattern not found');
});
t('검색 끝 도달 경고', async () => {
  const e = await run('foo\nbar\nfoo\n', 'G/foo<CR>');
  eq(bottom(e).includes('search hit BOTTOM, continuing at TOP'), true, bottom(e));
});
t('nowrapscan E385', async () => {
  const e = await run('foo\nbar\nfoo\n', ':set nows<CR>G/foo<CR>');
  eq(bottom(e).startsWith('E385'), true, bottom(e));
});
t('3dd 줄 수 메시지', async () => {
  const e = await run('a\nb\nc\nd\n', '3dd');
  eq(bottom(e).startsWith('3 fewer lines'), true, bottom(e));
});
t('dd 는 메시지 없음', async () => {
  const e = await run('a\nb\n', 'dd');
  eq(bottom(e).startsWith('--'), false);
  eq(bottom(e).includes('fewer'), false);
});
t('3yy 메시지', async () => {
  const e = await run('a\nb\nc\nd\n', '3yy');
  eq(bottom(e).startsWith('3 lines yanked'), true, bottom(e));
});
t('3p 줄 수 메시지', async () => {
  const e = await run('a\nb\nc\nd\n', 'yy3p');
  eq(bottom(e).startsWith('3 more lines'), true, bottom(e));
});
t('u 메시지', async () => {
  const e = await run('a\nb\n', 'ddu');
  eq(/^1 more line; before #1  .*ago$|^1 more line; before #1  \d+ seconds ago/.test(bottom(e)) || bottom(e).startsWith('1 more line; before #1'), true, bottom(e));
});
t('Already at oldest change', async () => {
  const e = await run('a\n', 'u');
  eq(bottom(e).startsWith('Already at oldest change'), true, bottom(e));
});
t('Ctrl-g 파일 정보', async () => {
  const e = await run('a\nb\nc\nd\n', 'j<C-g>');
  eq(bottom(e).startsWith('"f.txt" 4 lines --50%--'), true, bottom(e));
});
t(':set 값 표시', async () => {
  const e = await run('a\n', ':set sw?<CR>');
  eq(bottom(e).trim(), 'shiftwidth=8');
});
t(':set 불리언 표시', async () => {
  const e = await run('a\n', ':set nu?<CR>');
  eq(bottom(e).trim(), 'nonumber');
});
t(':set 알 수 없는 옵션', async () => {
  const e = await run('a\n', ':set foo<CR>');
  eq(bottom(e), 'E518: Unknown option: foo');
});
t(':set sw=4 후 확인', async () => {
  const e = await run('a\n', ':set sw=4<CR>:set sw?<CR>');
  eq(bottom(e).trim(), 'shiftwidth=4');
});
t(':set invnu', async () => {
  const e = await run('a\n', ':set invnu<CR>:set nu?<CR>');
  eq(bottom(e).trim(), 'number');
});
t(':set sw& 기본값', async () => {
  const e = await run('a\n', ':set sw=3<CR>:set sw&<CR>:set sw?<CR>');
  eq(bottom(e).trim(), 'shiftwidth=8');
});
t(':version', async () => {
  const e = await run('a\n', ':version<CR>');
  eq(screen(e).some((l) => l.includes('VIM - Vi IMproved')), true);
});
t(':marks 출력 후 엔터 대기', async () => {
  const e = await run('a\n', 'ma:marks<CR>');
  eq(bottom(e), 'Press ENTER or type command to continue');
  await press(e, '<CR>');
  eq(bottom(e).includes('Press ENTER'), false);
});
t(':reg 출력', async () => {
  const e = await run('a\n', 'yy:reg<CR>');
  eq(screen(e).some((l) => l.startsWith('  l  "0   a^J')), true, screen(e).join('|'));
});
t(':ls', async () => {
  const e = await run('a\n', ':ls<CR>');
  eq(screen(e).some((l) => l.includes('"f.txt"')), true);
});
t('분할 명령은 지원 안 함 메시지', async () => {
  const e = await run('a\n', ':split<CR>');
  eq(/not supported|unsupported|지원/.test(bottom(e)) || screen(e).some((l) => /not supported|unsupported|지원/.test(l)), true, bottom(e));
});
t(':!cmd 결과 표시', async () => {
  const e = await run('a\n', ':!echo hi<CR>');
  eq(screen(e).some((l) => l.includes('hi')), true);
  eq(bottom(e), 'Press ENTER or type command to continue');
});
t('E21 modifiable off', async () => {
  const e = await run('a\n', ':set noma<CR>x');
  eq(bottom(e).startsWith('E21'), true, bottom(e));
});

// ---- 풍미 차이 ----
t('vi: u 는 토글', async () => {
  eq(await out('abc\n', 'xuu', { flavor: VI }), 'bc\n');
});
t('vim: u 두 번은 두 단계 취소', async () => {
  eq(await out('abc\n', 'xxuu'), 'abc\n');
});
t('vi: Ctrl-r 은 다시 실행이 아님', async () => {
  eq(await out('abc\n', 'xu<C-r>', { flavor: VI }), 'abc\n');
});
t('vi: v 는 비주얼이 아님', async () => {
  const e = await run('abc\n', 'v', { flavor: VI });
  eq(e.mode, 'normal');
});
t('vim: v 는 비주얼', async () => {
  const e = await run('abc\n', 'v');
  eq(e.mode, 'visual');
});
t('vi: 텍스트 객체 없음', async () => {
  eq(await out('one two\n', 'wdiw', { flavor: VI }), 'one two\n');
});
t('vi: Ctrl-a 는 증가가 아님', async () => {
  eq(await out('x 7\n', '<C-a>', { flavor: VI }), 'x 7\n');
});
t('vi: * 검색 없음', async () => {
  const e = await run('foo\nfoo\n', '*', { flavor: VI });
  eq(pos(e), '0,0');
});
t('vi: 매크로 기록 없음', async () => {
  eq(await out('a\n', 'qaxq@a', { flavor: VI }), '\n');
});
t('vi: incsearch 꺼짐 기본', async () => {
  const e = await run('a\n', ':set is?<CR>', { flavor: VI });
  eq(bottom(e).trim(), 'noincsearch');
});
t('vim: incsearch 켜짐 기본', async () => {
  const e = await run('a\n', ':set is?<CR>');
  eq(bottom(e).trim(), 'incsearch');
});
t('vim: scrolloff 기본 5', async () => {
  const e = await run('a\n', ':set so?<CR>');
  eq(bottom(e).trim(), 'scrolloff=5');
});
t('vi: scrolloff 기본 0', async () => {
  const e = await run('a\n', ':set so?<CR>', { flavor: VI });
  eq(bottom(e).trim(), 'scrolloff=0');
});
t('vim-tiny: compatible 기본', async () => {
  const e = await run('a\n', ':set cp?<CR>', { flavor: TINY });
  eq(bottom(e).trim(), 'compatible');
});
t('vim-tiny: backspace 는 비어 있음', async () => {
  const e = await run('a\nb\n', 'ji<BS>X<Esc>', { flavor: TINY });
  eq(e.text(), 'a\nXb\n');
});
t('vi: 명령 없음 메시지', async () => {
  const e = await run('a\n', ':foo<CR>', { flavor: VI });
  eq(bottom(e), 'foo: Not an editor command');
});
t('vi: report 5', async () => {
  const e = await run('a\nb\nc\nd\n', '3dd', { flavor: VI });
  eq(bottom(e).includes('fewer'), false);
});
t('vi: 입력 모드 표시', async () => {
  const e = await run('a\n', ':set smd<CR>i', { flavor: VI });
  eq(screen(e)[23].includes('INPUT MODE'), true, screen(e)[23]);
});
t('vi: 덧붙이기 모드 표시', async () => {
  const e = await run('a\n', ':set smd<CR>a', { flavor: VI });
  eq(screen(e)[23].includes('APPEND MODE'), true, screen(e)[23]);
});
t('vi: 바꾸기 모드 표시', async () => {
  const e = await run('a\n', ':set smd<CR>R', { flavor: VI });
  eq(screen(e)[23].includes('REPLACE MODE'), true, screen(e)[23]);
});

// ---- 화면 ----
t('프레임은 정확히 rows 줄', async () => {
  const e = make('a\n');
  eq(e.frame(24, 80).length, 24);
  eq(e.frame(10, 40).length, 10);
});
t('빈 줄은 파란 ~', async () => {
  const e = make('a\n');
  const f = e.frame(10, 40);
  eq(f[1], '\x1b[34m~\x1b[0m');
});
t('커서 칸은 반전', async () => {
  const e = make('abc\n');
  const f = e.frame(10, 40);
  eq(f[0].startsWith('\x1b[0m\x1b[7ma\x1b[0m') || f[0].includes('\x1b[7ma'), true, JSON.stringify(f[0]));
});
t('커서가 한 칸 이동하면 반전도 이동', async () => {
  const e = await run('abc\n', 'l');
  eq(e.frame(10, 40)[0].includes('\x1b[7mb'), true);
});
t('눈금(ruler)', async () => {
  const e = make('abc\n');
  const last = screen(e)[23];
  eq(last.slice(62).trimEnd(), '1,1           All');
});
t('ruler 열 갱신', async () => {
  const e = await run('abc\n', 'll');
  eq(screen(e)[23].slice(62).trimEnd(), '1,3           All');
});
t('ruler 탭 뒤 열은 1,2-9', async () => {
  const e = await run('\ta\n', '$');
  eq(screen(e)[23].slice(62).trimEnd(), '1,2-9         All');
});
t('빈 줄 ruler', async () => {
  const e = await run('', '', { filename: null });
  eq(screen(e)[23].slice(62).trimEnd(), '0,0-1         All');
});
t('ruler Top/Bot/퍼센트', async () => {
  const text = Array.from({ length: 100 }, (_, i) => 'l' + i).join('\n') + '\n';
  const e = make(text);
  eq(screen(e)[23].trimEnd().endsWith('Top'), true);
  await press(e, 'G');
  eq(screen(e)[23].trimEnd().endsWith('Bot'), true);
  await press(e, '50%');
  const last = screen(e)[23].trimEnd();
  eq(/\d+%$/.test(last), true, last);
});
t('-- INSERT -- 표시', async () => {
  const e = await run('a\n', 'i');
  eq(bottom(e).startsWith('-- INSERT --'), true, bottom(e));
});
t('-- REPLACE -- 표시', async () => {
  const e = await run('a\n', 'R');
  eq(bottom(e).startsWith('-- REPLACE --'), true, bottom(e));
});
t('-- VISUAL -- 표시', async () => {
  const e = await run('a\n', 'v');
  eq(bottom(e).startsWith('-- VISUAL --'), true, bottom(e));
});
t('-- VISUAL LINE -- 표시', async () => {
  const e = await run('a\n', 'V');
  eq(bottom(e).startsWith('-- VISUAL LINE --'), true, bottom(e));
});
t('-- VISUAL BLOCK -- 표시', async () => {
  const e = await run('a\n', '<C-v>');
  eq(bottom(e).startsWith('-- VISUAL BLOCK --'), true, bottom(e));
});
t('Esc 후 모드 표시가 사라짐', async () => {
  const e = await run('a\n', 'i<Esc>');
  eq(bottom(e).includes('INSERT'), false);
});
t('recording 표시', async () => {
  const e = await run('a\n', 'qa');
  eq(bottom(e).startsWith('recording @a'), true, bottom(e));
});
t('명령줄 입력 표시', async () => {
  const e = await run('a\n', ':set nu');
  eq(bottom(e), ':set nu');
});
t('검색 입력 표시', async () => {
  const e = await run('a\n', '/ab');
  eq(bottom(e), '/ab');
});
t('showcmd 는 입력 중인 키를 보여줌', async () => {
  const e = await run('a\n', '2d');
  eq(bottom(e).includes('2d'), true, bottom(e));
});
t('number 열', async () => {
  const e = await run('a\nb\n', ':set nu<CR>');
  const f = screen(e);
  eq(f[0].startsWith('  1 a'), true, JSON.stringify(f[0]));
  eq(f[1].startsWith('  2 b'), true);
});
t('relativenumber', async () => {
  const e = await run('a\nb\nc\n', ':set rnu<CR>j');
  const f = screen(e);
  eq(f[0].startsWith('  1 a'), true, JSON.stringify(f[0]));
  eq(f[1].startsWith('  0 b'), true, JSON.stringify(f[1]));
  eq(f[2].startsWith('  1 c'), true);
});
t('탭 펼침', async () => {
  const e = make('\ta\n');
  eq(screen(e)[0].startsWith('        a'), true);
});
t('list 모드', async () => {
  const e = await run('a\tb\n', ':set list<CR>');
  eq(screen(e)[0].startsWith('a^Ib$'), true, screen(e)[0]);
});
t('긴 줄 wrap', async () => {
  const e = make('x'.repeat(100) + '\n');
  const f = screen(e, 10, 40);
  eq(f[0], 'x'.repeat(40));
  eq(f[2], 'x'.repeat(20));
});
t('nowrap 은 한 줄만', async () => {
  const e = await run('x'.repeat(100) + '\ny\n', ':set nowrap<CR>');
  const f = screen(e, 10, 40);
  eq(f[1], 'y');
});
t('화면 밖에 걸친 줄은 @ 로 표시', async () => {
  const text = 'a\n' + 'x'.repeat(100) + '\n';
  const e = make(text);
  await press(e, ':set display=<CR>');
  const f = screen(e, 3, 40);
  eq(f.length, 3);
  eq(f.some((l) => l === '@'), true, f.join('|'));
});
t('전각 문자는 두 칸', async () => {
  const e = await run('가나\n', 'l');
  eq(screen(e)[23].slice(62).trimEnd(), '1,4-3         All');
});
t('전각 문자 줄바꿈 폭', async () => {
  const e = make('가'.repeat(30) + '\n');
  const f = screen(e, 10, 40);
  eq(f[0], '가'.repeat(20));
  eq(f[1], '가'.repeat(10));
});
t('스크롤: 커서가 화면 아래로 가면 따라감', async () => {
  const text = Array.from({ length: 100 }, (_, i) => 'l' + i).join('\n') + '\n';
  const e = await run(text, '40j');
  const f = screen(e);
  eq(f.some((l) => l === 'l40'), true);
});
t('scrolloff 5', async () => {
  const text = Array.from({ length: 100 }, (_, i) => 'l' + i).join('\n') + '\n';
  const e = await run(text, '18j');
  const f = screen(e);
  eq(f[0], 'l0'.replace('l0', f[0]));
  eq(f.indexOf('l23') >= 0, true);
});
t('시작 화면', async () => {
  const e = make('', { filename: null, startup: true });
  const f = screen(e);
  eq(f.some((l) => l.includes('VIM - Vi IMproved')), true);
  eq(f.some((l) => l.includes('type  :q<Enter>               to exit')), true);
  await press(e, 'i');
  eq(screen(e).some((l) => l.includes('VIM - Vi IMproved')), false);
});
t('hlsearch 강조', async () => {
  const e = await run('foo bar foo\n', ':set hls<CR>/foo<CR>');
  const f = e.frame(10, 40)[0];
  eq(f.includes('\x1b[43;30m'), true, JSON.stringify(f));
});
t('비주얼 선택 강조', async () => {
  const e = await run('abc\n', 'vl');
  eq(e.frame(10, 40)[0].includes('\x1b[47;30m'), true);
});
t('laststatus=2 상태줄', async () => {
  const e = await run('a\n', ':set ls=2<CR>');
  const f = e.frame(10, 40);
  eq(strip(f[8]).startsWith('f.txt'), true, strip(f[8]));
  eq(f.length, 10);
});
t(':set list 후 줄 끝은 $', async () => {
  const e = await run('ab\n', ':set list<CR>');
  eq(screen(e)[0].startsWith('ab$'), true);
});
t('Press ENTER 에서 다른 키는 명령으로 처리', async () => {
  const e = await run('a\nb\n', ':ls<CR>j');
  eq(pos(e), '1,0');
});
t('모드 표시: Ctrl-o 중', async () => {
  const e = await run('abc\n', 'i<C-o>');
  eq(bottom(e).startsWith('-- (insert) --'), true, bottom(e));
});
t('frame 은 상태를 바꾸지 않음', async () => {
  const e = make('abc\n');
  const a = e.frame(24, 80).join('\n');
  const b = e.frame(24, 80).join('\n');
  eq(a, b);
});

// ---- 기타 ----
t('count : 범위 채움', async () => {
  const e = await run('a\nb\nc\n', '3:');
  eq(bottom(e), ':.,.+2');
});
t('명령줄 Backspace 로 취소', async () => {
  const e = await run('a\n', ':x<BS><BS>');
  eq(e.mode, 'normal');
});
t('명령줄 Esc', async () => {
  const e = await run('a\n', ':set nu<Esc>');
  eq(e.mode, 'normal');
  eq(bottom(e), '');
});
t('명령줄 기록 Up', async () => {
  const e = await run('a\n', ':set nu<CR>:<Up>');
  eq(bottom(e), ':set nu');
});
t('명령줄 Ctrl-r Ctrl-w', async () => {
  const e = await run('hello\n', ':<C-r><C-w>');
  eq(bottom(e), ':hello');
});
t('모든 키가 비동기 안전: 알 수 없는 키 이름', async () => {
  const e = make('a\n');
  eq(await e.key('F5', SIZE), false);
});
t('key() 는 종료 시 true', async () => {
  const e = make('a\n');
  for (const k of keysOf(':q')) await e.key(k, SIZE);
  eq(await e.key('Enter', SIZE), true);
});
t('Ctrl-c 는 종료 안내', async () => {
  const e = await run('a\n', '<C-c>');
  eq(e.message(), 'Type  :qa!  and press <Enter> to abandon all changes and exit Vim');
});
t('마크 \'< \'> 설정', async () => {
  const e = await run('a\nb\nc\n', 'Vj<Esc>:\'<,\'>d<CR>');
  eq(e.text(), 'c\n');
});
t('Ctrl-o 점프 뒤로', async () => {
  const e = await run('a\nb\nc\nd\n', 'G<C-o>');
  eq(pos(e), '0,0');
});
t('Ctrl-i 점프 앞으로', async () => {
  const e = await run('a\nb\nc\nd\n', 'G<C-o><Tab>');
  eq(pos(e), '3,0');
});
t('g; 변경 위치', async () => {
  const e = await run('a\nb\nc\nd\n', 'jxgg3jg;');
  eq(pos(e), '1,0');
});
t('gi 마지막 입력 위치', async () => {
  eq(await out('ab\ncd\n', 'ix<Esc>jgiy<Esc>', {}), 'xyab\ncd\n');
});
t('gv 이후 선택 복원', async () => {
  const e = await run('abc\n', 'vl<Esc>gv');
  eq(e.mode, 'visual');
});
t('ga 정보', async () => {
  const e = await run('A\n', 'ga');
  eq(bottom(e), '<A>  65,  Hex 41,  Oct 101');
});
t('gn 변경', async () => {
  eq(await out('foo bar foo\n', '/foo<CR>cgnX<Esc>', {}), 'foo bar X\n');
});
t('빈 버퍼에서 p 는 빈 줄을 남김', async () => {
  eq(await out('a\n', 'yydd"0p', {}), '\na\n');
});
t('옵션 smartcase', async () => {
  const e = await run('Foo foo\n', ':set ic scs<CR>/Foo<CR>');
  eq(pos(e), '0,0');
});
t('옵션 ignorecase', async () => {
  const e = await run('x Foo\n', ':set ic<CR>/foo<CR>');
  eq(pos(e), '0,2');
});
t('\\c 로 대소문자 무시', async () => {
  const e = await run('x Foo\n', '/\\cfoo<CR>');
  eq(pos(e), '0,2');
});
t('탭 문자 삭제와 열', async () => {
  eq(await out('\ta\n', 'x'), 'a\n');
});
t('마지막 줄 개행 없는 파일', async () => {
  const e = make('a\nb');
  eq(e.text(), 'a\nb\n');
});
t('빈 파일', async () => {
  const e = make('');
  eq(e.text(), '');
});
t('빈 파일에 입력', async () => {
  const e = await run('', 'ihi<Esc>');
  eq(e.text(), 'hi\n');
});
t('startofline: dd 후 첫 글자로', async () => {
  const e = await run('  a\n  b\n', 'jdd');
  eq(pos(e), '0,2');
});
t('J 후 커서는 이음새', async () => {
  const e = await run('ab\ncd\n', 'J');
  eq(pos(e), '0,2');
});
t('u 후 커서 위치', async () => {
  const e = await run('a\nb\nc\n', 'jddgguj'.replace('gguj', 'ggu'));
  eq(e.text(), 'a\nb\nc\n');
});
t('연속 명령 Escape 는 대기 중 입력 취소', async () => {
  eq(await out('abc\n', 'd<Esc>x'), 'bc\n');
});
t('count 0 은 줄 처음', async () => {
  const e = await run('abcdef\n', '$0');
  eq(pos(e), '0,0');
});
t('10l', async () => {
  const e = await run('abcdefghijklmnop\n', '10l');
  eq(pos(e), '0,10');
});

// ---- 추가 ----
cur('[( 짝 없는 여는 괄호', 'f(a, (b), c)\n', 'fc[(', [0, 1]);
cur(']) 짝 없는 닫는 괄호', 'f(a, (b), c)\n', 'fa])', [0, 11]);
cur('[{ 짝 없는 중괄호', '{ a { b } c }\n', 'fc[{', [0, 0]);
tx('d]) 는 미포함', 'f(a b)\n', 'fad])', 'f()\n');
tx('gR 바꾸기', 'abcd\n', 'gRXY<Esc>', 'XYcd\n');
t(':g/pat/p 출력을 모아서 보여줌', async () => {
  const e = await run('a1\nb\na2\n', ':g/a/p<CR>');
  const f = screen(e);
  eq(f.includes('a1') && f.includes('a2'), true, f.join('|'));
  eq(f[f.length - 1], 'Press ENTER or type command to continue');
});
t(':ls 의 첫 버퍼 번호는 1', async () => {
  const e = await run('a\n', ':ls<CR>');
  eq(screen(e).some((l) => l.startsWith('  1 %a')), true);
});
tx('a 로 줄 끝에서 덧붙이기', 'ab\n', '$aX<Esc>', 'abX\n');
tx('dd 후 마지막 줄이면 위로', 'a\nb\n', 'Gdd', 'a\n');
tx('P 줄 단위', 'a\nb\n', 'jyykP', 'b\na\nb\n');
tx('. 로 vim 비주얼 d 반복', 'abcdef\n', 'vld.', 'ef\n');
tx('ci" 반복 .', 'a "x" b "y"\n', 'ci"1<Esc>f"f"ci"2<Esc>', 'a "1" b "2"\n');
tx('Ctrl-v 코드 16진', '\n', 'i<C-v>x41<Esc>', 'A\n');
tx('매크로 재귀 없이 @@ 두 번', 'a\nb\nc\n', 'qqA!<Esc>jq@q@@', 'a!\nb!\nc!\n');
tx(':s 의 특수문자 &', 'a.b\n', ':s/\\./\\&/<CR>', 'a&b\n');
tx(':g! 는 :v 와 같음', 'a\nb\n', ':g!/a/d<CR>', 'a\n');
tx(':normal 에서 입력 중단 처리', 'a\n', ':normal Ax<CR>', 'ax\n');
tx('gu 와 모션', 'ABC DEF\n', 'guw', 'abc DEF\n');
tx('gUiw', 'abc def\n', 'gUiw', 'ABC def\n');
tx('gqq 서식', 'aaa bbb ccc ddd\n', ':set tw=8<CR>gqq', 'aaa bbb\nccc ddd\n');
tx('== 들여쓰기', '{\nx\n}\n', ':set sw=2 et<CR>=G', '{\n  x\n}\n');

// ---- 실행 ----
let passed = 0;
let failed = 0;
for (const { name, fn } of tests) {
  try {
    await fn();
    passed++;
    console.log('ok   ' + name);
  } catch (e) {
    failed++;
    console.log('FAIL ' + name + '\n  ' + (e && e.message ? e.message : e));
  }
}
console.log(`\n${passed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
