// Arcane Realms — Ennemis : définitions, modèles 3D procéduraux, IA et effets de statut

import * as THREE from '../vendor/three.module.js';
import { clamp, rand, randInt, pick, dampAngle, lerp } from '../core/Utils.js';
import { updateBoss } from './Bosses.js';
import { createEnemyModel, animateEnemy } from './EnemyModels.js';

// ------------------------------------------------------------ DÉFINITIONS
// hp/dmg/xp sont des valeurs de base (niveau 1), mises à l'échelle par le niveau
export const ENEMY_DEFS = {
  slime: { id: 'slime', name: 'Slime', shape: 'slime', color: 0x62d86a, color2: 0x9ff0a0, hp: 38, dmg: 7, speed: 2.9, xp: 16, detect: 10, attackRange: 2.1, attackCd: 1.9, telegraph: 0.45, radius: 0.8, scale: 1.0, drops: ['herbe'], weakness: ['fire', 'ice'], resist: ['water'], tag: 'slime', element: 'nature' },
  goblin: { id: 'goblin', name: 'Gobelin', shape: 'humanoid', color: 0x6a9a4a, color2: 0x3f5a2a, hp: 48, dmg: 9, speed: 3.7, xp: 20, detect: 13, attackRange: 2.3, attackCd: 1.5, telegraph: 0.42, radius: 0.55, scale: 0.95, drops: ['fer', 'bois'], weakness: ['light'], evade: 0.12, tag: 'goblin', element: 'physical' },
  wolf: { id: 'wolf', name: 'Loup des plaines', shape: 'beast', color: 0x8a8f9a, color2: 0x5a5f6a, hp: 58, dmg: 11, speed: 4.5, xp: 24, detect: 15, attackRange: 2.5, attackCd: 1.4, telegraph: 0.38, radius: 0.65, scale: 1.0, drops: ['herbe', 'os'], weakness: ['ice'], tag: 'wolf', element: 'physical' },
  spider: { id: 'spider', name: 'Araignée géante', shape: 'spider', color: 0x4a3a5a, color2: 0x9a4a8a, hp: 60, dmg: 11, speed: 4.2, xp: 40, detect: 13, attackRange: 2.6, attackCd: 1.5, telegraph: 0.4, radius: 0.8, scale: 1.05, drops: ['cristal', 'os'], weakness: ['fire'], statusOnHit: 'poison', tag: 'spider', element: 'dark' },
  sprite: { id: 'sprite', name: 'Fée corrompue', shape: 'flying', color: 0x9fe8b0, color2: 0xffe066, hp: 52, dmg: 13, speed: 4.0, xp: 46, detect: 15, attackRange: 13, attackCd: 2.3, telegraph: 0.6, radius: 0.55, scale: 1.0, ranged: true, projSpeed: 17, drops: ['cristal'], weakness: ['dark'], tag: 'sprite', element: 'nature' },
  treant: { id: 'treant', name: 'Ent sylvestre', shape: 'treant', color: 0x6a4a2a, color2: 0x3f7a3a, hp: 115, dmg: 15, speed: 2.3, xp: 72, detect: 12, attackRange: 3.3, attackCd: 2.0, telegraph: 0.65, radius: 1.0, scale: 1.2, drops: ['bois', 'herbe'], weakness: ['fire'], resist: ['nature'], tag: 'treant', element: 'nature' },
  ice_wolf: { id: 'ice_wolf', name: 'Loup des neiges', shape: 'beast', color: 0xcfe8ff, color2: 0x7fa8d8, hp: 82, dmg: 15, speed: 4.8, xp: 85, detect: 15, attackRange: 2.5, attackCd: 1.3, telegraph: 0.35, radius: 0.65, scale: 1.05, drops: ['glace', 'fer'], weakness: ['fire'], resist: ['ice'], tag: 'ice_wolf', element: 'ice' },
  ice_golem: { id: 'ice_golem', name: 'Golem de glace', shape: 'golem', color: 0x9fc8e8, color2: 0x5a8ab8, hp: 135, dmg: 21, speed: 2.4, xp: 120, detect: 12, attackRange: 3.2, attackCd: 2.2, telegraph: 0.7, radius: 1.1, scale: 1.25, drops: ['glace', 'cristal'], weakness: ['fire', 'lightning'], guard: 0.22, tag: 'ice_golem', element: 'ice' },
  dragonling: { id: 'dragonling', name: 'Dragonnet des cimes', shape: 'dragon', color: 0x6ab8e0, color2: 0xd8f0ff, hp: 110, dmg: 23, speed: 3.7, xp: 140, detect: 16, attackRange: 14, attackCd: 2.4, telegraph: 0.6, radius: 0.8, scale: 0.85, ranged: true, projSpeed: 20, drops: ['cristal', 'glace'], weakness: ['ice'], resist: ['ice'], tag: 'dragonling', element: 'ice' },
  scarab: { id: 'scarab', name: 'Scarabée monumental', shape: 'crab', color: 0x3a9a9a, color2: 0xd8b04a, hp: 95, dmg: 22, speed: 4.2, xp: 165, detect: 13, attackRange: 2.6, attackCd: 1.5, telegraph: 0.42, radius: 0.85, scale: 1.0, drops: ['or_sable', 'coquillage'], weakness: ['ice'], tag: 'scarab', element: 'earth' },
  mummy: { id: 'mummy', name: 'Momie gardienne', shape: 'humanoid', color: 0xd8c8a0, color2: 0x8a7a5a, hp: 140, dmg: 26, speed: 2.8, xp: 200, detect: 12, attackRange: 2.5, attackCd: 1.8, telegraph: 0.55, radius: 0.6, scale: 1.05, drops: ['or_sable', 'os'], weakness: ['fire'], guard: 0.15, tag: 'mummy', element: 'dark' },
  sand_wraith: { id: 'sand_wraith', name: 'Spectre des sables', shape: 'flying', color: 0xd8b878, color2: 0xfff0b0, hp: 115, dmg: 28, speed: 4.2, xp: 210, detect: 16, attackRange: 14, attackCd: 2.2, telegraph: 0.55, radius: 0.6, scale: 1.05, ranged: true, projSpeed: 19, drops: ['or_sable', 'cristal'], weakness: ['light', 'water'], tag: 'sand_wraith', element: 'earth' },
  skeleton: { id: 'skeleton', name: 'Squelette', shape: 'humanoid', color: 0xd8d2c0, color2: 0x5a5460, hp: 125, dmg: 28, speed: 3.8, xp: 300, detect: 13, attackRange: 2.4, attackCd: 1.4, telegraph: 0.4, radius: 0.55, scale: 1.0, drops: ['os', 'fer'], weakness: ['light'], tag: 'skeleton', element: 'dark' },
  dark_knight: { id: 'dark_knight', name: 'Chevalier déchu', shape: 'humanoid', color: 0x3a2f5a, color2: 0x8a5aff, hp: 175, dmg: 34, speed: 3.2, xp: 420, detect: 14, attackRange: 2.8, attackCd: 1.7, telegraph: 0.5, radius: 0.65, scale: 1.15, drops: ['fer', 'cristal'], weakness: ['light'], resist: ['dark'], guard: 0.28, tag: 'dark_knight', element: 'dark', armored: true },
  shade: { id: 'shade', name: 'Ombre rampante', shape: 'flying', color: 0x6a3a9a, color2: 0xb06bff, hp: 130, dmg: 34, speed: 4.4, xp: 400, detect: 16, attackRange: 15, attackCd: 2.2, telegraph: 0.55, radius: 0.6, scale: 1.05, ranged: true, projSpeed: 19, drops: ['cristal', 'os'], weakness: ['light'], resist: ['dark'], tag: 'shade', element: 'dark' },
  crab: { id: 'crab', name: 'Crabe colosse', shape: 'crab', color: 0xd86a4a, color2: 0xffc89a, hp: 160, dmg: 40, speed: 3.4, xp: 600, detect: 13, attackRange: 3.0, attackCd: 1.7, telegraph: 0.5, radius: 0.95, scale: 1.2, drops: ['coquillage', 'poisson'], weakness: ['lightning'], resist: ['water'], tag: 'crab', element: 'water' },
  pirate: { id: 'pirate', name: 'Pirate maudit', shape: 'humanoid', color: 0x6a4a7a, color2: 0xd8b04a, hp: 172, dmg: 42, speed: 4.2, xp: 700, detect: 14, attackRange: 2.4, attackCd: 1.4, telegraph: 0.4, radius: 0.6, scale: 1.0, drops: ['or_sable', 'bois', 'poisson'], weakness: ['lightning'], evade: 0.2, guard: 0.18, tag: 'pirate', element: 'physical' },
  siren: { id: 'siren', name: 'Sirène des abysses', shape: 'flying', color: 0x5fd8e8, color2: 0xc8f4ff, hp: 150, dmg: 44, speed: 4.6, xp: 720, detect: 16, attackRange: 15, attackCd: 2.1, telegraph: 0.5, radius: 0.6, scale: 1.05, ranged: true, projSpeed: 20, drops: ['poisson', 'coquillage'], weakness: ['lightning'], resist: ['water'], tag: 'siren', element: 'water' },
  astral_sentinel: { id: 'astral_sentinel', name: 'Sentinelle astrale', shape: 'humanoid', color: 0x8a7ae8, color2: 0xd8c8ff, hp: 260, dmg: 56, speed: 4.0, xp: 1300, detect: 15, attackRange: 2.8, attackCd: 1.5, telegraph: 0.45, radius: 0.65, scale: 1.15, drops: ['essence', 'cristal'], weakness: ['dark'], resist: ['light', 'arcane'], guard: 0.25, tag: 'astral_sentinel', element: 'arcane', armored: true },
  void_wisp: { id: 'void_wisp', name: 'Lueur du vide', shape: 'flying', color: 0xb07aff, color2: 0xe8d0ff, hp: 220, dmg: 58, speed: 4.8, xp: 1250, detect: 16, attackRange: 16, attackCd: 2.1, telegraph: 0.5, radius: 0.6, scale: 1.05, ranged: true, projSpeed: 22, drops: ['essence'], weakness: ['light'], resist: ['dark', 'arcane'], tag: 'void_wisp', element: 'dark' },
  star_golem: { id: 'star_golem', name: 'Colosse stellaire', shape: 'golem', color: 0x9a8ae8, color2: 0x5a4ab8, hp: 340, dmg: 66, speed: 2.8, xp: 1700, detect: 13, attackRange: 3.4, attackCd: 2.2, telegraph: 0.7, radius: 1.25, scale: 1.4, drops: ['essence', 'cristal'], weakness: ['nature'], resist: ['arcane'], guard: 0.2, tag: 'star_golem', element: 'arcane' },
};

