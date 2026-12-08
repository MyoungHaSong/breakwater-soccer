import { C } from './palette.js';
import { text } from './drawing.js';
import { combinationShotBonus } from '../sim/combination-play.js';

export function drawControls(c, match) {
  if (match.isReplay) {
    c.fillStyle = '#092631ed'; c.fillRect(0, 520, 960, 80);
    c.fillStyle = C.gold; c.fillRect(40, 525, 880 * match.replayProgress, 5);
    text(c, 'GOAL REPLAY · R SKIP', 480, 580, 60, C.cream, 'center');
    return;
  }
  if (match.freeze > 0 || match.mode === 'ended') {
    const status = match.mode === 'ended' ? 'TERNWICK · FERRY CUP' : `KICKOFF: ${match.clubs[match.restartTeam].name}`;
    text(c, status, 480, 580, 60, C.cream, 'center');
    return;
  }
  if (match.restart) {
    const r = match.restart, taker = match.players[r.taker];
    c.fillStyle = '#092631f5'; c.fillRect(0, 517, 960, 83);
    const heading = r.offender != null
      ? `YELLOW: ${match.players[r.offender].name} · ${r.reason}`
      : `${taker.name} #${taker.number} · ${r.kind}`;
    text(c, heading, 20, 544, 24, C.gold);
    const hint = r.age < 1.2 ? 'REFEREE SETTING THE PLAYERS…' : r.team === 1 ? 'OPPONENT RESTART · GET READY TO PRESS'
      : r.kind === 'THROW-IN' ? 'J / RIGHT CLICK: THROW TO TEAMMATE'
      : r.kind === 'GOAL KICK' ? 'J / RIGHT CLICK: GOAL KICK TO TEAMMATE'
      : 'J PASS · AIM + HOLD / RELEASE K: SHOOT';
    text(c, hint, 20, 578, 24, C.cream);
    return;
  }
  const p = match.players[match.active];
  c.fillStyle = '#25444a'; c.fillRect(20, 523, 170, 16);
  c.fillStyle = p.stamina < .25 ? C.coral : C.aqua; c.fillRect(20, 523, 170 * p.stamina, 16);
  text(c, `STAMINA ${Math.round(p.stamina * 100)}%`, 20, 562, 20, '#c5ded0');
  if (match.charge > 0) {
    c.fillStyle = '#254b4c'; c.fillRect(215, 520, 180, 23);
    c.fillStyle = C.gold; c.fillRect(215, 520, 180 * match.charge, 23);
    text(c, 'RELEASE K / CLICK TO SHOOT', 416, 539, 20, C.gold);
  } else {
    const owner = match.players[match.ball.owner];
    const danger = owner && match.players.some(q => q.team !== owner.team && Math.hypot(q.x - owner.x, q.y - owner.y) < 50);
    const shot = match.ball.owner < 0 && match.ball.lastTouch === 0 ? match.ball.shot : null;
    const bonus = shot?.bonus ?? combinationShotBonus(match, 0);
    const players = shot?.contributors ?? match.combinations[0].players.length;
    const status = bonus > 0 ? `${players} PLAYER MOVE · ${shot ? 'SHOT' : 'NEXT SHOT'} +${Math.round(bonus * 100)}% PACE`
      : match.mode === 'menu' ? 'LAST FERRY HOME · WIN THE WORKERS’ CUP'
      : match.messageTime > 0 ? match.message : `${p.name}: “${danger ? 'MAN ON!' : 'SQUARE IT!'}” · ${match.chain} PASS MOVE · ${match.cup ? match.cup.points + '/7 PTS' : 'MOST GOALS WINS'}`;
    text(c, status, 215, 541, bonus > 0 ? 26 : 20, bonus > 0 ? C.gold : C.cream, 'left', 900);
  }
  text(c, 'J PASS + RUN · E THROUGH · HOLD K SHOOT · T VIEW', 215, 566, 20, '#dce9dc');
  text(c, '5v5 · 2 HALVES · CORNERS · FOULS · CUP · PENALTIES · REPLAYS', 20, 591, 20, '#b6d7d1');
}
