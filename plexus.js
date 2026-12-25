(() => {
  const canvas = document.querySelector('[data-plexus]');
  const hero = canvas?.closest('.hero');
  if (!canvas || !hero) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0,
    h = 0,
    dpr = 1,
    nodes = [],
    pointer = { x: 0, y: 0, active: false },
    frame = 0,
    visible = true;
  let density = 1.1,
    speed = 1.4,
    clock = 0,
    lastTime = null;
  let seed = 73;
  let lineRGB = [255, 255, 255],
    lineStrength = 1.95;
  const lightThemes = {
    paperred: [98, 91, 83],
    porcelain: [113, 134, 164],
    glacier: [113, 134, 164],
  };
  function updateThemeColour() {
    const selected = lightThemes[document.documentElement.dataset.theme];
    lineRGB = selected || [255, 255, 255];
    lineStrength = selected ? 1.1 : 1.95;
  }
  updateThemeColour();
  document.addEventListener('portfolio-themechange', () => {
    updateThemeColour();
    draw();
    wake();
  });
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function resize() {
    const r = hero.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(68, Math.max(28, Math.round((w * h) / 21500))) * density);
    seed = 73;
    nodes = [];
    const cols = Math.ceil(Math.sqrt((count * w) / h));
    const rows = Math.ceil(count / cols);
    for (let k = 0; k < count; k++) {
      const col = k % cols,
        row = Math.floor(k / cols);
      const ax = ((col + 0.16 + random() * 0.68) * w) / cols;
      const ay = ((row + 0.12 + random() * 0.76) * h) / rows;
      nodes.push({
        ax,
        ay,
        x: ax,
        y: ay,
        r: 1.05 + random() * 1.1,
        phase: k * 2.399963,
        amp: 12 + (k % 5) * 3,
        period: 18 + (k % 7) * 2,
      });
    }
    draw();
    wake();
  }
  function ink(x, y) {
    // Keep lines over the lower-left headline area intentionally faint.
    return x < w * 0.34 && y > h * 0.3 ? 0.5 : 1;
  }
  function line(a, b, opacity) {
    ctx.strokeStyle =
      'rgba(' + lineRGB.join(',') + ',' + Math.min(0.85, opacity * lineStrength).toFixed(3) + ')';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function tick(time) {
    frame = 0;
    if (lastTime !== null) clock += Math.min(50, Math.max(0, time - lastTime)) * speed;
    lastTime = time;
    for (const n of nodes) {
      const t = (clock * 0.001 * 2 * Math.PI) / n.period + n.phase;
      let tx = n.ax + n.amp * Math.sin(t),
        ty = n.ay + n.amp * 0.78 * Math.cos(t + n.phase * 0.5);
      if (pointer.active && !reduced.matches) {
        const dx = tx - pointer.x,
          dy = ty - pointer.y,
          dist = Math.hypot(dx, dy);
        if (dist < 155 && dist > 1) {
          const strength = 28 * Math.pow(1 - dist / 155, 1.35);
          tx += (dx / dist) * strength;
          ty += (dy / dist) * strength;
        }
      }
      n.x += (tx - n.x) * 0.13;
      n.y += (ty - n.y) * 0.13;
    }
    draw();
    if (!reduced.matches && visible) frame = requestAnimationFrame(tick);
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const distance = Math.min(158, Math.max(110, w * 0.104));
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const near = [];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j],
          dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < distance) near.push({ b, dist });
      }
      near.sort((p, q) => p.dist - q.dist);
      near.slice(0, 3).forEach(({ b, dist }) => {
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const closeness = pointer.active
          ? Math.max(0, 1 - Math.hypot(mid.x - pointer.x, mid.y - pointer.y) / 175)
          : 0;
        line(a, b, (0.12 + 0.22 * (1 - dist / distance) + 0.12 * closeness) * ink(mid.x, mid.y));
      });
      const nearMouse = pointer.active
        ? Math.max(0, 1 - Math.hypot(a.x - pointer.x, a.y - pointer.y) / 150)
        : 0;
      ctx.fillStyle =
        'rgba(' +
        lineRGB.join(',') +
        ',' +
        ((0.3 + 0.32 * nearMouse) * ink(a.x, a.y)).toFixed(3) +
        ')';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + nearMouse * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pointer.active && !reduced.matches) {
      const nearest = nodes
        .map((n) => ({ n, d: Math.hypot(n.x - pointer.x, n.y - pointer.y) }))
        .filter((v) => v.d < 142)
        .sort((a, b) => a.d - b.d)
        .slice(0, 4);
      for (const { n, d } of nearest) line(pointer, n, 0.3 * (1 - d / 142) * ink(n.x, n.y));
      if (nearest.length) {
        ctx.fillStyle = 'rgba(' + lineRGB.join(',') + ',.34)';
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  function wake() {
    if (!frame && visible && !reduced.matches) frame = requestAnimationFrame(tick);
  }
  const pointerSurface = hero.closest('.intro-stage') || hero;
  pointerSurface.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || reduced.matches) return;
      const r = hero.getBoundingClientRect();
      pointer.x = event.clientX - r.left;
      pointer.y = event.clientY - r.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= r.width && pointer.y >= 0 && pointer.y <= r.height;
      wake();
    },
    { passive: true },
  );
  pointerSurface.addEventListener('pointerleave', () => {
    pointer.active = false;
    wake();
  });
  reduced.addEventListener('change', () => {
    pointer.active = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    nodes.forEach((n) => {
      n.x = n.ax;
      n.y = n.ay;
    });
    draw();
    wake();
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else addEventListener('resize', resize, { passive: true });
  if ('IntersectionObserver' in window)
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (!visible) {
          pointer.active = false;
          if (frame) cancelAnimationFrame(frame);
          frame = 0;
        } else {
          wake();
        }
      },
      { threshold: 0.01 },
    ).observe(hero);
  resize();
})();
