// Arcane Realms — Gestionnaire d'ennemis : spawn, boss, donjons, dégâts, butin

import * as THREE from '../vendor/three.module.js';
import { Enemy, ENEMY_DEFS } from './Enemy.js';
import { animateEnemy } from './EnemyModels.js';
import { BOSSES, bossEnemyDef } from './Bosses.js';
import { REGIONS, ANCHORS, getRegionId, inWorldBounds } from '../world/Regions.js';
import { DUNGEONS } from '../world/Structures.js';
import { rollLoot, ITEM_RARITIES } from '../inventory/Items.js';
import { getStyle } from '../combat/CombatStyles.js';
import { clamp, rand, randInt, pick } from '../core/Utils.js';

const ELEMENT_COLORS = { fire: 0xff6a2a, water: 0x3aa0ff, ice: 0x9fe8ff, lightning: 0xffe066, wind: 0x9fe8c8, earth: 0xc9a15a, light: 0xfff0b0, dark: 0xb06bff, nature: 0x7dffb0, blood: 0xff4a5a, arcane: 0x9f8fff, gravity: 0x8a7aff, physical: 0xffffff };

const STATUS_DURATION = { burning: 4, wet: 6, slow: 3, poison: 5, bleed: 5, shock: 3, armorBreak: 5, root: 2.2 };

export class EnemyManager {
  constructor(game) {
    this.game = game;
    this.enemies = [];
    this.spawnTimer = 2.5;
    this.bossActive = null;
    this.dungeon = null;
    this.maxAmbient = 9;
    this.spawnCooldown = 0;
  }

  reset() {
    for (const e of this.enemies) {
      if (e.model) this.game.scene.remove(e.model);
    }
    this.enemies = [];
    this.bossActive = null;
    if (this.dungeon) this.dungeon = null;
    this.game.ui && this.game.ui.clearBossBar && this.game.ui.clearBossBar();
  }

  // ------------------------------------------------------------ SPAWN
  spawnEnemy(type, level, pos, opts = {}) {
    let def;
    if (opts.bossDef) def = bossEnemyDef(opts.bossDef);
    else def = ENEMY_DEFS[type];
    if (!def) return null;
    const e = new Enemy(this.game, def, level, pos, opts);
    if (opts.aggro) e.aggro = true;
    if (opts.isSummon) e.isSummon = true;
    this.enemies.push(e);
    return e;
  }

  spawnBoss(bossId, opts = {}) {
    const bossDef = BOSSES[bossId];
    if (!bossDef) return null;
    const e = this.spawnEnemy('boss', bossDef.level, opts.pos, Object.assign({ boss: true, bossId, bossDef }, opts));
    return e;
  }

  despawn(e) {
    if (!e) return;
    if (this.bossActive === e) this.bossActive = null;
    this.game.scene.remove(e.model);
    this.enemies = this.enemies.filter(x => x !== e);
    if (e.alive) e.alive = false;
  }

  // ------------------------------------------------------------ BOUCLE
  update(dt) {
    const game = this.game, player = game.player;
    if (!player) return;
    if (game.cinematic && game.cinematic.active) { this.updateCinematic(dt); return; }
    if (this.dungeon) this._updateDungeon(dt);
    else {
      this._updateBosses(dt);
      this._updateAmbient(dt);
    }
    for (const e of [...this.enemies]) {
      if (!e.alive) continue;
      if (game.cinematic && game.cinematic.active) this._idleEnemy(e, dt);
      else e.update(dt);
    }
    if (game.cinematic && game.cinematic.active) return;
    // séparation douce entre ennemis
    const n = this.enemies.length;
    for (let i = 0; i < n; i++) {
      const a = this.enemies[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < n; j++) {
        const b = this.enemies[j];
        if (!b.alive || a.bossDef || b.bossDef) continue;
        const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
        const d2 = dx * dx + dz * dz;
        const min = (a.radius + b.radius) * 0.9;
        if (d2 > 0.0001 && d2 < min * min) {
          const d = Math.sqrt(d2);
          const push = (min - d) * 0.5 / d;
          a.position.x -= dx * push; a.position.z -= dz * push;
          b.position.x += dx * push; b.position.z += dz * push;
        }
      }
    }
    // boss bar update
    if (this.bossActive && this.bossActive.alive) this.game.ui.setBossBar && this.game.ui.setBossBar(this.bossActive);
  }

