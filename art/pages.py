"""The other pages of Zine, printed in the same night: deep blue, rabbit aqua, red-orange, a little yellow.
Same rule as the home page: everything is ink; paper only where there is light, a sheet, or knocked-out text."""
import zine_page2 as Z, poster2 as P2, math, sys, os
LIVE = Z.LIVE
from build import ink, PAPER
B, A, O, Y, I = Z.B, Z.A, Z.O, Z.Y, Z.I
kn, kline, cl, dark, T, star, paw, grp = Z.kn, Z.kline, Z.cl, Z.dark, Z.T, Z.star, Z.paw, Z.grp
DEFS = Z.s[:Z.s.index('<g clip-path="url(#frame)">')]
W = 400

def CN(x, y, txt, size, anchor='start', weight=500, rot=None):
    return T(x, y, txt, size, weight, 0, anchor, rot, fam='Noto Sans CJK TC')

def page(H, body, colophon, floor=True):
    s = DEFS + f'<defs><clipPath id="pf"><rect x="10" y="10" width="380" height="{H-44}"></rect></clipPath></defs>'
    s += f'<g clip-path="url(#pf)">' + ink(I, Z.FLOOD, f'<rect x="0" y="0" width="400" height="{H}"></rect>') + \
         (ink(I, A, f'<rect x="0" y="{H*.62:.0f}" width="400" height="{H*.4:.0f}" fill="url(#floorG)"></rect>') if floor else '') + body + '</g>'
    s += ink(I, B, T(200, H - 14, colophon, 7, 700, 1.4, 'middle'))
    s += cl(A, f'<circle cx="18" cy="{H-16}" r="4"></circle><path d="M11,{H-16} l14,0 M18,{H-23} l0,14"></path><circle cx="382" cy="{H-16}" r="4"></circle><path d="M375,{H-16} l14,0 M382,{H-23} l0,14"></path>', 1)
    return s

def masthead(word, size, x, y, sup=None, supx=0):
    t = T(x, y, word, size, 800, -size * .045)
    if Z.WITCH: out = ink(I, O, t, 6, 5.5) + ink(I, B, t, 6, 5.5) + kn(t) + ink(I, Y, t)
    else: out = kn(t) + ink(I, A, t, 4, 3.5)
    if sup: out += kn(T(supx, y - size * .62, sup, 15, 800, 0))
    return out

def topbar(left='← Zine'):
    out = kn(T(24, 40, left, 13, 700, -.2))
    # the broom = the witch's tools (menu)
    h = '<path d="M352,20 L376,44 L373,47 L349,23 Z"></path>'
    br = '<path d="M370,40 C362,48 360,58 364,66 C374,66 386,60 390,52 C388,46 382,42 376,38 Z"></path>'
    out += kn(h + br) + ink(I, O, h) + ink(I, Y, br) + cl(O, '<path d="M375,46 l3,10 M380,44 l5,9"></path>', 1.2)
    return out

def lamp(x, top, y, ybot, half_bot, halftone=True):
    cone = f'<path d="M{x-16},{y+28} L{x+16},{y+28} L{x+half_bot},{ybot} L{x-half_bot},{ybot} Z"></path>'
    out = kline(f'<path d="M{x},{top} L{x},{y+2}"></path>', 1.6)
    out += kn(cone) + ink(I, A, cone.replace('<path ', '<path fill="url(#coneG)" '))
    shade = f'<path d="M{x-20},{y+28} L{x-10},{y} L{x+10},{y} L{x+20},{y+28} Z"></path>'
    out += kn(shade) + ink(I, O, shade) + cl(B, f'<path d="M{x-20},{y+28} L{x+20},{y+28}"></path>', 2)
    out += kn(f'<circle cx="{x}" cy="{y+30}" r="6"></circle>') + ink(I, Y, f'<circle cx="{x}" cy="{y+30}" r="6"></circle>')
    return out, cone

# ---------- the cast, drawn at the origin ----------
def zip_(t):
    cape = '<path d="M46,112 C24,118 0,126 -22,150 C-4,150 10,162 36,158 L116,158 C142,162 158,150 176,150 C154,126 128,118 106,112 Z"></path>'
    lining = '<path d="M-22,150 C-6,134 12,124 34,120 C30,134 28,148 26,160 C10,158 -8,154 -22,150 Z"></path><path d="M176,150 C160,134 142,124 120,120 C124,134 126,148 128,160 C144,158 162,154 176,150 Z"></path>'
    zbody = '<path d="M30,156 C24,112 46,86 76,86 C108,86 126,110 122,156 Z"></path><circle cx="48" cy="90" r="14"></circle><circle cx="104" cy="88" r="14"></circle>'
    zhat = '<path d="M60,92 L94,86 L82,48 Z"></path>'
    return grp(t, kn(cape + lining) + ink(I, A, cape) + kn(lining) + ink(I, Y, lining) + kn(zbody + zhat) + ink(I, O, zbody) + ink(I, Y, zhat, 1.5, -1) +
               kn('<circle cx="82" cy="46" r="6"></circle>') + ink(I, O, '<circle cx="82" cy="46" r="6"></circle>') +
               cl(B, '<path d="M30,156 C24,112 46,86 76,86 C108,86 126,110 122,156"></path><circle cx="48" cy="90" r="14"></circle><circle cx="104" cy="88" r="14"></circle>' + zhat, 2.6) +
               dark('<circle cx="66" cy="114" r="4"></circle><circle cx="88" cy="114" r="4"></circle><path d="M73,122 l8,0 l-4,5 z"></path>') +
               cl(B, '<path d="M54,124 l-14,-3 M54,130 l-14,3 M100,124 l14,-3 M100,130 l14,3"></path>', 1.8))

