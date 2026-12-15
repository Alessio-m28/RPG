// Arcane Realms — Système de magie : 12 éléments, 48 sorts, combos élémentaires, ciblage

import * as THREE from '../vendor/three.module.js';
import { ELEMENTS, ELEMENT_IDS } from './Elements.js';
import { clamp, rand } from '../core/Utils.js';

const UP = new THREE.Vector3(0, 1, 0);
const ELEM_SFX = { fire: 'fire', water: 'ice', ice: 'ice', lightning: 'lightning', wind: 'wind', earth: 'earth', light: 'holy', dark: 'dark', nature: 'heal', blood: 'dark', arcane: 'cast', gravity: 'cast' };

export class MagicSystem {
  constructor(game) {
    this.game = game;
    this.cooldowns = {};
    this.delayed = [];
    this._errT = 0;
  }

  reset() { this.cooldowns = {}; this.delayed = []; }

  findSpell(spellId) {
    for (const el of ELEMENT_IDS) {
      const sp = ELEMENTS[el].spells.find(s => s.id === spellId);
      if (sp) return { element: el, spell: sp };
    }
    return null;
  }

  equippedSpells() {
    const slots = this.game.save.progression.spellSlots || [];
    return slots.map(id => (id ? this.findSpell(id) : null));
  }

  update(dt, input) {
    for (const k of Object.keys(this.cooldowns)) if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    this._errT = Math.max(0, this._errT - dt);
    for (let i = this.delayed.length - 1; i >= 0; i--) {
      const d = this.delayed[i]; d.t -= dt;
      if (d.t <= 0) { this.delayed.splice(i, 1); try { d.fn(); } catch (e) { console.error(e); } }
    }
    const p = this.game.player;
    if (!input || !input.gameplayEnabled || !p.alive) return;
    const combat = this.game.combat;
    if (combat && (combat.attack || p.dash || p.hasStun)) return;
    for (let i = 0; i < 4; i++) {
      if (input.wasPressed('spell' + (i + 1))) this.castSlot(i);
    }
    // F : interaction secondaire = lance le premier sort équipé (si pas d'interaction)
    if (input.wasPressed('secondary')) {
      // géré par Game pour les interactions ; ici on ne fait rien pour éviter les doubles usages
    }
  }

  castSlot(i) {
    const entry = this.equippedSpells()[i];
    if (!entry) { this._warn('Aucun sort équipé sur cet emplacement (menu Magie).'); return false; }
    return this.castSpell(entry.spell.id);
  }

  _warn(msg) {
    if (this._errT > 0) return;
    this._errT = 1.1;
    this.game.ui.notify(msg, 'warn');
    this.game.audio.sfx('error');
  }

  // Point visé par la caméra, ramené au sol
  aimPoint(maxDist = 22) {
    const game = this.game, camera = game.camera, p = game.player;
    const origin = camera.position.clone();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    let hit = null;
    const step = 1.0;
    for (let d = 2; d <= maxDist; d += step) {
      const pt = origin.clone().addScaledVector(dir, d);
      const gy = game.world.getHeight(pt.x, pt.z);
      if (pt.y <= gy + 0.25) { hit = new THREE.Vector3(pt.x, gy, pt.z); break; }
    }
    if (!hit) {
      const pt = origin.clone().addScaledVector(dir, maxDist);
      hit = new THREE.Vector3(pt.x, Math.max(game.world.getHeight(pt.x, pt.z), pt.y), pt.z);
    }
    // ne pas viser derrière le joueur
    const toHit = new THREE.Vector3(hit.x - p.position.x, 0, hit.z - p.position.z);
    if (toHit.length() < 1.5) {
      const f = p.forward();
      hit.set(p.position.x + f.x * 4, 0, p.position.z + f.z * 4);
      hit.y = game.world.getHeight(hit.x, hit.z);
    }
    return hit;
  }

