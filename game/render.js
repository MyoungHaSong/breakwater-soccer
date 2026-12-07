import { FIELD, clamp } from './physics.js';

const C = { ink: '#092631', cream: '#fff2d1', aqua: '#79efd0', coral: '#ff9c74', line: '#d5ecca' };
export const MIN_TEXT_PX = 20;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const pitchArt = document.createElement('canvas');
  pitchArt.width = 960; pitchArt.height = 600;
  const art = pitchArt.getContext('2d');
  drawHarbour(art);
  return match => {
    ctx.clearRect(0, 0, 960, 600);
    ctx.drawImage(pitchArt, 0, 0);
    drawCrowd(ctx, match);
    drawGoal(ctx, false); drawGoal(ctx, true);
    drawPassingLane(ctx, match);
    for (const p of [...match.players].sort((a, b) => a.y - b.y)) drawPlayer(ctx, p, match);
    drawBall(ctx, match.ball, match);
    for (const e of match.effects) {
      ctx.globalAlpha = clamp(e.life, 0, 1);
      ctx.fillStyle = e.team === 0 ? C.aqua : C.coral;
      ctx.fillRect(e.x, e.y, 5, 3);
    }
    ctx.globalAlpha = 1;
    drawScoreboard(ctx, match);
    drawControls(ctx, match);
    if (match.freeze > 0) {
      ctx.save();
      ctx.fillStyle = '#092631dd';
      ctx.fillRect(225, 256, 510, 125);
      text(ctx, 'GOAL!', 480, 324, 64, C.cream, 'center', 900);
      text(ctx, match.restartTeam === 1 ? 'BREAKERS SCORE' : 'CINDERS SCORE', 480, 365, 40, match.restartTeam === 1 ? C.aqua : C.coral, 'center');
      ctx.restore();
    }
  };
}

function text(ctx, value, x, y, size = 20, color = C.cream, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(value, x, y);
}

