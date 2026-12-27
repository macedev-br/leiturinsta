#!/usr/bin/env python3
"""Desenha as sete cenas dos vídeos-minuto (SVG) em assets/img/cenas/.
Uso: python3 tools/gerar-cenas.py"""
import os
DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img", "cenas")
os.makedirs(DEST, exist_ok=True)
M = '#07154A'; A = '#1740DE'; Y = '#FFC70A'; P = '#F4EFE4'; W = '#FFFFFF'; T = '#C8562B'; V = '#2E8B57'; C = '#8FB4FF'; K = '#5A3A22'


def svg(nome, fundo, corpo):
    with open(os.path.join(DEST, nome + ".svg"), "w", encoding="utf-8") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><rect width="640" height="480" fill="{fundo}"/>{corpo}</svg>\n')


def pessoa(x, y, s, pele, roupa, cab):
    return f'<g transform="translate({x} {y}) scale({s})"><path d="M-34 0C-34-58 34-58 34 0V70H-34Z" fill="{roupa}"/><circle cy="-72" r="25" fill="{pele}"/><path d="M-27-70C-30-108 30-108 27-70C18-86-14-88-27-70Z" fill="{cab}"/></g>'


# 1. barbearia
svg('descuidados', Y, f'''<path d="M0 372H640V480H0Z" fill="{M}"/><path d="M0 372H640V384H0Z" fill="{A}"/>
<path d="M56 72H300V300H56Z" fill="{M}"/><path d="M70 86H286V286H70Z" fill="{C}"/><path d="M70 286L190 86H240L120 286Z" fill="#B9D0FF"/>
<g transform="translate(560 92)"><rect x="-26" y="-18" width="52" height="20" rx="8" fill="{M}"/><rect x="-20" width="40" height="190" fill="{W}"/><path d="M-20 34L20 4V34L-20 64ZM-20 94L20 64V94L-20 124ZM-20 154L20 124V154L-20 184Z" fill="{T}"/><path d="M-20 64L20 34V46L-20 76ZM-20 124L20 94V106L-20 136Z" fill="{A}"/><rect x="-26" y="188" width="52" height="20" rx="8" fill="{M}"/></g>
<g transform="translate(378 400)"><ellipse cy="14" rx="86" ry="14" fill="#030B2C"/><rect x="-14" y="-74" width="28" height="80" fill="{C}"/><rect x="-62" y="-2" width="124" height="16" rx="8" fill="{P}"/>
<path d="M-86-96H84Q96-96 96-84V-72H-86Z" fill="{T}"/><path d="M-92-236Q-92-256-72-256H-46L-34-96H-86Z" fill="{T}"/><rect x="-96" y="-292" width="46" height="40" rx="12" fill="{T}"/><rect x="-78" y="-150" width="166" height="18" rx="9" fill="{P}"/><rect x="62" y="-134" width="12" height="40" fill="{P}"/><path d="M80-76L122-6H92L58-76Z" fill="{C}"/></g>''')


# 2. conversa na calçada, à noite: grade na porta, cerca de arame no muro e as senhoras do lado de fora
def balanco(cor):
    ripas = ''.join(f'<path d="M{x} -172V-60" stroke="{cor}" stroke-width="5"/>' for x in range(-36, 37, 12))
    return f'<path d="M-52 34Q0 52 52 34" fill="none" stroke="{cor}" stroke-width="9" stroke-linecap="round"/><path d="M-54-52L-60-186Q0-206 60-186L54-52" fill="none" stroke="{cor}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>{ripas}<circle cx="-60" cy="-190" r="8" fill="{cor}"/><circle cx="60" cy="-190" r="8" fill="{cor}"/><path d="M-44-20L-46 38M44-20L46 38" stroke="{cor}" stroke-width="8" stroke-linecap="round"/><path d="M-56-24H56V-12H-56Z" fill="{cor}"/>'


