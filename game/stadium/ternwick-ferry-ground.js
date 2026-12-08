import { project } from './perspective.js';
import { polygon, segment } from './geometry.js';
import { patch, arc } from './pitch-marks.js';

export function drawStadium(c) {
  const sky = c.createLinearGradient(0, 75, 0, 165);
  sky.addColorStop(0, '#76c5ec'); sky.addColorStop(.6, '#b8e3f2'); sky.addColorStop(1, '#e8f1db');
  c.fillStyle = sky; c.fillRect(0, 0, 960, 600);
  // The working harbour is drawn locally: crane, warehouse windows, lighthouse and tidal reflections.
  c.fillStyle = '#748c8f';
  for (let i = 0; i < 20; i++) {
    const h = 12 + i * 13 % 35; c.fillRect(i * 53, 130 - h, 37, h);
    c.fillStyle = '#f8e8b2'; c.fillRect(i * 53 + 8, 134 - h, 3, 4); c.fillStyle = '#748c8f';
  }
  segment(c, { x: 750, y: 127 }, { x: 750, y: 85 }, '#17333e', 5);
  segment(c, { x: 704, y: 90 }, { x: 825, y: 90 }, '#17333e', 4);
  segment(c, { x: 750, y: 78 }, { x: 814, y: 90 }, '#17333e', 2);
  segment(c, { x: 808, y: 90 }, { x: 808, y: 117 }, '#17333e');
  c.fillStyle = '#cfb899'; c.fillRect(35, 91, 15, 45); c.fillStyle = '#e1b369'; c.fillRect(30, 83, 25, 9);
  const sea = c.createLinearGradient(0, 130, 0, 530);
  sea.addColorStop(0, '#75c3cd'); sea.addColorStop(.5, '#4ca7b4'); sea.addColorStop(1, '#276f87');
  c.fillStyle = sea; c.fillRect(0, 137, 960, 463);
  for (let i = 0; i < 250; i++) {
    const x = i * 157 % 960, y = 140 + i * 67 % 380;
    segment(c, { x, y }, { x: x + 5 + i % 22, y }, i % 7 === 0 ? '#fff3c977' : '#ceeff344');
  }
  patch(c, 69, 151, 891, 500, '#276663');
  patch(c, 70, 143, 890, 493, '#ccb37f', '#fff0c5', 2);
  for (let x = 70; x < 891; x += 13) segment(c, project(x, 143), project(x, 493), '#89734c55');
  patch(c, 89, 159, 871, 487, '#2e7c37');
  for (let i = 0; i < 12; i++) {
    const turf = c.createLinearGradient(0, 170, 0, 495);
    turf.addColorStop(0, i % 2 ? '#319641' : '#65bb4b');
    turf.addColorStop(.55, i % 2 ? '#3ca94a' : '#79c85a');
    turf.addColorStop(1, i % 2 ? '#2c873b' : '#54aa45');
    patch(c, 100 + i * 760 / 12, 170, 100 + (i + 1) * 760 / 12, 480, turf);
  }
  // Sunlit mowing grain and warm daylight are cached once rather than per frame.
  for (let i = 0; i < 2400; i++) {
    const x = 101 + i * 179 % 758, y = 171 + i * 89 % 308;
    segment(c, project(x, y), project(x + 2, y + 1), i % 3 ? '#a5df8620' : '#092f3220');
  }
  const sunlight = c.createRadialGradient(190, 155, 20, 190, 155, 820);
  sunlight.addColorStop(0, '#fff9c838'); sunlight.addColorStop(.6, '#fff9c80a'); sunlight.addColorStop(1, '#fff9c800');
  patch(c, 100, 170, 860, 480, sunlight);
  const glow = c.createRadialGradient(480, 315, 135, 480, 315, 445);
  glow.addColorStop(0, '#0f382000'); glow.addColorStop(.65, '#0f382005'); glow.addColorStop(1, '#0f38202b');
  patch(c, 100, 170, 860, 480, glow);
  patch(c, 100, 170, 860, 480, null, '#ffffff', 2.8);
  segment(c, project(480, 170), project(480, 480), '#ffffff', 2.5);
  arc(c, 480, 325, 57);
  for (const x of [184, 480, 776]) {
    const p = project(x, 325); c.beginPath(); c.ellipse(p.x, p.y, 3, 2.3, 0, 0, Math.PI * 2); c.fillStyle = '#eff6db'; c.fill();
  }
  for (const right of [false, true]) {
    patch(c, right ? 740 : 100, 231, right ? 860 : 220, 419, null, '#ffffff', 2.5);
    patch(c, right ? 815 : 100, 274, right ? 860 : 145, 376, null, '#ffffff', 2.5);
    arc(c, right ? 776 : 184, 325, 55, right ? Math.PI * .77 : -Math.PI * .23, right ? Math.PI * 1.23 : Math.PI * .23);
  }
  for (const [x, y, a] of [[100, 170, 0], [860, 170, Math.PI / 2], [860, 480, Math.PI], [100, 480, Math.PI * 1.5]]) {
    arc(c, x, y, 13, a, a + Math.PI / 2);
    const p = project(x, y), q = project(x, y, 19);
    segment(c, p, q, '#efe0b3', 2); polygon(c, [q, { x: q.x + 12, y: q.y + 2 }, { x: q.x, y: q.y + 8 }], '#f5c46e');
  }
  // The ferry ground's lamps are off for the daytime cup.
  for (const [x, y] of [[72, 126], [888, 126]]) {
    segment(c, { x, y: y + 2 }, { x: x + (x < 480 ? -22 : 22), y: 260 }, '#45656b', 7);
    c.fillStyle = '#5d797c'; c.fillRect(x - 23, y - 10, 46, 11);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#dbe4dd'; c.fillRect(x - 20 + i * 9, y - 8, 6, 5); }
  }
  c.fillStyle = '#071f2a'; c.fillRect(0, 510, 960, 90);
  segment(c, { x: 18, y: 510 }, { x: 942, y: 510 }, '#81b7ac66');
}
