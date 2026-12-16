import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { makeSession, runTests } from '../helpers.js';
import { osList } from '../../src/os/registry.js';
import { makeViCommands } from '../../src/vi/command.js';
import { viNames } from '../../src/vi/flavors.js';

const tests = [];
const t = (name, fn) => tests.push([name, fn]);

// 같은 시그니처의 가짜 에디터. 키 입력은 i, 글자, Escape, :wq, Enter 정도만 흉내 낸다.
function fakeCreate(log) {
  return (opts) => {
    log.push(opts);
    let buf = opts.text;
    let mode = 'n';
    let cmd = '';
    return {
      frame: () => [buf],
      text: () => buf,
      async key(name) {
        if (mode === 'i') {
          if (name === 'Escape') mode = 'n';
          else buf += name === 'Enter' ? '\n' : name;
        } else if (mode === 'c') {
          if (name === 'Enter') {
            if (cmd === 'wq') {
              const err = opts.io.write(opts.filename, buf, { append: false });
              if (err) {
                buf = err;
                return true;
              }
              return true;
            }
            mode = 'n';
          } else cmd += name;
        } else if (name === 'i') mode = 'i';
        else if (name === ':') {
          mode = 'c';
          cmd = '';
        }
        return false;
      },
    };
  };
}

async function setup(osId, { user, stdin = '', isTty = true, keys = null } = {}) {
  const { sh, profile } = await makeSession(osId);
  if (user) sh.state.user = user;
  const log = [];
  const cmds = makeViCommands({ osId, createEditor: fakeCreate(log) });
  const state = { out: '', err: '', apps: [] };
  if (keys) {
    sh.term.runApp = async (app) => {
      state.apps.push(app);
      for (const k of keys) if (await app.key(k, { rows: 24, cols: 80 })) break;
    };
  } else {
    sh.term.runApp = async (app) => state.apps.push(app);
  }
  const ctx = { vfs: sh.vfs, state: sh.state, profile, shell: sh, term: sh.term, stdin, isTty, out: (s) => (state.out += s), err: (s) => (state.err += s) };
  const call = async (name, ...args) => {
    state.out = '';
    state.err = '';
    state.status = await cmds[name](ctx, args);
    return state;
  };
  return { sh, ctx, call, log, state, cmds };
}

const typed = (s) => [...s];

t('5개 OS 모두 vi 가 프로필 commands 로 등록돼 있고 카탈로그와 verifyLevels 가 있다', async () => {
  for (const { id } of osList) {
    const { profile } = await makeSession(id);
    const names = viNames(id);
    assert.ok(names.includes('vi'), id);
    for (const n of names) {
      assert.equal(typeof profile.commands[n], 'function', `${id}:${n}`);
      assert.ok(profile.verifyLevels[n], `${id}:${n} verifyLevels`);
      const entry = profile.catalog.flatMap((c) => c.commands).find((c) => c[0] === n);
      assert.ok(entry && entry[4].length >= 2, `${id}:${n} 카탈로그`);
    }
  }
});

t('OS별 flavor 가 다르다', async () => {
  const kinds = {};
  for (const { id } of osList) {
    const { call, log } = await setup(id);
    await call('vi', '/etc/hosts');
    kinds[id] = log[0].flavor;
  }
  assert.deepEqual([kinds.rocky9.kind, kinds.rocky9.version, kinds.rocky9.compatible], ['vim', '8.2.2637', false]);
  assert.deepEqual([kinds.ubuntu2404.kind, kinds.ubuntu2404.version, kinds.ubuntu2404.compatible, kinds.ubuntu2404.showmode], ['vim-tiny', '9.1.0016', true, false]);
  for (const id of ['aix73', 'hpux1131', 'sol114']) assert.equal(kinds[id].kind, 'vi', id);
});

t('인자 없이 열면 시작 화면, 파일을 주면 시작 화면 없음, 전통 vi 는 시작 화면 없음', async () => {
  const a = await setup('rocky9');
  await a.call('vim');
  assert.equal(a.log[0].startupScreen, true);
  assert.equal(a.log[0].filename, '');
  await a.call('vim', '/etc/hosts');
  assert.equal(a.log[1].startupScreen, false);
  const b = await setup('aix73');
  await b.call('vi');
  assert.equal(b.log[0].startupScreen, false);
});

