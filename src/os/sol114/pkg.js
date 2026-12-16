import { getopts, pad, ymdhm, zNum, setFile } from './lib.js';
import { BRANCH, repoServiceEntry } from './state.js';

const PROTECTED = (n) => n === 'entire' || n.startsWith('consolidation/') || n.startsWith('system/') || n === 'package/pkg' || n === 'install/beadm' || n === 'shell/bash';
const NEXT_BRANCH = '11.4.43.0.0.111.0';
const NEXT_UNAME = '11.4.43.0.0.151.0';

const verOf = (os, name) => `${os.pkg.repo[name].ver}-${os.pkg.branch?.[name] ?? BRANCH}`;
const fmri = (os, name) => `pkg://solaris/${name}@${os.pkg.repo[name].ver},11.4-${os.pkg.branch?.[name] ?? BRANCH}:20260803T000000Z`;

function matchNames(os, pat, universe) {
  const clean = pat.replace(/^pkg:\/\/[^/]+\//, '').replace(/^pkg:\//, '').replace(/@.*$/, '');
  if (clean.includes('*')) {
    const re = new RegExp('^' + clean.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    return universe.filter((n) => re.test(n));
  }
  const exact = universe.filter((n) => n === clean);
  if (exact.length) return exact;
  return universe.filter((n) => n.endsWith('/' + clean));
}

export function addHistory(ctx, op, what, result = 'Succeeded') {
  ctx.state.os.pkg.history.push({ at: ctx.vfs.now(), op, what, result });
}

function needRoot(ctx, sub) {
  if (ctx.state.user === 'root') return false;
  ctx.err(`pkg ${sub}: 이 작업에는 관리자 권한이 필요합니다 (pfexec 또는 root)\n`);
  return true;
}

function filesOf(os, name) {
  return os.pkg.repo[name].files;
}

function writePkgFiles(ctx, name) {
  const os = ctx.state.os;
  const p = os.pkg.repo[name];
  for (const f of p.files) {
    const exec = !f.endsWith('.conf') && !f.endsWith('.html');
    const content = f.endsWith('.conf') ? (f.includes('httpd') ? 'ServerRoot "/usr/apache2/2.4"\nListen 80\nServerName localhost\nDocumentRoot "/var/apache2/2.4/htdocs"\n' : '# simulated\n') : f.endsWith('.html') ? '<html><body><h1>It works!</h1></body></html>\n' : `#!/usr/bin/sh\n# ${name} (simulated)\n`;
    setFile(ctx.vfs, f, content, { mode: exec ? 0o755 : 0o644 });
  }
  for (const [f, desc, proc] of p.services) {
    if (!os.services[f]) {
      const s = repoServiceEntry(f, desc, proc);
      os.services[f] = s;
      setFile(ctx.vfs, s.log, '');
    }
  }
}

function removePkgFiles(ctx, name) {
  const os = ctx.state.os;
  const p = os.pkg.repo[name];
  for (const f of p.files) if (ctx.vfs.stat(f, '/', false)) ctx.vfs.remove(f, '/');
  for (const [f] of p.services) {
    const s = os.services[f];
    if (s) {
      if (ctx.vfs.stat(s.log, '/', false)) ctx.vfs.remove(s.log, '/');
      delete os.services[f];
    }
  }
}

function listRows(ctx, args, sub) {
  const p = getopts(args, 'aHvnuqs', 'g');
  if (p.bad) return { err: `pkg ${sub}: illegal option -- ${p.bad}\n` };
  return { p };
}

function pkgList(ctx, args) {
  const r = listRows(ctx, args, 'list');
  if (r.err) {
    ctx.err(r.err);
    return 2;
  }
  const { p } = r;
  const os = ctx.state.os;
  if (p.flags.has('u') && !p.flags.has('a')) {
    if (!os.pkg.updateAvailable) {
      ctx.err('pkg list: no packages have newer versions available\n');
      return 1;
    }
  }
  const universe = p.flags.has('a') ? Object.keys(os.pkg.repo) : Object.keys(os.pkg.installed);
  let names = p.rest.length ? [...new Set(p.rest.flatMap((x) => matchNames(os, x, universe)))] : universe;
  if (p.rest.length && !names.length) {
    ctx.err(`pkg list: no packages matching '${p.rest[0]}' ${p.flags.has('a') ? 'known' : 'installed'}\n`);
    return 1;
  }
  names = names.sort();
  const rows = names.map((n) => [n, verOf(os, n), `${os.pkg.installed[n] ? 'i' : '-'}${os.pkg.frozen[n] ? 'f' : '-'}-`]);
  const w0 = Math.max(50, ...rows.map((x) => x[0].length + 2), 18);
  const w1 = Math.max(27, ...rows.map((x) => x[1].length + 2));
  if (!p.flags.has('H')) ctx.out(`${pad('NAME (PUBLISHER)', w0)}${pad('VERSION', w1)}IFO\n`);
  for (const x of rows) ctx.out(`${pad(x[0], w0)}${pad(x[1], w1)}${x[2]}\n`);
  return 0;
}

function pkgInfo(ctx, args) {
  const p = getopts(args, 'lr');
  if (p.bad) {
    ctx.err(`pkg info: illegal option -- ${p.bad}\n`);
    return 2;
  }
  const os = ctx.state.os;
  if (!p.rest.length) {
    ctx.err('pkg info: 패키지 이름을 지정하세요 (예: pkg info entire)\n');
    return 2;
  }
  const universe = p.flags.has('r') ? Object.keys(os.pkg.repo) : Object.keys(os.pkg.installed);
  let status = 0;
  let first = true;
  for (const pat of p.rest) {
    const names = matchNames(os, pat, universe);
    if (!names.length) {
      ctx.err(`pkg info: no packages matching '${pat}' ${p.flags.has('r') ? 'known' : 'installed'}\n`);
      status = 1;
      continue;
    }
    for (const n of names) {
      const pk = os.pkg.repo[n];
      const inst = os.pkg.installed[n];
      if (!first) ctx.out('\n');
      first = false;
      ctx.out(`             Name: ${n}\n          Summary: ${pk.summary}\n      Description: ${pk.desc}\n         Category: ${pk.cat}\n            State: ${inst ? 'Installed' : 'Not installed'}\n        Publisher: solaris\n          Version: ${pk.ver}\n   Build Release: 11.4\n           Branch: ${os.pkg.branch?.[n] ?? BRANCH}\n   Packaging Date: Mon Aug 03 00:00:00 2026\n${inst ? `Last Install Time: ${ymdhm(inst.installedAt, ctx.state.tz)}\n` : ''}             Size: ${zNum(pk.size * 1024).replace(/(\d)([KMG])/, '$1 $2B')}\n             FMRI: pkg://solaris/${n}@${pk.ver},11.4-${os.pkg.branch?.[n] ?? BRANCH}:20260803T000000Z\n`);
    }
  }
  return status;
}

function summary(kind, count, services, be) {
  const l = (a, b) => `${a.padStart(30)}: ${b}`;
  let s = l(`Packages to ${kind}`, String(count).padStart(2)) + '\n';
  if (services) s += l('Services to change', String(services).padStart(2)) + '\n';
  s += l('Create boot environment', be ? 'Yes' : 'No') + '\n' + l('Create backup boot environment', 'No') + '\n';
  return s;
}

function pkgInstall(ctx, args) {
  const rest = [];
  let dry = false;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === '--be-name' || a === '-g') k++;
    else if (a.startsWith('--')) continue;
    else if (a.startsWith('-')) dry = dry || a.includes('n');
    else rest.push(a);
  }
  if (!rest.length) {
    ctx.err('pkg install: at least one package name required.\n');
    return 2;
  }
  if (needRoot(ctx, 'install')) return 1;
  const os = ctx.state.os;
  const want = [];
  const missing = [];
  for (const pat of rest) {
    const hit = matchNames(os, pat, Object.keys(os.pkg.repo));
    if (!hit.length) missing.push(pat);
    else for (const n of hit) if (!want.includes(n)) want.push(n);
  }
  if (missing.length) {
    ctx.err(`pkg install: The following pattern(s) did not match any allowable packages.  Try\nusing a different matching pattern, or refreshing publisher information:\n\n${missing.map((m) => `\t${m}`).join('\n')}\n`);
    return 1;
  }
  const todo = [];
  const add = (n) => {
    if (os.pkg.installed[n] || todo.includes(n)) return;
    for (const d of os.pkg.repo[n].deps) add(d);
    todo.push(n);
  };
  want.forEach(add);
  if (!todo.length) {
    ctx.out('No updates necessary for this image.\n');
    return 4;
  }
  const svcCount = todo.reduce((a, n) => a + os.pkg.repo[n].services.length, 0);
  ctx.out('\n' + summary('install', todo.length, svcCount, false) + '\n');
  if (dry) return 0;
  const mb = todo.reduce((a, n) => a + os.pkg.repo[n].size, 0) / 1024;
  const files = todo.reduce((a, n) => a + Math.max(1, os.pkg.repo[n].files.length * 12), 0);
  ctx.out(`DOWNLOAD                                PKGS         FILES    XFER (MB)   SPEED\nCompleted                            ${pad(`${todo.length}/${todo.length}`, 13)}${pad(`${files}/${files}`, 12)}${pad(`${mb.toFixed(1)}/${mb.toFixed(1)}`, 12)} 1.2M/s\n\nPHASE                                          ITEMS\nInstalling new actions                     ${pad(`${files + 5}/${files + 5}`, 10)}\nUpdating package state database                 Done\nUpdating package cache                           0/0\nUpdating image state                            Done\nCreating fast lookup database                   Done\nUpdating package cache                           ${todo.length}/${todo.length}\n`);
  for (const n of todo) {
    os.pkg.installed[n] = { installedAt: ctx.vfs.now() };
    writePkgFiles(ctx, n);
  }
  addHistory(ctx, 'install', todo.join(' '));
  return 0;
}

