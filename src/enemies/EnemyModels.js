// Arcane Realms — Modèles 3D PBR des créatures et animations procédurales

import * as THREE from '../vendor/three.module.js';
import { pbrMaterial } from '../gfx/Materials.js';

// ------------------------------------------------------------ GÉOMÉTRIES PARTAGÉES (rayon 0,5 → scale = taille)
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 18, 12),
  sphereLo: new THREE.SphereGeometry(0.5, 10, 8),
  ico: new THREE.IcosahedronGeometry(0.5, 1),
  icoLo: new THREE.IcosahedronGeometry(0.5, 0),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  cylLo: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  coneLo: new THREE.ConeGeometry(0.5, 1, 6),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  plane: new THREE.PlaneGeometry(1, 1),
  torus: new THREE.TorusGeometry(0.5, 0.1, 8, 20),
};
const CAPS = new Map();
export function capGeo(r, len, seg = 10) {
  const k = r + '_' + len + '_' + seg;
  if (!CAPS.has(k)) CAPS.set(k, new THREE.CapsuleGeometry(r, len, 5, seg));
  return CAPS.get(k);
}

function mkStd(mats, c, e = 0, ei = 0, o = {}) {
  const m = pbrMaterial({
    color: c, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0.05,
    emissive: e, emissiveIntensity: e ? ei : 0, normalScale: o.ns ?? 0.3,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide,
    flatShading: !!o.flat, depthWrite: o.depthWrite !== false,
  });
  m.userData.baseColor = c;
  m.userData.baseEmissive = e;
  m.userData.baseEI = e ? ei : 0;
  mats.push(m);
  return m;
}

function add(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const csp = (p, mat, x, y, z, r, len, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
  add(p, capGeo(r, len), mat, x, y, z, sx, sy, sz, rx, ry, rz);
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ------------------------------------------------------------ DISPATCH
export function createEnemyModel(def) {
  const root = new THREE.Group();
  const mats = [];
  const parts = {};
  const c1 = def.color ?? 0x888888, c2 = def.color2 ?? 0x333333;
  const M = (c, e = 0, ei = 0, o = {}) => mkStd(mats, c, e, ei, o);
  const ctx = { root, parts, mats, M, def, c1, c2, id: def.id || '', shape: def.shape || 'humanoid' };
  const builder = BUILDERS[ctx.shape] || buildHumanoid;
  builder(ctx);
  root.userData.parts = parts;
  root.userData.mats = mats;
  return { group: root, mats, parts };
}

const BUILDERS = {
  slime: buildSlime, beast: buildBeast, spider: buildSpider, golem: buildGolem, treant: buildTreant,
  flying: buildFlying, dragon: buildDragon, crab: buildCrab, humanoid: buildHumanoid,
};

// ------------------------------------------------------------ SLIME
function buildSlime({ root, parts, M, c1, c2 }) {
  const bodyMat = M(c1, c1, 0.16, { rough: 0.16, ns: 0.04 });
  const coreMat = M(c2, c2, 0.55, { rough: 0.3, transparent: true, opacity: 0.8 });
  const white = M(0xffffff, 0, 0, { rough: 0.2, ns: 0.05 });
  const dark = M(0x14141c, 0, 0, { rough: 0.15, ns: 0.05 });
  const body = grp(root, 0, 0.55, 0);
  parts.body = body;
  add(body, GEO.sphere, bodyMat, 0, 0, 0, 1.7, 1.28, 1.7);
  const core = add(body, GEO.ico, coreMat, 0, -0.1, 0.02, 0.78, 0.6, 0.78);
  core.castShadow = false;
  parts.core = core;
  for (const s of [-1, 1]) {
    add(body, GEO.sphere, white, s * 0.3, 0.16, 0.7, 0.27, 0.32, 0.18);
    add(body, GEO.sphere, dark, s * 0.3, 0.16, 0.78, 0.15, 0.18, 0.11);
    add(body, GEO.sphere, white, s * 0.33 + 0.035, 0.22, 0.85, 0.05, 0.055, 0.03).castShadow = false;
  }
  add(body, GEO.sphere, coreMat, 0, -0.22, 0.72, 0.44, 0.16, 0.16).castShadow = false;
  // gouttes de gel autour
  for (let i = 0; i < 5; i++) {
    const a = i * 1.35 + 0.4;
    add(root, GEO.sphere, bodyMat, Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72, 0.3, 0.24, 0.3);
  }
}

// ------------------------------------------------------------ BÊTE (loup)
function buildBeast({ root, parts, M, c1, c2, id }) {
  const fur = M(c1, 0, 0, { rough: 0.82, ns: 0.6 });
  const furDark = M(c2, 0, 0, { rough: 0.84, ns: 0.6 });
  const belly = M(0xd8d0c0, 0, 0, { rough: 0.82, ns: 0.5 });
  const nose = M(0x14141a, 0, 0, { rough: 0.3 });
  const ice = M(0xbfe8ff, 0x6fc8ff, 0.8, { rough: 0.15, ns: 0.05 });
  const eyeM = M(0x111111, id === 'ice_wolf' ? 0x9fe8ff : 0xffdd66, 1.5, { rough: 0.2, ns: 0 });
  const torso = grp(root, 0, 0.9, 0);
  parts.torso = torso;
  add(torso, GEO.sphere, fur, 0, 0.06, 0, 0.74, 0.82, 1.5);
  add(torso, GEO.sphere, fur, 0, 0.08, 0.48, 0.78, 0.86, 0.74);
  add(torso, GEO.sphere, belly, 0, -0.13, 0.14, 0.56, 0.52, 1.2);
  add(torso, GEO.sphere, furDark, 0, 0.3, -0.12, 0.56, 0.34, 1.22);
  // fourrure en épis sur les épaules et le poitrail
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI - Math.PI / 2;
    add(torso, GEO.cone, furDark, Math.sin(a) * 0.32, 0.38, 0.5 + Math.cos(a) * 0.12, 0.2, 0.32, 0.2, -0.5, 0, -Math.sin(a) * 0.5);
  }
  if (id === 'ice_wolf') {
    for (let i = 0; i < 5; i++) add(torso, GEO.cone, ice, 0, 0.48 - Math.abs(i - 2) * 0.025, 0.35 - i * 0.24, 0.13, 0.34 - Math.abs(i - 2) * 0.05, 0.13, -0.4, 0, 0);
  }
  const neck = grp(torso, 0, 0.2, 0.62);
  csp(neck, fur, 0, 0.14, 0.08, 0.17, 0.22, 1.05, 1, 1.1, 0.55, 0, 0);
  add(neck, GEO.sphere, furDark, 0, 0.16, 0.06, 0.56, 0.34, 0.46, 0.5, 0, 0); // crinière
  const head = grp(torso, 0, 0.36, 0.3);
  parts.head = head;
  add(head, GEO.sphere, fur, 0, 0, 0, 0.46, 0.42, 0.5);
  add(head, GEO.sphere, furDark, 0, -0.04, 0.24, 0.28, 0.21, 0.4);
  add(head, GEO.sphere, nose, 0, 0.0, 0.43, 0.12, 0.1, 0.1);
  for (const s of [-1, 1]) {
    add(head, GEO.cone, furDark, s * 0.17, 0.25, -0.08, 0.16, 0.32, 0.14, -0.15, 0, s * -0.25);
    add(head, GEO.sphere, eyeM, s * 0.115, 0.04, 0.2, 0.1, 0.075, 0.05);
    add(head, GEO.sphere, fur, s * 0.17, -0.03, 0.08, 0.2, 0.24, 0.28);
  }
  const jaw = grp(head, 0, -0.1, 0.12);
  parts.jaw = jaw;
  add(jaw, GEO.sphere, furDark, 0, -0.02, 0.12, 0.23, 0.11, 0.32);
  add(jaw, GEO.sphere, M(0xb03a3a, 0, 0, { rough: 0.4 }), 0, 0.025, 0.05, 0.14, 0.05, 0.24);
  const mkLeg = (x, z, key, front) => {
    const up = grp(root, x, 0.8, z);
    csp(up, fur, 0, -0.16, 0, 0.085, 0.2, 1, 1, 1.05, front ? 0.12 : -0.12);
    const lo = grp(up, 0, -0.33, 0);
    csp(lo, furDark, 0, -0.15, 0, 0.06, 0.22, 1, 1, 1);
    add(lo, GEO.sphere, furDark, 0, -0.31, 0.05, 0.17, 0.12, 0.26);
    parts[key] = up; parts[key + 'Lo'] = lo;
  };
  mkLeg(-0.2, 0.42, 'legFL', true); mkLeg(0.2, 0.42, 'legFR', true);
  mkLeg(-0.2, -0.42, 'legBL', false); mkLeg(0.2, -0.42, 'legBR', false);
  const tail = grp(torso, 0, 2.12 - 0.9, -0.72);
  parts.tail = tail;
  csp(tail, fur, 0, 0.04, -0.22, 0.075, 0.26, 1, 1, 1, -1.25, 0, 0);
  const tail2 = grp(tail, 0, 0.1, -0.38);
  parts.tail2 = tail2;
  csp(tail2, furDark, 0, 0.02, -0.18, 0.06, 0.24, 1, 1, 1, -1.3, 0, 0);
  add(tail2, GEO.sphere, furDark, 0, 0.08, -0.34, 0.14, 0.14, 0.16);
}

// ------------------------------------------------------------ ARAIGNÉE
function buildSpider({ root, parts, M, c1, c2 }) {
  const chitin = M(c1, c1, 0.06, { rough: 0.32, metal: 0.15, ns: 0.35 });
  const chitin2 = M(c2, c2, 0.14, { rough: 0.36, ns: 0.3 });
  const eyeM = M(0x111111, 0xff5566, 1.5, { rough: 0.2, ns: 0 });
  const fang = M(0xe8e0d0, 0, 0, { rough: 0.4 });
  const body = grp(root, 0, 0.78, 0);
  parts.body = body;
  add(body, GEO.sphere, chitin, 0, 0.12, -0.38, 1.14, 0.94, 1.32);
  add(body, GEO.sphere, chitin2, 0, 0.44, -0.42, 0.62, 0.24, 0.82);
  for (let i = 0; i < 3; i++) add(body, GEO.cone, chitin2, 0, 0.56, -0.18 - i * 0.3, 0.13, 0.22, 0.13, -0.2);
  add(body, GEO.sphere, chitin2, 0, 0.02, 0.34, 0.64, 0.52, 0.64);
  for (const s of [-1, 1]) {
    add(body, GEO.sphere, eyeM, s * 0.14, 0.1, 0.6, 0.11, 0.11, 0.07);
    add(body, GEO.sphere, eyeM, s * 0.25, 0.06, 0.54, 0.075, 0.075, 0.05);
    add(body, GEO.cone, fang, s * 0.14, -0.16, 0.56, 0.09, 0.3, 0.09, 2.6, 0, s * 0.25);
  }
  parts.legs = [];
  parts.legJoints = [];
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const z = 0.36 - i * 0.27;
      const leg = grp(body, s * 0.27, 0.02, z);
      leg.rotation.y = s * (0.35 - i * 0.2);
      leg.rotation.z = s * (1.02 - i * 0.1);
      leg.rotation.x = -0.25 + i * 0.12;
      csp(leg, chitin, 0, 0.33, 0, 0.05, 0.52, 1.05, 1, 1.05);
      const knee = grp(leg, 0, 0.66, 0);
      knee.rotation.z = -s * 1.75;
      knee.rotation.x = 0.35 - i * 0.1;
      csp(knee, chitin2, 0, 0.36, 0, 0.04, 0.64, 1, 1, 1);
      parts.legs.push(leg);
      parts.legJoints.push(knee);
      leg.userData.legIdx = i;
      leg.userData.side = s;
    }
  }
}

