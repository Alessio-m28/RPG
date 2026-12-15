// Arcane Realms — Boss de région : définitions, phases et patterns d'attaque

import * as THREE from '../vendor/three.module.js';
import { rand, randInt, pick, clamp } from '../core/Utils.js';

export const BOSSES = {
  gardien: {
    id: 'gardien', name: 'Le Gardien de la Citadelle', region: 'aetheria', level: 5, desc: "Un colosse de pierre animé par la volonté des anciens rois.",
    shape: 'golem', color: 0x8a8f9a, color2: 0xffc84a, glow: true, scale: 2.0, radius: 2.0,
    hp: 560, dmg: 18, speed: 2.9, xp: 260, phases: 2, boss: true, element: 'earth',
    attacks: ['slam', 'fan', 'charge'], fanCount: 5, summon: [], drops: ['fer', 'cristal'], tickets: 2, rarityBoost: 0.4,
  },
  sylvath: {
    id: 'sylvath', name: "Sylvath, l'Arbre-Cœur", region: 'forest', level: 10, desc: "Le gardien millénaire de la forêt, corrompu par une magie ancienne.",
    shape: 'treant', color: 0x6a4a2a, color2: 0x8fdf7a, glow: true, scale: 2.2, radius: 2.0,
    hp: 980, dmg: 25, speed: 2.4, xp: 480, phases: 2, boss: true, element: 'nature',
    attacks: ['slam', 'rain', 'summon', 'fan'], fanCount: 5, rainCount: 4, summon: ['spider', 'sprite'], drops: ['bois', 'cristal'], tickets: 3, rarityBoost: 0.5,
  },
  frostmar: {
    id: 'frostmar', name: 'Frostmar, Dragon des Cimes', region: 'drakmor', level: 15, desc: "Un dragon de glace dont le souffle fige les montagnes.",
    shape: 'dragon', color: 0x6ab8e0, color2: 0xd8f4ff, glow: true, scale: 1.9, radius: 2.1,
    hp: 1500, dmg: 34, speed: 3.4, xp: 850, phases: 3, boss: true, element: 'ice',
    attacks: ['fan', 'slam', 'charge', 'rain'], fanCount: 6, rainCount: 4, summon: ['dragonling'], drops: ['glace', 'cristal'], tickets: 3, rarityBoost: 0.55,
  },
  khepri: {
    id: 'khepri', name: 'Khepri, Pharaon Oublié', region: 'solarys', level: 20, desc: "Un souverain momifié qui commande aux sables et aux spectres.",
    shape: 'humanoid', color: 0xd8b878, color2: 0xffd27a, glow: true, armored: true, scale: 2.1, radius: 1.9,
    hp: 2300, dmg: 44, speed: 3.0, xp: 1500, phases: 3, boss: true, element: 'earth',
    attacks: ['fan', 'rain', 'summon', 'beam', 'slam'], fanCount: 6, rainCount: 5, summon: ['mummy', 'sand_wraith'], drops: ['or_sable', 'cristal'], tickets: 4, rarityBoost: 0.6,
  },
  malakar: {
    id: 'malakar', name: 'Malakar, Seigneur des Ombres', region: 'cursed', level: 26, desc: "Le chevalier noir qui a vendu son âme aux ténèbres.",
    shape: 'humanoid', color: 0x2f2445, color2: 0xb06bff, glow: true, armored: true, scale: 2.2, radius: 2.0,
    hp: 3200, dmg: 56, speed: 3.6, xp: 2400, phases: 3, boss: true, element: 'dark',
    attacks: ['charge', 'slam', 'fan', 'summon', 'beam'], fanCount: 6, summon: ['skeleton', 'shade'], drops: ['cristal', 'os'], tickets: 4, rarityBoost: 0.65,
  },
  leviathan: {
    id: 'leviathan', name: 'Léviathan des Abysses', region: 'azur', level: 32, desc: "Un serpent marin titanesque qui engloutit les navires égarés.",
    shape: 'dragon', color: 0x2f7a9a, color2: 0x7fe8ff, glow: true, scale: 2.4, radius: 2.5,
    hp: 4200, dmg: 68, speed: 3.6, xp: 3600, phases: 3, boss: true, element: 'water',
    attacks: ['slam', 'rain', 'charge', 'fan'], fanCount: 7, rainCount: 5, summon: ['siren'], drops: ['poisson', 'coquillage'], tickets: 5, rarityBoost: 0.7,
  },
  nyxar: {
    id: 'nyxar', name: "Nyxar, l'Écho du Vide", region: 'astral', level: 40, desc: "L'entité qui dévore les mondes entre les étoiles. Le dernier obstacle avant la paix.",
    shape: 'flying', color: 0x5a3a9a, color2: 0xd0a8ff, glow: true, scale: 3.2, radius: 2.2,
    hp: 6200, dmg: 84, speed: 4.0, xp: 6000, phases: 3, boss: true, element: 'arcane', flying: true,
    attacks: ['fan', 'rain', 'beam', 'charge', 'summon', 'nova'], fanCount: 8, rainCount: 6, summon: ['void_wisp', 'astral_sentinel'], drops: ['essence'], tickets: 8, rarityBoost: 1.0,
  },
};

