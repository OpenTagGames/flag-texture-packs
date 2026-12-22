# Flag texture packs

Forty texture packs for the classic flag game. Each pack is nine pictures: walls and pieces, boosts, portals, splats and the gravity well.

![Five of the packs](previews/overview.webp)

## For players

The game loads a pack from web addresses, so the pictures must lie on a web host.

1. Choose a pack in `previews/`.
2. Put its nine pictures from `packs/` on an image host that lets other sites show them. The addresses must begin with https.
3. Open the textures page of the game and paste one address into each box. Then press "Import Textures".

| Box | File |
|---|---|
| Tiles | tiles.png |
| Speedpad, Speedpad (Red), Speedpad (Blue) | speedpad.png, speedpadred.png, speedpadblue.png |
| Portal, Portal (Red), Portal (Blue) | portal.png, portalred.png, portalblue.png |
| Splats | splats.png |
| Gravity Well | gravitywell.png |

To put a pack on with one press instead of nine addresses, use the browser script in [script/](script/README.md).

## For developers and pack makers

- [FORMAT.md](FORMAT.md) says what belongs where in each picture.
- `packs.json` lists the packs with a name, one sentence and tags.
- `python3 tools/check.py packs/waffle` checks the sizes of a pack and whether red and blue stay apart for players with color blindness. It needs [Pillow](https://pypi.org/project/pillow/). Try it on your own pack.

## Licence

[CC BY 4.0](LICENSE) for the pictures and texts, [MIT](script/LICENSE) for everything in `script/` and `tools/`. You may use and change the pictures when you name "Flag texture packs", link to this page and say what you changed. All pictures were drawn for this collection; no art of the game or of another pack is in them. This is an unofficial fan project.
