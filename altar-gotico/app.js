{
const P = window.PROJ, PR = window.PRICES || { items: [] };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => 'R$ ' + (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v, d = 0) => (+v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), 2400); }
async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { toast('Não consegui copiar: seu navegador bloqueou.'); } }
const K = 'altar-gotico-';

/* ---------- abas ---------- */
function route() {
  const h = location.hash === '#orcamento' ? 'orcamento' : 'projeto';
  for (const t of ['projeto', 'orcamento']) { $(t).hidden = t !== h; $('t-' + t).toggleAttribute('aria-current', t === h); if (t === h) $('t-' + t).setAttribute('aria-current', 'page'); }
  if (h === 'projeto') Viewer.redraw && Viewer.redraw();
  if (h === 'orcamento') renderBudget();
}
addEventListener('hashchange', route);

/* ---------- materiais, espessuras e unidades ---------- */
const CUTM = Object.keys(P.MAT).filter(m => ['chapa', 'tabua'].includes(P.MAT[m].kind));
const isBoard = m => P.MAT[m].kind === 'tabua';
const cutT = p => P.MAT[p.mat].T || p.T;          // espessura de onde a peça sai
const planed = p => !p.hw && p.T !== cutT(p);       // aparelhada para menos que a tábua
const nn = n => String(n).padStart(2, '0');
const unitsOf = p => p.hw ? [] : p.cuts.flatMap((c, ci) => Array.from({ length: c.qty }, (_, k) => ({ key: `${p.n}-${ci}-${k}`, lab: `${k + 1}${p.cuts.length > 1 ? String.fromCharCode(97 + ci) : ''}`, c })));
const THUMB = {}, CARVE = {};
const stepParts = i => { const s = P.steps[i]; return s.parts ? P.parts.filter(p => s.parts.includes(p.n)) : P.parts.filter(p => p.step === i + 1); };

/* desenho isométrico de uma tábua, para as peças que não existem na malha */
const ISO = { SF18: ['#e2b585', '#c18a57', '#a7743f'], SF25: ['#d9a77a', '#b57c4c', '#98643a'], C6: ['#ecc999', '#cfa56f', '#b78d58'],
  CE45: ['#e9a996', '#cf806b', '#b0614f'], CE22: ['#efb8a6', '#d6907c', '#b97261'], F: ['#9aa3aa', '#79828a', '#5f676e'], X: ['#d77a83', '#b14a55', '#8c2f3a'] };
function isoSVG(p, cls = '') {
  const col = ISO[p.mat];
  const a = p.L || 100, b = p.W || 40, h = p.T || 15;
  const c = Math.cos(Math.PI / 6), s = 0.5;
  const pr = (x, y, z) => [(x - z) * c, (x + z) * s - y];
  const V = [[0, 0, 0], [a, 0, 0], [a, 0, b], [0, 0, b], [0, h, 0], [a, h, 0], [a, h, b], [0, h, b]].map(q => pr(...q));
  const xs = V.map(q => q[0]), ys = V.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min(300 / (x1 - x0), 150 / (y1 - y0));
  const t = q => `${((q[0] - x0) * k + (320 - (x1 - x0) * k) / 2).toFixed(1)},${((q[1] - y0) * k + (180 - (y1 - y0) * k) / 2).toFixed(1)}`;
  const f = (ids, fill) => `<polygon points="${ids.map(i => t(V[i])).join(' ')}" fill="${fill}" stroke="#3a2614" stroke-width="1.6" stroke-linejoin="round"/>`;
  const grain = [0.3, 0.55, 0.8].map(g => `<polyline points="${t(pr(a * 0.06, h, b * g))} ${t(pr(a * 0.5, h, b * (g + 0.03)))} ${t(pr(a * 0.94, h, b * g))}" fill="none" stroke="${col[2]}" stroke-width="1" opacity=".55"/>`).join('');
  return `<svg class="${cls}" viewBox="0 0 320 180" role="img" aria-label="Desenho da peça ${p.n}">${f([4, 5, 6, 7], col[0])}${grain}${f([1, 2, 6, 5], col[2])}${f([3, 2, 6, 7], col[1])}</svg>`;
}
const pic = (p, cls) => THUMB[p.n] ? `<img class="${cls || ''}" src="${THUMB[p.n]}" alt="Desenho da peça ${p.n}">` : isoSVG(p, cls);

/* ---------- legenda e lista de peças da prancha ---------- */
$('legend').innerHTML = `<div class="lc"><div><span class="k">07</span>Nº da lista = nº do balão</div><div><span class="k int">05</span>Peça interna: só na lista</div>
  <div><span class="k hwk">F1</span>Ferragem ampliada</div><div><span class="ax"></span>Eixo de montagem</div></div>
  <div class="mats">${Object.entries(P.MAT).filter(([k]) => k !== 'F').map(([, m]) => `<span><i style="border-color:${m.color}"></i>${esc(m.short)}</span>`).join('')}</div>`;
document.querySelector('.sbody').after($('legend'));
const liHTML = p => `<li data-n="${p.n}" tabindex="0" title="${esc(p.name)}"><span class="k${p.mesh.length ? '' : ' int'}">${nn(p.n)}</span><div><b>${esc(p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}</b><span>${p.hw ? 'comprar pronto' : `${p.L} × ${p.W} × ${p.T} mm`}</span></div></li>`;
const SPLIT = 23;
$('plistL').innerHTML = P.parts.filter(p => p.n <= SPLIT).map(liHTML).join('');
$('plistR').innerHTML = P.parts.filter(p => p.n > SPLIT).map(liHTML).join('') +
  `<li class="fh" aria-hidden="true">Ferragens (ampliadas)</li>` +
  P.hwd.map(f => { const q = (P.hardware.find(x => x.id === f[3]) || {}).qty; return `<li class="hw" title="${esc(f[1])}"><span class="k hwk">${f[0]}</span><div><b>${esc(f[1])} ×${q}</b><span>${esc(f[2])}</span></div></li>`; }).join('');
const woodUnits = P.parts.filter(p => !p.hw).reduce((s, p) => s + p.qty, 0);
const hwUnits = P.hardware.filter(h => h.unit === 'un' && !['cola', 'seladora', 'vernizFosco'].includes(h.id)).reduce((s, h) => s + h.qty, 0);
$('sumline').textContent = `${woodUnits} peças de madeira · ${P.parts.filter(p => p.carve).reduce((s, p) => s + p.qty, 0)} entalhadas · ${hwUnits} ferragens`;
for (const id of ['plistL', 'plistR']) {
  const el = $(id);
  el.addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') { const li = e.target.closest('li[data-n]'); if (li) showPart(+li.dataset.n); } });
  el.addEventListener('pointerover', e => { const li = e.target.closest('li[data-n]'); if (li) Viewer.hover(P.parts.find(p => p.n === +li.dataset.n)); });
  el.addEventListener('pointerleave', () => Viewer.hover(null));
}

/* ---------- fichas das peças ---------- */
const CUTKEY = K + 'cortes-v1';
let cutState = store.get(CUTKEY, {});
let filter = 'Todas';
const FILTERS = ['Todas', 'Rodapé', 'Mesa', 'Frontal', 'Tampo', 'Retábulo', 'Sacrário', 'Entalhadas', 'Comprar pronto', '|', 'Faltam cortar'];
$('filters').innerHTML = FILTERS.map(f => f === '|' ? '<span class="sep"></span>' : `<button data-f="${esc(f)}" class="${f === filter ? 'on' : ''}">${esc(f)}</button>`).join('');
$('filters').addEventListener('click', e => { const b = e.target.closest('button[data-f]'); if (!b) return; filter = b.dataset.f; $('filters').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderCards(); });
const matchFilter = p => filter === 'Todas' || (filter === 'Comprar pronto' ? p.hw : filter === 'Entalhadas' ? !!p.carve : filter === 'Faltam cortar' ? unitsOf(p).some(x => !cutState[x.key]) : p.grp === filter);
function cardHTML(p) {
  const u = unitsOf(p), dn = u.filter(x => cutState[x.key]).length;
  const m = P.MAT[p.mat];
  const how = p.how || 'Corte reto';
  const dims = p.hw ? '' : `<div class="dm"><b>${p.L}</b><i>×</i><b>${p.W}</b><i>×</i><b>${p.T}</b><em>mm</em><span>comprimento</span><span></span><span>largura</span><span></span><span>espessura</span></div>`;
  const multi = !p.hw && (p.cuts.length > 1 || p.cuts[0].L !== p.L || p.cuts[0].W !== p.W || planed(p));
  const cutl = multi ? `<ul class="cutl">${p.cuts.map((c, ci) => `<li>${p.cuts.length > 1 ? `<b>${String.fromCharCode(97 + ci)})</b> ` : ''}cortar ${c.qty}× ${c.L} × ${c.W} × ${cutT(p)} mm${c.label ? ' · ' + esc(c.label) : ''}</li>`).join('')}${planed(p) && !p.cuts.some(c => /aparelhar/.test(c.label)) ? `<li>aparelhar para ${p.T} mm de espessura</li>` : ''}</ul>` : '';
  const boxes = u.length ? `<div class="boxes">${u.map(x => `<label title="${esc(p.name)} ${x.lab}"><input type="checkbox" data-k="${x.key}" ${cutState[x.key] ? 'checked' : ''}>${x.lab}</label>`).join('')}<span class="small">${dn} de ${u.length} ${u.length > 1 ? 'cortadas' : 'cortada'}</span></div>` : '';
  const st = p.step;
  return `<article class="pc${u.length && dn === u.length ? ' done' : ''}" data-n="${p.n}">
    <div class="thumb" data-go="${p.n}" title="Ver no 3D">${pic(p)}</div>
    <div class="ph"><div><h3>${esc(p.name)}</h3><span class="grp">${esc(p.grp)} · ${esc(m.name)}</span></div><span class="qty">${p.qty}×</span></div>
    ${dims}
    <div class="chips"><span class="chip hl">${esc(how)}</span>${st ? `<button class="chip" data-step="${st - 1}">Passo ${st}</button>` : ''}${p.carve ? `<button class="chip" data-carve="${p.n}">Molde e mapa</button>` : ''}<span class="chip">Balão ${nn(p.n)}${p.mesh.length ? '' : ' · interna'}</span></div>
    ${cutl}${boxes}
    ${p.note || st ? `<details><summary>Como fazer</summary>${p.note ? `<p>${esc(p.note)}</p>` : ''}${st ? `<p><b>Passo ${st}: ${esc(P.steps[st - 1].t)}.</b> ${esc(P.steps[st - 1].d)}</p>` : ''}</details>` : ''}
    <button class="go" data-go="${p.n}">Ver no 3D</button></article>`;
}
function renderCards() {
  const all = P.parts.flatMap(unitsOf), done = all.filter(x => cutState[x.key]).length;
  $('progtxt').textContent = `${done} de ${all.length} cortes feitos`;
  $('progpct').textContent = Math.round(done / all.length * 100) + '%';
  $('progbar').style.width = (done / all.length * 100) + '%';
  $('cards').innerHTML = P.parts.filter(matchFilter).map(cardHTML).join('') || '<p>Tudo cortado nesse filtro.</p>';
}
$('cards').addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.checked) cutState[k] = 1; else delete cutState[k]; store.set(CUTKEY, cutState); renderCards(); renderCuts(); });
$('cards').addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { showPart(+g.dataset.go, true); return; }
  const s = e.target.closest('[data-step]'); if (s) { setStep(+s.dataset.step); $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const c = e.target.closest('[data-carve]'); if (c) { const el = document.querySelector(`.cv[data-n="${c.dataset.carve}"]`); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.animate([{ outline: '4px solid #f2c230' }, { outline: '4px solid transparent' }], { duration: 1600 }); } }
});
$('resetCuts').onclick = () => { cutState = {}; store.set(CUTKEY, cutState); renderCards(); renderCuts(); toast('Fichas desmarcadas'); };

