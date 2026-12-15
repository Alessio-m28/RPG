// Arcane Realms — Effets visuels : particules, météo, projectiles, sorts, zones, explosions

import * as THREE from '../vendor/three.module.js';
import {
  createGlowMaterial, createMagicCircleMaterial, createBeamMaterial, createSlashMaterial,
  createDissolveMaterial, createShieldMaterial, makeMagicCircle,
} from '../shaders/Shaders.js';
import { clamp, rand, lerp } from '../core/Utils.js';

// ------------------------------------------------------------ PARTICULES CPU (shader GPU pour le rendu)
class Particles {
  constructor(scene, max = 1800) {
    this.max = max;
    this.cursor = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.size1 = new Float32Array(max);
    this.alive = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.geo = geo;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: window.innerHeight * 0.5 } },
      vertexShader: /* glsl */`
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        uniform float uScale;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uScale / max(0.5, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = length(d);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.05, r);
          gl_FragColor = vec4(vColor * (1.0 + a * 0.6), a * vAlpha);
        }`,
    });
    this.mat = mat;
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    scene.add(this.points);
  }
  setMax(max) {
    // Réduit le nombre de particules actives selon la qualité
    this.effectiveMax = max;
  }
  spawn(opts) {
    const count = Math.round((opts.count ?? 10) * this.qualityFactor());
    const pos = opts.pos;
    const color = opts.color ?? 0xffffff;
    const colorVar = opts.colorVar ?? 0;
    const speed = opts.speed ?? 3;
    const life = opts.life ?? 0.6;
    const size = opts.size ?? 0.22;
    const dir = opts.dir; // THREE.Vector3 optionnel
    const spread = opts.spread ?? 0.6;
    const up = opts.up ?? 0;
    const gravity = opts.gravity ?? -4;
    const drag = opts.drag ?? 1.5;
    const c = new THREE.Color(color);
    const cr = (c.r), cg = (c.g), cb = (c.b);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const i3 = i * 3;
      this.pos[i3] = pos.x + rand(-0.12, 0.12);
      this.pos[i3 + 1] = pos.y + rand(-0.12, 0.12);
      this.pos[i3 + 2] = pos.z + rand(-0.12, 0.12);
      let vx, vy, vz;
      if (dir) {
        vx = dir.x * speed + rand(-spread, spread) * speed * 0.4;
        vy = dir.y * speed + rand(-spread, spread) * speed * 0.4 + up;
        vz = dir.z * speed + rand(-spread, spread) * speed * 0.4;
      } else {
        const th = rand(0, Math.PI * 2);
        const ph = Math.acos(rand(-1, 1));
        const sp = speed * rand(0.35, 1);
        vx = Math.sin(ph) * Math.cos(th) * sp;
        vy = Math.cos(ph) * sp * (opts.hemisphere ? Math.abs(1) : 1) + up;
        vz = Math.sin(ph) * Math.sin(th) * sp;
        if (opts.hemisphere && vy < 0) vy = -vy;
      }
      this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
      const cvar = 1 + rand(-colorVar, colorVar);
      this.col[i3] = clamp(cr * cvar, 0, 1.5); this.col[i3 + 1] = clamp(cg * cvar, 0, 1.5); this.col[i3 + 2] = clamp(cb * cvar, 0, 1.5);
      this.life[i] = life * rand(0.7, 1.15);
      this.maxLife[i] = this.life[i];
      this.gravity[i] = gravity;
      this.drag[i] = drag;
      this.size0[i] = size * rand(0.7, 1.3);
      this.size1[i] = opts.shrink === false ? this.size0[i] : size * 0.15;
      this.size[i] = this.size0[i];
      this.alpha[i] = 1;
      this.alive++;
    }
  }
  qualityFactor() { return this.qf ?? 1; }
  update(dt) {
    const pos = this.pos, vel = this.vel;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; this.size[i] = 0; } continue; }
      this.life[i] -= dt;
      const i3 = i * 3;
      const k = Math.exp(-this.drag[i] * dt);
      vel[i3] *= k; vel[i3 + 1] = vel[i3 + 1] * k + this.gravity[i] * dt; vel[i3 + 2] *= k;
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
      const t = clamp(this.life[i] / this.maxLife[i], 0, 1);
      this.alpha[i] = t;
      this.size[i] = lerp(this.size1[i], this.size0[i], t);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  }
  resize(h) { this.mat.uniforms.uScale.value = h * 0.5; }
}

