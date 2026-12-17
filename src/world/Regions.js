// Arcane Realms — Définition des 7 régions du monde ouvert

import { clamp, smoothstep } from '../core/Utils.js';

export const WORLD = {
  radius: 470,
  chunkSize: 80,
  astralX: 1600,
  astralZ: 1600,
  astralRadius: 145,
  waterLevel: 0,
  dayLength: 420, // secondes pour un cycle complet
};

export const REGIONS = {
  aetheria: {
    id: 'aetheria', name: "Royaume d'Aetheria", tagline: 'Plaines, villages et châteaux', order: 0,
    mapColor: '#4e8f4a', uiColor: '#8fe08a',
    desc: "Le cœur verdoyant du royaume : villages paisibles, château royal et plaines baignées de lumière.",
    palette: { low: 0x3a5f30, mid: 0x53793f, high: 0x7f9a58, rock: 0x767a70, sand: 0xb3a078, accent: 0xe0c070, propTrunk: 0x523a28, propLeaf: 0x336b36, propLeaf2: 0x538a45 },
    sky: { top: 0x2a64ac, horizon: 0xcfe6f4, bottom: 0x93b8cc, fog: 0xa2c2d4, fogDensity: 0.0046, sun: 0xfff0cc, hemiSky: 0xb8d4ff, hemiGround: 0x4a5a3a, ambient: 0x8093aa },
    water: { deep: 0x1d5580, shallow: 0x3c9cc0 },
    weather: ['clear', 'clear', 'clear', 'rain'], baseWeather: 'clear', propDensity: 0.85,
    props: { oak: 0.52, pine: 0.13, rock: 0.22, bush: 0.13 },
    enemies: ['slime', 'goblin', 'wolf'], enemyLevel: [2, 5],
    boss: 'gardien', resources: ['herbe', 'fer', 'bois'], music: 'aetheria',
    levels: [1, 6],
  },
  forest: {
    id: 'forest', name: 'Forêt des Anciens', tagline: 'Arbres gigantesques et magie ancienne', order: 1,
    mapColor: '#1f6b4a', uiColor: '#7fe3a8',
    desc: "Une forêt millénaire où les arbres touchent les cieux. Les esprits sylvestres y gardent des secrets oubliés.",
    palette: { low: 0x1f4a2e, mid: 0x2f6b3f, high: 0x4d8a55, rock: 0x5a6358, sand: 0x6b7a52, accent: 0x9fe8b0, propTrunk: 0x3a2a1c, propLeaf: 0x1f6b3a, propLeaf2: 0x3d9a55 },
    sky: { top: 0x173a3a, horizon: 0x9fd6b8, bottom: 0x6fa58f, fog: 0x7fb79a, fogDensity: 0.011, sun: 0xd8ffe0, hemiSky: 0xa6e6c6, hemiGround: 0x22382a, ambient: 0x6d9a85 },
    water: { deep: 0x14484a, shallow: 0x3a9a8a },
    weather: ['clear', 'rain', 'clear', 'rain'], baseWeather: 'clear', propDensity: 1.25,
    props: { giant: 0.3, pine: 0.3, oak: 0.2, bush: 0.12, rock: 0.08 },
    enemies: ['spider', 'treant', 'sprite'], enemyLevel: [6, 10],
    boss: 'sylvath', resources: ['bois', 'herbe', 'cristal'], music: 'forest',
    levels: [6, 11],
  },
  drakmor: {
    id: 'drakmor', name: 'Montagnes de Drakmor', tagline: 'Cimes enneigées et repaires de dragons', order: 2,
    mapColor: '#7f9bb5', uiColor: '#bfe6ff',
    desc: "Des sommets glacés balayés par les vents. Les dragons y nichent dans des grottes profondes.",
    palette: { low: 0x6f7f93, mid: 0xa9bccf, high: 0xe8f2fb, rock: 0x5c6676, sand: 0xc9d6e2, accent: 0x9fe8ff, propTrunk: 0x3a3a46, propLeaf: 0x7fa8c0, propLeaf2: 0xe8f2fb },
    sky: { top: 0x4a6a9a, horizon: 0xd8e6f4, bottom: 0xaabfd6, fog: 0xc3d6e8, fogDensity: 0.008, sun: 0xeaf4ff, hemiSky: 0xd0e4ff, hemiGround: 0x55606e, ambient: 0x8fa0b8 },
    water: { deep: 0x1c4a72, shallow: 0x6ab8e0 },
    weather: ['snow', 'snow', 'clear', 'storm'], baseWeather: 'snow', propDensity: 0.8,
    props: { pine: 0.55, rock: 0.34, crystal: 0.11 },
    enemies: ['ice_wolf', 'ice_golem', 'dragonling'], enemyLevel: [11, 15],
    boss: 'frostmar', resources: ['fer', 'cristal', 'glace'], music: 'drakmor',
    levels: [11, 16],
  },
  solarys: {
    id: 'solarys', name: 'Désert de Solarys', tagline: 'Ruines antiques et temples oubliés', order: 3,
    mapColor: '#c9a15a', uiColor: '#ffe08a',
    desc: "Un océan de sable brûlant où dorment les vestiges d'une civilisation disparue.",
    palette: { low: 0xc29a5a, mid: 0xdcb672, high: 0xefd39a, rock: 0xa88a62, sand: 0xe6c98e, accent: 0xffd27a, propTrunk: 0x8a6a3a, propLeaf: 0x6fa04a, propLeaf2: 0x3d8a3a },
    sky: { top: 0x3a7ab8, horizon: 0xf6e2b4, bottom: 0xd9b57a, fog: 0xe6cf9f, fogDensity: 0.0075, sun: 0xfff2c8, hemiSky: 0xffe0a8, hemiGround: 0x8a6a3a, ambient: 0xb09a78 },
    water: { deep: 0x1f6a8a, shallow: 0x4ab8c8 },
    weather: ['clear', 'clear', 'sand', 'clear'], baseWeather: 'clear', propDensity: 0.65,
    props: { cactus: 0.42, rock: 0.36, palm: 0.1, dead: 0.12 },
    enemies: ['scarab', 'mummy', 'sand_wraith'], enemyLevel: [16, 20],
    boss: 'khepri', resources: ['or_sable', 'cristal', 'herbe'], music: 'solarys',
    levels: [16, 21],
  },
  cursed: {
    id: 'cursed', name: 'Terres Maudites', tagline: 'Ténèbres, magie noire et ruines', order: 4,
    mapColor: '#4a2f5e', uiColor: '#c58bff',
    desc: "Un territoire dévoré par une malédiction ancienne. La magie noire y déforme tout ce qu'elle touche.",
    palette: { low: 0x2a1f33, mid: 0x3f2e4d, high: 0x5c4670, rock: 0x4a3d55, sand: 0x3a2f45, accent: 0xb06bff, propTrunk: 0x241a2a, propLeaf: 0x4a2a5e, propLeaf2: 0x6a3a8a },
    sky: { top: 0x1a1030, horizon: 0x7a4a8a, bottom: 0x3a2450, fog: 0x4a2f5e, fogDensity: 0.011, sun: 0xd8a0ff, hemiSky: 0xa070d0, hemiGround: 0x1a1022, ambient: 0x705a8a },
    water: { deep: 0x1a1030, shallow: 0x4a2a6a },
    weather: ['embers', 'clear', 'storm', 'embers'], baseWeather: 'embers', propDensity: 0.75,
    props: { dead: 0.5, crystal: 0.2, rock: 0.3 },
    enemies: ['skeleton', 'dark_knight', 'shade'], enemyLevel: [21, 26],
    boss: 'malakar', resources: ['cristal', 'fer', 'os'], music: 'cursed',
    levels: [21, 27],
  },
  azur: {
    id: 'azur', name: "Archipel d'Azur", tagline: 'Îles, plages et océans', order: 5,
    mapColor: '#2f8fa8', uiColor: '#7fe0ff',
    desc: "Des îles luxuriantes entourées d'eaux turquoise. Les pirates et les créatures marines règnent sur l'archipel.",
    palette: { low: 0x1f7a8a, mid: 0xd9c48a, high: 0x6fbf6a, rock: 0x8a8a80, sand: 0xe8d6a0, accent: 0x7fe0ff, propTrunk: 0x6a4a2a, propLeaf: 0x2f9a5a, propLeaf2: 0x4fc070 },
    sky: { top: 0x1f78c8, horizon: 0xd0f4ff, bottom: 0x6ab8e0, fog: 0x9fd8ec, fogDensity: 0.006, sun: 0xffffe8, hemiSky: 0xbfeaff, hemiGround: 0x3a6a7a, ambient: 0x80b0c8 },
    water: { deep: 0x0f5a8a, shallow: 0x2fc0c8 },
    weather: ['clear', 'clear', 'rain', 'clear'], baseWeather: 'clear', propDensity: 0.85,
    props: { palm: 0.55, bush: 0.2, rock: 0.25 },
    enemies: ['crab', 'pirate', 'siren'], enemyLevel: [27, 32],
    boss: 'leviathan', resources: ['coquillage', 'poisson', 'bois'], music: 'azur',
    levels: [27, 33],
  },
  astral: {
    id: 'astral', name: 'Royaume Astral', tagline: "Dimension magique au-delà du monde", order: 6,
    mapColor: '#7f6bff', uiColor: '#c8b8ff',
    desc: "Une dimension suspendue entre les étoiles, forgée par la magie pure. C'est ici que réside Nyxar, l'Écho du Vide.",
    palette: { low: 0x3a2f7a, mid: 0x6a5ab8, high: 0xa698ff, rock: 0x5a4a9a, sand: 0x7a6ac8, accent: 0xd8c8ff, propTrunk: 0x4a3a8a, propLeaf: 0x9f8fe8, propLeaf2: 0xd0c4ff },
    sky: { top: 0x0e0a28, horizon: 0x5a3a9a, bottom: 0x2a1a5a, fog: 0x2f2060, fogDensity: 0.007, sun: 0xe8dcff, hemiSky: 0xc0a8ff, hemiGround: 0x2a1a4a, ambient: 0x8a7ab8 },
    water: { deep: 0x1a1040, shallow: 0x6a4ac8 },
    weather: ['clear', 'embers', 'clear', 'embers'], baseWeather: 'clear', propDensity: 0.7,
    props: { crystal: 0.45, dead: 0.2, rock: 0.35 },
    enemies: ['astral_sentinel', 'void_wisp', 'star_golem'], enemyLevel: [33, 42],
    boss: 'nyxar', resources: ['cristal', 'essence'], music: 'astral',
    levels: [33, 42],
  },
};

