export function clock(match) {
  const t = Math.ceil(match.time);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
