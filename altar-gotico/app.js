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
const KEY = k => 'altar-gotico-' + k;

/* ---------- abas ---------- */
function route() {
  const h = location.hash === '#orcamento' ? 'orcamento' : 'projeto';
  for (const t of ['projeto', 'orcamento']) { $(t).hidden = t !== h; $('t-' + t).removeAttribute('aria-current'); if (t === h) $('t-' + t).setAttribute('aria-current', 'page'); }
  if (h === 'projeto') Viewer.redraw && Viewer.redraw();
  if (h === 'orcamento') renderBudget();
}
addEventListener('hashchange', route);

/* ---------- peças e cortes ---------- */
const MAT = P.MAT, PARTS = P.parts, STEP = P.STEP;
const unitsOf = p => p.cuts.flatMap((c, ci) => Array.from({ length: c.qty }, (_, k) => ({ key: `${p.n}-${ci}-${k}`, lab: `${k + 1}${p.cuts.length > 1 ? String.fromCharCode(97 + ci) : ''}`, c })));
const differs = p => p.cuts.length > 1 || p.cuts[0].L !== p.L || p.cuts[0].W !== p.W || p.cuts[0].T !== p.T || p.cuts[0].qty !== p.qty;
const matName = m => MAT[m].name;
const THUMB = {};
const woodUnits = PARTS.reduce((s, p) => s + p.qty, 0);
const hwUnits = P.hardware.filter(h => h.F).reduce((s, h) => s + h.qty, 0);

/* desenho isométrico de uma tábua, para as peças que não existem na malha */
function isoSVG(p, cls = '') {
  const col = { S18: ['#e2b585', '#c18a57', '#a7743f'], S15: ['#ecc999', '#cfa56f', '#b78d58'], C25: ['#d9a48c', '#b07a62', '#8f5b45'], C50: ['#c98f78', '#9d644e', '#7b4937'] }[p.mat] || ['#ddd', '#bbb', '#999'];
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
  <div class="mats">${['S18', 'S15', 'C25', 'C50'].map(m => `<span><i style="border-color:${MAT[m].color}"></i>${esc(MAT[m].short)}</span>`).join('')}</div>`;
const liHTML = p => `<li data-n="${p.n}" tabindex="0" title="${esc(p.name)}"><span class="k${p.mesh.length ? '' : ' int'}">${nn(p.n)}</span><div><b>${esc(p.sh || p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}</b><span>${p.L} × ${p.W} × ${p.T} mm</span></div></li>`;
const HWD = P.hardware.filter(h => h.F);
const HWSHORT = { F1: 'Minifix 15', F2: 'Cavilha 8', F3: 'Parafuso 40', F4: 'Parafuso 25', F5: 'Dobradiça 2"', F6: 'Fechadura', F7: 'Ferrolho', F8: 'Cantoneira' };
const HWDESC = { F1: 'tambor Ø15 + haste', F2: 'Ø8 × 40 mm', F3: 'Ø4 × 40 mm', F4: 'Ø4 × 25 mm', F5: 'latão, 50 mm', F6: '2 chaves', F7: 'latão', F8: 'aço, abas de 40 mm' };
$('plistL').innerHTML = PARTS.filter(p => p.n <= 21).map(liHTML).join('');
$('plistR').innerHTML = PARTS.filter(p => p.n > 21).map(liHTML).join('') + `<li class="fh" aria-hidden="true">Ferragens (ampliadas)</li><li class="hwgrid">` +
  HWD.map(h => `<div title="${esc(h.name)} · ${esc(HWDESC[h.F] || '')}"><span class="k hwk">${h.F}</span><b>${esc(HWSHORT[h.F])} ×${h.qty}</b></div>`).join('') + '</li>';
$('sumline').textContent = `${woodUnits} peças de madeira · ${hwUnits} ferragens`;
for (const id of ['plistL', 'plistR']) {
  const el = $(id);
  el.addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n); } });
  el.addEventListener('pointerover', e => { const li = e.target.closest('li[data-n]'); if (li) Viewer.hover(PARTS.find(p => p.n === +li.dataset.n)); });
  el.addEventListener('pointerleave', () => Viewer.hover(null));
}

/* ---------- fichas das peças ---------- */
const CUTKEY = KEY('cortes-v1');
let cutState = store.get(CUTKEY, {});
let filter = 'Todas';
const FILTERS = ['Todas', 'Mesa', 'Frontal', 'Retábulo', 'Sacrário', 'Cornijas e molduras', 'Entalhes', 'Ferragens', '|', 'Faltam cortar'];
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
    <button class="go" data-go="${p.n}">Ver no 3D</button></article>`;
}
function hwCardHTML(h) {
  return `<article class="pc hwcard"><div class="ph"><div><h3>${esc(h.name)}</h3><span class="grp">Ferragens${h.F ? ' · desenho ' + h.F + ' no 3D' : ' e consumíveis'}</span></div><span class="qty">${h.qty} ${esc(h.unit)}</span></div><p class="small" style="margin:0">${esc(h.where)}</p></article>`;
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
$('cards').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.checked) cutState[k] = 1; else delete cutState[k]; store.set(CUTKEY, cutState); renderCards(); renderCuts(); });
$('cards').addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { showPart(+g.dataset.go, true); return; }
  const s = e.target.closest('[data-step]'); if (s) { setStep(+s.dataset.step); $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const c = e.target.closest('[data-carve]'); if (c) { const el = document.getElementById('cv-' + c.dataset.carve); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});
$('resetCuts').onclick = () => { cutState = {}; store.set(CUTKEY, cutState); renderCards(); renderCuts(); toast('Fichas desmarcadas'); };

/* ---------- pesos e módulos ---------- */
const partKg = p => p.cuts.reduce((s, c) => s + c.qty * c.L * c.W * c.T * 1e-9 * MAT[c.mat].dens, 0);
const MODS = [
  { id: 'rod', name: 'Rodapé', n: [1, 2, 3], size: [1868, 846, 148], how: 'Montado, deitado.' },
  { id: 'corpo', name: 'Corpo da mesa (peças soltas)', n: [5, 6, 7, 8], size: [1750, 785, 18], how: 'Chapas soltas; a maior tem 1750 × 785.' },
  { id: 'frontal', name: 'Frontal (quadro com almofadas)', n: [9, 10, 11, 12, 13, 14, 15], size: [1786, 815, 52], how: 'Uma peça só, em pé.' },
  { id: 'costas', name: 'Costas', n: [4], size: [1750, 1082, 15], how: 'Chapa solta.' },
  { id: 'tampo', name: 'Tampo com cornija', n: [16, 17, 18, 19, 20, 21], size: [1950, 902, 137], how: 'De lado: 902 na altura da porta, 137 na largura.' },
  { id: 'ret', name: 'Retábulo com sacrário', n: [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36], size: [1724, 540, 301], how: 'Em pé ou deitado: 540 × 301 passam fácil.' }
];
MODS.forEach(m => { m.kg = m.n.reduce((s, n) => s + partKg(PARTS.find(p => p.n === n)), 0); });
const totalKg = MODS.reduce((s, m) => s + m.kg, 0);
const DOOR = 760; // vão livre de uma porta de 80 cm

