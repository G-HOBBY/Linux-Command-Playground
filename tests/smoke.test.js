import { osList } from '../src/os/registry.js';
import { makeSession } from './helpers.js';
import { flattenCatalog } from '../src/session.js';
import { buildCommands } from '../src/spec.js';
import { coreCommands } from '../src/commands/index.js';

// 모든 OS의 카탈로그 예제를 실행해 예외, 미구현 안내, 구현-카탈로그 불일치를 센다.
let bad = 0;
for (const { id, label } of osList) {
  const { run, profile } = await makeSession(id, Array(500).fill('n'));
  const cat = flattenCatalog(profile.catalog);
  const names = new Set(cat.map((c) => c.name));
  const impl = Object.keys(buildCommands(profile, coreCommands));
  const undocumented = impl.filter((n) => !names.has(n));
  const missing = cat.filter((c) => !impl.includes(c.name));
  let crashed = 0;
  let notImpl = 0;
  let total = 0;
  const failures = [];
  for (const c of cat) {
    for (const [ex] of c.examples) {
      if (/^(vi|vim|nano|top|less|more|man|smitty|glance|topas|nmon|ssh|scp|passwd|su|sudo -i|ftp|telnet)\b/.test(ex)) continue;
      total++;
      try {
        const out = await run(ex);
        if (out.includes('internal error')) {
          crashed++;
          failures.push(`${ex} -> ${out.split('\n')[0]}`);
        }
        if (out.includes('아직 구현되지 않은 명령')) notImpl++;
      } catch (e) {
        crashed++;
        failures.push(`${ex} -> ${e.message}`);
      }
    }
  }
  console.log(`${label}: 구현 ${impl.length}, 카탈로그 ${cat.length}, 예제 ${total}개 중 예외 ${crashed}, 참고용 ${notImpl}, 카탈로그 없는 구현 ${undocumented.length}, 구현 없는 카탈로그 ${missing.length}`);
  for (const f of failures.slice(0, 10)) console.log(`   ${f}`);
  if (crashed || undocumented.length) bad++;
}
process.exit(bad ? 1 : 0);
