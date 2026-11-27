'use strict';

const data = window.plato;
const frame = document.querySelector('#sim-frame');
const panel = document.querySelector('#main-panel');
const cover = document.querySelector('#community-cover');
const coverChoice = document.querySelector('#cover-choice');
const settings = document.querySelector('#preview-settings');
const follow = document.querySelector('#community-follow');
const gallery = document.querySelector('#gallery-dialog');
const message = document.querySelector('#message-dialog');
const messageForm = document.querySelector('#message-form');
const messageText = document.querySelector('#message-text');
const messageResult = document.querySelector('#message-result');
const galleryInfo = {
  project: ['ЖК Стрешнево · визуализация', data.gallery.project],
  tour: ['Will Towers · визуализация', data.gallery.tour],
  bathroom: ['Матвеевский Парк · реализация', data.gallery.bathroom],
  site: ['ЖК Foriver · стройка', data.gallery.site],
  process: ['Этапы дизайн-проекта', ['post-process.png']],
  pinned: ['Закреплённая запись · визуализация Стрешнева', ['pinned.jpg']],
};
const previewMedia = [
  ['project', 'ЖК Стрешнево · проект квартиры 45 м²'],
  ['process', 'Пять этапов дизайн-проекта'],
  ['bathroom', 'Матвеевский Парк · готовый санузел'],
  ['site', 'Foriver · фотографии со стройки'],
];
const liked = new Set();
let galleryKey = 'project';
let slide = 0;
let currentPanel;

function escape(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function paragraphs(parts) {
  return parts.map(part => `<p>${escape(part)}</p>`).join('');
}

function dateLabel(date) {
  const value = new Date(date.replace(' ', 'T') + ':00+03:00');
  return new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }).format(value);
}

function imageButton(key, label, extraClass = '') {
  const [title, files] = galleryInfo[key];
  const thumbnail = (file, alt = '') => `<img src="assets/${file}" alt="${escape(alt)}" loading="lazy">`;
  const images = files.length > 1
    ? `<span class="post-photo-grid">${thumbnail(files[0], label)}<span class="photo-detail">${files.slice(1, 3).map(file => thumbnail(file)).join('')}</span></span>`
    : thumbnail(files[0], label);
  return `<button type="button" class="post-image ${extraClass}" data-gallery="${key}" aria-label="Открыть изображения: ${escape(title)}">
    ${images}
    <span class="image-label">${escape(label)}${files.length > 1 ? ` · ${files.length} кадра` : ''}</span></button>`;
}

function postTemplate(post, index) {
  const isPinned = index === -1;
  const [key, caption] = isPinned ? ['pinned', 'Обложка закреплённого поста'] : previewMedia[index];
  const id = isPinned ? 'pinned' : `post-${index + 1}`;
  const entry = isPinned ? null : data.calendar[index];
  const meta = isPinned ? 'Закреплённая запись' : `${dateLabel(entry.date)} · черновик`;
  const sources = entry ? entry.sources.split(/\s+/).filter(Boolean) : [];
  return `<article class="feed-post sim-card${isPinned ? ' pinned-post' : ''}" id="${id}" aria-labelledby="${id}-title">
    <div class="post-byline"><img src="assets/avatar.png" width="40" height="40" alt=""><div><strong>ПЛАТО Интерьеры</strong><span>${meta}</span></div></div>
    <h3 id="${id}-title" tabindex="-1">${escape(post.title)}</h3>
    <div class="post-copy">${paragraphs(post.body.slice(0, 1))}</div>
    ${post.body.length > 1 ? `<details class="read-post"><summary>Читать полностью</summary><div class="post-copy">${paragraphs(post.body.slice(1))}</div></details>` : ''}
    ${isPinned ? '<div class="pinned-links"><a href="#projects">Посмотреть проекты →</a><a href="#process">Из чего состоит проект →</a></div>' : ''}
    ${imageButton(key, caption, key === 'process' || key === 'pinned' ? 'graphic' : '')}
    ${key === 'site' ? '<button type="button" class="post-image graphic" data-gallery="site-card" aria-label="Открыть карточку о работе на стройке"><img src="assets/post-site.png" alt="Карточка: освещение, кондиционирование и раскладка керамогранита" loading="lazy"><span class="image-label">Карточка к посту</span></button>' : ''}
    <div class="post-actions"><button class="text-button like-button" type="button" data-like="${id}" aria-pressed="${liked.has(id)}">${liked.has(id) ? '♥ Нравится' : '♡ Нравится'}</button>
    ${isPinned ? '<button class="text-button" type="button" data-message>Написать Елене</button>' : sources.map((source, i) => `<a class="source-link" href="${escape(source)}" target="_blank" rel="noopener">${sources.length === 1 ? 'Исходник в Telegram' : i === 0 ? 'Этапы в Telegram' : 'Пример чертежей'} ↗</a>`).join('')}</div>
  </article>`;
}

