import { C } from '../ui/palette.js';
import { line, ellipse, arrow } from '../ui/drawing.js';
import { bestPassTarget } from '../ai/pass-selection.js';
import { project } from '../stadium/perspective.js';

export function drawTacticalLanes(c, match) {
  if (match.mode !== 'playing' || match.freeze > 0) return;
  c.save();
  for (const link of match.links) {
    c.globalAlpha = Math.min(.8, link.life / 3);
    arrow(c, project(link.from.x, link.from.y), project(link.to.x, link.to.y), '#ffe09e', 3);
  }
  c.restore();
  if (match.isReplay) return;
  const owner = match.players[match.ball.owner], active = match.players[match.active];
  if (owner?.team === 0 && !owner.keeper) {
    const target = bestPassTarget(match, owner);
    c.save(); c.setLineDash([7, 8]);
    for (const p of match.players.filter(p => p.team === 0 && !p.keeper && p.id !== owner.id)) {
      const a = project(owner.x, owner.y + 5), b = project(p.x, p.y + 5);
      line(c, a, b, p === target ? '#bff9d8b0' : '#a3eed63d', p === target ? 2.5 : 1.5);
    }
    c.restore();
    if (target) {
      const b = project(target.x, target.y);
      ellipse(c, b.x, b.y + 4, 22, 10, '#79efd015', '#aaf3c8', 2);
    }
    if (match.charge > 0) {
      const p = project(owner.x, owner.y);
      c.beginPath(); c.ellipse(p.x, p.y + 4, 26, 13, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * match.charge);
      c.strokeStyle = C.gold; c.lineWidth = 4; c.stroke();
    }
  } else if (match.press) {
    const p = project(active.x, active.y), b = project(match.ball.x, match.ball.y);
    ellipse(c, p.x, p.y + 3, 30 * p.scale, 20 * p.scale, '#ffbf7411', '#ffc784', 2);
    if (Math.hypot(b.x - p.x, b.y - p.y) > 35) {
      const length = Math.hypot(b.x - p.x, b.y - p.y);
      arrow(c, p, { x: p.x + (b.x - p.x) / length * 35, y: p.y + (b.y - p.y) / length * 35 }, '#ffd698', 3);
    }
  }
}
