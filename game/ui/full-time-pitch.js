import { drawCrowd } from '../fx/crowd-reacts-to-goal.js';
import { drawGoals } from '../stadium/goals.js';
import { drawFootballer } from '../players/footballer-view.js';
import { drawBall } from '../view/ball.js';
import { matchHonours } from './honours.js';
import { project } from '../stadium/perspective.js';
import { ellipse, text } from './drawing.js';

export function drawFullTimeAndPlayerOfMatch(c, match, background) {
  c.clearRect(0, 0, 960, 600); c.drawImage(background, 0, 0);
  const honours = matchHonours(match);
  const winner = match.score[0] >= match.score[1] ? 0 : 1;
  const celebration = { ...match, freeze: 1, restartTeam: 1 - winner };
  drawCrowd(c, celebration); drawGoals(c, match);
  for (const p of [...match.players].sort((a, b) => a.y - b.y)) drawFootballer(c, p, celebration);
  drawBall(c, match.ball);
  const star = match.players[honours.star.id], anchor = project(star.x, star.y);
  ellipse(c, anchor.x, anchor.y + 5, 30, 14, '#ffe09e35', '#ffe09e', 4);
  // A medal stays above the actual highest-rated player's head.
  c.save(); c.translate(anchor.x, anchor.y - 67);
  c.fillStyle = '#ffe09e'; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 22;
    i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fill(); c.restore();
  c.fillStyle = '#071e2bf2'; c.fillRect(0, 0, 960, 112); c.fillRect(0, 518, 960, 82);
  const title = match.cup?.results.length === 3 && match.cup.points >= 7 ? 'CUP WON' : 'FULL TIME';
  text(c, `${title} · ${match.score[0]} : ${match.score[1]}`, 480, 80, 72, '#fff0cc', 'center', 900);
  text(c, `PLAYER OF MATCH: ${star.name}`, 480, 580, 60, '#ffe09e', 'center', 900);
}
