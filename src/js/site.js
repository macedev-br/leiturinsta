/* Menu, vídeos, maquete, carta, um minuto e estante. Sem dependências. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- cabeçalho ---------- */
  var topo = $(".topo"), menu = $(".menu-bt");
  function rolou() { topo.classList.toggle("rolou", window.scrollY > 24); }
  window.addEventListener("scroll", rolou, { passive: true }); rolou();
  function fechar() { topo.classList.remove("aberto"); menu.setAttribute("aria-expanded", "false"); }
  menu.addEventListener("click", function () { var a = topo.classList.toggle("aberto"); menu.setAttribute("aria-expanded", String(a)); });
  $("#menu").addEventListener("click", function (e) { if (e.target.closest("a")) fechar(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && topo.classList.contains("aberto")) { fechar(); menu.focus(); } });

  /* ---------- escolha única (vídeos e estante) ---------- */
  function escolher(attr, painel, aoMudar) {
    var bts = $$("[data-" + attr + "]"), ps = $$("[data-" + painel + "]");
    function ir(n) { bts.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === n)); }); ps.forEach(function (p, i) { p.hidden = i !== n; }); if (aoMudar) aoMudar(n, bts); }
    bts.forEach(function (b, i) { b.addEventListener("click", function () { ir(i); }); });
    return ir;
  }
  var video = escolher("video", "painel-video", function (n, bts) {
    var l = bts[n].closest("ul");
    if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: bts[n].offsetLeft - l.offsetLeft - (l.clientWidth - bts[n].offsetWidth) / 2, behavior: reduz.matches ? "auto" : "smooth" });
    document.dispatchEvent(new CustomEvent("video", { detail: n }));
  });
  document.addEventListener("video", function (e) { var b = $$("[data-video]")[e.detail]; if (b && b.getAttribute("aria-pressed") !== "true") video(e.detail); });
  escolher("livro", "painel-livro");

  /* ---------- cinema: o vídeo do Instagram só carrega quando a pessoa pede ---------- */
  var cine = $("#cinema"), tela = $("#cinema-tela");
  if (cine && cine.showModal) {
    $$(".assistir").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
        var t = a.getAttribute("data-titulo") || a.closest("article").querySelector("h3").textContent, f = document.createElement("iframe");
        $("#cinema-t").textContent = t; $("#cinema-ig").href = a.href; f.src = a.href.replace(/\/?$/, "/embed/"); f.title = "Vídeo: " + t; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true;
        tela.textContent = ""; tela.appendChild(f); cine.showModal();
      });
    });
    cine.addEventListener("close", function () { tela.textContent = ""; });
    cine.addEventListener("click", function (e) { if (e.target === cine) cine.close(); });
    $("#cinema-x").addEventListener("click", function () { cine.close(); });
  }

  /* ---------- maquete ---------- */
  var paradas = $$("[data-parada]");
  var dica = $("#dica-cidade"), dicaTxt = dica ? dica.textContent : "";
  function parar(n, avisar) {
    if (dica) { dica.textContent = ""; if (n < 0) dica.textContent = dicaTxt; else { var f = document.createElement("strong"), q = document.createElement("span"); f.textContent = paradas[n].textContent; q.textContent = paradas[n].nextElementSibling.textContent; q.className = "voz"; dica.appendChild(f); dica.appendChild(q); } dica.classList.toggle("cheia", n >= 0); }
    paradas.forEach(function (b, i) { var a = i === n; b.setAttribute("aria-expanded", String(a)); b.nextElementSibling.hidden = !a; });
    if (avisar) document.dispatchEvent(new CustomEvent("parada", { detail: n }));
  }
  paradas.forEach(function (b, i) { b.addEventListener("click", function () { parar(b.getAttribute("aria-expanded") === "true" ? -1 : i, true); }); });
  document.addEventListener("parada", function (e) { parar(e.detail, false); });

  /* ---------- anotações à mão: a seta se desenha ao aparecer e some depois do primeiro uso ---------- */
  var notas = $$(".nota");
  if ("IntersectionObserver" in window && !reduz.matches) {
    var olho = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove("espera"); olho.unobserve(e.target); } }); }, { rootMargin: "0px 0px -5% 0px" });
    notas.forEach(function (n) { n.classList.add("espera"); olho.observe(n); });
  }
  function usou(nome) { var n = $(".nota--" + nome); if (n) n.classList.add("usada"); }
  document.addEventListener("video", function () { usou("filme"); });
  document.addEventListener("girou", function (e) { usou(e.detail === 5 ? "medalha" : e.detail === 1 ? "filme" : ""); });
  $$("[data-livro]").forEach(function (b) { b.addEventListener("click", function () { usou("livros"); }); });
  $$(".carta-bt").forEach(function (b) { b.addEventListener("click", function () { usou("carta"); }); });
  document.addEventListener("parada", function (e) { if (e.detail >= 0) usou("cidade"); });

  /* ---------- carta: uma varredura (--v, de 0 a 1) troca a letra pelo texto ---------- */
  var folha = $("#carta-folha");
  if (folha) {
    var bots = $$(".carta-bt"), manus = $(".carta-manus .carta-dentro", folha), texto = $(".carta-texto .carta-dentro", folha), mais = $(".carta-mais");
    var vAtual = 0, quadro = 0;
    var definir = function (v) {
      vAtual = v; folha.style.setProperty("--v", v.toFixed(4));
      var hm = manus.offsetHeight, ht = texto.offsetHeight, h = hm + (ht - hm) * v;
      folha.style.setProperty("--h", h.toFixed(1) + "px");
      folha.style.setProperty("--y", (Math.max(hm, ht) * v * 1.3).toFixed(1) + "px");
    };
    var ir = function (para) {
      cancelAnimationFrame(quadro);
      bots.forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-modo")) === para)); });
      var ini = vAtual, dur = 2600 * Math.abs(para - ini);
      if (reduz.matches || dur < 60) { folha.removeAttribute("data-anim"); definir(para); return; }
      var t0 = performance.now(); folha.setAttribute("data-anim", "");
      var passo = function (t) {
        var k = Math.min(1, Math.max(0, (t - t0) / dur)), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        definir(ini + (para - ini) * e);
        if (k < 1) quadro = requestAnimationFrame(passo); else folha.removeAttribute("data-anim");
      };
      quadro = requestAnimationFrame(passo);
    };
    bots.forEach(function (b) { b.addEventListener("click", function () { ir(Number(b.getAttribute("data-modo"))); }); });
    mais.addEventListener("click", function () { var a = folha.classList.toggle("inteira"); mais.setAttribute("aria-expanded", String(a)); mais.textContent = a ? "Recolher a carta" : "Abrir a carta inteira"; if (!a) folha.scrollIntoView({ block: "center" }); });
    var medir = function () { definir(vAtual); };
    window.addEventListener("resize", medir); window.addEventListener("load", medir);
    $$("img", folha).forEach(function (i) { i.addEventListener("load", medir); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    medir();
  }

  /* ---------- um minuto de crônica ---------- */
  var form = $("#minuto");
  if (form) {
    var TEMAS = ["Que lugar você vê todo dia e nunca contou para ninguém?", "Quem senta na calçada da sua rua no fim da tarde?", "Que barulho acorda a sua casa?", "O que existia na sua cidade e hoje não existe mais?", "O que a feira tem que o supermercado não tem?", "Que cheiro faz você lembrar da casa da sua avó?", "Quem você cumprimenta todo dia sem saber o nome?"];
    var area = $("#cronica"), rel = $("#relogio"), reg = $("#regua"), acoes = $("#acoes"), tema = $("#tema"), nt = 0, inicio = 0, timer = 0, acabou = false, ultimoDito = 60;
    var fim = function () {
      clearInterval(timer); timer = 0; acabou = true; area.readOnly = true; reg.style.transform = "scaleX(0)";
      var n = (area.value.trim().match(/\S+/g) || []).length;
      rel.textContent = "Fim. " + n + (n === 1 ? " palavra" : " palavras"); acoes.hidden = !n; if (!n) recomecar();
    };
    var recomecar = function () { clearInterval(timer); timer = 0; acabou = false; ultimoDito = 60; area.readOnly = false; area.value = ""; reg.style.transform = ""; rel.textContent = "60 segundos"; acoes.hidden = true; };
    area.addEventListener("input", function () {
      if (timer || acabou || !area.value.trim()) return;
      inicio = Date.now(); rel.setAttribute("role", "timer");
      timer = setInterval(function () {
        var r = 60 - (Date.now() - inicio) / 1000; if (r <= 0) { rel.setAttribute("role", "status"); return fim(); }
        reg.style.transform = "scaleX(" + (r / 60).toFixed(4) + ")"; var s = Math.ceil(r); if (s !== ultimoDito) { ultimoDito = s; rel.textContent = s + (s === 1 ? " segundo" : " segundos"); }
      }, 100);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    $("#outro-tema").addEventListener("click", function () { nt = (nt + 1) % TEMAS.length; tema.textContent = TEMAS[nt]; });
    $("#recomecar").addEventListener("click", function () { recomecar(); area.focus(); });
    $("#copiar").addEventListener("click", function () {
      var b = this, ok = function () { b.textContent = "Copiado"; setTimeout(function () { b.textContent = "Copiar o texto"; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(area.value).then(ok, function () { area.select(); }); else { area.select(); document.execCommand("copy"); ok(); }
    });
    var quebrar = function (c, t, larg) {
      var out = []; t.split(/\n/).forEach(function (par) { var l = ""; par.split(/\s+/).forEach(function (p) { while (c.measureText(p).width > larg) { var k = p.length; while (k > 1 && c.measureText(p.slice(0, k)).width > larg) k--; if (l) { out.push(l); l = ""; } out.push(p.slice(0, k)); p = p.slice(k); } var n = l ? l + " " + p : p; if (c.measureText(n).width > larg) { out.push(l); l = p; } else l = n; }); out.push(l); }); return out;
    };
    var desenhar = function () {
      var cv = $("#story"), c = cv.getContext("2d"), W = 1080, H = 1920;
      c.fillStyle = "#07154A"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#FFC70A"; c.font = "400 84px 'Caveat Brush', cursive"; c.textBaseline = "top";
      var y = 250; quebrar(c, tema.textContent, 860).forEach(function (l) { c.fillText(l, 110, y); y += 88; }); y += 50;
      var tam = 54, ls, alt = 1500 - y; do { tam -= 2; c.font = "500 " + tam + "px 'Montserrat Variable', sans-serif"; ls = quebrar(c, area.value.trim(), 760); } while (ls.length * tam * 1.45 + 140 > alt && tam > 26);
      var hp = Math.max(420, ls.length * tam * 1.45 + 140);
      c.save(); c.translate(W / 2, y + hp / 2); c.rotate(-0.012); c.fillStyle = "#fff"; c.fillRect(-450, -hp / 2, 900, hp); c.fillStyle = "rgba(255,199,10,.92)"; c.save(); c.translate(-430, -hp / 2 + 6); c.rotate(-0.62); c.fillRect(-100, -24, 200, 48); c.restore(); c.save(); c.translate(430, -hp / 2 + 6); c.rotate(0.62); c.fillRect(-100, -24, 200, 48); c.restore();
      c.fillStyle = "#07154A"; ls.forEach(function (l, i) { c.fillText(l, -380, -hp / 2 + 74 + i * tam * 1.45); }); c.restore();
      c.fillStyle = "#fff"; c.font = "400 60px Anton, sans-serif"; c.fillText("ESCRITO EM UM MINUTO", 110, 1580); c.font = "700 44px 'Montserrat Variable', sans-serif"; c.fillStyle = "#FFC70A"; c.fillText("@leiturinsta", 110, 1664);
      return cv;
    };
    $("#gerar").addEventListener("click", function () {
      var pronto = document.fonts ? Promise.all(["400 84px 'Caveat Brush'", "500 40px 'Montserrat Variable'", "400 60px Anton"].map(function (f) { return document.fonts.load(f); })) : Promise.resolve();
      pronto.then(function () { desenhar().toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "minha-cronica-leiturinsta.png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, "image/png"); });
    });
  }
})();
