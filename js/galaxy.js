/* ============================================
   Galaxy Engine — MayTec Viaje Espacial Épico
   ============================================ */

class GalaxyEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.isRunning = false;
    this.clock = new THREE.Clock();
    this.mouseEnabled = true;
    this.mouse = new THREE.Vector2(9999, 9999);
    this.mouseWorld = new THREE.Vector3(0, 0, 0);
    this.raycaster = new THREE.Raycaster();

    this.isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      || (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);
    this.isLowEnd = this.isMobile && (navigator.hardwareConcurrency || 4) <= 4;

    // Adaptive counts
    this.galaxyParticleCount = this.isLowEnd ? 30000 : (this.isMobile ? 50000 : 90000);
    this.warpStarCount = this.isLowEnd ? 3000 : (this.isMobile ? 5000 : 10000);
    this.nebulaCloudCount = this.isLowEnd ? 80 : (this.isMobile ? 150 : 300);
    this.dustCount = this.isLowEnd ? 1000 : (this.isMobile ? 2000 : 4000);
    this.galaxyRadius = 6.0;
    this.arms = 4;

    // State
    this.phase = 'idle'; // idle, warp, decelerate, arrive, explore
    this.warpSpeed = { value: 0 };
    this.warpStretch = { value: 0 };
    this.cameraShake = { intensity: 0 };
    this.galaxyVisible = false;

    this.params = {
      brightness: 1.0,
      speed: 1.0,
      particleSize: this.isMobile ? 2.5 : 2.0,
      nebulaColor: new THREE.Color(0x4a00e0),
      accentColor: new THREE.Color(0x00d4ff),
      scale: 0.0
    };

    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initBackground();
    this._initWarpStars();
    this._initNebulaClouds();
    this._initDustParticles();
    this._initGalaxy();
    this._initEventListeners();

    // Galaxy hidden initially
    this.particles.visible = false;
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: this.isMobile ? 'low-power' : 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 2));
    this.renderer.setClearColor(0x000000, 1);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.ambientLight = new THREE.AmbientLight(0x4a00e0, 0.3);
    this.scene.add(this.ambientLight);
  }

  _initCamera() {
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 0, 0.1);
    this.camera.lookAt(0, 0, -10);
    // Guardar posición base para shake
    this.cameraBase = { x: 0, y: 0, z: 0.1 };
  }

  // ======== BACKGROUND ========
  _initBackground() {
    const segments = this.isMobile ? 32 : 64;
    const bgGeo = new THREE.SphereGeometry(200, segments, segments);
    bgGeo.scale(-1, 1, 1);

    this.bgUniforms = {
      uTime: { value: 0 },
      uSpeed: { value: this.params.speed },
      uNebulaColor: { value: this.params.nebulaColor },
      uBrightness: { value: this.params.brightness }
    };

    this.bgMesh = new THREE.Mesh(bgGeo, new THREE.ShaderMaterial({
      vertexShader: GalaxyShaders.nebulaVertexShader,
      fragmentShader: GalaxyShaders.nebulaFragmentShader,
      uniforms: this.bgUniforms,
      side: THREE.FrontSide,
      depthWrite: false
    }));
    this.scene.add(this.bgMesh);
  }

  // ======== WARP STARS (estrellitas del hiperespacio) ========
  _initWarpStars() {
    const count = this.warpStarCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const speeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Tubo cilíndrico alrededor del eje Z
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.0 + Math.random() * 50.0;
      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.sin(angle) * radius;
      positions[i3 + 2] = Math.random() * 200.0 - 100.0;

      sizes[i] = 0.5 + Math.random() * 2.5;
      speeds[i] = 0.5 + Math.random() * 1.5;

      // Colores variados: blanco, azul claro, lila
      const colorChoice = Math.random();
      if (colorChoice < 0.5) {
        colors[i3] = 0.9; colors[i3 + 1] = 0.92; colors[i3 + 2] = 1.0;
      } else if (colorChoice < 0.8) {
        colors[i3] = 0.6; colors[i3 + 1] = 0.8; colors[i3 + 2] = 1.0;
      } else {
        colors[i3] = 0.8; colors[i3 + 1] = 0.6; colors[i3 + 2] = 1.0;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.warpUniforms = {
      uTime: { value: 0 },
      uWarpSpeed: { value: 0 },
      uStretch: { value: 0 }
    };

    this.warpStars = new THREE.Points(geo, new THREE.ShaderMaterial({
      vertexShader: GalaxyShaders.warpVertexShader,
      fragmentShader: GalaxyShaders.warpFragmentShader,
      uniforms: this.warpUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    this.scene.add(this.warpStars);
  }

  // ======== NEBULA CLOUDS ========
  _initNebulaClouds() {
    const count = this.nebulaCloudCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      [0.3, 0.1, 0.6], [0.1, 0.2, 0.7], [0.5, 0.1, 0.4],
      [0.1, 0.4, 0.6], [0.6, 0.2, 0.5], [0.2, 0.1, 0.5]
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const angle = Math.random() * Math.PI * 2;
      const radius = 5.0 + Math.random() * 40.0;
      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.sin(angle) * radius * 0.5;
      positions[i3 + 2] = Math.random() * 150.0 - 75.0;

      sizes[i] = 15.0 + Math.random() * 40.0;
      opacities[i] = 0.15 + Math.random() * 0.5;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i3] = c[0]; colors[i3 + 1] = c[1]; colors[i3 + 2] = c[2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.cloudUniforms = {
      uTime: { value: 0 },
      uWarpSpeed: { value: 0 }
    };

    this.nebulaClouds = new THREE.Points(geo, new THREE.ShaderMaterial({
      vertexShader: GalaxyShaders.nebulaCloudVertexShader,
      fragmentShader: GalaxyShaders.nebulaCloudFragmentShader,
      uniforms: this.cloudUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    this.scene.add(this.nebulaClouds);
  }

  // ======== DUST PARTICLES (ambiente) ========
  _initDustParticles() {
    const count = this.dustCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 100;
      positions[i3 + 1] = (Math.random() - 0.5) * 100;
      positions[i3 + 2] = (Math.random() - 0.5) * 100;
      sizes[i] = 0.3 + Math.random() * 1.0;
      velocities[i3] = (Math.random() - 0.5) * 2;
      velocities[i3 + 1] = (Math.random() - 0.5) * 2;
      velocities[i3 + 2] = (Math.random() - 0.5) * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));

    this.dustUniforms = {
      uTime: { value: 0 },
      uDrift: { value: 1.0 }
    };

    this.dust = new THREE.Points(geo, new THREE.ShaderMaterial({
      vertexShader: GalaxyShaders.dustVertexShader,
      fragmentShader: GalaxyShaders.dustFragmentShader,
      uniforms: this.dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    this.scene.add(this.dust);
  }

  // ======== GALAXY ========
  _initGalaxy() {
    const count = this.galaxyParticleCount;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const randomness = new Float32Array(count);
    const angles = new Float32Array(count);
    const radii = new Float32Array(count);
    const arms = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const nebulaCol = this.params.nebulaColor;
    const accentCol = this.params.accentColor;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = Math.pow(Math.random(), 0.6) * this.galaxyRadius;
      const angle = Math.random() * Math.PI * 2;
      const arm = Math.floor(Math.random() * this.arms);
      const rand = (Math.random() - 0.5) * 2.0 * (0.3 + radius * 0.15);

      positions[i3] = 0; positions[i3 + 1] = 0; positions[i3 + 2] = 0;
      sizes[i] = 0.5 + Math.random() * 1.8;
      randomness[i] = Math.abs(rand);
      angles[i] = angle;
      radii[i] = radius;
      arms[i] = arm;

      const t = Math.pow(radius / this.galaxyRadius, 0.8);
      colors[i3] = THREE.MathUtils.lerp(accentCol.r, nebulaCol.r, t) + (Math.random() - 0.5) * 0.15;
      colors[i3 + 1] = THREE.MathUtils.lerp(accentCol.g, nebulaCol.g, t) + (Math.random() - 0.5) * 0.1;
      colors[i3 + 2] = THREE.MathUtils.lerp(accentCol.b, nebulaCol.b, t) + (Math.random() - 0.5) * 0.15;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aRandomness', new THREE.BufferAttribute(randomness, 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    geo.setAttribute('aArm', new THREE.BufferAttribute(arms, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.galaxyUniforms = {
      uTime: { value: 0 },
      uSpeed: { value: this.params.speed },
      uBrightness: { value: this.params.brightness },
      uParticleSize: { value: this.params.particleSize },
      uScale: { value: 0 },
      uNebulaColor: { value: this.params.nebulaColor },
      uAccentColor: { value: this.params.accentColor },
      uMouseWorld: { value: this.mouseWorld },
      uMouseInfluence: { value: 0.0 }
    };

    this.particles = new THREE.Points(geo, new THREE.ShaderMaterial({
      vertexShader: GalaxyShaders.vertexShader,
      fragmentShader: GalaxyShaders.fragmentShader,
      uniforms: this.galaxyUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    // Galaxy posicionada lejos — la cámara viaja hacia ella
    this.particles.position.set(0, 0, -300);
    this.scene.add(this.particles);

    this.raycastPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.raycastPlane.rotation.x = -Math.PI / 2;
    this.raycastPlane.position.copy(this.particles.position);
    this.scene.add(this.raycastPlane);
  }

  // ======== EVENTS ========
  _initEventListeners() {
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this._onResize(), 150);
    });
    window.addEventListener('orientationchange', () => setTimeout(() => this._onResize(), 300));

    if (!this.isMobile) {
      window.addEventListener('mousemove', (e) => this._onMouseMove(e));
    }
    window.addEventListener('touchstart', (e) => this._onTouchStart(e), { passive: true });
    window.addEventListener('touchmove', (e) => this._onTouchMove(e), { passive: true });
    window.addEventListener('touchend', () => this._onTouchEnd(), { passive: true });
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _onMouseMove(e) {
    if (this.phase !== 'explore') return;
    this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this._updateRaycast();

    // Parallax suave en explore
    gsap.to(this.camera.position, {
      x: this.cameraBase.x + this.mouse.x * 0.8,
      y: this.cameraBase.y + this.mouse.y * 0.5,
      duration: 2,
      ease: 'power2.out'
    });
  }

  _onTouchStart(e) {
    if (this.phase !== 'explore' || e.touches.length !== 1) return;
    this.mouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    this._updateRaycast();
  }

  _onTouchMove(e) {
    if (this.phase !== 'explore' || e.touches.length !== 1) return;
    this.mouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    this._updateRaycast();
    gsap.to(this.camera.position, {
      x: this.cameraBase.x + this.mouse.x * 0.4,
      y: this.cameraBase.y + this.mouse.y * 0.3,
      duration: 2.5,
      ease: 'power2.out'
    });
  }

  _onTouchEnd() {
    if (this.phase !== 'explore') return;
    gsap.to(this.galaxyUniforms.uMouseInfluence, { value: 0, duration: 1, ease: 'power2.out' });
  }

  _updateRaycast() {
    if (!this.mouseEnabled) return;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObject(this.raycastPlane);
    if (hits.length > 0) {
      this.mouseWorld.copy(hits[0].point).sub(this.particles.position);
      this.galaxyUniforms.uMouseInfluence.value = 1.0;
    }
  }

  // ======== CINEMATIC TRAVEL SEQUENCE ========
  async playCinematicTravel(onPhaseChange) {
    this.phase = 'warp';
    if (onPhaseChange) onPhaseChange('warp');

    const tl = gsap.timeline();

    // === FASE 1: Encendido de motores (0-1.5s) ===
    // Estrellas aparecen como puntos, empieza rumble
    tl.to(this.warpSpeed, {
      value: 0.3,
      duration: 1.5,
      ease: 'power2.in'
    }, 0);
    tl.to(this.cameraShake, {
      intensity: 0.05,
      duration: 1,
      ease: 'power2.in'
    }, 0.3);

    // === FASE 2: HIPERESPACIO (1.5-5.5s) ===
    // Aceleración brutal — estrellas se estiran, nubes pasan volando
    tl.to(this.warpSpeed, {
      value: 1.0,
      duration: 1.0,
      ease: 'power4.in'
    }, 1.5);
    tl.to(this.warpStretch, {
      value: 1.0,
      duration: 0.8,
      ease: 'power3.in'
    }, 1.5);
    tl.to(this.cameraShake, {
      intensity: 0.15,
      duration: 0.6,
      ease: 'power2.in'
    }, 1.5);
    // FOV se amplía para sensación de velocidad
    tl.to(this.camera, {
      fov: 110,
      duration: 1.2,
      ease: 'power3.in',
      onUpdate: () => this.camera.updateProjectionMatrix()
    }, 1.5);

    // Mantener hiperespacio
    tl.to({}, { duration: 2.5 }, 2.5);

    // === FASE 3: DESACELERACIÓN (5.5-8s) ===
    tl.call(() => {
      this.phase = 'decelerate';
      if (onPhaseChange) onPhaseChange('decelerate');
      // Mostrar galaxia
      this.particles.visible = true;
      this.galaxyUniforms.uScale.value = 0.01;
    }, [], 5.0);

    // Decelerar
    tl.to(this.warpSpeed, {
      value: 0.05,
      duration: 2.5,
      ease: 'power3.out'
    }, 5.0);
    tl.to(this.warpStretch, {
      value: 0.0,
      duration: 2.0,
      ease: 'power2.out'
    }, 5.0);
    tl.to(this.cameraShake, {
      intensity: 0.0,
      duration: 2.0,
      ease: 'power2.out'
    }, 5.5);
    // FOV vuelve a normal
    tl.to(this.camera, {
      fov: 65,
      duration: 2.5,
      ease: 'power2.out',
      onUpdate: () => this.camera.updateProjectionMatrix()
    }, 5.0);

    // Galaxia crece
    tl.to(this.galaxyUniforms.uScale, {
      value: 1.0,
      duration: 3.0,
      ease: 'elastic.out(1, 0.6)'
    }, 5.5);

    // Cámara viaja hacia la galaxia y se posiciona en órbita
    tl.to(this.camera.position, {
      x: 0,
      y: 5,
      z: -290,
      duration: 3.0,
      ease: 'power2.inOut'
    }, 5.0);

    // === FASE 4: ÓRBITA DE LLEGADA (8-11s) ===
    tl.call(() => {
      this.phase = 'arrive';
      if (onPhaseChange) onPhaseChange('arrive');
    }, [], 8.0);

    // Cámara orbita suavemente
    tl.to(this.camera.position, {
      x: 3,
      y: 4.5,
      z: -292,
      duration: 3.0,
      ease: 'power1.inOut'
    }, 8.0);

    // Warp stars se desvanecen
    tl.to(this.warpSpeed, {
      value: 0.0,
      duration: 2.0,
      ease: 'power2.out'
    }, 8.0);

    // === FASE 5: EXPLORACIÓN (11s+) ===
    tl.call(() => {
      this.phase = 'explore';
      this.cameraBase.x = this.camera.position.x;
      this.cameraBase.y = this.camera.position.y;
      this.cameraBase.z = this.camera.position.z;
      this.raycastPlane.position.copy(this.particles.position);
      if (onPhaseChange) onPhaseChange('explore');
    }, [], 11.0);

    return tl;
  }

  // ======== UPDATE PARAMS ========
  setBrightness(v) {
    this.params.brightness = v;
    this.galaxyUniforms.uBrightness.value = v;
    this.bgUniforms.uBrightness.value = v;
  }
  setSpeed(v) {
    this.params.speed = v;
    this.galaxyUniforms.uSpeed.value = v;
    this.bgUniforms.uSpeed.value = v;
  }
  setParticleSize(v) {
    this.params.particleSize = v;
    this.galaxyUniforms.uParticleSize.value = v;
  }
  setNebulaColor(hex) {
    this.params.nebulaColor.set(hex);
    this.ambientLight.color.set(hex);
  }
  setAccentColor(hex) {
    this.params.accentColor.set(hex);
  }
  setMouseEnabled(enabled) {
    this.mouseEnabled = enabled;
    if (!enabled) this.galaxyUniforms.uMouseInfluence.value = 0;
  }

  // ======== RENDER LOOP ========
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();
    this._animate();
  }

  stop() { this.isRunning = false; }

  _animate() {
    if (!this.isRunning) return;
    requestAnimationFrame(() => this._animate());

    const elapsed = this.clock.getElapsedTime();

    // Update all uniforms
    this.warpUniforms.uTime.value = elapsed;
    this.warpUniforms.uWarpSpeed.value = this.warpSpeed.value;
    this.warpUniforms.uStretch.value = this.warpStretch.value;
    this.cloudUniforms.uTime.value = elapsed;
    this.cloudUniforms.uWarpSpeed.value = this.warpSpeed.value;
    this.dustUniforms.uTime.value = elapsed;
    this.galaxyUniforms.uTime.value = elapsed;
    this.bgUniforms.uTime.value = elapsed;

    // Camera shake
    if (this.cameraShake.intensity > 0.001) {
      const shake = this.cameraShake.intensity;
      const shakeX = (Math.random() - 0.5) * shake;
      const shakeY = (Math.random() - 0.5) * shake;
      this.camera.rotation.x += shakeX * 0.1;
      this.camera.rotation.y += shakeY * 0.1;
    }

    // Galaxy rotation
    if (this.particles.visible) {
      this.particles.rotation.y = elapsed * 0.02 * this.params.speed;
    }

    // Camera look target
    if (this.phase === 'explore') {
      const target = this.particles.position.clone();
      this.camera.lookAt(target);
    } else if (this.phase === 'arrive') {
      this.camera.lookAt(this.particles.position);
    } else {
      // Durante warp, mirar hacia adelante
      this.camera.lookAt(this.camera.position.x, this.camera.position.y, this.camera.position.z - 10);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.renderer.dispose();
  }
}