/* ---------- verificações (regras 3, 5 e 6) ---------- */
function renderChecks(fp) {
  const doorKg = partKg(PARTS.find(p => p.n === 35)) / 2;
  const sacKg = [32, 33, 34, 35, 36].reduce((s, n) => s + partKg(PARTS.find(p => p.n === n)), 0);
  const av = PR.availability || {};
  const C = [];
  // regra 3: medidas fáceis de comprar
  C.push(['Materiais', 'Chapas de sarrafeado 15 e 18 mm', av.sarrafeado || 'Sarrafeado de currupixá 18 mm é comum em 2,50 × 1,60 m (ajuste no plano de corte). O de 15 mm é mais difícil: se a madeireira não tiver, faça costas e fundo do retábulo em 18 (cabem, ficam 3 mm mais grossos).', !!av.sarrafeadoWarn]);
  C.push(['Materiais', 'Cedro rosa em tábua bruta', `Vendido por m³ em tábuas de 2,5 e 5 cm. Todas as espessuras finais saem dessas tábuas aplainadas: até 20 mm da de 2,5 e até 44 mm da de 5. O plano de corte soma ${num(+$('cfg-allowL')?.value || 30)} mm no comprimento e ${num(+$('cfg-allowW')?.value || 6)} mm na largura para o desengrosso. Peça o DOF (documento de origem florestal) na compra.`, false]);
  C.push(['Materiais', 'Peças que não saem de uma tábua só', 'Almofadas, prateleiras, arcadas, portas e a tampa da cornija do sacrário são coladas de réguas com veio alternado. A mísula (61 mm) sai de 44 + 20 colados. A coroa da cornija fica com 44 de altura em vez de 48, porque a tábua de 5 cm não dá mais que isso aplainada.', true]);
  // regra 5: liturgia
  C.push(['Liturgia', 'Altura do altar: 1100 mm', 'Como você pediu, medido no tampo onde o sacerdote celebra. O comum é 900 a 1000 mm; 1100 fica confortável para quem celebra em pé e alto, ou com o altar sobre estrado.', false]);
  C.push(['Liturgia', 'Espaço para o corporal: 600 mm', 'Da borda da frente do tampo até a base do sacrário. Até a porta fechada são 621 mm. Um corporal de 500 × 500 cabe com 100 mm de folga.', false]);
  C.push(['Liturgia', 'Sacrário fixo', 'Parafusado no tampo por baixo com 6 parafusos; o tampo é preso no corpo por 8 cantoneiras por dentro e o retábulo na parede com 2 cantoneiras. Os parafusos só são alcançados afastando o altar da parede e tirando as costas.', false]);
  C.push(['Liturgia', 'Sacrário sólido e opaco', `Paredes de 109 mm (duas chapas e cedro na frente), piso e teto de 18 mm, portas de cedro maciço de 35 mm, sem vidro. Ponto fraco: o fundo é o fundo do retábulo, de 15 mm, em cima do tampo e 31 mm à frente da parede. Se quiser reforçar, cole uma chapa de 18 por dentro do nicho (o nicho perde 18 mm de fundo).`, true]);
  C.push(['Liturgia', 'Trancado à chave', 'Fechadura de tambor com 2 chaves na folha direita, a 1360 mm do chão, trancando na folha esquerda. A esquerda tem ferrolho por dentro, que trava no teto: só abre depois da direita.', false]);
  C.push(['Liturgia', `Portas leves: ${num(doorKg, 1)} kg cada`, `Cada folha (179 × 359 × 35 de cedro) pesa ${num(doorKg, 1)} kg; 2 dobradiças de latão de 2" seguram isso com folga. A boca fica entre 1176 e 1539 mm do chão: a hóstia fica na altura do peito.`, false]);
  C.push(['Liturgia', `Peso: ≈ ${num(totalKg)} kg de madeira`, `Sacrário ≈ ${num(sacKg)} kg. O altar todo ≈ ${num(totalKg)} kg, mais ferragens e acabamento. Montado, não é para arrastar: fica preso na parede. Para mudar de lugar, desmonte na ordem inversa.`, false]);
  // regra 6: transporte
  for (const m of MODS) {
    const sz = m.size.slice().sort((a, b) => a - b), fits = sz[0] <= DOOR - 20;
    const two = m.kg <= 60;
    C.push(['Transporte', `${m.name}: ${m.size.join(' × ')} mm, ≈ ${num(m.kg)} kg`, `${fits ? 'Passa' : 'Não passa'} numa porta de 80 cm (≈ 760 livres). ${m.how} ${two ? '2 pessoas carregam.' : 'Pesado: 3 pessoas ou carrinho.'}`, !fits || !two]);
  }
  C.push(['Transporte', 'Como junta no local e o que fica escondido', 'Rodapé no chão → corpo com minifix → frontal nas laterais → tampo por cima com cantoneiras por dentro → retábulo parafusado por baixo do tampo → costas por trás → cantoneiras na parede. Minifix, cantoneiras e parafusos ficam todos por dentro do corpo ou atrás, contra a parede. Nada aparece pela frente nem pelos lados.', false]);
  // regras 1 e 2
  if (fp && fp.fingerprint) C.push(['Modelo', fp.fingerprint.ok ? 'Modelo 3D conferido' : 'Modelo 3D diferente do original', fp.fingerprint.ok ? `Impressão digital igual à do arquivo original (${fp.fingerprint.hash.slice(0, 12)}…). A malha foi dividida em ${fp.split.pieces} pedaços sem mexer no arquivo; ${fp.split.lost} sobras.` : `A impressão digital não bate (${fp.fingerprint.hash.slice(0, 12)}…).`, !fp.fingerprint.ok || fp.split.lost > 0]);
  let last = '';
  $('checks').innerHTML = C.map(c => { const h = c[0] !== last ? `<h3 class="chkh">${esc(c[0] === 'Materiais' ? 'Regra 3 · Materiais fáceis de comprar' : c[0] === 'Liturgia' ? 'Regra 5 · Liturgia' : c[0] === 'Transporte' ? 'Regra 6 · Transporte e montagem no local' : 'Regra 1 · Modelo original')}</h3>` : ''; last = c[0]; return h + `<div class="check${c[3] ? ' warn' : ''}"><b>${esc(c[1])}</b><p>${esc(c[2])}</p></div>`; }).join('');
  $('stretch').innerHTML = '<thead><tr><th>Onde</th><th>Quanto</th><th>Por quê</th></tr></thead><tbody>' + P.stretch.map(s => `<tr><td><b>${esc(s[0])}</b></td><td>${esc(s[1])}</td><td class="small">${esc(s[2])}</td></tr>`).join('') + '</tbody>';
}

