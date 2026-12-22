# Texture pack script

A browser script for the classic flag game. It puts the packs and mixes of [the gallery](https://opentaggames.github.io/flag-texture-packs/) on with one press, and lets you change them from a small strip in the game.

## For players

1. Add a userscript manager to your browser, for example [Violentmonkey](https://violentmonkey.github.io) or Tampermonkey. In Chrome and Edge, open the extension's details and switch on "Allow user scripts".
2. [Install the script](https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js) and confirm.
3. Press "Put it on" in the gallery. The pack shows from your next game.

In a game, the key `\` or the small button opens the strip. You can choose another key there, and hide the button. "Back to mine" lets the game's own textures through again: the script never changes them.

## Your own packs

1. Open the textures page of the game. "My packs" stands above the game's own packs.
2. Press "Paste addresses" and paste the nine addresses of a pack, all at once. The script sorts them into the right boxes by their file names. Give the pack a name.
3. Press the pack. It shows from your next game. "Undo" brings the earlier one back.

"Previous" and "Next" go through your packs. "Copy my packs for a friend" makes one line of text that your friend pastes under "From a friend".

An example of what you can paste:

    https://pictures.example/red-walls/tiles.png
    https://pictures.example/red-walls/portal.png
    https://pictures.example/red-walls/splats.png

Boxes without an address keep the game's own picture.

## How it works

When a game page opens, the script replaces the nine pictures before the game reads them. The tiles of a mix come from several packs, so the script lays that one picture together. If a picture does not come within eight seconds, the game shows your own textures.

It keeps what is on, your favorites, mixes and key in the store of the userscript manager. Once a day it reads the list of packs from the gallery: names, categories and colors, never code. It sends nothing about you.

## For developers

The packs come from the gallery at `BASE`. To use a folder of your own, change that address and the second `@match` line. The folder holds `packs.json`, `packs/` and `previews/`, and the host must send `Access-Control-Allow-Origin: *`.

The script has no dependencies. It loads `list.json` from the gallery and the pictures of the packs, nothing else. To test it, run `npm install`, `npx playwright install chromium` and `npm test`. The test uses a page of its own and never opens the game.

It was tried with Violentmonkey 2.50.7 in Chromium on a test page that loads its pictures the way the game does, not in a real game yet. It has not been tried in every userscript manager, and the game's page may change. Then the script says so and leaves your textures alone.

## Licence

MIT, see [LICENSE](LICENSE). The script itself is `docs/script/use-packs.user.js`. Playwright, used only for the test, has the Apache 2.0 licence and is not included. This is an unofficial fan script.
