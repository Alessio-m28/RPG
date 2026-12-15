// Arcane Realms — Placement des structures, coffres, ressources et donjons

import { ANCHORS, REGIONS, WORLD } from './Regions.js';
import { seededRandom, hashString } from '../core/Utils.js';

export const STRUCTURES = [];
const add = (type, region, x, z, extra = {}) => {
  const id = `${type}_${region}_${Math.round(x)}_${Math.round(z)}${extra.suffix || ''}`;
  const st = Object.assign({ id, type, region, x, z, rot: 0 }, extra);
  STRUCTURES.push(st);
  return st;
};

// ---------------------------------------------------------------- VILLAGES
export const VILLAGES = {
  aetheria: {
    name: 'Aubéclat', region: 'aetheria', x: ANCHORS.aetheria.village.x, z: ANCHORS.aetheria.village.z,
    houses: [
      { dx: -11, dz: -4, w: 8, d: 6, h: 4.2, rot: 0.2, roof: 0 },
      { dx: 10, dz: -6, w: 7, d: 6, h: 4.0, rot: -0.25, roof: 1 },
      { dx: -12, dz: 11, w: 7, d: 5, h: 3.8, rot: -0.15, roof: 0 },
      { dx: 11, dz: 10, w: 8, d: 6, h: 4.4, rot: 0.12, roof: 1 },
      { dx: 0, dz: -15, w: 11, d: 7, h: 5.4, rot: 0, roof: 2 },
      { dx: -24, dz: 2, w: 6, d: 5, h: 3.6, rot: 1.45, roof: 0 },
    ],
    well: { dx: 0, dz: 5 }, board: { dx: 6.5, dz: 6 },
  },
  forest: {
    name: 'Refuge des Racines', region: 'forest', x: ANCHORS.forest.village.x, z: ANCHORS.forest.village.z,
    houses: [
      { dx: -8, dz: -4, w: 7, d: 5, h: 3.8, rot: 0.2, roof: 1 },
      { dx: 8, dz: -5, w: 6, d: 5, h: 3.6, rot: -0.2, roof: 1 },
      { dx: 0, dz: -14, w: 9, d: 6, h: 4.8, rot: 0, roof: 2 },
      { dx: -9, dz: 9, w: 6, d: 5, h: 3.4, rot: 0.5, roof: 0 },
    ],
    well: { dx: 1, dz: 4 }, board: { dx: 5, dz: 6 },
  },
  drakmor: {
    name: 'Pierrail', region: 'drakmor', x: ANCHORS.drakmor.village.x, z: ANCHORS.drakmor.village.z,
    houses: [
      { dx: -8, dz: -3, w: 7, d: 5, h: 4.2, rot: 0.1, roof: 1 },
      { dx: 8, dz: -4, w: 7, d: 5, h: 4.0, rot: -0.1, roof: 1 },
      { dx: 0, dz: -13, w: 9, d: 6, h: 5.2, rot: 0, roof: 0 },
    ],
    well: { dx: 0, dz: 4 }, board: { dx: 5, dz: 6 },
  },
  solarys: {
    name: "Oasis d'Ambre", region: 'solarys', x: ANCHORS.solarys.village.x, z: ANCHORS.solarys.village.z,
    houses: [
      { dx: -9, dz: -3, w: 7, d: 5, h: 3.6, rot: 0.2, roof: 0 },
      { dx: 9, dz: -4, w: 7, d: 5, h: 3.8, rot: -0.2, roof: 0 },
      { dx: 0, dz: -13, w: 10, d: 6, h: 4.6, rot: 0, roof: 2 },
      { dx: 10, dz: 8, w: 6, d: 5, h: 3.4, rot: 0.35, roof: 0 },
    ],
    well: { dx: 0, dz: 4 }, board: { dx: 5, dz: 6 },
  },
  cursed: {
    name: 'Camp des Veilleurs', region: 'cursed', x: ANCHORS.cursed.village.x, z: ANCHORS.cursed.village.z,
    houses: [
      { dx: -7, dz: -4, w: 6, d: 5, h: 3.6, rot: 0.15, roof: 1 },
      { dx: 8, dz: -3, w: 6, d: 5, h: 3.4, rot: -0.2, roof: 1 },
      { dx: 0, dz: -12, w: 8, d: 6, h: 4.4, rot: 0, roof: 0 },
    ],
    well: { dx: 0, dz: 4 }, board: { dx: 5, dz: 6 },
  },
  azur: {
    name: 'Port-Azur', region: 'azur', x: ANCHORS.azur.village.x, z: ANCHORS.azur.village.z,
    houses: [
      { dx: -9, dz: -3, w: 7, d: 5, h: 3.8, rot: 0.2, roof: 0 },
      { dx: 9, dz: -4, w: 7, d: 5, h: 3.6, rot: -0.15, roof: 1 },
      { dx: 0, dz: -13, w: 10, d: 6, h: 4.8, rot: 0, roof: 2 },
      { dx: -10, dz: 9, w: 6, d: 5, h: 3.4, rot: 0.4, roof: 0 },
      { dx: 11, dz: 8, w: 6, d: 5, h: 3.4, rot: -0.3, roof: 0 },
    ],
    well: { dx: 0, dz: 5 }, board: { dx: 6, dz: 7 },
  },
  astral: {
    name: 'Sanctuaire Céleste', region: 'astral', x: ANCHORS.astral.village.x, z: ANCHORS.astral.village.z,
    houses: [], well: null, board: null,
  },
};

