import sys
Y="#FFE21A"; B="#2A4EFC"; K="#1F1D26"; T="#0F8A86"; P="#FF5FA2"; G="#2FA85C"; R="#E8432E"; PAPER="#F6F2E8"

def defs(i, s1, s2):
    return f'''<defs>
<filter id="a{i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="1" seed="{s1}" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3 0 0 0 2.4" result="m"></feColorMatrix><feComposite in="SourceGraphic" in2="m" operator="in" result="s"></feComposite><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="{s1+7}" result="w"></feTurbulence><feDisplacementMap in="s" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap></filter>
<filter id="b{i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="{s2}" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2 0 0 0 1.95" result="m"></feColorMatrix><feComposite in="SourceGraphic" in2="m" operator="in" result="s"></feComposite><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="{s2+3}" result="w"></feTurbulence><feDisplacementMap in="s" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap></filter>
</defs>'''

def ink(i, color, body, dx=0, dy=0):
    return f'<g style="mix-blend-mode: multiply" filter="url(#a{i})" fill="{color}" transform="translate({dx} {dy})">{body}</g>'
def line(i, body, w=3):
    return f'<g style="mix-blend-mode: multiply" filter="url(#b{i})" fill="none" stroke="{K}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{body}</g>'
def solid(i, body):
    return f'<g style="mix-blend-mode: multiply" filter="url(#b{i})" fill="{K}">{body}</g>'

def svg(i, inner, label, w=360, h=360):
    h = 176 if i == 3 else h
    return f'<svg viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{label}" style="display: block; background: {PAPER}">{inner}</svg>'

# 1 — Witch Zoi peeking over today's spell
z = 1
zoi = defs(z, 3, 8) + \
ink(z, Y, '<path d="M118,112 L238,98 L210,14 Z"></path><path d="M202,22 l2,-14 l8,9 l6,-12 l5,13 l8,-6 l-4,16 z"></path>') + \
ink(z, B, '<path d="M112,188 C100,150 118,98 180,96 C242,98 260,150 248,188 C256,196 268,194 274,184 C270,206 246,210 236,198 L124,198 C114,210 90,206 86,184 C92,194 104,196 112,188 Z"></path>', 2, -1.5) + \
solid(z, '<path d="M196,104 l6,-16 l8,12 l10,-2 l6,-14 l4,16 c-6,8 -24,10 -34,4 z"></path>'
         '') + \
line(z, '<path d="M118,112 L238,98 L210,14 Z"></path>'
        '<rect x="148" y="64" width="22" height="15" transform="rotate(-10 159 71)"></rect><path d="M148,66 l11,8 l11,-10" transform="rotate(-10 159 71)"></path>'
        '<path d="M112,188 C100,150 118,98 180,96 C242,98 260,150 248,188 C256,196 268,194 274,184 M112,188 C104,196 92,194 86,184"></path>'
        '<path d="M168,118 c-10,-14 14,-22 20,-8 c4,10 -8,14 -12,8" stroke-width="2.4"></path>'
        '<path d="M140,124 c-6,14 -6,26 -4,34 M226,122 c6,14 6,26 4,34" stroke-width="2.2"></path>'
        '<path d="M150,160 q13,-10 26,0 M196,158 q13,-10 26,0" stroke-width="2.6"></path>'
        '<path d="M172,184 q8,6 16,0" stroke-width="2.4"></path>'
        '') + \
