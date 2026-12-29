"""Zine No.02, home page as one riso print — night version in blue, aqua and red-orange.
Rule of this page: there is no empty paper. Paper only shows where there is LIGHT
(lamp cone, the spill on the floor, the window, the sheets) or where text is knocked out of the ink.
On the blue, nothing but knock-outs can be seen (like the white strings of the balloons in the
Halloween print), so every line on the dark is a paper line."""
from build import defs, ink, PAPER
import poster2 as P2, lying as L, math, os
LIVE = bool(os.environ.get("ZINE_LIVE"))
BASE = bool(os.environ.get("ZINE_BASE"))   # leave the moving pieces out: the app animates them as layers
MOV = {}     # moving pieces, in page coordinates
BLINK = {}   # overlays shown for a moment (closed eyes etc.)

B, A, O, Y = '#3B45B5', '#4DB3E0', '#F0602C', '#FFCC3A'   # deep blue · rabbit aqua · red-orange · a little yellow
FLOOD = B
WITCH = os.environ.get('ZINE_PALETTE') == 'witch'
if WITCH:   # witch hour, after Mattotti: a cadmium-red room, orange lamplight, a teal machine, violet figures, navy-black darks
    B, A, O, Y = '#3A2FA8', '#FF8A1F', '#1E9E8A', '#FFE03A'
    FLOOD = '#E3261F'
I = 150
W, H = 400, 940
FX, FY, FW, FH = 10, 10, 380, 896            # riso can't print to the edge: the art sits inside a paper margin

def grp(t, x): return f'<g transform="{t}">{x}</g>'
def pressed(t, x):
    """like grp, but the drawing is resized BEFORE it is inked, so small figures get the same grain and the same
    wobbly edge as everything around them (scaling a finished print shrinks its grain too)"""
    import re
    out, depth, k = '', 0, 0
    for m in re.finditer(r'<(/?)g\b[^>]*>', x):
        out += x[k:m.start()]; k = m.end()
        if m.group(1):
            depth -= 1; out += ('</g>' if depth == 0 else '') + m.group(0)
        else:
            out += m.group(0) + (f'<g transform="{t}">' if depth == 0 else ''); depth += 1
    return out + x[k:]
def kn(x): return f'<g fill="{PAPER}" filter="url(#k{I})">{x}</g>'                 # knock-out (paper shows)
def kline(body, w=2): return f'<g fill="none" stroke="{PAPER}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#k{I})">{body}</g>'
def cl(color, body, w=2):
    return f'<g style="mix-blend-mode: multiply" filter="url(#b{I})" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{body}</g>'
def dark(body, dx=0, dy=0): return ink(I, O, body, dx, dy) + ink(I, B, body)  # "black" = blue over orange
def T(x, y, txt, size, weight=700, ls=0, anchor='start', rot=None, fam='Inter Tight'):
    r = f' transform="rotate({rot[0]} {rot[1]} {rot[2]})"' if rot else ''
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{weight}" font-size="{size}" letter-spacing="{ls}" text-anchor="{anchor}"{r}>{txt}</text>'
def star(cx, cy, r):
    return '<polygon points="' + ' '.join(f'{cx+(r if k%2==0 else r*.45)*math.cos(-math.pi/2+k*math.pi/5):.1f},{cy+(r if k%2==0 else r*.45)*math.sin(-math.pi/2+k*math.pi/5):.1f}' for k in range(10)) + '"></polygon>'
def paw(x, y, r, s=1):
    return f'<g transform="translate({x} {y}) rotate({r}) scale({s})"><ellipse cx="0" cy="0" rx="4.2" ry="3.6"></ellipse><circle cx="-4.2" cy="-5.2" r="1.7"></circle><circle cx="0" cy="-6.8" r="1.7"></circle><circle cx="4.2" cy="-5.2" r="1.7"></circle></g>'

s = defs(I, 801, 802)
s += f'''<defs>
<filter id="k{I}" filterUnits="userSpaceOnUse" x="-400" y="-400" width="1200" height="1800"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="811" result="w"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap></filter>
<pattern id="ht" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3.5" cy="3.5" r="2"></circle></pattern>
<pattern id="ht2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="2.5" cy="2.5" r="1.25"></circle></pattern>
<linearGradient id="fadeR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff"></stop><stop offset="1" stop-color="#000"></stop></linearGradient>
<linearGradient id="fadeD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"></stop><stop offset="1" stop-color="#fff"></stop></linearGradient>
<linearGradient id="fadeU" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"></stop><stop offset="1" stop-color="#000"></stop></linearGradient>
<mask id="mR"><rect x="0" y="0" width="400" height="940" fill="url(#fadeR)"></rect></mask>
<linearGradient id="coneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{A}" stop-opacity=".62"></stop><stop offset=".55" stop-color="{A}" stop-opacity=".26"></stop><stop offset="1" stop-color="{A}" stop-opacity="0"></stop></linearGradient>
<linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{A}" stop-opacity="0"></stop><stop offset="1" stop-color="{A}" stop-opacity=".8"></stop></linearGradient>
<clipPath id="frame"><rect x="{FX}" y="{FY}" width="{FW}" height="{FH}"></rect></clipPath>
</defs>'''

