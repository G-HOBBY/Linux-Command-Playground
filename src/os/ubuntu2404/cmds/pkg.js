// apt, apt-get, apt-cache, apt-mark, dpkg, dpkg-query, snap
import { PKGS, FILE_BODY, PKG_SERVICES, UPGRADE_REPO } from '../pkgs.js';
import { thousands, isRoot, appendLog, iso, isoDay, clock, tzAbbr, p2, parts, logEvent, addProc, table, yesDefault } from '../lib.js';

const MIRROR = 'http://archive.ubuntu.com/ubuntu';
const HEAD = 'Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n';
const LOCK = 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?\n';

export const isInst = (st, n) => st.os.packages[n]?.status === 'ii';
const candVer = (st, n) => st.os.upgradable[n] ?? st.os.packages[n]?.ver ?? PKGS[n].ver;
const nUpgradable = (st) => Object.keys(st.os.upgradable).filter((n) => isInst(st, n)).length;

// apt의 SizeToStr 규칙(SI 단위)
export function aptSize(bytes) {
  let v = bytes;
  const u = ['B', 'kB', 'MB', 'GB'];
  for (let i = 0; i < u.length; i++, v /= 1000) {
    if (v < 100 && i > 0) return `${v.toFixed(1)} ${u[i]}`;
    if (v < 10000) return `${thousands(Math.round(v))} ${u[i]}`;
  }
  return `${thousands(Math.round(v))} GB`;
}

function wrapList(names) {
  const lines = [];
  let cur = ' ';
  for (const n of names) {
    if (cur.length + n.length + 1 > 78) {
      lines.push(cur);
      cur = ' ';
    }
    cur += ' ' + n;
  }
  lines.push(cur);
  return lines.join('\n') + '\n';
}

function depClosure(names, seen = new Set()) {
  for (const n of names) {
    if (seen.has(n)) continue;
    seen.add(n);
    depClosure(PKGS[n]?.deps ?? [], seen);
  }
  return seen;
}

function dependents(st, targets) {
  const out = new Set(targets);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [n, rec] of Object.entries(st.os.packages)) {
      if (rec.status !== 'ii' || out.has(n)) continue;
      if ((PKGS[n]?.deps ?? []).some((d) => out.has(d))) {
        out.add(n);
        changed = true;
      }
    }
  }
  return [...out];
}

function stamps(ctx) {
  const x = parts(ctx.vfs.now(), ctx.state.tz);
  return `${x.year}-${p2(x.mo)}-${p2(x.day)}  ${x.hh}:${x.mm}:${x.ss}`;
}

function aptLog(ctx, cmdline, block) {
  const start = stamps(ctx);
  appendLog(ctx.vfs, '/var/log/apt/history.log', `Start-Date: ${start}\nCommandline: ${cmdline}\nRequested-By: ${ctx.state.os.stack[0]?.user ?? 'ubuntu'} (${ctx.state.users[ctx.state.os.stack[0]?.user ?? 'ubuntu'].uid})\n${block}\nEnd-Date: ${start}\n\n`, 'root', 'root', 0o644);
}

function dpkgLog(ctx, action, name, a, b) {
  appendLog(ctx.vfs, '/var/log/dpkg.log', `${iso(ctx.vfs.now(), ctx.state.tz)} ${action} ${name}:${PKGS[name].arch} ${a} ${b}\n`, 'root', 'root', 0o644);
}

// ---- 설치, 제거가 상태에 미치는 영향 ----
function makeFiles(ctx, name) {
  const { vfs } = ctx;
  const p = PKGS[name];
  for (const f of p.files) {
    if (vfs.stat(f, '/')) continue;
    vfs.mkdirp(f.slice(0, f.lastIndexOf('/')) || '/', '/');
    const exe = /^\/usr\/(s?bin|lib\/postgresql)/.test(f);
    vfs.writeFile(f, '/', FILE_BODY[f] ?? (exe ? '\x7fELF' : ''), { mode: exe ? 0o755 : 0o644 });
  }
}

function removeFiles(ctx, name, purge) {
  const { vfs } = ctx;
  for (const f of PKGS[name].files) {
    if (!purge && f.startsWith('/etc/')) continue;
    if (vfs.stat(f, '/', false)) vfs.remove(f, '/');
  }
}

export function addService(ctx, pkgName) {
  const def = PKG_SERVICES[pkgName] ?? PKG_SERVICES[PKGS[pkgName]?.svc];
  const key = PKGS[pkgName]?.svc;
  if (!key || !PKG_SERVICES[key]) return;
  const d = PKG_SERVICES[key];
  const { state } = ctx;
  if (state.os.services[d.unit]) return;
  const enabled = d.defaultEnabled !== false;
  const sv = {
    unit: d.unit, desc: d.desc, file: `/usr/lib/systemd/system/${d.unit}.service`, enabled, active: enabled ? 'active' : 'inactive', sub: enabled ? (d.oneshot ? 'exited' : 'running') : 'dead',
    pid: null, user: d.user, cmd: d.cmd, listen: d.listen, docs: d.docs ?? [], tasks: d.tasks, mem: d.mem, preset: 'enabled', masked: false, sysv: Boolean(d.sysv), oneshot: Boolean(d.oneshot), trig: null, before: d.before,
  };
  state.os.services[d.unit] = sv;
  void def;
  if (enabled) startUnit(ctx, sv);
}

export function startUnit(ctx, sv) {
  const { state } = ctx;
  logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${sv.unit}.service`, msg: `Starting ${sv.unit}.service - ${sv.desc}...` });
  if (sv.cmd && !sv.oneshot) sv.pid = addProc(ctx, { user: sv.user, cmd: sv.cmd, stat: 'Ss', vsz: 55000, rss: 6500 });
  else sv.pid = null;
  sv.active = 'active';
  sv.sub = sv.oneshot ? 'exited' : 'running';
  sv.since = ctx.vfs.now().getTime();
  logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${sv.unit}.service`, msg: `Started ${sv.unit}.service - ${sv.desc}.` });
  void state;
}

