import { REPO_PACKAGES, PROTECTED, UNITS } from './data.js';
import { MEM, NET, logAuto, logEvent, unitFileText, unitPath, enableLinkPath, procList } from './state.js';
import { putFile, readText, lines, strftime, daysSince1970, appendLine } from './lib.js';

// ---------- 패키지 ----------
export const nevra = (p) => `${p.name}-${p.ver}-${p.rel}.${p.arch}`;
export const evr = (p) => `${p.epoch ? p.epoch + ':' : ''}${p.ver}-${p.rel}`;
const repoDef = (name) => REPO_PACKAGES.find((p) => p.name === name);

export function repoEnabled(state, repo) {
  return Boolean(state.os.repos[repo]?.enabled);
}

// 저장소에서 설치 가능한 패키지 정의(저장소가 꺼져 있으면 null)
export function availableDef(state, name, extraRepos = []) {
  const p = repoDef(name);
  if (!p) return null;
  return repoEnabled(state, p.repo) || extraRepos.includes(p.repo) ? p : null;
}

export function installedList(state) {
  return Object.values(state.os.packages).sort((a, b) => a.name.localeCompare(b.name));
}

export function planInstall(state, names, extraRepos = []) {
  const os = state.os;
  const plan = { install: [], already: [], missing: [], upgrade: [] };
  const queued = new Set();
  const addDep = (n, reason) => {
    if (os.packages[n] || queued.has(n)) return null;
    const def = repoDef(n);
    if (!def) return `nothing provides ${n}`;
    queued.add(n);
    for (const d of def.deps ?? []) {
      const e = addDep(d, 'dep');
      if (e) return e;
    }
    plan.install.push({ def, reason });
    return null;
  };
  for (const raw of names) {
    const n = raw.replace(/\.(x86_64|noarch)$/, '');
    if (os.packages[n]) {
      plan.already.push(os.packages[n]);
      continue;
    }
    const def = availableDef(state, n, extraRepos);
    if (!def) {
      plan.missing.push(raw);
      continue;
    }
    const e = addDep(n, 'user');
    if (e) plan.missing.push(raw);
  }
  return plan;
}

function addSystemUser(state, vfs, [name, uid, gid, home, shell, comment]) {
  if (state.users[name]) return;
  const rows = lines(readText(vfs, '/etc/group'));
  if (!rows.some((r) => r.split(':')[0] === name)) {
    appendLine(vfs, '/etc/group', `${name}:x:${gid}:`);
    state.groups.push(name);
    state.gids[name] = gid;
  }
  appendLine(vfs, '/etc/passwd', `${name}:x:${uid}:${gid}:${comment}:${home}:${shell}`);
  state.users[name] = { uid, gid, groups: [name] };
  state.os.userInfo[name] = { comment, home, shell };
  state.os.shadow[name] = { hash: '!!', last: daysSince1970(vfs.now()), min: -1, max: -1, warn: -1, inact: -1, expire: -1 };
  writeShadow(state, vfs);
}

function stubContent(def, path) {
  if (def.content?.[path]) return def.content[path];
  const n = def.files.length || 1;
  return '\x7fELF\x02\x01\x01' + '\0'.repeat(Math.min(Math.floor((def.inst * 1024) / n), 60000));
}

export function installRecord(state, vfs, def, reason) {
  const os = state.os;
  const now = vfs.now();
  os.packages[def.name] = { ...def, installed: now, reason, size: def.inst, deps: def.deps ?? [], epoch: def.epoch ?? 0 };
  for (const f of def.files) {
    if (f.endsWith('/')) {
      vfs.mkdirp(f, '/');
      continue;
    }
    if (vfs.stat(f, '/', false)) continue;
    const exe = /\/(s?bin|libexec)\//.test(f);
    putFile(vfs, f, stubContent(def, f), { mode: exe ? 0o755 : 0o644 });
  }
  if (def.repoAdd) {
    os.repos[def.repoAdd].enabled = true;
    putFile(vfs, '/etc/yum.repos.d/epel.repo', '[epel]\nname=Extra Packages for Enterprise Linux $releasever - $basearch\nmetalink=https://mirrors.fedoraproject.org/metalink?repo=epel-$releasever&arch=$basearch&infra=$infra&content=$contentdir\nenabled=1\ngpgcheck=1\ncountme=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-EPEL-9\n');
  }
  for (const u of def.users ?? []) addSystemUser(state, vfs, u);
  if (def.svc && UNITS[def.svc]) {
    const u = UNITS[def.svc];
    putFile(vfs, unitPath(def.svc), unitFileText(def.svc, u));
    os.services[def.svc] = { active: false, failed: false, enabled: 'disabled', pid: 0, since: now };
  }
  const mount = os.mounts.find((m) => m.mp === '/');
  if (mount) mount.usedKB += def.inst;
  appendFileLog(vfs, state, 'dnf.rpm.log', `SUBDEBUG Installed: ${nevra(def)}`);
}

