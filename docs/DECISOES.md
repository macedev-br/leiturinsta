# Decisões

- **Three.js:** a versão 1 usava WebGL direto. A versão 2 precisa de metal, sombras e uma maquete, então vale os cerca de 145 KB comprimidos. O pacote pronto (`src/js/palco.js`) vai para o Git, e o GitHub não precisa instalar nada.
- **O 3D segue o HTML:** cada seção tem uma caixa `[data-ancora]`; o objeto copia posição e tamanho dela. Para mudar o lugar de um objeto, mude o CSS da caixa.
- **Só desenha quando algo muda.** Nada gira sozinho, por isso não há botão de pausar.
- **Sem WebGL,** o site mostra a logo e as ilustrações. **Com menos movimento** pedido no aparelho, os objetos trocam sem transição.
- **Um minuto de crônica** roda inteiro no aparelho. Nada é enviado nem guardado.
- **Sem fotos de estudantes** até haver autorização escrita dos responsáveis.
