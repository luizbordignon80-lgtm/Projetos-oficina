# Projetos-oficina

Projetos de execução de móveis feitos a partir de modelos 3D.

## altar-gotico

Altar gótico com retábulo e sacrário, em sarrafeado de currupixá e cedro rosa: tampo de 1950 × 902 mm a 1100 mm do chão, 1640 mm no alto do sacrário, com 600 mm livres na frente do sacrário para o corporal.

A página (`altar-gotico/index.html`) tem:

- vista explodida em 3D, feita com o próprio modelo dividido peça por peça, com balões, eixos e ferragens ampliadas;
- peça isolada com cotas e corte A-A, e ficha de cada peça com cortes, veio e "como fazer";
- os entalhes (almofadas, losango, frisos, mísulas, arcadas e portas do sacrário) com o bloco de cedro, a profundidade, o mapa de relevo para a CNC e moldes A4 em tamanho real;
- plano de corte das chapas e das tábuas de cedro, ferragens, montagem passo a passo e verificações (materiais, liturgia e transporte);
- orçamento com preços de loja pesquisados em 21/12/2026.

| Arquivo | O que é |
| --- | --- |
| `index.html` | a página |
| `data.js` | medidas, peças, cortes, ferragens e passos de montagem |
| `viewer.js`, `viewer.css` | o visualizador 3D |
| `app.js` | fichas, entalhes, plano de corte, verificações e orçamento |
| `carve.js`, `img/` | imagens dos entalhes: frente, mapa de relevo e molde |
| `moldes.html`, `moldes.js` | página só dos moldes, para imprimir em A4 a 100% |
| `prices.js` | pesquisa de preços |
| `glb/altar-1.bin`, `glb/altar-2.bin` | o modelo 3D original (38,5 MB), em 2 partes; a página junta as duas e confere se é o arquivo original |
| `prompt-altar-gotico.md` | o pedido usado para fazer o projeto e as decisões tomadas |

### Como abrir

A página precisa ser servida por um servidor; aberta direto do arquivo, o navegador bloqueia o modelo 3D. Use uma destas formas:

- **GitHub Pages:** em Settings → Pages, escolha a branch `main` e abra `.../altar-gotico/`.
- **No computador:** dentro da pasta `altar-gotico`, rode o comando abaixo e abra http://localhost:8000.

```bash
python3 -m http.server 8000
```
