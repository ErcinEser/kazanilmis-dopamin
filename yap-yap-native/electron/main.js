// Yap Yap masaüstü (Steam) sürümü.
// Oyunu app:// adresinden açar, ilerlemeyi bir dosyaya yazar (Steam Bulut bunu eşitler)
// ve Steam açıksa başarımları Steam'e iletir. Steam yoksa oyun yine çalışır.

const { app, BrowserWindow, protocol, net, ipcMain, Menu } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");

const WWW = path.join(__dirname, "..", "www");
// --smoke: oyunu açar, "Oyna"ya basar, çalıştığını doğrular ve kapanır (otomatik derlemede kullanılır).
const SMOKE = process.argv.includes("--smoke");
// Otomatik derlemede sandbox kapatma "--no-sandbox" ile komut satırından verilir (iş akışına bakın).
// Kayıt klasörü her zaman ".../Yap Yap" olsun: Steam Bulut ayarı bu adı kullanır.
app.setName("Yap Yap");
app.setPath("userData", path.join(app.getPath("appData"), "Yap Yap"));

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// --- Steam ---
let steam = null;
function steamAppId() {
  if (process.env.SteamAppId) return Number(process.env.SteamAppId);
  const base = app.isPackaged ? path.dirname(process.execPath) : path.join(__dirname, "..");
  try { return Number(fs.readFileSync(path.join(base, "steam_appid.txt"), "utf8").trim()); } catch { return 0; }
}
function initSteam() {
  const id = steamAppId();
  if (!id) return;
  try {
    const steamworks = require("steamworks.js");
    steam = steamworks.init(id);
    steamworks.electronEnableSteamOverlay();
    console.log("Steam bağlandı:", steam.localplayer.getName());
  } catch (e) {
    steam = null;
    console.log("Steam açık değil, başarımlar sadece oyun içinde tutulacak:", e.message);
  }
}

// --- Kayıt dosyası (Steam Bulut: Auto-Cloud bu dosyayı eşitler) ---
const saveFile = () => path.join(app.getPath("userData"), "save.json");

ipcMain.on("save:read", (e) => {
  try { e.returnValue = fs.readFileSync(saveFile(), "utf8"); } catch { e.returnValue = null; }
});
ipcMain.on("save:write", (_e, text) => {
  if (typeof text !== "string" || text.length > 100000) return;
  try {
    const tmp = saveFile() + ".tmp";
    fs.writeFileSync(tmp, text, "utf8");
    fs.renameSync(tmp, saveFile());
  } catch (err) { console.log("Kayıt yazılamadı:", err.message); }
});
ipcMain.on("achv", (_e, id) => {
  if (!steam || typeof id !== "string" || !/^[A-Z0-9_]{1,64}$/.test(id)) return;
  try { if (!steam.achievement.isActivated(id)) steam.achievement.activate(id); } catch (err) { console.log("Başarım:", err.message); }
});
ipcMain.on("quit", () => app.quit());

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 360, minHeight: 600,
    backgroundColor: "#0b0912", title: "Yap Yap", show: false,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  // Steam Deck ve büyük ekranlarda tam ekran; F11 ile aç/kapa.
  win.once("ready-to-show", () => { win.show(); if (process.env.SteamDeck === "1") win.setFullScreen(true); });
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type === "keyDown" && input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  // Oyun dışına bağlantı açılmasın.
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("app://")) e.preventDefault(); });
  if (SMOKE) smokeTest(win);
  win.loadURL("app://game/index.html");
}

function smokeTest(win) {
  const errors = [];
  win.webContents.on("console-message", (e) => { if (e.level === "error") errors.push(e.message); });
  setTimeout(() => { console.log("SMOKE: zaman aşımı"); app.exit(1); }, 30000);
  win.webContents.once("did-finish-load", async () => {
    try {
      const r = await win.webContents.executeJavaScript(`(async () => {
        const wait = (ms) => new Promise((res) => setTimeout(res, ms));
        await wait(1000);
        document.getElementById("play").click();
        await wait(3500);
        return {
          screen: document.body.dataset.screen,
          platform: document.documentElement.dataset.platform,
          native: !!window.yapyapNative,
          balloons: document.querySelectorAll(".balloon").length,
        };
      })()`);
      const ok = r.screen === "play" && r.platform === "steam" && r.native && r.balloons > 0 && !errors.length;
      console.log("SMOKE", ok ? "BAŞARILI" : "BAŞARISIZ", JSON.stringify(r), errors.join(" | "));
      app.exit(ok ? 0 : 1);
    } catch (err) { console.log("SMOKE hata:", err.message); app.exit(1); }
  });
}

app.whenReady().then(() => {
  protocol.handle("app", (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, "") || "index.html";
    const file = path.normalize(path.join(WWW, rel));
    if (!file.startsWith(WWW)) return new Response("Bulunamadı", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(null);
  initSteam();
  createWindow();
});

app.on("window-all-closed", () => app.quit());
