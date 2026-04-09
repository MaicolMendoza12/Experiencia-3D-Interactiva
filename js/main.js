/* ============================================
   Main — MayTec Viaje Espacial Cinematográfico
   ============================================ */

(function () {
  'use strict';

  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');
  const flash = document.getElementById('flash');
  const canvas = document.getElementById('galaxy-canvas');
  const watermark = document.getElementById('watermark');
  const panelToggle = document.getElementById('panel-toggle');
  const panelClose = document.getElementById('panel-close');
  const controlPanel = document.getElementById('control-panel');
  const travelOverlay = document.getElementById('travel-overlay');
  const speedLines = document.getElementById('speed-lines');
  const travelText = document.getElementById('travel-text');

  // ---- Audio Engine ----
  class AmbientAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.warpGain = null;
      this.ambientGain = null;
      this.isPlaying = false;
      this.warpOsc = null;
    }

    init() {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      this.warpGain = this.ctx.createGain();
      this.warpGain.gain.value = 0;
      this.warpGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.masterGain);
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    // Fase de arranque: rumble bajo creciente
    playEngineStart() {
      const ctx = this.ctx;
      this.masterGain.gain.setValueAtTime(0, ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);

      // Rumble profundo
      const rumble = ctx.createOscillator();
      rumble.type = 'sawtooth';
      rumble.frequency.value = 30;
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.15;
      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.value = 80;
      rumble.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(this.warpGain);
      rumble.start();
      this.rumbleOsc = rumble;
      this.rumbleGain = rumbleGain;

      this.warpGain.gain.setValueAtTime(0, ctx.currentTime);
      this.warpGain.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 1.5);
    }

    // Fase warp: sonido de hiperespacio
    playWarpFull() {
      const ctx = this.ctx;

      // Whoosh noise
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 200;
      bandpass.Q.value = 1;

      // Sweep up
      bandpass.frequency.setValueAtTime(100, ctx.currentTime);
      bandpass.frequency.linearRampToValueAtTime(800, ctx.currentTime + 2);

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.12;
      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(this.warpGain);
      noise.start();
      this.warpNoise = noise;

      // Sub boom
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.value = 40;
      const boomGain = ctx.createGain();
      boomGain.gain.setValueAtTime(0.3, ctx.currentTime);
      boomGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
      boom.connect(boomGain);
      boomGain.connect(this.warpGain);
      boom.start();
      boom.stop(ctx.currentTime + 2);

      // Aumentar rumble
      if (this.rumbleGain) {
        this.rumbleGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 1);
      }
    }

    // Fase decelerate: whoosh inverso
    playDecelerate() {
      const ctx = this.ctx;

      // Fade warp
      this.warpGain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 3);

      // Deceleration whoosh
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2000, ctx.currentTime);
      lp.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 2.5);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3);

      noise.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      noise.start();
      noise.stop(ctx.currentTime + 3.5);
    }

    // Fase ambient: Ambient Dream Pop
    playAmbient() {
      if (this.isPlaying) return;
      this.isPlaying = true;
      const ctx = this.ctx;

      this.ambientGain.gain.setValueAtTime(0, ctx.currentTime);
      this.ambientGain.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 4);

      // Stop warp sounds
      this.warpGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);

      // Pads
      this._pad(55.0, 0.1, 'sine');
      this._pad(82.41, 0.07, 'sine');
      this._pad(110.0, 0.05, 'triangle');
      this._pad(164.81, 0.04, 'sine');

      // Shimmer
      this._shimmer(329.63, 0.025);
      this._shimmer(440.00, 0.02);
      this._shimmer(523.25, 0.018);

      // Cosmic wind
      this._cosmicWind();
    }

    _pad(freq, vol, type) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = type; osc.frequency.value = freq;
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 0.04 + Math.random() * 0.08;
      lfoG.gain.value = freq * 0.006;
      lfo.connect(lfoG); lfoG.connect(osc.frequency); lfo.start();
      const g = ctx.createGain(); g.gain.value = vol;
      osc.connect(g); g.connect(this.ambientGain); osc.start();
    }

    _shimmer(freq, vol) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = freq;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 10;
      const lfo = ctx.createOscillator();
      const lG = ctx.createGain();
      lfo.frequency.value = 0.2 + Math.random() * 0.6;
      lG.gain.value = vol * 0.5;
      const g = ctx.createGain(); g.gain.value = vol;
      lfo.connect(lG); lG.connect(g.gain);
      osc.connect(f); f.connect(g); g.connect(this.ambientGain);
      osc.start(); lfo.start();
    }

    _cosmicWind() {
      const ctx = this.ctx;
      const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.4;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 0.4;
      const lfo = ctx.createOscillator();
      const lG = ctx.createGain();
      lfo.frequency.value = 0.015; lG.gain.value = 250;
      lfo.connect(lG); lG.connect(bp.frequency); lfo.start();
      const g = ctx.createGain(); g.gain.value = 0.035;
      src.connect(bp); bp.connect(g); g.connect(this.ambientGain); src.start();
    }
  }

  // ---- Initialize ----
  const galaxy = new GalaxyEngine(canvas);
  const ui = new UIController(galaxy);
  const audio = new AmbientAudio();

  // ---- Panel toggle for mobile ----
  let panelOpen = false;
  panelToggle.addEventListener('click', () => {
    panelOpen = !panelOpen;
    controlPanel.classList.toggle('hidden', !panelOpen);
  });
  panelClose.addEventListener('click', () => {
    panelOpen = false;
    controlPanel.classList.add('hidden');
  });

  // ---- START — Secuencia Cinematográfica ----
  startBtn.addEventListener('click', async () => {
    audio.init();
    galaxy.start();

    // Fade overlay suave
    gsap.to(overlay, { opacity: 0, duration: 0.8, ease: 'power2.in' });
    await delay(800);
    overlay.style.display = 'none';

    // Mostrar travel overlay
    travelOverlay.classList.add('active');

    // === AUDIO: rumble de encendido ===
    audio.playEngineStart();

    // Mostrar texto "Iniciando viaje..."
    showTravelText('Iniciando sistemas...', 0, 1500);
    showTravelText('', 1500, 0);

    await delay(1500);

    // === FLASH de arranque ===
    gsap.timeline()
      .to(flash, { opacity: 0.8, duration: 0.06, ease: 'power4.in' })
      .to(flash, { opacity: 0, duration: 0.6, ease: 'power2.out' });

    // === AUDIO: warp completo ===
    audio.playWarpFull();

    // Speed lines CSS
    speedLines.classList.add('active');
    showTravelText('Velocidad Warp', 200, 3000);

    // === INICIAR SECUENCIA CINEMÁTICA 3D ===
    galaxy.playCinematicTravel((phase) => {
      if (phase === 'decelerate') {
        // Deceleration
        speedLines.classList.remove('active');
        audio.playDecelerate();
        showTravelText('Aproximándose al destino...', 0, 2500);

        // Flash azul de salida de warp
        flash.style.background = 'rgba(0, 150, 255, 0.6)';
        gsap.timeline()
          .to(flash, { opacity: 0.6, duration: 0.1 })
          .to(flash, { opacity: 0, duration: 1.2, ease: 'power2.out' });
        setTimeout(() => { flash.style.background = '#fff'; }, 1500);
      }

      if (phase === 'arrive') {
        showTravelText('Galaxia detectada', 0, 2000);
        audio.playAmbient();
      }

      if (phase === 'explore') {
        // Ocultar travel overlay
        gsap.to(travelOverlay, {
          opacity: 0, duration: 1.5, ease: 'power2.out',
          onComplete: () => travelOverlay.classList.remove('active')
        });

        // Mostrar UI
        setTimeout(() => {
          if (galaxy.isMobile) {
            panelToggle.classList.remove('hidden');
          } else {
            ui.show();
          }
          watermark.classList.remove('hidden');
        }, 500);
      }
    });
  });

  // ---- Texto de viaje ----
  function showTravelText(text, delayMs, duration) {
    setTimeout(() => {
      if (!travelText) return;
      travelText.textContent = text;
      travelText.style.opacity = text ? '1' : '0';
      if (duration > 0) {
        setTimeout(() => {
          gsap.to(travelText, { opacity: 0, duration: 0.5 });
        }, duration);
      }
    }, delayMs);
  }

  // iOS fix
  document.addEventListener('touchstart', () => audio.resume(), { once: true });

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

})();