// ------------------------------------------------------------ GOLEM
function buildGolem({ root, parts, M, c1, c2, id }) {
  const stone = M(c1, 0, 0, { rough: 0.86, ns: 0.7, flat: true });
  const stoneDark = M(c2, 0, 0, { rough: 0.88, ns: 0.6, flat: true });
  const glow = M(c2, c2, 1.6, { rough: 0.3, ns: 0 });
  const ice = M(0xbfe8ff, 0x6fc8ff, 0.8, { rough: 0.14, ns: 0.05 });
  const body = grp(root, 0, 1.6, 0);
  parts.body = body;
  add(body, GEO.ico, stone, 0, 0.1, 0, 2.2, 2.2, 1.65);
  add(body, GEO.ico, stone, 0, -0.62, 0, 1.65, 1.3, 1.3);
  add(body, GEO.ico, stoneDark, 0, 0.38, 0.42, 1.32, 1.1, 1.0);
  add(body, GEO.octa, glow, 0, 0.22, 0.86, 0.42, 0.58, 0.35).castShadow = false;
  for (const [x, y, z, rz, h] of [[-0.42, 0.12, 0.74, 0.5, 0.6], [0.44, -0.18, 0.7, -0.4, 0.5], [0, -0.74, 0.56, 0.1, 0.4]]) {
    add(body, GEO.box, glow, x, y, z, 0.06, h, 0.06, 0, 0, rz).castShadow = false;
  }
  for (let i = 0; i < 4; i++) add(body, GEO.ico, stone, Math.cos(i * 1.6) * 0.82, 0.78, Math.sin(i * 1.6) * 0.5, 0.62, 0.55, 0.62);
  if (id === 'ice_golem' || id === 'boss_gardien') {
    const mat = id === 'ice_golem' ? ice : M(0xffc84a, 0xffb43a, 0.9, { rough: 0.2 });
    for (const [x, y, z, rz, h] of [[-0.72, 1.05, -0.1, 0.45, 0.62], [0.74, 1.02, 0.05, -0.4, 0.55], [0.05, 1.16, 0.3, 0.05, 0.5], [-0.3, 1.0, -0.42, 0.3, 0.46]]) {
      add(body, GEO.cone, mat, x, y, z, 0.2, h, 0.2, -0.15, 0, rz);
    }
  }
  if (id === 'star_golem') {
    for (let i = 0; i < 3; i++) {
      const ring = add(body, GEO.torus, M(0xd8c8ff, 0xb08aff, 1.6, { rough: 0.25 }), 0, 0.2, 0, 2.1 + i * 0.28, 2.1 + i * 0.28, 0.3, Math.PI / 2 + (i - 1) * 0.3, i * 0.8, 0);
      ring.castShadow = false;
    }
  }
  const head = grp(body, 0, 0.88, 0.12);
  parts.head = head;
  add(head, GEO.ico, stoneDark, 0, 0.08, 0, 1.05, 0.88, 0.95);
  add(head, GEO.box, stone, 0, 0.26, 0.3, 0.9, 0.22, 0.34, 0.25, 0, 0);
  for (const s of [-1, 1]) add(head, GEO.box, glow, s * 0.24, 0.05, 0.44, 0.24, 0.11, 0.08).castShadow = false;
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    add(body, GEO.ico, stone, s * 0.88, 0.55, 0, 1.05, 0.9, 1.0);
    const arm = grp(body, s * 0.98, 0.5, 0);
    parts['arm' + key] = arm;
    csp(arm, stone, 0, -0.4, 0, 0.24, 0.36, 1, 1, 1.06);
    const fore = grp(arm, 0, -0.8, 0);
    parts['fore' + key] = fore;
    add(fore, GEO.ico, stone, 0, -0.3, 0.02, 0.74, 1.0, 0.78);
    add(fore, GEO.ico, stoneDark, 0, -0.72, 0.04, 0.88, 0.76, 0.86);
    add(fore, GEO.box, glow, s * -0.02, -0.62, 0.36, 0.34, 0.07, 0.07, 0, 0, 0.3).castShadow = false;
  }
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const leg = grp(body, s * 0.36, -0.85, 0);
    parts['leg' + key] = leg;
    add(leg, GEO.ico, stoneDark, 0, -0.2, 0, 0.62, 0.8, 0.68);
    const shin = grp(leg, 0, -0.42, 0);
    parts['shin' + key] = shin;
    add(shin, GEO.ico, stone, 0, -0.12, 0.02, 0.58, 0.7, 0.62);
    add(shin, GEO.ico, stoneDark, 0, -0.22, 0.14, 0.7, 0.28, 0.95);
  }
}

