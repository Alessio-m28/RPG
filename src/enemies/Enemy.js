// Arcane Realms — Ennemis : définitions, modèles 3D procéduraux, IA et effets de statut

import * as THREE from '../vendor/three.module.js';
import { clamp, rand, randInt, pick, dampAngle, lerp } from '../core/Utils.js';
import { updateBoss } from './Bosses.js';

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

// ------------------------------------------------------------ MODÈLE 3D
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 10, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 6),
  octa: new THREE.OctahedronGeometry(1, 0),
  plane: new THREE.PlaneGeometry(1, 1),
};

function mk(color, emissive = 0, emissiveIntensity = 0) {
  return new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity });
}
function addPart(parent, geo, mat, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(px, py, pz);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function createEnemyModel(def) {
  const root = new THREE.Group();
  const mats = [];
  const M = (c, e = 0, ei = 0) => { const m = mk(c, e, ei); m.userData.baseColor = c; m.userData.baseEmissive = e; m.userData.baseEI = ei; mats.push(m); return m; };
  const c1 = def.color, c2 = def.color2 ?? 0x333333;
  const parts = {};
  const shape = def.shape || 'humanoid';
  const eyeMat = M(0x111111, 0xffdd66, 0.9);

  if (shape === 'slime') {
    const body = addPart(root, GEO.sphere, M(c1, c1, 0.18), 0, 0.55, 0, 0.8, 0.62, 0.8);
    parts.body = body;
    addPart(root, GEO.sphere, eyeMat, -0.25, 0.68, 0.66, 0.11, 0.14, 0.08);
    addPart(root, GEO.sphere, eyeMat, 0.25, 0.68, 0.66, 0.11, 0.14, 0.08);
    addPart(root, GEO.sphere, M(c2, c2, 0.3), 0, 0.42, 0.55, 0.28, 0.16, 0.16);
  } else if (shape === 'beast') {
    const body = addPart(root, GEO.box, M(c1), 0, 0.92, 0, 0.62, 0.56, 1.25);
    addPart(root, GEO.box, M(c2), 0, 1.12, -0.1, 0.5, 0.18, 0.9);
    const head = addPart(root, GEO.box, M(c1), 0, 1.14, 0.78, 0.46, 0.42, 0.5);
    addPart(root, GEO.box, M(c2), 0, 1.05, 1.05, 0.3, 0.24, 0.3);
    addPart(root, GEO.cone, M(c2), -0.18, 1.42, 0.72, 0.12, 0.26, 0.12);
    addPart(root, GEO.cone, M(c2), 0.18, 1.42, 0.72, 0.12, 0.26, 0.12);
    addPart(root, GEO.sphere, eyeMat, -0.15, 1.2, 1.02, 0.06, 0.06, 0.05);
    addPart(root, GEO.sphere, eyeMat, 0.15, 1.2, 1.02, 0.06, 0.06, 0.05);
    parts.legFL = addPart(root, GEO.box, M(c2), -0.2, 0.35, 0.42, 0.17, 0.7, 0.2);
    parts.legFR = addPart(root, GEO.box, M(c2), 0.2, 0.35, 0.42, 0.17, 0.7, 0.2);
    parts.legBL = addPart(root, GEO.box, M(c2), -0.2, 0.35, -0.42, 0.17, 0.7, 0.2);
    parts.legBR = addPart(root, GEO.box, M(c2), 0.2, 0.35, -0.42, 0.17, 0.7, 0.2);
    const tail = addPart(root, GEO.box, M(c1), 0, 1.12, -0.8, 0.14, 0.14, 0.7, -0.5);
    parts.tail = tail;
  } else if (shape === 'spider') {
    addPart(root, GEO.sphere, M(c1, c1, 0.1), 0, 0.7, -0.35, 0.72, 0.55, 0.85);
    addPart(root, GEO.box, M(c2), 0, 0.92, -0.45, 0.42, 0.12, 0.6);
    addPart(root, GEO.sphere, M(c2), 0, 0.62, 0.5, 0.42, 0.36, 0.42);
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const leg = addPart(root, GEO.box, M(c1), side * 0.72, 0.55, 0.4 - i * 0.28, 1.15, 0.09, 0.1, 0, 0, side * (0.45 - i * 0.05));
        leg.rotation.y = side * (0.35 - i * 0.12);
        leg.userData.legIdx = i; leg.userData.side = side;
        if (!parts.legs) parts.legs = [];
        parts.legs.push(leg);
      }
    }
    addPart(root, GEO.cone, M(0xeeeeee), -0.14, 0.45, 0.86, 0.07, 0.26, 0.07, 0.35);
    addPart(root, GEO.cone, M(0xeeeeee), 0.14, 0.45, 0.86, 0.07, 0.26, 0.07, 0.35);
    addPart(root, GEO.sphere, eyeMat, -0.16, 0.68, 0.86, 0.07, 0.07, 0.06);
    addPart(root, GEO.sphere, eyeMat, 0.16, 0.68, 0.86, 0.07, 0.07, 0.06);
    addPart(root, GEO.sphere, eyeMat, 0, 0.74, 0.9, 0.05, 0.05, 0.05);
  } else if (shape === 'golem') {
    const stone = M(c1), dark = M(c2), glow = M(c2, c2, 0.9);
    addPart(root, GEO.box, stone, 0, 1.62, 0, 1.15, 1.2, 0.82);
    addPart(root, GEO.box, stone, 0, 0.55, 0, 0.92, 0.95, 0.62);
    addPart(root, GEO.box, dark, 0, 2.5, 0.05, 0.56, 0.48, 0.52);
    parts.armL = addPart(root, GEO.box, stone, -0.9, 1.5, 0, 0.44, 1.25, 0.46);
    parts.armR = addPart(root, GEO.box, stone, 0.9, 1.5, 0, 0.44, 1.25, 0.46);
    parts.legL = addPart(root, GEO.box, dark, -0.32, 0.4, 0, 0.44, 0.8, 0.5);
    parts.legR = addPart(root, GEO.box, dark, 0.32, 0.4, 0, 0.44, 0.8, 0.5);
    addPart(root, GEO.box, dark, -0.72, 2.05, 0, 0.55, 0.3, 0.6);
    addPart(root, GEO.box, dark, 0.72, 2.05, 0, 0.55, 0.3, 0.6);
    addPart(root, GEO.octa, glow, 0, 1.75, 0.46, 0.24, 0.32, 0.16);
    addPart(root, GEO.box, glow, -0.16, 2.5, 0.32, 0.12, 0.08, 0.06);
    addPart(root, GEO.box, glow, 0.16, 2.5, 0.32, 0.12, 0.08, 0.06);
  } else if (shape === 'treant') {
    const bark = M(c1), leaf = M(c2, c2, 0.08);
    addPart(root, GEO.cyl, bark, 0, 1.5, 0, 0.62, 2.8, 0.62);
    addPart(root, GEO.sphere, leaf, 0, 3.55, 0, 1.05, 0.85, 1.05);
    addPart(root, GEO.sphere, leaf, 0.65, 3.2, 0.2, 0.75, 0.6, 0.75);
    addPart(root, GEO.sphere, leaf, -0.6, 3.3, -0.2, 0.7, 0.55, 0.7);
    parts.armL = addPart(root, GEO.box, bark, -0.85, 2.3, 0.1, 0.26, 1.5, 0.26, 0, 0, -0.5);
    parts.armR = addPart(root, GEO.box, bark, 0.85, 2.3, 0.1, 0.26, 1.5, 0.26, 0, 0, 0.5);
    addPart(root, GEO.box, bark, 0, 0.3, 0.35, 0.95, 0.45, 0.9);
    addPart(root, GEO.sphere, M(0xffe066, 0xffe066, 1), -0.2, 2.1, 0.58, 0.09, 0.07, 0.06);
    addPart(root, GEO.sphere, M(0xffe066, 0xffe066, 1), 0.2, 2.1, 0.58, 0.09, 0.07, 0.06);
    addPart(root, GEO.box, M(0x1a2a12), 0, 1.72, 0.57, 0.34, 0.14, 0.08);
  } else if (shape === 'flying') {
    const m1 = M(c1, c1, 0.25), m2 = M(c2, c2, 0.5);
    addPart(root, GEO.sphere, m1, 0, 1.5, 0, 0.42, 0.48, 0.42);
    addPart(root, GEO.sphere, m2, 0, 1.92, 0.05, 0.26, 0.26, 0.26);
    addPart(root, GEO.sphere, eyeMat, -0.1, 1.94, 0.26, 0.045, 0.05, 0.04);
    addPart(root, GEO.sphere, eyeMat, 0.1, 1.94, 0.26, 0.045, 0.05, 0.04);
    parts.wingL = addPart(root, GEO.box, m2, -0.68, 1.68, -0.05, 0.95, 0.05, 0.5, 0, 0.2, 0.35);
    parts.wingR = addPart(root, GEO.box, m2, 0.68, 1.68, -0.05, 0.95, 0.05, 0.5, 0, -0.2, -0.35);
    addPart(root, GEO.cone, m1, 0, 1.0, -0.1, 0.22, 0.6, 0.22, Math.PI);
    addPart(root, GEO.octa, m2, 0, 2.32, 0, 0.14, 0.2, 0.14);
  } else if (shape === 'dragon') {
    const m1 = M(c1), m2 = M(c2, c2, 0.2), belly = M(0xf0e0c0);
    addPart(root, GEO.box, m1, 0, 1.75, 0, 0.8, 0.7, 1.6);
    addPart(root, GEO.box, belly, 0, 1.55, 0.35, 0.62, 0.4, 1.0);
    addPart(root, GEO.cyl, m1, 0, 2.35, 0.72, 0.24, 1.0, 0.24, 0.55);
    addPart(root, GEO.box, m1, 0, 2.85, 1.18, 0.48, 0.42, 0.72);
    addPart(root, GEO.box, belly, 0, 2.78, 1.5, 0.32, 0.22, 0.24);
    addPart(root, GEO.cone, m2, -0.2, 3.18, 1.0, 0.09, 0.36, 0.09, -0.3);
    addPart(root, GEO.cone, m2, 0.2, 3.18, 1.0, 0.09, 0.36, 0.09, -0.3);
    addPart(root, GEO.sphere, eyeMat, -0.22, 2.95, 1.38, 0.07, 0.07, 0.05);
    addPart(root, GEO.sphere, eyeMat, 0.22, 2.95, 1.38, 0.07, 0.07, 0.05);
    parts.wingL = addPart(root, GEO.box, m2, -1.25, 2.35, -0.1, 1.9, 0.07, 1.05, 0, 0.25, 0.35);
    parts.wingR = addPart(root, GEO.box, m2, 1.25, 2.35, -0.1, 1.9, 0.07, 1.05, 0, -0.25, -0.35);
    parts.legFL = addPart(root, GEO.box, m1, -0.36, 0.7, 0.55, 0.24, 0.9, 0.28);
    parts.legFR = addPart(root, GEO.box, m1, 0.36, 0.7, 0.55, 0.24, 0.9, 0.28);
    parts.legBL = addPart(root, GEO.box, m1, -0.4, 0.7, -0.55, 0.28, 0.9, 0.34);
    parts.legBR = addPart(root, GEO.box, m1, 0.4, 0.7, -0.55, 0.28, 0.9, 0.34);
    addPart(root, GEO.cyl, m1, 0, 1.45, -1.15, 0.2, 1.4, 0.2, -1.1);
    addPart(root, GEO.cone, m2, 0, 1.0, -1.9, 0.2, 0.7, 0.2, -2.2);
    for (let i = 0; i < 4; i++) addPart(root, GEO.cone, m2, 0, 2.16 + 0.02, 0.55 - i * 0.3, 0.12, 0.3, 0.12);
  } else if (shape === 'crab') {
    const shell = M(c1), acc = M(c2, c2, 0.1);
    addPart(root, GEO.box, shell, 0, 0.75, 0, 1.25, 0.6, 0.95);
    addPart(root, GEO.sphere, acc, 0, 0.95, -0.1, 0.4, 0.25, 0.4);
    addPart(root, GEO.box, acc, 0, 0.78, 0.48, 0.6, 0.25, 0.2);
    for (const side of [-1, 1]) {
      parts['claw' + (side < 0 ? 'L' : 'R')] = addPart(root, GEO.box, shell, side * 1.0, 0.82, 0.42, 0.55, 0.44, 0.8, 0.2, side * 0.35, 0);
      addPart(root, GEO.box, acc, side * 1.22, 0.62, 0.72, 0.24, 0.26, 0.46, 0.2, side * 0.35, 0);
      for (let i = 0; i < 3; i++) {
        addPart(root, GEO.box, acc, side * 0.8, 0.42, 0.4 - i * 0.4, 0.9, 0.1, 0.12, 0, 0, side * 0.4);
      }
      addPart(root, GEO.cyl, shell, side * 0.3, 1.18, 0.32, 0.06, 0.35, 0.06);
      addPart(root, GEO.sphere, eyeMat, side * 0.3, 1.36, 0.34, 0.08, 0.08, 0.08);
    }
  } else {
    // humanoid générique (gobelins, momies, squelettes, chevaliers, pirates...)
    const body = M(c1), acc = M(c2, def.armored ? c2 : 0, def.armored ? 0.35 : 0);
    const skin = M(def.id === 'skeleton' ? 0xe0dcc8 : def.id === 'mummy' ? 0xcdbb90 : c1);
    addPart(root, GEO.box, body, 0, 1.2, 0, 0.62, 0.78, 0.36);
    addPart(root, GEO.box, acc, 0, 1.1, 0.02, 0.66, 0.16, 0.4);
    const head = addPart(root, GEO.box, skin, 0, 1.78, 0, 0.42, 0.42, 0.42);
    parts.head = head;
    addPart(root, GEO.sphere, eyeMat, -0.11, 1.8, 0.22, 0.05, 0.06, 0.04);
    addPart(root, GEO.sphere, eyeMat, 0.11, 1.8, 0.22, 0.05, 0.06, 0.04);
    if (def.armored) {
      addPart(root, GEO.box, acc, 0, 2.02, 0, 0.48, 0.14, 0.48);
      addPart(root, GEO.cone, acc, -0.22, 2.2, 0, 0.08, 0.32, 0.08, 0, 0, -0.3);
      addPart(root, GEO.cone, acc, 0.22, 2.2, 0, 0.08, 0.32, 0.08, 0, 0, 0.3);
      addPart(root, GEO.box, acc, -0.46, 1.5, 0, 0.3, 0.3, 0.44);
      addPart(root, GEO.box, acc, 0.46, 1.5, 0, 0.3, 0.3, 0.44);
    }
    parts.armL = addPart(root, GEO.box, skin, -0.44, 1.2, 0, 0.18, 0.72, 0.2);
    parts.armR = addPart(root, GEO.box, skin, 0.44, 1.2, 0, 0.18, 0.72, 0.2);
    parts.legL = addPart(root, GEO.box, acc, -0.17, 0.42, 0, 0.21, 0.74, 0.23);
    parts.legR = addPart(root, GEO.box, acc, 0.17, 0.42, 0, 0.21, 0.74, 0.23);
    // arme
    const wpnMat = M(0xb8c0cc, 0x99aacc, 0.15);
    if (def.id === 'dark_knight') {
      addPart(root, GEO.box, wpnMat, 0.5, 1.05, 0.35, 0.1, 1.5, 0.16, -0.2, 0, 0);
      addPart(root, GEO.box, wpnMat, -0.5, 1.15, 0.28, 0.6, 0.75, 0.1, -0.15, 0, 0);
    } else if (def.id === 'mummy') {
      addPart(root, GEO.box, M(0x8a7a5a), 0.5, 1.1, 0.32, 0.14, 1.1, 0.14, -0.2, 0, 0);
    } else {
      addPart(root, GEO.box, wpnMat, 0.46, 1.05, 0.32, 0.09, 1.1, 0.14, -0.35, 0, 0);
      addPart(root, GEO.box, M(0x3a2a1a), 0.46, 0.83, 0.42, 0.24, 0.08, 0.16);
    }
  }
  root.userData.parts = parts;
  root.userData.mats = mats;
  return { group: root, mats, parts };
}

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
    const t = this.animT;
    const parts = this.parts;
    // flash / teinte statuts
    const flash = this.hitFlash;
    const frozen = (this.status.frozen || 0) > 0 || (this.status.wet || 0) > 0;
    const burning = (this.status.burning || 0) > 0;
    const stun = this.hasStun;
    for (const m of this.mats) {
      if (flash > 0.01) {
        m.emissive.setRGB(1 * flash, 0.85 * flash, 0.7 * flash);
        m.emissiveIntensity = 1.2;
      } else if (burning) {
        m.emissive.setRGB(0.6, 0.22 + Math.sin(t * 14) * 0.08, 0.05);
        m.emissiveIntensity = 0.7;
      } else if ((this.status.frozen || 0) > 0) {
        m.emissive.setHex(0x66aaff); m.emissiveIntensity = 0.55;
      } else if ((this.status.poison || 0) > 0) {
        m.emissive.setHex(0x2a7a3a); m.emissiveIntensity = 0.45;
      } else {
        const be = m.userData.baseEmissive || 0;
        m.emissive.setHex(be);
        m.emissiveIntensity = gsapLike(m.userData.baseEI || 0, be);
      }
    }
    if (this.bossDef) return; // animé par Bosses.js
    const shape = this.shape;
    const mv = this.moveAmt;
    if (shape === 'slime') {
      if (parts.body) {
        const squash = 1 + Math.sin(t * 5) * 0.07 + Math.abs(Math.sin(t * (6 + mv * 6))) * 0.12 * mv;
        parts.body.scale.set(0.8 / squash, 0.62 * squash, 0.8 / squash);
      }
      return;
    }
    if (shape === 'flying') {
      const bob = Math.sin(t * 3.2) * 0.16;
      this.model.position.y += bob;
      if (parts.wingL) parts.wingL.rotation.z = 0.35 + Math.sin(t * 12) * 0.55;
      if (parts.wingR) parts.wingR.rotation.z = -0.35 - Math.sin(t * 12) * 0.55;
      this.model.rotation.z = Math.sin(t * 2) * 0.06;
      return;
    }
    if (shape === 'dragon') {
      const bob = Math.sin(t * 2.6) * 0.12;
      this.model.position.y += bob;
      if (parts.wingL) parts.wingL.rotation.z = 0.35 + Math.sin(t * 6) * 0.4;
      if (parts.wingR) parts.wingR.rotation.z = -0.35 - Math.sin(t * 6) * 0.4;
      const walk = Math.sin(t * 7) * 0.5 * mv;
      if (parts.legFL) { parts.legFL.rotation.x = walk; parts.legBR.rotation.x = walk; parts.legFR.rotation.x = -walk; parts.legBL.rotation.x = -walk; }
      return;
    }
    if (shape === 'spider') {
      if (parts.legs) {
        for (const leg of parts.legs) {
          const i = leg.userData.legIdx, side = leg.userData.side;
          leg.rotation.x = Math.sin(t * (5 + mv * 8) + i * 1.3 + (side > 0 ? Math.PI : 0)) * (0.1 + mv * 0.35);
        }
      }
      this.model.position.y += Math.abs(Math.sin(t * 5)) * 0.05 * mv;
      return;
    }
    if (shape === 'golem' || shape === 'treant' || shape === 'crab') {
      const walk = Math.sin(t * (4 + mv * 4)) * 0.45 * mv;
      if (parts.legL) { parts.legL.rotation.x = walk; parts.legR.rotation.x = -walk; }
      if (parts.armL) { parts.armL.rotation.x = -walk * 0.6; parts.armR.rotation.x = walk * 0.6; }
      if (parts.clawL) { parts.clawL.rotation.x = 0.2 + Math.sin(t * 5) * 0.15 * (this.aggro ? 1 : 0.3); parts.clawR.rotation.x = 0.2 - Math.sin(t * 5) * 0.15 * (this.aggro ? 1 : 0.3); }
      if (this.aggro) {
        this.model.position.y += Math.abs(Math.sin(t * 6)) * 0.06 * mv;
      }
      return;
    }
    // humanoid
    const walk = Math.sin(t * (5 + mv * 5)) * 0.55 * mv;
    if (parts.legL) { parts.legL.rotation.x = walk; parts.legR.rotation.x = -walk; }
    if (parts.armL) parts.armL.rotation.x = -walk * 0.7;
    if (parts.armR) {
      if (this.state === 'windup') {
        parts.armR.rotation.x = -2.2 + Math.sin(this.stateT * 30) * 0.05;
        parts.armL.rotation.x = -1.8;
      } else {
        parts.armR.rotation.x = walk * 0.7 - (this.state === 'recover' ? 1.2 : 0);
      }
    }
    this.model.position.y += stun ? 0 : Math.abs(Math.sin(t * 5 + 1)) * 0.035 * (0.4 + mv);
  }
}

function gsapLike(baseEI, be) {
  // les matériaux sans émission gardent 0 ; ceux émissifs retrouvent leur intensité de base
  return be ? (baseEI || 0.2) : 0;
}

function elementColor(el) {
  return { fire: 0xff6a2a, water: 0x3aa0ff, ice: 0x9fe8ff, lightning: 0xffe066, wind: 0x9fe8c8, earth: 0xc9a15a, light: 0xfff0b0, dark: 0xb06bff, nature: 0x7dffb0, blood: 0xff4a5a, arcane: 0x9f8fff, gravity: 0x8a7aff, physical: 0xff6644 }[el] || 0xff6644;
}
