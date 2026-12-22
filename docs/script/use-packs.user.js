// ==UserScript==
// @name         Flag texture packs: my packs and one press import
// @namespace    flag-texture-packs
// @version      1.1.0
// @description  Keeps your texture packs on the game's textures page. When you press a pack, the script fills in the nine boxes and presses Import Textures for you.
// @license      MIT
// @homepageURL  https://opentaggames.github.io/flag-texture-packs/
// @updateURL    https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js
// @downloadURL  https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js
// @match        https://tagpro.koalabeast.com/textures/
// @match        https://opentaggames.github.io/flag-texture-packs/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

/* What this script does, on the textures page of the classic flag game:
   - "My packs" is a shelf for your own packs: save the textures you use now, paste the addresses of pictures, or take packs from a line
     of text a friend sent you. When you press a pack, the script fills in the boxes and presses Import Textures for you. "Undo" puts your
     earlier textures back. "Previous" and "Next", or the left and right arrow keys, put one pack after the other on. A pack shows from
     your next game.
   - It shows the packs of the gallery above the game's own, and puts one on when you press "Put it on" in the gallery. A link to a pack on
     any other page changes nothing until you press "Use ... now".
   - In the gallery itself it only leaves a mark that says it is installed.
   What it keeps: your own packs (their names and addresses) and your two choices beside "Next", in this browser, on this page only
   (localStorage), and for Undo the nine addresses that stood in the boxes before, in this tab only (sessionStorage).
   What it does not do:
   - It reads nothing about you and sends nothing itself. The game's own page saves your textures, as when you press the button yourself.
     What you share, you copy and send yourself.
   - It loads no other script. It loads only the pictures of the packs, and an address you paste is only ever used as a picture.
   This is an unofficial fan script. It is not made by the makers of the game. */