// ------------------------------------------------------------ ENT SYLVESTRE
function buildTreant({ root, parts, M, c1, c2 }) {
  const bark = M(c1, 0, 0, { rough: 0.9, ns: 0.8 });
  const barkDark = M(0x33221a, 0, 0, { rough: 0.92, ns: 0.7 });
  const leaf = M(c2, c2, 0.12, { rough: 0.85, ns: 0.55 });
  const leafDark = M(new THREE.Color(c2).multiplyScalar(0.55), 0, 0, { rough: 0.88, ns: 0.55 });
  const glowY = M(0xffe066, 0xffe066, 1.6, { rough: 0.3, ns: 0 });
  const hollow = M(0x160f0a, 0, 0, { rough: 0.95, ns: 0.2 });
  const body = grp(root, 0, 0, 0);
  parts.body = body;
  add(body, new THREE.CylinderGeometry(0.42, 0.68, 2.5, 14, 3), bark, 0, 1.4, 0, 1, 1, 0.95);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.35;
    add(body, GEO.cone, bark, Math.sin(a) * 0.55, 0.26, Math.cos(a) * 0.55, 0.34, 0.86, 0.34, Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15);
  }
  for (let i = 0; i < 6; i++) add(body, GEO.box, barkDark, (i % 2 ? 0.12 : -0.1), 0.45 + i * 0.38, 0.56, 0.11, 0.46, 0.1, 0, 0.35 * i, i % 2 ? 0.12 : -0.1);
  for (const s of [-1, 1]) {
    add(body, GEO.sphere, glowY, s * 0.2, 2.05, 0.56, 0.15, 0.11, 0.1).castShadow = false;
    add(body, GEO.box, barkDark, s * 0.2, 2.18, 0.58, 0.34, 0.09, 0.12, 0, 0, s * -0.28);
  }
  add(body, GEO.box, hollow, 0, 1.74, 0.57, 0.48, 0.2, 0.14);
  add(body, GEO.sphere, barkDark, 0, 2.95, 0, 1.15, 0.6, 1.0);
  const crown = grp(body, 0, 2.95, 0);
  parts.crown = crown;
  add(crown, GEO.ico, leaf, 0, 0.38, 0, 1.95, 1.55, 1.95);
  add(crown, GEO.ico, leafDark, 0.78, 0.18, 0.3, 1.35, 1.1, 1.35);
  add(crown, GEO.ico, leaf, -0.74, 0.22, -0.25, 1.3, 1.05, 1.3);
  add(crown, GEO.ico, leafDark, 0.12, 0.8, -0.45, 1.22, 0.92, 1.22);
  add(crown, GEO.ico, leaf, -0.4, 0.55, 0.62, 1.05, 0.85, 1.05);
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const arm = grp(body, s * 0.78, 2.35, 0.05);
    arm.rotation.z = s * 0.35;
    parts['arm' + key] = arm;
    csp(arm, bark, 0, -0.5, 0.02, 0.15, 0.72, 1.1, 1, 1.05);
    add(arm, GEO.ico, leaf, s * 0.28, 0.08, 0, 0.92, 0.66, 0.92);
    add(arm, GEO.ico, leafDark, s * -0.1, 0.15, -0.15, 0.7, 0.5, 0.7);
    const fore = grp(arm, 0, -1.05, 0.05);
    parts['fore' + key] = fore;
    csp(fore, bark, 0, -0.4, 0.1, 0.12, 0.62, 1, 1, 1, 0.25, 0, 0);
    for (let i = -1; i <= 1; i++) add(fore, GEO.cone, barkDark, i * 0.13, -0.84, 0.26 - Math.abs(i) * 0.05, 0.1, 0.44, 0.1, 0.5, 0, i * -0.25);
  }
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const leg = grp(body, s * 0.32, 0.74, 0);
    parts['leg' + key] = leg;
    csp(leg, bark, 0, -0.3, 0, 0.17, 0.4, 1.1, 1, 1.1);
    add(leg, GEO.sphere, barkDark, 0, -0.64, 0.1, 0.52, 0.24, 0.74);
  }
}

// ------------------------------------------------------------ CRÉATURE VOLANTE (fée, spectre, sirène, lueur)
function buildFlying({ root, parts, M, c1, c2 }) {
  const m1 = M(c1, c1, 0.32, { rough: 0.4, ns: 0.15 });
  const m2 = M(c2, c2, 0.8, { rough: 0.32, ns: 0.1 });
  const wisp = M(c1, c1, 0.5, { rough: 0.35, transparent: true, opacity: 0.82, depthWrite: false });
  const eyeM = M(0x111111, 0xffffff, 1.5, { rough: 0.2, ns: 0 });
  const body = grp(root, 0, 1.0, 0);
  parts.body = body;
  add(body, new THREE.ConeGeometry(0.5, 1.25, 14, 1, true), wisp, 0, -0.55, 0, 1.15, 1, 1.0, Math.PI, 0, 0).castShadow = false;
  add(body, GEO.sphere, m1, 0, 0.42, 0, 0.78, 0.92, 0.72);
  add(body, GEO.sphere, m2, 0, 0.2, 0.06, 0.52, 0.5, 0.5);
  const head = grp(body, 0, 0.98, 0.04);
  parts.head = head;
  add(head, GEO.sphere, m1, 0, 0, 0, 0.5, 0.52, 0.48);
  add(head, GEO.sphere, eyeM, -0.11, 0.02, 0.21, 0.085, 0.065, 0.05);
  add(head, GEO.sphere, eyeM, 0.11, 0.02, 0.21, 0.085, 0.065, 0.05);
  add(head, GEO.octa, m2, 0, 0.35, 0, 0.16, 0.27, 0.16).castShadow = false;
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const wing = grp(body, s * 0.28, 0.62, -0.14);
    parts['wing' + key] = wing;
    for (let i = 0; i < 3; i++) {
      const feather = add(wing, GEO.sphere, m2, s * (0.44 + i * 0.22), 0.12 - i * 0.12, -0.06 - i * 0.04, 0.95 - i * 0.15, 0.065, 0.44 - i * 0.06, 0, 0, s * (0.25 + i * 0.15));
      feather.castShadow = false;
    }
    csp(wing, m1, s * 0.42, 0.06, 0, 0.042, 0.5, 1, 1, 1, 0, 0, s * 1.35);
    csp(body, m1, s * 0.44, 0.28, 0.04, 0.045, 0.32, 1, 1, 1, 0, 0, s * 0.45);
  }
  add(body, new THREE.TorusGeometry(0.3, 0.025, 6, 20), m2, 0, 0.64, 0, 1, 1, 1, Math.PI / 2, 0, 0).castShadow = false; // auréole
  const orb = add(body, GEO.octa, m2, 0.55, 0.45, 0.25, 0.2, 0.28, 0.2);
  orb.castShadow = false;
  parts.orb = orb;
}

// ------------------------------------------------------------ DRAGON
function buildDragon({ root, parts, M, c1, c2, id }) {
  const scale = M(c1, 0, 0, { rough: 0.4, metal: 0.18, ns: 0.35 });
  const scaleDark = M(c2, c2, 0.2, { rough: 0.44, ns: 0.3 });
  const belly = M(0xe8d8b8, 0, 0, { rough: 0.6, ns: 0.35 });
  const horn = M(0x2a2632, 0, 0, { rough: 0.38, ns: 0.2 });
  const tooth = M(0xf2ecd8, 0, 0, { rough: 0.32 });
  const membrane = M(c2, c2, 0.24, { rough: 0.5, transparent: true, opacity: 0.94, side: THREE.DoubleSide, ns: 0.25 });
  const eyeM = M(0x111111, id === 'boss_frostmar' || id === 'dragonling' ? 0x9fe8ff : 0xffcc44, 1.7, { rough: 0.2, ns: 0 });
  const body = grp(root, 0, 1.55, 0);
  parts.body = body;
  add(body, GEO.sphere, scale, 0, 0.2, 0, 0.95, 1.0, 1.85);
  add(body, GEO.sphere, belly, 0, -0.08, 0.2, 0.72, 0.72, 1.45);
  add(body, GEO.sphere, scale, 0, 0.3, 0.62, 0.84, 0.88, 0.82);
  for (let i = 0; i < 6; i++) add(body, GEO.cone, scaleDark, 0, 0.74 - i * 0.03, 0.6 - i * 0.3, 0.16, 0.4 - i * 0.025, 0.16, -0.35);
  const neck = grp(body, 0, 0.55, 0.72);
  parts.neck = neck;
  csp(neck, scale, 0, 0.3, 0.12, 0.2, 0.36, 1.05, 1, 1.05, 0.5, 0, 0);
  const neck2 = grp(neck, 0, 0.68, 0.34);
  parts.neck2 = neck2;
  csp(neck2, scale, 0, 0.22, 0.12, 0.17, 0.3, 1.05, 1, 1.05, 0.65, 0, 0);
  const head = grp(neck2, 0, 0.58, 0.32);
  parts.head = head;
  add(head, GEO.sphere, scale, 0, 0, 0, 0.58, 0.5, 0.68);
  add(head, GEO.sphere, scale, 0, -0.02, 0.32, 0.42, 0.34, 0.56);
  add(head, GEO.sphere, scaleDark, 0, 0.1, 0.12, 0.52, 0.24, 0.44);
  const jaw = grp(head, 0, -0.13, 0.08);
  parts.jaw = jaw;
  add(jaw, GEO.sphere, belly, 0, -0.05, 0.22, 0.36, 0.14, 0.52);
  add(jaw, GEO.sphere, scaleDark, 0, -0.1, 0.1, 0.34, 0.12, 0.5);
  for (const s of [-1, 1]) {
    add(head, GEO.cone, horn, s * 0.2, 0.3, -0.18, 0.14, 0.52, 0.14, -0.75, 0, s * -0.28);
    add(head, GEO.sphere, eyeM, s * 0.21, 0.06, 0.22, 0.1, 0.075, 0.06);
    add(head, GEO.cone, tooth, s * 0.12, -0.13, 0.42, 0.05, 0.14, 0.05, Math.PI, 0, 0);
    add(head, GEO.cone, scaleDark, s * 0.26, 0.05, -0.1, 0.1, 0.24, 0.1, -0.6, 0, s * -0.6);
  }
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const wing = grp(body, s * 0.38, 0.6, 0.12);
    parts['wing' + key] = wing;
    wing.rotation.z = s * 0.32;
    csp(wing, scaleDark, s * 0.5, 0.12, -0.05, 0.09, 0.75, 1, 1, 1, 0, 0, s * 1.15);
    add(wing, GEO.sphere, membrane, s * 0.98, 0.1, -0.32, 2.35, 0.09, 1.6, 0.18, s * 0.35, s * 0.1).castShadow = false;
    csp(wing, scaleDark, s * 1.05, 0.08, -0.34, 0.055, 1.15, 1, 1, 1, 0.15, 0, s * 1.42);
    csp(wing, scaleDark, s * 0.86, 0.02, -0.74, 0.045, 0.85, 1, 1, 1, 1.0, 0, s * 1.25);
    add(wing, GEO.cone, scaleDark, s * 1.62, 0.12, -0.42, 0.1, 0.3, 0.1, 0, 0, s * 1.35);
  }
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const fl = grp(body, s * 0.38, -0.3, 0.58);
    parts['legF' + key] = fl; parts['leg' + (key === 'L' ? 'FL' : 'FR')] = fl;
    csp(fl, scale, 0, -0.26, 0.02, 0.12, 0.36, 1.1, 1, 1.1, 0.2, 0, 0);
    add(fl, GEO.sphere, scaleDark, 0, -0.52, 0.1, 0.36, 0.22, 0.48);
    for (let i = -1; i <= 1; i++) add(fl, GEO.cone, horn, i * 0.11, -0.56, 0.3, 0.07, 0.2, 0.07, 1.3, 0, 0);
    const bl = grp(body, s * 0.42, -0.28, -0.58);
    parts['legB' + key] = bl; parts['leg' + (key === 'L' ? 'BL' : 'BR')] = bl;
    csp(bl, scale, 0, -0.26, 0, 0.15, 0.4, 1.1, 1, 1.1, -0.2, 0, 0);
    add(bl, GEO.sphere, scaleDark, 0, -0.54, 0.08, 0.38, 0.22, 0.5);
  }
  const tailSegs = [];
  let parent = body;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group();
    if (i === 0) seg.position.set(0, 0.14, -0.78); else seg.position.set(0, 0, -0.5);
    parent.add(seg);
    const r = 0.2 - i * 0.035;
    csp(seg, i % 2 ? scaleDark : scale, 0, 0, -0.24, r, 0.34, 1, 1, 1.05, Math.PI / 2, 0, 0);
    if (i > 0) add(seg, GEO.cone, scaleDark, 0, 0.17, -0.2, 0.12, 0.3, 0.12, -0.4, 0, 0);
    tailSegs.push(seg);
    parent = seg;
  }
  add(parent, GEO.cone, scaleDark, 0, 0, -0.58, 0.26, 0.5, 0.26, -Math.PI / 2, 0, 0);
  parts.tail = tailSegs[0];
  parts.tailSegs = tailSegs;
}

