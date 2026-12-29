# Estante gótica

Estante gótica com arco, frontão vazado e duas torres, em sarrafeado de currupixá e cedro rosa: 1019 mm de largura, 2200 mm de altura e 472 mm de fundura.

Página: https://projetos-oficina.vercel.app/estante-gotica/

A página tem:

- vista explodida em 3D, feita com o próprio modelo dividido peça por peça;
- desenho do conjunto, com vistas, cortes, cotas, balões e legenda;
- peça isolada com cotas e ficha de cada peça;
- entalhes e perfis, com a foto tirada do modelo, o desenho técnico, o mapa de relevo e os moldes em tamanho real (PDF em A4);
- plano de corte, ferragens, montagem passo a passo e verificações;
- orçamento com preços de loja pesquisados em 29/12/2026.

| Arquivo | O que é |
| --- | --- |
| `index.html` | a página |
| `data.js` | medidas, peças, cortes, ferragens e passos de montagem |
| `viewer.js`, `viewer.css` | o visualizador 3D |
| `divisas.js`, `layout.js` | as divisas entre as peças e o lugar de cada uma na vista explodida |
| `app.js` | fichas, entalhes, plano de corte, verificações e orçamento |
| `carve.js`, `img/` | fotos, desenhos técnicos, mapas de relevo e moldes |
| `moldes.html`, `moldes.js`, `moldes.pdf` | os moldes, para imprimir em A4 a 100% |
| `prices.js` | pesquisa de preços |
| `glb/estante-01.bin` a `glb/estante-08.bin` | o modelo 3D original, em 8 partes; a página junta todas e confere se é o arquivo original |
| `glb/faces.bin` | a divisão do modelo em peças |
