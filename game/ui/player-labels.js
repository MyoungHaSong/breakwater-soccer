import { playerState } from '../players/live-state.js';
import { project } from '../stadium/perspective.js';

export function drawPlayerLabels(c, match) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.isReplay) return;
  const boxes = [];
  const players = [...match.players].sort((a, b) => a.y - b.y);
  const actors = players.map(p => ({ ...project(p.x, p.y), id: p.id }));
  const ball = project(match.ball.x, match.ball.y, match.ball.z);
  c.font = '700 20px Arial, sans-serif';
  for (const p of players) {
    const anchor = project(p.x, p.y), state = playerState(p, match);
    const title = `${p.name} #${p.number}`;
    const width = Math.max(c.measureText(title).width, c.measureText(state).width) + 12;
    let best = null;
    for (let y = 164; y <= 460; y += 49) for (let x = 8; x + width <= 952; x += 20) {
      if (boxes.some(b => x < b.x + b.w + 5 && x + width + 5 > b.x && y < b.y + 47 && y + 47 > b.y)) continue;
      const occlusion = actors.filter(a => a.x + 15 > x && a.x - 15 < x + width && a.y > y && a.y - 46 < y + 44).length;
      const hidesBall = ball.x + 14 > x && ball.x - 14 < x + width && ball.y + 14 > y && ball.y - 14 < y + 44;
      const score = (x + width / 2 - anchor.x) ** 2 + (y - anchor.y - 10) ** 2 + occlusion * 100000 + (hidesBall ? 200000 : 0);
      if (!best || score < best.score) best = { x, y, score };
    }
    const { x, y } = best;
    boxes.push({ x, y, w: width });
    c.strokeStyle = '#d7eee388'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(anchor.x, anchor.y + 3); c.lineTo(x + width / 2, y); c.stroke();
    c.fillStyle = '#082630ee'; c.beginPath(); c.roundRect(x, y, width, 44, 4); c.fill();
    c.textAlign = 'center'; c.fillStyle = match.clubs[p.team].color; c.fillText(title, x + width / 2, y + 19);
    c.fillStyle = '#f5efd8'; c.fillText(state, x + width / 2, y + 40);
  }
}