const TOTAL_DEF_KEYS = ['id', 'name', 'region', 'level', 'desc', 'shape', 'color', 'color2', 'glow', 'scale', 'radius', 'hp', 'dmg', 'speed', 'xp', 'phases', 'boss', 'element', 'attacks', 'fanCount', 'rainCount', 'summon', 'drops', 'tickets', 'rarityBoost', 'armored', 'flying'];

// Construit une définition d'ennemi compatible avec Enemy à partir d'un boss
export function bossEnemyDef(bossDef) {
  return Object.assign({
    detect: 30, attackRange: 4, attackCd: 1.6, telegraph: 0.6, ranged: false, evade: 0, guard: 0,
    weakness: [], resist: [], tag: bossDef.id, dropChance: 1, ranged: false,
  }, bossDef, { id: 'boss_' + bossDef.id, color: bossDef.color, color2: bossDef.color2, shape: bossDef.shape, scale: bossDef.scale, radius: bossDef.radius });
}

function colorCss(hex) { return '#' + (hex >>> 0).toString(16).padStart(6, '0'); }

function patternOk(e, dist, name) {
  const g = e.game;
  switch (name) {
    case 'fan': return dist < 30;
    case 'charge': return dist > 6;
    case 'beam': return dist > 6 && dist < 34;
    case 'rain': return true;
    case 'summon': return g.enemies.enemies.filter(x => x.isSummon && x.alive).length < 4;
    case 'nova': return dist < 14;
    case 'slam': return true;
    default: return true;
  }
}

function cooldownFor(e) {
  const base = 4.6 + Math.random() * 1.4;
  return base * (e.phase >= 3 ? 0.62 : e.phase === 2 ? 0.82 : 1);
}

function startPattern(e, name) {
  const d = e.bossDef;
  const g = e.game, p = g.player, fx = g.fx;
  const color = d.color2 || d.color;
  const pos = e.position.clone();
  e.casting = { name, t: 0 };
  e.pending = name;
  e.state = 'windup';
  e.stateT = 0;
  const dx = p.position.x - pos.x, dz = p.position.z - pos.z;
  switch (name) {
    case 'melee':
      e.windupDur = 0.58; e.casting.radius = 3.6 + e.radius * 0.5;
      fx.ring(pos, 0xff6644, e.casting.radius, e.windupDur, { y: pos.y });
      break;
    case 'slam':
      e.windupDur = 0.9; e.casting.radius = 6.0 + e.phase * 0.6;
      fx.ring(pos, 0xff5544, e.casting.radius, e.windupDur, { y: pos.y });
      fx.magicCircle(pos, 0xff5544, e.casting.radius, e.windupDur + 0.3);
      break;
    case 'nova':
      e.windupDur = 1.15; e.casting.radius = 8 + e.phase;
      fx.ring(pos, color, e.casting.radius, e.windupDur, { y: pos.y });
      fx.magicCircle(pos, color, e.casting.radius, e.windupDur + 0.3);
      break;
    case 'fan':
      e.windupDur = 0.75; e.casting.count = (d.fanCount || 5) + (e.phase - 1) * 2;
      fx.magicCircle(pos, color, 2.4, e.windupDur, { y: pos.y });
      break;
    case 'rain': {
      e.casting.count = (d.rainCount || 3) + (e.phase - 1);
      e.casting.targets = [];
      for (let i = 0; i < e.casting.count; i++) {
        const tx = p.position.x + (i === 0 ? 0 : rand(-7, 7)), tz = p.position.z + (i === 0 ? 0 : rand(-7, 7));
        const gy = g.world.getHeight(tx, tz);
        const rad = 3.2;
        e.casting.targets.push({ x: tx, z: tz, radius: rad, y: gy });
        fx.magicCircle(new THREE.Vector3(tx, gy, tz), 0xff8833, rad, 1.25, { fade: true });
        fx.ring(new THREE.Vector3(tx, gy, tz), 0xffaa44, rad, 1.25);
      }
      e.windupDur = 1.2;
      break;
    }
    case 'charge': {
      e.windupDur = 0.8;
      const len = Math.hypot(dx, dz) || 1;
      e.casting.dir = new THREE.Vector3(dx / len, 0, dz / len);
      const from = new THREE.Vector3(pos.x, pos.y + 0.6, pos.z);
      fx.beamBetween(from, from.clone().addScaledVector(e.casting.dir, 22), 0xff6644, 1.4, 0.8, { opacity: 0.45 });
      break;
    }
    case 'beam': {
      e.windupDur = 0.9;
      const len = Math.hypot(dx, dz) || 1;
      e.casting.dir = new THREE.Vector3(dx / len, 0, dz / len);
      const from = new THREE.Vector3(pos.x, pos.y + 1.6 * e.scale, pos.z);
      fx.beamBetween(from, from.clone().addScaledVector(e.casting.dir, 30), color, 1.0, 0.9, { opacity: 0.35 });
      break;
    }
    case 'summon':
      e.windupDur = 0.85;
      fx.magicCircle(pos, color, 5.5, e.windupDur, { y: pos.y });
      break;
  }
  if (g.audio) g.audio.sfx(name === 'charge' ? 'swing' : name === 'fan' ? 'cast' : 'boss_roar');
}

