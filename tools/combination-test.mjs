import assert from 'node:assert/strict';
import { createMatch } from '../game/modes/quick.js';
import { startMatch } from '../game/modes/kickoff.js';
import { passBall } from '../game/sim/passing.js';
import { shootBall } from '../game/sim/shooting.js';
import { advanceBall } from '../game/sim/ball-flight.js';
import { recoverOrSaveBall } from '../game/sim/reception.js';
import { combinationShotBonus, giveAndGoTarget, startGiveAndGoRun, recordCarriedBallPath } from '../game/sim/combination-play.js';
import { moveTeamAI } from '../game/ai/team-shape.js';
import { beginRestart } from '../game/rules/restarts.js';
import { resetKickoff } from '../game/sim/reset-kickoff.js';
import { predictShotFlight } from '../game/fx/shot-flight-guide.js';
import { recordFrame } from '../game/fx/replay-record.js';

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS ' + name); }
function live() { const m = createMatch(); startMatch(m); return m; }
function complete(m, from, to) {
  for (const p of m.players) p.cooldown = 10;
  const passer = m.players[from], receiver = m.players[to];
  Object.assign(passer, { x: 300, y: 260, vx: 0, vy: 0 });
  Object.assign(receiver, { x: 420, y: 260, vx: 0, vy: 0, cooldown: 0 });
  m.ball.owner = from;
  assert.ok(passBall(m, passer, receiver));
  for (let i = 0; i < 120 && m.ball.owner < 0; i++) {
    advanceBall(m.ball, 1 / 120); m.elapsed += 1 / 120; recoverOrSaveBall(m);
  }
  assert.equal(m.ball.owner, to, 'the ball really travels to and is received by its teammate');
}

