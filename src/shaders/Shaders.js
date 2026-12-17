// Arcane Realms — Shaders GLSL personnalisés
// Ciel, eau, auras, portails, cercles magiques, flammes, dissolution, lasers, éclairs, boucliers

import * as THREE from '../vendor/three.module.js';

const time = { value: 0 };
export function updateShaderTime(t) { time.value = t; }

// ------------------------------------------------------------------ CIEL
export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x2e6bb0) },
      uHorizon: { value: new THREE.Color(0xd6ecf8) },
      uBottom: { value: new THREE.Color(0x9fc4d8) },
      uSunColor: { value: new THREE.Color(0xfff0cc) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3) },
      uMoonDir: { value: new THREE.Vector3(-0.4, 0.7, -0.3) },
      uStarAlpha: { value: 0 },
      uCloud: { value: 0.25 },
      uTime: time,
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uHorizon, uBottom, uSunColor, uSunDir, uMoonDir;
      uniform float uStarAlpha, uCloud, uTime;
      varying vec3 vDir;
      float hash3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm2(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 sunN = normalize(uSunDir);
        vec3 moonN = normalize(uMoonDir);
        float sd = max(dot(d, sunN), 0.0);
        float md = max(dot(d, moonN), 0.0);
        vec3 col = mix(uBottom, uHorizon, smoothstep(0.0, 0.5, h));
        col = mix(col, uTop, smoothstep(0.42, 0.95, h));
        // lueur chaude à l'horizon du côté du soleil (aube / crépuscule)
        vec2 dh = normalize(d.xz + vec2(1e-4));
        vec2 sh2 = normalize(sunN.xz + vec2(1e-4));
        float warm = pow(1.0 - abs(d.y), 7.0) * pow(max(dot(dh, sh2), 0.0), 3.0) * (1.0 - smoothstep(0.2, 0.75, sunN.y));
        col = mix(col, uSunColor * 1.12, warm * 0.55);
        // étoiles
        vec3 cell = floor(d * 240.0);
        float s = hash3(cell);
        float tw = 0.55 + 0.45 * sin(uTime * 2.2 + s * 120.0);
        float star = step(0.9972, s) * tw;
        float skyMask = smoothstep(0.02, 0.35, h);
        col += vec3(0.85, 0.9, 1.0) * star * uStarAlpha * skyMask;
        // lune
        col += vec3(0.78, 0.84, 1.0) * (smoothstep(0.9992, 0.99975, md) * 2.4 + pow(md, 90.0) * 0.16) * uStarAlpha;
        // nuages volumétriques (FBM animé)
        if (d.y > 0.005 && uCloud > 0.01) {
          vec2 cp = d.xz / (d.y + 0.2) * 0.85 + vec2(uTime * 0.006, uTime * 0.0035);
          float n1 = fbm2(cp * 2.1 + 4.0);
          float n2 = fbm2(cp * 4.9 + 11.0);
          float shape = n1 * 0.72 + n2 * 0.28;
          float cov = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.3, shape);
          float fade = smoothstep(0.005, 0.14, d.y);
          float lit = clamp(pow(sd, 4.0) * 0.85 + (n2 - 0.5) * 0.5 + 0.35, 0.0, 1.0);
          vec3 shadowC = mix(uHorizon * 0.52, uTop * 0.55, 0.5);
          vec3 litC = mix(uHorizon, uSunColor * 1.15, 0.55);
          vec3 ccol = mix(shadowC, litC, lit);
          float rim = smoothstep(0.55, 1.0, shape) * pow(sd, 2.0);
          ccol += uSunColor * rim * 0.35;
          col = mix(col, ccol, cov * fade * (0.62 + 0.3 * uCloud));
        }
        // disque solaire + halo
        col += uSunColor * (pow(sd, 900.0) * 8.0 + pow(sd, 14.0) * 0.32 + pow(sd, 3.0) * 0.1);
        col += uHorizon * 0.12 * pow(1.0 - abs(d.y), 10.0);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// ------------------------------------------------------------------ EAU
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: time,
      uDeep: { value: new THREE.Color(0x1d5580) },
      uShallow: { value: new THREE.Color(0x3c9cc0) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
      uSunColor: { value: new THREE.Color(0xfff0cc) },
      uFogColor: { value: new THREE.Color(0xa9cbdd) },
      uFogDensity: { value: 0.006 },
      uNight: { value: 0.0 },
    },
    vertexShader: /* glsl */`
      uniform float uTime;
      varying vec3 vWorld;
      varying float vH;
      float wave(vec2 p) {
        float t = uTime;
        return sin(p.x * 0.07 + t * 0.9) * 0.32 + sin(p.y * 0.11 - t * 1.25) * 0.24 + sin((p.x + p.y) * 0.045 + t * 0.55) * 0.22
             + sin(p.x * 0.31 + p.y * 0.17 + t * 1.7) * 0.045;
      }
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = wave(wp.xz);
        wp.y += h;
        vH = h;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFogDensity, uNight;
      uniform vec3 uDeep, uShallow, uSunDir, uSunColor, uFogColor;
      varying vec3 vWorld;
      varying float vH;
      float wave(vec2 p) {
        float t = uTime;
        return sin(p.x * 0.07 + t * 0.9) * 0.32 + sin(p.y * 0.11 - t * 1.25) * 0.24 + sin((p.x + p.y) * 0.045 + t * 0.55) * 0.22
             + sin(p.x * 0.31 + p.y * 0.17 + t * 1.7) * 0.045;
      }
      float ripple(vec2 p) {
        float t = uTime;
        return sin(p.x * 0.29 + p.y * 0.17 + t * 2.1) * 0.055 + sin(p.x * -0.23 + p.y * 0.37 - t * 2.7) * 0.045
             + sin((p.x + p.y) * 0.63 + t * 3.4) * 0.028 + sin((p.x - p.y) * 1.05 - t * 4.1) * 0.014;
      }
      void main() {
        vec2 p = vWorld.xz;
        float e = 0.55;
        float hx = wave(p + vec2(e, 0.0)) - wave(p - vec2(e, 0.0));
        float hz = wave(p + vec2(0.0, e)) - wave(p - vec2(0.0, e));
        float rx = ripple(p + vec2(e * 0.6, 0.0)) - ripple(p - vec2(e * 0.6, 0.0));
        float rz = ripple(p + vec2(0.0, e * 0.6)) - ripple(p - vec2(0.0, e * 0.6));
        vec3 n = normalize(vec3(-(hx * 1.15 + rx * 1.9), 2.0 * e * 1.4, -(hz * 1.15 + rz * 1.9)));
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float ndv = max(dot(n, viewDir), 0.0);
        float fres = pow(1.0 - ndv, 4.0);
        float crest = clamp(vH * 1.05 + 0.45, 0.0, 1.0);
        vec3 col = mix(uDeep, uShallow, crest);
        col = mix(col, uShallow * 1.35 + vec3(0.06, 0.09, 0.1), fres * 0.6);
        vec3 sun = normalize(uSunDir);
        vec3 r = reflect(-viewDir, n);
        float rs = max(dot(r, sun), 0.0);
        float spec = pow(rs, 160.0) * 2.4 + pow(rs, 18.0) * 0.35;
        vec3 nGlit = normalize(n + vec3(sin(p.x * 2.3 + uTime * 5.0), 0.0, cos(p.y * 2.1 - uTime * 4.3)) * 0.35);
        float glit = pow(max(dot(nGlit, sun), 0.0), 420.0);
        col += uSunColor * (spec + glit * 4.5) * (1.0 - uNight);
        // écume sur les crêtes
        float foamN = sin(p.x * 0.31 + p.y * 0.23 + uTime * 1.4) * 0.06 + sin(p.x * 0.13 - p.y * 0.29 + uTime * 0.9) * 0.05;
        float foam = smoothstep(0.5, 0.68, vH + foamN);
        col += vec3(0.85, 0.95, 1.0) * foam * 0.42;
        // brume
        float d = length(cameraPosition - vWorld);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * d * d);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 0.94));
        float alpha = mix(0.93, 0.85, fres);
        gl_FragColor = vec4(col * (1.0 - uNight * 0.35), alpha);
      }`,
  });
}

