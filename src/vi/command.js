// vi, vim, view, ex, vedit, vimtutor 등을 셸 명령으로 연결한다. 편집기 본체는 editor.js(createEditor).
import { FsError } from '../vfs.js';
import { flavorFor as osFlavor, viNames, viCatalog, tradOpts, buildInfo } from './flavors.js';

const NOTICE = (n) => `${n}: 이 환경에서는 전체 화면 편집기를 열 수 없습니다 (브라우저 터미널에서만 동작합니다)\n`;
const VIM_MORE = 'More info with: "vim -h"\n';

// ---------- 경로, 권한 ----------

function resolvePath(ctx, p) {
  if (p === '~' || p.startsWith('~/')) return (ctx.state.env.HOME ?? '/') + p.slice(1);
  return p;
}

// bit: 4 읽기, 2 쓰기
function allowed(ctx, node, bit) {
  const { user, users } = ctx.state;
  if (user === 'root') return true;
  const info = users?.[user];
  const shift = node.owner === user ? 6 : info?.groups?.includes(node.group) ? 3 : 0;
  return Boolean((node.mode >> shift) & bit);
}

function writeErrorText(vim, raw, e) {
  if (vim) return e.code === 'EISDIR' ? `E502: "${raw}" is a directory` : "E212: Can't open file for writing";
  return `${raw}: ${e.message}`;
}

// 파일 쓰기. 오류면 영어 문구, 성공이면 null
function writeTarget(ctx, vim, raw, text, append) {
  const { vfs, state } = ctx;
  const path = resolvePath(ctx, raw);
  try {
    const node = vfs.stat(path, state.cwd);
    if (node) {
      if (node.type === 'd') throw new FsError('EISDIR');
      if (!allowed(ctx, node, 2)) throw new FsError('EACCES');
    } else {
      const { dir } = vfs.parentOf(path, state.cwd);
      if (!allowed(ctx, dir, 2)) throw new FsError('EACCES');
    }
    vfs.writeFile(path, state.cwd, text, { append, owner: state.user, group: state.user });
    return null;
  } catch (e) {
    if (!(e instanceof FsError)) throw e;
    return writeErrorText(vim, raw, e);
  }
}

function readTarget(ctx, raw) {
  const node = ctx.vfs.stat(resolvePath(ctx, raw), ctx.state.cwd);
  if (!node || node.type !== 'f' || !allowed(ctx, node, 4)) return null;
  return node.content;
}

// ---------- 명령행 파싱 ----------

const VIM_FLAGS = 'vedEdRmMnNCbhHfFgyYZAlLDx';
const VIM_VALUED = 'ctTuUiSwWs';

