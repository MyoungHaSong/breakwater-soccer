import { project } from './perspective.js';
import { polygon, segment } from './geometry.js';

export function drawGoals(c, match) {
  for (const right of [false, true]) {
    const x = right ? 860 : 100, back = right ? 889 : 71;
    const bulge = match.freeze > 0 && (match.ball.x > 480) === right
      ? (right ? 1 : -1) * (6 + Math.sin(match.freeze * 24) * 3) : 0;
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
