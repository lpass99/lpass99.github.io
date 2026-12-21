/* =========================================================
   bg-merger.js — animazione di sfondo: merger di due stelle
   ---------------------------------------------------------
   Due stelle di neutroni spiraleggiano l'una verso l'altra,
   si fondono e lasciano un resto che vibra e si spegne.
   Le onde gravitazionali sono disegnate come i due bracci a
   spirale tipici dell'emissione di quadrupolo, e in basso
   compare il segnale h(t) ("chirp") come lo vedrebbe un rivelatore.
   È una visualizzazione qualitativa, non una simulazione.

   Per spegnerla: togli la riga <script src="assets/js/bg-merger.js">
   da index.html.
   ========================================================= */

(function () {
  // ---------- 1. PARAMETRI: gioca con questi ----------
  const CONFIG = {
    inspiral: 9,          // durata della fase di avvicinamento (s)
    ringdown: 2.5,        // durata del resto dopo il merger (s)
    pause: 2.5,           // dissolvenza finale (s)
    a0: 0.16,             // distanza iniziale, in frazione del lato corto dello schermo
    f0: 0.25,             // giri al secondo all'inizio
    waveSpeed: 160,       // velocità delle onde (pixel al secondo)
    ringStep: 9,          // distanza tra gli anelli d'onda (pixel)
    opacity: 0.3,         // opacità globale dell'animazione (0 = invisibile, 1 = piena)
    showChirp: false,     // mostra il segnale h(t) in basso
    loop: false,          // true = ricomincia all'infinito, false = si vede una volta sola
  };

  // ---------- 2. CANVAS a tutto schermo, dietro al contenuto ----------
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed", inset: "0", width: "100%", height: "100%",
    zIndex: "-1", pointerEvents: "none", opacity: CONFIG.opacity,
  });
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  let W, H, cx, cy, S;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W, H);
    // Su schermi larghi il sistema sta a destra, su telefono al centro
    cx = W > 900 ? W * 0.78 : W * 0.5;
    cy = H * 0.5;
  }
  window.addEventListener("resize", resize);
  resize();

  function colors() {
    const css = getComputedStyle(document.documentElement);
    return {
      wave: css.getPropertyValue("--accent").trim() || "#1f4e8c",
      text: css.getPropertyValue("--muted").trim() || "#888",
      star: "#c2477a",
    };
  }

  // ---------- 3. FISICA (semplificata) ----------
  // Durante l'inspiral la distanza segue a(t) = a0 (1 - t/T)^(1/4),
  // e la frequenza orbitale cresce come a^(-3/2) (terza legge di Keplero).
  // L'ampiezza dell'onda cresce come (frequenza)^(2/3).
  const T = CONFIG.inspiral;
  const cycle = T + CONFIG.ringdown + CONFIG.pause;
  const tauMin = 0.004;                        // evita la singolarità a t = T

  function orbit(t) {
    if (t < T) {
      const tau = Math.max(tauMin, 1 - t / T);
      const a = Math.pow(tau, 0.25);           // distanza (in unità di a0)
      const omega = 2 * Math.PI * CONFIG.f0 * Math.pow(a, -1.5);
      return { a, omega, amp: Math.pow(omega / (2 * Math.PI * CONFIG.f0), 2 / 3), merged: false };
    }
    // dopo il merger: il resto ruota veloce e l'onda si smorza (ringdown)
    const aEnd = Math.pow(tauMin, 0.25);
    const omega = 2 * Math.PI * CONFIG.f0 * Math.pow(aEnd, -1.5);
    const ampEnd = Math.pow(omega / (2 * Math.PI * CONFIG.f0), 2 / 3);
    const decay = Math.exp(-(t - T) / 0.35);
    return { a: 0, omega, amp: t < T + CONFIG.ringdown ? ampEnd * decay : 0, merged: true };
  }

  // Salviamo la storia di fase e ampiezza: servono per le onde "ritardate"
  // (un'onda a distanza r è stata emessa al tempo t - r/v).
  const history = [];
  let phase = 0, last = null, t0 = null;

  function lookup(tr) {
    // ricerca binaria nella storia
    let lo = 0, hi = history.length - 1;
    if (hi < 0 || tr < history[0].t) return null;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (history[mid].t <= tr) lo = mid; else hi = mid - 1;
    }
    return history[lo];
  }

  // ---------- 4. DISEGNO ----------
  function drawStar(x, y, r, color, glow) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * glow);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * glow, 0, 2 * Math.PI); ctx.fill();
  }

  function frame(nowMs) {
    const now = nowMs / 1000;
    if (t0 === null) { t0 = now; last = now; }
    let t = now - t0;
    if (t > cycle) {
      if (!CONFIG.loop) { ctx.clearRect(0, 0, W, H); return; } // fine: la pagina resta pulita
      t0 = now; t = 0; phase = 0; history.length = 0;
    }
    // dissolvenza di tutto (onde comprese) durante la pausa finale
    const fadeOut = 1 - Math.min(1, Math.max(0, (t - T - CONFIG.ringdown) / CONFIG.pause));
    const dt = Math.min(0.05, Math.max(0, now - last));
    last = now;

    const o = orbit(t);
    phase += o.omega * dt;
    history.push({ t, phase, amp: o.amp });
    // teniamo solo la storia che serve per riempire lo schermo
    const maxR = Math.hypot(W, H);
    while (history.length > 2 && history[1].t < t - maxR / CONFIG.waveSpeed) history.shift();

    const c = colors();
    ctx.clearRect(0, 0, W, H);

    // --- onde gravitazionali: due bracci a spirale (quadrupolo) ---
    ctx.strokeStyle = c.wave;
    ctx.lineWidth = CONFIG.ringStep * 0.35;
    for (let r = S * 0.05; r < maxR; r += CONFIG.ringStep) {
      const h = lookup(t - r / CONFIG.waveSpeed);
      if (!h || h.amp < 0.01) continue;
      const alpha = fadeOut * Math.min(0.3, 0.14 * h.amp * (S * 0.25 / r));
      if (alpha < 0.01) continue;
      ctx.globalAlpha = alpha;
      for (const k of [0, Math.PI]) {           // due lobi opposti
        ctx.beginPath();
        ctx.arc(cx, cy, r, h.phase + k - Math.PI / 4, h.phase + k + Math.PI / 4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // --- le stelle ---
    const a = o.a * CONFIG.a0 * S;
    const rStar = S * 0.013;
    if (!o.merged) {
      for (const k of [0, Math.PI]) {
        drawStar(cx + a * Math.cos(phase + k), cy + a * Math.sin(phase + k), rStar, c.star, 2.2);
      }
    } else if (t < T + CONFIG.ringdown) {
      // resto del merger: lampo iniziale e poi una stella ellissoidale che ruota
      const s = (t - T) / CONFIG.ringdown;
      const flash = Math.exp(-(t - T) / 0.25);
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(phase); ctx.scale(1 + 0.4 * (1 - s), 1);
      drawStar(0, 0, rStar * 1.4, c.star, 2.4 + 6 * flash);
      ctx.restore();
    } else {
      const s = (t - T - CONFIG.ringdown) / CONFIG.pause;
      ctx.globalAlpha = Math.max(0, 1 - s);
      drawStar(cx, cy, rStar * 1.4, c.star, 2.4);
      ctx.globalAlpha = 1;
    }

    // --- segnale h(t) in basso, come in un rivelatore ---
    if (CONFIG.showChirp && history.length > 2) {
      const x0 = W > 900 ? W * 0.58 : W * 0.08, x1 = W * 0.96;
      const y0 = H * 0.9, hh = H * 0.045, span = 4; // ultimi 4 secondi
      ctx.strokeStyle = c.wave; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2;
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < history.length; i++) {
        const p = history[i];
        if (p.t < t - span) continue;
        const x = x1 - (t - p.t) / span * (x1 - x0);
        const y = y0 - hh * Math.min(p.amp, 3) / 3 * Math.cos(2 * p.phase);
        first ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        first = false;
      }
      ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.fillStyle = c.text;
      ctx.font = "11px -apple-system, Helvetica, Arial, sans-serif";
      ctx.fillText("h(t)", x0, y0 - hh);
      ctx.globalAlpha = 1;
    }

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  // Chi ha attivato "riduci movimento" vede un'immagine ferma (poco prima del merger)
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    for (let s = 0; s <= T * 0.93; s += 1 / 60) frame(s * 1000);
  } else {
    requestAnimationFrame(frame);
  }
})();
