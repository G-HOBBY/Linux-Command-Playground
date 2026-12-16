import { base } from './base.js';
import { admin } from './admin.js';
import { ipsSmf } from './ips_smf.js';
import { zfsDisk } from './zfs_disk.js';
import { netw } from './net.js';
import { secur } from './security.js';
import { perf } from './perf.js';
import { virt } from './virt.js';
import { misc } from './misc.js';
import { daemons } from './daemons.js';
import { old } from './old.js';
import { late } from './late.js';

export const blocks = [base, admin, ipsSmf, zfsDisk, netw, secur, perf, virt, misc, daemons, old, late];
