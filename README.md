<p align="center"><img src="assets/brand/og.png" alt="Leiturinsta: rolo de filme, lápis e livro aberto" width="720"></p>

# Leiturinsta

Site do projeto **Leiturinsta**, coordenado pela professora **Juliana Dantas** (Parelhas, RN). O projeto nasceu do *Cenas em Movimento*, uma experiência de vídeo-minuto com estudantes do 9º ano.

**Site:** https://macedev-br.github.io/leiturinsta/  
**Instagram:** [@leiturinsta](https://www.instagram.com/leiturinsta/)

## Sobre o código

Site estático, sem dependências: um gerador em Node (`build.mjs`) lê `src/` e escreve `dist/`. O 3D da página inicial é WebGL puro (`src/js/palco.js`), sem bibliotecas. Não usa cookies, rastreadores nem fontes externas, e respeita o modo escuro e o pedido de menos movimento do sistema.

```bash
node build.mjs      # gera dist/
node verificar.mjs  # confere acessibilidade, links e contraste
node servir.mjs     # abre em http://localhost:8080
```

Precisa só do Node 18 ou mais novo. Cada envio para a branch `main` publica o site pelo GitHub Actions (`.github/workflows/pages.yml`).

## Estrutura

| O quê | Onde |
|---|---|
| Textos das páginas | `src/pages/*.html` |
| Prêmios, destaques, publicações | `src/content/*.json` |
| Posts do Instagram na página inicial | `src/content/instagram.json` e `assets/img/instagram/` |
| Textos do blog (Markdown) | `src/content/posts/*.md` |
| Nome, links, domínio | `site.config.json` |
| Cores e fontes | `src/css/tokens.css` |
| Logo | `assets/brand/` (gerada por `tools/gerar-marca.py`) |

Mais detalhes em [`docs/COMO-PUBLICAR.md`](docs/COMO-PUBLICAR.md), [`docs/IDENTIDADE.md`](docs/IDENTIDADE.md) e [`docs/DECISOES.md`](docs/DECISOES.md).

## Créditos

Textos, imagens e marca: © Juliana Dantas. Desenvolvimento do site: [Macedev](https://github.com/macedev-br).
As fontes Bricolage Grotesque e Bitter seguem a licença OFL (cópias em `assets/fonts/licencas/`).
