const languageButton = document.querySelector('#lang');
const alternateName = document.querySelector('.roman');
const localizedText = Array.from(document.querySelectorAll('[data-en]'), element => ({
  element,
  zh: element.textContent,
  en: element.dataset.en,
}));
const nav = document.querySelector('.nav');
const navLinks = Array.from(nav.querySelectorAll('a'));
const sections = navLinks.map(link => document.querySelector(link.hash));
const copyButtons = Array.from(document.querySelectorAll('.copy'));
const statusMessage = document.querySelector('#status');
const metaDescription = document.querySelector('meta[name=description]');
const zhDescription = metaDescription.content;
const zhTitle = document.title;
const localizedImages = Array.from(document.querySelectorAll('img[data-en-alt]'), image => ({
  image,
  zh: image.alt,
  en: image.dataset.enAlt,
}));
let english = false;

function setLanguage(useEnglish) {
  english = useEnglish;
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  alternateName.lang = english ? 'zh-CN' : 'en';
  languageButton.lang = english ? 'zh-CN' : 'en';
  document.title = english ? 'Keke Wang | Academic Profile' : zhTitle;
  metaDescription.content = english ? 'Keke Wang is a PhD student at Xi’an Jiaotong University undertaking joint doctoral training at the University of Freiburg. Research interests include the Monge–Ampère equation, the special Lagrangian equation, and free boundary problems.' : zhDescription;
  for (const {image, zh, en} of localizedImages) {
    image.alt = english ? en : zh;
  }
  for (const {element, zh, en} of localizedText) {
    element.textContent = english ? en : zh;
  }
  nav.setAttribute('aria-label', english ? 'Page navigation' : '页面导航');
  languageButton.querySelector('span').textContent = english ? '中文' : 'English';
  languageButton.setAttribute('aria-label', english ? '切换到中文' : 'Switch to English');
  for (const button of copyButtons) {
    const email = button.previousElementSibling.textContent;
    button.setAttribute('aria-label', (english ? 'Copy email address: ' : '复制邮箱：') + email);
  }
  statusMessage.textContent = '';
  updateActiveSection();
}

languageButton.addEventListener('click', () => {
  setLanguage(!english);
  try { localStorage.setItem('academic-language', english ? 'en' : 'zh'); } catch {}
});

for (const button of copyButtons) {
  let resetTimer;
  button.addEventListener('click', async () => {
    const address = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(address.textContent);
      button.querySelector('use').setAttribute('href', '#i-tick');
      statusMessage.textContent = (english ? 'Copied: ' : '已复制：') + address.textContent;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => button.querySelector('use').setAttribute('href', '#i-copy'), 1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      statusMessage.textContent = english ? 'Email selected. Use your device’s copy command.' : '已选中邮箱，可使用设备的复制功能。';
    }
  });
}

function updateActiveSection() {
  const offset = document.querySelector('.topbar').getBoundingClientRect().height + 45;
  let activeIndex = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= offset) activeIndex = index;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    activeIndex = sections.length - 1;
  }
  navLinks.forEach((link, index) => {
    link.classList.toggle('active', index === activeIndex);
    if (index === activeIndex) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
let frame = 0;
function scheduleActiveUpdate() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; updateActiveSection(); });
}
window.addEventListener('scroll', scheduleActiveUpdate, { passive: true });
window.addEventListener('resize', scheduleActiveUpdate);
let initialEnglish = false;
try { initialEnglish = localStorage.getItem('academic-language') === 'en'; } catch {}
setLanguage(initialEnglish);
