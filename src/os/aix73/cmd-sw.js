// 소프트웨어 관리: lslpp, installp, instfix, emgr, lppchk
import { getopt, badFlag, usage, pad, lpad, z2 } from './lib.js';
import { globToRegex, dateParts } from '../../commands/util.js';
import { SP_LEVELS } from './state.js';

const ROOT_PARTS = new Set(['bos.rte', 'bos.rte.commands', 'bos.rte.install', 'bos.rte.lvm', 'bos.rte.security', 'bos.rte.shell', 'bos.net.tcp.client', 'bos.net.tcp.server', 'openssh.base.client', 'openssh.base.server', 'bos.mp64']);
const FILE_OWNER = { '/usr/sbin/installp': 'bos.rte.install', '/usr/bin/ls': 'bos.rte.commands', '/usr/bin/ksh': 'bos.rte.shell', '/usr/sbin/sshd': 'openssh.base.server', '/usr/sbin/lsvg': 'bos.rte.lvm', '/usr/sbin/mount': 'bos.rte.filesystem', '/usr/sbin/errpt': 'bos.sysmgt.serv_aid', '/usr/sbin/ifconfig': 'bos.net.tcp.client', '/usr/sbin/mkuser': 'bos.rte.security' };

const matcher = (names) => {
  const res = names.map((n) => globToRegex(n));
  return (f) => !names.length || names.includes('all') || res.some((r) => r.test(f.name));
};

function row(f) {
  const lvl = lpad(f.level, 8);
  if (f.name.length > 27) return `  ${f.name}\n  ${' '.repeat(27)} ${lvl}  ${pad(f.state, 10)} ${f.desc}\n`;
  return `  ${pad(f.name, 27)} ${lvl}  ${pad(f.state, 10)} ${f.desc}\n`;
}

function histDate(f, st, now) {
  const d = f.installed ?? new Date(now - 45 * 86400000);
  const x = dateParts(d, st.tz);
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(x.mon) + 1;
  return `${z2(mon)}/${z2(x.day)}/${String(x.year).slice(2)}     ${x.hh}:${x.mm}:${x.ss}`;
}

