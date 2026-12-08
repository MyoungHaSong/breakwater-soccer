import { polygon, segment } from '../stadium/geometry.js';

export function drawCrowd(c, match) {
  const celebration = match.freeze > 0;
  const danger = Math.abs(match.ball.x - 480) > 250 && match.ball.z > 3;
  function fan(x, y, i, scale = 1) {
    const wave = Math.sin(match.elapsed * (celebration ? 15 : 4) + i * 2.1);
    const lift = celebration ? (wave + 1) * 2.5 : danger ? Math.max(0, wave) * 1.5 : 0;
    const kit = i % 9 < 4 ? match.clubs[0].color : i % 9 < 7 ? match.clubs[1].color
      : i % 2 ? '#efd5a3' : '#bd9ed0';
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

export function drawRaisedScarvesAndFlashes(c, match) {
  const team = 1 - match.restartTeam;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 18; i++) {
    const x = 28 + i * 53, y = 176 + row * 55;
    const jump = Math.max(0, Math.sin(match.elapsed * 12 + i * 1.7)) * 9;
    const shirt = i % 4 ? match.clubs[team].color : '#f0d6a0';
    c.fillStyle = '#5d8d92'; c.fillRect(x - 21, y + 18, 43, 14);
    c.fillStyle = shirt; c.fillRect(x - 10, y - jump, 20, 28);
    c.fillStyle = i % 3 ? '#e2b88b' : '#a77654';
    c.beginPath(); c.arc(x, y - 11 - jump, 9, 0, Math.PI * 2); c.fill();
    segment(c, { x: x - 8, y: y + 5 - jump }, { x: x - 21, y: y - 28 - jump }, shirt, 7);
    segment(c, { x: x + 8, y: y + 5 - jump }, { x: x + 21, y: y - 28 - jump }, shirt, 7);
    c.fillStyle = shirt; c.fillRect(x - 23, y - 37 - jump, 46, 9);
    c.fillStyle = '#f4f2d2'; c.fillRect(x - 17, y - 37 - jump, 6, 9); c.fillRect(x + 11, y - 37 - jump, 6, 9);
    if ((i + row) % 5 === Math.floor(match.elapsed * 8) % 5) {
      c.fillStyle = '#fffbe3'; c.beginPath(); c.arc(x + 16, y - 11, 5, 0, Math.PI * 2); c.fill();
      segment(c, { x: x + 16, y: y - 25 }, { x: x + 16, y: y + 3 }, '#fffbe3', 2);
      segment(c, { x: x + 2, y: y - 11 }, { x: x + 30, y: y - 11 }, '#fffbe3', 2);
    }
  }
}
