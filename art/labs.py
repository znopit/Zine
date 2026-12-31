"""Hexwork topics, one print each. The title is made of the thing the lab works with: film, cut paper, toy blocks.
PHOTOGRAPHY: the moon has come for its passport photo and shuts its eye at every flash.
COLLAGE: a cat has cut itself out of the paper and is trying on other parts.
MELANIE: the doll's house cries; everyone is used to it and takes the teacup to work.
RISO: a white dachshund walks through the press to get its colours; the inks miss it, and its eye has gone ahead."""
import zine_page2 as Z, pages as PG
from zine_page2 import kn, kline, cl, dark, T, star
from build import ink, PAPER
B, A, O, Y, I = Z.B, Z.A, Z.O, Z.Y, Z.I
W, H = 380, 350
def P(d, extra=''): return f'<path d="{d}"{" " + extra if extra else ""}></path>'
def R(x, y, w, h, extra=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}"{" " + extra if extra else ""}></rect>'
def C(x, y, r, ry=None): return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{ry or r}"></ellipse>'
def G(t, x): return Z.pressed(t, x)
def put(c, x): return kn(x) + (dark(x) if c == 'K' else ink(I, c, x))
def tint(c, x, o=.3): return f'<g opacity="{o}">{ink(I, c, x)}</g>'
def edge(x, w=6): return f'<g fill="{PAPER}" stroke="{PAPER}" stroke-width="{w}" stroke-linejoin="round" filter="url(#k{I})">{x}</g>'   # the white rim scissors leave
ALL = R(-10, -10, W + 20, H + 20)
def pats():
    def pt(n, w, body, r=0): return f'<pattern id="{n}" width="{w}" height="{w}" patternUnits="userSpaceOnUse" patternTransform="rotate({r})">{body}</pattern>'
    return '<defs>' + pt('gB', 16, f'<rect width="8" height="16" fill="{B}" opacity=".5"></rect><rect width="16" height="8" fill="{B}" opacity=".5"></rect>') + \
        pt('sB', 9, f'<rect width="4.5" height="9" fill="{B}"></rect>', 90) + pt('sO', 9, f'<rect width="4.5" height="9" fill="{O}"></rect>', 35) + \
        pt('dO', 9, f'<circle cx="4.5" cy="4.5" r="2.5" fill="{O}"></circle>', 20) + pt('hA', 5, f'<circle cx="2.5" cy="2.5" r="1.5" fill="{A}"></circle>', 28) + \
        pt('hB', 5, f'<circle cx="2.5" cy="2.5" r="1.4" fill="{B}"></circle>', 28) + pt('sA', 12, f'<rect width="6" height="12" fill="{A}"></rect>') + \
        f'<clipPath id="lab"><rect x="0" y="0" width="{W}" height="{H}"></rect></clipPath></defs>'
def cap(x, y, r, s=1):
    return G(f'translate({x} {y}) rotate({r}) scale({s})', put(O, P('M-24,8 C-16,-22 14,-40 44,-26 C34,-22 26,-12 24,6 Z')) + kn(R(-27, 4, 54, 10, 'rx="5"')) + put(Y, C(47, -24, 7)))

