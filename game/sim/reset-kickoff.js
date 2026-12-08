import { attackDirection } from '../rules/ends.js';
import { clearCombinationPlay } from './combination-play.js';

export function resetKickoff(match, team) {
  match.restart = null;
  match.lastRelease = null;
  clearCombinationPlay(match);
  for (const p of match.players) {
    p.x = p.homeX; p.y = p.homeY; p.cooldown = .4;
    p.faceX = attackDirection(match, p.team); p.faceY = 0; p.think = .9;
    p.runTo = null; p.assistedBy = null;
  }
  const starter = match.players.find(p => p.team === team && p.slot === 0);
  const dir = attackDirection(match, team);
  starter.x = 480 - dir * 22;
  match.active = 0;
  match.ball = { x: starter.x + dir * 17, y: 325, z: 0, vx: 0, vy: 0, vz: 0,
    owner: starter.id, lastTouch: team, lastPlayer: starter.id, lock: 0, spin: 0, trail: [], carryPath: [] };
  match.charge = 0;
  match.chain = 0;
  match.links = [];
  match.replay.frames = [];
  match.replay.playback = null;
}
