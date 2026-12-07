(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav: background on scroll, active section ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const links = [...document.querySelectorAll('.nav-links a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  sections.forEach((s) => navIO.observe(s));

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  const revealIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  document.querySelectorAll('.reveal').forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.setProperty('--d', Math.min(siblings.indexOf(el), 8) * 0.07 + 's');
    revealIO.observe(el);
  });

  /* ---------- Count-up stats ---------- */
  const countIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        const el = e.target;
        const target = +el.dataset.count;
        if (reduceMotion) return;
        const start = performance.now();
        const dur = 1400;
        const step = (t) => {
          const p = Math.min((t - start) / dur, 1);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4)));
          if (p < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    },
    { threshold: 0.6 }
  );
  document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- Trailer modal ---------- */
  const modal = document.getElementById('trailer-modal');
  const video = modal.querySelector('video');
  document.querySelector('.trailer-play').addEventListener('click', () => {
    if (typeof modal.showModal === 'function') {
      modal.showModal();
      video.play().catch(() => {});
    } else {
      window.open(video.querySelector('source').src, '_blank', 'noopener');
    }
  });
  const closeModal = () => {
    video.pause();
    modal.close();
  };
  modal.querySelector('.modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener('close', () => video.pause());

  /* ---------- Hero: a living 64-square field ----------
     A faint chessboard grid. Squares warm up under the cursor, and an
     idle knight wanders the board on its own, lighting its path. */
  const canvas = document.querySelector('.hero-grid');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, cols = 0, rows = 0, cell = 64, dpr = 1;
  let heat = new Float32Array(0);
  const mouse = { x: -9999, y: -9999, active: false };
  const knight = { c: 0, r: 0, t: 0 };
  const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = W < 700 ? 44 : W < 1200 ? 56 : 68;
    cols = Math.ceil(W / cell) + 1;
    rows = Math.ceil(H / cell) + 1;
    heat = new Float32Array(cols * rows);
    knight.c = Math.floor(cols * 0.7);
    knight.r = Math.floor(rows * 0.35);
  }

  function hopKnight() {
    const opts = KNIGHT
      .map(([dc, dr]) => [knight.c + dc, knight.r + dr])
      .filter(([c, r]) => c >= 1 && r >= 1 && c < cols - 1 && r < rows - 2);
    if (!opts.length) { knight.c = Math.floor(cols / 2); knight.r = Math.floor(rows / 3); return; }
    const [c, r] = opts[(Math.random() * opts.length) | 0];
    knight.c = c; knight.r = r;
    heat[r * cols + c] = 1.4;
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);

    // Idle knight hops roughly every 0.9s.
    if (now - knight.t > 900) { knight.t = now; hopKnight(); }

    // Cursor warms nearby squares.
    if (mouse.active) {
      const mc = Math.floor(mouse.x / cell), mr = Math.floor(mouse.y / cell);
      for (let r = mr - 2; r <= mr + 2; r++) {
        for (let c = mc - 2; c <= mc + 2; c++) {
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          const dx = (c + 0.5) * cell - mouse.x, dy = (r + 0.5) * cell - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy) / cell;
          const i = r * cols + c;
          heat[i] = Math.min(1, heat[i] + Math.max(0, 0.22 - d * 0.08));
        }
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cell, y = r * cell;
        const i = r * cols + c;
        // checker ghost
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = 'rgba(239,233,223,0.018)';
          ctx.fillRect(x, y, cell, cell);
        }
        const h = heat[i];
        if (h > 0.01) {
          ctx.fillStyle = `rgba(255,77,31,${Math.min(h, 1) * 0.34})`;
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          heat[i] = h * 0.965;
        }
      }
    }

    // grid lines
    ctx.strokeStyle = 'rgba(239,233,223,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) { ctx.moveTo(c * cell + 0.5, 0); ctx.lineTo(c * cell + 0.5, H); }
    for (let r = 0; r <= rows; r++) { ctx.moveTo(0, r * cell + 0.5); ctx.lineTo(W, r * cell + 0.5); }
    ctx.stroke();

    // the knight's square gets a crisp outline
    const kx = knight.c * cell, ky = knight.r * cell;
    ctx.strokeStyle = 'rgba(255,77,31,0.9)';
    ctx.strokeRect(kx + 1.5, ky + 1.5, cell - 3, cell - 3);
    ctx.fillStyle = 'rgba(255,77,31,0.9)';
    ctx.font = `${Math.round(cell * 0.5)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♞', kx + cell / 2, ky + cell / 2 + 2);
  }

  let raf = 0, visible = true;
  function loop(now) {
    draw(now);
    raf = visible ? requestAnimationFrame(loop) : 0;
  }

  resize();
  window.addEventListener('resize', resize);
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top; mouse.active = true;
  });
  hero.addEventListener('pointerleave', () => { mouse.active = false; });

  if (reduceMotion) {
    hopKnight();
    draw(performance.now());
  } else {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(hero);
  }
})();
