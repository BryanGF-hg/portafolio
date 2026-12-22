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
        var originalHTML = btn.innerHTML;
        try {
          navigator.clipboard.writeText(text).then(function () {
            btn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            btn.style.background = 'var(--menta)';
            btn.style.color = 'var(--tinta)';
            setTimeout(function () {
              btn.innerHTML = originalHTML;
              btn.style.background = '';
              btn.style.color = '';
            }, 1800);
          }).catch(function () {
            btn.textContent = 'Err';
            setTimeout(function () { btn.innerHTML = originalHTML; }, 1800);
          });
        } catch (e) {
          btn.textContent = 'Err';
          setTimeout(function () { btn.innerHTML = originalHTML; }, 1800);
        }
      });
    });
  }

  /* 4. AÑO DINÁMICO */
  function setupDynamicYear() {
    document.querySelectorAll('[data-current-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ARRANQUE: en DOMContentLoaded o inmediato si ya está listo */
  function boot() {
    setupReveal();
    setupCountUp();
    setupCopyButtons();
    setupDynamicYear();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
