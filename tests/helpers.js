import { loadProfile } from '../src/os/registry.js';
import { createSession } from '../src/session.js';

export const NOW = new Date('2026-12-16T09:30:00+09:00');

// 각 OS 테스트에서 사용: const { run, sh } = await makeSession('ubuntu2404', ['y']);
// answers: rm -i 같은 확인 질문에 차례로 답할 값. 모자라면 'n'.
export async function makeSession(id, answers = []) {
  const profile = await loadProfile(id);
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
  const sh = createSession(profile, term, () => NOW);
  return {
    sh,
    profile,
    async run(line) {
      out = '';
      await sh.exec(line);
      return out;
    },
  };
}

export async function runTests(tests) {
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
}