/* ---------- peça isolada ---------- */
let curPart = null;
function partSVG(p) {
  const L = p.L, W = p.W, T = p.T;
  const sc = 230 / Math.max(L, W + T + 40);
  const w = L * sc, h = W * sc, t = Math.max(T * sc, 3), x0 = 34, y0 = 26;
  const ink = '#1b1d19', acc = '#d9481f';
  const arrow = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${acc}" stroke-width="1.2" marker-start="url(#a)" marker-end="url(#a)"/>`;
  const ty = y0 + h + 52;
  const cv = p.carved && P.carving[p.carved];
  const relief = cv ? Math.min(t - 1, cv.cnc * sc) : 0;
  const reliefPath = cv ? `<path d="M${x0},${ty + 4} ${Array.from({ length: 13 }, (_, i) => `L${x0 + h * i / 12},${ty + 4 + (i % 2 ? relief : relief * 0.35)}`).join(' ')} L${x0 + h},${ty + 4}" fill="#fff" stroke="${ink}" stroke-width="1"/>` : '';
  return `<svg viewBox="0 0 300 ${ty + t + 34}" role="img" aria-label="Desenho da peça com cotas">
    <defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,2 L10,5 L0,8" fill="none" stroke="${acc}" stroke-width="1.5"/></marker>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L0,6" stroke="${ink}" stroke-width="1"/></pattern></defs>
    <text x="${x0}" y="14" font-size="12" fill="#5c6056">Vista (veio no sentido do comprimento)</text>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fff" stroke="${ink}" stroke-width="1.5"/>
    ${[0.25, 0.5, 0.75].map(f => `<path d="M${x0 + 6},${y0 + h * f} C${x0 + w * 0.35},${y0 + h * f - 3} ${x0 + w * 0.65},${y0 + h * f + 3} ${x0 + w - 6},${y0 + h * f}" stroke="#c9b9a6" fill="none"/>`).join('')}
    <path d="M${x0 + w / 2 - 6},${y0 + h / 2 - 8} L${x0 + w / 2 + 6},${y0 + h / 2 - 8}" stroke="${ink}" stroke-dasharray="4 2 1 2"/>
    <text x="${x0 + w + 6}" y="${y0 + h / 2}" font-size="13" font-weight="700" fill="${ink}">A</text><text x="${x0 - 30}" y="${y0 + h / 2}" font-size="13" font-weight="700" fill="${ink}"></text>
    ${arrow(x0, y0 + h + 12, x0 + w, y0 + h + 12)}<text x="${x0 + w / 2}" y="${y0 + h + 26}" font-size="14" font-weight="700" fill="${acc}" text-anchor="middle">${L}</text>
    ${arrow(x0 - 12, y0, x0 - 12, y0 + h)}<text x="${x0 - 16}" y="${y0 + h / 2}" font-size="14" font-weight="700" fill="${acc}" text-anchor="middle" transform="rotate(-90 ${x0 - 16} ${y0 + h / 2})">${W}</text>
    <text x="${x0}" y="${ty - 4}" font-size="12" fill="#5c6056">Corte A-A (espessura)${cv ? ' · relevo até ' + cv.cnc + ' mm' : ''}</text>
    <rect x="${x0}" y="${ty + 4}" width="${h}" height="${t}" fill="url(#hatch)" stroke="${ink}" stroke-width="1.5"/>${reliefPath}
    <text x="${x0}" y="${ty + t + 24}" font-size="14" font-weight="700" fill="${acc}">espessura ${T}${cv ? ` · fundo ${T - cv.cnc}` : ''}</text>
  </svg>`;
}
function showPart(n, scroll) {
  const p = PARTS.find(x => x.n === n); if (!p) return;
  curPart = p;
  const has = Viewer.isolate(p);
  if (curStep != null) { clearInterval(auto); auto = null; curStep = null; $('stepbarWrap') && $('stepbarWrap').remove(); $('bStep').classList.remove('on'); $('bStep').textContent = '▶ Passo a passo'; markLists(null); }
  let c = $('pcard'); if (!c) { c = document.createElement('div'); c.id = 'pcard'; c.className = 'pcard'; $('stage').appendChild(c); }
  const m = MAT[p.mat];
  c.innerHTML = `<h3><span class="num" style="border-color:${m.color}">${p.n}</span>${esc(p.name)}</h3>
    <dl><dt>Quantidade</dt><dd>${p.qty} ${p.qty > 1 ? 'peças' : 'peça'}</dd><dt>Material</dt><dd>${esc(m.name)}</dd>
    <dt>Medida final</dt><dd>${p.L} × ${p.W} × ${p.T} mm</dd><dt>Veio</dt><dd>${esc(p.grain)}</dd></dl>
    <b>Cortes</b><ul style="margin:4px 0 8px;padding-left:18px;font-size:15px">${p.cuts.map(x => `<li>${cutLine(x)}</li>`).join('')}</ul>
    <p style="font-size:15px">${esc(p.note)}</p>
    ${has ? '' : `<p class="small" style="color:#5c6056">Peça interna: não existe na malha do modelo, por isso aparece só no desenho.</p>`}
    ${partSVG(p)}
    <div class="row"><button id="pPrev">‹ Anterior</button><button id="pNext">Próxima ›</button><button id="pBack">Voltar</button></div>`;
  $('pBack').onclick = closePart;
  $('pPrev').onclick = () => showPart(n > 1 ? n - 1 : PARTS.length);
  $('pNext').onclick = () => showPart(n < PARTS.length ? n + 1 : 1);
  if (scroll) $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function closePart() { $('pcard') && $('pcard').remove(); curPart = null; Viewer.clearIsolate(); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('molds') && !$('molds').hidden) closeMolds(); else if (curPart) closePart(); else if (curStep != null) setStep(null); } });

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
$('bBal').onchange = e => Viewer.setBalloons(e.target.checked);
$('bAx').onchange = e => Viewer.setAxes(e.target.checked);
$('bHw').onchange = e => Viewer.setHardware(e.target.checked);
$('bStep').onclick = () => setStep(curStep == null ? 0 : null);
Viewer.onPick((id, part) => { if (part) showPart(part.n); });