function appendFileLog(vfs, state, name, msg) {
  const path = `/var/log/${name}`;
  const line = `${strftime(vfs.now(), state, '%Y-%m-%dT%H:%M:%S%z')} ${msg}\n`;
  const n = vfs.stat(path, '/');
  if (n) n.content += line;
  else putFile(vfs, path, line);
}

export function removeRecord(ctx, name) {
  const { state, vfs } = ctx;
  const os = state.os;
  const p = os.packages[name];
  if (!p) return;
  if (p.svc && os.services[p.svc]) {
    if (os.services[p.svc].active) stopUnit(ctx, p.svc, true);
    for (const path of [unitPath(p.svc), enableLinkPath(p.svc)]) if (vfs.stat(path, '/', false)) vfs.remove(path, '/');
    delete os.services[p.svc];
  }
  for (const f of p.files ?? []) {
    if (f.endsWith('/')) continue;
    const n = vfs.stat(f, '/', false);
    const ownedByOther = Object.values(os.packages).some((q) => q.name !== name && q.files?.includes(f));
    if (n && !ownedByOther) vfs.remove(f, '/');
  }
  if (p.repoAdd) {
    os.repos[p.repoAdd].enabled = false;
    if (vfs.stat('/etc/yum.repos.d/epel.repo', '/', false)) vfs.remove('/etc/yum.repos.d/epel.repo', '/');
  }
  const mount = os.mounts.find((m) => m.mp === '/');
  if (mount) mount.usedKB = Math.max(0, mount.usedKB - p.size);
  delete os.packages[name];
  appendFileLog(vfs, state, 'dnf.rpm.log', `SUBDEBUG Erased: ${p.name}`);
}

export function planRemove(state, names) {
  const os = state.os;
  const found = [];
  const missing = [];
  for (const raw of names) {
    const n = raw.replace(/\.(x86_64|noarch)$/, '');
    if (os.packages[n]) found.push(n);
    else missing.push(raw);
  }
  const set = new Set(found);
  const dependents = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of Object.values(os.packages)) {
      if (set.has(p.name)) continue;
      if ((p.deps ?? []).some((d) => set.has(d))) {
        set.add(p.name);
        dependents.add(p.name);
        grew = true;
      }
    }
  }
  const unused = new Set();
  grew = true;
  while (grew) {
    grew = false;
    for (const p of Object.values(os.packages)) {
      if (set.has(p.name) || p.reason !== 'dep') continue;
      const needed = Object.values(os.packages).some((q) => !set.has(q.name) && (q.deps ?? []).includes(p.name));
      if (!needed) {
        set.add(p.name);
        unused.add(p.name);
        grew = true;
      }
    }
  }
  const prot = [...set].filter((n) => PROTECTED.has(n));
  return { targets: found, dependents: [...dependents], unused: [...unused], missing, protectedHit: prot };
}

export function pushHistory(state, vfs, cmd, action, altered, tx = null) {
  const h = state.os.dnfHistory;
  h.push({ id: h.length + 1, cmd, date: vfs.now(), action, altered, flag: '', tx });
}

// dnf reinstall: 지워진 파일을 되살리고 설치 시각만 갱신한다(서비스 상태와 사용자 수정 파일은 그대로 둔다).
export function reinstallRecord(state, vfs, def) {
  const p = state.os.packages[def.name];
  for (const f of def.files ?? []) {
    if (f.endsWith('/')) {
      vfs.mkdirp(f, '/');
      continue;
    }
    if (vfs.stat(f, '/', false)) continue;
    const exe = /\/(s?bin|libexec)\//.test(f);
    putFile(vfs, f, stubContent(def, f), { mode: exe ? 0o755 : 0o644 });
  }
  p.installed = vfs.now();
  appendFileLog(vfs, state, 'dnf.rpm.log', `SUBDEBUG Reinstalled: ${nevra(def)}`);
}

