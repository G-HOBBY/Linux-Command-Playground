// pkg 하위명령 중 pkg.js 에 없던 것들(variant, facet, mediator, property, avoid, unset-publisher 등).
import { pkg, addHistory } from './pkg.js';
import { pad, table } from './lib.js';

const DEFAULT_PROPS = {
  'be-policy': 'default',
  'ca-path': '/etc/openssl/certs',
  'check-certificate-revocation': 'False',
  'flush-content-cache-on-success': 'True',
  'send-uuid': 'True',
  'signature-policy': 'ignore',
  'trust-anchor-directory': 'etc/certs/CA/',
  'use-system-repo': 'False',
};

function ext(ctx) {
  const pk = ctx.state.os.pkg;
  pk.variants ??= { 'variant.arch': 'sparc', 'variant.opensolaris.zone': 'global' };
  pk.facets ??= {};
  pk.mediators ??= {
    java: { ver: '1.8', verSrc: 'system', impl: '', implSrc: 'system' },
    python: { ver: '3.9', verSrc: 'system', impl: '', implSrc: 'system' },
  };
  pk.props ??= { ...DEFAULT_PROPS };
  pk.avoid ??= [];
  return pk;
}

function needRoot(ctx, sub) {
  if (ctx.state.user === 'root') return false;
  ctx.err(`pkg ${sub}: 이 작업에는 관리자 권한이 필요합니다 (pfexec 또는 root)\n`);
  return true;
}

const noHeader = (args) => args.filter((a) => a !== '-H');

function variantCmd(ctx, args) {
  const pk = ext(ctx);
  const h = args.includes('-H');
  const names = noHeader(args);
  const rows = Object.entries(pk.variants).filter(([k]) => !names.length || names.includes(k));
  if (names.length && !rows.length) {
    ctx.err(`pkg variant: no matching variants\n`);
    return 1;
  }
  const w = Math.max(8, ...rows.map((r) => r[0].length)) + 2;
  if (!h) ctx.out(`${pad('VARIANT', w)}VALUE\n`);
  for (const [k, v] of rows) ctx.out(`${pad(k, w)}${v}\n`);
  return 0;
}

function facetCmd(ctx, args) {
  const pk = ext(ctx);
  const h = args.includes('-H');
  const names = noHeader(args).filter((a) => !a.startsWith('-'));
  const rows = Object.entries(pk.facets).filter(([k]) => !names.length || names.includes(k));
  if (!rows.length) return 0;
  const w = Math.max(5, ...rows.map((r) => r[0].length)) + 2;
  if (!h) ctx.out(`${pad('FACETS', w)}VALUE\n`);
  for (const [k, v] of rows) ctx.out(`${pad(k, w)}${v ? 'True' : 'False'}\n`);
  return 0;
}

function changeCmd(kind) {
  return (ctx, args) => {
    if (needRoot(ctx, `change-${kind}`)) return 1;
    const pk = ext(ctx);
    const pairs = args.filter((a) => !a.startsWith('-'));
    if (!pairs.length) {
      ctx.err(`pkg change-${kind}: at least one ${kind} to change must be specified\n`);
      return 2;
    }
    for (const a of pairs) {
      const m = /^(@?[\w.*-]+)=(.+)$/.exec(a);
      if (!m) {
        ctx.err(`pkg change-${kind}: invalid ${kind} specification '${a}'; use name=value\n`);
        return 2;
      }
      if (kind === 'variant') {
        if (!(m[1] in pk.variants)) {
          ctx.err(`pkg change-variant: the variant '${m[1]}' is not known\n`);
          return 1;
        }
        pk.variants[m[1]] = m[2];
      } else if (m[2] === 'None') delete pk.facets[m[1]];
      else pk.facets[m[1]] = /^true$/i.test(m[2]);
    }
    if (!args.includes('-n')) addHistory(ctx, `change-${kind}`, pairs.join(' '));
    ctx.out('No updates necessary for this image.\n');
    return 0;
  };
}

function mediatorCmd(ctx, args) {
  const pk = ext(ctx);
  const h = args.includes('-H');
  const names = noHeader(args).filter((a) => !a.startsWith('-'));
  const rows = Object.entries(pk.mediators).filter(([k]) => !names.length || names.includes(k));
  if (names.length && !rows.length) {
    ctx.err('pkg mediator: no matching mediators\n');
    return 1;
  }
  const lines = rows.map(([k, m]) => [k, m.verSrc, m.ver, m.implSrc, m.impl]);
  if (!h) lines.unshift(['MEDIATOR', 'VER. SRC.', 'VERSION', 'IMPL. SRC.', 'IMPLEMENTATION']);
  ctx.out(table(lines).replace(/ +$/gm, '') + '\n');
  return 0;
}

function setMediatorCmd(ctx, args) {
  if (needRoot(ctx, 'set-mediator')) return 1;
  const pk = ext(ctx);
  let ver = null;
  let impl = null;
  const names = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-V') ver = args[++i];
    else if (args[i] === '-I') impl = args[++i];
    else if (!args[i].startsWith('-')) names.push(args[i]);
  }
  if (names.length !== 1 || (ver === null && impl === null)) {
    ctx.err('pkg set-mediator: at least one of -I or -V and exactly one mediator name must be specified\n');
    return 2;
  }
  const m = pk.mediators[names[0]];
  if (!m) {
    ctx.err(`pkg set-mediator: the mediator '${names[0]}' is not known\n`);
    return 1;
  }
  if (ver !== null) Object.assign(m, { ver, verSrc: 'local' });
  if (impl !== null) Object.assign(m, { impl, implSrc: 'local' });
  addHistory(ctx, 'set-mediator', names[0]);
  ctx.out('No updates necessary for this image.\n');
  return 0;
}

