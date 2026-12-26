<p align="center"><img src="assets/brand/og.png" alt="Leiturinsta: rolo de filme, lápis e livro em 3D" width="720"></p>

# Leiturinsta

Site do projeto **Leiturinsta**, da professora **Juliana Dantas** com estudantes da escola pública de Parelhas, no Rio Grande do Norte.

<p align="center">
  <a href="https://macedev-br.github.io/leiturinsta/"><b>Abrir o site</b></a> |
  <a href="https://www.instagram.com/leiturinsta/"><b>@leiturinsta no Instagram</b></a>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/videos.jpg" alt="Rolo de filme 3D com as cenas dos sete vídeos-minuto"></td>
    <td width="50%"><img src="docs/imagens/cidade.jpg" alt="Maquete 3D de Parelhas saindo de um livro aberto"></td>
  </tr>
  <tr>
    <td>Sete crônicas viraram sete vídeos de um minuto</td>
    <td>A cidade que o 7º ano escreveu em 2026</td>
  </tr>
</table>

O trabalho de Juliana com as turmas ganhou dois ouros nacionais na Olimpíada de Língua Portuguesa: Documentário, em 2021, e Crônica, em 2026.

## O que tem

- História do projeto de 2020 a 2026, com a logo em 3D que se desmonta conforme a rolagem.
- Rolo giratório com os sete vídeos-minuto do Cenas em Movimento.
- Maquete dobrável de Parelhas, com os lugares visitados pela turma.
- Carta de homenagem que passa da letra de mão para o texto.
- Um minuto de crônica: a pessoa escreve e baixa a imagem pronta para o story.

## Rodar

```bash
node build.mjs      # gera dist/
node verificar.mjs  # confere acessibilidade, links e contraste
node servir.mjs     # abre em http://localhost:8080
```

Node 18 ou mais novo, sem instalar nada. Só quem mexer no 3D precisa de `npm install` e `npm run 3d`.
Cada envio para a `main` publica o site pelo GitHub Actions.

## Onde mexer

| O quê | Onde |
|---|---|
| Textos da página inicial | `src/pages/index.html` |
| Página da Juliana | `src/pages/sobre.html` |
| Publicações | `src/content/textos.json` |
| Textos do blog (Markdown) | `src/content/posts/*.md` |
| Endereço, links, domínio | `site.config.json` |
| Cores e letras | `src/css/base.css` |
| Cena 3D | `src/3d/palco.js` |
| Ilustrações dos vídeos | `tools/gerar-cenas.py` |

Mais em [`docs/COMO-PUBLICAR.md`](docs/COMO-PUBLICAR.md), [`docs/IDENTIDADE.md`](docs/IDENTIDADE.md) e [`docs/DECISOES.md`](docs/DECISOES.md).

## Créditos

Textos, imagens e marca: © Juliana Dantas. Site: [Macedev](https://github.com/macedev-br).
3D com [Three.js](https://threejs.org) (MIT). Fontes Anton, Montserrat e Caveat Brush (OFL, cópias em `assets/fonts/licencas/`).
