'use strict';

const stages = [
  { id: 'approve', time: 'До запуска', title: 'Согласовать материалы', done: 'Елена утвердила шапку, перечень услуг и изображения первого выпуска.', items: [
    ['offer', 'Подтвердить название, услуги, географию и актуальные контакты.'],
    ['rights', 'Проверить права на фотографии, визуализации и чертежи. Убрать адреса квартир и личные данные.'],
    ['review', 'Показать Елене обложку, меню, закреп и первые четыре поста.'],
  ] },
  { id: 'setup', time: 'День 1', title: 'Настроить страницу сообщества', done: 'На странице понятно, кто проектирует квартиры в Москве и как обратиться.', items: [
    ['page', 'Создать страницу бизнеса или открыть существующее сообщество.'],
    ['header', 'Загрузить обложку и аватар, вставить описание и выбрать короткий адрес.'],
    ['contact', 'Включить сообщения, заполнить приветствие и настроить уведомления.'],
  ] },
  { id: 'fill', time: 'День 2', title: 'Собрать меню и закреп', done: 'У каждой плитки есть рабочая ссылка. Закреп виден в ленте.', items: [
    ['pin', 'Опубликовать и закрепить запись «С чего начать, если впереди ремонт квартиры».'],
    ['sections', 'Добавить «Проекты», «Как я работаю» и «Услуги». Подписать визуализации и фото реализации.'],
    ['devices', 'Открыть страницу с компьютера и телефона. Проверить обложку, меню и кнопку «Написать».'],
  ] },
  { id: 'first', time: 'Дни 3–7', title: 'Выпустить первые публикации', done: 'В ленте видны первые две записи, тестовое сообщение приходит ответственному.', items: [
    ['publish-first', 'Опубликовать кейс Стрешнева и запись об этапах дизайн-проекта.'],
    ['test-message', 'Отправить тестовое сообщение с аккаунта без прав администратора и проверить ответ.'],
    ['announce', 'Согласовать с Еленой приглашение для читателей Telegram и проверить ссылку на ВК.'],
  ] },
  { id: 'review', time: 'Дни 8–14', title: 'Проверить отклик и подготовить продолжение', done: 'Вышли четыре материала, собраны вопросы и есть заготовки для следующей недели.', items: [
    ['publish-next', 'Опубликовать фото санузла «Матвеевского Парка» и отчёт со стройки Foriver.'],
    ['stats', 'Собрать результаты первых записей через одинаковый интервал после выхода.'],
    ['next', 'Записать вопросы читателей и подготовить ещё две публикации.'],
  ] },
];

const monthly = {
  '2026-12': ['Декабрь 2026', 'Представить Елену через проекты и этапы работы. Получить первые данные по публикациям.'],
  '2027-01': ['Январь 2027', 'Разобрать квартиры с ремонтом от застройщика и небольшие площади. Собрать вопросы о готовой отделке.'],
  '2027-02': ['Февраль 2027', 'Показать выбор света, шпона, плитки и других материалов. Сравнить отклик на карусели и видео.'],
  '2027-03': ['Март 2027', 'Объяснить авторский надзор и черновую стадию. Указывать стадию проекта на каждом материале.'],
  '2027-04': ['Апрель 2027', 'Дополнить портфолио кейсами для семьи, компактных квартир и загородных домов.'],
  '2027-05': ['Май 2027', 'Собрать вопросы перед летним ремонтом и использовать итоги полугодия для следующего месяца.'],
};

const progress = document.querySelector('#progress');
const status = document.querySelector('#progress-label');
const storageNote = document.querySelector('#storage-note');
const storageKey = 'plato-vk-launch-checks-v1';
const stageList = document.querySelector('#stages');
const checklist = new Map();
const month = document.querySelector('#calendar-month');
const query = document.querySelector('#calendar-query');
const count = document.querySelector('#calendar-count');
const results = document.querySelector('#calendar-list');

function storageUnavailable() {
  storageNote.textContent = 'Браузер запретил сохранение. Отметки действуют до закрытия или перезагрузки страницы.';
}

function readChecked() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    storageUnavailable();
    return new Set();
  }
}

