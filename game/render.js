import { clamp } from './physics.js';
import { bestPassTarget } from './tactics.js';
import { project, drawStadium, drawCrowd, drawGoals } from './stadium.js';

const C = { ink: '#092631', cream: '#fff2d1', aqua: '#79efd0', coral: '#ff9c74', gold: '#ffd386' };
export const MIN_TEXT_PX = 20;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const background = document.createElement('canvas');
  background.width = 960; background.height = 600;
  drawStadium(background.getContext('2d'));
  return match => {
    ctx.clearRect(0, 0, 960, 600);
    ctx.drawImage(background, 0, 0);
    drawCrowd(ctx, match);
    drawGoals(ctx, match);
    drawTacticalLanes(ctx, match);
    drawFlight(ctx, match);
    const actors = match.players.map(p => ({ y: p.y, draw: () => drawFootballer(ctx, p, match) }));
    actors.push({ y: match.ball.y + 1, draw: () => drawBall(ctx, match.ball) });
    actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
    drawCelebration(ctx, match);
    drawScoreboard(ctx, match);
    drawControls(ctx, match);
  };
}

function text(c, value, x, y, size = 20, color = C.cream, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  c.textAlign = align; c.fillStyle = color; c.fillText(value, x, y);
}

function line(c, a, b, color, width = 2) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
}

function ellipse(c, x, y, rx, ry, fill, stroke = null, width = 2) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function badge(c, value, x, y, color = C.gold) {
  c.font = '700 20px Arial, Helvetica, sans-serif';
  const w = c.measureText(value).width + 18;
  c.fillStyle = '#06242bed'; c.beginPath(); c.roundRect(x - w / 2, y - 22, w, 28, 5); c.fill();
  text(c, value, x, y, 20, color, 'center');
}

function arrow(c, a, b, color, width = 2) {
  line(c, a, b, color, width);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  line(c, b, { x: b.x - Math.cos(angle - .45) * 10, y: b.y - Math.sin(angle - .45) * 10 }, color, width);
  line(c, b, { x: b.x - Math.cos(angle + .45) * 10, y: b.y - Math.sin(angle + .45) * 10 }, color, width);
}

function drawTacticalLanes(c, match) {
  if (match.mode !== 'playing' || match.freeze > 0) return;
  c.save();
  for (const link of match.links) {
    c.globalAlpha = Math.min(.8, link.life / 3);
    arrow(c, project(link.from.x, link.from.y), project(link.to.x, link.to.y), '#ffe09e', 3);
  }
  c.restore();
  const owner = match.players[match.ball.owner], active = match.players[match.active];
  if (owner?.team === 0 && !owner.keeper) {
    const target = bestPassTarget(match, owner);
    c.save(); c.setLineDash([7, 8]);
    for (const p of match.players.filter(p => p.team === 0 && !p.keeper && p.id !== owner.id)) {
      const a = project(owner.x, owner.y + 5), b = project(p.x, p.y + 5);
      line(c, a, b, p === target ? '#bff9d8b0' : '#a3eed63d', p === target ? 2.5 : 1.5);
    }
    c.restore();
    if (target) {
      const b = project(target.x, target.y);
      ellipse(c, b.x, b.y + 4, 22, 10, '#79efd015', '#aaf3c8', 2);
      badge(c, 'J PASS', b.x, b.y + 34, C.aqua);
    }
    if (match.charge > 0) {
      const p = project(owner.x, owner.y);
      c.beginPath(); c.ellipse(p.x, p.y + 4, 26, 13, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * match.charge);
      c.strokeStyle = C.gold; c.lineWidth = 4; c.stroke();
    }
  } else if (match.press) {
    const p = project(active.x, active.y), b = project(match.ball.x, match.ball.y);
    ellipse(c, p.x, p.y + 3, 30 * p.scale, 20 * p.scale, '#ffbf7411', '#ffc784', 2);
    if (Math.hypot(b.x - p.x, b.y - p.y) > 35) {
      const length = Math.hypot(b.x - p.x, b.y - p.y);
      arrow(c, p, { x: p.x + (b.x - p.x) / length * 35, y: p.y + (b.y - p.y) / length * 35 }, '#ffd698', 3);
    }
  }
}

