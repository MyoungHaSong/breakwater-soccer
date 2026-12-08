import { cardBase, cardText } from './card-surface.js';
import { CLUBS } from '../clubs/roster.js';

export function drawScoutingDetails(c, match) {
  cardBase(c);
  cardText(c, 'TERNWICK 1986 · FERRY CUP', 480, 66, '#f4d293', 60, 'center');
  cardText(c, `${match.clubs[0].name} v ${match.clubs[1].name}`, 480, 121, '#b2efd2', 60, 'center');
  for (const [i, p] of match.players.filter(p => p.team === 0).entries()) {
    cardText(c, `${p.number}  ${p.name}`, 45, 192 + i * 50, match.clubs[0].color, 44);
  }
  cardText(c, 'RIVAL SCOUT', 493, 192);
  const scouting = match.clubs[1].scout;
  scouting.forEach((s, i) => cardText(c, s, 493, 256 + i * 64));
  cardText(c, `US: ${match.shape[0].toUpperCase()}`, 493, 384, '#b2efd2');
  cardText(c, 'LAST FERRY', 493, 448, '#f4d293');
  cardText(c, '1 HOLD · 2 WIDE · 3 PRESS', 480, 521, '#fff0cc', 60, 'center');
  cardText(c, 'ENTER KICKOFF · H CLUBS', 480, 580, '#b2efd2', 60, 'center');
}
