// Desktop/Projects/nether-calc/enchant.js
// Tab: anvil planner (Java rules). Books saved in ST.x.books = [{e: enchantIndex, l: level}]. Ids: e_sel e_lvl e_add e_clear e_pw e_books e_out.
(function () {
  const G = id => $("e_" + id);
  // [name, max level, book multiplier]
  const EN = [
    ["Protection", 4, 1], ["Fire Protection", 4, 1], ["Feather Falling", 4, 1], ["Blast Protection", 4, 2], ["Projectile Protection", 4, 1],
    ["Thorns", 3, 4], ["Respiration", 3, 2], ["Depth Strider", 3, 2], ["Aqua Affinity", 1, 2], ["Frost Walker", 2, 2], ["Soul Speed", 3, 4], ["Swift Sneak", 3, 4],
    ["Sharpness", 5, 1], ["Smite", 5, 1], ["Bane of Arthropods", 5, 1], ["Knockback", 2, 1], ["Fire Aspect", 2, 2], ["Looting", 3, 2], ["Sweeping Edge", 3, 2],
    ["Efficiency", 5, 1], ["Silk Touch", 1, 4], ["Fortune", 3, 2], ["Unbreaking", 3, 1], ["Mending", 1, 2],
    ["Power", 5, 1], ["Punch", 2, 2], ["Flame", 1, 2], ["Infinity", 1, 4],
    ["Luck of the Sea", 3, 2], ["Lure", 3, 2],
    ["Loyalty", 3, 1], ["Riptide", 3, 2], ["Channeling", 1, 4], ["Impaling", 5, 2],
    ["Multishot", 1, 2], ["Piercing", 4, 1], ["Quick Charge", 3, 1],
    ["Density", 5, 1], ["Breach", 4, 2], ["Wind Burst", 3, 2],
    ["Curse of Vanishing", 1, 4], ["Curse of Binding", 1, 4]
  ];
  // Which items each enchant can go on (Java 1.21). Used by the ITEM filter.
  const ITEMS = ["Sword", "Axe", "Pickaxe", "Shovel", "Hoe", "Bow", "Crossbow", "Trident", "Mace", "Fishing Rod", "Helmet", "Chestplate", "Leggings", "Boots", "Elytra", "Shield"];
  const ARMOR = ["Helmet", "Chestplate", "Leggings", "Boots"], TOOLS4 = ["Pickaxe", "Axe", "Shovel", "Hoe"];
  const APP = {
    "Protection": ARMOR, "Fire Protection": ARMOR, "Blast Protection": ARMOR, "Projectile Protection": ARMOR, "Thorns": ARMOR,
    "Feather Falling": ["Boots"], "Respiration": ["Helmet"], "Aqua Affinity": ["Helmet"], "Depth Strider": ["Boots"], "Frost Walker": ["Boots"], "Soul Speed": ["Boots"], "Swift Sneak": ["Leggings"],
    "Sharpness": ["Sword", "Axe"], "Smite": ["Sword", "Axe", "Mace"], "Bane of Arthropods": ["Sword", "Axe", "Mace"],
    "Knockback": ["Sword"], "Fire Aspect": ["Sword", "Mace"], "Looting": ["Sword"], "Sweeping Edge": ["Sword"],
    "Efficiency": TOOLS4, "Silk Touch": TOOLS4, "Fortune": TOOLS4,
    "Power": ["Bow"], "Punch": ["Bow"], "Flame": ["Bow"], "Infinity": ["Bow"],
    "Luck of the Sea": ["Fishing Rod"], "Lure": ["Fishing Rod"],
    "Loyalty": ["Trident"], "Riptide": ["Trident"], "Channeling": ["Trident"], "Impaling": ["Trident"],
    "Multishot": ["Crossbow"], "Piercing": ["Crossbow"], "Quick Charge": ["Crossbow"],
    "Density": ["Mace"], "Breach": ["Mace"], "Wind Burst": ["Mace"],
    "Curse of Binding": ARMOR.concat(["Elytra"])
    // Unbreaking, Mending, Curse of Vanishing: every item above (no entry = allowed on all)
  };
  // Enchants that cannot share an item (Java 1.21). Each group is mutually exclusive.
  const CONFLICT = [
    ["Sharpness", "Smite", "Bane of Arthropods", "Density", "Breach"],
    ["Protection", "Fire Protection", "Blast Protection", "Projectile Protection"],
    ["Infinity", "Mending"], ["Fortune", "Silk Touch"], ["Depth Strider", "Frost Walker"],
    ["Multishot", "Piercing"], ["Riptide", "Loyalty"], ["Riptide", "Channeling"]
  ];
  const clash = (a, b) => a !== b && CONFLICT.some(g => g.includes(a) && g.includes(b));
  const ROM = ["", "I", "II", "III", "IV", "V"];
  const itemSel = G("item");
  [["", "All items"]].concat(ITEMS.map(n => [n, n])).forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; itemSel.appendChild(o); });
  function fillEnchants() { // list only enchants allowed on the chosen item
    const it = itemSel.value, sel = G("sel"), prev = sel.value; sel.innerHTML = "";
    EN.forEach((e, i) => {
      if (it && APP[e[0]] && !APP[e[0]].includes(it)) return;
      if (it === "Shield" && !["Unbreaking", "Mending", "Curse of Vanishing"].includes(e[0])) return;
      if (it === "Elytra" && !["Unbreaking", "Mending", "Curse of Vanishing", "Curse of Binding"].includes(e[0])) return;
      const o = document.createElement("option"); o.value = i; o.textContent = e[0]; sel.appendChild(o);
    });
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  }
  fillEnchants();
  const itemName = () => itemSel.value || "Item";
  const books = () => (ST.x.books = ST.x.books || []);
  const bname = b => `${EN[b.e][0]} ${ROM[b.l]}`;

  function fillLevels(keep) {
    const max = EN[+G("sel").value || 0][1], l = G("lvl"); l.innerHTML = "";
    for (let i = 1; i <= max; i++) { const o = document.createElement("option"); o.value = i; o.textContent = ROM[i]; l.appendChild(o); }
    l.value = Math.min(max, keep || max);
  }

  // Anvil rule: step cost = book's enchant value + (2^uses - 1) of both sides; result uses = max+1; a step costing 40+ is refused.
  const pen = p => 2 ** p - 1;
  function solve(pw0, bks, booksFirst) {
    const nm = itemName();
    const start = [{ base: true, val: 0, pw: pw0, lbl: nm }].concat(bks.map(b => ({ base: false, val: b.l * EN[b.e][2], pw: 0, lbl: bname(b) })));
    const memo = new Map(), key = a => a.map(i => (i.base ? "B" : "b") + i.val + "/" + i.pw).sort().join(",");
    const merge = (a, b) => ({ base: a.base, val: a.val + b.val, pw: Math.max(a.pw, b.pw) + 1, lbl: a.base ? nm : "[" + a.lbl + " + " + b.lbl + "]" });
    function best(a) {
      if (a.length === 1) return 0;
      const k = key(a); if (memo.has(k)) return memo.get(k);
      let m = Infinity;
      for (let i = 0; i < a.length; i++) for (let j = 0; j < a.length; j++) {
        if (i === j || a[j].base || (booksFirst && a[i].base && a.length > 2)) continue;
        const c = a[j].val + pen(a[i].pw) + pen(a[j].pw); if (c >= 40) continue;
        const rest = a.filter((_, n) => n !== i && n !== j); rest.push(merge(a[i], a[j]));
        m = Math.min(m, c + best(rest));
      }
      memo.set(k, m); return m;
    }
    const total = best(start); if (!isFinite(total)) return null;
    const steps = []; let cur = start;
    while (cur.length > 1) {
      const want = best(cur); let done = false;
      for (let i = 0; i < cur.length && !done; i++) for (let j = 0; j < cur.length && !done; j++) {
        if (i === j || cur[j].base || (booksFirst && cur[i].base && cur.length > 2)) continue;
        const c = cur[j].val + pen(cur[i].pw) + pen(cur[j].pw); if (c >= 40) continue;
        const rest = cur.filter((_, n) => n !== i && n !== j), m = merge(cur[i], cur[j]); rest.push(m);
        if (c + best(rest) === want) { steps.push({ a: cur[i].lbl, b: cur[j].lbl, c }); cur = rest; done = true; }
      }
      if (!done) break;
    }
    return { total, steps };
  }
  function naive(pw0, bks) { // book by book onto the item, in the order listed
    let pw = pw0, total = 0;
    for (const b of bks) { const c = b.l * EN[b.e][2] + pen(pw) + 0; if (c >= 40) return null; total += c; pw++; }
    return total;
  }

  function render() {
    const bs = books(), box = G("books"); box.innerHTML = "";
    if (!bs.length) box.innerHTML = `<div class="empty">Add the enchanted books you want on your item.</div>`;
    bs.forEach((b, i) => {
      const r = document.createElement("div"); r.className = "spot";
      r.innerHTML = `<span class="n"></span><span class="c">value ${b.l * EN[b.e][2]}</span><span class="x" title="Remove">x</span>`;
      r.querySelector(".n").textContent = bname(b);
      r.querySelector(".x").onclick = () => { bs.splice(i, 1); save(); render(); };
      box.appendChild(r);
    });
    G("pw").previousElementSibling.textContent = `${itemName().toUpperCase()}'S PRIOR ANVIL USES`;
    const out = G("out");
    if (!bs.length) { out.innerHTML = `<span class="dim">Pick enchants, set how many times the item has been through an anvil, and I'll find the cheapest order.</span>`; return; }
    const pw0 = +G("pw").value || 0, r = solve(pw0, bs), nv = naive(pw0, bs);
    if (!r) { out.innerHTML = `<div class="bad">Too Expensive in any order.</div><span class="dim">Drop an enchant, use a fresh item, or put fewer enchants through one item.</span>`; return; }
    const plan = (title, res, extra) => {
      const mx = Math.max(...res.steps.map(x => x.c));
      let t = `<div style="margin-top:4px"><b>${title}</b></div><div class="dim">${res.total} levels total. Most you pay at once: ${mx}.${extra || ""}</div>`;
      res.steps.forEach((x, i) => { t += `<div class="step">${i + 1}. ${x.a} + ${x.b} <b>= ${x.c}</b></div>`; });
      return t;
    };
    let h = plan("CHEAPEST ORDER", r);
    if (bs.length > 1) {
      const bf = solve(pw0, bs, true), t = `COMBINE BOOKS FIRST, THEN ADD TO ${itemName().toUpperCase()}`;
      if (!bf) h += `<div style="margin-top:4px"><b>${t}</b></div><div class="bad">Too Expensive this way.</div>`;
      else h += plan(t, bf, bf.total === r.total ? " Same as the cheapest order." : ` ${bf.total - r.total} more than the cheapest order.`);
    }
    h += nv === null ? `<div class="dim" style="margin-top:4px">Adding in the order listed would hit Too Expensive.</div>` : nv > r.total ? `<div class="dim" style="margin-top:4px">Adding in the order listed costs ${nv} (cheapest saves ${nv - r.total}).</div>` : "";
    h += `<div class="dim" style="margin-top:3px">Java rules. Conflicting enchants (Sharpness + Smite, Infinity + Mending) are blocked.</div>`;
    out.innerHTML = h;
  }

  TOOLS.push({
    id: "ench", name: "ENCHANTING",
    icon: g => spr(g, ["########", "#hh#####", ".######.", "..####..", "..####..", ".######.", "########", "########"], { "#": "#5a5a66", h: "#a8a8b8" }),
    init() {
      fillLevels(+ST.f.e_lvl);
      itemSel.addEventListener("input", () => { fillEnchants(); fillLevels(); render(); });
      G("sel").addEventListener("input", () => { fillLevels(); });   // new enchant: default to its top level
      G("lvl").addEventListener("input", () => { ST.f.e_lvl = G("lvl").value; save(); });
      G("add").onclick = () => {
        if (books().length >= 8) return toast("Max 8 books");
        const e = +G("sel").value, bad = books().find(b => clash(EN[b.e][0], EN[e][0]));
        if (bad) return toast(`${EN[e][0]} conflicts with ${EN[bad.e][0]}`);
        if (books().some(b => b.e === e)) return toast(`${EN[e][0]} is already added`);
        books().push({ e, l: +G("lvl").value }); save(); render();
      };
      G("clear").onclick = () => { ST.x.books = []; save(); render(); };
      G("pw").addEventListener("input", render);
      render();
    }
  });
})();