export function stopUnit(ctx, sv, { quiet = false } = {}) {
  const { state } = ctx;
  if (!quiet) logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${sv.unit}.service`, msg: `Stopping ${sv.unit}.service - ${sv.desc}...` });
  if (sv.pid) state.os.procs = state.os.procs.filter((p) => p.pid !== sv.pid && p.ppid !== sv.pid);
  sv.pid = null;
  sv.active = 'inactive';
  sv.sub = 'dead';
  sv.since = ctx.vfs.now().getTime();
  if (!quiet) logEvent(ctx, { ident: 'systemd', pid: 1, unit: `${sv.unit}.service`, msg: `Stopped ${sv.unit}.service - ${sv.desc}.` });
}

function doInstall(ctx, name, auto) {
  const { state, vfs } = ctx;
  const p = PKGS[name];
  const cur = state.os.packages[name];
  const wasRc = cur?.status === 'rc';
  state.os.packages[name] = { ver: p.ver, status: 'ii', auto: cur && cur.status === 'ii' ? cur.auto : auto, hold: false };
  makeFiles(ctx, name);
  if (p.files.some((f) => f === '/etc/nginx/sites-available/default') && !vfs.stat('/etc/nginx/sites-enabled/default', '/', false)) {
    vfs.mkdirp('/etc/nginx/sites-enabled', '/');
    vfs.symlink('/etc/nginx/sites-enabled/default', '/etc/nginx/sites-available/default');
  }
  state.os.disk.rootUsed += p.inst;
  state.os.dbFiles = (state.os.dbFiles ?? 71243) + p.files.length + 8;
  if (p.svc) addService(ctx, name);
  void wasRc;
}

function doRemove(ctx, name, purge) {
  const { state } = ctx;
  const p = PKGS[name];
  const sv = p.svc ? state.os.services[PKG_SERVICES[p.svc]?.unit] : null;
  if (sv && !purge || (sv && purge && state.os.packages[name].status === 'ii')) {
    stopUnit(ctx, sv);
    delete state.os.services[sv.unit];
  }
  const wasInst = state.os.packages[name].status === 'ii';
  removeFiles(ctx, name, purge);
  if (purge) delete state.os.packages[name];
  else state.os.packages[name].status = 'rc';
  if (wasInst) state.os.disk.rootUsed = Math.max(0, state.os.disk.rootUsed - p.inst);
  state.os.dbFiles = Math.max(0, (state.os.dbFiles ?? 71243) - p.files.length - 8);
}

const NEEDRESTART = 'Scanning processes...\nScanning linux images...\n\nRunning kernel seems to be up-to-date.\n\nNo services need to be restarted.\n\nNo containers need to be restarted.\n\nNo user sessions are running outdated binaries.\n\nNo VM guests are running outdated hypervisor (qemu) binaries on this host.\n';

// ---- apt 본체 ----
function parseOpts(args) {
  const o = { yes: false, sim: false, quiet: 0, reinstall: false, names: [], bad: null };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-y' || a === '--yes' || a === '--assume-yes') o.yes = true;
    else if (a === '-s' || a === '--simulate' || a === '--dry-run' || a === '--just-print') o.sim = true;
    else if (a === '-q' || a === '-qq' || a === '--quiet') o.quiet++;
    else if (a === '--reinstall') o.reinstall = true;
    else if (a === '-o' || a === '-t' || a === '-c') i++;
    else if (['--no-install-recommends', '--no-install-suggests', '-f', '--fix-broken', '--fix-missing', '--purge', '--auto-remove', '--autoremove', '-V', '--allow-downgrades', '--only-upgrade', '--installed', '--upgradable', '--all-versions', '-a', '--no-upgrade', '--allow-change-held-packages', '--with-new-pkgs', '--ignore-hold'].includes(a)) {
      if (a === '--purge') o.purge = true;
      if (a === '--installed') o.installed = true;
      if (a === '--upgradable') o.upgradable = true;
      if (a === '--all-versions') o.allVersions = true;
      if (a === '--allow-change-held-packages' || a === '--ignore-hold') o.allowHeld = true;
    } else if (a.startsWith('-') && a.length > 1) o.bad ??= a;
    else o.names.push(a);
  }
  return o;
}

async function confirm(ctx, o, text) {
  if (o.yes) return true;
  const a = await ctx.ask(text);
  return yesDefault(a);
}

async function aptInstall(ctx, o, cmdline, cmd) {
  const { state } = ctx;
  const req = [];
  for (const arg of o.names) {
    if (/\.deb$/.test(arg) || arg.startsWith('./') || arg.startsWith('/')) {
      if (!ctx.vfs.stat(arg, state.cwd)) {
        ctx.err(`E: Unsupported file ${arg} given on commandline\n`);
        return 100;
      }
      ctx.err(`E: ${arg}: .deb 파일의 내용을 시뮬레이터가 해석하지 않으므로 지원하지 않습니다\n`);
      return 100;
    }
    const [n, ver] = arg.split('=');
    if (!PKGS[n]) {
      ctx.err(`E: Unable to locate package ${n}\n`);
      return 100;
    }
    if (ver !== undefined && ver !== candVer(state, n)) {
      ctx.err(`E: Version '${ver}' for '${n}' was not found\n`);
      return 100;
    }
    req.push(n);
  }
  ctx.out(HEAD);
  const fresh = [];
  const order = (n, seen = new Set()) => {
    if (seen.has(n)) return;
    seen.add(n);
    for (const d of PKGS[n].deps) order(d, seen);
    if (!isInst(state, n) || (o.reinstall && req.includes(n))) {
      if (!fresh.includes(n)) fresh.push(n);
    }
  };
  for (const n of req) order(n);
  const same = req.filter((n) => isInst(state, n) && !o.reinstall);
  for (const n of same) {
    const up = state.os.upgradable[n];
    if (up && cmd === 'install') {
      if (!fresh.includes(n)) fresh.push(n);
    } else ctx.out(`${n} is already the newest version (${state.os.packages[n].ver}).\n`);
  }
  const reinst = o.reinstall ? req.filter((n) => isInst(state, n)) : [];
  const newPk = fresh.filter((n) => !isInst(state, n));
  const upg = fresh.filter((n) => isInst(state, n) && state.os.upgradable[n] && !reinst.includes(n));
  const todo = fresh;
  const notUp = nUpgradable(state) - upg.length;
  if (!todo.length) {
    ctx.out(`0 upgraded, 0 newly installed, 0 to remove and ${nUpgradable(state)} not upgraded.\n`);
    return 0;
  }
  const extra = newPk.filter((n) => !req.includes(n));
  if (extra.length) ctx.out(`The following additional packages will be installed:\n${wrapList(extra)}`);
  if (newPk.length) ctx.out(`The following NEW packages will be installed:\n${wrapList(newPk)}`);
  if (upg.length) ctx.out(`The following packages will be upgraded:\n${wrapList(upg)}`);
  if (reinst.length) ctx.out(`The following packages will be REinstalled:\n${wrapList(reinst)}`);
  ctx.out(`${upg.length} upgraded, ${newPk.length} newly installed, ${reinst.length ? `${reinst.length} reinstalled, ` : ''}0 to remove and ${notUp} not upgraded.\n`);
  const dl = todo.reduce((s, n) => s + (PKGS[n].dl || 400), 0) * 1000;
  const disk = newPk.reduce((s, n) => s + PKGS[n].inst, 0) * 1024;
  ctx.out(`Need to get ${aptSize(dl)} of archives.\nAfter this operation, ${aptSize(disk)} of additional disk space will be used.\n`);
  if (o.sim) {
    for (const n of todo) ctx.out(`Inst ${n} (${PKGS[n].ver} Ubuntu:24.04/${PKGS[n].repo.split(',')[0]} [${PKGS[n].arch}])\n`);
    for (const n of todo) ctx.out(`Conf ${n} (${PKGS[n].ver} Ubuntu:24.04/${PKGS[n].repo.split(',')[0]} [${PKGS[n].arch}])\n`);
    return 0;
  }
  if (!(await confirm(ctx, o, 'Do you want to continue? [Y/n] '))) {
    ctx.out('Abort.\n');
    return 1;
  }
  todo.forEach((n, i) => ctx.out(`Get:${i + 1} ${MIRROR} ${PKGS[n].repo.split(',')[0]}/main amd64 ${n} ${PKGS[n].arch === 'all' ? 'all' : 'amd64'} ${PKGS[n].ver} [${aptSize((PKGS[n].dl || 400) * 1000)}]\n`));
  ctx.out(`Fetched ${aptSize(dl)} in 1s (${aptSize(dl)}/s)\n`);
  const db = state.os.dbFiles ?? 71243;
  const lines = [];
  todo.forEach((n, i) => {
    const isNew = !isInst(state, n);
    ctx.out(`${isNew ? `Selecting previously unselected package ${n}.\n` : ''}${i === 0 ? `(Reading database ... ${thousands(db)} files and directories currently installed.)\n` : ''}Preparing to unpack .../${n}_${PKGS[n].ver.replace(/^\d+:/, '')}_${PKGS[n].arch}.deb ...\n${isNew ? 'Unpacking' : 'Unpacking'} ${n} (${PKGS[n].ver}) ${isNew ? '' : `over (${state.os.packages[n].ver}) `}...\n`);
  });
  for (const n of todo) {
    const isNew = !isInst(state, n);
    ctx.out(`Setting up ${n} (${PKGS[n].ver}) ...\n`);
    const prev = state.os.packages[n]?.ver;
    doInstall(ctx, n, !req.includes(n));
    if (state.os.upgradable[n]) delete state.os.upgradable[n];
    dpkgLog(ctx, isNew ? 'install' : 'upgrade', n, isNew ? '<none>' : prev, PKGS[n].ver);
    lines.push(`${n}:${PKGS[n].arch} (${PKGS[n].ver}${req.includes(n) ? '' : ', automatic'})`);
    if (PKG_SERVICES[PKGS[n].svc]?.sysv && isNew) {
      /* 패키지 설치 스크립트가 서비스를 시작하는 줄은 apt 출력에 나오지 않는다 */
    }
  }
  ctx.out('Processing triggers for man-db (2.12.0-4build2) ...\n');
  ctx.out(NEEDRESTART);
  aptLog(ctx, cmdline, `${newPk.length ? 'Install' : 'Upgrade'}: ${lines.join(', ')}`);
  return 0;
}

async function aptRemove(ctx, o, cmdline, purge) {
  const { state } = ctx;
  const req = [];
  for (const n of o.names) {
    if (!PKGS[n]) {
      ctx.err(`E: Unable to locate package ${n}\n`);
      return 100;
    }
    req.push(n);
  }
  ctx.out(HEAD);
  const present = req.filter((n) => state.os.packages[n] && (state.os.packages[n].status === 'ii' || (purge && state.os.packages[n].status === 'rc')));
  for (const n of req.filter((x) => !present.includes(x))) ctx.out(`Package '${n}' is not installed, so not removed\n`);
  if (!present.length) {
    ctx.out(`0 upgraded, 0 newly installed, 0 to remove and ${nUpgradable(state)} not upgraded.\n`);
    return 0;
  }
  const protectedPkg = present.find((n) => PKGS[n].priority === 'required' || ['systemd', 'apt', 'sudo', 'dpkg', 'libc6'].includes(n));
  if (protectedPkg) {
    ctx.err('E: Removing essential system-critical packages is not permitted. This might break the system.\n');
    return 100;
  }
  const all = dependents(state, present.filter((n) => state.os.packages[n].status === 'ii'));
  const rmList = [...new Set([...all, ...present])];
  const orphans = Object.entries(state.os.packages)
    .filter(([n, r]) => r.status === 'ii' && r.auto && !r.base && !rmList.includes(n))
    .map(([n]) => n)
    .filter((n) => !activeNeeded(state, n, rmList));
  if (orphans.length) ctx.out(`The following packages were automatically installed and are no longer required:\n${wrapList(orphans)}Use 'apt autoremove' to remove ${orphans.length > 1 ? 'them' : 'it'}.\n`);
  const star = (n) => (purge ? `${n}*` : n);
  ctx.out(`The following packages will be REMOVED:\n${wrapList(rmList.map(star))}`);
  ctx.out(`0 upgraded, 0 newly installed, ${rmList.length} to remove and ${nUpgradable(state)} not upgraded.\n`);
  const freed = rmList.filter((n) => state.os.packages[n].status === 'ii').reduce((s, n) => s + PKGS[n].inst, 0) * 1024;
  if (freed) ctx.out(`After this operation, ${aptSize(freed)} disk space will be freed.\n`);
  if (o.sim) {
    for (const n of rmList) ctx.out(`Remv ${n} [${state.os.packages[n].ver}]\n`);
    return 0;
  }
  if (!(await confirm(ctx, o, 'Do you want to continue? [Y/n] '))) {
    ctx.out('Abort.\n');
    return 1;
  }
  ctx.out(`(Reading database ... ${thousands(state.os.dbFiles ?? 71243)} files and directories currently installed.)\n`);
  const lines = [];
  for (const n of rmList) {
    const wasInst = state.os.packages[n].status === 'ii';
    if (wasInst) ctx.out(`Removing ${n} (${state.os.packages[n].ver}) ...\n`);
    if (purge) ctx.out(`Purging configuration files for ${n} (${state.os.packages[n].ver}) ...\n`);
    dpkgLog(ctx, purge ? 'purge' : 'remove', n, state.os.packages[n].ver, '<none>');
    lines.push(`${n}:${PKGS[n].arch} (${state.os.packages[n].ver})`);
    doRemove(ctx, n, purge);
  }
  ctx.out('Processing triggers for man-db (2.12.0-4build2) ...\n');
  aptLog(ctx, cmdline, `${purge ? 'Purge' : 'Remove'}: ${lines.join(', ')}`);
  return 0;
}

function activeNeeded(state, name, removing) {
  const keep = Object.entries(state.os.packages).filter(([n, r]) => r.status === 'ii' && !r.auto && !removing.includes(n)).map(([n]) => n);
  return depClosure(keep).has(name);
}

async function aptAutoremove(ctx, o, cmdline) {
  const { state } = ctx;
  ctx.out(HEAD);
  const orphans = Object.entries(state.os.packages)
    .filter(([n, r]) => r.status === 'ii' && r.auto && !r.base && !activeNeeded(state, n, []))
    .map(([n]) => n);
  if (!orphans.length) {
    ctx.out(`0 upgraded, 0 newly installed, 0 to remove and ${nUpgradable(state)} not upgraded.\n`);
    return 0;
  }
  ctx.out(`The following packages will be REMOVED:\n${wrapList(o.purge ? orphans.map((n) => `${n}*`) : orphans)}`);
  ctx.out(`0 upgraded, 0 newly installed, ${orphans.length} to remove and ${nUpgradable(state)} not upgraded.\n`);
  const freed = orphans.reduce((s, n) => s + PKGS[n].inst, 0) * 1024;
  ctx.out(`After this operation, ${aptSize(freed)} disk space will be freed.\n`);
  if (o.sim) return 0;
  if (!(await confirm(ctx, o, 'Do you want to continue? [Y/n] '))) {
    ctx.out('Abort.\n');
    return 1;
  }
  ctx.out(`(Reading database ... ${thousands(state.os.dbFiles ?? 71243)} files and directories currently installed.)\n`);
  const lines = [];
  for (const n of orphans) {
    ctx.out(`Removing ${n} (${state.os.packages[n].ver}) ...\n`);
    dpkgLog(ctx, 'remove', n, state.os.packages[n].ver, '<none>');
    lines.push(`${n}:${PKGS[n].arch} (${state.os.packages[n].ver})`);
    doRemove(ctx, n, Boolean(o.purge));
  }
  ctx.out('Processing triggers for man-db (2.12.0-4build2) ...\n');
  aptLog(ctx, cmdline, `Remove: ${lines.join(', ')}`);
  return 0;
}

async function aptUpgrade(ctx, o, cmdline, label) {
  const { state } = ctx;
  ctx.out(HEAD + 'Calculating upgrade... Done\n');
  const all = Object.keys(state.os.upgradable).filter((n) => isInst(state, n));
  const kept = all.filter((n) => state.os.packages[n].hold);
  const list = all.filter((n) => !state.os.packages[n].hold);
  if (kept.length) ctx.out(`The following packages have been kept back:\n${wrapList(kept)}`);
  if (!list.length) {
    ctx.out(`0 upgraded, 0 newly installed, 0 to remove and ${kept.length} not upgraded.\n`);
    return 0;
  }
  ctx.out(`The following packages will be upgraded:\n${wrapList(list)}`);
  ctx.out(`${list.length} upgraded, 0 newly installed, 0 to remove and ${kept.length} not upgraded.\n`);
  const dl = list.length * 1800 * 1000;
  ctx.out(`Need to get ${aptSize(dl)} of archives.\nAfter this operation, ${aptSize(list.length * 4096)} of additional disk space will be used.\n`);
  if (o.sim) {
    for (const n of list) ctx.out(`Inst ${n} [${state.os.packages[n].ver}] (${state.os.upgradable[n]} Ubuntu:24.04/${UPGRADE_REPO.split(',').join(', Ubuntu:24.04/')} [${PKGS[n].arch}])\n`);
    for (const n of list) ctx.out(`Conf ${n} (${state.os.upgradable[n]} Ubuntu:24.04/${UPGRADE_REPO.split(',').join(', Ubuntu:24.04/')} [${PKGS[n].arch}])\n`);
    return 0;
  }
  if (!(await confirm(ctx, o, 'Do you want to continue? [Y/n] '))) {
    ctx.out('Abort.\n');
    return 1;
  }
  list.forEach((n, i) => ctx.out(`Get:${i + 1} ${MIRROR} noble-updates/main amd64 ${n} ${PKGS[n].arch} ${state.os.upgradable[n]} [1,800 kB]\n`));
  ctx.out(`Fetched ${aptSize(dl)} in 1s (${aptSize(dl)}/s)\n(Reading database ... ${thousands(state.os.dbFiles ?? 71243)} files and directories currently installed.)\n`);
  for (const n of list) ctx.out(`Preparing to unpack .../${n}_${state.os.upgradable[n]}_${PKGS[n].arch}.deb ...\nUnpacking ${n} (${state.os.upgradable[n]}) over (${state.os.packages[n].ver}) ...\n`);
  const lines = [];
  for (const n of list) {
    ctx.out(`Setting up ${n} (${state.os.upgradable[n]}) ...\n`);
    dpkgLog(ctx, 'upgrade', n, state.os.packages[n].ver, state.os.upgradable[n]);
    lines.push(`${n}:${PKGS[n].arch} (${state.os.packages[n].ver}, ${state.os.upgradable[n]})`);
    state.os.packages[n].ver = state.os.upgradable[n];
    delete state.os.upgradable[n];
  }
  ctx.out('Processing triggers for man-db (2.12.0-4build2) ...\n');
  ctx.out(NEEDRESTART);
  aptLog(ctx, cmdline, `Upgrade: ${lines.join(', ')}`);
  void label;
  return 0;
}

function aptUpdate(ctx, o) {
  const { state } = ctx;
  if (!isRoot(ctx)) {
    ctx.err('Reading package lists... Done\nE: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nW: Problem unlinking the file /var/cache/apt/pkgcache.bin - RemoveCaches (13: Permission denied)\nW: Problem unlinking the file /var/cache/apt/srcpkgcache.bin - RemoveCaches (13: Permission denied)\n');
    return 100;
  }
  const first = !state.os.listsFresh;
  const sec = 'http://security.ubuntu.com/ubuntu';
  const rows = [['Hit', MIRROR, 'noble'], [first ? 'Get' : 'Hit', MIRROR, 'noble-updates'], [first ? 'Get' : 'Hit', MIRROR, 'noble-backports'], [first ? 'Get' : 'Hit', sec, 'noble-security']];
  if (!o.quiet) rows.forEach(([k, u, s], i) => ctx.out(`${k}:${i + 1} ${u} ${s} InRelease${k === 'Get' ? ' [126 kB]' : ''}\n`));
  if (first && !o.quiet) ctx.out('Fetched 378 kB in 1s (408 kB/s)\n');
  state.os.listsFresh = true;
  ctx.out(HEAD);
  const n = nUpgradable(state);
  if (n === 0) ctx.out('All packages are up to date.\n');
  else ctx.out(`${n} package${n > 1 ? 's' : ''} can be upgraded. Run 'apt list --upgradable' to see ${n > 1 ? 'them' : 'it'}.\n`);
  return 0;
}

// ---- 조회 명령 ----
const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');

function aptListLine(st, n) {
  const p = PKGS[n];
  const rec = st.os.packages[n];
  const inst = rec?.status === 'ii';
  const up = inst && st.os.upgradable[n];
  const repo = up ? UPGRADE_REPO : p.repo;
  const ver = up ? st.os.upgradable[n] : (inst ? rec.ver : p.ver);
  let tag = '';
  if (up) tag = ` [upgradable from: ${rec.ver}]`;
  else if (inst) tag = rec.auto ? ' [installed,automatic]' : ' [installed]';
  return `${n}/${repo}${inst && !up ? ',now' : ''} ${ver} ${p.arch}${tag}`;
}

function aptList(ctx, o) {
  const { state } = ctx;
  if (!ctx.isTty) ctx.err('\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n');
  ctx.out('Listing... Done\n');
  let names = Object.keys(PKGS).sort();
  if (o.installed) names = names.filter((n) => isInst(state, n));
  if (o.upgradable) names = names.filter((n) => isInst(state, n) && state.os.upgradable[n]);
  if (o.names.length) {
    const res = o.names.map(globRe);
    names = names.filter((n) => res.some((r) => r.test(n)));
  }
  for (const n of names) ctx.out(aptListLine(state, n) + '\n');
  return 0;
}

function aptSearch(ctx, o) {
  const { state } = ctx;
  if (!o.names.length) {
    ctx.err('E: You must give at least one search pattern\n');
    return 100;
  }
  if (!ctx.isTty) ctx.err('\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n');
  ctx.out('Sorting... Done\nFull Text Search... Done\n');
  let res;
  try {
    res = o.names.map((s) => new RegExp(s, 'i'));
  } catch {
    ctx.err(`E: Regex compilation error - Invalid regular expression\n`);
    return 100;
  }
  for (const n of Object.keys(PKGS).sort()) {
    const p = PKGS[n];
    if (!res.every((r) => r.test(n) || r.test(p.desc) || r.test(p.long.join(' ')))) continue;
    const line = aptListLine(state, n);
    ctx.out(`${line}\n  ${p.desc}\n\n`);
  }
  return 0;
}

function showText(st, n) {
  const p = PKGS[n];
  const rec = st.os.packages[n];
  const inst = rec?.status === 'ii';
  const ver = st.os.upgradable[n] && inst ? st.os.upgradable[n] : (inst ? rec.ver : p.ver);
  const desc = [p.desc, ...(p.long.length ? p.long : [])].map((l, i) => (i === 0 ? l : ` ${l}`)).join('\n');
  return `Package: ${n}
Version: ${ver}
Priority: ${p.priority}
Section: ${p.section}
Origin: Ubuntu
Maintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>
Bugs: https://bugs.launchpad.net/ubuntu/+filebug
Installed-Size: ${thousands(p.inst)} kB
${p.deps.length ? `Depends: ${p.deps.join(', ')}\n` : ''}${p.homepage ? `Homepage: ${p.homepage}\n` : ''}Download-Size: ${aptSize((p.dl || 400) * 1000)}
${inst && !rec.auto ? 'APT-Manual-Installed: yes\n' : ''}APT-Sources: ${MIRROR} ${p.repo.split(',')[0]}/main amd64 Packages
Description: ${desc}
`;
}

function aptShow(ctx, o) {
  let st = 0;
  for (const n of o.names) {
    if (!PKGS[n]) {
      ctx.err(`N: Unable to locate package ${n}\nE: No packages found\n`);
      st = 100;
    } else ctx.out(showText(ctx.state, n) + '\n');
  }
  return st;
}

function aptPolicy(ctx, o) {
  const { state } = ctx;
  for (const n of o.names) {
    const p = PKGS[n];
    if (!p) {
      ctx.err(`N: Unable to locate package ${n}\n`);
      continue;
    }
    const rec = state.os.packages[n];
    const inst = rec?.status === 'ii';
    const cand = candVer(state, n);
    const repo = state.os.upgradable[n] ? UPGRADE_REPO : p.repo;
    const lines = repo.split(',').map((r) => `        500 ${r.includes('security') ? 'http://security.ubuntu.com/ubuntu' : MIRROR} ${r}/main amd64 Packages\n`).join('');
    ctx.out(`${n}:\n  Installed: ${inst ? rec.ver : '(none)'}\n  Candidate: ${cand}\n  Version table:\n`);
    if (inst && state.os.upgradable[n]) ctx.out(`     ${cand} 500\n${lines} *** ${rec.ver} 100\n        100 /var/lib/dpkg/status\n     ${p.ver} 500\n        500 ${MIRROR} noble/main amd64 Packages\n`);
    else ctx.out(`${inst ? ' *** ' : '     '}${cand} ${inst ? 500 : 500}\n${lines}${inst ? '        100 /var/lib/dpkg/status\n' : ''}`);
  }
  return 0;
}

function aptDepends(ctx, o) {
  for (const n of o.names) {
    const p = PKGS[n];
    if (!p) {
      ctx.err(`E: No packages found\n`);
      return 100;
    }
    ctx.out(`${n}\n${[...p.deps, 'libc6'].map((d) => `  Depends: ${d}`).join('\n')}\n`);
  }
  return 0;
}

function aptMark(ctx, args) {
  const { state } = ctx;
  const [sub, ...names] = args;
  const inst = Object.entries(state.os.packages).filter(([, r]) => r.status === 'ii');
  if (sub === 'showmanual') for (const [n] of inst.filter(([, r]) => !r.auto).sort()) ctx.out(n + '\n');
  else if (sub === 'showauto') for (const [n] of inst.filter(([, r]) => r.auto).sort()) ctx.out(n + '\n');
  else if (sub === 'showhold') for (const [n] of inst.filter(([, r]) => r.hold)) ctx.out(n + '\n');
  else if (['hold', 'unhold', 'manual', 'auto'].includes(sub)) {
    if (!isRoot(ctx)) {
      ctx.err('E: Could not open file /var/lib/apt/extended_states - open (13: Permission denied)\n');
      return 100;
    }
    for (const n of names) {
      const r = state.os.packages[n];
      if (!r || r.status !== 'ii') {
        ctx.err(`E: Can not find package '${n}'.\n`);
        return 100;
      }
      if (sub === 'hold') { r.hold = true; ctx.out(`${n} set on hold.\n`); }
      else if (sub === 'unhold') { r.hold = false; ctx.out(`Canceled hold on ${n}.\n`); }
      else if (sub === 'manual') { r.auto = false; ctx.out(`${n} set to manually installed.\n`); }
      else { r.auto = true; ctx.out(`${n} set to automatically installed.\n`); }
    }
  } else {
    ctx.err('Usage: apt-mark [options] {auto|manual} pkg1 [pkg2 ...]\n');
    return 100;
  }
  return 0;
}

const APT_USAGE = `apt 2.7.14build2 (amd64)
Usage: apt [options] command

apt is a commandline package manager and provides commands for
searching and managing as well as querying information about packages.
It provides the same functionality as the specialized APT tools,
like apt-get and apt-cache, but enables options more suitable for
interactive use by default.

Most used commands:
  list - list packages based on package names
  search - search in package descriptions
  show - show package details
  install - install packages
  reinstall - reinstall packages
  remove - remove packages
  autoremove - Remove automatically all unused packages
  update - update list of available packages
  upgrade - upgrade the system by installing/upgrading packages
  full-upgrade - upgrade the system by removing/installing/upgrading packages
  edit-sources - edit the source information file
  satisfy - satisfy dependency strings

See apt(8) for more information about the available commands.
Configuration options and syntax is detailed in apt.conf(5).
Information about how to configure sources can be found in sources.list(5).
Package and version choices can be expressed via apt_preferences(5).
Security details are available in apt-secure(8).
                                        This APT has Super Cow Powers.
`;

function aptMain(tool) {
  return async (ctx, args) => {
    const first = args.findIndex((a) => !a.startsWith('-'));
    if (first < 0) {
      if (args.includes('--version') || args.includes('-v')) {
        ctx.out('apt 2.7.14build2 (amd64)\n');
        return 0;
      }
      if (tool === 'apt') ctx.out(APT_USAGE);
      else ctx.out(`apt ${tool === 'apt-get' ? '2.7.14build2' : '2.7.14build2'} (amd64)\nUsage: ${tool} [options] command\n`);
      return tool === 'apt' ? 0 : 1;
    }
    const cmd = args[first];
    const o = parseOpts([...args.slice(0, first), ...args.slice(first + 1)]);
    if (o.bad) {
      ctx.err(`E: Command line option '${o.bad}' [from ${o.bad}] is not understood in combination with the other options.\n`);
      return 100;
    }
    const cmdline = `${tool} ${args.join(' ')}`;
    const writes = ['install', 'reinstall', 'remove', 'purge', 'autoremove', 'upgrade', 'full-upgrade', 'dist-upgrade', 'autoclean', 'clean', 'update', 'autopurge'];
    if (writes.includes(cmd) && !isRoot(ctx) && cmd !== 'update' && !o.sim) {
      ctx.err(LOCK);
      return 100;
    }
    switch (cmd) {
      case 'update': return aptUpdate(ctx, o);
      case 'upgrade': return aptUpgrade(ctx, o, cmdline);
      case 'full-upgrade':
      case 'dist-upgrade': return aptUpgrade(ctx, o, cmdline, 'full');
      case 'install':
        if (!o.names.length) return tool === 'apt' ? 0 : 0;
        return aptInstall(ctx, o, cmdline, 'install');
      case 'reinstall': return aptInstall(ctx, { ...o, reinstall: true }, cmdline, 'install');
      case 'remove': return aptRemove(ctx, o, cmdline, Boolean(o.purge));
      case 'purge': return aptRemove(ctx, o, cmdline, true);
      case 'autoremove':
      case 'autopurge': return aptAutoremove(ctx, { ...o, purge: o.purge || cmd === 'autopurge' }, cmdline);
      case 'clean':
      case 'autoclean':
        if (cmd === 'autoclean') ctx.out(HEAD);
        return 0;
      case 'list': return aptList(ctx, o);
      case 'search': return aptSearch(ctx, o);
      case 'show': return aptShow(ctx, o);
      case 'policy': return aptPolicy(ctx, o);
      case 'depends': return aptDepends(ctx, o);
      case 'rdepends': return aptRdepends(ctx, o);
      case 'check':
        if (tool !== 'apt-get') break;
        ctx.out(HEAD);
        return 0;
      case 'download':
      case 'source':
      case 'build-dep':
      case 'edit-sources':
      case 'satisfy':
      case 'changelog':
        ctx.err(`E: ${tool} ${cmd}: 시뮬레이터는 저장소 파일을 받거나 소스를 다루지 않아 지원하지 않습니다\n`);
        return 100;
      default:
        break;
    }
    ctx.err(`E: Invalid operation ${cmd}\n`);
    return 100;
  };
}

function aptRdepends(ctx, o) {
  const { state } = ctx;
  let st = 0;
  for (const n of o.names) {
    if (!PKGS[n]) {
      ctx.err(`E: No packages found\n`);
      st = 100;
      continue;
    }
    const rev = Object.keys(PKGS).filter((k) => PKGS[k].deps.includes(n)).sort();
    ctx.out(`${n}\nReverse Depends:\n${rev.map((k) => `  ${k}`).join('\n')}${rev.length ? '\n' : ''}`);
  }
  void state;
  return st;
}

export const apt = aptMain('apt');
export const aptGet = aptMain('apt-get');
export const aptCache = (ctx, args) => {
  const [sub, ...rest] = args;
  const o = parseOpts(rest);
  if (sub === 'policy') return aptPolicy(ctx, o);
  if (sub === 'show' || sub === 'showpkg') return aptShow(ctx, o);
  if (sub === 'search') {
    ctx.out('');
    let res;
    try { res = o.names.map((s) => new RegExp(s, 'i')); } catch { ctx.err('E: Regex compilation error\n'); return 100; }
    for (const n of Object.keys(PKGS).sort()) if (res.every((r) => r.test(n) || r.test(PKGS[n].desc))) ctx.out(`${n} - ${PKGS[n].desc}\n`);
    return 0;
  }
  if (sub === 'depends') return aptDepends(ctx, o);
  ctx.err(`E: Invalid operation ${sub ?? ''}\n`);
  return 100;
};
export const aptMarkCmd = aptMark;

// ---- dpkg ----
function dpkgRows(st, patterns) {
  const names = Object.keys(st.os.packages).sort();
  const res = patterns.map((p) => globRe(p.replace(/:.*$/, '')));
  return names.filter((n) => !res.length || res.some((r) => r.test(n)));
}

function dpkgList(ctx, args) {
  const { state } = ctx;
  const pats = args;
  const names = dpkgRows(state, pats);
  if (pats.length && !names.length) {
    ctx.err(`dpkg-query: no packages found matching ${pats[0]}\n`);
    return 1;
  }
  const rows = names.map((n) => {
    const r = state.os.packages[n];
    return [`${r.status === 'ii' ? (r.hold ? 'hi' : 'ii') : 'rc'} `, n, r.ver, PKGS[n].arch, PKGS[n].desc];
  });
  const wName = Math.max(4, ...rows.map((r) => r[1].length));
  const wVer = Math.max(7, ...rows.map((r) => r[2].length));
  const wArch = 12;
  const cols = Number(state.env.COLUMNS) || (ctx.isTty ? ctx.cols : 80);
  const hdr = `Desired=Unknown/Install/Remove/Purge/Hold\n| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend\n|/ Err?=(none)/Reinst-required (Status,Err: uppercase=bad)\n||/ ${'Name'.padEnd(wName)} ${'Version'.padEnd(wVer)} ${'Architecture'.padEnd(wArch)} Description\n+++-${'='.repeat(wName)}-${'='.repeat(wVer)}-${'='.repeat(wArch)}-${'='.repeat(Math.max(10, cols - wName - wVer - wArch - 7))}\n`;
  const cut = (s) => (cols && s.length > cols ? s.slice(0, cols) : s);
  ctx.out(hdr.split('\n').slice(0, 5).map(cut).join('\n') + '\n');
  for (const r of rows) ctx.out(cut(`${r[0]} ${r[1].padEnd(wName)} ${r[2].padEnd(wVer)} ${r[3].padEnd(wArch)} ${r[4]}`) + '\n');
  return 0;
}

function dpkgStatus(ctx, args) {
  const { state } = ctx;
  let st = 0;
  for (const n of args) {
    const r = state.os.packages[n];
    if (!r || !PKGS[n]) {
      ctx.err(`dpkg-query: package '${n}' is not installed and no information is available\nUse dpkg --info (= dpkg-deb --info) to examine archive files.\n`);
      st = 1;
      continue;
    }
    const p = PKGS[n];
    ctx.out(`Package: ${n}\nStatus: ${r.status === 'ii' ? 'install ok installed' : 'deinstall ok config-files'}\nPriority: ${p.priority}\nSection: ${p.section}\nInstalled-Size: ${p.inst}\nMaintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>\nArchitecture: ${p.arch}\nVersion: ${r.ver}\n${p.deps.length ? `Depends: ${p.deps.join(', ')}\n` : ''}Description: ${p.desc}\n${p.long.map((l) => ` ${l}\n`).join('')}${p.homepage ? `Homepage: ${p.homepage}\n` : ''}\n`.replace(/\n\n$/, '\n'));
  }
  return st;
}

function pkgFileList(n) {
  const p = PKGS[n];
  const files = p.files.length ? p.files : [`/usr/share/doc/${n}/copyright`];
  const set = new Set(['/.']);
  for (const f of files) {
    const segs = f.split('/').filter(Boolean);
    let cur = '';
    for (const s of segs) {
      cur += '/' + s;
      set.add(cur);
    }
  }
  return [...set].sort((a, b) => (a === '/.' ? -1 : b === '/.' ? 1 : a < b ? -1 : 1));
}

const OWNERS = {
  coreutils: ['ls', 'cat', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'touch', 'chmod', 'chown', 'echo', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'tee', 'ln', 'stat', 'date', 'id', 'whoami', 'uname', 'df', 'du', 'basename', 'dirname', 'realpath', 'readlink', 'seq', 'sleep', 'true', 'false', 'env', 'printenv', 'printf', 'test', 'groups', 'users', 'who', 'uptime', 'nl', 'tac', 'rev', 'paste', 'base64', 'mktemp', 'pwd', 'logname', 'nproc', 'hostname', 'arch'],
  grep: ['grep', 'egrep', 'fgrep'], sed: ['sed'], gawk: ['awk', 'gawk'], tar: ['tar'], gzip: ['gzip', 'gunzip', 'zcat'], findutils: ['find', 'xargs'], diffutils: ['diff'],
  procps: ['ps', 'top', 'free', 'kill', 'pkill', 'pgrep', 'vmstat', 'sysctl', 'w', 'pidof'],
  'util-linux': ['lsblk', 'mount', 'umount', 'dmesg', 'lscpu', 'findmnt', 'blkid', 'swapon', 'swapoff', 'fdisk', 'su', 'last', 'rev', 'more'],
  sudo: ['sudo', 'visudo'], passwd: ['passwd', 'chage', 'gpasswd', 'useradd', 'userdel', 'usermod', 'groupadd', 'groupdel', 'groupmod'], adduser: ['adduser', 'deluser', 'addgroup', 'delgroup'],
  apt: ['apt', 'apt-get', 'apt-cache', 'apt-mark'], dpkg: ['dpkg', 'dpkg-query'], bash: ['bash'], less: ['less'], 'man-db': ['man'], iproute2: ['ip', 'ss'], 'iputils-ping': ['ping', 'tracepath'],
  systemd: ['systemctl', 'journalctl', 'hostnamectl', 'timedatectl', 'loginctl', 'systemd-analyze'], ufw: ['ufw'], 'netplan.io': ['netplan'], cron: ['crontab'], curl: ['curl'], wget: ['wget'], 'lsb-release': ['lsb_release'], snapd: ['snap'],
  'which': ['which'], 'debianutils': ['which'],
};

function ownerOf(path) {
  const m = /^\/(?:usr\/)?(?:s?bin)\/([^/]+)$/.exec(path);
  if (!m) return null;
  for (const [pkg, cmds] of Object.entries(OWNERS)) if (cmds.includes(m[1])) return pkg;
  return null;
}

function dpkgSearch(ctx, args) {
  const { state } = ctx;
  let st = 0;
  for (const pat of args) {
    const hits = [];
    for (const [n, r] of Object.entries(state.os.packages)) {
      if (r.status !== 'ii') continue;
      const list = pkgFileList(n);
      for (const f of list) {
        if (f === '/.') continue;
        if (pat.includes('*') ? globRe(pat).test(f) : f === pat) hits.push([n, f]);
      }
    }
    const o = ownerOf(pat);
    if (o && !hits.length && state.os.packages[o]?.status === 'ii') hits.push([o, pat]);
    if (!hits.length) {
      ctx.err(`dpkg-query: no path found matching pattern ${pat}\n`);
      st = 1;
    } else for (const [n, f] of hits) ctx.out(`${n}: ${f}\n`);
  }
  return st;
}

export function dpkg(ctx, args, tool = 'dpkg') {
  const { state } = ctx;
  const a = args[0] ?? '';
  const rest = args.slice(1);
  const dpkgErr = (m) => ctx.err(`${tool}: ${m}\n`);
  if (!args.length) {
    dpkgErr('error: need an action option\n\nType dpkg --help for help about installing and deinstalling packages [*];\nUse \'apt\' or \'aptitude\' for user-friendly package management;\nType dpkg -Dhelp for a list of dpkg debug flag values;\nType dpkg --force-help for a list of forcing options;\nType dpkg-deb --help for help about manipulating *.deb files;');
    return 2;
  }
  if (a === '-l' || a === '--list') return dpkgList(ctx, rest);
  if (a === '-s' || a === '--status') return dpkgStatus(ctx, rest);
  if (a === '-S' || a === '--search') return dpkgSearch(ctx, rest);
  if (a === '-L' || a === '--listfiles') {
    let st = 0;
    for (const n of rest) {
      if (!state.os.packages[n] || state.os.packages[n].status !== 'ii') {
        ctx.err(`dpkg-query: package '${n}' is not installed\nUse dpkg --info (= dpkg-deb --info) to examine archive files.\n`);
        st = 1;
      } else ctx.out(pkgFileList(n).join('\n') + '\n');
    }
    return st;
  }
  if (a === '--print-architecture') {
    ctx.out('amd64\n');
    return 0;
  }
  if (a === '--version' || a === '--help') {
    ctx.out("Debian 'dpkg' package management program version 1.22.6 (amd64).\nThis is free software; see the GNU General Public License version 2 or\nlater for copying conditions. There is NO warranty.\n");
    return 0;
  }
  if (a === '--get-selections') {
    for (const n of dpkgRows(state, rest)) ctx.out(`${n}${' '.repeat(Math.max(1, 41 - n.length))}${state.os.packages[n].status === 'ii' ? 'install' : 'deinstall'}\n`);
    return 0;
  }
  if (['-i', '--install', '-r', '--remove', '-P', '--purge', '--configure', '--unpack'].includes(a)) {
    if (!isRoot(ctx)) {
      dpkgErr('error: requested operation requires superuser privilege');
      return 2;
    }
    if (a === '-i' || a === '--install' || a === '--unpack') {
      const f = rest[0];
      if (!f) {
        dpkgErr('error: --install needs at least one package archive file argument\n\nType dpkg --help for help about installing and deinstalling packages [*];\nUse \'apt\' or \'aptitude\' for user-friendly package management;\nType dpkg -Dhelp for a list of dpkg debug flag values;\nType dpkg --force-help for a list of forcing options;\nType dpkg-deb --help for help about manipulating *.deb files;');
        return 2;
      }
      if (!ctx.vfs.stat(f, state.cwd)) {
        dpkgErr(`error: cannot access archive '${f}': No such file or directory`);
        return 2;
      }
      dpkgErr(`error: '${f}' is not a Debian format archive`);
      return 2;
    }
    if (a === '--configure') {
      let cst = 0;
      for (const n of rest.filter((x) => x !== '-a' && x !== '--pending')) {
        const r = state.os.packages[n];
        if (r?.status === 'ii') ctx.out(`Setting up ${n} (${r.ver}) ...\n`);
        else {
          dpkgErr(`error: package ${n} is not installed`);
          cst = 1;
        }
      }
      return cst;
    }
    const purge = a === '-P' || a === '--purge';
    let st = 0;
    for (const n of rest) {
      const r = state.os.packages[n];
      if (!r || (r.status !== 'ii' && !(purge && r.status === 'rc'))) {
        dpkgErr(`warning: ignoring request to ${purge ? 'purge' : 'remove'} ${n} which isn't installed`);
        continue;
      }
      const need = dependents(state, [n]).filter((d) => d !== n);
      if (need.length && r.status === 'ii') {
        ctx.err(`dpkg: dependency problems prevent removal of ${n}:\n ${need[0]} depends on ${n}.\n\ndpkg: error processing package ${n} (--${purge ? 'purge' : 'remove'}):\n dependency problems - not removing\nErrors were encountered while processing:\n ${n}\n`);
        st = 1;
        continue;
      }
      ctx.out(`(Reading database ... ${thousands(state.os.dbFiles ?? 71243)} files and directories currently installed.)\n`);
      if (r.status === 'ii') ctx.out(`Removing ${n} (${r.ver}) ...\n`);
      if (purge) ctx.out(`Purging configuration files for ${n} (${r.ver}) ...\n`);
      dpkgLog(ctx, purge ? 'purge' : 'remove', n, r.ver, '<none>');
      doRemove(ctx, n, purge);
    }
    return st;
  }
  dpkgErr(`error: unknown option or action '${a}'`);
  return 2;
}

