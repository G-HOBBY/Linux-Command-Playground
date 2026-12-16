import { regroup } from './purposes.js';

function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}

const V_LABEL = { real: '실제 장비 출력', doc: '공식 문서 기준', guess: '추정 출력' };

export class Reference {
  constructor({ root, run }) {
    this.root = root;
    this.run = run;
    this.categories = [];
    this.implemented = new Set();
    this.verify = {};
    this.category = '';
    this.selected = '';
    this.query = '';

    this.search = el('input', { type: 'search', placeholder: '명령 이름이나 설명으로 찾기', ariaLabel: '명령 검색' });
    this.search.addEventListener('input', () => {
      this.query = this.search.value.trim().toLowerCase();
      this.render();
    });
    this.tabs = el('div', { className: 'tabs' });
    this.list = el('div', { className: 'cmdlist' });
    this.detail = el('div', { className: 'detail' });
    this.root.append(el('div', { className: 'rhead' }, el('h2', {}, '명령어 참고'), this.search), this.tabs, this.list, this.detail);
  }

  setProfile({ categories, implemented, verify = {} }) {
    this.categories = regroup(categories);
    this.implemented = implemented;
    this.verify = verify;
    this.catalog = this.categories.flatMap((c) =>
      c.commands.map(([name, usage, desc, options, examples]) => ({ name, usage, desc, options, examples, category: c.name })),
    );
    this.category = this.categories[0]?.name ?? '';
    this.selected = this.categories[0]?.commands[0]?.[0] ?? '';
    this.query = '';
    this.search.value = '';
    this.render();
  }

  visible() {
    if (this.query) return this.catalog.filter((c) => c.name.includes(this.query) || c.desc.toLowerCase().includes(this.query));
    return this.catalog.filter((c) => c.category === this.category);
  }

  render() {
    this.tabs.replaceChildren(
      ...this.categories.map((c) => {
        const on = !this.query && c.name === this.category;
        const b = el("button", { type: "button", className: on ? "on" : "", title: c.hint ?? "" }, c.name, el("small", {}, String(c.commands.length)));
        b.addEventListener("click", () => {
          this.category = c.name;
          this.search.value = "";
          this.query = "";
          this.selected = c.commands[0][0];
          this.render();
        });
        return b;
      }),
    );

    const cmds = this.visible();
    if (cmds.length && !cmds.some((c) => c.name === this.selected)) this.selected = cmds[0].name;
    this.list.replaceChildren(
      ...cmds.map((c) => {
        const cls = [c.name === this.selected ? 'on' : '', this.implemented.has(c.name) ? '' : 'todo'].join(' ').trim();
        const b = el('button', { type: 'button', className: cls, title: c.desc }, el('b', {}, c.name), el('span', {}, c.desc.split(/(?<=[.。])\s/)[0]));
        b.addEventListener('click', () => {
          this.selected = c.name;
          this.render();
        });
        return b;
      }),
    );
    if (!cmds.length) this.list.append(el('span', { className: 'empty' }, '찾는 명령이 없습니다'));
    this.renderDetail(cmds.find((c) => c.name === this.selected));
  }

  renderDetail(c) {
    if (!c) {
      this.detail.replaceChildren();
      return;
    }
    const ok = this.implemented.has(c.name);
    const v = this.verify[c.name];
    const label = ok ? `실행 가능${v ? ` · ${V_LABEL[v]}` : ''}` : '참고용, 아직 실행할 수 없음';
    const parts = [
      el('div', { className: 'dhead' }, el('h2', {}, c.name), el('span', { className: ok ? 'state ok' : 'state' }, label)),
      el('p', { className: 'usage' }, c.usage),
      el('p', {}, c.desc),
    ];
    if (c.options.length) {
      parts.push(el('h3', {}, '옵션'));
      const t = el('table');
      for (const [o, d] of c.options) t.append(el('tr', {}, el('td', {}, o), el('td', {}, d)));
      parts.push(t);
    }
    parts.push(el('h3', {}, '예제를 누르면 왼쪽 터미널에서 실행됩니다'));
    for (const [cmd, d] of c.examples) {
      const b = el('button', { type: 'button', className: 'ex' }, el('code', {}, cmd), el('span', {}, d));
      b.addEventListener('click', () => this.run(cmd));
      parts.push(b);
    }
    this.detail.replaceChildren(...parts);
  }
}
