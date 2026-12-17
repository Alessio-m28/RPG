// Arcane Realms — Sauvegarde locale (3 emplacements, export/import, paramètres)

export const SETTINGS_KEY = 'arcane_realms_settings_v1';
export const SLOTS_KEY = 'arcane_realms_slots_v1';

export const DEFAULT_SETTINGS = {
  quality: 'medium', // low | medium | high
  volumes: { master: 0.8, music: 0.6, sfx: 0.8 },
  sensitivity: 1.0,
  fov: 65,
  showFps: false,
  showDamage: true,
  autoSave: true,
  cinematics: true,
};

export class SaveSystem {
  constructor(game) {
    this.game = game;
    this.currentSlot = 0;
    this.loadSettings();
  }

  loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch (e) { s = {}; }
    this.settings = Object.assign({}, DEFAULT_SETTINGS, s);
    this.settings.volumes = Object.assign({}, DEFAULT_SETTINGS.volumes, s.volumes || {});
    return this.settings;
  }
  saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { /* ignore */ }
  }

  key(slot) { return `arcane_realms_save_v1_${slot}`; }

  getSlotInfo(slot) {
    try {
      const raw = localStorage.getItem(this.key(slot));
      if (!raw) return { slot, empty: true };
      const data = JSON.parse(raw);
      return {
        slot, empty: false,
        name: data.player ? data.player.name : 'Inconnu',
        level: data.player ? data.player.level : 1,
        style: data.player ? data.player.styleId : '',
        family: data.roll && data.roll.current ? data.roll.current : null,
        playtime: data.player ? data.player.playtime || 0 : 0,
        savedAt: data.savedAt || 0,
        region: data.currentRegion || 'aetheria',
      };
    } catch (e) {
      return { slot, empty: true };
    }
  }

  getAllSlots() { return [0, 1, 2].map(s => this.getSlotInfo(s)); }

  saveToSlot(slot = this.currentSlot, opts = {}) {
    try {
      const data = this.game.serialize();
      data.savedAt = Date.now();
      localStorage.setItem(this.key(slot), JSON.stringify(data));
      this.currentSlot = slot;
      if (!opts.silent) {
        this.game.ui && this.game.ui.notify('Partie sauvegardée.', '#8fe08a');
        this.game.events.emit('saved', { slot });
      }
      return true;
    } catch (e) {
      console.error('Erreur de sauvegarde', e);
      this.game.ui && this.game.ui.notify('Erreur de sauvegarde (stockage local).', 'warn');
      return false;
    }
  }

  loadSlot(slot) {
    try {
      const raw = localStorage.getItem(this.key(slot));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  deleteSlot(slot) {
    try { localStorage.removeItem(this.key(slot)); } catch (e) { /* ignore */ }
  }

  hasAnySave() {
    return this.getAllSlots().some(s => !s.empty);
  }

  // Export/Import au format JSON encodé base64 (compatible accents)
  exportSlot(slot) {
    const data = this.loadSlot(slot);
    if (!data) return null;
    try {
      const json = JSON.stringify(data);
      return btoa(unescape(encodeURIComponent(json)));
    } catch (e) { return null; }
  }

  importData(code) {
    if (!code || typeof code !== 'string') return null;
    try {
      const clean = code.trim().replace(/^data:text\/plain;base64,/, '');
      let json;
      if (clean.startsWith('{')) json = clean;
      else json = decodeURIComponent(escape(atob(clean)));
      const data = JSON.parse(json);
      if (!data || !data.player || !data.player.name) return null;
      return data;
    } catch (e) { return null; }
  }

  saveImportedToSlot(slot, data) {
    try {
      data.savedAt = Date.now();
      localStorage.setItem(this.key(slot), JSON.stringify(data));
      return true;
    } catch (e) { return false; }
  }
}