// ------------------------------------------------------------ CRABE COLOSSAL
function buildCrab({ root, parts, M, c1, c2 }) {
  const shell = M(c1, 0, 0, { rough: 0.36, metal: 0.12, ns: 0.45 });
  const acc = M(c2, c2, 0.14, { rough: 0.4, ns: 0.3 });
  const eyeM = M(0x111111, 0xffdd66, 1.6, { rough: 0.2, ns: 0 });
  const body = grp(root, 0, 0.55, 0);
  parts.body = body;
  add(body, GEO.sphere, shell, 0, 0.32, 0, 2.1, 1.05, 1.65);
  add(body, GEO.sphere, shell, 0, 0.2, -0.26, 1.85, 0.82, 1.3);
  add(body, GEO.sphere, acc, 0, 0.74, -0.05, 0.7, 0.28, 0.5);
  for (let i = 0; i < 4; i++) add(body, GEO.cone, acc, (i - 1.5) * 0.32, 0.74, 0.14, 0.12, 0.26, 0.12, -0.2);
  add(body, GEO.sphere, acc, 0, 0.22, 0.62, 1.1, 0.3, 0.42);
  for (const s of [-1, 1]) {
    add(body, GEO.cyl, acc, s * 0.3, 0.86, 0.48, 0.07, 0.34, 0.07, 0.35, 0, s * -0.15);
    add(body, GEO.sphere, eyeM, s * 0.34, 1.04, 0.56, 0.15, 0.15, 0.15);
  }
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const claw = grp(body, s * 0.9, 0.32, 0.4);
    parts['claw' + key] = claw;
    claw.rotation.y = s * -0.3;
    csp(claw, shell, s * 0.15, 0.02, 0.18, 0.13, 0.42, 1.05, 1, 1.05, 1.15, 0, s * -0.4);
    add(claw, GEO.sphere, shell, s * 0.3, 0.12, 0.56, 0.64, 0.44, 0.8);
    const pincer = grp(claw, s * 0.3, 0.14, 0.86);
    parts['pincer' + key] = pincer;
    add(pincer, GEO.cone, acc, 0, 0.05, 0.22, 0.24, 0.62, 0.18, 1.35, 0, 0);
    add(pincer, GEO.cone, acc, 0, -0.2, 0.2, 0.2, 0.5, 0.16, 1.7, 0, 0);
  }
  parts.legs = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = grp(body, s * 0.72, 0.05, 0.28 - i * 0.36);
      leg.rotation.z = s * 0.85;
      leg.rotation.y = s * (0.45 - i * 0.32);
      csp(leg, shell, 0, 0.2, 0, 0.075, 0.36, 1, 1, 1);
      const knee = grp(leg, 0, 0.42, 0);
      knee.rotation.z = -s * 1.45;
      csp(knee, acc, 0, 0.22, 0, 0.055, 0.42, 1, 1, 1);
      parts.legs.push(leg);
    }
  }
}

