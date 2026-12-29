from build import defs, ink, line, solid, Y, B, K, P, PAPER
import math

I = 40
W, H = 400, 640

def star(cx, cy, r):
    p = []
    for k in range(10):
        a = -math.pi/2 + k*math.pi/5; rr = r if k % 2 == 0 else r*0.45
        p.append(f'{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(p)}"></polygon>'
def dots(x0, y0, x1, y1, step=20, r=3.4):
    out, j, y = [], 0, y0
    while y < y1:
        x = x0 + (step/2 if j % 2 else 0)
        while x < x1: out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"></circle>'); x += step
        y += step*0.8; j += 1
    return ''.join(out)
def knock(shapes): return f'<g fill="{PAPER}">{shapes}</g>'

dress = 'M166,244 C150,300 132,380 112,440 C150,456 250,456 288,440 C268,380 250,300 234,244 Z'
hem = 'M112,440 q12,14 24,2 q12,14 24,2 q12,14 24,2 q12,14 24,2 q12,14 24,2 q12,14 24,2 q12,14 24,2 q12,12 20,0 L280,440 L120,440 Z'
cloud = ''.join(f'<circle cx="{60+x:.1f}" cy="{52+y:.1f}" r="{r}"></circle>' for x, y, r in [(-34,8,14),(-18,-4,16),(2,-10,18),(22,-4,15),(36,6,12),(18,12,14),(-6,12,15),(-24,12,12)])
head = 'M146,214 C132,160 150,116 200,114 C250,116 268,160 254,214 C262,222 274,220 280,210 C276,234 252,238 242,226 L158,226 C148,238 124,234 120,210 C126,220 138,222 146,214 Z'
hat = 'M138,128 L262,112 L236,24 Z'
crown = 'M228,32 l2,-16 l9,10 l7,-14 l5,15 l9,-7 l-5,18 z'
env = '<rect x="174" y="70" width="24" height="16" transform="rotate(-12 186 78)"></rect>'
eon = 'M332,92 C336,122 348,132 374,136 C348,140 336,150 332,180 C328,150 316,140 290,136 C316,132 328,122 332,92 Z'
zine1 = '<rect x="170" y="280" width="64" height="46" transform="rotate(-8 202 303)"></rect>'
zine2 = '<rect x="162" y="298" width="76" height="44" transform="rotate(5 200 320)"></rect>'
hands = '<path d="M150,300 c-6,10 -2,26 10,28 c10,2 16,-6 14,-16 c-2,-10 -14,-18 -24,-12 z"></path><path d="M250,300 c6,10 2,26 -10,28 c-10,2 -16,-6 -14,-16 c2,-10 14,-18 24,-12 z"></path>'
collar = '<path d="M172,240 C160,258 172,272 196,264 C200,262 200,250 200,246 C200,250 200,262 204,264 C228,272 240,258 228,240 Z"></path>'
bow = '<path d="M190,252 C178,242 170,250 176,258 C182,264 194,258 200,254 C206,258 218,264 224,258 C230,250 222,242 210,252 Z"></path><circle cx="200" cy="254" r="5"></circle>'
eyes = '<path d="M166,186 q16,9 30,0 q-16,-7 -30,0 z"></path><path d="M210,184 q16,9 30,0 q-16,-7 -30,0 z"></path>'
cat_eyes = '<path d="M64,484 q8,-7 16,0 q-8,4 -16,0 z"></path><path d="M82,484 q8,-7 16,0 q-8,4 -16,0 z"></path>'
prints = '<rect x="22" y="206" width="30" height="40" transform="rotate(-6 37 226)"></rect><rect x="70" y="214" width="34" height="44" transform="rotate(4 87 236)"></rect>'

svg = defs(I, 61, 62) + f'<defs><clipPath id="dc2"><path d="{dress}"></path></clipPath></defs>'
# far layer, lighter: cloud, stars, ground spots, drying line
svg += f'<g opacity=".8">' + ink(I, P, cloud, 1.5, 1) + ink(I, Y, star(30, 140, 10) + star(356, 420, 11) + star(110, 96, 6)) + \
       ink(I, P, '<ellipse cx="150" cy="566" rx="16" ry="6"></ellipse><ellipse cx="270" cy="574" rx="20" ry="6"></ellipse><ellipse cx="96" cy="592" rx="16" ry="5"></ellipse>') + '</g>'
svg += line(I, '<path d="M50,58 q5,-5 10,0 M66,58 q5,-5 10,0 M56,68 q6,5 12,0" stroke-width="1.8"></path>', 1.8)
svg += f'<g opacity=".85">' + knock(prints) + ink(I, Y, '<rect x="22" y="206" width="30" height="40" transform="rotate(-6 37 226)"></rect>', 1, -1) + \
       ink(I, B, '<rect x="70" y="214" width="34" height="44" transform="rotate(4 87 236)"></rect>', -1, 1) + \
       line(I, '<path d="M-4,196 Q60,222 126,204" stroke-width="1.4"></path>', 1.4) + solid(I, '<rect x="35" y="202" width="3" height="9"></rect><rect x="85" y="210" width="3" height="9"></rect>') + '</g>'
# Eon
svg += ink(I, P, f'<path d="{eon}"></path>', 2, 1.5) + ink(I, B, f'<path d="{eon}" fill="none" stroke="{B}" stroke-width="5" stroke-linejoin="round"></path>') + \
       ink(I, Y, '<rect x="354" y="142" width="40" height="26" transform="rotate(-16 374 155)"></rect>', 1.5, -1) + \
       solid(I, '<circle cx="324" cy="132" r="3.6"></circle><circle cx="340" cy="132" r="3.6"></circle><rect x="356" y="144" width="36" height="5" transform="rotate(-16 374 155)"></rect>') + \
       line(I, '<path d="M326,146 q6,5 12,0"></path>', 2.2)
# Zoi: hat, head, dress
svg += ink(I, Y, f'<path d="{hat}"></path><path d="{crown}"></path>', 1.5, -1)
svg += knock(env) + ink(I, P, env)
svg += ink(I, B, f'<path d="{head}"></path><path d="M178,222 L222,222 L220,252 L180,252 Z"></path>'
                 '<rect x="176" y="452" width="16" height="62"></rect><rect x="210" y="452" width="16" height="62"></rect>')
svg += ink(I, P, ''.join(f'<rect x="176" y="{464+k*12}" width="16" height="6"></rect><rect x="210" y="{464+k*12}" width="16" height="6"></rect>' for k in range(4)) +
                 '<ellipse cx="174" cy="200" rx="9" ry="5"></ellipse><ellipse cx="226" cy="198" rx="9" ry="5"></ellipse>', 1.5, 1)
svg += solid(I, f'<path d="{dress}"></path><path d="{hem}"></path><ellipse cx="180" cy="522" rx="16" ry="8"></ellipse><ellipse cx="222" cy="522" rx="16" ry="8"></ellipse>'
                '<path d="M226,118 l6,-16 l8,12 l10,-2 l6,-14 l4,16 c-6,8 -24,10 -34,4 z"></path>')
svg += f'<g clip-path="url(#dc2)" fill="{PAPER}">{dots(110, 262, 290, 446)}</g>' + knock(collar) + ink(I, P, bow, 1, 1)
svg += knock(eyes) + ink(I, Y, eyes) + solid(I, '<circle cx="188" cy="186" r="4.4"></circle><circle cx="232" cy="184" r="4.4"></circle>')
svg += knock(zine1 + zine2) + ink(I, P, zine1, 2, 1.5) + ink(I, Y, zine2, 1.5, -1) + knock(hands) + ink(I, B, hands)
# only the lines a face needs
svg += line(I, '<path d="M186,136 c-12,-16 16,-26 24,-10 c4,12 -10,16 -14,8" stroke-width="2.4"></path>'
               '<path d="M158,140 c-8,18 -8,34 -6,44 M242,138 c8,18 8,34 6,44 M170,128 c-6,10 -8,20 -8,28" stroke-width="2"></path>'
               '<path d="M166,182 q16,-12 30,0 M210,180 q16,-12 30,0" stroke-width="2.8"></path>'
               '<path d="M192,212 q9,7 18,0" stroke-width="2.6"></path>', 2.4)
# cat with hat
svg += solid(I, '<path d="M44,560 C40,520 52,494 80,494 C108,494 120,520 116,560 Z"></path><circle cx="80" cy="484" r="24"></circle><path d="M60,474 l-3,-24 l18,14 z M100,474 l3,-24 l-18,14 z"></path>'
                f'<path d="M114,554 c26,2 32,-26 14,-36" stroke="{K}" stroke-width="8" fill="none" stroke-linecap="round"></path>')
svg += ink(I, Y, '<path d="M70,466 L118,458 L96,410 Z"></path><circle cx="97" cy="410" r="5"></circle>', 1.5, -1)
svg += knock(cat_eyes) + ink(I, Y, cat_eyes)

# horseshoe emblem (separate)
H_I = 41
shoe = 'M60,30 C30,30 14,58 14,92 C14,118 22,138 30,150 L52,150 C44,136 38,118 38,94 C38,70 46,54 60,54 C74,54 82,70 82,94 C82,118 76,136 68,150 L90,150 C98,138 106,118 106,92 C106,58 90,30 60,30 Z'
holes = ''.join(f'<circle cx="{x}" cy="{y}" r="3.2"></circle>' for x, y in [(24,84),(24,108),(29,130),(96,84),(96,108),(91,130)])
horseshoe = defs(H_I, 71, 72) + ink(H_I, Y, f'<path d="{shoe}"></path>', 1.5, -1) + knock(holes) + \
    ink(H_I, P, '<path d="M60,30 C50,18 36,16 36,26 C36,34 50,34 60,30 C70,34 84,34 84,26 C84,16 70,18 60,30 Z"></path><circle cx="60" cy="30" r="5.5"></circle><path d="M56,34 l-8,16 l6,-2 M64,34 l8,16 l-6,-2"></path>', 1, 1) + \
    solid(H_I, '<circle cx="51" cy="90" r="3.4"></circle><circle cx="69" cy="90" r="3.4"></circle>') + \
    ink(H_I, P, '<ellipse cx="45" cy="100" rx="5" ry="3"></ellipse><ellipse cx="75" cy="100" rx="5" ry="3"></ellipse>') + \
    line(H_I, '<path d="M54,100 q6,5 12,0"></path>', 2.2) + ink(H_I, B, star(108, 40, 8) + star(14, 46, 5))

if __name__ == '__main__':
    head_css = '<style>body{margin:0;background:#EEEBE3;display:flex;gap:20px;align-items:flex-start}</style>'
    open('/home/claude/riso/poster2.html', 'w').write(f'<html><head>{head_css}</head><body><svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="display:block;background:{PAPER}">{svg}</svg><svg viewBox="0 0 124 164" width="248" height="328" style="display:block;background:{PAPER}">{horseshoe}</svg></body></html>')
