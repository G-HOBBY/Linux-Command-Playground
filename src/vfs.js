const MSG = {
  ENOENT: 'No such file or directory',
  EEXIST: 'File exists',
  ENOTDIR: 'Not a directory',
  EISDIR: 'Is a directory',
  ENOTEMPTY: 'Directory not empty',
  EPERM: 'Operation not permitted',
  EACCES: 'Permission denied',
};

export class FsError extends Error {
  constructor(code) {
    super(MSG[code] ?? code);
    this.code = code;
  }
}

export class VFS {
  constructor(now = () => new Date()) {
    this.now = now;
    this.root = this.mk('d', 0o755);
  }

  mk(type, mode, owner = 'root', group = 'root') {
    const n = { type, mode, owner, group, mtime: this.now() };
    if (type === 'd') n.children = {};
    if (type === 'f') n.content = '';
    return n;
  }

  abs(path, cwd = '/') {
    const out = [];
    for (const p of (path.startsWith('/') ? path : `${cwd}/${path}`).split('/')) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return '/' + out.join('/');
  }

  lookup(path, cwd = '/', follow = true, depth = 0) {
    if (depth > 8) return null;
    const parts = (path.startsWith('/') ? path : `${cwd}/${path}`).split('/').filter(Boolean);
    let stack = [];
    let cur = this.root;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === '.') continue;
      if (p === '..') {
        stack.pop();
        cur = this.walk(stack);
        continue;
      }
      if (cur.type !== 'd') return null;
      const next = cur.children[p];
      if (!next) return null;
      const last = i === parts.length - 1;
      if (next.type === 'l' && (follow || !last)) {
        const r = this.lookup(next.target, '/' + stack.join('/'), true, depth + 1);
        if (!r) return null;
        stack = r.path.split('/').filter(Boolean);
        cur = r.node;
        continue;
      }
      stack.push(p);
      cur = next;
    }
    return { node: cur, path: '/' + stack.join('/') };
  }

  walk(stack) {
    let c = this.root;
    for (const s of stack) c = c.children[s];
    return c;
  }

  stat(path, cwd, follow = true) {
    return this.lookup(path, cwd, follow)?.node ?? null;
  }

  parentOf(path, cwd) {
    const abs = this.abs(path, cwd);
    if (abs === '/') throw new FsError('EEXIST');
    const i = abs.lastIndexOf('/');
    const r = this.lookup(abs.slice(0, i) || '/');
    if (!r) throw new FsError('ENOENT');
    if (r.node.type !== 'd') throw new FsError('ENOTDIR');
    return { dir: r.node, name: abs.slice(i + 1), abs };
  }

  mkdir(path, cwd, { owner = 'root', group = 'root', mode = 0o755 } = {}) {
    const p = this.parentOf(path, cwd);
    if (p.dir.children[p.name]) throw new FsError('EEXIST');
    const n = this.mk('d', mode, owner, group);
    p.dir.children[p.name] = n;
    p.dir.mtime = this.now();
    return n;
  }

  mkdirp(path, cwd, opts) {
    let acc = '';
    for (const part of this.abs(path, cwd).split('/').filter(Boolean)) {
      acc += '/' + part;
      const ex = this.stat(acc, '/');
      if (!ex) this.mkdir(acc, '/', opts);
      else if (ex.type !== 'd') throw new FsError('ENOTDIR');
    }
  }

  symlink(path, target) {
    const p = this.parentOf(path, '/');
    const n = this.mk('l', 0o777);
    n.target = target;
    p.dir.children[p.name] = n;
  }

  readFile(path, cwd) {
    const n = this.stat(path, cwd);
    if (!n) throw new FsError('ENOENT');
    if (n.type === 'd') throw new FsError('EISDIR');
    return n.content;
  }

  writeFile(path, cwd, content, { append = false, owner = 'root', group = 'root', mode = 0o644 } = {}) {
    const ex = this.stat(path, cwd);
    if (ex) {
      if (ex.type === 'd') throw new FsError('EISDIR');
      ex.content = append ? ex.content + content : content;
      ex.mtime = this.now();
      return ex;
    }
    const p = this.parentOf(path, cwd);
    const n = this.mk('f', mode, owner, group);
    n.content = content;
    p.dir.children[p.name] = n;
    p.dir.mtime = this.now();
    return n;
  }

  remove(path, cwd) {
    const p = this.parentOf(path, cwd);
    if (!p.dir.children[p.name]) throw new FsError('ENOENT');
    delete p.dir.children[p.name];
    p.dir.mtime = this.now();
  }

  clone(node, { owner } = {}) {
    const c = { ...node, mtime: this.now() };
    if (owner) {
      c.owner = owner;
      c.group = owner;
    }
    if (node.type === 'd') {
      c.children = {};
      for (const [k, v] of Object.entries(node.children)) c.children[k] = this.clone(v, { owner });
    }
    return c;
  }

  put(path, cwd, node) {
    const p = this.parentOf(path, cwd);
    p.dir.children[p.name] = node;
    p.dir.mtime = this.now();
  }

  nlink(node) {
    if (node.type !== 'd') return 1;
    return 2 + Object.values(node.children).filter((c) => c.type === 'd').length;
  }

  size(node) {
    if (node.type === 'd') return 4096;
    if (node.type === 'l') return node.target.length;
    return new TextEncoder().encode(node.content).length;
  }
}
