{
const P = window.PROJ, PR = window.PRICES || { items: [], blocked: [] };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => 'R$ ' + (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v, d = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), 2400); }
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch (e) {
    // plano B: seleciona um campo de texto escondido e copia
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let done = false; try { done = document.execCommand('copy'); } catch (e2) {}
    ta.remove(); toast(done ? ok : 'Não consegui copiar: o navegador bloqueou.');
  }
}
const nn = n => String(n).padStart(2, '0');
const plural = (u, n) => n > 1 ? ({ chapa: 'chapas', 'tábua': 'tábuas', folha: 'folhas' }[u] || u) : u;
const KEY = k => 'estante-gotica-' + k;

const small = () => matchMedia('(max-width:800px)').matches;
const toStage = () => (small() ? $('stage') : $('sheet')).scrollIntoView({ behavior: 'smooth', block: 'start' });

/* ---------- abas ---------- */
function route() {
  const h = location.hash === '#orcamento' ? 'orcamento' : 'projeto';
  for (const t of ['projeto', 'orcamento']) { $(t).hidden = t !== h; $('t-' + t).removeAttribute('aria-current'); if (t === h) $('t-' + t).setAttribute('aria-current', 'page'); }
  if (h === 'projeto') Viewer.redraw && Viewer.redraw();
  if (h === 'orcamento') renderBudget();
}
addEventListener('hashchange', route);

/* ---------- peças e cortes ---------- */
const MAT = P.MAT, PARTS = P.parts, STEP = P.STEP, ORDER = ['S18', 'S15', 'C25', 'C38', 'C50'], CEDRO = ['C25', 'C38', 'C50'];
const unitsOf = p => p.cuts.flatMap((c, ci) => Array.from({ length: c.qty }, (_, k) => ({ key: `${p.n}-${ci}-${k}`, lab: `${k + 1}${p.cuts.length > 1 ? String.fromCharCode(97 + ci) : ''}`, c })));
const differs = p => p.cuts.length > 1 || p.cuts[0].L !== p.L || p.cuts[0].W !== p.W || p.cuts[0].T !== p.T || p.cuts[0].qty !== p.qty;
const matName = m => MAT[m].name;
const THUMB = {};
let lastPack = {}, stats = {};
const qn = v => num(v, v % 1 ? (Math.abs(v * 10 - Math.round(v * 10)) > 1e-6 ? 2 : 1) : 0); // 1,35 · 2,7 · 5
const CHK = P.CHK || {};
const woodUnits = PARTS.reduce((s, p) => s + p.qty, 0);
const hwUnits = P.hardware.filter(h => h.F).reduce((s, h) => s + h.qty, 0);

/* desenho isométrico de uma tábua, para as peças que não aparecem no modelo */
function isoSVG(p, cls = '') {
  const col = (MAT[p.mat].kind === 'chapa' ? ['#e2b585', '#c18a57', '#a7743f'] : ['#c98f78', '#9d644e', '#7b4937']) || ['#ddd', '#bbb', '#999'];
  const a = p.L, b = p.W, h = p.T;
  const c = Math.cos(Math.PI / 6), s = 0.5;
  const pr = (x, y, z) => [(x - z) * c, (x + z) * s - y];
  const V = [[0, 0, 0], [a, 0, 0], [a, 0, b], [0, 0, b], [0, h, 0], [a, h, 0], [a, h, b], [0, h, b]].map(q => pr(...q));
  const xs = V.map(q => q[0]), ys = V.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min(290 / (x1 - x0), 140 / (y1 - y0));
  const t = q => `${((q[0] - x0) * k + (320 - (x1 - x0) * k) / 2).toFixed(1)},${((q[1] - y0) * k + (180 - (y1 - y0) * k) / 2).toFixed(1)}`;
  const f = (ids, fill) => `<polygon points="${ids.map(i => t(V[i])).join(' ')}" fill="${fill}" stroke="#3a2614" stroke-width="1.6" stroke-linejoin="round"/>`;
  const grain = [0.3, 0.55, 0.8].map(g => `<polyline points="${t(pr(a * 0.06, h, b * g))} ${t(pr(a * 0.5, h, b * (g + 0.03)))} ${t(pr(a * 0.94, h, b * g))}" fill="none" stroke="${col[2]}" stroke-width="1" opacity=".55"/>`).join('');
  return `<svg class="${cls}" viewBox="0 0 320 180" role="img" aria-label="Desenho da peça ${p.n} (interna)">${f([4, 5, 6, 7], col[0])}${grain}${f([1, 2, 6, 5], col[2])}${f([3, 2, 6, 7], col[1])}<text x="314" y="174" text-anchor="end" font-size="15" font-weight="700" fill="#5c6056" font-family="Barlow Condensed, sans-serif">INTERNA</text></svg>`;
}
const pic = (p, cls) => THUMB[p.n] ? `<img class="${cls || ''}" src="${THUMB[p.n]}" alt="Desenho da peça ${p.n}">` : isoSVG(p, cls);

/* ---------- legenda e lista de peças da prancha ---------- */
$('legend').innerHTML = `<div class="lc"><div><span class="k">07</span>Nº da lista = nº do balão</div><div><span class="k int">03</span>Peça interna: só na lista</div>
  <div><span class="k hwk">F1</span>Ferragem ampliada</div><div><span class="ax"></span>Eixo de montagem</div></div>
  <div class="mats">${ORDER.map(m => `<span><i style="border-color:${MAT[m].color}"></i>${esc(MAT[m].short)}</span>`).join('')}</div>`;
const liHTML = p => `<li data-n="${p.n}" tabindex="0" title="${esc(p.name)}"><span class="k${p.mesh.length ? '' : ' int'}">${nn(p.n)}</span><div><b>${esc(p.sh || p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}</b><span>${p.L} × ${p.W} × ${p.T} mm</span></div></li>`;
const HWD = P.hardware.filter(h => h.F);
const HWSHORT = { F1: 'Parafuso 40', F2: 'Parafuso 50', F3: 'Cavilha 8', F4: 'Cantoneira', F5: 'Parafuso 12', F6: 'Pino Ø5', F7: 'Parafuso 80', F8: 'Cavilha 6' };
const HWDESC = { F1: 'Ø4 × 40 mm', F2: 'Ø4 × 50 mm', F3: 'Ø8 × 40 mm', F4: 'aço, aba de 25 mm', F5: 'Ø3,5 × 12 mm', F6: 'metal, Ø5 mm', F7: 'Ø5 × 80 mm', F8: 'Ø6 × 30 mm' };
$('plistL').innerHTML = PARTS.filter(p => p.n <= 28).map(liHTML).join('');
$('plistR').innerHTML = PARTS.filter(p => p.n > 28).map(liHTML).join('') + `<li class="fh" aria-hidden="true">Ferragens (ampliadas)</li><li class="hwgrid">` +
  HWD.map(h => `<div title="${esc(h.name)} · ${esc(HWDESC[h.F] || '')}"><span class="k hwk">${h.F}</span><b>${esc(HWSHORT[h.F])} ×${h.qty}</b></div>`).join('') + '</li>';
$('sumline').textContent = `${woodUnits} peças de madeira · ${hwUnits} ferragens`;
for (const id of ['plistL', 'plistR']) {
  const el = $(id);
  el.addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n, small()); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n, small()); } });
  el.addEventListener('pointerover', e => { const li = e.target.closest('li[data-n]'); if (li) Viewer.hover(PARTS.find(p => p.n === +li.dataset.n)); });
  el.addEventListener('pointerleave', () => Viewer.hover(null));
}

/* ---------- fichas das peças ---------- */
const CUTKEY = KEY('cortes-v1');
let cutState = store.get(CUTKEY, {});
let filter = 'Todas';
const FILTERS = ['Todas', ...new Set(PARTS.map(p => p.grp)), 'Entalhes', 'Ferragens', '|', 'Faltam cortar'];
$('filters').innerHTML = FILTERS.map(f => f === '|' ? '<span class="sep"></span>' : `<button data-f="${esc(f)}" class="${f === filter ? 'on' : ''}">${esc(f)}</button>`).join('');
$('filters').addEventListener('click', e => { const b = e.target.closest('button[data-f]'); if (!b) return; filter = b.dataset.f; $('filters').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderCards(); });
const cutLine = c => `${c.qty}× ${c.L} × ${c.W} × ${c.T} mm · ${MAT[c.mat].short}${c.label ? ' · ' + esc(c.label) : ''}`;
function cardHTML(p) {
  const u = unitsOf(p), dn = u.filter(x => cutState[x.key]).length;
  const st = STEP[p.n], s = st && P.steps[st - 1];
  const cutl = differs(p) ? `<ul class="cutl">${p.cuts.map((c, ci) => `<li>${p.cuts.length > 1 ? `<b>${String.fromCharCode(97 + ci)})</b> ` : ''}cortar ${cutLine(c)}</li>`).join('')}</ul>` : '';
  const boxes = `<div class="boxes">${u.map(x => `<label title="${esc(p.name)} ${x.lab}"><input type="checkbox" data-k="${x.key}" ${cutState[x.key] ? 'checked' : ''}>${x.lab}</label>`).join('')}<span class="small">${dn} de ${u.length} ${u.length > 1 ? 'cortadas' : 'cortada'}</span></div>`;
  return `<article class="pc${dn === u.length ? ' done' : ''}" data-n="${p.n}">
    <div class="thumb" data-go="${p.n}" title="Ver no 3D">${pic(p)}</div>
    <div class="ph"><div><h3>${esc(p.name)}</h3><span class="grp">${esc(p.grp)} · ${esc(matName(p.mat))}</span></div><span class="qty">${p.qty}×</span></div>
    <div class="dm"><b>${p.L}</b><i>×</i><b>${p.W}</b><i>×</i><b>${p.T}</b><em>mm</em><span>comprimento</span><span></span><span>largura</span><span></span><span>espessura</span></div>
    <div class="chips"><span class="chip hl">${esc(p.how)}</span>${st ? `<button class="chip" data-step="${st - 1}">Passo ${st}</button>` : ''}<span class="chip">Balão ${nn(p.n)}${p.mesh.length ? '' : ' · interna'}</span>${p.carved ? `<button class="chip" data-carve="${p.carved}">Entalhe</button>` : ''}</div>
    ${cutl}${boxes}
    <details><summary>Como fazer</summary><p>${esc(p.note)}</p><p><b>Veio:</b> ${esc(p.grain)}</p>${s ? `<p><b>Passo ${st}: ${esc(s.t)}.</b> ${esc(s.d)}</p>` : ''}</details>
    <div class="row two"><button class="go" data-dwg="${drawFile(p)}" data-t="${nn(p.n)} · ${esc(p.name)}">Desenho com cotas</button><button class="go" data-go="${p.n}">Ver no 3D</button></div></article>`;
}
function hwCardHTML(h) {
  return `<article class="pc hwcard"><div class="ph"><div><h3>${esc(h.name)}</h3><span class="grp">Ferragens${h.F ? ' · desenho ' + h.F + ' no 3D' : ' e consumíveis'}</span></div><span class="qty">${qn(h.qty)} ${esc(plural(h.unit, h.qty))}</span></div><p class="small" style="margin:0">${esc(h.where)}</p></article>`;
}
function renderCards() {
  const all = PARTS.flatMap(unitsOf), done = all.filter(x => cutState[x.key]).length;
  $('progtxt').textContent = `${done} de ${all.length} cortes feitos`;
  $('progpct').textContent = Math.round(done / all.length * 100) + '%';
  $('progbar').style.width = (done / all.length * 100) + '%';
  let html;
  if (filter === 'Ferragens') html = P.hardware.map(hwCardHTML).join('');
  else {
    const list = PARTS.filter(p => filter === 'Todas' || (filter === 'Faltam cortar' ? unitsOf(p).some(x => !cutState[x.key]) : filter === 'Entalhes' ? p.carved : p.grp === filter));
    html = list.map(cardHTML).join('') || '<p>Tudo cortado nesse filtro.</p>';
    if (filter === 'Todas') html += P.hardware.map(hwCardHTML).join('');
  }
  $('cards').innerHTML = html;
}
$('cards').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.checked) cutState[k] = 1; else delete cutState[k]; store.set(CUTKEY, cutState);
  // refaz as fichas sem fechar o “Como fazer” aberto nem perder o lugar
  const open = [...$('cards').querySelectorAll('.pc[data-n]')].filter(c => c.querySelector('details[open]')).map(c => c.dataset.n);
  renderCards(); renderCuts();
  for (const n of open) { const d = $('cards').querySelector(`.pc[data-n="${n}"] details`); if (d) d.open = true; }
  const again = $('cards').querySelector(`input[data-k="${k}"]`); if (again) again.focus({ preventScroll: true });
});
$('cards').addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { showPart(+g.dataset.go, true); return; }
  const s = e.target.closest('[data-step]'); if (s) { stopAuto(); setStep(+s.dataset.step); toStage(); return; }
  const c = e.target.closest('[data-carve]'); if (c) { const el = document.getElementById('cv-' + c.dataset.carve); if (el) {
    // carrega as imagens dos entalhes antes de descer, para parar no lugar certo
    const im = [...document.querySelectorAll('#carvings img')]; im.forEach(i => { i.loading = 'eager'; });
    Promise.race([Promise.all(im.map(i => i.decode ? i.decode().catch(() => 0) : 0)), new Promise(r => setTimeout(r, 3000))]).then(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  } }
});
$('resetCuts').onclick = () => { cutState = {}; store.set(CUTKEY, cutState); renderCards(); renderCuts(); toast('Fichas desmarcadas'); };

