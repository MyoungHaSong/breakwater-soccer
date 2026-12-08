export const FIELD = { left: 100, right: 860, top: 170, bottom: 480, cy: 325, goalTop: 276, goalBottom: 374 };
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function movePlayer(p, dx, dy, sprint, dt) {
  const size = Math.hypot(dx, dy);
  const running = sprint && p.stamina > .08 && size > .1;
  const speed = p.keeper ? 100 : running ? 158 : 108;
  p.stamina = clamp(p.stamina + (running ? -.26 : .16) * dt, 0, 1);
  p.vx = size > .1 ? dx / Math.max(1, size) * speed : 0;
  p.vy = size > .1 ? dy / Math.max(1, size) * speed : 0;
  p.x = clamp(p.x + p.vx * dt, FIELD.left + 12, FIELD.right - 12);
  p.y = clamp(p.y + p.vy * dt, FIELD.top + 12, FIELD.bottom - 12);
  if (size > .1) { p.faceX = dx / size; p.faceY = dy / size; }
  p.stride += Math.hypot(p.vx, p.vy) * dt * .13;
  p.cooldown = Math.max(0, p.cooldown - dt);
}

export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= 24) continue;
      const nx = d > .01 ? dx / d : 1, ny = d > .01 ? dy / d : 0;
      const push = (24 - d) / 2;
      a.x = clamp(a.x - nx * push, FIELD.left + 12, FIELD.right - 12);
      a.y = clamp(a.y - ny * push, FIELD.top + 12, FIELD.bottom - 12);
      b.x = clamp(b.x + nx * push, FIELD.left + 12, FIELD.right - 12);
      b.y = clamp(b.y + ny * push, FIELD.top + 12, FIELD.bottom - 12);
    }
  }
}

export function advanceBall(ball, dt) {
  if (ball.curve && ball.z > 0) {
    const angle = ball.curve * dt, vx = ball.vx;
    ball.vx = vx * Math.cos(angle) - ball.vy * Math.sin(angle);
    ball.vy = vx * Math.sin(angle) + ball.vy * Math.cos(angle);
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z = Math.max(0, ball.z + ball.vz * dt);
  ball.vz -= 420 * dt;
  if (ball.z === 0) {
    ball.vz = Math.abs(ball.vz) > 55 ? -ball.vz * .35 : 0;
    const drag = Math.exp(-.95 * dt);
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    ball.vx *= Math.exp(-.13 * dt);
    ball.vy *= Math.exp(-.13 * dt);
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * .05;
  ball.lock = Math.max(0, ball.lock - dt);
  if (ball.y < FIELD.top + 5 || ball.y > FIELD.bottom - 5) {
    ball.y = clamp(ball.y, FIELD.top + 5, FIELD.bottom - 5);
    ball.vy *= -.7;
  }
  if (ball.x < FIELD.left || ball.x > FIELD.right) {
    const mouth = ball.y > FIELD.goalTop + 5 && ball.y < FIELD.goalBottom - 5;
    if (mouth && ball.z < 42) return ball.x > FIELD.right ? 0 : 1;
    ball.x = clamp(ball.x, FIELD.left, FIELD.right);
    ball.vx *= -.7;
  }
  return -1;
}

export function strikeBall(ball, player, target, speed, lift) {
  let dx = target.x - player.x, dy = target.y - player.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  dx /= d; dy /= d;
  ball.x = player.x + dx * 20;
  ball.y = player.y + dy * 20;
  ball.z = 1;
  ball.vx = dx * speed;
  ball.vy = dy * speed;
  ball.vz = lift;
  ball.owner = -1;
  ball.lastTouch = player.team;
  ball.lastPlayer = player.id;
  ball.trail = [];
  ball.curve = 0;
  ball.lock = .18;
  player.cooldown = .32;
  player.faceX = dx; player.faceY = dy;
}
