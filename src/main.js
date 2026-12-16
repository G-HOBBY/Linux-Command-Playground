import { Terminal } from './terminal.js';
import { createSession } from './session.js';
import { Reference } from './reference.js';
import { coreCommands } from './commands/index.js';
import { buildCommands } from './spec.js';
import { osList, loadProfile } from './os/registry.js';
import { logo } from './logos.js';

const $ = (id) => document.getElementById(id);

const term = new Terminal({ screen: $('screen'), out: $('out'), ps1: $('ps1'), input: $('in') });
const ref = new Reference({ root: $('ref'), run: (line) => term.runLine(line) });
const notice = $('notice');

const profiles = {};
let current = null;

function saved() {
  try {
    return localStorage.getItem('os');
  } catch {
    return null;
  }
}

function remember(id) {
  try {
    localStorage.setItem('os', id);
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 마지막 선택을 기억하지 않는다
  }
}

function renderTabs() {
  $('ostabs').replaceChildren(
    ...osList.map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.role = 'tab';
      b.ariaSelected = String(o.id === current);
      b.dataset.id = o.id;
      const dot = logo(o.id, profiles[o.id]?.accent ?? '#77746c', 20);
      const small = document.createElement('small');
      small.textContent = o.sub;
      b.append(dot, o.label.replace(/ \d.*$/, ''), small);
      b.addEventListener('click', () => select(o.id));
      return b;
    }),
  );
}

async function select(id) {
  let profile = profiles[id];
  if (!profile) {
    try {
      profile = await loadProfile(id);
    } catch (e) {
      notice.hidden = false;
      notice.textContent = `${osList.find((o) => o.id === id).label} 프로필을 불러오지 못했습니다: ${e.message}`;
      return;
    }
    profiles[id] = profile;
  }
  notice.hidden = true;
  current = id;
  remember(id);
  start();
}

function start() {
  const profile = profiles[current];
  document.documentElement.style.setProperty('--os', profile.accent);
  term.clear();
  term.print(`\x1b[30m${profile.label} 서버에 접속했습니다. 명령을 입력하고 Enter. Tab 자동완성, 위아래 화살표로 이전 명령, 오른쪽 예제를 누르면 바로 실행됩니다.\x1b[0m\n\n`);
  const shell = createSession(profile, term);
  term.attach(shell);

  const commands = buildCommands(profile, coreCommands);
  const verify = { ...Object.fromEntries((profile.specs ?? []).filter((s) => s.v).map((s) => [s.name, s.v])), ...profile.verifyLevels };
  ref.setProfile({ categories: profile.catalog ?? [], implemented: new Set(Object.keys(commands)), verify });

  $('wlogo').replaceChildren(logo(current, profile.accent, 18));
  $('wtitle').textContent = `${shell.state.user}@${profile.hostname} : ${profile.shName ?? 'bash'}`;
  $('wmeta').textContent = `${Object.keys(commands).length}개 명령`;
  const st = $('status');
  st.replaceChildren();
  const name = document.createElement('b');
  name.textContent = profile.label;
  const kernel = document.createElement('span');
  kernel.textContent = /[.-]/.test(profile.uname.release) ? `${profile.uname.sysname} ${profile.uname.release}` : profile.uname.sysname;
  st.append(name, kernel);
  if (profile.unverified) {
    const w = document.createElement('span');
    w.className = 'warn';
    w.textContent = '일부 출력은 실제 장비와 대조 전입니다';
    st.append(w);
  }
  renderTabs();
}

const goHome = async () => {
  const first = osList[0].id;
  if (current === first) start();
  else await select(first);
};
$('home').addEventListener('click', goHome);
$('home').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') goHome();
});
$('reset').addEventListener('click', () => current && start());

renderTabs();
const first = osList.some((o) => o.id === saved()) ? saved() : osList[0].id;
select(first);
