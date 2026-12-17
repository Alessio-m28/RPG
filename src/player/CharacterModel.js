// Arcane Realms — Modèle 3D du personnage (PBR, articulé, sculpté) et armes des 20 styles

import * as THREE from '../vendor/three.module.js';
import { createGlowMaterial } from '../shaders/Shaders.js';
import { pbrMaterial } from '../gfx/Materials.js';

// ------------------------------------------------------------ GÉOMÉTRIES PARTAGÉES
const CAPS = new Map();
function capsule(r, len, seg = 14) {
  const k = r + '_' + len + '_' + seg;
  if (!CAPS.has(k)) CAPS.set(k, new THREE.CapsuleGeometry(r, len, 6, seg));
  return CAPS.get(k);
}
const SPH = new THREE.SphereGeometry(0.5, 20, 14);
const SPH_LO = new THREE.SphereGeometry(0.5, 10, 8);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const CONE = new THREE.ConeGeometry(0.5, 1, 10);
const OCTA = new THREE.OctahedronGeometry(0.5, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const PLANE = new THREE.PlaneGeometry(1, 1, 3, 2);
const TORUS = new THREE.TorusGeometry(0.5, 0.11, 8, 22);

function mesh(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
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
  mesh(p, capsule(r, len), mat, x, y, z, sx, sy, sz, rx, ry, rz);

// ------------------------------------------------------------ PERSONNAGE
export function buildCharacterModel(appearance = {}) {
  const g = new THREE.Group();
  const mats = {};
  const M = (key, color, o = {}) => {
    const m = pbrMaterial(Object.assign({ color, roughness: 0.8, metalness: 0, normalScale: 0.24 }, o));
    mats[key] = m;
    return m;
  };
  const skinColor = appearance.skin || '#e8b98a';
  const hairColor = appearance.hair || '#3a2a1a';
  const outfitHex = appearance.outfitColor || '#3a5c8a';
  const outfitCol = new THREE.Color(outfitHex);
  const outfitStyle = appearance.outfit || 0;
  const morph = appearance.morphology || 'male';
  const eyeColor = appearance.eyes || '#3b7dd8';

  const skin = M('skin', skinColor, { roughness: 0.56, normalScale: 0.1 });
  const hair = M('hair', hairColor, { roughness: 0.58, normalScale: 0.35 });
  const outfit = M('outfit', outfitHex, { roughness: 0.82, normalScale: 0.45 });
  const outfitDark = M('outfitDark', outfitCol.clone().multiplyScalar(0.5), { roughness: 0.86, normalScale: 0.45 });
  const outfitLight = M('outfitLight', outfitCol.clone().lerp(new THREE.Color(0xffffff), 0.35), { roughness: 0.8, normalScale: 0.4 });
  const leather = M('leather', 0x3a2a1c, { roughness: 0.6, normalScale: 0.5 });
  const leatherDark = M('leatherDark', 0x211711, { roughness: 0.62, normalScale: 0.5 });
  const metal = M('metal', 0xc2ccd8, { roughness: 0.28, metalness: 0.94, normalScale: 0.1 });
  const metalDark = M('metalDark', 0x5a6270, { roughness: 0.36, metalness: 0.9, normalScale: 0.16 });
  const gold = M('gold', 0xd9b45a, { roughness: 0.26, metalness: 0.95, emissive: 0x30200a, emissiveIntensity: 0.4, normalScale: 0.1 });
  const cloth = M('cloth', outfitHex, { roughness: 0.86, normalScale: 0.5, side: THREE.DoubleSide });
  const clothDark = M('clothDark', outfitCol.clone().multiplyScalar(0.45), { roughness: 0.88, normalScale: 0.5, side: THREE.DoubleSide });
  const lips = M('lips', 0x9a5548, { roughness: 0.45, normalScale: 0.06 });
  const eyeWhite = M('eyeWhite', 0xf4f2ec, { roughness: 0.2, normalScale: 0 });
  const iris = M('iris', eyeColor, { roughness: 0.18, emissive: eyeColor, emissiveIntensity: 0.45, normalScale: 0 });
  const pupil = M('pupil', 0x08080c, { roughness: 0.15, normalScale: 0 });

  // ---------------------------------------------------------- BASSIN
  const hips = new THREE.Group(); hips.position.y = 0.98; g.add(hips);
  mesh(hips, SPH, outfitDark, 0, -0.01, 0, 0.33, 0.3, 0.25);
  mesh(hips, CYL, leather, 0, 0.115, 0, 0.36, 0.075, 0.285); // ceinture
  mesh(hips, BOX, gold, 0, 0.115, 0.145, 0.08, 0.07, 0.03); // boucle

  // ---------------------------------------------------------- TORSE
  const torso = new THREE.Group(); torso.position.y = 0.08; hips.add(torso);
  csp(torso, outfit, 0, 0.14, 0, 0.135, 0.12, 1.08, 1, 0.74); // abdomen
  csp(torso, outfit, 0, 0.33, 0, 0.172, 0.13, 1.2, 1, 0.72); // poitrine
  mesh(torso, SPH, outfit, 0, 0.445, 0, 0.52, 0.17, 0.25); // épaules / trapèzes
  mesh(torso, CYL, skin, 0, 0.55, 0.008, 0.105, 0.14, 0.105); // cou
  mesh(torso, TORUS, outfitDark, 0, 0.495, 0.004, 0.24, 0.14, 0.2, Math.PI / 2, 0, 0); // col

  // détails de tenue sur le torse
  if (outfitStyle === 1) {
    csp(torso, metal, 0, 0.34, 0.006, 0.172, 0.13, 1.26, 1.02, 0.77); // cuirasse
    mesh(torso, BOX, gold, 0, 0.34, 0.137, 0.04, 0.34, 0.02, 0.02, 0, 0);
    mesh(torso, SPH, gold, 0, 0.43, 0.142, 0.1, 0.09, 0.03);
    mesh(torso, BOX, leatherDark, 0, 0.14, 0.104, 0.22, 0.07, 0.02);
  } else if (outfitStyle === 2) {
    mesh(torso, TORUS, gold, 0, 0.13, 0, 0.34, 0.16, 0.27, Math.PI / 2, 0, 0); // écharpe dorée
    mesh(torso, SPH, outfitDark, 0, 0.46, 0, 0.56, 0.17, 0.30); // pèlerine
    mesh(torso, CONE, gold, 0.0, 0.3, 0.128, 0.035, 0.3, 0.02, 0.06, 0, 0);
    mesh(torso, OCTA, gold, 0, 0.44, 0.14, 0.07, 0.09, 0.035);
  } else if (outfitStyle === 3) {
    mesh(torso, BOX, leather, 0, 0.3, 0.125, 0.055, 0.56, 0.025, 0, 0, 0.62); // baudrier
    mesh(torso, BOX, leatherDark, 0, 0.14, 0.103, 0.3, 0.06, 0.03);
    mesh(torso, SPH, leather, 0.04, 0.45, 0.01, 0.3, 0.15, 0.27);
  } else if (outfitStyle === 4) {
    mesh(torso, SPH, outfitLight, 0, 0.42, 0.02, 0.56, 0.28, 0.3); // châle
    mesh(torso, TORUS, gold, 0, 0.16, 0, 0.35, 0.16, 0.28, Math.PI / 2, 0, 0);
    mesh(torso, BOX, gold, -0.02, 0.26, 0.13, 0.05, 0.5, 0.02, 0, 0, 0.6);
  } else if (outfitStyle === 5) {
    csp(torso, leatherDark, 0, 0.3, 0.002, 0.165, 0.12, 1.16, 1, 0.74);
    mesh(torso, BOX, leather, 0, 0.16, 0.103, 0.3, 0.06, 0.03);
    mesh(torso, SPH, metalDark, -0.245, 0.47, 0, 0.2, 0.12, 0.2);
    mesh(torso, SPH, metalDark, 0.245, 0.47, 0, 0.2, 0.12, 0.2);
  } else if (outfitStyle === 6) {
    csp(torso, gold, 0, 0.445, 0.006, 0.17, 0.13, 1.28, 0.28, 0.78); // plastron doré
    mesh(torso, SPH, gold, -0.255, 0.475, 0, 0.22, 0.13, 0.23);
    mesh(torso, SPH, gold, 0.255, 0.475, 0, 0.22, 0.13, 0.23);
    mesh(torso, OCTA, M('gem', 0xd92a4a, { roughness: 0.15, emissive: 0x8a0a1a, emissiveIntensity: 0.9 }), 0, 0.37, 0.14, 0.085, 0.11, 0.04);
  } else if (outfitStyle === 7) {
    csp(torso, M('celesteArmor', 0xe8f1ff, { roughness: 0.25, metalness: 0.6 }), 0, 0.34, 0.006, 0.172, 0.13, 1.26, 1.02, 0.77);
    mesh(torso, TORUS, gold, 0, 0.5, 0.004, 0.3, 0.15, 0.24, Math.PI / 2, 0, 0);
    mesh(torso, SPH, outfitLight, -0.26, 0.475, 0, 0.24, 0.15, 0.25);
    mesh(torso, SPH, outfitLight, 0.26, 0.475, 0, 0.24, 0.15, 0.25);
    mesh(torso, OCTA, M('celGem', 0x7fd8ff, { roughness: 0.1, emissive: 0x3a9aff, emissiveIntensity: 1.5 }), 0, 0.42, 0.14, 0.08, 0.11, 0.04);
  } else {
    mesh(torso, BOX, leather, 0, 0.24, 0.118, 0.6, 0.055, 0.02, 0, 0, 0.62);
    mesh(torso, BOX, leather, 0, 0.13, 0.102, 0.3, 0.05, 0.03);
    mesh(torso, SPH, leather, 0.0, 0.46, 0.0, 0.3, 0.13, 0.26);
  }

  // jupe / pans de tenue
  if (outfitStyle === 2) {
    mesh(hips, CYL, cloth, 0, -0.4, 0, 0.68, 0.84, 0.56); // longue robe
    mesh(hips, CYL, gold, 0, -0.8, 0, 0.63, 0.05, 0.52);
    mesh(hips, PLANE, clothDark, 0, -0.4, 0.17, 0.2, 0.82, 1, -0.08, 0, 0);
  } else if (outfitStyle === 6) {
    mesh(hips, CYL, clothDark, 0, -0.2, 0, 0.56, 0.46, 0.47);
    mesh(hips, CYL, gold, 0, -0.42, 0, 0.55, 0.035, 0.46);
  } else if (outfitStyle === 4) {
    mesh(hips, CYL, cloth, 0, -0.24, 0, 0.55, 0.5, 0.44);
    mesh(hips, PLANE, clothDark, 0.1, -0.3, 0.15, 0.22, 0.54, 1, -0.1, 0, 0.06);
  } else if (outfitStyle !== 3 && outfitStyle !== 5) {
    // pans de tunique
    mesh(hips, PLANE, cloth, 0, -0.18, 0.11, 0.22, 0.34, 1, -0.08, 0, 0);
    mesh(hips, PLANE, cloth, 0, -0.18, -0.11, 0.22, 0.34, 1, 0.08, Math.PI, 0);
    mesh(hips, PLANE, cloth, 0.15, -0.18, 0, 0.2, 0.34, 1, 0, Math.PI / 2, 0);
    mesh(hips, PLANE, cloth, -0.15, -0.18, 0, 0.2, 0.34, 1, 0, -Math.PI / 2, 0);
  }

  // ---------------------------------------------------------- TÊTE
  const head = new THREE.Group(); head.position.set(0, 0.585, 0.006); torso.add(head);
  mesh(head, SPH, skin, 0, 0.115, 0, 0.212, 0.262, 0.234); // crâne
  mesh(head, SPH, skin, 0, 0.06, 0.036, 0.172, 0.16, 0.186); // mâchoire
  mesh(head, SPH, skin, 0, 0.094, 0.098, 0.052, 0.09, 0.07); // arête du nez
  mesh(head, SPH, skin, 0, 0.068, 0.12, 0.036, 0.05, 0.045); // nez
  mesh(head, SPH, lips, 0, 0.036, 0.106, 0.072, 0.024, 0.028); // lèvre inf.
  mesh(head, SPH, lips, 0, 0.05, 0.108, 0.078, 0.017, 0.024); // lèvre sup.
  for (const s of [-1, 1]) {
    mesh(head, SPH, skin, s * 0.106, 0.108, -0.006, 0.036, 0.078, 0.058); // oreille
    mesh(head, SPH, eyeWhite, s * 0.043, 0.125, 0.096, 0.052, 0.048, 0.028);
    mesh(head, SPH, iris, s * 0.043, 0.125, 0.108, 0.027, 0.027, 0.014);
    mesh(head, SPH, pupil, s * 0.043, 0.125, 0.114, 0.013, 0.014, 0.008);
    mesh(head, SPH, skin, s * 0.043, 0.147, 0.099, 0.062, 0.02, 0.034, -0.15, 0, 0); // paupière
    mesh(head, SPH, hair, s * 0.045, 0.16, 0.103, 0.088, 0.021, 0.028, 0, 0, s * -0.14); // sourcil
    mesh(head, SPH, skin, s * 0.063, 0.098, 0.082, 0.07, 0.07, 0.06); // pommette
  }

  // coiffure
  const hs = appearance.hairstyle || 0;
  mesh(head, SPH, hair, 0, 0.142, -0.024, 0.23, 0.256, 0.244); // base
  mesh(head, SPH, hair, 0, 0.09, -0.068, 0.212, 0.22, 0.16); // derrière
  mesh(head, SPH, hair, 0, 0.208, 0.062, 0.19, 0.07, 0.1, 0.35, 0, 0); // mèche frontale
  let hairBack = null, ponytail = null;
  if (hs === 1) {
    mesh(head, SPH, hair, -0.088, 0.176, 0.05, 0.08, 0.12, 0.07, 0.2, 0, 0.25);
    mesh(head, SPH, hair, 0.088, 0.176, 0.05, 0.08, 0.12, 0.07, 0.2, 0, -0.25);
    hairBack = new THREE.Group(); hairBack.position.set(0, 0.09, -0.085); head.add(hairBack);
    mesh(hairBack, SPH, hair, 0, -0.17, -0.022, 0.215, 0.46, 0.095);
    csp(hairBack, hair, -0.102, -0.13, 0.02, 0.034, 0.32, 1, 1, 1.1);
    csp(hairBack, hair, 0.102, -0.13, 0.02, 0.034, 0.32, 1, 1, 1.1);
  } else if (hs === 2) {
    const tips = [[0, 0.29, 0.01, 0, 0], [-0.075, 0.265, 0.02, 0, 0.4], [0.075, 0.265, 0.02, 0, -0.4], [-0.11, 0.21, -0.03, 0, 0.75], [0.11, 0.21, -0.03, 0, -0.75], [0, 0.27, -0.09, -0.5, 0], [-0.06, 0.255, 0.075, 0.4, 0.2], [0.06, 0.255, 0.075, 0.4, -0.2]];
    for (const [x, y, z, rx, rz] of tips) mesh(head, CONE, hair, x, y, z, 0.085, 0.17, 0.085, rx, 0, rz);
  } else if (hs === 3) {
    ponytail = new THREE.Group(); ponytail.position.set(0, 0.19, -0.098); head.add(ponytail);
    mesh(ponytail, SPH, hair, 0, 0.0, -0.005, 0.12, 0.11, 0.12);
    mesh(ponytail, CYL, gold, 0, -0.03, -0.02, 0.1, 0.05, 0.1, 0.3, 0, 0);
    csp(ponytail, hair, 0, -0.2, -0.055, 0.05, 0.28, 1.1, 1, 0.95, 0.32, 0, 0);
    csp(ponytail, hair, 0, -0.38, -0.12, 0.034, 0.2, 1, 1, 1, 0.5, 0, 0);
  } else if (hs === 4) {
    mesh(head, SPH, hair, 0, 0.225, -0.072, 0.16, 0.15, 0.15);
    mesh(head, SPH, hair, -0.09, 0.2, 0.03, 0.075, 0.1, 0.06, 0.2, 0, 0.3);
    mesh(head, SPH, hair, 0.09, 0.2, 0.03, 0.075, 0.1, 0.06, 0.2, 0, -0.3);
    mesh(head, TORUS, gold, 0, 0.226, -0.072, 0.15, 0.14, 0.12, 1.25, 0, 0);
  }

  // capuche / chapeau / couronnes
  if (outfitStyle === 3 || outfitStyle === 5) {
    mesh(head, SPH, outfitStyle === 5 ? leatherDark : outfitDark, 0, 0.14, -0.058, 0.268, 0.3, 0.24);
    mesh(head, CONE, outfitStyle === 5 ? leatherDark : outfitDark, 0, 0.28, -0.1, 0.16, 0.18, 0.16, -0.7, 0, 0);
    mesh(head, TORUS, outfitStyle === 5 ? leather : outfitDark, 0, 0.1, 0.04, 0.25, 0.33, 0.17, 1.28, 0, 0);
  }
  if (outfitStyle === 5) {
    mesh(head, SPH, leatherDark, 0, 0.05, 0.072, 0.17, 0.11, 0.12); // masque
    mesh(head, SPH, hair, 0, 0.21, 0.035, 0.2, 0.06, 0.16);
  }
  if (outfitStyle === 4) {
    mesh(head, SPH, outfitLight, 0, 0.235, -0.012, 0.25, 0.14, 0.25); // turban
    mesh(head, SPH, outfitLight, 0.05, 0.2, -0.02, 0.24, 0.1, 0.25, 0, 0, 0.25);
    mesh(head, SPH, outfitLight, 0, 0.13, -0.09, 0.14, 0.3, 0.1, 0.2, 0, 0);
    mesh(head, OCTA, gold, 0, 0.19, 0.122, 0.06, 0.08, 0.03);
  }
  if (outfitStyle === 6) {
    mesh(head, TORUS, gold, 0, 0.205, -0.005, 0.215, 0.12, 0.235, Math.PI / 2 - 0.12, 0, 0); // cercle
    for (let i = 0; i < 3; i++) mesh(head, CONE, gold, (i - 1) * 0.06, 0.25, 0.086 - Math.abs(i - 1) * 0.02, 0.045, 0.09, 0.04);
  }
  if (outfitStyle === 7) {
    mesh(head, TORUS, gold, 0, 0.2, -0.005, 0.215, 0.11, 0.23, Math.PI / 2 - 0.12, 0, 0);
    mesh(head, OCTA, M('haloGem', 0xbfe8ff, { roughness: 0.1, emissive: 0x6ac4ff, emissiveIntensity: 1.8 }), 0, 0.205, 0.115, 0.055, 0.08, 0.03);
    const halo = mesh(head, TORUS, M('halo', 0xffe6a0, { roughness: 0.25, metalness: 0.8, emissive: 0xffca66, emissiveIntensity: 1.3 }), 0, 0.26, -0.13, 0.21, 0.21, 0.06);
    halo.castShadow = false;
  }

  // ---------------------------------------------------------- CAPES ARTICULÉES
  const capes = [];
  const buildCape = (mat, segs, radiusTop, radiusBot, len, glow = null) => {
    const arc = 2.15;
    const start = Math.PI - arc / 2;
    let prev = null;
    for (let i = 0; i < segs; i++) {
      const seg = new THREE.Group();
      const h = len / segs * 1.07;
      const rt = radiusTop + (radiusBot - radiusTop) * (i / segs);
      const rb = radiusTop + (radiusBot - radiusTop) * ((i + 1) / segs);
      if (i === 0) seg.position.set(0, 0.46, -0.012);
      else seg.position.set(0, -h * 0.96, 0);
      seg.rotation.x = i === 0 ? 0.06 : 0.015;
      (prev || torso).add(seg);
      const geo = new THREE.CylinderGeometry(rt, rb, h, 16, 1, true, start, arc);
      mesh(seg, geo, mat, 0, -h * 0.5, 0);
      if (glow && i === segs - 1) {
        const trim = mesh(seg, new THREE.CylinderGeometry(rb + 0.006, rb + 0.012, 0.04, 16, 1, true, start, arc), glow, 0, -h + 0.015, 0);
        trim.castShadow = false;
      }
      capes.push(seg);
      prev = seg;
    }
  };
  if (outfitStyle === 3) buildCape(clothDark, 2, 0.24, 0.34, 0.42);
  if (outfitStyle === 5) buildCape(clothDark, 2, 0.23, 0.31, 0.34);
  if (outfitStyle === 6) {
    const royal = M('capeRoyal', 0x7a1c30, { roughness: 0.84, normalScale: 0.5, side: THREE.DoubleSide });
    buildCape(royal, 6, 0.235, 0.385, 1.06, gold);
    mesh(torso, SPH, gold, -0.16, 0.475, -0.12, 0.16, 0.08, 0.12);
    mesh(torso, SPH, gold, 0.16, 0.475, -0.12, 0.16, 0.08, 0.12);
  }
  if (outfitStyle === 7) {
    const cel = M('capeCeleste', 0xcfe6ff, { roughness: 0.55, emissive: 0x4a9aff, emissiveIntensity: 0.55, side: THREE.DoubleSide, normalScale: 0.3 });
    buildCape(cel, 5, 0.23, 0.365, 0.92, M('capeGlow', 0x8fd8ff, { roughness: 0.2, emissive: 0x6ac4ff, emissiveIntensity: 1.8 }));
  }

  // ---------------------------------------------------------- BRAS
  const buildArm = (side, key) => {
    const arm = new THREE.Group(); arm.position.set(side * 0.245, 0.45, 0); torso.add(arm);
    const sleeveMat = (outfitStyle === 5) ? leatherDark : outfit;
    const longSleeve = [2, 4, 5, 6, 7].includes(outfitStyle);
    mesh(arm, SPH, sleeveMat, 0, -0.005, 0, 0.15, 0.155, 0.155);
    csp(arm, sleeveMat, 0, -0.14, 0, 0.056, 0.17, 1, 1, 0.95);
    if (outfitStyle === 1 || outfitStyle === 6 || outfitStyle === 7) {
      const pm = outfitStyle === 7 ? M('celPauldron', 0xe8f1ff, { roughness: 0.25, metalness: 0.65 }) : (outfitStyle === 6 ? gold : metal);
      mesh(arm, SPH, pm, side * 0.02, 0.015, 0, 0.215, 0.13, 0.21, 0, 0, side * -0.25);
      mesh(arm, TORUS, gold, side * 0.02, 0.0, 0, 0.19, 0.14, 0.19, Math.PI / 2, 0, 0);
    }
    if (outfitStyle === 2 || outfitStyle === 4) {
      mesh(arm, SPH, outfitStyle === 4 ? outfitLight : outfitDark, 0, -0.01, 0, 0.185, 0.16, 0.185);
    }
    const fore = new THREE.Group(); fore.position.set(0, -0.29, 0); arm.add(fore);
    mesh(fore, SPH, longSleeve ? sleeveMat : skin, 0, 0, 0, 0.105, 0.11, 0.105);
    csp(fore, longSleeve ? sleeveMat : skin, 0, -0.135, 0, 0.047, 0.15, 1, 1, 0.92);
    if (outfitStyle === 1 || outfitStyle === 6) {
      mesh(fore, CYL, outfitStyle === 6 ? gold : metal, 0, -0.15, 0, 0.118, 0.17, 0.112);
      mesh(fore, TORUS, outfitStyle === 6 ? gold : metalDark, 0, -0.065, 0, 0.115, 0.11, 0.108, Math.PI / 2, 0, 0);
    } else if (outfitStyle === 3 || outfitStyle === 5 || outfitStyle === 7) {
      mesh(fore, CYL, outfitStyle === 7 ? metal : leather, 0, -0.16, 0, 0.115, 0.15, 0.108);
    } else if (outfitStyle === 2 || outfitStyle === 4) {
      mesh(fore, CYL, cloth, 0, -0.22, 0, 0.16, 0.12, 0.14);
    } else {
      mesh(fore, TORUS, leather, 0, -0.2, 0, 0.105, 0.1, 0.1, Math.PI / 2, 0, 0);
    }
    const hand = new THREE.Group(); hand.position.set(0, -0.275, 0.006); fore.add(hand);
    mesh(hand, SPH, skin, 0, -0.045, 0.006, 0.088, 0.115, 0.06);
    mesh(hand, SPH, skin, 0, -0.098, 0.012, 0.075, 0.065, 0.055);
    mesh(hand, SPH, skin, side * -0.036, -0.055, 0.03, 0.035, 0.065, 0.035, 0.3, 0, 0);
    return { arm, fore, hand, key };
  };
  const armLb = buildArm(-1, 'L'), armRb = buildArm(1, 'R');
  const armL = armLb.arm, forearmL = armLb.fore, handL = armLb.hand;
  const armR = armRb.arm, forearmR = armRb.fore, handR = armRb.hand;

  // ---------------------------------------------------------- JAMBES
  const buildLeg = (side) => {
    const leg = new THREE.Group(); leg.position.set(side * 0.105, -0.05, 0); hips.add(leg);
    const pantsMat = (outfitStyle === 2) ? outfitDark : outfitDark;
    csp(leg, pantsMat, 0, -0.215, 0, 0.082, 0.27, 1, 1, 0.94);
    if (outfitStyle === 1 || outfitStyle === 6 || outfitStyle === 7) {
      mesh(leg, SPH, outfitStyle === 7 ? M('celThigh', 0xdfe9f7, { roughness: 0.3, metalness: 0.6 }) : (outfitStyle === 6 ? gold : metal), 0, -0.2, 0.012, 0.19, 0.34, 0.17);
    }
    const shin = new THREE.Group(); shin.position.set(0, -0.45, 0); leg.add(shin);
    mesh(shin, SPH, pantsMat, 0, 0, 0.004, 0.14, 0.14, 0.146);
    csp(shin, leather, 0, -0.2, 0, 0.064, 0.25, 1, 1, 0.92);
    if (outfitStyle === 1 || outfitStyle === 6 || outfitStyle === 7) {
      const gm = outfitStyle === 7 ? M('celGreave', 0xdfe9f7, { roughness: 0.28, metalness: 0.62 }) : (outfitStyle === 6 ? gold : metal);
      csp(shin, gm, 0, -0.21, 0.008, 0.06, 0.24, 1.1, 1, 0.95);
    }
    if (outfitStyle === 3) {
      mesh(shin, TORUS, leather, 0, -0.1, 0, 0.13, 0.13, 0.125, Math.PI / 2, 0, 0);
    }
    const foot = new THREE.Group(); foot.position.set(0, -0.4, 0.012); shin.add(foot);
    mesh(foot, SPH, leatherDark, 0, -0.015, 0.062, 0.128, 0.108, 0.29);
    mesh(foot, SPH, leatherDark, 0, 0.0, -0.025, 0.11, 0.11, 0.12);
    if (outfitStyle === 1 || outfitStyle === 6 || outfitStyle === 7) {
      mesh(foot, SPH, outfitStyle === 6 ? gold : metal, 0, -0.03, 0.13, 0.115, 0.07, 0.12);
    }
    return { leg, shin, foot };
  };
  const legLb = buildLeg(-1), legRb = buildLeg(1);

  // ---------------------------------------------------------- MORPHOLOGIE
  if (morph === 'female') g.scale.set(0.93, 0.98, 0.94);
  else if (morph === 'neutral') g.scale.set(0.97, 0.99, 0.97);
  else g.scale.set(1.02, 1.0, 1.0);

  return {
    group: g,
    parts: {
      hips, torso, head, armL, armR, forearmL, forearmR, handL, handR,
      legL: legLb.leg, legR: legRb.leg, shinL: legLb.shin, shinR: legRb.shin, footL: legLb.foot, footR: legRb.foot,
      cape: capes, hairBack, ponytail,
    },
    mats,
  };
}

// ------------------------------------------------------------ ARMES
export function buildWeaponSet(styleId, color = 0x9fe8ff) {
  const R = new THREE.Group(), L = new THREE.Group();
  const std = (o) => pbrMaterial(o);
  const steel = std({ color: 0xe4eaf2, roughness: 0.2, metalness: 0.96, normalScale: 0.08 });
  const steelDark = std({ color: 0x7a8492, roughness: 0.34, metalness: 0.92, normalScale: 0.14 });
  const dark = std({ color: 0x2b2b34, roughness: 0.5, metalness: 0.35 });
  const wood = std({ color: 0x5a3a22, roughness: 0.72, normalScale: 0.45 });
  const leather = std({ color: 0x3a2418, roughness: 0.65, normalScale: 0.45 });
  const bone = std({ color: 0xe8e2d2, roughness: 0.6 });
  const gold = std({ color: 0xd9b45a, roughness: 0.24, metalness: 0.95, emissive: 0x3a2600, emissiveIntensity: 0.45 });
  const glowStd = std({ color, roughness: 0.2, metalness: 0, emissive: color, emissiveIntensity: 1.7, normalScale: 0 });
  const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const steelUse = steel;

  const wbox = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mesh(p, BOX, mat, x, y, z, sx, sy, sz, rx, ry, rz);
  const wcyl = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mesh(p, CYL, mat, x, y, z, sx, sy, sz, rx, ry, rz);
  const wsph = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mesh(p, SPH, mat, x, y, z, sx, sy, sz, rx, ry, rz);
  const wcone = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mesh(p, CONE, mat, x, y, z, sx, sy, sz, rx, ry, rz);
  const wtor = (p, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => mesh(p, TORUS, mat, x, y, z, sx, sy, sz, rx, ry, rz);

  const grip = (parent, len = 0.26, y = 0.02) => {
    wcyl(parent, leather, 0, y, 0, 0.052, len, 0.052);
    for (let i = 0; i < 3; i++) wtor(parent, dark, 0, y - len * 0.3 + i * len * 0.3, 0, 0.062, 0.062, 0.045, Math.PI / 2, 0, 0);
  };

  const sword = (parent, bladeLen = 1.2, width = 0.09, longHandle = false) => {
    const hl = longHandle ? 0.48 : 0.28;
    grip(parent, hl, 0.04);
    wsph(parent, gold, 0, longHandle ? 0.32 : 0.2, 0, 0.11, 0.11, 0.11);
    wbox(parent, gold, 0, -0.14, 0, width * 3.5, 0.06, 0.095);
    wtor(parent, gold, 0, -0.14, 0, width * 1.4, width * 1.4, 0.05, Math.PI / 2, 0, 0);
    wbox(parent, steelUse, 0, -0.17 - bladeLen / 2, 0, width, bladeLen, 0.03);
    wbox(parent, steelDark, 0, -0.17 - bladeLen / 2, 0.0, width * 0.22, bladeLen * 0.86, 0.036);
    wbox(parent, glowStd, 0, -0.17 - bladeLen * 0.5, 0.014, width * 0.08, bladeLen * 0.7, 0.008).castShadow = false;
    wcone(parent, steelUse, 0, -0.17 - bladeLen - 0.07, 0, width * 1.05, 0.2, 0.03, Math.PI, 0, 0);
  };

  switch (styleId) {
    case 'katana': {
      grip(R, 0.3, -0.02);
      wcyl(R, gold, 0, -0.19, 0, 0.21, 0.035, 0.09, 0, 0, Math.PI / 2);
      wcyl(R, gold, 0.0, -0.19, 0, 0.19, 0.05, 0.07, 0, 0, Math.PI / 2);
      wbox(R, steelUse, 0.02, -0.78, 0, 0.058, 1.18, 0.024, 0, 0, 0.07);
      wbox(R, steelDark, 0.02, -0.78, 0.015, 0.02, 1.1, 0.02, 0, 0, 0.07);
      wbox(R, glowStd, 0.02, -0.78, 0.022, 0.01, 1.0, 0.008, 0, 0, 0.07).castShadow = false;
      break;
    }
    case 'daggers': {
      for (const p of [R, L]) {
        grip(p, 0.22, -0.02);
        wcyl(p, gold, 0, -0.15, 0, 0.22, 0.035, 0.075, 0, 0, Math.PI / 2);
        wbox(p, steelUse, 0, -0.45, 0, 0.072, 0.55, 0.028);
        wbox(p, steelDark, 0, -0.45, 0, 0.022, 0.5, 0.032);
        wcone(p, steelUse, 0, -0.77, 0, 0.08, 0.14, 0.028, Math.PI, 0, 0);
      }
      break;
    }
    case 'longsword': sword(R, 1.25, 0.095); break;
    case 'greatsword': {
      grip(R, 0.5, 0.06);
      wsph(R, gold, 0, 0.34, 0, 0.14, 0.14, 0.14);
      wbox(R, steelDark, 0, -0.22, 0, 0.64, 0.12, 0.12);
      wbox(R, gold, -0.26, -0.22, 0, 0.14, 0.16, 0.14);
      wbox(R, gold, 0.26, -0.22, 0, 0.14, 0.16, 0.14);
      wbox(R, steelUse, 0, -1.14, 0, 0.23, 1.8, 0.06);
      wbox(R, steelDark, 0, -1.08, 0, 0.058, 1.38, 0.07);
      wbox(R, glowStd, 0, -1.1, 0.032, 0.035, 1.5, 0.015).castShadow = false;
      wbox(R, glowStd, 0, -1.1, -0.032, 0.035, 1.5, 0.015).castShadow = false;
      wcone(R, steelUse, 0, -2.12, 0, 0.3, 0.28, 0.07, Math.PI, 0, 0);
      break;
    }
    case 'spear': {
      wcyl(R, wood, 0, -0.85, 0, 0.05, 2.5, 0.05);
      wcyl(R, gold, 0, -1.95, 0, 0.09, 0.12, 0.09);
      wcone(R, steelUse, 0, -2.3, 0, 0.2, 0.52, 0.065, Math.PI, 0, 0);
      wbox(R, glowStd, 0, -2.3, 0.035, 0.03, 0.44, 0.012).castShadow = false;
      wbox(R, gold, 0, -2.08, 0, 0.28, 0.045, 0.045);
      wcyl(R, gold, 0, 0.48, 0, 0.075, 0.1, 0.075);
      break;
    }
    case 'axe': {
      wcyl(R, wood, 0, -0.62, 0, 0.055, 1.65, 0.055);
      wbox(R, steelUse, 0.25, -1.12, 0, 0.5, 0.52, 0.07);
      wbox(R, steelUse, 0.5, -1.12, 0, 0.18, 0.62, 0.06);
      wbox(R, steelDark, 0.3, -1.12, 0, 0.1, 0.2, 0.09);
      wbox(R, glowStd, 0.56, -1.12, 0.036, 0.05, 0.56, 0.02).castShadow = false;
      wcone(R, steelUse, -0.16, -1.12, 0, 0.16, 0.38, 0.07, 0, 0, -Math.PI / 2);
      break;
    }
    case 'hammer': {
      wcyl(R, wood, 0, -0.62, 0, 0.058, 1.65, 0.058);
      wbox(R, steelDark, 0, -1.28, 0, 0.52, 0.42, 0.42);
      wbox(R, gold, 0, -1.09, 0, 0.56, 0.08, 0.45);
      wbox(R, gold, 0, -1.47, 0, 0.56, 0.08, 0.45);
      wbox(R, steelUse, -0.28, -1.28, 0, 0.07, 0.36, 0.36);
      wbox(R, glowStd, -0.315, -1.28, 0, 0.02, 0.2, 0.2).castShadow = false;
      break;
    }
    case 'rapier': {
      grip(R, 0.26, -0.02);
      wsph(R, gold, 0, 0.15, 0, 0.09, 0.09, 0.09);
      wtor(R, gold, 0, -0.17, 0.02, 0.34, 0.34, 0.12, 0.5, 0, 0);
      wbox(R, steelUse, 0, -0.85, 0, 0.036, 1.35, 0.026);
      wcone(R, steelUse, 0, -1.58, 0, 0.05, 0.12, 0.026, Math.PI, 0, 0);
      wbox(R, glowStd, 0, -0.84, 0.014, 0.01, 1.1, 0.008).castShadow = false;
      break;
    }
    case 'dualswords': sword(R, 0.95, 0.075); sword(L, 0.95, 0.075); break;
    case 'scythe': {
      wcyl(R, dark, 0, -0.7, 0, 0.055, 2.3, 0.055);
      wcyl(R, dark, 0.25, -1.86, 0, 0.5, 0.07, 0.07, 0, 0, 0.1);
      wbox(R, steelUse, 0.5, -1.92, 0, 1.05, 0.16, 0.035, 0, 0, 0.12);
      wbox(R, steelDark, 0.92, -2.06, 0, 0.3, 0.14, 0.03, 0, 0, 0.55);
      wbox(R, glowStd, 0.5, -1.9, 0.024, 0.9, 0.035, 0.012, 0, 0, 0.12).castShadow = false;
      wsph(R, glowStd, 0, -0.3, 0, 0.1, 0.1, 0.1).castShadow = false;
      break;
    }
    case 'gauntlets': {
      for (const p of [R, L]) {
        wbox(p, dark, 0, -0.34, 0.02, 0.25, 0.32, 0.28);
        wbox(p, steelDark, 0, -0.18, 0.02, 0.27, 0.09, 0.3);
        wbox(p, steelUse, 0, -0.36, 0.17, 0.23, 0.1, 0.05);
        wbox(p, glowStd, 0, -0.36, 0.2, 0.2, 0.045, 0.02).castShadow = false;
        for (let i = -1; i <= 1; i++) wbox(p, steelDark, i * 0.075, -0.515, 0.04, 0.06, 0.1, 0.16);
      }
      break;
    }
    case 'bow': {
      const curve = new THREE.TorusGeometry(0.72, 0.028, 6, 24, Math.PI * 1.12);
      const bowMesh = new THREE.Mesh(curve, wood); bowMesh.rotation.z = Math.PI + 0.19; bowMesh.position.set(0.34, -0.12, 0); bowMesh.castShadow = true; L.add(bowMesh);
      grip(L, 0.26, -0.12);
      wcyl(L, gold, 0, -0.12, 0, 0.065, 0.1, 0.065);
      const string = wbox(L, std({ color: 0xf0f0f8, roughness: 0.4 }), -0.36, -0.12, 0, 0.012, 1.36, 0.012);
      string.castShadow = false;
      wsph(L, glowStd, 0, -0.12, 0.05, 0.07, 0.07, 0.07).castShadow = false;
      break;
    }
    case 'crossbow': {
      wbox(R, wood, 0, -0.22, 0.08, 0.1, 0.72, 0.11);
      wbox(R, dark, 0, 0.08, 0.02, 0.09, 0.3, 0.12, 0.25);
      wbox(R, steelDark, 0, -0.5, 0.1, 0.9, 0.055, 0.06);
      wbox(R, std({ color: 0xf0f0f8, roughness: 0.4 }), 0, -0.46, 0.16, 0.012, 0.86, 0.012, 0, 0, Math.PI / 2);
      wbox(R, steelUse, 0, -0.42, 0.14, 0.04, 0.04, 0.55);
      wbox(R, glowStd, 0, -0.34, 0.33, 0.045, 0.045, 0.1).castShadow = false;
      break;
    }
    case 'pistols': {
      for (const p of [R, L]) {
        wbox(p, dark, 0, -0.18, 0.03, 0.09, 0.24, 0.14);
        wbox(p, wood, 0, -0.02, -0.05, 0.075, 0.2, 0.09, 0.35);
        wcyl(p, steelUse, 0, -0.26, 0.3, 0.085, 0.34, 0.085, Math.PI / 2);
        wsph(p, glowStd, 0, -0.26, 0.48, 0.1, 0.1, 0.1).castShadow = false;
        wbox(p, gold, 0, -0.26, 0.13, 0.11, 0.11, 0.04);
      }
      break;
    }
    case 'grimoire': {
      wbox(L, dark, 0, -0.3, 0.14, 0.34, 0.44, 0.1, -0.25);
      wbox(L, std({ color: 0xe8dcc0, roughness: 0.7 }), 0, -0.3, 0.155, 0.29, 0.39, 0.085, -0.25);
      wbox(L, gold, 0, -0.3, 0.2, 0.08, 0.34, 0.03, -0.25);
      wsph(L, glowStd, 0, -0.08, 0.16, 0.12, 0.16, 0.12).castShadow = false;
      wsph(R, glowStd, 0, -0.52, 0.12, 0.2, 0.2, 0.2).castShadow = false;
      break;
    }
    case 'staff': {
      wcyl(R, wood, 0, -0.55, 0, 0.055, 2.15, 0.055);
      wcyl(R, gold, 0, 0.62, 0, 0.34, 0.06, 0.34, Math.PI / 2);
      wsph(R, glowStd, 0, 0.62, 0.02, 0.34, 0.34, 0.34).castShadow = false;
      const orb = mesh(R, SPH, createGlowMaterial(color, { opacity: 1, fresnel: 1.4, pulse: 0.3, core: 1.2, side: THREE.FrontSide }), 0, 0.62, 0.02, 0.52, 0.52, 0.52);
      orb.castShadow = false;
      wbox(R, gold, -0.18, 0.4, 0, 0.04, 0.32, 0.04, 0, 0, 0.35);
      wbox(R, gold, 0.18, 0.4, 0, 0.04, 0.32, 0.04, 0, 0, -0.35);
      break;
    }
    case 'holylance': {
      wcyl(R, gold, 0, -0.75, 0, 0.05, 2.3, 0.05);
      wcone(R, steelUse, 0, -2.08, 0, 0.24, 0.62, 0.07, Math.PI, 0, 0);
      wcone(R, glowStd, 0, -1.82, 0.02, 0.12, 0.32, 0.05, Math.PI, 0, 0).castShadow = false;
      wbox(R, gold, -0.2, -1.72, 0, 0.42, 0.06, 0.05, 0, 0, 0.5);
      wbox(R, gold, 0.2, -1.72, 0, 0.42, 0.06, 0.05, 0, 0, -0.5);
      wcyl(R, gold, 0, 0.5, 0, 0.28, 0.05, 0.28, Math.PI / 2);
      break;
    }
    case 'whip': {
      grip(R, 0.32, -0.06);
      wsph(R, gold, 0, -0.26, 0, 0.1, 0.1, 0.1);
      for (let i = 0; i < 7; i++) {
        const b = mesh(R, capsule(0.022, 0.19), std({ color: 0x4a2f22, roughness: 0.7 }), 0, -0.38 - i * 0.21, 0.03 + Math.sin(i * 0.7) * 0.16, 1, 1, 1);
        b.rotation.x = 0.35 * Math.sin(i * 0.8);
      }
      wbox(R, steelUse, 0, -1.86, 0.16, 0.07, 0.16, 0.07);
      wbox(R, glowStd, 0, -1.96, 0.16, 0.05, 0.05, 0.05).castShadow = false;
      break;
    }
    case 'swordshield': {
      sword(R, 1.15, 0.09);
      const sh = new THREE.Group(); sh.position.set(0, -0.42, 0.1); L.add(sh);
      wcyl(sh, steelDark, 0, 0, 0, 1.0, 0.09, 1.0, Math.PI / 2);
      wcyl(sh, outfit, 0, 0, 0.04, 0.82, 0.09, 0.82, Math.PI / 2);
      wcyl(sh, gold, 0, 0, 0.075, 0.95, 0.05, 0.95, Math.PI / 2);
      wsph(sh, gold, 0, 0, 0.1, 0.22, 0.22, 0.14);
      wsph(sh, glowStd, 0, 0, 0.14, 0.1, 0.1, 0.06).castShadow = false;
      break;
    }
    case 'fans': {
      for (const p of [R, L]) {
        const fan = new THREE.Group();
        const fabric = pbrMaterial({ color, roughness: 0.6, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.25 });
        const arc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 14, -Math.PI / 2 - 0.62, 1.24), fabric);
        arc.position.set(0, -0.05, 0.03); arc.castShadow = true; fan.add(arc);
        for (let i = 0; i <= 5; i++) {
          const ang = -Math.PI / 2 - 0.62 + (i / 5) * 1.24;
          const rib = wbox(fan, gold, Math.cos(ang) * 0.3, -0.05 + Math.sin(ang) * 0.3, 0.04, 0.03, 0.64, 0.02);
          rib.rotation.z = ang + Math.PI / 2;
        }
        wsph(fan, glowStd, 0, -0.1, 0.05, 0.09, 0.09, 0.09).castShadow = false;
        p.add(fan);
      }
      break;
    }
    default: sword(R, 1.2, 0.09);
  }
  return { right: R.children.length ? R : null, left: L.children.length ? L : null };
}