function pkgUninstall(ctx, args) {
  const rest = args.filter((a) => !a.startsWith('-'));
  if (!rest.length) {
    ctx.err('pkg uninstall: at least one package name required.\n');
    return 2;
  }
  if (needRoot(ctx, 'uninstall')) return 1;
  const os = ctx.state.os;
  const names = [];
  for (const pat of rest) {
    const hit = matchNames(os, pat, Object.keys(os.pkg.installed));
    if (!hit.length) {
      ctx.err(`pkg uninstall: Could not find 'pkg:/${pat}' in the image\n`);
      return 1;
    }
    names.push(...hit);
  }
  const prot = names.find(PROTECTED);
  if (prot) {
    ctx.err(`pkg uninstall: Cannot remove '${fmri(os, prot)}' due to\nthe following packages that depend on it:\n  pkg://solaris/entire\n`);
    return 1;
  }
  ctx.out('\n' + summary('remove', names.length, 0, false) + '\n');
  if (args.some((a) => /^-[a-z]*n/.test(a))) return 0;
  ctx.out(`PHASE                                          ITEMS\nRemoving old actions                           ${pad('10/10', 10)}\nUpdating package state database                 Done\nUpdating package cache                           ${names.length}/${names.length}\nUpdating image state                            Done\nCreating fast lookup database                   Done\nUpdating package cache                           ${names.length}/${names.length}\n`);
  for (const n of names) {
    removePkgFiles(ctx, n);
    delete os.pkg.installed[n];
  }
  addHistory(ctx, 'uninstall', names.join(' '));
  return 0;
}

