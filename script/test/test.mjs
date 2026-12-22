/* npm install, then npx playwright install chromium, then npm test.
   Every request is answered here, so nothing goes to the game or to any other site. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const script = fs.readFileSync(new URL('../../docs/script/use-packs.user.js', import.meta.url), 'utf8');
const html = fs.readFileSync(process.env.PAGE ?? new URL('./page.html', import.meta.url), 'utf8');
const URL_ = script.match(/@match\s+(\S+)/)[1];
const GALLERY = script.match(/const BASE = '([^']+)'/)[1];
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
  await page.addScriptTag({ content: code });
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
  console.log('All tests passed.');
} finally { await browser.close(); }
