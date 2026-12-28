(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Fotos: prueba img/nombre.jpg, .jpeg, .png y .webp ---- */
  const EXT = ["jpg", "jpeg", "png", "webp", "JPG", "PNG"];
  $$(".foto[data-img]").forEach(fig => {
    const img = $("img", fig);
    let i = 0;
    const probar = () => { img.src = `img/${fig.dataset.img}.${EXT[i]}`; };
    img.onload = () => fig.classList.add("ok");
    img.onerror = () => { if (++i < EXT.length) probar(); else img.removeAttribute("src"); };
    probar();
  });

  /* ---- Fecha y calendario ---- */
  const [a, m, d] = CONFIG.fecha.split("-").map(Number);
  const fecha = new Date(a, m - 1, d);
  const dos = n => String(n).padStart(2, "0");
  $("#fechaNum").textContent = `${dos(d)} . ${dos(m)} . ${a}`;
  $("#fechaDia").textContent = fecha.toLocaleDateString("es-AR", { weekday: "long" }).toUpperCase();
  const vacios = (new Date(a, m - 1, 1).getDay() + 6) % 7;   // semana desde lunes
  const total = new Date(a, m, 0).getDate();
  $("#calendario").innerHTML =
    ["LUN","MAR","MIÉ","JUE","VIE","SÁB","DOM"].map(x => `<b>${x}</b>`).join("") +
    "<span></span>".repeat(vacios) +
    Array.from({ length: total }, (_, i) => `<span${i + 1 === d ? ' class="hoy"' : ""}>${i + 1}</span>`).join("");

  /* ---- Enlaces y QR ---- */
  $("#btnMapa").href = CONFIG.mapa;
  const qr = $("#qr");
  qr.href = CONFIG.web;
  const codigo = qrcode(0, "M");
  codigo.addData(CONFIG.web);
  codigo.make();
  qr.innerHTML = codigo.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  // Si existe img/qr.png, se usa esa imagen en lugar del QR generado
  const propio = new Image();
  propio.onload = () => { propio.alt = "Código QR"; qr.replaceChildren(propio); };
  propio.src = "img/qr.png";

  /* ---- Papel rasgado ---- */
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  $$(".rasgado").forEach(el => {
    const borde = abajo => Array.from({ length: 41 }, (_, i) => {
      const x = abajo ? 100 - i * 2.5 : i * 2.5;
      const px = (azar() * 3.2 + (i % 2)).toFixed(2);
      return `${x}% ${abajo ? `calc(100% - ${px}cqw)` : `${px}cqw`}`;
    });
    const inferior = el.classList.contains("doble") ? borde(true) : ["100% 100%", "0% 100%"];
    el.style.clipPath = `polygon(${[...borde(false), ...inferior].join(",")})`;
  });

  /* ---- Guirnaldas de luces que titilan ---- */
  $$(".luces").forEach(caja => {
    let svg = "", luces = "";
    [[14, 14], [30, 13]].forEach(([y, caida]) => {
      svg += `<path vector-effect="non-scaling-stroke" d="M0 ${y} Q25 ${y + caida} 50 ${y} T100 ${y}"/>`;
      for (let i = 0; i <= 14; i++) {
        const x = i / 14 * 100, t = (x % 50) / 50;
        const py = y + (x < 50 || x === 100 ? 1 : -1) * 2 * t * (1 - t) * caida;
        luces += `<i style="left:${x}%;top:${py}%;animation-delay:-${(azar() * 3).toFixed(2)}s"></i>`;
      }
    });
    caja.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${svg}</svg>${luces}`;
  });

  /* ---- Aparición al hacer scroll + línea de tiempo ---- */
  const observar = () => {
    const io = new IntersectionObserver(entradas => {
      entradas.filter(e => e.isIntersecting).forEach((e, i) => {
        e.target.style.transitionDelay = `${i * 0.09}s`;
        e.target.classList.add("visto");
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    $$(".rv").forEach(el => io.observe(el));
  };
  const linea = $(".linea");
  let maximo = 0;
  const avanzar = () => {
    const r = linea.getBoundingClientRect();
    maximo = Math.max(maximo, Math.min(1, (innerHeight * 0.95 - r.top) / r.height));
    linea.style.setProperty("--avance", calma ? 1 : maximo);
  };
  addEventListener("scroll", avanzar, { passive: true });
  addEventListener("resize", avanzar);

  /* ---- Música ---- */
  const audio = $("#musica"), btn = $("#btnMusica");
  audio.src = CONFIG.musica;
  audio.volume = CONFIG.volumen;
  const tocar = () => audio.play().catch(() => {});   // sin musica.mp3 no pasa nada
  audio.onplay = () => btn.classList.add("sonando");
  audio.onpause = () => btn.classList.remove("sonando");
  btn.onclick = () => audio.paused ? tocar() : audio.pause();

  /* ---- Portada ---- */
  $("#abrir").onclick = () => {
    tocar();
    $("#portada").classList.add("fuera");
    document.body.classList.remove("cerrado");
    setTimeout(() => { observar(); avanzar(); }, 350);
  };

  /* ---- Pétalos cayendo ---- */
  const lienzo = $("#petalos"), ctx = lienzo.getContext("2d");
  const ajustar = () => { lienzo.width = innerWidth; lienzo.height = innerHeight; };
  ajustar();
  addEventListener("resize", ajustar);
  const petalos = Array.from({ length: innerWidth < 760 ? 16 : 30 }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 4 + Math.random() * 6, v: 0.35 + Math.random() * 0.7,
    f: Math.random() * 6, g: Math.random() * 6,
    c: ["#fffaf0", "#f3e7c8", "#e9dcb4", "#a3a883"][Math.floor(Math.random() * 4)]
  }));
  const caer = () => {
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    petalos.forEach(p => {
      p.y += p.v; p.f += 0.012; p.g += 0.018; p.x += Math.sin(p.f) * 0.6;
      if (p.y > lienzo.height + 12) { p.y = -12; p.x = Math.random() * lienzo.width; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.g);
      ctx.scale(1, 0.35 + Math.abs(Math.cos(p.f * 2)) * 0.65);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.moveTo(-p.r, 0);
      ctx.quadraticCurveTo(0, -p.r, p.r, 0);
      ctx.quadraticCurveTo(0, p.r * 0.8, -p.r, 0);
      ctx.fill();
      ctx.restore();
    });
    requestAnimationFrame(caer);
  };
  if (!calma) caer();

  /* ---- Galería a pantalla completa ---- */
  const visor = $("#visor"), grande = $("img", visor);
  let actual = 0;
  const fotos = () => $$(".g.ok").sort((x, y) => x.dataset.img.localeCompare(y.dataset.img));
  const mostrar = i => {
    const f = fotos();
    if (!f.length) return;
    actual = (i + f.length) % f.length;
    grande.src = $("img", f[actual]).src;
    visor.hidden = false;
  };
  $$(".g").forEach(g => g.onclick = () => { if (g.classList.contains("ok")) mostrar(fotos().indexOf(g)); });
  const botonFotos = $("#btnFotos");
  if (CONFIG.masFotos) { botonFotos.href = CONFIG.masFotos; botonFotos.target = "_blank"; }
  else botonFotos.onclick = e => { e.preventDefault(); mostrar(0); };
  const cerrar = () => { visor.hidden = true; };
  $(".cerrar", visor).onclick = cerrar;
  $(".ant", visor).onclick = () => mostrar(actual - 1);
  $(".sig", visor).onclick = () => mostrar(actual + 1);
  visor.onclick = e => { if (e.target === visor) cerrar(); };
  addEventListener("keydown", e => {
    if (visor.hidden) return;
    if (e.key === "Escape") cerrar();
    if (e.key === "ArrowLeft") mostrar(actual - 1);
    if (e.key === "ArrowRight") mostrar(actual + 1);
  });
})();
