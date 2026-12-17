// Arcane Realms — Monde ouvert : terrain par chunks, props instanciés, structures, météo, cycle jour/nuit

import * as THREE from '../vendor/three.module.js';
import { WORLD, REGIONS, FLAT_ZONES, ANCHORS, getRegionId, getRegionWeights, clampToWorld } from './Regions.js';
import { STRUCTURES, RESOURCE_NODES, DUNGEONS, dungeonCenter, VILLAGES } from './Structures.js';
import {
  createSkyMaterial, createWaterMaterial, createPortalMaterial, createFlameMaterial,
  createGlowMaterial, makeMagicCircle,
} from '../shaders/Shaders.js';
import { clamp, lerp, smoothstep, fbm, noise2, hash2, seededRandom, hashString, rand, mixColor } from '../core/Utils.js';
import { RESOURCES } from '../inventory/Items.js';
import { getMicroNormal, getGrassTexture, pbrMaterial, applyWind, updateWindTime } from '../gfx/Materials.js';

// ------------------------------------------------------------ FONCTIONS DE TERRAIN
function regionHeight(id, x, z) {
  const n = fbm(x * 0.011 + 3.1, z * 0.011 - 2.3, 4);
  const n2 = fbm(x * 0.047 - 13.7, z * 0.047 + 8.1, 3);
  switch (id) {
    case 'aetheria': return 3.0 + n * 7 + n2 * 1.4;
    case 'forest': {
      const lake = smoothstep(0.58, 0.72, fbm(x * 0.02 + 51.3, z * 0.02 + 22.7, 3)) * 12;
      return 3.0 + n * 8 + n2 * 2.2 - lake;
    }
    case 'drakmor': {
      const ridge = 1 - Math.abs(fbm(x * 0.017 + 5.1, z * 0.017 - 7.9, 3) * 2 - 1);
      return 6.0 + n * 9 + Math.pow(ridge, 2.4) * 34 + n2 * 1.6;
    }
    case 'solarys': return 2.2 + n * 4.5 + Math.sin(x * 0.07 + n * 5.0) * 0.7 + n2 * 1.2;
    case 'cursed': {
      const ridge = 1 - Math.abs(fbm(x * 0.021 - 5.1, z * 0.021 + 3.9, 3) * 2 - 1);
      return 2.4 + n * 7 + n2 * 3.2 + Math.pow(ridge, 4) * 5;
    }
    case 'azur': {
      const v = fbm(x * 0.016 + 9.1, z * 0.016 - 4.4, 4);
      return (v - 0.47) * 26 + n2 * 1.3;
    }
    case 'astral': return 140 + (n - 0.5) * 3;
  }
  return 3;
}

export function getTerrainHeight(x, z) {
  // zone des donjons
  if (z < -900 && x > 900) return 40;
  const ws = getRegionWeights(x, z);
  let h = 0;
  for (const w of ws) h += regionHeight(w.id, x, z) * w.w;
  for (const zone of FLAT_ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.r + zone.soft) {
      const k = smoothstep(zone.r, zone.r + zone.soft, d);
      h = lerp(zone.y, h, k);
    }
  }
  const da = Math.hypot(x - WORLD.astralX, z - WORLD.astralZ);
  if (da < 200) h -= smoothstep(128, 160, da) * 36;
  return h;
}

const inFlatZone = (x, z, margin = 2) => {
  for (const zone of FLAT_ZONES) {
    if (Math.abs(x - zone.x) < zone.r + margin && Math.abs(z - zone.z) < zone.r + margin) {
      if (Math.hypot(x - zone.x, z - zone.z) < zone.r + margin) return true;
    }
  }
  return false;
};

// ------------------------------------------------------------ PROPS
const PROP_PARTS = {
  oak: [
    { geo: 'trunk', mat: 'trunk', pos: [0, 1.3, 0], rot: [0, 0, 0], scale: [1, 1, 1] },
    { geo: 'canopy', mat: 'leaf', pos: [0, 3.3, 0], rot: [0, 0.3, 0], scale: [1.25, 1.2, 1.25] },
    { geo: 'canopy', mat: 'leaf2', pos: [0.75, 2.9, 0.3], rot: [0, 1.1, 0], scale: [0.82, 0.8, 0.82] },
  ],
  pine: [
    { geo: 'trunk', mat: 'trunk', pos: [0, 1.0, 0], rot: [0, 0, 0], scale: [0.72, 0.8, 0.72] },
    { geo: 'cone1', mat: 'leaf', pos: [0, 2.5, 0], rot: [0, 0, 0], scale: [1, 1, 1] },
    { geo: 'cone2', mat: 'leaf2', pos: [0, 3.7, 0], rot: [0, 0.4, 0], scale: [1, 1, 1] },
    { geo: 'cone3', mat: 'leaf', pos: [0, 4.8, 0], rot: [0, 0.8, 0], scale: [1, 1, 1] },
  ],
  giant: [
    { geo: 'trunkGiant', mat: 'trunk', pos: [0, 5.6, 0], rot: [0, 0, 0], scale: [1, 0.95, 1] },
    { geo: 'bigCanopy', mat: 'leaf', pos: [0, 12.5, 0], rot: [0, 0.2, 0], scale: [3.2, 2.6, 3.2] },
    { geo: 'bigCanopy', mat: 'leaf2', pos: [2.8, 10.8, 1.0], rot: [0, 1.2, 0], scale: [2.2, 1.9, 2.2] },
    { geo: 'bigCanopy', mat: 'leaf', pos: [-2.6, 11.0, -1.4], rot: [0, 2.4, 0], scale: [2.0, 1.8, 2.0] },
    { geo: 'bigCanopy', mat: 'leaf2', pos: [0.5, 14.4, -0.6], rot: [0, 0.6, 0], scale: [1.9, 1.6, 1.9] },
  ],
  dead: [
    { geo: 'trunk', mat: 'trunk', pos: [0, 1.3, 0], rot: [0.06, 0, 0.08], scale: [0.75, 1.1, 0.75] },
    { geo: 'trunk', mat: 'trunk', pos: [0.55, 2.6, 0.1], rot: [0, 0, -0.9], scale: [0.3, 0.65, 0.3] },
    { geo: 'trunk', mat: 'trunk', pos: [-0.5, 2.3, -0.15], rot: [0.2, 0, 0.8], scale: [0.28, 0.55, 0.28] },
  ],
  cactus: [
    { geo: 'cactus', mat: 'cactus', pos: [0, 1.3, 0], rot: [0, 0, 0], scale: [1, 1, 1] },
    { geo: 'cactus', mat: 'cactus', pos: [0.62, 1.75, 0], rot: [0, 0, -1.15], scale: [0.55, 0.5, 0.55] },
    { geo: 'cactus', mat: 'cactus', pos: [-0.55, 2.05, 0.05], rot: [0, 0, 1.15], scale: [0.5, 0.42, 0.5] },
  ],
  palm: [
    { geo: 'trunk', mat: 'trunk', pos: [0, 2.6, 0], rot: [0.12, 0, 0.06], scale: [0.62, 2.0, 0.62] },
    { geo: 'canopy', mat: 'leaf', pos: [0.4, 5.5, 0.2], rot: [0, 0, 0], scale: [1.7, 0.32, 1.7] },
    { geo: 'canopy', mat: 'leaf2', pos: [1.4, 5.2, 0.4], rot: [0, 0, 0], scale: [1.2, 0.28, 0.9] },
    { geo: 'canopy', mat: 'leaf', pos: [-0.7, 5.25, -0.3], rot: [0, 0, 0], scale: [1.15, 0.28, 0.9] },
  ],
  rock: [
    { geo: 'rock', mat: 'rock', pos: [0, 0.45, 0], rot: [0, 0, 0], scale: [1, 0.85, 1] },
  ],
  crystal: [
    { geo: 'crystal', mat: 'crystal', pos: [0, 1.0, 0], rot: [0, 0, 0.1], scale: [1.2, 1.7, 1.2] },
    { geo: 'crystal', mat: 'crystal', pos: [0.6, 0.55, 0.2], rot: [0.3, 0.5, 0.35], scale: [0.65, 0.85, 0.65] },
    { geo: 'crystal', mat: 'crystal', pos: [-0.5, 0.5, -0.2], rot: [-0.2, 0.9, -0.4], scale: [0.5, 0.75, 0.5] },
  ],
  bush: [
    { geo: 'bush', mat: 'leaf', pos: [0, 0.45, 0], rot: [0, 0, 0], scale: [1, 0.85, 1] },
    { geo: 'bush', mat: 'leaf2', pos: [0.5, 0.35, 0.2], rot: [0, 0.6, 0], scale: [0.7, 0.65, 0.7] },
  ],
};

const PROP_COLLIDER = { oak: 0.5, pine: 0.4, giant: 1.35, dead: 0.4, cactus: 0.45, palm: 0.45, rock: 0.85, crystal: 0.65, bush: 0 };