// ------------------------------------------------------------ HUMAÏNOÏDES & BOSS
function buildHumanoid(ctx) {
  const { root, parts, M, c1, c2, id, def } = ctx;
  const isSkeleton = id === 'skeleton', isMummy = id === 'mummy', isGoblin = id === 'goblin';
  const isKnight = id === 'dark_knight' || id === 'boss_malakar';
  const isPirate = id === 'pirate', isSentinel = id === 'astral_sentinel', isKhepri = id === 'boss_khepri';
  const armored = isKnight || isSentinel || isKhepri || !!def.armored;
  const skin = M(isSkeleton ? 0xe8e2d2 : isMummy ? 0xbfae82 : isPirate ? 0xd0a078 : c1, 0, 0, { rough: 0.58, ns: 0.25 });
  const cloth = M(c2, 0, 0, { rough: 0.82, ns: 0.45 });
  const clothDark = M(new THREE.Color(c2).multiplyScalar(0.45), 0, 0, { rough: 0.86, ns: 0.45 });
  const metal = M(isKnight ? 0x565b6a : isSentinel ? 0xc8c0e8 : isKhepri ? 0xd9b45a : 0xaab2c0, 0, 0, { rough: 0.28, metal: 0.92, ns: 0.14 });
  const gold = M(0xd9b45a, 0x30200a, 0.4, { rough: 0.26, metal: 0.95, ns: 0.1 });
  const leather = M(0x3a2a1c, 0, 0, { rough: 0.62, ns: 0.5 });
  const darkM = M(0x14141c, 0, 0, { rough: 0.5 });
  const boneM = M(0xe8e2d2, 0, 0, { rough: 0.55, ns: 0.2 });
  const wraps = M(0xc4b388, 0, 0, { rough: 0.8, ns: 0.55 });
  const glowM = M(c2, c2, 1.4, { rough: 0.25, ns: 0 });
  const eyeGlow = isSkeleton || isKnight ? 0xb06bff : isKhepri ? 0xffd27a : isMummy ? 0xffb84a : 0xffdd66;
  const eyeM = M(0x111111, eyeGlow, 1.6, { rough: 0.2, ns: 0 });
  const white = M(0xe8e4da, 0, 0, { rough: 0.3 });
  const torsoM = armored ? metal : (isSkeleton ? boneM : (isGoblin ? cloth : (isMummy ? wraps : cloth)));

  // bassin
  const hips = grp(root, 0, 0.96, 0);
  parts.hips = hips;
  add(hips, GEO.sphere, isSkeleton ? boneM : clothDark, 0, 0, 0, 0.44, 0.32, 0.31);
  add(hips, GEO.cyl, leather, 0, 0.1, 0, 0.45, 0.085, 0.33);
  add(hips, GEO.box, gold, 0, 0.1, 0.17, 0.085, 0.075, 0.03);

  // torse
  const torso = grp(hips, 0, 0.07, 0);
  parts.torso = torso;
  if (isSkeleton) {
    add(torso, GEO.cyl, boneM, 0, 0.3, -0.03, 0.09, 0.62, 0.09);
    for (let i = 0; i < 4; i++) add(torso, GEO.torus, boneM, 0, 0.14 + i * 0.115, 0.03, 0.46 - i * 0.035, 0.28, 0.36, Math.PI / 2, 0, 0);
    add(torso, GEO.sphere, boneM, 0, 0.52, 0, 0.6, 0.2, 0.27);
    add(torso, GEO.box, clothDark, 0, -0.1, 0.16, 0.3, 0.38, 0.04, 0.08);
  } else {
    csp(torso, isMummy ? wraps : (isGoblin ? skin : cloth), 0, 0.12, 0, 0.155, 0.13, 1.1, 1, 0.78);
    csp(torso, torsoM, 0, 0.33, 0, 0.205, 0.16, 1.22, 1, 0.76);
    add(torso, GEO.sphere, torsoM, 0, 0.46, 0, 0.58, 0.19, 0.29);
    if (isKnight) {
      add(torso, GEO.box, gold, 0, 0.34, 0.165, 0.045, 0.36, 0.02);
      add(torso, GEO.octa, glowM, 0, 0.4, 0.17, 0.11, 0.15, 0.04).castShadow = false;
      for (const s of [-1, 1]) {
        add(torso, GEO.sphere, metal, s * 0.33, 0.47, 0, 0.4, 0.26, 0.42);
        add(torso, GEO.cone, metal, s * 0.4, 0.62, 0, 0.12, 0.34, 0.12, 0, 0, s * -0.35);
      }
    } else if (isKhepri) {
      add(torso, GEO.torus, gold, 0, 0.47, 0, 0.72, 0.34, 0.48, Math.PI / 2, 0, 0);
      add(torso, GEO.sphere, cloth, 0, 0.16, 0.145, 0.3, 0.3, 0.05);
      add(torso, GEO.octa, glowM, 0, 0.3, 0.175, 0.12, 0.17, 0.05).castShadow = false;
    } else if (isSentinel) {
      add(torso, GEO.box, glowM, 0, 0.34, 0.165, 0.05, 0.34, 0.02).castShadow = false;
      add(torso, GEO.torus, gold, 0, 0.47, 0, 0.62, 0.3, 0.4, Math.PI / 2, 0, 0);
      for (const s of [-1, 1]) add(torso, GEO.sphere, metal, s * 0.32, 0.47, 0, 0.38, 0.24, 0.4);
    } else if (isPirate) {
      add(torso, GEO.box, leather, 0, 0.28, 0.152, 0.06, 0.58, 0.028, 0, 0, 0.62);
      add(torso, GEO.sphere, cloth, 0, 0.46, 0, 0.6, 0.2, 0.31);
      add(torso, GEO.box, gold, 0, 0.14, 0.155, 0.11, 0.09, 0.03);
    } else if (isGoblin) {
      add(torso, GEO.box, leather, 0, 0.26, 0.148, 0.055, 0.5, 0.025, 0, 0, -0.6);
      add(torso, GEO.torus, leather, 0, 0.14, 0, 0.42, 0.22, 0.31, Math.PI / 2, 0, 0);
    } else if (isMummy) {
      for (let i = 0; i < 4; i++) add(torso, GEO.torus, clothDark, 0, 0.1 + i * 0.12, 0, 0.5 - i * 0.03, 0.29, 0.36, Math.PI / 2 + (i % 2 ? 0.12 : -0.1), 0, 0);
    }
  }
  // pans / jupes
  if (isKnight) {
    add(hips, new THREE.CylinderGeometry(0.27, 0.4, 0.56, 14, 1, true, Math.PI - 1.35, 2.7), M(0x2a2036, 0, 0, { rough: 0.85, ns: 0.5, side: THREE.DoubleSide }), 0, -0.28, 0);
    for (const s of [-1, 1]) add(hips, GEO.box, metal, s * 0.2, -0.12, 0.06, 0.2, 0.3, 0.22, 0.05, 0, s * 0.12);
  } else if (isPirate) {
    add(hips, new THREE.CylinderGeometry(0.26, 0.42, 0.7, 14, 1, true, Math.PI + 0.5, Math.PI * 2 - 1.0), cloth, 0, -0.34, 0, 1, 1, 0.85);
  } else if (isMummy) {
    add(hips, new THREE.ConeGeometry(0.34, 0.7, 10, 1, true), clothDark, 0, -0.32, 0, 1, 1, 0.85);
  } else if (isGoblin) {
    for (let i = 0; i < 5; i++) { const a = i * 1.26; add(hips, GEO.cone, clothDark, Math.cos(a) * 0.18, -0.2, Math.sin(a) * 0.14, 0.14, 0.34, 0.1, Math.PI, a, 0); }
  } else if (isKhepri || isSentinel) {
    for (let i = -2; i <= 2; i++) add(hips, GEO.box, isKhepri ? gold : metal, i * 0.075, -0.26, 0.11 - Math.abs(i) * 0.02, 0.065, 0.5 - Math.abs(i) * 0.03, 0.06, 0, 0, 0.04);
  } else {
    add(hips, new THREE.CylinderGeometry(0.24, 0.32, 0.4, 12, 1, true, Math.PI - 1.4, 2.8), clothDark, 0, -0.2, 0, 1, 1, 0.9);
  }

  // tête
  const head = grp(torso, 0, 0.58, 0.005);
  parts.head = head;
  if (isSkeleton) {
    add(head, GEO.sphere, boneM, 0, 0.14, 0.01, 0.38, 0.4, 0.42);
    add(head, GEO.box, boneM, 0, 0.02, 0.09, 0.3, 0.14, 0.27);
    add(head, GEO.box, darkM, 0, -0.03, 0.17, 0.2, 0.04, 0.1);
    for (const s of [-1, 1]) {
      add(head, GEO.sphere, darkM, s * 0.095, 0.15, 0.19, 0.13, 0.12, 0.07);
      add(head, GEO.sphere, eyeM, s * 0.095, 0.15, 0.22, 0.055, 0.055, 0.04);
    }
    add(head, GEO.sphere, darkM, 0, 0.09, 0.215, 0.05, 0.065, 0.04);
  } else if (isKnight) {
    add(head, GEO.sphere, metal, 0, 0.15, 0, 0.42, 0.47, 0.46);
    add(head, GEO.sphere, metal, 0, 0.04, 0.08, 0.36, 0.3, 0.4);
    add(head, GEO.box, darkM, 0, 0.13, 0.2, 0.28, 0.055, 0.1);
    add(head, GEO.box, glowM, 0, 0.13, 0.225, 0.22, 0.03, 0.06).castShadow = false;
    add(head, GEO.box, darkM, 0, -0.02, 0.2, 0.1, 0.12, 0.09);
    add(head, GEO.cone, metal, 0, 0.44, -0.04, 0.14, 0.36, 0.24);
    for (const s of [-1, 1]) {
      add(head, GEO.cone, id === 'boss_malakar' ? glowM : metal, s * 0.2, 0.36, -0.02, 0.12, 0.42, 0.12, -0.35, 0, s * -0.55).castShadow = id !== 'boss_malakar';
      add(head, GEO.box, gold, s * 0.21, 0.13, 0.18, 0.05, 0.2, 0.06);
    }
  } else if (isKhepri) {
    add(head, GEO.sphere, wraps, 0, 0.13, 0.01, 0.38, 0.42, 0.4);
    add(head, GEO.sphere, gold, 0, 0.18, -0.06, 0.58, 0.5, 0.48);
    const stripe = M(0x24407a, 0, 0, { rough: 0.6, ns: 0.35 });
    for (let i = 0; i < 3; i++) add(head, GEO.box, stripe, -0.22 + i * 0.22, 0.22, -0.02, 0.055, 0.45, 0.46);
    add(head, GEO.box, stripe, 0, -0.28, 0.15, 0.18, 0.32, 0.07);
    for (const s of [-1, 1]) {
      add(head, GEO.sphere, white, s * 0.1, 0.14, 0.19, 0.1, 0.06, 0.05);
      add(head, GEO.sphere, eyeM, s * 0.1, 0.14, 0.215, 0.06, 0.045, 0.035);
      add(head, GEO.box, darkM, s * 0.1, 0.2, 0.2, 0.13, 0.03, 0.05, 0, 0, s * -0.15);
    }
    add(head, GEO.cone, gold, 0, 0.5, -0.02, 0.1, 0.24, 0.1);
  } else if (isSentinel) {
    add(head, GEO.sphere, metal, 0, 0.15, 0, 0.4, 0.46, 0.44);
    add(head, GEO.sphere, metal, 0, 0.04, 0.07, 0.34, 0.28, 0.38);
    add(head, GEO.box, glowM, 0, 0.14, 0.195, 0.24, 0.045, 0.07).castShadow = false;
    add(head, GEO.box, darkM, 0, 0.14, 0.215, 0.18, 0.028, 0.05);
    add(head, GEO.octa, gold, 0, 0.44, 0.01, 0.12, 0.28, 0.12);
    for (const s of [-1, 1]) add(head, GEO.cone, metal, s * 0.23, 0.22, -0.06, 0.09, 0.34, 0.09, 0, 0, s * -0.5);
  } else if (isPirate) {
    add(head, GEO.sphere, skin, 0, 0.13, 0, 0.4, 0.42, 0.42);
    add(head, GEO.sphere, M(0x2a1c14, 0, 0, { rough: 0.85, ns: 0.6 }), 0, -0.01, 0.11, 0.36, 0.3, 0.34);
    const hat = M(0x241c30, 0, 0, { rough: 0.8, ns: 0.5 });
    add(head, GEO.cyl, hat, 0, 0.34, 0, 0.74, 0.06, 0.74);
    add(head, GEO.cone, hat, 0, 0.42, 0, 0.54, 0.2, 0.54);
    add(head, GEO.box, gold, 0, 0.34, 0.34, 0.13, 0.12, 0.05);
    add(head, GEO.box, darkM, -0.1, 0.16, 0.205, 0.11, 0.06, 0.04);
    add(head, GEO.sphere, eyeM, 0.1, 0.15, 0.205, 0.06, 0.055, 0.04);
    add(head, GEO.sphere, skin, 0, 0.12, 0.2, 0.08, 0.1, 0.08);
  } else {
    add(head, GEO.sphere, isMummy ? wraps : skin, 0, 0.13, 0, 0.4, 0.44, 0.42);
    add(head, GEO.sphere, isMummy ? wraps : skin, 0, 0.06, 0.06, 0.32, 0.3, 0.34);
    add(head, GEO.sphere, isMummy ? wraps : skin, 0, 0.12, 0.19, 0.085, 0.12, 0.1);
    for (const s of [-1, 1]) {
      if (isGoblin) add(head, GEO.cone, skin, s * 0.24, 0.16, 0, 0.14, 0.32, 0.1, 0, 0, s * -1.15);
      if (isMummy) add(head, GEO.torus, clothDark, 0, 0.18, 0, 0.44, 0.36, 0.44, Math.PI / 2 - s * 0.25, s * 0.4, 0);
      add(head, GEO.sphere, white, s * 0.095, 0.15, 0.185, 0.1, 0.075, 0.05);
      add(head, GEO.sphere, eyeM, s * 0.095, 0.15, 0.207, 0.055, 0.055, 0.035);
      add(head, GEO.box, darkM, s * 0.1, 0.215, 0.19, 0.13, 0.035, 0.05, 0, 0, s * -0.18);
    }
    add(head, GEO.box, darkM, 0, 0.05, 0.2, 0.12, 0.03, 0.04);
    if (isMummy) add(head, GEO.box, clothDark, 0, -0.01, 0.17, 0.26, 0.05, 0.12);
    if (isGoblin) { add(head, GEO.sphere, cloth, 0, 0.3, -0.03, 0.42, 0.16, 0.42); add(head, GEO.cone, cloth, 0, 0.38, -0.14, 0.14, 0.24, 0.14, -0.6, 0, 0); }
  }
  // jambes
  const legMat = isSkeleton ? boneM : (armored ? metal : (isGoblin ? skin : clothDark));
  const shinMat = isSkeleton ? boneM : (armored ? metal : leather);
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const leg = grp(hips, s * 0.13, -0.04, 0);
    parts['leg' + key] = leg;
    csp(leg, legMat, 0, -0.22, 0, 0.095, 0.3, 1, 1, 0.95);
    if (armored) add(leg, GEO.sphere, metal, 0, -0.2, 0.02, 0.24, 0.34, 0.22);
    const shin = grp(leg, 0, -0.46, 0);
    parts['shin' + key] = shin;
    csp(shin, shinMat, 0, -0.2, 0, 0.075, 0.28, 1.02, 1, 0.95);
    add(shin, GEO.sphere, isSkeleton ? boneM : leather, 0, -0.37, 0.06, 0.24, 0.17, 0.46);
  }
  // ---- bras
  const upperMat = isSkeleton ? boneM : (armored ? metal : (isGoblin ? skin : (isMummy ? wraps : cloth)));
  const foreMat = isSkeleton ? boneM : (armored ? metal : (isGoblin || isPirate || isMummy ? skin : cloth));
  const handMat = isSkeleton ? boneM : (isMummy ? wraps : skin);
  for (const [s, key] of [[-1, 'L'], [1, 'R']]) {
    const arm = grp(torso, s * 0.3, 0.46, 0);
    parts['arm' + key] = arm;
    add(arm, GEO.sphere, upperMat, 0, 0, 0, 0.25, 0.25, 0.25);
    if (isKnight || isSentinel) add(arm, GEO.sphere, metal, s * 0.03, 0.03, 0, 0.36, 0.22, 0.36, 0, 0, s * -0.25);
    if (isKhepri) add(arm, GEO.torus, gold, s * 0.02, 0.02, 0, 0.34, 0.2, 0.32, Math.PI / 2, 0, 0);
    csp(arm, upperMat, 0, -0.18, 0, 0.07, 0.22, 1.05, 1, 1);
    const fore = grp(arm, 0, -0.36, 0);
    parts['fore' + key] = fore;
    add(fore, GEO.sphere, upperMat, 0, 0, 0, 0.15, 0.15, 0.15);
    csp(fore, foreMat, 0, -0.15, 0, 0.06, 0.2, 1.05, 1, 1);
    if (armored) add(fore, GEO.cyl, metal, 0, -0.16, 0, 0.16, 0.18, 0.15);
    add(fore, GEO.sphere, handMat, 0, -0.33, 0.01, 0.17, 0.18, 0.14);
  }
  // ---- arme (main droite)
  const steel = M(0xd0d8e4, 0, 0, { rough: 0.26, metal: 0.94, ns: 0.1 });
  const steelDark = M(0x6a7280, 0, 0, { rough: 0.42, metal: 0.88, ns: 0.16 });
  const wood = M(0x5a3a22, 0, 0, { rough: 0.72, ns: 0.45 });
  const weapon = grp(parts.foreR, 0, -0.33, 0.06);
  parts.weaponR = weapon;
  const makeSword = (len, w, mat = steel) => {
    add(weapon, GEO.cyl, leather, 0, 0.03, 0, 0.06, 0.3, 0.06);
    add(weapon, GEO.sphere, gold, 0, 0.2, 0, 0.12, 0.12, 0.12);
    add(weapon, GEO.box, gold, 0, -0.13, 0, w * 3.5, 0.065, 0.1);
    add(weapon, GEO.box, mat, 0, -0.17 - len / 2, 0, w, len, 0.04);
    add(weapon, GEO.box, steelDark, 0, -0.17 - len / 2, 0, w * 0.22, len * 0.84, 0.048);
    add(weapon, GEO.box, glowM, 0, -0.17 - len / 2, 0.022, w * 0.1, len * 0.72, 0.014).castShadow = false;
    add(weapon, GEO.cone, mat, 0, -0.17 - len - 0.06, 0, w * 1.1, 0.2, 0.04, Math.PI, 0, 0);
  };
  const makeStaff = (len, orbSize) => {
    add(weapon, GEO.cyl, isKhepri ? gold : wood, 0, 0.05 - len / 2, 0, 0.075, len, 0.075);
    add(weapon, GEO.torus, gold, 0, 0.06, 0, orbSize * 2.1, orbSize * 2.1, orbSize * 0.7, Math.PI / 2, 0, 0);
    add(weapon, GEO.sphere, glowM, 0, 0.06, 0, orbSize, orbSize, orbSize).castShadow = false;
    for (const s of [-1, 1]) add(weapon, GEO.cone, gold, s * orbSize * 0.95, 0.14, 0, 0.07, orbSize * 1.7, 0.07, 0, 0, s * -0.55);
  };
  if (isKnight) makeSword(id === 'boss_malakar' ? 1.85 : 1.55, 0.17);
  else if (isSkeleton) makeSword(0.95, 0.09, M(0x9a9488, 0, 0, { rough: 0.5, metal: 0.8 }));
  else if (isGoblin) makeSword(0.55, 0.075, steelDark);
  else if (isPirate) { makeSword(0.95, 0.085); weapon.rotation.z = 0.12; }
  else if (isMummy) makeStaff(1.9, 0.26);
  else if (isKhepri) makeStaff(2.2, 0.34);
  else if (isSentinel) {
    add(weapon, GEO.cyl, metal, 0, -0.4, 0, 0.07, 2.2, 0.07);
    add(weapon, GEO.box, steel, 0, 0.68, 0.06, 0.1, 0.5, 0.3);
    add(weapon, GEO.box, steel, 0, 0.58, -0.12, 0.9, 0.16, 0.06);
    add(weapon, GEO.octa, glowM, 0, 0.94, 0.06, 0.11, 0.2, 0.1).castShadow = false;
  } else makeSword(1.1, 0.1);
  // ---- boucliers (main gauche)
  if (isSkeleton || isSentinel || isKnight) {
    const sh = new THREE.Group();
    parts.foreL.add(sh);
    sh.position.set(-0.02, -0.32, 0.12);
    parts.shieldL = sh;
    const shMat = isSentinel ? metal : (isSkeleton ? wood : metal);
    const r = isSentinel ? 1.0 : 0.82;
    add(sh, GEO.cyl, steelDark, 0, 0, 0, r, 0.09, r, Math.PI / 2, 0, 0);
    add(sh, GEO.cyl, shMat, 0, 0, 0.045, r * 0.82, 0.09, r * 0.82, Math.PI / 2, 0, 0);
    add(sh, GEO.cyl, gold, 0, 0, 0.08, r * 0.95, 0.05, r * 0.95, Math.PI / 2, 0, 0);
    add(sh, GEO.sphere, gold, 0, 0, 0.1, r * 0.25, r * 0.25, r * 0.16);
  }
  // ---- cape du chevalier noir
  if (isKnight) {
    const capeMat = M(0x2a1a36, 0, 0, { rough: 0.86, ns: 0.5, side: THREE.DoubleSide });
    const arc = 2.1, start = Math.PI - arc / 2;
    const segs = [];
    let prev = null;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      const h = 0.32;
      const rt = 0.27 + i * 0.045, rb = 0.27 + (i + 1) * 0.045;
      if (i === 0) seg.position.set(0, 0.46, -0.012); else seg.position.set(0, -h * 0.96, 0);
      seg.rotation.x = i === 0 ? 0.06 : 0.015;
      (prev || torso).add(seg);
      add(seg, new THREE.CylinderGeometry(rt, rb, h, 12, 1, true, start, arc), capeMat, 0, -h * 0.5, 0);
      if (i === 3) add(seg, new THREE.CylinderGeometry(rb + 0.006, rb + 0.01, 0.035, 12, 1, true, start, arc), glowM, 0, -h + 0.015, 0).castShadow = false;
      segs.push(seg); prev = seg;
    }
    parts.cape = segs;
  }
  // ---- orbes de la sentinelle astrale
  if (isSentinel) {
    parts.orbs = [];
    for (let i = 0; i < 2; i++) {
      const o = add(torso, GEO.octa, glowM, 0.6, 0.5, 0, 0.14, 0.2, 0.14);
      o.castShadow = false; o.userData.r = 1 + i * 0.25;
      parts.orbs.push(o);
    }
  }
}

