import { announce } from '../ui/commentary.js';
import { recordFrame } from '../fx/replay-record.js';
import { beginGoalReplay } from '../fx/replay-start.js';
import { recordShotOnTarget } from './shot-on-target.js';

export function scoreGoal(match, team) {
  recordShotOnTarget(match, team);
  match.score[team]++;
  const scorer = match.players[match.ball.lastPlayer];
  if (scorer.team === team) {
    scorer.goals++;
    if (scorer.assistedBy != null) match.players[scorer.assistedBy].assists++;
  }
  recordFrame(match, 1 / 30);
  beginGoalReplay(match);
  match.freeze = 4.5;
  match.restartTeam = 1 - team;
  match.ball.owner = -1;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.vz = 0;
  match.charge = 0;
  announce(match, `${match.clubs[team].name} SCORE · THE HARBOUR ERUPTS`, 2.4);
  match.events.push('goal');
  for (let i = 0; i < 65; i++) match.effects.push({ x: match.ball.x, y: match.ball.y, vx: (match.random() - .5) * 220,
    vy: (match.random() - .7) * 220, life: 1 + match.random(), team });
}
