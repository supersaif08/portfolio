(() => {
  const about = document.querySelector('.intro-story .about');
  if (!about) return;
  const story = about.closest('.intro-story');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const track = about.querySelector('.ticker-track');
  const tickerCopy = track?.querySelector('.ticker-copy');
  // Each copy includes its own trailing gap; equal widths make the loop pixel-perfect.
  function sizeTicker() {
    if (!tickerCopy) return;
    const width = tickerCopy.getBoundingClientRect().width;
    if (width > 0) track.style.setProperty('--ticker-duration', (width / 48).toFixed(3) + 's');
  }
  if (tickerCopy) {
    sizeTicker();
    if ('ResizeObserver' in window) new ResizeObserver(sizeTicker).observe(tickerCopy);
    else addEventListener('resize', sizeTicker, { passive: true });
    if (document.fonts) document.fonts.ready.then(sizeTicker);
  }
  if (reduced.matches) return;
  const headingElements = [...about.querySelectorAll('.about-word')];
  const terminalElements = [
    ...about.querySelectorAll('.about-copy > .tiny-label,.about-copy > p,.about-copy > .text-link'),
  ];
  const link = about.querySelector('.about-copy>.text-link');
  if (!headingElements.length || !terminalElements.length) return;
  let generation = 0,
    state = 'idle';
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function prepare(element, kind) {
    const text = element.textContent.replace(/\s+/g, ' ').trim();
    const fragment = document.createDocumentFragment();
    const accessible = document.createElement('span');
    accessible.className = 'typing-sr';
    accessible.textContent = text;
    fragment.append(accessible);
    const chars = Array.from(text, (ch) => {
      const span = document.createElement('span');
      span.className = 'typed-char ' + kind;
      span.textContent = ch;
      span.setAttribute('aria-hidden', 'true');
      fragment.append(span);
      return span;
    });
    element.replaceChildren(fragment);
    return { element, chars };
  }
  about.classList.add('about-typing');
  const heading = headingElements.map((el) => prepare(el, 'heading-char'));
  const terminal = terminalElements.map((el) => prepare(el, 'terminal-char'));
  const all = [...heading, ...terminal];
  const measure = document.createElement('canvas').getContext('2d');
  function positionHeadingCarets() {
    if (!measure) return;
    for (const record of heading) {
      const first = record.chars[0];
      if (!first) continue;
      const font = getComputedStyle(first),
        size = parseFloat(font.fontSize);
      measure.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
      measure.textAlign = 'left';
      measure.textBaseline = 'alphabetic';
      for (const ch of record.chars) {
        const m = measure.measureText(ch.textContent);
        ch.style.setProperty(
          '--about-caret-left',
          ((m.actualBoundingBoxRight || m.width) + size * 0.04).toFixed(2) + 'px',
        );
      }
    }
  }
  positionHeadingCarets();
  addEventListener('resize', positionHeadingCarets, { passive: true });
  if (document.fonts) document.fonts.ready.then(positionHeadingCarets);
  function reset() {
    generation++;
    state = 'idle';
    for (const record of all)
      for (const ch of record.chars) ch.classList.remove('is-typed', 'is-type-cursor');
    link?.setAttribute('tabindex', '-1');
  }
  function revealAll() {
    generation++;
    state = 'done';
    for (const record of all)
      for (const ch of record.chars) {
        ch.classList.add('is-typed');
        ch.classList.remove('is-type-cursor');
      }
    link?.removeAttribute('tabindex');
  }
  async function typeSequence(records, speed, pause, token, keepCursor) {
    let cursor = null;
    for (let i = 0; i < records.length; i++) {
      if (token !== generation) return;
      for (const ch of records[i].chars) {
        if (token !== generation) return;
        cursor?.classList.remove('is-type-cursor');
        ch.classList.add('is-typed', 'is-type-cursor');
        cursor = ch;
        await sleep(speed);
      }
      if (i < records.length - 1) {
        await sleep(pause);
        if (token !== generation) return;
      }
    }
    if (!keepCursor) {
      await sleep(500);
      if (token === generation) cursor?.classList.remove('is-type-cursor');
    }
  }
  async function start() {
    if (state !== 'idle' || reduced.matches) return;
    state = 'running';
    const token = ++generation;
    const title = typeSequence(heading, 72, 200, token, false);
    const details = (async () => {
      await sleep(400);
      if (token === generation) await typeSequence(terminal, 12, 1400, token, true);
    })();
    await Promise.all([title, details]);
    if (token === generation) {
      state = 'done';
      link?.removeAttribute('tabindex');
    }
  }
  // Exact reverse of the entrance typewriter; characters never disappear out of order.
  let exitActive = false,
    exitOrder = [];
  const groups = [
    heading.flatMap((record) => record.chars),
    terminal.flatMap((record) => record.chars),
  ];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function reverseType(q) {
    if (reduced.matches) return;
    if (q <= 0) {
      if (exitActive) {
        exitActive = false;
        exitOrder = [];
        about.classList.remove('is-backspacing', 'is-text-erased');
        revealAll();
      }
      return;
    }
    if (!exitActive) {
      exitActive = true;
      if (state === 'idle')
        for (const record of all) for (const ch of record.chars) ch.classList.add('is-typed');
      generation++;
      state = 'scrolling';
      for (const record of all)
        for (const ch of record.chars) ch.classList.remove('is-type-cursor');
      exitOrder = groups.map((chars) => chars.filter((ch) => ch.classList.contains('is-typed')));
      link?.setAttribute('tabindex', '-1');
      about.classList.add('is-backspacing');
    }
    exitOrder.forEach((chars, index) => {
      const from = index === 0 ? 0.015 : 0.025,
        to = index === 0 ? 0.47 : 0.56;
      const remaining = Math.ceil((1 - clamp((q - from) / (to - from))) * chars.length);
      chars.forEach((ch, i) => {
        ch.classList.toggle('is-typed', i < remaining);
        ch.classList.toggle('is-type-cursor', i === remaining - 1 && remaining > 0);
      });
    });
    const linkVisible = terminal[terminal.length - 1].chars.some((ch) =>
      ch.classList.contains('is-typed'),
    );
    about.classList.toggle('is-text-erased', !linkVisible);
  }
  about.addEventListener('about-scroll-exit', (event) => reverseType(event.detail));
  reset();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (reduced.matches) {
            revealAll();
            return;
          }
          const visible =
            entry.intersectionRect.height /
            Math.max(1, Math.min(innerHeight, entry.boundingClientRect.height));
          if (visible >= 0.38) start();
          else if (
            visible < 0.02 &&
            story.classList.contains('is-pinned') &&
            story.getBoundingClientRect().top >= -20 &&
            state !== 'idle'
          )
            reset();
        }
      },
      { threshold: [0, 0.15, 0.3, 0.38, 0.45, 0.65, 0.9] },
    );
    observer.observe(about);
  } else start();
  reduced.addEventListener('change', () => {
    if (reduced.matches) revealAll();
  });
})();