function parseVim(args, name) {
  const p = { files: [], init: [], pre: [], readonly: false, restricted: false, recover: null, compat: undefined, version: false, help: false, ex: false, silent: false, diff: false, stdin: false, split: false, bad: null };
  const bad = (msg) => {
    p.bad = `${msg}\n${VIM_MORE}`;
    return p;
  };
  let done = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (done) {
      p.files.push(a);
      continue;
    }
    if (a === '--') {
      done = true;
      continue;
    }
    if (a === '-') {
      p.stdin = true;
      continue;
    }
    if (a.startsWith('--')) {
      const [key] = a.split('=');
      if (key === '--version') p.version = true;
      else if (key === '--help') p.help = true;
      else if (['--noplugin', '--clean', '--not-a-term', '--nofork', '--literal', '--echo-wid', '--ttyfail'].includes(key)) continue;
      else if (key === '--cmd') {
        if (i + 1 >= args.length) return bad(`Argument missing after: "${a}"`);
        p.pre.push(args[++i]);
      } else if (['--startuptime', '--servername', '--log'].includes(key)) {
        if (!a.includes('=') && i + 1 >= args.length) return bad(`Argument missing after: "${a}"`);
        if (!a.includes('=')) i++;
      } else return bad(`Unknown option argument: "${a}"`);
      continue;
    }
    if (a.startsWith('+')) {
      if (a === '+') p.init.push('$');
      else if (/^\+\d+$/.test(a)) p.init.push(a.slice(1));
      else p.init.push(a.slice(1));
      continue;
    }
    if (a.startsWith('-')) {
      for (let j = 1; j < a.length; j++) {
        const ch = a[j];
        const rest = a.slice(j + 1);
        if ('oOp'.includes(ch)) {
          p.split = true;
          const m = /^\d*/.exec(rest)[0];
          j += m.length;
        } else if (ch === 'V') {
          j += /^\d*/.exec(rest)[0].length;
        } else if (ch === 'r' || ch === 'L') {
          const next = args[i + 1];
          if (rest) {
            p.recover = rest;
            j = a.length;
          } else if (next !== undefined && !next.startsWith('-') && !next.startsWith('+')) {
            p.recover = args[++i];
          } else p.recover = true;
        } else if (ch === 'q') {
          const next = args[i + 1];
          if (!rest && next !== undefined && !next.startsWith('-')) i++;
          j = a.length;
        } else if (ch === 's' && (p.ex || p.silent)) {
          p.silent = true;
        } else if (VIM_VALUED.includes(ch)) {
          let val = rest;
          if (!val) {
            if (i + 1 >= args.length) return bad(`Argument missing after: "${a}"`);
            val = args[++i];
          }
          j = a.length;
          if (ch === 'c') p.init.push(val);
          else if (ch === 't') p.init.push(`tag ${val}`);
          else if (ch === 'S') p.init.push(`source ${val}`);
          else if (ch === 'u') {
            if (/^(NONE|NORC)$/.test(val)) p.compat = true;
            else if (val === 'DEFAULTS') p.compat = false;
          }
        } else if (VIM_FLAGS.includes(ch)) {
          if (ch === 'R') p.readonly = true;
          else if (ch === 'M') p.readonly = true;
          else if (ch === 'Z') p.restricted = true;
          else if (ch === 'v' || ch === 'h') {
            if (ch === 'h') p.help = true;
          } else if (ch === 'e' || ch === 'E') p.ex = true;
          else if (ch === 'd') p.diff = true;
          else if (ch === 'N') p.compat = false;
          else if (ch === 'C') p.compat = true;
          else if (ch === 'g') return bad('E25: GUI cannot be used: Not enabled at compile time');
        } else return bad(`Unknown option argument: "${a}"`);
      }
      continue;
    }
    p.files.push(a);
  }
  if (name === 'ex') p.ex = true;
  return p;
}

function parseTrad(args, name, osId) {
  const o = tradOpts(osId);
  const p = { files: [], init: [], pre: [], readonly: false, restricted: false, recover: null, version: false, help: false, ex: false, silent: false, diff: false, stdin: false, split: false, bad: null };
  const usage = () => {
    p.bad = o.usage.replace('Usage: vi', `Usage: ${name === 'ex' ? 'ex' : 'vi'}`);
    return p;
  };
  let done = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (done) {
      p.files.push(a);
      continue;
    }
    if (a === '--') {
      done = true;
      continue;
    }
    if (a === '-') {
      p.stdin = true;
      p.silent = true;
      continue;
    }
    if (a.startsWith('--')) return usage();
    if (a.startsWith('+')) {
      p.init.push(a === '+' ? '$' : a.slice(1));
      continue;
    }
    if (a.startsWith('-')) {
      for (let j = 1; j < a.length; j++) {
        const ch = a[j];
        const rest = a.slice(j + 1);
        if (ch === 'r' && o.valued.length && osId !== 'hpux1131') {
          const next = args[i + 1];
          if (rest) p.recover = rest;
          else if (next !== undefined && !next.startsWith('-') && !next.startsWith('+')) p.recover = args[++i];
          else p.recover = true;
          j = a.length;
        } else if (o.valued.includes(ch)) {
          let val = rest;
          if (!val) {
            if (i + 1 >= args.length) return usage();
            val = args[++i];
          }
          j = a.length;
          if (ch === 'c') p.init.push(val);
          else if (ch === 't') p.init.push(`tag ${val}`);
        } else if (o.flags.includes(ch)) {
          if (ch === 'R') p.readonly = true;
          else if (ch === 'r') p.recover = p.recover ?? true;
          else if (ch === 'L') p.recover = true;
          else if (ch === 's') p.silent = true;
          else if (ch === 'x') {
            p.bad = `${name}: -x 암호화 옵션은 시뮬레이터에서 지원하지 않습니다\n`;
            return p;
          }
        } else return usage();
      }
      continue;
    }
    p.files.push(a);
  }
  if (name === 'ex') p.ex = true;
  return p;
}