def eon_(t):
    st = 'M0,-31 C3,-11 10,-3 28,-1 C10,1 3,9 0,31 C-3,9 -10,1 -28,-1 C-10,-3 -3,-11 0,-31 Z'
    sh = 'M0,1 C-3,9 -10,1 -14,0 C-4,3 -1,15 0,31 C1,17 3,7 12,2 Z'
    hat = '<g transform="rotate(-12 0 -35)"><ellipse cx="0" cy="-29" rx="13" ry="3"></ellipse><rect x="-7" y="-47" width="14" height="18" rx="2"></rect></g>'
    band = '<rect x="-7" y="-42" width="14" height="4" transform="rotate(-12 0 -35)"></rect>'
    return grp(t, kn(f'<path d="{st}"></path>') + ink(I, A, f'<path d="{sh}"></path>') + cl(A, f'<path d="{st}"></path>', 1.2) + dark(hat) + kn(band) + ink(I, O, band) +
               ink(I, B, '<circle cx="-4" cy="-3" r="2.2"></circle><circle cx="5" cy="-3" r="2.2"></circle><circle cx=".5" cy="4" r="1.3"></circle>'))

def horseshoe_(t):
    return grp(t, kn(f'<path d="{P2.shoe}"></path>') + ink(I, Y, f'<path d="{P2.shoe}"></path>') + kn(P2.holes) +
               ink(I, O, '<path d="M60,30 C50,18 36,16 36,26 C36,34 50,34 60,30 C70,34 84,34 84,26 C84,16 70,18 60,30 Z"></path><circle cx="60" cy="30" r="5.5"></circle>', 1, 1) +
               dark('<circle cx="51" cy="90" r="3.4"></circle><circle cx="69" cy="90" r="3.4"></circle>') + ink(I, O, '<ellipse cx="45" cy="100" rx="5" ry="3"></ellipse><ellipse cx="75" cy="100" rx="5" ry="3"></ellipse>') +
               cl(O, f'<path d="{P2.shoe}"></path>', 1.6))

def mandrake_(t, shout=True):
    body = '<path d="M0,-28 C20,-28 26,-8 22,12 C18,32 8,46 0,56 C-8,46 -18,32 -22,12 C-26,-8 -20,-28 0,-28 Z"></path>'
    leaves = '<path d="M0,-26 C-14,-40 -24,-56 -18,-64 C-6,-58 -2,-42 0,-26 Z"></path><path d="M0,-26 C4,-46 10,-64 20,-66 C24,-52 12,-38 0,-26 Z"></path><path d="M0,-26 C-2,-44 -2,-58 2,-70 C8,-56 6,-40 0,-26 Z"></path>'
    roots = '<path d="M-6,50 C-14,58 -22,60 -30,58 M6,50 C14,60 22,62 30,58 M0,56 C0,64 -2,70 -6,74"></path>'
    out = kn(body + leaves) + ink(I, A, leaves) + kn(body) + ink(I, O, body) + cl(O, roots, 2.4) + cl(B, leaves, 1.2)
    out += cl(B, '<path d="M-14,-6 l7,4 l-7,4 M14,-6 l-7,4 l7,4" stroke-width="2.4"></path>', 2.4)
    out += kn('<ellipse cx="0" cy="16" rx="6" ry="8"></ellipse>') + dark('<ellipse cx="0" cy="18" rx="3.6" ry="5"></ellipse>')
    out += cl(B, '<path d="M-12,30 q-3,4 0,8 M12,30 q3,4 0,8 M-24,6 c-6,4 -6,10 -2,14 M24,6 c6,4 6,10 2,14"></path>', 1.6)
    if shout: out += cl(O, '<path d="M30,-8 l12,-6 M32,2 l14,0 M30,12 l12,6 M-30,-8 l-12,-6 M-32,2 l-14,0"></path>', 2.2)
    return grp(t, out)

def tape(x, y, w, r, color=O):
    t = f'<rect x="{x}" y="{y}" width="{w}" height="16" transform="rotate({r} {x+w/2} {y+8})"></rect>'
    return f'<g opacity=".85">{ink(I, color, t)}</g>'

