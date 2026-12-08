import { createMatch, startMatch, stepMatch, passBall, shootBall, switchPlayer } from './match.js';
import { bestPassTarget } from './tactics.js';
import { createRenderer } from './render.js';
import { unproject } from './stadium.js';
import { createAudio } from './audio.js';
import { CLUBS, createCup, recordCupResult, cupStanding } from './cup.js';

const canvas = document.querySelector('#pitch');
const render = createRenderer(canvas);
const sound = createAudio();
const keys = new Set();
let match = createMatch(), mouseAim = null, mouseShooting = false;
let selectedClub = 0, selectedMode = 'quick', cup = null, resultRecorded = false;
let accumulator = 0, previous = performance.now();
const menu = document.querySelector('#menu');
const pause = document.querySelector('#pause');
const result = document.querySelector('#result');

function newMatch(continueCup = false) {
  if (selectedMode === 'cup') {
    if (!continueCup || !cup || cupStanding(cup).complete) cup = createCup(selectedClub);
  } else cup = null;
  const round = cup?.results.length ?? 0;
  match = createMatch(712 + round * 97 + selectedClub * 13, {
    club: selectedClub, opponent: cup ? cup.opponents[round] : (selectedClub + 1) % 4,
    competition: cup ? `HARBOUR CUP · ROUND ${round + 1}/3` : 'QUICK MATCH · 90 SECONDS', cup
  });
  resultRecorded = false;
  keys.clear(); mouseShooting = false; mouseAim = null;
  startMatch(match);
  menu.hidden = true; pause.hidden = true; result.hidden = true;
  document.activeElement?.blur();
}

function showClubhouse() {
  keys.clear(); mouseShooting = false; mouseAim = null;
  match = createMatch(712, { club: selectedClub, opponent: (selectedClub + 1) % 4 });
  menu.hidden = false; pause.hidden = true; result.hidden = true;
}

function chooseMode(mode) {
  selectedMode = mode;
  document.querySelector('#quickMode').setAttribute('aria-pressed', String(mode === 'quick'));
  document.querySelector('#cupMode').setAttribute('aria-pressed', String(mode === 'cup'));
  document.querySelector('#modeRules').textContent = mode === 'cup'
    ? 'Beat the three rival clubs. 3 points for a win, 1 for a draw. Earn 7 to lift the cup.'
    : 'Most goals wins. Attack the right goal. Each match lasts 90 seconds.';
}

function chooseClub(index) {
  selectedClub = index;
  for (const [i, button] of [...document.querySelector('#clubs').children].entries()) {
    button.setAttribute('aria-pressed', String(i === index));
  }
  document.querySelector('#clubStyle').textContent = `${CLUBS[index].name} · ${CLUBS[index].motto.toUpperCase()} · ATTACK RIGHT`;
  showClubhouse();
}

for (const [i, club] of CLUBS.entries()) {
  const button = document.createElement('button');
  button.textContent = club.name;
  button.style.setProperty('--kit', club.color);
  button.addEventListener('click', () => chooseClub(i));
  document.querySelector('#clubs').append(button);
}
chooseClub(0);
chooseMode('quick');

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

function makePass(through = false) {
  const p = match.players[match.active];
  passBall(match, p, bestPassTarget(match, p, mouseAim), through);
  match.charge = 0;
}

window.addEventListener('keydown', event => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  keys.add(event.code);
  if (event.code === 'Enter' && (match.mode === 'menu' || match.mode === 'ended')) newMatch(match.mode === 'ended');
  else if (event.code === 'KeyP' || event.code === 'Escape') togglePause();
  else if (event.code === 'KeyM') toggleSound();
  else if (event.code === 'KeyJ') makePass();
  else if (event.code === 'KeyE') makePass(true);
  else if (event.code === 'KeyH' && match.mode === 'ended') showClubhouse();
  else if (event.code === 'KeyQ' && match.mode === 'playing') {
    const styles = ['lift', 'chip', 'curl'];
    match.shotStyle = styles[(styles.indexOf(match.shotStyle) + 1) % styles.length];
  } else if (['Digit1', 'Digit2', 'Digit3'].includes(event.code) && match.mode === 'playing') {
    match.shape[0] = ['hold', 'wide', 'press'][Number(event.code.at(-1)) - 1];
    match.message = `${match.shape[0].toUpperCase()} SHAPE · ${match.shape[0] === 'hold' ? 'PROTECT THE COUNTER' : match.shape[0] === 'wide' ? 'FIND THE WING RUN' : 'HUNT TOGETHER'}`;
    match.messageTime = 3;
  }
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
document.querySelector('#kickoff').addEventListener('click', () => newMatch());
document.querySelector('#resume').addEventListener('click', togglePause);
document.querySelector('#restartPause').addEventListener('click', () => newMatch(Boolean(cup)));
document.querySelector('#rematch').addEventListener('click', () => newMatch(true));
document.querySelector('#home').addEventListener('click', showClubhouse);
document.querySelector('#quickMode').addEventListener('click', () => chooseMode('quick'));
document.querySelector('#cupMode').addEventListener('click', () => chooseMode('cup'));
document.querySelector('#sound').addEventListener('click', toggleSound);

function showFullTime() {
  if (cup && !resultRecorded) { recordCupResult(cup, match.score); resultRecorded = true; }
  const [us, them] = match.score;
  document.querySelector('#verdict').textContent = us > them ? 'THE HARBOUR IS OURS' : us < them ? 'BACK WITH THE TIDE' : 'HONOURS EVEN';
  document.querySelector('#finalScore').textContent = `${us} — ${them}`;
  const total = match.possession[0] + match.possession[1];
  const share = total ? Math.round(match.possession[0] / total * 100) : 50;
  document.querySelector('#matchStats').textContent = `${us > them ? 'VICTORY' : us < them ? 'DEFEAT' : 'DRAW'} · ${match.passes[0]} passes · ${match.shots[0]} shots · ${share}% ball`;
  const cupResults = document.querySelector('#cupResults');
  cupResults.hidden = !cup;
  result.classList.toggle('cup-result', Boolean(cup));
  document.querySelector('#rematch').textContent = cup && !cupStanding(cup).complete ? 'NEXT ROUND · ENTER' : 'PLAY AGAIN · ENTER';
  if (cup) {
    const standing = cupStanding(cup);
    document.querySelector('#verdict').textContent = standing.complete ? standing.label : `ROUND ${cup.results.length} COMPLETE`;
    document.querySelector('#finalScore').textContent = `${cup.points} POINTS · TARGET 7`;
    document.querySelector('#matchStats').textContent = `${match.clubs[0].name} ${us} — ${them} ${match.clubs[1].name}`;
    cupResults.replaceChildren(...cup.results.map(r => {
      const row = document.createElement('div');
      row.textContent = `${CLUBS[r.opponent].name} · ${r.goals}–${r.conceded} · +${r.points} PTS`;
      return row;
    }));
  }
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
