import { C } from './palette.js';

export function text(c, value, x, y, size = 20, color = C.cream, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  c.textAlign = align; c.fillStyle = color; c.fillText(value, x, y);
}

export function line(c, a, b, color, width = 2) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
}

export function ellipse(c, x, y, rx, ry, fill, stroke = null, width = 2) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

export function badge(c, value, x, y, color = C.gold) {
  c.font = '700 20px Arial, Helvetica, sans-serif';
  const w = c.measureText(value).width + 18;
  c.fillStyle = '#06242bed'; c.beginPath(); c.roundRect(x - w / 2, y - 22, w, 28, 5); c.fill();
  text(c, value, x, y, 20, color, 'center');
}

export function arrow(c, a, b, color, width = 2) {
  line(c, a, b, color, width);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  line(c, b, { x: b.x - Math.cos(angle - .45) * 10, y: b.y - Math.sin(angle - .45) * 10 }, color, width);
  line(c, b, { x: b.x - Math.cos(angle + .45) * 10, y: b.y - Math.sin(angle + .45) * 10 }, color, width);
}