# ======================= ENGLISH: Zip's corner =======================
def english():
    H = 810
    g = topbar()
    g += kline('<path d="M120,0 L120,62 M120,148 L120,153 M120,170 L120,190"></path>', 1.6)               # lamp cord behind the title
    g += masthead('English', 82, 20, 136, '01', 288)
    if not LIVE: g += kn(T(24, 164, '21 SPELLS · 1 ISSUE · WITH LEON', 7.6, 700, 1.3))
    # the lamp lights the pile of today's sheets: that pile is "Flip all"
    L, cone = lamp(120, 190, 188, 360, 116)
    g += L
    pile = ''
    for k, (dx, dy, r) in enumerate([(10, 14, 4), (6, 8, -3), (2, 4, 2), (0, 0, -1.5)]):
        sh = f'<rect x="{36+dx}" y="{262+dy}" width="200" height="74" transform="rotate({r} 136 300)"></rect>'
        pile += kn(sh) + cl(A, sh, 1.2)
    g += ink(I, A, '<ellipse cx="140" cy="350" rx="112" ry="8"></ellipse>') + pile
    rot = (-1.5, 136, 300)
    g += ink(I, B, T(50, 304, 'Flip all', 30, 800, -1, rot=rot)) + ink(I, A, T(50, 304, 'Flip all', 30, 800, -1, rot=rot), 2, 2)
    g += ('' if LIVE else ink(I, O, T(222, 304, '21 →', 18, 800, -.5, 'end', rot=rot))) + ink(I, B, T(51, 324, 'EVERY SPELL FROM EVERY ISSUE, SHUFFLED', 6.2, 700, 1.1, rot=rot))
    # Zip, cape thrown open, letters flying onto the pile
    g += zip_('translate(250 186) scale(.78)')
    for ch, x, y, r, sz in [('a', 232, 250, -16, 16), ('b', 214, 232, 14, 13), ('c', 246, 228, -6, 12), ('e', 198, 252, 22, 14)]:
        g += kn(T(x, y, ch, sz, 800, 0, rot=(r, x, y))) + ink(I, O, T(x, y, ch, sz, 800, 0, rot=(r, x, y)))
    # the shelf of three inks: every spell belongs to one of them
    g += kn(T(24, 394, 'THREE INKS', 7.6, 700, 1.4))
    plank = '<rect x="10" y="536" width="380" height="9"></rect>'
    g += kn(plank) + ink(I, O, plank) + kline('<path d="M40,545 l12,16 l0,-16 M348,545 l12,16 l0,-16"></path>', 1.6)
    tins = [(24, A, 'Transfiguration', '6', 'better ways to say it'), (147, O, 'Counter-curse', '2', 'mistakes, broken'), (270, Y, 'Incantations', '13', 'Leon’s words')]
    for x, c, name, n, sub in tins:
        body = f'<rect x="{x}" y="420" width="106" height="116" rx="6"></rect>'
        lid = f'<ellipse cx="{x+53}" cy="420" rx="53" ry="8"></ellipse>'
        g += kn(body + lid) + ink(I, c, body) + ink(I, c, lid) + cl(B, lid, 1.6)
        lab = f'<rect x="{x+6}" y="446" width="94" height="72"></rect>'
        g += kn(lab) + ink(I, B, T(x + 12, 466, name, 10.4 if len(name) > 13 else 11.5, 800, -.3) + ('' if LIVE else T(x + 12, 500, n, 30, 800, -1)) + T(x + 12, 512, sub.upper(), 5.4, 700, .6))
        g += ink(I, c, f'<rect x="{x+6}" y="472" width="94" height="3"></rect>')
    # who lives in which tin
    g += grp('translate(38 380) scale(.5)', ''.join([]))  # (Zip is already on the page)
    g += kn(star(60, 412, 9) + star(84, 402, 6)) + ink(I, Y, star(60, 412, 9) + star(84, 402, 6))
    g += horseshoe_('translate(222 342) scale(.62) rotate(14 60 90)')
    g += mandrake_('translate(330 396) scale(.7)')
    if LIVE: return page(H, g, '', floor=False)
    # the issues: each one is a printed ticket, stacked like proofs
    g += kn(T(24, 594, 'ISSUES', 7.6, 700, 1.4) + T(376, 594, '01', 7.6, 700, 1.4, 'end'))
    tk = '<path d="M24,608 L376,604 L378,664 L22,668 Z"></path>'
    g += ink(I, A, '<path d="M28,614 L380,610 L382,670 L26,674 Z"></path>') + kn(tk)
    g += ink(I, B, T(40, 646, 'Day 02', 26, 800, -.8) + T(362, 634, 'TUE 15 DEC', 7.4, 700, 1.2, 'end') + T(362, 654, '21 spells', 13, 700, -.2, 'end'))
    g += ink(I, O, '<circle cx="164" cy="637" r="15"></circle>') + kn(T(164, 641, 'NEW', 8, 800, .6, 'middle'))
    # tomorrow's ticket isn't printed yet: just the dashed cut line
    g += kline('<path d="M24,690 L376,686 L378,746 L22,750 Z" stroke-dasharray="6 6"></path>', 1.4)
    g += kn(T(200, 724, 'DAY 03 PRINTS TONIGHT', 8, 700, 1.4, 'middle'))
    # Juno wandered in: paw prints to the bottom corner, where he sleeps under the shelf of the next page
    if 0: g += kn(''.join(paw(x, y, r) for x, y, r in [(60, 790, 120), (84, 806, 100), (108, 796, 96), (134, 812, 104), (160, 800, 92)])) + ink(I, A, ''.join(paw(x, y, r) for x, y, r in [(60, 790, 120), (84, 806, 100), (108, 796, 96), (134, 812, 104), (160, 800, 92)]))
    return page(H, g, 'ZIP’S CORNER · ZINE NO. 02')

