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
  ball.carryPath = [];
  ball.shot = null;
  ball.curve = 0;
  ball.lock = .18;
  player.cooldown = .32;
  player.faceX = dx; player.faceY = dy;
}