test('only completed passes earn bonus; a distinct four-player move caps at eighteen percent', () => {
  const m = live();
  assert.ok(passBall(m, m.players[0], m.players[2]));
  assert.equal(combinationShotBonus(m, 0), 0, 'release alone is not a completion');
  complete(m, 0, 1); assert.equal(combinationShotBonus(m, 0), .06);
  complete(m, 1, 2); assert.equal(combinationShotBonus(m, 0), .12);
  complete(m, 2, 3); assert.equal(combinationShotBonus(m, 0), .18);
  complete(m, 3, 4); assert.equal(combinationShotBonus(m, 0), .18);
  assert.equal(m.combinations[0].passes, 4);
});
test('repeated two-player exchanges cannot farm the maximum bonus', () => {
  const m = live();
  complete(m, 0, 1); complete(m, 1, 0); complete(m, 0, 1);
  assert.equal(combinationShotBonus(m, 0), .06);
  assert.deepEqual(m.combinations[0].players, [0, 1]);
});
test('combination expires and a later completion starts a new move', () => {
  const m = live(); complete(m, 0, 1); complete(m, 1, 2);
  m.elapsed += 6.01;
  assert.equal(combinationShotBonus(m, 0), 0);
  complete(m, 2, 3);
  assert.deepEqual(m.combinations[0].players, [2, 3]);
  assert.equal(combinationShotBonus(m, 0), .06);
});
test('earned shot changes actual pace and lift and consumes its combination', () => {
  for (const style of ['lift', 'chip', 'curl']) {
    const m = live(), base = live(); complete(m, 0, 1); complete(m, 1, 2); complete(m, 2, 3);
    m.ball.owner = 3; base.ball.owner = 3;
    Object.assign(base.players[3], { x: m.players[3].x, y: m.players[3].y });
    const target = { x: 886, y: 310 };
    shootBall(base, .8, target, base.players[3], style); shootBall(m, .8, target, m.players[3], style);
    assert.ok(Math.abs(Math.hypot(m.ball.vx, m.ball.vy) / Math.hypot(base.ball.vx, base.ball.vy) - 1.18) < 1e-10);
    assert.ok(Math.abs(m.ball.vz / base.ball.vz - 1.09) < 1e-10);
    assert.equal(m.ball.shot.bonus, .18); assert.equal(m.ball.shot.contributors, 4);
    assert.equal(combinationShotBonus(m, 0), 0);
  }
});
test('opponent combinations use the same earned bonus', () => {
  const m = live(); complete(m, 6, 7); complete(m, 7, 8);
  assert.equal(combinationShotBonus(m, 1), .12); assert.equal(combinationShotBonus(m, 0), 0);
  shootBall(m, .6, null, m.players[8]); assert.equal(m.ball.shot.bonus, .12);
});
test('interception, kickoff and a restart clear all move benefits and runs', () => {
  for (const event of ['interception', 'kickoff', 'restart']) {
    const m = live(); complete(m, 0, 1); complete(m, 1, 2);
    if (event === 'interception') {
      for (const p of m.players) p.cooldown = 10;
      m.players[6].cooldown = 0;
      Object.assign(m.ball, { x: m.players[6].x, y: m.players[6].y, z: 0, lock: 0, owner: -1, lastTouch: 0, passTeam: 0 });
      recoverOrSaveBall(m); assert.equal(m.ball.owner, 6);
    } else if (event === 'kickoff') resetKickoff(m, 1);
    else beginRestart(m, { kind: 'THROW-IN', team: 0, x: 500, y: 170 });
    assert.equal(combinationShotBonus(m, 0), 0);
    assert.ok(m.players.every(p => p.oneTwo === null));
  }
});
test('passer runs into space without teleporting, and the return ball ends that run', () => {
  const m = live(), passer = m.players[0], receiver = m.players[2];
  passBall(m, passer, receiver);
  const run = giveAndGoTarget(m, passer); assert.ok(run.x > passer.x);
  const before = { x: passer.x, y: passer.y };
  moveTeamAI(m, .02);
  assert.ok(passer.x > before.x && passer.x < run.x);
  assert.ok(Math.hypot(passer.x - before.x, passer.y - before.y) < 6);
  m.ball.owner = passer.id; assert.equal(giveAndGoTarget(m, passer), null);
});
test('give-and-go respects switched ends, exhaustion, possession loss and expiration', () => {
  const m = live(), p = m.players[0], receiver = m.players[2];
  m.half = 2; startGiveAndGoRun(m, p, receiver); m.ball.owner = receiver.id;
  assert.ok(giveAndGoTarget(m, p).x < p.x);
  p.stamina = .17; assert.equal(giveAndGoTarget(m, p), null);
  p.stamina = 1; m.ball.owner = 6; assert.equal(giveAndGoTarget(m, p), null);
  m.ball.owner = receiver.id; m.elapsed += 2.5; assert.equal(giveAndGoTarget(m, p), null);
  startGiveAndGoRun(m, m.players[4], receiver); assert.equal(m.players[4].oneTwo, null);
});
test('flight guide uses the real integrator, is bounded and never mutates live state', () => {
  const m = live(); shootBall(m, .8, { x: 886, y: 305 });
  const before = JSON.stringify(m.ball), points = predictShotFlight(m.ball), flight = { ...m.ball };
  assert.equal(JSON.stringify(m.ball), before);
  assert.ok(points.length > 3 && points.length <= 17);
  for (let i = 0; i < 3; i++) advanceBall(flight, 1 / 60);
  assert.deepEqual(points[1], { x: flight.x, y: flight.y, z: flight.z });
  assert.ok(points.some(p => p.z > 10));
  m.ball.owner = 0; assert.deepEqual(predictShotFlight(m.ball), []);
  passBall(m); assert.equal(m.ball.shot, null); assert.deepEqual(predictShotFlight(m.ball), []);
});
test('carried routes are sampled, bounded and snapshotted rather than invented straight lines', () => {
  const m = live(), p = m.players[0];
  recordCarriedBallPath(m.ball, p);
  p.x += 3; recordCarriedBallPath(m.ball, p);
  assert.equal(m.ball.carryPath.length, 1, 'sub-ten-unit movement does not allocate another point');
  p.y += 15; recordCarriedBallPath(m.ball, p);
  recordFrame(m, .04);
  const frozen = JSON.stringify(m.replay.frames[0].ball.carryPath);
  for (let i = 0; i < 150; i++) { p.x += 11; recordCarriedBallPath(m.ball, p); }
  assert.equal(m.ball.carryPath.length, 96);
  assert.equal(JSON.stringify(m.replay.frames[0].ball.carryPath), frozen);
  const carry = [...m.ball.carryPath, { x: p.x, y: p.y }];
  shootBall(m, .6, { x: p.x + 100, y: p.y });
  assert.deepEqual(m.ball.shot.carryPath, carry);
  assert.deepEqual(m.ball.carryPath, []);
});
console.log(`${passed} combination tests passed`);