# ======================= FLIP: one spell on the table, in the lamplight =======================
def flip(kind):
    H = 860
    g = ''
    counter = {'trans': '03', 'curse': '08', 'incant': '18'}[kind]
    g += kn(T(26, 42, '✕', 16, 800)) + kn(T(376, 40, f'DAY 02 · {counter} / 21', 9, 700, 1.2, 'end'))
    L, cone = lamp(200, 0, 54, 700, 230)
    g += L
    rot = f'rotate({ {"trans": -1.2, "curse": 1, "incant": -.6}[kind]} 200 400)'
    card = f'<rect x="34" y="112" width="332" height="584" transform="{rot}"></rect>'
    nxt = '<rect x="40" y="118" width="332" height="584" transform="rotate(3 200 400)"></rect>'
    g += ink(I, A, '<rect x="42" y="122" width="332" height="584" transform="rotate(3 200 400)"></rect>') + kn(nxt) + cl(A, nxt, 1.2)   # the next spell, waiting underneath
    g += ink(I, A, f'<rect x="40" y="118" width="332" height="584" transform="{rot}"></rect>') + kn(card)
    c = f'<g transform="{rot}">'
    if kind == 'trans':
        g += c + ink(I, B, T(56, 146, 'TRANSFIGURATION', 7.6, 700, 1.6) + T(344, 146, 'DAY 02', 7.6, 700, 1.6, 'end')) + '</g>'
        g += c + ink(I, A, '<path d="M50,230 L258,226 L260,268 L52,272 Z"></path>') + '</g>'      # the riso highlight under the new words
        lines = [('I should probably', 200), ('cut back on', 256), ('buying cakes.', 312)]
        g += c + ink(I, B, ''.join(T(56, y, t, 38, 800, -1.8) for t, y in lines)) + '</g>'
        g += c + ink(I, B, CN(56, 358, '克制 / 少买某样东西，直接用 cut back on。', 13)) + '</g>'
        g += c + kline('', 1) + cl(B, '<path d="M56,606 L344,606"></path>', 1) + ink(I, B, T(56, 626, 'YOU SAID', 6.6, 700, 1.6) + T(56, 644, 'Maybe I should control to buy those cakes.', 10.5, 500, 0, fam='Inter')) + cl(O, '<path d="M54,640 L262,640"></path>', 1.6) + '</g>'
        g += zip_('translate(262 500) scale(.56)')
        g += tape(40, 104, 64, -28) + tape(300, 100, 64, 24)                   # starred: orange tape holds it down
    elif kind == 'curse':
        g += c + ink(I, O, '<rect x="34" y="112" width="332" height="584"></rect>') + '</g>'
        g += c + ink(I, B, T(56, 146, 'COUNTER-CURSE', 7.6, 700, 1.6) + T(344, 146, 'DAY 02', 7.6, 700, 1.6, 'end')) + '</g>'
        rights = [('cut back on buying', 200), ('are you telling me', 244), ('are you saying', 288), ('I want you to keep', 332)]
        big = ''.join(T(56, y, t, 30, 800, -1.2) for t, y in rights)
        g += c + ink(I, B, big, 2.5, 2.5) + kn(big) + '</g>'
        g += c + ink(I, B, CN(56, 378, 'wanna 后面带了人称', 15, weight=700) + CN(56, 402, '"I wanna you keep" 属于语音缩写混用。wanna 只能', 11) + CN(56, 420, '缩 want to，中间插了别人必须拆开说 I want you', 11) + CN(56, 438, 'to keep。', 11)) + '</g>'
        corner = '<path d="M34,560 L230,696 L34,696 Z"></path>'
        g += c + dark(corner) + kn(T(48, 640, 'THE CURSE', 6.6, 700, 1.6) + T(48, 658, 'I wanna you keep · control to', 9.5, 500, 0, fam='Inter') + T(48, 672, 'buy · are you tell that', 9.5, 500, 0, fam='Inter')) + '</g>'
        g += horseshoe_('translate(262 520) scale(.72) rotate(-10 60 90)')
    else:
        g += c + ink(I, B, T(56, 146, 'INCANTATION', 7.6, 700, 1.6) + T(344, 146, 'LEON · DAY 02', 7.6, 700, 1.6, 'end')) + '</g>'
        lines = [('get under', 290), ('someone’s', 344), ('skin', 398)]
        big = ''.join(T(200, y, t, 50, 800, -2.2, 'middle') for t, y in lines)
        g += c + ink(I, A, big, 3.5, 3) + ink(I, B, big) + ink(I, B, CN(200, 452, '撩拨得人心痒上头', 17, 'middle')) + '</g>'
        g += c + ink(I, A, ''.join(f'<rect x="{x}" y="{y}" width="9" height="3" rx="1.5" transform="rotate({r} {x} {y})"></rect>' for x, y, r in [(70, 200, 30), (320, 196, -40), (90, 512, 60), (310, 520, 20), (340, 600, -30), (64, 420, -50), (336, 260, 70), (280, 640, 10)])) + '</g>'
        g += c + ink(I, B, T(344, 674, 'Leon said it', 10, 500, 0, 'end', fam='Inter')) + '</g>'
        g += mandrake_('translate(98 590) scale(.9)')
    # the controls, printed as stamps along the bottom
    y = 752
    g += kn(f'<circle cx="48" cy="{y}" r="22"></circle>') + ink(I, Y, f'<circle cx="48" cy="{y}" r="22"></circle>') + ink(I, B, star(48, y + 1, 11))
    g += kn(f'<circle cx="104" cy="{y}" r="22"></circle>') + ink(I, A, f'<circle cx="104" cy="{y}" r="22"></circle>') + \
         ink(I, B, f'<path d="M94,{y-5} l6,0 l8,-7 l0,24 l-8,-7 l-6,0 Z"></path>') + cl(B, f'<path d="M112,{y-5} q4,5 0,10 M116,{y-9} q8,9 0,18"></path>', 1.8)
    g += kn(f'<rect x="216" y="{y-22}" width="94" height="44" rx="22"></rect>') + ink(I, O, f'<rect x="216" y="{y-22}" width="94" height="44" rx="22"></rect>') + kn(T(263, y + 5, 'Know it', 14, 800, -.3, 'middle'))
    g += kn(f'<rect x="318" y="{y-22}" width="58" height="44" rx="22"></rect>') + ink(I, B, ''.join(f'<circle cx="{x}" cy="{y}" r="2.6"></circle>' for x in (337, 347, 357)))
    g += kn(T(200, 806, 'SWIPE FOR THE NEXT · TAP TO HEAR IT', 7, 700, 1.4, 'middle'))
    return page(H, g, 'ONE SPELL AT A TIME · ZINE NO. 02')

