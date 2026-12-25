(() => {
  // Stage elements
  const darkStage = document.getElementById('dark-stage');
  const lightSwitchBtn = document.getElementById('light-switch-btn');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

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

  const floatingLayer = document.getElementById('floating-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  let isLit = false;
  let blownCount = 0;
  let isOpened = false;
  let isTransitioning = false;

  // ===========================
  // Web Audio Engine
  // ===========================
  let audioCtx = null;
  let isHbdPlaying = false;
  let hbdLoopTimer = null;
  const hbdStepTimers = [];

  let isWarmBgmPlaying = false;
  let warmBgmTimer = null;
  const warmBgmStepTimers = [];

  const NOTE = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98
  };

  // Classic "Happy Birthday" Music Box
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
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(durationSec * 1.45, 0.65));

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.03, now + 0.015);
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

  // ===========================
  // Envelope Open Sound Effect (Paper Whoosh + Magical Harp Chime)
  // ===========================
  function playEnvelopeOpenSfx() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;

    // 1. Soft paper rustle / whoosh
    const bufferSize = Math.floor(ctxAudio.sampleRate * 0.28);
    const noiseBuffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctxAudio.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.24);
    filter.Q.value = 1.4;

    const noiseGain = ctxAudio.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.075, now + 0.06);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctxAudio.destination);
    noise.start(now);

    // 2. Ascending warm harp / celesta sparkle chime
    const chimeNotes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.B5, NOTE.D6, NOTE.G6];
    chimeNotes.forEach((freq, idx) => {
      const startAt = now + 0.09 + idx * 0.075;
      const osc = ctxAudio.createOscillator();
      const harmonic = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, startAt);

      const hGain = ctxAudio.createGain();
      hGain.gain.value = 0.18;

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.11 - idx * 0.008, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.15);

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(ctxAudio.destination);

      osc.start(startAt);
      harmonic.start(startAt);
      osc.stop(startAt + 1.2);
      harmonic.stop(startAt + 1.2);
    });
  }

  // ===========================
  // Emotional Warm Piano BGM (Plays gently while reading the card)
  // ===========================
  function playWarmPianoTone(freq, volume = 0.06, duration = 2.6, isMelody = false) {
    if (!audioCtx || !isWarmBgmPlaying) return;
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * (isMelody ? 2 : 1.0015), now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.value = isMelody ? 0.14 : 0.35;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isMelody ? 2200 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + (isMelody ? 0.035 : 0.12));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  // Tender, heartfelt 8-bar progression in C Major (Fmaj7 -> G6 -> Em7 -> Am7 -> Dm7 -> G7 -> Cmaj7 -> Cmaj9)
  const warmProgression = [
    { bass: NOTE.F3, chord: [NOTE.C4, NOTE.E4, NOTE.A4], melody: [[0.4, NOTE.E5], [1.6, NOTE.D5], [2.4, NOTE.C5]] },
    { bass: NOTE.G3, chord: [NOTE.D4, NOTE.G4, NOTE.B4], melody: [[0.4, NOTE.D5], [1.8, NOTE.B4]] },
    { bass: NOTE.E3, chord: [NOTE.B3, NOTE.E4, NOTE.G4], melody: [[0.4, NOTE.G5], [1.5, NOTE.E5], [2.3, NOTE.D5]] },
    { bass: NOTE.A3, chord: [NOTE.E4, NOTE.G4, NOTE.C5], melody: [[0.4, NOTE.C5], [1.8, NOTE.A4]] },
    { bass: NOTE.D3, chord: [NOTE.A3, NOTE.D4, NOTE.F4], melody: [[0.4, NOTE.A4], [1.4, NOTE.C5], [2.3, NOTE.E5]] },
    { bass: NOTE.G3, chord: [NOTE.B3, NOTE.D4, NOTE.F4], melody: [[0.4, NOTE.D5], [1.7, NOTE.B4]] },
    { bass: NOTE.C3, chord: [NOTE.G3, NOTE.C4, NOTE.E4], melody: [[0.4, NOTE.E5], [1.6, NOTE.G5], [2.5, NOTE.E5]] },
    { bass: NOTE.C3, chord: [NOTE.G3, NOTE.B3, NOTE.D4, NOTE.E4], melody: [[0.6, NOTE.C5]] }
  ];

  function clearWarmBgmTimers() {
    clearTimeout(warmBgmTimer);
    while (warmBgmStepTimers.length) {
      clearTimeout(warmBgmStepTimers.pop());
    }
  }

  function scheduleWarmBgmLoop() {
    if (!isWarmBgmPlaying) return;
    clearWarmBgmTimers();

    const barMs = 3400;
    warmProgression.forEach((bar, barIdx) => {
      const barStart = barIdx * barMs;

      // Soft bass note
      warmBgmStepTimers.push(setTimeout(() => {
        playWarmPianoTone(bar.bass, 0.055, 3.2, false);
      }, barStart));

      // Gentle rolled chord arpeggio
      bar.chord.forEach((freq, nIdx) => {
        warmBgmStepTimers.push(setTimeout(() => {
          playWarmPianoTone(freq, 0.042, 2.8, false);
        }, barStart + 120 + nIdx * 170));
      });

      // Delicate heartfelt upper melody
      bar.melody.forEach(([secOffset, freq]) => {
        warmBgmStepTimers.push(setTimeout(() => {
          playWarmPianoTone(freq, 0.068, 2.1, true);
        }, barStart + secOffset * 1000));
      });
    });

    warmBgmTimer = setTimeout(() => {
      if (isWarmBgmPlaying) scheduleWarmBgmLoop();
    }, warmProgression.length * barMs + 200);
  }

  function startWarmReadingBgm() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio || isWarmBgmPlaying) return;
    isWarmBgmPlaying = true;
    scheduleWarmBgmLoop();
  }

  // ===========================
  // Ambient Floating Icons
  // ===========================
  const ambientSymbols = ['✦', '·', '✧', '♡'];
  const ambientColors = ['#d4a59a', '#cfa36b', '#cbb5a3', '#c88c88'];

  function spawnAmbientSymbol() {
    if (!isLit) return;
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

  setInterval(spawnAmbientSymbol, 1600);

  // ===========================
  // Canvas Fireworks & Sparkles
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
  // Stage 0: Turn On The Lights
  // ===========================
  lightSwitchBtn.addEventListener('click', () => {
    if (isLit) return;
    isLit = true;

    startHbdMusic();

    lightSwitchBtn.classList.add('is-lit');
    document.body.classList.remove('is-dark');
    if (themeColorMeta) themeColorMeta.setAttribute('content', '#FAF6F1');

    const rect = lightSwitchBtn.getBoundingClientRect();
    createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34, 0.95);

    setTimeout(() => {
      darkStage.classList.add('fade-out');
    }, 320);

    setTimeout(() => {
      darkStage.classList.add('hidden');
      darkStage.setAttribute('aria-hidden', 'true');
      cakeStage.classList.remove('hidden');
      cakeStage.setAttribute('aria-hidden', 'false');
      for (let i = 0; i < 5; i++) {
        setTimeout(spawnAmbientSymbol, i * 450);
      }
    }, 820);
  });

  // ===========================
  // Stage 1: Blow Number Candles One by One
  // ===========================
  function handleCandleBlow(candleEl) {
    if (candleEl.classList.contains('is-blown')) return;

    if (!isHbdPlaying && !isOpened) {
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

    // 1. Stop HBD music box immediately
    stopHbdMusic();

    // 2. Play paper open + magical harp chime SFX
    playEnvelopeOpenSfx();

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

      // 3. Start tender, warm piano BGM for reading the card
      startWarmReadingBgm();
    }, 920);
  });

  // Tap anywhere after opening to pop a mini firework
  document.addEventListener('pointerdown', (e) => {
    if (!isOpened) return;
    if (e.target.closest('button')) return;
    createBurst(e.clientX, e.clientY, 24, 0.85);
  });
})();