function line(ctx, x1, y1, x2, y2, color, width = 2) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke = null, width = 2) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawHarbour(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#142a40'); sky.addColorStop(.6, '#735b64'); sky.addColorStop(1, '#e8ae82');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 600);
  circle(ctx, 801, 95, 31, '#eab582');
  ctx.fillStyle = '#173b4c'; ctx.fillRect(0, 108, 960, 410);
  for (let i = 0; i < 68; i++) {
    const x = (i * 137) % 960, y = 112 + (i * 47) % 402;
    line(ctx, x, y, x + 12 + i % 27, y, '#47778155', 2);
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 47 - 10, h = 16 + (i * 17) % 35;
    ctx.fillStyle = '#183240'; ctx.fillRect(x, 112 - h, 30, h);
    ctx.fillStyle = '#f1ca8a88'; ctx.fillRect(x + 7, 95 - h, 4, 6);
  }
  // Lighthouse, mooring ropes and a raised timber island establish a harbour, not a generic stadium.
  ctx.fillStyle = '#d8cbb0'; ctx.fillRect(33, 55, 16, 65);
  ctx.fillStyle = '#0b303e'; ctx.fillRect(30, 61, 22, 9); ctx.fillRect(36, 40, 10, 13);
  circle(ctx, 41, 54, 4, '#ffe6a4');
  line(ctx, 42, 120, 78, 155, '#c2aa7f', 3);
  line(ctx, 916, 118, 882, 157, '#c2aa7f', 3);
  ctx.fillStyle = '#061d27'; ctx.fillRect(71, 155, 818, 359);
  ctx.fillStyle = '#836c54'; ctx.fillRect(78, 144, 804, 359);
  for (let x = 78; x < 882; x += 14) line(ctx, x, 144, x, 503, '#5b5143', 1);
  ctx.fillStyle = '#103c38'; ctx.fillRect(91, 161, 778, 329);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#2b715b' : '#306f56';
    ctx.fillRect(100 + i * 76, 170, 76, 310);
  }
  // Turf flecks are deterministic artwork, not a texture fetched over the network.
  for (let i = 0; i < 950; i++) {
    ctx.fillStyle = i % 2 ? '#96c59a16' : '#082c2815';
    ctx.fillRect(102 + (i * 131) % 754, 172 + (i * 73) % 305, 2, 1);
  }
  ctx.strokeStyle = '#e4eac5cc'; ctx.lineWidth = 2;
  ctx.strokeRect(100, 170, 760, 310);
  line(ctx, 480, 170, 480, 480, '#e4eac5cc', 2);
  circle(ctx, 480, 325, 54, null, '#e4eac5cc'); circle(ctx, 480, 325, 3, '#e4eac5');
  for (const right of [false, true]) {
    const x = right ? 740 : 100;
    ctx.strokeRect(x, 231, 120, 188);
    ctx.strokeRect(right ? 815 : 100, 274, 45, 102);
    circle(ctx, right ? 776 : 184, 325, 3, '#e4eac5');
    ctx.beginPath();
    ctx.arc(right ? 776 : 184, 325, 55, right ? Math.PI * .77 : -Math.PI * .23, right ? Math.PI * 1.23 : Math.PI * .23);
    ctx.stroke();
  }
  for (const [x, y] of [[100, 170], [860, 170], [100, 480], [860, 480]]) {
    line(ctx, x, y, x, y - 14, '#f3d6ac', 2);
    ctx.fillStyle = '#f4c785'; ctx.fillRect(x, y - 14, 9, 6);
  }
  for (const x of [83, 877]) {
    for (const y of [177, 472]) {
      line(ctx, x, y, x - 11, y - 54, '#173946', 5);
      ctx.fillStyle = '#fff6cb'; ctx.fillRect(x - 24, y - 58, 25, 7);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 90);
      glow.addColorStop(0, '#fff2aa16'); glow.addColorStop(1, '#fff2aa00');
      ctx.fillStyle = glow; ctx.fillRect(x - 90, y - 90, 180, 180);
    }
  }
  ctx.fillStyle = '#091f29'; ctx.fillRect(0, 510, 960, 90);
  line(ctx, 20, 510, 940, 510, '#b7d2bc55');
}

function drawCrowd(ctx, match) {
  const excited = match.freeze > 0;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 60; i++) {
      const x = 108 + i * 12.5, y = 132 + row * 12;
      const leap = excited ? Math.sin(match.elapsed * 16 + i * 1.8) * 3 : 0;
      const shirt = i % 5 < 3 ? '#72baa6' : '#dd916c';
      ctx.fillStyle = shirt; ctx.fillRect(x - 3, y - leap, 6, 7);
      circle(ctx, x, y - 3 - leap, 2.5, i % 3 ? '#d4ad84' : '#9e7758');
      if (excited) {
        line(ctx, x - 2, y + 1 - leap, x - 6, y - 5 - leap, shirt, 2);
        line(ctx, x + 2, y + 1 - leap, x + 6, y - 5 - leap, shirt, 2);
      }
    }
  }
  line(ctx, 96, 151, 865, 151, '#e1c995', 2);
}

function drawGoal(ctx, right) {
  const x = right ? 860 : 66;
  ctx.fillStyle = '#e9e2bc19'; ctx.fillRect(x, 276, 34, 98);
  for (let yy = 276; yy <= 374; yy += 7) line(ctx, x, yy, x + 34, yy - 6, '#eee7be55', 1);
  for (let xx = x; xx <= x + 34; xx += 7) line(ctx, xx, 270, xx, 374, '#eee7be55', 1);
  line(ctx, right ? 894 : 66, 270, right ? 894 : 66, 374, '#9fae9e', 3);
  line(ctx, right ? 860 : 100, 276, right ? 860 : 100, 374, '#fff3d1', 4);
  line(ctx, x, 270, x + 34, 276, '#fff3d1', 3);
  line(ctx, x, 368, x + 34, 374, '#fff3d1', 3);
}