export const REGION_IDS = ['aetheria', 'forest', 'drakmor', 'solarys', 'cursed', 'azur', 'astral'];

// Points d'intérêt majeurs (positions fixes, servent aussi à aplanir le terrain)
export const ANCHORS = {
  aetheria: {
    village: { x: 8, z: 44 }, castle: { x: -58, z: -42 }, boss: { x: 78, z: -72 },
    dungeon: { x: -98, z: 62 }, portal: { x: -24, z: -84 }, sanctuary: { x: 20, z: 30 },
  },
  forest: {
    village: { x: -232, z: 26 }, boss: { x: -316, z: -8 }, dungeon: { x: -292, z: -104 }, sanctuary: { x: -236, z: 8 },
  },
  drakmor: {
    village: { x: 176, z: 146 }, boss: { x: 222, z: 238 }, dungeon: { x: 150, z: 260 }, sanctuary: { x: 170, z: 136 },
  },
  solarys: {
    village: { x: -112, z: 198 }, boss: { x: -176, z: 268 }, dungeon: { x: -64, z: 288 }, sanctuary: { x: -116, z: 186 },
  },
  cursed: {
    village: { x: -66, z: -222 }, boss: { x: -132, z: -292 }, dungeon: { x: -228, z: -204 }, sanctuary: { x: -72, z: -212 },
  },
  azur: {
    village: { x: 210, z: -120 }, boss: { x: 312, z: -160 }, dungeon: { x: 250, z: -52 }, sanctuary: { x: 214, z: -112 },
  },
  astral: {
    village: { x: 1600, z: 1652 }, boss: { x: 1600, z: 1618 }, sanctuary: { x: 1600, z: 1652 },
  },
};

