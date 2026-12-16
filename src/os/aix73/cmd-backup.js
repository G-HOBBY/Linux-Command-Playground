// 백업과 복원: backup, restore, mksysb, tar. 아카이브는 가상 파일에 JSON으로 저장한다.
import { getopt, badFlag, usage, lpad, pad, dateLine, aixDate } from './lib.js';
import { modeString } from '../../commands/util.js';

const MAGIC = 'AIXSIM-ARCHIVE\n';
const ENOENT = 'A file or directory in the path name does not exist.';

function collect(ctx, shownPath, node, abs, out) {
  const e = { path: shownPath, type: node.type, mode: node.mode, owner: node.owner, group: node.group, mtime: node.mtime.toISOString() };
  if (node.type === 'f') e.content = node.content;
  if (node.type === 'l') e.target = node.target;
  out.push(e);
  if (node.type === 'd') {
    for (const k of Object.keys(node.children).sort()) collect(ctx, `${shownPath.replace(/\/$/, '')}/${k}`, node.children[k], `${abs}/${k}`, out);
  }
}

function readArchive(ctx, file) {
  const n = ctx.vfs.stat(file, ctx.state.cwd);
  if (!n || n.type !== 'f') return { error: `${file}: ${ENOENT}` };
  if (!n.content.startsWith(MAGIC)) return { error: `${file}: The archive is not in a format this simulator can read.` };
  return { data: JSON.parse(n.content.slice(MAGIC.length)) };
}

function writeArchive(ctx, file, entries, kind) {
  const body = MAGIC + JSON.stringify({ kind, date: ctx.vfs.now().toISOString(), entries });
  ctx.vfs.writeFile(file, ctx.state.cwd, body, { owner: ctx.state.user, group: ctx.state.user });
}

const bytes = (e) => (e.type === 'f' ? new TextEncoder().encode(e.content).length : 0);
const blocks = (e) => Math.ceil(bytes(e) / 512);

function restoreEntries(ctx, entries, onEach) {
  const { vfs, state } = ctx;
  for (const e of entries) {
    try {
      if (e.type === 'd') {
        if (!vfs.stat(e.path, state.cwd)) vfs.mkdirp(e.path, state.cwd, { owner: e.owner, group: e.group });
      } else {
        const abs = vfs.abs(e.path, state.cwd);
        vfs.mkdirp(abs.slice(0, abs.lastIndexOf('/')) || '/', '/', { owner: e.owner, group: e.group });
        if (e.type === 'l') vfs.symlink(abs, e.target);
        else vfs.writeFile(abs, '/', e.content, { owner: e.owner, group: e.group, mode: e.mode });
        const n = vfs.stat(abs, '/', false);
        n.mode = e.mode;
        n.owner = e.owner;
        n.group = e.group;
        n.mtime = new Date(e.mtime);
      }
    } catch (err) {
      ctx.err(`${e.path}: ${err.message}\n`);
      return 1;
    }
    onEach(e);
  }
  return 0;
}

export function backup(ctx, args) {
  const p = getopt(args, 'iuv0123456789', 'f');
  if (p.bad) return badFlag(ctx, 'backup', p, 'backup -i [-v] [-f Device] | -Level [-u] [-f Device] FileSystem');
  if (!p.vals.f) {
    ctx.err('backup: 백업 대상 장치나 파일을 -f 로 지정해야 합니다 (시뮬레이터에는 테이프 장치가 없습니다)\n');
    return 1;
  }
  const entries = [];
  if (p.flags.has('i')) {
    for (const name of ctx.stdin.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const r = ctx.vfs.lookup(name, ctx.state.cwd, false);
      if (!r) {
        ctx.err(`backup: ${name}: ${ENOENT}\n`);
        continue;
      }
      collect(ctx, name, r.node, r.path, entries);
    }
  } else {
    const level = [...p.flags].find((c) => /\d/.test(c));
    if (level === undefined || p.rest.length !== 1) return usage(ctx, 'backup -i [-v] [-f Device] | -Level [-u] [-f Device] FileSystem');
    const fsn = ctx.state.os.fss.find((f) => f.mount === p.rest[0]);
    if (!fsn) {
      ctx.err(`backup: ${p.rest[0]} is not a file system mount point.\n`);
      return 1;
    }
    const r = ctx.vfs.lookup(p.rest[0], ctx.state.cwd);
    collect(ctx, p.rest[0], r.node, r.path, entries);
  }
  writeArchive(ctx, p.vals.f, entries, 'backup');
  ctx.out(`Backing up to ${p.vals.f}.\n`);
  if (p.flags.has('v')) for (const e of entries) ctx.out(`a ${lpad(blocks(e), 6)} ${e.path}\n`);
  ctx.out(`Cannot determine the number of blocks to backup. \nBackup finished on ${dateLine(ctx.vfs.now(), ctx.state.tz, ctx.profile.tzAbbr)}; ${entries.length} entries.\n`);
  return 0;
}

