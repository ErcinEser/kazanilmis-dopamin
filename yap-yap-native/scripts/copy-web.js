// Oyunun web dosyalarını (../yap-yap) paketlerin kullandığı www klasörüne kopyalar.
// Testler kopyalanmaz. Kaynak dosyalara dokunulmaz.
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join(__dirname, "..", "..", "yap-yap");
const OUT = path.join(__dirname, "..", "www");
const SKIP = new Set(["tests"]);

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    if (SKIP.has(name)) continue;
    const a = path.join(from, name), b = path.join(to, name);
    if (fs.statSync(a).isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

copyDir(SRC, OUT);
fs.mkdirSync(path.join(__dirname, "..", "build"), { recursive: true });
fs.copyFileSync(path.join(SRC, "icons", "icon-512.png"), path.join(__dirname, "..", "build", "icon.png"));
console.log("Web dosyaları kopyalandı:", OUT);
