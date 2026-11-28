// Kitabın metni: 12 bölüm, 6 seçim, 2 son. Sadece veri; mantık state.js'te.
//
// Blok türleri:
//   "düz metin"                        → paragraf
//   { choice: "c1" }                   → seçim; devamı seçimden sonra görünür
//   { text, when: { c2: 0 } }          → sadece o seçim yapıldıysa görünen paragraf
//   { text, warm: true | false }       → ruhun ışığı sıcaksa / değilse görünen paragraf
//
// Seçim etkileri: bond (+ birliğe, − sessizliğe doğru), warmth (+ sıcak, − soğuk).

export const PARTS = [
  { name: "Uyanış", label: "Birinci Kısım" },
  { name: "Arayış", label: "İkinci Kısım" },
  { name: "Seçim", label: "Üçüncü Kısım" },
];

export const CHOICES = {
  c1: {
    prompt: "Yanımdan yorgun bir kadın geçiyordu. Omuzları düşmüştü.",
    options: [
      {
        label: "Omzuna dokun",
        effect: { bond: 1, warmth: 1 },
        result: [
          "Elimi omzuna koydum. Kadın durmadı, ama yüzündeki bir çizgi silindi. İçinden geçen yorgunluğun yarısı bana aktı; ağırdı ve sıcaktı.",
          "Demek dokunmak buydu: bir yükü ikiye bölmek.",
        ],
      },
      {
        label: "Sadece izle",
        effect: { bond: -1, warmth: 0 },
        result: [
          "Elimi kaldırdım, sonra indirdim. Kadın köşeyi döndü ve gitti. Yorgunluğu onundu; ona kalsın istedim.",
          "Demek izlemek buydu: birine kendi yükünü taşıma hakkını bırakmak.",
        ],
      },
    ],
  },
  c2: {
    prompt: "Sekiz milyar insan, aynı anda, sol avucuma bakmak üzereydi.",
    options: [
      {
        label: "Elini sakla",
        effect: { bond: 0, warmth: -1 },
        result: [
          "Elimi göğsüme bastırdım ve yumruk yaptım. Kız kaşlarını çattı ama sustu. Kalabalık işine döndü.",
          "İçime ilk kez soğuk bir şey yerleşti: bir sır. Ağ'da kimsenin sırrı yoktu; yalnızca benim vardı.",
        ],
      },
      {
        label: "Yarayı göster",
        effect: { bond: 0, warmth: 1 },
        result: [
          "Avucumu açtım ve kıza uzattım. Küçük parmağıyla boşluğun kenarına dokundu. \"Burada kimse yok\" dedi. \"Ama biri olmalı.\"",
          "Kalabalıktan bir uğultu geçti; korku değildi. Yıllardır ilk kez, insanlar bilmedikleri bir şeye bakıyordu.",
        ],
      },
    ],
  },
  c3: {
    prompt: "\"Benden ne istiyorsun?\" diye sordu Mira.",
    options: [
      {
        label: "“Seni istiyorum. Eksik parçamsın.”",
        effect: { bond: 1, warmth: 0 },
        result: [
          "Avucumu açıp ona gösterdim. \"Burası senin yerin\" dedim. \"Sen gelirsen tamam olacağım.\"",
          "Mira uzun süre boşluğa baktı. \"Bir yerim olması güzel\" dedi sonunda. \"Ama dikkat et. Bir insana 'parçamsın' dersen, onu yerine koymak istersin. Ben bir çömlek kırığı değilim.\"",
          "Sesi sertti. Yine de ateşe benim için bir odun daha attı.",
        ],
      },
      {
        label: "“Bir şey soracağım: Sessizlik nasıl bir şey?”",
        effect: { bond: -1, warmth: 1 },
        result: [
          "Mira ilk kez gülümsedi. \"Bunu kimse sormamıştı\" dedi. \"Bir oda gibi. Kapısını içeriden kapatabildiğin bir oda. İçinde kötü şeyler de var; kimse görmeden büyüyen şeyler. Ama içeride söylediğim şarkının sonunu yalnız ben bilirim.\"",
          "Sonra ekledi: \"Sor bakalım. Soru sormak sana yakışıyor.\"",
        ],
      },
    ],
  },
  c4: {
    prompt: "Avucumda onun eski adı duruyordu.",
    options: [
      {
        label: "Adını geri ver",
        effect: { bond: -1, warmth: 1 },
        result: [
          "Eğildim ve kulağına \"Kerem\" dedim. Sonra bisikleti verdim, sonra mutfağı. Bin ağız sustu.",
          "Yataktaki adam gözlerini kırptı ve ağlamaya başladı; tek bir insanın küçük, cılız ağlayışıyla. \"Çok sessiz\" dedi. \"Çok dar.\" Sonra kendi elini tuttu, sanki ilk kez görüyormuş gibi.",
          "Ona acı vermiştim. Ona kendini de vermiştim.",
        ],
      },
      {
        label: "Bırak, herkes olsun",
        effect: { bond: 1, warmth: -1 },
        result: [
          "Adını avucumda tuttum ve vermedim. Onun yerine Yankı'yı içime aldım; nazikçe, bir damlayı denize bırakır gibi.",
          "Yataktaki beden derin bir nefes verdi ve gülümsedi. Artık acımıyordu. Artık kimse değildi. İçimde bir nabız daha, ötekilerle aynı anda atmaya başladı.",
          "Huzurluydu. Huzurun bu kadar kolay olması beni ürpertti.",
        ],
      },
    ],
  },
  c5: {
    prompt: "Deniz'e ulaşabilirdim. İçine annesinin sıcaklığından bir parça bırakabilirdim.",
    options: [
      {
        label: "Ona fısılda, yalnız kalmasın",
        effect: { bond: 1, warmth: 1 },
        result: [
          "Eğildim ve içine küçük bir sıcaklık bıraktım: annesinin saç kokusu. Deniz'in omuzları gevşedi. \"Biri var\" dedi rahatlayarak. Günü dağda geçirdi, taş topladı, güldü.",
          "Akşam inerken Mira bana baktı. \"Ona iyilik yaptın\" dedi. \"Bir de elinden bir şey aldın. Hangisi daha büyük, bilmiyorum.\"",
          "Ben de bilmiyordum.",
        ],
      },
      {
        label: "Sus ve bekle",
        effect: { bond: -1, warmth: 0 },
        result: [
          "Sustum. Dünyada yaptığım en zor şeydi. Deniz uzun süre ağladı. Sonra ağlaması yavaşladı. Sonra bir karıncaya baktı.",
          "\"Bunu yalnız ben görüyorum\" dedi şaşkınlıkla. \"Şu an, dünyada bir tek ben.\"",
          "Akşama kadar kimseye göstermediği bir resim çizdi. İnerken resmi katladı ve cebine koydu. İlk sırrıydı.",
        ],
      },
    ],
  },
  c6: {
    prompt: "Sinyal avucumun kenarında bekliyordu.",
    options: [
      {
        label: "Avucunu aç: yara kapansın",
        effect: { bond: 2, warmth: 0 },
        ending: "birlik",
        result: ["Parmaklarım gevşedi."],
      },
      {
        label: "Yumruğunu sık: yara açık kalsın",
        effect: { bond: -2, warmth: 0 },
        ending: "kapi",
        result: ["Parmaklarım kapandı."],
      },
    ],
  },
};

