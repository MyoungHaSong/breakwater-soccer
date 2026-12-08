import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { project } from '../game/stadium/perspective.js';

const root = resolve(import.meta.dirname, '..');
const artifacts = resolve(process.argv[2]);
mkdirSync(artifacts, { recursive: true });
const { chromium } = createRequire('/home/choo2/.cache/plannet-stats-visible-verify/node_modules/entry.cjs')('playwright');
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://local').pathname;
  const file = resolve(root, 'game', '.' + (path === '/' ? '/index.html' : path));
  if (!file.startsWith(resolve(root, 'game') + '/')) { res.writeHead(403).end(); return; }
  try {
    res.setHeader('Content-Type', { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[extname(file)]);
    res.end(readFileSync(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
const errors = [], scenarios = [];
let browser;
try {
  browser = await chromium.launch({ headless: true, args: ['--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (['warning', 'error'].includes(message.type())) errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith(origin)) errors.push(request.url()); });
  const time = new Date('2026-12-08T00:00:00Z');
  await page.clock.install({ time }); await page.clock.pauseAt(time);
  const state = () => page.evaluate(() => {
    const m = window.breakwater;
    return { mode: m.mode, time: m.time, restart: m.restart, score: m.score, ball: m.ball, counts: m.restartCounts };
  });
  for (const [kind, target] of [['CORNER', { x: 75, y: 210 }], ['GOAL KICK', { x: 885, y: 210 }], ['THROW-IN', { x: 480, y: 130 }]]) {
    await page.goto(origin); await page.clock.runFor(100);
    await page.locator('#kickoff').click(); await page.clock.runFor(100);
    const aim = project(target.x, target.y);
    await page.mouse.move(aim.x, aim.y); await page.mouse.down(); await page.clock.runFor(350); await page.mouse.up();
    for (let i = 0; i < 120 && !(await state()).restart; i++) await page.clock.runFor(30);
    const setup = await state();
    writeFileSync(resolve(artifacts, `${kind.replaceAll(' ', '-')}-state.json`), JSON.stringify(setup, null, 2));
    assert.equal(setup.restart?.kind, kind, 'real mouse kick produces the correct line decision');
    assert.equal(setup.restart.team, 1);
    await page.screenshot({ path: resolve(artifacts, `${kind.replaceAll(' ', '-')}.jpg`), type: 'jpeg', quality: 90 });
    await page.keyboard.press('j'); await page.mouse.click(480, 325, { button: 'right' });
    assert.deepEqual((await state()).restart, setup.restart, 'human cannot steal opponent restart');
    await page.clock.runFor(2300);
    const taken = await state();
    assert.equal(taken.restart, null, 'AI takes the restart');
    assert.equal(taken.counts[kind], 1);
    assert.ok(taken.time < setup.time);
    assert.deepEqual(taken.score, [0, 0], 'wide and overline kicks do not score');
    scenarios.push({ kind, setup, taken });
  }
  assert.deepEqual(errors, []);
  writeFileSync(resolve(artifacts, 'report.json'), JSON.stringify({ scenarios, errors }, null, 2));
  console.log(JSON.stringify({ result: 'PASS', restarts: scenarios.map(s => s.kind), errors }));
} finally {
  if (browser) await browser.close();
  await new Promise(ok => server.close(ok));
}