// ------------------------------------------------------------ MÉTÉO GPU
class WeatherFX {
  constructor(scene, count = 900) {
    this.mode = 0; // 0 clair, 1 pluie, 2 neige, 3 sable, 4 braises
    this.currentMode = 0;
    this.positions = new Float32Array(count * 3);
    this.rands = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.positions[i * 3] = rand(-32, 32);
      this.positions[i * 3 + 1] = rand(-6, 22);
      this.positions[i * 3 + 2] = rand(-32, 32);
      this.rands[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(this.rands, 1));
    this.geo = geo;
    const count_ = count;
    this.count = count_;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uMode: { value: 0 }, uCam: { value: new THREE.Vector3() },
        uColor: { value: new THREE.Color(0xaaccff) }, uSize: { value: 2.2 }, uOpacity: { value: 0 }, uIntensity: { value: 1 },
      },
      vertexShader: /* glsl */`
        attribute float aRand;
        uniform float uTime, uMode, uSize, uIntensity;
        uniform vec3 uCam;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float t = uTime;
          if (uMode < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vAlpha = 0.0; return; }
          if (uMode < 1.5) {
            // pluie
            p.y = mod(p.y - t * (34.0 + aRand * 14.0), 28.0) - 6.0;
            p.x = mod(p.x - t * 3.0 + 32.0, 64.0) - 32.0;
            vAlpha = 0.55 + aRand * 0.35;
          } else if (uMode < 2.5) {
            // neige
            p.y = mod(p.y - t * (1.4 + aRand * 1.6), 28.0) - 6.0;
            p.x += sin(t * 0.8 + aRand * 30.0) * 1.8;
            p.z += cos(t * 0.6 + aRand * 24.0) * 1.8;
            vAlpha = 0.65 + aRand * 0.35;
          } else if (uMode < 3.5) {
            // sable
            p.x = mod(p.x - t * (13.0 + aRand * 9.0) + 32.0, 64.0) - 32.0;
            p.y = mod(p.y + sin(t * 1.8 + aRand * 10.0) * 0.9 + 6.0, 16.0) - 2.0;
            vAlpha = 0.25 + aRand * 0.3;
          } else {
            // braises
            p.y = mod(p.y + t * (1.2 + aRand * 1.8), 24.0) - 5.0;
            p.x += sin(t * 1.4 + aRand * 25.0) * 1.4;
            p.z += cos(t * 1.1 + aRand * 18.0) * 1.4;
            vAlpha = 0.5 + aRand * 0.5;
          }
          vec3 world = uCam + p;
          vec4 mv = viewMatrix * vec4(world, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.6 + aRand * 0.8) * uIntensity * (70.0 / max(4.0, -mv.z));
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uOpacity;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.0) discard;
          vec2 d = gl_PointCoord - 0.5;
          float r = length(d);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.1, r);
          gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
        }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
    scene.add(this.points);
  }
  setMode(type) {
    const map = { clear: 0, rain: 1, snow: 2, sand: 3, embers: 4, storm: 1 };
    const mode = map[type] ?? 0;
    this.mode = mode;
    const cfg = {
      0: { color: 0xaaccff, size: 2, opacity: 0 },
      1: { color: 0xa8ccff, size: 2.0, opacity: 0.75 },
      2: { color: 0xffffff, size: 4.2, opacity: 0.9 },
      3: { color: 0xe6cf8f, size: 3.2, opacity: 0.55 },
      4: { color: 0xff8a3a, size: 3.0, opacity: 0.9 },
    }[mode];
    this.targetOpacity = cfg.opacity * (type === 'storm' ? 1.15 : 1);
    this.mat.uniforms.uColor.value.set(cfg.color);
    this.mat.uniforms.uSize.value = cfg.size;
    this.mat.uniforms.uIntensity.value = 1;
  }
  update(dt, camera) {
    this.mat.uniforms.uTime.value += dt;
    this.mat.uniforms.uCam.value.copy(camera.position);
    const u = this.mat.uniforms;
    u.uOpacity.value += ((this.targetOpacity ?? 0) - u.uOpacity.value) * Math.min(1, dt * 0.8);
    u.uMode.value = this.mode;
  }
  setCount(n) { this.geo.setDrawRange(0, Math.min(this.count, n)); }
}

// ------------------------------------------------------------ GESTIONNAIRE D'EFFETS
export class FX {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.particles = new Particles(game.scene, 2200);
    this.weather = new WeatherFX(game.scene, 1000);
    this.projectiles = [];
    this.zones = [];
    this.effects = [];
    this.beams = [];
    this.quality = 'medium';
    this.setQuality('medium');
  }

  setQuality(q) {
    this.quality = q;
    this.particles.qf = q === 'low' ? 0.5 : q === 'medium' ? 0.8 : 1.15;
    this.particles.setMax(q === 'low' ? 800 : q === 'medium' ? 1500 : 2200);
    this.particles.mat.uniforms.uScale.value = window.innerHeight * (q === 'low' ? 0.42 : 0.5);
    this.weather.setCount(q === 'low' ? 380 : q === 'medium' ? 700 : 1000);
  }

  // ---------- helpers visuels
  glowBall(color, size = 0.4) {
    const geo = new THREE.SphereGeometry(0.5, 14, 10);
    const mat = createGlowMaterial(color, { opacity: 1, fresnel: 1.3, pulse: 0.25, core: 1.4, side: THREE.FrontSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.setScalar(size * 2);
    return mesh;
  }

  addEffect(mesh, life, onUpdate, onEnd) {
    this.scene.add(mesh);
    const e = { mesh, t: 0, life, onUpdate, onEnd };
    this.effects.push(e);
    return e;
  }

  removeEffect(e) {
    this.scene.remove(e.mesh);
    if (e.mesh.geometry && e.mesh.material && e.dispose !== false) {
      // Les géométries sont souvent partagées : ne pas les disposer ici
    }
    const idx = this.effects.indexOf(e);
    if (idx >= 0) this.effects.splice(idx, 1);
  }

  burst(pos, color, opts = {}) {
    this.particles.spawn({ pos, color, count: opts.count ?? 14, speed: opts.speed ?? 4, life: opts.life ?? 0.6, size: opts.size ?? 0.2, gravity: opts.gravity ?? -5, up: opts.up ?? 0.5, dir: opts.dir, spread: opts.spread ?? 0.7, colorVar: opts.colorVar ?? 0.15, hemisphere: opts.hemisphere ?? false });
  }

  ring(pos, color, radius = 4, duration = 0.5, opts = {}) {
    const geo = new THREE.RingGeometry(0.84, 1, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y = (opts.y != null ? opts.y : this.groundY(pos.x, pos.z)) + 0.08;
    const e = this.addEffect(mesh, duration, (t) => {
      const k = t;
      mesh.scale.setScalar(0.2 + radius * Math.pow(k, 0.6));
      mat.opacity = (1 - k) * 0.95;
    });
    return e;
  }

  groundY(x, z) {
    const h = this.game.world ? this.game.world.getHeight(x, z) : 0;
    return Math.max(h, 0.02);
  }

  magicCircle(pos, color, radius = 3, duration = 0.8, opts = {}) {
    const mesh = makeMagicCircle(color, radius);
    mesh.position.set(pos.x, (opts.y != null ? opts.y : this.groundY(pos.x, pos.z)) + 0.1, pos.z);
    if (opts.align === 'ground') mesh.position.y += 0.05;
    const mat = mesh.material;
    mat.uniforms.uOpacity.value = 0.95;
    const e = this.addEffect(mesh, duration, (t) => {
      const s = opts.grow ? 0.4 + 0.65 * Math.min(1, t * 2.2) : 1;
      mesh.scale.setScalar(s);
      mat.uniforms.uOpacity.value = opts.fade === false ? 0.95 : 0.95 * (1 - Math.pow(t, 3));
    });
    return e;
  }

  slashEffect(pos, facing, color, opts = {}) {
    const inner = opts.inner ?? 0.5, outer = opts.outer ?? 2.4, arc = opts.arc ?? 2.1;
    const geo = makeArcGeometry(inner, outer, arc, 18);
    const mat = createSlashMaterial(color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.position.y += opts.height ?? 1.15;
    mesh.rotation.y = facing;
    mesh.rotation.z = opts.tilt ?? 0.35 * (Math.random() < 0.5 ? 1 : -1);
    mesh.renderOrder = 5;
    const life = opts.life ?? 0.28;
    const e = this.addEffect(mesh, life, (t) => {
      const k = t;
      mesh.scale.setScalar(0.65 + 0.5 * Math.min(1, k * 2.4));
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
    });
    return e;
  }

  beamBetween(from, to, color, width = 0.5, duration = 0.22, opts = {}) {
    const dist = from.distanceTo(to);
    if (dist < 0.01) return null;
    const geo = new THREE.PlaneGeometry(dist, width, 1, 1);
    // uv.x le long du faisceau : on oriente une géométrie unité
    const mat = createBeamMaterial(color, { opacity: opts.opacity ?? 1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.lookAt(to);
    // Le plane est dans le plan XY du mesh ; on le fait pivoter pour que X suive la longueur
    mesh.rotateY(Math.PI / 2);
    // billboard autour de l'axe du faisceau pour rester visible
    mesh.onBeforeRender = (renderer, scene, camera) => {
      const dir = new THREE.Vector3().subVectors(to, from).normalize();
      const toCam = new THREE.Vector3().subVectors(camera.position, mesh.position);
      toCam.addScaledVector(dir, -toCam.dot(dir));
      if (toCam.lengthSq() > 0.0001) {
        const look = new THREE.Vector3().copy(mesh.position).add(toCam);
        mesh.up.copy(dir);
        mesh.lookAt(look);
        // rotation pour aligner l'axe Y (plan) avec le faisceau
        mesh.rotateZ(Math.PI / 2);
      }
    };
    const e = this.addEffect(mesh, duration, (t) => {
      mat.uniforms.uOpacity.value = (1 - Math.pow(t, 2)) * (opts.opacity ?? 1);
    });
    return e;
  }

  lightning(from, to, color = 0xffe066, opts = {}) {
    // faisceau lumineux + éclairs secondaires
    this.beamBetween(from, to, color, opts.width ?? 0.55, opts.duration ?? 0.25);
    const points = [];
    const seg = opts.segments ?? 6;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const p = new THREE.Vector3().lerpVectors(from, to, t);
      if (i > 0 && i < seg) {
        p.x += rand(-0.5, 0.5) * (opts.jitter ?? 1);
        p.y += rand(-0.3, 0.3) * (opts.jitter ?? 1);
        p.z += rand(-0.5, 0.5) * (opts.jitter ?? 1);
      }
      points.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    const line = new THREE.Line(geo, mat);
    const life = opts.duration ?? 0.25;
    const e = this.addEffect(line, life, (t) => { mat.opacity = (1 - t) * 0.95; }, () => { geo.dispose(); mat.dispose(); });
    this.removeEffect(e); // retiré proprement à la fin via effects
    this.effects.push(e);
    if (opts.burst !== false) this.burst(to, color, { count: 8, speed: 4, life: 0.35 });
    return e;
  }

  strikeLightning(target, color = 0xffe066, opts = {}) {
    const top = new THREE.Vector3(target.x + rand(-2, 2), target.y + 18, target.z + rand(-2, 2));
    this.lightning(top, target.clone(), color, { segments: 8, jitter: 1.4, width: opts.width ?? 0.7, duration: opts.duration ?? 0.28 });
    this.ring(target, color, opts.radius ?? 2.5, 0.4);
    this.burst(target, color, { count: 16, speed: 7, life: 0.5 });
  }

  // Flash lumineux bref (explosion, impact)
  flash(pos, color, radius = 2.5, duration = 0.3) {
    const mesh = this.glowBall(color, 0.5);
    mesh.position.copy(pos);
    const e = this.addEffect(mesh, duration, (t) => {
      const s = 0.4 + radius * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.5);
      mesh.scale.setScalar(s * 2);
      mesh.material.uniforms.uOpacity.value = 1 - t;
    }, () => { mesh.geometry.dispose(); mesh.material.dispose(); });
    return e;
  }

  explosion(pos, radius, color, opts = {}) {
    this.flash(pos, color, radius, 0.35);
    this.ring(pos, color, radius, 0.45);
    this.magicCircle(pos, color, radius, 0.45, { fade: true });
    this.burst(pos, color, { count: opts.particles ?? 30, speed: radius * 2.2, life: 0.65, size: 0.28, gravity: opts.gravity ?? -3 });
    this.burst(pos, 0xffffff, { count: 10, speed: radius * 1.2, life: 0.35, size: 0.2 });
    this.game.shake(Math.min(0.5, 0.12 + radius * 0.025));
    const dmg = opts.damage;
    if (dmg && opts.owner === 'enemy') {
      const p = this.game.player;
      if (p && p.alive) {
        const d = Math.hypot(p.position.x - pos.x, p.position.z - pos.z);
        if (d <= radius + 0.5) p.takeDamage(dmg, { type: opts.element || 'fire', position: pos, sourceEnemy: opts.sourceEnemy });
      }
    } else if (dmg && opts.owner !== 'none') {
      this.game.enemies.damageArea(pos, radius, dmg, {
        element: opts.element, source: 'player', knockback: opts.knockback, stun: opts.stun, status: opts.status,
        style: opts.style, ignoreCombo: opts.ignoreCombo, lifesteal: opts.lifesteal, crit: opts.crit, critChance: opts.critChance, isSpell: opts.isSpell,
      });
    }
  }

  heal(pos, color = 0x7dffb0) {
    this.ring(pos, color, 1.8, 0.6);
    this.burst(pos, color, { count: 22, speed: 1.2, life: 1.1, size: 0.24, gravity: 2.5, up: 2.2, hemisphere: true, colorVar: 0.1 });
  }

  levelUp(pos) {
    for (let i = 0; i < 3; i++) {
      this.addEffect((() => {
        const m = makeMagicCircle(0xffd27a, 2.4 + i * 1.2);
        m.position.set(pos.x, this.groundY(pos.x, pos.z) + 0.12, pos.z);
        return m;
      })(), 1.1, (t, e) => {
        const s = 0.5 + t * 0.9;
        e.mesh.scale.setScalar(s);
        e.mesh.material.uniforms.uOpacity.value = (1 - t) * 0.9;
      });
    }
    this.burst(new THREE.Vector3(pos.x, pos.y + 1, pos.z), 0xffd27a, { count: 40, speed: 5, life: 1.0, size: 0.26, gravity: 2, up: 3, hemisphere: true });
    this.beamBetween(new THREE.Vector3(pos.x, pos.y + 0.2, pos.z), new THREE.Vector3(pos.x, pos.y + 16, pos.z), 0xffe0a0, 1.6, 0.9);
  }

  shieldVisual(entity, color = 0x7fd8ff) {
    const geo = new THREE.SphereGeometry(1.25, 20, 14);
    const mat = createShieldMaterial(color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    entity.model.add(mesh);
    mesh.position.y = 1.1;
    return mesh;
  }

  // Faisceau instantané (compétence/sort) avec dégâts en ligne
  beamAttack(origin, dir, length, width, color, opts = {}) {
    const from = origin.clone();
    const to = origin.clone().addScaledVector(dir, length);
    to.y = Math.max(to.y - 0.6, this.groundY(to.x, to.z) + 0.6);
    this.beamBetween(from, to, color, width, 0.35, { opacity: 0.95 });
    this.burst(from, color, { count: 8, speed: 3, life: 0.3 });
    this.burst(to, color, { count: 14, speed: 5, life: 0.4 });
    const dmg = opts.damage;
    if (dmg) {
      // dégâts à tous les ennemis proches du segment
      const ab = new THREE.Vector2(to.x - from.x, to.z - from.z);
      const len2 = ab.lengthSq() || 1;
      for (const en of [...this.game.enemies.enemies]) {
        if (!en.alive) continue;
        const ap = new THREE.Vector2(en.position.x - from.x, en.position.z - from.z);
        let t = (ap.x * ab.x + ap.y * ab.y) / len2;
        t = clamp(t, 0, 1);
        const cx = from.x + ab.x * t, cz = from.z + ab.y * t;
        const d = Math.hypot(en.position.x - cx, en.position.z - cz);
        if (d <= width * 0.5 + en.radius) {
          this.game.enemies.damageEnemy(en, dmg, { element: opts.element, source: 'player', stun: opts.stun, knockback: opts.knockback, style: opts.style, isSpell: opts.isSpell, ignoreCombo: opts.ignoreCombo, hitDir: dir });
        }
      }
    }
    return { from, to };
  }

  // ---------- PROJECTILES
  spawnProjectile(opts) {
    const color = opts.color ?? 0x66ccff;
    const size = opts.radius ? Math.max(0.18, opts.radius * 1.3) : 0.3;
    const mesh = this.glowBall(color, size);
    mesh.position.copy(opts.origin);
    this.scene.add(mesh);
    const proj = {
      owner: opts.owner || 'player',
      mesh,
      pos: mesh.position,
      dir: (opts.dir || new THREE.Vector3(0, 0, 1)).clone().normalize(),
      speed: opts.speed ?? 30,
      damage: opts.damage ?? 10,
      radius: opts.radius ?? 0.5,
      range: opts.range ?? 40,
      traveled: 0,
      color,
      element: opts.element || null,
      pierce: opts.pierce ?? 1,
      explodeRadius: opts.explodeRadius || 0,
      status: opts.status || null,
      stun: opts.stun || 0,
      knockback: opts.knockback || 0,
      homing: opts.homing || 0,
      gravity: opts.gravity || 0,
      hitSet: new Set(),
      source: opts.source || 'player',
      style: opts.style,
      isSpell: opts.isSpell,
      crit: opts.crit,
      critChance: opts.critChance,
      lifesteal: opts.lifesteal,
      retargetTimer: 0,
      size,
      onHit: opts.onHit,
      dead: false,
      trail: opts.trail !== false,
    };
    this.projectiles.push(proj);
    return proj;
  }

  endProjectile(p, exploded = false) {
    if (p.dead) return;
    p.dead = true;
    if (exploded && p.explodeRadius > 0) {
      this.explosion(p.pos.clone(), p.explodeRadius, p.color, {
        damage: p.damage * 0.7, owner: p.owner === 'enemy' ? 'enemy' : 'none', element: p.element, sourceEnemy: p.sourceEnemy,
      });
      if (p.owner !== 'enemy') {
        this.game.enemies.damageArea(p.pos, p.explodeRadius, p.damage * 0.7, {
          element: p.element, source: 'player', status: p.status, style: p.style, isSpell: p.isSpell, knockback: p.knockback, crit: p.crit, critChance: p.critChance,
        });
      }
    } else if (p.owner !== 'enemy' && p.explodeRadius > 0) {
      this.burst(p.pos, p.color, { count: 6, speed: 2, life: 0.3 });
    }
    this.scene.remove(p.mesh);
    p.mesh.geometry.dispose();
    p.mesh.material.dispose();
  }

  updateProjectiles(dt) {
    const enemies = this.game.enemies;
    const player = this.game.player;
    for (const p of this.projectiles) {
      if (p.dead) continue;
      // homing léger
      if (p.homing && p.owner !== 'enemy') {
        p.retargetTimer -= dt;
        if (p.retargetTimer <= 0) {
          p.retargetTimer = 0.25;
          const tgt = enemies.nearestEnemy(p.pos, 18, p.hitSet);
          if (tgt) p._target = tgt;
        }
        if (p._target && p._target.alive) {
          const want = new THREE.Vector3().subVectors(p._target.position, p.pos).setY(p._target.position.y + 1 - p.pos.y).normalize();
          p.dir.lerp(want, Math.min(1, p.homing * dt)).normalize();
        }
      }
      if (p.gravity) p.dir.y -= p.gravity * dt;
      const step = p.speed * dt;
      p.pos.addScaledVector(p.dir, step);
      p.traveled += step;
      if (p.trail) {
        if (Math.random() < 0.75) this.particles.spawn({ pos: p.pos, color: p.color, count: 1, speed: 0.4, life: 0.3, size: p.size * 0.9, gravity: 0, drag: 3 });
      }
      // collision sol
      const gy = Math.max(this.groundY(p.pos.x, p.pos.z), 0.02);
      if (p.pos.y <= gy + 0.05) { p.pos.y = gy + 0.05; this.endProjectile(p, true); continue; }
      // sortie du monde / portée
      if (p.traveled > p.range) { this.endProjectile(p, true); continue; }

      if (p.owner === 'enemy') {
        if (player && player.alive) {
          const dx = player.position.x - p.pos.x, dy = (player.position.y + 1) - p.pos.y, dz = player.position.z - p.pos.z;
          if (dx * dx + dz * dz < (p.radius + 0.65) ** 2 && Math.abs(dy) < 1.6) {
            player.takeDamage(p.damage, { type: p.element || 'physical', position: p.pos, sourceEnemy: p.sourceEnemy });
            this.burst(p.pos, p.color, { count: 8, speed: 3, life: 0.35 });
            this.endProjectile(p, true);
            continue;
          }
        }
      } else {
        // allié ou joueur : dégâts aux ennemis
        const hits = enemies.queryHit(p.pos, p.radius + 0.35, p.hitSet);
        for (const en of hits) {
          p.hitSet.add(en.id);
          enemies.damageEnemy(en, p.damage, {
            element: p.element, source: 'player', style: p.style, isSpell: p.isSpell, status: p.status,
            stun: p.stun, knockback: p.knockback, crit: p.crit, critChance: p.critChance, lifesteal: p.lifesteal,
            hitDir: p.dir, sourceProjectile: p,
          });
          if (p.onHit) p.onHit(en, p);
          this.burst(p.pos, p.color, { count: 8, speed: 4, life: 0.35 });
          p.pierce -= 1;
          if (p.pierce <= 0) { this.endProjectile(p, true); break; }
        }
      }
    }
    this.projectiles = this.projectiles.filter(p => !p.dead);
  }

  // ---------- ZONES PERSISTANTES (mur de flammes, blizzard, etc.)
  spawnZone(opts) {
    const pos = opts.pos.clone();
    pos.y = (opts.y != null ? opts.y : this.groundY(pos.x, pos.z));
    const circle = makeMagicCircle(opts.color ?? 0xff6a2a, opts.radius ?? 4);
    circle.position.copy(pos);
    circle.position.y += 0.1;
    const mat = circle.material;
    mat.uniforms.uOpacity.value = 0.85;
    this.scene.add(circle);
    const zone = {
      pos, radius: opts.radius ?? 4, duration: opts.duration ?? 5, t: 0, tickInterval: opts.tickInterval ?? 0.5, tickTimer: 0,
      damage: opts.damage ?? 5, color: opts.color ?? 0xff6a2a, owner: opts.owner || 'player', element: opts.element,
      status: opts.status || null, slow: opts.slow || 0, root: opts.root || false, pull: opts.pull || 0,
      element2: opts.element2, mesh: circle, tickCount: 0, tickFx: opts.tickFx,
      source: opts.source, style: opts.style, isSpell: opts.isSpell, lifesteal: opts.lifesteal, follow: opts.follow || null,
      dead: false,
    };
    this.zones.push(zone);
    this.magicCircle(pos, zone.color, zone.radius, 0.5, { fade: true });
    return zone;
  }

  updateZones(dt) {
    const enemies = this.game.enemies;
    for (const z of this.zones) {
      if (z.dead) continue;
      z.t += dt;
      if (z.follow) { z.pos.x = z.follow.x; z.pos.z = z.follow.z; z.mesh.position.x = z.pos.x; z.mesh.position.z = z.pos.z; }
      z.mesh.material.uniforms.uOpacity.value = clamp((1 - z.t / z.duration) * 0.85, 0.15, 0.85);
      z.tickTimer -= dt;
      if (z.pull) {
        for (const en of enemies.enemies) {
          if (!en.alive || en.boss) continue;
          const dx = z.pos.x - en.position.x, dz = z.pos.z - en.position.z;
          const d = Math.hypot(dx, dz);
          if (d < z.radius * 1.8 && d > 0.3) {
            const f = z.pull * dt / Math.max(d, 1);
            en.position.x += dx * f; en.position.z += dz * f;
          }
        }
      }
      if (z.tickTimer <= 0) {
        z.tickTimer = z.tickInterval;
        z.tickCount++;
        // FX périodiques
        const col = z.color;
        this.particles.spawn({
          pos: new THREE.Vector3(z.pos.x + rand(-z.radius * 0.7, z.radius * 0.7), z.pos.y + 0.2, z.pos.z + rand(-z.radius * 0.7, z.radius * 0.7)),
          color: col, count: 6, speed: 1.6, life: 0.9, size: 0.26, gravity: 2.2, up: 2.0, hemisphere: true, colorVar: 0.2,
        });
        if (z.owner === 'enemy') {
          const p = this.game.player;
          if (p && p.alive && Math.hypot(p.position.x - z.pos.x, p.position.z - z.pos.z) < z.radius) {
            p.takeDamage(z.damage, { type: z.element || 'fire', position: z.pos, sourceEnemy: z.source });
          }
        } else {
          enemies.damageArea(z.pos, z.radius, z.damage, {
            element: z.element, source: 'player', status: z.status, slow: z.slow, root: z.root, style: z.style,
            isSpell: z.isSpell, lifesteal: z.lifesteal, knockback: 0, tickZone: true,
          });
        }
      }
      if (z.t >= z.duration) { z.dead = true; this.scene.remove(z.mesh); z.mesh.geometry.dispose(); z.mesh.material.dispose(); }
    }
    this.zones = this.zones.filter(z => !z.dead);
  }

  // ---------- DISSOLUTION D'ENNEMI
  dissolveEnemy(enemy) {
    const color = enemy.def.color || 0x8899aa;
    const edge = enemy.def.edge || 0xffffff;
    const mat = createDissolveMaterial(color, edge, 0);
    const meshes = [];
    enemy.model.traverse((o) => {
      if (o.isMesh && !o.userData.noDissolve) { meshes.push({ mesh: o, old: o.material }); o.material = mat; }
    });
    const e = this.addEffect(enemy.model, 0.95, (t) => {
      mat.uniforms.uProgress.value = t * 1.15;
    }, () => {
      this.game.scene.remove(enemy.model);
      mat.dispose();
    });
    enemy.dissolveEffect = e;
    const p = new THREE.Vector3(enemy.position.x, enemy.position.y + 1, enemy.position.z);
    this.burst(p, color, { count: 22, speed: 3.2, life: 0.9, size: 0.24, gravity: 2.2, up: 2.4, hemisphere: true });
    this.burst(p, edge, { count: 10, speed: 4, life: 0.5, size: 0.16, gravity: 1 });
  }

  update(dt) {
    this.particles.update(dt);
    this.weather.update(dt, this.game.camera);
    this.updateProjectiles(dt);
    this.updateZones(dt);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.t += dt;
      const k = clamp(e.t / e.life, 0, 1);
      if (e.t < e.life) {
        if (e.onUpdate) e.onUpdate(k, e, dt);
      } else {
        if (e.onEnd) e.onEnd();
        this.effects.splice(i, 1);
        continue;
      }
    }
  }
}

// Arc de coupe dans le plan XZ, orienté vers +Z
export function makeArcGeometry(inner, outer, arc, segs = 16) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = (t - 0.5) * arc;
    const s = Math.sin(a), c = Math.cos(a);
    pos.push(s * inner, 0, c * inner); uv.push(t, 0);
    pos.push(s * outer, 0, c * outer); uv.push(t, 1);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