// ---------- 버전, 도움말 ----------

const FEAT_PLUS_FULL = 'acl arabic autocmd balloon_eval browse cindent clipboard cmdline_compl cmdline_hist cmdline_info comments conceal cryptv digraphs eval ex_extra extra_search file_in_path find_in_path folding insert_expand jumplist keymap lambda linebreak lispindent listcmds localmap menu mksession modify_fname mouse multi_byte multi_lang path_extra persistent_undo quickfix reltime rightleft search_extra smartindent syntax tag_binary termguicolors terminal textobjects timers title user_commands viminfo vertsplit visual wildmenu windows writebackup'.split(' ');
const FEAT_PLUS_SMALL = new Set('autocmd cmdline_compl cmdline_hist cmdline_info comments digraphs file_in_path find_in_path insert_expand jumplist linebreak listcmds localmap modify_fname multi_byte path_extra quickfix tag_binary user_commands viminfo visual windows writebackup'.split(' '));

function featureGrid(small) {
  const cells = FEAT_PLUS_FULL.map((f) => (small && !FEAT_PLUS_SMALL.has(f) ? '-' : '+') + f);
  const rows = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4).map((c, k, a) => (k === a.length - 1 ? c : c.padEnd(19))).join(''));
  return rows;
}

function versionText(osId, flavor) {
  const b = buildInfo(osId);
  const small = flavor.size === 'Small';
  const lines = [`VIM - Vi IMproved ${b.ver} (${b.date}, compiled ${b.compiled})`, `Included patches: ${b.patches}`];
  if (b.by) lines.push(`Modified by ${b.by}`, `Compiled by ${b.by}`);
  lines.push(`${small ? 'Small' : 'Huge'} version without GUI.  Features included (+) or not (-):`, ...featureGrid(small));
  lines.push(`   system vimrc file: "${b.dirs.sys}"`, '     user vimrc file: "$HOME/.vimrc"', ' 2nd user vimrc file: "~/.vim/vimrc"', '      user exrc file: "$HOME/.exrc"', `  fall-back for $VIM: "${b.dirs.fallback}"`);
  return lines.join('\n') + '\n';
}

function helpText(osId, flavor) {
  const b = buildInfo(osId);
  return [
    `VIM - Vi IMproved ${b.ver} (${b.date}, compiled ${b.compiled})`,
    '',
    'Usage: vim [arguments] [file ..]       edit specified file(s)',
    '   or: vim [arguments] -               read text from stdin',
    '   or: vim [arguments] -t tag          edit file where tag is defined',
    '',
    'Arguments:',
    '   --\t\t\tOnly file names after this',
    '   -v\t\t\tVi mode (like "vi")',
    '   -e\t\t\tEx mode (like "ex")',
    '   -R\t\t\tReadonly mode (like "view")',
    '   -Z\t\t\tRestricted mode (like "rvim")',
    '   -m\t\t\tModifications (writing files) not allowed',
    '   -M\t\t\tModifications in text not allowed',
    '   -n\t\t\tNo swap file, use memory only',
    '   -r\t\t\tList swap files and exit',
    '   -r (with file name)\tRecover crashed session',
    '   -N\t\t\tNot fully Vi compatible: \'nocompatible\'',
    '   -C\t\t\tCompatible with Vi: \'compatible\'',
    '   -u <vimrc>\t\tUse <vimrc> instead of any .vimrc',
    '   -c <command>\t\tExecute <command> after loading the first file',
    '   --cmd <command>\tExecute <command> before loading any vimrc file',
    '   -t {tag}\t\tEdit file where tag is defined',
    '   -o[N]\t\tOpen N windows (default: one for each file)',
    '   -O[N]\t\tLike -o but split vertically',
    '   -p[N]\t\tOpen N tab pages (default: one for each file)',
    '   --version\t\tPrint version information and exit',
    '   -h  or  --help\tPrint Help (this message) and exit',
    '',
  ].join('\n');
}

