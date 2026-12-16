import { FsError } from '../../vfs.js';
import { getopts, badOpt, pad, sessionStamp, newPid } from './lib.js';
import { doReboot } from './reboot.js';

const XOPTS = [
  'allow_downdate', 'allow_incompatible', 'allow_multiple_versions', 'autoreboot', 'autorecover', 'autoremove_job', 'autoselect_dependencies',
  'compress_files', 'create_target_path', 'enforce_dependencies', 'enforce_scripts', 'logdetail', 'loglevel', 'mount_all_filesystems',
  'patch_commit', 'patch_filter', 'patch_save_files', 'reinstall', 'reinstall_files', 'run_as_superuser', 'verbose', 'write_remote_files',
];
const BOOLS = new Set(['allow_downdate', 'allow_incompatible', 'autoreboot', 'enforce_dependencies', 'reinstall', 'reinstall_files', 'autoselect_dependencies', 'allow_multiple_versions']);

const hostRoot = (ctx) => `${ctx.state.hostname}:/`;
const hostAt = (ctx, path) => `${ctx.state.hostname}:${path}`;

// 인자를 옵션, -x 목록, 소프트웨어 선택, @ 대상으로 나눈다.
function parseSw(args, flagChars, valChars) {
  const r = { flags: new Set(), vals: {}, xs: [], sel: [], target: null, bad: null };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '@') {
      r.target = args[++i] ?? null;
    } else if (a.startsWith('@')) {
      r.target = a.slice(1);
    } else if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valChars.includes(c)) {
          const v = a.slice(j + 1) || args[++i];
          if (c === 'x') r.xs.push(v ?? '');
          else r.vals[c] = v;
          break;
        }
        if (!flagChars.includes(c)) {
          r.bad = c;
          return r;
        }
        r.flags.add(c);
      }
    } else r.sel.push(a);
  }
  return r;
}

function xOptions(ctx, xs) {
  const o = {};
  for (const x of xs) {
    const m = /^([A-Za-z_]+)=(.*)$/.exec(x);
    if (!m || !XOPTS.includes(m[1])) {
      ctx.err(`ERROR:   "${x}" is not a valid extended option.\n`);
      return null;
    }
    if (BOOLS.has(m[1]) && !['true', 'false'].includes(m[2])) {
      ctx.err(`ERROR:   The value "${m[2]}" for the option "${m[1]}" must be true or false.\n`);
      return null;
    }
    o[m[1]] = m[2];
  }
  return o;
}

const rootPath = (t) => (t ? t.replace(/^[^/:]+:/, '') : '/');

function agentDown(ctx) {
  if (ctx.state.os.services.swagentd.running) return false;
  ctx.err(`ERROR:   Could not connect to the swagentd daemon on host "${ctx.state.hostname}" (connection refused).\n`);
  return true;
}

// 선택 문자열 tag[,r=rev][.fileset]에서 제품 이름과 리비전을 뽑는다.
function parseSel(s) {
  const [head, ...attrs] = s.split(',');
  const rev = attrs.map((a) => /^r==?(.+)$/.exec(a)?.[1]).find(Boolean) ?? null;
  return { tag: head.split('.')[0], rev };
}

