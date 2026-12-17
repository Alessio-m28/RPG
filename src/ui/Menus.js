// Arcane Realms — Menus : inventaire, équipements, personnage, compétences, magie, famille, roll, quêtes, carte, paramètres, sauvegarde

import {
  ITEM_RARITIES, EQUIP_SLOTS, RESOURCES, CONSUMABLES, RECIPES, itemStatText, getItemStats, ENCHANT_ELEMENTS, ENCHANT_COSTS,
} from '../inventory/Items.js';
import { STYLES, STYLE_IDS } from '../combat/CombatStyles.js';
import { ELEMENTS, ELEMENT_IDS } from '../magic/Elements.js';
import { FAMILIES, RARITIES, getFamily } from '../families/Families.js';
import { FAMILY_XP_TABLE, FAMILY_MAX_LEVEL, PITY_LEGENDARY, PITY_MYTHIC } from '../families/RollSystem.js';
import {
  STAT_INFO, SKILL_TREE, STYLE_XP_TABLE, ELEMENT_XP_TABLE, ELEMENT_LEARN_COST, ELEMENT_TIER_REQ, xpToNext,
} from '../systems/Progression.js';
import { QUESTS } from '../quests/QuestsData.js';
import { NPCS } from '../quests/QuestsData.js';
import { REGIONS } from '../world/Regions.js';
import { drawWorldMap } from './MapView.js';
import { BINDING_LABELS, DEFAULT_BINDINGS } from '../core/Input.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hexCss = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');
const TIER_NAMES = ['Basique', 'Avancé', 'Supérieur', 'Ultime'];

const TABS = [
  { id: 'inventory', glyph: '🎒', label: 'Inventaire' },
  { id: 'equipment', glyph: '🛡️', label: 'Équipements' },
  { id: 'character', glyph: '🧝', label: 'Personnage' },
  { id: 'skills', glyph: '⚔️', label: 'Compétences' },
  { id: 'magic', glyph: '🔮', label: 'Magie' },
  { id: 'family', glyph: '🐉', label: 'Famille' },
  { id: 'roll', glyph: '🎲', label: 'Roll' },
  { id: 'quests', glyph: '📜', label: 'Quêtes' },
  { id: 'map', glyph: '🗺️', label: 'Carte' },
  { id: 'settings', glyph: '⚙️', label: 'Paramètres' },
  { id: 'save', glyph: '💾', label: 'Sauvegarde' },
];

function famBonusText(b) {
  if (!b) return '';
  const names = { str: 'Force', def: 'Défense', int: 'Intelligence', agi: 'Agilité', luck: 'Chance', magic: 'Maîtrise magique', hp: 'PV', mp: 'PM', sp: 'Endurance' };
  const parts = [];
  for (const k of ['str', 'def', 'int', 'agi', 'luck', 'magic', 'hp', 'mp', 'sp']) if (b[k]) parts.push(`+${Math.round(b[k])} ${names[k]}`);
  if (b.dmgMult) parts.push(`+${Math.round(b.dmgMult * 100)} % dégâts`);
  if (b.crit) parts.push(`+${Math.round(b.crit * 100)} % critique`);
  if (b.lifesteal) parts.push(`+${Math.round(b.lifesteal * 100)} % vol de vie`);
  if (b.moveSpeed) parts.push(`+${Math.round(b.moveSpeed * 100)} % vitesse`);
  if (b.hpRegen) parts.push(`+${b.hpRegen} PV/s`);
  if (b.elemBonus) for (const [el, v] of Object.entries(b.elemBonus)) parts.push(`+${Math.round(v * 100)} % ${ELEMENTS[el] ? ELEMENTS[el].name : el}`);
  return parts.join(' • ');
}

export class Menus {
  constructor(ui, game) {
    this.ui = ui;
    this.game = game;
    this.root = document.getElementById('menu-root');
    this.tab = 'inventory';
    this._selectedUid = null;
    this._enchantElem = 'fire';
    this._rollAnim = null;
    this._rollTimer = null;
    this._confirmKey = null;
    this._confirmUntil = 0;
    this._built = false;
    this._build();
  }

  _build() {
    if (!this.root) return;
    this.root.innerHTML = `
      <div class="menu-backdrop"></div>
      <div class="menu-window">
        <aside class="menu-rail"></aside>
        <main class="menu-main">
          <header class="menu-header">
            <div class="menu-title"></div>
            <div class="menu-topinfo"></div>
            <button class="menu-close" title="Fermer (Échap)">✕</button>
          </header>
          <div class="menu-content"></div>
        </main>
      </div>
    `;
    this.windowEl = this.root.querySelector('.menu-window');
    this.railEl = this.root.querySelector('.menu-rail');
    this.titleEl = this.root.querySelector('.menu-title');
    this.topInfoEl = this.root.querySelector('.menu-topinfo');
    this.contentEl = this.root.querySelector('.menu-content');
    this.root.querySelector('.menu-backdrop').onclick = () => this.close();
    this.root.querySelector('.menu-close').onclick = () => { this.game.audio.sfx('close'); this.close(); };
    this._built = true;
  }

  isOpen() { return this.root && !this.root.classList.contains('hidden'); }

  open(tab) {
    if (!this._built) return;
    if (this.isOpen()) { if (tab) this.setTab(tab); return; }
    if (tab) this.tab = tab;
    this.root.classList.remove('hidden');
    this._renderRail();
    this.render();
    this.game.audio.sfx('open');
    if (this.ui.onModalChanged) this.ui.onModalChanged(true);
  }

  close() {
    if (!this.isOpen()) return;
    this.root.classList.add('hidden');
    this._clearRollAnim();
    this._confirmKey = null;
    if (this.ui.onModalChanged) this.ui.onModalChanged(false);
  }

  setTab(tab) {
    this.tab = tab;
    this._confirmKey = null;
    this._renderRail();
    this.render();
    this.game.audio.sfx('ui');
  }

  _renderRail() {
    const g = this.game;
    this.railEl.innerHTML = '';
    for (const t of TABS) {
      const b = document.createElement('button');
      b.className = 'rail-btn' + (t.id === this.tab ? ' active' : '');
      b.innerHTML = `<span class="rail-glyph">${t.glyph}</span><span class="rail-label">${t.label}</span>${t.id === 'roll' && g.roll.state.tickets > 0 ? `<span class="rail-badge">${g.roll.state.tickets}</span>` : ''}${t.id === 'character' && (g.save.player.statPoints > 0 || g.save.player.skillPoints > 0) ? '<span class="rail-dot"></span>' : ''}`;
      b.onclick = () => { if (t.id === this.tab) return; this.setTab(t.id); };
      this.railEl.appendChild(b);
    }
  }

  render() {
    if (!this.isOpen()) return;
    const g = this.game;
    const tab = TABS.find(t => t.id === this.tab) || TABS[0];
    this.titleEl.textContent = tab.label;
    this.topInfoEl.innerHTML = `<span class="ti-name">${esc(g.save.player.name)}</span><span class="ti-lv">Niv. ${g.save.player.level}</span><span class="ti-gold">🪙 ${g.inventory.gold}</span><span class="ti-tickets">🎟 ${g.roll.state.tickets}</span>`;
    this._renderRail();
    this.contentEl.scrollTop = 0;
    const fn = {
      inventory: '_renderInventory', equipment: '_renderEquipment', character: '_renderCharacter', skills: '_renderSkills',
      magic: '_renderMagic', family: '_renderFamily', roll: '_renderRoll', quests: '_renderQuests', map: '_renderMap',
      settings: '_renderSettings', save: '_renderSave',
    }[this.tab];
    if (fn) this[fn]();
  }

  _needConfirm(key) {
    const now = performance.now();
    if (this._confirmKey === key && now < this._confirmUntil) { this._confirmKey = null; return true; }
    this._confirmKey = key;
    this._confirmUntil = now + 3500;
    this.render();
    return false;
  }

