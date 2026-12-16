import { categories as baseCategories } from '../catalog.js';
import { buildExt, makeSpec } from './gen.js';
import { existing } from './existing.js';
import { groups } from './groups.js';

const base = new Map(baseCategories.flatMap((c) => c.commands.map((e) => [e[0], e])));
const built = buildExt(groups, new Set(base.keys()));

const old = Object.entries(existing).map(([name, { out = {}, extra = {} }]) => {
  const e = base.get(name);
  if (!e) throw new Error(`기존 카탈로그에 없는 명령: ${name}`);
  return makeSpec(name, e[1], e[2], e[3], e[4].map(([line, d]) => [line, d, out[line]]), extra);
});

export const extCategories = built.categories;
export const extSpecs = [...old, ...built.specs];
