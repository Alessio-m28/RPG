// Arcane Realms — Post-traitement : bloom, god rays, étalonnage cinéma, vignette, grain, netteté, distorsion de vitesse, éclats de dégâts

import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';

// ---- Rayons crépusculaires (god rays) : marche radiale vers le soleil
const RaysShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSunPos: { value: new THREE.Vector2(0.5, 0.7) },
    uIntensity: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uSunPos;
    uniform float uIntensity;
    varying vec2 vUv;
    void main() {
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      if (uIntensity < 0.002) { gl_FragColor = vec4(base, 1.0); return; }
      vec2 delta = (uSunPos - vUv);
      float dist = length(delta);
      vec2 stepv = delta / 22.0 * clamp(dist * 1.15, 0.12, 0.85);
      vec2 uv = vUv;
      float acc = 0.0;
      float wsum = 0.0;
      for (int i = 0; i < 22; i++) {
        uv += stepv;
        vec3 s = texture2D(tDiffuse, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
        float lum = dot(s, vec3(0.299, 0.587, 0.114));
        float w = 1.0 - float(i) / 22.0;
        acc += smoothstep(0.62, 1.15, lum) * w;
        wsum += w;
      }
      vec3 rays = vec3(1.0, 0.84, 0.6) * (acc / wsum) * uIntensity * 2.6;
      float sunFall = 1.0 - smoothstep(0.0, 0.9, dist);
      gl_FragColor = vec4(base + rays * (0.3 + 0.7 * sunFall), 1.0);
    }
  `,
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uVignette: { value: 0.8 },
    uDamage: { value: 0 },
    uSpeed: { value: 0 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(1, 1, 1) },
    uDesat: { value: 0 },
    uCine: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uDamage;
    uniform float uSpeed;
    uniform float uFlash;
    uniform float uDesat;
    uniform float uCine;
    uniform vec2 uTexel;
    uniform vec3 uFlashColor;
    varying vec2 vUv;

    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      // légère distorsion en sprint
      vec2 uv = 0.5 + c * (1.0 - uSpeed * 0.045 * r2);
      // aberration chromatique : discrète au repos, marquée aux bords en sprint / dégâts
      float ca = 0.0011 + uSpeed * 0.0042 + uDamage * 0.005 + uCine * 0.0018;
      vec2 off = c * r2 * ca * 2.2 + c * ca * 0.35;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;
      // netteté (unsharp mask)
      vec3 blur = (
        texture2D(tDiffuse, uv + vec2(uTexel.x, 0.0)).rgb +
        texture2D(tDiffuse, uv - vec2(uTexel.x, 0.0)).rgb +
        texture2D(tDiffuse, uv + vec2(0.0, uTexel.y)).rgb +
        texture2D(tDiffuse, uv - vec2(0.0, uTexel.y)).rgb) * 0.25;
      col = max(col + (col - blur) * 0.34, vec3(0.0));
      // étalonnage : courbe en S, teinte chaude côté hautes lumières, ombres froides
      col = pow(max(col, vec3(0.0)), vec3(1.07));
      col = mix(col, col * vec3(1.075, 1.0, 0.925), 0.55 + uCine * 0.25);
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col += vec3(-0.012, 0.0, 0.022) * (1.0 - smoothstep(0.0, 0.5, luma));
      col = mix(vec3(luma), col, 1.14 - uDesat * 0.55);
      // contraste doux
      col = mix(col, col * col * (3.0 - 2.0 * col * 0.85), 0.16 + uCine * 0.12);
      // vignette
      float vig = smoothstep(0.98, 0.28, r2 * 2.0);
      col *= mix(1.0, vig, uVignette + uCine * 0.2);
      // dégâts : bords rouges pulsants
      float edge = smoothstep(0.16, 0.58, r2);
      float pulse = 0.72 + 0.28 * sin(uTime * 7.0);
      col = mix(col, vec3(0.62, 0.03, 0.03) + col * 0.4, edge * uDamage * pulse);
      // flash (niveau supérieur, coup critique, etc.)
      col = mix(col, uFlashColor, uFlash);
      // grain de pellicule animé
      vec2 gp = gl_FragCoord.xy + vec2(uTime * 61.7, uTime * 37.3);
      float gr = fract(sin(dot(gp, vec2(12.9898, 78.233))) * 43758.5453);
      col += (gr - 0.5) * (0.03 + uCine * 0.022) * (1.0 - uDesat * 0.6);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class PostFX {
  constructor(game, renderer, scene, camera) {
    this.game = game;
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.quality = 'medium';
    this.enabled = true;
    this.rayPow = 0.75;

    const size = renderer.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, size.x), Math.max(1, size.y)), 0.55, 0.7, 0.8);
    this.composer.addPass(this.bloom);
    this.rays = new ShaderPass(RaysShader);
    this.composer.addPass(this.rays);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.output = new OutputPass();
    this.composer.addPass(this.output);

    this.speedTarget = 0; this.speed = 0;
    this.damageTarget = 0; this.damage = 0;
    this.flash = 0; this.flashColor = new THREE.Color(1, 1, 1);
    this.desat = 0;
    this.cine = 0; this.cineTarget = 0;
    this._sunV = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this.setQuality(this.quality);
  }

  setQuality(q) {
    this.quality = q;
    if (q === 'low') {
      this.enabled = false;
      this.bloom.strength = 0;
      this.rays.enabled = false;
    } else if (q === 'medium') {
      this.enabled = true;
      this.bloom.strength = 0.55; this.bloom.radius = 0.68; this.bloom.threshold = 0.8;
      this.grade.uniforms.uVignette.value = 0.78;
      this.rays.enabled = true; this.rayPow = 0.62;
    } else {
      this.enabled = true;
      this.bloom.strength = 0.82; this.bloom.radius = 0.84; this.bloom.threshold = 0.72;
      this.grade.uniforms.uVignette.value = 0.86;
      this.rays.enabled = true; this.rayPow = 1.0;
    }
  }

  resize(w, h) {
    const pr = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w, h);
    this.grade.uniforms.uTexel.value.set(1 / Math.max(1, w * pr), 1 / Math.max(1, h * pr));
  }

  // signaux envoyés par le gameplay
  setCinematic(v) { this.cineTarget = v ? 1 : 0; }
  pulseDamage(v = 1) { this.damageTarget = Math.min(1.6, Math.max(this.damageTarget * 0.9, v)); }
  setSpeed(v) { this.speedTarget = v; }
  doFlash(color = 0xffffff, amount = 0.5) {
    this.flashColor.setHex(color);
    this.flash = Math.min(0.85, this.flash + amount);
  }

  update(dt) {
    this.speed += (this.speedTarget - this.speed) * Math.min(1, dt * 6);
    this.damage += (this.damageTarget - this.damage) * Math.min(1, dt * 9);
    this.damageTarget = Math.max(0, this.damageTarget - dt * 1.6);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    const p = this.game.player;
    const dead = p && !p.alive ? 1 : 0;
    this.desat += (dead - this.desat) * Math.min(1, dt * 2);
    this.cine += (this.cineTarget - this.cine) * Math.min(1, dt * 3.5);
    const u = this.grade.uniforms;
    u.uTime.value = this.game.time || 0;
    u.uSpeed.value = this.speed;
    u.uDamage.value = this.damage;
    u.uFlash.value = this.flash;
    u.uFlashColor.value.copy(this.flashColor);
    u.uDesat.value = this.desat;
    u.uCine.value = this.cine;

    // god rays : position écran du soleil
    const w = this.game.world;
    const ru = this.rays.uniforms;
    if (w && w.sunDir && this.camera) {
      const dayT = Math.max(0, Math.min(1, (w.sunDir.y + 0.04) / 0.3));
      const cam = this.camera;
      cam.getWorldDirection(this._camDir);
      this._sunV.copy(w.sunDir).multiplyScalar(200).add(cam.position).project(cam);
      const facing = Math.max(0, this._camDir.dot(w.sunDir));
      const inView = Math.abs(this._sunV.x) < 1.4 && Math.abs(this._sunV.y) < 1.4 ? 1 : 0;
      let inten = dayT * (0.2 + 0.8 * facing * facing) * inView * this.rayPow;
      if (w.inDungeon) inten = 0;
      if (w.weather === 'storm' || w.weather === 'rain') inten *= 0.45;
      ru.uSunPos.value.set(this._sunV.x * 0.5 + 0.5, this._sunV.y * 0.5 + 0.5);
      ru.uIntensity.value += (inten - ru.uIntensity.value) * Math.min(1, dt * 4);
    } else {
      ru.uIntensity.value = 0;
    }
  }

  render(dt) {
    if (this.enabled) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
