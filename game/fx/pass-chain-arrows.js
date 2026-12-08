import { C } from '../ui/palette.js';
import { line, ellipse, arrow, text } from '../ui/drawing.js';
import { bestPassTarget } from '../ai/pass-selection.js';
import { project } from '../stadium/perspective.js';

export function passChainMarkers(match) {
  const markers = [];
  const obstacles = match.players.map(p => project(p.x, p.y));
  obstacles.push(project(match.ball.x, match.ball.y, match.ball.z));
  for (const link of match.links) {
    const a = project(link.from.x, link.from.y), b = project(link.to.x, link.to.y);
    const length = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    let best = null;
    for (const fraction of [.4, .6, .2, .8]) for (const offset of [0, -32, 32, -60, 60]) {
      const onLine = { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction };
      const x = onLine.x - (b.y - a.y) / length * offset, y = onLine.y + (b.x - a.x) / length * offset;
      if (x < 25 || x > 935 || y < 180 || y > 490) continue;
      const overlap = markers.some(p => Math.hypot(p.x - x, p.y - y) < 37)
        || obstacles.some(p => Math.abs(p.x - x) < 34 && y > p.y - 65 && y < p.y + 28);
      const cost = (overlap ? 10000 : 0) + Math.abs(offset) + Math.abs(fraction - .4) * 30;
      if (!best || cost < best.cost) best = { x, y, onLine, cost };
    }
    markers.push({ ...best, a, b, link });
  }
  return markers;
}

export function drawNumberedPassChain(c, match) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.isReplay) return;
  c.save();
  const markers = passChainMarkers(match);
  for (const link of match.links.slice(1)) drawCarryRoute(c, link.approach);
  for (const { link, a, b, x, y, onLine } of markers) {
    c.globalAlpha = Math.min(.9, link.life / 2);
    arrow(c, a, b, '#ffe09e', 4);
    line(c, onLine, { x, y }, '#ffe09e', 2);
  }
  const last = match.links.at(-1), shooter = match.players[match.ball.lastPlayer];
  if (last && shooter?.team === 0 && match.ball.owner < 0 && match.ball.passTeam == null) {
    drawCarryRoute(c, match.ball.shot?.carryPath);
  }
  for (const { link, x, y } of markers) {
    c.globalAlpha = Math.min(.9, link.life / 2);
    ellipse(c, x, y, 15, 15, '#102e39', '#ffe09e', 2);
    text(c, String(link.number), x, y + 7, 20, '#ffe09e', 'center', 900);
  }
  c.restore();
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

function drawCarryRoute(c, path) {
  if (!path || path.length < 2) return;
  c.save(); c.beginPath();
  for (const [i, point] of path.entries()) {
    const p = project(point.x, point.y);
    if (i === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
  }
  c.setLineDash([8, 7]); c.strokeStyle = '#ffe09e99'; c.lineWidth = 3; c.stroke(); c.restore();
}
