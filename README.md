<p align="center"><img src="assets/brand/og.png" alt="Leiturinsta: rolo de filme, lápis e livro aberto" width="720"></p>

# Leiturinsta

Site do projeto **Leiturinsta**, coordenado pela professora **Juliana Nóbrega** (Parelhas, RN). Nasceu do *Cenas em Movimentos*.

Site estático, sem dependências: um gerador em Node (`build.mjs`) lê `src/` e escreve `dist/`. O 3D é WebGL puro (`src/js/palco.js`), sem bibliotecas.

## Ver no computador (Windows, PowerShell)

```powershell
cd C:\Users\Lumos\Documents\GitHub\leiturinsta
node build.mjs
node verificar.mjs
node servir.mjs
```

Abra http://localhost:8080. Precisa só do Node 18 ou mais novo.

## Onde mexer

| O quê | Onde |
|---|---|
| Textos das páginas | `src/pages/*.html` |
| Prêmios, destaques, publicações | `src/content/*.json` |
| Posts do Instagram na página inicial | `src/content/instagram.json` + imagens em `assets/img/instagram/` |
| Textos do blog (Markdown) | `src/content/posts/*.md` |
| Nome, links, WhatsApp, domínio | `site.config.json` |
| Cores e fontes | `src/css/tokens.css` |
| Logo | `assets/brand/` (gerada por `tools/gerar-marca.py`) |

Guia completo: `docs/COMO-PUBLICAR.md`. Fatos e pendências: `docs/FATOS.md`. Identidade visual: `docs/IDENTIDADE.md`.
