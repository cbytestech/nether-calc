// desktop/main.js : Electron wrapper for the Minecraft Toolkit (Windows installer build)
const { app, BrowserWindow, Menu, ipcMain } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");

if (!app.requestSingleInstanceLock()) app.quit();           // one window only

let win;
function createWindow() {
  Menu.setApplicationMenu(null);                             // no menu bar, like the Chromium app window
  win = new BrowserWindow({
    width: 380, height: 700, minWidth: 340, minHeight: 520,
    title: "Minecraft Toolkit",
    icon: path.join(__dirname, "..", "icon.png"),
    backgroundColor: "#1a1410",
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, "preload.js") },
  });
  win.loadFile(path.join(__dirname, "..", "index.html"));
  win.webContents.on("before-input-event", (e, input) => {   // F11 toggles fullscreen (the app also has FS button and F key)
    if (input.type === "keyDown" && input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
}

// ---------- updates: checks GitHub Releases (public repo), banner in the page does the rest ----------
const send = (s) => { if (win && !win.isDestroyed()) win.webContents.send("upd:status", s); };
autoUpdater.autoDownload = false;
autoUpdater.on("update-available", (i) => send({ state: "available", version: i.version }));
autoUpdater.on("download-progress", (p) => send({ state: "progress", percent: Math.round(p.percent) }));
autoUpdater.on("update-downloaded", () => send({ state: "ready" }));
autoUpdater.on("error", () => send({ state: "error" }));
const checkNow = () => { if (FAKE) return send({ state: "available", version: "9.9.9 (demo)" }); if (app.isPackaged) autoUpdater.checkForUpdates().catch(() => {}); };
ipcMain.on("upd:check", checkNow);
const FAKE = process.env.MCT_FAKE_UPDATE;   // demo: MCT_FAKE_UPDATE=1 npm start  (shows the banner flow without a real release)
ipcMain.on("upd:download", () => {
  if (!FAKE) return autoUpdater.downloadUpdate().catch(() => send({ state: "error" }));
  let p = 0; const t = setInterval(() => { p += 10; send({ state: "progress", percent: p }); if (p >= 100) { clearInterval(t); send({ state: "ready" }); } }, 300);
});
ipcMain.on("upd:install", () => { if (FAKE) return send({ state: "error" }); autoUpdater.quitAndInstall(); });

app.whenReady().then(() => {
  createWindow();
  win.webContents.once("did-finish-load", () => setTimeout(checkNow, 3000));
  setInterval(checkNow, 6 * 60 * 60 * 1000);
});
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on("window-all-closed", () => app.quit());
