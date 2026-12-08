import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const root = resolve(import.meta.dirname, '..');
const { chromium } = createRequire('/home/choo2/.cache/plannet-stats-visible-verify/node_modules/entry.cjs')('playwright');
const artifacts = process.argv[2]; mkdirSync(artifacts, { recursive: true });
const server = createServer((req, res) => {
  const name = new URL(req.url, 'http://local').pathname;
  const file = resolve(root, 'game', '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(resolve(root, 'game') + '/')) { res.writeHead(403).end(); return; }
  try { res.setHeader('Content-Type', { '.js':'text/javascript', '.css':'text/css', '.html':'text/html' }[extname(file)]); res.end(readFileSync(file)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
const errors = [];
try {
  browser = await chromium.launch({ headless: true, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (['error','warning'].includes(m.type())) errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith(origin)) errors.push('external ' + r.url()); });
  const time = new Date('2026-12-08T00:00:00Z');
  await page.clock.install({ time }); await page.clock.pauseAt(time);
  await page.goto(origin); await page.clock.runFor(100);
  await page.locator('#penaltyMode').click(); await page.locator('#kickoff').click(); await page.clock.runFor(100);
  const state = () => page.evaluate(() => ({ mode: window.breakwater.mode, shootout: window.breakwater.shootout, score: window.breakwater.score }));
  assert.ok((await state()).shootout);
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(900); await page.keyboard.up('ArrowRight');
  assert.ok((await state()).shootout.aim > .7);
  await page.keyboard.press('p'); const paused = await state(); await page.clock.runFor(2000);
  assert.deepEqual(await state(), paused);
  await page.locator('#resume').click();
  await page.mouse.move(690, 330); await page.mouse.down(); await page.clock.runFor(950);
  await page.screenshot({ path: resolve(artifacts,'penalty-aim.jpg'), type:'jpeg', quality:90 });
  await page.mouse.up(); await page.clock.runFor(100);
  assert.equal((await state()).shootout.phase, 'flight');
  await page.screenshot({ path: resolve(artifacts,'penalty-flight.jpg'), type:'jpeg', quality:90 });
  let playerKicks = 1, keeperInputs = 0;
  for (let i = 0; i < 700; i++) {
    const m = await state(), s = m.shootout;
    if (m.mode === 'ended') break;
    if (s.phase === 'aim' && s.turn === 0) {
      await page.keyboard.down('ArrowRight'); await page.keyboard.down('k');
      await page.clock.runFor(950);
      await page.keyboard.up('ArrowRight'); await page.keyboard.up('k'); playerKicks++;
    } else if (s.phase === 'flight' && s.turn === 1 && !s.committed) {
      await page.keyboard.press(s.shot.x < -.3 ? 'a' : s.shot.x > .3 ? 'd' : 'w'); keeperInputs++;
    }
    await page.clock.runFor(150);
  }
  const final = await state();
  assert.equal(final.mode, 'ended'); assert.notEqual(final.shootout.winner, null);
  assert.deepEqual(final.score, final.shootout.kicks.map(k => k.filter(Boolean).length));
  assert.ok(playerKicks >= 3 && keeperInputs >= 3);
  assert.ok(final.shootout.history.some(k => k.goal));
  assert.ok(final.shootout.history.some(k => k.saved || !k.goal));
  await page.screenshot({ path: resolve(artifacts,'penalty-result.jpg'), type:'jpeg', quality:90 });
  await page.locator('#rematch').click(); await page.clock.runFor(100);
  assert.deepEqual((await state()).score, [0,0]);
  await page.keyboard.press('p'); await page.locator('#pauseHome').click(); await page.clock.runFor(100);
  assert.equal(await page.locator('#menu').isVisible(), true);
  assert.deepEqual(errors, []);
  writeFileSync(resolve(artifacts,'shootout-report.json'), JSON.stringify({ final, playerKicks, keeperInputs, errors }, null, 2));
  console.log(JSON.stringify({ result:'PASS', score:final.score, kicks:final.shootout.kicks.map(k=>k.length), playerKicks, keeperInputs, errors }));
} finally { if (browser) await browser.close(); await new Promise(ok=>server.close(ok)); }
