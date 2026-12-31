// desktop/main.js : Electron wrapper for the Minecraft Toolkit (Windows installer build)
const { app, BrowserWindow, Menu } = require("electron");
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
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "..", "index.html"));
  win.webContents.on("before-input-event", (e, input) => {   // F11 toggles fullscreen (the app also has FS button and F key)
    if (input.type === "keyDown" && input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
}

app.whenReady().then(createWindow);
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on("window-all-closed", () => app.quit());
