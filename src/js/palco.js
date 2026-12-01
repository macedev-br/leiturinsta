/* Palco 3D do Leiturinsta: WebGL puro, sem biblioteca.
   Três objetos (rolo de filme, livro aberto, lápis que escreve) guiados pela rolagem.
   Cada seção com data-cena="N" diz qual objeto aparece quando ela está no centro da tela. */
(function () {
  "use strict";
  var canvas = document.getElementById("palco");
  if (!canvas) return;
  var root = document.documentElement;
  var TAU = Math.PI * 2;
  var mqReduz = window.matchMedia("(prefers-reduced-motion: reduce)");
  var botao = document.querySelector(".palco-controle");

  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var pausado = ler("palco-pausa") === "1" || mqReduz.matches;
  var gl = null, prog = null, loc = {}, malhas = null, ativo = false;
  var cores = {};

  /* ---------- matrizes (coluna-principal) ---------- */
  var M = {
    id: function () { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
    mul: function (a, b) {
      var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
      return o;
    },
    persp: function (fov, asp, n, f) {
      var t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
      o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
      return o;
    },
    t: function (x, y, z) { var o = M.id(); o[12] = x; o[13] = y; o[14] = z; return o; },
    s: function (x, y, z) { var o = M.id(); o[0] = x; o[5] = y === undefined ? x : y; o[10] = z === undefined ? x : z; return o; },
    rx: function (a) { var c = Math.cos(a), s = Math.sin(a), o = M.id(); o[5] = c; o[6] = s; o[9] = -s; o[10] = c; return o; },
    ry: function (a) { var c = Math.cos(a), s = Math.sin(a), o = M.id(); o[0] = c; o[2] = -s; o[8] = s; o[10] = c; return o; },
    rz: function (a) { var c = Math.cos(a), s = Math.sin(a), o = M.id(); o[0] = c; o[1] = s; o[4] = -s; o[5] = c; return o; },
    cad: function () { var r = arguments[0]; for (var i = 1; i < arguments.length; i++) r = M.mul(r, arguments[i]); return r; },
    nm: function (m) { return new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]); }
  };

  /* ---------- geometria procedural ---------- */
  function Malha() { this.a = []; this.o = [0, 0, 0]; }
  Malha.prototype.v = function (p, n, u) {
    this.a.push(p[0] + this.o[0], p[1] + this.o[1], p[2] + this.o[2], n[0], n[1], n[2], u ? u[0] : 0, u ? u[1] : 0);
  };
  Malha.prototype.f32 = function () { return new Float32Array(this.a); };

  /* tronco de cone/cilindro no eixo z: raio r0 em z0, raio r1 em z1 */
  function tronco(m, r0, r1, z0, z1, seg, op) {
    op = op || {};
    var h = z1 - z0, dr = r0 - r1, sg = op.dentro ? -1 : 1;
    function P(r, a, z) { return [Math.cos(a) * r, Math.sin(a) * r, z]; }
    function N(a) {
      var x = Math.cos(a) * h, y = Math.sin(a) * h, z = dr, l = Math.hypot(x, y, z) || 1;
      return [sg * x / l, sg * y / l, sg * z / l];
    }
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2;
      var n0 = op.liso === false ? N(am) : N(a0), n1 = op.liso === false ? N(am) : N(a1);
      m.v(P(r0, a0, z0), n0); m.v(P(r0, a1, z0), n1); m.v(P(r1, a1, z1), n1);
      m.v(P(r0, a0, z0), n0); m.v(P(r1, a1, z1), n1); m.v(P(r1, a0, z1), n0);
    }
  }
  /* disco ou coroa circular perpendicular a z */
  function disco(m, r, z, seg, nz, r0) {
    r0 = r0 || 0;
    var n = [0, 0, nz];
    function P(rr, a) { return [Math.cos(a) * rr, Math.sin(a) * rr, z]; }
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU;
      if (r0 === 0) { m.v([0, 0, z], n); m.v(P(r, a0), n); m.v(P(r, a1), n); }
      else {
        m.v(P(r0, a0), n); m.v(P(r, a0), n); m.v(P(r, a1), n);
        m.v(P(r0, a0), n); m.v(P(r, a1), n); m.v(P(r0, a1), n);
      }
    }
  }
  function caixa(m, x0, x1, y0, y1, z0, z1) {
    function q(a, b, c, d, n) { m.v(a, n); m.v(b, n); m.v(c, n); m.v(a, n); m.v(c, n); m.v(d, n); }
    q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0]);
    q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [0, 0, 1]);
    q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [0, 0, -1]);
    q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [1, 0, 0]);
    q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]);
  }

  /* página curva: preenche um Float32Array com (N segmentos) x 2 triângulos */
  var PN = 26, PW = 1.0, PD = 1.4;
  function pagina(buf, angulo, dy) {
    var xs = [0], ys = [dy || 0], as = [], i, a;
    for (i = 0; i <= PN; i++) as.push(angulo(i / PN));
    for (i = 1; i <= PN; i++) {
      a = (as[i - 1] + as[i]) / 2;
      xs.push(xs[i - 1] + Math.cos(a) * PW / PN);
      ys.push(ys[i - 1] + Math.sin(a) * PW / PN);
    }
    var k = 0, z0 = -PD / 2, z1 = PD / 2;
    function put(i2, z, v) {
      buf[k++] = xs[i2]; buf[k++] = ys[i2]; buf[k++] = z;
      buf[k++] = -Math.sin(as[i2]); buf[k++] = Math.cos(as[i2]); buf[k++] = 0;
      buf[k++] = i2 / PN; buf[k++] = v;
    }
    for (i = 0; i < PN; i++) {
      put(i, z0, 0); put(i + 1, z0, 0); put(i, z1, 1);
      put(i, z1, 1); put(i + 1, z0, 0); put(i + 1, z1, 1);
    }
    return buf;
  }

  /* traço em caligrafia: x avança e y gira em laços, como a letra cursiva */
  var LN = 260;
  function ponto(t) {
    var th = t * TAU * 5.2;
    return [(t - 0.5) * 3.3 - 0.17 * Math.sin(th), 0.17 * Math.cos(th) + 0.1 * Math.sin(t * TAU * 1.1) - 0.17];
  }
  function fita() {
    var m = new Malha(), w = 0.034, n = [0, 0, 1], i, pts = [];
    for (i = 0; i <= LN; i++) {
      var p = ponto(Math.max(0, (i - 0.5) / LN)), q = ponto(Math.min(1, (i + 0.5) / LN)), c = ponto(i / LN);
      var dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      pts.push({ a: [c[0] - dy / l * w, c[1] + dx / l * w, 0], b: [c[0] + dy / l * w, c[1] - dx / l * w, 0] });
    }
    for (i = 0; i < LN; i++) {
      var A = pts[i], B = pts[i + 1];
      m.v(A.a, n); m.v(A.b, n); m.v(B.a, n); m.v(B.a, n); m.v(A.b, n); m.v(B.b, n);
    }
    return m;
  }

  /* fita de filme: sai de trás do rolo, faz uma curva e entra no livro. u = quadros ao longo do comprimento */
  var FQ = 120, FL = 0, FRM = 0.2, ROLO_Y = 0.62;
  function bez(t) {
    var P = [[0.06, ROLO_Y, -0.45], [1.3, 0.5, -0.3], [1.2, -0.5, 0.05], [0.26, -0.78, 0.2]], k = 1 - t, r = [0, 0, 0];
    for (var i = 0; i < 3; i++) r[i] = k * k * k * P[0][i] + 3 * k * k * t * P[1][i] + 3 * k * t * t * P[2][i] + t * t * t * P[3][i];
    return r;
  }
  function tira() {
    var m = new Malha(), w = 0.115, i, p, q, acc = [0], n = [0, 0, 1], pts = [], k;
    for (i = 1; i <= FQ; i++) { p = bez((i - 1) / FQ); q = bez(i / FQ); acc.push(acc[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    FL = acc[FQ];
    for (i = 0; i <= FQ; i++) {
      p = bez(Math.max(0, (i - 0.5) / FQ)); q = bez(Math.min(1, (i + 0.5) / FQ));
      var dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, c = bez(i / FQ);
      pts.push({ a: [c[0] - dy / l * w, c[1] + dx / l * w, c[2]], b: [c[0] + dy / l * w, c[1] - dx / l * w, c[2]], u: (FL - acc[i]) / FRM });
    }
    for (i = 0; i < FQ; i++) {
      var P0 = pts[i], P1 = pts[i + 1];
      m.v(P0.a, n, [P0.u, 1]); m.v(P0.b, n, [P0.u, 0]); m.v(P1.a, n, [P1.u, 1]);
      m.v(P1.a, n, [P1.u, 1]); m.v(P0.b, n, [P0.u, 0]); m.v(P1.b, n, [P1.u, 0]);
    }
    return m;
  }

  function construir() {
    var T = 0.14, i, a, m;
    var r = {};

    /* rolo: faces com furos (descartados no shader), borda, e acabamento amarelo */
    m = new Malha(); disco(m, 1, T, 96, 1); disco(m, 1, -T, 96, -1); r.reelFaces = m.f32();
    m = new Malha(); tronco(m, 1, 1, -T, T, 96); r.reelBorda = m.f32();
    m = new Malha();
    for (i = 0; i < 6; i++) {
      a = i / 6 * TAU + 0.26; m.o = [Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0];
      tronco(m, 0.2, 0.2, -T, T, 28, { dentro: true });
    }
    m.o = [0, 0, 0];
    tronco(m, 0.13, 0.13, -T - 0.06, T + 0.06, 28, { dentro: true });
    tronco(m, 0.27, 0.27, -T - 0.06, T + 0.06, 36);
    disco(m, 0.27, T + 0.06, 36, 1, 0.13); disco(m, 0.27, -T - 0.06, 36, -1, 0.13);
    r.reelAmarelo = m.f32();

    /* livro */
    m = new Malha();
    caixa(m, -0.03, PW + 0.07, -0.115, -0.065, -PD / 2 - 0.05, PD / 2 + 0.05);
    caixa(m, -0.07, 0.07, -0.115, 0.0, -PD / 2 - 0.05, PD / 2 + 0.05);
    r.capa = m.f32();
    m = new Malha(); caixa(m, 0, PW, -0.065, -0.004, -PD / 2, PD / 2); r.bloco = m.f32();
    var est = new Float32Array(PN * 6 * 8);
    pagina(est, function () { return 0; });
    r.folha = est;
    r.voo = new Float32Array(PN * 6 * 8);

    /* lápis (eixo z, ponta em z=0) */
    m = new Malha(); tronco(m, 0, 0.032, 0, 0.1, 18); r.grafite = m.f32();
    m = new Malha(); tronco(m, 0, 0.11, 0, 0.42, 22); r.madeira = m.f32();
    m = new Malha(); tronco(m, 0.11, 0.11, 0.42, 2.0, 6, { liso: false }); r.corpo = m.f32();
    m = new Malha(); tronco(m, 0.12, 0.12, 2.0, 2.2, 22); disco(m, 0.12, 2.2, 22, 1); r.metal = m.f32();
    m = new Malha(); tronco(m, 0.108, 0.108, 2.2, 2.42, 22); disco(m, 0.108, 2.42, 22, 1); r.borracha = m.f32();
    r.fita = fita().f32();
    r.tira = tira().f32();
    return r;
  }

  /* ---------- GL ---------- */
  var VS = "attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uMVP;uniform mat3 uNM;varying vec3 vN;varying vec3 vP;varying vec2 vU;void main(){vN=uNM*aN;vP=aP;vU=aU;gl_Position=uMVP*vec4(aP,1.0);}";
  var FS = "precision mediump float;varying vec3 vN;varying vec3 vP;varying vec2 vU;uniform vec3 uC;uniform vec3 uC2;uniform vec3 uC3;uniform vec3 uL;uniform float uMode;uniform float uRev;uniform float uTail;uniform float uTime;" +
    "void main(){" +
    "vec3 n=normalize(vN);if(n.z<0.0&&uMode>1.5&&uMode<2.5)n=-n;" +
    "vec3 col=uC;" +
    "if(uMode>0.5&&uMode<1.5){vec2 p=vP.xy;float r=length(p);if(r<0.13)discard;" +
    "for(int i=0;i<6;i++){float a=float(i)*1.0471976+0.26;vec2 c=vec2(cos(a),sin(a))*0.56;if(length(p-c)<0.2)discard;}" +
    "if(abs(r-0.9)<0.014)col=uC2;}" +
    "if(uMode>1.5&&uMode<2.5){float u=vU.x,v=vU.y;float row=floor(v*13.0);float rv=uRev*13.0;" +
    "float on=rv>row+1.0?1.0:(rv>row?step(u,0.14+fract(rv)*0.74):0.0);" +
    "float lin=step(fract(v*13.0),0.2)*step(0.14,u)*step(u,0.88)*step(0.06,v)*step(v,0.94)*on;col=mix(uC,uC2,lin*0.85);}" +
    "if(uMode>2.5){float f=fract(vU.x-uTime);float L=vU.x;if(L>uRev||L<uTail)discard;" +
    "float borda=step(vU.y,0.17)+step(0.83,vU.y);" +
    "if(borda>0.5){col=(f>0.3&&f<0.7&&vU.y>0.04&&vU.y<0.96)?uC3:uC;}" +
    "else{float q=step(0.1,f)*step(f,0.9)*step(0.24,vU.y)*step(vU.y,0.76);col=mix(uC,uC2,q);}}" +
    "float d=dot(n,normalize(uL));" +
    "vec3 hi=mix(col,vec3(1.0),0.1);vec3 lo=mix(col,vec3(0.0),0.26);" +
    "vec3 o=d>0.45?hi:(d>-0.05?col:lo);" +
    "float rim=pow(1.0-abs(n.z),3.0);o=mix(o,hi,rim*0.35);" +
    "if(uMode>2.5)o=col;" +
    "gl_FragColor=vec4(o,1.0);}";

  function shader(t, s) {
    var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  }

  function buffer(arr, dinamico) {
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, arr, dinamico ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    return { b: b, n: arr.length / 8 };
  }

  function iniciarGL() {
    gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return false;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
    } catch (e) { return false; }
    ["aP", "aN", "aU"].forEach(function (k) { loc[k] = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(loc[k]); });
    ["uMVP", "uNM", "uC", "uC2", "uC3", "uL", "uMode", "uRev", "uTail", "uTime"].forEach(function (k) { loc[k] = gl.getUniformLocation(prog, k); });
    var g = construir();
    malhas = {};
    Object.keys(g).forEach(function (k) { malhas[k] = buffer(g[k], k === "voo"); });
    malhas._voo = g.voo;
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.uniform3f(loc.uL, -0.45, 0.75, 0.65);
    return true;
  }

  /* ---------- cores do tema ---------- */
  function hex(s) {
    s = (s || "").trim();
    if (s[0] === "#") {
      if (s.length === 4) s = "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
      return [parseInt(s.substr(1, 2), 16) / 255, parseInt(s.substr(3, 2), 16) / 255, parseInt(s.substr(5, 2), 16) / 255];
    }
    return [0.5, 0.5, 0.5];
  }
  function lerCores() {
    var cs = getComputedStyle(root);
    function g(n, d) { var v = cs.getPropertyValue(n); return v && v.trim() ? hex(v) : hex(d); }
    cores = {
      corpo: g("--p3-corpo", "#0D2230"), pagina: g("--p3-pagina", "#FFFFFF"), traco: g("--p3-traco", "#0D2230"),
      madeira: g("--p3-madeira", "#EBCF9F"), metal: g("--p3-metal", "#9CAEB9"), grafite: g("--p3-grafite", "#0D2230"),
      amarelo: hex("#F2B300"), vermelho: hex("#D93A2E"), papel: g("--p3-pagina", "#FFFFFF")
    };
  }

  /* ---------- trilha de rolagem: seção ↔ cena ---------- */
  var trilha = [], alvoS = 0, s = 0, rolagemY = 0, ultimaRolagem = 0, ptX = 0, ptY = 0, ptAlvoX = 0, ptAlvoY = 0;
  function medir() {
    trilha = [];
    var els = document.querySelectorAll("[data-cena]:not(canvas)"), sy = window.scrollY;
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      trilha.push({ y: sy + r.top + r.height / 2, v: parseFloat(els[i].getAttribute("data-cena")) });
    }
    trilha.sort(function (a, b) { return a.y - b.y; });
  }
  function cenaEm(y) {
    if (!trilha.length) return 0;
    if (y <= trilha[0].y) return trilha[0].v;
    for (var i = 1; i < trilha.length; i++) {
      if (y <= trilha[i].y) {
        var a = trilha[i - 1], b = trilha[i], t = (y - a.y) / Math.max(1, b.y - a.y);
        return a.v + (b.v - a.v) * t;
      }
    }
    return trilha[trilha.length - 1].v;
  }

  /* ---------- tamanho ---------- */
  var larg = 0, alt = 0, dpr = 1;
  function dimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);
    larg = Math.max(1, Math.round(window.innerWidth * dpr));
    alt = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== larg || canvas.height !== alt) { canvas.width = larg; canvas.height = alt; }
    gl.viewport(0, 0, larg, alt);
  }

  /* ---------- desenho ---------- */
  var VP = M.id();
  var X = { rev: 1, tail: -1, tempo: 0, c3: [1, 1, 1] };
  function malha(nome, modelo, cor, cor2, modo) {
    var mh = malhas[nome];
    gl.bindBuffer(gl.ARRAY_BUFFER, mh.b);
    gl.vertexAttribPointer(loc.aP, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(loc.aN, 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(loc.aU, 2, gl.FLOAT, false, 32, 24);
    gl.uniformMatrix4fv(loc.uMVP, false, M.mul(VP, modelo));
    gl.uniformMatrix3fv(loc.uNM, false, M.nm(modelo));
    gl.uniform3fv(loc.uC, cor);
    gl.uniform3fv(loc.uC2, cor2 || cor);
    gl.uniform3fv(loc.uC3, X.c3);
    gl.uniform1f(loc.uMode, modo || 0);
    gl.uniform1f(loc.uRev, X.rev);
    gl.uniform1f(loc.uTail, X.tail);
    gl.uniform1f(loc.uTime, X.tempo);
    gl.drawArrays(gl.TRIANGLES, 0, mh.n);
  }
  function suave(x) { return x * x * (3 - 2 * x); }
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function mix(a, b, t) { return a + (b - a) * t; }
  var anel = null;
  function criarAnel() {
    var NS = "http://www.w3.org/2000/svg", el = document.createElementNS(NS, "svg");
    el.setAttribute("class", "palco-anel"); el.setAttribute("aria-hidden", "true"); el.setAttribute("viewBox", "-100 -100 200 200");
    el.innerHTML = '<defs><path id="anel-c" d="M0 -86A86 86 0 1 1 -0.01 -86"/></defs><text><textPath href="#anel-c" startOffset="0" textLength="540" lengthAdjust="spacing">Cenas em Movimento\u00A0\u00A0—\u00A0\u00A0Cenas em Movimento\u00A0\u00A0—\u00A0\u00A0Cenas em Movimento\u00A0\u00A0—\u00A0\u00A0</textPath></text>';
    document.body.appendChild(el); anel = el;
  }
  function posAnel(cx, cy, raio, op, rot) {
    if (!anel) criarAnel();
    var d = raio * 2;
    anel.style.width = anel.style.height = d + "px";
    anel.style.left = (cx - raio) + "px"; anel.style.top = (cy - raio) + "px";
    anel.style.opacity = op.toFixed(3);
    anel.style.transform = "rotate(" + rot.toFixed(2) + "deg)";
  }

  function quadro(sv, t, estatico) {
    var aspecto = larg / alt, fov = 30 * Math.PI / 180, dist = 7;
    var hh = Math.tan(fov / 2) * dist, hw = hh * aspecto;
    var vertical = aspecto < 0.9;
    var u, xo, yo;
    if (vertical) { u = Math.min(hw * 0.66, hh * 0.26); xo = 0; yo = hh * mix(0.56, 0.42, suave(lim(sv / 0.55, 0, 1))); }
    else { u = Math.min(hh * 0.62, hw * 0.42); xo = hw * 0.46; yo = 0.0; }
    VP = M.mul(M.persp(fov, aspecto, 0.1, 40), M.t(0, 0, -dist));
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    canvas.style.opacity = vertical ? (sv < 1.05 ? 1 : sv < 1.7 ? mix(1, 0.16, suave(lim((sv - 1.05) / 0.2, 0, 1))) : mix(0.16, 1, suave(lim((sv - 1.7) / 0.25, 0, 1)))).toFixed(3) : 1;

    var px = estatico ? 0 : ptX, py = estatico ? 0 : ptY;
    var flutua = estatico ? 0 : Math.sin(t * 0.8) * 0.04;
    var lay = suave(lim(sv / 0.55, 0, 1));                 /* hero -> rolo e livro lado a lado */
    var sobe = suave(lim((sv - 0.95) / 0.55, 0, 1));        /* livro assume o centro */
    /* rolo e fita saem juntos, subindo, para o livro ficar sozinho */
    var E = suave(lim((sv - 0.86) / 0.32, 0, 1));
    var subida = E * (hh - (yo + ROLO_Y * u) + u * 1.1);
    var wB = suave(lim((sv - 0.38) / 0.26, 0, 1)) * (1 - suave(lim((sv - 1.55) / 0.35, 0, 1)));
    var wP = suave(lim((sv - 1.6) / 0.4, 0, 1));
    var m;
    X.c3 = cores.papel; X.tempo = (estatico ? 0 : t * 0.35) + rolagemY * 0.0035;

    /* rolo de filme, com a fita saindo dele */
    var ry0 = mix(0, ROLO_Y, lay) * u;
    if (E < 0.995) {
      var esc = mix(1.0, 0.5, lay) * u;
      var giro = (estatico ? 0 : t * 0.16) + rolagemY * 0.0021;
      m = M.cad(M.t(xo, yo + ry0 + flutua + subida, 0), M.rx(-0.22 + py * 0.12), M.ry(0.5 + px * 0.22 - E * 1.2), M.rz(giro), M.s(esc));
      X.rev = 1; X.tail = -1;
      malha("reelFaces", m, cores.corpo, cores.amarelo, 1);
      malha("reelBorda", m, cores.corpo, cores.amarelo, 0);
      malha("reelAmarelo", m, cores.amarelo, cores.amarelo, 0);
      /* anel de texto ao redor do rolo */
      var cx = window.innerWidth * (0.5 + xo / (2 * hw)), cy = window.innerHeight * (0.5 - (yo + ry0 + flutua + subida) / (2 * hh));
      var rpx = esc / hh * window.innerHeight * 0.5 * 1.26;
      posAnel(cx, cy, rpx, suave(lim((sv - 0.08) / 0.3, 0, 1)) * (1 - suave(lim((sv - 0.8) / 0.25, 0, 1))) * 0.9, giro * 22);
    } else if (anel) { anel.style.opacity = 0; }

    /* fita de filme: da gravação para a página */
    var cabeca = lim((sv - 0.48) / 0.27, 0, 1), cauda = lim((sv - 0.84) / 0.28, 0, 1);
    if (cabeca > 0.01 && cauda < 0.99 && E < 0.995) {
      /* a fita nasce no livro, cresce até o centro do rolo e depois recolhe para dentro dele */
      var gF = M.cad(M.t(xo, yo + ry0 + flutua + subida, 0), M.rx(py * 0.05), M.ry(px * 0.1), M.t(0, -ROLO_Y * u, 0), M.s(u));
      X.rev = cabeca * FL / FRM; X.tail = cauda * FL / FRM;
      malha("tira", gF, cores.corpo, cores.amarelo, 3);
    }

    /* livro aberto: a gravação é transcrita; cada avanço vira uma página */
    if (wB > 0.01) {
      var by = mix(-0.72, 0, sobe) * u, bs = mix(0.58, 0.95, sobe) * u;
      var prog = estatico ? 0 : Math.max(0, (sv - 1.0) * 3.4);
      var k = Math.floor(prog), f = prog - k;
      if (prog > 5.9) { k = 5; f = 0.999; }
      var e = suave(f), ang0 = 8 * Math.PI / 180, ang1 = Math.PI - ang0;
      var th = ang0 + e * (ang1 - ang0), curl = Math.sin(Math.PI * e) * 0.95;
      pagina(malhas._voo, function (x) { return th - curl * Math.pow(x, 1.25) * (e < 0.5 ? 1 : 0.8) + (e > 0.5 ? curl * 0.25 * (1 - x) : 0); }, 0.016);
      gl.bindBuffer(gl.ARRAY_BUFFER, malhas.voo.b);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, malhas._voo);
      var base = M.cad(M.t(xo, yo + by - 0.05 + flutua, 0), M.rx(0.95 + py * 0.1), M.ry(-0.38 + px * 0.2 + (1 - wB) * 1.6 + (estatico ? 0 : Math.sin(t * 0.35) * 0.07)), M.s(bs * wB));
      var dir = M.mul(base, M.rz(ang0)), esq = M.cad(base, M.s(-1, 1, 1), M.rz(ang0));
      var tinta = cores.grafite;
      var rev = estatico ? 1 : lim((sv - 0.4) / 0.3, 0, 1);
      malha("capa", base, cores.amarelo, cores.amarelo, 0);
      malha("capa", M.mul(base, M.s(-1, 1, 1)), cores.amarelo, cores.amarelo, 0);
      malha("bloco", dir, cores.pagina, cores.pagina, 0);
      malha("bloco", esq, cores.pagina, cores.pagina, 0);
      X.tail = -1;
      X.rev = lim(rev * 2, 0, 1); malha("folha", M.mul(esq, M.t(0, 0.004, 0)), cores.pagina, tinta, 2);
      X.rev = lim(rev * 2 - 1, 0, 1); malha("folha", M.mul(dir, M.t(0, 0.004, 0)), cores.pagina, tinta, 2);
      X.rev = 1;
      if (f > 0.002) malha("voo", base, cores.pagina, tinta, 2);
    }

    /* lápis escrevendo uma linha cursiva */
    if (wP > 0.01) {
      var g = estatico ? 1 : lim((sv - 1.68) / 0.3, 0, 1);
      var n = Math.max(0, Math.min(LN, Math.floor(g * LN)));
      var gm = M.cad(M.t(xo - u * 0.28, yo - 0.2 + flutua, 0), M.ry(px * 0.18 + (1 - wP) * 1.5), M.rx(py * 0.08), M.s(u * 0.62 * wP));
      var mh = malhas.fita, antes = mh.n;
      mh.n = n * 6; X.rev = 1; X.tail = -1;
      if (mh.n > 0) malha("fita", gm, cores.traco, cores.traco, 0);
      mh.n = antes;
      var pt = ponto(g), bob = estatico ? 0 : Math.sin(t * 3.2) * 0.012;
      var lap = M.cad(gm, M.t(pt[0], pt[1] + bob, 0.03), M.rz(-0.62), M.rx(-Math.PI / 2), M.s(0.9));
      malha("grafite", lap, cores.grafite, cores.grafite, 0);
      malha("madeira", lap, cores.madeira, cores.madeira, 0);
      malha("corpo", lap, cores.amarelo, cores.amarelo, 0);
      malha("metal", lap, cores.metal, cores.metal, 0);
      malha("borracha", lap, cores.vermelho, cores.vermelho, 0);
    }
  }

  /* ---------- laço ---------- */
  var rodando = false, tAnt = 0, tUlt = 0, visivel = true, t0 = 0, snap = -1;

  function atualizarAlvo() {
    rolagemY = window.scrollY;
    alvoS = cenaEm(rolagemY + window.innerHeight * 0.5);
    ultimaRolagem = performance.now();
  }

  /* quadros fixos para quem pausou ou pediu menos movimento: gravação, transcrição, livro, lápis */
  function pouso(v) { var k = [0, 0.75, 1.3, 2], b = k[0]; for (var i = 1; i < k.length; i++) if (Math.abs(k[i] - v) < Math.abs(b - v)) b = k[i]; return b; }
  function desenharEstatico() {
    if (!ativo) return;
    var sv = pouso(alvoS);
    if (sv === snap) return;
    snap = sv; s = sv; lerCores(); dimensionar(); quadro(sv, 0, true);
  }

  function laco(agora) {
    rodando = false;
    if (!ativo || pausado || !visivel || document.hidden) return;
    rodando = true; requestAnimationFrame(laco);
    var ocioso = agora - ultimaRolagem > 1500;
    if (ocioso && agora - tUlt < 33) return;
    var dt = Math.min(0.05, (agora - (tAnt || agora)) / 1000); tAnt = agora; tUlt = agora;
    s += (alvoS - s) * (1 - Math.pow(0.0006, dt));
    ptX += (ptAlvoX - ptX) * (1 - Math.pow(0.02, dt));
    ptY += (ptAlvoY - ptY) * (1 - Math.pow(0.02, dt));
    canvas.setAttribute("data-quadro", s.toFixed(2));
    quadro(s, (agora - t0) / 1000, false);
  }
  function partir() {
    if (!ativo) return;
    if (pausado) { snap = -1; desenharEstatico(); return; }
    snap = -1;
    if (!rodando) { tAnt = 0; requestAnimationFrame(laco); }
  }

  function aplicarPausa(p) {
    pausado = p; guardar("palco-pausa", p ? "1" : "0");
    if (botao) {
      botao.setAttribute("aria-pressed", p ? "true" : "false");
      var tx = botao.querySelector(".rotulo"); if (tx) tx.textContent = p ? "Retomar animação" : "Pausar animação";
    }
    if (p) { snap = -1; s = pouso(alvoS); desenharEstatico(); } else partir();
  }

  function ligar() {
    if (!iniciarGL()) { root.classList.remove("com-3d"); return false; }
    root.classList.add("com-3d"); ativo = true; t0 = performance.now();
    lerCores(); dimensionar(); medir(); atualizarAlvo(); s = alvoS;
    return true;
  }

  if (!ligar()) return;
  if (botao) {
    botao.addEventListener("click", function () { aplicarPausa(!pausado); });
    botao.setAttribute("aria-pressed", pausado ? "true" : "false");
    var tx0 = botao.querySelector(".rotulo"); if (tx0) tx0.textContent = pausado ? "Retomar animação" : "Pausar animação";
  }
  partir();

  window.addEventListener("scroll", function () { atualizarAlvo(); if (pausado) desenharEstatico(); }, { passive: true });
  window.addEventListener("resize", function () { if (!ativo) return; dimensionar(); medir(); atualizarAlvo(); snap = -1; if (pausado) desenharEstatico(); });
  if (window.ResizeObserver) new ResizeObserver(function () { medir(); atualizarAlvo(); }).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { medir(); atualizarAlvo(); });
  window.addEventListener("load", function () { medir(); atualizarAlvo(); });
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    ptAlvoX = (e.clientX / window.innerWidth) * 2 - 1; ptAlvoY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) partir(); });
  mqReduz.addEventListener && mqReduz.addEventListener("change", function (e) { if (e.matches) aplicarPausa(true); });
  document.addEventListener("tema-mudou", function () { lerCores(); snap = -1; if (pausado) desenharEstatico(); });

  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ativo = false; root.classList.remove("com-3d"); });
  canvas.addEventListener("webglcontextrestored", function () { if (ligar()) partir(); });
})();
