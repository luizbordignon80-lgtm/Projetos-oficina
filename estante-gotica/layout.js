/* Distância de cada peça na vista explodida: [para fora, para cima, para a frente] em mm.
   Ajustada medindo quanto cada peça fica escondida atrás das outras (todas abaixo de 10%). */
window.LAYOUT = {
  // caixa
  lat: [880, 0, 0], piso: [0, -300, 0], teto: [0, 370, 0], fundo: [0, -80, -1120], mjE: [-120, -300, -800], mjD: [0, -300, -800],
  ripaF: [680, 0, 40], ripaT: [720, 0, -60], ripaB: [700, -120, 0],
  prat1: [0, 185, 1200], prat2: [0, 185, 1200], prat3: [0, 185, 1200], prat4: [0, 185, 1200], prat5: [0, 185, 1200],
  // frente
  pil: [1830, 0, 100], pedestal: [2030, -230, 160], base1: [2010, -140, 160], base2: [2050, -140, 160], fuste: [2030, -60, 160],
  capitel1: [2010, 20, 160], capitel2: [2050, 20, 160], torreao: [2030, 110, 160], mbF: [0, -340, 500],
  // laterais de fora
  qF: [1050, 0, 60], qT: [1050, 0, -50], qC: [1050, 80, 0], qB: [1050, -130, 0], almof: [1240, 0, 0], mrV: [1390, 0, 0], mrH1: [1390, -50, 0], mrH2: [1390, 50, 0],
  ogV: [1530, 0, 0], ogA1: [1560, 110, -90], ogA2: [1560, 110, 70], ogH: [1530, -50, 0], mbL: [1210, -230, 0],
  // soco
  peF: [300, -450, 240], socoF: [0, -450, 400], socoL: [470, -450, 0], socoT: [0, -580, -200],
  // tampo
  tampo: [0, 470, 0], bordaT: [0, 470, 120], cornijaL: [700, 340, -120], cornijaT: [960, 330, 200], torre: [960, 450, 200],
  // frontão
  painel: [0, 970, 0], arco: [510, 760, 300], nicho: [0, 1174, 300], rend: [440, 960, 300], cume: [240, 1200, 300], mont: [680, 930, 300], ogivaL: [880, 880, 300],
  pin1: [350, 1290, 300], pin2: [290, 1290, 300], pin3: [250, 1290, 300], pin4: [740, 1040, 300], pinM: [0, 1240, 300]
};
