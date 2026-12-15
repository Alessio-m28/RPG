// Arcane Realms — Système de combat : combos, attaques chargées, blocage, compétences, buffs, familles

import * as THREE from '../vendor/three.module.js';
import { getStyle, STYLES } from './CombatStyles.js';
import { clamp, lerp, angleDelta, rand } from '../core/Utils.js';

const UP = new THREE.Vector3(0, 1, 0);

export class CombatSystem {
  constructor(game) {
    this.game = game;
    this.style = getStyle((game.save.player && game.save.player.styleId) || 'longsword') || getStyle('longsword');
    this.attack = null;
    this.comboIndex = 0;
    this.comboResetT = 0;
    this.chargeT = 0;
    this.charging = false;
    this.cooldowns = {};
    this.buffs = [];
    this.delayed = [];
    this.blocking = false;
    this._errT = 0;
    this._chargeFxT = 0;
    game.events.on('styleChanged', (id) => {
      this.style = getStyle(id);
      this.attack = null; this.comboIndex = 0; this.cooldowns = {}; this.charging = false;
      if (game.player) { game.player.charging = false; game.player.blocking = false; game.player.applyStyle(id); }
    });
  }

  reset() {
    this.attack = null; this.comboIndex = 0; this.comboResetT = 0; this.chargeT = 0; this.charging = false;
    this.cooldowns = {}; this.buffs = []; this.delayed = []; this.blocking = false;
    this.style = getStyle(this.game.save.player.styleId);
    if (this.game.player) { this.game.player.charging = false; this.game.player.blocking = false; }
  }