export function lslpp(ctx, args) {
  const p = getopt(args, 'lLhfwcaiqJ', 'Oj');
  if (p.bad) return badFlag(ctx, 'lslpp', p, 'lslpp {-l | -L | -h | -f | -c | -w} [-a] [-q] [FilesetName | all] ...');
  const st = ctx.state;
  const all = st.os.filesets;
  const f = p.flags;
  if (f.has('f')) {
    ctx.err('lslpp: -f 옵션은 시뮬레이터가 아직 지원하지 않습니다\n');
    return 2;
  }
  if (f.has('w')) {
    ctx.out('  File                                                        Fileset               Type\n  ----------------------------------------------------------------------------\n');
    for (const file of p.rest) {
      const owner = FILE_OWNER[file];
      if (!owner) {
        ctx.err(`lslpp: There is no fileset that owns ${file}.\n`);
        return 1;
      }
      ctx.out(`  ${pad(file, 60)}${pad(owner, 22)}File\n`);
    }
    return 0;
  }
  const names = p.rest;
  const want = matcher(names);
  const picks = all.filter(want).sort((a, b) => (a.name < b.name ? -1 : 1));
  if (names.length && !names.includes('all')) {
    for (const n of names) {
      if (!all.some((x) => globToRegex(n).test(x.name)) && !(f.has('L') && st.os.rpms.some((x) => globToRegex(n).test(x.name)))) {
        ctx.err(`lslpp: 0504-132  Fileset ${n} not installed.\n`);
        return 1;
      }
    }
  }
  if (f.has('c')) {
    ctx.out('#Path:Fileset:Level:PTF Id:State:Type:Description:EFIX Locked\n');
    for (const x of picks) ctx.out(`/usr/lib/objrepos:${x.name}:${x.level}::${x.state}:F:${x.desc}:\n`);
    return 0;
  }
  if (f.has('L')) {
    ctx.out('  Fileset                      Level  State  Type  Description (Uninstaller)\n  ----------------------------------------------------------------------------\n');
    const rpms = st.os.rpms.filter((r) => !names.length || names.includes('all') || names.some((n) => globToRegex(n).test(r.name))).map((r) => ({ name: r.name, level: `${r.version}-${r.release}`, state: 'COMMITTED', desc: r.summary, type: 'R' }));
    const rows = [...picks.map((x) => ({ ...x, type: 'F' })), ...rpms].sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const x of rows) {
      const code = x.state === 'COMMITTED' ? 'C' : 'A';
      const head = x.name.length > 27 ? `  ${x.name}\n  ${' '.repeat(27)}` : `  ${pad(x.name, 27)}`;
      ctx.out(`${head} ${lpad(x.level, 8)}    ${code}     ${x.type}    ${x.desc}\n`);
    }
    ctx.out('\nState codes: \n A -- Applied.\n B -- Broken.\n C -- Committed.\n E -- EFIX Locked.\n O -- Obsolete.  (partially migrated to newer version)\n ? -- Inconsistent State...Run lppchk -v.\n\nType codes: \n F -- Installp Fileset\n P -- Product\n C -- Component\n T -- Feature\n R -- RPM Package\n E -- Interim Fix\n');
    return 0;
  }
  const now = ctx.vfs.now();
  if (f.has('h')) {
    ctx.out('  Fileset         Level     Action       Status       Date         Time\n  ----------------------------------------------------------------------------\nPath: /usr/lib/objrepos\n');
    for (const x of picks) ctx.out(`  ${x.name}\n                  ${pad(x.level, 10)}${pad(x.state === 'COMMITTED' ? 'COMMIT' : 'APPLY', 13)}${pad('COMPLETE', 13)}${histDate(x, st, now)}\n`);
    return 0;
  }
  ctx.out('  Fileset                      Level  State      Description         \n  ----------------------------------------------------------------------------\nPath: /usr/lib/objrepos\n');
  for (const x of picks) ctx.out(row(x));
  const roots = picks.filter((x) => ROOT_PARTS.has(x.name));
  if (roots.length) {
    ctx.out('\nPath: /etc/objrepos\n');
    for (const x of roots) ctx.out(row(x));
  }
  return 0;
}

const BOX = '+-----------------------------------------------------------------------------+';

const banner = (t) => `${BOX}\n${t.padStart(Math.floor((77 + t.length) / 2)).padEnd(77)}\n${BOX}\n`;

function summary(title, rows) {
  return `\n${banner('Summaries:')}\n${title}\n${'-'.repeat(title.length)}\nName                        Level           Part        Event       Result\n-------------------------------------------------------------------------------\n${rows.join('')}`;
}

const sumRow = (f, event) => `${pad(f.name, 28)}${pad(f.level, 16)}${pad('USR', 12)}${pad(event, 12)}SUCCESS\n`;

