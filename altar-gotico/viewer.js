/* Visualizador 3D do altar: carrega o GLB original, divide a própria malha em peças (recorte por planos),
   escala para as medidas reais e desenha a vista explodida com contorno, balões e cotas. */
window.Viewer = (() => {
  // ---------- 1. Escala: unidades do modelo -> milímetros ----------
  // Tampo a 1100 mm do chão. Largura e altura na proporção do modelo (K mm por unidade).
  // A mesa ganha EZ mm de profundidade só na faixa lisa das laterais, do tampo e do rodapé
  // (z entre ZB e ZF), para sobrar espaço do corporal na frente do sacrário. Entalhes não são esticados.
  const K = 952.4, Y0 = -0.9015, EZ = 220, ZB = -0.30, ZF = 0.23, ZC = 100;
  const upper = id => id[0] === 'S' || id[0] === 'W';
  // A almofada central foi alargada de EX mm para ficar quadrada (610 × 610) e receber o quadrifólio
  // a compasso: só a faixa central da mesa (|x| < XC) estica; o resto anda EX/2 para cada lado.
  const XC = 0.27, EX = 96;
  const mapX = (x, id) => upper(id) ? x * K : Math.abs(x) <= XC ? x * (K + EX / (2 * XC)) : x * K + Math.sign(x) * EX / 2;
  const dX = (x, id) => (upper(id) || Math.abs(x) > XC ? K : K + EX / (2 * XC));
  const mapY = y => (y - Y0) * K;
  const mapZ = (z, id) => {
    if (upper(id) || z <= ZB) return z * K - ZC;
    if (z >= ZF) return z * K + EZ - ZC;
    return z * K + EZ * (z - ZB) / (ZF - ZB) - ZC;
  };
  const dZ = (z, id) => (upper(id) || z <= ZB || z >= ZF ? K : K + EZ / (ZF - ZB));

  // ---------- 2. Regras de divisão (em unidades do modelo). A primeira regra que contém o pedaço ganha. ----------
  const I = 9, YT = 0.258;
  const rules = [];
  const add = (piece, x0, x1, y0, y1, z0, z1) => rules.push({ piece, b: [x0, x1, y0, y1, z0, z1] });
  const sideBox = (s, piece, a0, a1, y0, y1, z0, z1) => s > 0 ? add(piece, a0, a1, y0, y1, z0, z1) : add(piece, -a1, -a0, y0, y1, z0, z1);
  add('drop', -I, I, -I, -0.9005, -I, I);                    // face de baixo (tecido vermelho, defeito do modelo)
  // sacrário
  add('S_corn', -0.33, 0.33, 0.874, I, -I, I);
  add('S_corn', -0.30, 0.30, 0.79, I, -I, I);
  add('S_doorL', -0.30, 0, 0.292, 0.79, -0.035, I);
  add('S_doorR', 0, 0.30, 0.292, 0.79, -0.035, I);
  add('S_base', -0.30, 0.30, YT, 0.292, -I, I);
  add('S_conopeu', -0.165, 0.15, 0.292, 0.79, -0.2, -0.035);
  add('S_pilL', -0.30, -0.165, 0.292, 0.79, -0.10, I);
  add('S_pilR', 0.15, 0.30, 0.292, 0.79, -0.10, I);
  add('S_back', -0.30, 0.30, 0.292, 0.79, -I, -0.30);
  add('S_sideL', -0.30, -0.235, 0.292, 0.79, -I, I);
  add('S_sideR', 0.235, 0.30, 0.292, 0.79, -I, I);
  add('S_inner', -0.30, 0.30, 0.292, 0.79, -I, I);
  // alas do retábulo
  for (const s of [-1, 1]) {
    const p = s < 0 ? 'WL_' : 'WR_';
    sideBox(s, p + 'corn', 0.30, I, 0.79, I, -I, I);
    sideBox(s, p + 'pil', 0.835, I, YT, 0.79, -I, I);
    sideBox(s, p + 'back', 0.30, 0.835, YT, 0.79, -I, -0.30);
    sideBox(s, p + 'base', 0.30, 0.835, YT, 0.35, -I, I);
    sideBox(s, p + 'frz', 0.30, 0.835, 0.35, 0.49, -I, I);
    sideBox(s, p + 'mid', 0.30, 0.835, 0.49, 0.56, -I, I);
    sideBox(s, p + 'arc', 0.30, 0.835, 0.56, 0.79, -I, I);
  }
  // tampo e cornija
  add('M_tampo', -I, I, 0.2185, YT, -I, I);
  add('M_tampo', -0.80, 0.80, 0.126, YT, ZB, ZF);
  add('M_cornF', -I, I, 0.126, 0.2185, ZF, I);
  add('M_cornB', -I, I, 0.126, 0.2185, -I, ZB);
  add('M_cornL', -I, -0.80, 0.126, 0.2185, -I, I);
  add('M_cornR', 0.80, I, 0.126, 0.2185, -I, I);
  // frontal (quadro de cedro com 3 almofadas entalhadas)
  const FT = -0.768, FR = 0.126, PB = -0.60, PT = 0.04;
  add('M_stL', -I, -0.75, FT, FR, ZF, I);
  add('M_stR', 0.75, I, FT, FR, ZF, I);
  add('M_railT', -0.75, 0.75, PT, FR, ZF, I);
  add('M_railB', -0.75, 0.75, FT, PB, ZF, I);
  add('M_stCL', -0.37, -0.27, PB, PT, ZF, I);
  add('M_stCR', 0.27, 0.37, PB, PT, ZF, I);
  add('M_panL', -0.75, -0.37, PB, PT, ZF, I);
  add('M_panC', -0.27, 0.27, PB, PT, ZF, I);
  add('M_panR', 0.37, 0.75, PB, PT, ZF, I);
  // caixa da mesa
  add('M_back', -I, I, FT, FR, -I, ZB);
  add('M_sideL', -I, -0.80, FT, FR, -I, I);
  add('M_sideR', 0.80, I, FT, FR, -I, I);
  add('M_inner', -I, I, FT, FR, -I, I);
  // rodapé
  add('M_rodF', -I, I, -I, FT, ZF, I);
  add('M_rodB', -I, I, -I, FT, -I, ZB);
  add('M_rodL', -I, -0.80, -I, FT, -I, I);
  add('M_rodR', 0.80, I, -I, FT, -I, I);
  add('M_rodIn', -I, I, -I, FT, -I, I);

  // ---------- 3. Divisão da malha ----------
  function splitPoly(poly, ax, v, keepAbove) {
    // divide o polígono pelo plano coord[ax] = v; devolve [lado mantido, outro lado]
    const ins = [], out = [];
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      const da = keepAbove ? a[ax] - v : v - a[ax], db = keepAbove ? b[ax] - v : v - b[ax];
      if (da >= 0) ins.push(a); else out.push(a);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db), c = new Array(8);
        for (let k = 0; k < 8; k++) c[k] = a[k] + (b[k] - a[k]) * t;
        c[8] = -1; ins.push(c); out.push(c);
      }
    }
    return [ins.length >= 3 ? ins : null, out.length >= 3 ? out : null];
  }

  function splitMesh(geo) {
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, uv = geo.attributes.uv.array, idx = geo.index.array;
    const ids = [...new Set(rules.map(r => r.piece))].concat(['misc']);
    const pid = Object.fromEntries(ids.map((id, i) => [id, i]));
    const buckets = ids.map(() => ({ tri: [], poly: [] }));
    const R = rules.map(r => ({ p: pid[r.piece], b: r.b }));
    const vert = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1], i];
    const bbox = poly => { const b = [9, -9, 9, -9, 9, -9]; for (const v of poly) for (let k = 0; k < 3; k++) { if (v[k] < b[k * 2]) b[k * 2] = v[k]; if (v[k] > b[k * 2 + 1]) b[k * 2 + 1] = v[k]; } return b; };
    const nt = idx.length / 3;
    for (let t = 0; t < nt; t++) {
      const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
      // caminho rápido: triângulo inteiro dentro da primeira regra que o toca
      let x0 = pos[i0 * 3], x1 = x0, y0 = pos[i0 * 3 + 1], y1 = y0, z0 = pos[i0 * 3 + 2], z1 = z0;
      for (const i of [i1, i2]) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      let done = false, ri = 0;
      for (; ri < R.length; ri++) {
        const b = R[ri].b;
        if (x1 < b[0] || x0 > b[1] || y1 < b[2] || y0 > b[3] || z1 < b[4] || z0 > b[5]) continue;
        if (x0 >= b[0] && x1 <= b[1] && y0 >= b[2] && y1 <= b[3] && z0 >= b[4] && z1 <= b[5]) { buckets[R[ri].p].tri.push(t); done = true; }
        break;
      }
      if (done) continue;
      // caminho exato: recorta o triângulo pelos planos das caixas
      let rem = [[vert(i0), vert(i1), vert(i2)]];
      for (; ri < R.length && rem.length; ri++) {
        const b = R[ri].b, nrem = [];
        for (const poly of rem) {
          const pb = bbox(poly);
          if (pb[1] < b[0] || pb[0] > b[1] || pb[3] < b[2] || pb[2] > b[3] || pb[5] < b[4] || pb[4] > b[5]) { nrem.push(poly); continue; }
          let cur = poly;
          for (let ax = 0; ax < 3 && cur; ax++) {
            for (const above of [true, false]) {
              if (!cur) break;
              const v = above ? b[ax * 2] : b[ax * 2 + 1];
              if (Math.abs(v) >= I) continue;
              const [inn, out] = splitPoly(cur, ax, v, above);
              if (out) nrem.push(out);
              cur = inn;
            }
          }
          if (cur) buckets[R[ri].p].poly.push(cur);
        }
        rem = nrem;
      }
      for (const p of rem) buckets[pid.misc].poly.push(p);
    }
    // monta a geometria de cada peça já em milímetros
    const stamp = new Int32Array(pos.length / 3).fill(-1), remap = new Int32Array(pos.length / 3);
    const out = {};
    ids.forEach((id, k) => {
      const bk = buckets[k];
      if (!bk.tri.length && !bk.poly.length) return;
      const P = [], N = [], U = [], IX = [];
      const push = v => {
        P.push(mapX(v[0], id), mapY(v[1]), mapZ(v[2], id));
        let nx = v[3] * K / dX(v[0], id), ny = v[4], nz = v[5] * K / dZ(v[2], id); const l = Math.hypot(nx, ny, nz) || 1;
        N.push(nx / l, ny / l, nz / l); U.push(v[6], v[7]);
        return P.length / 3 - 1;
      };
      for (const t of bk.tri) for (let j = 0; j < 3; j++) {
        const i = idx[t * 3 + j];
        if (stamp[i] !== k) { stamp[i] = k; remap[i] = push(vert(i)); }
        IX.push(remap[i]);
      }
      for (const poly of bk.poly) {
        const vi = poly.map(v => (v[8] >= 0 ? (stamp[v[8]] === k ? remap[v[8]] : (stamp[v[8]] = k, remap[v[8]] = push(v))) : push(v)));
        for (let j = 1; j < vi.length - 1; j++) IX.push(vi[0], vi[j], vi[j + 1]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(IX, 1) : new THREE.Uint16BufferAttribute(IX, 1));
      g.computeBoundingBox(); g.computeBoundingSphere();
      out[id] = g;
    });
    return out;
  }

  // ---------- 4. Caminho de montagem (deslocamento na vista explodida, mm) ----------
  // Cada módulo sai pelo seu caminho: o rodapé desce, a caixa da mesa abre (frontal para a frente,
  // laterais para os lados, costas para trás), o tampo com a cornija sobe, e o retábulo sobe mais:
  // as alas abrem para os lados e o sacrário sobe no meio. Dentro de cada módulo, os entalhes saem
  // para a frente, as cornijas para cima e as pilastras para fora.
  const LAY = {
    by: 520, ra: 190,                                   // rodapé: desce; frente/trás/laterais abrem
    fz: 380, pz: 330, px: 70, ry1: 70, bk: 560, sx: 560, // frontal, almofadas, costas, laterais
    ty: 640, tu: 260, ca: 170,                          // tampo sobe; cornija abre
    ry: 1150, wx: 470, sy: 300,                         // retábulo sobe; alas abrem; sacrário sobe
    wc: 190, wp: 280, wb: 330, wf: 330, wm: 0,          // ala: cornija, pilastra, costas, frente
    sd: 330, sdx: 90, sc: 230, sb: 160, sp: 120, ss: 440, sbk: 360, sk: 150,
    pc: 90, sf: 1, cb: 300
  };
  const MOD = id => id[0] === 'S' ? 'sac' : id[0] === 'W' ? (id[1] === 'L' ? 'wL' : 'wR')
    : /^M_rod/.test(id) ? 'base' : /^M_(tampo|corn)/.test(id) ? 'top' : 'body';
  function groupVec(id) {
    const P = LAY, m = MOD(id);
    if (m === 'base') return [0, -P.by, 0];
    if (m === 'top') return [0, P.ty, 0];
    if (m === 'sac') return [0, P.ry + P.sy, 0];
    if (m === 'wL') return [-P.wx, P.ry, 0];
    if (m === 'wR') return [P.wx, P.ry, 0];
    return [0, 0, 0];
  }
  function partVec(id) {
    const P = LAY, k = id.replace(/^(M_|S_|W[LR]_)/, ''), m = MOD(id), s = (id[1] === 'L' || /L$/.test(k)) ? -1 : 1;
    if (m === 'base') return { rodF: [0, 0, P.ra], rodB: [0, 0, -P.ra], rodL: [-P.ra, 0, 0], rodR: [P.ra, 0, 0] }[k] || [0, 0, 0];
    if (m === 'top') return { tampo: [0, P.tu, 0], cornF: [0, 0, P.ca], cornB: [0, 0, -P.cb], cornL: [-P.ca, 0, 0], cornR: [P.ca, 0, 0] }[k] || [0, 0, 0];
    if (m === 'body') return {
      stL: [-(P.px + P.pc), 0, P.fz + P.pz * P.sf], stR: [P.px + P.pc, 0, P.fz + P.pz * P.sf], railT: [0, P.ry1, P.fz], railB: [0, -P.ry1, P.fz],
      stCL: [-P.pc / 2, 0, P.fz + P.pz * P.sf], stCR: [P.pc / 2, 0, P.fz + P.pz * P.sf], panL: [-P.pc, 0, P.fz + P.pz], panC: [0, 0, P.fz + P.pz], panR: [P.pc, 0, P.fz + P.pz],
      back: [0, 0, -P.bk], sideL: [-P.sx, 0, 0], sideR: [P.sx, 0, 0]
    }[k] || [0, 0, 0];
    if (m === 'sac') return {
      corn: [0, P.sc, 0], base: [0, -P.sb, 0], doorL: [-P.sdx, 0, P.sd], doorR: [P.sdx, 0, P.sd],
      pilL: [-P.sp, 0, P.sk], pilR: [P.sp, 0, P.sk], sideL: [-P.ss, 0, 0], sideR: [P.ss, 0, 0], back: [0, 0, -P.sbk], conopeu: [0, 0, 0]
    }[k] || [0, 0, 0];
    const w = id[1] === 'L' ? -1 : 1;
    return { corn: [0, P.wc, 0], pil: [w * P.wp, 0, 0], back: [0, 0, -P.wb], base: [0, 0, P.wf], frz: [0, 0, P.wf], mid: [0, 0, P.wf], arc: [0, 0, P.wf] }[k] || [0, 0, 0];
  }
  function explodeVec(id) { const g = groupVec(id), l = partVec(id); return [g[0] + l[0], g[1] + l[1], g[2] + l[2]]; }
  // deslocamento da peça dentro do seu módulo: é o eixo de montagem desenhado
  function localVec(id) { return new THREE.Vector3(...partVec(id)).multiplyScalar(0.72); }
  // ---------- 5. Cena ----------
  let renderer, scene, camera, controls, wrap, svg, rtColor, rtNormal, quad, quadScene, quadCam, normalMat, lineMat;
  const pieces = {};           // id -> {mesh, geo, center, vec, mats}
  const byK = {};              // código de cor no passe de identificação -> peça
  let style = 'tex', explodeT = 1, explodeTo = 1, refit = false, stepState = null, stepT = 1, isolated = null, balloonsOn = true, axesOn = true, hoverIds = null, dirty = true;
  let partOf = {}, onPickCb = () => {};
  const tmpV = new THREE.Vector3();

  const edgeShader = {
    uniforms: { tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2() },
      cNear: { value: 1 }, cFar: { value: 1 }, bg: { value: new THREE.Color() }, ink: { value: new THREE.Color('#1b1d19') }, px: { value: 1 }, strength: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tColor, tNormal, tDepth; uniform vec2 res; uniform float cNear, cFar, px, strength; uniform vec3 bg, ink; varying vec2 vUv;
      float lin(float d){ float z = d * 2. - 1.; return 2. * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
      void main(){
        vec2 o = px / res;
        float dc = texture2D(tDepth, vUv).x;
        vec3 nc = texture2D(tNormal, vUv).xyz * 2. - 1.;
        float lc = lin(dc), e = 0.;
        vec2 offs[8]; offs[0]=vec2(o.x,0.); offs[1]=vec2(-o.x,0.); offs[2]=vec2(0.,o.y); offs[3]=vec2(0.,-o.y);
        offs[4]=vec2(o.x,o.y); offs[5]=vec2(-o.x,-o.y); offs[6]=vec2(o.x,-o.y); offs[7]=vec2(-o.x,o.y);
        for (int i = 0; i < 8; i++) {
          float d = texture2D(tDepth, vUv + offs[i]).x;
          float l = lin(d);
          float dd = abs(l - lc) / min(l, lc);
          e = max(e, smoothstep(0.012, 0.03, dd));
          if (d < 1. && dc < 1.) {
            vec3 n = texture2D(tNormal, vUv + offs[i]).xyz * 2. - 1.;
            e = max(e, smoothstep(0.45, 0.75, 1. - dot(n, nc)) * 0.9);
          }
          // contorno externo da peça (contra o fundo) mais grosso, como nos desenhos de referência
          float d2 = texture2D(tDepth, vUv + offs[i] * 2.).x;
          if ((d2 >= 1.) != (dc >= 1.)) e = 1.;
        }
        vec4 col = texture2D(tColor, vUv);
        vec3 base = dc >= 1. ? bg : pow(max(col.rgb, vec3(0.)), vec3(1. / 2.2));
        gl_FragColor = vec4(mix(base, ink, e * strength), 1.);
      }`
  };

  // As peças são cascas (a malha não tem faces internas): o avesso aparece escurecido na textura
  // e quase branco no traço preto, como num desenho a nanquim.
  function darkBack(mat, line) {
    mat.side = THREE.DoubleSide;
    const code = line
      ? 'if(!gl_FrontFacing) gl_FragColor.rgb = vec3(0.8);'
      : 'if(!gl_FrontFacing) gl_FragColor.rgb *= 0.42;';
    mat.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n ' + code);
    };
    mat.customProgramCacheKey = () => (line ? 'darkback-line' : 'darkback');
    return mat;
  }

  async function init(el, onProgress) {
    wrap = el;
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    el.appendChild(renderer.domElement);
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ann');
    el.appendChild(svg);
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8170, 0.75));
    const d1 = new THREE.DirectionalLight(0xffffff, 0.85); d1.position.set(-0.6, 1, 0.8); scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.3); d2.position.set(0.8, 0.4, -0.6); scene.add(d2);
    camera = new THREE.PerspectiveCamera(22, 1, 10, 60000);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.12;
    controls.minDistance = 150; controls.maxDistance = 30000; controls.zoomSpeed = 1.1;
    controls.addEventListener('change', () => { dirty = true; });
    normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    lineMat = darkBack(new THREE.MeshLambertMaterial({ color: 0xffffff }), true);
    quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial(edgeShader));
    quadScene.add(quad);

    PROJ.parts.forEach(p => (p.mesh || []).forEach(m => (partOf[m] = p)));

    // o modelo vem em partes (o servidor aceita arquivos de até 32 MB): baixa todas, junta e lê
    // no artefato vem dos blobs; fora dele (servidor local, GitHub Pages) vem do altar.glb ao lado da página
    let urls = location.hostname === 'localhost' || !window.ALTAR_GLB ? ['altar.glb'] : [].concat(ALTAR_GLB);
    if (urls[0] !== 'altar.glb') { try { const h = await fetch(urls[0], { method: 'HEAD' }); if (!h.ok) urls = ['altar.glb']; } catch (e) { urls = ['altar.glb']; } }
    const TOTAL = 51693484;
    // a 1ª parte é o começo do arquivo; as outras vêm embrulhadas num .glb próprio (o dado útil é o bloco BIN)
    const parts = []; let got = 0;
    for (const u of urls) {
      const r = await fetch(u); if (!r.ok) throw new Error('Falha ao baixar o modelo (' + r.status + ')');
      const rd = r.body.getReader(), cs = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; cs.push(value); n += value.length; got += value.length; onProgress && onProgress(got, Math.max(TOTAL, got)); }
      let a = new Uint8Array(n), o = 0; for (const c of cs) { a.set(c, o); o += c.length; }
      if (parts.length) {
        const dv = new DataView(a.buffer), jl = dv.getUint32(12, true);
        const len = JSON.parse(new TextDecoder().decode(a.subarray(20, 20 + jl))).buffers[0].byteLength;
        a = a.subarray(20 + jl + 8, 20 + jl + 8 + len);
      }
      parts.push(a);
    }
    const size = parts.reduce((t, p) => t + p.length, 0), buf = new Uint8Array(size); let off = 0;
    for (const p of parts) { buf.set(p, off); off += p.length; }
    const gltf = await new Promise((res, rej) => new THREE.GLTFLoader().parse(buf.buffer, '', res, rej));
    onProgress && onProgress(-1);
    await new Promise(r => setTimeout(r, 30));
    let src;
    gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    const geos = splitMesh(src.geometry);
    const baseMat = src.material;
    baseMat.envMapIntensity = 0.6;
    let k = 0;
    for (const [id, g] of Object.entries(geos)) {
      if (id === 'misc' || id === 'drop') continue;
      const texMat = darkBack(baseMat.clone());
      const lm = lineMat.clone(); lm.onBeforeCompile = lineMat.onBeforeCompile; lm.customProgramCacheKey = lineMat.customProgramCacheKey;
      const idMat = new THREE.MeshBasicMaterial({ color: new THREE.Color((k + 1) / 255, 0, 0), side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.Mesh(g, texMat);
      mesh.userData.id = id;
      scene.add(mesh);
      const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
      pieces[id] = { id, k, mesh, geo: g, center: c, vec: new THREE.Vector3(...explodeVec(id)).multiplyScalar(0.72), local: localVec(id), mats: { tex: texMat, line: lm, id: idMat }, offset: new THREE.Vector3(), part: partOf[id] };
      byK[k + 1] = pieces[id];
      k++;
    }
    buildHardware();
    window.__misc = geos.misc ? geos.misc.index.count / 3 : 0;
    renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', pick);
    new ResizeObserver(resize).observe(el);
    resize();
    applyState();
    frameAll(true);
    loop();
  }

  let downAt = null;
  function pick(e) {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    const m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(m, camera);
    const hits = ray.intersectObjects(Object.values(pieces).filter(p => p.mesh.visible).map(p => p.mesh), false);
    if (hits.length) onPickCb(hits[0].object.userData.id, partOf[hits[0].object.userData.id]);
  }

  function resize() {
    if (needFit && wrap.clientWidth && wrap.clientHeight) { needFit = false; setTimeout(() => frameAll(true), 0); }
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(), W = Math.floor(w * pr), H = Math.floor(h * pr);
    rtColor && rtColor.dispose(); rtNormal && rtNormal.dispose();
    rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
    rtNormal = new THREE.WebGLRenderTarget(W, H);
    rtNormal.depthTexture = new THREE.DepthTexture(W, H); rtNormal.depthTexture.type = THREE.UnsignedIntType;
    const u = quad.material.uniforms; u.res.value.set(W, H); u.px.value = Math.max(1, pr * 0.85);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    dirty = true;
  }

  // ---------- 6. Estado: explosão, passo de montagem, peça isolada ----------
  function applyState() {
    for (const p of Object.values(pieces)) {
      let vis = true, f = explodeT, hi = false;
      if (isolated) { vis = isolated.includes(p.id); f = 0; }
      else if (stepState) {
        vis = !stepState.show || stepState.show.includes(p.id);
        hi = stepState.hi.includes(p.id);
        // as peças do passo entram no lugar: começam afastadas e deslizam até a posição montada
        const k = Math.min(1, Math.max(0, (stepT - 0.3) / 0.7));
        f = hi ? 0.9 * (1 - (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)) : 0;
      }
      if (hoverIds && hoverIds.includes(p.id)) hi = true;
      p.mesh.visible = vis;
      p.offset.copy(p.vec).multiplyScalar(f);
      p.mesh.position.copy(p.offset);
      const mat = p.mats[style];
      p.mesh.material = mat;
      // traço preto: face quase branca com sombreado leve (emissivo cinza + cor cinza), como em ref. de linha
      mat.emissive && mat.emissive.set(hi ? (style === 'tex' ? 0x5a2a06 : 0xff7a3a) : (style === 'line' ? 0x9c9c9c : 0x000000));
      if (style === 'line') mat.color.set(hi ? 0xffd9c2 : 0x5c5c5c);
      if (p.decal) {
        const dm = p.decal.mats[style]; p.decal.mesh.material = dm;
        dm.emissive.set(hi ? (style === 'tex' ? 0x5a2a06 : 0xff7a3a) : (style === 'line' ? 0x9c9c9c : 0x000000));
        if (style === 'line') dm.color.set(hi ? 0xffd9c2 : 0x5c5c5c);
      }
    }
    applyHardware();
    dirty = true;
  }

  function visibleBox() {
    const b = new THREE.Box3();
    for (const p of Object.values(pieces)) if (p.mesh.visible) { const bb = p.geo.boundingBox.clone().translate(p.offset); b.union(bb); }
    return b;
  }
  function frameBox(b, dir, instant) {
    const c = new THREE.Vector3(), s = new THREE.Vector3(); b.getCenter(c); b.getSize(s);
    const r = s.length() / 2;
    const fov = camera.fov * Math.PI / 180, fit = Math.min(1, camera.aspect);
    const dist = r / Math.sin(fov / 2) / fit * 0.74;
    dir = dir || camera.position.clone().sub(controls.target).normalize();
    if (!isFinite(dir.x) || dir.lengthSq() < 0.1) dir = new THREE.Vector3(0.62, 0.42, 0.9).normalize();
    camAnim = { from: camera.position.clone(), to: c.clone().add(dir.clone().multiplyScalar(dist)), tFrom: controls.target.clone(), tTo: c, t: instant ? 1 : 0 };
  }
  let camAnim = null;
  const DEF_DIR = [0.5, 0.4, 0.9];
  // Enquadramento pela projeção real dos cantos das peças: ocupa o palco com margens para os balões
  // e deixa livre o canto do título.
  function fitPose(dir) {
    const pts = [];
    for (const p of Object.values(pieces)) if (p.mesh.visible) {
      const b = p.geo.boundingBox;
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).add(p.offset));
    }
    const box = visibleBox(), target = new THREE.Vector3(), sz = new THREE.Vector3(); box.getCenter(target); box.getSize(sz);
    const cam = camera.clone(); cam.updateProjectionMatrix();
    const W = wrap.clientWidth, H = wrap.clientHeight, th = Math.tan(cam.fov * Math.PI / 360);
    // peça isolada leva cotas em volta: margem maior
    const iso = isolated ? 2.2 : 1;
    const ml = Math.min(46, W * 0.05) * iso, mr = ml, mt = Math.min(30, H * 0.04) * iso, mb = Math.min(30, H * 0.04) * iso;
    // caixas sobre o palco (título, dica, legenda) em coordenadas do palco
    const wr = wrap.getBoundingClientRect(), obst = [];
    for (const el of wrap.querySelectorAll('.tblock,.hint,.legend,.pcard,.stepbar')) {
      if (el.hidden || !el.offsetWidth) continue;
      const r = el.getBoundingClientRect();
      obst.push([r.left - wr.left - 14, r.top - wr.top - 10, r.right - wr.left + 14, r.bottom - wr.top + 10]);
    }
    const right = new THREE.Vector3(), up = new THREE.Vector3();
    let dist = sz.length() / 2 / th, ext;
    const place = () => {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      const sp = pts.map(q => { tmpV.copy(q).project(cam); x0 = Math.min(x0, tmpV.x); x1 = Math.max(x1, tmpV.x); y0 = Math.min(y0, tmpV.y); y1 = Math.max(y1, tmpV.y); return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H]; });
      ext = { x0, x1, y0, y1, sp };
    };
    const center = (vx, vy) => {
      const hh = dist * th, hw = hh * cam.aspect;
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, vx * hw).addScaledVector(up, vy * hh);
    };
    const hits = () => ext.sp.some(([x, y]) => obst.some(o => x > o[0] && x < o[2] && y > o[1] && y < o[3]));
    // retângulos candidatos (px): palco inteiro, abaixo das caixas de cima, acima das de baixo, entre elas
    const topO = obst.filter(o => (o[1] + o[3]) / 2 < H / 2), botO = obst.filter(o => (o[1] + o[3]) / 2 >= H / 2);
    const yT = topO.length ? Math.max(...topO.map(o => o[3])) : mt, yB = botO.length ? Math.min(...botO.map(o => o[1])) : H - mb;
    const rects = [[ml, mt, W - mr, H - mb], [ml, Math.max(mt, yT), W - mr, H - mb], [ml, mt, W - mr, Math.min(H - mb, yB)], [ml, Math.max(mt, yT), W - mr, Math.min(H - mb, yB)]]
      .filter(r => r[3] - r[1] > H * 0.3);
    const t0 = target.clone(), d0 = dist;
    let best = null;
    for (const R of rects) {
      const ax0 = R[0] / W * 2 - 1, ax1 = R[2] / W * 2 - 1, ay0 = 1 - R[3] / H * 2, ay1 = 1 - R[1] / H * 2;
      // 1) cabe no retângulo
      target.copy(t0); dist = d0;
      for (let it = 0; it < 5; it++) {
        place();
        center((ext.x0 + ext.x1) / 2 - (ax0 + ax1) / 2, (ext.y0 + ext.y1) / 2 - (ay0 + ay1) / 2);
        dist *= Math.max((ext.x1 - ext.x0) / (ax1 - ax0), (ext.y1 - ext.y0) / (ay1 - ay0));
      }
      // 2) afasta até nenhum canto invadir as caixas; centrado ou apoiado em baixo, testando o alinhamento horizontal
      const t1 = target.clone(), d1 = dist;
      for (const vc of [true, false]) for (const fr of [0.5, 0.65, 0.8, 0.35, 1, 0.2, 0]) {
        target.copy(t1); dist = d1;
        let ok = false;
        for (let it = 0; it < 40; it++) {
          place();
          const w = ext.x1 - ext.x0, want = ax0 + (ax1 - ax0 - w) * fr + w / 2;
          center((ext.x0 + ext.x1) / 2 - want, vc ? (ext.y0 + ext.y1) / 2 - (ay0 + ay1) / 2 : ext.y0 - ay0);
          place();
          if (!hits()) { ok = true; break; }
          dist *= 1.025;
        }
        if (!best || (ok && !best.ok) || (ok === best.ok && dist < best.dist * 0.985)) best = { ok, dist, target: target.clone() };
      }
    }
    dist = best.dist; target.copy(best.target);
    return { pos: target.clone().addScaledVector(dir, dist), target };
  }
  function frameFit(dir, instant) {
    // adiado um instante: o app cria o cartão da peça / a barra do passo logo depois de chamar o visualizador
    const go = () => {
      // palco escondido (aba do orçamento aberta): enquadra quando ele aparecer
      if (!wrap.clientWidth || !wrap.clientHeight) { needFit = true; return; }
      let d = (dir || camera.position.clone().sub(controls.target)).clone().normalize();
      if (!isFinite(d.x) || d.lengthSq() < 0.1) d = new THREE.Vector3(...DEF_DIR).normalize();
      const f = fitPose(d);
      camAnim = { from: camera.position.clone(), to: f.pos, tFrom: controls.target.clone(), tTo: f.target, t: instant ? 1 : 0 };
    };
    if (instant) go(); else setTimeout(go, 0);
  }
  let needFit = false;
  function frameAll(instant) { frameFit(instant ? new THREE.Vector3(...DEF_DIR) : null, instant); }

  // ---------- 7. Anotações: balões e cotas (SVG) ----------
  function proj(v) {
    tmpV.copy(v).project(camera);
    return [(tmpV.x + 1) / 2 * wrap.clientWidth, (1 - tmpV.y) / 2 * wrap.clientHeight, tmpV.z];
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function balloonAnchor(p) {
    // ponto da peça mais próximo da câmera entre o centro e as faces do volume
    const bb = p.geo.boundingBox, c = p.center.clone().add(p.offset);
    const toCam = camera.position.clone().sub(c).normalize();
    const s = new THREE.Vector3(); bb.getSize(s);
    return c.add(new THREE.Vector3(toCam.x * s.x * 0.35, toCam.y * s.y * 0.35, toCam.z * s.z * 0.35));
  }
  // Passe de identificação: cada peça pintada com uma cor única numa imagem reduzida.
  // Serve para ancorar cada balão num ponto visível da peça e para achar espaço livre para ele.
  const ID_DS = 3;
  let rtId = null, idBuf = null, idW = 0, idH = 0;
  function renderIds(only) {
    const W = Math.max(1, Math.ceil(wrap.clientWidth / ID_DS)), H = Math.max(1, Math.ceil(wrap.clientHeight / ID_DS));
    if (!rtId || idW !== W || idH !== H) { rtId && rtId.dispose(); rtId = new THREE.WebGLRenderTarget(W, H); idBuf = new Uint8Array(W * H * 4); idW = W; idH = H; }
    const saved = [];
    for (const p of Object.values(pieces)) { saved.push([p, p.mesh.material, p.mesh.visible, p.decal && p.decal.mesh.material]); p.mesh.material = p.mats.id; if (p.decal) p.decal.mesh.material = p.mats.id; if (only) p.mesh.visible = p === only; }
    const hv = hwGroup && hwGroup.visible; if (hwGroup) hwGroup.visible = false;
    renderer.setRenderTarget(rtId); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    if (hwGroup) hwGroup.visible = hv;
    renderer.readRenderTargetPixels(rtId, 0, 0, W, H, idBuf);
    renderer.setRenderTarget(null);
    for (const [p, m, v, dm] of saved) { p.mesh.material = m; p.mesh.visible = v; if (p.decal) p.decal.mesh.material = dm; }
    // grade de cima para baixo: 0 vazio, k peça
    const g = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = idBuf[((H - 1 - y) * W + x) * 4];
    return g;
  }
  // diagnóstico: quanto de cada peça fica escondido por outras na vista atual
  function occlusion() {
    const all = renderIds(), res = {};
    for (const p of Object.values(pieces)) {
      if (!p.mesh.visible) continue;
      const alone = renderIds(p), by = {};
      let n = 0, v = 0;
      for (let i = 0; i < alone.length; i++) if (alone[i]) { n++; if (all[i] === alone[i]) v++; else if (all[i]) { const o = byK[all[i]].id; by[o] = (by[o] || 0) + 1; } }
      res[p.id] = { px: n * ID_DS * ID_DS, hidden: n ? +(1 - v / n).toFixed(3) : 1, by: Object.fromEntries(Object.entries(by).filter(e => e[1] / n > 0.01).map(e => [e[0], +(e[1] / n).toFixed(2)])) };
    }
    dirty = true;
    return res;
  }

  function drawBalloons() {
    const W = wrap.clientWidth, H = wrap.clientHeight, S = ID_DS;
    const g = renderIds(), GW = idW, GH = idH;
    // ocupação: peças + caixas de título, legenda e dicas (não podem receber balões)
    const occ = new Uint8Array(GW * GH);
    for (let i = 0; i < g.length; i++) occ[i] = g[i] ? 1 : 0;
    const wr = wrap.getBoundingClientRect();
    for (const el of wrap.querySelectorAll('.tblock,.legend,.hint,.stepbar,.pcard')) {
      if (el.hidden || !el.offsetWidth) continue;
      const r = el.getBoundingClientRect();
      const x0 = Math.max(0, Math.floor((r.left - wr.left - 6) / S)), x1 = Math.min(GW - 1, Math.ceil((r.right - wr.left + 6) / S));
      const y0 = Math.max(0, Math.floor((r.top - wr.top - 6) / S)), y1 = Math.min(GH - 1, Math.ceil((r.bottom - wr.top + 6) / S));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { occ[y * GW + x] = 2; g[y * GW + x] = 0; }
    }
    // distância (em células) até a célula ocupada mais próxima: chanfro em duas passadas
    const D = new Float32Array(GW * GH), BIG = 1e4;
    for (let i = 0; i < D.length; i++) D[i] = occ[i] ? 0 : BIG;
    const rel = (i, j, c) => { if (D[j] + c < D[i]) D[i] = D[j] + c; };
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (x > 0) rel(i, i - 1, 1); if (y > 0) { rel(i, i - GW, 1); if (x > 0) rel(i, i - GW - 1, 1.414); if (x < GW - 1) rel(i, i - GW + 1, 1.414); }
    }
    for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) {
      const i = y * GW + x;
      if (x < GW - 1) rel(i, i + 1, 1); if (y < GH - 1) { rel(i, i + GW, 1); if (x < GW - 1) rel(i, i + GW + 1, 1.414); if (x > 0) rel(i, i + GW - 1, 1.414); }
    }
    // células visíveis de cada peça
    const cells = {};
    for (let i = 0; i < g.length; i++) if (g[i]) (cells[g[i]] || (cells[g[i]] = [])).push(i);
    const items = [], seen = new Set();
    let ccx = 0, ccy = 0, cn = 0;
    for (let i = 0; i < g.length; i++) if (g[i]) { ccx += i % GW; ccy += (i / GW) | 0; cn++; }
    ccx = cn ? ccx / cn * S : W / 2; ccy = cn ? ccy / cn * S : H / 2;
    for (const part of PROJ.parts) {
      if (seen.has(part.n)) continue;
      const cand = [];
      const rp = repr(part);
      if (rp) cand.push(rp);
      for (const m of part.mesh || []) { const p = pieces[m]; if (p && p.mesh.visible && p !== rp) cand.push(p); }
      if (stepState && stepState.hi.length) { const hi = cand.filter(p => stepState.hi.includes(p.id)); cand.length = 0; cand.push(...hi); }
      if (!cand.length) continue;
      const cnt = p => (cells[p.k + 1] || []).length;
      const best = cand.reduce((a, b) => (cnt(b) > cnt(a) ? b : a), cand[0]);
      const p = rp && cnt(rp) >= Math.max(25, cnt(best) * 0.4) ? rp : best;
      const cl = cells[p.k + 1];
      if (!cl || !cl.length) continue;
      seen.add(part.n);
      // âncora: célula visível da peça bem por dentro dela e perto do seu centro visível
      let sx = 0, sy = 0; for (const i of cl) { sx += i % GW; sy += (i / GW) | 0; }
      sx /= cl.length; sy /= cl.length;
      const id = p.k + 1, inside = i => { let n = 0; const x = i % GW, y = (i / GW) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < GW && yy < GH && g[yy * GW + xx] === id) n++; } return n; };
      let bi = cl[0], bs = 1e18;
      for (const i of cl) { const dx = i % GW - sx, dy = ((i / GW) | 0) - sy, s = dx * dx + dy * dy + (inside(i) >= 22 ? 0 : 1e6); if (s < bs) { bs = s; bi = i; } }
      items.push({ n: part.n, mat: part.mat, id, ax: (bi % GW + 0.5) * S, ay: (((bi / GW) | 0) + 0.5) * S });
    }
    if (!items.length) return '';
    const r = W < 560 ? 11 : 13, need = (r + 5) / S;
    const placed = [];
    const segX = (a, b, c, d) => { const o = (p, q, s) => Math.sign((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
    const segDist = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1; let t = ((px - a[0]) * vx + (py - a[1]) * vy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(a[0] + vx * t - px, a[1] + vy * t - py); };
    // os mais afastados do centro primeiro: pegam o espaço livre mais próximo
    items.sort((a, b) => Math.hypot(b.ax - ccx, b.ay - ccy) - Math.hypot(a.ax - ccx, a.ay - ccy));
    for (const it of items) {
      let best = null;
      const ox = it.ax - ccx, oy = it.ay - ccy, ol = Math.hypot(ox, oy) || 1;
      for (let a = 0; a < 48; a++) {
        const ang = a / 48 * Math.PI * 2, cx = Math.cos(ang), cy = Math.sin(ang);
        for (let L = 26; L <= 340; L += 6) {
          const bx = it.ax + cx * L, by = it.ay + cy * L;
          if (bx < r + 6 || bx > W - r - 6 || by < r + 6 || by > H - r - 6) break;
          const gi = Math.min(GH - 1, (by / S) | 0) * GW + Math.min(GW - 1, (bx / S) | 0);
          if (D[gi] < need) continue;
          if (placed.some(q => Math.hypot(q.x - bx, q.y - by) < 2 * r + 6 || segDist(bx, by, [q.ax, q.ay], [q.ex, q.ey]) < r + 3)) continue;
          // fio: conta quantas células de outras peças ele atravessa
          const ex = bx - cx * r, ey = by - cy * r;
          let cross = 0, blocked = false;
          for (let t = 0; t <= L - r; t += S) {
            const x = ((it.ax + cx * t) / S) | 0, y = ((it.ay + cy * t) / S) | 0, j = y * GW + x;
            if (occ[j] === 2) { blocked = true; break; }
            if (g[j] && g[j] !== it.id) cross++;
          }
          if (blocked) break;
          let lc = 0;
          for (const q of placed) { if (segX([it.ax, it.ay], [ex, ey], [q.ax, q.ay], [q.ex, q.ey])) lc++; if (segDist(q.x, q.y, [it.ax, it.ay], [ex, ey]) < r + 3) lc += 3; }
          const outward = (cx * ox + cy * oy) / ol;
          const score = L + cross * S * 4 + lc * 160 + (1 - outward) * 26;
          if (!best || score < best.score) best = { score, x: bx, y: by, ex, ey };
          break;
        }
      }
      if (!best) { const x = Math.max(r + 6, Math.min(W - r - 6, it.ax + ox / ol * 60)), y = Math.max(r + 6, Math.min(H - r - 6, it.ay + oy / ol * 60)); const d = Math.hypot(x - it.ax, y - it.ay) || 1; best = { x, y, ex: x - (x - it.ax) / d * r, ey: y - (y - it.ay) / d * r }; }
      Object.assign(it, best);
      placed.push(it);
    }
    let s = '';
    for (const it of items) {
      const col = PROJ.MAT[it.mat].color;
      s += `<g class="bl" data-n="${it.n}"><line x1="${it.ax.toFixed(1)}" y1="${it.ay.toFixed(1)}" x2="${it.ex.toFixed(1)}" y2="${it.ey.toFixed(1)}"/>` +
        `<circle class="dot" cx="${it.ax.toFixed(1)}" cy="${it.ay.toFixed(1)}" r="2.6"/>` +
        `<circle class="ring" cx="${it.x.toFixed(1)}" cy="${it.y.toFixed(1)}" r="${r}" style="stroke:${col}"/>` +
        `<text x="${it.x.toFixed(1)}" y="${(it.y + 0.5).toFixed(1)}">${it.n}</text></g>`;
    }
    return s;
  }
  function repr(part) {
    // instância preferida para o balão: a que fica mais à frente e à direita na vista padrão
    const pref = { lateral: 'R_latExt', pe: 'R_legFO', saiaFT: 'R_apF', saiaLat: 'R_apO', pilastra: 'R_pilOut', capitel: 'R_capOut',
      baseTampo: 'R_plinth', fundoGab: 'R_back', travFS: 'R_railTop', travFI: 'R_railBot', frenteGav: 'R_dr1', puxConcha: 'R_h1' }[part.id];
    const p = pref && pieces[pref];
    return p && p.mesh.visible ? p : null;
  }

  function dimLine(a, b, label, offDir, offPx) {
    // cota entre os pontos 3D a e b, deslocada na tela
    const A = proj(a), B = proj(b);
    let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const C = proj(a.clone().add(b).multiplyScalar(0.5).add(offDir));
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    if ((C[0] - M[0]) * nx + (C[1] - M[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const o = offPx;
    const a1 = [A[0] + nx * o, A[1] + ny * o], b1 = [B[0] + nx * o, B[1] + ny * o];
    const ux = (b1[0] - a1[0]) / l, uy = (b1[1] - a1[1]) / l, ah = 7;
    const arr = (p, s) => `M${p[0]},${p[1]} l${(-ux * ah * s + nx * 3).toFixed(1)},${(-uy * ah * s + ny * 3).toFixed(1)} M${p[0]},${p[1]} l${(-ux * ah * s - nx * 3).toFixed(1)},${(-uy * ah * s - ny * 3).toFixed(1)}`;
    const mx = (a1[0] + b1[0]) / 2 + nx * 13, my = (a1[1] + b1[1]) / 2 + ny * 13;
    return `<g class="dim"><path d="M${A[0]},${A[1]} L${a1[0] + nx * 5},${a1[1] + ny * 5} M${B[0]},${B[1]} L${b1[0] + nx * 5},${b1[1] + ny * 5} M${a1[0]},${a1[1]} L${b1[0]},${b1[1]} ${arr(b1, 1)} ${arr(a1, -1)}"/>` +
      `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}">${esc(label)}</text></g>`;
  }
  function drawDims() {
    if (!isolated || !isolatedPart) return '';
    const part = isolatedPart, p = pieces[isolated[0]];
    if (!p) return '';
    const bb = p.geo.boundingBox, s = new THREE.Vector3(); bb.getSize(s);
    // associa as medidas nominais aos eixos do volume, do maior para o menor
    const axes = [['x', s.x], ['y', s.y], ['z', s.z]].sort((a, b) => b[1] - a[1]);
    const nom = [part.L, part.W, part.T].filter(v => v != null).sort((a, b) => b - a);
    const lab = {}; axes.forEach((a, i) => (lab[a[0]] = nom[i] != null ? nom[i] : Math.round(a[1])));
    const mn = bb.min, mx = bb.max, cam = camera.position;
    // escolhe as arestas visíveis: lados voltados para a câmera
    const xs = cam.x > (mn.x + mx.x) / 2 ? mx.x : mn.x, zs = cam.z > (mn.z + mx.z) / 2 ? mx.z : mn.z, ys = mn.y;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    let out = '';
    out += dimLine(V(mn.x, ys, zs), V(mx.x, ys, zs), lab.x + ' mm', V(0, -1, 0), 22);
    out += dimLine(V(xs, ys, mn.z), V(xs, ys, mx.z), lab.z + ' mm', V(xs > 0 ? 1 : -1, -0.5, 0), 22);
    out += dimLine(V(xs, mn.y, zs), V(xs, mx.y, zs), lab.y + ' mm', V(xs > (mn.x + mx.x) / 2 ? 1 : -1, 0, 0), 26);
    return out;
  }

  function drawAxes() {
    // eixo de montagem: traço-ponto do lugar da peça na explosão até onde ela encaixa no seu grupo
    if (!axesOn || isolated) return '';
    let s = '';
    for (const p of Object.values(pieces)) {
      if (!p.mesh.visible) continue;
      const d = stepState ? p.offset : p.local.clone().multiplyScalar(explodeT);
      if (d.lengthSq() < 45 * 45) continue;
      const c = p.center.clone().add(p.offset), a = proj(c), b = proj(c.clone().sub(d));
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 22) continue;
      s += `<path class="axis" d="M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}"/>`;
    }
    return s;
  }
  function annotate() {
    let s = '';
    if (isolated) s = drawDims();
    else { s = drawAxes() + drawHwAxes(); if (balloonsOn && !(stepState && stepT < 1)) {
      const b = drawBalloons(), taken = [];
      // balões das peças já desenhados: as etiquetas F desviam deles
      for (const m of b.matchAll(/<circle class="ring" cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)"/g)) taken.push([+m[1], +m[2], +m[3]]);
      s += b + drawHwBalloons(taken);
    } }
    svg.innerHTML = s;
  }

  // ---------- 8. Desenho ----------
  function render() {
    if (!rtColor) { dirty = true; return; }
    const u = quad.material.uniforms;
    u.cNear.value = camera.near; u.cFar.value = camera.far;
    u.bg.value.set(style === 'tex' ? '#dedfd3' : '#ffffff');
    u.strength.value = style === 'tex' ? 0.78 : 1;
    scene.background = null;
    renderer.setClearColor(style === 'tex' ? 0xdedfd3 : 0xffffff, 1);
    renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
    scene.overrideMaterial = normalMat;
    renderer.setRenderTarget(rtNormal); renderer.render(scene, camera);
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    u.tColor.value = rtColor.texture; u.tNormal.value = rtNormal.texture; u.tDepth.value = rtNormal.depthTexture;
    renderer.render(quadScene, quadCam);
    annotate();
  }
  let lastT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, ((now || 0) - lastT) / 1000 || 0.016); lastT = now || 0;
    if (stepState && stepT < 1) { stepT = Math.min(1, stepT + dt / 1.8); applyState(); }
    if (explodeT !== explodeTo) {
      const d = explodeTo - explodeT, st = dt * 1.6;
      explodeT = Math.abs(d) <= st ? explodeTo : explodeT + Math.sign(d) * st;
      applyState();
      if (explodeT === explodeTo && refit) { refit = false; frameAll(); }
    }
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + 0.08);
      const e = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.from, camAnim.to, e);
      controls.target.lerpVectors(camAnim.tFrom, camAnim.tTo, e);
      if (camAnim.t >= 1) camAnim = null;
      dirty = true;
    }
    // ajusta near/far ao tamanho da cena para precisão de profundidade
    const dist = camera.position.distanceTo(controls.target);
    camera.near = Math.max(5, dist * 0.05); camera.far = dist * 6 + 4000; camera.updateProjectionMatrix();
    controls.update();
    if (dirty && !busy) { dirty = false; render(); }
  }

  // ---------- 9. Desenho de cada peça para as fichas (a própria malha, sozinha, vista de cima em 3/4) ----------
  // ---------- 10. Ferragens desenhadas (ampliadas), flutuando entre as peças que elas unem ----------
  // Não fazem parte do modelo: são desenhos à parte, como na prancha de referência.
  // pos = ponto da união com o móvel montado (mm); ax = sentido em que a ferragem entra; a = peça que ela atravessa
  // ou onde fica o tambor; b = peça que recebe (null = peça interna, que não existe na malha).
  const HW_SCALE = { F1: 3.4, F2: 3.4, F3: 3.6, F4: 3.0, F5: 2.4, F6: 2.2, F7: 2.6 };
  // Ferragens: a lista de uniões está em data.js (PROJ.joints). Cada união é posicionada pela caixa da peça A:
  // at = fração [0..1] da largura, altura e profundidade da peça A, já na medida real.
  function hwJoints() {
    const out = [];
    for (const j of (PROJ.joints || [])) {
      const pa = pieces[j.a]; if (!pa) continue;
      const bb = pa.geo.boundingBox, f = j.at || [0.5, 0.5, 0.5];
      const pos = [0, 1, 2].map(i => bb.min.getComponent(i) + (bb.max.getComponent(i) - bb.min.getComponent(i)) * f[i] + ((j.d || [0, 0, 0])[i]));
      out.push({ t: j.t, pos, ax: j.ax, a: j.a, b: j.b || null, n: j.n });
    }
    return out;
  }
  function lathe(prof, seg = 14) { return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); }
  function screwGeo(L, d) {
    // cabeça escareada + corpo com rosca (perfil em dente) + ponta; eixo +Y, cabeça em y = 0
    const r = d / 2, pr = [[0, -0.01], [d, 0], [d, 0.6], [r * 0.95, d * 0.9]];
    for (let y = d * 0.9 + 1.2; y < L - d; y += 1.6) { pr.push([r * 0.72, y - 0.8], [r, y]); }
    pr.push([r * 0.7, L - d * 0.8], [0.15, L]);
    return lathe(pr);
  }
  function hwModel(t, mats) {
    const g = new THREE.Group(), m = mats.metal, w = mats.wood, dk = mats.dark;
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
    const br = mats.brass;
    if (t === 'F3') {
      const L = 40;
      add(screwGeo(L, 4), m, 0, -L / 2, 0);
      add(new THREE.BoxGeometry(5.2, 0.6, 0.9), dk, 0, -L / 2 - 0.05, 0); add(new THREE.BoxGeometry(0.9, 0.6, 5.2), dk, 0, -L / 2 - 0.05, 0);
    } else if (t === 'F2') {
      const pr = [[0, 0], [3.3, 0], [4, 0.8]];
      for (let y = 3; y < 28; y += 2.5) pr.push([4, y - 1], [3.55, y - 0.4], [4, y + 0.2]);
      pr.push([4, 29.2], [3.3, 30], [0, 30]);
      add(lathe(pr), w, 0, -15, 0);
    } else if (t === 'F1') {
      // haste (cabeça esférica + rosca) no eixo; tambor deitado na cabeça, com a fenda
      const pr = [[0, -3.5], [2.2, -3.2], [3.5, -1.5], [3.5, 0.5], [2.2, 1.6], [2.6, 3], [2.6, 14], [3.1, 15]];
      for (let y = 17; y < 32; y += 1.6) pr.push([3, y - 0.8], [3.6, y]);
      pr.push([2, 33.5], [0, 34]);
      add(lathe(pr), m, 0, -17 + 3.5, 0);
      add(new THREE.CylinderGeometry(7.5, 7.5, 12.5, 22), m, 0, -17, 0, Math.PI / 2, 0);
      add(new THREE.BoxGeometry(11, 1.4, 1.6), dk, 0, -17, 6.3);
    } else if (t === 'F4') {
      // parafuso de união M6 × 60: cabeça chata, corpo com rosca e porca tambor atravessada na ponta
      const pr = [[0, -0.01], [6.5, 0], [6.5, 3.5], [3, 3.6]];
      for (let y = 6; y < 58; y += 1.4) pr.push([2.6, y - 0.7], [3, y]);
      pr.push([2.4, 59.5], [0, 60]);
      add(lathe(pr, 16), m, 0, -30, 0);
      add(new THREE.CylinderGeometry(2.6, 2.6, 1.2, 6), dk, 0, -30.2, 0);
      add(new THREE.CylinderGeometry(5, 5, 16, 18), m, 0, 22, 0, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.9, 9, 1.4), dk, 8.1, 22, 0);
    } else if (t === 'F5') {
      // dobradiça de latão aberta: o eixo (nó) fica na vertical, as duas abas no plano da porta
      add(new THREE.CylinderGeometry(3, 3, 50, 16), br, 0, 0, 0, 0, Math.PI / 2);
      for (const zz of [-13, 13]) {
        add(new THREE.BoxGeometry(50, 1.6, 22), br, 0, 0, zz);
        for (const xx of [-15, 0, 15]) add(new THREE.CylinderGeometry(2.2, 1.2, 1.8, 12), dk, xx, 0.9, zz + Math.sign(zz) * 3);
      }
    } else if (t === 'F6') {
      // fechadura de sobrepor: caixa, testa, cilindro e chave
      add(new THREE.BoxGeometry(50, 12, 40), br, 0, 0, 0);
      add(new THREE.BoxGeometry(56, 2, 14), br, 0, 6.5, 22);
      add(new THREE.CylinderGeometry(6, 6, 20, 18), br, 0, -14, 0);
      add(new THREE.BoxGeometry(2, 3, 6), dk, 0, -24.5, 0);
      add(new THREE.BoxGeometry(5, 3, 26), m, 0, -30, 0);
      add(new THREE.CylinderGeometry(9, 9, 3, 18), m, 0, -30, 14, Math.PI / 2, 0);
    } else if (t === 'F7') {
      // sapata niveladora: barra roscada, porca e base redonda na ponta
      const pr = [[0, -22]];
      for (let y = -20; y < 18; y += 1.6) pr.push([3.4, y - 0.8], [4, y]);
      pr.push([4, 18], [0, 18.2]);
      add(lathe(pr, 14), m, 0, 0, 0);
      add(new THREE.CylinderGeometry(7.5, 7.5, 5, 6), m, 0, -12, 0);
      add(new THREE.CylinderGeometry(19, 21, 8, 28), dk, 0, 22, 0);
      add(new THREE.CylinderGeometry(21, 21, 2, 28), new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.9 }), 0, 27, 0);
    }
    return g;
  }
  let hwGroup = null, hwItems = [], hwOn = true;
  function buildHardware() {
    hwGroup = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xb9bdc1, metalness: 0.55, roughness: 0.38 });
    const wood = new THREE.MeshStandardMaterial({ color: 0xd9b47c, metalness: 0, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3c4045, metalness: 0.3, roughness: 0.6 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.7, roughness: 0.35 });
    const lineM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9c9c9c });
    const Y = new THREE.Vector3(0, 1, 0);
    for (const j of hwJoints()) {
      if (!pieces[j.a] || (j.b && !pieces[j.b])) continue;
      const obj = hwModel(j.t, { metal, wood, dark, brass });
      const ax = new THREE.Vector3(...j.ax).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(Y, ax);
      if (j.n) {
        // gira em volta do eixo para o tambor (ou a aba) ficar virado para n
        const cur = new THREE.Vector3(0, 0, 1).applyQuaternion(q), want = new THREE.Vector3(...j.n);
        want.addScaledVector(ax, -want.dot(ax)).normalize();
        const ang = Math.atan2(new THREE.Vector3().crossVectors(cur, want).dot(ax), cur.dot(want));
        q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, ang));
      }
      obj.quaternion.copy(q);
      obj.scale.setScalar(HW_SCALE[j.t]);
      obj.traverse(o => { if (o.isMesh) { o.userData.mats = { tex: o.material, line: lineM }; } });
      hwGroup.add(obj);
      hwItems.push({ j, obj, base: new THREE.Vector3(...j.pos), ax, pa: new THREE.Vector3(), pb: new THREE.Vector3() });
    }
    scene.add(hwGroup);
  }
  function applyHardware() {
    if (!hwGroup) return;
    hwGroup.visible = hwOn && !isolated;
    for (const h of hwItems) {
      const A = pieces[h.j.a], B = h.j.b && pieces[h.j.b];
      const vis = A.mesh.visible && (!B || B.mesh.visible);
      const oa = A.offset, ob = B ? B.offset : oa.clone().addScaledVector(h.ax, 150 * Math.min(1, oa.length() / 120));
      h.pa.copy(h.base).add(oa); h.pb.copy(h.base).add(ob);
      // com as peças juntas a ferragem fica escondida (ampliada, ela atravessaria a madeira)
      h.obj.visible = vis && h.pa.distanceTo(h.pb) > 45;
      h.obj.position.copy(h.pa).lerp(h.pb, 0.5);
      h.obj.traverse(o => { if (o.isMesh) o.material = o.userData.mats[style]; });
    }
  }
  function drawHwAxes() {
    if (!hwGroup || !hwGroup.visible || !axesOn) return '';
    let s = '';
    for (const h of hwItems) if (h.obj.visible) {
      const a = proj(h.pa), b = proj(h.pb);
      s += `<path class="axis hw" d="M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}"/>`;
    }
    return s;
  }
  function drawHwBalloons(taken) {
    // um balão F por tipo, na ferragem desse tipo mais à direita e à frente na tela
    if (!hwGroup || !hwGroup.visible || !balloonsOn) return '';
    const best = {};
    for (const h of hwItems) if (h.obj.visible) {
      const p = proj(h.obj.position);
      if (p[0] < 10 || p[1] < 10 || p[0] > wrap.clientWidth - 10 || p[1] > wrap.clientHeight - 10) continue;
      const sc = p[0] * 0.6 + p[1];
      if (!best[h.j.t] || sc > best[h.j.t].sc) best[h.j.t] = { p, sc };
    }
    let s = '';
    const W = wrap.clientWidth, H = wrap.clientHeight;
    const cand = [[36, 30], [-36, 30], [36, -30], [-36, -30], [52, 0], [-52, 0], [0, 44], [0, -44], [60, 40], [-60, 40], [60, -40], [-60, -40]];
    for (const [t, { p }] of Object.entries(best)) {
      let x = p[0] + 36, y = p[1] + 30;
      for (const c of cand) {
        const cx = p[0] + c[0], cy = p[1] + c[1];
        if (cx < 16 || cy < 13 || cx > W - 16 || cy > H - 13) continue;
        if (taken.some(q => Math.abs(q[0] - cx) < q[2] + 16 && Math.abs(q[1] - cy) < q[2] + 13)) continue;
        x = cx; y = cy; break;
      }
      taken.push([x, y, 14]);
      s += `<g class="bl hwb"><line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${x}" y2="${y}"/><circle class="dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2"/>` +
        `<rect x="${x - 14}" y="${y - 11}" width="28" height="22" rx="3" class="hwk"/><text x="${x}" y="${y + 0.5}" class="hwt">${t}</text></g>`;
    }
    return s;
  }

  let busy = false;
  async function thumbs(list, W = 360, H = 210) {
    busy = true;
    if (hwGroup) hwGroup.visible = false;
    const S = 2, out = {};
    const rt = new THREE.WebGLRenderTarget(W * S, H * S);
    rt.texture.encoding = THREE.sRGBEncoding;
    const cam = new THREE.PerspectiveCamera(18, W / H, 1, 50000);
    const buf = new Uint8Array(W * S * H * S * 4);
    const big = document.createElement('canvas'); big.width = W * S; big.height = H * S;
    const bx = big.getContext('2d');
    const sil = document.createElement('canvas'); sil.width = W * S; sil.height = H * S;
    const sx = sil.getContext('2d');
    const prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
    const all = Object.values(pieces);
    const dirFlat = new THREE.Vector3(0.55, 0.85, 0.95).normalize(), dirX = new THREE.Vector3(0.95, 0.4, 0.45).normalize(), dirZ = new THREE.Vector3(0.45, 0.4, 0.95).normalize();
    for (const it of list) {
      const ps = it.ids.map(i => pieces[i]).filter(Boolean);
      if (!ps.length) continue;
      all.forEach(p => (p.mesh.visible = false));
      const box0 = new THREE.Box3();
      ps.forEach(p => { p.mesh.visible = true; p.mesh.position.set(0, 0, 0); p.mesh.material = p.mats.tex; p.mats.tex.emissive.set(0); if (p.decal) { p.decal.mesh.material = p.decal.mats.tex; p.decal.mats.tex.emissive.set(0); } box0.union(p.geo.boundingBox); });
      // chapa larga deitada na bancada; peça estreita (saia, pé, travessa) em pé, vista pela face maior
      const sz0 = box0.getSize(new THREE.Vector3());
      const ord = [['x', sz0.x], ['y', sz0.y], ['z', sz0.z]].sort((p, q) => p[1] - q[1]), thin = ord[0][0];
      let dir = dirFlat;
      ps.forEach(p => p.mesh.rotation.set(0, 0, 0));
      if (ord[1][1] > 150 && thin !== 'y') ps.forEach(p => (thin === 'x' ? p.mesh.rotation.set(0, 0, Math.PI / 2) : p.mesh.rotation.set(-Math.PI / 2, 0, 0)));
      else if (ord[1][1] <= 150) dir = thin === 'x' ? dirX : thin === 'z' ? dirZ : dirFlat;
      const box = new THREE.Box3();
      ps.forEach(p => { p.mesh.updateMatrixWorld(true); box.union(p.geo.boundingBox.clone().applyMatrix4(p.mesh.matrixWorld)); });
      const pts = [];
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
      const tgt = box.getCenter(new THREE.Vector3());
      let dist = box.getSize(new THREE.Vector3()).length() * 3;
      const r = new THREE.Vector3(), u = new THREE.Vector3();
      for (let k = 0; k < 4; k++) {
        cam.position.copy(tgt).addScaledVector(dir, dist); cam.lookAt(tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(q => { tmpV.copy(q).project(cam); x0 = Math.min(x0, tmpV.x); x1 = Math.max(x1, tmpV.x); y0 = Math.min(y0, tmpV.y); y1 = Math.max(y1, tmpV.y); });
        const th = Math.tan(cam.fov * Math.PI / 360), hh = dist * th, hw = hh * cam.aspect;
        r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1);
        tgt.addScaledVector(r, (x0 + x1) / 2 * hw).addScaledVector(u, (y0 + y1) / 2 * hh);
        dist *= Math.max((x1 - x0) / 1.8, (y1 - y0) / 1.8);
      }
      cam.near = dist * 0.2; cam.far = dist * 4; cam.updateProjectionMatrix();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, W * S, H * S, buf);
      const img = bx.createImageData(W * S, H * S), rowB = W * S * 4;
      for (let y = 0; y < H * S; y++) img.data.set(buf.subarray((H * S - 1 - y) * rowB, (H * S - y) * rowB), y * rowB);
      bx.putImageData(img, 0, 0);
      // contorno escuro em volta da silhueta, como nos desenhos de referência
      sx.clearRect(0, 0, W * S, H * S); sx.globalCompositeOperation = 'source-over'; sx.drawImage(big, 0, 0);
      sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#3a2614'; sx.fillRect(0, 0, W * S, H * S);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d');
      cx.imageSmoothingQuality = 'high';
      for (let a = 0; a < 12; a++) cx.drawImage(sil, Math.cos(a * Math.PI / 6) * 1.6, Math.sin(a * Math.PI / 6) * 1.6, W, H);
      cx.drawImage(big, 0, 0, W, H);
      out[it.n] = c.toDataURL('image/png');
      ps.forEach(p => { p.mesh.rotation.set(0, 0, 0); p.mesh.updateMatrixWorld(true); });
      await new Promise(res => setTimeout(res, 0));
    }
    renderer.setRenderTarget(null); renderer.setClearColor(prevC, prevA);
    rt.dispose();
    busy = false;
    applyState();
    return out;
  }

  // ---------- 7. Entalhes: aplique do desenho a compasso ----------
  // A peça é girada para ficar de frente (as portas do sacrário estão abertas no modelo); na face da
  // frente entra o desenho de gothic.js. Moldes e mapa da CNC saem do desenho, não da malha.
  const carveCache = {};
  const ANG = { WL_pil: 0, WR_pil: 0 };   // a pilastra tem a lateral maior que a frente: força a vista de frente
  function carveInfo(id) {
    if (carveCache[id]) return carveCache[id];
    const g = pieces[id].geo, pos = g.attributes.position.array, idx = g.index.array;
    // direção da face principal: normais no plano horizontal, pesadas pela área
    const bins = new Float64Array(360), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let t = 0; t < idx.length; t += 3) {
      a.fromArray(pos, idx[t] * 3); b.fromArray(pos, idx[t + 1] * 3); c.fromArray(pos, idx[t + 2] * 3);
      b.sub(a); c.sub(a); n.crossVectors(b, c);
      const ar = n.length(); if (!ar) continue; n.divideScalar(ar);
      if (Math.abs(n.y) > 0.7) continue;
      const k = ((Math.round(Math.atan2(n.x, n.z) * 180 / Math.PI) % 360) + 360) % 360;
      bins[k] += ar * Math.hypot(n.x, n.z);
    }
    const sm = i => { let t = 0; for (let d = -4; d <= 4; d++) t += bins[(i + d + 360) % 360]; return t; };
    let bi = 0; for (let i = 1; i < 360; i++) if (sm(i) > sm(bi)) bi = i;
    let sw = 0, sa = 0; for (let d = -6; d <= 6; d++) { const w = bins[(bi + d + 360) % 360]; sw += w; sa += w * d; }
    const deg = (bi > 180 ? bi - 360 : bi) + (sw ? sa / sw : 0);
    const ang = id in ANG ? ANG[id] : Math.abs(deg) < 2 ? 0 : deg * Math.PI / 180;
    const ctr = g.boundingBox.getCenter(new THREE.Vector3());
    const holder = new THREE.Group(), mesh = new THREE.Mesh(g, null);
    mesh.position.copy(ctr).negate(); holder.add(mesh); holder.rotation.y = -ang; holder.updateMatrixWorld(true);
    // caixa exata depois de girar
    const box = new THREE.Box3(), v = new THREE.Vector3(), mw = mesh.matrixWorld;
    for (let i = 0; i < pos.length; i += 3) box.expandByPoint(v.fromArray(pos, i).applyMatrix4(mw));
    const info = { id, ang, holder, mesh, box, size: box.getSize(new THREE.Vector3()) };
    carveCache[id] = info;
    return info;
  }
  // Aplique do desenho a compasso na face da frente da peça: um plano com a madeira sombreada, o normal map
  // e o traço (para o estilo de linha). Fica preso à peça, então acompanha a vista explodida e os passos.
  function decal(id, d) {
    const p = pieces[id]; if (!p) return;
    const info = carveInfo(id), b = info.box, bw = b.max.x - b.min.x, bh = b.max.y - b.min.y;
    const w = Math.min(d.w, bw), h = Math.min(d.h, bh);
    const ox = d.at && d.at[0] != null ? d.at[0] : (bw - w) / 2, oy = d.at && d.at[1] != null ? d.at[1] : (bh - h) / 2;
    const x0 = b.min.x + ox, x1 = x0 + w, yT = b.max.y - oy, yB = yT - h;
    const pos = p.geo.attributes.position.array, mw = info.mesh.matrixWorld, v = new THREE.Vector3(), zs = [];
    for (let i = 0; i < pos.length; i += 3) { v.fromArray(pos, i).applyMatrix4(mw); if (v.x >= x0 && v.x <= x1 && v.y >= yB && v.y <= yT) zs.push(v.z); }
    zs.sort((x, y) => x - y);
    const z = (zs.length ? zs[Math.floor((zs.length - 1) * 0.995)] : b.max.z) + 0.6;
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate((x0 + x1) / 2, (yT + yB) / 2, z);
    geo.rotateY(info.ang);
    const ctr = p.geo.boundingBox.getCenter(new THREE.Vector3());
    geo.translate(ctr.x, ctr.y, ctr.z);
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
    const tex = new THREE.MeshStandardMaterial({ map: T(d.tex, true), normalMap: T(d.normal), roughness: 0.74, metalness: 0, envMapIntensity: 0.6 });
    const lt = T(d.line, true);
    const line = new THREE.MeshLambertMaterial({ map: lt, emissiveMap: lt, color: 0x5c5c5c, emissive: 0x9c9c9c });
    if (p.decal) { p.mesh.remove(p.decal.mesh); p.decal.mesh.geometry.dispose(); }
    const m = new THREE.Mesh(geo, style === 'line' ? line : tex);
    p.mesh.add(m);
    p.decal = { mesh: m, mats: { tex, line } };
    dirty = true;
  }
  function carveSize(id) { const i = carveInfo(id), b = i.box; return { w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: i.size.z, ang: i.ang * 180 / Math.PI }; }

  let isolatedPart = null;
  return {
    decal, carveSize,
    init,
    setStyle(s) { style = s; applyState(); },
    setExplode(t) { explodeT = explodeTo = t; applyState(); },
    animateExplode(t) { explodeTo = t; refit = true; },
    explodeValue: () => explodeT,
    setStep(st) { stepState = st; stepT = st ? 0 : 1; isolated = null; isolatedPart = null; applyState(); frameAll(); },
    replayStep() { if (stepState) { stepT = 0; applyState(); } },
    setAxes(b) { axesOn = b; dirty = true; },
    setHardware(b) { hwOn = b; applyState(); },
    hwCount: () => hwItems.length,
    hover(part) { hoverIds = part && part.mesh && part.mesh.length ? part.mesh : null; applyState(); },
    thumbs,
    isolate(part) {
      isolatedPart = part;
      isolated = part && part.mesh && part.mesh.length ? [part.mesh.find(m => pieces[m]) ].filter(Boolean) : null;
      if (part && (!isolated || !isolated.length)) isolated = null;
      stepState = null; applyState();
      if (isolated) frameFit(new THREE.Vector3(0.75, 0.5, 0.9));
      else frameAll();
      return !!isolated;
    },
    clearIsolate() { isolated = null; isolatedPart = null; applyState(); frameAll(); },
    zoom(f) { const d = camera.position.clone().sub(controls.target); camAnim = { from: camera.position.clone(), to: controls.target.clone().add(d.multiplyScalar(f)), tFrom: controls.target.clone(), tTo: controls.target.clone(), t: 0 }; },
    frameAll() { frameAll(); },
    view(dir) {
      // o botão "3/4" do app pede [0.62, 0.42, 0.9]: usa a direção padrão da vista explodida
      if (Math.abs(dir[0] - 0.62) + Math.abs(dir[1] - 0.42) + Math.abs(dir[2] - 0.9) < 1e-3) dir = DEF_DIR;
      frameFit(new THREE.Vector3(...dir).normalize());
    },
    setBalloons(b) { balloonsOn = b; dirty = true; },
    onPick(cb) { onPickCb = cb; },
    // ajuste fino das distâncias da explosão (diagnóstico)
    layout(o) { if (o) { Object.assign(LAY, o); for (const p of Object.values(pieces)) { p.vec.set(...explodeVec(p.id)).multiplyScalar(0.72); p.local = localVec(p.id); } applyState(); } return Object.assign({}, LAY); },
    pieces, occlusion, cam: () => ({ pos: camera.position.toArray(), target: controls.target.toArray() }), debug: () => ({ misc: window.__misc, n: Object.keys(pieces).length, tris: Object.fromEntries(Object.entries(pieces).map(([k, p]) => [k, p.geo.index.count / 3])) }),
    redraw() { dirty = true; },
    snapshot() { render(); return renderer.domElement.toDataURL('image/jpeg', 0.85); }
  };
})();
