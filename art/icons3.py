import icons2 as IC, zine_page2 as Z
from build import ink, PAPER
B, A, O, Y, I = Z.B, Z.A, Z.O, Z.Y, Z.I
kn, kline, cl, dark, star, grp = Z.kn, Z.kline, Z.cl, Z.dark, Z.star, Z.grp
CREAM = '#EEEBE3'
head = '<path d="M38,172 C30,132 56,104 100,104 C144,104 170,132 162,172 C156,196 132,206 100,206 C68,206 44,196 38,172 Z"></path><path d="M44,138 L36,88 L76,112 Z"></path><path d="M156,138 L164,88 L124,112 Z"></path>'
hat = '<path d="M60,116 L148,104 L118,-34 Z"></path>'
crown = '<path d="M110,-22 l2,-14 l8,9 l6,-12 l5,13 l8,-6 l-5,16 z"></path>'
band = '<path d="M67,110 L145,100 L141,86 L71,96 Z"></path>'
eyes = '<path d="M62,152 q18,-14 34,0 q-18,10 -34,0 z"></path><path d="M104,152 q18,-14 34,0 q-18,10 -34,0 z"></path>'
def juno(hatc, bandc, crownc):
    j = kn(head) + dark(head)
    j += kn(hat + crown) + ink(I, hatc, hat) + ink(I, crownc, crown) + kn(band) + ink(I, bandc, band)
    j += kn(eyes) + ink(I, Y, eyes) + dark('<ellipse cx="80" cy="152" rx="3" ry="6"></ellipse><ellipse cx="122" cy="152" rx="3" ry="6"></ellipse>')
    j += kn('<path d="M95,168 l12,0 l-6,6 z"></path>') + ink(I, O, '<path d="M95,168 l12,0 l-6,6 z"></path>')
    j += kline('<path d="M60,172 l-24,-4 M60,180 l-24,6 M142,172 l24,-4 M142,180 l24,6"></path>', 1.6)
    return grp('translate(26 56) scale(.74)', j)
# 1 — the pair: Zagel is a blue head under a yellow hat; Zine is a black cat under a blue hat
v1 = juno(B, Y, Y)
# 2 — same yellow hat as Zagel, and the blue night behind him as a round window
v2 = ink(I, B, '<circle cx="100" cy="132" r="66"></circle>') + juno(Y, O, Y) + kn(star(48, 70, 6) + star(156, 86, 4)) + ink(I, Y, star(48, 70, 6) + star(156, 86, 4))
# 3 — blue hat, plus one aqua paw print: he walked through the wet ink
v3 = juno(B, A, Y) + kn(Z.paw(158, 70, 20, 1.3) + Z.paw(170, 46, 30, 1.1)) + ink(I, A, Z.paw(158, 70, 20, 1.3) + Z.paw(170, 46, 30, 1.1))
ICONS = {'1': v1, '2': v2, '3': v3}
if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for k, body in ICONS.items():
            svg = f'<svg viewBox="0 0 200 200" width="200" height="200" style="display:block;background:{CREAM}">{IC.DEFS}{body}</svg>'.replace(PAPER, CREAM)
            open(f'icon3-{k}.html', 'w').write(f'<html><body style="margin:0">{svg}</body></html>')
            pg = br.new_page(viewport={'width': 200, 'height': 200}, device_scale_factor=5.12)
            pg.goto(f'file:///home/claude/riso/icon3-{k}.html'); pg.wait_for_timeout(600); pg.screenshot(path=f'icon3-{k}.png'); pg.close()
        br.close()
