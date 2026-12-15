// Arcane Realms — Progression, statistiques, arbre de compétences et maîtrises

import { getStyle } from '../combat/CombatStyles.js';
import { ELEMENTS, ELEMENT_IDS } from '../magic/Elements.js';
import { clamp, randInt } from '../core/Utils.js';

export const STAT_INFO = {
  str: { name: 'Force', desc: 'Augmente les dégâts des armes et les PV.' },
  def: { name: 'Défense', desc: 'Réduit les dégâts subis.' },
  int: { name: 'Intelligence', desc: 'Augmente les PM et la puissance magique.' },
  agi: { name: 'Agilité', desc: 'Augmente l’endurance, la vitesse et la régénération d’esquive.' },
  luck: { name: 'Chance', desc: 'Augmente les critiques et la qualité du butin.' },
  magic: { name: 'Maîtrise magique', desc: 'Augmente la puissance des sorts.' },
};

export const SKILL_TREE = [
  { id: 'force', name: 'Force brute', icon: '💪', desc: '+4 % de dégâts d’arme par rang.', max: 3 },
  { id: 'vitalite', name: 'Vitalité', icon: '❤️', desc: '+8 % de PV maximum par rang.', max: 3 },
  { id: 'arcane', name: 'Maîtrise arcanique', icon: '🔮', desc: '+8 % de puissance magique par rang.', max: 3 },
  { id: 'celerite', name: 'Célérité', icon: '💨', desc: '+4 % de vitesse de déplacement par rang, -5 % de cooldown d’esquive.', max: 3 },
  { id: 'benediction', name: 'Bénédiction', icon: '🍀', desc: '+3 % de chance critique et +8 % d’or gagné par rang.', max: 3 },
  { id: 'sagesse', name: 'Sagesse', icon: '📜', desc: '+8 % d’expérience gagnée par rang.', max: 3 },
  { id: 'regeneration', name: 'Régénération', icon: '🌿', desc: '+0.8 PV et +0.8 PM régénérés par seconde par rang.', max: 3 },
  { id: 'economie', name: 'Économie de mana', icon: '✨', desc: '-6 % de coût en mana des sorts par rang.', max: 3 },
];

export const STYLE_XP_TABLE = (lvl) => Math.round(35 * Math.pow(lvl, 1.55) + lvl * 15);
export const ELEMENT_XP_TABLE = (lvl) => Math.round(30 * Math.pow(lvl, 1.45));
export const ELEMENT_LEARN_COST = [120, 350, 800, 2000];
export const ELEMENT_TIER_REQ = [1, 2, 4, 6];

export const DEFAULT_APPEARANCE = {
  morphology: 'male', // male | female | neutral
  skin: '#e8b98a', hair: '#3a2a1a', hairstyle: 0, eyes: '#3b7dd8', outfit: 0, outfitColor: '#3a5c8a',
};

export const SKIN_COLORS = ['#f2d2b0', '#e8b98a', '#c98e62', '#9c6a44', '#6f4a30', '#d9a88a', '#8fb8a0', '#b9a8d8'];
export const HAIR_COLORS = ['#1c1a1a', '#3a2a1a', '#6b4423', '#a0703a', '#d9b36a', '#e8e2d0', '#a83a3a', '#3a4fa8', '#6a3a9a', '#e86ab0', '#4aa88a'];
export const EYE_COLORS = ['#3b7dd8', '#3aa86a', '#8a5a2a', '#c93a3a', '#9a4ad8', '#d8b03a', '#3ac8d8', '#e86aa8'];
export const OUTFIT_COLORS = ['#3a5c8a', '#6a3a3a', '#3a6a4a', '#5a4a7a', '#8a6a3a', '#2a2f3a', '#7a2a4a', '#c9b88a'];
export const OUTFIT_NAMES = ['Vagabond', 'Guerrier', 'Mage', 'Rôdeur', 'Nomade', 'Ombre', 'Royal', 'Céleste'];
export const HAIRSTYLES = ['Court', 'Long', 'Hérissé', 'Queue-de-cheval', 'Chignon'];

