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
export function drawMinimap(canvas, game) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext('2d');
  const p = game.player;
  if (!p) return;
  const cx = w / 2, cy = h / 2, rad = w / 2 - 3;
  const regionId = game.world.getRegionId(p.position.x, p.position.z);
  const reg = REGIONS[regionId] || REGIONS.aetheria;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();
  // fond
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
  g.addColorStop(0, reg.mapColor); g.addColorStop(1, '#0a0e1c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
  for (const r of [rad * 0.35, rad * 0.7]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx, cy - rad); ctx.lineTo(cx, cy + rad); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); ctx.stroke();
  ctx.globalAlpha = 1;
  const scale = regionId === 'astral' ? 3.2 : 1.15; // px par mètre
  const toPx = (x, z) => [cx + (x - p.position.x) * scale, cy + (z - p.position.z) * scale];
  const inCircle = (dx, dy) => dx * dx + dy * dy < (rad - 4) * (rad - 4);
  // POI proches
  for (const poi of POI_MARKERS) {
    const [px, py] = toPx(poi.x, poi.z);
    if (!inCircle(px - cx, py - cy)) continue;
    const st = POI_STYLE[poi.kind] || POI_STYLE.village;
    ctx.fillStyle = st.color;
    ctx.font = '11px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    ctx.fillText(st.glyph, px, py);
    ctx.shadowBlur = 0;
  }
  // PNJ
  if (game.quests) {
    for (const n of game.quests.npcs) {
      const [px, py] = toPx(n.x, n.z);
      if (!inCircle(px - cx, py - cy)) continue;
      ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#ffe8a0'; ctx.fill();
    }
  }
  // ennemis
  if (game.enemies) {
    for (const e of game.enemies.enemies) {
      if (!e.alive) continue;
      const [px, py] = toPx(e.position.x, e.position.z);
      if (!inCircle(px - cx, py - cy)) continue;
      ctx.beginPath(); ctx.arc(px, py, e.bossDef ? 4.5 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = e.bossDef ? '#ffb545' : '#ff5a5a'; ctx.fill();
    }
  }
  // marqueurs de quête
  if (game.quests) {
    for (const m of game.quests.getQuestMarkers()) {
      if (m.astral && regionId !== 'astral') continue;
      const wx = m.astral ? 1600 : m.x, wz = m.astral ? 1600 : m.z;
      let [px, py] = toPx(wx, wz);
      const dx = px - cx, dy = py - cy;
      const d = Math.hypot(dx, dy);
      if (d > rad - 10) { px = cx + dx / d * (rad - 10); py = cy + dy / d * (rad - 10); }
      ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = m.kind === 'quest' ? '#ffd27a' : m.kind === 'npc' ? '#8fe08a' : '#7fd8ff';
      ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 2;
      ctx.fillRect(-4.5, -4.5, 9, 9); ctx.strokeRect(-4.5, -4.5, 9, 9);
      ctx.restore();
    }
  }
  // joueur (flèche au centre — le nord de la carte suit le monde)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.facing + Math.PI);
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3a7aff'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // anneau
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(216,180,90,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(10,12,24,0.9)'; ctx.lineWidth = 2; ctx.stroke();
}
