// Arcane Realms — Matières PBR : textures procédurales, matériaux standard, vent, environnement réfléchissant

import * as THREE from '../vendor/three.module.js';
import { seededRandom } from '../core/Utils.js';

// ------------------------------------------------------------ TEXTURES PROCÉDURALES
function tileNoise(cells, seed) {
  const rng = seededRandom(seed);
  const grid = new Float32Array(cells * cells);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const at = (i, j) => grid[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
  return (u, v) => {
    const gx = u * cells, gy = v * cells;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    let fx = gx - ix, fy = gy - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  };
}
function tileFbm(u, v, seed = 7) {
  return tileNoise(4, seed)(u, v) * 0.5 + tileNoise(8, seed + 3)(u, v) * 0.28 + tileNoise(16, seed + 9)(u, v) * 0.14 + tileNoise(32, seed + 17)(u, v) * 0.08;
}

let _microNormal = null;
export function getMicroNormal() {
  if (_microNormal) return _microNormal;
  const S = 128;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) height[y * S + x] = tileFbm(x / S, y / S, 11);
  const str = 3.2;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const l = height[y * S + ((x + S - 1) % S)], r = height[y * S + ((x + 1) % S)];
      const u = height[((y + S - 1) % S) * S + x], d = height[((y + 1) % S) * S + x];
      let nx = (l - r) * str, ny = (u - d) * str, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * S + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  _microNormal = tex;
  return tex;
}

let _grassTex = null;
export function getGrassTexture() {
  if (_grassTex) return _grassTex;
  const S = 64;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const rng = seededRandom(77);
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const bx = 5 + rng() * 54;
    const bh = 24 + rng() * 38;
    const bend = (rng() - 0.5) * 30;
    const grad = ctx.createLinearGradient(0, S, 0, S - bh);
    grad.addColorStop(0, 'rgba(118,134,100,1)');
    grad.addColorStop(0.55, 'rgba(214,232,196,1)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx, S);
    ctx.quadraticCurveTo(bx + bend * 0.25, S - bh * 0.55, bx + bend, S - bh);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  _grassTex = tex;
  return tex;
}

// ------------------------------------------------------------ MATÉRIAU STANDARD
export function pbrMaterial(opts = {}) {
  const {
    color = 0xffffff, roughness = 0.8, metalness = 0, emissive = 0x000000, emissiveIntensity = 1,
    map = null, normalMap = 'micro', normalScale = 0.35, side = THREE.FrontSide,
    transparent = false, opacity = 1, flatShading = false, envMapIntensity = 1,
    depthWrite = true, alphaTest = 0, vertexColors = false,
  } = opts;
  const m = new THREE.MeshStandardMaterial({
    color, roughness, metalness, emissive, emissiveIntensity, map, side,
    transparent, opacity, flatShading, envMapIntensity, depthWrite, alphaTest, vertexColors,
  });
  if (normalMap === 'micro') { m.normalMap = getMicroNormal(); m.normalScale.set(normalScale, normalScale); }
  else if (normalMap) { m.normalMap = normalMap; m.normalScale.set(normalScale, normalScale); }
  return m;
}

// ------------------------------------------------------------ VENT (shader injecté sur les matériaux instanciés)
const windUniform = { value: 0 };
export function updateWindTime(t) { windUniform.value = t; }

export function applyWind(mat, strength = 0.2, baseOffset = 1.45) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uWindStrength = { value: strength };
    shader.uniforms.uWindBase = { value: baseOffset };
    shader.vertexShader = 'uniform float uWindTime; uniform float uWindStrength; uniform float uWindBase;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wOrigin = instanceMatrix[3].xyz;
        float wPhase = uWindTime * 1.55 + wOrigin.x * 0.19 + wOrigin.z * 0.15;
        float wSway = sin(wPhase) * 0.65 + sin(wPhase * 2.17 + 1.7) * 0.35;
        float wWeight = clamp(position.y + uWindBase, 0.0, 1.6) * 0.6;
        transformed.x += wSway * uWindStrength * wWeight;
        transformed.z += cos(wPhase * 0.83) * uWindStrength * wWeight * 0.55;
      #endif`
    );
  };
  mat.customProgramCacheKey = () => 'wind_' + strength + '_' + baseOffset;
  return mat;
}

// ------------------------------------------------------------ ENVIRONNEMENT (réflexions PBR)
let _envTexture = null;
export function createEnvMap(renderer) {
  if (_envTexture) return _envTexture;
  const envScene = new THREE.Scene();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ground = vec3(0.11, 0.10, 0.075);
        vec3 horizon = vec3(1.05, 1.02, 0.94);
        vec3 top = vec3(0.20, 0.42, 0.78);
        vec3 col = mix(ground, horizon, smoothstep(0.44, 0.5, h));
        col = mix(col, top, smoothstep(0.5, 0.92, h));
        vec3 sunDir = normalize(vec3(0.45, 0.62, 0.36));
        float sd = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.86, 0.62) * (pow(sd, 220.0) * 26.0 + pow(sd, 8.0) * 0.9);
        vec3 sunDir2 = normalize(vec3(-0.6, 0.35, -0.5));
        float sd2 = max(dot(d, sunDir2), 0.0);
        col += vec3(0.55, 0.7, 1.0) * (pow(sd2, 60.0) * 3.0 + pow(sd2, 4.0) * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), skyMat));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(24, 20, 13) }));
  sun.position.set(0.45, 0.62, 0.36).normalize().multiplyScalar(26);
  envScene.add(sun);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.03, 0.1, 100);
  _envTexture = rt.texture;
  pmrem.dispose();
  skyMat.dispose();
  return _envTexture;
}
