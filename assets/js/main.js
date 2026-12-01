/* MetamorFlor · propuesta v2.1. Interacciones.
   - Una sola fuente de reloj: el ticker de GSAP. Lenis solo con puntero fino (escritorio).
   - Con prefers-reduced-motion: sin giro, sin scrub, sin parallax, sin marquee en marcha;
     el anillo 360° es una rejilla estática y todo el contenido queda visible.
   - Sin JS o sin GSAP: el contenido sigue visible en su estado final. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  // Menú móvil
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    nav.classList.toggle('open', open);
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A' && toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  });

  // Banda con pausa accesible (pausada por defecto con movimiento reducido)
  var band = document.querySelector('.band');
  var pauseBtn = document.querySelector('[data-pause]');
  var pauseLabel = pauseBtn.querySelector('span:last-child');
  function setPaused(p) {
    band.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseLabel.textContent = p ? 'Reproducir la banda' : 'Pausar la banda';
  }
  pauseBtn.addEventListener('click', function () {
    setPaused(pauseBtn.getAttribute('aria-pressed') !== 'true');
  });
  if (reduce) setPaused(true);

  // Giro continuo del medallón del hero: pausa accesible (WCAG 2.2.2)
  var spinBtn = document.querySelector('[data-pause-spin]');
  var spinBox = spinBtn.parentNode;
  var spinLabel = spinBtn.querySelector('span:last-child');
  spinBtn.addEventListener('click', function () {
    var p = spinBtn.getAttribute('aria-pressed') !== 'true';
    spinBox.classList.toggle('is-paused', p);
    spinBtn.setAttribute('aria-pressed', String(p));
    spinLabel.textContent = p ? 'Reproducir el giro' : 'Pausar el giro';
  });

  // Revelado escalonado, una sola vez
  var reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  if (reduce) return;
  root.classList.add('motion-ok');

  if (!(window.gsap && window.ScrollTrigger)) return;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('depth-ok');

  // Lenis solo con puntero fino. Lenis avanza desde el ticker de GSAP: un solo reloj.
  if (fine && window.Lenis) {
    var lenis = new window.Lenis({ autoRaf: false, lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // 1. Hero: profundidad por capas
  var hero = document.getElementById('inicio');
  var layers = Array.prototype.slice.call(document.querySelectorAll('.stage [data-depth]'));
  if (fine) {
    var qx = layers.map(function (el) { return gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }); });
    var qy = layers.map(function (el) { return gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }); });
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach(function (el, i) {
        var d = parseFloat(el.dataset.depth);
        qx[i](nx * d * 60);
        qy[i](ny * d * 60);
      });
    });
  } else {
    layers.forEach(function (el) {
      var d = parseFloat(el.dataset.depth);
      gsap.to(el, {
        y: -d * 90, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
    });
  }

  // 2. Anillo 360° pineado: rotateY ligado al scroll
  var orbit = document.querySelector('.orbit');
  gsap.to('.orbit-ring', {
    rotationY: -360, ease: 'none',
    scrollTrigger: {
      trigger: orbit, pin: '.orbit-pin', start: 'top top', end: '+=260%',
      scrub: 0.8, anticipatePin: 1
    }
  });

  // 3. Medallón: el logo gira 360° con el scroll en su sección
  gsap.to('.medal-spin img', {
    rotationY: 360, ease: 'none',
    scrollTrigger: { trigger: '.medal', start: 'top top', end: 'bottom bottom', scrub: 0.6 }
  });

  // 4. Inclinación 3D de tarjetas (solo puntero fino): tarjetas de oferta y ocasiones
  if (fine) {
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      var ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
