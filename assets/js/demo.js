(() => {
  const city = (text, kaliningradIf) => ({
    id: 'city', short: 'Город', text, columns: 1,
    choices: [['spb', 'Санкт‑Петербург'], ['vologda', 'Вологда'], ...(kaliningradIf ? [['kaliningrad', 'Калининград', kaliningradIf]] : [])],
  });

  const BRANCHES = [
    { id: 'buy', label: 'Купить', crm: 'Покупка', questions: [
      { id: 'type', short: 'Ищет', text: 'Что ищете?', columns: 1, choices: [['new', 'Квартиру в новостройке'], ['second', 'Квартиру на вторичке'], ['house', 'Дом или участок'], ['commerce', 'Коммерческую недвижимость']] },
      city('Где ищете?', { type: 'new' }),
      { id: 'budget', short: 'Бюджет', text: 'Уже определились с бюджетом?', columns: 1, choices: [['known','Да, обсудим с агентом'],['unknown','Пока не знаю']] },
      { id: 'payment', short: 'Оплата', text: 'Как планируете оплачивать?', columns: 2, choices: [['mortgage', 'Ипотека'], ['cash', 'Свои средства'], ['matcap', 'С маткапиталом'], ['unknown', 'Пока не знаю']] },
    ] },
    { id: 'sell', label: 'Продать', crm: 'Продажа', questions: [
      { id: 'object', short: 'Объект', text: 'Что продаёте?', columns: 2, choices: [['flat', 'Квартиру'], ['house', 'Дом или дачу'], ['land', 'Участок'], ['commerce', 'Коммерческую']] },
      city('Где находится объект?'),
      { id: 'address', short: 'Адрес', text: 'Укажите пример района. Вводить свой адрес не нужно.', input: 'Например: Купчино, ул. Белы Куна' },
      { id: 'timing', short: 'Срок', text: 'Как срочно нужно продать?', columns: 1, choices: [['urgent', 'Срочно, в течение месяца'], ['soon', 'В ближайшие 3 месяца'], ['price', 'Пока хочу узнать цену']] },
    ] },
    { id: 'rent', label: 'Снять', crm: 'Аренда', questions: [
      { id: 'type', short: 'Снимает', text: 'Что хотите снять?', columns: 2, choices: [['flat', 'Квартиру'], ['room', 'Комнату'], ['house', 'Дом'], ['commerce', 'Коммерческое помещение']] },
      city('Где хотите снять?'),
      { id: 'budget', short: 'Бюджет в месяц', text: 'Уже определились с бюджетом?', columns: 1, choices: [['known','Да, обсудим с агентом'],['unknown','Пока не знаю']] },
      { id: 'movein', short: 'Заезд', text: 'Когда нужно заехать?', columns: 1, choices: [['asap', 'Как можно скорее'], ['month', 'В течение месяца'], ['later', 'Позже, пока присматриваюсь']] },
    ] },
    { id: 'rentout', label: 'Сдать', crm: 'Сдача в аренду', questions: [
      { id: 'object', short: 'Сдаёт', text: 'Что сдаёте?', columns: 2, choices: [['flat', 'Квартиру'], ['room', 'Комнату'], ['house', 'Дом'], ['commerce', 'Коммерческое помещение']] },
      city('Где находится объект?'),
      { id: 'address', short: 'Адрес', text: 'Укажите пример района. Вводить свой адрес не нужно.', input: 'Например: Девяткино, ул. Озёрная' },
      { id: 'available', short: 'Свободен', text: 'С какого времени можно заселяться?', columns: 1, choices: [['now', 'Уже сейчас'], ['month', 'В течение месяца'], ['later', 'Позже']] },
    ] },
    { id: 'mortgage', label: 'Ипотека', crm: 'Ипотека', questions: [
      { id: 'target', short: 'Покупка', text: 'Что планируете купить?', columns: 2, choices: [['new', 'Новостройку'], ['second', 'Вторичку'], ['house', 'Дом'], ['choosing', 'Пока выбираю']] },
      city('Где планируете покупать?', { target: 'new' }),
      { id: 'downpayment', short: 'Взнос', text: 'Какой первоначальный взнос?', columns: 2, choices: [['none', 'Нет взноса'], ['lt20', 'До 20%'], ['20to50', '20–50%'], ['gt50', 'Больше 50%']] },
      { id: 'benefits', short: 'Льготы', text: 'Есть маткапитал или право на семейную ипотеку?', columns: 1, choices: [['matcap', 'Есть маткапитал'], ['family', 'Подходим под семейную ипотеку'], ['no', 'Нет'], ['unknown', 'Не знаю']] },
    ] },
    { id: 'legal', label: 'Юридическое сопровождение', crm: 'Юридическое сопровождение', wide: true, questions: [
      city('В каком городе нужна помощь юриста?'),
      { id: 'service', short: 'Услуга', text: 'Что нужно?', columns: 1, choices: [['deal', 'Сопровождение сделки'], ['check', 'Проверить квартиру и продавца'], ['other', 'Другой вопрос к юристу']] },
    ] },
  ];

  const platforms = { max:'MAX', telegram:'Telegram', vk:'ВКонтакте' };
  const chat = document.getElementById('chat');
  const phone = document.querySelector('.phone');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const crm = document.getElementById('crm-card');
  const team = document.getElementById('team-card');
  const play = document.getElementById('play');
  const restart = document.getElementById('restart');
  const platformButtons = document.querySelectorAll('[data-platform]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:850px)');
  const steps = document.querySelectorAll('#flow > li');
  let platform = 'max';
  let branch, answers, currentKeys;
  let step = 0;
  let timer;

  function node(tag, name, text) {
    const element = document.createElement(tag);
    if (name) element.className = name;
    if (text) element.textContent = text;
    return element;
  }
  function button(label, fn, name) {
    const control = node('button', name, label);
    control.type = 'button';
    control.addEventListener('click', fn);
    return control;
  }
  function progress(n) {
    step = n;
    steps.forEach((item, index) => item.classList.toggle('is-active', index < n));
  }
  function removeOptions() {
    currentKeys?.remove();
    form.hidden = true;
    input.disabled = true;
    input.value = '';
  }
  function message(text, user=false) {
    const box = node('div', user ? 'msg msg--user' : 'msg msg--bot', text);
    chat.append(box);
    chat.scrollTop = chat.scrollHeight;
  }
  function actions(choices, columns=1) {
    currentKeys = node('div', 'keys');
    let row;
    for (const [label, fn, wide] of choices) {
      if (!row || row.children.length >= columns || wide) {
        row = node('div', 'keys__row');
        currentKeys.append(row);
      }
      row.append(button(label, e => {
        const keyboard = e.detail === 0;
        fn();
        if (keyboard && !e.target.isConnected && !play.disabled) {
          const next = form.hidden ? currentKeys?.querySelector('button') : input;
          next?.focus({preventScroll:true});
        }
      }));
      if (wide) row = null;
    }
    chat.append(currentKeys);
    chat.scrollTop = chat.scrollHeight;
  }
  function reset() {
    clearTimeout(timer);
    play.disabled = false;
    play.firstChild.textContent = 'Показать пример ';
    removeOptions();
    branch = null;
    answers = [];
    chat.replaceChildren();
    crm.replaceChildren();
    team.replaceChildren();
    crm.hidden = team.hidden = true;
    progress(0);
    message('Здравствуйте! Я помощник агентства «Точка Опоры». Чем могу помочь?');
    actions(BRANCHES.map(item => [item.label, () => {
      removeOptions();
      branch = item;
      message(item.label, true);
      progress(1);
      ask();
    }, item.wide]), 2);
  }
  function back() {
    if (!answers.length) return reset();
    const previous = answers.slice(0,-1);
    removeOptions();
    chat.replaceChildren();
    message(branch.label, true);
    answers = previous;
    previous.forEach(({answer}, i) => {
      message(branch.questions[i].text);
      message(answer,true);
    });
    ask();
  }
  function ask() {
    const q = branch.questions[answers.length];
    const goBack = ['Назад',back,true];
    if (!q) {
      message('Теперь клиент делится номером. Для примера возьмём вымышленный контакт.');
      actions([['Передать тестовую заявку',finish],goBack]);
    } else {
      message(q.text);
      if (q.input) {
        form.hidden = false;
        input.disabled = false;
        input.placeholder = q.input;
        actions([['Взять адрес из примера', () => answer('Примерная улица')], goBack]);
      } else {
        const picked = Object.fromEntries(answers.map(({id,value}) => [id,value]));
        const valid = q.choices.filter(([, , condition]) => !condition ||
          Object.entries(condition).every(([key,value]) => picked[key] === value));
        actions([...valid.map(([value,label]) => [label, () => answer(label,value)]),goBack], q.columns);
      }
    }
  }
  function answer(text,value) {
    const q = branch.questions[answers.length];
    answers.push({id:q.id, short:q.short, answer:text, value});
    removeOptions();
    message(text,true);
    ask();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.hidden || !input.value.trim()) return;
    answer(input.value.trim().slice(0,160));
  });

  function renderCrm() {
    const card = node('div','crm');
    const title = node('div','crm__top');
    title.append(node('b',null,'Обращение №128'),node('span','crm__status',step===4?'В работе':'Новое'));
    const list = node('dl');
    for (const [key,value] of [
      ['Источник',platforms[platform]],
      ['Запрос',branch.crm],
      ...answers.map(item => [item.short,item.answer]),
      ['Телефон','+7 (•••) •••-12-34']
    ]) list.append(node('dt',null,key),node('dd',null,value));
    card.append(title,list);
    if (step===4) card.append(node('div','crm__took','Ответственный агент — Анна'));
    crm.replaceChildren(card);
    crm.hidden = false;
  }
  function renderTeam() {
    const text = 'Заявка из ' + platforms[platform] + ' · ' + branch.crm + '\n' +
      answers.map(item => item.short + ' — ' + item.answer).join('\n');
    const card = node('div','team-card',text);
    if (step===4) card.append(node('div','team-card__took','Анна взяла заявку в работу'));
    else card.append(button('Беру', () => {
      progress(4);
      renderCrm();
      renderTeam();
    },'team-card__take'));
    team.replaceChildren(card);
    team.hidden = false;
  }
  const goTo = target => target.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  function finish() {
    removeOptions();
    message('Заявка собрана. В демо она остаётся на этой странице.');
    progress(2);
    renderCrm();
    timer = setTimeout(() => {
      progress(3);
      renderTeam();
      play.disabled = false;
      play.firstChild.textContent = 'Повторить пример ';
      actions([['Что получила команда', () => goTo(team)],['Начать заново',reset]]);
    }, reduced.matches ? 0 : 680);
  }
  // Короткое воспроизведение использует те же вопросы и карточки, что ручной режим.
  play.addEventListener('click', () => {
    reset();
    play.disabled = true;
    play.firstChild.textContent = 'Идёт показ ';
    removeOptions();
    progress(1);
    branch = BRANCHES.find(item => item.id==='buy');
    if (narrow.matches) goTo(phone);
    message(branch.label,true);
    const choices = ['second','spb','unknown','mortgage'];
    const events = [];
    branch.questions.forEach((q,i) => {
      const [value,label] = q.choices.find(([id]) => id===choices[i]);
      events.push(() => message(q.text), () => {
        answers.push({id:q.id,short:q.short,answer:label,value});
        message(label,true);
      });
    });
    function tick() {
      if (!events.length) return finish();
      events.shift()();
      timer = setTimeout(tick, reduced.matches ? 100 : 640);
    }
    timer = setTimeout(tick, reduced.matches ? 0 : 450);
  });
  restart.addEventListener('click',reset);
  platformButtons.forEach(tab => tab.addEventListener('click', () => {
    platform = tab.dataset.platform;
    platformButtons.forEach(other => other.setAttribute('aria-pressed',String(other===tab)));
    phone.dataset.theme = platform;
    document.getElementById('chat-status').textContent = 'бот · ' + platforms[platform];
    if (step >= 2) renderCrm();
    if (step >= 3) renderTeam();
  }));
  reset();
})();
