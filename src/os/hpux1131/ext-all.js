import { buildExt, usageSpec } from './ext.js';
import { outCases } from './ext-out.js';
import { groups as std } from './ext-std.js';
import { groups as sys } from './ext-sys.js';
import { groups as disk } from './ext-disk.js';
import { groups as net } from './ext-net.js';
import { groups as ha } from './ext-ha.js';
import { groups as misc } from './ext-misc.js';

export const extGroups = [...std, ...sys, ...disk, ...net, ...ha, ...misc];

const built = buildExt(extGroups);
export const extCategories = built.categories;
export const extSpecs = built.specs;

// 기본 카탈로그에 있으나 구현이 없는 명령에 사용법 안내 spec을 붙인다.
export function referenceSpecs(baseCategories, implemented) {
  const out = [];
  for (const c of baseCategories) {
    for (const [name, usage] of c.commands) {
      if (!implemented.has(name)) out.push(usageSpec(name, usage));
    }
  }
  return out;
}

export const OUT_NOTE = '사용법, 옵션, 예제는 man page 기준 가안. -? 와 사용법 안내만 하고 실행 결과는 재현하지 않음';
export const OUT_NOTE_SAMPLE = '고정 샘플 출력(열 구성, 값)이 실제 장비와 같은지. 그 외 조합은 지원하지 않음 안내';

export function extVerifyRows(names) {
  return names.map((n) => [n, 'guess', outCases[n] ? OUT_NOTE_SAMPLE : OUT_NOTE]);
}