g = ''
# ---------------- 1. the night: one blue flood over the whole sheet ----------------
g += ink(I, FLOOD, f'<rect x="0" y="0" width="400" height="940"></rect>')
# the floor is never drawn as a line: it is just the room getting deeper (aqua over blue = midnight)
g += ink(I, A, '<rect x="0" y="560" width="400" height="380" fill="url(#floorG)"></rect>')
# halftone dust in the dark corners (aqua dots on blue print as midnight dots)

g += kline('<path d="M205,0 L205,36 M205,156 L205,304"></path>', 1.6)   # lamp cord, hanging behind the title
# ---------------- 2. masthead knocked out of the ink, aqua printed a few hairs off-register ----------------
def drip(x, y, L, w):
    # melting ink: wide where it leaves the letter, a thin neck, a heavy drop at the end
    return (f'<path d="M{x-w*2.2},{y} C{x-w*1.1},{y+2} {x-w*.75},{y+L*.35} {x-w*.6},{y+L*.8} L{x+w*.6},{y+L*.8} C{x+w*.75},{y+L*.35} {x+w*1.1},{y+2} {x+w*2.2},{y} Z"></path>'
            f'<circle cx="{x}" cy="{y+L*.8+w*.55}" r="{w*1.05}"></circle>')
if WITCH:
    # the title goes evil: lemon-yellow letters thrown about, dripping, a horned Z, an eye for the dot of the i, fangs in the n
    mast = [('Z', 16, -8, 152, [(40, 10, 5), (96, 14, 5.5)]), ('\u0131', 112, 7, 144, [(128, 12, 5)]), ('n', 156, -6, 160, [(192, 26, 5), (246, 46, 6)]), ('e', 256, 10, 150, [(312, 34, 5.5)])]
    letters = ''.join(f'<g transform="rotate({r} {x+40} 104)">' + T(x, by, ch, 150, 800, -5) + ''.join(drip(dx, by - 6, L, w) for dx, L, w in dr) + '</g>' for ch, x, r, by, dr in mast)
    g += ink(I, O, letters, 9, 8) + ink(I, B, letters, 9, 8)
    g += kn(letters) + ink(I, Y, letters)
    horns = '<g transform="rotate(-8 56 104)"><path d="M25,50 C22,38 20,28 24,12 C32,24 40,36 43,50 Z"></path><path d="M89,50 C86,38 112,28 108,12 C100,24 104,36 107,50 Z"></path></g>'
    g += kn(horns) + dark(horns)
    eye = '<g transform="rotate(7 152 104)"><ellipse cx="138" cy="36" rx="17" ry="12"></ellipse></g>'
    g += kn(eye) + ink(I, Y, eye) + dark('<g transform="rotate(7 152 104)"><ellipse cx="140" cy="37" rx="4" ry="9"></ellipse></g>') + cl(B, '<g transform="rotate(7 152 104)"><path d="M120,34 q18,-20 36,0"></path></g>', 2.4)
    fangs = '<g transform="rotate(-6 196 114)"><path d="M182,100 l6,19 l6,-19 Z M204,100 l6,19 l6,-19 Z"></path></g>'
    g += kn(fangs)
else:
    mast = [('Z', 18, -3), ('i', 108, 2), ('n', 150, -2), ('e', 250, 3)]
    mtxt = ''.join(T(x, 150, ch, 150, 800, -5, rot=(r, x + 40, 104)) for ch, x, r in mast)
    g += kn(mtxt) + ink(I, A, mtxt, 5, 4)
if not LIVE: g += kn(T(24, 176, 'TUE 15 DEC 2026 · PRINTED IN FOUR INKS', 7.2, 700, 1.3)) + kn(T(370, 24, 'NO. 02', 13, 800, 1, rot=(90, 370, 24)))

