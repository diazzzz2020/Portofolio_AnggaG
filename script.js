// ============ TEMA TERANG / GELAP ============
// Tema awal sudah diset lebih dulu oleh script kecil di <head> (anti-flash),
// mengikuti preferensi sistem perangkat kecuali pengguna sudah memilih manual.
(function themeToggle() {
  const root = document.documentElement;
  const btn = document.getElementById('themeToggle');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) { /* abaikan */ }
    if (btn) btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }

  if (btn) {
    const current = root.getAttribute('data-theme') || 'dark';
    btn.setAttribute('aria-pressed', current === 'light' ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const now = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      applyTheme(now === 'light' ? 'dark' : 'light');
    });
  }

  // Ikuti perubahan preferensi sistem selama pengguna belum memilih tema secara manual.
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
      let hasManualChoice = false;
      try { hasManualChoice = !!localStorage.getItem('theme'); } catch (err) { /* abaikan */ }
      if (!hasManualChoice) applyTheme(e.matches ? 'light' : 'dark');
    });
  }
})();

// ============ NAV MOBILE TOGGLE ============
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav__links');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ============ SCROLL REVEAL ============
// Semua elemen dengan class "reveal" akan muncul halus (fade + geser naik)
// begitu masuk area pandang saat pengguna scroll.
(function scrollReveal() {
  const revealEls = document.querySelectorAll('.reveal');
  if (!revealEls.length) return;

  if (!('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => observer.observe(el));
})();

// ============ GLOBE 3D + ORBIT (signature visual, Three.js) ============
// Sebuah globe berupa jaringan titik (mewakili semua sisi portofolio),
// dikelilingi beberapa cincin orbit dengan satelit kecil yang berputar —
// mengibaratkan setiap bagian (Profil, Pendidikan, Pengalaman, dst.)
// sebagai satelit yang mengorbit satu identitas pusat.
(function initHeroGlobe() {
  const container = document.getElementById('heroGlobe');
  if (!container || typeof THREE === 'undefined') return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = container.clientWidth || window.innerWidth;
  let height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 0.4, 7.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  function readColor(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }
  function currentPalette() {
    return {
      blue: readColor('--brown', '#795548'),
      cyan: readColor('--terracotta', '#B76E4C'),
      gold: readColor('--olive', '#747653'),
    };
  }
  let palette = currentPalette();

  // ---- Globe pusat: wireframe + titik-titik simpul ----
  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  const globeGeo = new THREE.IcosahedronGeometry(2.05, 2);
  const wireMat = new THREE.LineBasicMaterial({ color: new THREE.Color(palette.blue), transparent: true, opacity: 0.32 });
  const wireframe = new THREE.LineSegments(new THREE.WireframeGeometry(globeGeo), wireMat);
  globeGroup.add(wireframe);

  const pointsMat = new THREE.PointsMaterial({ color: new THREE.Color(palette.cyan), size: 0.05, transparent: true, opacity: 0.95, sizeAttenuation: true });
  const points = new THREE.Points(globeGeo, pointsMat);
  globeGroup.add(points);

  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.blue), transparent: true, opacity: 0.06 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 24), coreMat);
  globeGroup.add(core);

  // ---- Cincin orbit dengan satelit ----
  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);

  const orbitDefs = [
    { radius: 2.9, tilt: [0.55, 0.15, 0.1], speed: 0.35, colorKey: 'blue', size: 0.075 },
    { radius: 3.35, tilt: [-0.35, 0.85, 0.2], speed: -0.24, colorKey: 'gold', size: 0.06 },
    { radius: 3.75, tilt: [0.15, -0.55, 0.4], speed: 0.18, colorKey: 'cyan', size: 0.065 },
  ];
  const orbits = [];

  orbitDefs.forEach((def, i) => {
    const curvePts = [];
    const segments = 96;
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      curvePts.push(new THREE.Vector3(Math.cos(a) * def.radius, Math.sin(a) * def.radius, 0));
    }
    const ringGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    const ringMat = new THREE.LineBasicMaterial({ color: new THREE.Color(palette[def.colorKey]), transparent: true, opacity: 0.28 });
    const ring = new THREE.LineLoop(ringGeo, ringMat);
    ring.rotation.set(def.tilt[0], def.tilt[1], def.tilt[2]);
    orbitGroup.add(ring);

    const satMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(palette[def.colorKey]) });
    const sat = new THREE.Mesh(new THREE.SphereGeometry(def.size, 16, 16), satMat);
    ring.add(sat);

    orbits.push({ ring, sat, ringMat, satMat, radius: def.radius, angle: (i / orbitDefs.length) * Math.PI * 2, speed: def.speed, colorKey: def.colorKey });
  });

  function applyPalette() {
    palette = currentPalette();
    wireMat.color.set(palette.blue);
    pointsMat.color.set(palette.cyan);
    coreMat.color.set(palette.blue);
    orbits.forEach(o => {
      o.ringMat.color.set(palette[o.colorKey]);
      o.satMat.color.set(palette[o.colorKey]);
    });
  }
  window.addEventListener('themechange', applyPalette);

  // ---- Parallax halus mengikuti posisi kursor (desktop) ----
  let targetRotX = 0;
  let targetRotY = 0;
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetRotY = nx * 0.25;
    targetRotX = ny * 0.15;
  });

  function renderFrame() {
    renderer.render(scene, camera);
  }

  let rafId = null;
  function animate() {
    globeGroup.rotation.y += 0.0026;
    globeGroup.rotation.x += 0.00035;

    globeGroup.rotation.y += (targetRotY - globeGroup.rotation.y) * 0.01;
    globeGroup.rotation.x += (targetRotX * 0.3 - globeGroup.rotation.x) * 0.01;

    orbits.forEach(o => {
      o.angle += o.speed * 0.012;
      o.sat.position.set(Math.cos(o.angle) * o.radius, Math.sin(o.angle) * o.radius, 0);
    });

    renderFrame();
    rafId = requestAnimationFrame(animate);
  }

  if (prefersReducedMotion) {
    renderFrame();
  } else {
    animate();
  }

  function handleResize() {
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    if (prefersReducedMotion) renderFrame();
  }
  window.addEventListener('resize', handleResize);

  // Hentikan animasi saat tab tidak terlihat, hemat baterai/CPU.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !prefersReducedMotion && !rafId) {
      animate();
    }
  });
})();
