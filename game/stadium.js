import { FIELD } from './physics.js';

// The simulation stays in pitch coordinates. Rendering and mouse input share this inverse pair.
export function project(x, y, z = 0) {
  const depth = (y - FIELD.top) / (FIELD.bottom - FIELD.top);
  const scale = .92 + .18 * depth;
  return { x: 480 + (x - 480) * scale, y: 168 + depth * 322 - z * scale, scale };
}

export function unproject(x, y) {
  const depth = (y - 168) / 322;
  return { x: 480 + (x - 480) / (.92 + .18 * depth), y: FIELD.top + depth * (FIELD.bottom - FIELD.top) };
}

function polygon(c, points, fill, stroke = null, width = 1) {
  c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function segment(c, a, b, color, width = 1) {
  c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

function patch(c, left, top, right, bottom, fill, stroke = null, width = 1) {
  polygon(c, [project(left, top), project(right, top), project(right, bottom), project(left, bottom)], fill, stroke, width);
}

function arc(c, x, y, radius, start = 0, end = Math.PI * 2) {
  c.beginPath();
  for (let i = 0; i <= 64; i++) {
    const a = start + (end - start) * i / 64, p = project(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y);
  }
  c.strokeStyle = '#ebf5d8ba'; c.lineWidth = 2; c.stroke();
}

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
  for (let i = 0; i < 12; i++) patch(c, 100 + i * 760 / 12, 170, 100 + (i + 1) * 760 / 12, 480, i % 2 ? '#25785a' : '#2e8762');
  // Directional mowing texture and local floodlight pools, cached once rather than per frame.
  for (let i = 0; i < 2400; i++) {
    const x = 101 + i * 179 % 758, y = 171 + i * 89 % 308;
    segment(c, project(x, y), project(x + 2, y + 1), i % 3 ? '#a5df8620' : '#092f3220');
  }
  const glow = c.createRadialGradient(480, 280, 40, 480, 300, 430);
  glow.addColorStop(0, '#d7f7ab1c'); glow.addColorStop(1, '#001b233d');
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

export function drawCrowd(c, match) {
  const celebration = match.freeze > 0;
  const danger = Math.abs(match.ball.x - 480) > 250 && match.ball.z > 3;
  function fan(x, y, i, scale = 1) {
    const wave = Math.sin(match.elapsed * (celebration ? 15 : 4) + i * 2.1);
    const lift = celebration ? (wave + 1) * 2.5 : danger ? Math.max(0, wave) * 1.5 : 0;
    const kit = i % 7 < 4 ? match.clubs[0].color : i % 7 < 6 ? match.clubs[1].color : '#e6d0a0';
    c.fillStyle = '#061e28'; c.fillRect(x - 3 * scale, y + 5, 7 * scale, 3);
    c.fillStyle = kit; c.fillRect(x - 2.5 * scale, y - lift, 5 * scale, 7 * scale);
    c.fillStyle = i % 3 ? '#e2b88b' : '#a77654'; c.beginPath(); c.arc(x, y - 2 - lift, 2.3 * scale, 0, Math.PI * 2); c.fill();
    if (celebration || (danger && i % 3 === 0)) {
      segment(c, { x: x - 2, y: y + 1 - lift }, { x: x - 6 * scale, y: y - 5 - lift }, kit, 2);
      segment(c, { x: x + 2, y: y + 1 - lift }, { x: x + 6 * scale, y: y - 5 - lift }, kit, 2);
    }
  }
  for (let row = 0; row < 3; row++) {
    c.fillStyle = '#091f2d'; c.fillRect(100 - row * 3, 127 + row * 11, 760 + row * 6, 9);
    for (let i = 0; i < 77; i++) fan(108 + i * 9.8, 127 + row * 11, i + row * 37, .85);
  }
  for (let i = 0; i < 27; i++) {
    const y = 183 + i * 11;
    if (y > 265 && y < 382) continue;
    fan(100 - (y - 170) * .21, y, i + 40, .9);
    fan(860 + (y - 170) * .21, y, i + 61, .9);
  }
  segment(c, { x: 97, y: 159 }, { x: 863, y: 159 }, '#c5ac76', 2);
  // Pennants flutter in normal play and visibly whip when the crowd celebrates.
  for (let i = 0; i < 12; i++) {
    const x = 137 + i * 62, y = 120;
    const flutter = Math.sin(match.elapsed * 5 + i) * 3;
    polygon(c, [{ x, y }, { x: x + 24, y }, { x: x + 12 + flutter, y: y + 10 }], match.clubs[i % 2].color);
  }
}

export function drawGoals(c, match) {
  for (const right of [false, true]) {
    const x = right ? 860 : 100, back = right ? 889 : 71;
    const bulge = match.freeze > 0 && match.restartTeam === (right ? 1 : 0) ? Math.sin(match.freeze * 24) * 3 : 0;
    const a = project(x, 276), b = project(x, 374), at = project(x, 276, 35), bt = project(x, 374, 35);
    const ba = project(back + bulge, 276), bb = project(back + bulge, 374), bat = project(back + bulge, 276, 27), bbt = project(back + bulge, 374, 27);
    polygon(c, [a, b, bb, ba], '#071c2844');
    polygon(c, [ba, bb, bbt, bat], '#e4ead921', '#a3b8a9', 1);
    polygon(c, [at, bt, bbt, bat], '#d4e7c927');
    for (let y = 276; y <= 374; y += 8) {
      segment(c, project(back + bulge, y), project(back + bulge, y, 27), '#d4e5d171');
      segment(c, project(x, y, 35), project(back + bulge, y, 27), '#e0edd685');
    }
    for (let z = 0; z <= 27; z += 6) segment(c, project(back + bulge, 276, z), project(back + bulge, 374, z), '#d4e5d171');
    for (const y of [276, 374]) {
      polygon(c, [project(x, y), project(back + bulge, y), project(back + bulge, y, 27), project(x, y, 35)], '#dfebdc18', '#d6e8d081');
      for (let z = 7; z < 35; z += 7) segment(c, project(x, y, z), project(back + bulge, y, z * .77), '#d6e8d055');
    }
    segment(c, a, at, '#ffedb8', 4); segment(c, b, bt, '#ffedb8', 4); segment(c, at, bt, '#fff6da', 4);
  }
}
