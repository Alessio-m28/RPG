// Arcane Realms — Gestion de l'inventaire, de l'équipement et des ressources

import { createConsumable, getItemStats, ITEM_RARITIES, CONSUMABLES, RECIPES, generateEquipment, EQUIP_SLOTS } from './Items.js';

export class Inventory {
  constructor(game) {
    this.game = game;
    this.items = [];
    this.equipment = { weapon: null, helmet: null, armor: null, gloves: null, boots: null, necklace: null, ring1: null, ring2: null, grimoire: null };
    this.resources = {};
    this.gold = 80;
    this.maxItems = 80;
  }

  serialize() {
    return { items: this.items, equipment: this.equipment, resources: this.resources, gold: this.gold };
  }
  load(data) {
    if (!data) return;
    this.items = data.items || [];
    this.equipment = Object.assign({ weapon: null, helmet: null, armor: null, gloves: null, boots: null, necklace: null, ring1: null, ring2: null, grimoire: null }, data.equipment || {});
    this.resources = data.resources || {};
    this.gold = data.gold || 0;
  }

  addGold(n) {
    this.gold = Math.max(0, this.gold + Math.round(n));
    this.game.events.emit('goldChanged', this.gold);
  }

  addResource(id, count = 1) {
    if (!id || count <= 0) return;
    this.resources[id] = (this.resources[id] || 0) + count;
    this.game.events.emit('resourceGained', { id, count });
    this.game.events.emit('inventoryChanged');
  }
  removeResource(id, count = 1) {
    if ((this.resources[id] || 0) < count) return false;
    this.resources[id] -= count;
    if (this.resources[id] <= 0) delete this.resources[id];
    this.game.events.emit('inventoryChanged');
    return true;
  }
  countResource(id) { return this.resources[id] || 0; }

  addItem(item, opts = {}) {
    if (!item) return false;
    if (item.kind === 'consumable') {
      const existing = this.items.find(i => i.kind === 'consumable' && i.baseId === item.baseId);
      if (existing) {
        existing.count += item.count || 1;
        this.game.events.emit('inventoryChanged');
        if (!opts.silent) this.game.events.emit('itemGained', { item: existing });
        return true;
      }
    }
    if (this.items.length >= this.maxItems) {
      this.game.ui && this.game.ui.notify('Inventaire plein !', 'warn');
      return false;
    }
    this.items.push(item);
    this.game.events.emit('inventoryChanged');
    if (!opts.silent) this.game.events.emit('itemGained', { item });
    return true;
  }

  removeItem(uid) {
    const idx = this.items.findIndex(i => i.id === uid);
    if (idx < 0) return null;
    const [it] = this.items.splice(idx, 1);
    this.game.events.emit('inventoryChanged');
    return it;
  }

  equip(uid) {
    const item = this.items.find(i => i.id === uid);
    if (!item || item.kind !== 'equip') return false;
    let slot = item.slot;
    if (slot === 'ring') {
      if (!this.equipment.ring1) slot = 'ring1';
      else if (!this.equipment.ring2) slot = 'ring2';
      else slot = 'ring1';
    }
    const prev = this.equipment[slot];
    // retirer l'objet de l'inventaire
    this.items = this.items.filter(i => i.id !== uid);
    if (prev) this.items.push(prev);
    this.equipment[slot] = item;
    this.game.events.emit('inventoryChanged');
    this.game.events.emit('equipmentChanged');
    if (this.game.audio) this.game.audio.sfx('pickup');
    return true;
  }

  unequip(slot) {
    const it = this.equipment[slot];
    if (!it) return false;
    if (this.items.length >= this.maxItems) { this.game.ui && this.game.ui.notify('Inventaire plein !', 'warn'); return false; }
    this.equipment[slot] = null;
    this.items.push(it);
    this.game.events.emit('inventoryChanged');
    this.game.events.emit('equipmentChanged');
    return true;
  }

  useConsumable(uid) {
    const item = this.items.find(i => i.id === uid);
    if (!item || item.kind !== 'consumable') return false;
    const def = CONSUMABLES[item.baseId];
    if (!def) return false;
    const player = this.game.player;
    const stats = this.game.getStats();
    let used = false;
    if (def.effect === 'heal') {
      if (player.hp < stats.hpMax) { this.game.healPlayer(stats.hpMax * def.value); used = true; }
    } else if (def.effect === 'mana') {
      if (player.mp < stats.mpMax) { this.game.restoreMana(stats.mpMax * def.value); used = true; }
    } else if (def.effect === 'elixir') {
      this.game.healPlayer(stats.hpMax); this.game.restoreMana(stats.mpMax); used = true;
    } else if (def.effect === 'xp') {
      this.game.progression.addXP(def.value); used = true;
    }
    if (!used) { this.game.ui && this.game.ui.notify('Rien à restaurer.', 'warn'); return false; }
    item.count -= 1;
    if (item.count <= 0) this.items = this.items.filter(i => i.id !== uid);
    if (this.game.audio) this.game.audio.sfx(def.effect === 'xp' ? 'quest' : 'heal');
    this.game.fx.burst(player.position.clone().add({ x: 0, y: 1.2, z: 0 }), def.effect === 'mana' ? 0x6ac8ff : 0x7dffb0, { count: 18, speed: 3, life: 0.7 });
    this.game.events.emit('inventoryChanged');
    return true;
  }