export function dpkgQuery(ctx, args) {
  const { state } = ctx;
  const a = args[0] ?? '';
  if (a === '-W' || a === '--show') {
    let fmt = '${binary:Package}\t${Version}\n';
    const names = [];
    for (let i = 1; i < args.length; i++) {
      if (args[i].startsWith('-f=')) fmt = args[i].slice(3);
      else if (args[i].startsWith('--showformat=')) fmt = args[i].slice(13);
      else if (args[i] === '-f' || args[i] === '--showformat') fmt = args[++i];
      else names.push(args[i]);
    }
    fmt = fmt.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    const list = dpkgRows(state, names);
    if (names.length && !list.length) {
      ctx.err(`dpkg-query: no packages found matching ${names[0]}\n`);
      return 1;
    }
    for (const n of list) {
      const r = state.os.packages[n];
      const p = PKGS[n];
      const f = { Package: n, 'binary:Package': n, Version: r.ver, Architecture: p.arch, Status: r.status === 'ii' ? 'install ok installed' : 'deinstall ok config-files', 'db:Status-Abbrev': r.status === 'ii' ? 'ii ' : 'rc ', 'Installed-Size': p.inst, Section: p.section, Priority: p.priority };
      ctx.out(fmt.replace(/\$\{([^}]+)\}/g, (m, k) => f[k] ?? ''));
    }
    return 0;
  }
  return dpkg(ctx, args, 'dpkg-query');
}