// Retourne false si le pattern continue dans un état spécial (charge)
function executePattern(e) {
  const c = e.casting;
  if (!c) return true;
  const g = e.game, p = g.player, fx = g.fx, d = e.bossDef;
  const color = d.color2 || d.color;
  const pos = e.position.clone();
  const hitCircle = (radius, mult, opts = {}) => {
    const pd = Math.hypot(p.position.x - pos.x, p.position.z - pos.z);
    if (pd <= radius) {
      p.takeDamage(e.dmg * mult, { type: d.element || 'physical', position: pos, sourceEnemy: e });
      if (opts.knockback) p.knockbackFrom(pos, 9);
    }
  };
  switch (c.name) {
    case 'melee': {
      hitCircle(3.6 + e.radius * 0.5, 0.9);
      fx.slashEffect(new THREE.Vector3(pos.x, pos.y, pos.z), Math.atan2(p.position.x - pos.x, p.position.z - pos.z), color, { outer: 3.8 + e.radius * 0.4, arc: 2.2, life: 0.28 });
      e.attackCd = 1.05;
      break;
    }
    case 'slam': {
      fx.explosion(pos, c.radius, 0xff6644, { damage: 0, owner: 'none', particles: 34 });
      fx.burst(pos, color, { count: 18, speed: 8, life: 0.5 });
      hitCircle(c.radius, 1.25, { knockback: true });
      g.shake(0.5); g.audio.sfx('explode');
      break;
    }
    case 'nova': {
      fx.explosion(pos, c.radius, color, { damage: 0, owner: 'none', particles: 40 });
      hitCircle(c.radius, 1.45, { knockback: true });
      g.shake(0.65); g.audio.sfx('explode');
      break;
    }
    case 'fan': {
      const origin = new THREE.Vector3(pos.x, pos.y + (e.flying ? 0.5 : 1.7 * e.scale * 0.55 + 0.8), pos.z);
      const baseDir = new THREE.Vector3(p.position.x - origin.x, (p.position.y + 1.0) - origin.y, p.position.z - origin.z).normalize();
      const n = c.count;
      const spread = 0.9;
      for (let i = 0; i < n; i++) {
        const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread;
        const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
        fx.spawnProjectile({ owner: 'enemy', origin: origin.clone(), dir, speed: 16 + e.phase * 1.6, damage: e.dmg * 0.72, radius: 0.55, range: 38, color, element: d.element, sourceEnemy: e });
      }
      fx.burst(origin, color, { count: 16, speed: 5, life: 0.4 });
      g.audio.sfx('fire');
      break;
    }
    case 'rain': {
      for (const t of c.targets) {
        const ctr = new THREE.Vector3(t.x, t.y, t.z);
        fx.flash(new THREE.Vector3(t.x, t.y + 0.5, t.z), 0xffaa44, t.radius, 0.35);
        fx.explosion(ctr, t.radius, 0xff8833, { damage: 0, owner: 'none', particles: 22 });
        fx.strikeLightning(new THREE.Vector3(t.x, t.y, t.z), d.color2 || 0xffaa44, { radius: t.radius * 0.8 });
        if (Math.hypot(p.position.x - t.x, p.position.z - t.z) <= t.radius) {
          p.takeDamage(e.dmg * 0.95, { type: d.element || 'fire', position: ctr, sourceEnemy: e });
        }
      }
      g.audio.sfx('explode'); g.shake(0.35);
      break;
    }
    case 'charge': {
      e.chargeDir = c.dir.clone();
      e._setState('charge');
      e.stateT = 0;
      e.chargeHit = false;
      g.audio.sfx('dodge');
      return false;
    }
    case 'beam': {
      const len = 30;
      const from = new THREE.Vector3(pos.x, pos.y + (e.flying ? 0.5 : 1.6 * e.scale), pos.z);
      const dir = c.dir.clone();
      fx.beamBetween(from, from.clone().addScaledVector(dir, len), color, 2.4, 0.55, { opacity: 1 });
      fx.burst(from, color, { count: 14, speed: 5, life: 0.45 });
      const ap = new THREE.Vector3(p.position.x - from.x, 0, p.position.z - from.z);
      const ad = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      const tp = clamp(ap.x * ad.x + ap.z * ad.z, 0, len);
      const cx = from.x + ad.x * tp, cz = from.z + ad.z * tp;
      if (Math.hypot(p.position.x - cx, p.position.z - cz) < 2.2) {
        p.takeDamage(e.dmg * 1.1, { type: d.element || 'arcane', position: from, sourceEnemy: e });
      }
      g.audio.sfx('lightning'); g.shake(0.3);
      break;
    }
    case 'summon': {
      const types = (d.summon && d.summon.length ? d.summon : ['skeleton']);
      const n = 2 + (e.phase >= 3 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const sx = pos.x + Math.cos(a) * 5.5, sz = pos.z + Math.sin(a) * 5.5;
        const en = g.enemies.spawnEnemy(types[i % types.length], Math.max(1, e.level - 2), { x: sx, z: sz }, { dungeon: e.isDungeon, aggro: true, isSummon: true });
        if (en) fx.explosion(new THREE.Vector3(sx, g.world.getHeight(sx, sz) + 0.2, sz), 2, color, { damage: 0, owner: 'none', particles: 12 });
      }
      g.ui.notify(`${e.name} invoque des serviteurs !`, colorCss(color));
      break;
    }
  }
  return true;
}

