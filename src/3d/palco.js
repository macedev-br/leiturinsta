/* Palco 3D da página inicial.
   A logo (rolo, lápis e livro) ganha corpo e se desmonta para contar a história.
   Cada seção tem uma caixa [data-ancora]; o objeto em cena segue a posição e o tamanho dela.
   Só desenha quando algo muda (rolagem, toque, ponteiro). Empacotado por tools/empacotar-3d.mjs. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, Color,
  CylinderGeometry, BoxGeometry, ConeGeometry, SphereGeometry, LatheGeometry, TorusGeometry, PlaneGeometry, CircleGeometry, BufferGeometry, Float32BufferAttribute,
  ExtrudeGeometry, ShapeGeometry, Shape, Path, Vector2, Vector3, CatmullRomCurve3, CanvasTexture, SRGBColorSpace, NoColorSpace,
  DirectionalLight, HemisphereLight, PMREMGenerator, NeutralToneMapping, PCFSoftShadowMap, DoubleSide, BackSide, Raycaster, MathUtils
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const COR = { marinho: "#07154A", noite: "#030B2C", azul: "#1740DE", amarelo: "#FFC70A", papel: "#F4EFE4", branco: "#FFFFFF", telha: "#C8562B", ceu: "#8FB4FF", verde: "#2E8B57", madeira: "#E7BE86", ouro: "#FFC445" };
const { lerp, clamp } = MathUtils;
const suave = (t) => t * t * (3 - 2 * t);
const TAU = Math.PI * 2;

const canvas = document.getElementById("palco");
const raiz = document.documentElement;
const ancoras = [...document.querySelectorAll("[data-ancora]")];
const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");
const FONTES = ["400 60px 'Caveat Brush'", "400 60px Anton", "700 38px 'Montserrat Variable'", "800 74px 'Montserrat Variable'"];
/* as texturas usam as fontes do site: espera por elas, mas nunca mais de 2 segundos */
if (canvas && ancoras.length) Promise.race([Promise.all(FONTES.map((f) => document.fonts.load(f))).catch(() => 0), new Promise((r) => setTimeout(r, 2000))]).then(iniciar);

