/* npm run gallery: opens the gallery from the files here, tries every button, and says what went wrong. SHOTS=<folder> keeps pictures. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const ROOT = fileURLToPath(new URL('../../docs/', import.meta.url)), shots = process.env.SHOTS, UNDER = '/flag-texture-packs/';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp' };
/* a small web server that shows docs/ under the same path as the public page; anything outside that path is missing, as it is there */
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split(/[?#]/)[0]), f = path.join(ROOT, u.slice(UNDER.length) || 'index.html');
  if (!u.startsWith(UNDER) || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'text/plain' }); a.end(fs.readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const HOME = `http://127.0.0.1:${server.address().port}${UNDER}`;
const browser = await chromium.launch();
async function open(width, height, mark = false) {
  const c = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, permissions: ['clipboard-write', 'clipboard-read'] }), bad = [];
  await c.route('**/*', (r) => {
    const u = r.request().url().split('#')[0]; if (u.startsWith(HOME)) return r.continue();
    if (/\/textures\/$/.test(u)) return r.fulfill({ contentType: 'text/html', body: 'the game' });
    bad.push(u); return r.abort();
  });
  if (mark) await c.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.packScript = '1'; }));
  const page = await c.newPage(); page.on('pageerror', (e) => bad.push(String(e))); page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  await page.goto(HOME); await page.waitForSelector('body[data-ready]');
  return { c, page, bad, wide: () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth) };
}
const { packs } = JSON.parse(fs.readFileSync(path.join(ROOT, 'packs.json')));
const start = packs.findIndex((p) => p.id === 'waffle'), second = packs[(start + 1) % packs.length].id;
try {
  for (const [w, h] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const { c, page, bad, wide } = await open(w, h), shot = (name, of = page) => shots && of.screenshot({ path: `${shots}/${name}-${w}.png` });
    assert.equal(await page.locator('.card').count(), packs.length);
    assert.ok((await wide()) <= 0, `nothing is wider than the window at ${w}`);
    await page.waitForTimeout(1500); await shot('top');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43).map((b) => b.textContent)), [], 'every button is large enough for a finger');
    await page.getByRole('button', { name: 'Next pack' }).click(); await page.waitForSelector(`body[data-ready=${second}]`);
    for (let i = 0; i < 3; i++) { await page.click('#map'); await page.waitForTimeout(150); }
    const picture = () => page.evaluate(() => document.getElementById('field').toDataURL());
    await page.keyboard.down('ArrowRight'); const a = await picture(); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight'); assert.ok((await picture()) !== a, 'the field moves');
    await page.click('#wear'); assert.ok(await page.locator('#how').isVisible(), 'without the script the page shows how'); await shot('how');
    await page.click('#copy'); await page.waitForTimeout(100);
    const nine = (await page.evaluate(() => navigator.clipboard.readText())).split('\n'); assert.equal(nine.length, 9); assert.equal(nine[0], `${HOME}packs/${second}/tiles.png`);
    await page.getByRole('button', { name: 'Close' }).click();
    await page.locator('#tags button', { hasText: 'Pixel art' }).click(); assert.equal(await page.locator('.card:visible').count(), packs.filter((p) => p.tags.includes('pixel')).length);
    await page.locator('#tags button', { hasText: 'All' }).click(); await page.locator('#cards').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await shot('cards');
    await page.click('#lucky'); await page.waitForSelector('body[data-ready=own]'); await page.fill('#c-wall', '#d9a441'); await page.fill('#c-floor', '#16222e'); await page.waitForTimeout(300);
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#save')]); assert.equal(d.suggestedFilename(), 'my-pack.zip'); if (shots) await d.saveAs(`${shots}/my-pack-${w}.zip`);
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await shot('own');
    assert.deepEqual(bad, []); await c.close();
  }
  {
    const { c, page } = await open(1280, 800, true), [game] = await Promise.all([c.waitForEvent('page'), page.click('#wear')]);
    await game.waitForLoadState(); assert.match(game.url(), /\/textures\/#pack=waffle$/);
    assert.equal(await game.evaluate(() => new URL(document.referrer).origin), new URL(HOME).origin, 'the script can see that the gallery sent the player');
    await c.close();
  }
  console.log('The gallery works.');
} finally { await browser.close(); server.close(); }
