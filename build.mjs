#!/usr/bin/env node
/* Gerador do site: lê src/ e assets/, escreve dist/. Sem dependências.
   Uso: node build.mjs */
import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const P = (...a) => join(RAIZ, ...a);
const DIST = P("dist");
const cfg = JSON.parse(await readFile(P("site.config.json"), "utf8"));
const avisos = [];

/* ---------- utilidades ---------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lerJSON = async (f) => JSON.parse(await readFile(P("src", "content", f), "utf8"));

function frontMatter(txt) {
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, corpo: txt };
  const meta = {};
  for (const l of m[1].split("\n")) { const i = l.indexOf(":"); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  return { meta, corpo: m[2] };
}

/* {{x}} escapado, {{{x}}} cru. Aplica até estabilizar (variáveis dentro de variáveis) */
function render(tpl, vars) {
  let out = tpl;
  for (let i = 0; i < 4; i++) {
    const antes = out;
    out = out.replace(/\{\{\{\s*([\w]+)\s*\}\}\}/g, (_, k) => (k in vars ? String(vars[k] ?? "") : ""))
             .replace(/\{\{\s*([\w]+)\s*\}\}/g, (_, k) => (k in vars ? esc(vars[k]) : ""));
    if (out === antes) break;
  }
  return out;
}

