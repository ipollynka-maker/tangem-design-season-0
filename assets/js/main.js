/* Tangem Design, Inc. — Season 0 · interactions & motion */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => matchMedia('(max-width: 820px)').matches;
  let lenis = null;

  /* ---------- lazy video: load on approach, play only while visible ---------- */
  const vio = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src && v.dataset.src) v.src = v.dataset.src;
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }, { rootMargin: '300px 300px', threshold: 0.01 });
  $$('video[data-src]').forEach(v => vio.observe(v));

  /* ---------- sound toggle on the film ---------- */
  $$('[data-sound]').forEach(b => b.addEventListener('click', () => {
    const v = document.getElementById(b.dataset.sound);
    if (!v.src) v.src = v.dataset.src;
    v.muted = !v.muted; if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
    b.textContent = v.muted ? 'Sound off' : 'Sound on';
  }));

  /* ---------- mobile menu ---------- */
  const menu = $('#menu'), menuOpen = $('#menuOpen');
  function closeMenu() { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); menuOpen.setAttribute('aria-expanded', 'false'); }
  menuOpen.addEventListener('click', () => { menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false'); menuOpen.setAttribute('aria-expanded', 'true'); });
  $('#menuClose').addEventListener('click', closeMenu);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- infinite staff marquee: auto-scrolls, drag / swipe / trackpad, loops forever ---------- */
  (function marquee() {
    const root = $('#marquee'); if (!root) return;
    const track = $('.marquee__track', root);
    const originals = [...track.children];
    let setW = 0, x = 0, vel = 0, drag = false, lastX = 0, lastT = 0, hover = false, boost = 1, last = performance.now();
    const fill = () => {
      setW = originals.reduce((w, el) => w + el.getBoundingClientRect().width, 0);
      while (track.children.length < originals.length * 2 || track.scrollWidth < setW + innerWidth * 1.5) {
        originals.forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      }
    };
    fill();
    addEventListener('resize', () => { fill(); });
    const base = () => (isMobile() ? 34 : 60) * (innerWidth / (isMobile() ? 390 : 1440)); // px per second
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!drag) {
        vel *= Math.pow(0.04, dt);                          // inertia decay
        const auto = reduce ? 0 : -base() * (hover ? 0.15 : 1) * boost;
        x += (auto + vel) * dt;
      }
      if (setW) { x = ((x % setW) + setW) % setW - setW; }  // wrap into (-setW, 0]
      track.style.transform = `translate3d(${x}px,0,0)`;
      boost += (1 - boost) * Math.min(1, dt * 3);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    root.addEventListener('pointerleave', () => { hover = false; });
    root.addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; lastT = performance.now(); vel = 0; root.classList.add('is-drag'); root.setPointerCapture(e.pointerId); });
    root.addEventListener('pointermove', e => {
      if (!drag) return;
      const now = performance.now(), dx = e.clientX - lastX;
      x += dx; vel = dx / Math.max(0.008, (now - lastT) / 1000); lastX = e.clientX; lastT = now;
    });
    const end = () => { drag = false; root.classList.remove('is-drag'); };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); x -= e.deltaX; } }, { passive: false });
    window.__marqueeBoost = v => { boost = Math.max(boost, 1 + Math.min(Math.abs(v) / 8, 4)); };
  })();

  /* ---------- landings slider ---------- */
  const slider = $('#slider'), count = $('#sliderCount');
  if (slider) {
    const slides = $$('.slide', slider);
    const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
    const current = () => Math.max(0, Math.min(slides.length - 1, Math.round(slider.scrollLeft / step())));
    const go = i => slider.scrollTo({ left: Math.max(0, Math.min(slides.length - 1, i)) * step(), behavior: 'smooth' });
    const update = () => { count.textContent = String(current() + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0'); };
    slider.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    $$('[data-dir]').forEach(b => b.addEventListener('click', () => go(current() + +b.dataset.dir)));
    let down = false, sx = 0, sl = 0, moved = 0;
    slider.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = slider.scrollLeft; slider.classList.add('is-drag'); });
    addEventListener('pointermove', e => { if (!down) return; moved = e.clientX - sx; slider.scrollLeft = sl - moved; });
    addEventListener('pointerup', () => {
      if (!down) return; down = false; slider.classList.remove('is-drag');
      const from = Math.round(sl / step());
      go(Math.abs(moved) > 80 ? from - Math.sign(moved) : from);
    });
    slider.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(current() + (e.key === 'ArrowRight' ? 1 : -1)); } });
  }

  /* ---------- names: wrap for highlight ---------- */
  const names = $('#names');
  if (names) names.innerHTML = names.textContent.split(' · ').map(n => `<span>${n}</span>`).join(' · ');

  /* ---------- Simpler: fit the word ---------- */
  const stage = $('#reelStage'), word = $('#simpler');
  function layoutReel() {
    if (!stage) return;
    word.style.fontSize = '100px';
    const w = word.getBoundingClientRect().width;
    word.style.fontSize = (100 * stage.clientWidth * (isMobile() ? 0.93 : 0.895) / w) + 'px';
  }

  /* ---------- glass tile: light follows the pointer ---------- */
  const gt = $('#gtile');
  if (gt && matchMedia('(hover: hover)').matches && !reduce) {
    let tx = .5, ty = .3, cx = .5, cy = .3, raf = 0;
    const tick = () => { cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      gt.style.setProperty('--mx', cx.toFixed(4)); gt.style.setProperty('--my', cy.toFixed(4));
      raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .001) ? requestAnimationFrame(tick) : 0; };
    addEventListener('pointermove', e => { const r = gt.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      tx = Math.min(1.2, Math.max(-.2, (e.clientX - r.left) / r.width)); ty = Math.min(1.2, Math.max(-.2, (e.clientY - r.top) / r.height));
      if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  }

  /* ---------- fit display titles: never clip, never overflow ---------- */
  const fitSrc = new Map();
  $$('.hero__title, .season__title, .opener__giant, .motion-open__title, .brand-open__title, .atlas__title, .credits__title').forEach(el => fitSrc.set(el, el.innerHTML));
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:nowrap;display:inline-block;width:auto;max-width:none;padding:0;margin:0';
  document.body.appendChild(probe);
  function fitTitles() {
    fitSrc.forEach((html, el) => {
      el.style.fontSize = '';
      const cs = getComputedStyle(el);
      probe.className = el.className;
      probe.innerHTML = html;
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'wordSpacing', 'textTransform'].forEach(k => probe.style[k] = cs[k]);
      const host = cs.display === 'block' ? el : el.parentElement, hs = getComputedStyle(host);
      const avail = host.clientWidth - parseFloat(hs.paddingLeft) - parseFloat(hs.paddingRight);
      const need = probe.getBoundingClientRect().width;
      if (need > avail * 0.985) el.style.fontSize = (parseFloat(cs.fontSize) * avail * 0.985 / need) + 'px';
    });
    probe.innerHTML = ''; probe.className = '';
  }
  fitTitles();
  addEventListener('resize', fitTitles);

  /* ================== motion ================== */
  if (reduce || !window.gsap) {
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fitTitles(); layoutReel(); });
    addEventListener('resize', layoutReel);
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);

  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  lenis.on('scroll', ({ velocity }) => window.__marqueeBoost && window.__marqueeBoost(velocity));
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = id === '#top' ? 0 : $(id); if (el === null) return;
    e.preventDefault(); closeMenu(); lenis.scrollTo(el, { offset: 0, duration: 1.6 });
  }));

  const nav = $('#nav');
  let lastY = 0;
  lenis.on('scroll', ({ scroll }) => {
    nav.classList.toggle('is-solid', scroll > 80);
    nav.classList.toggle('is-hidden', scroll > 400 && scroll > lastY && !menu.classList.contains('is-open'));
    lastY = scroll;
  });
  $$('[data-chapter]').forEach(sec => {
    const link = $(`[data-nav="${sec.dataset.chapter}"]`);
    let end = sec, n = sec.nextElementSibling;
    while (n && n.tagName === 'SECTION' && !n.dataset.chapter) { end = n; n = n.nextElementSibling; }
    ScrollTrigger.create({ trigger: sec, endTrigger: end, start: 'top 50%', end: 'bottom 50%', onToggle: s => link && link.classList.toggle('is-active', s.isActive) });
  });

  document.fonts.ready.then(() => {
    fitTitles();
    layoutReel();

    /* intro */
    gsap.from('[data-intro]', { yPercent: 40, opacity: 0, filter: 'blur(8px)', duration: 1.4, stagger: .12, ease: 'expo.out', delay: .1, clearProps: 'filter' });
    gsap.from('.hero__badge', { scale: .4, opacity: 0, duration: 1, ease: 'back.out(2)', delay: .55 });
    gsap.from('#marquee', { y: 60, opacity: 0, duration: 1.6, ease: 'expo.out', delay: .3 });

    /* headings */
    $$('[data-split]').forEach(el => SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'split-line',
      onSplit: self => gsap.from(self.lines, { yPercent: 105, duration: 1.2, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
    }));
    $$('[data-chars]').forEach(el => SplitText.create(el, {
      type: 'words,chars', mask: 'words', autoSplit: true, wordsClass: 'split-word',
      onSplit: self => gsap.from(self.chars, { yPercent: 110, duration: 1.1, stagger: .025, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
    }));
    $$('[data-words]').forEach(el => SplitText.create(el, {
      type: 'words', autoSplit: true,
      onSplit: self => gsap.fromTo(self.words, { opacity: .15 }, { opacity: 1, stagger: .04, ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 55%', scrub: true } })
    }));
    gsap.utils.toArray('[data-fade]').forEach(el => gsap.from(el, { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));

    /* media: soft rise + settle (transform/opacity only, cheap to render) */
    gsap.set('[data-reveal]', { opacity: 0, y: 40 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 94%', once: true,
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .07, overwrite: true })
    });
    /* inner parallax on big photos */
    gsap.utils.toArray('.keyvis img, .keyvis video, .credits__photo img, .film video').forEach(m => gsap.fromTo(m, { yPercent: -5, scale: 1.1 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: m.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.utils.toArray('[data-float]').forEach(el => gsap.fromTo(el, { y: 50, rotate: -2 }, { y: -40, rotate: 2, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.utils.toArray('[data-parallax] img').forEach(img => gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    /* Simpler: layered parallax, no pinning */
    const reelST = { trigger: '#reel', start: 'top bottom', end: 'bottom top', scrub: true };
    gsap.fromTo('.reel__decor circle', { rotate: -10 }, { rotate: 14, svgOrigin: '720 460', ease: 'none', scrollTrigger: reelST });
    gsap.fromTo(word, { xPercent: 3 }, { xPercent: -3, ease: 'none', scrollTrigger: reelST });
    $$('.reel__lab').forEach((l, i) => gsap.fromTo(l, { y: 30 + (i % 3) * 25 }, { y: -30 - (i % 3) * 25, ease: 'none', scrollTrigger: reelST }));

    const mm = gsap.matchMedia();
    mm.add('(min-width: 821px)', () => {
      /* cascades fan out */
      $$('[data-cascade]').forEach(stack => {
        gsap.from($$('.shot', stack), {
          x: i => -i * innerWidth * 0.12, y: i => i * 30 + 40, rotate: i => -8 + i * 2, opacity: 0, stagger: .05, ease: 'none',
          scrollTrigger: { trigger: stack, start: 'top 95%', end: 'top 40%', scrub: 1 }
        });
      });
      /* co-brand cards tilt */
      $$('[data-tilt]').forEach(c => {
        c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(c, { rotateY: x * 14, rotateX: -y * 14, transformPerspective: 700, duration: .5, ease: 'power3.out' }); });
        c.addEventListener('pointerleave', () => gsap.to(c, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
      });
    });

    gsap.from('.card__foot', { y: 30, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 75%' } });
    gsap.from('.contents__list li', { y: 40, opacity: 0, scale: .9, stagger: .09, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.contents__list', start: 'top 85%' } });
    if (names) gsap.fromTo($$('span', names), { color: 'rgba(20,20,20,.18)' }, { color: 'rgba(20,20,20,1)', stagger: .05, ease: 'none', scrollTrigger: { trigger: names, start: 'top 85%', end: 'bottom 55%', scrub: true } });

    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layoutReel(); ScrollTrigger.refresh(); }, 150); });
    ScrollTrigger.refresh();
  });
})();
