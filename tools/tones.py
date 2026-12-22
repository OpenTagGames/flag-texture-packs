"""The main colors of a pack, for "Surprise me": wall, floor, boost, spike, red ball."""
def middle(picture, box):
    cut = picture.crop(box).convert('RGBA')
    seen = [p for p in cut.getdata() if p[3] > 128] or [(0, 0, 0, 255)]
    return [round(sum(p[i] for p in seen) / len(seen)) for i in range(3)]


def tones(tiles, pad):
    cell = lambda c, r: (c * 40, r * 40, c * 40 + 40, r * 40 + 40)
    # 220,220: the four quarters of a wall with walls all round it
    list_ = [middle(tiles, (220, 220, 260, 260)), middle(tiles, cell(13, 4)), middle(pad, (0, 0, 40, 40)), middle(tiles, cell(12, 0)), middle(tiles, cell(14, 0))]
    r, g, b = list_[1]
    return {'dark': 0.21 * r + 0.72 * g + 0.07 * b < 115, 'list': ['%02x%02x%02x' % tuple(c) for c in list_]}
