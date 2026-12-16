// 보충 명령 2: join, chgrp, ssh-keygen
import { allowed } from '../lib.js';

const enc = new TextEncoder();

export function join(ctx, args) {
  let f1 = 1;
  let f2 = 1;
  let sep = null;
  const unp = new Set();
  const only = new Set();
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-1') f1 = Number(args[++i]);
    else if (a === '-2') f2 = Number(args[++i]);
    else if (a === '-j') f1 = f2 = Number(args[++i]);
    else if (a === '-t') sep = args[++i];
    else if (a === '-a') unp.add(args[++i]);
    else if (a === '-v') only.add(args[++i]);
    else if (a.startsWith('-t') && a.length > 2) sep = a.slice(2);
    else files.push(a);
  }
  if (files.length < 2) {
    ctx.err(files.length ? `join: missing operand after '${files[0]}'\nTry 'join --help' for more information.\n` : "join: missing operand\nTry 'join --help' for more information.\n");
    return 1;
  }
  const load = (f) => {
    if (f === '-') return (ctx.stdin ?? '').replace(/\n$/, '').split('\n').filter((l) => l !== '');
    const n = ctx.vfs.stat(f, ctx.state.cwd);
    if (!n || n.type === 'd' || !allowed(ctx, n, 4)) {
      ctx.err(`join: ${f}: ${!n ? 'No such file or directory' : n.type === 'd' ? 'Is a directory' : 'Permission denied'}\n`);
      return null;
    }
    return n.content.replace(/\n$/, '').split('\n').filter((l) => l !== '');
  };
  const A = load(files[0]);
  const B = load(files[1]);
  if (!A || !B) return 1;
  const split = (l) => (sep === null ? l.trim().split(/\s+/) : l.split(sep));
  const out = sep === null ? ' ' : sep;
  const rowsB = B.map(split);
  const usedB = new Set();
  const rest = (r, k) => r.filter((_, i) => i !== k - 1);
  const emitPair = (key, ra, rb) => ctx.out([key, ...rest(ra, f1), ...rest(rb, f2)].join(out) + '\n');
  const printPairs = !only.size;
  for (const line of A) {
    const ra = split(line);
    const key = ra[f1 - 1] ?? '';
    const matches = rowsB.map((rb, i) => [rb, i]).filter(([rb]) => (rb[f2 - 1] ?? '') === key);
    if (matches.length) {
      for (const [rb, i] of matches) {
        usedB.add(i);
        if (printPairs) emitPair(key, ra, rb);
      }
    } else if (unp.has('1') || only.has('1')) ctx.out([key, ...rest(ra, f1)].join(out) + '\n');
  }
  if (unp.has('2') || only.has('2')) {
    rowsB.forEach((rb, i) => {
      if (!usedB.has(i)) ctx.out([rb[f2 - 1] ?? '', ...rest(rb, f2)].join(out) + '\n');
    });
  }
  return 0;
}

export function chgrp(ctx, args) {
  const recursive = args.includes('-R');
  const verbose = args.includes('-v');
  const rest = args.filter((a) => !/^-[Rv]+$/.test(a) && a !== '-c' && a !== '-f');
  if (rest.length < 2) {
    ctx.err(rest.length ? `chgrp: missing operand after '${rest[0]}'\nTry 'chgrp --help' for more information.\n` : "chgrp: missing operand\nTry 'chgrp --help' for more information.\n");
    return 1;
  }
  const [group, ...files] = rest;
  if (!ctx.state.groups.includes(group)) {
    ctx.err(`chgrp: invalid group: ‘${group}’\n`);
    return 1;
  }
  const mine = ctx.state.users[ctx.state.user]?.groups ?? [];
  let st = 0;
  const apply = (node, shown) => {
    if (ctx.state.user !== 'root' && (node.owner !== ctx.state.user || !mine.includes(group))) {
      ctx.err(`chgrp: changing group of '${shown}': Operation not permitted\n`);
      st = 1;
      return;
    }
    if (verbose) ctx.out(node.group === group ? `group of '${shown}' retained as ${group}\n` : `changed group of '${shown}' from ${node.group} to ${group}\n`);
    node.group = group;
    if (recursive && node.type === 'd') for (const [k, c] of Object.entries(node.children)) apply(c, `${shown.replace(/\/$/, '')}/${k}`);
  };
  for (const f of files) {
    const node = ctx.vfs.stat(f, ctx.state.cwd, false);
    if (!node) {
      ctx.err(`chgrp: cannot access '${f}': No such file or directory\n`);
      st = 1;
    } else apply(node, f);
  }
  return st;
}

const B64 = (bytes) => btoa(String.fromCharCode(...bytes));
const rnd = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

