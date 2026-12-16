import assert from 'node:assert/strict';
import { createSession } from '../src/session.js';
import { profile as rocky9 } from '../src/os/rocky9/index.js';

const NOW = new Date('2026-12-16T09:30:00+09:00');

function setup(answers = []) {
  let out = '';
  const term = {
    cols: 80,
    print: (s) => (out += s),
    clear: () => (out += '<clear>'),
    ask: async (q) => {
      out += q;
      const a = answers.shift() ?? 'n';
      out += a + '\n';
      return a;
    },
  };
  const sh = createSession(rocky9, term, () => NOW);
  return {
    sh,
    async run(line) {
      out = '';
      await sh.exec(line);
      return out;
    },
  };
}

const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('prompt', async () => {
  const { sh } = setup();
  assert.equal(sh.prompt(), '[root@rocky9 ~]# ');
});

t('cat redhat-release', async () => {
  const { run } = setup();
  assert.equal(await run('cat /etc/redhat-release'), 'Rocky Linux release 9.9 (Blue Onyx)\n');
});

t('unknown command', async () => {
  const { run, sh } = setup();
  assert.equal(await run('foo'), 'bash: foo: command not found\n');
  assert.equal(sh.state.status, 127);
});

t('pipe, grep, wc', async () => {
  const { run } = setup();
  assert.equal(await run('cat /etc/os-release | grep --color=never ^ID= | wc -l'), '1\n');
  assert.equal(await run('grep -c root /etc/passwd'), '2\n');
});

t('redirect and append', async () => {
  const { run } = setup();
  await run('echo hello > a.txt');
  await run('echo world >> a.txt');
  assert.equal(await run('cat a.txt'), 'hello\nworld\n');
});

t('&& and ||', async () => {
  const { run } = setup();
  assert.equal(await run('cat nope && echo yes'), 'cat: nope: No such file or directory\n');
  assert.equal(await run('cat nope || echo fallback'), 'cat: nope: No such file or directory\nfallback\n');
});

t('quotes and variables', async () => {
  const { run } = setup();
  assert.equal(await run('echo "a  b" \'c  d\' $HOME ~'), 'a  b c  d /root /root\n');
  assert.equal(await run('cat nope; echo $?'), 'cat: nope: No such file or directory\n1\n');
});

t('cd and pwd', async () => {
  const { run, sh } = setup();
  await run('cd /etc');
  assert.equal(sh.prompt(), '[root@rocky9 etc]# ');
  assert.equal(await run('pwd'), '/etc\n');
  assert.equal(await run('cd /nope'), 'bash: cd: /nope: No such file or directory\n');
  assert.equal(await run('cd /etc/hosts'), 'bash: cd: /etc/hosts: Not a directory\n');
  await run('cd');
  assert.equal(sh.prompt(), '[root@rocky9 ~]# ');
});

t('ls -l on a file shows SELinux dot and date', async () => {
  const { run } = setup();
  assert.equal(await run('ls -l --color=never /etc/hostname'), '-rw-r--r--. 1 root root 7 May 12  2026 /etc/hostname\n');
});

t('ls -l symlink', async () => {
  const { run } = setup();
  assert.equal(await run('ls -l --color=never /bin'), 'lrwxrwxrwx. 1 root root 7 May 12  2026 /bin -> usr/bin\n');
});

t('ls hides dotfiles, -a shows them', async () => {
  const { run } = setup();
  assert.equal(await run('ls | cat'), '');
  const a = await run('ls -a | cat');
  assert.match(a, /^\.\n\.\.\n\.bash_logout\n\.bash_profile\n\.bashrc\n$/);
});

t('ls missing', async () => {
  const { run, sh } = setup();
  assert.equal(await run('ls /nope'), "ls: cannot access '/nope': No such file or directory\n");
  assert.equal(sh.state.status, 2);
});

t('ls multiple dirs have headers', async () => {
  const { run } = setup();
  const o = await run('ls /home /mnt');
  assert.equal(o, '/home:\n\n/mnt:\n');
});