W3 = ''
# ---------------- 3. the window: Alchemy's moon asleep outside; Eon climbing in with tonight's Hexwork ----------------
win = '<path d="M292,190 L292,70 A45,45 0 0 1 382,70 L382,190 Z"></path>'
W3 += kn(win) + ink(I, A, win)
W3 += ink(I, B, star(312, 70, 4.5) + star(366, 150, 3.5) + star(318, 160, 3) + '<circle cx="352" cy="46" r="1.6"></circle><circle cx="306" cy="118" r="1.4"></circle>')
moon = '<path d="M330,82 a30,30 0 1 0 38,44 a24,24 0 1 1 -38,-44 z"></path>'
W3 += kn(moon) + ink(I, Y, moon)
cap = '<path d="M326,86 C334,72 350,66 364,70 C368,80 372,90 376,100 C366,90 352,84 338,88 Z"></path>'
W3 += kn(cap) + ink(I, O, cap) + kn('<circle cx="378" cy="102" r="5"></circle>') + ink(I, Y, '<circle cx="378" cy="102" r="5"></circle>')
# the moon keeps the Coven: asleep most days, awake (watching) on a day a new Muse card arrives, and always awake at witch hour
AWAKE = kn('<ellipse cx="339" cy="118" rx="7" ry="5"></ellipse>') + dark('<circle cx="340" cy="118.5" r="3.2"></circle>') + cl(B, '<path d="M331,112 q8,-6 16,0"></path>', 1.6)
ASLEEP = cl(B, '<path d="M334,120 q5,4 10,0"></path>', 1.8) + ink(I, B, T(358, 150, 'z', 11, 800) + T(366, 140, 'z', 8, 800))
if WITCH: ASLEEP = AWAKE
MOV['moon-sleep'] = f'<g transform="translate(0 238)">{ASLEEP}</g>'
MOV['moon-awake'] = f'<g transform="translate(0 238)">{AWAKE}</g>'
if not BASE: W3 += ASLEEP
W3 += ink(I, B, T(377, 183, 'Coven', 9, 700, .2, 'end'))
W3 += cl(O, '<path d="M292,190 L292,70 A45,45 0 0 1 382,70 L382,190"></path><path d="M337,25 L337,190 M292,120 L382,120"></path>', 3.2)
W3 += kn('<rect x="282" y="188" width="108" height="9" rx="2"></rect>') + ink(I, O, '<rect x="282" y="188" width="108" height="9" rx="2"></rect>')
# Eon: a white sparkle-ghost in a top hat, tonight's Hexwork under its arm
EON = ''
eon = 'M304,150 C307,170 314,178 332,180 C314,182 307,190 304,212 C301,190 294,182 276,180 C294,178 301,170 304,150 Z'
EON += kn(f'<path d="{eon}"></path>') + ink(I, A, '<path d="M304,182 C301,190 294,182 290,181 C300,184 303,196 304,212 C305,198 307,188 316,183 Z"></path>')
EON += dark('<g transform="rotate(-12 304 146)"><ellipse cx="304" cy="152" rx="13" ry="3"></ellipse><rect x="297" y="134" width="14" height="18" rx="2"></rect></g>')
EON += kn('<rect x="297" y="139" width="14" height="4" transform="rotate(-12 304 146)"></rect>') + ink(I, O, '<rect x="297" y="139" width="14" height="4" transform="rotate(-12 304 146)"></rect>')
EON += ink(I, B, '<circle cx="300" cy="178" r="2.2"></circle><circle cx="309" cy="178" r="2.2"></circle><circle cx="304.5" cy="185" r="1.3"></circle>')
paper = '<g transform="translate(-12 -6) rotate(-24 330 214)"><rect x="312" y="200" width="38" height="22" rx="1"></rect></g>'
EON += kn(paper) + ink(I, O, '<g transform="translate(-12 -6) rotate(-24 330 214)"><text x="314" y="210" font-family="Inter Tight" font-weight="800" font-size="8.4" letter-spacing="-.35">Hexwork</text><rect x="314" y="213" width="18" height="1.6"></rect><rect x="314" y="216.5" width="30" height="1.6"></rect></g>')
EON += ink(I, B, '<g transform="translate(-12 -6) rotate(-24 330 214)"><text x="343" y="219" font-family="Inter Tight" font-weight="800" font-size="6">02</text></g>')

MOV['eon'] = f'<g transform="translate(0 238)">{EON}</g>'
if not BASE: W3 += EON
g += f'<g transform="translate(0 238)">{W3}</g>'
# ---------------- 4. the drying line: printed issues hung up with orange pegs ----------------
g += kline('<path d="M8,198 Q200,236 392,196"></path>', 1.5)
issues = [(40, 208, '01', -4, O), (96, 216, '02', 3, A)]
for k, (x, y, n, r, c) in enumerate(issues):
    rot = f'rotate({r} {x+19} {y})'
    sh = f'<rect x="{x}" y="{y}" width="38" height="48" transform="{rot}"></rect>'
    m = kn(sh) + ink(I, c, f'<rect x="{x+5}" y="{y+6}" width="28" height="22" transform="{rot}"></rect>') + \
         ('' if LIVE else ink(I, B, f'<g transform="{rot}">' + T(x + 5, y + 42, n, 13, 800, -.5) + '</g>'))
    m += kn(f'<rect x="{x+15}" y="{y-7}" width="8" height="15" rx="1.5" transform="{rot}"></rect>') + ink(I, O, f'<rect x="{x+15}" y="{y-7}" width="8" height="15" rx="1.5" transform="{rot}"></rect>')
    MOV[f'sheet{k+1}'] = m
    if not BASE: g += m
# an empty peg waiting for No. 03
g += kn('<rect x="150" y="216" width="8" height="15" rx="1.5" transform="rotate(8 154 222)"></rect>') + ink(I, O, '<rect x="150" y="216" width="8" height="15" rx="1.5" transform="rotate(8 154 222)"></rect>')

# ---------------- 5. the lamp and its light: the only big paper on the page ----------------
LX = 205
cone = f'<path d="M{LX-18},330 L{LX+18},330 L384,690 L26,690 Z"></path>'
spill = '<ellipse cx="205" cy="688" rx="196" ry="52"></ellipse>'
if WITCH:
    fl = '<rect x="0" y="598" width="400" height="180"></rect>'
    rays = ''.join(f'<path d="M205,520 L{205 + k * 46},780 L{205 + k * 46 + 23},780 Z"></path>' for k in range(-12, 12))
    g += kn(fl) + ink(I, A, fl) + f'<defs><clipPath id="flc"><rect x="0" y="598" width="400" height="180"></rect></clipPath></defs><g clip-path="url(#flc)">{dark(rays)}</g>'