const NO_BE_FLAGS = ['--no-be-activate', '--require-new-be', '--deny-new-be', '--backup-be', '--require-backup-be', '--no-backup-be'];

function pkgUpdate(ctx, args) {
  const bad = args.find((a) => NO_BE_FLAGS.includes(a));
  if (bad) {
    ctx.err(`pkg update: ${bad} 는 이 시뮬레이터에서 지원하지 않습니다 (BE 는 필요할 때 자동으로 만들어 활성화합니다)\n`);
    return 2;
  }
  if (needRoot(ctx, 'update')) return 1;
  const os = ctx.state.os;
  const rest = [];
  for (let k = 0; k < args.length; k++) {
    if (args[k] === '--be-name' || args[k] === '-g') k++;
    else if (!args[k].startsWith('-')) rest.push(args[k]);
  }
  const named = [];
  for (const pat of rest) {
    const hit = matchNames(os, pat, Object.keys(os.pkg.installed));
    if (!hit.length) {
      ctx.err(`pkg update: '${pat}' matches no installed packages\n`);
      return 1;
    }
    named.push(...hit);
  }
  if (named.length && !named.some((n) => n === 'entire' || PROTECTED(n))) {
    ctx.out('No updates available for this image.\n');
    return 4;
  }
  if (!os.pkg.updateAvailable) {
    ctx.out('No updates available for this image.\n');
    return 4;
  }
  const dry = args.some((a) => /^-[a-z]*n/.test(a) && !a.startsWith('--'));
  const count = Object.keys(os.pkg.installed).length;
  ctx.out('\n' + summary('update', count, 0, true) + '\n');
  if (dry) return 0;
  const idx = args.indexOf('--be-name');
  const active = os.bes.find((b) => b.active);
  let name = idx >= 0 ? args[idx + 1] : `${active.name}-${os.bes.filter((b) => b.name.startsWith(active.name + '-')).length + 1}`;
  if (os.bes.some((b) => b.name === name)) name += '-1';
  ctx.out(`DOWNLOAD                                PKGS         FILES    XFER (MB)   SPEED\nCompleted                          ${pad(`${count}/${count}`, 13)}${pad('1520/1520', 12)}${pad('310.4/310.4', 12)} 4.1M/s\n\nPHASE                                          ITEMS\nRemoving old actions                         ${pad('2210/2210', 10)}\nInstalling new actions                       ${pad('3104/3104', 10)}\nUpdating modified actions                    ${pad('4986/4986', 10)}\nUpdating package state database                 Done\nUpdating package cache                         ${count}/${count}\nUpdating image state                            Done\nCreating fast lookup database                   Done\nUpdating package cache                           2/2\n\nA clone of ${active.name} exists and has been updated and activated.\nOn the next boot the Boot Environment ${name} will be\nmounted on '/'.  Reboot when ready to switch to this updated BE.\n`);
  os.bes.push({ name, active: false, nextBoot: true, mountpoint: '-', space: 310 * 1024 * 1024, policy: 'static', created: ctx.vfs.now(), desc: '' });
  active.nextBoot = false;
  os.addDataset?.(`rpool/ROOT/${name}`, { own: 310 * 1024 * 1024, mountpoint: '/', origin: `rpool/ROOT/${active.name}@install` });
  os.pkg.pending = { branch: NEXT_BRANCH, uname: NEXT_UNAME };
  os.pkg.updateAvailable = false;
  addHistory(ctx, 'update', 'entire');
  return 0;
}

