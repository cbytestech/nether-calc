// Desktop/Projects/nether-calc/blueprints.js
// Tab: 2D blueprints. Top-down, one grid per layer (bottom layer first). Built-in designs + your own (editor).
// Cell token: CODE or CODE:<dir><extra>   dir = e w n s (compass on screen: n is up) | u | d.   Example: R:n4 = repeater, signal north, delay 4.
// User builds saved in ST.x.bps = [{id,name,cat,layers:[{n,rows:[[token]]}],steps:[],notes}]. Ids: b_*.
(function () {
  const G = id => $("b_" + id);

  // code: [name, colour, short label, what the arrow means]
  const PAL = {
    S: ["Solid block", "#8a8a8a", "", ""], D: ["Redstone dust", "#c01818", "", ""],
    T: ["Redstone torch", "#d86a10", "T", "arrow points at the block it is attached to"],
    R: ["Repeater", "#b9a77a", "R", "arrow = signal direction, number = delay (1 to 4)"],
    C: ["Comparator", "#c8bba0", "C", "arrow = signal direction"],
    H: ["Hopper", "#3c3c44", "H", "arrow = where it pushes items"],
    CH: ["Chest", "#8b5a2b", "CH", ""], SH: ["Shulker box", "#9a6ac0", "SH", ""],
    DR: ["Dropper", "#6a6a6a", "DR", "arrow = facing"], DI: ["Dispenser", "#707078", "DI", "arrow = facing"],
    O: ["Observer", "#5a5a64", "O", "arrow = the way its face looks (output is on the back)"],
    P: ["Piston", "#a08050", "P", "arrow = where the head extends"], SP: ["Sticky piston", "#6a9a50", "SP", "arrow = where the head extends"],
    LV: ["Lever", "#7a5a30", "LV", ""], BT: ["Button", "#9a9a9a", "BT", ""], PL: ["Pressure plate", "#aaaaaa", "PP", ""],
    RL: ["Rail", "#a89060", "RL", ""], PR: ["Powered rail", "#d8b040", "PR", ""], DT: ["Detector rail", "#c05050", "DT", ""], AR: ["Activator rail", "#b04040", "AR", ""],
    MC: ["Minecart", "#4a6a8a", "MC", ""], LA: ["Redstone lamp", "#e0c070", "LA", ""], SB: ["Slime block", "#58c83a", "SB", ""], W: ["Water", "#3a6ad0", "W", ""], GL: ["Glass", "#bfe0e8", "GL", ""]
  };
  const dim = t => t.split(" ");
  const grid = rows => rows.map(r => dim(r));

  // ---------------- built-in designs ----------------
  const BUILTIN = [
    {
      id: "b1", cat: "Clocks", name: "Hopper clock", conf: "sure",
      desc: "Two hoppers pass one item back and forth. A comparator reads one of them, so the output goes on and off in a steady square wave, roughly 8 redstone ticks per full cycle.",
      layers: [
        { n: "Floor (y 0)", rows: grid(["S S S S", "S S S S", "S S S S"]) },
        { n: "Build (y 1)", rows: grid([". H:e H:w .", ". C:s . .", ". D . ."]) }
      ],
      steps: ["Lay the floor.", "Place the two hoppers so each points into the other (sneak-place against each other).", "Put the comparator directly south of the left hopper, facing away from it.", "Add the dust after the comparator. That is your output.", "Drop one item into a hopper. It starts bouncing."],
      notes: "The output is a square wave. Add a pulse shortener if you need short pulses. A different item count changes the timing, so test it."
    },
    {
      id: "b2", cat: "Clocks", name: "Torch and repeater ring clock", conf: "sure",
      desc: "A torch inverts a loop of dust and a repeater. Time to flip is (1 + repeater delay) redstone ticks, so a full cycle is 2 x (1 + total repeater ticks).",
      layers: [
        { n: "Floor (y 0)", rows: grid(["S S S S", "S S S S", "S S S S"]) },
        { n: "Build (y 1)", rows: grid(["S T:w D D", "R:n4 . . D", "D D D D"]) }
      ],
      steps: ["Lay the floor.", "Place the solid block in the top left. Stick the torch on its east side.", "Run dust east, then south and back west along the bottom row.", "Finish the loop with a repeater (facing north) feeding the solid block from below.", "Set the repeater to 4. Right-click it to change."],
      notes: "Keep the loop at 4 repeater ticks or more. Faster loops flip the torch 8 times in 3 seconds and it burns out. For a slower clock, swap dust squares for more repeaters."
    },
    {
      id: "b3", cat: "Clocks", name: "Observer clock", conf: "test",
      desc: "Two observers face each other and keep triggering one another. The fastest simple clock.",
      layers: [
        { n: "Floor (y 0)", rows: grid(["S S S S"]) },
        { n: "Build (y 1)", rows: grid(["D O:e O:w D"]) }
      ],
      steps: ["Lay the floor.", "Place the right observer first, facing west.", "Place the left observer facing east. Placing it should kick the loop off.", "Take output from either dust end."],
      notes: "Written from memory, not tested in this session. Check in Creative first. If it does not start, break and replace one observer."
    },
    {
      id: "b4", cat: "Carts", name: "Minecart loader (lever release)", conf: "sure",
      desc: "A chest feeds a hopper that sits above a powered rail. With the rail unpowered the cart stops there and fills up. Flip the lever to send it on.",
      layers: [
        { n: "Ground (y -1)", rows: grid(["S S S S S", "S S S S S"]) },
        { n: "Track (y 0)", rows: grid(["RL RL PR RL RL", ". . S . ."]) },
        { n: "Hopper and lever (y 1)", rows: grid([". . H:d . .", ". . LV:u . ."]) },
        { n: "Chest (y 2)", rows: grid([". . CH . .", ". . . . ."]) }
      ],
      steps: ["Lay the ground and the track. Use a powered rail at the stop.", "Put a solid block beside the powered rail with a lever on top of it.", "Place the hopper above the powered rail, pointing down.", "Put the chest on top of the hopper.", "Send a chest or hopper minecart in. Lever off holds it, lever on releases it."],
      notes: "Manual release only. Automatic release when the cart is full needs a detector rail and comparator, which I have not added yet."
    }
  ];

  // ---------------- state ----------------
  const users = () => (ST.x.bps = ST.x.bps || []);
  const all = () => BUILTIN.concat(users());
  let cur = null, layer = 0, ED = null, hov = null;
  const deep = o => JSON.parse(JSON.stringify(o));

  // ---------------- token handling and drawing ----------------
  function parse(tok) {
    if (!tok || tok === ".") return null;
    const [c, r = ""] = tok.split(":"); const d = /^[ewnsud]/.test(r) ? r[0] : ""; return { c, d, x: d ? r.slice(1) : r };
  }
  function tile(g, tok, x, y, s, air) {
    const t = parse(tok);
    if (!t) { g.fillStyle = air; g.fillRect(x, y, s, s); return; }
    const P = PAL[t.c] || [t.c, "#777", t.c, ""];
    g.fillStyle = P[1]; g.fillRect(x, y, s, s);
    if (t.c === "S") { for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + ((i * 7 + x + y) % 3) * 0.04})`; g.fillRect(x + ((i * 5 + y) % (s - 3)), y + ((i * 9 + x) % (s - 3)), 3, 3); } }
    g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x, y, s, 2); g.fillRect(x, y, 2, s);
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x, y + s - 2, s, 2); g.fillRect(x + s - 2, y, 2, s);
    if (t.c === "D") { g.fillStyle = "#ff4040"; g.fillRect(x + s * .35, y + s * .35, s * .3, s * .3); }
    if (P[2]) { g.font = `${Math.max(12, Math.floor(s * .55))}px VT`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#000"; g.fillText(P[2], x + s / 2 + 1, y + s / 2 + 2); g.fillStyle = "#fff"; g.fillText(P[2], x + s / 2, y + s / 2 + 1); }
    if (t.d) { // direction mark
      const a = s * 0.22, m = s / 2; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 1.5; g.beginPath();
      if (t.d === "e") { g.moveTo(x + s - 2, y + m); g.lineTo(x + s - 2 - a * 1.3, y + m - a); g.lineTo(x + s - 2 - a * 1.3, y + m + a); }
      else if (t.d === "w") { g.moveTo(x + 2, y + m); g.lineTo(x + 2 + a * 1.3, y + m - a); g.lineTo(x + 2 + a * 1.3, y + m + a); }
      else if (t.d === "n") { g.moveTo(x + m, y + 2); g.lineTo(x + m - a, y + 2 + a * 1.3); g.lineTo(x + m + a, y + 2 + a * 1.3); }
      else if (t.d === "s") { g.moveTo(x + m, y + s - 2); g.lineTo(x + m - a, y + s - 2 - a * 1.3); g.lineTo(x + m + a, y + s - 2 - a * 1.3); }
      else { const cx = x + s - a - 3, cy = y + a + 3; g.arc(cx, cy, a * .8, 0, 7); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#000"; if (t.d === "u") g.fillRect(cx - 1.5, cy - 1.5, 3, 3); else { g.beginPath(); g.moveTo(cx - 3, cy - 3); g.lineTo(cx + 3, cy + 3); g.moveTo(cx + 3, cy - 3); g.lineTo(cx - 3, cy + 3); g.stroke(); } g.closePath(); }
      if (t.d !== "u" && t.d !== "d") { g.closePath(); g.fill(); g.stroke(); }
    }
    if (t.x && t.c !== "D") { g.font = `${Math.max(12, Math.floor(s * .45))}px VT`; g.textAlign = "right"; g.textBaseline = "alphabetic"; g.fillStyle = "#000"; g.fillText(t.x, x + s - 3, y + s - 3); g.fillStyle = "#ffe060"; g.fillText(t.x, x + s - 4, y + s - 4); }
  }

  function draw() {
    const d = ED || cur; if (!d) return;
    layer = Math.max(0, Math.min(d.layers.length - 1, layer));
    const rows = d.layers[layer].rows, R = rows.length, C = Math.max(1, ...rows.map(r => r.length));
    const s = Math.max(16, Math.min(46, Math.floor(330 / C))), cv = G("cv");
    cv.width = C * s; cv.height = R * s; const g = cv.getContext("2d");
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) tile(g, rows[y][x], x * s, y * s, s, (x + y) & 1 ? "#202020" : "#262626");
    cv._s = s; // for click maths
    g.textAlign = "left";
    if (!ED) legend(d);
  }

  function legend(d) {
    const used = new Set(); d.layers.forEach(l => l.rows.forEach(r => r.forEach(t => { const p = parse(t); if (p) used.add(p.c); })));
    const rows = [...used].map(c => { const P = PAL[c] || [c, "#777", c, ""]; return `<span class="legrow"><span class="chip" style="background:${P[1]}">${P[2] || (c === "S" ? "&nbsp;" : c)}</span>${P[0]}</span>`; });
    const hints = [...used].filter(c => PAL[c] && PAL[c][3]).map(c => `<div class="dim">${PAL[c][0]}: ${PAL[c][3]}</div>`);
    G("leg").innerHTML = rows.join("") + hints.join("") + `<div class="dim">Arrows: north is up the screen. A dot in a circle = up, an X = down.</div>`;
  }

  function info() {
    const d = cur; if (!d) return;
    let h = `<b>${d.name}</b>` + (d.conf ? `<span class="conf ${d.conf}">${d.conf === "sure" ? "CONFIDENT" : "TEST FIRST"}</span>` : "");
    if (d.desc) h += `<div>${d.desc}</div>`;
    if (d.steps && d.steps.length) h += `<div class="dim" style="margin-top:3px">BUILD ORDER</div>` + d.steps.map((s, i) => `<div class="step">${i + 1}. ${s}</div>`).join("");
    if (d.notes) h += `<div class="dim" style="margin-top:3px">${d.notes}</div>`;
    G("info").innerHTML = h;
  }

  function layerButtons() {
    const d = ED || cur, box = G("layers"); box.innerHTML = "";
    d.layers.forEach((l, i) => {
      const b = document.createElement("button"); b.className = "layerbtn" + (i === layer ? " on" : ""); b.textContent = (i + 1); b.title = l.n;
      b.onclick = () => { layer = i; ST.f.b_layer = i; save(); refresh(); }; box.appendChild(b);
    });
    const lab = document.createElement("span"); lab.className = "hint"; lab.style.cssText = "flex:3;margin-left:4px"; lab.textContent = d.layers[layer] ? `Layer ${layer + 1} of ${d.layers.length}: ${d.layers[layer].n}` : ""; box.appendChild(lab);
  }

  function refresh() { layer = Math.max(0, Math.min((ED || cur).layers.length - 1, layer)); layerButtons(); draw(); if (!ED) info(); }

  function buildPicker() {
    const sel = G("pick"), keep = sel.value; sel.innerHTML = "";
    const groups = {}; all().forEach(d => (groups[d.cat] = groups[d.cat] || []).push(d));
    Object.keys(groups).forEach(cat => { const og = document.createElement("optgroup"); og.label = cat; groups[cat].forEach(d => { const o = document.createElement("option"); o.value = d.id; o.textContent = d.name; og.appendChild(o); }); sel.appendChild(og); });
    sel.value = keep || ST.f.b_pick || BUILTIN[0].id; if (!sel.value) sel.value = BUILTIN[0].id;
  }
  function pick() { cur = all().find(d => d.id === G("pick").value) || BUILTIN[0]; const mine = !cur.conf; G("edit").disabled = G("del").disabled = G("exp").disabled = false; G("edit").disabled = !mine; G("del").disabled = !mine; refresh(); }

  // ---------------- editor ----------------
  function blank(w, h) { return Array.from({ length: h }, () => Array(w).fill(".")); }
  function resize(rows, w, h) { const out = blank(w, h); for (let y = 0; y < Math.min(h, rows.length); y++) for (let x = 0; x < Math.min(w, rows[y].length); x++) out[y][x] = rows[y][x]; return out; }
  function openEditor(d) {
    ED = d; layer = 0; $("b_ed").style.display = "flex"; G("pick").style.display = "none"; G("btns").style.display = "none"; G("leg").style.display = G("info").style.display = "none";
    G("name").value = d.name; G("steps").value = (d.steps || []).join("\n"); G("notes").value = d.notes || "";
    G("w").value = Math.max(...d.layers[0].rows.map(r => r.length)); G("h").value = d.layers[0].rows.length; G("lname").value = d.layers[0].n;
    G("hov").textContent = "Pick a block, click the grid. Right click erases."; layerButtons(); draw();
  }
  function closeEditor() { ED = null; $("b_ed").style.display = "none"; G("pick").style.display = ""; G("btns").style.display = ""; G("leg").style.display = G("info").style.display = ""; G("hov").textContent = "Top-down view. Step through the layers from the bottom up."; buildPicker(); pick(); }
  function token() { const c = G("blk").value; if (c === ".") return "."; const d = G("dir").value, x = G("ex").value.trim(); return c + (d || x ? ":" + d + x : ""); }
  function cellAt(e) { const cv = G("cv"), r = cv.getBoundingClientRect(), k = cv.width / r.width, s = cv._s; return { x: Math.floor((e.clientX - r.left) * k / s), y: Math.floor((e.clientY - r.top) * k / s) }; }
  function paint(e, erase) {
    if (!ED) return; const p = cellAt(e), rows = ED.layers[layer].rows; if (p.y < 0 || p.y >= rows.length || p.x < 0 || p.x >= rows[0].length) return;
    rows[p.y][p.x] = erase ? "." : token(); draw();
  }
  function gather() {
    ED.name = G("name").value.trim() || "My build"; ED.steps = G("steps").value.split("\n").map(s => s.trim()).filter(Boolean); ED.notes = G("notes").value.trim();
    ED.layers[layer].n = G("lname").value.trim() || ("Layer " + (layer + 1));
  }

  TOOLS.push({
    id: "bp", name: "BLUEPRINTS",
    icon: g => spr(g, ["bbbbbbbb", "b.b..b.b", "bbbbbbbb", "b..bb..b", "bbbbbbbb", "b.b..b.b", "bbbbbbbb", "........"], { b: "#4a8ae0" }),
    init() {
      Object.keys(PAL).concat(["."]).forEach(c => { const o = document.createElement("option"); o.value = c; o.textContent = c === "." ? "Air (empty)" : `${c}  ${PAL[c][0]}`; G("blk").appendChild(o); });
      G("blk").value = "S";
      layer = Math.max(0, +ST.f.b_layer || 0); buildPicker(); pick();
      G("pick").addEventListener("input", () => { layer = 0; ST.f.b_layer = 0; pick(); });
      G("new").onclick = () => openEditor({ id: null, name: "My build", cat: "My builds", layers: [{ n: "Layer 1", rows: blank(8, 6) }], steps: [], notes: "" });
      G("edit").onclick = () => openEditor(deep(cur));
      G("del").onclick = () => { const b = G("del"); if (b.dataset.a) { clearTimeout(+b.dataset.a); delete b.dataset.a; b.textContent = "Del"; ST.x.bps = users().filter(d => d.id !== cur.id); save(); buildPicker(); G("pick").value = BUILTIN[0].id; pick(); } else { b.textContent = "Sure?"; b.dataset.a = setTimeout(() => { delete b.dataset.a; b.textContent = "Del"; }, 2000); } };
      G("exp").onclick = () => copyTxt(JSON.stringify(cur), "Blueprint JSON copied");
      G("imp").onclick = async () => {
        try { const d = JSON.parse(await navigator.clipboard.readText()); if (!d.layers || !d.name) throw 0; d.id = "u" + Date.now(); d.cat = "My builds"; delete d.conf; users().push(d); save(); buildPicker(); G("pick").value = d.id; pick(); toast("Imported " + d.name); }
        catch { toast("Clipboard has no blueprint JSON"); }
      };
      ["w", "h"].forEach(id => G(id).addEventListener("input", () => { if (!ED) return; const w = Math.max(1, Math.min(24, +G("w").value || 1)), h = Math.max(1, Math.min(24, +G("h").value || 1)); ED.layers.forEach(l => (l.rows = resize(l.rows, w, h))); draw(); }));
      G("ladd").onclick = () => { gather(); const r = ED.layers[0].rows; ED.layers.push({ n: "Layer " + (ED.layers.length + 1), rows: blank(r[0].length, r.length) }); layer = ED.layers.length - 1; G("lname").value = ED.layers[layer].n; refresh(); };
      G("ldel").onclick = () => { if (ED.layers.length < 2) return toast("Need at least one layer"); ED.layers.splice(layer, 1); layer = Math.max(0, layer - 1); G("lname").value = ED.layers[layer].n; refresh(); };
      G("lname").addEventListener("input", () => { if (ED) { ED.layers[layer].n = G("lname").value; layerButtons(); } });
      G("save").onclick = () => {
        gather(); const d = deep(ED); d.cat = "My builds";
        if (!d.id) { d.id = "u" + Date.now(); users().push(d); } else { const i = users().findIndex(u => u.id === d.id); if (i >= 0) users()[i] = d; else users().push(d); }
        save(); G("pick").value = d.id; ST.f.b_pick = d.id; closeEditor(); G("pick").value = d.id; pick(); toast("Saved");
      };
      G("cancel").onclick = closeEditor;
      const cv = G("cv");
      cv.addEventListener("click", e => paint(e, false));
      cv.addEventListener("contextmenu", e => { e.preventDefault(); paint(e, true); });
      cv.addEventListener("pointermove", e => {
        const d = ED || cur; if (!d || ED && e.buttons === 0 && false) return;
        const p = cellAt(e), rows = d.layers[layer].rows; if (ED && e.buttons === 1) paint(e, false);
        const t = rows[p.y] && rows[p.y][p.x], P = parse(t); G("hov").textContent = P ? `${(PAL[P.c] || [P.c])[0]}${P.d ? ", facing " + P.d : ""}${P.x ? ", " + P.x : ""}` : ED ? "Click to paint." : "Air";
      });
    },
    onShow() { if (!ED) { buildPicker(); pick(); } }
  });
})();