  // ------------------------------------------------------------ BUFFS
  addBuff({ stat, value, duration, name }) {
    const game = this.game, stats = game.getStats(), p = game.player;
    const label = name || 'Renforcement';
    if (stat === 'shield') {
      p.addShield(stats.hpMax * (value || 0.2), duration || 8);
      game.ui.notify(`${label} : bouclier d'énergie`, '#7fd8ff');
    } else {
      this.buffs = this.buffs.filter(b => b.name !== label);
      this.buffs.push({ stat, value, until: game.time + duration, name: label });
      game.ui.notify(`${label} activé (${Math.round(duration)} s)`, '#ffd27a');
    }
    game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), 0xffd27a, 2.6, 0.5);
    game.audio.sfx('cast');
  }
  getBuffs() { return this.buffs; }
  hasBuff(stat) { return this.buffs.some(b => b.stat === stat); }
  getCounterMult() { const b = this.buffs.find(b => b.stat === 'counter'); return b ? b.value : 1.25; }
  getDmgBonus() { let v = 0; for (const b of this.buffs) if (b.stat === 'dmg') v += b.value; return v; }
  getCritBonus() { let v = 0; for (const b of this.buffs) if (b.stat === 'crit') v += b.value; return v; }
  getDefenseBonus() { let v = 0; for (const b of this.buffs) if (b.stat === 'def') v += b.value; return Math.min(0.75, v); }
  getSpeedMult() { let v = 1; for (const b of this.buffs) if (b.stat === 'speed') v += b.value; return v; }
  getEvadeBonus() { let v = 0; for (const b of this.buffs) if (b.stat === 'evade') v += b.value; return v; }
  getLifestealBonus() { let v = 0; for (const b of this.buffs) if (b.stat === 'lifesteal') v += b.value; return v; }

  // ------------------------------------------------------------ UPDATE
  update(dt, input) {
    const game = this.game, p = game.player;
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    for (let i = this.buffs.length - 1; i >= 0; i--) if (game.time >= this.buffs[i].until) this.buffs.splice(i, 1);
    for (let i = this.delayed.length - 1; i >= 0; i--) {
      const d = this.delayed[i]; d.t -= dt;
      if (d.t <= 0) { this.delayed.splice(i, 1); try { d.fn(); } catch (e) { console.error(e); } }
    }
    this._errT = Math.max(0, this._errT - dt);
    if (!p.alive) {
      this.attack = null; this.blocking = false; p.blocking = false; p.aiming = false;
      if (this.charging) { this.charging = false; p.setCharging(false); }
      return;
    }
    if (!input || !input.gameplayEnabled) {
      if (this.blocking) { this.blocking = false; p.blocking = false; }
      p.aiming = false;
      if (this.charging) { this.charging = false; p.setCharging(false); this.chargeT = 0; }
      return;
    }
    const style = this.style;

    // --- attaque en cours
    if (this.attack) {
      const a = this.attack;
      a.timer += dt;
      if (!a.hitDone && a.timer >= a.hitTime) { a.hitDone = true; this._resolveHit(a); }
      if (a.timer >= a.total) this._endAttack();
    } else if (this.comboResetT > 0) {
      this.comboResetT -= dt;
      if (this.comboResetT <= 0) this.comboIndex = 0;
    }

    // --- blocage / visée
    if (style.type === 'melee') {
      const wantBlock = input.mouse.right && !this.attack && !p.dash && !p.hasStun;
      if (wantBlock && !this.blocking) { this.blocking = true; p.blocking = true; p.blockStart = game.time; }
      else if (!wantBlock && this.blocking) { this.blocking = false; p.blocking = false; }
      p.aiming = false;
    } else {
      if (this.blocking) { this.blocking = false; p.blocking = false; }
      p.aiming = !!input.mouse.right;
    }

    // --- charge de l'attaque lourde
    const held = input.mouse.left && !this.attack && !this.blocking && !p.dash && !p.hasStun;
    if (held) {
      this.chargeT += dt;
      if (this.chargeT > 0.38) {
        if (!this.charging) { this.charging = true; p.setCharging(true); game.audio.sfx('cast'); }
        if (this.charging) {
          this._chargeFxT -= dt;
          if (this._chargeFxT <= 0) {
            this._chargeFxT = 0.07;
            const hp = new THREE.Vector3(p.position.x, p.position.y + 1.1, p.position.z).addScaledVector(p.forward(), 0.5);
            game.fx.particles.spawn({ pos: hp, color: style.color, count: 2, speed: 0.6, life: 0.4, size: 0.22, gravity: 1.2, up: 1.2, hemisphere: true });
          }
        }
      }
    } else {
      if (this.charging) {
        // relâchement → attaque chargée
        const power = 1.55 + clamp(this.chargeT, 0.4, 1.6) * 0.85;
        this.charging = false; p.setCharging(false);
        this.chargeT = 0;
        this.startHeavy(power, true);
      }
      this.chargeT = 0;
    }

    // --- attaque légère
    if (input.mouse.leftPressed && !p.blocking && !p.hasStun) {
      if (!this.attack && !p.dash) {
        this._startAttack({ index: this.comboIndex });
      } else if (this.attack && this.attack.timer > this.attack.hitTime * 0.5) {
        this.attack.queued = true;
      }
    }
    // --- attaque lourde immédiate (touche dédiée)
    if (input.wasPressed('heavy') && !this.attack && !p.dash && !this.charging) {
      this.startHeavy(1.45, false);
    }

    // --- compétences
    const canSkill = !this.attack && !p.dash && !p.hasStun;
    if (canSkill) {
      for (let i = 0; i < 4; i++) if (input.wasPressed('skill' + (i + 1))) this.castSkill(i);
      if (input.wasPressed('familyActive')) this.castFamilyActive();
      if (input.wasPressed('styleUlt')) this.castStyleUlt();
      if (input.wasPressed('ultimate')) this.castUltimateR();
    }
  }

  // ------------------------------------------------------------ ATTAQUES DE BASE
  startHeavy(chargePower = 1.5, charged = false) {
    const game = this.game, p = game.player, style = this.style;
    if (this.attack || p.dash || p.hasStun || !p.alive) return;
    if (p.sp < 6) { this._warn('Endurance insuffisante'); return; }
    game.audio.sfx('swing');
    game.fx.burst(new THREE.Vector3(p.position.x, p.position.y + 1.2, p.position.z), style.color, { count: charged ? 14 : 6, speed: 3, life: 0.35 });
    if (charged) game.shake(0.18);
    this._startAttack({ index: 0, heavy: true, chargePower, charged });
    this.attack.queued = false;
  }

  _startAttack(opts) {
    const game = this.game, p = game.player, style = this.style;
    const comboLen = style.combo.length;
    const index = (opts.index || 0) % comboLen;
    const mult = opts.heavy ? (opts.chargePower || 1.55) * 0.95 : style.combo[index];
    const speedFactor = style.speed * (opts.heavy ? 0.72 : 1);
    const total = clamp(0.46 / speedFactor, 0.15, 0.95) * (opts.heavy ? 1.45 : 1);
    const hitTime = total * (opts.heavy ? 0.5 : 0.4);
    this.attack = {
      index, heavy: !!opts.heavy, charged: !!opts.charged, mult, total, hitTime, timer: 0, hitDone: false, queued: false,
      range: style.range * (opts.heavy ? 1.3 : 1),
      arc: (style.arc || 1.8) * (opts.heavy ? 1.35 : 1),
      swing: style.type === 'ranged' ? style.swing : style.swing,
      chargePower: opts.chargePower || 1,
    };
    p.lockMove = Math.max(p.lockMove, total * 0.6);
    p.playSwing(this.attack.swing, Math.min(total * 0.95, 0.62), opts.heavy ? 'heavy' : 'attack');
    const cost = style.staminaCost * (opts.heavy ? 1.55 : 1);
    p.sp = Math.max(0, p.sp - cost);
    p.spRegenDelay = 0.75;
    game.enemies.notifyPlayerAttack(p.position);
  }

  _endAttack() {
    const a = this.attack;
    this.attack = null;
    const len = this.style.combo.length;
    if (a.queued) {
      this.comboIndex = (a.index + 1) % len;
      this._startAttack({ index: this.comboIndex });
    } else {
      this.comboIndex = (a.index + 1) % len;
      this.comboResetT = 0.9;
    }
  }

  _aimDir(origin, facing) {
    const p = this.game.player;
    const dir = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
    // aide à la visée vers l'ennemi le plus proche dans un cône
    let best = null, bestAng = 0.5;
    for (const e of this.game.enemies.enemies) {
      if (!e.alive) continue;
      const dx = e.position.x - p.position.x, dz = e.position.z - p.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 32 || d < 1) continue;
      const ang = Math.abs(angleDelta(facing, Math.atan2(dx, dz)));
      if (ang < bestAng) { bestAng = ang; best = e; }
    }
    if (best) {
      const tx = best.position.x - origin.x, tz = best.position.z - origin.z;
      const ty = (best.position.y + 1.2) - origin.y;
      const d = Math.hypot(tx, tz) || 1;
      dir.set(tx / d, clamp(ty / Math.max(d, 4), -0.25, 0.35), tz / d).normalize();
    }
    return dir;
  }

  _resolveHit(a) {
    const game = this.game, p = game.player, style = this.style, stats = game.getStats();
    const facing = p.facing;
    const dir = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
    const origin = new THREE.Vector3(p.position.x, p.position.y + 1.3, p.position.z);
    const dmgBonus = this.getDmgBonus();
    const critChance = stats.critChance + this.getCritBonus();
    const lifesteal = this.getLifestealBonus();
    const base = stats.atk * a.mult * (1 + dmgBonus);

    if (style.type === 'ranged' && style.projectile) {
      const proj = style.projectile;
      const aimDir = this._aimDir(origin, facing);
      const count = (proj.count || 1) + (a.heavy ? 1 : 0);
      const spread = (proj.spread || 0) + (count > 1 && !proj.spread ? 0.25 : 0);
      for (let i = 0; i < count; i++) {
        const ang = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
        const d = aimDir.clone().applyAxisAngle(UP, ang).normalize();
        const dmg = base * (proj.dmgMult || 1) * (a.heavy ? 1.25 : 1);
        game.fx.spawnProjectile({
          owner: 'player', origin: origin.clone().addScaledVector(d, 0.9), dir: d,
          speed: (proj.speed || 30) * (a.heavy ? 1.25 : 1), damage: dmg,
          radius: proj.size || 0.25, range: 25 + (proj.speed || 30) * (proj.life || 1.5),
          color: proj.color || style.color, pierce: a.heavy ? (proj.pierce || 1) + 1 : (proj.pierce || 1),
          element: proj.element, style: style.id, knockback: a.heavy ? 2.2 : 0.6,
          critChance, lifesteal, hitDir: d, size: proj.size,
        });
      }
      game.audio.sfx('arrow');
      game.fx.burst(origin.clone().addScaledVector(aimDir, 0.9), style.color, { count: 5, speed: 2.5, life: 0.25 });
      return;
    }

    // mêlée : cône devant le joueur
    const hits = [];
    for (const e of [...game.enemies.enemies]) {
      if (!e.alive) continue;
      const dx = e.position.x - p.position.x, dz = e.position.z - p.position.z;
      const d = Math.hypot(dx, dz);
      if (d > a.range + e.radius) continue;
      const diff = Math.abs(angleDelta(facing, Math.atan2(dx, dz)));
      if (diff > a.arc / 2 && d > 1.7) continue;
      if (Math.abs(e.position.y - p.position.y) > 4.5 + e.scale) continue;
      hits.push(e);
    }
    for (const e of hits) {
      game.enemies.damageEnemy(e, base, {
        style: style.id, element: (style.passive && style.passive.element) || undefined,
        knockback: a.heavy ? 3.2 : 0.7, critChance, lifesteal,
        hitDir: dir, ignoreCombo: false,
      });
      if (style.passive && style.passive.healOnHit) p.heal(stats.hpMax * style.passive.healOnHit, true);
    }
    game.fx.slashEffect(new THREE.Vector3(p.position.x, p.position.y, p.position.z), facing, style.color, {
      outer: Math.max(2.2, a.range * 0.86), arc: Math.min(Math.PI * 2, Math.max(1.4, a.arc)),
      height: 1.1, life: a.heavy ? 0.32 : 0.24, tilt: style.swing === 'thrust' ? 0 : (style.swing === 'smash' ? 0 : 0.35 * Math.sin(a.index * 2.1 + 1)),
    });
    if (a.heavy) {
      game.fx.ring(new THREE.Vector3(p.position.x, p.position.y, p.position.z), style.color, a.range, 0.35, { y: p.position.y });
      game.shake(0.22);
    }
    game.audio.sfx(hits.length ? 'hit' : 'swing');
    game.progression.addStyleXP(style.id, 2 + (a.heavy ? 2 : 0));
  }

  _warn(msg) {
    if (this._errT > 0) return;
    this._errT = 1.1;
    this.game.ui.notify(msg, 'warn');
    this.game.audio.sfx('error');
  }

  // ------------------------------------------------------------ COMPÉTENCES DE STYLE
  skillUnlocked(i) {
    const skill = this.style.skills[i];
    if (!skill) return false;
    return this.game.getStats().styleLevel >= skill.lvl;
  }

  castSkill(i) {
    const skill = this.style.skills[i];
    if (!skill) return;
    this._castEntry(skill, 'skill' + i, false);
  }
  castStyleUlt() {
    this._castEntry(this.style.ult, 'styleUlt', true);
  }

  _castEntry(entry, key, isUlt) {
    const game = this.game, p = game.player, style = this.style, stats = game.getStats();
    if (!entry) return false;
    if (entry.lvl && stats.styleLevel < entry.lvl) {
      this._warn(`Technique débloquée au niveau ${entry.lvl} de maîtrise (${style.name})`);
      return false;
    }
    if ((this.cooldowns[key] || 0) > 0) return false;
    if (!p.alive || p.dash || p.hasStun) return false;
    if (this.attack && !isUlt) return false;
    const cost = entry.cost || {};
    const manaCost = Math.round((cost.mana || 0) * (1 - stats.manaCostReduction));
    if (cost.stamina && p.sp < cost.stamina) { this._warn('Endurance insuffisante'); return false; }
    if (manaCost && p.mp < manaCost) { this._warn('Mana insuffisant'); return false; }
    p.sp = Math.max(0, p.sp - (cost.stamina || 0)); p.spRegenDelay = 1.0;
    p.mp = Math.max(0, p.mp - manaCost);
    this.cooldowns[key] = entry.cd || 5;
    p.lockMove = Math.max(p.lockMove, isUlt ? 0.35 : 0.2);
    p.playSwing(style.type === 'ranged' && (entry.type === 'projectile' || entry.type === 'beam') ? style.swing : (['buff', 'heal'].includes(entry.type) ? 'cast' : style.swing), isUlt ? 0.6 : 0.42, isUlt ? 'ult' : 'skill');
    const magicStyle = ['grimoire', 'staff'].includes(style.id);
    const power = magicStyle ? Math.max(stats.atk, stats.magicPower) : stats.atk;
    if (isUlt) {
      game.shake(0.3);
      game.ui.notify(`Ultime : ${entry.name} !`, '#ffd27a');
      game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), style.color, 4, 0.6);
      game.audio.sfx('boss_roar');
    } else {
      game.audio.sfx('cast');
    }
    this._executeEffect(entry.type, entry.params || {}, { power, color: style.color, isUlt, style: style.id, magicStyle, source: 'skill' });
    game.progression.addStyleXP(style.id, isUlt ? 16 : 5);
    game.events.emit('skillUsed', { key, name: entry.name });
    return true;
  }

  // ------------------------------------------------------------ FAMILLE
  castFamilyActive() {
    const fam = this.game.roll.getCurrentFamily();
    if (!fam) { this._warn('Aucune famille équipée — ouvrez le menu Roll (B).'); return; }
    this._castFamilyEntry(fam.active, 'familyActive', fam, false);
  }
  castUltimateR() {
    const fam = this.game.roll.getCurrentFamily();
    if (fam) this._castFamilyEntry(fam.ultimate, 'ultimate', fam, true);
    else this.castStyleUlt();
  }
  _castFamilyEntry(entry, key, fam, isUlt) {
    const game = this.game, p = game.player, stats = game.getStats();
    if (!entry) return;
    if ((this.cooldowns[key] || 0) > 0) return;
    if (!p.alive || p.dash || p.hasStun) return;
    this.cooldowns[key] = entry.cd || (isUlt ? 40 : 22);
    p.lockMove = Math.max(p.lockMove, isUlt ? 0.35 : 0.2);
    p.playSwing('cast', isUlt ? 0.65 : 0.42, isUlt ? 'ult' : 'skill');
    const color = fam.color || 0xffd27a;
    const power = Math.max(stats.atk, stats.magicPower);
    if (isUlt) {
      game.ui.notify(`Ultime familial : ${entry.name} !`, '#ffd27a');
      game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), color, 5, 0.75);
      game.fx.burst(p.headPos(), color, { count: 30, speed: 6, life: 0.8 });
      game.shake(0.35); game.audio.sfx('boss_roar');
    } else {
      game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), color, 3, 0.55);
      game.ui.notify(`${fam.name} : ${entry.name}`, '#' + (color >>> 0).toString(16).padStart(6, '0'));
      game.audio.sfx('cast');
    }
    this._executeEffect(entry.type, entry.params || {}, { power, color, isUlt, style: this.style.id, family: fam });
    game.events.emit('familySkillUsed', { key, family: fam.id, name: entry.name });
  }

  // ------------------------------------------------------------ EXÉCUTEUR D'EFFETS (compétences, ultimes, familles)
  _executeEffect(type, params, ctx = {}) {
    const game = this.game, p = game.player, stats = game.getStats(), style = this.style;
    const power = ctx.power ?? stats.atk;
    const color = params.color ?? ctx.color ?? style.color;
    const facing = p.facing;
    const dir = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
    const origin = new THREE.Vector3(p.position.x, p.position.y + 1.25, p.position.z);
    const dmgBonus = this.getDmgBonus();
    const critChance = stats.critChance + this.getCritBonus();
    const lifesteal = (params.lifesteal || 0) + this.getLifestealBonus();
    const styleId = ctx.style || style.id;
    const P = (m) => power * (m || 1) * (1 + dmgBonus);

    switch (type) {
      case 'dash_slash': {
        const dist = params.dist || 8, radius = params.radius || 2.4, hits = params.hits || 1;
        const hitSet = new Set();
        const dmg = P(params.dmgMult || 2);
        p.startDash(dir, dist, 0.22, { invuln: 0.28, faceDir: true });
        game.fx.burst(origin, color, { count: 16, speed: 5, life: 0.4 });
        for (let h = 0; h < hits; h++) {
          this.delayed.push({
            t: h * 0.14, fn: () => {
              const run = (pp, dd, dist2) => {
                const from = pp.clone();
                const to = from.clone().addScaledVector(dd, dist2);
                game.fx.beamBetween(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3(to.x, to.y, to.z), color, 1.6, 0.28, { opacity: 0.9 });
                game.fx.slashEffect(from, Math.atan2(dd.x, dd.z), color, { outer: radius, arc: 2.2, life: 0.3 });
                this._lineDamage(from, dd, dist2, radius, dmg, { style: styleId, element: params.element, knockback: 1.6, critChance, lifesteal });
              };
              run(origin.clone(), dir.clone(), dist);
              if (h > 0) {
                // tranches secondaires croisées
                const d2 = dir.clone().applyAxisAngle(UP, (h % 2 ? 1 : -1) * 0.5);
                run(origin.clone(), d2, dist * 0.8);
              }
              game.audio.sfx('swing');
            }
          });
        }
        game.shake(0.18);
        break;
      }
      case 'aoe': {
        const radius = params.radius || 4;
        const hits = params.hits || 1;
        const dmg = P(params.dmgMult || 2) / hits;
        const center = new THREE.Vector3(p.position.x, p.position.y, p.position.z);
        for (let h = 0; h < hits; h++) {
          this.delayed.push({
            t: h * 0.17, fn: () => {
              const c = new THREE.Vector3(p.position.x, p.position.y, p.position.z);
              game.fx.explosion(c, radius, color, {
                damage: dmg, owner: 'none', particles: ctx.isUlt ? 36 : 24, knockback: params.knockback, stun: params.stun,
                element: params.element, style: styleId, lifesteal: lifesteal, critChance, ignoreCombo: false,
              });
              game.enemies.damageArea(c, radius, dmg, {
                element: params.element, style: styleId, knockback: params.knockback, stun: params.stun, slow: params.slow,
                lifesteal, critChance, isSpell: ctx.magicStyle,
              });
              if (params.stun) { /* stun déjà appliqué via damageArea */ }
              game.fx.slashEffect(c, facing, color, { outer: radius * 0.95, arc: Math.PI * 2, life: 0.28, tilt: 0.2 });
              game.audio.sfx('explode');
            }
          });
        }
        game.fx.magicCircle(center, color, radius, 0.5, { y: p.position.y + 0.05 });
        game.shake(ctx.isUlt ? 0.4 : 0.22);
        break;
      }
      case 'projectile': {
        const count = params.count || 1, spread = params.spread || 0;
        const speed = params.speed || 30, mult = params.dmgMult || 1.5;
        const pierce = params.pierce || 1, radius = params.radius || 0.35;
        for (let i = 0; i < count; i++) {
          const ang = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
          const d = dir.clone().applyAxisAngle(UP, ang).normalize();
          const launch = () => {
            game.fx.spawnProjectile({
              owner: 'player', origin: origin.clone().addScaledVector(d, 0.9), dir: d, speed, damage: P(mult),
              radius, range: 18 + speed * 1.6, color, pierce, explodeRadius: params.explodeRadius || 0,
              element: params.element, style: styleId, isSpell: !!ctx.magicStyle, knockback: 1.2, critChance, lifesteal,
              size: radius,
            });
            game.fx.burst(origin.clone().addScaledVector(d, 0.9), color, { count: 4, speed: 2, life: 0.25 });
          };
          if (params.delay) this.delayed.push({ t: params.delay * i, fn: launch });
          else launch();
        }
        game.audio.sfx(styleId === 'bow' || styleId === 'crossbow' || styleId === 'pistols' ? 'arrow' : 'fire');
        break;
      }
      case 'buff': {
        this.addBuff(params);
        break;
      }
      case 'heal': {
        const hp = stats.hpMax * (params.healPercent || 0.2);
        p.heal(hp, false);
        if (params.shieldPercent) p.addShield(stats.hpMax * params.shieldPercent, 9);
        if (params.staminaPercent) p.sp = Math.min(stats.spMax, p.sp + stats.spMax * params.staminaPercent);
        if (params.manaPercent) p.restoreMana(stats.mpMax * params.manaPercent);
        game.fx.heal(p.headPos(), 0x7dffb0);
        game.audio.sfx('heal');
        break;
      }
      case 'beam': {
        const length = params.length || 12, width = params.width || 2, dmg = P(params.dmgMult || 3);
        game.fx.beamAttack(origin, dir, length, width, color, {
          damage: dmg, element: params.element, stun: params.stun, style: styleId, knockback: 2, critChance, lifesteal, isSpell: ctx.magicStyle,
        });
        game.audio.sfx('lightning');
        game.shake(0.15);
        break;
      }
      case 'dash': {
        let dist = params.dist || 7;
        let target = null;
        if (params.behind) {
          target = game.enemies.nearestEnemy(p.position, dist + 5);
          if (target) {
            const ef = new THREE.Vector3(Math.sin(target.model.rotation.y), 0, Math.cos(target.model.rotation.y));
            const tx = target.position.x + ef.x * (target.radius + 1.3), tz = target.position.z + ef.z * (target.radius + 1.3);
            const old = p.position.clone();
            p.position.x = tx; p.position.z = tz;
            p.position.y = game.world.getHeight(tx, tz);
            p.face(Math.atan2(target.position.x - tx, target.position.z - tz), true);
            p.invulnerableUntil = Math.max(p.invulnerableUntil, game.time + (params.invuln || 0.35));
            game.fx.burst(old.clone().setY(old.y + 1), color, { count: 16, speed: 4, life: 0.4 });
            game.fx.burst(p.headPos(), color, { count: 12, speed: 4, life: 0.4 });
            game.audio.sfx('dodge');
            return;
          }
        }
        p.startDash(dir, dist, 0.2, { invuln: params.invuln || 0.28, faceDir: true });
        game.fx.burst(origin, color, { count: 14, speed: 5, life: 0.4 });
        game.audio.sfx('dodge');
        break;
      }
      case 'pull': {
        const radius = params.radius || 6, dmg = P(params.dmgMult || 1.5);
        const rad = Math.PI;
        for (const e of [...game.enemies.enemies]) {
          if (!e.alive) continue;
          const dx = p.position.x - e.position.x, dz = p.position.z - e.position.z;
          const d = Math.hypot(dx, dz);
          if (d > radius + e.radius) continue;
          game.enemies.damageEnemy(e, dmg, { style: styleId, knockback: 0, stun: params.stun || 0.8, critChance, lifesteal });
          if (e.alive && !e.bossDef) {
            const k = Math.min(0.6, 2.6 / Math.max(1, d));
            e.position.x += dx * k; e.position.z += dz * k;
          }
        }
        game.fx.ring(new THREE.Vector3(p.position.x, p.position.y, p.position.z), color, radius, 0.45, { y: p.position.y });
        game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), color, radius, 0.5);
        game.audio.sfx('wind');
        break;
      }
      default: break;
    }
  }

  _lineDamage(from, dir, length, radius, damage, opts = {}) {
    const game = this.game;
    const ad = new THREE.Vector3(dir.x, 0, dir.z);
    if (ad.lengthSq() < 0.0001) return;
    ad.normalize();
    for (const e of [...game.enemies.enemies]) {
      if (!e.alive) continue;
      const ap = new THREE.Vector3(e.position.x - from.x, 0, e.position.z - from.z);
      const t = clamp(ap.x * ad.x + ap.z * ad.z, 0, length);
      const cx = from.x + ad.x * t, cz = from.z + ad.z * t;
      if (Math.hypot(e.position.x - cx, e.position.z - cz) <= radius + e.radius) {
        game.enemies.damageEnemy(e, damage, opts);
      }
    }
  }

  // helper utilisé par le HUD
  getCooldown(key) { return Math.max(0, this.cooldowns[key] || 0); }
}