function propertyCmd(ctx, args) {
  const pk = ext(ctx);
  const h = args.includes('-H');
  const names = noHeader(args);
  const rows = Object.entries(pk.props).filter(([k]) => !names.length || names.includes(k));
  if (names.length && !rows.length) {
    ctx.err(`pkg property: no matching properties\n`);
    return 1;
  }
  const w = Math.max(8, ...rows.map((r) => r[0].length)) + 2;
  if (!h) ctx.out(`${pad('PROPERTY', w)}VALUE\n`);
  for (const [k, v] of rows) ctx.out(`${pad(k, w)}${v}\n`);
  return 0;
}

function setPropertyCmd(ctx, args) {
  if (needRoot(ctx, 'set-property')) return 1;
  const pk = ext(ctx);
  const [name, ...vals] = args;
  if (!name || !vals.length) {
    ctx.err('pkg set-property: a property name and value must be specified\n');
    return 2;
  }
  if (!(name in pk.props)) {
    ctx.err(`pkg set-property: no such property: ${name}\n`);
    return 1;
  }
  pk.props[name] = vals.join(' ');
  addHistory(ctx, 'set-property', name);
  return 0;
}

function avoidCmd(ctx, args) {
  const pk = ext(ctx);
  if (!args.length) {
    for (const n of pk.avoid) ctx.out(`${n}\n`);
    return 0;
  }
  if (needRoot(ctx, 'avoid')) return 1;
  for (const n of args) if (!pk.avoid.includes(n)) pk.avoid.push(n);
  addHistory(ctx, 'avoid', args.join(' '));
  return 0;
}

function unavoidCmd(ctx, args) {
  const pk = ext(ctx);
  if (needRoot(ctx, 'unavoid')) return 1;
  if (!args.length) {
    ctx.err('pkg unavoid: at least one package name is required\n');
    return 2;
  }
  for (const n of args) {
    if (!pk.avoid.includes(n)) {
      ctx.err(`pkg unavoid: '${n}' is not on the avoid list\n`);
      return 1;
    }
  }
  pk.avoid = pk.avoid.filter((x) => !args.includes(x));
  addHistory(ctx, 'unavoid', args.join(' '));
  return 0;
}

function unsetPublisherCmd(ctx, args) {
  if (needRoot(ctx, 'unset-publisher')) return 1;
  const pubs = ctx.state.os.pkg.publishers;
  if (!args.length) {
    ctx.err('pkg unset-publisher: at least one publisher name is required\n');
    return 2;
  }
  for (const n of args) {
    if (!pubs.some((p) => p.name === n)) {
      ctx.err(`pkg unset-publisher: unknown publisher '${n}'\n`);
      return 1;
    }
  }
  if (pubs.length === args.length) {
    ctx.err('pkg unset-publisher: 마지막 게시자는 제거할 수 없습니다\n');
    return 1;
  }
  ctx.state.os.pkg.publishers = pubs.filter((p) => !args.includes(p.name));
  addHistory(ctx, 'unset-publisher', args.join(' '));
  return 0;
}

async function revertCmd(ctx, args) {
  if (needRoot(ctx, 'revert')) return 1;
  const paths = args.filter((a) => !a.startsWith('-'));
  if (!paths.length) {
    ctx.err('pkg revert: at least one file path or --tagged tag is required\n');
    return 2;
  }
  const pk = ctx.state.os.pkg;
  for (const p of paths) {
    const abs = p.startsWith('/') ? p : `/${p}`;
    const owner = Object.entries(pk.repo).find(([n, r]) => pk.installed[n] && r.files.includes(abs));
    if (!owner) {
      ctx.err(`pkg revert: ${abs}: not part of any installed package\n`);
      return 1;
    }
    const code = await pkg(ctx, ['fix', owner[0]]);
    if (code !== 0) return code;
  }
  return 0;
}

const extra = {
  variant: variantCmd,
  facet: facetCmd,
  'change-variant': changeCmd('variant'),
  'change-facet': changeCmd('facet'),
  mediator: mediatorCmd,
  'set-mediator': setMediatorCmd,
  'unset-mediator': (ctx) => {
    ctx.err('pkg unset-mediator: 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  },
  property: propertyCmd,
  'set-property': setPropertyCmd,
  avoid: avoidCmd,
  unavoid: unavoidCmd,
  'unset-publisher': unsetPublisherCmd,
  revert: revertCmd,
  'rebuild-index': (ctx) => {
    ext(ctx);
    return needRoot(ctx, 'rebuild-index') ? 1 : 0;
  },
  'purge-history': (ctx) => {
    if (needRoot(ctx, 'purge-history')) return 1;
    ctx.state.os.pkg.history = [];
    return 0;
  },
};

export async function pkgFull(ctx, args) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-') && args[i] !== '--') i++;
  const sub = args[i];
  if (sub && Object.hasOwn(extra, sub)) return extra[sub](ctx, args.slice(i + 1));
  return pkg(ctx, args);
}
