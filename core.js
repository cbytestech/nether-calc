// Desktop/Projects/nether-calc/core.js
// Shared helpers, autosaved state, tabs, background art, fullscreen scaling.
const $ = id => document.getElementById(id);
const clamp = v => Math.max(0, Math.min(255, v | 0));
function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function noiseTile(g, w, h, base, seed, spread) {
  const r = rng(seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = (r() - 0.5) * spread;
    g.fillStyle = `rgb(${clamp(base[0] + d)},${clamp(base[1] + d * 0.5)},${clamp(base[2] + d * 0.4)})`;
    g.fillRect(x, y, 1, 1);
  }
}
// draw an 8x8 sprite from strings; '.' is transparent
function spr(g, rows, pal) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
}
const num = v => { const n = parseFloat(String(v).replace(/,/g, "")); return isNaN(n) ? null : n; };
const stacks = n => n < 64 ? String(n) : `${Math.floor(n / 64)} stacks` + (n % 64 ? ` + ${n % 64}` : "");

// ---------- state: every input with data-s is autosaved by element id ----------
const STORE = "mct.v1";
let ST = {};
try { ST = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { ST = {}; }
ST.f = ST.f || {};   // form fields  { elementId: value }
ST.x = ST.x || {};   // structured data (waypoints, enchant books)
function save() { try { localStorage.setItem(STORE, JSON.stringify(ST)); } catch {} }

let tt;
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 1400); }
function copyTxt(t, msg) { navigator.clipboard.writeText(t).then(() => toast(msg), () => toast("Clipboard blocked")); }

const TOOLS = []; // each tool: {id, name, icon(g), init(), onShow()}

function bindAll() {
  document.querySelectorAll("[data-s]").forEach(el => {
    if (el.id in ST.f) { if (el.type === "checkbox") el.checked = !!ST.f[el.id]; else el.value = ST.f[el.id]; }
    const w = () => { ST.f[el.id] = el.type === "checkbox" ? el.checked : el.value; save(); };
    el.addEventListener("input", w); el.addEventListener("change", w);
  });
}
function segs() {
  document.querySelectorAll(".seg").forEach(sg => {
    const inp = $(sg.dataset.in), btns = sg.querySelectorAll("button");
    const sync = () => btns.forEach(b => b.classList.toggle("on", b.dataset.v === inp.value));
    btns.forEach(b => b.addEventListener("click", () => {
      if (b.disabled) return; inp.value = b.dataset.v; sync();
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }));
    inp.addEventListener("input", sync); sg.sync = sync; sync();
  });
}

function buildTabs() {
  TOOLS.forEach(t => {
    const b = document.createElement("button");
    b.className = "tabbtn"; b.title = t.name;
    const c = document.createElement("canvas"); c.width = c.height = 8;
    t.icon(c.getContext("2d")); b.appendChild(c);
    b.onclick = () => show(t.id);
    $("tabs").appendChild(b); t.btn = b;
  });
}
function show(id) {
  ST.tab = id; save();
  TOOLS.forEach(t => {
    const on = t.id === id;
    $("t-" + t.id).classList.toggle("on", on); t.btn.classList.toggle("on", on);
    if (on) { $("title").textContent = t.name; if (t.onShow) t.onShow(); }
  });
}
const BUILD = "2026-12-23 d (typing-freeze fix)";
function boot() {
  $("build").textContent = "build " + BUILD;
  buildTabs(); bindAll(); segs();
  TOOLS.forEach(t => t.init && t.init());
  const h = (location.hash.match(/tab=(\w+)/) || [])[1];
  show(h && TOOLS.some(t => t.id === h) ? h : (TOOLS.some(t => t.id === ST.tab) ? ST.tab : TOOLS[0].id));
  fit();
}

// ---------- fullscreen + auto-scale (design size ~380x700, grows to fill big screens) ----------
function fit() {
  const z = Math.max(1, Math.min(innerHeight / 700, 2.6));
  const app = $("app");
  app.style.zoom = z;
  app.style.height = (innerHeight / z) + "px";
  app.style.width = Math.min(innerWidth / z, innerWidth / z > 620 ? 600 : 9999) + "px";
}
addEventListener("resize", fit);
function toggleFS() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast("Try F11"));
}
$("fs").onclick = toggleFS;
addEventListener("keydown", e => {
  if (e.key === "f" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) toggleFS();
});

// ---------- background: netherrack ----------
(function () {
  const c = $("bg"), W = 48, H = 64; c.width = W; c.height = H;
  const g = c.getContext("2d");
  noiseTile(g, W, H, [112, 38, 38], 7, 46);
  const r = rng(99);
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(40,8,8,.5)"; g.fillRect((r() * W) | 0, (r() * H) | 0, 2, 1); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,200,80,.6)"; g.fillRect((r() * W) | 0, (r() * H) | 0, 1, 1); }
  const v = g.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, H * 0.8);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.65)");
  g.fillStyle = v; g.fillRect(0, 0, W, H);
})();

// header portals
function drawPortal(g) {
  const o = "#1b0f2e", o2 = "#2d1b4d", p = "#9b30ff", p2 = "#c77dff";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const edge = x === 0 || x === 7 || y === 0 || y === 7;
    g.fillStyle = edge ? ((x + y) % 2 ? o : o2) : ((x * 3 + y * 2) % 3 ? p : p2);
    g.fillRect(x, y, 1, 1);
  }
}
drawPortal($("ico-portal").getContext("2d")); drawPortal($("ico-portal2").getContext("2d"));

// small inline icons used in panel headings
function inlineIcon(id, fn) {
  const c = document.createElement("canvas"); c.width = c.height = 8;
  c.style.cssText = "width:16px;height:16px;display:block";
  fn(c.getContext("2d")); $(id).appendChild(c);
}
function drawChest(g) { spr(g, ["........", ".bbbbbb.", "bbbbbbbb", "bDDllDDb", "bbbllbbb", "bbbbbbbb", "bbbbbbbb", "DDDDDDDD"], { b: "#8b5a2b", D: "#5e3a18", l: "#d8d8d8" }); }
inlineIcon("ico-grass", g => { const r = rng(3); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = y < 3 ? `rgb(${60 + (r() * 25) | 0},${150 + (r() * 30) | 0},50)` : `rgb(${120 + (r() * 20) | 0},${82 + (r() * 14) | 0},${52 + (r() * 10) | 0})`; g.fillRect(x, y, 1, 1); } });
inlineIcon("ico-rack", g => noiseTile(g, 8, 8, [125, 45, 45], 11, 50));
inlineIcon("ico-chest", drawChest);

// lava strip
(function () {
  const c = $("lava"), W = 80, H = 4; c.width = W; c.height = H;
  const g = c.getContext("2d"), cols = ["#c8300a", "#e8570c", "#ff8a14", "#ffc13a", "#ffe27a"]; let t = 0;
  (function frame() {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = Math.sin(x * 0.45 + t * 1.3) + Math.sin(y * 1.7 - t * 1.7 + x * 0.2) + Math.sin((x + y) * 0.3 + t * 0.9);
      g.fillStyle = cols[Math.max(0, Math.min(4, ((n + 3) / 6 * 5) | 0))]; g.fillRect(x, y, 1, 1);
    }
    t += 0.05; requestAnimationFrame(frame);
  })();
})();
