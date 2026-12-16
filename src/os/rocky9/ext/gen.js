import { SBIN } from '../paths.js';

// 확장 카탈로그 항목: [이름, 사용법, 설명, 옵션[[옵션, 뜻]], 예제[[입력, 설명, 출력?]], 부가?]
// 부가: { s: true(/usr/sbin), ver: '--version 출력 첫 줄', v: 'real'|'doc'|'guess', more: [[인자 문자열, 출력]] }
// 예제의 세 번째 값이 선언형 명령의 출력이 된다. 없으면 출력 없이 종료 코드 0.
// 출력은 실제 장비로 대조하기 전까지 가안이다(v 기본값 guess).

const CUT = /\s(\||<|>>?|2>|&&|\|\||;)\s|\s(<|>>?|2>)\S/;

export function tokenize(line) {
  const m = CUT.exec(line);
  const head = m ? line.slice(0, m.index) : line;
  const toks = [];
  let cur = '';
  let q = null;
  let has = false;
  for (const ch of head) {
    if (q) {
      if (ch === q) q = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      q = ch;
      has = true;
    } else if (/\s/.test(ch)) {
      if (cur || has) toks.push(cur);
      cur = '';
      has = false;
    } else cur += ch;
  }
  if (cur || has) toks.push(cur);
  return toks;
}

function helpText(name, usage, desc, opts) {
  const o = opts.length ? `\n옵션:\n${opts.map(([k, d]) => `  ${k.padEnd(18)} ${d}`).join('\n')}\n` : '';
  return `사용법: ${usage}\n${desc}\n${o}`;
}

const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function makeSpec(name, usage, desc, opts, examples, extra = {}) {
  const cases = [];
  const nl = (x) => (x && !x.endsWith('\n') ? `${x}\n` : x);
  const add = (argv, res) => {
    if (cases.some((c) => eq(c.argv, argv))) return;
    const r = res && typeof res === 'object' ? res : { out: res };
    cases.push({ argv, when: (a) => eq(a, argv), out: nl(r.out), err: nl(r.err), status: r.status });
  };
  for (const [line, , out] of examples) {
    const t = tokenize(line);
    if (t[0] !== name) throw new Error(`${name}: 예제가 다른 명령으로 시작: ${line}`);
    if (out === undefined && t.length === 2 && t[1] === '--help') continue;
    add(t.slice(1), out ?? '');
  }
  for (const [s, out] of extra.more ?? []) add(tokenize(`${name} ${s}`).slice(1), out);
  cases.push({ when: (a) => a.length === 1 && (a[0] === '--help' || a[0] === '-h' || a[0] === '-?'), out: helpText(name, usage, desc, opts) });
  const ver = extra.ver ?? `${name}: 이 시뮬레이터에는 버전 문자열이 없습니다. rpm -qf $(which ${name})로 패키지 버전을 확인합니다.`;
  cases.push({ when: (a) => a.length === 1 && (a[0] === '--version' || (a[0] === '-V' && extra.ver !== undefined)), out: `${ver}\n` });
  return { name, v: extra.v ?? 'guess', cases };
}

export function buildExt(groups, existing = new Set()) {
  const categories = [];
  const specs = [];
  const seen = new Set(existing);
  for (const g of groups) {
    const commands = [];
    for (const e of g.commands) {
      const [name, usage, desc, opts, examples, extra = {}] = e;
      if (seen.has(name)) throw new Error(`확장 카탈로그 이름 중복: ${name}`);
      seen.add(name);
      if (extra.s) SBIN.add(name);
      commands.push([name, usage, desc, opts, examples]);
      specs.push(makeSpec(name, usage, desc, opts, examples, extra));
    }
    categories.push({ name: g.name, commands });
  }
  return { categories, specs };
}