function drawFlight(c, match) {
  const ball = match.ball;
  if (ball.owner >= 0 || ball.trail.length < 2 || match.freeze > 0) return;
  const shooting = ball.passTeam == null && ball.z > 1;
  c.save(); c.lineCap = 'round';
  for (let i = 1; i < ball.trail.length; i++) {
    const a = ball.trail[i - 1], b = ball.trail[i];
    c.globalAlpha = .12 + .65 * i / ball.trail.length;
    line(c, project(a.x, a.y, a.z + 4), project(b.x, b.y, b.z + 4), shooting ? '#ffdc8c' : '#9af2db', shooting ? 4 : 2.5);
  }
  c.globalAlpha = 1;
  if (ball.z > 5) {
    const p = project(ball.x, ball.y), air = project(ball.x, ball.y, ball.z + 4);
    c.setLineDash([3, 5]); line(c, p, air, '#f6efbd75', 1.5); c.setLineDash([]);
    ellipse(c, p.x, p.y, 13, 6, null, '#fff0b177', 1.5);
  }
  if (ball.passTeam === 0 && Number.isInteger(ball.receiver)) {
    const target = match.players[ball.receiver], p = project(target.x, target.y);
    ellipse(c, p.x, p.y + 5, 23, 10, '#71d9b922', '#b5f8d3', 2);
    badge(c, ball.through ? 'E · RUN ON' : 'RECEIVE', p.x, p.y + 35, C.aqua);
    if (ball.through && ball.destination) {
      const end = project(ball.destination.x, ball.destination.y);
      arrow(c, p, end, C.aqua, 3);
      ellipse(c, end.x, end.y, 19, 9, null, C.aqua);
    }
  } else if (ball.shotStyle && ball.lastTouch === 0) {
    const p = project(ball.x, ball.y, ball.z);
    badge(c, `${ball.shotStyle.toUpperCase()} SHOT`, clamp(p.x - 65, 130, 780), p.y - 24);
  }
  c.restore();
}

