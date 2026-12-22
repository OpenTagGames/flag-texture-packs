# Your own pack in ten minutes

You need a drawing program that keeps see-through parts, for example [Krita](https://krita.org), [GIMP](https://www.gimp.org) or [Photopea](https://www.photopea.com) in the browser.

1. **Take a start.** Choose colors under "Paint your own" in [the gallery](https://opentaggames.github.io/flag-texture-packs/#paint) and press "Download my pack". You have nine pictures that already work.
2. **Open `tiles.png`** beside [the guide](../docs/template/tiles-guide.png). It shows which piece lies where. The guide is twice as large, the order is the same. You can also begin with the plain [tiles-start.png](../docs/template/tiles-start.png).
3. **Paint the walls** on the left. Go over the pieces and keep their shapes: the game puts them together from these parts. A pattern that repeats every 20 pixels joins up best.
4. **Paint the floor and the pieces** on the right. Each lies in a square of 40 by 40. Paint no shadow under the balls, because the game turns them. Keep red clearly red and blue clearly blue.
5. **Save as PNG in the same size**, 640 by 440. Then check it: `python3 tools/check.py my-pack`. It says so when a size is wrong or two things look alike to players with color blindness.

Then [send it in](https://github.com/OpenTagGames/flag-texture-packs/issues/new?template=new-pack.yml).

The other eight pictures can wait. [FORMAT.md](../FORMAT.md) describes them.
