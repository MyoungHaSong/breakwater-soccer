import { shootoutWinner } from '../modes/penalty-winner.js';

export function settlePenalty(match) {
  const s = match.shootout, shot = s.shot;
  const onTarget = Math.abs(shot.x) < .98 && shot.height < 1.02;
  const reach = .23 + (1 - shot.power) * .24;
  const saved = onTarget && Math.abs(s.keeper - shot.x) < reach;
  const goal = onTarget && !saved;
  s.kicks[s.turn].push(goal);
  if (goal) s.score[s.turn]++;
  s.outcome = goal ? 'GOAL!' : saved ? 'SAVED!' : 'OFF TARGET';
  s.history.push({ team: s.turn, shot: { ...shot }, keeper: s.keeper, goal, saved });
  s.winner = shootoutWinner(s);
  match.score = [...s.score];
  match.events.push(goal ? 'goal' : saved ? 'save' : 'whistle');
  s.phase = 'result'; s.age = 0;
}
