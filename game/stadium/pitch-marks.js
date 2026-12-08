import { project } from './perspective.js';
import { polygon } from './geometry.js';

export function patch(c, left, top, right, bottom, fill, stroke = null, width = 1) {
  polygon(c, [project(left, top), project(right, top), project(right, bottom), project(left, bottom)], fill, stroke, width);
}

export function arc(c, x, y, radius, start = 0, end = Math.PI * 2) {
  c.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = start + (end - start) * i / 64, p = project(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y);
  }
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.stroke();
}
