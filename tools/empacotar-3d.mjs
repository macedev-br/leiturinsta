/* Empacota src/3d/palco.js (com o Three.js) em src/js/palco.js.
   Só é preciso rodar se você mudar o 3D:  npm install  e depois  npm run 3d
   O arquivo pronto vai para o Git, então publicar o site não precisa instalar nada. */
import { build } from "esbuild";
await build({
  entryPoints: ["src/3d/palco.js"], outfile: "src/js/palco.js", bundle: true, minify: true, format: "iife", target: "es2020", legalComments: "none",
  banner: { js: "/* Gerado por npm run 3d a partir de src/3d/palco.js. Inclui three.js r170, licença MIT, (c) 2010-2024 three.js authors. */" }
});
console.log("src/js/palco.js pronto");
