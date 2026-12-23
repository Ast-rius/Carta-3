// Jardín animado de lirios blancos y rosas (tamaños variados y hojas 0-4)
const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const rand = (min, max) => min + Math.random() * (max - min);
const easeOut = t => 1 - Math.pow(1 - t, 3);

let width = 0, height = 0, dpr = 1, startTime = null;
let lilies = [], lightOrbs = [], driftingPetals = [];

// Paletas de lirios: blanco perla, rosa pastel, rosa rubor y rosa intenso suave.
const lilyPalettes = [
  { inner: '#fffef9', mid: '#fff7fb', outer: '#f7e6ee', speck: '#d48ca8', aura: 'rgba(255, 255, 255, 0.65)', petal: '#fff9fc' }, // Blanco
  { inner: '#fff7fb', mid: '#ffdce9', outer: '#f2a9c4', speck: '#b84f79', aura: 'rgba(255, 232, 242, 0.62)', petal: '#ffcfe2' }, // Rosa pastel
  { inner: '#fff0f6', mid: '#f8b9d2', outer: '#e37ca6', speck: '#99365e', aura: 'rgba(255, 214, 232, 0.58)', petal: '#f7b2ce' }, // Rosa rubor
  { inner: '#fffafd', mid: '#f4d9e8', outer: '#e9b2cc', speck: '#b36688', aura: 'rgba(255, 240, 248, 0.60)', petal: '#f9e3ee' }  // Blanco-rosado
];

