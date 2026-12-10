const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('header');
const menuButtons = [...header.querySelectorAll('[data-menu-toggle]')];
const menuPanels = menuButtons.map((button) => document.getElementById(button.getAttribute('aria-controls')));
const mobileMenu = document.querySelector('#mobile-menu');
const mobileToggle = header.querySelector('[data-toggle-mobile]');
const searchPanel = document.querySelector('#header-search');
const searchForm = document.querySelector('#site-search-form');
const searchInput = document.querySelector('#q');
const searchResults = document.querySelector('#site-search-results');
const searchToggle = header.querySelector('[aria-controls="header-search"]');
let currentMenu = -1;
let pinnedMenu = false;
const searchScopes = {
  site: ['Поиск по сайту', 'Новости, мероприятия, документы, люди'],
  news: ['Поиск по новостям', 'Заголовок или ключевые слова новости'],
  docs: ['Поиск по базе документов', 'Название, номер или ключевые слова документа'],
};
let searchMode = 'site';
let searchTrigger = searchToggle;

function showMenu(index) {
  currentMenu = index;
  menuButtons.forEach((button, i) => {
    button.setAttribute('aria-expanded', i === index);
    menuPanels[i].hidden = i !== index;
  });
}

// Use the desktop navigation as the source for both menus.
for (const submenu of mobileMenu.querySelectorAll('[data-mobile-submenu]')) {
  const panel = document.getElementById(submenu.dataset.mobileSubmenu);
  const list = submenu.querySelector('ul');
  const links = panel.querySelectorAll('ul a');
  for (const link of links) {
    const item = document.createElement('li');
    item.append(link.cloneNode(true));
    list.append(item);
  }
}

function showMobileMenu(open) {
  mobileMenu.hidden = !open;
  mobileToggle.setAttribute('aria-expanded', open);
  mobileToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

function closeSearch(restoreFocus = false) {
  searchPanel.hidden = true;
  searchToggle.setAttribute('aria-expanded', 'false');
  if (restoreFocus) searchTrigger.focus();
}

function openSearch(mode, trigger) {
  showMenu(-1);
  pinnedMenu = false;
  showMobileMenu(false);
  if (!searchPanel.contains(trigger)) searchTrigger = trigger;
  searchMode = mode;
  searchPanel.hidden = false;
  searchToggle.setAttribute('aria-expanded', 'true');
  const [label, placeholder] = searchScopes[mode];
  searchForm.querySelector('label').textContent = label;
  searchInput.placeholder = placeholder;
  for (const button of searchForm.querySelectorAll('[data-search-mode]')) {
    button.setAttribute('aria-pressed', button.dataset.searchMode === mode);
  }
  searchResults.hidden = true;
  searchInput.focus();
}

for (const [index, button] of menuButtons.entries()) {
  button.addEventListener('click', () => {
    pinnedMenu = currentMenu !== index || !pinnedMenu;
    closeSearch();
    showMenu(pinnedMenu ? index : -1);
  });
  button.parentElement.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || !searchPanel.hidden) return;
    if (menuPanels[currentMenu]?.contains(document.activeElement)) return;
    pinnedMenu = false;
    showMenu(index);
  });
}

header.addEventListener('pointerleave', () => {
  if (!pinnedMenu && !menuPanels[currentMenu]?.contains(document.activeElement)) showMenu(-1);
});

mobileToggle.addEventListener('click', () => {
  closeSearch();
  showMenu(-1);
  showMobileMenu(mobileMenu.hidden);
});

matchMedia('(max-width: 1160px)').addEventListener('change', () => {
  showMenu(-1);
  pinnedMenu = false;
  showMobileMenu(false);
});

for (const button of document.querySelectorAll('[data-search-mode]')) {
  button.addEventListener('click', () => openSearch(button.dataset.searchMode, button));
}

header.querySelector('[data-close-search]').addEventListener('click', () => closeSearch(true));