/* Markdown mínimo: títulos, parágrafos, listas, citação, ênfase, links. Linha com 2 espaços no fim vira <br> */
function inline(t) {
  return esc(t)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*|#[^)\s]*|\.\.?\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/  $/gm, "<br>");
}
function md(txt) {
  const linhas = txt.replace(/\r/g, "").split("\n"); const out = []; let par = [], lista = null, cit = [];
  const fechaPar = () => { if (par.length) { out.push("<p>" + inline(par.join("\n")).replace(/\n/g, " ").replace(/<br> /g, "<br>") + "</p>"); par = []; } };
  const fechaLista = () => { if (lista) { out.push("<ul>" + lista.map((x) => "<li>" + inline(x) + "</li>").join("") + "</ul>"); lista = null; } };
  const fechaCit = () => { if (cit.length) { out.push("<blockquote><p>" + inline(cit.join(" ")) + "</p></blockquote>"); cit = []; } };
  for (const l of linhas) {
    let m;
    if (!l.trim()) { fechaPar(); fechaLista(); fechaCit(); continue; }
    if ((m = l.match(/^(#{2,3})\s+(.*)$/))) { fechaPar(); fechaLista(); fechaCit(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if ((m = l.match(/^[-*]\s+(.*)$/))) { fechaPar(); fechaCit(); (lista ||= []).push(m[1]); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { fechaPar(); fechaLista(); cit.push(m[1]); continue; }
    fechaLista(); fechaCit(); par.push(l);
  }
  fechaPar(); fechaLista(); fechaCit();
  return out.join("\n");
}

const raizDe = (profund) => (profund ? "../".repeat(profund) : "");
const dataBR = (iso) => { const d = new Date(iso + "T12:00:00"); return isNaN(d) ? "" : d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }); };

/* ---------- marca inline ---------- */
const marcaLinha = await readFile(P("assets", "brand", "marca-linha.svg"), "utf8");
function marcaInline(prefixo) {
  return marcaLinha.replace(/<\?xml[^>]*\?>/, "").replace(/ color="[^"]*"/, "").replace(/<title>.*?<\/title>/, "")
    .replace(/ role="img"/, ' aria-hidden="true" focusable="false"').replace(/id="lt-/g, `id="${prefixo}-`).replace(/url\(#lt-/g, `url(#${prefixo}-`)
    .replace(/<svg /, '<svg class="logo" ');
}

/* ---------- WhatsApp: só aparece se o número for válido (55 + DDD + 9 + 8 dígitos) ---------- */
const zap = String(cfg.whatsapp || "").replace(/\D/g, "");
const zapOk = /^55\d{2}9\d{8}$/.test(zap);
if (cfg.whatsapp && !zapOk) avisos.push(`WhatsApp "${cfg.whatsapp}" não parece um celular brasileiro completo (55 + DDD + 9 + 8 dígitos). O botão fica escondido até corrigir em site.config.json.`);
const zapUrl = zapOk ? `https://wa.me/${zap}` : "";
const iconeZap = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5A8.5 8.5 0 1 1 21 11.5Z"/></svg>';

/* ---------- conteúdo ---------- */
const reconhecimentos = await lerJSON("reconhecimentos.json");
const destaques = await lerJSON("destaques.json");
const textos = await lerJSON("textos.json");
const insta = await lerJSON("instagram.json");
const galeria = await lerJSON("galeria.json");

const htmlReconhecimentos = reconhecimentos.map((r, i) => `      <article class="quadro" data-revelar style="--i:${i}">
        <p class="quadro-ano">${esc(r.ano)}</p>
        <h3>${esc(r.categoria)}</h3>
        <p>${esc(r.texto)}</p>
        <p class="fonte">${esc(r.edicao)}. Fonte: <a href="${esc(r.fonte_url)}" rel="noopener">${esc(r.fonte_nome)}</a></p>
      </article>`).join("\n");

const htmlDestaques = destaques.map((d, i) => `      <a class="destaque" href="${esc(cfg.instagram_url)}" rel="noopener" data-revelar style="--i:${i}" aria-label="${esc(d)}, destaque no Instagram">${esc(d)}</a>`).join("\n") +
  `\n      <a class="destaque destaque--perfil" href="${esc(cfg.instagram_url)}" rel="noopener" data-revelar style="--i:${destaques.length}">Abrir o perfil<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`;

const itemTexto = (t) => `      <article class="obra">
        <p class="obra-ano">${esc(t.ano)}</p>
        <div><h3>${esc(t.titulo)}</h3><p class="obra-tipo">${esc(t.tipo)}. ${esc(t.detalhe)}</p></div>
        <p class="obra-link"><a href="${esc(t.url)}" rel="noopener">${esc(t.acao)}</a></p>
      </article>`;

/* posts do Instagram (só entram se a imagem existir) */
const posts = [];
for (const p of insta.posts || []) {
  const img = P("assets", "img", "instagram", p.imagem || "");
  if (!p.imagem || !existsSync(img)) { avisos.push(`instagram.json: imagem "${p.imagem}" não encontrada em assets/img/instagram/. Post ignorado.`); continue; }
  if (!/^https:\/\/(www\.)?instagram\.com\//.test(p.url || "")) { avisos.push(`instagram.json: url inválida em "${p.imagem}". Post ignorado.`); continue; }
  posts.push(p);
}
const blocoPosts = posts.length
  ? `    <h3 class="subtitulo" data-revelar>Últimos posts</h3>\n    <div class="posts">\n` + posts.slice(0, 6).map((p, i) => `      <a href="${esc(p.url)}" rel="noopener" data-revelar style="--i:${i}"><img src="assets/img/instagram/${esc(p.imagem)}" alt="${esc(p.alt || "Post do Instagram")}" loading="lazy" decoding="async" width="400" height="400"></a>`).join("\n") + "\n    </div>"
  : "";

/* galeria de fotos em quadros de filme (só entram fotos que existem) */
const fotos = [];
for (const f of galeria.fotos || []) {
  if (!f.imagem || !existsSync(P("assets", "img", "galeria", f.imagem))) { avisos.push(`galeria.json: imagem "${f.imagem}" não encontrada em assets/img/galeria/. Foto ignorada.`); continue; }
  if (!f.alt) avisos.push(`galeria.json: "${f.imagem}" está sem alt (descrição). Preencha para leitores de tela.`);
  fotos.push(f);
}
const blocoGaleria = fotos.length
  ? `    <h3 class="subtitulo" data-revelar>Em cena</h3>\n    <div class="galeria" role="list">\n` + fotos.map((f, i) => `      <figure class="foto" role="listitem" data-revelar style="--i:${i}"><div class="foto-moldura"><img src="assets/img/galeria/${esc(f.imagem)}" alt="${esc(f.alt || "")}" loading="lazy" decoding="async" width="1200" height="800"></div>${f.legenda ? `<figcaption>${esc(f.legenda)}</figcaption>` : ""}</figure>`).join("\n") + "\n    </div>"
  : "";

/* textos do blog em Markdown */
const postsMd = [];
const dirPosts = P("src", "content", "posts");
for (const f of existsSync(dirPosts) ? await readdir(dirPosts) : []) {
  if (extname(f) !== ".md" || f.startsWith("_")) continue;
  const { meta, corpo } = frontMatter(await readFile(join(dirPosts, f), "utf8"));
  if (!meta.titulo || !meta.data) { avisos.push(`posts/${f}: faltam titulo ou data no cabeçalho. Ignorado.`); continue; }
  postsMd.push({ slug: basename(f, ".md"), ...meta, html: md(corpo) });
}
postsMd.sort((a, b) => b.data.localeCompare(a.data));

/* ---------- JSON-LD ---------- */
const urlSite = cfg.url ? cfg.url.replace(/\/?$/, "/") : "";
const jsonld = `<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org", "@type": "Person", name: cfg.nome_completo, alternateName: cfg.nome_pessoa,
  jobTitle: "Professora de Língua Portuguesa", description: cfg.descricao, ...(urlSite && { url: urlSite }),
  address: { "@type": "PostalAddress", addressLocality: "Parelhas", addressRegion: "RN", addressCountry: "BR" },
  alumniOf: "Universidade Federal do Rio Grande do Norte (PROFLETRAS)",
  sameAs: [cfg.instagram_url],
  award: ["Vencedora nacional, Documentário, 7ª Olimpíada de Língua Portuguesa (2021)", "Vencedora nacional, Crônica, 8ª edição da Olimpíada de Língua Portuguesa (2026)"]
})}</script>`;

/* ---------- limpar dist e copiar ativos ---------- */
await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, "assets"), { recursive: true });
await cp(P("assets", "fonts"), join(DIST, "assets", "fonts"), { recursive: true });
await cp(P("assets", "brand"), join(DIST, "assets", "brand"), { recursive: true });
if (existsSync(P("assets", "img"))) await cp(P("assets", "img"), join(DIST, "assets", "img"), { recursive: true });
if (existsSync(P("public"))) await cp(P("public"), DIST, { recursive: true });
await writeFile(join(DIST, "assets", "brand", "marca-linha-clara.svg"), marcaLinha.replace(/color="#[0-9A-Fa-f]{6}"/, 'color="#EDF1EF"'));
for (const [de, para] of [["favicon.svg", "favicon.svg"], ["favicon-32.png", "favicon-32.png"], ["apple-touch-icon.png", "apple-touch-icon.png"]]) {
  if (existsSync(P("assets", "brand", de))) await cp(P("assets", "brand", de), join(DIST, para));
  else avisos.push(`assets/brand/${de} não existe (veja docs/IDENTIDADE.md, seção Ícones).`);
}
await writeFile(join(DIST, ".nojekyll"), "");

/* CSS e JS */
const css = (await Promise.all(["tokens", "base", "paginas"].map((n) => readFile(P("src", "css", n + ".css"), "utf8")))).join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n").replace(/\s*([{};,>])\s*/g, "$1").replace(/;}/g, "}");
await mkdir(join(DIST, "css"), { recursive: true }); await mkdir(join(DIST, "js"), { recursive: true });
await writeFile(join(DIST, "css", "site.css"), css);
let jsHash = "";
for (const f of ["site.js", "palco.js"]) { const c = await readFile(P("src", "js", f), "utf8"); jsHash += c; await cp(P("src", "js", f), join(DIST, "js", f)); }
const versao = createHash("sha1").update(css + jsHash).digest("hex").slice(0, 8);

/* ---------- páginas ---------- */
const layout = await readFile(P("src", "templates", "layout.html"), "utf8");
const palcoTpl = await readFile(P("src", "templates", "palco.html"), "utf8");
const ano = new Date().getFullYear();
const anoTxt = cfg.ano_inicio && cfg.ano_inicio < ano ? `${cfg.ano_inicio} a ${ano}` : String(ano);

const base = { ...cfg, versao, ano: anoTxt };
const imagemOg = existsSync(P("assets", "brand", "og.png")) ? "og.png" : "";

async function pagina({ saida, profund, meta, corpo, extra = {} }) {
  const raiz = meta.raiz ?? raizDe(profund);
  const vars = {
    ...base, raiz,
    reconhecimentos_dummy: "",
    lista_reconhecimentos: htmlReconhecimentos, lista_destaques: htmlDestaques, bloco_posts: blocoPosts, bloco_galeria: blocoGaleria,
    lista_textos: textos.map(itemTexto).join("\n"), lista_textos_home: textos.map(itemTexto).join("\n"),
    lista_posts_blog: postsMd.length ? `<div class="secao"><h2>Textos do blog</h2><ul class="blog">${postsMd.map((p) => `<li><a href="${raiz}textos/${esc(p.slug)}/">${esc(p.titulo)}</a> <span class="meta">${esc(dataBR(p.data))}</span></li>`).join("")}</ul></div>` : "",
    botao_whatsapp: zapOk ? `      <a class="botao botao--linha" href="${zapUrl}" rel="noopener">${iconeZap}WhatsApp</a>` : "",
    rodape_whatsapp: zapOk ? `<li><a href="${zapUrl}" rel="noopener">WhatsApp</a></li>` : "",
    retrato: existsSync(P("assets", "img", "juliana.jpg")) ? `    <figure class="moldura"><img src="${raiz}assets/img/juliana.jpg" alt="Juliana Nóbrega" width="800" height="1000" loading="lazy"></figure>` : "",
    marca_inline: marcaInline("lt-t"), marca_inline_rodape: marcaInline("lt-r"),
    ...extra
  };
  const titulo = render(meta.titulo || cfg.nome_marca, vars);
  vars.titulo_pagina = meta.titulo && !/^Leiturinsta/.test(titulo) ? `${titulo} · ${cfg.nome_marca}` : titulo;
  vars.descricao_pagina = render(meta.descricao || cfg.descricao, vars);
  vars.atual_sobre = meta.id === "sobre" ? ' aria-current="page"' : ""; vars.atual_textos = meta.id === "textos" ? ' aria-current="page"' : "";
  const urlPag = urlSite ? urlSite + saida.replace(/index\.html$/, "").replace(/404\.html$/, "") : "";
  vars.meta_canonico = urlSite && !/404/.test(saida) ? `<link rel="canonical" href="${esc(urlPag)}">\n<meta property="og:url" content="${esc(urlPag)}">` : "";
  vars.meta_imagem = urlSite && imagemOg ? `<meta property="og:image" content="${esc(urlSite + "assets/brand/" + imagemOg)}">\n<meta name="twitter:image" content="${esc(urlSite + "assets/brand/" + imagemOg)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Logo do Leiturinsta: rolo de filme, lápis e livro aberto">` : "";
  vars.jsonld = meta.id === "inicio" ? jsonld : "";
  vars.palco = meta.palco ? render(palcoTpl, vars) : "";
  vars.script_palco = meta.palco ? `<script src="${raiz}js/palco.js?v=${versao}" defer></script>` : "";
  vars.conteudo = render(corpo, vars);
  const html = render(layout, vars).replace(/\n{3,}/g, "\n\n");
  const destino = join(DIST, saida);
  await mkdir(dirname(destino), { recursive: true });
  await writeFile(destino, html);
}

for (const arq of await readdir(P("src", "pages"))) {
  const { meta, corpo } = frontMatter(await readFile(P("src", "pages", arq), "utf8"));
  const nome = basename(arq, ".html");
  meta.id = nome === "index" ? "inicio" : nome;
  meta.palco = meta.palco === "sim";
  if (nome === "404") { meta.raiz = cfg.base_404 ?? "/"; await pagina({ saida: "404.html", profund: 0, meta, corpo }); }
  else if (nome === "index") await pagina({ saida: "index.html", profund: 0, meta, corpo });
  else await pagina({ saida: `${nome}/index.html`, profund: 1, meta, corpo });
}
for (const p of postsMd) {
  const corpo = `<div class="envelope pagina"><article class="artigo"><h1>${esc(p.titulo)}</h1><p class="meta">${esc(dataBR(p.data))}${p.etiqueta ? ", " + esc(p.etiqueta) : ""}</p><div class="texto">${p.html}</div><div class="botoes"><a class="botao botao--linha" href="../">Todos os textos</a></div></article></div>`;
  await pagina({ saida: `textos/${p.slug}/index.html`, profund: 2, meta: { titulo: esc(p.titulo).replace(/&quot;/g, '"'), descricao: p.resumo || cfg.descricao, id: "textos" }, corpo });
}

/* sitemap, robots, CNAME */
const rotas = ["", "sobre/", "textos/", ...postsMd.map((p) => `textos/${p.slug}/`)];
if (urlSite) {
  await writeFile(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rotas.map((r) => `  <url><loc>${urlSite}${r}</loc></url>`).join("\n")}\n</urlset>\n`);
  await writeFile(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${urlSite}sitemap.xml\n`);
} else await writeFile(join(DIST, "robots.txt"), "User-agent: *\nAllow: /\n");
if (cfg.dominio) await writeFile(join(DIST, "CNAME"), cfg.dominio + "\n");

console.log(`Site gerado em dist/ (${rotas.length} páginas, ${posts.length} posts do Instagram, ${postsMd.length} textos).`);
for (const a of avisos) console.warn("AVISO:", a);
