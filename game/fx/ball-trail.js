import { C } from '../ui/palette.js';
import { line, ellipse, arrow } from '../ui/drawing.js';
import { project } from '../stadium/perspective.js';

export function drawFlight(c, match) {
  const ball = match.ball;
  if (ball.owner >= 0 || ball.trail.length < 2 || match.freeze > 0) return;
  const shooting = ball.passTeam == null && ball.z > 1;
  c.save(); c.lineCap = 'round';
  for (let i = 1; i < ball.trail.length; i++) {
    const a = ball.trail[i - 1], b = ball.trail[i];
    c.globalAlpha = .12 + .65 * i / ball.trail.length;
    line(c, project(a.x, a.y, a.z + 4), project(b.x, b.y, b.z + 4), shooting ? '#ffdc8c' : '#9af2db', shooting ? 4 : 2.5);
  }
  c.globalAlpha = 1;
  if (ball.z > 5) {
    const p = project(ball.x, ball.y), air = project(ball.x, ball.y, ball.z + 4);
    c.setLineDash([3, 5]); line(c, p, air, '#f6efbd75', 1.5); c.setLineDash([]);
    ellipse(c, p.x, p.y, 13, 6, null, '#fff0b177', 1.5);
  }
  if (!match.isReplay && ball.passTeam === 0 && Number.isInteger(ball.receiver)) {
    const target = match.players[ball.receiver], p = project(target.x, target.y);
    ellipse(c, p.x, p.y + 5, 23, 10, '#71d9b922', '#b5f8d3', 2);
    if (ball.through && ball.destination) {
      const end = project(ball.destination.x, ball.destination.y);
      arrow(c, p, end, C.aqua, 3);
      ellipse(c, end.x, end.y, 19, 9, null, C.aqua);
    }
  }
  c.restore();
}
