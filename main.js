const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

/* Explorer ağacı */
const shapes = {
  folder: '<path d="M1.5 3h5l1.5 2h6.5v8.5h-13z" fill="currentColor"/>',
  module: '<path d="M3 1.5h10v13H3z" fill="currentColor"/><path d="M5.5 5h5M5.5 8h5M5.5 11h3" stroke="#0f1218" stroke-width="1.4"/>',
  script: '<path d="M3 1.5h10v13H3z" fill="currentColor"/><path d="M5.5 5h5M5.5 8h5M5.5 11h3" stroke="#0f1218" stroke-width="1.4"/>',
  frame: '<path d="M2 3h12v10H2zM2 10.5h12" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  sound: '<path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor"/><path d="M10.5 5.5q2 2.5 0 5M12.5 3.500q3.5 4.5 0 9" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  image: '<path d="M2 3h12v10H2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3 12 3.5-4.500L9 10l2-2 2 4z" fill="currentColor"/>',
  style: '<path d="M2 5h12M2 11h12" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="5" r="2" fill="currentColor"/><circle cx="6" cy="11" r="2" fill="currentColor"/>',
  localscript: '<path d="M3 1.5h10v13H3z" fill="currentColor"/><path d="M5.5 5h5M5.5 8h5M5.5 11h3" stroke="#0f1218" stroke-width="1.4"/><path d="m1.5 5 1.5 1.5-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1"/>',
  modulescript: '<path d="M3 1.5h10v13H3z" fill="currentColor"/><path d="M5.5 5h5M5.5 8h5M5.5 11h3" stroke="#0f1218" stroke-width="1.4"/>',
  part: '<path d="m8 1.5 6 3.25v6.5L8 14.5l-6-3.25v-6.5z" fill="currentColor"/><path d="m2 4.75 6 3.5 6-3.5M8 8.25v6.25" fill="none" stroke="#0f1218" stroke-width="1"/>'
};

function buildTree(text) {
  const root = { children: [] };
  const stack = [root];
  for (const line of text.split('\n').filter(l => l.trim())) {
    const depth = line.search(/\S/) / 2;
    const cut = line.lastIndexOf(':');
    const rawType = line.slice(cut + 1).trim();
    const disabled = rawType.endsWith('-disabled');
    const item = {
      name: line.slice(0, cut).trim(),
      type: disabled ? rawType.slice(0, -'-disabled'.length) : rawType,
      disabled,
      children: []
    };
    stack[depth].children.push(item);
    stack[depth + 1] = item;
  }
  const label = (tag, item) => {
    const node = make(tag, { className: 'node' });
    node.innerHTML = `<svg class="${item.type}" viewBox="0 0 16 16" aria-hidden="true">${shapes[item.type] || ''}</svg>`;
    node.append(item.name);
    if (item.disabled) node.append(make('span', { className: 'node-state', textContent: 'Disabled' }));
    return node;
  };
  const list = items => make('ul', {}, ...items.map(item => make('li', {}, item.children.length
    ? make('details', { open: true }, label('summary', item), list(item.children))
    : label('div', item))));
  return list(root.children);
}

/* Videolar sadece tıklanınca yüklenir */
function player(src, title) {
  const youtube = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/);
  if (youtube) {
    return make('iframe', {
      title,
      allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture',
      referrerPolicy: 'strict-origin-when-cross-origin',
      src: `https://www.youtube-nocookie.com/embed/${youtube[1]}?autoplay=1&rel=0`
    });
  }
  return make('video', { title, controls: true, autoplay: true, playsInline: true, src });
}

function buildProject(project) {
  const stage = make('div', { className: 'stage', id: `${project.id}-stage` });
  const tabs = make('div', { className: 'tabs' });
  const views = {};

  for (const [name, src] of Object.entries(project.videos)) {
    views[name] = () => {
      const poster = make('button', { className: 'poster', type: 'button' },
        make('img', { src: project.icon, alt: '' }), make('span'));
      poster.style.setProperty('--tint', project.color);
      poster.lastChild.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 0.5 13 7 2 13.500z" fill="currentColor"/></svg>';
      poster.lastChild.append(`Play ${name.toLowerCase()}`);
      poster.setAttribute('aria-label', `Play ${name.toLowerCase()} video for ${project.title}`);
      poster.addEventListener('click', () => {
        const video = player(src, `${project.title} ${name.toLowerCase()}`);
        stage.replaceChildren(video);
        video.focus();
      });
      return poster;
    };
  }
  if (project.explorer) {
    views.Explorer = () => {
      const tree = make('div', { className: 'tree', tabIndex: 0 }, buildTree(project.explorer));
      tree.setAttribute('role', 'region');
      tree.setAttribute('aria-label', `${project.title} Explorer structure`);
      return tree;
    };
  }

  const names = Object.keys(views);
  const select = (name, focus) => {
    for (const tab of tabs.children) {
      const on = tab.textContent === name;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
      if (on) stage.setAttribute('aria-labelledby', tab.id);
      if (on && focus) tab.focus();
    }
    stage.replaceChildren(views[name]());
  };
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', project.title);
  stage.setAttribute('role', 'tabpanel');
  tabs.append(...names.map((name, i) => {
    const tab = make('button', { type: 'button', textContent: name, id: `${project.id}-tab-${i}` });
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', stage.id);
    tab.addEventListener('click', () => select(name));
    return tab;
  }));
  tabs.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const now = [...tabs.children].indexOf(document.activeElement);
    select(names[(now + step + names.length) % names.length], true);
  });
  select(names[0]);

  return make('article', { className: 'project' },
    make('div', { className: 'project-copy' },
      make('h3', { textContent: project.title }),
      make('p', { textContent: project.description })),
    tabs, stage);
}

document.querySelector('#project-list').replaceChildren(...projects.map(buildProject));

/* Kopyala butonları */
const status = document.querySelector('#status');
document.querySelectorAll('[data-copy]').forEach(button => {
  let timer;
  button.addEventListener('click', async () => {
    let done = true;
    try { await navigator.clipboard.writeText(button.dataset.copy); } catch { done = false; }
    button.textContent = done ? 'Copied' : 'Not copied';
    status.textContent = done ? `Copied ${button.dataset.copy}` : 'Could not copy. Select the text and copy it instead.';
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = 'Copy'; status.textContent = ''; }, 1800);
  });
});
