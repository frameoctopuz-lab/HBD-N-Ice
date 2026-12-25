(() => {
  // Stage elements
  const cakeStage = document.getElementById('cake-stage');
  const cakeBtn = document.getElementById('cake-btn');
  const cakeScene = document.getElementById('cake-scene');
  const cakeSubtitle = document.getElementById('cake-subtitle');
  const cakeControls = document.getElementById('cake-controls');
  const cakeNext = document.getElementById('cake-next');
  const toEnvelopeBtn = document.getElementById('to-envelope-btn');

  const envelopeStage = document.getElementById('envelope-stage');
  const envelopeBtn = document.getElementById('envelope-btn');
  const envelope = document.getElementById('envelope');

  const letterStage = document.getElementById('letter-stage');
  const fireworkBtn = document.getElementById('firework-btn');
  const replayBtn = document.getElementById('replay-btn');
  const playfulToast = document.getElementById('playful-toast');
  const ytPlayer = document.getElementById('yt-player');
  const ytPills = document.querySelectorAll('.yt-pill');

  const floatingLayer = document.getElementById('floating-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  let isBlown = false;
  let isOpened = false;
  let isTransitioning = false;
  let toastIndex = 0;
  let toastTimer = null;

  const playfulMessages = [
    'แอบยิ้มอยู่ล่ะสิ รู้นะ 😏✨',
    '26 แล้วนะ แต่ยังน่ารักเหมือนเดิมเลย 🎀',
    'ขอให้ปีนี้กดบัตรคอนได้ตลอด ไม่นกสักงาน! 🎫✨',
    'ขอให้ปีนี้มีแต่เรื่องดีๆ (และของอร่อย) เข้ามาเยอะๆ 🍰',
    'วันนี้เป็นวันของหนู เต็มที่เลย! 🎉💖',
    'Happy 26th Birthday นะหนูไอซ์ 🎂✨'
  ];

  // Verified official RISER MUSIC YouTube video IDs
  const lyknTracks = [
    {
      id: 'kWm-prKFnok',
      toast: 'เพลงนี้ความหมายดีนะ… ชอบเหมือนกันปะ 🤫💗'
    },
    {
      id: 'ZlStESuBMhE',
      toast: 'เพลงนี้เพราะดีนะ ไม่ได้บอกใบ้อะไรเลยจริงๆ 😜✨'
    },
    {
      id: 'b0V35uxCnmY',
      toast: 'หยอกเฉยๆ นะ แต่ที่อวยพรอะตั้งใจจริง 💖'
    }
  ];

  // ===========================
  // Web Audio API: HBD Music Box
  // ===========================
  let audioCtx = null;
  let isHbdPlaying = false;
  let hbdLoopTimer = null;
  const hbdStepTimers = [];

  // Frequencies (Hz) in warm music-box register (C5 - C6)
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

  // Classic "Happy Birthday to You" melody [freq, beats]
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
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(durationSec * 1.45, 0.65));

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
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
        if (!isOpened && !isHbdPlaying && ctxAudio.state === 'running') {
          isHbdPlaying = true;
          scheduleHbdLoop();
        }
      }).catch(() => {});
      return;
    }
    isHbdPlaying = true;
    scheduleHbdLoop();
  }

  function stopHbdMusic() {
    isHbdPlaying = false;
    clearHbdTimers();
  }

  // Try auto-playing HBD music immediately on load; if mobile browser blocks autoplay,
  // automatically start on the very first touch/tap anywhere on the screen.
  startHbdMusic();
  const unlockAutoplay = () => {
    if (!isOpened && !isHbdPlaying) {
      startHbdMusic();
    }
    if (isHbdPlaying || isOpened) {
      window.removeEventListener('pointerdown', unlockAutoplay);
      window.removeEventListener('touchstart', unlockAutoplay);
    }
  };
  window.addEventListener('pointerdown', unlockAutoplay, { passive: true });
  window.addEventListener('touchstart', unlockAutoplay, { passive: true });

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
  // YouTube Player Helpers
  // ===========================
  function loadYouTubeTrack(index, autoplay = true) {
    const track = lyknTracks[index] || lyknTracks[0];
    const autoParam = autoplay ? 1 : 0;
    ytPlayer.src = `https://www.youtube.com/embed/${track.id}?autoplay=${autoParam}&playsinline=1&rel=0&modestbranding=1`;
    ytPills.forEach((pill, i) => {
      pill.classList.toggle('is-active', i === index);
    });
  }

  function stopYouTubeTrack() {
    ytPlayer.src = '';
  }

  // ===========================
  // Toast Helpers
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

  // ===========================
  // Stage 1: Cake Interactions
  // ===========================
  cakeBtn.addEventListener('click', () => {
    if (isBlown) return;
    isBlown = true;

    // Start HBD music box automatically if not already playing
    if (!isHbdPlaying) {
      startHbdMusic();
    }

    cakeScene.classList.add('is-blown');
    cakeSubtitle.textContent = 'เย้! 26 ขวบแล้ว ขอให้คำอธิษฐานเป็นจริงทุกข้อนะ ✨';
    cakeControls.classList.add('hidden');

    const rect = cakeBtn.getBoundingClientRect();
    createBurst(rect.left + rect.width / 2, rect.top + 60, 52, 1.1);
    setTimeout(() => launchCelebrationShow(), 250);

    setTimeout(() => {
      cakeNext.classList.remove('hidden');
    }, 650);
  });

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

    // Stop HBD music box so LYKN YouTube audio takes over cleanly
    stopHbdMusic();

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
      loadYouTubeTrack(0, true);
      launchCelebrationShow();
    }, 920);
  });

  // ===========================
  // Stage 3: Letter Interactions
  // ===========================
  ytPills.forEach((pill) => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(pill.dataset.track) || 0;
      loadYouTubeTrack(idx, true);
      showToastMessage(lyknTracks[idx].toast);
    });
  });

  fireworkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    launchCelebrationShow();
    showPlayfulToast();
  });

  replayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isTransitioning) return;

    stopYouTubeTrack();
    stopHbdMusic();

    isOpened = false;
    isBlown = false;
    playfulToast.classList.remove('show');

    letterStage.classList.add('hidden');
    letterStage.setAttribute('aria-hidden', 'true');
    envelope.classList.remove('is-open');
    envelopeStage.classList.add('hidden');
    envelopeStage.setAttribute('aria-hidden', 'true');

    cakeScene.classList.remove('is-blown');
    cakeSubtitle.textContent = 'อธิษฐานในใจ แล้วแตะที่เค้กเพื่อเป่าเทียนนะ 🕯️';
    cakeControls.classList.remove('hidden');
    cakeNext.classList.add('hidden');
    cakeStage.classList.remove('hidden');
    startHbdMusic();
  });

  // Tap anywhere after opening to pop a mini pastel firework
  document.addEventListener('pointerdown', (e) => {
    if (!isOpened) return;
    if (e.target.closest('button') || e.target.closest('.yt-box')) return;
    createBurst(e.clientX, e.clientY, 26, 0.85);
  });
})();
