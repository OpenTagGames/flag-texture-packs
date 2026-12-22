"""python3 tools/build.py: run it after a change to docs/packs.json or docs/packs/.
Checks every pack, draws missing previews, and writes the pack list into the browser script. The gallery page reads packs.json itself."""
import json, os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import check

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs')
FILES = ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats', 'gravitywell']
script = open(os.path.join(ROOT, 'script', 'use-packs.user.js'), encoding='utf-8').read()
scene = [[int(n, 36) for n in s.split(',')] for s in re.search(r'SCENE = `([^`]+)`', script).group(1).split()]


def preview(folder):
    """the small map of the script, drawn from the nine pictures"""
    pics = [Image.open(os.path.join(folder, f + '.png')).convert('RGBA') for f in FILES]
    out = Image.new('RGBA', (640, 400), '#0b0d12')
    for sheet, x, y, size, to_x, to_y in scene:
        cut = pics[sheet].crop((x, y, x + size, y + size))
        out.alpha_composite(cut, (to_x, to_y))
    return out.convert('RGB')


def main():
    with open(os.path.join(ROOT, 'packs.json'), encoding='utf-8') as f:
        packs = json.load(f)['packs']
    bad = 0
    for p in packs:
        if not re.fullmatch(r'[a-z0-9-]{2,40}', p['id']) or not all(p.get(k) for k in ('name', 'about', 'tags')) or "'" in p['name']:
            sys.exit(f"packs.json: {p['id']} needs a plain id, a name, a sentence about it and tags")
        folder = os.path.join(ROOT, 'packs', p['id'])
        faults = check(folder)
        if faults:
            print(p['name'] + ':', '; '.join(faults))
        bad += any('missing' in f or ' by ' in f for f in faults)
        to = os.path.join(ROOT, 'previews', p['id'] + '.webp')
        if not bad and not os.path.exists(to):
            preview(folder).save(to, quality=90)
            print('preview drawn:', p['name'])
    if bad:
        sys.exit('Pictures are missing or have a wrong size.')
    rows = ''.join(f"    ['{p['id']}', '{p['name']}'],\n" for p in packs)
    new = re.sub(r"(const PACKS = \[\n)(?:    \[.*\],\n)*(  \];)", lambda m: m[1] + rows + m[2], script, count=1)
    with open(os.path.join(ROOT, 'script', 'use-packs.user.js'), 'w', encoding='utf-8') as f:
        f.write(new)
    print(len(packs), 'packs written into the script.', '' if new == script else 'Raise its @version, so that players get the new list.')


main()