export function createPlayerSave(cfg) {
  const appearance = Object.assign({}, DEFAULT_APPEARANCE, cfg.appearance || {});
  return {
    name: cfg.name || 'Sans-Nom',
    appearance,
    styleId: cfg.styleId || 'longsword',
    level: 1, xp: 0, statPoints: 0, skillPoints: 0,
    alloc: { str: 0, def: 0, int: 0, agi: 0, luck: 0, magic: 0 },
    hp: 100, mp: 60, sp: 100,
    gold: 80,
    pos: { x: 8, y: 3, z: 58 },
    rot: Math.PI,
    sanctuary: { x: 20, y: 3, z: 32, region: 'aetheria' },
    playtime: 0,
    kills: 0,
  };
}

export function createProgressSave(styleId) {
  const styles = {};
  styles[styleId] = { level: 1, xp: 0 };
  const elements = {};
  for (const id of ELEMENT_IDS) elements[id] = { level: 1, xp: 0 };
  return {
    styles, elements,
    learned: { fire_1: true, arcane_1: true },
    spellSlots: ['fire_1', 'arcane_1', null, null],
    tree: {},
    discovered: ['aetheria'],
    visitedPOI: {},
    bossDefeated: [],
    dungeonsCleared: [],
    astralUnlocked: false,
    mainStage: 0,
    bountyLevel: 1,
  };
}

export function xpToNext(level) {
  return Math.round(80 + level * 55 + Math.pow(level, 1.6) * 14);
}

// Calcule toutes les statistiques dérivées du joueur
export function computeStats(game) {
  const p = game.save.player;
  const prog = game.save.progression;
  const style = getStyle(p.styleId);
  const fam = game.roll ? game.roll.getBonus() : {};
  const gear = game.inventory ? game.inventory.getTotals() : { elemBonus: {} };
  const tree = prog.tree || {};
  const styleState = (prog.styles && prog.styles[p.styleId]) || { level: 1, xp: 0 };

  const str = 8 + (p.alloc.str || 0) + (fam.str || 0) + (gear.str || 0);
  const def = 6 + (p.alloc.def || 0) + (fam.def || 0) + (gear.def || 0);
  const int = 8 + (p.alloc.int || 0) + (fam.int || 0) + (gear.int || 0);
  const agi = 8 + (p.alloc.agi || 0) + (fam.agi || 0) + (gear.agi || 0);
  const luck = 6 + (p.alloc.luck || 0) + (fam.luck || 0) + (gear.luck || 0);
  const magic = 8 + (p.alloc.magic || 0) + (fam.magic || 0) + (gear.magic || 0);

  const lvl = p.level;
  const hpMax = Math.round((100 + (lvl - 1) * 10 + str * 2 + (fam.hp || 0) + (gear.hp || 0)) * (1 + (tree.vitalite || 0) * 0.08));
  const mpMax = Math.round(60 + (lvl - 1) * 5 + int * 2.5 + magic * 1.5 + (fam.mp || 0) + (gear.mp || 0));
  const spMax = Math.round(100 + agi * 1 + (fam.sp || 0));

  const treeForce = 1 + (tree.force || 0) * 0.04;
  const atk = Math.round((9 + (gear.atk || 0)) * style.dmgMult * (1 + str * 0.012 + (styleState.level - 1) * 0.035) * (1 + (fam.dmgMult || 0) + (gear.dmgMult || 0)) * treeForce);
  const magicPower = Math.round((12 + magic * 1.6 + int * 0.8 + (gear.atk || 0) * 0.15) * (1 + (tree.arcane || 0) * 0.08));
  const defense = def + (gear.def || 0);
  const critChance = clamp(0.05 + luck * 0.003 + style.critBonus + (fam.crit || 0) + (gear.crit || 0) + (tree.benediction || 0) * 0.03, 0, 0.75);
  const critMult = 1.65 + (style.passive && style.passive.critMultBonus ? style.passive.critMultBonus : 0);
  const moveSpeed = 6.2 * (1 + agi * 0.004 + (fam.moveSpeed || 0) + (style.passive && style.passive.moveSpeed ? style.passive.moveSpeed : 0) + (tree.celerite || 0) * 0.04);
  const lifesteal = (fam.lifesteal || 0) + (gear.lifesteal || 0) + (style.passive && style.passive.lifesteal ? style.passive.lifesteal : 0);
  const hpRegen = (fam.hpRegen || 0) + (tree.regeneration || 0) * 0.8 + 0.3;
  const manaRegen = 1.5 + int * 0.05 + (fam.passive && fam.passive.key === 'mana_regen' ? 2 : 0) + (tree.regeneration || 0) * 0.8;
  const spellBonus = (style.passive && style.passive.spellBonus ? style.passive.spellBonus : 0) + (style.passive && style.passive.manaCostReduction ? 0 : 0);
  const manaCostReduction = (style.passive && style.passive.manaCostReduction ? style.passive.manaCostReduction : 0) + (tree.economie || 0) * 0.06;
  const goldMult = 1 + (tree.benediction || 0) * 0.08 + (fam.passive && fam.passive.key === 'gold' ? 0.15 : 0);
  const xpMult = 1 + (tree.sagesse || 0) * 0.08;

  const elemBonus = {};
  for (const el of ELEMENT_IDS) elemBonus[el] = 0;
  if (fam.elemBonus) for (const [el, v] of Object.entries(fam.elemBonus)) if (elemBonus[el] != null) elemBonus[el] += v;
  if (gear.elemBonus) for (const [el, v] of Object.entries(gear.elemBonus)) if (elemBonus[el] != null) elemBonus[el] += v;

  // Maîtrise des éléments : +5 % par niveau au-delà de 1
  const elemMastery = {};
  for (const el of ELEMENT_IDS) elemMastery[el] = (prog.elements && prog.elements[el] ? prog.elements[el].level : 1);

  return {
    str, def, int, agi, luck, magic, hpMax, mpMax, spMax, atk, magicPower, defense, critChance, critMult,
    moveSpeed, lifesteal, hpRegen, manaRegen, spellBonus, manaCostReduction, goldMult, xpMult, elemBonus,
    style, styleLevel: styleState.level, stylePassive: style.passive || {}, elemMastery,
    dodgeCooldown: Math.max(0.35, 0.85 - agi * 0.008 - (tree.celerite || 0) * 0.04),
    fam,
  };
}

