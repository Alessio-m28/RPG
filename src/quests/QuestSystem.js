// Arcane Realms — Système de quêtes, PNJ, dialogues, contrats de chasse et événements aléatoires

import * as THREE from '../vendor/three.module.js';
import { NPCS, QUESTS, MAIN_QUEST } from './QuestsData.js';
import { VILLAGES, POI_MARKERS } from '../world/Structures.js';
import { REGIONS, getRegionId } from '../world/Regions.js';
import { buildCharacterModel } from '../player/CharacterModel.js';
import { generateEquipment, ITEM_RARITIES, RESOURCES } from '../inventory/Items.js';
import { seededRandom, hashString, rand, randInt, pick, clamp } from '../core/Utils.js';

export class QuestSystem {
  constructor(game) {
    this.game = game;
    this.state = {
      active: [], completed: [], progress: {},
      bounties: [], bountyLevel: 1,
      eventTimer: 50, lastRegion: null, offerKey: null, offers: [],
    };
    this.npcs = [];
    this._spawnNPCs();
    this._bindEvents();
  }

  serialize() { return this.state; }
  load(data) {
    if (!data) return;
    this.state = Object.assign({
      active: [], completed: [], progress: {}, bounties: [], bountyLevel: 1, eventTimer: 50, lastRegion: null, offerKey: null, offers: [],
    }, data);
    this.state.active = this.state.active || [];
    this.state.completed = this.state.completed || [];
    this.state.progress = this.state.progress || {};
    this.state.bounties = this.state.bounties || [];
    this.state.offers = this.state.offers || [];
  }
  reset() {
    this.state = { active: [], completed: [], progress: {}, bounties: [], bountyLevel: 1, eventTimer: 50, lastRegion: null, offerKey: null, offers: [] };
  }

  // ------------------------------------------------ PNJ DANS LE MONDE
  _spawnNPCs() {
    for (const def of NPCS) {
      const v = VILLAGES[def.region];
      if (!v) continue;
      const x = v.x + def.dx, z = v.z + def.dz;
      const y = this.game.world.getHeight(x, z);
      const built = buildCharacterModel(def.appearance || {});
      const group = built.group;
      group.position.set(x, y, z);
      const toCenter = Math.atan2(v.x - x, v.z - z);
      group.rotation.y = toCenter;
      this.game.scene.add(group);
      this.npcs.push({ def, x, z, y, group, baseRot: toCenter, parts: built.parts, phase: this.npcs.length * 1.37 });
    }
  }