function makeLilySprite(size, palette) {
  const off = document.createElement('canvas');
  off.width = off.height = size;
  const c = off.getContext('2d');
  const center = size / 2;
  c.save();
  c.translate(center, center);

  // Halo luminoso detrás de cada lirio.
  const aura = c.createRadialGradient(0, 0, size * 0.06, 0, 0, size * 0.5);
  aura.addColorStop(0, palette.aura);
  aura.addColorStop(0.65, 'rgba(255, 224, 238, 0.22)');
  aura.addColorStop(1, 'rgba(255, 224, 238, 0)');
  c.fillStyle = aura;
  c.beginPath();
  c.arc(0, 0, size * 0.5, 0, Math.PI * 2);
  c.fill();

  // 6 pétalos puntiagudos en 2 verticilos (3 atrás y 3 adelante), clásicos del lirio.
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate((Math.PI * 2 * i / 3) + (layer === 1 ? Math.PI / 3 : 0));
      const len = size * (layer === 0 ? 0.44 : 0.41);
      const wid = size * (layer === 0 ? 0.145 : 0.13);

      const grad = c.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, '#c8d67a'); // toque verde-crema en el corazón del pétalo
      grad.addColorStop(0.18, palette.inner);
      grad.addColorStop(0.62, palette.mid);
      grad.addColorStop(1, palette.outer);

      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-wid, -len * 0.28, -wid * 0.92, -len * 0.72, 0, -len);
      c.bezierCurveTo(wid * 0.92, -len * 0.72, wid, -len * 0.28, 0, 0);
      c.fillStyle = grad;
      c.shadowColor = 'rgba(199, 107, 145, 0.22)';
      c.shadowBlur = size * 0.025;
      c.fill();

      // Nervadura central delicada.
      c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      c.lineWidth = Math.max(1, size * 0.008);
      c.beginPath();
      c.moveTo(0, -size * 0.03);
      c.lineTo(0, -len * 0.88);
      c.stroke();

      // Pequeñas pecas cerca del centro.
      c.fillStyle = palette.speck;
      for (let s = 0; s < 5; s++) {
        c.beginPath();
        c.arc(rand(-wid * 0.28, wid * 0.28), -rand(len * 0.18, len * 0.46), size * 0.006, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  // Estambres con anteras doradas/anaranjadas.
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i / 6) + 0.22;
    const ex = Math.cos(a) * size * 0.14;
    const ey = Math.sin(a) * size * 0.14;
    c.strokeStyle = '#d9d08c';
    c.lineWidth = size * 0.01;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(ex * 0.55, ey * 0.55, ex, ey);
    c.stroke();

    c.save();
    c.translate(ex, ey);
    c.rotate(a + 0.6);
    c.fillStyle = '#d4822a';
    c.beginPath();
    c.ellipse(0, 0, size * 0.022, size * 0.009, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Pistilo central.
  c.fillStyle = '#b9c96f';
  c.beginPath();
  c.arc(0, 0, size * 0.026, 0, Math.PI * 2);
  c.fill();

  c.restore();
  return off;
}

const lilySprites = lilyPalettes.map(p => makeLilySprite(240, p));

function createLeaves(count) {
  const presets = [
    { t: 0.30, side: -1, angle: -0.62, scale: 0.95 },
    { t: 0.52, side: 1,  angle: -0.48, scale: 1.05 },
    { t: 0.74, side: -1, angle: -0.74, scale: 0.88 },
    { t: 0.88, side: 1,  angle: -0.66, scale: 0.92 }
  ];
  const shuffled = [...presets].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(leaf => ({
    ...leaf,
    side: Math.random() < 0.25 ? -leaf.side : leaf.side,
    angle: leaf.angle + rand(-0.18, 0.18),
    scale: leaf.scale * rand(0.75, 1.25)
  }));
}

function createLily(x, y, baseScale, delay, forcedLeaves = null, paletteIdx = null) {
  const scale = baseScale * rand(0.88, 1.15);
  const leafCount = forcedLeaves !== null
    ? forcedLeaves
    : [0, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(Math.random() * 9)];
  const pIdx = paletteIdx !== null ? paletteIdx : Math.floor(Math.random() * lilySprites.length);

  return {
    x,
    y,
    scale,
    delay,
    phase: rand(0, Math.PI * 2),
    sway: rand(2, 6) * (0.75 + scale * 0.35),
    rotation: rand(-0.35, 0.35),
    stemLength: rand(44, 86) * scale,
    hasStem: scale > 0.44,
    leaves: createLeaves(leafCount),
    sprite: lilySprites[pIdx]
  };
}

function buildGarden() {
  const compact = width < 640 ? 0.76 : 1;
  const positions = [
    // Grandes / primer plano
    [0.05, 0.13, 1.12, 3, 0], [0.95, 0.14, 1.15, 4, 1], [0.07, 0.88, 1.20, 3, 2], [0.93, 0.86, 1.16, 2, 0],
    // Medianos
    [0.19, 0.07, 0.84, 2, 1], [0.34, 0.06, 0.78, 1, 0], [0.66, 0.07, 0.82, 3, 3], [0.81, 0.09, 0.88, 2, 2],
    [0.03, 0.46, 0.92, 4, 3], [0.97, 0.48, 0.95, 3, 0], [0.22, 0.94, 0.86, 2, 0], [0.50, 0.95, 0.94, 4, 1],
    [0.76, 0.93, 0.86, 1, 2], [0.14, 0.68, 0.78, 2, 1], [0.86, 0.67, 0.80, 3, 3],
    // Chicos / fondo
    [0.50, 0.05, 0.50, 1, 0], [0.14, 0.27, 0.54, 1, 2], [0.86, 0.27, 0.52, 0, 0], [0.10, 0.53, 0.48, 1, 1],
    [0.90, 0.54, 0.46, 2, 2], [0.26, 0.18, 0.42, 0, 3], [0.74, 0.19, 0.42, 1, 0], [0.21, 0.81, 0.52, 1, 3],
    [0.79, 0.80, 0.50, 0, 1], [0.38, 0.91, 0.56, 2, 2], [0.62, 0.91, 0.54, 1, 0], [0.05, 0.29, 0.64, 2, 1],
    [0.95, 0.31, 0.62, 1, 2], [0.31, 0.96, 0.38, 0, 1], [0.69, 0.96, 0.36, 0, 0]
  ];

  lilies = positions
    .map(([x, y, s, leaves, pIdx], i) => createLily(x * width, y * height, s * compact, i * 0.08, leaves, pIdx))
    .sort((a, b) => a.scale - b.scale);

  lightOrbs = Array.from({ length: 50 }, () => ({
    x: rand(0, width), y: rand(0, height), r: rand(16, 46), vy: rand(-12, -4), phase: rand(0, Math.PI * 2)
  }));
  driftingPetals = Array.from({ length: 40 }, () => ({
    x: rand(0, width), y: rand(0, height), vx: rand(-10, 12), vy: rand(9, 20),
    size: rand(4, 7.5), rot: rand(0, Math.PI * 2), spin: rand(-0.55, 0.55),
    color: lilyPalettes[Math.floor(Math.random() * lilyPalettes.length)].petal
  }));
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildGarden();
}

function drawStemAndLeaves(lily, t) {
  if (!lily.hasStem && lily.leaves.length === 0) return;
  const sway = Math.sin(t * 0.8 + lily.phase) * lily.sway;
  const len = lily.stemLength;

  ctx.save();
  ctx.translate(lily.x + sway, lily.y + 22 * lily.scale);

  if (lily.hasStem) {
    ctx.strokeStyle = '#5e8c56';
    ctx.lineWidth = Math.max(1.8, 3.8 * lily.scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-sway * 1.4, len * 0.55, 0, len);
    ctx.stroke();
  }

  // Hojas alargadas y estilizadas, características de los lirios.
  for (const leaf of lily.leaves) {
    const ls = lily.scale * leaf.scale;
    ctx.save();
    ctx.translate(leaf.side * 2, len * leaf.t);
    ctx.rotate(leaf.side * leaf.angle + Math.sin(t * 1.1 + lily.phase) * 0.05);
    ctx.fillStyle = leaf.side < 0 ? '#6e9d65' : '#82b077';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(leaf.side * 22 * ls, -11 * ls, leaf.side * 48 * ls, -3 * ls);
    ctx.quadraticCurveTo(leaf.side * 20 * ls, 9 * ls, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function render(now) {
  if (startTime === null) startTime = now;
  const t = (now - startTime) / 1000;
  ctx.clearRect(0, 0, width, height);

  // Brillo suave desde la parte superior.
  const glowTop = ctx.createRadialGradient(width * 0.5, 0, 20, width * 0.5, height * 0.25, Math.max(width, height) * 0.85);
  glowTop.addColorStop(0, 'rgba(255, 250, 253, 0.62)');
  glowTop.addColorStop(0.5, 'rgba(255, 224, 238, 0.18)');
  glowTop.addColorStop(1, 'rgba(255, 224, 238, 0)');
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, width, height);

  // Destellos nacarados flotantes.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const orb of lightOrbs) {
    orb.y += orb.vy * 0.016;
    if (orb.y < -50) { orb.y = height + 50; orb.x = rand(0, width); }
    const alpha = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.15 + orb.phase));
    const glow = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, orb.r);
    glow.addColorStop(0, `rgba(255, 245, 250, ${alpha + 0.18})`);
    glow.addColorStop(1, 'rgba(255, 210, 228, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Lirios ordenados de pequeños (fondo) a grandes (primer plano).
  for (const lily of lilies) {
    const appear = easeOut(Math.max(0, Math.min(1, (t - lily.delay) / 1.05)));
    if (!appear) continue;
    drawStemAndLeaves(lily, t);
    const sway = Math.sin(t * 0.8 + lily.phase) * lily.sway;
    const size = 116 * lily.scale * appear;
    ctx.save();
    ctx.globalAlpha = Math.min(1, appear * (0.76 + lily.scale * 0.28));
    ctx.translate(lily.x + sway, lily.y);
    ctx.rotate(lily.rotation + Math.sin(t * 0.5 + lily.phase) * 0.035);
    ctx.drawImage(lily.sprite, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // Pétalos blancos y rosas flotando.
  ctx.globalAlpha = 0.78;
  for (const petal of driftingPetals) {
    petal.x += petal.vx * 0.016;
    petal.y += petal.vy * 0.016;
    petal.rot += petal.spin * 0.016;
    if (petal.y > height + 15) { petal.y = -15; petal.x = rand(0, width); }
    if (petal.x > width + 15) petal.x = -15;
    if (petal.x < -15) petal.x = width + 15;
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.rot);
    ctx.fillStyle = petal.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.size, petal.size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(render);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(render);

// Apertura del sobre y navegación entre pantallas.
const envelopeBtn = document.getElementById('envelope');
const closeBtn = document.getElementById('close-letter');
const envelopeScreen = document.getElementById('envelope-screen');
const letterScreen = document.getElementById('letter-screen');
const musicBtn = document.getElementById('music-toggle');
let openTimer = null;

function showScreen(target) {
  envelopeScreen.classList.toggle('is-active', target === 'envelope');
  letterScreen.classList.toggle('is-active', target === 'letter');
}

envelopeBtn.addEventListener('click', () => {
  if (envelopeBtn.classList.contains('is-opening')) return;
  envelopeBtn.classList.add('is-opening');
  if (!isPlayingMusic && !userPausedMusic) startMusic().catch(() => {});
  clearTimeout(openTimer);
  openTimer = setTimeout(() => showScreen('letter'), 500);
});

closeBtn.addEventListener('click', () => {
  clearTimeout(openTimer);
  envelopeBtn.classList.remove('is-opening');
  showScreen('envelope');
});

// Nueva melodía romántica: arpegio delicado estilo arpa / caja de música en C - Am - F - G.
let audioCtx = null, synthTimer = null, isPlayingMusic = false, userPausedMusic = false;
const harpProgression = [
  { arp: [261.63, 329.63, 392.00, 523.25], melody: 659.25 }, // C
  { arp: [220.00, 261.63, 329.63, 440.00], melody: 587.33 }, // Am
  { arp: [174.61, 220.00, 261.63, 349.23], melody: 523.25 }, // F
  { arp: [196.00, 246.94, 293.66, 392.00], melody: 493.88 }, // G
  { arp: [261.63, 329.63, 392.00, 523.25], melody: 783.99 }, // C
  { arp: [220.00, 261.63, 329.63, 440.00], melody: 659.25 }, // Am
  { arp: [174.61, 220.00, 261.63, 349.23], melody: 587.33 }, // F
  { arp: [196.00, 246.94, 293.66, 392.00], melody: 523.25 }  // G
];
let barIndex = 0;

function syncMusicButton() {
  musicBtn.textContent = isPlayingMusic ? 'Pausar canción' : 'Reproducir canción';
}

function harpNote(frequency, startAt, duration, volume, type = 'sine') {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, startAt);
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.25), startAt + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.05);
}

function playHarpBar() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const bar = harpProgression[barIndex++ % harpProgression.length];
  bar.arp.forEach((freq, i) => {
    harpNote(freq, now + i * 0.28, 1.5, i === 0 ? 0.028 : 0.018, 'sine');
  });
  harpNote(bar.melody, now + 0.56, 1.65, 0.032, 'triangle');
  if (barIndex % 2 === 0) {
    harpNote(bar.melody * 1.25, now + 1.15, 1.1, 0.012, 'sine');
  }
}

async function startMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  clearInterval(synthTimer);
  playHarpBar();
  synthTimer = setInterval(playHarpBar, 1950);
  isPlayingMusic = true;
  userPausedMusic = false;
  syncMusicButton();
}

function stopMusic(byUser = false) {
  clearInterval(synthTimer);
  synthTimer = null;
  isPlayingMusic = false;
  if (byUser) userPausedMusic = true;
  syncMusicButton();
}

musicBtn.addEventListener('click', async () => {
  if (isPlayingMusic) stopMusic(true);
  else {
    userPausedMusic = false;
    await startMusic().catch(() => {});
  }
});

syncMusicButton();