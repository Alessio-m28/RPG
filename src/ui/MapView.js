// Arcane Realms — Rendu de la carte du monde et de la mini-carte

import { WORLD, REGIONS, REGION_IDS, ANCHORS, getRegionId } from '../world/Regions.js';
import { getTerrainHeight } from '../world/World.js';
import { POI_MARKERS } from '../world/Structures.js';

let _baseMap = null;
let _baseMapSize = 0;

function hexToRgb(hex) {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

// Prépare un fond de carte stylisé (couleurs de régions + relief) à basse résolution, mis en cache
function buildBaseMap() {
  const S = 300;
  if (_baseMap && _baseMapSize === S) return _baseMap;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  const data = img.data;
  const R = WORLD.radius + 6;
  const regionRgb = {};
  for (const id of REGION_IDS) regionRgb[id] = hexToRgb(REGIONS[id].mapColor);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = (i + 0.5) / S, v = (j + 0.5) / S;
      const wx = (u - 0.5) * 2 * R, wz = (v - 0.5) * 2 * R;
      const idx = (j * S + i) * 4;
      const r = Math.hypot(wx, wz);
      if (r > WORLD.radius) {
        data[idx] = 12; data[idx + 1] = 16; data[idx + 2] = 28; data[idx + 3] = 255;
        continue;
      }
      const reg = getRegionId(wx, wz);
      const h = getTerrainHeight(wx, wz);
      let [cr, cg, cb] = regionRgb[reg] || [80, 80, 80];
      if (h < 0.6) {
        // eau / côte
        const k = Math.min(1, Math.max(0, (0.6 - h) / 2.5));
        cr = Math.round(cr * (1 - 0.6 * k) + 18 * k * 0.6);
        cg = Math.round(cg * (1 - 0.6 * k) + 70 * k * 0.6);
        cb = Math.round(cb * (1 - 0.6 * k) + 130 * k * 0.6);
      } else {
        // relief ombré
        const slope = (getTerrainHeight(wx + 2.2, wz + 1.5) - h);
        const shade = 1 + Math.max(-0.35, Math.min(0.35, slope * 0.05 + (h - 4) * 0.006));
        cr = Math.min(255, Math.round(cr * shade));
        cg = Math.min(255, Math.round(cg * shade));
        cb = Math.min(255, Math.round(cb * shade));
      }
      // grain léger
      const n = (Math.sin(wx * 0.11 + wz * 0.07) + Math.sin(wx * 0.31 - wz * 0.23)) * 5;
      data[idx] = Math.max(0, Math.min(255, cr + n));
      data[idx + 1] = Math.max(0, Math.min(255, cg + n));
      data[idx + 2] = Math.max(0, Math.min(255, cb + n));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  _baseMap = cv; _baseMapSize = S;
  return cv;
}

const POI_STYLE = {
  village: { color: '#ffd27a', glyph: '⌂', label: 'Village' },
  castle: { color: '#e8e2d0', glyph: '♜', label: 'Château' },
  portal: { color: '#b08aff', glyph: '◎', label: 'Portail Astral' },
  boss: { color: '#ff6a6a', glyph: '☠', label: 'Antre du boss' },
  dungeon: { color: '#7fe0ff', glyph: '◈', label: 'Donjon' },
  sanctuary: { color: '#8fe08a', glyph: '✚', label: 'Sanctuaire' },
  tower: { color: '#c8b8ff', glyph: '♜', label: 'Tour de magie' },
};

export function drawWorldMap(canvas, game) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  // fond
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0b1022'); bg.addColorStop(1, '#141a30');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // zone de carte principale (carrée, centrée à gauche) + encart astral à droite
  const mapSize = Math.min(h - 24, w * 0.66);
  const mx = (w - mapSize - 190) / 2 + 6, my = (h - mapSize) / 2;
  const R = WORLD.radius + 6;
  const toPx = (x, z) => [mx + (x / R * 0.5 + 0.5) * mapSize, my + (z / R * 0.5 + 0.5) * mapSize];

  // disque de carte
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx + mapSize / 2, my + mapSize / 2, mapSize / 2 - 2, 0, Math.PI * 2);
  ctx.clip();
  const base = buildBaseMap();
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.95;
  ctx.drawImage(base, mx + 6, my + 6, mapSize - 12, mapSize - 12);
  ctx.globalAlpha = 1;
  // régions non découvertes : voile sombre
  const discovered = (game.save.progression && game.save.progression.discovered) || ['aetheria'];
  for (const id of REGION_IDS) {
    if (discovered.includes(id)) continue;
    if (id === 'astral') continue;
    const reg = REGIONS[id];
    const a = ANCHORS[id];
    const [px, pz] = toPx(a.village.x, a.village.z);
    const ang = Math.atan2(a.village.z, a.village.x);
    const frac = 1 / 6;
    ctx.beginPath();
    ctx.moveTo(mx + mapSize / 2, my + mapSize / 2);
    const start = ang - frac * Math.PI;
    ctx.arc(mx + mapSize / 2, my + mapSize / 2, mapSize / 2, start, start + frac * Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(6,8,18,0.72)';
    ctx.fill();
  }
  // étiquettes de régions
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const id of REGION_IDS) {
    if (id === 'astral') continue;
    const a = ANCHORS[id];
    const reg = REGIONS[id];
    const ang = Math.atan2(a.village.z, a.village.x);
    const rad = id === 'aetheria' ? 0 : 0.56;
    const wx = id === 'aetheria' ? -50 : Math.cos(ang) * 290;
    const wz = id === 'aetheria' ? 70 : Math.sin(ang) * 290;
    const [px, py] = toPx(wx, wz);
    const disc = discovered.includes(id);
    ctx.font = '600 11px Georgia, serif';
    ctx.fillStyle = disc ? 'rgba(255,255,255,0.86)' : 'rgba(200,205,220,0.4)';
    ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
    ctx.fillText(reg.name.toUpperCase(), px, py);
    ctx.shadowBlur = 0;
  }
  // routes entre villages ? non : marqueurs POI
  const drawPOI = (x, z, kind, name, dim = false) => {
    const [px, py] = toPx(x, z);
    const st = POI_STYLE[kind] || POI_STYLE.village;
    ctx.globalAlpha = dim ? 0.45 : 1;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,12,24,0.85)';
    ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = st.color; ctx.stroke();
    ctx.fillStyle = st.color;
    ctx.font = '10px Georgia, serif';
    ctx.fillText(st.glyph, px, py + 0.5);
    ctx.globalAlpha = 1;
    if (name && !dim && kind !== 'village' && kind !== 'dungeon' && kind !== 'sanctuary') {
      ctx.font = '9px Georgia, serif';
      ctx.fillStyle = 'rgba(240,240,250,0.8)';
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 3;
      ctx.fillText(name, px, py - 12);
      ctx.shadowBlur = 0;
    }
  };
  for (const poi of POI_MARKERS) {
    if (poi.region === 'astral') continue;
    const disc = poi.region === 'aetheria' || discovered.includes(poi.region);
    drawPOI(poi.x, poi.z, poi.kind, poi.name, !disc);
  }
  // PNJ (villageois)
  if (game.quests) {
    for (const n of game.quests.npcs) {
      if (n.def.region === 'astral') continue;
      const [px, py] = toPx(n.x, n.z);
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe8a0'; ctx.fill();
    }
    // marqueurs de quêtes
    for (const m of game.quests.getQuestMarkers()) {
      if (m.astral) continue;
      const [px, py] = toPx(m.x, m.z);
      const col = m.kind === 'quest' ? '#ffd27a' : m.kind === 'npc' ? '#8fe08a' : '#7fd8ff';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = col; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 2;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }
  // joueur
  const p = game.player;
  if (p) {
    const [px, py] = toPx(p.position.x, p.position.z);
    ctx.save();
    ctx.translate(px, py);
    // flèche : direction (sin(facing), cos(facing)) dans le repère carte
    ctx.rotate(Math.PI - p.facing);
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#4a90ff'; ctx.lineWidth = 2;
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(127,216,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
  // bord du disque
  ctx.beginPath();
  ctx.arc(mx + mapSize / 2, my + mapSize / 2, mapSize / 2 - 2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(216,180,90,0.7)'; ctx.lineWidth = 2; ctx.stroke();

  // ---------------- encart royaume astral
  const ax0 = mx + mapSize + 22, ay0 = my + 10, aw = Math.min(170, w - ax0 - 12), ah = aw;
  ctx.fillStyle = 'rgba(20,16,48,0.85)';
  ctx.strokeStyle = 'rgba(176,138,255,0.7)'; ctx.lineWidth = 1.5;
  roundRect(ctx, ax0, ay0, aw, ah, 10); ctx.fill(); ctx.stroke();
  ctx.font = '600 10px Georgia, serif';
  ctx.fillStyle = '#c8b8ff'; ctx.textAlign = 'center';
  ctx.fillText('ROYAUME ASTRAL', ax0 + aw / 2, ay0 + 14);
  const acx = ax0 + aw / 2, acy = ay0 + ah / 2 + 8;
  const astralDisc = (ctx.createRadialGradient(acx, acy, 5, acx, acy, aw * 0.36));
  astralDisc.addColorStop(0, '#8a6ae0'); astralDisc.addColorStop(1, '#2a1f5e');
  ctx.beginPath(); ctx.arc(acx, acy, aw * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = astralDisc; ctx.fill();
  ctx.strokeStyle = 'rgba(200,184,255,0.6)'; ctx.stroke();
  const atoPx = (x, z) => [acx + (x - 1600) / 130 * aw * 0.34, acy + (z - 1600) / 130 * aw * 0.34];
  const unlocked = game.save.progression && game.save.progression.astralUnlocked;
  const aDisc = game.save.progression && game.save.progression.discovered && game.save.progression.discovered.includes('astral');
  const astralPOIs = POI_MARKERS.filter(pm => pm.region === 'astral');
  for (const poi of astralPOIs) {
    const [px, py] = atoPx(poi.x, poi.z);
    const st = POI_STYLE[poi.kind] || POI_STYLE.village;
    ctx.globalAlpha = aDisc || unlocked ? 1 : 0.4;
    ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,8,24,0.9)'; ctx.fill();
    ctx.strokeStyle = st.color; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = st.color; ctx.font = '9px Georgia, serif'; ctx.fillText(st.glyph, px, py + 0.5);
    ctx.globalAlpha = 1;
  }
  if (p && getRegionId(p.position.x, p.position.z) === 'astral') {
    const [px, py] = atoPx(p.position.x, p.position.z);
    ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.font = '10px Georgia, serif';
  ctx.fillStyle = unlocked ? '#c8b8ff' : '#8a86a8';
  ctx.fillText(unlocked ? 'Portail scellé ouvert' : 'Portail scellé (5 gardiens requis)', ax0 + aw / 2, ay0 + ah - 12);
  // légende
  ctx.textAlign = 'left';
  let ly = ay0 + ah + 24;
  ctx.font = '10px Georgia, serif';
  const legend = [
    ['#ffd27a', '⌂ Village / PNJ'], ['#ff6a6a', '☠ Antre du boss'], ['#7fe0ff', '◈ Donjon'], ['#b08aff', '◎ Portail Astral'],
    ['#8fe08a', '✚ Sanctuaire'], ['#ffd27a', '◆ Quête principale'], ['#7fd8ff', '◆ Quête secondaire'],
  ];
  for (const [col, txt] of legend) {
    ctx.fillStyle = col; ctx.fillText('●', ax0 + 6, ly);
    ctx.fillStyle = 'rgba(230,230,245,0.85)'; ctx.fillText(txt.slice(2), ax0 + 22, ly);
    ly += 16;
  }
  ctx.font = '9px Georgia, serif';
  ctx.fillStyle = 'rgba(200,205,220,0.65)';
  ctx.fillText('Étoile filante : position du joueur', ax0 + 6, ly + 6);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------- MINI-CARTE HUD
const MM_SIZE = 176;          // taille logique (px CSS)
const MM_TILE_M = 280;        // mètres couverts par une tuile de terrain
const MM_TILE_RES = 160;      // résolution de la tuile
const MM_TILE_SNAP = 80;      // recentrage de la tuile par pas de 80 m
const _mmTiles = new Map();
const _mmTileOrder = [];

const MM_COLORS = {
  village: '#ffd27a', castle: '#e8e2d0', portal: '#b08aff', boss: '#ff6a6a',
  dungeon: '#7fe0ff', sanctuary: '#8fe08a', tower: '#c8b8ff', board: '#ffcf8a',
  chest: '#ffd27a', exit: '#7fe0ff',
};

// Construit une tuile de terrain locale (relief, eau, couleurs de région) mise en cache
function buildMinimapTile(cx, cz) {
  const S = MM_TILE_RES;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  const data = img.data;
  const half = MM_TILE_M / 2, step = MM_TILE_M / S;
  const regionRgb = {}, waterRgb = {};
  for (const id of REGION_IDS) {
    regionRgb[id] = hexToRgb(REGIONS[id].mapColor);
    const w = REGIONS[id].water || { deep: 0x1d5580, shallow: 0x3c9cc0 };
    waterRgb[id] = [
      hexToRgb('#' + (w.deep >>> 0).toString(16).padStart(6, '0')),
      hexToRgb('#' + (w.shallow >>> 0).toString(16).padStart(6, '0')),
    ];
  }
  // grille de hauteurs (S+1)² : évite de recalculer le terrain pour la pente
  const G = S + 1;
  const heights = new Float32Array(G * G);
  for (let j = 0; j < G; j++) {
    const wz = cz - half + j * step;
    for (let i = 0; i < G; i++) {
      heights[j * G + i] = getTerrainHeight(cx - half + i * step, wz);
    }
  }
  for (let j = 0; j < S; j++) {
    const wz = cz - half + (j + 0.5) * step;
    for (let i = 0; i < S; i++) {
      const wx = cx - half + (i + 0.5) * step;
      const idx = (j * S + i) * 4;
      const da = Math.hypot(wx - WORLD.astralX, wz - WORLD.astralZ);
      let voidPx = false;
      if (da < 500) { if (da > WORLD.astralRadius + 25) voidPx = true; }
      else if (Math.hypot(wx, wz) > WORLD.radius) voidPx = true;
      if (voidPx) { data[idx] = 9; data[idx + 1] = 12; data[idx + 2] = 24; data[idx + 3] = 255; continue; }
      const reg = getRegionId(wx, wz);
      const h = heights[j * G + i];
      let [cr, cg, cb] = regionRgb[reg] || [80, 80, 80];
      if (reg !== 'astral' && h < 0.6) {
        // eau : dégradé selon la profondeur
        const k = Math.min(1, Math.max(0, (0.6 - h) / 3.2));
        const [dp, sh] = waterRgb[reg] || waterRgb.aetheria;
        cr = Math.round(sh[0] * (1 - k) + dp[0] * k);
        cg = Math.round(sh[1] * (1 - k) + dp[1] * k);
        cb = Math.round(sh[2] * (1 - k) + dp[2] * k);
      } else {
        // relief ombré + lignes de niveau
        const slope = heights[(j + 1) * G + i + 1] - h;
        const hRef = reg === 'astral' ? 140 : 4;
        let shade = 1 + Math.max(-0.38, Math.min(0.38, slope * 0.065 + (h - hRef) * 0.004));
        const cont = Math.abs(((h * 0.25) % 1 + 1) % 1 - 0.5);
        if (cont < 0.035) shade *= 0.9;
        cr = Math.min(255, Math.round(cr * shade));
        cg = Math.min(255, Math.round(cg * shade));
        cb = Math.min(255, Math.round(cb * shade));
      }
      const n = (Math.sin(wx * 0.11 + wz * 0.07) + Math.sin(wx * 0.31 - wz * 0.23)) * 4;
      data[idx] = Math.max(0, Math.min(255, cr + n));
      data[idx + 1] = Math.max(0, Math.min(255, cg + n));
      data[idx + 2] = Math.max(0, Math.min(255, cb + n));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

function getMinimapTile(cx, cz) {
  const key = cx + ',' + cz;
  let cv = _mmTiles.get(key);
  if (cv) return cv;
  cv = buildMinimapTile(cx, cz);
  _mmTiles.set(key, cv);
  _mmTileOrder.push(key);
  while (_mmTileOrder.length > 12) _mmTiles.delete(_mmTileOrder.shift());
  return cv;
}

// Petites icônes vectorielles (dessinées dans un badge circulaire)
function drawMinimapGlyph(ctx, kind, r) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (kind) {
    case 'village':
      ctx.beginPath(); ctx.moveTo(-r * 0.62, 0.05 * r); ctx.lineTo(0, -r * 0.62); ctx.lineTo(r * 0.62, 0.05 * r); ctx.closePath(); ctx.fill();
      ctx.fillRect(-r * 0.42, 0.05 * r, r * 0.84, r * 0.5);
      ctx.fillStyle = 'rgba(8,10,22,0.85)'; ctx.fillRect(-r * 0.13, r * 0.22, r * 0.26, r * 0.33);
      break;
    case 'castle':
      ctx.fillRect(-r * 0.5, -r * 0.15, r * 1.0, r * 0.68);
      ctx.fillRect(-r * 0.5, -r * 0.42, r * 0.26, r * 0.3);
      ctx.fillRect(-r * 0.13, -r * 0.42, r * 0.26, r * 0.3);
      ctx.fillRect(r * 0.24, -r * 0.42, r * 0.26, r * 0.3);
      ctx.fillStyle = 'rgba(8,10,22,0.85)'; ctx.fillRect(-r * 0.12, r * 0.12, r * 0.24, r * 0.41);
      break;
    case 'portal':
      ctx.lineWidth = Math.max(1.2, r * 0.26); ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0.4, Math.PI * 1.75); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    case 'boss':
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-r * 0.28, r * 0.2, r * 0.56, r * 0.3);
      ctx.fillStyle = 'rgba(8,10,22,0.9)';
      ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-r * 0.1, r * 0.28, r * 0.06, r * 0.18); ctx.fillRect(r * 0.04, r * 0.28, r * 0.06, r * 0.18);
      break;
    case 'dungeon':
      ctx.save(); ctx.rotate(Math.PI / 4);
      ctx.lineWidth = Math.max(1.2, r * 0.2); ctx.strokeStyle = ctx.fillStyle;
      ctx.strokeRect(-r * 0.42, -r * 0.42, r * 0.84, r * 0.84);
      ctx.fillRect(-r * 0.16, -r * 0.16, r * 0.32, r * 0.32);
      ctx.restore();
      break;
    case 'sanctuary':
      ctx.fillRect(-r * 0.16, -r * 0.55, r * 0.32, r * 1.1);
      ctx.fillRect(-r * 0.55, -r * 0.16, r * 1.1, r * 0.32);
      break;
    case 'tower':
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(0, -r * 0.68); ctx.lineTo(r * 0.5, -r * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-r * 0.34, -r * 0.2, r * 0.68, r * 0.72);
      ctx.fillStyle = 'rgba(8,10,22,0.85)'; ctx.fillRect(-r * 0.1, r * 0.05, r * 0.2, r * 0.3);
      break;
    case 'board':
      ctx.fillRect(-r * 0.42, -r * 0.52, r * 0.84, r * 1.04);
      ctx.fillStyle = 'rgba(8,10,22,0.85)';
      ctx.fillRect(-r * 0.26, -r * 0.3, r * 0.52, r * 0.12);
      ctx.fillRect(-r * 0.26, -r * 0.02, r * 0.52, r * 0.12);
      ctx.fillRect(-r * 0.26, r * 0.26, r * 0.34, r * 0.12);
      break;
    case 'chest':
      ctx.fillRect(-r * 0.55, -r * 0.05, r * 1.1, r * 0.55);
      ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 0.55, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(8,10,22,0.9)';
      ctx.fillRect(-r * 0.55, -r * 0.12, r * 1.1, r * 0.14);
      ctx.fillRect(-r * 0.1, -r * 0.02, r * 0.2, r * 0.24);
      break;
    case 'exit':
      ctx.lineWidth = Math.max(1.2, r * 0.24); ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0.5, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.02, -r * 0.28); ctx.lineTo(r * 0.34, 0); ctx.lineTo(r * 0.02, r * 0.28); ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMinimapBadge(ctx, kind, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,10,22,0.86)'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.3; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = color;
  drawMinimapGlyph(ctx, kind, r * 0.82);
  ctx.restore();
}

// Plan du donjon : salle, piliers, sortie, coffre
function drawDungeonMinimap(ctx, game, p, cx, cy, rad, scale) {
  const w = game.world;
  const dc = w.dungeonCenter || { x: p.position.x, z: p.position.z };
  const toPx = (x, z) => [cx + (x - p.position.x) * scale, cy + (z - p.position.z) * scale];
  const bg = ctx.createRadialGradient(cx, cy, 6, cx, cy, rad);
  bg.addColorStop(0, '#241d38'); bg.addColorStop(1, '#0a0c18');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cx * 2, cy * 2);
  const [rx, ry] = toPx(dc.x - 23, dc.z - 23);
  const rw = 46 * scale;
  ctx.fillStyle = 'rgba(58,50,82,0.94)';
  ctx.fillRect(rx, ry, rw, rw);
  // dallage
  ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = -18; gx <= 18; gx += 6) {
    let [x0, y0] = toPx(dc.x + gx, dc.z - 23), [x1, y1] = toPx(dc.x + gx, dc.z + 23);
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    [x0, y0] = toPx(dc.x - 23, dc.z + gx); [x1, y1] = toPx(dc.x + 23, dc.z + gx);
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  // murs
  ctx.strokeStyle = '#8a80b0'; ctx.lineWidth = 3;
  ctx.strokeRect(rx, ry, rw, rw);
  ctx.strokeStyle = 'rgba(8,10,22,0.9)'; ctx.lineWidth = 1;
  ctx.strokeRect(rx - 2, ry - 2, rw + 4, rw + 4);
  // piliers
  for (const [px, pz] of [[-13, -10], [13, -10], [-13, 10], [13, 10]]) {
    const [x, y] = toPx(dc.x + px, dc.z + pz);
    ctx.fillStyle = '#6a6288'; ctx.strokeStyle = '#14101f'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // sortie et coffre du donjon
  for (const it of w.dungeonInteractables || []) {
    const [x, y] = toPx(it.x, it.z);
    if (it.type === 'dungeon_exit') drawMinimapBadge(ctx, 'exit', x, y, 7, '#7fe0ff');
    else if (it.type === 'chest' && !it.opened) drawMinimapBadge(ctx, 'chest', x, y, 6.5, '#ffd27a');
  }
}

export function drawMinimap(canvas, game) {
  const p = game.player;
  if (!p) return;
  // rendu net sur écrans haute densité
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const target = Math.round(MM_SIZE * dpr);
  if (canvas.width !== target || canvas.height !== target) { canvas.width = target; canvas.height = target; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const s = canvas.width / MM_SIZE;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  const w = MM_SIZE, h = MM_SIZE;
  const cx = w / 2, cy = h / 2, rad = w / 2 - 3;
  const time = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const world = game.world;
  const inDungeon = !!world.inDungeon;
  const regionId = inDungeon ? (world.regionId || 'aetheria') : world.getRegionId(p.position.x, p.position.z);
  const scale = inDungeon ? 2.0 : regionId === 'astral' ? 1.8 : 1.15; // px par mètre
  const toPx = (x, z) => [cx + (x - p.position.x) * scale, cy + (z - p.position.z) * scale];
  const inCircle = (dx, dy, m = 4) => dx * dx + dy * dy < (rad - m) * (rad - m);

  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();

  const drawVignette = () => {
    const vg = ctx.createRadialGradient(cx, cy, rad * 0.55, cx, cy, rad);
    vg.addColorStop(0, 'rgba(4,6,14,0)'); vg.addColorStop(1, 'rgba(4,6,14,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  };

  if (inDungeon) {
    drawDungeonMinimap(ctx, game, p, cx, cy, rad, scale);
    drawVignette();
  } else {
    // terrain réel autour du joueur (tuile en cache)
    ctx.fillStyle = '#0a0e1c'; ctx.fillRect(0, 0, w, h);
    const tx = Math.round(p.position.x / MM_TILE_SNAP) * MM_TILE_SNAP;
    const tz = Math.round(p.position.z / MM_TILE_SNAP) * MM_TILE_SNAP;
    const tile = getMinimapTile(tx, tz);
    const tileScreen = MM_TILE_M * scale;
    const [txp, typ] = toPx(tx, tz);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tile, txp - tileScreen / 2, typ - tileScreen / 2, tileScreen, tileScreen);
    // teinte de nuit
    if (world.isNight && world.isNight()) { ctx.fillStyle = 'rgba(8,14,40,0.28)'; ctx.fillRect(0, 0, w, h); }
    // anneaux de portée (25 m et 50 m)
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1;
    for (const m of [25, 50]) { ctx.beginPath(); ctx.arc(cx, cy, m * scale, 0, Math.PI * 2); ctx.stroke(); }
    drawVignette();

    // points d'intérêt
    for (const poi of POI_MARKERS) {
      const [px, py] = toPx(poi.x, poi.z);
      if (!inCircle(px - cx, py - cy, 8)) continue;
      drawMinimapBadge(ctx, poi.kind, px, py, 7.5, MM_COLORS[poi.kind] || '#ffd27a');
    }
    // objets interactifs proches : coffres, sanctuaires, tours, tableaux, donjons et antres sans POI
    for (const it of world.interactables || []) {
      if (it.disabled) continue;
      let kind = null, r = 6;
      if (it.type === 'chest') { if (it.opened) continue; kind = 'chest'; r = 5.5; }
      else if (it.type === 'sanctuary') { kind = 'sanctuary'; r = 6.5; }
      else if (it.type === 'tower') { kind = 'tower'; r = 6.5; }
      else if (it.type === 'board') { kind = 'board'; r = 5.5; }
      else if (it.type === 'dungeon') { kind = 'dungeon'; r = 7; }
      else if (it.type === 'boss_lair') { kind = 'boss'; r = 7; }
      else if (it.type === 'portal_astral') { kind = 'portal'; r = 7; }
      if (!kind) continue;
      if (POI_MARKERS.some(m => m.kind === kind && Math.hypot(m.x - it.x, m.z - it.z) < 8)) continue;
      const [px, py] = toPx(it.x, it.z);
      if (!inCircle(px - cx, py - cy, 8)) continue;
      drawMinimapBadge(ctx, kind, px, py, r, MM_COLORS[kind] || '#ffd27a');
    }
    // PNJ
    if (game.quests) {
      for (const n of game.quests.npcs) {
        const [px, py] = toPx(n.x, n.z);
        if (!inCircle(px - cx, py - cy, 6)) continue;
        ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe8a0'; ctx.strokeStyle = 'rgba(8,10,22,0.9)'; ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
      }
    }
  }

  // ennemis (monde et donjon)
  if (game.enemies) {
    for (const e of game.enemies.enemies) {
      if (!e.alive) continue;
      let [px, py] = toPx(e.position.x, e.position.z);
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
      const isBoss = !!e.bossDef || !!e.isDungeonBoss;
      if (d > rad - 8) {
        if (!isBoss || d > rad * 2.2) continue;
        px = cx + dx / d * (rad - 9); py = cy + dy / d * (rad - 9);
      }
      if (isBoss) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.beginPath(); ctx.arc(px, py, 9 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,181,69,${0.25 + pulse * 0.35})`; ctx.lineWidth = 1.6; ctx.stroke();
        drawMinimapBadge(ctx, 'boss', px, py, 7.5, '#ffb545');
      } else {
        const r = e.isSummon ? 2 : 2.7;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = e.aggro ? '#ff4a4a' : '#ff7a6a';
        ctx.strokeStyle = 'rgba(8,10,22,0.85)'; ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
        if (e.aggro) {
          ctx.beginPath(); ctx.arc(px, py, r + 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,90,90,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
    }
  }

  // marqueurs de quête (monde uniquement)
  if (!inDungeon && game.quests) {
    const clampedKeys = new Set();
    const prio = (k) => k === 'quest' ? 3 : k === 'portal' ? 2 : k === 'side' ? 1 : 0;
    const markers = game.quests.getQuestMarkers().slice().sort((a, b) => prio(a.kind) - prio(b.kind));
    for (const m of markers) {
      if (m.astral && regionId !== 'astral') continue;
      const wx = m.astral ? 1600 : m.x, wz = m.astral ? 1600 : m.z;
      let [px, py] = toPx(wx, wz);
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
      const clamped = d > rad - 12;
      // les PNJ hors de portée ne sont pas épinglés sur le bord (trop nombreux)
      if (clamped && m.kind === 'npc') continue;
      if (clamped) {
        px = cx + dx / d * (rad - 12); py = cy + dy / d * (rad - 12);
        const key = Math.round(px) + ',' + Math.round(py);
        if (clampedKeys.has(key)) continue;
        clampedKeys.add(key);
      }
      const col = m.kind === 'quest' ? '#ffd27a' : m.kind === 'npc' ? '#8fe08a' : m.kind === 'portal' ? '#b08aff' : '#7fd8ff';
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
      const ds = m.kind === 'npc' ? 3.8 : 4.6;
      ctx.save();
      ctx.translate(px, py);
      ctx.beginPath(); ctx.arc(0, 0, (m.kind === 'npc' ? 5.5 : 7) + pulse * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.globalAlpha = 0.16 + pulse * 0.12; ctx.fill(); ctx.globalAlpha = 1;
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = col; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 2;
      ctx.fillRect(-ds, -ds, ds * 2, ds * 2); ctx.strokeRect(-ds, -ds, ds * 2, ds * 2);
      ctx.restore();
      if (clamped) {
        const ang = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(cx + Math.cos(ang) * (rad - 4), cy + Math.sin(ang) * (rad - 4));
        ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-3, -3.4); ctx.lineTo(-3, 3.4); ctx.closePath();
        ctx.fillStyle = col; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.2; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  // cône de vision (direction de la caméra)
  const cam = game.camera;
  if (cam && cam.position) {
    const cdx = p.position.x - cam.position.x, cdz = p.position.z - cam.position.z;
    if (Math.hypot(cdx, cdz) > 0.05) {
      const ang = Math.atan2(cdz, cdx);
      const half = 0.66, coneR = rad * 0.66;
      const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, coneR);
      cg.addColorStop(0, 'rgba(140,210,255,0.42)'); cg.addColorStop(1, 'rgba(140,210,255,0)');
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, coneR, ang - half, ang + half); ctx.closePath();
      ctx.fillStyle = cg; ctx.fill();
    }
  }
  // anneau pulsé du joueur
  ctx.beginPath(); ctx.arc(cx, cy, 11 + Math.sin(time * 3) * 1.4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127,216,255,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  // flèche du joueur (le nord de la carte suit le monde)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.facing + Math.PI);
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.moveTo(0, -8.5); ctx.lineTo(6, 6.5); ctx.lineTo(0, 3.4); ctx.lineTo(-6, 6.5); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3a7aff'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
  ctx.restore();

  // boussole : graduations et points cardinaux
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const major = i % 6 === 0, mid = i % 3 === 0;
    const r0 = rad - (major ? 7 : mid ? 5 : 3.5), r1 = rad - 1.5;
    ctx.beginPath(); ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); ctx.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    ctx.strokeStyle = major ? 'rgba(255,224,150,0.9)' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = major ? 1.6 : 1; ctx.stroke();
  }
  ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [ch, a, col] of [['N', 0, '#ffe08a'], ['E', Math.PI / 2, '#f0f0ff'], ['S', Math.PI, '#f0f0ff'], ['O', Math.PI * 1.5, '#f0f0ff']]) {
    const rr = rad - 13;
    ctx.save(); ctx.translate(Math.sin(a) * rr, -Math.cos(a) * rr);
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(6,8,18,0.9)'; ctx.strokeText(ch, 0, 0.5);
    ctx.fillStyle = col; ctx.fillText(ch, 0, 0.5);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore(); // fin du clip circulaire

  // anneau extérieur doré + reflet
  ctx.beginPath(); ctx.arc(cx, cy, rad + 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(6,8,18,0.95)'; ctx.lineWidth = 4; ctx.stroke();
  const ring = ctx.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
  ring.addColorStop(0, '#f3d98a'); ring.addColorStop(0.45, '#b98f3e'); ring.addColorStop(1, '#6e5220');
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.strokeStyle = ring; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad - 5, -2.55, -1.35);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineCap = 'butt';
}