// ------------------------------------------------------------------ LUEUR / AURA / PROJECTILES
export function createGlowMaterial(color = 0x66ccff, opts = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: opts.side ?? THREE.DoubleSide, fog: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opts.opacity ?? 1 },
      uTime: time,
      uFresnel: { value: opts.fresnel ?? 2.2 },
      uPulse: { value: opts.pulse ?? 0.25 },
      uCore: { value: opts.core ?? 0.2 },
    },
    vertexShader: /* glsl */`
      varying vec3 vNormal, vView, vPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        vPos = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      uniform float uOpacity, uTime, uFresnel, uPulse, uCore;
      varying vec3 vNormal, vView, vPos;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), uFresnel);
        float p = 1.0 + sin(uTime * 5.0 + vPos.y * 6.0 + vPos.x * 3.0) * uPulse;
        vec3 col = uColor * (f * 1.7 + uCore) * p;
        gl_FragColor = vec4(col, (f * 0.85 + 0.25) * uOpacity);
      }`,
  });
}

export function createAuraMaterial(color = 0xffd27a) {
  return createGlowMaterial(color, { opacity: 0.55, fresnel: 2.6, pulse: 0.35, core: 0.12, side: THREE.FrontSide });
}

export function createShieldMaterial(color = 0x7fd8ff) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: time, uOpacity: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec3 vN, vV, vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uOpacity;
      varying vec3 vN, vV, vP;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        float hex = smoothstep(0.86, 0.95, abs(sin(vP.x * 14.0 + uTime) * sin(vP.y * 14.0) * sin(vP.z * 14.0 + uTime * 0.5)));
        vec3 col = uColor * (f * 1.9 + hex * 0.55 + 0.08);
        gl_FragColor = vec4(col, (f * 0.7 + hex * 0.2 + 0.08) * uOpacity);
      }`,
  });
}

// ------------------------------------------------------------------ CERCLE MAGIQUE
export function createMagicCircleMaterial(color = 0x8ab4ff) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: time, uOpacity: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uOpacity;
      varying vec2 vUv;
      float ring(float r, float r0, float w) { return smoothstep(w, 0.0, abs(r - r0)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float rings = ring(r, 0.92, 0.03) + ring(r, 0.78, 0.012) * 0.7 + ring(r, 0.42, 0.02) * 0.8;
        float rot = a + uTime * 0.45;
        float runes = step(0.55, abs(sin(rot * 9.0))) * ring(r, 0.85, 0.055);
        float rot2 = a - uTime * 0.6;
        float runes2 = step(0.6, abs(sin(rot2 * 5.0))) * ring(r, 0.6, 0.045);
        float star = ring(r, 0.42 + 0.16 * cos(a * 4.0 + uTime * 0.3), 0.02) * 0.6;
        float cell = hash(floor(p * 9.0 + floor(uTime * 2.0)));
        float spark = step(0.94, cell) * smoothstep(1.0, 0.2, r) * 0.8;
        float glow = rings + runes * 0.9 + runes2 * 0.8 + star + spark + smoothstep(1.0, 0.0, r) * 0.12;
        gl_FragColor = vec4(uColor * glow * 1.6, clamp(glow, 0.0, 1.0) * uOpacity);
      }`,
  });
}

