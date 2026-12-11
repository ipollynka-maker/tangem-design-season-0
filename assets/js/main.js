/* Tangem Design, Inc. — Season 0 · interactions & motion */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => matchMedia('(max-width: 820px)').matches;

  /* ---------- lazy video: load on approach, play only while visible ---------- */
  const vio = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (!v.src && v.dataset.src) { v.src = v.dataset.src; }
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }, { rootMargin: '200px 0px', threshold: 0.15 });
  $$('video[data-src]').forEach(v => { if (!v.closest('#glass')) vio.observe(v); });

  /* ---------- modal player (showreel) ---------- */
  const modal = $('#modal'), mv = $('#modalVideo');
  const openModal = (src) => { mv.src = src; modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); mv.currentTime = 0; mv.play().catch(() => {}); lenis && lenis.stop(); };
  const closeModal = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); mv.pause(); lenis && lenis.start(); };
  $$('[data-play]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.play)));
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeMenu(); } });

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

  /* ---------- slider ---------- */
  const slider = $('#slider'), count = $('#sliderCount');
  if (slider) {
    const slides = $$('.slide', slider);
    const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
    const current = () => Math.round(slider.scrollLeft / step());
    const update = () => { count.textContent = String(current() + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0'); };
    slider.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    $$('[data-dir]').forEach(b => b.addEventListener('click', () => slider.scrollTo({ left: (current() + +b.dataset.dir) * step(), behavior: 'smooth' })));
    let down = false, sx = 0, sl = 0, moved = 0;
    slider.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = slider.scrollLeft; slider.classList.add('is-drag'); });
    addEventListener('pointermove', e => { if (!down) return; moved = e.clientX - sx; slider.scrollLeft = sl - moved; });
    addEventListener('pointerup', () => {
      if (!down) return; down = false; slider.classList.remove('is-drag');
      const target = Math.max(0, Math.min(slides.length - 1, current() + (Math.abs(moved) > 60 ? -Math.sign(moved) * 0 : 0)));
      slider.scrollTo({ left: target * step(), behavior: 'smooth' });
    });
    slider.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); slider.scrollTo({ left: (current() + (e.key === 'ArrowRight' ? 1 : -1)) * step(), behavior: 'smooth' }); } });
  }

  /* ---------- names: wrap for highlight ---------- */
  const names = $('#names');
  if (names) names.innerHTML = names.textContent.split(' · ').map(n => `<span>${n}</span>`).join(' · ');

  /* ---------- glass sits inside the "m" of Simpler ---------- */
  const stage = $('#reelStage'), word = $('#simpler'), glass = $('#glass');
  function placeGlass() {
    if (!stage) return;
    const m = $('.m', word).getBoundingClientRect(), s = stage.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(word).fontSize);
    const size = Math.min(fs * 0.71, m.width * 1.08);
    gsap.set(glass, { width: size, height: size, left: m.left - s.left + m.width / 2 - size / 2, top: m.top - s.top + m.height * 0.56 - size / 2 });
  }
  // fit "Simpler" to ~90% of the stage width whatever font loads
  function fitWord() {
    word.style.fontSize = '100px';
    const w = word.getBoundingClientRect().width;
    word.style.fontSize = (100 * (stage.clientWidth * (isMobile() ? 0.93 : 0.895)) / w) + 'px';
  }

  /* ================== motion ================== */
  let lenis = null;
  if (reduce || !window.gsap) {
    document.fonts && document.fonts.ready.then(() => { fitWord(); placeGlass(); });
    addEventListener('resize', () => { fitWord(); placeGlass(); });
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);

  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // anchor links through Lenis
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = id === '#top' ? 0 : $(id); if (el === null) return;
    e.preventDefault(); closeMenu(); lenis.scrollTo(el, { offset: id === '#top' ? 0 : -10, duration: 1.6 });
  }));

  // nav: hide on scroll down, solid after hero, active chapter
  const nav = $('#nav');
  let lastY = 0;
  lenis.on('scroll', ({ scroll }) => {
    nav.classList.toggle('is-solid', scroll > 80);
    nav.classList.toggle('is-hidden', scroll > 400 && scroll > lastY && !menu.classList.contains('is-open'));
    lastY = scroll;
  });
  $$('[data-chapter]').forEach(sec => {
    const link = $(`[data-nav="${sec.dataset.chapter}"]`);
    let end = sec; // chapter lasts until the next chapter opener
    let n = sec.nextElementSibling; while (n && !n.dataset.chapter && n.tagName === 'SECTION') { end = n; n = n.nextElementSibling; }
    ScrollTrigger.create({ trigger: sec, endTrigger: end, start: 'top 50%', end: 'bottom 50%', onToggle: s => link && link.classList.toggle('is-active', s.isActive) });
  });

  document.fonts.ready.then(() => {
    fitWord(); placeGlass();

    /* intro */
    gsap.from('[data-intro]', { yPercent: 40, opacity: 0, filter: 'blur(8px)', duration: 1.4, stagger: .12, ease: 'expo.out', delay: .1 });
    gsap.from('.hero__badge', { scale: .4, opacity: 0, duration: 1, ease: 'back.out(2)', delay: .55 });
    gsap.from('.marquee__item', { yPercent: 18, opacity: 0, duration: 1.4, stagger: .05, ease: 'expo.out', delay: .35 });

    /* marquee: endless, slows on hover, speeds with scroll */
    const track = $('.marquee__track');
    [...track.children].forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    const loop = gsap.to(track, { xPercent: -50, duration: 70, ease: 'none', repeat: -1 });
    const mq = $('#marquee');
    mq.addEventListener('mouseenter', () => gsap.to(loop, { timeScale: .12, duration: .6 }));
    mq.addEventListener('mouseleave', () => gsap.to(loop, { timeScale: 1, duration: .6 }));
    let boost = gsap.quickTo(loop, 'timeScale', { duration: .6, ease: 'power2.out' });
    lenis.on('velocity', () => {});
    lenis.on('scroll', ({ velocity }) => { if (!mq.matches(':hover')) boost(1 + Math.min(Math.abs(velocity) / 6, 5)); });

    /* split headings: line-by-line from a mask */
    $$('[data-split]').forEach(el => SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'split-line',
      onSplit: self => gsap.from(self.lines, { yPercent: 105, duration: 1.2, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } })
    }));
    /* giant chapter titles: char by char */
    $$('[data-chars]').forEach(el => SplitText.create(el, {
      type: 'words,chars', mask: 'words', autoSplit: true,
      onSplit: self => gsap.from(self.chars, { yPercent: 110, rotate: 4, duration: 1.1, stagger: .028, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
    }));
    /* season copy: words light up with scroll */
    $$('[data-words]').forEach(el => SplitText.create(el, {
      type: 'words', autoSplit: true,
      onSplit: self => gsap.fromTo(self.words, { opacity: .14 }, { opacity: 1, stagger: .04, ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 55%', scrub: true } })
    }));

    /* fade-ups */
    gsap.utils.toArray('[data-fade]').forEach(el => gsap.from(el, { y: 36, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

    /* media reveals: curtain + settle */
    gsap.set('[data-reveal]', { clipPath: 'inset(14% 0% 0% 0%)' });
    gsap.set('[data-reveal] > img, [data-reveal] > video', { scale: 1.18 });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 92%', once: true,
      onEnter: b => {
        gsap.to(b, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', stagger: .08 });
        gsap.to(b.map(x => x.firstElementChild), { scale: 1, duration: 1.8, ease: 'expo.out', stagger: .08 });
      }
    });

    /* floating objects */
    gsap.utils.toArray('[data-float]').forEach(el => gsap.fromTo(el, { y: 60, rotate: -3 }, { y: -40, rotate: 2, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
    /* parallax photos */
    gsap.utils.toArray('[data-parallax] img').forEach(img => gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    /* bus wrap drives by */
    gsap.utils.toArray('[data-pan] img').forEach(img => gsap.fromTo(img, { scale: 1.25, xPercent: 9 }, { xPercent: -9, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    const mm = gsap.matchMedia();

    /* Simpler: pin, glass grows into the reel */
    mm.add('(min-width: 0px)', () => {
      placeGlass();
      const vid = $('video', glass);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '#reel', start: 'top top', end: () => '+=' + innerHeight * 1.3, pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
          onEnter: () => { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); },
          onLeaveBack: () => vid.pause()
        }
      });
      tl.to('.reel__decor circle', { rotate: 30, transformOrigin: '50% 50%', svgOrigin: '720 460', ease: 'none', duration: 1 }, 0)
        .to('.reel__lab', { opacity: 0, y: -20, stagger: .02, duration: .3 }, 0.1)
        .to(glass, {
          duration: 1, ease: 'power2.inOut',
          x: () => stage.clientWidth / 2 - (glass.offsetLeft + glass.offsetWidth / 2),
          y: () => stage.clientHeight / 2 - (glass.offsetTop + glass.offsetHeight / 2),
          scale: () => Math.max(stage.clientWidth, stage.clientHeight) / glass.offsetWidth * 1.45,
          borderRadius: '0%'
        }, 0.15)
        .to(word, { scale: 1.6, opacity: 0, duration: .8, ease: 'power2.in' }, 0.15)
        .to($('video', glass), { opacity: 1, duration: .35 }, 0.55)
        .to($('img', glass), { opacity: 0, duration: .35 }, 0.6)
        .to('.reel__play', { y: -10, duration: .3 }, 0.8);
      return () => { gsap.set([glass, word, '.reel__lab'], { clearProps: 'all' }); placeGlass(); };
    });

    /* cascades fan out (desktop) */
    mm.add('(min-width: 821px)', () => {
      $$('[data-cascade]').forEach(stack => {
        const shots = $$('.shot', stack);
        gsap.from(shots, {
          x: (i) => -i * 196 + 40, y: (i) => i * 34 + 40, rotate: (i) => -8 + i * 2, opacity: 0,
          stagger: .06, ease: 'none',
          scrollTrigger: { trigger: stack, start: 'top 95%', end: 'top 35%', scrub: 1 }
        });
      });
      /* pause: hold for a beat */
      gsap.timeline({ scrollTrigger: { trigger: '#pause', start: 'top top', end: '+=60%', pin: true, scrub: true } })
        .fromTo('#pause h2', { scale: .92 }, { scale: 1, ease: 'none' });
      /* co-brand cards: tilt on pointer */
      $$('[data-tilt]').forEach(c => {
        c.style.transformStyle = 'preserve-3d';
        c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(c, { rotateY: x * 14, rotateX: -y * 14, transformPerspective: 700, duration: .5, ease: 'power3.out' }); });
        c.addEventListener('pointerleave', () => gsap.to(c, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
      });
    });

    /* cards & process stagger in */
    gsap.from('.card__foot', { y: 30, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.cards', start: 'top 70%' } });

    /* contents thumbnails drop in */
    gsap.from('.contents__list li', { y: 40, opacity: 0, scale: .9, stagger: .09, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.contents__list', start: 'top 80%' } });

    /* names light up one by one */
    if (names) gsap.fromTo($$('span', names), { color: 'rgba(20,20,20,.18)' }, { color: 'rgba(20,20,20,1)', stagger: .05, ease: 'none', scrollTrigger: { trigger: names, start: 'top 80%', end: 'bottom 50%', scrub: true } });

    /* sign-off: rises */
    gsap.from('.signoff img', { yPercent: 12, scale: .94, ease: 'none', scrollTrigger: { trigger: '.signoff', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    addEventListener('resize', () => { fitWord(); placeGlass(); });
    ScrollTrigger.refresh();
  });
})();