// ---------- 서비스 ----------
export const normUnit = (n) => (/\.(service|socket|target|timer|mount|path)$/.test(n) ? n : `${n}.service`);

export function getUnit(state, name) {
  const n = normUnit(name);
  const s = state.os.services[n];
  return s ? { name: n, s, u: UNITS[n] } : null;
}

export function listeners(state) {
  const out = [];
  for (const [name, s] of Object.entries(state.os.services)) {
    const u = UNITS[name];
    if (!s.active || !u?.ports) continue;
    for (const [proto, addr, port] of u.ports) out.push({ proto, addr, port, pid: s.pid, comm: u.comm, user: u.user, unit: name });
  }
  return out;
}

function nextPid(state, n = 1) {
  const p = state.os.nextPid;
  state.os.nextPid += n + 3;
  return p;
}

export function startUnit(ctx, name) {
  const { state, vfs } = ctx;
  const os = state.os;
  const { name: n, s, u } = getUnit(state, name);
  if (s.enabled === 'masked') return { ok: false, err: `Failed to start ${n}: Unit ${n} is masked.\n`, code: 1 };
  if (s.active) return { ok: true };
  const t = vfs.now();
  logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Starting ${u.desc}...`, unit: n, file: 'messages' });
  const clash = u.ports && listeners(state).find((l) => u.ports.some(([pr, , po]) => l.proto === pr && l.port === po));
  if (clash) {
    s.failed = true;
    s.pid = nextPid(state);
    s.since = t;
    const p = clash.port;
    logEvent(state, vfs, { ident: n.replace('.service', ''), pid: s.pid, msg: n === 'httpd.service' ? `(98)Address already in use: AH00072: make_sock: could not bind to address [::]:${p}` : `bind() to 0.0.0.0:${p} failed (98: Address already in use)`, unit: n, prio: 3 });
    logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `${n}: Main process exited, code=exited, status=1/FAILURE`, unit: n, prio: 3 });
    logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `${n}: Failed with result 'exit-code'.`, unit: n, prio: 3 });
    logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Failed to start ${u.desc}.`, unit: n, prio: 3 });
    return { ok: false, err: `Job for ${n} failed because the control process exited with error code.\nSee "systemctl status ${n}" and "journalctl -xeu ${n}" for details.\n`, code: 1 };
  }
  s.failed = false;
  s.active = true;
  s.pid = nextPid(state, (u.workers ?? 0) + 1);
  s.since = t;
  if (u.ready) logEvent(state, vfs, { ident: n.replace('.service', ''), pid: s.pid, msg: u.ready, unit: n });
  logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Started ${u.desc}.`, unit: n });
  if (n === 'firewalld.service') os.firewall.running = true;
  return { ok: true };
}

export function stopUnit(ctx, name, quiet = false) {
  const { state, vfs } = ctx;
  const { name: n, s, u } = getUnit(state, name);
  if (!s.active) {
    s.failed = false;
    return { ok: true };
  }
  if (!quiet) logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Stopping ${u.desc}...`, unit: n });
  s.active = false;
  s.failed = false;
  s.stoppedAt = vfs.now();
  if (!quiet) logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `Stopped ${u.desc}.`, unit: n });
  if (n === 'firewalld.service') state.os.firewall.running = false;
  return { ok: true };
}

export function enableUnit(ctx, name) {
  const { state, vfs } = ctx;
  const { name: n, s, u } = getUnit(state, name);
  if (s.enabled === 'enabled') return { ok: true, out: '' };
  if (s.enabled === 'static' || u?.static) return { ok: false, err: `The unit files have no installation config (WantedBy=, RequiredBy=, Also=,\nAlias= settings in the [Install] section, and DefaultInstance= for template\nunits). This means they are not meant to be enabled or disabled using systemctl.\n \nPossible reasons for having these kinds of units are:\n• A unit may be statically enabled by being symlinked from another unit's\n  .wants/ or .requires/ directory.\n• A unit's purpose may be to act as a helper for some other unit which has\n  a requirement dependency on it.\n• A unit may be started when needed via activation (socket, path, timer,\n  D-Bus, udev, scripted systemctl call, ...).\n• In case of template units, the unit is meant to be enabled with some\n  instance name specified.\n` };
  if (s.enabled === 'masked') return { ok: false, err: `Failed to enable unit: Unit file ${unitPath(n)} is masked.\n` };
  const link = enableLinkPath(n);
  vfs.mkdirp(link.replace(/\/[^/]+$/, ''), '/');
  vfs.symlink(link, unitPath(n));
  s.enabled = 'enabled';
  return { ok: true, out: `Created symlink ${link} → ${unitPath(n)}.\n` };
}

