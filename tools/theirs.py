"""python3 tools/theirs.py: writes docs/theirs.json, the list of the packs by other makers.
Their pictures stay in their own public repository. This loads them into a temporary folder, checks that each pack is whole, reads a few
colors for "Surprise me" and throws the pictures away. The state of that repository is the one named in docs/mix.js."""
import io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tones import tones

DOCS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs')
AT = re.search(r"const THEIRS = '([^']+)'", open(os.path.join(DOCS, 'mix.js'), encoding='utf-8').read()).group(1)
FILES = ['tiles', 'speedpad', 'speedpadred', 'speedpadblue', 'portal', 'portalred', 'portalblue', 'splats']
# how each pack looks, decided by eye. Dark or light is read from the floor.
PAINTED = 'mltplive isometric corallight plique sketch camsppdark mural circlejerk supreme xmas yinyang ancientgems return granata bowling afloat turbo softpaint wave grace classic classique'.split()
NEON = 'electric coral starlight precisiondark wave twine supremeshine briochedeluxe'.split()

# the categories of docs/categories.json; every one of these packs is in 'classic' first
IN = {
    'clean': 'plumb pastelpro musclescupog musclescupgradients flat element cmyk celeste sniperpack mtbad crystal flatbug sharp bold maxima mumbo 24k chip nom funko jello spongepack softpaint briocheextralight purple terminalpx',
    'precision': 'electric coral precisiondark twine briochedeluxe camsppdark camspplight sniperpack briochelight',
    'neon': 'electric coral starlight sparkle precisiondark wave twine supremeshine briochedeluxe blacklight nom terminalpx camsppdark supreme',
    'materials': 'mural ancientgems turbo bowling return granata',
    'nature': 'afloat xmas',
    'food': 'xmas circlejerk bowling mumbo',
    'cute': 'pastelpro flatbug purple softpaint',
}


def load(path):
    with urllib.request.urlopen(AT + path, timeout=60) as r:
        return r.read()


def one(p):
    try:
        pics = {f: Image.open(io.BytesIO(load(f"{p['url']}/{f}.png"))).convert('RGBA') for f in FILES}
    except Exception as e:
        return p['name'], f'does not load: {e}'
    if pics['tiles'].size != (640, 440) or pics['splats'].size[1] != 240 or any(pics[f].size[1] != 40 for f in FILES[1:7]):
        return p['name'], 'a picture has a wrong size'
    t = tones(pics['tiles'], pics['speedpad'])
    tags = ['dark' if t['dark'] else 'day', 'painted' if p['url'] in PAINTED else 'flat'] + (['neon'] if p['url'] in NEON else [])
    return p['name'], {'id': '_' + p['url'], 'name': p['name'], 'maker': p['author'], 'tags': tags, 'in': (['classic'] + [c for c in IN if p['url'] in IN[c].split()])[:4], 'tones': t['list']}


rows, out = json.loads(load('texturepacks.json')), []
with ThreadPoolExecutor(8) as many:
    for name, got in many.map(one, rows):
        if isinstance(got, str):
            print('left out:', name, got)
        else:
            out.append(got)
with open(os.path.join(DOCS, 'theirs.json'), 'w', encoding='utf-8') as f:
    f.write('{"packs":[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in out) + '\n]}\n')
print(len(out), 'of', len(rows), 'packs written. Now run tools/build.py, which puts their names into the script.')
