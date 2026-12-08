import { FIELD } from './field.js';
import { clamp } from './math.js';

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