// ------------------------------------------------------------ CLASSE ENEMY
let nextId = 1;

export class Enemy {
  constructor(game, def, level, pos, opts = {}) {
    this.game = game;
    this.def = def;
    this.id = nextId++;
    this.level = Math.max(1, Math.round(level));
    this.isBoss = !!opts.boss;
    this.bossId = opts.bossId || null;
    this.bossDef = opts.bossDef || null;
    this.isSummon = !!opts.isSummon;
    this.isDungeon = !!opts.isDungeon;
    this.isDungeonBoss = !!opts.dungeonBoss;
    this.name = opts.name || def.name;

    const hpMult = (opts.hpMult ?? 1) * (def.boss ? 1 : 1);
    const dmgMult = opts.dmgMult ?? 1;
    this.maxHp = Math.round((def.hp || 50) * (this.isBoss ? 1 : (1 + (this.level - 1) * 0.115)) * hpMult);
    this.hp = this.maxHp;
    this.dmg = (def.dmg || 10) * (this.isBoss ? 1 : (1 + (this.level - 1) * 0.09)) * dmgMult;
    this.speed = def.speed || 3.2;
    this.xp = Math.round((def.xp || 20) * (1 + (this.level - 1) * 0.3) * (opts.xpMult ?? 1));
    this.radius = (def.radius || 0.7) * (opts.scaleMult || 1);
    this.ranged = !!def.ranged;
    this.flying = ['flying', 'dragon'].includes(def.shape);
    this.shape = def.shape || 'humanoid';

    const gy = game.world ? game.world.getHeight(pos.x, pos.z) : 0;
    this.position = new THREE.Vector3(pos.x, gy, pos.z);
    this.home = new THREE.Vector3(pos.x, gy, pos.z);
    this.spawnId = opts.spawnId || null;
    this.facing = opts.facing ?? Math.random() * Math.PI * 2;
    this.model = createEnemyModel(def).group;
    this.mats = this.model.userData.mats;
    this.parts = this.model.userData.parts;
    const sc = (def.scale || 1) * (opts.scaleMult || 1);
    this.scale = sc;
    this.model.scale.setScalar(sc);
    this.model.position.copy(this.position);
    this.model.rotation.y = this.facing;
    if (def.glow) {
      // aura légère pour les boss / créatures magiques
      this.aura = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.aura.position.y = 1.3;
      this.aura.scale.setScalar(1.3 * this.scale);
      this.model.add(this.aura);
    }
    game.scene.add(this.model);

    this.alive = true;
    this.aggro = false;
    this.state = 'idle';
    this.stateT = 0;
    this.windupDur = 0.5;
    this.recoverDur = 0.5;
    this.pending = null;
    this.patrolTarget = null;
    this.patrolT = 0;
    this.attackCd = 0.6 + Math.random() * 0.8;
    this.guardCd = 2 + Math.random() * 4;
    this.guardT = 0;
    this.guarding = false;
    this.evadeCd = 0;
    this.evadeDir = new THREE.Vector3();
    this.status = {};
    this.dotTimer = 0;
    this.knock = new THREE.Vector3();
    this.hitFlash = 0;
    this.animT = Math.random() * 10;
    this.moveAmt = 0;
    this.deadHandled = false;
    this.specialCd = 2.5;
    this.phase = 1;
    this.patternQueue = [];
    this.patternT = 0;
    this.casting = null;
    this.bossIntro = false;
    this.lastHitByPlayer = 0;
  }