  getNearNPC(pos, radius = 2.8) {
    let best = null, bd = radius;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best) return null;
    return { id: 'npc_' + best.def.id, type: 'npc', npcId: best.def.id, name: best.def.name, x: best.x, z: best.z, radius };
  }

  // ------------------------------------------------ ACCÈS AUX QUÊTES
  getQuest(id) {
    if (id === 'main') {
      const st = this.getMainStage();
      return { id: 'main', name: MAIN_QUEST.name, type: 'main', desc: MAIN_QUEST.desc, objectives: [st.objective] };
    }
    if (QUESTS[id]) return QUESTS[id];
    return this.state.bounties.find(b => b.id === id) || null;
  }
  getMainStage() {
    const idx = clamp(this.game.save.progression.mainStage || 0, 0, MAIN_QUEST.stages.length - 1);
    return MAIN_QUEST.stages[idx];
  }

  acceptQuest(id) {
    if (this.state.active.includes(id)) return true;
    if (id !== 'main' && this.state.completed.includes(id)) return false;
    const q = this.getQuest(id);
    if (!q) return false;
    this.state.active.push(id);
    if (!this.state.progress[id]) this.state.progress[id] = (q.objectives || []).map(() => 0);
    this.game.ui.notify(`Nouvelle quête : ${q.name}`, '#ffd27a');
    this.game.audio.sfx('quest');
    this.game.events.emit('questAccepted', { id, name: q.name });
    this.game.events.emit('questsChanged');
    return true;
  }

  _objProgress(id, index, amount = 1) {
    const q = this.getQuest(id);
    if (!q) return false;
    const o = q.objectives[index];
    if (!o) return false;
    const prog = this.state.progress[id] || (this.state.progress[id] = q.objectives.map(() => 0));
    if (prog[index] >= o.count) return false;
    prog[index] = Math.min(o.count, prog[index] + amount);
    return true;
  }

  _progressActive(type, value, opts = {}) {
    for (const id of [...this.state.active]) {
      if (id === 'main') continue;
      const q = this.getQuest(id);
      if (!q || q.type === 'main') continue;
      let changed = false;
      q.objectives.forEach((o, i) => {
        if (o.type !== type) return;
        let match = false;
        if (type === 'kill') match = (o.target === 'any' || o.target === value) && (!o.region || o.region === (opts.region || value));
        else if (type === 'boss' || type === 'dungeon' || type === 'reach') match = o.target === value;
        else if (type === 'collect') {
          if (o.resource) match = o.resource === value;
          else if (o.item) match = o.item === value;
        } else if (type === 'chest') match = !o.region || o.region === opts.region;
        else if (type === 'craft') match = true;
        else if (type === 'roll') match = true;
        else if (type === 'talk') match = o.target === value;
        if (match) {
          if (this._objProgress(id, i, type === 'collect' ? (opts.count || 1) : 1)) changed = true;
        }
      });
      if (changed) this._checkComplete(id);
    }
    this.game.events.emit('questsChanged');
  }

  _checkComplete(id) {
    const q = this.getQuest(id);
    if (!q) return;
    const prog = this.state.progress[id] || [];
    const done = q.objectives.every((o, i) => (prog[i] || 0) >= o.count);
    if (!done) return;
    // retirer
    this.state.active = this.state.active.filter(x => x !== id);
    if (q.type === 'bounty') {
      this.state.bounties = this.state.bounties.filter(b => b.id !== id);
      this.state.bountyLevel = (this.state.bountyLevel || 1) + 1;
      this.state.offerKey = null;
    } else if (q.type !== 'main') {
      if (!this.state.completed.includes(id)) this.state.completed.push(id);
    }
    this._grantRewards(q.rewards || {});
    this.game.ui.notify(`Quête terminée : ${q.name}`, '#8fe08a');
    this.game.audio.sfx('quest');
    this.game.events.emit('questCompleted', { id, name: q.name, type: q.type });
    this.game.events.emit('questsChanged');
  }

  _grantRewards(r) {
    const game = this.game;
    if (!r) return;
    if (r.xp) game.progression.addXP(r.xp);
    if (r.gold) game.inventory.addGold(r.gold);
    if (r.tickets) game.roll.addTickets(r.tickets);
    for (const it of r.items || []) game.inventory.addConsumable(it.id, it.count || 1);
    for (const [res, n] of Object.entries(r.resources || {})) game.inventory.addResource(res, n);
    if (r.equipment) {
      const lvl = Math.max(1, (game.save.player.level || 1) + (r.equipment.levelOffset || 0));
      const it = generateEquipment(lvl, { rarity: r.equipment.rarity, rarityBoost: r.equipment.boost || 0.2 });
      if (game.inventory.addItem(it, { silent: true })) {
        game.ui.notify(`Récompense : ${it.name}`, ITEM_RARITIES[it.rarity].color);
      }
    }
  }

  // ------------------------------------------------ QUÊTE PRINCIPALE
  _checkMain(type, value) {
    const prog = this.game.save.progression;
    if (prog.mainStage >= MAIN_QUEST.stages.length) return;
    const st = MAIN_QUEST.stages[prog.mainStage];
    const o = st.objective;
    let ok = false;
    if (o.type === type) {
      if (type === 'talk') ok = value === o.target;
      else if (type === 'boss' || type === 'reach') ok = value === o.target;
    }
    if (!ok) return;
    this._grantRewards(st.rewards || {});
    prog.mainStage += 1;
    this.game.audio.sfx('quest');
    if (prog.mainStage >= MAIN_QUEST.stages.length) {
      this.game.ui.notify("La quête principale est accomplie ! Nyxar est vaincu.", '#ffd27a');
      this.game.events.emit('mainQuestCompleted');
      this.game.events.emit('victory');
    } else {
      const next = MAIN_QUEST.stages[prog.mainStage];
      this.game.ui.notify(`Quête principale : ${next.text}`, '#ffd27a');
      // ouvrir le portail astral quand les 5 gardiens sont vaincus
      if (prog.mainStage === 6 && !prog.astralUnlocked) {
        prog.astralUnlocked = true;
        this.game.world.setPortalUnlocked && this.game.world.setPortalUnlocked(true);
        this.game.ui.notify("Les cinq reliques résonnent : le Portail Astral est ouvert !", '#b08aff');
        this.game.fx.levelUp(this.game.player.position);
        this.game.events.emit('portalUnlocked');
      }
      this.game.events.emit('mainStageChanged', { stage: prog.mainStage });
    }
    this.game.events.emit('questsChanged');
    this.game.events.emit('saveDirty');
  }

  // ------------------------------------------------ CONTRATS DU TABLEAU
  refreshOffers(regionId) {
    const key = regionId + '_' + (this.state.bountyLevel || 1);
    if (this.state.offerKey === key && this.state.offers.length) return this.state.offers;
    const reg = REGIONS[regionId] || REGIONS.aetheria;
    const rng = seededRandom(hashString('bounty_' + key));
    const lvl = (this.state.bountyLevel || 1);
    const [lo, hi] = reg.enemyLevel;
    const enemyType = reg.enemies[Math.floor(rng() * reg.enemies.length)];
    const enemyName = { slime: 'slimes', goblin: 'gobelins', wolf: 'loups', spider: 'araignées', treant: 'ents', sprite: 'fées', ice_wolf: 'loups des neiges', ice_golem: 'golems de glace', dragonling: 'dragonnets', scarab: 'scarabées', mummy: 'momies', sand_wraith: 'spectres', skeleton: 'squelettes', dark_knight: 'chevaliers déchus', shade: 'ombres', crab: 'crabes', pirate: 'pirates', siren: 'sirènes', astral_sentinel: 'sentinelles', void_wisp: 'lueurs du vide', star_golem: 'colosses stellaires' }[enemyType] || enemyType;
    const resource = reg.resources[Math.floor(rng() * reg.resources.length)];
    const resName = RESOURCES[resource] ? RESOURCES[resource].name.toLowerCase() : resource;
    const baseXp = Math.round((30 + lvl * 26) * (1 + (lo || 1) * 0.25));
    const baseGold = 40 + lvl * 28 + (lo || 1) * 12;
    const killCount = 3 + Math.floor(lvl / 6);
    const offers = [
      {
        id: `bounty_${regionId}_${lvl}_kill`, name: `Contrat : chasse aux ${enemyName}`, type: 'bounty', giver: 'board', region: regionId,
        desc: `Éliminer ${killCount} ${enemyName} dans la région.`,
        objectives: [{ type: 'kill', target: enemyType, region: regionId, count: killCount, desc: `Tuer ${killCount} ${enemyName}` }],
        rewards: { xp: baseXp, gold: baseGold },
      },
      {
        id: `bounty_${regionId}_${lvl}_collect`, name: `Contrat : récolte de ${resName}`, type: 'bounty', giver: 'board', region: regionId,
        desc: `Rapporter ${3 + Math.floor(lvl / 10)} unités de ${resName}.`,
        objectives: [{ type: 'collect', resource, count: 3 + Math.floor(lvl / 10), desc: `Récolter ${3 + Math.floor(lvl / 10)} × ${resName}` }],
        rewards: { xp: Math.round(baseXp * 0.8), gold: Math.round(baseGold * 0.9), items: [{ id: 'potion_hp', count: 1 }] },
      },
      {
        id: `bounty_${regionId}_${lvl}_chest`, name: 'Contrat : chasse au trésor', type: 'bounty', giver: 'board', region: regionId,
        desc: 'Ouvrir un coffre dans la région.',
        objectives: [{ type: 'chest', region: regionId, count: 1, desc: 'Ouvrir 1 coffre de la région' }],
        rewards: { xp: Math.round(baseXp * 0.7), gold: Math.round(baseGold * 0.6), tickets: 1 },
      },
    ];
    this.state.offerKey = key;
    this.state.offers = offers;
    return offers;
  }

  // Tableau des contrats : dialogue listant les contrats de la région
  getBoardDialogue(regionId) {
    const reg = REGIONS[regionId] || REGIONS.aetheria;
    const offers = this.refreshOffers(regionId);
    const lines = [`Tableau des contrats de ${reg.name}.`];
    const options = [];
    for (const o of offers) {
      if (this.state.active.includes(o.id)) { lines.push(`• ${o.name} — en cours`); continue; }
      const rw = o.rewards || {};
      lines.push(`• ${o.name} : ${o.desc} — Récompense : ${rw.xp || 0} XP, ${rw.gold || 0} or${rw.tickets ? ', ' + rw.tickets + ' ticket' : ''}`);
      options.push({ label: `Accepter : ${o.name}`, action: 'accept:' + o.id });
    }
    lines.push(`Contrats accomplis : ${(this.state.bountyLevel || 1) - 1}. De nouveaux contrats apparaissent après chaque réussite.`);
    options.push({ label: 'Fermer', action: 'close' });
    return { name: 'Tableau des contrats', title: reg.name, color: '#ffd27a', lines, options };
  }

  // ------------------------------------------------ DIALOGUES
  getDialogue(npcId) {
    const npc = this.npcs.find(n => n.def.id === npcId);
    if (!npc) return null;
    const def = npc.def;
    const game = this.game;
    const prog = game.save.progression;
    // événement de conversation (fait avancer la quête principale au stade 0)
    const beforeStage = prog.mainStage;
    game.events.emit('npcTalked', { npcId });
    this._checkMain('talk', npcId);

    const lines = [];
    const options = [];
    // lignes contextuelles
    if (def.id === 'elder_mira') {
      if (beforeStage === 0) {
        lines.push("Le portail astral s'est réveillé et les gardiens des royaumes sont corrompus. Cinq reliques les lient : la Forêt, Drakmor, Solarys, les Terres Maudites et l'Archipel.");
        lines.push("Rends-toi au Refuge des Racines, à l'ouest, et terrasse Sylvath. Commence par là, et le reste suivra.");
        options.push({ label: "J'accepte cette mission.", action: 'close' });
      } else if (prog.mainStage >= MAIN_QUEST.stages.length) {
        lines.push("Le royaume est sauvé grâce à toi. Repose-toi, héros d'Aetheria.");
      } else {
        lines.push("Les reliques t'attendent. " + this.getMainStage().text);
      }
    } else if (def.id === 'oracle_astral') {
      lines.push("La magie astrale imprègne chaque pierre de cette île. Nyxar se terre au centre, gardé par ses serviteurs.");
    } else if (def.id === 'marchand_borin' || def.role === 'merchant') {
      lines.push(def.greeting);
    } else {
      lines.push(def.greeting);
    }
    // quêtes disponibles
    for (const q of Object.values(QUESTS)) {
      if (q.giver !== npcId) continue;
      if (this.state.active.includes(q.id) || this.state.completed.includes(q.id)) continue;
      options.push({ label: `Accepter : ${q.name}`, action: 'accept:' + q.id });
    }
    for (const id of this.state.active) {
      const q = this.getQuest(id);
      if (q && q.giver === npcId) options.push({ label: `Parler de : ${q.name}`, action: 'info:' + id });
    }
    if (def.role === 'merchant') {
      options.push({ label: 'Acheter une potion de soin — 35 or', action: 'buy:potion_hp:35' });
      options.push({ label: 'Acheter une potion de mana — 40 or', action: 'buy:potion_mp:40' });
    }
    options.push({ label: 'Quitter', action: 'close' });
    return { npcId, name: def.name, title: def.title, color: def.appearance ? def.appearance.outfitColor : '#8a6a3a', lines, options };
  }

  handleDialogueAction(action) {
    const game = this.game;
    if (!action || action === 'close') return null;
    if (action.startsWith('accept:')) {
      const id = action.slice(7);
      const isBounty = !QUESTS[id];
      if (isBounty) {
        const offer = (this.state.offers || []).find(o => o.id === id);
        if (offer && !this.state.bounties.some(b => b.id === id)) this.state.bounties.push(offer);
      }
      this.acceptQuest(id);
      if (isBounty) {
        const b = this.state.bounties.find(x => x.id === id);
        return this.getBoardDialogue(b && b.region ? b.region : (game.world.regionId || 'aetheria'));
      }
      const q = QUESTS[id];
      return { name: q ? q.name : 'Quête', title: '', color: '#ffd27a', lines: [q ? q.desc : ''], options: [{ label: 'Continuer', action: 'close' }] };
    }
    if (action.startsWith('info:')) {
      const id = action.slice(5);
      const q = this.getQuest(id);
      if (!q) return null;
      const prog = this.state.progress[id] || [];
      const lines = q.objectives.map((o, i) => `• ${o.desc} (${Math.min(prog[i] || 0, o.count)}/${o.count})`);
      return { name: q.name, title: 'En cours', color: '#ffd27a', lines, options: [{ label: 'Quitter', action: 'close' }] };
    }
    if (action.startsWith('buy:')) {
      const [, itemId, priceStr] = action.split(':');
      const price = parseInt(priceStr, 10) || 35;
      if (game.inventory.gold < price) {
        game.ui.notify('Pas assez d’or.', 'warn'); game.audio.sfx('error');
        return { name: 'Borin', title: 'Marchand', color: '#8a6a3a', lines: ["Hélas, il te manque quelques pièces d'or."], options: [{ label: 'Quitter', action: 'close' }] };
      }
      game.inventory.addGold(-price);
      game.inventory.addConsumable(itemId, 1);
      game.audio.sfx('coin');
      const nm = itemId === 'potion_hp' ? 'potion de soin' : 'potion de mana';
      return { name: 'Borin', title: 'Marchand', color: '#8a6a3a', lines: [`Voilà une ${nm} pour toi. Que les étoiles veillent sur ta route !`], options: [{ label: 'Autre chose', action: 'reopen_shop' }, { label: 'Quitter', action: 'close' }] };
    }
    if (action === 'reopen_shop') return this.getDialogue('marchand_borin');
    return null;
  }

  // Ouvre le tableau des contrats de la région (appelé par Game)
  getBoardOffers(regionId) { return this.refreshOffers(regionId); }

  // ------------------------------------------------ SUIVI DES ÉVÉNEMENTS
  _bindEvents() {
    const ev = this.game.events;
    ev.on('enemyKilled', (p) => {
      this._progressActive('kill', p.type, { region: p.region });
      this.game.events.emit('questsChanged');
    });
    ev.on('bossDefeated', (p) => {
      this._progressActive('boss', p.bossId);
      this._checkMain('boss', p.bossId);
    });
    ev.on('resourceGained', (p) => {
      this._progressActive('collect', p.id, { count: p.count || 1 });
    });
    ev.on('itemGained', (p) => {
      if (!p.item) return;
      this._progressActive('collect', p.item.baseId || p.item.id, { count: p.item.count || 1 });
    });
    ev.on('chestOpened', (p) => {
      this._progressActive('chest', null, { region: p.region });
    });
    ev.on('crafted', () => { this._progressActive('craft', null); });
    ev.on('dungeonCleared', (p) => { this._progressActive('dungeon', p.id); });
    ev.on('familyRolled', () => { this._progressActive('roll', null); });
    ev.on('regionDiscovered', (p) => {
      this._progressActive('reach', p.region);
      this._checkMain('reach', p.region);
    });
  }

  // ------------------------------------------------ ÉVÉNEMENTS ALÉATOIRES
  update(dt) {
    const game = this.game;
    this._animateNPCs(dt);
    if (game.state !== 'playing' || !game.player || !game.player.alive) return;
    if (game.world.inDungeon) return;
    this.state.eventTimer = (this.state.eventTimer ?? 50) - dt;
    if (this.state.eventTimer > 0) return;
    this.state.eventTimer = rand(45, 90);
    this._triggerRandomEvent();
  }

  // Animation de repos des PNJ : respiration, regard vers le joueur, cape, cheveux
  _animateNPCs(dt) {
    const player = this.game.player;
    this._npcT = (this._npcT || 0) + dt;
    const t0 = this._npcT;
    const px = player ? player.position.x : 0, pz = player ? player.position.z : 0;
    for (const n of this.npcs) {
      const P = n.parts;
      if (!P) continue;
      const dx = px - n.x, dz = pz - n.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 4900) continue;
      const t = t0 + n.phase;
      const k = 1 - Math.exp(-6 * dt);
      if (P.torso) {
        P.torso.rotation.x += (0.025 + Math.sin(t * 1.6) * 0.014 - P.torso.rotation.x) * k;
        P.torso.rotation.z = Math.sin(t * 0.9) * 0.022;
        P.torso.position.y = 0.07 + Math.sin(t * 1.6 + 0.4) * 0.006;
      }
      if (P.head) {
        let want = Math.sin(t * 0.55) * 0.2;
        if (d2 < 81) {
          let a = Math.atan2(dx, dz) - n.baseRot;
          while (a > Math.PI) a -= Math.PI * 2;
          while (a < -Math.PI) a += Math.PI * 2;
          want = Math.max(-0.85, Math.min(0.85, a)) * 0.85;
        }
        P.head.rotation.y += (want - P.head.rotation.y) * (1 - Math.exp(-3.5 * dt));
        P.head.rotation.x += (Math.sin(t * 1.3) * 0.025 - 0.02 - P.head.rotation.x) * k;
      }
      if (P.armL) { P.armL.rotation.x += (Math.sin(t * 1.6 + 0.6) * 0.04 - 0.04 - P.armL.rotation.x) * k; P.armL.rotation.z += (0.1 - P.armL.rotation.z) * k; }
      if (P.armR) { P.armR.rotation.x += (Math.sin(t * 1.6 + 2.1) * 0.04 - 0.04 - P.armR.rotation.x) * k; P.armR.rotation.z += (-0.1 - P.armR.rotation.z) * k; }
      if (P.foreL) P.foreL.rotation.x += (-0.22 + Math.sin(t * 1.5) * 0.04 - P.foreL.rotation.x) * k;
      if (P.foreR) P.foreR.rotation.x += (-0.26 + Math.sin(t * 1.5 + 1) * 0.04 - P.foreR.rotation.x) * k;
      if (P.legL) { P.legL.rotation.x *= 0.9; P.legL.rotation.z += (0.03 - P.legL.rotation.z) * k; }
      if (P.legR) { P.legR.rotation.x *= 0.9; P.legR.rotation.z += (-0.03 - P.legR.rotation.z) * k; }
      if (P.cape && P.cape.length) {
        for (let i = 0; i < P.cape.length; i++) {
          const w = 0.11 + Math.sin(t * 2.1 - i * 0.7) * 0.035;
          P.cape[i].rotation.x += (w - P.cape[i].rotation.x) * (1 - Math.exp(-7 * dt));
          P.cape[i].rotation.z += (Math.sin(t * 1.7 - i * 0.5) * 0.03 - P.cape[i].rotation.z) * (1 - Math.exp(-5 * dt));
        }
      }
      if (P.hairBack) P.hairBack.rotation.x += (0.04 + Math.sin(t * 2.6) * 0.03 - P.hairBack.rotation.x) * k;
      if (P.ponytail) { P.ponytail.rotation.x += (0.05 + Math.sin(t * 3.1) * 0.06 - P.ponytail.rotation.x) * k; P.ponytail.rotation.z = Math.sin(t * 2.0 + 0.5) * 0.07; }
    }
  }

  _triggerRandomEvent() {
    const game = this.game, p = game.player;
    const regionId = game.world.regionId;
    const reg = REGIONS[regionId];
    const roll = Math.random();
    if (roll < 0.3) {
      // étoile filante / bénédiction
      const gain = 40 + p.level * 6;
      game.progression.addXP(gain);
      game.inventory.addResource(pick(['cristal', 'essence', 'herbe']), 1);
      for (let i = 0; i < 5; i++) {
        const x = p.position.x + rand(-8, 8), z = p.position.z + rand(-8, 8);
        const gy = game.world.getHeight(x, z);
        game.fx.strikeLightning(new THREE.Vector3(x, gy, z), 0xffe8a0, { radius: 1.6, duration: 0.3 });
      }
      game.fx.burst(p.headPos(), 0xffe8a0, { count: 24, speed: 5, life: 1, hemisphere: true, up: 2 });
      game.ui.notify(`Événement : pluie d'étoiles filantes — +${gain} XP et une ressource !`, '#ffe8a0');
    } else if (roll < 0.6) {
      // embuscade
      const types = reg.enemies;
      const [lo, hi] = reg.enemyLevel;
      let spawned = 0;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = rand(9, 13);
        const x = p.position.x + Math.cos(a) * r, z = p.position.z + Math.sin(a) * r;
        if (!game.world.canWalk(x, z)) continue;
        const e = game.enemies.spawnEnemy(pick(types), randInt(lo, hi), { x, z }, { aggro: true });
        if (e) { spawned++; game.fx.magicCircle(new THREE.Vector3(x, game.world.getHeight(x, z), z), 0xff5a4a, 2, 0.6); }
      }
      if (spawned) game.ui.notify('Événement : embuscade !', '#ff6a6a');
    } else if (roll < 0.82) {
      // présent d'un voyageur
      const item = pick(['potion_hp', 'potion_mp', 'elixir']);
      game.inventory.addConsumable(item, 1);
      game.ui.notify("Événement : un voyageur mystérieux vous offre un présent !", '#8fe08a');
      game.audio.sfx('pickup');
    } else {
      // faille : ennemi d'élite
      const a = Math.random() * Math.PI * 2, r = 11;
      const x = p.position.x + Math.cos(a) * r, z = p.position.z + Math.sin(a) * r;
      if (game.world.canWalk(x, z)) {
        const type = pick(reg.enemies);
        const [lo, hi] = reg.enemyLevel;
        const e = game.enemies.spawnEnemy(type, hi, { x, z }, { aggro: true, hpMult: 2.4, dmgMult: 1.35, scaleMult: 1.4, xpMult: 2, name: 'Élite — ' + (reg.enemies.length ? '' : '') });
        if (e) { e.name = 'Élite — ' + e.name; game.fx.magicCircle(new THREE.Vector3(x, game.world.getHeight(x, z), z), 0xb06bff, 3.5, 0.9); game.ui.notify("Événement : une faille s'ouvre, un ennemi d'élite apparaît !", '#b06bff'); game.audio.sfx('portal'); }
      }
    }
  }

  // ------------------------------------------------ AFFICHAGE (HUD / CARTE / MENUS)
  getTracker() {
    const list = [];
    // principale
    const st = this.getMainStage();
    const mainProg = (this.game.save.progression.mainStage || 0) >= MAIN_QUEST.stages.length;
    list.push({
      id: 'main', name: MAIN_QUEST.name, type: 'main', done: mainProg,
      objectives: mainProg ? [{ desc: 'Quête principale terminée', cur: 1, max: 1, done: true }] : [{ desc: st.objective.desc, cur: 0, max: 1, done: false }],
    });
    for (const id of this.state.active) {
      if (id === 'main') continue;
      const q = this.getQuest(id);
      if (!q) continue;
      const prog = this.state.progress[id] || [];
      list.push({
        id: q.id, name: q.name, type: q.type || 'side', region: q.region, done: false,
        objectives: q.objectives.map((o, i) => ({ desc: o.desc, cur: Math.min(prog[i] || 0, o.count), max: o.count, done: (prog[i] || 0) >= o.count })),
      });
    }
    return list;
  }

  getQuestMarkers() {
    const markers = [];
    const game = this.game;
    // marqueur principal
    const stageIdx = game.save.progression.mainStage || 0;
    if (stageIdx < MAIN_QUEST.stages.length) {
      const o = MAIN_QUEST.stages[stageIdx].objective;
      if (o.type === 'talk') {
        const n = this.npcs.find(n => n.def.id === o.target);
        if (n) markers.push({ x: n.x, z: n.z, label: 'Quête principale', kind: 'quest' });
      } else if (o.type === 'boss') {
        const regId = Object.keys(REGIONS).find(r => REGIONS[r].boss === o.target);
        const poi = POI_MARKERS.find(p => p.kind === 'boss' && p.region === regId);
        if (poi) markers.push({ x: poi.x, z: poi.z, label: 'Boss principal', kind: 'quest' });
      } else if (o.type === 'reach') {
        markers.push({ x: 1600, z: 1600, label: 'Royaume Astral', kind: 'portal', astral: true });
      }
    }
    // marqueurs de quêtes actives
    for (const id of this.state.active) {
      if (id === 'main') continue;
      const q = this.getQuest(id);
      if (!q) continue;
      for (const o of q.objectives) {
        let x = null, z = null;
        if (o.type === 'boss') {
          const regId = Object.keys(REGIONS).find(r => REGIONS[r].boss === o.target);
          const poi = POI_MARKERS.find(p => p.kind === 'boss' && p.region === regId);
          if (poi) { x = poi.x; z = poi.z; }
        } else if (o.type === 'dungeon') {
          const poi = POI_MARKERS.find(p => p.kind === 'dungeon' && p.region === o.target);
          if (poi) { x = poi.x; z = poi.z; }
        } else if (q.region) {
          const v = VILLAGES[q.region];
          if (v) { x = v.x; z = v.z; }
        }
        if (x != null) markers.push({ x, z, label: q.name, kind: 'side' });
      }
    }
    // PNJ avec quêtes disponibles
    for (const n of this.npcs) {
      for (const q of Object.values(QUESTS)) {
        if (q.giver === n.def.id && !this.state.active.includes(q.id) && !this.state.completed.includes(q.id)) {
          markers.push({ x: n.x, z: n.z, label: 'Quête disponible : ' + n.def.name, kind: 'npc' });
          break;
        }
      }
    }
    return markers;
  }
}