// Zones aplaties du terrain : {x, z, r, y, soft}
export const FLAT_ZONES = [];
(function buildFlatZones() {
  const add = (region, p, r, y, soft = 8) => FLAT_ZONES.push({ region, x: p.x, z: p.z, r, y, soft });
  add('aetheria', ANCHORS.aetheria.village, 30, 2.7);
  add('aetheria', ANCHORS.aetheria.castle, 34, 3.2);
  add('aetheria', ANCHORS.aetheria.boss, 26, 3.0);
  add('aetheria', ANCHORS.aetheria.dungeon, 14, 3.0);
  add('aetheria', ANCHORS.aetheria.portal, 14, 3.0);
  add('aetheria', ANCHORS.aetheria.sanctuary, 10, 2.7, 5);
  for (const id of ['forest', 'drakmor', 'solarys', 'cursed', 'azur', 'astral']) {
    const a = ANCHORS[id];
    const ys = { forest: 2.8, drakmor: 10, solarys: 3, cursed: 3, azur: 1.8, astral: 140 };
    add(id, a.village, 24, ys[id]);
    add(id, a.boss, 28, ys[id] + (id === 'azur' ? 0.4 : 0));
    if (a.dungeon) add(id, a.dungeon, 14, ys[id]);
    if (a.sanctuary) add(id, a.sanctuary, 10, ys[id], 5);
  }
})();

