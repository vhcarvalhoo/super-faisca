/* Site de entrada do Eduke Kids (tela-login): conta como o app funciona antes do login.
   As animações acompanham a rolagem (scrollytelling). O formulário do fim é o login de verdade:
   quem cuida dele é o conta.js (Conta.trocarModo, entrar, criar conta, Google).
   O conta.js chama Site.abrir() ao mostrar o login e Site.aoTrocarModo() ao trocar de aba. */
"use strict";

const Site = (() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  let tela, iniciado = false, pedido = false;
  let palavras = [], passos = [], telas = [], pontos = [], toque, estradas = [], premios = [], contadores = [], momentos = [];
  let passoAtual = -1, telaAtual = "";
  const alt = () => tela.clientHeight || innerHeight;
  // progresso de um elemento: 0 quando o topo entra por baixo, 1 quando o fim sai por cima
  const prog = (el, ini = 1, fim = 0) => { const r = el.getBoundingClientRect(), h = alt(); return clamp((h * ini - r.top) / (r.height + h * (ini - fim))); };

  /* fontes do site (só baixa quando o site aparece; o app continua com as fontes dele) */
  function carregarFontes() {
    if ($("#fontes-site")) return;
    const l = document.createElement("link");
    l.id = "fontes-site"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@500;600;700;800&display=swap";
    document.head.appendChild(l);
  }

  /* estradas (trilha desenhada pelo rolar da página) */
  const PARADAS = {
    leitura: [["Vogais", "A, E, I, O, U"], ["M, P e B", "as primeiras sílabas"], ["Primeiras frases", "lendo de verdade"], ["CH, LH e NH", "os sons difíceis"], ["Pequenos textos", "e o que eles querem dizer"]],
    matematica: [["Números até 10", "contar e reconhecer"], ["Juntar e tirar", "as primeiras contas"], ["Dinheiro", "moedas e notas"], ["Multiplicação", "grupos iguais"], ["Frações", "metade, terço e quarto"]],
  };
  function desenharEstrada(e) {
    const W = e.box.clientWidth, H = e.box.clientHeight;
    if (!W || !H) return;
    const estreito = W < 420, A = estreito ? W * 0.12 : W * 0.2, cx = estreito ? W * 0.2 : W / 2;
    const N = 60, pts = [];
    for (let i = 0; i <= N; i++) { const y = 20 + (H - 40) * i / N; pts.push([cx + A * Math.sin(i / N * Math.PI * 4.2), y]); }
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
    const fr = e.paradas.map((_, i) => 0.06 + i * 0.22);
    e.fr = fr;
    e.box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--line)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".8"/>
      <path class="feito" d="${d}" fill="none" stroke="${e.cor}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      ${fr.map((f, i) => { const p = pts[Math.round(f * N)]; return `<g class="no"><circle cx="${p[0]}" cy="${p[1]}" r="22" fill="var(--card)" stroke="var(--line)" stroke-width="5"/><text x="${p[0]}" y="${p[1] + 7}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="var(--ink2)">${i + 1}</text></g>`; }).join("")}
    </svg>` + fr.map((f, i) => { const p = pts[Math.round(f * N)]; const dir = estreito || p[0] < cx ? "l" : "r";
      const pos = dir === "l" ? `left:${p[0] + 34}px` : `right:${W - p[0] + 34}px;text-align:right`;
      return `<div class="rot off" style="top:${p[1]}px;${pos}">${e.paradas[i][0]}<small>${e.paradas[i][1]}</small></div>`; }).join("");
    const f = $(".feito", e.box); e.len = f.getTotalLength(); f.style.strokeDasharray = e.len; f.style.strokeDashoffset = e.len;
    e.feito = f; e.nos = $$(".no", e.box); e.rots = $$(".rot", e.box);
  }

  /* personagens e prêmios */
  const NOMES = { faisca: ["Explorador da Faísca", "Craque Turbo", "Super Faísca"], lumi: ["Aprendiz das Estrelas", "Princesa Lumi", "Astronauta Lumi"] };
  const PREMIOS = [[10, "Pulo Relâmpago"], [20, "Aura Elétrica"], [30, "Roupa nova"], [40, "Rastro Turbo"], [50, "Faíscas em Órbita"], [60, "Roupa de herói"]];
  const CORES = ["#ff4d6d", "#ffc928", "#1fb86c", "#b98cff", "#ff8a1f", "#7fd3ff"];

  function mostrarTela(t) { if (t === telaAtual) return; telaAtual = t; telas.forEach((i) => i.classList.toggle("on", i.dataset.t === t)); }

  function atualizar() {
    if (!tela.classList.contains("ativa") || tela.classList.contains("compacto")) return;
    const h = alt();
    // topo: peças e telefone se mexem
    $$("[data-scroll]", tela).forEach((el) => el.style.setProperty("--p", calmo ? 0 : prog(el, 1, 0).toFixed(3) * 2 - 1));
    // frase que acende
    const pf = calmo ? 1 : prog($("[data-palavras]", tela), 0.85, 0.35);
    palavras.forEach((s, i) => s.classList.toggle("on", i / palavras.length < pf * 1.15));
    // passos
    let ativo = 0;
    passos.forEach((p, i) => { if (p.getBoundingClientRect().top < h * 0.55) ativo = i; });
    passos.forEach((p, i) => p.classList.toggle("on", i === ativo));
    pontos.forEach((p, i) => p.classList.toggle("on", i === ativo));
    const pa = passos[ativo], lista = pa.dataset.telas.split(",");
    const r = pa.getBoundingClientRect(), dentro = clamp((h * 0.55 - r.top) / r.height);
    mostrarTela(lista[Math.min(lista.length - 1, Math.floor(dentro * lista.length * 1.4))]);
    if (ativo !== passoAtual) {
      passoAtual = ativo;
      const t = pa.dataset.toque;
      toque.classList.remove("on");
      if (t) { const [x, y] = t.split(","); toque.style.left = x + "%"; toque.style.top = y + "%"; void toque.offsetWidth; toque.classList.add("on"); }
    }
    // Pequenos momentos. Grandes aprendizados.
    const fr = $("#frase", tela), rf = fr.getBoundingClientRect();
    const pm = calmo ? 1 : clamp(-rf.top / Math.max(1, rf.height - h) * 1.1 + 0.08);
    const suave = (a, b) => clamp((pm - a) / (b - a));
    fr.style.setProperty("--a1", suave(0, 0.18).toFixed(3));
    fr.style.setProperty("--a2", suave(0.3, 0.45).toFixed(3));
    fr.style.setProperty("--e2", (1 - Math.pow(1 - suave(0.3, 0.85), 3)).toFixed(3));
    fr.style.setProperty("--a3", suave(0.8, 0.95).toFixed(3));
    momentos.forEach((m, i) => { m.classList.toggle("on", pm > 0.04 + i * 0.022); m.style.setProperty("--g", (1 + suave(0.35, 0.9) * m._cresce).toFixed(2)); });
    // estradas
    estradas.forEach((e) => { if (!e.feito) return; const p = prog(e.box, 0.85, 0.45);
      e.feito.style.strokeDashoffset = e.len * (1 - p);
      e.fr.forEach((f, i) => { const on = p >= f; e.rots[i].classList.toggle("off", !on);
        const c = $("circle", e.nos[i]), t = $("text", e.nos[i]); c.setAttribute("fill", on ? e.cor : "var(--card)"); c.setAttribute("stroke", on ? "#fff" : "var(--line)"); t.setAttribute("fill", on ? "#fff" : "var(--ink2)"); }); });
    contadores.forEach((c) => { const p = prog(c, 0.95, 0.6); c.textContent = Math.round(calmo ? 100 : 100 * Math.min(1, p * 1.6)); });
    // personagens: 0, 30 e 60 missões conforme rola
    const ph = prog($("#herois", tela), 0.6, 0.2), missoes = Math.round(ph * 60), nivel = missoes >= 60 ? 2 : missoes >= 30 ? 1 : 0;
    $$("[data-palco]", tela).forEach((pl) => { $$("img", pl).forEach((im, i) => im.classList.toggle("on", i === nivel));
      pl.parentElement.querySelector(".roupa").textContent = NOMES[pl.dataset.palco][nivel];
      pl.parentElement.querySelector("[data-barra]").style.width = (missoes / 60 * 100) + "%"; });
    premios.forEach((s, i) => s.classList.toggle("off", missoes < PREMIOS[i][0]));
    // barra de ação no celular: aparece depois do topo, some perto do formulário
    const rh = $(".hero", tela).getBoundingClientRect(), re = $("#entrar", tela).getBoundingClientRect();
    $("#barra-cta", tela).classList.toggle("on", rh.bottom < 0 && re.top > h * 0.8);
  }
  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; atualizar(); }); } }

  function irPara(id, suave = true) {
    const alvo = id === "topo" ? null : $("#" + id, tela);
    const y = alvo ? alvo.getBoundingClientRect().top - tela.getBoundingClientRect().top + tela.scrollTop - 68 : 0;
    if (suave && !calmo) return tela.scrollTo({ top: y, behavior: "smooth" });
    tela.style.scrollBehavior = "auto"; // pula direto, sem animação
    tela.scrollTop = y;
    tela.style.scrollBehavior = "";
  }

  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    // frase que acende palavra por palavra
    const frase = $("[data-palavras]", tela);
    frase.innerHTML = frase.textContent.split(" ").map((w) => `<span>${w}</span>`).join(" ");
    palavras = $$("span", frase);
    // passos com o telefone fixo
    passos = $$(".passo", tela); telas = $$("#fone-passos img", tela); toque = $("#toque", tela);
    $("#pontos", tela).innerHTML = passos.map(() => "<i></i>").join("");
    pontos = $$("#pontos i", tela);
    // pontinhos coloridos: cada um é um "pequeno momento"
    const caixa = $("#momentos", tela);
    let semente = 7; const aleat = () => ((semente = (semente * 9301 + 49297) % 233280) / 233280);
    caixa.innerHTML = Array.from({ length: 24 }, (_, i) => {
      let x, y; // espalha em volta da frase, sem cobrir o texto do meio
      do { x = 3 + aleat() * 94; y = 6 + aleat() * 88; } while (Math.abs(x - 50) < 40 && Math.abs(y - 50) < 26);
      return `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;background:${CORES[i % CORES.length]}"></i>`;
    }).join("");
    momentos = $$("i", caixa);
    momentos.forEach((m, i) => { m._cresce = 0.6 + (i % 5) * 0.55; });
    // estradas
    estradas = $$("[data-estrada]", tela).map((box) => ({ box, paradas: PARADAS[box.dataset.estrada], cor: box.dataset.cor, len: 0 }));
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => { estradas.forEach(desenharEstrada); atualizar(); });
      estradas.forEach((e) => ro.observe(e.box));
    } else estradas.forEach(desenharEstrada);
    // prêmios
    $("#premios", tela).innerHTML = PREMIOS.map(([n, t]) => `<span class="off"><em>${n} missões</em> · ${t}</span>`).join("");
    premios = $$("#premios span", tela);
    contadores = $$("[data-conta]", tela);

    // links do menu: rolam dentro do site, sem mudar o endereço (o login do Google usa o endereço)
    tela.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[href^='#']");
      if (!a || !tela.contains(a)) return;
      ev.preventDefault();
      if (a.dataset.aba && typeof Conta !== "undefined") Conta.trocarModo(a.dataset.aba);
      irPara(a.getAttribute("href").slice(1));
    });
    $$("#login-abas button", tela).forEach((b) => (b.onclick = () => Conta.trocarModo(b.dataset.modo)));
    tela.addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
  }

  /** Mostra o site. compacto = só o formulário (app instalado, nova senha, completar cadastro).
      direto = já rola até o formulário (quem já usou o app neste aparelho). */
  function abrir({ compacto = false, direto = false } = {}) {
    tela = $("#tela-login");
    carregarFontes();
    tela.classList.toggle("compacto", compacto);
    iniciar();
    requestAnimationFrame(() => {
      if (direto && !compacto) irPara("entrar", false);
      else irPara("topo", false);
      atualizar();
    });
  }

  /** O conta.js avisa quando o formulário troca de modo (criar conta, entrar, esqueci...). */
  function aoTrocarModo(m) {
    tela = tela || $("#tela-login");
    const abas = m === "criar" || m === "entrar";
    $("#login-abas").classList.toggle("escondido", !abas);
    $("#login-cartao").classList.toggle("com-abas", abas);
    $$("#login-abas button").forEach((b) => b.classList.toggle("on", b.dataset.modo === m));
    const volta = m !== "criar";
    $("#entrar-titulo").textContent = volta ? "Que bom ver você de novo!" : "Comece hoje. Os primeiros 7 dias são por nossa conta.";
    $("#entrar-texto").textContent = volta ? "Entre com a sua conta e a próxima missão já estará esperando no mapa."
      : "Crie a conta em menos de um minuto, entregue o tablet e veja a primeira missão acontecer.";
  }

  return { abrir, aoTrocarModo };
})();
