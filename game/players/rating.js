export function playerRating(player, match) {
  const goals = player.goals ?? 0, assists = player.assists ?? 0;
  const passes = player.completed ?? 0, tackles = player.tackles ?? 0, saves = player.saves ?? 0;
  return Math.min(10, Math.max(4, 6 + goals * .8 + assists * .5 + passes * .12 + tackles * .2 + saves * .35
    - (player.keeper ? match.score[1 - player.team] * .25 : 0)));
}
