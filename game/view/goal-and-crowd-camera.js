import { drawRaisedScarvesAndFlashes } from '../fx/crowd-reacts-to-goal.js';
import { drawFootballer } from '../players/footballer-view.js';
import { drawBall } from './ball.js';
import { text, line } from '../ui/drawing.js';

export function drawGoalAndCrowdCelebration(c, match) {
  c.clearRect(0, 0, 960, 600);
  const daylight = c.createLinearGradient(0, 0, 0, 265);
  daylight.addColorStop(0, '#8bd0ec'); daylight.addColorStop(1, '#e9edc8');
  c.fillStyle = daylight; c.fillRect(0, 0, 960, 600);
  c.fillStyle = '#071f2a'; c.fillRect(0, 518, 960, 82);
  const team = 1 - match.restartTeam;
  text(c, `GOAL! · ${match.clubs[team].name}`, 480, 75, 72, '#102f3a', 'center', 900);
  const terrace = c.createLinearGradient(0, 118, 0, 265);
  terrace.addColorStop(0, '#4e8792'); terrace.addColorStop(1, '#234f60');
  c.fillStyle = terrace; c.fillRect(0, 118, 960, 147);
  for (const y of [120, 168, 216, 263]) line(c, { x: 0, y }, { x: 960, y }, '#c4d8cc', 3);
  drawRaisedScarvesAndFlashes(c, match);
  c.save(); c.beginPath(); c.rect(0, 265, 960, 255); c.clip();
  c.fillStyle = '#5bb449'; c.fillRect(0, 265, 960, 255);
  const right = match.ball.x > 480, goalX = right ? 860 : 100, dir = right ? 1 : -1;
  const camera = (x, y, z = 0) => ({ x: 480 + (y - 325) * 3.5 + (x - goalX) * dir * .4,
    y: 470 - z * 3.4 - (x - goalX) * dir * 1.1, scale: 1.7 });
  const left = camera(goalX, 276), rightPost = camera(goalX, 374);
  const topLeft = camera(goalX, 276, 42), topRight = camera(goalX, 374, 42);
  const backX = goalX + dir * (29 + 5 * Math.sin(match.freeze * 24));
  c.strokeStyle = '#e5f0d7aa'; c.lineWidth = 2;
  for (let y = 276; y <= 374; y += 7) {
    line(c, camera(backX, y), camera(backX, y, 42), '#dcebd5aa', 2);
    line(c, camera(goalX, y, 42), camera(backX, y, 42), '#dcebd5aa', 2);
  }
  for (let z = 0; z <= 42; z += 6) line(c, camera(backX, 276, z), camera(backX, 374, z), '#dcebd5aa', 2);
  line(c, left, rightPost, '#f2f0cf', 3);
  line(c, left, topLeft, '#fff0b8', 8); line(c, rightPost, topRight, '#fff0b8', 8);
  line(c, topLeft, topRight, '#fff6dc', 9);
  for (const p of [...match.players].sort((a, b) => a.x * dir - b.x * dir)) {
    if (Math.abs(p.x - goalX) < 85 && p.y > 245 && p.y < 405) drawFootballer(c, p, match, camera(p.x, p.y));
  }
  c.globalAlpha = .6;
  for (const [i, e] of match.effects.entries()) if (i % 3 === 0) {
    const p = camera(e.x, e.y, 20 + e.life * 12);
    c.fillStyle = match.clubs[e.team].color; c.fillRect(p.x - 2, p.y - 2, 6, 4);
  }
  c.globalAlpha = 1;
  drawBall(c, match.ball, camera);
  c.restore();
  text(c, `${match.score[0]} : ${match.score[1]} · TERNWICK ERUPTS`, 480, 580, 60, '#ffe09e', 'center', 900);
}