function pkgSearch(ctx, args) {
  const p = getopts(args, 'lraHIpf', 'os');
  if (p.bad) {
    ctx.err(`pkg search: illegal option -- ${p.bad}\n`);
    return 2;
  }
  const q = p.rest[0];
  if (!q) {
    ctx.err('pkg search: at least one search term must be provided\n');
    return 2;
  }
  const os = ctx.state.os;
  const universe = p.flags.has('r') ? Object.keys(os.pkg.repo) : Object.keys(os.pkg.installed);
  const rows = [];
  const term = q.replace(/^.*:/, '').toLowerCase();
  for (const n of universe) {
    const pk = os.pkg.repo[n];
    if (n.split('/').pop().includes(term) || n.includes(term)) rows.push(['pkg.name', 'set', n, `pkg:/${n}@${verOf(os, n)}`]);
    for (const f of pk.files) if (f.split('/').pop() === term) rows.push(['basename', 'file', f.slice(1), `pkg:/${n}@${verOf(os, n)}`]);
    if (pk.summary.toLowerCase().includes(term) && !n.includes(term)) rows.push(['pkg.summary', 'set', pk.summary, `pkg:/${n}@${verOf(os, n)}`]);
  }
  if (!rows.length) return 1;
  if (!p.flags.has('H')) ctx.out(`${pad('INDEX', 12)}${pad('ACTION', 7)}${pad('VALUE', 36)}PACKAGE\n`);
  for (const r of rows) ctx.out(`${pad(r[0], 12)}${pad(r[1], 7)}${pad(r[2], 36)}${r[3]}\n`);
  return 0;
}

function pkgPublisher(ctx, args) {
  const pubs = ctx.state.os.pkg.publishers;
  const p = getopts(args, 'HPn');
  if (p.bad) {
    ctx.err(`pkg publisher: illegal option -- ${p.bad}\n`);
    return 2;
  }
  if (p.rest.length) {
    const hit = pubs.filter((x) => x.name === p.rest[0]);
    if (!hit.length) {
      ctx.err(`pkg publisher: no publishers match the given pattern(s).\n`);
      return 1;
    }
    for (const x of hit) ctx.out(`            Publisher: ${x.name}\n                Alias: \n           Origin URI: ${x.origin}\n              SSL Key: None\n             SSL Cert: None\n          Client UUID: 0e1f2a3b-0000-4000-8000-000000000000\n      Catalog Updated: ${ymdhm(ctx.state.os.pkg.refreshedAt ?? ctx.state.os.boot, ctx.state.tz)}\n              Enabled: Yes\n`);
    return 0;
  }
  if (!p.flags.has('H')) ctx.out(`${pad('PUBLISHER', 28)}${pad('TYPE', 9)}${pad('STATUS', 7)}P LOCATION\n`);
  for (const x of pubs) ctx.out(`${pad(x.name, 28)}${pad(x.type, 9)}${pad(x.status, 7)}${x.sticky ? 'F' : '-'} ${x.origin}\n`);
  return 0;
}