# ======================= HEXWORK: the lessons Eon brings in through the window =======================
def hex_shape(k, c):
    return {'tri': '<path d="M0,-11 L11,8 L-11,8 Z"></path>', 'dot': '<circle cx="0" cy="-1" r="10"></circle>',
            'moon': '<path d="M-11,4 A11,11 0 0 1 11,4 Z"></path>', 'sq': '<path d="M-9,-10 L9,-10 L9,8 L-9,8 Z"></path>'}[k]

def hex_print(x, y, k, c, r=0, sc=1):
    """a figure still printed flat on the homework: only a shape so far"""
    sh = hex_shape(k, c)
    return grp(f'translate({x} {y}) rotate({r}) scale({sc})', ink(I, c, sh))

def hex_walker(x, y, k, c, r=0, sc=1, look=1.2, step=1):
    """the same figure once it has stepped off the paper: legs, and an eye wide open (never a mouth)"""
    sh = hex_shape(k, c)
    legs = f'<path d="M-4,7 l{-3*step},9 l-4,0 M4,7 l{3*step},9 l-4,0"></path>'
    out = kline(legs, 4.4) + cl(B, legs, 2.2) + ink(I, B, '')
    out += kn(sh) + ink(I, c, sh) + kn('<ellipse cx="0" cy="-1" rx="5.4" ry="4.6"></ellipse>') + dark(f'<circle cx="{look}" cy="-1" r="2.3"></circle>')
    return grp(f'translate({x} {y}) rotate({r}) scale({sc})', out)

