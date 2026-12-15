// Arcane Realms — Objets, équipements, raretés, ressources et fabrication

import { uid, rand, randInt, pick, clamp } from '../core/Utils.js';

export const ITEM_RARITIES = [
  { id: 0, name: 'Commun', color: '#9aa7b4', mult: 1.0, weight: 55 },
  { id: 1, name: 'Peu commun', color: '#5fd38d', mult: 1.15, weight: 25 },
  { id: 2, name: 'Rare', color: '#58a6ff', mult: 1.35, weight: 12 },
  { id: 3, name: 'Épique', color: '#b06bff', mult: 1.6, weight: 6 },
  { id: 4, name: 'Légendaire', color: '#ffb545', mult: 1.98, weight: 1.8 },
  { id: 5, name: 'Mythique', color: '#ff4d6d', mult: 2.45, weight: 0.2 },
];

export const EQUIP_SLOTS = [
  { id: 'weapon', name: 'Arme', icon: '⚔️' },
  { id: 'helmet', name: 'Casque', icon: '⛑️' },
  { id: 'armor', name: 'Armure', icon: '🛡️' },
  { id: 'gloves', name: 'Gants', icon: '🧤' },
  { id: 'boots', name: 'Bottes', icon: '🥾' },
  { id: 'necklace', name: 'Collier', icon: '📿' },
  { id: 'ring1', name: 'Anneau 1', icon: '💍' },
  { id: 'ring2', name: 'Anneau 2', icon: '💍' },
  { id: 'grimoire', name: 'Grimoire', icon: '📖' },
];

export const RESOURCES = {
  herbe: { id: 'herbe', name: 'Herbe médicinale', color: '#5fd38d', colorHex: 0x5fd38d },
  fer: { id: 'fer', name: 'Minerai de fer', color: '#aab4c0', colorHex: 0xaab4c0 },
  bois: { id: 'bois', name: 'Bois ancien', color: '#b0824a', colorHex: 0xb0824a },
  cristal: { id: 'cristal', name: 'Cristal arcanique', color: '#8ab4ff', colorHex: 0x8ab4ff },
  glace: { id: 'glace', name: 'Éclat de glace', color: '#bfefff', colorHex: 0xbfefff },
  or_sable: { id: 'or_sable', name: 'Or des sables', color: '#ffd27a', colorHex: 0xffd27a },
  os: { id: 'os', name: 'Os ancien', color: '#ddd6c2', colorHex: 0xddd6c2 },
  coquillage: { id: 'coquillage', name: 'Coquillage nacré', color: '#ffc0d0', colorHex: 0xffc0d0 },
  poisson: { id: 'poisson', name: 'Poisson luisant', color: '#7fe0ff', colorHex: 0x7fe0ff },
  essence: { id: 'essence', name: 'Essence astrale', color: '#c8b8ff', colorHex: 0xc8b8ff },
};

export const RESOURCE_IDS = Object.keys(RESOURCES);

const RARITY_PREFIX = [
  '',
  ['Solide', 'Affûté', 'Renforcé', 'Poli'],
  ['Runique', 'Ancien', 'Sylvain', 'Tempétueux', 'Solaire'],
  ['Draconique', 'Éthéré', 'Sanglant', 'Céleste', 'Abyssal'],
  ['Légendaire', 'Titanesque', 'Éternel', 'Divin', 'Cataclysmique'],
  ['Primordial', 'Astral', 'Voidique', 'Créateur'],
];

