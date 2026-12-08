import { cardBase, cardText } from './card-surface.js';
import { matchHonours } from './honours.js';
import { CLUBS } from '../clubs/roster.js';

export function drawMatchReport(c, match) {
  cardBase(c);
  const honours = matchHonours(match);
  const cup = match.cup;
  cardText(c, `${match.clubs[0].name} ${match.score[0]}:${match.score[1]} ${match.clubs[1].name}`, 480, 66, '#b2efd2', 60, 'center');
  const title = cup && cup.results.length === 3 ? (cup.points >= 7 ? 'FERRY CUP CHAMPIONS' : 'THE CUP SLIPS AWAY') : 'FULL TIME · TERNWICK';
  cardText(c, title, 480, 122, '#f4d293', 60, 'center');
  honours.players.forEach((p, i) => cardText(c, `${p.name} ${p.rating.toFixed(1)}`, 40, 188 + i * 50, match.clubs[0].color, 44));
  cardText(c, `GRADE ${honours.grade}`, 535, 188, '#f4d293');
  if (cup) {
    cup.results.forEach((r, i) => cardText(c, `${CLUBS[r.opponent].name} ${r.goals}:${r.conceded}`, 495, 248 + i * 60));
    cardText(c, `${cup.points} PTS / 7`, 535, 428, '#b2efd2');
  } else {
    cardText(c, `${match.passes[0]} PASSES`, 535, 268);
    cardText(c, `${match.shots[0]} SHOTS`, 535, 348);
  }
  cardText(c, `PLAYER OF MATCH: ${honours.star.name}`, 480, 488, '#f4d293', 60, 'center');
  cardText(c, `COACH: “${honours.quote}”`, 480, 542, '#fff0cc', 60, 'center');
  cardText(c, 'ENTER NEXT · H CLUBHOUSE', 480, 594, '#b2efd2', 60, 'center');
}