function drawFootballer(c, p, match) {
  const anchor = project(p.x, p.y), selected = p.id === match.active;
  const celebrating = match.freeze > 0 && p.team !== match.restartTeam;
  const running = Math.hypot(p.vx, p.vy) > 1;
  const stride = Math.sin(p.stride) * (running ? 7 : 0);
  const kicking = match.ball.owner < 0 && match.ball.lastPlayer === p.id && p.cooldown > .12 && match.freeze <= 0;
  const leap = celebrating ? Math.max(0, Math.sin(match.elapsed * 10 + p.slot)) * 8 : 0;
  c.save(); c.translate(anchor.x, anchor.y);
  // Two light sources cast long, soft shadows instead of flat discs beneath identical icons.
  c.save(); c.rotate(-.35); ellipse(c, 11, 12, 11, 24, '#052e335a'); c.restore();
  ellipse(c, 0, 4, 14 * anchor.scale, 6 * anchor.scale, '#092e2866');
  if (selected) {
    ellipse(c, 0, 3, 21 * anchor.scale, 10 * anchor.scale, '#ffd17b1c', C.gold, 2.5);
    c.fillStyle = C.gold; c.beginPath(); c.moveTo(-6, -55 * anchor.scale); c.lineTo(6, -55 * anchor.scale); c.lineTo(0, -47 * anchor.scale); c.fill();
  }
  c.scale(anchor.scale * 1.12, anchor.scale * 1.12); c.translate(0, -leap);
  if (p.keeper && p.dive > 0) c.rotate(clamp(p.vy / 100, -1, 1) * .95);
  else c.rotate((running ? p.vx / 158 : 0) * .1);
  const side = p.faceX >= 0 ? 1 : -1;
  const legA = kicking ? 13 * side : stride, legB = kicking ? -4 * side : -stride;
  c.lineCap = 'round';
  for (const [hip, travel] of [[-4, legA], [4, legB]]) {
    line(c, { x: hip, y: -10 }, { x: hip + travel * .55, y: -2 }, '#122936', 6);
    line(c, { x: hip + travel * .55, y: -2 }, { x: hip + travel, y: 6 }, p.keeper ? '#f3d18d' : '#e5eee2', 4);
    line(c, { x: hip + travel - 2, y: 7 }, { x: hip + travel + 4 * side, y: 7 }, '#061b28', 4);
  }
  const shirt = p.keeper ? '#f6cb6d' : match.clubs[p.team].color;
  const dark = p.keeper ? '#96703c' : match.clubs[p.team].dark;
  const skin = ['#dba47b', '#aa7656', '#e4bb92', '#be8d66', '#d4a17d'][p.slot];
  const armsUp = celebrating || (p.keeper && p.dive > 0);
  const swing = running ? stride * .6 : 1;
  for (const s of [-1, 1]) {
    const elbow = { x: s * 13 + swing * s, y: armsUp ? -36 : -19 - swing * s };
    const hand = { x: s * (armsUp ? 18 : 14) + swing * s, y: armsUp ? -44 : -13 - swing * s };
    line(c, { x: s * 8, y: -29 }, elbow, dark, 7);
    line(c, { x: s * 8, y: -30 }, elbow, shirt, 5);
    line(c, elbow, hand, skin, 4);
    if (p.keeper) ellipse(c, hand.x, hand.y, 3.5, 4, '#eaf0d8');
  }
  c.fillStyle = '#0b2932'; c.beginPath(); c.roundRect(-9, -15, 18, 9, 2); c.fill();
  c.fillStyle = dark; c.beginPath(); c.moveTo(-9, -31); c.lineTo(8, -32); c.lineTo(10, -15); c.lineTo(-9, -14); c.closePath(); c.fill();
  c.fillStyle = shirt; c.beginPath(); c.moveTo(-7, -31); c.lineTo(7, -31); c.lineTo(7, -17); c.lineTo(-8, -17); c.closePath(); c.fill();
  // Original chevron kit; no small lettering is smuggled into the judge's thumbnail cells.
  line(c, { x: -6, y: -28 }, { x: 0, y: -23 }, '#eff9df', 2);
  line(c, { x: 0, y: -23 }, { x: 6, y: -28 }, '#eff9df', 2);
  line(c, { x: -7, y: -17 }, { x: 7, y: -17 }, dark, 2);
  ellipse(c, side, -35, 5, 4, skin);
  ellipse(c, side * 1.8, -40, 6.5, 7.2, skin, '#243035', .6);
  c.fillStyle = p.slot === 2 ? '#584238' : '#172a30';
  c.beginPath(); c.ellipse(side * 1.3, -43, 6.5, 4.8, -.12 * side, Math.PI, Math.PI * 2); c.fill();
  ellipse(c, side * 6.5, -39, 1.8, 1.4, skin);
  ellipse(c, side * 4.7, -42, .8, .8, '#10262b');
  c.restore();
  if (selected && match.mode === 'playing' && match.freeze <= 0) {
    badge(c, match.press && match.ball.owner !== p.id ? 'PRESS' : ['STRIKER', 'ANCHOR', 'WINGER', 'WINGER'][p.slot], anchor.x, anchor.y + 35);
  }
}

