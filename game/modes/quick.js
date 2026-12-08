import { resetKickoff } from '../sim/reset-kickoff.js';
import { CLUBS } from '../clubs/roster.js';
import { createReplay } from '../fx/replay-buffer.js';

export function createMatch(seed = 712, options = {}) {
  let randomState = seed >>> 0;
  const match = {
    mode: 'menu', time: 90, half: 1, elapsed: 0, score: [0, 0], active: 0, charge: 0,
    restart: null, restartCounts: {},
    players: [], ball: {}, effects: [], events: [], freeze: 0, press: false,
    possession: [0, 0], passes: [0, 0], shots: [0, 0], shotsOnTarget: [0, 0], saves: [0, 0], fouls: [0, 0], lastRelease: null,
    chain: 0, links: [], throughPasses: [0, 0], shotStyle: 'lift', replay: createReplay(),
    clubs: [CLUBS[options.club ?? 0], CLUBS[options.opponent ?? 1]],
    shape: [CLUBS[options.club ?? 0].shape, CLUBS[options.opponent ?? 1].shape],
    competition: options.competition ?? 'QUICK MATCH', cup: options.cup ?? null,
    message: 'ATTACK RIGHT · BUILD A PASSING MOVE', messageTime: 3,
    random() { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; }
  };
  for (let team = 0; team < 2; team++) {
    const locations = [[410, 325], [260, 325], [370, 215], [370, 435], [119, 325], [325, 325]];
    locations.forEach(([x, y], slot) => {
      if (team) x = 960 - x;
      match.players.push({ id: team * locations.length + slot, slot, team, keeper: slot === 4,
        name: match.clubs[team].roster[slot], number: [9, 4, 7, 11, 1, 6][slot],
        goals: 0, assists: 0, completed: 0, tackles: 0, saves: 0, booked: false, fouls: 0,
        x, y, homeX: x, homeY: y, vx: 0, vy: 0, faceX: team ? -1 : 1, faceY: 0,
        stamina: 1, cooldown: 0, think: .9, stride: 0, readY: 325, dive: 0 });
    });
  }
  resetKickoff(match, 0);
  return match;
}
