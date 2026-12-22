# Texture pack script

A browser script for the classic flag game. It puts the packs and mixes of [the gallery](https://opentaggames.github.io/flag-texture-packs/) on with one press, and shows all of them on the game's own textures page.

## For players

1. Add a userscript manager to your browser, for example [Violentmonkey](https://violentmonkey.github.io) or Tampermonkey. In Chrome and Edge, open the extension's details and switch on "Allow user scripts".
2. [Install the script](https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js) and confirm.
3. Press "Put it on" in the gallery. The game's textures page opens, and the script fills in the nine boxes and saves them. The pack shows from your next game.

Or open the game's textures page: a shelf there shows every pack with a picture. Choose a group, search by name or maker, press the star for your favorites, and press a pack to put it on. "Undo" brings the earlier one back. The packs that the game has among its own stand below, as before; on the shelf you find them when you search. "Back to mine" in the gallery puts the textures back that you had before the first pack.

## Your own packs

1. On the shelf, press "Paste addresses" and paste the nine addresses of a pack, all at once. The script sorts them into the right boxes by their file names. Give the pack a name.
2. Press the pack. "My packs" shows only your own; there you change, move and remove them.

"Copy my packs for a friend" makes one line of text that your friend pastes under "Import". "Export my packs" saves the same as a file. Pictures on your computer have no address yet: "Upload pictures" leads to the gallery, which says what to do.

An example of what you can paste:

    https://pictures.example/red-walls/tiles.png
    https://pictures.example/red-walls/portal.png
    https://pictures.example/red-walls/splats.png

Boxes without an address keep the game's own picture.

## How it works

The script fills in the nine boxes of the game's textures page and presses its button. It says that a pack is on only after that page has answered. It never runs inside a game. The game takes one picture for all tiles, so a mix shows the tiles of the pack the walls are from.

It keeps what is on, your textures from before, your favorites, and mixes in the store of the userscript manager. Once a day, and once an hour on the textures page, it reads the list of packs from the gallery: names, categories and colors, never code. It sends nothing about you.

## For developers

The packs come from the gallery at `BASE`. To use a folder of your own, change that address and the second `@match` line. The folder holds `packs.json`, `packs/` and `previews/`, and the host must send `Access-Control-Allow-Origin: *`.

The script has no dependencies. It loads `list.json` from the gallery and the pictures of the packs, nothing else. To test it, run `npm install`, `npx playwright install chromium` and `npm test`. The test uses a page of its own and never opens the game.

It was tried with Violentmonkey 2.50.7 in Chromium on a test page that loads its pictures the way the game does, not in a real game yet. It has not been tried in every userscript manager, and the game's page may change. Then the script says so and leaves your textures alone.

## Licence

MIT, see [LICENSE](LICENSE). The script itself is `docs/script/use-packs.user.js`. Playwright, used only for the test, has the Apache 2.0 licence and is not included. This is an unofficial fan script.