function pkgSetPublisher(ctx, args) {
  if (needRoot(ctx, 'set-publisher')) return 1;
  const pubs = ctx.state.os.pkg.publishers;
  let origin = null;
  let remove = null;
  const names = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-g' || args[i] === '-O' || args[i] === '--add-origin') origin = args[++i];
    else if (args[i] === '-G' || args[i] === '--remove-origin') remove = args[++i];
    else if (!args[i].startsWith('-')) names.push(args[i]);
  }
  if (names.length !== 1) {
    ctx.err('pkg set-publisher: a publisher name must be specified\n');
    return 2;
  }
  let pub = pubs.find((x) => x.name === names[0]);
  if (!pub) {
    if (!origin) {
      ctx.err(`pkg set-publisher: Publisher '${names[0]}' ... 새 게시자에는 -g 로 저장소 주소를 지정하세요\n`);
      return 1;
    }
    pub = { name: names[0], sticky: true, type: 'origin', status: 'online', origin, proxy: '-' };
    pubs.push(pub);
  } else if (origin) pub.origin = origin;
  if (remove && pub.origin === remove) pub.origin = '-';
  addHistory(ctx, 'set-publisher', names[0]);
  return 0;
}

function missingFiles(ctx, name) {
  return filesOf(ctx.state.os, name).filter((f) => !ctx.vfs.stat(f, '/', false));
}

