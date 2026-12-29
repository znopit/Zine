"""Three home-screen icons in the night riso inks. Full bleed (iOS rounds the corners itself)."""
import zine_page2 as Z, poster2 as P2
from build import ink, PAPER
B, A, O, Y, I = Z.B, Z.A, Z.O, Z.Y, Z.I
kn, kline, cl, dark, T, star, paw, grp = Z.kn, Z.kline, Z.cl, Z.dark, Z.T, Z.star, Z.paw, Z.grp
DEFS = Z.s[:Z.s.index('<g clip-path="url(#frame)">')]
flood = ink(I, B, '<rect x="-10" y="-10" width="220" height="220"></rect>')

# A — the lamp: the whole app in one glance. Printed at night, under one light, onto one sheet.
a = flood
cone = '<path d="M86,70 L114,70 L176,206 L24,206 Z"></path>'
a += kline('<path d="M100,-4 L100,46"></path>', 2)
a += kn(cone) + ink(I, A, cone.replace('<path ', '<path fill="url(#coneG)" '))
shade = '<path d="M80,72 L90,44 L110,44 L120,72 Z"></path>'
a += kn(shade) + ink(I, O, shade) + kn('<circle cx="100" cy="74" r="7"></circle>') + ink(I, Y, '<circle cx="100" cy="74" r="7"></circle>')
sheet = '<path d="M40,112 L160,104 L168,196 L32,204 Z"></path>'
a += ink(I, A, '<path d="M45,118 L165,110 L173,202 L37,210 Z"></path>') + kn(sheet)
zt = T(100, 186, 'Z', 92, 800, 0, 'middle', rot=(-3, 100, 156))
a += ink(I, A, zt, 3.5, 3) + ink(I, B, zt)
a += ink(I, A, paw(146, 128, 160, 1.2) + paw(136, 146, 170, 1.2))

# B — Juno wearing Zoi's crowned witch hat (the hat from her own drawings, so it sits next to Zagel)
b = flood
head = '<path d="M38,172 C30,132 56,104 100,104 C144,104 170,132 162,172 C156,196 132,206 100,206 C68,206 44,196 38,172 Z"></path><path d="M44,138 L36,88 L76,112 Z"></path><path d="M156,138 L164,88 L124,112 Z"></path>'
b += kn(head) + dark(head)
hat = '<path d="M58,116 L150,104 L116,8 Z"></path>'
crown = '<path d="M108,20 l2,-14 l8,9 l6,-12 l5,13 l8,-6 l-5,16 z"></path>'
band = '<path d="M66,110 L146,100 L142,88 L70,98 Z"></path>'
b += kn(hat + crown) + ink(I, Y, hat + crown) + kn(band) + ink(I, O, band) + cl(O, hat, 1.6)
eyes = '<path d="M62,152 q18,-14 34,0 q-18,10 -34,0 z"></path><path d="M104,152 q18,-14 34,0 q-18,10 -34,0 z"></path>'
b += kn(eyes) + ink(I, Y, eyes) + dark('<ellipse cx="80" cy="152" rx="3" ry="6"></ellipse><ellipse cx="122" cy="152" rx="3" ry="6"></ellipse>')
b += kn('<path d="M95,168 l12,0 l-6,6 z"></path>') + ink(I, O, '<path d="M95,168 l12,0 l-6,6 z"></path>')
b += kline('<path d="M60,172 l-24,-4 M60,180 l-24,6 M142,172 l24,-4 M142,180 l24,6"></path>', 1.6)
b += kn(star(170, 40, 9) + star(30, 58, 6)) + ink(I, A, star(170, 40, 9) + star(30, 58, 6))

# C — the masthead's Z, knocked out of the ink, with Jupiter sitting on its top bar keeping watch
c = flood
zt = T(100, 192, 'Z', 156, 800, 0, 'middle', rot=(-3, 100, 130))
c += kn(zt) + ink(I, A, zt, 6, 5)
JT='translate(10 34)'
jb = '<path d="M44,58 C40,34 52,20 70,20 C88,20 100,34 96,58 Z"></path>'
jh = '<circle cx="70" cy="10" r="17"></circle>'
c += grp(JT, kn(jb + jh) + f'<g opacity=".28">{ink(I, O, jb + jh)}</g>')
pts = '<path d="M56,4 l-5,-20 l15,11 z M84,4 l5,-20 l-15,11 z"></path><path d="M55,6 C58,-6 82,-6 85,6 C82,14 76,12 70,19 C64,12 58,14 55,6 Z"></path><path d="M94,54 c18,0 22,-18 12,-28" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"></path>'
c += f'<g transform="translate(10 48)"><g opacity=".7">{ink(I, O, pts.replace("#000", O))}{ink(I, B, pts.replace("#000", B))}</g></g>'
c += grp('translate(10 48)', kn('<circle cx="62" cy="4" r="5.4"></circle><circle cx="78" cy="4" r="5.4"></circle><ellipse cx="70" cy="15" rx="6" ry="4"></ellipse>') +
         ink(I, A, '<circle cx="62" cy="4" r="5.4"></circle><circle cx="78" cy="4" r="5.4"></circle>') + dark('<circle cx="62" cy="4" r="2.3"></circle><circle cx="78" cy="4" r="2.3"></circle>') + ink(I, O, '<path d="M68,12 l4,0 l-2,3 z"></path>'))
c += grp(JT, kn('<ellipse cx="58" cy="57" rx="8" ry="4"></ellipse><ellipse cx="82" cy="57" rx="8" ry="4"></ellipse>'))
c += kn(star(166, 30, 8) + star(178, 62, 5)) + ink(I, Y, star(166, 30, 8) + star(178, 62, 5))

ICONS = {'A': a, 'B': b, 'C': c}

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    ff = '@font-face{font-family:"Inter Tight";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/InterTight.woff2)}'
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        for k, body in ICONS.items():
            open(f'/home/claude/riso/icon2-{k}.html', 'w').write(f'<html><head><style>{ff}body{{margin:0}}</style></head><body><svg viewBox="0 0 200 200" width="200" height="200" style="display:block;background:{PAPER}">{DEFS}<g clip-path="none">{body}</g></svg></body></html>')
            pg = br.new_page(viewport={'width': 200, 'height': 200}, device_scale_factor=5.12)
            pg.goto(f'file:///home/claude/riso/icon2-{k}.html'); pg.wait_for_timeout(700); pg.screenshot(path=f'/home/claude/riso/icon2-{k}.png'); pg.close()
        br.close()
