// Desktop/Projects/nether-calc/nether.js
// Tab: Nether calc. Element ids: n_ox n_oy n_oz (overworld), n_nx n_ny n_nz (nether), n_name.
(function () {
  const G = id => $("n_" + id), fl = Math.floor;
  const set = (id, v) => { G(id).value = v === null ? "" : String(Math.round(v * 100) / 100); };
  const val = id => num(G(id).value);
  const keep = id => { ST.f[G(id).id] = G(id).value; save(); }; // autosave programmatic writes (no event, or the two sides retrigger each other forever)

  function fromOver() {
    const x = val("ox"), z = val("oz"), y = val("oy");
    set("nx", x === null ? null : fl(x / 8)); set("nz", z === null ? null : fl(z / 8)); set("ny", y);
    ["nx", "ny", "nz"].forEach(keep); render();
  }
  function fromNether() {
    const x = val("nx"), z = val("nz"), y = val("ny");
    set("ox", x === null ? null : x * 8); set("oz", z === null ? null : z * 8); set("oy", y);
    ["ox", "oy", "oz"].forEach(keep); render();
  }
  function render() {
    const nx = val("nx"), nz = val("nz"), ox = val("ox"), oz = val("oz"), ny = val("ny"), p = G("portal");
    if (nx === null || nz === null) { p.innerHTML = `<span class="dim">Type coords on either side, or press <b>Paste</b> after F3+C.</span>`; return; }
    const ox0 = fl(nx) * 8, oz0 = fl(nz) * 8;
    const warn = ny !== null && (ny < 1 || ny > 120) ? `<div class="bad">Nether Y ${ny} is out of range (portals live about 1 to 120).</div>` : "";
    const dist = ox !== null && oz !== null ? ` &middot; ${Math.round(Math.hypot(ox, oz))} from origin` : "";
    p.innerHTML = `Build portal at: <b>${fl(nx)}, ${ny ?? "?"}, ${fl(nz)}</b><div class="dim">Overworld cell: ${ox0}..${ox0 + 7}, ${oz0}..${oz0 + 7}${dist}</div>${warn}`;
  }

  function parseCoordText(t) {
    const m = t.match(/tp\s+@s\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/i) || t.match(/(-?\d+(?:\.\d+)?)[\s,/]+(-?\d+(?:\.\d+)?)[\s,/]+(-?\d+(?:\.\d+)?)/);
    if (!m) return null;
    return { x: fl(+m[1]), y: fl(+m[2]), z: fl(+m[3]), dim: /nether/i.test(t) ? "n" : "o" };
  }
  function applyPasted(t, force) {
    const r = parseCoordText(t); if (!r) return toast("No coords found");
    const d = force || r.dim;
    set(d + "x", r.x); set(d + "y", r.y); set(d + "z", r.z);
    d === "o" ? fromOver() : fromNether();
    toast(d === "o" ? "Overworld coords in" : "Nether coords in");
  }

  TOOLS.push({
    id: "nether", name: "NETHER CALC",
    icon: g => drawPortal(g),
    init() {
      ["ox", "oy", "oz"].forEach(id => G(id).addEventListener("input", fromOver));
      ["nx", "ny", "nz"].forEach(id => G(id).addEventListener("input", fromNether));
      const ids = ["ox", "oy", "oz", "nx", "ny", "nz"];
      ids.forEach((id, i) => {
        G(id).addEventListener("keydown", e => { if (e.key === "Enter") G(ids[(i + 1) % 6]).focus(); });
        G(id).addEventListener("paste", e => {
          const t = (e.clipboardData || window.clipboardData).getData("text");
          if (parseCoordText(t)) { e.preventDefault(); applyPasted(t, id[0]); }
        });
      });
      G("paste").onclick = async () => { try { applyPasted(await navigator.clipboard.readText()); } catch { toast("Clipboard blocked, paste in a box"); } };
      const v = id => G(id).value || "0", y = id => (G(id).value === "" ? 64 : G(id).value);
      G("copyO").onclick = () => copyTxt(`${v("ox")} ${y("oy")} ${v("oz")}`, "Overworld copied");
      G("copyN").onclick = () => copyTxt(`${v("nx")} ${y("ny")} ${v("nz")}`, "Nether copied");
      G("save").onclick = () => {
        const x = val("ox"), z = val("oz");
        if (x === null || z === null) return toast("Need coords first");
        WP.add({ n: G("name").value.trim() || "Spot", d: "O", x, y: val("oy") ?? 64, z });
        G("name").value = ""; keep("name"); toast("Saved to Waypoints");
      };
      render();
    }
  });
})();
