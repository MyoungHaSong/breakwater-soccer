export function beginGoalReplay(match) {
  match.replay.playback = match.replay.frames.slice();
  match.replay.cursor = 0;
}
