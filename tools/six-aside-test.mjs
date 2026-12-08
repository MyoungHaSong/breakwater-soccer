import assert from 'node:assert/strict';
import { createMatch } from '../game/modes/quick.js';
import { startMatch } from '../game/modes/kickoff.js';
import { resetKickoff } from '../game/sim/reset-kickoff.js';
import { passBall } from '../game/sim/passing.js';
import { recoverOrSaveBall } from '../game/sim/reception.js';
import { advanceBall } from '../game/sim/ball-flight.js';
import { moveTeamAI } from '../game/ai/team-shape.js';
import { separatePlayers } from '../game/sim/collisions.js';
import { CLUBS } from '../game/clubs/roster.js';

let count = 0;
function test(name, fn) { fn(); count++; console.log('PASS ' + name); }
function live(club = 0) { const m = createMatch(712, { club, opponent: (club + 1) % 4 }); startMatch(m); return m; }

test('all crews field six named players and kickoff selects the correct side by role', () => {
  for (let club = 0; club < CLUBS.length; club++) {
    const m = live(club);
    assert.equal(m.players.length, 12);
    assert.ok(m.players.every((p, id) => p.id === id && p.name && Number.isInteger(p.number)));
    for (const team of [0, 1]) {
      assert.equal(m.players.filter(p => p.team === team && !p.keeper).length, 5);
      assert.equal(m.players.filter(p => p.team === team && p.keeper).length, 1);
      resetKickoff(m, team);
      assert.equal(m.players[m.ball.owner].team, team);
      assert.equal(m.players[m.ball.owner].slot, 0);
    }
  }
});
test('new midfielders can make and receive genuine passes on both teams', () => {
  for (const team of [0, 1]) {
    const m = live(), passer = m.players.find(p => p.team === team && p.slot === 5);
    const receiver = m.players.find(p => p.team === team && p.slot === 2);
    for (const p of m.players) p.cooldown = 10;
    Object.assign(passer, { x: 350, y: 250 });
    Object.assign(receiver, { x: 470, y: 250, vx: 0, vy: 0, cooldown: 0 });
    m.ball.owner = passer.id;
    assert.ok(passBall(m, passer, receiver));
    for (let i = 0; i < 120 && m.ball.owner < 0; i++) {
      advanceBall(m.ball, 1 / 120); recoverOrSaveBall(m);
    }
    assert.equal(m.ball.owner, receiver.id); assert.equal(passer.completed, 1);
    assert.equal(m.passes[team], 1);
    assert.ok(m.combinations[team].players.includes(passer.id));
  }
});
test('box-to-box support occupies an opposite central lane rather than crowding the carrier', () => {
  const m = live(), mid = m.players[5], carrier = m.players[0];
  carrier.y = 380;
  const y = mid.y;
  moveTeamAI(m, .1);
  assert.ok(mid.y < y && Math.hypot(mid.x - carrier.x, mid.y - carrier.y) > 40);
});
test('support give-and-go conserves a tired runner while fresh legs can sprint', () => {
  const changes = [];
  for (const stamina of [.3, .9]) {
    const m = live(), passer = m.players[0];
    passer.stamina = stamina;
    passBall(m, passer, m.players[2]); moveTeamAI(m, .1);
    changes.push(passer.stamina - stamina);
  }
  assert.ok(changes[0] >= 0, 'tired AI support recovers instead of sprinting');
  assert.ok(changes[1] < 0, 'fresh AI support spends stamina to run');
});
test('wider collision spacing separates coincident players and remains in bounds', () => {
  const m = live(), a = { ...m.players[0], x: 480, y: 325 }, b = { ...m.players[6], x: 480, y: 325 };
  separatePlayers([a, b]); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 25.9);
  assert.ok(a.x >= 100 && b.x <= 860);
});
console.log(`${count} six-aside tests passed`);