t('명령행 옵션 +N, +/pat, +, -c, --cmd, -t', async () => {
  const { call, log } = await setup('rocky9');
  await call('vi', '+10', '-c', 'set nu', '+/root', '+', '--cmd', 'syntax off', '-t', 'main', '/etc/passwd');
  assert.deepEqual(log[0].initCommands, ['syntax off', '10', 'set nu', '/root', '$', 'tag main']);
  assert.equal(log[0].filename, '/etc/passwd');
  await call('vi', '-cset\\ ic', '/etc/hosts');
  assert.deepEqual(log[1].initCommands, ['set\\ ic']);
});

t('-R, view, -u NONE, -N, -C', async () => {
  const a = await setup('rocky9');
  await a.call('vi', '-R', '/etc/hosts');
  assert.equal(a.log[0].readonly, true);
  await a.call('view', '/etc/hosts');
  assert.equal(a.log[1].readonly, true);
  await a.call('vi', '/etc/hosts');
  assert.equal(a.log[2].readonly, false);
  await a.call('vi', '-u', 'NONE', '/etc/hosts');
  assert.deepEqual([a.log[3].flavor.compatible, a.log[3].flavor.showmode, a.log[3].flavor.ruler], [true, false, false]);
  const u = await setup('ubuntu2404');
  await u.call('vi', '-N', '/etc/hosts');
  assert.deepEqual([u.log[0].flavor.compatible, u.log[0].flavor.showmode], [false, true]);
  await u.call('vi', '-C', '/etc/hosts');
  assert.equal(u.log[1].flavor.compatible, true);
});

t('vedit 는 report=1, showmode 로 시작한다', async () => {
  const { call, log } = await setup('hpux1131');
  await call('vedit', '/etc/hosts');
  assert.ok(log[0].initCommands.includes('set report=1'));
  assert.equal(log[0].flavor.showmode, true);
});

t('새 파일, 존재하는 파일, 디렉터리, ~ 경로', async () => {
  const { call, log, ctx } = await setup('rocky9');
  await call('vi', 'nofile.txt');
  assert.deepEqual([log[0].isNew, log[0].text, log[0].readonly], [true, '', false]);
  ctx.vfs.writeFile('/root/a.txt', '/', 'one\ntwo\n');
  await call('vi', '~/a.txt');
  assert.deepEqual([log[1].isNew, log[1].text], [false, 'one\ntwo\n']);
  const r = await call('vi', '/etc');
  assert.equal(r.err, '"/etc" is a directory\n');
  assert.equal(r.status, 1);
  assert.equal(log.length, 2);
});

t('권한이 없는 파일: 쓰기만 막히면 readonly, 읽기도 막히면 열지 않는다', async () => {
  const { call, log, ctx, sh } = await setup('rocky9');
  const user = Object.keys(sh.state.users).find((u) => u !== 'root');
  ctx.vfs.writeFile('/tmp/ro.txt', '/', 'x\n', { mode: 0o644 });
  ctx.vfs.writeFile('/tmp/secret.txt', '/', 's\n', { mode: 0o600 });
  ctx.state.user = user;
  await call('vi', '/tmp/ro.txt');
  assert.equal(log[0].readonly, true);
  const r = await call('vi', '/tmp/secret.txt');
  assert.match(r.err, /\[Permission Denied\]/);
  assert.equal(log.length, 1);
});

t('저장: i hello Esc :wq Enter 로 vfs 에 기록된다(소유자는 현재 사용자)', async () => {
  const { call, ctx } = await setup('ubuntu2404', { keys: [...typed('ihello'), 'Escape', ':', 'w', 'q', 'Enter'] });
  await call('vi', 'new.txt');
  const node = ctx.vfs.stat('new.txt', ctx.state.cwd);
  assert.equal(node.content, 'hello');
  assert.equal(node.owner, ctx.state.user);
});

t('쓰기 오류는 vim 형식 영어 문구로 돌아온다', async () => {
  const { ctx, log, call } = await setup('rocky9');
  await call('vi', '/nodir/x.txt');
  assert.equal(log[0].io.write('/nodir/x.txt', 'a', {}), "E212: Can't open file for writing");
  assert.equal(log[0].io.write('/etc', 'a', {}), 'E502: "/etc" is a directory');
  assert.equal(log[0].io.write('/tmp/ok.txt', 'a', {}), null);
  assert.equal(ctx.vfs.readFile('/tmp/ok.txt', '/'), 'a');
  const t2 = await setup('aix73');
  await t2.call('vi', 'x');
  assert.match(t2.log[0].io.write('/nodir/x.txt', 'a', {}), /No such file or directory/);
});

