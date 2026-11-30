# Decisões de projeto

- **Sem biblioteca 3D.** O pacote three@0.187.0 não traz build minificado (~2 MB). O WebGL próprio pesa 26 KB (sem minificar) e faz exatamente o que a história pede.
- **Sem frameworks.** Node puro gera HTML estático; qualquer pessoa edita JSON e Markdown.
- **Sem emoji.** Só símbolos desenhados em SVG.
- **Instagram.** Sem token de desenvolvedor não há feed aberto; o site usa destaques e posts cadastrados em JSON. Alternativas futuras: widget de terceiros (conta paga) ou API oficial (precisa de app aprovado).
- **Fontes em WOFF** (e não WOFF2) porque o ambiente de criação não tinha o compressor brotli. Dá para converter depois com `woff2_compress`.
- **Acessibilidade.** Foco visível, link para pular conteúdo, tema claro/escuro (sistema ou botão), `prefers-reduced-motion`, botão para pausar o 3D, alternativa em SVG sem WebGL, contrastes verificados.
- **Privacidade.** Nenhuma foto de estudante. Sem cookies, sem rastreadores, sem fontes externas.