function updateProgress() {
  const completed = [...checklist.values()].filter(input => input.checked).length;
  progress.max = checklist.size;
  progress.value = completed;
  status.textContent = `${completed} из ${checklist.size} готово`;
  for (const stage of stages) {
    const ready = stage.items.filter(([id]) => checklist.get(id).checked).length;
    document.querySelector(`#stage-${stage.id} .stage-count`).textContent = `${ready}/${stage.items.length}`;
  }
}

function renderStages() {
  const checked = readChecked();
  const firstPending = stages.find(stage => stage.items.some(([id]) => !checked.has(id)));
  for (const stage of stages) {
    const group = document.createElement('details');
    group.id = `stage-${stage.id}`;
    group.open = stage === firstPending;
    group.innerHTML = `<summary><span class="phase">${stage.time}</span><strong>${stage.title}</strong><span class="stage-count"></span></summary>
      <div class="stage-body"><div class="stage-tasks"></div><p class="readiness"><strong>Критерий готовности</strong> ${stage.done}</p></div>`;
    const tasks = group.querySelector('.stage-tasks');
    for (const [id, labelText] of stage.items) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = checked.has(id);
      checklist.set(id, input);
      label.append(input, document.createTextNode(labelText));
      tasks.append(label);
    }
    stageList.append(group);
  }
  updateProgress();
  stageList.addEventListener('change', () => {
    updateProgress();
    try {
      localStorage.setItem(storageKey, JSON.stringify([...checklist].filter(([, input]) => input.checked).map(([id]) => id)));
    } catch {
      storageUnavailable();
    }
  });
}

function showDate(value) {
  const [, m, d] = value.slice(0, 10).split('-');
  return `${d}.${m}`;
}

function renderCalendar() {
  const term = query.value.trim().toLocaleLowerCase('ru');
  const selected = month.value;
  const entries = window.plato.calendar.map((entry, index) => ({ ...entry, index })).filter(entry => {
    return (!selected || entry.date.startsWith(selected)) &&
      (!term || [entry.title, entry.summary, entry.type, entry.visual].join(' ').toLocaleLowerCase('ru').includes(term));
  });
  count.textContent = `Показано ${entries.length} из ${window.plato.calendar.length} · время московское`;
  results.replaceChildren();
  if (selected) {
    const note = document.createElement('p');
    note.className = 'month-goal';
    note.textContent = monthly[selected][1];
    results.append(note);
  }
  if (!entries.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Тем с таким запросом нет. Измените поиск или выберите «Все месяцы».';
    results.append(empty);
  }
  for (const entry of entries) {
    const row = document.createElement('details');
    row.className = 'calendar-entry';
    row.innerHTML = `<summary><time></time><span><span class="entry-type"></span><strong></strong></span></summary>
      <div class="calendar-detail"><p></p><dl><dt>Формат</dt><dd></dd><dt>Иллюстрации</dt><dd></dd><dt>Действие</dt><dd></dd><dt>Цель</dt><dd></dd></dl><div class="entry-links"></div></div>`;
    const time = row.querySelector('time');
    time.dateTime = entry.date.replace(' ', 'T') + ':00+03:00';
    time.textContent = showDate(entry.date);
    row.querySelector('.entry-type').textContent = `${entry.type} · ${entry.date.slice(11)}`;
    row.querySelector('summary strong').textContent = entry.title;
    row.querySelector('.calendar-detail p').textContent = entry.summary;
    const fields = [entry.format, entry.visual, entry.action, `${entry.goal} · замер через ${entry.window} ч`];
    row.querySelectorAll('dd').forEach((node, i) => { node.textContent = fields[i]; });
    const links = row.querySelector('.entry-links');
    entry.sources.split(' ').filter(Boolean).forEach((source, i) => {
      const link = document.createElement('a');
      link.href = source;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = `Telegram ${i + 1} ↗`;
      links.append(link);
    });
    const preview = document.createElement('a');
    const ready = entry.index < window.plato.posts.length;
    preview.href = `simulator.html#${ready ? 'post' : 'idea'}-${entry.index + 1}`;
    preview.textContent = ready ? 'Открыть готовый пост →' : 'Посмотреть макет поста →';
    links.append(preview);
    results.append(row);
  }
}

month.add(new Option('Все месяцы', ''));
for (const [key, [label]] of Object.entries(monthly)) month.add(new Option(label, key));
month.value = Object.keys(monthly)[0];
month.addEventListener('change', renderCalendar);
query.addEventListener('input', renderCalendar);
renderStages();
renderCalendar();