export class Progression {
  constructor(game) { this.game = game; }

  addXP(amount, opts = {}) {
    const p = this.game.save.player;
    const stats = this.game.getStats();
    const gain = Math.round(amount * (opts.raw ? 1 : stats.xpMult));
    p.xp += gain;
    let ups = 0;
    while (p.xp >= xpToNext(p.level)) {
      p.xp -= xpToNext(p.level);
      p.level += 1;
      p.statPoints += 2;
      p.skillPoints += 1;
      ups += 1;
    }
    if (ups > 0) {
      const s2 = this.game.getStats();
      p.hp = s2.hpMax; p.mp = s2.mpMax; p.sp = s2.spMax;
      this.game.player && this.game.player.onLevelUp();
      this.game.roll.addTickets(1);
      this.game.events.emit('levelUp', { level: p.level });
      this.game.audio && this.game.audio.sfx('levelup');
      this.game.fx && this.game.player && this.game.fx.levelUp(this.game.player.position);
    }
    this.game.events.emit('xpGained', { gain });
  }

  addStyleXP(styleId, amount) {
    const styles = this.game.save.progression.styles;
    if (!styles[styleId]) styles[styleId] = { level: 1, xp: 0 };
    const s = styles[styleId];
    s.xp += amount;
    let up = false;
    while (s.level < 10 && s.xp >= STYLE_XP_TABLE(s.level)) {
      s.xp -= STYLE_XP_TABLE(s.level);
      s.level += 1;
      up = true;
      this.game.ui && this.game.ui.notify(`Maîtrise ${getStyle(styleId).name} : niveau ${s.level} !`, '#ffd27a');
      // déblocage de compétence ?
      const st = getStyle(styleId);
      const unlocked = st.skills.find(k => k.lvl === s.level);
      if (unlocked) this.game.ui && this.game.ui.notify(`Nouvelle technique : ${unlocked.name}`, '#9fe8ff');
    }
    if (up) { this.game.events.emit('statsChanged'); this.game.events.emit('styleMasteryUp', { styleId, level: s.level }); }
  }

  addElementXP(elementId, amount) {
    const els = this.game.save.progression.elements;
    if (!els[elementId]) els[elementId] = { level: 1, xp: 0 };
    const e = els[elementId];
    e.xp += amount;
    while (e.level < 10 && e.xp >= ELEMENT_XP_TABLE(e.level)) {
      e.xp -= ELEMENT_XP_TABLE(e.level);
      e.level += 1;
      this.game.ui && this.game.ui.notify(`Maîtrise ${ELEMENTS[elementId].name} : niveau ${e.level}`, ELEMENTS[elementId].css);
      this.game.events.emit('statsChanged');
    }
  }

