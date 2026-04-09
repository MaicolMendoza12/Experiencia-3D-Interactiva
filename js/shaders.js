/* ============================================
   Shaders GLSL — MayTec Viaje Espacial + Galaxia
   ============================================ */

const GalaxyShaders = {

  // ======== WARP STARS (viaje hiperespacio) ========
  warpVertexShader: /* glsl */ `
    uniform float uTime;
    uniform float uWarpSpeed;
    uniform float uStretch;

    attribute float aSize;
    attribute float aSpeed;
    attribute vec3 aColor;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vColor = aColor;

      vec3 pos = position;
      float depth = 200.0;
      pos.z = mod(pos.z + uTime * aSpeed * uWarpSpeed * 80.0, depth) - depth * 0.5;

      float zNorm = (pos.z + depth * 0.5) / depth;
      vAlpha = smoothstep(0.0, 0.3, zNorm) * smoothstep(1.0, 0.6, zNorm);
      vAlpha *= 0.3 + uWarpSpeed * 0.7;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      float size = aSize * (150.0 / -mvPosition.z);
      gl_PointSize = clamp(size * (1.0 + uStretch * 5.0), 1.0, 80.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  warpFragmentShader: /* glsl */ `
    uniform float uStretch;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec2 uv = gl_PointCoord - 0.5;

      if (uStretch > 0.1) {
        uv.y /= (1.0 + uStretch * 6.0);
      }
      float dist = length(uv);
      if (dist > 0.5) discard;

      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      alpha *= alpha;
      alpha *= vAlpha;

      vec3 color = vColor;
      float core = 1.0 - smoothstep(0.0, 0.12, dist);
      color += core * 0.6;

      gl_FragColor = vec4(color, alpha);
    }
  `,

  // ======== NEBULA CLOUDS (nubes que vuelan) ========
  nebulaCloudVertexShader: /* glsl */ `
    uniform float uTime;
    uniform float uWarpSpeed;

    attribute float aSize;
    attribute float aOpacity;
    attribute vec3 aColor;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vColor = aColor;

      vec3 pos = position;
      float depth = 150.0;
      pos.z = mod(pos.z + uTime * uWarpSpeed * 40.0, depth) - depth * 0.5;

      float zNorm = (pos.z + depth * 0.5) / depth;
      vAlpha = aOpacity * smoothstep(0.0, 0.2, zNorm) * smoothstep(1.0, 0.5, zNorm) * uWarpSpeed;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = clamp(aSize * (500.0 / -mvPosition.z), 20.0, 300.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  nebulaCloudFragmentShader: /* glsl */ `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float dist = length(uv);
      if (dist > 0.5) discard;

      float alpha = exp(-dist * dist * 6.0) * vAlpha * 0.35;

      gl_FragColor = vec4(vColor, alpha);
    }
  `,

  // ======== DUST PARTICLES (polvo cósmico ambiental) ========
  dustVertexShader: /* glsl */ `
    uniform float uTime;
    uniform float uDrift;

    attribute float aSize;
    attribute vec3 aVelocity;

    varying float vAlpha;

    void main() {
      vec3 pos = position;
      pos += aVelocity * uTime * uDrift;

      // wrap around
      pos = mod(pos + 50.0, 100.0) - 50.0;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      float size = aSize * (80.0 / -mvPosition.z);
      gl_PointSize = clamp(size, 0.5, 8.0);

      float d = length(mvPosition.xyz);
      vAlpha = smoothstep(80.0, 10.0, d) * 0.4;

      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  dustFragmentShader: /* glsl */ `
    varying float vAlpha;

    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float dist = length(uv);
      if (dist > 0.5) discard;

      float alpha = (1.0 - smoothstep(0.0, 0.5, dist)) * vAlpha;

      gl_FragColor = vec4(vec3(0.6, 0.7, 1.0), alpha);
    }
  `,

  // ======== GALAXY PARTICLES ========
  vertexShader: /* glsl */ `
    uniform float uTime;
    uniform float uSpeed;
    uniform float uBrightness;
    uniform float uParticleSize;
    uniform float uScale;
    uniform vec3 uMouseWorld;
    uniform float uMouseInfluence;

    attribute float aSize;
    attribute float aRandomness;
    attribute float aAngle;
    attribute float aRadius;
    attribute float aArm;
    attribute vec3 aColor;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vDistFromCenter;

    float hash(float n) { return fract(sin(n) * 43758.5453123); }
    float noise(float x) {
      float i = floor(x); float f = fract(x);
      return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
    }

    void main() {
      float time = uTime * uSpeed;

      float armCount = 4.0;
      float armAngle = aArm * (6.28318 / armCount);
      float spiralFactor = aRadius * 0.5;
      float angle = aAngle + armAngle + spiralFactor + time * (0.08 / (aRadius + 0.3));

      float r = aRadius;
      float noiseVal = noise(aAngle * 10.0 + time * 0.3) * aRandomness * 0.5;

      vec3 pos;
      pos.x = cos(angle) * r + noiseVal * cos(angle + 1.57);
      pos.z = sin(angle) * r + noiseVal * sin(angle + 1.57);
      pos.y = (noise(aAngle * 5.0 + time * 0.2) - 0.5) * aRandomness * 0.3 * (1.0 - r * 0.15);

      if (uMouseInfluence > 0.0) {
        vec3 toMouse = uMouseWorld - pos;
        float mouseDist = length(toMouse);
        if (mouseDist < 2.5) {
          pos += normalize(toMouse) * (1.0 - mouseDist / 2.5) * 0.4 * uMouseInfluence;
        }
      }

      pos *= uScale;
      vDistFromCenter = length(pos.xz) / 6.0;

      vAlpha = (1.0 - vDistFromCenter * 0.7) * uBrightness;
      vAlpha = clamp(vAlpha, 0.05, 1.0);
      vAlpha *= 0.7 + 0.3 * noise(aAngle * 100.0 + time * 2.0);

      vColor = aColor;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = clamp(aSize * uParticleSize * uScale * (300.0 / -mvPosition.z), 0.5, 50.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,

  fragmentShader: /* glsl */ `
    uniform vec3 uNebulaColor;
    uniform vec3 uAccentColor;
    uniform float uBrightness;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vDistFromCenter;

    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float dist = length(uv);
      if (dist > 0.5) discard;

      float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
      alpha *= alpha * vAlpha;

      vec3 color = mix(uAccentColor, uNebulaColor, vDistFromCenter);
      color = mix(color, vColor, 0.4) * uBrightness;

      if (vDistFromCenter < 0.15) {
        float coreGlow = 1.0 - vDistFromCenter / 0.15;
        color += vec3(1.0, 0.95, 0.85) * coreGlow * 0.6 * uBrightness;
      }

      gl_FragColor = vec4(color, alpha);
    }
  `,

  // ======== BACKGROUND NEBULA SPHERE ========
  nebulaVertexShader: /* glsl */ `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPos.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  nebulaFragmentShader: /* glsl */ `
    uniform float uTime;
    uniform float uSpeed;
    uniform vec3 uNebulaColor;
    uniform float uBrightness;

    varying vec3 vWorldPosition;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2D(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1,0)), u.x),
                 mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 6; i++) { v += a * noise2D(p); p *= 2.0; a *= 0.5; }
      return v;
    }

    void main() {
      float time = uTime * uSpeed * 0.05;
      vec3 dir = normalize(vWorldPosition);
      vec2 sUv = vec2(atan(dir.z, dir.x) * 0.159155, asin(dir.y) * 0.31831 + 0.5);

      float n1 = fbm(sUv * 4.0 + time * 0.2);
      float n2 = fbm(sUv * 8.0 - time * 0.15);
      float n3 = fbm(sUv * 16.0 + time * 0.1);
      float nebula = pow(n1 * 0.6 + n2 * 0.3 + n3 * 0.1, 1.8);

      // Múltiples capas de estrellas
      float stars = 0.0;
      for (int layer = 0; layer < 3; layer++) {
        float scale = 200.0 + float(layer) * 180.0;
        vec2 starUv = sUv * scale;
        float sn = hash21(floor(starUv));
        float thresh = 0.984 - float(layer) * 0.004;
        if (sn > thresh) {
          float tw = 0.5 + 0.5 * sin(uTime * (2.0 + float(layer)) + sn * 100.0);
          stars += tw * smoothstep(thresh, 1.0, sn) * (1.0 - float(layer) * 0.2);
        }
      }

      vec3 col = vec3(0.008, 0.004, 0.016);
      col += uNebulaColor * nebula * 0.2 * uBrightness;
      col += vec3(0.12, 0.04, 0.2) * nebula * 0.12;
      col += vec3(stars);

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
