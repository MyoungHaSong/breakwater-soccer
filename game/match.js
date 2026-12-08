import { FIELD, clamp, distance, movePlayer, separatePlayers, advanceBall, strikeBall } from './physics.js';
import { bestPassTarget, moveTeamAI, chooseAIAction } from './tactics.js';
import { CLUBS } from './cup.js';

export function createMatch(seed = 712, options = {}) {
  let randomState = seed >>> 0;
  const match = {
    mode: 'menu', time: 90, elapsed: 0, score: [0, 0], active: 0, charge: 0,
    players: [], ball: {}, effects: [], events: [], freeze: 0, press: false,
    possession: [0, 0], passes: [0, 0], shots: [0, 0], saves: [0, 0],
    chain: 0, links: [], throughPasses: [0, 0], shotStyle: 'lift',
    clubs: [CLUBS[options.club ?? 0], CLUBS[options.opponent ?? 1]],
    shape: [CLUBS[options.club ?? 0].shape, CLUBS[options.opponent ?? 1].shape],
    competition: options.competition ?? 'QUICK MATCH', cup: options.cup ?? null,
    message: 'ATTACK RIGHT · BUILD A PASSING MOVE', messageTime: 3,
    random() { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; }
  };
  for (let team = 0; team < 2; team++) {
    const locations = [[390, 325], [280, 325], [370, 220], [370, 430], [119, 325]];
    locations.forEach(([x, y], slot) => {
      if (team) x = 960 - x;
      match.players.push({ id: team * 5 + slot, slot, team, keeper: slot === 4,
        x, y, homeX: x, homeY: y, vx: 0, vy: 0, faceX: team ? -1 : 1, faceY: 0,
        stamina: 1, cooldown: 0, think: .9, stride: 0, readY: 325, dive: 0 });
    });
  }
  resetKickoff(match, 0);
  return match;
}

export function resetKickoff(match, team) {
  for (const p of match.players) {
    p.x = p.homeX; p.y = p.homeY; p.cooldown = .4;
    p.faceX = p.team ? -1 : 1; p.faceY = 0; p.think = .9;
    p.runTo = null;
  }
  const starter = match.players[team * 5];
  starter.x = team ? 502 : 458;
  match.active = 0;
  match.ball = { x: starter.x + (team ? -17 : 17), y: 325, z: 0, vx: 0, vy: 0, vz: 0,
    owner: starter.id, lastTouch: team, lastPlayer: starter.id, lock: 0, spin: 0, trail: [] };
  match.charge = 0;
  match.chain = 0;
  match.links = [];
}

export function startMatch(match) {
  match.mode = 'playing';
  match.events.push('whistle');
}

function announce(match, text, seconds = 2) {
  match.message = text; match.messageTime = seconds;
}

export function passBall(match, from = match.players[match.active], receiver = null, through = false) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.ball.owner !== from.id) return false;
  receiver ??= bestPassTarget(match, from);
  if (!receiver) return false;
  const direction = from.team === 0 ? 1 : -1;
  const travel = distance(from, receiver) / 365;
  const destination = through
    ? { x: clamp(receiver.x + direction * 85, FIELD.left + 20, FIELD.right - 20), y: receiver.y }
    : { x: receiver.x + receiver.vx * travel * .4, y: receiver.y + receiver.vy * travel * .4 };
  strikeBall(match.ball, from, destination, through ? 430 : 365, 0);
  match.ball.passTeam = from.team;
  match.ball.receiver = receiver.id;
  match.ball.passOrigin = { x: from.x, y: from.y };
  match.ball.through = through;
  match.ball.destination = destination;
  if (through) {
    receiver.runTo = { ...destination, remaining: 1.8 };
    match.throughPasses[from.team]++;
  }
  if (from.team === 0) match.active = receiver.id;
  announce(match, through ? 'THROUGH BALL · RUN INTO THE SPACE' : `${match.clubs[from.team].name} · PASS & MOVE`, 1.6);
  match.events.push('pass');
  return true;
}

export function shootBall(match, power = .5, target = null, from = match.players[match.active], style = match.shotStyle) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.ball.owner !== from.id) return false;
  const goalX = from.team === 0 ? FIELD.right + 26 : FIELD.left - 26;
  const keeper = match.players.find(p => p.keeper && p.team !== from.team);
  target ??= { x: goalX, y: keeper.y >= FIELD.cy ? FIELD.goalTop + 19 : FIELD.goalBottom - 19 };
  const strength = clamp(power, 0, 1);
  const lift = style === 'chip' ? 160 + strength * 35 : 80 + strength * 65;
  const speed = style === 'chip' ? 310 + strength * 100 : 360 + strength * 230;
  strikeBall(match.ball, from, target, speed, lift);
  match.ball.curve = style === 'curl' ? (target.y >= from.y ? -1 : 1) * .55 : 0;
  match.ball.shotStyle = style;
  match.ball.passTeam = null;
  match.shots[from.team]++;
  match.charge = 0;
  announce(match, `${style.toUpperCase()} SHOT · ${match.chain} PASS BUILD-UP`, 1.6);
  match.events.push('shot');
  return true;
}

export function switchPlayer(match) {
  if (match.mode !== 'playing' || match.freeze > 0) return;
  const owner = match.players[match.ball.owner];
  if (owner?.team === 0 && !owner.keeper) { match.active = owner.id; return; }
  const nearest = match.players.filter(p => p.team === 0 && !p.keeper)
    .sort((a, b) => distance(a, match.ball) - distance(b, match.ball))[0];
  match.active = nearest.id;
}

