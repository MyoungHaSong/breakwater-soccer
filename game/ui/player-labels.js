import { playerState } from '../players/live-state.js';
import { project } from '../stadium/perspective.js';
import { closingPresser } from '../fx/press-ball-carrier.js';
import { passChainMarkers } from '../fx/pass-chain-arrows.js';
import { bestPassTarget } from '../ai/pass-selection.js';

export function layoutPlayerLabels(match, measure) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.isReplay) return [];
  const boxes = [];
  const nearBall = [...match.players].sort((a, b) =>
    Math.hypot(a.x - match.ball.x, a.y - match.ball.y) - Math.hypot(b.x - match.ball.x, b.y - match.ball.y));
  const touch = match.ball.owner >= 0 ? match.ball.owner : match.ball.lastPlayer;
  const pressure = closingPresser(match);
  const carrier = match.players[touch];
  const receiver = match.ball.passTeam != null ? match.ball.receiver
    : match.ball.owner >= 0 && carrier ? bestPassTarget(match, carrier)?.id : null;
  const focus = new Set([touch, receiver, pressure?.p.id,
    ...match.players.filter(p => p.keeper).map(p => p.id)]);
  const players = nearBall.filter(p => focus.has(p.id));
  const actors = match.players.map(p => project(p.x, p.y));
  const ball = project(match.ball.x, match.ball.y, match.ball.z);
  const groundShadow = project(match.ball.x, match.ball.y);
  const presser = pressure ? project(pressure.p.x, pressure.p.y) : null;
  const markers = passChainMarkers(match);
  for (const p of players) {
    const anchor = project(p.x, p.y), state = focus.has(p.id) ? playerState(p, match) : null;
    const title = `${p.name} #${p.number}${p.booked ? ' YC' : ''}`;
    const width = Math.max(measure(title), state ? measure(state) : 0) + 16;
    const height = state ? 46 : 26;
    let best = null;
    for (let y = 164; y + height <= 502; y += 12) for (let x = 8; x + width <= 952; x += 12) {
      if (boxes.some(b => x < b.x + b.w + 14 && x + width + 14 > b.x && y < b.y + b.h + 14 && y + height + 14 > b.y)) continue;
      if (actors.some(a => a.x + 19 > x && a.x - 19 < x + width && a.y + 18 > y && a.y - 50 < y + height)) continue;
      if (presser && presser.x + 36 > x && presser.x - 36 < x + width && presser.y + 48 > y && presser.y + 22 < y + height) continue;
      if (markers.some(a => a.x + 17 > x && a.x - 17 < x + width && a.y + 17 > y && a.y - 17 < y + height)) continue;
      if (ball.x + 18 > x && ball.x - 18 < x + width && ball.y + 18 > y && ball.y - 18 < y + height) continue;
      if (groundShadow.x + 19 > x && groundShadow.x - 19 < x + width && groundShadow.y + 12 > y && groundShadow.y - 12 < y + height) continue;
      const score = (x + width / 2 - anchor.x) ** 2 + (y - anchor.y - 12) ** 2;
      if (!best || score < best.score) best = { x, y, score };
    }
    const { x, y } = best;
    boxes.push({ x, y, w: width, h: height, anchor, title, state, id: p.id, team: p.team, booked: p.booked });
  }
  return boxes;
}

export function drawPlayerLabels(c, match) {
  c.font = '700 20px Arial, sans-serif';
  const boxes = layoutPlayerLabels(match, text => c.measureText(text).width);
  for (const b of boxes) {
    c.strokeStyle = '#d7eee3bb'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(b.anchor.x, b.anchor.y + 3);
    c.lineTo(Math.max(b.x, Math.min(b.x + b.w, b.anchor.x)), Math.max(b.y, Math.min(b.y + b.h, b.anchor.y + 3)));
    c.stroke();
  }
  for (const b of boxes) {
    c.fillStyle = '#082630f5'; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 4); c.fill();
    c.textAlign = 'center'; c.fillStyle = b.booked ? '#ffe08c' : match.clubs[b.team].color; c.fillText(b.title, b.x + b.w / 2, b.y + 20);
    if (b.state) { c.fillStyle = '#f5efd8'; c.fillText(b.state, b.x + b.w / 2, b.y + 41); }
  }
}
