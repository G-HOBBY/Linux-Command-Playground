import { REPO_PACKAGES } from '../data.js';
import { nevra, evr, installedList, planInstall, planRemove, installRecord, removeRecord, pushHistory, reinstallRecord, repoEnabled } from '../ops.js';
import { strftime, pad, padL, ago, isRoot, pause } from '../lib.js';
import { globToRegex } from '../../../commands/util.js';

const kfmt = (kb) => {
  if (kb < 1000) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} k`;
  const m = kb / 1000;
  return `${m < 10 ? m.toFixed(1) : Math.round(m)} M`;
};
const bytesFmt = (kb) => (kb < 1000 ? `${Math.round(kb)} kB` : `${(kb / 1000).toFixed(kb < 10000 ? 1 : 0)} MB`);

function metaLine(ctx) {
  const { state, vfs } = ctx;
  const t = vfs.now();
  const d = Math.max(0, Math.floor((t - state.os.metaCheck) / 1000));
  const hms = `${Math.floor(d / 3600)}:${String(Math.floor((d % 3600) / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`;
  return `Last metadata expiration check: ${hms} ago on ${strftime(state.os.metaCheck, state, '%a %d %b %Y %I:%M:%S %p %Z')}.\n`;
}

function center(text, width = 80, ch = '=') {
  const s = ` ${text} `;
  const left = Math.floor((width - s.length) / 2);
  return ch.repeat(Math.max(0, left)) + s + ch.repeat(Math.max(0, width - s.length - left));
}

function columns(items, width = 80) {
  if (!items.length) return '';
  const w = Math.max(...items.map((i) => i.length)) + 2;
  const n = Math.max(1, Math.floor((width - 2) / w));
  const rows = Math.ceil(items.length / n);
  let out = '';
  for (let r = 0; r < rows; r++) {
    let line = ' ';
    for (let c = 0; c < n; c++) {
      const it = items[c * rows + r];
      if (it) line += ' ' + (c === n - 1 || !items[(c + 1) * rows + r] ? it : it.padEnd(w - 1));
    }
    out += line.trimEnd() + '\n';
  }
  return out;
}

function txTable(sections) {
  const rows = sections.flatMap((s) => s.rows);
  const nw = Math.max(7, ...rows.map((r) => r.name.length));
  const vw = Math.max(7, ...rows.map((r) => r.ver.length));
  const rw = Math.max(10, ...rows.map((r) => r.repo.length));
  const line = '='.repeat(80);
  const hdr = ` ${pad('Package', nw)}  ${pad('Architecture', 12)}  ${pad('Version', vw)}  ${pad('Repository', rw)}  ${padL('Size', 6)}`;
  let out = `${line}\n${hdr.length > 80 ? hdr : hdr}\n${line}\n`;
  for (const s of sections) {
    if (!s.rows.length) continue;
    out += `${s.title}\n`;
    for (const r of s.rows) out += ` ${pad(r.name, nw)}  ${pad(r.arch, 12)}  ${pad(r.ver, vw)}  ${pad(r.repo, rw)}  ${padL(r.size, 6)}\n`;
  }
  return out;
}

function parseDnf(args) {
  const o = { yes: false, quiet: false, assumeNo: false, enable: [], disable: [], rest: [], cmd: null, force: false, argv: [...args] };
  for (const a of args) {
    if (a === '-y' || a === '--assumeyes') o.yes = true;
    else if (a === '-q' || a === '--quiet') o.quiet = true;
    else if (a === '--assumeno') o.assumeNo = true;
    else if (a.startsWith('--enablerepo=')) o.enable.push(a.slice(13));
    else if (a.startsWith('--disablerepo=')) o.disable.push(a.slice(14));
    else if (['--nogpgcheck', '-C', '--cacheonly', '-v', '--best', '--allowerasing', '--skip-broken', '--refresh'].includes(a)) o.force = o.force || a === '--refresh';
    else if (a.startsWith('-') && o.cmd === null && !o.cmd) o.badOpt = o.badOpt ?? a;
    else if (o.cmd === null) o.cmd = a;
    else o.rest.push(a);
  }
  return o;
}

const SPEED = ['1.1 MB/s', '2.4 MB/s', '812 kB/s', '1.7 MB/s', '3.2 MB/s'];

// 저장소 메타데이터 내려받기 줄의 크기와 속도(가안)
const REPO_DL = {
  baseos: ['2.3 MB', '3.9 MB/s'],
  appstream: ['8.3 MB', '4.6 MB/s'],
  extras: ['16 kB', '61 kB/s'],
  crb: ['2.4 MB', '3.1 MB/s'],
  devel: ['1.1 MB', '2.8 MB/s'],
  plus: ['285 kB', '1.2 MB/s'],
  epel: ['20 MB', '7.2 MB/s'],
};
const KEYS = {
  epel: { id: '0x3228467C', user: 'Fedora (epel9) <epel@fedoraproject.org>', fp: 'FF8A D134 4597 106E CE81 3B91 8A38 72BF 3228 467C', from: '/etc/pki/rpm-gpg/RPM-GPG-KEY-EPEL-9' },
};

const REPO_ORDER = ['baseos', 'appstream', 'crb', 'devel', 'extras', 'plus', 'epel'];
const dlLine = (name, speed, size) => `${pad(name, 50)}${padL(speed, 10)} | ${padL(size, 7)}     00:00\n`;

function metaRepos(os) {
  const enabled = REPO_ORDER.filter((id) => os.repos[id]?.enabled);
  if (!os.metaRepos) os.metaRepos = enabled;
  os.metaRepos = os.metaRepos.filter((id) => enabled.includes(id));
  return enabled;
}

// 메타데이터가 비었거나(clean) 48시간이 지났거나 새로 켠 저장소면 내려받는 줄을 낸다.
async function refresh(ctx, o, force = false) {
  const { state, vfs } = ctx;
  const os = state.os;
  const enabled = metaRepos(os);
  if (force || o.force || vfs.now() - os.metaCheck > 48 * 3600 * 1000) os.metaRepos = [];
  const need = enabled.filter((id) => !os.metaRepos.includes(id));
  for (const id of need) {
    const [size, speed] = REPO_DL[id] ?? ['1.0 MB', '1.5 MB/s'];
    if (!o.quiet) ctx.out(dlLine(os.repos[id].name, speed, size));
    await pause(250);
    os.metaRepos.push(id);
  }
  if (need.length) os.metaCheck = new Date(vfs.now().getTime() - 1000);
}

async function prelude(ctx, o) {
  await refresh(ctx, o);
  if (!o.quiet) ctx.out(metaLine(ctx));
}

async function confirm(ctx, o, text) {
  ctx.out(text);
  if (o.assumeNo) {
    ctx.out('Operation aborted.\n');
    return false;
  }
  if (o.yes) return true;
  const a = await ctx.ask('Is this ok [y/N]: ');
  if (/^y(es)?$/i.test(a.trim())) return true;
  ctx.out('Operation aborted.\n');
  return false;
}

// 처음 쓰는 서명 키는 가져올지 묻는다. 거절하면 트랜잭션은 시작하지 않는다.
async function importKeys(ctx, o, repos) {
  const os = ctx.state.os;
  os.gpgKeys ??= [];
  for (const id of new Set(repos)) {
    const k = KEYS[id];
    if (!k || os.gpgKeys.includes(id)) continue;
    ctx.out(dlLine(os.repos[id].name, '1.6 MB/s', '1.6 kB'));
    ctx.out(`Importing GPG key ${k.id}:\n Userid     : "${k.user}"\n Fingerprint: ${k.fp}\n From       : ${k.from}\n`);
    if (!o.yes) {
      const a = o.assumeNo ? 'n' : await ctx.ask('Is this ok [y/N]: ');
      if (!/^y(es)?$/i.test(a.trim())) {
        ctx.err('Key import failed (code 2)\nError: GPG check FAILED\n');
        return false;
      }
    }
    ctx.out('Key imported successfully\n');
    os.gpgKeys.push(id);
  }
  return true;
}

async function download(ctx, rows) {
  ctx.out('Downloading Packages:\n');
  const fw = Math.max(...rows.map((r) => r.file.length));
  const n = rows.length;
  let total = 0;
  for (const [k, r] of rows.entries()) {
    total += r.kb;
    const label = n > 1 ? `(${k + 1}/${n}): ${pad(r.file, fw)}` : pad(r.file, fw);
    ctx.out(`${label} ${padL(SPEED[k % SPEED.length], 8)} | ${padL(kfmt(r.kb).replace(' k', ' kB').replace(' M', ' MB'), 7)}     00:00\n`);
    await pause(150);
  }
  ctx.out(`${'-'.repeat(80)}\nTotal${' '.repeat(Math.max(1, fw - 3))}${padL('2.3 MB/s', 8)} | ${padL(bytesFmt(total), 7)}     00:01\n`);
}

const TXCHECK = 'Running transaction check\nTransaction check succeeded.\nRunning transaction test\nTransaction test succeeded.\nRunning transaction\n';

async function step(ctx, label, nv, k, n) {
  ctx.out(`  ${pad(label, 16)} : ${pad(nv, 55)}${k}/${n} \n`);
  await pause(60);
}

// 교체형 트랜잭션(Upgrading, Reinstalling, Downgrading)의 단계 출력. apply(k)는 k번째 패키지의 상태를 바꾼다.
async function swapTx(ctx, label, newNames, oldNames, apply) {
  const n = newNames.length;
  ctx.out(TXCHECK);
  ctx.out(`  Preparing        :${' '.repeat(57)}1/1 \n`);
  for (let k = 0; k < n; k++) {
    apply(k);
    await step(ctx, label, newNames[k], k + 1, n * 2);
  }
  for (let k = 0; k < n; k++) await step(ctx, 'Cleanup', oldNames[k], n + k + 1, n * 2);
  for (let k = 0; k < n; k++) await step(ctx, 'Verifying', newNames[k], k + 1, n * 2);
  for (let k = 0; k < n; k++) await step(ctx, 'Verifying', oldNames[k], n + k + 1, n * 2);
}

function record(ctx, o, label, action, altered, tx) {
  pushHistory(ctx.state, ctx.vfs, label ?? o.argv.join(' '), action, altered, { ...tx, argv: o.argv });
}

const plural = (n) => `${n} Package${n > 1 ? 's' : ''}`;
const stripArch = (raw) => raw.replace(/\.(x86_64|noarch)$/, '');
const dlKB = (n) => 120 + n.length * 40;

async function install(ctx, o, label) {
  const { state, vfs } = ctx;
  const names = o.rest;
  if (!names.length) {
    ctx.err('Error: Need a package name or a file path\n');
    return 1;
  }
  const plan = planInstall(state, names, o.enable);
  await prelude(ctx, o);
  for (const p of plan.already) ctx.out(`Package ${nevra(p)} is already installed.\n`);
  for (const m of plan.missing) ctx.err(`No match for argument: ${m}\n`);
  if (plan.missing.length) {
    ctx.err(`Error: Unable to find a match: ${plan.missing.join(' ')}\n`);
    return 1;
  }
  if (!plan.install.length) {
    ctx.out('Dependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  const items = plan.install;
  const toRow = (i) => ({ name: i.def.name, arch: i.def.arch, ver: evr(i.def), repo: i.def.repo, size: kfmt(i.def.dl) });
  const sections = [
    { title: 'Installing:', rows: items.filter((i) => i.reason === 'user').map(toRow) },
    { title: 'Installing dependencies:', rows: items.filter((i) => i.reason === 'dep').map(toRow) },
  ];
  const total = items.reduce((a, i) => a + i.def.dl, 0);
  const inst = items.reduce((a, i) => a + i.def.inst, 0);
  const text = 'Dependencies resolved.\n' + txTable(sections) + `\nTransaction Summary\n${'='.repeat(80)}\nInstall  ${plural(items.length)}\n\nTotal download size: ${kfmt(total)}\nInstalled size: ${kfmt(inst)}\n`;
  if (!(await confirm(ctx, o, text))) return 1;
  await download(ctx, items.map((i) => ({ file: `${nevra(i.def)}.rpm`, kb: i.def.dl })));
  if (!(await importKeys(ctx, o, items.map((i) => i.def.repo)))) return 1;
  ctx.out(TXCHECK);
  const n = items.length;
  ctx.out(`  Preparing        :${' '.repeat(57)}1/1 \n`);
  const order = [...items].sort((a, b) => (a.reason === b.reason ? 0 : a.reason === 'dep' ? -1 : 1));
  for (const [k, i] of order.entries()) {
    installRecord(state, vfs, i.def, i.reason);
    await step(ctx, 'Installing', nevra(i.def), k + 1, n);
  }
  for (const i of order.filter((x) => x.def.svc || x.def.users)) await step(ctx, 'Running scriptlet', nevra(i.def), n, n);
  for (const [k, i] of order.entries()) await step(ctx, 'Verifying', nevra(i.def), k + 1, n);
  ctx.out('\nInstalled:\n' + columns(order.map((i) => nevra(i.def))) + '\nComplete!\n');
  record(ctx, o, label, 'Install', n, { installed: order.map((i) => i.def.name) });
  return 0;
}

async function reinstall(ctx, o, label) {
  const { state, vfs } = ctx;
  const os = state.os;
  if (!o.rest.length) {
    ctx.err('Error: Need a package name or a file path\n');
    return 1;
  }
  await prelude(ctx, o);
  const items = [];
  const missing = [];
  for (const raw of o.rest) {
    const p = os.packages[stripArch(raw)];
    if (!p) {
      ctx.err(`No match for argument: ${raw}\n`);
      missing.push(raw);
    } else if (!repoEnabled(state, p.repo)) ctx.out(`Installed package ${nevra(p)} not available.\n`);
    else items.push(p);
  }
  if (!items.length) {
    ctx.err(missing.length ? `Error: Unable to find a match: ${missing.join(' ')}\n` : 'Error: No packages marked for reinstall.\n');
    return 1;
  }
  const kb = (p) => p.dl ?? Math.max(20, Math.round(p.size * 0.35));
  const rows = items.map((p) => ({ name: p.name, arch: p.arch, ver: evr(p), repo: p.repo, size: kfmt(kb(p)) }));
  const total = items.reduce((a, p) => a + kb(p), 0);
  const inst = items.reduce((a, p) => a + p.size, 0);
  const text = `Dependencies resolved.\n${txTable([{ title: 'Reinstalling:', rows }])}\nTransaction Summary\n${'='.repeat(80)}\nReinstall  ${plural(items.length)}\n\nTotal download size: ${kfmt(total)}\nInstalled size: ${kfmt(inst)}\n`;
  if (!(await confirm(ctx, o, text))) return 1;
  await download(ctx, items.map((p) => ({ file: `${nevra(p)}.rpm`, kb: kb(p) })));
  const names = items.map(nevra);
  await swapTx(ctx, 'Reinstalling', names, names, (k) => reinstallRecord(state, vfs, items[k]));
  ctx.out('\nReinstalled:\n' + columns(names) + '\nComplete!\n');
  record(ctx, o, label, 'Reinstall', items.length, { reinstalled: items.map((p) => p.name) });
  return 0;
}

async function performRemove(ctx, o, plan, label) {
  const { state } = ctx;
  const row = (n) => {
    const p = state.os.packages[n];
    return { name: p.name, arch: p.arch, ver: evr(p), repo: `@${p.repo}`, size: kfmt(p.size) };
  };
  const sections = [
    { title: 'Removing:', rows: plan.targets.map(row) },
    { title: 'Removing dependent packages:', rows: plan.dependents.map(row) },
    { title: 'Removing unused dependencies:', rows: plan.unused.map(row) },
  ];
  const all = [...plan.targets, ...plan.dependents, ...plan.unused];
  const freed = all.reduce((a, n) => a + state.os.packages[n].size, 0);
  const text = `Dependencies resolved.\n${txTable(sections)}\nTransaction Summary\n${'='.repeat(80)}\nRemove  ${plural(all.length)}\n\nFreed space: ${kfmt(freed)}\n`;
  if (!(await confirm(ctx, o, text))) return 1;
  ctx.out(TXCHECK);
  const n = all.length;
  const names = all.map((x) => nevra(state.os.packages[x]));
  const gone = all.map((x) => ({ ...state.os.packages[x] }));
  ctx.out(`  Preparing        :${' '.repeat(57)}1/1 \n`);
  for (const [k, x] of all.entries()) {
    await step(ctx, 'Running scriptlet', names[k], k + 1, n);
    await step(ctx, 'Erasing', names[k], k + 1, n);
    removeRecord(ctx, x);
  }
  for (const [k, nm] of names.entries()) await step(ctx, 'Verifying', nm, k + 1, n);
  ctx.out('\nRemoved:\n' + columns(names) + '\nComplete!\n');
  record(ctx, o, label, 'Removed', n, { removed: gone });
  return 0;
}

async function remove(ctx, o, label) {
  const { state } = ctx;
  if (!o.rest.length) {
    ctx.err('Error: Need a package name or a file path\n');
    return 1;
  }
  const plan = planRemove(state, o.rest);
  for (const m of plan.missing) ctx.err(`No match for argument: ${m}\n`);
  if (!plan.targets.length) {
    ctx.out('No packages marked for removal.\nDependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  if (plan.protectedHit.length) {
    ctx.err(`Error: The operation would result in removing the following protected packages: ${plan.protectedHit.sort().join(', ')}\n`);
    return 1;
  }
  return performRemove(ctx, o, plan, label);
}

async function autoremove(ctx, o) {
  const plan = planRemove(ctx.state, []);
  if (!plan.unused.length) {
    ctx.out('Dependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  if (plan.protectedHit.length) {
    ctx.err(`Error: The operation would result in removing the following protected packages: ${plan.protectedHit.sort().join(', ')}\n`);
    return 1;
  }
  return performRemove(ctx, o, plan, undefined);
}

async function update(ctx, o, label) {
  const { state, vfs } = ctx;
  const os = state.os;
  await prelude(ctx, o);
  let names = Object.keys(os.updates).filter((n) => os.packages[n]);
  if (o.rest.length) {
    const unmatched = o.rest.filter((r) => !Object.keys(os.packages).some((n) => globToRegex(stripArch(r)).test(n)));
    for (const m of unmatched) ctx.err(`No match for argument: ${m}\n`);
    if (unmatched.length === o.rest.length) {
      ctx.err('Error: No packages marked for update.\n');
      return 1;
    }
    names = names.filter((n) => o.rest.some((r) => globToRegex(stripArch(r)).test(n)));
  }
  if (!names.length) {
    ctx.out('Dependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  const rows = names.map((n) => ({ name: n, arch: os.packages[n].arch, ver: evr({ ...os.packages[n], ...os.updates[n] }), repo: os.packages[n].repo, size: kfmt(dlKB(n)) }));
  const total = names.reduce((a, n) => a + dlKB(n), 0);
  const text = `Dependencies resolved.\n${txTable([{ title: 'Upgrading:', rows }])}\nTransaction Summary\n${'='.repeat(80)}\nUpgrade  ${plural(names.length)}\n\nTotal download size: ${kfmt(total)}\n`;
  if (!(await confirm(ctx, o, text))) return 1;
  await download(ctx, names.map((n) => ({ file: `${n}-${os.updates[n].ver}-${os.updates[n].rel}.${os.packages[n].arch}.rpm`, kb: dlKB(n) })));
  const olds = names.map((n) => nevra(os.packages[n]));
  const news = names.map((n) => nevra({ ...os.packages[n], ...os.updates[n] }));
  const upgraded = [];
  await swapTx(ctx, 'Upgrading', news, olds, (k) => {
    const n = names[k];
    const p = os.packages[n];
    upgraded.push({ name: n, from: { ver: p.ver, rel: p.rel }, to: { ...os.updates[n] } });
    p.prev = { ver: p.ver, rel: p.rel };
    p.ver = os.updates[n].ver;
    p.rel = os.updates[n].rel;
    p.installed = vfs.now();
    delete os.updates[n];
  });
  ctx.out('\nUpgraded:\n' + columns(news) + '\nComplete!\n');
  record(ctx, o, label, 'Upgrade', names.length, { upgraded });
  return 0;
}

async function downgrade(ctx, o, label) {
  const { state, vfs } = ctx;
  const os = state.os;
  if (!o.rest.length) {
    ctx.err('Error: Need a package name or a file path\n');
    return 1;
  }
  await prelude(ctx, o);
  const items = [];
  for (const raw of o.rest) {
    const p = os.packages[stripArch(raw)];
    if (!p) ctx.err(`No match for argument: ${raw}\n`);
    else if (!p.prev) ctx.out(`Package ${p.name} of lowest version already installed, cannot downgrade it.\n`);
    else items.push(p);
  }
  if (!items.length) {
    ctx.err('Error: No packages marked for downgrade.\n');
    return 1;
  }
  const rows = items.map((p) => ({ name: p.name, arch: p.arch, ver: evr({ ...p, ...p.prev }), repo: p.repo, size: kfmt(dlKB(p.name)) }));
  const total = items.reduce((a, p) => a + dlKB(p.name), 0);
  const text = `Dependencies resolved.\n${txTable([{ title: 'Downgrading:', rows }])}\nTransaction Summary\n${'='.repeat(80)}\nDowngrade  ${plural(items.length)}\n\nTotal download size: ${kfmt(total)}\n`;
  if (!(await confirm(ctx, o, text))) return 1;
  await download(ctx, items.map((p) => ({ file: `${nevra({ ...p, ...p.prev })}.rpm`, kb: dlKB(p.name) })));
  const olds = items.map(nevra);
  const news = items.map((p) => nevra({ ...p, ...p.prev }));
  const downgraded = [];
  await swapTx(ctx, 'Downgrading', news, olds, (k) => {
    const p = items[k];
    downgraded.push({ name: p.name, from: { ver: p.ver, rel: p.rel }, to: { ...p.prev } });
    os.updates[p.name] = { ver: p.ver, rel: p.rel };
    p.ver = p.prev.ver;
    p.rel = p.prev.rel;
    delete p.prev;
    p.installed = vfs.now();
  });
  ctx.out('\nDowngraded:\n' + columns(news) + '\nComplete!\n');
  record(ctx, o, label, 'Downgrade', items.length, { downgraded });
  return 0;
}

function listRows(state, kind, pats) {
  const os = state.os;
  const match = (n) => !pats.length || pats.some((p) => globToRegex(p).test(n));
  const inst = installedList(state).filter((p) => match(p.name)).map((p) => ({ name: `${p.name}.${p.arch}`, ver: evr(p), repo: p.installedFrom ?? (p.installed.getTime() === state.os.packages['bash'].installed.getTime() ? '@anaconda' : `@${p.repo}`) }));
  const avail = REPO_PACKAGES.filter((p) => !os.packages[p.name] && repoEnabled(state, p.repo) && match(p.name)).map((p) => ({ name: `${p.name}.${p.arch}`, ver: evr(p), repo: p.repo })).sort((a, b) => a.name.localeCompare(b.name));
  const upd = Object.entries(os.updates).filter(([n]) => os.packages[n] && match(n)).map(([n, u]) => ({ name: `${n}.${os.packages[n].arch}`, ver: evr({ ...os.packages[n], ...u }), repo: os.packages[n].repo }));
  return { inst, avail, upd };
}

const listTable = (rows) => {
  const w1 = Math.max(41, ...rows.map((r) => r.name.length + 2));
  const w2 = Math.max(32, ...rows.map((r) => r.ver.length + 2));
  return rows.map((r) => `${pad(r.name, w1)}${pad(r.ver, w2)}${r.repo}\n`).join('');
};

async function list(ctx, o) {
  const { state } = ctx;
  const [kind, ...pats] = ['installed', 'available', 'updates', 'upgrades', 'all', 'extras', 'recent'].includes(o.rest[0]) ? o.rest : ['all', ...o.rest];
  await prelude(ctx, o);
  const r = listRows(state, kind, pats);
  let any = false;
  if (kind === 'installed' || kind === 'all') {
    if (r.inst.length) ctx.out(`Installed Packages\n${listTable(r.inst)}`);
    any = any || r.inst.length > 0;
  }
  if (kind === 'available' || kind === 'all') {
    if (r.avail.length) ctx.out(`Available Packages\n${listTable(r.avail)}`);
    any = any || r.avail.length > 0;
  }
  if (kind === 'updates' || kind === 'upgrades') {
    if (r.upd.length) ctx.out(`Available Upgrades\n${listTable(r.upd)}`);
    any = any || r.upd.length > 0;
  }
  if (!any && pats.length) {
    ctx.err('Error: No matching Packages to list\n');
    return 1;
  }
  return 0;
}

function describe(p, installed, state) {
  const fields = [
    ['Name', p.name],
    ['Version', p.ver],
    ['Release', p.rel],
    ['Architecture', p.arch],
    ['Size', kfmt(p.inst ?? p.size)],
    ['Source', `${p.name}-${p.ver}-${p.rel}.src.rpm`],
    ['Repository', installed ? '@System' : p.repo],
  ];
  if (installed) fields.push(['From repo', p.repo]);
  fields.push(['Summary', p.summary], ['URL', p.url ?? 'https://rockylinux.org/'], ['License', p.license ?? 'GPLv2+']);
  const desc = (p.desc ?? p.summary).split('\n');
  let out = fields.map(([k, v]) => `${pad(k, 13)}: ${v}\n`).join('');
  out += `${pad('Description', 13)}: ${desc[0]}\n`;
  for (const l of desc.slice(1)) out += `${pad('', 13)}: ${l}\n`;
  return out;
}

async function info(ctx, o) {
  const { state } = ctx;
  await prelude(ctx, o);
  if (!o.rest.length) {
    ctx.err('Error: No packages specified\n');
    return 1;
  }
  let st = 0;
  for (const n of o.rest) {
    const p = state.os.packages[n];
    const a = REPO_PACKAGES.find((x) => x.name === n && repoEnabled(state, x.repo));
    if (p) ctx.out(`Installed Packages\n${describe(p, true, state)}`);
    if (a && !p) ctx.out(`Available Packages\n${describe(a, false, state)}`);
    if (!p && !a) {
      ctx.err(`Error: No matching Packages to list\n`);
      st = 1;
    }
  }
  return st;
}

async function search(ctx, o) {
  const { state } = ctx;
  if (!o.rest.length) {
    ctx.err('Error: At least one argument must be given\n');
    return 1;
  }
  await prelude(ctx, o);
  const kws = o.rest.map((k) => k.toLowerCase());
  const all = [...installedList(state), ...REPO_PACKAGES.filter((p) => !state.os.packages[p.name] && repoEnabled(state, p.repo))];
  const both = [];
  const nameOnly = [];
  const sumOnly = [];
  for (const p of all) {
    const nm = kws.every((k) => p.name.toLowerCase().includes(k));
    const sm = kws.every((k) => p.summary.toLowerCase().includes(k));
    const any = kws.some((k) => p.name.toLowerCase().includes(k) || p.summary.toLowerCase().includes(k));
    if (nm && sm) both.push(p);
    else if (nm) nameOnly.push(p);
    else if (sm || any) sumOnly.push(p);
  }
  const sec = (title, arr) => {
    if (!arr.length) return '';
    return `${center(`${title}: ${o.rest.join(', ')}`)}\n` + arr.sort((a, b) => a.name.localeCompare(b.name)).map((p) => `${p.name}.${p.arch} : ${p.summary}\n`).join('');
  };
  const text = sec('Name & Summary Matched', both) + sec('Name Matched', nameOnly) + sec('Summary Matched', sumOnly);
  if (!text) {
    ctx.err('No matches found.\n');
    return 1;
  }
  ctx.out(text);
  return 0;
}

function repolist(ctx, o) {
  const { state } = ctx;
  const all = o.rest.includes('--all') || o.rest.includes('all') || o.rest.includes('disabled');
  const repos = Object.entries(state.os.repos).filter(([, r]) => (o.rest.includes('disabled') ? !r.enabled : all || r.enabled)).sort((a, b) => a[0].localeCompare(b[0]));
  const w = Math.max(35, ...repos.map(([id]) => id.length + 2));
  let out = `${pad('repo id', w)}repo name\n`;
  if (all) {
    const w2 = Math.max(...repos.map(([, r]) => r.name.length)) + 2;
    out = `${pad('repo id', w)}${pad('repo name', w2)}status\n`;
    for (const [id, r] of repos) out += `${pad(id, w)}${pad(r.name, w2)}${r.enabled ? 'enabled' : 'disabled'}\n`;
  } else for (const [id, r] of repos) out += `${pad(id, w)}${r.name}\n`;
  ctx.out(out);
  return 0;
}

async function history(ctx, o) {
  const { state } = ctx;
  const h = state.os.dnfHistory;
  const sub = o.rest[0];
  const find = (arg) => (arg === 'last' || arg === undefined ? h[h.length - 1] : h.find((x) => x.id === Number(arg)));
  if (sub === 'info') {
    const e = find(o.rest[1]);
    if (!e) {
      ctx.err(`Error: No transaction which matches ${o.rest[1]}\n`);
      return 1;
    }
    ctx.out(`Transaction ID : ${e.id}\nBegin time     : ${strftime(e.date, state, '%a %d %b %Y %I:%M:%S %p %Z')}\nCommand Line   : ${e.cmd}\nComment        : \nReturn-Code    : Success\n`);
    return 0;
  }
  if (sub === 'undo' || sub === 'redo') {
    if (!isRoot(ctx)) {
      ctx.err('Error: This command has to be run with superuser privileges (under the root user on most systems).\n');
      return 1;
    }
    const e = find(o.rest[1]);
    if (!e) {
      ctx.err(`Error: No transaction which matches ${o.rest[1] ?? 'last'}\n`);
      return 1;
    }
    if (!e.tx) {
      ctx.err('Error: 시뮬레이터에는 이 트랜잭션의 상세 기록이 없어 처리할 수 없습니다\n');
      return 1;
    }
    const label = `history ${sub} ${e.id}`;
    const tx = e.tx;
    if (sub === 'redo') return dnf(ctx, tx.argv ?? [], 'dnf', label);
    if (tx.installed) return remove(ctx, { ...o, rest: tx.installed }, label);
    if (tx.removed) return install(ctx, { ...o, rest: tx.removed.map((p) => p.name) }, label);
    if (tx.upgraded) return downgrade(ctx, { ...o, rest: tx.upgraded.map((u) => u.name) }, label);
    if (tx.downgraded) return update(ctx, { ...o, rest: tx.downgraded.map((u) => u.name) }, label);
    ctx.out('Dependencies resolved.\nNothing to do.\nComplete!\n');
    return 0;
  }
  if (sub && sub !== 'list') {
    ctx.err(`dnf: history ${sub} 동작은 시뮬레이터가 아직 지원하지 않습니다 (지원: list, info, undo, redo)\n`);
    return 2;
  }
  const w = Math.max(20, ...h.map((e) => e.cmd.length));
  let out = `${pad('ID', 6)} | ${pad('Command line', w)} | ${pad('Date and time', 16)} | ${pad('Action(s)', 14)} | Altered\n${'-'.repeat(w + 6 + 16 + 14 + 21)}\n`;
  for (const e of [...h].reverse()) out += `${padL(e.id, 6)} | ${pad(e.cmd, w)} | ${strftime(e.date, state, '%Y-%m-%d %H:%M')} | ${pad(e.action, 14)} | ${padL(e.altered, 4)} ${e.flag}\n`.replace(/ +\n$/, ' \n');
  ctx.out(out);
  return 0;
}

async function provides(ctx, o) {
  const { state } = ctx;
  await prelude(ctx, o);
  let st = 1;
  for (const q of o.rest) {
    const all = [...installedList(state), ...REPO_PACKAGES.filter((p) => repoEnabled(state, p.repo))];
    const seen = new Set();
    for (const p of all) {
      if (seen.has(p.name) || !(p.files ?? []).includes(q.replace(/\/$/, '')) && !(p.files ?? []).includes(q)) continue;
      seen.add(p.name);
      ctx.out(`${nevra(p)} : ${p.summary}\nRepo        : ${state.os.packages[p.name] ? '@System' : p.repo}\nMatched from:\nFilename    : ${q}\n\n`);
      st = 0;
    }
  }
  if (st) ctx.err('Error: No Matches found\n');
  return st;
}

function clean(ctx, o) {
  const os = ctx.state.os;
  const type = o.rest[0];
  if (!['all', 'metadata', 'packages', 'dbcache', 'expire-cache', 'headers'].includes(type)) {
    ctx.err(`dnf: clean${type ? ` ${type}` : ''} 동작은 시뮬레이터가 아직 지원하지 않습니다 (지원: all, metadata, packages, dbcache, expire-cache)\n`);
    return 2;
  }
  metaRepos(os);
  const files = os.metaRepos.length * 9;
  if (type === 'expire-cache') {
    os.metaRepos = [];
    return 0;
  }
  if (type === 'packages' || type === 'headers') {
    ctx.out('0 files removed\n');
    return 0;
  }
  os.metaRepos = [];
  ctx.out(`${files} file${files === 1 ? '' : 's'} removed\n`);
  return 0;
}

const UNSUPPORTED_SUB = ['module', 'group', 'groups', 'groupinstall', 'groupremove', 'distro-sync', 'distrosync', 'swap', 'mark', 'repoquery', 'download', 'deplist', 'versionlock', 'needs-restarting', 'updateinfo', 'upgrade-minimal', 'install-n', 'reinstall-n'];

export async function dnf(ctx, args, name = 'dnf', label) {
  const o = parseDnf(args);
  if (o.badOpt) {
    ctx.err(`Error: Unknown argument "${o.badOpt}"${o.cmd ? ` for command "${o.cmd}"` : ''}\n`);
    return 2;
  }
  if (args.includes('--version')) {
    ctx.out(`4.14.0\n  Installed: dnf-0:4.14.0-29.el9.noarch at ${strftime(state0(ctx).os.packages.dnf.installed, ctx.state, '%a %d %b %Y %I:%M:%S %p %Z')}\n  Built    : Rocky Linux Build System <releng@rockylinux.org> at ${strftime(new Date('2026-04-02T00:00:00Z'), ctx.state, '%a %d %b %Y %I:%M:%S %p %Z')}\n\n  Installed: rpm-0:4.16.1.3-37.el9.x86_64 at ${strftime(state0(ctx).os.packages.rpm.installed, ctx.state, '%a %d %b %Y %I:%M:%S %p %Z')}\n`);
    return 0;
  }
  const cmd = o.cmd;
  if (!cmd) {
    ctx.out(`usage: ${name} [options] COMMAND\n\nList of Main Commands:\n\nalias                     List or create command aliases\nautoremove                remove all unneeded packages that were originally installed as dependencies\ncheck-update              check for available package upgrades\nclean                     remove cached data\nhistory                   display, or use, the transaction history\ninfo                      display details about a package or group of packages\ninstall                   install a package or packages on your system\nlist                      list a package or groups of packages\nmakecache                 generate the metadata cache\nprovides                  find what package provides the given value\nremove                    remove a package or packages from your system\nrepolist                  display the configured software repositories\nsearch                    search package metadata for keywords\nupdate                    upgrade a package or packages on your system\n`);
    return 0;
  }
  const needsRoot = ['install', 'remove', 'erase', 'update', 'upgrade', 'autoremove', 'makecache', 'clean', 'reinstall', 'downgrade', 'config-manager'].includes(cmd);
  if (needsRoot && !isRoot(ctx)) {
    ctx.err('Error: This command has to be run with superuser privileges (under the root user on most systems).\n');
    return 1;
  }
  switch (cmd) {
    case 'install':
      return install(ctx, o, label);
    case 'reinstall':
      return reinstall(ctx, o, label);
    case 'downgrade':
      return downgrade(ctx, o, label);
    case 'remove':
    case 'erase':
      return remove(ctx, o, label);
    case 'update':
    case 'upgrade':
      return update(ctx, o, label);
    case 'list':
      return list(ctx, o);
    case 'info':
      return info(ctx, o);
    case 'search':
      return search(ctx, o);
    case 'repolist':
    case 'repoinfo':
      return repolist(ctx, o);
    case 'history':
      return history(ctx, o);
    case 'provides':
    case 'whatprovides':
      return provides(ctx, o);
    case 'check-update':
    case 'check-upgrade': {
      await prelude(ctx, o);
      const r = listRows(ctx.state, 'updates', []);
      if (!r.upd.length) return 0;
      ctx.out('\n' + listTable(r.upd));
      return 100;
    }
    case 'autoremove':
      return autoremove(ctx, o);
    case 'makecache':
      await refresh(ctx, o, true);
      ctx.out('Metadata cache created.\n');
      return 0;
    case 'clean':
      return clean(ctx, o);
    case 'config-manager': {
      const en = o.rest.findIndex((a) => a === '--set-enabled' || a === '--enable');
      const di = o.rest.findIndex((a) => a === '--set-disabled' || a === '--disable');
      const idx = en >= 0 ? en : di;
      const repo = o.rest[idx + 1];
      if (idx < 0 || !ctx.state.os.repos[repo]) {
        ctx.err(idx < 0 ? 'no operation specified\n' : `Error: No matching repo to modify: ${repo}.\n`);
        return 1;
      }
      metaRepos(ctx.state.os);
      ctx.state.os.repos[repo].enabled = en >= 0;
      return 0;
    }
    default:
      if (UNSUPPORTED_SUB.includes(cmd)) {
        ctx.err(`${name}: ${cmd} 동작은 시뮬레이터가 아직 지원하지 않습니다\n`);
        return 2;
      }
      ctx.err(`No such command: ${cmd}. Please use /usr/bin/${name} --help\nIt could be a DNF plugin command, try: "dnf install 'dnf-command(${cmd})'"\n`);
      return 1;
  }
}


const state0 = (ctx) => ctx.state;

export const yum = (ctx, args) => dnf(ctx, args, 'yum');

// ---------- rpm ----------
function rpmQuery(ctx, args) {
  const { state } = ctx;
  const os = state.os;
  const flags = new Set();
  const rest = [];
  for (const a of args) {
    if (/^-[a-zA-Z]+$/.test(a) && !a.startsWith('--')) for (const c of a.slice(1)) flags.add(c);
    else if (a.startsWith('--')) flags.add(a);
    else rest.push(a);
  }
  const fmtName = (p) => `${p.name}-${p.ver}-${p.rel}.${p.arch}`;
  if (flags.has('a')) {
    let list = installedList(state);
    if (rest.length) list = list.filter((p) => rest.some((r) => globToRegex(r).test(p.name)));
    if (flags.has('--last')) list = [...list].sort((a, b) => b.installed - a.installed || a.name.localeCompare(b.name));
    ctx.out(list.map((p) => (flags.has('--last') ? `${pad(fmtName(p), 40)}${strftime(p.installed, state, '%a %d %b %Y %I:%M:%S %p %Z')}\n` : `${fmtName(p)}\n`)).join(''));
    return 0;
  }
  if (flags.has('f')) {
    let st = 0;
    for (const f of rest) {
      const abs = ctx.vfs.abs(f, state.cwd);
      const real = ctx.vfs.lookup(f, state.cwd)?.path ?? abs;
      const p = installedList(state).find((q) => q.files?.includes(abs) || q.files?.includes(real) || q.files?.includes(f));
      if (!ctx.vfs.stat(f, state.cwd, false)) {
        ctx.err(`error: file ${f}: No such file or directory\n`);
        st = 1;
      } else if (!p) {
        ctx.out(`file ${abs} is not owned by any package\n`);
        st = 1;
      } else ctx.out(fmtName(p) + '\n');
    }
    return st;
  }
  if (!rest.length) {
    ctx.err('error: no arguments given for query\n');
    return 1;
  }
  let st = 0;
  for (const n of rest) {
    const p = os.packages[n];
    if (!p) {
      ctx.out(`package ${n} is not installed\n`);
      st = 1;
      continue;
    }
    if (flags.has('i')) {
      const when = strftime(p.installed, state, '%a %d %b %Y %I:%M:%S %p %Z');
      ctx.out(`Name        : ${p.name}\n${p.epoch ? `Epoch       : ${p.epoch}\n` : ''}Version     : ${p.ver}\nRelease     : ${p.rel}\nArchitecture: ${p.arch}\nInstall Date: ${when}\nGroup       : Unspecified\nSize        : ${Math.round(p.size * 1024)}\nLicense     : ${p.license ?? 'GPLv2+'}\nSignature   : RSA/SHA256, Tue 11 Nov 2026 08:00:00 AM KST, Key ID 15af5dac6d745a60\nSource RPM  : ${p.name}-${p.ver}-${p.rel}.src.rpm\nBuild Date  : Tue 11 Nov 2026 08:00:00 AM KST\nBuild Host  : build.rockylinux.org\nPackager    : Rocky Enterprise Software Foundation\nVendor      : Rocky Enterprise Software Foundation\nURL         : ${p.url ?? 'https://rockylinux.org/'}\nSummary     : ${p.summary}\nDescription :\n${p.desc ?? p.summary}\n`);
    } else if (flags.has('l')) {
      if (!p.files.length) ctx.out('(contains no files)\n');
      else ctx.out(p.files.map((f) => f.replace(/\/$/, '') + '\n').join(''));
    } else if (flags.has('R')) {
      const deps = ['/bin/sh', 'libc.so.6()(64bit)', ...(p.deps ?? []).map((d) => d)];
      ctx.out(deps.join('\n') + '\n');
    } else ctx.out(fmtName(p) + '\n');
  }
  return st;
}

export function rpm(ctx, args) {
  if (args.includes('--version')) {
    ctx.out('RPM version 4.16.1.3\n');
    return 0;
  }
  if (!args.length) {
    ctx.out('RPM version 4.16.1.3\nCopyright (C) 1998-2002 - Red Hat, Inc.\nThis program may be freely redistributed under the terms of the GNU GPL\n\nUsage: rpm [-aKfgpWHqVcdilsRrDEeFUhv] [options] [PACKAGE_NAME ...]\n');
    return 0;
  }
  if (args[0].startsWith('-q')) return rpmQuery(ctx, args);
  if (args[0] === '-e' || args[0] === '--erase') {
    if (!isRoot(ctx)) {
      ctx.err('error: can\'t create transaction lock on /var/lib/rpm/.rpm.lock (Permission denied)\n');
      return 1;
    }
    const names = args.slice(1).filter((a) => !a.startsWith('-'));
    let st = 0;
    for (const n of names) {
      const p = ctx.state.os.packages[n];
      if (!p) {
        ctx.err(`error: package ${n} is not installed\n`);
        st = 1;
        continue;
      }
      const needBy = Object.values(ctx.state.os.packages).filter((q) => q.name !== n && (q.deps ?? []).includes(n));
      if (!args.includes('--nodeps') && (needBy.length || ['dnf', 'systemd', 'bash', 'glibc', 'rpm', 'coreutils'].includes(n))) {
        ctx.err(`error: Failed dependencies:\n${needBy.length ? needBy.map((q) => `\t${n} is needed by (installed) ${nevra(q)}`).join('\n') : `\t${n} is needed by (installed) systemd-252-51.el9_6.2.x86_64`}\n`);
        st = 1;
        continue;
      }
      removeRecord(ctx, n);
    }
    return st;
  }
  ctx.err('error: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n');
  return 2;
}
