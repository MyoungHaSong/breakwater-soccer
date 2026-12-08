import { line, ellipse } from '../ui/drawing.js';
import { project } from '../stadium/perspective.js';

export function drawBall(c, ball, projection = project) {
  const ground = projection(ball.x, ball.y), air = projection(ball.x, ball.y, ball.z + 5);
  ellipse(c, ground.x + 3, ground.y + 4, 8 + ball.z * .06, 4, '#0323268c');
  const r = 9.2 * air.scale;
  const shine = c.createRadialGradient(air.x - 2, air.y - 3, 0, air.x, air.y, r);
  shine.addColorStop(0, '#ffffff'); shine.addColorStop(.65, '#f3f3d9'); shine.addColorStop(1, '#b5c9bf');
  ellipse(c, air.x, air.y, r, r, shine, '#102b33', 2.2);
  ellipse(c, air.x - r * .35, air.y - r * .4, r * .28, r * .2, '#ffffff');
  c.save(); c.translate(air.x, air.y); c.rotate(ball.spin);
  c.fillStyle = '#173a42'; c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4; i ? c.lineTo(Math.cos(a) * 3.3, Math.sin(a) * 3.3) : c.moveTo(3.3, 0);
  }
  c.closePath(); c.fill();
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4;
    line(c, { x: Math.cos(a) * 3.3, y: Math.sin(a) * 3.3 }, { x: Math.cos(a) * r, y: Math.sin(a) * r }, '#173a4288', 1);
  }
  c.restore();
}
