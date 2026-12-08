import { C } from '../ui/palette.js';
import { text } from '../ui/drawing.js';
import { clamp } from '../sim/math.js';
import { project } from '../stadium/perspective.js';

export function drawCelebration(c, match) {
  for (const e of match.effects) {
    const p = project(e.x, e.y);
    c.save(); c.translate(p.x, p.y); c.rotate(e.life * 8); c.globalAlpha = clamp(e.life, 0, 1);
    c.fillStyle = match.clubs[e.team].color; c.fillRect(-3, -2, 7, 4); c.restore();
  }
  if (match.freeze <= 0) return;
  c.fillStyle = '#06242bea'; c.beginPath(); c.roundRect(127, 206, 706, 150, 8); c.fill();
  c.strokeStyle = C.gold; c.lineWidth = 2; c.stroke();
  text(c, 'GOAL!', 480, 280, 74, C.cream, 'center', 900);
  text(c, `${match.clubs[1 - match.restartTeam].name} SCORE`, 480, 338, 60, match.clubs[1 - match.restartTeam].color, 'center');
}
