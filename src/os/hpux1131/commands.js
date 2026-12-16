import { SERVICES } from './state.js';
import * as files from './cmd-files.js';
import * as text from './cmd-text.js';
import * as sys from './cmd-sys.js';
import * as soft from './cmd-soft.js';
import * as disk from './cmd-disk.js';
import * as net from './cmd-net.js';
import * as flow from './cmd-flow.js';

export const commands = {
  ls: files.ls, cat: files.cat, cp: files.cp, mv: files.mv, rm: files.rm, mkdir: files.mkdir, rmdir: files.rmdir,
  touch: files.touch, ln: files.ln, chmod: files.chmod, chown: files.chown, chgrp: files.chgrp, find: files.find,
  file: files.file, du: files.du, bdf: files.bdf, df: files.df, basename: files.basename, dirname: files.dirname,
  getacl: files.getacl, setacl: files.setacl, umask: files.umask, cd: files.cd, pwd: files.pwd,
  echo: text.echo, head: text.head, tail: text.tail, wc: text.wc, grep: text.grep, egrep: text.egrep, fgrep: text.fgrep,
  sort: text.sort, uniq: text.uniq, cut: text.cut, tr: text.tr, tee: text.tee, more: text.more, pg: text.pg,
  env: text.env, export: text.exportCmd, unset: text.unset,
  id: sys.id, groups: sys.groups, who: sys.who, w: sys.w, last: sys.last, logins: sys.logins, passwd: sys.passwd,
  useradd: sys.useradd, usermod: sys.usermod, userdel: sys.userdel, groupadd: sys.groupadd, groupmod: sys.groupmod, groupdel: sys.groupdel,
  uname: sys.uname, hostname: sys.hostname, uptime: sys.uptime, ps: sys.ps, top: sys.top, vmstat: sys.vmstat, sar: sys.sar,
  iostat: sys.iostat, swapinfo: sys.swapinfo, swapon: sys.swapon, machinfo: sys.machinfo, model: sys.model, getconf: sys.getconf,
  kill: sys.kill, sleep: sys.sleep, date: sys.date, kctune: sys.kctune, crontab: sys.crontab, init: sys.init, telinit: sys.init,
  tar: sys.tar,
  swlist: soft.swlist, swinstall: soft.swinstall, swremove: soft.swremove, swverify: soft.swverify,
  swcopy: soft.swcopy, swjob: soft.swjob, swagentd: soft.swagentd,
  shutdown: flow.shutdown, reboot: flow.reboot, at: flow.at,
  cmviewcl: flow.cmviewcl, cmrunpkg: flow.cmrunpkg, cmhaltpkg: flow.cmhaltpkg, cmmodpkg: flow.cmmodpkg,
  ioscan: disk.ioscan, insf: disk.insf, diskinfo: disk.diskinfo, fstyp: disk.fstyp, pvcreate: disk.pvcreate, pvdisplay: disk.pvdisplay,
  vgcreate: disk.vgcreate, vgextend: disk.vgextend, vgremove: disk.vgremove, vgchange: disk.vgchange, vgdisplay: disk.vgdisplay,
  lvcreate: disk.lvcreate, lvdisplay: disk.lvdisplay, lvextend: disk.lvextend, lvreduce: disk.lvreduce, lvremove: disk.lvremove,
  vgcfgbackup: disk.vgcfgbackup, lvlnboot: disk.lvlnboot, newfs: disk.newfs, mkfs: disk.mkfs, extendfs: disk.extendfs,
  fsadm: disk.fsadm, fsck: disk.fsck, mount: disk.mount, umount: disk.umount,
  lanscan: net.lanscan, ifconfig: net.ifconfig, netstat: net.netstat, ping: net.ping, arp: net.arp, nwmgr: net.nwmgr,
};

for (const [key, svc] of Object.entries(SERVICES)) commands[`/sbin/init.d/${svc.script}`] = sys.rcScript(key);