t('io.read, exists, listFiles', async () => {
  const { ctx, log, call } = await setup('rocky9');
  ctx.vfs.writeFile('/root/r.txt', '/', 'data');
  await call('vi', 'r.txt');
  const { io } = log[0];
  assert.equal(io.read('r.txt'), 'data');
  assert.equal(io.read('missing'), null);
  assert.equal(io.exists('r.txt'), true);
  assert.equal(io.exists('zzz'), false);
  assert.ok(io.listFiles().includes('r.txt'));
});

t('io.run 은 셸 명령을 실행하고, stdin 이 있으면 파이프로 넘긴다', async () => {
  const { log, call } = await setup('rocky9');
  await call('vi', '/etc/hosts');
  const { io } = log[0];
  assert.deepEqual(await io.run('echo hi', ''), { out: 'hi\n', status: 0 });
  const r = await io.run('wc -l', 'a\nb\nc\n');
  assert.match(r.out, /3/);
  const bad = await io.run('nosuchcmd', '');
  assert.notEqual(bad.status, 0);
});

t('rvi 는 셸 실행이 막힌다', async () => {
  const { log, call } = await setup('rocky9');
  await call('rvi', '/etc/hosts');
  const r = await log[0].io.run('ls', '');
  assert.match(r.out, /E145/);
  assert.equal(r.status, 1);
});

t('표준 입력 -', async () => {
  const a = await setup('rocky9', { stdin: 'a\nb\n' });
  const r = await a.call('vi', '-');
  assert.equal(a.log[0].text, 'a\nb\n');
  assert.equal(a.log[0].filename, '');
  assert.match(r.err, /Vim: Reading from stdin\.\.\./);
  const b = await setup('rocky9', { stdin: 'x\n' });
  const r2 = await b.call('vi');
  assert.match(r2.err, /Input is not from a terminal/);
  assert.equal(b.log[0].text, '');
});

t('출력이 터미널이 아니면 경고를 낸다', async () => {
  const a = await setup('rocky9', { isTty: false });
  const r = await a.call('vi', '/etc/hosts');
  assert.match(r.err, /Vim: Warning: Output is not to a terminal/);
  assert.equal(a.log.length, 1);
});

t('없는 옵션의 오류 문구', async () => {
  const v = await setup('rocky9');
  const r = await v.call('vi', '--bogus', '/etc/hosts');
  assert.equal(r.err, 'Unknown option argument: "--bogus"\nMore info with: "vim -h"\n');
  assert.equal(r.status, 1);
  assert.equal((await v.call('vi', '-z')).err, 'Unknown option argument: "-z"\nMore info with: "vim -h"\n');
  assert.equal((await v.call('vi', '-c')).err, 'Argument missing after: "-c"\nMore info with: "vim -h"\n');
  assert.equal(v.log.length, 0);
  const a = await setup('aix73');
  const r2 = await a.call('vi', '-z');
  assert.match(r2.err, /^Usage: vi /);
  const r3 = await a.call('vi', '--version');
  assert.match(r3.err, /^Usage: vi /);
  assert.equal(r3.status, 1);
});

t('--version 과 --help 는 vim 계열만, OS별로 다르다', async () => {
  const r = await setup('rocky9');
  assert.match((await r.call('vi', '--version')).out, /^VIM - Vi IMproved 8\.2 \(.*\)\nIncluded patches: 1-2637\n[\s\S]*Huge version without GUI\./);
  const u = await setup('ubuntu2404');
  const v = (await u.call('vi', '--version')).out;
  assert.match(v, /^VIM - Vi IMproved 9\.1 \(2024 Jan 02, compiled Apr {2}5 2024 15:42:10\)\nIncluded patches: 1-16, 647, 678, 697\n/);
  assert.match(v, /Small version without GUI\.  Features included \(\+\) or not \(-\):\n/);
  assert.match((await u.call('vi', '--help')).out, /Usage: vim \[arguments\] \[file \.\.\]/);
  const s = await setup('sol114');
  assert.equal((await s.call('vi', '--version')).status, 1);
});

