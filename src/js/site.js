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

  var alvos = document.querySelectorAll("[data-revelar]");
  if (!("IntersectionObserver" in window)) { for (var i = 0; i < alvos.length; i++) alvos[i].classList.add("vis"); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  for (var j = 0; j < alvos.length; j++) io.observe(alvos[j]);
})();
