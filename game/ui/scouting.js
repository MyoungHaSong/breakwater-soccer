import { drawCrowd } from '../fx/crowd-reacts-to-goal.js';
import { drawGoals } from '../stadium/goals.js';
import { drawFootballer } from '../players/footballer-view.js';
import { project } from '../stadium/perspective.js';
import { arrow, ellipse, text } from './drawing.js';

export function drawScouting(c, match, background) {
  c.clearRect(0, 0, 960, 600); c.drawImage(background, 0, 0);
  drawCrowd(c, match); drawGoals(c, match);
  for (const p of match.players.filter(p => p.team === 0 && !p.keeper)) {
    const a = project(p.x, p.y);
    const dx = match.shape[0] === 'hold' ? -65 : match.shape[0] === 'press' ? 120 : 80;
    const dy = match.shape[0] === 'wide' && p.slot >= 2 ? (p.slot === 2 ? -35 : 35) : 0;
    const b = project(p.x + dx, p.y + dy);
    arrow(c, a, b, '#ffe09e', 6);
    ellipse(c, b.x, b.y, 23, 11, '#b3eedb33', '#b3eedb', 3);
  }
  for (const p of [...match.players].sort((a, b) => a.y - b.y)) drawFootballer(c, p, match);
  c.fillStyle = '#071e2bf2'; c.fillRect(0, 0, 960, 112); c.fillRect(0, 518, 960, 82);
  text(c, `${match.clubs[0].name} v ${match.clubs[1].name}`, 480, 80, 64, '#fff0cc', 'center', 900);
  text(c, `${match.shape[0].toUpperCase()} · ENTER KICK OFF`, 480, 580, 60, '#ffe09e', 'center', 900);
}
