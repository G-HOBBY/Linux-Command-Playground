// 동작을 재현하지 않는 카탈로그 명령의 안내형 응답. 출력을 지어내지 않고 사용법만 알려 준다.
export function guideSpecs(entries, implemented) {
  return entries
    .filter(([name]) => !implemented.has(name))
    .map(([name, use]) => ({
      name,
      v: 'guess',
      guide: true,
      cases: [{ when: ['-?', '--help', '-h'], err: `Usage: ${use}\n`, status: 2 }],
      fallback: `${name}: 이 명령은 시뮬레이터가 동작을 재현하지 않는 안내형입니다. 이 옵션 조합은 지원하지 않습니다.\nUsage: ${use}\n`,
      fallbackStatus: 2,
    }));
}
