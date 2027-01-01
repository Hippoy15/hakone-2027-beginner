// 往路・復路の切り替え
const buttons = [...document.querySelectorAll('[data-day]')];
const days = [...document.querySelectorAll('[data-course-day]')];
function showCourseDay(dayNumber) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.day === dayNumber));
  }
  for (const day of days) day.hidden = day.dataset.courseDay !== dayNumber;
}

for (const button of buttons) {
  button.addEventListener('click', () => showCourseDay(button.dataset.day));
}

// 区間一覧のリンクや共有URLから、対象の区間を展開する。
function openCourseLeg(hash) {
  const leg = document.getElementById(hash.slice(1));
  if (!leg?.classList.contains('leg-expand')) return;

  showCourseDay(leg.closest('[data-course-day]').dataset.courseDay);
  leg.open = true;
  return leg;
}

// 固定メニューの高さを、ジャンプ先と現在地の判定で共有する。
const header = document.querySelector('.top');
const menu = [...header.querySelectorAll('nav a[href^="#"]')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
})).filter(item => item.section);
let currentJump;

function setCurrentSection(section) {
  for (const { link, section: item } of menu) {
    if (item === section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function highlightSection() {
  // クリック直後は、ページ末尾でスクロールが止まっても選んだ項目を表示する。
  if (currentJump && Math.abs(currentJump.scrollY - window.scrollY) <= 1) return;
  currentJump = undefined;

  const headerBottom = header.getBoundingClientRect().bottom;
  const active = menu.findLast(({ section }) => {
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    return section.getBoundingClientRect().top <= headerBottom + margin + 2;
  });
  const page = document.documentElement;
  const atBottom = window.scrollY > 0 && window.scrollY + page.clientHeight >= page.scrollHeight - 2;
  setCurrentSection(atBottom ? menu.at(-1)?.section : active?.section);
}

function updateHeaderOffset() {
  document.documentElement.style.scrollPaddingTop = `${header.getBoundingClientRect().height}px`;
  highlightSection();
}

function jumpToSection(hash) {
  const leg = openCourseLeg(hash);
  const target = leg || document.getElementById(hash.slice(1));
  if (!target) return;

  const section = leg ? leg.closest('#course') : target;
  leg?.querySelector('summary').focus({ preventScroll: true });
  target.scrollIntoView({ behavior: 'instant' });
  currentJump = undefined;
  if (section.id === 'top' || menu.some(item => item.section === section)) {
    currentJump = { scrollY: window.scrollY };
    setCurrentSection(section);
  } else {
    highlightSection();
  }
}

for (const link of document.querySelectorAll('.top a[href^="#"], a[href^="#course-leg-"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    jumpToSection(link.hash);
  });
}

window.addEventListener('hashchange', () => {
  currentJump = undefined;
  if (location.hash) jumpToSection(location.hash);
  else highlightSection();
});
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', updateHeaderOffset);
new ResizeObserver(updateHeaderOffset).observe(header);
updateHeaderOffset();
if (location.hash) jumpToSection(location.hash);
