export function recordShotOnTarget(match, team) {
  const shot = match.ball.shot;
  const shooter = match.players[match.ball.lastPlayer];
  if (!shot || shot.onTarget || !shooter || shooter.team !== team) return false;
  shot.onTarget = true;
  match.shotsOnTarget[team]++;
  return true;
}