/* ---------- pesos e módulos ---------- */
// peso da madeira cortada (bloco) e da peça pronta, já serrada e entalhada (volume medido no modelo cortado)
const blockKg = p => p.cuts.reduce((s, c) => s + c.qty * c.L * c.W * c.T * 1e-9 * MAT[c.mat].dens, 0);
const partKg = p => p.dm3 ? p.qty * p.dm3 * 1e-3 * MAT[p.mat].dens : blockKg(p);
const totalKg = PARTS.reduce((s, p) => s + partKg(p), 0);
const pn = n => PARTS.find(p => p.n === n);
const DOOR = 760; // vão livre de uma porta de 80 cm

/* ---------- verificações ---------- */
function renderChecks(fp) {
  const av = PR.availability || {}, M = P.M, s15 = lastPack.S15, C = [];
  const mod = (...g) => PARTS.filter(p => g.includes(p.grp)).reduce((s, p) => s + partKg(p), 0);
  const kPrat = partKg(pn(15)), kApoio = partKg(pn(5)), kSoco = mod('Soco'), kFront = mod('Frontão'), kTor = mod('Torres'), kCorpo = totalKg - kSoco - kFront - kTor - kPrat;
  // materiais fáceis de comprar
  C.push(['Materiais', 'Sarrafeado de currupixá 15 e 18 mm', av.sarrafeado || '', !!av.sarrafeadoWarn]);
  const s18 = lastPack.S18;
  if (s18) C.push(['Materiais', `Chapa de 18: ${s18.sheets.length > 1 ? s18.sheets.length + ' chapas' : 'uma só'}, de ${num(sheetCfg.S18.L)} × ${num(sheetCfg.S18.W)}`, 'Numa chapa de 2,75 × 1,60 m cabe tudo o que é de 18 mm, com o veio certo. Na de 2,50, que é a mais comum, são 2 chapas, e a segunda leva só 3 prateleiras. Se só achar a de 2,50, mude o tamanho no plano de corte: o orçamento acompanha.', false]);
  if (s15) C.push(['Materiais', 'Fundo numa chapa só', `O fundo tem 1844 × 908 e precisa sair inteiro, com as 2 almofadas de 1656 × 279. O plano usa ${s15.sheets.length} ${s15.sheets.length > 1 ? 'chapas' : 'chapa'} de 15 mm de ${num(sheetCfg.S15.L)} × ${num(sheetCfg.S15.W)}. Não emende o fundo: é ele que mantém a caixa no esquadro.`, false]);
  C.push(['Materiais', 'Cedro rosa em 3 grossuras', `Tábua bruta de 2,5 cm dá 20; de 4 cm dá 32; de 5 cm dá 44. A de 4 cm (38 mm) é a menos comum: confirme na madeireira. Se só tiver de 5 cm, ela serve para as duas, com mais perda na plaina. O plano já soma ${num(sheetCfg.allowL)} mm no comprimento e ${num(sheetCfg.allowW)} mm na largura. Peça madeira seca e com DOF (documento de origem florestal).`, true]);
  C.push(['Materiais', 'Blocos grossos são colados', 'Pé e pedestal: 2 × 44 = 88. Arco, cumeeira e montante: 2 × 32 = 64. Torre: 3 × 32 = 96, aplainado para 94. Torreão: 32 + 18 = 50. Cornija da torre: 32 + 20 = 52. O veio das tábuas do mesmo bloco vai sempre no mesmo sentido.', false]);
  // contas de marcenaria
  C.push(['Contas', 'Altura, largura e fundura fecham', 'Altura: 114 do soco + 1793 da lateral + 18 do teto + 34 do calço + 18 do tampo = 1977, + 223 da torre = 2200. Largura do soco: 735 + 2 × 142 = 1019. Corpo: 712 + 2 × (18 + 81 + 20) = 950. Fundura: 20 de recuo + 364 + 88 = 472.', false]);
  C.push(['Contas', 'Vãos das prateleiras', 'Do piso (158) à prateleira do arco (1588) são 1430. Menos 4 prateleiras de 29 = 1314, dividido por 5 = 262,8. Com os pinos de 292 em 292 (8 furos de 36,5), os vãos ficam com 262,5 nas pontas e 263 no meio.', false]);
  C.push(['Contas', 'Quadro da lateral', 'De ombro a ombro: 370 − 58 − 51 = 261. Mais 2 espigas de 35 = 331. O furo tem 36: sobra 1 para a cola. Almofada: 261 + 2 × 9 = 279, num rebaixo de 10: 1 de folga em volta.', false]);
  C.push(['Contas', 'Nenhum parafuso sai na face', 'Moldura da base, por dentro: o de 40 passa 20 no quadro e entra 20 nos 26 da moldura; sobram 6. Painel do arco: entra 22 em 64. Torreão, por trás: o de 50 passa 32 na pilastra e entra 18; o nicho deixa 21, sobram 3. Calço no teto: entra 16 em 18, sobram 2: use broca com limitador. Os da lateral de dentro ficam embaixo das ripas, menos 2 no alto, que ficam atrás do painel do arco e levam tapa-furo. Os da pilastra ficam atrás do pedestal e do torreão.', false]);
  C.push(['Contas', 'Todo parafuso tem acesso', 'Os da caixa entram antes das laterais de fora. Os das laterais entram por dentro da caixa, antes das ripas. Os do torreão entram pelo oco da lateral, com ponteira comprida, antes do fundo. O fundo é a última peça grande.', false]);
  C.push(['Contas', 'O peso desce reto até o chão', 'Prateleira → pinos → lateral de dentro → apoio de 20, que vai até o piso da casa. O quadro de fora desce na lateral do soco, a pilastra no pé e o fundo na traseira do soco. Nada fica pendurado em parafuso.', false]);
  C.push(['Contas', 'Meia-esquadria igual nos dois lados', 'As molduras do quadro têm 47 nos 4 lados e as da ogiva têm 32: todas fecham em 45°.', false]);
  C.push(['Contas', 'A madeira pode trabalhar', 'A almofada fica solta no quadro. No frontão são 778 mm de cedro com o veio em pé, em cima do arco: cada peça leva cola só no meio (60 mm), e as cavilhas entre uma e outra entram secas. As emendas podem abrir até 1 mm na seca. É normal, e melhor que rachar.', true]);
  C.push(['Contas', 'Nenhuma borda de chapa à vista', 'As prateleiras têm borda de cedro de 29. A borda da lateral fica atrás da pilastra, a do piso atrás da moldura da base e a do teto atrás do painel. A do tampo recebe a cornija nos lados e a borda de cedro no recorte.', false]);
  C.push(['Contas', 'O soco não é menor que o corpo', 'O soco tem 1019 de pé a pé. O corpo tem 950 e, com as molduras e os pedestais, 1017.', false]);
  // uso do móvel
  C.push(['Uso', 'Vãos de 262: livro médio cabe, A4 em pé não', 'Livro comum tem até 230 de altura: passa. Pasta e livro A4 pedem 305 a 320. Os pinos mudam de 36,5 em 36,5. Com as 4 prateleiras dá para fazer 2 vãos de 336, 2 de 226 e 1 de 190 (pinos a 388, 753, 1008,5 e 1264 do pé da lateral). Com 3 prateleiras, 4 vãos de 336 (pinos a 388, 753 e 1118).', true]);
  C.push(['Uso', 'Prateleira cheia de livros', 'Vão de 696 com chapa de 18 e borda de cedro de 29. Com 24 kg de livros ela desce uns 0,8 mm; com 40 kg, 1,4 mm. A olho nu só se nota acima de 2.', false]);
  C.push(['Uso', 'Fundura e alcance', 'As prateleiras têm 315 de fundura: livro comum ocupa de 160 a 240. A prateleira do arco fica a 1617 do chão, ao alcance de um adulto. Acima dela, o arco deixa 268 de altura livre no meio e cai para os lados.', false]);
  C.push(['Uso', 'Risco de tombar: prenda na parede', CHK.tip, true]);
  C.push(['Uso', 'Rodapé: a confirmar', `O recuo de trás aceita rodapé de até ${M.rodape[0]} de altura por ${M.rodape[1]} de grossura. Meça o da parede antes de cortar o soco: se for maior, mudam as peças 3, 4 e 5.`, true]);
  C.push(['Uso', 'Rendilhado é frágil', 'Os filetes têm de 12 a 14 mm de largura na face. Não limpe com pano puxando: use pincel ou ar. No transporte, o frontão vai deitado, em cima de espuma.', true]);
  // transporte
  C.push(['Transporte', `Peso total: ≈ ${num(totalKg, 0)} kg`, 'Conta feita pelo volume de cada peça já pronta, sem livros, ferragens nem verniz. Montada e presa na parede, não dá para arrastar: esvazie e desmonte.', false]);
  C.push(['Transporte', `Corpo: 1017 × 1863 × 471, ≈ ${num(kCorpo, 0)} kg`, `Vai sem as prateleiras. Entra em pé e de lado numa porta de 80 cm (≈ ${DOOR} livres): são 471 de fundura e sobram ${DOOR - 471}. Na altura sobram 237 numa porta de 2100. Duas pessoas carregam, com cinta. Meça o elevador e as curvas do corredor.`, false]);
  C.push(['Transporte', 'Soco, frontão e torres vão à parte', `Soco: 1019 × 114 × 452, ≈ ${num(kSoco, 0)} kg. Frontão: 778 × 614 × 84, ≈ ${num(kFront, 0)} kg. Torres: 2 de 124 × 275 × 108, ≈ ${num(kTor / 2, 1)} kg cada. Prateleiras: 4 de ≈ ${num(kPrat / 4, 1)} kg.`, false]);
  C.push(['Transporte', 'O que une os módulos fica escondido', 'Soco e corpo: 4 cavilhas sem cola. Frontão: 4 cantoneiras embaixo do teto, atrás do painel, e 2 em cima do tampo. Torres: 2 cantoneiras cada, por trás. Na parede: 2 parafusos no vão de cima, com tapa-furo.', false]);
  C.push(['Transporte', 'Pé-direito', 'A torre desce de cima para baixo no lugar. Precisa de pelo menos 2,30 m de teto, sem lustre na frente.', false]);
  // modelo
  if (fp && fp.fingerprint) C.push(['Modelo', fp.fingerprint.ok ? 'Modelo 3D conferido' : 'Modelo 3D diferente do original', fp.fingerprint.ok ? `É o seu arquivo original, sem nenhuma mudança. A página só separa o móvel em ${fp.split.pieces} pedaços, sem deixar nada de fora.` : 'O arquivo que abriu não é o original que você mandou.', !fp.fingerprint.ok || fp.split.lost > 0]);
  C.push(['Modelo', 'Por dentro o modelo é cheio', 'O modelo é uma casca só, sem peças separadas nem encaixes: laterais, base e costas são blocos. As faces de corte foram desenhadas por mim; na vista explodida elas aparecem na cor da madeira aparelhada.', false]);
  C.push(['Modelo', 'Manchas e bordas só pintadas', 'Atrás do rendilhado há manchas cinza na textura, e as bordas das prateleiras parecem tortas. É só pintura: as peças são retas.', true]);
  const T = { Materiais: 'Materiais fáceis de comprar', Contas: 'Contas de marcenaria', Uso: 'Uso do móvel', Transporte: 'Transporte e entrega', Modelo: 'Modelo original' };
  let last = '';
  $('checks').innerHTML = C.map(c => { const h = c[0] !== last ? `<h3 class="chkh">${esc(T[c[0]])}</h3>` : ''; last = c[0]; return h + `<div class="check${c[3] ? ' warn' : ''}"><b>${esc(c[1])}</b><p>${esc(c[2])}</p></div>`; }).join('');
  $('stretch').innerHTML = '<thead><tr><th>Onde</th><th>Quanto</th><th>Por quê</th></tr></thead><tbody>' + P.stretch.map(s => `<tr><td><b>${esc(s[0])}</b></td><td>${esc(s[1])}</td><td class="small">${esc(s[2])}</td></tr>`).join('') + '</tbody>';
}

