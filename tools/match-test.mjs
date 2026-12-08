import assert from 'node:assert/strict';
import { createMatch } from '../game/modes/quick.js';
import { startMatch } from '../game/modes/kickoff.js';
import { stepMatch } from '../game/sim/tick.js';
import { passBall } from '../game/sim/passing.js';
import { shootBall } from '../game/sim/shooting.js';
import { switchPlayer } from '../game/players/switch.js';
import { advanceBall } from '../game/sim/ball-flight.js';
import { FIELD } from '../game/sim/field.js';
import { project, unproject } from '../game/stadium/perspective.js';
import { CLUBS } from '../game/clubs/roster.js';
import { createCup } from '../game/modes/cup.js';
import { recordCupResult } from '../game/modes/cup-results.js';
import { cupStanding } from '../game/modes/cup-standing.js';
import { moveTeamAI } from '../game/ai/team-shape.js';
import { createShootout } from '../game/modes/penalties.js';
import { shootoutWinner } from '../game/modes/penalty-winner.js';
import { releasePenalty } from '../game/sim/penalty-kick.js';
import { divePenalty } from '../game/players/penalty-dive.js';
import { stepShootout } from '../game/sim/penalty-tick.js';
import { replayView } from '../game/fx/replay-view.js';
import { matchHonours } from '../game/ui/honours.js';
import { layoutPlayerLabels } from '../game/ui/player-labels.js';
import { crossedBoundary, boundaryDecision } from '../game/rules/boundary.js';
import { takeRestart } from '../game/rules/restarts.js';
import { resumeSecondHalf } from '../game/rules/halves.js';
import { passChainMarkers } from '../game/fx/pass-chain-arrows.js';
import { closingPresser } from '../game/fx/press-ball-carrier.js';

let passed = 0;
function test(name, fn) { fn(); console.log(`PASS ${name}`); passed++; }
function live() { const m = createMatch(); startMatch(m); return m; }
function frames(m, count, input = {}) { for (let i = 0; i < count; i++) stepMatch(m, input, 1 / 120); }

test('numbered pass markers preserve completed events and separate repeated routes', () => {
  const m = live();
  m.links = [1, 2, 3].map(number => ({ from: { x: 400, y: 220 }, to: { x: 650, y: 410 }, number, life: 10 }));
  const before = JSON.stringify(m), markers = passChainMarkers(m);
  assert.equal(JSON.stringify(m), before);
  assert.deepEqual(markers.map(p => p.link.number), [1, 2, 3]);
  for (const a of markers) for (const b of markers) if (a !== b) {
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 37, 'each pass number is readable');
  }
  m.players[0].completed = 0;
  m.links = []; assert.deepEqual(passChainMarkers(m), [], 'no arrows without completed passes');
});
test('press cue appears only for an opponent actually closing on the carrier', () => {
  const m = live(), p = m.players[5], owner = m.players[0];
  p.x = owner.x + 55; p.y = owner.y; p.vx = -100; p.vy = 0;
  assert.equal(closingPresser(m).p.id, 5);
  p.vx = 100; assert.equal(closingPresser(m), null);
  p.vx = -100; m.restart = { kind: 'CORNER' }; assert.equal(closingPresser(m), null);
  m.restart = null; m.isReplay = true; assert.equal(closingPresser(m), null);
});

