import { FIELD, clamp, distance, movePlayer } from './physics.js';

export function bestPassTarget(match, from, aim = null) {
  const direction = from.team === 0 ? 1 : -1;
  const candidates = match.players.filter(p => p.team === from.team && p.id !== from.id && !p.keeper);
  let best = null, value = -Infinity;
  for (const p of candidates) {
    const safety = Math.min(...match.players.filter(q => q.team !== p.team).map(q => distance(p, q)));
    const forward = (p.x - from.x) * direction;
    const score = safety * .9 + forward * .35 - distance(p, from) * .18 - (aim ? distance(p, aim) * 1.5 : 0);
    if (score > value) { value = score; best = p; }
  }
  return best;
}

export function moveTeamAI(match, dt) {
  const { players, ball } = match;
  const carrier = players[ball.owner];
  const nearest = [0, 1].map(team => players.filter(p => p.team === team && !p.keeper)
    .sort((a, b) => distance(a, carrier ?? ball) - distance(b, carrier ?? ball))[0]);
  for (const p of players) {
    if (p.id === match.active) continue;
    const dir = p.team === 0 ? 1 : -1;
    const shape = match.shape[p.team];
    let tx = p.homeX, ty = p.homeY, sprint = false;
    if (p.keeper) {
      tx = p.team === 0 ? 119 : 841;
      const wanted = clamp(ball.y, FIELD.goalTop + 12, FIELD.goalBottom - 12);
      // A keeper reads the ball, but cannot teleport to the far post.
      p.readY += (wanted - p.readY) * Math.min(1, dt * 3.5);
      ty = p.readY;
      p.dive = Math.max(0, p.dive - dt);
      p.diveCooldown = Math.max(0, (p.diveCooldown ?? 0) - dt);
      if (ball.owner < 0 && Math.abs(ball.vx) > 220 && Math.abs(ball.x - p.x) < 130 && !p.diveCooldown) {
        p.diveTargetY = clamp(ball.y + ball.vy * .1, FIELD.goalTop + 9, FIELD.goalBottom - 9);
        p.dive = .45;
        p.diveCooldown = .9;
      }
      if (p.dive > 0) ty = p.diveTargetY;
    } else if (carrier?.id === p.id) {
      tx = p.x + dir * 100;
      const blocker = players.filter(q => q.team !== p.team && !q.keeper)
        .sort((a, b) => distance(a, p) - distance(b, p))[0];
      ty = p.y + (blocker && distance(blocker, p) < 65 ? (p.y < FIELD.cy ? -55 : 55) : (FIELD.cy - p.y) * .35);
      sprint = distance(p, blocker) < 40 && p.stamina > .35;
    } else if (!carrier || carrier.team !== p.team) {
      if (nearest[p.team].id === p.id || (shape === 'press' && p.slot === 1 && distance(p, ball) < 85)) {
        tx = ball.x + ball.vx * .12;
        ty = ball.y + ball.vy * .12;
        sprint = match.press && p.team === 0;
      } else {
        tx = p.homeX + (ball.x - 480) * .35 - dir * (shape === 'hold' ? 75 : 25);
        ty = p.homeY + (ball.y - FIELD.cy) * .22;
      }
    } else {
      tx = carrier.x + dir * (p.slot === 1 ? -95 : shape === 'hold' ? 65 : 115);
      ty = p.homeY + (ball.y - FIELD.cy) * .14 + (shape === 'wide' && p.slot >= 2 ? (p.slot === 2 ? -25 : 25) : 0);
      if (p.slot === 0) { tx = carrier.x + dir * 45; ty = FIELD.cy; }
    }
    if (p.runTo && ball.owner < 0) {
      tx = p.runTo.x; ty = p.runTo.y; sprint = true;
      p.runTo.remaining -= dt;
      if (p.runTo.remaining <= 0 || distance(p, p.runTo) < 8) p.runTo = null;
    } else p.runTo = null;
    movePlayer(p, tx - p.x, ty - p.y, sprint, dt);
  }
}

export function chooseAIAction(match, dt) {
  const p = match.players[match.ball.owner];
  if (!p || p.id === match.active || p.cooldown > 0) return null;
  p.think -= dt;
  if (p.think > 0) return null;
  p.think = .45 + match.random() * .5;
  const targetX = p.team === 0 ? FIELD.right + 20 : FIELD.left - 20;
  const threat = match.players.some(q => q.team !== p.team && !q.keeper && distance(p, q) < 48);
  if (!p.keeper && Math.abs(targetX - p.x) < 245) {
    const keeper = match.players.find(q => q.team !== p.team && q.keeper);
    const farPost = keeper.y > FIELD.cy ? FIELD.goalTop + 17 : FIELD.goalBottom - 17;
    return { kind: 'shot', player: p, style: match.shape[p.team] === 'wide' && Math.abs(targetX - p.x) > 160 ? 'chip' : 'lift',
      target: { x: targetX, y: farPost + (match.random() - .5) * 18 } };
  }
  if (threat || p.keeper || match.random() < .35) {
    const receiver = bestPassTarget(match, p);
    if (receiver) return { kind: 'pass', player: p, receiver,
      through: match.shape[p.team] === 'press' && (receiver.x - p.x) * (p.team ? -1 : 1) > 30 };
  }
  return null;
}
