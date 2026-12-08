export const CLUBS = [
  { name: 'BREAKERS', color: '#71e4c3', dark: '#12695e', shape: 'wide', motto: 'Open the wings' },
  { name: 'CINDERS', color: '#ff9c74', dark: '#a64840', shape: 'press', motto: 'Hunt in packs' },
  { name: 'KESTRELS', color: '#9bcaff', dark: '#304f94', shape: 'hold', motto: 'Hold, then strike' },
  { name: 'ORCHIDS', color: '#efa8ef', dark: '#874781', shape: 'wide', motto: 'Stretch the tide' }
];

export function createCup(club = 0) {
  if (!Number.isInteger(club) || !CLUBS[club]) throw new RangeError('Unknown club');
  return { club, opponents: [1, 2, 3].map(n => (club + n) % CLUBS.length), results: [], points: 0 };
}

export function recordCupResult(cup, score) {
  if (cup.results.length >= cup.opponents.length) throw new Error('Cup is already complete');
  const [goals, conceded] = score;
  if (![goals, conceded].every(n => Number.isInteger(n) && n >= 0)) throw new RangeError('Invalid score');
  const points = goals > conceded ? 3 : goals === conceded ? 1 : 0;
  cup.results.push({ opponent: cup.opponents[cup.results.length], goals, conceded, points });
  cup.points += points;
}

export function cupStanding(cup) {
  const complete = cup.results.length === cup.opponents.length;
  return { complete, champion: complete && cup.points >= 7,
    label: complete ? (cup.points >= 7 ? 'HARBOUR CHAMPIONS' : 'THE CUP SLIPS AWAY') : `ROUND ${cup.results.length + 1} OF 3` };
}
