import * as fs from './fs.js';
import * as text from './text.js';
import * as sys from './sys.js';

export const coreCommands = {
  ls: fs.ls,
  cat: fs.cat,
  mkdir: fs.mkdir,
  touch: fs.touch,
  rm: fs.rm,
  cp: fs.cp,
  mv: fs.mv,
  chmod: fs.chmod,
  chown: fs.chown,
  find: fs.find,
  echo: text.echo,
  head: text.head,
  tail: text.tail,
  wc: text.wc,
  grep: text.grep,
  pwd: sys.pwd,
  cd: sys.cd,
  whoami: sys.whoami,
  hostname: sys.hostname,
  uname: sys.uname,
  id: sys.id,
  clear: sys.clear,
  date: sys.date,
  history: sys.history,
};