/* ---------- pesos e verificações ---------- */
function weights() {
  const mod = { Rodapé: 0, Mesa: 0, Frontal: 0, Tampo: 0, Retábulo: 0, Sacrário: 0 };
  for (const p of P.parts) if (!p.hw) mod[p.grp] += p.L * p.W * p.T * p.qty * 1e-9 * P.MAT[p.mat].kg;
  return mod;
}
const W = weights(), Wt = Object.values(W).reduce((a, b) => a + b, 0);
const kg = v => `${Math.round(v)} kg`;
const checks = [
  ['Altura do tampo: 110 cm', 'Você escolheu 1100 mm. O usual em altar é 900 a 1000 mm do piso onde o padre pisa. 1100 só fica confortável se o padre ficar num estrado (supedâneo) de 10 a 20 cm na frente do altar, com o altar no piso de baixo: aí ele sente 900 a 1000 mm. Se o altar e o padre ficarem no mesmo piso, 1100 é alto para quase todos. Confirme com a paróquia antes de cortar: a altura sai das laterais e do frontal.', true],
  ['Espaço do corporal: 60 cm', `Do sacrário (portas fechadas) até a borda do tampo ficam ${P.M.free} mm livres, em toda a largura do sacrário. O corporal de 55 × 55 cm cabe com 5 cm de folga. Na frente das alas sobram 768 mm. Para isso a mesa ficou mais funda que o modelo: 896 mm de tampo.`],
  ['Sacrário fixo, sólido e com chave', 'Caixa de sarrafeado 18 mm colada e parafusada, costas inteiras, montantes de 135 mm que fecham a frente até as portas (sem frestas), portas maciças de cedro (sem vazado, ao contrário do modelo), fechadura com chave na direita e fecho por dentro na esquerda. Preso no tampo por 2 parafusos de união e na parede por 2 buchas: o rodapé foi encurtado para o altar encostar na parede.'],
  ['Onde fica o sacrário', 'A Instrução Geral do Missal Romano (n. 315) recomenda que o sacrário não fique sobre o altar onde se celebra a Missa. Este desenho junta os dois, como nos altares antigos. Confirme com o pároco ou a diocese se o altar será de celebração ou só de reserva do Santíssimo.', true],
  ['Altura da porta do sacrário', 'A porta vai de 1137 a 1608 mm do chão (centro a 1372 mm): o padre alcança e enxerga o interior sem esforço. Por dentro ficam cerca de 300 × 440 mm de abertura e 221 mm de fundo: cabe um cibório comum.'],
  ['A mesa vai desmontada', 'Com 820 mm de fundo e 948 de altura, a caixa da mesa montada não passa numa porta de 80 cm (a menor medida dela já é 820). Por isso ela viaja em painéis: frontal, faixa, laterais, costas, fundo e divisórias, e é montada no local com minifix e tacos. Rodapé, tampo, cornijas, alas e sacrário vão inteiros.', true],
  ['O 3D mostra o modelo; as fichas mandam', 'A revisão do projeto mudou algumas peças em relação ao modelo 3D: laterais, costas e divisórias sobem até o tampo (948 mm), a faixa da cornija, os calços, os tacos e os retornos das alas foram acrescentados, os montantes do sacrário ficaram com 135 mm e o rodapé lateral com 862 mm. A mesa ficou 96 mm mais larga que o modelo (1909 mm de tampo) para a almofada central ser quadrada e o quadrifólio sair redondo; os entalhes que aparecem no 3D já são os desenhos a compasso. Para cortar, siga sempre as medidas das fichas e da lista de cortes.', true],
  ['Peso e transporte', `Altar inteiro ≈ ${kg(Wt)} de madeira. Por módulo: frontal ${kg(W.Frontal)}, painéis da mesa ${kg(W.Mesa)} no total (a lateral sozinha ≈ ${kg(948 * 757 * 18e-9 * 480)}), tampo com cornijas ${kg(W.Tampo)}, rodapé ${kg(W.Rodapé)}, sacrário ${kg(W.Sacrário)}, alas ${kg(W.Retábulo / 2)} cada. Tudo dá para 2 pessoas carregarem.`],
  ['Madeira maciça trabalha', 'As almofadas de cedro ficam soltas no canal, com 2 mm de folga de cada lado: se colar, racham. As réguas coladas vão com o veio alternado. O tampo é de sarrafeado, que quase não mexe; o cedro do encabeçamento corre no mesmo sentido da borda. Use cedro seco (de preferência em estufa, 10 a 12% de umidade): o preço da OLX na aba Orçamento é de madeira verde, que precisa secar meses antes de entalhar.']
];
const espCheck = PR.availability ? [['Espessuras nas lojas', PR.availability, !!PR.availabilityWarn]] : [];
$('checks').innerHTML = [...checks, ...espCheck].map(c => `<div class="check${c[2] ? ' warn' : ''}"><b>${esc(c[0])}</b><p>${esc(c[1])}</p></div>`).join('');

