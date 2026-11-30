#!/usr/bin/env node
/* Servidor local para ver o site: node servir.mjs  ->  http://localhost:8080 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "dist");
const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff": "font/woff", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
const porta = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let f = join(RAIZ, p);
  try { if ((await stat(f)).isDirectory()) f = join(f, "index.html"); } catch {}
  try { const d = await readFile(f); res.writeHead(200, { "content-type": tipos[extname(f)] || "application/octet-stream" }); res.end(d); }
  catch { try { const d = await readFile(join(RAIZ, "404.html")); res.writeHead(404, { "content-type": tipos[".html"] }); res.end(d); } catch { res.writeHead(404); res.end("404"); } }
}).listen(porta, () => console.log(`Site em http://localhost:${porta}  (Ctrl+C para parar)`));
