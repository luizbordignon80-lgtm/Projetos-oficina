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
  function sheets(k) {
    const p = part(k), list = [[k, CV[k]]]; if (CV[k + '_lado']) list.push([k + '_lado', CV[k + '_lado']]);
    let html = '';
    for (const [kk, dd] of list) {
      const { cols, rows } = pages(dd), tot = cols * rows;
      for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
        const ox = cI * (A4.w - A4.ov), oy = r * (A4.h - A4.ov), idx = r * cols + cI + 1;
        html += `<section class="msheet"><div class="mhead">${nn(p.n)} ${esc(p.name)}${kk.endsWith('_lado') ? ' (vista de lado)' : ''} · folha ${idx} de ${tot} · linha ${r + 1}, coluna ${cI + 1}${cI < cols - 1 ? ' · junta à direita com a folha ' + (idx + 1) : ''}${r < rows - 1 ? ' · junta embaixo com a folha ' + (idx + cols) : ''}</div>
        <div class="mwin"><img src="img/${esc(dd.molde)}" alt="" style="width:${dd.moldeMm[0]}mm;height:${dd.moldeMm[1]}mm;left:${-ox}mm;top:${-oy}mm">
        <i class="mx" style="left:0;top:0"></i><i class="mx" style="right:0;top:0"></i><i class="mx" style="left:0;bottom:0"></i><i class="mx" style="right:0;bottom:0"></i>
        ${cI > 0 ? `<i class="mov" style="left:0;top:0;bottom:0;width:${A4.ov}mm"></i>` : ''}${r > 0 ? `<i class="mov" style="left:0;right:0;top:0;height:${A4.ov}mm"></i>` : ''}</div>
        ${rulerSVG()}</section>`;
      }
    }
    return html;
  }
  const title = k => { const p = part(k); return `${nn(p.n)} ${esc(p.name)}`; };
  return { A4, pages, sheets, title };
})();