export function restore(ctx, args) {
  const p = getopt(args, 'xTrqvdh', 'f');
  if (p.bad) return badFlag(ctx, 'restore', p, 'restore {-x | -T} [-q] [-v] [-f Device] [File ...]');
  if (!p.vals.f) {
    ctx.err('restore: -f 로 백업 파일을 지정해야 합니다\n');
    return 1;
  }
  if (p.flags.has('r')) {
    ctx.err('restore: -r(파일시스템 전체 복원)은 시뮬레이터가 지원하지 않습니다\n');
    return 2;
  }
  if (!p.flags.has('x') && !p.flags.has('T')) return usage(ctx, 'restore {-x | -T} [-q] [-v] [-f Device] [File ...]');
  const a = readArchive(ctx, p.vals.f);
  if (a.error) {
    ctx.err(`restore: ${a.error}\n`);
    return 1;
  }
  const { data } = a;
  const when = new Date(data.date);
  const head = `New volume on ${p.vals.f}:\n\tCluster size is 51200 bytes (100 blocks).\n\tVolume number 1\n\tDate of backup: ${dateLine(when, ctx.state.tz, ctx.profile.tzAbbr).replace(/ KST/, '')}\n\tFiles are backed up by name.\n\tUser is root.\n`;
  const want = p.rest.length ? data.entries.filter((e) => p.rest.some((r) => e.path === r || e.path.startsWith(r.replace(/\/$/, '') + '/'))) : data.entries;
  if (p.rest.length && !want.length) {
    ctx.err(`restore: ${p.rest[0]} not found on media.\n`);
    return 1;
  }
  if (p.flags.has('T')) {
    ctx.out(head);
    for (const e of want) ctx.out(`${lpad(blocks(e) || 1, 7)} ${e.path}\n`);
    return 0;
  }
  if (p.flags.has('v')) ctx.out(head);
  return restoreEntries(ctx, want, (e) => {
    if (p.flags.has('v')) ctx.out(`x ${lpad(bytes(e), 8)} ${e.path}\n`);
  });
}

// 진행 줄: 25%씩 끊어 "N of M files (P%)" 형식으로 낸다.
function progress(n) {
  const steps = n < 4 ? [100] : [25, 50, 75, 100];
  return steps.map((pc) => `${Math.ceil((n * pc) / 100)} of ${n} files (${pc}%)\n`).join('');
}

export async function mksysb(ctx, args) {
  const p = getopt(args, 'ieXpmvGb', 'ZPp');
  if (p.bad) return badFlag(ctx, 'mksysb', p, 'mksysb [-e] [-i | -m] [-X] Device | File');
  if (p.rest.length !== 1) return usage(ctx, 'mksysb [-e] [-i | -m] [-X] Device | File');
  const target = p.rest[0];
  if (!target.startsWith('/') || target.startsWith('/dev/')) {
    ctx.err(`mksysb: ${target} 장치를 열 수 없습니다. 시뮬레이터에서는 파일 경로로 지정하세요 (예: /tmp/root.mksysb)\n`);
    return 1;
  }
  const entries = [];
  for (const top of ['etc', 'home', 'usr', 'var', 'opt', 'admin']) {
    const r = ctx.vfs.lookup('/' + top, '/', false);
    if (r) collect(ctx, '/' + top, r.node, r.path, entries);
  }
  writeArchive(ctx, target, entries, 'mksysb');
  ctx.out(`Creating information file (/image.data) for rootvg.\n\nCreating list of files to back up.\nBacking up ${entries.length} files\n${progress(entries.length)}0512-038 mksysb: Backup Completed Successfully.\n`);
  return 0;
}