  // Pendant une cinématique : les créatures restent en place et jouent leur animation de repos.
  _idleEnemy(e, dt) {
    const world = this.game.world;
    e.animT = (e.animT || 0) + dt;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
    const gy = world.getHeight(e.position.x, e.position.z);
    e.position.y = e.flying ? gy + 1.5 : gy;
    e.model.position.set(e.position.x, e.position.y, e.position.z);
    e.moveAmt = 0;
    if (e.state !== 'idle') e.state = 'idle';
    animateEnemy(e, dt, !!e.bossDef);
  }

  updateCinematic(dt) {
    for (const e of this.enemies) if (e.alive) this._idleEnemy(e, dt);
  }

  _updateAmbient(dt) {
    const game = this.game, p = game.player;
    const world = game.world;
    if (world.inDungeon) return;
    // déséloigner (despawn) les ennemis trop lointains
    for (const e of [...this.enemies]) {
      if (e.bossDef || e.isSummon || !e.alive) continue;
      const d = Math.hypot(e.position.x - p.position.x, e.position.z - p.position.z);
      if ((d > 110 && !e.aggro) || d > 180) this.despawn(e);
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = 1.4 + Math.random() * 2.0;
    const alive = this.enemies.filter(e => e.alive && !e.bossDef);
    if (alive.length >= this.maxAmbient) return;
    const regionId = world.regionId;
    const reg = REGIONS[regionId];
    if (!reg) return;
    // pas de spawn dans les zones paisibles (villages, sanctuaires)
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = rand(28, 60);
      const x = p.position.x + Math.cos(a) * r, z = p.position.z + Math.sin(a) * r;
      if (!inWorldBounds(x, z)) continue;
      if (getRegionId(x, z) !== regionId) continue;
      const h = world.getHeight(x, z);
      if (h < 0.45) continue;
      let blocked = false;
      for (const k of ['village', 'sanctuary', 'boss']) {
        const an = ANCHORS[regionId] && ANCHORS[regionId][k];
        if (an && Math.hypot(x - an.x, z - an.z) < 26) { blocked = true; break; }
      }
      if (blocked) continue;
      const type = pick(reg.enemies);
      const [lo, hi] = reg.enemyLevel;
      const lvl = randInt(lo, hi);
      const e = this.spawnEnemy(type, lvl, { x, z });
      if (e) break;
    }
  }

  _updateBosses(dt) {
    const game = this.game, p = game.player, world = game.world;
    const regionId = world.regionId;
    const bossId = REGIONS[regionId] && REGIONS[regionId].boss;
    const bossDef = BOSSES[bossId];
    const anchor = ANCHORS[regionId] && ANCHORS[regionId].boss;
    if (!bossDef || !anchor) return;
    const existing = this.enemies.find(e => e.bossDef && e.bossId === bossId && e.alive);
    const dPlayer = Math.hypot(p.position.x - anchor.x, p.position.z - anchor.z);
    if (existing) {
      const dHome = Math.hypot(existing.position.x - anchor.x, existing.position.z - anchor.z);
      if (!existing.aggro && dHome > 70) {
        this.despawn(existing);
        if (this.bossActive === existing) { this.bossActive = null; game.ui.clearBossBar && game.ui.clearBossBar(existing); }
      }
      return;
    }
    if (game.save.progression.bossDefeated.includes(bossId)) return;
    if (dPlayer < 24 && p.alive) {
      const pos = { x: anchor.x, z: anchor.z - 7 };
      const boss = this.spawnEnemy('boss', bossDef.level, pos, { boss: true, bossId, bossDef, aggro: false });
      if (!boss) return;
      this.bossActive = boss;
      world.bossIncoming = true;
      game.ui.notify(`⚠ ${bossDef.name} s'éveille !`, '#ff6a6a');
      game.audio.sfx('boss_roar');
      const gy = world.getHeight(pos.x, pos.z);
      game.fx.magicCircle(new THREE.Vector3(pos.x, gy, pos.z), bossDef.color2 || 0xb06bff, 7.5, 1.6);
      game.fx.burst(new THREE.Vector3(pos.x, gy + 1, pos.z), bossDef.color2 || 0xb06bff, { count: 30, speed: 6, life: 1 });
      game.events.emit('bossSpawned', { bossId, boss });
    }
  }

