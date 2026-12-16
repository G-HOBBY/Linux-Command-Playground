// 연습 과제: 시작 텍스트를 주고, 편집이 끝난 뒤 버퍼 텍스트를 목표와 비교해 합격 여부를 낸다.
// 과제 내용은 docs/research/vi-C-학습.md 4장 기준. vimOnly 는 vim 전용 키가 필요한 과제.

const NAMED = {
  Esc: 'Escape', CR: 'Enter', BS: 'Backspace', Tab: 'Tab', Del: 'Delete', Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft',
  Right: 'ArrowRight', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Space: ' ', lt: '<',
};

// "ihello<Esc>:wq<CR>" 같은 문자열을 키 이름 목록으로
export function keysOf(str) {
  const out = [];
  for (let i = 0; i < str.length; ) {
    if (str[i] === '<') {
      const j = str.indexOf('>', i);
      if (j > i) {
        const name = str.slice(i + 1, j);
        if (NAMED[name]) {
          out.push(NAMED[name]);
          i = j + 1;
          continue;
        }
        if (/^C-.$/.test(name)) {
          out.push('Ctrl-' + name[2].toLowerCase());
          i = j + 1;
          continue;
        }
      }
    }
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    out.push(ch);
    i += ch.length;
  }
  return out;
}

const tasks = [];

function add(title, goal, start, target, hint1, hint2, solution, extra = {}) {
  tasks.push({
    id: tasks.length + 1,
    title,
    goal,
    start: start.join('\n') + '\n',
    target: target.join('\n') + '\n',
    hint: [hint1, hint2],
    solution,
    initCommands: extra.initCommands || [],
    vimOnly: !!extra.vimOnly,
    needsWrite: false,
    check(text) {
      return normalize(text) === normalize(this.target);
    },
  });
}

function normalize(s) {
  return s.replace(/\n+$/, '');
}

add('글자 지우기 (x)', '겹쳐 쓴 글자를 한쪽만 남기고 지운다.',
  ['Thhe quick bbrown fox', 'jumpss over thee lazy', 'dogg.'],
  ['The quick brown fox', 'jumps over the lazy', 'dog.'],
  '겹친 글자 한쪽만 지운다. f 로 글자를 찾아 x 로 지운다.', 'fhx fbx j0 fsx /hee<CR> lx j0 fgx',
  'fhxfbxj0fsx/hee<CR>lxj0fgx');
add('빠진 단어 넣기 (i)', '문장에 빠진 단어를 넣는다.',
  ['The cat sat on mat.', 'Dogs bark at the .', 'Birds sing in morning.'],
  ['The cat sat on the mat.', 'Dogs bark at the moon.', 'Birds sing in the morning.'],
  'i 는 커서 앞, a 는 커서 뒤에 넣는다.', 'fmithe <Esc> j0f.imoon<Esc> j0fmithe <Esc>',
  'fmithe <Esc>j0f.imoon<Esc>j0fmithe <Esc>');
add('줄 끝에 덧붙이기 (A)', '모든 줄 끝에 세미콜론을 붙인다.',
  ['echo hello', 'echo world', 'echo vi'],
  ['echo hello;', 'echo world;', 'echo vi;'],
  '줄 어디서든 A 를 누르면 줄 끝에서 입력이 시작된다.', 'A;<Esc>j.j.',
  'A;<Esc>j.j.');
add('위아래에 새 줄 열기 (o, O)', '빠진 첫째 줄과 셋째 줄을 만든다.',
  ['line two', 'line four'],
  ['line one', 'line two', 'line three', 'line four'],
  '첫 줄 위에는 O, 아래에는 o.', 'Oline one<Esc>joline three<Esc>',
  'Oline one<Esc>joline three<Esc>');
add('줄 삭제와 개수 (dd, 2dd)', 'keep 줄만 남긴다.',
  ['keep 1', 'delete me', 'delete me too', 'keep 2', 'remove', 'keep 3'],
  ['keep 1', 'keep 2', 'keep 3'],
  '둘째 줄에서 2dd, 이어서 remove 줄에서 dd.', 'j 2dd j dd',
  'j2ddjdd');
