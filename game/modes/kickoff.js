export function startMatch(match) {
  match.mode = 'playing';
  match.events.push('whistle');
}
