/* =========================================================
   UTILIDADES DE PÁGINA
   ---------------------------------------------------------
   Script NORMAL (no módulo): se carga síncrono, sin imports,
   así funciona aunque Three.js, GSAP o los CDNs externos
   fallen. Reveal, contadores y botones de copiar NO deben
   depender del carrusel 3D.
   ========================================================= */
(function () {
  'use strict';

  /* 1. REVEAL on scroll */
  function setupReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      // Fallback: enseñar todo sin animación
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* 2. CONTADORES animados [data-count] */
  function setupCountUp() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;
    if (!('IntersectionObserver' in window)) {
      counters.forEach(function (el) {
        el.textContent = (Number(el.dataset.count) || 0) + (el.dataset.suffix || '');
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = Number(el.dataset.count) || 0;
        var suffix = el.dataset.suffix || '';
        var duration = 1200;
        var start = performance.now();
        function tick(now) {
          var t = Math.min(1, (now - start) / duration);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        io.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { io.observe(el); });
  }

  /* 3. BOTONES copiar al portapapeles [data-copy] */
  function setupCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.dataset.copy;
        if (!text) return;
        var original = btn.textContent;
        try {
          navigator.clipboard.writeText(text).then(function () {
            btn.classList.add('is-copied');
            btn.textContent = 'COPIADO ✓';
            setTimeout(function () {
              btn.classList.remove('is-copied');
              btn.textContent = original;
            }, 1600);
          }).catch(function () {
            btn.textContent = 'ERROR';
            setTimeout(function () { btn.textContent = original; }, 1600);
          });
        } catch (e) {
          btn.textContent = 'ERROR';
          setTimeout(function () { btn.textContent = original; }, 1600);
        }
      });
    });
  }

  /* ARRANQUE: en DOMContentLoaded o inmediato si ya está listo */
  function boot() {
    setupReveal();
    setupCountUp();
    setupCopyButtons();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