# ---------------------------------------------------------------- PHOTOGRAPHY
def photography():
    g = dark(ALL)
    # the roll of blue paper everyone is photographed on
    bk = P('M222,104 L364,100 L362,262 C362,292 376,316 396,326 L186,330 C214,312 224,288 224,262 Z')
    g += put(A, bk) + put(O, P('M212,96 L374,92 L374,103 L212,107 Z'))
    # film strip with the name
    st = P('M-10,16 L390,6 L390,74 L-10,84 Z')
    g += put(O, st)
    holes = ''.join(R(6 + k * 15.6, 0, 7, 5.5, 'rx="1.4"') for k in range(26))
    g += kn(f'<g transform="translate(-14 20) rotate(-1.43)">{holes}</g><g transform="translate(-13 75.5) rotate(-1.43)">{holes}</g>')
    n = 'PHOTOGRAPHY'
    fr = ''.join(R(5 + k * 34, 33, 31, 31, 'rx="2"') for k in range(11))
    rot = 'rotate(-1.43 190 44)'
    g += kn(f'<g transform="{rot}">{fr}</g>')
    g += dark(f'<g transform="{rot}">' + ''.join(T(20.5 + k * 34, 58.4, c, 28, 800, 0, 'middle') for k, c in enumerate(n)) + '</g>')
    # three prints drying: LAB
    g += kline(P('M-6,92 C50,105 120,105 214,94'), 1.6)
    for x, y, r, c, l in ((14, 98, -5, Y, 'L'), (62, 102, 3, A, 'A'), (110, 102, -3, Y, 'B')):
        t = f'translate({x} {y}) rotate({r})'
        g += G(t, kn(R(0, 0, 42, 50)) + ink(I, c, R(4, 4, 34, 35)) + dark(T(21, 33.5, l, 34, 900, 0, 'middle'))) + G(t, put(O, R(17, -6, 7, 12)))
    # the photographer lives under the cloth
    g += cl(Y, P('M134,262 L112,330 M140,262 L142,332 M148,262 L172,328'), 6).replace('mix-blend-mode: multiply', '')
    for x in (52, 78):
        g += kn(R(x, 270, 13, 50)) + ink(I, O, ''.join(R(x, 278 + k * 11, 13, 5.5) for k in range(4)))
        g += put(Y, P(f'M{x-2},318 L{x+13},318 C{x+22},322 {x+30},318 {x+30},324 C{x+30},332 {x-2},332 {x-2},330 Z'))
    cloth = P('M124,196 C108,170 62,166 44,198 C30,226 28,262 26,290 C36,284 44,296 54,288 C66,280 74,294 86,286 C94,282 100,288 108,282 L112,250 Z')
    g += put(A, cloth) + ink(I, A, P('M58,206 C48,232 46,262 42,289 C46,292 50,291 54,288 C56,262 58,232 66,204 Z M88,214 C82,240 82,262 80,289 L86,286 C90,262 92,240 98,216 Z'))
    hat = P('M34,196 C52,182 88,176 108,184 C92,192 60,200 34,196 Z M52,188 C54,172 50,160 36,150 C56,146 82,152 92,183 Z')
    g += put(Y, hat) + ink(I, O, P('M53,184 C62,180 82,176 91,177 L92,183 C80,182 62,186 53,190 Z'))
    # camera: box, bellows, lens
    g += put(O, R(110, 192, 52, 72, 'rx="3"')) + kline(R(118, 201, 36, 40, 'rx="2"'), 1.8) + dark(C(136, 252, 4) + R(128, 186, 18, 7))
    g += kn(P('M162,198 L198,206 L198,252 L162,258 Z')) + ink(I, Y, P('M162,198 L198,206 L198,252 L162,258 Z')) + cl(O, P('M169,200 L169,257 M176,201 L176,256 M183,203 L183,254 M190,204 L190,253'), 2.6)
    g += put(O, R(197, 196, 11, 64, 'rx="2"')) + kn(P('M208,212 L224,206 L224,250 L208,244 Z')) + ink(I, Y, P('M208,212 L224,206 L224,250 L208,244 Z')) + put('K', C(224, 228, 6.5, 22)) + kn(C(223, 220, 2, 6))
    # the flash goes off
    g += cl(PAPER, P('M150,190 L178,152'), 3).replace('mix-blend-mode: multiply', '')
    burst = star(186, 140, 0) and ('<polygon points="' + ' '.join(f'{186 + r*__import__("math").cos(a):.1f},{142 + r*__import__("math").sin(a):.1f}' for a, r in ((k * 3.14159 / 9, (30 if k % 4 == 0 else 23) if k % 2 == 0 else 13) for k in range(18))) + '"></polygon>')
    g += put(Y, burst) + kn(C(186, 142, 8))
    # the sitter
    g += put(O, P('M268,276 L334,274 L334,284 L268,286 Z')) + (lambda q: f'<g fill="none" stroke="{PAPER}" stroke-width="5" stroke-linecap="round" filter="url(#k{I})">{q}</g>' + cl(O, q, 5))(P('M276,284 L266,326 M326,284 L338,324 M274,308 L332,306'))
    import math
    moon = P('M322,144 A64,64 0 1 0 344,262 A53,53 0 1 1 322,144 Z')
    g += put(Y, moon)
    g += cl(B, P('M250,206 q11,9 22,1 M253,210 l-4,5 M261,212 l-1,6 M269,210 l3,5'), 2.6) + tint(O, C(263, 230, 9, 5), .8)
    g += cap(316, 152, 4, 1.05)
    lg = P('M291,270 h9 v34 h-9 Z M308,270 h9 v31 h-9 Z')
    g += put(PAPER, lg) + ink(I, B, ''.join(R(291, 274 + k * 8, 9, 4) + (R(308, 274 + k * 8, 9, 4) if k < 4 else '') for k in range(4)))
    g += put('K', P('M290,303 h11 v8 h-17 q-2,-6 6,-8 Z M307,300 h11 v8 h-17 q-2,-6 6,-8 Z'))
    # somebody black is under the tripod
    g += put(Y, P('M121,300 q7,-8 14,0 q-7,6 -14,0 Z M147,300 q7,-8 14,0 q-7,6 -14,0 Z')) + dark(C(129, 300, 1.8, 3.6) + C(155, 300, 1.8, 3.6))
    return g