for (const [rid, v] of Object.entries(VILLAGES)) {
  v.houses.forEach((h, i) => {
    add('house', rid, v.x + h.dx, v.z + h.dz, { rot: h.rot, w: h.w, d: h.d, h: h.h, roof: h.roof, suffix: `_${i}` });
  });
  if (v.well) add('well', rid, v.x + v.well.dx, v.z + v.well.dz);
  if (v.board) add('board', rid, v.x + v.board.dx, v.z + v.board.dz, { rot: -0.4 });
}

// ---------------------------------------------------------------- CHÂTEAU, TOURS, RUINES, CAMPS
add('castle', 'aetheria', ANCHORS.aetheria.castle.x, ANCHORS.aetheria.castle.z, { rot: 0.25, name: "Château d'Aetheria" });

export const TOWERS = [
  { region: 'aetheria', x: 122, z: 78, name: 'Tour du Sage' },
  { region: 'forest', x: -198, z: -128, name: 'Tour des Murmures' },
  { region: 'drakmor', x: 286, z: 128, name: 'Tour de Givre' },
  { region: 'solarys', x: -236, z: 226, name: 'Tour du Soleil' },
  { region: 'cursed', x: -72, z: -330, name: 'Tour des Ombres' },
  { region: 'azur', x: 292, z: -38, name: 'Phare d’Azur' },
];
for (const t of TOWERS) add('tower', t.region, t.x, t.z, { name: t.name });

export const CAMPS = [
  { region: 'aetheria', x: 44, z: 10, enemy: 'goblin' },
  { region: 'forest', x: -272, z: -40, enemy: 'spider' },
  { region: 'drakmor', x: 132, z: 196, enemy: 'ice_wolf' },
  { region: 'solarys', x: -150, z: 232, enemy: 'scarab' },
  { region: 'cursed', x: -170, z: -238, enemy: 'skeleton' },
  { region: 'azur', x: 246, z: -88, enemy: 'crab' },
];
for (const c of CAMPS) add('camp', c.region, c.x, c.z, { enemyType: c.enemy });

export const RUINS = [
  { region: 'aetheria', x: 60, z: 108 }, { region: 'aetheria', x: -108, z: 20 },
  { region: 'forest', x: -256, z: -64 }, { region: 'forest', x: -212, z: 70 },
  { region: 'drakmor', x: 244, z: 180 }, { region: 'drakmor', x: 128, z: 238 },
  { region: 'solarys', x: -92, z: 250 }, { region: 'solarys', x: -196, z: 210 },
  { region: 'cursed', x: -100, z: -258 }, { region: 'cursed', x: -190, z: -168 },
  { region: 'azur', x: 178, z: -162 }, { region: 'azur', x: 274, z: -100 },
];
RUINS.forEach((r, i) => add('ruin', r.region, r.x, r.z, { rot: (i * 1.37) % 6.28 }));