def imp_(k):
    """a point-marker for the lesson cards, 44 x 50, printed like the rest: grainy ink, a second ink in dots sliding
    off-register over one side (they make a third colour), a paper halo of misregistration, blue legs mid-step"""
    c, c2, sh, legs, ex, ey = [
        (A, O, '<circle cx="22" cy="19" r="15.5"></circle>', 'M15,31 l-5,13 l-6,-1 M28,31 l3,14 l6,0', 20, 18),
        (Y, O, '<path d="M23,1 L41,34 L3,35 Z"></path>', 'M15,33 l-1,12 l-6,0 M29,33 l6,11 l6,-2', 22, 23),
        (O, B, '<path d="M6,5 L37,2 L39,33 L8,35 Z"></path>', 'M16,33 l3,12 l-6,1 M31,32 l0,13 l6,0', 24, 18)][k]
    dots = f'<defs><pattern id="im{k}" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2.3" cy="2.3" r="1.35" fill="{c2}"></circle></pattern>' \
           f'<clipPath id="ic{k}"><path d="M44,0 L44,50 L10,50 C26,40 32,22 28,0 Z"></path></clipPath></defs>'
    out = dots + cl(B, f'<path d="{legs}"></path>', 2.6) + ink(I, c, sh)
    out += ink(I, c2, f'<g clip-path="url(#ic{k})">' + sh.replace('></', f' fill="url(#im{k})"></', 1) + '</g>', 1.6, 1.2)
    out += kn(f'<ellipse cx="{ex}" cy="{ey}" rx="8.2" ry="6.8"></ellipse>') + dark(f'<circle cx="{ex+2}" cy="{ey+.4}" r="3.5"></circle>') + cl(B, f'<path d="M{ex-8},{ey-1.5} q8,-9 16.5,0"></path>', 1.3)
    return out

def hexwork():
    H = 860
    g = topbar()
    g += masthead('Hexwork', 71, 20, 132)
    g += kn(T(304, 82, '02', 15, 800, 0))
    if not LIVE: g += kn(T(24, 162, '3 LESSONS · BROUGHT IN BY EON', 7.6, 700, 1.3))
    # the long desk: it runs off both sides of the print
    desk = '<path d="M0,276 L400,268 L400,334 L0,342 Z"></path>'
    edge = '<path d="M0,342 L400,334 L400,347 L0,355 Z"></path>'
    # Juno has followed the noise: he watches from behind the desk
    jh = '<path d="M30,292 C24,248 40,226 70,226 C100,226 114,248 108,292 Z"></path><path d="M36,244 L30,206 L58,228 Z M104,244 L112,206 L84,228 Z"></path>'
    g += kn(jh) + dark(jh)
    je = '<path d="M44,254 q11,-10 22,0 q-11,8 -22,0 z M76,254 q11,-10 22,0 q-11,8 -22,0 z"></path>'
    g += kn(je) + ink(I, Y, je) + dark('<ellipse cx="59" cy="254" rx="2" ry="4.6"></ellipse><ellipse cx="91" cy="254" rx="2" ry="4.6"></ellipse>')
    g += kline('<path d="M40,264 l-20,-3 M41,269 l-19,4 M100,264 l20,-3 M99,269 l19,4"></path>', 1.4)
    g += kn(desk + edge) + ink(I, O, desk) + dark(edge)
    g += kline('<path d="M44,354 l12,14 l0,-14 M340,349 l12,14 l0,-14"></path>', 1.6)
    g += f'<defs><pattern id="hta" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2.5" cy="2.5" r="1.35" fill="{A}"></circle></pattern></defs>'
    # the homework: Eon still holds the top end, the rest has unrolled across the desk
    back = '<path d="M286,266 C330,262 318,222 328,204 L370,212 C360,244 368,302 318,322 Z"></path>'
    sheet = '<path d="M112,276 L290,264 C300,276 312,300 320,322 L96,334 Z"></path>'
    g += ink(I, B, '<path d="M108,284 L292,272 L326,328 L92,341 Z"></path>')
    g += kn(back + sheet) + cl(A, '<path d="M112,276 L290,264 C330,262 318,222 328,204 L370,212 C360,244 368,302 320,322 L96,334 Z"></path>', 1.6)
    g += ink(I, A, '<path d="M336,206 L370,212 C360,244 368,302 320,322 C344,296 340,240 344,208 Z" fill="url(#hta)"></path>')
    g += hex_print(276, 282, 'dot', A, 0, 1.0) + hex_print(238, 284, 'tri', O, 0, 1.05) + hex_print(200, 288, 'moon', B, 0, 1.05) + \
         hex_print(290, 308, 'sq', O, 0, 1.12) + hex_print(250, 312, 'moon', A, 0, 1.15) + hex_print(210, 315, 'dot', B, 0, 1.12) + \
         hex_print(332, 270, 'tri', B, -52, .95) + hex_print(341, 236, 'dot', O, 0, .85)
    # ... and the first ones have opened an eye, climbed out and are leaving
    g += hex_walker(158, 298, 'tri', Y, -6, 1.6, -1.6) + hex_walker(84, 304, 'dot', A, 8, 1.75, -1.6) + hex_walker(34, 314, 'sq', Y, -10, 1.3, -1.8, -1)
    g += hex_walker(146, 236, 'moon', A, -14, 1.6, -1.4)       # one has jumped at Juno
    g += kline('<path d="M170,232 q10,-2 15,-10 M172,242 q9,3 17,-1"></path>', 1.4)
    # Eon at the top end, hat and all, holding on with both points
    g += eon_('translate(349 176) scale(1.25)')
    g += kn(star(232, 214, 5) + star(282, 190, 3.5) + star(196, 200, 3)) + ink(I, Y, star(232, 214, 5) + star(282, 190, 3.5) + star(196, 200, 3))
    if LIVE: return page(H, g, '', floor=False)
    return page(H, g, 'SET BY EON · ZINE')


