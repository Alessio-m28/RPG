// Arcane Realms — Contrôleur du joueur : caméra 3e personne, déplacement, esquive, animations, dégâts

import * as THREE from '../vendor/three.module.js';
import { buildCharacterModel, buildWeaponSet } from './CharacterModel.js';
import { createAuraMaterial, createShieldMaterial } from '../shaders/Shaders.js';
import { clamp, damp, dampAngle, lerp, rand } from '../core/Utils.js';
import { getStyle } from '../combat/CombatStyles.js';

const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(game) {
    this.game = game;
    this.position = new THREE.Vector3(8, 3, 58);
    this.facing = Math.PI;
    this.vy = 0;
    this.grounded = true;
    this.alive = true;
    this.hp = 100; this.mp = 60; this.sp = 100;
    this.shield = 0; this.shieldUntil = 0; this.shieldMesh = null;
    this.status = {};
    this.dotTimer = 0;
    this.hurtT = 0;
    this.blocking = false;
    this.blockStart = 0;
    this.aiming = false;
    this.charging = false;
    this.lockMove = 0;
    this.invulnerableUntil = 0;
    this.dodgeCd = 0;
    this.spRegenDelay = 0;
    this.dash = null;
    this.swing = null;
    this.walkPhase = 0;
    this.moveSpeedCur = 0;
    this.airTime = 0;
    this.reviveCd = 0;
    this.deathT = 0;
    this.stepTimer = 0;

    // caméra
    this.camYaw = this.facing + Math.PI;
    this.camPitch = 0.34;
    this.camDist = 8.2;
    this.camPos = new THREE.Vector3().copy(this.position).add(new THREE.Vector3(0, 5, 9));
    this.camTarget = new THREE.Vector3();
    this.firstPersonShake = 0;

    // modèles
    this.root = new THREE.Group();
    this.visual = new THREE.Group();
    this.root.add(this.visual);
    game.scene.add(this.root);
    this.model = null;
    this.parts = null;
    this.mats = null;
    this.handR = new THREE.Group();
    this.handL = new THREE.Group();
    this.handR.position.set(0, -0.055, 0.035);
    this.handL.position.set(0, -0.055, 0.035);
    this.aura = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), createAuraMaterial(0xffd27a));
    this.aura.position.y = 1.05;
    this.aura.visible = false;
    this.aura.renderOrder = 3;
    this.root.add(this.aura);
    this.idleArmRx = -0.85;
    this.idleArmLx = -0.15;

    this.buildModel();
    const pd = this.game.save.player || {};
    this.applyStyle(pd.styleId || 'longsword');
    this.updateFamilyAura();
  }

  buildModel() {
    if (this.model) {
      this.visual.remove(this.model);
      this.model.traverse(o => { if (o.isMesh && o.material && o.material.dispose && o.userData.ownMat) o.material.dispose(); });
    }
    const pd = this.game.save.player || {};
    const built = buildCharacterModel(pd.appearance || {});
    this.model = built.group;
    this.parts = built.parts;
    this.mats = built.mats;
    this.visual.add(this.model);
    (this.parts.handR || this.parts.armR).add(this.handR);
    (this.parts.handL || this.parts.armL).add(this.handL);
  }

  rebuildAppearance() {
    this.buildModel();
    this.applyStyle(this.game.save.player.styleId);
  }

  applyStyle(styleId) {
    if (this.handR) { while (this.handR.children.length) this.handR.remove(this.handR.children[0]); }
    if (this.handL) { while (this.handL.children.length) this.handL.remove(this.handL.children[0]); }
    styleId = styleId || 'longsword';
    const style = getStyle(styleId) || getStyle('longsword');
    const set = buildWeaponSet(styleId, style.color || 0x9fe8ff);
    if (set.right) this.handR.add(set.right);
    if (set.left) this.handL.add(set.left);
    const longR = ['greatsword', 'scythe', 'spear', 'hammer', 'staff', 'axe', 'whip', 'holylance', 'crossbow'];
    this.idleArmRx = longR.includes(styleId) ? -1.02 : -0.85;
    this.idleArmLx = ['bow', 'grimoire', 'swordshield', 'fans', 'pistols', 'dualswords', 'daggers'].includes(styleId) ? -0.55 : -0.15;
    this.swing = null;
  }

  updateFamilyAura() {
    const fam = this.game.roll ? this.game.roll.getCurrentFamily() : null;
    if (fam) {
      this.aura.visible = true;
      this.aura.material.uniforms.uColor.value.setHex(fam.color || 0xffd27a);
    } else {
      this.aura.visible = false;
    }
  }

  headPos() {
    return new THREE.Vector3(this.position.x, this.position.y + 1.85, this.position.z);
  }
  forward() {
    return new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
  }
  camForward() {
    return new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
  }

  syncFromSave() {
    const p = this.game.save.player;
    const stats = this.game.getStats();
    this.position.set(p.pos.x, p.pos.y != null ? p.pos.y : this.game.world.getHeight(p.pos.x, p.pos.z), p.pos.z);
    this.facing = p.rot != null ? p.rot : Math.PI;
    this.camYaw = this.facing + Math.PI;
    this.hp = p.hp > 0 ? Math.min(stats.hpMax, p.hp) : stats.hpMax;
    this.mp = p.mp != null ? Math.min(stats.mpMax, p.mp) : stats.mpMax;
    this.sp = stats.spMax;
    this.alive = true;
    this.deathT = 0;
    this.status = {};
    this.shield = 0;
    this.shieldUntil = 0;
    this.blocking = false;
    this.aiming = false;
    this.charging = false;
    this.dash = null;
    this.swing = null;
    this.visual.rotation.set(0, 0, 0);
    this.visual.position.set(0, 0, 0);
    this.aura.visible = false;
    this.updateFamilyAura();
    if (this.shieldMesh) { this.root.remove(this.shieldMesh); this.shieldMesh = null; }
    this.root.position.copy(this.position);
    this.root.rotation.y = this.facing;
    this.camPos.copy(this.position).add(new THREE.Vector3(Math.sin(this.camYaw) * 7, 4.5, Math.cos(this.camYaw) * 7));
  }

  syncToSave() {
    const p = this.game.save.player;
    p.pos.x = this.position.x; p.pos.y = this.position.y; p.pos.z = this.position.z;
    p.rot = this.facing;
    p.hp = Math.max(1, Math.round(this.hp));
    p.mp = Math.round(this.mp);
    p.sp = Math.round(this.sp);
  }

  teleport(x, y, z) {
    this.position.set(x, y, z);
    this.vy = 0; this.grounded = true;
    this.dash = null;
    this.root.position.copy(this.position);
    this.camPos.set(x + Math.sin(this.camYaw) * 7, y + 4.5, z + Math.cos(this.camYaw) * 7);
  }

  face(angle, instant = false) {
    if (instant) { this.facing = angle; this.root.rotation.y = angle; }
    else this._faceTarget = angle;
  }

  playSwing(swingType, dur = 0.4, kind = 'attack') {
    this.swing = { type: swingType, dur, t: 0, kind };
  }

  setCharging(v) { this.charging = v; }

  startDash(dir, dist, dur = 0.22, opts = {}) {
    const d = dir.clone(); d.y = 0;
    if (d.lengthSq() < 0.0001) d.copy(this.forward());
    d.normalize();
    this.dash = { dir: d, total: dist, dur: Math.max(0.05, dur), t: 0, roll: !!opts.roll, hitSet: opts.hitSet || null, onHit: opts.onHit || null, radius: opts.radius || 0 };
    if (opts.invuln) this.invulnerableUntil = Math.max(this.invulnerableUntil, this.game.time + opts.invuln);
    if (opts.faceDir) this.facing = Math.atan2(d.x, d.z);
  }

  knockbackFrom(pos, force) {
    this.knock = this.knock || new THREE.Vector3();
    const dx = this.position.x - pos.x, dz = this.position.z - pos.z;
    const l = Math.hypot(dx, dz) || 1;
    this.knock.x += (dx / l) * force;
    this.knock.z += (dz / l) * force;
  }

  // ============================================================ UPDATE PRINCIPAL
  update(dt, input) {
    const game = this.game;
    const stats = game.getStats();
    const world = game.world;
    const combat = game.combat;
    this.lockMove = Math.max(0, this.lockMove - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t >= this.swing.dur) this.swing = null;
    }
    // recul
    if (this.knock && this.knock.lengthSq() > 0.01) {
      this.position.x += this.knock.x * dt; this.position.z += this.knock.z * dt;
      this.knock.multiplyScalar(Math.exp(-7 * dt));
    }

    if (!this.alive) {
      this.deathT += dt;
      this._updateModel(dt, stats, 0, false);
      this.root.position.copy(this.position);
      this.updateCamera(dt);
      return;
    }

    // --- statuts
    this._updateStatuses(dt, stats);

    // --- lecture des entrées
    let ix = 0, iz = 0;
    if (input && input.gameplayEnabled) {
      if (input.isDown('forward')) iz += 1;
      if (input.isDown('back')) iz -= 1;
      if (input.isDown('left')) ix -= 1;
      if (input.isDown('right')) ix += 1;
    }
    // caméra souris
    if (input && input.mouse.locked && input.gameplayEnabled) {
      const sens = (game.settings.sensitivity || 1) * 0.0024;
      this.camYaw -= input.mouse.dx * sens;
      this.camPitch = clamp(this.camPitch + input.mouse.dy * sens * 0.85, 0.02, 1.12);
      if (input.mouse.wheel) {
        this.camDist = clamp(this.camDist + input.mouse.wheel * 0.9, 3.4, 14);
      }
    }

    const fwd = this.camForward();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x); // droite
    let mv = new THREE.Vector3().addScaledVector(fwd, iz).addScaledVector(right, ix);
    const moving = mv.lengthSq() > 0.001;
    if (moving) mv.normalize();

    // --- esquive
    const wantDodge = input && input.gameplayEnabled && (input.wasPressed('dodge') || (input.doubleTap && input.doubleTap.has('dodge')));
    if (wantDodge && this.grounded && this.dodgeCd <= 0 && !this.dash && this.sp >= 16 && !this.blocking) {
      let ddir = moving ? mv.clone() : fwd.clone().multiplyScalar(-1);
      if (!moving) { const f = this.forward(); ddir = f.multiplyScalar(-1); }
      this.sp -= 16; this.spRegenDelay = 0.8;
      this.dodgeCd = stats.dodgeCooldown + (stats.stylePassive.dodgeIvs || 0);
      const evadeBonus = combat ? combat.getEvadeBonus() : 0;
      this.startDash(ddir, 5.4, 0.28, { roll: true, invuln: 0.34 + (stats.stylePassive.dodgeIvs || 0) + evadeBonus * 0.5 });
      game.audio.sfx('dodge');
      game.fx.burst(new THREE.Vector3(this.position.x, this.position.y + 0.6, this.position.z), 0xcfe8ff, { count: 8, speed: 2.5, life: 0.4, hemisphere: true, up: 0.6 });
    }

    // --- déplacement / dash
    let speed = stats.moveSpeed * (combat ? combat.getSpeedMult() : 1);
    let sprinting = false;
    if (this.dash) {
      const d = this.dash;
      d.t += dt;
      const step = (d.total / d.dur) * dt;
      const nx = this.position.x + d.dir.x * step, nz = this.position.z + d.dir.z * step;
      const cl = world.inDungeon ? { x: nx, z: nz, blocked: false } : this._clamp(nx, nz);
      if (world.canWalk(cl.x, cl.z) || world.inDungeon) {
        this.position.x = cl.x; this.position.z = cl.z;
      }
      if (d.roll) game.fx.particles.spawn({ pos: new THREE.Vector3(this.position.x, this.position.y + 0.5, this.position.z), color: 0xbfd8ff, count: 2, speed: 0.6, life: 0.4, size: 0.2, gravity: 0 });
      if (d.onHit && d.radius) {
        // dégâts pendant le dash
        for (const e of [...game.enemies.enemies]) {
          if (!e.alive) continue;
          const dd = Math.hypot(e.position.x - this.position.x, e.position.z - this.position.z);
          if (dd <= d.radius + e.radius && !(d.hitSet && d.hitSet.has(e.id))) {
            if (d.hitSet) d.hitSet.add(e.id);
            d.onHit(e);
          }
        }
      }
      if (d.t >= d.dur) this.dash = null;
      this.moveSpeedCur = 0;
    } else if (this.charging) {
      // immobile pendant la charge
    } else {
      const canSprint = input && input.gameplayEnabled && input.isDown('sprint') && moving && !this.blocking && this.lockMove <= 0;
      if (canSprint) { sprinting = true; speed *= 1.55; }
      if (this.blocking) speed *= 0.45;
      if (this.aiming) speed *= 0.62;
      if (this.lockMove > 0) speed *= 0.32;
      if ((this.status.slow || 0) > 0) speed *= 0.6;
      if (this.hasStun) speed = 0;
      if (moving) {
        const step = speed * dt;
        const cl = this._clamp(this.position.x + mv.x * step, this.position.z + mv.z * step);
        const canMove = world.canWalk(cl.x, cl.z) || world.inDungeon;
        if (canMove) {
          this.position.x = cl.x; this.position.z = cl.z;
        } else {
          // glissade sur les axes
          const cx = this._clamp(this.position.x + mv.x * step, this.position.z);
          if (world.canWalk(cx.x, cx.z)) this.position.x = cx.x;
          const cz = this._clamp(this.position.x, this.position.z + mv.z * step);
          if (world.canWalk(cz.x, cz.z)) this.position.z = cz.z;
        }
        if (cl.blocked) {
          if (!this._blockMsgT || game.time - this._blockMsgT > 4) { this._blockMsgT = game.time; game.ui.notify('Les brumes vous repoussent...', 'warn'); }
        }
        // orientation
        const busy = this.lockMove > 0 || this.blocking || this.charging || (this.swing && this.swing.t < this.swing.dur * 0.8);
        if (!busy) {
          const target = Math.atan2(mv.x, mv.z);
          this.facing = dampAngle(this.facing, target, 14, dt);
        }
        // pas
        this.stepTimer -= dt;
        if (this.stepTimer <= 0 && this.grounded) {
          this.stepTimer = sprinting ? 0.27 : 0.4;
          game.audio.sfx('step');
        }
      }
      this.moveSpeedCur = moving ? speed : 0;
    }

    // orientation pendant les actions : vers la caméra
    if (this.lockMove > 0 || this.blocking || this.charging || (this.swing && this.swing.t < this.swing.dur * 0.85) || (combat && combat.attack)) {
      const faceAngle = this.camYaw + Math.PI;
      this.facing = dampAngle(this.facing, faceAngle, 16, dt);
    } else if (this._faceTarget != null) {
      this.facing = dampAngle(this.facing, this._faceTarget, 12, dt);
      if (Math.abs(this._faceTarget - this.facing) < 0.05) this._faceTarget = null;
    }

    // collisions décor
    world.resolveCollisions(this.position, 0.42);

    // saut & gravité
    const gy = world.getHeight(this.position.x, this.position.z);
    if (this.grounded) {
      if (input && input.gameplayEnabled && input.wasPressed('jump') && !this.hasStun && !this.charging) {
        this.vy = 8.8; this.grounded = false; game.audio.sfx('jump');
      } else if (gy < this.position.y - 0.75 && !world.inDungeon) {
        this.grounded = false; this.vy = 0; this.airTime = 0;
      } else {
        this.position.y = damp(this.position.y, gy, 20, dt);
      }
    }
    if (!this.grounded) {
      this.airTime += dt;
      this.vy -= 25 * dt;
      this.position.y += this.vy * dt;
      if (this.position.y <= gy) {
        this.position.y = gy; this.grounded = true;
        if (this.airTime > 0.35) { game.audio.sfx('step'); game.fx.burst(new THREE.Vector3(this.position.x, gy + 0.1, this.position.z), 0xcbb890, { count: 6, speed: 2, life: 0.4, hemisphere: true, up: 0.4 }); }
        this.vy = 0; this.airTime = 0;
      }
    }
    if (world.inDungeon) this.position.y = damp(this.position.y, 40.15, 14, dt);

    // régénérations
    if (this.spRegenDelay > 0) this.spRegenDelay -= dt;
    else this.sp = Math.min(stats.spMax, this.sp + 16 * dt);
    this.mp = Math.min(stats.mpMax, this.mp + stats.manaRegen * dt);
    if (this.hp > 0) this.hp = Math.min(stats.hpMax, this.hp + stats.hpRegen * dt);
    // bouclier temporaire
    if (this.shield > 0 && game.time > this.shieldUntil) { this.shield = 0; this._removeShieldVisual(); }

    this.root.position.copy(this.position);
    this.root.rotation.y = this.facing;
    this._updateModel(dt, stats, this.moveSpeedCur, sprinting);
    this.updateCamera(dt);
  }

  // Pendant une cinématique : le héros reste posé au sol et continue de respirer, la caméra est pilotée par la cinématique.
  updateCinematic(dt) {
    const game = this.game, world = game.world;
    if (world.inDungeon) this.position.y = 40.15;
    else this.position.y = damp(this.position.y, world.getHeight(this.position.x, this.position.z), 20, dt);
    this.root.position.copy(this.position);
    this.root.rotation.y = this.facing;
    this._updateModel(dt, game.getStats(), 0, false);
  }

  _clamp(x, z) {
    const w = this.game.world;
    if (w.inDungeon) return { x, z, blocked: false };
    // bornes du monde + île astrale
    const ax = x - 1600, az = z - 1600;
    const ad = Math.hypot(ax, az);
    if (ad < 500) {
      const maxR = 145 - 14;
      if (ad > maxR) { const k = maxR / ad; return { x: 1600 + ax * k, z: 1600 + az * k, blocked: true }; }
      return { x, z, blocked: false };
    }
    const r = Math.hypot(x, z);
    if (r > 470) { const k = 470 / r; return { x: x * k, z: z * k, blocked: true }; }
    return { x, z, blocked: false };
  }

  get hasStun() { return (this.status.stun || 0) > 0; }

  _updateStatuses(dt, stats) {
    let anyDot = false;
    for (const k of Object.keys(this.status)) {
      this.status[k] -= dt;
      if (this.status[k] <= 0) delete this.status[k];
    }
    for (const k of ['burning', 'poison', 'bleed']) if ((this.status[k] || 0) > 0) anyDot = true;
    if (anyDot) {
      this.dotTimer -= dt;
      if (this.dotTimer <= 0) {
        this.dotTimer = 0.8;
        let dmg = 0;
        if (this.status.burning) dmg += stats.hpMax * 0.02;
        if (this.status.poison) dmg += stats.hpMax * 0.015;
        if (this.status.bleed) dmg += stats.hpMax * 0.015;
        if (dmg > 0) {
          this.takeDamage(dmg, { isDot: true, type: 'dot' });
          this.game.fx.burst(this.headPos(), 0xff7a2a, { count: 4, speed: 1.2, life: 0.5 });
        }
      }
    }
  }

  applyStatus(name, dur) {
    if (!this.alive) return;
    this.status[name] = Math.max(this.status[name] || 0, dur);
  }

  // ============================================================ DÉGÂTS
  takeDamage(amount, opts = {}) {
    if (!this.alive) return 0;
    const game = this.game;
    const now = game.time;
    const stats = game.getStats();
    const combat = game.combat;
    const head = this.headPos();
    if (!opts.isDot && now < this.invulnerableUntil) {
      game.ui.floatingText(head, 'Esquive', 'dodge');
      return 0;
    }
    let dmg = amount;
    if (!opts.isDot) {
      dmg *= 1 - clamp(stats.defense / (stats.defense + 85), 0, 0.72);
      if (combat) dmg *= Math.max(0.2, 1 - combat.getDefenseBonus());
      // parade parfaite
      if (this.blocking && opts.sourceEnemy && now - this.blockStart < 0.32) {
        game.ui.floatingText(head, 'Parade parfaite !', 'crit');
        game.audio.sfx('parry');
        game.fx.ring(new THREE.Vector3(this.position.x, this.position.y, this.position.z), 0xffe08a, 3.6, 0.4, { y: this.position.y });
        game.fx.burst(head, 0xffe08a, { count: 16, speed: 5, life: 0.45 });
        if (opts.sourceEnemy && opts.sourceEnemy.applyStatus) opts.sourceEnemy.applyStatus('stun', 1.1);
        if (opts.sourceEnemy && opts.sourceEnemy.alive) {
          const counter = (combat ? combat.getCounterMult() : 1) * stats.atk * 1.7;
          game.enemies.damageEnemy(opts.sourceEnemy, counter, { style: stats.style.id, ignoreCombo: true });
        }
        return 0;
      }
      if (this.blocking) {
        const br = clamp(Math.max(0.35, (stats.style.blockReduction || 0) + (stats.stylePassive.blockBonus || 0)), 0, 0.9);
        dmg *= 1 - br;
        this.sp = Math.max(0, this.sp - 8);
        this.spRegenDelay = 0.6;
        game.audio.sfx('block');
        game.fx.burst(head, 0xaaccff, { count: 8, speed: 3.2, life: 0.3 });
        if (opts.sourceEnemy && opts.sourceEnemy.alive && combat && combat.hasBuff('counter')) {
          game.enemies.damageEnemy(opts.sourceEnemy, dmg * combat.getCounterMult(), { style: stats.style.id, ignoreCombo: true });
        }
      }
    }
    dmg = Math.max(1, Math.round(dmg));
    if (this.shield > 0) {
      const abs = Math.min(this.shield, dmg);
      this.shield -= abs; dmg -= abs;
      game.fx.burst(head, 0x7fd8ff, { count: 8, speed: 3, life: 0.3 });
      if (this.shield <= 0) this._removeShieldVisual();
      if (dmg <= 0) { game.ui.floatingText(head, 'Bouclier', 'shield'); return 0; }
    }
    this.hp = Math.max(0, this.hp - dmg);
    if (!opts.isDot) this.hurtT = 0.35;
    game.ui.damageNumber(head, dmg, 'hurt');
    if (!opts.isDot) {
      game.audio.sfx('hurt');
      game.ui.flashDamage && game.ui.flashDamage();
      game.fx.burst(head, 0xff5a5a, { count: 6, speed: 3, life: 0.3 });
    }
    if (this.hp <= 0) this.die();
    return dmg;
  }

  die() {
    if (!this.alive) return;
    const game = this.game;
    // passif de famille : survie unique (Phénix, etc.)
    const passive = game.roll ? game.roll.getPassive() : null;
    if (passive && passive.key === 'once_survive' && game.time > this.reviveCd) {
      const stats = game.getStats();
      this.hp = stats.hpMax * 0.4;
      this.reviveCd = game.time + 90;
      this.invulnerableUntil = game.time + 1.6;
      game.ui.notify('Renaissance du Phénix ! Vous revenez à la vie.', '#ffb545');
      game.fx.levelUp(this.position);
      game.audio.sfx('levelup');
      return;
    }
    this.alive = false;
    this.hp = 0;
    this.blocking = false;
    this.charging = false;
    this.dash = null;
    this.deathT = 0;
    this.game.audio.sfx('die');
    this.game.events.emit('playerDied');
  }

  revive() {
    const game = this.game;
    const stats = game.getStats();
    this.alive = true;
    this.hp = stats.hpMax; this.mp = stats.mpMax; this.sp = stats.spMax;
    this.status = {};
    this.shield = 0;
    this._removeShieldVisual();
    this.deathT = 0;
    this.visual.rotation.set(0, 0, 0);
    this.visual.position.set(0, 0, 0);
    this.invulnerableUntil = game.time + 2;
  }

  heal(amount, silent = false) {
    if (!this.alive) return;
    const stats = this.game.getStats();
    const before = this.hp;
    this.hp = Math.min(stats.hpMax, this.hp + amount);
    const gain = Math.round(this.hp - before);
    if (!silent && gain > 0) {
      this.game.ui.floatingText(this.headPos(), `+${gain} PV`, 'heal');
    }
  }
  restoreMana(amount) {
    const stats = this.game.getStats();
    this.mp = Math.min(stats.mpMax, this.mp + amount);
  }
  addShield(amount, duration = 8) {
    if (amount <= 0) return;
    this.shield = Math.max(this.shield, Math.round(amount));
    this.shieldUntil = Math.max(this.shieldUntil, this.game.time + duration);
    if (!this.shieldMesh) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12), createShieldMaterial(0x7fd8ff));
      mesh.position.y = 1.05;
      mesh.renderOrder = 4;
      this.root.add(mesh);
      this.shieldMesh = mesh;
    }
  }
  _removeShieldVisual() {
    if (this.shieldMesh) { this.root.remove(this.shieldMesh); this.shieldMesh.geometry.dispose(); this.shieldMesh.material.dispose(); this.shieldMesh = null; }
  }

  onLevelUp() {
    const stats = this.game.getStats();
    this.hp = stats.hpMax; this.mp = stats.mpMax; this.sp = stats.spMax;
  }

  // ============================================================ ANIMATION
  _updateModel(dt, stats, speed, sprinting) {
    const P = this.parts;
    if (!P) return;
    const t = this.game.time;
    // flash blessure
    const hurt = this.hurtT > 0 ? this.hurtT / 0.35 : 0;
    for (const key of ['skin', 'outfit', 'outfitDark']) {
      const m = this.mats && this.mats[key];
      if (!m) continue;
      if (!m.userData._base) m.userData._base = m.color.clone();
      if (hurt > 0) m.color.copy(m.userData._base).lerp(new THREE.Color(0xff5544), hurt * 0.7);
      else m.color.copy(m.userData._base);
    }

    // ---- cibles de pose (repos : respiration, léger balancement)
    const breath = Math.sin(t * 1.7);
    const sway = Math.sin(t * 0.8);
    const T = {
      armRx: this.idleArmRx + breath * 0.035, armRy: 0, armRz: -0.12 + Math.sin(t * 1.3) * 0.02, foreRx: -0.5, handRx: 0,
      armLx: this.idleArmLx + Math.sin(t * 1.7 + 0.8) * 0.04, armLy: 0, armLz: 0.12, foreLx: -0.3, handLx: 0,
      legLx: 0.03, legLz: 0.05, shinLx: 0.06, footLx: -0.06,
      legRx: -0.03, legRz: -0.05, shinRx: 0.06, footRx: -0.06,
      torsoX: 0.03 + breath * 0.015, torsoY: 0, torsoZ: sway * 0.015,
      headX: -0.035 - breath * 0.01, headY: Math.sin(t * 0.55) * 0.12, headZ: 0,
      visX: 0, visY: 0, visZ: 0, visPosY: 0, visPosX: sway * 0.012,
      rate: 12,
    };

    const moving = speed > 0.3 && this.grounded;
    if (moving) {
      const stride = sprinting ? 1.0 : 0.62;
      this.walkPhase += dt * (sprinting ? 12.6 : 9.4) * clamp(speed / 5.2, 0.6, 1.7);
      const ph = this.walkPhase, s = Math.sin(ph), c = Math.cos(ph);
      T.legLx = -s * 0.78 * stride;
      T.legRx = s * 0.78 * stride;
      T.shinLx = 0.08 + Math.max(0, Math.sin(ph - 1.0)) * 1.15 * stride + 0.08 * stride;
      T.shinRx = 0.08 + Math.max(0, Math.sin(ph - 1.0 + Math.PI)) * 1.15 * stride + 0.08 * stride;
      T.footLx = -(T.legLx + T.shinLx) * 0.55;
      T.footRx = -(T.legRx + T.shinRx) * 0.55;
      T.armLx = this.idleArmLx * 0.25 + s * 0.62 * stride;
      T.armLz = 0.14;
      T.foreLx = -0.35 - Math.max(0, -s) * 0.55 * stride;
      T.armRx = this.idleArmRx * 0.86 + s * 0.24 * stride;
      T.armRz = -0.14;
      T.foreRx = -0.52 - Math.max(0, s) * 0.16 * stride;
      T.torsoX = (sprinting ? 0.19 : 0.085) + Math.max(0, c) * 0.02;
      T.torsoY = s * 0.13 * stride;
      T.torsoZ = c * 0.035 * stride;
      T.headX = -T.torsoX * 0.55 - 0.02;
      T.headY = -s * 0.05;
      T.visPosY = Math.abs(Math.sin(ph)) * (sprinting ? 0.075 : 0.038) * stride;
      T.visZ = sprinting ? -0.06 : -0.02;
      T.rate = 18;
    }

    if (!this.grounded && !this.dash) {
      T.legLx = -0.62; T.shinLx = 0.95; T.footLx = -0.15; T.legLz = 0.08;
      T.legRx = 0.3; T.shinRx = 0.35; T.legRz = -0.08;
      T.armRx = this.idleArmRx - 0.45; T.armRz = -0.45; T.foreRx = -0.75;
      T.armLx = -0.65; T.armLz = 0.55; T.foreLx = -0.8;
      T.torsoX = 0.1;
      T.rate = 10;
    }

    if (this.dash) {
      const k = clamp(this.dash.t / this.dash.dur, 0, 1);
      if (this.dash.roll) {
        T.visX = -k * Math.PI * 2;
        T.visPosY = Math.sin(k * Math.PI) * 0.16;
        T.torsoX = 0.55; T.headX = 0.4;
        T.legLx = -1.35; T.shinLx = 1.75; T.legRx = -1.05; T.shinRx = 1.6;
        T.footLx = -0.3; T.footRx = -0.3; T.legLz = 0.02; T.legRz = -0.02;
        T.armRx = -1.05; T.armRz = 0.25; T.foreRx = -1.5;
        T.armLx = -1.05; T.armLz = 0.25; T.foreLx = -1.5;
        T.rate = 34;
      } else {
        T.visZ = 0.26; T.visPosY = 0.04; T.torsoX = 0.32;
        T.armRx = -0.3; T.armRz = -0.55; T.foreRx = -0.3;
        T.armLx = -0.55; T.armLz = 0.5; T.foreLx = -0.35;
        T.legLx = -0.85; T.shinLx = 0.45; T.legRx = 0.65; T.shinRx = 0.4; T.footLx = -0.1; T.footRx = 0.1;
        T.rate = 30;
      }
    } else if (this.blocking) {
      T.visPosY = -0.075; T.torsoX = 0.1; T.torsoY = 0.25;
      T.legLx = -0.4; T.shinLx = 0.6; T.legRx = 0.32; T.shinRx = 0.55; T.footLx = -0.15; T.footRx = -0.1;
      T.legLz = 0.1; T.legRz = -0.12;
      T.armLx = -1.3; T.armLz = 0.32; T.armLy = -0.45; T.foreLx = -1.35;
      T.armRx = -0.95; T.armRz = -0.28; T.foreRx = -0.9;
      T.headX = -0.02; T.rate = 22;
    } else if (this.charging) {
      const tr = Math.sin(t * 46) * 0.012 + Math.sin(t * 61) * 0.008;
      T.visPosY = -0.085; T.torsoX = 0.12; T.torsoY = -0.45; T.torsoZ = 0.04;
      T.legLx = -0.35; T.shinLx = 0.55; T.legRx = 0.38; T.shinRx = 0.6; T.footLx = -0.12; T.footRx = -0.1;
      T.armRx = -0.35 + tr; T.armRz = -0.55; T.foreRx = -1.75; T.armRy = 0.2;
      T.armLx = -1.05; T.armLz = 0.15; T.foreLx = -0.55;
      T.headX = -0.06; T.headY = 0.3; T.rate = 18;
    } else if (this.swing) {
      T.rate = 30;
      Object.assign(T, swingPose(this.swing, t));
    }

    if (hurt > 0 && this.alive) {
      T.torsoX -= hurt * 0.28;
      T.headX -= hurt * 0.25;
      T.torsoZ += Math.sin(t * 55) * hurt * 0.06;
      T.visPosY -= hurt * 0.03;
    }
    if (this.hasStun) {
      T.torsoZ = 0.22; T.torsoX = 0.2; T.headX = 0.25; T.armRx = -0.1; T.armLx = -0.1; T.foreRx = -0.2; T.foreLx = -0.2; T.rate = 8;
    }

    if (!this.alive) {
      const k1 = clamp(this.deathT / 0.3, 0, 1), k2 = clamp((this.deathT - 0.15) / 0.55, 0, 1);
      const e2 = k2 * k2 * (3 - 2 * k2);
      const mid = Math.sin(k1 * Math.PI);
      T.visX = -1.5 * e2;
      T.visPosY = 0.16 * e2 + 0.16 * mid * (1 - e2);
      T.torsoX = 0.15 * k1 - 0.1 * e2; T.headX = -0.15 * k1; T.headY = 0;
      T.legLx = -0.9 * mid * (1 - e2 * 0.6) + 0.12 * e2; T.shinLx = 1.25 * mid * (1 - e2 * 0.5) + 0.15;
      T.legRx = -0.5 * mid * (1 - e2 * 0.6) - 0.1 * e2; T.shinRx = 0.9 * mid * (1 - e2 * 0.5) + 0.2;
      T.armRx = -0.35 - 0.5 * e2; T.armRz = -0.9 * e2 - 0.2; T.foreRx = -0.3;
      T.armLx = 0.55 * e2; T.armLz = 0.95 * e2 + 0.2; T.foreLx = -0.3;
      T.rate = 12;
    }

    // ---- application amortie
    const R = 1 - Math.exp(-T.rate * dt);
    const lerpRot = (obj, axis, target) => { obj.rotation[axis] += (target - obj.rotation[axis]) * R; };
    lerpRot(P.armR, 'x', T.armRx); lerpRot(P.armR, 'y', T.armRy); lerpRot(P.armR, 'z', T.armRz);
    lerpRot(P.armL, 'x', T.armLx); lerpRot(P.armL, 'y', T.armLy); lerpRot(P.armL, 'z', T.armLz);
    if (P.forearmR) { lerpRot(P.forearmR, 'x', T.foreRx); lerpRot(P.forearmR, 'z', 0); }
    if (P.forearmL) { lerpRot(P.forearmL, 'x', T.foreLx); lerpRot(P.forearmL, 'z', 0); }
    if (P.handR) lerpRot(P.handR, 'x', T.handRx);
    if (P.handL) lerpRot(P.handL, 'x', T.handLx);
    lerpRot(P.legL, 'x', T.legLx); lerpRot(P.legL, 'z', T.legLz);
    lerpRot(P.legR, 'x', T.legRx); lerpRot(P.legR, 'z', T.legRz);
    if (P.shinL) lerpRot(P.shinL, 'x', T.shinLx);
    if (P.shinR) lerpRot(P.shinR, 'x', T.shinRx);
    if (P.footL) lerpRot(P.footL, 'x', T.footLx);
    if (P.footR) lerpRot(P.footR, 'x', T.footRx);
    if (P.torso) { lerpRot(P.torso, 'x', T.torsoX); lerpRot(P.torso, 'y', T.torsoY); lerpRot(P.torso, 'z', T.torsoZ); }
    if (P.head) { lerpRot(P.head, 'x', T.headX); lerpRot(P.head, 'y', T.headY); lerpRot(P.head, 'z', T.headZ); }
    if (P.hips) { lerpRot(P.hips, 'y', -T.torsoY * 0.45); lerpRot(P.hips, 'z', -T.torsoZ * 0.5); }

    const vr = 1 - Math.exp(-18 * dt);
    const vis = this.visual;
    vis.rotation.x += (T.visX - vis.rotation.x) * vr;
    vis.rotation.y += (T.visY - vis.rotation.y) * vr;
    vis.rotation.z += (T.visZ - vis.rotation.z) * vr;
    vis.position.y += (T.visPosY - vis.position.y) * vr;
    vis.position.x += (T.visPosX - vis.position.x) * vr;

    // ---- mouvement secondaire : cape, cheveux
    const spd = clamp(speed / 6, 0, 1.4);
    if (P.cape && P.cape.length) {
      for (let i = 0; i < P.cape.length; i++) {
        const seg = P.cape[i];
        const wave = Math.sin(t * (2.6 + spd * 2.5) - i * 0.75) * (0.045 + spd * 0.06);
        const lift = 0.1 + spd * (0.16 + 0.05 * i) + (this.dash ? 0.3 : 0) + Math.abs(Math.sin(this.walkPhase)) * spd * 0.05;
        seg.rotation.x += (lift + wave - seg.rotation.x) * (1 - Math.exp(-9 * dt));
        seg.rotation.z += (Math.sin(t * 1.9 - i * 0.5) * 0.035 - seg.rotation.z) * (1 - Math.exp(-6 * dt));
      }
    }
    if (P.hairBack) {
      P.hairBack.rotation.x += (0.04 + spd * 0.22 + Math.sin(t * 2.8) * 0.035 - P.hairBack.rotation.x) * (1 - Math.exp(-8 * dt));
      P.hairBack.rotation.z += (sway * 0.04 - P.hairBack.rotation.z) * (1 - Math.exp(-6 * dt));
    }
    if (P.ponytail) {
      P.ponytail.rotation.x += ((this.swing ? -0.35 : 0.05) + spd * 0.25 + Math.sin(t * 3.4) * 0.07 - P.ponytail.rotation.x) * (1 - Math.exp(-8 * dt));
      P.ponytail.rotation.z += (Math.sin(t * 2.1 + 0.5) * 0.08 - P.ponytail.rotation.z) * (1 - Math.exp(-7 * dt));
    }

    // aura familiale
    if (this.aura.visible) {
      const s = 1 + Math.sin(t * 3.2) * 0.05;
      this.aura.scale.setScalar(s);
    }
  }

  // ============================================================ CAMÉRA
  updateCamera(dt) {
    const game = this.game;
    if (game.cinematic && game.cinematic.active) return;
    const camera = game.camera;
    const target = new THREE.Vector3(this.position.x, this.position.y + 1.62, this.position.z);
    const aiming = this.aiming || (game.combat && game.combat.attack && game.combat.style.type === 'ranged');
    const dist = this.camDist * (aiming ? 0.68 : 1) * (this.blocking ? 0.92 : 1);
    const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
    const desired = new THREE.Vector3(
      target.x + Math.sin(this.camYaw) * cp * dist,
      target.y + sp * dist + 0.5,
      target.z + Math.cos(this.camYaw) * cp * dist
    );
    // collision avec le terrain
    const world = game.world;
    let gy = world.getHeight(desired.x, desired.z);
    if (world.inDungeon) gy = 40;
    const minY = gy + 0.65;
    if (desired.y < minY) desired.y = minY;
    if (desired.y < 0.6) desired.y = 0.6;
    // en donjon : garder la caméra à l'intérieur des murs de la salle
    const dc = world.inDungeon ? world.dungeonCenter : null;
    if (dc) {
      desired.x = clamp(desired.x, dc.x - 21.2, dc.x + 21.2);
      desired.z = clamp(desired.z, dc.z - 21.2, dc.z + 21.2);
      desired.y = clamp(desired.y, dc.y + 0.8, dc.y + 8.2);
    }
    // interpolation douce (plus rapide en rotation)
    const k = 1 - Math.exp(-14 * dt);
    this.camPos.lerp(desired, k);
    if (dc) {
      this.camPos.x = clamp(this.camPos.x, dc.x - 21.2, dc.x + 21.2);
      this.camPos.z = clamp(this.camPos.z, dc.z - 21.2, dc.z + 21.2);
      this.camPos.y = clamp(this.camPos.y, dc.y + 0.8, dc.y + 8.2);
    }
    this.camTarget.lerp(target, 1 - Math.exp(-18 * dt));
    camera.position.copy(this.camPos);
    // tremblement d'écran
    if (game.shakeAmt > 0.001) {
      const s = game.shakeAmt;
      camera.position.x += (Math.random() - 0.5) * s * 0.9;
      camera.position.y += (Math.random() - 0.5) * s * 0.9;
      camera.position.z += (Math.random() - 0.5) * s * 0.5;
    }
    camera.lookAt(this.camTarget.x, this.camTarget.y + (aiming ? 0.15 : 0.2), this.camTarget.z);
    // FOV dynamique léger en sprint / visée
    const targetFov = (game.settings.fov || 65) * (this.aiming ? 0.82 : 1);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
      camera.updateProjectionMatrix();
    }
  }
}

