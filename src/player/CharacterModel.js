// Arcane Realms — Modèle 3D du personnage (personnalisable) et armes des 20 styles

import * as THREE from '../vendor/three.module.js';
import { createGlowMaterial } from '../shaders/Shaders.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(0.5, 10, 8);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const CONE = new THREE.ConeGeometry(0.5, 1, 6);
const OCTA = new THREE.OctahedronGeometry(0.5, 0);

function box(parent, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(BOX, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function mesh(parent, geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// ------------------------------------------------------------ PERSONNAGE
export function buildCharacterModel(appearance = {}) {
  const g = new THREE.Group();
  const mats = {};
  const M = (key, color, opts = {}) => {
    const m = new THREE.MeshLambertMaterial(Object.assign({ color }, opts));
    mats[key] = m;
    return m;
  };
  const skin = M('skin', appearance.skin || '#e8b98a');
  const hair = M('hair', appearance.hair || '#3a2a1a');
  const outfitHex = appearance.outfitColor || '#3a5c8a';
  const outfit = M('outfit', outfitHex);
  const outfitDark = M('outfitDark', new THREE.Color(outfitHex).multiplyScalar(0.55));
  const leather = M('leather', 0x3a2a1c);
  const metal = M('metal', 0x9aa4b0);
  const eyeColor = appearance.eyes || '#3b7dd8';
  const eyeMat = new THREE.MeshLambertMaterial({ color: eyeColor, emissive: eyeColor, emissiveIntensity: 0.45 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1a22 });
  const outfitStyle = appearance.outfit || 0;

  // Jambes
  const legL = new THREE.Group(); legL.position.set(-0.14, 0.84, 0); g.add(legL);
  box(legL, outfitDark, 0, -0.29, 0, 0.21, 0.56, 0.23);
  box(legL, leather, 0, -0.57, 0.035, 0.23, 0.22, 0.29);
  const legR = new THREE.Group(); legR.position.set(0.14, 0.84, 0); g.add(legR);
  box(legR, outfitDark, 0, -0.29, 0, 0.21, 0.56, 0.23);
  box(legR, leather, 0, -0.57, 0.035, 0.23, 0.22, 0.29);

  // Torse
  const torso = new THREE.Group(); torso.position.set(0, 0.86, 0); g.add(torso);
  box(torso, outfit, 0, 0.31, 0, 0.5, 0.62, 0.3);
  box(torso, leather, 0, 0.04, 0, 0.54, 0.12, 0.34);
  box(torso, metal, 0, 0.02, 0.18, 0.12, 0.1, 0.04);
  box(torso, metal, 0, 0.46, 0.155, 0.18, 0.12, 0.03);
  if (outfitStyle === 1) {
    box(torso, metal, -0.3, 0.54, 0, 0.2, 0.14, 0.32);
    box(torso, metal, 0.3, 0.54, 0, 0.2, 0.14, 0.32);
  }
  if (outfitStyle === 2) {
    // robe de mage
    mesh(torso, new THREE.CylinderGeometry(0.27, 0.42, 0.62, 8), outfit, 0, -0.26, 0, 1, 1, 0.82);
    box(torso, metal, 0, 0.14, 0.16, 0.08, 0.5, 0.03);
  }
  if (outfitStyle === 6) {
    // cape royale
    const cape = box(torso, new THREE.MeshLambertMaterial({ color: 0x7a2a4a, side: THREE.DoubleSide }), 0, 0.06, -0.18, 0.56, 0.95, 0.04);
    cape.rotation.x = -0.12;
    cape.userData.cape = true;
  }
  if (outfitStyle === 7) {
    // cape céleste lumineuse
    const cMat = new THREE.MeshLambertMaterial({ color: 0xbfe8ff, emissive: 0x5a9ac8, emissiveIntensity: 0.5, side: THREE.DoubleSide });
    const cape = box(torso, cMat, 0, 0.04, -0.18, 0.54, 0.9, 0.03);
    cape.rotation.x = -0.1;
  }

  // Bras
  const armL = new THREE.Group(); armL.position.set(-0.34, 1.42, 0); g.add(armL);
  box(armL, outfit, 0, -0.16, 0, 0.16, 0.34, 0.18);
  box(armL, skin, 0, -0.5, 0, 0.145, 0.36, 0.165);
  box(armL, outfitDark, 0, -0.7, 0, 0.165, 0.13, 0.185);
  const armR = new THREE.Group(); armR.position.set(0.34, 1.42, 0); g.add(armR);
  box(armR, outfit, 0, -0.16, 0, 0.16, 0.34, 0.18);
  box(armR, skin, 0, -0.5, 0, 0.145, 0.36, 0.165);
  box(armR, outfitDark, 0, -0.7, 0, 0.165, 0.13, 0.185);

  // Tête
  const head = new THREE.Group(); head.position.set(0, 1.78, 0); g.add(head);
  box(head, skin, 0, 0, 0, 0.36, 0.38, 0.36);
  // yeux
  box(head, darkMat, -0.09, 0.04, 0.183, 0.085, 0.065, 0.02);
  box(head, darkMat, 0.09, 0.04, 0.183, 0.085, 0.065, 0.02);
  mesh(head, new THREE.SphereGeometry(0.5, 8, 6), eyeMat, -0.09, 0.04, 0.19, 0.06, 0.06, 0.03);
  mesh(head, new THREE.SphereGeometry(0.5, 8, 6), eyeMat, 0.09, 0.04, 0.19, 0.06, 0.06, 0.03);
  // sourcils / bouche
  box(head, hair, -0.09, 0.105, 0.185, 0.09, 0.02, 0.02);
  box(head, hair, 0.09, 0.105, 0.185, 0.09, 0.02, 0.02);
  box(head, M('lips', 0x9a5a4a), 0, -0.1, 0.183, 0.09, 0.025, 0.02);
  // nez
  box(head, skin, 0, -0.01, 0.2, 0.06, 0.08, 0.06);
  // coiffure
  const hs = appearance.hairstyle || 0;
  box(head, hair, 0, 0.2, -0.02, 0.39, 0.13, 0.39); // calotte
  box(head, hair, 0, 0.06, -0.19, 0.39, 0.24, 0.09); // derrière
  if (hs === 1) {
    box(head, hair, 0, -0.22, -0.2, 0.36, 0.55, 0.11);
    box(head, hair, -0.2, -0.1, -0.02, 0.07, 0.4, 0.3);
    box(head, hair, 0.2, -0.1, -0.02, 0.07, 0.4, 0.3);
  } else if (hs === 2) {
    for (let i = 0; i < 5; i++) {
      const c = mesh(head, CONE, hair, -0.16 + i * 0.08, 0.3, -0.08 + (i % 2) * 0.12, 0.12, 0.24, 0.12);
      c.rotation.z = (i - 2) * 0.12;
    }
  } else if (hs === 3) {
    box(head, hair, 0, 0.1, -0.27, 0.13, 0.14, 0.12);
    const tail = box(head, hair, 0, -0.12, -0.32, 0.13, 0.55, 0.12);
    tail.rotation.x = 0.18;
    box(head, M('hairTie', 0xd9b45a), 0, 0.06, -0.26, 0.17, 0.05, 0.14);
  } else if (hs === 4) {
    mesh(head, SPH, hair, 0, 0.3, -0.1, 0.26, 0.26, 0.26);
  }
  // casque / chapeau selon tenue
  if (outfitStyle === 3) {
    box(head, leather, 0, 0.22, -0.02, 0.4, 0.1, 0.46);
    box(head, leather, 0, 0.2, 0.2, 0.3, 0.04, 0.18);
  } else if (outfitStyle === 5) {
    box(head, M('hood', 0x2a2f3a), 0, 0.27, -0.03, 0.42, 0.16, 0.42);
    box(head, mats.hood, 0, 0.04, -0.19, 0.42, 0.42, 0.1);
  }

  // morphologie
  const morph = appearance.morphology;
  if (morph === 'female') { g.scale.set(0.93, 0.97, 0.95); }
  else if (morph === 'neutral') { g.scale.set(0.97, 0.99, 0.97); }
  else { g.scale.set(1.02, 1.0, 1.0); }

  return { group: g, parts: { legL, legR, armL, armR, torso, head }, mats };
}

// ------------------------------------------------------------ ARMES
export function buildWeaponSet(styleId, color = 0x9fe8ff) {
  const R = new THREE.Group(), L = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({ color: 0xcdd6e2 });
  const steelDark = new THREE.MeshLambertMaterial({ color: 0x7a8490 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x34343e });
  const wood = new THREE.MeshLambertMaterial({ color: 0x5a3a22 });
  const gold = new THREE.MeshLambertMaterial({ color: 0xd9b45a, emissive: 0x332200, emissiveIntensity: 0.5 });
  const glow = createGlowMaterial(color, { opacity: 1, fresnel: 1.4, pulse: 0.3, core: 1.3, side: THREE.FrontSide });
  const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });

  const sword = (parent, bladeLen = 1.2, width = 0.09, longHandle = false) => {
    box(parent, dark, 0, longHandle ? 0.06 : 0.0, 0, 0.055, longHandle ? 0.46 : 0.3, 0.055);
    mesh(parent, SPH, gold, 0, longHandle ? 0.3 : 0.17, 0, 0.1, 0.1, 0.1);
    box(parent, gold, 0, -0.18, 0, width * 3.4, 0.055, 0.085);
    box(parent, steel, 0, -0.2 - bladeLen / 2, 0, width, bladeLen, 0.028);
    box(parent, steelDark, 0, -0.2 - bladeLen / 2, 0.0, width * 0.24, bladeLen * 0.85, 0.034);
    // pointe
    mesh(parent, CONE, steel, 0, -0.2 - bladeLen - 0.07, 0, width * 1.2, 0.2, 0.03, 0, 0, Math.PI);
  };

  switch (styleId) {
    case 'katana': {
      box(R, dark, 0, -0.02, 0, 0.05, 0.3, 0.05, 0.1);
      mesh(R, CYL, gold, 0.0, -0.19, 0, 0.2, 0.035, 0.09, Math.PI / 2);
      box(R, steel, 0.02, -0.78, 0, 0.058, 1.18, 0.024, 0, 0, 0.07);
      box(R, steelDark, 0.02, -0.78, 0, 0.02, 1.1, 0.03, 0, 0, 0.07);
      break;
    }
    case 'daggers': {
      for (const p of [R, L]) {
        box(p, dark, 0, -0.02, 0, 0.045, 0.24, 0.045);
        box(p, gold, 0, -0.15, 0, 0.2, 0.035, 0.065);
        box(p, steel, 0, -0.45, 0, 0.07, 0.55, 0.02);
        mesh(p, CONE, steel, 0, -0.77, 0, 0.09, 0.14, 0.025, 0, 0, Math.PI);
      }
      break;
    }
    case 'longsword': sword(R, 1.25, 0.095); break;
    case 'greatsword': {
      box(R, dark, 0, 0.04, 0, 0.07, 0.46, 0.07);
      mesh(R, SPH, gold, 0, 0.3, 0, 0.13, 0.13, 0.13);
      box(R, steelDark, 0, -0.24, 0, 0.62, 0.12, 0.12);
      box(R, steel, 0, -1.18, 0, 0.23, 1.85, 0.06);
      box(R, steelDark, 0, -1.1, 0, 0.055, 1.4, 0.07);
      mesh(R, CONE, steel, 0, -2.18, 0, 0.3, 0.28, 0.07, 0, 0, Math.PI);
      break;
    }
    case 'spear': {
      mesh(R, CYL, wood, 0, -0.85, 0, 0.05, 2.5, 0.05);
      box(R, gold, 0, -1.95, 0, 0.09, 0.12, 0.09);
      mesh(R, CONE, steel, 0, -2.3, 0, 0.2, 0.52, 0.06, 0, 0, Math.PI);
      box(R, gold, 0, -2.08, 0, 0.26, 0.04, 0.04);
      break;
    }
    case 'axe': {
      mesh(R, CYL, wood, 0, -0.62, 0, 0.055, 1.65, 0.055);
      box(R, steel, 0.25, -1.12, 0, 0.5, 0.5, 0.07);
      box(R, steel, 0.5, -1.12, 0, 0.16, 0.6, 0.06);
      box(R, steelDark, 0.3, -1.12, 0, 0.1, 0.2, 0.09);
      mesh(R, CONE, steel, -0.16, -1.12, 0, 0.16, 0.38, 0.07, 0, 0, -Math.PI / 2);
      break;
    }
    case 'hammer': {
      mesh(R, CYL, wood, 0, -0.62, 0, 0.055, 1.65, 0.055);
      box(R, steelDark, 0, -1.28, 0, 0.52, 0.4, 0.4);
      box(R, gold, 0, -1.1, 0, 0.56, 0.07, 0.44);
      box(R, gold, 0, -1.46, 0, 0.56, 0.07, 0.44);
      box(R, steel, -0.28, -1.28, 0, 0.06, 0.34, 0.34);
      break;
    }
    case 'rapier': {
      box(R, dark, 0, -0.02, 0, 0.045, 0.28, 0.045);
      mesh(R, SPH, gold, 0, 0.14, 0, 0.09, 0.09, 0.09);
      mesh(R, CYL, gold, 0, -0.18, 0, 0.28, 0.06, 0.28);
      box(R, steel, 0, -0.85, 0, 0.035, 1.35, 0.024);
      mesh(R, CONE, steel, 0, -1.58, 0, 0.05, 0.12, 0.024, 0, 0, Math.PI);
      break;
    }
    case 'dualswords': {
      sword(R, 0.95, 0.075); sword(L, 0.95, 0.075);
      break;
    }
    case 'scythe': {
      mesh(R, CYL, dark, 0, -0.7, 0, 0.055, 2.3, 0.055);
      mesh(R, CYL, dark, 0.25, -1.86, 0, 0.5, 0.07, 0.07, 0, 0, 0.1);
      box(R, steel, 0.5, -1.92, 0, 1.05, 0.16, 0.035, 0, 0, 0.12);
      box(R, steelDark, 0.92, -2.06, 0, 0.3, 0.14, 0.03, 0, 0, 0.55);
      glowMat.opacity = 0.35;
      break;
    }
    case 'gauntlets': {
      for (const p of [R, L]) {
        box(p, dark, 0, -0.62, 0.02, 0.25, 0.24, 0.28);
        box(p, steelDark, 0, -0.48, 0.02, 0.27, 0.08, 0.3);
        const g = box(p, glowMat, 0, -0.63, 0.17, 0.25, 0.09, 0.06);
        g.castShadow = false;
      }
      break;
    }
    case 'bow': {
      box(L, wood, 0, -0.12, 0, 0.055, 0.42, 0.075);
      const up = box(L, wood, 0.03, 0.28, 0, 0.05, 0.68, 0.06, 0, 0, 0.42);
      const lo = box(L, wood, 0.03, -0.52, 0, 0.05, 0.68, 0.06, 0, 0, -0.42);
      box(L, gold, 0, -0.12, 0, 0.07, 0.1, 0.09);
      box(L, new THREE.MeshBasicMaterial({ color: 0xe8e8f0 }), -0.12, -0.12, 0, 0.012, 1.42, 0.012);
      break;
    }
    case 'crossbow': {
      box(R, wood, 0, -0.22, 0.08, 0.1, 0.72, 0.11);
      box(R, dark, 0, 0.08, 0.02, 0.09, 0.3, 0.12, 0.25);
      box(R, steelDark, 0, -0.5, 0.1, 0.9, 0.055, 0.06);
      box(R, new THREE.MeshBasicMaterial({ color: 0xe8e8f0 }), 0, -0.46, 0.16, 0.012, 0.86, 0.012, 0, 0, Math.PI / 2);
      box(R, steel, 0, -0.42, 0.14, 0.04, 0.04, 0.55);
      break;
    }
    case 'pistols': {
      for (const p of [R, L]) {
        box(p, dark, 0, -0.18, 0.03, 0.09, 0.24, 0.14);
        box(p, wood, 0, -0.02, -0.05, 0.075, 0.2, 0.09, 0.35);
        mesh(p, CYL, steel, 0, -0.26, 0.3, 0.09, 0.34, 0.09, Math.PI / 2);
        const g = mesh(p, SPH, glowMat, 0, -0.26, 0.48, 0.12, 0.12, 0.12);
        g.castShadow = false;
        box(p, gold, 0, -0.26, 0.13, 0.11, 0.11, 0.04);
      }
      break;
    }
    case 'grimoire': {
      box(L, dark, 0, -0.3, 0.14, 0.34, 0.44, 0.1, -0.25);
      box(L, new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }), 0, -0.3, 0.155, 0.29, 0.39, 0.085, -0.25);
      box(L, gold, 0, -0.3, 0.2, 0.08, 0.34, 0.03, -0.25);
      mesh(L, OCTA, glowMat, 0, -0.08, 0.16, 0.14, 0.18, 0.14);
      mesh(R, SPH, glowMat, 0, -0.52, 0.12, 0.2, 0.2, 0.2);
      break;
    }
    case 'staff': {
      mesh(R, CYL, wood, 0, -0.55, 0, 0.055, 2.15, 0.055);
      mesh(R, CYL, gold, 0, 0.62, 0, 0.36, 0.06, 0.36, Math.PI / 2);
      const orb = mesh(R, SPH, glowMat, 0, 0.62, 0.02, 0.34, 0.34, 0.34);
      orb.castShadow = false;
      box(R, gold, -0.18, 0.4, 0, 0.04, 0.32, 0.04, 0, 0, 0.35);
      box(R, gold, 0.18, 0.4, 0, 0.04, 0.32, 0.04, 0, 0, -0.35);
      break;
    }
    case 'holylance': {
      mesh(R, CYL, gold, 0, -0.75, 0, 0.05, 2.3, 0.05);
      mesh(R, CONE, glowMat, 0, -2.08, 0, 0.24, 0.62, 0.06, 0, 0, Math.PI);
      box(R, gold, -0.2, -1.72, 0, 0.42, 0.06, 0.05, 0, 0, 0.5);
      box(R, gold, 0.2, -1.72, 0, 0.42, 0.06, 0.05, 0, 0, -0.5);
      mesh(R, CYL, gold, 0, 0.5, 0, 0.3, 0.05, 0.3, Math.PI / 2);
      break;
    }
    case 'whip': {
      box(R, dark, 0, -0.06, 0, 0.07, 0.34, 0.07);
      mesh(R, SPH, gold, 0, -0.26, 0, 0.1, 0.1, 0.1);
      for (let i = 0; i < 7; i++) {
        const b = box(R, new THREE.MeshLambertMaterial({ color: 0x4a2f22 }), 0, -0.38 - i * 0.21, 0.03 + Math.sin(i * 0.7) * 0.16, 0.045, 0.25, 0.045, 0, 0, 0.04 * Math.sin(i));
        b.rotation.x = 0.35 * Math.sin(i * 0.8);
      }
      box(R, steel, 0, -1.86, 0.16, 0.07, 0.16, 0.07);
      break;
    }
    case 'swordshield': {
      sword(R, 1.15, 0.09);
      mesh(L, CYL, steelDark, 0, -0.52, 0.06, 0.95, 0.09, 0.95);
      mesh(L, CYL, outfitMatFallback(0x3a5c8a), 0, -0.52, 0.1, 0.78, 0.09, 0.78);
      mesh(L, CYL, gold, 0, -0.52, 0.13, 0.9, 0.04, 0.9);
      mesh(L, SPH, gold, 0, -0.52, 0.17, 0.2, 0.2, 0.12);
      break;
    }
    case 'fans': {
      for (const p of [R, L]) {
        const fan = new THREE.Group();
        const fabric = new THREE.MeshLambertMaterial({ color: 0xffe8f0, side: THREE.DoubleSide });
        const arc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 10, -Math.PI / 2 - 0.62, 1.24), fabric);
        arc.position.set(0, -0.05, 0.03);
        arc.castShadow = true;
        fan.add(arc);
        for (let i = 0; i <= 4; i++) {
          const ang = -Math.PI / 2 - 0.62 + (i / 4) * 1.24;
          const rib = box(fan, gold, Math.cos(ang) * 0.3, -0.05 + Math.sin(ang) * 0.3, 0.02, 0.035, 0.62, 0.025);
          rib.rotation.z = ang + Math.PI / 2;
        }
        mesh(fan, SPH, glowMat, 0, -0.1, 0.04, 0.1, 0.1, 0.1);
        p.add(fan);
      }
      break;
    }
    default: sword(R, 1.2, 0.09);
  }
  return { right: R.children.length ? R : null, left: L.children.length ? L : null };
}

function outfitMatFallback(hex) { return new THREE.MeshLambertMaterial({ color: hex }); }