/* ---------- peça isolada ---------- */
let curPart = null;
function partSVG(p) {
  if (p.hw) return '';
  const L = p.L, Wd = p.W, T = p.T;
  const sc = 230 / Math.max(L, Wd + T + 40);
  const w = L * sc, h = Wd * sc, t = Math.max(T * sc, 3), x0 = 34, y0 = 26;
  const ink = '#1b1d19', acc = '#d9481f';
  const arrow = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${acc}" stroke-width="1.2" marker-start="url(#a)" marker-end="url(#a)"/>`;
  const ty = y0 + h + 52;
  return `<svg viewBox="0 0 300 ${ty + t + 40}" role="img" aria-label="Desenho da peça com cotas">
    <defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,2 L10,5 L0,8" fill="none" stroke="${acc}" stroke-width="1.5"/></marker>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L0,6" stroke="${ink}" stroke-width="1"/></pattern></defs>
    <text x="${x0}" y="14" font-size="12" fill="#5c6056">Vista (veio no sentido do comprimento)</text>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#fff" stroke="${ink}" stroke-width="1.5"/>
    ${[0.25, 0.5, 0.75].map(f => `<path d="M${x0 + 6},${y0 + h * f} C${x0 + w * 0.35},${y0 + h * f - 3} ${x0 + w * 0.65},${y0 + h * f + 3} ${x0 + w - 6},${y0 + h * f}" stroke="#c9b9a6" fill="none"/>`).join('')}
    ${arrow(x0, y0 + h + 12, x0 + w, y0 + h + 12)}<text x="${x0 + w / 2}" y="${y0 + h + 26}" font-size="14" font-weight="700" fill="${acc}" text-anchor="middle">${L}</text>
    ${arrow(x0 - 12, y0, x0 - 12, y0 + h)}<text x="${x0 - 16}" y="${y0 + h / 2}" font-size="14" font-weight="700" fill="${acc}" text-anchor="middle" transform="rotate(-90 ${x0 - 16} ${y0 + h / 2})">${Wd}</text>
    <text x="${x0}" y="${ty - 4}" font-size="12" fill="#5c6056">Corte A-A (espessura)</text>
    <rect x="${x0}" y="${ty + 4}" width="${h}" height="${t}" fill="url(#hatch)" stroke="${ink}" stroke-width="1.5"/>
    <text x="${x0 + h + 10}" y="${ty + 4 + t / 2 + 5}" font-size="14" font-weight="700" fill="${acc}">${T}${planed(p) ? ` (de ${cutT(p)})` : ''}</text>
  </svg>`;
}
function showPart(n, scroll) {
  const p = P.parts.find(x => x.n === n); if (!p) return;
  curPart = p;
  const has = Viewer.isolate(p);
  if (curStep != null) { clearInterval(auto); auto = null; curStep = null; $('stepbarWrap') && $('stepbarWrap').remove(); $('bStep').classList.remove('on'); $('bStep').textContent = '▶ Passo a passo'; markLists(null); }
  let c = $('pcard'); if (!c) { c = document.createElement('div'); c.id = 'pcard'; c.className = 'pcard'; $('stage').appendChild(c); }
  const m = P.MAT[p.mat];
  const cuts = p.hw ? '' : p.cuts.map(x => `<li>${x.qty}× ${x.L} × ${x.W} × ${cutT(p)} mm${x.label ? ' — ' + esc(x.label) : ''}</li>`).join('');
  c.innerHTML = `<h3><span class="num" style="border-color:${m.color}">${p.n}</span>${esc(p.name)}</h3>
    <dl><dt>Quantidade</dt><dd>${p.qty} ${p.hw ? 'un' : p.qty > 1 ? 'peças' : 'peça'}</dd><dt>Material</dt><dd>${esc(m.name)}</dd>
    ${p.hw ? '' : `<dt>Medida final</dt><dd>${p.L} × ${p.W} × ${p.T} mm</dd>`}</dl>
    ${cuts ? `<b>Corte</b><ul style="margin:4px 0 8px;padding-left:18px;font-size:15px">${cuts}</ul>` : ''}
    ${p.note ? `<p style="font-size:15px">${esc(p.note)}</p>` : ''}
    ${has ? '' : `<p class="small" style="color:#5c6056">${p.hw ? '' : 'Peça interna: não existe na malha do modelo, por isso aparece só no desenho.'}</p>`}
    ${partSVG(p)}
    <div class="row"><button id="pPrev">‹ Anterior</button><button id="pNext">Próxima ›</button><button id="pBack">Voltar à vista explodida</button></div>`;
  $('pBack').onclick = closePart;
  $('pPrev').onclick = () => showPart(n > 1 ? n - 1 : P.parts.length);
  $('pNext').onclick = () => showPart(n < P.parts.length ? n + 1 : 1);
  if (scroll) $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function closePart() { $('pcard') && $('pcard').remove(); curPart = null; Viewer.clearIsolate(); }
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('lbx').hidden) closeLbx(); else if (curPart) closePart(); else if (curStep != null) setStep(null); });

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
$('steps').innerHTML = P.steps.map((s, i) => `<li><span class="k">${i + 1}</span><div><b>${esc(s.t)}</b><p>${esc(s.d)}</p><div class="sp" data-sp="${i}"></div></div><button data-s="${i}">Ver no 3D</button></li>`).join('');
document.querySelectorAll('.steps .sp').forEach(el => {
  el.innerHTML = stepParts(+el.dataset.sp).map(p => `<span class="chip" title="${esc(p.name)}">${nn(p.n)} · ${esc(p.name)}</span>`).join('');
});
$('steps').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { setStep(+b.dataset.s); $('sheet').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
function markLists(i) {
  const cur = i == null ? [] : stepParts(i).map(p => p.n), prep = i != null && P.steps[i].prep;
  document.querySelectorAll('.plist li[data-n]').forEach(li => {
    const p = P.parts.find(x => x.n === +li.dataset.n);
    li.classList.toggle('cur', cur.includes(p.n));
    li.classList.toggle('later', i != null && (prep ? !cur.includes(p.n) : p.step > i + 1));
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
    <div class="row"><button id="stNext" aria-label="Próximo passo" ${i === P.steps.length - 1 ? 'disabled' : ''}>›</button><button id="stRep" title="Ver a animação de novo">↻</button><button id="stAuto">${auto ? '❚❚ Pausar' : '▶ Seguir sozinho'}</button></div>`;
  $('stPrev').onclick = () => setStep(Math.max(0, i - 1));
  $('stNext').onclick = () => setStep(Math.min(P.steps.length - 1, i + 1));
  $('stRep').onclick = () => Viewer.replayStep();
  $('stAuto').onclick = () => {
    if (auto) { clearInterval(auto); auto = null; setStep(curStep); return; }
    auto = setInterval(() => { if (curStep == null || curStep >= P.steps.length - 1) { clearInterval(auto); auto = null; curStep != null && setStep(curStep); return; } setStep(curStep + 1); }, 6500);
    setStep(curStep);
  };
  bar.querySelectorAll('[data-hp]').forEach(b => {
    const p = P.parts.find(x => x.n === +b.dataset.hp);
    b.onpointerenter = () => Viewer.hover(p); b.onpointerleave = () => Viewer.hover(null);
    b.onclick = () => { const c = document.querySelector(`.pc[data-n="${p.n}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.animate([{ outline: '4px solid #f2c230' }, { outline: '4px solid transparent' }], { duration: 1600 }); } };
  });
}

/* ---------- entalhes: desenhos a compasso, moldes A4 e mapa de relevo ---------- */
// O desenho de cada entalhe vem de gothic.js: só círculos, arcos e retas, com centros e raios exatos.
const carved = P.parts.filter(p => p.carve);
for (const p of carved) p.D = Gothic.get(p.id);
const G1 = Gothic.f1;
const DPI = 150, PXMM = DPI / 25.4, OV = 10;
const PAGE = { w: 210, h: 297, ml: 10, mr: 10, mt: 14, mb: 17 };
function sheetGrid(w, h) {
  const opt = [];
  for (const land of [false, true]) {
    const pw = land ? PAGE.h : PAGE.w, ph = land ? PAGE.w : PAGE.h;
    const cw = pw - PAGE.ml - PAGE.mr, ch = ph - PAGE.mt - PAGE.mb;
    const nx = Math.max(1, Math.ceil((w - OV) / (cw - OV))), ny = Math.max(1, Math.ceil((h - OV) / (ch - OV)));
    opt.push({ land, pw, ph, cw, ch, nx, ny, n: nx * ny });
  }
  return opt.sort((a, b) => a.n - b.n || (a.land ? 1 : -1))[0];
}
const CARVE_SAME = { sacPorta: 'As 2 portas usam o mesmo molde: o desenho é simétrico.' };
const CARVE_NOTE = {
  sacPorta: 'Porta maciça: o desenho não vaza. O ponto mais fundo fica a 8 mm da face e sobram 24 mm de madeira, então o sacrário continua fechado.',
  almCent: 'A peça mais difícil do altar: deixe para o fim. A almofada agora é quadrada (610 × 610 à vista) para o quadrifólio sair redondo, a compasso.',
  alaFriso: 'O desenho se repete: bom para começar e pegar a mão.',
  travInfF: 'O molde e o mapa mostram só a faixa das rosáceas, no centro da travessa, começando 47 mm abaixo da borda de cima. O resto da travessa é liso, com a moldura feita na tupia.',
  alaPil: 'Só o pedestal da pilastra, entre as duas molduras, é entalhado; o fuste é liso.'
};
const levelTxt = D => D.levels.slice(1).map(v => G1(v)).join(', ').replace(/, ([^,]*)$/, ' e $1') + ' mm';
function carveCard(p) {
  const c = CARVE[p.n], D = p.D;
  const fig = (k, cap) => `<figure data-z="${p.n}" data-k="${k}">${c ? `<img src="${c[k]}" alt="${esc(cap)}: ${esc(p.name)}">` : '<span class="wait">gerando…</span>'}<figcaption>${cap}</figcaption></figure>`;
  const g = sheetGrid(D.w, D.h), dz = Gothic.dmax(D);
  return `<article class="cv" data-n="${p.n}">
    <div class="cvimgs">${fig('photo', 'Desenho')}${fig('lines', 'Molde a compasso')}${fig('height', 'Relevo (CNC)')}</div>
    <div class="ph"><h3>${nn(p.n)} · ${esc(p.name)}</h3><span class="qty">${p.qty}×</span></div>
    <dl><dt>Bloco de cedro</dt><dd>${p.L} × ${p.W} × ${p.T} mm${p.cuts.length && p.cuts[0].W < p.W ? ' (réguas coladas)' : ''}</dd>
      <dt>Área do desenho</dt><dd>${G1(D.w)} de largura × ${G1(D.h)} de altura (mm)</dd>
      <dt>Profundidades</dt><dd>${levelTxt(D)} abaixo da face (sobram ${G1(p.T - dz)} mm de fundo)</dd>
      <dt>Entalhe à mão</dt><dd>≈ ${p.carve.h} h por peça${p.qty > 1 ? ` (${p.carve.h * p.qty} h as ${p.qty})` : ''}</dd></dl>
    ${CARVE_NOTE[p.id] ? `<p class="note">${esc(CARVE_NOTE[p.id])}</p>` : ''}
    ${p.qty > 1 ? `<p class="note">${CARVE_SAME[p.id] || `As ${p.qty} unidades têm o mesmo desenho: use o mesmo molde.`}</p>` : ''}
    <details class="traco"><summary>Traçado a compasso: raios e passo a passo</summary>
      <table class="radii"><thead><tr><th>Arco ou círculo</th><th>Raio (mm)</th><th>Centro</th></tr></thead><tbody>
        ${D.radii.map(r => `<tr><td>${esc(r[0])}</td><td>${typeof r[1] === 'number' ? G1(r[1]) : esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table>
      <ol class="how">${D.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>
    <div class="row"><button class="pri" data-mold="${p.n}">Moldes A4 (${g.n + 1} folhas)</button><button data-hmap="${p.n}">Mapa para CNC</button><button data-go="${p.n}">Ver no 3D</button></div>
  </article>`;
}
function renderCarves() { $('carves').innerHTML = carved.map(carveCard).join(''); }
renderCarves();
$('carves').addEventListener('click', e => {
  const m = e.target.closest('[data-mold]'); if (m) { openMolds(+m.dataset.mold); return; }
  const h = e.target.closest('[data-hmap]'); if (h) { openHeight(+h.dataset.hmap); return; }
  const g = e.target.closest('[data-go]'); if (g) { showPart(+g.dataset.go, true); return; }
  const z = e.target.closest('[data-z]'); if (z && CARVE[z.dataset.z]) { if (z.dataset.k === 'lines') openMolds(+z.dataset.z); else if (z.dataset.k === 'height') openHeight(+z.dataset.z); else openPhoto(+z.dataset.z); }
});
// imagens dos cartões: geradas do desenho, sem esperar o 3D
const WOOD = [150, 96, 58];
async function makeCarveImages() {
  for (const p of carved) {
    const D = p.D, sc = Math.min(2, 560 / Math.max(D.w, D.h));
    CARVE[p.n] = {
      photo: Gothic.shaded(D, sc, WOOD).canvas.toDataURL('image/jpeg', 0.88),
      lines: Gothic.moldTile(D, [0, D.w, 0, D.h], Math.max(sc, 1)).toDataURL('image/png'),
      height: Gothic.heightMap(D, sc).canvas.toDataURL('image/png')
    };
    const el = document.querySelector(`.cv[data-n="${p.n}"]`);
    if (el) { const open = el.querySelector('details')?.open; el.outerHTML = carveCard(p); if (open) document.querySelector(`.cv[data-n="${p.n}"] details`).open = true; }
    await new Promise(r => setTimeout(r, 0));
  }
}
let lbxBack = null, lbxURLs = [];
const keepURL = blob => { const u = URL.createObjectURL(blob); lbxURLs.push(u); return u; };
function openLbx(title) { lbxBack = document.activeElement; $('lbxT').textContent = title; $('lbxB').innerHTML = ''; $('lbx').hidden = false; $('lbxX').focus(); return $('lbxB'); }
function closeLbx() { $('lbx').hidden = true; $('lbxB').innerHTML = ''; lbxToken++; lbxURLs.forEach(u => URL.revokeObjectURL(u)); lbxURLs = []; lbxBack && lbxBack.focus && lbxBack.focus(); }
let lbxToken = 0;
$('lbxX').onclick = closeLbx;
$('lbx').addEventListener('click', e => { if (e.target === $('lbx')) closeLbx(); });

// PNG com a resolução gravada (150 ppp), para imprimir em tamanho real
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
async function pngDPI(canvas, dpi) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const src = new Uint8Array(await blob.arrayBuffer()), ppm = Math.round(dpi / 0.0254);
  const ch = new Uint8Array(21), dv = new DataView(ch.buffer);
  dv.setUint32(0, 9); ch.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1;
  dv.setUint32(17, crc32(ch.subarray(4, 17)));
  const out = new Uint8Array(src.length + 21); out.set(src.subarray(0, 33)); out.set(ch, 33); out.set(src.subarray(33), 54);
  return new Blob([out], { type: 'image/png' });
}
async function copyImage(blob) {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Imagem copiada: cole no Word, no WhatsApp ou no programa da CNC'); }
  catch (e) { toast('O navegador não deixou copiar a imagem: clique nela com o botão direito e escolha “Salvar imagem”.'); }
}
function openPhoto(n) {
  const p = P.parts.find(x => x.n === n), c = CARVE[n];
  openLbx(`${nn(n)} · ${p.name}: desenho a compasso`).innerHTML = `<p class="small">Vista de frente, sem perspectiva, como o entalhe deve ficar. Todas as curvas são arcos de círculo com centro e raio marcados no molde.</p><img src="${c.photo}" alt="" style="max-width:100%;max-height:75vh;display:block;margin:auto;background:#fff;border-radius:8px">`;
}
async function openHeight(n) {
  const p = P.parts.find(x => x.n === n), D = p.D, tok = ++lbxToken;
  const b = openLbx(`${nn(n)} · ${p.name}: mapa de relevo para CNC`);
  b.innerHTML = '<p>Gerando o mapa em alta resolução…</p>';
  await new Promise(r => setTimeout(r, 30));
  if (tok !== lbxToken) return;
  const r = Gothic.heightMap(D, 4), dz = Gothic.dmax(D);
  const blob = await pngDPI(r.canvas, r.px * 25.4);
  if (tok !== lbxToken) return;
  const url = keepURL(blob), mmpx = num(1 / r.px, 2);
  b.innerHTML = `<div class="hmap"><div><img src="${url}" alt="Mapa de relevo em tons de cinza"></div><div>
    <p><b>${r.canvas.width} × ${r.canvas.height} pixels</b> · 1 pixel = ${mmpx} mm<br>Área: ${G1(D.w)} × ${G1(D.h)} mm · profundidade ${G1(dz)} mm (sobram ${G1(p.T - dz)} mm na peça de ${p.T})</p>
    <div class="grad" aria-hidden="true"></div><div class="row" style="justify-content:space-between;font-size:14px"><span>preto = ${G1(dz)} mm abaixo da face</span><span>branco = face</span></div>
    <h3 style="margin-top:14px">Como usar na CNC</h3>
    <ol class="how"><li>Salve a imagem: clique com o botão direito nela e escolha “Salvar imagem” (o arquivo salvo guarda a escala). O botão Copiar serve para colar rápido, mas pode perder a escala.</li>
      <li>No programa da CNC (Aspire, Carveco, ArtCAM e parecidos), importe como relevo a partir de imagem (bitmap para 3D).</li>
      <li>Informe largura ${G1(D.w)} mm, altura ${G1(D.h)} mm e profundidade ${G1(dz)} mm, com o zero na face de cima da peça (o branco fica na face).</li>
      <li>Desbaste com fresa reta de 6 mm e acabe com fresa reta de 3 mm nos cantos; as pontas dos lóbulos pedem 1,5 mm ou fresa em V.</li></ol>
    <p class="small">O mapa sai do desenho a compasso, em degraus: cada tom é um nível (${levelTxt(D)}). As paredes saem retas. Se quiser quina chanfrada ou arredondada, passe fresa em V ou acerte à mão com goiva. Se o programa aceitar vetores, risque os mesmos arcos com os raios da tabela.</p>
    <div class="row"><button class="pri" id="hCopy">Copiar imagem</button></div></div></div>`;
  $('hCopy').onclick = () => copyImage(blob);
}
// texto quebrado em linhas numa largura (mm)
function wrapText(x, text, maxW) {
  const words = String(text).split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
// folha de traçado: tabela de raios e passo a passo, para levar para a bancada
function tracePage(p) {
  const D = p.D, pw = Math.round(PAGE.w * PXMM), ph = Math.round(PAGE.h * PXMM), page = document.createElement('canvas');
  page.width = pw; page.height = ph;
  const x = page.getContext('2d'), mm = v => v * PXMM, L = PAGE.ml, Wt = PAGE.w - PAGE.ml - PAGE.mr;
  x.fillStyle = '#fff'; x.fillRect(0, 0, pw, ph); x.fillStyle = '#111'; x.textBaseline = 'alphabetic';
  x.font = `700 ${mm(4.4)}px Barlow, Arial, sans-serif`; x.fillText(`Altar gótico · ${nn(p.n)} ${p.name}`, mm(L), mm(14));
  x.font = `600 ${mm(3.2)}px Barlow, Arial, sans-serif`; x.fillStyle = '#d0202a'; x.fillText('Traçado a compasso: raios e passo a passo', mm(L), mm(20));
  x.fillStyle = '#444'; x.font = `${mm(2.8)}px Barlow, Arial, sans-serif`;
  x.fillText(`Desenho de ${G1(D.w)} × ${G1(D.h)} mm · medidas em mm · construções do livro "A Geometria do Gótico"`, mm(L), mm(25));
  let y = 33;
  const cols = [0, 66, 94];
  x.font = `700 ${mm(2.9)}px Barlow, Arial, sans-serif`; x.fillStyle = '#111';
  ['Arco ou círculo', 'Raio', 'Centro'].forEach((t, i) => x.fillText(t, mm(L + cols[i]), mm(y)));
  x.strokeStyle = '#111'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(mm(L), mm(y + 1.6)); x.lineTo(mm(L + Wt), mm(y + 1.6)); x.stroke();
  y += 6; x.font = `${mm(2.8)}px Barlow, Arial, sans-serif`;
  for (const r of D.radii) {
    const a = wrapText(x, r[0], mm(64)), c = wrapText(x, r[2], mm(Wt - 96)), n = Math.max(a.length, c.length);
    a.forEach((t, i) => x.fillText(t, mm(L), mm(y + i * 3.8)));
    x.font = `700 ${mm(2.9)}px Barlow, Arial, sans-serif`; x.fillText(typeof r[1] === 'number' ? G1(r[1]) : r[1], mm(L + cols[1]), mm(y)); x.font = `${mm(2.8)}px Barlow, Arial, sans-serif`;
    c.forEach((t, i) => x.fillText(t, mm(L + cols[2]), mm(y + i * 3.8)));
    y += n * 3.8 + 1.8;
    x.strokeStyle = '#ccc'; x.lineWidth = 1; x.beginPath(); x.moveTo(mm(L), mm(y - 3.4)); x.lineTo(mm(L + Wt), mm(y - 3.4)); x.stroke();
  }
  y += 4; x.font = `700 ${mm(3.2)}px Barlow, Arial, sans-serif`; x.fillText('Passo a passo', mm(L), mm(y)); y += 6;
  x.font = `${mm(2.9)}px Barlow, Arial, sans-serif`;
  D.steps.forEach((s, i) => {
    const ls = wrapText(x, s, mm(Wt - 7));
    x.font = `700 ${mm(2.9)}px Barlow, Arial, sans-serif`; x.fillText(`${i + 1}.`, mm(L), mm(y)); x.font = `${mm(2.9)}px Barlow, Arial, sans-serif`;
    ls.forEach((t, k) => x.fillText(t, mm(L + 6), mm(y + k * 4.1)));
    y += ls.length * 4.1 + 2.2;
  });
  y += 3; x.fillStyle = '#444';
  for (const t of wrapText(x, 'Dica: use compasso de ponta seca (ou compasso de vara, com uma ripa e dois pregos, para os raios grandes). Mantenha a ponta seca sempre no mesmo furo: marque os centros com um furinho de sovela. As pontas onde dois arcos se cortam (cúspides) ficam vivas: não arredonde.', mm(Wt))) { x.fillText(t, mm(L), mm(y)); y += 4; }
  return page;
}
// moldura de uma folha A4 com o pedaço do desenho
function sheetPage(p, g, r, cc, i, img) {
  const page = document.createElement('canvas'), pw = Math.round(g.pw * PXMM), ph = Math.round(g.ph * PXMM), rows = 'ABCDEFGH', name = (a, b) => `${rows[a]}${b + 1}`;
  page.width = pw; page.height = ph;
  const x = page.getContext('2d'), mm = v => v * PXMM;
  x.fillStyle = '#fff'; x.fillRect(0, 0, pw, ph);
  x.drawImage(img, mm(PAGE.ml), mm(PAGE.mt));
  x.strokeStyle = '#999'; x.lineWidth = 1; x.strokeRect(mm(PAGE.ml), mm(PAGE.mt), mm(g.cw), mm(g.ch));
  // faixas de sobreposição (direita e embaixo) e cruzes nos cantos
  x.setLineDash([mm(2), mm(1.5)]); x.strokeStyle = '#e07b1f'; x.lineWidth = 2;
  if (cc < g.nx - 1) { const xx = mm(PAGE.ml + g.cw - OV); x.beginPath(); x.moveTo(xx, mm(PAGE.mt)); x.lineTo(xx, mm(PAGE.mt + g.ch)); x.stroke(); }
  if (r < g.ny - 1) { const yy = mm(PAGE.mt + g.ch - OV); x.beginPath(); x.moveTo(mm(PAGE.ml), yy); x.lineTo(mm(PAGE.ml + g.cw), yy); x.stroke(); }
  x.setLineDash([]); x.strokeStyle = '#000'; x.lineWidth = 2;
  for (const [cx, cy] of [[PAGE.ml, PAGE.mt], [PAGE.ml + g.cw, PAGE.mt], [PAGE.ml, PAGE.mt + g.ch], [PAGE.ml + g.cw, PAGE.mt + g.ch]]) { x.beginPath(); x.moveTo(mm(cx - 4), mm(cy)); x.lineTo(mm(cx + 4), mm(cy)); x.moveTo(mm(cx), mm(cy - 4)); x.lineTo(mm(cx), mm(cy + 4)); x.stroke(); }
  x.fillStyle = '#111'; x.font = `700 ${mm(3.6)}px Barlow, Arial, sans-serif`; x.textBaseline = 'alphabetic';
  x.fillText(`Altar gótico · ${nn(p.n)} ${p.name} · Folha ${name(r, cc)} (${i + 1} de ${g.n})`, mm(PAGE.ml), mm(7.5));
  x.font = `${mm(2.8)}px Barlow, Arial, sans-serif`; x.fillStyle = '#444';
  x.fillText(`Imprimir em A4 a 100% (tamanho real). ${cc < g.nx - 1 ? 'À direita: sobrepor ' + name(r, cc + 1) + '. ' : ''}${r < g.ny - 1 ? 'Embaixo: sobrepor ' + name(r + 1, cc) + '.' : ''}`, mm(PAGE.ml), mm(11.6));
  // régua de 10 cm
  const ry = ph - mm(12);
  x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(mm(PAGE.ml), ry); x.lineTo(mm(PAGE.ml + 100), ry); x.stroke();
  for (let k = 0; k <= 10; k++) { x.beginPath(); x.moveTo(mm(PAGE.ml + k * 10), ry); x.lineTo(mm(PAGE.ml + k * 10), ry - mm(k % 5 ? 2 : 3.5)); x.stroke(); }
  x.fillStyle = '#111'; x.font = `600 ${mm(2.8)}px Barlow, Arial, sans-serif`;
  x.fillText('10 cm: confira com uma régua', mm(PAGE.ml + 104), ry);
  // legenda: tons das profundidades e cor da construção
  let lx = PAGE.ml; const ly = g.ph - 6.5;
  x.font = `${mm(2.6)}px Barlow, Arial, sans-serif`;
  for (const t of Gothic.legend(p.D)) {
    x.fillStyle = `rgb(${t.g},${t.g},${t.g})`; x.fillRect(mm(lx), mm(ly - 2.6), mm(4), mm(3)); x.strokeStyle = '#666'; x.lineWidth = 1; x.strokeRect(mm(lx), mm(ly - 2.6), mm(4), mm(3));
    const lab = t.d ? `${G1(t.d)} mm` : 'face'; x.fillStyle = '#333'; x.fillText(lab, mm(lx + 5), mm(ly)); lx += 6 + x.measureText(lab).width / PXMM + 3;
  }
  x.fillStyle = '#d0202a'; x.fillText('Vermelho: centros (ponta seca), eixos e círculos guia · raios na folha de traçado', mm(lx + 1), mm(ly));
  return page;
}
async function openMolds(n) {
  const p = P.parts.find(x => x.n === n), D = p.D, c = CARVE[n], tok = ++lbxToken;
  const g = sheetGrid(D.w, D.h);
  const b = openLbx(`${nn(n)} · ${p.name}: moldes em tamanho real`);
  const rows = 'ABCDEFGH', name = (r, cc) => `${rows[r]}${cc + 1}`;
  // mapa das folhas sobre o desenho
  const s = 380 / Math.max(D.w, D.h), mw = D.w * s, mh = D.h * s;
  let map = `<svg viewBox="-4 -4 ${mw + 8} ${mh + 8}" style="width:min(100%,${Math.round(mw + 8)}px);background:#fff;border-radius:8px" role="img" aria-label="Como as folhas se juntam">${c ? `<image href="${c.lines}" x="0" y="0" width="${mw}" height="${mh}" preserveAspectRatio="none"/>` : ''}`;
  for (let r = 0; r < g.ny; r++) for (let cc = 0; cc < g.nx; cc++) {
    const x = cc * (g.cw - OV) * s, y = r * (g.ch - OV) * s;
    map += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(g.cw * s).toFixed(1)}" height="${(g.ch * s).toFixed(1)}" fill="#e07b1f14" stroke="#e07b1f" stroke-width="1.2"/><text x="${(x + 6).toFixed(1)}" y="${(y + 16).toFixed(1)}" font-size="13" font-weight="700" fill="#e07b1f">${name(r, cc)}</text>`;
  }
  map += '</svg>';
  b.innerHTML = `<div class="hmap"><div>${map}</div><div>
    <p><b>${g.n} ${g.n > 1 ? 'folhas' : 'folha'} A4 ${g.land ? 'deitadas' : 'em pé'} + 1 folha de traçado</b> · desenho de ${G1(D.w)} × ${G1(D.h)} mm</p>
    <ol class="how"><li>Salve cada folha: botão direito na imagem → “Salvar imagem”. Cada imagem já é uma folha A4 inteira.</li>
      <li>Imprima o arquivo salvo pelo visualizador de imagens do computador, em A4, com <b>tamanho real / 100%</b> e sem “ajustar à página”. No Word: margens 0 e largura da imagem ${g.land ? '29,7' : '21,0'} cm.</li>
      <li>Meça a régua de 10 cm no pé da folha. Se não der 10 cm, ajuste a escala e imprima de novo.</li>
      <li>Para juntar: na folha da direita (ou de baixo), recorte a margem branca da esquerda (ou de cima) rente ao quadro do desenho e cole sobre a folha anterior, com a borda em cima da linha tracejada laranja.</li>
      <li>Cole o molde na madeira com cola spray, ou passe para a madeira com papel carbono. Melhor ainda: use o molde só para conferir e risque direto na madeira com o compasso, pelos centros e raios da folha de traçado.</li></ol>
    <p class="small">Traço preto = parede do entalhe (onde muda a profundidade), desenhado com os próprios arcos. Tons: branco = face, cinza mais escuro = mais fundo (${levelTxt(D)}). Vermelho = construção: cada cruz é um centro de compasso com a sua letra, e os tracejados são eixos e círculos guia.</p></div></div>
    <div class="tiles" id="tiles">${Array.from({ length: g.n + 1 }, (_, i) => `<div class="tile" data-t="${i}"><b>${i < g.n ? 'Folha ' + name((i / g.nx) | 0, i % g.nx) : 'Folha de traçado'}</b><span class="small">gerando…</span></div>`).join('')}</div>`;
  for (let i = 0; i <= g.n; i++) {
    await new Promise(r => setTimeout(r, 0));
    if (tok !== lbxToken) return;
    let page, label;
    if (i < g.n) {
      const r = (i / g.nx) | 0, cc = i % g.nx, x0 = cc * (g.cw - OV), y0 = r * (g.ch - OV);
      page = sheetPage(p, g, r, cc, i, Gothic.moldTile(D, [x0, x0 + g.cw, y0, y0 + g.ch], PXMM)); label = 'Folha ' + name(r, cc);
    } else { page = tracePage(p); label = 'Folha de traçado'; }
    const blob = await pngDPI(page, DPI);
    if (tok !== lbxToken) return;
    const url = keepURL(blob);
    const el = document.querySelector(`#tiles [data-t="${i}"]`); if (!el) return;
    el.innerHTML = `<b>${label}</b><img src="${url}" alt="${label} do molde"><button data-copy="${i}">Copiar folha</button>`;
    el.querySelector('button').onclick = () => copyImage(blob);
  }
}

/* ---------- plano de corte ---------- */
const DEFCFG = {
  SF18: { L: 2500, W: 1600, kerf: 4, trim: 10, grain: true },
  SF25: { L: 2500, W: 1600, kerf: 4, trim: 10, grain: true },
  C6: { L: 2200, W: 1600, kerf: 4, trim: 10, grain: false },
  CE45: { L: 3000, W: 250, kerf: 4, trim: 5, grain: true },
  CE22: { L: 3000, W: 250, kerf: 4, trim: 5, grain: true }
};
const sheetCfg = Object.assign({}, DEFCFG, store.get(K + 'chapas-v1', {}));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function cutList() {
  const out = Object.fromEntries(CUTM.map(m => [m, []]));
  for (const p of P.parts) {
    if (p.hw) continue;
    p.cuts.forEach((c, ci) => {
      const nm = p.cuts.length > 1 && c.label && !/^(com|aparelhar|para)\b/i.test(c.label) ? cap(c.label.split('(')[0].trim()) : p.name;
      for (let k = 0; k < c.qty; k++) out[p.mat].push({ n: p.n, L: c.L, W: c.W, key: `${p.n}-${ci}-${k}`, done: !!cutState[`${p.n}-${ci}-${k}`], lab: `${nn(p.n)} ${nm} ${k + 1}/${c.qty}`, lab2: `${nn(p.n)} ${nm}`, lab3: `${nn(p.n)} · ${k + 1}/${c.qty}` });
    });
  }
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
  return { sheets, bad, use: sheets.length ? area / (sheets.length * cfg.L * cfg.W) : 0 };
}
const FILL = { SF18: ['#dcae7c', '#8a5a2f'], SF25: ['#cf9c6a', '#7a4c26'], C6: ['#e9c592', '#9c7442'], CE45: ['#e6a28e', '#8f3f30'], CE22: ['#efbcab', '#9a4e3e'] };
function drawSheet(s, cfg, idx, mat) {
  // tábua: altura desenhada 2,5× maior para dar para ler as réguas finas
  const tb = isBoard(mat), sy = tb ? 2.5 : 1, Wd = 1000, sc = Wd / cfg.L, H = cfg.W * sc * sy, [fill, edge] = FILL[mat];
  const fs = tb ? 15 : 19, RH = 34;
  let area = 0;
  const r = s.rects.map(({ x, y, it, rot }, i) => {
    area += it.L * it.W;
    const pw = (rot ? it.W : it.L) * sc, ph = (rot ? it.L : it.W) * sc * sy, px = (cfg.trim + x) * sc, py = (cfg.trim + y) * sc * sy;
    const id = `cl${mat}${idx}_${i}`;
    const two = ph > fs * 2.5 && pw > 70, one = ph > fs * 1.25 && pw > 46;
    let t = '';
    const fit = s => s.length * fs * 0.5 < pw - 10;
    const lab = [it.lab, it.lab2, it.lab3, String(it.n)].find(fit) || String(it.n);
    if (one) t = `<g clip-path="url(#${id})"><text x="${(px + 6).toFixed(1)}" y="${(py + fs + 3).toFixed(1)}" font-size="${fs}" font-weight="700">${esc(lab)}</text>` +
      (two ? `<text x="${(px + 6).toFixed(1)}" y="${(py + fs * 2.15 + 4).toFixed(1)}" font-size="${fs * 0.9}">${it.L} × ${it.W}</text>` : '') + '</g>';
    else if (pw > 16 && ph > 11) t = `<text x="${(px + pw / 2).toFixed(1)}" y="${(py + ph / 2 + 4).toFixed(1)}" font-size="${Math.min(fs, ph - 2)}" text-anchor="middle" font-weight="700">${it.n}</text>`;
    return `<clipPath id="${id}"><rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}"/></clipPath>` +
      `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="${it.done ? 'url(#cutp)' : fill}" stroke="${edge}" stroke-width="1.5"/>${t}`;
  }).join('');
  const tick = tb ? 500 : 200;
  let ruler = `<path d="M0,${H + 8} H${Wd}" stroke="#6b6253" stroke-width="1"/>`;
  for (let m = 0; m <= cfg.L; m += tick) ruler += `<path d="M${(m * sc).toFixed(1)},${H + 4} V${H + 12}" stroke="#6b6253"/>`;
  const lbl = [0, Math.round(cfg.L / 2), cfg.L];
  ruler += lbl.map((m, j) => `<text x="${(m * sc).toFixed(1)}" y="${H + RH - 4}" font-size="${tb ? 14 : 20}" fill="#6b6253" text-anchor="${['start', 'middle', 'end'][j]}">${m.toLocaleString('pt-BR')}${j === 2 ? ' mm' : ''}</text>`).join('');
  return `<div class="sheet"><div class="cap"><span><b>${tb ? 'Tábua' : 'Chapa'} ${idx + 1}</b> · ${s.rects.length} ${s.rects.length > 1 ? 'cortes' : 'corte'}</span><span>${tb ? 'altura desenhada 2,5× · ' : ''}${Math.round(area / (cfg.L * cfg.W) * 100)}% aproveitada</span></div>
    <svg viewBox="-2 -2 ${Wd + 4} ${H + RH + 4}" role="img" aria-label="Distribuição das peças na ${tb ? 'tábua' : 'chapa'} ${idx + 1}" fill="#2b2118" font-family="Barlow, sans-serif">
    <defs><pattern id="cutp" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#d8d2c4"/><path d="M0,0 L0,10" stroke="#8d8576" stroke-width="2.5"/></pattern></defs>
    <rect x="0" y="0" width="${Wd}" height="${H}" fill="#f4ecd9" stroke="#6b6253" stroke-width="1.5"/>${r}${ruler}</svg></div>`;
}
let lastPack = {};
// cedro: volume bruto comprado (tábuas inteiras na espessura bruta) e metros lineares
const cedro = m => { const n = lastPack[m] ? lastPack[m].sheets.length : 0, c = sheetCfg[m]; return { n, ml: n * c.L / 1000, m3: n * c.L * c.W * P.MAT[m].raw * 1e-9 }; };
function renderCuts() {
  const cl = cutList();
  let html = '';
  for (const mat of CUTM) {
    const cfg = sheetCfg[mat], res = pack(cl[mat], cfg), tb = isBoard(mat);
    lastPack[mat] = res;
    if (!cl[mat].length) continue;
    const n = res.sheets.length, word = tb ? (n > 1 ? 'tábuas' : 'tábua') : (n > 1 ? 'chapas' : 'chapa');
    html += `<h3 style="margin-top:30px">${esc(P.MAT[mat].name)}: ${n} ${word} <span class="small">· aproveitamento ${Math.round(res.use * 100)}%${tb ? ` · ${num(cedro(mat).m3, 3)} m³ em bruto (${P.MAT[mat].raw} mm)` : ''}</span></h3>
      <div class="matrow" data-m="${mat}">
        <label>${tb ? 'Comprimento da tábua' : 'Comprimento da chapa'} (mm)<input type="number" id="cfg-${mat}-L" value="${cfg.L}" min="300" step="10"></label>
        <label>Largura (mm)<input type="number" id="cfg-${mat}-W" value="${cfg.W}" min="50" step="10"></label>
        <label>Espessura da serra (mm)<input type="number" id="cfg-${mat}-kerf" value="${cfg.kerf}" min="0" step="0.5"></label>
        <label>Refilo por lado (mm)<input type="number" id="cfg-${mat}-trim" value="${cfg.trim}" min="0" step="1"></label>
        ${tb ? '' : `<label class="row" style="color:var(--ink)"><input type="checkbox" id="cfg-${mat}-grain" ${cfg.grain ? 'checked' : ''} style="width:24px;min-height:24px"> Respeitar o veio</label>`}
      </div>
      ${!tb && n === 1 && res.use < 0.5 ? `<p class="small">Sobra mais da metade da chapa: pergunte na madeireira se vendem meia chapa ou se cortam a peça para você.</p>` : ''}
      ${res.bad.length ? `<p style="color:var(--acc)">Não cabem neste tamanho: ${res.bad.map(b => `peça ${b.n} (${b.L} × ${b.W})`).join(', ')}.</p>` : ''}
      <div class="sheets${tb ? ' boards' : ''}">${res.sheets.map((s, i) => drawSheet(s, cfg, i, mat)).join('')}</div>`;
  }
  $('layouts').innerHTML = html;
  const c45 = cedro('CE45'), c22 = cedro('CE22');
  const st = [
    [lastPack.SF18.sheets.length + lastPack.SF25.sheets.length, `chapas de sarrafeado (${lastPack.SF18.sheets.length} de 18 + ${lastPack.SF25.sheets.length} de 25 mm)`],
    [lastPack.C6.sheets.length, 'chapa de compensado 6 mm'],
    [c45.n + c22.n, `tábuas de cedro (${c45.n} de 5 cm + ${c22.n} de 2,5 cm)`],
    [`${num(c45.m3 + c22.m3, 2)} m³`, `de cedro bruto (${num(c45.ml + c22.ml, 1)} m lineares)`],
    [`≈ ${Math.round(Wt)} kg`, 'de madeira no altar pronto']
  ];
  $('stats').innerHTML = st.map(s => `<div><b>${s[0]}</b><span>${esc(s[1])}</span></div>`).join('');
}
$('layouts').addEventListener('change', e => {
  const m = e.target.id.match(/^cfg-(\w+)-(\w+)$/); if (!m) return;
  const [, mat, k] = m; const mn = +e.target.min || 0; sheetCfg[mat] = Object.assign({}, sheetCfg[mat], { [k]: k === 'grain' ? e.target.checked : Math.max(mn, +e.target.value || DEFCFG[mat][k]) });
  store.set(K + 'chapas-v1', sheetCfg); renderCuts(); renderBudget();
});
$('copyCuts').onclick = () => {
  let t = 'LISTA DE CORTES — Altar gótico 1909 × 1716 × 896 mm (tampo a 1100)\n';
  for (const mat of CUTM) {
    const ps = P.parts.filter(p => p.mat === mat); if (!ps.length) continue;
    const tb = isBoard(mat);
    t += `\n${P.MAT[mat].name.toUpperCase()} (${lastPack[mat].sheets.length} ${tb ? 'tábuas ' : 'chapas '}${sheetCfg[mat].L} × ${sheetCfg[mat].W})\n`;
    for (const p of ps) for (const c of p.cuts) t += `${nn(p.n)}  ${c.qty}× ${c.L} × ${c.W} × ${cutT(p)}  ${p.name}${c.label ? ' (' + c.label + ')' : ''}${planed(p) ? ' → aparelhar para ' + p.T : ''}\n`;
  }
  copy(t, 'Lista de cortes copiada');
};
$('copyCsv').onclick = () => {
  let t = 'Peça;Nome;Qtd;Comprimento (mm);Largura (mm);Espessura de corte (mm);Espessura final (mm);Material;Observação\n';
  for (const p of P.parts) {
    if (p.hw) continue;
    for (const c of p.cuts) t += [nn(p.n), p.name, c.qty, c.L, c.W, cutT(p), p.T, P.MAT[p.mat].name, c.label || ''].map(v => /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';') + '\n';
  }
  copy(t, 'Planilha copiada: cole no Excel ou no Google Planilhas');
};

/* ---------- ferragens ---------- */
$('htable').innerHTML = '<thead><tr><th>Item</th><th class="num">Qtd</th><th>Onde usa</th></tr></thead><tbody>' +
  P.hardware.map(h => `<tr><td><b>${esc(h.name)}</b></td><td class="num">${h.qty} ${esc(h.unit)}</td><td class="small">${esc(h.where)}</td></tr>`).join('') + '</tbody>';

/* ---------- orçamento ---------- */
const plural = (u, n) => n > 1 ? ({ chapa: 'chapas', 'tábua': 'tábuas', par: 'pares', folha: 'folhas' }[u] || u) : u;
const offersOf = id => (PR.items.find(i => i.id === id) || { offers: [] }).offers.filter(o => o.price > 0);
const carveH = carved.reduce((s, p) => s + p.carve.h * p.qty, 0);
const LABOR = [
  ['lCorte', 'Corte e preparação', 16], ['lCola', 'Réguas coladas e aparelho do cedro', 10], ['lEnt', 'Entalhe à mão', carveH],
  ['lTupia', 'Molduras, cornijas e tupia', 18], ['lQuadro', 'Quadro do frontal (espigas e canais)', 14], ['lMont', 'Montagem dos módulos', 24],
  ['lSac', 'Sacrário: portas, dobradiças e fechadura', 10], ['lAcab', 'Lixa e acabamento', 26], ['lInst', 'Montagem no local', 8]
];
$('labor').innerHTML = `<label>Valor da sua hora (R$)<input type="number" id="hora" value="45" min="0" step="1"></label>` +
  LABOR.map(([id, n, h]) => `<label>${esc(n)} (h)<input type="number" id="${id}" value="${h}" min="0" step="0.5"></label>`).join('');
const isM3 = o => /m³|m3/i.test(o.priceUnit || '');
function matLines() {
  const L = [];
  for (const m of CUTM) {
    const n = lastPack[m] ? lastPack[m].sheets.length : 0; if (!n) continue;
    const M = P.MAT[m];
    if (isBoard(m)) { const c = cedro(m); L.push({ id: M.price, name: `Cedro rosa bruto ${M.raw === 50 ? '5' : '2,5'} cm (aparelhar em ${M.T} mm)`, qty: n, unit: 'tábua', m3: c.m3, ml: c.ml, from: 'plano de corte', dim: `${sheetCfg[m].L} × ${sheetCfg[m].W} mm` }); }
    else L.push({ id: M.price, name: M.name, qty: n, unit: 'chapa', from: 'plano de corte', dim: `${sheetCfg[m].L} × ${sheetCfg[m].W} mm` });
  }
  for (const h of P.hardware) L.push({ id: h.id, name: h.name, qty: h.qty, unit: h.unit });
  return L;
}
const chosen = store.get(K + 'loja-v1', {});
const myq = store.get(K + 'cotacao-v1', {});
function lineCost(l, o) {
  if (l.m3 != null && isM3(o)) return { n: l.m3, cost: l.m3 * o.price, m3: true };
  const pk = o.pack || 1; const n = Math.ceil(l.qty / pk); return { n, cost: n * o.price };
}
function bestOffer(l) { const os = offersOf(l.id); let b = null; for (const o of os) { const c = lineCost(l, o).cost; if (!b || c < b.c) b = { o, c }; } return b; }
function lineValue(l) {
  if (myq[l.id] > 0) return { cost: myq[l.id] * (l.m3 != null && myq[l.id] > 1000 ? l.m3 : l.qty), src: 'Minha cotação', o: null };
  const os = offersOf(l.id);
  let o = os.find(x => x.store === chosen[l.id]);
  if (!o) { const b = bestOffer(l); o = b && b.o; }
  if (!o) return { cost: 0, src: 'sem preço', o: null };
  return { cost: lineCost(l, o).cost, src: o.store, o };
}
const qtyTxt = l => l.m3 != null ? `${l.qty} ${plural(l.unit, l.qty)} · ${num(l.m3, 3)} m³` : `${l.qty} ${plural(l.unit, l.qty)}`;
function renderBudget() {
  if (!lastPack.SF18) renderCuts();
  const lines = matLines();
  $('matsrc').textContent = PR.date ? `Quantidades de chapas e tábuas saem do plano de corte. Preços pesquisados em ${PR.dateTxt || PR.date}; o menor preço já vem escolhido. “Minha cotação” é o preço por unidade da sua madeireira (para o cedro, por tábua ou, acima de R$ 1.000, por m³) e substitui o da loja.` : 'Preços ainda não carregados.';
  $('cedronote').textContent = 'Cedro rosa: compre com nota e DOF (documento de origem florestal), seco em estufa. O único preço online achado (OLX) é de madeira verde, recém-serrada, e por isso barato: seca custa bem mais. Ponha o preço da sua madeireira em “Minha cotação”. Madeira úmida empena e racha o entalhe.';
  $('mtable').innerHTML = '<thead><tr><th>Item</th><th class="num">Qtd</th><th>Loja</th><th>Minha cotação (R$/un)</th><th class="num">Total</th></tr></thead><tbody>' + lines.map(l => {
    const os = offersOf(l.id), v = lineValue(l);
    return `<tr><td>${esc(l.name)}${l.from ? ' <span class="tag">do plano</span>' : ''}${l.dim ? `<br><span class="small">${esc(l.dim)}</span>` : ''}</td><td class="num">${esc(qtyTxt(l))}</td>
      <td><select data-l="${esc(l.id)}" aria-label="Loja para ${esc(l.name)}">${os.length ? os.map(o => `<option ${v.o === o ? 'selected' : ''}>${esc(o.store)}</option>`).join('') : '<option>sem oferta</option>'}</select></td>
      <td><input type="number" min="0" step="0.01" id="q-${esc(l.id)}" data-q="${esc(l.id)}" value="${myq[l.id] || ''}" placeholder="—" aria-label="Minha cotação para ${esc(l.name)}"></td>
      <td class="num">${brl(v.cost)}</td></tr>`;
  }).join('') + '</tbody>';
  const material = lines.reduce((s, l) => s + lineValue(l).cost, 0);
  const hora = +$('hora').value || 0;
  const horas = LABOR.reduce((s, [id]) => s + (+$(id).value || 0), 0);
  const mo = horas * hora;
  const cnc = +$('cnc').value || 0, cono = +$('conopeu').value || 0;
  const frete = +$('frete').value || 0, desg = mo * (+$('desg').value || 0) / 100;
  const custo = material + mo + frete + desg + cnc + cono;
  const lucro = custo * (+$('lucro').value || 0) / 100;
  const impP = (+$('imp').value || 0) / 100;
  const preco = (custo + lucro) / (1 - Math.min(impP, 0.9));
  const imp = preco * impP;
  const vista = preco * (1 - (+$('desc').value || 0) / 100);
  const n = Math.max(1, Math.round(+$('parc').value || 1)), j = (+$('juros').value || 0) / 100;
  const parcela = j > 0 ? preco * j / (1 - Math.pow(1 + j, -n)) : preco / n;
  const parts = [['Material', material], ['Mão de obra', mo], ['CNC e cortina', cnc + cono], ['Frete', frete], ['Desgaste', desg], ['Lucro', lucro], ['Impostos', imp]];
  const mx = Math.max(...parts.map(p => p[1]), 1);
  $('total').innerHTML = `<small>Preço para o cliente</small><div class="price">${brl(preco)}</div>
    <p style="margin:6px 0 0">À vista: <b>${brl(vista)}</b> · ou ${n}× de <b>${brl(parcela)}</b>${j > 0 ? ` (total ${brl(parcela * n)})` : ' sem juros'}</p>
    <small style="margin-top:6px">${num(horas, 1)} h de trabalho (${num(+$('lEnt').value || 0, 0)} h de entalhe) · custo total ${brl(custo)}</small>
    <div class="bars">${parts.map(p => `<div><span>${p[0]}</span><i style="width:${(p[1] / mx * 100).toFixed(1)}%"></i><span>${brl(p[1])}</span></div>`).join('')}</div>`;
  budget = { lines, material, mo, preco, vista, n, parcela, j, horas };
  renderCompare(lines);
  saveInputs();
}
let budget = {};
$('mtable').addEventListener('change', e => {
  if (e.target.dataset.l) { chosen[e.target.dataset.l] = e.target.value; store.set(K + 'loja-v1', chosen); }
  if (e.target.dataset.q) { const v = +e.target.value; if (v > 0) myq[e.target.dataset.q] = v; else delete myq[e.target.dataset.q]; store.set(K + 'cotacao-v1', myq); }
  renderBudget();
});
document.querySelector('#orcamento').addEventListener('input', e => { if (e.target.closest('#mtable')) return; clearTimeout(renderBudget.h); renderBudget.h = setTimeout(renderBudget, 120); });
const INKEY = K + 'orc-v1';
function saveInputs() { const o = {}; document.querySelectorAll('#orcamento .fields input').forEach(i => (o[i.id] = i.value)); store.set(INKEY, o); }
(() => { const o = store.get(INKEY, {}); for (const [k, v] of Object.entries(o)) { const el = $(k); if (el) el.value = v; } })();

function renderCompare(lines) {
  const stores = [...new Set(lines.flatMap(l => offersOf(l.id).map(o => o.store)))];
  if (!stores.length) { $('ctable').innerHTML = ''; $('cmpsrc').textContent = 'Sem preços pesquisados.'; return; }
  $('cmpsrc').innerHTML = `Preços pesquisados em ${esc(PR.dateTxt || PR.date)}, sem frete. Cada célula já considera o tamanho da embalagem (ex.: pacote com 50) e, no cedro vendido por m³, o volume bruto do plano de corte. Clique no preço para abrir o produto. Preços mudam todo dia: confira antes de comprar.` +
    (PR.notes && PR.notes.length ? `<ul class="small" style="margin:6px 0 0;padding-left:18px">${PR.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
  const tot = Object.fromEntries(stores.map(s => [s, { v: 0, n: 0 }]));
  let comb = 0;
  const rows = lines.map(l => {
    const b = bestOffer(l);
    if (b) comb += b.c;
    const cells = stores.map(s => {
      const os = offersOf(l.id).filter(o => o.store === s);
      if (!os.length) return '<td class="num small">—</td>';
      const o = os.reduce((a, x) => (lineCost(l, x).cost < lineCost(l, a).cost ? x : a));
      const c = lineCost(l, o).cost; tot[s].v += c; tot[s].n++;
      const isBest = b && b.o === o;
      return `<td class="num${isBest ? ' best' : ''}"><a href="${esc(o.url)}" target="_blank" rel="noopener" title="${esc(o.product)}${o.pack > 1 ? ' — embalagem com ' + o.pack : ''}">${brl(c)}</a></td>`;
    }).join('');
    return `<tr><td>${esc(l.name)} <span class="small">(${esc(qtyTxt(l))})</span></td>${cells}</tr>`;
  });
  $('ctable').innerHTML = `<thead><tr><th>Item</th>${stores.map(s => `<th class="num">${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}
    <tr><td><b>Total na loja</b></td>${stores.map(s => `<td class="num"><b>${brl(tot[s].v)}</b><br><span class="small">${tot[s].n} de ${lines.length} itens</span></td>`).join('')}</tr></tbody>`;
  const full = stores.filter(s => tot[s].n === lines.length).sort((a, b) => tot[a].v - tot[b].v);
  const most = stores.slice().sort((a, b) => tot[b].n - tot[a].n || tot[a].v - tot[b].v)[0];
  const missing = lines.filter(l => !offersOf(l.id).length).map(l => l.name);
  $('cmptotals').innerHTML = `<div class="check"><b>Combinação mais barata</b><span class="big">${brl(comb)}</span><p>Comprando cada item onde está mais barato (marcado em verde na tabela). Some o frete de cada loja.</p></div>` +
    (full.length ? `<div class="check"><b>Tudo numa loja só</b><span class="big">${brl(tot[full[0]].v)}</span><p>${esc(full[0])} tem todos os itens.</p></div>` :
      `<div class="check warn"><b>Nenhuma loja tem tudo</b><p>A que mais tem é ${esc(most)} (${tot[most].n} de ${lines.length} itens, ${brl(tot[most].v)}). Sarrafeado e cedro costumam sair mais em conta na madeireira local: use “Minha cotação”.</p></div>`) +
    (missing.length ? `<div class="check warn"><b>Sem preço online</b><p>${esc(missing.join(', '))}. Cote na madeireira ou na loja de ferragens e use “Minha cotação”.</p></div>` : '');
}
$('copyWpp').onclick = () => {
  renderBudget();
  const b = budget, nome = $('cliente').value.trim();
  const t = `Olá${nome ? ', ' + nome : ''}! Segue o orçamento do altar sob medida:

*Altar gótico com sacrário*
• Medidas: 191 × 172 × 90 cm (largura × altura × profundidade), mesa a 110 cm
• Frontal com 3 almofadas entalhadas à mão em cedro rosa maciço (arcos ogivais e quadrifólio com cruz)
• Retábulo com arcadas e frisos entalhados, sacrário com portas entalhadas e fechadura com chave
• Estrutura em sarrafeado de currupixá, molduras e cornijas em cedro rosa
• Acabamento com seladora e verniz fosco · montagem no local

*Valor à vista:* ${brl(b.vista)}
*Parcelado:* ${b.n}× de ${brl(b.parcela)}${b.j > 0 ? '' : ' sem juros'} (total ${brl(b.parcela * b.n)})

Prazo de entrega: ${$('prazo').value} dias úteis após a confirmação.
Orçamento válido por 15 dias.`;
  copy(t, 'Orçamento copiado. É só colar no WhatsApp.');
};
$('copyShop').onclick = () => {
  renderBudget();
  let t = `LISTA DE COMPRAS — Altar gótico (${PR.dateTxt || ''})\n\n`;
  for (const l of budget.lines) {
    const v = lineValue(l);
    t += `• ${l.name} — ${qtyTxt(l)}${l.dim ? ' (' + l.dim + ')' : ''}`;
    if (v.o) { const c = lineCost(l, v.o); t += c.m3 ? ` — ${v.o.store}: ${num(l.m3, 3)} m³ × ${brl(v.o.price)} = ${brl(c.cost)}\n  ${v.o.url}\n` : ` — ${v.o.store}: ${c.n}× ${brl(v.o.price)}${(v.o.pack || 1) > 1 ? ' (emb. ' + v.o.pack + ')' : ''} = ${brl(c.cost)}\n  ${v.o.url}\n`; }
    else if (v.src === 'Minha cotação') t += ` — minha cotação: ${brl(v.cost)}\n`;
    else t += ' — sem preço\n';
  }
  t += `\nTotal do material: ${brl(budget.material)}`;
  copy(t, 'Lista de compras copiada');
};

/* ---------- início ---------- */
renderCards();
makeCarveImages();
renderCuts();
route();
Viewer.init($('stage'), (got, total) => {
  if (got < 0) { $('loadmsg').textContent = 'Dividindo a malha em peças…'; $('loadbar').style.width = '100%'; $('loadsub').textContent = '757 mil vértices, 1,36 milhão de triângulos'; return; }
  $('loadbar').style.width = Math.min(100, got / total * 100).toFixed(1) + '%';
  $('loadsub').textContent = `${num(got / 1048576, 1)} de ${num(total / 1048576, 1)} MB`;
}).then(async () => {
  $('load').remove();
  // entalhes a compasso aplicados na face das peças do 3D, no tom da madeira do modelo
  try {
    const wood = [132, 84, 50];   // tom do cedro nas peças lisas do modelo
    for (const p of carved) {
      const D = p.D, sc = Math.min(2, 1400 / Math.max(D.w, D.h)), sh = Gothic.shaded(D, sc, wood, { normal: true, flat: true });
      const line = Gothic.moldTile(D, [0, D.w, 0, D.h], sc, { cons: false });
      for (const id of p.mesh) Viewer.decal(id, { w: D.w, h: D.h, at: D.at, tex: sh.canvas, normal: sh.normal, line });
      await new Promise(r => setTimeout(r, 0));
    }
    Viewer.redraw && Viewer.redraw();
  } catch (e) { console.error(e); }
  // desenho de cada peça tirado da malha (já com os entalhes a compasso), para as fichas
  const REP = { rodLat: 'M_rodR', lateral: 'M_sideR', montExt: 'M_stR', montCent: 'M_stCR', almLat: 'M_panR', cornLat: 'M_cornR', sacLat: 'S_sideR', sacMont: 'S_pilR', sacPorta: 'S_doorR' };
  const t = await Viewer.thumbs(P.parts.filter(p => p.mesh.length).map(p => ({ n: p.n, ids: [REP[p.id] || p.mesh[0]] })));
  Object.assign(THUMB, t);
  renderCards();
}).catch(err => { $('loadmsg').textContent = 'Não consegui abrir o modelo 3D.'; $('loadsub').textContent = String(err && err.message || err); console.error(err); });
}
