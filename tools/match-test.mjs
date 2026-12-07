import assert from 'node:assert/strict';
import { createMatch, startMatch, stepMatch, passBall, shootBall, switchPlayer } from '../game/match.js';
import { advanceBall, FIELD } from '../game/physics.js';
import { project, unproject } from '../game/stadium.js';

let passed = 0;
function test(name, fn) { fn(); console.log(`PASS ${name}`); passed++; }
function live() { const m = createMatch(); startMatch(m); return m; }
function frames(m, count, input = {}) { for (let i = 0; i < count; i++) stepMatch(m, input, 1 / 120); }

test('perspective mouse coordinates invert corners, goal mouths and interior', () => {
  for (const x of [71, 100, 184, 480, 776, 860, 889]) {
    for (const y of [170, 230, 276, 325, 374, 419, 480]) {
      const screen = project(x, y), world = unproject(screen.x, screen.y);
      assert.ok(Math.abs(world.x - x) < 1e-9 && Math.abs(world.y - y) < 1e-9);
      assert.ok(screen.x >= 0 && screen.x <= 960 && screen.y >= 0 && screen.y <= 510);
      assert.ok(project(x, y, 20).y < screen.y, 'a rising ball rises on screen');
    }
  }
  assert.ok(project(860, 480).x > project(860, 170).x, 'near touchline is wider');
});
test('flight trace starts at the kick and remains bounded', () => {
  const m = live(); frames(m, 45);
  assert.ok(m.ball.trail.length > 0);
  shootBall(m, .9, { x: 886, y: 295 });
  assert.equal(m.ball.trail.length, 0, 'no inherited dribble trail after a kick');
  frames(m, 60);
  assert.ok(m.ball.trail.length <= 45);
  assert.ok(m.ball.trail.every(p => Number.isFinite(p.x + p.y + p.z)));
});
test('charged shot rises, travels and releases possession', () => {
  const m = live();
  assert.equal(shootBall(m, .9, { x: 886, y: 295 }), true);
  assert.equal(m.ball.owner, -1);
  const x = m.ball.x;
  frames(m, 15);
  assert.ok(m.ball.x > x + 30);
  assert.ok(m.ball.z > 5);
  assert.equal(m.shots[0], 1);
});
test('pass travels and switches control without teleporting ball', () => {
  const m = live(), target = m.players[2];
  const start = { ...m.ball };
  assert.ok(passBall(m, m.players[0], target));
  assert.equal(m.active, 2);
  assert.equal(m.ball.owner, -1);
  assert.ok(Math.hypot(m.ball.x - start.x, m.ball.y - start.y) < 40);
  frames(m, 80);
  assert.ok(m.passes[0] >= 1, `passes ${m.passes[0]}`);
});
test('stamina is spent by sprint and recharged at rest', () => {
  const m = live(); frames(m, 240, { x: -1, sprint: true });
  const spent = m.players[0].stamina;
  assert.ok(spent < .6);
  frames(m, 120);
  assert.ok(m.players[0].stamina > spent);
});
test('both goals count low crossing balls but not crossbar shots', () => {
  for (const side of [-1, 1]) {
    const b = { x: side === 1 ? 859 : 101, y: 325, z: 10, vx: side * 400, vy: 0, vz: 0, lock: 0, spin: 0 };
    assert.equal(advanceBall(b, 1 / 120), side === 1 ? 0 : 1);
    b.x = side === 1 ? 859 : 101; b.z = 60; b.vx = side * 400;
    assert.equal(advanceBall(b, 1 / 120), -1);
    assert.ok(b.vx * side < 0);
  }
});
test('goal freezes play, celebrates and gives opponents kickoff', () => {
  const m = live();
  Object.assign(m.ball, { owner: -1, x: 858, y: 305, vx: 500, vy: 0, z: 4, vz: 0, lock: .2 });
  frames(m, 1);
  assert.equal(m.score[0], 1);
  assert.ok(m.effects.length > 0);
  const time = m.time;
  frames(m, 100);
  assert.equal(m.time, time);
  frames(m, 200);
  assert.equal(m.ball.owner, 5);
});
test('keeper saves a reachable low shot', () => {
  const m = live();
  frames(m, 60);
  Object.assign(m.ball, { owner: -1, x: 821, y: 325, vx: 300, vy: 0, z: 3, vz: 0, lock: 0, lastTouch: 0 });
  frames(m, 12);
  assert.equal(m.saves[1], 1);
  assert.equal(m.score[0], 0);
});
test('press steals the ball after sustained proximity', () => {
  const m = live(); frames(m, 60); m.ball.owner = 5;
  m.players[5].x = m.players[0].x + 20; m.players[5].think = 10;
  frames(m, 40, { x: 1, press: true });
  assert.equal(m.ball.lastTouch, 0);
});
test('paused match does not move clock or players', () => {
  const m = live(); m.mode = 'paused'; const before = JSON.stringify(m);
  frames(m, 100, { x: 1, sprint: true });
  assert.equal(JSON.stringify(m), before);
});
test('full time ends the match and cannot score afterwards', () => {
  const m = live(); m.time = .02; frames(m, 10);
  assert.equal(m.mode, 'ended'); const score = [...m.score];
  assert.equal(shootBall(m), false); frames(m, 1000);
  assert.deepEqual(m.score, score); assert.equal(m.time, 0);
});
test('switch excludes goalkeepers and selects nearest field player', () => {
  const m = live(); m.ball.owner = 5;
  Object.assign(m.ball, { x: m.players[3].x, y: m.players[3].y });
  switchPlayer(m); assert.equal(m.active, 3);
});
test('three whole matches stay finite and finish with active opponents', () => {
  for (const seed of [1, 5, 17]) {
    const m = createMatch(seed); startMatch(m);
    for (let i = 0; i < 18000 && m.mode !== 'ended'; i++) {
      if (i % 90 === 0 && m.ball.owner === m.active) shootBall(m, .5);
      stepMatch(m, {}, 1 / 120);
      assert.ok(Number.isFinite(m.ball.x + m.ball.y));
      for (const p of m.players) assert.ok(p.x >= FIELD.left && p.x <= FIELD.right && p.stamina >= 0 && p.stamina <= 1);
    }
    assert.equal(m.mode, 'ended');
    assert.ok(m.shots[1] > 0);
    console.log(`  seed ${seed}: ${m.score}, shots ${m.shots}, passes ${m.passes}, saves ${m.saves}`);
  }
});
console.log(`${passed} behavioral tests passed`);
