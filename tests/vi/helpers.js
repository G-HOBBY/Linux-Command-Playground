// vi 편집기 테스트 공용 도구
import { createEditor } from '../../src/vi/editor.js';
import { keysOf } from '../../src/vi/practice.js';

export const SIZE = { rows: 24, cols: 80 };
export const VIM = { kind: 'vim', version: '9.0', showmode: true, ruler: true, compatible: false, name: 'vim' };
export const TINY = { kind: 'vim-tiny', version: '9.0', showmode: false, ruler: false, compatible: true, name: 'vi' };
export const VI = { kind: 'vi', version: '', showmode: false, ruler: false, compatible: true, name: 'vi' };

export const tests = [];
export function t(name, fn) {
  tests.push({ name, fn });
}

export function makeIO(files = {}) {
  const io = {
    files,
    ran: [],
    write(path, text, o = {}) {
      files[path] = (o.append ? files[path] || '' : '') + text;
      return null;
    },
    read: (path) => (path in files ? files[path] : null),
    exists: (path) => path in files,
    async run(cmd, stdin) {
      io.ran.push([cmd, stdin]);
      if (cmd.startsWith('echo ')) return { out: cmd.slice(5) + '\n', status: 0 };
      if (cmd === 'sort') return { out: stdin.split('\n').filter((x) => x !== '').sort().join('\n') + '\n', status: 0 };
      if (cmd === 'tr a-z A-Z') return { out: stdin.toUpperCase(), status: 0 };
      return { out: '', status: 0 };
    },
  };
  return io;
}

export function make(text, o = {}) {
  const io = o.io || makeIO(o.files || {});
  return createEditor({
    text,
    filename: o.filename === undefined ? 'f.txt' : o.filename,
    isNew: !!o.isNew,
    readonly: !!o.readonly,
    flavor: o.flavor || VIM,
    io,
    initCommands: o.init || [],
    startupScreen: !!o.startup,
  });
}

export async function press(e, keys) {
  for (const k of keysOf(keys)) await e.key(k, SIZE);
  return e;
}

export async function run(text, keys, o) {
  const e = make(text, o);
  await press(e, keys);
  return e;
}

export async function out(text, keys, o) {
  return (await run(text, keys, o)).text();
}

export function strip(s) {
  return s.replace(/\x1b\[[0-9;]*m/g, '');
}
export function screen(e, rows = 24, cols = 80) {
  return e.frame(rows, cols).map(strip);
}
export function bottom(e, rows = 24, cols = 80) {
  const f = screen(e, rows, cols);
  return f[f.length - 1].slice(0, 61).trimEnd();
}
export function pos(e) {
  const c = e.cursor();
  return `${c.row},${c.col}`;
}

export function eq(a, b, msg = '') {
  if (a !== b) throw new Error(`${msg}\n  기대: ${JSON.stringify(b)}\n  실제: ${JSON.stringify(a)}`);
}

// [이름, 시작 텍스트, 키, 기대 텍스트, (옵션)]
export const TEXT_CASES = [];
export function tx(name, text, keys, expected, o) {
  TEXT_CASES.push(name);
  t(name, async () => eq(await out(text, keys, o), expected));
}
// 커서 위치 확인 [row,col]
export function cur(name, text, keys, rc, o) {
  t(name, async () => eq(pos(await run(text, keys, o)), rc.join(',')));
}

