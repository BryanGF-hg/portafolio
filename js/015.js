/* =========================================================
   CARRUSEL 3D — Three.js + CSS3DRenderer + GSAP
   ---------------------------------------------------------
   TODO el código 3D va dentro de init(), envuelto en try/catch.
   Si cualquier import falla (CDN bloqueado, red del instituto
   restringida, navegador sin WebGL, sin soporte de import maps),
   NO se rompe la página: se queda la rejilla estática visible
   (.proyectos-reserva) y nada más pasa.
   ========================================================= */

/* 1. DATOS — fuera del try para que el fallback también los use */
const projects = [
  { title: "AutoCYP",   tags: ["Python","CLI"],       desc: "Herramienta en Python que genera estructuras predefinidas con cuatro puntos: introducción, desarrollo, aplicación y conclusión.", url: "https://github.com/BryanGF-hg/AutoCYP",            image: "https://raw.githubusercontent.com/BryanGF-hg/Dir-Imagenes/refs/heads/main/Proyectos/AutoCYP/autocyp-preview.png" },
  { title: "WePlan",    tags: ["Web","Colaborativo"], desc: "Proyecto en equipo con Ayman Mouzakki para recrear las fases del desarrollo de aplicaciones: conexión social de grupos locales con planificación de actividades.", url: "https://github.com/BryanGF-hg/WePlan",            image: "https://raw.githubusercontent.com/BryanGF-hg/Dir-Imagenes/refs/heads/main/Proyectos/WePlan/pagina%20de%20inicio%20front-end%201.png" },
  { title: "FloMViDex", tags: ["Web","Audio"],        desc: "Reproductor musical web del género Maidcore. Proyecto en desarrollo durante el tercer trimestre, centrado en la experiencia de reproducción.", url: "https://github.com/BryanGF-hg/Proyecto-FloMViDex", image: "https://raw.githubusercontent.com/BryanGF-hg/Proyecto-FloMViDex/refs/heads/main/media/Images/paginas/landing-page.png" },
  { title: "Comanya",   tags: ["CRM"],                desc: "CRM de competidores: organiza, compara y analiza información de mercado de otras empresas para equipos pequeños.", url: "https://github.com/BryanGF-hg/comanya",            image: "https://raw.githubusercontent.com/BryanGF-hg/Dir-Imagenes/refs/heads/main/Proyectos/AutoCYP/autocyp-preview.png" },
  { title: "WAT",       tags: ["Python","Audio"],     desc: "Transcriptor de audios de WhatsApp: convierte mensajes de voz en texto útil para buscar información después.", url: "https://github.com/samonzfu/Transcriptor-Audios-WhatsApp", image: "https://raw.githubusercontent.com/BryanGF-hg/Dir-Imagenes/refs/heads/main/Proyectos/WePlan/pagina%20de%20actividades%20front-end.png" },
  { title: "Phosfytte", tags: ["Python","IA"],        desc: "Transcriptor de YouTube con resumen automático. Extrae la transcripción y genera los puntos principales del vídeo.", url: "https://github.com/BryanGF-hg/phosfytte-copilot", image: "https://raw.githubusercontent.com/BryanGF-hg/Proyecto-FloMViDex/refs/heads/main/media/Images/front-end/Frontend%20FLOMVIDEX.png" }
];

/* 2. Marca el documento como "con JS capaz de módulos".
      Si este archivo no se carga por algún motivo, .no-js
      sigue visible y la rejilla estática ya está renderizada
      sin necesidad de este script (fallback tipo noscript). */
document.documentElement.classList.add('js-modules');

/* 3. Chequeo rápido de WebGL antes incluso de intentar Three */
function tieneWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) { return false; }
}

