// 선언형 명령: { name, v, cases: [{ when, out, err, status, effect }] }
// when: 생략/true(항상) | 문자열(인자를 공백으로 이은 값과 일치) | 문자열 배열(그중 하나) | RegExp |
//       { args: [...] } 인자 전체 일치 | { first: 'x' } 첫 인자 | { has: '-a' } 인자 포함 | 함수 (args, ctx) => boolean
// out, err: 문자열 또는 (ctx, args) => 문자열. effect: (state, args, ctx) => void (상태 변경)
// v: 'real'(실제 장비 출력) | 'doc'(공식 문서 예시) | 'guess'(추정). 케이스별로도 지정할 수 있다.
function matches(when, args, ctx) {
  const joined = args.join(' ');
  if (when === undefined || when === true) return true;
  if (typeof when === 'string') return joined === when;
  if (Array.isArray(when)) return when.includes(joined);
  if (when instanceof RegExp) return when.test(joined);
  if (typeof when === 'function') return Boolean(when(args, ctx));
  if (when.args) return when.args.length === args.length && when.args.every((a, i) => a === args[i]);
  if (when.first !== undefined) return args[0] === when.first;
  if (when.has !== undefined) return args.includes(when.has);
  return false;
}

export function makeSpecCommand(spec) {
  return async (ctx, args) => {
    for (const c of spec.cases) {
      if (!matches(c.when, args, ctx)) continue;
      if (c.effect) c.effect(ctx.state, args, ctx);
      const out = typeof c.out === 'function' ? c.out(ctx, args) : c.out;
      const err = typeof c.err === 'function' ? c.err(ctx, args) : c.err;
      if (out) ctx.out(out);
      if (err) ctx.err(err);
      return c.status ?? 0;
    }
    ctx.err(spec.fallback ?? `${spec.name}: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n`);
    return spec.fallbackStatus ?? 2;
  };
}

export function buildCommands(profile, common) {
  const cmds = {};
  const inherit = profile.inherit ?? 'all';
  for (const name of inherit === 'all' ? Object.keys(common) : inherit) {
    if (!Object.hasOwn(common, name)) throw new Error(`${profile.id}: 공통 명령 '${name}' 없음`);
    cmds[name] = common[name];
  }
  for (const spec of profile.specs ?? []) cmds[spec.name] = makeSpecCommand(spec);
  Object.assign(cmds, profile.commands ?? {});
  return cmds;
}
