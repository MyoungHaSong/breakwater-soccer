import { createMatch, startMatch, stepMatch, passBall, shootBall, switchPlayer } from './match.js';
import { bestPassTarget } from './tactics.js';
import { createRenderer } from './render.js';
import { unproject } from './stadium.js';
import { createAudio } from './audio.js';

const canvas = document.querySelector('#pitch');
const render = createRenderer(canvas);
const sound = createAudio();
const keys = new Set();
let match = createMatch(), mouseAim = null, mouseShooting = false;
let accumulator = 0, previous = performance.now();
const menu = document.querySelector('#menu');
const pause = document.querySelector('#pause');
const result = document.querySelector('#result');

function newMatch() {
  match = createMatch();
  keys.clear(); mouseShooting = false; mouseAim = null;
  startMatch(match);
  menu.hidden = true; pause.hidden = true; result.hidden = true;
  document.activeElement?.blur();
}

function togglePause() {
  if (match.mode === 'playing') { match.mode = 'paused'; match.charge = 0; }
  else if (match.mode === 'paused') match.mode = 'playing';
  pause.hidden = match.mode !== 'paused';
  keys.clear(); mouseShooting = false;
}

function toggleSound() {
  document.querySelector('#sound').textContent = sound.toggle() ? 'SOUND ON · M' : 'SOUND OFF · M';
}

function releaseShot() {
  const p = match.players[match.active];
  let target = mouseAim;
  if (!target && (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('ArrowDown') || keys.has('KeyS'))) {
    target = { x: 886, y: keys.has('ArrowUp') || keys.has('KeyW') ? 290 : 360 };
  }
  shootBall(match, Math.max(.18, match.charge), target, p);
  match.charge = 0;
}

function makePass() {
  const p = match.players[match.active];
  passBall(match, p, bestPassTarget(match, p, mouseAim));
  match.charge = 0;
}

window.addEventListener('keydown', event => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  keys.add(event.code);
  if (event.code === 'Enter' && (match.mode === 'menu' || match.mode === 'ended')) newMatch();
  else if (event.code === 'KeyP' || event.code === 'Escape') togglePause();
  else if (event.code === 'KeyM') toggleSound();
  else if (event.code === 'KeyJ') makePass();
  else if (event.code === 'KeyL' || event.code === 'Tab') switchPlayer(match);
  if (event.code.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) mouseAim = null;
});
window.addEventListener('keyup', event => {
  if (event.code === 'KeyK' && keys.has('KeyK')) releaseShot();
  keys.delete(event.code);
});
canvas.addEventListener('pointermove', event => {
  const r = canvas.getBoundingClientRect();
  mouseAim = unproject((event.clientX - r.left) / r.width * 960, (event.clientY - r.top) / r.height * 600);
});
canvas.addEventListener('pointerdown', event => {
  if (event.button === 0) { mouseShooting = true; canvas.setPointerCapture(event.pointerId); }
  if (event.button === 2) makePass();
});
canvas.addEventListener('pointerup', event => {
  if (event.button === 0 && mouseShooting) { releaseShot(); mouseShooting = false; }
});
canvas.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('blur', () => { if (match.mode === 'playing') togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && match.mode === 'playing') togglePause(); });
document.querySelector('#kickoff').addEventListener('click', newMatch);
document.querySelector('#resume').addEventListener('click', togglePause);
document.querySelector('#restartPause').addEventListener('click', newMatch);
document.querySelector('#rematch').addEventListener('click', newMatch);
document.querySelector('#sound').addEventListener('click', toggleSound);

function showFullTime() {
  const [us, them] = match.score;
  document.querySelector('#verdict').textContent = us > them ? 'THE HARBOUR IS OURS' : us < them ? 'BACK WITH THE TIDE' : 'HONOURS EVEN';
  document.querySelector('#finalScore').textContent = `${us} — ${them}`;
  const total = match.possession[0] + match.possession[1];
  const share = total ? Math.round(match.possession[0] / total * 100) : 50;
  document.querySelector('#matchStats').textContent = `${us > them ? 'VICTORY' : us < them ? 'DEFEAT' : 'DRAW'} · ${match.passes[0]} passes · ${match.shots[0]} shots · ${share}% ball`;
  result.hidden = false;
}

function frame(now) {
  accumulator += Math.min(.1, (now - previous) / 1000);
  previous = now;
  while (accumulator >= 1 / 120) {
    const input = {
      x: Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
      y: Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')),
      sprint: keys.has('Space'), press: keys.has('KeyL'), shooting: keys.has('KeyK') || mouseShooting
    };
    stepMatch(match, input, 1 / 120);
    accumulator -= 1 / 120;
  }
  for (const event of match.events.splice(0)) sound.play(event);
  if (match.mode === 'ended' && result.hidden) showFullTime();
  document.querySelector('#sound').hidden = match.freeze > 0 || match.mode === 'ended';
  render(match);
  requestAnimationFrame(frame);
}

// Read-only live state supports accessibility tooling and reproducible playtest observations.
Object.defineProperty(window, 'breakwater', { get: () => match });
requestAnimationFrame(frame);