/* ---------- peça isolada ---------- */
let curPart = null;
// no celular o cartão e a barra do passo ficam embaixo do 3D, para não tampar o móvel
const stageBox = () => small() ? $('under') : $('stage');
const drawFile = p => `img/peca-${p.n}.svg`;
const partSVG = p => `<button class="dwg" data-dwg="${drawFile(p)}" data-t="${nn(p.n)} · ${esc(p.name)}" title="Ampliar o desenho"><img src="${drawFile(p)}" alt="Desenho com cotas da peça ${p.n}: ${esc(p.name)}"><span>Ampliar o desenho</span></button>`;
/* desenho ampliado, por cima da página */
function openDwg(src, title) {
  let z = $('dwgz'); if (!z) { z = document.createElement('div'); z.id = 'dwgz'; z.className = 'dwgz'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); document.body.appendChild(z); }
  const back = document.activeElement;
  z.innerHTML = `<div class="dwgbar"><b>${esc(title)}</b><span class="small">Medidas em mm</span><div class="row"><button id="dzOut" aria-label="Diminuir">−</button><button id="dzIn" aria-label="Aumentar">+</button><button id="dzX">Fechar</button></div></div><div class="dwgpan"><img src="${esc(src)}" alt="${esc(title)}"></div>`;
  z.hidden = false; const im = z.querySelector('img'), pan = z.querySelector('.dwgpan'); let k = 1;
  const fit = () => { const r = (im.naturalWidth || 1) / (im.naturalHeight || 1), w = Math.max(Math.min(pan.clientWidth - 24, (pan.clientHeight - 24) * r), Math.min(620, pan.clientWidth * 1.7)); im.style.width = Math.round(w * k) + 'px'; };
  im.onload = fit; if (im.complete) fit();
  $('dzIn').onclick = () => { k = Math.min(5, k * 1.35); fit(); }; $('dzOut').onclick = () => { k = Math.max(0.5, k / 1.35); fit(); };
  $('dzX').onclick = closeDwg; z.onclick = e => { if (e.target === z || e.target === pan) closeDwg(); };
  openDwg.back = back; $('dzX').focus();
}
function closeDwg() { const z = $('dwgz'); if (z) { z.hidden = true; z.innerHTML = ''; } openDwg.back && openDwg.back.focus && openDwg.back.focus(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-dwg]'); if (b) { e.preventDefault(); openDwg(b.dataset.dwg, b.dataset.t || 'Desenho'); } });
function showPart(n, scroll) {
  const p = PARTS.find(x => x.n === n); if (!p) return;
  curPart = p; view3D();
  const has = Viewer.isolate(p), inMesh = p.mesh.length > 0;
  if (curStep != null) { stopAuto(); curStep = null; $('stepbarWrap') && $('stepbarWrap').remove(); $('bStep').classList.remove('on'); $('bStep').textContent = '▶ Passo a passo'; markLists(null); }
  let c = $('pcard'); if (!c) { c = document.createElement('div'); c.id = 'pcard'; c.className = 'pcard'; stageBox().appendChild(c); }
  const m = MAT[p.mat];
  c.innerHTML = `<h3><span class="num" style="border-color:${m.color}">${p.n}</span>${esc(p.name)}</h3>
    <dl><dt>Quantidade</dt><dd>${p.qty} ${p.qty > 1 ? 'peças' : 'peça'}</dd><dt>Material</dt><dd>${esc(m.name)}</dd>
    <dt>Medida final</dt><dd>${p.L} × ${p.W} × ${p.T} mm</dd><dt>Veio</dt><dd>${esc(p.grain)}</dd></dl>
    <b>Cortes</b><ul style="margin:4px 0 8px;padding-left:18px;font-size:15px">${p.cuts.map(x => `<li>${cutLine(x)}</li>`).join('')}</ul>
    <p style="font-size:15px">${esc(p.note)}</p>
    ${inMesh ? '' : `<p class="small" style="color:#5c6056">Peça interna: não aparece no seu modelo, por isso está só no desenho.</p>`}
    ${partSVG(p)}
    <div class="row"><button id="pPrev">‹ Anterior</button><button id="pNext">Próxima ›</button><button id="pBack">Voltar</button></div>`;
  $('pBack').onclick = closePart;
  $('pPrev').onclick = () => showPart(n > 1 ? n - 1 : PARTS.length);
  $('pNext').onclick = () => showPart(n < PARTS.length ? n + 1 : 1);
  if (scroll) toStage();
}
function closePart() { $('pcard') && $('pcard').remove(); curPart = null; Viewer.clearIsolate(); view3D(); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('dwgz') && !$('dwgz').hidden) closeDwg(); else if ($('molds') && !$('molds').hidden) closeMolds(); else if (curPart) closePart(); else if (curStep != null) setStep(null); } });

/* ---------- controles do 3D ---------- */
const seg = (ids, on) => ids.forEach(i => $(i).classList.toggle('on', i === on));
$('sTex').onclick = () => { Viewer.setStyle('tex'); seg(['sTex', 'sLine'], 'sTex'); };
$('sLine').onclick = () => { Viewer.setStyle('line'); seg(['sTex', 'sLine'], 'sLine'); };
$('exp').oninput = e => { Viewer.setExplode(+e.target.value); seg(['mMont', 'mExp'], +e.target.value > 0.05 ? 'mExp' : 'mMont'); };
$('mMont').onclick = () => { if (curStep != null) setStep(null); if (curPart) closePart(); Viewer.animateExplode(0); $('exp').value = 0; seg(['mMont', 'mExp'], 'mMont'); };
$('mExp').onclick = () => { if (curStep != null) setStep(null); if (curPart) closePart(); Viewer.animateExplode(1); $('exp').value = 1; seg(['mMont', 'mExp'], 'mExp'); };
$('zIn').onclick = () => Viewer.zoom(0.7);
$('zOut').onclick = () => Viewer.zoom(1.45);
$('zFit').onclick = () => Viewer.frameAll();
const VIEWS = { v34: [0.62, 0.42, 0.9], vF: [0, 0.05, 1], vS: [1, 0.05, 0.02], vT: [0, 1, 0.02] };
for (const [id, d] of Object.entries(VIEWS)) $(id).onclick = () => { Viewer.view(d); seg(Object.keys(VIEWS), id); };
// peça isolada e passos abrem sempre na vista 3D: o botão aceso acompanha
const view3D = () => seg(Object.keys(VIEWS), 'v34');
$('bBal').onchange = e => Viewer.setBalloons(e.target.checked);
// no celular os 48 balões não cabem: começam desligados
if (matchMedia('(max-width:600px)').matches) { $('bBal').checked = false; Viewer.setBalloons(false); $('hint').textContent = 'Toque numa peça para isolar · ligue “Balões” para ver os números'; }
$('bAx').onchange = e => Viewer.setAxes(e.target.checked);
$('bHw').onchange = e => Viewer.setHardware(e.target.checked);
$('bStep').onclick = () => setStep(curStep == null ? 0 : null);
Viewer.onPick((id, part) => { if (part) showPart(part.n); });