const SLOT_DATA = {
  weapon: {
    names: ['Épée', 'Lame', 'Hache', 'Marteau', 'Lance', 'Dague', 'Faux', 'Bâton', 'Arbalète', 'Rapière'],
    statLine: (lvl, mult, r) => {
      const s = { atk: Math.round((7 + lvl * 1.85) * mult) };
      const extra = pick(['str', 'int', 'agi']);
      s[extra] = Math.max(1, Math.round((1 + lvl * 0.18) * mult));
      if (r > 0.45) s.crit = +(0.01 + lvl * 0.0012).toFixed(3);
      return s;
    },
  },
  helmet: {
    names: ['Heaume', 'Casque', 'Capuche', 'Diadème', 'Couronne'],
    statLine: (lvl, mult, r) => ({ def: Math.round((2 + lvl * 0.55) * mult), hp: Math.round((8 + lvl * 2.4) * mult), ...(r > 0.5 ? { mp: Math.round((4 + lvl * 1.2) * mult) } : {}) }),
  },
  armor: {
    names: ['Armure', 'Cotte de mailles', 'Robe arcanique', 'Plastron', 'Haubergeon'],
    statLine: (lvl, mult, r) => ({ def: Math.round((4 + lvl * 0.9) * mult), hp: Math.round((14 + lvl * 3.6) * mult), ...(r > 0.6 ? { str: Math.max(1, Math.round(lvl * 0.08 * mult)) } : {}) }),
  },
  gloves: {
    names: ['Gantelets', 'Gants', 'Brassards', 'Mitaines'],
    statLine: (lvl, mult, r) => ({ def: Math.round((1 + lvl * 0.35) * mult), str: Math.max(1, Math.round((1 + lvl * 0.16) * mult)), ...(r > 0.5 ? { agi: 1 } : {}) }),
  },
  boots: {
    names: ['Bottes', 'Sandales', 'Jambières', 'Cuissardes'],
    statLine: (lvl, mult, r) => ({ def: Math.round((1 + lvl * 0.3) * mult), agi: Math.max(1, Math.round((1 + lvl * 0.2) * mult)) }),
  },
  necklace: {
    names: ['Amulette', 'Collier', 'Talisman', 'Pendentif'],
    statLine: (lvl, mult, r) => ({ magic: Math.max(1, Math.round((1 + lvl * 0.3) * mult)), mp: Math.round((10 + lvl * 2.2) * mult), ...(r > 0.5 ? { luck: Math.max(1, Math.round(lvl * 0.1)) } : {}) }),
  },
  ring: {
    names: ['Anneau', 'Bague', 'Sceau', 'Alliance'],
    statLine: (lvl, mult, r) => ({ crit: +(0.01 + lvl * 0.0012 * mult).toFixed(3), luck: Math.max(1, Math.round((1 + lvl * 0.2) * mult)), ...(r > 0.4 ? { hp: Math.round((5 + lvl * 1.2) * mult) } : {}) }),
  },
  grimoire: {
    names: ['Grimoire', 'Codex', 'Tome', 'Légende'],
    statLine: (lvl, mult, r) => ({ magic: Math.max(1, Math.round((2 + lvl * 0.45) * mult)), mp: Math.round((12 + lvl * 2.5) * mult), int: Math.max(1, Math.round((1 + lvl * 0.15) * mult)) }),
  },
};

export const EQUIP_SLOT_IDS = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'necklace', 'ring', 'grimoire'];

export const CONSUMABLES = {
  potion_hp: { id: 'potion_hp', name: 'Potion de soin', icon: '🧪', desc: 'Rend 45 % des PV maximum.', price: 40, effect: 'heal', value: 0.45 },
  potion_mp: { id: 'potion_mp', name: 'Potion de mana', icon: '🔮', desc: 'Rend 50 % des PM maximum.', price: 45, effect: 'mana', value: 0.5 },
  elixir: { id: 'elixir', name: 'Élixir de vie', icon: '⚗️', desc: 'Rend tous les PV et PM.', price: 180, effect: 'elixir', value: 1 },
  parchemin: { id: 'parchemin', name: "Parchemin d'expérience", icon: '📜', desc: 'Accorde 150 points d’expérience.', price: 160, effect: 'xp', value: 150 },
};

export const RECIPES = [
  { id: 'potion_hp', name: 'Potion de soin', icon: '🧪', desc: '2 herbes médicinales + 10 or', cost: { herbe: 2 }, gold: 10, output: { type: 'consumable', id: 'potion_hp', count: 1 } },
  { id: 'potion_mp', name: 'Potion de mana', icon: '🔮', desc: '1 herbe + 1 cristal + 15 or', cost: { herbe: 1, cristal: 1 }, gold: 15, output: { type: 'consumable', id: 'potion_mp', count: 1 } },
  { id: 'elixir', name: 'Élixir de vie', icon: '⚗️', desc: '3 herbes + 2 cristaux + 1 essence + 80 or', cost: { herbe: 3, cristal: 2, essence: 1 }, gold: 80, output: { type: 'consumable', id: 'elixir', count: 1 } },
  { id: 'equip', name: 'Forger un équipement', icon: '⚒️', desc: '3 fer + 3 bois + 60 or — équipement aléatoire de votre niveau', cost: { fer: 3, bois: 3 }, gold: 60, output: { type: 'equipment' } },
];

const RARITY_WEIGHTS_LOOT = [55, 25, 12, 6, 1.8, 0.2];

export function rollRarity(boost = 0, weights = RARITY_WEIGHTS_LOOT) {
  const w = weights.map((x, i) => (i >= 2 ? x * (1 + boost) : x));
  let total = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return 0;
}

export function generateEquipment(level = 1, opts = {}) {
  level = Math.max(1, Math.round(level));
  const slotType = opts.slotType || pick(EQUIP_SLOT_IDS);
  const data = SLOT_DATA[slotType];
  const rarity = opts.rarity != null ? opts.rarity : rollRarity(opts.rarityBoost || 0);
  const rm = ITEM_RARITIES[rarity];
  const stats = data.statLine(level, rm.mult, rarity / 5 + Math.random() * 0.25);
  // bonus élémentaire rare
  if (rarity >= 2 && Math.random() < 0.35) {
    const el = pick(['fire', 'ice', 'lightning', 'nature', 'dark', 'light', 'arcane', 'wind', 'earth', 'water']);
    stats.elemBonus = { [el]: +(0.04 + rarity * 0.025).toFixed(3) };
  }
  const baseName = pick(data.names);
  const prefix = rarity > 0 ? pick(RARITY_PREFIX[rarity]) + ' ' : '';
  const name = `${prefix}${baseName}${rarity >= 4 ? ' ' + pick(['des Anciens', 'du Néant', 'Étoilé', 'du Roi', 'de l’Aube']) : ''}`;
  const value = Math.round((25 + level * 14) * rm.mult);
  return {
    id: uid(), kind: 'equip', baseId: slotType, slot: slotType, name, icon: slotIcon(slotType),
    rarity, level, stats, upgrade: 0, enchant: null, value, count: 1,
    desc: `${rm.name} • Niveau ${level}`,
  };
}