// ------------------------------------------------------------------ PORTAIL
export function createPortalMaterial(colorA = 0x7a5cff, colorB = 0x7fe0ff) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: {
      uA: { value: new THREE.Color(colorA) }, uB: { value: new THREE.Color(colorB) },
      uTime: time, uOpacity: { value: 0.9 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uA, uB; uniform float uTime, uOpacity;
      varying vec2 vUv;
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { s += a * (sin(p.x * 1.8 + uTime * 0.7) * cos(p.y * 1.6 - uTime * 0.5) * 0.5 + 0.5); p *= 1.7; a *= 0.55; }
        return s;
      }
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float edge = smoothstep(1.0, 0.86, r);
        float swirl = fbm(vec2(cos(a + r * 5.0 - uTime * 1.6), sin(a + r * 5.0 - uTime * 1.6)) * (1.4 + r * 2.4));
        vec3 col = mix(uA, uB, clamp(swirl * 1.3 + r * 0.4 - 0.2, 0.0, 1.0));
        col *= 0.6 + swirl * 1.6;
        float rim = smoothstep(0.82, 0.95, r) * smoothstep(1.0, 0.95, r);
        col += mix(uB, vec3(1.0), 0.4) * rim * 1.8;
        col += vec3(1.0) * smoothstep(0.25, 0.0, r) * 0.8;
        gl_FragColor = vec4(col, edge * (0.55 + swirl * 0.6) * uOpacity);
      }`,
  });
}

// ------------------------------------------------------------------ FLAMMES (panneaux de feu)
export function createFlameMaterial(color = 0xff7a2a) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: time, uSeed: { value: Math.random() * 10 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uSeed;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        vec2 uv = vUv;
        float n = noise(vec2(uv.x * 5.0 + uSeed, uv.y * 4.0 - uTime * 3.2)) * 0.6 + noise(vec2(uv.x * 11.0 - uSeed, uv.y * 8.0 - uTime * 5.0)) * 0.4;
        float shape = smoothstep(0.0, 0.25, uv.x) * smoothstep(1.0, 0.75, uv.x) * smoothstep(1.0, 0.15, uv.y + (n - 0.5) * 0.5);
        float flame = shape * n;
        float core = smoothstep(0.35, 0.85, flame);
        vec3 col = mix(uColor, vec3(1.0, 0.92, 0.6), core * 0.8);
        float alpha = smoothstep(0.12, 0.55, flame);
        gl_FragColor = vec4(col * (0.9 + core * 1.6), alpha);
      }`,
  });
}