export function disableUnit(ctx, name) {
  const { state, vfs } = ctx;
  const { name: n, s } = getUnit(state, name);
  if (s.enabled !== 'enabled') return { ok: true, out: '' };
  const link = enableLinkPath(n);
  if (vfs.stat(link, '/', false)) vfs.remove(link, '/');
  s.enabled = 'disabled';
  return { ok: true, out: `Removed "${link}".\n` };
}

export function killPid(ctx, pid, sig) {
  const { state, vfs } = ctx;
  const procs = procList(state);
  const p = procs.find((x) => x.pid === pid);
  if (!p) return 'nosuch';
  if (sig === 0) return 'ok';
  if (p.unit && ['TERM', 'KILL', 'INT', 'QUIT'].includes(sig)) {
    const s = state.os.services[p.unit];
    if (s.pid === pid) {
      stopUnit(ctx, p.unit, true);
      if (sig === 'KILL') s.failed = true;
      logEvent(state, vfs, { ident: 'systemd', pid: 1, msg: `${p.unit}: Deactivated successfully.`, unit: p.unit });
    }
  }
  return 'ok';
}

// ---------- 사용자·그룹 ----------
export function writeShadow(state, vfs) {
  const rows = lines(readText(vfs, '/etc/passwd')).map((l) => l.split(':')[0]);
  const text = rows
    .map((n) => {
      const s = state.os.shadow[n] ?? { hash: '!!', last: 0, min: 0, max: 99999, warn: 7, inact: -1, expire: -1 };
      const f = (v) => (v < 0 ? '' : v);
      return `${n}:${s.hash}:${f(s.last)}:${f(s.min)}:${f(s.max)}:${f(s.warn)}:${f(s.inact)}:${f(s.expire)}:`;
    })
    .join('\n') + '\n';
  putFile(vfs, '/etc/shadow', text, { mode: 0o000 });
}

export function groupRows(vfs) {
  return lines(readText(vfs, '/etc/group')).map((l) => l.split(':'));
}

export function writeGroups(state, vfs, rows) {
  putFile(vfs, '/etc/group', rows.map((r) => r.join(':')).join('\n') + '\n', { mode: 0o644 });
  for (const u of Object.values(state.users)) u.groups = [u.groups[0]];
  for (const [name, , gid, members] of rows) {
    state.gids[name] = Number(gid);
    if (!state.groups.includes(name)) state.groups.push(name);
    for (const m of members.split(',').filter(Boolean)) if (state.users[m] && !state.users[m].groups.includes(name)) state.users[m].groups.push(name);
  }
  for (const g of [...state.groups]) if (!rows.some((r) => r[0] === g)) {
    state.groups.splice(state.groups.indexOf(g), 1);
    delete state.gids[g];
  }
}

export function nextId(rows, col, min = 1000) {
  const used = rows.map((r) => Number(r[col])).filter((n) => n >= min && n < 60000);
  return used.length ? Math.max(...used) + 1 : min;
}

export function syncPasswdFile(state, vfs, rows) {
  putFile(vfs, '/etc/passwd', rows.map((r) => r.join(':')).join('\n') + '\n', { mode: 0o644 });
  writeShadow(state, vfs);
}

export function hashFor(pw) {
  let h = 5381;
  for (const c of pw) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return `$6$sim$${h.toString(36).padStart(8, '0')}${'x'.repeat(8)}`;
}

export function passwdStatus(sh) {
  if (!sh) return 'LK';
  if (sh.hash === '') return 'NP';
  if (sh.hash.startsWith('!') || sh.hash === '*') return 'LK';
  return 'PS';
}

export function mailDirFor(vfs, name) {
  putFile(vfs, `/var/spool/mail/${name}`, '', { owner: name, group: 'mail', mode: 0o660 });
}

export function sessionTtyOwner(state) {
  return state.os.sessions[0];
}

export { NET, MEM, logAuto };
