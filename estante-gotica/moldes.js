/* moldes em tamanho real: usado pela página principal e por moldes.html */
window.MOLDES = (() => {
  const P = window.PROJ, CV = window.CARVE || {};
  const A4 = { w: 190, h: 250, ov: 10 };   // área útil da folha A4 (mm) e sobreposição entre folhas
  const nn = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pages = d => { const cols = Math.ceil((d.moldeMm[0] - A4.ov) / (A4.w - A4.ov)), rows = Math.ceil((d.moldeMm[1] - A4.ov) / (A4.h - A4.ov)); return { cols: Math.max(1, cols), rows: Math.max(1, rows) }; };
  function rulerSVG() {
    let t = ''; for (let i = 0; i <= 100; i += 5) t += `<line x1="${i}" y1="0" x2="${i}" y2="${i % 10 ? 2.5 : 4}" stroke="#000" stroke-width="0.25"/>`;
    return `<svg class="mruler" viewBox="-1 -1 102 9" style="width:102mm;height:9mm"><line x1="0" y1="0" x2="100" y2="0" stroke="#000" stroke-width="0.35"/>${t}<text x="0" y="7.5" font-size="3">0</text><text x="100" y="7.5" font-size="3" text-anchor="end">10 cm — confira com a régua antes de cortar</text></svg>`;
  }
  const part = k => P.parts.find(x => x.n === P.carving[k].n);
  const lists = k => [[k, CV[k]], ...(CV[k].extra || []).map(x => [k, x])];
  const count = k => lists(k).reduce((s, [, d]) => { const g = pages(d); return s + g.cols * g.rows - (d.vazias || []).length; }, 0);
  const title = k => `${nn(part(k).n)} ${esc(P.carving[k].t)}`;
  // emenda: a mesma linha do desenho sai nas duas folhas, no meio da sobreposição, com cruzes; é ela que se junta
  // faixa que se perde na emenda, riscada fininho a 45°
  const hatch = (w, h, pos) => { let d = ''; for (let k = 2.5; k < w + h; k += 2.5) { const x0 = Math.max(0, k - h), x1 = Math.min(w, k); d += `M${x0} ${k - x0}L${x1} ${k - x1}`; } return `<svg class="mcut" viewBox="0 0 ${w} ${h}" style="${pos};width:${w}mm;height:${h}mm"><path d="${d}" fill="none" stroke="#999" stroke-width="0.15"/></svg>`; };
  function joins(r, c, rows, cols, idx, vz) { // vz = folhas sem desenho, que não saem
    const m = A4.ov / 2, H = [], V = [], ok = i => !vz.includes(i), num = i => i - vz.filter(v => v < i).length;
    if (r < rows - 1 && ok(idx + cols)) H.push([A4.h - m, 1, `corte a folha ${num(idx)} nesta linha`]);
    if (r > 0 && ok(idx - cols)) H.push([m, 0, `encoste aqui o corte da folha ${num(idx - cols)}`]);
    if (c < cols - 1 && ok(idx + 1)) V.push([A4.w - m, 1]);
    if (c > 0 && ok(idx - 1)) V.push([m, 0]);
    return H.map(([y, cut, t]) => `${hatch(A4.w, m, `left:0;top:${cut ? y : 0}mm`)}<i class="mln h" style="top:${y}mm"></i>${[8, 182].map(x => `<i class="mx" style="left:${x}mm;top:${y}mm"></i>`).join('')}<span class="mtx" style="${cut ? `bottom:${m + 1.2}mm` : `top:${m + 1.2}mm`}">${t}</span>`).join('')
      + V.map(([x, cut]) => `${hatch(m, A4.h, `top:0;left:${cut ? x : 0}mm`)}<i class="mln v" style="left:${x}mm"></i>${[8, 242].map(y => `<i class="mx" style="left:${x}mm;top:${y}mm"></i>`).join('')}`).join('');
  }
  function sheets(k) {
    const p = part(k), list = lists(k);
    let html = '';
    for (const [kk, dd] of list) {
      const { cols, rows } = pages(dd), vz = dd.vazias || [], tot = cols * rows - vz.length, num = i => i - vz.filter(v => v < i).length;
      for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
        const ox = cI * (A4.w - A4.ov), oy = r * (A4.h - A4.ov), idx = r * cols + cI + 1;
        if (vz.includes(idx)) continue;
        html += `<section class="msheet"><div class="mhead">${title(k)}${dd.t ? ' (' + esc(dd.t) + ')' : ''} · folha ${num(idx)} de ${tot} · linha ${r + 1}, coluna ${cI + 1}${cI < cols - 1 && !vz.includes(idx + 1) ? ' · junta à direita com a folha ' + num(idx + 1) : ''}${r < rows - 1 && !vz.includes(idx + cols) ? ' · junta embaixo com a folha ' + num(idx + cols) : ''}</div>
        <div class="mwin"><img src="img/${esc(dd.molde)}" alt="" style="width:${dd.moldeMm[0]}mm;height:${dd.moldeMm[1]}mm;left:${-ox}mm;top:${-oy}mm">
        ${joins(r, cI, rows, cols, idx, vz)}</div>
        ${rulerSVG()}</section>`;
      }
    }
    return html;
  }
  
  const total = () => Object.keys(P.carving).filter(k => CV[k] && CV[k].molde).reduce((s, k) => s + count(k), 0);
  return { A4, pages, sheets, title, count, total };
})();
