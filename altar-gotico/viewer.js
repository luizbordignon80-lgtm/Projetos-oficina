/* Visualizador 3D: carrega o GLB original (conferindo a impressão digital), divide a própria malha em peças
   (recorte exato dos triângulos pelos planos das divisas, num trabalhador em segundo plano), põe nas medidas reais
   esticando só trechos lisos, e desenha a vista explodida com contorno, balões, eixos e ferragens. */
window.Viewer = (() => {
  // ---------- 1. Escala e divisas ----------
  const S = 1100 / 1.077;                 // mm por unidade do modelo: o tampo fica a 1100 mm do chão
  const SHA = 'ad12ef78c3e409d8e2312794d27225b7d4f0498549157c40bc0c83147bcacd8f';
  const PARTS = ['glb/altar-1.bin', 'glb/altar-2.bin'], TOTAL = 38498008;
  // Divisas em mm (antes de esticar): [peça, [x0,x1,y0,y1,z0,z1], semiplanos a·x+b·y+c·z >= d]. A primeira que contém o pedaço ganha.
  const RULES = [["ignorar",[-1000000000.0,1000000000.0,-1000000000.0,1.5,-1000000000.0,1000000000.0]],["fundoRet",[-176,176,1150,1558,-1000000000.0,-280]],["fundoRet",[-790,790,1100.5,1000000000.0,-1000000000.0,-300]],["porta_E",[-342,-186,1143,1597,-113,1000000000.0]],["porta_D",[186,342,1143,1597,-113,1000000000.0]],["corSac",[-300,300,1556,1000000000.0,-170,1000000000.0]],["corSac",[-289,289,1556,1000000000.0,-300,1000000000.0]],["pisoSac",[-256,256,1100.5,1156,-300,1000000000.0]],["pisoSac",[-282,282,1143,1172,-300,1000000000.0]],["tetoSac",[-176,176,1545,1560,-300,1000000000.0]],["tetoSac",[-282,282,1545,1560,-150,1000000000.0]],["latSac_E",[-340,0,1143,1597,-300,1000000000.0]],["latSac_D",[0,340,1143,1597,-300,1000000000.0]],["baseAla_E",[-1000000000.0,0,1100.5,1156,-1000000000.0,1000000000.0]],["baseAla_D",[0,1000000000.0,1100.5,1156,-1000000000.0,1000000000.0]],["corAla_E",[-1000000000.0,0,1545,1000000000.0,-1000000000.0,1000000000.0]],["corAla_D",[0,1000000000.0,1545,1000000000.0,-1000000000.0,1000000000.0]],["pratAla_E",[-1000000000.0,0,1300,1353,-1000000000.0,1000000000.0]],["pratAla_D",[0,1000000000.0,1300,1353,-1000000000.0,1000000000.0]],["misula_E",[-819,-764,1156,1300,-213,1000000000.0]],["misula_D",[764,819,1156,1300,-213,1000000000.0]],["frisoAla_E",[-1000000000.0,0,1156,1300,-1000000000.0,1000000000.0]],["frisoAla_D",[0,1000000000.0,1156,1300,-1000000000.0,1000000000.0]],["arcada_E",[-1000000000.0,0,1353,1545,-1000000000.0,1000000000.0]],["arcada_D",[0,1000000000.0,1353,1545,-1000000000.0,1000000000.0]],["tampo",[-1000000000.0,1000000000.0,1062,1100.5,-1000000000.0,1000000000.0]],["coroaFr",[-1000000000.0,1000000000.0,1015,1062,0,1000000000.0],[[1,0,1,-636],[-1,0,1,-636]]],["coroaLat_E",[-1000000000.0,-891,1015,1062,-1000000000.0,1000000000.0]],["coroaLat_D",[891,1000000000.0,1015,1062,-1000000000.0,1000000000.0]],["corInfFr",[-1000000000.0,1000000000.0,963,1015,0,1000000000.0],[[1,0,1,-647],[-1,0,1,-647]]],["corInfLat_E",[-1000000000.0,-891,963,1015,-1000000000.0,1000000000.0]],["corInfLat_D",[891,1000000000.0,963,1015,-1000000000.0,1000000000.0]],["costas",[-891,891,-1000000000.0,1062,-1000000000.0,-300]],["latM_E",[-1000000000.0,-885,148,1062,-1000000000.0,240]],["latM_D",[885,1000000000.0,148,1062,-1000000000.0,240]],["losango",[-215,205,143,264,228,1000000000.0],[[0.0,1.0,0,138.0],[-0.65395,0.75653,0,14.41378],[-0.71984,-0.69414,0,-282.70037],[0.0,-1.0,0,-259.0],[0.67627,-0.73665,0,-290.69581],[0.61145,0.79129,0,22.13368]]],["mExt_E",[-1000000000.0,-771,148,970,-1000000000.0,1000000000.0]],["mExt_D",[771,1000000000.0,148,970,-1000000000.0,1000000000.0]],["tSup",[-771,771,857,963,-1000000000.0,1000000000.0]],["tInf",[-771,771,148,272,-1000000000.0,1000000000.0]],["mInt_E",[-410,-282,272,857,-1000000000.0,1000000000.0]],["mInt_D",[282,410,272,857,-1000000000.0,1000000000.0]],["almL_E",[-771,-410,272,857,-1000000000.0,1000000000.0]],["almL_D",[410,771,272,857,-1000000000.0,1000000000.0]],["almC",[-282,282,272,857,-1000000000.0,1000000000.0]],["rodFr",[-1000000000.0,1000000000.0,-1000000000.0,148,0,1000000000.0],[[1,0,1,-649],[-1,0,1,-649]]],["rodLat_E",[-1000000000.0,0,-1000000000.0,148,-1000000000.0,1000000000.0]],["rodLat_D",[0,1000000000.0,-1000000000.0,148,-1000000000.0,1000000000.0]]];

  // ---------- 2. Trabalhador: divide a malha e estica (roda fora da tela, a página não trava) ----------
  function workerMain() {
    self.onmessage = e => {
      const { pos, nor, uv, idx, rules, S } = e.data;
      const nv = pos.length / 3;
      let ymin = Infinity; for (let i = 1; i < pos.length; i += 3) if (pos[i] < ymin) ymin = pos[i];
      const P = new Float32Array(pos.length);
      for (let i = 0; i < nv; i++) { P[i * 3] = pos[i * 3] * S; P[i * 3 + 1] = (pos[i * 3 + 1] - ymin) * S; P[i * 3 + 2] = pos[i * 3 + 2] * S; }
      const R = rules.map(([p, b, pl]) => {
        const planes = [];
        if (b[0] > -1e8) planes.push([1, 0, 0, b[0]]); if (b[1] < 1e8) planes.push([-1, 0, 0, -b[1]]);
        if (b[2] > -1e8) planes.push([0, 1, 0, b[2]]); if (b[3] < 1e8) planes.push([0, -1, 0, -b[3]]);
        if (b[4] > -1e8) planes.push([0, 0, 1, b[4]]); if (b[5] < 1e8) planes.push([0, 0, -1, -b[5]]);
        if (pl) for (const q of pl) planes.push(q);
        return { p, planes };
      });
      const ids = [...new Set(rules.map(r => r[0]))];
      const pid = Object.fromEntries(ids.map((id, i) => [id, i]));
      const buckets = ids.map(() => ({ tri: [], poly: [] }));
      const vert = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1], i];
      const sd = (v, q) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2] - q[3];
      function clip(poly, q) {   // [parte com sd >= 0, parte com sd < 0]
        const ins = [], out = [], n = poly.length;
        for (let i = 0; i < n; i++) {
          const a = poly[i], b = poly[(i + 1) % n], da = sd(a, q), db = sd(b, q);
          if (da >= 0) ins.push(a); else out.push(a);
          if ((da >= 0) !== (db >= 0)) {
            const t = da / (da - db), c = new Array(9);
            for (let k = 0; k < 8; k++) c[k] = a[k] + (b[k] - a[k]) * t;
            c[8] = -1; ins.push(c); out.push(c);
          }
        }
        return [ins.length >= 3 ? ins : null, out.length >= 3 ? out : null];
      }
      const nt = idx.length / 3; let lost = 0;
      for (let t = 0; t < nt; t++) {
        if (t % 50000 === 0) self.postMessage({ progress: t / nt });
        const tri = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]];
        let ri = 0, done = false;
        // caminho rápido: triângulo inteiro dentro da primeira regra que o toca
        for (; ri < R.length; ri++) {
          const pl = R[ri].planes; let allIn = true, out = false;
          for (const q of pl) {
            let nin = 0;
            for (const i of tri) if (q[0] * P[i * 3] + q[1] * P[i * 3 + 1] + q[2] * P[i * 3 + 2] >= q[3]) nin++;
            if (nin === 0) { out = true; break; }
            if (nin < 3) allIn = false;
          }
          if (out) continue;
          if (allIn) { buckets[pid[R[ri].p]].tri.push(t); done = true; }
          break;
        }
        if (done) continue;
        // caminho exato: recorta o triângulo pelos planos da regra; o que sobra segue para as próximas
        let rem = [tri.map(vert)];
        for (; ri < R.length && rem.length; ri++) {
          const nrem = [];
          for (const poly of rem) {
            let cur = poly;
            for (const q of R[ri].planes) { if (!cur) break; const [a, b] = clip(cur, q); if (b) nrem.push(b); cur = a; }
            if (cur) buckets[pid[R[ri].p]].poly.push(cur);
          }
          rem = nrem;
        }
        lost += rem.length;
      }
      // esticamento por trechos lisos (mm)
      const DZ_MESA = 223.7, DZ_SAC = 50, DX = 1950 / 2 - 972.6, ZB = -342, ZR = -308.6;
      const SAC = new Set(['porta', 'corSac', 'pisoSac', 'tetoSac', 'latSac']), ALA = new Set(['baseAla', 'corAla', 'pratAla', 'misula', 'frisoAla', 'arcada']);
      const group = id => { const b = id.split('_')[0]; return SAC.has(b) ? 'sac' : ALA.has(b) ? 'ala' : b === 'costas' ? 'costas' : b === 'fundoRet' ? 'fundo' : 'mesa'; };
      const cl = v => (v < 0 ? 0 : v > 1 ? 1 : v);
      const out = {}, transfer = [];
      const stamp = new Int32Array(nv).fill(-1), remap = new Int32Array(nv);
      ids.forEach((id, k) => {
        if (id === 'ignorar') return;
        const bk = buckets[k]; if (!bk.tri.length && !bk.poly.length) return;
        const g = group(id), Pp = [], N = [], U = [], IX = [];
        const push = v => {
          let x = v[0], y = v[1], z = v[2], nx = v[3], ny = v[4], nz = v[5];
          const ax = Math.abs(x);
          x += Math.sign(x) * DX * cl((ax - 820) / 20);
          if (g === 'mesa') z += DZ_MESA * cl((v[2] + 60) / 200);
          else if (g === 'sac') z += DZ_SAC * cl((v[2] + 200) / 50);
          else if (g === 'costas') { z = ZB; nx = 0; ny = 0; nz = -1; }
          else if (g === 'fundo' && v[2] < -296) { z = ZR; nx = 0; ny = 0; nz = -1; }
          Pp.push(x, y, z); N.push(nx, ny, nz); U.push(v[6], v[7]);
          return Pp.length / 3 - 1;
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
        const o = { pos: new Float32Array(Pp), nor: new Float32Array(N), uv: new Float32Array(U), idx: new Uint32Array(IX) };
        out[id] = o; transfer.push(o.pos.buffer, o.nor.buffer, o.uv.buffer, o.idx.buffer);
      });
      self.postMessage({ done: true, out, lost, ignored: buckets[pid.ignorar].tri.length + buckets[pid.ignorar].poly.length }, transfer);
    };
  }

  // ---------- 3. Caminho de montagem (deslocamento na vista explodida, mm) ----------
  // Cada módulo sai na vertical (rodapé desce, tampo e retábulo sobem). Dentro dele cada peça sai pelo seu caminho:
  // entalhes para a frente, molduras e cornijas para cima ou para fora, laterais e paredes para os lados.
  // valores ajustados medindo quanto cada peça fica escondida atrás das outras (todas abaixo de 10%)
  const LAY = { rodY: -366, rodFz: 340, rodLx: 641, latX: 1071, costZ: -464, costY: 102, costX: 23, qz: 606, qmx: 796, qix: 54, qy: 12, alz: 640, almLx: 511, almLy: 0, almCy: 40, losz: 620, losy: 30, tampoY: 862, coroaZ: 832, coroaY: 90, corInfZ: 33, corInfY: -485, latCx: 174, corInfLx: 217, rodLy: 0, retY: 1050, retZ: -204, fundoZ: -858, fundoY: 180, alaX: 870, baseY: -49, baseZ: 84, frisoZ: 200, misZ: 200, misX: 120, pratY: 28, pratZ: 64, arcZ: 120, arcY: 57, corAY: 537, latMy: 256, sacY: 0, pisoSY: 47, pisoSZ: 203, latSX: 211, tetoSY: -37, tetoSZ: 159, corSY: 576, portaZ: 420, portaX: 229 };
  const MODULE = id => {
    const b = id.split('_')[0];
    if (/^rod/.test(b)) return 'rod';
    if (['tampo', 'coroaFr', 'coroaLat', 'corInfFr', 'corInfLat'].includes(b)) return 'tampo';
    if (['fundoRet', 'baseAla', 'frisoAla', 'misula', 'pratAla', 'arcada', 'corAla', 'porta', 'corSac', 'pisoSac', 'tetoSac', 'latSac'].includes(b)) return 'ret';
    return 'corpo';
  };
  function moduleVec(id) {
    const L = LAY, m = MODULE(id);
    return m === 'rod' ? [0, L.rodY, 0] : m === 'tampo' ? [0, L.tampoY, 0] : m === 'ret' ? [0, L.retY, L.retZ] : [0, 0, 0];
  }
  function ownVec(id) {
    const L = LAY, b = id.split('_')[0], s = id.endsWith('_E') ? -1 : 1;
    switch (b) {
      case 'rodFr': return [0, 0, L.rodFz];
      case 'rodLat': return [s * L.rodLx, L.rodLy, 0];
      case 'latM': return [s * L.latX, L.latMy, 0];
      case 'costas': return [L.costX, L.costY, L.costZ];
      case 'mExt': return [s * L.qmx, 0, L.qz];
      case 'mInt': return [s * L.qix, 0, L.qz];
      case 'tSup': return [0, L.qy, L.qz];
      case 'tInf': return [0, -L.qy, L.qz];
      case 'almL': return [s * L.almLx, L.almLy, L.alz];
      case 'almC': return [0, L.almCy, L.alz];
      case 'losango': return [0, L.losy, L.losz];
      case 'tampo': return [0, 0, 0];
      case 'coroaFr': return [0, L.coroaY, L.coroaZ];
      case 'corInfFr': return [0, L.corInfY, L.corInfZ];
      case 'coroaLat': return [s * L.latCx, L.coroaY, 0];
      case 'corInfLat': return [s * L.corInfLx, L.corInfY, 0];
      case 'fundoRet': return [0, L.fundoY, L.fundoZ];
      case 'baseAla': return [s * L.alaX, L.baseY, L.baseZ];
      case 'frisoAla': return [s * L.alaX, 0, L.frisoZ];
      case 'misula': return [s * (L.alaX + L.misX), 0, L.misZ];
      case 'pratAla': return [s * L.alaX, L.pratY, L.pratZ];
      case 'arcada': return [s * L.alaX, L.arcY, L.arcZ];
      case 'corAla': return [s * L.alaX, L.corAY, 0];
      case 'pisoSac': return [0, L.pisoSY, L.pisoSZ];
      case 'latSac': return [s * L.latSX, 0, 0];
      case 'tetoSac': return [0, L.tetoSY, L.tetoSZ];
      case 'corSac': return [0, L.corSY, 0];
      case 'porta': return [s * L.portaX, 0, L.portaZ];
    }
    return [0, 0, 0];
  }
  function explodeVec(id) { const a = moduleVec(id), b = ownVec(id); return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  // deslocamento da peça dentro do seu módulo: é o eixo de montagem desenhado
  const ALA_B = ['baseAla', 'frisoAla', 'misula', 'pratAla', 'arcada', 'corAla'];
  function localVec(id) { const v = new THREE.Vector3(...ownVec(id)); if (ALA_B.includes(id.split('_')[0])) v.x -= (id.endsWith('_E') ? -1 : 1) * LAY.alaX; return v.multiplyScalar(0.72); }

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

  async function fetchModel(onProgress) {
    // o modelo vai em 2 partes (o limite por arquivo é 32 MB); juntas, a impressão digital tem que bater com a do original
    const bufs = []; let got = 0;
    for (const url of PARTS) {
      const r = await fetch(url);
      if (!r.ok) throw new Error('Não achei ' + url + ' (' + r.status + ')');
      const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; bufs.push(value); got += value.length; onProgress && onProgress(got, TOTAL); }
    }
    const all = new Uint8Array(got); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
    onProgress && onProgress(-1, 0, 'Conferindo a impressão digital do modelo…');
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', all))].map(b => b.toString(16).padStart(2, '0')).join('');
    fingerprint = { ok: h === SHA, hash: h, bytes: got };
    return all.buffer;
  }
  let fingerprint = null, splitInfo = null;
  async function init(el, onProgress) {
    wrap = el;
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: false });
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
    camera = new THREE.PerspectiveCamera(22, 1, 10, 90000);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.12;
    controls.minDistance = 150; controls.maxDistance = 40000; controls.zoomSpeed = 1.1;
    controls.addEventListener('change', () => { dirty = true; });
    normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    lineMat = darkBack(new THREE.MeshLambertMaterial({ color: 0xffffff }), true);
    quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial(edgeShader));
    quadScene.add(quad);
    PROJ.parts.forEach(p => (p.mesh || []).forEach(m => (partOf[m] = p)));

    const buf = await fetchModel(onProgress);
    onProgress && onProgress(-1, 0, 'Abrindo o modelo…');
    const gltf = await new Promise((res, rej) => new THREE.GLTFLoader().parse(buf, '', res, rej));
    let src; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
    const G = src.geometry;
    onProgress && onProgress(-2, 0);
    // a divisão roda num trabalhador em segundo plano: a página continua respondendo
    const code = '(' + workerMain.toString() + ')()';
    const wk = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const res = await new Promise((resolve, reject) => {
      wk.onmessage = e => { if (e.data.progress != null) onProgress && onProgress(-2, e.data.progress); else resolve(e.data); };
      wk.onerror = e => reject(new Error(e.message || 'erro na divisão'));
      const pos = G.attributes.position.array, nor = G.attributes.normal.array, uv = G.attributes.uv.array, idx = G.index.array;
      wk.postMessage({ pos, nor, uv, idx, rules: RULES, S }, [pos.buffer, nor.buffer, uv.buffer, idx.buffer]);
    });
    wk.terminate();
    splitInfo = { lost: res.lost, ignored: res.ignored, pieces: Object.keys(res.out).length };
    const baseMat = src.material;
    baseMat.envMapIntensity = 0.6;
    let k = 0;
    for (const [id, o] of Object.entries(res.out)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(o.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(o.uv, 2));
      g.setIndex(new THREE.BufferAttribute(o.idx, 1));
      g.computeBoundingBox(); g.computeBoundingSphere();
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
    G.dispose();
    buildHardware();
    renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', pick);
    new ResizeObserver(resize).observe(el);
    resize();
    applyState();
    frameAll(true);
    loop();
    return { fingerprint, split: splitInfo };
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
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) { dirty = true; return; } // aba escondida: espera voltar a aparecer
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
      mat.emissive && mat.emissive.set(hi ? (style === 'tex' ? 0x5a2a06 : 0xff7a3a) : (style === 'line' ? 0x8c8c8c : 0x000000));
      if (style === 'line') mat.color.set(hi ? 0xffd9c2 : 0x7a7a7a);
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
      let d = (dir || camera.position.clone().sub(controls.target)).clone().normalize();
      if (!isFinite(d.x) || d.lengthSq() < 0.1) d = new THREE.Vector3(...DEF_DIR).normalize();
      const f = fitPose(d);
      camAnim = { from: camera.position.clone(), to: f.pos, tFrom: controls.target.clone(), tTo: f.target, t: instant ? 1 : 0 };
    };
    if (instant) go(); else setTimeout(go, 0);
  }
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
    for (const p of Object.values(pieces)) { saved.push([p, p.mesh.material, p.mesh.visible]); p.mesh.material = p.mats.id; if (only) p.mesh.visible = p === only; }
    const hv = hwGroup && hwGroup.visible; if (hwGroup) hwGroup.visible = false;
    renderer.setRenderTarget(rtId); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    if (hwGroup) hwGroup.visible = hv;
    renderer.readRenderTargetPixels(rtId, 0, 0, W, H, idBuf);
    renderer.setRenderTarget(null);
    for (const [p, m, v] of saved) { p.mesh.material = m; p.mesh.visible = v; }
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
    // instância preferida para o balão: a da direita, mais perto da câmera na vista padrão
    const id = (part.mesh || []).find(m => m.endsWith('_D'));
    const p = id && pieces[id];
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
    if (dirty && !busy && wrap.clientWidth > 0) { if (Math.abs(camera.aspect - wrap.clientWidth / wrap.clientHeight) > 0.01 || !isFinite(camera.aspect)) resize(); dirty = false; render(); }
  }

  // ---------- 9. Desenho de cada peça para as fichas (a própria malha, sozinha, vista de cima em 3/4) ----------
  // ---------- 10. Ferragens desenhadas (ampliadas), flutuando entre as peças que elas unem ----------
  // Não fazem parte do modelo: são desenhos à parte, como na prancha de referência.
  // pos = ponto da união com o móvel montado (mm); ax = sentido em que a ferragem entra; a = peça que ela atravessa
  // ou onde fica presa; b = peça que recebe (null = peça interna, que não existe na malha).
  const HW_SCALE = { F1: 3.4, F2: 3.4, F3: 3.6, F4: 3.8, F5: 2.4, F6: 2.2, F7: 2.4, F8: 2.4 };
  function hwJoints() {
    const J = [];
    for (const s of [-1, 1]) {
      const S_ = s < 0 ? '_E' : '_D', X = v => s * v;
      // F1 minifix: lateral da mesa no piso (peça interna) e frontal preso na lateral
      J.push({ t: 'F1', pos: [X(884), 160, 250], ax: [-s, 0, 0], a: 'latM' + S_, b: null, n: [0, 1, 0] });
      J.push({ t: 'F1', pos: [X(884), 160, -150], ax: [-s, 0, 0], a: 'latM' + S_, b: null, n: [0, 1, 0] });
      J.push({ t: 'F1', pos: [X(884), 600, 443], ax: [0, 0, 1], a: 'latM' + S_, b: 'mExt' + S_, n: [-s, 0, 0] });
      // F2 cavilhas: encaixes do quadro do frontal
      J.push({ t: 'F2', pos: [X(763), 907, 459], ax: [s, 0, 0], a: 'tSup', b: 'mExt' + S_ });
      J.push({ t: 'F2', pos: [X(763), 213, 459], ax: [s, 0, 0], a: 'tInf', b: 'mExt' + S_ });
      J.push({ t: 'F2', pos: [X(346), 279, 459], ax: [0, -1, 0], a: 'mInt' + S_, b: 'tInf' });
      J.push({ t: 'F2', pos: [X(346), 851, 459], ax: [0, 1, 0], a: 'mInt' + S_, b: 'tSup' });
      // F3 parafusos 4,0 × 40: rodapé lateral na travessa interna; alas no tampo, por baixo
      J.push({ t: 'F3', pos: [X(904), 74, 100], ax: [s, 0, 0], a: 'rodLat' + S_, b: null });
      J.push({ t: 'F3', pos: [X(560), 1092, -250], ax: [0, 1, 0], a: 'tampo', b: 'baseAla' + S_ });
      // F5 dobradiças de latão das portas do sacrário
      for (const y of [1250, 1470]) J.push({ t: 'F5', pos: [X(178), y, -60], ax: [0, 0, 1], a: 'porta' + S_, b: 'latSac' + S_, n: [s, 0, 0] });
      // F8 cantoneiras: saia do tampo na lateral da mesa (por dentro); retábulo na parede (atrás)
      J.push({ t: 'F8', pos: [X(870), 975, 100], ax: [0, 1, 0], a: 'latM' + S_, b: 'tampo', n: [-s, 0, 0] });
      J.push({ t: 'F8', pos: [X(560), 1560, -322], ax: [0, 0, -1], a: 'fundoRet', b: null, n: [0, 1, 0] });
    }
    // F4 parafuso 4,0 × 25 da cantoneira do tampo
    J.push({ t: 'F4', pos: [860, 990, -40], ax: [0, 1, 0], a: 'latM_D', b: 'tampo' });
    // F3 sacrário parafusado no tampo, por baixo
    J.push({ t: 'F3', pos: [0, 1092, -160], ax: [0, 1, 0], a: 'tampo', b: 'pisoSac' });
    // F6 fechadura de tambor na folha direita; F7 ferrolho por dentro da folha esquerda
    J.push({ t: 'F6', pos: [330, 1360, -40], ax: [0, 0, 1], a: 'porta_D', b: null, n: [1, 0, 0] });
    J.push({ t: 'F7', pos: [-300, 1530, -40], ax: [0, 0, 1], a: 'porta_E', b: null, n: [0, 1, 0] });
    return J;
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
    const g = new THREE.Group(), m = mats.metal, w = mats.wood, dk = mats.dark, br = mats.brass;
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
    if (t === 'F3' || t === 'F4') {
      const L = t === 'F3' ? 40 : 25;
      add(screwGeo(L, 4), m, 0, -L / 2, 0);
      add(new THREE.BoxGeometry(5.2, 0.6, 0.9), dk, 0, -L / 2 - 0.05, 0); add(new THREE.BoxGeometry(0.9, 0.6, 5.2), dk, 0, -L / 2 - 0.05, 0);
    } else if (t === 'F2') {
      const pr = [[0, 0], [3.3, 0], [4, 0.8]];
      for (let y = 3; y < 38; y += 2.5) pr.push([4, y - 1], [3.55, y - 0.4], [4, y + 0.2]);
      pr.push([4, 39.2], [3.3, 40], [0, 40]);
      add(lathe(pr), w, 0, -20, 0);
    } else if (t === 'F1') {
      const pr = [[0, -3.5], [2.2, -3.2], [3.5, -1.5], [3.5, 0.5], [2.2, 1.6], [2.6, 3], [2.6, 14], [3.1, 15]];
      for (let y = 17; y < 32; y += 1.6) pr.push([3, y - 0.8], [3.6, y]);
      pr.push([2, 33.5], [0, 34]);
      add(lathe(pr), m, 0, -17 + 3.5, 0);
      add(new THREE.CylinderGeometry(7.5, 7.5, 12.5, 22), m, 0, -17, 0, Math.PI / 2, 0);
      add(new THREE.BoxGeometry(11, 1.4, 1.6), dk, 0, -17, 6.3);
    } else if (t === 'F5') {
      // dobradiça de latão: duas abas com furos escareados e o nó (pino) no meio
      add(new THREE.CylinderGeometry(2.6, 2.6, 50, 16), br, 0, 0, 0);
      for (const sx of [-1, 1]) {
        add(new THREE.BoxGeometry(17, 50, 1.6), br, sx * 10, 0, 0);
        for (const y of [-16, 0, 16]) add(new THREE.CylinderGeometry(2.2, 1.2, 1.8, 12), dk, sx * 11, y, 0.4, Math.PI / 2, 0);
      }
    } else if (t === 'F6') {
      // fechadura de tambor: caixa, testa e cilindro com a fenda da chave
      add(new THREE.BoxGeometry(40, 32, 12), br, 0, 0, -6);
      add(new THREE.BoxGeometry(3, 40, 16), br, 21, 0, -6);
      add(new THREE.CylinderGeometry(9, 9, 20, 22), br, 0, 0, 6, Math.PI / 2, 0);
      add(new THREE.BoxGeometry(2, 9, 1.5), dk, 0, 0, 16.2);
    } else if (t === 'F7') {
      // ferrolho: chapa, guias e o trinco com a bolinha
      add(new THREE.BoxGeometry(18, 55, 2), br, 0, 0, 0);
      add(new THREE.CylinderGeometry(3.2, 3.2, 70, 14), br, 0, 8, 5);
      add(new THREE.SphereGeometry(5, 14, 10), br, 9, -12, 5);
      for (const y of [-16, 20]) add(new THREE.BoxGeometry(12, 6, 8), br, 0, y, 3);
    } else if (t === 'F8') {
      // cantoneira em L com furos
      add(new THREE.BoxGeometry(20, 40, 2.5), m, 0, 20, 0);
      add(new THREE.BoxGeometry(20, 2.5, 40), m, 0, 0, 20);
      for (const [x, y, z, rx] of [[0, 14, 1.4, Math.PI / 2], [0, 30, 1.4, Math.PI / 2], [0, 1.4, 14, 0], [0, 1.4, 30, 0]]) add(new THREE.CylinderGeometry(2.4, 2.4, 1, 12), dk, x, y, z, rx, 0);
    }
    return g;
  }
  let hwGroup = null, hwItems = [], hwOn = true;
  function buildHardware() {
    hwGroup = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xb9bdc1, metalness: 0.55, roughness: 0.38 });
    const wood = new THREE.MeshStandardMaterial({ color: 0xd9b47c, metalness: 0, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3c4045, metalness: 0.3, roughness: 0.6 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.6, roughness: 0.35 });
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
      if (wrap.querySelector('.legend') && (() => { const r = wrap.querySelector('.legend').getBoundingClientRect(), w = wrap.getBoundingClientRect(); return p[0] > r.left - w.left - 30 && p[1] > r.top - w.top - 30; })()) continue;
      const sc = p[0] * 0.6 + p[1];
      if (!best[h.j.t] || sc > best[h.j.t].sc) best[h.j.t] = { p, sc };
    }
    let s = '';
    const W = wrap.clientWidth, H = wrap.clientHeight, wr = wrap.getBoundingClientRect();
    // caixas por cima do desenho (legenda, dica, cartões): o balão F não pode cair nelas
    const boxes = [...wrap.querySelectorAll('.legend,.hint,.stepbar,.pcard,.tblock')].filter(el => el.offsetWidth && !el.hidden).map(el => { const r = el.getBoundingClientRect(); return [r.left - wr.left - 18, r.top - wr.top - 15, r.right - wr.left + 18, r.bottom - wr.top + 15]; });
    const inBox = (x, y) => boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]);
    const cand = [[36, 30], [-36, 30], [36, -30], [-36, -30], [52, 0], [-52, 0], [0, 44], [0, -44], [60, 40], [-60, 40], [60, -40], [-60, -40]];
    for (const [t, { p }] of Object.entries(best)) {
      let x = p[0] + 36, y = p[1] + 30;
      for (const c of cand) {
        const cx = p[0] + c[0], cy = p[1] + c[1];
        if (cx < 16 || cy < 13 || cx > W - 16 || cy > H - 13 || inBox(cx, cy)) continue;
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
      ps.forEach(p => { p.mesh.visible = true; p.mesh.position.set(0, 0, 0); p.mesh.material = p.mats.tex; p.mats.tex.emissive.set(0); box0.union(p.geo.boundingBox); });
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

  let isolatedPart = null;
  return {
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
      isolated = part && part.mesh && part.mesh.length ? [part.mesh.find(m => m.endsWith('_D') && pieces[m]) || part.mesh.find(m => pieces[m])].filter(Boolean) : null;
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
    pieces, occlusion, cam: () => ({ pos: camera.position.toArray(), target: controls.target.toArray() }), debug: () => ({ split: splitInfo, fingerprint, n: Object.keys(pieces).length, tris: Object.fromEntries(Object.entries(pieces).map(([k, p]) => [k, p.geo.index.count / 3])) }),
    redraw() { dirty = true; },
    snapshot() { render(); return renderer.domElement.toDataURL('image/jpeg', 0.85); }
  };
})();