add('단어와 줄 끝 지우기 (dw, D)', '겹친 단어와 콜론 뒤 꼬리를 지운다.',
  ['Remove the the duplicated word here.', 'Cut this line after here: and delete all of this tail', 'Last line stays.'],
  ['Remove the duplicated word here.', 'Cut this line after here:', 'Last line stays.'],
  '첫 줄은 두 번째 the 에서 dw. 둘째 줄은 콜론 다음 칸에서 D.', 'w dw j f: l D',
  'wdwjf:lD');
add('취소하기 (u)', '첫 줄만 지운다. 잘못 지운 줄은 u 로 되돌린다.',
  ['alpha', 'bravo', 'charlie', 'delta'],
  ['bravo', 'charlie', 'delta'],
  'u 는 마지막 변경을 취소하고 Ctrl-R 은 취소를 되돌린다.', 'dd j dd u',
  'ddjddu');
add('한 글자 바꾸기 (r)', '첫 줄의 1 을 모두 i 로 바꾼다. 나머지 줄은 그대로 둔다.',
  ['Th1s l1ne has d1g1ts.', 'Fix every 1 to i.', 'Th1s l1ne is correct as it is: 1.'],
  ['This line has digits.', 'Fix every 1 to i.', 'Th1s l1ne is correct as it is: 1.'],
  'f1 로 찾고 r 로 바꾼 뒤 ; 와 . 를 반복한다.', 'f1ri ;. ;. ;.',
  'f1ri;.;.;.');
add('단어 바꾸기 (cw)', '각 줄의 값 단어를 바꾼다.',
  ['color: red', 'size: large', 'shape: square'],
  ['color: blue', 'size: small', 'shape: circle'],
  'cw 는 단어를 지우고 바로 입력 모드로 들어간다. 콜론도 단어 하나로 센다.', 'wwcwblue<Esc> j0wwcwsmall<Esc> j0wwcwcircle<Esc>',
  'wwcwblue<Esc>j0wwcwsmall<Esc>j0wwcwcircle<Esc>');
add('줄 끝까지 바꾸기 (C)', '등호 뒤의 값을 바꾼다.',
  ['name = alpha', 'mode = fast'],
  ['name = beta', 'mode = slow'],
  'C 는 커서부터 줄 끝을 지우고 입력 모드로 들어간다.', 'f=wCbeta<Esc> j0f=wCslow<Esc>',
  'f=wCbeta<Esc>j0f=wCslow<Esc>');
add('줄 복사해서 여러 번 붙이기 (yy, p)', '첫 줄을 두 번 더 붙인다.',
  ['- apple', '- banana'],
  ['- apple', '- apple', '- apple', '- banana'],
  'yy 로 복사하고 개수를 붙여 2p.', 'yy2p',
  'yy2p');
add('줄 합치기 (J)', '앞의 세 줄을 한 줄로 합친다.',
  ['This sentence was', 'broken into', 'three lines.', 'Next paragraph.'],
  ['This sentence was broken into three lines.', 'Next paragraph.'],
  'J 는 다음 줄을 한 칸 띄우고 붙인다. 3J 는 세 줄을 합친다.', '3J',
  '3J');
add('글자·줄 순서 바꾸기 (xp, ddp)', 'teh 를 the 로, 두 줄의 순서를 바꾼다.',
  ['teh quick brown fox', 'second line', 'first line'],
  ['the quick brown fox', 'first line', 'second line'],
  'x 로 지운 글자를 p 로 붙이면 자리가 바뀐다.', 'lxp j dd p',
  'lxpjddp');
add('글자 찾기와 반복 (f, ;, .)', '쉼표를 모두 세미콜론으로 바꾼다.',
  ['1,2,3,4,5', 'a,b,c,d,e', 'x,y,z'],
  ['1;2;3;4;5', 'a;b;c;d;e', 'x;y;z'],
  'f,r; 로 첫 쉼표를 바꾼 뒤 ;. 를 반복한다.', 'f,r;;.;.;. j0 ...',
  'f,r;;.;.;.j0f,r;;.;.;.j0f,r;;.');