  // ============================================================ INVENTAIRE
  _itemCard(it, active) {
    return `<button class="item-card r${it.rarity || 0} ${active ? 'active' : ''}" data-item="${it.id}" title="${esc(it.name)}">
      <span class="item-icon">${it.icon || '✨'}</span>
      <span class="item-name">${esc(it.name)}</span>
      ${it.kind === 'consumable' && it.count > 1 ? `<span class="item-count">×${it.count}</span>` : ''}
      ${it.upgrade ? `<span class="item-up">+${it.upgrade}</span>` : ''}
    </button>`;
  }

  _itemDetailHtml(it, where) {
    if (!it) return '<div class="empty-hint">Sélectionnez un objet pour voir ses détails.</div>';
    const g = this.game, inv = g.inventory;
    const r = ITEM_RARITIES[it.rarity || 0];
    if (it.kind === 'consumable') {
      return `
        <div class="detail-head"><span class="detail-icon">${it.icon || '🧪'}</span><div><div class="detail-name" style="color:${r.color}">${esc(it.name)}</div><div class="detail-sub">Consommable • Quantité : ${it.count}</div></div></div>
        <p class="detail-desc">${esc(it.desc || '')}</p>
        <div class="detail-actions">
          <button class="btn btn-primary btn-small" data-act="use">Utiliser</button>
          <button class="btn btn-small" data-act="sell">Vendre (${Math.max(1, Math.round((it.value || 10) * 0.5))} or)</button>
        </div>`;
    }
    const slotDef = EQUIP_SLOTS.find(s => s.id === it.slot || (it.slot === 'ring' && (s.id === 'ring1' || s.id === 'ring2')));
    const cost = inv.upgradeCost(it);
    const canUp = inv.canUpgrade(it);
    const canEn = inv.canEnchant(it);
    return `
      <div class="detail-head"><span class="detail-icon">${it.icon || '✨'}</span><div><div class="detail-name" style="color:${r.color}">${esc(it.name)}</div><div class="detail-sub">${r.name} • Niveau ${it.level} • ${it.slot === 'ring' ? 'Anneau' : (EQUIP_SLOTS.find(s => s.id === it.slot) ? EQUIP_SLOTS.find(s => s.id === it.slot).name : it.slot)}</div></div></div>
      <p class="detail-stats">${esc(itemStatText(it))}</p>
      ${it.enchant ? `<div class="detail-line">Enchantement : ${ELEMENTS[it.enchant.element] ? ELEMENTS[it.enchant.element].name : it.enchant.element} (+${Math.round(it.enchant.value * 100)} %)</div>` : ''}
      <div class="detail-line">Amélioration : +${it.upgrade || 0} / 10 ${it.upgrade ? `(+${it.upgrade * 8} % de statistiques)` : ''}</div>
      <div class="detail-actions">
        ${where === 'bag'
          ? '<button class="btn btn-primary btn-small" data-act="equip">Équiper</button>'
          : '<button class="btn btn-small" data-act="unequip">Déséquiper</button>'}
        <button class="btn btn-small" data-act="upgrade" ${canUp ? '' : 'disabled'} title="Coût : ${cost.fer} fer + ${cost.gold} or">Améliorer (${cost.fer} ⛏ + ${cost.gold} or)</button>
        ${where === 'bag' ? `<button class="btn btn-small" data-act="sell">Vendre (${Math.max(1, Math.round((it.value || 10) * 0.5))} or)</button>` : ''}
      </div>
      ${where === 'bag' ? `
      <div class="enchant-row">
        <select data-enchant-select>
          ${ENCHANT_ELEMENTS.map(e => `<option value="${e}" ${e === this._enchantElem ? 'selected' : ''}>${ELEMENTS[e].icon} ${ELEMENTS[e].name}</option>`).join('')}
        </select>
        <button class="btn btn-small" data-act="enchant" ${canEn ? '' : 'disabled'} title="Coût : ${ENCHANT_COSTS.cristal} cristal + ${ENCHANT_COSTS.essence} essence">Enchanter (1 🔷 + 1 ✨)</button>
      </div>` : ''}
    `;
  }

  _bindItemDetail(container, it, where) {
    if (!it) return;
    const g = this.game, inv = g.inventory;
    const btn = (act) => container.querySelector(`[data-act="${act}"]`);
    const use = btn('use'); if (use) use.onclick = () => { inv.useConsumable(it.id); g.audio.sfx('ui'); this.render(); };
    const equip = btn('equip'); if (equip) equip.onclick = () => { inv.equip(it.id); this._selectedUid = null; g.ui.notify(`Équipé : ${it.name}`, '#8fe08a'); this.render(); };
    const unequip = btn('unequip'); if (unequip) unequip.onclick = () => { inv.unequip(where === 'equip' ? this._selSlot : inv.findEquipSlotFor(it)); g.audio.sfx('ui'); this.render(); };
    const upgrade = btn('upgrade'); if (upgrade) upgrade.onclick = () => {
      if (inv.upgradeItem(it)) { g.ui.notify(`Amélioré : ${it.name} (+${it.upgrade})`, '#ffd27a'); }
      else { g.ui.notify('Ressources insuffisantes pour améliorer.', 'warn'); g.audio.sfx('error'); }
      this.render();
    };
    const sell = btn('sell'); if (sell) sell.onclick = () => {
      const v = Math.max(1, Math.round((it.value || 10) * 0.5));
      if (inv.sell(it.id)) { g.audio.sfx('coin'); g.ui.notify(`Vendu pour ${v} or.`, '#ffd27a'); this._selectedUid = null; this.render(); }
    };
    const enSel = container.querySelector('[data-enchant-select]');
    if (enSel) enSel.onchange = () => { this._enchantElem = enSel.value; };
    const en = btn('enchant'); if (en) en.onclick = () => {
      if (inv.enchantItem(it, this._enchantElem)) { g.ui.notify(`Enchanté : ${ELEMENTS[this._enchantElem].name}`, '#b08aff'); }
      else { g.ui.notify('Ressources insuffisantes (cristal + essence).', 'warn'); g.audio.sfx('error'); }
      this.render();
    };
  }

  _renderInventory() {
    const g = this.game, inv = g.inventory;
    const items = inv.items;
    if (!items.some(i => i.id === this._selectedUid)) this._selectedUid = items.length ? items[0].id : null;
    const sel = items.find(i => i.id === this._selectedUid) || null;
    this.contentEl.innerHTML = `
      <div class="inv-layout">
        <div class="inv-left">
          <div class="section-title">Sac (${items.length}/${inv.maxItems})</div>
          <div class="item-grid">${items.map(it => this._itemCard(it, it.id === this._selectedUid)).join('') || '<div class="empty-hint">Votre sac est vide. Explorez, combattez et ouvrez des coffres !</div>'}</div>
          <div class="section-title">Ressources de récolte</div>
          <div class="resource-grid">${Object.values(RESOURCES).map(r => `<div class="res-chip ${inv.countResource(r.id) > 0 ? 'has' : ''}" title="${esc(r.name)}"><span class="res-dot" style="background:${r.color}"></span>${esc(r.name)}<b>${inv.countResource(r.id)}</b></div>`).join('')}</div>
          <div class="section-title">Artisanat & forge</div>
          <div class="recipe-list">${RECIPES.map(r => {
            const cost = Object.entries(r.cost).map(([k, n]) => `${n}× ${RESOURCES[k] ? RESOURCES[k].name : k}`).join(', ') + `, ${r.gold} or`;
            const can = Object.entries(r.cost).every(([k, n]) => inv.countResource(k) >= n) && inv.gold >= r.gold;
            return `<div class="recipe-row"><div><b>${r.icon} ${r.name}</b><small>${cost}</small></div><button class="btn btn-small ${can ? 'btn-primary' : ''}" data-craft="${r.id}" ${can ? '' : 'disabled'}>Fabriquer</button></div>`;
          }).join('')}</div>
        </div>
        <aside class="detail-panel">${this._itemDetailHtml(sel, 'bag')}</aside>
      </div>`;
    this.contentEl.querySelectorAll('[data-item]').forEach(el => { el.onclick = () => { this._selectedUid = el.dataset.item; g.audio.sfx('ui'); this.render(); }; });
    this.contentEl.querySelectorAll('[data-craft]').forEach(el => { el.onclick = () => {
      if (inv.craft(el.dataset.craft)) { /* notify géré par le craft */ } else { g.ui.notify('Ressources insuffisantes.', 'warn'); g.audio.sfx('error'); }
      this.render();
    }; });
    this._bindItemDetail(this.contentEl, sel, 'bag');
  }

