# Como publicar e atualizar

## Primeira vez: colocar no ar (GitHub Pages)

1. No GitHub, crie o repositório `leiturinsta` (vazio, sem README) em `macedev-br`.
2. No PowerShell, na pasta do projeto:

```powershell
git remote add origin https://github.com/macedev-br/leiturinsta.git
git push -u origin main
```

3. No repositório: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
4. O workflow `.github/workflows/pages.yml` gera e publica. O endereço fica `https://macedev-br.github.io/leiturinsta/`.

Os links do site são relativos, então funciona em qualquer endereço. Para a página 404 funcionar nesse endereço, deixe `"base_404": "/leiturinsta/"` em `site.config.json`.

## Domínio próprio

1. Registre o domínio (leiturinsta.com.br) no Registro.br.
2. Em `site.config.json`: `"dominio": "leiturinsta.com.br"` e `"url": "https://leiturinsta.com.br"`, e `"base_404": "/"`.
3. No DNS: registro `A` para 185.199.108.153, 185.199.109.153, 185.199.110.153 e 185.199.111.153 (e `CNAME` de `www` para `macedev-br.github.io`).
4. Em Settings > Pages, preencha o domínio e marque "Enforce HTTPS".

Com `url` preenchido, o build também gera `sitemap.xml`, link canônico e imagem de pré-visualização.

## Posts do Instagram na página inicial

O Instagram não oferece mais um feed aberto sem conta de desenvolvedor, então o site mostra os posts que você cadastra (os destaques aparecem sempre).

1. Salve a imagem do post em `assets/img/instagram/` (quadrada, até 800 px, em .jpg).
2. Em `src/content/instagram.json`, acrescente:

```json
{ "url": "https://www.instagram.com/p/CÓDIGO/", "imagem": "post-01.jpg", "alt": "Estudantes lendo crônicas na biblioteca" }
```

3. Só use fotos autorizadas por escrito pelos responsáveis quando houver menores.

## Fotos em cartela de filme

Em `src/content/galeria.json`, acrescente fotos (salve em `assets/img/galeria/`, largura de 1200 px, .jpg):

```json
{ "fotos": [ { "imagem": "expo-barao.jpg", "alt": "Estudantes na Expo Barão", "legenda": "Expo Barão, 2026" } ] }
```

Elas aparecem na seção do projeto, com rolagem para o lado. O `alt` descreve a foto para quem usa leitor de tela.

## Imagem ao compartilhar

- **Site:** WhatsApp, Instagram e redes mostram `assets/brand/og.png` (1200 x 630). Ela só funciona com o endereço completo definido em `url` no `site.config.json` (já está com o do GitHub Pages; troque ao registrar o domínio). Se a imagem não atualizar, force a leitura em https://developers.facebook.com/tools/debug/ (vale também para o WhatsApp).
- **Repositório no GitHub:** a imagem é enviada à mão. Em Settings > General, role até **Social preview**, clique em **Edit > Upload an image** e escolha `assets/brand/social-repositorio.png`.

## Carta de homenagem

A seção `#carta` está em `src/pages/index.html`. O texto transcrito fica dentro dela (parágrafos `<p>`); as páginas manuscritas ficam em `assets/img/carta/` (`pagina-N.jpg` com o papel e `tinta-N.webp` com só a tinta, usada no brilho da varredura). Para trocar a carta, substitua os quatro arquivos (mesma proporção, 1075 x 1390) e reescreva os parágrafos.

## Textos do blog

Crie `src/content/posts/nome-do-texto.md`:

```markdown
---
titulo: Título do texto
data: 2026-12-01
etiqueta: Crônica
resumo: Uma frase que aparece nas buscas.
---
Texto em Markdown. Parágrafos separados por linha em branco.

Para poesia, termine a linha com dois espaços para quebrar a linha.
```

Se ela escreve no Word: `pandoc texto.docx -t markdown -o texto.md` e depois ajustar o cabeçalho. Rode `node build.mjs` e confira.

## Foto da Juliana

Coloque `assets/img/juliana.jpg` (retrato, proporção 4 por 5). A página Sobre passa a mostrá-la sozinha.

## WhatsApp

O número em `site.config.json` (campo `whatsapp`) precisa ter 13 dígitos: 55 + DDD + 9 + 8 dígitos, por exemplo `5584999999999`. Com o campo vazio ou inválido, o botão fica **escondido** (o build avisa). Só preencha com o consentimento da pessoa: o número vira um link público no site.

## Rotina de commits

```powershell
git add -A
git commit -m "feat: descreva a mudança"
git push
```
