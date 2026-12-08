import { FIELD } from './field.js';
import { clamp } from './math.js';

export function separatePlayers(players) {
  for (let sweep = 0; sweep < 2; sweep++) for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= 26) continue;
      const nx = d > .01 ? dx / d : 1, ny = d > .01 ? dy / d : 0;
      const push = (26 - d) / 2;
      a.x = clamp(a.x - nx * push, FIELD.left + 12, FIELD.right - 12);
      a.y = clamp(a.y - ny * push, FIELD.top + 12, FIELD.bottom - 12);
      b.x = clamp(b.x + nx * push, FIELD.left + 12, FIELD.right - 12);
      b.y = clamp(b.y + ny * push, FIELD.top + 12, FIELD.bottom - 12);
    }
  }
}