// ---------- Découpage régions ----------
const SECTORS = [
  { id: 'azur', start: 290, end: 370 },
  { id: 'drakmor', start: 10, end: 85 },
  { id: 'solarys', start: 85, end: 160 },
  { id: 'forest', start: 160, end: 200 },
  { id: 'cursed', start: 200, end: 290 },
];

export function angleDeg(x, z) {
  let a = (Math.atan2(z, x) * 180) / Math.PI;
  return (a + 360) % 360;
}

export function getRegionId(x, z) {
  const ax = x - WORLD.astralX, az = z - WORLD.astralZ;
  if (ax * ax + az * az < (WORLD.astralRadius + 25) ** 2) return 'astral';
  const r = Math.hypot(x, z);
  if (r <= 155) return 'aetheria';
  const a = angleDeg(x, z);
  for (const s of SECTORS) {
    if (a >= s.start && a < s.end) return s.id;
  }
  return 'azur';
}

// Retourne [{id, w}] avec mélange aux frontières
export function getRegionWeights(x, z) {
  const ax = x - WORLD.astralX, az = z - WORLD.astralZ;
  if (ax * ax + az * az < (WORLD.astralRadius + 25) ** 2) return [{ id: 'astral', w: 1 }];
  const r = Math.hypot(x, z);
  let outer = [{ id: getOuterSector(x, z), w: 1 }];
  // mélange près des frontières de secteurs
  const a = angleDeg(x, z);
  const BLEND = 6;
  for (let i = 0; i < SECTORS.length; i++) {
    const s = SECTORS[i];
    for (const edge of [s.start, s.end]) {
      let d = a - edge;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      if (Math.abs(d) < BLEND) {
        const other = edge === s.start ? SECTORS[(i + SECTORS.length - 1) % SECTORS.length] : SECTORS[(i + 1) % SECTORS.length];
        const t = (d + BLEND) / (2 * BLEND); // 0..1
        outer = [{ id: s.id, w: t }, { id: other.id, w: 1 - t }];
      }
    }
  }
  const wOut = smoothstep(142, 166, r);
  if (wOut <= 0) return [{ id: 'aetheria', w: 1 }];
  if (wOut >= 1) return outer;
  return [{ id: 'aetheria', w: 1 - wOut }, ...outer.map(o => ({ id: o.id, w: o.w * wOut }))];
}

function getOuterSector(x, z) {
  const a = angleDeg(x, z);
  for (const s of SECTORS) if (a >= s.start && a < s.end) return s.id;
  return 'azur';
}

export function inWorldBounds(x, z) {
  const ax = x - WORLD.astralX, az = z - WORLD.astralZ;
  if (ax * ax + az * az < (WORLD.astralRadius - 12) ** 2) return true;
  return Math.hypot(x, z) <= WORLD.radius;
}

export function clampToWorld(x, z) {
  // Empêche de sortir de l'île astrale ou du cercle du monde
  const ax = x - WORLD.astralX, az = z - WORLD.astralZ;
  const ad = Math.hypot(ax, az);
  if (ad < 500) {
    const maxR = WORLD.astralRadius - 14;
    if (ad > maxR) { const k = maxR / ad; return { x: WORLD.astralX + ax * k, z: WORLD.astralZ + az * k, blocked: true }; }
    return { x, z, blocked: false };
  }
  const r = Math.hypot(x, z);
  if (r > WORLD.radius) { const k = WORLD.radius / r; return { x: x * k, z: z * k, blocked: true }; }
  return { x, z, blocked: false };
}

export function regionColor(id) {
  return REGIONS[id] ? REGIONS[id].mapColor : '#888';
}

export function regionLevelRange(id) {
  return REGIONS[id] ? REGIONS[id].levels : [1, 3];
}

export function scaleEnemyLevel(level, regionId) {
  const [lo, hi] = regionLevelRange(regionId);
  return clamp(level, lo, hi);
}
