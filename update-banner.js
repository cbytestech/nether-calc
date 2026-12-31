// update-banner.js : transparent banner at the top when a new version is out (desktop app only; window.updater comes from desktop/preload.js)
(function () {
  if (!window.updater) return;
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;display:none;align-items:center;justify-content:center;gap:10px;padding:6px 10px;background:rgba(20,60,20,.82);border-bottom:2px solid #5fd35f;color:#fff;font-size:18px;backdrop-filter:blur(2px)";
  const msg = document.createElement("span");
  const btn = document.createElement("button");
  btn.style.cssText = "font:inherit;background:#5fd35f;color:#102010;border:0;padding:2px 10px;cursor:pointer";
  const x = document.createElement("span");
  x.textContent = "×"; x.style.cssText = "cursor:pointer;margin-left:6px;opacity:.7";
  x.onclick = () => { bar.style.display = "none"; };
  bar.append(msg, btn, x); document.body.appendChild(bar);
  let act = null; btn.onclick = () => act && act();
  function show(text, label, fn) { msg.textContent = text; btn.textContent = label || ""; btn.style.display = label ? "" : "none"; act = fn; bar.style.display = "flex"; }
  window.updater.onStatus((s) => {
    if (s.state === "available") show("Version " + s.version + " is available.", "Update now", () => { show("Downloading… 0%"); window.updater.download(); });
    else if (s.state === "progress") show("Downloading update… " + s.percent + "%");
    else if (s.state === "ready") show("Update ready.", "Restart & install", () => window.updater.install());
    else if (s.state === "error") bar.style.display = "none";
  });
})();
