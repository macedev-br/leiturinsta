#!/usr/bin/env node
/* Verificações automáticas do site gerado (rode depois de node build.mjs).
   Falha (código 1) se algo importante estiver errado. */
import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const RAIZ = dirname(fileURLToPath(import.meta.url)), DIST = join(RAIZ, "dist");
let erros = 0; const falha = (m) => { erros++; console.error("ERRO:", m); }; const ok = (m) => console.log("ok:", m);

async function htmls(d) { const r = []; for (const n of await readdir(d)) { const p = join(d, n); if ((await stat(p)).isDirectory()) r.push(...await htmls(p)); else if (n.endsWith(".html")) r.push(p); } return r; }
const emoji = /[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{27BF}\u{FE0F}\u{1F900}-\u{1F9FF}]/u;
const paginas = await htmls(DIST);
for (const f of paginas) {
  const h = await readFile(f, "utf8"), nome = f.replace(DIST, "");
  if (!/<html lang="pt-BR"/.test(h)) falha(`${nome}: falta lang="pt-BR"`);
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) falha(`${nome}: deve ter exatamente um h1`);
  if (!/<title>[^<]+<\/title>/.test(h)) falha(`${nome}: sem title`);
  if (/\{\{|\}\}/.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) falha(`${nome}: sobrou marcador {{ }} sem preencher`);
  if (emoji.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) falha(`${nome}: contém emoji`);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) falha(`${nome}: img sem alt`);
  for (const m of h.matchAll(/<a\b[^>]*href="(https?:)[^"]*"[^>]*>/g)) if (!/rel="noopener/.test(m[0])) falha(`${nome}: link externo sem rel=noopener: ${m[0].slice(0, 80)}`);
  for (const m of h.matchAll(/(?:href|src)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
    const u = m[1]; if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)) continue;
    let alvo = u.startsWith("/") ? join(DIST, u) : resolve(dirname(f), u);
    if (/404\.html$/.test(f) && u.startsWith("/")) continue;
    if (existsSync(alvo) && (await stat(alvo)).isDirectory()) alvo = join(alvo, "index.html");
    if (!existsSync(alvo)) falha(`${nome}: link quebrado ${u}`);
  }
}
ok(`${paginas.length} páginas HTML checadas (lang, h1, title, alt, rel, links locais, emoji)`);

/* contraste WCAG dos pares principais (texto normal precisa de 4,5; texto grande e componentes, 3) */
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pares = [["branco no marinho", "#FFFFFF", "#07154A", 4.5], ["amarelo no marinho", "#FFC70A", "#07154A", 4.5], ["branco no azul", "#FFFFFF", "#1740DE", 4.5], ["amarelo no azul (título)", "#FFC70A", "#1740DE", 3],
  ["marinho no amarelo", "#07154A", "#FFC70A", 4.5], ["marinho no papel", "#07154A", "#F4EFE4", 4.5], ["azul no papel", "#1740DE", "#F4EFE4", 4.5], ["dica do campo", "#5A648C", "#FFFFFF", 4.5]];
for (const [n, a, b, min] of pares) { const r = razao(a, b); (r >= min ? ok : falha)(`contraste ${n}: ${r.toFixed(2)} (mínimo ${min})`); }

/* arquivos essenciais */
for (const f of ["favicon.svg", "favicon-32.png", "apple-touch-icon.png", "css/site.css", "js/palco.js", "js/site.js", "404.html", "robots.txt", "assets/fonts/anton.woff2", "assets/fonts/montserrat.woff2", "assets/fonts/caveat-brush.woff2", "assets/brand/marca.svg"])
  existsSync(join(DIST, f)) ? null : falha(`falta dist/${f}`);
ok("arquivos essenciais presentes");
/* peso total */
let total = 0; async function soma(d) { for (const n of await readdir(d)) { const p = join(d, n), s = await stat(p); s.isDirectory() ? await soma(p) : (total += s.size); } } await soma(DIST);
console.log(`peso de dist/: ${(total / 1024).toFixed(0)} KB`);
if (erros) { console.error(`\n${erros} problema(s).`); process.exit(1); } else console.log("\nTudo certo.");