function cmpRev(a, b) {
  const pa = a.split(/[.\-]/);
  const pb = b.split(/[.\-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '0';
    const y = pb[i] ?? '0';
    const nx = Number(x);
    const ny = Number(y);
    if (Number.isFinite(nx) && Number.isFinite(ny)) {
      if (nx !== ny) return nx < ny ? -1 : 1;
    } else if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

function filesetsOf(pkg) {
  if (pkg.kind !== 'product') return [];
  return [{ name: `${pkg.tag}.${pkg.tag.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8)}-RUN`, rev: pkg.rev, desc: pkg.desc }];
}

function row(tag, rev, desc) {
  return `  ${pad(tag, 24)}${pad(rev, 16)}${desc}\n`;
}

export function swlist(ctx, args) {
  const p = parseSw(args, 'vdrR', 'lsaCxt');
  if (p.bad) return badOpt(ctx, 'swlist', 'swlist [-d] [-l level] [-s source] [-a attribute] [software_selections] [@ target_selections]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  const { os } = ctx.state;
  const level = p.vals.l;
  if (level && !['bundle', 'product', 'fileset', 'patch', 'depot', 'root'].includes(level)) {
    ctx.err(`ERROR:   Invalid level "${level}".\n`);
    return 1;
  }
  const head = (tgt) => ctx.out(`# Initializing...\n# Contacting target "${ctx.state.hostname}"...\n#\n# Target:  ${tgt}\n#\n\n`);
  if (level === 'depot') {
    head(hostRoot(ctx));
    ctx.out('#\n# Depot(s):\n#\n');
    for (const d of Object.keys(os.depots).sort()) ctx.out(`  ${d}\n`);
    return 0;
  }
  let pkgs = os.packages;
  let tgt = hostRoot(ctx);
  const depotPath = p.flags.has('d') ? rootPath(p.target) : p.vals.s;
  if (p.flags.has('d') && !p.target) {
    ctx.err('ERROR:   A depot path must be given with "@ depot" when -d is used.\n');
    return 1;
  }
  if (depotPath) {
    const depot = os.depots[depotPath];
    if (!depot) {
      ctx.err(`ERROR:   Could not contact the source "${ctx.state.hostname}:${depotPath}". Verify the source exists and is a valid depot.\n`);
      return 1;
    }
    pkgs = depot;
    tgt = hostAt(ctx, depotPath);
  }
  if (p.sel.length) {
    const missing = p.sel.find((s) => !pkgs.some((x) => x.tag === parseSel(s).tag));
    if (missing) {
      ctx.err(`ERROR:   Software "${missing}" was not found on "${tgt}".\n`);
      return 1;
    }
    pkgs = pkgs.filter((x) => p.sel.some((s) => parseSel(s).tag === x.tag));
  }
  head(tgt);
  const prods = pkgs.filter((k) => k.kind === 'product' || k.kind === 'patch');
  if (level === 'fileset') {
    for (const x of pkgs) for (const f of filesetsOf(x)) ctx.out(row(f.name, f.rev, f.desc));
  } else if (level === 'product') {
    ctx.out('#\n# Product(s):\n#\n');
    for (const x of prods) ctx.out(row(x.tag, x.rev, x.desc));
  } else if (level === 'patch') {
    ctx.out('#\n# Patch(es):\n#\n');
    for (const x of pkgs.filter((k) => k.kind === 'patch')) ctx.out(row(x.tag, x.rev, x.desc));
  } else {
    const bundles = pkgs.filter((k) => k.kind === 'bundle');
    if (bundles.length) {
      ctx.out('#\n# Bundle(s):\n#\n');
      for (const x of bundles) ctx.out(row(x.tag, x.rev, x.desc));
      ctx.out('\n');
    }
    if (level !== 'bundle' && prods.length) {
      ctx.out('#\n# Product(s) not contained in a Bundle:\n#\n');
      for (const x of prods) ctx.out(row(x.tag, x.rev, x.desc));
    }
  }
  return 0;
}

// 세션 로그를 출력하고 swjob이 읽을 수 있게 저장한다.
function session(ctx, cmd, body, ok = true) {
  const { state, vfs } = ctx;
  const seq = ++state.os.sessionSeq;
  const id = `${state.hostname}-${String(seq).padStart(4, '0')}`;
  const stamp = () => sessionStamp(vfs.now(), state.tz, ctx.profile.tzAbbr);
  let text = `=======  ${stamp()}  BEGIN ${cmd} SESSION\n         (non-interactive) (jobid=${id})\n\n       * Session started for user "${state.user}@${state.hostname}".\n\n`;
  text += body;
  if (ok) text += `\nNOTE:    More information may be found in the agent logfile using the\n         command "swjob -a log ${id} @ ${state.hostname}:/".\n`;
  text += `\n=======  ${stamp()}  END ${cmd} SESSION (non-interactive)\n`;
  state.os.sdJobs.push({ id, cmd, text, ok });
  ctx.out(text);
  return id;
}

function writeFiles(ctx, pkg) {
  for (const [path, content, mode] of pkg.files) {
    const dir = path.slice(0, path.lastIndexOf('/')) || '/';
    ctx.vfs.mkdirp(dir, '/', { owner: 'bin', group: 'bin' });
    const n = ctx.vfs.writeFile(path, '/', content, { owner: 'bin', group: 'bin', mode });
    n.mode = mode;
  }
}

const selHead = (ctx, tgt) => `       * Beginning Selection\n       * Target connection succeeded for "${tgt}".\n`;

// 설치, 복사 공통: 선택한 항목을 소스에서 골라 requisite까지 확장한다.
function pickFrom(ctx, cmd, depot, src, sel, tgt) {
  const picks = [];
  for (const s of sel) {
    const { tag, rev } = parseSel(s);
    const pkg = depot.find((x) => x.tag === tag && (!rev || x.rev === rev));
    if (!pkg) {
      session(ctx, cmd, `${selHead(ctx, tgt)}       * Source connection succeeded for "${src}".\nERROR:   The software selection "${s}" was not found in the source "${src}".\n       * Selection had errors.\n`, false);
      return null;
    }
    if (!picks.includes(pkg)) picks.push(pkg);
  }
  return picks;
}

export function swinstall(ctx, args) {
  const p = parseSw(args, 'pvi', 'sxCt');
  if (p.bad) return badOpt(ctx, 'swinstall', 'swinstall [-p] [-s source] [-x option=value] [software_selections] [@ target_selections]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  const { os } = ctx.state;
  const xo = xOptions(ctx, p.xs);
  if (!xo) return 1;
  if (!p.vals.s || !p.sel.length) {
    ctx.err(`ERROR:   ${!p.vals.s ? 'A source must be specified in non-interactive mode (use -s).' : 'No software selections were specified.'}\n`);
    return 1;
  }
  if (p.target && rootPath(p.target) !== '/') {
    ctx.err(`swinstall: 대상 "${p.target}"은 지원하지 않습니다. 루트(/)만 지원합니다.\n`);
    return 1;
  }
  const tgt = hostRoot(ctx);
  const src = hostAt(ctx, p.vals.s);
  const depot = os.depots[p.vals.s];
  if (!depot) {
    session(ctx, 'swinstall', `${selHead(ctx, tgt)}ERROR:   Could not contact the source "${src}". The source does not exist or is not a valid depot.\n       * Selection failed.\n`, false);
    return 1;
  }
  const picks = pickFrom(ctx, 'swinstall', depot, src, p.sel, tgt);
  if (!picks) return 1;
  let body = `${selHead(ctx, tgt)}       * Source connection succeeded for "${src}".\n       * Source and target succeeded for "${src}".\n       * Selection succeeded.\n\n       * Beginning Analysis and Execution\n       * Session selections have been saved in the file\n         "/.sw/sessions/swinstall.last".\n`;

  const reinstall = xo.reinstall === 'true';
  const enforce = xo.enforce_dependencies !== 'false';
  const todo = [];
  const errors = [];
  const consider = (x, auto) => {
    const have = os.packages.find((i) => i.tag === x.tag);
    if (have && cmpRev(have.rev, x.rev) === 0 && !reinstall) {
      body += `WARNING: "${tgt}" already has the same revision of ${x.tag},r=${x.rev}; it will be skipped.\n`;
      return;
    }
    if (have && cmpRev(have.rev, x.rev) > 0 && xo.allow_downdate !== 'true') {
      errors.push(`ERROR:   "${tgt}": ${x.tag},r=${x.rev} would downdate the installed revision ${have.rev}. Use -x allow_downdate=true to allow it.\n`);
      return;
    }
    if (!todo.includes(x)) todo.push(x);
    for (const req of x.requires ?? []) {
      const inst = os.packages.some((i) => i.tag === req);
      const planned = todo.some((i) => i.tag === req);
      if (inst || planned) continue;
      const dep = depot.find((d) => d.tag === req);
      if (dep && xo.autoselect_dependencies !== 'false') consider(dep, true);
      else if (enforce) errors.push(`ERROR:   "${tgt}": The requisite ${req} of ${x.tag},r=${x.rev} is not installed and is not available in the source.\n`);
      else body += `WARNING: "${tgt}": The requisite ${req} of ${x.tag},r=${x.rev} is not installed; continuing because enforce_dependencies=false.\n`;
    }
    if (auto) body += `       * ${x.tag},r=${x.rev} was selected automatically to satisfy a requisite.\n`;
  };
  for (const x of picks) consider(x, false);
  if (errors.length) {
    body += errors.join('') + `       * The analysis phase failed for "${tgt}".\n       * Analysis failed.\n`;
    session(ctx, 'swinstall', body, false);
    return 1;
  }
  body += `       * The analysis phase succeeded for "${tgt}".\n`;
  const needReboot = todo.some((x) => x.reboot);
  if (p.flags.has('p')) {
    body += '       * Analysis succeeded (preview only, nothing was installed).\n';
    session(ctx, 'swinstall', body);
    return 0;
  }
  if (needReboot) body += `NOTE:    "${tgt}": The software being installed requires a reboot${xo.autoreboot === 'true' ? '; the system will be rebooted after the execution phase' : ''}.\n`;
  for (const x of todo) {
    writeFiles(ctx, x);
    const { files, ...rest } = x;
    os.packages = os.packages.filter((i) => i.tag !== x.tag);
    os.packages.push({ ...rest, files: files.map((f) => f[0]) });
  }
  body += `       * The execution phase succeeded for "${tgt}".\n       * Analysis and Execution succeeded.\n`;
  session(ctx, 'swinstall', body);
  if (needReboot) {
    if (xo.autoreboot === 'true') doReboot(ctx);
    else os.rebootPending = true;
  }
  return 0;
}

export function swremove(ctx, args) {
  const p = parseSw(args, 'pvid', 'xCt');
  if (p.bad) return badOpt(ctx, 'swremove', 'swremove [-d] [-p] [-x option=value] [software_selections] [@ target_selections]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  const { os } = ctx.state;
  const xo = xOptions(ctx, p.xs);
  if (!xo) return 1;
  if (!p.sel.length) {
    ctx.err('ERROR:   No software selections were specified.\n');
    return 1;
  }
  const depotMode = p.flags.has('d');
  const dpath = depotMode ? rootPath(p.target ?? '') : null;
  if (depotMode && (!p.target || !os.depots[dpath])) {
    ctx.err(`ERROR:   Could not contact the depot "${p.target ?? ''}". The depot does not exist.\n`);
    return 1;
  }
  if (!depotMode && p.target && rootPath(p.target) !== '/') {
    ctx.err(`swremove: 대상 "${p.target}"은 지원하지 않습니다. 루트(/)만 지원합니다.\n`);
    return 1;
  }
  const tgt = depotMode ? hostAt(ctx, dpath) : hostRoot(ctx);
  const list = depotMode ? os.depots[dpath] : os.packages;
  const picks = [];
  for (const s of p.sel) {
    const { tag } = parseSel(s);
    const pkg = list.find((x) => x.tag === tag);
    if (!pkg) {
      session(ctx, 'swremove', `${selHead(ctx, tgt)}ERROR:   The software selection "${s}" was not found on "${tgt}".\n       * Selection had errors.\n`, false);
      return 1;
    }
    if (!depotMode && pkg.core) {
      session(ctx, 'swremove', `${selHead(ctx, tgt)}       * Selection succeeded.\n\n       * Beginning Analysis\nERROR:   "${tgt}": The software ${pkg.tag},r=${pkg.rev} is required by other installed software and cannot be removed.\n       * Analysis failed.\n`, false);
      return 1;
    }
    picks.push(pkg);
  }
  const needed = [];
  if (xo.enforce_dependencies !== 'false') {
    for (const x of picks) {
      const user = list.find((i) => !picks.includes(i) && (i.requires ?? []).includes(x.tag));
      if (user) needed.push(`ERROR:   "${tgt}": ${x.tag},r=${x.rev} is required by ${user.tag},r=${user.rev} and cannot be removed.\n`);
    }
  }
  let body = `${selHead(ctx, tgt)}       * Selection succeeded.\n\n       * Beginning Analysis and Execution\n       * Session selections have been saved in the file\n         "/.sw/sessions/swremove.last".\n`;
  if (needed.length) {
    body += needed.join('') + `       * The analysis phase failed for "${tgt}".\n       * Analysis failed.\n`;
    session(ctx, 'swremove', body, false);
    return 1;
  }
  body += `       * The analysis phase succeeded for "${tgt}".\n`;
  if (p.flags.has('p')) {
    body += '       * Analysis succeeded (preview only, nothing was removed).\n';
    session(ctx, 'swremove', body);
    return 0;
  }
  for (const x of picks) {
    if (depotMode) {
      os.depots[dpath] = os.depots[dpath].filter((i) => i.tag !== x.tag);
      continue;
    }
    for (const path of x.files) {
      try {
        ctx.vfs.remove(path, '/');
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
      }
    }
    os.packages = os.packages.filter((i) => i.tag !== x.tag);
  }
  if (depotMode && !os.depots[dpath].length) delete os.depots[dpath];
  body += `       * The execution phase succeeded for "${tgt}".\n       * Analysis and Execution succeeded.\n`;
  session(ctx, 'swremove', body);
  return 0;
}

export function swcopy(ctx, args) {
  const p = parseSw(args, 'pvd', 'sxCt');
  if (p.bad) return badOpt(ctx, 'swcopy', 'swcopy [-p] -s source [-x option=value] [software_selections] [@ target_depot]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  const { os } = ctx.state;
  const xo = xOptions(ctx, p.xs);
  if (!xo) return 1;
  if (!p.vals.s || !p.sel.length) {
    ctx.err(`ERROR:   ${!p.vals.s ? 'A source must be specified in non-interactive mode (use -s).' : 'No software selections were specified.'}\n`);
    return 1;
  }
  const dest = p.target ? rootPath(p.target) : '/var/spool/sw';
  if (!dest.startsWith('/')) {
    ctx.err(`ERROR:   "${dest}" is not an absolute path.\n`);
    return 1;
  }
  const tgt = hostAt(ctx, dest);
  const src = hostAt(ctx, p.vals.s);
  const depot = os.depots[p.vals.s];
  if (!depot) {
    session(ctx, 'swcopy', `${selHead(ctx, tgt)}ERROR:   Could not contact the source "${src}". The source does not exist or is not a valid depot.\n       * Selection failed.\n`, false);
    return 1;
  }
  const picks = pickFrom(ctx, 'swcopy', depot, src, p.sel, tgt);
  if (!picks) return 1;
  const have = os.depots[dest] ?? [];
  let body = `${selHead(ctx, tgt)}       * Source connection succeeded for "${src}".\n       * Source and target succeeded for "${src}".\n       * Selection succeeded.\n\n       * Beginning Analysis and Execution\n       * Session selections have been saved in the file\n         "/.sw/sessions/swcopy.last".\n`;
  const todo = [];
  for (const x of picks) {
    if (have.some((i) => i.tag === x.tag && i.rev === x.rev)) body += `WARNING: "${tgt}" already has the same revision of ${x.tag},r=${x.rev}; it will be skipped.\n`;
    else todo.push(x);
    for (const req of x.requires ?? []) {
      const dep = depot.find((d) => d.tag === req);
      if (dep && !todo.includes(dep) && !have.some((i) => i.tag === req)) todo.push(dep);
    }
  }
  body += `       * The analysis phase succeeded for "${tgt}".\n`;
  if (p.flags.has('p')) {
    body += '       * Analysis succeeded (preview only, nothing was copied).\n';
    session(ctx, 'swcopy', body);
    return 0;
  }
  const merged = have.filter((i) => !todo.some((x) => x.tag === i.tag));
  os.depots[dest] = [...merged, ...todo.map((x) => structuredClone(x))];
  ctx.vfs.mkdirp(dest, '/', { owner: 'root', group: 'sys' });
  body += `       * The execution phase succeeded for "${tgt}".\n       * Analysis and Execution succeeded.\n`;
  session(ctx, 'swcopy', body);
  return 0;
}

export function swverify(ctx, args) {
  const p = parseSw(args, 'vF', 'xCt');
  if (p.bad) return badOpt(ctx, 'swverify', 'swverify [-x option=value] [software_selections] [@ target_selections]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  const { os } = ctx.state;
  const tgt = hostRoot(ctx);
  let body = `${selHead(ctx, tgt)}       * Selection succeeded.\n\n       * Beginning Analysis\n`;
  const sel = p.sel.length ? p.sel : os.packages.map((x) => x.tag);
  for (const s of sel) {
    const pkg = os.packages.find((x) => x.tag === parseSel(s).tag);
    if (!pkg) {
      session(ctx, 'swverify', `${selHead(ctx, tgt)}ERROR:   The software selection "${s}" was not found on "${tgt}".\n       * Selection had errors.\n`, false);
      return 1;
    }
    const missing = pkg.files.filter((f) => !ctx.vfs.stat(f, '/'));
    if (missing.length) {
      body += missing.map((f) => `ERROR:   File "${f}" is missing (fileset ${pkg.tag}).\n`).join('');
      session(ctx, 'swverify', body + '       * Analysis failed.\n', false);
      return 1;
    }
  }
  body += `       * The analysis phase succeeded for "${tgt}".\n       * Verification succeeded.\n`;
  session(ctx, 'swverify', body);
  return 0;
}

export function swjob(ctx, args) {
  const p = parseSw(args, '', 'a');
  if (p.bad) return badOpt(ctx, 'swjob', 'swjob -a log [job_id ...] [@ target_selections]', p.bad, 1);
  if (agentDown(ctx)) return 1;
  if (p.vals.a !== 'log' || !p.sel.length) {
    ctx.err('swjob: 이 옵션 조합은 시뮬레이터가 아직 지원하지 않습니다\n사용법: swjob -a log 작업ID [@ 대상]\n');
    return 2;
  }
  let status = 0;
  for (const id of p.sel) {
    const job = ctx.state.os.sdJobs.find((j) => j.id === id);
    if (!job) {
      ctx.err(`ERROR:   The job "${id}" was not found on "${hostRoot(ctx)}".\n`);
      status = 1;
      continue;
    }
    ctx.out(job.text);
  }
  return status;
}

export function swagentd(ctx, args) {
  const p = getopts(args, 'krsv');
  if (p.bad) return badOpt(ctx, 'swagentd', 'swagentd [-k|-r|-s]', p.bad, 1);
  const { os } = ctx.state;
  const svc = os.services.swagentd;
  const mode = [...p.flags].filter((c) => 'krs'.includes(c));
  if (mode.length !== 1 || p.rest.length) {
    ctx.err('usage: swagentd [-k|-r|-s]\n');
    return 1;
  }
  const stop = () => {
    const i = os.procs.findIndex((x) => x.svc === 'swagentd');
    if (i >= 0) os.procs.splice(i, 1);
    svc.running = false;
  };
  const start = () => {
    const pid = newPid(ctx.state);
    svc.running = true;
    svc.pid = pid;
    os.procs.push({ pid, ppid: 1, user: 'root', cmd: svc.cmd, start: ctx.vfs.now(), tty: '?', time: '0:00', c: 0, svc: 'swagentd' });
  };
  if (mode[0] === 's') {
    ctx.out(svc.running ? `swagentd: The SD agent daemon is running (pid ${svc.pid}).\n` : 'swagentd: The SD agent daemon is not running.\n');
    return svc.running ? 0 : 1;
  }
  if (mode[0] === 'k') {
    if (!svc.running) {
      ctx.err('swagentd: The SD agent daemon is not running.\n');
      return 1;
    }
    stop();
    return 0;
  }
  if (svc.running) stop();
  start();
  return 0;
}
