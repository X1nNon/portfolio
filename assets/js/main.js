(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = $('.menu');
  const opened = () => menu.getAttribute('aria-expanded') === 'true';
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Закрыть' : 'Меню';
  }
  menu.addEventListener('click', () => toggleMenu(!opened()));
  document.addEventListener('click', e => {
    if (opened() && !menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && opened()) {
      toggleMenu(false);
      menu.focus();
    }
  });
  $('.top').addEventListener('focusout', e => {
    if (e.relatedTarget && !$('.top').contains(e.relatedTarget)) toggleMenu(false);
  });

  function enter(element) {
    if (reduced.matches || !element.animate) return;
    element.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 430, easing: 'cubic-bezier(.19,.82,.22,1)' });
  }

  if ('IntersectionObserver' in window) {
    const appear = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        appear.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -5%' });
    all('.reveal, .project-copy, .preview').forEach(el => appear.observe(el));

    const navigation = all('#nav a');
    const areas = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id === 'freelance' ? 'work' : entry.target.id;
        for (const link of navigation) {
          if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    }, { rootMargin: '-15% 0px -20%' });
    all('main > section').forEach(el => areas.observe(el));
  }

  // На телефоне и без JS пары экранов остаются рядом с описаниями.
  const room = $('.showroom');
  const stage = $('.stage');
  const projects = all('.project');
  const figures = projects.map(el => $('.preview', el));
  const wide = matchMedia('(min-width:851px) and (min-height:640px)');
  let watcher;
  function showProject(index) {
    figures.forEach((figure, i) => {
      figure.classList.toggle('current', i === index);
      figure.inert = i !== index;
    });
  }
  function arrange() {
    watcher?.disconnect();
    const pin = wide.matches && 'IntersectionObserver' in window;
    room.classList.toggle('pinned', pin);
    figures.forEach((figure, i) => {
      figure.inert = false;
      figure.classList.remove('current');
      (pin ? stage : projects[i]).append(figure);
    });
    if (!pin) return;
    const center = () => {
      const middle = innerHeight / 2 + $('.top').offsetHeight / 2;
      const distances = projects.map(project => {
        const rect = project.getBoundingClientRect();
        return Math.max(rect.top - middle, middle - rect.bottom, 0);
      });
      showProject(distances.indexOf(Math.min(...distances)));
    };
    center();
    // В IntersectionObserver проценты отступа зависят от ширины, поэтому здесь пиксели.
    const band = Math.round((innerHeight + $('.top').offsetHeight) / 2);
    watcher = new IntersectionObserver(center, {
      rootMargin: '-' + (band - 1) + 'px 0px -' + (innerHeight - band - 1) + 'px'
    });
    projects.forEach(project => watcher.observe(project));
    projects.forEach((project, index) => {
      project.onfocusin = () => { if (wide.matches) showProject(index); };
    });
  }
  arrange();
  let resize;
  window.addEventListener('resize', () => {
    clearTimeout(resize);
    if (wide.matches || room.classList.contains('pinned')) resize = setTimeout(arrange, 130);
  });

  const dialog = $('#viewer');
  const zoom = $('.zoom');
  const zoomImg = $('img', zoom);
  let slides = [];
  let active = 0;
  function renderSlide(index) {
    active = (index + slides.length) % slides.length;
    const slide = slides[active];
    zoom.className = 'zoom ' + slide.src.split('/').pop().split('.')[0];
    zoomImg.src = slide.src;
    zoomImg.alt = slide.alt;
    $('#caption').textContent = slide.alt;
    $('.counter').textContent = (active + 1) + ' / ' + slides.length;
    enter(zoomImg);
  }
  figures.forEach(figure => {
    const options = all('.shots button', figure);
    const wideImage = $('.wide-shot img', figure);
    const phoneImage = $('.handset img', figure);
    options.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        options.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        const { wide, front, alt, phone } = button.dataset;
        figure.classList.toggle('second', index === 1);
        wideImage.src = wide;
        wideImage.alt = alt;
        phoneImage.src = front;
        phoneImage.alt = phone;
        enter(wideImage);
        enter(phoneImage);
      });
    });
    $('.art', figure).addEventListener('click', () => {
      slides = options.flatMap(({ dataset:d }) => [
        { src: d.full || d.wide, alt: d.alt }, { src: d.front, alt: d.phone }
      ]);
      const current = options.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      renderSlide(2 * current + (matchMedia('(max-width:720px)').matches ? 1 : 0));
      dialog.showModal();
    });
  });
  $('.close').addEventListener('click', () => dialog.close());
  $('.prev').addEventListener('click', () => renderSlide(active - 1));
  $('.next').addEventListener('click', () => renderSlide(active + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') renderSlide(active + 1);
    if (event.key === 'ArrowLeft') renderSlide(active - 1);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  let startX;
  zoom.addEventListener('touchstart', e => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  zoom.addEventListener('touchend', e => {
    if (startX == null || e.touches.length) return;
    const dx = startX - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 60) renderSlide(active + Math.sign(dx));
    startX = null;
  });

  // Это интерактивный пример, он не подключён к базе Freelance OS.
  const examples = [
    [
      ['Переговоры','Обсудили календарь бронирования залов.', 'Согласовать макет'],
      ['В работе','Макет согласован. Следующий шаг — собрать страницу записи.', 'Передать на проверку'],
      ['На проверке','Клиент получил ссылку. На завтра назначено напоминание.']
    ],
    [
      ['Ответили', 'Клиенту нужно меню с заказом навынос.', 'Назначить созвон'],
      ['Переговоры', 'Созвон запланирован на завтра. Нужно обсудить приём заказов.', 'Подтвердить задачу'],
      ['В работе','Задача согласована. Дальше — собрать меню.']
    ],
    [
      ['В работе','Настроены уведомления о готовности ремонта.', 'Показать клиенту'],
      ['На проверке','Отправлен пример уведомления. Ждём обратную связь.', 'Завершить проект'],
      ['Завершено','Работа принята. Переписка сохранена в карточке.']
    ]
  ];
  const companies = all('.companies button');
  const positions = examples.map(() => 0);
  const advance = $('.advance');
  let selected = 0;
  function showCompany(index) {
    selected = index;
    const n = positions[index];
    const history = examples[index];
    companies.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      $('small', button).textContent = examples[i][positions[i]][0];
    });
    $('.activity h3').textContent = $('strong', companies[index]).textContent;
    const log = $('.log');
    log.replaceChildren(...history.slice(0, n + 1).map(([,event]) => {
      const line = document.createElement('p');
      line.textContent = event;
      return line;
    }));
    enter(log.lastElementChild);
    advance.textContent = history[n][2] || 'Повторить пример';
  }
  companies.forEach((button, i) => button.addEventListener('click', () => showCompany(i)));
  advance.addEventListener('click', () => {
    positions[selected] = (positions[selected] + 1) % examples[selected].length;
    showCompany(selected);
  });
  showCompany(0);
})();
