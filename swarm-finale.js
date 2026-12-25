(() => {
  const contact = document.querySelector('.contact-swarm'),
    story = contact?.closest('.intro-story'),
    stage = story?.querySelector('.intro-stage'),
    skills = story?.querySelector('.skills');
  if (!contact || !stage || !skills) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'swarm-overlay';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const q = (selector, root = contact) => root.querySelector(selector);
  const rows = [...skills.querySelectorAll('.skill')],
    heading = q('.skills-heading', skills),
    skillsMeta = q('.section-meta', skills);
  const meta = q('.section-meta'),
    intro = q('.contact-main p'),
    title = q('.contact-main h2'),
    button = q('.contact-button'),
    footer = q('.contact-footer');
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (x) => x * x * (3 - 2 * x);
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const range = (p, a, b) => ease(span(p, a, b));
  const typed = (el) => {
    const label = el.innerText.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', label);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) textNodes.push(n);
    const chars = [];
    for (const n of textNodes) {
      const frag = document.createDocumentFragment();
      for (const ch of Array.from(n.nodeValue)) {
        const s = document.createElement('span');
        s.className = 'swarm-char';
        s.textContent = ch;
        s.setAttribute('aria-hidden', 'true');
        chars.push(s);
        frag.append(s);
      }
      n.replaceWith(frag);
    }
    return chars;
  };
  const kickerChars = typed(intro),
    titleChars = typed(title),
    buttonChars = typed(button);
  contact.classList.add('swarm-typing');
  let progress = 0,
    targetProgress = 0,
    w = 1,
    h = 1,
    dpr = 1,
    raf = 0,
    finishedAt = 0,
    lastMouseAt = 0,
    mouse = null,
    mouseAnchor = null,
    lastFrame = 0;
  const removal = [
    { el: rows[2], from: 0.055, to: 0.18, key: '--swarm-row-3-keep', color: '#11a28b' },
    { el: rows[1], from: 0.105, to: 0.25, key: '--swarm-row-2-keep', color: '#6659dc' },
    { el: rows[0], from: 0.17, to: 0.31, key: '--swarm-row-1-keep', color: '#11a28b' },
    { el: heading, from: 0.235, to: 0.39, key: '--swarm-heading-keep', color: '#1678d0' },
    { el: skillsMeta, from: 0.325, to: 0.46, key: '--swarm-meta-keep', color: '#d98b14' },
  ];
  const agents = [
    { name: 'Layout', color: '#11a28b', x: 0, y: 0, ready: false },
    { name: 'Type', color: '#1678d0', x: 0, y: 0, ready: false },
    { name: 'Guides', color: '#d98b14', x: 0, y: 0, ready: false },
    { name: 'Links', color: '#6659dc', x: 0, y: 0, ready: false },
  ];
  function active() {
    return story.classList.contains('is-pinned') && !reduced.matches;
  }
  function set(name, n) {
    story.style.setProperty(name, n.toFixed(4));
  }
  function write(chars, amount, caret) {
    const count = Math.floor(clamp(amount) * chars.length + 0.0001);
    chars.forEach((ch, i) => {
      ch.classList.toggle('is-built', i < count);
      ch.classList.toggle(
        'swarm-caret',
        caret && count > 0 && count < chars.length && i === count - 1,
      );
    });
  }
  function renderProgress(p) {
    const prev = progress;
    progress = clamp(p);
    if (!active()) {
      for (const item of removal) set(item.key, 1);
      [kickerChars, titleChars, buttonChars].forEach((c) => write(c, 1, false));
      clear();
      return;
    }
    for (const item of removal) set(item.key, 1 - range(progress, item.from + 0.045, item.to));
    set('--swarm-meta-border', range(progress, 0.46, 0.57));
    set('--swarm-meta-text', range(progress, 0.5, 0.6));
    write(kickerChars, span(progress, 0.51, 0.61), true);
    write(titleChars, span(progress, 0.59, 0.82), true);
    set('--swarm-button-visible', range(progress, 0.77, 0.81));
    set('--swarm-button-draw', range(progress, 0.79, 0.89));
    write(buttonChars, span(progress, 0.83, 0.93), true);
    set('--swarm-footer-border', range(progress, 0.84, 0.94));
    set('--swarm-footer-text', range(progress, 0.9, 0.99));
    if (progress >= 0.999 && prev < 0.999) finishedAt = performance.now();
    if (progress < 0.99) finishedAt = 0;
    if (progress < 0.003) {
      agents.forEach((a) => (a.ready = false));
      flock = [];
      mouseAnchor = null;
      clear();
      return;
    }
  }
  function update(p) {
    targetProgress = clamp(p);
    if (!active()) {
      renderProgress(1);
      progress = targetProgress;
      return;
    }
    if (targetProgress < 0.003 && progress < 0.003) {
      renderProgress(0);
      return;
    }
    wake();
  }
  function clear() {
    ctx.clearRect(0, 0, w, h);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastFrame = 0;
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    w = Math.max(1, stage.clientWidth);
    h = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    agents.forEach((a) => (a.ready = false));
    wake();
  }
  function box(el) {
    const r = el.getBoundingClientRect(),
      s = stage.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  }
  function pt(el, x = 0.5, y = 0.5, ox = 0, oy = 0) {
    const b = box(el);
    return { x: b.x + b.w * x + ox, y: b.y + b.h * y + oy };
  }
  function uv(x, y) {
    return { x: w * x, y: h * y };
  }
  function caret(chars) {
    const visible = chars.filter((c) => c.classList.contains('is-built'));
    const letter = visible[visible.length - 1] || chars[0];
    return pt(letter, visible.length ? 1 : 0, 0.75, 4, 0);
  }
  function path(keys, p) {
    if (p <= keys[0][0]) return keys[0][1]();
    for (let i = 1; i < keys.length; i++) {
      if (p <= keys[i][0]) {
        const [a, from] = keys[i - 1],
          [b, to] = keys[i],
          f = from(),
          t = to(),
          u = range(p, a, b);
        return { x: lerp(f.x, t.x, u), y: lerp(f.y, t.y, u) };
      }
    }
    return keys[keys.length - 1][1]();
  }
  function target(index, p) {
    const hub = (x, y) => () => uv(x, y),
      a =
        (el, x, y, ox = 0, oy = 0) =>
        () =>
          pt(el, x, y, ox, oy);
    if (index === 1 && p >= 0.51 && p < 0.59) return caret(kickerChars);
    if (index === 1 && p >= 0.59 && p < 0.83) return caret(titleChars);
    if (index === 3 && p >= 0.84 && p < 0.93) return caret(buttonChars);
    if (index === 0)
      return path(
        [
          [0, hub(1.05, 0.82)],
          [0.065, a(rows[2], 1, 0, -5, 0)],
          [0.13, a(rows[2], 0, 1, 5, -4)],
          [0.17, a(rows[0], 1, 0, -8, 0)],
          [0.285, a(rows[0], 0, 1, 8, -3)],
          [0.43, hub(0.58, 0.45)],
          [0.64, hub(0.66, 0.68)],
          [0.79, a(button, 0, 0, -3, -3)],
          [0.89, a(button, 1, 1, 2, 2)],
          [0.96, hub(0.68, 0.73)],
        ],
        p,
      );
    if (index === 1)
      return path(
        [
          [0, hub(-0.04, 0.3)],
          [0.17, a(heading, 0, 0, 4, 0)],
          [0.3, a(heading, 1, 1, -4, -5)],
          [0.39, a(heading, 0, 0, 4, 0)],
          [0.46, hub(0.42, 0.39)],
          [0.51, a(intro, 0, 0.6)],
          [0.83, a(title, 1, 0.85)],
          [0.95, hub(0.36, 0.73)],
        ],
        p,
      );
    if (index === 2)
      return path(
        [
          [0, hub(0.91, -0.05)],
          [0.3, a(skillsMeta, 1, 0, -3, 0)],
          [0.42, a(skillsMeta, 0, 0, 4, 1)],
          [0.46, a(meta, 0, 0)],
          [0.57, a(meta, 1, 0)],
          [0.7, hub(0.84, 0.47)],
          [0.84, a(footer, 0, 0)],
          [0.94, a(footer, 1, 0)],
          [0.97, hub(0.79, 0.76)],
        ],
        p,
      );
    return path(
      [
        [0, hub(1.06, 0.48)],
        [0.1, a(rows[1], 1, 0, -4, 0)],
        [0.21, a(rows[1], 0, 1, 5, -5)],
        [0.35, hub(0.65, 0.4)],
        [0.66, hub(0.37, 0.67)],
        [0.8, a(button, 0, 0.55)],
        [0.93, a(button, 1, 0.55)],
        [0.97, hub(0.45, 0.77)],
      ],
      p,
    );
  }
  function strokeBox(el, color, alpha, amount = 1) {
    if (alpha <= 0.001) return;
    const b = box(el),
      x = b.x - 4,
      y = b.y - 4,
      ww = b.w + 8,
      hh = b.h + 8;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.2;
    if (amount >= 0.999) {
      ctx.strokeRect(x, y, ww, hh);
      for (const [xx, yy] of [
        [x, y],
        [x + ww, y],
        [x, y + hh],
        [x + ww, y + hh],
      ]) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(xx - 3, yy - 3, 6, 6);
        ctx.strokeRect(xx - 3, yy - 3, 6, 6);
      }
    } else {
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(x, y, ww * amount, hh);
      ctx.setLineDash([]);
      ctx.font = '600 10px system-ui';
      ctx.textAlign = 'center';
      const text = Math.round(b.w * amount) + ' × ' + Math.round(b.h);
      const tw = ctx.measureText(text).width + 12,
        tx = x + (ww * amount) / 2,
        ty = y + hh + 6;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(tx - tw / 2, ty, tw, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(text, tx, ty + 12);
    }
    ctx.restore();
  }
  function guideline(el, amount, color) {
    const b = box(el);
    if (amount <= 0 || amount >= 1) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + b.w * amount, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  function cursor(agent, index, alpha) {
    const { x, y, color, name } = agent;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#0004';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(5, 13);
    ctx.lineTo(9, 20);
    ctx.lineTo(13, 18);
    ctx.lineTo(9, 11);
    ctx.lineTo(17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    const action =
      progress < 0.45
        ? 'Delete'
        : progress < 0.94
          ? ['Draw', 'Type', 'Guide', 'Build'][index]
          : 'Ready';
    const text = name + ' · ' + action;
    ctx.font = '600 10px system-ui';
    const width = ctx.measureText(text).width + 12;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(13, 16, width, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(text, 19, 28);
    ctx.restore();
  }
  // A separate unlabeled flock takes over once construction completes.
  const flockPalette = [
    '#16c7e5',
    '#b24af5',
    '#f84e9a',
    '#ff762d',
    '#1dcf92',
    '#ffc62e',
    '#3489ff',
    '#ef454b',
  ];
  let flock = [],
    seed = 937,
    ctaVisibility = 1;
  const flockCount = 20,
    flockSpeed = 2.5;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function spawnBird(i) {
    const a = flock.length ? flock[i % flock.length] : agents[i % agents.length],
      angle = random() * Math.PI * 2,
      r = 10 + random() * 38,
      speed = 100 + random() * 170;
    return {
      x: a.x + Math.cos(angle) * r,
      y: a.y + Math.sin(angle) * r,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      color: flockPalette[i % flockPalette.length],
      size: 1.06 + random() * 0.24,
    };
  }
  function seedFlock() {
    seed = 937;
    flock = [];
    for (let i = 0; i < flockCount; i++) flock.push(spawnBird(i));
  }
  function drawFlock(now, dt, alpha) {
    if (!flock.length) seedFlock();
    const desired = mouse || uv(0.5, 0.67);
    if (!mouseAnchor) mouseAnchor = { ...desired };
    const easeMouse = 1 - Math.exp(-dt / (33 / flockSpeed));
    mouseAnchor.x = lerp(mouseAnchor.x, desired.x, easeMouse);
    mouseAnchor.y = lerp(mouseAnchor.y, desired.y, easeMouse);
    const secs = Math.min(0.034, dt / 1000);
    const target = mouseAnchor,
      forces = [];
    for (let i = 0; i < flock.length; i++) {
      const b = flock[i];
      let cx = 0,
        cy = 0,
        avx = 0,
        avy = 0,
        sx = 0,
        sy = 0,
        count = 0;
      for (let j = 0; j < flock.length; j++) {
        if (i === j) continue;
        const other = flock[j],
          dx = other.x - b.x,
          dy = other.y - b.y,
          d = Math.hypot(dx, dy);
        if (d < 165) {
          cx += other.x;
          cy += other.y;
          avx += other.vx;
          avy += other.vy;
          count++;
        }
        if (d > 0 && d < 34) {
          const push = (1 - d / 34) * 790;
          sx -= (dx / d) * push;
          sy -= (dy / d) * push;
        }
      }
      const dx = target.x - b.x,
        dy = target.y - b.y,
        dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist,
        uy = dy / dist;
      const cruise = Math.min(
        750 * flockSpeed,
        Math.max(135 * flockSpeed, dist * 2.15 * flockSpeed),
      );
      let fx = (ux * cruise - b.vx) * 2.85 * Math.sqrt(flockSpeed) + sx,
        fy = (uy * cruise - b.vy) * 2.85 * Math.sqrt(flockSpeed) + sy;
      if (count) {
        fx += (cx / count - b.x) * 1.12 + (avx / count - b.vx) * 0.78;
        fy += (cy / count - b.y) * 1.12 + (avy / count - b.vy) * 0.78;
      }
      const near = Math.max(0, 1 - dist / 175);
      fx += -uy * 190 * near;
      fy += ux * 190 * near;
      if (dist < 54) {
        const avoid = (1 - dist / 54) * 620;
        fx -= ux * avoid;
        fy -= uy * avoid;
      }
      const wobble = Math.sin(now * 0.0017 + i * 1.91) * 23;
      fx += -uy * wobble;
      fy += ux * wobble;
      const margin = 42;
      if (b.x < margin) fx += (margin - b.x) * 13;
      if (b.x > w - margin) fx -= (b.x - (w - margin)) * 13;
      if (b.y < margin) fy += (margin - b.y) * 13;
      if (b.y > h - margin) fy -= (b.y - (h - margin)) * 13;
      forces.push({ fx, fy });
    }
    for (let i = 0; i < flock.length; i++) {
      const b = flock[i],
        f = forces[i];
      b.vx += f.fx * secs;
      b.vy += f.fy * secs;
      const speed = Math.hypot(b.vx, b.vy) || 1,
        max = (690 + (i % 5) * 18) * flockSpeed,
        min = 47 * flockSpeed;
      if (speed > max) {
        b.vx *= max / speed;
        b.vy *= max / speed;
      } else if (speed < min) {
        b.vx *= min / speed;
        b.vy *= min / speed;
      }
      b.x += b.vx * secs;
      b.y += b.vy * secs;
      if (b.x < 10 || b.x > w - 10) {
        b.x = Math.min(w - 10, Math.max(10, b.x));
        b.vx *= -0.65;
      }
      if (b.y < 10 || b.y > h - 10) {
        b.y = Math.min(h - 10, Math.max(10, b.y));
        b.vy *= -0.65;
      }
      const angle = Math.atan2(b.vy, b.vx),
        turn = Math.atan2(Math.sin(angle - b.angle), Math.cos(angle - b.angle));
      b.angle += turn * (1 - Math.exp(-dt / 69));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.scale(b.size, b.size);
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.7;
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#0003';
      ctx.shadowBlur = 2;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4.5, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  function draw(now) {
    raf = 0;
    if (!active()) {
      clear();
      return;
    }
    const dt = lastFrame ? Math.min(42, Math.max(1, now - lastFrame)) : 16;
    lastFrame = now;
    const delta = targetProgress - progress;
    if (Math.abs(delta) > 0.0005) {
      const step = Math.min(
        Math.abs(delta),
        dt * 0.00155,
        Math.max(0.0005, Math.abs(delta) * (1 - Math.exp(-dt / 105))),
      );
      renderProgress(progress + Math.sign(delta) * step);
    } else if (progress !== targetProgress) renderProgress(targetProgress);
    const progressing = Math.abs(targetProgress - progress) > 0.0005;
    if (progress < 0.003) {
      if (progressing) wake();
      else clear();
      return;
    }
    ctx.clearRect(0, 0, w, h);
    let alpha = range(progress, 0.006, 0.048),
      settling = false;
    if (progress >= 0.999) {
      const age = now - Math.max(finishedAt, lastMouseAt);
      alpha = mouse ? 1 : Math.max(0, 1 - Math.max(0, age - 450) / 950);
      if (alpha <= 0) {
        lastFrame = 0;
        return;
      }
      const hover = button.matches(':hover') || button.matches(':focus-visible');
      ctaVisibility = lerp(ctaVisibility, hover ? 0 : 1, 1 - Math.exp(-dt / (hover ? 90 : 150)));
      if (ctaVisibility < 0.005) ctaVisibility = 0;
      if (ctaVisibility > 0.995) ctaVisibility = 1;
      drawFlock(now, dt, alpha * ctaVisibility);
      wake();
      return;
    }
    if (flock.length) {
      flock = [];
      mouseAnchor = null;
      ctaVisibility = 1;
    }
    for (const item of removal) {
      const a =
        range(progress, item.from - 0.025, item.from + 0.018) *
        (1 - range(progress, item.to - 0.025, item.to));
      if (a > 0) strokeBox(item.el, item.color, a * 0.9);
    }
    const build = span(progress, 0.79, 0.89);
    if (build > 0 && build < 1) strokeBox(button, agents[0].color, 0.95, build);
    guideline(meta, span(progress, 0.46, 0.57), agents[2].color);
    guideline(footer, span(progress, 0.84, 0.94), agents[2].color);
    agents.forEach((agent, index) => {
      let t = target(index, progress);
      if (!agent.ready) {
        agent.ready = true;
        agent.x = t.x;
        agent.y = t.y;
      }
      const dist = Math.hypot(t.x - agent.x, t.y - agent.y);
      if (dist > 1) settling = true;
      const glide = 1 - Math.exp(-dt / (progress >= 0.999 ? 115 : 82));
      agent.x = lerp(agent.x, t.x, glide);
      agent.y = lerp(agent.y, t.y, glide);
      agent.x = Math.min(w - 85, Math.max(7, agent.x));
      agent.y = Math.min(h - 50, Math.max(8, agent.y));
      cursor(agent, index, alpha);
    });
    if (progressing || settling || progress >= 0.999) wake();
    else lastFrame = 0;
  }
  function wake() {
    if (!raf && active() && (progress > 0.003 || targetProgress > 0.003))
      raf = requestAnimationFrame(draw);
  }
  contact.addEventListener('contact-swarm-progress', (e) => update(e.detail));
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'])
    button.addEventListener(event, wake);
  stage.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || !active()) return;
      const b = stage.getBoundingClientRect();
      mouse = { x: e.clientX - b.left, y: e.clientY - b.top };
      lastMouseAt = performance.now();
      if (targetProgress >= 0.999) wake();
    },
    { passive: true },
  );
  stage.addEventListener('pointerleave', () => {
    mouse = null;
    lastMouseAt = performance.now();
    wake();
  });
  reduced.addEventListener('change', () => update(targetProgress));
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  addEventListener(
    'resize',
    () => {
      if (!active()) update(targetProgress);
      resize();
    },
    { passive: true },
  );
  resize();
  update(0);
})();
