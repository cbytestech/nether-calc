// Desktop/Projects/nether-calc/redstone.js
// Tab: redstone tick converter. Ids: r_val r_unit r_out r_ref.
(function () {
  const G = id => $("r_" + id);
  const f = (n, d = 2) => String(Math.round(n * 10 ** d) / 10 ** d);

  function render() {
    const v = num(G("val").value), u = G("unit").value;
    if (v === null || v < 0) { G("out").innerHTML = `<span class="dim">Type a time.</span>`; }
    else {
      const gt = u === "g" ? v : u === "r" ? v * 2 : v * 20, rt = gt / 2, s = gt / 20;
      let h = `Game ticks: <b>${f(gt)}</b><br>Redstone ticks: <b>${f(rt)}</b><br>Seconds: <b>${f(s)}</b>`;
      const need = Math.ceil(rt - 1e-9);
      if (need >= 1) {
        const n = Math.ceil(need / 4), parts = [];
        for (let i = 0; i < n; i++) parts.push(Math.min(4, need - 4 * i));
        h += `<div class="dim" style="margin-top:4px">REPEATER CHAIN</div>`;
        h += `${n} repeater${n > 1 ? "s" : ""}: <b>${parts.join(" + ")}</b>` + (need !== rt ? ` <span class="dim">(rounded up to ${need} rt, repeaters work in 2 gt steps)</span>` : "");
      }
      if (s > 0) h += `<div class="dim" style="margin-top:4px">IF IT REPEATS EVERY ${f(s)}s</div>${f(60 / s, 2)} per minute &middot; ${f(3600 / s, 1)} per hour`;
      G("out").innerHTML = h;
    }
  }
  G("ref").innerHTML = `<div class="dim">CHEAT SHEET (1 redstone tick = 2 game ticks = 0.1s)</div>` + [
    ["Repeater", "1 to 4 rt (set by clicking)"], ["Comparator", "1 rt"], ["Redstone torch", "1 rt"], ["Observer pulse", "1 rt"],
    ["Hopper", "4 rt per item (2.5 items/s)"], ["Dropper / dispenser", "4 gt to fire"], ["Stone button", "10 rt held"], ["Wooden button", "15 rt held"],
    ["Day cycle", "24000 gt = 20 min"]
  ].map(([a, b]) => `<div class="step">${a}: <b>${b}</b></div>`).join("");

  TOOLS.push({
    id: "redstone", name: "REDSTONE",
    icon: g => spr(g, ["........", "...r....", "..rRr...", ".rRRRr..", "..rRr.r.", "...r.rRr", "......r.", "........"], { r: "#a01010", R: "#ff3030" }),
    init() { ["val", "unit"].forEach(id => G(id).addEventListener("input", render)); render(); }
  });
})();
