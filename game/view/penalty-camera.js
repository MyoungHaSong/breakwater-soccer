export function drawPenalty(c, match) {
  c.clearRect(0, 0, 960, 600);
  const s = match.shootout;
  const ink = '#102a32', cream = '#fff2d1';
  const text = (value, x, y, color = cream, size = 40, align = 'center') => {
    c.font = `800 ${size}px Arial, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(value, x, y);
  };
  const line = (x, y, xx, yy, color, width = 2) => {
    c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  };
  const circle = (x, y, r, color) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill(); };
  const sky = c.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#164657'); sky.addColorStop(1, '#eaa36c');
  c.fillStyle = sky; c.fillRect(0, 0, 960, 600);
  // Harbour warehouses and working cranes, original silhouettes behind the terrace.
  for (let i = 0; i < 12; i++) {
    const x = i * 86, y = 168 - (i % 3) * 15;
    c.fillStyle = i % 2 ? '#2b4c55' : '#355e64'; c.fillRect(x, y, 80, 80);
    c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 40, y - 22); c.lineTo(x + 84, y); c.fill();
    for (let w = 0; w < 4; w++) { c.fillStyle = '#f6c78a'; c.fillRect(x + 10 + w * 16, y + 18, 8, 12); }
  }
  for (const x of [80, 865]) {
    line(x, 235, x, 106, '#233b47', 7); line(x - 70, 117, x + 65, 106, '#233b47', 7);
    line(x - 60, 118, x - 60, 170, '#233b47', 2);
  }
  c.fillStyle = '#123d38'; c.fillRect(0, 235, 960, 365);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 70; i++) {
    const x = i * 14 + row % 2 * 5, bounce = s.outcome === 'GOAL!' && s.phase === 'result' ? Math.sin(i + s.age * 12) * 5 : 0;
    const y = 209 + row * 12 + bounce;
    circle(x, y, 3, '#ddb98e'); c.fillStyle = match.clubs[i % 2].color; c.fillRect(x - 3, y + 3, 6, 8);
  }
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#367c55' : '#40875b';
    c.beginPath(); c.moveTo(i * 120, 245); c.lineTo((i + 1) * 120, 245);
    c.lineTo(480 + ((i + 1) * 120 - 480) * 2.4, 600); c.lineTo(480 + (i * 120 - 480) * 2.4, 600); c.fill();
  }
  // Net, posts and six-yard box are drawn at the same target geometry used by the ball.
  c.fillStyle = '#10383290'; c.fillRect(205, 260, 550, 184);
  for (let x = 205; x <= 755; x += 25) line(x, 260, x, 444, '#d2e4cb60');
  for (let y = 260; y <= 444; y += 23) line(205, y, 755, y, '#d2e4cb60');
  line(205, 444, 205, 260, '#fff2d1', 7); line(205, 260, 755, 260, '#fff2d1', 7); line(755, 260, 755, 444, '#fff2d1', 7);
  line(125, 455, 835, 455, '#cde5cb', 3); line(125, 455, 35, 515, '#cde5cb', 3); line(835, 455, 925, 515, '#cde5cb', 3);
  const keeperX = 480 + s.keeper * 275, lean = s.dive * 24 * s.flight;
  c.save(); c.translate(keeperX, 426); c.rotate(s.dive * s.flight * .55);
  line(-12, 0, -20, -30, ink, 12); line(12, 0, 20, -30, ink, 12);
  c.fillStyle = '#ffd884'; c.fillRect(-20, -76, 40, 50);
  line(-17, -65, -47 - lean, -43, '#ffd884', 14); line(17, -65, 47 - lean, -43, '#ffd884', 14);
  circle(-47 - lean, -43, 8, cream); circle(47 - lean, -43, 8, cream); circle(0, -90, 15, '#d9a678');
  c.restore();
  const flight = s.phase === 'flight' || s.phase === 'result' ? s.flight : 0;
  const shot = s.shot ?? { x: s.aim, height: s.height };
  const bx = 480 + shot.x * 275 * flight;
  const by = 500 + (440 - shot.height * 175 - 500) * flight - Math.sin(flight * Math.PI) * 48;
  circle(bx + 3, 501 - flight * 60, 12 - flight * 4, '#173d3866');
  if (flight > 0 && flight < 1) line(480, 500, bx, by, '#ffdf9366', 4);
  circle(bx, by, 13 - flight * 4, '#fffced'); circle(bx, by, 5 - flight * 1.5, '#24383e');
  if (s.turn === 0 && s.phase === 'aim') {
    const x = 480 + s.aim * 275, y = 440 - s.height * 175;
    c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2); c.strokeStyle = '#fff0ac'; c.lineWidth = 3; c.stroke();
    line(x - 26, y, x + 26, y, '#fff0ac'); line(x, y - 26, x, y + 26, '#fff0ac');
  }
  c.fillStyle = '#0b2432f5'; c.fillRect(0, 0, 960, 126);
  text(match.clubs[0].name, 22, 46, match.clubs[0].color, 40, 'left');
  text(`${s.score[0]} : ${s.score[1]}`, 480, 49, cream, 48);
  text(match.clubs[1].name, 938, 46, match.clubs[1].color, 40, 'right');
  text(`PENALTIES · ${Math.max(...s.kicks.map(k => k.length)) >= 5 ? 'SUDDEN DEATH' : 'BEST OF FIVE'}`, 480, 96);
  for (let team = 0; team < 2; team++) {
    const kicks = s.kicks[team], start = team ? 600 : 100;
    for (let i = 0; i < 5; i++) {
      const value = kicks[Math.max(0, kicks.length - 5) + i];
      circle(start + i * 40, 151, 12, value === undefined ? '#0c3442' : value ? match.clubs[team].color : '#dd725e');
      if (value === false) { line(start + i * 40 - 5, 146, start + i * 40 + 5, 156, ink, 3); }
    }
  }
  text(s.phase === 'result' ? s.outcome : s.turn === 0 ? 'YOUR KICK' : 'YOUR SAVE', 480, 205, cream, 48);
  c.fillStyle = '#0b2432f5'; c.fillRect(0, 520, 960, 80);
  if (s.turn === 0 && s.phase === 'aim') {
    c.fillStyle = '#31505a'; c.fillRect(60, 500, 840, 14);
    c.fillStyle = s.power > .82 ? '#ff9c74' : '#a7f0ca'; c.fillRect(60, 500, 840 * s.power, 14);
    text('ARROWS AIM · HOLD K / CLICK', 480, 553);
    text('RELEASE TO SHOOT · P PAUSE', 480, 592);
  } else {
    text(s.turn === 1 ? 'A / D DIVE · W STAY CENTRE' : 'BREAKWATER · HARBOUR PENALTIES', 480, 553);
    text(s.phase === 'result' ? 'GREEN = GOAL · RED = MISS' : 'READ THE BALL · COMMIT YOUR SAVE', 480, 592);
  }
}