export function slotIcon(slot) {
  if (slot === 'ring') return '💍';
  const s = EQUIP_SLOTS.find(e => e.id === slot);
  return s ? s.icon : '✨';
}

export function createConsumable(id, count = 1) {
  const c = CONSUMABLES[id] || CONSUMABLES.potion_hp;
  return { id: uid(), kind: 'consumable', baseId: c.id, name: c.name, icon: c.icon, rarity: 0, value: c.price, count, desc: c.desc };
}

export function getItemStats(item) {
  // Stats effectives avec amélioration et enchantement
  const out = {};
  if (!item || !item.stats) return out;
  const mult = 1 + (item.upgrade || 0) * 0.08;
  for (const [k, v] of Object.entries(item.stats)) {
    if (k === 'elemBonus') continue;
    out[k] = typeof v === 'number' ? (k === 'crit' ? +(v * (1 + (item.upgrade || 0) * 0.04)).toFixed(4) : Math.round(v * mult)) : v;
  }
  if (item.stats.elemBonus) {
    out.elemBonus = {};
    for (const [el, v] of Object.entries(item.stats.elemBonus)) out.elemBonus[el] = (out.elemBonus[el] || 0) + v;
  }
  if (item.enchant) {
    out.elemBonus = out.elemBonus || {};
    out.elemBonus[item.enchant.element] = (out.elemBonus[item.enchant.element] || 0) + item.enchant.value;
    out.magic = (out.magic || 0) + 2;
  }
  return out;
}

export function itemStatText(item) {
  if (!item) return '';
  if (item.kind === 'consumable') return item.desc || '';
  const s = getItemStats(item);
  const names = { atk: 'Attaque', def: 'Défense', hp: 'PV', mp: 'PM', str: 'Force', int: 'Intelligence', agi: 'Agilité', luck: 'Chance', magic: 'Maîtrise magique', crit: 'Critique', dmgMult: 'Dégâts' };
  const parts = [];
  for (const [k, v] of Object.entries(s)) {
    if (k === 'elemBonus') {
      for (const [el, val] of Object.entries(v)) parts.push(`+${Math.round(val * 100)} % ${ELEMENT_NAMES[el] || el}`);
      continue;
    }
    if (k === 'crit') parts.push(`+${(v * 100).toFixed(1)} % critique`);
    else if (k === 'dmgMult') parts.push(`+${Math.round(v * 100)} % dégâts`);
    else parts.push(`+${v} ${names[k] || k}`);
  }
  return parts.join(' • ');
}

const ELEMENT_NAMES = { fire: 'Feu', water: 'Eau', ice: 'Glace', lightning: 'Foudre', wind: 'Vent', earth: 'Terre', light: 'Lumière', dark: 'Ténèbres', nature: 'Nature', blood: 'Sang', arcane: 'Arcane', gravity: 'Gravité' };

export const ENCHANT_ELEMENTS = ['fire', 'water', 'ice', 'lightning', 'wind', 'earth', 'light', 'dark', 'nature', 'blood', 'arcane', 'gravity'];

export const ENCHANT_COSTS = { cristal: 1, essence: 1 };

// Butin d'ennemi / coffre
export function rollLoot(level, opts = {}) {
  const out = { gold: opts.gold ?? randInt(Math.round(4 + level * 1.2), Math.round(10 + level * 2.6)), items: [], resources: {} };
  const dropChance = (opts.dropChance ?? 0.35) + (opts.dropBoost || 0);
  const rolls = opts.rolls || 1;
  for (let i = 0; i < rolls; i++) {
    if (Math.random() < dropChance) {
      out.items.push(generateEquipment(level, { rarityBoost: opts.rarityBoost || 0 }));
    }
  }
  if (opts.resources && Math.random() < (opts.resourceChance ?? 0.35)) {
    const r = pick(opts.resources);
    out.resources[r] = (out.resources[r] || 0) + randInt(1, 2);
  }
  if (Math.random() < (opts.potionChance ?? 0.12)) out.items.push(createConsumable(pick(['potion_hp', 'potion_hp', 'potion_mp'])));
  return out;
}

export function sellValue(item) {
  return Math.max(1, Math.round((item.value || 10) * 0.5));
}