function articlePanel(title, content) {
  return `<article class="sim-card article-panel"><h2 tabindex="-1">${title}</h2>${content}</article>`;
}

function scheduledPost(number) {
  const entry = data.calendar[number - 1];
  const vertical = /клип|видео/i.test(entry.format);
  return `<article class="feed-post sim-card" id="scheduled-post" aria-labelledby="scheduled-title">
      <div class="post-byline"><img src="assets/avatar.png" width="40" height="40" alt=""><div><strong>ПЛАТО Интерьеры</strong><span>${dateLabel(entry.date)} · план</span></div></div>
      <h3 id="scheduled-title">${escape(entry.title)}</h3><p>${escape(entry.summary)}</p>
      <div class="planned-media${vertical ? ' planned-vertical' : ''}"><strong>${escape(entry.format)}</strong><span>${escape(entry.visual)}</span></div>
      <p class="small"><strong>Следующий шаг.</strong> ${escape(entry.action)}</p>
      <a href="index.html#calendar">← К календарю</a>
    </article>`;
}

function scheduledPanel(number) {
  const options = data.calendar.slice(data.posts.length).map((entry, index) => {
    const value = index + data.posts.length + 1;
    return `<option value="idea-${value}"${value === number ? ' selected' : ''}>${dateLabel(entry.date)} · ${escape(entry.title)}</option>`;
  }).join('');
  return `<section class="sim-card scheduled-controls"><h2 tabindex="-1" id="scheduled">Темы из календаря</h2>
    <p class="muted">Здесь можно примерить формат запланированной записи. Вместо текста и вложений показано задание для редактора.</p>
    <label for="scheduled-choice">Запланированная тема</label><select id="scheduled-choice">${options}</select></section>
    ${scheduledPost(number)}`;
}