# ---------------------------------------------------------------- COLLAGE
HEAD = 'M-45,-126 L-49,-176 L-19,-153 C-6,-156 6,-156 19,-153 L49,-176 L45,-126 C47,-98 26,-84 0,-84 C-26,-84 -47,-98 -45,-126 Z'
BODY = 'M-24,-90 C-42,-60 -48,-34 -42,-20 L42,-20 C48,-34 42,-60 24,-90 Z'
LEG1, LEG2 = 'M-36,-28 L-8,-28 L-8,0 L-40,0 C-42,-8 -38,-12 -36,-14 Z', 'M36,-28 L8,-28 L8,0 L40,0 C42,-8 38,-12 36,-14 Z'
TAIL = 'M34,-40 C62,-36 70,-60 60,-88 C64,-98 76,-96 78,-86 C86,-46 66,-14 36,-20 Z'
ARM = 'M-22,-84 L-58,-52 C-60,-42 -50,-38 -44,-42 L-20,-62 Z'
def collage():
    g = ink(I, Y, ALL)
    # the sheet it came from
    t = 'translate(280 196) rotate(5)'
    sheet = P('M-88,-112 L86,-112 L88,108 L-86,110 Z')
    g += G('translate(286 203) rotate(5)', ink(I, O, sheet)) + G(t, kn(sheet) + ink(I, B, P('M-88,-112 L86,-112 L88,108 L-86,110 Z', 'fill="url(#gB)"')))
    h = 'translate(281 288) rotate(5)'
    hole = P(HEAD) + P(BODY) + P(LEG1) + P(LEG2) + P(TAIL) + P(ARM)
    g += G(h, kn(hole) + ink(I, Y, hole))
    # the cat, in its new parts
    c0 = 'translate(112 326) rotate(-3) scale(1.18)'; c = c0 + ' translate(0 -12)'
    fish = P('M-30,-30 C-44,-28 -66,-38 -74,-60 C-58,-72 -36,-62 -26,-46 Z M-68,-52 L-88,-60 L-82,-74 L-86,-90 L-62,-72 Z')
    leg = P('M8,-40 L38,-40 C40,-26 30,-18 29,-8 L50,3 L46,8 L22,0 L17,-6 C18,-18 8,-26 8,-40 Z')
    shoe = P('M15,-7 L27,-3 L38,-1 C48,2 58,5 58,10 L36,10 L23,3 L21,14 L16,14 Z')
    LEGA = 'M-38,-40 L-10,-40 L-10,2 L-14,12 L-52,12 C-54,2 -46,-2 -38,-4 Z'
    g += G(c, edge(fish)) + G(c, ink(I, A, fish) + cl(B, P('M-48,-60 q-6,8 -2,18 M-58,-62 q-6,8 -3,16'), 1.8)) 
    g += G(c0, edge(P(LEGA) + leg + shoe)) + G(c0, ink(I, B, P(LEGA, 'fill="url(#sB)"')) + tint(O, leg, .38) + put(O, shoe))
    g += G(c, edge(P(BODY))) + G(c, ink(I, O, P(BODY)) + kn(''.join(C(x, y, 3.2) for x, y in ((-26, -34), (-6, -34), (14, -34), (32, -30), (-16, -50), (4, -50), (24, -50), (-22, -66), (-4, -66), (14, -66)))))
    g += G(c, edge(P('M-24,-84 L-52,-44 C-52,-34 -40,-30 -34,-36 L-16,-62 Z'))) + G(c, ink(I, B, P('M-24,-84 L-52,-44 C-52,-34 -40,-30 -34,-36 L-16,-62 Z', 'fill="url(#gB)"')))
    half1, half2 = 'M-45,-126 L-49,-176 L-19,-153 C-12,-155 -4,-156 2,-155 L-4,-120 L4,-84 C-26,-84 -47,-98 -45,-126 Z', 'M2,-155 C8,-156 14,-155 19,-153 L49,-176 L45,-126 C47,-98 28,-84 4,-84 L-4,-120 Z'
    g += G(c, edge(P(HEAD))) + G(c, dark(P(half1)) + ink(I, A, P(half2)) + ink(I, B, P(half2, 'fill="url(#hB)"')) + kline(P('M2,-155 L-4,-120 L4,-84'), 2.4))
    g += G(c, put(Y, P('M-38,-122 q13,-15 27,0 q-13,13 -27,0 Z')) + dark(C(-24.5, -122, 2.8, 7)))
    eye = P('M4,-134 L40,-138 L43,-108 L8,-104 Z')
    g += G(c, edge(eye, 3)) + G(c, tint(O, eye, .3) + put(PAPER, P('M9,-120 q14,-13 29,0 q-14,11 -29,0 Z')) + ink(I, B, C(23.5, -120.5, 6.4)) + dark(C(23.5, -120.5, 3)) + cl(B, P('M9,-120 q14,-14 29,0 M13,-128 q10,-7 22,-1'), 1.8))
    g += G(c, put(O, P('M-5,-108 L5,-108 L0,-101 Z')) + kline(P('M-30,-102 l-24,-3 M-30,-97 l-22,5'), 1.5) + cl(B, P('M30,-100 l24,-3 M30,-95 l22,5'), 1.5))
    # scissors as tall as the cat, planted like a walking stick
    s = 'translate(204 258) rotate(5)'
    b1, b2 = P('M-5,-14 L7,-8 L18,64 L14,70 Z'), P('M6,-14 L-7,-8 L-16,62 L-11,70 Z')
    ring = lambda x, y, r: f'<ellipse cx="{x}" cy="{y}" rx="13" ry="21" transform="rotate({r} {x} {y})" fill="none" stroke="{O}" stroke-width="8.5"></ellipse>'
    rw = lambda x, y, r: ring(x, y, r).replace(O, PAPER).replace('8.5', '13')
    g += G(s, edge(b1 + b2, 5)) + G(s, kn(rw(-15, -38, -18) + rw(17, -38, 18)))
    g += G(s, ink(I, A, b1) + ink(I, A, b2) + ink(I, O, ring(-15, -38, -18) + ring(17, -38, 18)) + dark(C(0, -3, 3.4)))
    arm = P('M22,-84 L62,-80 C73,-78 73,-63 62,-63 L18,-62 Z')
    g += G(c, edge(arm, 5)) + G(c, dark(arm))
    # offcuts
    for x, y, r, col in ((20, 326, 20, O), (232, 330, -30, B), (24, 150, 10, O), (24, 96, -16, A), (176, 104, 8, O)):
        g += G(f'translate({x} {y}) rotate({r})', edge(P('M-7,5 L0,-7 L8,4 Z'), 3)) + G(f'translate({x} {y}) rotate({r})', ink(I, col, P('M-7,5 L0,-7 L8,4 Z')))
    # the name, every letter from another page
    L = [('C', 32, 44, -7, 'M-22,-27 L20,-29 L24,26 L-20,28 Z', B, 'P'), ('O', 82, 46, 6, 'M-23,-22 L-4,-29 L22,-24 L25,20 L2,28 L-24,20 Z', O, 'P'), ('L', 130, 42, -4, 'M-20,-28 L22,-26 L18,28 L-22,26 Z', A, 'K'),
         ('L', 178, 47, 5, 'M-20,-26 L20,-28 L22,27 L-19,28 Z', None, O), ('A', 229, 43, -5, 'M-24,-28 L22,-25 L25,28 L-22,26 Z', 'K', 'P'), ('G', 283, 46, 4, 'M-25,-24 L22,-28 L26,24 L-22,29 Z', None, B), ('E', 335, 43, -6, 'M-21,-28 L24,-26 L21,28 L-23,25 Z', O, 'P')]
    L += [('L', 262, 318, 6, 'M-20,-25 L20,-27 L22,25 L-19,27 Z', B, 'P'), ('A', 306, 314, -5, 'M-23,-27 L21,-24 L24,27 L-21,25 Z', 'K', Y), ('B', 352, 318, 4, 'M-21,-27 L22,-25 L20,27 L-23,25 Z', O, 'P')]
    for ch, x, y, r, d, bg, fg in L:
        t = f'translate({x + (7 if y < 100 else 0)} {y}) rotate({r})'; tx = T(0, 16.5, ch, 47, 900, 0, 'middle')
        g += G(t, edge(P(d), 4))
        if bg: g += G(t, dark(P(d)) if bg == 'K' else ink(I, bg, P(d)))
        g += G(t, kn(tx) if fg == 'P' else dark(tx) if fg == 'K' else kn(tx) + ink(I, fg, tx))
    return g

