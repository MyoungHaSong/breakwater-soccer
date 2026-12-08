import { polygon, segment } from '../stadium/geometry.js';

export function drawCrowd(c, match) {
  const celebration = match.freeze > 0;
  const danger = Math.abs(match.ball.x - 480) > 250 && match.ball.z > 3;
  const jackets = ['#e6c46e', '#ba765d', '#6199bd', '#a09d71'];
  function fan(x, y, i, scale = 1) {
    const wave = Math.sin(match.elapsed * (celebration ? 15 : 4) + i * 2.1);
    const lift = celebration ? (wave + 1) * 2.5 : danger ? Math.max(0, wave) * 1.5 : 0;
    const kit = i % 11 < 5 ? match.clubs[0].color : i % 11 < 8 ? match.clubs[1].color
      : jackets[i % jackets.length];
    c.fillStyle = '#061e28'; c.fillRect(x - 3 * scale, y + 5, 7 * scale, 3);
    c.fillStyle = kit; c.fillRect(x - 2.5 * scale, y - lift, 5 * scale, 7 * scale);
    c.fillStyle = '#fff4c944'; c.fillRect(x - 2.5 * scale, y - lift, 2 * scale, 5 * scale);
    c.fillStyle = i % 3 ? '#e2b88b' : '#a77654'; c.beginPath(); c.arc(x, y - 2 - lift, 2.3 * scale, 0, Math.PI * 2); c.fill();
    if (celebration || (danger && i % 3 === 0)) {
      segment(c, { x: x - 2, y: y + 1 - lift }, { x: x - 6 * scale, y: y - 5 - lift }, kit, 2);
      segment(c, { x: x + 2, y: y + 1 - lift }, { x: x + 6 * scale, y: y - 5 - lift }, kit, 2);
    }
  }
  for (let row = 0; row < 3; row++) {
    const stand = c.createLinearGradient(0, 127 + row * 11, 0, 138 + row * 11);
    stand.addColorStop(0, '#e8dfba'); stand.addColorStop(.3, '#91b2ac'); stand.addColorStop(1, '#416f79');
    c.fillStyle = stand; c.fillRect(100 - row * 3, 127 + row * 11, 760 + row * 6, 11);
    for (let i = 0; i < 95; i++) fan(108 + i * 7.9, 127 + row * 11, i + row * 43, .85);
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

export function drawRaisedScarvesAndFlashes(c, match) {
  const team = 1 - match.restartTeam;
  const coats = [match.clubs[team].color, '#e7bd66', '#cb7e60', '#69a6bc', '#96ad78', '#c7a1bd'];
  const skin = ['#e2b88b', '#a77654', '#d49c74', '#805844', '#efd1a5'];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 22; i++) {
    c.save(); c.translate(18 + i * 44, 160 + row * 42); c.scale(.78, .78);
    const jump = Math.max(0, Math.sin(match.elapsed * 12 + i * 1.7 + row)) * 9;
    const shirt = (i + row) % 3 ? match.clubs[team].color : coats[(Math.floor((i + row) / 3) + row) % coats.length];
    c.fillStyle = '#234f60'; c.fillRect(-21, 18, 43, 14);
    c.fillStyle = '#15384a'; c.fillRect(-8, 18 - jump, 16, 12);
    c.fillStyle = shirt; c.beginPath(); c.roundRect(-10, -jump, 20, 23, 4); c.fill();
    c.fillStyle = '#fff0bf55'; c.fillRect(-8, 2 - jump, 3, 15);
    c.fillStyle = skin[(i + row * 2) % skin.length];
    c.beginPath(); c.arc(0, -11 - jump, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#263e43'; c.beginPath(); c.arc(0, -14 - jump, 8, Math.PI, Math.PI * 2); c.fill();
    segment(c, { x: -8, y: 5 - jump }, { x: -21, y: -28 - jump }, shirt, 7);
    segment(c, { x: 8, y: 5 - jump }, { x: 21, y: -28 - jump }, shirt, 7);
    c.fillStyle = match.clubs[team].color; c.fillRect(-23, -37 - jump, 46, 9);
    c.fillStyle = '#f4f2d2'; c.fillRect(-17, -37 - jump, 6, 9); c.fillRect(11, -37 - jump, 6, 9);
    if ((i + row) % 5 === Math.floor(match.elapsed * 8) % 5) {
      c.fillStyle = '#fffbe3'; c.beginPath(); c.arc(16, -11, 5, 0, Math.PI * 2); c.fill();
      segment(c, { x: 16, y: -25 }, { x: 16, y: 3 }, '#fffbe3', 2);
      segment(c, { x: 2, y: -11 }, { x: 30, y: -11 }, '#fffbe3', 2);
    }
    c.restore();
  }
}
