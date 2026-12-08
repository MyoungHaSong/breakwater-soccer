import assert from 'node:assert/strict';
import { createMatch } from '../game/modes/quick.js';
import { startMatch } from '../game/modes/kickoff.js';
import { stepMatch } from '../game/sim/tick.js';
import { passBall } from '../game/sim/passing.js';
import { shootBall } from '../game/sim/shooting.js';
import { switchPlayer } from '../game/players/switch.js';
import { crossedBoundary, boundaryDecision } from '../game/rules/boundary.js';
import { beginRestart, takeRestart } from '../game/rules/restarts.js';
import { resumeSecondHalf } from '../game/rules/halves.js';
import { moveTeamAI } from '../game/ai/team-shape.js';
import { chooseAIAction } from '../game/ai/decisions.js';
import { pressAndTackle } from '../game/sim/tackle.js';
import { behindChallenge } from '../game/rules/fouls.js';

let passed = 0;
function test(name, fn) { fn(); console.log(`PASS ${name}`); passed++; }
function live() { const m = createMatch(); startMatch(m); return m; }
function frames(m, n, input = {}) { for (let i = 0; i < n; i++) stepMatch(m, input, 1 / 120); }

test('touchline awards opponents, endline distinguishes corner and goal kick on both ends', () => {
  for (const half of [1, 2]) for (const lastTouch of [0, 1]) {
    const m = live(); m.half = half; m.ball.lastTouch = lastTouch;
    for (const side of ['top', 'bottom']) assert.deepEqual(boundaryDecision(m, { side, x: 400, y: 170, z: 5 }),
      { kind: 'THROW-IN', team: 1 - lastTouch, x: 400, y: 170 });
    for (const side of ['left', 'right']) {
      const attacker = (side === 'right') === (half === 1) ? 0 : 1;
      const r = boundaryDecision(m, { side, x: side === 'right' ? 860 : 100, y: 230, z: 5 });
      assert.equal(r.kind, lastTouch === attacker ? 'GOAL KICK' : 'CORNER');
      assert.equal(r.team, 1 - lastTouch);
      const goal = boundaryDecision(m, { side, x: 860, y: 325, z: 5 });
      assert.deepEqual(goal, { kind: 'GOAL', team: attacker });
      assert.notEqual(boundaryDecision(m, { side, x: 860, y: 325, z: 55 }).kind, 'GOAL');
    }
  }
});
test('swept crossings use first line and interpolate goal height', () => {
  assert.equal(crossedBoundary({ x: 850, y: 175, z: 0 }, { x: 880, y: 155, z: 0 }).side, 'top');
  const crossing = crossedBoundary({ x: 850, y: 325, z: 55 }, { x: 870, y: 325, z: 15 });
  assert.equal(crossing.z, 35);
  assert.equal(boundaryDecision(live(), crossing).kind, 'GOAL');
  assert.equal(crossedBoundary({ x: 850, y: 325, z: 0 }, { x: 860, y: 325, z: 0 }), null);
});
test('live loose ball and dribble leave the pitch without a rebound', () => {
  const m = live();
  Object.assign(m.ball, { owner: -1, x: 400, y: 171, vy: -400, vx: 0, z: 0, vz: 0, lastTouch: 1 });
  frames(m, 1); assert.equal(m.restart.kind, 'THROW-IN'); assert.equal(m.restart.team, 0);
  const n = live(), p = n.players[0]; p.x = 400; p.y = 182; p.faceY = -1; p.faceX = 0;
  Object.assign(n.ball, { x: 400, y: 180 });
  frames(n, 1); assert.equal(n.restart.kind, 'THROW-IN'); assert.equal(n.restart.team, 1);
});
test('restart setup freezes clock and players, locks actions until whistle, pause stays frozen', () => {
  const m = live(); beginRestart(m, { kind: 'CORNER', team: 0, x: 860, y: 170 });
  const positions = m.players.map(p => [p.x, p.y]), time = m.time, active = m.active;
  assert.equal(passBall(m), false); assert.equal(shootBall(m), false); assert.equal(takeRestart(m), false);
  switchPlayer(m); assert.equal(m.active, active);
  frames(m, 100, { x: 1, y: 1, press: true });
  assert.deepEqual(m.players.map(p => [p.x, p.y]), positions); assert.equal(m.time, time);
  m.mode = 'paused'; const age = m.restart.age; frames(m, 100); assert.equal(m.restart.age, age);
  m.mode = 'playing'; frames(m, 60);
  assert.equal(takeRestart(m), true); assert.equal(m.restart, null); assert.equal(m.ball.owner, -1);
  assert.equal(m.ball.lastTouch, 0); assert.ok(m.ball.vz > 0);
  const x = m.ball.x, y = m.ball.y; frames(m, 15);
  assert.ok(Math.hypot(m.ball.x - x, m.ball.y - y) > 10); assert.ok(m.time < time);
});
test('all restarts work for AI and human, including keeper goal kicks and throw-in K', () => {
  for (const team of [0, 1]) for (const kind of ['THROW-IN', 'CORNER', 'GOAL KICK']) {
    const m = live(); beginRestart(m, { kind, team, x: team === 0 ? 860 : 100, y: 170 });
    const taker = m.players[m.restart.taker];
    assert.equal(taker.team, team); assert.equal(taker.keeper, kind === 'GOAL KICK');
    assert.ok(m.players.filter(p => p.id !== taker.id).every(p => Math.hypot(p.x - taker.x, p.y - taker.y) >= 30));
    if (team === 0) { frames(m, 150); assert.equal(takeRestart(m, true), true); }
    else frames(m, 255);
    assert.equal(m.restart, null); assert.equal(m.ball.lastTouch, team); assert.equal(m.ball.owner, -1);
    if (kind !== 'CORNER') assert.equal(m.shots[team], 0);
    assert.equal(m.restartCounts[kind], 1);
  }
});
test('half-time stops at 45, preserves real stats, switches ends once and kicks off to opponents', () => {
  const m = live(); m.time = 45.005; m.score = [2, 1]; m.passes = [4, 7]; m.shots = [3, 2];
  const home = m.players.map(p => p.homeX);
  frames(m, 5); assert.equal(m.mode, 'halftime'); assert.equal(m.time, 45);
  const snapshot = JSON.stringify(m); frames(m, 300, { x: 1, shooting: true });
  assert.equal(JSON.stringify(m), snapshot); assert.equal(shootBall(m), false);
  assert.equal(resumeSecondHalf(m), true); assert.equal(resumeSecondHalf(m), false);
  assert.equal(m.mode, 'playing'); assert.equal(m.half, 2); assert.equal(m.ball.owner, 6);
  assert.deepEqual(m.players.map(p => p.homeX), home.map(x => 960 - x));
  assert.deepEqual(m.score, [2, 1]); assert.deepEqual(m.passes, [4, 7]); assert.deepEqual(m.shots, [3, 2]);
  assert.equal(m.players[4].x, 841); assert.equal(m.players[10].x, 119);
  moveTeamAI(m, .1); assert.equal(m.players[4].x, 841); assert.equal(m.players[10].x, 119);
  m.time = .005; frames(m, 2); assert.equal(m.mode, 'ended'); assert.equal(m.time, 0);
  assert.equal(resumeSecondHalf(m), false);
});
test('second-half shooting, through runs, AI and goal attribution all reverse', () => {
  const m = live(); m.mode = 'halftime'; resumeSecondHalf(m);
  m.ball.owner = 0; m.active = 0;
  assert.equal(shootBall(m), true); assert.ok(m.ball.vx < 0);
  m.ball.owner = 0; const receiver = m.players[2];
  assert.equal(passBall(m, m.players[0], receiver, true), true);
  assert.ok(m.ball.destination.x < receiver.x);
  m.ball.owner = 6; Object.assign(m.players[6], { x: 700, think: 0, cooldown: 0 });
  const action = chooseAIAction(m, .1); assert.equal(action.kind, 'shot'); assert.ok(action.target.x > 860);
  Object.assign(m.ball, { owner: -1, x: 102, y: 305, z: 0, vx: -500, vy: 0, vz: 0, lock: .2, lastPlayer: 0 });
  frames(m, 1); assert.deepEqual(m.score, [1, 0]); assert.equal(m.restartTeam, 1);
});
test('front tackles win possession but tackles from behind book the offender and award a free kick', () => {
  for (const behind of [false, true]) {
    const m = live(), owner = m.players[6], defender = m.players[0];
    Object.assign(owner, { x: 500, y: 325, faceX: -1, faceY: 0, cooldown: 0 });
    Object.assign(defender, { x: behind ? 525 : 475, y: 325, cooldown: 0, challenge: .33 });
    m.ball.owner = owner.id;
    assert.equal(behindChallenge(owner, defender), behind);
    pressAndTackle(m, { press: true }, .01);
    if (behind) {
      assert.equal(m.restart.kind, 'FREE KICK'); assert.equal(m.restart.team, 1);
      assert.equal(defender.booked, true); assert.equal(defender.tackles, 0);
      assert.equal(m.fouls[0], 1); assert.match(m.message, /YELLOW.*TACKLE FROM BEHIND/);
      frames(m, 260); assert.equal(m.restart, null); assert.equal(m.ball.lastTouch, 1);
    } else {
      assert.equal(m.restart, null); assert.equal(m.ball.owner, defender.id); assert.equal(defender.booked, false);
      assert.equal(defender.tackles, 1);
    }
  }
});
test('late contact after release is a foul but non-pressing or expired contact is not', () => {
  for (const [age, pressing, expected] of [[.1, true, true], [.3, true, false], [.1, false, false]]) {
    const m = live(), passer = m.players[6], defender = m.players[0];
    Object.assign(passer, { x: 500, y: 325 });
    Object.assign(defender, { x: 520, y: 325, cooldown: 0, challenge: .2 });
    m.ball.owner = -1; m.lastRelease = { player: 6, at: m.elapsed - age };
    pressAndTackle(m, { press: pressing }, .01);
    assert.equal(Boolean(m.restart), expected);
    if (expected) {
      assert.match(m.message, /LATE CHALLENGE/); assert.equal(m.players[0].booked, true);
      const count = m.fouls[0]; frames(m, 10); assert.equal(m.fouls[0], count);
    }
  }
});
test('human free kick can shoot after whistle and bookings persist through halftime', () => {
  const m = live(), victim = m.players[0], defender = m.players[6];
  Object.assign(victim, { x: 650, y: 325, faceX: 1, faceY: 0, cooldown: 0 });
  Object.assign(defender, { x: 625, y: 325, cooldown: 0, challenge: .33 });
  pressAndTackle(m, {}, .01); assert.equal(m.restart.team, 0);
  frames(m, 150); assert.equal(takeRestart(m, true, { x: 886, y: 295 }, .8), true);
  assert.equal(m.shots[0], 1); assert.ok(m.ball.vx > 0);
  m.mode = 'halftime'; resumeSecondHalf(m); assert.equal(defender.booked, true); assert.equal(defender.fouls, 1);
});
console.log(`${passed} rules tests passed`);