g += kn(cone + spill) + ink(I, A, cone.replace('<path ', '<path fill="url(#coneG)" '))
g += f'<g opacity=".55">{ink(I, A, cone.replace("<path ", "<path fill=\'url(#ht2)\' style=\'mask:url(#mU)\' "))}</g>'
shade = f'<path d="M{LX-22},332 L{LX-11},302 L{LX+11},302 L{LX+22},332 Z"></path>'
g += kn(shade) + ink(I, O, shade) + cl(B, f'<path d="M{LX-22},332 L{LX+22},332"></path>', 2.2)
g += kn(f'<circle cx="{LX}" cy="334" r="7"></circle>') + ink(I, Y, f'<circle cx="{LX}" cy="334" r="7"></circle>')

if WITCH:
    # a giant witch shadow climbs the wall behind Zoi, its long fingers reaching for the lever; bats under the ceiling
    # set well apart from Zoi on the far wall, larger than life, reaching up for the issues drying on the line
    sil = ('<path d="M-34,0 L34,0 L18,-150 L-18,-150 Z"></path><ellipse cx="0" cy="-185" rx="36" ry="34"></ellipse><path d="M-54,-200 L58,-214 L12,-304 Z"></path>'
           '<path d="M8,-150 C20,-200 40,-250 56,-296 L66,-292 C52,-246 32,-196 20,-144 Z"></path>'
           '<path d="M56,-296 l-12,-26 l4,-2 l12,26 Z M60,-298 l-2,-32 l4,0 l2,32 Z M63,-297 l9,-28 l4,1 l-9,28 Z M65,-294 l18,-18 l3,3 l-18,18 Z"></path>')
    g += f'<g transform="translate(46 600) skewX(6) scale(1.15)">{ink(I, B, sil)}</g>'   # one violet ink, full strength: over the red it prints as a third colour
    bat = lambda x, y, sc, r: f'<g transform="translate({x} {y}) rotate({r}) scale({sc})"><path d="M0,-4 C3,-4 4,0 3,4 C2,6 -2,6 -3,4 C-4,0 -3,-4 0,-4 Z"></path><path d="M3,0 C8,-8 16,-9 22,-4 C18,-2 17,2 18,5 C14,2 10,3 8,6 C7,3 5,2 3,2 Z"></path><path d="M-3,0 C-8,-8 -16,-9 -22,-4 C-18,-2 -17,2 -18,5 C-14,2 -10,3 -8,6 C-7,3 -5,2 -3,2 Z"></path><path d="M-2,-4 l-1,-4 l2.5,2 Z M2,-4 l1,-4 l-2.5,2 Z"></path></g>'
    bats = bat(252, 280, .9, -8) + bat(336, 234, 1.2, 10) + bat(168, 372, .7, -14)
    g += dark(bats) + ink(I, Y, '<circle cx="250.5" cy="279" r=".9"></circle><circle cx="253.5" cy="279" r=".9"></circle><circle cx="334" cy="232.5" r="1.1"></circle><circle cx="338" cy="232.5" r="1.1"></circle>')
# ---------------- 6. the ink shelf (the four drums of this print) with Zip sitting on it ----------------
shelf = '<rect x="10" y="430" width="150" height="7"></rect>'
g += kn(shelf) + ink(I, O, shelf) + kline('<path d="M30,437 l10,14 l0,-14 M128,437 l10,14 l0,-14"></path>', 1.6)
tins = [(16, B), (36, A), (56, O)]
for x, c in tins:
    t = f'<rect x="{x}" y="404" width="18" height="26" rx="2"></rect>'
    g += kn(t) + ink(I, c, t) + kn(f'<rect x="{x+2}" y="411" width="14" height="8"></rect>') + ink(I, c, f'<rect x="{x+4}" y="413.5" width="10" height="1.6"></rect><rect x="{x+4}" y="416" width="6" height="1.6"></rect>')
    g += kn(f'<ellipse cx="{x+9}" cy="404" rx="9" ry="2.4"></ellipse>') + ink(I, c, f'<ellipse cx="{x+9}" cy="404" rx="9" ry="2.4"></ellipse>')
# Zip, transfiguring: aqua cape thrown open, letters flying out of the lining toward the press
zg = 'translate(70 334) scale(.62)'
cape = '<path d="M46,112 C24,118 0,126 -22,150 C-4,150 10,162 36,158 L116,158 C142,162 158,150 176,150 C154,126 128,118 106,112 Z"></path>'
lining = '<path d="M-22,150 C-6,134 12,124 34,120 C30,134 28,148 26,160 C10,158 -8,154 -22,150 Z"></path><path d="M176,150 C160,134 142,124 120,120 C124,134 126,148 128,160 C144,158 162,154 176,150 Z"></path>'
zbody = '<path d="M30,156 C24,112 46,86 76,86 C108,86 126,110 122,156 Z"></path><circle cx="48" cy="90" r="14"></circle><circle cx="104" cy="88" r="14"></circle>'
zhat = '<path d="M60,92 L94,86 L82,48 Z"></path>'
g += pressed(zg, kn(cape + lining) + ink(I, A, cape) + kn(lining) + ink(I, Y, lining) + kn(zbody + zhat) + ink(I, O, zbody) + ink(I, Y, zhat, 1.5, -1) + kn('<circle cx="82" cy="46" r="6"></circle>') + ink(I, O, '<circle cx="82" cy="46" r="6"></circle>') +
         cl(B, '<path d="M30,156 C24,112 46,86 76,86 C108,86 126,110 122,156"></path><circle cx="48" cy="90" r="14"></circle><circle cx="104" cy="88" r="14"></circle>' + zhat, 2.6) +
         dark('<circle cx="66" cy="114" r="4"></circle><circle cx="88" cy="114" r="4"></circle><path d="M73,122 l8,0 l-4,5 z"></path>') +
         cl(B, '<path d="M54,124 l-14,-3 M54,130 l-14,3 M100,124 l14,-3 M100,130 l14,3"></path>', 1.8))