t('-r 은 복구할 스왑 파일이 없다는 안내', async () => {
  const v = await setup('rocky9');
  assert.match((await v.call('vi', '-r')).out, /Swap files found:/);
  const r = await v.call('vi', '-r', 'a.txt');
  assert.equal(r.err, 'E305: No swap file found for a.txt\n');
  const a = await setup('aix73');
  assert.equal((await a.call('vi', '-r')).out, 'No files saved.\n');
  assert.equal(a.log.length + v.log.length, 0);
});

t('-o/-O/-p 는 안내 후 첫 파일만, vimdiff 는 미지원 안내', async () => {
  const v = await setup('rocky9');
  const r = await v.call('vi', '-O2', 'a.txt', 'b.txt');
  assert.match(r.err, /첫 번째 파일만 엽니다/);
  assert.equal(v.log[0].filename, 'a.txt');
  const d = await v.call('vimdiff', 'a.txt', 'b.txt');
  assert.match(d.err, /지원하지 않습니다/);
  assert.equal(d.status, 1);
  assert.equal(v.log.length, 1);
});

t('vimtutor 는 /tmp/tutor 를 만들어 연다', async () => {
  const v = await setup('rocky9');
  await v.call('vimtutor');
  assert.match(v.ctx.vfs.readFile('/tmp/tutor', '/'), /W e l c o m e {3}t o/);
  assert.equal(v.log[0].filename, '/tmp/tutor');
  assert.match(v.log[0].text, /Lesson 1\.1/);
});

t('OS에 없는 명령은 만들지 않는다', async () => {
  assert.equal(viNames('hpux1131').includes('vim'), false);
  assert.equal(viNames('rocky9').includes('vedit'), false);
  assert.equal(viNames('aix73').includes('vimdiff'), false);
});

t('runApp 이 없는 환경(node)에서는 안내만 출력한다', async () => {
  const { sh } = await makeSession('rocky9');
  const out = [];
  const ctx = { vfs: sh.vfs, state: sh.state, shell: sh, term: sh.term, stdin: '', isTty: true, out: (s) => out.push(s), err: (s) => out.push(s) };
  const cmds = makeViCommands({ osId: 'rocky9' });
  assert.equal(await cmds.vi(ctx, ['/etc/hosts']), 1);
  assert.match(out.join(''), /전체 화면 편집기를 열 수 없습니다/);
});

t('ex: 줄 출력, 삭제, 저장, 종료', async () => {
  const { sh, ctx } = await setup('rocky9');
  ctx.vfs.writeFile('/tmp/e.txt', '/', 'a\nb\nc\n');
  const answers = ['%p', '2d', 'q', 'w', 'q'];
  const out = [];
  const cmds = makeViCommands({ osId: 'rocky9', createEditor: fakeCreate([]) });
  const c2 = { ...ctx, out: (s) => out.push(s), err: (s) => out.push(s), ask: async () => answers.shift() };
  sh.term.runApp = async () => {};
  assert.equal(await cmds.ex(c2, ['/tmp/e.txt']), 0);
  assert.match(out.join(''), /^Entering Ex mode\./);
  assert.match(out.join(''), /E37: No write since last change/);
  assert.equal(ctx.vfs.readFile('/tmp/e.txt', '/'), 'a\nc\n');
});

// 실제 코어가 있으면 같은 키 입력을 흘려 확인한다.
if (existsSync(new URL('../../src/vi/editor.js', import.meta.url))) {
  t('실제 코어: i hello Esc :wq Enter 가 vfs 에 저장된다', async () => {
    const { createEditor } = await import('../../src/vi/editor.js');
    for (const id of ['rocky9', 'ubuntu2404', 'aix73']) {
      const { sh, profile } = await makeSession(id);
      const keys = [...'ihello', 'Escape', ':', 'w', 'q', 'Enter'];
      sh.term.runApp = async (app) => {
        for (const k of keys) if (await app.key(k, { rows: 24, cols: 80 })) break;
      };
      const cmds = makeViCommands({ osId: id, createEditor });
      const ctx = { vfs: sh.vfs, state: sh.state, profile, shell: sh, term: sh.term, stdin: '', isTty: true, out: () => {}, err: () => {} };
      assert.equal(await cmds.vi(ctx, ['real.txt']), 0, id);
      assert.equal(sh.vfs.readFile('real.txt', sh.state.cwd).replace(/\n$/, ''), 'hello', id);
    }
  });
}

await runTests(tests);