function drawPassingLane(ctx, match) {
  const owner = match.players[match.ball.owner];
  if (!owner || owner.team !== 0 || match.mode !== 'playing' || match.freeze > 0) return;
  const candidates = match.players.filter(p => p.team === 0 && !p.keeper && p.id !== owner.id && p.x >= owner.x - 40);
  ctx.save(); ctx.setLineDash([4, 8]);
  for (const p of candidates) {
    line(ctx, owner.x, owner.y + 4, p.x, p.y + 4, '#c5f4ce40', 2);
    circle(ctx, p.x, p.y + 5, 18, null, '#ceeed760', 1.5);
  }
  ctx.restore();
}

function drawPlayer(ctx, p, match) {
  const selected = p.id === match.active;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = '#06242370'; ctx.beginPath(); ctx.ellipse(7, 9, 16, 7, -.2, 0, Math.PI * 2); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe1a0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 4, 19, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe1a0'; ctx.beginPath(); ctx.moveTo(-5, -42); ctx.lineTo(5, -42); ctx.lineTo(0, -35); ctx.fill();
  }
  const stride = Math.sin(p.stride) * (Math.hypot(p.vx, p.vy) > 1 ? 4 : 0);
  const dive = p.keeper && p.dive > 0;
  if (dive) ctx.rotate(clamp(p.vy / 100, -1, 1) * .65);
  line(ctx, -4, -1, -5 + stride, 7, '#e8e8d1', 4);
  line(ctx, 4, -1, 5 - stride, 7, '#e8e8d1', 4);
  line(ctx, -6 + stride, 8, -1 + stride, 8, '#09252a', 3);
  line(ctx, 4 - stride, 8, 9 - stride, 8, '#09252a', 3);
  const shirt = p.keeper ? '#eed38a' : p.team === 0 ? '#83e0c1' : '#f59670';
  ctx.fillStyle = '#102d36'; ctx.fillRect(-8, -8, 16, 8);
  ctx.fillStyle = shirt; ctx.beginPath(); ctx.roundRect(-10, -25, 20, 19, 4); ctx.fill();
  ctx.fillStyle = p.team === 0 ? '#174b47' : '#762e35'; ctx.fillRect(-3, -24, 6, 17);
  line(ctx, -9, -21, dive ? -23 : -13, dive ? -18 : -10, shirt, 6);
  line(ctx, 9, -21, dive ? 23 : 13, dive ? -18 : -10, shirt, 6);
  circle(ctx, 0, -29, 6.5, p.slot % 2 ? '#ba815d' : '#e1ad7c');
  ctx.fillStyle = '#21323a'; ctx.beginPath(); ctx.arc(0, -31, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (selected && match.mode === 'playing' && match.freeze <= 0) {
    ctx.fillStyle = '#082732eb'; ctx.fillRect(p.x - 26, p.y + 15, 52, 25);
    text(ctx, 'YOU', p.x, p.y + 35, 20, '#ffe1a0', 'center');
  }
}