// ---------- vimtutor ----------

const TUTOR = `===============================================================================
=    W e l c o m e   t o   t h e   V I M   T u t o r                          =
===============================================================================

     Vim is a powerful editor with many commands.  This tutor describes
     enough of them to let you use Vim as an all-purpose editor.

     The lessons take about 25 to 30 minutes.  Every lesson changes the
     text, so make a copy of this file to practice on (vimtutor did that
     for you: you are editing /tmp/tutor).

     It is important to remember that this tutor is set up to teach by
     use.  That means you need to execute the commands to learn them.
     Just reading the text will make you forget the commands!

     Now, make sure that your Caps Lock key is NOT depressed and press
     the   j   key enough times to move the cursor so that Lesson 1.1
     completely fills the screen.

===============================================================================
=              Lesson 1.1:  MOVING THE CURSOR                                 =
===============================================================================

   ** To move the cursor, press the h,j,k,l keys as indicated. **
	     ^
	     k		    Hint:  The h key is at the left and moves left.
       < h	 l >		   The l key is at the right and moves right.
	     j			   The j key looks like a down arrow.
	     v

  1. Move the cursor around the screen until you are comfortable.

  2. Hold down the down key (j) until it repeats.
     Now you know how to move to the next lesson.

  3. Using the down key, move to Lesson 1.2.

NOTE: If you are ever unsure about something you typed, press <Esc> to place
      you in Normal mode.  Then retype the command you wanted.

===============================================================================
=              Lesson 1.2:  EXITING VIM                                       =
===============================================================================

  !! NOTE: Before executing any of the steps below, read this entire lesson!!

  1. Press the <Esc> key (to make sure you are in Normal mode).

  2. Type:	:q! <Enter>

     This exits the editor, DISCARDING any changes you have made.

  3. Get back here by executing the command that got you into this tutor.
     That might be:	vimtutor <Enter>

  4. If you have these steps memorized and are confident, execute steps
     1 through 3 to exit and re-enter the editor.

NOTE:  :q! <Enter>  discards any changes you made.  In a few lessons you
       will learn how to save the changes to a file.

  5. Move the cursor down to Lesson 1.3.

===============================================================================
=              Lesson 1.3:  TEXT EDITING - DELETION                           =
===============================================================================

   ** Press  x  to delete the character under the cursor. **

  1. Move the cursor to the line below marked --->.

  2. To fix the errors, move the cursor until it is on top of the
     character to be deleted.

  3. Press the  x  key to delete the unwanted character.

  4. Repeat steps 2 through 3 until the sentence is correct.

---> The ccow jumpedd ovverr thhe mooon.

  5. Now that the line is correct, go on to Lesson 1.4.

NOTE: As you go through this tutor, do not try to memorize, learn by usage.

===============================================================================
=              Lesson 1.4:  TEXT EDITING - INSERTION                          =
===============================================================================

   ** Press  i  to insert text. **

  1. Move the cursor to the first line below marked --->.

  2. To make the first line the same as the second, move the cursor on top
     of the first character AFTER where the text is to be inserted.

  3. Press  i  and type in the necessary additions.

  4. As each error is fixed press <Esc> to return to Normal mode.
     Repeat steps 2 through 4 to correct the sentence.

---> There is text misng this .
---> There is some text missing from this line.

  5. When you are comfortable inserting text move to the summary below.

=================================================================================
=              Lesson 1 SUMMARY                                                =
=================================================================================

  1. The cursor is moved using either the arrow keys or the hjkl keys.
	 h (left)	j (down)       k (up)	    l (right)

  2. To exit Vim from the shell prompt type:  :q! <Enter>  to discard changes.

  3. To delete the character at the cursor type:  x

  4. To insert text at the cursor, type:  i  <text>  <Esc>

=================================================================================
`;

