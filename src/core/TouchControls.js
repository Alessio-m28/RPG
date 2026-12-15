// Arcane Realms — Commandes tactiles : joystick virtuel, caméra au doigt, boutons d'action, barre de menus

const $ = (id) => document.getElementById(id);

function prefersTouch() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('touch') === '0') return false;
    if (q.get('touch') === '1') return true;
    if (localStorage.getItem('arcane_touch_v1') === '1') return true;
  } catch (e) { /* ignore */ }
  const mm = (s) => !!(window.matchMedia && window.matchMedia(s).matches);
  const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
  if (mm('(pointer: coarse)')) return true;
  return hasTouch && mm('(hover: none)');
}

const MENU_BUTTONS = [
  ['pause', '☰', 'Pause'],
  ['inventory', '🎒', 'Inventaire'],
  ['character', '🧝', 'Personnage'],
  ['roll', '🎲', 'Roll'],
  ['quests', '📜', 'Quêtes'],
  ['map', '🗺️', 'Carte'],
];

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.enabled = false;
    this.dom = null;
    this.joy = { id: null, x: 0, y: 0, mag: 0 };
    this.look = { id: null, x: 0, y: 0 };
    this.holdLeft = false;
    this.holdRight = false;
    this._synth = new Set();
    this._active = false;
    this._raf = 0;
    if (prefersTouch()) this.enable();
    // écrans hybrides : activer si le pointeur principal devient tactile
    if (window.matchMedia) {
      const mq = window.matchMedia('(pointer: coarse)');
      const onChange = () => { if (mq.matches && !this.enabled) this.enable(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    document.body.classList.add('touch-mode');
    const input = this.game.input;
    input.isTouchDevice = true;
    // la caméra du joueur lit mouse.dx/dy quand mouse.locked vaut true : on réutilise ce canal pour le glissement tactile
    input.mouse.locked = true;
    this._build();
    this._bind();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  // ------------------------------------------------------------ CONSTRUCTION DOM
  _build() {
    const host = $('app') || document.body;
    const root = document.createElement('div');
    root.id = 'touch-ui';
    const menuHtml = MENU_BUTTONS.map(([tab, icon, label]) =>
      `<button class="t-menu" type="button" data-menu="${tab}" aria-label="${label}" title="${label}">${icon}</button>`).join('');
    root.innerHTML = `
      <div class="t-topbar">${menuHtml}</div>
      <div class="t-joy" id="t-joy" aria-label="Déplacement">
        <div class="t-joy-ring"></div>
        <div class="t-joy-knob" id="t-joy-knob"></div>
      </div>
      <div class="t-actions">
        <button class="t-btn t-small t-area-block" id="t-block" type="button" aria-label="Garde">🛡<span>Garde</span></button>
        <button class="t-btn t-small t-area-jump" id="t-jump" type="button" aria-label="Saut">⤒<span>Saut</span></button>
        <button class="t-btn t-small t-area-inter" id="t-interact" type="button" aria-label="Action">✋<span>Action</span></button>
        <button class="t-btn t-small t-area-dodge" id="t-dodge" type="button" aria-label="Esquive">💨<span>Esquive</span></button>
        <button class="t-btn t-atk t-area-atk" id="t-atk" type="button" aria-label="Attaque">⚔<span>Attaque</span></button>
      </div>
    `;
    host.appendChild(root);
    this.root = root;
    this.joyEl = $('t-joy');
    this.knobEl = $('t-joy-knob');
  }

  // ------------------------------------------------------------ ÉVÉNEMENTS
  _bind() {
    const game = this.game, input = game.input;
    const root = this.root;

    // --- barre de menus (pause + raccourcis)
    root.querySelectorAll('.t-menu').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        const tab = btn.dataset.menu;
        game.audio.unlock(); game.audio.sfx('ui');
        if (tab === 'pause') game.ui.openPause();
        else game.ui.menus.open(tab);
      });
    });

    // --- caméra au doigt sur le canvas
    const cv = game.canvas;
    const endLook = (e) => { if (this.look.id !== null && e.pointerId === this.look.id) this.look.id = null; };
    cv.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.pointerType === 'mouse') return;
      if (this.look.id !== null) return;
      if (!this._canPlay()) return;
      this.look.id = e.pointerId; this.look.x = e.clientX; this.look.y = e.clientY;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      if (this.look.id !== e.pointerId) return;
      const dx = e.clientX - this.look.x, dy = e.clientY - this.look.y;
      this.look.x = e.clientX; this.look.y = e.clientY;
      if (!this._canPlay()) return;
      const k = 1.5;
      input.mouse.dx += dx * k;
      input.mouse.dy += dy * k;
      e.preventDefault();
    });
    window.addEventListener('pointerup', endLook);
    window.addEventListener('pointercancel', endLook);

    // --- joystick virtuel
    const joy = this.joyEl;
    const moveJoy = (e) => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const max = r.width * 0.3;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const k = Math.min(1, max / dist);
      dx *= k; dy *= k;
      this.joy.x = dx / max; this.joy.y = dy / max; this.joy.mag = Math.min(1, dist / max);
      this.knobEl.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    };
    const endJoy = (e) => {
      if (this.joy.id === null || e.pointerId !== this.joy.id) return;
      this.joy.id = null; this.joy.x = 0; this.joy.y = 0; this.joy.mag = 0;
      this.knobEl.style.transform = 'translate(-50%, -50%)';
      this._applySynth();
    };
    joy.addEventListener('pointerdown', (e) => {
      if (this.joy.id !== null) return;
      this.joy.id = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      moveJoy(e);
      e.preventDefault(); e.stopPropagation();
    });
    joy.addEventListener('pointermove', (e) => {
      if (this.joy.id !== e.pointerId) return;
      moveJoy(e); e.preventDefault();
    });
    joy.addEventListener('pointerup', endJoy);
    joy.addEventListener('pointercancel', endJoy);
    joy.addEventListener('lostpointercapture', endJoy);

    // --- boutons d'action
    const press = (el, on) => el.classList.toggle('pressed', !!on);
    const holdButton = (el, button, flag) => {
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        game.audio.unlock();
        if (this[flag]) return;
        this[flag] = true; press(el, true);
        input.pressMouse(button, true);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      const up = (e) => {
        if (!this[flag]) return;
        this[flag] = false; press(el, false);
        input.pressMouse(button, false);
        if (e) e.preventDefault();
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
    };
    holdButton($('t-atk'), 0, 'holdLeft');
    holdButton($('t-block'), 2, 'holdRight');

    const tapButton = (el, action) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        game.audio.unlock();
        press(el, true);
        input.pressAction(action);
      });
      const up = (e) => { press(el, false); if (e) e.preventDefault(); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };
    tapButton($('t-jump'), 'jump');
    tapButton($('t-dodge'), 'dodge');
    tapButton($('t-interact'), 'interact');

    // --- barre de compétences tactile (les emplacements du HUD déclenchent leurs actions)
    const barHost = $('hud-bottomright');
    if (barHost) {
      barHost.addEventListener('pointerdown', (e) => {
        if (!this.enabled || !this._canPlay()) return;
        const slotEl = e.target.closest && e.target.closest('.skill-slot');
        if (!slotEl) return;
        const slots = [...document.querySelectorAll('#skillbar .skill-slot')];
        const idx = slots.indexOf(slotEl);
        const entry = idx >= 0 && game.ui.skillSlots ? game.ui.skillSlots[idx] : null;
        if (!entry || !entry.def) return;
        e.preventDefault();
        game.audio.unlock();
        input.pressAction(entry.def.key);
        slotEl.classList.add('tapped');
        setTimeout(() => slotEl.classList.remove('tapped'), 140);
      }, { passive: false });
    }

    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _canPlay() {
    const g = this.game;
    return g.state === 'playing' && !g.ui.isModalOpen() && g.player && g.player.alive;
  }

  // ------------------------------------------------------------ BOUCLE DE SYNCHRO
  _loop() {
    if (!this.enabled) return;
    this._raf = requestAnimationFrame(() => this._loop());
    this._sync();
  }

  _sync() {
    const g = this.game, input = g.input;
    const active = this._canPlay();
    if (active !== this._active) {
      this._active = active;
      document.body.classList.toggle('t-playing', active);
      if (!active) {
        // relâcher les boutons tenus et les touches virtuelles quand un menu s'ouvre ou à la mort
        if (this.holdLeft) { this.holdLeft = false; input.pressMouse(0, false); const b = $('t-atk'); if (b) b.classList.remove('pressed'); }
        if (this.holdRight) { this.holdRight = false; input.pressMouse(2, false); const b = $('t-block'); if (b) b.classList.remove('pressed'); }
        this.joy.id = null; this.joy.x = 0; this.joy.y = 0; this.joy.mag = 0;
        this.look.id = null;
        if (this.knobEl) this.knobEl.style.transform = 'translate(-50%, -50%)';
      }
    }
    if (active) {
      this._applySynth();
      const inter = $('t-interact');
      if (inter) inter.classList.toggle('ready', !!g._nearest);
    } else if (this._synth.size) {
      for (const c of this._synth) input.keysDown.delete(c);
      this._synth.clear();
    }
  }

  // Injecte le joystick dans les touches de déplacement (keysDown) pour réutiliser le contrôleur du joueur.
  _applySynth() {
    const input = this.game.input, b = input.bindings;
    const want = new Set();
    if (this._active && this.joy.id !== null && this.joy.mag > 0.24) {
      const push = (act, code) => { if (code) want.add(code); };
      const first = (act) => (b[act] && b[act][0]) || null;
      const fx = this.joy.x, fy = this.joy.y; // fy < 0 = poussé vers le haut = avancer
      if (-fy > 0.32) push('forward', first('forward'));
      else if (-fy < -0.32) push('back', first('back'));
      if (fx > 0.32) push('right', first('right'));
      else if (fx < -0.32) push('left', first('left'));
      if (this.joy.mag > 0.92) push('sprint', first('sprint'));
    }
    for (const c of [...this._synth]) if (!want.has(c)) { input.keysDown.delete(c); this._synth.delete(c); }
    for (const c of want) if (!this._synth.has(c)) { input.keysDown.add(c); this._synth.add(c); }
  }
}