  // ============================================================ ÉQUIPEMENTS
  _renderEquipment() {
    const g = this.game, inv = g.inventory, stats = g.getStats();
    if (!this._selSlot || !inv.equipment[this._selSlot]) this._selSlot = null;
    const slots = EQUIP_SLOTS.map(s => {
      const it = inv.equipment[s.id];
      const r = it ? ITEM_RARITIES[it.rarity || 0] : null;
      return `<button class="equip-slot ${it ? 'filled r' + (it.rarity || 0) : 'empty'} ${this._selSlot === s.id ? 'active' : ''}" data-slot="${s.id}">
        <span class="equip-slot-icon">${it ? (it.icon || s.icon) : s.icon}</span>
        <span class="equip-slot-body"><span class="equip-slot-name">${it ? esc(it.name) : s.name}</span><small>${it ? (r.name + (it.upgrade ? ' • +' + it.upgrade : '')) : 'Vide'}</small></span>
      </button>`;
    }).join('');
    const sel = this._selSlot ? inv.equipment[this._selSlot] : null;
    const totals = inv.getTotals();
    this.contentEl.innerHTML = `
      <div class="inv-layout">
        <div class="inv-left">
          <div class="section-title">Équipement porté</div>
          <div class="equip-list">${slots}</div>
        </div>
        <aside class="detail-panel">
          ${sel ? this._itemDetailHtml(sel, 'equip') : '<div class="empty-hint">Sélectionnez un emplacement équipé pour voir ses détails, l’améliorer ou le retirer.</div>'}
          <div class="section-title" style="margin-top:14px">Statistiques d’équipement</div>
          <div class="mini-stats">
            <div><span>Attaque</span><b>+${totals.atk || 0}</b></div>
            <div><span>Défense</span><b>+${totals.def || 0}</b></div>
            <div><span>PV</span><b>+${totals.hp || 0}</b></div>
            <div><span>PM</span><b>+${totals.mp || 0}</b></div>
            <div><span>Critique</span><b>+${((totals.crit || 0) * 100).toFixed(1)} %</b></div>
            ${totalElemHtml(totals.elemBonus)}
          </div>
          <div class="detail-desc" style="margin-top:10px">Les armes, armures et grimoires équipés influencent directement vos statistiques de combat (voir l’onglet Personnage).</div>
        </aside>
      </div>`;
    this.contentEl.querySelectorAll('[data-slot]').forEach(el => {
      el.onclick = () => { this._selSlot = el.dataset.slot === this._selSlot ? null : el.dataset.slot; g.audio.sfx('ui'); this.render(); };
    });
    if (sel) this._bindItemDetail(this.contentEl, sel, 'equip');
  }

  // ============================================================ PERSONNAGE
  _renderCharacter() {
    const g = this.game, p = g.save.player, prog = g.save.progression, stats = g.getStats();
    const fam = g.roll.getCurrentFamily();
    const style = STYLES[p.styleId];
    const statKeys = Object.keys(STAT_INFO);
    const allocRows = statKeys.map(k => {
      const info = STAT_INFO[k];
      return `<div class="alloc-row">
        <div class="alloc-name"><b>${info.name}</b><small>${info.desc}</small></div>
        <div class="alloc-val">${Math.round(stats[k])}<span class="alloc-base">(base ${Math.round(stats[k] - (p.alloc[k] || 0))} + ${p.alloc[k] || 0})</span></div>
        <button class="btn btn-small btn-plus" data-stat="${k}" ${p.statPoints > 0 ? '' : 'disabled'} title="Ajouter 1 point">+</button>
      </div>`;
    }).join('');
    const need = xpToNext(p.level);
    this.contentEl.innerHTML = `
      <div class="char-layout">
        <div class="char-card">
          <div class="char-head">
            <div class="char-avatar">⚔</div>
            <div><div class="char-name">${esc(p.name)}</div><div class="char-sub">Niveau ${p.level} • ${style.name} • ${fam ? `<span style="color:${hexCss(fam.color)}">${fam.name}</span>` : 'Aucune famille'}</div></div>
          </div>
          <div class="xp-line"><span>Expérience</span><span>${p.xp} / ${need}</span></div>
          <div class="bar-line"><div class="xp-bar"><div style="width:${Math.min(100, p.xp / need * 100)}%"></div></div></div>
          <div class="points-line">Points de statistiques disponibles : <b>${p.statPoints}</b> • Points de compétences : <b>${p.skillPoints}</b></div>
          <div class="section-title">Attributs</div>
          <div class="alloc-list">${allocRows}</div>
          <div class="alloc-hint">Chaque niveau accorde 2 points de statistiques et 1 point de compétence.</div>
        </div>
        <div class="char-card">
          <div class="section-title">Statistiques dérivées</div>
          <div class="mini-stats wide">
            <div><span>Vie maximum</span><b>${stats.hpMax}</b></div>
            <div><span>Mana maximum</span><b>${stats.mpMax}</b></div>
            <div><span>Endurance maximum</span><b>${stats.spMax}</b></div>
            <div><span>Dégâts d’arme</span><b>${stats.atk}</b></div>
            <div><span>Puissance magique</span><b>${stats.magicPower}</b></div>
            <div><span>Défense</span><b>${stats.defense}</b></div>
            <div><span>Chance critique</span><b>${Math.round(stats.critChance * 100)} %</b></div>
            <div><span>Multiplicateur critique</span><b>×${stats.critMult.toFixed(2)}</b></div>
            <div><span>Vitesse de déplacement</span><b>${stats.moveSpeed.toFixed(1)} m/s</b></div>
            <div><span>Vol de vie</span><b>${Math.round(stats.lifesteal * 100)} %</b></div>
            <div><span>Régénération PV</span><b>${stats.hpRegen.toFixed(1)} /s</b></div>
            <div><span>Régénération PM</span><b>${stats.manaRegen.toFixed(1)} /s</b></div>
            <div><span>Réduction coût mana</span><b>${Math.round(stats.manaCostReduction * 100)} %</b></div>
            <div><span>Bonus d’expérience</span><b>+${Math.round((stats.xpMult - 1) * 100)} %</b></div>
            <div><span>Bonus d’or</span><b>+${Math.round((stats.goldMult - 1) * 100)} %</b></div>
            <div><span>Cooldown d’esquive</span><b>${stats.dodgeCooldown.toFixed(2)} s</b></div>
          </div>
          <div class="section-title">Passif de style — ${style.name}</div>
          <p class="detail-desc">${esc(style.passive ? passiveText(style.passive) : 'Aucun passif particulier.')}</p>
          <div class="section-title">Famille — ${fam ? esc(fam.name) : 'Aucune'}</div>
          <p class="detail-desc">${fam ? `<b>${esc(fam.passive.name)}</b> : ${esc(fam.passive.desc)}<br><b>${esc(fam.active.name)}</b> : ${esc(fam.active.desc)}<br><b>${esc(fam.ultimate.name)}</b> : ${esc(fam.ultimate.desc)}` : 'Tirez une famille dans l’onglet Roll pour obtenir bonus, passif, capacité active et ultime.'}</p>
          <div class="section-title">Bonus élémentaires</div>
          <div class="elem-bonus-row">${ELEMENT_IDS.map(el => `<span class="eb-chip" style="--el:${ELEMENTS[el].css}">${ELEMENTS[el].icon} ${ELEMENTS[el].name} <b>+${Math.round((stats.elemBonus[el] || 0) * 100)} %</b></span>`).join('')}</div>
        </div>
      </div>`;
    this.contentEl.querySelectorAll('[data-stat]').forEach(el => {
      el.onclick = () => { if (g.progression.allocateStat(el.dataset.stat)) { g.audio.sfx('ui'); this.render(); } };
    });
  }

