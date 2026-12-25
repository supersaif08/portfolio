(() => {
  const story = document.querySelector('.intro-story');
  if (!story) return;
  const stage = story.querySelector('.intro-stage'),
    hero = story.querySelector('.hero'),
    about = story.querySelector('.about'),
    journey = story.querySelector('.journey');
  if (!journey) return;
  const skills = story.querySelector('.skills');
  const contact = story.querySelector('.contact-swarm');
  const chapters = contact ? 4 : skills ? 3 : 2;
  story.classList.toggle('has-contact', !!contact);
  story.classList.toggle('has-skills', !!skills);
  const name = hero.querySelector('.hero-name');
  const letters = [...name.querySelectorAll('.name-letter')];
  const navLinks = [...document.querySelectorAll('.desktop-nav a')];
  const normalSections = ['about', 'work', 'skills', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const media = matchMedia(
    '(min-width: 1100px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)',
  );
  let queued = false,
    active = false,
    previous = -1;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const range = (p, a, b) => ease(clamp((p - a) / (b - a)));
  function set(v, value) {
    story.style.setProperty(v, typeof value === 'number' ? value.toFixed(4) : value);
  }
  function syncNavigation(p = 0, q = 0, r = 0, c = 0, rect = null) {
    const marker = Math.max(100, innerHeight * 0.42);
    let selected = '';
    if (active && rect && rect.bottom > marker) {
      if (c > 0.5) selected = '#contact';
      else if (r > 0.58) selected = '#skills';
      else if (q > 0.58) selected = '#work';
      else if (p > 0.64) selected = '#about';
    } else {
      for (const section of normalSections) {
        if (active && story.contains(section)) continue;
        const bounds = section.getBoundingClientRect();
        if (bounds.top <= marker && bounds.bottom > 0) selected = '#' + section.id;
      }
      if (active && !selected && rect && rect.bottom > 0)
        selected = contact ? '#contact' : skills ? '#skills' : '#work';
    }
    for (const link of navLinks) {
      const current = link.hash === selected;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function applyHero(p) {
    const exit = range(p, 0.07, 0.74),
      copy = range(p, 0.035, 0.57),
      kicker = range(p, 0.015, 0.37);
    const reveal = range(p, 0.18, 0.86),
      content = range(p, 0.32, 0.78),
      detail = range(p, 0.52, 0.92);
    set('--intro-exit', exit);
    set('--copy-out', copy);
    set('--left-fade', 1 - range(p, 0.36, 0.57));
    set('--kicker-out', kicker);
    set('--kicker-fade', 1 - range(p, 0.18, 0.38));
    set('--hero-fade', 1 - range(p, 0.53, 0.86));
    set('--hero-decoration', 1 - 0.12 * range(p, 0.24, 0.88));
    set('--about-clip', ((1 - reveal) * 100).toFixed(3) + '%');
    set('--about-in', reveal);
    set('--about-content', content);
    set('--about-detail', detail);
    set('--about-line-1', range(p, 0.37, 0.73));
    set('--about-line-2', range(p, 0.44, 0.81));
    set('--about-line-3', range(p, 0.51, 0.89));
    set('--about-label', range(p, 0.47, 0.76));
    set('--about-p-one', range(p, 0.5, 0.84));
    set('--about-p-two', range(p, 0.57, 0.92));
    set('--about-link', range(p, 0.65, 0.97));
    set('--about-ticker', range(p, 0.72, 0.98));
    const started = p > 0.015;
    const deleted = Math.min(
      letters.length,
      Math.floor(clamp((p - 0.015) / 0.39) * letters.length + 0.01),
    );
    const remaining = letters.length - deleted;
    if (started) story.classList.add('has-scrolled');
    name.classList.toggle('is-backspacing', story.classList.contains('has-scrolled'));
    letters.forEach((letter, i) => {
      letter.classList.toggle('is-erased', i >= remaining);
      letter.classList.toggle('is-current', started && i === remaining - 1);
    });
  }
  function applyJourney(q) {
    set('--about-out', range(q, 0.015, 0.57));
    set('--about-out-fade', 1 - range(q, 0.35, 0.59));
    set('--ticker-exit', range(q, 0.015, 0.53));
    set('--ticker-exit-fade', 1 - range(q, 0.19, 0.53));
    about.dispatchEvent(new CustomEvent('about-scroll-exit', { detail: q }));
    set('--journey-in', range(q, 0.18, 0.86));
    set('--journey-title', range(q, 0.33, 0.75));
    set('--journey-columns', range(q, 0.43, 0.81));
    set('--journey-first', range(q, 0.47, 0.85));
    set('--journey-second', range(q, 0.55, 0.94));
    set('--journey-work-first', range(q, 0.5, 0.88));
    set('--journey-work-second', range(q, 0.58, 0.97));
  }
  function applySkills(r) {
    if (!skills) return;
    set('--journey-exit', range(r, 0.035, 0.63));
    set('--journey-exit-fade', 1 - range(r, 0.3, 0.62));
    set('--journey-heading-exit', range(r, 0.045, 0.4));
    set('--journey-heading-fade', 1 - range(r, 0.17, 0.42));
    set('--skills-in', range(r, 0.07, 0.7));
    set('--skills-darkness', 0);
    set('--skills-title', range(r, 0.22, 0.6));
    set('--skills-first', range(r, 0.4, 0.77));
    set('--skills-second', range(r, 0.49, 0.87));
    set('--skills-third', range(r, 0.58, 0.96));
  }
  function applyContact(c) {
    if (!contact) return;
    set('--swarm-contact-progress', c);
    contact.dispatchEvent(new CustomEvent('contact-swarm-progress', { detail: c }));
  }
  function frame() {
    queued = false;
    if (!active) {
      syncNavigation();
      return;
    }
    const rect = story.getBoundingClientRect();
    const travel = Math.max(1, story.offsetHeight - stage.offsetHeight);
    const scaled = clamp(-rect.top / travel) * chapters,
      p = clamp(scaled),
      q = clamp(scaled - 1),
      r = clamp(scaled - 2),
      c = clamp(scaled - 3);
    document.documentElement.classList.toggle(
      'intro-frame-active',
      rect.bottom >= innerHeight * 0.9,
    );
    document.documentElement.classList.toggle('intro-light-frame', p > 0.78);
    document.documentElement.classList.remove('intro-skills-frame');
    if (scaled !== previous) {
      previous = scaled;
      applyHero(p);
      applyJourney(q);
      applySkills(r);
      applyContact(c);
      const aboutReady = p > 0.85 && q < 0.4,
        journeyReady = q > 0.85 && r < 0.25,
        skillsReady = r > 0.6 && c < 0.035,
        contactReady = c > 0.94;
      about.classList.toggle('is-ready', aboutReady);
      journey.classList.toggle('is-ready', journeyReady);
      hero.inert = p > 0.53;
      about.inert = !aboutReady;
      journey.inert = !journeyReady;
      if (skills) {
        skills.classList.toggle('is-ready', skillsReady);
        skills.inert = !skillsReady;
        if (r < 0.3 || c > 0.45) skills.setAttribute('aria-hidden', 'true');
        else skills.removeAttribute('aria-hidden');
      }
      if (contact) {
        contact.classList.toggle('is-ready', contactReady);
        contact.inert = !contactReady;
        if (c < 0.48) contact.setAttribute('aria-hidden', 'true');
        else contact.removeAttribute('aria-hidden');
      }
      if (p >= 0.99) hero.setAttribute('aria-hidden', 'true');
      else hero.removeAttribute('aria-hidden');
      if (p < 0.25 || q > 0.93) about.setAttribute('aria-hidden', 'true');
      else about.removeAttribute('aria-hidden');
      if (q < 0.28 || r > 0.65) journey.setAttribute('aria-hidden', 'true');
      else journey.removeAttribute('aria-hidden');
    }
    syncNavigation(p, q, r, c, rect);
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(frame);
    }
  }
  function configure() {
    active = media.matches;
    story.classList.toggle('is-pinned', active);
    document.documentElement.classList.toggle('intro-full-story', active && !!contact);
    previous = -1;
    if (!active) {
      document.documentElement.classList.remove(
        'intro-frame-active',
        'intro-light-frame',
        'intro-skills-frame',
      );
      story.removeAttribute('style');
      story.classList.remove('has-scrolled');
      name.classList.remove('is-backspacing');
      about.dispatchEvent(new CustomEvent('about-scroll-exit', { detail: 0 }));
      letters.forEach((l) => l.classList.remove('is-erased', 'is-current'));
      for (const section of [hero, about, journey, skills, contact].filter(Boolean)) {
        section.inert = false;
        section.removeAttribute('aria-hidden');
        section.classList.remove('is-ready');
      }
      syncNavigation();
    } else schedule();
  }
  function scrollToIntro(hash, smooth = true) {
    if (
      !active ||
      ![
        '#home',
        '#about',
        '#work',
        ...(skills ? ['#skills'] : []),
        ...(contact ? ['#contact'] : []),
      ].includes(hash)
    )
      return false;
    const y = story.getBoundingClientRect().top + window.scrollY;
    const end = story.offsetHeight - stage.offsetHeight;
    const fraction =
      hash === '#about'
        ? 1 / chapters
        : hash === '#work'
          ? 2 / chapters
          : hash === '#skills'
            ? 3 / chapters
            : hash === '#contact'
              ? 1
              : 0;
    window.scrollTo({
      top: Math.max(0, y + end * fraction),
      behavior: smooth ? 'smooth' : 'instant',
    });
    return true;
  }
  document
    .querySelectorAll(
      'a[href="#home"],a[href="#about"],a[href="#work"],a[href="#skills"],a[href="#contact"]',
    )
    .forEach((a) =>
      a.addEventListener('click', (e) => {
        if (!active || (!skills && a.hash === '#skills') || (!contact && a.hash === '#contact'))
          return;
        e.preventDefault();
        try {
          if (location.hash !== a.hash) history.pushState(null, '', a.hash);
        } catch {}
        scrollToIntro(a.hash);
      }),
    );
  window.addEventListener('hashchange', () => scrollToIntro(location.hash, false));
  window.addEventListener('popstate', () => scrollToIntro(location.hash, false));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      previous = -1;
      schedule();
    },
    { passive: true },
  );
  media.addEventListener('change', configure);
  configure();
  if (active && ['#about', '#work', '#skills', '#contact'].includes(location.hash))
    requestAnimationFrame(() => scrollToIntro(location.hash, false));
})();
