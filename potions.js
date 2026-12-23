// Desktop/Projects/nether-calc/potions.js
// Tab: brewing chart (Java). Ids: p_fx p_mod p_form p_batches p_out.
(function () {
  const G = id => $("p_" + id);
  const FSE = "Fermented Spider Eye";
  // id, name, ingredient (from Awkward), parent (corrupt via FSE), brewed from water, durations in seconds [normal, extended, II] (null = n/a, 0 = instant), mods allowed
  const FX = [
    { id: "nv", n: "Night Vision", ing: "Golden Carrot", d: [180, 480, null], m: "e" },
    { id: "inv", n: "Invisibility", from: "nv", d: [180, 480, null], m: "e" },
    { id: "leap", n: "Leaping", ing: "Rabbit's Foot", d: [180, 480, 90], m: "e2" },
    { id: "fire", n: "Fire Resistance", ing: "Magma Cream", d: [180, 480, null], m: "e" },
    { id: "swift", n: "Swiftness", ing: "Sugar", d: [180, 480, 90], m: "e2" },
    { id: "slow", n: "Slowness", from: "swift", d: [90, 240, 20], m: "e2", l2: "IV" },
    { id: "turtle", n: "Turtle Master", ing: "Turtle Shell", d: [20, 40, 20], m: "e2" },
    { id: "water", n: "Water Breathing", ing: "Pufferfish", d: [180, 480, null], m: "e" },
    { id: "heal", n: "Healing", ing: "Glistering Melon Slice", d: [0, null, 0], m: "2" },
    { id: "harm", n: "Harming", from: "heal", d: [0, null, 0], m: "2" },
    { id: "poison", n: "Poison", ing: "Spider Eye", d: [45, 90, 21], m: "e2" },
    { id: "regen", n: "Regeneration", ing: "Ghast Tear", d: [45, 90, 22], m: "e2" },
    { id: "str", n: "Strength", ing: "Blaze Powder", d: [180, 480, 90], m: "e2" },
    { id: "weak", n: "Weakness", water: true, d: [90, 240, null], m: "e" },
    { id: "fall", n: "Slow Falling", ing: "Phantom Membrane", d: [90, 240, null], m: "e" },
    { id: "wind", n: "Wind Charged", ing: "Breeze Rod", d: [180, null, null], m: "" },
    { id: "weave", n: "Weaving", ing: "Cobweb", d: [180, null, null], m: "" },
    { id: "ooze", n: "Oozing", ing: "Slime Block", d: [180, null, null], m: "" },
    { id: "inf", n: "Infested", ing: "Stone", d: [180, null, null], m: "" }
  ];
  const byId = id => FX.find(f => f.id === id);
  FX.forEach(f => { const o = document.createElement("option"); o.value = f.id; o.textContent = f.n; G("fx").appendChild(o); });

  function path(f) { // brewing steps to reach the plain (normal, drinkable) potion
    if (f.water) return [{ a: "Water Bottle", b: FSE, r: f.n }];
    if (f.from) { const p = byId(f.from); return path(p).concat([{ a: p.n, b: FSE, r: f.n }]); }
    return [{ a: "Water Bottle", b: "Nether Wart", r: "Awkward Potion" }, { a: "Awkward Potion", b: f.ing, r: f.n }];
  }
  const fmt = s => s === 0 ? "Instant" : s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : `0:${String(Math.round(s)).padStart(2, "0")}`;

  function render() {
    const f = byId(G("fx").value) || FX[0];
    const sg = document.querySelector('.seg[data-in="p_mod"]');
    sg.querySelectorAll("button").forEach(b => { b.disabled = b.dataset.v !== "n" && !f.m.includes(b.dataset.v); });
    if (G("mod").value !== "n" && !f.m.includes(G("mod").value)) { G("mod").value = "n"; G("mod").dispatchEvent(new Event("input", { bubbles: true })); }
    const mod = G("mod").value, form = G("form").value, batches = Math.max(1, Math.round(num(G("batches").value) || 1));

    let steps = path(f), name = f.n;
    if (mod === "e") { steps.push({ a: name, b: "Redstone Dust", r: name + " (Extended)" }); name += " (Extended)"; }
    if (mod === "2") { steps.push({ a: name, b: "Glowstone Dust", r: name + (f.l2 ? " " + f.l2 : " II") }); name += f.l2 ? " " + f.l2 : " II"; }
    if (form !== "d") { steps.push({ a: name, b: "Gunpowder", r: "Splash " + name }); name = "Splash " + name; }
    if (form === "l") { steps.push({ a: name, b: "Dragon's Breath", r: "Lingering " + name.replace("Splash ", "") }); name = "Lingering " + name.replace("Splash ", ""); }

    const need = { "Water Bottle": 3 * batches, "Blaze Powder (fuel)": null };
    steps.forEach(s => { need[s.b] = (need[s.b] || 0) + batches; });
    delete need["Blaze Powder (fuel)"];
    let h = `<b>${name}</b>`;
    const di = mod === "e" ? 1 : mod === "2" ? 2 : 0, dur = f.d[di];
    if (dur !== null && dur !== undefined) {
      if (dur === 0) h += ` <span class="dim">instant</span>`;
      else { const k = form === "s" ? 0.75 : form === "l" ? 0.25 : 1; h += ` <span class="dim">lasts ${fmt(dur * k)}${form === "l" ? " (cloud)" : ""}</span>`; }
    }
    steps.forEach((s, i) => { h += `<div class="step">${i + 1}. ${s.a} + ${s.b} &rarr; <b>${s.r}</b></div>`; });
    h += `<div class="dim" style="margin-top:3px">SHOPPING LIST (${batches} batch${batches > 1 ? "es" : ""} = ${3 * batches} potions)</div>`;
    h += Object.entries(need).map(([k, v]) => `<div>${k}: <b>${v}</b></div>`).join("");
    h += `<div class="dim" style="margin-top:3px">Plus Blaze Powder fuel: 1 powers 20 brews. Water Breathing, Fire Res, Night Vision, Leaping and Swiftness all start from Awkward.</div>`;
    G("out").innerHTML = h;
  }

  TOOLS.push({
    id: "potion", name: "POTIONS",
    icon: g => spr(g, ["...cc...", "...cc...", "..cccc..", ".cppppc.", ".cppppc.", ".cppppc.", ".cppppc.", "..cccc.."], { c: "#cfe6ee", p: "#d63fa0" }),
    init() { ["fx", "mod", "form", "batches"].forEach(id => G(id).addEventListener("input", render)); render(); }
  });
})();