# ---------------------------------------------------------------- MELANIE
def block(x, y, r, l, c, fg='P', s=1):
    t = f'translate({x} {y}) rotate({r}) scale({s})'
    f, side = R(-21, -21, 42, 42, 'rx="3"'), P('M-19,-21 L-12,-28 L28,-28 L28,13 L21,20 L21,-21 Z')
    tx = T(0, 11.5, l, 33, 900, 0, 'middle')
    o = G(t, kn(f + side) + ink(I, B, side)) + (G(t, dark(f)) if c == 'K' else G(t, ink(I, c, f)) if c else '')
    fr = R(-17, -17, 34, 34, 'rx="2"')
    o += G(t, kline(fr, 1.8)) if c else G(t, cl(O, fr, 1.8))
    return o + G(t, kn(tx) if fg == 'P' else dark(tx) if fg == 'K' else kn(tx) + ink(I, fg, tx))
def bow(x, y, r, s=1, c=None):
    c = c or O; t = f'translate({x} {y}) rotate({r}) scale({s})'
    tails = P('M-4,4 L-16,34 L-6,30 L0,38 L2,6 Z M4,4 L18,30 L8,29 L4,38 L-1,6 Z')
    loops = P('M0,0 C-14,-20 -38,-20 -36,0 C-38,18 -14,16 0,0 Z M0,0 C14,-20 38,-20 36,0 C38,18 14,16 0,0 Z')
    return G(t, edge(tails + loops, 3)) + G(t, ink(I, c, tails) + ink(I, c, loops) + cl(B, P('M-8,-3 L-24,-7 M-8,3 L-23,6 M8,-3 L24,-7 M8,3 L23,6'), 1.6) + put('K', C(0, 0, 6, 7)))