  get hasStun() { return (this.status.stun || 0) > 0 || (this.status.frozen || 0) > 0; }
  get hasRoot() { return this.hasStun || (this.status.root || 0) > 0; }
  get isSlowed() { return (this.status.slow || 0) > 0 || (this.status.frozen || 0) > 0; }

  applyStatus(name, dur) {
    if (!name || dur <= 0) return;
    if (name === 'stun') this.status.stun = Math.max(this.status.stun || 0, dur);
    else if (name === 'frozen') {
      if (this.isBoss) dur = Math.min(dur, 0.6);
      this.status.frozen = Math.max(this.status.frozen || 0, dur);
      delete this.status.burning;
    } else if (name === 'burning') {
      delete this.status.wet; delete this.status.frozen;
      this.status.burning = Math.max(this.status.burning || 0, dur);
    } else if (name === 'wet') {
      if (!this.status.frozen) this.status.wet = Math.max(this.status.wet || 0, dur);
    } else if (name === 'slow') {
      this.status.slow = Math.max(this.status.slow || 0, dur * (this.isBoss ? 0.5 : 1));
    } else if (name === 'root') {
      this.status.root = Math.max(this.status.root || 0, dur * (this.isBoss ? 0.35 : 1));
    } else if (name === 'poison' || name === 'bleed' || name === 'shock' || name === 'armorBreak') {
      this.status[name] = Math.max(this.status[name] || 0, dur);
    }
  }