# Zip's speech bubble: the door to English
bub = '<path d="M18,300 C18,290 26,284 38,284 L138,284 C150,284 156,290 156,300 L156,322 C156,332 150,338 138,338 L104,338 L96,352 L90,338 L38,338 C26,338 18,332 18,322 Z"></path>'
g += kn(bub) + ink(I, Y, bub) + ink(I, B, T(30, 314, 'English', 22, 800, -.6) + ('' if LIVE else T(31, 330, '21 SPELLS', 6.6, 700, 1.4))) + ink(I, O, T(118, 306, '01', 9, 800))
letters = [('a', 162, 398, -18, 15), ('b', 186, 382, 12, 12), ('c', 252, 392, -8, 11), ('d', 214, 370, 20, 10)]
for ch, x, y, r, sz in letters:
    t = T(x, y, ch, sz, 800, 0, rot=(r, x, y))
    g += ink(I, O, t)

# ---------------- 7. the press, Zoi at the lever, Jupiter on top ----------------
PX = 20
press_body = f'<rect x="{166+PX}" y="500" width="134" height="74" rx="8"></rect><rect x="{182+PX}" y="474" width="104" height="30" rx="5"></rect>'
press_legs = f'<rect x="{174+PX}" y="572" width="16" height="30"></rect><rect x="{276+PX}" y="572" width="16" height="30"></rect>'
wheel = f'<circle cx="{306+PX}" cy="520" r="36"></circle>'
g += ink(I, A, f'<ellipse cx="{233+PX}" cy="606" rx="86" ry="9"></ellipse>')               # the press's shadow on the lit floor
g += kn(press_body + press_legs + wheel) + ink(I, O, press_body) + dark(press_legs)
g += cl(B, press_body + f'<rect x="{180+PX}" y="514" width="104" height="44" rx="4"></rect>' + f'<path d="M{196+PX},489 l72,0"></path>', 2)
g += kn(f'<circle cx="{208+PX}" cy="536" r="11"></circle><circle cx="{238+PX}" cy="536" r="11"></circle>') + dark(f'<circle cx="{211+PX}" cy="538" r="5"></circle><circle cx="{241+PX}" cy="538" r="5"></circle>')
g += ink(I, O, wheel) + kn(f'<circle cx="{306+PX}" cy="520" r="25"></circle>') + ink(I, B, ''.join(f'<rect x="{304+PX}" y="488" width="4" height="64" transform="rotate({a} {306+PX} 520)"></rect>' for a in (0, 60, 120)) + f'<circle cx="{306+PX}" cy="520" r="7"></circle>')
funnel = f'<path d="M{246+PX},446 L{272+PX},446 L{264+PX},474 L{254+PX},474 Z"></path>'
g += kn(funnel) + ink(I, Y, funnel) + cl(B, funnel, 1.6) + ink(I, A, f'<path d="M{259+PX},426 c-5,8 -5,12 0,12 c5,0 5,-4 0,-12 z"></path>')
g += dark(f'<path d="M{192+PX},478 L{184+PX},404 L{191+PX},403 L{199+PX},477 Z"></path><circle cx="{187+PX}" cy="400" r="7"></circle>')

# Zoi pulling the lever
arm = f'<path d="M{140+PX},502 C{152+PX},476 {168+PX},428 {180+PX},404 L{187+PX},407 C{176+PX},430 {158+PX},480 {148+PX},504 Z"></path><path d="M{120+PX},504 C{110+PX},514 {104+PX},528 {104+PX},540 L{111+PX},540 C{112+PX},530 {118+PX},518 {126+PX},510 Z"></path>'
g += kn(arm) + ink(I, B, arm)
zt = f'translate({50+PX} 392) scale(.42)'
eyes = '<path d="M166,186 q16,9 30,0 q-16,-7 -30,0 z"></path><path d="M210,184 q16,9 30,0 q-16,-7 -30,0 z"></path>'
g += pressed(zt, kn(f'<path d="{P2.head}"></path><path d="{P2.hat}"></path><path d="{P2.crown}"></path>' + P2.env) + ink(I, Y, f'<path d="{P2.hat}"></path><path d="{P2.crown}"></path>', 1.5, -1) +
         ink(I, O, P2.env) + ink(I, B, f'<path d="{P2.head}"></path>') + dark('<path d="M226,118 l6,-16 l8,12 l10,-2 l6,-14 l4,16 c-6,8 -24,10 -34,4 z"></path>') +
         kn(eyes) + ink(I, Y, eyes) + dark('<circle cx="190" cy="184" r="5"></circle><circle cx="234" cy="182" r="5"></circle>') +
         ink(I, O, '<ellipse cx="172" cy="202" rx="10" ry="5"></ellipse><ellipse cx="228" cy="200" rx="10" ry="5"></ellipse>', 1, 1) +
         cl(B, '<path d="M166,182 q16,-12 30,0 M210,180 q16,-12 30,0" stroke-width="5.6"></path><path d="M192,212 q9,7 18,0" stroke-width="5.6"></path><path d="M186,136 c-12,-16 16,-26 24,-10 c4,12 -10,16 -14,8" stroke-width="5"></path>', 3.6))