def melanie():
    g = tint(O, ALL, .34)
    pool = P('M-10,312 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 q14,-9 28,0 q14,9 28,0 L390,370 L-10,370 Z')
    # nursery wallpaper
    g += tint(O, ''.join(R(x, -10, 13, 330) for x in range(6, 390, 38)), .22)
    g += kn(pool)
    # the house: facade, two-tone roof, bows for pigtails
    fac = P('M116,178 L264,178 L262,322 L118,322 Z')
    g += put('K', P('M244,110 L262,110 L262,160 L244,146 Z')) + kn(fac)
    rl, rr = P('M190,88 L190,186 L92,190 C94,180 100,176 104,170 Z'), P('M190,88 L276,170 C280,176 286,180 288,190 L190,186 Z')
    g += put('K', rl) + put(Y, rr)
    g += kline(P('M118,166 q9,9 18,0 q9,9 18,0 q9,9 18,0 q9,9 18,0 M140,144 q9,9 18,0 q9,9 18,0 q7,7 14,0'), 1.6) + cl(O, P('M190,166 q9,9 18,0 q9,9 18,0 q9,9 18,0 q9,9 18,0 M190,144 q7,7 14,0 q9,9 18,0 q9,9 18,0'), 1.6)
    # attic: someone keeps an umbrella up indoors
    g += kn(C(190, 146, 23)) + ink(I, A, C(190, 146, 20)) + kn(P('M182,150 h16 v14 q-8,3 -16,0 Z')) + dark(P('M180,166 C180,154 185,155 190,155 C195,155 200,154 200,166 C194,167 186,167 180,166 Z')) + put(Y, C(190, 151, 5.6)) + dark(P('M184,150 C184,142 196,142 196,150 C192,147 188,147 184,150 Z'))
    g += put(O, P('M174,143 C176,124 204,124 206,143 q-4,-4 -8,0 q-4,-4 -8,0 q-4,-4 -8,0 q-4,-4 -8,0 Z')) + cl(B, P('M199,140 L199,160'), 1.8)
    # windows that are eyes
    for x, k in ((150, 1), (230, -1)):
        win = P(f'M{x-25},252 L{x-25},216 C{x-25},190 {x+25},190 {x+25},216 L{x+25},252 Z')
        g += put('K', P(f'M{x-29},256 L{x-29},216 C{x-29},184 {x+29},184 {x+29},216 L{x+29},256 Z')) + kn(win)
        g += ink(I, A, C(x + 2 * k, 230, 15)) + dark(C(x + 2 * k, 231, 8)) + kn(C(x + 2 * k + 5, 225, 3.4))
        g += put(O, P(f'M{x-25},218 C{x-25},190 {x+25},190 {x+25},218 C{x+12},210 {x-12},210 {x-25},218 Z')) + kline(P(f'M{x-14},211 L{x-12},199 M{x},209 L{x},196 M{x+14},211 L{x+12},199'), 1.4)
        g += cl(B, P(f'M{x-25},218 C{x-12},209 {x+12},209 {x+25},218 M{x-18},215 l-3,7 M{x-9},212 l-1,8 M{x},211 l0,8 M{x+9},212 l1,8 M{x+18},215 l3,7'), 2.2)
        # the tears
        tear = P(f'M{x-19},250 C{x-10},244 {x+10},244 {x+19},250 C{x+20},268 {x+13},282 {x+17},318 L{x-17},318 C{x-13},284 {x-21},268 {x-19},250 Z')
        g += kn(tear) + ink(I, A, tear) + kline(P(f'M{x-8},258 C{x-4},274 {x-9},286 {x-6},304 M{x+7},256 C{x+3},270 {x+9},280 {x+6},296'), 1.8)
    g += put(O, P('M178,322 L178,286 C178,272 202,272 202,286 L202,322 Z')) + put(Y, C(197, 300, 2.4))
    g += bow(98, 182, -14, .98) + bow(284, 182, 14, .98)
    # LAB has floated off
    lab = block(264, 300, -10, 'L', O, 'P', .92) + block(309, 306, 7, 'A', None, O, .92) + block(352, 298, -5, 'B', 'K', 'P', .92)
    g += lab
    # Juno goes to work by teacup
    jh = P('M40,284 C34,256 48,240 68,240 C88,240 102,256 96,284 Z M42,258 L38,226 L60,242 Z M94,258 L76,242 L98,226 Z')
    g += edge(jh, 3) + dark(jh) + put(Y, P('M49,262 q8,-9 16,0 q-8,7 -16,0 Z M72,262 q8,-9 16,0 q-8,7 -16,0 Z')) + dark(C(58, 262, 1.8, 4.4) + C(81, 262, 1.8, 4.4)) + kline(P('M42,270 l-15,-2 M43,275 l-14,4 M95,270 l15,-2'), 1.3)
    cup = P('M26,282 L112,282 C112,312 98,328 69,328 C40,328 26,312 26,282 Z')
    g += f'<g fill="none" stroke="{PAPER}" stroke-width="13" filter="url(#k{I})">{P("M108,290 C130,284 130,312 102,312")}</g>' + cl(Y, P('M108,290 C130,284 130,312 102,312'), 7) + put(Y, cup) + ink(I, O, P('M26,282 L112,282 L111,290 L27,290 Z'))
    g += put(O, ''.join(C(x, 303, 5) for x in (46, 69, 92))) + kn(''.join(C(x, 303, 1.8) for x in (46, 69, 92)))
    g += cl(O, P('M20,250 L30,316'), 4) + put(O, C(18, 242, 7, 11))
    # the pool prints over everything standing in it
    g += ink(I, A, pool) + kline(P('M20,334 q9,-6 18,0 q9,6 18,0 M150,338 q9,-6 18,0 q9,6 18,0 M286,336 q9,-6 18,0 q9,6 18,0'), 2)
    # tears in the air
    dr = lambda x, y, s: P(f'M{x},{y-9*s} C{x+7*s},{y} {x+6*s},{y+7*s} {x},{y+7*s} C{x-6*s},{y+7*s} {x-7*s},{y} {x},{y-9*s} Z')
    ds = dr(318, 226, 1.1) + dr(344, 200, .8) + dr(28, 200, .9) + dr(54, 176, .7) + dr(334, 252, .7)
    g += kn(ds) + ink(I, A, ds)
    for k, (l, y, r, c, fg) in enumerate((('M', 42, -5, O, 'P'), ('E', 46, 4, A, 'K'), ('L', 41, -3, None, O), ('A', 47, 6, 'K', 'P'), ('N', 42, -4, Y, 'K'), ('I', 46, 5, O, 'P'), ('E', 42, -6, A, 'K'))):
        g += block(33 + k * 51.6, y, r, l, c, fg, 1.02)
    return g