async function runTutor(ctx, args, flavor, osId, name, mkEditor) {
  for (const a of args) {
    if (a === '-h' || a === '--help') {
      ctx.out('Usage: vimtutor [-l | --language ISO639] [-c | --chapter NUMBER] [-g | --gui] [-h | --help]\n');
      return 0;
    }
    if (a === '--version') {
      ctx.out(versionText(osId, flavor));
      return 0;
    }
  }
  if (!ctx.term.runApp) {
    ctx.err(NOTICE(name));
    return 1;
  }
  const { vfs, state } = ctx;
  vfs.writeFile('/tmp/tutor', '/', TUTOR, { owner: state.user, group: state.user });
  const editor = await mkEditor({ text: TUTOR, filename: '/tmp/tutor', isNew: false, readonly: false, flavor, initCommands: [], startupScreen: false });
  await ctx.term.runApp(editor);
  return 0;
}

// ---------- 훈련장 전용: 연습 과제 ----------

async function runPractice(ctx, args, flavor, mkEditor) {
  const { PRACTICE_TASKS, getTask, listTasks, practiceOptions, gradeResult } = await import('./practice.js');
  const n = args.find((a) => !a.startsWith('-'));
  if (!n || args.includes('--list') || args.includes('-l')) {
    ctx.out('vipractice 번호 : vi/vim 연습 과제를 실행합니다. 편집을 마치고 저장 없이 :q! 로 나가면 채점합니다.\n\n');
    ctx.out(listTasks(flavor.kind === 'vi' ? 'vi' : 'vim').join('\n') + '\n');
    return 0;
  }
  const task = getTask(n);
  if (!task) {
    ctx.err(`vipractice: 과제 ${n} 이(가) 없습니다 (1-${PRACTICE_TASKS.length})\n`);
    return 1;
  }
  if (task.vimOnly && flavor.kind === 'vi') {
    ctx.err('vipractice: 이 과제는 vim 전용입니다. vim 이 있는 OS(Rocky, Ubuntu)에서 하세요.\n');
    return 1;
  }
  if (!ctx.term.runApp) {
    ctx.err('vipractice: 이 화면에서는 전체 화면 편집기를 열 수 없습니다.\n');
    return 1;
  }
  ctx.out(`과제 ${task.id}: ${task.title}\n목표: ${task.goal}\n`);
  const editor = await mkEditor(practiceOptions(task, flavor, makeIo(ctx, flavor.kind !== 'vi', false)));
  await ctx.term.runApp(editor);
  const r = gradeResult(task, editor.text());
  ctx.out(r.lines.join('\n') + '\n');
  return r.pass ? 0 : 1;
}

// ---------- ex 모드(줄 편집) ----------

const byteLen = (s) => new TextEncoder().encode(s).length;

