# Projetos-oficina

Projetos de execução de móveis feitos a partir de modelos 3D.

## altar-gotico

Altar gótico com retábulo e sacrário, em sarrafeado de currupixá e cedro rosa: 1909 × 1716 × 896 mm, com o tampo a 1100 mm.

A página (`altar-gotico/index.html`) tem:

- vista explodida em 3D com balões e ferragens;
- ficha com o desenho de cada peça e a lista de cortes;
- os 7 entalhes góticos traçados a compasso, pelas construções do livro "A Geometria do Gótico". Cada entalhe vem com tabela de raios, passo a passo, moldes A4 em tamanho real e mapa de relevo para CNC;
- plano de corte, montagem passo a passo e orçamento.

| Arquivo | O que é |
| --- | --- |
| `index.html` | a página |
| `data.js` | medidas, peças, ferragens e passos de montagem |
| `gothic.js` | os desenhos dos entalhes (círculos, arcos e retas com centros e raios exatos) |
| `viewer.js`, `viewer.css` | o visualizador 3D |
| `app.js` | fichas, moldes, plano de corte e orçamento |
| `prices.js` | pesquisa de preços |
| `altar.glb` | modelo 3D (52 MB) |
| `prompt-altar-gotico.md` | o pedido usado para fazer o projeto |

### Como abrir

A página precisa ser servida por um servidor; aberta direto do arquivo, o navegador bloqueia o modelo 3D. Use uma destas formas:

- **GitHub Pages:** em Settings → Pages, escolha a branch `main` e abra `.../altar-gotico/`.
- **No computador:** dentro da pasta `altar-gotico`, rode o comando abaixo e abra http://localhost:8000.

```bash
python3 -m http.server 8000
```