// __END_BUILDERS__

// ------------------------------------------------------------ ANIMATION PROCÉDURALE
export function animateEnemy(e, dt, force = false) {
  const t = e.animT, p = e.parts || {};
  const flash = e.hitFlash;
  const burning = (e.status.burning || 0) > 0;
  for (const m of e.mats) {
    if (flash > 0.01) { m.emissive.setRGB(1 * flash, 0.85 * flash, 0.7 * flash); m.emissiveIntensity = 1.2; }
    else if (burning) { m.emissive.setRGB(0.6, 0.22 + Math.sin(t * 14) * 0.08, 0.05); m.emissiveIntensity = 0.7; }
    else if ((e.status.frozen || 0) > 0) { m.emissive.setHex(0x66aaff); m.emissiveIntensity = 0.55; }
    else if ((e.status.poison || 0) > 0) { m.emissive.setHex(0x2a7a3a); m.emissiveIntensity = 0.45; }
    else { const be = m.userData.baseEmissive || 0; m.emissive.setHex(be); m.emissiveIntensity = be ? (m.userData.baseEI || 0.2) : 0; }
  }
  if (e.bossDef && !force) return; // animé par Bosses.js
  const shape = e.shape, mv = e.moveAmt || 0;
  const wind = e.state === 'windup', rec = e.state === 'recover';
  const windA = wind ? Math.min(1, e.stateT / Math.max(0.1, e.windupDur || 0.5)) : 0;
  const tS = e.stateT || 0;
  const spring = (o, k, v, dtf) => { if (o && Math.abs(o[k] - v) > 1e-4) o[k] += (v - o[k]) * Math.min(1, dtf * 14); };

  if (shape === 'slime') {
    if (p.body) {
      const sq = 1 + Math.sin(t * 5) * 0.07 + Math.abs(Math.sin(t * (6 + mv * 6))) * 0.14 * mv;
      p.body.scale.set(1 / Math.sqrt(sq) * (1 + (wind ? 0.12 * windA : 0) - (rec ? 0.16 : 0)), sq * (1 - (wind ? 0.2 * windA : 0) + (rec ? 0.2 : 0)), 1 / Math.sqrt(sq) * (1 + (wind ? 0.12 * windA : 0) - (rec ? 0.16 : 0)));
      p.body.position.y = 0.55 + (wind ? 0.16 * windA : 0) - (rec ? 0.12 : 0);
    }
    if (p.core) p.core.rotation.y = t * 1.5;
    return;
  }
  if (shape === 'flying') {
    e.model.position.y += Math.sin(t * 3.2) * 0.16;
    const flap = 0.4 + Math.sin(t * 12 + (mv > 0.3 ? 4 : 0)) * (0.35 + mv * 0.3);
    if (p.wingL) p.wingL.rotation.z = flap;
    if (p.wingR) p.wingR.rotation.z = -flap;
    if (p.orb) { p.orb.position.y = 0.45 + Math.sin(t * 4) * 0.1; p.orb.rotation.y = t * 2.5; }
    e.model.rotation.z = Math.sin(t * 2) * 0.06 + (wind ? 0.12 * windA : 0);
    if (p.body) spring(p.body.position, 'y', 1.0 + (wind ? 0.15 * windA : 0) - (rec ? 0.2 : 0) - Math.abs(Math.sin(t * 3.2)) * 0.04, dt);
    if (p.head) p.head.rotation.x = -0.1 + (wind ? 0.25 * windA : 0) + Math.sin(t * 2.2) * 0.05;
    return;
  }
  if (shape === 'dragon') {
    e.model.position.y += Math.sin(t * 2.6) * 0.12;
    const flap = 0.3 + Math.sin(t * 6 + mv * 3) * (0.32 + mv * 0.12) + (wind ? 0.2 * windA : 0);
    if (p.wingL) p.wingL.rotation.z = flap;
    if (p.wingR) p.wingR.rotation.z = -flap;
    const walk = Math.sin(t * (5 + mv * 6)) * 0.42 * mv;
    if (p.legFL) { p.legFL.rotation.x = walk; p.legBR.rotation.x = walk; p.legFR.rotation.x = -walk; p.legBL.rotation.x = -walk; }
    if (p.body) { spring(p.body.position, 'y', 1.55 + (wind ? 0.22 * windA : 0) - (rec ? 0.18 : 0) + Math.abs(Math.sin(t * 2.6)) * 0.03, dt); spring(p.body.rotation, 'x', (wind ? -0.22 * windA : rec ? 0.18 : Math.sin(t * 1.3) * 0.03), dt); }
    if (p.neck) p.neck.rotation.x = 0.12 + Math.sin(t * 2.1) * 0.08 + (wind ? -0.3 * windA : rec ? 0.35 : 0);
    if (p.neck2) p.neck2.rotation.x = -0.05 + Math.sin(t * 2.1 + 0.5) * 0.08 * (wind ? 0.3 : 1);
    if (p.head) { spring(p.head.rotation, 'x', (wind ? -0.35 * windA : rec ? 0.3 : 0) + Math.sin(t * 2.3) * 0.04, dt); p.head.rotation.y = Math.sin(t * 0.9) * 0.1; }
    if (p.jaw) p.jaw.rotation.x = wind || rec ? Math.min(0.65, tS * 2.2) : Math.max(0.06, 0.2 + Math.sin(t * 2.4) * 0.06);
    if (p.tailSegs) {
      for (let i = 0; i < p.tailSegs.length; i++) {
        p.tailSegs[i].rotation.y = Math.sin(t * 2.6 - i * 0.7) * (0.16 + mv * 0.12);
        p.tailSegs[i].rotation.x = Math.sin(t * 1.8 - i * 0.5) * 0.05;
      }
    }
    return;
  }
  if (shape === 'spider') {
    e.model.position.y += Math.abs(Math.sin(t * (4 + mv * 5))) * 0.05 * mv;
    if (p.legs) {
      for (let k = 0; k < p.legs.length; k++) {
        const leg = p.legs[k], i = leg.userData.legIdx, s = leg.userData.side;
        const ph = t * (4 + mv * 8) + i * 1.35 + (s > 0 ? Math.PI : 0);
        leg.rotation.x = -0.25 + i * 0.12 + Math.sin(ph) * (0.08 + mv * 0.3);
        if (p.legJoints && p.legJoints[k]) p.legJoints[k].rotation.x = 0.35 - i * 0.1 + Math.cos(ph) * (0.08 + mv * 0.22);
      }
    }
    if (p.body) spring(p.body.position, 'y', 0.78 + Math.sin(t * 2.5) * 0.03 + (wind ? 0.22 * windA : 0) - (rec ? 0.2 : 0), dt);
    if (p.body) p.body.rotation.x = (wind ? -0.24 * windA : rec ? 0.2 : 0) + Math.sin(t * 2) * 0.025;
    return;
  }
  if (shape === 'crab') {
    e.model.position.y += Math.abs(Math.sin(t * (5 + mv * 5))) * 0.05 * mv;
    if (p.legs) for (let k = 0; k < p.legs.length; k++) p.legs[k].rotation.x = Math.sin(t * (5 + mv * 7) + k * 1.2) * (0.06 + mv * 0.22);
    const snap = wind ? 0.2 + 0.3 * windA + Math.sin(t * 26) * 0.05 : rec ? 0.55 : Math.max(0, Math.sin(t * 1.6)) * 0.25;
    if (p.clawL) { p.clawL.rotation.x = (wind ? -0.55 * windA : rec ? 0.3 : mathSin(t * 2) * 0.08) + 0.2; }
    if (p.clawR) { p.clawR.rotation.x = (wind ? -0.55 * windA : rec ? 0.3 : mathSin(t * 2 + 1) * 0.08) + 0.2; }
    if (p.pincerL) p.pincerL.rotation.x = -snap;
    if (p.pincerR) p.pincerR.rotation.x = -snap;
    if (p.body) spring(p.body.position, 'y', 0.55 + (wind ? 0.26 * windA : 0) - (rec ? 0.14 : 0), dt);
    if (p.body) p.body.rotation.x = wind ? -0.18 * windA : rec ? 0.16 : 0;
    return;
  }
  if (shape === 'golem') {
    const w = Math.sin(t * (3.5 + mv * 3.5)) * 0.42 * mv;
    if (p.legL) p.legL.rotation.x = w; if (p.legR) p.legR.rotation.x = -w;
    if (p.shinL) p.shinL.rotation.x = Math.max(0, -Math.cos(t * (3.5 + mv * 3.5))) * 0.35 * mv;
    if (p.shinR) p.shinR.rotation.x = Math.max(0, Math.cos(t * (3.5 + mv * 3.5))) * 0.35 * mv;
    const raise = (wind ? 1 : rec ? 0.35 : 0);
    if (p.armL) p.armL.rotation.x = -w * 0.5 + raise * 1.1; if (p.armR) p.armR.rotation.x = w * 0.5 + raise * 1.1;
    if (p.armL) p.armL.rotation.z = -0.1 - (wind ? 0.35 * windA : 0) - Math.sin(t * 1.4) * 0.03; if (p.armR) p.armR.rotation.z = 0.1 + (wind ? 0.35 * windA : 0) + Math.sin(t * 1.4) * 0.03;
    if (p.foreL) p.foreL.rotation.x = -0.25 - (wind ? 0.7 * windA : 0) - (rec ? 0.5 : 0); if (p.foreR) p.foreR.rotation.x = -0.25 - (wind ? 0.7 * windA : 0) - (rec ? 0.5 : 0);
    if (p.body) { spring(p.body.position, 'y', 1.6 + (wind ? 0.28 * windA : 0) - (rec ? 0.2 : 0) + Math.abs(Math.sin(t * 3.5)) * 0.04 * mv + Math.sin(t * 1.5) * 0.02, dt); spring(p.body.rotation, 'x', wind ? 0.26 * windA : rec ? -0.24 : 0, dt); }
    if (p.head) p.head.rotation.x = Math.sin(t * 1.3) * 0.04 + (wind ? -0.15 * windA : 0);
    if (e.aggro) e.model.position.y += Math.abs(Math.sin(t * 6)) * 0.05 * mv;
    return;
  }
  if (shape === 'treant') {
    const w = Math.sin(t * (3 + mv * 3)) * 0.3 * mv;
    if (p.legL) p.legL.rotation.x = w; if (p.legR) p.legR.rotation.x = -w;
    if (p.body) { spring(p.body.position, 'y', 0 + Math.sin(t * 1.4) * 0.015, dt); spring(p.body.rotation, 'z', Math.sin(t * 1.1) * 0.03, dt); spring(p.body.rotation, 'x', wind ? 0.2 * windA : rec ? -0.26 : 0, dt); }
    if (p.crown) { p.crown.rotation.z = Math.sin(t * 1.7) * 0.05; p.crown.rotation.x = Math.sin(t * 1.3) * 0.04; }
    const raise = wind ? 1 : rec ? 0.3 : 0;
    if (p.armL) { p.armL.rotation.x = -w * 0.5 - raise * 1.5 * windA - (rec ? 0.9 : 0) + Math.sin(t * 1.6) * 0.06; p.armL.rotation.z = -0.35 - (wind ? 0.35 * windA : 0); }
    if (p.armR) { p.armR.rotation.x = w * 0.5 - raise * 1.5 * windA - (rec ? 0.9 : 0) + Math.sin(t * 1.6 + 1) * 0.06; p.armR.rotation.z = 0.35 + (wind ? 0.35 * windA : 0); }
    if (p.foreL) p.foreL.rotation.x = -0.2 - (wind ? 0.5 * windA : 0); if (p.foreR) p.foreR.rotation.x = -0.2 - (wind ? 0.5 * windA : 0);
    return;
  }
  // ---- humains et boss
  const freq = 5 + mv * 5;
  const w = Math.sin(t * freq) * 0.5 * mv;
  const stun = !!e.hasStun;
  if (p.legL) p.legL.rotation.x = w; if (p.legR) p.legR.rotation.x = -w;
  if (p.shinL) p.shinL.rotation.x = Math.max(0, -Math.cos(t * freq)) * 0.5 * mv;
  if (p.shinR) p.shinR.rotation.x = Math.max(0, Math.cos(t * freq)) * 0.5 * mv;
  if (p.body) { spring(p.body.position, 'y', 0.96 + (wind ? 0.14 * windA : 0) - (rec ? 0.1 : 0) + Math.abs(Math.sin(t * freq)) * 0.035 * mv, dt); spring(p.body.rotation, 'y', wind ? 0.3 * windA : rec ? -0.25 : 0, dt); }
  if (p.torso) { spring(p.torso.rotation, 'x', wind ? -0.12 * windA : rec ? 0.28 : 0.04 + Math.sin(t * 1.6) * 0.02, dt); p.torso.rotation.z = Math.sin(t * 1.2) * 0.02; }
  if (p.head) { p.head.rotation.x = Math.sin(t * 1.4) * 0.03 + (wind ? -0.1 * windA : rec ? 0.18 : 0); p.head.rotation.y = Math.sin(t * 0.8) * 0.14; }
  const raise = wind ? windA : rec ? Math.max(0, 1 - tS * 1.8) : 0;
  if (p.armL) {
    if (p.shieldL) { p.armL.rotation.x = -0.85 - (wind ? 0.25 * windA : 0); p.armL.rotation.z = -0.15; if (p.foreL) p.foreL.rotation.x = -1.35; }
    else { p.armL.rotation.x = -w * 0.55 - raise * 0.5 + Math.sin(t * 1.3) * 0.04; p.armL.rotation.z = -0.08; if (p.foreL) p.foreL.rotation.x = -0.22 - raise * 0.6; }
  }
  if (p.armR) {
    if (wind) { p.armR.rotation.x = -1.2 - 1.35 * windA; p.armR.rotation.z = 0.3 * windA; if (p.foreR) p.foreR.rotation.x = -0.25 - 0.55 * windA; }
    else if (rec) { const k = Math.max(0, 1 - tS * 2.6); p.armR.rotation.x = -w * 0.55 - 0.5 - 0.9 * k; p.armR.rotation.z = 0.05; if (p.foreR) p.foreR.rotation.x = -0.2 - 0.4 * k; }
    else { p.armR.rotation.x = w * 0.55 + Math.sin(t * 1.5 + 1) * 0.04; p.armR.rotation.z = 0.06; if (p.foreR) p.foreR.rotation.x = -0.25; }
  }
  if (p.cape) {
    for (let i = 0; i < p.cape.length; i++) p.cape[i].rotation.x = (i === 0 ? 0.06 : 0.02) + Math.sin(t * 2.2 - i * 0.7) * 0.055 + mv * 0.05 * (i + 1) * 0.4 + (i === 0 ? (wind ? 0.1 * windA : 0) : 0);
  }
  if (p.orbs) for (let i = 0; i < p.orbs.length; i++) { const o = p.orbs[i], a = t * 1.4 + i * Math.PI; o.position.set(Math.cos(a) * 0.62, 0.52 + Math.sin(t * 2.1 + i) * 0.16, Math.sin(a) * 0.42); }
  if (p.weaponR && !(wind || rec)) p.weaponR.rotation.z = 0.06;
  if (!stun && (e.aggro || mv > 0.2)) e.model.position.y += Math.abs(Math.sin(t * freq + 1)) * 0.03 * (0.4 + mv);
}

function mathSin(x) { return Math.sin(x); }

// __END_ANIM__
