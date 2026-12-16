export const osList = [
  { id: 'rocky9', sub: 'RHEL 9', label: 'Rocky Linux 9', load: () => import('./rocky9/index.js') },
  { id: 'ubuntu2404', sub: '24.04 LTS', label: 'Ubuntu 24.04 LTS', load: () => import('./ubuntu2404/index.js') },
  { id: 'hpux1131', sub: '11.31', label: 'HP-UX 11i v3', load: () => import('./hpux1131/index.js') },
  { id: 'aix73', sub: '7.3', label: 'IBM AIX 7.3', load: () => import('./aix73/index.js') },
  { id: 'sol114', sub: '11.4', label: 'Oracle Solaris 11.4', load: () => import('./sol114/index.js') },
];

export async function loadProfile(id) {
  const entry = osList.find((o) => o.id === id);
  if (!entry) throw new Error(`알 수 없는 OS: ${id}`);
  return (await entry.load()).profile;
}
