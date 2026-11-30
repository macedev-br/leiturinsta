# Identidade visual

## Logo

Redesenhada em vetor a partir da imagem original (150 x 150 px, raster): **rolo de filme**, **lápis** com a ponta para baixo e **livro aberto**, em traço branco. O desenho foi reconstruído à mão, forma por forma, com as mesmas proporções.

| Arquivo | Uso |
|---|---|
| `assets/brand/marca.svg` | Logo completa com o castelo ao fundo (igual ao original) |
| `assets/brand/marca-linha.svg` | Só o traço, em `currentColor`. Usada no cabeçalho, rodapé e como reserva do 3D |
| `assets/brand/marca-escura.svg` | Traço branco sobre azul-petróleo, quadrado (avatar, ícone de app) |
| `assets/brand/marca-horizontal.svg` | Traço mais o nome "Leiturinsta" em curvas |
| `assets/brand/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icone-512.png` | Ícones. O favicon usa só rolo e lápis, porque o livro some em 16 px |
| `assets/brand/og.png` | Imagem de pré-visualização (1200 x 630) para WhatsApp, Instagram e redes |

Para regerar os SVGs: `python3 tools/gerar-marca.py` (o nome em curvas precisa do pacote `fontTools`).

Atenção: o castelo ao fundo da logo original lembra uma cena de Harry Potter, franquia de terceiros. A versão com castelo (`marca.svg`) existe para ficar igual ao original; para uso institucional, prefira `marca-linha.svg` ou `marca-escura.svg`.

## Cores

A base vem da logo (azul-petróleo e branco). Amarelo e vermelho vêm do cinema: caixa de filme e luz de gravação.

| Nome | Claro | Escuro | Papel |
|---|---|---|---|
| Papel | `#F3F5F4` | `#0A1B26` | Fundo |
| Papel 2 | `#E4EAE8` | `#122A3A` | Rodapé, áreas de apoio |
| Tinta | `#0D2230` | `#EDF1EF` | Texto e traços |
| Tinta 2 | `#3B5264` | `#A9BAC5` | Texto secundário |
| Amarelo | `#F2B300` | `#F2B300` | Ação, destaque, lápis, livro |
| Vermelho | `#D93A2E` | `#D93A2E` | Ponto de gravação (uso mínimo) |

O amarelo nunca é cor de texto sobre fundo claro (não tem contraste); ele preenche botões e sublinha links. Contrastes calculados em `verificar.mjs`.

## Fontes

Hospedadas no próprio site (licença OFL, arquivos em `assets/fonts/licencas/`).

- **Bricolage Grotesque** (400 e 700): títulos, menu, botões. Traço com personalidade, bom para frases curtas.
- **Bitter** (variável, normal e itálico): texto corrido. Serifa de leitura confortável em tela.

## Motivos

- **Película**: faixa perfurada (rodapé) e quadros com furinhos (reconhecimentos). Os quadros são os anos 2021 e 2026, uma sequência de verdade.
- **Palco 3D**: rolo de filme gira, a fita desce e as falas viram texto no livro; depois um lápis escreve. Ao redor do rolo gira o texto "Cenas em Movimentos".
- **Movimento**: só o 3D acompanha a rolagem, mais uma entrada única no título. Há botão para pausar e respeito a "reduzir movimento".