/* 4. BOOT — intenta el 3D, si no puede deja la rejilla estática */
async function iniciarCarrusel3D() {
  // Pre-check: WebGL
  if (!tieneWebGL()) {
    console.info('[portafolio] WebGL no disponible — se mantiene la rejilla estática.');
    return;
  }

  // Imports dinámicos: si fallan, el catch de abajo los recoge
  let THREE, CSS3DRenderer, CSS3DObject, gsap;
  try {
    THREE = await import('three');
    const css3d = await import('three/addons/renderers/CSS3DRenderer.js');
    CSS3DRenderer = css3d.CSS3DRenderer;
    CSS3DObject = css3d.CSS3DObject;
    const gsapMod = await import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js');
    gsap = gsapMod.default || gsapMod.gsap || gsapMod;
    if (!gsap || typeof gsap.to !== 'function') {
      throw new Error('GSAP cargó pero no expone .to()');
    }
  } catch (err) {
    console.warn('[portafolio] Error cargando librerías 3D — se mantiene la rejilla estática.', err);
    return;
  }

  // Comprueba que los nodos del DOM del 3D existen
  const stage = document.getElementById('carouselStage');
  const canvas = document.getElementById('webgl-canvas');
  const container = document.getElementById('css3d-container');
  const carouselWrapper = document.getElementById('carouselWrapper');
  if (!stage || !canvas || !container || !carouselWrapper) {
    console.warn('[portafolio] Faltan nodos del carrusel 3D en el DOM.');
    return;
  }

  /* --- Configuración --- */
  const N = projects.length;
  const STEP = 360 / N;
  const RADIUS = 520;
  const AUTO_MS = 3600;
  let currentIndex = 0;
  let isPaused = false;
  let autoTimer = null;
  const cardObjects = [];

  /* --- WebGL: partículas + suelo radial --- */
  let rendererW;
  try {
    rendererW = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    rendererW.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererW.setClearColor(0x000000, 0);
  } catch (err) {
    console.warn('[portafolio] WebGLRenderer falló — se mantiene la rejilla estática.', err);
    return;
  }

  const sceneW = new THREE.Scene();
  const cameraW = new THREE.PerspectiveCamera(48, 1, 0.1, 3000);
  cameraW.position.set(0, 30, 900);

  const floor = new THREE.Mesh(
    new THREE.RingGeometry(200, 900, 96, 1),
    new THREE.MeshBasicMaterial({ color: 0x3E7C6B, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -240;
  sceneW.add(floor);

  const PCOUNT = 700;
  const positions = new Float32Array(PCOUNT * 3);
  const colors    = new Float32Array(PCOUNT * 3);
  const cMenta    = new THREE.Color(0xA8E6CF);
  const cAmanecer = new THREE.Color(0xF2C14E);
  const cNaranja  = new THREE.Color(0xFF8A3D);
  for (let i = 0; i < PCOUNT; i++) {
    positions[i*3]   = (Math.random() - 0.5) * 2600;
    positions[i*3+1] = (Math.random() - 0.5) * 1400;
    positions[i*3+2] = (Math.random() - 0.5) * 1800 - 400;
    const t = Math.random();
    const col = t < 0.6
      ? cMenta.clone().lerp(cAmanecer, Math.random() * 0.5)
      : cNaranja.clone().lerp(cAmanecer, Math.random());
    colors[i*3] = col.r; colors[i*3+1] = col.g; colors[i*3+2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 5, vertexColors: true, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false
  }));
  sceneW.add(particles);

  /* --- CSS3D: tarjetas --- */
  const sceneC = new THREE.Scene();
  const cameraC = new THREE.PerspectiveCamera(48, 1, 1, 4000);
  cameraC.position.set(0, 30, 900);

  const rendererC = new CSS3DRenderer();
  rendererC.domElement.style.position = 'absolute';
  rendererC.domElement.style.top = '0';
  container.appendChild(rendererC.domElement);

  const carouselGroup = new THREE.Group();
  sceneC.add(carouselGroup);

  projects.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'card-3d';
    card.innerHTML =
      '<img src="' + p.image + '" alt="' + p.title + '" loading="lazy">' +
      '<div class="overlay"><h3>' + p.title + '</h3><span>' + p.tags.join(' · ') + '</span></div>';
    card.addEventListener('click', () => {
      if (i === currentIndex) window.location.href = p.url;
      else { goTo(i); resetAuto(); }
    });

    const obj = new CSS3DObject(card);
    const rad = (STEP * i) * Math.PI / 180;
    obj.position.set(Math.sin(rad) * RADIUS, 0, Math.cos(rad) * RADIUS);
    obj.rotation.y = rad;
    carouselGroup.add(obj);
    cardObjects.push(obj);
  });

  /* --- UI --- */
  const panelInner   = document.getElementById('panelInner');
  const panelCounter = document.getElementById('panelCounter');
  const panelTags    = document.getElementById('panelTags');
  const panelTitle   = document.getElementById('panelTitle');
  const panelDesc    = document.getElementById('panelDesc');
  const panelLink    = document.getElementById('panelLink');
  const dotsWrap     = document.getElementById('dots');

  if (dotsWrap) {
    projects.forEach((_, i) => {
      const d = document.createElement('button');
      d.className = 'dot'; d.type = 'button';
      d.setAttribute('aria-label', 'Ir al proyecto ' + (i+1));
      d.addEventListener('click', () => { goTo(i); resetAuto(); });
      dotsWrap.appendChild(d);
    });
  }

  function updateUI() {
    if (panelInner) panelInner.classList.add('is-changing');
    setTimeout(() => {
      const p = projects[currentIndex];
      if (panelCounter) panelCounter.textContent = String(currentIndex+1).padStart(2,'0') + ' / ' + String(N).padStart(2,'0');
      if (panelTags)    panelTags.innerHTML = p.tags.map(t => '<span class="panel-tag">' + t + '</span>').join('');
      if (panelTitle)   panelTitle.textContent = p.title;
      if (panelDesc)    panelDesc.textContent  = p.desc;
      if (panelLink)    panelLink.href = p.url;
      if (panelInner)   panelInner.classList.remove('is-changing');
    }, 180);

    if (dotsWrap) [...dotsWrap.children].forEach((d, i) => d.classList.toggle('is-active', i === currentIndex));
    cardObjects.forEach((obj, i) => {
      obj.element.classList.toggle('is-active', i === currentIndex);
      const rel = ((i - currentIndex) % N + N) % N;
      obj.element.classList.toggle('is-near', rel === 1 || rel === N - 1);
    });
  }

  /* --- Rotación / navegación --- */
  function rotateTo(index) {
    const targetRad = -(STEP * index) * Math.PI / 180;
    gsap.to(carouselGroup.rotation, { y: targetRad, duration: 1.35, ease: 'power3.inOut', overwrite: true });
  }
  function goTo(index) { currentIndex = ((index % N) + N) % N; rotateTo(currentIndex); updateUI(); }
  function next() { goTo(currentIndex + 1); }
  function prev() { goTo(currentIndex - 1); }

  /* --- Auto-rotación --- */
  function autoTick() { if (document.hidden || isPaused) return; next(); }
  function startAuto() { clearInterval(autoTimer); autoTimer = setInterval(autoTick, AUTO_MS); }
  function resetAuto() { startAuto(); }
  startAuto();

  carouselWrapper.addEventListener('mouseenter', () => { isPaused = true; });
  carouselWrapper.addEventListener('mouseleave', () => { isPaused = false; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resetAuto(); });

  /* --- Controles --- */
  const btnNext = document.getElementById('btnNext');
  const btnPrev = document.getElementById('btnPrev');
  if (btnNext) btnNext.addEventListener('click', () => { next(); resetAuto(); });
  if (btnPrev) btnPrev.addEventListener('click', () => { prev(); resetAuto(); });

  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); resetAuto(); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); prev(); resetAuto(); }
  });

  let tx = 0, ty = 0;
  carouselWrapper.addEventListener('touchstart', (e) => {
    if (!e.touches[0]) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  carouselWrapper.addEventListener('touchend', (e) => {
    if (!e.changedTouches[0]) return;
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx < 0) next(); else prev();
      resetAuto();
    }
  }, { passive: true });

  /* --- Resize + loop --- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    cameraW.aspect = w / h; cameraW.updateProjectionMatrix();
    cameraC.aspect = w / h; cameraC.updateProjectionMatrix();
    rendererW.setSize(w, h);
    rendererC.setSize(w, h);
  }
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });

  function animate() {
    requestAnimationFrame(animate);
    particles.rotation.y += 0.00012;
    particles.rotation.x += 0.00003;
    rendererW.render(sceneW, cameraW);
    rendererC.render(sceneC, cameraC);
  }

  /* --- ÉXITO: oculta la reserva, enseña el 3D --- */
  updateUI();
  rotateTo(0);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      resize();
      animate();
      startAuto();
      document.documentElement.classList.add('carousel-3d-ready');
    });
  });
}

/* 5. Arranca el 3D sin bloquear la página */
iniciarCarrusel3D().catch(err => {
  console.warn('[portafolio] Fallo inesperado del carrusel 3D — se mantiene la rejilla estática.', err);
});
