// 참고 명령 데이터(텍스트)를 카탈로그 항목과 선언형 명령으로 바꾼다.
// 형식(한 줄씩):
//   ## 카테고리 [:: 버전 출력 틀({n}은 명령 이름)]
//   @이름 :: 사용법 :: 설명 [:: 버전 출력]      이름 앞에 !를 붙이면 root 권한이 필요한 명령
//   o 옵션 :: 뜻
//   e 예제 명령줄 :: 설명 :: 출력(\n, \t 사용)
// 예제는 명령 이름(앞에 sudo 가능)으로 시작하는 단순 명령이어야 한다. 출력은 모두 가안(guess)이다.
import { isRoot } from '../lib.js';

const unesc = (s) => s.replace(/\\([nt\\])/g, (m, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));
const argsOf = (s) => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]).join(' ');

export function parseRef(sources, real = new Set()) {
  const cats = new Map();
  const specs = [];
  const sbin = [];
  const helpers = {};
  let cat = null;
  let tpl = '';
  let cur = null;
  const flush = () => {
    if (!cur) return;
    cat.commands.push([cur.name, cur.usage, cur.desc, cur.opts, cur.exs.map(([e, d]) => [e, d])]);
    if (cur.root) sbin.push(cur.name);
    if (real.has(cur.name)) helpers[cur.name] = makeSpec({ ...cur, exs: cur.exs.filter((x) => x[3] === '--version' || x[3] === '--help'), root: false });
    else specs.push(makeSpec(cur));
    cur = null;
  };
  for (const src of sources) {
    for (const raw of src.split('\n')) {
      let line = raw.trim();
      if (!line) continue;
      if (line.endsWith(' ::')) line += ' ';
      if (line.startsWith('## ')) {
        flush();
        const [name, t] = line.slice(3).split(' :: ');
        if (!cats.has(name)) cats.set(name, { name, commands: [] });
        cat = cats.get(name);
        tpl = t ?? '';
      } else if (line.startsWith('@')) {
        flush();
        const f = line.slice(1).split(' :: ');
        let name = f[0].trim();
        const root = name.startsWith('!');
        if (root) name = name.slice(1);
        if (f.length < 3) throw new Error(`ref: 필드 부족 ${line}`);
        const ver = f[3] ?? (tpl ? tpl.replace('{n}', name) : '');
        cur = { name, root, usage: f[1], desc: f[2], ver: unesc(ver), opts: [], exs: [] };
      } else if (line.startsWith('o ')) {
        const [o, d] = line.slice(2).split(' :: ');
        if (!d) throw new Error(`ref: 옵션 형식 ${cur.name}: ${line}`);
        cur.opts.push([o, d]);
      } else if (line.startsWith('e ')) {
        const f = line.slice(2).split(' :: ');
        if (f.length < 3) throw new Error(`ref: 예제 형식 ${cur.name}: ${line}`);
        const cmd = f[0].replace(/^sudo /, '');
        if (cmd !== cur.name && !cmd.startsWith(`${cur.name} `)) throw new Error(`ref: 예제가 ${cur.name}으로 시작하지 않음: ${f[0]}`);
        if (/[|<>;&$`]/.test(cmd)) throw new Error(`ref: 단순 명령이 아님: ${f[0]}`);
        cur.exs.push([f[0], f[1], unesc(f.slice(2).join(' :: ')), argsOf(cmd.slice(cur.name.length).trim())]);
      } else throw new Error(`ref: 알 수 없는 줄 ${line}`);
    }
    flush();
  }
  return { categories: [...cats.values()], specs, sbin, helpers };
}

function helpText(c) {
  const opts = c.opts.length ? `\n옵션\n${c.opts.map(([o, d]) => `  ${o}\n      ${d}`).join('\n')}\n` : '';
  return `사용법: ${c.usage}\n${c.desc}\n${opts}`;
}

function makeSpec(c) {
  const cases = [{ when: { has: '--help' }, out: helpText(c) }];
  if (c.ver) cases.push({ when: { args: ['--version'] }, out: `${c.ver}\n` });
  const open = new Set(c.exs.filter((x) => !x[0].startsWith('sudo ')).map((x) => x[3]));
  if (c.root) {
    cases.push({
      when: (a, ctx) => !isRoot(ctx) && a.length > 0 && !open.has(a.join(' ')),
      err: `${c.name}: root 권한이 필요합니다. sudo로 실행하세요.\n`,
      status: 1,
    });
  }
  for (const ex of c.exs) cases.push({ when: ex[3], out: ex[2].endsWith('\n') || ex[2] === '' ? ex[2] : `${ex[2]}\n` });
  return { name: c.name, v: 'guess', cases };
}
