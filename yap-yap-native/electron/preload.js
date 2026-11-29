// Oyun sayfasına sadece bu dört işlevi açar; başka hiçbir şeye erişim vermez.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("yapyapNative", {
  readSave: () => ipcRenderer.sendSync("save:read"),
  writeSave: (text) => ipcRenderer.send("save:write", text),
  unlockAchievement: (id) => ipcRenderer.send("achv", id),
  quit: () => ipcRenderer.send("quit"),
});
