import { CLUBS } from '../clubs/roster.js';

export function createCup(club = 0) {
  if (!Number.isInteger(club) || !CLUBS[club]) throw new RangeError('Unknown club');
  return { club, opponents: [1, 2, 3].map(n => (club + n) % CLUBS.length), results: [], points: 0 };
}