def senhora(x, cadeira, pele, blusa, saia, cabelo, extra, bracos, estampa=''):
    return f'''<g transform="translate({x} 380)">{balanco(cadeira)}<path d="M-21 0V38M21 0V38" stroke="{pele}" stroke-width="15" stroke-linecap="round"/><path d="M-33 44h22M11 44h22" stroke="{M}" stroke-width="10" stroke-linecap="round"/>
<path d="M-38-54Q-46 2-40 16H40Q46 2 38-54Z" fill="{saia}"/><path d="M-36-48C-42-92-40-118-24-126H24C40-118 42-92 36-48Q0-38-36-48Z" fill="{blusa}"/>{estampa}<path d="M-10-138H10V-124Q0-114-10-124Z" fill="{pele}"/>{cabelo}<ellipse cy="-156" rx="21" ry="25" fill="{pele}"/>{extra}
<path d="{bracos}" fill="none" stroke="{pele}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></g>'''


rosto = f'<path d="M-9-146Q0-137 9-146" fill="none" stroke="{M}" stroke-width="3" stroke-linecap="round"/><circle cx="-8" cy="-158" r="2.6" fill="{M}"/><circle cx="8" cy="-158" r="2.6" fill="{M}"/>'
oculos = f'<g fill="none" stroke="{M}" stroke-width="2.6"><circle cx="-9" cy="-158" r="7.5"/><circle cx="9" cy="-158" r="7.5"/><path d="M-1.5-159h3"/></g>'
franja = lambda c: f'<path d="M-22-158C-24-190 24-190 22-158C14-172 -8-176 -22-158Z" fill="{c}"/>'
arame = ''.join(f'<ellipse cx="{x}" cy="92" rx="17" ry="27" transform="rotate(12 {x} 92)"/>' for x in range(4, 650, 21))
farpas = ''.join(f'<path d="M{x-6} {y}l12 6M{x} {y-3}l0 12"/>' for i, x in enumerate(range(12, 650, 42)) for y in ((62, 116)[i % 2],))
grade = ''.join(f'<path d="M{x} 176V400"/>' for x in (44, 68, 92, 116)) + '<path d="M44 230L68 256L92 230L116 256M44 300L68 326L92 300L116 326"/>'
flores = ''.join(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{c}"/>' for x, y, c in ((-20, -108, Y), (2, -98, W), (20, -112, Y), (-12, -78, W), (12, -70, Y), (26, -86, W), (-26, -62, Y)))
svg('paradoxo', '#0A1B63', f'''<circle cx="300" cy="50" r="17" fill="{P}"/><circle cx="308" cy="45" r="15" fill="#0A1B63"/>
<g fill="none" stroke="#C9D3E6" stroke-width="3.4">{arame}</g><g stroke="#fff" stroke-width="3" stroke-linecap="round">{farpas}</g>
<path d="M0 118H640V402H0Z" fill="#B24E2C"/><path d="M0 118H640V130H0Z" fill="#D97A52"/><path d="M0 118H640V402H0Z" fill="{M}" opacity=".18"/>
<path d="M28 162H132V402H28Z" fill="#D9C7A5"/><path d="M38 172H122V402H38Z" fill="#FFE28A"/><g fill="none" stroke="{A}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">{grade}<path d="M38 172H122V400H38Z"/></g>
<path d="M522 86H560L640 250V432H170Z" fill="#FFD98A" opacity=".3"/>
<path d="M0 400H640V480H0Z" fill="#8C93B4"/><path d="M0 400H640V412H0Z" fill="#C6CBE0"/><ellipse cx="370" cy="432" rx="260" ry="20" fill="{M}" opacity=".35"/>
<path d="M598 60V408" stroke="{M}" stroke-width="10"/><path d="M598 66H540" stroke="{M}" stroke-width="8" stroke-linecap="round"/><path d="M516 66H562L556 86H522Z" fill="{Y}"/>
{senhora(214, "#1A1F3D", "#D7A27E", "#7F96DB", "#5C74C4", '<path d="M-28-140C-34-196 34-196 28-140L24-118H-24Z" fill="#20161a"/>', franja("#20161a") + rosto + oculos + '<path d="M-21-172Q0-188 21-172" fill="none" stroke="#fff" stroke-width="4"/>', "M-34-112Q-52-76-14-58M34-112Q52-76 14-58")}
{senhora(368, "#E2A93B", "#C98F68", "#24409F", "#2F9E6B", '<path d="M-26-142C-32-194 32-194 26-142L22-124H-22Z" fill="#4A2B1C"/>', franja("#4A2B1C") + rosto, "M-34-112Q-58-84-54-128M34-112Q52-76 14-58", flores)}
{senhora(520, "#F0C36A", "#E9BE9E", "#D23B32", "#1F6B45", ''.join(f'<circle cx="{x}" cy="{y}" r="14" fill="#C99A5B"/>' for x, y in ((-26, -150), (-28, -132), (26, -150), (28, -132), (-20, -170), (20, -170), (0, -178), (-22, -118), (22, -118))), franja("#C99A5B") + rosto + oculos, "M-34-112Q-52-76-14-58M34-112Q60-92 48-134")}''')


# 3. a professora transforma garrafa e pote em lembrancinha
def garrafa(x, y, s, r=0, rot=T):
    return f'<g transform="translate({x} {y}) rotate({r}) scale({s})"><path d="M-30 0V-88C-30-116-11-122-11-140V-152H11V-140C11-122 30-116 30-88V0Q0 8-30 0Z" fill="#E4F6FF" opacity=".82"/><path d="M-30 0V-88C-30-116-11-122-11-140V-152H11V-140C11-122 30-116 30-88V0Q0 8-30 0Z" fill="none" stroke="#5E9CC9" stroke-width="4"/><path d="M-30-74H30V-38H-30Z" fill="{rot}"/><path d="M-19-96V-84M-19-28V-10" stroke="#fff" stroke-width="6" stroke-linecap="round"/><rect x="-14" y="-168" width="28" height="18" rx="4" fill="{A}"/></g>'


def laco(y, s, c, c2):
    return f'<g transform="translate(0 {y}) scale({s})"><path d="M-4 4L-30 40L-14 38L-8 48L6 8ZM4 4L30 40L14 38L8 48L-6 8Z" fill="{c2}"/><path d="M0 0C-20-34-66-34-62 0C-60 26-20 22 0 0C20-34 66-34 62 0C60 26 20 22 0 0Z" fill="{c}"/><path d="M-12-2Q-34-16-50-4M12-2Q34-16 50-4" fill="none" stroke="{c2}" stroke-width="4" stroke-linecap="round"/><rect x="-11" y="-13" width="22" height="26" rx="7" fill="{c2}"/></g>'


R = '#D23B32'


def coracao(x, y, s, c):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 12C-26-6-14-26 0-12C14-26 26-6 0 12Z" fill="{c}"/>'


def presente(x, y, s, tampa, borda, c1, c2, doce):
    perolas = ''.join(f'<circle cx="{-58 + i * 11.6:.1f}" cy="-72" r="5" fill="#fff"/>' for i in range(11))
    renda = ''.join(f'<circle cx="{-46 + i * 13.2:.1f}" cy="-2" r="8" fill="{borda}"/>' for i in range(8))
    dentro = ''.join(coracao(a, b, .85, doce[i % len(doce)]) for i, (a, b) in enumerate(((-32, -20), (-8, -22), (16, -19), (36, -24), (-22, -42), (4, -44), (28, -45))))
    return f'<g transform="translate({x} {y}) scale({s})"><path d="M-52-72H52V-6Q0 8-52-6Z" fill="#F2FBFF" opacity=".9"/>{dentro}<path d="M-52-72H52V-6Q0 8-52-6Z" fill="none" stroke="#8DB9D6" stroke-width="3.5"/>{renda}<path d="M-54-12H54V0Q0 12-54 0Z" fill="{tampa}"/><path d="M-60-98Q0-112 60-98V-72H-60Z" fill="{tampa}"/>{perolas}{laco(-106, .82, c1, c2)}</g>'


RC = '#F48A9A'
papeis = ''.join(f'<rect x="{x}" y="{y}" width="54" height="42" fill="{c}" transform="rotate({r} {x} {y})"/>' for x, y, r, c in ((56, 74, -4, Y), (126, 62, 3, W), (74, 132, 4, C), (470, 66, 4, W), (538, 82, -4, Y), (500, 128, -3, RC)))
svg('plastico', '#8FCFB2', f'''{papeis}
<path d="M196 372C196 250 226 214 288 204H352C414 214 444 250 444 372Z" fill="#14296F"/><path d="M288 204L320 246L352 204L340 194H300Z" fill="#3E6FE0"/><path d="M300 178H340V204L320 230L300 204Z" fill="#A9714B"/>
<path d="M276 138C270 60 370 60 364 138L356 170H284Z" fill="#20161a"/><ellipse cx="320" cy="140" rx="37" ry="44" fill="#B97F57"/><path d="M282 138C280 80 360 80 358 138C346 112 304 104 282 138Z" fill="#20161a"/><g fill="none" stroke="{M}" stroke-width="4"><circle cx="304" cy="142" r="13"/><circle cx="336" cy="142" r="13"/><path d="M317 140h6"/></g><circle cx="304" cy="144" r="3.4" fill="{M}"/><circle cx="336" cy="144" r="3.4" fill="{M}"/><path d="M306 164Q320 176 334 164" fill="none" stroke="#6B2E1E" stroke-width="4" stroke-linecap="round"/>
<path d="M0 362H640V480H0Z" fill="{R}"/><path d="M0 362H640V374H0Z" fill="#F0665C"/>
{garrafa(66, 408, .98)}<g transform="translate(140 414)"><path d="M-27 0V-50L-18-44L-9-50L0-44L9-50L18-44L27-50V0Q0 8-27 0Z" fill="#E4F6FF" opacity=".9" stroke="#5E9CC9" stroke-width="4" stroke-linejoin="round"/>{coracao(-9, -16, .8, R)}{coracao(10, -18, .8, Y)}<g transform="translate(4 -72) rotate(13)"><path d="M-27 0L-18-7L-9 0L0-7L9 0L18-7L27 0V-14C27-42 10-48 10-66V-76H-10V-66C-10-48-27-42-27-14Z" fill="#E4F6FF" opacity=".9" stroke="#5E9CC9" stroke-width="4" stroke-linejoin="round"/><rect x="-13" y="-92" width="26" height="17" rx="4" fill="{A}"/></g></g>
<g transform="translate(176 432) rotate(-14)"><path d="M0 0L64-13M0-13L64 0" stroke="#DCE4F2" stroke-width="7" stroke-linecap="round"/><circle cx="-11" cy="3" r="11" fill="none" stroke="{Y}" stroke-width="6"/><circle cx="-11" cy="-17" r="11" fill="none" stroke="{Y}" stroke-width="6"/></g>
{presente(326, 420, 1.2, "#B3202A", "#fff", Y, "#E09A00", (RC, Y, A))}
<path d="M214 262C188 320 214 340 268 300" fill="none" stroke="#14296F" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/><path d="M426 262C452 320 426 340 372 300" fill="none" stroke="#14296F" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/><path d="M226 326L276 292M414 326L364 292" stroke="#B97F57" stroke-width="26" stroke-linecap="round"/><path d="M276 292L292 286M364 292L348 286M278 300L294 298M362 300L346 298" stroke="#B97F57" stroke-width="11" stroke-linecap="round"/>
{presente(470, 412, .74, RC, "#fff", W, "#F9C9D1", (R, Y))}{presente(574, 420, .8, A, Y, R, "#8F1A20", (Y, RC))}''')

# 4. a cidade tatuada no peito, ao lado da foto do lugar de verdade
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen


def letras(txt, alt, cor):
    """Texto em Anton convertido em desenho, para não depender de fonte."""
    f = TTFont(os.path.join(DEST, "..", "..", "fonts", "anton.woff2")); gs = f.getGlyphSet(); cm = f.getBestCmap(); x = 0; o = ''
    for ch in txt:
        n = cm[ord(ch)]; p = SVGPathPen(gs, ntos=lambda v: str(round(v))); gs[n].draw(p); o += f'<path transform="translate({x} 0)" d="{p.getCommands()}"/>'; x += gs[n].width + 40
    k = alt / f['OS/2'].sCapHeight
    return f'<g fill="{cor}" transform="scale({k:.5f} {-k:.5f}) translate({-x / 2:.0f} 0)">{o}</g>'


def matriz(parede, linha, vao, esp=4):
    """Igreja matriz de São Sebastião: torre central, agulha e pináculos. Base em y=0, cerca de 190 de altura."""
    return f'''<g stroke="{linha}" stroke-width="{esp}" stroke-linejoin="round" stroke-linecap="round" fill="{parede}"><path d="M-58 0V-62L-50-66L-44-82L-28-88L-22-98H22L28-88L44-82L50-66L58-62V0Z"/><path d="M-22 0V-128H22V0Z"/><path d="M-22-128L0-188L22-128Z"/><path d="M-58-62V-80M58-62V-80M-22-128V-148M22-128V-148M0-188V-208M-7-200H7M-22-98H22M-22-62H22M-9-128L0-188L9-128" fill="none"/><path d="M-52-34H-26M26-34H52M-16-50H16M-14-142H14M-9-158H9" fill="none" stroke-width="{esp * .6:.1f}"/></g><g fill="{vao}"><path d="M-10 0V-28Q0-42 10-28V0ZM-47 0V-22Q-39-34-31-22V0ZM31 0V-22Q39-34 47-22V0ZM-7-104V-116Q0-126 7-116V-104Z"/><circle cy="-80" r="8"/><path d="M-43-42V-52Q-39-58-35-52V-42ZM35-42V-52Q39-58 43-52V-42Z"/></g>'''


TI = '#17306E'
onda = lambda y, x0, x1: f'<path d="M{x0} {y}' + ''.join('q8-9 16 0t16 0' for _ in range((x1 - x0) // 32)) + '"/>'
porticos = ''.join(f'<path d="M{x} {y}V{y-28}"/>' for x, y in ((-26, 0), (-13, 0), (0, 0), (13, 0), (26, 0)))
svg('tatuagens', '#D8C8AE', f'''<path d="M0 0H640V480H0Z" fill="#CDBB9E"/>
<path d="M112 480C120 330 104 250 146 176C176 126 246 112 286 96V20H394V96C434 112 520 122 556 170C610 240 606 350 622 480Z" fill="#A86C46"/>
<path d="M286 60V96C300 122 380 122 394 96V60Z" fill="#8C5535"/><path d="M280 0H400V40C396 84 364 98 340 98C316 98 284 84 280 40Z" fill="#B0744D"/><path d="M292 0C292 34 304 32 320 28H360C376 32 388 34 388 0L396 40C390 80 364 92 340 92C316 92 290 80 284 40Z" fill="#6E6A68"/><path d="M322 46H358" stroke="#7a3b2b" stroke-width="7" stroke-linecap="round"/>
<path d="M232 134Q292 146 330 138M350 138Q388 146 448 134" fill="none" stroke="#8C5535" stroke-width="6" stroke-linecap="round"/><path d="M190 336Q262 372 330 326" fill="none" stroke="#8C5535" stroke-width="7" stroke-linecap="round"/>
<path d="M526 236C512 300 520 400 516 480H622C606 350 610 240 556 170Z" fill="#99603C"/><path d="M526 236C512 300 520 400 516 480" fill="none" stroke="#7D4A2D" stroke-width="6" stroke-linecap="round"/>
<g transform="translate(432 0)"><path d="M-88 318C-98 236-70 172 0 166C70 172 92 240 82 318C64 372 26 392 0 392C-30 392-70 372-88 318Z" fill="#7FA3A6" opacity=".62"/>
<path d="M-88 296C-76 262-56 238-38 246C-26 252-16 270-8 284M8 284C20 246 36 222 54 232C70 242 80 268 84 296" fill="{TI}" fill-opacity=".42" stroke="{TI}" stroke-width="4" stroke-linejoin="round"/>
<path d="M-70 262l-8 22M-58 252l-10 34M-46 250l-8 28M44 238l9 34M55 236l9 38M66 246l8 34" stroke="{TI}" stroke-width="3" stroke-linecap="round"/><path d="M0 138V126M-28 144L-34 134M28 144L34 134M-50 160L-59 152M50 160L59 152" stroke="{TI}" stroke-width="4" stroke-linecap="round" transform="translate(0 14)"/>
<g transform="translate(0 322) scale(.82)">{matriz("#E9D9BE", TI, TI, 5)}</g>
<path d="M-89 322H83C66 372 26 392 0 392C-30 392-72 370-89 322Z" fill="#2C6FA8" opacity=".85"/><g fill="none" stroke="#DCEBF5" stroke-width="4" stroke-linecap="round">{onda(338, -70, 60)}{onda(355, -52, 44)}{onda(371, -32, 32)}</g>
<g fill="none" stroke="{TI}" stroke-width="4" stroke-linecap="round"><path d="M-60 204q8-9 13 0q6-9 14 0M-44 184q6-7 10 0q5-7 11 0M42 194q7-8 12 0q5-8 13 0"/></g></g>
<g transform="translate(566 232) rotate(9)"><path d="M-52-19H52L45 0L52 19H-52L-45 0Z" fill="#DFF0DF" stroke="{TI}" stroke-width="4" stroke-linejoin="round"/><g transform="translate(0 8.5)">{letras("PARELHAS", 17, TI)}</g></g>
<g transform="translate(566 338) rotate(5)"><path d="M-44 34C-42-62 42-62 44 34H28C26-34-26-34-28 34Z" fill="#DFF0DF" fill-opacity=".55" stroke="{TI}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-40 4L-25 10M-32-20L-19-9M-13-36L-8-23M13-36L8-23M32-20L19-9M40 4L25 10" stroke="{TI}" stroke-width="4"/><path d="M-14 34L-5 2H5L14 34Z" fill="{TI}"/><path d="M0 30V24M0 17V13" stroke="#DFF0DF" stroke-width="3"/><path d="M-52 36H52" stroke="{TI}" stroke-width="5" stroke-linecap="round"/></g>
<g transform="translate(572 414) rotate(4)" stroke="{TI}" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M-46 30C-34 0-22-10-10 0C-4 6 0 14 4 22C10 2 22-14 34-4C40 2 44 14 46 26" fill="{TI}" fill-opacity=".35"/><path d="M-30 12l-5 14M-18 4l-5 20M20 0l5 20M30 2l5 18"/></g>
<g transform="translate(128 262) rotate(-7)"><path d="M-92-116H92V128H-92Z" fill="{M}" opacity=".25" transform="translate(7 9)"/><path d="M-92-116H92V128H-92Z" fill="{W}"/><path d="M-79-103H79V88H-79Z" fill="#4F9BE8"/><path d="M-79 26C-62-6-44-14-28 4L-10 40L10 40C22-12 44-28 62-12L79 14V88H-79Z" fill="#4E7A3C"/><path d="M-79 60H79V88H-79Z" fill="#C9BBA3"/><path d="M-79 34h22l6 26h-28ZM79 38H56l-4 22h27Z" fill="{T}"/>
<g transform="translate(0 72) scale(.78)">{matriz("#FFF3D2", "#A98A4C", "#6B4A33", 3.5)}</g><path d="M-40-132H34V-104H-40Z" fill="{Y}" opacity=".92" transform="rotate(4)"/></g>''')


# 5. feira
def caixa(x, f):
    return f'<g transform="translate({x} 300)">{f}<path d="M-74 0H74L64 74H-64Z" fill="{K}"/><path d="M-72 22H72M-68 48H68" stroke="#8B5E3C" stroke-width="7"/></g>'


def bolas(c):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="22" fill="{c}"/>' for x, y in ((-30, -34), (4, -40), (34, -32), (-48, -8), (-16, -14), (18, -12), (50, -6)))


folhas = ''.join(f'<path d="M{x} 4C{x-26} -40 {x-10} -74 {x} -86C{x+10} -74 {x+26} -40 {x} 4Z" fill="{g}"/>' for x, g in ((-46, V), (-16, "#3FAF70"), (16, V), (46, "#3FAF70")))
ondas = ''.join(f'<path d="M{20+i*100} 150H{120+i*100}Q{120+i*100} 186 {70+i*100} 186Q{20+i*100} 186 {20+i*100} 150Z" fill="{A if i % 2 == 0 else W}"/>' for i in range(6))
svg('comprar', C, f'''<path d="M0 400H640V480H0Z" fill="{T}"/><path d="M70 110V420M570 110V420" stroke="{M}" stroke-width="14"/>{caixa(160, bolas('#D8402B'))}{caixa(320, folhas)}{caixa(480, bolas(Y))}<path d="M56 374H584V408H56Z" fill="{M}"/>
<path d="M50 60H590L620 150H20Z" fill="{W}"/><path d="M50 60H140L120 150H20ZM230 60H320V150H220ZM410 60H500L520 150H420Z" fill="{A}"/>{ondas}''')


# 6. dança em traço rupestre
def danc(x, y, s, c, f=1):
    return f'<g transform="translate({x} {y}) scale({s*f} {s})" fill="none" stroke="{c}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><circle cy="-116" r="13" fill="{c}"/><path d="M0-90V-30M0-78L-44-112M0-78L46-96L58-128M0-30L-34 4L-22 46M0-30L40-8L66 28"/></g>'


svg('felicidade', T, f'''<path d="M0 0H640V120C560 90 500 150 400 110C300 70 220 140 120 100C70 84 30 96 0 110Z" fill="#A8431D"/><path d="M0 392C120 360 240 410 360 384C480 360 560 396 640 376V480H0Z" fill="#7E2F12"/>{danc(118, 336, 1.15, P)}{danc(250, 322, 1.3, Y, -1)}{danc(392, 330, 1.25, P)}{danc(524, 340, 1.1, Y, -1)}''')


# 7. faixa de pedestre com flores
def flor(x, y, c):
    return f'<g transform="translate({x} {y})"><path d="M0 0L26 40" stroke="{V}" stroke-width="7"/><g fill="{c}"><circle cx="-13" r="12"/><circle cx="13" r="12"/><circle cy="-13" r="12"/><circle cy="13" r="12"/></g><circle r="8" fill="{Y}"/></g>'


svg('pedestre', M, f'''<path d="M0 190H640V480H0Z" fill="#16287C"/><g fill="{P}"><path d="M96 480L190 210H232L176 480ZM232 480L270 210H312L306 480ZM364 480L350 210H392L440 480ZM496 480L430 210H470L574 480Z"/></g><g transform="translate(540 118)"><path d="M0 0V130" stroke="{C}" stroke-width="10"/><rect x="-54" y="-54" width="108" height="108" rx="8" transform="rotate(45)" fill="{Y}"/><g fill="none" stroke="{M}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><circle cy="-32" r="7" fill="{M}"/><path d="M0-14V14M0-8L-18 6M0-8L18 2M0 14L-14 38M0 14L16 38"/></g></g>{flor(150, 392, T)}{flor(270, 330, T)}{flor(338, 402, T)}{flor(410, 336, T)}''')
print("cenas geradas")