f'<g fill="{PAPER}"><path d="M151,161 q12,8 24,0 q-12,-6 -24,0 z"></path><path d="M197,159 q12,8 24,0 q-12,-6 -24,0 z"></path></g>' + \
ink(z, Y, '<path d="M151,161 q12,8 24,0 q-12,-6 -24,0 z"></path><path d="M197,159 q12,8 24,0 q-12,-6 -24,0 z"></path>') + \
solid(z, '<circle cx="168" cy="163" r="4"></circle><circle cx="214" cy="161" r="4"></circle>') + \
'<g><rect x="40" y="196" width="280" height="148" fill="#FBF9F3" transform="rotate(-1.5 180 270)"></rect>' \
'<rect x="28" y="188" width="54" height="18" fill="#E9DDB4" opacity=".85" transform="rotate(-24 55 197)"></rect>' \
'<rect x="282" y="186" width="54" height="18" fill="#E9DDB4" opacity=".85" transform="rotate(22 309 195)"></rect></g>' + \
ink(z, G, '<text x="182" y="292" text-anchor="middle" font-family="\'Bagel Fat One\', \'Arial Black\', sans-serif" font-size="50" transform="rotate(-1.5 180 270)">cut back on</text>', 2.5, 2) + \
ink(z, P, '<text x="180" y="290" text-anchor="middle" font-family="\'Bagel Fat One\', \'Arial Black\', sans-serif" font-size="50" transform="rotate(-1.5 180 270)">cut back on</text>'
          '<text x="180" y="322" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" letter-spacing="1.6" transform="rotate(-1.5 180 270)">DAY 02 · TRANSFIGURATION</text>') + \
ink(z, B, '<path d="M110,190 c6,-8 26,-8 30,0 l2,18 c-8,6 -26,6 -32,-2 z"></path><path d="M220,188 c6,-8 26,-8 30,0 l-2,18 c-8,6 -26,6 -30,-2 z"></path>', 2, -1.5) + \
line(z, '<path d="M110,190 c6,-8 26,-8 30,0 l2,18 c-8,6 -26,6 -32,-2 z"></path><path d="M220,188 c6,-8 26,-8 30,0 l-2,18 c-8,6 -26,6 -30,-2 z"></path><path d="M120,198 l1,10 M130,197 l1,11 M230,196 l-1,10 M240,196 l-1,11" stroke-width="2"></path>', 2.6)

# 2 — Noa, the Gazette dove
n = 2
noa = defs(n, 5, 6) + \
ink(n, Y, '<path d="M120,158 L92,168 L120,176 Z"></path>'
          '<path d="M138,118 L208,104 L206,116 L140,130 Z"></path>'
          '<path d="M190,40 l7,9 l11,-3 l-5,11 l8,8 l-11,0 l-5,11 l-4,-11 l-11,-1 l8,-8 z"></path>'
          '<rect x="126" y="256" width="110" height="44" transform="rotate(-5 181 278)"></rect>'
          '<path d="M164,226 L160,260 M196,226 L198,260" stroke="' + Y + '" stroke-width="6" stroke-linecap="round"></path>') + \
ink(n, T, '<path d="M140,124 L206,110 L188,44 Z"></path>'
          '<path d="M196,172 C206,124 250,92 298,92 C292,134 262,170 222,186 Z"></path>'
          '<path d="M238,200 L290,184 L276,228 Z"></path>'
          '<ellipse cx="80" cy="186" rx="10" ry="5" transform="rotate(-30 80 186)"></ellipse><ellipse cx="66" cy="204" rx="10" ry="5" transform="rotate(20 66 204)"></ellipse><ellipse cx="96" cy="200" rx="9" ry="5" transform="rotate(60 96 200)"></ellipse>', -2, 1.5) + \
line(n, '<path d="M122,168 C120,130 146,116 178,118 C220,120 252,152 252,190 C252,228 222,246 186,246 C150,246 124,222 122,190"></path>'
        '<path d="M122,158 L92,168 L122,178"></path>'
        '<circle cx="146" cy="150" r="10"></circle>'
        '<path d="M196,172 C206,124 250,92 298,92 C292,134 262,170 222,186"></path><path d="M220,150 l30,-18 M230,162 l30,-16" stroke-width="2.2"></path>'
        '<path d="M238,200 L290,184 L276,228 Z"></path>'
        '<path d="M140,124 L206,110 L188,44 Z"></path>'
        '<path d="M98,174 C88,184 80,196 70,214" stroke-width="2.4"></path>'
        '<g transform="rotate(-5 181 278)"><rect x="126" y="256" width="110" height="44"></rect><path d="M181,256 l0,44" stroke-width="2"></path><path d="M134,276 l38,0 M134,284 l38,0 M134,292 l26,0 M190,268 l38,0 M190,276 l38,0 M190,284 l30,0" stroke-width="1.8"></path></g>') + \
