/* npm run gallery: opens the gallery from the files here, tries every button, and says what went wrong. SHOTS=<folder> keeps pictures.
   The packs by other makers come from their public repository, so this needs the internet. */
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
const THEIRS = /const THEIRS = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'mix.js'), 'utf8'))[1];
const browser = await chromium.launch();
async function open(width, height, mark = '', hash = '') {
  const c = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, permissions: ['clipboard-write', 'clipboard-read'] }), bad = [];
  await c.route('**/*', (r) => {
    const u = r.request().url().split('#')[0]; if (u.startsWith(HOME) || u.startsWith(THEIRS)) return r.continue();
    if (/\/textures\/$/.test(u)) return r.fulfill({ contentType: 'text/html', body: 'the game' });
    bad.push(u); return r.abort();
  });
  if (mark) await c.addInitScript((v) => addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.packScript = v; }), mark);
  const page = await c.newPage(); let bytes = 0, count = 0; page.on('response', async (r) => { count++; bytes += Number(r.headers()['content-length'] ?? 0) || await r.body().then((b) => b.length, () => 0); }); page.on('pageerror', (e) => bad.push(String(e))); page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  await page.goto(HOME + hash); await page.waitForSelector('body[data-ready]');
  return { c, page, bad, load: () => [bytes, count], wide: () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth) };
}
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f))).packs, ours = read('packs.json'), theirs = read('theirs.json'), many = ours.length + theirs.length;
const ready = (page) => page.evaluate(() => document.body.dataset.ready), settle = (page, was) => page.waitForFunction((w) => document.body.dataset.ready !== w, was, { timeout: 20000 });
const clip = (page) => page.evaluate(() => navigator.clipboard.readText());
try {
  for (const [w, h] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const { c, page, bad, wide, load } = await open(w, h), shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}-${w}.png` }); };
    await page.waitForTimeout(1500); await shot('top'); const [bytes, count] = load(); console.log(`${w}: first view ${Math.round(bytes / 1024)} kB in ${count} files`); assert.ok(bytes < 400e3, 'the first view is under 400 kB');
    assert.equal(await page.locator('#cards .card').count(), many); assert.ok((await wide()) <= 0, `nothing is wider than the window at ${w}`);
    /* zoom: near, the whole map, kept */
    if (w !== 390) { await page.mouse.move(w / 2, h / 2 - 80); for (let i = 0; i < 25; i++) await page.mouse.wheel(0, -120); await page.waitForTimeout(1200); await shot('near'); assert.ok(await page.locator('#nearer').isDisabled()); assert.equal(await page.evaluate(() => scrollY), 0); }
    for (let i = 0; i < 16 && await page.locator('#farther').isEnabled(); i++) await page.click('#farther'); assert.ok(await page.locator('#farther').isDisabled()); await page.waitForTimeout(1200); await shot('whole'); assert.equal(await page.evaluate(() => localStorage.getItem('flag-packs-zoom')), 'all');
    /* one click on a piece in the running field opens its strip: here a boost */
    if (w === 1366) {
      /* the hint goes away with the first strip, and the field moves a little: so open one first */
      await page.locator('#chips button').first().click(); await page.keyboard.press('Escape'); await page.waitForTimeout(1200);
      const at = await page.evaluate(async () => { const f = document.getElementById('field'), r = f.getBoundingClientRect(), found = {}; for (let y = 110; y < r.height - 200; y += 22) for (let x = 200; x < r.width - 200; x += 22) { f.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + x, clientY: r.top + y, pointerType: 'mouse' })); await new Promise(requestAnimationFrame); const t = document.getElementById('tip').textContent.replace('Swap: ', ''); found[t] ??= [r.left + x, r.top + y]; } return found; });
      console.log(`${w}: pieces named under the mouse: ${Object.keys(at).join(', ')}`);
      for (const k of ['boosts', 'walls', 'floor', 'flags', 'bombs']) { assert.ok(at[k], `${k} can be pointed at`); await page.mouse.click(...at[k]); await page.waitForSelector('#picker:not([hidden])'); const got = (await page.locator('#picker-name').textContent()).toLowerCase(); assert.ok(got === k || got === 'balls', `${k} was pressed, ${got} opened`); /* the ball may just roll over it */ await page.keyboard.press('Escape'); await page.waitForTimeout(1200); }
    }
    for (const [n, name] of ['Walls', 'Floor', 'Team tiles', 'Gates', 'Buttons', 'Bombs', 'Spikes', 'Power-ups', 'Flags', 'Balls', 'Boosts', 'Portals', 'Splats'].entries()) {
      const was = await ready(page); await page.locator('#chips button').nth(n).click(); assert.equal(await page.locator('#picker-name').textContent(), name);
      const p = theirs[(n * 7 + 3) % theirs.length]; await page.fill('#picker-find', p.name); const thumb = page.locator('.thumb:visible').first(); await thumb.click(); await settle(page, was);
      if (n === 0 || n === 10) { await page.fill('#picker-find', ''); await page.waitForTimeout(1500); await shot(`strip-${name}`); }
    }
    await page.click('#picker-close'); await page.evaluate(() => localStorage.setItem('flag-packs-zoom', '1')); await page.waitForTimeout(400); await shot('mixed');
    const mix = await ready(page), parts = mix.split('.'); assert.equal(parts.length, 13); assert.ok(parts.every((id, n) => id === theirs[(n * 7 + 3) % theirs.length].id), 'each piece comes from the pack chosen for it');
    await page.click('#link'); await page.waitForTimeout(100); const link = await clip(page); assert.equal(link, `${HOME}#mix=${mix}`);
    { const o = await open(w, h, '', `#mix=${mix}`); await o.page.waitForTimeout(300); assert.equal(await ready(o.page), mix, 'the link brings the whole mix'); assert.deepEqual(o.bad, []); await o.c.close(); }
    await page.click('#undo'); await settle(page, mix); assert.notEqual(await ready(page), mix); assert.equal((await ready(page)).split('.')[12], 'waffle', 'Undo takes the last piece back');
    for (let i = 0; i < 6; i++) { const was = await ready(page); await page.click('#surprise'); await settle(page, was); await page.waitForTimeout(150); await page.evaluate(() => scrollTo(0, 0)); if (i < 4) await shot(`surprise${i}`); }
    const [zip] = await Promise.all([page.waitForEvent('download'), page.click('#nine')]); assert.equal(zip.suggestedFilename(), 'my-mix.zip');
    const inside = fs.readFileSync(await zip.path()).toString('latin1'); assert.equal((inside.match(/PK\x01\x02/g) ?? []).length, 11); assert.match(inside, /Walls: .+ by .+/); if (shots) await zip.saveAs(`${shots}/my-mix-${w}.zip`);
    await page.locator('#mix').scrollIntoViewIfNeeded(); await shot('list');
    await page.evaluate(() => scrollTo(0, 0)); await page.click('#wear'); assert.match(await page.locator('#wish').textContent(), /as soon as the script is there/); await page.waitForTimeout(800); await shot('setup');
    await page.evaluate(() => scrollTo(0, 0));
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button, select, input:not([type=checkbox])')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43).map((b) => b.outerHTML.slice(0, 80))), [], 'everything to press is large enough for a finger');
    /* a finger or the mouse on the field itself */
    const box = await page.locator('#field').boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + 110); await page.waitForSelector('#picker:not([hidden])'); await page.keyboard.press('Escape'); assert.ok(await page.locator('#picker').isHidden());
    const picture = () => page.evaluate(() => document.getElementById('field').toDataURL());
    await page.keyboard.down('ArrowRight'); const a = await picture(); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight'); assert.ok((await picture()) !== a, 'the field moves');
    /* favorites: two packs and a mix, still there after a new start of the page */
    for (const id of ['Classic', 'Waffle', 'Bold']) await page.locator('.card').filter({ has: page.locator('strong', { hasText: new RegExp(`^${id}$`) }) }).locator('.star').click();
    if (!(await ready(page)).includes('.')) { const was = await ready(page); await page.click('#surprise'); await settle(page, was); } await page.click('#like');
    await page.reload(); await page.waitForSelector('body[data-ready]'); const first = page.locator('#kinds button').first(); assert.equal(await first.textContent(), 'Favorites (4)'); await first.click(); assert.equal(await page.locator('.card:visible').count(), 4);
    await page.locator('#kinds').scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); await shot('favorites');
    await page.check('#only-liked'); for (let i = 0; i < 4; i++) { const was = await ready(page); await page.click('#surprise'); await page.waitForTimeout(700); assert.ok((await ready(page)).split('.').every((id) => ['_classic', 'waffle', '_bold'].includes(id)), 'only favorites'); } await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await shot('only');
    await page.locator('#saved .star').click(); assert.equal(await page.locator('.card:visible').count(), 3); await page.locator('#kinds button', { hasText: 'All packs' }).click();
    /* finding */
    await page.fill('#find', 'luckyspammer'); assert.equal(await page.locator('.card:visible').count(), 2); await page.fill('#find', 'zzzz'); assert.ok(await page.locator('#none').isVisible()); await page.fill('#find', '');
    await page.selectOption('#maker', 'MagicPigeon'); assert.equal(await page.locator('.card:visible').count(), theirs.filter((p) => p.maker === 'MagicPigeon').length); await page.selectOption('#maker', '');
    for (const [words, tag] of [['Dark', 'dark'], ['Light', 'day'], ['Flat', 'flat'], ['Painted', 'painted'], ['Neon', 'neon'], ['Pixel art', 'pixel']]) { await page.locator('#tags button', { hasText: words }).click(); assert.equal(await page.locator('.card:visible').count(), [...ours, ...theirs].filter((p) => p.tags.includes(tag)).length); }
    await page.locator('#tags button', { hasText: 'Neon' }).click(); await page.locator('#cards').scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await shot('cards'); await page.locator('#tags button', { hasText: 'Every look' }).click();
    for (const k of JSON.parse(fs.readFileSync(path.join(ROOT, 'categories.json'))).categories) { await page.locator('#kinds button', { hasText: k.name }).click(); assert.equal(await page.locator('.card:visible').count(), [...ours, ...theirs].filter((p) => p.in.includes(k.id)).length, k.name); } await page.locator('#kinds button', { hasText: 'All packs' }).click();
    /* every card draws its picture */
    if (w === 1366) {
      const tall = await page.evaluate(() => document.body.scrollHeight); for (let y = 0; y < tall; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(120); } await page.waitForTimeout(4000);
      const empty = await page.evaluate(() => [...document.querySelectorAll('#cards .card')].filter((c) => { const v = c.querySelector('canvas'); if (!v) return !c.querySelector('img').naturalWidth; return !v.getContext('2d').getImageData(320, 200, 1, 1).data[3]; }).map((c) => c.querySelector('strong').textContent));
      assert.deepEqual(empty, [], 'no card is empty'); assert.equal(await page.locator('#cards .card').count(), many, 'all packs load'); if (shots) await page.screenshot({ path: `${shots}/all-${w}.png`, fullPage: true });
    }
    /* painting */
    await page.click('#lucky'); await page.waitForSelector('body[data-ready=mine]'); await page.fill('#c-wall', '#d9a441'); await page.fill('#c-floor', '#16222e'); await page.waitForTimeout(300);
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#save')]); assert.equal(d.suggestedFilename(), 'my-pack.zip');
    assert.ok((await wide()) <= 0); assert.deepEqual(bad, []); await c.close();
  }
  /* with the script: one press, and favorites travel both ways. The script's own code runs here with a stand-in for the manager's store */
  {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 } }), code = fs.readFileSync(path.join(ROOT, 'script/use-packs.user.js'), 'utf8').replace(/const BASE = '[^']+'/, `const BASE = '${HOME}'`);
    await c.addInitScript({ content: `{ const all = () => JSON.parse(localStorage.getItem('stand-in') ?? '{}'); window.GM_getValue = (k, none) => all()[k] ?? none; window.GM_setValue = (k, v) => localStorage.setItem('stand-in', JSON.stringify({ ...all(), [k]: v })); }\n${code}` });
    const page = await c.newPage(); await page.goto(HOME); await page.waitForSelector('#ready:not([hidden])'); assert.ok(await page.locator('#steps').isHidden()); assert.match(await page.locator('#on-now').textContent(), /Your own textures/);
    await c.route(/\/textures\/$/, (r) => r.fulfill({ contentType: 'text/html', body: 'the game' }));
    const [tab] = await Promise.all([c.waitForEvent('page'), page.click('#wear')]); await tab.waitForURL(/#mix=waffle$/); await tab.close(); assert.match(await page.locator('#on-now').textContent(), /is being saved/); assert.ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('stand-in') ?? '{}').saved)), 'not on before the game said so');
    await page.click('#like'); await page.waitForFunction(() => JSON.parse(localStorage.getItem('stand-in') ?? '{}').liked?.packs.includes('waffle')); await page.locator('#setup').scrollIntoViewIfNeeded(); if (shots) await page.screenshot({ path: `${shots}/ready.png` });
    await page.evaluate(() => localStorage.setItem('stand-in', JSON.stringify({ ...JSON.parse(localStorage.getItem('stand-in')), saved: { mix: 'waffle', name: 'Waffle', at: 1 } }))); await page.reload(); await page.waitForFunction(() => /^Waffle is saved/.test(document.getElementById('on-now').textContent)); assert.equal(await page.locator('#wear').textContent(), 'Put it on again');
    const [last] = await Promise.all([c.waitForEvent('page'), page.click('#back')]); await last.waitForURL(/#back$/); await c.close();
  }
  /* a pack that does not load is left out */
  {
    const { c, page } = await open(1280, 800); await c.route(`${THEIRS}bold/**`, (r) => r.abort());
    await page.fill('#find', 'bold'); await page.locator('#cards').scrollIntoViewIfNeeded(); await page.waitForFunction((n) => document.querySelectorAll('.card').length === n, many - 1); await c.close();
  }
  console.log('The gallery works.');
} finally { await browser.close(); server.close(); }