dress = f'<path d="M{118+PX},496 C{110+PX},530 {100+PX},560 {92+PX},586 C{112+PX},594 {148+PX},594 {166+PX},586 C{158+PX},560 {150+PX},530 {142+PX},496 Z"></path>'
g += kn(dress) + dark(dress) + kn(''.join(f'<circle cx="{x+PX}" cy="{y+100}" r="2.4"></circle>' for x, y in [(118,412),(132,406),(126,428),(142,424),(112,446),(128,446),(144,444),(104,468),(120,466),(136,466),(152,466),(112,486),(132,484),(150,484)]))
g += kn(f'<path d="M{120+PX},498 C{124+PX},504 {136+PX},504 {140+PX},498 L{138+PX},494 L{122+PX},494 Z"></path>') + ink(I, A, f'<path d="M{124+PX},498 l6,3 l6,-3 l0,5 l-6,-2 l-6,2 z"></path>')
legs = f'<rect x="{114+PX}" y="588" width="9" height="16"></rect><rect x="{136+PX}" y="588" width="9" height="16"></rect>'
g += kn(legs) + ink(I, B, legs) + ink(I, A, f'<rect x="{114+PX}" y="592" width="9" height="4"></rect><rect x="{136+PX}" y="592" width="9" height="4"></rect>') + dark(f'<ellipse cx="{116+PX}" cy="606" rx="10" ry="5"></ellipse><ellipse cx="{144+PX}" cy="606" rx="10" ry="5"></ellipse>')

# Jupiter on the press: cream body (a whisper of orange), seal points (the dark overprint), aqua eyes
jb = f'<path d="M{200+PX},476 C{196+PX},456 {206+PX},444 {220+PX},444 C{234+PX},444 {244+PX},456 {240+PX},476 Z"></path>'
jh = f'<circle cx="{220+PX}" cy="432" r="14"></circle>'
g += kn(jb + jh) + f'<g opacity=".28">{ink(I, O, jb + jh)}</g>'
pts = f'<path d="M{208+PX},426 l-4,-17 l12,9 z M{232+PX},426 l4,-17 l-12,9 z"></path><path d="M{207+PX},428 C{210+PX},418 {230+PX},418 {233+PX},428 C{230+PX},434 {224+PX},432 {220+PX},438 C{216+PX},432 {210+PX},434 {207+PX},428 Z"></path><path d="M{238+PX},472 c14,0 16,-14 8,-22" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round"></path>'
g += f'<g opacity=".6">{ink(I, O, pts.replace("#000", O))}{ink(I, B, pts.replace("#000", B))}</g>'
g += kn(f'<ellipse cx="{220+PX}" cy="439" rx="5" ry="3.4"></ellipse><ellipse cx="{212+PX}" cy="474" rx="6" ry="3.4"></ellipse><ellipse cx="{228+PX}" cy="474" rx="6" ry="3.4"></ellipse><circle cx="{213+PX}" cy="429" r="4.4"></circle><circle cx="{227+PX}" cy="429" r="4.4"></circle>')
g += ink(I, A, f'<circle cx="{213+PX}" cy="429" r="4.4"></circle><circle cx="{227+PX}" cy="429" r="4.4"></circle>') + dark(f'<circle cx="{213+PX}" cy="429" r="1.9"></circle><circle cx="{227+PX}" cy="429" r="1.9"></circle>') + ink(I, O, f'<path d="M{218+PX},437 l4,0 l-2,3 z"></path>')


# the witch's broom leaning in the dark corner: her tools (menu: paste, add gazette, backup)
handle = '<path d="M36,458 L72,598 L77,596 L41,456 Z"></path>'
brist = '<path d="M64,592 C56,606 52,626 54,646 C66,650 84,648 96,640 C92,620 86,602 80,588 Z"></path>'
g += kn(handle + brist) + ink(I, O, handle) + ink(I, Y, brist) + cl(O, '<path d="M66,600 l-4,40 M74,598 l2,46 M82,596 l8,40"></path>', 1.6) + kn('<path d="M62,592 L82,586 L84,592 L64,598 Z"></path>') + ink(I, A, '<path d="M62,592 L82,586 L84,592 L64,598 Z"></path>')

# ---------------- 8. the wet sheet: today's spell, still shining with aqua ink ----------------
sheet = '<path d="M118,620 L334,610 L344,708 L108,716 Z"></path>'
g += ink(I, A, '<path d="M114,628 L340,618 L350,716 L104,724 Z"></path>')            # its shadow
g += kn(sheet) + cl(A, sheet, 1.4)
# Juno walked straight through the wet ink: aqua prints go from the sheet down to where he sleeps
trail = [(306, 700, 150), (322, 724, 160), (310, 748, 168), (328, 770, 160), (318, 794, 170), (334, 816, 165)]
g += kn(''.join(paw(x, y, r) for x, y, r in trail)) + ink(I, A, ''.join(paw(x, y, r) for x, y, r in trail))
g += ink(I, A, ''.join(paw(x, y, r, .9) for x, y, r in [(250, 686, 80), (270, 674, 96), (290, 690, 120)]))

