// Arcane Realms — Cinématiques : intro, arrivée des boss, entrée des donjons et victoire
// Caméra scriptée (plans, focales, tremblements), lettrage cinéma, cartons de titre et sous-titres.

import * as THREE from '../vendor/three.module.js';
import { clamp, lerp, smoothstep } from './Utils.js';
import { REGIONS } from '../world/Regions.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const EASES = {
  linear: (t) => t,
  inOut: (t) => t * t * (3 - 2 * t),
  out: (t) => 1 - Math.pow(1 - t, 3),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  in: (t) => t * t * t,
};

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hexCss = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');

export class Cinematics {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('cinematic');
    this.titleEl = document.getElementById('cine-title');
    this.subEl = document.getElementById('cine-sub');
    this.fadeEl = document.getElementById('cine-fade');
    this.skipEl = document.getElementById('cine-skip');
    this.active = false;
    this.def = null;
    this.time = 0;
    this.total = 0;
    this.shotIndex = 0;
    this.seenBosses = new Set();
    this._shown = new Set();
    this._timers = [];
    this._activeCue = { title: -1, sub: -1 };
    this._tmpPos = new THREE.Vector3();
    this._tmpLook = new THREE.Vector3();
    this._shakeSeed = Math.random() * 20;
    if (this.skipEl) {
      this.skipEl.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.skip(); });
    }
  }

  // ============================================================ LECTURE
  play(def) {
    if (!def || !def.shots || !def.shots.length) {
      if (def && def.onComplete) { try { def.onComplete(this.game); } catch (e) { console.error(e); } }
      return;
    }
    if (this.active) this._abort();
    const g = this.game;
    this.def = def;
    this.time = 0;
    this.shotIndex = 0;
    this.total = def.shots.reduce((a, s) => a + s.dur, 0);
    this.active = true;
    this._shown.clear();
    this._activeCue = { title: -1, sub: -1 };
    this._clearTimers();
    this._fadeIn = def.fadeIn != null ? def.fadeIn : 0.5;
    this._fadeOut = def.fadeOut != null ? def.fadeOut : 0.6;
    this._shakeSeed = Math.random() * 20;

    g.input.exitLock();
    g.input.gameplayEnabled = false;
    if (g.ui && g.ui.hud) {
      this._hudWasHidden = g.ui.hud.classList.contains('hidden');
      g.ui.hud.classList.add('hidden');
    }
    if (g.shakeAmt) g.shakeAmt = 0;
    if (g.postfx && g.postfx.setCinematic) g.postfx.setCinematic(true);
    if (this.root) {
      this.root.dataset.mode = def.mode || 'cine';
      this.root.classList.remove('skip-flash');
      this.root.classList.add('on');
    }
    this._hideCue('title');
    this._hideCue('sub');
    if (def.onStart) { try { def.onStart(g); } catch (e) { console.error(e); } }
    const first = def.shots[0];
    this._applyCamera(first, 0, 0);
    if (first.onStart) { try { first.onStart(g); } catch (e) { console.error(e); } }
    this._updateFade();
  }

  skip() {
    if (!this.active) return;
    this._flashSkip();
    this.game.audio && this.game.audio.sfx('ui');
    this._finish();
  }

  cancel() {
    if (!this.active) return;
    this._abort();
    this._restoreAfterEnd();
  }

  _flashSkip() {
    if (!this.root) return;
    this.root.classList.remove('skip-flash');
    void this.root.offsetWidth;
    this.root.classList.add('skip-flash');
  }

  // ============================================================ MISE À JOUR
  update(dt) {
    if (!this.active || !this.def) return;
    const g = this.game, inp = g.input;
    // passer : Espace, Entrée ou Échap (petit délai pour éviter un saut de touche involontaire)
    if (this.time > 0.35 && inp && (inp.justPressed.has('Space') || inp.justPressed.has('Enter') || inp.justPressed.has('Escape'))) {
      this.skip();
      return;
    }
    this.time += dt;
    this._updateCues();

    const shots = this.def.shots;
    let acc = 0, idx = -1, local = 0;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (this.time < acc + s.dur || i === shots.length - 1) { idx = i; local = this.time - acc; break; }
      acc += s.dur;
    }
    if (idx !== this.shotIndex) {
      const prev = shots[this.shotIndex];
      if (prev && prev.onEnd) { try { prev.onEnd(g, true); } catch (e) { console.error(e); } }
      this.shotIndex = idx;
      const cur = shots[idx];
      if (cur.onStart) { try { cur.onStart(g); } catch (e) { console.error(e); } }
    }
    const shot = shots[idx];
    const k = clamp(local / shot.dur, 0, 1);
    this._applyCamera(shot, k, this.time);
    if (shot.onUpdate) { try { shot.onUpdate(g, k, dt, local); } catch (e) { console.error(e); } }
    this._updateFade();
    if (this.time >= this.total) this._finish();
  }

  _applyCamera(shot, k, t) {
    const cam = this.game.camera;
    const e = (EASES[shot.ease] || EASES.inOut)(clamp(k, 0, 1));
    this._tmpPos.lerpVectors(shot.from, shot.to, e);
    this._tmpLook.lerpVectors(shot.lookFrom, shot.lookTo, e);
    const sh = shot.shake || 0;
    if (sh > 0) {
      const tt = t + this._shakeSeed;
      this._tmpPos.x += Math.sin(tt * 9.1) * 0.05 * sh;
      this._tmpPos.y += Math.sin(tt * 11.7 + 1.3) * 0.045 * sh;
      this._tmpLook.x += Math.sin(tt * 7.3 + 0.4) * 0.03 * sh;
      this._tmpLook.y += Math.cos(tt * 8.1) * 0.025 * sh;
    }
    cam.position.copy(this._tmpPos);
    cam.lookAt(this._tmpLook);
    const fov = lerp(shot.fovFrom != null ? shot.fovFrom : 55, shot.fovTo != null ? shot.fovTo : (shot.fovFrom != null ? shot.fovFrom : 55), e);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  _updateFade() {
    if (!this.fadeEl) return;
    let a = 0;
    if (this._fadeIn > 0 && this.time < this._fadeIn) a = 1 - smoothstep(0, this._fadeIn, this.time);
    const rem = this.total - this.time;
    if (this._fadeOut > 0 && rem < this._fadeOut) a = Math.max(a, 1 - smoothstep(0, this._fadeOut, rem));
    this.fadeEl.style.opacity = a.toFixed(3);
  }

  // ============================================================ CARTONS & SOUS-TITRES
  _updateCues() {
    const cues = this.def.cues || [];
    for (let i = 0; i < cues.length; i++) {
      if (this._shown.has(i)) continue;
      const c = cues[i];
      if (this.time < c.t) continue;
      this._shown.add(i);
      this._showCue(c, i);
      if (c.dur) {
        const ms = Math.max(0, (c.t + c.dur - this.time) * 1000);
        const id = setTimeout(() => { if (this.active && this._activeCue[c.kind || 'title'] === i) this._hideCue(c.kind || 'title'); }, ms);
        this._timers.push(id);
      }
    }
  }

  _showCue(c, idx) {
    const kind = c.kind || 'title';
    this._activeCue[kind] = idx;
    if (kind === 'sub') {
      const el = this.subEl;
      if (!el) return;
      el.innerHTML = (c.speaker ? `<span class="cine-speaker">${esc(c.speaker)}</span>` : '') + esc(c.text || '');
      el.className = 'cine-sub show';
      return;
    }
    const el = this.titleEl;
    if (!el) return;
    el.style.setProperty('--cue-color', c.color || '#ffd27a');
    el.innerHTML =
      (c.kicker ? `<div class="cine-kicker">${esc(c.kicker)}</div>` : '') +
      (c.main ? `<div class="cine-main">${esc(c.main)}</div>` : '') +
      (c.sub ? `<div class="cine-tagline">${esc(c.sub)}</div>` : '');
    el.className = 'cine-title' + (c.pos === 'low' ? ' low' : '') + (c.main && c.main.length > 18 ? ' long' : '') + ' show';
  }

  _hideCue(kind) {
    const el = kind === 'sub' ? this.subEl : this.titleEl;
    if (el) el.classList.remove('show');
    this._activeCue[kind] = -1;
  }

  _clearTimers() {
    for (const id of this._timers) clearTimeout(id);
    this._timers = [];
  }

  _clearCues() {
    this._clearTimers();
    if (this.titleEl) { this.titleEl.classList.remove('show'); this.titleEl.innerHTML = ''; }
    if (this.subEl) { this.subEl.classList.remove('show'); this.subEl.innerHTML = ''; }
    this._activeCue = { title: -1, sub: -1 };
  }

  // ============================================================ FIN
  _restoreHud() {
    const g = this.game;
    if (this._hudWasHidden === false && g.ui && g.ui.hud && g.state === 'playing') g.ui.hud.classList.remove('hidden');
    this._hudWasHidden = null;
  }

  _restoreAfterEnd() {
    const g = this.game;
    this._restoreHud();
    if (g.postfx && g.postfx.setCinematic) g.postfx.setCinematic(false);
    g.camera.fov = g.settings.fov || 65;
    g.camera.updateProjectionMatrix();
    const p = g.player;
    if (p) {
      p.camTarget.set(p.position.x, p.position.y + 1.62, p.position.z);
      p.camPos.copy(g.camera.position);
      if (!g.world.inDungeon) {
        const gy = g.world.getHeight(p.position.x, p.position.z);
        if (p.camPos.y < gy + 0.8) p.camPos.y = gy + 0.8;
      }
    }
    if (this.root) this.root.classList.remove('on');
    if (this.fadeEl) this.fadeEl.style.opacity = '0';
    g.shakeAmt = 0;
  }

  _abort() {
    this.active = false;
    this._clearCues();
    this.def = null;
    if (this.root) this.root.classList.remove('on');
    if (this.fadeEl) this.fadeEl.style.opacity = '0';
    const g = this.game;
    this._restoreHud();
    if (g.postfx && g.postfx.setCinematic) g.postfx.setCinematic(false);
  }

  _finish() {
    if (!this.active) return;
    const def = this.def, g = this.game;
    const shots = def.shots || [];
    const cur = shots[this.shotIndex];
    this.active = false;
    this._clearCues();
    if (cur && cur.onEnd) { try { cur.onEnd(g, false); } catch (e) { console.error(e); } }
    if (def.onEnd) { try { def.onEnd(g); } catch (e) { console.error(e); } }
    this._restoreAfterEnd();
    const cb = def.onComplete;
    this.def = null;
    const p = g.player;
    if (g.state === 'playing' && p && p.alive) g.input.gameplayEnabled = true;
    if (cb) { try { cb(g); } catch (e) { console.error(e); } }
    if (g.state === 'playing' && p && p.alive && !g.ui.isModalOpen() && !def.noLock) g.input.requestLock();
  }

  // ============================================================ INTRO (nouvelle partie)
  playIntro(onComplete) {
    const g = this.game, p = g.player, w = g.world;
    const gy = w.getHeight(8, 58);
    p.position.set(8, gy, 58);
    p.facing = Math.PI;
    p.root.position.copy(p.position);
    p.root.rotation.y = p.facing;
    p.camYaw = p.facing + Math.PI;
    p.camPitch = 0.34;
    p.camDist = 8.2;
    p.camPos.set(8, gy + 4.5, 58 + 8.2);
    p.camTarget.set(8, gy + 1.62, 58);
    w.time = 0.30;

    const shots = [
      {
        dur: 5.4, ease: 'inOut',
        from: V(44, 30, 94), to: V(24, 14, 76),
        lookFrom: V(6, 4, 40), lookTo: V(8, 5, 44),
        fovFrom: 56, fovTo: 50, shake: 0.04,
      },
      {
        dur: 5.0, ease: 'inOut',
        from: V(25, 11.5, 68), to: V(15.5, 6.2, 55.5),
        lookFrom: V(8, 5.2, 44), lookTo: V(9, 4.8, 48),
        fovFrom: 52, fovTo: 46, shake: 0.05,
      },
      {
        dur: 5.2, ease: 'inOut',
        from: V(11.6, 3.5, 52.2), to: V(5.5, 3.95, 52.9),
        lookFrom: V(8, 4.32, 58), lookTo: V(8, 4.4, 58),
        fovFrom: 36, fovTo: 26, shake: 0.03,
      },
      {
        dur: 5.4, ease: 'inOut',
        from: V(5.6, 3.0, 52.8), to: V(13.5, 10.5, 68.5),
        lookFrom: V(8, 4.3, 58), lookTo: V(8, 5.2, 46),
        fovFrom: 44, fovTo: 54, shake: 0.03,
      },
    ];
    const cues = [
      { t: 0.8, dur: 4.3, kicker: 'CHAPITRE I', main: 'Les Sept Royaumes', sub: "Depuis mille ans, les gardiens maintenaient l'équilibre du monde.", pos: 'low' },
      { t: 5.7, dur: 4.1, kicker: 'AUBÉCLAT', main: 'Un matin comme les autres', sub: "Les cloches sonnent. La brume se lève sur les plaines d'Aetheria.", pos: 'low' },
      { t: 10.7, dur: 4.6, kicker: 'LA LÉGENDE', main: 'Un héros se lève', sub: "Nyxar, l'Écho du Vide, menace de dévorer les royaumes. Vous êtes le dernier espoir.", pos: 'low' },
      { t: 16.3, dur: 4.2, kicker: "L'AVENTURE COMMENCE", main: 'Votre légende commence', sub: 'Prenez les armes. Le royaume compte sur vous.', pos: 'low' },
    ];
    this.play({ mode: 'intro', shots, cues, fadeIn: 1.2, fadeOut: 0.9, noLock: true, onComplete });
  }

  // ============================================================ ARRIVÉE D'UN BOSS
  playBoss(boss, bossDef, onComplete) {
    const g = this.game, p = g.player, w = g.world;
    if (!boss || !boss.alive) { if (onComplete) { try { onComplete(g); } catch (e) { console.error(e); } } return; }
    const d = bossDef || boss.bossDef || {};
    const B = boss.position.clone();
    B.y = w.getHeight(B.x, B.z);
    const s = boss.scale || 1.8;
    let dx = p.position.x - B.x, dz = p.position.z - B.z;
    let dl = Math.hypot(dx, dz);
    if (dl < 0.5) { dx = 0; dz = 1; dl = 1; }
    const fx = dx / dl, fz = dz / dl;   // du boss vers le joueur
    const rx = -fz, rz = fx;            // perpendiculaire
    boss.facing = Math.atan2(fx, fz);
    if (boss.model) boss.model.rotation.y = boss.facing;
    const color = d.color2 || 0xffc84a;
    const colorCss = hexCss(color);
    const shots = [
      {
        dur: 2.1, ease: 'out',
        from: V(B.x + fx * (12 + 2.0 * s) + rx * (4.5 + 0.8 * s), B.y + 1.3 + 0.4 * s, B.z + fz * (12 + 2.0 * s) + rz * (4.5 + 0.8 * s)),
        to: V(B.x + fx * (10 + 1.6 * s) + rx * (3.0 + 0.4 * s), B.y + 1.8 + 0.5 * s, B.z + fz * (10 + 1.6 * s) + rz * (3.0 + 0.4 * s)),
        lookFrom: V(B.x, B.y + 1.2 * s, B.z), lookTo: V(B.x, B.y + 2.2 * s, B.z),
        fovFrom: 56, fovTo: 46, shake: 0.12,
      },
      {
        dur: 2.5, ease: 'inOut',
        from: V(B.x + fx * (10 + 1.7 * s) - rx * (2.5 + 0.5 * s), B.y + 0.9 + 0.3 * s, B.z + fz * (10 + 1.7 * s) - rz * (2.5 + 0.5 * s)),
        to: V(B.x + fx * (8 + 1.35 * s) + rx * (1.2 + 0.2 * s), B.y + 1.2 + 0.4 * s, B.z + fz * (8 + 1.35 * s) + rz * (1.2 + 0.2 * s)),
        lookFrom: V(B.x, B.y + 1.9 * s, B.z), lookTo: V(B.x, B.y + 2.35 * s, B.z),
        fovFrom: 44, fovTo: 34, shake: 0.28,
        onStart: (gg) => {
          gg.audio.sfx('boss_roar');
          gg.fx.ring(V(B.x, B.y + 0.15, B.z), color, 8.5, 0.95, { y: B.y });
          gg.fx.magicCircle(V(B.x, B.y + 0.05, B.z), color, 6.5, 0.9);
          gg.fx.burst(V(B.x, B.y + 1.6 * s, B.z), color, { count: 26, speed: 5.5, life: 0.8 });
          if (gg.postfx) gg.postfx.doFlash(color, 0.1);
        },
        onUpdate: (gg, k, dt, t) => {
          if (boss.parts && boss.parts.body) {
            boss.parts.body.scale.setScalar(1 + Math.sin(Math.min(1, t / 0.7) * Math.PI) * 0.05);
          }
        },
        onEnd: () => { if (boss.parts && boss.parts.body) boss.parts.body.scale.setScalar(1); },
      },
    ];
    const regionName = d.region && REGIONS[d.region] ? REGIONS[d.region].name : '';
    const cues = [
      {
        t: 0.55, dur: 3.6, kind: 'title', pos: 'low', color: colorCss,
        kicker: regionName ? regionName.toUpperCase() : 'GARDIEN',
        main: d.name || boss.name,
        sub: d.desc || '',
      },
    ];
    this.play({ mode: 'boss', shots, cues, fadeIn: 0.25, fadeOut: 0.35, onComplete });
  }

  // ============================================================ ENTRÉE D'UN DONJON
  playDungeon(def, c, onComplete) {
    const g = this.game;
    if (!def || !c) { if (onComplete) { try { onComplete(g); } catch (e) { console.error(e); } } return; }
    g.audio.setScene('cursed', 'explore');
    g._audioKey = 'cursedexplore';
    const shots = [
      {
        dur: 2.6, ease: 'inOut',
        from: V(c.x + 12.5, c.y + 8.6, c.z + 16.2), to: V(c.x + 7.2, c.y + 6.6, c.z + 12.8),
        lookFrom: V(c.x - 0.5, c.y + 0.9, c.z - 1.0), lookTo: V(c.x, c.y + 1.2, c.z - 4.5),
        fovFrom: 64, fovTo: 54, shake: 0.06,
      },
      {
        dur: 2.2, ease: 'inOut',
        from: V(c.x - 2.4, c.y + 3.6, c.z + 21.0), to: V(c.x + 0.9, c.y + 3.0, c.z + 21.4),
        lookFrom: V(c.x, c.y + 1.5, c.z - 1), lookTo: V(c.x, c.y + 1.55, c.z - 4),
        fovFrom: 48, fovTo: 52, shake: 0.05,
      },
    ];
    const cues = [
      {
        t: 0.35, dur: 3.8, kind: 'title', pos: 'low', color: '#7fe0ff',
        kicker: 'DONJON — NIVEAU ' + (def.level || 1),
        main: def.name,
        sub: def.desc || '',
      },
    ];
    this.play({ mode: 'dungeon', shots, cues, fadeIn: 0.35, fadeOut: 0.4, onComplete });
  }

  // ============================================================ VICTOIRE
  playVictory(onComplete) {
    const g = this.game, p = g.player;
    const P = p.position.clone();
    P.y = g.world.getHeight(P.x, P.z);
    const f = p.facing;
    const fx = Math.sin(f), fz = Math.cos(f);
    const rx = -fz, rz = fx;
    const shots = [
      {
        dur: 3.4, ease: 'inOut',
        from: V(P.x + fx * 6.4 + rx * 2.4, P.y + 1.5, P.z + fz * 6.4 + rz * 2.4),
        to: V(P.x + fx * 4.8 - rx * 3.6, P.y + 2.4, P.z + fz * 4.8 - rz * 3.6),
        lookFrom: V(P.x, P.y + 1.15, P.z), lookTo: V(P.x, P.y + 1.45, P.z),
        fovFrom: 48, fovTo: 38, shake: 0.02,
        onStart: (gg) => {
          gg.fx.magicCircle(V(P.x, P.y + 0.05, P.z), 0xffd27a, 5.2, 1.6);
          gg.fx.burst(V(P.x, P.y + 1.2, P.z), 0xffe8a0, { count: 44, speed: 4.5, life: 1.6, hemisphere: true, up: 3 });
          gg.fx.levelUp(V(P.x, P.y + 0.2, P.z));
          if (gg.postfx) gg.postfx.doFlash(0xffe8a0, 0.28);
          gg.audio.sfx('victory');
        },
      },
      {
        dur: 2.8, ease: 'out',
        from: V(P.x + fx * 4.8 - rx * 3.6, P.y + 2.4, P.z + fz * 4.8 - rz * 3.6),
        to: V(P.x + rx * 2.0 - fx * 1.0, P.y + 7.5, P.z + rz * 2.0 - fz * 1.0),
        lookFrom: V(P.x, P.y + 1.45, P.z), lookTo: V(P.x, P.y + 2.9, P.z),
        fovFrom: 38, fovTo: 46, shake: 0.03,
        onUpdate: (gg, k, dt) => {
          if (Math.random() < dt * 14) {
            const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 2.5;
            gg.fx.burst(V(P.x + Math.cos(a) * r, P.y + 1 + Math.random() * 2.4, P.z + Math.sin(a) * r), 0xffe8a0, { count: 4, speed: 1.2, life: 1.2, up: 1.5 });
          }
        },
      },
    ];
    const cues = [
      {
        t: 0.45, dur: 4.6, kind: 'title', pos: 'low', color: '#ffe08a',
        kicker: 'LA QUÊTE PRINCIPALE EST ACCOMPLIE',
        main: 'Nyxar est vaincu',
        sub: "L'Écho du Vide se dissipe. Les Sept Royaumes sont sauvés.",
      },
    ];
    this.play({ mode: 'victory', shots, cues, fadeIn: 0.45, fadeOut: 0.7, onComplete });
  }
}

