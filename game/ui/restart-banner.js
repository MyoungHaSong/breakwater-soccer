import { text } from './drawing.js';
import { project } from '../stadium/perspective.js';

export function drawRestart(c, match) {
  const r = match.restart;
  if (!r) return;
  const p = project(r.x, r.y);
  c.strokeStyle = '#ffe08c'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(p.x, p.y, 25, 10, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#071e2bf5'; c.fillRect(220, 120, 520, 40);
  text(c, `${r.kind} · ${match.clubs[r.team].name}`, 480, 148, 26, '#ffe08c', 'center');
}
