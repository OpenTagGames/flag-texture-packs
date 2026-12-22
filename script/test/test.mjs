/* npm install, then npx playwright install chromium, then npm test.
   Every request is answered here, so nothing goes to the game or to any other site. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const script = fs.readFileSync(new URL('../../docs/script/use-packs.user.js', import.meta.url), 'utf8');
const html = fs.readFileSync(process.env.PAGE ?? new URL('./page.html', import.meta.url), 'utf8');
const URL_ = script.match(/@match\s+(\S+)/)[1];
const GALLERY = script.match(/const BASE = '([^']+)'/)[1];
/* a stand-in for the store of a userscript manager */
const SHIM = (start = {}) => `{ const kept = ${JSON.stringify(start)}; window.GM_getValue = (k, none) => (k in kept ? kept[k] : none); window.GM_setValue = (k, v) => { kept[k] = v; }; window.kept = kept; }\n`;
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const NINE = ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats', 'gravitywell'];
const addresses = (dir) => NINE.map((n) => `https://pictures.example/${dir}/${n}.png`);

assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(script), 'typed text is never read as HTML');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie/.test(script), 'it sends nothing and reads no cookie');

const browser = await chromium.launch();
async function open(code = script, hash = '', referer = undefined) {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (r) => (r.request().url().split('#')[0] === URL_ ? r.fulfill({ contentType: 'text/html', body: html })
    : r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/png', body: DOT, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.goto(URL_ + hash, { waitUntil: 'load', referer });
  await page.addScriptTag({ content: SHIM() + code });
  await page.waitForTimeout(200);
  return { page, errors, boxes: () => page.evaluate(() => ['tiles', 'speedpad', 'speedpadRed', 'speedpadBlue', 'portal', 'portalRed', 'portalBlue', 'splats', 'gravityWell'].map((i) => document.getElementById(i).value)) };
}
const says = (page, text) => page.getByText(text).first().waitFor({ timeout: 5000 });
async function addPack(page, name, dir) {
  await page.getByRole('button', { name: 'Paste addresses' }).click();
  await page.locator('dialog textarea').fill([...addresses(dir)].reverse().join('\n'));
  await page.getByLabel('What is the pack called?').fill(name);
  await page.getByRole('button', { name: 'Add the pack' }).click();
  await says(page, `${name} is in My packs.`);
}
try {
  {
    const { page, errors, boxes } = await open();
    assert.ok(await page.getByText('Flag texture packs').count(), 'the packs of the gallery are there');
    await addPack(page, 'Blue walls', 'blue');
    await page.getByRole('button', { name: 'Use Blue walls now' }).click();
    await says(page, 'Blue walls is on.');
    assert.deepEqual(await boxes(), addresses('blue'), 'the pasted addresses stand in the right boxes');
    await addPack(page, 'Green walls', 'green');
    await page.getByRole('button', { name: /^Next/ }).click();
    await says(page, 'Green walls is on.');
    assert.deepEqual(await boxes(), addresses('green'));
    await page.getByRole('button', { name: 'Undo' }).click();
    await says(page, 'Your earlier textures are back.');
    assert.deepEqual(await boxes(), addresses('blue'));
    assert.deepEqual(errors, []);
    await page.close();
  }
  for (const gallery of [false, true]) {
    const { page, errors, boxes } = await open(script, '#pack=waffle', gallery ? GALLERY : undefined);
    if (gallery) await says(page, 'Waffle is on.');
    else {
      await says(page, 'A link brought you here with the texture pack Waffle.');
      assert.ok(!(await boxes()).join().includes('waffle'), 'a link from elsewhere changes nothing by itself');
      await page.getByRole('button', { name: 'Use Waffle now' }).click();
      await says(page, 'Waffle is on.');
    }
    assert.equal((await boxes())[8], `${GALLERY}packs/waffle/gravitywell.png`);
    assert.deepEqual(errors, []);
    await page.close();
  }
  /* a mix from the gallery: nine addresses, the tiles with the mix behind the # */
  const mix = ['_celeste', 'waffle', 'waffle', '_flat', 'waffle', 'waffle', 'waffle', 'waffle', '_bold', 'waffle', '_sharp', '_celeste', '_bold'], THEIRS = script.match(/const THEIRS = '([^']+)'/)[1];
  {
    const { page, errors, boxes } = await open(script, `#mix=${mix.join('.')}`, GALLERY); await says(page, 'Your mix is on.'); const now = await boxes();
    assert.equal(now[0], `${THEIRS}celeste/tiles.png#mix=${mix.slice(0, 10).join('.')}`); assert.equal(now[1], `${THEIRS}sharp/speedpad.png`); assert.equal(now[8], `${THEIRS}celeste/gravitywell.png`);
    assert.ok(encodeURIComponent(JSON.stringify(now)).length < 3500, 'the game can keep it'); assert.deepEqual(errors, []); await page.close();
    const one = await open(script, '#mix=_sharp', GALLERY); await says(one.page, 'Sharp is on.'); assert.equal((await one.boxes())[0], `${THEIRS}sharp/tiles.png`); await one.page.close();
    const bad = await open(script, '#mix=_nobody', GALLERY); await says(bad.page, 'does not know that pack'); await bad.page.close();
  }
  /* a page that loads its pictures the way the game does: it waits for the mixed picture, and gets the walls' pack when a picture is missing */
  for (const broken of [false, true]) {
    const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const colors = { celeste: 'red', waffle: 'lime', flat: 'blue', bold: 'yellow' }, pics = {};
    for (const [k, c] of Object.entries(colors)) pics[k] = Buffer.from((await page.evaluate((c) => { const v = Object.assign(document.createElement('canvas'), { width: 640, height: 440 }), g = v.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 640, 440); if (c !== 'lime') { g.fillStyle = 'black'; g.fillRect(520, 160, 40, 40); } return v.toDataURL(); }, c)).split(',')[1], 'base64');
    const src = `${THEIRS}celeste/tiles.png#mix=${mix.slice(0, 10).join('.')}`, GAME = 'https://tagpro.koalabeast.com/game';
    await page.route('**/*', async (r) => {
      const u = r.request().url().split('#')[0]; if (u === GAME) return r.fulfill({ contentType: 'text/html', body: `<!doctype html><body><div id="assets"><img id="tiles" src="${src}"><img id="splats" src="${THEIRS}bold/splats.png"></div><script>addEventListener('DOMContentLoaded', () => setTimeout(async () => { const all = [...document.querySelectorAll('#assets img')]; for (const i of all) { i.crossOrigin = 'Anonymous'; const s = i.getAttribute('src'); if (s !== null) i.setAttribute('src', s); } await Promise.all(all.map((e) => e.complete && e.naturalWidth > 0 ? 0 : new Promise((ok) => e.addEventListener('load', () => { if (e.complete && e.naturalWidth > 0) ok(); })))); const c = Object.assign(document.createElement('canvas'), { width: 640, height: 440 }), g = c.getContext('2d'); g.drawImage(document.getElementById('tiles'), 0, 0); window.saw = [[10, 10], [540, 180], [500, 140], [540, 60], [580, 20]].map(([x, y]) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join()); }, 0));</script>` });
      const k = Object.keys(colors).find((n) => u.includes(`/${n}/`)); if (!k || (broken && k === 'flat')) return r.abort(); await new Promise((ok) => setTimeout(ok, k === 'waffle' ? 400 : 20)); return r.fulfill({ contentType: 'image/png', body: pics[k], headers: { 'access-control-allow-origin': '*' } });
    });
    await page.addInitScript({ content: SHIM() + script }); await page.goto(GAME); await page.waitForFunction(() => window.saw, null, { timeout: 12000 });
    assert.deepEqual(await page.evaluate(() => window.saw), broken ? ['255,0,0', '0,0,0', '255,0,0', '255,0,0', '255,0,0'] : ['255,0,0', '0,255,0', '0,0,255', '255,255,0', '0,255,0'], broken ? 'the walls\' pack when one is missing' : 'each piece from its own pack');
    assert.deepEqual(errors, []); await page.close();
  }
  /* what the gallery put on goes into the game whole, or not at all */
  for (const broken of [false, true]) {
    const page = await browser.newPage(), GAME = 'https://tagpro.koalabeast.com/game', names = ['tiles', 'speedpadRed', 'gravityWell'];
    await page.route('**/*', (r) => { const u = r.request().url(); if (u === GAME) return r.fulfill({ contentType: 'text/html', body: `<!doctype html><body><div id="assets">${names.map((n) => `<img id="${n}" src="https://pictures.example/${n}.png">`).join('')}</div>` }); if (broken && u.includes('/sharp/splats')) return r.abort(); return r.fulfill({ contentType: 'image/png', body: DOT, headers: { 'access-control-allow-origin': '*' } }); });
    await page.addInitScript({ content: SHIM({ on: '_sharp' }) + script }); await page.goto(GAME); await page.waitForTimeout(500);
    const seen = await page.evaluate(() => [...document.querySelectorAll('#assets img')].map((i) => i.src)); assert.ok(seen.every((u) => u.includes(broken ? 'pictures.example' : u.includes('gravitywell') ? '/classic/' : '/sharp/')), seen.join(' ')); await page.close();
  }
  console.log('All tests passed.');
} finally { await browser.close(); }
