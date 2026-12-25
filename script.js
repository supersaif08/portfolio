document.documentElement.classList.add('js');
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = $('.hero');
const nav = $('.nav');
const bar = $('.progress span');
let scheduled = false,
  px = 0,
  py = 0,
  tx = 0,
  ty = 0;
function update() {
  const y = window.scrollY;
  const total = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const p = Math.min(1, Math.max(0, y / hero.offsetHeight));
  bar.style.transform = 'scaleX(' + Math.min(1, y / total) + ')';
  hero.style.setProperty('--hero-progress', reduceMotion.matches ? 0 : p.toFixed(3));
  nav.classList.toggle('scrolled', y > hero.offsetHeight - 100);
  scheduled = false;
}
function requestUpdate() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(update);
  }
}
window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate, { passive: true });
hero.addEventListener('pointermove', (e) => {
  if (reduceMotion.matches || e.pointerType === 'touch') return;
  const r = hero.getBoundingClientRect();
  tx = ((e.clientX - r.left) / r.width) * 2 - 1;
  ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  animatePointer();
});
hero.addEventListener('pointerleave', () => {
  tx = 0;
  ty = 0;
  animatePointer();
});
let pointerTick = false;
function animatePointer() {
  if (pointerTick) return;
  pointerTick = true;
  requestAnimationFrame(pointerStep);
}
function pointerStep() {
  px += (tx - px) * 0.1;
  py += (ty - py) * 0.1;
  hero.style.setProperty('--pointer-x', px.toFixed(3));
  hero.style.setProperty('--pointer-y', py.toFixed(3));
  if (Math.abs(tx - px) + Math.abs(ty - py) > 0.004) {
    requestAnimationFrame(pointerStep);
  } else {
    pointerTick = false;
  }
}
const reveals = $$('.reveal');
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          revealObserver.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  reveals.forEach((x) => revealObserver.observe(x));
} else {
  reveals.forEach((x) => x.classList.add('visible'));
}
if ('IntersectionObserver' in window && !document.querySelector('.intro-story')) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !e.target.closest('.intro-story.is-pinned')) {
          $$('.desktop-nav a').forEach((a) =>
            a.classList.toggle('active', a.hash === '#' + e.target.id),
          );
        }
      });
    },
    { rootMargin: '-30% 0px -35% 0px' },
  );
  $$('section[id]').forEach((x) => navObserver.observe(x));
}
const menu = $('#menu'),
  button = $('.menu-toggle');
if (menu && button) {
  function closeMenu() {
    if (menu.open) menu.close();
  }
  button.addEventListener('click', () => {
    if (menu.open) {
      closeMenu();
      return;
    }
    menu.showModal();
    button.setAttribute('aria-expanded', 'true');
  });
  $('.menu-close').addEventListener('click', closeMenu);
  $$('#menu nav a').forEach((a) => a.addEventListener('click', () => closeMenu()));
  menu.addEventListener('close', () => {
    button.setAttribute('aria-expanded', 'false');
  });
}
const projects = {
  automotive: {
    category: 'Web development',
    title: 'Automotive showcase',
    description:
      'A responsive website built to showcase cars and their information. The project focused on front-end layout, visual hierarchy and adapting the design to different screen sizes.',
    tags: ['HTML', 'CSS', 'JavaScript', 'Responsive web design'],
  },
  coffee: {
    category: 'Web development',
    title: 'Coffee shop booking website',
    description:
      'A front-end website concept for a coffee shop with a table-booking interface. The goal was a clear, welcoming experience for visitors exploring the site and making a reservation.',
    tags: ['HTML', 'CSS', 'JavaScript', 'Form design'],
  },
};
const modal = $('#project-dialog');
if (modal) {
  $$('.project').forEach((el) =>
    el.addEventListener('click', () => {
      const p = projects[el.dataset.project];
      if (!p) return;
      $('#dialog-category').textContent = p.category;
      $('#dialog-title').textContent = p.title;
      $('#dialog-description').textContent = p.description;
      const t = $('#dialog-tags');
      t.replaceChildren(
        ...p.tags.map((x) => {
          const s = document.createElement('span');
          s.textContent = x;
          return s;
        }),
      );
      modal.showModal();
    }),
  );
  $('.dialog-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });
}
$('#year').textContent = new Date().getFullYear();
update();

// Two selected portrait versions for comparison.
const photoButton = $('[data-photo-compare]');
const photoImage = $('.portrait img');
if (photoButton && photoImage) {
  const label = photoButton.querySelector('[data-photo-label]');
  const count = photoButton.querySelector('[data-photo-count]');
  const photos = [
    { name: 'Retouched', src: 'saif-portfolio-retouched.png' },
    { name: 'Upright', src: 'saif-portfolio-upright.png' },
  ];
  const preload = photos.map((p) => {
    const im = new Image();
    im.src = p.src;
    return im;
  });
  let selected = 0;
  photoButton.addEventListener('click', () => {
    selected = (selected + 1) % photos.length;
    photoImage.src = photos[selected].src;
    label.textContent = photos[selected].name;
    if (count) count.textContent = selected + 1 + '/' + photos.length;
    photoButton.setAttribute(
      'aria-label',
      'Current photo: ' +
        photos[selected].name +
        '. Click to see ' +
        photos[(selected + 1) % photos.length].name,
    );
  });
}

// Match the typing cursor to the visible glyph edge, rather than the tightly tracked letter box.
const nameLetters = $$('.hero-name .name-letter');
if (nameLetters.length) {
  const measure = document.createElement('canvas').getContext('2d');
  function alignNameCarets() {
    if (!measure) return;
    for (const letter of nameLetters) {
      const font = getComputedStyle(letter);
      const size = parseFloat(font.fontSize);
      if (!size) continue;
      measure.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
      measure.textAlign = 'left';
      measure.textBaseline = 'alphabetic';
      const m = measure.measureText(letter.textContent);
      const edge = letter.textContent.trim() ? m.actualBoundingBoxRight || m.width : m.width;
      letter.style.setProperty('--caret-left', (edge + size * 0.045).toFixed(2) + 'px');
    }
  }
  alignNameCarets();
  window.addEventListener('resize', alignNameCarets, { passive: true });
  if (document.fonts) document.fonts.ready.then(alignNameCarets);
}
