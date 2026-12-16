import { coreutils } from './cat-coreutils.js';
import { utilLinux } from './cat-utillinux.js';
import { procps, systemdTools } from './cat-systemd.js';
import { network } from './cat-network.js';
import { storage } from './cat-storage.js';
import { security } from './cat-security.js';
import { pkgTools } from './cat-pkgdev.js';
import { sysAdmin } from './cat-admin.js';
import { containers, compress, editorsMisc } from './cat-misc.js';
import { accessAndMore, bashBuiltins } from './cat-final.js';
import { lastGroup } from './cat-last.js';

export const groups = [coreutils, utilLinux, procps, systemdTools, network, storage, security, pkgTools, sysAdmin, containers, compress, editorsMisc, accessAndMore, bashBuiltins, lastGroup];