header.addEventListener('click', (event) => {
  if (!event.target.closest('[data-mega-panel] a, #mobile-menu a')) return;
  showMenu(-1);
  pinnedMenu = false;
  showMobileMenu(false);
});

document.addEventListener('click', (event) => {
  if (header.contains(event.target) || event.target.closest('[data-search-mode]')) return;
  showMenu(-1);
  pinnedMenu = false;
  showMobileMenu(false);
  closeSearch();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!searchPanel.hidden) {
    closeSearch(true);
  } else if (!mobileMenu.hidden) {
    const expanded = document.activeElement.closest('#mobile-menu details[open]');
    if (expanded) {
      expanded.open = false;
      expanded.querySelector('summary').focus();
      return;
    }
    showMobileMenu(false);
    mobileToggle.focus();
  } else if (currentMenu !== -1) {
    menuButtons[currentMenu].focus();
    showMenu(-1);
    pinnedMenu = false;
  }
});

const normalize = (value) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
const documentRows = [...document.querySelectorAll('[data-document]')];
const documentForm = document.querySelector('#document-search-form');
const documentInput = document.querySelector('#dq');
const documentCount = document.querySelector('#document-count');
const tags = [...documentForm.querySelectorAll('.tag')];

function filterDocuments() {
  const query = normalize(documentInput.value);
  const category = tags.find((tag) => tag.getAttribute('aria-pressed') === 'true')?.textContent;
  let shown = 0;

  for (const row of documentRows) {
    const matches = normalize(row.textContent).includes(query)
      && (!category || [row.dataset.category, row.dataset.field].includes(category));
    row.hidden = !matches;
    shown += Number(matches);
  }

  documentCount.textContent = shown
    ? 'Показано ' + shown + ' из ' + documentRows.length + ' актов на странице'
    : 'Документы не найдены';
}

documentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  filterDocuments();
});
documentForm.addEventListener('change', filterDocuments);
documentInput.addEventListener('search', filterDocuments);

for (const tag of tags) {
  tag.addEventListener('click', () => {
    const activate = tag.getAttribute('aria-pressed') !== 'true';
    for (const other of tags) other.setAttribute('aria-pressed', other === tag && activate);
    filterDocuments();
  });
}

const siteEntries = [...document.querySelectorAll('main > section[aria-labelledby]')].flatMap((section) => {
  const heading = document.getElementById(section.getAttribute('aria-labelledby'));
  const entries = [{ id: section.id || heading.id, title: heading.textContent, text: heading.textContent }];
  for (const [index, item] of [...section.querySelectorAll('.cardtitle, .project-card, [data-document]')].entries()) {
    item.id ||= heading.id + '-item-' + (index + 1);
    const title = item.querySelector('.cardlink')?.textContent
      || item.querySelector('img[alt]')?.alt
      || item.textContent;
    entries.push({ id: item.id, title: title.trim(), text: item.textContent + ' ' + title });
  }
  return entries.map((entry) => ({ ...entry, section: section.id }));
});

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (searchMode === 'docs') {
    documentForm.reset();
    for (const tag of tags) tag.setAttribute('aria-pressed', 'false');
    documentInput.value = searchInput.value;
    filterDocuments();
    closeSearch();
    documentInput.focus();
    return;
  }

  const query = normalize(searchInput.value);
  const matches = query ? siteEntries.filter((entry) =>
    (searchMode !== 'news' || (entry.section === 'news' && entry.id !== 'news'))
      && normalize(entry.text).includes(query)
  ) : [];
  searchResults.replaceChildren();
  searchResults.hidden = false;

  if (!matches.length) {
    const message = document.createElement('li');
    message.textContent = query ? 'Ничего не найдено' : 'Введите поисковый запрос';
    searchResults.append(message);
    return;
  }

  for (const entry of matches) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + entry.id;
    link.className = 'inline-block py-2 font-medium';
    link.textContent = entry.title;
    link.addEventListener('click', () => closeSearch());
    item.append(link);
    searchResults.append(item);
  }
});

