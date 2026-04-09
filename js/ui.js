/* ============================================
   UI Controller — Controles Glassmorphism
   ============================================ */

class UIController {
  constructor(galaxy) {
    this.galaxy = galaxy;
    this.panel = document.getElementById('control-panel');

    // Sliders
    this.brightnessSlider = document.getElementById('brightness-slider');
    this.speedSlider = document.getElementById('speed-slider');
    this.particleSizeSlider = document.getElementById('particle-size-slider');
    this.brightnessValue = document.getElementById('brightness-value');
    this.speedValue = document.getElementById('speed-value');
    this.particleSizeValue = document.getElementById('particle-size-value');

    // Colors
    this.nebulaColorPicker = document.getElementById('nebula-color');
    this.accentColorPicker = document.getElementById('accent-color');

    // Toggles
    this.toggleAnimBtn = document.getElementById('toggle-animation');
    this.toggleMouseBtn = document.getElementById('toggle-mouse');

    this._loadPreferences();
    this._bindEvents();
  }

  // ---- Storage Keys ----
  static STORAGE_KEY = 'galaxy3d_prefs';

  // ---- Bind Events ----
  _bindEvents() {
    // Brightness
    this.brightnessSlider.addEventListener('input', () => {
      const val = parseFloat(this.brightnessSlider.value);
      this.brightnessValue.textContent = val.toFixed(2);
      this.galaxy.setBrightness(val);
      this._savePreferences();
    });

    // Speed
    this.speedSlider.addEventListener('input', () => {
      const val = parseFloat(this.speedSlider.value);
      this.speedValue.textContent = val.toFixed(2);
      this.galaxy.setSpeed(val);
      this._savePreferences();
    });

    // Particle Size
    this.particleSizeSlider.addEventListener('input', () => {
      const val = parseFloat(this.particleSizeSlider.value);
      this.particleSizeValue.textContent = val.toFixed(2);
      this.galaxy.setParticleSize(val);
      this._savePreferences();
    });

    // Nebula Color
    this.nebulaColorPicker.addEventListener('input', () => {
      this.galaxy.setNebulaColor(this.nebulaColorPicker.value);
      this._savePreferences();
    });

    // Accent Color
    this.accentColorPicker.addEventListener('input', () => {
      this.galaxy.setAccentColor(this.accentColorPicker.value);
      this._savePreferences();
    });

    // Toggle Animation
    this.toggleAnimBtn.addEventListener('click', () => {
      const isActive = this.toggleAnimBtn.classList.toggle('active');
      if (isActive) {
        this.galaxy.start();
      } else {
        this.galaxy.stop();
      }
      this._savePreferences();
    });

    // Toggle Mouse Interaction
    this.toggleMouseBtn.addEventListener('click', () => {
      const isActive = this.toggleMouseBtn.classList.toggle('active');
      this.galaxy.setMouseEnabled(isActive);
      this._savePreferences();
    });
  }

  // ---- Show Panel ----
  show() {
    this.panel.classList.remove('hidden');
  }

  // ---- Persistence ----
  _savePreferences() {
    const prefs = {
      brightness: parseFloat(this.brightnessSlider.value),
      speed: parseFloat(this.speedSlider.value),
      particleSize: parseFloat(this.particleSizeSlider.value),
      nebulaColor: this.nebulaColorPicker.value,
      accentColor: this.accentColorPicker.value,
      animationOn: this.toggleAnimBtn.classList.contains('active'),
      mouseOn: this.toggleMouseBtn.classList.contains('active')
    };
    try {
      localStorage.setItem(UIController.STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {
      // localStorage not available
    }
  }

  _loadPreferences() {
    let prefs;
    try {
      const stored = localStorage.getItem(UIController.STORAGE_KEY);
      if (stored) prefs = JSON.parse(stored);
    } catch (_) {
      return;
    }
    if (!prefs) return;

    // Apply to UI
    if (prefs.brightness != null) {
      this.brightnessSlider.value = prefs.brightness;
      this.brightnessValue.textContent = prefs.brightness.toFixed(2);
      this.galaxy.setBrightness(prefs.brightness);
    }
    if (prefs.speed != null) {
      this.speedSlider.value = prefs.speed;
      this.speedValue.textContent = prefs.speed.toFixed(2);
      this.galaxy.setSpeed(prefs.speed);
    }
    if (prefs.particleSize != null) {
      this.particleSizeSlider.value = prefs.particleSize;
      this.particleSizeValue.textContent = prefs.particleSize.toFixed(2);
      this.galaxy.setParticleSize(prefs.particleSize);
    }
    if (prefs.nebulaColor) {
      this.nebulaColorPicker.value = prefs.nebulaColor;
      this.galaxy.setNebulaColor(prefs.nebulaColor);
    }
    if (prefs.accentColor) {
      this.accentColorPicker.value = prefs.accentColor;
      this.galaxy.setAccentColor(prefs.accentColor);
    }
    if (prefs.animationOn === false) {
      this.toggleAnimBtn.classList.remove('active');
    }
    if (prefs.mouseOn === false) {
      this.toggleMouseBtn.classList.remove('active');
      this.galaxy.setMouseEnabled(false);
    }
  }
}
