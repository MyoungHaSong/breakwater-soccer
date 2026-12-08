export function recordFrame(match, dt) {
  const replay = match.replay;
  replay.clock += dt;
  if (replay.clock < 1 / 30) return;
  replay.clock %= 1 / 30;
  replay.frames.push({
    players: match.players.map(p => ({ ...p, runTo: p.runTo ? { ...p.runTo } : null })),
    ball: { ...match.ball, trail: match.ball.trail.map(p => ({ ...p })), carryPath: match.ball.carryPath.map(p => ({ ...p })) },
    active: match.active, time: match.time, chain: match.chain,
    links: match.links.map(l => ({ ...l, from: { ...l.from }, to: { ...l.to } }))
  });
  if (replay.frames.length > 105) replay.frames.shift();
}
