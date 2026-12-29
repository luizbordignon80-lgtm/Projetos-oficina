/* Dados do projeto da estante gótica: medidas, peças, ferragens, entalhes e montagem.
   Todas as medidas em milímetros. x = largura (0 no meio, + direita), y = altura (do chão), d = distância da parede.
   Corpo, prateleiras e fundo em sarrafeado de currupixá 15 e 18; frente, molduras, quadros e bordas em cedro rosa. */
window.PROJ = (() => {
  const M = {
    W: 1019, D: 472, H: 2200,                   // de pé a pé, da parede à frente, do chão à ponta das torres
    soco: 114, corpo: 1863, frontao: 614,       // alturas dos módulos
    vao: 696, vaoAlt: 262, fundo: 315,          // vão livre entre as ripas, altura de cada vão, fundura da prateleira
    rodape: [110, 20]                           // o recuo de trás aceita rodapé de até 110 de altura por 20 de grossura (a confirmar)
  };

  // kind: chapa ou tabua. Cedro: tábua bruta; a espessura final sai aplainada (sobra para o desengrosso).
  const MAT = {
    S18: { name: 'Sarrafeado de currupixá 18 mm', short: 'Sarraf. 18', color: '#b86a3c', kind: 'chapa', T: 18, dens: 480 },
    S15: { name: 'Sarrafeado de currupixá 15 mm', short: 'Sarraf. 15', color: '#c78f3f', kind: 'chapa', T: 15, dens: 480 },
    C25: { name: 'Cedro rosa, tábua de 2,5 cm', short: 'Cedro 2,5', color: '#8a4a34', kind: 'tabua', T: 20, rough: 25, dens: 530 },
    C38: { name: 'Cedro rosa, tábua de 4 cm (38 mm)', short: 'Cedro 4', color: '#70392a', kind: 'tabua', T: 32, rough: 38, dens: 530 },
    C50: { name: 'Cedro rosa, tábua de 5 cm', short: 'Cedro 5', color: '#4f2318', kind: 'tabua', T: 44, rough: 50, dens: 530 },
    F: { name: 'Ferragem', short: 'Ferragem', color: '#55616b', kind: 'ferragem' }
  };

  const LR = b => [b + '_D', b + '_E'];
  const c = (qty, L, W, T, mat, label) => ({ qty, L, W, T, mat, label });
  // n = balão; L = comprimento (sentido do veio), W = largura, T = espessura (medida final); mesh = pedaços do modelo (o primeiro leva o balão);
  // cuts = o que cortar; u = parte aproveitada do bloco depois do perfil ou do entalhe (para o peso).
  const parts = [
    // ---------- SOCO ----------
    { n: 1, id: 'pe', name: 'Pé da frente', grp: 'Soco', mat: 'C50', qty: 2, L: 142, W: 114, T: 88, mesh: LR('peF'), u: .93, carved: 'soco',
      cuts: [c(4, 142, 114, 44, 'C50', '2 por pé, coladas face com face')], grain: 'Deitado, da esquerda para a direita.', how: 'Bloco de 2 tábuas · recorte na fita',
      note: 'Bloco de 88 colado de 2 tábuas de 44, com o veio das duas deitado. O recorte de baixo, do lado de dentro, sai na serra de fita pelo molde. Leva 2 cavilhas 8 × 40 para a frente do soco e 2 para a lateral: 20 em cada peça. Um direito e um esquerdo, espelhados.' },
    { n: 2, id: 'socoF', name: 'Frente do soco', grp: 'Soco', mat: 'C25', qty: 1, L: 735, W: 78, T: 20, mesh: ['socoF'], u: 1,
      cuts: [c(1, 735, 78, 20, 'C25')], grain: 'Deitado, no comprimento.', how: 'Reta · 2 cavilhas por ponta',
      note: 'Vai entre os dois pés: 1019 − 2 × 142 = 735. Fica de 36 a 114 do chão, 52 para trás da face do pé. As 2 cavilhas de cada ponta entram na lateral do pé.' },
    { n: 3, id: 'socoL', name: 'Lateral do soco, com o arco embaixo', sh: 'Lateral do soco', grp: 'Soco', mat: 'C50', qty: 2, L: 364, W: 114, T: 44, mesh: LR('socoL'), u: .8, carved: 'soco',
      cuts: [c(2, 364, 114, 44, 'C50')], grain: 'Deitado, da parede para a frente.', how: 'Arco de baixo na fita · 4 cavilhas',
      note: 'Do recuo do rodapé até o pé: 472 − 20 − 88 = 364. O arco de baixo sai na fita, pelo molde. A face de fora fica 4,5 para dentro da face do pé. Junta no pé com 2 cavilhas e recebe a traseira com mais 2.' },
    { n: 4, id: 'socoT', name: 'Traseira do soco', grp: 'Soco', mat: 'C25', qty: 1, L: 922, W: 78, T: 20, mesh: ['socoT'], u: 1,
      cuts: [c(1, 922, 78, 20, 'C25')], grain: 'Deitado, no comprimento.', how: 'Reta · 2 cavilhas por ponta',
      note: 'Entre as duas laterais do soco. A face de fora de cada lateral fica a 505 do meio e ela tem 44: 2 × (505 − 44) = 922. Fica a 20 da parede, para o rodapé passar atrás.' },
    { n: 5, id: 'apoio', name: 'Apoio da lateral de dentro', sh: 'Apoio da lateral', grp: 'Soco', mat: 'C25', qty: 2, L: 360, W: 114, T: 20, mesh: [], u: 1,
      cuts: [c(2, 360, 114, 20, 'C25')], grain: 'Deitado, da parede para a frente.', how: 'Vai até o chão · recorte 8 × 16 no pé · 4 cavilhas e 2 parafusos',
      note: 'Fica embaixo da lateral de dentro, entre a frente e a traseira do soco, com o meio a 365 do meio da estante. Ele desce até o chão: o peso das prateleiras passa da lateral para ele e dele para o piso. Na ponta da frente, do lado do pé, tire 8 × 16 em toda a altura: a lingueta de 12 que sobra encosta por dentro do pé e leva 2 parafusos de 40, a 50 e 90 do chão e a 8 da ponta: faça furo guia, senão a ponta racha. Atrás, 2 cavilhas na traseira. Em cima, 2 cavilhas sem cola, que só servem para achar o lugar do corpo.' },

    // ---------- CAIXA ----------
    { n: 6, id: 'lat', name: 'Lateral de dentro', grp: 'Caixa', mat: 'S18', qty: 2, L: 1793, W: 335, T: 18, mesh: LR('lat'), u: .99,
      cuts: [c(2, 1793, 335, 18, 'S18')], grain: 'Em pé.', how: 'Recorte 23 × 323 · furos Ø5 dos pinos',
      note: 'Vai do soco ao teto: 1907 − 114 = 1793. No alto, na borda da frente, tire 23 × 323 para o frontão passar. Os furos dos pinos (Ø5, com 10 de fundo) são feitos antes de montar, com as duas laterais juntas e o mesmo gabarito: 2 colunas, a 75 e a 250 da borda de trás, com um furo a cada 36,5 mm, de 242 a 1264 do pé. São 29 por coluna. Marque os de 315, 607, 899 e 1191: neles os 5 vãos ficam iguais.' },
    { n: 7, id: 'piso', name: 'Piso', grp: 'Caixa', mat: 'S18', qty: 1, L: 712, W: 338, T: 18, mesh: ['piso'], u: 1,
      cuts: [c(1, 712, 338, 18, 'S18')], grain: 'Da esquerda para a direita.', how: 'Entre as laterais · 6 parafusos',
      note: 'Fecha entre as duas laterais, de 140 a 158 do chão, com 3 parafusos de 50 por lado, pela face de fora da lateral. Passa 3 da lateral, na frente, para encostar na moldura da base. Nos 2 cantos da frente, tire 9 × 3 para a pilastra.' },
    { n: 8, id: 'teto', name: 'Teto', grp: 'Caixa', mat: 'S18', qty: 1, L: 748, W: 294, T: 18, mesh: ['teto'], u: 1,
      cuts: [c(1, 748, 294, 18, 'S18')], grain: 'Da esquerda para a direita.', how: 'Em cima das laterais · 6 parafusos',
      note: 'Apoia em cima das duas laterais: 712 + 2 × 18 = 748. Leva 3 parafusos de 50 por lado, de cima para baixo. A borda da frente fica atrás do painel do frontão: não precisa de fita nem de borda.' },
    { n: 9, id: 'fundo', name: 'Fundo', grp: 'Caixa', mat: 'S15', qty: 1, L: 1844, W: 908, T: 15, mesh: ['fundo'], u: 1,
      cuts: [c(1, 1844, 908, 15, 'S15')], grain: 'Em pé.', how: 'Liso · por trás, com 26 parafusos',
      note: 'Entra por trás, entre os montantes dos quadros: vão de 910, folga de 1 de cada lado. Vai de 114 a 1958 do chão, a 20 da parede. Leva 26 parafusos de 40: 6 em cada lateral, 3 no piso, 3 no teto e 1 em cada espaçador. É a peça que mantém a caixa no esquadro.' },
    { n: 10, id: 'mata', name: 'Mata-junta do fundo', grp: 'Caixa', mat: 'C25', qty: 2, L: 1749, W: 36, T: 6, mesh: ['mjD', 'mjE'], u: 1,
      cuts: [c(1, 1749, 36, 20, 'C25', 'desdobre em 2 de 6')], grain: 'Em pé.', how: 'Colada na frente do fundo',
      note: 'São as duas ripas que aparecem no fundo do modelo. Aqui são só enfeite: o fundo é uma chapa inteira. Do piso ao teto, com o meio a 119 do meio da estante. Cola e 8 pinos F15 em cada.' },
    { n: 11, id: 'ripaF', name: 'Ripa de canto, frente', grp: 'Caixa', mat: 'C25', qty: 2, L: 1426, W: 56, T: 8, mesh: LR('ripaF'), u: 1,
      cuts: [c(1, 1426, 56, 20, 'C25', 'desdobre em 2 de 8')], grain: 'Em pé.', how: 'Colada na lateral · esconde os parafusos',
      note: 'Do piso até 4 mm embaixo da prateleira do arco. Cobre os parafusos que prendem o quadro de fora. Só cole depois de apertar todos. Desdobre na serra de fita, que come menos.' },
    { n: 12, id: 'ripaT', name: 'Ripa de canto, trás', grp: 'Caixa', mat: 'C25', qty: 2, L: 1749, W: 32, T: 8, mesh: LR('ripaT'), u: 1,
      cuts: [c(1, 1749, 32, 20, 'C25', 'desdobre em 2 de 8')], grain: 'Em pé.', how: 'Colada na lateral, no canto do fundo',
      note: 'Do piso ao teto, encostada no fundo. Cobre a outra fila de parafusos do quadro de fora. Desdobre na serra de fita.' },
    { n: 13, id: 'ripaB', name: 'Ripa de canto, embaixo', grp: 'Caixa', mat: 'C25', qty: 2, L: 247, W: 26, T: 8, mesh: LR('ripaB'), u: 1,
      cuts: [c(1, 247, 26, 20, 'C25', 'desdobre em 2 de 8')], grain: 'Deitado, da parede para a frente.', how: 'Colada na lateral, em cima do piso',
      note: 'Fecha entre a ripa de trás e a da frente: 335 − 32 − 56 = 247. Desdobre na serra de fita.' },
    { n: 14, id: 'pratA', name: 'Prateleira do arco, fixa', sh: 'Prateleira do arco', grp: 'Caixa', mat: 'S18', qty: 1, L: 712, W: 315, T: 18, mesh: ['prat5'], u: 1, dm3: 4.194,
      cuts: [c(1, 712, 295, 18, 'S18', 'chapa'), c(1, 712, 29, 20, 'C25', 'borda da frente')], grain: 'Da esquerda para a direita.', how: 'Chapa 18 + borda de cedro 29 × 20',
      note: 'Chapa de 295 mais borda de cedro de 20 = 315. A borda tem 29 de altura: fica rente em cima e desce 11. Cole a borda antes e só depois faça os recortes. Presa com 3 parafusos de 50 por lado, pela face de fora da lateral. Nos 2 cantos de trás, recorte 8 × 26 para a ripa passar; nos 2 da frente, 20 × 10 para o pé do arco. A ripa da frente para embaixo dela. Trava as laterais no meio da altura: por isso é fixa.' },
    { n: 15, id: 'pratR', name: 'Prateleira regulável', grp: 'Caixa', mat: 'S18', qty: 4, L: 710, W: 315, T: 18, mesh: ['prat3', 'prat1', 'prat2', 'prat4'], u: 1, dm3: 4.182,
      cuts: [c(4, 710, 295, 18, 'S18', 'chapa'), c(4, 710, 29, 20, 'C25', 'borda da frente')], grain: 'Da esquerda para a direita.', how: 'Chapa 18 + borda de cedro 29 × 20 · 4 recortes',
      note: 'Vão de 712 menos 2 de folga = 710. Cole a borda antes e só depois faça os recortes: 10 × 43 nos cantos da frente e 10 × 27 nos de trás, para passar pelas ripas. Entre as pilastras o vão é 694, menor que a prateleira: ela entra inclinada, com uma ponta uns 200 mais alta, e deita depois de passar. Apoia em 4 pinos.' },

    // ---------- LATERAIS DE FORA ----------
    { n: 16, id: 'qF', name: 'Montante da frente do quadro', sh: 'Montante da frente', grp: 'Laterais de fora', mat: 'C25', qty: 2, L: 1845, W: 58, T: 20, mesh: LR('qF'), u: .9,
      cuts: [c(2, 1845, 58, 20, 'C25')], grain: 'Em pé.', how: 'Furo de espiga nas pontas · rebaixo parado',
      note: 'De 114 a 1959 do chão. Dois furos de espiga de 60 × 8, com 36 de fundo, no meio da espessura. Na borda de dentro, pelo lado de fora, rebaixo de 25 × 8 para a moldura e, dentro dele, mais 10 × 7 para a almofada. Os rebaixos passam 25 do vão: começam a 75 do pé e a 82 do alto, onde os furos de espiga acabam.' },
    { n: 17, id: 'qT', name: 'Montante de trás do quadro', sh: 'Montante de trás', grp: 'Laterais de fora', mat: 'C25', qty: 2, L: 1845, W: 51, T: 20, mesh: LR('qT'), u: .9,
      cuts: [c(2, 1845, 51, 20, 'C25')], grain: 'Em pé.', how: 'Furo de espiga nas pontas · rebaixo parado',
      note: 'Igual ao da frente, com 51 de largura. A borda de trás encosta na parede e esconde a beirada do fundo.' },
    { n: 18, id: 'qC', name: 'Travessa de cima do quadro', sh: 'Travessa de cima', grp: 'Laterais de fora', mat: 'C25', qty: 2, L: 331, W: 107, T: 20, mesh: LR('qC'), u: .9,
      cuts: [c(2, 331, 107, 20, 'C25')], grain: 'Deitado, da parede para a frente.', how: '2 espigas de 35 · rebaixo na borda de baixo',
      note: 'De ombro a ombro: 370 − 58 − 51 = 261. Com 2 espigas de 35 × 60 × 8 dá 331. Na borda de baixo, o mesmo rebaixo dos montantes.' },
    { n: 19, id: 'qB', name: 'Travessa de baixo do quadro', sh: 'Travessa de baixo', grp: 'Laterais de fora', mat: 'C25', qty: 2, L: 331, W: 100, T: 20, mesh: LR('qB'), u: .9,
      cuts: [c(2, 331, 100, 20, 'C25')], grain: 'Deitado, da parede para a frente.', how: '2 espigas de 35 · rebaixo na borda de cima',
      note: 'Mesmo comprimento da de cima. O rebaixo vai na borda de cima. A moldura da base cobre os 47 mm de baixo.' },
    { n: 20, id: 'almof', name: 'Almofada', grp: 'Laterais de fora', mat: 'S15', qty: 2, L: 1656, W: 279, T: 15, mesh: LR('almof'), u: .97,
      cuts: [c(2, 1656, 279, 15, 'S15')], grain: 'Em pé.', how: 'Rebaixo 31 × 8 em volta · solta no quadro',
      note: 'Vão do quadro 1638 × 261 mais 9 de cada lado = 1656 × 279. O rebaixo do quadro tem 10: sobra 1 de folga em volta. Em volta da almofada, pelo lado de fora, rebaixo de 31 × 8 para a moldura assentar. Não cole a almofada no quadro.' },
    { n: 21, id: 'mrV', name: 'Moldura do quadro, em pé', grp: 'Laterais de fora', mat: 'C38', qty: 4, L: 1688, W: 47, T: 13, mesh: ['mrV2_D', 'mrV1_D', 'mrV2_E', 'mrV1_E'], u: .55, carved: 'perfilR',
      cuts: [c(2, 1688, 47, 32, 'C38', 'desdobre em 2 de 13')], grain: 'Em pé.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Vão do quadro 1638 + 2 × 25 = 1688 de ponta a ponta, por fora, com 45° nas duas pontas. Entra 8 no rebaixo e fica 5 para fora do quadro. Cola só no quadro, nunca na almofada. Pino F15 no friso, a 14 da borda de fora, onde a moldura tem 8: entra 7 no quadro.' },
    { n: 22, id: 'mrH', name: 'Moldura do quadro, deitada', grp: 'Laterais de fora', mat: 'C38', qty: 4, L: 311, W: 47, T: 13, mesh: ['mrH1_D', 'mrH2_D', 'mrH1_E', 'mrH2_E'], u: .55, carved: 'perfilR',
      cuts: [c(2, 311, 47, 32, 'C38', 'desdobre em 2 de 13')], grain: 'Deitado, da parede para a frente.', how: 'Perfil na tupia · meia-esquadria',
      note: 'O mesmo perfil da moldura em pé: 261 + 2 × 25 = 311 de ponta a ponta. No modelo a de baixo é mais estreita (35); aqui as quatro têm 47, para a meia-esquadria fechar em 45°.' },
    { n: 23, id: 'ogV', name: 'Moldura da ogiva, em pé', grp: 'Laterais de fora', mat: 'C25', qty: 4, L: 1425, W: 32, T: 6, mesh: ['ogV2_D', 'ogV1_D', 'ogV2_E', 'ogV1_E'], u: .75, carved: 'ogiva',
      cuts: [c(2, 1425, 32, 20, 'C25', 'desdobre em 2 de 6')], grain: 'Em pé.', how: 'Perfil na tupia · colada na almofada',
      note: 'Colada na almofada, com 6 pinos F15. Embaixo 45°, em cima reta, onde encosta o meio arco.' },
    { n: 24, id: 'ogA', name: 'Moldura da ogiva, meio arco', sh: 'Meio arco da ogiva', grp: 'Laterais de fora', mat: 'C25', qty: 4, L: 147, W: 95, T: 6, mesh: ['ogA2_D', 'ogA1_D', 'ogA2_E', 'ogA1_E'], u: .27, carved: 'ogiva',
      cuts: [c(2, 147, 95, 20, 'C25', 'desdobre em 2 de 6')], grain: 'Em pé.', how: 'Curva na fita · perfil na tupia',
      note: 'Corte a curva pelo molde, passe o perfil com rolamento e só depois separe as duas metades de 6. Um direito e um esquerdo por lado. As duas metades se encontram na ponta, no meio da almofada.' },
    { n: 25, id: 'ogH', name: 'Moldura da ogiva, deitada', grp: 'Laterais de fora', mat: 'C25', qty: 2, L: 190, W: 32, T: 6, mesh: LR('ogH'), u: .75, carved: 'ogiva',
      cuts: [c(1, 190, 32, 20, 'C25', 'desdobre em 2 de 6')], grain: 'Deitado, da parede para a frente.', how: 'Perfil na tupia · meia-esquadria',
      note: 'De ponta a ponta, por fora, com 45° nas duas pontas. Fecha a ogiva embaixo.' },
    { n: 26, id: 'espac', name: 'Espaçador entre as duas laterais', sh: 'Espaçador', grp: 'Laterais de fora', mat: 'S18', qty: 8, L: 335, W: 81, T: 18, mesh: [], u: 1,
      cuts: [c(8, 335, 81, 18, 'S18')], grain: 'Deitado, da parede para a frente.', how: 'Cavilhas no quadro · recorte nos 2 de cima',
      note: 'A lateral é oca: 119 de grossura = 18 da lateral de dentro + 81 do espaçador + 20 do quadro. Quatro por lado, com a face de baixo a 164, 725, 1286 e 1880 do chão. O de baixo e o de cima levam 3 cavilhas na travessa do quadro; os dois do meio, 2 no montante da frente, a 311 e 325 da ponta de trás, e cola no de trás. Na cavilha: 12 no quadro e 28 no espaçador. Nos 2 de cima, recorte 17 × 23 no canto da frente, do lado da lateral de dentro, para a ogiva do lado passar.' },

    // ---------- FRENTE ----------
    { n: 27, id: 'pil', name: 'Pilastra com meia-coluna', grp: 'Frente', mat: 'C38', qty: 2, L: 1811, W: 128, T: 32, mesh: LR('pil'), u: .8, carved: 'pilastra',
      cuts: [c(2, 1811, 128, 32, 'C38')], grain: 'Em pé.', how: 'Meia-coluna na tupia · ombro no alto',
      note: 'De 114 a 1925 do chão, na frente da lateral de dentro e do quadro. No lado do vão tem uma meia-coluna. A partir de 1584 do chão a largura cai de 128 para 85: é nesse ombro que o frontão apoia. No pé, do lado do vão, recorte de 27 × 44 para a moldura da base passar. Cola nas duas bordas, 6 cavilhas (4 na lateral de dentro e 2 no quadro: 16 na pilastra e 24 na outra peça) e 4 parafusos de 50 pela frente, só na borda do quadro, com a cabeça 8 para dentro: 2 atrás do pedestal e 2 atrás do torreão, que cobrem as cabeças. Na lateral de dentro não vai parafuso: ele ficaria à vista.' },
    { n: 28, id: 'mbF', name: 'Moldura da base, frente', grp: 'Frente', mat: 'C50', qty: 1, L: 747, W: 44, T: 44, mesh: ['mbF'], u: .75, carved: 'perfilB',
      cuts: [c(1, 747, 44, 44, 'C50')], grain: 'Deitado, no comprimento.', how: 'Perfil na tupia · 5 cavilhas no piso',
      note: 'Entre os dois pedestais: 1017 − 2 × 135 = 747. Encostada na borda do piso, com 5 cavilhas 8 × 40. Fica rente por cima com o piso e apoia embaixo na frente do soco.' },
    { n: 29, id: 'mbL', name: 'Moldura da base, lado', grp: 'Frente', mat: 'C38', qty: 2, L: 382, W: 47, T: 26, mesh: LR('mbL'), u: .65, carved: 'perfilB',
      cuts: [c(2, 382, 47, 26, 'C38')], grain: 'Deitado, da parede para a frente.', how: 'Perfil na tupia · parafusada por dentro',
      note: 'Da parede até o pedestal, na parte de baixo do quadro. Vai ainda na bancada, com cola e 3 parafusos de 40 pelo lado de dentro do quadro: 20 no quadro e 20 na moldura, que ali tem 26.' },
    { n: 30, id: 'pedestal', name: 'Pedestal das colunas', grp: 'Frente', mat: 'C50', qty: 2, L: 139, W: 135, T: 88, mesh: LR('pedestal'), u: .42, carved: 'pedestal',
      cuts: [c(4, 139, 135, 44, 'C50', '2 por pedestal, coladas face com face')], grain: 'Em pé, igual ao da pilastra.', how: 'Molduras na tupia · rebaixo atrás',
      note: 'De 114 a 253 do chão. Atrás, rebaixo de 20 de fundo e 102 de largura para vestir a pilastra. Molduras em 3 faces: frente e os dois lados. Prende na pilastra com cola e 2 cavilhas: 16 na pilastra e 24 no pedestal. Um direito e um esquerdo.' },
    { n: 31, id: 'base', name: 'Base torneada', grp: 'Frente', mat: 'C50', qty: 4, L: 30, W: 40, T: 40, mesh: ['base2_D', 'base1_D', 'base2_E', 'base1_E'], u: .65, carved: 'coluna',
      cuts: [c(1, 200, 44, 44, 'C50', '1 pau: as 4 em fila no torno')], grain: 'Em pé.', how: 'Torno · furo Ø8 no centro',
      note: '40 é o diâmetro. As duas do par ficam com os meios a 36,5 uma da outra: tire 1,75 de lado de cada uma, onde se encostam. Furo Ø8 no centro, de lado a lado, para as 2 cavilhas.' },
    { n: 32, id: 'fuste', name: 'Fuste da coluna', grp: 'Frente', mat: 'C38', qty: 4, L: 1471, W: 30, T: 30, mesh: ['fuste2_D', 'fuste1_D', 'fuste2_E', 'fuste1_E'], u: .785, carved: 'coluna',
      cuts: [c(4, 1471, 32, 32, 'C38', 'quadrado, para arredondar')], grain: 'Em pé.', how: 'Arredondado na tupia, raio 15',
      note: '30 é o diâmetro, igual de ponta a ponta. Quadrado de 32, quatro passadas de fresa de raio 15 na tupia e lixa. Furo Ø8 com 26 de fundo nas duas pontas, bem no centro.' },
    { n: 33, id: 'capitel', name: 'Capitel torneado', grp: 'Frente', mat: 'C50', qty: 4, L: 32, W: 43, T: 43, mesh: ['capitel2_D', 'capitel1_D', 'capitel2_E', 'capitel1_E'], u: .6, carved: 'coluna',
      cuts: [c(1, 210, 44, 44, 'C50', '1 pau: os 4 em fila no torno')], grain: 'Em pé.', how: 'Torno · furo Ø8 no centro',
      note: '43 é o diâmetro. O pau tem 44: centre bem no torno. Tire 3,25 de lado de cada um, onde os dois do par se encostam. Furo Ø8 no centro, de lado a lado.' },
    { n: 34, id: 'torreao', name: 'Torreão com nicho', grp: 'Frente', mat: 'C38', qty: 2, L: 139, W: 86, T: 50, mesh: LR('torreao'), u: .63, carved: 'torreao',
      cuts: [c(2, 139, 86, 32, 'C38', 'camada da frente'), c(2, 139, 86, 18, 'C25', 'camada de trás')], grain: 'Em pé, igual ao da pilastra.', how: 'Bloco de 32 + 18 · CNC',
      note: 'De 1786 a 1925 do chão, em cima dos dois capitéis. Um direito e um esquerdo. Prende na pilastra com cola e 2 parafusos de 50 por trás, de dentro do vão da lateral, com ponteira comprida, antes de fechar o fundo.' },

    // ---------- TAMPO ----------
    { n: 35, id: 'tampo', name: 'Tampo', grp: 'Tampo', mat: 'S18', qty: 1, L: 950, W: 377, T: 18, mesh: ['tampo'], u: .89,
      cuts: [c(1, 950, 377, 18, 'S18')], grain: 'Da esquerda para a direita.', how: 'Recorte 780 × 50 na frente',
      note: 'De quadro a quadro. Na frente, no meio, recorte de 780 × 50 para o frontão. Leva 6 parafusos de 40 nos calços, a 66 e a 236 da parede, e 3 em cada quadro, por cima: fica a quase 2 m do chão, ninguém vê.' },
    { n: 36, id: 'bordaT', name: 'Borda da frente do tampo', sh: 'Borda do tampo', grp: 'Tampo', mat: 'C25', qty: 1, L: 780, W: 20, T: 18, mesh: ['bordaT'], u: 1,
      cuts: [c(1, 780, 20, 18, 'C25')], grain: 'Deitado, no comprimento.', how: 'Colada no recorte',
      note: 'Cobre a borda da chapa dentro do recorte. Fica atrás do frontão, mas aparece por entre as ogivas.' },
    { n: 37, id: 'cornijaL', name: 'Cornija, lado', grp: 'Tampo', mat: 'C38', qty: 2, L: 377, W: 48, T: 23, mesh: LR('cornijaL'), u: .65, carved: 'cornija',
      cuts: [c(2, 377, 48, 23, 'C38')], grain: 'Deitado, da parede para a frente.', how: 'Perfil na tupia · só cola e grampo',
      note: 'Cola na borda do tampo (18) e no alto do quadro (30). Sem parafuso: a parte de baixo do perfil é fina e ele sairia na face. Encontra a cornija da torre na frente.' },
    { n: 38, id: 'calco', name: 'Calço do tampo', grp: 'Tampo', mat: 'C50', qty: 2, L: 704, W: 44, T: 34, mesh: [], u: 1,
      cuts: [c(2, 704, 34, 44, 'C50', 'corte com 34 de largura na tábua de 5')], grain: 'Deitado, da esquerda para a direita.', how: 'Entre o teto e o tampo · 3 + 3 parafusos',
      note: 'Deitado no teto, com 34 de altura e 44 de largura, para o tampo assentar em cima. 3 parafusos de 50 de cima para baixo no teto: 34 + 16, sem passar dos 18. Um calço com o meio a 75 e outro a 245 da parede. Os parafusos do teto vão a 13 da borda da frente e os do tampo a 13 da de trás, para não se baterem.' },
    { n: 39, id: 'parede', name: 'Travessa para prender na parede', sh: 'Travessa da parede', grp: 'Tampo', mat: 'C25', qty: 1, L: 908, W: 70, T: 20, mesh: [], u: 1,
      cuts: [c(1, 908, 70, 20, 'C25')], grain: 'Deitado, no comprimento.', how: 'Atrás do fundo · cola e 4 parafusos',
      note: 'Preenche os 20 mm entre o fundo e a parede, de 1835 a 1905 do chão. Colada no fundo, com 2 parafusos de 50 em cada lateral: cabeça 8 para dentro, e a ponta entra 23 na lateral. É por ela que passam os 2 parafusos da parede.' },

    // ---------- FRONTÃO ----------
    { n: 40, id: 'arco', name: 'Arco, metade', grp: 'Frontão', mat: 'C38', qty: 2, L: 389, W: 380, T: 64, mesh: LR('arco'), u: .16, carved: 'arco',
      cuts: [c(10, 215, 90, 32, 'C38', 'aduelas: 3 na frente e 2 atrás, por metade'), c(4, 125, 90, 32, 'C38', 'aduelas das pontas, camada de trás')], grain: 'Acompanha a curva, de aduela em aduela.', how: '2 camadas de aduelas · perfil na tupia',
      note: '389 × 380 é a medida de ponta a ponta. O arco é feito de aduelas em 2 camadas de 32, com as emendas de uma camada longe das da outra. Assim o veio acompanha a curva e o pé do arco não quebra. Serre a curva na fita pelo molde e passe o perfil na tupia, com rolamento. As duas metades se juntam na ponta com 2 cavilhas.' },
    { n: 41, id: 'painel', name: 'Painel de trás do arco', sh: 'Painel do arco', grp: 'Frontão', mat: 'S18', qty: 1, L: 710, W: 339, T: 18, mesh: ['painel'], u: .45,
      cuts: [c(1, 710, 339, 18, 'S18')], grain: 'Da esquerda para a direita.', how: 'Retângulo inteiro, recortado só na curva de dentro',
      note: 'Fica atrás do arco e segura as duas metades: 3 parafusos de 40 em cada uma, por trás (18 + 22). Só a curva de dentro é recortada: use o próprio arco como gabarito e corte 3 para fora da borda, para a chapa não aparecer. A borda de cima fica reta e fecha a vista atrás das ogivas de baixo do rendilhado.' },
    { n: 42, id: 'rend', name: 'Rendilhado com 3 ogivas', grp: 'Frontão', mat: 'C50', qty: 2, L: 246, W: 209, T: 44, mesh: LR('rend'), u: .35, carved: 'rend',
      cuts: [c(2, 246, 209, 44, 'C50')], grain: 'Em pé.', how: 'CNC, vazado',
      note: 'Peça mais delicada do móvel: os filetes entre as ogivas têm de 12 a 14 na face e 17, no mínimo, de um vazado ao outro. Um direito e um esquerdo. Deixe a CNC trabalhar com a peça presa numa chapa de sacrifício e só solte no fim. Cole no arco só os 60 mm do meio: o veio dele está em pé e o do arco acompanha a curva, então as pontas precisam ficar livres para a madeira trabalhar. As 2 cavilhas do nicho e as 2 do montante entram secas, sem cola. As 2 da cumeeira vão em cima, no prumo.' },
    { n: 43, id: 'nicho', name: 'Nicho do meio', grp: 'Frontão', mat: 'C50', qty: 1, L: 183, W: 88, T: 44, mesh: ['nicho'], u: .62, carved: 'nicho',
      cuts: [c(1, 183, 88, 44, 'C50')], grain: 'Em pé.', how: 'CNC, vazado',
      note: 'A ogiva alta do meio, com o vão aberto. Apoia na ponta do arco, com cola no meio, e recebe os dois rendilhados, com 2 cavilhas secas de cada lado.' },
    { n: 44, id: 'cume', name: 'Cumeeira', grp: 'Frontão', mat: 'C38', qty: 2, L: 253, W: 200, T: 64, mesh: LR('cume'), u: .1, carved: 'cume',
      cuts: [c(4, 335, 45, 32, 'C38', '2 por cumeeira, coladas face com face')], grain: 'Acompanha a descida.', how: 'Fita pelo molde · perfil na tupia',
      note: '253 × 200 é a medida no lugar, porque ela desce inclinada. O pau tem 335 × 45. Vai em cima do rendilhado e do nicho: cola no nicho e nos 60 mm do meio do rendilhado, e 2 cavilhas no prumo, a 112 e a 176 do meio do frontão: 14 na cumeeira e 26 no rendilhado. As duas cumeeiras se encontram no meio, cortadas no prumo, com cola. Na ponta de baixo, por trás, tire 14 de fundura em tudo o que fica abaixo de 1980 do chão, que são os 30 de baixo: é para não bater na borda do tampo.' },
    { n: 45, id: 'mont', name: 'Montante com pináculo', grp: 'Frontão', mat: 'C38', qty: 2, L: 326, W: 51, T: 64, mesh: LR('mont'), u: .55, carved: 'mont',
      cuts: [c(4, 326, 51, 32, 'C38', '2 por montante, coladas face com face')], grain: 'Em pé.', how: 'Perfil na tupia · ponta em pirâmide',
      note: 'Nasce em cima do arco e separa o rendilhado da ogiva do lado, com 2 cavilhas secas para cada um. No modelo a ponta é chata, vista de lado; aqui ela é uma pirâmide de 4 lados.' },
    { n: 46, id: 'ogivaL', name: 'Ogiva do lado', grp: 'Frontão', mat: 'C50', qty: 2, L: 348, W: 85, T: 44, mesh: LR('ogivaL'), u: .45, carved: 'ogivaL',
      cuts: [c(2, 348, 85, 44, 'C50')], grain: 'Em pé.', how: 'CNC, com fundo',
      note: 'Entre o montante e a coluna. Embaixo acompanha a curva do arco. Um direito e um esquerdo. A ogiva e os triângulos não atravessam: deixe 6 de fundo, para tapar o oco da lateral. No alto, do lado de fora, fica um canto liso de 18 × 36, escondido atrás da cornija da torre. 2 cavilhas secas no montante e cola no arco só no meio.' },
    { n: 47, id: 'pin', name: 'Pináculo pequeno', grp: 'Frontão', mat: 'C38', qty: 8, L: 57, W: 30, T: 30, mesh: ['pin2_D', 'pin1_D', 'pin3_D', 'pin4_D', 'pin1_E', 'pin2_E', 'pin3_E', 'pin4_E'], u: .35, carved: 'mont',
      cuts: [c(8, 57, 30, 30, 'C38', 'aproveite a sobra da tábua')], grain: 'Em pé.', how: 'Pirâmide na serra · 1 cavilha 6 × 30',
      note: 'Três em cada cumeeira e um em cada montante. A base sai inclinada, para assentar na cumeeira: risque no lugar. No modelo são chatos de lado; aqui são pirâmides de verdade.' },
    { n: 48, id: 'pinM', name: 'Pináculo do meio', grp: 'Frontão', mat: 'C38', qty: 1, L: 48, W: 30, T: 30, mesh: ['pinM'], u: .4, carved: 'mont',
      cuts: [c(1, 48, 30, 30, 'C38', 'aproveite a sobra da tábua')], grain: 'Em pé.', how: 'Pirâmide na serra · 1 cavilha 6 × 30',
      note: 'Na ponta do frontão, em cima do encontro das duas cumeeiras.' },

    // ---------- TORRES ----------
    { n: 49, id: 'cornijaT', name: 'Cornija da torre', grp: 'Torres', mat: 'C38', qty: 2, L: 124, W: 94, T: 52, mesh: LR('cornijaT'), u: .8, carved: 'cornija',
      cuts: [c(2, 124, 94, 32, 'C38', 'camada de baixo'), c(2, 124, 94, 20, 'C25', 'camada de cima')], grain: 'Deitado, da esquerda para a direita.', how: 'Bloco de 32 + 20 · perfil em 3 faces',
      note: 'De 1925 a 1977 do chão, em cima do torreão. O mesmo perfil da cornija do lado, na frente e nas duas laterais. No canto de trás, do lado do vão, tire 16 × 25 em toda a altura: a ogiva do frontão passa ali. Cola embaixo da torre com 2 cavilhas: saem juntas para o transporte.' },
    { n: 50, id: 'torre', name: 'Torre', grp: 'Torres', mat: 'C38', qty: 2, L: 223, W: 94, T: 94, mesh: LR('torre'), u: .41, carved: 'torre',
      cuts: [c(6, 223, 94, 32, 'C38', '3 por torre, coladas face com face')], grain: 'Em pé.', how: 'Bloco de 3 tábuas · CNC em 4 faces',
      note: 'De 1977 a 2200 do chão. Três tábuas de 32 dão 96; aplaine o bloco para 94. As 4 faces são iguais. Presa por trás com 2 cantoneiras em cima do tampo.' }
  ];
  for (const p of parts) if (p.dm3 == null) p.dm3 = +(p.L * p.W * p.T * p.u / 1e6).toFixed(3);

  // Onde cada peça fica na estante montada: [x0, x1, y0, y1, d0, d1], lado direito (d = distância da parede). Serve para as cotas da peça isolada.
  const sh = (i) => 158 + i * 262.8 + (i - 1) * 29;
  const BOX = {
    peF: [367.5, 509.5, 0, 114, 384, 472], socoF: [-367.5, 367.5, 36, 114, 400, 420], socoL: [461, 505, 0, 114, 20, 384], socoT: [-461, 461, 36, 114, 20, 40],
    lat: [356, 374, 114, 1907, 35, 370], piso: [-356, 356, 140, 158, 35, 373], teto: [-374, 374, 1907, 1925, 35, 329], fundo: [-454, 454, 114, 1958, 20, 35], mjD: [101, 137, 158, 1907, 35, 41], mjE: [101, 137, 158, 1907, 35, 41],
    ripaF: [348, 356, 158, 1584, 314, 370], ripaT: [348, 356, 158, 1907, 35, 67], ripaB: [348, 356, 158, 184, 67, 314],
    prat1: [-355, 355, sh(1), sh(1) + 29, 41, 356], prat2: [-355, 355, sh(2), sh(2) + 29, 41, 356], prat3: [-355, 355, sh(3), sh(3) + 29, 41, 356], prat4: [-355, 355, sh(4), sh(4) + 29, 41, 356], prat5: [-356, 356, 1588, 1617, 41, 356],
    qF: [455, 475, 114, 1959, 312, 370], qT: [455, 475, 114, 1959, 0, 51], qC: [455, 475, 1852, 1959, 16, 347], qB: [455, 475, 114, 214, 16, 347], almof: [460, 475, 205, 1861, 42, 321],
    mrV1: [467, 480, 189, 1877, 26, 73], mrV2: [467, 480, 189, 1877, 290, 337], mrH1: [467, 480, 189, 236, 26, 337], mrH2: [467, 480, 1830, 1877, 26, 337],
    ogV1: [475, 481, 252, 1677, 86.5, 118.5], ogV2: [475, 481, 252, 1677, 244.5, 276.5], ogH: [475, 481, 252, 284, 86.5, 276.5], ogA1: [475, 481, 1677, 1824, 86.5, 181.5], ogA2: [475, 481, 1677, 1824, 181.5, 276.5],
    pil: [347, 475, 114, 1925, 370, 402], mbF: [-373.5, 373.5, 114, 158, 373, 417], mbL: [475, 501, 114, 161, 0, 382], pedestal: [373.5, 508.5, 114, 253, 382.5, 470.5],
    base1: [399.9, 439.9, 253, 283, 401.5, 441.5], base2: [436.4, 476.4, 253, 283, 401.5, 441.5], fuste1: [404.9, 434.9, 283, 1754, 406.5, 436.5], fuste2: [441.4, 471.4, 283, 1754, 406.5, 436.5], capitel1: [398.4, 441.4, 1754, 1786, 400, 443], capitel2: [434.9, 477.9, 1754, 1786, 400, 443],
    torreao: [395, 481, 1786, 1925, 402, 452], tampo: [-475, 475, 1959, 1977, 0, 377], bordaT: [-390, 390, 1959, 1977, 327, 347], cornijaL: [475, 498, 1928, 1976, 0, 377],
    arco: [0, 389, 1584, 1964, 347, 411], painel: [-355, 355, 1617, 1956, 329, 347], rend: [44, 253, 1840, 2086, 354, 398], nicho: [-44, 44, 1950, 2133, 357, 401], cume: [0, 253, 1950, 2150, 334, 398],
    mont: [253, 304, 1794, 2120, 349, 413], ogivaL: [304, 389, 1655, 2003, 358, 402], pinM: [-15, 15, 2150, 2198, 349, 379],
    pin1: [228, 258, 1966, 2023, 351, 381], pin2: [86, 116, 2057, 2114, 348, 378], pin3: [16, 46, 2112, 2169, 348, 378], pin4: [285, 315, 1999, 2056, 360, 390],
    cornijaT: [374, 498, 1925, 1977, 378, 472], torre: [389, 483, 1977, 2200, 364, 458]
  };

  // Ferragens e consumíveis. F = número da ferragem desenhada no 3D. uses = [quantas, onde]: a soma tem que dar a quantidade.
  const hw = (id, F, name, unit, uses, extra) => ({ id, F, name, unit, uses, qty: uses.reduce((s, u) => s + u[0], 0), where: uses.map(u => `${u[1]} (${u[0]})`).join('; ') + '.' + (extra ? ' ' + extra : '') });
  const hardware = [
    hw('parafuso40', 'F1', 'Parafuso 4,0 × 40 mm, cabeça chata', 'un', [[26, 'fundo nas laterais, no piso, no teto e nos espaçadores'], [12, 'tampo nos calços e nos quadros, por cima'], [6, 'moldura da base nos quadros, por dentro'], [6, 'painel no arco, por trás'], [4, 'apoios nos pés, por dentro do soco']]),
    hw('parafuso50', 'F2', 'Parafuso 4,0 × 50 mm, cabeça chata', 'un', [[18, 'piso, prateleira do arco e teto nas laterais de dentro'], [16, 'laterais de dentro nos espaçadores'], [8, 'pilastras, atrás do pedestal e do torreão'], [6, 'calços no teto'], [4, 'travessa da parede nas laterais'], [4, 'torreões nas pilastras, por trás']]),
    hw('cavilha8', 'F3', 'Cavilha de madeira 8 × 40 mm', 'un', [[16, 'soco'], [4, 'soco no corpo, sem cola'], [20, 'espaçadores nos quadros'], [12, 'pilastras'], [4, 'pedestais'], [16, 'colunas, bases e capitéis'], [5, 'moldura da base, frente'], [18, 'frontão'], [4, 'cornija na torre']], 'O pacote de 100 dá certinho, com 1 de sobra: se puder, leve 2.'),
    hw('cantoneira', 'F4', 'Cantoneira de aço 1 × 1 pol. (25 mm), 1 furo por aba', 'un', [[4, 'painel do frontão embaixo do teto'], [2, 'montantes do frontão em cima do tampo'], [4, 'torres em cima do tampo, por trás']]),
    hw('parafuso12', 'F5', 'Parafuso 3,5 × 12 mm, cabeça chata', 'un', [[20, 'cantoneiras, 1 em cada aba']]),
    hw('pinoPrat', 'F6', 'Pino de metal para prateleira, Ø5 mm', 'un', [[16, 'prateleiras reguláveis, 4 em cada']]),
    hw('fixacao', 'F7', 'Parafuso 5,0 × 80 mm, cabeça chata', 'un', [[2, 'na parede, por dentro do vão de cima, a 290 do meio e 1870 do chão']], 'Passa 15 do fundo e 20 da travessa e entra 45 na parede.'),
    hw('cavilha6', 'F8', 'Cavilha de madeira 6 × 30 mm', 'un', [[8, 'pináculos pequenos'], [1, 'pináculo do meio']]),
    { id: 'bucha8', name: 'Bucha de nylon 8 mm', qty: 2, unit: 'un', where: 'Parede de tijolo ou bloco, uma em cada parafuso de 80. Em drywall, troque por bucha própria e procure o montante.' },
    { id: 'tapaFuro', name: 'Tapa-furo adesivo, 13 mm, cor de madeira escura', qty: 4, unit: 'un', where: 'Dentro do vão de cima: na cabeça dos 2 parafusos da parede e dos 2 do espaçador de cima que a ripa da frente não cobre, a 1889 do chão.' },
    { id: 'pinoF15', name: 'Pino F15 para pinador', qty: 124, unit: 'un', where: 'Mata-juntas (16), ripas de canto (36), molduras dos quadros (36) e molduras das ogivas (36). Só seguram enquanto a cola seca.' },
    { id: 'colaPVA', name: 'Cola PVA para madeira', qty: 2, unit: 'kg', where: 'Blocos, aduelas, espigas, cavilhas, bordas, ripas e molduras.' },
    { id: 'tingidor', name: 'Tingidor nogueira', qty: 2, unit: 'L', where: 'Tudo o que fica à vista (≈ 9 m²), antes da seladora.' },
    { id: 'seladora', name: 'Seladora para madeira', qty: 4.5, unit: 'L', where: '2 demãos em tudo o que fica à vista (≈ 9 m²).' },
    { id: 'thinner', name: 'Thinner para a seladora', qty: 5, unit: 'L', where: 'Diluir a seladora e limpar a pistola.' },
    { id: 'vernizPU', name: 'Verniz PU fosco (parte A)', qty: 2.7, unit: 'L', where: '2 demãos de acabamento (≈ 9 m²); 3 nas prateleiras.' },
    { id: 'catalisador', name: 'Catalisador do verniz PU (parte B)', qty: 1.35, unit: 'L', where: 'Misturar na hora: 1 parte para 2 de verniz. Sem ele o PU não seca.' },
    { id: 'diluentePU', name: 'Diluente para PU', qty: 1.8, unit: 'L', where: 'Acertar o ponto do verniz na pistola e limpar depois. Não use thinner comum no PU.' },
    { id: 'lixa', name: 'Lixa para madeira 225 × 275 (grãos 120, 180, 220, 320)', qty: 24, unit: 'folha', where: '6 de cada grão.' }
  ];

  // Passo a passo. show = pedaços visíveis (null = todos); hi = os que entram no passo; mv = [para fora, para cima, para a frente] de cada um (mm).
  const of = (...ns) => ns.flatMap(n => parts.find(p => p.n === n).mesh);
  const SOCO = of(1, 2, 3, 4), CX = of(6, 7, 14, 8), QD = of(16, 17, 18, 19, 20), MO = of(21, 22, 23, 24, 25, 29), PI = of(27), RI = of(11, 12, 13), CO = of(30, 31, 32, 33, 34),
    TP = of(35, 36, 37), FU = of(9, 10), FR = of(40, 41, 42, 43, 44, 45, 46, 47, 48), TO = of(49, 50), PR = of(15), corpo = [...CX, ...QD, ...MO, ...PI, ...RI, ...CO, ...of(28), ...TP, ...FU];
  const all = (ids, v) => Object.fromEntries(ids.map(i => [i, v]));
  const steps = [
    { t: 'Soco', where: 'oficina', d: 'Cole os blocos dos pés e serre os recortes de baixo. Junte cada pé na sua lateral, com 2 cavilhas. À parte, cole a frente, a traseira e os 2 apoios internos. Depois feche com os dois lados e aperte 2 parafusos de 40 em cada apoio, por dentro, no pé. Confira a diagonal: esse soco manda no esquadro do resto.', show: SOCO, hi: SOCO, mv: { ...all(of(1, 3), [170, 0, 0]), socoF: [0, 0, 60], socoT: [0, 0, -60] }, parts: [1, 2, 3, 4, 5] },
    { t: 'Caixa: laterais, piso, prateleira do arco e teto', where: 'oficina', d: 'Fure antes as duas laterais para os pinos, com o mesmo gabarito, e faça o recorte da frente. Cole a borda de cedro nas 5 prateleiras e, com a cola seca, faça os recortes dos cantos. Parafuse o piso e a prateleira do arco entre as laterais, por fora, com 3 parafusos de 50 em cada ponta, e o teto por cima. Nessa hora a lateral ainda está livre por fora: a parafusadeira chega em tudo.', show: CX, hi: CX, mv: { lat: [230, 0, 0], teto: [0, 200, 0], piso: [0, 0, 0], prat5: [0, 0, 0] }, parts: [6, 7, 8, 14, 15] },
    { t: 'Quadros das laterais, com a almofada', where: 'oficina', d: 'Na bancada, à parte. Monte os 2 quadros com espiga e cola, no esquadro. Com a cola seca, ponha a almofada pelo lado de fora, solta no rebaixo, sem cola.', show: QD, hi: QD, mv: { qF: [0, 0, 160], qT: [0, 0, -160], qC: [0, 160, 0], qB: [0, -160, 0], almof: [260, 0, 0] }, dir: [0.75, 0.3, 0.6], parts: [16, 17, 18, 19, 20] },
    { t: 'Molduras do quadro, ogiva e moldura da base', where: 'oficina', d: 'Cole a moldura em meia-esquadria no rebaixo do quadro: ela prende a almofada. Cole a ogiva em cima da almofada, centrada: sobram 13,5 de cada lado e 16 embaixo até a moldura em volta. Embaixo, parafuse a moldura da base por dentro do quadro.', show: [...QD, ...MO], hi: MO, mv: { ...all(['mrV1', 'mrV2', 'mrH1', 'mrH2'], [200, 0, 0]), ...all(['ogV1', 'ogV2', 'ogH', 'ogA1', 'ogA2'], [340, 0, 0]), mbL: [200, 0, 0] }, dir: [0.75, 0.3, 0.6], parts: [21, 22, 23, 24, 25, 29] },
    { t: 'Laterais de fora na caixa', where: 'oficina', d: 'Cole os 4 espaçadores em cada quadro, com as cavilhas. Encoste o conjunto na lateral de dentro e aperte 8 parafusos de 50 por lado, de dentro da caixa: uma fila a 50 e outra a 340 da parede (no espaçador de cima a da frente fica a 320, por causa do recorte da lateral). A lateral fecha com 119 de grossura.', show: [...CX, ...QD, ...MO], hi: [...QD, ...MO], mv: all([...QD, ...MO], [330, 0, 0]), parts: [26] },
    { t: 'Pilastras', where: 'oficina', d: 'Cola na borda da lateral de dentro e na do quadro, com 6 cavilhas em cada pilastra: 4 na lateral e 2 no quadro. Aperte com grampos e ponha 4 parafusos de 50 pela frente, na borda do quadro, com a cabeça 8 para dentro: 2 embaixo, onde vai o pedestal, e 2 em cima, onde vai o torreão.', show: [...CX, ...QD, ...MO, ...PI], hi: PI, mv: { pil: [0, 0, 330] }, parts: [27] },
    { t: 'Ripas de canto', where: 'oficina', d: 'Agora cubra os parafusos: ripa de trás, ripa de baixo e ripa da frente, com cola e pinos. Confira o vão entre as ripas: 696. Os 2 parafusos do espaçador de cima, na frente, ficam atrás do painel do arco: ponha um tapa-furo em cada.', show: [...CX, ...QD, ...MO, ...PI, ...RI], hi: RI, mv: { ripaF: [-150, 0, 200], ripaT: [-150, 0, 0], ripaB: [-150, 0, 0] }, dir: [0.12, 0.2, 0.97], parts: [11, 12, 13] },
    { t: 'Moldura da base, pedestais, colunas e torreões', where: 'oficina', d: 'Cole a moldura da base na borda do piso, com 5 cavilhas. Cole os pedestais nas pilastras. Depois, de baixo para cima e sem deixar secar: base, fuste, capitel e torreão, cada um com a sua cavilha. O torreão desce em cima dos capitéis e leva 2 parafusos de 50 por trás, pelo vão da lateral, com ponteira comprida.', show: [...CX, ...QD, ...MO, ...PI, ...RI, ...CO, 'mbF'], hi: [...CO, 'mbF'], mv: { mbF: [0, 0, 300], pedestal: [0, 0, 300], base1: [0, 0, 300], base2: [0, 0, 300], fuste1: [0, 0, 300], fuste2: [0, 0, 300], capitel1: [0, 0, 300], capitel2: [0, 0, 300], torreao: [0, 90, 300] }, parts: [28, 30, 31, 32, 33, 34] },
    { t: 'Calços, tampo e cornijas', where: 'oficina', d: 'Parafuse os 2 calços no teto e o tampo em cima deles e dos quadros. Cole a borda no recorte da frente. As cornijas dos lados vão só com cola e grampo, rentes com o tampo.', show: [...CX, ...QD, ...MO, ...PI, ...RI, ...CO, 'mbF', ...TP], hi: TP, mv: { tampo: [0, 260, 0], bordaT: [0, 260, 120], cornijaL: [160, 0, 0] }, parts: [35, 36, 37, 38] },
    { t: 'Fundo e travessa da parede', where: 'oficina', d: 'Cole as mata-juntas no fundo, ainda na bancada. O fundo entra por trás e leva 26 parafusos de 40. Antes de apertar, confira a diagonal da caixa. Por último, cole a travessa da parede atrás dele, com 4 parafusos de 50.', show: corpo, hi: FU, mv: all(['fundo', 'mjD', 'mjE'], [0, 0, -700]), dir: [-0.55, 0.3, -0.78], parts: [9, 10, 39] },
    { t: 'Frontão', where: 'oficina', d: 'Monte deitado, numa chapa reta, em cima do desenho em tamanho real. Una as duas metades do arco com o painel atrás. Em cima delas: nicho, rendilhados, montantes, ogivas do lado e, por fim, cumeeiras e pináculos. São 18 cavilhas de 8 e 9 de 6. Cada peça leva cola só no meio (60 mm) e as cavilhas entre uma e outra entram secas: são 778 mm de cedro com o veio em pé, e colado inteiro ele racha.', show: FR, hi: FR, mv: { arco: [90, -60, 0], painel: [0, 0, -160], rend: [40, 60, 0], nicho: [0, 90, 0], cume: [40, 190, 0], mont: [150, 60, 0], ogivaL: [230, 40, 0], pin1: [60, 280, 0], pin2: [50, 280, 0], pin3: [50, 280, 0], pin4: [160, 180, 0], pinM: [0, 330, 0] }, dir: [0.2, 0.18, 0.96], parts: [40, 41, 42, 43, 44, 45, 46, 47, 48] },
    { t: 'Torres', where: 'oficina', d: 'Cole cada torre em cima da sua cornija, com 2 cavilhas. A parte de trás da torre fica 14 para fora da cornija: ela vai apoiar no tampo.', show: TO, hi: TO, mv: { torre: [0, 120, 0], cornijaT: [0, 0, 0] }, dir: [0.5, 0.25, 0.83], parts: [49, 50] },
    { t: 'Acabamento', where: 'oficina', d: 'Prove tudo montado a seco antes. Lixa 120, 180 e 220. Tingidor nogueira, 2 demãos de seladora com lixa 320 entre elas e verniz PU fosco: 2 demãos, 3 nas prateleiras. Acabe cada módulo separado.', show: null, hi: [], parts: [] },
    { t: 'No local: soco e corpo', where: 'local', d: 'Tire a medida do rodapé: o recuo de trás aceita até 110 de altura por 20 de grossura. Nivele o soco com calços. O corpo entra em pé pela porta, de lado, sem as prateleiras, e desce em cima do soco: as 4 cavilhas sem cola acham o lugar.', show: [...SOCO, ...corpo], hi: corpo, vec: [0, 420, 0], parts: [] },
    { t: 'No local: prender na parede', where: 'local', d: 'Com o frontão ainda fora, o vão de cima fica livre para a furadeira. Fure a 290 do meio, para cada lado, e a 1870 do chão, pelo fundo e pela travessa até a parede. Bucha de 8 e parafuso de 80, com tapa-furo na cabeça. Não use a estante sem isso: vazia ou cheia, ela tomba se alguém puxar pela prateleira.', show: [...SOCO, ...corpo], hi: [], parts: [] },
    { t: 'No local: frontão', where: 'local', d: 'Entra pela frente, em duas pessoas, e apoia nos ombros das pilastras. Prenda com 4 cantoneiras por dentro do vão de cima, entre o painel e o teto, e 2 por cima do tampo, atrás dos montantes.', show: [...SOCO, ...corpo, ...FR], hi: FR, vec: [0, 0, 420], parts: [] },
    { t: 'No local: torres e prateleiras', where: 'local', d: 'As torres descem em cima dos torreões e levam 2 cantoneiras cada, por trás. Ponha os pinos nas alturas marcadas e as 4 prateleiras: entre com uma ponta uns 200 mais alta e deite depois de passar pelas pilastras e pelas ripas.', show: null, hi: [...TO, ...PR], mv: { torre: [0, 220, 0], cornijaT: [0, 220, 0], prat1: [0, 0, 420], prat2: [0, 0, 420], prat3: [0, 0, 420], prat4: [0, 0, 420] }, parts: [] }
  ];
  const STEP = {};
  steps.forEach((s, i) => s.parts.forEach(n => (STEP[n] = i + 1)));

  const CNC = 'CNC terceirizada, retoque à mão';
  const carving = {
    rend: { n: 42, t: 'Rendilhado com 3 ogivas', who: CNC,
      nums: [['44 mm', 'de grossura, vazado de lado a lado nas ogivas e nos triângulos'], ['12 a 14 mm', 'de largura na face dos filetes entre as ogivas (17, no mínimo, de um vazado ao outro): o ponto mais fraco do móvel']], rel: 'É o da direita. Para o da esquerda, mande espelhar. Preto é furo que atravessa.',
      faithful: 'os 3 vãos (0,2 a 0,6 mm de diferença), os triângulos (0,5 a 0,9 mm) e as bordas de cima e de baixo (até 0,35 mm).', approx: 'usei o lado mais limpo do modelo e espelhei. As costas são retas: no modelo elas variam uns 10 mm. O canto de dentro dos vãos fica com raio de 1,5, da fresa de 3; quina viva, só no formão. A faixa, o trilho e o encontro dos arcos são rampas suaves no modelo: a linha marca o meio delas e pode variar uns 2 mm. Os riscos finos da foto, em cima dos arcos, são pintura: no relevo o arco é redondo. A mancha cinza atrás da primeira ogiva é defeito da textura, não é peça.' },
    nicho: { n: 43, t: 'Nicho do meio', who: CNC,
      nums: [['44 mm', 'de grossura, com o vão atravessando'], ['30 mm', 'de largura no vão']], rel: 'A peça é igual dos dois lados.',
      faithful: 'o vão e as molduras em volta, com 0,3 a 0,4 mm de diferença.', approx: 'as duas metades são iguais no desenho; no modelo mudam menos de 1 mm. As costas são retas.' },
    ogivaL: { n: 46, t: 'Ogiva do lado', who: CNC,
      nums: [['38 mm', 'de fundo no vão e nos triângulos'], ['6 mm', 'de madeira que sobra atrás']], rel: 'É a da direita; espelhe para a da esquerda. O canto de 18 × 36 no alto fica atrás da cornija da torre: sai liso.',
      faithful: 'o vão e as molduras (0,3 a 0,4 mm), os triângulos (0,5 a 0,6 mm) e a borda de cima (0,7 mm).', approx: 'a borda de baixo segue a curva do meu arco, até 1 mm longe do modelo. No modelo o fundo é um painel mais para trás; aqui ele faz parte da peça.' },
    torreao: { n: 34, t: 'Torreão com nicho', who: CNC,
      nums: [['22,5 mm', 'de fundo no nicho'], ['21 mm', 'de madeira que sobra atrás']], rel: 'O mesmo relevo serve para os dois. As molduras dos lados saem na tupia, com o bloco deitado.',
      faithful: 'o nicho em dois degraus e as molduras de cima e de baixo.', approx: 'as duas metades são iguais, e as molduras dos lados repetem o perfil da frente.' },
    torre: { n: 50, t: 'Torre', who: CNC + ', em 4 faces',
      nums: [['4,5 mm', 'de fundo no triângulo e nas janelinhas'], ['47 mm', 'do meio até a face: o relevo tem só a metade da frente']], rel: 'Uma face só: vire o bloco de 90° em 90° e repita nas 4.',
      faithful: 'as alturas, as larguras de cada degrau e a inclinação da ponta.', approx: 'as 4 faces são iguais. As janelinhas do modelo têm de 1 a 4 mm de fundo; aqui todas têm 4,5, para fazer sombra. A pontinha termina com 1 a 2 mm: mais fina que isso ela quebra.' },
    arco: { n: 40, t: 'Arco, metade', who: 'serra de fita e tupia com rolamento', wide: true,
      nums: [['49 mm', 'de largura no pé do arco'], ['67 mm', 'de largura no meio da curva']],
      faithful: 'as duas curvas, medidas de lado a lado e desenhadas com até 1,1 mm de diferença.', approx: 'as duas metades são iguais. A faixa alarga do pé para o alto, então o perfil não sai em uma passada: a borda de fora e a de dentro saem com rolamento, e o miolo termina na raspilha. As emendas das aduelas não existem no modelo.' },
    cume: { n: 44, t: 'Cumeeira', who: 'serra de fita e tupia',
      nums: [['64 mm', 'de fundura, em 2 tábuas de 32'], ['19 mm', 'de grossura, medida de esquadro']],
      faithful: 'a curva da descida, com até 0,8 mm de diferença.', approx: 'as duas são iguais. O recorte de trás, com 14 de fundura e 30 de altura, não existe no modelo: é para não bater na borda do tampo.' },
    mont: { n: 45, t: 'Montante e pináculos', who: 'tupia e serra',
      nums: [['49 mm', 'de altura na ponta em pirâmide'], ['57 e 48 mm', 'de altura nos pináculos soltos']],
      faithful: 'a frente do montante e as alturas de cada degrau.', approx: 'de lado, as pontas do modelo são chatas, como recorte de tábua. Aqui todas são pirâmides de 4 lados. O molde vale para os montantes, os 8 pináculos pequenos e o do meio.' },
    pilastra: { n: 27, t: 'Perfil da pilastra', who: 'tupia',
      nums: [['Raio 22', 'na meia-coluna do lado do vão'], ['43 mm', 'no ombro do alto, onde apoia o frontão']],
      faithful: 'as larguras embaixo e em cima, a meia-coluna e o friso.', approx: 'a meia-coluna do modelo é um pouco achatada; aqui ela é um arco só, de raio 22: desbaste na tupia e acerte na raspilha, pelo molde.' },
    coluna: { n: 32, t: 'Colunas, bases e capitéis', who: 'tupia (fuste) e torno (bases e capitéis)',
      nums: [['30 mm', 'de diâmetro no fuste, igual de ponta a ponta'], ['40 e 43 mm', 'de diâmetro na base e no capitel']],
      faithful: 'os diâmetros e as alturas de cada anel, medidos no modelo.', approx: 'no modelo o capitel abre até 48; aqui vai até 43, para sair do pau de 44. No molde estão os perfis da base e do capitel, para conferir no torno.' },
    pedestal: { n: 30, t: 'Pedestal das colunas', who: 'tupia',
      nums: [['31 mm', 'de altura na moldura de baixo'], ['20 mm', 'de fundo no rebaixo de trás, que veste a pilastra']],
      faithful: 'as molduras da frente e a largura do miolo.', approx: 'os dois lados repetem o perfil da frente. O rebaixo de trás não existe no modelo. As molduras saem com fresas comuns, em várias passadas.' },
    perfilB: { n: 28, t: 'Moldura da base', who: 'tupia', wide: true,
      nums: [['44 mm', 'de grossura na da frente'], ['26 mm', 'de grossura na do lado']],
      faithful: 'os dois perfis: o da frente e o do lado são diferentes no modelo, e aqui também.', approx: 'as costas são retas, para encostar no piso e no quadro.' },
    perfilR: { n: 21, t: 'Moldura do quadro da lateral', who: 'tupia', wide: true,
      nums: [['8 mm', 'de grossura no friso, onde vai o pino'], ['5 mm', 'de madeira no ponto mais fino da cava']],
      faithful: 'a largura de 47 e o desenho do perfil.', approx: 'a cava é menos funda que no modelo, para sobrarem 5 mm. A moldura de baixo do modelo tem só 35 de largura; aqui as 4 têm 47.' },
    ogiva: { n: 24, t: 'Moldura da ogiva da lateral', who: 'serra de fita e tupia', wide: true,
      nums: [['6 mm', 'de altura sobre a almofada'], ['2 mm', 'de largura no sulco do meio']],
      faithful: 'o meio arco, com 0,2 mm de diferença por dentro e 0,8 por fora.', approx: 'as duas metades são iguais.' },
    cornija: { n: 37, t: 'Cornija do lado e da torre', who: 'tupia', wide: true,
      nums: [['23 mm', 'de avanço no alto'], ['48 e 52 mm', 'de altura na do lado e na da torre']],
      faithful: 'o perfil, medido no meio do lado.', approx: 'a cornija da torre usa o mesmo perfil, com 3 mm a mais embaixo e 1 em cima. O recorte de 16 × 25 não existe no modelo: é para a ogiva do lado passar.' },
    soco: { n: 3, t: 'Recortes do soco', who: 'serra de fita',  wide: true,
      nums: [['36,5 mm', 'de altura no arco da lateral'], ['32 mm', 'de recuo no recorte do pé da frente']],
      faithful: 'o arco de baixo e o recorte do pé, com até 0,6 mm de diferença.', approx: 'as duas metades do arco são iguais. O recuo de 20 atrás, para o rodapé, não existe no modelo.' }
  };
  // O que ficou diferente do modelo: [onde, quanto, por quê]
  const stretch = [
    ['Altura e largura', 'uma escala só, até 2200 de altura e 1019 de largura', 'Cresceu por igual: nenhum arco, ogiva ou moldura foi deformado de frente.'],
    ['Fundura', '47 mm a menos: de 519 para 472', 'Mexi só nos trechos lisos da lateral: tirei 33 atrás e 7 e 8 nas duas folgas entre a moldura e a ogiva, e o meio da ogiva ganhou 1 (33 + 7 + 8 − 1 = 47). Molduras, colunas e frontão não mudaram.'],
    ['Laterais', 'ocas, com 119 de grossura', 'O modelo é cheio por dentro. Aqui são 18 da lateral de dentro + 81 de vão + 20 do quadro.'],
    ['Costas', 'lisas, em chapa de 15, com 20 de recuo da parede', 'O modelo tem costas com relevo. Você aprovou costas lisas, porque a estante fica encostada. O fundo fica 14 mm mais para a frente.'],
    ['Ripas do fundo', 'a 119 do meio, dos dois lados', 'No modelo elas estão a 101 de um lado e a 112 do outro. Aqui dividem o fundo em 3 partes iguais.'],
    ['Moldura de baixo da lateral', '47 de largura (modelo: 35)', 'Para a meia-esquadria fechar em 45° nos 4 cantos.'],
    ['Cava da moldura da lateral', 'mais rasa: sobram 5 mm de madeira', 'Na fundura do modelo a moldura ficaria fina demais e quebraria.'],
    ['Capitéis', '43 de diâmetro (modelo: até 48)', 'Saem de um pau de 44, de tábua comum.'],
    ['Frontão', 'arco e montantes 5 a 10 mm mais para a frente', 'Para as peças saírem de 2 tábuas de 32 ou de uma de 44.'],
    ['Ogiva do lado', '348 de altura, com 6 de fundo na própria peça', 'No modelo o fundo é um painel solto, mais para trás. Aqui ele tapa o oco da lateral. Na divisão que você aprovou ela tinha 353: a curva do arco só deixa 348.'],
    ['Nicho, pedestal e moldura em pé', '183, 135 e 1688', 'Na divisão que você aprovou eram 242, 132 e 1684. O nicho encurtou porque a cumeeira passa por cima dele; os outros dois são o acerto do encaixe.'],
    ['Pináculos', 'pirâmides de 4 lados', 'De lado, no modelo, eles são chatos.'],
    ['Encaixes e furos', 'só nos desenhos com cotas', 'O 3D mostra as peças, não as espigas, cavilhas, rebaixos e emendas das tábuas.'],
    ['Peças que o 3D não mostra', 'apoio, espaçador, calço e travessa da parede', 'São internas. Aparecem nas fichas, nos cortes do conjunto e no plano de corte.']
  ];
  const CHK = { tip: 'Alta, com só 472 de fundo e cheia de peso: se alguém puxar pela prateleira de cima, ela vem. Prenda com os 2 parafusos de 80 pela travessa da parede. Em drywall, os parafusos têm que pegar no montante.' };
  return { M, MAT, parts, BOX, hardware, steps, STEP, carving, stretch, CHK };
})();