// ------------------------------------------------------------ CLASSE WORLD
export class World {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.chunks = new Map();
    this.queue = [];
    this.colliders = [];
    this.interactables = [];
    this.dungeonInteractables = [];
    this.fireLights = [];
    this.inDungeon = null;
    this.dungeonGroup = null;
    this.dungeonCenter = null;
    this.regionId = 'aetheria';
    this.time = 0.30; // 0 minuit, 0.25 lever, 0.5 midi, 0.75 coucher
    this.dayLength = WORLD.dayLength;
    this.weather = 'clear';
    this.weatherTimer = 50;
    this.chunkRadius = 2;
    this.shadows = false;
    this._lastCx = null; this._lastCz = null;
    this.queued = new Set();
    this.matCache = new Map();
    this.regionMat = {};
    this._tmpColor = new THREE.Color();
    this._cA = new THREE.Color();
    this._cB = new THREE.Color();
    this.fireTime = 0;

    // --- géométries partagées
    const G = (this.geos = {
      trunk: new THREE.CylinderGeometry(0.22, 0.34, 2.6, 6),
      trunkGiant: new THREE.CylinderGeometry(0.9, 1.5, 12, 7),
      bigCanopy: new THREE.IcosahedronGeometry(1.5, 2),
      canopy: new THREE.IcosahedronGeometry(1.45, 1),
      cone1: new THREE.ConeGeometry(1.35, 2.4, 10),
      cone2: new THREE.ConeGeometry(1.0, 2.0, 9),
      cone3: new THREE.ConeGeometry(0.68, 1.6, 9),
      rock: new THREE.DodecahedronGeometry(1, 1),
      crystal: new THREE.OctahedronGeometry(0.75, 0),
      bush: new THREE.IcosahedronGeometry(0.7, 1),
      grass: (() => { const g = new THREE.PlaneGeometry(0.62, 0.56, 1, 2); g.translate(0, 0.28, 0); return g; })(),
      cactus: new THREE.CylinderGeometry(0.3, 0.4, 2.6, 6),
      box: new THREE.BoxGeometry(1, 1, 1),
      cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
      cone4: new THREE.ConeGeometry(1, 1, 4),
      sphere: new THREE.IcosahedronGeometry(0.5, 1),
      plane: new THREE.PlaneGeometry(1, 1),
    });

