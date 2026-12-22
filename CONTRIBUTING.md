# Contributing

Thank you for helping. Everybody is welcome, also with a first change.

1. Found a fault? Open an issue and say what you did, what you saw and what you expected.
2. A large change? Open an issue first, so that nobody works for nothing.
3. A new pack: a folder under `docs/packs/` with nine pictures and a file `about.json`, then `python3 tools/build.py`. It draws the preview and takes the entry into `docs/packs.json`. An example of `about.json`: `{"name": "Peach Milk", "about": "One plain sentence.", "tags": ["day", "flat"], "in": ["cute"], "by": "your name"}`. The tags are day or dark, flat or painted, and neon or pixel if it fits; the words for `in` are in `docs/categories.json`. Raise `@version` in the script.
4. Add only pictures you made yourself. Nothing from the game, other packs or picture sites.
5. Run `python3 tools/check.py docs/packs/<your pack>` before you send a pack, and `npm test` in `script/` before you change the script. The script sends nothing, reads no cookie and loads no other script; keep it so.
6. Your change is shared under the licence of the part you change: CC BY 4.0 for pictures, MIT for code.
7. Your commits show your name and email address to everybody. Use the ones you want to show.
