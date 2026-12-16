// 확장 명령 정의를 카탈로그 항목과 선언형 명령으로 바꾼다.
// 한 줄 형식: 이름 :: 사용법 :: 설명 :: 옵션 => 뜻 ;; 옵션 => 뜻 :: 예제 => 설명 ;; 예제 => 설명
// 동작 결과를 아는 명령만 ext-out.js에 출력 case를 따로 둔다. 나머지는 -? 와 사용법 안내만 한다.
import { outCases } from './ext-out.js';

function pairs(s) {
  if (!s || !s.trim()) return [];
  return s.split(' ;; ').map((p) => {
    const i = p.indexOf(' => ');
    if (i < 0) throw new Error(`형식 오류(=> 없음): ${p}`);
    return [p.slice(0, i).trim(), p.slice(i + 4).trim()];
  });
}

export function parseLines(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const f = l.replace(/ :: :: +/, ' ::  :: ').split(' :: ');
      if (f.length !== 5) throw new Error(`필드 수 오류(${f.length}): ${l.slice(0, 60)}`);
      const [name, usage, desc, opts, exs] = f;
      const ex = pairs(exs);
      if (ex.length < 2) throw new Error(`예제 2개 미만: ${name}`);
      return [name.trim(), usage.trim(), desc.trim(), pairs(opts), ex];
    });
}

export function usageSpec(name, usage, v = 'guess') {
  return {
    name,
    v,
    fallback: `${name}: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n사용법: ${usage}\n`,
    cases: [
      ...(outCases[name] ?? []),
      { when: (a) => a[0] === '-?', err: `usage: ${usage}\n`, status: 2 },
    ],
  };
}

export function buildExt(groups) {
  const categories = [];
  const specs = [];
  for (const g of groups) {
    const commands = parseLines(g.lines);
    categories.push({ name: g.name, commands });
    for (const [name, usage] of commands) specs.push(usageSpec(name, usage));
  }
  return { categories, specs };
}