// ---- snap ----
const SNAP_STORE = {
  'hello-world': { ver: '6.4', rev: '29', pub: 'canonical✓', sum: "The 'hello-world' of snaps", track: 'latest/stable', classic: false },
  certbot: { ver: '2.11.0', rev: '4033', pub: 'certbot-eff✓', sum: 'Automatically configure HTTPS using Let\'s Encrypt', track: 'latest/stable', classic: true },
  docker: { ver: '27.5.1', rev: '3265', pub: 'canonical✓', sum: 'Docker container runtime', track: 'latest/stable', classic: false },
  lxd: { ver: '5.21.1-d46c406', rev: '29351', pub: 'canonical✓', sum: 'LXD - container and VM manager', track: '5.21/stable/…', classic: false },
  'core22': { ver: '20240111', rev: '1380', pub: 'canonical✓', sum: 'Runtime environment based on Ubuntu 22.04', track: 'latest/stable', classic: false },
};

function snapList(ctx, args) {
  const { state } = ctx;
  const all = Object.entries(state.os.snaps);
  const names = args.filter((a) => !a.startsWith('-'));
  const rows = all.filter(([n]) => !names.length || names.includes(n)).sort(([a], [b]) => (a < b ? -1 : 1));
  if (!all.length) {
    ctx.err("No snaps are installed yet. Try 'snap install hello-world'.\n");
    return 0;
  }
  if (!rows.length) {
    ctx.err('error: no matching snaps installed\n');
    return 1;
  }
  ctx.out(table([{ h: 'Name' }, { h: 'Version' }, { h: 'Rev' }, { h: 'Tracking' }, { h: 'Publisher' }, { h: 'Notes' }], rows.map(([n, s]) => [n, s.ver, s.rev, s.track, s.pub, s.notes]), { sep: '  ' }));
  return 0;
}

