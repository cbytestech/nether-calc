// desktop/preload.js : safe bridge between the page and the updater in main.js
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("updater", {
  onStatus: (fn) => ipcRenderer.on("upd:status", (_e, s) => fn(s)),
  check: () => ipcRenderer.send("upd:check"),
  download: () => ipcRenderer.send("upd:download"),
  install: () => ipcRenderer.send("upd:install"),
});