const panels = {
  feed: () => `<h2 class="panel-heading" id="feed" tabindex="-1">Лента сообщества</h2>
    ${postTemplate(data.pinned, -1)}${data.posts.map(postTemplate).join('')}`,
  about: () => articlePanel('О сообществе', `${paragraphs(data.description)}<button type="button" class="button primary" data-message>Написать</button>`),
  projects: () => articlePanel('Проекты', `<p>${escape(data.portfolioIntro)}</p>
    <h3>Стрешнево · 45 м²</h3><p>Проект квартиры для взрослой пары. Визуализация гостиной и столовой показывает, каким задуман интерьер.</p>
    ${imageButton('project', 'ЖК Стрешнево · визуализация')}
    <h3>Will Towers</h3><p>Проект, построенный на фактурах и оттенках. В галерее собраны ракурсы интерьера.</p>
    ${imageButton('tour', 'Will Towers · визуализация')}
    <p class="project-source"><a href="https://t.me/plato_interior/940" target="_blank" rel="noopener">Открыть запись с 3D-туром ↗</a></p>
    <h3>Матвеевский Парк</h3><p>Реализованный тёмный санузел с тёплой подсветкой. По фотографиям можно рассмотреть свет и поверхности.</p>
    ${imageButton('bathroom', 'Матвеевский Парк · реализация')}`),
  process: () => articlePanel('Как я работаю', `<p>Сначала обсуждаю, как Вы пользуетесь квартирой и что хотите изменить. Из разговора складывается техническое задание, которое помогает согласовать решения по комнатам.</p>
    <ol class="process-list">
      <li><strong>Обмеры.</strong> Фиксирую фактические размеры и особенности помещения.</li>
      <li><strong>Техническое задание.</strong> Собираю пожелания и согласовываю задачи.</li>
      <li><strong>Планировка.</strong> Определяю места для жизни, работы и хранения.</li>
      <li><strong>Визуализации.</strong> Показываю свет, отделку и мебель на согласованном плане.</li>
      <li><strong>Чертежи.</strong> Готовлю комплект для обсуждения проекта со строителями.</li>
    </ol>${imageButton('process', 'Этапы дизайн-проекта', 'graphic')}`),
  services: () => articlePanel('Услуги', `<div class="service-list">
    <section><img src="assets/service-project.png" alt="" loading="lazy"><div><h3>Дизайн-проект квартиры</h3><p>Обмеры, планировка, визуализации и рабочие чертежи. Состав проекта согласовываю отдельно.</p></div></section>
    <section><img src="assets/service-supervision.png" alt="" loading="lazy"><div><h3>Авторский надзор</h3><p>Помогаю согласовать решения на объекте и сверять их с замыслом. Объём участия и выезды обсуждаем заранее.</p></div></section>
    <section><img src="assets/service-styling.png" alt="" loading="lazy"><div><h3>Стилизация квартиры с отделкой</h3><p>Если базовую отделку можно сохранить, помогаю подобрать мебель, свет и декор. Доступность формата уточняется.</p></div></section>
  </div><button type="button" class="button primary" data-message>Обсудить квартиру</button>`),
};
galleryInfo['site-card'] = ['Что согласовали на объекте · Foriver', ['post-site.png']];

function updateCover() {
  const concept = coverChoice.value === 'concept';
  const mobile = frame.dataset.mode === 'phone';
  cover.src = concept ? 'assets/cover-concept.jpg' : mobile ? 'assets/cover-mobile.jpg' : 'assets/cover.jpg';
  cover.alt = concept ? 'Обложка с интерьерным концептом из ChatGPT' : 'Обложка с визуализацией квартиры в Стрешневе';
  cover.classList.toggle('vertical-cover', mobile && !concept);
}

function setMode(mode) {
  frame.dataset.mode = mode;
  for (const option of document.querySelectorAll('[data-view]')) {
    option.setAttribute('aria-pressed', String(option.dataset.view === mode));
  }
  updateCover();
}