  // ------------------------------------------------------------ DONJONS
  startDungeon(id, center) {
    const def = DUNGEONS[id];
    if (!def) return;
    this.clearBossBar();
    this.dungeon = { id, def, center, wave: -1, waveTimer: 1.6, cleared: false };
    this.game.events.emit('dungeonStarted', { id });
  }

  _updateDungeon(dt) {
    const dn = this.dungeon, game = this.game;
    if (dn.cleared) return;
    if (dn.wave === -1) {
      dn.waveTimer -= dt;
      if (dn.waveTimer <= 0) { dn.wave = 0; this._spawnWave(); }
      return;
    }
    const alive = this.enemies.filter(e => e.isDungeon && e.alive);
    if (alive.length === 0) {
      if (dn.wave < dn.def.waves.length - 1) {
        dn.waveTimer -= dt;
        if (dn.waveTimer <= 0) { dn.wave += 1; this._spawnWave(); }
      } else {
        dn.cleared = true;
        this._onDungeonCleared();
      }
    }
  }

  _spawnWave() {
    const dn = this.dungeon, game = this.game;
    const types = dn.def.waves[dn.wave];
    const c = dn.center;
    const lvl = dn.def.level;
    const lastWave = dn.wave === dn.def.waves.length - 1;
    game.ui.notify(`Vague ${dn.wave + 1}/${dn.def.waves.length}${lastWave ? ' — Gardien du donjon' : ''}`, '#ff9a5a');
    game.audio.sfx('boss_roar');
    types.forEach((type, i) => {
      const a = (i / types.length) * Math.PI * 2 + dn.wave * 0.9;
      const x = c.x + Math.cos(a) * 10, z = c.z - 4 + Math.sin(a) * 10;
      let e;
      if (lastWave && i === 0) {
        e = this.spawnEnemy(type, lvl + 2, { x, z }, { isDungeon: true, aggro: true, dungeonBoss: true, hpMult: 2.6, dmgMult: 1.3, xpMult: 2.2, scaleMult: 1.5 });
        if (e) {
          e.isDungeonBoss = true;
          e.name = 'Gardien — ' + e.name;
          game.fx.magicCircle(new THREE.Vector3(x, c.y, z), 0xd85aff, 4.5, 1.2);
          game.ui.setBossBar && game.ui.setBossBar(e);
        }
      } else {
        e = this.spawnEnemy(type, lvl, { x, z }, { isDungeon: true, aggro: true });
      }
    });
    dn.waveTimer = 2.6;
  }

  _onDungeonCleared() {
    const dn = this.dungeon, game = this.game;
    game.audio.sfx('victory');
    game.events.emit('dungeonCleared', { id: dn.id });
    game.world.spawnDungeonRewardChest({ level: dn.def.level + 2, rewards: dn.def.rewards });
    game.ui.notify('Donjon terminé ! Un coffre de récompense est apparu.', '#ffd27a');
    game.ui.clearBossBar();
  }

  endDungeon() {
    for (const e of this.enemies) if (e.isDungeon && e.model) this.game.scene.remove(e.model);
    this.enemies = this.enemies.filter(e => !e.isDungeon);
    this.dungeon = null;
    this.clearBossBar();
  }

  clearBossBar() {
    if (this.game.ui && this.game.ui.clearBossBar) this.game.ui.clearBossBar();
  }

