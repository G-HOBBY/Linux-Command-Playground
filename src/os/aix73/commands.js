import * as base from './cmd-base.js';
import * as sys from './cmd-sys.js';
import * as lvm from './cmd-lvm.js';
import * as sw from './cmd-sw.js';
import * as src from './cmd-src.js';
import * as user from './cmd-user.js';
import * as net from './cmd-net.js';
import * as perf from './cmd-perf.js';
import * as backup from './cmd-backup.js';
import * as extra from './cmd-extra.js';
import * as rpmCmds from './cmd-rpm.js';
import * as power from './cmd-power.js';

const pick = (mod, names) => Object.fromEntries(names.map((n) => [n, mod[n]]));

export const commands = {
  export: base.exportCmd,
  ...pick(base, ['cat', 'cp', 'mv', 'rm', 'mkdir', 'touch', 'chmod', 'chown', 'head', 'tail', 'wc', 'grep', 'find', 'echo', 'print', 'pwd', 'history', 'date', 'uname', 'id', 'groups', 'ls', 'ln', 'rmdir', 'chgrp', 'du', 'sort', 'uniq', 'cut', 'tee', 'more', 'pg', 'ps', 'kill', 'sleep', 'who', 'uptime', 'env', 'whence', 'umask', 'ulimit', 'df']),
  ...pick(sys, ['oslevel', 'prtconf', 'lsdev', 'lsattr', 'chdev', 'mkdev', 'rmdev', 'lscfg', 'cfgmgr', 'errpt', 'errclear', 'errlogger', 'bootinfo', 'bootlist', 'lsps', 'smitty', 'smit', 'crontab', 'bosboot']),
  ...pick(lvm, ['lsvg', 'lspv', 'lslv', 'lsfs', 'mklv', 'rmlv', 'extendlv', 'mkvg', 'extendvg', 'reducevg', 'crfs', 'chfs', 'rmfs', 'mount', 'umount']),
  ...pick(sw, ['lslpp', 'installp', 'geninstall', 'install_all_updates', 'instfix', 'emgr', 'lppchk']),
  ...pick(rpmCmds, ['rpm', 'dnf', 'yum']),
  shutdown: power.shutdown,
  reboot: power.rebootCmd,
  halt: power.halt,
  ...pick(src, ['lssrc', 'startsrc', 'stopsrc', 'refresh', 'lsitab', 'mkitab', 'chitab', 'rmitab']),
  ...pick(user, ['lsuser', 'mkuser', 'chuser', 'rmuser', 'passwd', 'lsgroup', 'mkgroup', 'chgroup', 'rmgroup']),
  ...pick(net, ['ifconfig', 'entstat', 'netstat', 'no', 'ping', 'mktcpip', 'hostname']),
  ...pick(perf, ['vmstat', 'iostat', 'topas', 'lparstat', 'svmon', 'sar']),
  ...pick(backup, ['backup', 'restore', 'mksysb', 'savevg', 'tar']),
  ...pick(extra, ['basename', 'dirname', 'tty', 'logname', 'getconf', 'lsvgfs', 'odmget', 'lsparent']),
  true: extra.trueCmd,
  false: extra.falseCmd,
};
