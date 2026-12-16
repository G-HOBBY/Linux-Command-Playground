// 카탈로그 텍스트(cat/*.js)를 카탈로그 항목과 선언형 명령으로 바꾼다.
// 한 줄 = 명령 하나:  이름 § 사용법 § 설명 § 옵션=>뜻 ;; 옵션=>뜻 § 예제=>설명[=>출력] ;; 예제=>설명
// 출력 안의 줄바꿈은 ⏎, 탭은 ⇥ 로 쓴다. '## 이름' 은 카테고리, '## 이름 | 8' 은 /usr/sbin(man 섹션 8) 명령.
const SEP = ' § ';
const ITEM = ' ;; ';

const unesc = (s) => s.replaceAll('⏎', '\n').replaceAll('⇥', '\t');
const argsOf = (cmd, name) => {
  const rest = cmd.trim().slice(name.length).trim();
  return rest.replace(/["']/g, '').replace(/\s+/g, ' ');
};

export function parseBlocks(blocks) {
  const cats = [];
  const entries = [];
  const sbin = new Set();
  for (const text of blocks) {
    let cat = null;
    let sec8 = false;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#') && !line.startsWith('## ')) continue;
      if (line.startsWith('## ')) {
        const [nm, flag] = line.slice(3).split(' | ');
        cat = cats.find((c) => c.name === nm.trim());
        if (!cat) cats.push((cat = { name: nm.trim(), commands: [] }));
        sec8 = flag?.trim() === '8';
        continue;
      }
      const f = line.split(SEP);
      if (f.length < 3) throw new Error(`카탈로그 줄 형식 오류: ${line.slice(0, 60)}`);
      const [name, usage, desc, optText = '', exText = ''] = f;
      const options = optText && !optText.startsWith('=>') ? optText.split(ITEM).map((o) => o.split('=>').map((x) => x.trim())) : [];
      const examples = [];
      const outs = [];
      for (const item of exText ? exText.split(ITEM) : []) {
        const [ex, d, out] = item.split('=>').map((x) => x.trim());
        examples.push([ex, d ?? '']);
        if (out !== undefined && !/[|<>;&$]/.test(ex)) outs.push([ex, unesc(out)]);
      }
      entries.push({ name, usage, desc, options, examples, outs, cat, sec8 });
      if (sec8) sbin.add(name);
    }
  }
  return { cats, entries, sbin };
}

// have: 이미 카탈로그에 있는 이름 집합. 거기 있는 이름은 카탈로그에 다시 넣지 않고 선언형 출력만 만든다.
export function build(blocks, have, implemented, extraOuts = []) {
  const { cats, entries, sbin } = parseBlocks(blocks);
  const seen = new Set(have);
  const specs = [];
  const dups = [];
  const patches = {};
  const catalog = cats.map((c) => ({ name: c.name, commands: [] }));
  for (const e of entries) {
    if (!seen.has(e.name)) {
      seen.add(e.name);
      catalog.find((c) => c.name === e.cat.name).commands.push([e.name, e.usage, e.desc, e.options, e.examples]);
    } else if (!have.has(e.name)) dups.push(e.name);
    else patches[e.name] = { examples: e.examples, options: e.options };
    if (implemented.has(e.name)) continue;
    const cases = [];
    const outs = [...e.outs.map(([ex, out]) => [argsOf(ex, e.name), out]), ...extraOuts.filter((x) => x[0] === e.name).map((x) => [x[1], x[2]])];
    for (const [when, out] of outs) cases.push({ when, out: out === '' || out.endsWith('\n') ? out : out + '\n' });
    cases.push({ when: ['-?'], err: `usage: ${e.usage}\n`, status: 2 });
    specs.push({ name: e.name, v: 'guess', cases });
    implemented.add(e.name);
  }
  if (dups.length) throw new Error(`카탈로그 이름 중복: ${dups.join(' ')}`);
  return { catalog: catalog.filter((c) => c.commands.length), specs, sbin, patches, names: specs.map((s) => s.name) };
}
