# Flag texture packs

[![A ball rolls through five of the packs](media/film.webp)](https://opentaggames.github.io/flag-texture-packs/)

**[Open the gallery](https://opentaggames.github.io/flag-texture-packs/)**: roll a ball in each of the forty packs, put one on, or paint your own.

Forty looks for the classic flag game. Free to use and to change.

![The gallery with a card for each pack](media/gallery.webp)

## Put one on

1. The first time, add [Violentmonkey](https://violentmonkey.github.io/get-it/) to your browser and [install the script](https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js).
2. Press "Put it on" on a pack in the gallery. The game's textures page opens and the script puts the pack on.
3. Start a game.

"Undo" brings your earlier textures back. The script also keeps a shelf for packs from elsewhere: [what it can do](script/README.md). Without the script, "Copy the nine addresses" works too.

## Paint your own in ten minutes

Choose four colors in [the gallery](https://opentaggames.github.io/flag-texture-packs/#paint) and download the pack. To draw your own walls and pieces, follow [these five steps](template/README.md).

![The guide shows which piece lies where](docs/template/tiles-guide.png)

## Send yours in

[Open this form](https://github.com/OpenTagGames/flag-texture-packs/issues/new?template=new-pack.yml) and drop your zip file into it. You can also [send a change](CONTRIBUTING.md): nine pictures, one entry in `docs/packs.json`, done. The gallery builds itself from that file.

## For developers

- `python3 -m http.server` in `docs/` shows the gallery at port 8000.
- `python3 tools/build.py` checks all packs, draws missing previews and updates the list in the script. It needs [Pillow](https://pypi.org/project/pillow/).
- [FORMAT.md](FORMAT.md) says what belongs in each of the nine pictures.
- `docs/` is the gallery page, with all packs in `docs/packs/`.
- `docs/field.js` draws a map from the nine pictures alone. Copy it into your own project if you like.

## Licence

[CC BY 4.0](LICENSE) for pictures and texts: name "Flag texture packs", link to this page and say what you changed. [MIT](script/LICENSE) for all code. No art of the game or of another maker is in here. This is an unofficial fan project, not made by the makers of the game.