  // ============================================================ COMPÉTENCES
  _renderSkills() {
    const g = this.game, prog = g.save.progression, p = g.save.player;
    const cur = prog.styles[p.styleId] || { level: 1, xp: 0 };
    const style = STYLES[p.styleId];
    const need = STYLE_XP_TABLE(cur.level);
    const unlockedSkills = style.skills.map((sk, i) => {
      const ok = cur.level >= sk.lvl;
      const key = g.input ? g.input.label('skill' + (i + 1)) : String(i + 1);
      return `<div class="skill-row ${ok ? 'unlocked' : 'locked'}">
        <div class="skill-key">${key}</div>
        <div class="skill-body"><b>${sk.name}</b> <span class="lvl">Nv. ${sk.lvl}</span><small>${esc(sk.desc)}</small><span class="skill-cost">${sk.cost && sk.cost.stamina ? sk.cost.stamina + ' endurance' : ''}${sk.cost && sk.cost.mana ? sk.cost.mana + ' mana' : ''} • ${sk.cd} s</span></div>
        <div class="skill-state">${ok ? 'Débloquée' : 'Verrouillée'}</div>
      </div>`;
    }).join('');
    const styleCards = STYLE_IDS.map(id => {
      const st = STYLES[id];
      const lvl = (prog.styles[id] && prog.styles[id].level) || 0;
      const active = id === p.styleId;
      return `<button class="style-card ${active ? 'active' : ''}" data-style="${id}">
        <span class="style-card-name">${st.name}</span>
        <span class="style-card-type">${st.type === 'melee' ? 'Mêlée' : 'Distance'} • ${lvl > 0 ? 'Maîtrise ' + lvl : 'Non maîtrisé'}</span>
      </button>`;
    }).join('');
    this.contentEl.innerHTML = `
      <div class="skills-layout">
        <div class="char-card">
          <div class="section-title">Style équipé : <span style="color:${hexCss(style.color)}">${style.name}</span></div>
          <p class="detail-desc">${esc(style.desc)}</p>
          <div class="xp-line"><span>Maîtrise ${cur.level}/10</span><span>${cur.xp} / ${need} XP</span></div>
          <div class="bar-line"><div class="xp-bar"><div style="width:${Math.min(100, cur.xp / need * 100)}%"></div></div></div>
          <div class="skill-list">${unlockedSkills}</div>
          <div class="skill-row ult unlocked">
            <div class="skill-key">${g.input ? g.input.label('styleUlt') : 'V'}</div>
            <div class="skill-body"><b>${style.ult.name}</b> <span class="lvl">Ultime</span><small>${esc(style.ult.desc)}</small><span class="skill-cost">${style.ult.cost && style.ult.cost.stamina ? style.ult.cost.stamina + ' endurance' : ''} • ${style.ult.cd} s</span></div>
            <div class="skill-state">Ultime</div>
          </div>
          <div class="alloc-hint">La maîtrise monte en combattant avec le style (coups, compétences, ultimes). Chaque niveau débloque une technique et augmente les dégâts de +3,5 %.</div>
        </div>
        <div class="char-card">
          <div class="section-title">Les 20 styles de combat</div>
          <div class="style-grid">${styleCards}</div>
        </div>
      </div>`;
    this.contentEl.querySelectorAll('[data-style]').forEach(el => {
      el.onclick = () => {
        if (el.dataset.style === p.styleId) return;
        g.progression.changeStyle(el.dataset.style);
        g.ui.notify(`Style équipé : ${STYLES[el.dataset.style].name}`, '#ffd27a');
        g.audio.sfx('pickup');
        this.render();
      };
    });
  }

  // ============================================================ MAGIE
  _renderMagic() {
    const g = this.game, prog = g.save.progression, stats = g.getStats();
    const slots = prog.spellSlots || [];
    const slotHtml = [0, 1, 2, 3].map(i => {
      const id = slots[i];
      let found = null;
      if (id) for (const el of ELEMENT_IDS) { const sp = ELEMENTS[el].spells.find(s => s.id === id); if (sp) { found = { el, sp }; break; } }
      return `<div class="spell-slot-box ${found ? 'filled' : ''}" style="--el:${found ? ELEMENTS[found.el].css : '#666'}">
        <span class="ss-key">${g.input ? g.input.label('spell' + (i + 1)) : i + 6}</span>
        <span class="ss-icon">${found ? ELEMENTS[found.el].icon : '·'}</span>
        <span class="ss-name">${found ? esc(found.sp.name) : 'Libre'}</span>
        ${found ? `<button class="ss-remove" data-slot="${i}" data-spell="" title="Retirer">✕</button>` : ''}
      </div>`;
    }).join('');
    const elBlocks = ELEMENT_IDS.map(elId => {
      const el = ELEMENTS[elId];
      const st = prog.elements[elId] || { level: 1, xp: 0 };
      const need = ELEMENT_XP_TABLE(st.level);
      const spells = el.spells.map(sp => {
        const learned = !!prog.learned[sp.id];
        const chk = learned ? null : g.progression.canLearnSpell(sp.id);
        const assignedIdx = slots.indexOf(sp.id);
        return `<div class="spell-card ${learned ? 'learned' : ''}" style="--el:${el.css}">
          <div class="spell-head"><span class="spell-tier">${TIER_NAMES[sp.tier]}</span><span class="spell-cost">${sp.mana} PM • ${sp.cd} s</span></div>
          <div class="spell-name">${esc(sp.name)}</div>
          <div class="spell-desc">${esc(sp.desc)}</div>
          <div class="spell-foot">
            ${learned
              ? `<span class="spell-learned">✔ Appris</span><span class="spell-assign">${[0, 1, 2, 3].map(i => `<button class="slot-mini ${assignedIdx === i ? 'active' : ''}" data-slot="${i}" data-spell="${sp.id}" title="Placer sur ${g.input ? g.input.label('spell' + (i + 1)) : i + 1}">${i + 1}</button>`).join('')}</span>`
              : `<span class="spell-req ${chk && chk.ok ? '' : 'no'}">${chk && chk.ok ? `Coût : ${chk.cost} or` : esc(chk ? chk.reason : '')}</span><button class="btn btn-small ${chk && chk.ok ? 'btn-primary' : ''}" data-learn="${sp.id}" ${chk && chk.ok ? '' : 'disabled'}>Apprendre</button>`}
          </div>
        </div>`;
      }).join('');
      return `<div class="element-block" style="--el:${el.css}">
        <div class="el-head">
          <span class="el-icon">${el.icon}</span>
          <div class="el-title"><b>${el.name}</b><small>${esc(el.desc)}</small></div>
          <div class="el-mastery"><span>Maîtrise ${st.level}/10</span><div class="xp-bar small"><div style="width:${Math.min(100, st.xp / need * 100)}%"></div></div><small>${st.xp} / ${need} XP • +${Math.round((stats.elemBonus[elId] || 0) * 100)} % bonus</small></div>
        </div>
        <div class="spell-grid">${spells}</div>
        <div class="el-req">Paliers requis : ${[0, 1, 2, 3].map(t => `${TIER_NAMES[t]} Nv.${ELEMENT_TIER_REQ[t]}`).join(' • ')}</div>
      </div>`;
    }).join('');
    this.contentEl.innerHTML = `
      <div class="magic-top">
        <div class="section-title">Sorts équipés (touches ${g.input ? g.input.label('spell1') : '6'} à ${g.input ? g.input.label('spell4') : '9'})</div>
        <div class="spell-slots-row">${slotHtml}</div>
        <div class="alloc-hint">Puissance magique actuelle : <b>${stats.magicPower}</b> • Réduction de coût : <b>${Math.round(stats.manaCostReduction * 100)} %</b>. Cliquez sur un sort appris pour le placer sur un emplacement. Les sorts se combinent avec les effets élémentaires (Eau + Foudre, Feu + Vent, etc.).</div>
      </div>
      <div class="elements-list">${elBlocks}</div>`;
    this.contentEl.querySelectorAll('[data-learn]').forEach(el => {
      el.onclick = () => { if (g.progression.learnSpell(el.dataset.learn)) { this.render(); } };
    });
    this.contentEl.querySelectorAll('[data-slot]').forEach(el => {
      el.onclick = () => { prog.setSpellSlot(parseInt(el.dataset.slot, 10), el.dataset.spell || null); g.audio.sfx('ui'); this.render(); };
    });
  }