function animateBoss(e, dt, mv) {
  const t = e.animT, parts = e.parts;
  const walk = Math.sin(t * (4 + mv * 4)) * 0.42 * mv;
  if (parts.legL) { parts.legL.rotation.x = walk; parts.legR.rotation.x = -walk; }
  if (parts.armL) {
    const wind = e.state === 'windup' ? -1.9 : 0;
    parts.armL.rotation.x = -walk * 0.6 + wind * 0.6;
  }
  if (parts.armR) {
    const wind = e.state === 'windup' ? -2.1 : 0;
    parts.armR.rotation.x = walk * 0.6 + wind;
  }
  if (parts.wingL) {
    const flap = e.state === 'windup' ? 0.9 : 0.4;
    parts.wingL.rotation.z = 0.35 + Math.sin(t * 6) * flap;
    parts.wingR.rotation.z = -0.35 - Math.sin(t * 6) * flap;
  }
  if (e.state === 'windup') {
    e.model.position.y += Math.sin(t * 42) * 0.03;
  }
}

export function updateBoss(e, dt) {
  const g = e.game, p = g.player, fx = g.fx;
  if (!p) return;
  const d = e.bossDef;
  const dx = p.position.x - e.position.x, dz = p.position.z - e.position.z;
  const dist = Math.hypot(dx, dz);
  if (!p.alive) { e.aggro = false; e.casting = null; e._setState('idle'); e.moveAmt = 0; animateBoss(e, dt, 0); return; }

  if (!e.aggro) {
    if (dist < 32) { e.aggroOn(); g.ui && g.ui.setBossBar && g.ui.setBossBar(e); }
    else { e.moveAmt = 0; e.facing += dt * 0.2; animateBoss(e, dt, 0); return; }
  }

  const homeDist = Math.hypot(e.position.x - e.home.x, e.position.z - e.home.z);
  if (!e.isDungeon && homeDist > 72) {
    e.aggro = false; e.casting = null; e._setState('idle'); e.hp = e.maxHp; e.phase = 1;
    g.ui && g.ui.clearBossBar && g.ui.clearBossBar(e);
    g.ui && g.ui.notify(`${e.name} abandonne le combat.`, '#ffd27a');
    return;
  }

  // --- phases
  const frac = e.hp / e.maxHp;
  const rawPhase = frac < 0.33 ? 3 : frac < 0.66 ? 2 : 1;
  const phase = Math.min(rawPhase, d.phases || 2);
  if (phase > e.phase) {
    e.phase = phase;
    e.specialCd = 0.9;
    e.dmg *= 1.12;
    e.speed *= 1.08;
    g.audio && g.audio.sfx('boss_roar');
    g.ui && g.ui.notify(`${e.name} passe en phase ${phase} !`, '#ff6a6a');
    fx.ring(e.position.clone(), d.color2 || 0xff5544, 9, 0.8, { y: e.position.y });
    fx.burst(new THREE.Vector3(e.position.x, e.position.y + 1.5, e.position.z), d.color2 || 0xff5544, { count: 30, speed: 8, life: 0.8 });
    g.shake(0.5);
    if (g.ui && g.ui.setBossBar) g.ui.setBossBar(e);
  }

  // --- étourdi / gelé : pause
  if (e.hasStun) {
    e.moveAmt = 0;
    animateBoss(e, dt, 0);
    return;
  }

  // --- état : charge
  if (e.state === 'charge') {
    e.stateT += dt;
    const step = 26 * dt;
    e.position.x += e.chargeDir.x * step;
    e.position.z += e.chargeDir.z * step;
    fx.particles.spawn({ pos: new THREE.Vector3(e.position.x, e.position.y + 1, e.position.z), color: d.color2 || 0xff6644, count: 3, speed: 1.2, life: 0.45, size: 0.35 });
    if (!e.chargeHit && dist < e.radius + 1.5) {
      e.chargeHit = true;
      p.takeDamage(e.dmg * 1.15, { type: 'physical', position: e.position, sourceEnemy: e });
      p.knockbackFrom(e.position, 10);
      g.shake(0.45);
    }
    e.facing = Math.atan2(e.chargeDir.x, e.chargeDir.z);
    e.moveAmt = 1;
    animateBoss(e, dt, 1);
    if (e.stateT > 0.52) { e._setState('recover'); e.recoverDur = 0.85; e.specialCd = cooldownFor(e); }
    return;
  }

  // --- état : préparation d'attaque
  if (e.state === 'windup') {
    e.stateT += dt;
    e._face(dx, dz, dt, 1.8);
    e.moveAmt = 0;
    animateBoss(e, dt, 0);
    if (e.stateT >= e.windupDur) {
      const name = e.casting ? e.casting.name : 'melee';
      const cont = executePattern(e);
      if (cont !== false) {
        e.casting = null; e.pending = null;
        e._setState('recover');
        e.recoverDur = name === 'melee' ? 0.45 : 0.7;
        if (name !== 'melee') e.specialCd = cooldownFor(e);
      }
    }
    return;
  }

  // --- état : récupération
  if (e.state === 'recover') {
    e.stateT += dt;
    e.moveAmt = 0;
    animateBoss(e, dt, 0);
    if (e.stateT >= (e.recoverDur || 0.6)) e._setState('chase');
    return;
  }

  // --- poursuite / choix du pattern
  e.state = 'chase';
  e._face(dx, dz, dt, 5);
  e.specialCd -= dt;
  if (e.specialCd <= 0) {
    const pool = (d.attacks || ['slam']).filter(a => patternOk(e, dist, a));
    let chosen = pool.length ? pool[randInt(0, pool.length - 1)] : 'slam';
    if (chosen === e.lastPattern && pool.length > 1) chosen = pool[(pool.indexOf(chosen) + 1) % pool.length];
    e.lastPattern = chosen;
    startPattern(e, chosen);
    animateBoss(e, dt, 0);
    return;
  }
  if (dist > 3.4 + e.radius) {
    e._move(dx, dz, e.speed, dt);
    e.moveAmt = 1;
  } else {
    e.moveAmt = 0;
    if (e.attackCd <= 0) startPattern(e, 'melee');
  }
  animateBoss(e, dt, e.moveAmt || 0);
}

export function getBoss(id) { return BOSSES[id] || null; }
