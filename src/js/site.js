/* Tema, cabeçalho, rolagem e revelação de blocos. Sem dependências. */
(function () {
  "use strict";
  var root = document.documentElement;
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function escuro() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "escuro";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  var tema = document.querySelector(".tema");
  if (tema) tema.addEventListener("click", function () {
    var novo = escuro() ? "claro" : "escuro";
    root.setAttribute("data-theme", novo); guardar("tema", novo);
    document.dispatchEvent(new Event("tema-mudou"));
  });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var ao = function () { document.dispatchEvent(new Event("tema-mudou")); };
    mq.addEventListener ? mq.addEventListener("change", ao) : mq.addListener && mq.addListener(ao);
  }

  var topo = document.querySelector(".topo"), pend = false;
  function rolar() {
    pend = false;
    var y = window.scrollY;
    if (topo) topo.classList.toggle("rolou", y > 8);
    root.style.setProperty("--rolagem", (y * 0.35).toFixed(1));
  }
  window.addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(rolar); } }, { passive: true });
  rolar();

  /* Carta de homenagem: uma varredura (--v, de 0 a 1) troca a letra manuscrita pelo texto transcrito */
  var folha = document.getElementById("carta-folha");
  if (folha) {
    var botoes = document.querySelectorAll(".carta-bt");
    var manus = folha.querySelector(".carta-manus .carta-dentro");
    var texto = folha.querySelector(".carta-texto .carta-dentro");
    var reduz = window.matchMedia("(prefers-reduced-motion: reduce)");
    var vAtual = 0, quadro = 0;
    var definir = function (v) {
      vAtual = v;
      folha.style.setProperty("--v", v.toFixed(4));
      var hm = manus.offsetHeight, ht = texto.offsetHeight;
      folha.style.setProperty("--h", (hm + (ht - hm) * v).toFixed(1) + "px");
    };
    var ir = function (para) {
      cancelAnimationFrame(quadro);
      for (var b = 0; b < botoes.length; b++) botoes[b].setAttribute("aria-pressed", String(Number(botoes[b].getAttribute("data-modo")) === para));
      var ini = vAtual, dur = 2600 * Math.abs(para - ini);
      if (reduz.matches || dur < 60) { folha.removeAttribute("data-anim"); definir(para); return; }
      var t0 = performance.now();
      folha.setAttribute("data-anim", "");
      var passo = function (t) {
        var k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        definir(ini + (para - ini) * e);
        if (k < 1) quadro = requestAnimationFrame(passo); else folha.removeAttribute("data-anim");
      };
      quadro = requestAnimationFrame(passo);
    };
    for (var c = 0; c < botoes.length; c++) botoes[c].addEventListener("click", function () { ir(Number(this.getAttribute("data-modo"))); });
    var medirCarta = function () { definir(vAtual); };
    window.addEventListener("resize", medirCarta);
    window.addEventListener("load", medirCarta);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirCarta);
    medirCarta();
  }

  var alvos = document.querySelectorAll("[data-revelar]");
  if (!("IntersectionObserver" in window)) { for (var i = 0; i < alvos.length; i++) alvos[i].classList.add("vis"); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  for (var j = 0; j < alvos.length; j++) io.observe(alvos[j]);
})();
