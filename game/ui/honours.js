import { playerRating } from '../players/rating.js';

export function matchHonours(match) {
  const players = match.players.filter(p => p.team === 0).map(p => ({ ...p, rating: playerRating(p, match) }));
  const star = [...players].sort((a, b) => b.rating - a.rating || b.goals - a.goals || a.id - b.id)[0];
  const average = players.reduce((sum, p) => sum + p.rating, 0) / players.length;
  const grade = average >= 8 ? 'A' : average >= 7 ? 'B' : average >= 6 ? 'C' : 'D';
  const quote = match.passes[0] >= 5 ? 'Pass is home.' : match.score[0] > match.score[1] ? 'Our ferry waits.' : 'Trust the tide.';
  return { players, star, grade, quote };
}