# ---------------- 9. the rug at the bottom: Zoi reads the new issue, Juno loafs next to her ----------------
rug = '<path d="M10,770 L390,756 L390,906 L10,906 Z"></path>'
g += kn(rug) + ink(I, A, rug)
grid = ''.join(f'<path d="M{x},{770-(x-10)*14/380:.1f} L{x+ (x-200)*.08:.1f},906"></path>' for x in range(22, 400, 24)) + ''.join(f'<path d="M10,{y} L390,{y-14+ (y-770)*.1:.1f}"></path>' for y in range(790, 906, 20))
g += f'<g clip-path="url(#rugc)">{kline(grid, 1.3)}</g>'
g += kline(''.join(f'<path d="M{x},{770-(x-10)*14/380:.1f} l{(-1)**x*1.5},-8"></path>' for x in range(14, 392, 7)), 1.4)
LT = 'translate(-44 662) scale(.92)'
lyz = ''
LEG = [('<path d="M64,222 C56,190 46,160 40,132 L58,126 C66,156 76,186 84,214 Z"></path>', '<path d="M50,176 l18,-6 l2,7 l-18,6 z M46,158 l18,-6 l2,7 l-18,6 z"></path>', '<ellipse cx="46" cy="124" rx="15" ry="9" transform="rotate(-70 46 124)"></ellipse>'),
       ('<path d="M92,218 C92,186 92,156 96,124 L114,126 C112,156 110,186 110,216 Z"></path>', '<path d="M92,178 l19,0 l0,7 l-19,0 z M93,160 l19,1 l0,7 l-19,-1 z"></path>', '<ellipse cx="106" cy="118" rx="15" ry="9" transform="rotate(-95 106 118)"></ellipse>')]
for k, (lg, st, sh) in enumerate(LEG):
    m = grp('translate(66 0)', kn(lg + sh) + ink(I, B, lg) + ink(I, A, st, 1, 1) + dark(sh))
    MOV[f'leg{k+1}'] = f'<g transform="{LT}"><g clip-path="url(#legclip)">{m}</g></g>'
    if not BASE: lyz += m
lyz += kn(L.body) + dark(L.body) + kn(L.dress_dots) + kn(L.collar)
lyz += kn(L.arm) + ink(I, B, L.arm)
book = '<path d="M248,256 L280,250 L312,256 L312,262 L280,258 L248,262 Z"></path>'
lyz += kn(book) + ink(I, O, '<path d="M252,257 L276,253 L276,256 L252,260 Z"></path>') + ink(I, B, '<path d="M284,253 L308,257 L308,259 L284,255 Z"></path>')
lyz += grp(L.HT, kn(f'<path d="{P2.head}"></path><path d="{P2.hat}"></path><path d="{P2.crown}"></path>' + P2.env) + ink(I, Y, f'<path d="{P2.hat}"></path><path d="{P2.crown}"></path>', 1.5, -1) + ink(I, O, P2.env) +
           ink(I, B, f'<path d="{P2.head}"></path>') + dark('<path d="M226,118 l6,-16 l8,12 l10,-2 l6,-14 l4,16 c-6,8 -24,10 -34,4 z"></path>') +
           ink(I, O, '<ellipse cx="174" cy="200" rx="9" ry="5"></ellipse><ellipse cx="226" cy="198" rx="9" ry="5"></ellipse>', 1.5, 1) +
           kn(L.eyes) + ink(I, Y, L.eyes) + dark('<circle cx="190" cy="188" r="4.4"></circle><circle cx="234" cy="186" r="4.4"></circle>') +
           cl(B, '<path d="M186,136 c-12,-16 16,-26 24,-10 c4,12 -10,16 -14,8" stroke-width="2.6"></path><path d="M166,182 q16,-12 30,0 M210,180 q16,-12 30,0" stroke-width="3"></path><path d="M192,212 q9,7 18,0" stroke-width="2.8"></path>', 2.6))
lyz += kn(L.hands) + ink(I, B, L.hands)
cat = '<path d="M330,250 C326,222 346,208 372,208 C398,208 414,224 410,250 Z"></path><circle cx="344" cy="212" r="22"></circle><path d="M328,202 l-4,-22 l17,11 z M358,198 l6,-21 l-17,10 z"></path>'
tail = '<path d="M408,246 c14,0 20,-10 10,-22" stroke="#000" stroke-width="7" fill="none" stroke-linecap="round"></path>'
cathat = '<path d="M330,196 L358,188 L340,150 Z"></path>'
TAILS = kn(tail.replace('#000', PAPER)) + ink(I, O, tail.replace('#000', O)) + ink(I, B, tail.replace('#000', B))
MOV['tail'] = f'<g transform="{LT}">' + grp('translate(8 0)', TAILS) + '</g>'
if not BASE: lyz += grp('translate(8 0)', TAILS)
lyz += grp('translate(8 0)', kn(cat + L.paws + cathat) + ink(I, O, cat + L.paws) + ink(I, B, cat + L.paws) +
           kn(L.catey) + ink(I, Y, L.catey) + ink(I, Y, cathat) + kn(L.band) + ink(I, O, L.band) + kn('<circle cx="340" cy="150" r="5"></circle>') + ink(I, A, '<circle cx="340" cy="150" r="5"></circle>'))
