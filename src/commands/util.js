export function parseArgs(args, { short = '', valued = '', long = {} } = {}) {
  const flags = new Set();
  const vals = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (!(k in long)) return { error: `unrecognized option '${a}'` };
      const f = long[k];
      if (valued.includes(f)) vals[f] = v ?? args[++i];
      else flags.add(f);
    } else if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valued.includes(c)) {
          vals[c] = a.slice(j + 1) || args[++i];
          break;
        }
        if (!short.includes(c)) return { error: `invalid option -- '${c}'` };
        flags.add(c);
      }
    } else rest.push(a);
  }
  return { flags, vals, rest };
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateParts(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
  });
  const o = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return {
    wd: o.weekday,
    mon: MON[Number(o.month) - 1],
    day: Number(o.day),
    year: Number(o.year),
    hh: o.hour,
    mm: o.minute,
    ss: o.second,
  };
}

export function lsDate(d, now, tz) {
  const p = dateParts(d, tz);
  const diff = now - d;
  const day = String(p.day).padStart(2, ' ');
  if (diff < 0 || diff > 182.62 * 86400000) return `${p.mon} ${day}  ${p.year}`;
  return `${p.mon} ${day} ${p.hh}:${p.mm}`;
}

export function modeString(node, selinuxDot) {
  const t = node.type === 'd' ? 'd' : node.type === 'l' ? 'l' : '-';
  const m = node.mode;
  let s = '';
  for (let i = 2; i >= 0; i--) {
    const b = (m >> (i * 3)) & 7;
    s += (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-');
  }
  if (m & 0o4000) s = s.slice(0, 2) + (s[2] === 'x' ? 's' : 'S') + s.slice(3);
  if (m & 0o2000) s = s.slice(0, 5) + (s[5] === 'x' ? 's' : 'S') + s.slice(6);
  if (m & 0o1000) s = s.slice(0, 8) + (s[8] === 'x' ? 't' : 'T');
  return t + s + (selinuxDot ? '.' : '');
}

export function columns(items, width) {
  const n = items.length;
  if (!n) return '';
  for (let nc = Math.min(n, Math.max(1, Math.floor(width / 3))); nc >= 1; nc--) {
    const rows = Math.ceil(n / nc);
    const widths = [];
    for (let c = 0; c < nc; c++) {
      let w = 0;
      for (let r = 0; r < rows; r++) {
        const it = items[c * rows + r];
        if (it) w = Math.max(w, it.len);
      }
      widths.push(w + 2);
    }
    const total = widths.reduce((a, b) => a + b, 0) - 2;
    if (total <= width || nc === 1) {
      const lines = [];
      for (let r = 0; r < rows; r++) {
        let line = '';
        for (let c = 0; c < nc; c++) {
          const it = items[c * rows + r];
          if (!it) continue;
          const last = !items[(c + 1) * rows + r];
          line += it.text + (last ? '' : ' '.repeat(widths[c] - it.len));
        }
        lines.push(line);
      }
      return lines.join('\n') + '\n';
    }
  }
  return items.map((i) => i.text).join('\n') + '\n';
}

export function sortKey(name) {
  return name.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}

export function byName(a, b) {
  const ka = sortKey(a);
  const kb = sortKey(b);
  if (ka !== kb) return ka < kb ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function globToRegex(pat) {
  let re = '';
  for (const c of pat) {
    if (c === '*') re += '.*';
    else if (c === '?') re += '.';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, 's');
}