# ======================= COVEN: the moon's tarot table =======================
def tarot_back(x, y, r, c):
    t = f'translate({x} {y}) rotate({r})'
    card = '<rect x="-26" y="-42" width="52" height="84" rx="4"></rect>'
    inner = '<rect x="-20" y="-36" width="40" height="72" rx="2"></rect>'
    moonm = '<path d="M-6,-12 a12,12 0 1 0 14,17 a9,9 0 1 1 -14,-17 z"></path>'
    return grp(t, kn(card) + ink(I, c, card) + kline(inner, 1.2) + kn(moonm) + ink(I, Y, moonm) + kn(star(-10, 22, 4) + star(12, -24, 3) + star(11, 24, 2.5)))

MOON_V = 'D'
CRES = '<defs><mask id="cres" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><rect width="400" height="400" fill="#fff"></rect><circle cx="344" cy="104" r="38" fill="#000"></circle></mask></defs>'
def cres(body='<circle cx="322" cy="122" r="46"></circle>'): return f'<g mask="url(#cres)">{body}</g>'
def moon_keeper(v):
    """The Coven's keeper: a crescent (no full face, no mouth). Four looks to choose from."""
    g = ''
    beam = '<path d="M276,160 L336,178 L338,300 L52,300 Z"></path>'
    g += kn(beam) + ink(I, A, beam.replace('<path ', '<path fill="url(#coneG)" '))
    m = ''
    c = cres()
    m += CRES + kn(c) + ink(I, Y, c)
    if v == 'A':   # cool crescent: cat-eye shades, witch hat hooked on its top tip, a star earring on the lower tip
        sh = '<g transform="rotate(-38 304 146)"><path d="M280,144 C282,136 296,134 306,138 C306,149 300,155 292,154 C285,153 280,150 280,144 Z"></path><path d="M310,138 C320,134 332,136 336,143 C336,151 330,156 322,155 C314,154 310,148 310,138 Z"></path><path d="M304,139 q4,-3 8,0 l-1,2 q-3,-2 -6,0 Z"></path></g>'
        m += kn(sh) + dark(sh) + kline('<g transform="rotate(-38 304 146)"><path d="M285,142 l5,-3 M315,141 l5,-3"></path></g>', 1.5)
        hat = '<g transform="rotate(18 318 74)"><path d="M290,80 C304,74 336,74 348,80 C338,86 300,86 290,80 Z"></path><path d="M304,77 L334,76 C330,60 326,42 312,30 C318,46 312,58 304,77 Z"></path></g>'
        band = '<g transform="rotate(18 318 74)"><path d="M305,74 L333,73 L332,67 L307,68 Z"></path></g>'
        m += kn(hat) + dark(hat) + kn(band) + ink(I, O, band)
        m += cl(O, '<path d="M366,135 l2,10"></path>', 1.4) + kn(star(369, 153, 7)) + ink(I, O, star(369, 153, 7))
    elif v == 'B':  # the night creature: a crescent that grew many eyes (her day/night rule), long lashes, no mouth
        eyes = [(292, 132, 7), (308, 150, 9), (284, 112, 4.5), (330, 160, 5.5), (300, 102, 3.6), (348, 156, 3.4)]
        e = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.8:.1f}"></ellipse>' for x, y, r in eyes)
        m += kn(e) + dark(''.join(f'<circle cx="{x+r*.15:.1f}" cy="{y+r*.1:.1f}" r="{r*.45:.1f}"></circle>' for x, y, r in eyes))
        m += cl(B, ''.join(f'<path d="M{x-r},{y-r*.4} q{r},-{r*.9} {2*r},0 M{x-r*.6},{y-r*.8} l-2,-3 M{x},{y-r*.95} l0,-3.5 M{x+r*.6},{y-r*.8} l2,-3"></path>' for x, y, r in eyes[:4]), 1.4)
        m += ink(I, O, '<circle cx="318" cy="76" r="4"></circle><circle cx="366" cy="135" r="4"></circle>')
    elif v == 'C':  # punk crescent: a mohawk of star spikes along its back, round shades, a safety-pin earring
        spikes = ''.join(f'<path d="M{322+46*math.cos(t):.1f},{122+46*math.sin(t):.1f} L{322+62*math.cos(t+.08):.1f},{122+62*math.sin(t+.08):.1f} L{322+46*math.cos(t+.16):.1f},{122+46*math.sin(t+.16):.1f} Z"></path>' for t in [math.radians(a) for a in range(110, 250, 14)])
        m += kn(spikes) + ink(I, O, spikes)
        sh = '<circle cx="292" cy="134" r="9"></circle><circle cx="314" cy="150" r="9"></circle><path d="M299,138 l8,6 l-1.5,2 l-8,-6 Z"></path>'
        m += kn(sh) + dark(sh) + kline('<path d="M287,130 l4,-3 M309,146 l4,-3"></path>', 1.4)
        m += kline('<path d="M362,138 l2,12 q1,4 4,2 l-3,-13"></path>', 1.3)
    else:           # witch crescent: a tall hat with a veil of little stars hanging off the brim, heavy-lidded eyes
        hat = '<g transform="rotate(-8 318 74)"><path d="M280,84 C298,76 340,76 356,84 C342,92 296,92 280,84 Z"></path><path d="M298,80 L338,79 C334,58 326,34 300,18 C312,40 306,58 298,80 Z"></path></g>'
        m += kn(hat) + dark(hat)
        veil = ''.join(f'<path d="M{x},{86+abs(x-318)*.05:.0f} l0,{L}"></path>' for x, L in [(286, 30), (298, 46), (346, 26)])
        m += kline(veil, 1) + kn(star(286, 120, 4.5) + star(298, 136, 5) + star(346, 116, 4)) + ink(I, O, star(286, 120, 4.5) + star(298, 136, 5) + star(346, 116, 4))
        lids = '<path d="M300,146 q8,6 16,0 Z"></path><path d="M320,156 q8,5 15,-1 Z"></path>'
        m += dark(lids) + cl(B, '<path d="M300,146 q8,-3 16,0 M320,156 q8,-3 15,-1 M302,147 l-3,3 M308,149 l-1,4 M314,147 l2,3 M322,157 l-2,3 M328,158 l0,4 M334,156 l2,3"></path>', 1.5)
    g += f'<g transform="translate(338 134) scale(1.22) translate(-340 -112)">{m}</g>'
    return g

