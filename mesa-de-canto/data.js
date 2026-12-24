/* Dados do projeto da mesa de canto: medidas, peças, ferragens, entalhes e montagem.
   Todas as medidas em milímetros. x = largura (+ direita), y = altura (do chão), z = profundidade (+ frente).
   Tudo o que é moldurado, entalhado ou borda à vista em cedro rosa; centro do tampo e fundo em sarrafeado de currupixá 18 mm. */
window.PROJ = (() => {
  const M = {
    W: 594, D: 594, H: 600,                     // tampo 594 × 594, altura total 600
    shell: 598,                                 // de uma concha à outra: 2 mm para fora do tampo de cada lado
    knee: 591,                                  // de joelho a joelho, igual nos dois sentidos
    yBase: 515, yMold: 575,                     // alto da perna e da saia; alto da moldura cavada
    open: 434, inner: 510                       // vão do quadro do tampo; vão entre as costas das saias
  };

  // kind: chapa ou tabua. Cedro: tábua bruta; a espessura final sai aplainada (sobra para o desengrosso).
  const MAT = {
    S18: { name: 'Sarrafeado de currupixá 18 mm', short: 'Sarraf. 18', color: '#b86a3c', kind: 'chapa', T: 18, dens: 480 },
    C50: { name: 'Cedro rosa, tábua de 5 cm', short: 'Cedro 5', color: '#5e2a1c', kind: 'tabua', T: 44, rough: 50, dens: 530 },
    F: { name: 'Ferragem', short: 'Ferragem', color: '#55616b', kind: 'ferragem' }
  };

  // Cada peça: n = número do balão; L = comprimento (sentido do veio), W = largura, T = espessura (medidas finais).
  // mesh = pedaços do modelo 3D desta peça (o primeiro leva o balão). cuts = o que cortar (medida final; a sobra de aplainar é somada no plano de corte).
  // dm3 = volume de uma peça pronta, já entalhada, medido no modelo cortado (para o peso real).
  const c = (qty, L, W, T, mat, label) => ({ qty, L, W, T, mat, label });
  const parts = [
    // ---------- BASE ----------
    { n: 1, id: 'perna', name: 'Perna cabriolé', grp: 'Base', mat: 'C50', qty: 4, L: 515, W: 88, T: 88, mesh: ['perna_FD', 'perna_FE', 'perna_TE', 'perna_TD'], carved: 'joelho',
      cuts: [c(8, 515, 88, 44, 'C50', '2 tábuas por perna, coladas face com face')], dm3: 1.427, grain: 'Em pé, no comprimento da perna.', how: 'Bloco de 2 tábuas · fita e entalhe',
      note: 'Bloco de 88 × 88 colado de 2 tábuas de 44, com o veio das duas em pé e os anéis em sentidos contrários. São 2 pernas direitas e 2 esquerdas, espelhadas: marque o molde nas 2 faces de fora de cada bloco antes de serrar. Faça os 2 furos da espiga com o bloco ainda quadrado, nas 2 faces de dentro: 12 × 32, a 9 mm do topo e a 19,5 mm da face de fora, com 22 de fundo. A espiga atravessa a orelha (20) e entra 20 na perna: sobram 2 mm para a cola. No modelo, o canto de dentro da perna é arredondado junto do fundo; no móvel real ele é vivo, e isso fica escondido por baixo.' },
    { n: 2, id: 'orelha', name: 'Orelha da perna', grp: 'Base', mat: 'C50', qty: 8, L: 62, W: 40, T: 20, mesh: ['orelha_FD1', 'orelha_FD2', 'orelha_FE1', 'orelha_FE2', 'orelha_TE1', 'orelha_TE2', 'orelha_TD1', 'orelha_TD2'],
      cuts: [c(8, 62, 40, 20, 'C50', '2 por perna; aproveite a sobra da tábua')], dm3: 0.041, grain: 'Em pé, igual ao da perna onde cola.', how: 'Colada na perna · entalhe junto',
      note: 'Bloquinho colado no alto da perna, um de cada lado, com o veio no mesmo sentido: por isso pode colar a face inteira, sem parafuso. A espiga da saia passa por dentro dele: abra o furo de 12 × 32, de lado a lado, antes de colar, e na cola passe um taquinho de 12 × 32 pelos dois furos para eles ficarem na mesma linha (tire antes de secar). Só depois de colado se dá a curva que emenda a perna na saia: 50 mm de altura no lado da saia e 58 no lado da perna. A orelha tem 62 de altura e o reto da perna 58: os 4 mm que sobram embaixo saem nessa curva. O furo não aparece no 3D, só no desenho.' },
    { n: 3, id: 'saia', name: 'Saia com concha entalhada', sh: 'Saia com concha', grp: 'Base', mat: 'C50', qty: 4, L: 455, W: 101, T: 44, mesh: ['saia_F', 'saia_D', 'saia_T', 'saia_E'], carved: 'saia',
      cuts: [c(4, 455, 101, 44, 'C50')], dm3: 0.882, grain: 'Deitado, no comprimento da saia.', how: 'Espiga nas pontas · concha na própria peça',
      note: 'De ombro a ombro tem 375 mm: 591 − 2 × (88 da perna + 20 da orelha). Com 2 espigas de 40 dá 455. Espiga de 40 × 32 × 12 de espessura, a 9 mm da borda de cima: atravessa a orelha (20) e entra 20 na perna, num furo de 22 de fundo. A concha é entalhada na própria saia, que por isso tem 44 de espessura e 101 de altura; fora da concha a saia fica com uns 35 de espessura e de 45 a 70 de altura, e o resto sai na serra de fita. As 4 são iguais.' },

    // ---------- TAMPO ----------
    { n: 4, id: 'moldura', name: 'Moldura cavada', grp: 'Tampo', mat: 'C50', qty: 4, L: 582, W: 60, T: 36, mesh: ['moldura_F', 'moldura_D', 'moldura_T', 'moldura_E'], carved: 'perfilM',
      cuts: [c(4, 582, 60, 36, 'C50')], dm3: 0.642, grain: 'Deitado, no comprimento.', how: 'Perfil na tupia · meia-esquadria',
      note: 'Fica entre a base e o tampo, de 515 a 575 mm do chão. 582 é a medida de ponta a ponta por fora, com meia-esquadria de 45° nas duas pontas. Passe o perfil na tábua comprida e corte as meias-esquadrias depois. Atrás é reta: 582 − 2 × 36 = 510 de vão por dentro, o mesmo vão entre as costas das saias.' },
    { n: 5, id: 'quadro', name: 'Quadro do tampo', grp: 'Tampo', mat: 'C50', qty: 4, L: 594, W: 80, T: 25, mesh: ['quadro_F', 'quadro_D', 'quadro_T', 'quadro_E'], carved: 'perfilQ',
      cuts: [c(4, 594, 80, 25, 'C50')], dm3: 0.942, grain: 'Deitado, no comprimento.', how: 'Perfil na tupia · canal 6 × 10 · meia-esquadria',
      note: 'Meia-esquadria de 45° com 2 cavilhas 8 × 40 por canto. Canal de 6 de largura × 10 de fundo na borda de dentro, a 9 mm da face de baixo, para a lingueta do centro. Vão por dentro: 594 − 2 × 80 = 434. No modelo a largura varia de 79 a 83 mm de um lado para o outro; aqui os 4 lados têm 80, para a meia-esquadria fechar em 45°.' },
    { n: 6, id: 'centro', name: 'Centro do tampo', grp: 'Tampo', mat: 'S18', qty: 1, L: 452, W: 452, T: 18, mesh: ['centro'],
      cuts: [c(1, 452, 452, 18, 'S18')], dm3: 3.486, grain: 'Veio da capa da esquerda para a direita, para quem olha de frente.', how: 'Lingueta 6 × 9 em volta · tingido escuro',
      note: 'Vão de 434 + 2 linguetas de 9 = 452. A lingueta tem 6 de espessura: tire 6 por cima e 6 por baixo da chapa de 18. O canal tem 10 de fundo e a lingueta 9: sobra 1 mm de folga em volta. O centro fica 4 mm mais baixo que o quadro, como no modelo, e a borda da chapa fica escondida no canal. Tinja e envernize antes de fechar o quadro em volta dele, mas deixe sem verniz o meio de cada lingueta, onde vai o ponto de cola.' },

    // ---------- FUNDO E UNIÃO ----------
    { n: 7, id: 'fundo', name: 'Fundo de fechamento', grp: 'Fundo e união', mat: 'S18', qty: 1, L: 508, W: 508, T: 18, mesh: ['fundo'],
      cuts: [c(1, 508, 508, 18, 'S18')], dm3: 4.479, grain: 'Igual ao do centro: da esquerda para a direita.', how: 'Recorte de 48 × 48 nos 4 cantos',
      note: 'Vão entre as costas das saias 510 − 2 de folga = 508. Recorte de 48 × 48 em cada canto para passar pelas pernas (1,5 mm de folga). Fica de 476 a 494 mm do chão, 5 mm para dentro da borda de baixo da saia: não aparece de lado. Trava o esquadro da base e esconde tacos e cantoneiras. É a última peça a entrar, por baixo, com 8 parafusos: 8 furos de 4 mm, a 14 mm da borda, escareados para a cabeça ficar rente.' },
    { n: 8, id: 'taco', name: 'Taco de união', grp: 'Fundo e união', mat: 'C50', qty: 8, L: 80, W: 80, T: 30, mesh: [],
      cuts: [c(8, 80, 80, 30, 'C50', 'aproveite a sobra da tábua')], grain: 'Deitado, igual ao da saia e da moldura onde cola.', how: 'Cola e 5 parafusos',
      note: 'Dois por lado, com o meio a 110 mm do meio da saia, de 494 a 574 mm do chão. Junta a base com o tampo por dentro: 21 mm colados na saia e 59 na moldura cavada. O veio vai deitado como nas duas, então pode colar. Leva 5 parafusos 4,0 × 40: 2 para a moldura e 2 para a saia, em furos de 4 mm de lado a lado, e 1 que vem do fundo, por baixo. Para esse, faça só um furo-guia de 2,5 mm com 22 de fundo: num furo de 4 a rosca não pega.' }
  ];

  // Ferragens e consumíveis. F = número da ferragem desenhada no 3D. A soma dos lugares bate com a quantidade.
  const hardware = [
    { id: 'parafuso40', F: 'F1', name: 'Parafuso 4,0 × 40 mm, cabeça chata', qty: 40, unit: 'un', where: 'Tacos na moldura cavada (16), tacos nas saias (16) e fundo nos tacos, por baixo (8). Na moldura e na saia: 30 no taco + 10 na peça da frente.' },
    { id: 'cantoneira', F: 'F2', name: 'Cantoneira de aço 1 × 1 pol. (25 mm), 1 furo por aba', qty: 8, unit: 'un', where: 'Por dentro, 2 por lado, a 178 mm do meio: prendem o quadro do tampo em cima da moldura cavada, junto com a cola. É a de 2 furos que as lojas vendem por unidade.' },
    { id: 'parafuso12', F: 'F3', name: 'Parafuso 3,5 × 12 mm, cabeça chata', qty: 16, unit: 'un', where: 'Cantoneiras, 1 furo em cada aba: no quadro do tampo (8) e na moldura cavada (8). Curto de propósito: ali a moldura tem 20 mm e logo abaixo afina para 15; parafuso comprido sairia na face.' },
    { id: 'cavilha8', F: 'F4', name: 'Cavilha 8 × 40 mm', qty: 8, unit: 'un', where: 'Meias-esquadrias do quadro do tampo: 2 por canto, a 30 e a 58 mm da borda de fora, no meio da espessura.' },
    { id: 'feltro', name: 'Feltro adesivo redondo, 38 mm', qty: 4, unit: 'un', where: 'Um embaixo de cada perna, recortado no tamanho da base do pé (uns 18 mm).' },
    { id: 'colaPVA', name: 'Cola PVA para madeira', qty: 0.5, unit: 'kg', where: 'Blocos das pernas, orelhas, espigas, tacos, meias-esquadrias e moldura no quadro.' },
    { id: 'tingidor', name: 'Tingidor nogueira', qty: 0.5, unit: 'L', where: 'Todo o cedro e as faces à vista do sarrafeado (≈ 2 m²); o centro leva uma demão a mais, para ficar mais escuro.' },
    { id: 'seladora', name: 'Seladora para madeira', qty: 0.9, unit: 'L', where: '2 demãos em tudo o que fica à vista (≈ 2 m²).' },
    { id: 'thinner', name: 'Thinner para a seladora', qty: 0.9, unit: 'L', where: 'Diluir a seladora e limpar a pistola.' },
    { id: 'vernizPU', name: 'Verniz PU fosco (parte A)', qty: 0.6, unit: 'L', where: '2 demãos de acabamento (≈ 2 m²); 3 no tampo.' },
    { id: 'catalisador', name: 'Catalisador do verniz PU (parte B)', qty: 0.3, unit: 'L', where: 'Misturar na hora: 1 parte para 2 de verniz. Sem ele o PU não seca.' },
    { id: 'diluentePU', name: 'Diluente para PU', qty: 0.4, unit: 'L', where: 'Acertar o ponto do verniz na pistola e limpar depois. Não use thinner comum no PU.' },
    { id: 'lixa', name: 'Lixa para madeira 225 × 275 (grãos 120, 180, 220, 320)', qty: 12, unit: 'folha', where: '3 de cada grão.' }
  ];

  // Passo a passo. show = pedaços do modelo visíveis (null = todos); hi = pedaços que entram nesse passo;
  // vec = caminho do conjunto quando ele entra inteiro (mm).
  const of = n => parts.find(p => p.n === n).mesh;
  const MOD = { pernas: of(1), orelhas: of(2), saias: of(3), moldura: of(4), quadro: of(5), centro: of(6), fundo: of(7) };
  const cum = (...k) => k.flatMap(x => MOD[x]);
  const steps = [
    { t: 'Pernas: colar o bloco, serrar e entalhar', where: 'oficina', d: 'Cole 2 tábuas de 44 em cada bloco de 88 × 88. Ainda quadrado, abra nas 2 faces de dentro os furos das espigas, com 22 de fundo. Risque o molde nas 2 faces de fora, serre na fita e dê a forma. Confira os pares: 2 direitas e 2 esquerdas.', show: cum('pernas'), hi: MOD.pernas, parts: [1] },
    { t: 'Orelhas coladas nas pernas', where: 'oficina', d: 'Abra antes, em cada orelha, o furo de 12 × 32 de lado a lado. Cole uma de cada lado da perna, no alto, rente ao topo e à face de fora, com o veio em pé e um taquinho de 12 × 32 passando pelos dois furos, para alinhar: tire antes de a cola secar. A curva só se faz com a saia no lugar, a seco.', show: cum('pernas', 'orelhas'), hi: MOD.orelhas, parts: [2] },
    { t: 'Saias, tacos e base fechada', where: 'oficina', d: 'Cole e parafuse os 2 tacos atrás de cada saia (2 parafusos de 40 em cada). Cole primeiro a frente e a parte de trás, cada uma com 2 pernas; depois junte as duas com as saias dos lados. Confira o esquadro pela diagonal e emende a curva da orelha com a saia.', show: cum('pernas', 'orelhas', 'saias'), hi: MOD.saias, mv: { saia: [230, 0] }, parts: [3, 8] },
    { t: 'Quadro do tampo em volta do centro', where: 'oficina', d: 'Na bancada, à parte. Tinja e envernize o centro antes, sem passar verniz no meio das linguetas, onde vai a cola. Encaixe a lingueta no canal, com um ponto de cola só no meio de cada lado, e feche as meias-esquadrias com cola e 2 cavilhas por canto.', show: cum('centro', 'quadro'), hi: cum('centro', 'quadro'), mv: { quadro: [130, 0], centro: [0, 0] }, parts: [5, 6] },
    { t: 'Moldura cavada embaixo do tampo', where: 'oficina', d: 'Com o tampo virado na bancada, cole os 4 lados em meia-esquadria na face de baixo do quadro e prenda por dentro com as 8 cantoneiras e os 16 parafusos de 12. Sobram 6 mm do quadro para fora da moldura, em volta.', show: cum('centro', 'quadro', 'moldura'), hi: MOD.moldura, mv: { moldura: [80, -190] }, dir: [0.42, -0.5, 0.76], parts: [4] },
    { t: 'Base no tampo', where: 'oficina', d: 'Tudo de cabeça para baixo na bancada: a base entra com os 8 tacos por dentro da moldura cavada, até a perna e a saia encostarem nela. Prove antes a seco: se algum taco entrar apertado, plaine um pouco a parte de cima dele. Passe cola no taco e aperte 2 parafusos de 40 em cada, por dentro. Entre um taco e o da frente há 450 mm: a parafusadeira cabe.', show: cum('pernas', 'orelhas', 'saias', 'centro', 'quadro', 'moldura'), hi: cum('pernas', 'orelhas', 'saias'), vec: [0, -230, 0], dir: [0.42, -0.34, 0.84], parts: [] },
    { t: 'Fundo, por baixo', where: 'oficina', d: 'Ainda de cabeça para baixo: o fundo desce entre as saias, apoia nos 8 tacos e leva 1 parafuso de 40 em cada um, com a cabeça escareada, rente à chapa. É a última peça: depois dela, cantoneiras e tacos não aparecem mais.', show: cum('pernas', 'orelhas', 'saias', 'centro', 'quadro', 'moldura', 'fundo'), hi: MOD.fundo, vec: [0, -330, 0], dir: [0.42, -0.34, 0.84], parts: [7] },
    { t: 'Acabamento', where: 'oficina', d: 'Lixa 120, 180 e 220. Tingidor nogueira, 2 demãos de seladora com lixa 320 entre elas e verniz PU fosco: 2 demãos, 3 no tampo. Cole os feltros quando o verniz estiver curado.', show: null, hi: [], parts: [] },
    { t: 'No local: pôr no canto', where: 'local', d: 'A mesa vai inteira, coberta, e passa em qualquer porta. Ponha no lugar e veja se os 4 pés assentam; se o piso for torto, engrosse o feltro do pé que ficou no ar. Não precisa prender na parede.', show: null, hi: [], parts: [] }
  ];
  const STEP = {};
  steps.forEach((s, i) => s.parts.forEach(n => (STEP[n] = i + 1)));

  // Entalhes e perfis: n = peça. A ordem é a da página.
  const carving = {
    saia: { n: 3, t: 'Saia com concha', who: 'CNC terceirizada, retoque à mão', wide: true,
      nums: [['26 mm', 'do ponto mais alto (o botão) ao mais fundo (o arredondado de cima)'], ['18 mm', 'de madeira que sobra atrás, no ponto mais fundo']], rel: 'As 4 saias são iguais: use este mesmo relevo nas 4. As espigas das pontas não entram no mapa.',
      faithful: 'os 12 gomos, o botão, a curva de baixo e o filete, medidos no modelo e desenhados com até 1 mm de diferença.', approx: 'o lado direito e o esquerdo do desenho são iguais; no modelo mudam até 1 mm. As volutinhas e gotas da concha da frente e de trás são só pintura e ficaram de fora. O fio de uns 5 mm de altura do filete termina melhor à mão, com formão e lixa.' },
    joelho: { n: 1, t: 'Joelho com 5 sulcos em U', who: 'CNC terceirizada, com a perna a 45°', view: 'olhando a quina',
      nums: [['3 mm', 'de fundo em cada sulco'], ['6 a 8 mm', 'de largura em cada cordão entre os sulcos']], rel: 'Visto de quina, a 45°: a perna vai num berço em V. O mapa para em 40 mm de fundo: o que passa disso, nos lados, sai antes, na forma da perna.',
      faithful: 'a posição e a largura dos sulcos em U, tiradas das duas pernas da frente.', approx: 'os dois lados do desenho são iguais; no modelo um lado é até 1,5 mm mais largo. O corte F–F mostra os cordões redondos por igual. O molde já vem aberto para o papel dobrar na quina: confira no bloco depois de dar a curva do joelho.' },
    voluta: { n: 1, t: 'Voluta do pé', who: 'à mão', view: 'olhando a quina',
      nums: [['6 mm', 'de altura da voluta sobre a canela'], ['6 mm', 'de largura do filete que desce pela perna']], rel: 'A voluta é entalhada à mão: este mapa serve só para conferir as alturas. Aqui aparece a perna do modelo, com os dois lados um pouco diferentes.',
      faithful: 'o caminho do filete, a volta da voluta e as alturas.', approx: 'desenhei o lado mais limpo do modelo e espelhei. No modelo as duas volutas não são iguais: uma é uns 2 mm mais larga. A base do pé ficou chata, com 18 mm, para receber o feltro; no modelo ela é arredondada.' },
    perna: { n: 1, t: 'Perna: molde da curva', who: 'serra de fita e grosa',
      nums: [['41 mm', 'na canela, a 100 do chão'], ['88 mm', 'no joelho: usa o bloco inteiro']],
      faithful: 'a silhueta, que é a média das 4 pernas do modelo; elas diferem menos de 0,5 mm entre si.', approx: 'a mesma curva serve para as duas faces de fora. No modelo a face do lado fica mais para fora que a da frente: uns 4 mm no joelho, uns 10 na canela e até 13 no pé. Aqui as duas são iguais, e a mesa mede 591 de joelho a joelho nos dois sentidos.' },
    perfilM: { n: 4, t: 'Perfil da moldura cavada', who: 'tupia', wide: true,
      nums: [['20,5 mm', 'de fundo da cava'], ['15,5 mm', 'de madeira no ponto mais fino']],
      faithful: 'o perfil inteiro, medido no meio do lado da frente.', approx: 'as costas são retas; no modelo essa face não aparece, porque ele é cheio por dentro.' },
    perfilQ: { n: 5, t: 'Perfil do quadro do tampo', who: 'tupia', wide: true,
      nums: [['14,5 mm', 'de largura do perfil na borda de fora'], ['6 × 10 mm', 'canal na borda de dentro']],
      faithful: 'a borda moldurada e o arredondado de dentro.', approx: 'a largura: no modelo varia de 79 a 83 mm, aqui é 80 nos 4 lados. O canal não existe no modelo, foi desenhado por mim.' }
  };
  // O que ficou diferente do modelo: [onde, quanto, por quê]
  const stretch = [
    ['Nada foi esticado', 'uma escala só: 600 mm de altura', 'A mesa inteira cresceu por igual. Nenhum entalhe, curva ou moldura foi deformado.'],
    ['Largura do quadro do tampo', '80 mm nos 4 lados (modelo: 79 a 83)', 'Para a meia-esquadria fechar em 45° nos 4 cantos.'],
    ['Vão do centro do tampo', '434 × 434 (modelo: 428 × 436)', 'Sai da conta 594 − 2 × 80.'],
    ['Joelho a joelho', '591 nos dois sentidos (modelo: 583 e 591)', 'As 4 pernas usam o mesmo molde nas duas faces. Olhando de lado, a perna fica mais para dentro que no modelo: 4 mm no joelho, uns 10 na canela e até 13 no pé.'],
    ['Costas da saia e da moldura', 'retas, a 255 mm do meio', 'O modelo é cheio por dentro. A saia fica com 44 mm na concha e a moldura com 36 em cima.'],
    ['Base do pé', 'chata, com uns 18 mm', 'No modelo é redonda e só encosta num ponto. Chata ela assenta e recebe o feltro.'],
    ['Furos, canais e emendas', 'só nos desenhos com cotas', 'O 3D mostra as espigas e a lingueta, mas não os furos, o canal do quadro nem a emenda do bloco da perna.'],
    ['Conchas da frente e de trás', 'sem as volutinhas pintadas', 'No modelo elas são só mancha na textura, sem relevo. As 4 conchas ficam iguais.']
  ];
  const CHK = { tip: 'A base dos pés vai até 282 mm do meio e o tampo só passa 15 mm dela: seriam precisos mais de 100 kg bem na beirada para a mesa vazia levantar. Empurrada pelo alto, ela escorrega no feltro antes de virar. Com criança pequena em casa, ponha o abajur no meio.' };
  return { M, MAT, parts, hardware, steps, STEP, carving, stretch, MOD, CHK };
})();