const level = (x) => x.level.split('.').map(Number);
const cmpLevel = (a, b) => {
  const x = level(a);
  const y = level(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
};

const sumRows = (list, event) => list.flatMap((f) => [sumRow(f, event), ...(ROOT_PARTS.has(f.name) ? [sumRow(f, event).replace('USR         ', 'ROOT        ')] : [])]);

// 서비스팩 파일셋 레벨에 맞춰 oslevel 과 instfix 키워드를 갱신한다.
function syncOslevel(o) {
  const x = o.filesets.find((f) => f.name === 'bos.rte.install');
  if (x && SP_LEVELS[x.level]) o.oslevel = SP_LEVELS[x.level];
  const key = '7300-02-02_AIX_SP';
  const has = o.fixes.includes(key);
  if (x?.level === '7.3.2.2' && !has) o.fixes.push(key);
  if (x?.level !== '7.3.2.2' && has) o.fixes.splice(o.fixes.indexOf(key), 1);
}

const selList = (list) => list.map((x) => `  ${x.name} ${x.level}${' '.repeat(Math.max(1, 30 - x.name.length - x.level.length))}# ${x.desc}\n`).join('');

function selectMedia(o, names, g) {
  const picks = [];
  const failures = [];
  const reqs = [];
  const skipped = [];
  for (const n of names) {
    let list;
    if (n === 'update_all') {
      list = o.updates.filter((u) => {
        const cur = o.filesets.find((s) => s.name === u.name);
        return cur && cmpLevel(u, cur) > 0;
      });
      if (!list.length) skipped.push(...o.updates.filter((u) => o.filesets.some((s) => s.name === u.name)));
    } else if (n === 'all') list = [...o.media];
    else list = [...o.media.filter((m) => m.name === n), ...o.updates.filter((u) => u.name === n)];
    if (!list.length && n !== 'update_all') return { missing: n };
    picks.push(...list);
  }
  const fresh = [];
  for (const m of picks) {
    const cur = o.filesets.find((s) => s.name === m.name);
    if (cur && cmpLevel(m, cur) <= 0) skipped.push(m);
    else if (!fresh.includes(m)) fresh.push(m);
  }
  for (const m of [...fresh]) {
    for (const r of m.requires ?? []) {
      if (o.filesets.some((s) => s.name === r) || fresh.some((x) => x.name === r)) continue;
      const med = o.media.find((x) => x.name === r);
      if (g && med) {
        reqs.push(med);
        fresh.push(med);
      } else failures.push({ sel: m, req: med ?? { name: r, level: '', desc: '' } });
    }
  }
  return { fresh, failures, reqs, skipped };
}

function runInstall(ctx, f, names, dev) {
  const o = ctx.state.os;
  const g = f.has('g');
  const sel = selectMedia(o, names, g);
  if (sel.missing) {
    ctx.err(`installp: fileset ${sel.missing} was not found on ${dev}.\n`);
    return 1;
  }
  const head = `${banner('Pre-installation Verification...')}Verifying selections...done\nVerifying requisites...done\nResults...\n\n`;
  if (sel.failures.length) {
    const s = [...new Set(sel.failures.map((x) => x.sel))];
    const r = [...new Set(sel.failures.map((x) => x.req))];
    ctx.out(`${head}FAILURES\n--------\n  Filesets listed in this section failed pre-installation verification\n  and will not be installed.\n\n  Requisite Failures\n  ------------------\n  SELECTED FILESETS:  The following is a list of filesets that you asked to\n  install.  They cannot be installed until all of their requisite filesets\n  are also installed.  See subsequent lists for details of requisites.\n\n${selList(s).replace(/^ {2}/gm, '    ')}\n  MISSING REQUISITES:  The following filesets are required by one or more\n  of the selected filesets listed above.  They are not currently installed\n  and were not selected for installation.\n\n${selList(r).replace(/^ {2}/gm, '    ')}\n  << End of Failure Section >>\n\n`);
    return 1;
  }
  const fresh = sel.fresh;
  if (!fresh.length) {
    const n = sel.skipped.length;
    ctx.out(`Verifying selections...done\nVerifying requisites...done\nResults...\n\nWARNINGS\n--------\n  Problems described in this section are not likely to be the source of any\n  immediate or serious failures, but further actions may be necessary or\n  desired.\n\n  Already Installed\n  -----------------\n  The number of selected filesets that are either already installed\n  or effectively installed through superseding filesets is ${n}.  See\n  the summaries at the end of this installation for details.\n\n  << End of Warning Section >>\n\nFILESET STATISTICS\n------------------\n${lpad(n, 5)}  Selected to be installed, of which:\n${lpad(n, 9)}  Already installed (directly or via superseding filesets)\n  ----\n${lpad(0, 5)}  Total to be installed\n\nNo software could be installed.\n`);
    return 0;
  }
  const direct = fresh.filter((x) => !sel.reqs.includes(x));
  const stat = `FILESET STATISTICS\n------------------\n${lpad(direct.length + sel.skipped.length, 5)}  Selected to be installed, of which:\n${lpad(direct.length, 9)}  Passed pre-installation verification\n${sel.skipped.length ? `${lpad(sel.skipped.length, 9)}  Already installed (directly or via superseding filesets)\n` : ''}${sel.reqs.length ? `${lpad(sel.reqs.length, 5)}  Additional requisites to be installed automatically\n` : ''}  ----\n${lpad(fresh.length, 5)}  Total to be installed\n\n`;
  ctx.out(`${head}SUCCESSES\n---------\n  Filesets listed in this section passed pre-installation verification\n  and will be installed.\n\n  Selected Filesets\n  -----------------\n${selList(direct)}${sel.reqs.length ? `\n  Requisites\n  ----------\n${selList(sel.reqs)}` : ''}\n  << End of Success Section >>\n\n${stat}`);
  if (f.has('p')) {
    ctx.out('Preview only: nothing was installed.\n');
    return 0;
  }
  const t = 2 + fresh.length;
  ctx.out(`${banner('Installing Software...')}\ninstallp:  APPLYING software for:\n${fresh.map((x) => `        ${x.name} ${x.level}\n`).join('')}\nFinished processing all filesets.  (Total time:  ${t} secs).\n`);
  const commit = f.has('c');
  const now = ctx.vfs.now();
  for (const m of fresh) {
    const old = o.filesets.findIndex((s) => s.name === m.name);
    const prev = old >= 0 ? o.filesets[old] : null;
    if (old >= 0) o.filesets.splice(old, 1);
    const { requires, ...rec } = m;
    o.filesets.push({ ...rec, state: commit ? 'COMMITTED' : 'APPLIED', installed: now, ...(prev && !commit ? { prev } : {}) });
  }
  syncOslevel(o);
  ctx.out(summary('Installation Summary', sumRows(fresh, commit ? 'COMMIT' : 'APPLY')));
  return 0;
}

export function installp(ctx, args) {
  const p = getopt(args, 'acuprlLXYgqFNBCeJ', 'dEeOtb');
  if (p.bad) return badFlag(ctx, 'installp', p, 'installp [-a | -c | -u | -r] [-d Device] [-X] [-Y] [-g] [-q] {FilesetName | all}');
  const o = ctx.state.os;
  const f = p.flags;
  if (f.has('C')) {
    ctx.err('installp: -C 옵션은 시뮬레이터가 지원하지 않습니다. 설치가 중간에 끊긴 상태를 재현하지 않으므로 정리할 대상이 없습니다\n');
    return 2;
  }
  const dev = p.vals.d;
  const names = p.rest;
  if (f.has('l') || f.has('L')) {
    if (!dev) {
      ctx.err('installp: 설치 장치나 디렉터리를 -d로 지정해야 합니다 (예: installp -l -d /dev/cd0)\n');
      return 1;
    }
    const all = [...o.media, ...o.updates.filter((u) => o.filesets.some((s) => s.name === u.name))];
    if (f.has('L')) {
      for (const m of all) ctx.out(`${m.name}:${m.name}:${m.level}::I:C:::::N:${m.desc}::::0::\n`);
    } else {
      ctx.out('  Fileset Name                       Level      I/U Q Content\n  ====================================================================\n');
      for (const m of all) ctx.out(`  ${pad(m.name, 33)}${pad(m.level, 11)}${o.filesets.some((s) => s.name === m.name) ? 'S' : 'I'}   N usr\n    ${m.desc}\n`);
    }
    return 0;
  }
  if (!names.length) return usage(ctx, 'installp [-a | -c | -u | -r] [-d Device] [-X] [-Y] [-g] [-q] {FilesetName | all}');
  if (f.has('u') || f.has('r')) {
    const hit = [];
    for (const n of names) {
      const x = o.filesets.find((s) => s.name === n);
      if (!x) {
        ctx.err(`installp: ${n} is not installed.\n`);
        return 1;
      }
      if (/^(bos\.rte|bos\.64bit|bos\.mp64|devices\.)/.test(x.name) && !f.has('r')) {
        ctx.err(`installp: ${x.name} is required by the base operating system and cannot be removed.\n`);
        return 1;
      }
      if (f.has('r') && x.state !== 'APPLIED') {
        ctx.err(`installp: ${x.name} is COMMITTED and cannot be rejected. Use -u to remove it.\n`);
        return 1;
      }
      hit.push(x);
    }
    const title = f.has('r') ? 'Pre-rejection Verification...' : 'Pre-deinstall Verification...';
    const verb = f.has('r') ? 'REJECTING' : 'DEINSTALLING';
    ctx.out(`${banner(title)}Verifying selections...done\nVerifying requisites...done\nResults...\n\nSUCCESSES\n---------\n  Filesets listed in this section passed pre-deinstall verification\n  and will be removed.\n\n  Selected Filesets\n  -----------------\n${selList(hit)}\n  << End of Success Section >>\n\n${banner(f.has('r') ? 'Rejecting Software...' : 'Deinstalling Software...')}\ninstallp:  ${verb} software for:\n${hit.map((x) => `        ${x.name} ${x.level}\n`).join('')}\nFinished processing all filesets.  (Total time:  1 secs).\n`);
    ctx.out(summary('Installation Summary', sumRows(hit, f.has('r') ? 'REJECT' : 'DEINSTALL')));
    for (const x of hit) {
      const i = o.filesets.indexOf(x);
      if (f.has('r') && x.prev) o.filesets[i] = x.prev;
      else o.filesets.splice(i, 1);
      if (x.name === 'openssh.base.server' && !(f.has('r') && x.prev)) {
        const j = o.srv.findIndex((s) => s.name === 'sshd');
        if (j >= 0) o.srv.splice(j, 1);
      }
    }
    syncOslevel(o);
    return 0;
  }
  if (f.has('c') && !f.has('a')) {
    const hit = [];
    for (const n of names) {
      const x = o.filesets.find((s) => s.name === n);
      if (n === 'all') {
        hit.push(...o.filesets.filter((s) => s.state === 'APPLIED'));
        continue;
      }
      if (!x || x.state !== 'APPLIED') {
        ctx.err(`installp: ${n} is not in the APPLIED state.\n`);
        return 1;
      }
      hit.push(x);
    }
    for (const x of hit) {
      x.state = 'COMMITTED';
      delete x.prev;
    }
    ctx.out(summary('Installation Summary', sumRows(hit, 'COMMIT')));
    return 0;
  }
  if (!dev) {
    ctx.err('installp: 설치 장치나 디렉터리를 -d로 지정해야 합니다 (예: installp -aXYd /dev/cd0 fileset)\n');
    return 1;
  }
  return runInstall(ctx, f, names, dev);
}

// geninstall: installp 를 감싼다. -I 로 넘긴 옵션 문자열을 installp 옵션으로 쓴다.
export function geninstall(ctx, args) {
  const p = getopt(args, 'uYqpxJ', 'dIf');
  if (p.bad) return badFlag(ctx, 'geninstall', p, 'geninstall [-I InstallpFlags] [-u] [-Y] [-q] [-p] -d Device {FilesetName ... | -f ListFile}');
  if (!p.vals.d && !p.flags.has('u')) return usage(ctx, 'geninstall [-I InstallpFlags] [-u] [-Y] [-q] [-p] -d Device {FilesetName ... | -f ListFile}');
  if (p.vals.f) {
    ctx.err('geninstall: -f 목록 파일은 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  }
  if (!p.rest.length) return usage(ctx, 'geninstall [-I InstallpFlags] [-u] [-Y] [-q] [-p] -d Device {FilesetName ... | -f ListFile}');
  const names = [];
  for (const raw of p.rest) {
    const m = /^([IR]):(.+)$/.exec(raw);
    if (m && m[1] === 'R') {
      ctx.err(`geninstall: R:${m[2]} (RPM 패키지)는 시뮬레이터에서 rpm 이나 dnf 명령으로 설치하세요\n`);
      return 2;
    }
    names.push(m ? m[2] : raw);
  }
  const inner = (p.vals.I ?? 'agXY').split(/\s+/).join('').replace(/^-/, '').replace(/-/g, '');
  if (p.flags.has('u')) return installp(ctx, ['-u', ...names]);
  const flags = [...new Set(`${inner}${p.flags.has('p') ? 'p' : ''}`.split(''))].filter((c) => 'acgXYqp'.includes(c));
  return installp(ctx, [`-${flags.join('')}`, '-d', p.vals.d, ...names]);
}

// install_all_updates: 매체의 갱신을 모두 설치(update_all)한다.
export function install_all_updates(ctx, args) {
  const p = getopt(args, 'cdYpqrsvxN', 'dl');
  if (p.bad) return badFlag(ctx, 'install_all_updates', p, 'install_all_updates [-cdnNpqrsvxY] -d Device');
  const dev = p.vals.d;
  if (!dev) return usage(ctx, 'install_all_updates [-cdnNpqrsvxY] -d Device');
  const o = ctx.state.os;
  ctx.out('install_all_updates: Initializing system parameters.\ninstall_all_updates: Log file is /var/adm/ras/install_all_updates.log\ninstall_all_updates: Checking for updated install utilities on media.\ninstall_all_updates: Processing media.\ninstall_all_updates: Generating list of updatable installp filesets.\n');
  const sel = selectMedia(o, ['update_all'], true);
  if (!sel.fresh.length) {
    ctx.out('install_all_updates: No updates are needed.\ninstall_all_updates: Result = SUCCESS\n');
    return 0;
  }
  const now = ctx.vfs.now();
  const commit = p.flags.has('c');
  ctx.out(`install_all_updates: Installing ${sel.fresh.length} filesets.\n`);
  for (const m of sel.fresh) {
    const old = o.filesets.findIndex((s) => s.name === m.name);
    const prev = old >= 0 ? o.filesets[old] : null;
    if (old >= 0) o.filesets.splice(old, 1);
    const { requires, ...rec } = m;
    o.filesets.push({ ...rec, state: commit ? 'COMMITTED' : 'APPLIED', installed: now, ...(prev && !commit ? { prev } : {}) });
  }
  syncOslevel(o);
  ctx.out(summary('Installation Summary', sumRows(sel.fresh, commit ? 'COMMIT' : 'APPLY')));
  ctx.out(`\ninstall_all_updates: Checking for recommended maintenance level 7300-02.\ninstall_all_updates: Executing /usr/bin/oslevel -rf, Result = 7300-02\ninstall_all_updates: Verification completed.\ninstall_all_updates: Log file is /var/adm/ras/install_all_updates.log\ninstall_all_updates: Result = SUCCESS\n`);
  return 0;
}

export function instfix(ctx, args) {
  const p = getopt(args, 'iaqsT', 'kdf');
  if (p.bad) return badFlag(ctx, 'instfix', p, 'instfix [-i] [-k Keyword] [-d Device] [-s String]');
  const fixes = ctx.state.os.fixes;
  if (p.vals.k) {
    if (!fixes.includes(p.vals.k)) {
      ctx.out(`There was no data for ${p.vals.k} in the fix database.\n`);
      return 1;
    }
    ctx.out(`All filesets for ${p.vals.k} were found.\n`);
    return 0;
  }
  if (p.flags.has('i')) {
    for (const x of fixes) ctx.out(`    All filesets for ${x} were found.\n`);
    return 0;
  }
  return usage(ctx, 'instfix [-i] [-k Keyword] [-d Device] [-s String]');
}

export function emgr(ctx, args) {
  if (args.includes('-l') || args.includes('-P')) {
    ctx.out('There is no efix data on this system.\n');
    return 0;
  }
  ctx.err('emgr: 시뮬레이터는 -l 만 지원합니다\n');
  return 2;
}

export function lppchk(ctx, args) {
  const p = getopt(args, 'vclfmqu', 'O');
  if (p.bad) return badFlag(ctx, 'lppchk', p, 'lppchk {-c | -f | -l | -v} [-O {[r][s][u]}] [-m MessageType] [FilesetName ...]');
  if (!p.flags.has('v') && !p.flags.has('c') && !p.flags.has('l') && !p.flags.has('f')) return usage(ctx, 'lppchk {-c | -f | -l | -v} [FilesetName ...]');
  return 0;
}
