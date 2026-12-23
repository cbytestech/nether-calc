// Desktop/Projects/nether-calc/waypoints.js
// Tab: waypoint book. Data: ST.x.wp = { world: "Name", worlds: { Name: [ {n,d,x,y,z} ] } }  (d = "O" overworld | "N" nether)
// Ids: w_world w_delworld w_newname w_addworld w_ydim w_yx w_yz w_sort w_list w_n w_d w_x w_y w_z w_addspot w_copy w_dl
const WP = (function () {
  const G = id => $("w_" + id);
  function data() {
    if (!ST.x.wp) {
      ST.x.wp = { world: "Main", worlds: { Main: [] } };
      try { // import spots saved by the first version of the Nether calc
        const old = JSON.parse(localStorage.getItem("nethercalc.spots") || "[]");
        old.forEach(s => ST.x.wp.worlds.Main.push({ n: s.name, d: "O", x: s.ox, y: s.oy, z: s.oz }));
      } catch {}
    }
    const w = ST.x.wp; if (!w.worlds[w.world]) w.world = Object.keys(w.worlds)[0] || "Main"; if (!w.worlds[w.world]) w.worlds[w.world] = [];
    return w;
  }
  const spots = () => data().worlds[data().world];
  const toO = (d, v) => d === "N" ? v * 8 : v; // overworld-equivalent coordinate

  function add(s) { spots().unshift(s); save(); render(); }

  function arm(btn, label, fn) { // two-click confirm
    if (btn.dataset.armed) { clearTimeout(+btn.dataset.armed); delete btn.dataset.armed; btn.textContent = label; fn(); return; }
    btn.textContent = "Sure?"; btn.dataset.armed = setTimeout(() => { delete btn.dataset.armed; btn.textContent = label; }, 2000);
  }
  function textList() {
    return `${data().world}\n` + spots().map(s => `[${s.d === "N" ? "Nether" : "Over"}] ${s.n}: ${s.x}, ${s.y}, ${s.z}`).join("\n");
  }

  function render() {
    const w = data(), sel = G("world");
    sel.innerHTML = ""; Object.keys(w.worlds).forEach(n => { const o = document.createElement("option"); o.textContent = n; o.value = n; sel.appendChild(o); });
    sel.value = w.world;
    const yx = num(G("yx").value), yz = num(G("yz").value), hasYou = yx !== null && yz !== null;
    const ydim = G("ydim").value, list = spots().map((s, i) => {
      const dist = hasYou ? Math.round(Math.hypot(toO(s.d, s.x) - toO(ydim, yx), toO(s.d, s.z) - toO(ydim, yz))) : null;
      return { s, i, dist };
    });
    if (G("sort").checked && hasYou) list.sort((a, b) => a.dist - b.dist);
    const el = G("list"); el.innerHTML = "";
    if (!list.length) el.innerHTML = `<div class="empty">No spots yet. Add one below or Save from the Nether tab.</div>`;
    list.forEach(({ s, i, dist }) => {
      const r = document.createElement("div"); r.className = "spot"; r.title = "Click to copy /tp";
      r.innerHTML = `<span class="badge ${s.d}">${s.d === "N" ? "NET" : "OVR"}</span><span class="n"></span><span class="c">${s.x}, ${s.y}, ${s.z}</span>` +
        (dist !== null ? `<span class="dist">${dist}m</span>` : "") + `<span class="x" title="Delete">x</span>`;
      r.querySelector(".n").textContent = s.n;
      r.onclick = e => {
        if (e.target.classList.contains("x")) { arm(e.target, "x", () => { spots().splice(i, 1); save(); render(); }); return; }
        copyTxt(`/tp @s ${s.x} ${s.y} ${s.z}`, "tp command copied");
      };
      el.appendChild(r);
    });
  }

  TOOLS.push({
    id: "wp", name: "WAYPOINTS",
    icon: drawChest,
    init() {
      data(); render();
      G("world").onchange = () => { data().world = G("world").value; save(); render(); };
      G("addworld").onclick = () => {
        const n = G("newname").value.trim(); if (!n) return toast("Name the world");
        if (data().worlds[n]) return toast("Already exists");
        data().worlds[n] = []; data().world = n; G("newname").value = ""; save(); render();
      };
      G("delworld").onclick = () => arm(G("delworld"), "Del", () => {
        const w = data(); delete w.worlds[w.world];
        if (!Object.keys(w.worlds).length) w.worlds.Main = [];
        w.world = Object.keys(w.worlds)[0]; save(); render();
      });
      G("addspot").onclick = () => {
        const x = num(G("x").value), y = num(G("y").value), z = num(G("z").value);
        if (x === null || z === null) return toast("Need X and Z");
        add({ n: G("n").value.trim() || "Spot", d: G("d").value, x, y: y ?? 64, z });
        G("n").value = ""; G("n").dispatchEvent(new Event("input"));
      };
      ["ydim", "yx", "yz", "sort"].forEach(id => G(id).addEventListener("input", render));
      G("sort").addEventListener("change", render);
      G("copy").onclick = () => copyTxt(textList(), "List copied");
      G("dl").onclick = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([textList() + "\n"], { type: "text/plain" }));
        a.download = `${data().world.replace(/[^\w-]+/g, "_")}-waypoints.txt`; a.click();
      };
    },
    onShow() { render(); }
  });
  return { add };
})();