t('mkdir, touch, rm -r', async () => {
  const { run } = setup();
  assert.equal(await run('mkdir /tmp/x'), '');
  assert.equal(await run('mkdir /tmp/x'), 'mkdir: cannot create directory ‘/tmp/x’: File exists\n');
  assert.equal(await run('mkdir /tmp/a/b'), 'mkdir: cannot create directory ‘/tmp/a/b’: No such file or directory\n');
  await run('mkdir -p /tmp/a/b/c');
  await run('touch /tmp/a/b/c/f');
  assert.equal(await run('find /tmp/a'), '/tmp/a\n/tmp/a/b\n/tmp/a/b/c\n/tmp/a/b/c/f\n');
  assert.equal(await run('rm /tmp/a'), "rm: cannot remove '/tmp/a': Is a directory\n");
  await run('rm -rf /tmp/a');
  assert.equal(await run('ls /tmp/a'), "ls: cannot access '/tmp/a': No such file or directory\n");
});

t('rm alias asks for root (rm -i)', async () => {
  const s = setup(['y']);
  await s.run('touch /tmp/f');
  assert.equal(await s.run('rm /tmp/f'), "rm: remove regular empty file '/tmp/f'? y\n");
  assert.equal(await s.run('ls /tmp/f'), "ls: cannot access '/tmp/f': No such file or directory\n");
  const s2 = setup(['n']);
  await s2.run('echo x > /tmp/g');
  assert.equal(await s2.run('rm /tmp/g'), "rm: remove regular file '/tmp/g'? n\n");
  assert.equal(await s2.run('cat /tmp/g'), 'x\n');
});

t('rm / is refused', async () => {
  const { run } = setup();
  assert.match(await run('rm -rf /'), /dangerous to operate recursively on '\/'/);
});

t('cp and mv', async () => {
  const s = setup(['y', 'y']);
  await s.run('echo one > /tmp/a');
  await s.run('cp /tmp/a /tmp/b');
  assert.equal(await s.run('cat /tmp/b'), 'one\n');
  await s.run('mv /tmp/b /tmp/c');
  assert.equal(await s.run('cat /tmp/c'), 'one\n');
  assert.equal(await s.run('cat /tmp/b'), 'cat: /tmp/b: No such file or directory\n');
  assert.equal(await s.run('cp /tmp/zz /tmp/y'), "cp: cannot stat '/tmp/zz': No such file or directory\n");
  assert.equal(await s.run('cp /home /tmp/h'), "cp: -r not specified; omitting directory '/home'\n");
});

t('chmod', async () => {
  const { run } = setup();
  await run('touch /tmp/f');
  await run('chmod 755 /tmp/f');
  assert.match(await run('ls -l --color=never /tmp/f'), /^-rwxr-xr-x\. 1 root root 0 Dec 16 09:30 \/tmp\/f\n$/);
  await run('chmod u-x,go-rx /tmp/f');
  assert.match(await run('ls -l --color=never /tmp/f'), /^-rw-------\./);
  assert.match(await run('chmod zz /tmp/f'), /invalid mode/);
});

t('ls -ld /tmp shows sticky bit', async () => {
  const { run } = setup();
  assert.match(await run('ls -ld /tmp'), /^drwxrwxrwt\. 2 root root 4096 /);
});

t('head, tail, wc', async () => {
  const { run } = setup();
  await run('echo -e "1\\n2\\n3\\n4" > /tmp/n');
  assert.equal(await run('head -n 2 /tmp/n'), '1\n2\n');
  assert.equal(await run('tail -2 /tmp/n'), '3\n4\n');
  assert.equal(await run('wc -l /tmp/n'), '4 /tmp/n\n');
  assert.equal(await run('wc /tmp/n'), '4 4 8 /tmp/n\n');
});

t('grep -n and -i, exit codes', async () => {
  const { run, sh } = setup();
  assert.equal(await run('grep --color=never -n ^bin /etc/passwd'), '2:bin:x:1:1:bin:/bin:/sbin/nologin\n');
  assert.equal(await run('grep ZZZ /etc/passwd'), '');
  assert.equal(sh.state.status, 1);
  assert.equal(await run('grep -i ROOT /etc/hostname'), '');
  assert.equal(await run('grep x /nope'), 'grep: /nope: No such file or directory\n');
  assert.equal(sh.state.status, 2);
});

