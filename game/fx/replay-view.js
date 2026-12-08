export function replayView(match) {
  const replay = match.replay;
  if (!replay.playback?.length || match.freeze > 3.5 || match.freeze <= 0) return match;
  const progress = Math.min(1, (3.5 - match.freeze) / 3.5);
  const index = Math.min(replay.playback.length - 1, Math.floor(progress * replay.playback.length));
  return { ...match, ...replay.playback[index], freeze: 0, effects: [], isReplay: true, replayProgress: progress };
}