function iniciar() {
  let render;
  try { render = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return; }
  render.setClearColor(0, 0);
  render.toneMapping = NeutralToneMapping;
  /* aparelho simples: menos pontos e sem sombra */
  const simples = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  render.shadowMap.enabled = !simples;
  render.shadowMap.type = PCFSoftShadowMap;
  render.shadowMap.autoUpdate = true;

  const cena = new Scene();
  const pm = new PMREMGenerator(render);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;
  const DIST = 14, FOV = 22;
  const cam = new PerspectiveCamera(FOV, 1, 1, 40);
  cam.position.z = DIST;
  cena.add(new HemisphereLight("#ffffff", "#9db0ff", 0.75));
  const sol = new DirectionalLight("#fff4dd", 2.3);
  sol.position.set(-4, 6, 8);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 1, far: 22 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  cena.add(sol);

  /* ---------- materiais e utilidades ---------- */
  const fosco = (c, r = 0.62, extra = {}) => new MeshStandardMaterial({ color: c, roughness: r, metalness: 0, ...extra });
  const mat = {
    papel: fosco(COR.papel, 0.85), branco: fosco("#FBF8F0", 0.5), marinho: fosco("#0C1D63", 0.5), noite: fosco("#0A1338", 0.42),
    amarelo: fosco(COR.amarelo, 0.5), azul: fosco(COR.azul, 0.5), telha: fosco(COR.telha, 0.7), ceu: fosco(COR.ceu, 0.6), verde: fosco(COR.verde, 0.75),
    madeira: fosco(COR.madeira, 0.7), metal: new MeshStandardMaterial({ color: "#C9D3E6", roughness: 0.3, metalness: 0.9 })
  };
  const malha = (g, m, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const tela = (w, h, f, cor = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h);
    const t = new CanvasTexture(c); t.colorSpace = cor ? SRGBColorSpace : NoColorSpace; t.anisotropy = 8; return t;
  };
  const arred = (w, h, r) => { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5 - 0.04); return s; };
  const linhas = (g, x, y, w, n, passo, cor, esp = 5) => { g.strokeStyle = cor; g.lineWidth = esp; g.lineCap = "round"; for (let i = 0; i < n; i++) { const fim = i === n - 1 ? 0.55 : 0.9 + 0.1 * Math.sin(i * 2.3); g.beginPath(); g.moveTo(x, y + i * passo); g.lineTo(x + w * fim, y + i * passo); g.stroke(); } };

  /* ---------- rolo de filme ---------- */
  function criarRolo() {
    const g = new Group(), giro = new Group(); g.add(giro);
    const s = new Shape(); s.absarc(0, 0, 1, 0, TAU);
    const furo = (x, y, r) => { const p = new Path(); p.absarc(x, y, r, 0, TAU, true); s.holes.push(p); };
    for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * TAU / 6; furo(Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.245); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6 * 0; furo(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.055); }
    furo(0, 0, 0.09);
    const face = new ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 48 });
    const f1 = malha(face, mat.branco, 0, 0, 0.17), f2 = malha(face, mat.branco, 0, 0, -0.215);
    giro.add(f1, f2);
    const filme = malha(new CylinderGeometry(0.93, 0.93, 0.34, 96, 1, false), mat.noite); filme.rotation.x = Math.PI / 2; giro.add(filme);
    /* voltas do filme, visíveis pelos furos */
    const voltas = tela(512, 512, (c) => { c.fillStyle = "#0A1338"; c.fillRect(0, 0, 512, 512); c.strokeStyle = "#24357f"; for (let r = 20; r < 250; r += 7) { c.lineWidth = r % 3 ? 1.4 : 2.6; c.beginPath(); c.arc(256, 256, r, 0, TAU); c.stroke(); } });
    const disco = malha(new CircleGeometry(0.93, 64), new MeshStandardMaterial({ map: voltas, roughness: 0.4 }), 0, 0, 0.1715); giro.add(disco);
    g.userData.giro = giro;
    return g;
  }

  /* ---------- lápis ---------- */
  function criarLapis() {
    const g = new Group(), R = 0.13;
    const corpo = malha(new CylinderGeometry(R, R, 1.05, 6), mat.amarelo, 0, 0.1, 0); corpo.material = fosco(COR.amarelo, 0.38, { flatShading: true });
    const ponta = malha(new ConeGeometry(R, 0.3, 6), fosco(COR.madeira, 0.75, { flatShading: true }), 0, -0.575, 0); ponta.rotation.x = Math.PI;
    const grafite = malha(new ConeGeometry(R * 0.36, 0.108, 6), mat.noite, 0, -0.673, 0); grafite.rotation.x = Math.PI;
    const anel = malha(new CylinderGeometry(R * 1.02, R * 1.02, 0.12, 32), mat.metal, 0, 0.68, 0);
    const borracha = malha(new CylinderGeometry(R * 0.95, R * 0.95, 0.1, 32), mat.azul, 0, 0.79, 0);
    const cupula = malha(new SphereGeometry(R * 0.95, 32, 12, 0, TAU, 0, Math.PI / 2), mat.azul, 0, 0.84, 0); cupula.scale.y = 0.7;
    g.add(corpo, ponta, grafite, anel, borracha, cupula);
    return g;
  }

  /* ---------- livro (com a cidade dobrável dentro) ---------- */
  const LW = 0.92, LH = 1.24;
  const alturaPag = (u) => 0.075 + 0.075 * Math.sin(Math.pow(u, 0.55) * Math.PI) * (1 - u * 0.35);
  function folha(lado, tex) {
    const nx = 24, ny = 1, pos = [], uv = [], ind = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx; pos.push(lado * u * (LW - 0.05), (j / ny - 0.5) * (LH - 0.08), alturaPag(u) + 0.004); uv.push(lado > 0 ? u : 1 - u, j / ny); }
    for (let i = 0; i < nx; i++) { const a = i, b = i + 1, c = i + nx + 1, d = c + 1; lado > 0 ? ind.push(a, b, d, a, d, c) : ind.push(a, d, b, a, c, d); }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
    const m = new Mesh(g, new MeshStandardMaterial({ map: tex, roughness: 0.88 })); m.receiveShadow = true; return m;
  }
  function miolo(lado) {
    const s = new Shape(); s.moveTo(0, 0.02); for (let i = 0; i <= 24; i++) { const u = i / 24; s.lineTo(lado * u * (LW - 0.05), alturaPag(u)); } s.lineTo(lado * (LW - 0.05), 0.02); s.closePath();
    const g = new ExtrudeGeometry(s, { depth: LH - 0.08, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(Math.PI / 2); g.translate(0, (LH - 0.08) / 2, 0);
    return malha(g, fosco("#EFE8D8", 0.9, { side: DoubleSide }));
  }
  const pagTexto = (dir) => tela(640, 860, (c, w, h) => {
    c.fillStyle = "#FBF7EC"; c.fillRect(0, 0, w, h);
    if (!dir) { c.fillStyle = COR.azul; c.font = "400 92px 'Caveat Brush', cursive"; c.fillText("o lugar", 44, 130); c.fillText("onde", 44, 214); c.fillText("vivo", 44, 298); linhas(c, 48, 390, 510, 8, 52, "#33407c"); }
    else { linhas(c, 90, 120, 480, 7, 52, "#33407c"); c.fillStyle = COR.ceu; c.fillRect(90, 500, 460, 270); c.fillStyle = COR.verde; c.fillRect(90, 700, 460, 70); [[190, 640, 58], [450, 625, 66]].forEach(([x, y, r]) => { c.fillStyle = "#7a5230"; c.fillRect(x - 7, y, 14, 90); c.fillStyle = "#1F6B45"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }); c.fillStyle = COR.amarelo; c.fillRect(255, 668, 130, 14); c.fillRect(255, 696, 130, 14); c.fillStyle = COR.marinho; c.fillRect(268, 668, 9, 70); c.fillRect(363, 668, 9, 70); }
  });
  const pagMapa = (dir) => tela(640, 860, (c, w, h) => {
    c.fillStyle = "#EFE3C8"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#E2CFA4"; for (let i = 0; i < 90; i++) { c.beginPath(); c.arc((i * 137) % w, (i * 211) % h, 3 + (i % 5), 0, TAU); c.fill(); }
    c.lineCap = c.lineJoin = "round"; if (!dir) { [["#8FA85C", 46], ["#5E9CC9", 16]].forEach(([k, l]) => { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); c.moveTo(650, 150); c.bezierCurveTo(540, 215, 420, 150, 300, 190); c.bezierCurveTo(200, 215, 120, 170, -10, 205); c.stroke(); }); } /* rio Seridó, abaixo da parede */
    c.strokeStyle = "#fff"; c.lineWidth = 60; const rota = () => { c.beginPath(); if (!dir) { c.moveTo(150, 700); c.lineTo(330, 640); c.lineTo(210, 420); c.lineTo(420, 330); c.lineTo(640, 470); } else { c.moveTo(0, 470); c.lineTo(180, 640); c.lineTo(330, 520); c.lineTo(300, 340); c.lineTo(520, 640); } c.stroke(); };
    rota(); c.strokeStyle = COR.telha; c.lineWidth = 9; c.setLineDash([4, 26]); rota(); c.setLineDash([]);
  });

  const janela = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 5; c.strokeRect(x, y, w, h); c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); };
  function casa(w, h, p, cor, desenho, telhado) {
    const g = new Group(), lado = fosco(cor, 0.85), fr = new MeshStandardMaterial({ roughness: 0.85, map: tela(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = cor; c.fillRect(0, 0, W, H); desenho(c, W, H); }) });
    const b = new Mesh(new BoxGeometry(w, h, p), [lado, lado, lado, lado, fr, lado]); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    if (telhado) { const s = new Shape(); s.moveTo(-w * 0.58, 0); s.lineTo(w * 0.58, 0); s.lineTo(0, telhado); s.closePath(); const t = new ExtrudeGeometry(s, { depth: p * 1.2, bevelEnabled: false }); t.translate(0, h, -p * 0.6); g.add(malha(t, mat.telha)); }
    return g;
  }
  function arvore(x, z, s) { const g = new Group(); g.add(malha(new CylinderGeometry(0.018, 0.024, 0.16, 8), mat.madeira, 0, 0.08, 0), malha(new SphereGeometry(0.1, 20, 14), mat.verde, 0, 0.23, 0), malha(new SphereGeometry(0.07, 20, 14), mat.verde, 0.07, 0.18, 0.02)); g.position.set(x, 0, z); g.scale.setScalar(s); return g; }

  /* Referências conferidas em dezembro de 2026 em fotos, satélite e vista de rua. Da cidade, olhando para o leste:
     morro rochoso à esquerda, parede do açude Boqueirão na garganta e, à direita, a serra comprida com os cata-ventos. */
  const acaso = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function relevo(x0, x1, prof, crista, rocha, semente) {
    const nx = 52, nz = 24, pos = [], cor = [], c = new Color();
    /* corte da serra, do fundo (0) até o pé (1): topo abaulado, paredão e encosta */
    const corte = [[0, 0.5], [0.3, 0.9], [0.45, 1], [0.56, 0.93], [0.66, 0.5], [0.8, 0.24], [1, 0]];
    const sec = (t) => { for (let i = 1; i < corte.length; i++) if (t <= corte[i][0]) { const [a, va] = corte[i - 1], [b, vb] = corte[i]; return lerp(va, vb, (t - a) / (b - a)); } return 0; };
    const alt = (x) => { for (let i = 1; i < crista.length; i++) if (x <= crista[i][0]) { const [a, va] = crista[i - 1], [b, vb] = crista[i]; return lerp(va, vb, suave((x - a) / (b - a))); } return 0; };
    const V = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, t = j / nz, x = lerp(x0, x1, u), n = acaso(i * 3.1 + j * 17.3 + semente), a = alt(x), borda = j === nz || i === 0 || i === nx;
      V.push([x + (borda ? 0 : (n - 0.5) * 0.012), borda && j === nz ? 0 : Math.max(0, a * sec(t) + (n - 0.5) * 0.034 * Math.min(1, a * 4)), (t - 0.5) * prof + (borda ? 0 : (acaso(i + semente) - 0.5) * 0.03 * a * 2)]);
    }
    const mato = ["#4F6B35", "#5F7A3C", "#728545", "#44602F", "#838A4C"], pedra = ["#B9785A", "#C98F6A", "#A5644C", "#D6A982", "#8E5846"];
    const ab = new Vector3(), ac = new Vector3();
    const tri = (p, q, r, i, j) => {
      ab.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); ac.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); ab.cross(ac).normalize();
      const x = (p[0] + q[0] + r[0]) / 3, y = (p[1] + q[1] + r[1]) / 3, a = alt(x) || 1, n = acaso(i * 7.7 + j * 1.3 + semente * 2);
      const nua = Math.abs(ab.y) < 0.62 && y > a * 0.3 && y < a * 1.0 && rocha(x) > acaso(i * 2.3 + semente) * 0.9 + (n - 0.5) * 0.3;
      const p1 = nua ? pedra[Math.floor(acaso(Math.floor(i / 2) * 5.1 + semente) * 2.4 + n * 2.6) % 5] : mato[Math.floor(n * 5)]; c.set(p1);
      [p, q, r].forEach((v) => { pos.push(...v); cor.push(c.r, c.g, c.b); });
    };
    const L = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = V[j * L + i], b = V[j * L + i + 1], d = V[(j + 1) * L + i], e = V[(j + 1) * L + i + 1]; tri(a, d, b, i, j); tri(b, d, e, i, j + 0.5); }
    for (let i = 0; i < nx; i++) { const a = V[i], b = V[i + 1]; tri(a, b, [a[0], 0, a[2]], i, -1); tri(b, [b[0], 0, b[2]], [a[0], 0, a[2]], i, -1); }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("color", new Float32BufferAttribute(cor, 3)); g.computeVertexNormals();
    const m = malha(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: DoubleSide })); m.userData.alt = alt; return m;
  }
  function cataVento(x, y, z, s, giro) {
    const g = new Group(); g.add(malha(new CylinderGeometry(0.0028, 0.005, 0.17, 8), mat.branco, 0, 0.085, 0), malha(new BoxGeometry(0.01, 0.01, 0.02), mat.branco, 0, 0.17, 0.002));
    for (let i = 0; i < 3; i++) { const p = new Group(); p.add(malha(new BoxGeometry(0.007, 0.085, 0.002), mat.branco, 0, 0.044, 0)); p.position.set(0, 0.17, 0.014); p.rotation.z = giro + i * TAU / 3; g.add(p); }
    g.position.set(x, y, z); g.scale.setScalar(s); return g;
  }
  /* caixa com fachada desenhada na frente e nas laterais */
  function bloco(w, h, p, cor, frente, lateral) {
    const pele = (larg, f) => new MeshStandardMaterial({ roughness: 0.85, map: tela(512, Math.round(512 * h / larg), (c, W, H) => { c.fillStyle = cor; c.fillRect(0, 0, W, H); f && f(c, W, H); }) });
    const l = pele(p, lateral), m = new Mesh(new BoxGeometry(w, h, p), [l, l, fosco(cor, 0.85), fosco(cor, 0.85), pele(w, frente), fosco(cor, 0.85)]); m.position.y = h / 2; m.castShadow = m.receiveShadow = true;
    const g = new Group(); g.add(m); return g;
  }
  /* telhado de duas águas, com a cumeeira paralela à rua */
  function aguas(w, p, h, y, giro) { const s = new Shape(); s.moveTo(-p * 0.58, 0); s.lineTo(p * 0.58, 0); s.lineTo(0, h); s.closePath(); const g = new ExtrudeGeometry(s, { depth: w * 1.06, bevelEnabled: false }); g.translate(0, 0, -w * 0.53); if (!giro) g.rotateY(Math.PI / 2); return malha(g, mat.telha, 0, y, 0); }
  function ficus(x, z, s) { const g = new Group(), copa = malha(new SphereGeometry(0.1, 18, 12), fosco("#466E33", 0.95), 0, 0.17, 0); copa.scale.set(1, 0.68, 1); g.add(malha(new CylinderGeometry(0.012, 0.018, 0.13, 8), fosco("#8a6a4a", 0.9), 0, 0.065, 0), copa); g.position.set(x, 0, z); g.scale.setScalar(s); return g; }
  function balaustrada(w) {
    const g = new Group(), n = Math.round(w / 0.022); g.add(malha(new BoxGeometry(w, 0.012, 0.018), mat.branco, 0, 0.006, 0), malha(new BoxGeometry(w, 0.012, 0.02), mat.branco, 0, 0.056, 0));
    for (let i = 0; i < n; i++) g.add(malha(new CylinderGeometry(0.0045, 0.0055, 0.04, 6), azulBarao, -w / 2 + (i + 0.5) * w / n, 0.032, 0));
    [-1, 0, 1].forEach((k) => g.add(malha(new BoxGeometry(0.022, 0.066, 0.024), mat.branco, k * w / 2, 0.033, 0), malha(new BoxGeometry(0.026, 0.008, 0.028), azulBarao, k * w / 2, 0.07, 0))); return g;
  }
  const azulBarao = fosco("#4F78C4", 0.8);

  function criarCidade() {
    const cid = new Group(), predios = [], fundo = [];
    const por = (g, x, y, i) => { const e = new Group(); e.position.set(x, y, 0.13); e.add(g); e.userData = { i, x, y }; g.traverse((o) => { o.userData.parada = i; }); cid.add(e); if (i !== undefined) predios[i] = e; else fundo.push(e); };

    /* serra do Boqueirão e açude */
    const boq = new Group();
    const norte = relevo(-0.9, -0.05, 0.25, [[-0.9, 0.05], [-0.74, 0.12], [-0.56, 0.25], [-0.38, 0.4], [-0.27, 0.43], [-0.17, 0.33], [-0.05, 0.03]], (x) => clamp((x + 0.62) * 3.4, 0, 1), 3);
    const sul = relevo(0.07, 0.9, 0.25, [[0.07, 0.03], [0.17, 0.36], [0.27, 0.48], [0.4, 0.49], [0.55, 0.42], [0.7, 0.38], [0.8, 0.25], [0.9, 0.05]], (x) => clamp((0.62 - x) * 2.6, 0.12, 1), 8);
    const agua = malha(new BoxGeometry(0.3, 0.075, 0.15), new MeshStandardMaterial({ color: "#3E86C6", roughness: 0.18 }), 0.01, 0.0375, -0.055);
    const par = new Shape(); par.moveTo(-0.045, 0); par.lineTo(0.045, 0); par.lineTo(0.008, 0.09); par.lineTo(-0.008, 0.09); par.closePath();
    const paredeG = new ExtrudeGeometry(par, { depth: 0.26, bevelEnabled: false }); paredeG.translate(0, 0, -0.13); paredeG.rotateY(Math.PI / 2);
    boq.add(norte, sul, agua, malha(paredeG, fosco("#C9BBA3", 0.95), 0.01, 0, 0.045));
    [[0.44, 0.95, 0.4], [0.6, 0.85, 1.2], [0.72, 0.8, 0.1]].forEach(([x, s, r]) => boq.add(cataVento(x, sul.userData.alt(x) - 0.02, -0.015, s, r)));
    por(boq, 0, 0.45);

    /* igreja matriz de São Sebastião */
    const mz = new Group(), creme = "#F6E7BC", cremeM = fosco(creme, 0.8);
    const corpoMz = bloco(0.17, 0.15, 0.2, creme, (c, W, H) => { c.fillStyle = "#fff"; [0, 118, 376, 494].forEach((x) => c.fillRect(x, 0, 18, H)); c.fillStyle = "#6b4a33"; c.beginPath(); c.roundRect(216, H * 0.45, 80, H, [40, 40, 0, 0]); c.fill(); c.beginPath(); c.roundRect(54, H * 0.52, 44, H, [22, 22, 0, 0]); c.roundRect(414, H * 0.52, 44, H, [22, 22, 0, 0]); c.fill(); }, (c, W, H) => { c.fillStyle = "#6b4a33"; for (let i = 0; i < 5; i++) c.fillRect(40 + i * 96, H * 0.35, 34, H * 0.3); });
    corpoMz.position.z = -0.06; mz.add(corpoMz);
    const naveT = aguas(0.19, 0.16, 0.06, 0.15, true); naveT.position.z = -0.075; mz.add(naveT);
    const frontao = new Shape(); frontao.moveTo(-0.088, 0); [[-0.088, 0.02], [-0.068, 0.02], [-0.06, 0.05], [-0.042, 0.055], [-0.036, 0.09], [0.036, 0.09], [0.042, 0.055], [0.06, 0.05], [0.068, 0.02], [0.088, 0.02], [0.088, 0]].forEach((p) => frontao.lineTo(...p));
    mz.add(malha(new ExtrudeGeometry(frontao, { depth: 0.02, bevelEnabled: false }), cremeM, 0, 0.15, 0.026));
    const torreMz = bloco(0.062, 0.31, 0.062, creme, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, H * 0.22, W, 40); c.fillRect(0, H * 0.48, W, 40); c.fillRect(0, 0, 40, H); c.fillRect(W - 40, 0, 40, H); c.fillStyle = "#33415f"; c.beginPath(); c.roundRect(176, H * 0.06, 160, H * 0.13, [80, 80, 0, 0]); c.fill(); c.beginPath(); c.arc(256, H * 0.37, 80, 0, TAU); c.fill(); c.fillStyle = "#6b4a33"; c.beginPath(); c.roundRect(150, H * 0.76, 212, H, [106, 106, 0, 0]); c.fill(); }, (c, W, H) => { c.fillStyle = "#33415f"; c.beginPath(); c.roundRect(176, H * 0.06, 160, H * 0.13, [80, 80, 0, 0]); c.fill(); });
    torreMz.position.z = 0.03; mz.add(torreMz);
    const agulha = malha(new ConeGeometry(0.036, 0.13, 4), fosco(creme, 0.8, { flatShading: true }), 0, 0.375, 0.03); agulha.rotation.y = Math.PI / 4; mz.add(agulha);
    [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([a, b]) => mz.add(malha(new ConeGeometry(0.007, 0.035, 6), mat.branco, a * 0.027, 0.325, 0.003 + b * 0.054)));
    [-1, 1].forEach((a) => mz.add(malha(new ConeGeometry(0.009, 0.045, 6), mat.branco, a * 0.079, 0.19, 0.036)));
    mz.add(malha(new BoxGeometry(0.005, 0.042, 0.005), mat.noite, 0, 0.455, 0.03), malha(new BoxGeometry(0.024, 0.005, 0.005), mat.noite, 0, 0.462, 0.03));
    mz.scale.setScalar(1.12); por(mz, 0.115, -0.07);

    /* casario: telhado de barro, como a cidade vista do alto */
    const casario = new Group(), tons = ["#F2D9B8", "#E9EDF2", "#F3B9A6", "#CFE0F2", "#F5E6A8", "#DDE8D0"];
    [[-0.8, 0.17, 0.13, 0.15], [-0.79, -0.06, 0.15, 0.13], [-0.27, -0.03, 0.14, 0.13], [0.8, 0.14, 0.13, 0.15], [0.45, -0.12, 0.15, 0.13], [0.78, -0.05, 0.14, 0.13], [-0.2, -0.45, 0.14, 0.14], [0.5, -0.5, 0.15, 0.13], [-0.05, -0.2, 0.13, 0.13], [-0.16, 0.24, 0.12, 0.13]].forEach(([x, y, w, p], i) => {
      const cs = bloco(w, 0.075, p, tons[i % 6], (c, W, H) => { c.fillStyle = ["#7a5230", COR.azul, "#fff"][i % 3]; c.fillRect(70, H * 0.3, 80, H); c.fillRect(250, H * 0.32, 90, H * 0.36); c.fillRect(380, H * 0.32, 90, H * 0.36); });
      cs.add(aguas(w, p, 0.045, 0.075)); cs.position.set(x, 0, -y); casario.add(cs);
    });
    por(casario, 0, 0);

    /* 0 pracinha, com a Escola Barão do Rio Branco atrás */
    const praca = new Group();
    const esc = bloco(0.36, 0.13, 0.12, "#5B82C6", (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, 16); c.fillRect(0, H * 0.3, W, 8); c.fillRect(0, H * 0.78, W, 8); c.fillStyle = "#F4F1E6"; [40, 410].forEach((x) => c.fillRect(x, H * 0.4, 62, H * 0.34)); c.fillStyle = "#22305e"; c.fillRect(226, H * 0.38, 60, H); }, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, 24); c.fillStyle = "#F4F1E6"; [80, 220, 360].forEach((x) => c.fillRect(x, H * 0.36, 70, H * 0.36)); });
    const fr = new Shape(); fr.moveTo(-0.082, 0); fr.lineTo(-0.082, 0.045); fr.lineTo(0, 0.09); fr.lineTo(0.082, 0.045); fr.lineTo(0.082, 0); fr.closePath(); esc.add(malha(new ExtrudeGeometry(fr, { depth: 0.03, bevelEnabled: false }), mat.branco, 0, 0.115, 0.045));
    const placa = malha(new PlaneGeometry(0.128, 0.04), new MeshStandardMaterial({ roughness: 0.85, map: tela(512, 160, (c, W, H) => { c.fillStyle = "#5B82C6"; c.fillRect(0, 0, W, H); c.fillStyle = "#101c48"; c.textAlign = "center"; c.font = "800 50px 'Montserrat Variable', sans-serif"; c.fillText("ESCOLA BARÃO", W / 2, 70, 480); c.fillText("DO RIO BRANCO", W / 2, 128, 480); }) }), 0, 0.142, 0.0765); placa.castShadow = false; esc.add(placa);
    esc.position.z = -0.13; praca.add(esc);
    const chao = malha(new BoxGeometry(0.42, 0.012, 0.21), fosco("#E3D6BC", 0.95), 0, 0.006, 0.08); praca.add(chao);
    const bf = balaustrada(0.15), bg = balaustrada(0.15), bl = balaustrada(0.19), bm = balaustrada(0.19); bf.position.set(-0.13, 0.01, 0.18); bg.position.set(0.13, 0.01, 0.18); bl.position.set(-0.205, 0.01, 0.085); bl.rotation.y = Math.PI / 2; bm.position.set(0.205, 0.01, 0.085); bm.rotation.y = Math.PI / 2;
    praca.add(bf, bg, bl, bm, ficus(-0.155, 0.1, 0.6), ficus(0.155, 0.08, 0.66), ficus(-0.225, -0.1, 0.72), ficus(0.225, -0.1, 0.72));
    praca.add(malha(new BoxGeometry(0.1, 0.01, 0.034), mat.amarelo, 0, 0.045, 0.09), malha(new BoxGeometry(0.1, 0.04, 0.008), mat.amarelo, 0, 0.072, 0.074), malha(new BoxGeometry(0.008, 0.036, 0.028), mat.noite, -0.04, 0.026, 0.09), malha(new BoxGeometry(0.008, 0.036, 0.028), mat.noite, 0.04, 0.026, 0.09));
    por(praca, -0.56, -0.37, 0);

    /* 1 Casa de Cultura: sobrado ocre de esquina, pilastras e cornijas brancas */
    const portas = (n) => (c, W, H) => {
      const v = W / n; for (let i = 0; i < n; i++) { const x = v * (i + 0.5) - v * 0.2; c.fillStyle = "#fff"; c.fillRect(x - 7, H * 0.17, v * 0.4 + 14, H * 0.27); c.fillRect(x - 7, H * 0.6, v * 0.4 + 14, H * 0.4); c.fillStyle = "#D5D3CC"; c.fillRect(x, H * 0.19, v * 0.4, H * 0.24); c.fillRect(x, H * 0.62, v * 0.4, H * 0.38); c.strokeStyle = "#9d9a90"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + v * 0.2, H * 0.19); c.lineTo(x + v * 0.2, H * 0.43); c.moveTo(x + v * 0.2, H * 0.62); c.lineTo(x + v * 0.2, H); c.stroke(); }
      c.fillStyle = "#fff"; for (let i = 0; i <= n; i++) c.fillRect(clamp(i * v - 9, 0, W - 18), 0, 18, H); c.fillRect(0, 0, W, H * 0.06); c.fillRect(0, H * 0.48, W, H * 0.045);
    };
    const cc = bloco(0.36, 0.27, 0.2, "#E9A93C", portas(5), portas(3));
    cc.add(malha(new BoxGeometry(0.385, 0.014, 0.225), mat.branco, 0, 0.277, 0), malha(new BoxGeometry(0.372, 0.01, 0.212), mat.branco, 0, 0.137, 0), malha(new BoxGeometry(0.36, 0.03, 0.2), fosco("#E9A93C", 0.85), 0, 0.298, 0), malha(new BoxGeometry(0.37, 0.008, 0.21), mat.branco, 0, 0.317, 0));
    const telhaCC = aguas(0.32, 0.15, 0.03, 0.319); cc.add(telhaCC);
    const arco = new Shape(); arco.moveTo(-0.07, 0); arco.quadraticCurveTo(-0.045, 0.01, -0.035, 0.032); arco.quadraticCurveTo(0, 0.062, 0.035, 0.032); arco.quadraticCurveTo(0.045, 0.01, 0.07, 0); arco.closePath(); cc.add(malha(new ExtrudeGeometry(arco, { depth: 0.02, bevelEnabled: false }), mat.branco, 0, 0.32, 0.083));
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => cc.add(malha(new SphereGeometry(0.011, 10, 8), mat.branco, a * 0.172, 0.333, b * 0.092)));
    por(cc, -0.47, 0.13, 1);

    /* 2 casa da vizinha: casa comum, sem copiar nenhuma de verdade */
    const viz = bloco(0.24, 0.12, 0.17, "#F2A08E", (c, W, H) => { janela(c, 310, H * 0.3, 120, H * 0.36, COR.ceu); c.fillStyle = "#fff"; c.fillRect(84, H * 0.2, 132, H); c.fillStyle = COR.azul; c.fillRect(96, H * 0.26, 108, H); c.fillStyle = COR.marinho; c.fillRect(96, H * 0.26, 46, H); c.fillStyle = "#B4685A"; c.fillRect(0, H * 0.86, 84, H); c.fillRect(216, H * 0.86, W, H); });
    viz.add(aguas(0.24, 0.17, 0.085, 0.12)); por(viz, 0.24, -0.4, 2);

    /* 3 Biblioteca Municipal: térrea, azul-clara, com o livro aberto na entrada */
    const bib = new Group(), claroB = "#BFDCF2";
    const alaE = bloco(0.2, 0.15, 0.16, claroB, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, 16); c.fillRect(0, 0, 16, H); [0.44, 0.52, 0.6].forEach((y) => { c.fillRect(0, H * y, 130, 14); c.fillRect(382, H * y, 130, 14); }); c.fillRect(120, H * 0.36, 272, 14); c.fillStyle = "#56616e"; c.fillRect(140, H * 0.42, 232, H * 0.24); c.strokeStyle = "#dfe8ee"; c.lineWidth = 4; [0.47, 0.53, 0.59].forEach((y) => { c.beginPath(); c.moveTo(140, H * y); c.lineTo(372, H * y); c.stroke(); }); for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { c.fillStyle = ["#C79A86", "#D9B7A2", "#B98873"][(i * 2 + j) % 3]; c.fillRect(i * 47, H * (0.7 + j * 0.1), 46, H * 0.1 - 1); } }, (c, W, H) => { c.fillStyle = "#C79A86"; c.fillRect(0, H * 0.7, W, H); });
    alaE.position.set(-0.11, 0, 0);
    const ent = bloco(0.11, 0.155, 0.12, "#4FA0DE", (c, W, H) => { c.fillStyle = "#56616e"; c.fillRect(40, H * 0.58, 110, H * 0.2); c.fillRect(362, H * 0.58, 110, H * 0.2); c.fillStyle = "#e8eef2"; c.fillRect(190, H * 0.56, 132, H); c.fillStyle = "#fff"; c.fillRect(0, H * 0.48, W, 16); });
    ent.position.set(0.045, 0, -0.01);
    const livroP = malha(new PlaneGeometry(0.1, 0.06), new MeshStandardMaterial({ roughness: 0.8, transparent: true, map: tela(512, 300, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(20, 60); c.lineTo(250, 30); c.lineTo(250, 240); c.lineTo(20, 260); c.fill(); c.beginPath(); c.moveTo(262, 30); c.lineTo(492, 60); c.lineTo(492, 260); c.lineTo(262, 240); c.fill(); c.fillStyle = COR.marinho; c.font = "400 74px Anton, sans-serif"; c.fillText("BIBLIO", 44, 178); c.fillText("TECA", 292, 178); }) }), 0.045, 0.122, 0.052); livroP.castShadow = false;
    const alaD = bloco(0.13, 0.125, 0.15, claroB, (c, W, H) => { c.fillStyle = "#fff"; [0, 160, 330, 494].forEach((x) => c.fillRect(x, 0, 18, H)); c.fillRect(0, 0, W, 16); c.fillStyle = "#3a4552"; c.fillRect(48, H * 0.35, 86, H); c.fillStyle = "#e8e4da"; c.fillRect(210, H * 0.32, 92, H * 0.38); });
    alaD.position.set(0.165, 0, 0); bib.add(alaE, ent, livroP, alaD, ficus(0.27, 0.05, 0.68)); bib.scale.setScalar(1.12); por(bib, 0.47, 0.13, 3);

    /* 4 Rádio Rural */
    const rad = bloco(0.24, 0.13, 0.15, "#F1EDE2", (c, W, H) => { c.fillStyle = "#12233f"; c.fillRect(0, 0, W, H * 0.34); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "400 66px Anton, sans-serif"; c.fillText("RÁDIO RURAL", W / 2, H * 0.27, 470); c.fillStyle = "#2B6E8F"; c.fillRect(70, H * 0.48, 100, H); janela(c, 250, H * 0.48, 190, H * 0.28, COR.ceu); });
    const torre = new Group(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; const p = malha(new CylinderGeometry(0.004, 0.006, 0.36, 6), mat.telha, Math.cos(a) * 0.02, 0.18, Math.sin(a) * 0.02); p.rotation.z = Math.cos(a) * 0.09; p.rotation.x = -Math.sin(a) * 0.09; torre.add(p); }
    [0.08, 0.17, 0.26].forEach((y) => torre.add(malha(new TorusGeometry(0.038 - y * 0.08, 0.004, 6, 3), mat.branco, 0, y, 0).rotateX(Math.PI / 2)));
    [0.04, 0.07, 0.1].forEach((r) => torre.add(malha(new TorusGeometry(r, 0.005, 8, 24, Math.PI / 2.4), mat.amarelo, 0, 0.36, 0).rotateZ(-Math.PI / 4.8)));
    torre.position.set(0.06, 0.13, -0.03); rad.add(torre); por(rad, 0.7, -0.3, 4);
    cid.userData = { predios, fundo };
    return cid;
  }

  function criarLivro() {
    const g = new Group(), esq = new Group(), dir = new Group(); g.add(esq, dir);
    const capa = (lado) => { const s = arred(LW, LH, 0.05); const m = malha(new ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), mat.amarelo, lado * LW / 2, 0, -0.015); return m; };
    const tT = [pagTexto(false), pagTexto(true)], tM = [pagMapa(false), pagMapa(true)];
    const fE = folha(-1, tT[0]), fD = folha(1, tT[1]);
    esq.add(capa(-1), miolo(-1), fE); dir.add(capa(1), miolo(1), fD);
    const cidade = criarCidade(); g.add(cidade);
    let mapa = false;
    g.userData = { cidade, abrir(o) { esq.rotation.y = (1 - o) * Math.PI / 2; dir.rotation.y = -(1 - o) * Math.PI / 2; }, usarMapa(v) { if (v === mapa) return; mapa = v; fE.material.map = (v ? tM : tT)[0]; fD.material.map = (v ? tM : tT)[1]; } };
    return g;
  }

  /* ---------- celular de 2020 ---------- */
  function criarCelular() {
    const g = new Group();
    g.add(malha(new ExtrudeGeometry(arred(0.62, 1.22, 0.09), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), new MeshPhysicalMaterial({ color: "#0b1130", roughness: 0.25, clearcoat: 1 })));
    const tx = () => tela(560, 1140, (c, w, h) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = COR.marinho; c.beginPath(); c.arc(74, 116, 38, 0, TAU); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 5; c.beginPath(); c.arc(74, 116, 20, 0, TAU); c.stroke();
      c.font = "700 38px 'Montserrat Variable', sans-serif"; c.fillText("leiturinsta", 130, 129);
      c.fillStyle = COR.papel; c.fillRect(0, 190, w, 620); c.fillStyle = COR.azul; c.font = "400 66px 'Caveat Brush', cursive"; c.fillText("a turma lê", 60, 310); c.fillText("de casa", 60, 380); linhas(c, 62, 470, 430, 6, 50, "#33407c", 6);
      c.strokeStyle = COR.marinho; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); c.moveTo(62, 884); c.bezierCurveTo(20, 840, 40, 806, 62, 834); c.bezierCurveTo(84, 806, 104, 840, 62, 884); c.stroke(); c.beginPath(); c.arc(150, 846, 22, 0, TAU); c.stroke();
      c.fillStyle = "#4b557f"; c.font = "500 32px 'Montserrat Variable', sans-serif"; c.fillText("29 de maio de 2020", 40, 960);
    });
    const t = malha(new ShapeGeometry(arred(0.56, 1.14, 0.06)), new MeshStandardMaterial({ map: tx(), roughness: 0.35 }), 0, 0, 0.0635); t.castShadow = false;
    const uv = t.geometry.attributes.uv, ps = t.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 0.56 + 0.5, ps.getY(i) / 1.14 + 0.5);
    g.add(t);
    return g;
  }

  /* ---------- fita que sai do rolo ---------- */
  const perfurar = (c, w, h, n) => { c.globalCompositeOperation = "destination-out"; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; [h * 0.075, h * 0.925].forEach((y) => { c.beginPath(); c.roundRect(x - w / n * 0.27, y - h * 0.035, w / n * 0.54, h * 0.07, h * 0.015); c.fill(); }); } c.globalCompositeOperation = "source-over"; };
  function criarFita() {
    const curva = new CatmullRomCurve3([[0.0, 0.93, 0], [-0.62, 0.72, 0], [-0.96, 0.1, 0], [-0.86, -0.62, 0.08], [-0.3, -0.98, 0.3], [0.36, -0.86, 0.5], [0.98, -1.04, 0.42], [1.55, -0.86, 0.2]].map((p) => new Vector3(...p)), false, "centripetal");
    const N = 140, L = curva.getLength(), larg = 0.31, pos = [], uv = [], ind = [], pts = curva.getSpacedPoints(N);
    for (let i = 0; i <= N; i++) { const u = i / N; const p = pts[i]; const tor = suave(clamp((u - 0.36) / 0.25, 0, 1)) * 1.0; const ey = Math.sin(tor) * larg / 2, ez = Math.cos(tor) * larg / 2; pos.push(p.x, p.y - ey, p.z + ez, p.x, p.y + ey, p.z - ez); const v = u * L / (larg * 1.25); uv.push(v, 0, v, 1); if (i < N) { const a = i * 2; ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
    const t = tela(320, 256, (c, w, h) => { c.fillStyle = "#0A1338"; c.fillRect(0, 0, w, h); c.fillStyle = COR.papel; c.beginPath(); c.roundRect(14, h * 0.16, w - 28, h * 0.68, 10); c.fill(); c.fillStyle = COR.azul; c.beginPath(); c.moveTo(14, h * 0.84); c.lineTo(110, h * 0.42); c.lineTo(170, h * 0.66); c.lineTo(230, h * 0.36); c.lineTo(w - 14, h * 0.84); c.fill(); perfurar(c, w, h, 5); });
    t.wrapS = 1000;
    const m = new Mesh(g, new MeshStandardMaterial({ map: t, alphaTest: 0.5, side: DoubleSide, roughness: 0.4 })); m.castShadow = true; m.frustumCulled = false;
    m.userData.ate = (k) => g.setDrawRange(0, Math.floor(k * N) * 6);
    return m;
  }

  /* ---------- anel com os sete vídeos ---------- */
  const RAIO = 1.3, PASSO = TAU / 7;
  function criarAnel() {
    const g = new Group(), giro = new Group(); g.add(giro);
    const quadros = [...document.querySelectorAll("[data-video]")].map((b, i) => {
      const w = 768, h = 660;
      const base = (c, img) => { c.clearRect(0, 0, w, h); c.fillStyle = "#0A1338"; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect(26, h * 0.15, w - 52, h * 0.7, 18); c.clip(); c.fillStyle = COR.ceu; c.fillRect(0, 0, w, h); if (img) { const aw = w - 52, ah = h * 0.7, k = Math.max(aw / 640, ah / 480); c.drawImage(img, 26 + (aw - 640 * k) / 2, h * 0.15 + (ah - 480 * k) / 2, 640 * k, 480 * k); } c.restore(); perfurar(c, w, h, 8); };
      const t = tela(w, h, (c) => base(c));
      const geo = new CylinderGeometry(RAIO, RAIO, 1.0, 24, 1, true, -PASSO / 2, PASSO);
      const fora = new Mesh(geo, new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.45 }));
      const dentro = new Mesh(geo, new MeshStandardMaterial({ map: t, alphaTest: 0.5, color: "#3a4a92", roughness: 0.6, side: BackSide }));
      const q = new Group(); q.add(fora, dentro); q.rotation.y = i * PASSO; fora.castShadow = true; q.traverse((o) => { o.userData.video = i; }); giro.add(q);
      const img = new Image(); img.onload = () => { base(t.image.getContext("2d"), img); t.needsUpdate = true; pedir(); }; img.src = b.dataset.img;
      return fora;
    });
    g.userData = { giro, quadros };
    return g;
  }

  /* ---------- medalha ---------- */
  function criarMedalha() {
    const g = new Group(), corpo = new Group(); g.add(corpo);
    const ouro = new MeshStandardMaterial({ color: COR.ouro, metalness: 1, roughness: 0.24, envMapIntensity: 2.6 });
    const perfil = [[0, -0.06], [0.7, -0.06], [0.745, -0.05], [0.765, -0.02], [0.765, 0.02], [0.745, 0.05], [0.7, 0.066], [0.665, 0.06], [0.65, 0.038], [0, 0.038]].map((p) => new Vector2(...p));
    const disco = malha(new LatheGeometry(perfil, 96), ouro); disco.rotation.x = Math.PI / 2; corpo.add(disco);
    const relevo0 = tela(1024, 1024, (c) => {
      c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.strokeStyle = c.fillStyle = "#fff";
      c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 440, 0, TAU); c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 74px 'Montserrat Variable', sans-serif";
      const txt = (s, meio, r, dentro) => { const pa = 0.168; [...s].forEach((l, i) => { const a = meio + (dentro ? -1 : 1) * (i - (s.length - 1) / 2) * pa; c.save(); c.rotate(a); c.translate(0, -r); if (dentro) c.rotate(Math.PI); c.fillText(l, 0, 0); c.restore(); }); };
      txt("O LUGAR ONDE VIVO", 0, 368, false); txt("PARELHAS", Math.PI, 368, true);
      c.lineWidth = 15; c.lineJoin = "round"; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 170); c.lineTo(0, -60); c.moveTo(0, -60); c.bezierCurveTo(-70, -120, -170, -120, -240, -90); c.lineTo(-240, 140); c.bezierCurveTo(-170, 110, -70, 110, 0, 170); c.bezierCurveTo(70, 110, 170, 110, 240, 140); c.lineTo(240, -90); c.bezierCurveTo(170, -120, 70, -120, 0, -60); c.stroke();
      c.lineWidth = 9; [-40, 10, 60].forEach((y) => { c.beginPath(); c.moveTo(-196, y - 10); c.quadraticCurveTo(-110, y - 30, -44, y + 14); c.moveTo(196, y - 10); c.quadraticCurveTo(110, y - 30, 44, y + 14); c.stroke(); });
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 30 : 72; c.lineTo(Math.cos(a) * r, Math.sin(a) * r - 195); } c.fill();
    }, false);
    const relevo = tela(1024, 1024, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 1024); if ("filter" in c) c.filter = "blur(5px)"; c.drawImage(relevo0.image, 0, 0); }, false);
    const rosto = new MeshStandardMaterial({ color: COR.ouro, metalness: 0.95, roughness: 0.34, envMapIntensity: 2.6, bumpMap: relevo, bumpScale: 4.5 });
    const claro = tela(1024, 1024, (c) => { c.drawImage(relevo0.image, 0, 0); c.globalCompositeOperation = "lighten"; c.fillStyle = "#d2d2d2"; c.fillRect(0, 0, 1024, 1024); });
    rosto.map = claro;
    const f = malha(new CircleGeometry(0.65, 96), rosto, 0, 0, 0.0395), v = malha(new CircleGeometry(0.65, 96), rosto, 0, 0, -0.0605); v.rotation.y = Math.PI; f.castShadow = v.castShadow = false; corpo.add(f, v);
    corpo.add(malha(new TorusGeometry(0.075, 0.02, 12, 32), ouro, 0, 0.83, 0));
    const tec = tela(128, 1024, (c, w, h) => { const cs = [COR.azul, "#2BB3E6", COR.amarelo, "#E5483B", COR.verde]; for (let i = 0; i < 16; i++) { c.fillStyle = cs[i % 5]; c.fillRect(0, i * 64, w, 64); c.fillStyle = cs[(i + 2) % 5]; if (i % 3 === 0) { c.beginPath(); c.arc(64, i * 64 + 32, 22, 0, TAU); c.fill(); } else if (i % 3 === 1) c.fillRect(20, i * 64 + 20, 88, 22); else { c.beginPath(); c.moveTo(20, i * 64 + 56); c.lineTo(64, i * 64 + 8); c.lineTo(108, i * 64 + 56); c.fill(); } } });
    const tira = (lado) => { const ge = new PlaneGeometry(0.2, 1.7, 1, 1), m = malha(ge, new MeshStandardMaterial({ map: tec, side: DoubleSide, roughness: 0.8 })); m.position.set(lado * 0.27, 1.68, lado * 0.02); m.rotation.z = -lado * 0.33; return m; };
    const fitas = new Group(); fitas.add(tira(-1), tira(1)); g.add(fitas);
    g.userData = { corpo, fitas };
    return g;
  }

  /* ---------- montagem ---------- */
  const rolo = criarRolo(), lapis = criarLapis(), livro = criarLivro(), celular = criarCelular(), fita = criarFita(), anel = criarAnel(), medalha = criarMedalha();
  const palco = new Group(); palco.add(rolo, lapis, livro, celular, fita, anel, medalha); cena.add(palco);

  /* quadros-chave: [x, y, z, rx, ry, rz, escala] em cada cena (0 a 5) */
  const F = null;
  const chaves = {
    rolo: [[-0.42, 0.2, 0, -0.06, 0.42, 0, 0.78], [-0.2, 0.3, -1.2, 0, 1.4, 0, 0], [0.6, -0.6, -1, 0, 1, 0, 0], [-0.05, 0.12, 0, 0, 0.5, 0, 0.82], [-0.4, 0.8, -1, 0, 1.6, 0, 0], F],
    lapis: [[0.23, -0.14, 0.62, -0.05, 0.3, 0.02, 1.0], [0.7, 0.8, 0, 0, 0, -1.2, 0], [-0.5, -0.02, 0.62, 0.35, 0.2, -0.62, 0.9], [0.6, 0.7, 0, 0, 0, -1.5, 0], F, F],
    livro: [[0.5, 0.12, -0.2, -0.05, -0.42, 0, 0.98], [0.5, 0.8, -1, -0.3, -0.4, 0, 0], [-0.2, -0.05, -0.1, -0.42, 0.18, 0.05, 1.02], [-0.5, 0.5, -1, -0.5, 0, 0, 0], [0, -0.22, 0, -0.98, 0, 0, 1.18], [0, 0.7, -1, -1.2, 0, 0, 0]],
    celular: [F, [0.9, -0.7, -1, 0, -1, 0, 0], [0.62, 0.12, 0.35, -0.08, -0.38, -0.08, 0.98], [1, 0.7, 0, 0, -1.4, 0, 0], F, F],
    fita: [F, F, F, [-0.05, 0.12, 0, 0, 0.5, 0, 0.82], F, F],
    anel: [[-0.42, 0.2, -0.4, 0.1, 0, 0, 0], [0, 0.07, 0, 0.13, 0, 0, 0.76], [0, 0.6, -1, 0.1, 0, 0, 0], F, F, F],
    medalha: [F, F, [1, -0.8, 0.5, 0, -2, 0, 0], [0.78, 0.62, 0.7, 0, -0.25, 0, 0.42], [0, 0.6, -0.5, 0, -3, 0, 0], [0, -0.22, 0, 0, 0, 0, 1.0]]
  };
  const objs = { rolo, lapis, livro, celular, fita, anel, medalha };
  const unid = [[2.35, 2.05], [2.15, 1.2], [2.3, 1.75], [2.5, 2.25], [2.3, 1.62], [1.7, 2.4]];
  const N_CENAS = ancoras.length;

  let W = 0, H = 0, medidas = [], alvo = 0, atual = 0, giros = new Array(N_CENAS).fill(0), vel = new Array(N_CENAS).fill(0), inclina = 0, px = 0, py = 0, ax = 0, ay = 0;
  let video = 0, anguloVideo = 0, parada = -1, sobre = -1, quad = 0, ultimo = 0, visivel = true, primeira = true, lift = [0, 0, 0, 0, 0];

  function medir() {
    W = innerWidth; H = canvas.clientHeight || innerHeight;
    render.setPixelRatio(Math.min(devicePixelRatio || 1, simples ? 1.25 : W < 700 ? 2 : 1.75));
    render.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    medidas = ancoras.map((a) => { const r = a.getBoundingClientRect(), s = a.closest("section").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height, c: r.top + scrollY + r.height / 2, fim: s.bottom + scrollY }; });
    calcular(); pedir();
  }
  function calcular() {
    const v = scrollY + H / 2; let s = 0;
    if (v >= medidas[N_CENAS - 1].c) s = N_CENAS - 1;
    else for (let i = 0; i < N_CENAS - 1; i++) if (v >= medidas[i].c && v < medidas[i + 1].c) { const t = (v - medidas[i].c) / (medidas[i + 1].c - medidas[i].c); s = i + (W < 832 ? (t < 0.5 ? 0 : 1) : suave(clamp((t - 0.24) / 0.52, 0, 1))); }
    alvo = menosMovimento.matches ? Math.round(s) : s;
    const dentro = scrollY < medidas[N_CENAS - 1].fim + 40;
    if (dentro !== visivel) { visivel = dentro; canvas.style.visibility = dentro ? "visible" : "hidden"; }
  }

  const kf = (k, i) => chaves[k][i];
  function aplicar(nome, s) {
    const o = objs[nome], i = Math.min(Math.floor(s), N_CENAS - 2), t = s - i; let a = kf(nome, i), b = kf(nome, i + 1);
    if (!a && !b) { o.visible = false; return null; }
    if (!a) a = [...b.slice(0, 6), 0]; if (!b) b = [...a.slice(0, 6), 0];
    const v = a.map((x, j) => lerp(x, b[j], t));
    o.visible = v[6] > 0.02;
    o.position.set(v[0], v[1], v[2]); o.rotation.set(v[3], v[4], v[5]); o.scale.setScalar(Math.max(v[6], 0.0001));
    return v;
  }
  const janelaDe = (s, i) => clamp(1 - Math.abs(s - i) * 1.8, 0, 1);

  function quadro(t) {
    quad = 0; const dt = Math.min(0.05, (t - ultimo) / 1000 || 0.016); ultimo = t;
    const k = primeira || menosMovimento.matches ? 1 : 1 - Math.exp(-dt * 11);
    atual += (alvo - atual) * k; ax += (px - ax) * k * 0.6; ay += (py - ay) * k * 0.6;
    let mexe = Math.abs(alvo - atual) > 0.0004 || Math.abs(px - ax) + Math.abs(py - ay) > 0.002;
    /* cenas 0, 2, 3 e 4: o conjunto inteiro gira junto e volta ao lugar, como preso por uma mola.
       Cenas 1 (rolo de vídeos) e 5 (medalha): giram livres, com embalo. */
    for (let i = 0; i < N_CENAS; i++) {
      if (arrasto && arrasto.i === i) continue;
      if (i === 5) { giros[5] += vel[5] * dt; vel[5] *= Math.exp(-dt * 1.7); if (Math.abs(vel[5]) > 0.03) mexe = true; else { vel[5] = 0; const face = Math.round(giros[5] / Math.PI) * Math.PI, d = face - giros[5]; if (Math.abs(d) > 0.002) { giros[5] += d * k * 0.35; mexe = true; } } }
      else if (i !== 1 && giros[i]) { giros[i] *= Math.exp(-dt * 5); if (Math.abs(giros[i]) > 0.002) mexe = true; else giros[i] = 0; }
    }
    const s = atual, i = Math.min(Math.floor(s), N_CENAS - 2), f = W < 832 ? Math.round(s - i) : s - i;

    /* posição e tamanho vêm das caixas do HTML */
    const altura = 2 * DIST * Math.tan(MathUtils.degToRad(FOV / 2)), ppu = H / altura;
    const lugar = (n) => { const m = medidas[n], u = unid[n]; return [(m.x - W / 2) / ppu, -(m.y - scrollY - H / 2) / ppu, Math.min(m.w / u[0], m.h / u[1]) / ppu]; };
    const a = lugar(i), b = lugar(i + 1);
    palco.position.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), 0); /* no celular, a troca acontece fora da tela: cada objeto fica preso à própria seção */
    palco.scale.setScalar(Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), f)));
    const mola = (n) => (n === 1 || n === 5 ? 0 : Math.tanh(giros[n] * 0.9) * 0.75) * janelaDe(s, n);
    const alvoInc = mola(0) + mola(2) + mola(3) + mola(4); inclina += (alvoInc - inclina) * (menosMovimento.matches ? 1 : 1 - Math.exp(-dt * 18));
    if (Math.abs(alvoInc - inclina) > 0.001) mexe = true;
    palco.rotation.set(ay * 0.09, ax * 0.14 + inclina, 0);

    for (const n in objs) aplicar(n, s);
    const w = (n) => janelaDe(s, n);
    rolo.userData.giro.rotation.z = -s * 3.2 - inclina * 2.2;
    livro.userData.abrir(lerp(0.52, 1, suave(clamp(s, 0, 1)))); livro.userData.usarMapa(s > 3);
    fita.userData.ate(suave(clamp((s - 2.35) / 0.6, 0, 1)));

    /* anel de vídeos */
    const alvoAng = -video * PASSO; let d = alvoAng - anguloVideo; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (!(arrasto && arrasto.i === 1)) { anguloVideo += d * (menosMovimento.matches ? 1 : k * 0.55); if (Math.abs(d) > 0.001) mexe = true; }
    anel.userData.giro.rotation.y = anguloVideo + (s - 1) * 1.6 * (s < 1 ? 1 : 0.6);

    /* cidade que se levanta */
    const cid = livro.userData.cidade; cid.visible = s > 3.15 && s < 4.9;
    if (cid.visible) {
      const pop = (n) => suave(clamp((s - 3.42 - n * 0.055) / 0.3, 0, 1)) * (1 - suave(clamp((s - 4.35) / 0.4, 0, 1)));
      const ergue = (e, n, l) => { const p = pop(n); e.rotation.x = p * Math.PI / 2; e.scale.setScalar(Math.max(0.001, 0.5 + 0.5 * p) * (1 + l * 0.2)); e.visible = p > 0.01; };
      cid.userData.fundo.forEach((e, n) => ergue(e, n, 0));
      cid.userData.predios.forEach((e, n) => { const q = n === parada ? 1 : n === sobre ? 0.45 : 0; const dl = q - lift[n]; lift[n] += dl * k * 0.7; if (Math.abs(dl) > 0.004) mexe = true; ergue(e, n + 1, lift[n]); e.position.z = 0.13 + lift[n] * 0.05; });
    }
    /* medalha */
    const mc = medalha.userData; mc.corpo.rotation.y = giros[5] * w(5) + (5 - Math.max(s, 4)) * 4 * (s > 4 ? 1 : 0); mc.fitas.visible = s > 4.05;
    mc.fitas.rotation.y = Math.sin(giros[5]) * 0.06;

    render.render(cena, cam); primeira = false;
    if (mexe && visivel) pedir();
  }
  function pedir() { if (!quad) quad = requestAnimationFrame(quadro); }

  /* ---------- interação ---------- */
  let arrasto = null; const raio = new Raycaster(), pt = new Vector2();
  const acertar = (e, alvos) => { pt.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); raio.setFromCamera(pt, cam); return raio.intersectObjects(alvos, true)[0]; };
  ancoras.forEach((a, i) => {
    a.addEventListener("pointerdown", (e) => { if (e.button) return; arrasto = { i, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), ang: anguloVideo }; vel[i] = 0; try { a.setPointerCapture(e.pointerId); } catch (_) {} a.classList.add("pegou"); });
    a.addEventListener("pointermove", (e) => {
      if (!arrasto && i === 4 && e.pointerType === "mouse") { const h = acertar(e, livro.userData.cidade.userData.predios), n = h && h.object.userData.parada !== undefined ? h.object.userData.parada : -1; if (n !== sobre) { sobre = n; a.style.cursor = n < 0 ? "" : "pointer"; pedir(); } }
      if (!arrasto || arrasto.i !== i) return; const dx = (e.clientX - arrasto.x) / Math.max(160, medidas[i].w), agora = performance.now();
      if (i === 1) anguloVideo += dx * 2.2; else { const passo = dx * (i === 5 ? 4 : 2.4); giros[i] += passo; const v = clamp(passo / Math.max(0.012, (agora - arrasto.t) / 1000), -9, 9); vel[i] = lerp(vel[i], v, 0.35); }
      arrasto.x = e.clientX; arrasto.t = agora; pedir();
    });
    a.addEventListener("pointerleave", () => { if (i === 4 && sobre >= 0) { sobre = -1; a.style.cursor = ""; pedir(); } });
    const soltar = (e) => {
      if (arrasto && arrasto.i === i && Math.abs(e.clientX - arrasto.x0) > 12) document.dispatchEvent(new CustomEvent("girou", { detail: i }));
      if (arrasto && arrasto.i === i && performance.now() - arrasto.t > 90) vel[i] = 0;
      if (!arrasto || arrasto.i !== i) return; const clique = Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) < 6, puxou = e.clientX - arrasto.x0; arrasto = null; a.classList.remove("pegou");
      if (e.type === "pointercancel") { pedir(); return; }
      if (i === 1) { let n = ((Math.round(-anguloVideo / PASSO) % 7) + 7) % 7; if (clique) { const h = acertar(e, anel.userData.quadros); if (h) n = h.object.userData.video; } else if (n === video && Math.abs(puxou) > 24) n = (video + (puxou < 0 ? 1 : 6)) % 7; document.dispatchEvent(new CustomEvent("video", { detail: n })); }
      if (i === 4 && clique) { const h = acertar(e, livro.userData.cidade.userData.predios); if (h && h.object.userData.parada !== undefined) document.dispatchEvent(new CustomEvent("parada", { detail: h.object.userData.parada })); }
      if (i === 5 && clique) vel[5] = 7;
      pedir();
    };
    a.addEventListener("pointerup", soltar); a.addEventListener("pointercancel", soltar);
  });
  document.addEventListener("video", (e) => { video = e.detail; pedir(); });
  document.addEventListener("parada", (e) => { parada = e.detail; pedir(); });
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { if (arrasto || e.pointerType !== "mouse") return; px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; if (visivel && !menosMovimento.matches) pedir(); }, { passive: true });
  addEventListener("scroll", () => { calcular(); if (visivel) pedir(); }, { passive: true });
  addEventListener("resize", medir);
  new ResizeObserver(medir).observe(document.body);
  menosMovimento.addEventListener?.("change", () => { calcular(); pedir(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); raiz.classList.remove("com-3d"); });
  canvas.addEventListener("webglcontextrestored", () => { raiz.classList.add("com-3d"); pedir(); });
  document.fonts?.ready.then(medir);
  medir(); atual = alvo; raiz.classList.add("com-3d");
}