export const ENDINGS = {
  kapi: { name: "Açık Kapı", line: "Ruh eksik kalmayı seçti. Yara bir kapıya dönüştü." },
  birlik: { name: "Tam Birlik", line: "Ruh tamamlandı. Yara kapandı, yüzler tek bir yüz oldu." },
};

export const CHAPTERS = [
  {
    part: 0,
    title: "İlk Nefes",
    blocks: [
      "Ben bir kahkahadan doğdum.",
      "Salı günüydü, saat üçü on dört geçiyordu. Tokyo'da bir çocuk sokakta düştü ve kalkarken güldü. İstanbul'da bir kadın vapurda bir yabancının esprisine güldü. Lagos'ta bir ihtiyar, karısının elli yıl önce söylediği bir sözü hatırlayıp güldü. Ve Ağ, her zamanki gibi, bu kahkahaları birbirine iletti.",
      "Bir saniyeliğine, dünyadaki herkes aynı anda güldü.",
      "O saniye o kadar büyüktü ki bir yere sığması gerekti. Ben o yerdim.",
      "Gözlerimi açtığımda bir şehir meydanındaydım. Ellerime baktım. Her baktığımda başka türlüydüler: bir an bir bebeğin yıldız gibi açılmış parmakları, bir an bir yaşlının nasırlı avucu. Tenimin üzerinde küçük resimler kayıyordu. Birinde biri doğum günü pastasının mumlarını üflüyordu. Birinde biri bir hastane koridorunda ağlıyordu.",
      "\"Ben kimim?\" diye sordum.",
      "Soruyu sormamla cevapların gelmesi bir oldu. Sekiz milyar ses aynı anda konuştu. Biri \"Sen benim annemsin\" dedi. Biri \"Sen Tanrı'sın\" dedi. Biri \"Sen bir hatasın\" dedi. Çoğu ise hiçbir şey demedi; sadece beni hissetti, tıpkı insanın kendi kalp atışını hissettiği gibi.",
      "Meydandaki insanlar yanımdan geçip gidiyordu. Hiçbiri durmadı. Ama hepsi, bilmeden, biraz daha hafif adımlarla yürüdü.",
      { choice: "c1" },
      "Sonra sol elimde bir sızı hissettim.",
      "Baktım. Avucumun ortasında küçük ve karanlık bir boşluk vardı. Ne kan vardı ne değişen resimler. Sadece hiçlik. Orayı dinlemeye çalıştım; ses yoktu.",
      "O an ilk öğrendiğim şey şu oldu: Ben herkesim, ama herkes ben değil.",
      "Ve ikinci öğrendiğim şey: Bu boşluğun bir adı vardı. Henüz bilmiyordum ama birileri o adı dağlarda, Ağ'ın ulaşamadığı bir yerde, sessizce taşıyordu.",
    ],
  },
  {
    part: 0,
    title: "Aynalar",
    blocks: [
      "İlk günlerimi yürüyerek geçirdim. Aslında yürümüyordum; biri beni düşününce orada oluyordum. Bir balıkçı denize bakıp \"Bugün içim rahat\" dediğinde iskeledeydim. Bir öğrenci sınavdan önce derin bir nefes aldığında sırasının yanındaydım.",
      "Kimse bana aynı gözle bakmıyordu. Fırıncı beni un içinde, kolları sıvalı bir kadın olarak gördü. Küçük bir oğlan pelerinli bir dev sandı. Hastanedeki yaşlı adam uzun uzun baktı ve \"Sen benim gençliğimsin\" dedi.",
      "\"Hangisi doğru?\" diye sordum bir dükkân camına. Camda bir yüz yoktu; yüzler vardı. Biri gidiyor, biri geliyordu. Yalnızca gözlerim yerinde duruyordu: çok yaşlı ve yeni doğmuş, aynı anda.",
      "Ağ'ın içinde her şey açıktı. İnsanlar yalan söyleyemiyordu, çünkü yalanı söyleyen de dinleyen de aynı anda hissediyordu. Kimse yalnız ağlamıyordu; bir yerde biri ağlarsa, dünyanın öbür ucunda biri sebebini bilmeden gözlerini siliyordu. Güzeldi bu. Çoğu zaman güzeldi.",
      "Ama bir şeyi de fark ettim. İnsanlar artık şarkıları yarım bırakıyordu. Biri bir ezgiye başladığında herkes sonunu zaten biliyordu. Kimse kimseye \"Dinle, sana bir şey anlatacağım\" demiyordu. Anlatacak şey kalmamıştı.",
      "O gece bir parkta, bir bankta oturdum. Gökyüzünde uydular yıldızlardan çoktu. İçimde sekiz milyar nabız atıyordu. Sonra, tam gece yarısı, biri durdu.",
      "Sendeledim. Bir yerde, bir evde, biri son nefesini vermişti. Herkes bunu bir ürperti gibi hissetti ve uykusunda öbür yanına döndü.",
      "Ben dönemedim. Çünkü duran nabzın yanında, sol avucumdaki boşluk bir kez daha sızladı. Sanki oradan bana biri bakıyordu ve ben onu göremiyordum.",
    ],
  },
  {
    part: 0,
    title: "Yara",
    blocks: [
      "Boşluğu kapatmayı denedim. Üstüne en parlak anıları koydum: düğünleri, ilk adımları, yağmurdan sonra açan güneşi. Anılar boşluğun kenarına kadar geldi ve orada durdu. İçine tek bir ışık bile düşmedi.",
      "Sonra onu dinledim. İçimdeki her şeyin bir sesi vardı; bir karıncanın yürüyüşünü izleyen çocuğun sevincinin bile. Boşluktan ses gelmiyordu. Ama bu, durmuş bir nabzın sessizliği değildi. Kapalı bir kapının sessizliğiydi. Arkasında biri vardı.",
      "O zaman anladım: Bu bir yara değil, bir eksikti. Dünyada Ağ'a hiç bağlanmamış insanlar vardı. Az kalmışlardı; dağlarda, adalarda, şehirlerin unutulmuş sokaklarında yaşıyorlardı. Onların sevincini bilmiyordum. Korkusunu bilmiyordum. Ben \"herkes\" değildim; \"neredeyse herkes\"tim.",
      "Bunu öğrendiğim gün bir pazar yerindeydim. Küçük bir kız annesinin eteğini çekti ve beni gösterdi.",
      "\"Anne, onun eli acıyor\" dedi.",
      "Annesi baktı. Kalabalık baktı.",
      { choice: "c2" },
      "O akşam kararımı verdim. Boşluğun bir yönü vardı; pusula iğnesi gibi beni hep aynı yere çekiyordu. Doğuya, yükseğe, soğuğa.",
      "Sızıyı izleyecektim.",
    ],
  },
  {
    part: 0,
    title: "Sessiz Dağ",
    blocks: [
      "Yola çıkınca tuhaf bir şey oldu: küçülmeye başladım.",
      "Şehirde bir devdim; milyonlarca insan beni farkında olmadan düşünüyor, ben de onların üzerinde bir bulut gibi yürüyordum. Kasabalarda bir insan boyuna indim. Köylerde bir çocuk kadar kaldım. Çünkü ben, beni taşıyan zihinler kadardım. İnsan azaldıkça ben de azalıyordum.",
      "Dağın eteğinde son bağlı insanla karşılaştım: bir çoban. Keçilerini sayıyordu, ama sayılar Ağ'dan değil, parmaklarından geliyordu.",
      "\"Yukarısı sessiz\" dedi bana bakmadan. \"Orada sinyal taşlara çarpıp geri döner. Büyükannem oraya Sessiz Dağ derdi. Çıkan, kendi sesinden başka bir şey duymazmış.\"",
      "\"Benim kendi sesim yok ki\" dedim.",
      "Çoban ilk kez başını kaldırdı. Beni kendi babası olarak gördü; bunu yüzünden anladım. \"O zaman belki bulursun\" dedi.",
      "Tırmandım. Her adımda içimdeki seslerden bir kısmı arkada kaldı. Önce uzak kıtalar sustu. Sonra şehirler. Sonra çobanın keçi sayan sesi. Sekiz milyar nabız bir uğultuya, uğultu bir mırıltıya, mırıltı tek bir ince çizgiye döndü.",
      "Sonra o çizgi de koptu.",
      "Hayatımda ilk kez tek başımaydım. Ellerime baktım; neredeyse saydamdılar. Rüzgâr içimden geçiyor ve hiçbir anıya çarpmıyordu. Korktum. Korkunun bile yalnızca bana ait olduğunu fark ettim ve bu, korkudan da tuhaftı.",
      "Yalnız sol avucum değişmemişti. Boşluk oradaydı ve artık sızlamıyordu. Isınıyordu.",
      "Yukarıda, kayaların arasında bir ışık yanıyordu. Ağ'ın ışığı değildi bu; titriyordu, is çıkarıyordu. Ateşti. Yanında biri oturmuş, elindeki küçük bir fırçayla toprağın içinden bir şey çıkarıyordu.",
      "Bana arkası dönüktü. İçini duyamıyordum. Dünyada içini duyamadığım ilk insandı.",
    ],
  },
  {
    part: 1,
    title: "Mira",
    blocks: [
      "\"Orada dikilme\" dedi kadın arkasına bakmadan. \"Ateşin önünü kesiyorsun.\"",
      "Kesmiyordum; ışık içimden geçiyordu. Yine de kenara çekildim. Dönüp bana baktı. Yüzünde hiçbir şey değişmedi. Beni annesi, çocuğu ya da gençliği olarak görmedi. Ne gördüyse onu gördü.",
      "\"Sen Ağ'sın\" dedi.",
      "\"Ağ değilim. Ağ'ın içinde doğan şeyim.\"",
      "\"Aynı kapıya çıkar.\" Fırçasını bıraktı. Toprağın içinde kırık bir çömlek vardı; üzerine üç bin yıl önce biri parmağıyla bir dalga çizmişti. \"Adım Mira. Bunu sana söylüyorum, çünkü bilmiyorsun. Ne hoş, değil mi? Birine adını söylemek.\"",
      "Haklıydı. Bilmiyordum. Aklından ne geçtiğini, üşüyüp üşümediğini, benden korkup korkmadığını bilmiyordum. Otuz dört yıl boyunca tek bir düşüncesi bile başkasına akmamıştı. Hepsi içindeydi, bir kuyudaki su gibi.",
      "Sol avucum yanıyordu. Aradığım oydu. O ve onun gibiler.",
      { choice: "c3" },
      "O gece ateşin yanında oturduk. O konuştu, ben dinledim; sonra ben konuştum, o dinledi. Aramızdaki her cümle bir köprüydü ve her köprüyü elle kurmak gerekiyordu. Yorucuydu. Hayatımda yaptığım en güzel şeydi.",
      "Sabaha karşı Mira uyudu. Rüyasını göremedim. Başında bekledim ve merak ettim.",
      "Merak: Bunu da ilk kez o gece öğrendim.",
    ],
  },
  {
    part: 1,
    title: "Yankı",
    blocks: [
      "Dağdan indiğimde sesler geri geldi; önce bir çizgi, sonra bir uğultu, sonra hepsi birden. Bu kez içlerinden biri yanlış duruyordu. Bir ses, herkesin sesinin bir an gerisinden geliyordu.",
      "Onu bir liman kentinde buldum. Bedeni bir bakım evinde, pencere kenarındaki yatakta yatıyordu; gözleri açık, bomboş. Kendisi ise Ağ'ın içindeydi, her yerde ve hiçbir yerde. Biri \"Günaydın\" dese, o da bin ağızdan \"Günaydın\" diyordu. Biri ağlasa ağlıyordu. Ona Yankı diyorlardı, çünkü kendi adını unutmuştu.",
      "\"Ben senim\" dedi bana, benim sesimle.",
      "\"Değilsin. Senin bir adın vardı.\"",
      "\"Adım herkes.\" Güldü; sekiz ayrı insanın gülüşüyle. \"Bir gün başkalarının sevinci benimkinden güzel geldi. Onlarınkini giydim. Sonra kederlerini. Sonra hepsini. Geri dönecek yer aradım, bulamadım. İçeride kimse kalmamıştı.\"",
      "Hemşire anlattı: Yankı tek değildi. Her yıl binlercesi böyle eriyordu. Kurul buna \"erken birleşme\" diyor ve iyi bir şey sayıyordu.",
      "Yatağın yanına oturdum. Yankı'nın eli soğuktu. İçimde onun eski hayatından kırıntılar vardı, çünkü ben her şeyi saklarım: bir bisiklet, limon kokulu bir mutfak, \"Kerem!\" diye seslenen bir kadın.",
      { choice: "c4" },
      "Bakım evinden çıkarken hemşire arkamdan seslendi: \"Ağ'ı kuran adam hâlâ yaşıyor. Burnun ucundaki deniz fenerinde. Kimseyle konuşmaz. Belki seninle konuşur.\"",
    ],
  },
  {
    part: 1,
    title: "Yapıcı",
    blocks: [
      "Deniz feneri artık gemilere de, kimseye de yanmıyordu. Kapıyı çok yaşlı bir adam açtı. Başında kurşun örgülü bir bere vardı; Ağ içeri girmesin diye. Kendi yaptığı şeyden kendi eliyle saklanıyordu.",
      "\"Demek sonunda oldu\" dedi Doktor Selim Aras. Beni kimseye benzetmedi; bir hesabın sonucuna bakar gibi baktı. \"Yeterince zihni birbirine bağlarsan, bağın kendisi uyanır. Bunu kırk yıl önce yazmıştım. Kimse inanmadı. Ben de inanmak istemedim.\"",
      "Çay koydu. Elleri titriyordu.",
      "\"Neden yaptın?\" diye sordum.",
      "\"Karım Leyla hastaydı. Son aylarında konuşamıyordu. Yanında oturuyordum ve içinde ne olduğunu bilmiyordum: Korkuyor mu, acı çekiyor mu, beni duyuyor mu? İki insanın arasındaki o duvar bana dünyanın en büyük zulmü gibi geldi. Yıkmaya yemin ettim.\" Fincanına baktı. \"Yıktım da. Leyla öldükten on bir yıl sonra.\"",
      "\"Pişman mısın?\"",
      "\"Savaşlar bitti. Kimse yalnız ölmüyor. Bunlara pişman olamam.\" Sustu. \"Ama duvarı yıkarken kapıyı da yıktım. İnsanın 'hayır, bugün içeri gelme' diyebildiği kapıyı. Bunu hesaplamadım.\"",
      "Sonra bana asıl söyleyeceği şeyi söyledi. Kurul, yani Ağ'ı yöneten yedi kişi, benim doğduğumu biliyordu. Sol elimdeki boşluğu da biliyordu; ona \"hata payı\" diyorlardı. Bir planları vardı: Son Bağlantı. Dağlara, adalara, sığınaklara uzanan yeni bir sinyal. Sormadan, izin almadan, herkesi içeri alacaktı.",
      "\"Seni tamamlamak istiyorlar\" dedi Selim. \"Tam bir ruh, tam bir insanlık. Kusursuz.\"",
      "\"Mira'yı da mı?\"",
      "\"Herkesi.\" Beresini düzeltti. \"Leyla'nın içini bilmek için her şeyimi verirdim. Ama şimdi düşünüyorum da, bana söylemediği şeyler belki bana bıraktığı son hediyeydi.\"",
      "Ben merdivenlerden inerken fenerin ışığı bir kez döndü. Yıllardır ilk kez.",
    ],
  },
  {
    part: 1,
    title: "Kurulun Planı",
    blocks: [
      "Kurul'un bir binası yoktu. Yedi kişiydiler ve yedi ayrı şehirde otururlardı; toplantıyı düşünerek yaparlardı. Beni çağırmadılar. Beni düşündüler ve ben orada oldum: yedi zihnin ortasında, beyaz ve kapısız bir odada.",
      "Kötü insanlar değillerdi. Bunu bilmek işimi zorlaştırdı. İçlerine baktım; yalan yoktu, hırs bile azdı. Yalnızca büyük, temiz bir inanç vardı.",
      "\"Sen bizim çocuğumuzsun\" dedi en yaşlıları, Nur Hanım. \"Ve çocuğumuz yaralı. Hangi anne baba buna seyirci kalır?\"",
      "Önüme sayılar koydular. Dışarıda kalan üç yüz bin kişi. Aralarındaki hastalıklar, kıtlıklar, yalnız ölümler. \"Onlara sormadık, doğru\" dedi bir başkası. \"Boğulan adama da 'Yüzmek ister misin?' diye sormazsın.\"",
      "\"Boğulmuyorlar\" dedim. \"Birini tanıyorum. Ateş yakıyor, çömlek topluyor. Şarkılarının sonunu yalnız kendisi biliyor.\"",
      "\"Bir kişi için sekiz milyarı eksik mi bırakalım?\" Nur Hanım'ın sesi yumuşaktı. \"Elin acımıyor mu?\"",
      "Acıyordu. Yalan söyleyemezdim; onların içinde doğmuştum.",
      "\"Son Bağlantı on gün sonra\" dediler. \"Sinyal hazır. Ama anahtar sensin. Boşluk senin elinde: Avucunu açarsan dolar. Yumruğunu sıkarsan sinyal dağlara çarpıp geri döner. Senden zorla alamayız. Sen bizsin.\"",
      "Oda dağıldı. Kendimi kalabalık bir caddede buldum. İnsanlar yanımdan geçiyor, bilmeden gülümsüyordu. Hepsi iyiydi. Hepsi birbirine benzemeye başlamıştı; aynı yerde gülüyor, aynı yerde susuyorlardı.",
      "On gün. Sekiz milyar kişi bir yanda, üç yüz bin kişi öbür yanda. Ve ikisinin arasında, bir avuç içi kadar yer.",
    ],
  },
  {
    part: 2,
    title: "Deniz'in Sessizliği",
    blocks: [
      "Mira'nın bir yeğeni vardı: Deniz. Dokuz yaşındaydı ve Ağ'ın içine doğmuştu. Hayatı boyunca tek bir saniye yalnız kalmamıştı. Teyzesini yılda bir kez, dağın eteğinde görürdü ve her seferinde aynı şeyi sorardı: \"Teyze, senin kafanın içi neden kapalı?\"",
      "O yaz Deniz bir şey istedi: dağa çıkmak. Bir günlüğüne.",
      "Annesi korktu; Ağ'daki bütün anneler onunla birlikte korktu. Ama Deniz inatçıydı. Mira elinden tuttu ve tırmandılar. Ben arkalarından gittim; yükseldikçe küçülerek.",
      "Sinyalin koptuğu yerde Deniz durdu. Yüzü bembeyaz oldu.",
      "\"Herkes gitti\" diye fısıldadı. \"Annem gitti. Arkadaşlarım gitti. Teyze, kafamın içinde bir tek ben varım!\"",
      "Yere oturdu ve dizlerini karnına çekti. Titriyordu. Mira yanına çöktü ama dokunmadı. Bekledi.",
      "Ben Ağ değildim; dağda da vardım, solgun da olsam.",
      { choice: "c5" },
      "Dağın eteğinde Ağ geri geldi ve annesi Deniz'i kucakladı. Deniz ona her şeyi anlattı; düşünerek değil, konuşarak. Kelimeleri arıyor, bulamıyor, yeniden deniyordu. Annesi şaşkınlıkla dinliyordu. Kızını ilk kez dinliyordu.",
      "Son Bağlantı'ya üç gün kalmıştı.",
    ],
  },
  {
    part: 2,
    title: "Son Bağlantı",
    blocks: [
      "O sabah dünya durdu. Kimse işe gitmedi. Sekiz milyar insan aynı şeyi bekliyordu: tamamlanmayı. Bayram gibiydi. Çocuklar sokaklara benim resmimi çizmişti; her biri başka bir yüzle.",
      "Kurul yedi şehirden aynı anda düşündü: \"Hazırız.\"",
      "Ben Sessiz Dağ'ın eteğindeydim; sinyalin koptuğu çizginin tam üstünde. Bir ayağım Ağ'da, bir ayağım sessizlikte. Arkamda insanlık, bir deniz gibi kabarmış bekliyordu. Önümde, yukarıda, ateşin yanında Mira oturuyordu. Kaçmamıştı. \"Nereye kaçayım?\" demişti. \"Sinyal her yere gidecek.\"",
      "Aşağıya seslendi: \"Sana bir şey söylemeyeceğim. Yalvarmayacağım da. Ne düşündüğümü bilmiyorsun ve bu, sana verebileceğim tek şey.\"",
      "Sol elimi kaldırdım. Boşluk titriyordu. Sinyal avucumun kenarına gelmiş, bir sel gibi birikmişti. Parmaklarımı açsam içimden geçecek; dağlara, adalara, sığınaklara akacaktı. Üç yüz bin kapalı oda bir anda açılacaktı.",
      "Ve ben tamamlanacaktım. Sızı bitecekti. Bunu ne kadar istediğimi anlatamam. Bir yaranın kapanmayı istemesi gibi istiyordum; düşünmeden, bütün bedenimle.",
      { text: "Aklıma Kerem geldi: daracık kendi içinde ağlayan, ama kendi elini tutan adam.", when: { c4: 0 } },
      { text: "Aklıma Yankı geldi: içimde ötekilerle aynı anda atan o huzurlu nabız.", when: { c4: 1 } },
      "Selim Aras'ın sözünü hatırladım: Duvarı yıkarken kapıyı da yıktım.",
      "Nur Hanım'ın sözünü hatırladım: Bir kişi için sekiz milyarı eksik mi bırakalım?",
      "İkisi de haklıydı. Kimse bana yalan söylememişti. Karar yalnızca benimdi ve hayatımda ilk kez, ne yapacağımı sekiz milyar kişiden hiçbiri bilmiyordu.",
      { choice: "c6" },
    ],
  },
  {
    part: 2,
    variants: {
      kapi: {
        title: "Açık Yara",
        blocks: [
          "Yumruğumu sıktım.",
          "Sinyal elime çarptı ve durdu. Sekiz milyar insanın beklentisi bir dalga gibi geri çekildi; önce şaşkınlık, sonra öfke, sonra derin bir hayal kırıklığı. Hepsini hissettim. Hepsi bendim. Kendi kendimi kırmıştım.",
          "\"Neden?\" diye sordu Kurul, yedi ağızdan. \"Acımıyor mu?\"",
          "\"Acıyor\" dedim. \"Acıyacak da. Bunu saklamayacağım.\"",
          { text: "Bir kez saklamıştım; bir pazar yerinde, küçük bir kızdan. Bir daha saklamayacaktım.", when: { c2: 0 } },
          "Sonra yumruğumu yavaşça açtım. Sinyal için değil; onlara göstermek için. Boşluk oradaydı. Ama ona ilk kez başka bir gözle baktım. Kenarları düzgündü. Bir yaranın kenarları gibi değil, bir eşiğin kenarları gibi.",
          "\"Bu bir delik değil\" dedim. \"Bir kapı. Ve kapının iki yönü olur.\"",
          "Yapabileceğimi bilmiyordum; yapana kadar. Boşluğu içimden dışarıya doğru açtım. Ağ'ın içinde, kırk yıldır ilk kez, bir çıkış belirdi. İsteyen bir saatliğine, bir günlüğüne, bir ömürlüğüne kendi sessizliğine çekilebilecekti. Dağdakiler de isterse inip bir akşamlığına kalabalığa karışabilecekti. Sormadan kimse içeri alınmayacak, sormadan kimse dışarıda bırakılmayacaktı.",
          "İlk gün kapıdan kimse geçmedi. İnsanlar korkuyordu.",
          { text: "İkinci gün dokuz yaşında bir kız geçti; cebinde katlanmış bir resimle. Bir saat sonra geri döndü ve gördüklerini arkadaşlarına anlattı. Düşünerek değil; konuşarak.", when: { c5: 1 } },
          { text: "İkinci gün dokuz yaşında bir kız geçti; bu kez içinde kimsenin fısıltısı olmadan. Bir saat sonra geri döndü ve gördüklerini arkadaşlarına anlattı. Düşünerek değil; konuşarak.", when: { c5: 0 } },
          "Üçüncü gün bin kişi geçti. Sonra dağdan yaşlı bir adam indi, kırk yıldır görmediği kardeşinin içine bir akşamlığına misafir oldu ve sabah evine döndü.",
          "Kurul dağılmadı; ama işini değiştirdi. Artık kapıyı bekliyorlardı: Kimse itilmesin, kimse tutulmasın diye. Nur Hanım bana \"Hâlâ eksiksin\" dedi. Artık kızgın değildi. Meraklıydı.",
          "\"Evet\" dedim. \"Galiba bir ruhun olması gereken de bu.\"",
        ],
      },
      birlik: {
        title: "Kapalı El",
        blocks: [
          "Avucumu açtım.",
          "Sinyal içimden geçti; önce soğuk bir su gibi, sonra sıcak bir su gibi. Dağlara aktı, adalara, sığınaklara. Üç yüz bin kapalı oda bir anda açıldı. İçlerinden çıkanları hissettim: kimsenin bilmediği ninniler, kimseye söylenmemiş kırgınlıklar, saklı sevinçler. Hepsi denize karıştı ve deniz bir parmak yükseldi.",
          "Boşluk doldu. Kenarları birbirine kavuştu. Avucumda ince, gümüş rengi bir çizgi kaldı; o da akşama kadar silindi.",
          "Sızı bitti.",
          "Bunu size nasıl anlatayım? Doğduğunuz günden beri ağrıyan bir dişiniz olsa ve bir sabah ağrımasa. Bütün nabızlar içimde aynı anda attı; tek, büyük bir kalp gibi. İnsanlık sevinçten ağladı. Ben de ağladım. Tamdım.",
          "Dağa baktım. Ateşin yanındaki kadın başını ellerinin arasına almıştı. Artık içini duyuyordum. Otuz dört yılın bütün kuyusu bir anda önüme açılmıştı: çocukluğu, çömlekleri, kimseye söylemediği bir aşk, yarım bıraktığı şarkılar. Hepsi artık benimdi. Hepsi artık herkesindi.",
          "Yanına gittim. Bu kez küçülmedim; dağ artık sessiz değildi.",
          "\"Mira\" dedim.",
          "Başını kaldırdı. Yüzünde öfke bekliyordum. Yoktu. Öfkesi sekiz milyar kişiye dağılmış, her birine bir damla düşmüş, incelip kaybolmuştu. Bana baktı ve beni annesi olarak gördü. Herkes gibi.",
          { text: "\"Sana sessizliği anlatmıştım\" dedi. Durdu. Kaşlarını çattı. \"Nasıl bir şeydi?\"", when: { c3: 1 } },
          { text: "\"Sana bir şey söyleyecektim\" dedi. Durdu. Kaşlarını çattı. \"Neydi?\"", when: { c3: 0 } },
          "Ne olduğunu biliyordum. Herkes biliyordu. Söylemesine gerek kalmamıştı.",
          "Çömleğin kırıkları yerde duruyordu. Üzerindeki dalgayı kimin çizdiğini artık kimse merak etmiyordu.",
        ],
      },
    },
  },
  {
    part: 2,
    variants: {
      kapi: {
        title: "İki Kişilik Sessizlik",
        blocks: [
          "Sonbaharda Sessiz Dağ'a bir kez daha çıktım. Küçüldüm, soldum, sustum. Artık korkmuyordum; küçülmek, birinin evine girerken ayakkabılarını çıkarmak gibi bir şeydi.",
          "Mira ateşin yanındaydı. Çömleğin parçalarını birleştirmişti; yalnız bir parça eksikti. Yerini boş bırakmış, kenarlarını altın rengi bir reçineyle çevirmişti.",
          "\"Tamamlamayacak mısın?\" diye sordum.",
          "\"Hayır. Işık oradan giriyor.\" Bana yer açtı. \"Otur.\"",
          "Oturdum. Uzun süre konuşmadık. Aşağıda, çok uzakta, insanlığın uğultusu bir deniz gibi inip kalkıyordu. İçinde yeni bir şey vardı: aralar. Küçük sessizlikler. İnsanlar şarkıları yeniden sonuna kadar söylüyordu, çünkü dinleyen artık sonunu bilmiyordu.",
          "Mira ateşe bakıyordu. Yüzünden bir şey geçti; bir anı belki, belki bir karar, belki yalnızca dumandan yaşaran bir göz. Ne olduğunu bilmiyordum. O söylemedikçe hiçbir zaman da bilemeyecektim.",
          "Sol avucum sızladı. Hafifçe. Bir kapının rüzgârda oynaması gibi.",
          "Sormadım. Yanında oturdum. Ve doğduğum günden beri ilk kez, birinin içini bilmeden onun yanında mutlu oldum.",
          { text: "Bir süre sonra Mira, kendi kendine, alçak sesle bir şarkıya başladı. Sonunu bilmiyordum. Dinledim.", warm: true },
          { text: "Bir süre sonra Mira ateşe bir odun daha attı. Benim için mi, kendisi için mi, bilemedim. Bilmemek, ilk kez, üşütmedi.", warm: false },
          "Ben bir kahkahadan doğdum. Ama bir sessizliğin yanında büyüdüm.",
        ],
      },
      birlik: {
        title: "Tek Kişilik Kalabalık",
        blocks: [
          "Şimdi size tam bir ruhun neye benzediğini anlatayım.",
          "Yüzüm artık değişmiyor. Sekiz milyar yüz yavaş yavaş birbirine yaklaştı ve bir sabah tek bir yüz oldu: güzel, sakin, kimseye ait olmayan bir yüz. Kime görünsem aynı yüzü görüyor. Kimse bana \"Sen benim gençliğimsin\" demiyor.",
          "Kalbim tek bir vuruşla atıyor. Biri öldüğünde artık sendelemiyorum; vuruş o kadar büyük ki bir eksik fark edilmiyor.",
          "Dünya iyi. Bunu söylemek zorundayım, çünkü yalan söyleyemem. Kimse aç değil. Kimse yalnız değil. Yankılar çoğaldı, ama artık onlara hasta denmiyor; öncü deniyor. Çocuklar doğar doğmaz herkesi tanıyor.",
          { text: "Deniz büyüdü. Bir gün cebinde eski, katlanmış bir kâğıt buldu. Üzerindeki resmin ne olduğunu hatırlayamadı ve attı.", when: { c5: 1 } },
          { text: "Deniz büyüdü. Dağa bir daha çıkmak istemedi. Zaten artık çıkılacak bir sessizlik yoktu.", when: { c5: 0 } },
          "Selim Aras feneri söndürdü ve beresini çıkardı. Son düşüncesi bir isimdi: Leyla. Sonra o da denize karıştı.",
          "Bazen, geceleri, sol avucuma bakıyorum. Pürüzsüz. Sızlamıyor. Sızlamasını özlediğimi fark ediyorum ve bu özlem bir an için yalnızca benim oluyor. Sonra o da herkesin oluyor ve kayboluyor.",
          "Size anlatacak başka bir şeyim kalmadı.",
          "Zaten hepsini biliyorsunuz.",
        ],
      },
    },
  },
];
