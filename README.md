# Flag texture packs

[![A ball rolls through five of the packs](media/film.webp)](https://opentaggames.github.io/flag-texture-packs/)

**[Open the gallery](https://opentaggames.github.io/flag-texture-packs/)**: roll a ball in more than a hundred packs, mix their pieces, and put your mix on.

Fifty-one packs of our own, free to use and to change, beside the sixty packs that players made for the classic flag game.

## Mix your own

Click a wall, a boost, a flag or any other piece on the field. A strip shows that piece from every pack: choose one. "Surprise me" makes a mix whose colors suit each other, and "Copy the link" holds the whole mix for a friend. The star keeps a pack or a mix among your favorites, in your browser only.

![The gallery with a card for each pack](media/gallery.webp)

## Put one on

1. The first time, follow the two steps under the field in the gallery: add an extension that runs small scripts, and [install our script](https://opentaggames.github.io/flag-texture-packs/script/use-packs.user.js). Then the page says "Ready".
2. Press "Put it on". That is all: the pack shows from your next game.

In a game, press `\` or the small button with four colors. A strip opens with your favorites, all packs by category, single pieces to mix, "Surprise me" and "Back to mine", which gives you the game's own textures again. New packs arrive by themselves. [What the script does and keeps](script/README.md).

Without the script, "Copy the nine addresses" works for a single pack.

## Paint your own in ten minutes

Choose four colors in [the gallery](https://opentaggames.github.io/flag-texture-packs/#paint) and download the pack. To draw your own walls and pieces, follow [these five steps](template/README.md).

![The guide shows which piece lies where](docs/template/tiles-guide.png)

## Send yours in

[Open this form](https://github.com/OpenTagGames/flag-texture-packs/issues/new?template=new-pack.yml) and drop your zip file into it. You can also [send a change](CONTRIBUTING.md): nine pictures and a short text file, done. The gallery builds itself from that file.

## For developers

- `python3 -m http.server` in `docs/` shows the gallery at port 8000.
- `python3 tools/build.py` checks all packs, draws missing previews and updates the list in the script. It needs [Pillow](https://pypi.org/project/pillow/).
- [FORMAT.md](FORMAT.md) says what belongs in each of the nine pictures.
- `docs/` is the gallery page, with all packs in `docs/packs/`.
- A new pack is one folder in `docs/packs/` with nine pictures and a file `about.json`; `tools/build.py` takes its entry into `docs/packs.json`. The categories stand in `docs/categories.json`.
- `docs/mix.js` lays a mix together, on the page and in the script. `tools/build.py` copies it into the script.
- `python3 tools/theirs.py` writes `docs/theirs.json`, the list of the packs by other makers. Their pictures are not in here: the page loads them from [their public repository](https://github.com/TagPro-gg/tagpro-texture-packs) at one fixed state.
- `docs/field.js` draws a map from the nine pictures alone. Copy it into your own project if you like.

## Licence

[CC BY 4.0](LICENSE) for pictures and texts: name "Flag texture packs", link to this page and say what you changed. [MIT](script/LICENSE) for all code. These licences cover our own packs and our code only: the packs by other makers belong to them, and no picture of theirs is in here. This is an unofficial fan project, not made by the makers of the game.
