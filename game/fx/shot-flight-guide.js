import { advanceBall } from '../sim/ball-flight.js';
import { FIELD } from '../sim/field.js';
import { giveAndGoTarget } from '../sim/combination-play.js';
import { project } from '../stadium/perspective.js';
import { line, arrow, ellipse, text } from '../ui/drawing.js';

export function predictShotFlight(ball) {
  if (ball.owner >= 0 || !ball.shot || ball.passTeam != null) return [];
  const flight = { ...ball }, points = [{ x: ball.x, y: ball.y, z: ball.z }];
  for (let step = 0; step < 48; step++) {
    advanceBall(flight, 1 / 60);
    if (flight.x < FIELD.left || flight.x > FIELD.right || flight.y < FIELD.top || flight.y > FIELD.bottom) break;
    if (step % 3 === 2) points.push({ x: flight.x, y: flight.y, z: flight.z });
  }
  return points;
}

export function drawRisingShotAndGiveAndGo(c, match) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.restart || match.isReplay) return;
  c.save();
  const shot = predictShotFlight(match.ball);
  if (shot.length > 1) {
    c.setLineDash([5, 7]);
    for (let i = 1; i < shot.length; i++) {
      line(c, project(shot[i - 1].x, shot[i - 1].y, shot[i - 1].z),
        project(shot[i].x, shot[i].y, shot[i].z), '#ffe2a7d9', 3);
    }
    c.setLineDash([]);
    const b = match.ball, air = project(b.x, b.y, b.z), ground = project(b.x, b.y);
    if (b.z > 8) {
      line(c, { x: air.x + 14, y: air.y }, { x: ground.x + 14, y: ground.y }, '#fff1bdc0', 2);
      line(c, { x: air.x + 10, y: air.y }, { x: air.x + 18, y: air.y }, '#fff1bd', 2);
      ellipse(c, ground.x, ground.y + 3, 15, 5, '#062d2977', '#ffe2a78c', 1.5);
    }
  }
  const runners = match.players.filter(p => p.team === 0 && giveAndGoTarget(match, p))
    .sort((a, b) => b.oneTwo.until - a.oneTwo.until);
  const runner = runners[0];
  if (runner && !shot.length) {
    const start = project(runner.x, runner.y), end = project(runner.oneTwo.x, runner.oneTwo.y);
    c.setLineDash([5, 7]);
    arrow(c, start, end, '#b9ffe5', 3);
    c.setLineDash([]);
    ellipse(c, end.x, end.y + 3, 16, 7, '#75eac41a', '#b9ffe5', 2);
    const clear = match.players.every(p => Math.abs(project(p.x, p.y).x - end.x) > 38
      || Math.abs(project(p.x, p.y).y - (end.y + 25)) > 55);
    if (clear && end.y < 460) text(c, 'RUN', end.x, end.y + 30, 20, '#d8fff0', 'center', 900);
  }
  c.restore();
}
