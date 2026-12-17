// Arcane Realms — Noyau du jeu : boucle, états, monde, systèmes, sauvegardes, interactions

import * as THREE from '../vendor/three.module.js';
import { EventBus, clamp, rand, deepClone, uid } from './Utils.js';
import { Input } from './Input.js';
import { SaveSystem } from '../systems/Save.js';
import { PostFX } from './PostFX.js';
import { Cinematics } from './Cinematics.js';
import { createEnvMap } from '../gfx/Materials.js';
import AudioSystem from '../audio/Audio.js';
import { FX } from '../systems/FX.js';
import { World } from '../world/World.js';
import { Player } from '../player/Player.js';
import { CombatSystem } from '../combat/CombatSystem.js';
import { MagicSystem } from '../magic/MagicSystem.js';
import { Inventory } from '../inventory/Inventory.js';
import { RollSystem } from '../families/RollSystem.js';
import {
  Progression, createPlayerSave, createProgressSave, computeStats, xpToNext, DEFAULT_APPEARANCE,
} from '../systems/Progression.js';
import { EnemyManager } from '../enemies/EnemyManager.js';
import { QuestSystem } from '../quests/QuestSystem.js';
import { UI, escapeHtml } from '../ui/UI.js';
import { CreationScreen } from '../ui/Creation.js';
import { REGIONS, WORLD, getRegionId } from '../world/Regions.js';
import { POI_MARKERS, DUNGEONS } from '../world/Structures.js';
import { RESOURCES, ITEM_RARITIES, createConsumable, generateEquipment, EQUIP_SLOTS } from '../inventory/Items.js';
import { ELEMENT_IDS } from '../magic/Elements.js';

const tick = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));