  addConsumable(id, count = 1, opts = {}) {
    const c = createConsumable(id, count);
    return this.addItem(c, opts);
  }

  sell(uid) {
    const idx = this.items.findIndex(i => i.id === uid);
    if (idx < 0) return false;
    const item = this.items[idx];
    const value = Math.max(1, Math.round((item.value || 10) * 0.5));
    this.removeItem(uid);
    this.addGold(value);
    this.game.events.emit('itemSold', { item, value });
    return true;
  }

  // Amélioration d'arme/équipement : coût fer + or
  upgradeCost(item) {
    const lvl = item.upgrade || 0;
    return { fer: 1 + lvl, gold: 40 + lvl * 45 };
  }
  canUpgrade(item) {
    if (!item || item.kind !== 'equip') return false;
    if ((item.upgrade || 0) >= 10) return false;
    const c = this.upgradeCost(item);
    return this.countResource('fer') >= c.fer && this.gold >= c.gold;
  }
  upgradeItem(item) {
    if (!this.canUpgrade(item)) return false;
    const c = this.upgradeCost(item);
    this.removeResource('fer', c.fer);
    this.addGold(-c.gold);
    item.upgrade = (item.upgrade || 0) + 1;
    item.value = Math.round(item.value * 1.15);
    this.game.events.emit('inventoryChanged');
    this.game.events.emit('equipmentChanged');
    if (this.game.audio) this.game.audio.sfx('levelup');
    return true;
  }

  canEnchant(item) {
    return item && item.kind === 'equip' && !item.enchant && this.countResource('cristal') >= 1 && this.countResource('essence') >= 1;
  }
  enchantItem(item, element) {
    if (!this.canEnchant(item)) return false;
    this.removeResource('cristal', 1);
    this.removeResource('essence', 1);
    item.enchant = { element, value: 0.18 + (item.rarity || 0) * 0.02 };
    item.name = item.name + ' enchanté';
    this.game.events.emit('inventoryChanged');
    this.game.events.emit('equipmentChanged');
    if (this.game.audio) this.game.audio.sfx('cast');
    return true;
  }

  craft(recipeId) {
    const recipe = RECIPES.find(r => r.id === recipeId);
    if (!recipe) return false;
    for (const [res, n] of Object.entries(recipe.cost)) if (this.countResource(res) < n) return false;
    if (this.gold < recipe.gold) return false;
    for (const [res, n] of Object.entries(recipe.cost)) this.removeResource(res, n);
    this.addGold(-recipe.gold);
    if (recipe.output.type === 'consumable') {
      this.addConsumable(recipe.output.id, recipe.output.count || 1);
    } else {
      const lvl = this.game.save.player.level;
      const it = generateEquipment(lvl, { rarityBoost: 0.2 });
      this.addItem(it);
      this.game.ui && this.game.ui.notify(`Forgé : ${it.name}`, ITEM_RARITIES[it.rarity].color);
    }
    this.game.events.emit('crafted', { recipe: recipe.id });
    if (this.game.audio) this.game.audio.sfx('levelup');
    return true;
  }

  // Totaux des statistiques d'équipement
  getTotals() {
    const total = { atk: 0, def: 0, hp: 0, mp: 0, str: 0, int: 0, agi: 0, luck: 0, magic: 0, crit: 0, dmgMult: 0, lifesteal: 0, elemBonus: {} };
    for (const slot of Object.keys(this.equipment)) {
      const it = this.equipment[slot];
      if (!it) continue;
      const s = getItemStats(it);
      for (const [k, v] of Object.entries(s)) {
        if (k === 'elemBonus') {
          for (const [el, val] of Object.entries(v)) total.elemBonus[el] = (total.elemBonus[el] || 0) + val;
        } else if (typeof v === 'number') {
          total[k] = (total[k] || 0) + v;
        }
      }
    }
    return total;
  }

  getEquipped(slot) { return this.equipment[slot]; }
  findEquipSlotFor(item) {
    if (item.slot === 'ring') return !this.equipment.ring1 ? 'ring1' : !this.equipment.ring2 ? 'ring2' : 'ring1';
    return item.slot;
  }
}

export { EQUIP_SLOTS };