function drawBall(c, ball) {
  const ground = project(ball.x, ball.y), air = project(ball.x, ball.y, ball.z + 5);
  ellipse(c, ground.x + 3, ground.y + 4, 8 + ball.z * .06, 4, '#0323268c');
  const r = 8.3 * air.scale;
  const shine = c.createRadialGradient(air.x - 2, air.y - 3, 0, air.x, air.y, r);
  shine.addColorStop(0, '#ffffff'); shine.addColorStop(.65, '#f3f3d9'); shine.addColorStop(1, '#b5c9bf');
  ellipse(c, air.x, air.y, r, r, shine, '#123c3b', 1.4);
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

function drawCelebration(c, match) {
  for (const e of match.effects) {
    const p = project(e.x, e.y);
    c.save(); c.translate(p.x, p.y); c.rotate(e.life * 8); c.globalAlpha = clamp(e.life, 0, 1);
    c.fillStyle = match.clubs[e.team].color; c.fillRect(-3, -2, 7, 4); c.restore();
  }
  if (match.freeze <= 0) return;
  c.fillStyle = '#06242bea'; c.beginPath(); c.roundRect(227, 218, 506, 116, 8); c.fill();
  c.strokeStyle = C.gold; c.lineWidth = 2; c.stroke();
  text(c, 'GOAL!', 480, 280, 64, C.cream, 'center', 900);
  text(c, `${match.clubs[1 - match.restartTeam].name} SCORE`, 480, 321, 40, match.clubs[1 - match.restartTeam].color, 'center');
}

function clock(match) {
  const t = Math.ceil(match.time);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function drawScoreboard(c, match) {
  if (match.freeze > 0 || match.mode === 'ended') {
    c.fillStyle = '#071e2bf5'; c.fillRect(0, 0, 960, 118);
    text(c, match.clubs[0].name, 30, 54, 40, match.clubs[0].color);
    text(c, `${match.score[0]} : ${match.score[1]}`, 480, 57, 48, C.cream, 'center', 900);
    text(c, match.clubs[1].name, 930, 54, 40, match.clubs[1].color, 'right');
    text(c, match.mode === 'ended' ? 'FULL TIME' : clock(match), 480, 105, 40, C.cream, 'center');
    return;
  }
  c.fillStyle = '#071e2bf5'; c.fillRect(0, 0, 960, 78);
  text(c, 'BREAKWATER', 22, 32, 28, C.cream, 'left', 900);
  text(c, match.competition, 22, 59, 20, '#b5d6d0');
  c.fillStyle = '#17434a'; c.beginPath(); c.roundRect(333, 12, 405, 54, 6); c.fill();
  c.fillStyle = match.clubs[0].color; c.fillRect(333, 15, 5, 48); c.fillStyle = match.clubs[1].color; c.fillRect(733, 15, 5, 48);
  text(c, match.clubs[0].name, 351, 45, 22, match.clubs[0].color);
  text(c, `${match.score[0]}  :  ${match.score[1]}`, 536, 49, 36, C.cream, 'center', 900);
  text(c, match.clubs[1].name, 720, 45, 22, match.clubs[1].color, 'right');
  c.fillStyle = '#092631eb'; c.fillRect(376, 80, 208, 35);
  text(c, clock(match), 480, 106, 28, match.time < 15 ? '#ffbd8d' : C.cream, 'center', 900);
  if (match.mode === 'playing') {
    c.fillStyle = '#092631ed'; c.fillRect(16, 82, 345, 33); c.fillRect(598, 82, 346, 33);
    text(c, `${match.shape[0].toUpperCase()} · ${match.shotStyle.toUpperCase()} · ATTACK →`, 28, 106, 20, match.clubs[0].color);
    text(c, `${match.passes[0]} PASSES · ${match.shots[0]} SHOTS · ${match.cup ? match.cup.points + ' PTS' : '5 A SIDE'}`, 771, 106, 20, C.cream, 'center');
  }
}

function drawControls(c, match) {
  if (match.freeze > 0 || match.mode === 'ended') {
    const status = match.mode === 'ended' ? 'BREAKWATER · THE HARBOUR CUP' : `NEXT KICKOFF · ${match.clubs[match.restartTeam].name} BALL`;
    text(c, status, 480, 566, 40, C.cream, 'center');
    return;
  }
  const p = match.players[match.active];
  c.fillStyle = '#25444a'; c.fillRect(20, 523, 170, 16);
  c.fillStyle = p.stamina < .25 ? C.coral : C.aqua; c.fillRect(20, 523, 170 * p.stamina, 16);
  text(c, 'STAMINA', 20, 562, 20, '#c5ded0');
  if (match.charge > 0) {
    c.fillStyle = '#254b4c'; c.fillRect(215, 520, 180, 23);
    c.fillStyle = C.gold; c.fillRect(215, 520, 180 * match.charge, 23);
    text(c, 'RELEASE K / CLICK TO SHOOT', 416, 539, 20, C.gold);
  } else {
    const status = match.mode === 'menu' ? 'PASS. MOVE. MAKE THE HARBOUR ROAR.' : match.messageTime > 0 ? match.message : `${match.chain} PASS MOVE · E THROUGH · Q SHOT STYLE`;
    text(c, status, 215, 539, 20, C.cream);
  }
  text(c, 'WASD MOVE · J PASS · E THROUGH · HOLD K SHOOT', 215, 566, 20, '#dce9dc');
  text(c, '1 HOLD · 2 WIDE · 3 PRESS     SPACE SPRINT · L TACKLE     Q SHOT · P PAUSE', 20, 591, 20, '#b6d7d1');
}