// ---------------------------------------------------------------- SANCTUAIRES, DONJONS, PORTAIL, AUTELS
for (const rid of Object.keys(ANCHORS)) {
  const a = ANCHORS[rid];
  if (a.sanctuary) add('sanctuary', rid, a.sanctuary.x, a.sanctuary.z, { name: rid === 'aetheria' ? 'Sanctuaire de l’Aube' : `Sanctuaire de ${REGIONS[rid].name}` });
  if (a.boss) add('boss_altar', rid, a.boss.x, a.boss.z, { bossId: REGIONS[rid].boss });
  if (a.dungeon) add('dungeon_gate', rid, a.dungeon.x, a.dungeon.z, { dungeonId: rid, rot: 0 });
}
add('portal_astral', 'aetheria', ANCHORS.aetheria.portal.x, ANCHORS.aetheria.portal.z, { name: 'Portail Astral', rot: 0 });

// ---------------------------------------------------------------- COFFRES
const CHEST_POSITIONS = [
  ['aetheria', 30, 92, 0], ['aetheria', -82, 12, 1], ['aetheria', 96, -30, 2],
  ['forest', -300, 40, 0], ['forest', -262, -140, 1], ['forest', -190, 10, 2],
  ['drakmor', 196, 120, 0], ['drakmor', 250, 270, 1], ['drakmor', 170, 282, 2],
  ['solarys', -100, 222, 0], ['solarys', -200, 300, 1], ['solarys', -40, 262, 2],
  ['cursed', -86, -246, 0], ['cursed', -250, -226, 1], ['cursed', -160, -310, 2],
  ['azur', 190, -100, 0], ['azur', 330, -150, 1], ['azur', 232, -30, 2],
  ['astral', 1640, 1660, 1], ['astral', 1560, 1640, 2], ['astral', 1632, 1580, 2],
];
CHEST_POSITIONS.forEach(([region, x, z, boost], i) => {
  const lvl = REGIONS[region].levels[0] + boost * 2;
  add('chest', region, x, z, { suffix: `_${i}`, chestLevel: lvl, rarityBoost: 0.15 + boost * 0.25, hidden: i % 4 === 3 });
});

// ---------------------------------------------------------------- RESSOURCES (récoltables)
const RESOURCE_NODES = [];
for (const [rid, reg] of Object.entries(REGIONS)) {
  if (rid === 'astral') continue;
  const rng = seededRandom(hashString('res_' + rid));
  const anchor = ANCHORS[rid];
  const center = rid === 'aetheria' ? { x: 20, z: 26 } : anchor.village;
  const count = 12;
  for (let i = 0; i < count; i++) {
    const resId = reg.resources[i % reg.resources.length];
    let x, z;
    if (rid === 'azur') {
      // autour des îles principales
      const base = i % 2 === 0 ? anchor.village : ANCHORS[rid].boss;
      const ang = rng() * Math.PI * 2, rad = 8 + rng() * 18;
      x = base.x + Math.cos(ang) * rad; z = base.z + Math.sin(ang) * rad;
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = rid === 'aetheria' ? 28 + rng() * 95 : 90 + rng() * 150;
      x = center.x + Math.cos(ang) * rad; z = center.z + Math.sin(ang) * rad;
    }
    RESOURCE_NODES.push({ id: `resnode_${rid}_${i}`, region: rid, x, z, resource: resId });
  }
}
export { RESOURCE_NODES };

