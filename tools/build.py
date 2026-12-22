"""python3 tools/build.py: run it after a change to docs/packs.json or docs/packs/.
Checks every pack, draws missing previews and the sheet of small pieces, and writes the pack lists and docs/mix.js into the browser script.
The gallery page reads packs.json itself. The packs by other makers come from tools/theirs.py."""
import json, os, re, sys, time
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import check
from tones import tones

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


# the pieces of the mixer in the order of docs/mix.js, without the walls: sheet and corner of the 40 pixels that stand for it
PIECES = [(0, 520, 160), (0, 560, 160), (0, 560, 120), (0, 520, 240), (0, 480, 40), (0, 480, 0), (0, 480, 160), (0, 560, 40), (0, 560, 0), (1, 0, 0), (4, 0, 0), (7, 0, 0)]
SMALL = 60
# a small hill of wall: column and row in tiles.png in steps of 20 pixels, then the place, in base 36
HILL = 'hc12 bh13 ef03 ic22 5c32 bb33 cb23 6c42 9f53 ch43 eg04 bc14 hl15 0f05 cc24 bc34 hl35 il25 cc44 9g54 nf55 il45'


def small(folder):
    """one row of the sheet of small pieces"""
    pics = [Image.open(os.path.join(folder, f + '.png')).convert('RGBA') for f in FILES]
    row = Image.new('RGBA', (SMALL * (len(PIECES) + 1), SMALL))
    hill, floor = Image.new('RGBA', (120, 120)), pics[0].crop((520, 160, 560, 200))
    for n in range(9):
        hill.paste(floor, (n % 3 * 40, n // 3 * 40))
    for c, w, x, y in [[int(n, 36) * 20 for n in q] for q in HILL.split()]:
        hill.alpha_composite(pics[0].crop((c, w, c + 20, w + 20)), (x, y))
    row.paste(hill.resize((SMALL, SMALL), Image.LANCZOS), (0, 0))
    for n, (sheet, x, y) in enumerate(PIECES, 1):
        size = 120 if sheet == 7 else 40
        row.paste(pics[sheet].crop((x, y, x + size, y + size)).resize((SMALL, SMALL), Image.LANCZOS), (n * SMALL, 0))
    return row


def take_in(known):
    """a new pack is a folder with its pictures and about.json: its entry goes into packs.json, and about.json goes away"""
    path = os.path.join(ROOT, 'packs.json')
    with open(path, encoding='utf-8') as f:
        whole = json.load(f)
    packs, done = whole['packs'], []
    for id_ in sorted(os.listdir(os.path.join(ROOT, 'packs'))):
        about = os.path.join(ROOT, 'packs', id_, 'about.json')
        if not os.path.exists(about):
            continue
        with open(about, encoding='utf-8') as f:
            said = json.load(f)
        entry = {'id': id_, **{k: said[k] for k in ('name', 'about', 'tags', 'in', 'by') if k in said}}
        old = next((n for n, p in enumerate(packs) if p['id'] == id_), None)
        if old is None:
            packs.append(entry)
        else:
            packs[old] = entry
        done.append(about)
    for p in packs:
        if not re.fullmatch(r'[a-z0-9][a-z0-9-]{1,39}', p['id']) or not all(p.get(k) for k in ('name', 'about', 'tags', 'in')) or "'" in p['name']:
            sys.exit(f"{p['id']} needs a plain id, a name without an apostrophe, a sentence about it, tags and its categories")
        wrong = [c for c in p['in'] if c not in known]
        if wrong or len({'day', 'dark'} & set(p['tags'])) != 1 or len({'flat', 'painted'} & set(p['tags'])) != 1:
            sys.exit(f"{p['id']}: {'no such category: ' + ', '.join(wrong) if wrong else 'the tags need one of day and dark, and one of flat and painted'}")
    if len({p['name'] for p in packs}) != len(packs):
        sys.exit('Two packs have the same name.')
    with open(path + '.new', 'w', encoding='utf-8') as f:
        f.write('{"version":1,"packs":[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False) for p in packs) + '\n]}\n')
    os.replace(path + '.new', path)
    for about in done:
        os.remove(about)
    return packs


def main():
    with open(os.path.join(ROOT, 'categories.json'), encoding='utf-8') as f:
        packs = take_in({c['id'] for c in json.load(f)['categories']})
    bad = 0
    for p in packs:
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
    sheet, colors = Image.new('RGBA', (SMALL * (len(PIECES) + 1), SMALL * len(packs))), {}
    for n, p in enumerate(packs):
        folder = os.path.join(ROOT, 'packs', p['id'])
        sheet.paste(small(folder), (0, n * SMALL))
        colors[p['id']] = tones(Image.open(os.path.join(folder, 'tiles.png')).convert('RGBA'), Image.open(os.path.join(folder, 'speedpad.png')).convert('RGBA'))['list']
    # one picture for each piece, because the page shows one piece at a time
    os.makedirs(os.path.join(ROOT, 'pieces'), exist_ok=True)
    keys = re.findall(r"\{ k: '(\w+)'", open(os.path.join(ROOT, 'mix.js'), encoding='utf-8').read())
    for n, k in enumerate(keys):
        sheet.crop((n * SMALL, 0, (n + 1) * SMALL, sheet.height)).save(os.path.join(ROOT, 'pieces', k + '.webp'), quality=82, method=6)
    with open(os.path.join(ROOT, 'colors.json'), 'w', encoding='utf-8') as f:
        json.dump(colors, f, separators=(',', ':'))
    with open(os.path.join(ROOT, 'scene.json'), 'w', encoding='utf-8') as f:
        json.dump(scene, f, separators=(',', ':'))
    with open(os.path.join(ROOT, 'theirs.json'), encoding='utf-8') as f:
        theirs = json.load(f)['packs']
    # docs/list.json: all the script needs to know about the packs. It reads the file again once a day, and holds a copy for the start
    with open(os.path.join(ROOT, 'categories.json'), encoding='utf-8') as f:
        list_ = {'made': int(time.time()), 'categories': [[c['id'], c['name']] for c in json.load(f)['categories']],
                 'packs': [[p['id'], p['name'], p.get('by', ''), p['tags'], p['in'], colors[p['id']], n] for n, p in enumerate(packs)]
                 + [[p['id'], p['name'], p['maker'], p['tags'], p['in'], p['tones'], -1] for p in theirs]}
    to = os.path.join(ROOT, 'list.json')
    if os.path.exists(to):
        with open(to, encoding='utf-8') as f:
            old = json.load(f)
        if {**old, 'made': 0} == {**list_, 'made': 0}:
            list_ = old
    text = json.dumps(list_, ensure_ascii=False, separators=(',', ':'))
    with open(to, 'w', encoding='utf-8') as f:
        f.write(text)
    new = re.sub(r"  const BUILT_IN = .*;\n", lambda m: '  const BUILT_IN = ' + text + ';\n', script, count=1)
    with open(os.path.join(ROOT, 'mix.js'), encoding='utf-8') as f:
        shared = re.search(r'/\* >>> shared \*/\n.*?/\* <<< shared \*/\n', f.read(), re.S).group(0)
    new = re.sub(r'/\* >>> shared \*/\n.*?/\* <<< shared \*/\n', lambda m: shared, new, count=1, flags=re.S)
    with open(os.path.join(ROOT, 'script', 'use-packs.user.js'), 'w', encoding='utf-8') as f:
        f.write(new)
    print(len(packs), 'packs and', len(theirs), 'by other makers written into the script.', 'Scripts already installed read the new list by themselves.')


lock = os.path.join(os.path.dirname(ROOT), 'tools', '.building')
try:
    os.mkdir(lock)
except FileExistsError:
    sys.exit('Another build is running. If not, remove the folder tools/.building.')
try:
    main()
finally:
    os.rmdir(lock)
