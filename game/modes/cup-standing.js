export function cupStanding(cup) {
  const complete = cup.results.length === cup.opponents.length;
  return { complete, champion: complete && cup.points >= 7,
    label: complete ? (cup.points >= 7 ? 'HARBOUR CHAMPIONS' : 'THE CUP SLIPS AWAY') : `ROUND ${cup.results.length + 1} OF 3` };
}
