import { project } from './perspective.js';
import { polygon, segment } from './geometry.js';
import { patch, arc } from './pitch-marks.js';

export function drawStadium(c) {
  const sky = c.createLinearGradient(0, 75, 0, 165);
  sky.addColorStop(0, '#253948'); sky.addColorStop(.6, '#9c7773'); sky.addColorStop(1, '#e6b37d');
  c.fillStyle = sky; c.fillRect(0, 0, 960, 600);
  // The working harbour is drawn locally: crane, warehouse windows, lighthouse and tidal reflections.
  c.fillStyle = '#122d3b';
  for (let i = 0; i < 20; i++) {
    const h = 12 + i * 13 % 35; c.fillRect(i * 53, 130 - h, 37, h);
    c.fillStyle = '#edb679'; c.fillRect(i * 53 + 8, 134 - h, 3, 4); c.fillStyle = '#122d3b';
  }
  segment(c, { x: 750, y: 127 }, { x: 750, y: 85 }, '#17333e', 5);
  segment(c, { x: 704, y: 90 }, { x: 825, y: 90 }, '#17333e', 4);
  segment(c, { x: 750, y: 78 }, { x: 814, y: 90 }, '#17333e', 2);
  segment(c, { x: 808, y: 90 }, { x: 808, y: 117 }, '#17333e');
  c.fillStyle = '#cfb899'; c.fillRect(35, 91, 15, 45); c.fillStyle = '#e1b369'; c.fillRect(30, 83, 25, 9);
  const sea = c.createLinearGradient(0, 130, 0, 530);
  sea.addColorStop(0, '#193f4b'); sea.addColorStop(.5, '#0b2c3c'); sea.addColorStop(1, '#071b29');
  c.fillStyle = sea; c.fillRect(0, 137, 960, 463);
  for (let i = 0; i < 250; i++) {
    const x = i * 157 % 960, y = 140 + i * 67 % 380;
    segment(c, { x, y }, { x: x + 5 + i % 22, y }, i % 7 === 0 ? '#c39b6744' : '#639eaa22');
  }
  patch(c, 69, 151, 891, 500, '#061a25');
  patch(c, 70, 143, 890, 493, '#5a4d40', '#d2ae78', 2);
  for (let x = 70; x < 891; x += 13) segment(c, project(x, 143), project(x, 493), '#ad946232');
  patch(c, 89, 159, 871, 487, '#193e35');
  for (let i = 0; i < 12; i++) {
    const turf = c.createLinearGradient(0, 170, 0, 495);
    turf.addColorStop(0, i % 2 ? '#16753a' : '#39a34b');
    turf.addColorStop(.55, i % 2 ? '#238c43' : '#4db75b');
    turf.addColorStop(1, i % 2 ? '#145c32' : '#2c8644');
    patch(c, 100 + i * 760 / 12, 170, 100 + (i + 1) * 760 / 12, 480, turf);
  }
  // Directional mowing texture and local floodlight pools, cached once rather than per frame.
  for (let i = 0; i < 2400; i++) {
    const x = 101 + i * 179 % 758, y = 171 + i * 89 % 308;
    segment(c, project(x, y), project(x + 2, y + 1), i % 3 ? '#a5df8620' : '#092f3220');
  }
  for (const [x, y] of [[275, 250], [685, 250]]) {
    const pool = c.createRadialGradient(x, y, 10, x, y, 280);
    pool.addColorStop(0, '#fff3b826'); pool.addColorStop(.55, '#e6f8c211'); pool.addColorStop(1, '#e6f8c200');
    patch(c, 100, 170, 860, 480, pool);
  }
  const glow = c.createRadialGradient(480, 315, 135, 480, 315, 445);
  glow.addColorStop(0, '#001c2200'); glow.addColorStop(.65, '#001c220b'); glow.addColorStop(1, '#001c2270');
  patch(c, 100, 170, 860, 480, glow);
  patch(c, 100, 170, 860, 480, null, '#edf2d6dd', 2.3);
  segment(c, project(480, 170), project(480, 480), '#edf2d6ba', 2);
  arc(c, 480, 325, 57);
  for (const x of [184, 480, 776]) {
    const p = project(x, 325); c.beginPath(); c.ellipse(p.x, p.y, 3, 2.3, 0, 0, Math.PI * 2); c.fillStyle = '#eff6db'; c.fill();
  }
  for (const right of [false, true]) {
    patch(c, right ? 740 : 100, 231, right ? 860 : 220, 419, null, '#edf2d6ba', 2);
    patch(c, right ? 815 : 100, 274, right ? 860 : 145, 376, null, '#edf2d6ba', 2);
    arc(c, right ? 776 : 184, 325, 55, right ? Math.PI * .77 : -Math.PI * .23, right ? Math.PI * 1.23 : Math.PI * .23);
  }
  for (const [x, y, a] of [[100, 170, 0], [860, 170, Math.PI / 2], [860, 480, Math.PI], [100, 480, Math.PI * 1.5]]) {
    arc(c, x, y, 13, a, a + Math.PI / 2);
    const p = project(x, y), q = project(x, y, 19);
    segment(c, p, q, '#efe0b3', 2); polygon(c, [q, { x: q.x + 12, y: q.y + 2 }, { x: q.x, y: q.y + 8 }], '#f5c46e');
  }
  // Splayed floodlights leave the pitch and both goal mouths unobscured.
  for (const [x, y, target] of [[72, 126, 340], [888, 126, 620]]) {
    const beam = c.createLinearGradient(x, y, target, 460);
    beam.addColorStop(0, '#fff0c626'); beam.addColorStop(1, '#d6f3d000');
    polygon(c, [{ x: x - 10, y }, { x: x + 10, y }, { x: target + 200, y: 490 }, { x: target - 170, y: 490 }], beam);
    segment(c, { x, y: y + 2 }, { x: x + (x < 480 ? -22 : 22), y: 260 }, '#071d29', 7);
    c.fillStyle = '#20323a'; c.fillRect(x - 23, y - 10, 46, 11);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#fff5c7'; c.fillRect(x - 20 + i * 9, y - 8, 6, 5); }
  }
  c.fillStyle = '#071f2a'; c.fillRect(0, 510, 960, 90);
  segment(c, { x: 18, y: 510 }, { x: 942, y: 510 }, '#81b7ac66');
}
