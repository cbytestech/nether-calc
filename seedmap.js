// Desktop/Projects/nether-calc/seedmap.js
// Tab: seed map (Chunkbase style). Pan by dragging, zoom with wheel or +/-, hover for chunk info.
// Layers are drawn by LAYERS entries; slime chunks first. Ids: s_ed s_seed s_cv s_cx s_cz s_cs s_gx s_gz s_info s_l<layer>.
(function () {
  const G = id => $("s_" + id), A = SlimeAlgo;
  const cv = G("cv"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
  const view = { cx: 0, cz: 0, cs: 16 };
  let hover = null, drag = null, afk = null, cache = new Map(), cacheKey = "", sb = null;

  // ---- layers: each has isOn(), cell(x,z) -> colour or null, plus optional overlay ----
  function ctx() { return G("ed").value + "|" + G("seed").value.trim(); }
  function isSlime(x, z) {
    const k = x + "," + z; let v = cache.get(k);
    if (v === undefined) { v = G("ed").value === "bedrock" ? A.bedrockSlime(x, z) : A.javaSlime(sb, x, z); cache.set(k, v); if (cache.size > 250000) cache.clear(); }
    return v;
  }
  function refreshCtx() {
    const k = ctx(); if (k === cacheKey) return; cacheKey = k; cache = new Map(); afk = null;
    sb = G("ed").value === "java" ? A.javaSeed(G("seed").value) : 0n;
  }
  const ready = () => G("ed").value === "bedrock" || sb !== null;

  function nice(px) { for (const s of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]) if (s * view.cs >= px) return s; return 10000; }

  function draw() {
    refreshCtx();
    const cs = view.cs, left = view.cx - W / 2 / cs, top = view.cz - H / 2 / cs;
    const x0 = Math.floor(left), x1 = Math.ceil(left + W / cs), z0 = Math.floor(top), z1 = Math.ceil(top + H / cs);
    g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, W, H);
    const on = ready() && G("lslime").checked, sz = Math.ceil(cs);
    let vis = 0, sl = 0;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const px = Math.floor((x - left) * cs), py = Math.floor((z - top) * cs);
      const slime = on && isSlime(x, z); vis++; if (slime) sl++;
      g.fillStyle = slime ? "#58c83a" : (((x + z) & 1) ? "#262626" : "#2b2b2b"); g.fillRect(px, py, sz, sz);
      if (slime && cs >= 8) { g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(px, py, sz, 1); g.fillRect(px, py, 1, sz); g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(px, py + sz - 1, sz, 1); g.fillRect(px + sz - 1, py, 1, sz); }
    }
    if (G("lgrid").checked && cs >= 10) {
      g.fillStyle = "rgba(255,255,255,.07)";
      for (let x = x0; x <= x1; x++) g.fillRect(Math.floor((x - left) * cs), 0, 1, H);
      for (let z = z0; z <= z1; z++) g.fillRect(0, Math.floor((z - top) * cs), W, 1);
    }
    // axes through block 0,0
    g.fillStyle = "rgba(255,160,30,.8)";
    g.fillRect(Math.floor(-left * cs), 0, 2, H); g.fillRect(0, Math.floor(-top * cs), W, 2);
    // AFK marker: 24 to 128 block spawn ring
    if (afk) {
      const ax = (afk.x / 16 - left) * cs, az = (afk.z / 16 - top) * cs;
      g.lineWidth = 2; g.strokeStyle = "#ffd055"; g.beginPath(); g.arc(ax, az, 8 * cs, 0, 7); g.stroke();
      g.strokeStyle = "rgba(255,80,80,.9)"; g.beginPath(); g.arc(ax, az, 1.5 * cs, 0, 7); g.stroke();
      g.fillStyle = "#fff"; g.fillRect(ax - 2, az - 2, 5, 5);
    }
    if (hover) { // hovered chunk outline
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(Math.floor((hover.x - left) * cs) + 1, Math.floor((hover.z - top) * cs) + 1, sz - 2, sz - 2);
    }
    // rulers (block coordinates)
    g.font = "15px VT"; g.textBaseline = "top";
    const step = nice(64);
    const label = (t, x, y) => { g.fillStyle = "#000"; g.fillText(t, x + 1, y + 1); g.fillStyle = "#fff"; g.fillText(t, x, y); };
    for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) label(String(x * 16), Math.floor((x - left) * cs) + 3, 2);
    for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) label(String(z * 16), 3, Math.floor((z - top) * cs) + 3);
    if (!ready()) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, H / 2 - 18, W, 36); g.fillStyle = "#fff"; g.font = "20px VT"; g.textAlign = "center"; g.fillText("Enter a world seed to see slime chunks", W / 2, H / 2 - 8); g.textAlign = "left"; }
    info(on, vis, sl);
  }

  function info(on, vis, sl) {
    const bx = Math.round(view.cx * 16), bz = Math.round(view.cz * 16), L = [];
    L.push(`Centre: <b>${bx}, ${bz}</b> <span class="dim">chunk ${Math.floor(view.cx)}, ${Math.floor(view.cz)}</span>`);
    if (hover) {
      const s = ready() && G("lslime").checked ? (isSlime(hover.x, hover.z) ? ` <b class="good">SLIME</b>` : ` <span class="dim">no slime</span>`) : "";
      L.push(`Chunk <b>${hover.x}, ${hover.z}</b> <span class="dim">blocks ${hover.x * 16}..${hover.x * 16 + 15}, ${hover.z * 16}..${hover.z * 16 + 15}</span>${s}`);
    } else L.push(`<span class="dim">Drag to pan, wheel to zoom, hover a chunk.</span>`);
    if (on && vis) L.push(`<span class="dim">In view: ${sl} of ${vis} chunks (${(sl / vis * 100).toFixed(1)}%, expect about 10%)</span>`);
    if (afk) L.push(`AFK spot: <b>${afk.x}, ${afk.z}</b> <span class="dim">about ${afk.n.toFixed(1)} slime chunks in range. Yellow ring 128 blocks, red 24. Slimes spawn below Y 40.</span>`);
    G("info").innerHTML = L.join("<br>");
  }

  // ---- best AFK spot: most slime chunk area between 24 and 128 blocks, searched near the view centre ----
  function findAfk() {
    refreshCtx(); if (!ready()) return toast("Enter a seed first");
    const R = 18, c0x = Math.round(view.cx), c0z = Math.round(view.cz); let best = null;
    for (let ax = c0x - R; ax <= c0x + R; ax++) for (let az = c0z - R; az <= c0z + R; az++) {
      const px = ax * 16 + 8, pz = az * 16 + 8; let sc = 0;
      for (let bx = ax - 9; bx <= ax + 9; bx++) for (let bz = az - 9; bz <= az + 9; bz++) {
        if (!isSlime(bx, bz)) continue;
        for (const sx of [4, 12]) for (const sz of [4, 12]) { const d = Math.hypot(bx * 16 + sx - px, bz * 16 + sz - pz); if (d <= 128 && d >= 24) sc++; }
      }
      sc /= 4; const dd = Math.hypot(ax - c0x, az - c0z);
      if (!best || sc > best.n + 1e-9 || (Math.abs(sc - best.n) < 1e-9 && dd < best.dd)) best = { x: px, z: pz, n: sc, dd };
    }
    afk = best; view.cx = best.x / 16; view.cz = best.z / 16; persist(); draw();
  }

  function persist() { [["cx", view.cx.toFixed(3)], ["cz", view.cz.toFixed(3)], ["cs", view.cs.toFixed(2)]].forEach(([k, v]) => { G(k).value = v; G(k).dispatchEvent(new Event("input")); }); }
  const toCanvas = e => { const r = cv.getBoundingClientRect(), k = W / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, k }; };
  const chunkAt = p => ({ x: Math.floor(view.cx - W / 2 / view.cs + p.x / view.cs), z: Math.floor(view.cz - H / 2 / view.cs + p.y / view.cs) });
  function zoomAt(p, f) {
    const wx = view.cx - W / 2 / view.cs + p.x / view.cs, wz = view.cz - H / 2 / view.cs + p.y / view.cs;
    view.cs = Math.max(2, Math.min(64, view.cs * f));
    view.cx = wx - p.x / view.cs + W / (2 * view.cs); view.cz = wz - p.y / view.cs + H / (2 * view.cs);
  }

  TOOLS.push({
    id: "map", name: "SEED MAP",
    icon: g => spr(g, ["gggggggg", "gddggdgg", "gdeggege", "gggggggg", "gggeggdg", "gdgggggg", "gggdggeg", "gggggggg"], { g: "#58c83a", d: "#3f9a28", e: "#fff" }),
    init() {
      view.cx = num(G("cx").value) || 0; view.cz = num(G("cz").value) || 0; view.cs = num(G("cs").value) || 16;
      ["ed", "seed", "lslime", "lgrid"].forEach(id => G(id).addEventListener("input", () => { G("seed").disabled = G("ed").value === "bedrock"; G("seed").placeholder = G("ed").value === "bedrock" ? "Bedrock slime chunks ignore the seed" : "World seed (number or text)"; draw(); }));
      G("lslime").addEventListener("change", draw); G("lgrid").addEventListener("change", draw);
      cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", e => {
        const p = toCanvas(e);
        if (drag) { view.cx -= (e.clientX - drag.x) * p.k / view.cs; view.cz -= (e.clientY - drag.y) * p.k / view.cs; drag = { x: e.clientX, y: e.clientY }; }
        hover = chunkAt(p); draw();
      });
      const up = () => { if (drag) { drag = null; persist(); } };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("pointerleave", () => { hover = null; draw(); });
      cv.addEventListener("wheel", e => { e.preventDefault(); zoomAt(toCanvas(e), e.deltaY < 0 ? 1.15 : 1 / 1.15); persist(); draw(); }, { passive: false });
      G("zin").onclick = () => { zoomAt({ x: W / 2, y: H / 2 }, 1.3); persist(); draw(); };
      G("zout").onclick = () => { zoomAt({ x: W / 2, y: H / 2 }, 1 / 1.3); persist(); draw(); };
      G("origin").onclick = () => { view.cx = view.cz = 0; persist(); draw(); };
      G("go").onclick = () => { const x = num(G("gx").value), z = num(G("gz").value); if (x === null || z === null) return toast("Need X and Z"); view.cx = x / 16; view.cz = z / 16; persist(); draw(); };
      G("afk").onclick = findAfk;
      G("save").onclick = () => {
        const x = afk ? afk.x : Math.round(view.cx * 16), z = afk ? afk.z : Math.round(view.cz * 16);
        WP.add({ n: afk ? "Slime AFK" : "Map spot", d: "O", x, y: afk ? 30 : 64, z }); toast("Saved to Waypoints");
      };
      G("seed").dispatchEvent(new Event("input")); draw();
    },
    onShow() { draw(); }
  });
})();
