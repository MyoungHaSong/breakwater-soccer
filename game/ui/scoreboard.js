import { C } from './palette.js';
import { text } from './drawing.js';
import { clock } from './clock.js';

export function drawScoreboard(c, match) {
  if (match.freeze > 0 || match.mode === 'ended' || match.isReplay) {
    c.fillStyle = '#071e2bf5'; c.fillRect(0, 0, 960, 118);
    text(c, match.clubs[0].name, 16, 54, 60, match.clubs[0].color);
    text(c, `${match.score[0]} : ${match.score[1]}`, 480, 57, 60, C.cream, 'center', 900);
    text(c, match.clubs[1].name, 944, 54, 60, match.clubs[1].color, 'right');
    text(c, match.isReplay ? 'GOAL REPLAY' : match.mode === 'ended' ? 'FULL TIME' : clock(match), 480, 113, 60, C.cream, 'center');
    return;
  }
  c.fillStyle = '#071e2bf5'; c.fillRect(0, 0, 960, 78);
  text(c, 'TERNWICK · 1986', 22, 32, 28, C.cream, 'left', 900);
  const objective = match.cup ? `FERRY CUP ${match.cup.results.length + 1}/3 · ${match.cup.points}/7 PTS` : match.competition;
  text(c, objective, 22, 59, 20, '#b5d6d0');
  c.fillStyle = '#17434a'; c.beginPath(); c.roundRect(333, 12, 405, 54, 6); c.fill();
  c.fillStyle = match.clubs[0].color; c.fillRect(333, 15, 5, 48); c.fillStyle = match.clubs[1].color; c.fillRect(733, 15, 5, 48);
  text(c, match.clubs[0].name, 351, 45, 22, match.clubs[0].color);
  text(c, `${match.score[0]}  :  ${match.score[1]}`, 536, 49, 36, C.cream, 'center', 900);
  text(c, match.clubs[1].name, 720, 45, 22, match.clubs[1].color, 'right');
  c.fillStyle = '#092631eb'; c.fillRect(376, 80, 208, 35);
  text(c, `${match.half}H · ${clock(match)}`, 480, 106, 28, match.time < 15 ? '#ffbd8d' : C.cream, 'center', 900);
  if (match.mode === 'playing') {
    c.fillStyle = '#092631ed'; c.fillRect(16, 82, 345, 33); c.fillRect(598, 82, 346, 33);
    text(c, `${match.shape[0].toUpperCase()} · ${match.shotStyle.toUpperCase()} · ATTACK ${match.half === 1 ? '→' : '←'}`, 28, 106, 20, match.clubs[0].color);
    const total = match.possession[0] + match.possession[1];
    const possession = total ? Math.round(match.possession[0] / total * 100) : 50;
    text(c, `${match.passes[0]} PASS · SOT ${match.shotsOnTarget[0]}/${match.shots[0]} · ${possession}% BALL`, 771, 106, 20, C.cream, 'center');
  }
}
