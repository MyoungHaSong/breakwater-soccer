import { cardBase, cardText } from './card-surface.js';

export function drawHalftime(c, match) {
  cardBase(c);
  const total = match.possession[0] + match.possession[1];
  const share = total ? Math.round(match.possession[0] / total * 100) : 50;
  cardText(c, `HALF TIME · ${match.score[0]} : ${match.score[1]}`, 480, 66, '#f4d293', 60, 'center');
  cardText(c, `${match.clubs[0].name} v ${match.clubs[1].name}`, 480, 121, '#b2efd2', 60, 'center');
  cardText(c, `PASSES    ${match.passes[0]} : ${match.passes[1]}`, 45, 194);
  cardText(c, `SHOTS      ${match.shots[0]} : ${match.shots[1]}`, 45, 263);
  cardText(c, `BALL        ${share}% : ${100 - share}%`, 45, 332);
  cardText(c, 'COACH MERRIN:', 45, 401, '#f4d293');
  const line = match.score[0] < match.score[1] ? '“Trust the next pass.”' : '“Keep the ferry moving.”';
  cardText(c, line, 45, 464);
  cardText(c, 'SWITCH ENDS · ATTACK ←', 480, 525, '#b2efd2', 60, 'center');
  cardText(c, 'ENTER · SECOND HALF', 480, 580, '#fff0cc', 60, 'center');
}