function pkgVerify(ctx, args) {
  const os = ctx.state.os;
  const rest = args.filter((a) => !a.startsWith('-'));
  const names = rest.length ? rest.flatMap((x) => matchNames(os, x, Object.keys(os.pkg.installed))) : Object.keys(os.pkg.installed);
  if (rest.length && !names.length) {
    ctx.err(`pkg verify: no packages matching '${rest[0]}' installed\n`);
    return 1;
  }
  const bad = names.filter((n) => missingFiles(ctx, n).length);
  if (!bad.length) {
    if (args.includes('-v')) ctx.out(names.map((n) => `${pad(`pkg://solaris/${n}`, 70)}OK`).join('\n') + '\n');
    return 0;
  }
  ctx.out(`${pad('PACKAGE', 70)}STATUS\n`);
  for (const n of bad) {
    ctx.out(`${pad(`pkg://solaris/${n}`, 70)}ERROR\n`);
    for (const f of missingFiles(ctx, n)) ctx.out(`        file: ${f.slice(1)}\n                Missing: regular file does not exist\n`);
  }
  return 1;
}

function pkgFix(ctx, args) {
  if (needRoot(ctx, 'fix')) return 1;
  const os = ctx.state.os;
  const rest = args.filter((a) => !a.startsWith('-'));
  const names = rest.length ? rest.flatMap((x) => matchNames(os, x, Object.keys(os.pkg.installed))) : Object.keys(os.pkg.installed);
  const bad = names.filter((n) => missingFiles(ctx, n).length);
  if (!bad.length) {
    ctx.out('No fixes needed.\n');
    return 0;
  }
  for (const n of bad) {
    ctx.out(`Verifying: pkg://solaris/${n}                                 ERROR\n`);
    for (const f of missingFiles(ctx, n)) ctx.out(`        file: ${f.slice(1)}\n                Missing: regular file does not exist\n`);
    writePkgFiles(ctx, n);
  }
  ctx.out(`\nPHASE                                          ITEMS\nUpdating modified actions                        ${bad.length}/${bad.length}\nUpdating image state                            Done\nCreating fast lookup database                   Done\n`);
  addHistory(ctx, 'fix', bad.join(' '));
  return 0;
}

function pkgContents(ctx, args) {
  const rest = args.filter((a) => !a.startsWith('-'));
  const os = ctx.state.os;
  if (!rest.length) {
    ctx.err('pkg contents: 패키지 이름을 지정하세요\n');
    return 2;
  }
  const universe = args.includes('-r') ? Object.keys(os.pkg.repo) : Object.keys(os.pkg.installed);
  let status = 0;
  for (const pat of rest) {
    const names = matchNames(os, pat, universe);
    if (!names.length) {
      ctx.err(`pkg contents: no packages matching '${pat}' installed\n`);
      status = 1;
    }
    for (const n of names) {
      ctx.out('PATH\n');
      for (const f of filesOf(os, n)) ctx.out(`${f.slice(1)}\n`);
    }
  }
  return status;
}

function pkgHistory(ctx, args) {
  const h = ctx.state.os.pkg.history;
  const p = getopts(args, 'HNl', 'n');
  if (!p.flags.has('H')) ctx.out(`${pad('START', 20)}${pad('OPERATION', 24)}${pad('CLIENT', 18)}OUTCOME\n`);
  const list = p.vals.n ? h.slice(-Number(p.vals.n)) : h;
  for (const x of list) ctx.out(`${pad(ymdhm(x.at, ctx.state.tz).replace(' ', 'T') + ':00', 20)}${pad(x.op, 24)}${pad('pkg', 18)}${x.result}\n`);
  return 0;
}

function pkgRefresh(ctx, args) {
  const names = args.filter((a) => !a.startsWith('-'));
  const pubs = ctx.state.os.pkg.publishers;
  if (names.some((n) => !pubs.some((x) => x.name === n))) {
    ctx.err('pkg refresh: no publishers match the given pattern(s).\n');
    return 1;
  }
  if (needRoot(ctx, 'refresh')) return 1;
  ctx.state.os.pkg.refreshedAt = ctx.vfs.now();
  addHistory(ctx, 'refresh-publishers', names.join(' ') || 'all');
  return 0;
}

function pkgFreeze(ctx, args, un) {
  const os = ctx.state.os;
  const names = args.filter((a) => !a.startsWith('-'));
  if (!un && !names.length) {
    const fr = Object.keys(os.pkg.frozen);
    if (fr.length) {
      ctx.out(`${pad('NAME', 40)}VERSION\n`);
      for (const n of fr) ctx.out(`${pad(n, 40)}${verOf(os, n)}\n`);
    }
    return 0;
  }
  if (needRoot(ctx, un ? 'unfreeze' : 'freeze')) return 1;
  for (const pat of names) {
    const hit = matchNames(os, pat, Object.keys(os.pkg.installed));
    if (!hit.length) {
      ctx.err(`pkg ${un ? 'unfreeze' : 'freeze'}: no packages matching '${pat}' installed\n`);
      return 1;
    }
    for (const n of hit) {
      if (un) delete os.pkg.frozen[n];
      else {
        os.pkg.frozen[n] = true;
        ctx.out(`${n} was frozen at ${verOf(os, n)}\n`);
      }
    }
  }
  return 0;
}

export async function pkg(ctx, args) {
  const g = [];
  let i = 0;
  while (i < args.length && args[i].startsWith('-') && args[i] !== '--') {
    g.push(args[i]);
    i++;
  }
  const [sub, ...rest] = args.slice(i);
  if (!sub) {
    ctx.err('Usage:\n        pkg [options] command [cmd_options] [operands]\n\nThe following commands are supported:\n\nPackage Information     : list, info, search, contents, history\nPackage Installation    : install, uninstall, update, verify, fix\nPublisher Management    : publisher, set-publisher, unset-publisher, refresh\n');
    return 2;
  }
  const t = {
    list: pkgList, info: pkgInfo, install: pkgInstall, uninstall: pkgUninstall, update: pkgUpdate, search: pkgSearch, publisher: pkgPublisher,
    'set-publisher': pkgSetPublisher, verify: pkgVerify, fix: pkgFix, contents: pkgContents, history: pkgHistory,
    freeze: (c, a) => pkgFreeze(c, a, false), unfreeze: (c, a) => pkgFreeze(c, a, true),
    refresh: pkgRefresh,
  };
  if (!t[sub]) {
    ctx.err(`pkg: unknown subcommand '${sub}'\n\nTry pkg --help for more information.\n`);
    return 2;
  }
  if (sub === 'install' || sub === 'update' || sub === 'uninstall') return t[sub](ctx, [...g, ...rest]);
  return t[sub](ctx, rest);
}
