export function shootoutWinner(s) {
  const [a, b] = s.kicks.map(k => k.length);
  if (a <= 5 && b <= 5) {
    if (s.score[0] > s.score[1] + 5 - b) return 0;
    if (s.score[1] > s.score[0] + 5 - a) return 1;
  }
  if (a >= 5 && a === b && s.score[0] !== s.score[1]) return s.score[0] > s.score[1] ? 0 : 1;
  return null;
}