function snapChange(ctx, summary) {
  const list = (ctx.state.os.snapChanges ??= []);
  list.push({ id: list.length + 1, summary, t: ctx.vfs.now().getTime() });
}

function snapChanges(ctx) {
  const list = ctx.state.os.snapChanges ?? [];
  if (!list.length) {
    ctx.err('No changes found.\n');
    return 0;
  }
  const { tz } = ctx.state;
  const today = isoDay(ctx.vfs.now(), tz);
  const when = (t) => {
    const d = new Date(t);
    return `${isoDay(d, tz) === today ? 'today' : isoDay(d, tz)} at ${clock(d, tz).slice(0, 5)} ${tzAbbr(d, tz)}`;
  };
  ctx.out(table([{ h: 'ID' }, { h: 'Status' }, { h: 'Spawn' }, { h: 'Ready' }, { h: 'Summary' }], list.map((c) => [c.id, 'Done', when(c.t), when(c.t), c.summary]), { sep: '   ' }));
  return 0;
}

export async function snap(ctx, args) {
  const { state, vfs } = ctx;
  const [sub, ...rest] = args;
  const names = rest.filter((a) => !a.startsWith('-'));
  if (!sub) {
    ctx.out("The snap command lets you install, configure, refresh and remove snaps.\nSnaps are packages that work across many different Linux distributions,\nenabling secure delivery and operation of the latest apps and utilities.\n\nUsage: snap <command> [<options>...]\n\nCommands can be classified as follows:\n\n         Basics: find, info, install, remove, list\n        ...more: refresh, revert, switch, disable, enable, create-cohort\n        History: changes, tasks, abort, watch\n        Daemons: services, start, stop, restart, logs\n       Commands: alias, aliases, unalias, prefer\n       Configuration: get, set, unset, wait\n         Account: login, logout, whoami\n       Permissions: connections, interface, connect, disconnect\n          Snapshots: saved, save, check-snapshot, restore, forget\n\nFor more information about a command, run 'snap help <command>'.\nFor a short summary of all commands, run 'snap help --all'.\n");
    return 0;
  }
  if (sub === 'list') return snapList(ctx, rest);
  if (sub === 'changes') return snapChanges(ctx);
  if (sub === 'version') {
    ctx.out(`snap    2.62\nsnapd   2.62\nseries  16\nubuntu  24.04\nkernel  6.8.0-31-generic\n`);
    return 0;
  }
  if (sub === 'find') {
    const q = (names[0] ?? '').toLowerCase();
    if (!q) {
      ctx.err('error: you need to specify a search term\n');
      return 1;
    }
    const hits = Object.entries(SNAP_STORE).filter(([n, s]) => n.includes(q) || s.sum.toLowerCase().includes(q));
    if (!hits.length) {
      ctx.err(`No matching snaps for "${q}"\n`);
      return 0;
    }
    ctx.out(table([{ h: 'Name' }, { h: 'Version' }, { h: 'Publisher' }, { h: 'Notes' }, { h: 'Summary' }], hits.map(([n, s]) => [n, s.ver, s.pub, s.classic ? 'classic' : '-', s.sum]), { sep: '  ' }));
    return 0;
  }
  if (sub === 'info') {
    let st = 0;
    for (const n of names) {
      const s = SNAP_STORE[n] ?? state.os.snaps[n];
      if (!s) {
        ctx.err(`error: no snap found for "${n}"\n`);
        st = 1;
        continue;
      }
      const inst = state.os.snaps[n];
      ctx.out(`name:      ${n}\nsummary:   ${s.sum ?? n}\npublisher: ${s.pub}\nstore-url: https://snapcraft.io/${n}\nlicense:   unset\ndescription: |\n  ${s.sum ?? n}\n${inst ? `tracking:     ${inst.track}\ninstalled:          ${inst.ver}            (${inst.rev}) \n` : 'channels:\n  latest/stable: ' + s.ver + '\n'}`);
    }
    return st;
  }
  if (['install', 'remove', 'refresh', 'revert', 'enable', 'disable'].includes(sub) && !isRoot(ctx) && !(sub === 'refresh' && rest.includes('--list'))) {
    ctx.err('error: access denied (try with sudo)\n');
    return 1;
  }
  if (sub === 'install') {
    let st = 0;
    for (const n of names) {
      const s = SNAP_STORE[n];
      if (!s) {
        ctx.err(`error: snap "${n}" not found\n`);
        st = 1;
      } else if (state.os.snaps[n]) ctx.err(`snap "${n}" is already installed\n`);
      else if (s.classic && !rest.includes('--classic')) {
        ctx.err(`error: This revision of snap "${n}" was published using classic confinement and thus may\n       perform arbitrary system changes outside of the security sandbox that snaps are\n       usually confined to, which may put your system at risk.\n\n       If you understand and want to proceed repeat the command including --classic.\n`);
        st = 1;
      } else {
        state.os.snaps[n] = { ver: s.ver, rev: s.rev, track: s.track, pub: s.pub, notes: s.classic ? 'classic' : '-' };
        if (!vfs.stat(`/snap/${n}`, '/')) vfs.mkdir(`/snap/${n}`, '/');
        ctx.out(`${n} ${s.ver} from ${s.pub === 'canonical✓' ? 'Canonical✓' : s.pub} installed\n`);
        snapChange(ctx, `Install "${n}" snap`);
        logEvent(ctx, { ident: 'snapd', pid: 660, msg: `snap "${n}" installed` });
      }
    }
    return st;
  }
  if (sub === 'remove') {
    let st = 0;
    for (const n of names) {
      if (!state.os.snaps[n]) {
        ctx.err(`error: snap "${n}" is not installed\n`);
        st = 1;
      } else if (['core22', 'snapd'].includes(n)) {
        ctx.err(`error: cannot remove "${n}": snap "${n}" is not removable: snapd is required\n`);
        st = 1;
      } else {
        delete state.os.snaps[n];
        if (vfs.stat(`/snap/${n}`, '/')) vfs.remove(`/snap/${n}`, '/');
        ctx.out(`${n} removed\n`);
        snapChange(ctx, `Remove "${n}" snap`);
      }
    }
    return st;
  }
  if (sub === 'refresh') {
    ctx.out('All snaps up to date.\n');
    return 0;
  }
  if (sub === 'services') {
    ctx.out('Service       Startup  Current   Notes\nlxd.activate  enabled  inactive  -\nlxd.daemon    enabled  inactive  socket-activated\n');
    return 0;
  }
  ctx.err(`error: unknown command "${sub}", see 'snap help'.\n`);
  return 1;
}