// savevg: 마운트된 볼륨 그룹의 파일시스템 내용을 아카이브 파일로 저장한다.
export function savevg(ctx, args) {
  const p = getopt(args, 'eimvXnrb', 'fp');
  if (p.bad) return badFlag(ctx, 'savevg', p, 'savevg [-eimvX] -f Device | File VGName');
  if (!p.vals.f || p.rest.length !== 1) return usage(ctx, 'savevg [-eimvX] -f Device | File VGName');
  const name = p.rest[0];
  const o = ctx.state.os;
  if (!o.vgs.some((v) => v.name === name)) {
    ctx.err(`0516-306 savevg: Unable to find volume group ${name} in the Device Configuration Database.\n`);
    return 1;
  }
  if (name === 'rootvg') {
    ctx.err('savevg: rootvg 는 mksysb 로 백업합니다\n');
    return 1;
  }
  const target = p.vals.f;
  if (!target.startsWith('/') || target.startsWith('/dev/')) {
    ctx.err(`savevg: ${target} 장치를 열 수 없습니다. 시뮬레이터에서는 파일 경로로 지정하세요 (예: /tmp/${name}.savevg)\n`);
    return 1;
  }
  const entries = [];
  for (const fsx of o.fss) {
    const lv = o.lvs.find((l) => l.name === fsx.lv);
    if (lv?.vg !== name || !o.mounted.includes(fsx.mount)) continue;
    const r = ctx.vfs.lookup(fsx.mount, '/', false);
    if (r) collect(ctx, fsx.mount, r.node, r.path, entries);
  }
  writeArchive(ctx, target, entries, 'savevg');
  ctx.out(`Creating information file (/tmp/vgdata/${name}/${name}.data) for ${name}.\n\nCreating list of files to back up.\nBacking up ${entries.length} files\n${progress(entries.length)}0512-038 savevg: Backup Completed Successfully.\n`);
  return 0;
}

// ---- tar ----

export function tar(ctx, args) {
  let argv = args;
  if (argv[0] && !argv[0].startsWith('-') && /^[cxtvfp]+$/.test(argv[0])) argv = ['-' + argv[0], ...argv.slice(1)];
  const p = getopt(argv, 'cxtvpPN', 'f');
  if (p.bad) return badFlag(ctx, 'tar', p, 'tar {-c | -x | -t} [-v] [-f Archive] [File ...]');
  const mode = ['c', 'x', 't'].filter((m) => p.flags.has(m));
  if (mode.length !== 1) return usage(ctx, 'tar {-c | -x | -t} [-v] [-f Archive] [File ...]');
  const file = p.vals.f;
  if (!file) {
    ctx.err('tar: 아카이브를 -f 로 지정해야 합니다 (시뮬레이터에는 테이프 장치가 없습니다)\n');
    return 1;
  }
  const v = p.flags.has('v');
  if (mode[0] === 'c') {
    if (!p.rest.length) return usage(ctx, 'tar -c [-v] -f Archive File ...');
    const entries = [];
    let status = 0;
    for (const f of p.rest) {
      const r = ctx.vfs.lookup(f, ctx.state.cwd, false);
      if (!r) {
        ctx.err(`tar: ${f}: ${ENOENT}\n`);
        status = 1;
        continue;
      }
      collect(ctx, f, r.node, r.path, entries);
    }
    writeArchive(ctx, file, entries, 'tar');
    if (v) for (const e of entries) ctx.out(`a ${e.path}, ${blocks(e)} media blocks.\n`);
    return status;
  }
  const a = readArchive(ctx, file);
  if (a.error) {
    ctx.err(`tar: ${a.error}\n`);
    return 1;
  }
  const want = p.rest.length ? a.data.entries.filter((e) => p.rest.some((r) => e.path === r || e.path.startsWith(r.replace(/\/$/, '') + '/'))) : a.data.entries;
  if (mode[0] === 't') {
    for (const e of want) {
      if (!v) ctx.out(e.path + '\n');
      else {
        const u = ctx.state.os.users[e.owner]?.id ?? 0;
        const g = ctx.state.gids[e.group === 'root' ? 'system' : e.group] ?? 0;
        ctx.out(`${modeString(e, false)} ${lpad(u, 3)}/${pad(g, 3)} ${lpad(bytes(e), 7)} ${aixDate(new Date(e.mtime), ctx.vfs.now(), ctx.state.tz)} ${e.path}\n`);
      }
    }
    return 0;
  }
  return restoreEntries(ctx, want, (e) => {
    if (v) ctx.out(`x ${e.path}, ${bytes(e)} bytes, ${blocks(e)} media blocks.\n`);
  });
}