t('uname, id, hostname, whoami', async () => {
  const { run } = setup();
  assert.equal(await run('uname -r'), '5.14.0-611.el9.x86_64\n');
  assert.equal(await run('hostname'), 'rocky9\n');
  assert.equal(await run('whoami'), 'root\n');
  assert.match(await run('id'), /^uid=0\(root\) gid=0\(root\) groups=0\(root\) context=unconfined_u/);
});

t('glob', async () => {
  const { run } = setup();
  assert.equal(await run('ls -d /etc/*-release | cat'), '/etc/os-release\n/etc/redhat-release\n/etc/rocky-release\n/etc/system-release\n');
  assert.equal(await run('echo /nomatch/*'), '/nomatch/*\n');
});

t('syntax errors', async () => {
  const { run } = setup();
  assert.match(await run('ls |'), /^bash: syntax error/);
  assert.match(await run('echo "abc'), /^bash: unexpected EOF/);
});

t('history', async () => {
  const { run } = setup();
  await run('pwd');
  assert.equal(await run('history'), '    1  pwd\n    2  history\n');
});

t('tab completion', async () => {
  const { sh } = setup();
  assert.deepEqual(sh.complete('cat /etc/os-r').cands, ['/etc/os-release ']);
  assert.ok(sh.complete('gr').cands.includes('grep '));
  assert.deepEqual(sh.complete('cd /e').cands, ['/etc/']);
});

t('rm refuses . and .., shows names as typed', async () => {
  const s = setup(['y']);
  await s.run('cd /tmp');
  assert.equal(await s.run('rm .'), "rm: refusing to remove '.' or '..' directory: skipping '.'\n");
  assert.equal(await s.run('rm ..'), "rm: refusing to remove '.' or '..' directory: skipping '..'\n");
  await s.run('touch k');
  assert.equal(await s.run('rm k'), "rm: remove regular empty file 'k'? y\n");
});

t('stderr redirect and /dev/null', async () => {
  const { run, sh } = setup();
  assert.equal(await run('ls /x 2>/dev/null'), '');
  assert.equal(sh.state.status, 2);
  await run('ls /x 2> /tmp/e');
  assert.equal(await run('cat /tmp/e'), "ls: cannot access '/x': No such file or directory\n");
  assert.equal(await run('echo hi > /dev/null'), '');
});

t('alias with glob (l.)', async () => {
  const { run } = setup();
  assert.match(await run('l.'), /\.bashrc/);
});

t('empty variables vanish, prototype names are not commands', async () => {
  const { run, sh } = setup();
  assert.equal(await run('echo a $X b'), 'a b\n');
  assert.equal(await run('$X'), '');
  assert.equal(await run('toString'), 'bash: toString: command not found\n');
  assert.equal(sh.state.status, 127);
  assert.equal(await run('echo "$X"'), '\n');
});

t('Ctrl+C during a prompt aborts the command', async () => {
  const s = setup();
  s.sh.term.ask = async () => {
    const { Interrupt } = await import('../src/shell.js');
    throw new Interrupt();
  };
  await s.run('mkdir -p /tmp/d; touch /tmp/d/a /tmp/d/b');
  const out = await s.run('rm -r /tmp/d; echo after');
  assert.equal(out, '');
  assert.equal(s.sh.state.status, 130);
});

t('head -n -1, tail -n +2, grep classes, grep -r without path', async () => {
  const { run } = setup();
  await run('echo -e "a\\nb\\nc" > /tmp/n');
  assert.equal(await run('head -n -1 /tmp/n'), 'a\nb\n');
  assert.equal(await run('tail -n +2 /tmp/n'), 'b\nc\n');
  assert.equal(await run('grep --color=never "[[:digit:]]" /etc/passwd | wc -l'), '15\n');
  await run('cd /tmp; mkdir g; echo hi > g/b.txt; cd g');
  assert.equal(await run('grep --color=never -r hi'), 'b.txt:hi\n');
});

