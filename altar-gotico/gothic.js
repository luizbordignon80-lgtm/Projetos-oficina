/* Entalhes góticos traçados a compasso.
   Cada desenho é feito só de círculos, arcos e retas, com centros e raios exatos, seguindo as
   construções de "A Geometria do Gótico" (Lição 5 arcos, Lição 8 fólios, Lição 9 arcos lobados,
   Lição 10 janela de duas lancetas). Medidas em mm; origem no canto de cima à esquerda do desenho,
   y para baixo. Daqui saem o molde A4 (traço exato), o mapa de relevo da CNC e a textura do 3D. */
window.Gothic = (() => {
  const TAU = Math.PI * 2, S3 = Math.sqrt(3);
  const ang = (c, p) => Math.atan2(p[1] - c[1], p[0] - c[0]);
  const norm = a => ((a % TAU) + TAU) % TAU;
  // medidas: até 100 mm com 1 casa (o compasso pega), acima disso de meio em meio milímetro
  const f1 = v => (Math.abs(v) < 100 ? Math.round(v * 10) / 10 : Math.round(v * 2) / 2).toLocaleString('pt-BR');

  // ---------- primitivas: cada forma é um caminho fechado (lista de comandos) ----------
  // ['M',x,y] ['L',x,y] ['A',cx,cy,r,a0,a1,ccw] ['Z']
  const arcVia = (c, r, p0, p1, aVia) => { const a0 = ang(c, p0), a1 = ang(c, p1); return ['A', c[0], c[1], r, a0, a1, !(norm(aVia - a0) < norm(a1 - a0))]; };
  const arcMinor = (c, r, p0, p1) => { const a0 = ang(c, p0), a1 = ang(c, p1); return ['A', c[0], c[1], r, a0, a1, norm(a1 - a0) > Math.PI]; };
  const circle = (x, y, r) => [['M', x + r, y], ['A', x, y, r, 0, TAU, false], ['Z']];
  const rect = (x0, y0, x1, y1) => [['M', x0, y0], ['L', x1, y0], ['L', x1, y1], ['L', x0, y1], ['Z']];
  const poly = pts => [['M', ...pts[0]], ...pts.slice(1).map(p => ['L', ...p]), ['Z']];
  // interseção de dois círculos
  function cc(c1, r1, c2, r2) {
    const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const mx = c1[0] + a * dx / d, my = c1[1] + a * dy / d;
    return [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]];
  }
  // Fólio de n lóbulos (Lição 8): centros a d do centro, raio rho; os arcos vizinhos se cortam nas cúspides.
  // Com d = rho = R/2 é a "regra do meio raio" (semicírculos sobre os lados do polígono).
  function foil(cx, cy, n, d, rho, rot = 0) {
    const O = [], P = [];
    for (let k = 0; k < n; k++) { const a = rot + k * TAU / n; O.push([cx + d * Math.cos(a), cy + d * Math.sin(a)]); }
    for (let k = 0; k < n; k++) {
      const q = cc(O[k], rho, O[(k + 1) % n], rho);
      P.push(Math.hypot(q[0][0] - cx, q[0][1] - cy) > Math.hypot(q[1][0] - cx, q[1][1] - cy) ? q[0] : q[1]);
    }
    const ops = [['M', ...P[n - 1]]];
    for (let k = 0; k < n; k++) ops.push(arcVia(O[k], rho, P[(k + n - 1) % n], P[k], rot + k * TAU / n));
    ops.push(['Z']);
    return { ops, O, P };
  }
  // Fólio pontudo (Lição 8, Construção VI): um arco equilátero sobre cada lado do polígono de raio a.
  // Inscrito num círculo R: a = R / (cos(180/n) + √3·sen(180/n)) (quadrifólio: a = 0,518 R).
  function pointedFoil(cx, cy, n, R, rot = 0) {
    const a = R / (Math.cos(Math.PI / n) + S3 * Math.sin(Math.PI / n)), L = 2 * a * Math.sin(Math.PI / n);
    const V = k => { const t = rot + (k - 0.5) * TAU / n; return [cx + a * Math.cos(t), cy + a * Math.sin(t)]; };
    const ops = [['M', ...V(0)]], V0 = [];
    for (let k = 0; k < n; k++) {
      const p = V(k), q = V(k + 1), t = rot + k * TAU / n, e = a * Math.cos(Math.PI / n) + L * S3 / 2;
      const apex = [cx + e * Math.cos(t), cy + e * Math.sin(t)];
      ops.push(arcMinor(q, L, p, apex), arcMinor(p, L, apex, q));
      V0.push(p);
    }
    ops.push(['Z']);
    return { ops, a, L, V: V0 };
  }
  // Arco apontado: centros cl e cr na linha de nascença ys, raio R. O lado esquerdo é traçado do centro
  // da direita e vice-versa. Ombreiras retas até yb. up = false vira o arco para baixo.
  function arch(cl, cr, ys, R, yb, up = true) {
    const xl = cr - R, xr = cl + R, h = Math.sqrt(R * R - ((cr - cl) / 2) ** 2), apex = [(cl + cr) / 2, ys + (up ? -h : h)];
    const ops = [['M', xl, yb], ['L', xl, ys], arcMinor([cr, ys], R, [xl, ys], apex), arcMinor([cl, ys], R, apex, [xr, ys]), ['L', xr, yb], ['Z']];
    return { ops, apex, h };
  }
  // Arco trilobado (Lição 9, Construções IV e V): vão xL–xR dividido em 3, r = vão/3; lóbulos de baixo
  // nos pontos de divisão; o de cima em T, onde arcos de raio (R − r) a partir dos centros do arco se cortam.
  function trilobe(xL, xR, ys, cl, R, yb, up = true) {
    const w = xR - xL, r = w / 3, xm = (xL + xR) / 2, sg = up ? -1 : 1;
    const D1 = [xL + r, ys], D2 = [xR - r, ys], hT = Math.sqrt((R - r) ** 2 - (xm - cl) ** 2), T = [xm, ys + sg * hT];
    const shapes = [circle(...D1, r), circle(...D2, r), circle(...T, r), poly([D1, D2, T])];
    if (yb !== ys) shapes.push(rect(xL, Math.min(ys, yb), xR, Math.max(ys, yb)));
    return { shapes, D1, D2, T, r, hT };
  }

  // ---------- desenho ----------
  function design(id, w, h, levels) {
    return {
      id, w, h, levels, layers: [], cons: { pts: [], circ: [], arcs: [], lines: [] }, radii: [], steps: [], at: null,
      add(d, ...shapes) { this.layers.push({ d, shapes: shapes.map(s => s.ops || s) }); },
      pt(x, y, l) { this.cons.pts.push([x, y, l]); }, circ(x, y, r) { this.cons.circ.push([x, y, r]); },
      arc(c, r, p0, p1) { this.cons.arcs.push(arcMinor(c, r, p0, p1)); }, line(x0, y0, x1, y1) { this.cons.lines.push([x0, y0, x1, y1]); },
      R(label, v, what) { this.radii.push([label, v, what]); }
    };
  }

  // Janela de duas lancetas em rendilhado de placa (Lição 10), usada na almofada lateral e na porta do sacrário
  function window2(D, o) {
    const { f, t } = o, W = D.w, H = D.h, xc = W / 2;
    const A = f + o.gapSide + t, B = W - A, s = B - A, M = xc;
    const Ro = s + t, Ri = s - t / 2, hO = Math.sqrt(Ro * Ro - (s / 2) ** 2), ys = f + o.gapTop + hO;
    const yOut = H - f, ySill = H - f - 1.5 * t;
    const rl = s / 2 + t / 2, ro = s / 2 - t / 2, hc = s * Math.sqrt(5) / 4, O = [xc, ys - hc], rc = s / 4;
    const [d1, d2] = [D.levels[1], D.levels[2]];
    D.add(d1, rect(f, f, W - f, H - f));
    D.add(0, arch(A, B, ys, Ro, yOut));
    D.add(d1, arch(A, B, ys, Ri, ySill));
    D.add(0, arch(A, M, ys, rl, ySill), arch(M, B, ys, rl, ySill), circle(...O, rc + t / 2));
    D.add(d1, arch(A, M, ys, ro, ySill), arch(M, B, ys, ro, ySill), circle(...O, rc - t / 2));
    const tl = trilobe(A + t / 2, M - t / 2, ys, A, ro, ySill), tr = trilobe(M + t / 2, B - t / 2, ys, M, ro, ySill);
    const roc = rc - t / 2, fo = foil(O[0], O[1], 4, roc / 2, roc / 2, -Math.PI / 2);
    D.add(d2, ...tl.shapes, ...tr.shapes, fo);
    // medalhões dos cantos: tangentes ao alto e ao lado do fundo e ao arco mestre (por fora)
    const u = B - f, v = ys - f, b = u + v + Ro, rho = b - Math.sqrt(b * b - (u * u + v * v - Ro * Ro));
    const g = Math.max(2, t / 6), rR = rho - g, rT = rR - Math.max(4, t / 3);
    if (rT > 7) for (const sx of [-1, 1]) {
      const cx = sx < 0 ? f + rho : W - f - rho, cy = f + rho;
      D.add(0, circle(cx, cy, rR));
      D.add(d1, foil(cx, cy, 3, rT / 2, rT / 2, Math.atan2(-1, sx)));
      D.pt(cx, cy, sx < 0 ? 'E' : 'E′');
    }
    // construção
    D.line(f, ys, W - f, ys); D.line(xc, f, xc, H - f);
    D.pt(A, ys, 'A'); D.pt(B, ys, 'B'); D.pt(M, ys, 'M'); D.pt(...O, 'O');
    D.pt(...tl.T, 'T'); D.pt(...tr.T, 'T′'); D.pt(...tl.D1, ''); D.pt(...tl.D2, ''); D.pt(...tr.D1, ''); D.pt(...tr.D2, '');
    D.arc([B, ys], s, [A, ys], [xc, ys - s * S3 / 2]); D.arc([A, ys], s, [xc, ys - s * S3 / 2], [B, ys]);
    D.arc([M, ys], s / 2, [A, ys], [A + s / 4, ys - s / 2 * S3 / 2]); D.arc([A, ys], s / 2, [A + s / 4, ys - s / 2 * S3 / 2], [M, ys]);
    D.arc([B, ys], s / 2, [M, ys], [M + s / 4, ys - s / 2 * S3 / 2]); D.arc([M, ys], s / 2, [M + s / 4, ys - s / 2 * S3 / 2], [B, ys]);
    D.circ(...O, rc);
    D.R('AB (vão do arco mestre)', s, 'A e B na linha de nascença, a ' + f1(A) + ' das bordas');
    D.R('Arco mestre, linha de construção', s, 'centros A e B (arco equilátero, Lição 5)');
    D.R('Arco mestre, borda de fora', Ro, 'centros A e B');
    D.R('Arco mestre, borda de dentro', Ri, 'centros A e B');
    D.R('Lancetas, eixo da barra', s / 2, 'centros A, M e B');
    D.R('Lancetas, borda de fora / do vão', f1(rl) + ' / ' + f1(ro), 'centros A, M e B');
    D.R('Lóbulos das lancetas', tl.r, 'centros nos terços do vão e em T, ' + f1(tl.hT) + ' acima de AB');
    D.R('Óculo, eixo da barra', rc, 'centro O, ' + f1(hc) + ' acima de M');
    D.R('Óculo, borda de fora / de dentro', f1(rc + t / 2) + ' / ' + f1(rc - t / 2), 'centro O');
    D.R('Quadrifólio do óculo', roc / 2, 'centros a ' + f1(roc / 2) + ' de O, nos eixos');
    if (rT > 7) D.R('Medalhões dos cantos (E)', rR, 'trevo de raio ' + f1(rT / 2) + ', centros a ' + f1(rT / 2) + ' de E');
    D.steps.push(
      `Risque o eixo vertical no meio (${f1(xc)} da borda) e a linha de nascença AB a ${f1(ys)} do alto. Marque A e B a ${f1(A)} das bordas (AB = ${f1(s)}) e M no meio.`,
      `Arco mestre (Lição 5, arco equilátero): ponta seca em B, abra até A e risque o lado esquerdo; ponta seca em A, o lado direito. É a linha de construção. Com os mesmos centros, risque as bordas da moldura: ${f1(Ri)} por dentro (meia barra) e ${f1(Ro)} por fora: a moldura do arco mestre é 1,5 vez a barra (Lição 10: mantenha os centros, mude só o raio).`,
      `Lancetas: arcos equiláteros sobre AM e MB, com raio ${f1(s / 2)} no eixo. Bordas com os mesmos centros: ${f1(rl)} e ${f1(ro)}. A barra do meio (mainel) fica entre as duas, com ${f1(t)} de largura.`,
      `Óculo tangente (Lição 10): ponta seca em A com raio ${f1(s * 3 / 4)} e em B com o mesmo raio; os arcos se cruzam no eixo em O, ${f1(hc)} acima de M. Círculo do eixo de raio ${f1(rc)}, bordas ${f1(rc + t / 2)} e ${f1(rc - t / 2)}.`,
      `Quadrifólio do óculo (Lição 8, regra do meio raio): centros nos eixos a ${f1(roc / 2)} de O, raio ${f1(roc / 2)}. As pontas ficam nas diagonais.`,
      `Lóbulos das lancetas (Lição 9): divida o vão de cada lanceta em 3 (r = ${f1(tl.r)}). Os 2 lóbulos de baixo têm centro nos pontos de divisão, na linha AB. O de cima: arcos de raio ${f1(ro - tl.r)} a partir dos dois centros do arco se cortam em T, ${f1(tl.hT)} acima de AB.`,
      rT > 7 ? `Medalhões dos cantos: centro E a ${f1(rho)} do alto e do lado do fundo, que fica tangente ao arco mestre. Círculo de raio ${f1(rR)} e trevo de meio raio (${f1(rT / 2)}) com uma folha apontando para o canto.` : '',
      `Profundidades: branco = face; barras, molduras e anéis dos medalhões ficam na face; fundo, pontas dos lóbulos e trevos dos medalhões a ${f1(d1)} mm; vãos das lancetas e do quadrifólio a ${f1(d2)} mm.`
    );
    D.steps = D.steps.filter(Boolean);
    return { A, B, M, s, ys, O };
  }

  const builders = {
    // 16 · almofada central: óculo com quadrifólio, cruz trevolada e medalhões nos cantos
    almCent() {
      const D = design('almCent', 610, 610, [0, 5, 10]), C = 305, F = 20, R0 = 270, q = 118, tq = 18, R1 = 2 * q + tq / 2, rt = 24, LT = 150, aw = 18;
      D.grain = 'v';
      D.add(10, rect(F, F, D.w - F, D.h - F));
      D.add(0, circle(C, C, R0));
      D.add(10, circle(C, C, R1));
      D.add(0, foil(C, C, 4, q, q + tq / 2, -Math.PI / 2));
      D.add(10, foil(C, C, 4, q, q - tq / 2, -Math.PI / 2));
      const cross = [rect(C - aw, C - LT, C + aw, C + LT), rect(C - LT, C - aw, C + LT, C + aw), circle(C, C, 40)];
      for (let k = 0; k < 4; k++) {
        const u = -Math.PI / 2 + k * Math.PI / 2, T = [C + LT * Math.cos(u), C + LT * Math.sin(u)];
        for (const da of [0, 2 * Math.PI / 3, -2 * Math.PI / 3]) cross.push(circle(T[0] + rt * Math.cos(u + da), T[1] + rt * Math.sin(u + da), rt));
        D.pt(...T, 'T');
      }
      D.add(0, ...cross);
      D.add(5, foil(C, C, 4, 16, 16, -Math.PI / 4));
      const k = (C - F + R0) / (1 + Math.SQRT2), rs = C - F - k;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const cx = C + sx * k, cy = C + sy * k;
        D.add(0, circle(cx, cy, rs - 4));
        D.add(10, foil(cx, cy, 3, 20, 20, Math.atan2(sy, sx)));
        D.pt(cx, cy, 'E');
      }
      const fo = foil(C, C, 4, q, q, -Math.PI / 2);
      fo.O.forEach((o, i) => D.pt(...o, 'O' + (i + 1)));
      D.pt(C, C, 'C'); D.line(F, C, D.w - F, C); D.line(C, F, C, D.h - F);
      D.line(F, F, D.w - F, D.h - F); D.line(D.w - F, F, F, D.h - F);
      D.circ(C, C, 2 * q); fo.O.forEach(o => D.circ(...o, q));
      D.R('Óculo, borda de fora', R0, 'centro C'); D.R('Óculo, borda de dentro', R1, 'centro C');
      D.R('Círculo guia do quadrifólio', 2 * q, 'centro C');
      D.R('Lóbulos, eixo da barra', q, 'centros O1–O4 nos eixos, a ' + q + ' de C');
      D.R('Lóbulos, borda de fora / de dentro', f1(q + tq / 2) + ' / ' + f1(q - tq / 2), 'centros O1–O4');
      D.R('Trevo das pontas da cruz', rt, '3 centros a ' + rt + ' de T; T a ' + LT + ' de C');
      D.R('Botão do centro', 40, 'quadrifólio afundado: centros a 16 de C, raio 16');
      D.R('Medalhões dos cantos (E)', rs - 4, 'E nas diagonais, a ' + f1(k) + ' de C na horizontal e na vertical; trevo de raio 20');
      D.steps.push(
        'Risque os eixos (vertical e horizontal) pelo centro C, a 305 das bordas, e as duas diagonais. Risque o quadrado do fundo a 20 mm das bordas.',
        `Óculo: ponta seca em C, círculos de raio ${R0} e ${R1}.`,
        'Quadrifólio (Lição 8, semicírculos sobre o quadrado, a "regra do meio raio"): círculo guia de raio 236 em C; nos eixos, marque O1 a O4 a 118 de C (metade do raio). Ponta seca em cada O: arcos de raio 127 (borda de fora) e 109 (borda de dentro). Os arcos vizinhos se cortam nas diagonais e formam as pontas: deixe vivas.',
        `Confira: os arcos de ${q + tq / 2} encostam no círculo de ${R1} (tangentes). É isso que prende o quadrifólio no óculo.`,
        'Cruz: braços de 36 de largura sobre os eixos e círculo de raio 40 no centro. Na ponta de cada braço, T a 150 de C; com centro a 24 de T (um no eixo e dois a 120°), três círculos de raio 24 fazem o trevo.',
        'Botão: quadrifólio afundado nas diagonais, centros a 16 de C, raio 16.',
        `Cantos: o medalhão E fica nas diagonais, a ${f1(k)} de C na horizontal e na vertical; assim ele é tangente às duas bordas do fundo e ao óculo. Círculo de raio ${f1(rs - 4)}; dentro, trevo com centros a 20 de E, raio 20, uma folha apontando para o canto.`,
        'Profundidades: branco = face (óculo, quadrifólio, cruz e medalhões); fundo a 10 mm; botão do centro a 5 mm.'
      );
      return D;
    },
    // 15 · almofada lateral: janela de duas lancetas (Lição 10)
    almLat() {
      const D = design('almLat', 362, 610, [0, 5, 10]);
      D.grain = 'v';
      window2(D, { f: 16, t: 18, gapSide: 10, gapTop: 14 });
      return D;
    },
    // 35 · porta do sacrário: a mesma janela, menor
    sacPorta() {
      const D = design('sacPorta', 144, 468, [0, 4, 8]);
      D.grain = 'v';
      window2(D, { f: 10, t: 9, gapSide: 6, gapTop: 8 });
      return D;
    },
    // 13 · travessa de baixo: 5 círculos tangentes com quadrifólio pontudo, numa moldura sextavada
    travInfF() {
      const D = design('travInfF', 430, 100, [0, 3, 6]), cy = 50, ro = 40, ri = 34, p = 80, m = 6, xc = 215;
      D.grain = 'h';
      const e = (ro + m) / Math.sin(Math.PI / 3), tip = 2 * p + e, dx = (ro + m) / Math.tan(Math.PI / 3);
      const hex = [[xc - tip, cy], [xc - tip + dx, cy - ro - m], [xc + tip - dx, cy - ro - m], [xc + tip, cy], [xc + tip - dx, cy + ro + m], [xc - tip + dx, cy + ro + m]];
      D.add(6, poly(hex));
      const xs = [-2, -1, 0, 1, 2].map(k => xc + k * p);
      D.add(0, ...xs.map(x => circle(x, cy, ro)));
      D.add(6, ...xs.map(x => circle(x, cy, ri)));
      const pf = xs.map(x => pointedFoil(x, cy, 4, ri - 3, -Math.PI / 2));
      D.add(0, ...pf);
      D.add(3, ...xs.map(x => circle(x, cy, 5)));
      xs.forEach((x, i) => D.pt(x, cy, 'C' + (i + 1)));
      D.line(xc - tip, cy, xc + tip, cy);
      D.circ(xs[2], cy, ri - 3); pf[2].V.forEach(v => D.pt(...v, ''));
      D.R('Círculos, borda de fora', ro, 'centros C1–C5 a cada ' + p + ' mm (tangentes entre si)');
      D.R('Círculos, borda de dentro', ri, 'mesmos centros');
      D.R('Quadrifólio pontudo', pf[0].L, 'quadrado inscrito num círculo de ' + f1(pf[0].a) + ' (0,518 × ' + (ri - 3) + '); arcos de raio igual ao lado');
      D.R('Botão do meio', 5, 'centro C');
      D.steps.push(
        `Risque a linha do meio da faixa (${f1(cy)} da borda de cima do desenho, que começa 47 mm abaixo do alto da travessa) e marque C3 no centro da travessa. Marque C1, C2, C4 e C5 a cada ${p} mm.`,
        `Círculos de raio ${ro} e ${ri} em cada C: os de ${ro} se tocam (tangentes).`,
        `Moldura sextavada: retas a ${ro + m} acima e abaixo da linha do meio. As pontas ficam no eixo, a ${f1(tip)} de C3, com lados a 60° (esquadro de 60°): cada lado fica tangente a um círculo de raio ${ro + m} em C1 ou C5.`,
        `Quadrifólio pontudo (Lição 8, Construção VI): círculo de raio ${f1(pf[0].a)} em cada C (0,518 × ${ri - 3}). Marque nele um quadrado com os cantos nas diagonais. Sobre cada lado, um arco equilátero: ponta seca num canto, raio = lado (${f1(pf[0].L)}), até o outro. As pontas das pétalas ficam a ${ri - 3} de C, nos eixos.`,
        'Profundidades: branco = face (anéis e pétalas); botão a 3 mm; fundo a 6 mm.'
      );
      D.at = [null, 47];   // centrada na travessa
      return D;
    },
    // 23 · friso: 4 círculos com quadrifólio de meio raio, alternando o giro
    alaFriso() {
      const D = design('alaFriso', 508, 132, [0, 6]), cy = 66, p = 127, ro = 56, ri = 49, q = 22.5, t = 8, m = 6;
      D.grain = 'h';
      D.add(6, rect(m, m, D.w - m, D.h - m));
      const xs = [0, 1, 2, 3].map(k => p / 2 + k * p);
      D.add(0, ...xs.map(x => circle(x, cy, ro)));
      D.add(6, ...xs.map(x => circle(x, cy, ri)));
      D.add(0, ...xs.map((x, i) => foil(x, cy, 4, q, q + t / 2, i % 2 ? -Math.PI / 4 : -Math.PI / 2)));
      D.add(6, ...xs.map((x, i) => foil(x, cy, 4, q, q - t / 2, i % 2 ? -Math.PI / 4 : -Math.PI / 2)));
      D.add(0, ...xs.map(x => circle(x, cy, 6)));
      xs.forEach((x, i) => D.pt(x, cy, 'C' + (i + 1)));
      foil(xs[0], cy, 4, q, q, -Math.PI / 2).O.forEach(o => D.pt(...o, ''));
      foil(xs[1], cy, 4, q, q, -Math.PI / 4).O.forEach(o => D.pt(...o, ''));
      D.line(m, cy, D.w - m, cy); D.circ(xs[0], cy, 2 * q); D.circ(xs[1], cy, 2 * q);
      D.R('Círculos, borda de fora / de dentro', ro + ' / ' + ri, 'centros C1–C4 a cada ' + p + ' mm');
      D.R('Círculo guia do quadrifólio', 2 * q, 'centro C');
      D.R('Lóbulos, eixo da barra', q, 'centros a ' + f1(q) + ' de C');
      D.R('Lóbulos, borda de fora / de dentro', f1(q + t / 2) + ' / ' + f1(q - t / 2), 'mesmos centros');
      D.R('Botão', 6, 'centro C');
      D.steps.push(
        `Risque a linha do meio (66 da borda) e marque C1 a C4 a ${f1(p / 2)}, ${f1(p * 1.5)}, ${f1(p * 2.5)} e ${f1(p * 3.5)} da ponta.`,
        `Círculos de raio ${ro} e ${ri} em cada C.`,
        `Quadrifólio (Lição 8, regra do meio raio): círculo guia de raio 45 em C; centros dos lóbulos a ${f1(q)} de C. Em C1 e C3 nos eixos (vertical e horizontal); em C2 e C4 nas diagonais, para alternar. Arcos de raio ${f1(q + t / 2)} e ${f1(q - t / 2)} com esses centros: os de fora encostam no círculo de ${ri}.`,
        'Botão de raio 6 no centro de cada círculo.',
        'Profundidades: branco = face; fundo a 6 mm.'
      );
      return D;
    },
    // 25 · arcada: 5 arcos equiláteros trilobados, com colunetas e medalhões
    alaArc() {
      const D = design('alaArc', 508, 218, [0, 2, 5, 10]), m = 8, c = 10, n = 5, lab = 6;
      D.grain = 'h';
      const s = (D.w - 2 * m - (n - 1) * c) / n, yb = D.h - m - 14, ys = m + 6 + Math.sqrt((s + lab) ** 2 - (s / 2) ** 2);
      const bays = Array.from({ length: n }, (_, k) => { const xL = m + k * (s + c); return [xL, xL + s]; });
      D.add(2, ...bays.map(([xL, xR]) => arch(xL, xR, ys, s + lab, ys)));
      D.add(5, ...bays.map(([xL, xR]) => arch(xL, xR, ys, s, yb)));
      const tri = bays.map(([xL, xR]) => trilobe(xL, xR, ys, xL, s, yb));
      D.add(10, ...tri.flatMap(t => t.shapes));
      const caps = [], bases = [];
      for (let k = 0; k <= n; k++) {
        const x0 = k === 0 ? m : bays[k - 1][1], x1 = k === 0 ? m : k === n ? D.w - m : x0 + c;
        caps.push(rect(Math.max(0, x0 - 4), ys, Math.min(D.w, x1 + 4), ys + 7));
        bases.push(rect(Math.max(0, x0 - 4), yb - 7, Math.min(D.w, x1 + 4), yb));
      }
      D.add(0, ...caps, ...bases);
      // medalhões entre os arcos: tangentes à borda de cima e às molduras dos dois arcos
      const dx = s + c / 2, b = ys - m, rho = (dx * dx + b * b - (s + lab) ** 2) / (2 * (b + s + lab));
      const meds = [];
      for (let k = 0; k < n - 1; k++) { const cx = bays[k][1] + c / 2, cy = m + rho; meds.push([cx, cy]); D.add(5, foil(cx, cy, 3, (rho - 3) / 2, (rho - 3) / 2, -Math.PI / 2)); D.pt(cx, cy, 'E'); }
      D.line(m, ys, D.w - m, ys);
      bays.forEach(([xL, xR], k) => { D.pt(xL, ys, k ? '' : 'A'); D.pt(xR, ys, k ? '' : 'B'); });
      D.pt(...tri[0].T, 'T'); D.pt(...tri[0].D1, ''); D.pt(...tri[0].D2, '');
      const [a0, b0] = bays[0]; D.arc([b0, ys], s, [a0, ys], [(a0 + b0) / 2, ys - s * S3 / 2]); D.arc([a0, ys], s, [(a0 + b0) / 2, ys - s * S3 / 2], [b0, ys]);
      D.R('Vão de cada arco (AB)', s, '5 vãos e 4 colunetas de ' + c + ' mm; margem de ' + m);
      D.R('Arco do vão', s, 'arco equilátero: centros nas pontas do vão (A e B)');
      D.R('Moldura do arco', s + lab, 'mesmos centros A e B, só acima da nascença');
      D.R('Lóbulos', tri[0].r, 'centros nos terços do vão e em T, ' + f1(tri[0].hT) + ' acima de AB');
      D.R('Medalhões (E)', rho - 3, 'trevo de meio raio, centros a ' + f1((rho - 3) / 2) + ' de E');
      D.steps.push(
        `Risque a linha de nascença a ${f1(ys)} do alto. Marque os 5 vãos de ${f1(s)} separados por colunetas de ${c} mm, começando a ${m} mm da ponta.`,
        `Cada arco (Lição 5, equilátero): ponta seca em B com raio AB = ${f1(s)} risca o lado esquerdo; em A, o direito. Moldura: mesmos centros, raio ${f1(s + lab)}, só acima da linha de nascença.`,
        `Arco trilobado (Lição 9): divida AB em 3 (r = ${f1(tri[0].r)}); lóbulos de baixo com centro nos dois pontos de divisão; o de cima em T, onde arcos de raio ${f1(s - tri[0].r)} a partir de A e de B se cortam (${f1(tri[0].hT)} acima de AB, 0,441 do vão).`,
        `Capitéis e bases: retângulos de ${c + 8} × 7 nas colunetas, na linha de nascença e a ${D.h - yb} do pé.`,
        `Medalhões: centro E sobre o eixo de cada coluneta, a ${f1(rho)} do alto: fica tangente à borda e às molduras dos dois arcos. Trevo de meio raio (${f1((rho - 3) / 2)}).`,
        'Profundidades: branco = face; moldura dos arcos a 2 mm; fundo dos arcos e medalhões a 5 mm; vãos trilobados a 10 mm.'
      );
      return D;
    },
    // 27 · pilastra: painel com lanceta trilobada em cima e embaixo (Lição 5 e 9)
    alaPil() {
      const D = design('alaPil', 60, 136, [0, 5, 9]), mx = 10, s = D.w - 2 * mx, A = mx, B = D.w - mx, e = 0.207 * s, R = 1.207 * s;
      D.grain = 'v';
      const ys1 = 8 + 0.978 * s, ys2 = D.h - 8 - 0.978 * s;
      D.add(5, arch(A - e, B + e, ys1, R, ys2), arch(A - e, B + e, ys2, R, ys1, false));
      // vão trilobado 3 mm para dentro do painel (mesmos centros, raio 3 mm menor)
      const g = 3, t1b = trilobe(A + g, B - g, ys1, A - e, R - g, ys2), t2b = trilobe(A + g, B - g, ys2, A - e, R - g, ys1, false);
      D.add(9, ...t1b.shapes, ...t2b.shapes);
      D.pt(A - e, ys1, 'C1'); D.pt(B + e, ys1, 'C2'); D.pt(...t1b.T, 'T'); D.pt(...t2b.T, 'T′'); D.line(0, ys1, D.w, ys1); D.line(0, ys2, D.w, ys2); D.line(D.w / 2, 0, D.w / 2, D.h);
      D.R('Vão do painel', s, 'a ' + mx + ' mm de cada lado');
      D.R('Lanceta (Lição 5)', R, 'centros C1 e C2 a ' + f1(e) + ' para fora das ombreiras (0,207 do vão); flecha ' + f1(0.978 * s));
      D.R('Lóbulos', t1b.r, 'nos terços do vão e em T, ' + f1(t1b.hT) + ' da nascença');
      D.steps.push(
        `O desenho fica no pedestal da pilastra, entre as duas molduras (começa 271 mm abaixo do alto). Risque o eixo e as ombreiras a ${mx} mm de cada lado (vão ${s}).`,
        `Lanceta (Lição 5): centros C1 e C2 na linha de nascença, ${f1(e)} para fora das ombreiras; raio ${f1(R)}. A ponta de cima fica a 8 mm da borda; a de baixo é o mesmo arco virado.`,
        `Lóbulos (Lição 9, lanceta trilobada): 3 mm para dentro do painel, divida o vão em 3 (r = ${f1(t1b.r)}); o lóbulo de cima em T, ${f1(t1b.hT)} além da nascença. Faça igual na ponta de baixo.`,
        'Profundidades: branco = face; painel a 5 mm; vão trilobado a 9 mm.'
      );
      D.at = [null, 271];
      return D;
    }
  };
  const cache = {};
  const get = id => builders[id] ? (cache[id] || (cache[id] = builders[id]())) : null;

  // ---------- desenho em canvas ----------
  function trace(x, ops) { for (const o of ops) { if (o[0] === 'M') x.moveTo(o[1], o[2]); else if (o[0] === 'L') x.lineTo(o[1], o[2]); else if (o[0] === 'A') x.arc(o[1], o[2], o[3], o[4], o[5], o[6]); else x.closePath(); } }
  const dmax = D => Math.max(...D.levels);
  // profundidade (mm) como cinza: 255 = face, 0 = mais fundo
  function paintDepth(x, D, sc, ox, oy, gray = d => Math.round(255 * (1 - d / dmax(D)))) {
    x.setTransform(sc, 0, 0, sc, -ox * sc, -oy * sc);
    const g0 = gray(0); x.fillStyle = `rgb(${g0},${g0},${g0})`; x.fillRect(0, 0, D.w, D.h);
    for (const L of D.layers) {
      const g = gray(L.d); x.fillStyle = `rgb(${g},${g},${g})`;
      for (const sh of L.shapes) { x.beginPath(); trace(x, sh); x.fill(); }
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // mapa de relevo para a CNC: px por mm
  function heightMap(D, px) {
    px = Math.min(px, 2600 / Math.max(D.w, D.h));
    const c = mk(D.w * px, D.h * px); paintDepth(c.getContext('2d'), D, c.width / D.w, 0, 0);
    return { canvas: c, px: c.width / D.w };
  }
  // profundidade em mm por pixel, a partir do cinza (com desfoque opcional para chanfrar as quinas)
  function depthField(D, px, blur) {
    const c = mk(D.w * px, D.h * px), x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, k = W / D.w;
    paintDepth(x, D, k, 0, 0);
    const im = x.getImageData(0, 0, W, H).data, dm = dmax(D);
    let a = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = (1 - im[i * 4] / 255) * dm;
    for (let pass = 0; pass < (blur ? 2 : 0); pass++) {
      const r = Math.max(1, Math.round(blur * k)), b = new Float32Array(W * H);
      for (let y = 0; y < H; y++) { let s = 0, n = 0; const row = y * W; for (let i = -r; i <= r; i++) { const xx = Math.min(W - 1, Math.max(0, i)); s += a[row + xx]; n++; }
        for (let xx = 0; xx < W; xx++) { b[row + xx] = s / n; const xo = Math.max(0, xx - r), xi = Math.min(W - 1, xx + r + 1); s += a[row + xi] - a[row + xo]; } }
      for (let xx = 0; xx < W; xx++) { let s = 0, n = 0; for (let i = -r; i <= r; i++) { const yy = Math.min(H - 1, Math.max(0, i)); s += b[yy * W + xx]; n++; }
        for (let y = 0; y < H; y++) { a[y * W + xx] = s / n; const yo = Math.max(0, y - r), yi = Math.min(H - 1, y + r + 1); s += b[yi * W + xx] - b[yo * W + xx]; } }
    }
    return { a, W, H, k };
  }
  // imagem sombreada (madeira com luz de cima à esquerda), normal map e o mapa de "fundo" para o 3D
  function shaded(D, px, wood, opt = {}) {
    const f = depthField(D, px, 0.7), { a, W, H, k } = f, dm = dmax(D);
    const c = mk(W, H), x = c.getContext('2d'), img = x.createImageData(W, H), o = img.data;
    const nc = opt.normal ? mk(W, H) : null, nimg = nc ? nc.getContext('2d').createImageData(W, H) : null, no = nimg && nimg.data;
    const L = [-0.45, 0.55, 0.7], ll = Math.hypot(...L);
    // veio: listras suaves no sentido do comprimento da peça (D.grain = 'v' ou 'h')
    const vg = D.grain === 'v', nG = vg ? W : H, grain = new Float32Array(nG);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, v = 0, t = 0; i < nG; i++) { if (i >= t) { v = rnd(); t = i + (2 + rnd() * 9) * k; } grain[i] = grain[i - 1] !== undefined && i ? grain[i - 1] * 0.82 + v * 0.18 : v; }
    for (let i = 0; i < nG; i++) grain[i] = 0.9 + 0.16 * grain[i];
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = y * W + xx, dxp = (a[y * W + Math.min(W - 1, xx + 1)] - a[y * W + Math.max(0, xx - 1)]) * k / 2, dyp = (a[Math.min(H - 1, y + 1) * W + xx] - a[Math.max(0, y - 1) * W + xx]) * k / 2;
      // normal (x, y para cima, z): (dd/dx, −dd/dy, 1)
      const nx = dxp, ny = -dyp, nz = 1, nl = Math.hypot(nx, ny, nz);
      const lam = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / (nl * ll));
      const ao = 1 - 0.42 * a[i] / dm;
      const sh = (opt.flat ? ao : (0.42 + 0.7 * lam) * ao) * (opt.grain === false ? 1 : grain[vg ? xx : y]);
      o[i * 4] = Math.min(255, wood[0] * sh); o[i * 4 + 1] = Math.min(255, wood[1] * sh); o[i * 4 + 2] = Math.min(255, wood[2] * sh); o[i * 4 + 3] = 255;
      if (no) { no[i * 4] = (nx / nl * 0.5 + 0.5) * 255; no[i * 4 + 1] = (ny / nl * 0.5 + 0.5) * 255; no[i * 4 + 2] = (nz / nl * 0.5 + 0.5) * 255; no[i * 4 + 3] = 255; }
    }
    x.putImageData(img, 0, 0);
    if (nc) nc.getContext('2d').putImageData(nimg, 0, 0);
    return { canvas: c, normal: nc };
  }
  // tons do molde: branco na face, cinzas mais escuros quanto mais fundo
  const moldGray = D => d => Math.round(255 - 72 * d / dmax(D));
  // Folha (ou prévia) do molde: região [x0,x1]×[y0,y1] do desenho em mm, sc px/mm.
  // Traço preto = parede (onde muda a profundidade), desenhado com os próprios arcos; vermelho = construção.
  function moldTile(D, reg, sc, opt = {}) {
    const [x0, x1, y0, y1] = reg, W = Math.round((x1 - x0) * sc), H = Math.round((y1 - y0) * sc);
    const c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true });
    // 1) níveis (cinza) para achar as paredes
    paintDepth(x, D, sc, x0, y0, moldGray(D));
    const lev = x.getImageData(0, 0, W, H).data, edge = new Uint8Array(W * H), rr = Math.max(1, Math.round(sc * 0.35));
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const v = lev[(y * W + xx) * 4];
      if (xx + 1 < W && Math.abs(lev[(y * W + xx + 1) * 4] - v) > 4 || y + 1 < H && Math.abs(lev[((y + 1) * W + xx) * 4] - v) > 4) {
        for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const X = xx + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) edge[Y * W + X] = 1; }
      }
    }
    // 2) traço exato de todas as formas, mantido só onde há parede
    const s = mk(W, H), sx = s.getContext('2d', { willReadFrequently: true });
    sx.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); sx.strokeStyle = '#000'; sx.lineWidth = Math.max(0.28, 1.3 / sc); sx.lineJoin = 'round';
    for (const L of D.layers) for (const sh of L.shapes) { sx.beginPath(); trace(sx, sh); sx.stroke(); }
    const sd = sx.getImageData(0, 0, W, H).data, out = x.getImageData(0, 0, W, H), od = out.data;
    for (let i = 0; i < W * H; i++) {
      if (edge[i] && sd[i * 4 + 3]) { const al = sd[i * 4 + 3] / 255; for (let ch = 0; ch < 3; ch++) od[i * 4 + ch] = od[i * 4 + ch] * (1 - al) + 20 * al; }
    }
    x.putImageData(out, 0, 0);
    // contorno do desenho
    x.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
    if (opt.cons !== false) { x.strokeStyle = '#000'; x.lineWidth = Math.max(0.3, 1.3 / sc); x.strokeRect(0, 0, D.w, D.h); }
    // 3) construção
    if (opt.cons !== false) {
      const red = '#d0202a', lw = Math.max(0.18, 1 / sc);
      x.strokeStyle = red; x.lineWidth = lw; x.setLineDash([2.2, 1.6]);
      for (const l of D.cons.lines) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }
      for (const ci of D.cons.circ) { x.beginPath(); x.arc(ci[0], ci[1], ci[2], 0, TAU); x.stroke(); }
      for (const a of D.cons.arcs) { x.beginPath(); x.arc(a[1], a[2], a[3], a[4], a[5], a[6]); x.stroke(); }
      x.setLineDash([]); x.lineWidth = lw * 1.6; x.fillStyle = red;
      const cr = Math.max(2.2, 6 / sc), fs = Math.max(3.2, 9 / sc);
      x.font = `700 ${fs}px Barlow, Arial, sans-serif`; x.textBaseline = 'bottom';
      for (const [px, py, l] of D.cons.pts) {
        x.beginPath(); x.moveTo(px - cr, py); x.lineTo(px + cr, py); x.moveTo(px, py - cr); x.lineTo(px, py + cr); x.stroke();
        x.beginPath(); x.arc(px, py, cr * 0.45, 0, TAU); x.stroke();
        if (l) x.fillText(l, px + cr * 0.6, py - cr * 0.3);
      }
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    return c;
  }
  // amostras de tom para a legenda do molde
  const legend = D => D.levels.map(d => ({ d, g: moldGray(D)(d) }));
  return { get, ids: Object.keys(builders), heightMap, shaded, moldTile, legend, f1, dmax };
})();
