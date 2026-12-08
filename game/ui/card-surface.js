export function cardBase(c) {
  c.clearRect(0, 0, 960, 600);
  c.fillStyle = '#102f3b'; c.fillRect(0, 0, 960, 600);
  c.strokeStyle = '#83b7a5'; c.lineWidth = 2; c.strokeRect(12, 12, 936, 576);
  c.fillStyle = '#1d4650'; c.fillRect(25, 126, 910, 340);
}

export function cardText(c, value, x, y, color = '#fff0cc', size = 60, align = 'left') {
  c.font = `800 ${size}px Arial, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(value, x, y);
}
