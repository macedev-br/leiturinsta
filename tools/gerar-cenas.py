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


# 2. cadeiras na calçada
def cadeira(x, c):
    return f'<g transform="translate({x} 372)"><path d="M-40-128H40V-40H-40Z" fill="none" stroke="{c}" stroke-width="10" stroke-linejoin="round"/><path d="M-40-110H40M-40-92H40M-40-74H40M-40-56H40" stroke="{c}" stroke-width="5"/><path d="M-48-36H48V-22H-48Z" fill="{c}"/><path d="M-42-22L-52 26M42-22L52 26M-46-36V-66H-60M46-36V-66H60" stroke="{c}" stroke-width="8" fill="none" stroke-linecap="round"/></g>'


svg('paradoxo', A, f'''<circle cx="540" cy="84" r="44" fill="{Y}"/><path d="M0 128H400V400H0Z" fill="{P}"/><path d="M-10 128L20 92H420L400 128Z" fill="{T}"/><rect x="50" y="190" width="92" height="210" fill="{M}"/><path d="M62 202H130V400H62Z" fill="{A}"/><rect x="232" y="188" width="112" height="96" fill="{M}"/><path d="M246 188V284M268 188V284M290 188V284M312 188V284M332 188V284" stroke="{Y}" stroke-width="6"/>
<path d="M0 392H640V480H0Z" fill="{M}"/><path d="M0 392H640V410H0Z" fill="{C}"/>{cadeira(200, Y)}{pessoa(200, 318, .95, "#8A5A3B", W, "#D9D9E6")}{cadeira(330, Y)}{pessoa(330, 318, .95, "#C98F68", T, "#3A2418")}{cadeira(470, W)}''')


# 3. potes de plástico
def pote(x, s, c, t):
    return f'<g transform="translate({x} 380) scale({s})"><path d="M-46-128H46V-12Q46 0 34 0H-34Q-46 0-46-12Z" fill="{c}"/><rect x="-54" y="-152" width="108" height="30" rx="6" fill="{t}"/><path d="M-46-96H46V-44H-46Z" fill="{t}"/><path d="M0-70C-34-98-34-42 0-70C34-98 34-42 0-70Z" fill="{Y}"/><circle cy="-70" r="8" fill="{T}"/></g>'


svg('plastico', V, f'''<path d="M0 380H640V480H0Z" fill="#1C5C39"/><path d="M320 34L392 152H248Z" fill="none" stroke="#7FD0A2" stroke-width="24" stroke-linejoin="round"/>{pote(150, 1.05, W, A)}{pote(320, 1.35, P, T)}{pote(500, 1.1, C, M)}''')

# 4. tatuagem nas costas
svg('tatuagens', P, f'''<path d="M190 480V250Q190 120 320 120Q450 120 450 250V480Z" fill="#A66B45"/><path d="M190 300C150 330 140 400 136 480H60C64 360 84 236 190 176Z" fill="#96603D"/><path d="M450 300C490 330 500 400 504 480H580C576 360 556 236 450 176Z" fill="#96603D"/><rect x="286" y="70" width="68" height="70" fill="#96603D"/><path d="M262 0H378V44Q378 98 320 98Q262 98 262 44Z" fill="#A66B45"/><path d="M256 0H384V40C360 66 280 66 256 40Z" fill="#23140C"/>
<g fill="none" stroke="{M}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M284 400V262H356V400ZM296 262V214L320 172L344 214V262M320 172V146M308 157H332M308 400V340Q320 320 332 340V400M320 282V304"/><path d="M212 400C232 330 252 344 270 400M370 400C388 330 408 316 430 400"/><path d="M206 414H434"/></g><path d="M230 228l8 18 20 2-15 13 5 20-18-11-17 11 5-20-15-13 19-2Z" fill="{A}"/><path d="M402 232C386 210 368 232 402 262C436 232 418 210 402 232Z" fill="{T}"/>''')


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