  aggroOn() {
    if (this.aggro) return;
    this.aggro = true;
    if (this.isBoss && this.game.audio) this.game.audio.sfx('boss_roar');
  }

  notifyPlayerAttack() {
    if (!this.alive || this.isBoss || this.aggro === false) return;
    if (this.hasStun) return;
    const evadeChance = this.def.evade || 0;
    if (evadeChance > 0 && this.evadeCd <= 0 && Math.random() < evadeChance + 0.08) {
      const p = this.game.player;
      const dx = this.position.x - p.position.x, dz = this.position.z - p.position.z;
      const l = Math.hypot(dx, dz) || 1;
      const side = Math.random() < 0.5 ? 1 : -1;
      this.evadeDir.set(-dz / l * side, 0, dx / l * side);
      this.evadeCd = 3.2 + Math.random() * 2;
      this.state = 'evade';
      this.stateT = 0.42;
      this.pending = null;
    }
  }

  _setState(s) { this.state = s; this.stateT = 0; }

  _move(dx, dz, speed, dt) {
    const len = Math.hypot(dx, dz);
    if (len < 0.001) return false;
    const nx = dx / len, nz = dz / len;
    const step = speed * dt;
    const tx = this.position.x + nx * step, tz = this.position.z + nz * step;
    const world = this.game.world;
    if (world.canWalk(tx, tz) || this.flying) {
      this.position.x = tx; this.position.z = tz;
      return true;
    }
    // essayer un axe
    if (world.canWalk(tx, this.position.z)) { this.position.x = tx; return true; }
    if (world.canWalk(this.position.x, tz)) { this.position.z = tz; return true; }
    return false;
  }

