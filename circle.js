// Desktop/Projects/nether-calc/circle.js
// Tab: circle / sphere / dome planner. Ids: c_shape c_style c_d c_layer c_cv c_info.
(function () {
  const G = id => $("c_" + id);

  function model(d, shape, hollow) {
    const c = (d - 1) / 2, r = d / 2, r2 = r * r;
    const inS = (x, y, z) => (x - c) ** 2 + y * y + (z - c) ** 2 <= r2;
    const in2 = (x, z) => (x - c) ** 2 + (z - c) ** 2 <= r2;
    const layers = [];
    if (shape === "circle") {
      const g = new Uint8Array(d * d);
      for (let z = 0; z < d; z++) for (let x = 0; x < d; x++) {
        if (!in2(x, z)) continue;
        const edge = !in2(x + 1, z) || !in2(x - 1, z) || !in2(x, z + 1) || !in2(x, z - 1);
        g[z * d + x] = hollow ? (edge ? 1 : 0) : 1;
      }
      layers.push({ g, y: 0 });
    } else {
      for (let k = shape === "dome" ? Math.ceil(c) : 0; k < d; k++) {
        const y = k - c, g = new Uint8Array(d * d);
        for (let z = 0; z < d; z++) for (let x = 0; x < d; x++) {
          if (!inS(x, y, z)) continue;
          const edge = !inS(x + 1, y, z) || !inS(x - 1, y, z) || !inS(x, y, z + 1) || !inS(x, y, z - 1) || !inS(x, y + 1, z) || !inS(x, y - 1, z);
          g[z * d + x] = hollow ? (edge ? 1 : 0) : 1;
        }
        layers.push({ g, y });
      }
    }
    return layers;
  }
  const count = g => { let n = 0; for (let i = 0; i < g.length; i++) n += g[i]; return n; };

  function render() {
    let d = Math.max(3, Math.min(64, Math.round(num(G("d").value) || 11)));
    const shape = G("shape").value, hollow = G("style").value === "hollow";
    const layers = model(d, shape, hollow), N = layers.length, flat = shape === "circle";
    G("layerbox").style.display = flat ? "none" : "block";
    const sl = G("layer"); sl.max = N;
    const li = Math.max(1, Math.min(N, +sl.value || 1)); if (+sl.value !== li) sl.value = li;
    const L = layers[li - 1]; let dotted = false;
    G("layerlbl").textContent = flat ? "" : `${li} of ${N}` + (shape === "dome" && li === 1 ? " (base ring)" : "");

    const cv = G("cv"), cs = Math.max(3, Math.min(18, Math.floor(300 / d)));
    cv.width = cv.height = d * cs; const g = cv.getContext("2d");
    g.fillStyle = "#222"; g.fillRect(0, 0, cv.width, cv.height);
    for (let z = 0; z < d; z++) for (let x = 0; x < d; x++) {
      if (!L.g[z * d + x]) { g.fillStyle = ((x + z) & 1) ? "#262626" : "#2c2c2c"; g.fillRect(x * cs, z * cs, cs, cs); continue; }
      const s = ((x * 7 + z * 13) % 5) * 5;
      g.fillStyle = `rgb(${130 + s},${130 + s},${135 + s})`; g.fillRect(x * cs, z * cs, cs, cs);
      if (cs >= 6) { g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x * cs, z * cs, cs, 1); g.fillRect(x * cs, z * cs, 1, cs); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x * cs, (z + 1) * cs - 1, cs, 1); g.fillRect((x + 1) * cs - 1, z * cs, 1, cs); }
    }
    if (!flat && li > 1) { // dotted outline: blocks in the layer below that this layer does not cover
      const P = layers[li - 2].g; let any = false;
      g.save(); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1; g.setLineDash([2, 2]);
      for (let z = 0; z < d; z++) for (let x = 0; x < d; x++) if (P[z * d + x] && !L.g[z * d + x]) { any = true; g.strokeRect(x * cs + 1.5, z * cs + 1.5, cs - 3, cs - 3); }
      g.restore(); dotted = any;
    }
    g.fillStyle = "rgba(255,160,30,.55)"; // centre marks
    const c0 = Math.floor((d - 1) / 2), c1 = Math.ceil((d - 1) / 2);
    for (let k = c0; k <= c1; k++) { g.fillRect(k * cs + (cs >> 1) - 1, 0, 2, 4); g.fillRect(0, k * cs + (cs >> 1) - 1, 4, 2); }

    const total = layers.reduce((a, l) => a + count(l.g), 0), here = count(L.g);
    const lines = [];
    if (flat) lines.push(`Blocks: <b>${here}</b> <span class="dim">(${stacks(here)})</span>`);
    else {
      lines.push(`This layer: <b>${here}</b> blocks`);
      lines.push(`Whole ${shape}: <b>${total}</b> <span class="dim">(${stacks(total)})</span>`);
    }
    lines.push(`<span class="dim">Diameter ${d}, radius ${d / 2}. ${d % 2 ? "Odd: one centre block." : "Even: 2x2 centre."} Orange ticks mark the middle.</span>`);
    if (dotted) lines.push(`<span class="dim">Dotted squares: blocks from the layer below that this layer does not cover.</span>`);
    G("info").innerHTML = lines.join("<br>");
  }

  TOOLS.push({
    id: "circle", name: "CIRCLES",
    icon: g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = Math.hypot(x - 3.5, y - 3.5); if (q > 2.2 && q < 4.1) { g.fillStyle = (x + y) % 2 ? "#b8b8c0" : "#8b8b93"; g.fillRect(x, y, 1, 1); } } },
    init() {
      ["shape", "style", "d", "layer"].forEach(id => G(id).addEventListener("input", render));
      const bump = n => { G("d").value = Math.max(3, Math.min(64, (Math.round(num(G("d").value)) || 11) + n)); G("d").dispatchEvent(new Event("input")); };
      G("minus").onclick = () => bump(-1); G("plus").onclick = () => bump(1);
      render();
    },
    onShow() { render(); }
  });
})();