test('clustered labels focus at most five action identities and avoid every player', () => {
  const m = live();
  const measure = text => text.length * 13;
  for (const clustered of [false, true]) {
    if (clustered) for (const p of m.players) { p.x = 600 + p.id * 2; p.y = 300 + p.id * 2; }
    m.ball.z = clustered ? 25 : 0;
    const before = JSON.stringify(m);
    const labels = layoutPlayerLabels(m, measure), ball = project(m.ball.x, m.ball.y, m.ball.z);
    assert.equal(JSON.stringify(m), before, 'label layout does not change match state');
    assert.ok(new Set(labels.map(b => b.id)).size <= 5);
    assert.ok(labels.every(b => b.state));
    assert.ok(labels.find(b => b.id === m.ball.owner).state);
    for (const keeper of m.players.filter(p => p.keeper)) assert.ok(labels.some(b => b.id === keeper.id));
    assert.deepEqual(layoutPlayerLabels(m, measure), labels, 'placement is deterministic');
    for (const b of labels) {
      assert.ok(b.x >= 8 && b.x + b.w <= 952 && b.y >= 164 && b.y + b.h <= 502);
      assert.ok(b.w >= measure(b.title) + 16);
      for (const other of labels) if (b !== other) {
        assert.ok(b.x >= other.x + other.w + 14 || b.x + b.w + 14 <= other.x
          || b.y >= other.y + other.h + 14 || b.y + b.h + 14 <= other.y, 'labels have a visible gutter');
      }
      for (const p of m.players) {
        const a = project(p.x, p.y);
        assert.ok(a.x + 19 <= b.x || a.x - 19 >= b.x + b.w || a.y + 6 <= b.y || a.y - 50 >= b.y + b.h);
      }
      assert.ok(ball.x + 18 <= b.x || ball.x - 18 >= b.x + b.w || ball.y + 18 <= b.y || ball.y - 18 >= b.y + b.h);
      const ground = project(m.ball.x, m.ball.y);
      assert.ok(ground.x + 19 <= b.x || ground.x - 19 >= b.x + b.w || ground.y + 12 <= b.y || ground.y - 12 >= b.y + b.h);
    }
  }
  m.freeze = 1; assert.deepEqual(layoutPlayerLabels(m, measure), []);
  m.freeze = 0; m.isReplay = true; assert.deepEqual(layoutPlayerLabels(m, measure), []);
});
test('focused tags track a travelling pass receiver and the real closing presser', () => {
  const m = live(), carrier = m.players[0], receiver = m.players[2], presser = m.players[5];
  presser.x = carrier.x + 55; presser.y = carrier.y; presser.vx = -100; presser.vy = 0;
  let ids = layoutPlayerLabels(m, t => t.length * 12).map(b => b.id);
  assert.ok(ids.includes(presser.id));
  assert.ok(ids.includes(carrier.id));
  passBall(m, carrier, receiver);
  ids = layoutPlayerLabels(m, t => t.length * 12).map(b => b.id);
  assert.ok(ids.includes(receiver.id), 'the actual receiver remains named while the pass travels');
  assert.ok(ids.includes(carrier.id), 'the releasing player remains named during flight');
  assert.ok(ids.length <= 5);
});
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
test('both goals count low crossing balls and high misses leave play without bouncing', () => {
  for (const side of [-1, 1]) {
    const m = live();
    const b = { x: side === 1 ? 859 : 101, y: 325, z: 10, vx: side * 400, vy: 0, vz: 0, lock: 0, spin: 0 };
    let before = { ...b };
    advanceBall(b, 1 / 120);
    assert.deepEqual(boundaryDecision(m, crossedBoundary(before, b)), { kind: 'GOAL', team: side === 1 ? 0 : 1 });
    b.x = side === 1 ? 859 : 101; b.z = 60; b.vx = side * 400;
    before = { ...b }; advanceBall(b, 1 / 120);
    assert.notEqual(boundaryDecision(m, crossedBoundary(before, b)).kind, 'GOAL');
    assert.ok(b.vx * side > 0, 'no invisible pitch walls');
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
  assert.ok(m.replay.playback.length > 0);
  frames(m, 100);
  const view = replayView(m);
  assert.equal(view.isReplay, true);
  assert.notEqual(view.ball, m.ball, 'replay uses recorded coordinates, not live state');
  assert.equal(m.score[0], 1, 'replay never scores twice');
  frames(m, 350);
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
  const m = live(); m.half = 2; m.time = .02; frames(m, 10);
  assert.equal(m.mode, 'ended'); const score = [...m.score];
  assert.equal(shootBall(m), false); frames(m, 1000);
  assert.deepEqual(m.score, score); assert.equal(m.time, 0);
});
test('switch excludes goalkeepers and selects nearest field player', () => {
  const m = live(); m.ball.owner = 5;
  Object.assign(m.ball, { x: m.players[3].x, y: m.players[3].y });
  switchPlayer(m); assert.equal(m.active, 3);
});
test('through pass leads a real runner and is distinct from a feet pass', () => {
  const m = live(), receiver = m.players[2], start = receiver.x;
  passBall(m, m.players[0], receiver, true);
  assert.equal(m.ball.through, true);
  assert.equal(m.throughPasses[0], 1);
  assert.ok(m.ball.destination.x > start + 60);
  frames(m, 30);
  assert.ok(receiver.x > start + 20);
  assert.ok(receiver.stamina < 1);
  assert.ok(m.ball.x !== receiver.x, 'through passes travel rather than teleport');
});
test('hold, wide and press change off-ball behavior', () => {
  const hold = live(), wide = live(), press = live();
  hold.shape[0] = 'hold'; wide.shape[0] = 'wide'; press.shape[0] = 'press';
  for (let i = 0; i < 90; i++) { moveTeamAI(hold, 1 / 120); moveTeamAI(wide, 1 / 120); }
  assert.ok(wide.players[2].y < hold.players[2].y - 5, 'wide creates wider passing lanes');
  for (const m of [hold, press]) {
    m.ball.owner = 5; m.ball.x = 400; m.ball.y = 230;
    m.players[2].x = 350; m.players[2].y = 230;
    m.players[1].x = 340; m.players[1].y = 270;
  }
  for (let i = 0; i < 30; i++) { moveTeamAI(hold, 1 / 120); moveTeamAI(press, 1 / 120); }
  assert.ok(press.players[1].x > hold.players[1].x + 10, 'press commits the anchor instead of leaving it deep');
});
test('chip gains height and curl bends in flight, pass clears curve', () => {
  const lift = live(), chip = live(), curl = live();
  for (const [m, style] of [[lift, 'lift'], [chip, 'chip'], [curl, 'curl']]) {
    shootBall(m, .6, { x: 886, y: 290 }, m.players[0], style);
    for (let i = 0; i < 25; i++) advanceBall(m.ball, 1 / 120);
  }
  assert.ok(chip.ball.z > lift.ball.z + 8);
  assert.ok(Math.abs(curl.ball.y - lift.ball.y) > 3);
  curl.ball.owner = 0; passBall(curl);
  assert.equal(curl.ball.curve, 0);
});
test('cup visits all three rival clubs and computes champion without invented wins', () => {
  for (let club = 0; club < CLUBS.length; club++) {
    const cup = createCup(club);
    assert.equal(new Set([club, ...cup.opponents]).size, 4);
    recordCupResult(cup, [2, 1]); recordCupResult(cup, [1, 1]);
    assert.equal(cupStanding(cup).complete, false);
    recordCupResult(cup, [3, 0]);
    assert.equal(cup.points, 7);
    assert.equal(cupStanding(cup).champion, true);
    assert.throws(() => recordCupResult(cup, [1, 0]), /complete/);
  }
  const cup = createCup();
  for (const score of [[0, 1], [1, 1], [2, 0]]) recordCupResult(cup, score);
  assert.equal(cup.points, 4); assert.equal(cupStanding(cup).champion, false);
  assert.throws(() => createCup(4), /Unknown/);
  assert.throws(() => recordCupResult(createCup(), [-1, 0]), /Invalid/);
});
test('three whole matches stay finite and finish with active opponents', () => {
  for (const seed of [1, 5, 17]) {
    const m = createMatch(seed); startMatch(m);
    for (let i = 0; i < 18000 && m.mode !== 'ended'; i++) {
      if (m.mode === 'halftime') resumeSecondHalf(m);
      if (m.restart?.team === 0) takeRestart(m);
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
test('shootout winner respects early clinches and paired sudden death', () => {
  const s = createShootout();
  s.kicks = [[true, true, true], [false, false, false]]; s.score = [3, 0];
  assert.equal(shootoutWinner(s), 0);
  s.kicks = [Array(6).fill(true), Array(5).fill(true)]; s.score = [6, 5];
  assert.equal(shootoutWinner(s), null);
  s.kicks[1].push(false);
  assert.equal(shootoutWinner(s), 0);
  s.score = [5, 6]; assert.equal(shootoutWinner(s), 1);
});
test('penalty kick flight, dive commitment, pause and result are physical', () => {
  const m = live(); m.shootout = createShootout();
  const s = m.shootout;
  for (let i = 0; i < 100; i++) stepShootout(m, { x: 1, shooting: true }, 1 / 120);
  assert.ok(s.aim > .6 && s.power > .5);
  assert.equal(releasePenalty(m), true); assert.equal(releasePenalty(m), false);
  stepShootout(m, {}, 1 / 120); assert.ok(s.flight > 0 && s.flight < 1);
  m.mode = 'paused'; const age = s.age; stepShootout(m, {}, .03); assert.equal(s.age, age);
  m.mode = 'playing';
  for (let i = 0; i < 300; i++) stepShootout(m, {}, 1 / 120);
  assert.equal(s.kicks[0].length, 1); assert.equal(s.turn, 1);
  assert.equal(divePenalty(m, -1), true); assert.equal(divePenalty(m, 1), false);
  for (let i = 0; i < 400; i++) stepShootout(m, {}, 1 / 120);
  assert.equal(s.kicks[1].length, 1);
  assert.ok(s.history.every(k => Number.isFinite(k.shot.x + k.keeper)));
});
test('complete shootouts finish from real kicks without assigned scores', () => {
  for (const seed of [1, 7, 31]) {
    const m = createMatch(seed); startMatch(m); m.shootout = createShootout();
    for (let i = 0; i < 36000 && m.mode !== 'ended'; i++) {
      const s = m.shootout;
      if (s.turn === 0 && s.phase === 'aim' && s.power >= .7) releasePenalty(m);
      if (s.turn === 1 && s.phase === 'flight') divePenalty(m, Math.sign(s.shot.x));
      stepShootout(m, { x: m.shootout.aim < .77 ? 1 : 0, shooting: true }, 1 / 120);
    }
    assert.equal(m.mode, 'ended');
    assert.notEqual(m.shootout.winner, null);
    assert.deepEqual(m.score, m.shootout.kicks.map(k => k.filter(Boolean).length));
  }
});
test('ratings and player of match are earned by live events', () => {
  const m = live(), target = m.players[2];
  passBall(m, m.players[0], target); frames(m, 80);
  assert.ok(m.players[0].completed >= 1);
  const honours = matchHonours(m);
  assert.ok(honours.players.find(p => p.id === 0).rating > 6);
  assert.equal(honours.star.id, 0);
});
console.log(`${passed} behavioral tests passed`);
