/* =========================================================
   mr-figure.js — figura animata massa–raggio (two-families)
   ---------------------------------------------------------
   Racconta in ~12 secondi l'analisi bayesiana dello scenario
   a due famiglie:
     1. PRIOR      si disegnano tante curve M–R possibili,
                   adroniche (HS, blu) e di quark (QS, rosa);
     2. DATI       compaiono i vincoli osservativi (NICER, HESS);
     3. POSTERIOR  restano evidenti solo le curve compatibili.
   Le curve sono forme sintetiche (non soluzioni TOV), ma i
   valori a cui convergono sono i posterior della tesi
   (Passarella et al., JHEAp 55, 100715):
     HS: M_max = 1.54, R(M_max) = 9.94 km, R_1.4 = 11.13 km
     QS: M_max = 2.33, R(M_max) = 12.21 km, R_1.4 = 11.66 km

   Si attiva da sola se in pagina c'è <canvas id="mr-canvas">.
   ========================================================= */

(function () {
  const canvas = document.getElementById("mr-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // ---------- 1. PARAMETRI ----------
  const CONFIG = {
    nPerFamily: 22,             // curve per famiglia
    Rmin: 8, Rmax: 15,          // asse x [km]
    Mmin: 0, Mmax: 2.8,         // asse y [M_sun]
    // tempi delle fasi (secondi dall'inizio del ciclo)
    tPrior: 3.0,                // fine del disegno del prior
    tData: 5.2,                 // fine della comparsa dei dati
    tPost: 6.8,                 // fine della transizione al posterior
    tHold: 11.0,                // inizio della dissolvenza
    tEnd: 12.0,                 // fine ciclo
  };

  // Posterior della tesi (mediana, sigma usata per "pesare" le curve)
  const POST = {
    HS: { Mmax: 1.54, sM: 0.06, Rmax: 9.94, sR: 0.3, R14: 11.13, s14: 0.25 },
    QS: { Mmax: 2.33, sM: 0.1, Rmax: 12.21, sR: 0.35, R14: 11.66, s14: 0.35 },
  };

  // Vincoli osservativi: M ± dM, R ± dR (1 sigma), dalla Tab. 2.1 della tesi
  const DATA = [
    { name: "HESS J1731", M: 0.77, dM: 0.18, R: 10.4, dR: 0.82 },
    { name: "J0614", M: 1.44, dM: 0.065, R: 10.29, dR: 0.93, left: true },
    { name: "J0437", M: 1.418, dM: 0.037, R: 11.36, dR: 0.79 },
    { name: "J0030", M: 1.44, dM: 0.15, R: 13.02, dR: 1.15 },
    { name: "J0740", M: 2.072, dM: 0.067, R: 12.39, dR: 1.14 },
  ];

  // ---------- 2. DIMENSIONI E COLORI ----------
  let W, H, box;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    box = { x0: 30, x1: W - 8, y0: 10, y1: H - 26 };
  }
  window.addEventListener("resize", resize);
  resize();

  function colors() {
    const css = getComputedStyle(document.documentElement);
    return {
      axis: css.getPropertyValue("--muted").trim() || "#888",
      HS: css.getPropertyValue("--accent").trim() || "#1f4e8c",
      QS: "#c2477a",
    };
  }
  const px = (R) => box.x0 + (R - CONFIG.Rmin) / (CONFIG.Rmax - CONFIG.Rmin) * (box.x1 - box.x0);
  const py = (M) => box.y1 - (M - CONFIG.Mmin) / (CONFIG.Mmax - CONFIG.Mmin) * (box.y1 - box.y0);

  // ---------- 3. CURVE SINTETICHE ----------
  const gauss = () => { // numero casuale gaussiano (Box–Muller)
    let u = 0; while (!u) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
  };

  // Stella adronica: R = Rmax + c * g(x) + d * (1-x)^4, con x = M/Mmax.
  // g ~ sqrt(1-x) vicino al massimo (dM/dR = 0); il termine d gonfia le stelle leggere.
  const g = (x) => Math.sqrt(1 - x) / (1 + 0.8 * (1 - x));
  function hadronic() {
    const Mmax = Math.max(1.2, 1.6 + 0.28 * gauss());
    const Rmax = 10.1 + 0.7 * gauss();
    const c = 2.8 + 2.4 * Math.random();
    const d = 1 + 3 * Math.random();
    const R = (x) => Rmax + c * g(x) + d * Math.pow(1 - x, 4);
    const pts = [];
    for (let x = 0.22; x <= 1.0001; x += 0.01) pts.push([R(Math.min(x, 1)), x * Mmax]);
    const R14 = Mmax > 1.4 ? R(1.4 / Mmax) : NaN;
    return { fam: "HS", pts, Mmax, Rmax, R14 };
  }

  // Stella di quark autolegata, parametrizzata da s (s = 1 alla massa massima):
  //   M(s) = Mmax (1 - (1-s)^2)        -> dM/ds = 0 in s = 1 (massa massima)
  //   R(s) ~ R^(1/3) a bassa massa, poi il raggio cala e la curva "torna indietro"
  function quark() {
    const Mmax = Math.min(2.7, Math.max(1.9, 2.3 + 0.25 * gauss()));
    const Rmax = 12.1 + 0.8 * gauss();          // raggio alla massa massima
    const q = 1.5 + 1.8 * Math.random();
    const k = 2.5 + 1.5 * Math.random();        // quanto la curva piega dopo il massimo
    const Ra = Rmax + k * 0.09;                 // così R(s=1) = Rmax
    const M = (s) => Mmax * (1 - (1 - s) ** 2);
    const R = (s) => Ra * Math.cbrt(1 - Math.pow(1 - Math.min(s, 1), q)) - k * Math.max(0, s - 0.7) ** 2;
    const pts = [];
    for (let s = 0.01; s <= 1.16; s += 0.01) pts.push([R(s), M(s)]);
    const s14 = 1 - Math.sqrt(1 - 1.4 / Mmax);
    return { fam: "QS", pts, Mmax, Rmax, R14: R(s14) };
  }

  // Peso "posterior": quanto la curva è vicina ai valori della tesi
  function weight(cv) {
    const p = POST[cv.fam];
    if (isNaN(cv.R14)) return 0;
    const chi2 = ((cv.Mmax - p.Mmax) / p.sM) ** 2 + ((cv.Rmax - p.Rmax) / p.sR) ** 2 +
                 ((cv.R14 - p.R14) / p.s14) ** 2;
    return Math.exp(-0.5 * chi2 / 3);
  }

  // ---------- 4. CICLO ----------
  let curves = [], start = null;
  function newCycle(now) {
    curves = [];
    for (let i = 0; i < CONFIG.nPerFamily; i++) curves.push(hadronic(), quark());
    // pesi normalizzati separatamente per le due famiglie
    const wmax = {};
    for (const f of ["HS", "QS"]) {
      wmax[f] = Math.max(1e-9, ...curves.filter((cv) => cv.fam === f).map(weight));
    }
    curves.forEach((cv, i) => {
      cv.w = weight(cv) / wmax[cv.fam];
      cv.delay = (i / curves.length) * (CONFIG.tPrior - 0.8);
    });
    start = now;
  }

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (v) => v * v * (3 - 2 * v);

  function drawAxes(c, a) {
    ctx.globalAlpha = 0.6 * a;
    ctx.strokeStyle = c.axis; ctx.fillStyle = c.axis; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x0, box.y0); ctx.lineTo(box.x0, box.y1); ctx.lineTo(box.x1, box.y1);
    ctx.stroke();
    ctx.font = "9px -apple-system, Helvetica, Arial, sans-serif";
    ctx.textAlign = "center";
    for (let R = 9; R <= CONFIG.Rmax; R += 2) ctx.fillText(R, px(R), box.y1 + 11);
    ctx.fillText("R [km]", (box.x0 + box.x1) / 2, box.y1 + 22);
    ctx.textAlign = "right";
    for (let M = 0.5; M <= CONFIG.Mmax; M += 0.5) ctx.fillText(M.toFixed(1), box.x0 - 4, py(M) + 3);
    ctx.save();
    ctx.translate(9, (box.y0 + box.y1) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center";
    ctx.fillText("M [M\u2299]", 0, 0);
    ctx.restore();
    ctx.textAlign = "left";
  }

  function frame(nowMs) {
    const now = nowMs / 1000;
    if (start === null || now - start > CONFIG.tEnd) newCycle(now);
    const t = now - start;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize();
    if (W < 80) { if (!reduceMotion) requestAnimationFrame(frame); return; }
    const c = colors();
    const fadeAll = 1 - clamp((t - CONFIG.tHold) / (CONFIG.tEnd - CONFIG.tHold));
    const post = ease(clamp((t - CONFIG.tData) / (CONFIG.tPost - CONFIG.tData)));

    ctx.clearRect(0, 0, W, H);
    drawAxes(c, 1);

    // --- dati osservativi: compaiono uno alla volta ---
    ctx.font = "8px -apple-system, Helvetica, Arial, sans-serif";
    DATA.forEach((d, i) => {
      const t0 = CONFIG.tPrior + i * (CONFIG.tData - CONFIG.tPrior) / DATA.length;
      const a = clamp((t - t0) / 0.4) * fadeAll;
      if (a <= 0) return;
      ctx.fillStyle = c.axis; ctx.strokeStyle = c.axis;
      ctx.beginPath();
      ctx.ellipse(px(d.R), py(d.M), Math.abs(px(d.R + d.dR) - px(d.R)), Math.abs(py(d.M) - py(d.M + d.dM)), 0, 0, 2 * Math.PI);
      ctx.globalAlpha = 0.12 * a; ctx.fill();
      ctx.globalAlpha = 0.5 * a; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.7 * a;
      if (d.left) {
        ctx.textAlign = "right"; ctx.fillText(d.name, px(d.R - d.dR) - 2, py(d.M) + 3); ctx.textAlign = "left";
      } else {
        ctx.fillText(d.name, px(d.R + d.dR) + 2, py(d.M) + 3);
      }
    });

    // --- curve: prior (tutte uguali) -> posterior (pesate) ---
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0); ctx.clip();
    // prima le curve "deboli", poi quelle col peso alto, così stanno sopra
    const order = [...curves].sort((a, b) => (a.w - b.w) * post);
    for (const cv of order) {
      const p = ease(clamp((t - cv.delay) / 0.8));
      if (p <= 0) continue;
      const n = Math.max(2, Math.floor(p * cv.pts.length));
      const aPrior = 0.28, aPost = 0.05 + 0.9 * cv.w;
      ctx.globalAlpha = (aPrior + (aPost - aPrior) * post) * fadeAll;
      ctx.lineWidth = 0.8 + 1.2 * cv.w * post;
      ctx.strokeStyle = c[cv.fam];
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const [R, M] = cv.pts[i];
        i ? ctx.lineTo(px(R), py(M)) : ctx.moveTo(px(R), py(M));
      }
      ctx.stroke();
      // pallino sulla massa massima delle curve più probabili
      if (p >= 1 && cv.w > 0.5 && post > 0) {
        const top = cv.pts.reduce((m, q) => (q[1] > m[1] ? q : m));
        ctx.fillStyle = c[cv.fam];
        ctx.beginPath(); ctx.arc(px(top[0]), py(top[1]), 1.8, 0, 2 * Math.PI); ctx.fill();
      }
    }
    ctx.restore();

    // --- etichette delle fasi e delle famiglie ---
    ctx.font = "10px -apple-system, Helvetica, Arial, sans-serif";
    ctx.fillStyle = c.axis;
    const stage = t < CONFIG.tPrior ? "prior" : t < CONFIG.tData ? "+ observations" : "posterior";
    ctx.globalAlpha = 0.8 * fadeAll;
    ctx.fillText(stage, box.x0 + 6, box.y0 + 10);
    const lab = clamp((t - CONFIG.tPost) / 0.5) * fadeAll;
    if (lab > 0) {
      ctx.font = "bold 10px -apple-system, Helvetica, Arial, sans-serif";
      ctx.globalAlpha = lab;
      ctx.fillStyle = c.HS; ctx.fillText("HS", px(POST.HS.Rmax) - 22, py(POST.HS.Mmax) - 2);
      ctx.fillStyle = c.QS; ctx.fillText("QS", px(POST.QS.Rmax) + 4, py(POST.QS.Mmax) - 4);
    }
    ctx.globalAlpha = 1;

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  // "Riduci movimento": mostra direttamente il posterior, fermo
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    newCycle(0);
    const still = () => frame((CONFIG.tHold - 0.1) * 1000);
    still();
    window.addEventListener("resize", still);
  } else {
    requestAnimationFrame(frame);
  }
})();