function recoverOrSaveBall(match) {
  const b = match.ball;
  if (b.owner >= 0 || b.lock > 0 || b.z > 31) return;
  for (const p of match.players) {
    if (p.cooldown > 0 || (!p.keeper && b.z > 10)) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (distance(p, b) > (p.keeper && p.dive ? 22 : p.keeper ? 18 : 17)) continue;
    if (p.keeper && speed > 190 && b.lastTouch !== p.team) {
      match.saves[p.team]++;
      match.events.push('save');
      announce(match, `${match.clubs[p.team].name} KEEPER · WHAT A SAVE!`, 2);
    }
    if (b.passTeam === p.team && b.lastPlayer !== p.id) {
      match.passes[p.team]++;
      if (p.team === 0) {
        match.chain++;
        if (b.passOrigin) {
          match.links.push({ from: b.passOrigin, to: { x: p.x, y: p.y }, life: 5 });
          if (match.links.length > 3) match.links.shift();
        }
        p.stamina = Math.min(1, p.stamina + .12);
        announce(match, match.chain > 1 ? `${match.chain} PASS MOVE · THE DEFENCE IS OPENING` : 'CLEAN PASS · NOW FIND THE NEXT RUN', 2);
      }
    } else if (b.lastTouch !== p.team) match.chain = 0;
    b.owner = p.id; b.lastTouch = p.team; b.passTeam = null;
    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
    p.think = .65;
    p.cooldown = .3;
    if (p.team === 0 && !p.keeper) match.active = p.id;
    break;
  }
}

function pressAndTackle(match, input, dt) {
  const owner = match.players[match.ball.owner];
  if (!owner || owner.keeper || owner.cooldown > 0) return;
  for (const defender of match.players) {
    if (defender.team === owner.team || defender.keeper || defender.cooldown > 0) continue;
    const d = distance(owner, defender);
    const pressing = defender.id === match.active ? input.press : defender.team === 1 || match.press;
    if (d < (pressing ? 29 : 25)) {
      defender.challenge = (defender.challenge ?? 0) + dt;
      if (defender.challenge > (pressing ? .32 : .55)) {
        match.ball.owner = defender.id;
        match.ball.lastTouch = defender.team;
        match.chain = 0; match.charge = 0;
        owner.cooldown = .8; defender.cooldown = .4; defender.challenge = 0;
        if (defender.team === 0) match.active = defender.id;
        announce(match, defender.team === 0 ? 'WON IT BACK! · BREAK FORWARD' : 'TURNOVER · L TO PRESS & SWITCH', 1.7);
        match.events.push('tackle');
        return;
      }
    } else defender.challenge = 0;
  }
}

function scoreGoal(match, team) {
  match.score[team]++;
  match.freeze = 2.4;
  match.restartTeam = 1 - team;
  match.ball.owner = -1;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.vz = 0;
  match.charge = 0;
  announce(match, `${match.clubs[team].name} SCORE · THE HARBOUR ERUPTS`, 2.4);
  match.events.push('goal');
  for (let i = 0; i < 65; i++) match.effects.push({ x: match.ball.x, y: match.ball.y, vx: (match.random() - .5) * 220,
    vy: (match.random() - .7) * 220, life: 1 + match.random(), team });
}

export function stepMatch(match, input, dt) {
  if (match.mode !== 'playing') return;
  dt = clamp(dt, 0, 1 / 30);
  match.elapsed += dt;
  for (const link of match.links) link.life -= dt;
  match.links = match.links.filter(link => link.life > 0);
  match.messageTime = Math.max(0, match.messageTime - dt);
  for (const e of match.effects) { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 120 * dt; e.life -= dt; }
  match.effects = match.effects.filter(e => e.life > 0);
  if (match.freeze > 0) {
    match.freeze -= dt;
    if (match.freeze <= 0) resetKickoff(match, match.restartTeam);
    return;
  }
  match.time = Math.max(0, match.time - dt);
  if (match.time === 0) { match.mode = 'ended'; match.charge = 0; match.events.push('whistle'); return; }
  const active = match.players[match.active];
  match.press = Boolean(input.press);
  const run = active.runTo;
  if (run && match.ball.owner < 0 && !input.x && !input.y) {
    movePlayer(active, run.x - active.x, run.y - active.y, true, dt);
    run.remaining -= dt;
    if (run.remaining <= 0 || distance(active, run) < 8) active.runTo = null;
  } else {
    active.runTo = null;
    movePlayer(active, input.x ?? 0, input.y ?? 0, input.sprint, dt);
  }
  moveTeamAI(match, dt);
  separatePlayers(match.players);
  const action = chooseAIAction(match, dt);
  if (action?.kind === 'pass') passBall(match, action.player, action.receiver, action.through);
  if (action?.kind === 'shot') shootBall(match, .6, action.target, action.player, action.style);
  pressAndTackle(match, input, dt);
  if (input.shooting && match.ball.owner === match.active) match.charge = Math.min(1, match.charge + dt * 1.25);
  const b = match.ball;
  if (b.owner >= 0) {
    const p = match.players[b.owner];
    match.possession[p.team] += dt;
    b.x = p.x + p.faceX * 17; b.y = p.y + p.faceY * 17;
    b.z = Math.abs(Math.sin(p.stride)) * 1.5; b.vx = 0; b.vy = 0;
    b.spin += Math.hypot(p.vx, p.vy) * dt * .04;
  } else {
    const scored = advanceBall(b, dt);
    if (scored >= 0) { scoreGoal(match, scored); return; }
    recoverOrSaveBall(match);
  }
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 45) b.trail.shift();
}