solid(n, '<rect x="134" y="262" width="94" height="7" transform="rotate(-5 181 278)"></rect>') + \
solid(n, '<circle cx="148" cy="151" r="4.4"></circle><circle cx="74" cy="214" r="6"></circle><circle cx="86" cy="208" r="5"></circle>') + \
ink(n, P, '<ellipse cx="164" cy="176" rx="10" ry="5.5"></ellipse>')

# 3 — section emblems: Zip the pika, black cat, mandrake
e = 3
O = "#FF7444"
emb = defs(e, 9, 4) + \
ink(e, O, '<path d="M20,152 C14,112 36,86 66,86 C98,86 116,110 112,152 Z"></path><circle cx="38" cy="90" r="14"></circle><circle cx="94" cy="88" r="14"></circle><circle cx="100" cy="138" r="7"></circle>') + \
ink(e, Y, '<path d="M50,92 L84,86 L72,48 Z"></path><path d="M138,72 l5,12 l13,1 l-10,8 l3,13 l-11,-7 l-11,7 l3,-13 l-10,-8 l13,-1 z"></path><circle cx="150" cy="118" r="3"></circle><circle cx="124" cy="62" r="2.5"></circle>', 1.5, -1) + \
line(e, '<path d="M20,152 C14,112 36,86 66,86 C98,86 116,110 112,152"></path><circle cx="38" cy="90" r="14"></circle><circle cx="94" cy="88" r="14"></circle>'
        '<path d="M50,92 L84,86 L72,48 Z" stroke-width="2.4"></path>'
        '<path d="M100,138 L134,94" stroke-width="3.4"></path>'
        '<path d="M44,124 l-14,-3 M44,130 l-14,3 M90,124 l14,-3 M90,130 l14,3" stroke-width="1.8"></path>', 2.8) + \
solid(e, '<circle cx="56" cy="114" r="4"></circle><circle cx="78" cy="114" r="4"></circle><path d="M63,122 l8,0 l-4,5 z"></path>'
         '<path d="M150,152 C146,112 160,84 186,84 C212,84 226,112 222,152 Z"></path><circle cx="186" cy="74" r="26"></circle>'
         '<path d="M164,62 l-2,-26 l18,14 z M208,62 l2,-26 l-18,14 z"></path>'
         '<path d="M220,146 c30,0 34,-30 16,-40" stroke="' + K + '" stroke-width="8" fill="none" stroke-linecap="round"></path>') + \
f'<g fill="{PAPER}"><path d="M170,74 q8,-7 16,0 q-8,4 -16,0 z"></path><path d="M188,74 q8,-7 16,0 q-8,4 -16,0 z"></path></g>' + \
ink(e, Y, '<path d="M170,74 q8,-7 16,0 q-8,4 -16,0 z"></path><path d="M188,74 q8,-7 16,0 q-8,4 -16,0 z"></path>') + \
ink(e, G, '<ellipse cx="292" cy="42" rx="8" ry="20" transform="rotate(-32 292 42)"></ellipse><ellipse cx="310" cy="32" rx="8" ry="22"></ellipse><ellipse cx="328" cy="42" rx="8" ry="20" transform="rotate(32 328 42)"></ellipse>') + \
ink(e, P, '<path d="M310,60 C334,60 344,84 340,108 C336,130 322,140 310,140 C298,140 284,130 280,108 C276,84 286,60 310,60 Z"></path>', -2, 1.5) + \
line(e, '<path d="M310,60 C334,60 344,84 340,108 C336,130 322,140 310,140 C298,140 284,130 280,108 C276,84 286,60 310,60 Z"></path>'
        '<path d="M300,138 L290,168 M296,154 l-10,2 M320,138 L330,168 M326,154 l10,2" stroke-width="2.4"></path>'
        '<path d="M282,104 L260,92 M266,95 l-4,-8 M338,104 L356,88" stroke-width="2.4"></path>'
        '<path d="M294,88 l8,5 l-8,5 M326,88 l-8,5 l8,5" stroke-width="2.4"></path>'
        '<path d="M344,118 q6,4 2,10 M350,112 q10,8 4,20" stroke-width="2"></path>', 2.8) + \
