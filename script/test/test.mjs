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
    assert.equal(now[0], `${THEIRS}celeste/tiles.png`); assert.ok(now.every((v) => !v.includes('#')), 'plain addresses only'); await says(page, 'you see those of Celeste.'); assert.equal(now[1], `${THEIRS}sharp/speedpad.png`); assert.equal(now[8], `${THEIRS}celeste/gravitywell.png`);
    assert.ok(encodeURIComponent(JSON.stringify(now)).length < 3500, 'the game can keep it'); assert.deepEqual(errors, []); await page.close();
    const one = await open(script, '#mix=_sharp', GALLERY); await says(one.page, 'Sharp is on.'); assert.equal((await one.boxes())[0], `${THEIRS}sharp/tiles.png`); await one.page.close();
    const bad = await open(script, '#mix=_nobody', GALLERY); await says(bad.page, 'does not know that pack'); await bad.page.close();
  }
  { const at = [...script.matchAll(/^\/\/ @match\s+(\S+)/gm)].map((m) => m[1]); assert.deepEqual(at, [URL_, `${GALLERY}*`], 'only the textures page and the gallery, never a game page'); assert.ok(!/#assets|\/game\b/.test(script), 'nothing for a game page is in it'); }
  /* what 1.3 believed to be on is not believed any more */
  { const { page } = await open(); assert.equal(await page.evaluate(() => kept.saved ?? null), null); await page.close(); }
  /* on only after the page said saved; "Back to mine" brings the first addresses back */
  {
    const { page, boxes } = await open(script, '', GALLERY), go = async (hash, press = '') => { await page.evaluate((h) => { location.hash = h; }, hash); if (press) await page.getByRole('button', { name: press, exact: true }).click(); };
    await page.evaluate(() => { document.getElementById('tiles').value = 'https://pictures.example/old/tiles.png'; }); const old = await boxes();
    await go('#mix=_sharp'); await says(page, 'A link brought you here with the texture pack Sharp.'); assert.equal(await page.evaluate(() => kept.saved ?? null), null, 'a link alone does nothing');
    await page.getByRole('button', { name: 'Use Sharp now', exact: true }).click(); await says(page, 'Sharp is on.'); assert.equal(await page.evaluate(() => kept.saved.mix), '_sharp');
    const line = Buffer.from(JSON.stringify([['Reef of mine', ...addresses('reef')]])).toString('base64url'); await go(`#own=flag-packs:${line}`, 'Use Reef of mine now'); await says(page, 'Reef of mine is on.'); assert.deepEqual(await boxes(), addresses('reef')); assert.deepEqual(await page.evaluate(() => [kept.saved.mix, kept.saved.name]), ['', 'Reef of mine']); assert.ok(await page.getByRole('button', { name: 'Use Reef of mine', exact: true }).count(), 'it stands on the shelf');
    const broken = Buffer.from(JSON.stringify([['Bad one', ...addresses('broken')]])).toString('base64url'); await go(`#own=flag-packs:${broken}`, 'Use Bad one now'); await says(page, 'Bad one was not put on.'); assert.equal(await page.evaluate(() => kept.saved.name), 'Reef of mine', 'not saved, so not on');
    await go('#back', 'Put them back'); await says(page, 'Your earlier textures are back.'); assert.deepEqual(await boxes(), old); assert.equal(await page.evaluate(() => kept.saved.name), ''); await page.close();
  }
  /* the shelf: all packs, groups, search, star, Undo; packs the page has already are only found by a search */
  for (const [w, h] of [[1366, 768], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } }), errors = [], asked = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/*', (r) => { const u = r.request().url().split('#')[0]; if (u === URL_) return r.fulfill({ contentType: 'text/html', body: html.replace('id="texture-pack-data">[]', 'id="texture-pack-data">[{"name":"Celeste"}]') }); asked.push(u); return r.fulfill({ contentType: 'image/png', body: DOT, headers: { 'access-control-allow-origin': '*' } }); });
    await page.goto(URL_); await page.addScriptTag({ content: SHIM({ liked: { packs: ['waffle'], mixes: [mix.join('.')] } }) + script }); await page.waitForSelector('#flag-texture-packs .grid');
    const list = JSON.parse(script.match(/const BUILT_IN = (.*);\n/)[1]).packs, group = (n) => page.locator('.groups button', { hasText: new RegExp(`^${n} \\(`) }), seen = () => page.locator('.grid .card:visible').count();
    assert.equal(await page.locator('.groups button').first().textContent(), 'Favorites (2)'); assert.equal(await seen(), list.length); /* one mix more, the one the page offers less */
    await page.waitForTimeout(400); assert.ok(asked.length < 40, `${asked.length} pictures at first`); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'not wider than the window');
    await page.fill('#flag-texture-packs input[type=search]', 'celeste'); assert.equal(await seen(), 1); await page.fill('#flag-texture-packs input[type=search]', 'qqqq'); await says(page, 'No pack fits.'); await page.fill('#flag-texture-packs input[type=search]', '');
    await group('Favorites').click(); assert.equal(await seen(), 2); await page.getByRole('button', { name: 'Use Waffle', exact: true }).click(); await says(page, 'Waffle is on.'); assert.equal(await page.getByRole('button', { name: 'Use Waffle', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Use Mix 1' }).click(); await says(page, 'you see those of Celeste.'); await page.getByRole('button', { name: 'Close', exact: true }).click(); await page.locator('.top').getByRole('button', { name: 'Undo' }).click(); await says(page, 'Your earlier textures are back.'); assert.equal(await page.evaluate(() => kept.saved.mix), 'waffle');
    await page.getByRole('button', { name: 'Favorite: Waffle' }).click(); assert.equal(await seen(), 1); assert.deepEqual(await page.evaluate(() => kept.liked.packs), []); assert.deepEqual(errors, []); await page.close();
  }
  console.log('All tests passed.');
} finally { await browser.close(); }
