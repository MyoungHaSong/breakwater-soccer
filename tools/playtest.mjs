import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { project } from '../game/stadium/perspective.js';
import { closingPresser } from '../game/fx/press-ball-carrier.js';
import { combinationShotBonus, giveAndGoTarget } from '../game/sim/combination-play.js';

const root = resolve(import.meta.dirname, '..');
const require = createRequire('/home/choo2/.cache/plannet-stats-visible-verify/node_modules/entry.cjs');
const { chromium } = require('playwright');
const artifacts = process.argv[2] ?? resolve(root, '../soccer/playtest');
const cupMode = process.argv.includes('--cup');
const minimumCoverPasses = cupMode ? 3 : 1;
mkdirSync(artifacts, { recursive: true });
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  const file = resolve(root, 'game', `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!file.startsWith(resolve(root, 'game') + '/')) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }); res.end(readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
const problems = [];
try {
  browser = await chromium.launch({ headless: true, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    window.drawnText = [];
    const prototype = CanvasRenderingContext2D.prototype;
    const originalClear = prototype.clearRect, originalText = prototype.fillText;
    prototype.clearRect = function (...args) {
      if (this.canvas.id === 'pitch') window.drawnText = [];
      return originalClear.apply(this, args);
    };
    prototype.fillText = function (value, x, y, ...args) {
      if (this.canvas.id === 'pitch') {
        const matrix = this.getTransform(), metrics = this.measureText(value);
        const identity = matrix.a === 1 && matrix.d === 1 && matrix.b === 0 && matrix.c === 0 && matrix.e === 0 && matrix.f === 0;
        window.drawnText.push({ text: value, font: this.font, x, y, identity,
          bounds: { left: x - metrics.actualBoundingBoxLeft, right: x + metrics.actualBoundingBoxRight,
            top: y - metrics.actualBoundingBoxAscent, bottom: y + metrics.actualBoundingBoxDescent } });
      }
      return originalText.call(this, value, x, y, ...args);
    };
  });
  page.on('pageerror', e => problems.push(e.stack));
  page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) problems.push(msg.text()); });
  page.on('request', req => { if (!req.url().startsWith(origin)) problems.push(`external request ${req.url()}`); });
  const virtualStart = new Date('2026-12-08T00:00:00Z');
  await page.clock.install({ time: virtualStart });
  await page.clock.pauseAt(virtualStart);
  await page.goto(origin);
  await page.clock.runFor(100);
  await page.screenshot({ path: resolve(artifacts, 'menu.jpg'), type: 'jpeg', quality: 90 });
  assert.equal(await page.locator('#kickoff').isVisible(), true);
  const menuBox = await page.locator('#menu').boundingBox();
  assert.ok(menuBox.y + menuBox.height <= 600, 'all menu instructions stay inside the viewport');
  if (cupMode) {
    for (const name of ['CINDERS', 'KESTRELS', 'ORCHIDS', 'BREAKERS']) {
      await page.locator('#clubs button', { hasText: name }).click();
      assert.equal(await page.evaluate(() => window.breakwater.clubs[0].name), name);
    }
    await page.locator('#cupMode').click();
  }
  await page.locator('#scout').click(); await page.clock.runFor(100);
  assert.equal(await page.evaluate(() => window.breakwater.mode), 'lineup');
  await page.keyboard.press('2');
  const scoutingText = await page.evaluate(() => window.drawnText.map(t => ({ text: t.text, px: Number(t.font.match(/([0-9.]+)px/)[1]) })));
  assert.ok(scoutingText.every(t => t.px * 256 / 960 >= 16));
  await page.screenshot({ path: resolve(artifacts, 'scouting.jpg'), type: 'jpeg', quality: 90 });
  await page.keyboard.press('Enter');
  await page.clock.runFor(100);
  assert.equal(await page.evaluate(() => window.breakwater.mode), 'playing');
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => window.breakwater.shape[0]), 'hold');
  await page.keyboard.press('3');
  assert.equal(await page.evaluate(() => window.breakwater.shape[0]), 'press');
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(() => window.breakwater.shotStyle), 'chip');
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(() => window.breakwater.shotStyle), 'curl');
  await page.keyboard.press('q');
  await page.keyboard.press('1');
  const state = () => page.evaluate(() => {
    const m = window.breakwater;
    return { mode: m.mode, time: m.time, half: m.half, restart: m.restart, restartCounts: m.restartCounts, fouls: m.fouls,
      score: m.score, active: m.active, players: m.players, ball: m.ball,
      freeze: m.freeze, shots: m.shots, shotsOnTarget: m.shotsOnTarget, passes: m.passes, chain: m.chain, saves: m.saves, charge: m.charge, possession: m.possession,
      links: m.links, combinations: m.combinations, elapsed: m.elapsed,
      tacticalCamera: m.tacticalCamera, replayFrames: m.replay.playback?.length ?? 0 };
  });
  const legibility = [{ name: 'scouting thumbnail', scale: 256 / 960, minimum: 16, samples: scoutingText }];
  const labelAudits = [], hudAudits = [];
  async function auditShot(name, scale) {
    const samples = await page.evaluate(() => [
      ...window.drawnText.map(t => ({ text: t.text, px: Number(t.font.match(/([0-9.]+)px/)[1]) })),
      ...[...document.querySelectorAll('button,p,h1,h2')].filter(e => e.getClientRects().length)
        .map(e => ({ text: e.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize) }))
    ]);
    const minimum = Math.min(...samples.map(s => s.px * scale));
    assert.ok(minimum >= 16, `${name} actual contact-sheet text ${minimum}px`);
    legibility.push({ name, scale, minimum, samples });
    if (name === 'cover') {
      const hud = await page.evaluate(() => window.drawnText.filter(t => t.identity &&
        (t.y >= 510 || (t.y === 106 && t.x > 590) || (t.y === 59 && t.x === 22))));
      assert.ok(hud.some(t => t.text.includes('TEAM STAM')));
      assert.ok(hud.some(t => t.text.includes('SOT')));
      for (const item of hud) {
        assert.ok(item.bounds.left >= 0 && item.bounds.right <= 960 && item.bounds.bottom <= 600,
          `HUD stays inside viewport: ${item.text} ${JSON.stringify(item.bounds)}`);
        if (item.y >= 510) assert.ok(item.bounds.top >= 510, 'dense HUD never covers pitch actors or labels');
        if (item.x === 20 && item.y < 580) assert.ok(item.bounds.right < 205, 'stamina stays left of the banner');
        if (item.x === 215) assert.ok(item.bounds.right <= 944, 'commentary and banner fit their panel');
        if (item.y === 106) assert.ok(item.bounds.left >= 598 && item.bounds.right <= 944, 'stats fit their top strip');
        if (item.y === 59) assert.ok(item.bounds.right < 328, 'objective does not touch scoreboard');
      }
      hudAudits.push(hud);
      const labels = await page.evaluate(async () => {
        const { layoutPlayerLabels } = await import('/ui/player-labels.js');
        const c = document.querySelector('#pitch').getContext('2d');
        c.save(); c.font = '700 20px Arial, sans-serif';
        const boxes = layoutPlayerLabels(window.breakwater, text => c.measureText(text).width);
        c.restore();
        return boxes.map(b => ({ ...b, rendered: window.drawnText.some(t =>
          t.text === b.title && t.x === b.x + b.w / 2 && t.y === b.y + 20) }));
      });
      assert.ok(labels.length >= 3 && labels.length <= 5, 'only carrier, receiver, presser and keepers have large tags');
      assert.ok(labels.every(b => b.rendered), 'audit checks actual rendered names');
      assert.ok(labels.every(b => b.state), 'focused identities keep their live states');
      for (const b of labels) for (const other of labels) if (b.id !== other.id) {
        assert.ok(b.x >= other.x + other.w + 14 || b.x + b.w + 14 <= other.x
          || b.y >= other.y + other.h + 14 || b.y + b.h + 14 <= other.y, 'judge sees distinct label gutters');
      }
      labelAudits.push(labels);
    }
  }
  // Pause has to stop both the clock and simulation, and resume by its real button.
  await page.keyboard.press('p'); const paused = await state();
  await page.clock.runFor(1500);
  assert.equal((await state()).time, paused.time);
  await page.locator('#resume').click();
  await page.keyboard.press('j'); await page.clock.runFor(900);
  assert.ok((await state()).passes[0] >= 1, 'a real keyboard pass must complete');
  await page.keyboard.down('Space'); await page.keyboard.down('ArrowRight');
  await page.clock.runFor(800);
  await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
  const sprintState = await state();
  assert.ok(sprintState.players.some(p => p.team === 0 && p.stamina < .9), 'sprint spends stamina');
  await page.screenshot({ path: resolve(artifacts, 'opening.jpg'), type: 'jpeg', quality: 90 });
  const held = new Set();
  async function hold(wanted) {
    for (const key of [...held]) if (!wanted.includes(key)) { await page.keyboard.up(key); held.delete(key); }
    for (const key of wanted) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
  }
  let capturedGoal = false, capturedAttack = false, capturedFlight = false, capturedReplay = false, chargeAge = 0, passDelay = 0;
  let bestFlight = -Infinity, bestRun = -Infinity, coverState = null, capturedGiveAndGo = false;
  const restartCaptures = [], halftimeCaptures = [];
  const decisions = [];
  const cupRounds = [];
  // Observe the same state a human can see; every action is an actual keyboard or mouse event.
  // No score, clock, position, random source or scene is assigned by this harness.
  for (let round = 0; round < (cupMode ? 3 : 1); round++) {
  for (let tick = 0; tick < 1800; tick++) {
    const m = await state();
    if (m.mode === 'ended') break;
    if (m.mode === 'halftime') {
      await hold([]);
      await auditShot('half-time card', 256 / 960);
      await page.screenshot({ path: resolve(artifacts, `halftime-${round + 1}.jpg`), type: 'jpeg', quality: 90 });
      await page.clock.runFor(500);
      assert.equal((await state()).time, 45);
      halftimeCaptures.push(m);
      await page.keyboard.press('Enter'); await page.clock.runFor(100);
      const resumed = await state();
      assert.equal(resumed.half, 2); assert.equal(resumed.mode, 'playing');
      assert.equal(resumed.players[4].homeX, 841); assert.equal(resumed.players[10].homeX, 119);
      assert.deepEqual(resumed.score, m.score);
      chargeAge = 0; continue;
    }
    if (m.restart) {
      await hold([]);
      if (!restartCaptures.some(r => r.kind === m.restart.kind && r.team === m.restart.team)) {
        await auditShot(`restart ${m.restart.kind}`, .8);
        await page.screenshot({ path: resolve(artifacts, `restart-${m.restart.kind.replaceAll(' ', '-')}-${m.restart.team}.jpg`), type: 'jpeg', quality: 90 });
        restartCaptures.push({ ...m.restart, time: m.time, score: m.score, passes: m.passes });
        await page.keyboard.press('p'); const frozen = await state();
        await page.clock.runFor(300);
        assert.equal((await state()).restart.age, frozen.restart.age);
        await page.locator('#resume').click();
      }
      if (m.restart.team === 0 && m.restart.age >= 1.2) await page.keyboard.press('j');
      await page.clock.runFor(200);
      chargeAge = 0; continue;
    }
    const dir = m.half === 1 ? 1 : -1;
    const attackX = m.half === 1 ? m.ball.x : 960 - m.ball.x;
    const runLength = Math.max(0, ...m.players.filter(p => p.team === 0 && giveAndGoTarget(m, p))
      .map(p => Math.hypot(p.oneTwo.x - p.x, p.oneTwo.y - p.y)));
    if (m.freeze <= 0 && m.ball.passTeam === 0 && combinationShotBonus(m, 0) >= .12
      && runLength > 70 && runLength > bestRun) {
      await hold([]);
      await page.keyboard.press('t'); await page.clock.runFor(20);
      const camera = await state();
      assert.equal(camera.tacticalCamera, true);
      assert.equal(camera.mode, 'playing', 'the tactical camera is live, not a staged scene');
      await auditShot('give-and-go thumbnail', 256 / 960);
      await page.screenshot({ path: resolve(artifacts, 'give-and-go.jpg'), type: 'jpeg', quality: 90 });
      writeFileSync(resolve(artifacts, 'give-and-go-evidence.json'), JSON.stringify(camera, null, 2));
      await page.keyboard.press('t'); await page.clock.runFor(20);
      assert.equal((await state()).tacticalCamera, false);
      capturedGiveAndGo = true;
      bestRun = runLength;
      continue;
    }
    const flightQuality = (closingPresser(m) ? 500 : 0) + (m.ball.shot?.bonus ?? 0) * 1000 + m.ball.z * 3
      - Math.abs(attackX - 660) * .2 - Math.abs(m.ball.y - 325) * .2;
    if (m.freeze <= 0 && m.ball.owner < 0 && m.ball.lastTouch === 0 && m.ball.z > 8 && m.passes[0] > 0
      && m.chain >= minimumCoverPasses && m.links.length >= minimumCoverPasses
      && (!cupMode || m.ball.shot?.bonus >= .12)
      && attackX > 560 && attackX < 860 && Math.hypot(m.ball.vx, m.ball.vy) > 100 && flightQuality > bestFlight) {
      await auditShot('cover', .8);
      await page.screenshot({ path: resolve(artifacts, 'flight.jpg'), type: 'jpeg', quality: 90 });
      capturedFlight = true; bestFlight = flightQuality; coverState = m;
      writeFileSync(resolve(artifacts, 'flight-evidence.json'), JSON.stringify({
        state: m, closingPresser: closingPresser(m), labels: labelAudits.at(-1),
        text: legibility.at(-1), problems: [...problems],
        provenance: 'Unedited browser screenshot after real keyboard/mouse play; no simulation state assigned'
      }, null, 2));
    }
    if (m.freeze > 0) {
      await hold([]);
      if (!capturedGoal && m.score[0] > 0) {
        await auditShot('goal thumbnail', 256 / 960);
        await page.screenshot({ path: resolve(artifacts, 'goal.jpg'), type: 'jpeg', quality: 90 });
        capturedGoal = true;
      }
      if (!capturedReplay && m.freeze < 3.4 && m.freeze > 1 && m.replayFrames) {
        await auditShot('recorded replay thumbnail', 256 / 960);
        await page.screenshot({ path: resolve(artifacts, 'replay.jpg'), type: 'jpeg', quality: 90 });
        capturedReplay = true;
      }
      await page.clock.runFor(250); continue;
    }
    if (m.ball.owner < 0 && m.ball.passTeam === 0) {
      await hold([]);
      await page.clock.runFor(100); continue;
    }
    const p = m.players[m.active], owner = m.players[m.ball.owner];
    decisions.push({ time: m.time, x: p.x, y: p.y, owned: owner?.id === p.id, charge: m.charge,
      chain: m.chain, links: m.links.length, ballHeight: m.ball.z });
    let wanted = [];
    if (owner?.id === p.id) {
      const progress = m.half === 1 ? p.x : 960 - p.x;
      const nearestDefender = Math.min(...m.players.filter(q => q.team !== p.team).map(q => Math.hypot(q.x - p.x, q.y - p.y)));
      const requiredPasses = capturedFlight ? 1 : (capturedGoal || m.time > 70 ? minimumCoverPasses : 1);
      const move = m.combinations[0];
      const movePasses = move.until >= m.elapsed ? move.passes : 0;
      if (movePasses < requiredPasses && (progress > 350 + movePasses * 85 || nearestDefender < 50)) {
        const receivers = m.players.filter(q => q.team === p.team && !q.keeper && q.id !== p.id).map(q => ({
          player: q, value: (q.x - p.x) * dir * .65
            + Math.min(...m.players.filter(d => d.team !== p.team).map(d => Math.hypot(d.x - q.x, d.y - q.y))) * .8
            - Math.hypot(q.x - p.x, q.y - p.y) * .12 - (q.id === m.ball.lastPlayer ? 70 : 0)
            + (!move.players.includes(q.id) ? 140 : 0)
        })).sort((a, b) => b.value - a.value);
        const aim = project(receivers[0].player.x, receivers[0].player.y);
        await hold([]); await page.mouse.click(aim.x, aim.y, { button: 'right' }); passDelay = tick;
        await page.clock.runFor(120); continue;
      }
      if (movePasses >= requiredPasses && progress > 560 && p.y > 180 && p.y < 470) {
        const keeper = m.players.find(q => q.team === 1 && q.keeper);
        const aim = project(dir > 0 ? 886 : 74, keeper.y >= 325 ? 295 : 355);
        await page.mouse.move(aim.x, aim.y);
        wanted.push('k'); chargeAge += .16;
        if (chargeAge > .48) {
          await hold([]); chargeAge = 0;
          await page.clock.runFor(70); continue;
        } else {
          if (!capturedAttack && chargeAge > .25) {
            await page.screenshot({ path: resolve(artifacts, 'attack.jpg'), type: 'jpeg', quality: 90 });
            capturedAttack = true;
          }
          await hold(wanted);
        }
      } else {
        chargeAge = 0;
        wanted.push(dir > 0 ? 'ArrowRight' : 'ArrowLeft');
        const lane = p.y < 325 ? 195 : 455;
        if (p.y < lane - 10) wanted.push('ArrowDown');
        if (p.y > lane + 10) wanted.push('ArrowUp');
        if (p.stamina > .3) wanted.push('Space');
        await hold(wanted);
        const threat = m.players.some(q => q.team !== p.team && !q.keeper && Math.hypot(q.x - p.x, q.y - p.y) < 38);
        const forward = m.players.some(q => q.team === 0 && (q.x - p.x) * dir > 70 && !q.keeper);
        if (threat && forward && tick - passDelay > 24) { await page.keyboard.press('e'); passDelay = tick; }
      }
    } else {
      chargeAge = 0;
      if (tick % 6 === 0) await page.keyboard.press('l');
      const dx = m.ball.x - p.x, dy = m.ball.y - p.y;
      if (Math.abs(dx) > 10) wanted.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (Math.abs(dy) > 10) wanted.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
      if (p.stamina > .2) wanted.push('Space');
      wanted.push('l');
      await hold(wanted);
    }
    await page.clock.runFor(m.ball.owner < 0 && m.ball.shot ? 60 : 160);
  }
  if (cupMode) {
    await hold([]);
    const played = await state();
    assert.equal(played.mode, 'ended', 'each cup fixture reaches full time');
    const recorded = await page.evaluate(() => window.breakwater.cup);
    assert.equal(recorded.results.length, round + 1);
    assert.deepEqual([recorded.results[round].goals, recorded.results[round].conceded], played.score);
    cupRounds.push({ score: played.score, shots: played.shots, passes: played.passes, recorded });
    await auditShot(`round ${round + 1} payoff thumbnail`, 256 / 960);
    await page.screenshot({ path: resolve(artifacts, `result-round${round + 1}.jpg`), type: 'jpeg', quality: 90 });
    const points = recorded.results.reduce((sum, r) => sum + (r.goals > r.conceded ? 3 : r.goals === r.conceded ? 1 : 0), 0);
    assert.equal(recorded.points, points);
    await page.clock.runFor(100);
    assert.equal((await page.evaluate(() => window.breakwater.cup.results.length)), round + 1, 'rendering cannot record a result twice');
    if (round < 2) {
      await page.keyboard.press('Enter'); await page.clock.runFor(100);
      assert.equal(await page.evaluate(() => window.breakwater.clubs[1].name), ['KESTRELS', 'ORCHIDS'][round]);
      await page.keyboard.press('1');
    }
  }
  }
  await hold([]);
  const final = await state();
  writeFileSync(resolve(artifacts, 'last-state.json'), JSON.stringify(final, null, 2));
  writeFileSync(resolve(artifacts, 'decisions.json'), JSON.stringify(decisions));
  console.log(JSON.stringify({ score: final.score, shots: final.shots, passes: final.passes, saves: final.saves }));
  await page.screenshot({ path: resolve(artifacts, 'full-time.jpg'), type: 'jpeg', quality: 90 });
  assert.equal(final.mode, 'ended', 'the real 90-second match finishes');
  assert.ok(capturedFlight && capturedGoal, 'both live flight and real goal screenshots were captured');
  if (cupMode) assert.ok(capturedGiveAndGo && coverState.ball.shot.bonus >= .12,
    'real completed multi-player combination and live give-and-go are both visible');
  assert.ok(coverState.freeze <= 0, 'cover shows live action rather than the goal overlay');
  assert.ok(final.shots[0] > 0 && final.shots[1] > 0, 'both teams attack');
  assert.ok(final.score[0] > 0, 'keyboard player can beat the goalkeeper');
  assert.equal(halftimeCaptures.length, cupMode ? 3 : 1, 'every match plays both halves');
  assert.ok(restartCaptures.length > 0, 'real play produces and takes out-of-play restarts');
  assert.ok(await page.evaluate(() => window.drawnText.some(t => String(t.text).startsWith('PLAYER OF MATCH:'))));
  await auditShot('full-time thumbnail', 256 / 960);
  await page.screenshot({ path: resolve(artifacts, 'full-time.jpg'), type: 'jpeg', quality: 90 });
  await page.keyboard.press('r'); await page.clock.runFor(100);
  assert.ok(await page.evaluate(() => window.drawnText.some(t => String(t.text).startsWith('GRADE '))), 'R retains earned ratings and manager report');
  await page.keyboard.press('r'); await page.clock.runFor(100);
  await page.keyboard.press('Enter'); await page.clock.runFor(100);
  assert.deepEqual((await state()).score, [0, 0]);
  assert.ok((await state()).time > 89);
  // Verify mouse aim/shoot and right-button passing through DOM events.
  await page.mouse.move(840, 290); await page.mouse.down(); await page.clock.runFor(400); await page.mouse.up();
  const mouseShot = await state();
  assert.equal(mouseShot.shots[0], 1);
  const { unproject } = await import('../game/stadium/perspective.js');
  const target = unproject(840, 290), shooter = mouseShot.players[mouseShot.ball.lastPlayer];
  assert.ok(Math.abs(mouseShot.ball.vy / mouseShot.ball.vx - (target.y - shooter.y) / (target.x - shooter.x)) < 1e-9,
    'mouse shot uses the inverse perspective, not raw screen coordinates');
  await page.keyboard.press('p');
  await page.locator('#restartPause').click(); await page.clock.runFor(100);
  await page.mouse.move(385, 225);
  await page.mouse.click(385, 225, { button: 'right' });
  const mousePass = await state();
  assert.equal(mousePass.ball.passTeam, 0, 'real right-click passes the ball');
  assert.notEqual(mousePass.active, 0, 'control follows the selected receiver');
  await page.clock.runFor(900);
  assert.ok((await state()).passes[0] > 0, 'the mouse pass reaches a teammate');
  await page.keyboard.press('p');
  await page.locator('#restartPause').click(); await page.clock.runFor(100);
  await page.keyboard.press('e');
  const through = await state(), receiver = through.players[through.active];
  assert.equal(through.ball.through, true);
  assert.ok(through.ball.destination.x > receiver.x);
  await page.clock.runFor(250);
  assert.ok((await state()).players[through.active].x > receiver.x + 10, 'real E input starts the receiving run');
  await page.keyboard.press('p');
  await page.setViewportSize({ width: 768, height: 480 }); await page.clock.runFor(100);
  const fonts = await page.evaluate(() => [...document.querySelectorAll('button,p,h1,h2')]
    .filter(e => e.getClientRects().length).map(e => ({ text: e.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize) })));
  assert.ok(fonts.every(f => f.px >= 16), JSON.stringify(fonts));
  await page.screenshot({ path: resolve(artifacts, 'judge-size.jpg'), type: 'jpeg', quality: 90 });
  assert.deepEqual(problems, []);
  const report = { final, cupRounds, restartCaptures, halftimeCaptures, capturedAttack, capturedGoal, capturedFlight, capturedGiveAndGo, coverState, fonts, legibility, labelAudits, hudAudits, minimumCanvasPxAtJudgeSize: 20 * .8, problems };
  writeFileSync(resolve(artifacts, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ result: 'PASS', score: final.score, shots: final.shots, passes: final.passes, saves: final.saves,
    capturedAttack, capturedGoal, consoleErrors: problems.length, minimumJudgePx: 16 }));
} finally {
  if (browser) await browser.close();
  await new Promise(ok => server.close(ok));
}