def coven():
    H = 860
    g = topbar()
    g += masthead('Coven', 80, 20, 138, '03', 240)
    # the moon leans in from the top right, wide awake in its nightcap (the same moon as in the home window)
    g += moon_keeper(MOON_V)
    table = '<ellipse cx="190" cy="300" rx="150" ry="26"></ellipse>'
    g += kn(table) + ink(I, O, table) + dark('<rect x="176" y="318" width="28" height="40"></rect><ellipse cx="190" cy="360" rx="44" ry="7"></ellipse>')
    g += cl(B, '<path d="M48,302 q142,30 284,0"></path>', 1.6)
    # three cards fanned face down: the ones still to turn over
    g += tarot_back(136, 268, -16, B) + tarot_back(190, 262, 0, A) + tarot_back(244, 268, 16, O)
    # a candle at the edge of the table (witch's light), and Juno's paw on the cloth
    cand = '<rect x="318" y="262" width="14" height="30" rx="2"></rect>'
    flame = '<path d="M325,244 c-6,8 -6,14 0,16 c6,-2 6,-8 0,-16 z"></path>'
    g += kn(cand + flame) + ink(I, Y, cand) + ink(I, O, flame) + cl(O, cand, 1.2)
    g += ink(I, A, paw(66, 300, 80, 1.1))
    g += kn(star(40, 200, 5) + star(84, 236, 3) + star(250, 196, 3.5)) + ink(I, Y, star(40, 200, 5) + star(84, 236, 3) + star(250, 196, 3.5))
    if LIVE: return page(H, g, '', floor=False)
    g += kn(T(24, 166, '3 MOVES · STOLEN FROM 3 ARTISTS', 7.6, 700, 1.3))
    return page(H, g, 'KEPT BY THE MOON · ZINE NO. 02')

def render(name, svg, H):
    from playwright.sync_api import sync_playwright
    ff = '@font-face{font-family:"Inter Tight";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/InterTight.woff2)}@font-face{font-family:"Inter";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/Inter.woff2)}'
    open(f'/home/claude/riso/{name}.html', 'w').write(f'<html><head><style>{ff}body{{margin:0;background:{PAPER}}}</style></head><body><svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="display:block;background:{PAPER}">{svg}</svg></body></html>')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
        pg.goto(f'file:///home/claude/riso/{name}.html'); pg.wait_for_timeout(900); pg.screenshot(path=f'/home/claude/riso/{name}.png'); b.close()

if __name__ == '__main__':
    which = sys.argv[1:] or ['english', 'trans', 'curse', 'incant', 'hexwork']
    for w in which:
        if w == 'english': render('pg-english', english(), 810)
        elif w == 'hexwork': render('pg-hexwork', hexwork(), 860)
        elif w == 'coven': render('pg-coven', coven(), 860)
        else: render(f'pg-{w}', flip(w), 860)