solid(e, '<ellipse cx="310" cy="114" rx="7" ry="10"></ellipse>')

# 4 — ornaments
o = 4
seeds = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="6" ry="2.6" transform="rotate({r} {x} {y})"></ellipse>' for x,y,r in [(30,30,20),(110,24,-30),(200,40,60),(300,26,10),(60,110,-50),(330,120,30),(24,200,80),(150,180,-20),(260,200,40),(90,300,10),(210,320,-60),(330,300,20)])
orn = defs(o, 12, 15) + \
ink(o, B, seeds + '<path d="M80,170 a40,40 0 1 0 40,-48 a30,30 0 1 1 -40,48 z"></path>'
          '<path d="M250,110 l6,-16 l6,16 l17,1 l-13,10 l5,16 l-15,-9 l-15,9 l5,-16 l-13,-10 z"></path>') + \
ink(o, Y, '<path d="M180,90 L214,140 L146,140 Z"></path><circle cx="180" cy="88" r="6"></circle>'
          '<ellipse cx="290" cy="270" rx="40" ry="28"></ellipse>'
          '<rect x="110" y="236" width="70" height="46" transform="rotate(-8 145 259)"></rect>', 1.5, -1) + \
f'<ellipse cx="290" cy="268" rx="12" ry="6" fill="{PAPER}"></ellipse>' + \
line(o, '<path d="M180,90 L214,140 L146,140 Z"></path><path d="M160,122 l40,0" stroke-width="2"></path>'
        '<ellipse cx="290" cy="270" rx="40" ry="28"></ellipse><ellipse cx="290" cy="268" rx="12" ry="6"></ellipse>'
        '<rect x="110" y="236" width="70" height="46" transform="rotate(-8 145 259)"></rect><path d="M110,238 l35,24 l35,-30" transform="rotate(-8 145 259)"></path>', 2.6)

TILES = [(zoi, 'Witch Zoi peeking over the day’s spell', 'Home — today’s spell'),
         (noa, 'Noa the dove carrying the Gazette', 'Muse — The Gazette'),
         (emb, 'Crowned frog, black cat and scroll emblems', 'Zip · Black cat · Mandrake'),
         (orn, 'Ornaments: seeds, moon, star, party hat, envelope, bagel', 'Ornaments for borders')]

if __name__ == '__main__':
    body = ''.join(f'<figure style="margin:0">{svg(i+1, t[0], t[1])}<figcaption style="font:13px Inter,sans-serif;margin-top:8px">{t[2]}</figcaption></figure>' for i,t in enumerate(TILES))
    open('/home/claude/riso/test.html','w').write('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#EEEBE3}.wrap{display:grid;grid-template-columns:repeat(2,360px);gap:24px;padding:20px}</style></head><body><div class="wrap">'+body+'</div></body></html>')

def dc():
    tiles = ''.join(f'<figure style="margin: 0">{svg(i+1, t[0], t[1])}<figcaption style="margin-top: 8px; font-family: Inter, sans-serif; font-size: 13px; color: #57534B">{t[2]}</figcaption></figure>' for i,t in enumerate(TILES))
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Riso sketches</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&amp;family=Inter:wght@400;500&amp;family=Inter+Tight:wght@500;600&amp;display=swap">
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 784px; height: 900px; box-sizing: border-box; padding: 20px; background: #EEEBE3; color: #141414">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 10px; margin-bottom: 18px; border-bottom: 1px solid #141414; font-family: 'Inter Tight', sans-serif; font-size: 15px; font-weight: 500; letter-spacing: 0.04em"><span>RISO SKETCHES · FIRST PULL</span><span>(04)</span></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: start">{tiles}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":784,"height":900}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
if __name__ == '__main__' and len(sys.argv) > 1:
    open(sys.argv[1], 'w').write(dc())