  castSpell(spellId) {
    const game = this.game, p = game.player, stats = game.getStats();
    const found = this.findSpell(spellId);
    if (!found) return false;
    const { element, spell } = found;
    if (!game.save.progression.learned[spellId]) { this._warn('Sort non appris (menu Magie).'); return false; }
    if ((this.cooldowns[spellId] || 0) > 0) return false;
    if (!p.alive || p.dash || p.hasStun) return false;
    const manaCost = Math.round(spell.mana * (1 - stats.manaCostReduction));
    if (p.mp < manaCost) { this._warn('Mana insuffisant'); return false; }
    p.mp -= manaCost;
    this.cooldowns[spellId] = spell.cd;

    const elDef = ELEMENTS[element];
    const params = spell.params || {};
    const color = params.color || elDef.color;
    const target = this.aimPoint(spell.tier >= 3 ? 26 : 22);
    const origin = new THREE.Vector3(p.position.x, p.position.y + 1.3, p.position.z);
    const flatDir = new THREE.Vector3(target.x - p.position.x, 0, target.z - p.position.z);
    if (flatDir.lengthSq() < 0.01) flatDir.copy(p.forward());
    flatDir.normalize();
    p.face(Math.atan2(flatDir.x, flatDir.z), true);

    const elemMult = 1 + (stats.elemBonus[element] || 0) + (stats.elemMastery[element] - 1) * 0.05 + stats.spellBonus;
    const rawPower = stats.magicPower * elemMult;
    const dmg = rawPower * (params.dmgMult || 1);
    const critChance = stats.critChance;

    // animation & coût visuel
    p.playSwing('cast', spell.tier >= 3 ? 0.6 : 0.36, spell.tier >= 3 ? 'ult' : 'cast');
    p.lockMove = Math.max(p.lockMove, spell.tier >= 3 ? 0.35 : 0.16);
    game.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), color, spell.tier >= 3 ? 3.6 : 2.0, 0.45);
    game.fx.burst(origin.clone().addScaledVector(flatDir, 0.6), color, { count: spell.tier >= 3 ? 22 : 8, speed: 3, life: 0.4 });
    if (spell.tier >= 3) { game.shake(0.3); game.ui.notify(`Sort ultime : ${spell.name} !`, elDef.css); }
    game.audio.sfx(ELEM_SFX[element] || 'cast');

    const commonHit = { element, style: stats.style.id, critChance, lifesteal: stats.lifesteal, isSpell: true };
    const t = target;

    switch (spell.type) {
      case 'projectile': {
        const dir = new THREE.Vector3(t.x - origin.x, (t.y + 0.4) - origin.y, t.z - origin.z).normalize();
        game.fx.spawnProjectile({
          owner: 'player', origin: origin.clone().addScaledVector(flatDir, 0.8), dir,
          speed: params.speed || 28, damage: dmg, radius: params.radius || 0.45,
          range: 55, color, pierce: params.pierce || 1, explodeRadius: params.explodeRadius || 0,
          element, status: params.status || null, style: stats.style.id, isSpell: true,
          critChance, lifesteal: stats.lifesteal, size: params.radius || 0.45, knockback: 1.4,
        });
        break;
      }
      case 'multi': {
        const count = params.count || 3, spread = params.spread || 0.6;
        const baseDir = new THREE.Vector3(t.x - origin.x, (t.y + 0.5) - origin.y, t.z - origin.z).normalize();
        for (let i = 0; i < count; i++) {
          const ang = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
          const d = baseDir.clone().applyAxisAngle(UP, ang);
          game.fx.spawnProjectile({
            owner: 'player', origin: origin.clone().addScaledVector(flatDir, 0.8), dir: d,
            speed: params.speed || 30, damage: dmg, radius: params.radius || 0.4, range: 50, color,
            pierce: params.pierce || 1, element, status: params.status || null, style: stats.style.id,
            isSpell: true, critChance, lifesteal: stats.lifesteal, size: params.radius || 0.4, knockback: 1,
          });
        }
        break;
      }
      case 'aoe': {
        const center = params.target === 'self' ? new THREE.Vector3(p.position.x, p.position.y, p.position.z) : new THREE.Vector3(t.x, game.world.getHeight(t.x, t.z) + 0.1, t.z);
        const radius = params.radius || 4.5;
        game.fx.magicCircle(center, color, radius, 0.5);
        game.fx.explosion(center, radius, color, { damage: 0, owner: 'none', particles: spell.tier >= 3 ? 44 : 26 });
        game.enemies.damageArea(center, radius, dmg, Object.assign({}, commonHit, {
          element, knockback: params.knockback || 2, stun: params.stun || 0, slow: params.slow || 0,
          root: params.root || false, status: params.status || null, lifesteal: stats.lifesteal + (params.lifesteal || 0),
        }));
        if (params.healPercent) p.heal(stats.hpMax * params.healPercent, false);
        if (params.lifesteal) p.heal(dmg * 0.5, true);
        game.audio.sfx('explode');
        game.shake(spell.tier >= 3 ? 0.55 : 0.25);
        break;
      }
      case 'strike': {
        const count = params.count || 1;
        const radius = params.radius || 2.5;
        const perDmg = dmg / Math.max(1, count * 0.8);
        for (let i = 0; i < count; i++) {
          this.delayed.push({
            t: i * 0.16, fn: () => {
              let px = t.x, pz = t.z;
              if (i > 0) {
                const a = Math.random() * Math.PI * 2, r = rand(1.5, Math.max(2, radius * 0.85));
                px += Math.cos(a) * r; pz += Math.sin(a) * r;
              }
              const gy = game.world.getHeight(px, pz);
              const pos = new THREE.Vector3(px, gy, pz);
              game.fx.strikeLightning(pos, color, { radius });
              game.enemies.damageArea(pos, radius, perDmg, Object.assign({}, commonHit, {
                element, stun: params.stun || 0, knockback: 0.6, ignoreCombo: i > 0,
              }));
              game.audio.sfx('lightning');
              if (i === 0) game.shake(spell.tier >= 3 ? 0.45 : 0.2);
            }
          });
        }
        break;
      }
      case 'zone': {
        const duration = params.duration || 5;
        const tick = params.tickInterval || 0.6;
        const perTick = rawPower * (params.dmgMult || 0.6);
        game.fx.spawnZone({
          pos: new THREE.Vector3(t.x, t.y, t.z), radius: params.radius || 4, duration, tickInterval: tick, damage: perTick,
          color, element, status: params.status || null, slow: params.slow || 0, root: !!params.root,
          owner: 'player', isSpell: true, style: stats.style.id, lifesteal: params.lifesteal || 0,
        });
        game.fx.magicCircle(new THREE.Vector3(t.x, t.y, t.z), color, params.radius || 4, 0.6);
        break;
      }
      case 'beam': {
        const length = params.length || 16, width = params.width || 1.8;
        game.fx.beamAttack(new THREE.Vector3(origin.x, origin.y, origin.z), flatDir, length, width, color, {
          damage: dmg, element, stun: params.stun || 0, style: stats.style.id, knockback: 2, critChance, lifesteal: stats.lifesteal, isSpell: true,
        });
        game.audio.sfx('lightning');
        game.shake(0.22);
        break;
      }
      case 'heal': {
        p.heal(stats.hpMax * (params.healPercent || 0.3), false);
        if (params.shieldPercent) p.addShield(stats.hpMax * params.shieldPercent, 10);
        game.fx.heal(p.headPos(), color);
        game.audio.sfx('heal');
        if (params.regen) {
          // régénération sur la durée
          const ticks = 5;
          for (let i = 1; i <= ticks; i++) {
            this.delayed.push({ t: (params.regen * i) / ticks, fn: () => { if (p.alive) p.heal(stats.hpMax * 0.03, true); } });
          }
        }
        break;
      }
      case 'teleport': {
        const dist = params.dist || 12;
        const from = p.position.clone();
        // avancer par pas de 1m jusqu'à la distance max, en respectant le terrain
        let tx = p.position.x, tz = p.position.z;
        for (let s = 1; s <= dist; s += 1) {
          const nx = p.position.x + flatDir.x * s, nz = p.position.z + flatDir.z * s;
          if (!game.world.canWalk(nx, nz)) break;
          tx = nx; tz = nz;
        }
        const ty = game.world.getHeight(tx, tz);
        p.teleport(tx, ty, tz);
        p.invulnerableUntil = Math.max(p.invulnerableUntil, game.time + 0.4);
        game.fx.beamBetween(new THREE.Vector3(from.x, from.y + 1.2, from.z), new THREE.Vector3(tx, ty + 1.1, tz), color, 1.8, 0.35, { opacity: 0.95 });
        game.fx.strikeLightning(new THREE.Vector3(tx, ty, tz), color, { radius: params.radius || 3 });
        if (params.dmgMult) {
          game.enemies.damageArea(new THREE.Vector3(tx, ty, tz), params.radius || 3, rawPower * params.dmgMult, Object.assign({}, commonHit, { element, stun: 0.8, knockback: 2 }));
          this._lineDamageAlong(from, new THREE.Vector3(tx, ty, tz), params.radius || 3, rawPower * params.dmgMult, element);
        }
        game.audio.sfx('lightning');
        break;
      }
      case 'meteor': {
        const count = params.count || 3, radius = params.radius || 4, delay = params.delay || 1.1;
        const targets = [];
        for (let i = 0; i < count; i++) {
          let px = t.x, pz = t.z;
          if (i > 0) { const a = Math.random() * Math.PI * 2, r = rand(2, 8); px += Math.cos(a) * r; pz += Math.sin(a) * r; }
          const gy = game.world.getHeight(px, pz);
          targets.push(new THREE.Vector3(px, gy, pz));
          game.fx.magicCircle(new THREE.Vector3(px, gy, pz), color, radius, delay + i * 0.22, { fade: true });
          game.fx.ring(new THREE.Vector3(px, gy, pz), 0xffaa44, radius, delay + i * 0.22);
        }
        targets.forEach((tp, i) => {
          const tt = delay + i * 0.22;
          this.delayed.push({
            t: tt, fn: () => {
              // météore visuel : traînée lumineuse qui descend
              const start = new THREE.Vector3(tp.x - 9, tp.y + 24, tp.z - 6);
              const meteorMesh = game.fx.glowBall(0xff7a2a, 1.1);
              meteorMesh.position.copy(start);
              game.fx.scene.add(meteorMesh);
              const eff = game.fx.addEffect(meteorMesh, 0.28, (k) => {
                meteorMesh.position.lerpVectors(start, new THREE.Vector3(tp.x, tp.y + 0.4, tp.z), k);
                game.fx.particles.spawn({ pos: meteorMesh.position, color: 0xff8a3a, count: 4, speed: 1.5, life: 0.5, size: 0.55, gravity: 1 });
              }, () => { game.fx.scene.remove(meteorMesh); });
              // explosion à l'arrivée
              this.delayed.push({
                t: 0.26, fn: () => {
                  const center = new THREE.Vector3(tp.x, tp.y, tp.z);
                  game.fx.explosion(center, radius, color, { damage: 0, owner: 'none', particles: 40 });
                  game.fx.strikeLightning(center, 0xffb060, { radius: radius * 0.8 });
                  game.enemies.damageArea(center, radius, dmg, Object.assign({}, commonHit, { element, knockback: 4, stun: 1.0 }));
                  game.audio.sfx('explode');
                  game.shake(0.6);
                }
              });
            }
          });
        });
        break;
      }
      case 'orbs': {
        const count = params.count || 3, duration = params.duration || 8, speed = params.speed || 16;
        const perDmg = rawPower * (params.dmgMult || 1);
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const d = flatDir.clone().applyAxisAngle(UP, 0.9 * (i % 2 ? 1 : -1) + ang * 0.2);
          game.fx.spawnProjectile({
            owner: 'player', origin: origin.clone().add(new THREE.Vector3(Math.cos(ang) * 1.2, 0.4, Math.sin(ang) * 1.2)),
            dir: d, speed, damage: perDmg, radius: 0.5, range: speed * duration, color,
            pierce: 1, element, style: stats.style.id, isSpell: true, critChance, lifesteal: stats.lifesteal,
            homing: 4.5, size: 0.5, knockback: 1.2,
          });
        }
        break;
      }
      case 'vortex': {
        const duration = params.duration || 5, tick = params.tickInterval || 0.5;
        const perTick = rawPower * (params.dmgMult || 0.7);
        game.fx.spawnZone({
          pos: new THREE.Vector3(t.x, t.y, t.z), radius: params.radius || 5, duration, tickInterval: tick, damage: perTick,
          color, element, owner: 'player', isSpell: true, style: stats.style.id, pull: params.pull || 4,
          status: params.status || null, lifesteal: stats.lifesteal,
        });
        game.fx.magicCircle(new THREE.Vector3(t.x, t.y, t.z), color, params.radius || 5, duration, { fade: false });
        break;
      }
      default: break;
    }

    // progression élémentaire
    game.progression.addElementXP(element, 3 + spell.tier * 2);
    game.events.emit('spellCast', { spellId, element, name: spell.name });
    return true;
  }

  _lineDamageAlong(from, to, radius, damage, element) {
    const game = this.game;
    const len = Math.hypot(to.x - from.x, to.z - from.z) || 1;
    const dx = (to.x - from.x) / len, dz = (to.z - from.z) / len;
    for (const e of [...game.enemies.enemies]) {
      if (!e.alive) continue;
      const ex = e.position.x - from.x, ez = e.position.z - from.z;
      const tproj = clamp(ex * dx + ez * dz, 0, len);
      const cx = from.x + dx * tproj, cz = from.z + dz * tproj;
      if (Math.hypot(e.position.x - cx, e.position.z - cz) <= radius + e.radius) {
        game.enemies.damageEnemy(e, damage, { element, style: game.player.styleId || game.combat.style.id, isSpell: true, knockback: 1.5 });
      }
    }
  }
}
