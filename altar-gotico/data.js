/* Dados do projeto do altar: medidas, peças, ferragens, uniões desenhadas e montagem.
   Todas as medidas em milímetros. Chapa: sarrafeado de currupixá 18 e 25 mm, compensado 6 mm.
   Maciço: cedro rosa aparelhado em 45 mm (de prancha 5 cm) e 22 mm (de tábua 2,5 cm). */
window.PROJ = (() => {
  const M = {
    W: 1909, H: 1716, D: 896,        // medidas gerais (tampo × altura do sacrário × fundo do tampo)
    Ht: 1100,                        // altura do tampo
    Wb: 1756, Hb: 948, Hf: 852, Db: 820, // caixa da mesa: largura, altura das laterais (rodapé até o tampo), altura do frontal, fundo
    free: 604                        // fundo livre do sacrário (portas fechadas) até a borda do tampo
  };

  const MAT = {
    SF18: { name: 'Sarrafeado de currupixá 18 mm', short: 'Sarrafeado 18', color: '#b86a3c', kind: 'chapa', T: 18, price: 'sarrafeado18', kg: 480 },
    SF25: { name: 'Sarrafeado de currupixá 25 mm', short: 'Sarrafeado 25', color: '#8f4f2a', kind: 'chapa', T: 25, price: 'sarrafeado25', kg: 480 },
    C6:   { name: 'Compensado de currupixá 6 mm', short: 'Currupixá 6', color: '#d9a25e', kind: 'chapa', T: 6, price: 'compensado6', kg: 600 },
    CE45: { name: 'Cedro rosa 45 mm (de prancha 5 cm)', short: 'Cedro 45', color: '#c2453f', kind: 'tabua', T: 45, raw: 50, price: 'cedro50', kg: 500 },
    CE22: { name: 'Cedro rosa 22 mm (de tábua 2,5 cm)', short: 'Cedro 22', color: '#e08a7c', kind: 'tabua', T: 22, raw: 25, price: 'cedro25', kg: 500 },
    F:    { name: 'Ferragem', short: 'Ferragem', color: '#55616b', kind: 'ferragem' },
    X:    { name: 'Tecido', short: 'Tecido', color: '#a3242f', kind: 'tecido' }
  };

  // n = número do balão; L = comprimento (sentido do veio), W = largura, T = espessura final
  // grp = grupo das fichas; step = passo de montagem; how = etiqueta "como fazer"
  // carve = peça entalhada (h = horas estimadas de entalhe à mão, por unidade)
  // mesh = peças da malha 3D que representam esta peça; cuts = cortes reais quando diferentes da peça
  const R = 'Rodapé', ME = 'Mesa', FR = 'Frontal', TA = 'Tampo', RE = 'Retábulo', SA = 'Sacrário';
  const parts = [
    // ---------- rodapé ----------
    { n: 1, id: 'rodF', name: 'Rodapé da frente', grp: R, step: 3, mat: 'CE22', qty: 1, L: 1836, W: 126, T: 22, mesh: ['M_rodF'],
      cuts: [{ L: 1846, W: 130, qty: 1, label: '' }], how: 'Meia-esquadria nas pontas', note: 'Corte a 45° nas duas pontas para encontrar os rodapés laterais. A moldura de cima (peça 4) entra depois.' },
    { n: 2, id: 'rodLat', name: 'Rodapé lateral', grp: R, step: 3, mat: 'CE22', qty: 2, L: 862, W: 126, T: 22, mesh: ['M_rodL', 'M_rodR'],
      cuts: [{ L: 872, W: 130, qty: 2, label: '' }], how: 'Meia-esquadria na frente', note: 'Esquadria na ponta da frente; a ponta de trás encosta no rodapé de trás. Com 862 mm o rodapé termina junto com as costas da mesa, para o altar encostar na parede (no 3D ele passa 37 mm para trás).' },
    { n: 3, id: 'rodB', name: 'Rodapé de trás', grp: R, step: 3, mat: 'SF18', qty: 1, L: 1792, W: 126, T: 18, mesh: ['M_rodB'],
      how: 'Corte reto', note: 'Fica contra a parede, então pode ser de sarrafeado. Entra entre os dois rodapés laterais.' },
    { n: 4, id: 'moldRod', name: 'Moldura do rodapé', grp: R, step: 3, mat: 'CE22', qty: 3, L: 1880, W: 40, T: 22, mesh: [],
      cuts: [{ L: 1886, W: 40, qty: 1, label: 'moldura da frente (meia-esquadria)' }, { L: 890, W: 40, qty: 2, label: 'moldura lateral (meia-esquadria)' }],
      how: 'Perfil na tupia · meia-esquadria', note: 'Colada no alto do rodapé, avançando 22 mm. No 3D aparece junto com o rodapé.' },
    { n: 5, id: 'travRod', name: 'Travessa interna do rodapé', grp: R, step: 3, mat: 'SF18', qty: 3, L: 822, W: 100, T: 18, mesh: [],
      how: 'Parafusada por dentro', note: 'Uma em cada ponta e uma no meio, de frente a trás. Cada uma recebe 2 sapatas niveladoras (perto da frente e de trás) e apoia o fundo da mesa.' },

    // ---------- caixa da mesa ----------
    { n: 6, id: 'lateral', name: 'Lateral da mesa', grp: ME, step: 5, mat: 'SF18', qty: 2, L: 948, W: 757, T: 18, mesh: ['M_sideL', 'M_sideR'],
      how: 'Veio na vertical · vai até o tampo', note: 'Sobe do rodapé até embaixo do tampo (948 mm), passando 96 mm acima do frontal: é ela que segura o tampo e a cornija. No 3D aparece só até o frontal (852). Fica atrás do montante externo; a borda de trás é coberta pelas costas (peça 7).' },
    { n: 7, id: 'costas', name: 'Costas da mesa', grp: ME, step: 5, mat: 'SF18', qty: 1, L: 1756, W: 948, T: 18, mesh: ['M_back'],
      how: 'Veio na horizontal', note: 'Fecha a caixa por trás e cobre as bordas das laterais. Encosta na parede. No 3D aparece com um relevo baixo, porque o modelo copiou o desenho da frente; no projeto ela é lisa.' },
    { n: 8, id: 'fundoMesa', name: 'Fundo da mesa', grp: ME, step: 5, mat: 'SF18', qty: 1, L: 1720, W: 757, T: 18, mesh: ['M_inner'],
      how: 'Minifix nas laterais', note: 'Entre as laterais, apoiado nas travessas do rodapé.' },
    { n: 9, id: 'divisoria', name: 'Divisória interna', grp: ME, step: 5, mat: 'SF18', qty: 2, L: 930, W: 757, T: 18, mesh: [],
      how: 'Atrás de cada montante central', note: 'Trava a caixa e apoia o tampo no meio do vão. Vai do fundo até o tampo (930 mm). Recorte 100 × 18 nos dois cantos de cima para passar as travessas internas.' },
    { n: 10, id: 'travInt', name: 'Travessa interna de cima', grp: ME, step: 5, mat: 'SF18', qty: 2, L: 1720, W: 100, T: 18, mesh: [],
      how: 'Minifix nas laterais', note: 'Uma atrás do frontal e outra encostada nas costas. O tampo é preso nelas e nas laterais.' },

    // ---------- frontal ----------
    { n: 11, id: 'montExt', name: 'Montante externo do frontal', grp: FR, step: 4, mat: 'CE45', qty: 2, L: 852, W: 116, T: 45, mesh: ['M_stL', 'M_stR'],
      cuts: [{ L: 870, W: 121, qty: 2, label: 'com sobra para o esquadro' }], how: 'Veio na vertical · canal 12 mm', note: 'Cobre a borda da frente da lateral. Canal de 12 × 12 mm no lado de dentro para a almofada e furos (fêmeas) para as espigas das travessas. Preso na lateral por 3 tacos (peça 41).' },
    { n: 12, id: 'travSupF', name: 'Travessa de cima do frontal', grp: FR, step: 4, mat: 'CE45', qty: 1, L: 1524, W: 82, T: 45, mesh: ['M_railT'],
      cuts: [{ L: 1584, W: 82, qty: 1, label: 'com espiga de 30 mm em cada ponta' }], how: 'Espiga de 30 mm nas pontas' },
    { n: 13, id: 'travInfF', name: 'Travessa de baixo, com rosáceas', grp: FR, step: 4, mat: 'CE45', qty: 1, L: 1524, W: 160, T: 45, mesh: ['M_railB'],
      cuts: [{ L: 1584, W: 160, qty: 1, label: 'com espiga de 30 mm em cada ponta' }], how: 'Entalhe: 5 rosáceas a compasso', carve: { h: 12 },
      note: 'As cinco rosáceas (quadrifólios pontudos em círculos) ficam no centro, embaixo da almofada do meio. Entalhe antes de montar o quadro.' },
    { n: 14, id: 'montCent', name: 'Montante central', grp: FR, step: 4, mat: 'CE45', qty: 2, L: 610, W: 95, T: 45, mesh: ['M_stCL', 'M_stCR'],
      cuts: [{ L: 670, W: 95, qty: 2, label: 'com espiga de 30 mm em cada ponta' }], how: 'Espiga nas pontas · canal dos 2 lados' },
    { n: 15, id: 'almLat', name: 'Almofada lateral (janela de duas lancetas)', grp: FR, step: 4, mat: 'CE45', qty: 2, L: 630, W: 382, T: 45, mesh: ['M_panL', 'M_panR'],
      cuts: [{ L: 640, W: 135, qty: 6, label: 'régua (colar 3 = 382 de largura)' }], how: 'Réguas coladas · entalhe', carve: { h: 24 },
      note: 'Cole 3 réguas de 135 mm com o veio alternado e aparelhe para 630 × 382 × 45. Entalhe a janela de duas lancetas a compasso (arco mestre, lancetas trilobadas e óculo com quadrifólio). A borda leva rebaixo para entrar solta no canal, com 2 mm de folga de cada lado: madeira maciça trabalha, não cole a almofada no quadro.' },
    { n: 16, id: 'almCent', name: 'Almofada central (quadrifólio com cruz)', grp: FR, step: 4, mat: 'CE45', qty: 1, L: 630, W: 630, T: 45, mesh: ['M_panC'],
      cuts: [{ L: 640, W: 215, qty: 3, label: 'régua (colar 3 = 630 de largura)' }], how: 'Réguas coladas · entalhe', carve: { h: 36 },
      note: 'Quadrada (630 × 630, 610 à vista) para o quadrifólio sair a compasso, redondo e não oval. Cole 3 réguas de 215 mm com o veio alternado. É a peça mais difícil: deixe para o fim, quando já tiver a mão nas outras. Solta no canal, como as laterais.' },

    // ---------- tampo ----------
    { n: 17, id: 'tampo', name: 'Tampo', grp: TA, step: 6, mat: 'SF25', qty: 1, L: 1829, W: 856, T: 25, mesh: ['M_tampo'],
      how: 'Recebe o encabeçamento de cedro', note: 'Veio no comprimento. Com o encabeçamento fica 1909 × 896, com a face a 1100 mm do chão. Apoia nas laterais, divisórias, travessas internas e na faixa da cornija. Se não achar sarrafeado de 25 mm, encomende ou use 18 mm: aí o encabeçamento desce 20 mm em vez de 13.' },
    { n: 18, id: 'encab', name: 'Encabeçamento do tampo', grp: TA, step: 6, mat: 'CE45', qty: 3, L: 1909, W: 40, T: 38, mesh: [],
      cuts: [{ L: 1916, W: 45, qty: 1, label: 'encabeçamento da frente (meia-esquadria)' }, { L: 905, W: 45, qty: 2, label: 'encabeçamento lateral (meia-esquadria)' }],
      how: 'Meia-esquadria · aba de 13 mm', note: 'Aparelhe para 40 × 38: cobre a borda do tampo de 25 mm e desce 13 mm, dando os 38 mm de borda que aparecem no 3D. Aparece junto com o tampo.' },
    { n: 19, id: 'cornF', name: 'Cornija da frente', grp: TA, step: 6, mat: 'CE45', qty: 1, L: 1868, W: 88, T: 45, mesh: ['M_cornF'],
      cuts: [{ L: 1876, W: 90, qty: 1, label: 'cornija da frente (meia-esquadria)' }], how: 'Perfil na tupia · meia-esquadria',
      note: 'Parafusada por trás, através da faixa da cornija (peça 39), e por cima no tampo. Avança 49 mm sobre o frontal. Faça um rebaixo de 13 × 21 mm na quina de cima e de trás para a aba do encabeçamento do tampo. Se ficar fresta contra a faixa, aplaine a cornija.' },
    { n: 20, id: 'cornLat', name: 'Cornija lateral', grp: TA, step: 6, mat: 'CE45', qty: 2, L: 870, W: 88, T: 45, mesh: ['M_cornL', 'M_cornR'],
      cuts: [{ L: 880, W: 90, qty: 2, label: 'cornija lateral (meia-esquadria na frente)' }], how: 'Perfil na tupia · meia-esquadria',
      note: 'Parafusada por dentro, através da lateral da mesa, com o calço de 12 mm (peça 40) no meio. Rebaixo de 13 × 21 mm em cima, como na da frente.' },
    { n: 21, id: 'cornB', name: 'Fechamento de trás da cornija', grp: TA, step: 6, mat: 'SF18', qty: 1, L: 1778, W: 88, T: 18, mesh: ['M_cornB'],
      how: 'Corte reto', note: 'Contra a parede, entre as duas cornijas laterais: só fecha o quadro da cornija.' },

    // ---------- retábulo ----------
    { n: 22, id: 'alaBase', name: 'Base da ala', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 510, W: 88, T: 45, mesh: ['WL_base', 'WR_base'], cuts: [{ L: 520, W: 93, qty: 2, label: '' }], how: 'Perfil na tupia' },
    { n: 23, id: 'alaFriso', name: 'Friso de quadrifólios', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 510, W: 133, T: 45, mesh: ['WL_frz', 'WR_frz'],
      cuts: [{ L: 520, W: 138, qty: 2, label: '' }], how: 'Entalhe: fileira de quadrifólios', carve: { h: 16 }, note: 'Bom para começar a entalhar: o desenho se repete e ensina a mão.' },
    { n: 24, id: 'alaMold', name: 'Moldura do meio da ala', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 510, W: 67, T: 45, mesh: ['WL_mid', 'WR_mid'], cuts: [{ L: 520, W: 72, qty: 2, label: '' }], how: 'Perfil na tupia' },
    { n: 25, id: 'alaArc', name: 'Arcada ogival', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 510, W: 219, T: 45, mesh: ['WL_arc', 'WR_arc'],
      cuts: [{ L: 520, W: 224, qty: 2, label: '' }], how: 'Entalhe: arcos com colunetas', carve: { h: 20 } },
    { n: 26, id: 'alaCorn', name: 'Cornija da ala', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 602, W: 79, T: 45, mesh: ['WL_corn', 'WR_corn'],
      cuts: [{ L: 610, W: 80, qty: 2, label: 'cornija da frente (meia-esquadria na ponta de fora)' }, { L: 140, W: 80, qty: 2, label: 'retorno lateral' }], how: 'Perfil na tupia' },
    { n: 27, id: 'alaPil', name: 'Pilastra da ala, com painel ogival', grp: RE, step: 7, mat: 'CE45', qty: 2, L: 507, W: 79, T: 45, mesh: ['WL_pil', 'WR_pil'],
      cuts: [{ L: 517, W: 84, qty: 2, label: '' }], how: 'Entalhe: painel ogival trilobado', carve: { h: 5 }, note: 'Na ponta de fora de cada ala, na frente. O lado de fora da caixa da ala é coberto pelo retorno de cedro (peça 42).' },
    { n: 28, id: 'alaLat', name: 'Lateral da caixa da ala', grp: RE, step: 7, mat: 'SF18', qty: 4, L: 507, W: 69, T: 18, mesh: [],
      how: 'Minifix', note: 'Duas por ala: na ponta de fora e junto do sacrário. As peças de cedro da frente são parafusadas por dentro nesta caixa.' },
    { n: 29, id: 'alaPT', name: 'Piso e teto da caixa da ala', grp: RE, step: 7, mat: 'SF18', qty: 4, L: 474, W: 69, T: 18, mesh: [], how: 'Minifix' },
    { n: 30, id: 'alaCostas', name: 'Costas da ala', grp: RE, step: 7, mat: 'C6', qty: 2, L: 510, W: 507, T: 6, mesh: ['WL_back', 'WR_back'],
      how: 'Pregada atrás', note: 'Contra a parede.' },

    // ---------- sacrário ----------
    { n: 31, id: 'sacLat', name: 'Lateral do sacrário', grp: SA, step: 8, mat: 'SF18', qty: 2, L: 474, W: 239, T: 18, mesh: ['S_sideL', 'S_sideR'],
      how: 'Veio na vertical', note: 'A parte da frente aparece entre a ala e o montante do sacrário: lixe bem a face.' },
    { n: 32, id: 'sacCostas', name: 'Costas do sacrário', grp: SA, step: 8, mat: 'SF18', qty: 1, L: 535, W: 474, T: 18, mesh: ['S_back'],
      how: 'Inteira, sem emenda', note: 'O sacrário precisa ser sólido e fechado: costas de sarrafeado inteiras, coladas e parafusadas. No 3D aparece com relevo copiado da frente; no projeto é lisa.' },
    { n: 33, id: 'sacPT', name: 'Piso e teto do sacrário', grp: SA, step: 8, mat: 'SF18', qty: 2, L: 535, W: 221, T: 18, mesh: ['S_inner'], how: 'Minifix nas laterais' },
    { n: 34, id: 'sacMont', name: 'Montante do sacrário', grp: SA, step: 8, mat: 'CE45', qty: 2, L: 474, W: 135, T: 45, mesh: ['S_pilL', 'S_pilR'],
      cuts: [{ L: 484, W: 140, qty: 2, label: '' }], how: 'Rebaixo para as portas', note: 'Com 135 mm ele cobre a borda da lateral (18 mm) e fecha a frente até o vão das portas, que fica com 301 mm: sem frestas para dentro. Colado e parafusado na borda da frente da lateral. Rebaixo de 10 mm onde a porta fecha. No 3D aparece mais estreito (90 mm).' },
    { n: 35, id: 'sacPorta', name: 'Porta do sacrário (entalhada)', grp: SA, step: 8, mat: 'CE45', qty: 2, L: 469, W: 148, T: 32, mesh: ['S_doorL', 'S_doorR'],
      cuts: [{ L: 480, W: 155, qty: 2, label: 'aparelhar para 32 mm' }], how: 'Entalhe · dobradiça de latão', carve: { h: 12 },
      note: 'Folga de 2 mm em volta. Porta maciça, sem vazado: o sacrário não pode ser transparente; o desenho a compasso vai só até 8 mm de fundo e sobram 24 mm. A porta da esquerda trava por dentro com um fecho de embutir; a da direita leva a fechadura. No 3D as portas aparecem abertas.' },
    { n: 36, id: 'sacBase', name: 'Base do sacrário', grp: SA, step: 8, mat: 'CE45', qty: 1, L: 571, W: 284, T: 32, mesh: ['S_base'],
      cuts: [{ L: 580, W: 145, qty: 2, label: 'régua (colar 2 = 290 de largura), aparelhar para 32' }], how: 'Réguas coladas · perfil na tupia' },
    { n: 37, id: 'sacCorn', name: 'Cornija do sacrário', grp: SA, step: 8, mat: 'CE45', qty: 1, L: 571, W: 105, T: 45, mesh: ['S_corn'],
      cuts: [{ L: 610, W: 105, qty: 1, label: 'frente (meia-esquadria)' }, { L: 340, W: 105, qty: 2, label: 'retorno lateral' }, { L: 600, W: 165, qty: 2, label: 'chapéu de cima (colar 2 = 330)' }],
      how: 'Perfil na tupia · meia-esquadria', note: 'Moldura em três lados com um chapéu de cedro por cima. Parafusada no teto do sacrário por dentro.' },
    { n: 38, id: 'conopeu', name: 'Cortina interna do sacrário', grp: SA, step: 8, mat: 'X', qty: 1, mesh: ['S_conopeu'], hw: true,
      how: 'Comprar pronto', note: 'A cortina vermelha que o modelo mostra por dentro das portas: tecido encomendado a uma costureira ou loja de artigos religiosos, num varão de latão. O conopeu propriamente dito é o véu que cobre o sacrário por fora: se a paróquia usar, deixe um gancho no alto da cornija.' },

    // ---------- peças acrescentadas na revisão (não existem na malha) ----------
    { n: 39, id: 'faixaCorn', name: 'Faixa da cornija', grp: TA, step: 5, mat: 'CE45', qty: 1, L: 1756, W: 96, T: 45, mesh: [],
      cuts: [{ L: 1766, W: 100, qty: 1, label: '' }], how: 'Em cima do frontal, mesmo plano',
      note: 'Fecha a frente da caixa entre o alto do frontal (979 mm) e o tampo (1075 mm), no mesmo plano do frontal e com a mesma largura (1756). Presa nas laterais por 2 tacos (peça 41) e no tampo por baixo. A cornija da frente é parafusada nela. Fica escondida atrás da cornija: pode usar cedro de segunda.' },
    { n: 40, id: 'calcoCorn', name: 'Calço da cornija lateral', grp: TA, step: 6, mat: 'C6', qty: 4, L: 860, W: 80, T: 6, mesh: [],
      how: '2 por lado, colados', note: 'Duas tiras de 6 mm coladas uma na outra (12 mm) entre a lateral da mesa e a cornija lateral: no modelo a cornija fica 12 mm para fora da lateral.' },
    { n: 41, id: 'tacoFr', name: 'Taco de fixação do frontal', grp: FR, step: 5, mat: 'CE45', qty: 8, L: 120, W: 40, T: 40, mesh: [],
      cuts: [{ L: 120, W: 45, qty: 8, label: 'sobra de cedro, aparelhar 40 × 40' }], how: 'Colado e parafusado no canto',
      note: 'Três por lado no canto de dentro entre a lateral e o montante externo, e mais um por lado para a faixa da cornija. Parafuse o taco na lateral e, pelo taco, no verso do montante: assim nenhum parafuso aparece por fora.' },
    { n: 42, id: 'retPil', name: 'Retorno lateral da ala', grp: RE, step: 7, mat: 'CE22', qty: 2, L: 507, W: 120, T: 22, mesh: [],
      cuts: [{ L: 517, W: 125, qty: 2, label: '' }], how: 'Cobre o lado de fora da ala',
      note: 'Tábua de cedro no lado de fora de cada ala, atrás da pilastra, para não aparecer o sarrafeado da caixa (a ala tem 120 mm de fundo e a pilastra só 45).' }
  ];
  parts.forEach(p => { if (!p.cuts && !p.hw) p.cuts = [{ L: p.L, W: p.W, qty: p.qty, label: '' }]; });

  // Ferragens e consumíveis (id = id da pesquisa de preços)
  const hardware = [
    { id: 'minifix', name: 'Minifix 15 mm (tambor + haste)', qty: 50, unit: 'un', where: 'Caixa da mesa (22), caixas das alas (16), caixa do sacrário (12)' },
    { id: 'cavilha', name: 'Cavilha 8 × 30 mm', qty: 60, unit: 'un', where: 'Cantos do rodapé e da cornija, posição dos módulos, molduras' },
    { id: 'parafuso40', name: 'Parafuso 4,0 × 40 mm', qty: 110, unit: 'un', where: 'Tacos do frontal e da faixa (32), cornijas na faixa e nas laterais (20), rodapé (12), frentes das alas (24), sacrário (16), sobra (2)' },
    { id: 'parafuso25', name: 'Parafuso 4,0 × 25 mm', qty: 60, unit: 'un', where: 'Molduras, pilastras, montantes do sacrário' },
    { id: 'parafuso16', name: 'Parafuso 3,5 × 16 mm', qty: 30, unit: 'un', where: 'Dobradiças (16), fechadura e fecho (8), varão da cortina (4)' },
    { id: 'uniaoModulo', name: 'Parafuso de união M6 com porca (módulos)', qty: 16, unit: 'un', where: 'Mesa no rodapé (4), tampo na mesa (4), sacrário no tampo (2), alas no tampo (2), alas no sacrário (4)' },
    { id: 'nivelador', name: 'Sapata niveladora', qty: 6, unit: 'un', where: '2 em cada travessa interna do rodapé (perto da frente e de trás)' },
    { id: 'dobradicaSacrario', name: 'Dobradiça de latão (porta do sacrário)', qty: 4, unit: 'un', where: '2 por porta' },
    { id: 'fechaduraSacrario', name: 'Fechadura com chave (sacrário)', qty: 1, unit: 'un', where: 'Porta da direita' },
    { id: 'fecho', name: 'Fecho de embutir latonado (≈ 120 mm)', qty: 1, unit: 'un', where: 'Porta da esquerda, por dentro, travando em cima' },
    { id: 'varao', name: 'Varão de latão Ø 10 mm com 2 suportes', qty: 1, unit: 'un', where: 'Cortina interna do sacrário' },
    { id: 'bucha', name: 'Bucha 8 mm com parafuso 5 × 50', qty: 6, unit: 'un', where: 'Sacrário (2) e mesa (4) presos na parede' },
    { id: 'cola', name: 'Cola PVA para madeira 1 kg', qty: 2, unit: 'un', where: 'Réguas das almofadas, espigas, molduras, cornijas' },
    { id: 'seladora', name: 'Seladora para madeira 900 ml', qty: 2, unit: 'un', where: '1 demão em tudo que fica à vista (≈ 9 m²)' },
    { id: 'vernizFosco', name: 'Verniz fosco para madeira 900 ml', qty: 3, unit: 'un', where: '2 demãos' },
    { id: 'lixa', name: 'Lixa para madeira (grãos 120, 220 e 320)', qty: 30, unit: 'folha', where: 'Preparação, entre demãos e nos entalhes' }
  ];

  // Ferragens desenhadas ampliadas na prancha (código, nome, detalhe, id da lista acima)
  const hwd = [['F1', 'Minifix 15 mm', 'tambor Ø15 + haste', 'minifix'], ['F2', 'Cavilha', 'Ø8 × 30 mm', 'cavilha'], ['F3', 'Parafuso 4,0 × 40', 'Ø4 × 40 mm', 'parafuso40'],
    ['F4', 'Parafuso de união', 'M6 + porca tambor', 'uniaoModulo'], ['F5', 'Dobradiça de latão', 'porta do sacrário', 'dobradicaSacrario'],
    ['F6', 'Fechadura com chave', 'porta do sacrário', 'fechaduraSacrario'], ['F7', 'Sapata niveladora', 'sob o rodapé', 'nivelador']];

  // Uniões desenhadas no 3D. at = posição na caixa da peça A (fração de largura, altura e fundo); ax = sentido de entrada
  const J = [];
  const j = (t, a, at, ax, b, n, d) => J.push({ t, a, at, ax, b, n, d });
  // sapatas niveladoras
  for (const [a, f] of [['M_rodL', 0.1], ['M_rodL', 0.9], ['M_rodR', 0.1], ['M_rodR', 0.9]]) j('F7', a, [0.5, 0, f], [0, -1, 0], null, null, [0, 0, 0]);
  j('F7', 'M_rodF', [0.5, 0, 0.5], [0, -1, 0], null, null, [0, 0, -110]);
  j('F7', 'M_rodB', [0.5, 0, 0.5], [0, -1, 0], null, null, [0, 0, 110]);
  // parafusos de união entre módulos
  for (const f of [0.25, 0.75]) { j('F4', 'M_sideL', [0.5, 0, f], [0, -1, 0], 'M_rodL'); j('F4', 'M_sideR', [0.5, 0, f], [0, -1, 0], 'M_rodR'); }
  for (const f of [0.14, 0.7]) { j('F4', 'M_tampo', [0.047, 0, f], [0, -1, 0], 'M_sideL'); j('F4', 'M_tampo', [0.953, 0, f], [0, -1, 0], 'M_sideR'); }
  for (const f of [0.25, 0.75]) j('F4', 'S_base', [f, 0, 0.5], [0, -1, 0], 'M_tampo');
  j('F4', 'WL_base', [0.5, 0, 0.5], [0, -1, 0], 'M_tampo'); j('F4', 'WR_base', [0.5, 0, 0.5], [0, -1, 0], 'M_tampo');
  j('F4', 'S_sideL', [0, 0.3, 0.5], [-1, 0, 0], 'WL_frz'); j('F4', 'S_sideL', [0, 0.75, 0.5], [-1, 0, 0], 'WL_arc');
  j('F4', 'S_sideR', [1, 0.3, 0.5], [1, 0, 0], 'WR_frz'); j('F4', 'S_sideR', [1, 0.75, 0.5], [1, 0, 0], 'WR_arc');
  // minifix
  for (const f of [0.2, 0.8]) { j('F1', 'M_back', [0.01, f, 0.5], [-1, 0, 0], 'M_sideL', [0, 0, -1]); j('F1', 'M_back', [0.99, f, 0.5], [1, 0, 0], 'M_sideR', [0, 0, -1]); }
  for (const f of [0.3, 0.7]) { j('F1', 'M_sideL', [0.9, 0.02, f], [1, 0, 0], 'M_inner', [0, 1, 0]); j('F1', 'M_sideR', [0.1, 0.02, f], [-1, 0, 0], 'M_inner', [0, 1, 0]); }
  for (const f of [0.25, 0.75]) { j('F1', 'S_back', [0.03, f, 0.5], [-1, 0, 0], 'S_sideL', [0, 0, -1]); j('F1', 'S_back', [0.97, f, 0.5], [1, 0, 0], 'S_sideR', [0, 0, -1]); }
  // parafusos 4,0 × 40
  for (const f of [0.2, 0.5, 0.8]) { j('F3', 'M_stL', [0.6, f, 0], [0, 0, 1], 'M_sideL'); j('F3', 'M_stR', [0.4, f, 0], [0, 0, 1], 'M_sideR'); }
  for (const f of [0.25, 0.75]) j('F3', 'M_cornF', [f, 1, 0.5], [0, 1, 0], 'M_tampo');
  for (const f of [0.3, 0.7]) { j('F3', 'M_cornL', [0.5, 1, f], [0, 1, 0], 'M_tampo'); j('F3', 'M_cornR', [0.5, 1, f], [0, 1, 0], 'M_tampo'); }
  for (const s of ['WL_', 'WR_']) for (const f of [0.25, 0.75]) { j('F3', s + 'arc', [f, 0.5, 0], [0, 0, 1], s + 'back'); j('F3', s + 'frz', [f, 0.5, 0], [0, 0, 1], s + 'back'); }
  // cavilhas nos cantos em meia-esquadria
  for (const f of [0.35, 0.7]) { j('F2', 'M_rodF', [0.012, f, 0.5], [0, 0, -1], 'M_rodL'); j('F2', 'M_rodF', [0.988, f, 0.5], [0, 0, -1], 'M_rodR'); }
  j('F2', 'M_cornF', [0.015, 0.5, 0.5], [0, 0, -1], 'M_cornL'); j('F2', 'M_cornF', [0.985, 0.5, 0.5], [0, 0, -1], 'M_cornR');
  // dobradiças e fechadura do sacrário
  for (const f of [0.18, 0.82]) { j('F5', 'S_pilL', [1, f, 1], [0, 0, 1], 'S_doorL', [1, 0, 0]); j('F5', 'S_pilR', [0, f, 1], [0, 0, 1], 'S_doorR', [-1, 0, 0]); }
  j('F6', 'S_doorR', [0.5, 0.5, 0.5], [1, 0, 0], 'S_pilR', [0, 0, 1]);

  // Ordem de montagem: show = peças da malha que já aparecem; hi = destacadas neste passo.
  // Os dois primeiros passos são de preparação: mostram só as peças do passo.
  const W2 = ids => ['WL_', 'WR_'].flatMap(s => ids.map(i => s + i));
  const rod = ['M_rodF', 'M_rodB', 'M_rodL', 'M_rodR'];
  const frontal = ['M_stL', 'M_stR', 'M_railT', 'M_railB', 'M_stCL', 'M_stCR', 'M_panL', 'M_panC', 'M_panR'];
  const caixa = ['M_sideL', 'M_sideR', 'M_inner', 'M_back'];
  const tampo = ['M_tampo', 'M_cornF', 'M_cornB', 'M_cornL', 'M_cornR'];
  const alas = W2(['base', 'frz', 'mid', 'arc', 'pil', 'corn', 'back']);
  const sac = ['S_base', 'S_sideL', 'S_sideR', 'S_back', 'S_inner', 'S_pilL', 'S_pilR', 'S_corn', 'S_doorL', 'S_doorR', 'S_conopeu'];
  const carved = ['M_panL', 'M_panC', 'M_panR', 'M_railB', ...W2(['frz', 'arc', 'pil']), 'S_doorL', 'S_doorR'];
  const steps = [
    { t: 'Réguas coladas', prep: true, hi: ['M_panL', 'M_panC', 'M_panR', 'S_base'], parts: [15, 16, 36, 37],
      d: 'As almofadas são largas demais para uma tábua só. Cole as réguas de cedro alternando o desenho dos anéis visto no topo (um arco para cima, o seguinte para baixo), em grampos, e deixe 24 h. Aparelhe as almofadas para 45 mm. Faça o mesmo com a base do sacrário (36, aparelhar para 32 mm) e o chapéu da cornija do sacrário (37).' },
    { t: 'Entalhes', prep: true, hi: carved, parts: [13, 15, 16, 23, 25, 27, 35],
      d: 'Risque cada desenho na madeira com o compasso, pelos centros e raios da folha de traçado (seção Entalhes), e confira com o molde impresso em tamanho real. Entalhe por níveis: primeiro rebaixe o fundo (o tom mais escuro do molde), depois os níveis do meio, por último as pontas dos lóbulos e o lixamento. Ordem sugerida: frisos e arcadas, pilastras, portas, almofadas laterais e por último a almofada central.' },
    { t: 'Rodapé', hi: rod,
      d: 'Corte os rodapés de cedro (1 e 2) em meia-esquadria na frente e una com 2 cavilhas e cola em cada canto. Feche atrás com o rodapé de sarrafeado (3) e parafuse as 3 travessas internas (5). Cole a moldura (4) no alto. Instale as 6 sapatas niveladoras, 2 em cada travessa. O rodapé termina junto com as costas: nada passa para trás.' },
    { t: 'Quadro do frontal', hi: frontal,
      d: 'Faça os canais de 12 × 12 mm nos montantes e travessas. Monte o quadro a seco com as almofadas no lugar e confira o esquadro pelas diagonais. Cole só as espigas: as almofadas ficam soltas no canal, com 2 mm de folga de cada lado. Grampeie e deixe secar 24 h.' },
    { t: 'Caixa da mesa', hi: caixa,
      d: 'Fure as laterais (6) para minifix. Monte a caixa sobre piso plano: laterais, fundo (8), divisórias (9), travessas de cima (10). Feche com as costas (7). Cole e parafuse 4 tacos (41) no canto de dentro de cada lateral, encoste o frontal e a faixa da cornija (39) em cima dele, e parafuse pelos tacos no verso dos montantes e da faixa. Esta caixa viaja desmontada: numere as peças.' },
    { t: 'Tampo e cornija', hi: tampo,
      d: 'Cole o encabeçamento (18) nas bordas do tampo, com meia-esquadria nos cantos da frente. Com a caixa da mesa montada, parafuse a cornija da frente (19) na faixa (39), as laterais (20) nas laterais da mesa com o calço de 12 mm (40) no meio, e feche atrás (21). Assente o tampo por cima: a aba do encabeçamento entra no rebaixo das cornijas. Prenda o tampo por baixo nas travessas e laterais.' },
    { t: 'Alas do retábulo', hi: alas,
      d: 'Monte a caixa de cada ala (28 e 29) com minifix. Parafuse por dentro, de baixo para cima: base (22), friso (23), moldura do meio (24) e arcada (25). Coloque a pilastra (27) na ponta de fora, o retorno de cedro (42) no lado de fora, a cornija (26) em cima e pregue as costas de 6 mm (30).' },
    { t: 'Sacrário', hi: sac,
      d: 'Monte a caixa (31, 32 e 33) com cola e minifix. Cole e parafuse os montantes (34) na frente, a base (36) embaixo e a cornija (37) em cima. Encaixe as portas (35) com 2 dobradiças de latão cada, a fechadura na porta da direita e o fecho de embutir por dentro da esquerda. Instale o varão e a cortina interna (38).' },
    { t: 'Acabamento', hi: [],
      d: 'Com os módulos desmontados: lixe com 120 e 220 (nos entalhes, lixa dobrada e escova). Uma demão de seladora, lixa 320 leve, duas demãos de verniz fosco. Nos entalhes, aplique com pincel e tire o excesso dos fundos para não empoçar.' },
    { t: 'Montagem no local', hi: [],
      d: 'Nivele o rodapé com as sapatas. Monte a caixa da mesa sobre ele (com a faixa e o frontal) e prenda com 4 parafusos de união. Parafuse as cornijas e assente o tampo, preso por baixo. Ponha o sacrário no meio, encostado na parede, e prenda no tampo (2 parafusos de união) e na parede (2 buchas). Encoste as alas e una ao tampo e ao sacrário. Prenda a mesa na parede com 4 buchas.' }
  ];
  let acc = [];
  steps.forEach(s => { if (s.prep) { s.show = s.hi.slice(); return; } acc = [...new Set([...acc, ...s.hi])]; s.show = acc.slice(); });
  steps[steps.length - 1].show = null; // tudo
  steps[steps.length - 2].show = null;

  return { M, MAT, parts, hardware, hwd, joints: J, steps };
})();
