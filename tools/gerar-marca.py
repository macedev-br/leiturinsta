#!/usr/bin/env python3
"""Gera os SVGs da logo do Leiturinsta, redesenhados à mão a partir do original
(150x150 px, raster): rolo de filme, lápis e livro aberto, em traço branco,
sobre um castelo ao anoitecer.

Saídas em assets/brand/:
  marca.svg              logo completa, com o castelo ao fundo (quadrada)
  marca-linha.svg        só o traço, em currentColor (para cabeçalho, rodapé, impressão)
  marca-escura.svg       traço branco sobre azul-petróleo (ícone de app, avatar)
  marca-horizontal.svg   traço + nome em curvas (currentColor)
  favicon.svg            traço sobre ladrilho azul-petróleo

Uso: python3 tools/gerar-marca.py   (precisa de fontTools só para o nome em curvas)
Coordenadas: espaço de 900x900, o mesmo da imagem original ampliada 6 vezes.
"""
import math, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "brand") + os.sep
BRANCO = "#FFFFFF"
PETROLEO = "#0C243C"

RC = (330, 380)           # centro do rolo
def hole_centers():
    return [(RC[0] + 152 * math.cos(math.radians(a)), RC[1] + 152 * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]
DOTS = [(332, 378, 22)] + [(RC[0] + 63 * math.cos(math.radians(a)), RC[1] + 63 * math.sin(math.radians(a)), 14) for a in (0, 60, 120, 180, 240, 300)]

def linha(cor="currentColor", mid="lt", livro=True):
    """Traço da logo. `cor` pinta tudo; `mid` prefixa os ids das máscaras."""
    holes = hole_centers()
    m_hub = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="62"/>' for x, y in holes) + \
            "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>' for x, y, r in DOTS)
    s = []
    # máscara: tudo que o lápis cobre some do rolo
    s.append(f'<mask id="{mid}-a" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="900">'
             f'<rect width="900" height="900" fill="#fff"/>'
             f'<rect x="384" y="352" width="148" height="330" fill="#000"/></mask>')
    # máscara do miolo: furos grandes e pontos pequenos viram vazados
    s.append(f'<mask id="{mid}-b" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="900">'
             f'<rect width="900" height="900" fill="#fff"/><g fill="#000">{m_hub}</g></mask>')
    # rolo
    s.append(f'<g mask="url(#{mid}-a)">'
             f'<circle cx="{RC[0]}" cy="{RC[1]}" r="238" stroke="{cor}" stroke-width="15"/>'
             f'<g mask="url(#{mid}-b)"><circle cx="{RC[0]}" cy="{RC[1]}" r="128" fill="{cor}"/></g>'
             + "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="62" stroke="{cor}" stroke-width="12"/>' for x, y in holes)
             + '</g>')
    # lápis: borracha, quatro listras e coroa da ponta
    s.append(f'<path fill="{cor}" d="M398 431V408Q398 362 459.5 362Q521 362 521 408V431Z"/>')
    for x, y2 in ((403, 664), (438, 652), (473, 649), (509, 669)):
        s.append(f'<rect x="{x-6.5}" y="441" width="13" height="{y2-441}" fill="{cor}"/>')
    s.append(f'<path fill="{cor}" d="M399 688L435 706L456 660L477 706L514 686L483 738L457 748L431 738Z"/>')
    s.append(f'<path fill="{cor}" d="M443 754H470L456.5 780Z"/>')
    if not livro:
        return "".join(s)
    # livro: página alta, folhas de trás e três curvas de base
    s.append(f'<g stroke="{cor}" stroke-width="14" fill="none" stroke-linejoin="miter" stroke-linecap="butt">'
             '<path d="M538 235C620 240 700 212 724 146"/>'
             '<path d="M722 146V556"/>'
             '<path d="M763 224V592M786 214V672M763 224L786 214"/>'
             '<path d="M537 590C600 562 680 562 722 548"/>'
             '<path d="M537 615C610 588 700 592 764 602"/>'
             '<path d="M537 648C620 628 730 648 789 684"/></g>')
    return "".join(s)

