// Bölümler, cümleler ve öneriler (Türkçe + İngilizce).
// Her bölüm belli bir abone sayısında açılır ve kendi kuralını getirir.

export const CHAPTERS = [
  {
    id: "vlog", unlockAt: 0, gain: 1,
    rules: {},
    name: { tr: "Vlog", en: "Vlog" },
    twist: { tr: "Temel kurallar. Laf patlat, iş yap.", en: "The basics. Pop the talk, do the work." },
    laf: {
      tr: ["Yarın başlarım", "Önce bir video daha izleyeyim", "Aslında şöyle düşünüyorum…", "Kamera iyi değil ki", "Konu tam oturmadı", "Kimse izlemez zaten", "Önce logoyu yapayım", "Mükemmel olunca yüklerim", "Bir de şu kanala bakayım", "Pazartesi sıfırdan başlarım", "Algoritma bozuk", "Ses biraz kötü çıktı", "Fikrim çalınır mı acaba", "Bir ekipman daha alayım", "Önce herkese anlatayım", "Moodum yok bugün"],
      en: ["I'll start tomorrow", "Just one more video first", "Actually, here's what I think…", "My camera isn't good enough", "The topic isn't quite there", "Nobody will watch anyway", "Let me make a logo first", "I'll upload when it's perfect", "Let me check this other channel", "Fresh start on Monday", "The algorithm is broken", "The audio sounds a bit off", "What if someone steals my idea", "I need one more piece of gear", "Let me tell everyone first", "Not in the mood today"],
    },
    is: {
      tr: ["10 dakika senaryo yaz", "Kamerayı aç", "İlk cümleyi kaydet", "30 saniyelik kısa çek", "Başlığı yaz", "Kapak fotoğrafı çek", "Videoyu kes, bitir", "Yükle butonuna bas", "Bir yoruma cevap ver", "Yarının konusunu not al", "Girişi baştan çek", "Açıklamayı yaz", "Ses kaydını yap", "Tek sahneyi kurgula"],
      en: ["Write a script for 10 min", "Turn the camera on", "Record the first line", "Shoot a 30-second short", "Write the title", "Take the cover photo", "Cut the video, finish it", "Press upload", "Reply to one comment", "Note tomorrow's topic", "Reshoot the intro", "Write the description", "Record the voiceover", "Edit one scene"],
    },
  },
  {
    id: "gaming", unlockAt: 100, gain: 5,
    rules: { speedMul: 1.2 },
    name: { tr: "Oyun", en: "Gaming" },
    twist: { tr: "Her şey daha hızlı düşer.", en: "Everything falls faster." },
    laf: {
      tr: ["Bir maç daha, sonra çekerim", "Önce yeni oyunu bitireyim", "FPS düşük, kayıt olmaz", "Turnuvayı izleyip başlarım", "Mikrofon cızırtı yapıyor", "Herkes bu oyunu çekmiş zaten", "Önce rank atlayayım", "Yayın programını kurcalayayım"],
      en: ["One more match, then I'll record", "Let me finish the new game first", "Low FPS, can't record", "I'll watch the tournament first", "My mic is crackling", "Everyone has covered this game", "Let me rank up first", "Let me tweak the streaming app"],
    },
    is: {
      tr: ["Oynanışı kaydet", "Komik anı kes", "Kapak için ekran al", "Yorum sesini kaydet", "Klibi 60 saniyeye indir", "Oyun adını başlığa yaz", "Kayıt tuşuna bas", "Boss tepkini çek"],
      en: ["Record the gameplay", "Clip the funny moment", "Grab a thumbnail shot", "Record your commentary", "Cut the clip to 60 seconds", "Put the game in the title", "Hit record", "Film your boss-fight reaction"],
    },
  },
  {
    id: "food", unlockAt: 1000, gain: 25,
    rules: { heavyChance: 0.55 },
    name: { tr: "Yemek", en: "Cooking" },
    twist: { tr: "Uzun laflar çoğalır: çoğu iki dokunuş ister.", en: "More long talk: most need two taps." },
    laf: {
      tr: ["Önce mutfağı yenileyeyim", "Işık yemeği kötü gösteriyor", "Tarif tam olmadı", "Pazardan malzeme alayım önce", "Bu yemeği herkes yaptı", "Yeni tabak seti lazım", "Yarın daha taze olur", "Önce yemek kanallarına bakayım"],
      en: ["Let me remodel the kitchen first", "The light makes food look bad", "The recipe isn't perfect yet", "I'll go buy ingredients first", "Everyone has made this dish", "I need a new plate set", "It'll be fresher tomorrow", "Let me watch cooking channels first"],
    },
    is: {
      tr: ["Malzemeleri diz, çek", "Doğrama sesini kaydet", "Tarifi kartlara yaz", "Tabağı yukarıdan çek", "İlk tadım tepkini kaydet", "Kısa tarif videosu kes", "Kapak için buharı yakala", "Malzemeleri açıklamaya yaz"],
      en: ["Lay out ingredients, shoot", "Record the chopping sound", "Write the recipe on cards", "Shoot the plate from above", "Record your first-taste reaction", "Cut a short recipe video", "Catch the steam for the cover", "List ingredients in the description"],
    },
  },
  {
    id: "tech", unlockAt: 10000, gain: 120,
    rules: { fakeChance: 0.35 },
    name: { tr: "Teknoloji", en: "Tech" },
    twist: { tr: "Bazı iş balonları sahte: aslında erteleme. Oku, onlara dokunma.", en: "Some work bubbles are fake: they're really stalling. Read, don't tap them." },
    laf: {
      tr: ["Yeni telefon çıkınca çekerim", "Önce bütün incelemeleri okuyayım", "Kutusunu açmaya kıyamıyorum", "Ekipmanım yetersiz", "Özellikleri ezberleyeyim", "Bir de forumlara bakayım", "Önce kıyas tablosu yapayım", "Güncelleme gelsin, sonra"],
      en: ["I'll film when the new phone drops", "Let me read every review first", "I can't bring myself to unbox it", "My gear isn't good enough", "Let me memorize the specs", "Let me check the forums too", "I'll build a comparison chart first", "After the next update"],
    },
    is: {
      tr: ["Kutu açılışını çek", "Pil testini başlat", "Artı ve eksileri yaz", "Yakın plan çekim yap", "Fiyatı açıklamaya ekle", "Kısa inceleme kes", "Ekran kaydı al", "Sonucu tek cümleyle söyle"],
      en: ["Film the unboxing", "Start the battery test", "Write pros and cons", "Shoot the close-ups", "Add the price to the description", "Cut a short review", "Record the screen", "Say the verdict in one sentence"],
    },
    fake: {
      tr: ["3 saat daha araştırma yap", "Mükemmel ışık düzenini kur", "Kanal logosunu baştan çiz", "Rakip kanalları analiz et", "Yeni mikrofon sipariş et", "Fikirleri renklere ayır"],
      en: ["Research for 3 more hours", "Build the perfect light setup", "Redesign the channel logo", "Analyze rival channels", "Order a new microphone", "Color-code your ideas"],
    },
  },
  {
    id: "live", unlockAt: 100000, gain: 600,
    rules: { sway: 0.12, speedMul: 1.1 },
    name: { tr: "Canlı yayın", en: "Live stream" },
    twist: { tr: "Balonlar sağa sola savrulur, nişan al.", en: "Bubbles sway side to side. Aim well." },
    laf: {
      tr: ["Önce 1000 izleyici olsun", "Sohbet sessiz, kapatayım", "Bir saat daha bekleyeyim", "Yayın planını yarın yaparım", "Önce ekran süsü tasarlayayım", "Bugün internet yavaş", "Bağış gelmezse anlamı yok", "Kimse gelmez ki"],
      en: ["Wait until 1,000 viewers", "Chat is quiet, I'll stop", "Let me wait another hour", "I'll plan the stream tomorrow", "Let me design an overlay first", "Internet is slow today", "Pointless without donations", "Nobody will show up"],
    },
    is: {
      tr: ["Yayını başlat", "İzleyiciyi adıyla selamla", "Soruya canlı cevap ver", "Anketi aç", "En iyi anı klip yap", "Yayın saatini duyur", "Teşekkür et, devam et", "Yayın sonrası özet çek"],
      en: ["Go live", "Greet a viewer by name", "Answer a question live", "Start a poll", "Clip the best moment", "Announce the stream time", "Say thanks, keep going", "Record a post-stream recap"],
    },
  },
];

export const TODAY = {
  tr: [
    "Telefonu yatay tut, 30 saniye kendini anlat ve kaydet.",
    "Bir sonraki videonun başlığını şimdi yaz, değiştirme.",
    "En eski taslağını aç, sadece ilk sahneyi bitir.",
    "Kanalındaki son yoruma cevap ver.",
    "10 dakikalık sayaç kur, sadece senaryo yaz.",
    "Bugün bir kısa video yükle, mükemmel olmasın.",
    "Yarın çekeceğin konuyu bir cümleyle not al.",
  ],
  en: [
    "Hold your phone sideways, introduce yourself for 30 seconds, record it.",
    "Write the title of your next video now, and don't change it.",
    "Open your oldest draft and finish just the first scene.",
    "Reply to the latest comment on your channel.",
    "Set a 10-minute timer and only write the script.",
    "Upload one short today. It doesn't have to be perfect.",
    "Write tomorrow's topic down in one sentence.",
  ],
};

export function chapterById(id) {
  return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
}

// Bir bölümün oyun ayarları, seçilen dilde.
export function gameOptions(ch, lang) {
  return {
    laf: ch.laf[lang], is: ch.is[lang], fake: ch.fake?.[lang] || [],
    ...ch.rules,
  };
}
