import assert from 'node:assert/strict';
import { createMatch } from '../game/modes/quick.js';
import { startMatch } from '../game/modes/kickoff.js';
import { shootBall } from '../game/sim/shooting.js';
import { passBall } from '../game/sim/passing.js';
import { recoverOrSaveBall } from '../game/sim/reception.js';
import { scoreGoal } from '../game/sim/goal.js';
import { recordShotOnTarget } from '../game/sim/shot-on-target.js';
import { averageOutfieldStamina } from '../game/ui/controls.js';

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS ' + name); }
function live() { const m = createMatch(); startMatch(m); return m; }
function keeperReceives(m, defendingTeam) {
  for (const p of m.players) p.cooldown = 10;
  const keeper = m.players.find(p => p.team === defendingTeam && p.keeper);
  keeper.cooldown = 0;
  Object.assign(m.ball, { x: keeper.x, y: keeper.y, z: 3, vx: 300, vy: 0, lock: 0 });
  recoverOrSaveBall(m); assert.equal(m.ball.owner, keeper.id);
}

test('taking a shot alone never claims that it was on target', () => {
  const m = live(); shootBall(m, .5, { x: 886, y: 190 });
  assert.equal(m.shots[0], 1); assert.equal(m.shotsOnTarget[0], 0);
});
test('a keeper claiming a real shot records one on-target attempt, not two', () => {
  const m = live(); shootBall(m, .5); keeperReceives(m, 1);
  assert.deepEqual(m.shotsOnTarget, [1, 0]); assert.equal(m.saves[1], 1);
  recoverOrSaveBall(m); assert.equal(recordShotOnTarget(m, 0), false);
  assert.deepEqual(m.shotsOnTarget, [1, 0]);
});
test('a fast pass claimed by the keeper is not a shot on target', () => {
  const m = live(); passBall(m, m.players[0], m.players[2]); keeperReceives(m, 1);
  assert.equal(m.saves[1], 1); assert.deepEqual(m.shotsOnTarget, [0, 0]);
});
test('a scored shot counts once and an own goal does not invent an opposing shot', () => {
  const m = live(); shootBall(m, .5); scoreGoal(m, 0);
  assert.deepEqual(m.shotsOnTarget, [1, 0]); assert.equal(recordShotOnTarget(m, 0), false);
  const ownGoal = live(); shootBall(ownGoal, .5, { x: 74, y: 325 }); scoreGoal(ownGoal, 1);
  assert.deepEqual(ownGoal.score, [0, 1]); assert.deepEqual(ownGoal.shotsOnTarget, [0, 0]);
});
test('opponent on-target shots stay attributed to the opponent', () => {
  const m = live(); m.ball.owner = 6; shootBall(m, .6, null, m.players[6]); keeperReceives(m, 0);
  assert.deepEqual(m.shotsOnTarget, [0, 1]); assert.deepEqual(m.shots, [0, 1]);
});
test('team stamina averages outfield players, not keepers or the other team', () => {
  const m = live(), levels = [1, .8, .6, .4, .2];
  m.players.filter(p => p.team === 0 && !p.keeper).forEach((p, i) => { p.stamina = levels[i]; });
  m.players.find(p => p.team === 0 && p.keeper).stamina = 0;
  assert.ok(Math.abs(averageOutfieldStamina(m, 0) - .6) < 1e-10);
  assert.equal(averageOutfieldStamina(m, 1), 1);
});
console.log(`${passed} HUD telemetry tests passed`);
