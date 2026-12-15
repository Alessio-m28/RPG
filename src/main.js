// Arcane Realms — Point d'entrée
import { Game } from './core/Game.js';
import { TouchControls } from './core/TouchControls.js';

const canvas = document.getElementById('game-canvas');
const game = new Game(canvas);
window.__ARCANE__ = game;

game.boot().then(() => {
  // commandes tactiles : activées automatiquement sur téléphone / tablette (ou avec ?touch=1)
  game.touch = new TouchControls(game);
}).catch((err) => {
  console.error(err);
  const l = document.getElementById('loading-text');
  if (l) l.textContent = 'Erreur critique au démarrage : ' + (err && err.message ? err.message : err);
});