  // ============================================================ FAMILLE
  _renderFamily() {
    const g = this.game, roll = g.roll, fam = roll.getCurrentFamily();
    let html = '';
    if (fam) {
      const r = RARITIES[fam.rarity];
      const lvl = roll.getFamilyLevel(fam.id);
      const need = FAMILY_XP_TABLE(lvl);
      const owned = roll.state.owned[fam.id] || { level: 1, xp: 0 };
      html += `<div class="fam-card" style="--fam:${hexCss(fam.color)};--rar:${r.color}">
        <div class="fam-head">
          <div class="fam-emblem" style="color:${hexCss(fam.color)}">✦</div>
          <div><div class="fam-name" style="color:${r.color}">${esc(fam.name)} <span class="fam-rarity">${r.name}</span></div><div class="fam-lvl">Niveau ${lvl}/${FAMILY_MAX_LEVEL} • ${owned.xp} / ${need} XP</div></div>
        </div>
        <p class="detail-desc">${esc(fam.desc)}</p>
        <div class="xp-bar small"><div style="width:${Math.min(100, owned.xp / need * 100)}%"></div></div>
        <div class="fam-section"><b>Bonus de caractéristiques</b><p>${esc(famBonusText(fam.bonus))}</p></div>
        <div class="fam-section"><b>Passif — ${esc(fam.passive.name)}</b><p>${esc(fam.passive.desc)}</p></div>
        <div class="fam-abilities">
          <div class="fam-ability"><span class="fa-key">${g.input ? g.input.label('familyActive') : '5'}</span><b>${esc(fam.active.name)}</b><small>${esc(fam.active.desc)}</small><em>${fam.active.cd} s</em></div>
          <div class="fam-ability ult"><span class="fa-key">${g.input ? g.input.label('ultimate') : 'R'}</span><b>${esc(fam.ultimate.name)}</b><small>${esc(fam.ultimate.desc)}</small><em>${fam.ultimate.cd} s</em></div>
        </div>
      </div>`;
    } else {
      html += `<div class="empty-hint big">Aucune famille équipée. Rendez-vous dans l’onglet <b>Roll</b> pour tenter votre chance et découvrir les 31 familles d’Arcane Realms.</div>`;
    }
    const ownedIds = Object.keys(roll.state.owned);
    html += `<div class="section-title">Collection (${ownedIds.length}/${FAMILIES.length} familles)</div>`;
    html += `<div class="fam-collection">` + FAMILIES.slice().sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name)).map(f => {
      const r = RARITIES[f.rarity];
      const owned = roll.state.owned[f.id];
      const cur = roll.state.current === f.id;
      return `<button class="fam-mini ${owned ? '' : 'locked'} ${cur ? 'active' : ''}" data-fam="${owned ? f.id : ''}" style="--rar:${r.color};--fam:${hexCss(f.color)}" title="${owned ? esc(f.passive.name + ' — ' + f.passive.desc) : r.name}">
        <span class="fm-name">${owned ? esc(f.name) : '???'}</span>
        <span class="fm-meta">${r.name}${owned ? ' • Nv.' + owned.level : ''}${cur ? ' • Équipée' : ''}</span>
      </button>`;
    }).join('') + '</div>';
    html += `<div class="alloc-hint">Cliquez sur une famille possédée pour l’équiper. Les doublons donnent de l’expérience de famille et un ticket de tirage.</div>`;
    this.contentEl.innerHTML = html;
    this.contentEl.querySelectorAll('[data-fam]').forEach(el => {
      el.onclick = () => {
        if (!el.dataset.fam) return;
        if (el.dataset.fam === roll.state.current) return;
        roll.equip(el.dataset.fam);
        g.audio.sfx('pickup');
        this.render();
      };
    });
  }

  // ============================================================ ROLL
  _clearRollAnim() {
    if (this._rollTimer) { clearInterval(this._rollTimer); this._rollTimer = null; }
    this._rollAnim = null;
  }

  _startRoll() {
    const g = this.game, roll = g.roll;
    if (!roll.canRoll()) { g.ui.notify('Aucun ticket de tirage disponible.', 'warn'); g.audio.sfx('error'); return; }
    const result = roll.roll();
    if (!result) return;
    g.audio.sfx('roll');
    this._clearRollAnim();
    const until = performance.now() + 1050;
    this._rollAnim = { result, until };
    let i = 0;
    const rar = RARITIES;
    const card = () => this.contentEl.querySelector('#roll-card');
    this.render();
    this._rollTimer = setInterval(() => {
      if (!this.isOpen() || !this._rollAnim) { this._clearRollAnim(); return; }
      if (performance.now() >= this._rollAnim.until) {
        this._clearRollAnim();
        const res = result;
        g.audio.sfx('reveal', { rarity: res.rarity });
        if (res.rarity >= 4) g.audio.sfx('victory');
        this.render();
        return;
      }
      const c = card();
      if (!c) return;
      i++;
      const f = FAMILIES[Math.floor(Math.random() * FAMILIES.length)];
      const rr = rar[Math.floor(Math.random() * 5)];
      c.className = 'roll-card spinning r' + rr.id;
      c.innerHTML = `<div class="roll-card-rar" style="color:${rr.color}">${rr.name}</div><div class="roll-card-name">${esc(f.name)}</div><div class="roll-card-hint">Tirage en cours…</div>`;
    }, 75);
  }

  _renderRoll() {
    const g = this.game, roll = g.roll, rs = roll.state;
    const animating = this._rollAnim && performance.now() < this._rollAnim.until;
    const pending = rs.pending;
    let stage = '';
    if (animating) {
      stage = `<div class="roll-stage"><div class="roll-card spinning r${rs.pending ? rs.pending.rarity : 0}" id="roll-card"><div class="roll-card-hint">Tirage en cours…</div></div></div>`;
    } else if (pending) {
      const r = RARITIES[pending.rarity];
      stage = `<div class="roll-stage r${pending.rarity}">
        <div class="roll-rays r${pending.rarity}"></div>
        <div class="roll-card revealed r${pending.rarity}">
          <div class="roll-card-rar">${r.name}</div>
          <div class="roll-card-emblem" style="color:${r.color}">✦</div>
          <div class="roll-card-name">${esc(pending.name)}</div>
          <div class="roll-card-tag">${pending.isNew ? 'Nouvelle famille obtenue !' : 'Doublon — +1 ticket et expérience de famille'}</div>
          <div class="roll-card-desc">${esc(pending.family.desc)}</div>
          <div class="roll-card-passive"><b>${esc(pending.family.passive.name)}</b> — ${esc(pending.family.passive.desc)}</div>
        </div>
        <div class="roll-actions">
          <button class="btn btn-primary" data-roll-equip="${pending.id}">Équiper ${esc(pending.name)}</button>
          <button class="btn" data-roll-keep="1">Conserver sans équiper</button>
          ${rs.tickets > 0 ? '<button class="btn" data-roll="1">Retirer à nouveau (1 🎟)</button>' : ''}
        </div>
      </div>`;
    } else {
      stage = `<div class="roll-stage empty">
        <div class="roll-card placeholder r0"><div class="roll-card-emblem">🎲</div><div class="roll-card-name">Autel des Familles</div><div class="roll-card-hint">Dépensez un ticket pour révéler votre destin.</div></div>
        <div class="roll-actions">
          <button class="btn btn-primary btn-big" data-roll="1" ${rs.tickets > 0 ? '' : 'disabled'}>Lancer un tirage (1 🎟)</button>
          ${rs.tickets <= 0 ? '<div class="roll-warn">Plus de tickets : montez de niveau, vainquez des boss, ouvrez des coffres ou misez sur les doublons.</div>' : ''}
        </div>
      </div>`;
    }
    const totalWeight = RARITIES.reduce((a, r) => a + r.weight, 0);
    const rates = RARITIES.map(r => `<div class="rate-row"><span style="color:${r.color}">${r.name}</span><b>${(r.weight / totalWeight * 100).toFixed(0)} %</b></div>`).join('');
    const history = (rs.history || []).slice(0, 14).map(h => {
      const r = RARITIES[h.rarity];
      return `<div class="hist-row"><span style="color:${r.color}">${esc(h.name)}</span><small>${r.name} • ${new Date(h.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small></div>`;
    }).join('') || '<div class="empty-hint">Aucun tirage pour le moment.</div>';
    const collection = FAMILIES.slice().sort((a, b) => a.rarity - b.rarity).map(f => {
      const r = RARITIES[f.rarity];
      const owned = rs.owned[f.id];
      return `<div class="roll-col-item ${owned ? '' : 'locked'}" style="--rar:${r.color}" title="${owned ? esc(f.name) : 'Non découverte'}">
        <span class="rc-name">${owned ? esc(f.name) : '???'}</span><small>${r.name}${owned ? ' • Nv.' + owned.level : ''}</small>
      </div>`;
    }).join('');
    this.contentEl.innerHTML = `
      <div class="roll-layout">
        <div class="roll-left">
          ${stage}
          <div class="roll-stats-row">
            <div class="roll-stat"><span>🎟 Tickets</span><b>${rs.tickets}</b></div>
            <div class="roll-stat"><span>Tirages totaux</span><b>${rs.totalRolls}</b></div>
            <div class="roll-stat"><span>Pity légendaire</span><b>${Math.max(0, PITY_LEGENDARY - rs.pity)} / ${PITY_LEGENDARY}</b></div>
            <div class="roll-stat"><span>Pity mythique</span><b>${Math.max(0, PITY_MYTHIC - rs.pityMythic)} / ${PITY_MYTHIC}</b></div>
          </div>
          <div class="roll-rates">${rates}</div>
        </div>
        <div class="roll-right">
          <div class="section-title">Historique des tirages</div>
          <div class="roll-history">${history}</div>
          <div class="section-title">Collection (${Object.keys(rs.owned).length}/${FAMILIES.length})</div>
          <div class="roll-collection">${collection}</div>
        </div>
      </div>`;
    const rbtn = this.contentEl.querySelector('[data-roll]');
    if (rbtn) rbtn.onclick = () => this._startRoll();
    const eq = this.contentEl.querySelector('[data-roll-equip]');
    if (eq) eq.onclick = () => {
      g.roll.equip(eq.dataset.rollEquip);
      g.audio.sfx('pickup');
      g.ui.notify(`Famille équipée : ${getFamily(eq.dataset.rollEquip).name}`, hexCss(getFamily(eq.dataset.rollEquip).color));
      this.render();
    };
    const keep = this.contentEl.querySelector('[data-roll-keep]');
    if (keep) keep.onclick = () => { g.roll.keepPending(); g.audio.sfx('ui'); this.render(); };
  }

  // ============================================================ QUÊTES
  _renderQuests() {
    const g = this.game, qs = g.quests;
    if (!qs) return;
    const tracker = qs.getTracker();
    const activeHtml = tracker.map(q => `
      <div class="quest-card ${q.type === 'main' ? 'main' : q.type === 'bounty' ? 'bounty' : ''}">
        <div class="quest-head"><b>${q.type === 'main' ? '◆ ' : q.type === 'bounty' ? '⚑ ' : '◇ '}${esc(q.name)}</b><span class="quest-type">${q.type === 'main' ? 'Quête principale' : q.type === 'bounty' ? 'Contrat' : 'Secondaire'}</span></div>
        ${q.objectives.map(o => `<div class="quest-obj ${o.done ? 'done' : ''}"><span>${o.done ? '✔' : '•'} ${esc(o.desc)}</span><b>${o.cur}/${o.max}</b><div class="qbar"><div style="width:${Math.min(100, o.cur / o.max * 100)}%"></div></div></div>`).join('')}
      </div>`).join('');
    const available = Object.values(QUESTS).filter(q => !qs.state.active.includes(q.id) && !qs.state.completed.includes(q.id));
    const availHtml = available.map(q => {
      const npc = NPCS.find(n => n.id === q.giver);
      const reg = REGIONS[q.region];
      return `<div class="quest-avail"><div><b>${esc(q.name)}</b><small>${esc(q.desc)}</small></div><span class="quest-giver">${npc ? esc(npc.name) : ''}${reg ? ' • ' + esc(reg.name) : ''}</span><span class="quest-obj-mini">${esc(q.objectives.map(o => o.desc).join(' ; '))}</span></div>`;
    }).join('') || '<div class="empty-hint">Toutes les quêtes secondaires disponibles ont été acceptées ou terminées.</div>';
    const completedCount = qs.state.completed.length;
    this.contentEl.innerHTML = `
      <div class="quests-layout">
        <div class="char-card">
          <div class="section-title">Quêtes en cours</div>
          ${activeHtml || '<div class="empty-hint">Aucune quête active.</div>'}
          <div class="alloc-hint">Parlez aux PNJ (marqués ◆ sur la carte) pour accepter des quêtes. Les tableaux de contrats des villages proposent des contrats répétables adaptés à la région et à votre niveau.</div>
        </div>
        <div class="char-card">
          <div class="section-title">Quêtes disponibles (${available.length})</div>
          <div class="quest-avail-list">${availHtml}</div>
          <div class="section-title">Progression</div>
          <div class="mini-stats">
            <div><span>Quêtes secondaires terminées</span><b>${completedCount} / ${Object.keys(QUESTS).length}</b></div>
            <div><span>Boss vaincus</span><b>${(g.save.progression.bossDefeated || []).length} / 7</b></div>
            <div><span>Donjons terminés</span><b>${(g.save.progression.dungeonsCleared || []).length} / 6</b></div>
            <div><span>Contrats accomplis</span><b>${(qs.state.bountyLevel || 1) - 1}</b></div>
          </div>
        </div>
      </div>`;
  }

  // ============================================================ CARTE
  _renderMap() {
    this.contentEl.innerHTML = `<div class="map-wrap"><canvas id="world-map-canvas" width="1180" height="690"></canvas></div>`;
    const cv = this.contentEl.querySelector('#world-map-canvas');
    if (cv) drawWorldMap(cv, this.game);
  }

  // ============================================================ PARAMÈTRES
  _renderSettings() {
    const g = this.game, s = g.settings, input = g.input;
    const totalWeight = RARITIES.reduce((a, r) => a + r.weight, 0);
    const bindKeys = Object.keys(DEFAULT_BINDINGS);
    const bindRows = bindKeys.map((k) => {
      const capturing = input && input.captureNext === k;
      const codes = input && input.bindings[k] ? input.bindings[k] : [];
      return `<div class="key-row"><span class="key-label">${esc(BINDING_LABELS[k] || k)}</span><button class="key-btn ${capturing ? 'capturing' : ''}" data-bind="${k}">${capturing ? 'Appuyez sur une touche…' : esc(codes.map(c => keyLabel(c)).join(' / '))}</button></div>`;
    }).join('');
    this.contentEl.innerHTML = `
      <div class="settings-layout">
        <div class="char-card">
          <div class="section-title">Graphismes</div>
          <div class="setting-row"><label>Qualité graphique</label>
            <div class="seg-row">${['low', 'medium', 'high'].map(q => `<button class="seg-btn ${s.quality === q ? 'active' : ''}" data-quality="${q}">${q === 'low' ? 'Faible' : q === 'medium' ? 'Moyenne' : 'Élevée'}</button>`).join('')}</div>
          </div>
          <div class="alloc-hint">Faible : sans bloom ni ombres, moins de particules et chunks réduits. Moyenne : bloom, ombres 1024, herbe/particules équilibrées. Élevée : bloom renforcé, ombres 2048, davantage de chunks et de détails.</div>
          <div class="setting-row"><label>Champ de vision (FOV) : <b id="fov-val">${s.fov}</b>°</label><input type="range" min="50" max="90" step="1" value="${s.fov}" data-set="fov" /></div>
          <div class="setting-row"><label>Afficher les FPS</label><button class="seg-btn toggle ${s.showFps ? 'active' : ''}" data-toggle="showFps">${s.showFps ? 'Oui' : 'Non'}</button></div>
          <div class="setting-row"><label>Afficher les nombres de dégâts</label><button class="seg-btn toggle ${s.showDamage ? 'active' : ''}" data-toggle="showDamage">${s.showDamage ? 'Oui' : 'Non'}</button></div>
          <div class="setting-row"><label>Sauvegarde automatique</label><button class="seg-btn toggle ${s.autoSave ? 'active' : ''}" data-toggle="autoSave">${s.autoSave ? 'Oui' : 'Non'}</button></div>
          <div class="setting-row"><label>Cinématiques (intro, boss, donjons, victoire)</label><button class="seg-btn toggle ${s.cinematics !== false ? 'active' : ''}" data-toggle="cinematics">${s.cinematics !== false ? 'Oui' : 'Non'}</button></div>

          <div class="section-title">Audio</div>
          <div class="setting-row"><label>Volume général : <b>${Math.round(s.volumes.master * 100)} %</b></label><input type="range" min="0" max="1" step="0.05" value="${s.volumes.master}" data-vol="master" /></div>
          <div class="setting-row"><label>Volume musique : <b>${Math.round(s.volumes.music * 100)} %</b></label><input type="range" min="0" max="1" step="0.05" value="${s.volumes.music}" data-vol="music" /></div>
          <div class="setting-row"><label>Volume effets : <b>${Math.round(s.volumes.sfx * 100)} %</b></label><input type="range" min="0" max="1" step="0.05" value="${s.volumes.sfx}" data-vol="sfx" /></div>

          <div class="section-title">Contrôles</div>
          <div class="setting-row"><label>Sensibilité de la souris : <b>${Number(s.sensitivity).toFixed(1)}</b></label><input type="range" min="0.3" max="2.5" step="0.1" value="${s.sensitivity}" data-set="sensitivity" /></div>
          <div class="alloc-hint">Cliquez sur une touche puis appuyez sur la nouvelle touche (Échap pour annuler). Clavier QWERTZ : ZQSD (touche Z physique) ou WASD, flèches et souris fonctionnent par défaut ; double-tap sur une direction = esquive. Souris : clic gauche = attaque (maintenir = attaque chargée), clic droit = garde (mêlée) ou visée (distance).</div>
        </div>
        <div class="char-card">
          <div class="section-title">Configuration des touches</div>
          <div class="key-list">${bindRows}</div>
          <div class="setting-actions"><button class="btn btn-small" id="reset-bindings">Réinitialiser les touches</button></div>
          <div class="section-title" style="margin-top:14px">Actions de base</div>
          <div class="controls-help">
            <div><b>ZQSD / WASD</b><span>Déplacement (clavier QWERTZ : ZQSD ou WASD)</span></div>
            <div><b>Souris</b><span>Caméra • molette = zoom</span></div>
            <div><b>Clic gauche</b><span>Attaque légère (combo) • maintenir = attaque chargée</span></div>
            <div><b>Clic droit</b><span>Blocage / parade (mêlée) • visée (distance)</span></div>
            <div><b>X</b><span>Attaque lourde immédiate</span></div>
            <div><b>Espace / Maj / A</b><span>Saut / Sprint / Esquive (invincibilité)</span></div>
            <div><b>E / F</b><span>Interagir / interaction secondaire (récolte rapide)</span></div>
            <div><b>1-4 / 5 / V / R</b><span>Compétences / sort familial / ultime de style / ultime</span></div>
            <div><b>6-9</b><span>Sorts équipés</span></div>
            <div><b>Tab / C / B / J / M</b><span>Inventaire / Personnage / Roll / Journal / Carte</span></div>
            <div><b>Espace</b><span>Passer une cinématique</span></div>
            <div><b>Échap</b><span>Pause, fermeture des menus (ou passer une cinématique)</span></div>
          </div>
        </div>
      </div>`;
    // qualité
    this.contentEl.querySelectorAll('[data-quality]').forEach(el => {
      el.onclick = () => { g.changeQuality(el.dataset.quality); this.render(); };
    });
    // toggles
    this.contentEl.querySelectorAll('[data-toggle]').forEach(el => {
      el.onclick = () => {
        const k = el.dataset.toggle;
        s[k] = !s[k];
        g.applySettings();
        this.render();
      };
    });
    // sliders
    this.contentEl.querySelectorAll('[data-set]').forEach(el => {
      el.oninput = () => {
        const k = el.dataset.set;
        s[k] = parseFloat(el.value);
        const lbl = el.closest('.setting-row').querySelector('label b');
        if (lbl) lbl.textContent = k === 'sensitivity' ? s[k].toFixed(1) : s[k];
        g.applySettings(true);
        if (k === 'sensitivity') { /* pas de re-rendu pour garder le curseur */ }
      };
      el.onchange = () => { this.render(); };
    });
    this.contentEl.querySelectorAll('[data-vol]').forEach(el => {
      el.oninput = () => {
        const k = el.dataset.vol;
        s.volumes[k] = parseFloat(el.value);
        const lbl = el.closest('.setting-row').querySelector('label b');
        if (lbl) lbl.textContent = Math.round(s.volumes[k] * 100) + ' %';
        g.applySettings(true);
      };
      el.onchange = () => { g.audio.sfx('ui'); this.render(); };
    });
    // touches
    this.contentEl.querySelectorAll('[data-bind]').forEach(el => {
      el.onclick = () => {
        if (!input) return;
        if (input.captureNext) { input.captureNext = null; this.render(); return; }
        input.captureNext = el.dataset.bind;
        this.render();
      };
    });
    if (input) {
      input.onCapture = (action, code) => {
        if (!this.isOpen() || this.tab !== 'settings') return;
        if (code) { g.audio.sfx('ui'); g.ui.rebuildSkillBar(); g.ui._trackerDirty = true; }
        this.render();
      };
    }
    const reset = this.contentEl.querySelector('#reset-bindings');
    if (reset) reset.onclick = () => { input.resetBindings(); g.ui.rebuildSkillBar(); g.ui.notify('Touches réinitialisées.', '#8fe08a'); this.render(); };
  }

  // ============================================================ SAUVEGARDE
  _renderSave() {
    const g = this.game, save = g.save;
    const slots = save.getAllSlots();
    const cur = g.state === 'playing';
    const rows = slots.map(s => {
      const fam = s.family ? getFamily(s.family) : null;
      const style = s.style ? STYLES[s.style] : null;
      const reg = s.region ? REGIONS[s.region] : null;
      const isCur = save.currentSlot === s.slot;
      const confirmLoad = this._confirmKey === 'load_' + s.slot;
      const confirmDel = this._confirmKey === 'del_' + s.slot;
      return `<div class="save-row ${s.empty ? 'empty' : ''} ${isCur ? 'current' : ''}">
        <div class="slot-head"><span class="slot-num">Emplacement ${s.slot + 1}${isCur && cur ? ' • actif' : ''}</span><span class="slot-date">${s.empty ? 'Vide' : new Date(s.savedAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>
        ${s.empty ? '<div class="slot-empty">Aucune sauvegarde.</div>' : `<div class="slot-info"><div class="slot-name">${esc(s.name)} <span class="lv">Niv. ${s.level}</span></div><div class="slot-meta">${style ? esc(style.name) : '—'} • ${fam ? esc(fam.name) : 'Aucune famille'} • ${reg ? esc(reg.name) : '—'}${isCur && cur ? ' • ' + Math.round((g.save.player.playtime || 0) / 60) + ' min' : ''}</div></div>`}
        <div class="slot-actions">
          ${cur ? `<button class="btn btn-small btn-primary" data-save-slot="${s.slot}">Sauvegarder ici</button>` : ''}
          ${!s.empty ? `<button class="btn btn-small ${confirmLoad ? 'btn-danger' : ''}" data-load-slot="${s.slot}">${confirmLoad ? 'Confirmer : charger (progression actuelle perdue)' : 'Charger'}</button>` : ''}
          ${!s.empty ? `<button class="btn btn-small" data-export-slot="${s.slot}">Exporter</button>` : ''}
          ${!s.empty ? `<button class="btn btn-small ${confirmDel ? 'btn-danger' : ''}" data-del-slot="${s.slot}">${confirmDel ? 'Confirmer la suppression' : 'Supprimer'}</button>` : ''}
        </div>
      </div>`;
    }).join('');
    this.contentEl.innerHTML = `
      <div class="save-layout">
        <div class="char-card">
          <div class="section-title">Emplacements de sauvegarde</div>
          ${rows}
          ${cur ? `<div class="setting-actions"><button class="btn btn-primary" id="save-now">Sauvegarder maintenant (emplacement ${save.currentSlot + 1})</button><span class="alloc-hint">Sauvegarde automatique : ${g.settings.autoSave ? 'activée (toutes les 45 s et aux événements clés)' : 'désactivée'} • Dernière : ${this._lastSavedText()}</span></div>` : ''}
          <div class="section-title">Exporter / Importer</div>
          <div class="alloc-hint">Copiez le code d’une sauvegarde exportée pour la conserver ou la transférer. Collez un code puis choisissez l’emplacement cible pour l’importer.</div>
          <textarea id="menu-export-code" class="code-box" readonly placeholder="Code de la sauvegarde exportée…"></textarea>
          <div class="import-row">
            <select id="menu-import-slot"><option value="0">Emplacement 1</option><option value="1">Emplacement 2</option><option value="2">Emplacement 3</option></select>
            <button class="btn btn-small" id="menu-copy-export" disabled>Copier le code</button>
          </div>
          <textarea id="menu-import-code" class="code-box" placeholder="Collez ici un code de sauvegarde à importer…" spellcheck="false"></textarea>
          <div class="setting-actions"><button class="btn btn-small" id="menu-import-btn">Importer dans l’emplacement choisi</button></div>
        </div>
      </div>`;
    this.contentEl.querySelectorAll('[data-save-slot]').forEach(el => {
      el.onclick = () => { g.save.saveToSlot(parseInt(el.dataset.saveSlot, 10)); this.render(); };
    });
    const saveNow = this.contentEl.querySelector('#save-now');
    if (saveNow) saveNow.onclick = () => { g.save.saveToSlot(g.save.currentSlot); this.render(); };
    this.contentEl.querySelectorAll('[data-load-slot]').forEach(el => {
      el.onclick = () => {
        const slot = parseInt(el.dataset.loadSlot, 10);
        if (cur && !this._needConfirm('load_' + slot)) return;
        this._confirmKey = null;
        this.close();
        g.loadFromSlot(slot);
      };
    });
    this.contentEl.querySelectorAll('[data-export-slot]').forEach(el => {
      el.onclick = () => {
        const slot = parseInt(el.dataset.exportSlot, 10);
        const code = g.save.exportSlot(slot);
        const ta = this.contentEl.querySelector('#menu-export-code');
        if (code && ta) {
          ta.value = code; ta.focus(); ta.select();
          try { if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {}); } catch (e) { /* ignore */ }
          const cp = this.contentEl.querySelector('#menu-copy-export');
          if (cp) { cp.disabled = false; cp.onclick = () => { try { navigator.clipboard.writeText(ta.value); } catch (e) { /* ignore */ } g.ui.notify('Code copié dans le presse-papiers.', '#8fe08a'); }; }
          g.ui.notify('Sauvegarde exportée (code affiché ci-dessous).', '#8fe08a');
        }
      };
    });
    this.contentEl.querySelectorAll('[data-del-slot]').forEach(el => {
      el.onclick = () => {
        const slot = parseInt(el.dataset.delSlot, 10);
        if (!this._needConfirm('del_' + slot)) return;
        g.save.deleteSlot(slot);
        g.ui.notify('Sauvegarde supprimée.', 'warn');
        this.render();
      };
    });
    const imp = this.contentEl.querySelector('#menu-import-btn');
    if (imp) imp.onclick = () => {
      const code = this.contentEl.querySelector('#menu-import-code').value;
      const slot = parseInt(this.contentEl.querySelector('#menu-import-slot').value, 10) || 0;
      const data = g.save.importData(code);
      if (!data) { g.ui.notify('Code de sauvegarde invalide.', 'warn'); g.audio.sfx('error'); return; }
      if (g.save.saveImportedToSlot(slot, data)) { g.ui.notify('Sauvegarde importée dans l’emplacement ' + (slot + 1), '#8fe08a'); g.audio.sfx('quest'); this.render(); }
      else g.ui.notify('Impossible d’écrire la sauvegarde.', 'warn');
    };
  }

  saveNow() {
    if (!this.isOpen() || this.tab !== 'save') return;
    this.game.save.saveToSlot(this.game.save.currentSlot);
    this.render();
  }

  _lastSavedText() {
    try { const t = this.game._lastSavedAt; if (!t) return 'jamais'; return new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) { return '—'; }
  }
}

