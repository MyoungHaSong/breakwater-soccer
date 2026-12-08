export function resetKickoff(match, team) {
  for (const p of match.players) {
    p.x = p.homeX; p.y = p.homeY; p.cooldown = .4;
    p.faceX = p.team ? -1 : 1; p.faceY = 0; p.think = .9;
    p.runTo = null; p.assistedBy = null;
  }
  const starter = match.players[team * 5];
  starter.x = team ? 502 : 458;
  match.active = 0;
  match.ball = { x: starter.x + (team ? -17 : 17), y: 325, z: 0, vx: 0, vy: 0, vz: 0,
    owner: starter.id, lastTouch: team, lastPlayer: starter.id, lock: 0, spin: 0, trail: [] };
  match.charge = 0;
  match.chain = 0;
  match.links = [];
  match.replay.frames = [];
  match.replay.playback = null;
}