  _face(dx, dz, dt, rate = 6) {
    const target = Math.atan2(dx, dz);
    this.facing = dampAngle(this.facing, target, rate, dt);
  }

  update(dt) {
    if (!this.alive) return;
    this.animT += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 5);
    this._updateStatuses(dt);
    if (!this.alive) return;
    // recul
    if (this.knock.lengthSq() > 0.01) {
      this.position.x += this.knock.x * dt;
      this.position.z += this.knock.z * dt;
      this.knock.multiplyScalar(Math.exp(-7 * dt));
    }
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.evadeCd = Math.max(0, this.evadeCd - dt);
    const player = this.game.player;

    if (this.bossDef) {
      updateBoss(this, dt);
    } else if (player) {
      this._updateNormal(dt, player);
    }

    // collision avec le décor
    const world = this.game.world;
    const gy = world.getHeight(this.position.x, this.position.z);
    this.position.y = this.flying ? gy + 1.5 : gy;
    world.resolveCollisions(this.position, Math.max(0.25, this.radius * 0.65));

    // modèle
    this.model.position.set(this.position.x, this.position.y, this.position.z);
    this.model.rotation.y = dampAngle(this.model.rotation.y, this.facing, 10, dt);
    this._animate(dt);
  }

  _updateStatuses(dt) {
    let anyChange = false;
    for (const key of Object.keys(this.status)) {
      if (this.status[key] <= 0) { delete this.status[key]; anyChange = true; continue; }
      this.status[key] -= dt;
      if (this.status[key] <= 0) { delete this.status[key]; anyChange = true; }
    }
    // dégâts sur la durée
    const dotList = ['burning', 'poison', 'bleed', 'shock'];
    let hasDot = false;
    for (const d of dotList) if ((this.status[d] || 0) > 0) { hasDot = true; break; }
    if (hasDot) {
      this.dotTimer -= dt;
      if (this.dotTimer <= 0) {
        this.dotTimer = 0.5;
        let dmg = 0, name = 'burning', col = 0xff7a2a;
        if (this.status.burning > 0) { dmg += Math.max(2, this.maxHp * 0.012); name = 'burning'; col = 0xff7a2a; }
        if (this.status.poison > 0) { dmg += Math.max(1.5, this.maxHp * 0.008); name = 'poison'; col = 0x7dffb0; }
        if (this.status.bleed > 0) { dmg += Math.max(1.5, this.maxHp * 0.009); name = 'bleed'; col = 0xff4a5a; }
        if (this.status.shock > 0) { dmg += Math.max(1, this.maxHp * 0.006); name = 'shock'; col = 0xffe066; }
        if (dmg > 0) {
          this.game.fx.burst(new THREE.Vector3(this.position.x, this.position.y + 1.2, this.position.z), col, { count: 3, speed: 1.2, life: 0.5, size: 0.16 });
          this.game.enemies.dotDamage(this, dmg, name);
        }
      }
    }
    // garde périodique (certains ennemis)
    if (this.def.guard && !this.isBoss) {
      if (this.guardT > 0) {
        this.guardT -= dt;
        this.guarding = true;
        if (this.guardT <= 0) { this.guarding = false; this.guardCd = 4.5 + Math.random() * 3; }
      } else {
        this.guarding = false;
        this.guardCd -= dt;
        if (this.guardCd <= 0 && this.aggro && this.state !== 'windup') { this.guardT = 1.5 + Math.random(); }
      }
    }
    if (this.status.frozen > 0 || this.status.stun > 0) {
      // annule les attaques en cours
      if (this.state === 'windup') { this.pending = null; this._setState('recover'); this.recoverDur = 0.3; }
    }
  }

  _updateNormal(dt, player) {
    const dx = player.position.x - this.position.x;
    const dz = player.position.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    const homeDist = Math.hypot(this.position.x - this.home.x, this.position.z - this.home.z);
    if (!this.aggro) {
      if (player.alive && dist < (this.def.detect || 12)) this.aggroOn();
      else { this._patrol(dt); return; }
    }
    if (!player.alive) {
      if (this.state === 'windup') { this.pending = null; this._setState('idle'); }
      this.aggro = false;
      return;
    }
    // limite de zone
    if (!this.isDungeon && !this.isSummon && homeDist > 44) {
      this.aggro = false;
      this.pending = null;
      this._setState('return');
      return;
    }
    if (this.state === 'return') {
      this._face(-(this.position.x - this.home.x), -(this.position.z - this.home.z), dt, 5);
      this._move(this.home.x - this.position.x, this.home.z - this.position.z, this.speed * 1.4, dt);
      this.moveAmt = 1;
      if (homeDist < 2) { this.hp = this.maxHp; this._setState('idle'); this.moveAmt = 0; }
      return;
    }
    if (this.hasStun) {
      this.moveAmt = 0;
      if (this.state === 'windup') { this.pending = null; this._setState('recover'); this.recoverDur = 0.2; }
      return;
    }
    if (this.state === 'evade') {
      this.stateT -= dt;
      this._move(this.evadeDir.x, this.evadeDir.z, this.speed * 2.6, dt);
      this.moveAmt = 1;
      if (this.stateT <= 0) this._setState('chase');
      return;
    }
    if (this.state === 'windup') {
      this.stateT += dt;
      this._face(dx, dz, dt, this.ranged ? 2.5 : 4);
      if (this.stateT >= this.windupDur) {
        this._executeAttack(player, dist);
        this._setState('recover');
        this.recoverDur = this.ranged ? 0.35 : 0.55;
      }
      this.moveAmt = 0;
      return;
    }
    if (this.state === 'recover') {
      this.stateT += dt;
      this.moveAmt = 0;
      if (this.stateT >= (this.recoverDur || 0.5)) this._setState('chase');
      return;
    }
    // --- poursuite
    this.state = 'chase';
    this._face(dx, dz, dt, 7);
    const spd = this.speed * (this.isSlowed ? 0.5 : 1);
    if (this.ranged) {
      const want = 9.5;
      if (dist > want + 2) { this._move(dx, dz, spd, dt); this.moveAmt = 1; }
      else if (dist < want - 3) { this._move(-dx, -dz, spd * 0.9, dt); this.moveAmt = 1; }
      else {
        // strafe
        this._move(-dz, dx, spd * 0.45, dt);
        this.moveAmt = 0.5;
      }
      if (dist < (this.def.attackRange || 13) && this.attackCd <= 0 && !this.hasRoot) this._startWindup('ranged');
    } else {
      if (dist > this.def.attackRange * 0.82) {
        this._move(dx, dz, spd, dt);
        this.moveAmt = dist > this.def.attackRange * 1.15 ? 1 : 0.4;
      } else {
        this.moveAmt = 0;
        if (this.attackCd <= 0) this._startWindup('melee');
      }
    }
  }

  _patrol(dt) {
    this.patrolT -= dt;
    if (!this.patrolTarget || this.patrolT <= 0) {
      if (this.patrolTarget) { this.patrolTarget = null; this.patrolT = 1.2 + Math.random() * 2.5; }
      else {
        const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 6;
        const tx = this.home.x + Math.cos(a) * r, tz = this.home.z + Math.sin(a) * r;
        if (this.game.world.canWalk(tx, tz) || this.flying) { this.patrolTarget = { x: tx, z: tz }; this.patrolT = 6; }
        else this.patrolT = 0.6;
      }
    }
    if (this.patrolTarget) {
      const dx = this.patrolTarget.x - this.position.x, dz = this.patrolTarget.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.6) { this.patrolTarget = null; this.patrolT = 1.5 + Math.random() * 2; this.moveAmt = 0; return; }
      this._face(dx, dz, dt, 4);
      this._move(dx, dz, this.speed * 0.32, dt);
      this.moveAmt = 0.35;
    } else this.moveAmt = 0;
  }

  _startWindup(kind) {
    this.pending = kind;
    this.windupDur = kind === 'melee' ? (this.def.telegraph || 0.45) : (this.def.telegraph || 0.6);
    this._setState('windup');
    const fx = this.game.fx;
    const col = this.def.element ? elementColor(this.def.element) : 0xff6644;
    // télégraphe au sol
    if (this.def.aoeRadius) {
      fx.ring(new THREE.Vector3(this.position.x, 0, this.position.z), 0xff4a4a, this.def.aoeRadius, this.windupDur);
    } else {
      fx.ring(new THREE.Vector3(this.position.x, 0, this.position.z), kind === 'melee' ? 0xff6644 : col, kind === 'melee' ? this.def.attackRange : 1.6, this.windupDur, { y: this.position.y });
    }
    if (this.game.audio) this.game.audio.sfx(kind === 'melee' ? 'swing' : 'cast');
  }

  _executeAttack(player, dist) {
    const kind = this.pending;
    this.pending = null;
    if (!player.alive) return;
    const fx = this.game.fx;
    const col = this.def.element ? elementColor(this.def.element) : 0xff6644;
    if (kind === 'melee') {
      const dx = player.position.x - this.position.x, dz = player.position.z - this.position.z;
      const d = Math.hypot(dx, dz);
      const reach = this.def.attackRange + 0.75 + (this.def.aoeRadius || 0);
      if (d <= reach) {
        const type = this.def.element || 'physical';
        player.takeDamage(this.dmg, { type, sourceEnemy: this, position: this.position });
        if (this.def.statusOnHit) player.applyStatus(this.def.statusOnHit, 3.5);
      }
      fx.slashEffect(new THREE.Vector3(this.position.x, this.position.y, this.position.z), Math.atan2(dx, dz), col, { outer: Math.max(2.2, this.def.attackRange), arc: 1.7, life: 0.24 });
      if (this.game.audio) this.game.audio.sfx(d > reach ? 'dodge' : 'hit');
      this.attackCd = this.def.attackCd || 1.7;
    } else {
      const origin = new THREE.Vector3(this.position.x, this.position.y + (this.flying ? 0.4 : 1.35), this.position.z);
      const dir = new THREE.Vector3(player.position.x - origin.x, (player.position.y + 1.0) - origin.y, player.position.z - origin.z).normalize();
      fx.spawnProjectile({
        owner: 'enemy', origin, dir, speed: this.def.projSpeed || 18, damage: this.dmg * 0.88, radius: 0.45,
        range: 32, color: col, element: this.def.element, sourceEnemy: this,
      });
      fx.burst(origin, col, { count: 6, speed: 2, life: 0.3 });
      this.attackCd = this.def.attackCd || 2.4;
      if (this.game.audio) this.game.audio.sfx('fire');
    }
  }

  _animate(dt) {
    animateEnemy(this, dt);
  }
}

function gsapLike(baseEI, be) {
  // les matériaux sans émission gardent 0 ; ceux émissifs retrouvent leur intensité de base
  return be ? (baseEI || 0.2) : 0;
}

function elementColor(el) {
  return { fire: 0xff6a2a, water: 0x3aa0ff, ice: 0x9fe8ff, lightning: 0xffe066, wind: 0x9fe8c8, earth: 0xc9a15a, light: 0xfff0b0, dark: 0xb06bff, nature: 0x7dffb0, blood: 0xff4a5a, arcane: 0x9f8fff, gravity: 0x8a7aff, physical: 0xff6644 }[el] || 0xff6644;
}
