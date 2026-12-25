(() => {
  // Stage elements
  const soundStage = document.getElementById('sound-stage');
  const switchStage = document.getElementById('switch-stage');
  const lightSwitchBtn = document.getElementById('light-switch-btn');
  const lightVeil = document.getElementById('light-veil');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const cakeStage = document.getElementById('cake-stage');
  const cakeScene = document.getElementById('cake-scene');
  const cakeTitle = document.getElementById('cake-title');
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
  const cardMascotLykyou = document.getElementById('card-mascot-lykyou');
  const saveCardBtn = document.getElementById('save-card-btn');
  const saveCardLabel = document.getElementById('save-card-label');
  const saveModal = document.getElementById('save-modal');
  const saveModalBackdrop = document.getElementById('save-modal-backdrop');
  const saveModalClose = document.getElementById('save-modal-close');
  const savePreviewImg = document.getElementById('save-preview-img');

  const floatingLayer = document.getElementById('floating-layer');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');

  let hasTurnedOffLight = false;
  let isRoomLit = true;
  let cakeReadyToBlow = false;
  let blownCount = 0;
  let isOpened = false;
  let isTransitioning = false;

  // ===========================
  // Web Audio Engine
  // ===========================
  let audioCtx = null;
  let hbdMasterGain = null;
  let isHbdPlaying = false;
  let hbdHasFinished = false;
  let hbdLoopCount = 0;
  const MAX_HBD_LOOPS = 1;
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

  function ensureHbdMasterGain() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return null;
    if (!hbdMasterGain) {
      hbdMasterGain = ctxAudio.createGain();
      hbdMasterGain.gain.value = 1;
      hbdMasterGain.connect(ctxAudio.destination);
    }
    return hbdMasterGain;
  }

  function playMusicBoxNote(freq, durationSec, volume = 0.14, tailMultiplier = 1.7) {
    if (!audioCtx || !isHbdPlaying) return;
    const master = ensureHbdMasterGain();
    if (!master) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const overtoneGain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const releaseSec = Math.max(durationSec * tailMultiplier, 0.68);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + releaseSec);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.21, now + 0.015);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + releaseSec + 0.08);
    overtone.stop(now + 0.45);
  }

  function clearHbdTimers() {
    clearTimeout(hbdLoopTimer);
    while (hbdStepTimers.length) {
      clearTimeout(hbdStepTimers.pop());
    }
  }

  // Progressive ritardando (slow-down) multipliers on the final phrase of loop 3
  const finalSlowFactors = {
    18: 1.12,
    19: 1.2,
    20: 1.3,
    21: 1.44,
    22: 1.62,
    23: 1.9,
    24: 2.45
  };

  function scheduleHbdLoop() {
    if (!isHbdPlaying) return;
    clearHbdTimers();

    hbdLoopCount += 1;
    const isFinalLoop = hbdLoopCount >= MAX_HBD_LOOPS;

    const baseBeatMs = 560;
    let offsetMs = 40;

    hbdMelody.forEach(([freq, beats], idx) => {
      const slowFactor = isFinalLoop ? (finalSlowFactors[idx] || 1) : 1;
      const stepMs = beats * baseBeatMs * slowFactor;
      const durSec = stepMs / 1000;

      // Gentle volume taper & longer music-box ring-out on the final slow ending
      let noteVol = 0.14;
      let tailMult = 1.7;
      if (isFinalLoop) {
        if (idx === 22) noteVol = 0.13;
        if (idx === 23) noteVol = 0.118;
        if (idx === 24) {
          noteVol = 0.105;
          tailMult = 2.0;
        }
      }

      const t = setTimeout(() => playMusicBoxNote(freq, durSec, noteVol, tailMult), offsetMs);
      hbdStepTimers.push(t);
      offsetMs += stepMs;
    });

    if (isFinalLoop) {
      hbdLoopTimer = setTimeout(() => {
        isHbdPlaying = false;
        hbdHasFinished = true;
      }, offsetMs + 600);
    } else {
      hbdLoopTimer = setTimeout(() => {
        if (isHbdPlaying) scheduleHbdLoop();
      }, offsetMs + 620);
    }
  }

  // Crisp wall-switch click when turning lights OFF
  function playSwitchOffSfx() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;
    const dur = 0.048;
    const bufferSize = Math.floor(ctxAudio.sampleRate * dur);
    const buffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / bufferSize) * 9);
    }

    const src = ctxAudio.createBufferSource();
    src.buffer = buffer;

    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.value = 2.4;

    const gain = ctxAudio.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctxAudio.destination);
    src.start(now);
  }

  // Light switch mechanical click + soft flicker ticks (when turning lights back ON)
  function playLightFlickerSfx() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;

    function playClick(offsetSec, freq, vol, dur) {
      const startAt = now + offsetSec;
      const bufferSize = Math.floor(ctxAudio.sampleRate * dur);
      const buffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / bufferSize) * 8);
      }

      const src = ctxAudio.createBufferSource();
      src.buffer = buffer;

      const filter = ctxAudio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, startAt);
      filter.Q.value = 2.2;

      const gain = ctxAudio.createGain();
      gain.gain.setValueAtTime(vol, startAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctxAudio.destination);
      src.start(startAt);
    }

    // Subtle bulb flicker ticks synced with visual flashes
    playClick(0.0, 1800, 0.14, 0.04);
    playClick(0.13, 2600, 0.055, 0.03);
    playClick(0.36, 2400, 0.07, 0.035);
    playClick(0.51, 2200, 0.05, 0.03);
    playClick(0.64, 1500, 0.08, 0.05);
  }

  function startHbdMusic(fadeInSec = 0) {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio || isHbdPlaying || hbdHasFinished) return;

    const begin = () => {
      if (isOpened || isHbdPlaying || hbdHasFinished) return;
      const master = ensureHbdMasterGain();
      if (master) {
        const now = ctxAudio.currentTime;
        master.gain.cancelScheduledValues(now);
        if (fadeInSec > 0) {
          master.gain.setValueAtTime(0.12, now);
          master.gain.linearRampToValueAtTime(1.0, now + fadeInSec);
        } else {
          master.gain.setValueAtTime(1.0, now);
        }
      }
      isHbdPlaying = true;
      hbdLoopCount = 0;
      scheduleHbdLoop();
    };

    if (ctxAudio.state === 'suspended') {
      ctxAudio.resume().then(() => {
        if (ctxAudio.state === 'running') begin();
      }).catch(() => {});
      return;
    }
    begin();
  }

  function stopHbdMusic() {
    isHbdPlaying = false;
    clearHbdTimers();
  }

  // ===========================
  // Candle Blow Sound Effect (Soft Breath Puff + Sparkle Chime)
  // ===========================
  function playCandleBlowSfx(isLastCandle = false) {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;

    // 1. Soft airy breath puff ("ฟู่~")
    const dur = 0.36;
    const bufferSize = Math.floor(ctxAudio.sampleRate * dur);
    const noiseBuffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctxAudio.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(840, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    filter.Q.value = 1.1;

    const noiseGain = ctxAudio.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.14, now + 0.055);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctxAudio.destination);
    noise.start(now);

    // 2. Delicate sparkle chime after puff (bigger warm arpeggio on the final candle)
    const chimeNotes = isLastCandle
      ? [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6]
      : [NOTE.E5, NOTE.A5];

    chimeNotes.forEach((freq, idx) => {
      const startAt = now + 0.14 + idx * 0.075;
      const osc = ctxAudio.createOscillator();
      const harmonic = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      const hGain = ctxAudio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, startAt);
      hGain.gain.value = 0.16;

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(isLastCandle ? 0.1 : 0.085, startAt + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + (isLastCandle ? 0.95 : 0.65));

      osc.connect(gain);
      harmonic.connect(hGain);
      hGain.connect(gain);
      gain.connect(ctxAudio.destination);

      osc.start(startAt);
      harmonic.start(startAt);
      osc.stop(startAt + 1.0);
      harmonic.stop(startAt + 1.0);
    });
  }

  // ===========================
  // Page Transition Sound Effect (Cake -> Envelope Stage)
  // ===========================
  function playPageTransitionSfx() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const now = ctxAudio.currentTime;

    // 1. Soft airy slide whoosh
    const dur = 0.24;
    const bufferSize = Math.floor(ctxAudio.sampleRate * dur);
    const noiseBuffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctxAudio.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + dur);
    filter.Q.value = 1.5;

    const noiseGain = ctxAudio.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.06, now + 0.06);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctxAudio.destination);
    noise.start(now);

    // 2. Warm ascending 3-note chime lift
    const notes = [NOTE.G5, NOTE.B5, NOTE.D6];
    notes.forEach((freq, idx) => {
      const startAt = now + 0.05 + idx * 0.085;
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.085 - idx * 0.008, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.72);

      osc.connect(gain);
      gain.connect(ctxAudio.destination);

      osc.start(startAt);
      osc.stop(startAt + 0.76);
    });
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
    if (!isRoomLit) return;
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

  function createCandleBlowFx(x, y) {
    // Soft airy puff particles drifting sideways & upward
    for (let i = 0; i < 14; i++) {
      const angle = -Math.PI * 0.65 + (Math.random() - 0.5) * 0.9;
      const speed = 1.4 + Math.random() * 2.8;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed - 0.6,
        vy: Math.sin(angle) * speed - 0.6,
        size: 3.5 + Math.random() * 4.5,
        color: Math.random() < 0.55 ? '#fffaf2' : '#e6d8cc',
        alpha: 0.68,
        decay: 0.018 + Math.random() * 0.012,
        gravity: -0.025,
        drag: 0.96,
        shape: 'circle',
        rotation: 0,
        vRot: 0
      });
    }

    // Warm golden-amber embers & sparkles floating gently up from the wick
    const emberColors = ['#ffd54f', '#f4a261', '#cfa36b', '#fff4cc', '#e8b9a8'];
    for (let i = 0; i < 20; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = 1.6 + Math.random() * 3.6;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 1.8 + Math.random() * 2.6,
        color: emberColors[Math.floor(Math.random() * emberColors.length)],
        alpha: 1,
        decay: 0.014 + Math.random() * 0.014,
        gravity: 0.04,
        drag: 0.97,
        shape: Math.random() < 0.35 ? 'confetti' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2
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
  // Pre-Stage: Brief Auto-Advancing Sound Reminder (~1.8s) -> Bright Room with 3 Ceiling Lamps
  // ===========================
  if (soundStage) {
    setTimeout(() => {
      soundStage.classList.add('fade-out');
      setTimeout(() => {
        soundStage.classList.add('hidden');
        soundStage.setAttribute('aria-hidden', 'true');
        switchStage.classList.remove('hidden');
        switchStage.setAttribute('aria-hidden', 'false');
      }, 420);
    }, 1800);
  }

  // ===========================
  // Stage 0 -> 1A: Flip Wall Switch OFF -> Pitch Black -> Glowing Cake Walks Closer with Music
  // ===========================
  lightSwitchBtn.addEventListener('click', () => {
    if (hasTurnedOffLight) return;
    hasTurnedOffLight = true;
    isRoomLit = false;

    // Unlock audio inside user gesture & play wall-switch click
    ensureAudioCtx();
    playSwitchOffSfx();

    // Flip the wall switch & snap the 3 ceiling lamps off first for tactile feedback
    lightSwitchBtn.classList.add('is-off');
    switchStage.classList.add('lights-off');

    // Drop room to pitch-black right after the toggle thumb visibly snaps down
    setTimeout(() => {
      switchStage.classList.add('hidden');
      switchStage.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-lit-intro');
      document.documentElement.classList.add('is-dark');
      document.body.classList.add('is-dark');
      if (themeColorMeta) themeColorMeta.setAttribute('content', '#000000');
    }, 190);

    // Short dramatic beat of pitch darkness, then cake slowly walks straight in from center with candlelight & music
    const CAKE_START_DELAY_MS = 740;
    const CAKE_WALK_MS = 15500; // Synced to finish right as the single slow-ending HBD song finishes

    setTimeout(() => {
      cakeStage.classList.remove('hidden');
      cakeStage.setAttribute('aria-hidden', 'false');
      cakeScene.classList.add('is-approaching');

      // HBD music fades in gently as if walking closer from across the room
      startHbdMusic(9.5);
    }, CAKE_START_DELAY_MS);

    // Right as the song finishes & cake arrives: show "หลับตาแล้วตั้งใจอธิษฐานนะ ✨"
    setTimeout(() => {
      cakeScene.classList.remove('is-approaching');
      cakeSubtitle.classList.remove('is-invisible');
    }, CAKE_START_DELAY_MS + CAKE_WALK_MS);

    // 1 second later: show "แตะที่เทียนทีละเล่มนะ 🕯️" & enable blowing candles
    setTimeout(() => {
      cakeReadyToBlow = true;
      candle2.disabled = false;
      candle6.disabled = false;
      cakeControls.classList.remove('is-invisible');
    }, CAKE_START_DELAY_MS + CAKE_WALK_MS + 1000);
  });

  // ===========================
  // Stage 1B -> 1C: Blow Number Candles -> Lights Flicker Back On + HBD Title -> 2s -> Next Button
  // ===========================
  function handleCandleBlow(candleEl) {
    if (!cakeReadyToBlow || candleEl.classList.contains('is-blown')) return;

    if (!isHbdPlaying && !isOpened && !hbdHasFinished) {
      startHbdMusic();
    }

    candleEl.classList.add('is-blown');
    candleEl.disabled = true;
    blownCount += 1;

    const isLastCandle = blownCount >= 2;
    playCandleBlowSfx(isLastCandle);

    const rect = candleEl.getBoundingClientRect();
    createCandleBlowFx(rect.left + rect.width / 2, rect.top + 14);

    if (blownCount === 1) {
      cakeScene.classList.add('one-left');
      cakeHintText.textContent = 'เหลืออีกเล่มนึงนะ 🕯️';
    } else if (isLastCandle) {
      cakeScene.classList.remove('one-left');
      cakeScene.classList.add('all-blown');
      cakeControls.classList.add('hidden');
      cakeSubtitle.classList.add('is-invisible');

      // Brief dark candle-smoke moment, then flicker room lights back ON & celebrate!
      setTimeout(() => {
        playLightFlickerSfx();
        if (lightVeil) {
          lightVeil.classList.add('is-flickering');
        }

        document.documentElement.classList.remove('is-dark');
        document.body.classList.remove('is-dark');
        cakeStage.classList.remove('in-dark');
        cakeStage.classList.add('from-dark');
        isRoomLit = true;

        // Right as the lights catch & turn fully ON: reveal HBD title, wish message, and fireworks
        setTimeout(() => {
          if (themeColorMeta) themeColorMeta.setAttribute('content', '#FAF6F1');
          cakeTitle.classList.remove('is-invisible');
          cakeSubtitle.innerHTML =
            '<span class="phrase">ขอให้คำอธิษฐานของหนู</span><wbr><span class="phrase">เป็นจริงทุกข้อเลย ✨</span>';
          cakeSubtitle.classList.remove('is-invisible');
          launchCelebrationShow();

          for (let i = 0; i < 5; i++) {
            setTimeout(spawnAmbientSymbol, i * 450);
          }

          // Wait 2 seconds after HBD appears, then reveal button to open card
          setTimeout(() => {
            cakeNext.classList.remove('hidden');
          }, 2000);
        }, 640);

        setTimeout(() => {
          if (lightVeil) {
            lightVeil.classList.remove('is-flickering');
          }
        }, 1000);
      }, 480);
    }
  }

  candle2.addEventListener('click', () => handleCandleBlow(candle2));
  candle6.addEventListener('click', () => handleCandleBlow(candle6));

  toEnvelopeBtn.addEventListener('click', () => {
    if (isTransitioning) return;
    isTransitioning = true;

    playPageTransitionSfx();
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
    if (saveModal && !saveModal.classList.contains('hidden')) return;
    if (e.target.closest('button')) return;
    createBurst(e.clientX, e.clientY, 24, 0.85);
  });

  // ===========================
  // High-Res Keepsake Postcard Image Generator (100% iPhone-Compatible Save)
  // ===========================
  function drawRoundedRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawCanvasMiniCake(c, cx, topY, scale = 1) {
    c.save();
    c.translate(cx, topY);
    if (scale !== 1) c.scale(scale, scale);

    // Warm candlelight glow
    [-16, 16].forEach((fx) => {
      const glow = c.createRadialGradient(fx, 14, 2, fx, 14, 24);
      glow.addColorStop(0, 'rgba(255, 226, 142, 0.72)');
      glow.addColorStop(1, 'rgba(255, 226, 142, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(fx, 14, 24, 0, Math.PI * 2);
      c.fill();

      // Flame outer
      c.fillStyle = '#F4A259';
      c.beginPath();
      c.moveTo(fx, 0);
      c.quadraticCurveTo(fx + 7, 10, fx, 19);
      c.quadraticCurveTo(fx - 7, 10, fx, 0);
      c.fill();

      // Flame inner
      c.fillStyle = '#FFF5BD';
      c.beginPath();
      c.moveTo(fx, 6);
      c.quadraticCurveTo(fx + 3.5, 11.5, fx, 16.5);
      c.quadraticCurveTo(fx - 3.5, 11.5, fx, 6);
      c.fill();
    });

    // Candles
    drawRoundedRectPath(c, -21, 20, 10, 26, 5);
    c.fillStyle = '#CC8A72';
    c.fill();

    drawRoundedRectPath(c, 11, 20, 10, 26, 5);
    c.fillStyle = '#BE7470';
    c.fill();

    // Top tier
    drawRoundedRectPath(c, -52, 44, 104, 38, 14);
    c.fillStyle = '#E8C9B5';
    c.fill();
    c.strokeStyle = '#D8B39C';
    c.lineWidth = 3;
    c.stroke();

    // Top icing band
    drawRoundedRectPath(c, -52, 44, 104, 14, 10);
    c.fillStyle = '#FFFDF9';
    c.fill();
    [-38, -19, 0, 19, 38].forEach((dx, i) => {
      drawRoundedRectPath(c, dx - 7, 50, 14, i % 2 === 0 ? 15 : 20, 7);
      c.fillStyle = '#FFFDF9';
      c.fill();
    });

    // Bottom tier
    drawRoundedRectPath(c, -76, 80, 152, 44, 16);
    c.fillStyle = '#F2DEC9';
    c.fill();
    c.strokeStyle = '#DEC0AA';
    c.lineWidth = 3;
    c.stroke();

    // Bottom icing drips
    drawRoundedRectPath(c, -76, 80, 152, 13, 10);
    c.fillStyle = '#DFBEB0';
    c.fill();
    [-58, -35, -12, 12, 35, 58].forEach((dx, i) => {
      drawRoundedRectPath(c, dx - 8, 86, 16, i % 2 === 0 ? 14 : 19, 8);
      c.fillStyle = '#DFBEB0';
      c.fill();
    });

    // Pearls
    c.fillStyle = '#FFFDF9';
    [-56, -34, -12, 12, 34, 56].forEach((px) => {
      c.beginPath();
      c.arc(px, 115, 4, 0, Math.PI * 2);
      c.fill();
    });

    // Plate
    drawRoundedRectPath(c, -94, 123, 188, 14, 7);
    c.fillStyle = '#D9C9BC';
    c.fill();
    drawRoundedRectPath(c, -86, 123, 172, 6, 3);
    c.fillStyle = '#FFFFFF';
    c.fill();

    c.restore();
  }

  function drawRotatedMascot(c, imgEl, cx, cy, targetW, angleDeg) {
    if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return;
    const ratio = imgEl.naturalHeight / imgEl.naturalWidth;
    const drawW = targetW;
    const drawH = targetW * ratio;
    c.save();
    c.translate(cx, cy);
    c.rotate((angleDeg * Math.PI) / 180);
    c.shadowColor = 'rgba(128, 96, 84, 0.2)';
    c.shadowBlur = 18;
    c.shadowOffsetY = 8;
    c.drawImage(imgEl, -drawW / 2, -drawH / 2, drawW, drawH);
    c.restore();
  }

  function renderCardDataUrl(includeMascots = true) {
    const W = 1080;
    const H = 1520;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const c = out.getContext('2d');

    // 1. Warm café backdrop gradient
    const bgGrad = c.createLinearGradient(0, 0, W * 0.35, H);
    bgGrad.addColorStop(0, '#FAF6F1');
    bgGrad.addColorStop(0.52, '#F3EAE1');
    bgGrad.addColorStop(1, '#FBF8F4');
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, W, H);

    // Subtle soft bokeh orbs
    [
      { x: 140, y: 180, r: 290, color: 'rgba(240, 223, 209, 0.6)' },
      { x: 960, y: H - 180, r: 300, color: 'rgba(238, 218, 213, 0.58)' },
      { x: 930, y: 500, r: 220, color: 'rgba(243, 230, 214, 0.52)' }
    ].forEach((orb) => {
      const g = c.createRadialGradient(orb.x, orb.y, 10, orb.x, orb.y, orb.r);
      g.addColorStop(0, orb.color);
      g.addColorStop(1, 'rgba(250, 246, 241, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      c.fill();
    });

    // Subtle decorative corner sparkles in outer backdrop
    c.fillStyle = 'rgba(207, 163, 107, 0.45)';
    c.font = '28px serif';
    c.textAlign = 'center';
    c.fillText('✦', 92, 106);
    c.fillText('✧', 990, 148);
    c.fillText('✦', 980, H - 96);
    c.fillText('✧', 102, H - 116);

    // 2. Main Keepsake Card
    const cardX = 68;
    const cardY = 66;
    const cardW = W - 136;
    const cardH = H - 132;

    c.save();
    c.shadowColor = 'rgba(128, 96, 84, 0.16)';
    c.shadowBlur = 52;
    c.shadowOffsetY = 20;
    drawRoundedRectPath(c, cardX, cardY, cardW, cardH, 48);
    const cardGrad = c.createLinearGradient(0, cardY, 0, cardY + cardH);
    cardGrad.addColorStop(0, '#FFFEFB');
    cardGrad.addColorStop(1, '#FCF8F3');
    c.fillStyle = cardGrad;
    c.fill();
    c.restore();

    // Card outer border
    drawRoundedRectPath(c, cardX, cardY, cardW, cardH, 48);
    c.strokeStyle = '#E8DDD2';
    c.lineWidth = 3;
    c.stroke();

    // Top rose-gold accent ribbon (clipped to card)
    c.save();
    drawRoundedRectPath(c, cardX, cardY, cardW, cardH, 48);
    c.clip();
    const barGrad = c.createLinearGradient(cardX, 0, cardX + cardW, 0);
    barGrad.addColorStop(0, '#E8D5C4');
    barGrad.addColorStop(0.25, '#CFA38E');
    barGrad.addColorStop(0.5, '#D8B5A6');
    barGrad.addColorStop(0.75, '#CFA38E');
    barGrad.addColorStop(1, '#E8D5C4');
    c.fillStyle = barGrad;
    c.fillRect(cardX, cardY, cardW, 11);
    c.restore();

    // Inner letterpress hairline frame
    drawRoundedRectPath(c, cardX + 24, cardY + 24, cardW - 48, cardH - 48, 34);
    c.strokeStyle = 'rgba(218, 198, 180, 0.55)';
    c.lineWidth = 2;
    c.stroke();

    // 3. Script Title
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = '700 70px "Dancing Script", cursive';
    c.fillStyle = '#B86F6D';
    c.fillText('Happy 26th Birthday', W / 2, cardY + 126);

    // 4. Golden Divider
    const divY = cardY + 168;
    const leftGrad = c.createLinearGradient(cardX + 90, divY, W / 2 - 28, divY);
    leftGrad.addColorStop(0, 'rgba(226, 212, 200, 0)');
    leftGrad.addColorStop(1, '#E2D4C8');
    c.strokeStyle = leftGrad;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cardX + 90, divY);
    c.lineTo(W / 2 - 28, divY);
    c.stroke();

    const rightGrad = c.createLinearGradient(W / 2 + 28, divY, cardX + cardW - 90, divY);
    rightGrad.addColorStop(0, '#E2D4C8');
    rightGrad.addColorStop(1, 'rgba(226, 212, 200, 0)');
    c.strokeStyle = rightGrad;
    c.beginPath();
    c.moveTo(W / 2 + 28, divY);
    c.lineTo(cardX + cardW - 90, divY);
    c.stroke();

    c.fillStyle = '#CFA36B';
    c.font = '24px serif';
    c.fillText('✦', W / 2, divY + 8);

    // 5. Letter Body (Balanced handcrafted Thai lines - zero broken words!)
    const leftX = cardX + 78;
    let y = divY + 72;
    const lineH = 54;
    c.textAlign = 'left';

    // Greeting
    c.font = '700 35px "Mali", sans-serif';
    c.fillStyle = '#B86F6D';
    c.fillText('ถึง หนูไอซ์, 🌷', leftX, y);
    y += 66;

    // P1
    c.font = '500 32px "Mali", sans-serif';
    c.fillStyle = '#3F3431';
    c.fillText('เผลอแป๊บเดียวก็ 26 ขวบ แล้วนะ', leftX, y);
    y += 50;
    c.font = '400 29.5px "Mali", sans-serif';
    c.fillStyle = '#6F5F5A';
    c.fillText('(ยังเด็กอยู่แหละ… มั้ง 😜)', leftX, y);
    y += 76;

    // P2
    c.font = '400 31px "Mali", sans-serif';
    c.fillStyle = '#3F3431';
    [
      'นับจากวันนี้ ขอให้เป็นปีที่หนูมีความสุขที่สุด',
      'ยิ้มเยอะๆ 😊 ได้กินแต่ของอร่อยๆ 🍰',
      'กดบัตรคอนได้ทุกงาน 🎫 ไม่ต้องปวดหัว',
      'กับเรื่องอะไรทั้งนั้น ใครทำให้หงุดหงิด',
      'ก็ปล่อยผ่านไปเลย'
    ].forEach((line) => {
      c.fillText(line, leftX, y);
      y += lineH;
    });
    y += 24;

    // P3
    [
      'ขอให้ทุกก้าวใหม่ๆ ที่กำลังเริ่มต้นราบรื่น',
      'ได้เจอแต่ที่ที่เหมาะกับหนู',
      'และคนรอบข้างที่น่ารักกับหนู 🤍'
    ].forEach((line) => {
      c.fillText(line, leftX, y);
      y += lineH;
    });
    y += 24;

    // P4
    [
      'ขอบคุณที่เป็นความสดใสเล็กๆ ของโลกใบนี้ ☀️',
      'ขอให้ทุกวันต่อจากนี้ใจดีกับหนูเสมอนะ ✨'
    ].forEach((line) => {
      c.fillText(line, leftX, y);
      y += lineH;
    });
    y += 20;

    // 6. Closing Highlight Box
    const boxX = cardX + 64;
    const boxW = cardW - 128;
    const boxH = 198;
    drawRoundedRectPath(c, boxX, y, boxW, boxH, 28);
    const boxGrad = c.createLinearGradient(boxX, y, boxX + boxW, y + boxH);
    boxGrad.addColorStop(0, '#F9F3EC');
    boxGrad.addColorStop(1, '#FAF6F0');
    c.fillStyle = boxGrad;
    c.fill();
    c.save();
    c.setLineDash([10, 8]);
    c.strokeStyle = '#DECBBD';
    c.lineWidth = 2.5;
    c.stroke();
    c.restore();

    c.fillStyle = '#4D3E3A';
    c.font = '500 30px "Mali", sans-serif';
    c.fillText('ดูแลตัวเองดีๆ ด้วยล่ะ อย่านอนดึกนัก', boxX + 36, y + 58);
    c.fillText('พักผ่อนเยอะๆ 🌙', boxX + 36, y + 108);
    c.fillText('แล้วก็ขอให้น่ารักแบบนี้ไปตลอดเลย 🫶🏻', boxX + 36, y + 158);

    // 7. Footer Keepsake Stamp ([Mini-Cake] 28 DEC 2026 [Small LYKYOU])
    const footerY = cardY + cardH - 62;
    c.strokeStyle = 'rgba(226, 212, 200, 0.58)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cardX + 78, footerY - 40);
    c.lineTo(cardX + cardW - 78, footerY - 40);
    c.stroke();

    const footerText = '28 DEC 2026';
    c.font = '500 24px "Prompt", sans-serif';
    const textW = c.measureText(footerText).width;
    const cakeScale = 0.4;
    const cakeW = 188 * cakeScale;
    const gap = 18;
    const hasLykyou = includeMascots && cardMascotLykyou && cardMascotLykyou.complete && cardMascotLykyou.naturalWidth > 0;
    const lykyouW = hasLykyou ? 54 : 0;
    const totalW = cakeW + gap + textW + (hasLykyou ? gap + lykyouW : 0);
    const startX = (W - totalW) / 2;

    drawCanvasMiniCake(c, startX + cakeW / 2, footerY - 30, cakeScale);

    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#9B8B84';
    c.fillText(footerText, startX + cakeW + gap, footerY + 2);

    if (hasLykyou) {
      drawRotatedMascot(c, cardMascotLykyou, startX + cakeW + gap + textW + gap + lykyouW / 2, footerY - 2, lykyouW, 15);
    }

    try {
      return out.toDataURL('image/png');
    } catch (_) {
      // Fallback if opened locally via file:// where local images taint canvas
      if (includeMascots) return renderCardDataUrl(false);
      throw _;
    }
  }

  function dataUrlToFile(dataUrl, fileName) {
    const parts = dataUrl.split(',');
    const byteString = atob(parts[1]);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      bytes[i] = byteString.charCodeAt(i);
    }
    return new File([bytes], fileName, { type: 'image/png' });
  }

  function openSaveModal(dataUrl) {
    if (!saveModal || !savePreviewImg) return;
    savePreviewImg.src = dataUrl;
    saveModal.classList.remove('hidden');
  }

  function closeSaveModal() {
    if (!saveModal) return;
    saveModal.classList.add('hidden');
  }

  if (saveModalBackdrop) saveModalBackdrop.addEventListener('click', closeSaveModal);
  if (saveModalClose) saveModalClose.addEventListener('click', closeSaveModal);

  if (saveCardBtn) {
    saveCardBtn.addEventListener('click', async () => {
      const originalText = saveCardLabel ? saveCardLabel.textContent : 'บันทึกการ์ดเก็บไว้ 🤍';
      if (saveCardLabel) saveCardLabel.textContent = 'กำลังสร้างภาพการ์ด…';
      saveCardBtn.disabled = true;

      try {
        // Generate synchronously so iOS Safari preserves user-gesture activation for Share Sheet
        const dataUrl = renderCardDataUrl();
        const fileName = 'HBD-26th-NIce.png';
        const isIOS = /iP(hone|ad|od)/i.test(navigator.userAgent) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

        // 1. Try native iOS / mobile Share Sheet first (1-tap "Save Image" to Photos)
        if (navigator.share && navigator.canShare) {
          const file = dataUrlToFile(dataUrl, fileName);
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                files: [file],
                title: 'Happy 26th Birthday'
              });
              if (saveCardLabel) saveCardLabel.textContent = 'เรียบร้อยแล้ว ✨';
              setTimeout(() => {
                if (saveCardLabel) saveCardLabel.textContent = originalText;
                saveCardBtn.disabled = false;
              }, 1600);
              return;
            } catch (err) {
              // User dismissed share sheet intentionally
              if (err && err.name === 'AbortError') {
                if (saveCardLabel) saveCardLabel.textContent = originalText;
                saveCardBtn.disabled = false;
                return;
              }
              // Otherwise fall through to guaranteed long-press preview modal
            }
          }
        }

        // 2. Guaranteed iPhone / In-App Browser fallback: show crisp <img> modal for long-press Save Image
        if (isIOS || /Instagram|Line|FBAN|FBAV/i.test(navigator.userAgent)) {
          openSaveModal(dataUrl);
        } else {
          // Desktop / standard Android browser direct download + modal backup
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          link.remove();
        }
      } catch (_) {
        // Graceful fallback
      } finally {
        if (saveCardLabel && saveCardLabel.textContent === 'กำลังสร้างภาพการ์ด…') {
          saveCardLabel.textContent = originalText;
        }
        saveCardBtn.disabled = false;
      }
    });
  }
})();