function setupAnnouncements(carousel) {
  const slides = [...carousel.querySelectorAll('[data-slide]')];
  const dots = [...carousel.querySelectorAll('[data-carousel-go]')];
  let index = Number(carousel.dataset.initialSlide);

  function render(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.toggleAttribute('data-active', active);
      slide.setAttribute('aria-hidden', !active);
      slide.tabIndex = active ? 0 : -1;
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index));
  }

  carousel.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.matches('[data-carousel-go]')) {
      render(Number(button.dataset.carouselGo));
    } else if (button?.matches('[data-carousel-step]')) {
      render(index + Number(button.dataset.carouselStep));
    }
  });

  render(index);
}

setupAnnouncements(document.querySelector('[data-carousel="banners"]'));

const projectList = document.querySelector('#project-list');
const projectDots = document.querySelector('.project-dots');
const projectCards = [...projectList.querySelectorAll('.project-card')];
let projectsPerPage = 0;
let projectPages = [];

function activeProjectPage() {
  return projectPages.reduce((closest, card, index) => (
    Math.abs(card.offsetLeft - projectList.scrollLeft)
      < Math.abs(projectPages[closest].offsetLeft - projectList.scrollLeft) ? index : closest
  ), 0);
}

function updateProjectDots() {
  const active = activeProjectPage();
  [...projectDots.children].forEach((button, index) => {
    button.setAttribute('aria-current', index === active);
  });
}

function layoutProjectPages() {
  const perPage = Number(getComputedStyle(projectList).getPropertyValue('--projects-per-page'));
  if (perPage === projectsPerPage) return;

  const firstVisible = activeProjectPage() * projectsPerPage;
  projectsPerPage = perPage;
  projectPages = projectCards.filter((card, index) => {
    const start = index % perPage === 0;
    card.toggleAttribute('data-page-start', start);
    return start;
  });

  const emptyColumns = (perPage - projectCards.length % perPage) % perPage;
  projectList.style.setProperty('--project-empty-columns', emptyColumns);
  projectList.toggleAttribute('data-partial-page', emptyColumns > 0);

  const buttons = projectPages.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', projectList.id);
    button.setAttribute('aria-label', 'Страница проектов ' + (index + 1) + ' из ' + projectPages.length);
    button.append(document.createElement('span'));
    button.addEventListener('click', () => {
      projectList.scrollTo({
        left: card.offsetLeft,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    });
    return button;
  });
  projectDots.replaceChildren(...buttons);
  projectDots.hidden = buttons.length <= 1;
  projectList.scrollTo({ left: projectPages[Math.floor(firstVisible / perPage)].offsetLeft, behavior: 'instant' });
  updateProjectDots();
}

layoutProjectPages();
new ResizeObserver(layoutProjectPages).observe(projectList);
projectList.addEventListener('scroll', updateProjectDots, { passive: true });

const clocks = [...document.querySelectorAll('time[data-zone]')].map((element) => ({
  element,
  formatter: new Intl.DateTimeFormat('ru-RU', {
    timeZone: element.dataset.zone,
    hour: '2-digit',
    minute: '2-digit',
  }),
}));

function updateClocks() {
  const now = new Date();
  for (const { element, formatter } of clocks) {
    const time = formatter.format(now);
    element.textContent = time;
    element.dateTime = time;
  }
}

updateClocks();
setInterval(updateClocks, 15000);

const stats = document.querySelector('[data-stats]');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const counters = [...stats.querySelectorAll('[data-counter]')];
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const start = performance.now();

    function animate(now) {
      const progress = Math.min(1, (now - start) / 1400);
      const completion = 1 - (1 - progress) ** 3;
      for (const counter of counters) {
        counter.textContent = Math.round(Number(counter.dataset.counter) * completion);
      }
      if (progress < 1) requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  });

  observer.observe(stats);
}
