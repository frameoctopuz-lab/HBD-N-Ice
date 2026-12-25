(() => {
  // Stage elements
  const cakeStage = document.getElementById('cake-stage');
  const candle2 = document.getElementById('candle-2');
  const candle6 = document.getElementById('candle-6');
  const cakeSubtitle = document.getElementById('cake-subtitle');
  const cakeControls = document.getElementById('cake-controls');
  const cakeHintText = document.getElementById('cake-hint-text');
  const cakeNext = document.getElementById('cake-next');
  const toEnvelopeBtn = document.getElementById('to-envelope-btn');

  const envelopeStage = document.getElementById('envelope-stage');
  const envelopeBtn = document.getElementById('envelope-btn');
  const envelope = document.getElementById('envelope');

  const letterStage = document.getElementById('letter-stage');
  const fireworkBtn = document.getElementById('firework-btn');
  const playfulToast = document.getElementById('playful-toast');

  const floatingLayer = document.getElementById('floating-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  let blownCount = 0;
  let isOpened = false;
  let isTransitioning = false;
  let toastIndex = 0;
  let toastTimer = null;

  const playfulMessages = [
    'แอบยิ้มอยู่ล่ะสิ รู้นะ 😏',
    'โตขึ้นอีกปีแล้ว แต่ยังน่ารักเหมือนเดิมเลย 🌷',
    'ขอให้ปีนี้กดบัตรคอนได้ตลอดเลย! 🎫',
    'ขอให้ปีนี้มีแต่เรื่องดีๆ เข้ามาเยอะๆ 🍰',
    'วันนี้เป็นวันของหนู ยิ้มเยอะๆ เลย! 🎉'
  ];

  // ===========================
  // Web Audio API: HBD Music Box
  // ===========================
  let audioCtx = null;
  let isHbdPlaying = false;
  let hbdLoopTimer = null;
  const hbdStepTimers = [];

  const NOTE = {
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    C6: 1046.5
  };

  const hbdMelody = [
    [NOTE.G4, 0.75], [NOTE.G4, 0.25], [NOTE.A4, 1], [NOTE.G4, 1], [NOTE.C5, 1], [NOTE.B4, 2],
    [NOTE.G4, 0.75], [NOTE.G4, 0.25], [NOTE.A4, 1], [NOTE.G4, 1], [NOTE.D5, 1], [NOTE.C5, 2],
    [NOTE.G4, 0.75], [NOTE.G4, 0.25], [NOTE.G5, 1], [NOTE.E5, 1], [NOTE.C5, 1], [NOTE.B4, 1], [NOTE.A4, 1.5],
    [NOTE.F5, 0.75], [NOTE.F5, 0.25], [NOTE.E5, 1], [NOTE.C5, 1], [NOTE.D5, 1], [NOTE.C5, 2.2]
  ];

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playMusicBoxNote(freq, durationSec) {
    if (!audioCtx || !isHbdPlaying) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const overtoneGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(durationSec * 1.45, 0.65));

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.032, now + 0.015);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + Math.max(durationSec * 1.5, 0.7));
    overtone.stop(now + 0.32);
  }

  function clearHbdTimers() {
    clearTimeout(hbdLoopTimer);
    while (hbdStepTimers.length) {
      clearTimeout(hbdStepTimers.pop());
    }
  }

  function scheduleHbdLoop() {
    if (!isHbdPlaying) return;
    clearHbdTimers();
    const beatMs = 430;
    let offsetMs = 40;

    hbdMelody.forEach(([freq, beats]) => {
      const durSec = (beats * beatMs) / 1000;
      const t = setTimeout(() => playMusicBoxNote(freq, durSec), offsetMs);
      hbdStepTimers.push(t);
      offsetMs += beats * beatMs;
    });

    hbdLoopTimer = setTimeout(() => {
      if (isHbdPlaying) scheduleHbdLoop();
    }, offsetMs + 600);
  }

  function startHbdMusic() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio || isHbdPlaying) return;
    if (ctxAudio.state === 'suspended') {
      ctxAudio.resume().then(() => {
        if (!isHbdPlaying && ctxAudio.state === 'running') {
          isHbdPlaying = true;
          scheduleHbdLoop();
        }
      }).catch(() => {});
      return;
    }
    isHbdPlaying = true;
    scheduleHbdLoop();
  }

  startHbdMusic();
  const unlockAutoplay = () => {
    if (!isHbdPlaying) {
      startHbdMusic();
    }
    if (isHbdPlaying) {
      window.removeEventListener('pointerdown', unlockAutoplay);
      window.removeEventListener('touchstart', unlockAutoplay);
    }
  };
  window.addEventListener('pointerdown', unlockAutoplay, { passive: true });
  window.addEventListener('touchstart', unlockAutoplay, { passive: true });

  // ===========================
  // Ambient Floating Icons (Warm & Subtle)
  // ===========================
  const ambientSymbols = ['✦', '·', '✧', '♡'];
  const ambientColors = ['#d4a59a', '#cfa36b', '#cbb5a3', '#c88c88'];

  function spawnAmbientSymbol() {
    const el = document.createElement('span');
    el.className = 'ambient-float';
    el.textContent = ambientSymbols[Math.floor(Math.random() * ambientSymbols.length)];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${11 + Math.random() * 12}px`;
    el.style.color = ambientColors[Math.floor(Math.random() * ambientColors.length)];
    el.style.setProperty('--sway', `${(Math.random() - 0.5) * 50}px`);
    const duration = 10 + Math.random() * 8;
    el.style.animationDuration = `${duration}s`;
    floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), duration * 1000);
  }

  for (let i = 0; i < 6; i++) {
    setTimeout(spawnAmbientSymbol, i * 700);
  }
  setInterval(spawnAmbientSymbol, 1600);

  // ===========================
  // Canvas Fireworks & Sparkles (Warm Champagne / Dusty Rose)
  // ===========================
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const palette = [
    '#cfa36b',
    '#e3c39d',
    '#d48c84',
    '#e8b9a8',
    '#f2dec8',
    '#b86f6d',
    '#fffdf9'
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

  function createBurst(x, y, count = 40, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (2.2 + Math.random() * 5.0) * power;
      const isHeart = Math.random() < 0.14;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2 * power,
        size: isHeart ? 5.5 + Math.random() * 4.5 : 2.4 + Math.random() * 3.6,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: 0.012 + Math.random() * 0.012,
        gravity: 0.085,
        drag: 0.972,
        shape: isHeart ? 'heart' : Math.random() < 0.45 ? 'confetti' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18
      });
    }
  }

  function launchCelebrationShow() {
    const spots = [
      { x: width * 0.5, y: height * 0.34, count: 52, power: 1.15, delay: 0 },
      { x: width * 0.24, y: height * 0.26, count: 38, power: 1.0, delay: 220 },
      { x: width * 0.76, y: height * 0.28, count: 38, power: 1.0, delay: 420 },
      { x: width * 0.38, y: height * 0.2, count: 34, power: 0.95, delay: 680 },
      { x: width * 0.64, y: height * 0.22, count: 42, power: 1.05, delay: 920 }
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
  // Toast Helpers
  // ===========================
  function showToastMessage(msg) {
    playfulToast.textContent = msg;
    playfulToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      playfulToast.classList.remove('show');
    }, 3600);
  }

  function showPlayfulToast() {
    const msg = playfulMessages[toastIndex % playfulMessages.length];
    toastIndex += 1;
    showToastMessage(msg);
  }

  // ===========================
  // Stage 1: Blow Number Candles One by One
  // ===========================
  function handleCandleBlow(candleEl) {
    if (candleEl.classList.contains('is-blown')) return;

    if (!isHbdPlaying) {
      startHbdMusic();
    }

    candleEl.classList.add('is-blown');
    candleEl.disabled = true;
    blownCount += 1;

    const rect = candleEl.getBoundingClientRect();
    createBurst(rect.left + rect.width / 2, rect.top + 14, 24, 0.78);

    if (blownCount === 1) {
      cakeHintText.textContent = 'เหลืออีกเล่มนึงนะ 🕯️';
    } else if (blownCount >= 2) {
      cakeSubtitle.textContent = 'เย้! ขอให้คำอธิษฐานเป็นจริงทุกข้อนะ ✨';
      cakeControls.classList.add('hidden');
      setTimeout(() => launchCelebrationShow(), 200);
      setTimeout(() => {
        cakeNext.classList.remove('hidden');
      }, 650);
    }
  }

  candle2.addEventListener('click', () => handleCandleBlow(candle2));
  candle6.addEventListener('click', () => handleCandleBlow(candle6));

  toEnvelopeBtn.addEventListener('click', () => {
    if (isTransitioning) return;
    isTransitioning = true;
    cakeStage.classList.add('fade-out');

    setTimeout(() => {
      cakeStage.classList.add('hidden');
      cakeStage.classList.remove('fade-out');
      envelopeStage.classList.remove('hidden');
      envelopeStage.setAttribute('aria-hidden', 'false');
      isTransitioning = false;
    }, 440);
  });

  // ===========================
  // Stage 2: Envelope Interactions
  // ===========================
  envelopeBtn.addEventListener('click', () => {
    if (isTransitioning || isOpened) return;
    isTransitioning = true;

    const rect = envelopeBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    envelope.classList.add('is-open');
    createBurst(cx, cy, 44, 1.0);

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

  // ===========================
  // Stage 3: Letter Interactions
  // ===========================
  fireworkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    launchCelebrationShow();
    showPlayfulToast();
  });

  // Tap anywhere after opening to pop a mini firework
  document.addEventListener('pointerdown', (e) => {
    if (!isOpened) return;
    if (e.target.closest('button')) return;
    createBurst(e.clientX, e.clientY, 24, 0.85);
  });
})();
