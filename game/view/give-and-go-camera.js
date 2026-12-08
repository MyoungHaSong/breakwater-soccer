import { drawCrowd } from '../fx/crowd-reacts-to-goal.js';
import { drawGoals } from '../stadium/goals.js';
import { drawFootballer } from '../players/footballer-view.js';
import { drawBall } from './ball.js';
import { drawFlight } from '../fx/ball-trail.js';
import { giveAndGoTarget, combinationShotBonus } from '../sim/combination-play.js';
import { project } from '../stadium/perspective.js';
import { arrow, ellipse, text } from '../ui/drawing.js';

export function drawGiveAndGoCamera(c, match, background) {
  c.clearRect(0, 0, 960, 600); c.drawImage(background, 0, 0);
  drawCrowd(c, match); drawGoals(c, match);
  for (const link of match.links.slice(-2)) {
    arrow(c, project(link.from.x, link.from.y), project(link.to.x, link.to.y), '#ffe09e', 7);
  }
  const runners = match.players.filter(p => p.team === 0 && giveAndGoTarget(match, p));
  for (const p of runners) {
    const end = project(p.oneTwo.x, p.oneTwo.y);
    c.setLineDash([12, 10]); arrow(c, project(p.x, p.y), end, '#b9ffe5', 6); c.setLineDash([]);
    ellipse(c, end.x, end.y, 23, 11, '#b3eedb33', '#b3eedb', 3);
  }
  const view = { ...match, mode: 'lineup' };
  for (const p of [...match.players].sort((a, b) => a.y - b.y)) drawFootballer(c, p, view);
  drawFlight(c, match); drawBall(c, match.ball);
  c.fillStyle = '#071e2bf2'; c.fillRect(0, 0, 960, 112); c.fillRect(0, 518, 960, 82);
  text(c, runners.length ? 'GIVE + GO' : 'TACTICAL VIEW', 480, 80, 64, '#fff0cc', 'center', 900);
  const bonus = combinationShotBonus(match, 0);
  text(c, bonus > 0 ? `PASS + RUN · +${Math.round(bonus * 100)}% SHOT` : 'PASS · RUN · RETURN',
    480, 580, 60, '#ffe09e', 'center', 900);
}
