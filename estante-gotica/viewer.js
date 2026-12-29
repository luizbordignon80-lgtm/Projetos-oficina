/* Visualizador 3D: carrega o GLB original (conferindo a impressão digital), divide a própria malha em peças
   (recorte exato dos triângulos pelos planos das divisas, num trabalhador em segundo plano), fecha cada peça com a face
   de corte, e desenha a vista explodida com contorno, balões, eixos e ferragens. Altura e largura numa escala só;
   a fundura foi encurtada (DEEP) apenas nos trechos lisos, sem mexer em moldura nem entalhe. */
window.Viewer = (() => {
  // ---------- 1. Escala e divisas ----------
  const S = 2200 / 1.9037100076675415;      // mm por unidade do modelo: a estante inteira fica com 2200 mm de altura
  const SHA = '59c91677f096ff41fb5a2efc1ce8ae89acc720af8d4ebcf1f15e81efd70cf229';
  const PARTS = Array.from({ length: 8 }, (_, i) => `glb/estante-${String(i + 1).padStart(2, '0')}.bin`), TOTAL = 30346356;
  const { RULES, FACES, OFF } = window.DIV; // divisas e faces de corte (divisas.js)
  // Fundura: de 519 para 472, só nos trechos lisos. [distância da parede no modelo, distância da parede no móvel]
  const DEEP = [[0, 0], [59, 26], [106, 73], [119, 79], [314, 275], [333.5, 286.5], [519, 472]], Z0 = 259.5, Z1 = 236;

  // ---------- 2. Trabalhador: divide a malha e estica (roda fora da tela, a página não trava) ----------
  function workerMain() {
    self.onmessage = e => {
      const { pos, nor, uv, idx, rules, S, OFF, DEEP, Z0, Z1 } = e.data;
      const nv = pos.length / 3;
      const P = new Float32Array(pos.length);
      for (let i = 0; i < nv; i++) { P[i * 3] = (pos[i * 3] - OFF[0]) * S; P[i * 3 + 1] = (pos[i * 3 + 1] - OFF[1]) * S; P[i * 3 + 2] = (pos[i * 3 + 2] - OFF[2]) * S; }
      const seg = z => { const d = z + Z0; let i = 1; while (i < DEEP.length - 1 && d > DEEP[i][0]) i++; const [a, b] = DEEP[i - 1], [c, e] = DEEP[i], m = (e - b) / (c - a); return [b + (d - a) * m - Z1, m]; };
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
      const areaOf = q => { let ax = 0, ay = 0, az = 0; for (let i = 1; i < q.length - 1; i++) { const u = [q[i][0] - q[0][0], q[i][1] - q[0][1], q[i][2] - q[0][2]], v = [q[i + 1][0] - q[0][0], q[i + 1][1] - q[0][1], q[i + 1][2] - q[0][2]]; ax += u[1] * v[2] - u[2] * v[1]; ay += u[2] * v[0] - u[0] * v[2]; az += u[0] * v[1] - u[1] * v[0]; } return Math.hypot(ax, ay, az) / 2; };
      const nt = idx.length / 3; let lost = 0, lostArea = 0;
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
        let rem = [tri.map(vert)], got = null;
        for (; ri < R.length && rem.length; ri++) {
          const nrem = [];
          for (const poly of rem) {
            let cur = poly;
            for (const q of R[ri].planes) { if (!cur) break; const [a, b] = clip(cur, q); if (b) nrem.push(b); cur = a; }
            if (cur && areaOf(cur) > 1e-4) buckets[got = pid[R[ri].p]].poly.push(cur);   // lasca sem área, em cima da divisa, não entra na peça
          }
          rem = nrem;
        }
        for (const q of rem) {   // lasca sem área (arredondamento na divisa) não é sobra
          if (got != null) { buckets[got].poly.push(q); continue; }   // lasca de um triângulo que já tem dono fica com ele
          const ar = areaOf(q); lostArea += ar; if (ar > 0.001) lost++;
        }
      }
      const out = {}, transfer = [];
      const stamp = new Int32Array(nv).fill(-1), remap = new Int32Array(nv);
      ids.forEach((id, k) => {
        if (id === 'baixo') return;   // tampa de baixo do modelo: no móvel de verdade é aberto
        const bk = buckets[k]; if (!bk.tri.length && !bk.poly.length) return;
        const Pp = [], N = [], U = [], IX = [];
        const push = v => { const [z, m] = seg(v[2]), nz = v[5] / m, l = Math.hypot(v[3], v[4], nz) || 1; Pp.push(v[0], v[1], z); N.push(v[3] / l, v[4] / l, nz / l); U.push(v[6], v[7]); return Pp.length / 3 - 1; };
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
      self.postMessage({ done: true, out, lost, lostArea }, transfer);
    };
  }

  // ---------- 3. Caminho de montagem (deslocamento na vista explodida, mm) ----------
  // [para fora do meio, para cima, para a frente]. Ajustado medindo quanto cada peça fica escondida atrás das outras.
  const LAY = window.LAYOUT;
  const base = id => id.replace(/_[DE]$/, ''), sgn = id => (/_D$/.test(id) || id === 'mjD' ? 1 : /_E$/.test(id) || id === 'mjE' ? -1 : 0);
  function ownVec(id) { const v = LAY[base(id)] || LAY[base(id).replace(/\d$/, '')] || [0, 0, 0], s = sgn(id); return [v[0] * s, v[1], v[2]]; }
  const explodeVec = ownVec;
  // eixo de montagem desenhado: o caminho da peça até o lugar dela
  function localVec(id) { return new THREE.Vector3(...ownVec(id)); }
  // caixa da medida final (mm, no lugar), para as cotas da peça isolada
  function finalBox(id) {
    const q = PROJ.BOX[base(id)] || PROJ.BOX[base(id).replace(/\d$/, '')], s = sgn(id);
    if (!q) return pieces[id] ? pieces[id].geo.boundingBox.clone() : new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1));
    const x = s < 0 ? [-q[1], -q[0]] : [q[0], q[1]];
    return new THREE.Box3(new THREE.Vector3(x[0], q[2], q[4] - Z1), new THREE.Vector3(x[1], q[3], q[5] - Z1));
  }

  // ---------- 5. Cena ----------
  let rtNormalF, NF = null, renderer, scene, camera, controls, wrap, svg, rtColor, rtNormal, quad, quadScene, quadCam, normalMat, lineMat;
  const pieces = {};           // id -> {mesh, geo, center, vec, mats}
  const byK = {};              // código de cor no passe de identificação -> peça
  let style = 'tex', explodeT = 1, explodeTo = 1, refit = false, stepState = null, stepT = 1, isolated = null, balloonsOn = true, axesOn = true, hoverIds = null, dirty = true;
  let partOf = {}, onPickCb = () => {};
  const tmpV = new THREE.Vector3();

  // Traço: profundidade e direção das faces são desenhadas com o dobro da resolução; o contorno de fora sai mais
  // grosso que as linhas de dentro, e cada ponto da tela é a média de 4 (linha fina e sem serrilhado).
  const edgeShader = {
    uniforms: { tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2() }, out1: { value: new THREE.Vector2() },
      cNear: { value: 1 }, cFar: { value: 1 }, mmpx: { value: 0.001 }, bg: { value: new THREE.Color() }, ink: { value: new THREE.Color('#14150f') }, rin: { value: 1 }, rout: { value: 2 }, aa: { value: 1 }, strength: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tColor, tNormal, tDepth; uniform vec2 res, out1; uniform float cNear, cFar, mmpx, rin, rout, aa, strength; uniform vec3 bg, ink; varying vec2 vUv;
      float lin(float d){ float z = d * 2. - 1.; return 2. * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
      float edge(vec2 uv){
        float d0 = texture2D(tDepth, uv).x; bool b0 = d0 >= 1.;
        vec2 q = rout / res; vec2 k = q * 0.7071;
        bool o = false;
        o = o || ((texture2D(tDepth, uv + vec2(q.x, 0.)).x >= 1.) != b0); o = o || ((texture2D(tDepth, uv - vec2(q.x, 0.)).x >= 1.) != b0);
        o = o || ((texture2D(tDepth, uv + vec2(0., q.y)).x >= 1.) != b0); o = o || ((texture2D(tDepth, uv - vec2(0., q.y)).x >= 1.) != b0);
        o = o || ((texture2D(tDepth, uv + k).x >= 1.) != b0); o = o || ((texture2D(tDepth, uv - k).x >= 1.) != b0);
        o = o || ((texture2D(tDepth, uv + vec2(k.x, -k.y)).x >= 1.) != b0); o = o || ((texture2D(tDepth, uv + vec2(-k.x, k.y)).x >= 1.) != b0);
        if (o) return 1.;
        if (b0) return 0.;
        float l0 = lin(d0), thr = l0 * mmpx * rin * 5. + 1.2, e = 0.;
        vec2 p = rin / res, m = p * 0.7071; vec2 of[4]; of[0] = vec2(p.x, 0.); of[1] = vec2(0., p.y); of[2] = m; of[3] = vec2(m.x, -m.y);
        for (int i = 0; i < 4; i++) {
          float a = texture2D(tDepth, uv + of[i]).x, b = texture2D(tDepth, uv - of[i]).x;
          if (a >= 1. || b >= 1.) continue;
          e = max(e, smoothstep(thr, thr * 1.8, abs(lin(a) + lin(b) - 2. * l0)));
          vec3 na = texture2D(tNormal, uv + of[i]).xyz * 2. - 1., nb = texture2D(tNormal, uv - of[i]).xyz * 2. - 1.;
          e = max(e, 0.8 * smoothstep(0.32, 0.62, 1. - dot(normalize(na), normalize(nb))));
        }
        return e;
      }
      void main(){
        float e;
        if (aa > .5) e = .25 * (edge(vUv + vec2(.125, .375) * out1) + edge(vUv + vec2(-.375, .125) * out1) + edge(vUv + vec2(.375, -.125) * out1) + edge(vUv + vec2(-.125, -.375) * out1));
        else e = edge(vUv);
        vec4 col = texture2D(tColor, vUv);
        vec3 base = mix(bg, pow(max(col.rgb, vec3(0.)) / max(col.a, .001), vec3(1. / 2.2)), col.a);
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

  // baixa um pedaço; se a internet falhar ou ficar 20 s parada, tenta de novo (até 6 vezes)
  async function fetchPart(url, onBytes) {
    for (let n = 0; ; n++) {
      const ac = new AbortController(); let idle, got = 0; const watch = () => { clearTimeout(idle); idle = setTimeout(() => ac.abort(), 20000); };
      try {
        watch();
        const r = await fetch(url, { signal: ac.signal });
        if (!r.ok) throw new Error('faltou ' + url + ' (' + r.status + ')');
        const rd = r.body.getReader(), bufs = [];
        for (;;) { const { done, value } = await rd.read(); if (done) break; watch(); bufs.push(value); got += value.length; onBytes(value.length); }
        clearTimeout(idle);
        const out = new Uint8Array(got); let o = 0; for (const b of bufs) { out.set(b, o); o += b.length; }
        return out;
      } catch (e) {
        clearTimeout(idle); onBytes(-got);
        if (n >= 5) throw new Error('A internet falhou no meio do carregamento.');
        await new Promise(ok => setTimeout(ok, 600 * (n + 1)));
      }
    }
  }
  async function fetchModel(onProgress) {
    // o modelo vai em 8 pedaços, 3 de cada vez; juntos, têm que ser iguais ao arquivo original
    const bufs = new Array(PARTS.length); let got = 0, next = 0;
    const lane = async () => { while (next < PARTS.length) { const i = next++; bufs[i] = await fetchPart(PARTS[i], n => { got += n; onProgress && onProgress(got, TOTAL); }); } };
    await Promise.all([lane(), lane(), lane()]);
    const all = new Uint8Array(got); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; }
    onProgress && onProgress(-1, 0, 'Conferindo se é o seu arquivo original…');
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

    const facesReq = fetchPart('glb/faces.bin', () => {}).then(b => b.buffer);
    facesReq.catch(() => {});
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
      wk.postMessage({ pos, nor, uv, idx, rules: RULES, S, OFF, DEEP, Z0, Z1 }, [pos.buffer, nor.buffer, uv.buffer, idx.buffer]);
    });
    wk.terminate();
    const faces = new Uint16Array(await facesReq);
    splitInfo = { lost: res.lost, lostArea: res.lostArea, pieces: Object.keys(res.out).length };
    const baseMat = src.material;
    baseMat.metalness = 0; baseMat.metalnessMap = null; baseMat.roughness = 0.75; baseMat.roughnessMap = null;
    // cor da madeira aparelhada na face de corte
    const capMat = { cedro: new THREE.MeshStandardMaterial({ color: 0xb4714c, roughness: 0.85 }), chapa: new THREE.MeshStandardMaterial({ color: 0xc99a68, roughness: 0.85 }) };
    let k = 0;
    for (const [id, o] of Object.entries(res.out)) {
      const g = new THREE.BufferGeometry();
      const [f0, fn] = FACES[id] || [0, 0], nv = o.pos.length / 3, ni = o.idx.length;
      const pos = new Float32Array((nv + fn) * 3), nor = new Float32Array((nv + fn) * 3), uv = new Float32Array((nv + fn) * 2), ix = new Uint32Array(ni + fn);
      pos.set(o.pos); nor.set(o.nor); uv.set(o.uv); ix.set(o.idx);
      for (let i = 0; i < fn; i++) { const q = f0 + i * 3, w = (nv + i) * 3; pos[w] = faces[q] / 59 - 550; pos[w + 1] = faces[q + 1] / 29.7 - 5; pos[w + 2] = faces[q + 2] / 130 - 250; }
      for (let i = 0; i < fn; i += 3) {
        const a = (nv + i) * 3, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2];
        const X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, l = Math.hypot(X, Y, Z) || 1;
        for (let j = 0; j < 9; j += 3) { nor[a + j] = X / l; nor[a + j + 1] = Y / l; nor[a + j + 2] = Z / l; }
      }
      for (let i = 0; i < fn; i++) ix[ni + i] = nv + i;
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(ix, 1));
      g.addGroup(0, ni, 0); g.addGroup(ni, fn, 1);
      g.computeBoundingBox(); g.computeBoundingSphere();
      const texMat = [baseMat.clone(), (partOf[id] && /^S/.test(partOf[id].mat) ? capMat.chapa : capMat.cedro).clone()];
      const lm = lineMat.clone(); lm.onBeforeCompile = lineMat.onBeforeCompile; lm.customProgramCacheKey = lineMat.customProgramCacheKey;
      const idMat = new THREE.MeshBasicMaterial({ color: new THREE.Color((k + 1) / 255, 0, 0), side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.Mesh(g, texMat);
      mesh.userData.id = id;
      scene.add(mesh);
      const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
      pieces[id] = { id, k, mesh, geo: g, center: c, vec: new THREE.Vector3(...explodeVec(id)), box: finalBox(id), local: localVec(id), mats: { tex: texMat, line: lm, id: idMat }, offset: new THREE.Vector3(), part: partOf[id] };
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
    const SS = W * H > 3.4e6 ? 1.5 : 2, NW = Math.floor(W * SS), NH = Math.floor(H * SS);
    rtNormal = new THREE.WebGLRenderTarget(NW, NH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    rtNormal.depthTexture = new THREE.DepthTexture(NW, NH); rtNormal.depthTexture.type = THREE.UnsignedIntType;
    rtNormalF && rtNormalF.dispose(); rtNormalF = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    rtNormalF.depthTexture = new THREE.DepthTexture(W, H); rtNormalF.depthTexture.type = THREE.UnsignedIntType;
    const lens = (ss, w2, h2) => ({ w: w2, h: h2, rin: Math.max(1, 0.42 * pr * ss), rout: Math.max(1.4, 0.72 * pr * ss), mm: 2 * Math.tan(camera.fov * Math.PI / 360) / h2 });
    NF = { fine: lens(SS, NW, NH), fast: lens(1, W, H) };
    const u = quad.material.uniforms; u.res.value.set(NW, NH); u.out1.value.set(1 / W, 1 / H); u.rin.value = Math.max(1, 0.42 * pr * SS); u.rout.value = Math.max(1.4, 0.72 * pr * SS); u.mmpx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / NH;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    dirty = true;
  }

  // afastamento de uma peça num passo: 'out' para fora, no lado dela, e 'y' na altura
  function sideVec(id, out, y, front = 0) { return [sgn(id) * out, y, front]; }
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
      if (stepState && hi && stepState.vec && !isolated) p.offset.set(...stepState.vec).multiplyScalar(f);
      else if (stepState && stepState.mv && (stepState.mv[p.id] || stepState.mv[base(p.id)]) && !isolated) p.offset.set(...sideVec(p.id, ...(stepState.mv[p.id] || stepState.mv[base(p.id)]))).multiplyScalar(f); else p.offset.copy(p.vec).multiplyScalar(f);
      p.mesh.position.copy(p.offset);
      const mat = p.mats[style];
      p.mesh.material = mat;
      // traço preto: face quase branca com sombreado leve (emissivo cinza + cor cinza), como em ref. de linha
      for (const m of [].concat(mat)) m.emissive && m.emissive.set(hi ? (style === 'tex' ? 0x5a2a06 : 0xff7a3a) : (style === 'line' ? 0x8c8c8c : 0x000000));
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
  const shift = { x: 0, y: 0 };   // quanto a imagem anda na tela (px), para a peça isolada ficar no espaço livre ao lado do cartão
  const DEF_DIR = [0.305, 0.36, 0.882];
  // Enquadramento pela projeção real dos cantos das peças: ocupa o palco com margens para os balões
  // e deixa livre o canto do título.
  function fitPose(dir) {
    const pts = [];
    for (const p of Object.values(pieces)) if (p.mesh.visible) {
      const b = p.geo.boundingBox;
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).add(p.offset));
    }
    const box = visibleBox(), target = new THREE.Vector3(), sz = new THREE.Vector3(); box.getCenter(target); box.getSize(sz);
    const cam = camera.clone(); cam.clearViewOffset(); cam.updateProjectionMatrix();
    const W = wrap.clientWidth, H = wrap.clientHeight, th = Math.tan(cam.fov * Math.PI / 360);
    // peça isolada leva cotas em volta: margem maior
    const iso = isolated ? 2.2 : 1;
    const ml = isolated ? Math.min(92, W * 0.24) : Math.min(46, W * 0.05), mr = isolated ? Math.min(76, W * 0.2) : ml, og = isolated ? Math.min(84, W * 0.09) : 14, mt = Math.min(30, H * 0.04) * iso, mb = Math.min(30, H * 0.04) * iso;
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
    const EDG = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) EDG.push([a, a | b]);
    const more = () => { if (!stepState) return []; const o = []; for (let i = 0; i < ext.sp.length; i += 8) for (const [a, b] of EDG) for (const t of [0.25, 0.5, 0.75]) { const A = ext.sp[i + a], B = ext.sp[i + b]; o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } return o; };
    const hits = () => ext.sp.concat(more()).some(([x, y]) => obst.some(o => x > o[0] && x < o[2] && y > o[1] && y < o[3]));
    // retângulos candidatos (px): palco inteiro, abaixo das caixas de cima, acima das de baixo, entre elas
    const topO = obst.filter(o => (o[1] + o[3]) / 2 < H / 2), botO = obst.filter(o => (o[1] + o[3]) / 2 >= H / 2);
    const yT = topO.length ? Math.max(...topO.map(o => o[3])) : mt, yB = botO.length ? Math.min(...botO.map(o => o[1])) : H - mb;
    const rects = [[ml, mt, W - mr, H - mb], [ml, Math.max(mt, yT), W - mr, H - mb], [ml, mt, W - mr, Math.min(H - mb, yB)], [ml, Math.max(mt, yT), W - mr, Math.min(H - mb, yB)]]
      .filter(r => r[3] - r[1] > H * 0.3);
    // cartão alto do lado direito: usa só o espaço livre à esquerda, com lugar para as cotas
    for (const o of obst) if (isolated && o[3] - o[1] > H * 0.5 && o[0] > W * 0.3) rects.splice(0, rects.length, [ml, mt, o[0] - og, H - mb]);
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
    if (isolated) {
      // o eixo de giro é o meio da peça; o deslocamento até o lugar livre vai na imagem, não na câmera
      const c = visibleBox().getCenter(new THREE.Vector3());
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld();
      const p = c.clone().project(cam);
      return { pos: c.clone().addScaledVector(dir, dist), target: c, sx: p.x * W / 2, sy: -p.y * H / 2 };
    }
    return { pos: target.clone().addScaledVector(dir, dist), target, sx: 0, sy: 0 };
  }
  function frameFit(dir, instant) {
    // adiado um instante: o app cria o cartão da peça / a barra do passo logo depois de chamar o visualizador
    const go = () => {
      let d = (dir || camera.position.clone().sub(controls.target)).clone().normalize();
      if (!isFinite(d.x) || d.lengthSq() < 0.1) d = new THREE.Vector3(...DEF_DIR).normalize();
      const f = fitPose(d);
      camAnim = { from: camera.position.clone(), to: f.pos, tFrom: controls.target.clone(), tTo: f.target, s: [shift.x, shift.y, f.sx, f.sy], t: instant ? 1 : 0 };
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
  let rtId = null, idBuf = null, idW = 0, idH = 0, lastIds = null, lastD = null;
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
    lastIds = g.slice();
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
    if (hwGroup && hwGroup.visible) for (const h of hwItems) if (h.obj.visible) {
      const p = proj(h.obj.position), R = 4;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = ((p[0] / S) | 0) + dx, y = ((p[1] / S) | 0) + dy; if (x >= 0 && y >= 0 && x < GW && y < GH && dx * dx + dy * dy <= R * R && !occ[y * GW + x]) occ[y * GW + x] = 1; }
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
    lastD = D;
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
    // instância preferida para o balão: a primeira da lista da peça (a da frente)
    const p = pieces[(part.mesh || [])[0]];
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
    if (l < 9) return '';   // vista de topo: a medida some de frente para o olho
    const tw = 7 + Math.abs(nx) * String(label).length * 3.9 + Math.abs(ny) * 7, mx = (a1[0] + b1[0]) / 2 + nx * tw, my = (a1[1] + b1[1]) / 2 + ny * tw;
    return `<g class="dim"><path d="M${A[0]},${A[1]} L${a1[0] + nx * 5},${a1[1] + ny * 5} M${B[0]},${B[1]} L${b1[0] + nx * 5},${b1[1] + ny * 5} M${a1[0]},${a1[1]} L${b1[0]},${b1[1]} ${arr(b1, 1)} ${arr(a1, -1)}"/>` +
      `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}">${esc(label)}</text></g>`;
  }
  function drawDims() {
    if (!isolated || !isolatedPart) return '';
    const part = isolatedPart, p = pieces[isolated[0]];
    if (!p) return '';
    const bb = p.box, s = new THREE.Vector3(); bb.getSize(s);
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
    out += dimLine(V(xs, ys, mn.z), V(xs, ys, mx.z), lab.z + ' mm', V(xs > (mn.x + mx.x) / 2 ? 1 : -1, -0.5, 0), 22);
    // a altura vai na quina que aparece mais à esquerda na tela: fica fora da peça
    const qx = [[mn.x, mn.z], [mn.x, mx.z], [mx.x, mn.z], [mx.x, mx.z]].map(([x, z]) => [proj(V(x, (mn.y + mx.y) / 2, z))[0], x, z]).sort((a, b) => a[0] - b[0])[0];
    out += dimLine(V(qx[1], mn.y, qx[2]), V(qx[1], mx.y, qx[2]), lab.y + ' mm', V(qx[1] - (mn.x + mx.x) / 2, 0, qx[2] - (mn.z + mx.z) / 2), 24);
    return out;
  }

  function drawAxes() {
    // eixo de montagem: traço-ponto do lugar da peça na explosão até onde ela encaixa no seu grupo
    if (!axesOn || isolated) return '';
    let s = '';
    for (const p of Object.values(pieces)) {
      if (!p.mesh.visible) continue;
      const d = stepState ? p.offset : p.local.clone().multiplyScalar(explodeT);
      if (d.lengthSq() < 20 * 20) continue;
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
  let fine = true, wasFast = false, movedLast = false;
  function render() {
    const u = quad.material.uniforms;
    u.cNear.value = camera.near; u.cFar.value = camera.far;
    u.bg.value.set(style === 'tex' ? '#dedfd3' : '#ffffff');
    u.strength.value = style === 'tex' ? 0.86 : 1; u.aa.value = fine ? 1 : 0;
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
    scene.overrideMaterial = normalMat;
    const rtN = fine ? rtNormal : rtNormalF, L = fine ? NF.fine : NF.fast; u.res.value.set(L.w, L.h); u.rin.value = L.rin; u.rout.value = L.rout; u.mmpx.value = L.mm;
    renderer.setRenderTarget(rtN); renderer.render(scene, camera);
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    u.tColor.value = rtColor.texture; u.tNormal.value = rtN.texture; u.tDepth.value = rtN.depthTexture;
    renderer.render(quadScene, quadCam);
    annotate();
  }
  let lastT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.4, ((now || 0) - lastT) / 1000 || 0.016); lastT = now || 0;
    if (stepState && stepT < 1) { stepT = Math.min(1, stepT + dt / 1.8); applyState(); }
    if (explodeT !== explodeTo) {
      const d = explodeTo - explodeT, st = dt * 1.6;
      explodeT = Math.abs(d) <= st ? explodeTo : explodeT + Math.sign(d) * st;
      applyState();
      if (explodeT === explodeTo && refit) { refit = false; frameAll(); }
    }
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + dt * 3.2);
      const e = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.from, camAnim.to, e);
      controls.target.lerpVectors(camAnim.tFrom, camAnim.tTo, e);
      if (camAnim.s) { const [a, b, c, d] = camAnim.s; shift.x = a + (c - a) * e; shift.y = b + (d - b) * e; }
      if (camAnim.t >= 1) camAnim = null;
      dirty = true;
    }
    // ajusta near/far ao tamanho da cena para precisão de profundidade
    const dist = camera.position.distanceTo(controls.target);
    camera.near = Math.max(5, dist * 0.05); camera.far = dist * 6 + 4000;
    if (Math.abs(shift.x) + Math.abs(shift.y) > 0.5 && wrap.clientWidth) camera.setViewOffset(wrap.clientWidth, wrap.clientHeight, -shift.x, -shift.y, wrap.clientWidth, wrap.clientHeight);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    controls.update();
    if (dirty && !busy && wrap.clientWidth > 0) { if (Math.abs(camera.aspect - wrap.clientWidth / wrap.clientHeight) > 0.01 || !isFinite(camera.aspect)) resize(); dirty = false; fine = !movedLast; movedLast = true; wasFast = !fine; render(); }
    else if (movedLast) { movedLast = false; if (wasFast && !busy && wrap.clientWidth > 0) { fine = true; wasFast = false; render(); } }   // parou de mexer: redesenha no capricho
  }

  // ---------- 9. Desenho de cada peça para as fichas (a própria malha, sozinha, vista de cima em 3/4) ----------
  // ---------- 10. Ferragens desenhadas (ampliadas), flutuando entre as peças que elas unem ----------
  // Não fazem parte do modelo: são desenhos à parte, como na prancha de referência.
  // pos = ponto da união com o móvel montado (mm); ax = sentido em que a ferragem entra; a = peça que ela atravessa
  // ou onde fica presa; b = peça que recebe (null = peça interna, que não existe na malha).
  const HW_SCALE = { F1: 4.6, F2: 4.2, F3: 4.4, F4: 3.2, F5: 9, F6: 7, F7: 3.4, F8: 5 };
  function hwJoints() {
    const J = [], P = (t, st, x, y, d, ax, a, b, o) => J.push(Object.assign({ t, st, pos: [x, y, d - Z1], ax, a, b }, o));
    for (const s of [1, -1]) {
      const S = s > 0 ? '_D' : '_E', out = [s, 0, 0], inn = [-s, 0, 0], up = [0, 1, 0], dn = [0, -1, 0], fr = [0, 0, 1], bk = [0, 0, -1];
      // F1 parafuso 4,0 × 40
      for (const y of [420, 1000, 1580]) P('F1', 9, s * 365, y, 20, fr, 'fundo', null, { d: -110 });
      P('F1', 9, s * 180, 149, 20, fr, 'fundo', null, { d: -110 });
      for (const d of [66, 236]) P('F1', 8, s * 300, 1977, d, dn, 'tampo', null, { d: -120 });
      P('F1', 3, s * 455, 124, 190, out, 'mbL' + S, null, { d: -90 });
      P('F1', 10, s * 250, 1800, 329, fr, 'painel', null, { d: -90 });
      // F2 parafuso 4,0 × 50
      for (const d of [100, 300]) { P('F2', 1, s * 374, 149, d, inn, 'lat' + S, null, { d: -70 }); P('F2', 1, s * 374, 1606, d, inn, 'lat' + S, null, { d: -70 }); P('F2', 1, s * 365, 1925, d - 20, dn, 'teto', null, { d: -130 }); }
      for (const y of [734, 1295]) for (const d of [50, 340]) P('F2', 4, s * 356, y, d, out, 'lat' + S, null, { d: -70 });
      for (const y of [154, 1814]) P('F2', 5, s * 465, y, 402, bk, 'pil' + S, null, { d: -130 });
      P('F2', 9, s * 365, 1870, 0, fr, 'fundo', null, { d: -110 });
      P('F2', 7, s * 420, 1864, 402, fr, 'torreao' + S, null, { d: -110 });
      // F3 cavilha 8 × 40
      P('F3', 0, s * 367.5, 75, 410, out, 'socoF', 'peF' + S);
      P('F3', 0, s * 483, 75, 384, fr, 'socoL' + S, 'peF' + S);
      P('F3', 0, s * 461, 75, 30, out, 'socoT', 'socoL' + S);
      for (const y of [764, 1114]) P('F3', 5, s * 365, y, 370, fr, 'pil' + S, null, { d: -110 });
      P('F3', 7, s * 424.5, 204, 402, fr, 'pedestal' + S, null, { d: -90 });
      for (const [k, x] of [[1, 419.9], [2, 456.4]]) {
        P('F3', 7, s * x, 253, 421.5, up, 'pedestal' + S, 'base' + k + S); P('F3', 7, s * x, 283, 421.5, up, 'base' + k + S, 'fuste' + k + S);
        P('F3', 7, s * x, 1754, 421.5, up, 'fuste' + k + S, 'capitel' + k + S); P('F3', 7, s * x, 1786, 421.5, up, 'capitel' + k + S, 'torreao' + S);
      }
      P('F3', 7, s * 200, 145, 373, fr, 'mbF', null, { d: -110 });
      P('F3', 10, s * 44, 1970, 376, out, 'nicho', 'rend' + S);
      P('F3', 10, s * 253, 1940, 376, out, 'rend' + S, 'mont' + S);
      P('F3', 10, s * 112, 2040, 376, up, 'rend' + S, 'cume' + S);
      P('F3', 10, s * 304, 1876, 376, out, 'mont' + S, 'ogivaL' + S);
      P('F3', 11, s * 445, 1977, 425, up, 'cornijaT' + S, 'torre' + S);
      // F4 cantoneira 25 × 25 e F5 parafuso 3,5 × 12 dela
      P('F4', 15, s * 220, 1907, 329, dn, 'painel', null, { n: bk, f: [0, -60, -110] });
      P('F4', 15, s * 278, 1977, 349, up, 'mont' + S, null, { n: bk, f: [0, 0, -130] });
      P('F4', 16, s * 445, 1977, 364, up, 'torre' + S, null, { n: bk, f: [-s * 130, 0, -60] });
      P('F5', 16, s * 445, 1989, 362, fr, 'torre' + S, null, { f: [-s * 130, 40, -130] });
      P('F5', 15, s * 220, 1893, 327, fr, 'painel', null, { f: [0, -60, -200] });
      // F6 pino de prateleira, F7 parafuso da parede, F8 cavilha 6 × 30
      for (const k of [1, 2, 3, 4]) for (const d of [110, 285]) P('F6', 16, s * 355, 158 + k * 262.8 + (k - 1) * 29, d, out, 'prat' + k, null, { d: 60 });
      P('F7', 14, s * 290, 1870, 35, bk, 'fundo', null, { d: -160 });
      for (const [k, x, y] of [[1, 243, 1966], [2, 101, 2057], [3, 31, 2112]]) P('F8', 10, s * x, y, 363, up, 'cume' + S, 'pin' + k + S);
      P('F8', 10, s * 300, 1999, 375, up, 'mont' + S, 'pin4' + S);
    }
    P('F3', 10, 0, 1935, 379, [1, 0, 0], 'arco_E', 'arco_D');
    P('F8', 10, 0, 2150, 364, [0, 1, 0], 'cume_D', 'pinM');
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
    const SC = { F1: [40, 4], F2: [50, 4], F5: [12, 3.5], F7: [80, 5] }, CV = { F3: [40, 4], F8: [30, 3] };
    if (SC[t]) {
      const [L, d] = SC[t];
      add(screwGeo(L, d), m, 0, -L / 2, 0);
      add(new THREE.BoxGeometry(d * 1.3, 0.6, 0.9), dk, 0, -L / 2 - 0.05, 0); add(new THREE.BoxGeometry(0.9, 0.6, d * 1.3), dk, 0, -L / 2 - 0.05, 0);
    } else if (CV[t]) {
      const [L, r] = CV[t], pr = [[0, 0], [r * 0.82, 0], [r, 0.8]];
      for (let y = 3; y < L - 2; y += 2.5) pr.push([r, y - 1], [r * 0.88, y - 0.4], [r, y + 0.2]);
      pr.push([r, L - 0.8], [r * 0.82, L], [0, L]);
      add(lathe(pr), w, 0, -L / 2, 0);
    } else if (t === 'F6') {
      // pino Ø5 com encosto e aba chata, onde a prateleira apoia
      add(lathe([[0, 0], [2.5, 0], [2.5, 9], [0, 9.6]]), m, 0, 0, 0); add(new THREE.CylinderGeometry(4, 4, 1.4, 16), m, 0, -0.7, 0); add(new THREE.BoxGeometry(9, 9, 1.6), m, 0, -5.6, 0);
    } else if (t === 'F4') {
      // cantoneira em L com furos
      add(new THREE.BoxGeometry(14, 25, 1.8), m, 0, 12.5, 0);
      add(new THREE.BoxGeometry(14, 1.8, 25), m, 0, 0, 12.5);
      for (const [x, y, z, rx] of [[0, 14, 1.1, Math.PI / 2], [0, 1.1, 14, 0]]) add(new THREE.CylinderGeometry(2, 2, 0.8, 12), dk, x, y, z, rx, 0);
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
  const oa0 = A => A.offset.length();
  function applyHardware() {
    if (!hwGroup) return;
    hwGroup.visible = hwOn && !isolated;
    // nos passos, quem anda pode ser a outra peça: vale o maior afastamento do momento
    const mo = stepState ? Math.max(0, ...stepState.hi.map(i => pieces[i] ? pieces[i].offset.length() : 0)) : 0;
    for (const h of hwItems) {
      const A = pieces[h.j.a], B = h.j.b && pieces[h.j.b];
      const vis = A.mesh.visible && (!B || B.mesh.visible) && (!stepState || h.j.st === stepState.i);
      const kf = Math.min(1, (stepState ? mo : oa0(A)) / 60), oa = A.offset, ob = B ? B.offset : h.j.f ? oa.clone().add(tmpV.set(...h.j.f).multiplyScalar(kf)) : oa.clone().addScaledVector(h.ax, (h.j.d || 150) * kf);
      h.pa.copy(h.base).add(oa); h.pb.copy(h.base).add(ob);
      // com as peças juntas a ferragem fica escondida (ampliada, ela atravessaria a madeira)
      h.obj.visible = vis && h.pa.distanceTo(h.pb) > 32;
      if (!B) { h.obj.position.copy(h.pb); h.obj.traverse(o => { if (o.isMesh) o.material = o.userData.mats[style]; }); continue; }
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
      const cell = lastIds && lastIds[Math.min(idH - 1, (p[1] / ID_DS) | 0) * idW + Math.min(idW - 1, (p[0] / ID_DS) | 0)];
      const sc = p[0] * 0.6 + p[1] - (cell ? 5000 : 0);
      if (!best[h.j.t] || sc > best[h.j.t].sc) best[h.j.t] = { p, sc };
    }
    let s = '';
    const W = wrap.clientWidth, H = wrap.clientHeight, wr = wrap.getBoundingClientRect();
    // caixas por cima do desenho (legenda, dica, cartões): o balão F não pode cair nelas
    const boxes = [...wrap.querySelectorAll('.legend,.hint,.stepbar,.pcard,.tblock')].filter(el => el.offsetWidth && !el.hidden).map(el => { const r = el.getBoundingClientRect(); return [r.left - wr.left - 18, r.top - wr.top - 15, r.right - wr.left + 18, r.bottom - wr.top + 15]; });
    const inBox = (x, y) => boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]);
    for (const [t, { p }] of Object.entries(best)) {
      let x = p[0] + 36, y = p[1] + 30, bs = 1e9;
      for (let a = 0; a < 32; a++) for (let L = 28; L <= 260; L += 6) {
        const cx = p[0] + Math.cos(a / 32 * 2 * Math.PI) * L, cy = p[1] + Math.sin(a / 32 * 2 * Math.PI) * L;
        if (cx < 18 || cy < 15 || cx > W - 18 || cy > H - 15) break;
        const d = lastD ? lastD[Math.min(idH - 1, (cy / ID_DS) | 0) * idW + Math.min(idW - 1, (cx / ID_DS) | 0)] * ID_DS : 99;
        if (d < 19 || inBox(cx, cy) || taken.some(q => Math.abs(q[0] - cx) < q[2] + 17 && Math.abs(q[1] - cy) < q[2] + 14)) continue;
        if (L < bs) { bs = L; x = cx; y = cy; }
        break;
      }
      x = +x.toFixed(1); y = +y.toFixed(1);
      taken.push([x, y, 14]);
      s += `<g class="bl hwb"><line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${x}" y2="${y}"/><circle class="dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2"/>` +
        `<rect x="${x - 14}" y="${y - 11}" width="28" height="22" rx="3" class="hwk"/><text x="${x}" y="${y + 0.5}" class="hwt">${t}</text></g>`;
    }
    return s;
  }

  // diagnóstico: volume (dm³) de cada peça fechada e a sobra de fechamento (vetor de área, tem que dar zero)
  function volumes() {
    const r = {};
    for (const p of Object.values(pieces)) {
      const P = p.geo.attributes.position.array, I = p.geo.index.array; let v = 0, ax = 0, ay = 0, az = 0;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        const cx = P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1], cy = P[b + 2] * P[c] - P[b] * P[c + 2], cz = P[b] * P[c + 1] - P[b + 1] * P[c];
        v += P[a] * cx + P[a + 1] * cy + P[a + 2] * cz;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
        ax += uy * wz - uz * wy; ay += uz * wx - ux * wz; az += ux * wy - uy * wx;
      }
      r[p.id] = [+(v / 6e6).toFixed(4), +(Math.hypot(ax, ay, az) / 2).toFixed(2), ...['min', 'max'].map(k => p.geo.boundingBox[k].toArray().map(x => +x.toFixed(1)).join(' '))];
    }
    return r;
  }
  let busy = false;
  async function thumbs(list, W = 760, H = 443) {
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
      ps.forEach(p => { p.mesh.visible = true; p.mesh.position.set(0, 0, 0); p.mesh.material = p.mats.tex; p.mats.tex.forEach(m => m.emissive.set(0)); box0.union(p.geo.boundingBox); });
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
      for (let a = 0; a < 12; a++) cx.drawImage(sil, Math.cos(a * Math.PI / 6) * 2, Math.sin(a * Math.PI / 6) * 2, W, H);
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
    setStep(st) {
      const was = stepState && stepState.dir; stepState = st; stepT = st ? 0 : 1; isolated = null; isolatedPart = null; applyState();
      if (st && st.dir) frameFit(new THREE.Vector3(...st.dir)); else if (was) frameFit(new THREE.Vector3(...DEF_DIR)); else frameAll();
    },
    replayStep() { if (stepState) { stepT = 0; applyState(); } },
    setAxes(b) { axesOn = b; dirty = true; },
    setHardware(b) { hwOn = b; applyState(); },
    hwCount: () => hwItems.length,
    hover(part) { hoverIds = part && part.mesh && part.mesh.length ? part.mesh : null; applyState(); },
    thumbs,
    isolate(part) {
      isolatedPart = part;
      isolated = part && part.mesh && part.mesh.length ? [part.mesh.find(m => pieces[m])].filter(Boolean) : null;
      if (part && (!isolated || !isolated.length)) isolated = null;
      stepState = null; applyState();
      if (isolated) frameFit(new THREE.Vector3(0.75, 0.5, 0.9));
      else frameAll();
      return !!isolated;
    },
    clearIsolate() { isolated = null; isolatedPart = null; applyState(); frameFit(new THREE.Vector3(...DEF_DIR)); },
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
    layout(o) { if (o) { if (o.dir) { DEF_DIR.splice(0, 3, ...o.dir); delete o.dir; } Object.assign(LAY, o); for (const p of Object.values(pieces)) { p.vec.set(...explodeVec(p.id)); p.local = localVec(p.id); } applyState(); frameAll(true); camera.position.copy(camAnim.to); controls.target.copy(camAnim.tTo); camAnim = null; controls.update(); camera.updateMatrixWorld(); } return Object.assign({ dir: DEF_DIR.slice() }, LAY); },
    pieces, occlusion, volumes, cam: () => ({ pos: camera.position.toArray(), target: controls.target.toArray() }), debug: () => ({ split: splitInfo, fingerprint, n: Object.keys(pieces).length, tris: Object.fromEntries(Object.entries(pieces).map(([k, p]) => [k, p.geo.index.count / 3])) }),
    redraw() { dirty = true; },
    snapshot() { render(); return renderer.domElement.toDataURL('image/jpeg', 0.85); }
  };
})();