# ---------------------------------------------------------------- RISO
def riso():
    g = ink(I, A, ALL)
    # the name, two passes that missed each other
    def nm(dx, dy): return T(190 + dx, 97 + dy, 'RISO', 118, 900, 9, 'middle')
    g += kn(nm(0, 0) + nm(9, 7)) + ink(I, O, nm(0, 0)) + ink(I, B, nm(9, 7))
    # floor, and the sheet that comes out with the dog on it
    g += ink(I, B, R(-10, 320, 400, 40))
    g += kn(P('M206,316 L392,313 L392,334 L200,337 Z')) + ink(I, O, ''.join(C(x, y, 4.6, 3) + C(x - 5, y - 4.5, 1.5) + C(x, y - 6, 1.5) + C(x + 5, y - 4.500, 1.5) for x, y in ((236, 329), (344, 328), (368, 325))))
    # three cans of ink: LAB
    g += put(O, P('M6,166 L104,163 L104,170 L6,173 Z')) + cl(O, P('M20,172 L20,183 M90,170 L90,181'), 3)
    for x, y, c, fg, l in ((8, 121, O, 'P', 'L'), (40, 120, Y, 'K', 'A'), (72, 119, B, 'P', 'B')):
        can = P(f'M{x},{y} L{x},{y+42} C{x},{y+48} {x+30},{y+48} {x+30},{y+42} L{x+30},{y} Z')
        g += put(c, can) + put('K' if c != B else Y, C(x + 15, y, 15, 5)) + (kn if fg == 'P' else dark)(T(x + 15, y + 34.5, l, 31, 900, 0, 'middle'))
    # the dog, still white
    rear = P('M36,238 C16,232 8,210 13,190 C17,185 24,188 23,196 C22,212 32,226 54,229 L150,229 L150,277 L84,277 L86,310 C94,310 97,315 97,321 L70,321 L66,282 L58,282 L58,310 C66,310 69,315 69,321 L42,321 L36,276 C28,264 28,248 36,238 Z')
    g += kn(rear) + f'<g stroke-dasharray="3 5">{cl(B, P("M52,240 C64,232 80,238 78,252 C76,266 56,268 50,256 C47,249 48,244 52,240 Z M88,256 C98,248 110,254 107,264 C103,274 90,272 87,265 Z"), 1.8)}</g>'
    # and out the other side, one ink at a time
    f = 'translate(-22 0)'
    front = P('M222,229 L268,229 C284,226 288,206 290,188 C290,158 308,142 332,144 C348,146 356,158 360,168 C374,170 384,176 383,186 C382,198 366,202 334,201 C332,228 332,252 324,276 L326,310 C334,310 337,315 337,321 L310,321 L304,280 L292,280 L294,310 C302,310 305,315 305,321 L278,321 L270,277 L222,277 Z')
    spots = P('M236,234 C250,226 266,234 262,248 C258,262 236,262 232,250 C230,242 232,237 236,234 Z M300,214 C312,206 326,214 324,230 C322,246 302,248 298,234 C296,226 296,218 300,214 Z M276,256 C286,250 296,258 292,268 C288,276 274,274 272,266 Z') + \
        P('M312,150 C296,152 288,176 288,198 C288,218 300,226 308,214 C316,202 324,178 324,164 C324,154 320,150 312,150 Z') + R(275, 296, 28, 13) + R(308, 296, 24, 13)
    g += G(f, put(Y, front))
    f2 = 'translate(-12 -9)'
    g += G(f2, kn(spots)) + G(f, ink(I, Y, f'<clipPath id="fr">{front}</clipPath>' + f'<g clip-path="url(#fr)"><g transform="translate(10 -9)">{spots}</g></g>')) + G(f2, ink(I, O, spots))
    eye = P('M327,172 q12.500,-14 26,0 q-12.500,12 -26,0 Z'); nose = C(379, 180, 8.5, 7)
    g += G(f, kn(eye) + kn(C(375, 178, 8.5, 7)))    # the places kept for the blue pass, which left early
    f3 = 'translate(-7 -25)'
    g += G(f3, edge(eye, 5) + cl(B, P('M327,172 q12.500,-15 26,0 M331,164 l-4,-6 M340,160 l0,-7 M349,163 l4,-6'), 2.6) + dark(C(341, 171, 4.8)))
    g += G('translate(-13 -14)', edge(nose, 3) + dark(nose))
    # the machine it walks through
    g += put('K', P('M126,324 h20 v8 h-20 Z M190,324 h20 v8 h-20 Z'))
    box = P('M116,180 C116,174 120,172 126,172 L212,170 C218,170 222,173 222,180 L224,324 L114,325 Z')
    g += put(O, box) + put('K', P('M108,164 L230,161 L231,175 L108,178 Z'))
    g += dark(P('M114,222 L124,224 L124,281 L114,283 Z M214,224 L224,222 L224,283 L214,281 Z'))
    win = 'M130,210 h80 v82 h-80 Z'
    g += kn(P('M126,206 h88 v90 h-88 Z')) + dark(P(win)) + f'<clipPath id="port">{P(win)}</clipPath>'
    belly = P('M171,244 L212,244 L212,277 L171,277 Z')
    g += f'<g clip-path="url(#port)">{kn(R(128, 243, 84, 34))}{ink(I, Y, belly)}{put(O, C(196, 262, 10, 8))}'
    g += f'{put(A, C(170, 219, 27))}{ink(I, B, C(170, 219, 27).replace("></ellipse>", " fill=\'url(#hB)\'></ellipse>"))}{kn(C(170, 219, 10))}{dark(C(170, 219, 4))}{put(Y, C(150, 288, 9) + C(190, 288, 9))}</g>'
    # crank, turned by nobody
    g += kline(P('M223,196 L240,196 L240,184'), 4) + put(Y, R(234, 172, 12, 15, 'rx="4"'))
    g += put(Y, C(134, 193, 5.5)) + put(A, C(150, 193, 5.5)) + kn(C(166, 192, 5.5)) + kn(R(182, 184, 30, 16, 'rx="2"')) + cl(B, P('M187,196 L193,189 L199,194 L206,187'), 2)
    g += kline(P('M128,302 h82 M128,309 h82'), 2)
    # Zip looks after it from up there
    zc = P('M46,112 C24,118 0,126 -22,150 C-4,150 10,162 36,158 L116,158 C142,162 158,150 176,150 C154,126 128,118 106,112 Z')
    g += G('translate(132 95) scale(.44)', edge(zc, 9)) + G('translate(132 95) scale(.44)', PG.zip_('translate(0 0)').replace(A, B))
    # register marks, for whoever still believes in them
    for x, y in ((364, 116), (268, 120)):
        g += kline(f'<circle cx="{x}" cy="{y}" r="6"></circle>' + P(f'M{x-11},{y} h22 M{x},{y-11} v22'), 1.5)
    return g

LABS = dict(photography=photography, collage=collage, melanie=melanie, riso=riso)
def full(f): return PG.DEFS + pats() + f'<g clip-path="url(#lab)">{f()}</g>'
if __name__ == '__main__':
    import sys
    PG.W = 380; which = sys.argv[1:] or list(LABS)
    PG.render('labs' if len(which) > 1 else 'lab-' + which[0], PG.DEFS + pats() + ''.join(f'<g transform="translate(0 {k*H})"><g clip-path="url(#lab)">{LABS[f]()}</g></g>' for k, f in enumerate(which)), H * len(which))
