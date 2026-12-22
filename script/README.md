# Texture pack script

A browser script for the textures page of the classic flag game. It gives you a shelf for your own texture packs and puts one on with a single press, instead of nine addresses by hand.

## For players

1. Add a userscript manager to your browser, for example [Violentmonkey](https://violentmonkey.github.io).
2. Open `use-packs.user.js` in this folder, press "Raw" and confirm the installation.
3. Open the textures page of the game. "My packs" now stands above the game's own packs.
4. Press "Paste addresses" and paste the nine addresses of a pack, all at once. The script sorts them into the right boxes by their file names. Give the pack a name.
5. Press the pack. It shows from your next game. "Undo" brings the earlier one back.

"Previous" and "Next" go through your packs. "Copy my packs for a friend" makes one line of text that your friend pastes under "From a friend".

An example of what you can paste:

    https://pictures.example/red-walls/tiles.png
    https://pictures.example/red-walls/portal.png
    https://pictures.example/red-walls/splats.png

Boxes without an address keep the game's own picture.

## For developers

You can show a whole folder of packs from your own web host. Fill in `HOST` and `HOSTED` near the top of the script. The folder holds `packs/<folder>/<picture>.png` and `previews/<folder>.webp`, and the host must send `Access-Control-Allow-Origin: *`.

The script has no dependencies and makes no requests itself apart from loading pictures. It keeps your packs only in your browser. To test it, run `npm install`, `npx playwright install chromium` and `npm test`. The test uses a page of its own and never opens the game.

It has not been tried in every userscript manager, and the game's page may change. Then the script says so and leaves your textures alone.

## Licence

MIT, see [LICENSE](LICENSE). Playwright, used only for the test, has the Apache 2.0 licence and is not included. This is an unofficial fan script.
