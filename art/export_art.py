import math
"""Export the riso art for the app (dynamic text left out: the app prints it live)."""
import os, json; os.environ['ZINE_LIVE'] = '1'; os.environ['ZINE_BASE'] = '1'
import zine_page2 as Z, pages as PG, icons3 as IC3
from build import ink, PAPER
from PIL import Image
from playwright.sync_api import sync_playwright
WITCH = os.environ.get('ZINE_PALETTE') == 'witch'
OUT = '/home/claude/zine-repo/img/' + ('w/' if WITCH else '')
os.makedirs(OUT, exist_ok=True)
B, A, O, Y, I = Z.B, Z.A, Z.O, Z.Y, Z.I
ff = '@font-face{font-family:"Inter Tight";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/InterTight.woff2)}@font-face{font-family:"Inter";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/Inter.woff2)}'
SC = 2.5
BIG = {'cov-top': 3.6, 'home': 3.6, 'eng-top': 3.6, 'hex-top': 3.6, 'flip-bg': 3.2}
jobs = []
NEWP = '#EEEBE3'
def svg(vb, w, h, body, bg=NEWP):
    body = body.replace(PAPER, NEWP)
    return f'<svg viewBox="{vb}" width="{w}" height="{h}" style="display:block;background:{bg}">{body}</svg>'
# full pages / headers
jobs.append(('home', svg('0 0 400 940', 400, 940, Z.s), 400, 940, None, True))
jobs.append(('eng-top', svg('0 0 400 810', 400, 810, PG.english()), 400, 810, (0, 0, 400, 572), True))
jobs.append(('cov-top', svg('0 0 400 860', 400, 860, PG.coven()), 400, 860, (0, 0, 400, 372), True))
jobs.append(('hex-top', svg('0 0 400 860', 400, 860, PG.hexwork()), 400, 860, (0, 0, 400, 372), True))
L, _ = PG.lamp(200, 0, 54, 720, 240)
jobs.append(('flip-bg', svg('0 0 400 720', 400, 720, PG.DEFS + ink(I, Z.FLOOD, '<rect x="-10" y="-10" width="420" height="740"></rect>') + L), 400, 720, None, True))
jobs.append(('tile', svg('0 0 600 600', 600, 600, PG.DEFS + ink(I, Z.FLOOD, '<rect x="-10" y="-10" width="620" height="620"></rect>')), 600, 600, (100, 100, 500, 500), True))
# cast on transparent paper
def cast(name, vb, body):
    x, y, w, h = vb
    jobs.append((name, svg(f'{x} {y} {w} {h}', w, h, PG.DEFS + body, 'transparent'), w, h, None, False))
cast('zip-cape', (-26, 40, 206, 124), PG.zip_(''))
cast('shoe', (8, 10, 104, 146), PG.horseshoe_(''))
cast('mandrake2', (-50, -74, 100, 152), PG.mandrake_(''))
cast('eon2', (-32, -52, 64, 88), PG.eon_(''))
for k in range(3): cast(f'imp{k+1}', (-2, -3, 50, 54), PG.imp_(k))
import labs as LB
for n, f in LB.LABS.items(): jobs.append(('lab-' + n, f'<svg viewBox="0 0 380 350" width="380" height="350" style="display:block;background:{NEWP}">' + LB.full(f).replace(PAPER, NEWP) + '</svg>', 380, 350, None, True)); BIG['lab-' + n] = 3
if os.environ.get('ONLY'): jobs = [j for j in jobs if j[0].startswith(os.environ['ONLY'])]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    for name, s, w, h, crop, opaque in jobs:
        html = f'/home/claude/riso/x-{name}.html'
        open(html, 'w').write(f'<html><head><style>{ff}html,body{{margin:0;background:{NEWP if opaque else "transparent"}}}</style></head><body>{s}</body></html>')
        pg = br.new_page(viewport={'width': w, 'height': h}, device_scale_factor=BIG.get(name, SC))
        pg.goto('file://' + html); pg.wait_for_timeout(900)
        pg.screenshot(path=f'/home/claude/riso/x-{name}.png', omit_background=not opaque); pg.close()
        im = Image.open(f'/home/claude/riso/x-{name}.png')
        if crop: im = im.crop(tuple(int(v * BIG.get(name, SC)) for v in crop))
        if name == 'tile':      # the page colour has to run on from the drawings without a seam: same mean and spread as their flood
            import numpy as np
            a = np.array(im.convert('RGB').resize((800, 800), Image.LANCZOS)).astype(float); m, d = a.mean((0, 1)), a.std((0, 1))
            tm, td = (((228, 73, 65), (14, 34, 31)) if WITCH else ((91, 99, 190), (31, 33, 22)))
            im = Image.fromarray(np.clip((a - m) * (np.array(td) / d) + tm, 0, 255).round().astype('uint8'))
        im.save(OUT + name + '.webp', quality=60 if name.startswith('lab') else 78 if name in BIG else 82, method=6)
        print(name, im.size, os.path.getsize(OUT + name + '.webp') // 1024, 'KB')
    # the moving pieces of the home print, each cut out on transparent paper
    pos = {}
    D = PG.DEFS + '<defs><clipPath id="legclip"><rect x="0" y="0" width="300" height="205"></rect></clipPath></defs>'
    for name, body in list(Z.MOV.items()) + list(Z.BLINK.items()):
        html = f'/home/claude/riso/x-{name}.html'
        open(html, 'w').write(f'<html><head><style>{ff}html,body{{margin:0;background:transparent}}</style></head><body>' + svg('0 0 400 940', 400, 940, D + f'<g id="L">{body}</g>', 'transparent') + '</body></html>')
        pg = br.new_page(viewport={'width': 400, 'height': 940}, device_scale_factor=SC)
        pg.goto('file://' + html); pg.wait_for_timeout(500)
        bb = pg.evaluate("(() => { const b = document.getElementById('L').getBBox(); return [b.x, b.y, b.width, b.height]; })()")
        x, y = max(0, int(bb[0]) - 6), max(0, int(bb[1]) - 6); w, h = int(bb[2]) + 13, int(bb[3]) + 13
        pg.screenshot(path=f'/home/claude/riso/x-{name}.png', omit_background=True, clip={'x': x, 'y': y, 'width': w, 'height': h}); pg.close()
        Image.open(f'/home/claude/riso/x-{name}.png').save(OUT + name + '.webp', quality=86, method=6, lossless=False)
        pos[name] = [x, y, w, h]
    if not WITCH: open('/home/claude/zine-repo/js/layers.js', 'w').write('// where each moving piece of the home print sits, in the 400 x 940 grid\nexport const LAYERS = ' + json.dumps(pos) + ';\n')
    print(pos)
    br.close()
# icon 1: Juno in the blue witch hat
if WITCH: raise SystemExit
import subprocess; subprocess.run(['python3', '/home/claude/riso/icons3.py'], cwd='/home/claude/riso', check=True)
ic = Image.open('/home/claude/riso/icon3-1.png').convert('RGB')
for n in (512, 192, 180): ic.resize((n, n), Image.LANCZOS).save(OUT + f'icon-{n}.png')