  // ------------------------------------------------------------ INTERACTION COMBAT
  notifyPlayerAttack(pos) {
    for (const e of this.enemies) {
      if (!e.alive || e.bossDef) continue;
      if (Math.hypot(e.position.x - pos.x, e.position.z - pos.z) < 6.5) e.notifyPlayerAttack();
    }
  }

  queryHit(pos, radius, excludeSet) {
    const out = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (excludeSet && excludeSet.has(e.id)) continue;
      const dx = e.position.x - pos.x, dz = e.position.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d <= radius + e.radius && Math.abs(pos.y - (e.position.y + 1.1)) <= 2.6 + e.scale * 1.4) out.push(e);
    }
    return out;
  }

  nearestEnemy(pos, maxDist, excludeSet) {
    let best = null, bd = maxDist;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (excludeSet && excludeSet.has(e.id)) continue;
      const d = Math.hypot(e.position.x - pos.x, e.position.z - pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  getAliveInRadius(pos, radius) {
    return this.enemies.filter(e => e.alive && Math.hypot(e.position.x - pos.x, e.position.z - pos.z) <= radius + e.radius);
  }

  // ------------------------------------------------------------ DÉGÂTS
  damageEnemy(enemy, amount, opts = {}) {
    if (!enemy || !enemy.alive) return 0;
    const game = this.game, p = game.player;
    if (!p) return 0;
    const stats = game.getStats();
    let dmg = Math.max(1, amount);
    let crit = false;
    const critChance = opts.critChance != null ? opts.critChance : stats.critChance;
    if (Math.random() < critChance) { crit = true; dmg *= stats.critMult; }

    // direction par rapport à l'ennemi
    let fromBehind = false;
    {
      const fx = Math.sin(enemy.model.rotation.y), fz = Math.cos(enemy.model.rotation.y);
      const tx = p.position.x - enemy.position.x, tz = p.position.z - enemy.position.z;
      const tl = Math.hypot(tx, tz) || 1;
      const dot = (tx / tl) * fx + (tz / tl) * fz;
      if (dot < -0.25) fromBehind = true;
      if (enemy.guarding && dot > 0.05 && !opts.ignoreGuard) {
        dmg *= 0.32;
        game.fx.burst(new THREE.Vector3(enemy.position.x, enemy.position.y + 1.3, enemy.position.z), 0xaaccff, { count: 6, speed: 3, life: 0.3 });
      }
    }

    // élément : faiblesse / résistance
    let weak = false, resist = false;
    if (opts.element && opts.element !== 'physical') {
      if ((enemy.def.weakness || []).includes(opts.element)) { dmg *= 1.35; weak = true; }
      if ((enemy.def.resist || []).includes(opts.element)) { dmg *= 0.7; resist = true; }
    }

    // combos élémentaires
    let comboName = null;
    if (opts.element && !opts.ignoreCombo) {
      const el = opts.element, st = enemy.status;
      if (el === 'lightning' && (st.wet || st.shock)) { comboName = 'Électrocution'; dmg *= 1.6; enemy.applyStatus('stun', 1.2); enemy.applyStatus('shock', 3); }
      else if (el === 'ice' && st.wet) { comboName = 'Gel'; dmg *= 1.35; enemy.applyStatus('frozen', 2.2); }
      else if (el === 'fire' && st.frozen) { comboName = 'Fonte'; dmg *= 1.8; delete enemy.status.frozen; enemy.applyStatus('armorBreak', 4); }
      else if (el === 'fire' && st.wet) { comboName = 'Vapeur'; dmg *= 1.4; delete enemy.status.wet; enemy.applyStatus('armorBreak', 4); }
      else if (el === 'wind' && st.burning) {
        comboName = 'Tempête de flammes'; dmg *= 1.5;
        for (const o of this.enemies) {
          if (o !== enemy && o.alive && Math.hypot(o.position.x - enemy.position.x, o.position.z - enemy.position.z) < 6.5) o.applyStatus('burning', 4);
        }
        game.fx.spawnZone({ pos: enemy.position.clone(), radius: 3.2, duration: 3, tickInterval: 0.6, damage: 3 + stats.magicPower * 0.22, color: 0xff5a1a, element: 'fire', status: 'burning', isSpell: true });
      } else if (el === 'earth' && st.burning) {
        comboName = 'Lave'; dmg *= 1.5;
        game.fx.spawnZone({ pos: enemy.position.clone(), radius: 3.2, duration: 4, tickInterval: 0.6, damage: 4 + stats.magicPower * 0.25, color: 0xff5a1a, element: 'fire', status: 'burning', isSpell: true });
      } else if (el === 'water' && st.burning) { comboName = 'Vapeur'; dmg *= 1.35; delete enemy.status.burning; enemy.applyStatus('armorBreak', 4); }
    }

    if (enemy.status.armorBreak) dmg *= 1.15;

    // styles : bonus dans le dos / magie
    if (opts.style) {
      const style = getStyle(opts.style);
      const ps = style.passive || {};
      if (ps.backstab && fromBehind) dmg *= ps.backstab;
    }
    if (opts.isSpell && stats.spellBonus) dmg *= 1 + stats.spellBonus;

    dmg = Math.max(1, Math.round(dmg));
    enemy.hp -= dmg;
    enemy.hitFlash = 1;
    enemy.lastHitByPlayer = performance.now();
    if (!enemy.aggro) enemy.aggroOn();
    if (enemy.isDungeon) enemy.aggro = true;

    // statut appliqué
    if (opts.status) enemy.applyStatus(opts.status, STATUS_DURATION[opts.status] || 4);
    if (opts.slow) enemy.applyStatus('slow', opts.slow);
    if (opts.root) enemy.applyStatus('root', opts.root);
    if (opts.stun) enemy.applyStatus('stun', opts.stun);

    // recul
    if (opts.knockback && !enemy.bossDef) {
      const ox = opts.fromPos ? enemy.position.x - opts.fromPos.x : enemy.position.x - p.position.x;
      const oz = opts.fromPos ? enemy.position.z - opts.fromPos.z : enemy.position.z - p.position.z;
      const ol = Math.hypot(ox, oz) || 1;
      enemy.knock.x += (ox / ol) * opts.knockback * 5;
      enemy.knock.z += (oz / ol) * opts.knockback * 5;
    }

    // vol de vie
    const ls = (opts.lifesteal || 0) + stats.lifesteal;
    if (ls > 0.001) game.healPlayer(dmg * ls, true);

    // retour visuel
    const headY = enemy.position.y + (enemy.flying ? 0.7 : 1.8 * enemy.scale);
    const hpPos = new THREE.Vector3(enemy.position.x, headY + 0.6, enemy.position.z);
    const hitPos = new THREE.Vector3(enemy.position.x, enemy.position.y + (enemy.flying ? 1.6 : 1.1 * enemy.scale), enemy.position.z);
    const col = opts.element ? (ELEMENT_COLORS[opts.element] || 0xffffff) : (opts.color || 0xffffff);
    game.fx.burst(hitPos, col, { count: crit ? 10 : 5, speed: 3.6, life: 0.32, size: 0.18 });
    if (opts.isSpell) game.fx.flash(hitPos, col, 1.1, 0.2);
    game.ui.damageNumber(hpPos, dmg + (crit ? ' !' : ''), weak ? 'weak' : crit ? 'crit' : 'normal');
    if (comboName) game.ui.floatingText(hpPos.clone().add(new THREE.Vector3(0, 0.5, 0)), `Combo : ${comboName}`, 'combo');
    else if (weak) game.ui.floatingText(hpPos, 'Faiblesse !', 'weak');
    else if (resist) game.ui.floatingText(hpPos, 'Résistance', 'resist');
    game.audio.sfx(crit ? 'crit' : 'hit');

    if (enemy.hp <= 0) {
      this._killEnemy(enemy, opts);
    } else if (enemy.bossDef || enemy.isDungeonBoss) {
      game.ui.setBossBar && game.ui.setBossBar(enemy);
    }
    return dmg;
  }

  damageArea(pos, radius, damage, opts = {}) {
    let total = 0;
    const hits = this.getAliveInRadius(pos, radius);
    for (const e of hits) {
      total += this.damageEnemy(e, damage, Object.assign({}, opts, { fromPos: pos }));
    }
    return total;
  }

  dotDamage(enemy, amount, source) {
    if (!enemy || !enemy.alive) return;
    const game = this.game;
    enemy.hp -= amount;
    enemy.hitFlash = Math.max(enemy.hitFlash, 0.35);
    const p = new THREE.Vector3(enemy.position.x, enemy.position.y + (enemy.flying ? 2.2 : 1.9 * enemy.scale), enemy.position.z);
    game.ui.damageNumber(p, Math.round(amount), 'dot');
    if (enemy.hp <= 0) this._killEnemy(enemy, { source: source || 'dot' });
    else if (enemy.bossDef || enemy.isDungeonBoss) game.ui.setBossBar && game.ui.setBossBar(enemy);
  }

  _killEnemy(enemy, opts = {}) {
    if (enemy._killed) return;
    enemy._killed = true;
    enemy.alive = false;
    const game = this.game, p = game.player;
    this.enemies = this.enemies.filter(e => e !== enemy);
    if (this.bossActive === enemy) this.bossActive = null;
    if (game.ui) game.ui.clearBossBar(enemy);
    game.fx.dissolveEnemy(enemy);
    game.audio.sfx(enemy.bossDef ? 'victory' : 'die');

    const def = enemy.def;
    const lvl = enemy.level;
    const stats = game.getStats();
    const isBoss = !!enemy.bossDef;
    let xp = enemy.xp;
    if (isBoss) xp = Math.round(enemy.xp * 1.2);
    const gold = Math.round(randInt(2 + lvl, 6 + lvl * 2.2) * stats.goldMult * (isBoss ? 5 : 1));
    const loot = rollLoot(lvl, {
      gold: 0,
      dropChance: def.dropChance != null ? def.dropChance : 0.16,
      dropBoost: isBoss ? 1 : 0,
      rarityBoost: (enemy.bossDef && enemy.bossDef.rarityBoost ? enemy.bossDef.rarityBoost : 0) + (enemy.isDungeonBoss ? 0.6 : 0),
      resources: def.drops || [], resourceChance: isBoss ? 1 : 0.3, rolls: isBoss ? 2 : 1,
    });
    game.progression.addXP(xp);
    game.inventory.addGold(gold);
    for (const [res, n] of Object.entries(loot.resources)) game.inventory.addResource(res, n);
    for (const item of loot.items) {
      const ok = game.inventory.addItem(item, { silent: true });
      if (ok) game.ui.notify(`Butin : ${item.name}`, ITEM_RARITIES[item.rarity].color);
    }
    game.roll.addFamilyXp(Math.round(6 + lvl * 2));
    if (p) p.kills = (p.kills || 0) + 1;

    const regionId = game.world.regionId;
    game.events.emit('enemyKilled', {
      type: def.tag || def.id, id: def.id, name: enemy.name, level: lvl, region: regionId,
      isBoss, bossId: enemy.bossId, enemy,
    });

    if (isBoss) {
      if (!game.save.progression.bossDefeated.includes(enemy.bossId)) game.save.progression.bossDefeated.push(enemy.bossId);
      game.roll.addTickets(enemy.bossDef.tickets || 2);
      game.events.emit('bossDefeated', { bossId: enemy.bossId, boss: enemy.bossDef, enemy });
      game.ui.notify(`${enemy.name} est vaincu ! +${enemy.bossDef.tickets || 2} ticket(s)`, '#ffd27a');
    } else if (enemy.isDungeonBoss) {
      game.roll.addTickets(1);
      game.events.emit('dungeonBossDefeated', { id: this.dungeon ? this.dungeon.id : null });
    }
    game.events.emit('saveDirty');
  }
}
