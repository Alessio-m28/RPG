// Arcane Realms — Écran de création de personnage avec aperçu 3D en direct

import * as THREE from '../vendor/three.module.js';
import { buildCharacterModel, buildWeaponSet } from '../player/CharacterModel.js';
import { STYLES, STYLE_IDS } from '../combat/CombatStyles.js';
import {
  DEFAULT_APPEARANCE, SKIN_COLORS, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, OUTFIT_NAMES, HAIRSTYLES,
} from '../systems/Progression.js';

const MORPHOLOGIES = [
  { id: 'male', label: 'Homme' },
  { id: 'female', label: 'Femme' },
  { id: 'neutral', label: 'Neutre' },
];

export class CreationScreen {
  constructor(host, game) {
    this.host = host;
    this.game = game;
    this.open_ = false;
    this.onStart = null;
    this.onBack = null;
    this.cfg = {
      name: '',
      appearance: Object.assign({}, DEFAULT_APPEARANCE),
      styleId: 'longsword',
    };
    this._raf = 0;
    this._last = 0;
    this._buildDOM();
  }

  _buildDOM() {
    const host = this.host;
    host.innerHTML = `
      <div class="creation-wrap">
        <header class="creation-head">
          <div class="crest">✦</div>
          <h1>Création du personnage</h1>
          <p>Façonnez votre héritier et choisissez la voie des armes qui guidera vos pas dans les Sept Royaumes.</p>
        </header>
        <div class="creation-body">
          <section class="creation-panel creation-controls">
            <div class="field">
              <label for="cc-name">Nom du héros</label>
              <input id="cc-name" type="text" maxlength="18" placeholder="Sans-Nom" autocomplete="off" />
            </div>
            <div class="field">
              <label>Morphologie</label>
              <div class="seg-row" id="cc-morph"></div>
            </div>
            <div class="field">
              <label>Coiffure</label>
              <div class="seg-row" id="cc-hair"></div>
            </div>
            <div class="field">
              <label>Tenue de départ</label>
              <select id="cc-outfit"></select>
            </div>
            <div class="field">
              <label>Couleur de peau</label>
              <div class="swatch-row" id="cc-skin"></div>
            </div>
            <div class="field">
              <label>Couleur des cheveux</label>
              <div class="swatch-row" id="cc-haircolor"></div>
            </div>
            <div class="field">
              <label>Couleur des yeux</label>
              <div class="swatch-row" id="cc-eyes"></div>
            </div>
            <div class="field">
              <label>Couleur de la tenue</label>
              <div class="swatch-row" id="cc-outfitcolor"></div>
            </div>
          </section>
          <section class="creation-stage">
            <canvas id="creation-canvas"></canvas>
            <div class="creation-stage-label">
              <span id="cc-style-name"></span>
              <span class="dot">•</span>
              <span id="cc-morph-label"></span>
            </div>
          </section>
          <section class="creation-panel creation-styles">
            <div class="panel-title">Style de combat <span class="hint">(20 voies disponibles)</span></div>
            <div class="style-grid" id="cc-styles"></div>
            <div class="style-detail" id="cc-style-detail"></div>
          </section>
        </div>
        <footer class="creation-foot">
          <button class="btn btn-ghost" id="cc-back">← Retour</button>
          <button class="btn btn-primary btn-big" id="cc-start">Forger ma légende ⚔</button>
        </footer>
      </div>
    `;
    this.el = host.querySelector('.creation-wrap');
    this.canvas = host.querySelector('#creation-canvas');
    this.nameInput = host.querySelector('#cc-name');
    this.styleDetail = host.querySelector('#cc-style-detail');
    this.styleNameEl = host.querySelector('#cc-style-name');
    this.morphLabelEl = host.querySelector('#cc-morph-label');

    // morphologie
    const morphEl = host.querySelector('#cc-morph');
    for (const m of MORPHOLOGIES) {
      const b = document.createElement('button');
      b.className = 'seg-btn'; b.textContent = m.label; b.dataset.id = m.id;
      b.onclick = () => { this.cfg.appearance.morphology = m.id; this._sync(); this._rebuild(); };
      morphEl.appendChild(b);
    }
    // coiffure
    const hairEl = host.querySelector('#cc-hair');
    HAIRSTYLES.forEach((name, i) => {
      const b = document.createElement('button');
      b.className = 'seg-btn'; b.textContent = name; b.dataset.id = String(i);
      b.onclick = () => { this.cfg.appearance.hairstyle = i; this._sync(); this._rebuild(); };
      hairEl.appendChild(b);
    });
    // tenue
    const outfitSel = host.querySelector('#cc-outfit');
    OUTFIT_NAMES.forEach((name, i) => {
      const o = document.createElement('option');
      o.value = String(i); o.textContent = `${i + 1}. ${name}`;
      outfitSel.appendChild(o);
    });
    outfitSel.onchange = () => { this.cfg.appearance.outfit = parseInt(outfitSel.value, 10) || 0; this._sync(); this._rebuild(); };
    this.outfitSel = outfitSel;
    // palettes
    const swatch = (containerId, colors, key) => {
      const row = host.querySelector(containerId);
      colors.forEach((col) => {
        const b = document.createElement('button');
        b.className = 'swatch'; b.style.background = col; b.dataset.color = col; b.title = col;
        b.onclick = () => { this.cfg.appearance[key] = col; this._sync(); this._rebuild(); };
        row.appendChild(b);
      });
    };
    swatch('#cc-skin', SKIN_COLORS, 'skin');
    swatch('#cc-haircolor', HAIR_COLORS, 'hair');
    swatch('#cc-eyes', EYE_COLORS, 'eyes');
    swatch('#cc-outfitcolor', OUTFIT_COLORS, 'outfitColor');

    // styles
    const styleGrid = host.querySelector('#cc-styles');
    for (const id of STYLE_IDS) {
      const st = STYLES[id];
      const card = document.createElement('button');
      card.className = 'style-card'; card.dataset.id = id;
      card.innerHTML = `<span class="style-card-name">${st.name}</span><span class="style-card-type">${st.type === 'melee' ? 'Mêlée' : 'Distance'} • ${st.skills.length + 1} tech.</span>`;
      card.onclick = () => { this.cfg.styleId = id; this._sync(); this._rebuildWeapon(); this._updateStyleDetail(); };
      styleGrid.appendChild(card);
    }
    this.nameInput.addEventListener('input', () => { this.cfg.name = this.nameInput.value.slice(0, 18); });
    this.nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.nameInput.blur(); });

    host.querySelector('#cc-back').onclick = () => { if (this.onBack) this.onBack(); };
    host.querySelector('#cc-start').onclick = () => {
      const name = (this.nameInput.value || '').trim() || 'Sans-Nom';
      this.cfg.name = name.slice(0, 18);
      if (this.onStart) this.onStart({ name: this.cfg.name, appearance: Object.assign({}, this.cfg.appearance), styleId: this.cfg.styleId });
    };
  }

  // ---------------------------------------------------------- aperçu 3D
  _initPreview() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    this.camera.position.set(0, 1.5, 4.6);
    this.camera.lookAt(0, 1.05, 0);
    const hemi = new THREE.HemisphereLight(0xcfd8ff, 0x3a2f4a, 1.5);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe2b8, 2.4);
    key.position.set(2.5, 4, 3.5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fd0ff, 1.7);
    rim.position.set(-3, 2.5, -2.5);
    this.scene.add(rim);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: 0x6a5ab8, transparent: true, opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.01;
    this.scene.add(ground);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.5, 48), new THREE.MeshBasicMaterial({ color: 0xd8b45a, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    this.scene.add(ring);
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);

    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
  }

  _resize() {
    if (!this.canvas) return;
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _buildModel() {
    if (this.pivot.children.length) {
      for (const c of [...this.pivot.children]) this.pivot.remove(c);
    }
    const built = buildCharacterModel(this.cfg.appearance);
    const g = built.group;
    const handR = new THREE.Group(); handR.position.set(0, -0.055, 0.035);
    const handL = new THREE.Group(); handL.position.set(0, -0.055, 0.035);
    (built.parts.handR || built.parts.armR).add(handR);
    (built.parts.handL || built.parts.armL).add(handL);
    // pose de repos
    built.parts.armR.rotation.x = -0.85;
    built.parts.armR.rotation.z = -0.12;
    built.parts.armL.rotation.x = -0.08;
    built.parts.armL.rotation.z = 0.1;
    if (built.parts.forearmR) built.parts.forearmR.rotation.x = -0.45;
    if (built.parts.forearmL) built.parts.forearmL.rotation.x = -0.2;
    built.parts.legL.rotation.z = 0.045;
    built.parts.legR.rotation.z = -0.045;
    built.parts.head.rotation.y = 0.1;
    built.parts.head.rotation.x = -0.03;
    this.pivot.add(g);
    this.modelGroup = g;
    g.userData.parts = built.parts;
    this.handR = handR; this.handL = handL;
    // armure / cape de tenue : rien de plus
    this._rebuildWeapon();
  }

  _rebuildWeapon() {
    if (!this.handR) return;
    while (this.handR.children.length) this.handR.remove(this.handR.children[0]);
    while (this.handL.children.length) this.handL.remove(this.handL.children[0]);
    const style = STYLES[this.cfg.styleId];
    const set = buildWeaponSet(this.cfg.styleId, style.color || 0x9fe8ff);
    if (set.right) this.handR.add(set.right);
    if (set.left) this.handL.add(set.left);
    const longR = ['greatsword', 'scythe', 'spear', 'hammer', 'staff', 'axe', 'whip', 'holylance', 'crossbow'];
    const g = this.modelGroup;
    if (g) {
      g.position.y = -0.05;
      g.rotation.y = 0.35;
    }
    if (this.modelGroup && this.modelGroup.children[0]) {
      // arme lourde : incliner le bras pour ne pas planter la lame dans le sol
    }
    this._updateStyleDetail();
  }

  _updateStyleDetail() {
    const st = STYLES[this.cfg.styleId];
    if (!st) return;
    this.styleNameEl.textContent = st.name;
    this.morphLabelEl.textContent = (MORPHOLOGIES.find(m => m.id === this.cfg.appearance.morphology) || MORPHOLOGIES[0]).label;
    const traits = (st.traits || []).map(t => `<span class="trait-chip">${t}</span>`).join('');
    const skills = st.skills.map((s, i) => `<li><b>${s.name}</b> <span class="lvl">Nv.${s.lvl}</span><em>${s.desc}</em></li>`).join('');
    this.styleDetail.innerHTML = `
      <p class="style-desc">${st.desc}</p>
      <div class="trait-row">${traits}</div>
      <ul class="style-skill-list">${skills}<li class="ult"><b>${st.ult.name}</b> <span class="lvl">Ultime</span><em>${st.ult.desc}</em></li></ul>
      <div class="style-stats-line">Dégâts ×${st.dmgMult} • Vitesse ×${st.speed} • Portée ${st.range} m • Critique +${Math.round((st.critBonus || 0) * 100)} %</div>
    `;
  }

  _sync() {
    const a = this.cfg.appearance;
    this.el.querySelectorAll('#cc-morph .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.id === a.morphology));
    this.el.querySelectorAll('#cc-hair .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.id === String(a.hairstyle)));
    this.outfitSel.value = String(a.outfit || 0);
    const syncRow = (sel, key) => this.el.querySelectorAll(sel + ' .swatch').forEach(b => b.classList.toggle('active', b.dataset.color === a[key]));
    syncRow('#cc-skin', 'skin'); syncRow('#cc-haircolor', 'hair'); syncRow('#cc-eyes', 'eyes'); syncRow('#cc-outfitcolor', 'outfitColor');
    this.el.querySelectorAll('.style-card').forEach(c => c.classList.toggle('active', c.dataset.id === this.cfg.styleId));
    this.styleNameEl.textContent = STYLES[this.cfg.styleId].name;
    this.morphLabelEl.textContent = (MORPHOLOGIES.find(m => m.id === a.morphology) || MORPHOLOGIES[0]).label;
  }

  _rebuild() { this._buildModel(); this._sync(); }

  open(onStart, onBack) {
    this.onStart = onStart; this.onBack = onBack;
    this.open_ = true;
    this.host.classList.remove('hidden');
    // réinitialiser avec des valeurs par défaut à chaque nouvelle partie
    this.nameInput.value = '';
    this.cfg = { name: '', appearance: Object.assign({}, DEFAULT_APPEARANCE), styleId: 'longsword' };
    this._initPreview();
    this._resize();
    this._buildModel();
    this._sync();
    this._updateStyleDetail();
    this._last = performance.now();
    const loop = (now) => {
      if (!this.open_) return;
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      if (this.pivot) this.pivot.rotation.y += dt * 0.55;
      // respiration et mouvements secondaires de l'aperçu
      this._previewT = (this._previewT || 0) + dt;
      const pp = this.modelGroup && this.modelGroup.userData.parts;
      if (pp) {
        const pt = this._previewT, br = Math.sin(pt * 1.8);
        if (pp.torso) pp.torso.rotation.x = 0.03 + br * 0.015;
        if (pp.head) pp.head.rotation.y = 0.1 + Math.sin(pt * 0.6) * 0.16;
        if (pp.armR) pp.armR.rotation.x = -0.85 + br * 0.035;
        if (pp.forearmR) pp.forearmR.rotation.x = -0.45 + br * 0.04;
        if (pp.cape) pp.cape.forEach((seg, i) => { seg.rotation.x = 0.1 + Math.sin(pt * 2.1 - i * 0.7) * 0.04; });
        if (pp.hairBack) pp.hairBack.rotation.x = 0.05 + Math.sin(pt * 2.3) * 0.04;
      }
      this.renderer.render(this.scene, this.camera);
    };
    this._raf = requestAnimationFrame(loop);
  }

  close() {
    this.open_ = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this.host.classList.add('hidden');
  }
}
