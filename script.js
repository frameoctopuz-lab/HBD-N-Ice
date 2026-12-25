(() => {
  const envelopeStage = document.getElementById('envelope-stage');
  const envelopeBtn = document.getElementById('envelope-btn');
  const envelope = document.getElementById('envelope');
  const letterStage = document.getElementById('letter-stage');
  const fireworkBtn = document.getElementById('firework-btn');
  const replayBtn = document.getElementById('replay-btn');
  const lyknEggBtn = document.getElementById('lykn-egg-btn');
  const trackTitle = document.getElementById('track-title');
  const playfulToast = document.getElementById('playful-toast');
  const floatingLayer = document.getElementById('floating-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  let isOpened = false;
  let isTransitioning = false;
  let toastIndex = 0;
  let trackIndex = 0;
  let toastTimer = null;

  const playfulMessages = [
    'แอบยิ้มอยู่ล่ะสิ รู้นะ 😏✨',
    '26 แล้วนะ แต่ความน่ารักยังโฮ่ง! เหมือนเดิม 🐺🎀',
    'ขอให้ปีนี้กดบัตรคอน LYKN ติดขอบเวทีทุกงาน! 🎫✨',
    'LYKYOU นะ… หมายถึงขอให้มีความสุขในฐานะชาว LYKYOU ไง 😜💗',
    'ขอให้ปีนี้ชีวิตฉ่ำๆ มีแต่ของอร่อยเข้ามาเยอะๆ 🍰💖',
    'Happy 26th Birthday นะหนูไอซ์ 🎂✨'
  ];

  const lyknTracks = [
    {
      title: 'LYKYOU — LYKN 🎵',
      toast: 'ชื่อแฟนด้อมแปลว่าอะไรน้า… Like You รึเปล่านะ 🤫💗'
    },
    {
      title: 'แอบรักไม่ทำให้ใครตาย — LYKN 🎵',
      toast: 'เพลงนี้เพราะดีนะ ไม่ได้บอกใบ้อะไรเลยจริงๆ 😜🐺'
    },
    {
      title: 'ฉ่ำ (CHARM) — LYKN 🎵',
      toast: 'ขอให้ปีนี้ของหนูฉ่ำไปด้วยเรื่องดีๆ ทุกวันเลยนะ ✨'
    },
    {
      title: 'หยอกไม่หลอก — LYKN 🎵',
      toast: 'หยอกเฉยๆ นะ แต่ที่อวยพรอะตั้งใจจริง 💖'
    }
  ];

  // ===========================
  // Ambient Floating Icons
  // ===========================
  const ambientSymbols = ['♡', '✦', '❀', '♥', '✧'];
  const ambientColors = ['#f4a7be', '#e88aa8', '#f2b89b', '#e5a4cb', '#e9b872'];

  function spawnAmbientSymbol() {
    const el = document.createElement('span');
    el.className = 'ambient-float';
    el.textContent = ambientSymbols[Math.floor(Math.random() * ambientSymbols.length)];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${12 + Math.random() * 14}px`;
    el.style.color = ambientColors[Math.floor(Math.random() * ambientColors.length)];
    el.style.setProperty('--sway', `${(Math.random() - 0.5) * 60}px`);
    const duration = 9 + Math.random() * 8;
    el.style.animationDuration = `${duration}s`;
    floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), duration * 1000);
  }

  for (let i = 0; i < 8; i++) {
    setTimeout(spawnAmbientSymbol, i * 600);
  }
  setInterval(spawnAmbientSymbol, 1300);

  // ===========================
  // Canvas Fireworks & Hearts
  // ===========================
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const palette = [
    '#ff85a2',
    '#f4a7be',
    '#ffd166',
    '#ffadad',
    '#ffc6ff',
    '#ffd6a5',
    '#e26d93',
    '#ffffff'
  ];

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function createBurst(x, y, count = 42, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (2.2 + Math.random() * 5.2) * power;
      const isHeart = Math.random() < 0.24;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2 * power,
        size: isHeart ? 6 + Math.random() * 5 : 2.5 + Math.random() * 3.8,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.012 + Math.random() * 0.012,
        gravity: 0.085,
        drag: 0.972,
        shape: isHeart ? 'heart' : Math.random() < 0.4 ? 'confetti' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18
      });
    }
  }

  function launchCelebrationShow() {
    const spots = [
      { x: width * 0.5, y: height * 0.34, count: 55, power: 1.15, delay: 0 },
      { x: width * 0.24, y: height * 0.26, count: 40, power: 1.0, delay: 220 },
      { x: width * 0.76, y: height * 0.28, count: 40, power: 1.0, delay: 420 },
      { x: width * 0.38, y: height * 0.2, count: 36, power: 0.95, delay: 680 },
      { x: width * 0.64, y: height * 0.22, count: 44, power: 1.05, delay: 920 }
    ];
    spots.forEach((s) => {
      setTimeout(() => createBurst(s.x, s.y, s.count, s.power), s.delay);
    });
  }

  function drawHeart(x, y, size, rotation, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    const topCurve = size * 0.3;
    ctx.moveTo(0, topCurve);
    ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurve);
    ctx.bezierCurveTo(-size / 2, (size + topCurve) / 2, 0, (size + topCurve) / 1.25, 0, size);
    ctx.bezierCurveTo(0, (size + topCurve) / 1.25, size / 2, (size + topCurve) / 2, size / 2, topCurve);
    ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurve);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02) {
        particles.splice(i, 1);
        continue;
      }

      if (p.shape === 'heart') {
        drawHeart(p.x, p.y, p.size, p.rotation, p.color, p.alpha);
      } else if (p.shape === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  // ===========================
  // Interactions
  // ===========================
  function showToastMessage(msg) {
    playfulToast.textContent = msg;
    playfulToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      playfulToast.classList.remove('show');
    }, 3800);
  }

  function showPlayfulToast() {
    const msg = playfulMessages[toastIndex % playfulMessages.length];
    toastIndex += 1;
    showToastMessage(msg);
  }

  envelopeBtn.addEventListener('click', (e) => {
    if (isTransitioning || isOpened) return;
    isTransitioning = true;

    const rect = envelopeBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    envelope.classList.add('is-open');
    createBurst(cx, cy, 48, 1.05);

    setTimeout(() => {
      envelopeStage.classList.add('fade-out');
    }, 520);

    setTimeout(() => {
      envelopeStage.classList.add('hidden');
      envelopeStage.classList.remove('fade-out');
      letterStage.classList.remove('hidden');
      letterStage.setAttribute('aria-hidden', 'false');
      isOpened = true;
      isTransitioning = false;
      launchCelebrationShow();
    }, 920);
  });

  fireworkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    launchCelebrationShow();
    showPlayfulToast();
  });

  if (lyknEggBtn) {
    lyknEggBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = lyknTracks[trackIndex % lyknTracks.length];
      trackIndex += 1;
      trackTitle.textContent = item.title;
      showToastMessage(item.toast);
      const rect = lyknEggBtn.getBoundingClientRect();
      createBurst(rect.left + rect.width / 2, rect.top, 30, 0.9);
    });
  }

  replayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isTransitioning) return;
    isOpened = false;
    playfulToast.classList.remove('show');
    letterStage.classList.add('hidden');
    letterStage.setAttribute('aria-hidden', 'true');
    envelope.classList.remove('is-open');
    envelopeStage.classList.remove('hidden');
  });

  // Tap anywhere after opening to pop a mini pastel firework
  document.addEventListener('pointerdown', (e) => {
    if (!isOpened) return;
    if (e.target.closest('button')) return;
    createBurst(e.clientX, e.clientY, 26, 0.85);
  });
})();