def castelo():
    d = []
    d.append('<defs>'
             '<linearGradient id="ceu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#244A5E"/><stop offset=".4" stop-color="#0E2535"/><stop offset="1" stop-color="#050D14"/></linearGradient>'
             '<linearGradient id="torre" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A6272"/><stop offset="1" stop-color="#1C2F3C"/></linearGradient>'
             '<filter id="nuvem" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter>'
             '</defs>')
    d.append('<rect width="900" height="900" fill="url(#ceu)"/>')
    d.append('<g filter="url(#nuvem)" fill="#8FB0BF" opacity=".5"><ellipse cx="90" cy="330" rx="120" ry="38"/><ellipse cx="250" cy="70" rx="200" ry="30" opacity=".6"/><ellipse cx="700" cy="40" rx="190" ry="26" opacity=".5"/></g>')
    # torre clara à direita
    d.append('<path fill="url(#torre)" d="M668 560V380L690 330L700 300L712 330L734 390V560Z"/>')
    d.append('<path fill="#13242F" d="M640 560V470L662 430L684 470V560Z"/>')
    # massa do castelo
    d.append('<g fill="#0A161E">'
             '<path d="M20 600V470L40 440L62 340L72 330L82 340L100 440L118 470V560L150 540V440L168 410L190 440V510L224 500V430L240 395L256 430V520L300 540V600Z"/>'
             '<path d="M520 560V470L540 440L560 470V540L600 520V460L620 420L640 460V560Z"/>'
             '<path d="M770 600V520L790 500V470L805 440L815 480L820 520L840 500L850 480L865 520L880 540V600Z"/>'
             '<path d="M250 560H530V620H250Z"/>'
             '<path d="M120 480L130 430L140 480Z"/></g>')
    # rocha
    d.append('<path fill="#05090D" d="M0 640C140 618 240 650 340 632C450 614 540 648 650 634C750 620 830 640 900 626V900H0Z"/>')
    d.append('<path fill="#0A161E" opacity=".85" d="M0 760C140 720 260 760 420 740C560 722 700 760 900 730V900H0Z"/>')
    # janelas acesas
    d.append('<g fill="#C79B58" opacity=".75"><rect x="824" y="548" width="6" height="12"/><rect x="170" y="470" width="5" height="10"/><rect x="590" y="500" width="5" height="10"/></g>')
    return "".join(d)

def svg(vb, body, extra=""):
    w, h = vb.split()[2:]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="none"{extra}>{body}</svg>\n'

# marca completa com castelo
open(OUT + "marca.svg", "w").write(svg("0 0 900 900", "<title>Leiturinsta</title>" + castelo() + linha(BRANCO, "lt"), ' role="img" width="900" height="900"'))
# só o traço, em currentColor; recorte justo em volta do desenho
VB = "70 120 740 670"
open(OUT + "marca-linha.svg", "w").write(svg(VB, "<title>Leiturinsta</title>" + linha("currentColor", "lt"), ' role="img" color="#0D2230"'))
# traço branco sobre azul-petróleo, quadrado
open(OUT + "marca-escura.svg", "w").write(svg("0 0 900 900", f'<title>Leiturinsta</title><rect width="900" height="900" fill="{PETROLEO}"/><g transform="translate(450 450) scale(1.0) translate(-440 -455)">' + linha(BRANCO, "lt") + "</g>", ' role="img" width="900" height="900"'))
# favicon: ladrilho com cantos arredondados
open(OUT + "favicon.svg", "w").write(svg("0 0 900 900", f'<rect width="900" height="900" rx="190" fill="{PETROLEO}"/><g transform="translate(450 455) scale(1.17) translate(-330 -455)">' + linha(BRANCO, "lf", livro=False) + "</g>"))

# nome em curvas, para a versão horizontal
try:
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    font = TTFont(os.path.join(OUT, "..", "fonts", "bricolage-grotesque-latin-700.woff"))
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font["head"].unitsPerEm
    def texto(txt, size, x0, y0, track=-0.02):
        k = size / upm; x = 0; d = ""
        for ch in txt:
            g = cmap[ord(ch)]; pen = SVGPathPen(gs)
            gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x0 + x * k, y0))); d += pen.getCommands()
            x += gs[g].width + track * upm
        return d, x * k
    d, wt = texto("Leiturinsta", 300, 0, 0)
    # marca ocupa 740x670 -> altura 124 => escala .185
    esc = 124 / 670
    larg = 740 * esc + 26 + wt * (96 / 300) + 4
    d2, wt2 = texto("Leiturinsta", 96, 0, 0)
    corpo = (f'<title>Leiturinsta</title><g transform="scale({esc:.4f}) translate(-70 -120)">' + linha("currentColor", "lh") + "</g>"
             f'<path fill="currentColor" transform="translate({740 * esc + 24:.1f} 90)" d="{d2}"/>')
    open(OUT + "marca-horizontal.svg", "w").write(svg(f"0 0 {round(larg)} 124", corpo, ' role="img" color="#0D2230"'))
except Exception as e:
    print("nome em curvas não gerado:", e)
print("ok")