// ============================================================ POSES D'ATTAQUE PAR TYPE DE SWING (corps entier)
function swingPose(sw, t) {
  const k = clamp(sw.t / sw.dur, 0, 1);
  const ease = (x) => x * x * (3 - 2 * x);
  const wind = ease(clamp(k / 0.3, 0, 1));
  const strike = ease(clamp((k - 0.27) / 0.4, 0, 1));
  const rec = ease(clamp((k - 0.68) / 0.32, 0, 1));
  const kf = (a, b, c) => (k < 0.3 ? lerp(a, b, wind) : k < 0.68 ? lerp(b, c, strike) : lerp(c, a, rec));
  const o = {
    armRx: -0.85, armRy: 0, armRz: -0.12, foreRx: -0.5, handRx: 0,
    armLx: -0.15, armLy: 0, armLz: 0.12, foreLx: -0.3, handLx: 0,
    torsoX: 0.03, torsoY: 0, torsoZ: 0, headX: -0.04, headY: 0, headZ: 0,
    visX: 0, visY: 0, visZ: 0, visPosY: 0,
    legLx: 0.02, legLz: 0.05, shinLx: 0.06, footLx: -0.06,
    legRx: -0.02, legRz: -0.05, shinRx: 0.06, footRx: -0.06,
  };
  const lunge = (amt = 1) => {
    o.legLx = -0.62 * amt; o.shinLx = 0.58 * amt; o.footLx = 0.05 * amt;
    o.legRx = 0.42 * amt; o.shinRx = 0.32 * amt; o.footRx = -0.42 * amt;
    o.legLz = 0.08; o.legRz = -0.1;
  };
  switch (sw.type) {
    case 'slash': {
      o.armRx = kf(-0.9, -2.75, 0.4);
      o.armRz = kf(-0.15, -0.55, 0.55);
      o.foreRx = kf(-0.5, -1.05, -0.12);
      o.armLx = kf(-0.15, -0.85, -0.25);
      o.armLz = kf(0.12, 0.35, 0.4);
      o.foreLx = kf(-0.3, -0.9, -0.4);
      o.torsoY = kf(0, -0.55, 0.55);
      o.torsoX = kf(0.03, -0.12, 0.3);
      o.torsoZ = kf(0, -0.08, 0.1);
      o.visZ = kf(0, -0.02, 0.08);
      o.visPosY = k > 0.28 && k < 0.55 ? -0.06 : 0;
      o.headY = kf(0, 0.25, -0.25);
      lunge(k < 0.3 ? wind * 0.5 + 0.25 : k < 0.68 ? 0.8 + strike * 0.35 : 1.1 - rec * 0.7);
      break;
    }
    case 'slash_h': {
      o.armRx = kf(-0.95, -1.45, -1.35);
      o.armRy = kf(0, -0.5, 0.55);
      o.armRz = kf(-0.2, -1.55, 1.2);
      o.foreRx = kf(-0.5, -0.95, -0.15);
      o.armLx = kf(-0.15, -0.65, -0.95); o.armLz = kf(0.12, 0.5, 0.15); o.foreLx = -0.5;
      o.torsoY = kf(0, -0.75, 0.65);
      o.torsoX = 0.08;
      o.visPosY = -0.04;
      lunge(k < 0.3 ? wind * 0.5 : 0.85);
      break;
    }
    case 'smash': {
      o.armRx = kf(-1.0, -2.95, 0.25);
      o.armRz = kf(-0.12, -0.05, -0.28);
      o.foreRx = kf(-0.5, -0.55, -0.1);
      o.armLx = kf(-0.3, -2.75, 0.25);
      o.armLz = kf(0.12, 0.05, 0.3);
      o.foreLx = kf(-0.3, -0.6, -0.12);
      o.torsoX = kf(0.03, -0.28, 0.46);
      o.headX = kf(-0.04, 0.15, -0.32);
      o.visPosY = k < 0.3 ? wind * 0.1 : k < 0.68 ? 0.1 - strike * 0.26 : -0.16 + rec * 0.2;
      lunge(k < 0.3 ? 0.35 : 1.05);
      break;
    }
    case 'thrust': {
      o.armRx = kf(-0.85, -0.35, -1.72);
      o.armRz = kf(-0.15, -0.55, 0.05);
      o.armRy = kf(0, -0.35, 0.15);
      o.foreRx = kf(-0.6, -1.75, -0.05);
      o.armLx = kf(-0.2, -0.95, -1.25); o.armLz = 0.2; o.foreLx = kf(-0.3, -1.3, -0.45);
      o.torsoY = kf(0, -0.6, 0.45);
      o.torsoX = kf(0.03, 0.02, 0.3);
      o.visZ = k > 0.3 && k < 0.72 ? 0.16 : 0.02;
      lunge(k < 0.3 ? 0.45 : 1.15);
      break;
    }
    case 'dual': {
      const first = k < 0.5;
      const kk = first ? clamp(k / 0.5, 0, 1) : clamp((k - 0.5) / 0.5, 0, 1);
      const st = kk < 0.35 ? 0 : kk < 0.75 ? ease((kk - 0.35) / 0.4) : 1 - ease((kk - 0.75) / 0.25);
      const ww = kk < 0.35 ? ease(kk / 0.35) : 0;
      if (first) {
        o.armRx = -0.9 - ww * 1.6 + st * 2.5;
        o.armRz = -0.15 - ww * 0.4 + st * 0.65; o.foreRx = -0.55 - ww * 0.5 + st * 0.3;
        o.armLx = -0.45; o.armLz = 0.3; o.foreLx = -0.8;
        o.torsoY = -ww * 0.4 + st * 0.65;
      } else {
        o.armLx = -0.9 - ww * 1.6 + st * 2.5;
        o.armLz = 0.15 + ww * 0.4 - st * 0.65; o.foreLx = -0.55 - ww * 0.5 + st * 0.3;
        o.armRx = -0.7; o.armRz = -0.3; o.foreRx = -0.7;
        o.torsoY = ww * 0.4 - st * 0.65;
      }
      o.torsoX = 0.14; o.visPosY = -0.05;
      lunge(0.6 + st * 0.25);
      break;
    }
    case 'punch': {
      const ph = (k * 2) % 1;
      const right = ph < 0.5;
      const p = Math.sin(ph * Math.PI * 2) * (right ? 1 : -1);
      const ext = Math.max(0, Math.sin(ph * Math.PI * 2));
      if (right) {
        o.armRx = -1.15 - ext * 0.55; o.foreRx = -1.35 + ext * 1.25; o.armRz = -0.15;
        o.armLx = -0.75; o.foreLx = -1.25; o.armLz = 0.25;
      } else {
        o.armLx = -1.15 - ext * 0.55; o.foreLx = -1.35 + ext * 1.25; o.armLz = 0.15;
        o.armRx = -0.75; o.foreRx = -1.25; o.armRz = -0.25;
      }
      o.torsoY = p * 0.35;
      o.torsoX = 0.16; o.visPosY = -0.05 + Math.abs(p) * 0.02;
      o.legLx = -0.35; o.shinLx = 0.4; o.footLx = -0.1; o.legRx = 0.35; o.shinRx = 0.35; o.footRx = -0.2;
      o.legLz = 0.1; o.legRz = -0.12;
      break;
    }
    case 'shoot': {
      o.armLx = -1.55; o.armLz = 0.05; o.armLy = 0.25; o.foreLx = -0.06;
      o.armRx = kf(-0.75, -0.95, -1.35);
      o.armRz = kf(-0.3, -0.45, -0.1);
      o.foreRx = kf(-0.9, -1.65, -0.2);
      o.torsoY = kf(0, -0.35, 0.18);
      o.torsoX = 0.05;
      o.headY = o.torsoY * -0.4;
      o.legLx = -0.25; o.shinLx = 0.25; o.legRx = 0.25; o.shinRx = 0.22; o.legLz = 0.14; o.legRz = -0.14;
      o.visPosY = -0.02;
      break;
    }
    case 'cast': {
      const circle = Math.sin(k * Math.PI * 2);
      o.armRx = -1.45 - Math.sin(k * Math.PI) * 0.45; o.armRz = -0.35 - circle * 0.25; o.foreRx = -0.85 + circle * 0.35;
      o.armLx = -1.35 - Math.sin(k * Math.PI) * 0.35; o.armLz = 0.35 + circle * 0.25; o.foreLx = -0.85 - circle * 0.35;
      o.torsoX = kf(0.03, -0.12, 0.12);
      o.headX = kf(-0.04, 0.12, -0.08);
      o.visPosY = Math.sin(k * Math.PI) * 0.09;
      o.legLx = -0.12; o.shinLx = 0.16; o.legRx = 0.12; o.shinRx = 0.14;
      break;
    }
    case 'spin': {
      o.visY = k * Math.PI * 2;
      o.armRx = -1.42; o.armRz = -1.25; o.foreRx = -0.1;
      o.armLx = -1.42; o.armLz = 1.25; o.foreLx = -0.1;
      o.torsoX = 0.1; o.visPosY = -0.06 + Math.sin(k * Math.PI) * 0.05;
      o.legLx = -0.2; o.shinLx = 0.35; o.legRx = 0.22; o.shinRx = 0.4; o.legLz = 0.14; o.legRz = -0.14;
      break;
    }
    case 'whip': {
      const sw1 = Math.sin(k * Math.PI * 1.7);
      o.armRx = kf(-0.9, -2.1, -0.95);
      o.armRz = -0.2 - sw1 * 0.9;
      o.foreRx = -0.55 - sw1 * 0.5;
      o.armLx = -0.45; o.armLz = 0.3; o.foreLx = -0.7;
      o.torsoY = sw1 * 0.42;
      o.torsoX = 0.08;
      lunge(0.6);
      break;
    }
    case 'shield': {
      o.armRx = kf(-0.9, -2.55, 0.35);
      o.armRz = kf(-0.2, -0.45, 0.5);
      o.foreRx = kf(-0.55, -0.95, -0.12);
      o.armLx = -1.3; o.armLz = 0.32; o.armLy = -0.4; o.foreLx = -1.3;
      o.torsoY = kf(0, -0.5, 0.45);
      o.torsoX = kf(0.03, -0.05, 0.24);
      o.visPosY = -0.05;
      lunge(k < 0.3 ? 0.5 : 0.95);
      break;
    }
    default: {
      o.armRx = kf(-0.9, -2.5, 0.3);
      o.armRz = kf(-0.15, -0.4, 0.45);
      o.foreRx = kf(-0.5, -0.9, -0.15);
      o.torsoY = kf(0, -0.45, 0.45);
      o.torsoX = kf(0.03, -0.08, 0.24);
      lunge(0.8);
    }
  }
  return o;
}
