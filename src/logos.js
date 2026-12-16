// OS 표시용 마크. 각 사의 공식 로고가 아니라 이 사이트에서 직접 그린 단순한 배지다.
const SHAPES = {
  rocky9: '<path d="M3 17 9 6l3.5 6L15 9l6 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  ubuntu2404: '<circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="5.5" r="1.8" fill="currentColor"/><circle cx="6.4" cy="15.2" r="1.8" fill="currentColor"/><circle cx="17.6" cy="15.2" r="1.8" fill="currentColor"/>',
  hpux1131: '<path d="M7 5v14M17 5v14M7 12h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  aix73: '<path d="M4 18 9 6l3 7 3-7 5 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  sol114: '<circle cx="12" cy="12" r="3.6" fill="currentColor"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

export function logo(id, color, size = 20) {
  const box = document.createElement('span');
  box.className = 'logo';
  box.style.cssText = `--c:${color};width:${size}px;height:${size}px`;
  box.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${SHAPES[id] ?? ''}</svg>`;
  return box;
}
