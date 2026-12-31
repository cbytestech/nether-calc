// Desktop/Projects/nether-calc/materials.js
// Tab: material calculator. Ids: m_shape m_l m_w m_h m_count m_block m_extra m_out.
(function () {
  const G = id => $("m_" + id);
  // raw: [qty needed per finished block, item name]. Survival recipes, Java.
  const BLOCKS = [
    ["Cobblestone", [[1, "Cobblestone"]]],
    ["Stone (smelted)", [[1, "Cobblestone"]], "smelt 1 cobble each"],
    ["Stone Bricks", [[1, "Cobblestone"]], "smelt to stone, craft 4 for 4"],
    ["Planks (any wood)", [[0.25, "Logs"]], "1 log makes 4 planks"],
    ["Logs", [[1, "Logs"]]],
    ["Glass", [[1, "Sand"]], "smelt"],
    ["Bricks", [[4, "Clay Balls"]], "smelt 4 balls into 4 bricks, craft 1 block"],
    ["Sandstone", [[4, "Sand"]]],
    ["Quartz Block", [[4, "Nether Quartz"]]],
    ["Concrete", [[0.5, "Sand"], [0.5, "Gravel"], [0.125, "Dye"]], "make powder, add water"],
    ["Terracotta", [[4, "Clay Balls"]], "clay block smelted"],
    ["Wool", [[4, "String"]]],
    ["Deepslate Bricks", [[1, "Cobbled Deepslate"]], "smelt, polish, brick"],
    ["Dirt / any block you have", [[1, "Blocks"]]]
  ];
  BLOCKS.forEach((b, i) => { const o = document.createElement("option"); o.value = i; o.textContent = b[0]; G("block").appendChild(o); });

  function total() {
    const L = Math.max(1, num(G("l").value) || 1), W = Math.max(1, num(G("w").value) || 1), H = Math.max(1, num(G("h").value) || 1);
    switch (G("shape").value) {
      case "solid": return L * W * H;
      case "hollow": return (L < 3 || W < 3 || H < 3) ? L * W * H : L * W * H - (L - 2) * (W - 2) * (H - 2);
      case "walls": return (L < 2 || W < 2) ? L * W * H : (2 * L + 2 * W - 4) * H;
      case "flat": return L * W;
      default: return Math.max(0, num(G("count").value) || 0);
    }
  }
  function render() {
    const isCount = G("shape").value === "count";
    G("dims").style.display = isCount ? "none" : "flex"; G("cnt").style.display = isCount ? "flex" : "none";
    const flat = G("shape").value === "flat"; G("h").disabled = flat;
    const base = Math.round(total()), extra = Math.max(0, num(G("extra").value) || 0);
    const n = Math.ceil(base * (1 + extra / 100));
    const b = BLOCKS[+G("block").value || 0];
    const out = [`Blocks: <b>${n}</b>` + (extra ? ` <span class="dim">(${base} + ${extra}%)</span>` : "")];
    out.push(`Stacks: <b>${stacks(n)}</b>`);
    out.push(`Shulker boxes: <b>${(n / 1728).toFixed(2)}</b>`);
    out.push(`Double chests: <b>${(n / 3456).toFixed(2)}</b>`);
    out.push(`<div class="dim" style="margin-top:3px">RAW MATERIALS${b[2] ? " (" + b[2] + ")" : ""}</div>`);
    b[1].forEach(([q, name]) => { const r = Math.ceil(n * q - 1e-9); out.push(`<div class="step">${name}: <b>${r}</b> <span class="dim">(${stacks(r)})</span></div>`); });
    G("out").innerHTML = out.map(l => l.startsWith("<div") ? l : `<div>${l}</div>`).join("");
  }

  TOOLS.push({
    id: "mats", name: "MATERIALS",
    icon: g => spr(g, ["rrRrrrRr", "RRRRRRRR", "rrrRrrrR", "RRRRRRRR", "rRrrrRrr", "RRRRRRRR", "rrrRrrrR", "RRRRRRRR"], { r: "#a8452f", R: "#d8cfc0" }),
    init() { ["shape", "l", "w", "h", "count", "block", "extra"].forEach(id => G(id).addEventListener("input", render)); render(); }
  });
})();