g += f'<g transform="{LT}">{lyz}</g>'

# ---------------- text printed on the sheet ----------------
rot = (-2.4, 226, 660)
spell = T(130, 670, 'cut back on', 38, 800, -1.2, rot=rot)
if not LIVE: g += ink(I, A, spell, 3, 2.5) + ink(I, B, spell)
if not LIVE: g += ink(I, B, T(132, 694, 'I should probably cut back on buying cakes.', 9.6, 500, 0, rot=rot, fam='Inter') + T(132, 640, 'TODAY’S SPELL · NO. 02', 7, 700, 1.3, rot=rot))

s += f'<defs><clipPath id="rugc"><path d="M10,770 L390,756 L390,906 L10,906 Z"></path></clipPath><mask id="mU"><rect x="0" y="300" width="400" height="200" fill="url(#fadeU)"></rect></mask></defs>'
s += f'<g clip-path="url(#frame)">{g}</g>'
# the margin: the colophon, as on every riso print
s += ink(I, B, T(200, 926, 'PRINTED AT NIGHT BY ZOI THE WITCH · KEPT OFFLINE', 7, 700, 1.4, 'middle'))
s += cl(A, '<circle cx="18" cy="924" r="4"></circle><path d="M11,924 l14,0 M18,917 l0,14"></path><circle cx="382" cy="924" r="4"></circle><path d="M375,924 l14,0 M382,917 l0,14"></path>', 1)

# ---------- overlays the app shows for a blink ----------
lid = '<path d="M166,186 q16,9 30,0 M210,184 q16,9 30,0"></path>'
BLINK['blink-zoi'] = pressed(zt, kn(eyes) + ink(I, B, eyes) + cl(B, lid, 5.4))
BLINK['blink-zoi2'] = f'<g transform="{LT}">' + grp(L.HT, kn(L.eyes) + ink(I, B, L.eyes) + cl(B, lid, 3)) + '</g>'
je = f'<circle cx="{213+PX}" cy="429" r="5.4"></circle><circle cx="{227+PX}" cy="429" r="5.4"></circle>'
BLINK['blink-jup'] = kn(je) + f'<g opacity=".28">{ink(I, O, je)}</g>' + f'<g opacity=".6">{ink(I, O, je)}{ink(I, B, je)}</g>' + kline(f'<path d="M{209+PX},429 q4,3 8,0 M{223+PX},429 q4,3 8,0"></path>', 1.3)
BLINK['blink-juno'] = f'<g transform="{LT}">' + grp('translate(8 0)', kn(L.catey) + dark(L.catey) + cl(Y, '<path d="M328,214 q7,4 14,0 M345,214 q7,4 14,0"></path>', 2.2)) + '</g>'
BLINK['yawn-zoi'] = pressed(zt, kn(eyes) + ink(I, B, eyes) + cl(B, lid, 5.4) + dark('<ellipse cx="201" cy="216" rx="8" ry="10"></ellipse>') + ink(I, O, '<ellipse cx="201" cy="221" rx="4.5" ry="3.5"></ellipse>'))
BLINK['eyes-press'] = kn(f'<circle cx="{208+PX}" cy="536" r="11.4"></circle><circle cx="{238+PX}" cy="536" r="11.4"></circle>')
s += '<defs><clipPath id="legclip"><rect x="0" y="0" width="300" height="205"></rect></clipPath></defs>'

MEANING = {
  'masthead knocked out of the ink': 'the title is where the ink is NOT — text is part of the print, not stuck on it',
  'drying line, 01 & 02 + an empty peg': 'recent issues drying; the empty peg waits for the next one',
  'Zoi at the lever': 'print a new issue = paste today\'s notes',
  'the wet sheet in the light': 'today\'s spell; tap to flip',
  'Jupiter on the press, in the spotlight': 'she watched every sheet: tap to remember an old spell',
  'Juno\'s aqua paw prints': 'he walked through the wet spell to Zoi: tap him to hear it',
  'Zip on the ink shelf + bubble': 'English (his bubble is the label)',
  'Eon climbing in with tonight\'s homework': 'Hexwork, the interactive lessons',
  'moon in the window': 'Coven — the Muse cards; awake the day a new one arrives',
  'ink tins on the shelf': 'this issue\'s drums: blue, aqua, orange',
  'Zoi reading on the rug': 'read the newest issue from the start',
}

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    ff = '@font-face{font-family:"Inter Tight";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/InterTight.woff2)}@font-face{font-family:"Inter";font-weight:100 900;src:url(file:///home/claude/zine-repo/fonts/Inter.woff2)}'
    open('/home/claude/riso/zine_page2.html', 'w').write(f'<html><head><style>{ff}body{{margin:0;background:{PAPER}}}</style></head><body><svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="display:block;background:{PAPER}">{s}</svg></body></html>')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
        pg.goto('file:///home/claude/riso/zine_page2.html'); pg.wait_for_timeout(800); pg.screenshot(path='/home/claude/riso/zq1.png'); b.close()