function randomart(digest, label) {
  const W = 17;
  const H = 9;
  const grid = Array.from({ length: H }, () => Array(W).fill(0));
  let x = 8;
  let y = 4;
  for (const byte of digest) {
    for (let s = 0; s < 4; s++) {
      const bits = (byte >> (s * 2)) & 3;
      x = Math.min(W - 1, Math.max(0, x + (bits & 1 ? 1 : -1)));
      y = Math.min(H - 1, Math.max(0, y + (bits & 2 ? 1 : -1)));
      grid[y][x]++;
    }
  }
  const chars = ' .o+=*BOX@%&#/^';
  const lines = grid.map((row, ry) => row.map((v, rx) => (rx === 8 && ry === 4 ? 'S' : chars[Math.min(v, chars.length - 1)])).join(''));
  const [ex, ey] = [x, y];
  lines[ey] = lines[ey].slice(0, ex) + 'E' + lines[ey].slice(ex + 1);
  const top = `+--[${label}]`.padEnd(W + 1, '-') + '+';
  const bottom = '+----[SHA256]'.padEnd(W + 1, '-') + '+';
  return [top, ...lines.map((l) => `|${l}|`), bottom].join('\n');
}

async function fingerprint(blob) {
  const d = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', blob));
  return { d, text: `SHA256:${B64(d).replace(/=+$/, '')}` };
}

const TYPES = { ed25519: ['ssh-ed25519', 256, 'ED25519'], rsa: ['ssh-rsa', 3072, 'RSA'], ecdsa: ['ecdsa-sha2-nistp256', 256, 'ECDSA'] };

export async function sshKeygen(ctx, args) {
  const home = ctx.state.os?.userinfo?.[ctx.state.user]?.home ?? (ctx.state.user === 'root' ? '/root' : `/home/${ctx.state.user}`);
  const get = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  if (args.includes('-l')) {
    const f = get('-f') ?? `${home}/.ssh/id_ed25519`;
    const node = ctx.vfs.stat(f.endsWith('.pub') ? f : `${f}.pub`, ctx.state.cwd) ?? ctx.vfs.stat(f, ctx.state.cwd);
    if (!node || node.type !== 'f') {
      ctx.err(`${f}: No such file or directory\n`);
      return 1;
    }
    const parts = node.content.trim().split(/\s+/);
    const fp = await fingerprint(enc.encode(parts[1] ?? ''));
    const t = Object.values(TYPES).find((v) => v[0] === parts[0]);
    ctx.out(`${t ? t[1] : 256} ${fp.text} ${parts.slice(2).join(' ') || 'no comment'} (${t ? t[2] : 'ED25519'})\n`);
    return 0;
  }
  const type = get('-t') ?? 'rsa';
  if (!TYPES[type]) {
    ctx.err(`unknown key type ${type}\n`);
    return 1;
  }
  const [algo, bits, label] = TYPES[type];
  let path = get('-f');
  ctx.out(`Generating public/private ${type} key pair.\n`);
  if (!path) {
    const def = `${home}/.ssh/id_${type}`;
    const ans = await ctx.ask(`Enter file in which to save the key (${def}): `);
    path = ans.trim() || def;
  }
  if (ctx.vfs.stat(path, ctx.state.cwd)) {
    const ans = await ctx.ask(`${path} already exists.\nOverwrite (y/n)? `);
    if (!/^y/i.test(ans)) return 1;
  }
  let pass = get('-N');
  if (pass === undefined) {
    pass = await ctx.ask('Enter passphrase (empty for no passphrase): ');
    const again = await ctx.ask('Enter same passphrase again: ');
    if (pass !== again) {
      ctx.err('Passphrases do not match.  Try again.\n');
      return 1;
    }
  }
  const comment = get('-C') ?? `${ctx.state.user}@${ctx.state.hostname}`;
  const blob = rnd(type === 'rsa' ? 400 : 51);
  const pub = `${algo} ${B64(blob)} ${comment}\n`;
  const priv = `-----BEGIN OPENSSH PRIVATE KEY-----\n${B64(rnd(type === 'rsa' ? 1800 : 400)).match(/.{1,70}/g).join('\n')}\n-----END OPENSSH PRIVATE KEY-----\n`;
  const own = { owner: ctx.state.user, group: ctx.state.user };
  const dir = ctx.vfs.abs(path, ctx.state.cwd).replace(/\/[^/]*$/, '') || '/';
  if (!ctx.vfs.stat(dir, '/')) {
    ctx.err(`Saving key "${path}" failed: No such file or directory\n`);
    return 1;
  }
  ctx.vfs.writeFile(path, ctx.state.cwd, priv, { ...own, mode: 0o600 });
  ctx.vfs.writeFile(`${path}.pub`, ctx.state.cwd, pub, { ...own, mode: 0o644 });
  const fp = await fingerprint(blob);
  ctx.out(`Your identification has been saved in ${path}\nYour public key has been saved in ${path}.pub\nThe key fingerprint is:\n${fp.text} ${comment}\nThe key's randomart image is:\n${randomart(fp.d, `${label} ${bits}`)}\n`);
  return 0;
}

export const names = { join, chgrp, 'ssh-keygen': sshKeygen };
