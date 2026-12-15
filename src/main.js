// Arcane Realms — Point d'entrée
import { Game } from './core/Game.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);
window.__ARCANE__ = game;

game.boot().catch((err) => {
  console.error(err);
  const l = document.getElementById('loading-text');
  if (l) l.textContent = 'Erreur critique au démarrage : ' + (err && err.message ? err.message : err);
});
