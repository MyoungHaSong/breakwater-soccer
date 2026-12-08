import { FIELD } from '../sim/field.js';
import { clamp } from '../sim/math.js';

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
