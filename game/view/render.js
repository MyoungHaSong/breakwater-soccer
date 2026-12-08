import { drawNumberedPassChain } from '../fx/pass-chain-arrows.js';
import { drawRisingShotAndGiveAndGo } from '../fx/shot-flight-guide.js';
import { drawFlight } from '../fx/ball-trail.js';
import { drawFootballer } from '../players/footballer-view.js';
import { drawBall } from './ball.js';
import { drawGoalAndCrowdCelebration } from './goal-and-crowd-camera.js';
import { drawScoreboard } from '../ui/scoreboard.js';
import { drawControls } from '../ui/controls.js';
import { drawStadium } from '../stadium/ternwick-ferry-ground.js';
import { drawCrowd } from '../fx/crowd-reacts-to-goal.js';
import { drawClosingPressArc } from '../fx/press-ball-carrier.js';
import { drawGoals } from '../stadium/goals.js';
import { replayView } from '../fx/replay-view.js';
import { drawPenalty } from './penalty-camera.js';
import { drawPlayerLabels } from '../ui/player-labels.js';
import { drawScouting } from '../ui/scouting.js';
import { drawScoutingDetails } from '../ui/scouting-details.js';
import { drawMatchReport } from '../ui/match-report.js';
import { drawFullTimeAndPlayerOfMatch } from '../ui/full-time-pitch.js';
import { drawRestart } from '../ui/restart-banner.js';
import { drawHalftime } from '../ui/halftime-card.js';
import { drawGiveAndGoCamera } from './give-and-go-camera.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const background = document.createElement('canvas');
  background.width = 960; background.height = 600;
  drawStadium(background.getContext('2d'));
  return match => {
    if (match.mode === 'lineup') {
      if (match.showDetails) drawScoutingDetails(ctx, match);
      else drawScouting(ctx, match, background);
      return;
    }
    if (match.mode === 'halftime') { drawHalftime(ctx, match); return; }
    if (match.mode === 'ended' && !match.shootout) {
      if (match.showDetails) drawMatchReport(ctx, match);
      else drawFullTimeAndPlayerOfMatch(ctx, match, background);
      return;
    }
    if (match.shootout) { drawPenalty(ctx, match); return; }
    match = replayView(match);
    if (match.freeze > 0 && !match.isReplay) { drawGoalAndCrowdCelebration(ctx, match); return; }
    if (match.tacticalCamera && match.mode === 'playing' && !match.restart) {
      drawGiveAndGoCamera(ctx, match, background); return;
    }
    ctx.clearRect(0, 0, 960, 600);
    ctx.drawImage(background, 0, 0);
    drawCrowd(ctx, match);
    drawGoals(ctx, match);
    drawNumberedPassChain(ctx, match);
    drawRisingShotAndGiveAndGo(ctx, match);
    drawFlight(ctx, match);
    const actors = match.players.map(p => ({ y: p.y, draw: () => drawFootballer(ctx, p, match) }));
    actors.push({ y: match.ball.y + 1, draw: () => drawBall(ctx, match.ball) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    drawClosingPressArc(ctx, match);
    drawPlayerLabels(ctx, match);
    drawScoreboard(ctx, match);
    drawRestart(ctx, match);
    drawControls(ctx, match);
  };
}