t('cp -r merges, mv keeps time and refuses non-empty target', async () => {
  const { run } = setup();
  await run('mkdir -p /tmp/s/t /tmp/u/t');
  await run('echo 1 > /tmp/s/t/new; echo 2 > /tmp/u/t/old');
  await run('cp -r /tmp/s/t /tmp/u');
  assert.equal(await run('ls /tmp/u/t | cat'), 'new\nold\n');
  assert.equal(await run('mv -f /tmp/s/t /tmp/u'), "mv: cannot move '/tmp/s/t' to '/tmp/u/t': Directory not empty\n");
});

t('catalog commands without an implementation say so; every implemented command is documented', async () => {
  const { run, sh } = setup();
  sh.known.add('zzfake');
  assert.match(await run('zzfake'), /^bash: zzfake: 시뮬레이터에 아직 구현되지 않은 명령입니다/);
  const { categories } = await import('../src/os/rocky9/catalog.js');
  const { flattenCatalog } = await import('../src/session.js');
  const catalog = flattenCatalog(categories);
  const { coreCommands } = await import('../src/commands/index.js');
  const names = new Set(catalog.map((c) => c.name));
  assert.deepEqual(Object.keys(coreCommands).filter((n) => !names.has(n)), []);
  assert.equal(names.size, catalog.length);
});

t('backslash bypasses the rm alias', async () => {
  const { run } = setup();
  await run('touch /tmp/q');
  assert.equal(await run('\\rm /tmp/q'), '');
  assert.equal(await run('ls /tmp/q'), "ls: cannot access '/tmp/q': No such file or directory\n");
});

t('variables are expanded when the command runs', async () => {
  const { run } = setup();
  assert.equal(await run('X=hello; echo $X'), 'hello\n');
  assert.equal(await run('Y=1 echo $Y'), '\n');
  assert.equal(await run('export Z=9; echo $Z'), '9\n');
  assert.equal(await run('unset Z; echo "[$Z]"'), '[]\n');
});

t('command substitution', async () => {
  const { run } = setup();
  assert.equal(await run('echo $(hostname)'), 'rocky9\n');
  assert.equal(await run('echo `whoami`-$(echo a b)'), 'root-a b\n');
  assert.equal(await run('echo "n=$(cat /etc/hostname)"'), 'n=rocky9\n');
});

t('for and if on one line, test builtin', async () => {
  const { run } = setup();
  assert.equal(await run('for f in a b c; do echo $f; done'), 'a\nb\nc\n');
  assert.equal(await run('if [ -f /etc/hosts ]; then echo yes; else echo no; fi'), 'yes\n');
  assert.equal(await run('if [ -d /nope ]; then echo yes; else echo no; fi'), 'no\n');
  assert.equal(await run('test 3 -lt 5 && echo lt'), 'lt\n');
});

t('2>&1 merges stderr into the pipe', async () => {
  const { run } = setup();
  assert.equal(await run('ls /nope 2>&1 | wc -l'), '1\n');
  await run('ls /nope > /tmp/o 2>&1');
  assert.equal(await run('cat /tmp/o'), "ls: cannot access '/nope': No such file or directory\n");
});

t("compound followed by more statements", async () => {
  const { run } = setup();
  assert.equal(await run("for f in a b; do echo $f; done; echo end"), "a\nb\nend\n");
  assert.equal(await run("x=1; if [ -d /etc ]; then echo d; fi; echo $x"), "d\n1\n");
  assert.equal(await run("echo \"a;b\"; echo c"), "a;b\nc\n");
});

t("not-found honors 2>&1", async () => {
  const { run } = setup();
  assert.equal(await run("zzzzcmd 2>&1 | wc -l"), "1\n");
});

t("clear inside substitution keeps the screen", async () => {
  const { run } = setup();
  assert.equal(await run("echo $(clear; echo hi)"), "hi\n");
});

let failed = 0;
for (const [name, fn] of tests) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n${e.message}`);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
