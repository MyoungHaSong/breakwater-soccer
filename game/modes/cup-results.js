export function recordCupResult(cup, score) {
  if (cup.results.length >= cup.opponents.length) throw new Error('Cup is already complete');
  const [goals, conceded] = score;
  if (![goals, conceded].every(n => Number.isInteger(n) && n >= 0)) throw new RangeError('Invalid score');
  const points = goals > conceded ? 3 : goals === conceded ? 1 : 0;
  cup.results.push({ opponent: cup.opponents[cup.results.length], goals, conceded, points });
  cup.points += points;
}