add('검색 후 바꾸기 (/, n, .)', 'foo 를 모두 qux 로 바꾼다.',
  ['foo is here', 'bar is there', 'foo again', 'baz', 'foo last'],
  ['qux is here', 'bar is there', 'qux again', 'baz', 'qux last'],
  '첫 foo 에서 cw, 다음은 /foo<CR> 로 이동해 . 를 쓴다.', 'cwqux<Esc> /foo<CR> . n .',
  'cwqux<Esc>/foo<CR>.n.');
add('점으로 반복 (.)', 'TODO 를 DONE 으로 바꾼다.',
  ['TODO: write intro', 'TODO: write body', 'TODO: write outro'],
  ['DONE: write intro', 'DONE: write body', 'DONE: write outro'],
  'cwDONE<Esc> 한 번 하고 j0. 을 반복한다.', 'cwDONE<Esc> j0. j0.',
  'cwDONE<Esc>j0.j0.');
add('파일 전체 치환 (:%s)', 'cat 을 모두 owl 로 바꾼다.',
  ['cat dog cat', 'cat bird cat', 'fish cat cat'],
  ['owl dog owl', 'owl bird owl', 'fish owl owl'],
  '% 는 모든 줄, 끝의 g 는 한 줄 안의 모든 일치.', ':%s/cat/owl/g<CR>',
  ':%s/cat/owl/g<CR>');
add('줄 범위 지정 치환 (:2,4s)', '2~4번 줄 끝에 세미콜론을 붙인다.',
  ['one 1', 'two 2', 'three 3', 'four 4', 'five 5'],
  ['one 1', 'two 2;', 'three 3;', 'four 4;', 'five 5'],
  '줄 번호 범위를 : 바로 뒤에 쓴다. $ 는 줄 끝.', ':2,4s/$/;/<CR>',
  ':2,4s/$/;/<CR>');
add('끝까지 지우기 (dG)', '셋째 줄부터 끝까지 지운다.',
  ['keep one', 'keep two', 'cut here', 'junk', 'junk', 'junk'],
  ['keep one', 'keep two'],
  'G 는 마지막 줄까지의 이동. d 와 합치면 현재 줄부터 끝까지 지운다.', 'jj dG',
  'jjdG');
add('개수와 모션 (d2w)', '각 줄에서 지정한 단어를 지운다.',
  ['one two three four five', 'six seven eight nine ten', 'alpha beta gamma delta'],
  ['one four five', 'six nine ten', 'alpha beta delta'],
  '두 단어는 d2w, 한 단어는 dw.', 'w d2w j0 w d2w j0 ww dw',
  'wd2wj0wd2wj0wwdw');
add('따옴표·괄호·태그 안 바꾸기 (ci", di(, cit)', '따옴표 안은 new, 괄호 안은 비우고, 태그 안은 strong 으로 바꾼다.',
  ['name = "old value"', 'list = (1, 2, 3)', 'tag = <b>bold</b>'],
  ['name = "new"', 'list = ()', 'tag = <b>strong</b>'],
  'ci" di( cit 는 구분 기호 안쪽만 다룬다. cit 는 vim 전용.', 'ci"new<Esc> j f1 di( j fb citstrong<Esc>',
  'ci"new<Esc>jf1di(jfbcitstrong<Esc>', { vimOnly: true });
add('단어 객체와 반복 (daw, .)', '각 줄에서 extra 를 지운다.',
  ['Delete the extra word.', 'Delete the extra word.', 'Delete the extra word.'],
  ['Delete the word.', 'Delete the word.', 'Delete the word.'],
  'daw 는 단어와 뒤의 공백을 함께 지운다.', 'fxdaw j0fx. j0fx.',
  'fxdawj0fx.j0fx.', { vimOnly: true });
add('들여쓰기 (>>, >j)', '둘째, 셋째 줄을 네 칸 들여쓴다. sw=4, expandtab 상태.',
  ['if x:', 'y = 1', 'z = 2'],
  ['if x:', '    y = 1', '    z = 2'],
  '>> 는 한 줄, >j 는 현재 줄과 아래 줄.', 'j>j',
  'j>j', { initCommands: ['set sw=4 et'] });