/* ---------- passo a passo ---------- */
let curStep = null, auto = null;
const stepParts = i => PARTS.filter(p => STEP[p.n] === i + 1);
$('steps').innerHTML = P.steps.map((s, i) => `<li><span class="k">${i + 1}</span><div><b>${esc(s.t)}</b> <span class="tag">${s.where === 'local' ? 'no local' : 'na oficina'}</span><p>${esc(s.d)}</p><div class="sp">${stepParts(i).map(p => `<span class="chip" title="${esc(p.name)}">${nn(p.n)} · ${esc(p.name)}</span>`).join('')}</div></div><button data-s="${i}">Ver no 3D</button></li>`).join('');
$('steps').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { stopAuto(); setStep(+b.dataset.s); toStage(); setTimeout(() => curStep != null && !P.steps[curStep].dir && Viewer.frameAll(), 800); } });
function markLists(i) {
  // peças do passo em amarelo; as que entram depois ficam apagadas
  const s = i != null ? P.steps[i] : null;
  const hiN = s ? new Set(s.parts.length ? s.parts : PARTS.filter(p => p.mesh.some(m => s.hi.includes(m))).map(p => p.n)) : null;
  document.querySelectorAll('.plist li[data-n]').forEach(li => {
    const n = +li.dataset.n, st = STEP[n];
    li.classList.toggle('cur', !!hiN && hiN.has(n));
    li.classList.toggle('later', i != null && !hiN.has(n) && st > i + 1);
  });
}
const stopAuto = () => { clearInterval(auto); auto = null; };
function setStep(i) {
  if (i == null) stopAuto();
  view3D();
  curStep = i;
  if ($('pcard')) { $('pcard').remove(); curPart = null; }
  let bar = $('stepbarWrap');
  $('bStep').classList.toggle('on', i != null);
  $('bStep').textContent = i == null ? '▶ Passo a passo' : '■ Sair do passo';
  markLists(i);
  if (i == null) { bar && bar.remove(); Viewer.setStep(null); return; }
  const s = P.steps[i];
  Viewer.setStep({ i, show: s.show, hi: s.hi, vec: s.vec, mv: s.mv, dir: s.dir });
  if (!bar) { bar = document.createElement('div'); bar.id = 'stepbarWrap'; bar.className = 'stepbar'; stageBox().appendChild(bar); }
  const ps = stepParts(i);
  bar.innerHTML = `<button id="stPrev" aria-label="Passo anterior" ${i === 0 ? 'disabled' : ''}>‹</button>
    <div><b>Passo ${i + 1} de ${P.steps.length}: ${esc(s.t)}</b><p>${esc(s.d)}</p>
    ${ps.length ? `<div class="sp"><span class="small">Peças:</span>${ps.map(p => `<button data-hp="${p.n}" title="${esc(p.name)}" aria-label="Peça ${p.n}: ${esc(p.name)}">${nn(p.n)}</button>`).join('')}</div>` : ''}</div>
    <div class="row"><button id="stNext" aria-label="Próximo passo" ${i === P.steps.length - 1 ? 'disabled' : ''}>›</button><button id="stRep" title="Ver a animação de novo" aria-label="Repetir">↻</button><button id="stAuto">${auto ? '❚❚ Pausar' : '▶ Seguir sozinho'}</button></div>`;
  $('stPrev').onclick = () => { stopAuto(); setStep(Math.max(0, i - 1)); };
  $('stNext').onclick = () => { stopAuto(); setStep(Math.min(P.steps.length - 1, i + 1)); };
  $('stRep').onclick = () => Viewer.replayStep();
  $('stAuto').onclick = () => {
    if (auto) { stopAuto(); $('stAuto').textContent = '▶ Seguir sozinho'; return; }
    auto = setInterval(() => {
      if (curStep == null || curStep >= P.steps.length - 1) { stopAuto(); if ($('stAuto')) $('stAuto').textContent = '▶ Seguir sozinho'; return; }
      if (curStep + 1 >= P.steps.length - 1) { const last = curStep + 1; stopAuto(); setStep(last); return; }
      setStep(curStep + 1);
    }, 6500);
    if (curStep >= P.steps.length - 1) setStep(0); else { $('stAuto').textContent = '❚❚ Pausar'; Viewer.replayStep(); }
  };
  bar.querySelectorAll('[data-hp]').forEach(b => {
    const p = PARTS.find(x => x.n === +b.dataset.hp);
    b.onpointerenter = () => Viewer.hover(p); b.onpointerleave = () => Viewer.hover(null);
    b.onclick = () => { filter = 'Todas'; renderCards(); const c = document.querySelector(`.pc[data-n="${p.n}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.animate([{ outline: '4px solid #f2c230' }, { outline: '4px solid transparent' }], { duration: 1600 }); } };
  });
}

/* ---------- entalhes ---------- */
const CV = window.CARVE || {};
function renderCarving() {
  const html = Object.entries(P.carving).map(([k, cv]) => {
    const p = PARTS.find(x => x.n === cv.n), d = CV[k] || {};
    const rel = d.relief ? `<figure class="relief"><img src="img/${esc(d.relief)}" alt="Mapa de relevo, ${esc(cv.t)}: claro é alto, escuro é fundo" loading="lazy"><figcaption>Mapa de relevo: branco = mais alto, preto = fundo. Área de ${num(d.relMm[0], d.relMm[0] % 1 ? 1 : 0)} × ${num(d.relMm[1], d.relMm[1] % 1 ? 1 : 0)} mm; do preto ao branco são ${d.relMm[2]} mm. ${esc(cv.rel || '')}</figcaption></figure>` : '';
    // bruto = o mesmo do plano de corte (medida final + sobra para aplainar); final = medida da ficha
    const roughTxt = p.cuts.map(c => `${c.qty / p.qty > 1 ? c.qty / p.qty + '× ' : ''}${c.qty / p.qty < 1 ? `1 para ${Math.round(p.qty / c.qty)}: ` : ''}${c.L + sheetCfg.allowL} × ${c.W + sheetCfg.allowW} × ${MAT[c.mat].rough}`).join(' + ');
    const sheetsN = d.moldeMm ? MOLDES.count(k) : 0, t = `${nn(p.n)} · ${cv.t}`;
    return `<article class="cv${cv.wide ? ' wide' : ''}" id="cv-${k}">
      <div class="ph"><div><h3>${nn(p.n)} · ${esc(cv.t)}</h3><span class="grp">${esc(p.name)} · ${esc(p.grp)} · ${esc(matName(p.mat))} · ${esc(cv.who)}</span></div><span class="qty">${p.qty}×</span></div>
      <div class="cvfig">
        <figure class="cvphoto"><img src="img/${esc(d.front)}" alt="${esc(cv.t)}: imagem de frente tirada do modelo" loading="lazy"><figcaption>Tirada do seu modelo, ${cv.view || 'de frente'}</figcaption>${cv.wide ? '' : rel}</figure>
        <figure class="cvtec"><button class="dwg" data-dwg="img/${esc(d.tec)}" data-t="${esc(t)}" title="Ampliar o desenho"><img src="img/${esc(d.tec)}" alt="${esc(cv.t)}: desenho técnico com cotas e corte" loading="lazy"></button><figcaption>Desenho com cotas, em mm. Clique para ampliar.</figcaption></figure>
      </div>
      <div class="cvnums">
        <div><b>${roughTxt}</b><span>cedro bruto por peça (mm), igual ao plano de corte</span></div>
        <div><b>${p.L} × ${p.W} × ${p.T}</b><span>medida final (mm)</span></div>
        ${cv.nums.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}
      </div>${cv.wide ? rel : ''}
      <div class="row">${d.relief ? `<button data-dwg="img/${esc(d.relief)}" data-t="${esc(t)} · mapa de relevo">Abrir o relevo em tamanho grande</button><button data-copyimg="img/${esc(d.relief)}">Copiar o relevo</button><button data-save="img/${esc(d.clean)}" data-fn="estante-gotica-${esc(d.clean)}" title="Só o relevo, sem régua nem escala, no arquivo que a CNC lê">Baixar o relevo para a CNC</button>` : ''}
        ${sheetsN ? `<button class="pri" data-molds="${k}">Molde em tamanho real (${sheetsN} ${sheetsN > 1 ? 'folhas' : 'folha'} A4)</button>` : ''}<button data-go="${p.n}">Ver no 3D</button></div>
      <p class="small"><b>Fiel ao modelo:</b> ${esc(cv.faithful)}<br><b>Aproximado:</b> ${esc(cv.approx)}</p>
    </article>`;
  }).join('');
  $('carvings').innerHTML = html;
}
$('carvings').addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'); if (g) { showPart(+g.dataset.go, true); return; }
  const m = e.target.closest('[data-molds]'); if (m) { openMolds(m.dataset.molds); return; }
  const ci = e.target.closest('[data-copyimg]');
  if (ci) {
    try {
      const blob = await (await fetch(ci.dataset.copyimg)).blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
      toast('Imagem copiada');
    } catch (err) { toast('O navegador não deixou copiar a imagem: use “Abrir o relevo em tamanho grande”.'); }
  }
});
/* baixar arquivo: dentro do artifact o navegador pede confirmação; fora dele, baixa direto */
const dl = window.claude && window.claude.use ? window.claude.use('downloads').catch(() => null) : null;
async function saveFile(url, filename) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    const data = await r.blob();
    if (dl) {
      const d = await dl; if (!d) { toast('Aqui não dá para baixar: abra esta página no navegador do computador.'); return; }
      await d.save({ filename, data }); toast('Arquivo salvo: ' + filename);
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast('Baixando: ' + filename);
    }
  } catch (e) { toast(e && e.code === 'declined' ? 'Você cancelou: nada foi baixado.' : 'Não consegui baixar aqui: abra a página no navegador do computador.'); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) saveFile(b.dataset.save, b.dataset.fn); });
function openMolds(k) {
  const framed = self !== top; // dentro do artifact a impressão direta é bloqueada: só o PDF funciona
  const own = new URL('moldes.html#' + k, location.href).href;
  let html = `<div class="mbar noprint"><b>Moldes em tamanho real · ${MOLDES.title(k)}</b><span class="small">Imprima em A4 com escala 100% (“tamanho real”, sem ajustar à página). Quando houver mais de uma folha, corte a de cima na linha tracejada e encoste esse corte na linha tracejada da folha de baixo, cruz com cruz. O PDF traz os moldes de todas as peças. Antes de cortar, meça a régua de 10 cm.</span><div class="row"><button class="pri" data-save="moldes.pdf" data-fn="estante-gotica-moldes-A4.pdf">Baixar todos em PDF (${MOLDES.total()} folhas A4)</button>${framed ? '' : `<button id="mPrint">Imprimir</button><a class="btn" href="${own}" target="_blank" rel="noopener">Abrir em aba própria</a>`}<button id="mClose">Fechar</button></div></div>`;
  html += MOLDES.sheets(k);
  $('molds').innerHTML = html; $('molds').hidden = false; document.body.classList.add('printmolds');
  if ($('mPrint')) $('mPrint').onclick = () => { try { window.print(); } catch (e) { toast('A impressão foi bloqueada aqui: abra a página inteira e tente de novo.'); } };
  $('mClose').onclick = closeMolds;
  $('mClose').focus();
}
function closeMolds() { $('molds').hidden = true; $('molds').innerHTML = ''; document.body.classList.remove('printmolds'); }

/* ---------- plano de corte ---------- */
const CFGKEY = KEY('chapas-v1');
const sheetCfg = Object.assign({
  S18: { L: 2750, W: 1600, kerf: 4, trim: 10, grain: true },
  S15: { L: 2500, W: 1600, kerf: 4, trim: 10, grain: true },
  C25: { L: 3000, W: 300, kerf: 4, trim: 20, grain: true },
  C38: { L: 3000, W: 300, kerf: 4, trim: 20, grain: true },
  C50: { L: 3000, W: 300, kerf: 4, trim: 20, grain: true },
  allowL: 30, allowW: 6
}, (PR.sheetDefaults || {}), store.get(CFGKEY, {}));
function cutList() {
  const out = Object.fromEntries(ORDER.map(m => [m, []]));
  for (const p of PARTS) p.cuts.forEach((c, ci) => {
    const nm = p.sh || p.name;
    const isB = MAT[c.mat].kind === 'tabua';
    for (let k = 0; k < c.qty; k++) out[c.mat].push({ n: p.n, L: c.L + (isB ? sheetCfg.allowL : 0), W: c.W + (isB ? sheetCfg.allowW : 0), fL: c.L, fW: c.W, T: c.T, key: `${p.n}-${ci}-${k}`, done: !!cutState[`${p.n}-${ci}-${k}`], lab: `${nn(p.n)} ${p.name}${c.label ? ' (' + c.label + ')' : ''} ${k + 1}/${c.qty}`, lab2: `${nn(p.n)} ${nm} ${k + 1}/${c.qty}`, lab3: `${nn(p.n)} · ${k + 1}/${c.qty}` });
  });
  return out;
}
/* Plano só com cortes retos de ponta a ponta: cada corte divide o pedaço em dois, como na esquadrejadeira e na serra circular.
   Testa várias ordens e jeitos de dividir e fica com o que gasta menos chapas e deixa a maior sobra inteira. */
function packStraight(items, cfg) {
  const SW = cfg.L - 2 * cfg.trim + cfg.kerf, SH = cfg.W - 2 * cfg.trim + cfg.kerf;
  const all = items.map(it => ({ it, w: it.L + cfg.kerf, h: it.W + cfg.kerf }));
  const rots = cfg.grain ? [0] : [0, 1], fits = o => rots.some(r => (r ? o.h : o.w) <= SW && (r ? o.w : o.h) <= SH);
  const bad = all.filter(o => !fits(o)).map(o => o.it), list = all.filter(fits);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const orders = [(a, b) => b.w - a.w || b.h - a.h, (a, b) => b.w * b.h - a.w * a.h, (a, b) => b.h - a.h || b.w - a.w];
  let best = null; const tries = list.length > 60 ? 60 : 260;
  for (let t = 0; t < tries; t++) {
    const rule = t % 3, amp = t < 9 ? 0 : 0.08 + 0.3 * rnd(), key = new Map(list.map(o => [o, 1 + amp * (rnd() - 0.5)]));
    const q = list.slice().sort((a, b) => amp ? b.w * key.get(b) - a.w * key.get(a) || b.h - a.h : orders[(t / 3 | 0) % 3](a, b));
    const sheets = [];
    for (const o of q) {
      let b = null;
      const look = (s, f, i) => { for (const r of rots) { const w = r ? o.h : o.w, h = r ? o.w : o.h; if (w > f.w || h > f.h) continue; const sc = (rule === 1 ? Math.min(f.w - w, f.h - h) : (f.h - h) + (f.w - w) * 0.02) + s.i * 1e4; if (!b || sc < b.sc) b = { sc, s, i, f, w, h, r }; } };
      for (const s of sheets) { s.free.forEach((f, i) => look(s, f, i)); }
      if (!b) { const s = { i: sheets.length, rects: [], free: [{ x: 0, y: 0, w: SW, h: SH }] }; sheets.push(s); look(s, s.free[0], 0); }
      const { s, i, f, w, h, r } = b;
      // corta primeiro no comprimento (tira inteira para a direita) ou primeiro na largura
      const across = rule === 0 ? true : rule === 2 ? f.w - w > f.h - h : (f.w - w) * f.h >= (f.h - h) * f.w;
      const cut = across ? [{ x: f.x + w, y: f.y, w: f.w - w, h: f.h }, { x: f.x, y: f.y + h, w, h: f.h - h }] : [{ x: f.x + w, y: f.y, w: f.w - w, h }, { x: f.x, y: f.y + h, w: f.w, h: f.h - h }];
      s.free.splice(i, 1, ...cut.filter(c => c.w > cfg.kerf + 1 && c.h > cfg.kerf + 1));
      s.rects.push({ x: f.x, y: f.y, w, h, rot: !!r, it: o.it });
    }
    const last = sheets[sheets.length - 1], rest = last ? Math.max(0, ...last.free.map(f => f.w * f.h)) : 0;
    if (!best || sheets.length < best.sheets.length || (sheets.length === best.sheets.length && rest > best.rest)) best = { sheets, rest };
  }
  const area = items.reduce((s, i) => s + i.L * i.W, 0) - bad.reduce((s, i) => s + i.L * i.W, 0), n = best ? best.sheets.length : 0;
  return { sheets: best ? best.sheets : [], bad, area, use: n ? area / (n * cfg.L * cfg.W) : 0, straight: true };
}
function pack(items, cfg) {
  // cortes retos sempre que der a mesma quantidade de chapas; só se gastar mais é que vale o encaixe solto
  const a = packStraight(items, cfg), b = packLoose(items, cfg);
  return b.sheets.length < a.sheets.length ? b : a;
}
function packLoose(items, cfg) {
  // MaxRects (melhor encaixe pelo lado menor) com serra (kerf) e refilo
  const SW = cfg.L - 2 * cfg.trim + cfg.kerf, SH = cfg.W - 2 * cfg.trim + cfg.kerf;
  const list = items.map(it => ({ ...it, w: it.L + cfg.kerf, h: it.W + cfg.kerf })).sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h);
  const sheets = [], bad = [];
  const place = (s, r) => {
    const nf = [];
    for (const f of s.free) {
      if (r.x >= f.x + f.w || r.x + r.w <= f.x || r.y >= f.y + f.h || r.y + r.h <= f.y) { nf.push(f); continue; }
      if (r.x > f.x) nf.push({ x: f.x, y: f.y, w: r.x - f.x, h: f.h });
      if (r.x + r.w < f.x + f.w) nf.push({ x: r.x + r.w, y: f.y, w: f.x + f.w - r.x - r.w, h: f.h });
      if (r.y > f.y) nf.push({ x: f.x, y: f.y, w: f.w, h: r.y - f.y });
      if (r.y + r.h < f.y + f.h) nf.push({ x: f.x, y: r.y + r.h, w: f.w, h: f.y + f.h - r.y - r.h });
    }
    s.free = nf.filter((a, i) => !nf.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
    s.rects.push(r);
  };
  const best = (s, it) => {
    let b = null;
    for (const f of s.free) for (const rot of cfg.grain ? [false] : [false, true]) {
      const w = rot ? it.h : it.w, h = rot ? it.w : it.h;
      if (w <= f.w && h <= f.h) { const sc = Math.min(f.w - w, f.h - h); if (!b || sc < b.sc) b = { sc, x: f.x, y: f.y, w, h, rot }; }
    }
    return b;
  };
  for (const it of list) {
    if ((it.w > SW || it.h > SH) && (cfg.grain || it.h > SW || it.w > SH)) { bad.push(it); continue; }
    let target = null, pos = null;
    for (const s of sheets) { const b = best(s, it); if (b && (!pos || b.sc < pos.sc)) { pos = b; target = s; } }
    if (!target) { target = { rects: [], free: [{ x: 0, y: 0, w: SW, h: SH }] }; sheets.push(target); pos = best(target, it); }
    place(target, { ...pos, it });
  }
  const area = items.reduce((s, i) => s + i.L * i.W, 0) - bad.reduce((s, i) => s + i.L * i.W, 0);
  return { sheets, bad, area, use: sheets.length ? area / (sheets.length * cfg.L * cfg.W) : 0 };
}
const FILL = { S18: ['#dcae7c', '#8a5a2f'], S15: ['#e6c98f', '#94702f'], C25: ['#d9a08a', '#8a4a34'], C38: ['#cd9079', '#70392a'], C50: ['#c58670', '#4f2318'] };
function drawSheet(s, cfg, idx, mat) {
  const board = MAT[mat].kind === 'tabua';
  const sy = board ? 2.2 : 1, W = 1000, sc = W / cfg.L, H = cfg.W * sc * sy, [fill, edge] = FILL[mat];
  const fs = 14, RH = 34;
  let area = 0;
  const r = s.rects.map(({ x, y, it, rot }, i) => {
    area += it.L * it.W;
    const pw = (rot ? it.W : it.L) * sc, ph = (rot ? it.L : it.W) * sc * sy, px = (cfg.trim + x) * sc, py = (cfg.trim + y) * sc * sy;
    const id = `cl${mat}${idx}_${i}`;
    const two = ph > fs * 2.5 && pw > 70, one = ph > fs * 1.25 && pw > 46;
    let t = '';
    const fit = s => s.length * fs * 0.485 < pw - 8;
    const lab = [it.lab2, it.lab3, String(it.n)].find(fit) || String(it.n);
    const fit2 = s => s.length * fs * 0.44 < pw - 8;
    const dims = (board ? [`${it.fL} × ${it.fW} (bruto ${it.L} × ${it.W})`, `${it.fL} × ${it.fW}`] : [`${it.L} × ${it.W}`]).find(fit2) || '';
    if (one) t = `<g clip-path="url(#${id})"><text x="${(px + 6).toFixed(1)}" y="${(py + fs + 3).toFixed(1)}" font-size="${fs}" font-weight="700">${esc(lab)}</text>` +
      (two ? `<text x="${(px + 6).toFixed(1)}" y="${(py + fs * 2.15 + 4).toFixed(1)}" font-size="${fs * 0.9}">${dims}</text>` : '') + '</g>';
    else if (pw > 16 && ph > 11) t = `<text x="${(px + pw / 2).toFixed(1)}" y="${(py + ph / 2 + 4).toFixed(1)}" font-size="${Math.min(fs, ph - 2)}" text-anchor="middle" font-weight="700">${it.n}</text>`;
    return `<clipPath id="${id}"><rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}"/></clipPath>` +
      `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="${it.done ? 'url(#cutp)' : fill}" stroke="${edge}" stroke-width="1.1"><title>${esc(it.lab)} · ${dims}</title></rect>${t}` +
      (it.done ? `<path d="M${px.toFixed(1)},${py.toFixed(1)} L${(px + pw).toFixed(1)},${(py + ph).toFixed(1)}" stroke="#5c564a" stroke-width="1.5"/>` : '');
  }).join('');
  const tick = board ? 250 : 100, big = board ? 1000 : 500;
  let ruler = `<path d="M0,${H + 8} H${W}" stroke="#6b6253" stroke-width="1"/>`;
  for (let m = 0; m <= cfg.L; m += tick) ruler += `<path d="M${(m * sc).toFixed(1)},${H + (m % big ? 6 : 3)} V${H + (m % big ? 10 : 13)}" stroke="#6b6253"/>`;
  for (let m = 0; m <= cfg.L; m += big) ruler += `<text x="${(m * sc).toFixed(1)}" y="${H + RH - 4}" font-size="14" fill="#6b6253" text-anchor="${m === 0 ? 'start' : m + big > cfg.L ? 'end' : 'middle'}">${m.toLocaleString('pt-BR')}${m + big > cfg.L ? ' mm' : ''}</text>`;
  return `<div class="sheet"><div class="cap"><span><b>${board ? 'Tábua' : 'Chapa'} ${idx + 1}</b> · ${s.rects.length} ${s.rects.length > 1 ? 'cortes' : 'corte'}</span><span>${board ? 'altura desenhada 2,2 vezes maior · ' : ''}${Math.round(area / (cfg.L * cfg.W) * 100)}% aproveitada</span></div>
    <svg viewBox="-2 -2 ${W + 4} ${H + RH + 4}" role="img" aria-label="Distribuição das peças na ${board ? 'tábua' : 'chapa'} ${idx + 1}" fill="#2b2118" font-family="Barlow, sans-serif">
    <defs><pattern id="cutp" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#d8d2c4"/><path d="M0,0 L0,10" stroke="#8d8576" stroke-width="2.5"/></pattern></defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="#f4ecd9" stroke="#6b6253" stroke-width="1.5"/>${r}${ruler}</svg></div>`;
}
const badTxt = bad => [...new Set(bad.map(b => b.n))].map(n => { const g = bad.filter(b => b.n === n); return `${g.length}× peça ${n} ${esc((pn(n).sh || pn(n).name).toLowerCase())} (${g[0].L} × ${g[0].W})`; }).join(', ');
function renderCuts() {
  const cl = cutList();
  let html = '';
  for (const mat of ORDER) {
    const cfg = sheetCfg[mat], res = pack(cl[mat], cfg), board = MAT[mat].kind === 'tabua';
    lastPack[mat] = res;
    const n = res.sheets.length, word = board ? (n === 1 ? 'tábua' : 'tábuas') : (n === 1 ? 'chapa' : 'chapas');
    const m3 = board ? n * cfg.L * cfg.W * MAT[mat].rough * 1e-9 : 0;
    html += `<h3 style="margin-top:30px">${esc(MAT[mat].name)}: ${n} ${word}${board ? ` ${n > 1 ? 'brutas' : 'bruta'} · ${num(m3, 3)} m³` : ''} <span class="small">· aproveitamento ${Math.round(res.use * 100)}%</span></h3>
      <div class="matrow" data-m="${mat}">
        <label>${board ? 'Comprimento da tábua' : 'Comprimento da chapa'} (mm)<input type="number" id="cfg-${mat}-L" value="${cfg.L}" min="300" step="10"></label>
        <label>Largura (mm)<input type="number" id="cfg-${mat}-W" value="${cfg.W}" min="50" step="10"></label>
        <label>Espessura da serra (mm)<input type="number" id="cfg-${mat}-kerf" value="${cfg.kerf}" min="0" step="0.5"></label>
        <label>Refilo por lado (mm)<input type="number" id="cfg-${mat}-trim" value="${cfg.trim}" min="0" step="1"></label>
        ${board ? '' : `<label class="row ck" style="color:var(--ink)"><input type="checkbox" id="cfg-${mat}-grain" ${cfg.grain ? 'checked' : ''}> Respeitar o veio</label>`}
      </div>
      ${board ? `<p class="small">Tábua bruta de ${num(MAT[mat].rough)} mm, aplainada para ${MAT[mat].T}. Cada peça aparece com a medida final e, entre parênteses, a medida a cortar na tábua bruta, com a sobra para aplainar. Peça pequena mostra só o que cabe: a medida completa está em “Copiar lista de cortes”. Veio sempre no comprimento da tábua.</p>` : ''}
      ${res.bad.length ? `<p class="nofit"><b>Não cabe neste tamanho:</b> ${badTxt(res.bad)}. Aumente ${board ? 'a tábua' : 'a chapa'}: o orçamento fica parado até tudo caber.</p>` : ''}
      ${res.sheets.length ? `<p class="small">${res.straight ? 'Todos os cortes são retos, de ponta a ponta do pedaço: corte primeiro no comprimento e depois na largura.' : 'Aqui há cortes que param no meio da chapa: termine-os na fita ou na tico-tico.'}</p>` : ''}
      <div class="sheets${board ? ' boards' : n === 1 ? ' one' : ''}">${res.sheets.map((s, i) => drawSheet(s, cfg, i, mat)).join('')}</div>`;
  }
  $('layouts').innerHTML = html;
  const nCh = m => lastPack[m].sheets.length, nb = CEDRO.reduce((s, m) => s + nCh(m), 0);
  const mlin = CEDRO.reduce((s, m) => s + nCh(m) * sheetCfg[m].L / 1000, 0), m3 = CEDRO.reduce((s, m) => s + cedroQty(m).m3, 0);
  stats = { m3, mlin, kg: totalKg };
  const st = [
    ...['S18', 'S15'].map(m => [nCh(m), `${nCh(m) > 1 ? 'chapas' : 'chapa'} de sarrafeado de ${MAT[m].T} mm (${Math.round(lastPack[m].use * 100)}% aproveitada${nCh(m) > 1 ? 's' : ''})`]),
    [nb, `tábuas de cedro: ${CEDRO.map(m => `${nCh(m)} de ${num(MAT[m].rough)} mm`).join(', ')}`],
    [`${num(mlin, 0)} m`, 'lineares de tábua de cedro'],
    [`${num(m3, 3)} m³`, 'de cedro bruto para comprar'],
    [`≈ ${num(totalKg, 0)} kg`, 'peso da estante pronta']
  ];
  $('stats').innerHTML = st.map(s => `<div><b>${s[0]}</b><span>${esc(s[1])}</span></div>`).join('');
}
$('allowRow').innerHTML = `<label>Sobra no comprimento do cedro (mm)<input type="number" id="cfg-allowL" value="${sheetCfg.allowL}" min="0" step="5"></label><label>Sobra na largura do cedro (mm)<input type="number" id="cfg-allowW" value="${sheetCfg.allowW}" min="0" step="1"></label>`;
document.querySelector('#plano').addEventListener('change', e => {
  const m = e.target.id.match(/^cfg-(\w+)-(\w+)$/); const a = e.target.id.match(/^cfg-(allowL|allowW)$/);
  if (a) sheetCfg[a[1]] = Math.max(0, +e.target.value || 0);
  else if (m) { const [, mat, k] = m; sheetCfg[mat][k] = k === 'grain' ? e.target.checked : Math.max(0, +e.target.value || 0); }
  else return;
  store.set(CFGKEY, sheetCfg); renderCuts(); renderCarving(); renderChecks(lastInfo); renderBudget();
});
const cutTxt = () => {
  let t = `LISTA DE CORTES — Estante gótica ${P.M.W} × ${P.M.H} × ${P.M.D} mm (largura × altura × fundura)\nMedidas finais em mm (comprimento × largura × espessura). Cedro: some ${sheetCfg.allowL} mm no comprimento e ${sheetCfg.allowW} mm na largura para aplainar.\n`;
  for (const mat of ORDER) {
    const n = lastPack[mat].sheets.length;
    t += `\n${MAT[mat].name.toUpperCase()} (${n} ${MAT[mat].kind === 'tabua' ? (n > 1 ? 'tábuas' : 'tábua') : (n > 1 ? 'chapas' : 'chapa')} de ${sheetCfg[mat].L} × ${sheetCfg[mat].W})\n`;
    for (const p of PARTS) p.cuts.filter(c => c.mat === mat).forEach(c => (t += `${nn(p.n)}  ${c.qty}× ${c.L} × ${c.W} × ${c.T}  ${p.name}${c.label ? ' (' + c.label + ')' : ''}\n`));
  }
  return t;
};
$('copyCuts').onclick = () => copy(cutTxt(), 'Lista de cortes copiada');
$('copyCsv').onclick = () => {
  let t = 'Peça;Nome;Qtd;Comprimento (mm);Largura (mm);Espessura (mm);Material;Corte bruto C (mm);Corte bruto L (mm);Veio;Observação\n';
  for (const p of PARTS) for (const c of p.cuts) {
    const b = MAT[c.mat].kind === 'tabua';
    t += [nn(p.n), p.name, c.qty, c.L, c.W, c.T, MAT[c.mat].name, b ? c.L + sheetCfg.allowL : c.L, b ? c.W + sheetCfg.allowW : c.W, p.grain, c.label || ''].map(v => /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';') + '\n';
  }
  copy(t, 'Planilha copiada: cole no Excel ou no Google Planilhas');
};

/* ---------- ferragens ---------- */
$('htable').innerHTML = '<thead><tr><th>Item</th><th class="num">Qtd</th><th>Onde usa</th></tr></thead><tbody>' +
  P.hardware.map(h => `<tr><td>${h.F ? `<span class="k hwk sm">${h.F}</span> ` : ''}<b>${esc(h.name)}</b></td><td class="num">${qn(h.qty)} ${esc(plural(h.unit, h.qty))}</td><td class="small">${esc(h.where)}</td></tr>`).join('') + '</tbody>';

/* ---------- orçamento ---------- */
// chapa: só entra a oferta do mesmo tamanho do plano de corte
const sizeOf = o => { const m = /(\d),(\d\d) × (\d),(\d\d) m/.exec(o.priceUnit || ''); return m ? [+(m[1] + m[2]) * 10, +(m[3] + m[4]) * 10] : null; };
const SHEETOF = { sarrafeado18: 'S18', sarrafeado15: 'S15' };
const offersOf = id => (PR.items.find(i => i.id === id) || { offers: [] }).offers.filter(o => { if (!(o.price > 0)) return false; const c = SHEETOF[id] && sheetCfg[SHEETOF[id]], z = c && sizeOf(o); return !z || (Math.abs(z[0] - c.L) < 15 && Math.abs(z[1] - c.W) < 15); });
const LABOR = [
  ['lCorte', 'Corte e preparação (aplainar, desdobrar, colar blocos)', 24], ['lCaixa', 'Soco, caixa e prateleiras', 14], ['lQuadro', 'Quadros das laterais e almofadas', 14],
  ['lTupia', 'Molduras, ogivas, cornijas, pilastras e colunas (tupia e torno)', 26], ['lArco', 'Arco, cumeeiras e montantes', 16], ['lEntalhe', 'Entalhe à mão (sem CNC)', 80],
  ['lMod', 'Montagem', 18], ['lAcab', 'Acabamento (lixa, tingidor, seladora, verniz)', 22], ['lLocal', 'Entrega e montagem no local (2 pessoas)', 6]
];
const CNC = [['rend', 'Rendilhado com 3 ogivas', 2, 450], ['nicho', 'Nicho do meio', 1, 300], ['ogivaL', 'Ogiva do lado', 2, 300], ['torreao', 'Torreão com nicho', 2, 230], ['torre', 'Torre (4 faces)', 2, 600]];
const CNC_FINISH = 14; // horas de acabamento à mão depois da CNC
$('labor').innerHTML = `<label>Valor da sua hora (R$)<input type="number" id="hora" value="60" min="0" step="1"></label>` +
  LABOR.map(([id, n, h]) => `<label>${esc(n)} (h)<input type="number" id="${id}" value="${h}" min="0" step="0.5"></label>`).join('');
$('cncbox').innerHTML = `<label class="row ck"><input type="checkbox" id="useCnc" checked> Entalhe em CNC terceirizada (preço por peça)</label>
  <div class="fields" id="cncFields">${CNC.map(([id, n, q, v]) => `<label>${esc(n)} ×${q} (R$/peça)<input type="number" id="cnc-${id}" value="${v}" min="0" step="10"></label>`).join('')}
  <label>Acabamento à mão das peças da CNC (h)<input type="number" id="cncFin" value="${CNC_FINISH}" min="0" step="1"></label></div>
  <p class="small">Preço de CNC por peça é estimativa para começar: ${esc(PR.cncNote || 'peça orçamento a uma oficina de usinagem com o mapa de relevo de cada peça.')}</p>`;
function cedroQty(mat) { const res = lastPack[mat]; if (!res) return { boards: 0, m3: 0 }; const cfg = sheetCfg[mat]; return { boards: res.sheets.length, m3: res.sheets.length * cfg.L * cfg.W * MAT[mat].rough * 1e-9 }; }
function matLines() {
  const L = [['S18', 'sarrafeado18'], ['S15', 'sarrafeado15']].map(([m, id]) => ({ id, name: MAT[m].name, qty: lastPack[m] ? lastPack[m].sheets.length : 0, unit: 'chapa', from: 'plano' }));
  for (const [m, id] of [['C25', 'cedro25'], ['C38', 'cedro38'], ['C50', 'cedro50']]) { const q = cedroQty(m); L.push({ id, name: `Cedro rosa bruto de ${num(MAT[m].rough)} mm (${q.boards} ${q.boards > 1 ? 'tábuas' : 'tábua'})`, qty: +q.m3.toFixed(3), unit: 'm³', from: 'plano', m3: true }); }
  for (const h of P.hardware) L.push({ id: h.id, name: h.name, qty: h.qty, unit: h.unit });
  return L;
}
const chosen = store.get(KEY('loja-v1'), {});
const myq = store.get(KEY('cotacao-v1'), {});
function lineCost(l, o) {
  if (l.m3) { if (/m³|m3/.test(o.priceUnit || '')) return { n: l.qty, cost: l.qty * o.price, txt: `${num(l.qty, 3)} m³ × ${brl(o.price)}` }; const v = o.m3 || 0; const n = v ? Math.ceil(l.qty / v) : 0; return { n, cost: n * o.price, txt: `${n} × ${brl(o.price)}` }; }
  if (o.each) { const k = l.qty / o.each.length, cost = o.each.reduce((s, p) => s + p * k, 0); return { n: l.qty, cost, txt: `${o.each.map(p => `${k}× ${brl(p)}`).join(' + ')}` }; }
  const pk = o.pack || 1; const n = Math.ceil(l.qty / pk - 1e-6); return { n, cost: n * o.price, txt: `${n}× ${brl(o.price)} (${o.priceUnit || 'un'})` };
}
// o mais barato entre os iguais ao pedido e com estoque; parecido ou sem estoque só se não houver outro
function bestOffer(l) { let b = null; const all = offersOf(l.id), ok = all.filter(o => !o.sim && !o.out); for (const o of ok.length ? ok : all) { const c = lineCost(l, o).cost; if (c > 0 && (!b || c < b.c)) b = { o, c }; } return b; }
function lineValue(l) {
  if (myq[l.id] > 0) return { cost: myq[l.id] * l.qty, src: 'Minha cotação', o: null };
  const os = offersOf(l.id);
  let o = os.find(x => x.store + ' · ' + x.product === chosen[l.id]);
  if (!o) { const b = bestOffer(l); o = b && b.o; }
  if (!o) { const it = PR.items.find(i => i.id === l.id); if (it && it.ref) return { cost: it.ref.price * l.qty, src: 'estimativa', o: null, ref: it.ref }; return { cost: 0, src: 'sem preço', o: null }; }
  return { cost: lineCost(l, o).cost, src: o.store, o };
}
let budget = {};
function renderBudget() {
  if (!lastPack.S18) renderCuts();
  const lines = matLines();
  $('matsrc').textContent = `Chapas e cedro saem do plano de corte (cedro em m³ de tábua bruta); ferragens na embalagem em que a loja vende. Preços pesquisados em ${PR.dateTxt || '—'}; o menor preço já vem escolhido. Nas chapas, só aparecem as do mesmo tamanho do plano de corte. “Minha cotação” é o seu preço por unidade (chapa, m³ ou peça) e substitui o da loja.`;
  $('mtable').innerHTML = '<thead><tr><th>Item</th><th class="num">Qtd</th><th>Loja (total da linha)</th><th>Minha cotação (R$/un)</th><th class="num">Total</th></tr></thead><tbody>' + lines.map(l => {
    const os = offersOf(l.id), v = lineValue(l);
    return `<tr><td>${esc(l.name)}${l.from ? ' <span class="tag">do plano</span>' : ''}</td><td class="num">${l.m3 ? num(l.qty, 3) : qn(l.qty)} ${esc(plural(l.unit, l.qty))}</td>
      <td><select data-l="${l.id}" aria-label="Loja para ${esc(l.name)}">${os.length ? os.map(o => `<option value="${esc(o.store + ' · ' + o.product)}" ${v.o === o ? 'selected' : ''}>${esc(o.store)}${o.out ? ' (sem estoque)' : ''}${o.sim ? ' (parecido)' : ''} · ${brl(lineCost(l, o).cost)} · ${esc(o.priceUnit)}</option>`).join('') : `<option>${v.ref ? 'nenhuma loja online' : 'sem oferta'}</option>`}</select>${v.o ? `<span class="small ofn"><a href="${esc(v.o.url)}" target="_blank" rel="noopener">${esc(v.o.product)}</a>${v.o.out ? ' · <b>sem estoque no dia</b>' : ''}${v.o.sim ? ` · <b>parecido, não igual: ${esc(v.o.sim)}</b>` : ''}</span>` : v.ref ? '<span class="small ofn"><b>Estimativa.</b> Peça preço na madeireira.</span>' : ''}</td>
      <td><input type="number" min="0" step="0.01" id="q-${l.id}" data-q="${l.id}" value="${myq[l.id] || ''}" placeholder="—" aria-label="Minha cotação para ${esc(l.name)}"></td>
      <td class="num">${v.cost ? brl(v.cost) + (v.ref ? `<br><span class="small" title="${esc(v.ref.note)}">estimativa: ${brl(v.ref.price)}/m³</span>` : '') : '<span class="small">sem preço</span>'}</td></tr>`;
  }).join('') + '</tbody>';
  const material = lines.reduce((s, l) => s + lineValue(l).cost, 0);
  const hora = +$('hora').value || 0, useCnc = $('useCnc').checked;
  $('cncFields').hidden = !useCnc;
  const horas = LABOR.reduce((s, [id]) => s + (id === 'lEntalhe' && useCnc ? 0 : (+$(id).value || 0)), 0) + (useCnc ? (+$('cncFin').value || 0) : 0);
  $('lEntalhe').disabled = useCnc;
  const cnc = useCnc ? CNC.reduce((s, [id, , q]) => s + q * (+$('cnc-' + id).value || 0), 0) : 0;
  const mo = horas * hora;
  const frete = +$('frete').value || 0, desg = mo * (+$('desg').value || 0) / 100;
  const custo = material + mo + cnc + frete + desg;
  const lucro = custo * (+$('lucro').value || 0) / 100;
  const impP = (+$('imp').value || 0) / 100;
  const preco = (custo + lucro) / (1 - Math.min(impP, 0.9));
  const imp = preco * impP;
  const vista = preco * (1 - (+$('desc').value || 0) / 100);
  const n = Math.max(1, Math.round(+$('parc').value || 1)), j = (+$('juros').value || 0) / 100;
  const parcela = j > 0 ? preco * j / (1 - Math.pow(1 + j, -n)) : preco / n;
  const parts = [['Material', material], ['Mão de obra', mo], ['CNC', cnc], ['Frete e entrega', frete], ['Desgaste', desg], ['Lucro', lucro], ['Impostos', imp]];
  const mx = Math.max(...parts.map(p => p[1]), 1);
  const missing = lines.filter(l => !lineValue(l).cost).length, est = lines.filter(l => lineValue(l).ref).length;
  const nofit = ORDER.filter(m => lastPack[m] && lastPack[m].bad.length);
  if (nofit.length) {
    $('total').innerHTML = `<small>Preço para o cliente</small><div class="price">—</div><small class="warnline">Tem peça que não cabe no tamanho escolhido no plano de corte: ${nofit.map(m => `${esc(MAT[m].name)}: ${badTxt(lastPack[m].bad)}`).join('; ')}. Acerte o tamanho em “Projeto e corte” para o preço voltar.</small>`;
    budget = { lines, material, nofit: true }; renderCompare(lines); saveInputs(); return;
  }
  $('total').innerHTML = `<small>Preço para o cliente (frete incluso)</small><div class="price">${brl(preco)}</div>
    <p style="margin:6px 0 0">À vista: <b>${brl(vista)}</b> · ou ${n}× de <b>${brl(parcela)}</b>${j > 0 ? ` (total ${brl(parcela * n)})` : ' sem juros'}</p>
    <small style="margin-top:6px">${num(horas, 1)} h de trabalho · custo total ${brl(custo)} · prazo ${esc($('prazo').value)} dias úteis</small>
    ${est ? `<small class="warnline">O cedro entra por estimativa (${brl((lines.map(lineValue).find(v => v.ref) || { ref: { price: 0 } }).ref.price)}/m³): nenhuma loja online vende cedro por m³. Ponha o preço da madeireira em “Minha cotação”.</small>` : ''}
    <small class="warnline">Também são estimativa: ${cnc ? `a CNC (${brl(cnc)}), que nenhuma oficina publica por peça, e ` : ''}o frete (${brl(frete)}). Os preços das lojas não incluem o envio até Cuiabá: some se comprar de fora.</small>
    ${missing ? `<small class="warnline">${missing} ${missing > 1 ? 'itens' : 'item'} sem preço: preencha “Minha cotação”.</small>` : ''}
    <div class="bars">${parts.map(p => `<div><span>${p[0]}</span><i style="width:${(p[1] / mx * 100).toFixed(1)}%"></i><span>${brl(p[1])}</span></div>`).join('')}</div>`;
  budget = { lines, material, mo, cnc, preco, vista, n, parcela, j, horas };
  renderCompare(lines);
  saveInputs();
}
$('mtable').addEventListener('change', e => {
  if (e.target.dataset.l) { chosen[e.target.dataset.l] = e.target.value; store.set(KEY('loja-v1'), chosen); }
  if (e.target.dataset.q) { const v = +e.target.value; if (v > 0) myq[e.target.dataset.q] = v; else delete myq[e.target.dataset.q]; store.set(KEY('cotacao-v1'), myq); }
  renderBudget();
});
document.querySelector('#orcamento').addEventListener('input', e => { if (e.target.closest('#mtable')) return; clearTimeout(renderBudget.h); renderBudget.h = setTimeout(renderBudget, 120); });
const INKEY = KEY('orc-v1');
function saveInputs() { const o = {}; document.querySelectorAll('#orcamento .fields input, #useCnc').forEach(i => (o[i.id] = i.type === 'checkbox' ? i.checked : i.value)); store.set(INKEY, o); }
(() => { const o = store.get(INKEY, {}); for (const [k, v] of Object.entries(o)) { const el = $(k); if (!el) continue; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; } })();

function renderCompare(lines) {
  const stores = [...new Set(lines.flatMap(l => offersOf(l.id).map(o => o.store)))];
  const blocked = (PR.blocked || []);
  $('blocked').innerHTML = blocked.length ? `<b>Lojas que bloquearam a pesquisa:</b> ${blocked.map(esc).join(' · ')}` : '';
  if (!stores.length) { $('ctable').innerHTML = ''; $('cmpsrc').textContent = 'Sem preços pesquisados.'; return; }
  $('cmpsrc').textContent = `Preços pesquisados em ${PR.dateTxt || PR.date}, sem frete. Cada célula já considera a embalagem (ex.: caixa com 100) e, no cedro, os m³ do plano de corte. Clique no preço para abrir o produto. “Parecido” é o que serve, mas não é igual ao pedido; ele e o “sem estoque” não entram na soma. Preços mudam todo dia: confira antes de comprar.`;
  const tot = Object.fromEntries(stores.map(s => [s, { v: 0, n: 0 }]));
  let comb = 0, combN = 0;
  const rows = lines.map(l => {
    const b = bestOffer(l);
    if (b) { comb += b.c; combN++; }
    const cells = stores.map(s => {
      const all = offersOf(l.id).filter(o => o.store === s), good = all.filter(o => !o.sim && !o.out), os = good.length ? good : all;
      if (!os.length) return '<td class="num small">—</td>';
      const o = os.reduce((a, x) => (lineCost(l, x).cost < lineCost(l, a).cost ? x : a));
      const c = lineCost(l, o).cost; if (!o.sim && !o.out) { tot[s].v += c; tot[s].n++; }
      const isBest = b && b.o === o;
      return `<td class="num${isBest ? ' best' : ''}"><a href="${esc(o.url)}" target="_blank" rel="noopener" title="${esc(o.product)}${o.pack > 1 ? ' — embalagem com ' + o.pack : ''}">${brl(c)}</a>${o.out ? '<br><span class="small warnt">sem estoque</span>' : o.sim ? '<br><span class="small warnt">parecido</span>' : ''}</td>`;
    }).join('');
    return `<tr><td>${esc(l.name)} <span class="small">(${l.m3 ? num(l.qty, 3) : qn(l.qty)} ${esc(plural(l.unit, l.qty))})</span></td>${cells}</tr>`;
  });
  $('ctable').innerHTML = `<thead><tr><th>Item</th>${stores.map(s => `<th class="num">${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}
    <tr><td><b>Total na loja</b></td>${stores.map(s => `<td class="num"><b>${brl(tot[s].v)}</b><br><span class="small">${tot[s].n} de ${lines.length} itens</span></td>`).join('')}</tr></tbody>`;
  const full = stores.filter(s => tot[s].n === lines.length).sort((a, b) => tot[a].v - tot[b].v);
  const most = stores.slice().sort((a, b) => tot[b].n - tot[a].n || tot[a].v - tot[b].v)[0];
  const none = lines.filter(l => !offersOf(l.id).length).map(l => l.name);
  $('cmptotals').innerHTML = `<div class="check"><b>Combinação mais barata</b><span class="big">${brl(comb)}</span><p>Comprando cada item onde está mais barato (em verde na tabela): ${combN} de ${lines.length} itens. Some o frete de cada loja.</p></div>` +
    (full.length ? `<div class="check"><b>Tudo numa loja só</b><span class="big">${brl(tot[full[0]].v)}</span><p>${esc(full[0])} tem todos os itens.</p></div>` :
      `<div class="check warn"><b>Nenhuma loja tem tudo</b><p>A que mais tem é ${esc(most)} (${tot[most].n} de ${lines.length} itens, ${brl(tot[most].v)}).</p></div>`) +
    (none.length ? `<div class="check warn"><b>Sem preço online</b><p>${none.map(esc).join(', ')}. Use “Minha cotação” com o preço da madeireira de Cuiabá ou Várzea Grande.</p></div>` : '');
}
$('copyWpp').onclick = () => {
  renderBudget();
  if (budget.nofit) return toast('Acerte o plano de corte antes: tem peça que não cabe.');
  const b = budget, nome = $('cliente').value.trim();
  const t = `Olá${nome ? ', ' + nome : ''}! Segue o orçamento da estante gótica:

*Estante gótica com arco e torres*
• Medidas: 1,02 m de largura × 2,20 m de altura × 47 cm de fundura
• Cedro rosa maciço em toda a frente, no arco, nas colunas, nas torres e nas molduras
• Corpo, fundo e prateleiras em sarrafeado de currupixá, com borda de cedro maciço
• 1 prateleira fixa no arco e 4 reguláveis
• Frontão vazado com ogivas e 2 torres entalhadas
• Acabamento nogueira com seladora e verniz PU fosco
• Vai em partes e é montada e presa na parede no local

*Valor à vista:* ${brl(b.vista)}
*Parcelado:* ${b.n}× de ${brl(b.parcela)}${b.j > 0 ? '' : ' sem juros'} (total ${brl(b.parcela * b.n)})
Frete, entrega e montagem em Cuiabá e Várzea Grande inclusos.

Prazo de entrega: ${$('prazo').value} dias úteis após a confirmação.
Orçamento válido por 7 dias.`;
  copy(t, 'Orçamento copiado. É só colar no WhatsApp.');
};
$('copyShop').onclick = () => {
  renderBudget();
  if (budget.nofit) return toast('Acerte o plano de corte antes: tem peça que não cabe.');
  let t = `LISTA DE COMPRAS — Estante gótica (${PR.dateTxt || ''})\n\n`;
  for (const l of budget.lines) {
    const v = lineValue(l);
    t += `• ${l.name} — ${l.m3 ? num(l.qty, 3) : qn(l.qty)} ${plural(l.unit, l.qty)}`;
    if (v.o) { const c = lineCost(l, v.o); t += ` — ${v.o.store}: ${c.txt} = ${brl(c.cost)}\n  ${v.o.url}\n`; }
    else if (v.src === 'Minha cotação') t += ` — minha cotação: ${brl(v.cost)}\n`;
    else if (v.ref) t += ` — sem loja online; estimativa ${brl(v.ref.price)}/m³ = ${brl(v.cost)} (cotar na madeireira, pedir DOF)\n`;
    else t += ' — sem preço\n';
  }
  t += `\nTotal do material: ${brl(budget.material)}`;
  copy(t, 'Lista de compras copiada');
};

/* ---------- início ---------- */
$('pnotes').textContent = PR.notes || '';
renderCards();
renderCuts();
renderCarving();
let lastInfo = null;
renderChecks(null);
route();
Viewer.init($('stage'), (got, total, msg) => {
  if (got === -1) { $('loadmsg').textContent = msg || 'Abrindo…'; $('loadbar').style.width = '100%'; return; }
  if (got === -2) { $('loadmsg').textContent = 'Separando as peças…'; $('loadbar').style.width = Math.round((total || 0) * 100) + '%'; $('loadsub').textContent = 'quase pronto'; return; }
  $('loadbar').style.width = Math.min(100, got / total * 100).toFixed(1) + '%';
  $('loadsub').textContent = `${(got / 1048576).toFixed(1)} de ${(total / 1048576).toFixed(1)} MB`;
}).then(async info => {
  $('load').remove();
  if (curPart) Viewer.isolate(curPart); else if (curStep != null) setStep(curStep); // clicou antes de o modelo abrir
  lastInfo = info;
  renderChecks(info);
  $('fp').textContent = info.fingerprint.ok ? `Modelo 3D conferido: é o seu arquivo original, sem nenhuma mudança. Separado em ${info.split.pieces} partes, ${info.split.lost ? 'com ' + info.split.lost + ' lascas de fora' : 'sem deixar nada de fora'}.` : 'Atenção: o modelo não confere com o original';
  // desenho de cada peça tirado do próprio modelo, para as fichas
  const t = await Viewer.thumbs(PARTS.filter(p => p.mesh.length).map(p => ({ n: p.n, ids: [p.mesh[0]] })));
  Object.assign(THUMB, t);
  renderCards();
}).catch(err => { $('loadmsg').textContent = 'Não consegui abrir o modelo 3D.'; $('loadsub').textContent = 'A internet pode ter caído. Confira a conexão e tente de novo.'; const b = document.createElement('button'); b.textContent = 'Tentar de novo'; b.onclick = () => location.reload(); $('load') && $('load').append(b); console.error(err); });
}
