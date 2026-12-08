import { drawTacticalLanes } from '../fx/passing-lanes.js';
import { drawFlight } from '../fx/ball-trail.js';
import { drawFootballer } from '../players/footballer-view.js';
import { drawBall } from './ball.js';
import { drawCelebration } from '../fx/goal-celebration.js';
import { drawScoreboard } from '../ui/scoreboard.js';
import { drawControls } from '../ui/controls.js';
import { drawStadium } from '../stadium/ternwick-ferry-ground.js';
import { drawCrowd } from '../fx/crowd.js';
import { drawGoals } from '../stadium/goals.js';
import { replayView } from '../fx/replay-view.js';
import { drawPenalty } from './penalty-camera.js';
import { drawPlayerLabels } from '../ui/player-labels.js';
import { drawScouting } from '../ui/scouting.js';
import { drawMatchReport } from '../ui/match-report.js';
import { drawRestart } from '../ui/restart-banner.js';
import { drawHalftime } from '../ui/halftime-card.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const background = document.createElement('canvas');
  background.width = 960; background.height = 600;
  drawStadium(background.getContext('2d'));
  return match => {
    if (match.mode === 'lineup') { drawScouting(ctx, match); return; }
    if (match.mode === 'halftime') { drawHalftime(ctx, match); return; }
    if (match.mode === 'ended' && !match.shootout) { drawMatchReport(ctx, match); return; }
    if (match.shootout) { drawPenalty(ctx, match); return; }
    match = replayView(match);
    ctx.clearRect(0, 0, 960, 600);
    ctx.drawImage(background, 0, 0);
    drawCrowd(ctx, match);
    drawGoals(ctx, match);
    drawTacticalLanes(ctx, match);
    drawFlight(ctx, match);
    const actors = match.players.map(p => ({ y: p.y, draw: () => drawFootballer(ctx, p, match) }));
    actors.push({ y: match.ball.y + 1, draw: () => drawBall(ctx, match.ball) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    drawPlayerLabels(ctx, match);
    drawCelebration(ctx, match);
    drawScoreboard(ctx, match);
    drawRestart(ctx, match);
    drawControls(ctx, match);
  };
}