function navigate(scroll) {
  const hash = location.hash.slice(1);
  const articleHash = /^post-[1-4]$/.test(hash) || hash === 'pinned';
  const ideaNumber = /^idea-\d+$/.test(hash) ? Number(hash.slice(5)) : 0;
  const scheduled = hash === 'scheduled' || (ideaNumber > data.posts.length && ideaNumber <= data.calendar.length);
  const view = scheduled ? (ideaNumber || data.posts.length + 1) : Object.hasOwn(panels, hash) ? hash : 'feed';
  if (currentPanel !== view) {
    if (scheduled && typeof currentPanel === 'number') {
      panel.querySelector('#scheduled-choice').value = `idea-${view}`;
      panel.querySelector('#scheduled-post').outerHTML = scheduledPost(view);
    } else {
      panel.innerHTML = scheduled ? scheduledPanel(view) : panels[view]();
    }
    currentPanel = view;
  }
  const active = scheduled ? 'scheduled' : view;
  for (const button of document.querySelectorAll('.community-nav button, .sim-menu button')) {
    button.setAttribute('aria-pressed', String(button.dataset.panel === active));
  }
  for (const link of document.querySelectorAll('.sim-rail a[href^="#"]')) {
    if (link.hash === `#${active}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (scroll) {
    const target = articleHash ? document.getElementById(hash) : panel.querySelector('h2');
    target.scrollIntoView({ block: 'start' });
    (articleHash ? target.querySelector('h3') : target).focus({ preventScroll: true });
  }
}

function updateGallery() {
  const [title, images] = galleryInfo[galleryKey];
  document.querySelector('#gallery-title').textContent = title;
  const image = document.querySelector('#gallery-image');
  image.src = `assets/${images[slide]}`;
  image.alt = `${title}, изображение ${slide + 1}`;
  document.querySelector('#gallery-counter').textContent = `${slide + 1} из ${images.length}`;
  document.querySelector('#gallery-prev').disabled = slide === 0;
  document.querySelector('#gallery-next').disabled = slide === images.length - 1;
}

function moveGallery(direction) {
  const next = slide + direction;
  if (next >= 0 && next < galleryInfo[galleryKey][1].length) {
    slide = next;
    updateGallery();
  }
}

function openMessage() {
  messageForm.reset();
  messageText.setCustomValidity('');
  messageResult.hidden = true;
  message.showModal();
  messageText.focus();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.panel) {
    const destination = `#${button.dataset.panel}`;
    if (location.hash === destination) navigate(true);
    else location.hash = destination;
  } else if (button.dataset.view) {
    setMode(button.dataset.view);
  } else if (button.dataset.gallery) {
    galleryKey = button.dataset.gallery;
    slide = 0;
    updateGallery();
    gallery.showModal();
  } else if (button.dataset.like) {
    const id = button.dataset.like;
    if (liked.has(id)) liked.delete(id);
    else liked.add(id);
    button.setAttribute('aria-pressed', String(liked.has(id)));
    button.textContent = liked.has(id) ? '♥ Нравится' : '♡ Нравится';
  } else if (button.hasAttribute('data-message') || button.id === 'message-open') {
    openMessage();
  } else if (button.hasAttribute('data-close')) {
    button.closest('dialog').close();
  }
});

document.querySelector('#gallery-prev').addEventListener('click', () => moveGallery(-1));
document.querySelector('#gallery-next').addEventListener('click', () => moveGallery(1));
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveGallery(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
messageText.addEventListener('input', () => { messageText.setCustomValidity(''); });
messageForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!messageText.value.trim()) {
    messageText.setCustomValidity('Введите пример сообщения.');
    messageText.reportValidity();
    return;
  }
  messageResult.hidden = false;
});
coverChoice.addEventListener('change', updateCover);
follow.addEventListener('click', () => {
  const subscribed = follow.getAttribute('aria-pressed') !== 'true';
  follow.setAttribute('aria-pressed', String(subscribed));
  follow.textContent = subscribed ? 'Вы подписаны' : 'Подписаться';
  document.querySelector('#follow-status').textContent = subscribed ? 'Пробная подписка включена.' : 'Пробная подписка отключена.';
});
settings.addEventListener('keydown', event => {
  if (event.key === 'Escape' && settings.open) {
    settings.open = false;
    settings.querySelector('summary').focus();
  }
});
settings.querySelector('a[href="#scheduled"]').addEventListener('click', event => {
  settings.open = false;
  if (location.hash === event.currentTarget.hash) navigate(true);
});
panel.addEventListener('change', event => {
  if (event.target.id === 'scheduled-choice') {
    history.replaceState(null, '', `#${event.target.value}`);
    navigate(false);
  }
});
window.addEventListener('hashchange', () => navigate(true));
setMode(matchMedia('(max-width: 620px)').matches ? 'phone' : 'wide');
navigate(Boolean(location.hash));