function drawBall(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 100) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i]; ctx.globalAlpha = i / ball.trail.length * .22;
      circle(ctx, t.x, t.y - t.z, 5, '#fff5c9');
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#041c2777'; ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 5, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, ball.x, ball.y - ball.z - 3, 7.5, '#fffbe2', '#153b3c', 1.5);
  ctx.save(); ctx.translate(ball.x, ball.y - ball.z - 3); ctx.rotate(ball.spin);
  ctx.fillStyle = '#153b3c'; ctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; i ? ctx.lineTo(Math.cos(a) * 3, Math.sin(a) * 3) : ctx.moveTo(3, 0); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function drawScoreboard(ctx, match) {
  if (match.freeze > 0 || match.mode === 'ended') {
    ctx.fillStyle = '#071e2bef'; ctx.fillRect(0, 0, 960, 118);
    text(ctx, 'BREAKERS', 30, 54, 40, C.aqua);
    text(ctx, `${match.score[0]} : ${match.score[1]}`, 480, 57, 48, C.cream, 'center', 900);
    text(ctx, 'CINDERS', 930, 54, 40, C.coral, 'right');
    const t = Math.ceil(match.time);
    const clock = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    text(ctx, match.mode === 'ended' ? 'FULL TIME' : clock, 480, 105, 40, C.cream, 'center');
    return;
  }
  ctx.fillStyle = '#071e2bef'; ctx.fillRect(0, 0, 960, 78);
  text(ctx, 'BREAKWATER', 22, 32, 28, C.cream, 'left', 900);
  text(ctx, 'HARBOUR NIGHT LEAGUE', 22, 59, 20, '#a9c8c4');
  ctx.fillStyle = '#153e46'; ctx.fillRect(333, 12, 405, 54);
  ctx.fillStyle = C.aqua; ctx.fillRect(333, 12, 5, 54);
  ctx.fillStyle = C.coral; ctx.fillRect(733, 12, 5, 54);
  text(ctx, 'BREAKERS', 351, 45, 22, C.aqua);
  text(ctx, `${match.score[0]}  :  ${match.score[1]}`, 536, 49, 36, C.cream, 'center', 900);
  text(ctx, 'CINDERS', 720, 45, 22, C.coral, 'right');
  const remaining = Math.ceil(match.time);
  const clock = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
  ctx.fillStyle = '#092631f0'; ctx.fillRect(376, 80, 208, 37);
  text(ctx, match.mode === 'ended' ? 'FULL TIME' : clock, 480, 107, 28, match.time < 15 ? '#ffbd8d' : C.cream, 'center', 900);
  if (match.mode === 'playing') {
    ctx.fillStyle = '#092631e8'; ctx.fillRect(16, 83, 345, 33);
    text(ctx, 'TURQUOISE  →  ATTACK RIGHT', 28, 106, 20, C.aqua);
    ctx.fillStyle = '#092631e8'; ctx.fillRect(598, 83, 346, 33);
    text(ctx, '5 A SIDE · MOST GOALS WINS', 771, 106, 20, C.cream, 'center');
  }
}

function drawControls(ctx, match) {
  if (match.freeze > 0 || match.mode === 'ended') {
    const status = match.mode === 'ended' ? 'BREAKWATER · HARBOUR NIGHT LEAGUE' : `NEXT KICKOFF · ${match.restartTeam === 0 ? 'BREAKERS' : 'CINDERS'} BALL`;
    text(ctx, status, 480, 566, 40, C.cream, 'center');
    return;
  }
  const p = match.players[match.active];
  ctx.fillStyle = '#163e44'; ctx.fillRect(20, 523, 170, 16);
  ctx.fillStyle = p.stamina < .25 ? C.coral : C.aqua; ctx.fillRect(20, 523, 170 * p.stamina, 16);
  text(ctx, 'STAMINA', 20, 562, 20, '#c5ded0');
  if (match.charge > 0) {
    ctx.fillStyle = '#254b4c'; ctx.fillRect(215, 520, 180, 23);
    ctx.fillStyle = '#f2c77e'; ctx.fillRect(215, 520, 180 * match.charge, 23);
    text(ctx, 'RELEASE K / CLICK TO SHOOT', 416, 539, 20, '#ffe1a0');
  } else {
    const status = match.mode === 'ended' ? 'FULL TIME · ONE MORE MATCH WITH THE TIDE?' : match.mode === 'menu' ? 'PASS. MOVE. MAKE THE HARBOUR ROAR.' : match.messageTime > 0 ? match.message : 'BUILD A MOVE · PASS TO PULL DEFENDERS WIDE';
    text(ctx, status, 215, 539, 20, C.cream);
  }
  text(ctx, 'WASD / ARROWS  MOVE      J  PASS      HOLD K  SHOOT', 215, 566, 20, '#dce9dc');
  text(ctx, 'SPACE  SPRINT       L  PRESS / SWITCH       P  PAUSE       MOUSE  AIM + SHOOT', 20, 591, 20, '#a9c9c7');
}
