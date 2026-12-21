/* Dados do projeto do altar gótico: medidas, peças, ferragens, entalhes e montagem.
   Todas as medidas em milímetros. x = largura (+ direita), y = altura (do chão), z = profundidade (+ frente).
   Corpo e alas em sarrafeado de currupixá 15 e 18 mm; tudo o que é entalhado, moldurado ou borda à vista em cedro rosa. */
window.PROJ = (() => {
  const M = {
    W: 1950, D: 902, H: 1640, hTampo: 1100,    // tampo 1950 × 902, altura do tampo 1100, altura total 1640
    corporal: 600,                              // da borda da frente do tampo até a base do sacrário
    bodyW: 1786, bodyD: 817, bodyH: 815,        // corpo (sem tampo nem rodapé)
    open: [352, 363],                           // boca do sacrário (largura × altura), medida na malha
    door: [179, 359, 35]                        // cada folha da porta (largura × altura × espessura)
  };

  // kind: chapa ou tabua. Cedro: tábua bruta; a espessura final sai aplainada (sobra para o desengrosso).
  const MAT = {
    S18: { name: 'Sarrafeado de currupixá 18 mm', short: 'Sarraf. 18', color: '#b86a3c', kind: 'chapa', T: 18, dens: 480 },
    S15: { name: 'Sarrafeado de currupixá 15 mm', short: 'Sarraf. 15', color: '#d39a5c', kind: 'chapa', T: 15, dens: 480 },
    C25: { name: 'Cedro rosa, tábua de 2,5 cm', short: 'Cedro 2,5', color: '#8c3b2a', kind: 'tabua', T: 20, rough: 25, dens: 530 },
    C50: { name: 'Cedro rosa, tábua de 5 cm', short: 'Cedro 5', color: '#5e2a1c', kind: 'tabua', T: 44, rough: 50, dens: 530 },
    F: { name: 'Ferragem', short: 'Ferragem', color: '#55616b', kind: 'ferragem' }
  };

  // Cada peça: n = número do balão; L = comprimento (sentido do veio), W = largura, T = espessura (medidas finais).
  // mesh = pedaços da malha 3D desta peça. cuts = o que cortar (medida final; a sobra de aplainar o cedro é somada no plano de corte).
  // grain = sentido do veio. grp = filtro das fichas. step = passo da montagem.
  const c = (qty, L, W, T, mat, label) => ({ qty, L, W, T, mat, label });
  const parts = [
    // ---------- MÓDULO 1 · RODAPÉ ----------
    { n: 1, id: 'rodFr', name: 'Rodapé da frente', grp: 'Mesa', mat: 'C50', qty: 1, L: 1866, W: 148, T: 40, mesh: ['rodFr'],
      cuts: [c(1, 1866, 148, 40, 'C50')], grain: 'Na horizontal, ao longo do rodapé.', how: 'Meia-esquadria · cavete na tupia',
      note: 'Meia-esquadria de 45° nas duas pontas. O cavete do alto (23 mm) sai na tupia. Fica 29 mm à frente do quadro do frontal.' },
    { n: 2, id: 'rodLat', name: 'Rodapé lateral', grp: 'Mesa', mat: 'C50', qty: 2, L: 846, W: 148, T: 40, mesh: ['rodLat_E', 'rodLat_D'],
      cuts: [c(2, 846, 148, 40, 'C50')], grain: 'Na horizontal, da frente para trás.', how: 'Meia-esquadria só na frente',
      note: 'Meia-esquadria na frente, reto atrás (vai até a parede). Colado e parafusado por dentro na travessa interna.' },
    { n: 3, id: 'rodTrav', name: 'Travessa interna do rodapé', grp: 'Mesa', mat: 'S18', qty: 4, L: 791, W: 148, T: 18, mesh: [],
      cuts: [c(4, 791, 148, 18, 'S18')], grain: 'Veio da capa no comprimento.', how: 'Corte reto',
      note: 'Duas ficam embaixo das laterais da mesa e duas embaixo das divisórias internas (x = ±346), para o peso do tampo e do retábulo descer reto até o chão. Vão da parte de trás do rodapé da frente até as costas.' },

    // ---------- MÓDULO 2 · CORPO DA MESA (desmontável, montado no local) ----------
    { n: 4, id: 'costas', name: 'Costas da mesa', grp: 'Mesa', mat: 'S15', qty: 1, L: 1750, W: 1082, T: 15, mesh: ['costas'],
      cuts: [c(1, 1750, 1082, 15, 'S15')], grain: 'Veio da capa em qualquer sentido: fica contra a parede.', how: 'Lisa, encaixa entre as laterais',
      note: 'Uma chapa só, do chão até embaixo do tampo, lisa (sem quadro nem relevo). Entra entre as laterais e é parafusada por trás no piso, nas divisórias, na travessa de trás e nas travessas do rodapé. É a última peça a entrar no local. As bordas ficam encostadas na parede, escondidas.' },
    { n: 5, id: 'latM', name: 'Lateral da mesa', grp: 'Mesa', mat: 'S18', qty: 2, L: 815, W: 785, T: 18, mesh: ['latM_E', 'latM_D'],
      cuts: [c(2, 815, 785, 18, 'S18')], grain: 'Veio da capa na vertical.', how: 'Furação de minifix',
      note: 'De 148 a 963 mm do chão, sobre a travessa interna do rodapé. A borda da frente fica escondida atrás do montante do frontal; a de trás encosta na parede; a de cima fica sob a saia do tampo.' },
    { n: 6, id: 'pisoM', name: 'Piso da mesa', grp: 'Mesa', mat: 'S18', qty: 1, L: 1750, W: 770, T: 18, mesh: [],
      cuts: [c(1, 1750, 770, 18, 'S18')], grain: 'Veio da capa no comprimento.', how: 'Minifix nas laterais',
      note: 'Entre as laterais, apoiado nas 4 travessas do rodapé.' },
    { n: 7, id: 'divM', name: 'Divisória interna da mesa', grp: 'Mesa', mat: 'S18', qty: 2, L: 779, W: 770, T: 18, mesh: [],
      cuts: [c(2, 779, 770, 18, 'S18')], grain: 'Veio da capa na vertical.', how: 'Minifix no piso e nas travessas',
      note: 'Atrás dos montantes internos do frontal (x = ±346), em cima das travessas do rodapé que ficam embaixo delas. Seguram o tampo no meio do vão e o peso do retábulo.' },
    { n: 8, id: 'travM', name: 'Travessa de amarração da mesa', sh: 'Travessa de amarração',  grp: 'Mesa', mat: 'S18', qty: 2, L: 1750, W: 100, T: 18, mesh: [],
      cuts: [c(2, 1750, 100, 18, 'S18')], grain: 'Veio da capa no comprimento.', how: 'Minifix nas laterais',
      note: 'Deitadas no alto, uma na frente (atrás do quadro) e uma atrás. Recebem as cantoneiras do tampo.' },
    { n: 9, id: 'mExt', name: 'Montante externo do frontal', grp: 'Frontal', mat: 'C50', qty: 2, L: 815, W: 130, T: 32, mesh: ['mExt_E', 'mExt_D'],
      cuts: [c(2, 815, 130, 32, 'C50')], grain: 'Na vertical.', how: 'Canal 10 × 12 · cavilhas',
      note: 'Corre a altura toda do quadro. Canal de 10 × 12 mm na borda de dentro para a almofada. A borda de fora cobre a borda da lateral de sarrafeado.' },
    { n: 10, id: 'tSup', name: 'Travessa superior do frontal', grp: 'Frontal', mat: 'C50', qty: 1, L: 1526, W: 112, T: 32, mesh: ['tSup'],
      cuts: [c(1, 1526, 112, 32, 'C50')], grain: 'Na horizontal.', how: 'Canal 10 × 12 · cavilhas',
      note: 'Entre os montantes externos: 1786 − 2 × 130 = 1526 de ombro a ombro. 2 cavilhas 8 × 40 em cada ponta.' },
    { n: 11, id: 'tInf', name: 'Travessa inferior do frontal', grp: 'Frontal', mat: 'C50', qty: 1, L: 1526, W: 131, T: 32, mesh: ['tInf'],
      cuts: [c(1, 1526, 131, 32, 'C50')], grain: 'Na horizontal.', how: 'Canal 10 × 12 · recebe o losango',
      note: 'Entre os montantes externos. O losango (15) é colado na frente dela, no meio.' },
    { n: 12, id: 'mInt', name: 'Montante interno do frontal', grp: 'Frontal', mat: 'C50', qty: 2, L: 572, W: 131, T: 32, mesh: ['mInt_E', 'mInt_D'],
      cuts: [c(2, 572, 131, 32, 'C50')], grain: 'Na vertical.', how: 'Canal dos dois lados · cavilhas',
      note: 'Entre as travessas. Canal de 10 × 12 mm nas duas bordas (almofada lateral de um lado, central do outro).' },
    { n: 13, id: 'almL', name: 'Almofada lateral com arco ogival duplo', sh: 'Almofada lateral (arco duplo)',  grp: 'Frontal', mat: 'C50', qty: 2, L: 594, W: 369, T: 44, mesh: ['almL_E', 'almL_D'], carved: 'almL',
      cuts: [c(6, 594, 123, 44, 'C50', '3 réguas por almofada, coladas com veio alternado')], grain: 'Na vertical. Solta no canal: não leva cola.', how: 'Entalhe · solta no canal',
      note: 'Colada de 3 réguas de 123 mm com os anéis do veio alternados, depois entalhada. A borda vira uma lingueta de 10 mm que entra no canal do quadro sem cola, com 3 mm de folga de cada lado na largura para a madeira trabalhar. A almofada (44) é mais grossa que o quadro (32): o alto do entalhe fica 8 mm atrás da face do quadro, como no modelo, e as costas da almofada saem 20 mm atrás do quadro, para dentro do corpo.' },
    { n: 14, id: 'almC', name: 'Almofada central com quadrifólio e cruz', sh: 'Almofada central (quadrifólio)',  grp: 'Frontal', mat: 'C50', qty: 1, L: 594, W: 580, T: 44, mesh: ['almC'], carved: 'almC',
      cuts: [c(4, 594, 145, 44, 'C50', '4 réguas coladas com veio alternado')], grain: 'Na vertical. Solta no canal: não leva cola.', how: 'Entalhe · solta no canal',
      note: 'Colada de 4 réguas de 145 mm com os anéis do veio alternados, depois entalhada. Lingueta de 10 mm em volta, solta no canal, com 3 mm de folga de cada lado na largura. O alto do entalhe fica 8 mm atrás da face do quadro e as costas saem 20 mm atrás dele, para dentro do corpo.' },
    { n: 15, id: 'losango', name: 'Losango com 3 rosáceas', grp: 'Frontal', mat: 'C25', qty: 1, L: 421, W: 119, T: 20, mesh: ['losango'], carved: 'losango',
      cuts: [c(1, 421, 119, 20, 'C25')], grain: 'Na horizontal, igual ao da travessa onde cola.', how: 'Entalhe · aplique colado',
      note: 'Aplique: entalhado à parte e colado na frente da travessa inferior. Como o veio é o mesmo da travessa, pode colar a peça inteira.' },

    // ---------- MÓDULO 3 · TAMPO COM CORNIJA ----------
    { n: 16, id: 'tampo', name: 'Tampo com encabeçamento de cedro', sh: 'Tampo com encabeçamento',  grp: 'Mesa', mat: 'S18', qty: 1, L: 1950, W: 902, T: 18, mesh: ['tampo'],
      cuts: [c(1, 1910, 867, 18, 'S18', 'chapa do tampo'), c(1, 1950, 38, 20, 'C25', 'encabeçamento da frente (meia-esquadria)'),
        c(2, 902, 38, 20, 'C25', 'encabeçamento lateral (meia-esquadria na frente)'), c(1, 1910, 18, 15, 'C25', 'filete de trás')],
      grain: 'Chapa com o veio da capa da esquerda para a direita; encabeçamentos com veio no comprimento.', how: 'Encabeçamento em meia-esquadria',
      note: 'Chapa de 1910 × 867 com encabeçamento de cedro de 38 × 20 mm na frente e nos lados (desce 20 mm abaixo da chapa) e filete de 18 × 15 atrás. Fica com 1950 × 902 e a borda de 38 mm. Nenhuma borda de sarrafeado fica à vista.' },
    { n: 17, id: 'coroaFr', name: 'Coroa da cornija, frente', grp: 'Cornijas e molduras', mat: 'C50', qty: 1, L: 1926, W: 55, T: 44, mesh: ['coroaFr'],
      cuts: [c(1, 1926, 55, 44, 'C50'), c(2, 1854, 44, 18, 'S18', 'enchimento atrás da coroa, 2 camadas')], grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Perfil de coroa de 44 de altura por 55 de avanço. A coroa avança 70 mm da saia; atrás dela vai um enchimento de 2 camadas de sarrafeado (36 mm), colado e parafusado na saia, que segura a coroa por trás: sem ele a coroa só apoiaria 4 mm na moldura de baixo. No modelo a coroa tem 48 de altura: a tábua de 5 cm aplainada dá no máximo 44, então a coroa fica 4 mm mais baixa.' },
    { n: 18, id: 'coroaLat', name: 'Coroa da cornija, lateral', grp: 'Cornijas e molduras', mat: 'C50', qty: 2, L: 886, W: 55, T: 44, mesh: ['coroaLat_E', 'coroaLat_D'],
      cuts: [c(2, 886, 55, 44, 'C50'), c(4, 851, 44, 18, 'S18', 'enchimento atrás da coroa, 2 camadas')], grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Meia-esquadria na frente, reta atrás. Leva o mesmo enchimento de 36 mm atrás, como a da frente.' },
    { n: 19, id: 'corInfFr', name: 'Moldura de baixo da cornija, frente', sh: 'Moldura baixa da cornija, frente',  grp: 'Cornijas e molduras', mat: 'C50', qty: 1, L: 1862, W: 54, T: 38, mesh: ['corInfFr'],
      cuts: [c(1, 1862, 54, 38, 'C50')], grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Fica embaixo da coroa, de 963 a 1017 mm do chão. Colada na saia do tampo. Avança 38 mm: 1786 + 2 × 38 = 1862. No modelo a frente tem 1840 e o lado é mais fino (29 mm); aqui frente e lado têm os mesmos 38 mm para a meia-esquadria fechar.' },
    { n: 20, id: 'corInfLat', name: 'Moldura de baixo da cornija, lateral', sh: 'Moldura baixa da cornija, lado',  grp: 'Cornijas e molduras', mat: 'C50', qty: 2, L: 855, W: 54, T: 38, mesh: ['corInfLat_E', 'corInfLat_D'],
      cuts: [c(2, 855, 54, 38, 'C50')], grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Meia-esquadria na frente, reta atrás: 817 da saia + 38 do avanço = 855.' },
    { n: 21, id: 'sarCor', name: 'Sarrafo de fixação da cornija', grp: 'Mesa', mat: 'S18', qty: 3, L: 1786, W: 119, T: 18, mesh: [],
      cuts: [c(1, 1786, 119, 18, 'S18', 'frente'), c(2, 799, 119, 18, 'S18', 'laterais'), c(10, 80, 30, 30, 'C50', 'taco de fixação da saia')], grain: 'Veio da capa no comprimento.', how: 'Saia em U presa com tacos',
      note: 'Formam uma saia em U (frente e lados) embaixo da chapa do tampo. Ela é presa por 10 tacos de 30 × 30 × 80 (sobra de cedro) colados no canto de dentro, entre a saia e a chapa: cada taco leva 1 parafuso de 40 deitado para a saia e 1 em pé para o tampo, os dois por dentro, sem aparecer. As molduras da cornija são coladas nela. A saia apoia em cima das laterais da mesa.' },

    // ---------- MÓDULO 4 · RETÁBULO (alas e sacrário num fundo só) ----------
    { n: 22, id: 'fundoRet', name: 'Fundo do retábulo', grp: 'Retábulo', mat: 'S15', qty: 1, L: 1552, W: 540, T: 15, mesh: ['fundoRet'],
      cuts: [c(1, 1552, 540, 15, 'S15', 'chapa'), c(1, 1552, 15, 10, 'C25', 'filete da borda de cima'), c(2, 80, 30, 30, 'C50', 'taco atrás do fundo para a cantoneira da parede')], grain: 'Veio da capa na vertical: assim o fundo e as costas saem de uma chapa só.', how: 'Liso · filete de cedro em cima',
      note: 'Uma chapa só para as duas alas e o sacrário. A frente aparece dentro do nicho e atrás das arcadas. O retábulo tem 1724 mm de largura nas cornijas das alas: elas passam 86 mm de cada lado além do fundo e escondem as bordas dele com o retorno; a borda de cima leva filete de cedro. Com os 600 mm livres na frente do sacrário, o fundo fica 31 mm à frente da parede: esse vão fica atrás de tudo e não aparece. Para prender na parede, cole e parafuse 2 tacos de 30 × 30 atrás do fundo, no alto, enchendo o vão; a cantoneira de 3" tem uma aba na parede (com bucha) e a outra deitada em cima do taco.' },
    { n: 23, id: 'baseAla', name: 'Base da ala', grp: 'Cornijas e molduras', mat: 'C25', qty: 2, L: 559, W: 62, T: 20, mesh: ['baseAla_E', 'baseAla_D'],
      cuts: [c(2, 559, 62, 20, 'C25', 'frente'), c(2, 114, 62, 20, 'C25', 'retorno')], grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Moldura da base com retorno no lado de fora (meia-esquadria na quina).' },
    { n: 24, id: 'pisoAla', name: 'Piso da caixa da ala', grp: 'Retábulo', mat: 'S18', qty: 2, L: 475, W: 78, T: 18, mesh: [],
      cuts: [c(2, 475, 78, 18, 'S18')], grain: 'Veio da capa no comprimento.', how: 'Corte reto',
      note: 'Caixa que segura a prateleira e o friso. Vai da parede do sacrário até a lateral da caixa.' },
    { n: 25, id: 'latAla', name: 'Lateral da caixa da ala', grp: 'Retábulo', mat: 'S18', qty: 2, L: 196, W: 78, T: 18, mesh: [],
      cuts: [c(2, 196, 78, 18, 'S18')], grain: 'Veio da capa na vertical.', how: 'Corte reto',
      note: 'Fica escondida atrás do retorno do friso e da mísula.' },
    { n: 26, id: 'tetoAla', name: 'Teto da caixa da ala', grp: 'Retábulo', mat: 'S18', qty: 2, L: 475, W: 78, T: 18, mesh: [],
      cuts: [c(2, 475, 78, 18, 'S18')], grain: 'Veio da capa no comprimento.', how: 'Corte reto', note: 'Recebe a prateleira por cima.' },
    { n: 27, id: 'frisoAla', name: 'Friso rendilhado da ala', grp: 'Retábulo', mat: 'C50', qty: 2, L: 475, W: 134, T: 40, mesh: ['frisoAla_E', 'frisoAla_D'], carved: 'friso',
      cuts: [c(2, 475, 134, 40, 'C50', 'frente'), c(2, 94, 134, 40, 'C50', 'retorno do lado'), c(4, 120, 45, 20, 'C25', 'calço atrás do friso')],
      grain: 'Na horizontal.', how: 'Entalhe · retorno no lado',
      note: 'Frente entalhada de 475 mm (da parede do sacrário até a mísula) e retorno liso de 94 mm no lado de fora. Fica 45 mm à frente da caixa, colado em 2 calços.' },
    { n: 28, id: 'misula', name: 'Mísula', grp: 'Retábulo', mat: 'C50', qty: 2, L: 134, W: 104, T: 61, mesh: ['misula_E', 'misula_D'], carved: 'misula',
      cuts: [c(2, 134, 104, 44, 'C50', 'bloco'), c(2, 134, 104, 20, 'C25', 'lâmina colada no bloco')], grain: 'Na vertical.', how: 'Entalhe 3D · bloco colado',
      note: 'Bloco de 44 + 20 mm colado (dá 64, aplainado para 61), entalhado em volta. Colada na quina da caixa, segura a ponta da prateleira.' },
    { n: 29, id: 'pratAla', name: 'Prateleira da ala', grp: 'Retábulo', mat: 'C50', qty: 2, L: 570, W: 195, T: 44, mesh: ['pratAla_E', 'pratAla_D'],
      cuts: [c(4, 570, 98, 44, 'C50', '2 réguas por prateleira, coladas com veio alternado')], grain: 'Na horizontal.', how: 'Borda moldurada na tupia',
      note: 'Colada de 2 réguas de 98 mm com veio alternado. Borda da frente e do lado moldurada na tupia. No modelo a prateleira tem 62 de altura na borda; aqui fica com 44. Ela passa uns 80 mm para fora da borda do fundo, como as cornijas das alas.' },
    { n: 30, id: 'arcada', name: 'Arcada de arcos ogivais', grp: 'Retábulo', mat: 'C50', qty: 2, L: 533, W: 205, T: 40, mesh: ['arcada_E', 'arcada_D'], carved: 'arcada',
      cuts: [c(4, 533, 103, 40, 'C50', '2 réguas por arcada, coladas com veio alternado'), c(2, 60, 205, 40, 'C50', 'retorno do lado'), c(6, 150, 44, 20, 'C25', 'calço atrás da arcada')],
      grain: 'Na horizontal.', how: 'Entalhe · retorno no lado',
      note: 'Painel de 533 × 205 colado de 2 réguas e entalhado, em pé sobre a prateleira, preso no fundo por 3 calços. Retorno liso de 60 mm no lado de fora.' },
    { n: 31, id: 'corAla', name: 'Cornija da ala', grp: 'Cornijas e molduras', mat: 'C50', qty: 2, L: 565, W: 68, T: 44, mesh: ['corAla_E', 'corAla_D'],
      cuts: [c(2, 565, 68, 44, 'C50', 'moldura da frente'), c(2, 137, 68, 44, 'C50', 'moldura do retorno'), c(2, 565, 121, 20, 'C25', 'tampa de cima')],
      grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Moldura de 68 × 44 na frente e no lado, com tampa de 20 mm por cima: 88 mm de altura no total, de 1545 a 1633.' },
    { n: 32, id: 'pisoSac', name: 'Piso do sacrário', grp: 'Sacrário', mat: 'S18', qty: 1, L: 590, W: 266, T: 76, mesh: ['pisoSac'],
      cuts: [c(1, 550, 246, 18, 'S18', 'piso do nicho'), c(1, 590, 76, 20, 'C25', 'frente da base (meia-esquadria)'), c(2, 266, 76, 20, 'C25', 'lado da base (meia-esquadria)'), c(2, 246, 30, 20, 'C25', 'sarrafo de apoio do piso')],
      grain: 'Piso com veio na largura; base de cedro com veio na horizontal.', how: 'Base de cedro em volta · parafusado no tampo',
      note: 'Base de cedro de 76 mm de altura (frente e lados em meia-esquadria) com o piso de sarrafeado por dentro, rente em cima. É aqui que entram os 6 parafusos que prendem o sacrário no tampo, por baixo. As paredes somam 352 + 2 × 109 = 570 mm; a base tem 590 para sair 10 mm de cada lado, como no desenho de referência. No 3D a base aparece como no modelo, com 565, rente às paredes.' },
    { n: 33, id: 'latSac', name: 'Parede lateral do sacrário', grp: 'Sacrário', mat: 'S18', qty: 2, L: 381, W: 235, T: 109, mesh: ['latSac_E', 'latSac_D'],
      cuts: [c(4, 381, 215, 18, 'S18', 'chapa de dentro e de fora'), c(4, 381, 73, 18, 'S18', 'espaçador'), c(2, 381, 109, 20, 'C25', 'frente de cedro (batente da porta)')],
      grain: 'Veio na vertical.', how: 'Parede dupla · frente de cedro',
      note: 'Parede de 109 mm, como no modelo: duas chapas de 18 com espaçadores e a frente fechada com cedro de 20 mm. A dobradiça é parafusada nesse cedro.' },
    { n: 34, id: 'tetoSac', name: 'Teto do sacrário', grp: 'Sacrário', mat: 'S18', qty: 1, L: 352, W: 215, T: 18, mesh: ['tetoSac'],
      cuts: [c(1, 352, 215, 18, 'S18', 'teto'), c(1, 352, 18, 20, 'C25', 'frente de cedro')], grain: 'Veio da capa na largura.', how: 'Frente de cedro',
      note: 'Entre as chapas de dentro das paredes, a 1539 mm do chão. A borda da frente leva cedro; o ferrolho da folha esquerda trava aqui.' },
    { n: 35, id: 'porta', name: 'Porta do sacrário', grp: 'Sacrário', mat: 'C50', qty: 2, L: 359, W: 179, T: 35, mesh: ['porta_E', 'porta_D'], carved: 'porta',
      cuts: [c(4, 359, 90, 35, 'C50', '2 réguas por folha, coladas com veio alternado'), c(4, 150, 25, 12, 'C25', 'travessa de trás em rabo de andorinha'), c(2, 363, 10, 10, 'C25', 'batente dos lados'), c(2, 352, 10, 10, 'C25', 'batente de cima e de baixo')],
      grain: 'Na vertical.', how: 'Entalhe · embutida no vão',
      note: 'Medida real para fechar no vão de 352 × 363: duas folhas embutidas de 179 × 359 × 35, com 2 mm de folga em volta e 10 mm de sobreposição no meio: o meio-fio é um rebaixo de 10 × 17 na borda da folha direita, pela frente, que cobre a esquerda. Folha maciça entalhada de um lado só tende a empenar: atrás de cada folha vão 2 travessas de cedro de 25 × 12 corridas em rabo de andorinha (sem cola, para a madeira trabalhar), uma em cima e uma embaixo. No 3D a porta aparece como no modelo: aberta, deitada na frente da parede, com 169 × 456. Ela foi refeita na medida certa só aqui na ficha e no plano de corte.' },
    { n: 36, id: 'corSac', name: 'Cornija do sacrário', grp: 'Cornijas e molduras', mat: 'C50', qty: 1, L: 594, W: 63, T: 44, mesh: ['corSac'],
      cuts: [c(1, 594, 63, 44, 'C50', 'moldura da frente'), c(2, 285, 63, 44, 'C50', 'moldura do retorno'), c(2, 594, 143, 20, 'C25', 'tampa: 2 réguas com veio alternado')],
      grain: 'Na horizontal.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Moldura de 63 × 44 na frente e nos dois lados, com tampa de 20 mm de 2 réguas por cima: 83 mm de altura, de 1557 a 1640.' }
  ];

  // Ferragens e consumíveis. pack = como a loja vende; F = número da ferragem desenhada no 3D.
  const hardware = [
    { id: 'minifix15', F: 'F1', name: 'Minifix 15 mm (tambor + haste)', qty: 30, unit: 'un', where: 'Corpo desmontável: laterais com piso, divisórias e travessas; frontal preso nas laterais e divisórias.' },
    { id: 'cavilha8', F: 'F2', name: 'Cavilha 8 × 40 mm', qty: 50, unit: 'un', where: 'Junto de cada minifix (30) e nos encaixes do quadro do frontal (2 por encaixe, 16 + 4 de sobra).' },
    { id: 'parafuso40', F: 'F3', name: 'Parafuso 4,0 × 40 mm', qty: 150, unit: 'un', where: 'Costas (40), rodapé (16), caixas das alas (16), paredes do sacrário (24), alas e sacrário pelo fundo (16), tacos da saia do tampo (20), retábulo e sacrário no tampo por baixo (14), sobra (4).' },
    { id: 'parafuso25', F: 'F4', name: 'Parafuso 4,0 × 16 mm', qty: 50, unit: 'un', where: 'Cantoneiras do tampo (32) e cantoneiras da parede (8), sobra (10). Curto de propósito: a cantoneira tem uns 3 mm e a chapa 18 (15 no fundo do retábulo); um de 25 furaria a face de cima do tampo.' },
    { id: 'dobradicaLatao', F: 'F5', name: 'Dobradiça de latão 2" (50 mm)', qty: 4, unit: 'un', where: 'Portas do sacrário: 2 por folha, embutidas na frente de cedro das paredes.' },
    { id: 'fechaduraTambor', F: 'F6', name: 'Fechadura de tambor com 2 chaves', qty: 1, unit: 'un', where: 'Folha direita do sacrário, a meia altura, trancando na folha esquerda.' },
    { id: 'ferrolhoLatao', F: 'F7', name: 'Ferrolho de latão pequeno', qty: 1, unit: 'un', where: 'Folha esquerda do sacrário, por dentro, em cima: trava no teto.' },
    { id: 'cantoneira', F: 'F8', name: 'Cantoneira de aço em L', qty: 10, unit: 'un', where: 'Tampo nas travessas de amarração e nas laterais (8, por dentro) e retábulo na parede (2, atrás do fundo, sobre os tacos que enchem o vão de 31 mm).' },
    { id: 'bucha8', name: 'Bucha 8 com parafuso', qty: 4, unit: 'un', where: 'Cantoneiras do retábulo na parede.' },
    { id: 'colaPVA', name: 'Cola PVA para madeira', qty: 2, unit: 'kg', where: 'Réguas das almofadas, prateleiras e portas, encabeçamentos, molduras, aplique do losango, mísulas.' },
    { id: 'tingidor', name: 'Tingidor nogueira clara', qty: 2, unit: 'L', where: 'Todo o cedro e as faces à vista do sarrafeado (≈ 14 m²).' },
    { id: 'seladora', name: 'Seladora para madeira', qty: 3.6, unit: 'L', where: '2 demãos em tudo o que fica à vista.' },
    { id: 'vernizPU', name: 'Verniz PU fosco', qty: 3.6, unit: 'L', where: '2 demãos de acabamento.' },
    { id: 'thinner', name: 'Thinner', qty: 5, unit: 'L', where: 'Diluir seladora e verniz, limpar a pistola.' },
    { id: 'lixa', name: 'Lixa para madeira 225 × 275 (grãos 120, 180, 220, 320)', qty: 40, unit: 'folha', where: '10 de cada grão.' }
  ];

  // Passo a passo. show = pedaços da malha visíveis (null = todos); hi = pedaços que entram nesse passo.
  const MOD = {
    rod: ['rodFr', 'rodLat_E', 'rodLat_D'],
    corpo: ['latM_E', 'latM_D'],
    quadro: ['mExt_E', 'mExt_D', 'tSup', 'tInf', 'mInt_E', 'mInt_D'],
    almof: ['almL_E', 'almL_D', 'almC', 'losango'],
    tampo: ['tampo', 'coroaFr', 'coroaLat_E', 'coroaLat_D', 'corInfFr', 'corInfLat_E', 'corInfLat_D'],
    fundo: ['fundoRet', 'baseAla_E', 'baseAla_D'],
    friso: ['frisoAla_E', 'frisoAla_D', 'misula_E', 'misula_D', 'pratAla_E', 'pratAla_D'],
    arc: ['arcada_E', 'arcada_D', 'corAla_E', 'corAla_D'],
    sac: ['pisoSac', 'latSac_E', 'latSac_D', 'tetoSac'],
    sacTop: ['corSac', 'porta_E', 'porta_D'],
    costas: ['costas']
  };
  const cum = (...k) => k.flatMap(x => MOD[x]);
  const steps = [
    { t: 'Rodapé', where: 'oficina', d: 'Frente e laterais de cedro em meia-esquadria, coladas e parafusadas por dentro nas 3 travessas de sarrafeado. Confira o esquadro pela diagonal. Sai da oficina montado.', show: cum('rod'), hi: MOD.rod, parts: [1, 2, 3] },
    { t: 'Corpo da mesa, a seco', where: 'oficina', d: 'Fure os minifix e as cavilhas das laterais, piso, divisórias e travessas. Monte a seco para conferir e desmonte: no local ele é montado de novo sobre o rodapé.', show: cum('rod', 'corpo'), hi: MOD.corpo, parts: [5, 6, 7, 8] },
    { t: 'Quadro do frontal', where: 'oficina', d: 'Montantes e travessas de cedro com canal de 10 × 12 mm e 2 cavilhas por encaixe. Monte junto com as almofadas (passo seguinte): o quadro fecha em volta delas.', show: cum('rod', 'corpo', 'quadro'), hi: MOD.quadro, parts: [9, 10, 11, 12] },
    { t: 'Almofadas e losango', where: 'oficina', d: 'As almofadas entram soltas nos canais, sem cola, com 3 mm de folga de cada lado. Cole e aperte o quadro com grampos. Depois cole o losango na travessa de baixo.', show: cum('rod', 'corpo', 'quadro', 'almof'), hi: MOD.almof, parts: [13, 14, 15] },
    { t: 'Tampo com cornija', where: 'oficina', d: 'Encabeçamento de cedro na chapa do tampo. Cole a saia em U embaixo da chapa e prenda com os 10 tacos por dentro (parafusos de 40, um para a saia e um para o tampo). Parafuse o enchimento de 36 mm na saia e cole as molduras da cornija: primeiro a de baixo, depois a coroa. Sai da oficina como uma peça só.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo'), hi: MOD.tampo, parts: [16, 17, 18, 19, 20, 21] },
    { t: 'Fundo do retábulo e caixas das alas', where: 'oficina', d: 'Filete de cedro no alto do fundo. Monte as caixas das alas (piso, lateral, teto) e parafuse pelo fundo, por trás. Cole as bases.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo'), hi: MOD.fundo, parts: [22, 23, 24, 25, 26] },
    { t: 'Friso, mísulas e prateleiras', where: 'oficina', d: 'Cole os frisos nos calços à frente das caixas, as mísulas na quina e as prateleiras por cima.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso'), hi: MOD.friso, parts: [27, 28, 29] },
    { t: 'Arcadas e cornijas das alas', where: 'oficina', d: 'Arcadas em pé sobre as prateleiras, presas no fundo pelos calços. Cornijas por cima, parafusadas pelo fundo.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso', 'arc'), hi: MOD.arc, parts: [30, 31] },
    { t: 'Caixa do sacrário', where: 'oficina', d: 'Base de cedro com o piso, paredes duplas e teto. Tudo colado e parafusado; o fundo é o próprio fundo do retábulo, parafusado por trás a cada 100 mm.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso', 'arc', 'sac'), hi: MOD.sac, parts: [32, 33, 34] },
    { t: 'Cornija e portas do sacrário', where: 'oficina', d: 'Cornija por cima. Portas com 2 dobradiças de latão cada, fechadura de tambor na folha direita e ferrolho por dentro na esquerda. O retábulo sai da oficina inteiro.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso', 'arc', 'sac', 'sacTop'), hi: MOD.sacTop, parts: [35, 36] },
    { t: 'No local: módulos no lugar', where: 'local', d: 'Rodapé nivelado (calce se o piso for torto). Corpo montado em cima com minifix; frontal preso nas laterais e divisórias. Tampo com cornija por cima, com 8 cantoneiras por dentro. Retábulo em cima do tampo, parafusado por baixo (o sacrário leva 6 parafusos). Tudo pelo lado de trás, que ainda está aberto.', show: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso', 'arc', 'sac', 'sacTop'), hi: cum('rod', 'corpo', 'quadro', 'almof', 'tampo', 'fundo', 'friso', 'arc', 'sac', 'sacTop'), parts: [] },
    { t: 'No local: costas e parede', where: 'local', d: 'Costas entre as laterais, parafusadas por trás. Empurre o altar para a parede e prenda o retábulo com 2 cantoneiras atrás do fundo. Depois disso os parafusos do sacrário só são alcançados afastando o altar e tirando as costas.', show: null, hi: MOD.costas, parts: [4] }
  ];
  const STEP = {};
  steps.forEach((s, i) => s.parts.forEach(n => (STEP[n] = i + 1)));

  // Entalhes: medida tirada da malha (vista de frente), bloco de cedro e profundidade na CNC.
  // model = profundidade do relevo no modelo; cnc = profundidade a usar; blank = espessura do bloco.
  const carving = {
    almC: { n: 14, blank: [600, 586, 44], model: 34.7, cnc: 28, scale: 0.8, faithful: 'Desenho do quadrifólio, da cruz e dos cantos, e as proporções.', approx: 'O modelo tem 35 mm de relevo; numa almofada de 44 isso deixaria só 9 mm de fundo. Use 80% da profundidade (28 mm) e fique com 16 mm de fundo.' },
    almL: { n: 13, blank: [600, 375, 44], model: 36.1, cnc: 28, scale: 0.78, faithful: 'Os dois arcos ogivais, os pináculos e o rendilhado de cima.', approx: 'Relevo reduzido de 36 para 28 mm, pelo mesmo motivo da almofada central. A almofada esquerda é a direita espelhada.' },
    losango: { n: 15, blank: [430, 125, 20], model: 13.5, cnc: 12, scale: 0.9, faithful: 'O contorno do losango e as 3 rosáceas.', approx: 'Relevo de 12 mm num aplique de 20: fundo de 8 mm. As folhinhas finas das rosáceas precisam de fresa de 3 mm ou acabamento à mão.' },
    friso: { n: 27, blank: [484, 140, 40], model: 24.7, cnc: 24, scale: 1, faithful: 'Os círculos com flor de 4 pétalas, a moldura de cima e a de baixo.', approx: 'O modelo mostra 4 círculos e meio no trecho à vista; numa frente de 475 mm cabem 4 círculos inteiros se cada um tiver 108 mm. O friso esquerdo é o direito espelhado.' },
    misula: { n: 28, blank: [140, 110, 64], model: 50.3, cnc: 50, scale: 1, faithful: 'O perfil em S e as bolinhas das pontas, vistos de lado.', approx: 'É uma peça entalhada em volta: a CNC faz as duas faces e o acabamento das quinas é à mão. A malha nessa peça é grosseira; o molde de lado é o mais confiável.' },
    arcada: { n: 30, blank: [540, 212, 40], model: 24.2, cnc: 24, scale: 1, faithful: 'Os 5 arcos ogivais com colunas e os triângulos entre eles.', approx: 'No modelo os arcos têm 24 mm de fundo e não são vazados; dá para fazer igual, deixando 16 mm de fundo.' },
    porta: { n: 35, blank: [365, 185, 35], model: 29.7, cnc: 15, scale: 0.5, faithful: 'O desenho do painel: as lancetas com os arcos ogivais, a flor de cima e a de baixo, e a moldura em volta.', approx: 'A porta do modelo está aberta e é mais estreita e mais alta. Os moldes e o mapa já estão na medida real de 179 × 359: tirei 58 mm do trecho reto das lancetas e alarguei 15,5 mm cada montante liso; os arcos não foram deformados. O molde usa a metade esquerda espelhada, porque a direita da malha tem a dobradiça grudada. Relevo de 15 mm no máximo (metade do modelo), para ficar 20 mm de fundo e a porta continuar leve. O entalhe vai na face de fora; a porta esquerda é a direita espelhada.' }
  };

  // O que foi esticado na malha (só em trechos lisos) e quanto.
  const stretch = [
    ['Corpo, rodapé, tampo e cornija', '+223,7 mm na profundidade, numa faixa lisa das laterais (de 60 mm atrás a 140 mm à frente do centro)', 'Para dar os 600 mm livres para o corporal. Os entalhes do frontal só andam para a frente, sem deformar.'],
    ['Sacrário', '+50 mm na profundidade, na faixa lisa das paredes', 'Para o nicho ficar com ≈ 250 mm de fundo.'],
    ['Largura', '+2,4 mm de cada lado, na faixa lisa da lateral', 'Para o tampo dar 1950 mm exatos.'],
    ['Costas da mesa', 'Aplainadas: o quadro com 3 painéis do modelo virou chapa lisa', 'Você pediu as costas sem relevo e o mais simples possível.'],
    ['Fundo do retábulo', 'Aplainado atrás', 'Chapa lisa de 15 mm.']
  ];

  return { M, MAT, parts, hardware, steps, STEP, carving, stretch, MOD };
})();