// ------------------------------------------------------------------ DISSOLUTION (mort des ennemis)
export function createDissolveMaterial(color = 0x8899aa, edge = 0xffffff, progress = 0) {
  return new THREE.ShaderMaterial({
    transparent: false, side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) }, uEdge: { value: new THREE.Color(edge) },
      uProgress: { value: progress }, uTime: time,
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor, uEdge; uniform float uProgress, uTime;
      varying vec3 vWorld;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p); vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash(i), n100 = hash(i + vec3(1,0,0)), n010 = hash(i + vec3(0,1,0)), n110 = hash(i + vec3(1,1,0));
        float n001 = hash(i + vec3(0,0,1)), n101 = hash(i + vec3(1,0,1)), n011 = hash(i + vec3(0,1,1)), n111 = hash(i + vec3(1,1,1));
        return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
      }
      void main() {
        float n = noise(vWorld * 2.6 + vec3(0.0, uTime * 0.3, 0.0)) * 0.65 + noise(vWorld * 7.0) * 0.35;
        float th = uProgress * 1.15 - 0.08;
        if (n < th) discard;
        float rim = smoothstep(th + 0.09, th, n);
        vec3 col = mix(uColor, uEdge, rim * 0.9) + uEdge * rim * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// ------------------------------------------------------------------ ÉCLAIR / FAISCEAU
export function createBeamMaterial(color = 0xffffff, opts = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) }, uTime: time, uOpacity: { value: opts.opacity ?? 1 }, uSeed: { value: Math.random() * 20 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uOpacity, uSeed;
      varying vec2 vUv;
      float hash(float x) { return fract(sin(x * 127.1 + uSeed) * 43758.5453); }
      void main() {
        float edge = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
        edge = pow(edge, 1.6);
        float flick = 0.75 + 0.25 * sin(vUv.x * 40.0 + uTime * 30.0 + hash(floor(vUv.x * 14.0)) * 20.0);
        float core = smoothstep(0.42, 0.5, vUv.y) * smoothstep(0.58, 0.5, vUv.y);
        vec3 col = uColor * (0.8 + edge * 1.8) + vec3(1.0) * core * 0.9;
        float fade = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
        gl_FragColor = vec4(col, edge * flick * fade * uOpacity);
      }`,
  });
}

// ------------------------------------------------------------------ TRAÎNÉE / ARC DE COUP
export function createSlashMaterial(color = 0xffffff) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: time, uOpacity: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        float body = pow(vUv.y, 1.8) * smoothstep(1.0, 0.2, vUv.y);
        float along = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float streak = 0.75 + 0.25 * sin(vUv.x * 30.0 - uTime * 20.0);
        vec3 col = mix(uColor, vec3(1.0), pow(body, 3.0) * 0.7);
        gl_FragColor = vec4(col * (1.0 + body * 1.5), body * along * streak * uOpacity);
      }`,
  });
}

// ------------------------------------------------------------------ MATÉRIAU SIMPLE AVEC DISSOLUTION PAR OPACITÉ
export function makeLightGlowSprite(color = 0xffffff, size = 1) {
  const geo = new THREE.SphereGeometry(0.5 * size, 16, 12);
  const mat = createGlowMaterial(color, { opacity: 1, fresnel: 1.2, pulse: 0.2, core: 1.2, side: THREE.FrontSide });
  return new THREE.Mesh(geo, mat);
}

export function makeMagicCircle(color = 0x8ab4ff, radius = 3) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = createMagicCircleMaterial(color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}