(function () {
  'use strict';

  /* ======================= ADD YOUR OWN PACKS HERE, if you like to write code =======================
     One line a pack: its name, then its nine addresses in the order of the boxes on the textures page (tiles, speed pad, red and blue
     speed pad, portal, red and blue portal, splats, gravity well). Leave an address empty, '', to use the game's own picture.
     An update of the script overwrites this place: keep a copy of your lines, or save the packs on the shelf instead. Example:
       ['My first pack', 'https://i.imgur.com/aaaaaaa.png', '', '', '', '', '', '', '', ''],
       ['My second pack', 'https://i.imgur.com/bbbbbbb.png', 'https://i.imgur.com/ccccccc.png', '', '', '', '', '', '', ''], */
  const MY_PACKS = [
  ];
  /* =================================================================================================== */

  /* The gallery: the address of the folder that holds packs/ and previews/. To use a folder of your own, change the address here and in the
     @match line above. The host must allow other sites to read the pictures (Access-Control-Allow-Origin: *). */
  const BASE = 'https://opentaggames.github.io/flag-texture-packs/', HOME = new URL(BASE).origin;
  if (location.origin === HOME) { document.documentElement.dataset.packScript = '1.1.0'; return; }
  /* folder and name of each pack. tools/build.py writes this list from packs.json */
  const PACKS = [
    ['mint-stripe', 'Mint Stripe'],
    ['red-canyon', 'Red Canyon'],
    ['ice-cave', 'Ice Cave'],
    ['log-cabin', 'Log Cabin'],
    ['eight-bit-brick', 'Eight Bit Brick'],
    ['cut-grass', 'Cut Grass'],
    ['night-garden', 'Night Garden'],
    ['pixel-temple', 'Pixel Temple'],
    ['daylight', 'Daylight'],
    ['blue-slate', 'Blue Slate'],
    ['pixel-glacier', 'Pixel Glacier'],
    ['waffle', 'Waffle'],
    ['amethyst', 'Pixel Amethyst'],
    ['pink-pearl', 'Pink Pearl'],
    ['circuit-board', 'Circuit Board'],
    ['sandstone', 'Sandstone'],
    ['key-pattern', 'Key Pattern'],
    ['pixel-bamboo', 'Pixel Bamboo'],
    ['lava-rock', 'Lava Rock'],
    ['high-contrast', 'High Contrast'],
    ['blue-reef', 'Blue Reef'],
    ['rooftops', 'Rooftops'],
    ['brass-works', 'Brass Works'],
    ['neon-edge', 'Neon Edge'],
    ['plain-paper', 'Plain Paper'],
    ['harbor-wall', 'Harbor Wall'],
    ['moon-base', 'Moon Base'],
    ['graveyard', 'Graveyard'],
    ['pebble-wall', 'Pebble Wall'],
    ['red-planet', 'Red Planet'],
    ['autumn-brick', 'Autumn Brick'],
    ['windmill', 'Windmill'],
    ['snow-field', 'Snow Field'],
    ['savanna', 'Savanna'],
    ['slate-garden', 'Slate Garden'],
    ['pixel-timber', 'Pixel Timber'],
    ['iron-forge', 'Iron Forge'],
    ['midnight', 'Midnight'],
    ['bog', 'Bog'],
    ['old-ruins', 'Old Ruins'],
  ];

  /* the boxes of the game's page, and the picture that belongs into each */
  const BOXES = { tiles: 'tiles', speedpad: 'speedpad', speedpadRed: 'speedpadred', speedpadBlue: 'speedpadblue', portal: 'portal', portalRed: 'portalred', portalBlue: 'portalblue', splats: 'splats', gravityWell: 'gravitywell' };
  const NOTE = 'flag-texture-packs', SHELF = 'flag-texture-packs-mine';
  const LABELS = ['Tiles', 'Speedpad', 'Speedpad (Red)', 'Speedpad (Blue)', 'Portal', 'Portal (Red)', 'Portal (Blue)', 'Splats', 'Gravity Well'];

  const boxes = Object.keys(BOXES).map((id) => document.getElementById(id)), whole = boxes.every(Boolean);
  const importButton = () => document.getElementById('custom-textures-btn') ?? [...document.querySelectorAll('button, input[type=submit]')].find((b) => /^\s*import textures\s*$/i.test(b.textContent || b.value));
  const valuesNow = () => boxes.map((box) => box.value), fill = (values) => boxes.forEach((box, i) => { box.value = values[i]; });
  const add = (parent, tag, props) => parent.appendChild(Object.assign(document.createElement(tag), props));

  /* the nine addresses of a pack, in the order of the boxes */
  const ofPack = (folder) => Object.values(BOXES).map((file) => `${BASE}packs/${folder}/${file}.png`);
  /* which hosted pack, or which of your own, do these nine addresses show? */
  const packOf = (values) => PACKS.find(([folder]) => ofPack(folder).join() === values.join());
  const mineOf = (values) => mine.find((pack) => whole9(pack.at).join() === values.join());
  const nameOf = (values) => mineOf(values)?.name ?? packOf(values)?.[1] ?? '';

  /* ---------- your own packs: { id, name, at: nine addresses, '' for the game's own picture } ---------- */
  /* Packs as text. A pack is a name and nine addresses; an empty address means the game's own picture. Everything read from a text is cleaned:
     an address is https or one of the game's own pictures, a name is plain text without line breaks or hidden signs. */
  function packText(base, packNamed) {
    function address(text) {
      const said = String(text ?? '').trim().replace(/^http:\/\/((?:i\.)?imgur\.com\/)/i, 'https://$1');
      if (/^\/textures\/[\w./-]{1,120}$/.test(said) && !said.includes('..')) return said;
      if (said.length > 600 || /[\s"'<>\\`]/.test(said)) return '';
      if (said.startsWith(base)) return said;
      try { return new URL(said).protocol === 'https:' ? said : ''; } catch { return ''; }
    }
    const cleanName = (text) => String(text ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);
    const cleanPack = (one) => { const at = Array.from({ length: 9 }, (_, i) => address(one?.at?.[i])), name = cleanName(one?.name); return name && at.some(Boolean) ? { name, at } : null; };
    /* hosted pictures are written short; the rest is the names and addresses themselves, in letters that survive any chat */
    const shorter = (v) => (v.startsWith(base) ? `~${v.slice(base.length)}` : v), longer = (v) => (typeof v === 'string' && v[0] === '~' ? base + v.slice(1) : v);
    const shareLine = (packs) => `flag-packs:${btoa(Array.from(new TextEncoder().encode(JSON.stringify(packs.map((p) => [p.name, ...p.at.map(shorter)]))), (n) => String.fromCharCode(n)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
    /* every pack in a text: the lines of friends, and links to hosted packs */
    function readPacks(text) {
      const packs = [];
      for (const [, letters] of text.matchAll(/flag-packs:([\w-]{4,400000})/g)) try {
        const list = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(letters.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
        for (const one of Array.isArray(list) ? list.slice(0, 200) : []) { const pack = Array.isArray(one) && cleanPack({ name: one[0], at: one.slice(1, 10).map(longer) }); if (pack) packs.push(pack); }
      } catch { /* not whole: nothing is taken */ }
      for (const [, value] of text.replace(/flag-packs:[\w-]+/g, ' ').matchAll(/#(?:pack=)?([\w-]{1,40})/g)) {
        const pack = packNamed(value);
        if (pack) packs.push(pack);
      }
      return packs;
    }
    /* a file is the same line, and under it the names for a person who opens it */
    const asFile = (packs) => new Blob([`${shareLine(packs)}\n\nTexture packs in this file:\n${packs.map((p) => p.name).join('\n')}\n`], { type: 'text/plain' });
    return { address, cleanName, cleanPack, shareLine, readPacks, asFile };
  }

  const { address, cleanName, cleanPack, shareLine, readPacks, asFile } = packText(BASE, (folder) => { const pack = PACKS.find(([f]) => f === folder); return pack ? { name: pack[1], at: ofPack(folder) } : null; });
  let number = 1, saved = {};
  const numbered = (pack) => ({ ...pack, id: `own-${number++}` });
  try { saved = JSON.parse(localStorage.getItem(SHELF)) ?? {}; } catch { saved = {}; }
  const mine = [...(Array.isArray(saved.packs) ? saved.packs : []).map(cleanPack).filter(Boolean).slice(0, 200).map(numbered),
    ...MY_PACKS.map((line) => cleanPack({ name: line[0], at: line.slice(1) })).filter(Boolean).map((pack) => ({ ...numbered(pack), written: true }))];
  const choice = { all: saved.all === true, surprise: saved.surprise === true };
  function store() {
    try { localStorage.setItem(SHELF, JSON.stringify({ packs: mine.filter((p) => !p.written).map(({ name, at }) => ({ name, at })), ...choice })); return true; } catch { return false; }
  }
  /* the game's own pictures, for the addresses a pack leaves empty */
  const gamePack = (name) => { try { const pack = JSON.parse(document.getElementById('texture-pack-data').textContent).find((p) => p.name === name); return Object.keys(BOXES).map((id) => pack[id] ?? ''); } catch { return Array(9).fill(''); } };
  const classic = gamePack('Classic'), whole9 = (at) => at.map((v, i) => v || classic[i]);

  /* ---------- the message at the foot of the window ---------- */
  const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
  add(root, 'style', { textContent: `
    :host { all: initial; }
    .say { position: fixed; z-index: 2147483001; left: 50%; bottom: 20px; transform: translateX(-50%); box-sizing: border-box; width: max-content; max-width: calc(100vw - 24px); display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 15px 18px; border-radius: 9px; background: #14161b; color: #fff; border: 2px solid #fff; box-shadow: 0 8px 36px rgba(0,0,0,.5); font: 600 20px/1.3 system-ui, sans-serif; }
    .say[hidden], button[hidden] { display: none; }
    button { font: 600 17px/1.2 system-ui, sans-serif; min-height: 44px; padding: 9px 16px; border: 0; border-radius: 6px; cursor: pointer; background: #fff; color: #14161b; }
    .main { background: #ffd23f; font-size: 20px; padding: 13px 22px; }
    dialog { box-sizing: border-box; width: 620px; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); overflow: auto; padding: 24px 26px; border: 2px solid #fff; border-radius: 9px; background: #14161b; color: #fff; font: 16px/1.4 system-ui, sans-serif; }
    dialog::backdrop { background: rgba(0,0,0,.65); }
    h2 { margin: 0 0 14px; font-size: 24px; line-height: 1.2; }
    label { display: block; margin: 0 0 11px; font-weight: 600; }
    input[hidden] { display: none !important; }
    input, textarea { display: block; box-sizing: border-box; width: 100%; margin-top: 4px; padding: 9px 10px; border: 1px solid #8b8f9a; border-radius: 5px; background: #24272f; color: #fff; font: 15px/1.4 system-ui, sans-serif; }
    p { margin: 0 0 11px; } .small { color: #c9ccd4; } .wrong { color: #ffb14a; font-weight: 600; } p:empty { display: none; }
    ul { margin: 0 0 12px; padding-left: 20px; max-height: 240px; overflow: auto; } li { overflow-wrap: anywhere; }
    .row { position: sticky; bottom: -24px; display: flex; flex-wrap: wrap; gap: 9px; margin: 14px -26px -24px; padding: 12px 26px 22px; background: #14161b; }
    .point { position: absolute; z-index: 2147482999; padding: 9px 14px; border-radius: 7px; background: #ffd23f; color: #14161b; font: 700 18px/1.25 system-ui, sans-serif; max-width: 320px; }
    :focus-visible { outline: 3px solid #6aa5ff; outline-offset: 2px; }` });
  const say = add(root, 'div', { className: 'say', hidden: true }), text = add(say, 'span', {});
  text.setAttribute('role', 'status');
  const main = add(say, 'button', { type: 'button', className: 'main', hidden: true });
  const undo = add(say, 'button', { type: 'button', textContent: 'Undo', hidden: true });
  const close = add(say, 'button', { type: 'button', textContent: 'Close' });
  function tell(words, { button = '', press = null, back = null, undone = null } = {}) {
    text.textContent = words; say.hidden = false;
    main.hidden = !button; main.textContent = button; main.onclick = press;
    undo.hidden = !back && !undone; undo.onclick = undone ?? (back && (() => apply(back, '', null)));
  }
  close.onclick = () => { say.hidden = true; };

  /* ---------- the note for Undo, in this tab only ---------- */
  const writeNote = (note) => { try { sessionStorage.setItem(NOTE, JSON.stringify(note)); } catch { /* then Undo ends when the page loads again */ } };
  function readNote() { try { const note = JSON.parse(sessionStorage.getItem(NOTE)); sessionStorage.removeItem(NOTE); return Array.isArray(note?.before) && note.before.length === 9 && note.before.every((v) => typeof v === 'string') ? note : null; } catch { return null; } }

  /* ---------- putting a pack on ---------- */
  const cards = new Map(), ownCards = new Map(); let busy = false, waiting = null, unmark = () => {};
  /* the card of the game's own pack with these nine addresses. When you never chose a pack the boxes are empty: that is its Classic pack */
  function gameCard(values) {
    try {
      const all = JSON.parse(document.getElementById('texture-pack-data').textContent), same = (pack) => Object.keys(BOXES).every((id, i) => (pack[id] ?? '') === values[i]);
      const name = values.every((v) => !v) ? 'Classic' : all.find(same)?.name;
      return name ? [...document.querySelectorAll('#texture-list .texture-choice')].find((card) => card.dataset.name === name) : null;
    } catch { return null; }
  }
  /* presses that card, as the player would, and waits until the page lights it */
  const choose = (card) => new Promise((done) => {
    const watch = new MutationObserver(() => { if (card.classList.contains('active-pack')) end('saved'); }), timer = setTimeout(() => end(''), 15000);
    const end = (answer) => { watch.disconnect(); clearTimeout(timer); done(answer); };
    card.classList.remove('active-pack'); watch.observe(card, { attributes: true, attributeFilter: ['class'] }); card.click();
  });
  function light(values) {
    const pack = packOf(values);
    const own = mineOf(values);
    if (pack || own) document.querySelectorAll('.texture-choice.active-pack').forEach((c) => c.classList.remove('active-pack'));
    for (const [all, now] of [[cards, own ? '' : pack?.[0]], [ownCards, own?.id]]) all.forEach((card, key) => { card.classList.toggle('active-pack', key === now); card.setAttribute('aria-pressed', String(key === now)); });
    current.textContent = nameOf(values) || 'One of the game\'s own packs';
  }
  /* fills the boxes, presses the page's own Import Textures button and waits for what the page says */
  async function apply(values, name, before) {
    if (busy) { waiting = [values, name, before]; return; }
    busy = true; unmark();
    const back = name ? before ?? valuesNow() : null, own = name ? null : gameCard(values);
    fill(values); tell(name ? `${name} is being put on.` : 'Your earlier textures are being put back.');
    if (back) writeNote({ before: back, name });
    const button = importButton(), done = own ? await choose(own) : button ? await press(button) : 'no button';
    busy = false;
    if (waiting) { const next = waiting; waiting = null; return apply(next[0], next[1], next[2] ?? back); }
    if (done === 'saved') {
      light(values);
      tell(name ? `${name} is on. Start a game to see it.` : 'Your earlier textures are back.', { back });
    } else if (mineOf(values) && /^Error with/.test(done)) {
      /* one of your own pictures is broken: nothing was saved, so the boxes get back what is on */
      const pack = mineOf(values); if (back) fill(back);
      tell(`${name} was not put on. The page says: ${done} Your textures are as they were.`, pack.written ? {} : { button: 'Change its addresses', press: () => { say.hidden = true; form(pack); } });
    } else {
      /* the page has changed, or it could not load a picture: the boxes are filled, and the player presses the button */
      document.querySelector('[data-target="#custom"]')?.click();
      if (!button) tell(`The nine boxes hold ${name || 'your earlier textures'}. Press the page's own button to save them.`, { back });
      else { unmark = mark(button, name); tell(`${done ? `The page answered: ${done} ` : ''}Press "Import Textures" to save ${name || 'your earlier textures'}.`, { button: 'Take me to Import Textures', press: () => bring(button), back }); bring(button); }
    }
  }
  function press(button) {
    const status = document.querySelector('.form-status');
    return new Promise((done) => {
      let watch, timer;
      const end = (answer) => { watch?.disconnect(); clearTimeout(timer); done(answer); };
      const read = () => { const said = status.textContent.trim(); if (/saved/i.test(said)) end('saved'); else if (/error|wrong/i.test(said)) end(said.replace(/[.\s]*$/, '.')); };
      if (status) { watch = new MutationObserver(read); watch.observe(status, { childList: true, characterData: true, subtree: true }); }
      timer = setTimeout(() => end(''), 15000);
      button.click();
    });
  }

  /* ---------- the button to press, marked: only when pressing it for the player did not work ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bring = (button) => button.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  function mark(button, name) {
    const was = button.style.cssText, words = `Press this button to save ${name || 'your earlier textures'}`, label = add(root, 'div', { className: 'point' });
    button.style.outline = '5px solid #ffd23f'; button.style.outlineOffset = '4px';
    const pulse = calm.matches ? null : button.animate([{ outlineOffset: '3px', outlineColor: '#ffd23f' }, { outlineOffset: '10px', outlineColor: '#ff7a1a' }], { duration: 650, direction: 'alternate', iterations: Infinity });
    /* beside the button where there is room, else under it: what the page says stands above */
    const place = () => {
      const r = button.getBoundingClientRect(), beside = innerWidth - r.right > 350;
      label.textContent = beside ? `\u2190 ${words}` : `\u2191 ${words}`;
      label.style.left = `${beside ? r.right + scrollX + 22 : Math.max(8, r.left + scrollX)}px`; label.style.top = `${beside ? r.top + scrollY + (r.height - label.offsetHeight) / 2 : r.bottom + scrollY + 18}px`;
    };
    const timer = setInterval(place, 300); place();
    const off = () => { clearInterval(timer); pulse?.cancel(); label.remove(); button.style.cssText = was; button.removeEventListener('click', off); unmark = () => {}; };
    button.addEventListener('click', off);
    return off;
  }

  /* A large picture beside the card you point at. It never lies over the card itself, and the pointer goes through it, so moving to the next
     card works everywhere. The pictures of cards on the screen are loaded early, so it changes without a flicker. */
  function largePreview(parent, cardsOf, pictureOf, nameOf) {
    const panel = document.createElement('div'), words = document.createElement('b'), picture = document.createElement('img'), ready = new Map();
    let now = null;
    panel.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;display:none;background:#14161b;color:#fff;border:3px solid #fff;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.55);overflow:hidden;box-sizing:border-box;font:600 16px/1.2 system-ui,sans-serif';
    words.style.cssText = 'display:block;padding:9px 13px 10px;font-weight:600';
    picture.style.cssText = 'display:block;width:100%;aspect-ratio:640/400;background:#14161b';
    picture.alt = ''; picture.referrerPolicy = 'no-referrer'; panel.setAttribute('aria-hidden', 'true'); panel.append(picture, words); parent.append(panel);
    const get = (card) => {
      const src = card && pictureOf(card); if (!src) return Promise.resolve();
      if (!ready.has(src)) { const early = new Image(); early.referrerPolicy = 'no-referrer'; early.src = src; ready.set(src, early.decode().then(() => src, () => { ready.delete(src); })); }
      return ready.get(src);
    };
    function place() {
      if (!now) return;
      const card = now.getBoundingClientRect(), wide = document.documentElement.clientWidth, high = innerHeight, gap = 12, foot = 44;
      const right = wide - card.right - 2 * gap, left = card.left - 2 * gap, under = high - card.bottom - 2 * gap, over = card.top - 2 * gap;
      let w, x, y;
      if (Math.max(left, right) >= 300) {
        w = Math.min(640, Math.max(left, right), (high - 2 * gap - foot) * 1.6);
        x = right >= Math.min(640, left) ? card.right + gap : card.left - gap - w;
        y = Math.min(high - gap - w / 1.6 - foot, Math.max(gap, card.top + card.height / 2 - (w / 1.6 + foot) / 2));
      } else {
        w = Math.min(640, wide - 2 * gap, (Math.max(under, over) - foot) * 1.6);
        x = Math.min(wide - gap - w, Math.max(gap, card.left + card.width / 2 - w / 2));
        y = under >= over ? card.bottom + gap : card.top - gap - w / 1.6 - foot;
      }
      panel.style.display = w > 150 && card.bottom > 0 && card.top < high ? 'block' : 'none';
      panel.style.left = `${x}px`; panel.style.top = `${y}px`; panel.style.width = `${w}px`;
    }
    function show(card, more = '') {
      if (now === card) return;
      now = card; const cards = cardsOf(), at = cards.indexOf(card);
      get(card).then((src) => { if (now !== card || !src) return; picture.src = src; words.textContent = nameOf(card) + more; place(); });
      for (const step of [1, -1, 3, -3, 2, -2]) get(cards[at + step]);
    }
    function hide() { now = null; panel.style.display = 'none'; }
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
    const seen = new IntersectionObserver((all) => all.forEach((one) => { if (one.isIntersecting) { get(one.target); seen.unobserve(one.target); } }), { rootMargin: '200px' });
    for (const card of cardsOf()) seen.observe(card);
    return { show, hide, shown: () => now, watch: (card) => {
      card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(card); });
      card.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && now === card) hide(); });
      card.addEventListener('focusin', () => { if (card.matches(':focus-visible, :has(:focus-visible)')) show(card); });
      card.addEventListener('focusout', () => { if (now === card) hide(); });
    } };
  }

  /* The small map, piece by piece, for drawing your own packs: number of the picture, then x, y and size in it, then the place on the map
     (640 x 400), in base 36. */
  const SCENE = `0,eg,4g,14,14,14 0,eg,4g,14,28,14 0,eg,4g,14,3c,14 0,eg,4g,14,4g,14 0,eg,4g,14,5k,14 0,eg,4g,14,6o,14 0,eg,4g,14,a0,14 0,eg,4g,14,b4,14
0,eg,4g,14,c8,14 0,eg,4g,14,dc,14 0,eg,4g,14,eg,14 0,eg,4g,14,fk,14 0,eg,4g,14,14,28 0,eg,4g,14,28,28 0,eg,4g,14,3c,28 0,eg,4g,14,4g,28
0,eg,4g,14,5k,28 0,eg,4g,14,6o,28 0,eg,4g,14,7s,28 0,eg,4g,14,8w,28 0,eg,4g,14,a0,28 0,eg,4g,14,b4,28 0,eg,4g,14,c8,28 0,eg,4g,14,dc,28
0,eg,4g,14,eg,28 0,eg,4g,14,fk,28 0,eg,4g,14,14,3c 0,eg,4g,14,28,3c 0,eg,4g,14,3c,3c 0,eg,4g,14,4g,3c 0,eg,4g,14,5k,3c 0,eg,4g,14,6o,3c
0,eg,4g,14,7s,3c 0,eg,4g,14,8w,3c 0,eg,4g,14,a0,3c 0,eg,4g,14,b4,3c 0,eg,4g,14,c8,3c 0,eg,4g,14,dc,3c 0,eg,4g,14,eg,3c 0,eg,4g,14,fk,3c
0,eg,4g,14,14,4g 0,eg,4g,14,28,4g 0,dc,0,14,28,4g 0,eg,4g,14,3c,4g 0,eg,4g,14,4g,4g 0,eg,4g,14,5k,4g 0,eg,4g,14,7s,4g 0,eg,4g,14,8w,4g
0,eg,4g,14,a0,4g 0,eg,4g,14,b4,4g 0,eg,4g,14,c8,4g 0,eg,4g,14,eg,4g 0,eg,4g,14,fk,4g 0,eg,4g,14,14,5k 0,eg,4g,14,28,5k 0,eg,4g,14,3c,5k
0,eg,4g,14,4g,5k 0,eg,4g,14,5k,5k 0,eg,4g,14,6o,5k 0,eg,4g,14,7s,5k 0,eg,4g,14,8w,5k 0,eg,4g,14,a0,5k 0,eg,4g,14,b4,5k 0,eg,4g,14,c8,5k
0,eg,4g,14,dc,5k 0,eg,4g,14,eg,5k 0,eg,4g,14,14,6o 0,eg,4g,14,28,6o 0,eg,4g,14,3c,6o 0,eg,4g,14,4g,6o 0,eg,4g,14,5k,6o 0,eg,4g,14,6o,6o
0,fk,4g,14,7s,6o 0,fk,4g,14,8w,6o 0,eg,4g,14,a0,6o 0,eg,4g,14,b4,6o 0,dc,0,14,b4,6o 0,eg,4g,14,c8,6o 0,eg,4g,14,dc,6o 0,eg,4g,14,eg,6o
0,eg,4g,14,fk,6o 0,eg,4g,14,28,7s 0,eg,4g,14,3c,7s 0,eg,4g,14,4g,7s 0,eg,4g,14,5k,7s 0,eg,4g,14,6o,7s 0,fk,4g,14,7s,7s 0,fk,4g,14,8w,7s
0,eg,4g,14,a0,7s 0,eg,4g,14,b4,7s 0,go,4g,14,c8,7s 0,go,4g,14,dc,7s 0,eg,4g,14,eg,7s 0,eg,4g,14,fk,7s 0,eg,4g,14,14,8w 0,eg,4g,14,28,8w
0,eg,4g,14,3c,8w 0,eg,4g,14,4g,8w 0,eg,4g,14,5k,8w 0,eg,4g,14,6o,8w 0,eg,4g,14,7s,8w 0,eg,4g,14,a0,8w 0,eg,4g,14,b4,8w 0,go,4g,14,dc,8w
0,eg,4g,14,eg,8w 0,eg,4g,14,fk,8w 0,0,7s,k,0,0 0,64,5k,k,k,0 0,64,64,k,k,k 0,0,64,k,0,k 0,6o,5k,k,14,0 0,64,5k,k,1o,0 0,9g,8c,k,1o,k 0,6o,64,k,14,k
0,6o,5k,k,28,0 0,64,5k,k,2s,0 0,9g,bo,k,2s,k 0,a0,8c,k,28,k 0,6o,5k,k,3c,0 0,64,5k,k,3w,0 0,9g,bo,k,3w,k 0,a0,bo,k,3c,k 0,6o,5k,k,4g,0 0,64,5k,k,50,0
0,9g,bo,k,50,k 0,a0,bo,k,4g,k 0,6o,5k,k,5k,0 0,64,5k,k,64,0 0,2s,8c,k,64,k 0,a0,bo,k,5k,k 0,6o,5k,k,6o,0 0,cs,7s,k,78,0 0,8c,ak,k,78,k 0,3c,8c,k,6o,k
0,0,7s,k,a0,0 0,64,5k,k,ak,0 0,9g,8c,k,ak,k 0,4g,ak,k,a0,k 0,6o,5k,k,b4,0 0,64,5k,k,bo,0 0,9g,bo,k,bo,k 0,a0,8c,k,b4,k 0,6o,5k,k,c8,0 0,64,5k,k,cs,0
0,9g,bo,k,cs,k 0,a0,bo,k,c8,k 0,6o,5k,k,dc,0 0,64,5k,k,dw,0 0,9g,bo,k,dw,k 0,a0,bo,k,dc,k 0,6o,5k,k,eg,0 0,64,5k,k,f0,0 0,2s,8c,k,f0,k 0,a0,bo,k,eg,k
0,6o,5k,k,fk,0 0,64,5k,k,g4,0 0,64,64,k,g4,k 0,3c,8c,k,fk,k 0,6o,5k,k,go,0 0,cs,7s,k,h8,0 0,cs,64,k,h8,k 0,6o,64,k,go,k 0,0,5k,k,0,14 0,64,6o,k,k,14
0,8c,9g,k,k,1o 0,0,64,k,0,1o 0,6o,b4,k,14,14 0,9g,8w,k,1o,14 0,8w,9g,k,14,1o 0,3c,8w,k,6o,14 0,ak,4g,k,78,14 0,1o,bo,k,78,1o 0,8w,b4,k,7s,14
0,64,5k,k,8c,14 0,9g,bo,k,8c,1o 0,28,bo,k,7s,1o 0,6o,5k,k,8w,14 0,3w,b4,k,9g,14 0,ak,bo,k,9g,1o 0,a0,bo,k,8w,1o 0,28,4g,k,a0,14 0,9g,8w,k,ak,14
0,b4,bo,k,a0,1o 0,3c,8w,k,fk,14 0,64,b4,k,g4,14 0,3w,9g,k,g4,1o 0,6o,6o,k,go,14 0,cs,5k,k,h8,14 0,cs,64,k,h8,1o 0,4g,9g,k,go,1o 0,0,5k,k,0,28
0,8c,a0,k,k,28 0,cs,64,k,k,2s 0,0,64,k,0,2s 0,4g,a0,k,go,28 0,cs,5k,k,h8,28 0,cs,64,k,h8,2s 0,0,64,k,go,2s 0,0,5k,k,0,3c 0,cs,5k,k,k,3c 0,cs,64,k,k,3w
0,0,64,k,0,3w 0,64,8w,k,78,3c 0,64,9g,k,78,3w 0,8w,78,k,6o,3w 0,6o,8w,k,7s,3c 0,cs,9g,k,8c,3w 0,6o,9g,k,7s,3w 0,4g,5k,k,b4,3c 0,8c,14,k,bo,3c
0,k,ak,k,bo,3w 0,3c,6o,k,c8,3c 0,2s,ak,k,cs,3w 0,14,50,k,c8,3w 0,0,5k,k,go,3c 0,cs,5k,k,h8,3c 0,cs,64,k,h8,3w 0,0,64,k,go,3w 0,0,5k,k,0,4g
0,cs,5k,k,k,4g 0,cs,64,k,k,50 0,0,64,k,0,50 0,8c,7s,k,64,4g 0,3w,k,k,64,50 0,8w,78,k,5k,50 0,8w,7s,k,6o,4g 0,64,6o,k,78,4g 0,ak,bo,k,78,50
0,a0,8c,k,6o,50 0,6o,b4,k,7s,4g 0,cs,a0,k,8c,4g 0,b4,bo,k,7s,50 0,14,b4,k,c8,4g 0,1o,5k,k,cs,4g 0,1o,bo,k,cs,50 0,3c,b4,k,dc,4g 0,cs,7s,k,dw,4g
0,cs,8c,k,dw,50 0,28,bo,k,dc,50 0,0,5k,k,go,4g 0,cs,5k,k,h8,4g 0,cs,64,k,h8,50 0,4g,ak,k,go,50 0,0,5k,k,0,5k 0,cs,5k,k,k,5k 0,1o,9g,k,k,64
0,0,64,k,0,64 0,8c,7s,k,50,5k 0,3w,1o,k,50,64 0,4g,78,k,4g,64 0,a0,3c,k,5k,5k 0,9g,8w,k,64,5k 0,b4,bo,k,5k,64 0,0,7s,k,fk,5k 0,3w,b4,k,g4,5k
0,64,64,k,g4,64 0,4g,3w,k,fk,64 0,4g,b4,k,go,5k 0,cs,5k,k,h8,5k 0,cs,64,k,h8,64 0,6o,64,k,go,64 0,0,5k,k,0,6o 0,1o,a0,k,k,6o 0,64,64,k,k,78
0,0,64,k,0,78 0,28,a0,k,14,6o 0,50,8c,k,1o,78 0,6o,9g,k,14,78 0,4g,4g,k,fk,6o 0,64,b4,k,g4,6o 0,3w,9g,k,g4,78 0,6o,6o,k,go,6o 0,cs,5k,k,h8,6o
0,cs,64,k,h8,78 0,4g,9g,k,go,78 0,0,5k,k,0,7s 0,64,6o,k,k,7s 0,bo,8c,k,k,8c 0,0,64,k,0,8c 0,6o,6o,k,14,7s 0,50,8w,k,1o,7s 0,cs,8c,k,1o,8c
0,c8,8c,k,14,8c 0,4g,a0,k,go,7s 0,cs,5k,k,h8,7s 0,cs,64,k,h8,8c 0,b4,9g,k,go,8c 0,0,5k,k,0,8w 0,bo,8w,k,k,8w 0,64,64,k,k,9g 0,0,64,k,0,9g
0,c8,8w,k,14,8w 0,2s,ak,k,1o,9g 0,6o,9g,k,14,9g 0,9g,6o,k,8c,8w 0,64,9g,k,8c,9g 0,a0,ak,k,7s,9g 0,a0,6o,k,8w,8w 0,cs,7s,k,9g,8w 0,8c,ak,k,9g,9g
0,6o,64,k,8w,9g 0,0,7s,k,c8,8w 0,cs,7s,k,cs,8w 0,8c,ak,k,cs,9g 0,4g,ak,k,c8,9g 0,ak,a0,k,g4,8w 0,64,9g,k,g4,9g 0,a0,ak,k,fk,9g 0,b4,a0,k,go,8w
0,cs,5k,k,h8,8w 0,cs,64,k,h8,9g 0,6o,64,k,go,9g 0,0,5k,k,0,a0 0,64,6o,k,k,a0 0,9g,bo,k,k,ak 0,0,8c,k,0,ak 0,6o,6o,k,14,a0 0,2s,b4,k,1o,a0
0,9g,bo,k,1o,ak 0,a0,bo,k,14,ak 0,3c,b4,k,28,a0 0,64,5k,k,2s,a0 0,9g,bo,k,2s,ak 0,a0,bo,k,28,ak 0,6o,5k,k,3c,a0 0,64,5k,k,3w,a0 0,9g,bo,k,3w,ak
0,a0,bo,k,3c,ak 0,6o,5k,k,4g,a0 0,64,5k,k,50,a0 0,9g,bo,k,50,ak 0,a0,bo,k,4g,ak 0,6o,5k,k,5k,a0 0,64,5k,k,64,a0 0,9g,bo,k,64,ak 0,a0,bo,k,5k,ak
0,6o,5k,k,6o,a0 0,9g,b4,k,78,a0 0,9g,bo,k,78,ak 0,a0,bo,k,6o,ak 0,a0,b4,k,7s,a0 0,64,6o,k,8c,a0 0,9g,bo,k,8c,ak 0,a0,bo,k,7s,ak 0,6o,6o,k,8w,a0
0,8c,b4,k,9g,a0 0,9g,bo,k,9g,ak 0,a0,bo,k,8w,ak 0,8w,b4,k,a0,a0 0,64,5k,k,ak,a0 0,9g,bo,k,ak,ak 0,a0,bo,k,a0,ak 0,6o,5k,k,b4,a0 0,3w,b4,k,bo,a0
0,9g,bo,k,bo,ak 0,a0,bo,k,b4,ak 0,4g,b4,k,c8,a0 0,8c,b4,k,cs,a0 0,9g,bo,k,cs,ak 0,a0,bo,k,c8,ak 0,8w,b4,k,dc,a0 0,64,5k,k,dw,a0 0,9g,bo,k,dw,ak
0,a0,bo,k,dc,ak 0,6o,5k,k,eg,a0 0,9g,b4,k,f0,a0 0,9g,bo,k,f0,ak 0,a0,bo,k,eg,ak 0,a0,b4,k,fk,a0 0,64,6o,k,g4,a0 0,9g,bo,k,g4,ak 0,a0,bo,k,fk,ak
0,6o,6o,k,go,a0 0,cs,5k,k,h8,a0 0,cs,8c,k,h8,ak 0,a0,bo,k,go,ak 7,3c,0,3c,8g,54 0,fk,14,14,3c,28 0,dc,4g,14,eg,28 1,0,0,14,fk,4g 0,dc,14,14,dc,6o
4,0,0,14,4g,7s 2,0,0,14,3c,8w 0,eg,3c,14,a0,8w 0,fk,3c,14,b4,8w 0,go,14,14,eg,8w 0,fk,0,14,7o,54 0,go,0,14,dg,1k 0,fk,14,14,dt,o`.split(/\s+/);

  /* draws the small map from a pack's own pictures, in the same way for every pack. The game asks the same of a picture: another
     page must be allowed to read it. Gives an address of the drawing, or the names of the pictures that do not load */
  const drawings = new Map();
  function drawing(at) {
    const key = at.join();
    if (!drawings.has(key)) drawings.set(key, (async () => {
      const wrong = [], pictures = await Promise.all(whole9(at).map((src, i) => new Promise((done) => {
        if (!src) return done(null);
        const picture = new Image(); picture.crossOrigin = 'anonymous'; picture.referrerPolicy = 'no-referrer';
        picture.onload = () => done(picture); picture.onerror = () => { wrong.push(LABELS[i]); done(null); };
        picture.src = src[0] === '/' ? `https:${globalThis.tagpro?.helpers?.rebaseToCDN?.(src) ?? `//static.koalabeast.com${src}`}` : src;
      })));
      if (!pictures[0]) return { src: '', wrong };
      const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 400 }), pen = canvas.getContext('2d');
      pen.fillStyle = '#0b0d12'; pen.fillRect(0, 0, 640, 400);
      for (const step of SCENE) { const [sheet, x, y, size, toX, toY] = step.split(',').map((n) => parseInt(n, 36)); if (pictures[sheet]) try { pen.drawImage(pictures[sheet], x, y, size, size, toX, toY, size, size); } catch { /* a picture of another size */ } }
      const file = await new Promise((done) => { try { canvas.toBlob(done, 'image/webp', 0.88); } catch { done(null); } });
      return { src: file ? URL.createObjectURL(file) : '', wrong };
    })());
    return drawings.get(key);
  }

  /* ---------- hosted packs among the page's own ---------- */
  let large, finger = false; const current = document.createElement('b');
  const allCards = () => [...ownCards.values(), ...cards.values()];
  function shelf() {
    const list = document.getElementById('texture-list');
    if (!list) return;
    const ours = document.createElement('div'), head = add(ours, 'div', { className: 'col-xs-12' });
    ours.id = 'flag-texture-packs';
    if (PACKS.length) {
      add(head, 'h3', { textContent: 'Flag texture packs' });
      add(head, 'p', { textContent: 'Press a pack to use it at once. Point at a pack to see it large.' });
    }
    for (const [folder, name] of PACKS) {
      const card = add(add(ours, 'div', { className: 'col-xs-6 col-md-4' }), 'div', { className: 'texture-choice', tabIndex: 0 });
      card.setAttribute('role', 'button'); card.setAttribute('aria-pressed', 'false'); card.setAttribute('aria-label', `Use ${name}`);
      add(card, 'div', { className: 'name', textContent: name }); add(card, 'div', { className: 'author', textContent: 'Press to use it' }); add(card, 'hr', {});
      add(card, 'img', { className: 'texture-image img-responsive', referrerPolicy: 'no-referrer', loading: 'lazy', alt: '', width: 640, height: 400, src: `${BASE}previews/${folder}.webp` });
      cards.set(folder, card);
    }
    const end = add(ours, 'div', { className: 'col-xs-12' }); add(end, 'h3', { textContent: 'The game\'s own packs' });
    ours.style.cssText = 'display:flex;flex-wrap:wrap;clear:both;width:100%'; list.before(ours);
    large = largePreview(root, allCards, (card) => card.querySelector('img').getAttribute('src'), (card) => card.querySelector('.name').textContent);
    for (const [folder, card] of cards) live(card, () => apply(ofPack(folder), card.querySelector('.name').textContent, null));
    ours.before(myShelf());
    document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && large.shown() && !e.composedPath().includes(large.shown())) large.hide(); });
  }

  /* a card that shows its pack large and puts it on */
  function live(card, use) {
    large.watch(card);
    card.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
    card.addEventListener('click', (e) => {
      if (e.target.closest('.flag-tools')) return;
      /* a finger cannot point: the first tap shows the pack large, the second puts it on */
      if (finger && large.shown() !== card) { large.show(card, ': tap once more to use it'); return; }
      large.hide(); use();
    });
    card.addEventListener('keydown', (e) => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); finger = false; card.click(); } });
  }

  /* ---------- "My packs" ---------- */
  const my = document.createElement('div'), slots = document.createElement('div');
  const seen = new IntersectionObserver((all) => all.forEach(({ isIntersecting, target }) => { if (isIntersecting) { seen.unobserve(target); draw(target); } }), { rootMargin: '300px' });
  function draw(card) {
    const pack = mine.find((p) => p.id === card.dataset.own); if (!pack) return;
    drawing(pack.at).then(({ src, wrong }) => {
      if (src) card.querySelector('img').src = src;
      const line = card.querySelector('.author'); line.textContent = wrong.length > 4 ? 'Most of its pictures do not load' : wrong.length ? `Does not load: ${wrong.join(', ')}` : 'Press to use it'; line.classList.toggle('flag-wrong', !!wrong.length);
    });
  }
  function myShelf() {
    my.id = 'flag-my-packs'; my.style.cssText = 'display:flex;flex-wrap:wrap;clear:both;width:100%'; slots.style.display = 'contents';
    add(my, 'style', { textContent: `
      #flag-my-packs .flag-bar { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 20px; padding: 9px 12px; background: #1d1d1d; border: 1px solid #5a5a5a; border-radius: 4px; font-size: 16px; }
      #flag-my-packs button { font: 600 15px/1.2 system-ui, sans-serif; color: #fff; background: #4a4a4a; border: 1px solid #777; border-radius: 4px; padding: 7px 10px; min-height: 36px; cursor: pointer; }
      #flag-my-packs button:hover { background: #5c5c5c; }
      #flag-my-packs .flag-step { background: #ffd23f; color: #14161b; border-color: #ffd23f; min-width: 96px; font-size: 17px; }
      #flag-my-packs label { display: flex; align-items: center; gap: 7px; margin: 0; font-weight: 400; cursor: pointer; }
      #flag-my-packs input[type=checkbox] { width: 19px; height: 19px; margin: 0; }
      #flag-my-packs .flag-small { flex: 1 0 100%; font-size: 14px; color: #cfcfcf; }
      #flag-my-packs .flag-tools { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
      #flag-my-packs .flag-tools button { padding: 5px 8px; font-size: 14px; }
      #flag-my-packs .name { overflow-wrap: anywhere; }
      #flag-my-packs .flag-wrong { color: #ffb14a; }
      #flag-my-packs .texture-choice img { background: #0b0d12; aspect-ratio: 640 / 400; }
      #flag-my-packs .flag-add { display: flex; flex-direction: column; gap: 10px; border-style: dashed; border-color: #9a9a9a; cursor: default; }
      #flag-my-packs .flag-add button { width: 100%; font-size: 17px; min-height: 50px; text-align: left; padding: 9px 14px; }
      #flag-my-packs .flag-held { opacity: .35; }` });
    const head = add(my, 'div', { className: 'col-xs-12' });
    add(head, 'h3', { textContent: 'My packs' });
    const bar = add(head, 'div', { className: 'flag-bar' });
    add(bar, 'button', { type: 'button', className: 'flag-step', textContent: '\u2190 Previous', onclick: () => swap(-1) });
    add(bar, 'button', { type: 'button', className: 'flag-step', textContent: 'Next \u2192', onclick: () => swap(1) });
    const now = add(bar, 'span', { textContent: 'On now: ' }); now.append(current);
    const tick = (words, key) => { const label = add(bar, 'label', {}), box = add(label, 'input', { type: 'checkbox', checked: choice[key] }); label.append(words); box.addEventListener('change', () => { choice[key] = box.checked; store(); }); };
    tick('Go through all packs, not only mine', 'all'); tick('Put on a different pack every time I open this page', 'surprise');
    add(bar, 'span', { className: 'flag-small', textContent: 'The left and right arrow keys do the same. A pack shows from your next game: a game you are in keeps its look.' });
    my.append(slots); fillShelf();
    const writing = (at) => /^(TEXTAREA|SELECT)$/.test(at.tagName) || (at.tagName === 'INPUT' && at.type !== 'checkbox') || at.isContentEditable;
    addEventListener('keydown', (e) => {
      if (!/^Arrow(Left|Right)$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || root.querySelector('dialog[open]') || writing(e.composedPath()[0])) return;
      e.preventDefault(); swap(e.key === 'ArrowLeft' ? -1 : 1);
    });
    return my;
  }
  function fillShelf() {
    slots.replaceChildren(); ownCards.clear();
    for (const pack of mine) {
      const slot = add(slots, 'div', { className: 'col-xs-6 col-md-4' }), card = add(slot, 'div', { className: 'texture-choice', tabIndex: 0, draggable: !pack.written });
      card.dataset.own = pack.id; card.setAttribute('role', 'button'); card.setAttribute('aria-label', `Use ${pack.name}`);
      add(card, 'div', { className: 'name', textContent: pack.name }); add(card, 'div', { className: 'author', textContent: 'Press to use it' }); add(card, 'hr', {});
      add(card, 'img', { className: 'texture-image img-responsive', alt: '', width: 640, height: 400, draggable: false });
      const tools = add(card, 'div', { className: 'flag-tools' }), tool = (textContent, label, onclick) => { const b = add(tools, 'button', { type: 'button', textContent, onclick }); b.setAttribute('aria-label', `${label} ${pack.name}`); b.title = label; b.dataset.tool = label; };
      if (pack.written) add(tools, 'small', { textContent: 'This pack is written in the script.' });
      else { tool('\u2190', 'Move earlier', () => move(pack, -1)); tool('\u2192', 'Move later', () => move(pack, 1)); tool('Change', 'Change', () => form(pack)); tool('Remove', 'Remove', () => remove(pack)); }
      ownCards.set(pack.id, card); live(card, () => apply(whole9(pack.at), pack.name, null)); seen.observe(card);
      card.addEventListener('dragstart', (e) => { large.hide(); held = card; card.classList.add('flag-held'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', pack.name); });
      card.addEventListener('dragend', () => { card.classList.remove('flag-held'); held = null; const order = [...slots.querySelectorAll('[data-own]')].map((c) => c.dataset.own); mine.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); store(); });
      slot.addEventListener('dragover', (e) => { if (!held || held === card || pack.written) return; e.preventDefault(); const from = held.parentNode; /* the held card takes the place of the card it is over */ if (from.compareDocumentPosition(slot) & 4) slot.after(from); else slot.before(from); });
      slot.addEventListener('drop', (e) => { if (held) e.preventDefault(); });
    }
    const box = add(add(slots, 'div', { className: 'col-xs-12 col-sm-6 col-md-4' }), 'div', { className: 'texture-choice flag-add' });
    add(box, 'div', { className: 'name', textContent: 'Add a pack' });
    add(box, 'button', { type: 'button', textContent: 'Save the textures I use now', onclick: () => form(null, valuesNow(), true) });
    add(box, 'button', { type: 'button', textContent: 'Paste addresses', onclick: () => form(null) });
    add(box, 'button', { type: 'button', textContent: 'From a friend', onclick: () => fromLink() });
    if (mine.length) add(box, 'button', { type: 'button', textContent: 'Copy my packs for a friend', onclick: () => copy(shareLine(mine), `${mine.length === 1 ? 'Your pack is' : `Your ${mine.length} packs are`} copied as one line. A friend with this script pastes it under "From a friend".`) });
    if (mine.length) add(box, 'button', { type: 'button', textContent: 'Save my packs as a file', onclick: () => { const a = document.createElement('a'), u = URL.createObjectURL(asFile(mine)); a.href = u; a.download = 'my-texture-packs.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); } });
    light(valuesNow());
  }
  let held = null;
  function keep(words, more) { const ok = store(); fillShelf(); tell(ok ? words : 'This browser did not let the script keep the change. It lasts until you leave the page.', more); }
  function move(pack, by) {
    const at = mine.indexOf(pack), to = at + by; if (to < 0 || to >= mine.length || mine[to].written) return;
    mine.splice(at, 1); mine.splice(to, 0, pack); store(); fillShelf();
    ownCards.get(pack.id).querySelector(`[data-tool="${by < 0 ? 'Move earlier' : 'Move later'}"]`)?.focus({ preventScroll: true });
  }
  function remove(pack) { const at = mine.indexOf(pack); mine.splice(at, 1); keep(`${pack.name} is removed from My packs.`, { undone: () => { mine.splice(at, 0, pack); keep(`${pack.name} is back.`); } }); }
  function takeIn(packs) {
    const before = [...mine], end = mine.findIndex((p) => p.written), news = packs.map(numbered); mine.splice(end < 0 ? mine.length : end, 0, ...news);
    keep(news.length === 1 ? `${news[0].name} is in My packs.` : `${news.length} packs are in My packs.`, { button: news.length === 1 ? `Use ${news[0].name} now` : '', press: () => apply(whole9(news[0].at), news[0].name, null), undone: () => { mine.splice(0, mine.length, ...before); keep('They are taken out again.'); } });
    ownCards.get(news[0].id)?.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }

  /* ---------- Previous and Next ---------- */
  let last = null;
  const line = () => [...mine.map((p) => [whole9(p.at), p.name]), ...(choice.all ? PACKS.map(([folder, name]) => [ofPack(folder), name]) : [])];
  function swap(by) {
    const all = line(); if (!all.length) return tell('My packs is empty. Add a pack first, or tick "Go through all packs".');
    /* from the pack asked for last, so that quick presses count */
    const now = (busy && last ? last : valuesNow()).join(), at = all.findIndex(([values]) => values.join() === now), next = all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length];
    last = next[0]; if (next[0].join() === now) return tell(`${next[1]} is the only pack to go through.`);
    apply(next[0], next[1], null);
  }
  function surprise() {
    const now = valuesNow().join(), others = line().filter(([values]) => values.join() !== now); if (!others.length) return false;
    const [values, name] = others[Math.floor(Math.random() * others.length)]; apply(values, name, null); return true;
  }

  /* ---------- the small windows ---------- */
  function sheet(title) {
    const box = add(root, 'dialog', {}); add(box, 'h2', { textContent: title }); box.addEventListener('close', () => box.remove());
    const said = document.createElement('p'); said.className = 'wrong'; said.setAttribute('role', 'alert');
    return { box, said, row: () => add(box, 'div', { className: 'row' }), button: (to, textContent, onclick, className = '') => add(to, 'button', { type: 'button', textContent, onclick, className }) };
  }
  const NAMES = [['speedpadred', 2], ['speedpadblue', 3], ['speedpad', 1], ['portalred', 5], ['portalblue', 6], ['portal', 4], ['gravitywell', 8], ['splats', 7], ['tiles', 0]];
  /* a pasted block, sorted into the nine boxes: by the words before an address or its file name, the rest in order. Also reads a SharePack */
  function sortOut(text) {
    const at = Array(9).fill(''), rest = [], short = text.trim();
    if (/^[\w-]{1,12}(\|[\w-]{1,12}){7,8}$/.test(short)) { short.split('|').forEach((code, i) => { if (code !== '-') at[i] = `https://i.imgur.com/${code}.png`; }); return { at, found: 9, guessed: 0 }; }
    const letters = (t) => t.toLowerCase().replace(/[^a-z]/g, ''), is = (t) => NAMES.find(([word]) => letters(t).includes(word))?.[1]; let end = 0;
    for (const found of text.matchAll(/https?:\/\/[^\s"'<>|]+/g)) {
      const words = text.slice(end, found.index).split(/[\n|]/).pop(), src = address(found[0].replace(/[,;)]+$/, '')); end = found.index + found[0].length; if (!src) continue;
      const box = is(words) ?? is(src.split(/[?#]/)[0].split('/').pop());
      if (box !== undefined && !at[box]) at[box] = src; else rest.push(src);
    }
    const guessed = rest.length; for (const src of rest) { const free = at.indexOf(''); if (free >= 0) at[free] = src; }
    return { at, found: at.filter(Boolean).length, guessed };
  }
  /* a new pack, or a change to one of yours */
  function form(pack, values = null, nameOnly = false) {
    const { box, said, row, button } = sheet(pack ? 'Change this pack' : nameOnly ? 'Save the textures you use now' : 'Add a pack from addresses');
    const label = (words, input) => { const l = add(box, 'label', {}); l.append(words, input); return input; };
    const name = document.createElement('input'); name.maxLength = 50; name.value = pack?.name ?? (nameOnly ? nameOf(values) : '');
    const inputs = LABELS.map((_, i) => Object.assign(document.createElement('input'), { value: (pack?.at ?? values ?? [])[i] ?? '', spellcheck: false, placeholder: i ? 'Empty: the game\'s own picture' : 'https://' }));
    if (!pack && !nameOnly) {
      const block = label('Paste the addresses here, all in one go. The script sorts them by their file names.', Object.assign(document.createElement('textarea'), { rows: 4, spellcheck: false }));
      const sorted = add(box, 'p', { className: 'small' });
      block.addEventListener('input', () => { const r = sortOut(block.value); inputs.forEach((input, i) => { input.value = r.at[i]; }); sorted.textContent = r.found ? `${r.found} of 9 found.${r.guessed ? ' The file names do not tell which picture is which, so they stand in the order of the game\'s page. Look whether that is right.' : ''}` : block.value.trim() ? 'There is no address in this text that begins with https.' : ''; });
    }
    label('What is the pack called?', name);
    if (nameOnly) add(box, 'p', { className: 'small', textContent: 'The nine addresses in the boxes of this page are saved with it.' }); else LABELS.forEach((words, i) => label(words, inputs[i]));
    box.append(said);
    const foot = row();
    button(foot, pack ? 'Save the change' : 'Add the pack', () => {
      const wrong = inputs.findIndex((input) => input.value.trim() && !address(input.value)); if (wrong >= 0) { said.textContent = `The address of ${LABELS[wrong]} must begin with https and have no spaces.`; inputs[wrong].focus(); return; }
      const made = cleanPack({ name: name.value, at: inputs.map((input) => input.value) });
      if (!cleanName(name.value)) { said.textContent = 'Give the pack a name.'; name.focus(); return; }
      if (!made) { said.textContent = 'Paste at least one address.'; return; }
      box.close();
      if (pack) { const was = { name: pack.name, at: pack.at }; Object.assign(pack, made); keep(`${pack.name} is changed.`, { undone: () => { Object.assign(pack, was); keep(`${pack.name} is as it was.`); } }); } else takeIn([made]);
    }, 'main');
    if (pack) button(foot, 'Copy this pack for a friend', () => copy(shareLine([pack]), `${pack.name} is copied as one line. A friend with this script pastes it under "From a friend".`));
    button(foot, 'Close', () => box.close());
    box.showModal(); (nameOnly || pack ? name : box.querySelector('textarea')).focus();
  }

  /* ---------- sharing: one line of text ---------- */
  function fromLink(given = '') {
    const { box, said, row, button } = sheet('Add packs from a friend'), l = add(box, 'label', { textContent: 'Paste the line a friend sent you. A saved file works too.' });
    const text = add(l, 'textarea', { rows: 4, spellcheck: false }), list = add(box, 'ul', {}); box.append(said);
    const foot = row(), go = button(foot, 'Add them', () => { box.close(); takeIn(packs); }, 'main'); go.hidden = true;
    const file = add(box, 'input', { type: 'file', accept: '.txt,text/plain', hidden: true });
    file.addEventListener('change', async () => { const one = file.files[0]; if (one && one.size < 2e6) { text.value = (await one.text()).split('\n')[0]; text.dispatchEvent(new Event('input')); } });
    button(foot, 'Open a file', () => file.click()); button(foot, 'Close', () => box.close());
    let packs = [];
    text.addEventListener('input', () => {
      const all = readPacks(text.value), have = new Set(mine.map((p) => p.at.join())); packs = all.filter((p) => !have.has(p.at.join()) && have.add(p.at.join())).slice(0, Math.max(0, 200 - mine.length));
      list.replaceChildren(...packs.map((p) => { const hosts = [...new Set(p.at.filter(Boolean).map((v) => (v[0] === '/' ? 'the game' : new URL(v).host)))]; return Object.assign(document.createElement('li'), { textContent: `${p.name}: ${p.at.filter(Boolean).length} of 9 pictures, from ${hosts.join(', ')}` }); }));
      go.hidden = !packs.length; go.textContent = packs.length === 1 ? `Add ${packs[0].name}` : `Add these ${packs.length} packs`;
      said.textContent = packs.length || !text.value.trim() ? '' : all.length ? 'You have these packs already.' : 'There is no pack in this text. Copy the whole line or link and paste it again.';
    });
    if (given) { text.value = given; text.dispatchEvent(new Event('input')); }
    box.showModal(); text.focus();
  }
  async function copy(words, done) {
    try { await navigator.clipboard.writeText(words); tell(done); }
    catch { const { box, row, button } = sheet('Copy this line'), t = add(box, 'textarea', { rows: 5, readOnly: true, value: words }); button(row(), 'Close', () => box.close()); box.showModal(); t.select(); }
  }

  /* ---------- coming here with a pack behind the # ---------- */
  function arrive(first) {
    /* packs brought along in the address are shown first and only added when you say so */
    const brought = /^#take=(flag-packs:[\w-]+)$/.exec(location.hash);
    if (brought) { history.replaceState(history.state, '', location.pathname + location.search); fromLink(brought[1]); return true; }
    const asked = /^#pack=([\w-]{1,40})$/.exec(location.hash);
    if (!asked) return false;
    /* out of the address, so that loading the page again does not do it again */
    history.replaceState(history.state, '', location.pathname + location.search);
    const [, value] = asked, name = PACKS.find(([folder]) => folder === value)?.[1];
    if (!name) { tell('This script does not know that pack.'); return true; }
    const values = ofPack(value);
    if (packOf(values)) cards.get(packOf(values)[0])?.scrollIntoView({ block: 'center' });
    /* only the gallery's own button puts a pack on at once: a link on any other page has to ask */
    let from = ''; try { from = new URL(document.referrer).origin; } catch { /* no page sent the player */ }
    if (first && from === HOME) apply(values, name, null);
    else tell(`A link brought you here with the texture pack ${name}.`, { button: `Use ${name} now`, press: () => apply(values, name, null) });
    return true;
  }

  function start() {
    document.body.append(host);
    if (!whole) { if (/^#pack=/.test(location.hash)) tell('The game has changed its textures page, and this script cannot fill it in any more. Copy the addresses of the pack by hand.'); return; }
    shelf(); light(valuesNow());
    const note = readNote(), on = nameOf(valuesNow());
    if (arrive(true)) return;
    if (choice.surprise && !note && surprise()) return;
    if (on) tell(`${on} is on. Start a game to see it.`, { back: note?.before ?? null });
  }
  /* the page writes your present textures into the boxes while it loads: wait until it has */
  if (document.readyState === 'complete') setTimeout(start); else addEventListener('load', () => setTimeout(start));
  addEventListener('hashchange', () => { if (whole) arrive(false); });
})();
