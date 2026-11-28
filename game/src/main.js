// Entry point: build the game on the canvas, size it to the window, and either compose a screenshot
// scene (when the page is opened with ?shot=...) or drop into the title screen, then start the loop.
import { createGame } from './core/game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('farm-world-view');
const game = createGame(canvas);
window.__game = game;
game.resize();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
} else {
  game.goToTitle();
}

game.startLoop();
