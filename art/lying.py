from build import defs, ink, line, solid, Y, B, K, P, PAPER
import poster2 as P2

I = 70
def knock(x): return f'<g fill="{PAPER}">{x}</g>'
def grp(t, x): return f'<g transform="{t}">{x}</g>'

# Zoi lying on her belly along the floor, chin on her hands, feet up; the black cat loafing in front of her
legs = '<path d="M64,222 C56,190 46,160 40,132 L58,126 C66,156 76,186 84,214 Z"></path><path d="M92,218 C92,186 92,156 96,124 L114,126 C112,156 110,186 110,216 Z"></path>'
stripes = '<path d="M50,176 l18,-6 l2,7 l-18,6 z M46,158 l18,-6 l2,7 l-18,6 z M92,178 l19,0 l0,7 l-19,0 z M93,160 l19,1 l0,7 l-19,-1 z"></path>'
shoes = '<ellipse cx="46" cy="124" rx="15" ry="9" transform="rotate(-70 46 124)"></ellipse><ellipse cx="106" cy="118" rx="15" ry="9" transform="rotate(-95 106 118)"></ellipse>'
body = '<path d="M112,250 C106,224 124,204 156,202 L220,202 C238,204 246,222 244,250 Z"></path>'
dress_dots = ''.join(f'<circle cx="{x}" cy="{y}" r="3.6"></circle>' for x, y in [(132,236),(152,218),(152,246),(172,232),(192,218),(192,244),(212,232),(228,240),(226,214)])
collar = '<path d="M226,206 C240,206 248,220 244,232 L230,232 C232,222 230,214 222,210 Z"></path>'
arm = '<path d="M226,224 C240,232 252,240 262,244 L258,252 C246,250 232,244 220,236 Z"></path>'
hands = '<ellipse cx="268" cy="244" rx="15" ry="10"></ellipse><ellipse cx="296" cy="244" rx="15" ry="10"></ellipse>'
HT = 'translate(142 72) scale(.72)'   # Zoi's head, chin resting on the hands
eyes = '<path d="M166,186 q16,9 30,0 q-16,-7 -30,0 z"></path><path d="M210,184 q16,9 30,0 q-16,-7 -30,0 z"></path>'

svg = defs(I, 101, 102)
svg += grp('translate(66 0)', ink(I, B, legs) + ink(I, P, stripes, 1, 1) + solid(I, shoes))
svg += solid(I, body) + knock(dress_dots) + knock(collar) + ink(I, P, '<ellipse cx="236" cy="218" rx="7" ry="4" transform="rotate(70 236 218)"></ellipse>', 1, 1)
svg += knock(arm) + ink(I, B, arm)
head = grp(HT, knock(f'<path d="{P2.head}"></path>') + ink(I, Y, f'<path d="{P2.hat}"></path><path d="{P2.crown}"></path>', 1.5, -1) + knock(P2.env) + ink(I, P, P2.env) +
           ink(I, B, f'<path d="{P2.head}"></path>') + solid(I, '<path d="M226,118 l6,-16 l8,12 l10,-2 l6,-14 l4,16 c-6,8 -24,10 -34,4 z"></path>') +
           ink(I, P, '<ellipse cx="174" cy="200" rx="9" ry="5"></ellipse><ellipse cx="226" cy="198" rx="9" ry="5"></ellipse>', 1.5, 1) +
           knock(eyes) + ink(I, Y, eyes) + solid(I, '<circle cx="190" cy="186" r="4.4"></circle><circle cx="234" cy="184" r="4.4"></circle>') +
           line(I, '<path d="M186,136 c-12,-16 16,-26 24,-10 c4,12 -10,16 -14,8" stroke-width="2.6"></path><path d="M158,140 c-8,18 -8,34 -6,44 M242,138 c8,18 8,34 6,44" stroke-width="2.2"></path><path d="M166,182 q16,-12 30,0 M210,180 q16,-12 30,0" stroke-width="3"></path><path d="M192,212 q9,7 18,0" stroke-width="2.8"></path>', 2.6))
svg += head
svg += knock(hands) + ink(I, B, hands) + line(I, '<path d="M262,247 l0,6 M270,247 l0,6 M290,247 l0,6 M298,247 l0,6" stroke-width="1.6"></path>', 1.6)

# the black cat, loafing, looking at Zoi, in a blue party hat
cat = '<path d="M330,250 C326,222 346,208 372,208 C398,208 414,224 410,250 Z"></path><circle cx="344" cy="212" r="22"></circle><path d="M328,202 l-4,-22 l17,11 z M358,198 l6,-21 l-17,10 z"></path>'
tail = f'<path d="M408,246 c14,0 20,-10 10,-22" stroke="{K}" stroke-width="7" fill="none" stroke-linecap="round"></path>'
paws = '<ellipse cx="332" cy="249" rx="9" ry="4.5"></ellipse><ellipse cx="352" cy="250" rx="9" ry="4.5"></ellipse>'
catey = '<path d="M328,214 q7,-6 14,0 q-7,4 -14,0 z"></path><path d="M345,214 q7,-6 14,0 q-7,4 -14,0 z"></path>'
cathat = '<path d="M330,196 L358,188 L340,150 Z"></path>'
band = '<path d="M334.3,177 L352.6,172.6 L355.6,180 L332,186 Z"></path>'
svg += grp('translate(22 0)', solid(I, cat + tail + paws) + knock(catey) + ink(I, Y, catey) + knock(cathat) + ink(I, B, cathat) + knock(band) + ink(I, Y, band) + ink(I, Y, '<circle cx="340" cy="150" r="5"></circle>', 1, -1) + line(I, cathat + '<circle cx="340" cy="150" r="5"></circle>', 1.1))

VB = '96 70 366 192'
if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    from PIL import Image, ImageDraw, ImageFont
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport={'width': 512, 'height': 512})
        pg.set_content(f'<html><body style="margin:0"><div style="width:512px;height:512px;background:#EEEBE3;display:flex;align-items:center;justify-content:center"><svg viewBox="{VB}" width="480" height="252" style="margin-top:24px">{svg}</svg></div></body></html>')
        pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/riso/icon-G.png')
        pg.set_viewport_size({'width': 732, 'height': 384})
        pg.set_content(f'<html><body style="margin:0;background:#EEEBE3"><svg viewBox="{VB}" width="732" height="384">{svg}</svg></body></html>')
        pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/riso/lying-big.png'); b.close()
    sheet = Image.new('RGB', (2 * 200 + 40, 260), (150, 140, 130)); d = ImageDraw.Draw(sheet)
    for n, (k, lab) in enumerate([('A', 'A'), ('G', 'B')]):
        im = Image.open(f'/home/claude/riso/icon-{k}.png').convert('RGB').resize((180, 180), Image.LANCZOS)
        mask = Image.new('L', (180, 180), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 179, 179), 40, fill=255)
        x = 20 + n * 200; sheet.paste(im, (x, 20), mask); d.text((x + 82, 215), lab, fill=(255, 255, 255), font=ImageFont.load_default(size=28))
    sheet.save('/home/claude/riso/Icon A vs B.png')