function totalElemHtml(elem) {
  if (!elem) return '';
  const parts = [];
  for (const [el, v] of Object.entries(elem)) if (v) parts.push(`${ELEMENTS[el] ? ELEMENTS[el].icon + ' ' + ELEMENTS[el].name : el} +${Math.round(v * 100)} %`);
  return parts.map(p => `<div class="wide-el"><span>Bonus élémentaire</span><b>${p}</b></div>`).join('');
}

function passiveText(p) {
  const map = {
    backstab: (v) => `Attaques dans le dos : +${Math.round((v - 1) * 100)} % de dégâts`,
    lifesteal: (v) => `Vol de vie : ${Math.round(v * 100)} % des dégâts infligés`,
    spellBonus: (v) => `Puissance des sorts : +${Math.round(v * 100)} %`,
    moveSpeed: (v) => `Vitesse de déplacement : +${Math.round(v * 100)} %`,
    blockBonus: (v) => `Blocage renforcé : +${Math.round(v * 100)} % de réduction des dégâts`,
    aoe: (v) => `Zone d’effet des compétences : +${Math.round(v * 100)} %`,
    guardBreak: (v) => `Brise-garde : +${Math.round(v * 100)} % de dégâts contre les gardes`,
    healOnHit: (v) => `Soin à chaque coup : ${Math.round(v * 100)} % des PV maximum (faible probabilité)`,
    manaCostReduction: (v) => `Coût des sorts : -${Math.round(v * 100)} %`,
    critMultBonus: (v) => `Dégâts critiques : +${Math.round(v * 100)} %`,
    chargeBonus: (v) => `Attaques chargées : +${Math.round(v * 100)} % de puissance`,
    dodgeIvs: (v) => `Fenêtre d’invincibilité de l’esquive : +${(v).toFixed(2)} s`,
    shieldBlock: (v) => `Garde au bouclier : +${Math.round(v * 100)} % de réduction`,
  };
  const parts = [];
  for (const [k, v] of Object.entries(p || {})) {
    if (map[k]) parts.push(map[k](v));
  }
  return parts.join(' • ') || 'Aucun effet passif.';
}

function keyLabel(code) {
  if (!code) return '—';
  // Clavier QWERTZ : les codes physiques KeyY / KeyZ sont inversés par rapport aux lettres imprimées.
  if (code === 'KeyY') return 'Z';
  if (code === 'KeyZ') return 'Y';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  const map = { Space: 'Espace', ShiftLeft: 'Maj G', ShiftRight: 'Maj D', ControlLeft: 'Ctrl G', ControlRight: 'Ctrl D', AltLeft: 'Alt G', AltRight: 'Alt D', Tab: 'Tab', Escape: 'Échap', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Entrée', Backspace: 'Retour', CapsLock: 'Verr. Maj' };
  if (map[code]) return map[code];
  if (code.startsWith('Mouse')) return { Mouse0: 'Clic G', Mouse1: 'Clic M', Mouse2: 'Clic D' }[code] || code;
  return code;
}