function defaultWorldState() {
  return {
    openedChests: [], depleted: {}, visitedPOI: {}, towersLooted: {},
    discoveredRegions: ['aetheria'], regionId: 'aetheria', time: 0.30,
  };
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.events = new EventBus();
    this.time = 0;
    this.shakeAmt = 0;
    this.state = 'loading';
    this.version = 1;
    this._statsCache = null;
    this._dirty = false;
    this._autoT = 60;
    this._combatT = 0;
    this._audioKey = '';
    this._lastSavedAt = 0;
    this._nearest = null;
    this._poiT = 0;
    this._resT = 0;
    this._attractT = 0;
    this._lastT = 0;
    this._raf = 0;
  }

  // ============================================================ DÉMARRAGE
  async boot() {
    const setL = (p, t) => {
      const f = document.getElementById('loading-fill');
      const l = document.getElementById('loading-text');
      if (f) f.style.width = Math.round(p * 100) + '%';
      if (l && t) l.textContent = t;
    };
    try {
      setL(0.06, 'Chargement des paramètres locaux…'); await tick();
      this._initCore();
      setL(0.24, 'Éveil des systèmes de jeu…'); await tick();
      this._initSaveSystems();
      setL(0.42, 'Construction du monde ouvert…'); await tick();
      this._initWorld();
      setL(0.62, 'Apparition des créatures et des quêtes…'); await tick();
      this._initEntities();
      setL(0.8, 'Préparation de l’interface…'); await tick();
      this._initUI();
      setL(0.93, 'Ouverture des portes d’Aetheria…'); await tick();
      this._applyInitialSettings();
      this._applyData(this._defaultData({ name: 'Voyageur', appearance: DEFAULT_APPEARANCE, styleId: 'longsword' }));
      this.input.gameplayEnabled = false;
      this.state = 'title';
      this.audio.setScene('title', 'menu');
      this._audioKey = 'titlemenu';
      this.ui.hideLoading();
      this.ui.showTitle();
      this._start();
    } catch (err) {
      console.error(err);
      window.__BOOT_ERR__ = err && err.stack ? err.stack : String(err);
      const l = document.getElementById('loading-text');
      if (l) l.textContent = 'Erreur au chargement : ' + (err && err.message ? err.message : err);
    }
  }

  _initCore() {
    this.save = new SaveSystem(this);
    this.settings = this.save.settings;
    this.input = new Input(this.canvas);
    this.input.loadBindings();

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.settings.quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.settings.quality === 'low' ? 1 : this.settings.quality === 'medium' ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    try {
      this.scene.environment = createEnvMap(this.renderer);
      this.scene.environmentIntensity = 0.7;
    } catch (e) { console.warn('Env map indisponible :', e); }
    this.camera = new THREE.PerspectiveCamera(this.settings.fov || 65, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 1500);
    this.camera.position.set(12, 9, 70);
    this.camera.lookAt(8, 4, 52);

    this.audio = new AudioSystem();
    this.audio.setVolumes(this.settings.volumes);
    this.postfx = new PostFX(this, this.renderer, this.scene, this.camera);
    this.fx = new FX(this);
    this.fx.setQuality(this.settings.quality);
  }

  _initSaveSystems() {
    this.inventory = new Inventory(this);
    this.roll = new RollSystem(this);
    this.progression = new Progression(this);
  }

  _initWorld() {
    this.world = new World(this);
    this.player = new Player(this);
    this.combat = new CombatSystem(this);
    this.magic = new MagicSystem(this);
  }

  _initEntities() {
    this.enemies = new EnemyManager(this);
    this.quests = new QuestSystem(this);
  }

  _initUI() {
    this.ui = new UI(this);
    this.creation = new CreationScreen(document.getElementById('creation-screen'), this);
    this.cinematic = new Cinematics(this);
    this.ui.onNewGame = () => this._openCreation();
    this.ui.onContinue = (slot) => this.loadFromSlot(slot);
    this.ui.onModalChanged = (open) => {
      if (open) { this.input.exitLock(); this.input.gameplayEnabled = false; }
      else if (this.state === 'playing') { if (this.player && this.player.alive) this.input.requestLock(); }
    };
    this._bindEvents();
    this._bindGlobal();
  }

  _bindEvents() {
    const ev = this.events;
    const invalidate = () => { this._statsCache = null; };
    ev.on('statsChanged', invalidate);
    ev.on('styleChanged', invalidate);
    ev.on('equipmentChanged', invalidate);
    ev.on('inventoryChanged', invalidate);
    ev.on('familyChanged', () => { invalidate(); if (this.player) this.player.updateFamilyAura(); });
    ev.on('levelUp', invalidate);
    ev.on('spellLearned', invalidate);
    ev.on('saveDirty', () => { this._dirty = true; });
    ev.on('enemyKilled', () => { this._combatT = 8; });
    ev.on('bossSpawned', (p) => {
      this._combatT = 8;
      if (!p || !p.boss) return;
      const id = p.bossId || (p.boss.bossDef && p.boss.bossDef.id) || 'boss';
      if (this.settings.cinematics === false || !this.cinematic || this.cinematic.active) return;
      if (this.cinematic.seenBosses.has(id)) return;
      this.cinematic.seenBosses.add(id);
      this.cinematic.playBoss(p.boss, p.boss.bossDef || null);
    });
    ev.on('bossDefeated', () => { this._combatT = 4; });
    ev.on('skillUsed', () => { this._combatT = Math.max(this._combatT, 4); });
    ev.on('familySkillUsed', () => { this._combatT = Math.max(this._combatT, 4); });
    ev.on('spellCast', () => { this._combatT = Math.max(this._combatT, 4); });
    ev.on('victory', () => {
      if (this.settings.cinematics !== false && this.cinematic && !this.cinematic.active) this.cinematic.playVictory(() => this.ui.showVictory());
      else this.ui.showVictory();
    });
    ev.on('dungeonCleared', (p) => {
      const prog = this.save.progression;
      if (p && p.id && !prog.dungeonsCleared.includes(p.id)) prog.dungeonsCleared.push(p.id);
      this._dirty = true;
    });
    ev.on('questCompleted', () => { this._dirty = true; });
    ev.on('portalUnlocked', () => { this._dirty = true; });
  }

  _bindGlobal() {
    window.addEventListener('resize', () => this._onResize());
    window.addEventListener('pointerdown', () => { this.audio.unlock(); }, true);
    this.canvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      if (this.state === 'playing' && !this.ui.isModalOpen() && this.player.alive && !(this.cinematic && this.cinematic.active)) this.input.requestLock();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing' && this.player.alive && !this.ui.isModalOpen() && !(this.cinematic && this.cinematic.active)) this.ui.openPause();
    });
  }

  _applyInitialSettings() {
    const q = this.settings.quality;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = q !== 'low';
    this.world.applyQuality(q);
    this.fx.setQuality(q);
    this.postfx.setQuality(q);
    this.postfx.resize(window.innerWidth, window.innerHeight);
    this.camera.fov = this.settings.fov || 65;
    this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera.updateProjectionMatrix();
    this.audio.setVolumes(this.settings.volumes);
  }

  // ============================================================ DONNÉES DE SAUVEGARDE
  _defaultData(cfg) {
    const player = createPlayerSave(cfg);
    const progression = createProgressSave(player.styleId);
    const world = defaultWorldState();
    const equipment = { weapon: null, helmet: null, armor: null, gloves: null, boots: null, necklace: null, ring1: null, ring2: null, grimoire: null };
    const inventory = {
      items: [createConsumable('potion_hp', 2), createConsumable('potion_mp', 1)],
      equipment, resources: { herbe: 2 }, gold: player.gold,
    };
    const roll = {
      current: null, owned: {}, tickets: 5, pity: 0, pityMythic: 0, history: [], totalRolls: 0, pending: null,
    };
    const quests = {
      active: ['main'], completed: [], progress: {}, bounties: [], bountyLevel: 1,
      eventTimer: 55, lastRegion: null, offerKey: null, offers: [],
    };
    return { player, progression, world, inventory, roll, quests };
  }

  _applyData(data) {
    if (!data) return;
    if (this.cinematic) { this.cinematic.cancel(); this.cinematic.seenBosses.clear(); }
    if (this.world.inDungeon) this.world.exitDungeon();
    this.enemies.reset();

    // --- joueur
    const pd = data.player || {};
    const baseP = createPlayerSave({ name: pd.name || 'Sans-Nom', appearance: pd.appearance, styleId: pd.styleId });
    this.save.player = Object.assign(baseP, pd);
    this.save.player.name = pd.name || 'Sans-Nom';
    this.save.player.appearance = Object.assign({}, DEFAULT_APPEARANCE, pd.appearance || {});
    this.save.player.alloc = Object.assign({ str: 0, def: 0, int: 0, agi: 0, luck: 0, magic: 0 }, pd.alloc || {});
    this.save.player.sanctuary = Object.assign({ x: 8, y: 2.7, z: 38, region: 'aetheria' }, pd.sanctuary || {});
    this.save.player.level = Math.max(1, pd.level || 1);
    this.save.player.pos = Object.assign({ x: 8, y: 3, z: 58 }, pd.pos || {});

    // --- progression
    const prog = Object.assign(createProgressSave(this.save.player.styleId), data.progression || {});
    prog.styles = prog.styles || {};
    if (!prog.styles[this.save.player.styleId]) prog.styles[this.save.player.styleId] = { level: 1, xp: 0 };
    prog.elements = prog.elements || {};
    for (const el of ELEMENT_IDS) if (!prog.elements[el]) prog.elements[el] = { level: 1, xp: 0 };
    prog.learned = Object.assign({ fire_1: true, arcane_1: true }, prog.learned || {});
    prog.spellSlots = Array.isArray(prog.spellSlots) ? prog.spellSlots.slice(0, 4) : ['fire_1', 'arcane_1', null, null];
    while (prog.spellSlots.length < 4) prog.spellSlots.push(null);
    prog.tree = prog.tree || {};
    prog.discovered = Array.isArray(prog.discovered) && prog.discovered.length ? prog.discovered : ['aetheria'];
    prog.visitedPOI = prog.visitedPOI || {};
    prog.bossDefeated = Array.isArray(prog.bossDefeated) ? prog.bossDefeated : [];
    prog.dungeonsCleared = Array.isArray(prog.dungeonsCleared) ? prog.dungeonsCleared : [];
    prog.mainStage = prog.mainStage || 0;
    this.save.progression = prog;

    // --- monde, inventaire, roll, quêtes
    this.save.world = Object.assign(defaultWorldState(), data.world || {});
    this.save.world.openedChests = Array.isArray(this.save.world.openedChests) ? this.save.world.openedChests : [];
    this.save.world.visitedPOI = this.save.world.visitedPOI || {};
    this.save.world.depleted = this.save.world.depleted || {};
    this.save.world.towersLooted = this.save.world.towersLooted || {};

    if (data.inventory) this.inventory.load(data.inventory);
    else this.inventory.load({ items: [createConsumable('potion_hp', 2)], equipment: {}, resources: { herbe: 2 }, gold: this.save.player.gold });
    if (!this.inventory.equipment) this.inventory.equipment = {};
    for (const s of ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'necklace', 'ring1', 'ring2', 'grimoire']) if (this.inventory.equipment[s] === undefined) this.inventory.equipment[s] = null;
    this.roll.load(data.roll || { current: null, owned: {}, tickets: 5, pity: 0, pityMythic: 0, history: [], totalRolls: 0, pending: null });
    this.quests.load(data.quests || { active: ['main'], completed: [], progress: {}, bounties: [], bountyLevel: 1, eventTimer: 55, lastRegion: null, offerKey: null, offers: [] });

    // --- réinitialisation des systèmes
    this._statsCache = null;
    this.combat.reset();
    this.magic.reset();
    this._combatT = 0; this._nearest = null;
    this.player.buildModel();
    this.player.applyStyle(this.save.player.styleId);
    this.player.syncFromSave();
    this.player.updateFamilyAura();

    // --- monde / chunks / région
    const world = this.world;
    world.time = this.save.world.time != null ? this.save.world.time : 0.3;
    const px = this.player.position.x, pz = this.player.position.z;
    world.regionId = getRegionId(px, pz);
    world._lastCx = null; world._lastCz = null;
    world.queue = []; world.queued.clear();
    for (const [k, ch] of [...world.chunks]) world._unloadChunk(k);
    world.setWeather(REGIONS[world.regionId] ? REGIONS[world.regionId].baseWeather : 'clear', true);
    world.updateChunks(px, pz, true);
    world._portalUnlocked = !!prog.astralUnlocked;
    world.setPortalUnlocked(!!prog.astralUnlocked);
    world.bossIncoming = false;

    // --- interface
    this.ui.rebuildSkillBar();
    this.ui._trackerDirty = true;
    this.ui._buffsSig = '';
    this.ui.closePause(true);
    this.ui.hideDeath();
    this.ui.hideVictory();
    this.ui.closeDialogue();
    this.ui.setPrompt(null);
    this.ui.clearBossBar();
    this.audio.setWeather(world.weather);
  }

  // ============================================================ STATISTIQUES
  getStats() {
    if (!this._statsCache) this._statsCache = computeStats(this);
    return this._statsCache;
  }

  // ============================================================ API UTILITAIRE
  shake(amount) { this.shakeAmt = Math.min(1.4, Math.max(this.shakeAmt, amount)); }
  healPlayer(amount) { this.player.heal(amount); }
  restoreMana(amount) { this.player.restoreMana(amount); }
  saveDirty() { this._dirty = true; this.events.emit('saveDirty'); }

  // ============================================================ PARAMÈTRES
  applySettings(silent = false) {
    const s = this.settings;
    const q = s.quality;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = q !== 'low';
    if (this.world) this.world.applyQuality(q);
    if (this.fx) this.fx.setQuality(q);
    if (this.postfx) { this.postfx.setQuality(q); this.postfx.resize(window.innerWidth, window.innerHeight); }
    if (this.audio) { this.audio.setVolumes(s.volumes); this.audio.setWeather(this.world ? this.world.weather : 'clear'); }
    if (this.camera) { this.camera.fov = s.fov || 65; this.camera.updateProjectionMatrix(); }
    if (this._statsCache === null) { /* rien */ }
    this.save.saveSettings();
    if (!silent) this.events.emit('settingsChanged');
  }

  changeQuality(q) {
    if (!['low', 'medium', 'high'].includes(q)) return;
    this.settings.quality = q;
    this.applySettings();
    const labels = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' };
    if (this.ui) this.ui.notify(`Qualité graphique : ${labels[q]}`, '#9fe8ff');
    if (this.audio) this.audio.sfx('ui');
  }

  _onResize() {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.settings.quality === 'low' ? 1 : this.settings.quality === 'medium' ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.postfx.resize(w, h);
  }

  // ============================================================ NOUVELLE PARTIE / CRÉATION
  _openCreation() {
    if (this.state !== 'title') return;
    this.audio.unlock();
    this.state = 'creation';
    this.ui.hideTitle();
    this.creation.open((cfg) => {
      this.creation.close();
      this.startNewGame(cfg);
    }, () => {
      this.creation.close();
      this.state = 'title';
      this.ui.showTitle();
    });
  }

  _firstEmptySlot() {
    const slots = this.save.getAllSlots();
    const i = slots.findIndex(s => s.empty);
    return i < 0 ? 0 : i;
  }

  startNewGame(cfg) {
    this.audio.unlock();
    const data = this._defaultData(cfg);
    this._applyData(data);
    this.save.currentSlot = this._firstEmptySlot();
    this.state = 'playing';
    this.ui.hideTitle();
    this.ui.hud.classList.add('hidden');
    this.audio.setScene('aetheria', 'explore');
    this._audioKey = 'aetheriaexplore';
    this._autoT = 60;
    this.save.saveToSlot(this.save.currentSlot, { silent: true });
    this._lastSavedAt = Date.now();
    if (this.settings.cinematics !== false && this.cinematic) {
      this.cinematic.playIntro(() => this._beginAdventure());
    } else {
      this._beginAdventure();
    }
  }

  _beginAdventure() {
    this.ui.showHUD();
    const reg = REGIONS.aetheria;
    this.ui._bigBanner(reg.name, reg.tagline, reg.uiColor);
    this.ui.notify("Bienvenue à Aubéclat ! Parlez à l'Ancienne Mira (E) pour commencer la quête principale.", '#ffd27a');
    this.ui.notify('Tab : inventaire • C : personnage • B : roll de familles • J : journal • M : carte • Échap : pause', '#9fe8ff');
    this._autoT = 60;
    this.input.requestLock();
  }

  // ============================================================ CHARGEMENT / SAUVEGARDE
  loadFromSlot(slot) {
    const data = this.save.loadSlot(slot);
    if (!data) { this.ui.notify('Sauvegarde introuvable.', 'warn'); this.audio.sfx('error'); return false; }
    this.audio.unlock();
    this._applyData(data);
    this.save.currentSlot = slot;
    this.state = 'playing';
    this.ui.menus.close();
    this.ui.hideTitle();
    this.ui.showHUD();
    const reg = REGIONS[this.world.regionId] || REGIONS.aetheria;
    this.ui._bigBanner(reg.name, reg.tagline, reg.uiColor);
    this.audio.setScene(this.world.regionId, 'explore');
    this._audioKey = this.world.regionId + 'explore';
    this.ui.notify(`Partie chargée : ${this.save.player.name} — Niveau ${this.save.player.level}`, '#8fe08a');
    this._lastSavedAt = data.savedAt || Date.now();
    this._autoT = 60;
    this.input.requestLock();
    return true;
  }

  serialize() {
    this.player.syncToSave();
    const world = this.world;
    const data = {
      version: 1,
      savedAt: Date.now(),
      player: deepClone(this.save.player),
      progression: deepClone(this.save.progression),
      inventory: deepClone(this.inventory.serialize()),
      roll: deepClone(this.roll.serialize()),
      quests: deepClone(this.quests.serialize()),
      world: deepClone(this.save.world),
      currentRegion: world.regionId,
    };
    data.world.time = world.time;
    if (world.inDungeon && world.dungeonPrev) {
      const prev = world.dungeonPrev;
      data.player.pos = { x: prev.x, y: world.getHeight(prev.x, prev.z), z: prev.z };
      data.world.regionId = getRegionId(prev.x, prev.z);
      data.currentRegion = data.world.regionId;
    } else {
      data.world.regionId = world.regionId;
    }
    return data;
  }

  saveGame(silent = false) {
    if (this.state !== 'playing' && this.state !== 'dead') { if (!silent) this.ui.notify('Impossible de sauvegarder maintenant.', 'warn'); return false; }
    const ok = this.save.saveToSlot(this.save.currentSlot, { silent });
    if (ok) { this._lastSavedAt = Date.now(); this.events.emit('saved', { slot: this.save.currentSlot }); }
    return ok;
  }

  autosave(force = false) {
    if (!(this.settings.autoSave || force)) return;
    if (this.state !== 'playing' && this.state !== 'dead') return;
    if (this.save.saveToSlot(this.save.currentSlot, { silent: true })) this._lastSavedAt = Date.now();
  }

  returnToTitle() {
    if (this.cinematic) this.cinematic.cancel();
    if (this.state === 'playing' || this.state === 'dead') {
      if (this.world.inDungeon) this.world.exitDungeon();
      this.autosave(true);
    }
    this.state = 'title';
    this.input.exitLock();
    this.input.gameplayEnabled = false;
    this.enemies.reset();
    this.ui.menus.close();
    this.ui.closePause(true);
    this.ui.closeDialogue();
    this.ui.hideDeath();
    this.ui.hideVictory();
    this.ui.setPrompt(null);
    this.ui.clearBossBar();
    this.fx.clearAll && this.fx.clearAll();
    this._applyData(this._defaultData({ name: 'Voyageur', appearance: DEFAULT_APPEARANCE, styleId: 'longsword' }));
    this.state = 'title';
    this.audio.setScene('title', 'menu');
    this._audioKey = 'titlemenu';
    this._attractT = 0;
    this.ui.showTitle();
  }

  respawnPlayer() {
    if (this.world.inDungeon) this.world.exitDungeon();
    const s = this.save.player.sanctuary || { x: 8, z: 38 };
    this.player.revive();
    const gy = this.world.getHeight(s.x, s.z);
    this.player.teleport(s.x, gy + 0.1, s.z);
    this.player.root.position.copy(this.player.position);
    this.state = 'playing';
    this.ui.hideDeath();
    this.input.gameplayEnabled = true;
    this.ui.notify('Vous vous réveillez au sanctuaire, affaibli mais vivant.', '#8fe08a');
    this.fx.heal(this.player.headPos(), 0x7dffb0);
    this.audio.sfx('heal');
    this.input.requestLock();
  }

  // ============================================================ BOUCLE PRINCIPALE
  _start() {
    this._lastT = performance.now();
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      const now = performance.now();
      let dt = (now - this._lastT) / 1000;
      this._lastT = now;
      if (dt > 0.05) dt = 0.05;
      if (dt < 0) dt = 0;
      try { this.frame(dt); } catch (e) { console.error(e); }
    };
    this._raf = requestAnimationFrame(loop);
  }

  frame(dt) {
    if (this.state === 'creation') {
      this.audio.update(dt);
      this.input.endFrame();
      return;
    }
    if (this.state === 'title') {
      this.time += dt;
      this.world.update(dt);
      this.fx.update(dt);
      this._updateAttract(dt);
      this.audio.update(dt);
      if (this.ui) this.ui.update(dt);
      this.postfx.update(dt);
      this.postfx.render(dt);
      this.input.endFrame();
      return;
    }
    if (this.state === 'playing') {
      if (this.cinematic && this.cinematic.active) {
        this.input.gameplayEnabled = false;
        this.time += dt;
        this.world.update(dt);
        this.player.updateCinematic(dt);
        this.enemies.updateCinematic(dt);
        this.fx.update(dt);
        if (this.quests) this.quests._animateNPCs(dt);
        this.cinematic.update(dt);
        this.audio.update(dt);
        if (this.ui) this.ui.update(dt);
        this.postfx.update(dt);
        this.postfx.render(dt);
        this.input.endFrame();
        return;
      }
      this._handleHotkeys();
      const modal = this.ui.isModalOpen();
      const p = this.player;
      if (!modal) {
        this.time += dt;
        this.save.player.playtime = (this.save.player.playtime || 0) + dt;
        const alive = p.alive;
        this.input.gameplayEnabled = alive;
        p.update(dt, this.input);
        if (alive) {
          this.combat.update(dt, this.input);
          this.magic.update(dt, this.input);
          this.world.update(dt);
          this.enemies.update(dt);
          this.fx.update(dt);
          this.quests.update(dt);
          this._updateInteractions();
          this._updateDiscovery(dt);
          this._updateResourceRespawn(dt);
          this._combatT = Math.max(0, this._combatT - dt);
          this._updateAudioScene();
          this.shakeAmt *= Math.exp(-7 * dt);
          if (this.shakeAmt < 0.002) this.shakeAmt = 0;
          const sprinting = p.moveSpeedCur > (this.getStats().moveSpeed * 1.25);
          this.postfx.setSpeed(sprinting ? 1 : 0);
          if (this.settings.autoSave) {
            this._autoT -= dt;
            if (this._autoT <= 0) { this._autoT = 45; this.saveGame(true); this._showAutoSave(); }
          }
        } else {
          this.input.gameplayEnabled = false;
          this.world.update(dt);
          this.fx.update(dt);
          this.ui.setPrompt(null);
          this.shakeAmt *= Math.exp(-6 * dt);
          if (p.deathT > 1.25) {
            this.state = 'dead';
            this.input.exitLock();
            this.ui.clearBossBar();
            this.ui.showDeath();
          }
        }
      } else {
        this.input.gameplayEnabled = false;
        this.shakeAmt *= Math.exp(-7 * dt);
      }
    } else if (this.state === 'dead') {
      this.time += dt;
      this.world.update(dt);
      this.fx.update(dt);
      this.shakeAmt *= Math.exp(-6 * dt);
      if (this.shakeAmt < 0.002) this.shakeAmt = 0;
    }
    this.audio.update(dt);
    this.ui.update(dt);
    this.postfx.update(dt);
    this.postfx.render(dt);
    this.input.endFrame();
  }

  _updateAttract(dt) {
    this._attractT += dt;
    const p = this.player;
    const a = this._attractT * 0.11 + 0.6;
    const r = 15;
    const cx = p.position.x, cz = p.position.z;
    const y = Math.max(p.position.y + 6.2 + Math.sin(a * 0.7) * 1.4, this.world.getHeight(cx + Math.sin(a) * r, cz + Math.cos(a) * r) + 2.2);
    this.camera.position.set(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
    this.camera.lookAt(cx, p.position.y + 2.1, cz);
    p.root.position.copy(p.position);
    if (p.model) p.model.rotation.y = Math.sin(this._attractT * 0.4) * 0.15;
  }

  _showAutoSave() {
    const el = document.getElementById('autosave-indicator');
    if (!el) return;
    el.classList.add('show');
    clearTimeout(this._autoTEl);
    this._autoTEl = setTimeout(() => el.classList.remove('show'), 1800);
  }

  // ============================================================ RACCOURCIS CLAVIER
  _handleHotkeys() {
    const input = this.input, ui = this.ui, menus = ui.menus;
    if (this.state !== 'playing') return;
    const esc = input.justPressed.has('Escape');
    if (esc) {
      if (menus.isOpen()) { ui.closeDialogue(); menus.close(); return; }
      if (ui.dialogueOpen) { ui.closeDialogue(); return; }
      if (ui.victoryOpen) { ui.hideVictory(); return; }
      if (ui.pauseOpen) { ui.closePause(); return; }
      if (!ui.deathOpen) ui.openPause();
      return;
    }
    if (ui.dialogueOpen || ui.pauseOpen || ui.deathOpen || ui.victoryOpen) return;
    const toggle = (tab, action) => {
      if (menus.isOpen() && menus.tab === tab) { menus.close(); return true; }
      menus.open(tab); return true;
    };
    if (input.wasPressed('inventory')) { toggle('inventory'); return; }
    if (input.wasPressed('character')) { toggle('character'); return; }
    if (input.wasPressed('roll')) { toggle('roll'); return; }
    if (input.wasPressed('journal')) { toggle('quests'); return; }
    if (input.wasPressed('map')) { toggle('map'); return; }
    if (input.wasPressed('help')) { toggle('settings'); return; }
  }

  // ============================================================ INTERACTIONS
  _updateInteractions() {
    const p = this.player, ui = this.ui, input = this.input;
    if (!p.alive) { ui.setPrompt(null); this._nearest = null; return; }
    const nearest = this._findInteractable();
    this._nearest = nearest;
    if (!nearest) { ui.setPrompt(null); return; }
    const kl = input.label('interact');
    let verb = 'Interagir';
    switch (nearest.type) {
      case 'npc': verb = 'Parler à'; break;
      case 'chest': verb = 'Ouvrir'; break;
      case 'resource': verb = 'Récolter'; break;
      case 'sanctuary': verb = 'Se reposer'; break;
      case 'dungeon': verb = 'Entrer dans'; break;
      case 'dungeon_exit': verb = 'Quitter'; break;
      case 'portal_astral': verb = 'Traverser'; break;
      case 'board': verb = 'Consulter'; break;
      case 'tower': verb = 'Explorer'; break;
      default: break;
    }
    let alt = '';
    if (['resource', 'chest', 'sanctuary'].includes(nearest.type)) {
      alt = ` <span class="prompt-alt"><kbd>${input.label('secondary')}</kbd> ${nearest.type === 'resource' ? 'Récolte rapide' : nearest.type === 'chest' ? 'Ouvrir' : 'Se reposer'}</span>`;
    }
    ui.setPrompt(`<kbd>${kl}</kbd> ${verb} — <b>${escapeHtml(nearest.name)}</b>${alt}`);
    if (input.wasPressed('interact')) this._interact(nearest);
    else if (input.wasPressed('secondary') && ['resource', 'chest', 'sanctuary'].includes(nearest.type)) this._interact(nearest);
  }

  _findInteractable() {
    const p = this.player, world = this.world;
    const candidates = [];
    const near = world.getInteractablesNear(p.position, 4.2);
    for (const it of near) {
      if (!this._canInteract(it)) continue;
      candidates.push({ it, d: Math.hypot(it.x - p.position.x, it.z - p.position.z) });
    }
    const npc = this.quests.getNearNPC(p.position, 3.0);
    if (npc) candidates.push({ it: npc, d: Math.hypot(npc.x - p.position.x, npc.z - p.position.z) - 0.25 });
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.d - b.d);
    return candidates[0].it;
  }

  _canInteract(it) {
    if (!it || it.disabled) return false;
    const pt = this.save.player.playtime || 0;
    switch (it.type) {
      case 'boss_lair': return false;
      case 'chest': return !it.opened && !(this.save.world.openedChests || []).includes(it.id);
      case 'resource': return !(it.depletedUntil && it.depletedUntil > pt);
      case 'dungeon': return !this.world.inDungeon;
      case 'dungeon_exit': return !!this.world.inDungeon;
      case 'npc': return true;
      default: return true;
    }
  }

  _interact(it) {
    const g = this;
    switch (it.type) {
      case 'npc': g.ui.beginDialogue(it.npcId); break;
      case 'chest': g._openChest(it); break;
      case 'resource': g._harvest(it); break;
      case 'sanctuary': g._rest(it); break;
      case 'dungeon': g._enterDungeon(it.dungeonId); break;
      case 'dungeon_exit': g.world.exitDungeon(); g.audio.sfx('portal'); g.ui.notify('Vous quittez le donjon.', '#7fe0ff'); g.saveDirty(); break;
      case 'portal_astral': g._usePortal(); break;
      case 'board': g.ui.openDialogue(g.quests.getBoardDialogue(g.world.regionId)); g.audio.sfx('open'); break;
      case 'tower': g._useTower(it); break;
      default: break;
    }
  }

  _openChest(it) {
    if (it.opened) return;
    const g = this, world = g.world;
    const stats = g.getStats();
    const fxPos = new THREE.Vector3(it.x, world.getHeight(it.x, it.z) + 1, it.z);
    if (it.dungeonReward && it.rewards) {
      const r = it.rewards;
      if (r.gold) g.inventory.addGold(r.gold);
      if (r.xp) g.progression.addXP(r.xp);
      if (r.tickets) g.roll.addTickets(r.tickets);
      if (!it.rewardsGiven) {
        const equip = generateEquipment(it.chestLevel || 5, { rarityBoost: r.lootBoost || 0.5 });
        if (g.inventory.addItem(equip, { silent: true })) g.ui.notify(`Coffre du donjon : ${equip.name}`, ITEM_RARITIES[equip.rarity].color);
        g.inventory.addConsumable('potion_hp', 2);
        it.rewardsGiven = true;
      }
    } else {
      const lvl = it.chestLevel || 3;
      const gold = Math.round((25 + lvl * 14) * (0.8 + Math.random() * 0.6) * stats.goldMult);
      g.inventory.addGold(gold);
      const equip = generateEquipment(lvl, { rarityBoost: it.rarityBoost || 0.15 });
      if (g.inventory.addItem(equip, { silent: true })) g.ui.notify(`Coffre : ${equip.name} (+${gold} or)`, ITEM_RARITIES[equip.rarity].color);
      else g.ui.notify(`Coffre : +${gold} or`, '#ffd27a');
      if (Math.random() < 0.55) g.inventory.addConsumable(Math.random() < 0.6 ? 'potion_hp' : 'potion_mp', 1);
      const reg = REGIONS[world.regionId];
      if (reg) g.inventory.addResource(reg.resources[Math.floor(Math.random() * reg.resources.length)], 1 + Math.floor(Math.random() * 2));
      g.progression.addXP(15 + lvl * 8);
    }
    it.opened = true;
    if (world.openChestVisual) world.openChestVisual(it);
    if (!g.save.world.openedChests.includes(it.id)) g.save.world.openedChests.push(it.id);
    g.audio.sfx('chest');
    g.fx.burst(fxPos, 0xffd27a, { count: 24, speed: 4, life: 0.8, hemisphere: true, up: 2 });
    g.fx.ring(new THREE.Vector3(it.x, fxPos.y - 1, it.z), 0xffd27a, 3.2, 0.5);
    g.events.emit('chestOpened', { id: it.id, region: world.getRegionId(it.x, it.z) });
    g.ui._trackerDirty = true;
    g.saveDirty();
  }

  _harvest(it) {
    const g = this, pt = g.save.player.playtime || 0;
    if (it.depletedUntil && it.depletedUntil > pt) return;
    const def = RESOURCES[it.resource];
    if (!def) return;
    const n = 1 + (Math.random() < 0.35 ? 1 : 0);
    g.inventory.addResource(it.resource, n);
    const until = pt + 40;
    g.save.world.depleted[it.id] = until;
    it.depletedUntil = until;
    if (it.nodeGroup) it.nodeGroup.visible = false;
    const gy = g.world.getHeight(it.x, it.z);
    g.ui.floatingText(new THREE.Vector3(it.x, gy + 1.3, it.z), `+${n} ${def.name}`, 'heal');
    g.fx.burst(new THREE.Vector3(it.x, gy + 0.6, it.z), def.colorHex, { count: 10, speed: 2.4, life: 0.5, hemisphere: true, up: 1.5 });
    g.audio.sfx('pickup');
    g.saveDirty();
    if (!it._chained) {
      // récolte rapide en chaîne : les nœuds suivants à portée sont récoltés par F
    }
  }

  _updateResourceRespawn(dt) {
    this._resT -= dt;
    if (this._resT > 0) return;
    this._resT = 0.5;
    const pt = this.save.player.playtime || 0;
    const dep = this.save.world.depleted || {};
    for (const it of this.world.interactables) {
      if (it.type !== 'resource') continue;
      const until = dep[it.id] || 0;
      if (until > pt) {
        it.depletedUntil = until;
        if (it.nodeGroup && it.nodeGroup.visible) it.nodeGroup.visible = false;
      } else if (until && until <= pt) {
        delete dep[it.id];
        it.depletedUntil = 0;
        if (it.nodeGroup) it.nodeGroup.visible = true;
      } else if (it.depletedUntil && it.depletedUntil <= pt) {
        it.depletedUntil = 0;
        if (it.nodeGroup) it.nodeGroup.visible = true;
      }
    }
  }

  _rest(it) {
    const stats = this.getStats(), p = this.player;
    p.hp = stats.hpMax; p.mp = stats.mpMax; p.sp = stats.spMax;
    p.status = {};
    p.shield = 0;
    this.save.player.sanctuary = { x: it.x, y: this.world.getHeight(it.x, it.z), z: it.z, region: it.region || this.world.regionId };
    this.fx.heal(p.headPos(), 0x7dffb0);
    this.fx.magicCircle(new THREE.Vector3(p.position.x, p.position.y, p.position.z), 0x7dffb0, 3, 0.9);
    this.audio.sfx('heal');
    this.ui.notify(`Vous vous reposez au ${it.name} : PV, PM et endurance restaurés.`, '#8fe08a');
    this.saveDirty();
  }

  _useTower(it) {
    const looted = this.save.world.towersLooted || (this.save.world.towersLooted = {});
    if (looted[it.id]) {
      this.ui.notify("Cette tour a déjà livré ses secrets. Revenez après d'autres exploits.", '#c8b8ff');
      this.audio.sfx('ui');
      return;
    }
    looted[it.id] = true;
    const lvl = this.save.player.level || 1;
    const xp = 60 + lvl * 14;
    this.progression.addXP(xp);
    this.inventory.addResource('cristal', 1);
    this.inventory.addResource('essence', 1);
    this.fx.levelUp(this.player.position);
    this.fx.magicCircle(new THREE.Vector3(this.player.position.x, this.player.position.y, this.player.position.z), 0xc8b8ff, 3.5, 1);
    this.audio.sfx('cast');
    this.ui.notify(`${it.name} : vous méditez parmi les grimoires anciens (+${xp} XP, +1 cristal, +1 essence).`, '#c8b8ff');
    this.saveDirty();
  }

  _usePortal() {
    const prog = this.save.progression;
    if (!prog.astralUnlocked) {
      this.ui.notify('Le Portail Astral est scellé. Vainquez les cinq gardiens des royaumes pour le libérer.', 'warn');
      this.audio.sfx('error');
      return;
    }
    const tx = WORLD.astralX, tz = WORLD.astralZ + 56;
    const gy = this.world.getHeight(tx, tz);
    this.fx.burst(this.player.headPos(), 0xb08aff, { count: 30, speed: 5, life: 0.8, hemisphere: true, up: 2 });
    this.player.teleport(tx, gy + 0.1, tz);
    this.player.face(Math.PI, true);
    this.world._lastCx = null;
    this.audio.sfx('portal');
    this.ui.notify('Vous traversez le Portail Astral… Bienvenue dans le Royaume Astral.', '#c8b8ff');
    this.saveDirty();
  }

  _enterDungeon(id) {
    const d = DUNGEONS[id];
    if (!d) return;
    if (!this.world.enterDungeon(id)) return;
    this.audio.sfx('portal');
    this.ui._trackerDirty = true;
    this.saveDirty();
    const announce = () => { this.ui.notify(`${d.name} — ${d.desc}`, '#7fe0ff'); };
    if (this.settings.cinematics !== false && this.cinematic && !this.cinematic.active) {
      this.cinematic.playDungeon(d, this.world.dungeonCenter, announce);
    } else announce();
  }

  // ============================================================ DÉCOUVERTES
  _updateDiscovery(dt) {
    const prog = this.save.progression, p = this.player, world = this.world;
    if (world.inDungeon) return;
    const reg = world.regionId;
    if (reg && !prog.discovered.includes(reg)) {
      prog.discovered.push(reg);
      this.events.emit('regionDiscovered', { region: reg });
      this.audio.sfx('quest');
      this.saveDirty();
      this.ui._trackerDirty = true;
    }
    this._poiT -= dt;
    if (this._poiT > 0) return;
    this._poiT = 0.5;
    const visited = prog.visitedPOI || (prog.visitedPOI = {});
    for (const poi of POI_MARKERS) {
      if (visited[poi.id]) continue;
      if (poi.region !== 'aetheria' && !prog.discovered.includes(poi.region)) continue;
      const d = Math.hypot(p.position.x - poi.x, p.position.z - poi.z);
      if (d < 24) {
        visited[poi.id] = true;
        if (!(poi.kind === 'village' && poi.region === 'aetheria')) {
          const xp = 12 + (p.level || 1) * 3;
          this.progression.addXP(xp);
          this.ui.notify(`Lieu découvert : ${poi.name} (+${xp} XP)`, '#9fe8ff');
          this.audio.sfx('quest');
        }
        this.saveDirty();
        break;
      }
    }
  }

  // ============================================================ AUDIO DYNAMIQUE
  _anyAggro() {
    const p = this.player;
    for (const e of this.enemies.enemies) {
      if (e.alive && e.aggro && Math.hypot(e.position.x - p.position.x, e.position.z - p.position.z) < 42) return true;
    }
    return false;
  }

  _updateAudioScene() {
    const region = this.world.inDungeon ? 'cursed' : this.world.regionId;
    const mode = this.enemies.bossActive && this.enemies.bossActive.alive ? 'boss' : (this._combatT > 0 || this._anyAggro() ? 'combat' : 'explore');
    const key = region + mode;
    if (key !== this._audioKey) {
      this._audioKey = key;
      this.audio.setScene(region, mode);
    }
  }
}
