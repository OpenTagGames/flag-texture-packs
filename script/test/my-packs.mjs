/* npm run my-packs: "My packs" in the gallery. Upload, save, load again, export, delete, undo, import, mix, and the web addresses the game needs.
   Packs by other makers and pictures from outside are answered here, so this needs no internet. SHOTS=<folder> keeps pictures. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const ROOT = fileURLToPath(new URL('../../docs/', import.meta.url)), shots = process.env.SHOTS, UNDER = '/flag-texture-packs/', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'my-packs-'));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp' };
const server = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0]).slice(UNDER.length) || 'index.html'); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'text/plain' }); a.end(fs.readFileSync(f)); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const HOME = `http://127.0.0.1:${server.address().port}${UNDER}`, NINE = ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats', 'gravitywell'];
const pic = (pack, f) => fs.readFileSync(path.join(ROOT, 'packs', pack, `${f}.png`)), file = (name, buffer) => ({ name, mimeType: name.endsWith('.zip') ? 'application/zip' : 'image/png', buffer });
/* the files in a zip, read with this small reader of our own, not with the page's */
function inside(b) { const out = {}; let at = 0; while (b.readUInt32LE(at) === 0x04034b50) { const size = b.readUInt32LE(at + 18), n = b.readUInt16LE(at + 26), from = at + 30 + n + b.readUInt16LE(at + 28); out[b.subarray(at + 30, at + 30 + n).toString()] = b.subarray(from, from + size); at = from + size; } return out; }
const browser = await chromium.launch();
try {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }), bad = [], opened = [];
    await c.route('**/*', (r) => {
      const u = r.request().url().split('#')[0]; if (u.startsWith(HOME) || u.startsWith('blob:')) return r.continue(); const own = NINE.find((f) => u.endsWith(`/${f}.png`));
      if (/\/textures\/$/.test(u)) return r.fulfill({ contentType: 'text/html', body: 'the game' }); if (u.startsWith('https://pictures.example/gone')) return r.fulfill({ status: 404 });
      if (own) return r.fulfill({ contentType: 'image/png', body: pic('waffle', own), headers: { 'access-control-allow-origin': '*' } }); bad.push(u); return r.abort();
    });
    const page = await c.newPage(); page.on('pageerror', (e) => bad.push(String(e.stack ?? e).slice(0, 300))); c.on('page', (p) => p.on('framenavigated', () => opened.push(p.url())));
    const start = async () => { await page.goto(HOME); await page.waitForSelector('body[data-ready]').catch(() => { throw new Error(`the page did not start: ${bad.join(' ')}`); }); }, shot = async (n) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/my-${n}-${w}.png` }); } };
    const says = (t) => page.waitForFunction((x) => !document.getElementById('toast').hidden && document.getElementById('toast-text').textContent.includes(x), t), names = () => page.locator('#my-cards strong').allTextContents(), is = (id) => page.waitForFunction((x) => document.body.dataset.ready.startsWith(x), id);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), get = async (button) => { const [d] = await Promise.all([page.waitForEvent('download'), typeof button === 'string' ? page.click(button) : button.click()]); return [d.suggestedFilename(), fs.readFileSync(await d.path())]; };
    const card = (name) => page.locator('#my-cards .card').filter({ has: page.locator('strong', { hasText: new RegExp(`^${name}$`) }) });
    await start(); await shot('start'); assert.equal(await page.locator('#my-kept').textContent(), 'Your packs are kept in this browser.');
    /* some pictures, names in any case, one of a wrong size, one that is no picture, one with another name */
    await page.setInputFiles('#files', [file('TILES.PNG', pic('blue-reef', 'tiles')), file('Speed Pad Red.png', pic('blue-reef', 'speedpadred')), file('splats.png', pic('blue-reef', 'tiles')), file('portal.png', Buffer.from('no picture')), file('holiday.png', pic('blue-reef', 'tiles'))]);
    await is('draft'); const said = await page.locator('#keep-said').textContent();
    for (const t of ['splats.png is 640 by 440 pixels, but splats must be 240 high', 'portal.png is not a picture', 'holiday.png is none of the nine pictures']) assert.ok(said.includes(t), said);
    assert.match(await page.locator('#keep-gone').textContent(), /^Missing: speedpad, speedpadblue, portal, /); await shot('upload'); assert.ok((await wide()) <= 0);
    await page.selectOption('#keep-from', 'pixel-temple'); await page.fill('#keep-name', 'Test reef'); await page.fill('#keep-maker', 'Someone'); await page.click('#keep-save'); await says('Test reef is in My packs.'); await is('my-'); await shot('saved');
    /* still there after loading the page again */
    await start(); assert.deepEqual(await names(), ['Test reef']); await card('Test reef').locator('.look').click(); await is('my-');
    const [zipName, zip] = await get('#export'), files = inside(zip); assert.equal(zipName, 'Test reef.zip'); assert.deepEqual(Object.keys(files), [...NINE.map((f) => `Test reef/${f}.png`), 'Test reef/pack.json', 'Test reef/makers.txt']);
    assert.ok(files['Test reef/tiles.png'].equals(pic('blue-reef', 'tiles')), 'an uploaded picture keeps every byte'); const about = JSON.parse(files['Test reef/pack.json']); assert.equal(about.name, 'Test reef'); assert.equal(about.maker, 'Someone'); assert.equal(about.from.portals.name, JSON.parse(fs.readFileSync(path.join(ROOT, 'packs.json'))).packs.find((p) => p.id === 'pixel-temple').name); assert.ok(!about.from.walls);
    await card('Test reef').getByRole('button', { name: /^Delete/ }).click(); await says('Test reef is deleted.'); assert.deepEqual(await names(), []); await shot('deleted'); await page.click('#toast-undo'); await says('is back'); assert.deepEqual(await names(), ['Test reef']);
    await card('Test reef').getByRole('button', { name: /^Delete/ }).click(); await says('is deleted'); await start(); assert.deepEqual(await names(), []);
    /* import: twice, so the second gets a number; nothing is overwritten */
    for (const n of ['Test reef', 'Test reef 2']) { await page.setInputFiles('#files', []); await page.evaluate(() => { document.getElementById('files').click = () => {}; document.getElementById('import').click(); }); await page.setInputFiles('#files', [file(zipName, zip)]); await says(`${n} is in My packs.`); }
    assert.deepEqual((await names()).sort(), ['Test reef', 'Test reef 2']); await card('Test reef').locator('.look').click(); await is('my-');
    const again = inside((await get('#export'))[1]); for (const f of NINE) assert.ok(again[`Test reef/${f}.png`].equals(files[`Test reef/${f}.png`]), `${f} is the same after the round trip`); const now = JSON.parse(again['Test reef/pack.json']); assert.deepEqual([now.name, now.maker, Object.keys(now.from)], [about.name, about.maker, Object.keys(about.from)]);
    /* a packed zip (with compression), as other programs write it, and a drop */
    fs.mkdirSync(`${TMP}/${w}/Night`, { recursive: true }); for (const f of NINE) fs.writeFileSync(`${TMP}/${w}/Night/${f}.png`, pic('midnight', f)); const { execFileSync } = await import('node:child_process'); execFileSync('python3', ['-c', 'import sys,zipfile,os\nz=zipfile.ZipFile(sys.argv[2],"w",zipfile.ZIP_DEFLATED)\n[z.write(os.path.join(sys.argv[1],f),"Night/"+f) for f in os.listdir(sys.argv[1])]\nz.writestr("__MACOSX/Night/._tiles.png","x")', `${TMP}/${w}/Night`, `${TMP}/${w}/n.zip`]);
    await page.evaluate((b64) => { const t = new DataTransfer(); t.items.add(new File([Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))], 'n.zip', { type: 'application/zip' })); dispatchEvent(new DragEvent('drop', { dataTransfer: t, cancelable: true })); }, fs.readFileSync(`${TMP}/${w}/n.zip`).toString('base64'));
    await is('draft'); assert.equal(await page.inputValue('#keep-name'), 'Night'); assert.ok(await page.locator('#keep-fill').isHidden(), 'nothing is missing'); await page.click('#keep-save'); await says('Night is in My packs.');
    /* rename and copy */
    await card('Night').getByRole('button', { name: /^Rename/ }).click(); await page.getByLabel('New name').fill('Test reef'); await page.locator('.rename .main').click(); await page.waitForFunction(() => document.querySelectorAll('.rename').length === 0); assert.ok((await names()).includes('Test reef 3')); await card('Test reef 3').getByRole('button', { name: /^Copy/ }).click(); await says('Test reef 4 is in My packs.');
    /* a mix with a piece of one's own, and painted colors */
    await page.locator('#cards .card .look').first().click(); await is('waffle').catch(() => {}); await page.locator('#chips button').nth(10).click(); await page.waitForTimeout(500); await shot('strip'); await page.locator('.thumb').first().click(); await page.waitForFunction(() => document.body.dataset.ready.includes('.my-')); await page.click('#picker-close');
    await page.click('#save-my'); await page.fill('#keep-name', 'Mixed'); await page.click('#keep-save'); await says('Mixed is in My packs.');
    await page.click('#lucky'); await is('mine'); await page.click('#keep-paint'); await page.fill('#keep-name', 'Painted'); await page.click('#keep-save'); await says('Painted is in My packs.'); await start(); assert.equal((await names()).length, 6);
    const [allName, all] = await get('#export-all'); assert.equal(allName, 'my-packs.zip'); assert.equal(Object.keys(inside(all)).filter((f) => f.endsWith('/tiles.png')).length, 6);
    await page.evaluate(() => document.getElementById('import').click()); await page.setInputFiles('#files', [file('my-packs.zip', all)]); await says('6 packs are in My packs.'); assert.equal((await names()).length, 12); assert.equal(new Set(await names()).size, 12);
    await page.locator('#my').scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await shot('shelf'); assert.ok((await wide()) <= 0);
    /* put on: it says what the game needs, takes the addresses, and only then opens the game's page (here a stand-in) */
    const tab = async (button) => { opened.length = 0; const [p] = await Promise.all([c.waitForEvent('page'), button.click()]); await p.waitForURL(/textures/); const u = p.url(); await p.close(); return u; };
    await page.evaluate(() => window.postMessage({ flagPacks: 'script', state: JSON.stringify({ version: '1.4.0', on: '', name: '', liked: { packs: [], mixes: [], sent: true } }) }, location.origin)); await page.waitForSelector('#ready:not([hidden])', { state: 'attached' });
    await card('Painted').locator('.look').click(); await is('my-'); await page.click('#wear'); assert.equal(c.pages().length, 1, 'no other tab yet'); assert.match(await page.locator('#need-words').textContent(), /only takes pictures that have a web address.*these 9 pictures/); await shot('need');
    await page.fill('#need-text', 'https://pictures.example/gone/tiles.png'); await page.click('#need-save'); await page.waitForFunction(() => /did not load/.test(document.getElementById('need-said').textContent));
    await page.fill('#need-text', NINE.map((f) => `https://pictures.example/a/${f}.png`).reverse().join('\n')); await page.click('#need-save'); await says('Painted is ready for the game.'); assert.ok(await page.locator('#need').isHidden());
    const url = await tab(page.locator('#wear')), line = JSON.parse(Buffer.from(url.split('#own=flag-packs:')[1], 'base64url').toString()); assert.deepEqual(line, [['Painted', ...NINE.map((f) => `https://pictures.example/a/${f}.png`)]]);
    await start(); await card('Painted').locator('.look').click(); await is('my-'); assert.ok(await page.locator('#need').isHidden(), 'the addresses are kept');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('button, select, input:not([type=checkbox]):not([type=file])')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43).map((b) => b.outerHTML.slice(0, 80))), [], 'large enough for a finger');
    assert.deepEqual(bad, []); await c.close(); console.log(`My packs work at ${w}.`);
  }
} finally { await browser.close(); server.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
