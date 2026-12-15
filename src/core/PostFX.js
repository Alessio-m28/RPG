// Arcane Realms — Post-traitement : bloom, color grading, vignette, distorsion de vitesse, éclats de dégâts

import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.8 },
    uDamage: { value: 0 },
    uSpeed: { value: 0 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(1, 1, 1) },
    uDesat: { value: 0 },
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
    uniform vec3 uFlashColor;
    varying vec2 vUv;

    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      // légère distorsion en sprint
      vec2 uv = 0.5 + c * (1.0 - uSpeed * 0.045 * r2);
      vec3 col = texture2D(tDiffuse, uv).rgb;
      // aberration chromatique aux bords (vitesse / dégâts)
      float ab = (uSpeed * 0.006 + uDamage * 0.008) * r2;
      if (ab > 0.0001) {
        col.r = mix(col.r, texture2D(tDiffuse, uv + c * ab).r, 0.75);
        col.b = mix(col.b, texture2D(tDiffuse, uv - c * ab).b, 0.75);
      }
      // color grading : contraste, teinte chaude légère, saturation
      col = pow(max(col, vec3(0.0)), vec3(1.07));
      col = mix(col, col * vec3(1.07, 1.0, 0.93), 0.55);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.12 - uDesat * 0.55);
      // vignette
      float vig = smoothstep(0.98, 0.28, r2 * 2.0);
      col *= mix(1.0, vig, uVignette);
      // dégâts : bords rouges pulsants
      float edge = smoothstep(0.16, 0.58, r2);
      float pulse = 0.72 + 0.28 * sin(uTime * 7.0);
      col = mix(col, vec3(0.62, 0.03, 0.03) + col * 0.4, edge * uDamage * pulse);
      // flash (niveau supérieur, coup critique, etc.)
      col = mix(col, uFlashColor, uFlash);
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

    const size = renderer.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, size.x), Math.max(1, size.y)), 0.55, 0.7, 0.8);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.output = new OutputPass();
    this.composer.addPass(this.output);

    this.speedTarget = 0; this.speed = 0;
    this.damageTarget = 0; this.damage = 0;
    this.flash = 0; this.flashColor = new THREE.Color(1, 1, 1);
    this.desat = 0;
    this.setQuality(this.quality);
  }

  setQuality(q) {
    this.quality = q;
    if (q === 'low') {
      this.enabled = false;
      this.bloom.strength = 0;
    } else if (q === 'medium') {
      this.enabled = true;
      this.bloom.strength = 0.5; this.bloom.radius = 0.65; this.bloom.threshold = 0.82;
      this.grade.uniforms.uVignette.value = 0.78;
    } else {
      this.enabled = true;
      this.bloom.strength = 0.78; this.bloom.radius = 0.82; this.bloom.threshold = 0.74;
      this.grade.uniforms.uVignette.value = 0.85;
    }
  }

  resize(w, h) {
    const pr = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w, h);
  }

  // signaux envoyés par le gameplay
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
    const u = this.grade.uniforms;
    u.uTime.value = this.game.time || 0;
    u.uSpeed.value = this.speed;
    u.uDamage.value = this.damage;
    u.uFlash.value = this.flash;
    u.uFlashColor.value.copy(this.flashColor);
    u.uDesat.value = this.desat;
  }

  render(dt) {
    if (this.enabled) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