// lieux d'intérêt pour la carte du monde
export const POI_MARKERS = [
  { id: 'village_aetheria', region: 'aetheria', x: ANCHORS.aetheria.village.x, z: ANCHORS.aetheria.village.z, name: 'Aubéclat', kind: 'village' },
  { id: 'castle', region: 'aetheria', x: ANCHORS.aetheria.castle.x, z: ANCHORS.aetheria.castle.z, name: "Château d'Aetheria", kind: 'castle' },
  { id: 'portal', region: 'aetheria', x: ANCHORS.aetheria.portal.x, z: ANCHORS.aetheria.portal.z, name: 'Portail Astral', kind: 'portal' },
  ...Object.entries(ANCHORS).filter(([id]) => id !== 'aetheria' && id !== 'astral').flatMap(([id, a]) => [
    { id: `village_${id}`, region: id, x: a.village.x, z: a.village.z, name: VILLAGES[id].name, kind: 'village' },
    { id: `boss_${id}`, region: id, x: a.boss.x, z: a.boss.z, name: 'Antre du boss', kind: 'boss' },
    ...(a.dungeon ? [{ id: `dungeon_${id}`, region: id, x: a.dungeon.x, z: a.dungeon.z, name: 'Donjon', kind: 'dungeon' }] : []),
  ]),
  { id: 'sanctuaire_astral', region: 'astral', x: ANCHORS.astral.village.x, z: ANCHORS.astral.village.z, name: 'Sanctuaire Céleste', kind: 'village' },
  { id: 'boss_astral', region: 'astral', x: ANCHORS.astral.boss.x, z: ANCHORS.astral.boss.z, name: 'Nyxar', kind: 'boss' },
];

// ---------------------------------------------------------------- DONJONS
export const DUNGEONS = {
  aetheria: {
    id: 'aetheria', name: "Crypte d'Aubéclat", region: 'aetheria', level: 5, npc: 'ancien_gardien',
    desc: "Une crypte oubliée sous les plaines, hantée par des goules et leur gardien.",
    waves: [['goblin', 'wolf', 'goblin'], ['skeleton', 'skeleton', 'goblin'], ['dark_knight']],
    rewards: { gold: 160, xp: 180, tickets: 1, lootBoost: 0.35 },
  },
  forest: {
    id: 'forest', name: 'Sanctuaire des Racines', region: 'forest', level: 10, npc: 'hermite',
    desc: "Un temple racinaire envahi par les araignées et les esprits corrompus.",
    waves: [['spider', 'spider', 'sprite'], ['treant', 'spider', 'spider'], ['treant']],
    rewards: { gold: 300, xp: 380, tickets: 1, lootBoost: 0.4 },
  },
  drakmor: {
    id: 'drakmor', name: 'Grotte de Givre', region: 'drakmor', level: 15, npc: 'chasseur',
    desc: "Une caverne de glace où nichent les rejetons dragons.",
    waves: [['ice_wolf', 'ice_wolf', 'ice_golem'], ['dragonling', 'ice_wolf', 'ice_wolf'], ['ice_golem']],
    rewards: { gold: 500, xp: 700, tickets: 1, lootBoost: 0.45 },
  },
  solarys: {
    id: 'solarys', name: 'Crypte des Pharaons', region: 'solarys', level: 20, npc: 'nomade',
    desc: "Un tombeau scellé rempli de pièges et de morts-vivants.",
    waves: [['scarab', 'scarab', 'mummy'], ['mummy', 'sand_wraith', 'scarab'], ['mummy']],
    rewards: { gold: 750, xp: 1150, tickets: 2, lootBoost: 0.5 },
  },
  cursed: {
    id: 'cursed', name: 'Forteresse Maudite', region: 'cursed', level: 26, npc: 'veilleur',
    desc: "La citadelle des chevaliers déchus, saturée de magie noire.",
    waves: [['skeleton', 'skeleton', 'shade'], ['dark_knight', 'skeleton', 'shade'], ['dark_knight']],
    rewards: { gold: 1050, xp: 1700, tickets: 2, lootBoost: 0.55 },
  },
  azur: {
    id: 'azur', name: "Épave du Léviathan", region: 'azur', level: 32, npc: 'capitaine',
    desc: "Une épave fantôme hantée par les créatures des profondeurs.",
    waves: [['crab', 'crab', 'siren'], ['pirate', 'pirate', 'siren'], ['pirate']],
    rewards: { gold: 1500, xp: 2500, tickets: 2, lootBoost: 0.6 },
  },
};

// position du centre de chaque donjon (zone isolée loin du monde)
export const DUNGEON_ORIGIN = { x: 1200, z: -1300, y: 40, spacing: 120 };
export function dungeonCenter(id) {
  const keys = Object.keys(DUNGEONS);
  const idx = Math.max(0, keys.indexOf(id));
  return { x: DUNGEON_ORIGIN.x + idx * DUNGEON_ORIGIN.spacing, y: DUNGEON_ORIGIN.y, z: DUNGEON_ORIGIN.z };
}