/* ---------- passo a passo ---------- */
let curStep = null, auto = null;
const stepParts = i => PARTS.filter(p => STEP[p.n] === i + 1);
$('steps').innerHTML = P.steps.map((s, i) => `<li><span class="k">${i + 1}</span><div><b>${esc(s.t)}</b> <span class="tag">${s.where === 'local' ? 'no local' : 'na oficina'}</span><p>${esc(s.d)}</p><div class="sp">${stepParts(i).map(p => `<span class="chip" title="${esc(p.name)}">${nn(p.n)} · ${esc(p.name)}</span>`).join('')}</div></div><button data-s="${i}">Ver no 3D</button></li>`).join('');
$('steps').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { setStep(+b.dataset.s); $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => curStep != null && Viewer.frameAll(), 800); } });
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
function setStep(i) {
  clearInterval(auto); auto = i == null || !auto ? null : auto;
  curStep = i;
  if ($('pcard')) { $('pcard').remove(); curPart = null; }
  let bar = $('stepbarWrap');
  $('bStep').classList.toggle('on', i != null);
  $('bStep').textContent = i == null ? '▶ Passo a passo' : '■ Sair do passo';
  markLists(i);
  if (i == null) { bar && bar.remove(); Viewer.setStep(null); return; }
  const s = P.steps[i];
  Viewer.setStep({ show: s.show, hi: s.hi });
  if (!bar) { bar = document.createElement('div'); bar.id = 'stepbarWrap'; bar.className = 'stepbar'; $('stage').appendChild(bar); }
  const ps = stepParts(i);
  bar.innerHTML = `<button id="stPrev" aria-label="Passo anterior" ${i === 0 ? 'disabled' : ''}>‹</button>
    <div><b>Passo ${i + 1} de ${P.steps.length}: ${esc(s.t)}</b><p>${esc(s.d)}</p>
    ${ps.length ? `<div class="sp"><span class="small">Peças:</span>${ps.map(p => `<button data-hp="${p.n}" title="${esc(p.name)}" aria-label="Peça ${p.n}: ${esc(p.name)}">${nn(p.n)}</button>`).join('')}</div>` : ''}</div>
    <div class="row"><button id="stNext" aria-label="Próximo passo" ${i === P.steps.length - 1 ? 'disabled' : ''}>›</button><button id="stRep" title="Ver a animação de novo" aria-label="Repetir">↻</button><button id="stAuto">${auto ? '❚❚ Pausar' : '▶ Seguir sozinho'}</button></div>`;
  $('stPrev').onclick = () => setStep(Math.max(0, i - 1));
  $('stNext').onclick = () => setStep(Math.min(P.steps.length - 1, i + 1));
  $('stRep').onclick = () => Viewer.replayStep();
  $('stAuto').onclick = () => {
    if (auto) { clearInterval(auto); auto = null; setStep(curStep); return; }
    auto = setInterval(() => { if (curStep == null || curStep >= P.steps.length - 1) { clearInterval(auto); auto = null; curStep != null && setStep(curStep); return; } setStep(curStep + 1); }, 6500);
    setStep(curStep);
  };
  bar.querySelectorAll('[data-hp]').forEach(b => {
    const p = PARTS.find(x => x.n === +b.dataset.hp);
    b.onpointerenter = () => Viewer.hover(p); b.onpointerleave = () => Viewer.hover(null);
    b.onclick = () => { filter = 'Todas'; renderCards(); const c = document.querySelector(`.pc[data-n="${p.n}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.animate([{ outline: '4px solid #f2c230' }, { outline: '4px solid transparent' }], { duration: 1600 }); } };
  });
}

/* ---------- entalhes ---------- */
const CV = window.CARVE || {};
const moldPages = MOLDES.pages;
function renderCarving() {
  const html = Object.entries(P.carving).map(([k, cv]) => {
    const p = PARTS.find(x => x.n === cv.n), d = CV[k] || {}, side = CV[k + '_lado'];
    const al = +($('cfg-allowL')?.value || 30), aw = +($('cfg-allowW')?.value || 6);
    // bruto = o mesmo do plano de corte (medida final + sobra para aplainar); final = medida da ficha
    const rows = p.cuts.filter(c => MAT[c.mat].rough && !/batente|retorno|calço|travessa de trás|taco/.test(c.label || ''));
    const roughTxt = rows.map(c => `${c.qty / p.qty > 1 ? c.qty / p.qty + '× ' : ''}${c.L + al} × ${c.W + aw} × ${MAT[c.mat].rough}`).join(' + ');
    const pg = d.moldeMm ? moldPages(d) : null;
    return `<article class="cv" id="cv-${k}">
      <div class="cvimg"><img src="img/${esc(d.front || '')}" alt="Frente da peça ${p.n} tirada do modelo" loading="lazy">${side ? `<img src="img/${esc(side.front)}" alt="Lado da peça ${p.n}" loading="lazy">` : ''}</div>
      <div class="cvtx">
        <div class="ph"><div><h3>${nn(p.n)} · ${esc(p.name)}</h3><span class="grp">${esc(p.grp)} · ${p.qty}× · ${esc(matName(p.mat))}</span></div><span class="qty">${p.qty}×</span></div>
        <div class="cvnums">
          <div><b>${roughTxt}</b><span>cedro bruto por peça (mm), igual ao plano de corte</span></div>
          <div><b>${p.L} × ${p.W} × ${p.T}</b><span>colado e aplainado: medida final (mm)</span></div>
          <div><b>${cv.cnc} mm</b><span>profundidade máxima do entalhe${cv.model !== cv.cnc ? ` (no modelo: ${num(cv.model, 1)})` : ''}</span></div>
          <div><b>${k === 'misula' ? '—' : (p.T - cv.cnc) + ' mm'}</b><span>${k === 'misula' ? 'entalhada em volta' : 'sobra de fundo'}</span></div>
        </div>
        <figure class="relief"><img src="img/${esc(d.relief || '')}" alt="Mapa de relevo da peça ${p.n}: claro é alto, escuro é fundo" loading="lazy"><figcaption>Mapa de relevo: claro = alto, escuro = fundo. Escala de profundidade e régua de 100 mm na imagem.${cv.scale !== 1 ? ` Para a CNC, use ${num(cv.scale * 100)}% da profundidade.` : ''}</figcaption></figure>
        <div class="row"><a class="btn" href="img/${esc(d.relief || '')}" target="_blank" rel="noopener">Abrir em tamanho real</a><button data-copyimg="img/${esc(d.relief || '')}">Copiar imagem</button>
          ${pg ? `<button class="pri" data-molds="${k}">Moldes A4 em tamanho real (${pg.cols * pg.rows} ${pg.cols * pg.rows > 1 ? 'folhas' : 'folha'})</button>` : ''}<button data-go="${p.n}">Ver no 3D</button></div>
        <p class="small"><b>Fiel ao modelo:</b> ${esc(cv.faithful)}<br><b>Aproximado:</b> ${esc(cv.approx)}</p>
      </div></article>`;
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
    } catch (err) { toast('O navegador não deixou copiar a imagem: use “Abrir em tamanho real”.'); }
  }
});
function openMolds(k) {
  const own = new URL('moldes.html#' + k, location.href).href;
  let html = `<div class="mbar noprint"><b>Moldes em tamanho real · ${MOLDES.title(k)}</b><span class="small">Imprima em A4 com escala 100% (“tamanho real”, sem ajustar à página). Junte as folhas pelas cruzes, com 10 mm de sobreposição. Se o botão Imprimir não abrir nada aqui, abra os moldes numa aba própria e imprima de lá (Ctrl+P).</span><div class="row"><button class="pri" id="mPrint">Imprimir</button><a class="btn" href="${own}" target="_blank" rel="noopener">Abrir em aba própria</a><button id="mClose">Fechar</button></div></div>`;
  html += MOLDES.sheets(k);
  $('molds').innerHTML = html; $('molds').hidden = false; document.body.classList.add('printmolds');
  $('mPrint').onclick = () => { try { window.print(); } catch (e) { toast('A impressão foi bloqueada aqui: abra a página inteira e tente de novo.'); } };
  $('mClose').onclick = closeMolds;
  $('mClose').focus();
}
function closeMolds() { $('molds').hidden = true; $('molds').innerHTML = ''; document.body.classList.remove('printmolds'); }

/* ---------- plano de corte ---------- */
const CFGKEY = KEY('chapas-v1');
const sheetCfg = Object.assign({
  S18: { L: 2500, W: 1600, kerf: 4, trim: 10, grain: true },
  S15: { L: 2500, W: 1600, kerf: 4, trim: 10, grain: false },
  C25: { L: 3000, W: 300, kerf: 4, trim: 20, grain: true },
  C50: { L: 3000, W: 300, kerf: 4, trim: 20, grain: true },
  allowL: 30, allowW: 6
}, (PR.sheetDefaults || {}), store.get(CFGKEY, {}));
const ORDER = ['S18', 'S15', 'C25', 'C50'];
function cutList() {
  const out = { S18: [], S15: [], C25: [], C50: [] };
  for (const p of PARTS) p.cuts.forEach((c, ci) => {
    const nm = c.label ? c.label.charAt(0).toUpperCase() + c.label.slice(1) : p.name;
    const isB = MAT[c.mat].kind === 'tabua';
    for (let k = 0; k < c.qty; k++) out[c.mat].push({ n: p.n, L: c.L + (isB ? sheetCfg.allowL : 0), W: c.W + (isB ? sheetCfg.allowW : 0), fL: c.L, fW: c.W, T: c.T, key: `${p.n}-${ci}-${k}`, done: !!cutState[`${p.n}-${ci}-${k}`], lab: `${nn(p.n)} ${p.name}${c.label ? ' (' + c.label + ')' : ''} ${k + 1}/${c.qty}`, lab2: `${nn(p.n)} ${nm} ${k + 1}/${c.qty}`, lab3: `${nn(p.n)} · ${k + 1}/${c.qty}` });
  });
  return out;
}
function pack(items, cfg) {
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
  const area = items.reduce((s, i) => s + i.L * i.W, 0);
  return { sheets, bad, area, use: sheets.length ? area / (sheets.length * cfg.L * cfg.W) : 0 };
}
const FILL = { S18: ['#dcae7c', '#8a5a2f'], S15: ['#e9c592', '#9c7442'], C25: ['#d8a08c', '#7d3f2c'], C50: ['#c58670', '#5e2a1c'] };
function drawSheet(s, cfg, idx, mat) {
  const board = MAT[mat].kind === 'tabua';
  const sy = board ? 2.2 : 1, W = 1000, sc = W / cfg.L, H = cfg.W * sc * sy, [fill, edge] = FILL[mat];
  const fs = board ? 14 : 19, RH = 34;
  let area = 0;
  const r = s.rects.map(({ x, y, it, rot }, i) => {
    area += it.L * it.W;
    const pw = (rot ? it.W : it.L) * sc, ph = (rot ? it.L : it.W) * sc * sy, px = (cfg.trim + x) * sc, py = (cfg.trim + y) * sc * sy;
    const id = `cl${mat}${idx}_${i}`;
    const two = ph > fs * 2.5 && pw > 70, one = ph > fs * 1.25 && pw > 46;
    let t = '';
    const fit = s => s.length * fs * 0.5 < pw - 10;
    const lab = [it.lab2, it.lab3, String(it.n)].find(fit) || String(it.n);
    const dims = board ? `${it.fL} × ${it.fW} (bruto ${it.L} × ${it.W})` : `${it.L} × ${it.W}`;
    if (one) t = `<g clip-path="url(#${id})"><text x="${(px + 6).toFixed(1)}" y="${(py + fs + 3).toFixed(1)}" font-size="${fs}" font-weight="700">${esc(lab)}</text>` +
      (two ? `<text x="${(px + 6).toFixed(1)}" y="${(py + fs * 2.15 + 4).toFixed(1)}" font-size="${fs * 0.9}">${dims}</text>` : '') + '</g>';
    else if (pw > 16 && ph > 11) t = `<text x="${(px + pw / 2).toFixed(1)}" y="${(py + ph / 2 + 4).toFixed(1)}" font-size="${Math.min(fs, ph - 2)}" text-anchor="middle" font-weight="700">${it.n}</text>`;
    return `<clipPath id="${id}"><rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}"/></clipPath>` +
      `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="${it.done ? 'url(#cutp)' : fill}" stroke="${edge}" stroke-width="1.5"><title>${esc(it.lab)} · ${dims}</title></rect>${t}` +
      (it.done ? `<path d="M${px.toFixed(1)},${py.toFixed(1)} L${(px + pw).toFixed(1)},${(py + ph).toFixed(1)}" stroke="#5c564a" stroke-width="1.5"/>` : '');
  }).join('');
  const tick = board ? 250 : 100, big = board ? 1000 : 500;
  let ruler = `<path d="M0,${H + 8} H${W}" stroke="#6b6253" stroke-width="1"/>`;
  for (let m = 0; m <= cfg.L; m += tick) ruler += `<path d="M${(m * sc).toFixed(1)},${H + (m % big ? 6 : 3)} V${H + (m % big ? 10 : 13)}" stroke="#6b6253"/>`;
  for (let m = 0; m <= cfg.L; m += big) ruler += `<text x="${(m * sc).toFixed(1)}" y="${H + RH - 4}" font-size="${board ? 14 : 18}" fill="#6b6253" text-anchor="${m === 0 ? 'start' : m + big > cfg.L ? 'end' : 'middle'}">${m.toLocaleString('pt-BR')}${m + big > cfg.L ? ' mm' : ''}</text>`;
  return `<div class="sheet"><div class="cap"><span><b>${board ? 'Tábua' : 'Chapa'} ${idx + 1}</b> · ${s.rects.length} ${s.rects.length > 1 ? 'cortes' : 'corte'}</span><span>${board ? 'altura desenhada 2,2× · ' : ''}${Math.round(area / (cfg.L * cfg.W) * 100)}% aproveitada</span></div>
    <svg viewBox="-2 -2 ${W + 4} ${H + RH + 4}" role="img" aria-label="Distribuição das peças na ${board ? 'tábua' : 'chapa'} ${idx + 1}" fill="#2b2118" font-family="Barlow, sans-serif">
    <defs><pattern id="cutp" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#d8d2c4"/><path d="M0,0 L0,10" stroke="#8d8576" stroke-width="2.5"/></pattern></defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="#f4ecd9" stroke="#6b6253" stroke-width="1.5"/>${r}${ruler}</svg></div>`;
}
let lastPack = {}, stats = {};
function renderCuts() {
  const cl = cutList();
  let html = '';
  for (const mat of ORDER) {
    const cfg = sheetCfg[mat], res = pack(cl[mat], cfg), board = MAT[mat].kind === 'tabua';
    lastPack[mat] = res;
    const n = res.sheets.length, word = board ? (n > 1 ? 'tábuas' : 'tábua') : (n > 1 ? 'chapas' : 'chapa');
    const m3 = board ? n * cfg.L * cfg.W * MAT[mat].rough * 1e-9 : 0;
    html += `<h3 style="margin-top:30px">${esc(MAT[mat].name)}: ${n} ${word}${board ? ` brutas · ${num(m3, 3)} m³` : ''} <span class="small">· aproveitamento ${Math.round(res.use * 100)}%</span></h3>
      <div class="matrow" data-m="${mat}">
        <label>${board ? 'Comprimento da tábua' : 'Comprimento da chapa'} (mm)<input type="number" id="cfg-${mat}-L" value="${cfg.L}" min="300" step="10"></label>
        <label>Largura (mm)<input type="number" id="cfg-${mat}-W" value="${cfg.W}" min="50" step="10"></label>
        <label>Espessura da serra (mm)<input type="number" id="cfg-${mat}-kerf" value="${cfg.kerf}" min="0" step="0.5"></label>
        <label>Refilo por lado (mm)<input type="number" id="cfg-${mat}-trim" value="${cfg.trim}" min="0" step="1"></label>
        ${board ? '' : `<label class="row ck" style="color:var(--ink)"><input type="checkbox" id="cfg-${mat}-grain" ${cfg.grain ? 'checked' : ''}> Respeitar o veio</label>`}
      </div>
      ${board ? `<p class="small">Tábua bruta de ${MAT[mat].rough === 25 ? '2,5' : '5'} cm. Cada peça aparece com a medida final e, entre parênteses, a medida a cortar na tábua bruta (com a sobra para aplainar). Veio sempre no comprimento da tábua.</p>` : ''}
      ${res.bad.length ? `<p style="color:var(--acc)">Não cabem neste tamanho: ${res.bad.map(b => `peça ${b.n} (${b.L} × ${b.W})`).join(', ')}.</p>` : ''}
      <div class="sheets${board ? ' boards' : ''}">${res.sheets.map((s, i) => drawSheet(s, cfg, i, mat)).join('')}</div>`;
  }
  $('layouts').innerHTML = html;
  const vol = { S: 0, C: 0 };
  for (const p of PARTS) for (const c of p.cuts) vol[MAT[c.mat].kind === 'tabua' ? 'C' : 'S'] += c.qty * c.L * c.W * c.T * 1e-9 * MAT[c.mat].dens;
  const mlin = ['C25', 'C50'].reduce((s, m) => s + lastPack[m].sheets.length * sheetCfg[m].L / 1000, 0);
  const m3 = ['C25', 'C50'].reduce((s, m) => s + lastPack[m].sheets.length * sheetCfg[m].L * sheetCfg[m].W * MAT[m].rough * 1e-9, 0);
  const area = ORDER.reduce((s, m) => s + lastPack[m].area, 0), stock = ORDER.reduce((s, m) => s + lastPack[m].sheets.length * sheetCfg[m].L * sheetCfg[m].W, 0);
  stats = { m3, mlin, kg: totalKg };
  const st = [
    [lastPack.S18.sheets.length + lastPack.S15.sheets.length, `chapas de sarrafeado (${lastPack.S18.sheets.length} de 18 + ${lastPack.S15.sheets.length} de 15)`],
    [lastPack.C25.sheets.length + lastPack.C50.sheets.length, `tábuas de cedro (${lastPack.C25.sheets.length} de 2,5 + ${lastPack.C50.sheets.length} de 5 cm)`],
    [`${Math.round(area / stock * 100)}%`, 'aproveitamento geral'],
    [`${num(mlin, 1)} m`, 'lineares de tábua de cedro'],
    [`${num(m3, 3)} m³`, 'de cedro bruto para comprar'],
    [`≈ ${num(totalKg)} kg`, 'peso da madeira do altar']
  ];
  $('stats').innerHTML = st.map(s => `<div><b>${s[0]}</b><span>${esc(s[1])}</span></div>`).join('');
}
$('allowRow').innerHTML = `<label>Sobra no comprimento do cedro (mm)<input type="number" id="cfg-allowL" value="${sheetCfg.allowL}" min="0" step="5"></label><label>Sobra na largura do cedro (mm)<input type="number" id="cfg-allowW" value="${sheetCfg.allowW}" min="0" step="1"></label>`;
document.querySelector('#plano').addEventListener('change', e => {
  const m = e.target.id.match(/^cfg-(\w+)-(\w+)$/); const a = e.target.id.match(/^cfg-(allowL|allowW)$/);
  if (a) sheetCfg[a[1]] = Math.max(0, +e.target.value || 0);
  else if (m) { const [, mat, k] = m; sheetCfg[mat][k] = k === 'grain' ? e.target.checked : Math.max(0, +e.target.value || 0); }
  else return;
  store.set(CFGKEY, sheetCfg); renderCuts(); renderCarving(); renderBudget();
});
const cutTxt = () => {
  let t = `LISTA DE CORTES — Altar gótico ${P.M.W} × ${P.M.D} × ${P.M.H} mm\nMedidas finais em mm (comprimento × largura × espessura). Cedro: some ${sheetCfg.allowL} mm no comprimento e ${sheetCfg.allowW} mm na largura para aplainar.\n`;
  for (const mat of ORDER) {
    const n = lastPack[mat].sheets.length;
    t += `\n${MAT[mat].name.toUpperCase()} (${n} ${MAT[mat].kind === 'tabua' ? 'tábuas' : 'chapas'} ${sheetCfg[mat].L} × ${sheetCfg[mat].W})\n`;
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
  P.hardware.map(h => `<tr><td>${h.F ? `<span class="k hwk sm">${h.F}</span> ` : ''}<b>${esc(h.name)}</b></td><td class="num">${h.qty} ${esc(h.unit)}</td><td class="small">${esc(h.where)}</td></tr>`).join('') + '</tbody>';

/* ---------- orçamento ---------- */
const plural = (u, n) => n > 1 ? ({ chapa: 'chapas', 'tábua': 'tábuas', folha: 'folhas' }[u] || u) : u;
const offersOf = id => (PR.items.find(i => i.id === id) || { offers: [] }).offers.filter(o => o.price > 0);
const LABOR = [
  ['lCorte', 'Corte e preparação (chapas e aplainar o cedro)', 18], ['lQuadro', 'Almofadas e quadros (colar réguas, canais)', 20], ['lEntalhe', 'Entalhe à mão (sem CNC)', 90],
  ['lTupia', 'Molduras e tupia', 14], ['lMod', 'Montagem dos módulos', 26], ['lSac', 'Sacrário (portas, fechadura, ajustes)', 14],
  ['lAcab', 'Acabamento (lixa, tingidor, seladora, verniz)', 26], ['lLocal', 'Montagem no local', 8]
];
const CNC = [['almC', 'Almofada central', 1, 650], ['almL', 'Almofada lateral', 2, 480], ['losango', 'Losango', 1, 180], ['friso', 'Friso da ala', 2, 260], ['misula', 'Mísula (2 faces)', 2, 220], ['arcada', 'Arcada', 2, 360], ['porta', 'Porta do sacrário', 2, 240]];
const CNC_FINISH = 22; // horas de acabamento à mão depois da CNC
$('labor').innerHTML = `<label>Valor da sua hora (R$)<input type="number" id="hora" value="60" min="0" step="1"></label>` +
  LABOR.map(([id, n, h]) => `<label>${esc(n)} (h)<input type="number" id="${id}" value="${h}" min="0" step="0.5"></label>`).join('');
$('cncbox').innerHTML = `<label class="row ck"><input type="checkbox" id="useCnc" checked> Entalhe em CNC terceirizada (preço por peça)</label>
  <div class="fields" id="cncFields">${CNC.map(([id, n, q, v]) => `<label>${esc(n)} ×${q} (R$/peça)<input type="number" id="cnc-${id}" value="${v}" min="0" step="10"></label>`).join('')}
  <label>Acabamento à mão depois da CNC (h)<input type="number" id="cncFin" value="${CNC_FINISH}" min="0" step="1"></label></div>
  <p class="small">Preço de CNC por peça é estimativa para começar: ${esc(PR.cncNote || 'peça orçamento a uma oficina de usinagem com o mapa de relevo de cada peça.')}</p>`;
function cedroQty(mat) { const res = lastPack[mat]; if (!res) return { boards: 0, m3: 0 }; const cfg = sheetCfg[mat]; return { boards: res.sheets.length, m3: res.sheets.length * cfg.L * cfg.W * MAT[mat].rough * 1e-9 }; }
function matLines() {
  const c25 = cedroQty('C25'), c50 = cedroQty('C50');
  const L = [
    { id: 'sarrafeado18', name: 'Sarrafeado de currupixá 18 mm', qty: lastPack.S18 ? lastPack.S18.sheets.length : 0, unit: 'chapa', from: 'plano' },
    { id: 'sarrafeado15', name: 'Sarrafeado de currupixá 15 mm', qty: lastPack.S15 ? lastPack.S15.sheets.length : 0, unit: 'chapa', from: 'plano' },
    { id: 'cedro25', name: `Cedro rosa bruto 2,5 cm (${c25.boards} tábuas)`, qty: +c25.m3.toFixed(3), unit: 'm³', from: 'plano', m3: true },
    { id: 'cedro50', name: `Cedro rosa bruto 5 cm (${c50.boards} tábuas)`, qty: +c50.m3.toFixed(3), unit: 'm³', from: 'plano', m3: true }
  ];
  for (const h of P.hardware) L.push({ id: h.id, name: h.name, qty: h.qty, unit: h.unit });
  return L;
}
const chosen = store.get(KEY('loja-v1'), {});
const myq = store.get(KEY('cotacao-v1'), {});
function lineCost(l, o) {
  if (l.m3) { if (/m³|m3/.test(o.priceUnit || '')) return { n: l.qty, cost: l.qty * o.price, txt: `${num(l.qty, 3)} m³ × ${brl(o.price)}` }; const v = o.m3 || 0; const n = v ? Math.ceil(l.qty / v) : 0; return { n, cost: n * o.price, txt: `${n} × ${brl(o.price)}` }; }
  const pk = o.pack || 1; const n = Math.ceil(l.qty / pk - 1e-6); return { n, cost: n * o.price, txt: `${n}× ${brl(o.price)} (${o.priceUnit || 'un'})` };
}
function bestOffer(l) { let b = null; for (const o of offersOf(l.id)) { const c = lineCost(l, o).cost; if (c > 0 && (!b || c < b.c)) b = { o, c }; } return b; }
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
  $('matsrc').textContent = `Chapas e cedro saem do plano de corte (cedro em m³ de tábua bruta); ferragens na embalagem em que a loja vende. Preços pesquisados em ${PR.dateTxt || '—'}; o menor preço já vem escolhido. “Minha cotação” é o seu preço por unidade (chapa, m³ ou peça) e substitui o da loja.`;
  $('mtable').innerHTML = '<thead><tr><th>Item</th><th class="num">Qtd</th><th>Loja (total da linha)</th><th>Minha cotação (R$/un)</th><th class="num">Total</th></tr></thead><tbody>' + lines.map(l => {
    const os = offersOf(l.id), v = lineValue(l);
    return `<tr><td>${esc(l.name)}${l.from ? ' <span class="tag">do plano</span>' : ''}</td><td class="num">${l.m3 ? num(l.qty, 3) : num(l.qty, l.qty % 1 ? 1 : 0)} ${esc(plural(l.unit, l.qty))}</td>
      <td><select data-l="${l.id}" aria-label="Loja para ${esc(l.name)}">${os.length ? os.map(o => `<option value="${esc(o.store + ' · ' + o.product)}" ${v.o === o ? 'selected' : ''}>${esc(o.store)}${/sem estoque/.test(o.product) ? ' (sem estoque)' : ''} · ${brl(lineCost(l, o).cost)}</option>`).join('') : `<option>${v.ref ? 'nenhuma loja online' : 'sem oferta'}</option>`}</select></td>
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
  $('total').innerHTML = `<small>Preço para o cliente (frete incluso)</small><div class="price">${brl(preco)}</div>
    <p style="margin:6px 0 0">À vista: <b>${brl(vista)}</b> · ou ${n}× de <b>${brl(parcela)}</b>${j > 0 ? ` (total ${brl(parcela * n)})` : ' sem juros'}</p>
    <small style="margin-top:6px">${num(horas, 1)} h de trabalho · custo total ${brl(custo)} · prazo ${esc($('prazo').value)} dias úteis</small>
    ${est ? `<small class="warnline">O cedro entra por estimativa (R$ 3.500/m³): nenhuma loja online vende cedro por m³. Ponha o preço da madeireira em “Minha cotação”.</small>` : ''}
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
  $('cmpsrc').textContent = `Preços pesquisados em ${PR.dateTxt || PR.date}, sem frete. Cada célula já considera a embalagem (ex.: caixa com 100) e, no cedro, os m³ do plano de corte. Clique no preço para abrir o produto. Preços mudam todo dia: confira antes de comprar.`;
  const tot = Object.fromEntries(stores.map(s => [s, { v: 0, n: 0 }]));
  let comb = 0, combN = 0;
  const rows = lines.map(l => {
    const b = bestOffer(l);
    if (b) { comb += b.c; combN++; }
    const cells = stores.map(s => {
      const os = offersOf(l.id).filter(o => o.store === s);
      if (!os.length) return '<td class="num small">—</td>';
      const o = os.reduce((a, x) => (lineCost(l, x).cost < lineCost(l, a).cost ? x : a));
      const c = lineCost(l, o).cost; tot[s].v += c; tot[s].n++;
      const isBest = b && b.o === o;
      return `<td class="num${isBest ? ' best' : ''}"><a href="${esc(o.url)}" target="_blank" rel="noopener" title="${esc(o.product)}${o.pack > 1 ? ' — embalagem com ' + o.pack : ''}">${brl(c)}</a></td>`;
    }).join('');
    return `<tr><td>${esc(l.name)} <span class="small">(${l.m3 ? num(l.qty, 3) : l.qty} ${esc(plural(l.unit, l.qty))})</span></td>${cells}</tr>`;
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
  const b = budget, nome = $('cliente').value.trim();
  const t = `Olá${nome ? ', ' + nome : ''}! Segue o orçamento do altar:

*Altar gótico entalhado com sacrário*
• Medidas: 195 × 90 cm de tampo, 110 cm de altura até o tampo e 164 cm no alto do retábulo
• Espaço livre de 60 cm na frente do sacrário para o corporal
• Cedro rosa entalhado: frontal com 3 almofadas (quadrifólio com cruz e arcos ogivais), losango com rosáceas, frisos, arcadas e mísulas
• Corpo em sarrafeado de currupixá, molduras e bordas em cedro
• Sacrário de paredes grossas, portas de cedro maciço com dobradiças de latão, fechadura com 2 chaves
• Acabamento nogueira clara com seladora e verniz PU fosco
• Montagem no local e fixação na parede

*Valor à vista:* ${brl(b.vista)}
*Parcelado:* ${b.n}× de ${brl(b.parcela)}${b.j > 0 ? '' : ' sem juros'} (total ${brl(b.parcela * b.n)})
Frete, entrega e montagem em Cuiabá e Várzea Grande inclusos.

Prazo de entrega: ${$('prazo').value} dias úteis após a confirmação.
Orçamento válido por 7 dias.`;
  copy(t, 'Orçamento copiado. É só colar no WhatsApp.');
};
$('copyShop').onclick = () => {
  renderBudget();
  let t = `LISTA DE COMPRAS — Altar gótico (${PR.dateTxt || ''})\n\n`;
  for (const l of budget.lines) {
    const v = lineValue(l);
    t += `• ${l.name} — ${l.m3 ? num(l.qty, 3) : l.qty} ${plural(l.unit, l.qty)}`;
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
renderChecks(null);
route();
Viewer.init($('stage'), (got, total, msg) => {
  if (got === -1) { $('loadmsg').textContent = msg || 'Abrindo…'; $('loadbar').style.width = '100%'; return; }
  if (got === -2) { $('loadmsg').textContent = 'Dividindo a malha em peças…'; $('loadbar').style.width = Math.round((total || 0) * 100) + '%'; $('loadsub').textContent = '949 mil triângulos, recorte exato nas divisas'; return; }
  $('loadbar').style.width = Math.min(100, got / total * 100).toFixed(1) + '%';
  $('loadsub').textContent = `${(got / 1048576).toFixed(1)} de ${(total / 1048576).toFixed(1)} MB`;
}).then(async info => {
  $('load').remove();
  renderChecks(info);
  $('fp').textContent = info.fingerprint.ok ? `Modelo 3D conferido: é o arquivo original, sem nenhuma mudança (código ${info.fingerprint.hash.slice(0, 8)}…). Dividido em ${info.split.pieces} partes, sem sobrar nada.` : 'Atenção: o modelo não confere com o original';
  // desenho de cada peça tirado da própria malha, para as fichas
  const t = await Viewer.thumbs(PARTS.filter(p => p.mesh.length).map(p => ({ n: p.n, ids: [p.mesh.find(m => m.endsWith('_D')) || p.mesh[0]] })));
  Object.assign(THUMB, t);
  renderCards();
}).catch(err => { $('loadmsg').textContent = 'Não consegui abrir o modelo 3D.'; $('loadsub').textContent = String(err && err.message || err); console.error(err); });
}