    const tn = getMicroNormal().clone();
    tn.needsUpdate = true;
    tn.wrapS = tn.wrapT = THREE.RepeatWrapping;
    tn.repeat.set(26, 26);
    this.terrainMat = pbrMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, normalMap: tn, normalScale: 1.1, envMapIntensity: 0.32 });
    this.grassMat = applyWind(pbrMaterial({ map: getGrassTexture(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9, metalness: 0, normalMap: null, envMapIntensity: 0.25 }), 0.34, 0.05);

    this._initEnvironment();
    this._indexStructures();
  }

  // ------------------------------------------------ ENVIRONNEMENT
  _initEnvironment() {
    const scene = this.scene;
    // ciel
    this.skyMat = createSkyMaterial();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    // eau
    this.waterMat = createWaterMaterial();
    this.waterGeo = new THREE.PlaneGeometry(1300, 1300, 70, 70);
    this.waterGeo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.water.position.y = WORLD.waterLevel - 0.05;
    this.water.frustumCulled = false;
    this.water.renderOrder = 1;
    scene.add(this.water);

    // lumières
    this.sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
    this.sun.castShadow = false;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -62; this.sun.shadow.camera.right = 62;
    this.sun.shadow.camera.top = 62; this.sun.shadow.camera.bottom = -62;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.035;
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x445533, 1.2);
    scene.add(this.hemi);
    this.sunDir = new THREE.Vector3(0.5, 0.7, 0.4).normalize();
    this.moonDir = new THREE.Vector3(-0.5, 0.8, -0.4).normalize();
    scene.fog = new THREE.FogExp2(0xa9cbdd, 0.006);

    this.applyQuality(this.game.settings.quality);
    this.setWeather(REGIONS.aetheria.baseWeather, true);
  }

  applyQuality(q) {
    this.chunkRadius = q === 'high' ? 3 : 2;
    const wantShadow = q !== 'low';
    if (wantShadow !== this.shadows) {
      this.shadows = wantShadow;
      this.sun.castShadow = wantShadow;
      if (wantShadow) {
        this.sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
        if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
        for (const ch of this.chunks.values()) {
          if (ch.terrain) ch.terrain.receiveShadow = true;
          for (const p of ch.props || []) if (p.isInstancedMesh) p.castShadow = q === 'high' || true;
        }
      }
    }
    this._lastCx = null;
    if (this.game.player) this.queue = [];
    this.queued.clear();
    if (this.game.player) this.updateChunks(this.game.player.position.x, this.game.player.position.z, false);
  }

  setWeather(type, silent = false) {
    this.weather = type;
    if (this.game.fx) this.game.fx.weather.setMode(type);
    if (!silent && this.game.audio) this.game.audio.setWeather(type);
  }

  // ------------------------------------------------ ACCÈS TERRAIN
  getHeight(x, z) { return getTerrainHeight(x, z); }
  getRegionId(x, z) { return this.inDungeon ? this.regionId : getRegionId(x, z); }
  getRegion(x, z) { return REGIONS[this.getRegionId(x, z)] || REGIONS.aetheria; }
  canWalk(x, z) {
    if (this.inDungeon) return true;
    const h = this.getHeight(x, z);
    return h > -1.4;
  }

  resolveCollisions(pos, radius = 0.45) {
    for (const c of this.colliders) {
      if (c.off) continue;
      if (c.type === 'circle') {
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + radius;
        if (d < min) {
          if (d < 0.0001) { pos.x += min; }
          else { const k = (min - d) / d; pos.x += dx * k; pos.z += dz * k; }
        }
      } else {
        const cos = Math.cos(c.rot || 0), sin = Math.sin(c.rot || 0);
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const lx = dx * cos + dz * sin;
        const lz = -dx * sin + dz * cos;
        const hx = c.hx + radius, hz = c.hz + radius;
        if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
          const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
          let nlx = lx, nlz = lz;
          if (px < pz) nlx = (lx >= 0 ? 1 : -1) * hx; else nlz = (lz >= 0 ? 1 : -1) * hz;
          pos.x = c.x + nlx * cos - nlz * sin;
          pos.z = c.z + nlx * sin + nlz * cos;
        }
      }
    }
  }

  // ------------------------------------------------ INDEX STRUCTURES
  _indexStructures() {
    const cs = WORLD.chunkSize;
    this.structByChunk = new Map();
    const push = (cx, cz, st) => {
      const key = `${cx},${cz}`;
      if (!this.structByChunk.has(key)) this.structByChunk.set(key, { structures: [], resources: [] });
      const bucket = this.structByChunk.get(key);
      if (st._resource) bucket.resources.push(st); else bucket.structures.push(st);
    };
    for (const st of STRUCTURES) {
      // les grandes structures (château) débordent : on les indexe dans leur chunk central
      push(Math.floor(st.x / cs), Math.floor(st.z / cs), st);
    }
    for (const rn of RESOURCE_NODES) {
      const h = getTerrainHeight(rn.x, rn.z);
      if (h < 0.3) continue;
      push(Math.floor(rn.x / cs), Math.floor(rn.z / cs), Object.assign({ _resource: true }, rn));
    }
  }

  // Matériaux
  mat(key, hex, opts) {
    const k = 's' + key + '_' + hex + (opts ? JSON.stringify(opts) : '');
    if (!this.matCache.has(k)) {
      const o = Object.assign({}, opts || {});
      const m = pbrMaterial(Object.assign({ color: hex, roughness: 0.74, metalness: 0.02, normalScale: 0.32, envMapIntensity: 0.6 }, o));
      this.matCache.set(k, m);
    }
    return this.matCache.get(k);
  }
  regionMats(regionId) {
    if (this.regionMat[regionId]) return this.regionMat[regionId];
    const pal = REGIONS[regionId].palette;
    const m = {
      trunk: this.mat('ptrunk', pal.propTrunk),
      leaf: this.mat('pleaf', pal.propLeaf),
      leaf2: this.mat('pleaf2', pal.propLeaf2),
      rock: this.mat('prock', pal.rock),
      crystal: this.mat('pcrystal', pal.accent, { emissive: pal.accent, emissiveIntensity: 0.85 }),
      cactus: this.mat('pcactus', 0x4f8a4a),
      roofA: this.mat('proofA', mixColor(pal.accent, 0x3a2418, 0.45)),
      roofB: this.mat('proofB', mixColor(pal.high, 0x2a2a3a, 0.55)),
      roofC: this.mat('proofC', mixColor(pal.mid, 0x5a2a2a, 0.35)),
    };
    applyWind(m.leaf, 0.16, 0.85);
    applyWind(m.leaf2, 0.2, 0.75);
    this.regionMat[regionId] = m;
    return m;
  }

  // ------------------------------------------------ CHUNKS
  updateChunks(px, pz, immediate = false) {
    if (this.inDungeon) return;
    const cs = WORLD.chunkSize;
    const cx = Math.floor(px / cs), cz = Math.floor(pz / cs);
    if (this._lastCx === cx && this._lastCz === cz && !immediate) return;
    this._lastCx = cx; this._lastCz = cz;
    const R = this.chunkRadius;
    for (const [key, ch] of [...this.chunks]) {
      if (Math.abs(ch.cx - cx) > R + 1 || Math.abs(ch.cz - cz) > R + 1) this._unloadChunk(key);
    }
    const wanted = [];
    for (let dx = -R; dx <= R; dx++) {
      for (let dz = -R; dz <= R; dz++) {
        if (dx * dx + dz * dz > (R + 0.45) * (R + 0.45)) continue;
        const nx = cx + dx, nz = cz + dz, key = `${nx},${nz}`;
        if (!this.chunks.has(key) && !this.queued.has(key)) wanted.push({ cx: nx, cz: nz, d: dx * dx + dz * dz });
      }
    }
    wanted.sort((a, b) => a.d - b.d);
    for (const w of wanted) { this.queued.add(`${w.cx},${w.cz}`); this.queue.push(w); }
    if (immediate) {
      while (this.queue.length) {
        const w = this.queue.shift();
        this.queued.delete(`${w.cx},${w.cz}`);
        if (!this.chunks.has(`${w.cx},${w.cz}`)) this._loadChunk(w.cx, w.cz);
      }
    } else {
      let budget = 2;
      while (this.queue.length && budget-- > 0) {
        const w = this.queue.shift();
        this.queued.delete(`${w.cx},${w.cz}`);
        if (Math.abs(w.cx - cx) > R + 1 || Math.abs(w.cz - cz) > R + 1) continue;
        if (!this.chunks.has(`${w.cx},${w.cz}`)) this._loadChunk(w.cx, w.cz);
      }
    }
  }

  _unloadChunk(key) {
    const ch = this.chunks.get(key);
    if (!ch) return;
    this.scene.remove(ch.group);
    if (ch.terrain) ch.terrain.geometry.dispose();
    for (const im of ch.instanced || []) { if (im.dispose) im.dispose(); }
    for (const fl of ch.fireLights || []) {
      const idx = this.fireLights.indexOf(fl);
      if (idx >= 0) this.fireLights.splice(idx, 1);
    }
    if (ch.colliders.length) this.colliders = this.colliders.filter(c => !ch.colliders.includes(c));
    if (ch.interactables.length) this.interactables = this.interactables.filter(i => !ch.interactables.includes(i));
    this.chunks.delete(key);
  }

  _loadChunk(cx, cz) {
    const key = `${cx},${cz}`;
    if (this.chunks.has(key)) return;
    const cs = WORLD.chunkSize;
    const x0 = cx * cs, z0 = cz * cs;
    const group = new THREE.Group();
    const chunk = { key, cx, cz, group, terrain: null, props: [], instanced: [], colliders: [], interactables: [], fireLights: [] };
    const centerRegion = getRegionId(x0 + cs / 2, z0 + cs / 2);

    // --- TERRAIN
    const seg = 20;
    const geo = new THREE.PlaneGeometry(cs, cs, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cOut = new THREE.Color(), cTmp = new THREE.Color(), cLow = new THREE.Color(), cMid = new THREE.Color(), cHigh = new THREE.Color(), cRock = new THREE.Color(), cSand = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + x0 + cs / 2;
      const wz = pos.getZ(i) + z0 + cs / 2;
      // PlaneGeometry après rotateX(-90) : z = -originalY ; centrage correct
      const pxw = wx, pzw = wz;
      const h = getTerrainHeight(pxw, pzw);
      pos.setX(i, pxw - x0 - cs / 2);
      pos.setZ(i, pzw - z0 - cs / 2);
      pos.setY(i, h);
      // pente
      const e = 1.6;
      const gx = (getTerrainHeight(pxw + e, pzw) - getTerrainHeight(pxw - e, pzw)) / (2 * e);
      const gz = (getTerrainHeight(pxw, pzw + e) - getTerrainHeight(pxw, pzw - e)) / (2 * e);
      const steep = Math.hypot(gx, gz) > 0.85;
      const ws = getRegionWeights(pxw, pzw);
      cOut.setRGB(0, 0, 0);
      const nz = noise2(pxw * 0.085 + 7, pzw * 0.085 - 3);
      for (const w of ws) {
        const reg = REGIONS[w.id];
        const pal = reg.palette;
        cLow.setHex(pal.low); cMid.setHex(pal.mid); cHigh.setHex(pal.high); cRock.setHex(pal.rock); cSand.setHex(pal.sand);
        const range = w.id === 'drakmor' ? 48 : w.id === 'astral' ? 4 : w.id === 'solarys' ? 10 : 16;
        const t = clamp((h - (w.id === 'astral' ? 138.5 : w.id === 'azur' ? 0 : 1)) / range, 0, 1);
        cTmp.copy(cLow).lerp(cMid, clamp(t * 2.1 + nz * 0.35, 0, 1));
        cTmp.lerp(cHigh, clamp((t - 0.4) * 1.9 + nz * 0.25, 0, 1));
        if (w.id === 'drakmor' && h > 25 + nz * 9) cTmp.lerp(cHigh, 0.75);
        if ((w.id === 'azur' || w.id === 'aetheria') && h < 1.6) cTmp.lerp(cSand, w.id === 'azur' ? 0.85 : 0.45);
        if (steep) cTmp.lerp(cRock, w.id === 'drakmor' ? 0.85 : 0.7);
        cOut.r += cTmp.r * w.w; cOut.g += cTmp.g * w.w; cOut.b += cTmp.b * w.w;
      }
      const shade = 0.9 + hash2(pxw * 3.1, pzw * 2.7) * 0.2;
      colors[i * 3] = cOut.r * shade;
      colors[i * 3 + 1] = cOut.g * shade;
      colors[i * 3 + 2] = cOut.b * shade;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const terrain = new THREE.Mesh(geo, this.terrainMat);
    terrain.position.set(x0 + cs / 2, 0, z0 + cs / 2);
    terrain.receiveShadow = this.shadows && this.game.settings.quality !== 'low';
    terrain.matrixAutoUpdate = false;
    terrain.updateMatrix();
    group.add(terrain);
    chunk.terrain = terrain;

    // --- PROPS INSTANCIÉS
    this._buildProps(chunk, cx, cz, centerRegion);
    this._buildGrass(chunk, cx, cz, centerRegion);

    // --- STRUCTURES
    const bucket = this.structByChunk.get(key);
    if (bucket) {
      for (const st of bucket.structures) {
        const built = this._buildStructure(st);
        if (!built) continue;
        built.group.position.set(st.x, getTerrainHeight(st.x, st.z), st.z);
        built.group.rotation.y = st.rot || 0;
        group.add(built.group);
        for (const c of built.colliders || []) chunk.colliders.push(c);
        for (const it of built.interactables || []) { it.chunkKey = key; chunk.interactables.push(it); }
        for (const fl of built.fireLights || []) { chunk.fireLights.push(fl); this.fireLights.push(fl); }
      }
      for (const rn of bucket.resources) {
        const built = this._buildResourceNode(rn);
        if (!built) continue;
        const y = getTerrainHeight(rn.x, rn.z);
        built.group.position.set(rn.x, y, rn.z);
        built.group.rotation.y = (hashString(rn.id) % 100) / 100 * Math.PI * 2;
        group.add(built.group);
        for (const it of built.interactables || []) { it.chunkKey = key; chunk.interactables.push(it); }
      }
    }

    this.scene.add(group);
    this.chunks.set(key, chunk);
    for (const c of chunk.colliders) this.colliders.push(c);
    for (const it of chunk.interactables) this.interactables.push(it);
  }

  // Herbe instanciée (touffes texturées, teintées selon la région, animées par le vent)
  _buildGrass(chunk, cx, cz, regionId) {
    const q = this.game.settings.quality;
    if (q === 'low') return;
    const pal = REGIONS[regionId].palette;
    const cs = WORLD.chunkSize, x0 = cx * cs, z0 = cz * cs;
    const rng = seededRandom(hashString(`${cx},${cz},grass`));
    const n = q === 'high' ? 520 : 300;
    const im = new THREE.InstancedMesh(this.geos.grass, this.grassMat, n);
    im.castShadow = false; im.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const base = new THREE.Color(pal.high).lerp(new THREE.Color(pal.mid), 0.5);
    if (regionId === 'drakmor') base.lerp(new THREE.Color(0x6a7f5a), 0.5);
    else if (regionId === 'solarys') base.lerp(new THREE.Color(0xb89a5a), 0.55);
    else if (regionId === 'azur') base.lerp(new THREE.Color(0x6fa86a), 0.5);
    else if (regionId === 'astral') base.lerp(new THREE.Color(0x8a7ad8), 0.5);
    else if (regionId === 'cursed') base.lerp(new THREE.Color(0x5a6a4a), 0.55);
    let k = 0, att = 0;
    while (k < n && att < n * 4) {
      att++;
      const x = x0 + rng() * cs, z = z0 + rng() * cs;
      const h = getTerrainHeight(x, z);
      if (h < 0.75) continue;
      if (regionId === 'drakmor' && h > 42) continue;
      if (inFlatZone(x, z, 1.2)) continue;
      const e = 1.2;
      const gx = (getTerrainHeight(x + e, z) - getTerrainHeight(x - e, z)) / (2 * e);
      const gz = (getTerrainHeight(x, z + e) - getTerrainHeight(x, z - e)) / (2 * e);
      if (Math.abs(gx) + Math.abs(gz) > 0.9) continue;
      dummy.position.set(x, h - 0.02, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      const s = 0.75 + rng() * 0.85;
      dummy.scale.set(s * (0.9 + rng() * 0.6), s * (1.0 + rng() * 0.9), s);
      dummy.updateMatrix();
      im.setMatrixAt(k, dummy.matrix);
      col.copy(base).multiplyScalar(0.78 + rng() * 0.42);
      im.setColorAt(k, col);
      k++;
    }
    if (k === 0) { im.dispose(); return; }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    chunk.group.add(im);
    chunk.instanced.push(im);
  }

  _buildProps(chunk, cx, cz, regionId) {
    const cs = WORLD.chunkSize;
    const x0 = cx * cs, z0 = cz * cs;
    const region = REGIONS[regionId];
    const rng = seededRandom(hashString(`${cx},${cz},props`));
    const density = region.propDensity || 1;
    const count = Math.floor(8 + rng() * 8 + 20 * density);
    const entries = Object.entries(region.props || { rock: 1 });
    const weightSum = entries.reduce((a, [, w]) => a + w, 0);
    const byType = {};
    const colliders = [];
    let attempts = 0;
    while (attempts < count * 2 && Object.values(byType).reduce((a, b) => a + b.length, 0) < count) {
      attempts++;
      const x = x0 + rng() * cs, z = z0 + rng() * cs;
      const h = getTerrainHeight(x, z);
      if (h < 0.65) continue;
      if (inFlatZone(x, z, 2.5)) continue;
      let pickR = rng() * weightSum, type = entries[0][0];
      for (const [t, w] of entries) { pickR -= w; if (pickR <= 0) { type = t; break; } }
      if (type === 'pine' && regionId === 'aetheria') type = 'oak';
      // pente trop forte
      const e = 1.5;
      const gx = (getTerrainHeight(x + e, z) - getTerrainHeight(x - e, z)) / (2 * e);
      const gz = (getTerrainHeight(x, z + e) - getTerrainHeight(x, z - e)) / (2 * e);
      if (Math.hypot(gx, gz) > 1.2) continue;
      const baseScale = { oak: 0.85 + rng() * 0.55, pine: 0.8 + rng() * 0.6, giant: 0.75 + rng() * 0.55, dead: 0.8 + rng() * 0.5, cactus: 0.8 + rng() * 0.6, palm: 0.8 + rng() * 0.45, rock: 0.5 + rng() * 1.1, crystal: 0.7 + rng() * 0.8, bush: 0.7 + rng() * 0.7 }[type] || 1;
      const rot = rng() * Math.PI * 2;
      if (!byType[type]) byType[type] = [];
      byType[type].push({ x, y: h, z, s: baseScale, rot });
      const cr = (PROP_COLLIDER[type] || 0) * baseScale;
      if (cr > 0.15) colliders.push({ type: 'circle', x, z, r: cr, chunkKey: chunk.key });
    }
    const rm = this.regionMats(regionId);
    const dummy = new THREE.Object3D();
    const local = new THREE.Object3D();
    const dummyM = new THREE.Matrix4(), localM = new THREE.Matrix4(), outM = new THREE.Matrix4();
    for (const [type, list] of Object.entries(byType)) {
      const parts = PROP_PARTS[type];
      if (!parts || !list.length) continue;
      for (const part of parts) {
        const geo = this.geos[part.geo];
        if (!geo) continue;
        const mat = rm[part.mat] || rm.rock;
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        im.castShadow = this.shadows && ['oak', 'pine', 'giant', 'dead', 'palm', 'rock'].includes(type);
        im.receiveShadow = false;
        im.frustumCulled = true;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.rot, 0);
          dummy.scale.setScalar(p.s);
          dummy.updateMatrix();
          local.position.set(part.pos[0], part.pos[1], part.pos[2]);
          local.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
          local.scale.set(part.scale[0], part.scale[1], part.scale[2]);
          local.updateMatrix();
          outM.multiplyMatrices(dummy.matrix, local.matrix);
          im.setMatrixAt(i, outM);
        }
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        chunk.group.add(im);
        chunk.instanced.push(im);
        chunk.props.push(im);
      }
    }
    for (const c of colliders) chunk.colliders.push(c);
  }

  // ------------------------------------------------ CONSTRUCTEURS DE STRUCTURES
  _buildStructure(st) {
    switch (st.type) {
      case 'house': return this._buildHouse(st);
      case 'well': return this._buildWell(st);
      case 'board': return this._buildBoard(st);
      case 'castle': return this._buildCastle(st);
      case 'tower': return this._buildTower(st);
      case 'ruin': return this._buildRuin(st);
      case 'camp': return this._buildCamp(st);
      case 'sanctuary': return this._buildSanctuary(st);
      case 'dungeon_gate': return this._buildDungeonGate(st);
      case 'portal_astral': return this._buildPortalAstral(st);
      case 'boss_altar': return this._buildBossAltar(st);
      case 'chest': return this._buildChest(st);
      default: return null;
    }
  }

  _box(group, w, h, d, x, y, z, mat, ry = 0) {
    const m = new THREE.Mesh(this.geos.box, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = this.shadows;
    m.receiveShadow = this.shadows;
    group.add(m);
    return m;
  }
  _cyl(group, rTop, rBot, h, x, y, z, mat, seg = 10) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, seg);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = this.shadows;
    group.add(m);
    return m;
  }
  _cone(group, r, h, x, y, z, mat, seg = 4, ry = Math.PI / 4) {
    const geo = new THREE.ConeGeometry(r, h, seg);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = this.shadows;
    group.add(m);
    return m;
  }
  _flame(group, x, y, z, color = 0xff7a2a, scale = 1.6) {
    for (let i = 0; i < 2; i++) {
      const geo = new THREE.PlaneGeometry(scale * 0.6, scale);
      const mat = createFlameMaterial(color);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y + scale * 0.45, z);
      mesh.rotation.y = i * Math.PI / 2;
      mesh.renderOrder = 3;
      group.add(mesh);
    }
  }
  _addLight(group, regionId, st, x, y, z, color = 0xff9a4a, intensity = 2.2, distance = 14) {
    if (!this.game.fx) return;
    const light = new THREE.PointLight(color, intensity, distance, 1.8);
    light.position.set(x, y, z);
    light.visible = false;
    group.add(light);
    const fl = { light, baseIntensity: intensity, pos: new THREE.Vector3(st.x + x, getTerrainHeight(st.x, st.z) + y, st.z + z), phase: Math.random() * 10 };
    return fl;
  }

  _buildHouse(st) {
    const g = new THREE.Group();
    const { w, d, h } = st;
    const rm = this.regionMats(st.region);
    const wallMats = { aetheria: 0xcdbb98, forest: 0x7a6444, drakmor: 0x858c98, solarys: 0xdcbd88, cursed: 0x574468, azur: 0xd6c6a4, astral: 0xb8a8e8 };
    const wall = this.mat('wall_' + st.region, wallMats[st.region] || 0xcdbb98);
    const wood = this.mat('wood', 0x4a3422);
    const roofMat = [rm.roofA, rm.roofB, rm.roofC][st.roof || 0];
    const glass = this.mat('glass', 0xffd27a, { emissive: 0xffb84a, emissiveIntensity: 0.75 });
    // fondation
    this._box(g, w + 0.4, 2.6, d + 0.4, 0, -0.9, 0, this.mat('stoneDark', 0x5a5a5a));
    // murs
    this._box(g, w, h, d, 0, h / 2, 0, wall);
    // colombages
    this._box(g, w + 0.06, 0.22, 0.22, 0, h - 0.3, d / 2 + 0.03, wood);
    this._box(g, w + 0.06, 0.22, 0.22, 0, h - 0.3, -d / 2 - 0.03, wood);
    // toit
    const roofH = 2.2 + w * 0.12;
    this._cone(g, Math.max(w, d) * 0.78, roofH, 0, h + roofH / 2 - 0.05, 0, roofMat, 4, Math.PI / 4);
    // porte
    this._box(g, 1.25, 2.15, 0.14, 0, 1.15, d / 2 + 0.05, wood);
    this._box(g, 0.12, 0.12, 0.1, 0.4, 1.15, d / 2 + 0.12, this.mat('gold', 0xd9b45a, { emissive: 0x332200 }));
    // fenêtres
    this._box(g, 0.85, 0.95, 0.1, -w / 2 + 1.3, h * 0.62, d / 2 + 0.05, glass);
    this._box(g, 0.85, 0.95, 0.1, w / 2 - 1.3, h * 0.62, d / 2 + 0.05, glass);
    this._box(g, 0.5, 0.8, 0.1, w / 2 + 0.02, h * 0.6, 0, glass);
    // cheminée
    this._box(g, 0.9, 2.4, 0.9, w * 0.28, h + roofH * 0.55, -d * 0.18, this.mat('stone', 0x777777));
    const col = [{ type: 'box', x: st.x, z: st.z, hx: w / 2 + 0.2, hz: d / 2 + 0.2, rot: st.rot || 0 }];
    return { group: g, colliders: col, interactables: [] };
  }

  _buildWell(st) {
    const g = new THREE.Group();
    const stone = this.mat('stone', 0x7a7a7a);
    const wood = this.mat('wood', 0x4a3422);
    this._cyl(g, 1.25, 1.4, 1.1, 0, 0.55, 0, stone, 10);
    this._cyl(g, 1.0, 1.0, 0.08, 0, 1.11, 0, this.mat('water', 0x2a7ac8, { emissive: 0x0a2a5a, emissiveIntensity: 0.5 }), 10);
    this._box(g, 0.18, 2.4, 0.18, -1.0, 2.0, 0, wood);
    this._box(g, 0.18, 2.4, 0.18, 1.0, 2.0, 0, wood);
    this._box(g, 2.6, 0.14, 0.14, 0, 3.15, 0, wood);
    this._cone(g, 2.0, 1.1, 0, 3.75, 0, this.regionMats(st.region).roofA, 4, Math.PI / 4);
    return { group: g, colliders: [{ type: 'circle', x: st.x, z: st.z, r: 1.5 }], interactables: [] };
  }

  _buildBoard(st) {
    const g = new THREE.Group();
    const wood = this.mat('wood', 0x4a3422), paper = this.mat('paper', 0xe8dcc0);
    this._box(g, 0.18, 2.2, 0.18, -1.1, 1.1, 0, wood);
    this._box(g, 0.18, 2.2, 0.18, 1.1, 1.1, 0, wood);
    this._box(g, 2.8, 1.5, 0.16, 0, 1.8, 0, wood);
    this._box(g, 0.6, 0.75, 0.05, -0.8, 1.85, 0.12, paper);
    this._box(g, 0.6, 0.65, 0.05, 0, 1.8, 0.12, paper).rotation.z = 0.05;
    this._box(g, 0.55, 0.7, 0.05, 0.78, 1.82, 0.12, paper).rotation.z = -0.06;
    return {
      group: g, colliders: [{ type: 'box', x: st.x, z: st.z, hx: 1.5, hz: 0.3, rot: st.rot || 0 }],
      interactables: [{ id: `board_${st.region}`, type: 'board', name: 'Tableau des contrats', x: st.x, z: st.z, radius: 2.7 }],
    };
  }

  _buildCastle(st) {
    const g = new THREE.Group();
    const stone = this.mat('castleStone', 0x8a8d92);
    const stoneDark = this.mat('castleStoneDark', 0x63666e);
    const roof = this.mat('castleRoof', 0x3f4f7a);
    const wood = this.mat('wood', 0x4a3422);
    const gold = this.mat('gold', 0xd9b45a, { emissive: 0x332200 });
    const glass = this.mat('glass', 0xffd27a, { emissive: 0xffb84a, emissiveIntensity: 0.75 });
    const colliders = [];
    // sol
    const S = 36;
    this._box(g, S + 4, 2.4, S + 4, 0, -0.6, 0, stoneDark);
    // murailles (sud avec porte)
    const wallH = 7, wt = 1.8;
    const wallDefs = [
      { x: 0, z: -S / 2, w: S, d: wt }, { x: -S / 2, z: 0, w: wt, d: S }, { x: S / 2, z: 0, w: wt, d: S },
      { x: -S / 4 - 1.8, z: S / 2, w: S / 2 - 3.6, d: wt }, { x: S / 4 + 1.8, z: S / 2, w: S / 2 - 3.6, d: wt },
    ];
    for (const w of wallDefs) {
      this._box(g, w.w, wallH, w.d, w.x, wallH / 2, w.z, stone);
      this._box(g, w.w + 0.2, 0.5, w.d + 0.3, w.x, wallH + 0.2, w.z, stoneDark);
      // créneaux simplifiés
      const len = Math.max(w.w, w.d), alongX = w.w > w.d;
      const n = Math.floor(len / 4);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        this._box(g, 1.2, 0.9, 1.2, w.x + (alongX ? t * w.w : 0), wallH + 0.8, w.z + (alongX ? 0 : t * w.d), stoneDark);
      }
      colliders.push({ type: 'box', x: st.x + w.x, z: st.z + w.z, hx: w.w / 2 + 0.2, hz: w.d / 2 + 0.2, rot: st.rot || 0 });
    }
    // tours d'angle
    for (const [tx, tz] of [[-S / 2, -S / 2], [S / 2, -S / 2], [-S / 2, S / 2], [S / 2, S / 2]]) {
      this._cyl(g, 3.4, 3.8, 15, tx, 7.5, tz, stone, 10);
      this._cone(g, 4.6, 6, tx, 18, tz, roof, 8, 0);
      this._box(g, 0.5, 2.4, 0.5, tx, 22, tz, gold);
      colliders.push({ type: 'circle', x: st.x + tx * Math.cos(st.rot || 0) - tz * Math.sin(st.rot || 0), z: st.z + tx * Math.sin(st.rot || 0) + tz * Math.cos(st.rot || 0), r: 3.9 });
    }
    // donjon central
    this._box(g, 15, 16, 14, 0, 8, -3, stone);
    this._box(g, 16, 1.2, 15, 0, 16.4, -3, stoneDark);
    this._cone(g, 9, 7, 0, 20.4, -3, roof, 4, Math.PI / 4);
    this._box(g, 2.4, 4.2, 0.3, 0, 2.2, 4.1, wood);
    this._box(g, 2.0, 1.0, 0.2, 0, 9.5, 4.1, glass);
    this._box(g, 2.0, 1.0, 0.2, 0, 12.5, 4.1, glass);
    for (let i = 0; i < 4; i++) {
      this._box(g, 1.2, 1.6, 0.2, -4.5 + i * 3, 7 + (i % 2) * 4, 4.05, glass);
    }
    colliders.push({ type: 'box', x: st.x, z: st.z - 3, hx: 7.7, hz: 7.2, rot: st.rot || 0 });
    // heraldique
    this._box(g, 0.22, 4.5, 0.22, 0, 23, 0, wood);
    this._box(g, 2.4, 1.5, 0.08, 1.2, 24.2, 0, this.mat('banner', 0x8a2a3a));
    return { group: g, colliders, interactables: [] };
  }

  _buildTower(st) {
    const g = new THREE.Group();
    const stone = this.mat('towerStone', 0x8a8d9a);
    const dark = this.mat('towerDark', 0x4a4e5c);
    const roof = this.mat('towerRoof', 0x4a3a7a);
    const accent = REGIONS[st.region].palette.accent;
    this._cyl(g, 3.1, 3.7, 16, 0, 8, 0, stone, 12);
    this._cyl(g, 3.8, 3.8, 0.8, 0, 16.2, 0, dark, 12);
    this._cone(g, 4.4, 5.4, 0, 19.3, 0, roof, 8, 0);
    const win = this.mat('towerWin', 0xffe08a, { emissive: accent, emissiveIntensity: 0.9 });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      this._box(g, 0.7, 1.3, 0.25, Math.sin(a) * 3.25, 9 + (i % 2) * 3.5, Math.cos(a) * 3.25, win, a);
    }
    // cristal au sommet
    const crystal = new THREE.Mesh(this.geos.crystal, createGlowMaterial(accent, { opacity: 0.95, fresnel: 1.6, pulse: 0.4, core: 1.0 }));
    crystal.position.set(0, 23.2, 0);
    crystal.scale.setScalar(1.5);
    g.add(crystal);
    this.game.fx?.addEffect ? null : null;
    return {
      group: g, colliders: [{ type: 'circle', x: st.x, z: st.z, r: 3.5 }],
      interactables: [{ id: `tower_${st.id}`, type: 'tower', name: st.name || 'Tour de magie', x: st.x, z: st.z, radius: 4.5 }],
    };
  }

  _buildRuin(st) {
    const g = new THREE.Group();
    const stone = this.mat('ruinStone', 0x9a927f);
    const dark = this.mat('ruinDark', 0x6f6a5c);
    const rng = seededRandom(hashString(st.id));
    const cols = [];
    const positions = [[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3], [0, -4], [0, 4], [-6, 0], [6, 0]];
    for (let i = 0; i < positions.length; i++) {
      const [cx, cz] = positions[i];
      const hh = 2 + rng() * 4.5;
      if (rng() < 0.25) {
        // colonne brisée
        this._cyl(g, 0.55, 0.6, hh * 0.4, cx, hh * 0.2, cz, stone, 8);
        const fallen = this._cyl(g, 0.5, 0.55, 2.2, cx + 1.2, 0.45, cz + 0.6, stone, 8);
        fallen.rotation.z = 1.45; fallen.rotation.y = rng() * 3;
      } else {
        this._cyl(g, 0.55, 0.65, hh, cx, hh / 2, cz, stone, 8);
        this._box(g, 1.5, 0.3, 1.5, cx, hh + 0.15, cz, dark);
        cols.push({ type: 'circle', x: st.x + cx * Math.cos(st.rot || 0) - cz * Math.sin(st.rot || 0), z: st.z + cx * Math.sin(st.rot || 0) + cz * Math.cos(st.rot || 0), r: 0.7 });
      }
      if (i === 0 || i === 2) this._box(g, 0.18, 3.2, 0.18, cx + 1.5, 1.6, cz, dark).rotation.z = 0.35;
    }
    // arche
    this._box(g, 8, 0.9, 1.3, 0, 5.2, -3.5, dark);
    // socle
    this._box(g, 11, 0.4, 9, 0, 0.15, 0, dark);
    return { group: g, colliders: cols, interactables: [] };
  }

  _buildCamp(st) {
    const g = new THREE.Group();
    const cloth = this.mat('tent_' + st.region, { aetheria: 0x8a5a3a, forest: 0x3f6a4a, drakmor: 0x5a6a8a, solarys: 0xc9a15a, cursed: 0x5a3a6a, azur: 0x3a6a8a, astral: 0x7a5ac8 }[st.region] || 0x8a5a3a);
    const wood = this.mat('wood', 0x4a3422);
    for (const [tx, tz, r] of [[-3.5, -1.5, 0.4], [3.2, -2.2, -0.5]]) {
      const tent = this._cone(g, 2.3, 2.7, tx, 1.35, tz, cloth, 4, Math.PI / 4 + r);
      this._box(g, 0.12, 2.6, 0.12, tx, 1.3, tz, wood);
    }
    // feu de camp
    for (let i = 0; i < 4; i++) {
      const log = this._cyl(g, 0.14, 0.16, 1.4, Math.sin(i * 1.57) * 0.35, 0.2, Math.cos(i * 1.57) * 0.35, wood, 6);
      log.rotation.z = Math.PI / 2; log.rotation.y = i * 1.57;
    }
    this._flame(g, 0, 0.2, 0, 0xff7a2a, 1.7);
    this._box(g, 1.2, 0.35, 0.5, -2.0, 0.2, 2.2, wood, 0.4);
    const fl = this._addLight(g, st.region, st, 0, 1.8, 0, 0xff9a4a, 2.4, 13);
    const col = [{ type: 'circle', x: st.x - 3.5 * Math.cos(st.rot || 0), z: st.z + 3.5 * Math.sin(st.rot || 0), r: 1.7 }, { type: 'circle', x: st.x + 3.2, z: st.z - 2.2, r: 1.7 }, { type: 'circle', x: st.x, z: st.z, r: 0.8 }];
    return { group: g, colliders: col, interactables: [], fireLights: fl ? [fl] : [] };
  }

  _buildSanctuary(st) {
    const g = new THREE.Group();
    const stone = this.mat('sancStone', 0xa8a8b8);
    const accent = st.region === 'astral' ? 0xd8c8ff : 0x7fe0ff;
    this._cyl(g, 5.2, 5.8, 0.5, 0, 0.25, 0, stone, 16);
    this._cyl(g, 4.2, 4.4, 0.25, 0, 0.62, 0, this.mat('sancInner', 0xd8d8e8), 16);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      this._box(g, 0.8, 3.2, 0.8, Math.cos(a) * 3.8, 2.1, Math.sin(a) * 3.8, stone);
      this._flame(g, Math.cos(a) * 3.8, 3.7, Math.sin(a) * 3.8, accent, 1.0);
    }
    const crystal = new THREE.Mesh(this.geos.crystal, createGlowMaterial(accent, { opacity: 1, fresnel: 1.4, pulse: 0.3, core: 1.2 }));
    crystal.position.set(0, 3.6, 0);
    crystal.scale.setScalar(2.2);
    crystal.userData.spin = true;
    g.add(crystal);
    g.userData.sanctuaryCrystal = crystal;
    const circle = makeMagicCircle(accent, 4.2);
    circle.position.y = 0.78;
    g.add(circle);
    const fl = this._addLight(g, st.region, st, 0, 3.5, 0, accent, 2.2, 16);
    return {
      group: g, colliders: [], fireLights: fl ? [fl] : [],
      interactables: [{ id: `sanctuary_${st.region}`, type: 'sanctuary', name: st.name || 'Sanctuaire', x: st.x, z: st.z, radius: 5.5, region: st.region }],
    };
  }

  _buildDungeonGate(st) {
    const g = new THREE.Group();
    const stone = this.mat('gateStone', 0x62626e);
    const dark = this.mat('gateDark', 0x3a3a46);
    this._box(g, 1.9, 6.2, 1.9, -2.6, 3.1, 0, stone);
    this._box(g, 1.9, 6.2, 1.9, 2.6, 3.1, 0, stone);
    this._box(g, 7.4, 1.5, 2.2, 0, 6.6, 0, dark);
    this._box(g, 8.4, 0.5, 2.8, 0, 7.5, 0, stone);
    const portalMat = createPortalMaterial(0x5a3aa8, 0x8a5aff);
    const discGeo = new THREE.CircleGeometry(2.15, 32);
    const portal = new THREE.Mesh(discGeo, portalMat);
    portal.position.set(0, 2.7, 0.15);
    g.add(portal);
    this._flame(g, -2.6, 6.0, 1.1, 0x9a5aff, 1.2);
    this._flame(g, 2.6, 6.0, 1.1, 0x9a5aff, 1.2);
    const d = DUNGEONS[st.dungeonId];
    return {
      group: g, colliders: [{ type: 'circle', x: st.x - 2.6, z: st.z, r: 1.2 }, { type: 'circle', x: st.x + 2.6, z: st.z, r: 1.2 }],
      interactables: [{ id: `dungeon_${st.dungeonId}`, type: 'dungeon', name: d ? d.name : 'Donjon', dungeonId: st.dungeonId, x: st.x, z: st.z, radius: 4.4 }],
    };
  }

  _buildPortalAstral(st) {
    const g = new THREE.Group();
    const stone = this.mat('portalStone', 0x8a86a8);
    const ruins = this.mat('portalRuin', 0x5a5678);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + Math.PI / 6;
      this._box(g, 1.1, 4.8, 1.1, Math.cos(a) * 5.0, 2.4, Math.sin(a) * 5.0, ruins);
      const orb = new THREE.Mesh(this.geos.crystal, createGlowMaterial(0xb08aff, { opacity: 1, fresnel: 1.5, core: 1.0 }));
      orb.position.set(Math.cos(a) * 5.0, 5.4, Math.sin(a) * 5.0);
      orb.scale.setScalar(0.75);
      g.add(orb);
    }
    const ringGeo = new THREE.TorusGeometry(3.4, 0.32, 10, 40);
    const ring = new THREE.Mesh(ringGeo, stone);
    ring.position.y = 3.9;
    g.add(ring);
    const mat = createPortalMaterial(0x7a5cff, 0x8fe8ff);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), mat);
    disc.position.set(0, 3.9, 0);
    g.add(disc);
    this._box(g, 8, 0.6, 6, 0, 0.3, 0, ruins);
    const circle = makeMagicCircle(0x9a7aff, 4.6);
    circle.position.y = 0.65;
    g.add(circle);
    return {
      group: g, colliders: [{ type: 'circle', x: st.x, z: st.z, r: 3.6 }],
      interactables: [{ id: 'portal_astral', type: 'portal_astral', name: 'Portail Astral', x: st.x, z: st.z, radius: 6.5, portalMat: mat }],
    };
  }

  _buildBossAltar(st) {
    const g = new THREE.Group();
    const region = REGIONS[st.region];
    const dark = this.mat('altarDark_' + st.region, mixColor(region.palette.rock, 0x14101c, 0.55));
    const accent = region.palette.accent;
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const stone = this._box(g, 1.6, 5.5 - (i % 2) * 1.2, 1.2, Math.cos(a) * 8.5, 2.6, Math.sin(a) * 8.5, dark, -a);
      stone.rotation.z = (i % 2 ? 0.08 : -0.06);
      this._flame(g, Math.cos(a) * 8.5, 4.4, Math.sin(a) * 8.5, accent, 1.1);
    }
    const circle = makeMagicCircle(0xd85aff, 9);
    circle.position.y = 0.12;
    g.add(circle);
    return {
      group: g, colliders: [],
      interactables: [{ id: `boss_lair_${st.region}`, type: 'boss_lair', bossId: st.bossId, region: st.region, name: 'Antre du boss', x: st.x, z: st.z, radius: 12 }],
    };
  }

  _buildChest(st) {
    const g = new THREE.Group();
    const wood = this.mat('chestWood', 0x5a3a22), gold = this.mat('gold', 0xd9b45a, { emissive: 0x553300, emissiveIntensity: 0.6 }), dark = this.mat('chestDark', 0x2f1f12);
    const opened = this.game.save && this.game.save.world && (this.game.save.world.openedChests || []).includes(st.id);
    this._box(g, 1.2, 0.62, 0.8, 0, 0.31, 0, wood);
    this._box(g, 1.26, 0.1, 0.86, 0, 0.06, 0, dark);
    this._box(g, 0.12, 0.64, 0.84, -0.45, 0.32, 0, gold);
    this._box(g, 0.12, 0.64, 0.84, 0.45, 0.32, 0, gold);
    this._box(g, 0.22, 0.26, 0.1, 0, 0.48, 0.43, gold);
    const lid = new THREE.Group();
    lid.position.set(0, 0.62, -0.4);
    this._box(lid, 1.24, 0.24, 0.84, 0, 0.1, 0.4, wood);
    this._box(lid, 0.12, 0.26, 0.88, -0.45, 0.12, 0.4, gold);
    this._box(lid, 0.12, 0.26, 0.88, 0.45, 0.12, 0.4, gold);
    lid.rotation.x = opened ? -1.15 : -0.08;
    g.add(lid);
    // petite lueur
    if (!opened) {
      const glow = new THREE.Mesh(this.geos.crystal, createGlowMaterial(0xffd27a, { opacity: 0.8, fresnel: 1.6, pulse: 0.5, core: 0.8 }));
      glow.position.set(0, 1.25, 0);
      glow.scale.setScalar(0.3);
      g.add(glow);
    }
    return {
      group: g, colliders: [{ type: 'circle', x: st.x, z: st.z, r: 0.85 }],
      interactables: [{ id: st.id, type: 'chest', name: opened ? 'Coffre (vide)' : 'Coffre', x: st.x, z: st.z, radius: 2.6, opened, chestLevel: st.chestLevel || 3, rarityBoost: st.rarityBoost || 0.15, lid, chestGroup: g }],
    };
  }

  _buildResourceNode(rn) {
    const g = new THREE.Group();
    const color = RESOURCES[rn.resource] ? RESOURCES[rn.resource].colorHex : 0x8ab4ff;
    const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 });
    let label = RESOURCES[rn.resource]?.name || 'Ressource';
    switch (rn.resource) {
      case 'herbe': {
        for (let i = 0; i < 4; i++) {
          const leaf = new THREE.Mesh(this.geos.cone3, mat);
          leaf.scale.set(0.28, 0.6, 0.28); leaf.position.set((i - 1.5) * 0.22, 0.35, (i % 2) * 0.2 - 0.1); leaf.rotation.z = (i - 1.5) * 0.2;
          g.add(leaf);
        }
        break;
      }
      case 'fer': case 'or_sable': case 'os': {
        const rock = new THREE.Mesh(this.geos.rock, this.mat('resRock', 0x6a6a72));
        rock.position.y = 0.35; rock.scale.set(0.9, 0.7, 0.9);
        g.add(rock);
        const crystal = new THREE.Mesh(this.geos.crystal, mat);
        crystal.position.set(0.1, 0.65, 0.1); crystal.scale.setScalar(rn.resource === 'os' ? 0.4 : 0.45);
        g.add(crystal);
        break;
      }
      case 'bois': {
        const log = new THREE.Mesh(this.geos.cylinder, this.mat('resWood', 0x7a5a3a));
        log.scale.set(0.7, 1.6, 0.7); log.rotation.z = Math.PI / 2; log.position.y = 0.4;
        g.add(log);
        break;
      }
      default: {
        const c1 = new THREE.Mesh(this.geos.crystal, mat);
        c1.position.y = 0.75; c1.scale.set(0.8, 1.3, 0.8);
        const c2 = new THREE.Mesh(this.geos.crystal, mat);
        c2.position.set(0.45, 0.4, 0.15); c2.scale.setScalar(0.55);
        g.add(c1, c2);
      }
    }
    return {
      group: g,
      interactables: [{ id: rn.id, type: 'resource', resource: rn.resource, name: label, x: rn.x, z: rn.z, radius: 2.4, depletedUntil: 0, nodeGroup: g }],
    };
  }

  // ------------------------------------------------ INTERACTIONS
  getInteractablesNear(pos, radius = 3) {
    const list = [];
    const all = this.interactables.concat(this.dungeonInteractables);
    for (const it of all) {
      if (it.disabled) continue;
      const d = Math.hypot(it.x - pos.x, it.z - pos.z);
      if (d <= (it.radius || radius)) list.push({ it, d });
    }
    list.sort((a, b) => a.d - b.d);
    return list.map(e => e.it);
  }
  getInteractable(id) {
    return this.interactables.find(i => i.id === id) || this.dungeonInteractables.find(i => i.id === id) || null;
  }

  openChestVisual(it) {
    it.opened = true;
    it.name = 'Coffre (vide)';
    if (it.lid) it.lid.rotation.x = -1.15;
    // retirer la lueur
    if (it.chestGroup) {
      const glow = it.chestGroup.children.find(c => c.material && c.material.uniforms && c.material.uniforms.uPulse && c.scale.x < 0.5);
      if (glow) it.chestGroup.remove(glow);
    }
  }

  setPortalUnlocked(unlocked) {
    const it = this.interactables.find(i => i.type === 'portal_astral');
    if (it && it.portalMat) {
      if (unlocked) { it.portalMat.uniforms.uA.value.set(0x7a5cff); it.portalMat.uniforms.uB.value.set(0x8fe8ff); it.portalMat.uniforms.uOpacity.value = 1; }
      else { it.portalMat.uniforms.uA.value.set(0x2a2a4a); it.portalMat.uniforms.uB.value.set(0x4a4a7a); it.portalMat.uniforms.uOpacity.value = 0.55; }
    }
  }

  // ------------------------------------------------ DONJONS
  _buildDungeon(id, c) {
    if (this.dungeonGroup) this._removeDungeon();
    const g = new THREE.Group();
    g.position.set(c.x, c.y, c.z);
    const stone = this.mat('dunStone', 0x625c7a), dark = this.mat('dunDark', 0x3d3850), wood = this.mat('wood', 0x5a4030);
    // éclairage du donjon : lueur centrale + torches
    for (const [lx, ly, lz, lc, li, ld] of [[0, 7.5, 0, 0x8a70ff, 70, 50], [-15, 5, -8, 0xff9a55, 46, 30], [15, 5, 8, 0xff9a55, 46, 30]]) {
      const pl = new THREE.PointLight(lc, li, ld, 1.4);
      pl.position.set(lx, ly, lz);
      g.add(pl);
    }
    // sol
    const floor = this._box(g, 46, 1, 46, 0, -0.5, 0, dark);
    floor.receiveShadow = false;
    const floor2 = this._box(g, 40, 0.12, 40, 0, 0.05, 0, stone);
    // murs
    const walls = [[0, -23, 46, 1, 9], [0, 23, 46, 1, 9], [-23, 0, 1, 46, 9], [23, 0, 1, 46, 9]];
    const cols = [];
    for (const [x, z, w, d, h] of walls) {
      this._box(g, w, h, d, x, h / 2, z, stone);
      cols.push({ type: 'box', x: c.x + x, z: c.z + z, hx: w / 2, hz: d / 2, rot: 0, dungeon: true });
    }
    // piliers
    for (const [px, pz] of [[-13, -10], [13, -10], [-13, 10], [13, 10]]) {
      this._box(g, 2.2, 9, 2.2, px, 4.5, pz, stone);
      cols.push({ type: 'circle', x: c.x + px, z: c.z + pz, r: 1.6, dungeon: true });
      this._flame(g, px, 4.5, pz, 0x9a6aff, 1.4);
      this._box(g, 0.6, 1.1, 0.6, px, 3.6, pz, this.mat('dunBrazier', 0x2a2030));
    }
    // torches murales
    for (const [fx, fz] of [[-20, -8], [20, -8], [-20, 8], [20, 8]]) this._flame(g, fx, 4.2, fz, 0xff8a4a, 1.2);
    // portail de sortie
    const exitMat = createPortalMaterial(0x7fe0ff, 0xd8f8ff);
    const exitDisc = new THREE.Mesh(new THREE.CircleGeometry(2, 24), exitMat);
    exitDisc.position.set(0, 2.6, 22.2);
    exitDisc.rotation.y = Math.PI;
    g.add(exitDisc);
    this.scene.add(g);
    this.dungeonGroup = g;
    this.dungeonCenter = c;
    this.inDungeon = id;
    this.dungeonInteractables = [{ id: 'dungeon_exit', type: 'dungeon_exit', name: 'Portail de sortie', x: c.x, z: c.z + 20.5, radius: 3.6 }];
    // colliders de donjon
    this.dungeonColliders = cols;
    for (const col of cols) this.colliders.push(col);
  }

  _removeDungeon() {
    if (this.dungeonGroup) this.scene.remove(this.dungeonGroup);
    this.dungeonGroup = null;
    if (this.dungeonColliders) {
      this.colliders = this.colliders.filter(c => !this.dungeonColliders.includes(c));
      this.dungeonColliders = null;
    }
    this.dungeonInteractables = [];
    this.inDungeon = null;
  }

  enterDungeon(id) {
    const d = DUNGEONS[id];
    if (!d) return false;
    const player = this.game.player;
    this.dungeonPrev = { x: player.position.x, z: player.position.z, region: this.regionId };
    const c = dungeonCenter(id);
    this._buildDungeon(id, c);
    player.teleport(c.x, c.y + 0.2, c.z + 16);
    player.face(Math.PI, true);
    this.game.enemies.startDungeon(id, c);
    return true;
  }

  exitDungeon() {
    if (!this.inDungeon) return;
    if (this.dungeonRewardInteractable) {
      this.dungeonInteractables = this.dungeonInteractables.filter(i => i !== this.dungeonRewardInteractable);
      this.dungeonRewardInteractable = null;
    }
    this._removeDungeon();
    const prev = this.dungeonPrev || { x: 8, z: 58 };
    const p = this.game.player;
    p.teleport(prev.x, this.getHeight(prev.x, prev.z) + 0.2, prev.z);
    this.game.enemies.endDungeon();
    this._lastCx = null;
  }

  spawnDungeonRewardChest(info) {
    if (!this.inDungeon || !this.dungeonGroup) return;
    const g = new THREE.Group();
    const wood = this.mat('chestWood', 0x5a3a22), gold = this.mat('gold', 0xd9b45a, { emissive: 0x553300, emissiveIntensity: 0.6 });
    const lid = new THREE.Group();
    this._box(g, 1.5, 0.8, 1.0, 0, 0.4, 0, wood);
    this._box(g, 1.56, 0.12, 1.06, 0, 0.06, 0, gold);
    this._box(lid, 1.54, 0.3, 1.04, 0, 0.15, 0.5, wood);
    lid.position.set(0, 0.8, -0.5);
    lid.rotation.x = -0.1;
    g.add(lid);
    const glow = new THREE.Mesh(this.geos.crystal, createGlowMaterial(0xffd27a, { opacity: 0.9, fresnel: 1.5, pulse: 0.5, core: 1 }));
    glow.position.set(0, 1.6, 0); glow.scale.setScalar(0.5);
    g.add(glow);
    const c = this.dungeonCenter;
    g.position.set(c.x, c.y + 0.1, c.z - 6);
    this.scene.add(g);
    const it = { id: 'dungeon_reward', type: 'chest', name: 'Coffre du donjon', x: c.x, z: c.z - 6, radius: 3, opened: false, chestLevel: info.level, rarityBoost: 1.2, lid, chestGroup: g, dungeonReward: true, rewards: info.rewards };
    this.dungeonInteractables.push(it);
    this.dungeonRewardInteractable = it;
  }

  // ------------------------------------------------ MISE À JOUR PAR FRAME
  update(dt) {
    const game = this.game;
    const player = game.player;
    // temps & environnement
    this.time = (this.time + dt / this.dayLength) % 1;
    this._updateSky(dt);
    updateWindTime(this.game.time || this.fireTime);
    if (player) {
      // région
      if (!this.inDungeon) {
        const rr = getRegionId(player.position.x, player.position.z);
        if (rr !== this.regionId) {
          const old = this.regionId;
          this.regionId = rr;
          game.events.emit('regionChanged', { from: old, to: rr });
          this.weatherTimer = Math.min(this.weatherTimer, 12);
        }
        this.updateChunks(player.position.x, player.position.z, false);
      }
      this.water.position.x = Math.round(player.position.x);
      this.water.position.z = Math.round(player.position.z);
      this.sky.position.copy(game.camera.position);
      // météo
      if (!this.inDungeon) {
        this.weatherTimer -= dt;
        if (this.weatherTimer <= 0) {
          this.weatherTimer = rand(45, 95);
          const list = REGIONS[this.regionId].weather;
          this.setWeather(list[Math.floor(Math.random() * list.length)]);
        }
      }
      // feux : éclaire les 2 plus proches
      this.fireTime += dt;
      if (this.fireLights.length) {
        let best1 = null, best2 = null, d1 = 1e9, d2 = 1e9;
        for (const fl of this.fireLights) {
          const d = Math.hypot(fl.pos.x - player.position.x, fl.pos.z - player.position.z);
          if (d < d1) { d2 = d1; best2 = best1; d1 = d; best1 = fl; }
          else if (d < d2) { d2 = d; best2 = fl; }
        }
        for (const fl of this.fireLights) {
          const near = fl === best1 || fl === best2;
          fl.light.visible = near && this.game.settings.quality !== 'low';
          if (near) fl.light.intensity = fl.baseIntensity * (0.82 + Math.sin(this.fireTime * 9 + fl.phase) * 0.12 + Math.sin(this.fireTime * 23 + fl.phase * 2) * 0.06);
        }
      }
      // portail astral visuel
      const unlocked = game.save && game.save.progression && game.save.progression.astralUnlocked;
      if (this._portalUnlocked !== unlocked) {
        this._portalUnlocked = unlocked;
        this.setPortalUnlocked(unlocked);
      }
      // cristaux rotatifs des sanctuaires (dans les chunks actifs)
      for (const ch of this.chunks.values()) {
        // optimisation : rien de coûteux
      }
    }
    // météo visuelle
    for (const b of this.bosses || []) { /* noop */ }
  }

  _updateSky(dt) {
    const region = REGIONS[this.regionId] || REGIONS.aetheria;
    const skyCfg = region.sky;
    const a = (this.time - 0.25) * Math.PI * 2;
    this.sunDir.set(Math.cos(a) * 0.62, Math.sin(a), 0.42).normalize();
    this.moonDir.set(-Math.cos(a) * 0.5, Math.max(0.15, -Math.sin(a)), -0.35).normalize();
    const dayT = smoothstep(-0.06, 0.24, this.sunDir.y);
    const nightT = 1 - dayT;
    const weather = this.weather;
    let wf = 0, wcol = 0x5a6470;
    if (weather === 'rain') { wf = 0.5; wcol = 0x5a6a7a; }
    else if (weather === 'storm') { wf = 0.7; wcol = 0x3a4454; }
    else if (weather === 'snow') { wf = 0.32; wcol = 0xc8d4e0; }
    else if (weather === 'sand') { wf = 0.42; wcol = 0xd8b878; }
    else if (weather === 'embers') { wf = 0.25; wcol = 0x4a3a4a; }

    const c = this._cA, n = this._cB;
    const mixSky = (uniform, dayHex, nightHex) => {
      c.setHex(dayHex); n.setHex(nightHex);
      c.lerp(n, nightT);
      if (wf > 0) { n.setHex(wcol); c.lerp(n, wf * (0.35 + nightT * 0.25)); }
      uniform.value.copy(c);
    };
    const u = this.skyMat.uniforms;
    mixSky(u.uTop, skyCfg.top, 0x050a1c);
    mixSky(u.uHorizon, skyCfg.horizon, 0x14203c);
    mixSky(u.uBottom, skyCfg.bottom, 0x080e1c);
    c.setHex(skyCfg.sun); n.setHex(0xbfd0ff); c.lerp(n, nightT); u.uSunColor.value.copy(c);
    u.uSunDir.value.copy(this.sunDir);
    u.uMoonDir.value.copy(this.moonDir);
    u.uStarAlpha.value = nightT * (weather === 'clear' ? 1 : 0.25) * (this.regionId === 'astral' ? 1.25 : 1);
    u.uCloud.value = weather === 'clear' ? 0.22 : weather === 'rain' ? 0.8 : weather === 'storm' ? 0.96 : weather === 'snow' ? 0.64 : weather === 'sand' ? 0.52 : weather === 'embers' ? 0.42 : 0.3;

    // brouillard
    c.setHex(skyCfg.fog); n.setHex(0x0a1220); c.lerp(n, nightT * 0.85);
    if (wf > 0) { n.setHex(wcol); c.lerp(n, wf * 0.55); }
    this.scene.fog.color.copy(c);
    let density = skyCfg.fogDensity * (1 + wf * 0.7) * (nightT * 0.25 + 0.92);
    if (this.inDungeon) { this.scene.fog.color.setHex(0x1a1626); density = 0.022; }
    this.scene.fog.density = density;

    // soleil / lune
    const sun = this.sun;
    c.setHex(skyCfg.sun); n.setHex(0x8fa8ff); c.lerp(n, nightT);
    sun.color.copy(c);
    sun.intensity = (0.1 + dayT * 2.1) * (1 - wf * 0.55);
    const pp = this.game.player ? this.game.player.position : { x: 0, y: 0, z: 0 };
    sun.position.set(pp.x + this.sunDir.x * 85, pp.y + this.sunDir.y * 85, pp.z + this.sunDir.z * 85);
    if (this.sun.target) { this.sun.target.position.set(pp.x, pp.y, pp.z); this.sun.target.updateMatrixWorld(); }
    if (sun.castShadow) {
      // suit le joueur (snap léger)
    }

    // hémisphère
    c.setHex(skyCfg.hemiSky); n.setHex(0x1c2448); c.lerp(n, nightT);
    this.hemi.color.copy(c);
    c.setHex(skyCfg.hemiGround); n.setHex(0x0c1018); c.lerp(n, nightT);
    this.hemi.groundColor.copy(c);
    this.hemi.intensity = (0.36 + dayT * 0.72) * (1 - wf * 0.3);
    if (this.scene.environment) this.scene.environmentIntensity = (0.14 + dayT * 0.58) * (1 - wf * 0.3);
    if (this.inDungeon) { this.hemi.color.setHex(0x8a7ab0); this.hemi.groundColor.setHex(0x3a3048); this.hemi.intensity = 1.5; sun.intensity = 0.45; }

    // eau
    const wu = this.waterMat.uniforms;
    c.setHex(region.water.deep); n.setHex(0x050a18); c.lerp(n, nightT * 0.7);
    wu.uDeep.value.copy(c);
    c.setHex(region.water.shallow); n.setHex(0x0a1428); c.lerp(n, nightT * 0.7);
    wu.uShallow.value.copy(c);
    wu.uSunDir.value.copy(this.sunDir);
    wu.uSunColor.value.copy(sun.color);
    wu.uFogColor.value.copy(this.scene.fog.color);
    wu.uFogDensity.value = this.scene.fog.density;
    wu.uNight.value = nightT;
  }

  // Interpolation pour l'interface (horloge)
  getClockText() {
    const totalMin = Math.floor(this.time * 24 * 60);
    const h = Math.floor(totalMin / 60) % 24, m = totalMin % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }
  isNight() {
    const a = (this.time - 0.25) * Math.PI * 2;
    return Math.sin(a) < 0.02;
  }
}
