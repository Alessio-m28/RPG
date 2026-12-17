// Arcane Realms — Gestion des entrées clavier / souris et des touches configurables

import { deepClone, keyLabel } from './Utils.js';

// Clavier QWERTZ : la touche physique « KeyY » (position Y d'un clavier US) porte la lettre Z.
// Avancer = Z (KeyY) ou W ; gauche = Q ; reculer = S ; droite = D ; esquive = A.
export const DEFAULT_BINDINGS = {
  forward: ['KeyY', 'KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyQ', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  dodge: ['KeyA'],
  interact: ['KeyE'],
  secondary: ['KeyF'],
  heavy: ['KeyX'],
  ultimate: ['KeyR'],
  styleUlt: ['KeyV'],
  skill1: ['Digit1'],
  skill2: ['Digit2'],
  skill3: ['Digit3'],
  skill4: ['Digit4'],
  familyActive: ['Digit5'],
  spell1: ['Digit6'],
  spell2: ['Digit7'],
  spell3: ['Digit8'],
  spell4: ['Digit9'],
  inventory: ['Tab'],
  map: ['KeyM'],
  journal: ['KeyJ'],
  character: ['KeyC'],
  roll: ['KeyB'],
  help: ['KeyH'],
};

export const BINDING_LABELS = {
  forward: 'Avancer', back: 'Reculer', left: 'Gauche', right: 'Droite',
  jump: 'Saut', sprint: 'Sprint', dodge: 'Esquive', interact: 'Interagir', secondary: 'Interaction secondaire',
  heavy: 'Attaque lourde', ultimate: 'Ultime (famille / style)', styleUlt: 'Ultime du style', skill1: 'Compétence 1', skill2: 'Compétence 2', skill3: 'Compétence 3', skill4: 'Compétence 4',
  familyActive: 'Sort familial', spell1: 'Sort équipé 1', spell2: 'Sort équipé 2', spell3: 'Sort équipé 3', spell4: 'Sort équipé 4',
  inventory: 'Inventaire', map: 'Carte', journal: 'Journal', character: 'Personnage', roll: 'Tirage de famille', help: 'Aide',
};

const BINDINGS_KEY = 'arcane_bindings_v2';

// Certains navigateurs ou claviers virtuels ne fournissent pas e.code : on retombe sur e.key.
function keyToCode(key) {
  if (!key) return '';
  if (key === ' ' || key === 'Spacebar') return 'Space';
  if (key === 'Escape' || key === 'Esc') return 'Escape';
  if (key === 'Enter') return 'Enter';
  if (key === 'Tab') return 'Tab';
  if (key === 'ArrowUp' || key === 'Up') return 'ArrowUp';
  if (key === 'ArrowDown' || key === 'Down') return 'ArrowDown';
  if (key === 'ArrowLeft' || key === 'Left') return 'ArrowLeft';
  if (key === 'ArrowRight' || key === 'Right') return 'ArrowRight';
  if (key === 'Shift') return 'ShiftLeft';
  if (key === 'Control') return 'ControlLeft';
  if (key === 'Alt') return 'AltLeft';
  if (key.length === 1) {
    const u = key.toUpperCase();
    if (u >= 'A' && u <= 'Z') return 'Key' + u;
    if (u >= '0' && u <= '9') return 'Digit' + u;
  }
  return key;
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.bindings = deepClone(DEFAULT_BINDINGS);
    this.keysDown = new Set();
    this.justPressed = new Set();
    this.doubleTap = new Set(); // actions déclenchées par double appui
    this.lastTap = new Map();
    this.mouse = { left: false, right: false, leftPressed: false, rightPressed: false, leftReleased: false, rightReleased: false, dx: 0, dy: 0, wheel: 0, locked: false };
    this.gameplayEnabled = false; // activé en jeu (hors menus)
    this.captureNext = null; // pour le remappage des touches
    this.onCapture = null;
    this.onMouseDownCanvas = null;
    this.isTouchDevice = false; // commandes tactiles (TouchControls)
    this._bound = {};
    this.attach();
  }

  attach() {
    const isTyping = (e) => {
      const t = e.target;
      return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    };
    window.addEventListener('keydown', (e) => {
      const code = e.code || keyToCode(e.key);
      if (this.captureNext) {
        e.preventDefault();
        const action = this.captureNext;
        this.captureNext = null;
        if (code === 'Escape') { if (this.onCapture) this.onCapture(action, null); return; }
        if (!code) return;
        this.setBinding(action, code);
        if (this.onCapture) this.onCapture(action, code);
        return;
      }
      if (isTyping(e)) return;
      if (!e.repeat) {
        this.keysDown.add(code);
        this.justPressed.add(code);
        // Détection double-appui sur les touches de déplacement (esquive ZQSD / WASD)
        for (const act of ['forward', 'back', 'left', 'right']) {
          if (this.bindings[act].includes(code)) {
            const last = this.lastTap.get(code) || 0;
            const now = performance.now();
            if (now - last < 300 && this.gameplayEnabled) this.doubleTap.add('dodge');
            this.lastTap.set(code, now);
          }
        }
      }
      // Empêche le défilement / actions par défaut pour les touches de jeu
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code || keyToCode(e.key));
    });
    window.addEventListener('blur', () => { this.keysDown.clear(); this.mouse.left = false; this.mouse.right = false; });

    const cv = this.canvas;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mousedown', (e) => {
      if (this.onMouseDownCanvas) this.onMouseDownCanvas(e);
      if (this.isTouchDevice) return; // les touches tactiles passent par les Pointer Events
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.mouse.left = false; this.mouse.leftReleased = true; }
      if (e.button === 2) { this.mouse.right = false; this.mouse.rightReleased = true; }
    });
    window.addEventListener('mousemove', (e) => {
      if (this.mouse.locked) {
        this.mouse.dx += e.movementX || 0;
        this.mouse.dy += e.movementY || 0;
      }
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.mouse.wheel += Math.sign(e.deltaY);
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.mouse.locked = document.pointerLockElement === cv;
    });
  }

  requestLock() {
    if (this.mouse.locked || this.isTouchDevice) return;
    try {
      const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  }
  exitLock() {
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (e) { /* ignore */ }
    }
  }

  isDown(action) {
    const codes = this.bindings[action];
    if (!codes) return false;
    for (const c of codes) if (this.keysDown.has(c)) return true;
    return false;
  }
  wasPressed(action) {
    const codes = this.bindings[action];
    if (!codes) return false;
    for (const c of codes) if (this.justPressed.has(c)) return true;
    return false;
  }
  wasReleased(action) {
    const codes = this.bindings[action];
    if (!codes) return false;
    // relâchement : la touche n'est plus dans keysDown mais elle était suivie
    for (const c of codes) if (this.releasedKeys && this.releasedKeys.has(c)) return true;
    return false;
  }
  consume(action) {
    const codes = this.bindings[action];
    if (!codes) return;
    for (const c of codes) this.justPressed.delete(c);
  }
  label(action) {
    const codes = this.bindings[action];
    return codes && codes.length ? keyLabel(codes[0]) : '—';
  }
  setBinding(action, code) {
    if (!code) return;
    // retirer la touche d'une autre action pour éviter les doublons
    for (const k of Object.keys(this.bindings)) {
      if (k !== action) this.bindings[k] = this.bindings[k].filter(c => c !== code);
    }
    this.bindings[action] = [code];
    try { localStorage.setItem(BINDINGS_KEY, JSON.stringify(this.bindings)); } catch (e) { /* ignore */ }
  }
  loadBindings() {
    try {
      // v2 : touches par défaut adaptées aux claviers QWERTZ. Les anciennes sauvegardes v1 sont converties.
      let raw = localStorage.getItem(BINDINGS_KEY);
      let legacy = false;
      if (!raw) { raw = localStorage.getItem('arcane_bindings_v1'); legacy = !!raw; }
      if (raw) {
        const saved = JSON.parse(raw);
        const fix = (c) => (legacy && c === 'KeyZ' ? 'KeyY' : c);
        for (const k of Object.keys(DEFAULT_BINDINGS)) {
          if (Array.isArray(saved[k]) && saved[k].length) this.bindings[k] = saved[k].map(fix);
        }
        if (legacy) localStorage.setItem(BINDINGS_KEY, JSON.stringify(this.bindings));
      }
    } catch (e) { /* ignore */ }
  }
  resetBindings() {
    this.bindings = deepClone(DEFAULT_BINDINGS);
    try { localStorage.removeItem(BINDINGS_KEY); localStorage.removeItem('arcane_bindings_v1'); } catch (e) { /* ignore */ }
  }

  // ------------------------------------------------------------ TACTILE (TouchControls)
  // Simule un bouton de souris (attaque / garde) depuis un bouton tactile.
  pressMouse(button, down) {
    if (button === 0) {
      this.mouse.left = !!down;
      if (down) this.mouse.leftPressed = true; else this.mouse.leftReleased = true;
    } else if (button === 2) {
      this.mouse.right = !!down;
      if (down) this.mouse.rightPressed = true; else this.mouse.rightReleased = true;
    }
  }
  // Simule un appui bref sur une action (saut, esquive, compétence, sort, interaction…).
  pressAction(action) {
    const codes = this.bindings[action];
    if (codes && codes.length) this.justPressed.add(codes[0]);
  }

  // Fin de frame : nettoie les états transitoires
  endFrame() {
    this.justPressed.clear();
    this.doubleTap.clear();
    this.mouse.leftPressed = false;
    this.mouse.rightPressed = false;
    this.mouse.leftReleased = false;
    this.mouse.rightReleased = false;
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    this.mouse.wheel = 0;
  }
}
