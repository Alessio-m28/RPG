// Arcane Realms — Interface : HUD, notifications, dégâts flottants, boss, dialogue, pause, écran-titre

import { xpToNext } from '../systems/Progression.js';
import { ELEMENTS } from '../magic/Elements.js';
import { getStyle } from '../combat/CombatStyles.js';
import { getFamily } from '../families/Families.js';
import { REGIONS } from '../world/Regions.js';
import { DUNGEONS } from '../world/Structures.js';
import { drawMinimap } from './MapView.js';
import { Menus } from './Menus.js';

const hexCss = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');
const $ = (id) => document.getElementById(id);

function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export class UI {
  constructor(game) {
    this.game = game;
    this.dialogueOpen = false;
    this.pauseOpen = false;
    this.deathOpen = false;
    this.victoryOpen = false;
    this.skillSlots = [];
    this._notifyCount = 0;
    this._bossBarUntil = 0;
    this._minimapT = 0;
    this._trackerT = 0;
    this._trackerDirty = true;
    this._buffsSig = '';
    this._buffsT = 0;
    this._fps = { frames: 0, t: 0, value: 60 };
    this._lastPrompt = null;
    this._killfeed = [];
    this._titleSlotsBuilt = false;
    this.onModalChanged = null;

    this.hud = $('hud');
    this.damageLayer = $('damage-layer');
    this.notifEl = $('notifications');
    this.promptEl = $('prompt');
    this.crosshairEl = $('crosshair');
    this.bossBar = $('boss-bar');
    this.bossName = $('boss-name');
    this.bossPhase = $('boss-phase');
    this.bossFill = $('boss-hp-fill');
    this.dialogueBox = $('dialogue-box');
    this.pauseOverlay = $('pause-overlay');
    this.deathOverlay = $('death-overlay');
    this.victoryOverlay = $('victory-overlay');
    this.titleScreen = $('title-screen');
    this.loadingScreen = $('loading-screen');
    this.creationHost = $('creation-screen');

    this._bindStatic();
    this.menus = new Menus(this, game);
    this._bindEvents();
  }

  // ------------------------------------------------------------ ÉVÉNEMENTS
  _bindEvents() {
    const ev = this.game.events;
    ev.on('questsChanged', () => { this._trackerDirty = true; });
    ev.on('mainStageChanged', () => { this._trackerDirty = true; });
    ev.on('styleChanged', () => { this.rebuildSkillBar(); this._trackerDirty = true; });
    ev.on('spellsChanged', () => this.rebuildSkillBar());
    ev.on('spellLearned', () => this.rebuildSkillBar());
    ev.on('familyChanged', () => { this.rebuildSkillBar(); this._trackerDirty = true; });
    ev.on('pendingCleared', () => this.rebuildSkillBar());
    ev.on('styleMasteryUp', () => this.rebuildSkillBar());
    ev.on('levelUp', () => { this.rebuildSkillBar(); this.levelUpFlash(); });
    ev.on('regionChanged', (p) => {
      const reg = REGIONS[p.to];
      if (reg) this._bigBanner(reg.name, reg.tagline, reg.uiColor);
    });
    ev.on('regionDiscovered', (p) => {
      const reg = REGIONS[p.region];
      if (reg) this.notify(`Nouvelle région découverte : ${reg.name}`, reg.uiColor);
    });
  }

  _bindStatic() {
    const g = this.game;
    $('btn-new-game').onclick = () => { g.audio.sfx('ui'); if (this.onNewGame) this.onNewGame(); };
    $('btn-continue').onclick = () => { g.audio.sfx('ui'); this._toggleSlots(true); };
    $('btn-title-settings').onclick = () => { g.audio.sfx('ui'); this.menus.open('settings'); };
    $('btn-slots-close').onclick = () => { g.audio.sfx('close'); this._toggleSlots(false); };
    $('pause-resume').onclick = () => { g.audio.sfx('ui'); this.closePause(); };
    $('pause-save').onclick = () => { g.audio.sfx('ui'); g.saveGame(); };
    $('pause-settings').onclick = () => { g.audio.sfx('ui'); this.closePause(true); this.menus.open('settings'); };
    $('pause-title').onclick = () => { g.audio.sfx('ui'); this.closePause(true); g.autosave(true); g.returnToTitle(); };
    $('death-respawn').onclick = () => { g.audio.sfx('ui'); this.hideDeath(); g.respawnPlayer(); };
    $('death-title').onclick = () => { g.audio.sfx('ui'); this.hideDeath(); g.returnToTitle(); };
    $('victory-continue').onclick = () => { g.audio.sfx('ui'); this.hideVictory(); };
  }

  // ------------------------------------------------------------ ÉCRANS
  setLoading(progress, text) {
    const fill = $('loading-fill'), label = $('loading-text');
    if (fill) fill.style.width = `${Math.round(progress * 100)}%`;
    if (label && text) label.textContent = text;
  }
  hideLoading() { this.loadingScreen.classList.add('hidden'); }
  showTitle() {
    this.titleScreen.classList.remove('hidden');
    this.creationHost.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this._toggleSlots(false);
    this.refreshTitle();
  }
  refreshTitle() {
    const any = this.game.save && this.game.save.hasAnySave ? this.game.save.hasAnySave() : this.game.save.hasAnySave();
    const btn = $('btn-continue');
    btn.disabled = !any;
    const sub = $('title-slot-summary');
    if (sub) {
      const slots = this.game.save.getAllSlots().filter(s => !s.empty);
      sub.textContent = slots.length ? `${slots.length} sauvegarde${slots.length > 1 ? 's' : ''} locale${slots.length > 1 ? 's' : ''}` : 'Aucune sauvegarde';
    }
    const best = this.game.save.getAllSlots().filter(s => !s.empty).sort((a, b) => b.savedAt - a.savedAt)[0];
    const quick = $('btn-continue-quick');
    if (quick) {
      if (best) {
        quick.classList.remove('hidden');
        quick.textContent = `▶ Reprendre : ${best.name} — Niv. ${best.level}`;
        quick.onclick = () => { this.game.audio.sfx('ui'); if (this.onContinue) this.onContinue(best.slot); };
      } else quick.classList.add('hidden');
    }
  }
  hideTitle() { this.titleScreen.classList.add('hidden'); }
  showHUD() { this.hud.classList.remove('hidden'); this.rebuildSkillBar(); this._trackerDirty = true; }

  _toggleSlots(show) {
    const p = $('title-slots');
    if (show) { this.renderTitleSlots(); p.classList.remove('hidden'); }
    else p.classList.add('hidden');
  }

  renderTitleSlots() {
    const g = this.game;
    const host = $('title-slots-list');
    if (!host) return;
    host.innerHTML = '';
    const slots = g.save.getAllSlots();
    for (const s of slots) {
      const row = document.createElement('div');
      row.className = 'slot-row' + (s.empty ? ' empty' : '');
      const fam = s.family ? getFamily(s.family) : null;
      const style = s.style ? getStyle(s.style) : null;
      const reg = s.region ? REGIONS[s.region] : null;
      row.innerHTML = `
        <div class="slot-head"><span class="slot-num">Emplacement ${s.slot + 1}</span><span class="slot-date">${s.empty ? 'Vide' : fmtDate(s.savedAt)}</span></div>
        ${s.empty ? '<div class="slot-empty">Aucune sauvegarde dans cet emplacement.</div>' : `
          <div class="slot-info">
            <div class="slot-name">${escapeHtml(s.name)} <span class="lv">Niv. ${s.level}</span></div>
            <div class="slot-meta">${style ? style.name : '—'} • ${fam ? fam.name : 'Aucune famille'} • ${reg ? reg.name : '—'} • ${fmtTime(s.playtime)}</div>
          </div>`}
        <div class="slot-actions"></div>
      `;
      const actions = row.querySelector('.slot-actions');
      const mk = (label, cls, fn, disabled) => {
        const b = document.createElement('button');
        b.className = 'btn btn-small ' + (cls || '');
        b.textContent = label; b.disabled = !!disabled;
        b.onclick = () => { g.audio.sfx('ui'); fn(); };
        actions.appendChild(b);
        return b;
      };
      if (!s.empty) {
        mk('▶ Jouer', 'btn-primary', () => { if (this.onContinue) this.onContinue(s.slot); });
        mk('Exporter', '', () => this._exportSlot(s.slot));
        let confirm = false, timer = 0;
        const del = mk('Supprimer', 'btn-danger', () => {
          if (!confirm) { confirm = true; del.textContent = 'Confirmer la suppression'; clearTimeout(timer); timer = setTimeout(() => { confirm = false; del.textContent = 'Supprimer'; }, 3500); return; }
          g.save.deleteSlot(s.slot);
          this.notify('Sauvegarde supprimée.', 'warn');
          this.renderTitleSlots(); this.refreshTitle();
        });
      }
      host.appendChild(row);
    }
    // import
    const imp = $('title-import');
    if (imp) {
      imp.innerHTML = `
        <div class="import-row">
          <select id="import-slot"><option value="0">Emplacement 1</option><option value="1">Emplacement 2</option><option value="2">Emplacement 3</option></select>
          <button class="btn btn-small" id="import-btn">Importer le code</button>
        </div>
        <textarea id="import-code" placeholder="Collez ici un code de sauvegarde exporté (base64)…" spellcheck="false"></textarea>
      `;
      imp.querySelector('#import-btn').onclick = () => {
        const code = imp.querySelector('#import-code').value;
        const slot = parseInt(imp.querySelector('#import-slot').value, 10) || 0;
        const data = g.save.importData(code);
        if (!data) { this.notify('Code de sauvegarde invalide.', 'warn'); g.audio.sfx('error'); return; }
        if (g.save.saveImportedToSlot(slot, data)) {
          this.notify('Sauvegarde importée dans l’emplacement ' + (slot + 1), '#8fe08a');
          g.audio.sfx('quest');
          this.renderTitleSlots(); this.refreshTitle();
        } else this.notify('Impossible d’écrire la sauvegarde.', 'warn');
      };
    }
  }

  _exportSlot(slot) {
    const g = this.game;
    const code = g.save.exportSlot(slot);
    if (!code) { this.notify('Aucune sauvegarde à exporter.', 'warn'); return; }
    const box = $('title-export-box'), ta = $('title-export-code');
    if (box && ta) {
      box.classList.remove('hidden');
      ta.value = code;
      ta.focus(); ta.select();
      try { if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => {}).catch(() => {}); } catch (e) { /* ignore */ }
      this.notify('Code de sauvegarde copié (ou sélectionné ci-dessous).', '#8fe08a');
    }
  }

  // ------------------------------------------------------------ NOTIFICATIONS
  notify(text, color) {
    const el = document.createElement('div');
    el.className = 'notif' + (color === 'warn' ? ' notif-warn' : '');
    if (color && color !== 'warn') el.style.borderLeftColor = color;
    el.innerHTML = `<span class="notif-mark"${color && color !== 'warn' ? ` style="color:${color}"` : ''}>✦</span><span>${escapeHtml(text)}</span>`;
    this.notifEl.appendChild(el);
    while (this.notifEl.children.length > 6) this.notifEl.removeChild(this.notifEl.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 4200);
  }

  _bigBanner(title, sub, color) {
    const el = $('region-banner');
    if (!el) return;
    el.innerHTML = `<div class="rb-title" style="color:${color || '#ffd27a'}">${escapeHtml(title)}</div><div class="rb-sub">${escapeHtml(sub || '')}</div>`;
    el.classList.remove('hidden');
    el.classList.remove('play');
    void el.offsetWidth;
    el.classList.add('play');
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => el.classList.add('hidden'), 3400);
  }

  levelUpFlash() {
    const el = $('levelup-flash');
    if (!el) return;
    el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
  }

  flashDamage() {
    if (this.game.postfx) this.game.postfx.pulseDamage(0.95);
    const el = $('hurt-vignette');
    if (el) { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); }
  }

  // ------------------------------------------------------------ DÉGÂTS FLOTTANTS
  _project(pos) {
    const cam = this.game.camera;
    if (!cam) return null;
    const v = pos.clone().project(cam);
    if (v.z > 1.05 || v.z < -1) return null;
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  }
  damageNumber(pos, text, cls = 'normal') {
    if (!this.game.settings.showDamage || !this.damageLayer) return;
    const p = this._project(pos);
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'dmg-num dmg-' + cls;
    el.textContent = text;
    const jx = (Math.random() - 0.5) * 46, jy = (Math.random() - 0.5) * 22;
    el.style.left = `${p.x + jx}px`; el.style.top = `${p.y + jy}px`;
    this.damageLayer.appendChild(el);
    while (this.damageLayer.children.length > 70) this.damageLayer.removeChild(this.damageLayer.firstChild);
    setTimeout(() => el.remove(), 1000);
  }
  floatingText(pos, text, cls = '') {
    const p = this._project(pos);
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'float-text ft-' + cls;
    el.textContent = text;
    el.style.left = `${p.x}px`; el.style.top = `${p.y - 16}px`;
    this.damageLayer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }

  // ------------------------------------------------------------ BARRE DE BOSS
  setBossBar(e) {
    if (!e || !e.alive) { this.clearBossBar(); return; }
    this.bossBar.classList.remove('hidden');
    const nm = e.name + (e.bossDef ? '' : ' — Niv. ' + e.level);
    const ph = `Phase ${e.phase || 1}/${(e.bossDef && e.bossDef.phases) || 1}`;
    if (this.bossName.textContent !== nm) this.bossName.textContent = nm;
    if (this.bossPhase.textContent !== ph) this.bossPhase.textContent = ph;
    const pct = Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100));
    this.bossFill.style.width = pct + '%';
    this.bossFill.classList.toggle('boss-low', pct < 30);
    this._bossBarUntil = this.game.time + 0.4;
  }
  clearBossBar() {
    this.bossBar.classList.add('hidden');
    this._bossBarUntil = 0;
  }

  // ------------------------------------------------------------ INVITE D'INTERACTION
  setPrompt(html) {
    if (html === this._lastPrompt) return;
    this._lastPrompt = html;
    if (!html) { this.promptEl.classList.add('hidden'); return; }
    this.promptEl.classList.remove('hidden');
    this.promptEl.innerHTML = html;
  }

  // ------------------------------------------------------------ DIALOGUE
  beginDialogue(npcId) {
    const dlg = this.game.quests.getDialogue(npcId);
    if (!dlg) return;
    this.game.audio.sfx('open');
    this.openDialogue(dlg);
    if (!this.dialogueOpen) { this.dialogueOpen = true; this._modalChanged(); }
  }
  openDialogue(dlg) {
    if (!dlg) { this.closeDialogue(); return; }
    this.dialogueOpen = true;
    this.dialogueBox.classList.remove('hidden');
    this.dialogueBox.style.setProperty('--npc-color', dlg.color || '#8a6a3a');
    $('dialogue-name').textContent = dlg.name || '';
    $('dialogue-title').textContent = dlg.title || '';
    const linesEl = $('dialogue-lines');
    linesEl.innerHTML = '';
    for (const line of dlg.lines || []) {
      const p = document.createElement('p');
      p.textContent = line;
      linesEl.appendChild(p);
    }
    const optsEl = $('dialogue-options');
    optsEl.innerHTML = '';
    for (const opt of dlg.options || []) {
      const b = document.createElement('button');
      b.className = 'dialogue-opt' + (opt.action === 'close' ? ' opt-close' : '');
      b.textContent = opt.label;
      b.onclick = () => { this.game.audio.sfx('ui'); this._dialogueAction(opt.action); };
      optsEl.appendChild(b);
    }
  }
  _dialogueAction(action) {
    if (action === 'close') { this.closeDialogue(); return; }
    let next = null;
    try { next = this.game.quests.handleDialogueAction(action); } catch (e) { console.error(e); }
    if (next) { this.openDialogue(next); this._trackerDirty = true; }
    else this.closeDialogue();
  }
  closeDialogue() {
    if (!this.dialogueOpen) { this.dialogueBox.classList.add('hidden'); return; }
    this.dialogueOpen = false;
    this.dialogueBox.classList.add('hidden');
    this.game.audio.sfx('close');
    this._modalChanged();
  }

  // ------------------------------------------------------------ PAUSE / MORT / VICTOIRE
  openPause() {
    if (this.pauseOpen) return;
    this.pauseOpen = true;
    this.pauseOverlay.classList.remove('hidden');
    this._modalChanged();
  }
  closePause(silent = false) {
    if (!this.pauseOpen) return;
    this.pauseOpen = false;
    this.pauseOverlay.classList.add('hidden');
    if (!silent) this._modalChanged();
  }
  showDeath() {
    if (this.deathOpen) return;
    this.deathOpen = true;
    const p = this.game.player;
    $('death-stats').textContent = `Niveau ${this.game.save.player.level} • ${this.game.save.player.kills || 0} ennemis vaincus • ${this.game.world.getRegion(this.game.save.player.pos.x, this.game.save.player.pos.z).name}`;
    this.deathOverlay.classList.remove('hidden');
  }
  hideDeath() { this.deathOpen = false; this.deathOverlay.classList.add('hidden'); }
  showVictory() {
    if (this.victoryOpen) return;
    this.victoryOpen = true;
    const pl = this.game.save.player;
    $('victory-stats').innerHTML = `
      <div><b>${escapeHtml(pl.name)}</b> — Niveau ${pl.level}</div>
      <div>Ennemis vaincus : ${pl.kills || 0}</div>
      <div>Style : ${getStyle(pl.styleId).name} (maîtrise ${this.game.getStats().styleLevel})</div>
      <div>Famille : ${this.game.roll.getCurrentFamily() ? this.game.roll.getCurrentFamily().name : 'Aucune'}</div>
      <div>Temps de jeu : ${fmtTime(pl.playtime)}</div>
    `;
    this.victoryOverlay.classList.remove('hidden');
    this.game.audio.sfx('victory');
  }
  hideVictory() { this.victoryOpen = false; this.victoryOverlay.classList.add('hidden'); }

  _modalChanged() {
    if (this.onModalChanged) this.onModalChanged(this.isModalOpen());
  }
  isModalOpen() {
    return this.dialogueOpen || this.pauseOpen || this.deathOpen || this.victoryOpen || (this.menus && this.menus.isOpen());
  }

  // ------------------------------------------------------------ BARRE DE COMPÉTENCES
  rebuildSkillBar() {
    const bar = $('skillbar');
    if (!bar) return;
    const g = this.game;
    const combat = g.combat, magic = g.magic, roll = g.roll;
    const style = combat ? combat.style : getStyle(g.save.player.styleId);
    const fam = roll ? roll.getCurrentFamily() : null;
    const stats = g.getStats();
    const input = g.input;
    const L = (a) => (input ? input.label(a) : '?');
    const defs = [];
    const styleCss = hexCss(style.color);
    const icons = ['⚔', '✹', '✦', '❖'];
    style.skills.forEach((sk, i) => {
      defs.push({
        key: 'skill' + (i + 1), keyLabel: L('skill' + (i + 1)), glyph: icons[i], name: sk.name, sub: `${sk.cd} s`,
        locked: stats.styleLevel < sk.lvl, lockText: 'Nv.' + sk.lvl, cd: combat ? combat.getCooldown('skill' + (i + 1)) : 0, cdMax: sk.cd,
        color: styleCss, title: `${sk.name} — ${sk.desc} (cooldown ${sk.cd} s)`, group: 0,
      });
    });
    defs.push({
      key: 'familyActive', keyLabel: L('familyActive'), glyph: '✧', name: fam ? fam.active.name : 'Sort familial',
      sub: fam ? `${fam.active.cd} s` : 'Aucune famille', locked: !fam, lockText: '—',
      cd: combat ? combat.getCooldown('familyActive') : 0, cdMax: fam ? fam.active.cd : 1,
      color: fam ? hexCss(fam.color) : '#777', title: fam ? `${fam.active.name} — ${fam.active.desc}` : 'Équipez une famille (menu Roll)', group: 1,
    });
    defs.push({
      key: 'styleUlt', keyLabel: L('styleUlt'), glyph: '◈', name: style.ult.name, sub: 'Ultime', locked: false, lockText: '',
      cd: combat ? combat.getCooldown('styleUlt') : 0, cdMax: style.ult.cd, color: styleCss, title: `${style.ult.name} — ${style.ult.desc}`, group: 2,
    });
    defs.push({
      key: 'ultimate', keyLabel: L('ultimate'), glyph: '★', name: fam ? fam.ultimate.name : style.ult.name, sub: fam ? `${fam.ultimate.cd} s` : 'Ultime',
      locked: false, lockText: '', cd: combat ? combat.getCooldown('ultimate') : 0, cdMax: fam ? fam.ultimate.cd : style.ult.cd,
      color: fam ? hexCss(fam.color) : '#ffd27a', title: fam ? `${fam.ultimate.name} — ${fam.ultimate.desc}` : `${style.ult.name} — équipez une famille pour un ultime dédié`, group: 2,
    });
    const equipped = magic ? magic.equippedSpells() : [];
    for (let i = 0; i < 4; i++) {
      const e = equipped[i];
      const elDef = e ? ELEMENTS[e.element] : null;
      defs.push({
        key: 'spell' + (i + 1), keyLabel: L('spell' + (i + 1)), glyph: e ? elDef.icon : '·', name: e ? e.spell.name : 'Libre',
        sub: e ? `${e.spell.mana} PM` : '—', locked: !e, lockText: '',
        cd: e ? (magic.cooldowns[e.spell.id] || 0) : 0, cdMax: e ? e.spell.cd : 1,
        color: e ? elDef.css : '#555', title: e ? `${e.spell.name} — ${e.spell.desc} (${e.spell.mana} PM, ${e.spell.cd} s)` : 'Emplacement libre (menu Magie)', group: 3,
      });
    }
    bar.innerHTML = '';
    this.skillSlots = [];
    let lastGroup = -1;
    for (const d of defs) {
      if (lastGroup !== -1 && d.group !== lastGroup) {
        const sep = document.createElement('div'); sep.className = 'skill-sep'; bar.appendChild(sep);
      }
      lastGroup = d.group;
      const slot = document.createElement('div');
      slot.className = 'skill-slot' + (d.locked ? ' locked' : '');
      slot.style.setProperty('--slot-color', d.color);
      slot.title = d.title || d.name;
      slot.innerHTML = `
        <div class="slot-glyph">${d.glyph}</div>
        <div class="slot-cd"><span></span></div>
        <div class="slot-cdtext"></div>
        <div class="slot-key">${d.keyLabel}</div>
        <div class="slot-name">${escapeHtml(d.name)}</div>
        <div class="slot-lock">${d.locked ? escapeHtml(d.lockText || '') : ''}</div>
      `;
      bar.appendChild(slot);
      this.skillSlots.push({ el: slot, cd: slot.querySelector('.slot-cd'), cdText: slot.querySelector('.slot-cdtext'), def: d });
    }
  }

  // ------------------------------------------------------------ MISE À JOUR HUD
  update(dt) {
    const g = this.game, p = g.player;
    if (!p) return;
    const stats = g.getStats();

    // --- FPS
    this._fps.frames++;
    this._fps.t += dt;
    if (this._fps.t >= 0.5) {
      this._fps.value = Math.round(this._fps.frames / this._fps.t);
      this._fps.frames = 0; this._fps.t = 0;
      const fpsEl = $('hud-fps');
      if (fpsEl) {
        fpsEl.classList.toggle('hidden', !g.settings.showFps);
        fpsEl.textContent = `${this._fps.value} FPS`;
      }
    }

    // --- vitals
    const hpPct = Math.max(0, Math.min(100, (p.hp / stats.hpMax) * 100));
    $('hp-fill').style.width = hpPct + '%';
    $('hp-text').textContent = `${Math.ceil(Math.max(0, p.hp))} / ${stats.hpMax}`;
    const shPct = Math.max(0, Math.min(100, (p.shield / stats.hpMax) * 100));
    const shEl = $('shield-fill');
    shEl.style.width = shPct + '%';
    shEl.style.opacity = p.shield > 0 ? '0.9' : '0';
    $('mp-fill').style.width = Math.max(0, Math.min(100, (p.mp / stats.mpMax) * 100)) + '%';
    $('mp-text').textContent = `${Math.floor(Math.max(0, p.mp))} / ${stats.mpMax}`;
    $('sp-fill').style.width = Math.max(0, Math.min(100, (p.sp / stats.spMax) * 100)) + '%';
    $('sp-text').textContent = `${Math.floor(Math.max(0, p.sp))} / ${stats.spMax}`;
    $('char-level').textContent = g.save.player.level;
    const need = xpToNext(g.save.player.level);
    $('xp-fill').style.width = Math.max(0, Math.min(100, (g.save.player.xp / need) * 100)) + '%';
    const hpBar = $('hp-fill');
    hpBar.classList.toggle('low', p.hp / stats.hpMax < 0.3);

    // --- région / horloge
    const region = REGIONS[g.world.getRegionId(p.position.x, p.position.z)] || REGIONS.aetheria;
    const rn = $('region-name');
    const rtxt = g.world.inDungeon ? 'Donjon' : region.name;
    if (rn.textContent !== rtxt) rn.textContent = rtxt;
    $('clock').textContent = (g.world.isNight() ? '☾ ' : '☀ ') + g.world.getClockText();

    // --- slots de compétences
    for (const s of this.skillSlots) {
      const d = s.def;
      let cd = d.cd;
      if (g.combat) {
        if (d.key === 'skill1' || d.key === 'skill2' || d.key === 'skill3' || d.key === 'skill4' || d.key === 'familyActive' || d.key === 'styleUlt' || d.key === 'ultimate') {
          cd = g.combat.getCooldown(d.key);
        }
      }
      if (d.key.startsWith('spell')) {
        const e = g.magic ? g.magic.equippedSpells()[parseInt(d.key.slice(5), 10) - 1] : null;
        cd = e ? (g.magic.cooldowns[e.spell.id] || 0) : 0;
        const cc = e ? ELEMENTS[e.element].css : '#555';
        if (s.el.style.getPropertyValue('--slot-color') !== cc) s.el.style.setProperty('--slot-color', cc);
      }
      const locked = d.key.startsWith('skill') && g.combat && g.combat.style ? g.combat.style.skills[parseInt(d.key.slice(5), 10) - 1] && stats.styleLevel < g.combat.style.skills[parseInt(d.key.slice(5), 10) - 1].lvl : d.locked;
      if (s.el.classList.contains('locked') !== !!locked) s.el.classList.toggle('locked', !!locked);
      if (cd > 0.05) {
        s.cd.style.height = Math.min(100, (cd / Math.max(0.1, d.cdMax)) * 100) + '%';
        s.cdText.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
      } else {
        s.cd.style.height = '0%';
        if (s.cdText.textContent) s.cdText.textContent = '';
      }
    }

    // --- buffs / statuts
    this._buffsT -= dt;
    if (this._buffsT <= 0) {
      this._buffsT = 0.2;
      this._updateBuffs(p);
    }

    // --- crosshair de visée
    if (this.crosshairEl) this.crosshairEl.classList.toggle('hidden', !(p.aiming && this.game.input && this.game.input.gameplayEnabled));

    // --- tracker de quêtes
    this._trackerT -= dt;
    if (this._trackerT <= 0 || this._trackerDirty) {
      this._trackerT = 0.6;
      if (this._trackerDirty) { this._trackerDirty = false; this._renderTracker(); }
    }

    // --- mini-carte
    this._minimapT -= dt;
    if (this._minimapT <= 0) {
      this._minimapT = 0.07;
      const cv = $('minimap');
      if (cv) drawMinimap(cv, g);
      const ml = $('minimap-label');
      if (ml) {
        let txt;
        if (g.world.inDungeon) txt = (DUNGEONS[g.world.inDungeon] && DUNGEONS[g.world.inDungeon].name) || 'Donjon';
        else {
          const rid = g.world.getRegionId(p.position.x, p.position.z);
          txt = rid === 'astral' ? 'Royaume Astral' : (REGIONS[rid] ? REGIONS[rid].name : '');
        }
        if (ml.textContent !== txt) ml.textContent = txt;
      }
    }

    // --- boss bar : expiration
    if (this._bossBarUntil && g.time > this._bossBarUntil) { this._bossBarUntil = 0; this.bossBar.classList.add('hidden'); }
  }

  _updateBuffs(p) {
    const host = $('buffs');
    if (!host) return;
    const g = this.game;
    const list = [];
    if (g.combat) for (const b of g.combat.buffs) list.push({ name: b.name, left: Math.max(0, b.until - g.time), kind: 'buff' });
    for (const k of Object.keys(p.status)) {
      const left = p.status[k];
      if (left > 0) list.push({ name: { burning: 'Brûlure', poison: 'Poison', bleed: 'Saignement', slow: 'Ralenti', frozen: 'Gelé', stun: 'Étourdi', shock: 'Électrocuté', wet: 'Mouillé', root: 'Enraciné', armorBreak: 'Armure brisée' }[k] || k, left, kind: 'debuff' });
    }
    const sig = list.map(b => b.name).join('|');
    if (sig !== this._buffsSig) {
      this._buffsSig = sig;
      host.innerHTML = '';
      this._buffEls = [];
      for (const b of list) {
        const el = document.createElement('div');
        el.className = 'buff-chip ' + b.kind;
        el.innerHTML = `<span class="buff-name">${escapeHtml(b.name)}</span><span class="buff-time"></span>`;
        host.appendChild(el);
        this._buffEls.push({ el, b });
      }
    }
    if (this._buffEls) for (const e of this._buffEls) { const t = e.el.querySelector('.buff-time'); if (t) t.textContent = e.b.left.toFixed(0) + 's'; }
  }

  _renderTracker() {
    const host = $('quest-tracker');
    if (!host || !this.game.quests) return;
    const list = this.game.quests.getTracker();
    const main = list.filter(q => q.id === 'main');
    const sides = list.filter(q => q.id !== 'main').slice(0, 4);
    const show = [...main, ...sides];
    host.innerHTML = show.map(q => `
      <div class="tracker-quest ${q.type === 'main' ? 'tracker-main' : q.type === 'bounty' ? 'tracker-bounty' : ''}">
        <div class="tracker-name">${q.type === 'main' ? '◆ ' : q.type === 'bounty' ? '⚑ ' : '◇ '}${escapeHtml(q.name)}</div>
        ${q.objectives.map(o => `<div class="tracker-obj ${o.done ? 'done' : ''}"><span>${o.done ? '✔' : '•'} ${escapeHtml(o.desc)}</span><b>${o.cur}/${o.max}</b></div>`).join('')}
      </div>
    `).join('');
  }
}

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
