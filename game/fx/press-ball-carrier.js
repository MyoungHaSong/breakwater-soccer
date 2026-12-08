import { project } from '../stadium/perspective.js';
import { arrow, text } from '../ui/drawing.js';

export function closingPresser(match) {
  const carrier = match.players[match.ball.owner >= 0 ? match.ball.owner : match.ball.lastPlayer];
  if (!carrier || match.restart || match.freeze > 0 || match.isReplay) return null;
  return match.players.filter(p => p.team !== carrier.team && !p.keeper).map(p => {
    const dx = carrier.x - p.x, dy = carrier.y - p.y, distance = Math.hypot(dx, dy);
    return { p, carrier, distance, closing: dx * p.vx + dy * p.vy > 0 };
  }).filter(p => p.distance < 110 && p.closing).sort((a, b) => a.distance - b.distance)[0] ?? null;
}

export function drawClosingPressArc(c, match) {
  const pressure = closingPresser(match);
  if (!pressure) return;
  const a = project(pressure.p.x, pressure.p.y), b = project(pressure.carrier.x, pressure.carrier.y);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  c.save(); c.strokeStyle = '#ffa37e'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(a.x, a.y + 3, 25, 15, 0, angle - 1.1, angle + 1.1); c.stroke();
  arrow(c, { x: a.x + Math.cos(angle) * 28, y: a.y + Math.sin(angle) * 18 },
    { x: a.x + Math.cos(angle) * 47, y: a.y + Math.sin(angle) * 33 }, '#ffa37e', 3);
  c.fillStyle = '#092631ee';
  c.beginPath(); c.roundRect(a.x - 35, a.y + 23, 70, 23, 3); c.fill();
  text(c, 'PRESS', a.x, a.y + 42, 20, '#ffe5c3', 'center');
  c.restore();
}
