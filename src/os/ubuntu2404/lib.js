// 공용 도우미: 시각 서식, 표, 권한 확인, 로그 기록
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const p2 = (n) => String(n).padStart(2, '0');

export function parts(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
  });
  const o = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return { wd: o.weekday, mo: Number(o.month), mon: MON[Number(o.month) - 1], day: Number(o.day), year: Number(o.year), hh: o.hour === '24' ? '00' : o.hour, mm: o.minute, ss: o.second };
}

export function tzOffset(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' });
  const v = f.formatToParts(d).find((x) => x.type === 'timeZoneName')?.value ?? 'GMT';
  return v === 'GMT' ? '+00:00' : v.replace('GMT', '');
}

const ABBR = { 'Asia/Seoul': 'KST', 'Asia/Tokyo': 'JST', UTC: 'UTC', 'Etc/UTC': 'UTC', 'Asia/Shanghai': 'CST', 'Europe/London': 'GMT' };
export function tzAbbr(d, tz) {
  if (ABBR[tz]) return ABBR[tz];
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' });
  return f.formatToParts(d).find((x) => x.type === 'timeZoneName')?.value ?? tz;
}

export function validTz(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return /^[A-Za-z_]+(\/[A-Za-z_+\-0-9]+)*$/.test(tz);
  } catch (e) {
    if (e instanceof RangeError) return false;
    throw e;
  }
}

export const stamp = (d, tz) => { const x = parts(d, tz); return `${x.mon} ${String(x.day).padStart(2, ' ')} ${x.hh}:${x.mm}:${x.ss}`; };
export const isoDay = (d, tz) => { const x = parts(d, tz); return `${x.year}-${p2(x.mo)}-${p2(x.day)}`; };
export const clock = (d, tz) => { const x = parts(d, tz); return `${x.hh}:${x.mm}:${x.ss}`; };
export const iso = (d, tz) => `${isoDay(d, tz)} ${clock(d, tz)}`;
export const isoZ = (d, tz) => `${isoDay(d, tz)}T${clock(d, tz)}.${String(d.getMilliseconds()).padStart(3, '0')}000${tzOffset(d, tz)}`;
export const longStamp = (d, tz) => `${parts(d, tz).wd} ${iso(d, tz)} ${tzAbbr(d, tz)}`;

export function ago(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}min ${s % 60}s ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}min ago`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ago`;
}

export function humanKiB(k) {
  if (k === 0) return '0B';
  let v = k;
  let i = 0;
  const u = ['Ki', 'Mi', 'Gi', 'Ti'];
  while (v >= 1024 && i < 3) { v /= 1024; i++; }
  return (v < 10 ? v.toFixed(1) : String(Math.round(v))) + u[i];
}

export function dfHuman(k) {
  if (k === 0) return '0';
  if (k < 1024) return `${k}K`;
  let v = k / 1024;
  for (const u of ['M', 'G', 'T']) {
    if (v < 1024 || u === 'T') return (v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v))) + u;
    v /= 1024;
  }
  return '';
}

export function sizeKB(kb) {
  return kb >= 1024 ? `${(kb / 1024).toFixed(kb >= 10240 ? 0 : 1).replace(/\.0$/, '')} MB` : `${kb} kB`;
}

export const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// 열 정렬 표. cols: [{ h, align:'l'|'r', min }]
export function table(cols, rows, { sep = ' ', trim = true } = {}) {
  const w = cols.map((c, i) => Math.max(c.min ?? 0, c.h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (r) => {
    const s = cols.map((c, i) => (c.align === 'r' ? String(r[i]).padStart(w[i]) : String(r[i]).padEnd(w[i]))).join(sep);
    return trim ? s.trimEnd() : s;
  };
  return [line(cols.map((c) => c.h)), ...rows.map(line)].join('\n') + '\n';
}

export const isRoot = (ctx) => ctx.state.user === 'root';

export function inGroup(state, user, group) {
  return Boolean(state.users[user]?.groups.includes(group));
}

// 읽기(4), 쓰기(2), 실행(1) 권한 검사. root는 항상 통과.
export function allowed(ctx, node, bit) {
  const { user } = ctx.state;
  if (user === 'root') return true;
  const m = node.mode;
  if (node.owner === user) return Boolean(m & (bit << 6));
  if (inGroup(ctx.state, user, node.group)) return Boolean(m & (bit << 3));
  return Boolean(m & bit);
}

export function appendLog(vfs, path, text, owner = 'syslog', group = 'adm', mode = 0o640) {
  vfs.writeFile(path, '/', text, { append: true, owner, group, mode });
}

// 저널과 /var/log 파일에 한 줄 남긴다.
export function logEvent(ctx, { unit = null, ident, pid = null, msg, prio = 6, files = ['syslog'] }) {
  const { state, vfs } = ctx;
  const t = vfs.now();
  state.os.journal.push({ t: t.getTime(), unit, ident, pid, msg, prio });
  const line = `${isoZ(t, state.tz)} ${state.hostname} ${ident}${pid ? `[${pid}]` : ''}: ${msg}\n`;
  for (const f of files) appendLog(vfs, `/var/log/${f === 'auth' ? 'auth.log' : f}`, line);
}

export function nextPid(state) {
  return state.os.nextPid++;
}

export function addProc(ctx, proc) {
  const { state, vfs } = ctx;
  const pid = nextPid(state);
  const t = vfs.now();
  state.os.procs.push({ pid, ppid: 1, user: 'root', tty: '?', stat: 'Ss', start: t.getTime(), time: '0:00', vsz: 12000, rss: 4000, cpu: 0, mem: 0.1, ...proc });
  return pid;
}


export function ipToInt(ip) {
  const o = ip.split('.').map(Number);
  return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
}
export const intToIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
export function broadcast(ip, prefix) {
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return intToIp((ipToInt(ip) | ~mask) >>> 0);
}
export function network(ip, prefix) {
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return intToIp((ipToInt(ip) & mask) >>> 0);
}
export const validIp = (s) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(s) && s.split('.').every((x) => Number(x) <= 255);

export function yes(s) {
  return /^y/i.test(s);
}

// Y/n 질문: 빈 입력은 Y
export function yesDefault(s) {
  return s.trim() === '' || /^y/i.test(s);
}

export function levenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}
