// AIX Toolbox 의 rpm, dnf, yum. 설치 상태는 state.os.rpms 에 두고 /opt/freeware 아래 파일과 lslpp -L 에 반영한다.
import { pad, lpad, z2 } from './lib.js';
import { globToRegex, dateParts } from '../../commands/util.js';
import { REPOS, PROTECTED, nvr, nvra, cmpRpm, rpmFiles, placeRpmFiles, removeRpmFiles, sizeText } from './rpm-data.js';

const RULE = '='.repeat(80);
const SEP = '-'.repeat(80);

const repoName = (id) => REPOS.find((r) => r.id === id)?.name ?? id;
const dlKB = (r) => Math.max(1, Math.ceil(r.sizeKB * 0.4));

function stamp(ctx, d) {
  const x = dateParts(d, ctx.state.tz);
  const h = Number(x.hh);
  return `${x.wd} ${z2(x.day)} ${x.mon} ${x.year} ${z2(h % 12 || 12)}:${x.mm}:${x.ss} ${h < 12 ? 'AM' : 'PM'} ${ctx.profile.tzAbbr}`;
}

function agoText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${z2(Math.floor((s % 3600) / 60))}:${z2(s % 60)}`;
}

const best = (repo, name) => repo.filter((r) => r.name === name).sort((a, b) => cmpRpm(b, a))[0];
const installedOf = (o, name) => o.rpms.find((r) => r.name === name);

function table(sections) {
  const rows = sections.flatMap((s) => s.rows);
  const w1 = Math.max(8, ...rows.map((r) => r.name.length)) + 2;
  const w3 = Math.max(9, ...rows.map((r) => `${r.version}-${r.release}`.length)) + 2;
  const w4 = Math.max(10, ...rows.map((r) => r.repoLabel.length)) + 2;
  let t = `${RULE}\n ${pad('Package', w1)}${pad('Architecture', 15)}${pad('Version', w3)}${pad('Repository', w4)}${lpad('Size', 8)}\n${RULE}\n`;
  for (const s of sections) {
    if (!s.rows.length) continue;
    t += `${s.title}:\n`;
    for (const r of s.rows) t += ` ${pad(r.name, w1)}${pad(r.arch, 15)}${pad(`${r.version}-${r.release}`, w3)}${pad(r.repoLabel, w4)}${lpad(sizeText(r.sizeKB), 8)}\n`;
  }
  return t;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function counter(i, n, text) {
  const left = `  ${text}`;
  return left + lpad(`${i}/${n}`, Math.max(1, 80 - left.length));
}

function resolveInstall(o, names, out) {
  const installs = [];
  const upgrades = [];
  const deps = [];
  let missing = 0;
  const addDeps = (r) => {
    for (const d of r.requires) {
      const have = installedOf(o, d);
      const cand = best(o.rpmRepo, d);
      if (have || !cand) continue;
      if (deps.some((x) => x.name === d) || installs.some((x) => x.name === d)) continue;
      deps.push(cand);
      addDeps(cand);
    }
  };
  for (const n of names) {
    const cand = best(o.rpmRepo, n);
    if (!cand) {
      out.push(`No match for argument: ${n}\n`);
      missing++;
      continue;
    }
    const have = installedOf(o, n);
    if (have && cmpRpm(have, cand) >= 0) {
      out.push(`Package ${nvra(have)} is already installed.\n`);
      continue;
    }
    if (have) upgrades.push({ ...cand, old: have });
    else if (!installs.some((x) => x.name === n)) installs.push(cand);
    addDeps(cand);
  }
  return { installs, upgrades, deps, missing };
}

function removeSet(o, names, out) {
  const picks = [];
  for (const n of names) {
    const r = installedOf(o, n);
    if (!r) out.push(`No match for argument: ${n}\n`);
    else if (!picks.includes(r)) picks.push(r);
  }
  const dependents = [];
  const gone = new Set(picks.map((r) => r.name));
  for (let grew = true; grew; ) {
    grew = false;
    for (const r of o.rpms) {
      if (gone.has(r.name)) continue;
      if (r.requires.some((d) => gone.has(d))) {
        gone.add(r.name);
        dependents.push(r);
        grew = true;
      }
    }
  }
  return { picks, dependents };
}

async function confirm(ctx, yes) {
  if (yes) return true;
  const a = await ctx.ask('Is this ok [y/N]: ');
  return /^y(es)?$/i.test(String(a).trim());
}

function downloadLines(ctx, list) {
  ctx.out('Downloading Packages:\n');
  const total = list.reduce((a, r) => a + dlKB(r), 0);
  const line = (label, kb) => `${pad(label, 52)}${lpad('2.4 MB/s', 9)} | ${lpad(sizeText(kb), 7)}     00:00\n`;
  list.forEach((r, i) => ctx.out(line(list.length > 1 ? `(${i + 1}/${list.length}): ${nvra(r)}.rpm` : `${nvra(r)}.rpm`, dlKB(r))));
  if (list.length > 1) ctx.out(`${SEP}\n${line('Total', total)}`);
}

function checkLines(ctx) {
  ctx.out('Running transaction check\nTransaction check succeeded.\nRunning transaction test\nTransaction test succeeded.\nRunning transaction\n');
}

async function refreshMeta(ctx, quiet) {
  const o = ctx.state.os;
  const now = ctx.vfs.now();
  if (o.rpmMeta) {
    if (!quiet) ctx.out(`Last metadata expiration check: ${agoText(now - o.rpmMeta)} ago on ${stamp(ctx, o.rpmMeta)}.\n`);
    return;
  }
  const kb = [2410, 118, 960];
  REPOS.forEach((r, i) => ctx.out(`${pad(r.name, 52)}${lpad('3.1 MB/s', 9)} | ${lpad(sizeText(kb[i]), 7)}     00:00\n`));
  o.rpmMeta = now;
}

function needRoot(ctx) {
  if (ctx.state.user === 'root') return false;
  ctx.err('Error: This command has to be run with superuser privileges (under the root user on most systems).\n');
  return true;
}

async function runInstallLike(ctx, args, yes, upgradeAll) {
  const o = ctx.state.os;
  const notes = [];
  let sel;
  if (upgradeAll && !args.length) {
    const ups = o.rpms.map((r) => ({ cur: r, cand: best(o.rpmRepo, r.name) })).filter((x) => x.cand && cmpRpm(x.cand, x.cur) > 0);
    sel = { installs: [], upgrades: ups.map((x) => ({ ...x.cand, old: x.cur })), deps: [], missing: 0 };
  } else if (upgradeAll) {
    const names = [];
    let missing = 0;
    for (const n of args) {
      if (!installedOf(o, n)) {
        notes.push(`No match for argument: ${n}\n`);
        missing++;
      } else names.push(n);
    }
    const ups = names.map((n) => ({ cur: installedOf(o, n), cand: best(o.rpmRepo, n) })).filter((x) => x.cand && cmpRpm(x.cand, x.cur) > 0);
    sel = { installs: [], upgrades: ups.map((x) => ({ ...x.cand, old: x.cur })), deps: [], missing };
  } else {
    sel = resolveInstall(o, args, notes);
  }
  ctx.out(notes.join(''));
  const { installs, upgrades, deps } = sel;
  const all = [...installs, ...deps, ...upgrades];
  if (!all.length) {
    if (sel.missing && !upgradeAll) {
      ctx.err(`Error: Unable to find a match: ${args.filter((n) => !best(o.rpmRepo, n)).join(' ')}\n`);
      return 1;
    }
    if (sel.missing) {
      ctx.err('Error: No packages marked for upgrade.\n');
      return 1;
    }
    ctx.out('Dependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  const label = (r) => ({ ...r, repoLabel: r.repo });
  ctx.out('Dependencies resolved.\n');
  ctx.out(table([
    { title: 'Installing', rows: installs.map(label) },
    { title: 'Upgrading', rows: upgrades.map(label) },
    { title: 'Installing dependencies', rows: deps.map(label) },
  ]));
  const cnt = [];
  if (installs.length + deps.length) cnt.push(`Install  ${plural(installs.length + deps.length, 'Package')}`);
  if (upgrades.length) cnt.push(`Upgrade  ${plural(upgrades.length, 'Package')}`);
  ctx.out(`\nTransaction Summary\n${RULE}\n${cnt.join('\n')}\n\n`);
  ctx.out(`Total download size: ${sizeText(all.reduce((a, r) => a + dlKB(r), 0))}\nInstalled size: ${sizeText(all.reduce((a, r) => a + r.sizeKB, 0))}\n`);
  if (!(await confirm(ctx, yes))) {
    ctx.out('Operation aborted.\n');
    return 1;
  }
  downloadLines(ctx, all);
  checkLines(ctx);
  const steps = [];
  for (const r of [...installs, ...deps]) steps.push({ kind: 'Installing', r });
  for (const r of upgrades) {
    steps.push({ kind: 'Upgrading', r });
    steps.push({ kind: 'Cleanup', r: r.old });
  }
  const n = steps.length;
  ctx.out(`${counter(1, 1, `${pad('Preparing', 16)} :`)}\n`);
  steps.forEach((s, i) => ctx.out(`${counter(i + 1, n, `${pad(s.kind, 16)} : ${nvra(s.r)}`)}\n`));
  const now = ctx.vfs.now();
  for (const r of upgrades) {
    removeRpmFiles(ctx.vfs, r.old);
    o.rpms.splice(o.rpms.indexOf(r.old), 1);
  }
  for (const r of [...installs, ...deps, ...upgrades]) {
    const rec = { name: r.name, version: r.version, release: r.release, arch: r.arch, repo: r.repo, sizeKB: r.sizeKB, summary: r.summary, requires: r.requires, kind: r.kind, installed: now, from: r.repo };
    o.rpms.push(rec);
    placeRpmFiles(ctx.vfs, rec);
  }
  const ver = [];
  for (const r of [...installs, ...deps, ...upgrades]) ver.push(r);
  for (const r of upgrades) ver.push(r.old);
  ver.forEach((r, i) => ctx.out(`${counter(i + 1, ver.length, `${pad('Verifying', 16)} : ${nvra(r)}`)}\n`));
  if (installs.length + deps.length) ctx.out(`\nInstalled:\n${[...installs, ...deps].map((r) => `  ${nvra(r)}\n`).join('')}`);
  if (upgrades.length) ctx.out(`\nUpgraded:\n${upgrades.map((r) => `  ${nvra(r)}\n`).join('')}`);
  ctx.out('\nComplete!\n');
  return 0;
}

async function runRemove(ctx, args, yes) {
  const o = ctx.state.os;
  const notes = [];
  const { picks, dependents } = removeSet(o, args, notes);
  ctx.out(notes.join(''));
  if (!picks.length) {
    ctx.err('Error: No packages marked for removal.\n');
    return 1;
  }
  const prot = [...picks, ...dependents].filter((r) => PROTECTED.includes(r.name));
  if (prot.length) {
    ctx.err(`Error: The operation would result in removing the following protected packages: ${prot.map((r) => r.name).join(', ')}\n`);
    return 1;
  }
  const label = (r) => ({ ...r, repoLabel: '@' + (r.from ?? 'System') });
  ctx.out('Dependencies resolved.\n');
  ctx.out(table([{ title: 'Removing', rows: picks.map(label) }, { title: 'Removing dependent packages', rows: dependents.map(label) }]));
  const all = [...picks, ...dependents];
  ctx.out(`\nTransaction Summary\n${RULE}\nRemove  ${plural(all.length, 'Package')}\n\nFreed space: ${sizeText(all.reduce((a, r) => a + r.sizeKB, 0))}\n`);
  if (!(await confirm(ctx, yes))) {
    ctx.out('Operation aborted.\n');
    return 1;
  }
  checkLines(ctx);
  const order = [...dependents, ...picks];
  ctx.out(`${counter(1, 1, `${pad('Preparing', 16)} :`)}\n`);
  order.forEach((r, i) => ctx.out(`${counter(i + 1, order.length, `${pad('Erasing', 16)} : ${nvra(r)}`)}\n`));
  for (const r of order) {
    removeRpmFiles(ctx.vfs, r);
    o.rpms.splice(o.rpms.indexOf(r), 1);
  }
  order.forEach((r, i) => ctx.out(`${counter(i + 1, order.length, `${pad('Verifying', 16)} : ${nvra(r)}`)}\n`));
  ctx.out(`\nRemoved:\n${order.map((r) => `  ${nvra(r)}\n`).join('')}\nComplete!\n`);
  return 0;
}

function listRows(ctx, title, recs, repoOf) {
  if (!recs.length) return;
  const w = Math.max(...recs.map((r) => `${r.name}.${r.arch}`.length)) + 2;
  const wv = Math.max(...recs.map((r) => `${r.version}-${r.release}`.length)) + 2;
  ctx.out(`${title}\n`);
  for (const r of recs.sort((a, b) => (a.name < b.name ? -1 : 1))) ctx.out(`${pad(`${r.name}.${r.arch}`, Math.max(w, 24))}${pad(`${r.version}-${r.release}`, Math.max(wv, 14))}${repoOf(r)}\n`);
}

function makeDnf(name) {
  return async function dnfCmd(ctx, args) {
    const o = ctx.state.os;
    let yes = false;
    let quiet = false;
    const rest = [];
    for (const a of args) {
      if (a === '-y' || a === '--assumeyes') yes = true;
      else if (a === '-q' || a === '--quiet') quiet = true;
      else if (a === '--nogpgcheck' || a === '-C' || a === '--cacheonly') continue;
      else if (a.startsWith('-')) {
        ctx.err(`${name}: ${a} 옵션은 지원하지 않습니다 (-y, -q, --nogpgcheck 만 가능)\n`);
        return 2;
      } else rest.push(a);
    }
    const sub = rest.shift();
    if (!sub) {
      ctx.err(`usage: ${name} [options] COMMAND\n\nList of Main Commands:\n\ncheck-update\nclean\ninfo\ninstall\nlist\nmakecache\nremove\nrepolist\nsearch\nupdate\n`);
      return 1;
    }
    const writes = ['install', 'update', 'upgrade', 'remove', 'erase', 'clean', 'makecache'];
    if (writes.includes(sub) && needRoot(ctx)) return 1;
    switch (sub) {
      case 'clean':
        if (rest[0] !== 'all' && rest[0] !== 'metadata') {
          ctx.err(`${name}: clean 은 all 이나 metadata 만 지원합니다\n`);
          return 2;
        }
        o.rpmMeta = null;
        ctx.out('14 files removed\n');
        return 0;
      case 'makecache':
        o.rpmMeta = null;
        await refreshMeta(ctx, true);
        ctx.out('Metadata cache created.\n');
        return 0;
      case 'repolist':
        await refreshMeta(ctx, quiet);
        ctx.out(`${pad('repo id', 24)}repo name\n${REPOS.map((r) => `${pad(r.id, 24)}${r.name}\n`).join('')}`);
        return 0;
      case 'install':
        if (!rest.length) {
          ctx.err(`Error: Need a package name for ${sub}\n`);
          return 1;
        }
        await refreshMeta(ctx, quiet);
        return runInstallLike(ctx, rest, yes, false);
      case 'update':
      case 'upgrade':
        await refreshMeta(ctx, quiet);
        return runInstallLike(ctx, rest, yes, true);
      case 'remove':
      case 'erase':
        if (!rest.length) {
          ctx.err(`Error: Need a package name for ${sub}\n`);
          return 1;
        }
        await refreshMeta(ctx, quiet);
        return runRemove(ctx, rest, yes);
      case 'check-update': {
        await refreshMeta(ctx, quiet);
        const ups = o.rpms.map((r) => best(o.rpmRepo, r.name)).filter((c, i) => c && cmpRpm(c, o.rpms[i]) > 0);
        if (!ups.length) return 0;
        const w = Math.max(...ups.map((r) => `${r.name}.${r.arch}`.length)) + 2;
        ctx.out('\n');
        for (const r of ups.sort((a, b) => (a.name < b.name ? -1 : 1))) ctx.out(`${pad(`${r.name}.${r.arch}`, Math.max(w, 24))}${pad(`${r.version}-${r.release}`, 14)}${r.repo}\n`);
        return 100;
      }
      case 'list': {
        await refreshMeta(ctx, quiet);
        const kind = ['installed', 'available', 'updates', 'upgrades', 'all'].includes(rest[0]) ? rest.shift() : 'all';
        const re = rest.length ? rest.map((n) => globToRegex(n)) : null;
        const hit = (r) => !re || re.some((x) => x.test(r.name));
        const inst = o.rpms.filter(hit);
        const avail = o.rpmRepo.filter((r) => hit(r) && (!installedOf(o, r.name) || cmpRpm(r, installedOf(o, r.name)) > 0));
        if (kind === 'installed' || kind === 'all') listRows(ctx, 'Installed Packages', [...inst], (r) => `@${r.from ?? 'System'}`);
        if (kind === 'available' || kind === 'all') listRows(ctx, 'Available Packages', [...avail], (r) => r.repo);
        if (kind === 'updates' || kind === 'upgrades') listRows(ctx, 'Available Upgrades', avail.filter((r) => installedOf(o, r.name)), (r) => r.repo);
        if (!inst.length && !avail.length && re) {
          ctx.err('Error: No matching Packages to list\n');
          return 1;
        }
        return 0;
      }
      case 'info': {
        if (!rest.length) {
          ctx.err(`Error: Need a package name for ${sub}\n`);
          return 1;
        }
        await refreshMeta(ctx, quiet);
        let status = 0;
        const block = (r, src) => `Name         : ${r.name}\nVersion      : ${r.version}\nRelease      : ${r.release}\nArchitecture : ${r.arch}\nSize         : ${sizeText(r.sizeKB)}\nSource       : ${r.name}-${r.version}-${r.release}.src.rpm\nRepository   : ${src}\nSummary      : ${r.summary}\n`;
        for (const n of rest) {
          const have = installedOf(o, n);
          const cand = best(o.rpmRepo, n);
          if (!have && !cand) {
            ctx.err(`Error: No matching Packages to list\n`);
            status = 1;
            continue;
          }
          if (have) ctx.out(`Installed Packages\n${block(have, `@${have.from ?? 'System'}`)}\n`);
          if (cand && (!have || cmpRpm(cand, have) > 0)) ctx.out(`Available Packages\n${block(cand, cand.repo)}\n`);
        }
        return status;
      }
      case 'search': {
        if (!rest.length) {
          ctx.err('Error: Need a keyword for search\n');
          return 1;
        }
        await refreshMeta(ctx, quiet);
        const pool = [...o.rpmRepo, ...o.rpms.filter((r) => !o.rpmRepo.some((x) => x.name === r.name))];
        const byName = pool.filter((r) => rest.every((k) => r.name.toLowerCase().includes(k.toLowerCase())));
        const bySum = pool.filter((r) => !byName.includes(r) && rest.every((k) => r.summary.toLowerCase().includes(k.toLowerCase())));
        if (!byName.length && !bySum.length) {
          ctx.out(`No matches found.\n`);
          return 0;
        }
        const show = (title, list) => {
          if (!list.length) return;
          ctx.out(`${'='.repeat(20)} ${title}: ${rest.join(' ')} ${'='.repeat(20)}\n`);
          for (const r of list.sort((a, b) => (a.name < b.name ? -1 : 1))) ctx.out(`${r.name}.${r.arch} : ${r.summary}\n`);
        };
        show('Name Matched', byName);
        show('Summary Matched', bySum);
        return 0;
      }
      default:
        ctx.err(`No such command: ${sub}. Please use /opt/freeware/bin/dnf --help\n`);
        return 1;
    }
  };
}

export const dnf = makeDnf('dnf');
export const yum = makeDnf('yum');

// ---- rpm ----

const FILE_RE = /^(.+)-([^-]+)-([^-]+)\.(ppc|noarch)\.rpm$/;

function bar(label) {
  return `${pad(label, 38)}${'#'.repeat(33)} [100%]\n`;
}

export function rpm(ctx, args) {
  const o = ctx.state.os;
  const joined = args.join(' ');
  if (joined === '--version') {
    ctx.out('RPM version 4.18.1\n');
    return 0;
  }
  const flagArgs = args.filter((a) => a.startsWith('-'));
  const operands = args.filter((a) => !a.startsWith('-'));
  const letters = flagArgs.filter((a) => !a.startsWith('--')).join('').replace(/-/g, '');
  const long = flagArgs.filter((a) => a.startsWith('--'));
  const nodeps = long.includes('--nodeps');
  const has = (c) => letters.includes(c);
  if (has('q')) {
    const query = (r) => nvr(r);
    if (has('a')) {
      for (const r of [...o.rpms].sort((a, b) => (a.name < b.name ? -1 : 1))) ctx.out(`${query(r)}\n`);
      return 0;
    }
    if (has('f')) {
      let status = 0;
      for (const f of operands) {
        const owner = o.rpms.find((r) => rpmFiles(r).includes(ctx.vfs.abs(f, ctx.state.cwd)));
        if (owner) ctx.out(`${query(owner)}\n`);
        else {
          ctx.out(`file ${f} is not owned by any package\n`);
          status = 1;
        }
      }
      return status;
    }
    if (!operands.length) {
      ctx.err('rpm: no arguments given for query\n');
      return 1;
    }
    let status = 0;
    for (const n of operands) {
      const r = o.rpms.find((x) => x.name === n || nvr(x) === n);
      if (!r) {
        ctx.out(`package ${n} is not installed\n`);
        status = 1;
      } else if (has('i')) {
        const d = dateParts(r.installed, ctx.state.tz);
        ctx.out(`Name        : ${r.name}\nVersion     : ${r.version}\nRelease     : ${r.release}\nArchitecture: ${r.arch}\nInstall Date: ${d.wd} ${d.mon} ${z2(d.day)} ${d.hh}:${d.mm}:${d.ss} ${d.year}\nSize        : ${r.sizeKB * 1024}\nSummary     : ${r.summary}\n`);
      } else if (has('l')) {
        const f = rpmFiles(r);
        ctx.out(f.length ? f.join('\n') + '\n' : '(contains no files)\n');
      } else if (has('R')) {
        ctx.out(r.requires.length ? r.requires.join('\n') + '\n' : 'rpmlib(CompressedFileNames)\n');
      } else ctx.out(`${query(r)}\n`);
    }
    return status;
  }
  if (has('e')) {
    if (ctx.state.user !== 'root') {
      ctx.err('error: can\'t create transaction lock on /var/opt/freeware/lib/rpm/.rpm.lock (Permission denied)\n');
      return 1;
    }
    if (!operands.length) {
      ctx.err('error: no packages given for erase\n');
      return 1;
    }
    for (const n of operands) {
      if (!o.rpms.some((x) => x.name === n || nvr(x) === n)) {
        ctx.err(`error: package ${n} is not installed\n`);
        return 1;
      }
    }
    const picks = operands.map((n) => o.rpms.find((x) => x.name === n || nvr(x) === n));
    if (!nodeps) {
      const lines = [];
      for (const r of o.rpms) {
        if (picks.includes(r)) continue;
        for (const d of r.requires) if (picks.some((p) => p.name === d)) lines.push(`\t${d} is needed by (installed) ${nvra(r)}\n`);
      }
      if (lines.length) {
        ctx.err(`error: Failed dependencies:\n${lines.join('')}`);
        return 1;
      }
    }
    for (const r of picks) {
      removeRpmFiles(ctx.vfs, r);
      o.rpms.splice(o.rpms.indexOf(r), 1);
    }
    return 0;
  }
  if (has('i') || has('U') || has('F')) {
    if (ctx.state.user !== 'root') {
      ctx.err('error: can\'t create transaction lock on /var/opt/freeware/lib/rpm/.rpm.lock (Permission denied)\n');
      return 1;
    }
    if (!operands.length) {
      ctx.err('error: no packages given for install\n');
      return 1;
    }
    const todo = [];
    for (const f of operands) {
      const m = FILE_RE.exec(f.split('/').pop());
      const node = ctx.vfs.stat(f, ctx.state.cwd);
      if (!node || node.type !== 'f') {
        ctx.err(`error: open of ${f} failed: No such file or directory\n`);
        continue;
      }
      if (!m) {
        ctx.err(`error: ${f}: not an rpm package (or package manifest)\n`);
        return 1;
      }
      const [, name, version, release, arch] = m;
      const known = o.rpmRepo.find((r) => r.name === name && r.version === version && r.release === release);
      const meta = known ?? o.rpmRepo.find((r) => r.name === name) ?? { requires: [], sizeKB: 100, summary: name, kind: 'bin', repo: 'System' };
      todo.push({ name, version, release, arch, repo: meta.repo, sizeKB: meta.sizeKB, summary: meta.summary, requires: meta.requires, kind: meta.kind });
    }
    if (!todo.length) return 1;
    if (!nodeps) {
      const lines = [];
      for (const r of todo) for (const d of r.requires) if (!installedOf(o, d) && !todo.some((x) => x.name === d)) lines.push(`\t${d} is needed by ${nvra(r)}\n`);
      if (lines.length) {
        ctx.err(`error: Failed dependencies:\n${lines.join('')}`);
        return 1;
      }
    }
    ctx.out(bar('Preparing...'));
    const fresh = [];
    for (const r of todo) {
      const have = installedOf(o, r.name);
      if (have && cmpRpm(have, r) === 0) {
        ctx.err(`\tpackage ${nvra(have)} is already installed\n`);
        continue;
      }
      if (have && cmpRpm(have, r) > 0 && !long.includes('--oldpackage')) {
        ctx.err(`\tpackage ${nvra(r)} (which is newer than ${nvra(have)}) is already installed\n`);
        continue;
      }
      if (have && !has('U') && !has('F')) {
        ctx.err(`\tpackage ${nvra(have)} is already installed\n`);
        continue;
      }
      if (!have && has('F')) continue;
      fresh.push({ r, have });
    }
    if (fresh.length) ctx.out('Updating / installing...\n');
    fresh.forEach(({ r, have }, i) => {
      ctx.out(bar(`${lpad(i + 1, 4)}:${nvr(r)}`));
      if (have) {
        removeRpmFiles(ctx.vfs, have);
        o.rpms.splice(o.rpms.indexOf(have), 1);
      }
      const rec = { ...r, installed: ctx.vfs.now(), from: undefined };
      o.rpms.push(rec);
      placeRpmFiles(ctx.vfs, rec);
    });
    return 0;
  }
  ctx.err('rpm: 이 옵션 조합은 지원하지 않습니다 (-q, -qa, -qi, -ql, -qf, -qR, -i/-U/-F, -e, --version)\n');
  return 2;
}