add('비주얼 줄 선택해 옮기기 (V, d, p)', '2~3행을 마지막 줄 뒤로 옮긴다.',
  ['1 apple', '2 banana', '3 cherry', '4 durian', '5 elder'],
  ['1 apple', '4 durian', '5 elder', '2 banana', '3 cherry'],
  'Vj 로 선택해 d, 아래로 가서 p.', 'j V j d j p',
  'jVjdjp', { vimOnly: true });
add('블록 선택 앞에 입력 (Ctrl-V, I)', '세 줄 앞에 "# " 를 넣는다.',
  ['a = 1', 'b = 2', 'c = 3'],
  ['# a = 1', '# b = 2', '# c = 3'],
  'Ctrl-V jj 로 첫 열을 고르고 I 로 입력, Esc 로 모든 줄에 적용.', '<C-v>jjI# <Esc>',
  '<C-v>jjI# <Esc>', { vimOnly: true });
add('대소문자 바꾸기 (gUU, gUw)', '첫 줄 전체와 둘째 줄의 첫 단어를 대문자로 바꾼다.',
  ['make this loud', 'quiet please', 'make this loud too'],
  ['MAKE THIS LOUD', 'QUIET please', 'make this loud too'],
  'gUU 는 줄 전체, gUw 는 단어.', 'gUU j gUw',
  'gUUjgUw', { vimOnly: true });
add('매크로 (qa … q, @a)', '모든 줄을 따옴표로 감싸고 끝에 쉼표를 붙인다.',
  ['apple', 'banana', 'cherry', 'date'],
  ['"apple",', '"banana",', '"cherry",', '"date",'],
  '첫 줄 처리 끝에 j 까지 녹화한 뒤 3@a.', 'qa I"<Esc> A",<Esc> j q 3@a',
  'qaI"<Esc>A",<Esc>jq3@a', { vimOnly: true });
add('패턴 줄 지우기 (:g/…/d)', 'ERROR 가 든 줄을 모두 지운다.',
  ['ok 1', 'ERROR 2', 'ok 3', 'ERROR 4', 'ok 5'],
  ['ok 1', 'ok 3', 'ok 5'],
  ':g/패턴/명령 은 패턴이 있는 모든 줄에 명령을 실행한다.', ':g/ERROR/d<CR>',
  ':g/ERROR/d<CR>');
add('캡처 그룹 치환 (:s, \\( \\))', '이름 순서를 "성, 이름" 으로 바꾼다.',
  ['John Smith', 'Jane Doe', 'Kim Lee'],
  ['Smith, John', 'Doe, Jane', 'Lee, Kim'],
  '\\( \\) 로 묶은 부분은 \\1, \\2 로 쓴다.', ':%s/\\(\\w\\+\\) \\(\\w\\+\\)/\\2, \\1/<CR>',
  ':%s/\\(\\w\\+\\) \\(\\w\\+\\)/\\2, \\1/<CR>');
add('줄 이동·복사 ex (:m, :t)', '첫 줄을 맨 뒤로 옮긴다.',
  ['first', 'second', 'third'],
  ['second', 'third', 'first'],
  ':m 은 줄을 옮기고 $ 는 마지막 줄.', ':1m$<CR>',
  ':1m$<CR>');

export const PRACTICE_TASKS = tasks;

export function getTask(n) {
  return tasks.find((t) => t.id === Number(n)) || null;
}

export function listTasks(kind) {
  return tasks
    .filter((t) => kind !== 'vi' || !t.vimOnly)
    .map((t) => `${String(t.id).padStart(2)}. ${t.title}${t.vimOnly ? '  [vim 전용]' : ''}`);
}

// createEditor 에 넘길 옵션
export function practiceOptions(task, flavor, io) {
  return { text: task.start, filename: 'practice.txt', isNew: false, flavor, io, initCommands: task.initCommands };
}

// 편집이 끝난 뒤 터미널에 낼 결과 줄
export function gradeResult(task, text) {
  const pass = task.check(text);
  if (pass) return { pass, lines: [`과제 ${task.id} (${task.title}): 합격`] };
  return {
    pass,
    lines: [`과제 ${task.id} (${task.title}): 불합격`, `목표: ${task.goal}`, `힌트: ${task.hint[0]}`, '다시 하려면 같은 명령을 한 번 더 실행하세요.'],
  };
}
