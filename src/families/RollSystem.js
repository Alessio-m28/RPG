// Arcane Realms — Système de roll et de collection des familles

import { FAMILIES, RARITIES, RARITY_WEIGHTS, getFamily } from './Families.js';
import { deepClone } from '../core/Utils.js';

export const FAMILY_MAX_LEVEL = 20;
export const FAMILY_XP_TABLE = (lvl) => Math.round(60 * Math.pow(lvl, 1.35));
export const PITY_LEGENDARY = 50;
export const PITY_MYTHIC = 120;

export class RollSystem {
  constructor(game) {
    this.game = game;
    this.state = {
      current: null,        // id de famille équipée
      owned: {},            // { familyId: { level, xp } }
      tickets: 5,
      pity: 0,              // tirages depuis la dernière légendaire+
      pityMythic: 0,        // tirages depuis la dernière mythique
      history: [],          // [{ id, name, rarity, t }]
      totalRolls: 0,
      pending: null,        // dernier tirage à décider (conserver/remplacer)
    };
  }

  serialize() { return this.state; }
  load(data) {
    if (!data) return;
    this.state = Object.assign({ current: null, owned: {}, tickets: 5, pity: 0, pityMythic: 0, history: [], totalRolls: 0, pending: null }, data);
    this.state.owned = this.state.owned || {};
  }

  addTickets(n) {
    this.state.tickets = Math.max(0, this.state.tickets + n);
    this.game.events.emit('ticketsChanged');
  }

  getCurrentFamily() {
    return this.state.current ? getFamily(this.state.current) : null;
  }
  getFamilyLevel(id) {
    return this.state.owned[id] ? this.state.owned[id].level : 0;
  }
  isOwned(id) { return !!this.state.owned[id]; }

  // Tire une rareté en respectant les poids et le pity
  _rollRarity() {
    const s = this.state;
    if (s.pityMythic + 1 >= PITY_MYTHIC) return 5;
    if (s.pity + 1 >= PITY_LEGENDARY) return Math.random() < 0.9 ? 4 : 5;
    const total = RARITY_WEIGHTS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < RARITY_WEIGHTS.length; i++) {
      r -= RARITY_WEIGHTS[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  canRoll() { return this.state.tickets > 0; }

  roll() {
    const s = this.state;
    if (s.tickets <= 0) {
      if (this.game.audio) this.game.audio.sfx('error');
      return null;
    }
    s.tickets -= 1;
    const rarity = this._rollRarity();
    const pool = FAMILIES.filter(f => f.rarity === rarity);
    const family = pool[Math.floor(Math.random() * pool.length)] || FAMILIES[0];
    // Mise à jour du pity
    if (rarity >= 5) { s.pity = 0; s.pityMythic = 0; }
    else if (rarity >= 4) { s.pity = 0; s.pityMythic += 1; }
    else { s.pity += 1; s.pityMythic += 1; }
    s.totalRolls += 1;
    // Possession / doublon
    let isNew = false;
    if (!s.owned[family.id]) {
      s.owned[family.id] = { level: 1, xp: 0 };
      isNew = true;
    } else {
      // Doublon : bonus d'expérience de famille + 1 ticket
      s.owned[family.id].xp += 60 + family.rarity * 40;
      s.tickets += 1;
      this._checkFamilyLevel(family.id);
    }
    const result = {
      id: family.id, name: family.name, rarity, rarityName: RARITIES[rarity].name,
      isNew, family, duplicate: !isNew,
    };
    s.pending = result;
    s.history.unshift({ id: family.id, name: family.name, rarity, t: Date.now() });
    if (s.history.length > 60) s.history.length = 60;
    this.game.events.emit('rollResult', result);
    this.game.events.emit('ticketsChanged');
    this.game.events.emit('familyRolled', result);
    return result;
  }

  equip(id) {
    if (!this.state.owned[id]) return false;
    this.state.current = id;
    this.state.pending = null;
    this.game.events.emit('familyChanged', getFamily(id));
    this.game.events.emit('statsChanged');
    return true;
  }

  keepPending() {
    // Conserver sans équiper : la famille reste dans la collection
    if (this.state.pending) {
      this.state.pending = null;
      this.game.events.emit('pendingCleared');
    }
  }

  addFamilyXp(amount) {
    const id = this.state.current;
    if (!id || !this.state.owned[id]) return;
    const o = this.state.owned[id];
    if (o.level >= FAMILY_MAX_LEVEL) return;
    o.xp += amount;
    this._checkFamilyLevel(id);
  }
  _checkFamilyLevel(id) {
    const o = this.state.owned[id];
    if (!o) return;
    let leveled = false;
    while (o.level < FAMILY_MAX_LEVEL && o.xp >= FAMILY_XP_TABLE(o.level)) {
      o.xp -= FAMILY_XP_TABLE(o.level);
      o.level += 1;
      leveled = true;
    }
    if (leveled) {
      this.game.events.emit('familyLevelUp', { id, level: o.level });
      if (id === this.state.current) this.game.events.emit('statsChanged');
    }
  }

  // Bonus effectif de la famille équipée (mis à l'échelle par le niveau)
  getBonus() {
    const fam = this.getCurrentFamily();
    const base = {
      str: 0, def: 0, int: 0, agi: 0, luck: 0, magic: 0, hp: 0, mp: 0, sp: 0,
      dmgMult: 0, crit: 0, lifesteal: 0, moveSpeed: 0, hpRegen: 0, elemBonus: {},
    };
    if (!fam) return base;
    const lvl = this.getFamilyLevel(fam.id) || 1;
    const scale = 1 + (lvl - 1) * 0.05;
    const b = fam.bonus;
    for (const k of ['str', 'def', 'int', 'agi', 'luck', 'magic', 'hp', 'mp', 'sp']) base[k] = (b[k] || 0) * scale;
    for (const k of ['dmgMult', 'crit', 'lifesteal', 'moveSpeed', 'hpRegen']) base[k] = (b[k] || 0) * scale;
    if (b.elemBonus) for (const [el, v] of Object.entries(b.elemBonus)) base.elemBonus[el] = v * scale;
    return base;
  }

  getPassive() {
    const fam = this.getCurrentFamily();
    return fam ? fam.passive : { name: 'Aucune', desc: 'Tirez une famille pour obtenir un passif.', key: 'none' };
  }

  getStateClone() { return deepClone(this.state); }
}