  allocateStat(stat) {
    const p = this.game.save.player;
    if (p.statPoints <= 0 || !(stat in p.alloc)) return false;
    p.statPoints -= 1;
    p.alloc[stat] += 1;
    this.game.events.emit('statsChanged');
    this.game.events.emit('saveDirty');
    return true;
  }

  learnTree(nodeId) {
    const tree = SKILL_TREE.find(n => n.id === nodeId);
    const p = this.game.save.player;
    const prog = this.game.save.progression;
    if (!tree || p.skillPoints <= 0) return false;
    const cur = prog.tree[nodeId] || 0;
    if (cur >= tree.max) return false;
    prog.tree[nodeId] = cur + 1;
    p.skillPoints -= 1;
    this.game.events.emit('statsChanged');
    this.game.events.emit('saveDirty');
    if (this.game.audio) this.game.audio.sfx('levelup');
    return true;
  }

  // Apprentissage des sorts
  canLearnSpell(spellId) {
    const prog = this.game.save.progression;
    if (prog.learned[spellId]) return { ok: false, reason: 'Déjà appris' };
    let el = null, spell = null;
    for (const id of ELEMENT_IDS) {
      const found = ELEMENTS[id].spells.find(s => s.id === spellId);
      if (found) { el = id; spell = found; break; }
    }
    if (!spell) return { ok: false, reason: 'Sort inconnu' };
    const mastery = (prog.elements[el] && prog.elements[el].level) || 1;
    if (mastery < ELEMENT_TIER_REQ[spell.tier]) return { ok: false, reason: `Maîtrise ${ELEMENTS[el].name} niveau ${ELEMENT_TIER_REQ[spell.tier]} requise` };
    const cost = ELEMENT_LEARN_COST[spell.tier];
    if (this.game.inventory.gold < cost) return { ok: false, reason: `Il manque ${cost - this.game.inventory.gold} or` };
    return { ok: true, cost, element: el, spell };
  }
  learnSpell(spellId) {
    const chk = this.canLearnSpell(spellId);
    if (!chk.ok) { this.game.ui && this.game.ui.notify(chk.reason, 'warn'); if (this.game.audio) this.game.audio.sfx('error'); return false; }
    this.game.inventory.addGold(-chk.cost);
    this.game.save.progression.learned[spellId] = true;
    // placer automatiquement dans un emplacement libre
    const slots = this.game.save.progression.spellSlots;
    const free = slots.indexOf(null);
    if (free >= 0) slots[free] = spellId;
    this.game.events.emit('spellLearned', { spellId });
    this.game.events.emit('saveDirty');
    if (this.game.audio) this.game.audio.sfx('quest');
    return true;
  }

  setSpellSlot(index, spellId) {
    const slots = this.game.save.progression.spellSlots;
    const prog = this.game.save.progression;
    if (spellId && !prog.learned[spellId]) return false;
    // échanger si le sort est déjà sur un autre emplacement
    if (spellId) {
      const prev = slots.indexOf(spellId);
      if (prev >= 0 && prev !== index) slots[prev] = slots[index];
    }
    slots[index] = spellId || null;
    this.game.events.emit('spellsChanged');
    this.game.events.emit('saveDirty');
    return true;
  }

  changeStyle(styleId) {
    const p = this.game.save.player;
    if (!getStyle(styleId)) return false;
    if (!this.game.save.progression.styles[styleId]) this.game.save.progression.styles[styleId] = { level: 1, xp: 0 };
    p.styleId = styleId;
    this.game.events.emit('styleChanged', styleId);
    this.game.events.emit('statsChanged');
    this.game.events.emit('saveDirty');
    return true;
  }

  // Attribution des 2 points de stats automatique si le joueur ne choisit pas
  randomizeStats() {
    const keys = Object.keys(STAT_INFO);
    let n = 0;
    while (this.game.save.player.statPoints > 0 && n < 50) {
      this.allocateStat(keys[randInt(0, keys.length - 1)]);
      n++;
    }
  }
}
