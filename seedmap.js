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
    const k = ctx(); if (k === cacheKey) return; cacheKey = k; cache = new Map(); afk = null; mark = null;
    sb = G("ed").value === "java" ? A.javaSeed(G("seed").value) : 0n;
  }
  const ready = () => G("ed").value === "bedrock" || sb !== null;

  // ---- biomes: cubiomes compiled to WebAssembly (biomes.js, built by wasm/build.sh). Java only. ----
  // Java uses cubiomes; Bedrock uses the cubiomes-bedrock fork (separate module, different world generator).
  const MODS = { java: null, bedrock: null }, M = () => MODS[G("ed").value];
  let bioKey = "", bioImg = null;
  if (window.BiomeModule) BiomeModule().then(m => { MODS.java = m; fillBiomeList(); draw(); });
  if (window.BiomeModuleBedrock) BiomeModuleBedrock().then(m => { MODS.bedrock = m; fillBiomeList(); draw(); });
  const VERSIONS = {
    java: [[28, "1.21 (newest)"], [25, "1.20"], [24, "1.19"], [22, "1.18"], [21, "1.17"], [20, "1.16"], [17, "1.14"], [15, "1.12"]],
    bedrock: [[29, "26.50"], [26, "26.20"], [25, "1.21.60"], [24, "1.21.50"], [23, "1.21"], [22, "1.20"], [21, "1.19"], [20, "1.18"], [18, "1.17"], [17, "1.16"]]
  };
  function fillVersions() {
    const sel = G("mc"), prev = sel.value; sel.innerHTML = "";
    VERSIONS[G("ed").value].forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); });
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  }
  function bseed() { // seed for the biome generator: Java hashes text like the game; Bedrock seeds are numbers
    if (G("ed").value === "java") return sb;
    const t = G("seed").value.trim(); return /^-?\d+$/.test(t) ? BigInt.asIntN(64, BigInt(t)) : null;
  }
  const bioOn = () => M() && bseed() !== null && G("lbiome").checked;
  function bioInit() {
    const BM = M();
    const k = ctx() + "|" + G("mc").value; if (k === bioKey) return; bioKey = k; bioImg = null;
    BM._biome_init(+G("mc").value, 0, BigInt.asIntN(64, bseed()));
  }
  function drawBiomes(left, top) {
    bioInit(); const BM = M();
    const bpp = 16 / view.cs, s = [256, 64, 16, 4].find(v => v <= Math.max(4, bpp * 2));
    const lb = left * 16, tb = top * 16, rb = lb + W / view.cs * 16, bbm = tb + H / view.cs * 16;
    const cx0 = Math.floor(lb / s), cz0 = Math.floor(tb / s), sx = Math.floor(rb / s) - cx0 + 1, sz = Math.floor(bbm / s) - cz0 + 1;
    const key = [bioKey, s, cx0, cz0, sx, sz].join(",");
    if (!bioImg || bioImg.key !== key) {
      const p = BM._biome_gen(s, cx0, cz0, sx, sz, s === 4 ? 15 : Math.max(0, Math.floor(63 / s)));
      if (!p) return false;
      const ids = BM.HEAP32.subarray(p >> 2, (p >> 2) + sx * sz), cp = BM._biome_colors(), col = BM.HEAPU8;
      const c = document.createElement("canvas"); c.width = sx; c.height = sz;
      const im = c.getContext("2d").createImageData(sx, sz);
      for (let i = 0; i < ids.length; i++) { const id = ids[i] & 255, o = cp + id * 3; im.data[i * 4] = col[o]; im.data[i * 4 + 1] = col[o + 1]; im.data[i * 4 + 2] = col[o + 2]; im.data[i * 4 + 3] = 255; }
      c.getContext("2d").putImageData(im, 0, 0); bioImg = { key, c };
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(bioImg.c, (cx0 * s / 16 - left) * view.cs, (cz0 * s / 16 - top) * view.cs, sx * s / 16 * view.cs, sz * s / 16 * view.cs);
    return true;
  }
  function biomeAt(bx, bz) {
    if (!bioOn()) return null; bioInit(); const BM = M();
    const p = BM._biome_gen(4, Math.floor(bx / 4), Math.floor(bz / 4), 1, 1, 15); if (!p) return null;
    return pretty(BM.UTF8ToString(BM._biome_name(BM.HEAP32[p >> 2])));
  }

  // ---- biome finder: dropdown of overworld biomes for the chosen version, "Find" scans outward from the map centre ----
  let mark = null;
  const pretty = n => n.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  function fillBiomeList() {
    const BM = M(); if (!BM) return;
    const sel = G("bsel"), prev = sel.value; sel.innerHTML = "";
    BM._biome_init(+G("mc").value, 0, 0n); bioKey = "";          // seed-independent; draw() re-inits with the real seed
    const items = [];
    for (let id = 0; id < 256; id++) if (BM._biome_is_overworld(id)) items.push([id, pretty(BM.UTF8ToString(BM._biome_name(id)))]);
    items.sort((a, b) => a[1].localeCompare(b[1]));
    items.forEach(([id, n]) => { const o = document.createElement("option"); o.value = id; o.textContent = n; sel.appendChild(o); });
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  }
  function findBiome() {
    refreshCtx(); const BM = M();
    if (!BM || bseed() === null) return toast(G("ed").value === "bedrock" ? "Bedrock seeds are numbers. Enter one first" : "Enter a seed first");
    bioInit();
    const id = +G("bsel").value, name = G("bsel").selectedOptions[0].textContent, cx = Math.round(view.cx * 16), cz = Math.round(view.cz * 16);
    const T = 128, S = 16, tile = T * S, tx0 = Math.floor(cx / tile), tz0 = Math.floor(cz / tile);
    let best = null, foundRing = -1;
    for (let ring = 0; ring <= 6; ring++) {
      for (let dx = -ring; dx <= ring; dx++) for (let dz = -ring; dz <= ring; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
        const gx = (tx0 + dx) * T, gz = (tz0 + dz) * T, p = BM._biome_gen(S, gx, gz, T, T, 3); if (!p) continue;
        const a = BM.HEAP32, o = p >> 2;
        for (let i = 0; i < T * T; i++) if (a[o + i] === id) {
          const x = (gx + i % T) * S + S / 2, z = (gz + ((i / T) | 0)) * S + S / 2, d = Math.hypot(x - cx, z - cz);
          if (!best || d < best.d) { best = { x, z, d }; if (foundRing < 0) foundRing = ring; }
        }
      }
      if (foundRing >= 0 && ring >= foundRing + 1) break;
    }
    if (!best) { mark = null; draw(); return toast(name + " not found within about 12000 blocks"); }
    mark = { x: best.x, z: best.z, name, d: best.d }; view.cx = best.x / 16; view.cz = best.z / 16; persist(); draw();
  }

  function nice(px) { for (const s of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]) if (s * view.cs >= px) return s; return 10000; }

  function draw() {
    refreshCtx();
    const cs = view.cs, left = view.cx - W / 2 / cs, top = view.cz - H / 2 / cs;
    const x0 = Math.floor(left), x1 = Math.ceil(left + W / cs), z0 = Math.floor(top), z1 = Math.ceil(top + H / cs);
    g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, W, H);
    const on = ready() && G("lslime").checked, sz = Math.ceil(cs);
    const bio = bioOn() && drawBiomes(left, top);
    let vis = 0, sl = 0;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const px = Math.floor((x - left) * cs), py = Math.floor((z - top) * cs);
      const slime = on && isSlime(x, z); vis++; if (slime) sl++;
      if (bio && !slime) continue;                     // biome colours already drawn here
      g.fillStyle = slime ? (bio ? "rgba(120,255,60,.6)" : "#58c83a") : (((x + z) & 1) ? "#262626" : "#2b2b2b"); g.fillRect(px, py, sz, sz);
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
    if (mark) { // found biome marker
      const mx = (mark.x / 16 - left) * cs, mz = (mark.z / 16 - top) * cs;
      g.lineWidth = 2; g.strokeStyle = "#fff"; g.beginPath(); g.arc(mx, mz, 9, 0, 7); g.stroke();
      g.strokeStyle = "#e22"; g.beginPath(); g.moveTo(mx - 14, mz); g.lineTo(mx + 14, mz); g.moveTo(mx, mz - 14); g.lineTo(mx, mz + 14); g.stroke();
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
    if (!ready()) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, H / 2 - 18, W, 36); g.fillStyle = "#fff"; g.font = "20px VT"; g.textAlign = "center"; g.fillText("Enter a world seed to see the map", W / 2, H / 2 - 8); g.textAlign = "left"; }
    info(on, vis, sl);
  }

  function info(on, vis, sl) {
    const bx = Math.round(view.cx * 16), bz = Math.round(view.cz * 16), L = [];
    L.push(`Centre: <b>${bx}, ${bz}</b> <span class="dim">chunk ${Math.floor(view.cx)}, ${Math.floor(view.cz)}</span>`);
    if (hover) {
      const s = ready() && G("lslime").checked ? (isSlime(hover.x, hover.z) ? ` <b class="good">SLIME</b>` : ` <span class="dim">no slime</span>`) : "";
      L.push(`Chunk <b>${hover.x}, ${hover.z}</b> <span class="dim">blocks ${hover.x * 16}..${hover.x * 16 + 15}, ${hover.z * 16}..${hover.z * 16 + 15}</span>${s}`);
      const bn = biomeAt(hover.x * 16 + 8, hover.z * 16 + 8); if (bn) L.push(`Biome: <b>${bn}</b>`);
    } else L.push(`<span class="dim">Drag to pan, wheel to zoom, hover a chunk.</span>`);
    if (on && vis) L.push(`<span class="dim">In view: ${sl} of ${vis} chunks (${(sl / vis * 100).toFixed(1)}%, expect about 10%)</span>`);
    if (mark) L.push(`Found <b>${mark.name}</b> at <b>${Math.round(mark.x)}, ${Math.round(mark.z)}</b> <span class="dim">${Math.round(mark.d)} blocks from where you searched</span>`);
    if (G("ed").value === "bedrock" && G("lbiome").checked && bseed() === null) L.push(`<span class="dim">Bedrock seeds are numbers. Type your seed as a number to see biomes.</span>`);
    if (G("ed").value === "bedrock" && bioOn()) L.push(`<span class="dim">Bedrock biomes come from a community re-creation of the generator. Pick the version your world was made in.</span>`);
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
      ["ed", "seed", "lslime", "lgrid", "lbiome", "mc"].forEach(id => G(id).addEventListener("input", () => { G("seed").disabled = false; G("seed").placeholder = G("ed").value === "bedrock" ? "Seed (number; slime chunks do not need it)" : "World seed (number or text)"; if (id === "ed") { fillVersions(); fillBiomeList(); } draw(); }));
      G("lslime").addEventListener("change", draw); G("lbiome").addEventListener("change", draw); G("mc").addEventListener("change", () => { fillBiomeList(); draw(); });
      G("bfind").onclick = findBiome; G("lgrid").addEventListener("change", draw);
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
      fillVersions(); if (ST.f && ST.f.s_mc && [...G("mc").options].some(o => o.value === ST.f.s_mc)) G("mc").value = ST.f.s_mc;
      G("seed").dispatchEvent(new Event("input")); draw();
    },
    onShow() { draw(); }
  });
})();
