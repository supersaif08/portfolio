(() => {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-set-theme]')];
  const choices = ['original', 'paperred'];
  const meta = document.querySelector('meta[name="theme-color"]');
  const colours = { original: '#df4d20', paperred: '#f2eee4' };
  function setTheme(theme) {
    if (!choices.includes(theme)) return;
    root.dataset.theme = theme;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === theme)));
    if (meta) meta.setAttribute('content', colours[theme]);
    try {
      localStorage.setItem('saif-portfolio-theme-v2', theme);
    } catch {}
    document.dispatchEvent(new CustomEvent('portfolio-themechange', { detail: theme }));
  }
  buttons.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.setTheme)));
  setTheme(choices.includes(root.dataset.theme) ? root.dataset.theme : 'original');
})();