async function runEx(ctx, o) {
  const { vim, io, mkEditor } = o;
  let lines = o.text === '' ? [] : o.text.replace(/\n$/, '').split('\n');
  let modified = false;
  let cur = lines.length;
  const name = o.filename;
  const content = () => (lines.length ? lines.join('\n') + '\n' : '');
  const info = () => (vim ? `${lines.length}L, ${byteLen(content())}B` : `${lines.length} lines, ${[...content()].length} characters`);
  if (!o.silent) {
    if (vim) ctx.out('Entering Ex mode.  Type "visual" to go to Normal mode.\n');
    if (name) ctx.out(o.isNew ? `"${name}" ${vim ? '[New]' : '[New file]'}\n` : `"${name}" ${info()}\n`);
  }
  const addr = (t) => (t === undefined || t === '' ? undefined : t === '.' ? cur : t === '$' ? lines.length : Number(t));
  const save = (target) => {
    const to = target || name;
    if (!to) {
      ctx.err('E32: No file name\n');
      return false;
    }
    const err = io.write(to, content(), { append: false });
    if (err) {
      ctx.err(`${err}\n`);
      return false;
    }
    ctx.out(`"${to}" ${info()} written\n`);
    modified = false;
    return true;
  };
  for (;;) {
    const raw = await ctx.ask(':');
    const m = /^\s*(?:(%|\d+|\.|\$)(?:,(\d+|\.|\$))?)?\s*([a-z#]*)(!)?\s*(.*?)\s*$/.exec(raw);
    if (!m) {
      ctx.err(`E492: Not an editor command: ${raw}\n`);
      continue;
    }
    let [, a1, a2, cmd, bang, rest] = m;
    let from = cur;
    let to = cur;
    if (a1 === '%') {
      from = 1;
      to = lines.length;
    } else if (a1 !== undefined) {
      from = addr(a1);
      to = a2 !== undefined ? addr(a2) : from;
    }
    const rangeOk = lines.length === 0 ? a1 === undefined : from >= 1 && to <= lines.length && from <= to;
    if (!rangeOk && !['q', 'quit', 'vi', 'visual', 'w', 'write', 'wq', 'x', 'xit'].includes(cmd)) {
      ctx.err(vim ? 'E16: Invalid range\n' : 'Invalid range\n');
      continue;
    }
    if (cmd === '' && a1 !== undefined) {
      cur = to;
      ctx.out(`${lines[cur - 1]}\n`);
    } else if (['p', 'print', 'nu', 'number', '#'].includes(cmd)) {
      if (!lines.length) {
        ctx.err(vim ? 'E20: Mark not set\n' : 'No lines in the buffer\n');
        continue;
      }
      const num = cmd !== 'p' && cmd !== 'print';
      for (let n = from; n <= to; n++) ctx.out(`${num ? String(n).padStart(6) + '\t' : ''}${lines[n - 1]}\n`);
      cur = to;
    } else if (['d', 'delete'].includes(cmd)) {
      lines.splice(from - 1, to - from + 1);
      cur = Math.min(from, lines.length);
      modified = true;
    } else if (['w', 'write'].includes(cmd)) {
      save(rest);
    } else if (['wq', 'x', 'xit'].includes(cmd)) {
      if (save(rest)) return 0;
    } else if (['q', 'quit'].includes(cmd)) {
      if (modified && !bang) ctx.err(vim ? 'E37: No write since last change (add ! to override)\n' : 'No write since last change (:quit! overrides)\n');
      else return 0;
    } else if (['vi', 'visual'].includes(cmd)) {
      const editor = await mkEditor({ text: content(), filename: name, isNew: o.isNew && !modified, readonly: o.readonly, flavor: o.flavor, initCommands: [], startupScreen: false });
      await ctx.term.runApp(editor);
      return 0;
    } else {
      ctx.err(vim ? `E492: Not an editor command: ${raw.trim()}\n` : `${raw.trim()}: Not an editor command\n`);
    }
  }
}

// ---------- 본체 ----------

let tmpSeq = 0;

function makeIo(ctx, vim, restricted) {
  const { vfs, state } = ctx;
  return {
    write: (path, text, { append = false } = {}) => writeTarget(ctx, vim, path, text, append),
    read: (path) => readTarget(ctx, path),
    exists: (path) => Boolean(vfs.stat(resolvePath(ctx, path), state.cwd)),
    listFiles: () => {
      const dir = vfs.stat('.', state.cwd);
      return Object.keys(dir?.children ?? {}).map((n) => (dir.children[n].type === 'd' ? `${n}/` : n));
    },
    async run(cmdline, stdinText) {
      if (restricted) return { out: 'E145: Shell commands not allowed in rvim\n', status: 1 };
      let line = cmdline;
      let tmp = null;
      if (stdinText) {
        tmp = `/tmp/.vi-stdin-${++tmpSeq}`;
        try {
          vfs.writeFile(tmp, '/', stdinText, { owner: state.user, group: state.user, mode: 0o600 });
        } catch (e) {
          if (!(e instanceof FsError)) throw e;
          return { out: `${cmdline}: cannot create temporary file\n`, status: 1 };
        }
        line = `cat ${tmp} | ${cmdline}`;
      }
      try {
        const captured = await ctx.shell.capture(`${line} 2>&1`);
        return { out: captured ? `${captured}\n` : '', status: state.status };
      } finally {
        if (tmp && vfs.stat(tmp, '/')) vfs.remove(tmp, '/');
      }
    },
  };
}

function coreFlavor(flavor, p) {
  const f = { kind: flavor.kind, version: flavor.version, showmode: flavor.showmode, ruler: flavor.ruler, compatible: flavor.compatible, name: flavor.name };
  if (p.compat === true) Object.assign(f, { compatible: true, showmode: false, ruler: false });
  else if (p.compat === false) Object.assign(f, { compatible: false, showmode: true });
  return f;
}

async function viMain(ctx, args, name, flavor, osId, loadEditor) {
  if (name === 'vimtutor') return runTutor(ctx, args, flavor, osId, name, (opts) => mkEditorFor(ctx, loadEditor, flavor, false, opts));
  const vim = flavor.kind !== 'vi';
  const p = vim ? parseVim(args, name) : parseTrad(args, name, osId);
  if (p.bad) {
    ctx.err(p.bad);
    return 1;
  }
  if (p.help) {
    ctx.out(helpText(osId, flavor));
    return 0;
  }
  if (p.version) {
    ctx.out(versionText(osId, flavor));
    return 0;
  }
  if (p.recover !== null) {
    const file = typeof p.recover === 'string' ? p.recover : null;
    if (vim && !file) {
      ctx.out('Swap files found:\n   In current directory:\n      -- none --\n   In directory ~/tmp:\n      -- none --\n   In directory /var/tmp:\n      -- none --\n   In directory /tmp:\n      -- none --\n');
      return 0;
    }
    if (!file) {
      ctx.out('No files saved.\n');
      return 0;
    }
    ctx.err(vim ? `E305: No swap file found for ${file}\n` : `No recovery file found for ${file}\n`);
    return 1;
  }
  if (!ctx.term.runApp) {
    ctx.err(NOTICE(name));
    return 1;
  }
  if (p.diff || name === 'vimdiff') {
    ctx.err(`${name}: 두 파일 비교 화면은 지원하지 않습니다 (diff 명령을 쓰십시오)\n`);
    return 1;
  }
  if (p.split) ctx.err(`${name}: 분할·탭(-o/-O/-p)은 지원하지 않아 첫 번째 파일만 엽니다\n`);
  if (!ctx.isTty) ctx.err(vim ? 'Vim: Warning: Output is not to a terminal\n' : `${name}: Warning: Output is not a terminal\n`);

  const { vfs, state } = ctx;
  const file = p.files[0];
  let text = '';
  let isNew = false;
  let filename = file ?? '';
  let readonly = p.readonly || name === 'view' || name === 'rview';
  if (p.stdin) {
    text = ctx.stdin ?? '';
    filename = '';
    if (vim) ctx.err('Vim: Reading from stdin...\n');
  } else if (file !== undefined) {
    const node = vfs.stat(resolvePath(ctx, file), state.cwd);
    if (!node) isNew = true;
    else if (node.type === 'd') {
      ctx.err(vim ? `"${file}" is a directory\n` : `"${file}" Is a directory\n`);
      return 1;
    } else if (!allowed(ctx, node, 4)) {
      ctx.err(`"${file}" [Permission Denied]\n`);
      return 1;
    } else {
      text = node.content;
      if (!allowed(ctx, node, 2)) readonly = true;
    }
  } else if (vim && (ctx.stdin ?? '') !== '') ctx.err('Vim: Warning: Input is not from a terminal\n');

  const init = [...p.pre, ...(name === 'vedit' ? ['set report=1', 'set showmode', ...(osId === 'aix73' ? [] : ['set nomagic'])] : []), ...p.init];
  const restricted = p.restricted || ['rvi', 'rview', 'rvim'].includes(name);
  const io = makeIo(ctx, vim, restricted);
  const fl = coreFlavor(flavor, p);
  if (name === 'vedit') fl.showmode = true;
  const mk = (opts) => mkEditorFor(ctx, loadEditor, fl, io, opts);
  if (p.ex) return runEx(ctx, { vim, io, mkEditor: (o) => mk({ ...o, flavor: fl }), flavor: fl, text, filename, isNew, readonly, silent: p.silent });
  const editor = await mk({ text, filename, isNew, readonly, flavor: fl, initCommands: init, startupScreen: vim && file === undefined && !p.stdin });
  await ctx.term.runApp(editor);
  return 0;
}

async function mkEditorFor(ctx, loadEditor, flavor, io, opts) {
  const createEditor = await loadEditor();
  const f = { kind: flavor.kind, version: flavor.version, showmode: flavor.showmode, ruler: flavor.ruler, compatible: flavor.compatible, name: flavor.name };
  return createEditor({ ...opts, flavor: f, io: io || makeIo(ctx, flavor.kind !== 'vi', false), now: () => Number(ctx.vfs.now()) });
}

// { vi: 명령, ... } 를 만든다. createEditor 를 넘기면 그것을 쓰고, 없으면 ./editor.js 를 처음 필요할 때 불러온다.
export function makeViCommands({ osId, names = viNames(osId), flavorFor = (n) => osFlavor(osId, n), createEditor } = {}) {
  const loadEditor = createEditor ? async () => createEditor : async () => (await import('./editor.js')).createEditor;
  const cmds = {};
  for (const name of names) {
    const flavor = flavorFor(name);
    if (!flavor) throw new Error(`vi: ${osId}: 정의되지 않은 명령 '${name}'`);
    cmds[name] = (ctx, args) => viMain(ctx, args, name, flavor, osId, loadEditor);
  }
  const pf = flavorFor(names.includes('vim') ? 'vim' : names[0]);
  cmds.vipractice = (ctx, args) => runPractice(ctx, args, pf, (opts) => mkEditorFor(ctx, loadEditor, pf, opts.io, opts));
  return cmds;
}

// OS 프로필에 vi 계열 명령, 카탈로그, 근거 등급을 연결한다.
export function installVi(osId, { commands, catalog, verifyLevels }) {
  const names = viNames(osId);
  Object.assign(commands, makeViCommands({ osId, names }));
  const entries = viCatalog(osId);
  const home = catalog.find((c) => c.commands.some((t) => ['less', 'more', 'cat'].includes(t[0]))) ?? catalog[catalog.length - 1];
  for (const name of names) {
    const tuple = entries[name];
    let placed = false;
    for (const cat of catalog) {
      for (let i = 0; i < cat.commands.length; i++) {
        if (cat.commands[i][0] !== name) continue;
        if (placed) cat.commands.splice(i--, 1);
        else {
          cat.commands[i] = tuple;
          placed = true;
        }
      }
    }
    if (!placed) home.commands.push(tuple);
    verifyLevels[name] = 'guess';
  }
  home.commands.push(['vipractice', 'vipractice [번호]', '훈련장 전용. vi/vim 연습 과제를 풀고 채점합니다(과제 30개). 번호 없이 실행하면 목록.', [['--list', '과제 목록']], [['vipractice', '과제 목록'], ['vipractice 1', '첫 과제 시작']]]);
  verifyLevels.vipractice = 'guess';
}
