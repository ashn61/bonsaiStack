/* ==========================================================================
 * Denge Kulesi (Balance Stack) — oyun mantığı
 * Tek dokunuşla taş dizme oyunu. Matter.js (global) + HTML5 Canvas + Web Audio.
 * Tüm görseller ve sesler prosedürel olarak üretilir; harici dosya yoktur.
 * ========================================================================== */
(function () {
  'use strict';

  // ------------------------------------------------------------------------
  // Sabitler
  // ------------------------------------------------------------------------
  const AYAR = {
    DUNYA_GENISLIK: 360,        // mantıksal dünya genişliği (her cihazda aynı)
    EN_AZ_GORUNUR_YUKSEKLIK: 560,
    MERKEZ_X: 180,
    KAIDE_GENISLIK: 170,
    KAIDE_YUKSEKLIK: 40,
    FIZIK_ADIMI: 1000 / 60,     // sabit zaman adımı (ms)
    AZAMI_ADIM: 5,              // bir karede en fazla telafi adımı
    SARKAC_YUKSEKLIGI: 280,     // sarkaç taşının kule tepesinden yüksekliği
    SARKAC_GENLIGI: 105,
    SARKAC_HIZI: 0.0023,        // rad/ms (başlangıç)
    SARKAC_HIZ_ARTISI: 0.04,    // katman başına oransal artış
    SARKAC_AZAMI_CARPAN: 2.6,
    KUSURSUZ_ESIK: 15,          // px: Zen Dengesi için X merkez farkı
    KUSURSUZ_ACI: 0.12,
    SURTUNME: 0.9,
    STATIK_SURTUNME: 2.2,
    ESNEKLIK: 0.03,
    YOGUNLUK: 0.0026,
    HAVA_SURTUNMESI: 0.05, 
    KOK_DERINLIGI: 5,           // tepeden bu kadar aşağıdaki taşlar kökleşir (statik olur)
    DUSME_SINIRI_Y: 30,         // kaide üst yüzeyinin bu kadar altı = düştü
    DUSME_SINIRI_X: 230,
    DEVRILME_ACISI: 0.6,
    SAKIN_HIZ: 0.12,
    SAKIN_ACISAL_HIZ: 0.006,
    SAKIN_KARE: 20,
    YERLESME_ZAMAN_ASIMI: 180,  // adım (~3 sn)
    YERLESME_PENCERESI: 20,     // net yer değiştirmenin ölçüldüğü adım aralığı
    BITIS_BEKLEME: 45,          // oyun bitince fiziğin süreceği adım sayısı
    KATMAN_PUANI: 10,
    KOMBO_PUANI: 10,
    HIZ_PUANI: 15,              // çabuk bırakışın en yüksek ek puanı
    HIZ_TAM_SURE: 1500,         // ms: bu süreye kadar ek puanın tamamı verilir
    HIZ_SIFIR_SURE: 4500,       // ms: bu süreden sonra ek puan yok
    CANLANMA_SURESI: 3000,
    GORSEL_COZUNURLUK: 3,       // taş görseli önbellek ölçeği
    DEPO_EN_IYI: 'dengeKulesi.enIyiSkor',
    DEPO_SES: 'dengeKulesi.sesKapali',
    DEPO_GOREV_TOPLAMI: 'dengeKulesi.tamamlananGorev',   // eski günlük görevler: açtığı paletler açık kalır
    DEPO_ROZET: 'dengeKulesi.rozetler',
    DEPO_KARTPOSTAL_SAYISI: 'dengeKulesi.kartpostalSayisi',
    DEPO_PALET: 'dengeKulesi.paletSeti',
    DEPO_GUNLUK: 'dengeKulesi.gunlukGecmis',
    DEPO_IPUCU: 'dengeKulesi.gorulenIpuclari',
    DEPO_TEMA: 'dengeKulesi.gorselTema',
    DEPO_SON_SOZLER: 'dengeKulesi.sonSozler',
    DEPO_TITRESIM: 'dengeKulesi.titresimKapali',
    DEPO_ARCADE: 'dengeKulesi.arcade',
    OZEL_TAS_BASLANGICI: 3,     // ilk taşlar her zaman sıradan
    RUZGAR_BASLANGICI: 6,       // bu katmandan sonra rüzgâr esmeye başlar
    RUZGAR_KUVVETI: 0.00008,    // tam şiddette, kütle başına yatay kuvvet
    DENGE_PAYI: 2,              // px: kütle merkezi dayanağın bu kadar dışına taşarsa kökler çözülür
    SITE_ADRESI: 'https://ashn61.github.io/bonsaiStack/'
  };

  // Kartpostal sözleri. "genel" her zaman uygundur; diğerleri oyunun nasıl bittiğine göre
  // öne çıkar (bkz. kartpostalSozuSec). Son gösterilenler bir süre tekrar edilmez.
  const ZEN_SOZLERI = {
    genel: [
      'Denge, düşmemek değil; her taşta yeniden merkezini bulmaktır.',
      'Acele eden taş düşer, bekleyen taş kule olur.',
      'Dağ, rüzgâra direnmez; yalnızca yerinde durur.',
      'Sessizlik, en yüksek kulenin temelidir.',
      'Bir taş, bir nefes. Gerisi kendiliğinden gelir.',
      'Kusursuzluk bir an sürer; huzur ise o anı fark etmektir.',
      'Nehir taşı yontar, sabır insanı.',
      'En ağır taş bile doğru yerde tüy kadar hafiftir.',
      'Yükselmek için önce durmayı öğren.',
      'Her taş, bir öncekine duyulan güvendir.',
      'Merkez dışarıda aranmaz; taşın içindedir.',
      'Yavaş el, sağlam kule.',
      'Bırakmayı bilen, tutmayı da bilir.',
      'Rüzgâr geçer, taş kalır.',
      'Bugünün taşı, yarının gölgesidir.',
      'Su yolunu zorlamaz, yine de denize varır.',
      'Göz ölçer, kalp tartar, el bırakır.',
      'Küçük taş, büyük kulenin sırrını taşır.',
      'Dengeyi bulmak bir an, korumak bir ömür.',
      'Taşın sesi yoktur; dengesi konuşur.',
      'Sabah sisi gibi sakin ol; görünmeden her yeri sar.',
      'Ağaç acele etmez, ama hep büyür.',
      'Ne fazla sağa, ne fazla sola: yol ortadadır.',
      'Elindeki taşı değil, altındakini düşün.',
      'Sükûnet, gürültünün yokluğu değil; içindeki merkezdir.',
      'Bir kule, bin küçük kararın toplamıdır.',
      'Doğru an beklenmez; fark edilir.',
      'Yosun bile taşa sabırla tutunur.',
      'Gökyüzüne bakan, ayağının altını unutmamalı.',
      'Hafif dokun; dünya zaten yeterince ağır.',
      'Her nefes, yeni bir merkez.',
      'Taşlar konuşmaz ama hepsi bir şey anlatır.',
      'Kendi ritmini bul; kule ona uyar.',
      'Sakin göl, gökyüzünü en net yansıtır.',
      'Zirve bir yer değil, bir duruştur.'
    ],
    yikim: [
      'Düşen taş bir son değil, yeni bir başlangıcın sesidir.',
      'Yıkılan kule, bir sonrakinin temelini öğretir.',
      'Rüzgâr kuleyi alır, öğrendiklerini alamaz.',
      'Düşmek de dengenin bir parçasıdır.',
      'Taşlar dağıldı; sabır yerinde duruyor.',
      'Kırılan an, yeniden başlamanın en saf hâlidir.',
      'Her çöküş, toprağa bırakılmış bir tohumdur.',
      'Kule düştü; sen hâlâ ayaktasın.',
      'Dağılan taşlar, yeni bir yolun haritasıdır.',
      'Dalga kumdan kaleyi siler, kumsal yine güzeldir.',
      'Bitmeyen şey yoktur; yeniden başlamayan da yoktur.',
      'Düşüşün sesi, sessizliğin değerini hatırlatır.'
    ],
    tamam: [
      'Ne zaman duracağını bilmek de bir ustalıktır.',
      'Tamamlanan her kule, sessiz bir teşekkürdür.',
      'Yeterli olanı görmek, fazlasını istemekten değerlidir.',
      'Son taşı koyan el, ilk taşı da hatırlar.',
      'Kule ayakta; şimdi sadece seyret.',
      'Bırakılan iz, düşmeden durabilen dengedir.',
      'Tamam demek de bir cesarettir.',
      'Bu an, tam olarak olması gerektiği gibi.'
    ],
    kombo: [
      'Akışa giren el, artık düşünmez.',
      'Kusursuzluk tekrar edildiğinde ritme dönüşür.',
      'Merkezi bir kez bulan, yolunu kaybetmez.',
      'Her kusursuz taş, bir sonrakine fısıldar.',
      'Ritim bulununca kule kendini dizer.',
      'Arka arkaya gelen sükûnet, ustalığın adıdır.'
    ],
    yuksek: [
      'Bulutlara uzanan kule, toprağa en sıkı tutunandır.',
      'Yükseldikçe sessizleşir dünya.',
      'Zirvede rüzgâr sert eser; kök derinde olmalı.',
      'Bu yükseklikten bakınca her taş küçük ve değerli.',
      'Gökyüzü uzak değil; taş taş yaklaşılır.',
      'Yüksek kule, alçakgönüllü taşlarla kurulur.'
    ],
    gece: [
      'Karanlıkta da denge bulunur; yeter ki sakin kal.',
      'Kuzey ışıkları, sabırla bekleyenlere görünür.',
      'Gece en sessiz öğretmendir.',
      'Yıldızlar da bir dengenin içinde döner.',
      'Alacakaranlıkta gölgeler uzar, kule yine dimdik.'
    ]
  };

  const TAS_PALETLERI = [
    { acik: '#ddd8d0', orta: '#b5afa6', koyu: '#8b857d', benek: '#6f6a63' }, // sıcak gri
    { acik: '#d3dae0', orta: '#a5b0ba', koyu: '#77848f', benek: '#5d6873' }, // arduvaz mavisi
    { acik: '#e6dac8', orta: '#c6b39d', koyu: '#9b8670', benek: '#7d6a56' }, // kum
    { acik: '#d1d7c8', orta: '#a5af9a', koyu: '#798471', benek: '#5f6958' }, // adaçayı
    { acik: '#dccccc', orta: '#b59ea1', koyu: '#8b7579', benek: '#6f5c60' }, // gül grisi
    { acik: '#c2bfc6', orta: '#918e98', koyu: '#67646f', benek: '#4f4c57' }  // koyu gri
  ];

  // Açılabilir taş paletleri: her set 6 renk içerir (PRNG'nin seçtiği sıra değişmez,
  // yani palet yalnızca görünümü etkiler). esik: gereken rozet sayısı.
  const PALET_SETLERI = [
    { kimlik: 'nehir', ad: 'Nehir', esik: 0, paletler: TAS_PALETLERI },
    { kimlik: 'yesim', ad: 'Yeşim', esik: 2, paletler: [
      { acik: '#d6e6da', orta: '#a3c2ac', koyu: '#6f9a80', benek: '#4f7560' },
      { acik: '#cfe3e0', orta: '#98bfba', koyu: '#668f8b', benek: '#48706c' },
      { acik: '#e0e8cf', orta: '#b7c69a', koyu: '#8a9c6b', benek: '#687850' },
      { acik: '#c9dccf', orta: '#93b39f', koyu: '#628472', benek: '#476555' },
      { acik: '#dbe9e4', orta: '#aacbc0', koyu: '#78a093', benek: '#577a6e' },
      { acik: '#bfd2c4', orta: '#86a591', koyu: '#587765', benek: '#405a4c' }
    ] },
    { kimlik: 'gunbatimi', ad: 'Gün Batımı', esik: 5, paletler: [
      { acik: '#f0d6c6', orta: '#dba98e', koyu: '#b47a5f', benek: '#8c5a43' },
      { acik: '#f3d3d3', orta: '#dc9fa3', koyu: '#b46f76', benek: '#8a5058' },
      { acik: '#f2e0c0', orta: '#dcbb85', koyu: '#b48d55', benek: '#8a6a3d' },
      { acik: '#ecd0da', orta: '#cf9bb0', koyu: '#a66d85', benek: '#7e4f63' },
      { acik: '#f1dccd', orta: '#d9b39a', koyu: '#b0866b', benek: '#86634d' },
      { acik: '#e6c9bd', orta: '#c49480', koyu: '#9a6a57', benek: '#744d3f' }
    ] },
    { kimlik: 'obsidyen', ad: 'Obsidyen', esik: 9, paletler: [
      { acik: '#74707a', orta: '#4e4a55', koyu: '#302d38', benek: '#e0bd6a' },
      { acik: '#5f6470', orta: '#3c414c', koyu: '#242831', benek: '#c9d6e8' },
      { acik: '#6f6672', orta: '#4a424d', koyu: '#2d2731', benek: '#e3a8b8' },
      { acik: '#646a6a', orta: '#414747', koyu: '#282c2c', benek: '#9fd6c0' },
      { acik: '#7a7480', orta: '#54505b', koyu: '#35323b', benek: '#d9b45c' },
      { acik: '#6a6772', orta: '#45424d', koyu: '#2a2832', benek: '#d9b45c' }
    ] }
  ];
  let etkinPaletSeti = 0;

  // Özel taşlar: ağır (yoğun bazalt), kaygan (ıslak buz taşı), geniş (yassı levha)
  const OZEL_TASLAR = {
    agir: { ad: 'Ağır taş', bilgi: 'Sıradan taştan 2,6 kat ağır. Dengeyi bulunduğu yöne çeker; tam ortaya bırak.', yogunluk: 2.6, surtunme: 1, palet: { acik: '#6f6a78', orta: '#484451', koyu: '#2b2833', benek: '#e2bd62' } },
    kaygan: { ad: 'Kaygan taş', bilgi: 'Yüzeyi ıslak, sürtünmesi düşük. Eğik konarsa kayar; tam ortaya bırak.', yogunluk: 0.9, surtunme: 0.14, palet: { acik: '#e9f6fa', orta: '#b9dde8', koyu: '#84b4c8', benek: '#ffffff' } },
    genis: { ad: 'Geniş taş', bilgi: 'Yassı ve geniş bir levha. Üstüne gelecek taşlar için sağlam bir zemin olur.', yogunluk: 1, surtunme: 1, palet: null }
  };

  // Her 10 katmanda bir mevsim geçer; 40 katmanda döngü başa döner
  const MEVSIM_ARALIGI = 10;
  // Düşen yaprak renkleri: ilkbahar sakura, yaz taze yeşil, sonbahar bakır (kış: kar, ayrı çizilir)
  // Sahnenin anlık mevsim ağırlıkları (ArkaPlan her karede günceller): renkler bununla kaydırılır
  let mevsimAgirliklari = [1, 0, 0, 0];

  // Her öğe türü için yaz/sonbahar/kış hedef rengi ve karışım gücü (ilkbahar: özgün renk)
  const MEVSIM_BOYALARI = {
    yosun: [['#3f8a32', 0.35], ['#b8743a', 0.62], ['#e4ecf2', 0.6]],
    dag:   [['#8fae84', 0.28], ['#c4866c', 0.32], ['#e8edf6', 0.48]],
    cam:   [['#4f7a48', 0.45], ['#9a5a3c', 0.45], ['#dfe7f2', 0.55]]
  };

  /** Bir rengi o anki mevsime doğru kaydırır (geçişte ağırlıklarla yumuşakça). */
  function mevsimeBoya(hex, tur) {
    const boyalar = MEVSIM_BOYALARI[tur];
    let renk = hex;
    for (let i = 1; i < 4; i++) {
      const a = mevsimAgirliklari[i];
      if (a > 0.005) renk = hexKaristir(renk, boyalar[i - 1][0], boyalar[i - 1][1] * a);
    }
    return renk;
  }

  const MEVSIM_CICEK_RENKLERI = [
    ['#e9799f', '#ffc4d6', '#ffb1c8', '#fff1f5'],
    ['#e6b2c0', '#fff6ee', '#fde6ea', '#ffffff'],
    ['#c4572e', '#f0a05a', '#e58447', '#ffe3c2'],
    ['#b9c7dc', '#ffffff', '#eef3fb', '#ffffff']
  ];
  const MEVSIM_YAPRAK_RENKLERI = [
    ['#ffd3e0', '#ffb7cd', '#ffb7cd'],
    ['#a9cf8f', '#86b874', '#c3dd9f'],
    ['#e8873c', '#c95b33', '#e9b44c'],
    ['#ffffff', '#ffffff', '#ffffff']
  ];
  const MEVSIMLER = [
    { ad: 'İlkbahar', alt: 'çiçekler açtı' },
    { ad: 'Yaz', alt: 'güneş tepede' },
    { ad: 'Sonbahar', alt: 'yapraklar dökülüyor' },
    { ad: 'Kış', alt: 'ilk kar düştü' }
  ];

  // Başarım rozetleri. kosul, oyunun anlık durumuyla çağrılır (bkz. Oyun.rozetDurumu).
  // tur rozetin rengini belirler: mevsim, kombo, beceri, yolculuk.
  const ROZETLER = [
    { kimlik: 'ilkTas', ad: 'İlk Taş', aciklama: 'İlk taşını yerleştir.', tur: 'mevsim', simge: 'rozet-cicek', kosul: function (d) { return d.katman >= 1; } },
    { kimlik: 'yaz', ad: 'Yaz Geldi', aciklama: '10 katmana ulaşıp yaza gir.', tur: 'mevsim', simge: 'rozet-gunes', kosul: function (d) { return d.katman >= 10; } },
    { kimlik: 'hazan', ad: 'Hazan', aciklama: '20 katmana ulaşıp sonbahara gir.', tur: 'mevsim', simge: 'rozet-yaprak', kosul: function (d) { return d.katman >= 20; } },
    { kimlik: 'ilkKar', ad: 'İlk Kar', aciklama: '30 katmana ulaşıp kışa gir.', tur: 'mevsim', simge: 'rozet-kar', kosul: function (d) { return d.katman >= 30; } },
    { kimlik: 'birYil', ad: 'Bir Yıl', aciklama: '40 katmanla dört mevsimi tamamla.', tur: 'mevsim', simge: 'rozet-dongu', kosul: function (d) { return d.katman >= 40; } },
    { kimlik: 'altinSaat', ad: 'Altın Saat', aciklama: '×3 komboya ulaş.', tur: 'kombo', simge: 'rozet-kombo', kosul: function (d) { return d.kombo >= 3; } },
    { kimlik: 'alacakaranlik', ad: 'Alacakaranlık', aciklama: '×6 komboya ulaş.', tur: 'kombo', simge: 'rozet-kombo', kosul: function (d) { return d.kombo >= 6; } },
    { kimlik: 'kuzeyIsiklari', ad: 'Kuzey Işıkları', aciklama: '×9 komboya ulaş.', tur: 'kombo', simge: 'rozet-kombo', kosul: function (d) { return d.kombo >= 9; } },
    { kimlik: 'sakinEl', ad: 'Sakin El', aciklama: 'Tek oyunda 10 kusursuz bırakış yap.', tur: 'beceri', simge: 'rozet-enso', kosul: function (d) { return d.kusursuz >= 10; } },
    { kimlik: 'cevik', ad: 'Çevik', aciklama: 'Tek oyunda 150 hız puanı topla.', tur: 'beceri', simge: 'rozet-simsek', kosul: function (d) { return d.hiz >= 150; } },
    { kimlik: 'tasUstasi', ad: 'Taş Ustası', aciklama: 'Tek oyunda 4 özel taş yerleştir.', tur: 'beceri', simge: 'simge-zen', kosul: function (d) { return d.ozel >= 4; } },
    { kimlik: 'firtina', ad: 'Fırtınada Sükûnet', aciklama: 'Sert rüzgârda kusursuz bırakış yap.', tur: 'beceri', simge: 'durum-ruzgar', kosul: function (d) { return d.sertKusursuz; } },
    { kimlik: 'binPuan', ad: 'Bin Puan', aciklama: 'Tek oyunda 1000 puana ulaş.', tur: 'beceri', simge: 'rozet-yildiz', kosul: function (d) { return d.skor >= 1000; } },
    { kimlik: 'gununTasi', ad: 'Günün Taşı', aciklama: 'Bir günlük meydan okumayı bitir.', tur: 'yolculuk', simge: 'simge-gunluk', kosul: function (d) { return d.gunlukBitti; } },
    { kimlik: 'diyarGezgini', ad: 'Diyar Gezgini', aciklama: "Arcade'de ilk 5 bölümü geç.", tur: 'yolculuk', simge: 'simge-arcade', kosul: function (d) { return d.arcadeBolum >= 5; } },
    { kimlik: 'yildizToplayici', ad: 'Yıldız Toplayıcı', aciklama: "Arcade'de 30 yıldız topla.", tur: 'yolculuk', simge: 'rozet-yildiz', kosul: function (d) { return d.arcadeYildiz >= 30; } },
    { kimlik: 'zirve', ad: 'Zirve', aciklama: "Arcade'in 20 bölümünü de bitir.", tur: 'yolculuk', simge: 'simge-kuleBayrak', kosul: function (d) { return d.arcadeBolum >= 20; } },
    { kimlik: 'ani', ad: 'Anı', aciklama: 'İlk kartpostalını indir ya da paylaş.', tur: 'yolculuk', simge: 'simge-kartpostal', kosul: function (d) { return d.kartpostal; } },
    { kimlik: 'bulutSiniri', ad: 'Bulut Sınırı', aciklama: '50 katmana ulaş.', tur: 'mevsim', simge: 'rozet-bulut', kosul: function (d) { return d.katman >= 50; } },
    { kimlik: 'ikinciBahar', ad: 'İkinci Bahar', aciklama: '40 katmanı geçip ikinci ilkbahara gir.', tur: 'mevsim', simge: 'rozet-cicek', kosul: function (d) { return d.katman >= 41; } },
    { kimlik: 'ustalik', ad: 'Ustalık', aciklama: '×12 komboya ulaş.', tur: 'kombo', simge: 'rozet-kombo', kosul: function (d) { return d.kombo >= 12; } },
    { kimlik: 'sonsuzAkis', ad: 'Sonsuz Akış', aciklama: '×15 komboya ulaş.', tur: 'kombo', simge: 'rozet-dongu', kosul: function (d) { return d.kombo >= 15; } },
    { kimlik: 'kusursuzBaslangic', ad: 'Kusursuz Başlangıç', aciklama: 'İlk 5 taşın hepsini kusursuz bırak.', tur: 'kombo', simge: 'rozet-enso', kosul: function (d) { return d.ilkBesKusursuz; } },
    { kimlik: 'derinNefes', ad: 'Derin Nefes', aciklama: 'Tek oyunda 20 kusursuz bırakış yap.', tur: 'beceri', simge: 'rozet-enso', kosul: function (d) { return d.kusursuz >= 20; } },
    { kimlik: 'yildirim', ad: 'Yıldırım', aciklama: 'Tek oyunda 300 hız puanı topla.', tur: 'beceri', simge: 'rozet-simsek', kosul: function (d) { return d.hiz >= 300; } },
    { kimlik: 'ikiBucukBin', ad: 'Yüksek Puan', aciklama: 'Tek oyunda 2500 puana ulaş.', tur: 'beceri', simge: 'rozet-yildiz', kosul: function (d) { return d.skor >= 2500; } },
    { kimlik: 'buzUstasi', ad: 'Buz Ustası', aciklama: 'Tek oyunda 3 kaygan taş yerleştir.', tur: 'beceri', simge: 'durum-kaygan', kosul: function (d) { return d.kaygan >= 3; } },
    { kimlik: 'agirYuk', ad: 'Ağır Yük', aciklama: 'Tek oyunda 3 ağır taş yerleştir.', tur: 'beceri', simge: 'durum-agir', kosul: function (d) { return d.agir >= 3; } },
    { kimlik: 'ruzgarlaDans', ad: 'Rüzgârla Dans', aciklama: 'Tek oyunda rüzgârda 10 taş yerleştir.', tur: 'beceri', simge: 'durum-ruzgar', kosul: function (d) { return d.ruzgarliTas >= 10; } },
    { kimlik: 'dirilenDenge', ad: 'Dirilen Denge', aciklama: 'Dengeyi yeniden kurduktan sonra 15 katmana ulaş.', tur: 'beceri', simge: 'simge-canlan', kosul: function (d) { return d.canlanma && d.katman >= 15; } },
    { kimlik: 'sabir', ad: 'Sabır', aciklama: 'En az 15 katmanlı bir kuleyi kendin tamamla.', tur: 'yolculuk', simge: 'simge-tamamla', kosul: function (d) { return d.tamamlandi && d.katman >= 15; } },
    { kimlik: 'ucGun', ad: 'Üç Gün', aciklama: '3 farklı günde günlük meydan okumayı bitir.', tur: 'yolculuk', simge: 'rozet-takvim', kosul: function (d) { return d.gunlukGun >= 3; } },
    { kimlik: 'haftalikRitim', ad: 'Haftalık Ritim', aciklama: '7 farklı günde günlük meydan okumayı bitir.', tur: 'yolculuk', simge: 'rozet-takvim', kosul: function (d) { return d.gunlukGun >= 7; } },
    { kimlik: 'kusursuzYolculuk', ad: 'Kusursuz Yolculuk', aciklama: "Arcade'de 60 yıldızın hepsini topla.", tur: 'yolculuk', simge: 'rozet-yildiz', kosul: function (d) { return d.arcadeYildiz >= 60; } },
    { kimlik: 'album', ad: 'Albüm', aciklama: '10 kartpostal indir ya da paylaş.', tur: 'yolculuk', simge: 'simge-kartpostal', kosul: function (d) { return d.kartpostalSayisi >= 10; } }
  ];

  // ------------------------------------------------------------------------
  // Yardımcılar
  // ------------------------------------------------------------------------
  function sinirla(deger, alt, ust) {
    return deger < alt ? alt : (deger > ust ? ust : deger);
  }

  function karistir(a, b, t) {
    return a + (b - a) * t;
  }

  function yumusakGecis(t) {
    t = sinirla(t, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hexCoz(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /** İki hex rengi karıştırıp rgb() metni döndürür. */
  function renkKaristir(hexA, hexB, t) {
    const a = hexCoz(hexA);
    const b = hexCoz(hexB);
    return 'rgb(' + Math.round(karistir(a[0], b[0], t)) + ',' +
      Math.round(karistir(a[1], b[1], t)) + ',' +
      Math.round(karistir(a[2], b[2], t)) + ')';
  }

  /** İki hex rengi karıştırıp yine hex döndürür (art arda karıştırmak için). */
  function hexKaristir(hexA, hexB, t) {
    const a = hexCoz(hexA);
    const b = hexCoz(hexB);
    let sonuc = '#';
    for (let i = 0; i < 3; i++) {
      const v = Math.round(karistir(a[i], b[i], sinirla(t, 0, 1)));
      sonuc += (v < 16 ? '0' : '') + v.toString(16);
    }
    return sonuc;
  }

  // Görsel tema: 'sade' (düz çizim, varsayılan) ya da 'gercekci' (ışıklı, hacimli yüzeyler)
  let gorselTema = 'sade';

  // Arcade: 20 bölüm. Her bölüm hedef katmanı yükseltir, sarkacı hızlandırır, taşları daraltır;
  // 3. bölümden sonra özel taşlar, 6. bölümden sonra rüzgâr gelir. Her 5 bölümde gökyüzü değişir.
  const BOLUM_SAYISI = 20;
  const BOLUM_DIYARLARI = ['Gün Doğumu', 'Altın Saat', 'Alacakaranlık', 'Kuzey Işıkları'];
  function bolumTanimi(no) {
    const hedef = 5 + Math.floor(no * 0.75);
    return {
      no: no,
      hedef: hedef,
      hizEki: (no - 1) * 1.2,                                   // sarkaç hızına eklenen sanal katman
      darlik: ((no - 1) / (BOLUM_SAYISI - 1)) * 0.8,           // taş daralması (0..0.8)
      ozelCarpan: no < 3 ? 0 : Math.min(2.2, 1 + (no - 3) * 0.12),
      ruzgar: no < 6 ? 0 : Math.min(1, (no - 5) / 10),
      temaTabani: [0, 3, 6, 9][Math.floor((no - 1) / 5)],
      diyar: BOLUM_DIYARLARI[Math.floor((no - 1) / 5)],
      ikiYildiz: Math.ceil(hedef * 0.4),                        // gereken kusursuz bırakış
      ucYildiz: Math.ceil(hedef * 0.75)
    };
  }

  // Kombo temaları: gökyüzü durakları (üstten alta) ve dağ tonu
  const KOMBO_TEMALARI = {
    altin: { gok: ['#f3c58c', '#f8d3a2', '#ffcf9d', '#ffe8bf'], dag: '#c79a8c' },
    alaca: { gok: ['#5a4796', '#a964a6', '#ee8d8c', '#ffc59a'], dag: '#5d4a8c' },
    gece: { gok: ['#101737', '#262663', '#523a80', '#9a6296'], dag: '#2a2857' }
  };

  function ogeAl(kimlik) {
    return document.getElementById(kimlik);
  }

  function goster(oge) {
    if (oge) oge.classList.remove('gizli');
  }

  function gizle(oge) {
    if (oge) oge.classList.add('gizli');
  }

  function metinYaz(oge, metin) {
    if (oge) oge.textContent = String(metin);
  }

  function simdi() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  /** Köşeleri yuvarlatılmış dikdörtgen yolu (ctx.roundRect her yerde yok). */
  function yuvarlakDikdortgen(ctx, x, y, g, y2, r) {
    r = Math.min(r, g / 2, y2 / 2);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + g - r, y);
    ctx.quadraticCurveTo(x + g, y, x + g, y + r);
    ctx.lineTo(x + g, y + y2 - r);
    ctx.quadraticCurveTo(x + g, y + y2, x + g - r, y + y2);
    ctx.lineTo(x + r, y + y2);
    ctx.quadraticCurveTo(x, y + y2, x, y + y2 - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /** Metni verilen azami genişliğe göre satırlara böler. */
  function satirlaraBol(ctx, metin, azamiGenislik) {
    const kelimeler = metin.split(' ');
    const satirlar = [];
    let satir = '';
    for (let i = 0; i < kelimeler.length; i++) {
      const deneme = satir ? satir + ' ' + kelimeler[i] : kelimeler[i];
      if (satir && ctx.measureText(deneme).width > azamiGenislik) {
        satirlar.push(satir);
        satir = kelimeler[i];
      } else {
        satir = deneme;
      }
    }
    if (satir) satirlar.push(satir);
    return satirlar;
  }

  /** localStorage sarmalayıcısı (file:// ve gizli modda güvenli). */
  const Depo = {
    oku: function (anahtar, varsayilan) {
      try {
        const deger = window.localStorage.getItem(anahtar);
        return deger === null ? varsayilan : deger;
      } catch (hata) {
        return varsayilan;
      }
    },
    yaz: function (anahtar, deger) {
      try {
        window.localStorage.setItem(anahtar, String(deger));
      } catch (hata) {
        /* depolama kullanılamıyor; sessizce geç */
      }
    },
    okuJson: function (anahtar, varsayilan) {
      try {
        const metin = window.localStorage.getItem(anahtar);
        return metin === null ? varsayilan : JSON.parse(metin);
      } catch (hata) {
        return varsayilan;
      }
    },
    yazJson: function (anahtar, deger) {
      Depo.yaz(anahtar, JSON.stringify(deger));
    }
  };

  /** Telefonda kısa titreşim (destek yoksa sessizce geçer). */
  let titresimKapali = false;   // Ayarlar'dan kapatılabilir
  function titret(desen) {
    if (titresimKapali) return;
    try {
      if (navigator.vibrate) navigator.vibrate(desen);
    } catch (hata) {
      /* yoksay */
    }
  }

  const AZ_HAREKET = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ------------------------------------------------------------------------
  // GunlukTohum — Mulberry32 PRNG + UTC tarih tohumu
  // ------------------------------------------------------------------------
  class GunlukTohum {
    constructor(tohum) {
      this.tohum = tohum >>> 0;
      this.durum = tohum >>> 0;
    }

    /** Cihazın UTC tarihinden YYYYAAGG tam sayısı. */
    static bugununTohumu() {
      const t = new Date();
      return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    }

    /** Zen modu için rastgele tohum. */
    static rastgeleTohum() {
      return ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 4294967296)) >>> 0;
    }

    /** [0,1) aralığında deterministik sayı (Mulberry32). */
    sonraki() {
      this.durum = (this.durum + 0x6D2B79F5) | 0;
      let t = this.durum;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    aralik(alt, ust) {
      return alt + (ust - alt) * this.sonraki();
    }

    tamsayi(adet) {
      return Math.floor(this.sonraki() * adet);
    }
  }

  // ------------------------------------------------------------------------
  // TasUretici — tohumlu PRNG'den taş tanımları üretir
  // Her taş için PRNG'den HER ZAMAN aynı sayıda değer çekilir; böylece
  // günlük modda dizi herkes için birebir aynıdır.
  // ------------------------------------------------------------------------
  class TasUretici {
    constructor(rastgele) {
      this.rastgele = rastgele;
      this.sira = 0;
      this.darlik = 0;        // arcade: taşları baştan daraltır
      this.ozelCarpan = 1;    // arcade: özel taş sıklığı (0 = hiç)
    }

    uret() {
      const r = this.rastgele;
      const zorluk = sinirla(this.sira / 30 + this.darlik, 0, 1);
      const enDar = karistir(70, 54, zorluk);
      const enGenis = karistir(124, 98, zorluk);
      const tanim = {
        sira: this.sira,
        genislik: Math.round(r.aralik(enDar, enGenis)),
        yukseklik: Math.round(r.aralik(26, 44)),
        palet: r.tamsayi(TAS_PALETLERI.length),
        us: r.aralik(3.0, 4.6),
        baslangicFazi: r.aralik(0, Math.PI * 2),
        susTuru: r.tamsayi(3),               // 0: kiraz dalı, 1: yosun, 2: fener
        susYonu: r.sonraki() < 0.5 ? -1 : 1,
        bozulmaX: [],
        bozulmaY: [],
        benekler: [],
        damarlar: [],
        susTohumu: []
      };
      for (let i = 0; i < 16; i++) {
        tanim.bozulmaX.push(r.aralik(0.93, 1.0));
        tanim.bozulmaY.push(r.aralik(0.965, 1.0));
      }
      for (let i = 0; i < 14; i++) {
        tanim.benekler.push({
          x: r.aralik(-0.46, 0.46),
          y: r.aralik(-0.42, 0.42),
          yaricap: r.aralik(0.5, 1.7),
          saydamlik: r.aralik(0.08, 0.3),
          acik: r.sonraki() < 0.35
        });
      }
      for (let i = 0; i < 2; i++) {
        tanim.damarlar.push({
          y: r.aralik(-0.3, 0.3),
          egri: r.aralik(-0.22, 0.22),
          kalinlik: r.aralik(0.5, 1.3),
          saydamlik: r.aralik(0.1, 0.26)
        });
      }
      for (let i = 0; i < 10; i++) {
        tanim.susTohumu.push(r.sonraki());
      }
      // Özel taş ve rüzgâr zarları her taş için çekilir (dizi herkes için aynı kalsın)
      const turZari = r.sonraki();
      tanim.ruzgar = r.aralik(-1, 1);
      tanim.tur = 'sade';
      if (this.sira >= AYAR.OZEL_TAS_BASLANGICI && this.ozelCarpan > 0) {
        const zar = turZari / this.ozelCarpan;
        if (zar < 0.08) tanim.tur = 'agir';
        else if (zar < 0.16) tanim.tur = 'kaygan';
        else if (zar < 0.23) tanim.tur = 'genis';
      }
      if (tanim.tur === 'genis') {
        tanim.genislik = Math.min(150, Math.round(tanim.genislik * 1.4));
        tanim.yukseklik = Math.min(tanim.yukseklik, 26);
      }
      this.sira++;
      return tanim;
    }
  }

  // ------------------------------------------------------------------------
  // TasCizici — organik taş yolu, doku, gölge ve süslemeler
  // ------------------------------------------------------------------------
  class TasCizici {
    /** Taşın organik dış hattını (yerel koordinatlarda) yola ekler. */
    static yolOlustur(ctx, tanim) {
      const adet = tanim.bozulmaX.length;
      const yariG = tanim.genislik / 2 + 0.8;
      const yariY = tanim.yukseklik / 2 + 0.7;
      const kuvvet = 2 / tanim.us;
      const noktalar = [];
      for (let i = 0; i < adet; i++) {
        const aci = (i / adet) * Math.PI * 2;
        const c = Math.cos(aci);
        const s = Math.sin(aci);
        noktalar.push({
          x: yariG * Math.sign(c) * Math.pow(Math.abs(c), kuvvet) * tanim.bozulmaX[i],
          y: yariY * Math.sign(s) * Math.pow(Math.abs(s), kuvvet) * tanim.bozulmaY[i]
        });
      }
      ctx.beginPath();
      const son = noktalar[adet - 1];
      ctx.moveTo((son.x + noktalar[0].x) / 2, (son.y + noktalar[0].y) / 2);
      for (let i = 0; i < adet; i++) {
        const n = noktalar[i];
        const s2 = noktalar[(i + 1) % adet];
        ctx.quadraticCurveTo(n.x, n.y, (n.x + s2.x) / 2, (n.y + s2.y) / 2);
      }
      ctx.closePath();
    }

    /** Tohumlu değer gürültüsü (0..1); taşın dokusu her çizimde aynı kalır. */
    static gurultu(x, y, tohum) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const kose = function (i, k) {
        const s = Math.sin(i * 127.1 + k * 311.7 + tohum * 74.7) * 43758.5453;
        return s - Math.floor(s);
      };
      const ust = kose(xi, yi) + (kose(xi + 1, yi) - kose(xi, yi)) * u;
      const alt = kose(xi, yi + 1) + (kose(xi + 1, yi + 1) - kose(xi, yi + 1)) * u;
      return ust + (alt - ust) * v;
    }

    /** Katmanlı gürültü (0..1). */
    static katmanliGurultu(x, y, tohum, katman) {
      let toplam = 0;
      let genlik = 0.5;
      let olcu = 0;
      for (let i = 0; i < katman; i++) {
        toplam += TasCizici.gurultu(x, y, tohum + i * 13.3) * genlik;
        olcu += genlik;
        x *= 2.03;
        y *= 2.03;
        genlik *= 0.5;
      }
      return toplam / olcu;
    }

    /**
     * Taş yüzeyini hacimli bir cisim gibi aydınlatır: her piksel için yükseklik ve
     * yüzey normali hesaplanır; sol üstten gelen ışık, gökyüzü dolgusu, zeminden
     * yansıyan sıcak ışık, parlama ve kenar kararması uygulanır.
     */
    static yuzeyOlustur(tanim, palet, gen, yuk, olcek) {
      const tuval = document.createElement('canvas');
      tuval.width = gen;
      tuval.height = yuk;
      const ctx = tuval.getContext('2d');
      const veri = ctx.createImageData(gen, yuk);
      const p = veri.data;
      const a = tanim.genislik / 2 + 0.8;
      const b = tanim.yukseklik / 2 + 0.7;
      const us = tanim.us;
      const tohum = tanim.susTohumu[0] * 91 + tanim.susTohumu[1] * 17 + tanim.palet;
      const acik = hexCoz(palet.acik);
      const orta = hexCoz(palet.orta);
      const koyu = hexCoz(palet.koyu);
      const benek = hexCoz(palet.benek);
      const islak = tanim.tur === 'kaygan';
      const parlakUs = islak ? 60 : (tanim.tur === 'agir' ? 16 : 26);
      const parlakGuc = islak ? 0.85 : (tanim.tur === 'agir' ? 0.12 : 0.2);
      const puruz = islak ? 0.45 : 1;
      // Işık yönü (sol üst, izleyiciye doğru) ve yarı vektör
      const lx = 0.46, ly = -0.72, lz = 0.52;
      let hx = lx, hy = ly, hz = lz + 1;
      const hBoy = Math.sqrt(hx * hx + hy * hy + hz * hz);
      hx /= hBoy; hy /= hBoy; hz /= hBoy;

      // 1) Yükseklik alanı: yuvarlak gövde + iri ve ince pürüzler
      const yukseklik = new Float32Array(gen * yuk);
      const uzaklik = new Float32Array(gen * yuk);
      const derinlik = b * 1.05;
      for (let k = 0; k < yuk; k++) {
        const y = (k + 0.5) / olcek - yuk / olcek / 2;
        for (let i = 0; i < gen; i++) {
          const x = (i + 0.5) / olcek - gen / olcek / 2;
          const f = Math.pow(Math.abs(x / a), us) + Math.pow(Math.abs(y / b), us);
          const r = Math.min(1, Math.pow(f, 1 / us));
          const s = k * gen + i;
          uzaklik[s] = r;
          yukseklik[s] = derinlik * Math.sqrt(1 - r * r * 0.985) +
            (TasCizici.katmanliGurultu(x * 0.11, y * 0.11, tohum, 3) - 0.5) * 1.5 * puruz +
            (TasCizici.katmanliGurultu(x * 0.7, y * 0.7, tohum + 5, 2) - 0.5) * 0.2 * puruz;
        }
      }

      // 2) Aydınlatma
      for (let k = 0; k < yuk; k++) {
        const y = (k + 0.5) / olcek - yuk / olcek / 2;
        for (let i = 0; i < gen; i++) {
          const x = (i + 0.5) / olcek - gen / olcek / 2;
          const s = k * gen + i;
          const sol = yukseklik[s - (i > 0 ? 1 : 0)];
          const sag = yukseklik[s + (i < gen - 1 ? 1 : 0)];
          const ust = yukseklik[s - (k > 0 ? gen : 0)];
          const alt = yukseklik[s + (k < yuk - 1 ? gen : 0)];
          let nx = -(sag - sol) * olcek / 2;
          let ny = -(alt - ust) * olcek / 2;
          let nz = 1;
          const nBoy = Math.sqrt(nx * nx + ny * ny + 1);
          nx /= nBoy; ny /= nBoy; nz /= nBoy;

          // Doku rengi: iri lekeler, tortul damarlar, ince benekler
          const iri = TasCizici.katmanliGurultu(x * 0.05 + 9, y * 0.09 + 3, tohum + 21, 4);
          const ton = sinirla((iri - 0.5) * 2.4, -1, 1);
          const hedef = ton > 0 ? acik : koyu;
          const agirlik = Math.abs(ton) * 0.62;
          let kr = orta[0] + (hedef[0] - orta[0]) * agirlik;
          let kg = orta[1] + (hedef[1] - orta[1]) * agirlik;
          let kb = orta[2] + (hedef[2] - orta[2]) * agirlik;
          for (let d = 0; d < tanim.damarlar.length; d++) {
            const dm = tanim.damarlar[d];
            const egriY = (dm.y + dm.egri * (1 - (x / a) * (x / a))) * tanim.yukseklik + (iri - 0.5) * 7;
            const yakin = 1 - Math.abs(y - egriY) / (dm.kalinlik * 1.1);
            if (yakin > 0) {
              const guc = yakin * yakin * (3 - 2 * yakin) * (0.3 + dm.saydamlik * 1.4);
              kr += (246 - kr) * guc; kg += (242 - kg) * guc; kb += (236 - kb) * guc;
            }
          }
          const ince = TasCizici.gurultu(x * 2.3, y * 2.3, tohum + 40);
          if (ince > 0.8) {
            const guc = (ince - 0.8) * 2.6;
            kr += (benek[0] - kr) * guc; kg += (benek[1] - kg) * guc; kb += (benek[2] - kb) * guc;
          } else if (ince < 0.13) {
            const guc = (0.13 - ince) * 2.2;
            kr += (255 - kr) * guc; kg += (252 - kg) * guc; kb += (246 - kb) * guc;
          }

          const yayik = Math.max(0, nx * lx + ny * ly + nz * lz);
          const gok = 0.5 - 0.5 * ny;                       // yukarı bakan yüzey gökyüzünü görür
          const yansima = Math.max(0, ny) * 0.16;           // alttan dönen sıcak ışık
          const r = uzaklik[s];
          const kararma = 1 - 0.42 * Math.pow(r, 8) - 0.14 * Math.max(0, ny) * r;
          const parlak = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), parlakUs) * parlakGuc;
          const isikR = (0.30 + 0.32 * gok + 0.80 * yayik + yansima * 1.15) * kararma;
          const isikG = (0.31 + 0.33 * gok + 0.75 * yayik + yansima * 0.9) * kararma;
          const isikB = (0.35 + 0.38 * gok + 0.68 * yayik + yansima * 0.7) * kararma;
          const o = s * 4;
          p[o] = Math.min(255, kr * isikR + parlak * 255);
          p[o + 1] = Math.min(255, kg * isikG + parlak * 255);
          p[o + 2] = Math.min(255, kb * isikB + parlak * 250);
          p[o + 3] = 255;
        }
      }
      ctx.putImageData(veri, 0, 0);
      return tuval;
    }

    /** Sade tema: düz renk geçişli, çizim tadında taş görseli. */
    static gorselOlusturSade(tanim) {
      const olcek = AYAR.GORSEL_COZUNURLUK;
      const bosluk = 9;
      const g = tanim.genislik + bosluk * 2;
      const y = tanim.yukseklik + bosluk * 2;
      const tuval = document.createElement('canvas');
      tuval.width = Math.ceil(g * olcek);
      tuval.height = Math.ceil(y * olcek);
      const ctx = tuval.getContext('2d');
      const ozel = OZEL_TASLAR[tanim.tur];
      const palet = (ozel && ozel.palet) || PALET_SETLERI[etkinPaletSeti].paletler[tanim.palet];
      const yariG = tanim.genislik / 2;
      const yariY = tanim.yukseklik / 2;

      ctx.scale(olcek, olcek);
      ctx.translate(g / 2, y / 2);

      // Yumuşak temas gölgesi
      ctx.save();
      ctx.shadowColor = 'rgba(70, 48, 72, 0.38)';
      ctx.shadowBlur = 5 * olcek;
      ctx.shadowOffsetY = 2.2 * olcek;
      TasCizici.yolOlustur(ctx, tanim);
      ctx.fillStyle = palet.orta;
      ctx.fill();
      ctx.restore();

      // Gövde gradyanı
      TasCizici.yolOlustur(ctx, tanim);
      const govde = ctx.createLinearGradient(0, -yariY, 0, yariY);
      govde.addColorStop(0, palet.acik);
      govde.addColorStop(0.55, palet.orta);
      govde.addColorStop(1, palet.koyu);
      ctx.fillStyle = govde;
      ctx.fill();

      ctx.save();
      TasCizici.yolOlustur(ctx, tanim);
      ctx.clip();

      // Damarlar (tortul çizgiler)
      for (let i = 0; i < tanim.damarlar.length; i++) {
        const d = tanim.damarlar[i];
        ctx.beginPath();
        ctx.moveTo(-yariG - 2, d.y * tanim.yukseklik);
        ctx.quadraticCurveTo(0, (d.y + d.egri) * tanim.yukseklik, yariG + 2, (d.y - d.egri * 0.4) * tanim.yukseklik);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + d.saydamlik.toFixed(3) + ')';
        ctx.lineWidth = d.kalinlik;
        ctx.stroke();
      }

      // Benekler
      for (let i = 0; i < tanim.benekler.length; i++) {
        const b = tanim.benekler[i];
        ctx.beginPath();
        ctx.ellipse(b.x * tanim.genislik, b.y * tanim.yukseklik, b.yaricap * 1.3, b.yaricap, 0, 0, Math.PI * 2);
        ctx.globalAlpha = b.saydamlik;
        ctx.fillStyle = b.acik ? '#ffffff' : palet.benek;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Özel taş işaretleri
      if (tanim.tur === 'agir') {
        // Altın tamirli çatlak (kintsugi)
        const t = tanim.susTohumu;
        ctx.beginPath();
        ctx.moveTo(-yariG * (0.5 + t[0] * 0.3), -yariY - 2);
        ctx.lineTo(-yariG * 0.2 + t[1] * 6, -yariY * 0.2);
        ctx.lineTo(yariG * (0.05 + t[2] * 0.2), yariY * (0.1 + t[3] * 0.2));
        ctx.lineTo(yariG * (0.4 + t[4] * 0.3), yariY + 2);
        ctx.moveTo(-yariG * 0.2 + t[1] * 6, -yariY * 0.2);
        ctx.lineTo(-yariG * (0.55 + t[5] * 0.2), yariY * 0.5);
        ctx.strokeStyle = '#e6c467';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 244, 200, 0.7)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      } else if (tanim.tur === 'kaygan') {
        // Islak parlaklık şeritleri
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        for (let i = 0; i < 3; i++) {
          const sx = -yariG * 0.6 + i * yariG * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, -yariY - 2);
          ctx.lineTo(sx + 5 + i * 2, -yariY - 2);
          ctx.lineTo(sx - 9 + i * 2, yariY + 2);
          ctx.lineTo(sx - 14, yariY + 2);
          ctx.closePath();
          ctx.fill();
        }
      } else if (tanim.tur === 'genis') {
        // Yassı levha katman çizgileri
        ctx.strokeStyle = 'rgba(60, 48, 62, 0.22)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-yariG, -yariY * 0.25);
        ctx.lineTo(yariG, -yariY * 0.1);
        ctx.moveTo(-yariG, yariY * 0.35);
        ctx.lineTo(yariG, yariY * 0.45);
        ctx.stroke();
      }

      // Üst sol parlama
      const parlama = ctx.createRadialGradient(-yariG * 0.35, -yariY * 0.75, 0, -yariG * 0.35, -yariY * 0.75, tanim.genislik * 0.55);
      parlama.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      parlama.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = parlama;
      ctx.fillRect(-yariG - 4, -yariY - 4, tanim.genislik + 8, tanim.yukseklik + 8);

      // Alt kenar koyulaşması
      const altGolge = ctx.createLinearGradient(0, yariY * 0.2, 0, yariY + 1);
      altGolge.addColorStop(0, 'rgba(50, 36, 56, 0)');
      altGolge.addColorStop(1, 'rgba(50, 36, 56, 0.26)');
      ctx.fillStyle = altGolge;
      ctx.fillRect(-yariG - 4, -yariY - 4, tanim.genislik + 8, tanim.yukseklik + 8);
      ctx.restore();

      // İnce dış hat
      TasCizici.yolOlustur(ctx, tanim);
      ctx.strokeStyle = 'rgba(60, 48, 62, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      return { tuval: tuval, genislik: g, yukseklik: y };
    }

    /** Taşın görselini bir kez üretip önbelleğe alır (titreme olmaz, hızlı çizilir). */
    static gorselOlustur(tanim) {
      if (gorselTema === 'sade') return TasCizici.gorselOlusturSade(tanim);
      const olcek = AYAR.GORSEL_COZUNURLUK;
      const bosluk = 9;
      const g = tanim.genislik + bosluk * 2;
      const y = tanim.yukseklik + bosluk * 2;
      const tuval = document.createElement('canvas');
      tuval.width = Math.ceil(g * olcek);
      tuval.height = Math.ceil(y * olcek);
      const ctx = tuval.getContext('2d');
      const ozel = OZEL_TASLAR[tanim.tur];
      const palet = (ozel && ozel.palet) || PALET_SETLERI[etkinPaletSeti].paletler[tanim.palet];
      const yariG = tanim.genislik / 2;
      const yariY = tanim.yukseklik / 2;

      ctx.scale(olcek, olcek);
      ctx.translate(g / 2, y / 2);

      // Yumuşak temas gölgesi
      ctx.save();
      ctx.shadowColor = 'rgba(40, 28, 44, 0.5)';
      ctx.shadowBlur = 5 * olcek;
      ctx.shadowOffsetY = 2.6 * olcek;
      TasCizici.yolOlustur(ctx, tanim);
      ctx.fillStyle = palet.koyu;
      ctx.fill();
      ctx.restore();

      // Gövde: piksel piksel aydınlatılmış hacimli yüzey (ışık, doku, parlama)
      // Yüzey yarı çözünürlükte hesaplanıp yumuşatılarak büyütülür: taş gelirken oyun takılmasın
      const yuzeyOlcek = olcek / 2;
      const yuzey = TasCizici.yuzeyOlustur(tanim, palet, Math.ceil(g * yuzeyOlcek), Math.ceil(y * yuzeyOlcek), yuzeyOlcek);
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      TasCizici.yolOlustur(ctx, tanim);
      ctx.clip();
      ctx.drawImage(yuzey, -g / 2, -y / 2, g, y);

      // Özel taş işaretleri
      if (tanim.tur === 'agir') {
        // Altın tamirli çatlak (kintsugi)
        const t = tanim.susTohumu;
        ctx.beginPath();
        ctx.moveTo(-yariG * (0.5 + t[0] * 0.3), -yariY - 2);
        ctx.lineTo(-yariG * 0.2 + t[1] * 6, -yariY * 0.2);
        ctx.lineTo(yariG * (0.05 + t[2] * 0.2), yariY * (0.1 + t[3] * 0.2));
        ctx.lineTo(yariG * (0.4 + t[4] * 0.3), yariY + 2);
        ctx.moveTo(-yariG * 0.2 + t[1] * 6, -yariY * 0.2);
        ctx.lineTo(-yariG * (0.55 + t[5] * 0.2), yariY * 0.5);
        ctx.strokeStyle = '#e6c467';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 244, 200, 0.7)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      } else if (tanim.tur === 'kaygan') {
        // Islak parlaklık şeritleri
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        for (let i = 0; i < 3; i++) {
          const sx = -yariG * 0.6 + i * yariG * 0.5;
          ctx.beginPath();
          ctx.moveTo(sx, -yariY - 2);
          ctx.lineTo(sx + 5 + i * 2, -yariY - 2);
          ctx.lineTo(sx - 9 + i * 2, yariY + 2);
          ctx.lineTo(sx - 14, yariY + 2);
          ctx.closePath();
          ctx.fill();
        }
      } else if (tanim.tur === 'genis') {
        // Yassı levha katman çizgileri
        ctx.strokeStyle = 'rgba(60, 48, 62, 0.22)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-yariG, -yariY * 0.25);
        ctx.lineTo(yariG, -yariY * 0.1);
        ctx.moveTo(-yariG, yariY * 0.35);
        ctx.lineTo(yariG, yariY * 0.45);
        ctx.stroke();
      }

      ctx.restore();

      // Kenarda ince koyu geçiş: taş arka plandan kopuk durmasın
      TasCizici.yolOlustur(ctx, tanim);
      ctx.strokeStyle = 'rgba(30, 22, 34, 0.16)';
      ctx.lineWidth = 0.5;
      ctx.stroke();

      return { tuval: tuval, genislik: g, yukseklik: y };
    }

    /** Taşı dünya koordinatlarında çizer. */
    static tasCiz(ctx, tas) {
      const konum = tas.govde.position;
      ctx.save();
      ctx.translate(konum.x, konum.y);
      ctx.rotate(tas.govde.angle);
      ctx.drawImage(tas.gorsel.tuval, -tas.gorsel.genislik / 2, -tas.gorsel.yukseklik / 2, tas.gorsel.genislik, tas.gorsel.yukseklik);
      ctx.restore();
    }

    /** Kusursuz denge süslemesini çizer (büyüme animasyonlu). */
    /**
     * Süslerin (kiraz dalı, fener) rüzgârla eğilmesi: dünya koordinatında açı.
     * Sabit eğim + rüzgâr şiddetiyle büyüyen titrek salınım. tohum: her süsün kendi fazı.
     */
    static ruzgarEgimi(zaman, tohum) {
      if (!isFinite(zaman)) return 0;   // menü süsleri gibi zamansız çizimler
      tohum = tohum || 0;
      const r = TasCizici.ruzgar || 0;
      const s = Math.abs(r);
      return r * 0.32 + Math.sin(zaman * (0.004 + s * 0.006) + tohum * 6.28) * (0.025 + s * 0.12);
    }

    /** Taşın üst yüzeyine yumuşak kenarlı kar örtüsü. */
    static karCiz(ctx, tas, saydamlik) {
      const p = tas.govde.position;
      const g = tas.tanim.genislik;
      const h = tas.tanim.yukseklik;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(tas.govde.angle);
      ctx.globalAlpha = saydamlik * 0.92;
      ctx.fillStyle = '#fbfdff';
      ctx.beginPath();
      ctx.moveTo(-g * 0.4, -h / 2 + 2.5);
      ctx.quadraticCurveTo(-g * 0.36, -h / 2 - 3.2, -g * 0.15, -h / 2 - 2.6);
      ctx.quadraticCurveTo(0, -h / 2 - 4, g * 0.18, -h / 2 - 2.8);
      ctx.quadraticCurveTo(g * 0.38, -h / 2 - 3, g * 0.41, -h / 2 + 2.2);
      // Alt kenar: yer yer sarkan dalgalı çizgi
      ctx.quadraticCurveTo(g * 0.28, -h / 2 + 4.2, g * 0.16, -h / 2 + 2);
      ctx.quadraticCurveTo(g * 0.05, -h / 2 + 5, -g * 0.08, -h / 2 + 2.4);
      ctx.quadraticCurveTo(-g * 0.24, -h / 2 + 4.6, -g * 0.4, -h / 2 + 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = saydamlik * 0.35;
      ctx.fillStyle = '#c9d8ee';
      ctx.fillRect(-g * 0.36, -h / 2 + 1.6, g * 0.72, 0.9);
      ctx.restore();
    }

    static susCiz(ctx, tas, zaman) {
      if (tas.sus === null || tas.sus === undefined) return;
      const buyume = yumusakGecis((zaman - tas.susZamani) / 650);
      if (buyume <= 0) return;
      const konum = tas.govde.position;
      ctx.save();
      ctx.translate(konum.x, konum.y);
      ctx.rotate(tas.govde.angle);
      if (tas.sus === 0) TasCizici.kirazDaliCiz(ctx, tas.tanim, buyume, zaman);
      else if (tas.sus === 1) TasCizici.yosunCiz(ctx, tas.tanim, buyume);
      else TasCizici.fenerCiz(ctx, tas.tanim, buyume, zaman);
      ctx.restore();
    }

    static cicekCiz(ctx, x, y, yaricap, donus) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(donus);
      for (let i = 0; i < 5; i++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -yaricap * 0.62, yaricap * 0.46, yaricap * 0.62, 0, 0, Math.PI * 2);
        const tac = ctx.createLinearGradient(0, 0, 0, -yaricap * 1.24);
        // Çiçek rengi mevsime uyar: ilkbahar pembe, yaz beyaz-krem, sonbahar bakır, kış beyaz
        const renk = MEVSIM_CICEK_RENKLERI[TasCizici.mevsim || 0];
        tac.addColorStop(0, renk[0]);
        tac.addColorStop(0.45, i % 2 === 0 ? renk[1] : renk[2]);
        tac.addColorStop(1, renk[3]);
        ctx.fillStyle = gorselTema === 'sade' ? (i % 2 === 0 ? renk[1] : renk[2]) : tac;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, yaricap * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = '#f7d774';
      ctx.fill();
      ctx.restore();
    }

    static kirazDaliCiz(ctx, tanim, buyume, zaman) {
      const yon = tanim.susYonu;
      const t = tanim.susTohumu;
      const kokX = yon * (tanim.genislik / 2 - 5);
      const kokY = -tanim.yukseklik / 2 + 4;
      ctx.translate(kokX, kokY);
      ctx.rotate(TasCizici.ruzgarEgimi(zaman, t[0]));
      ctx.scale(buyume, buyume);
      const ucX = yon * (20 + t[0] * 8);
      const ucY = -(9 + t[1] * 7);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#6b4a3a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(yon * 14, 3, ucX, ucY);
      ctx.stroke();
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(yon * 11, -1);
      ctx.quadraticCurveTo(yon * 15, -8, yon * (12 + t[2] * 5), -(13 + t[3] * 4));
      ctx.stroke();
      TasCizici.cicekCiz(ctx, ucX, ucY, 4.0, t[4] * 6);
      TasCizici.cicekCiz(ctx, yon * (12 + t[2] * 5), -(13 + t[3] * 4), 3.4, t[5] * 6);
      TasCizici.cicekCiz(ctx, yon * 9, 0.5, 3.0, t[6] * 6);
      TasCizici.cicekCiz(ctx, yon * (16 + t[7] * 3), -3 - t[8] * 2, 2.7, t[9] * 6);
      // Tomurcuklar
      ctx.fillStyle = '#ff9fbc';
      ctx.beginPath();
      ctx.arc(yon * 5, -0.5, 1.3, 0, Math.PI * 2);
      ctx.arc(ucX + yon * 3, ucY - 3, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    /** Tek yosun öbeği: üstü ışık alan, altı gölgede kalan küçük bir yastık. */
    static yosunObegi(ctx, x, y, rx, ry, renk) {
      if (rx <= 0.05 || ry <= 0.05) return;
      renk = mevsimeBoya(renk, 'yosun');   // yazın koyu yeşil, sonbaharda pas, kışın kırağı
      if (gorselTema === 'sade') {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = renk;
        ctx.fill();
        return;
      }
      const dolgu = ctx.createRadialGradient(x + rx * 0.3, y - ry * 0.45, 0, x, y, Math.max(rx, ry) * 1.05);
      dolgu.addColorStop(0, hexKaristir(renk, '#eef7c8', 0.5));
      dolgu.addColorStop(0.5, renk);
      dolgu.addColorStop(1, hexKaristir(renk, '#1f3320', 0.55));
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = dolgu;
      ctx.fill();
    }

    static yosunCiz(ctx, tanim, buyume) {
      const yon = tanim.susYonu;
      const t = tanim.susTohumu;
      const yariG = tanim.genislik / 2;
      const yariY = tanim.yukseklik / 2;
      const yesiller = ['#6f9a52', '#86b060', '#5d8746', '#9cc474'];
      const adet = 9;
      for (let i = 0; i < adet; i++) {
        const oran = i / (adet - 1);
        const x = yon * (yariG - 5 - oran * tanim.genislik * 0.52);
        const y = -yariY + 1.2 + t[i % 10] * 1.6;
        const yaricap = (3.2 + t[(i + 3) % 10] * 2.6) * buyume * (1 - oran * 0.35);
        TasCizici.yosunObegi(ctx, x, y, yaricap, yaricap * 0.58, yesiller[i % yesiller.length]);
      }
      // Yan yüzden sarkan yosun
      for (let i = 0; i < 4; i++) {
        const yaricap = (2.6 - i * 0.4) * buyume;
        TasCizici.yosunObegi(ctx, yon * (yariG - 2.5 - t[i] * 1.5), -yariY + 4 + i * 3.6, yaricap, yaricap * 1.15, yesiller[(i + 1) % yesiller.length]);
      }
      // Açık renk parıltı noktaları (kışın kırağı gibi beyaz)
      ctx.fillStyle = mevsimAgirliklari[3] > 0.5 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(214, 240, 170, 0.75)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(yon * (yariG - 7 - t[(i + 5) % 10] * tanim.genislik * 0.45), -yariY + 0.6 + t[i] * 1.2, 0.8 * buyume, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    static fenerCiz(ctx, tanim, buyume, zaman) {
      const yon = tanim.susYonu;
      const kokX = yon * (tanim.genislik / 2 - 2);
      const kokY = -tanim.yukseklik * 0.18;
      ctx.translate(kokX, kokY);
      ctx.rotate(TasCizici.ruzgarEgimi(zaman, tanim.susTohumu[1]) * 0.6);
      ctx.scale(buyume, buyume);
      // Askı dalı
      ctx.strokeStyle = '#5c4636';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(yon * 7, -1, yon * 12, -4);
      ctx.stroke();
      // İp
      ctx.strokeStyle = 'rgba(80, 60, 50, 0.8)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(yon * 11, -3.6);
      ctx.lineTo(yon * 11, 0.5);
      ctx.stroke();
      const fx = yon * 11;
      // Işık halesi
      const nabiz = 0.75 + 0.25 * Math.sin(zaman / 420 + tanim.baslangicFazi);
      const hale = ctx.createRadialGradient(fx, 8, 0, fx, 8, 17);
      hale.addColorStop(0, 'rgba(255, 214, 130, ' + (0.5 * nabiz).toFixed(3) + ')');
      hale.addColorStop(1, 'rgba(255, 214, 130, 0)');
      ctx.fillStyle = hale;
      ctx.beginPath();
      ctx.arc(fx, 8, 17, 0, Math.PI * 2);
      ctx.fill();
      // Çatı
      ctx.fillStyle = '#6c6670';
      ctx.beginPath();
      ctx.moveTo(fx - 7.5, 4);
      ctx.quadraticCurveTo(fx - 3, 2.6, fx, 0.2);
      ctx.quadraticCurveTo(fx + 3, 2.6, fx + 7.5, 4);
      ctx.lineTo(fx + 6, 5.2);
      ctx.lineTo(fx - 6, 5.2);
      ctx.closePath();
      ctx.fill();
      // Işık kutusu
      ctx.fillStyle = '#857f89';
      ctx.fillRect(fx - 4.4, 5.2, 8.8, 7.6);
      ctx.fillStyle = 'rgba(255, 221, 150, ' + (0.8 + 0.2 * nabiz).toFixed(3) + ')';
      ctx.fillRect(fx - 2.8, 6.4, 5.6, 5.2);
      ctx.fillStyle = '#857f89';
      ctx.fillRect(fx - 0.4, 6.4, 0.8, 5.2);
      // Taban
      ctx.fillStyle = '#6c6670';
      ctx.fillRect(fx - 5.6, 12.8, 11.2, 1.8);
    }
  }

  // ------------------------------------------------------------------------
  // ParcacikSistemi — yaprak, kıvılcım, toz ve halka efektleri (dünya koord.)
  // ------------------------------------------------------------------------
  class ParcacikSistemi {
    constructor() {
      this.parcaciklar = [];
      this.halkalar = [];
    }

    temizle() {
      this.parcaciklar.length = 0;
      this.halkalar.length = 0;
    }

    kusursuzPatlama(x, y, genislik) {
      const renkler = ['#ffc4d6', '#ffb1c8', '#ffe2a8', '#ffffff', '#f7d774'];
      for (let i = 0; i < 26; i++) {
        const aci = -Math.PI * Math.random();
        const hiz = 0.04 + Math.random() * 0.14;
        this.parcaciklar.push({
          tur: i % 3 === 0 ? 'kivilcim' : 'yaprak',
          x: x + (Math.random() - 0.5) * genislik * 0.8,
          y: y,
          hizX: Math.cos(aci) * hiz,
          hizY: Math.sin(aci) * hiz - 0.04,
          omur: 0,
          azamiOmur: 700 + Math.random() * 700,
          boyut: 2 + Math.random() * 2.6,
          donus: Math.random() * 6.28,
          donusHizi: (Math.random() - 0.5) * 0.01,
          renk: renkler[i % renkler.length]
        });
      }
      this.halkalar.push({ x: x, y: y, omur: 0, azamiOmur: 650, yaricap: genislik * 0.45 });
    }

    toz(x, y, siddet) {
      const adet = Math.min(7, 2 + Math.floor(siddet * 6));
      for (let i = 0; i < adet; i++) {
        this.parcaciklar.push({
          tur: 'toz',
          x: x + (Math.random() - 0.5) * 10,
          y: y,
          hizX: (Math.random() - 0.5) * 0.09,
          hizY: -Math.random() * 0.035,
          omur: 0,
          azamiOmur: 380 + Math.random() * 320,
          boyut: 1.6 + Math.random() * 2.4,
          donus: 0,
          donusHizi: 0,
          renk: '#cfc4c0'
        });
      }
    }

    guncelle(dt) {
      for (let i = this.parcaciklar.length - 1; i >= 0; i--) {
        const p = this.parcaciklar[i];
        p.omur += dt;
        if (p.omur >= p.azamiOmur) {
          this.parcaciklar.splice(i, 1);
          continue;
        }
        const yercekimi = p.tur === 'toz' ? 0.00002 : 0.00016;
        p.hizY += yercekimi * dt;
        p.hizX *= 0.992;
        p.x += p.hizX * dt;
        p.y += p.hizY * dt;
        p.donus += p.donusHizi * dt;
      }
      for (let i = this.halkalar.length - 1; i >= 0; i--) {
        const h = this.halkalar[i];
        h.omur += dt;
        if (h.omur >= h.azamiOmur) this.halkalar.splice(i, 1);
      }
    }

    ciz(ctx) {
      for (let i = 0; i < this.halkalar.length; i++) {
        const h = this.halkalar[i];
        const oran = h.omur / h.azamiOmur;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.yaricap * (0.6 + oran * 1.5), h.yaricap * (0.2 + oran * 0.5), 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 226, 168, ' + (0.8 * (1 - oran)).toFixed(3) + ')';
        ctx.lineWidth = 2.2 * (1 - oran) + 0.4;
        ctx.stroke();
      }
      for (let i = 0; i < this.parcaciklar.length; i++) {
        const p = this.parcaciklar[i];
        const oran = p.omur / p.azamiOmur;
        ctx.save();
        ctx.globalAlpha = (p.tur === 'toz' ? 0.5 : 1) * (1 - oran);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.donus);
        ctx.fillStyle = p.renk;
        ctx.beginPath();
        if (p.tur === 'yaprak') {
          ctx.ellipse(0, 0, p.boyut, p.boyut * 0.55, 0, 0, Math.PI * 2);
        } else if (p.tur === 'kivilcim') {
          ctx.arc(0, 0, p.boyut * 0.5 * (1 - oran * 0.5), 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0, p.boyut * (1 + oran), 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ------------------------------------------------------------------------
  // ArkaPlan — gün doğumu, dağ silüetleri (paralaks) ve sakura yaprakları
  // Buradaki rastgelelik tamamen kozmetiktir; oyun PRNG'sini TÜKETMEZ.
  // ------------------------------------------------------------------------
  class ArkaPlan {
    constructor() {
      const susRastgele = new GunlukTohum(90210); // sabit, yalnızca görünüm için
      this.dagKatmanlari = [];
      const katmanAyarlari = [
        { paralaks: 0.05, taban: 0.6, genlik: 0.13, ust: '#cdbfe0', alt: '#ecdfee' },
        { paralaks: 0.09, taban: 0.69, genlik: 0.11, ust: '#b3a6d2', alt: '#e3d4e8' },
        { paralaks: 0.15, taban: 0.79, genlik: 0.09, ust: '#9388bd', alt: '#d6c6e0' }
      ];
      for (let i = 0; i < katmanAyarlari.length; i++) {
        const dalgalar = [];
        for (let k = 0; k < 5; k++) {
          dalgalar.push({
            frekans: (0.7 + susRastgele.sonraki() * 1.1) * (k + 1),
            faz: susRastgele.sonraki() * Math.PI * 2,
            genlik: 1 / (k + 1.2)
          });
        }
        this.dagKatmanlari.push({ ayar: katmanAyarlari[i], dalgalar: dalgalar });
      }
      this.bulutlar = [];
      for (let i = 0; i < 4; i++) {
        this.bulutlar.push({
          x: susRastgele.sonraki(),
          y: 0.12 + susRastgele.sonraki() * 0.3,
          genislik: 0.3 + susRastgele.sonraki() * 0.3,
          hiz: 0.000004 + susRastgele.sonraki() * 0.000006
        });
      }
      // Kombo coşkusu: hedef kombo, yumuşatılmış seviye ve kusursuz bırakış parlaması
      this.hedefKombo = 0;
      this.komboSeviye = 0;
      this.parlama = 0;
      this.solma = 0;    // kombo bozulunca kısa süreli soğuk solma
      this.ruzgar = 0;   // -1..1: yaprakları sürükler
      this.ruzgarYumusak = 0;   // ekrana yansıyan rüzgâr: ani değişimler birkaç yüz ms'de oturur
      // Mevsim: 0 ilkbahar, 1 yaz, 2 sonbahar, 3 kış. Ağırlıklar geçişte yumuşakça kayar.
      this.mevsim = 0;
      this.mevsimAgirlik = [1, 0, 0, 0];
      this.sisSeritleri = [];
      for (let i = 0; i < 5; i++) this.sisSeritleri.push({ x: Math.random() * 1.6 - 0.3, y: 0.22 + i * 0.13 + Math.random() * 0.05, en: 0.55 + Math.random() * 0.35, boy: 0.035 + Math.random() * 0.03, hiz: 0.7 + Math.random() * 0.6 });
      this.ruzgarCizgileri = [];
      for (let i = 0; i < 9; i++) this.ruzgarCizgileri.push({ x: Math.random(), y: 0.12 + Math.random() * 0.8, uzunluk: 0.12 + Math.random() * 0.16, hiz: 0.8 + Math.random() * 0.6, faz: Math.random() * 6.28 });
      // Süs zamanı (ms): ışın dönüşü, kuş kanadı, yıldız ve ışık zerresi titreşimi
      this.sure = 0;
      // Yükseldikçe beliren yıldızlar
      this.yildizlar = [];
      for (let i = 0; i < 46; i++) {
        this.yildizlar.push({
          x: susRastgele.sonraki(),
          y: susRastgele.sonraki() * 0.5,
          boyut: 0.5 + susRastgele.sonraki() * 1.1,
          faz: susRastgele.sonraki() * 6.28,
          hiz: 0.0008 + susRastgele.sonraki() * 0.0016
        });
      }
      // Uzakta süzülen turna sürüsü
      this.kuslar = [];
      for (let i = 0; i < 6; i++) {
        this.kuslar.push({
          x: -0.1 - i * 0.045 - susRastgele.sonraki() * 0.02,
          y: 0.24 + (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.014,
          boyut: 5 + susRastgele.sonraki() * 2,
          faz: susRastgele.sonraki() * 6.28
        });
      }
      // Havada asılı ışık zerreleri (ateş böceği gibi)
      this.zerreler = [];
      for (let i = 0; i < 16; i++) {
        this.zerreler.push({
          x: Math.random(),
          y: Math.random(),
          boyut: 1.2 + Math.random() * 1.6,
          faz: Math.random() * 6.28,
          hiz: 0.0009 + Math.random() * 0.0012,
          yukselme: 0.000006 + Math.random() * 0.00001
        });
      }
      this.yapraklar = [];
      // İlk 22 yaprak her zaman süzülür; kalanı kombo yükseldikçe katılır
      for (let i = 0; i < 58; i++) {
        this.yapraklar.push(this.yaprakOlustur(true));
      }
    }

    /** Oyun her karede güncel komboyu bildirir; artışta ekran parlar. */
    komboAyarla(kombo, parlamasiz) {
      if (!parlamasiz && kombo > this.hedefKombo) this.parlama = 1;
      this.hedefKombo = kombo;
    }

    /** Kombo bozuldu: ekran bir an soğuk bir tona solar. */
    komboKirildi() {
      this.solma = 1;
    }

    /** Tema ağırlıkları (0..1): altın saat (3+), alacakaranlık (6+), gece ve kuzey ışıkları (9+). */
    temaAgirliklari() {
      const s = this.komboSeviye;
      return {
        altin: yumusakGecis((s - 2) / 1.5),
        alaca: yumusakGecis((s - 5) / 1.5),
        gece: yumusakGecis((s - 8) / 1.5)
      };
    }

    /** Bir rengi geçerli kombo temalarına göre boyar. */
    temaRengi(hex, anahtar, sira, agirlik, guc) {
      let renk = hexKaristir(hex, sira === null ? KOMBO_TEMALARI.altin[anahtar] : KOMBO_TEMALARI.altin[anahtar][sira], agirlik.altin * guc);
      renk = hexKaristir(renk, sira === null ? KOMBO_TEMALARI.alaca[anahtar] : KOMBO_TEMALARI.alaca[anahtar][sira], agirlik.alaca * guc);
      return hexKaristir(renk, sira === null ? KOMBO_TEMALARI.gece[anahtar] : KOMBO_TEMALARI.gece[anahtar][sira], agirlik.gece * guc);
    }

    /** Görünen yaprak sayısı: kombo yükseldikçe çiçek yağmuru yoğunlaşır. */
    etkinYaprakSayisi() {
      // Rüzgâr esince daha çok yaprak savrulur
      const ruzgarEki = Math.round(Math.abs(this.ruzgarYumusak) * 26);
      return Math.min(this.yapraklar.length, 22 + ruzgarEki + Math.round(sinirla(this.komboSeviye - 1, 0, 9) * 4));
    }

    /** Kuzey ışıkları: dalgalanan üç ışık perdesi. */
    kuzeyIsiklariCiz(ctx, g, y, guc) {
      const perdeler = [
        { renk: '120, 255, 200', taban: 0.1, hiz: 0.00021, faz: 0 },
        { renk: '150, 200, 255', taban: 0.17, hiz: 0.00016, faz: 2.1 },
        { renk: '225, 150, 255', taban: 0.24, hiz: 0.00026, faz: 4.2 }
      ];
      // Her sütun aynı birim gradyanı kullanır; dalga, sütunun üst kenarını ve boyunu oynatır
      const adim = Math.max(5, g / 56);
      for (let i = 0; i < perdeler.length; i++) {
        const pr = perdeler[i];
        const dolgu = ctx.createLinearGradient(0, 0, 0, 1);
        dolgu.addColorStop(0, 'rgba(' + pr.renk + ', 0)');
        dolgu.addColorStop(0.35, 'rgba(' + pr.renk + ', ' + (0.34 * guc).toFixed(3) + ')');
        dolgu.addColorStop(1, 'rgba(' + pr.renk + ', 0)');
        ctx.fillStyle = dolgu;
        for (let x = 0; x < g; x += adim) {
          const u = x / g;
          const dalga = Math.sin(u * 5 + this.sure * pr.hiz * 6 + pr.faz) * 0.03 + Math.sin(u * 11 - this.sure * pr.hiz * 4 + pr.faz) * 0.012;
          const boy = y * (0.24 + 0.07 * Math.sin(u * 17 + this.sure * pr.hiz * 9 + pr.faz));
          ctx.save();
          ctx.translate(x, y * (pr.taban + dalga));
          ctx.scale(1, boy);
          ctx.fillRect(0, 0, adim + 0.6, 1);
          ctx.restore();
        }
      }
    }

    /** Mevsimi değiştirir; anlik ise geçiş beklenmez (oyun başı, canlanma). */
    mevsimAyarla(mevsim, anlik) {
      this.mevsim = mevsim;
      if (anlik) {
        for (let i = 0; i < 4; i++) this.mevsimAgirlik[i] = i === mevsim ? 1 : 0;
        for (let i = 0; i < this.yapraklar.length; i++) this.yapraklar[i].tur = mevsim;
      }
    }

    /** Yeni doğan yaprağın türü: mevsim geçişinde eski ve yeni tür bir süre karışık düşer. */
    yaprakTuruSec() {
      let r = Math.random();
      for (let i = 0; i < 4; i++) {
        r -= this.mevsimAgirlik[i];
        if (r <= 0) return i;
      }
      return this.mevsim;
    }

    yaprakOlustur(rastgeleYukseklik) {
      return {
        tur: this.mevsimAgirlik ? this.yaprakTuruSec() : 0,
        x: Math.random() * 1.2 - 0.1,
        y: rastgeleYukseklik ? Math.random() : -0.05,
        boyut: 3 + Math.random() * 3.5,
        dusmeHizi: 0.000028 + Math.random() * 0.00004,
        suruklenme: 0.000012 + Math.random() * 0.00003,
        salinimFazi: Math.random() * 6.28,
        salinimHizi: 0.0008 + Math.random() * 0.0012,
        donus: Math.random() * 6.28,
        donusHizi: (Math.random() - 0.5) * 0.003,
        saydamlik: 0.45 + Math.random() * 0.4
      };
    }

    guncelle(dt) {
      this.ruzgarYumusak += (this.ruzgar - this.ruzgarYumusak) * (1 - Math.exp(-dt / 450));
      // Mevsim ağırlıkları ~2 saniyede yeni mevsime kayar
      const mk = 1 - Math.exp(-dt / 900);
      for (let i = 0; i < 4; i++) {
        this.mevsimAgirlik[i] += ((i === this.mevsim ? 1 : 0) - this.mevsimAgirlik[i]) * mk;
      }
      mevsimAgirliklari = this.mevsimAgirlik;
      const r = this.ruzgarYumusak;
      const ruzgarSiddeti = Math.abs(r);
      for (let i = 0; i < this.yapraklar.length; i++) {
        const y = this.yapraklar[i];
        y.salinimFazi += y.salinimHizi * (1 + ruzgarSiddeti * 2) * dt;
        // Sert rüzgârda yaprak daha yatay uçar: düşüş yavaşlar, yanal hız artar
        y.y += y.dusmeHizi * (y.tur === 3 ? 0.65 : 1) * (1 - ruzgarSiddeti * 0.45) * dt;
        y.x += (y.suruklenme * (1 - ruzgarSiddeti) + Math.sin(y.salinimFazi) * 0.00004 + r * (0.00045 + y.dusmeHizi * 12)) * dt;
        y.donus += (y.donusHizi + r * 0.004) * dt;
        if (y.x < -0.14) {
          // Rüzgâr sola sürükledi: sağ kenardan yeniden girsin
          y.x = 1.1;
          y.y = Math.random() * 0.9;
        } else if (y.x > 1.12 && r > 0.15) {
          // Sağa esen rüzgâr: sol kenardan yeniden girsin
          y.x = -0.1;
          y.y = Math.random() * 0.9;
        } else if (y.y > 1.06 || y.x > 1.12) {
          this.yapraklar[i] = this.yaprakOlustur(false);
        }
      }
      for (let i = 0; i < this.sisSeritleri.length; i++) {
        const sis = this.sisSeritleri[i];
        sis.x += r * sis.hiz * 0.00045 * dt;
        if (sis.x - sis.en / 2 > 1.05) sis.x = -sis.en / 2 - 0.05;
        if (sis.x + sis.en / 2 < -0.05) sis.x = 1 + sis.en / 2 + 0.05;
      }
      for (let i = 0; i < this.ruzgarCizgileri.length; i++) {
        const c = this.ruzgarCizgileri[i];
        c.x += r * c.hiz * 0.0011 * dt;
        c.faz += dt * 0.004;
        if (c.x > 1.3) { c.x = -0.3; c.y = 0.12 + Math.random() * 0.8; }
        if (c.x < -0.3) { c.x = 1.3; c.y = 0.12 + Math.random() * 0.8; }
      }
      for (let i = 0; i < this.bulutlar.length; i++) {
        const b = this.bulutlar[i];
        b.x += b.hiz * dt;
        if (b.x - b.genislik > 1.1) b.x = -b.genislik - 0.1;
      }
      this.sure += dt;
      // Kombo seviyesi hedefe yumuşakça yaklaşır (yükselirken hızlı, sönerken ağır)
      const yaklasma = this.hedefKombo > this.komboSeviye ? 500 : 1400;
      this.komboSeviye += (this.hedefKombo - this.komboSeviye) * (1 - Math.exp(-dt / yaklasma));
      this.parlama = Math.max(0, this.parlama - dt / 550);
      this.solma = Math.max(0, this.solma - dt / 800);
      // Turnalar: sürü ekranı geçince bir süre sonra soldan yeniden girer
      let enGeri = Infinity;
      for (let i = 0; i < this.kuslar.length; i++) {
        this.kuslar[i].x += 0.000022 * dt;
        if (this.kuslar[i].x < enGeri) enGeri = this.kuslar[i].x;
      }
      if (enGeri > 1.15) {
        const yeniY = 0.16 + Math.random() * 0.2;
        for (let i = 0; i < this.kuslar.length; i++) {
          this.kuslar[i].x -= 1.9;
          this.kuslar[i].y = yeniY + (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.014;
        }
      }
      for (let i = 0; i < this.zerreler.length; i++) {
        const z = this.zerreler[i];
        z.y -= z.yukselme * dt;
        z.x += Math.sin(this.sure * z.hiz * 0.4 + z.faz) * 0.00002 * dt;
        if (z.y < -0.03) {
          z.y = 1.03;
          z.x = Math.random();
        }
      }
    }

    /** Verilen dağ katmanının u (0..1) konumundaki sırt yüksekliği (ekran y). */
    sirtYuksekligi(katman, u, tabanY, y) {
      let deger = 0;
      for (let k = 0; k < katman.dalgalar.length; k++) {
        const d = katman.dalgalar[k];
        deger += Math.sin(u * d.frekans * Math.PI * 2 + d.faz) * d.genlik;
      }
      return tabanY - (deger * 0.5 + 0.55) * y * katman.ayar.genlik;
    }

    /** Dağ sırtında küçük pagoda silüeti. */
    pagodaCiz(ctx, x, tabanY, boy, renk) {
      const en = boy * 0.5;
      ctx.fillStyle = renk;
      ctx.beginPath();
      ctx.rect(x - en * 0.16, tabanY - boy * 0.82, en * 0.32, boy * 0.9);
      for (let kat = 0; kat < 3; kat++) {
        const katY = tabanY - boy * (0.2 + kat * 0.24);
        const katEn = en * (1 - kat * 0.22);
        ctx.moveTo(x - katEn * 0.62, katY);
        ctx.quadraticCurveTo(x - katEn * 0.3, katY - boy * 0.02, x - katEn * 0.2, katY - boy * 0.1);
        ctx.lineTo(x + katEn * 0.2, katY - boy * 0.1);
        ctx.quadraticCurveTo(x + katEn * 0.3, katY - boy * 0.02, x + katEn * 0.62, katY);
        ctx.closePath();
      }
      ctx.rect(x - boy * 0.012, tabanY - boy * 1.02, boy * 0.024, boy * 0.22);
      ctx.fill();
    }

    /**
     * Dağ yamaçları için döşenebilir kabartma dokusu (bir kez üretilir).
     * Sırtlı gürültüden bir yükseklik alanı kurulur ve sağdaki güneşe göre aydınlatılır;
     * orta gri etkisizdir, açık tonlar ışık alan, koyu tonlar gölgede kalan yüzlerdir.
     */
    kabartmaDokusu() {
      if (this.kabartma) return this.kabartma;
      const boy = 320;
      const tuval = document.createElement('canvas');
      tuval.width = boy;
      tuval.height = boy;
      const ctx = tuval.getContext('2d');
      const veri = ctx.createImageData(boy, boy);
      const p = veri.data;
      // Köşe değerleri yatayda periyot, dikeyde periyot/2 ile sarılır: doku ek yeri olmadan döşenir
      const kose = function (i, k, periyot, tohum) {
        const dikey = periyot / 2;
        const s = Math.sin(((i % periyot) + periyot) % periyot * 127.1 + ((k % dikey) + dikey) % dikey * 311.7 + tohum) * 43758.5453;
        return s - Math.floor(s);
      };
      const gurultu = function (x, y, periyot, tohum) {
        const xi = Math.floor(x), yi = Math.floor(y);
        const xf = x - xi, yf = y - yi;
        const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
        const a = kose(xi, yi, periyot, tohum), b = kose(xi + 1, yi, periyot, tohum);
        const c = kose(xi, yi + 1, periyot, tohum), d = kose(xi + 1, yi + 1, periyot, tohum);
        return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v;
      };
      const yukseklik = new Float32Array(boy * boy);
      for (let k = 0; k < boy; k++) {
        for (let i = 0; i < boy; i++) {
          let toplam = 0, genlik = 1, periyot = 6;
          for (let o = 0; o < 5; o++) {
            // Yatayda sık, dikeyde seyrek: yamaçtan aşağı inen oluklar
            const n = gurultu(i / boy * periyot, k / boy * periyot * 0.5, periyot, 3.1 + o * 7.7);
            toplam += (1 - Math.abs(2 * n - 1)) * genlik;
            genlik *= 0.5;
            periyot *= 2;
          }
          yukseklik[k * boy + i] = toplam;
        }
      }
      for (let k = 0; k < boy; k++) {
        for (let i = 0; i < boy; i++) {
          const sol = yukseklik[k * boy + (i + boy - 1) % boy];
          const sag = yukseklik[k * boy + (i + 1) % boy];
          const ust = yukseklik[((k + boy - 1) % boy) * boy + i];
          const alt = yukseklik[((k + 1) % boy) * boy + i];
          const ton = sinirla(0.5 + (sag - sol) * 3.4 + (alt - ust) * 1.6, 0, 1);
          const o = (k * boy + i) * 4;
          p[o] = p[o + 1] = p[o + 2] = Math.round(ton * 255);
          p[o + 3] = 255;
        }
      }
      ctx.putImageData(veri, 0, 0);
      this.kabartma = tuval;
      return tuval;
    }

    /** Dağ sırtında çam silüeti. */
    camCiz(ctx, x, tabanY, boy, renk) {
      ctx.fillStyle = renk;
      ctx.beginPath();
      ctx.rect(x - boy * 0.03, tabanY - boy * 0.3, boy * 0.06, boy * 0.36);
      for (let kat = 0; kat < 3; kat++) {
        const katY = tabanY - boy * (0.22 + kat * 0.22);
        const katEn = boy * (0.3 - kat * 0.07);
        ctx.moveTo(x - katEn, katY);
        ctx.lineTo(x, katY - boy * 0.36);
        ctx.lineTo(x + katEn, katY);
        ctx.closePath();
      }
      ctx.fill();
    }

    /** Gökyüzü, güneş, bulutlar ve dağlar (ekran koordinatlarında). */
    ciz(ctx, g, y, kamera, olcek) {
      const irtifa = sinirla(-kamera.y / 3200, 0, 1);
      const gok = ctx.createLinearGradient(0, 0, 0, y);
      const agirlik = this.temaAgirliklari();
      gok.addColorStop(0, this.temaRengi(hexKaristir('#b9d2f3', '#8ea4dd', irtifa), 'gok', 0, agirlik, 0.85));
      gok.addColorStop(0.38, this.temaRengi(hexKaristir('#e9d3ea', '#c7c2ec', irtifa), 'gok', 1, agirlik, 0.85));
      gok.addColorStop(0.68, this.temaRengi(hexKaristir('#ffdcc9', '#f6d3dc', irtifa), 'gok', 2, agirlik, 0.85));
      gok.addColorStop(1, this.temaRengi(hexKaristir('#fff0d8', '#ffe6d6', irtifa), 'gok', 3, agirlik, 0.85));
      ctx.fillStyle = gok;
      ctx.fillRect(0, 0, g, y);

      if (agirlik.gece > 0.01) this.kuzeyIsiklariCiz(ctx, g, y, agirlik.gece);

      // Yıldızlar: kule yükseldikçe belirir ve göz kırpar
      const yildizGucu = Math.max(irtifa * 1.4, agirlik.alaca * 0.7 + agirlik.gece * 0.5);
      if (yildizGucu > 0.04) {
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < this.yildizlar.length; i++) {
          const yl = this.yildizlar[i];
          const parilti = 0.55 + 0.45 * Math.sin(this.sure * yl.hiz + yl.faz);
          ctx.globalAlpha = sinirla(yildizGucu, 0, 1) * parilti * (1 - yl.y * 1.6);
          ctx.beginPath();
          ctx.arc(yl.x * g, yl.y * y, yl.boyut * g / AYAR.DUNYA_GENISLIK, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Paralaks kayması: kamera yükseldikçe ufuk yavaşça aşağı iner
      const kayma = (-kamera.y - 180) * olcek;

      // Güneş
      const gunesX = g * 0.7;
      const gunesY = y * 0.56 + kayma * 0.03;
      const gunesYaricap = g * 0.11;
      const hale = ctx.createRadialGradient(gunesX, gunesY, gunesYaricap * 0.3, gunesX, gunesY, gunesYaricap * 5);
      hale.addColorStop(0, 'rgba(255, 244, 214, 0.9)');
      hale.addColorStop(0.25, 'rgba(255, 226, 190, 0.42)');
      hale.addColorStop(1, 'rgba(255, 226, 190, 0)');
      ctx.fillStyle = hale;
      ctx.fillRect(0, 0, g, y);

      // Yavaşça dönen güneş ışınları
      const isinBoyu = g * 1.05;
      const isinDolgu = ctx.createRadialGradient(gunesX, gunesY, gunesYaricap, gunesX, gunesY, isinBoyu);
      // Kombo yükseldikçe ışınlar güçlenir
      isinDolgu.addColorStop(0, 'rgba(255, 244, 214, ' + (0.2 + 0.3 * sinirla(this.komboSeviye / 5, 0, 1)).toFixed(3) + ')');
      isinDolgu.addColorStop(1, 'rgba(255, 244, 214, 0)');
      ctx.fillStyle = isinDolgu;
      const isinDonusu = this.sure * 0.000025;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const aci = isinDonusu + (i / 12) * Math.PI * 2;
        const yarim = 0.055 + 0.03 * Math.sin(this.sure * 0.0004 + i * 1.7);
        ctx.moveTo(gunesX, gunesY);
        ctx.lineTo(gunesX + Math.cos(aci - yarim) * isinBoyu, gunesY + Math.sin(aci - yarim) * isinBoyu);
        ctx.lineTo(gunesX + Math.cos(aci + yarim) * isinBoyu, gunesY + Math.sin(aci + yarim) * isinBoyu);
        ctx.closePath();
      }
      ctx.fill();

      ctx.beginPath();
      ctx.arc(gunesX, gunesY, gunesYaricap, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 248, 228, 0.95)';
      ctx.fill();

      // Bulutlar
      for (let i = 0; i < this.bulutlar.length; i++) {
        const b = this.bulutlar[i];
        const bx = b.x * g;
        const by = b.y * y + kayma * 0.02;
        const bg = b.genislik * g;
        const bulut = ctx.createRadialGradient(bx, by, 0, bx, by, bg * 0.5);
        bulut.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
        bulut.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(1, 0.16);
        ctx.translate(-bx, -by);
        ctx.fillStyle = bulut;
        ctx.beginPath();
        ctx.arc(bx, by, bg * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Turna sürüsü (kanat çırpan ince silüetler)
      ctx.strokeStyle = 'rgba(86, 74, 112, 0.5)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1, g / 300);
      ctx.beginPath();
      for (let i = 0; i < this.kuslar.length; i++) {
        const ks = this.kuslar[i];
        if (ks.x < -0.05 || ks.x > 1.05) continue;
        const kx = ks.x * g;
        const ky = ks.y * y + kayma * 0.02 + Math.sin(this.sure * 0.0011 + ks.faz) * y * 0.004;
        const kb = ks.boyut * g / AYAR.DUNYA_GENISLIK;
        const kanat = Math.sin(this.sure * 0.007 + ks.faz) * kb * 0.55;
        ctx.moveTo(kx - kb, ky - kanat);
        ctx.quadraticCurveTo(kx - kb * 0.4, ky - kanat * 0.2 - kb * 0.15, kx, ky);
        ctx.quadraticCurveTo(kx + kb * 0.4, ky - kanat * 0.2 - kb * 0.15, kx + kb, ky - kanat);
      }
      ctx.stroke();

      // Dağ katmanları
      const adim = Math.max(3, g / 90);
      for (let i = 0; i < this.dagKatmanlari.length; i++) {
        const katman = this.dagKatmanlari[i];
        const ayar = katman.ayar;
        const tabanY = y * ayar.taban + kayma * ayar.paralaks;
        if (tabanY - y * ayar.genlik * 1.6 > y) continue;
        // Sırt üzerindeki silüetler: orta katmanda pagoda, ön katmanda çamlar
        if (i === 1) {
          this.pagodaCiz(ctx, g * 0.2, this.sirtYuksekligi(katman, 0.2, tabanY, y) + y * 0.004, y * 0.07, mevsimeBoya(this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5), 'dag'));
        } else if (i === 2) {
          const camlar = [0.06, 0.11, 0.86, 0.92, 0.97];
          for (let c = 0; c < camlar.length; c++) {
            const boy = y * (0.034 + (c % 3) * 0.008);
            this.camCiz(ctx, g * camlar[c], this.sirtYuksekligi(katman, camlar[c], tabanY, y) + y * 0.004, boy, mevsimeBoya(this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5), 'cam'));
          }
        }
        let enUst = y;
        const sirtNoktalari = [];
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= g + adim; x += adim) {
          const u = x / g;
          let deger = 0;
          for (let k = 0; k < katman.dalgalar.length; k++) {
            const d = katman.dalgalar[k];
            deger += Math.sin(u * d.frekans * Math.PI * 2 + d.faz) * d.genlik;
          }
          const sirt = tabanY - (deger * 0.5 + 0.55) * y * ayar.genlik;
          if (sirt < enUst) enUst = sirt;
          sirtNoktalari.push(x, sirt);
          ctx.lineTo(x, sirt);
        }
        ctx.lineTo(g, y);
        ctx.closePath();
        const dolgu = ctx.createLinearGradient(0, enUst, 0, Math.max(enUst + 1, tabanY + y * 0.16));
        dolgu.addColorStop(0, mevsimeBoya(this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5), 'dag'));
        dolgu.addColorStop(1, mevsimeBoya(this.temaRengi(ayar.alt, 'dag', null, agirlik, 0.28), 'dag'));
        ctx.fillStyle = dolgu;
        ctx.fill();

        if (gorselTema === 'sade') continue;
        // Kabartma: yamaçlara ışık ve gölge veren kaya dokusu (uzak katmanda pus yüzünden soluk)
        const doku = this.kabartmaDokusu();
        const karo = Math.round(g * (0.7 + i * 0.25));
        ctx.save();
        ctx.clip();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = 0.26 + i * 0.14;
        const baslaX = -Math.round(((i * 0.37) % 1) * karo);
        for (let ky = Math.round(tabanY) - Math.ceil((tabanY - enUst) / karo) * karo; ky < y; ky += karo) {
          for (let kx = baslaX; kx < g; kx += karo) {
            ctx.drawImage(doku, kx, ky, karo, karo);
          }
        }
        ctx.restore();

        // Sırt ışığı: güneş arkadan vurduğu için tepe çizgisi ince bir ışıkla parlar
        const sirtIsigi = ctx.createLinearGradient(0, 0, g, 0);
        sirtIsigi.addColorStop(0, 'rgba(255, 240, 220, 0.05)');
        sirtIsigi.addColorStop(0.7, 'rgba(255, 240, 220, ' + (0.5 - i * 0.12).toFixed(2) + ')');
        sirtIsigi.addColorStop(1, 'rgba(255, 240, 220, 0.18)');
        ctx.strokeStyle = sirtIsigi;
        ctx.lineWidth = Math.max(1, g / 300);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let n = 0; n < sirtNoktalari.length; n += 2) {
          if (n === 0) ctx.moveTo(sirtNoktalari[n], sirtNoktalari[n + 1] + ctx.lineWidth / 2);
          else ctx.lineTo(sirtNoktalari[n], sirtNoktalari[n + 1] + ctx.lineWidth / 2);
        }
        ctx.stroke();
        // Kış: sırtlarda kalın, yumuşak kar çizgisi (karlı zirveler)
        const karGucu = mevsimAgirliklari[3];
        if (karGucu > 0.02) {
          ctx.save();
          ctx.globalAlpha = karGucu * (0.85 - i * 0.12);
          ctx.strokeStyle = '#f7faff';
          ctx.lineWidth = Math.max(2, g / 70) * (1 - i * 0.2);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let n = 0; n < sirtNoktalari.length; n += 2) {
            const yy = sirtNoktalari[n + 1] + ctx.lineWidth * 0.45;
            if (n === 0) ctx.moveTo(sirtNoktalari[n], yy);
            else ctx.lineTo(sirtNoktalari[n], yy);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Mevsim tonu: yaz sıcak yeşil, sonbahar bakır, kış soğuk ve soluk
      const ma = this.mevsimAgirlik;
      if (ma[1] > 0.01) {
        ctx.fillStyle = 'rgba(160, 210, 120, ' + (0.3 * ma[1]).toFixed(3) + ')';
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillRect(0, 0, g, y);
      }
      if (ma[2] > 0.01) {
        ctx.fillStyle = 'rgba(230, 118, 46, ' + (0.45 * ma[2]).toFixed(3) + ')';
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillRect(0, 0, g, y);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (ma[1] > 0.01) {
        // Yaz: dağ eteklerine taze yeşil bir pus
        const yaz = ctx.createLinearGradient(0, y * 0.4, 0, y);
        yaz.addColorStop(0, 'rgba(170, 214, 140, 0)');
        yaz.addColorStop(1, 'rgba(150, 200, 118, ' + (0.32 * ma[1]).toFixed(3) + ')');
        ctx.fillStyle = yaz;
        ctx.fillRect(0, y * 0.4, g, y * 0.6);
      }
      if (ma[3] > 0.01) {
        // Kış: soğuk mavi-beyaz pus; dağlar karla örtülmüş gibi açılır
        const kis = ctx.createLinearGradient(0, 0, 0, y);
        kis.addColorStop(0, 'rgba(226, 236, 250, ' + (0.18 * ma[3]).toFixed(3) + ')');
        kis.addColorStop(1, 'rgba(244, 248, 255, ' + (0.42 * ma[3]).toFixed(3) + ')');
        ctx.fillStyle = kis;
        ctx.fillRect(0, 0, g, y);
      }

      // Alt sis
      const sisUst = y * 0.72 + kayma * 0.15;
      if (sisUst < y) {
        const sis = ctx.createLinearGradient(0, sisUst, 0, y);
        sis.addColorStop(0, 'rgba(255, 244, 236, 0)');
        sis.addColorStop(1, 'rgba(255, 244, 236, 0.7)');
        ctx.fillStyle = sis;
        ctx.fillRect(0, sisUst, g, y - sisUst);
      }
    }

    /** Süzülen sakura yaprakları (ön plan, ekran koordinatlarında). */
    yapraklariCiz(ctx, g, y) {
      const birim = g / AYAR.DUNYA_GENISLIK;
      // Işık zerreleri: yumuşak hale + parlak çekirdek
      for (let i = 0; i < this.zerreler.length; i++) {
        const z = this.zerreler[i];
        const parilti = 0.5 + 0.5 * Math.sin(this.sure * z.hiz + z.faz);
        const zx = z.x * g;
        const zy = z.y * y;
        const zb = z.boyut * birim * (1 + sinirla(this.komboSeviye / 6, 0, 1) * 0.8);
        ctx.globalAlpha = 0.16 * parilti;
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(zx, zy, zb * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.25 + 0.6 * parilti;
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath();
        ctx.arc(zx, zy, zb * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Kusursuz bırakışta ekranı yıkayan sıcak parlama
      if (this.parlama > 0.01) {
        const isik = ctx.createRadialGradient(g / 2, y * 0.5, 0, g / 2, y * 0.5, Math.max(g, y) * 0.75);
        const guc = this.parlama * this.parlama * (0.16 + 0.14 * sinirla(this.komboSeviye / 8, 0, 1));
        isik.addColorStop(0, 'rgba(255, 246, 214, ' + guc.toFixed(3) + ')');
        isik.addColorStop(1, 'rgba(255, 214, 226, ' + (guc * 0.35).toFixed(3) + ')');
        ctx.fillStyle = isik;
        ctx.fillRect(0, 0, g, y);
      }
      if (this.solma > 0.01) {
        ctx.fillStyle = 'rgba(96, 108, 138, ' + (0.22 * this.solma * this.solma).toFixed(3) + ')';
        ctx.fillRect(0, 0, g, y);
      }
      // Sis şeritleri: rüzgârla yatay akan uzun, yumuşak bulutçuklar. Önde koyu (yoğun) uç,
      // arkada incelen kuyruk: akış yönü tek bakışta okunur.
      const siddet = Math.abs(this.ruzgarYumusak);
      if (siddet > 0.04) {
        const yonIsareti = this.ruzgarYumusak < 0 ? -1 : 1;
        for (let i = 0; i < this.sisSeritleri.length; i++) {
          const sis = this.sisSeritleri[i];
          const sx = sis.x * g;
          const sy = sis.y * y;
          const en = sis.en * g;
          const boy = sis.boy * y * (0.8 + siddet * 0.5);
          const bas = sx + yonIsareti * en / 2;   // önde giden uç
          const kuyruk = sx - yonIsareti * en / 2;
          const dolgu = ctx.createLinearGradient(kuyruk, 0, bas, 0);
          const a = Math.min(1, siddet * 1.5) * 0.3;
          dolgu.addColorStop(0, 'rgba(255, 255, 255, 0)');
          dolgu.addColorStop(0.7, 'rgba(255, 255, 255, ' + (a * 0.8).toFixed(3) + ')');
          dolgu.addColorStop(0.92, 'rgba(255, 255, 255, ' + a.toFixed(3) + ')');
          dolgu.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = dolgu;
          ctx.beginPath();
          ctx.ellipse(sx, sy, en / 2, boy / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Rüzgâr çizgileri: ince, soluk, esme yönünde kayan hava akımları
      if (siddet > 0.05) {
        const sayi = Math.min(this.ruzgarCizgileri.length, 2 + Math.round(siddet * 7));
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, birim * 0.9);
        for (let i = 0; i < sayi; i++) {
          const c = this.ruzgarCizgileri[i];
          const bas = c.x * g;
          const boy = c.uzunluk * g * (0.6 + siddet * 0.6) * (this.ruzgarYumusak < 0 ? -1 : 1);
          const cy = c.y * y;
          const dalga = 4 * birim;
          ctx.globalAlpha = sinirla(siddet * 1.4, 0, 1) * 0.32 * (0.6 + 0.4 * Math.sin(c.faz));
          ctx.beginPath();
          ctx.moveTo(bas, cy);
          ctx.bezierCurveTo(bas + boy * 0.33, cy - dalga, bas + boy * 0.66, cy + dalga, bas + boy, cy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      const etkin = this.etkinYaprakSayisi();
      for (let i = 0; i < etkin; i++) {
        const yp = this.yapraklar[i];
        const boyut = yp.boyut * birim;
        ctx.save();
        ctx.translate(yp.x * g, yp.y * y);
        // Sert rüzgârda yaprak, uçtuğu yöne doğru yatar (sivri ucu önde)
        const yatis = Math.min(1, siddet * 1.4);
        ctx.rotate(yp.donus * (1 - yatis) + (this.ruzgarYumusak < 0 ? -Math.PI / 2 : Math.PI / 2) * yatis + Math.sin(yp.salinimFazi) * 0.4 * yatis);
        ctx.scale(1, 0.55 + 0.45 * Math.cos(yp.salinimFazi));
        ctx.globalAlpha = yp.saydamlik;
        const tur = yp.tur || 0;
        if (tur === 3) {
          // Kar tanesi: yumuşak beyaz nokta
          ctx.globalAlpha = Math.min(1, yp.saydamlik + 0.3);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, boyut * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }
        const buyukluk = tur === 2 ? 1.3 : (tur === 1 ? 1.15 : 1);
        const b2 = boyut * buyukluk;
        ctx.beginPath();
        ctx.moveTo(0, -b2);
        ctx.quadraticCurveTo(b2 * (tur === 0 ? 0.9 : 0.75), -b2 * 0.2, 0, b2);
        ctx.quadraticCurveTo(-b2 * (tur === 0 ? 0.9 : 0.75), -b2 * 0.2, 0, -b2);
        ctx.fillStyle = MEVSIM_YAPRAK_RENKLERI[tur][i % 3];
        ctx.fill();
        if (tur !== 0) {
          // Yaprak damarı
          ctx.strokeStyle = 'rgba(80, 60, 40, 0.25)';
          ctx.lineWidth = Math.max(0.6, b2 * 0.08);
          ctx.beginPath();
          ctx.moveTo(0, -b2 * 0.8);
          ctx.lineTo(0, b2 * 0.9);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // ------------------------------------------------------------------------
  // SesMotoru — Web Audio ile prosedürel sesler (dosya yok)
  // ------------------------------------------------------------------------
  class SesMotoru {
    constructor() {
      this.baglam = null;
      this.anaKazanc = null;
      this.gurultuTamponu = null;
      this.kapali = Depo.oku(AYAR.DEPO_SES, '0') === '1';
      this.sonCarpismaZamani = -1;
      this.notaYolu = null;
      this.sonrakiNota = 1800;   // ms: bir sonraki tek notaya kalan süre
    }

    /** İlk kullanıcı hareketinde çağrılır: AudioContext oluşturur / sürdürür. */
    baslat() {
      if (!this.baglam) {
        const Sinif = window.AudioContext || window.webkitAudioContext;
        if (!Sinif) return;
        try {
          this.baglam = new Sinif();
        } catch (hata) {
          this.baglam = null;
          return;
        }
        const c = this.baglam;
        this.anaKazanc = c.createGain();
        this.anaKazanc.gain.value = this.kapali ? 0 : 0.9;
        const sikistirici = c.createDynamicsCompressor();
        this.anaKazanc.connect(sikistirici);
        sikistirici.connect(c.destination);
        // Beyaz gürültü tamponu (çarpışma sesi için)
        const uzunluk = Math.floor(c.sampleRate * 0.4);
        this.gurultuTamponu = c.createBuffer(1, uzunluk, c.sampleRate);
        const veri = this.gurultuTamponu.getChannelData(0);
        for (let i = 0; i < uzunluk; i++) veri[i] = Math.random() * 2 - 1;
        this.fonuKur();
      }
      // 'suspended' yanında iOS'un 'interrupted' durumu da sürdürülür
      if (this.baglam.state !== 'running' && this.baglam.state !== 'closed' && this.baglam.resume) {
        const soz = this.baglam.resume();
        if (soz && soz.catch) soz.catch(function () { /* yoksay */ });
      }
    }

    hazirMi() {
      return !!this.baglam && !this.kapali && this.baglam.state === 'running';
    }

    /**
     * Fon müziği: yankılı yol üzerinden çalınan seyrek, yumuşak pentatonik notalar.
     * Sürekli çalan bir dem (uğultu) bilinçli olarak yok: küçük hoparlörlerde
     * parazit gibi duyuluyordu.
     */
    fonuKur() {
      const c = this.baglam;
      // Tek notalar için yankı yolu
      this.notaYolu = c.createGain();
      this.notaYolu.gain.value = 1;
      const gecikme = c.createDelay(1);
      gecikme.delayTime.value = 0.42;
      const geriBesleme = c.createGain();
      geriBesleme.gain.value = 0.36;
      const yankiKazanc = c.createGain();
      yankiKazanc.gain.value = 0.5;
      this.notaYolu.connect(this.anaKazanc);
      this.notaYolu.connect(gecikme);
      gecikme.connect(geriBesleme);
      geriBesleme.connect(gecikme);
      gecikme.connect(yankiKazanc);
      yankiKazanc.connect(this.anaKazanc);
    }

    /** Her karede çağrılır: seyrek notalar çalar; kombo yükseldikçe notalar biraz sıklaşır. */
    /**
     * Rüzgâr uğultusu: döngüsel gürültü → bant geçiren süzgeç → kazanç. Şiddet büyüdükçe
     * ses belirgin biçimde yükselir ve tizleşir; ruzgarGuncelle her karede ani esintiler ekler.
     */
    ruzgarAyarla(ruzgar) {
      this.ruzgarHedefi = Math.min(1, Math.abs(ruzgar || 0));
      if (!this.baglam || this.ruzgarKaynagi || this.ruzgarHedefi === 0) return;
      const c = this.baglam;
      const uzunluk = Math.floor(c.sampleRate * 3);
      const tampon = c.createBuffer(1, uzunluk, c.sampleRate);
      const veri = tampon.getChannelData(0);
      // Pembe gürültüye yakın (yumuşak) uğultu
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < uzunluk; i++) {
        const beyaz = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + beyaz * 0.029591;
        b1 = 0.985 * b1 + beyaz * 0.032534;
        b2 = 0.95 * b2 + beyaz * 0.048056;
        veri[i] = (b0 + b1 + b2 + beyaz * 0.03) * 2.2;
      }
      const kaynak = c.createBufferSource();
      kaynak.buffer = tampon;
      kaynak.loop = true;
      this.ruzgarSuzgeci = c.createBiquadFilter();
      this.ruzgarSuzgeci.type = 'bandpass';
      this.ruzgarSuzgeci.frequency.value = 400;
      this.ruzgarSuzgeci.Q.value = 0.8;
      this.ruzgarKazanci = c.createGain();
      this.ruzgarKazanci.gain.value = 0;
      kaynak.connect(this.ruzgarSuzgeci);
      this.ruzgarSuzgeci.connect(this.ruzgarKazanci);
      this.ruzgarKazanci.connect(this.anaKazanc);
      kaynak.start();
      this.ruzgarKaynagi = kaynak;
      this.ruzgarSeviyesi = 0;
      this.esintiFazi = 0;
    }

    ruzgarGuncelle(dt) {
      if (!this.ruzgarKaynagi || !this.baglam) return;
      const hedef = this.ruzgarHedefi || 0;
      this.ruzgarSeviyesi += (hedef - this.ruzgarSeviyesi) * (1 - Math.exp(-dt / 700));
      const s = this.ruzgarSeviyesi;
      this.esintiFazi += dt * (0.0011 + s * 0.0016);
      // İki farklı hızdaki dalganın toplamı: düzensiz esinti
      const esinti = 0.5 + 0.3 * Math.sin(this.esintiFazi) + 0.2 * Math.sin(this.esintiFazi * 2.7 + 1.3);
      // Hafif rüzgâr fısıltı, sert rüzgâr belirgin uğultu (şiddetin karesiyle büyür)
      const ses = s < 0.01 ? 0 : (0.05 + s * s * 0.9) * (0.55 + 0.45 * esinti);
      const t = this.baglam.currentTime;
      this.ruzgarKazanci.gain.setTargetAtTime(ses, t, 0.08);
      this.ruzgarSuzgeci.frequency.setTargetAtTime(300 + s * 700 + esinti * s * 500, t, 0.1);
    }

    fonGuncelle(dt, seviye) {
      if (!this.baglam || !this.notaYolu || this.baglam.state !== 'running') return;
      const c = this.baglam;
      this.sonrakiNota -= dt;
      if (this.sonrakiNota > 0) return;
      this.sonrakiNota = Math.max(1500, 2800 + Math.random() * 4200 - seviye * 160);
      if (this.kapali) return;
      const dizi = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
      let frekans = dizi[Math.floor(Math.random() * dizi.length)];
      if (Math.random() < 0.3) frekans /= 2;
      const t = c.currentTime;
      const tel = c.createOscillator();
      tel.type = 'sine';
      tel.frequency.value = frekans;
      const ust = c.createOscillator();
      ust.type = 'sine';
      ust.frequency.value = frekans * 2.003;
      const ustKazanc = c.createGain();
      ustKazanc.gain.value = 0.12;
      const zarf = c.createGain();
      zarf.gain.setValueAtTime(0.0001, t);
      zarf.gain.linearRampToValueAtTime(0.045, t + 0.03);
      zarf.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      tel.connect(zarf);
      ust.connect(ustKazanc);
      ustKazanc.connect(zarf);
      zarf.connect(this.notaYolu);
      tel.start(t);
      ust.start(t);
      tel.stop(t + 2.5);
      ust.stop(t + 2.5);
    }

    /** Sekme gizlenince müzik arkada çalmasın. */
    duraklat() {
      if (this.baglam && this.baglam.state === 'running' && this.baglam.suspend) {
        const soz = this.baglam.suspend();
        if (soz && soz.catch) soz.catch(function () { /* yoksay */ });
      }
    }

    sessizAyarla(kapali) {
      this.kapali = kapali;
      Depo.yaz(AYAR.DEPO_SES, kapali ? '1' : '0');
      if (this.baglam && this.anaKazanc) {
        this.anaKazanc.gain.setTargetAtTime(kapali ? 0 : 0.9, this.baglam.currentTime, 0.03);
      }
    }

    /** Tok taş/seramik çarpışması: filtreli gürültü patlaması + alçak sinüs. */
    carpisma(hiz) {
      if (!this.hazirMi()) return;
      const c = this.baglam;
      const t = c.currentTime;
      if (t - this.sonCarpismaZamani < 0.07) return; // hız sınırlaması
      this.sonCarpismaZamani = t;
      const siddet = sinirla((hiz - 1) / 11, 0.06, 1);

      const kaynak = c.createBufferSource();
      kaynak.buffer = this.gurultuTamponu;
      kaynak.playbackRate.value = 0.7 + Math.random() * 0.5;
      const bant = c.createBiquadFilter();
      bant.type = 'bandpass';
      bant.frequency.value = 650 + Math.random() * 500;
      bant.Q.value = 1.1;
      const alcak = c.createBiquadFilter();
      alcak.type = 'lowpass';
      alcak.frequency.value = 2200;
      const gurultuKazanc = c.createGain();
      gurultuKazanc.gain.setValueAtTime(0.0001, t);
      gurultuKazanc.gain.linearRampToValueAtTime(0.6 * siddet, t + 0.004);
      gurultuKazanc.gain.exponentialRampToValueAtTime(0.0001, t + 0.1 + 0.07 * siddet);
      kaynak.connect(bant);
      bant.connect(alcak);
      alcak.connect(gurultuKazanc);
      gurultuKazanc.connect(this.anaKazanc);
      kaynak.start(t);
      kaynak.stop(t + 0.25);

      const govde = c.createOscillator();
      govde.type = 'sine';
      govde.frequency.setValueAtTime(135 + Math.random() * 20, t);
      govde.frequency.exponentialRampToValueAtTime(60, t + 0.15);
      const govdeKazanc = c.createGain();
      govdeKazanc.gain.setValueAtTime(0.0001, t);
      govdeKazanc.gain.linearRampToValueAtTime(0.75 * siddet, t + 0.006);
      govdeKazanc.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      govde.connect(govdeKazanc);
      govdeKazanc.connect(this.anaKazanc);
      govde.start(t);
      govde.stop(t + 0.25);

      const tik = c.createOscillator();
      tik.type = 'triangle';
      tik.frequency.value = 1200 + Math.random() * 450;
      const tikKazanc = c.createGain();
      tikKazanc.gain.setValueAtTime(0.0001, t);
      tikKazanc.gain.linearRampToValueAtTime(0.1 * siddet, t + 0.002);
      tikKazanc.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      tik.connect(tikKazanc);
      tikKazanc.connect(this.anaKazanc);
      tik.start(t);
      tik.stop(t + 0.06);
    }

    /** Tibet çanağı: uyumsuz kısmi sesler, yavaş sönüm, hafif vuru; kombo ile pes→tiz. */
    canak(kombo) {
      if (!this.hazirMi()) return;
      const c = this.baglam;
      const t = c.currentTime;
      const pentatonik = [0, 2, 4, 7, 9];
      const adim = sinirla(kombo - 1, 0, 14);
      const yariTon = pentatonik[adim % 5] + 12 * Math.floor(adim / 5);
      const temel = 196 * Math.pow(2, yariTon / 12);
      const kismiler = [
        { oran: 1.0, kazanc: 0.5, sure: 5.5 },
        { oran: 2.71, kazanc: 0.24, sure: 4.0 },
        { oran: 5.15, kazanc: 0.11, sure: 2.6 },
        { oran: 8.3, kazanc: 0.05, sure: 1.5 }
      ];
      const cikis = c.createGain();
      cikis.gain.value = 0.26;
      cikis.connect(this.anaKazanc);
      for (let i = 0; i < kismiler.length; i++) {
        const k = kismiler[i];
        const frekans = temel * k.oran;
        if (frekans > 9000) continue;
        const vuru = 0.6 + i * 0.45; // iki osilatör arası fark → hafif vuru (beating)
        const zarf = c.createGain();
        zarf.gain.setValueAtTime(0.0001, t);
        zarf.gain.linearRampToValueAtTime(k.kazanc, t + 0.02);
        zarf.gain.exponentialRampToValueAtTime(0.0001, t + k.sure);
        zarf.connect(cikis);
        for (let j = 0; j < 2; j++) {
          const osilator = c.createOscillator();
          osilator.type = 'sine';
          osilator.frequency.value = frekans + (j === 0 ? -vuru / 2 : vuru / 2);
          osilator.connect(zarf);
          osilator.start(t);
          osilator.stop(t + k.sure + 0.1);
        }
      }
      // Tokmağın yumuşak vuruşu
      const vurus = c.createBufferSource();
      vurus.buffer = this.gurultuTamponu;
      const vurusFiltre = c.createBiquadFilter();
      vurusFiltre.type = 'bandpass';
      vurusFiltre.frequency.value = Math.min(6000, temel * 2.71);
      vurusFiltre.Q.value = 3;
      const vurusKazanc = c.createGain();
      vurusKazanc.gain.setValueAtTime(0.12, t);
      vurusKazanc.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      vurus.connect(vurusFiltre);
      vurusFiltre.connect(vurusKazanc);
      vurusKazanc.connect(this.anaKazanc);
      vurus.start(t);
      vurus.stop(t + 0.12);
    }

    /** Kule devrildiğinde derin, kısa bir gong. */
    dusus() {
      if (!this.hazirMi()) return;
      const c = this.baglam;
      const t = c.currentTime;
      const frekanslar = [98, 99.4, 147.5];
      for (let i = 0; i < frekanslar.length; i++) {
        const osilator = c.createOscillator();
        osilator.type = 'sine';
        osilator.frequency.setValueAtTime(frekanslar[i], t);
        osilator.frequency.exponentialRampToValueAtTime(frekanslar[i] * 0.6, t + 1.4);
        const kazanc = c.createGain();
        kazanc.gain.setValueAtTime(0.0001, t);
        kazanc.gain.linearRampToValueAtTime(i === 2 ? 0.08 : 0.22, t + 0.02);
        kazanc.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        osilator.connect(kazanc);
        kazanc.connect(this.anaKazanc);
        osilator.start(t);
        osilator.stop(t + 1.6);
      }
    }

    /** Geri sayım için yumuşak bir çıngırak. */
    tik() {
      if (!this.hazirMi()) return;
      const c = this.baglam;
      const t = c.currentTime;
      const osilator = c.createOscillator();
      osilator.type = 'sine';
      osilator.frequency.value = 523.25;
      const kazanc = c.createGain();
      kazanc.gain.setValueAtTime(0.0001, t);
      kazanc.gain.linearRampToValueAtTime(0.14, t + 0.01);
      kazanc.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osilator.connect(kazanc);
      kazanc.connect(this.anaKazanc);
      osilator.start(t);
      osilator.stop(t + 0.75);
    }
  }

  // ------------------------------------------------------------------------
  // Kamera — yumuşak takip ve uzaklaşma
  // ------------------------------------------------------------------------
  class Kamera {
    constructor() {
      this.x = AYAR.MERKEZ_X;
      this.y = -160;
      this.yakinlik = 1;
      this.hedefX = this.x;
      this.hedefY = this.y;
      this.hedefYakinlik = 1;
    }

    hedefBelirle(x, y, yakinlik) {
      this.hedefX = x;
      this.hedefY = y;
      this.hedefYakinlik = yakinlik;
    }

    aninda() {
      this.x = this.hedefX;
      this.y = this.hedefY;
      this.yakinlik = this.hedefYakinlik;
    }

    guncelle(dt, zamanSabiti) {
      const k = 1 - Math.exp(-dt / zamanSabiti);
      this.x += (this.hedefX - this.x) * k;
      this.y += (this.hedefY - this.y) * k;
      this.yakinlik += (this.hedefYakinlik - this.yakinlik) * k;
    }

    /** Tuval boyutu için taban ölçek (yakınlık 1 iken px / dünya birimi). */
    static tabanOlcek(g, y) {
      return Math.min(g / AYAR.DUNYA_GENISLIK, y / AYAR.EN_AZ_GORUNUR_YUKSEKLIK);
    }

    /**
     * Oyun sırasında kameranın bakması gereken Y (kule tepesine göre).
     * sarkacOrani: sarkaç taşının ekranda durması gereken yükseklik oranı (0 = üst kenar);
     * üst alanın (skor kutuları + denge göstergesi) altında kalacak şekilde verilir.
     */
    static oyunHedefY(g, y, tepeY, sarkacOrani) {
      const gorunurYukseklik = y / Kamera.tabanOlcek(g, y);
      const sarkacY = tepeY - AYAR.SARKAC_YUKSEKLIGI;
      const oran = sinirla(typeof sarkacOrani === 'number' ? sarkacOrani : 0.24, 0.2, 0.4);
      return Math.min(-0.28 * gorunurYukseklik, sarkacY + (0.5 - oran) * gorunurYukseklik);
    }

    /** Kulenin tamamını (zeminden zirveye) ekranın [ust, alt] bandına sığdıran kamera. */
    static alanaUydur(g, y, tepeY, ust, alt) {
      const taban = Kamera.tabanOlcek(g, y);
      const ustDunya = tepeY - 30;
      const altDunya = 40;
      const pay = (alt - ust) * 0.08;
      const yakinlik = sinirla((alt - ust - pay * 2) / ((altDunya - ustDunya) * taban), 0.2, 1.15);
      const olcek = taban * yakinlik;
      const ekranOrta = (ust + alt) / 2;
      return {
        x: AYAR.MERKEZ_X,
        y: (ustDunya + altDunya) / 2 + (y / 2 - ekranOrta) / olcek,
        yakinlik: yakinlik
      };
    }

    /** Kulenin tamamını (zeminden zirveye) kartpostal çerçevesine sığdıran kamera. */
    static kuleyeUydur(g, y, tepeY, altKayma) {
      const taban = Kamera.tabanOlcek(g, y);
      const ustDunya = tepeY - 34;
      const altDunya = 46;
      const aralik = altDunya - ustDunya;
      // altKayma: alttaki söz bölgesinin yukarı kaydığı miktar (tuval pikseli);
      // kule bandının üstü sabit kalır, altı bu kadar yukarı çekilir
      const kayma = sinirla(altKayma || 0, 0, y * 0.2);
      const kullanilabilir = y * 0.5 - kayma;
      const yakinlik = Math.min(1.15, kullanilabilir / (aralik * taban));
      const olcek = taban * yakinlik;
      const ekranOrtaOrani = 0.46 - kayma / (2 * y);
      return {
        x: AYAR.MERKEZ_X,
        y: (ustDunya + altDunya) / 2 + (0.5 - ekranOrtaOrani) * y / olcek,
        yakinlik: yakinlik
      };
    }
  }

  // ------------------------------------------------------------------------
  // KuleYoneticisi — fizik dünyası, taşlar, sarkaç, yerleşme ve düşme denetimi
  // ------------------------------------------------------------------------
  class KuleYoneticisi {
    constructor(carpismaGeriCagri) {
      this.carpismaGeriCagri = carpismaGeriCagri;
      this.motor = null;
      this.kaide = null;
      this.taslar = [];      // bırakılmış taşlar (sıra = yerleştirme sırası)
      this.sarkac = null;    // { tas, faz, hiz, y }
      this.dusen = null;     // bırakılmış ama henüz değerlendirilmemiş taş
      this.dusenAdim = 0;
      this.sakinKare = 0;
      this.pencereOrnegi = null; // yerleşme penceresinin başındaki konum/açı örneği
      this.sifirla();
    }

    sifirla() {
      const M = window.Matter;
      if (this.motor) {
        M.Events.off(this.motor);
        M.Composite.clear(this.motor.world, false);
        M.Engine.clear(this.motor);
      }
      this.motor = M.Engine.create({
        positionIterations: 10,
        velocityIterations: 8,
        constraintIterations: 2,
        enableSleeping: false
      });
      this.motor.gravity.x = 0;
      this.motor.gravity.y = 1;
      this.kaide = M.Bodies.rectangle(
        AYAR.MERKEZ_X, AYAR.KAIDE_YUKSEKLIK / 2, AYAR.KAIDE_GENISLIK, AYAR.KAIDE_YUKSEKLIK,
        { isStatic: true, friction: AYAR.SURTUNME, frictionStatic: AYAR.STATIK_SURTUNME, restitution: 0, label: 'kaide' }
      );
      M.Composite.add(this.motor.world, this.kaide);
      this.taslar = [];
      this.sarkac = null;
      this.dusen = null;
      this.dusenAdim = 0;
      this.sakinKare = 0;
      this.pencereOrnegi = null;
      this.sonSarkacY = null;   // önceki sarkacın yüksekliği (yeni taş oradan süzülerek yükselir)
      this.kokYok = false;      // denge bozulunca kökler çözülür, kule gerçekten devrilebilir
      this.dusenTemas = false;  // düşen taş bir şeye değdi mi (rüzgâr yalnızca havadayken eser)
      this.sonGoruntu = [];     // kulenin son sağlam hâli: [{ tas, x, y, aci }]
      this.ruzgarKuvveti = 0;

      const kule = this;
      M.Events.on(this.motor, 'collisionStart', function (olay) {
        for (let i = 0; i < olay.pairs.length; i++) {
          const cift = olay.pairs[i];
          const a = cift.bodyA;
          const b = cift.bodyB;
          if (kule.dusen && (a === kule.dusen.govde || b === kule.dusen.govde)) kule.dusenTemas = true;
          const goreliHiz = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
          if (goreliHiz < 1) continue;
          let nokta = null;
          const destekler = cift.collision && cift.collision.supports;
          if (destekler && destekler.length && destekler[0]) {
            nokta = { x: destekler[0].x, y: destekler[0].y };
          } else {
            nokta = { x: (a.position.x + b.position.x) / 2, y: (a.position.y + b.position.y) / 2 };
          }
          if (kule.carpismaGeriCagri) kule.carpismaGeriCagri(goreliHiz, nokta);
        }
      });
    }

    govdeOlustur(tanim, x, y) {
      // Not: pah (chamfer) bilinçli olarak yok. Pahlı gövdeler yüksek hızlı çarpmada
      // Matter'da kararsız temas üretip taşı döndürüyor; düz dikdörtgen gövde çok daha
      // kararlı. Organik görünüm tamamen çizimden gelir (TasCizici).
      const ozel = OZEL_TASLAR[tanim.tur];
      return window.Matter.Bodies.rectangle(x, y, tanim.genislik, tanim.yukseklik, {
        friction: AYAR.SURTUNME * (ozel ? ozel.surtunme : 1),
        frictionStatic: tanim.tur === 'kaygan' ? 0.4 : AYAR.STATIK_SURTUNME,
        restitution: AYAR.ESNEKLIK,
        density: AYAR.YOGUNLUK * (ozel ? ozel.yogunluk : 1),
        frictionAir: AYAR.HAVA_SURTUNMESI,
        slop: 0.04,
        label: 'tas'
      });
    }

    /** Yerleşmiş taşların en üst noktası (dünya Y; yukarı = negatif). */
    tepeY() {
      let tepe = 0;
      for (let i = 0; i < this.taslar.length; i++) {
        const t = this.taslar[i];
        if (!t.yerlesti) continue;
        if (t.govde.position.y > AYAR.DUSME_SINIRI_Y) continue;
        if (t.govde.bounds.min.y < tepe) tepe = t.govde.bounds.min.y;
      }
      return tepe;
    }

    yerlesmisSayisi() {
      let adet = 0;
      for (let i = 0; i < this.taslar.length; i++) {
        if (this.taslar[i].yerlesti) adet++;
      }
      return adet;
    }

    /** Tepede salınan yeni sarkaç taşını oluşturur (statik gövde). */
    sarkacOlustur(tanim, katman) {
      const M = window.Matter;
      const hedefY = this.tepeY() - AYAR.SARKAC_YUKSEKLIGI;
      // Kamera yeni tepeye yumuşakça yükselirken taş da aynı hızla yükselir; böylece
      // ekranda hep aynı yerde görünür (üst göstergenin arkasında kalmaz).
      const y = this.sonSarkacY === null ? hedefY : Math.max(this.sonSarkacY, hedefY);
      const faz = tanim.baslangicFazi;
      const x = AYAR.MERKEZ_X + AYAR.SARKAC_GENLIGI * Math.sin(faz);
      const govde = this.govdeOlustur(tanim, x, y);
      const kutle = govde.mass;
      // Dinamik oluşturup sonra statik yapıyoruz: Matter özgün kütle/eylemsizliği
      // saklar ve setStatic(false) ile geri yükler.
      M.Body.setStatic(govde, true);
      M.Composite.add(this.motor.world, govde);
      const tas = {
        govde: govde,
        tanim: tanim,
        kutle: kutle,
        yerlesti: false,
        sus: null,
        susZamani: 0,
        gorsel: TasCizici.gorselOlustur(tanim)
      };
      const carpan = Math.min(AYAR.SARKAC_AZAMI_CARPAN, 1 + AYAR.SARKAC_HIZ_ARTISI * katman);
      this.sarkac = { tas: tas, faz: faz, hiz: AYAR.SARKAC_HIZI * carpan, y: y, hedefY: hedefY };
    }

    /** Sarkaç taşını sinüs boyunca bir fizik adımı kadar ilerletir. */
    sarkaciIlerlet() {
      const s = this.sarkac;
      if (!s) return;
      s.faz += s.hiz * AYAR.FIZIK_ADIMI;
      s.y += (s.hedefY - s.y) * (1 - Math.exp(-AYAR.FIZIK_ADIMI / 240)); // kamerayla aynı zaman sabiti
      window.Matter.Body.setPosition(s.tas.govde, {
        x: AYAR.MERKEZ_X + AYAR.SARKAC_GENLIGI * Math.sin(s.faz),
        y: s.y
      });
    }

    /** Sarkaç taşını serbest düşüşe bırakır. */
    birak() {
      const M = window.Matter;
      const s = this.sarkac;
      if (!s) return false;
      const tas = s.tas;
      let govde = tas.govde;
      M.Body.setStatic(govde, false);
      const gecerli = isFinite(govde.mass) && govde.mass > 0 &&
        isFinite(govde.inertia) && govde.inertia > 0 &&
        isFinite(govde.inverseMass) && govde.inverseMass > 0;
      if (!gecerli) {
        // Güvenlik ağı: kütle geri yüklenemediyse gövdeyi yeniden oluştur
        const konum = { x: govde.position.x, y: govde.position.y };
        M.Composite.remove(this.motor.world, govde);
        govde = this.govdeOlustur(tas.tanim, konum.x, konum.y);
        M.Composite.add(this.motor.world, govde);
        tas.govde = govde;
      }
      M.Body.setAngle(govde, 0);
      M.Body.setVelocity(govde, { x: 0, y: 0 });
      M.Body.setAngularVelocity(govde, 0);
      this.taslar.push(tas);
      this.sonSarkacY = s.hedefY;
      this.dusenTemas = false;
      this.dusen = tas;
      this.dusenAdim = 0;
      this.sakinKare = 0;
      this.pencereOrnegi = null;
      this.sarkac = null;
      return true;
    }

    sarkaciKaldir() {
      if (!this.sarkac) return;
      window.Matter.Composite.remove(this.motor.world, this.sarkac.tas.govde);
      this.sarkac = null;
    }

    adim() {
      // Rüzgâr: yalnızca havadaki taşı iter; ilk temastan sonra kesilir
      if (this.dusen && !this.dusenTemas && this.ruzgarKuvveti !== 0) {
        const g = this.dusen.govde;
        window.Matter.Body.applyForce(g, g.position, { x: this.ruzgarKuvveti * g.mass, y: 0 });
      }
      window.Matter.Engine.update(this.motor, AYAR.FIZIK_ADIMI);
    }

    /** Kulenin o anki hâlini saklar (her başarılı yerleşmeden sonra çağrılır). */
    goruntuAl() {
      this.sonGoruntu = [];
      for (let i = 0; i < this.taslar.length; i++) {
        const t = this.taslar[i];
        if (!t.yerlesti) continue;
        this.sonGoruntu.push({ tas: t, x: t.govde.position.x, y: t.govde.position.y, aci: t.govde.angle });
      }
    }

    /**
     * Kule devrildikten sonra kartpostal için: kuleyi, yıkıma yol açan taş bırakılmadan
     * önceki son sağlam hâline geri kurar. Böylece o ana kadarki emek görselde kalır.
     * Taşlar yerlerine sabitlenir (kartpostalda fizik çalışmaz). Dönüş: taş sayısı.
     */
    goruntuyuGeriYukle() {
      const M = window.Matter;
      this.sarkaciKaldir();
      const korunan = [];
      for (let i = 0; i < this.sonGoruntu.length; i++) korunan.push(this.sonGoruntu[i].tas);
      for (let i = 0; i < this.taslar.length; i++) {
        if (korunan.indexOf(this.taslar[i]) === -1) M.Composite.remove(this.motor.world, this.taslar[i].govde);
      }
      for (let i = 0; i < this.sonGoruntu.length; i++) {
        const kayit = this.sonGoruntu[i];
        const g = kayit.tas.govde;
        if (!g.isStatic) M.Body.setStatic(g, true);
        M.Body.setPosition(g, { x: kayit.x, y: kayit.y });
        M.Body.setAngle(g, kayit.aci);
      }
      this.taslar = korunan;
      this.dusen = null;
      this.dusenAdim = 0;
      this.sakinKare = 0;
      this.pencereOrnegi = null;
      return this.taslar.length;
    }

    /**
     * Kökleşmiş (statik) alt katmanlar kuleyi haksız yere ayakta tutmasın: her arayüzde,
     * üstte kalan tüm taşların kütle merkezi temas aralığının dışına taşmışsa kule
     * gerçekte devrilirdi. O durumda bütün kökler çözülür ve fizik gerisini halleder.
     */
    dengeDenetimi() {
      if (this.kokYok) return false;
      const n = this.taslar.length;
      let kutle = 0;
      let moment = 0;
      let devrilir = false;
      for (let i = n - 1; i >= 0; i--) {
        const ust = this.taslar[i];
        kutle += ust.kutle;
        moment += ust.kutle * ust.govde.position.x;
        const altX = i > 0 ? this.taslar[i - 1].govde.position.x : AYAR.MERKEZ_X;
        const altG = i > 0 ? this.taslar[i - 1].tanim.genislik : AYAR.KAIDE_GENISLIK;
        const sol = Math.max(altX - altG / 2, ust.govde.position.x - ust.tanim.genislik / 2);
        const sag = Math.min(altX + altG / 2, ust.govde.position.x + ust.tanim.genislik / 2);
        const merkez = moment / kutle;
        if (merkez < sol - AYAR.DENGE_PAYI || merkez > sag + AYAR.DENGE_PAYI) {
          devrilir = true;
          break;
        }
      }
      if (!devrilir) return false;
      this.kokYok = true;
      for (let i = 0; i < n; i++) {
        const g = this.taslar[i].govde;
        if (g.isStatic) window.Matter.Body.setStatic(g, false);
      }
      return true;
    }

    /**
     * Düşen taş duruldu mu? İki ölçüt: hız ve açısal hız N kare boyunca eşik altında,
     * ya da bir pencere boyunca net yer değiştirme yok (yığın yerinde titreşse bile
     * net kayması sıfır olduğu için yerleşmiş sayılır).
     */
    yerlestiMi() {
      const t = this.dusen;
      if (!t) return false;
      this.dusenAdim++;
      const g = t.govde;
      let sakin = g.speed < AYAR.SAKIN_HIZ && Math.abs(g.angularVelocity) < AYAR.SAKIN_ACISAL_HIZ;
      if (sakin) {
        // Kulenin geri kalanı da sakin olmalı
        for (let i = 0; i < this.taslar.length; i++) {
          const diger = this.taslar[i].govde;
          if (!diger.isStatic && diger.speed > 0.3) {
            sakin = false;
            break;
          }
        }
      }
      this.sakinKare = sakin ? this.sakinKare + 1 : 0;
      if (this.dusenAdim > 12 && this.sakinKare >= AYAR.SAKIN_KARE) return true;
      if (this.dusenAdim % AYAR.YERLESME_PENCERESI === 0) {
        const onceki = this.pencereOrnegi;
        this.pencereOrnegi = { x: g.position.x, y: g.position.y, aci: g.angle };
        if (onceki &&
            Math.abs(g.position.x - onceki.x) < 0.5 &&
            Math.abs(g.position.y - onceki.y) < 0.5 &&
            Math.abs(g.angle - onceki.aci) < 0.01) {
          let kuleSakin = true;
          for (let i = 0; i < this.taslar.length; i++) {
            const diger = this.taslar[i].govde;
            if (!diger.isStatic && diger.speed > 0.3) {
              kuleSakin = false;
              break;
            }
          }
          if (kuleSakin) return true;
        }
      }
      return this.dusenAdim > AYAR.YERLESME_ZAMAN_ASIMI;
    }

    /**
     * Durulan taşı değerlendirir.
     * Dönüş: { gecerli, kusursuz, tas }
     */
    dusenDegerlendir() {
      const tas = this.dusen;
      const sira = this.taslar.indexOf(tas);
      const alt = sira > 0 ? this.taslar[sira - 1] : null;
      const g = tas.govde;
      const altX = alt ? alt.govde.position.x : AYAR.MERKEZ_X;
      let gecerli;
      if (alt) {
        gecerli = g.position.y < alt.govde.position.y - 0.3 * (tas.tanim.yukseklik + alt.tanim.yukseklik) / 2;
      } else {
        gecerli = g.position.y < -tas.tanim.yukseklik * 0.3;
      }
      if (Math.abs(g.angle) > 0.45) gecerli = false;
      if (!gecerli) return { gecerli: false, kusursuz: false, tas: tas };
      tas.yerlesti = true;
      this.dusen = null;
      const kusursuz = Math.abs(g.position.x - altX) <= AYAR.KUSURSUZ_ESIK &&
        Math.abs(g.angle) < AYAR.KUSURSUZ_ACI;
      this.goruntuAl();
      this.dengeDenetimi();
      this.koklestir();
      return { gecerli: true, kusursuz: kusursuz, tas: tas };
    }

    /** Derindeki taşları statik yapar: uzun kulelerde kararlılık ve performans. */
    koklestir() {
      if (this.kokYok) return;
      const sinir = this.taslar.length - AYAR.KOK_DERINLIGI;
      for (let i = 0; i < sinir; i++) {
        const t = this.taslar[i];
        if (t.yerlesti && !t.govde.isStatic) {
          window.Matter.Body.setStatic(t.govde, true);
        }
      }
    }

    /** Herhangi bir taş düştü mü / kule devrildi mi? */
    yikildiMi() {
      for (let i = 0; i < this.taslar.length; i++) {
        const t = this.taslar[i];
        const g = t.govde;
        if (g.isStatic) continue;
        if (g.position.y > AYAR.DUSME_SINIRI_Y) return true;
        if (Math.abs(g.position.x - AYAR.MERKEZ_X) > AYAR.DUSME_SINIRI_X) return true;
        if (t.yerlesti) {
          if (Math.abs(g.angle) > AYAR.DEVRILME_ACISI) return true;
          if (i > 0 && g.position.y > this.taslar[i - 1].govde.position.y + 2) return true;
        } else {
          if (Math.abs(g.angle) > 1.1) return true;
          // Erken ıska: taş, üzerine konacağı taşın alt kenarının altına indiyse kuleyi kaçırmıştır
          if (i > 0) {
            const alt = this.taslar[i - 1];
            if (g.position.y > alt.govde.position.y + alt.tanim.yukseklik / 2) return true;
          }
        }
      }
      return false;
    }

    /** Kulenin kütle merkezinin kaideye göre yatay sapması, [-1, 1]. */
    egim() {
      let toplamKutle = 0;
      let moment = 0;
      for (let i = 0; i < this.taslar.length; i++) {
        const t = this.taslar[i];
        if (t.govde.position.y > AYAR.DUSME_SINIRI_Y) continue;
        toplamKutle += t.kutle;
        moment += t.kutle * t.govde.position.x;
      }
      if (toplamKutle <= 0) return 0;
      return sinirla((moment / toplamKutle - AYAR.MERKEZ_X) / 60, -1, 1);
    }

    /**
     * Canlanma ve kartpostal: düşen/son taşları kaldırır, kalan kuleyi sabitler.
     * Sağlam kalan en uzun alt diziyi korur; ilk bozuk taştan itibaren hepsini siler.
     * aciSiniri: bir taşın sağlam sayılması için izin verilen en büyük eğim (radyan).
     */
    onar(aciSiniri) {
      const aciEsigi = typeof aciSiniri === 'number' ? aciSiniri : 0.3;
      const M = window.Matter;
      this.sarkaciKaldir();
      let kesim = this.taslar.length;
      for (let i = 0; i < this.taslar.length; i++) {
        const t = this.taslar[i];
        const g = t.govde;
        let saglam = t.yerlesti && Math.abs(g.angle) < aciEsigi;
        if (saglam) {
          if (i === 0) {
            saglam = g.position.y < -t.tanim.yukseklik * 0.3 &&
              Math.abs(g.position.x - AYAR.MERKEZ_X) < (AYAR.KAIDE_GENISLIK + t.tanim.genislik) / 2 * 0.8;
          } else {
            const alt = this.taslar[i - 1];
            saglam = g.position.y < alt.govde.position.y - 0.3 * (t.tanim.yukseklik + alt.tanim.yukseklik) / 2 &&
              Math.abs(g.position.x - alt.govde.position.x) < (t.tanim.genislik + alt.tanim.genislik) / 2 * 0.8;
          }
        }
        if (!saglam) {
          kesim = i;
          break;
        }
      }
      for (let i = this.taslar.length - 1; i >= kesim; i--) {
        M.Composite.remove(this.motor.world, this.taslar[i].govde);
      }
      this.taslar.length = kesim;
      for (let i = 0; i < this.taslar.length; i++) {
        const g = this.taslar[i].govde;
        if (g.isStatic) continue;
        M.Body.setVelocity(g, { x: 0, y: 0 });
        M.Body.setAngularVelocity(g, 0);
      }
      this.dusen = null;
      this.dusenAdim = 0;
      this.sakinKare = 0;
      this.pencereOrnegi = null;
      this.sonSarkacY = null;
      this.kokYok = false;
      this.koklestir();
      this.goruntuAl(); // budanan taşlar sonraki kartpostalda geri gelmesin
      return this.taslar.length;
    }
  }

  // ------------------------------------------------------------------------
  // KartpostalOlusturucu — sahne + çerçeve; ekran ve PNG aynı rutinle çizilir
  // ------------------------------------------------------------------------
  class KartpostalOlusturucu {
    /** Kaidenin aydınlatılmış kaya dokusu (bir kez üretilir; aşağı doğru sise karışarak solar). */
    static kaideDokusu(genislik, yukseklik) {
      if (KartpostalOlusturucu.kaideOnbellek) return KartpostalOlusturucu.kaideOnbellek;
      const olcek = 2;
      const gen = Math.ceil(genislik * olcek);
      const yuk = Math.ceil(yukseklik * olcek);
      const tuval = document.createElement('canvas');
      tuval.width = gen;
      tuval.height = yuk;
      const ctx = tuval.getContext('2d');
      const veri = ctx.createImageData(gen, yuk);
      const p = veri.data;
      const alan = new Float32Array(gen * yuk);
      for (let k = 0; k < yuk; k++) {
        const y = k / olcek;
        // Sütun aşağı doğru daralır: yarı genişlik kaba hatla dış çizgiyi izler
        const yari = genislik / 2 - sinirla(y / 60, 0, 1) * 34 - sinirla((y - 60) / 170, 0, 1) * 8;
        for (let i = 0; i < gen; i++) {
          const x = i / olcek - genislik / 2;
          const r = sinirla(Math.abs(x) / yari, 0, 1);
          const iri = TasCizici.katmanliGurultu(x * 0.045, y * 0.03, 77, 4);
          const katman = TasCizici.katmanliGurultu(x * 0.02 + 4, y * 0.22, 31, 3);     // yatay tortul katmanlar
          const ince = TasCizici.katmanliGurultu(x * 0.4, y * 0.4, 12, 2);
          alan[k * gen + i] = yari * 0.75 * Math.sqrt(1 - r * r * 0.97) + (iri - 0.5) * 13 + (katman - 0.5) * 2.4 + (ince - 0.5) * 0.7;
        }
      }
      const lx = 0.52, ly = -0.62, lz = 0.58;
      for (let k = 0; k < yuk; k++) {
        const y = k / olcek;
        const solma = 1 - sinirla((y - 60) / (yukseklik - 70), 0, 1);
        for (let i = 0; i < gen; i++) {
          const s = k * gen + i;
          const sol = alan[s - (i > 0 ? 1 : 0)];
          const sag = alan[s + (i < gen - 1 ? 1 : 0)];
          const ust = alan[s - (k > 0 ? gen : 0)];
          const alt = alan[s + (k < yuk - 1 ? gen : 0)];
          let nx = -(sag - sol) * olcek / 2;
          let ny = -(alt - ust) * olcek / 2;
          const boy = Math.sqrt(nx * nx + ny * ny + 1);
          nx /= boy; ny /= boy;
          const nz = 1 / boy;
          const yayik = Math.max(0, nx * lx + ny * ly + nz * lz);
          const isik = 0.44 + 0.28 * (0.5 - 0.5 * ny) + 0.72 * yayik;
          const leke = TasCizici.katmanliGurultu(i / olcek * 0.06 + 2, y * 0.1, 55, 3);
          const ustGolge = 1 - 0.3 * Math.exp(-y / 5);   // taşların dibindeki temas kararması
          const o = s * 4;
          p[o] = Math.min(255, (118 + leke * 44) * isik * ustGolge * 1.04);
          p[o + 1] = Math.min(255, (110 + leke * 42) * isik * ustGolge);
          p[o + 2] = Math.min(255, (122 + leke * 40) * isik * ustGolge);
          p[o + 3] = Math.round(255 * solma * solma);
        }
      }
      ctx.putImageData(veri, 0, 0);
      KartpostalOlusturucu.kaideOnbellek = tuval;
      return tuval;
    }

    /** Kaide: sisin içinden yükselen kaya sütunu (dünya koordinatlarında). */
    static kaideCiz(ctx) {
      const sol = AYAR.MERKEZ_X - AYAR.KAIDE_GENISLIK / 2 - 2;
      const sag = AYAR.MERKEZ_X + AYAR.KAIDE_GENISLIK / 2 + 2;
      ctx.beginPath();
      ctx.moveTo(sol + 6, 0);
      ctx.lineTo(sag - 6, 0);
      ctx.quadraticCurveTo(sag + 1, 1, sag, 9);
      ctx.quadraticCurveTo(sag - 2, 34, sag - 14, 44);
      ctx.quadraticCurveTo(sag - 34, 80, sag - 38, 190);
      ctx.lineTo(sag - 44, 700);
      ctx.lineTo(sol + 44, 700);
      ctx.lineTo(sol + 38, 190);
      ctx.quadraticCurveTo(sol + 34, 80, sol + 14, 44);
      ctx.quadraticCurveTo(sol + 2, 34, sol, 9);
      ctx.quadraticCurveTo(sol - 1, 1, sol + 6, 0);
      ctx.closePath();
      const kaya = ctx.createLinearGradient(0, 0, 0, 330);
      kaya.addColorStop(0, '#8a8390');
      kaya.addColorStop(0.14, '#77707f');
      kaya.addColorStop(0.5, 'rgba(150, 140, 160, 0.75)');
      kaya.addColorStop(1, 'rgba(228, 214, 226, 0)');
      ctx.fillStyle = kaya;
      ctx.fill();

      // Hacimli kaya yüzeyi: sütun gibi kıvrılan, katmanlı ve pürüzlü, sağdan ışık alan doku
      if (gorselTema === 'sade') {
        // Yatay ışık
        const yan = ctx.createLinearGradient(sol, 0, sag, 0);
        yan.addColorStop(0, 'rgba(40, 30, 50, 0.16)');
        yan.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        yan.addColorStop(1, 'rgba(255, 236, 210, 0.2)');
        ctx.save();
        ctx.clip();
        ctx.fillStyle = yan;
        ctx.fillRect(sol - 4, 0, sag - sol + 8, 120);
      } else {
        ctx.save();
        ctx.clip();
        const kayaDokusu = KartpostalOlusturucu.kaideDokusu(sag - sol + 8, 230);
        ctx.drawImage(kayaDokusu, sol - 4, 0, sag - sol + 8, 230);
      }
      // Üst yüzey çizgisi
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(sol, 0, sag - sol, 1.6);
      // Çatlaklar
      ctx.strokeStyle = 'rgba(50, 40, 60, 0.2)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sol + 40, 3);
      ctx.lineTo(sol + 46, 20);
      ctx.lineTo(sol + 42, 38);
      ctx.moveTo(sag - 52, 2);
      ctx.lineTo(sag - 56, 16);
      ctx.lineTo(sag - 49, 30);
      ctx.stroke();
      ctx.restore();

      // Kenarlarda yosun
      const yesiller = ['#7aa35a', '#8fb768', '#648e4b'];
      const yosunlar = [
        [sol + 7, 1, 8], [sol + 17, 0.6, 6], [sol + 3, 5, 5], [sol + 27, 0.4, 4.5],
        [sag - 8, 1, 7], [sag - 19, 0.6, 5.5], [sag - 3, 6, 4.5]
      ];
      for (let i = 0; i < yosunlar.length; i++) {
        TasCizici.yosunObegi(ctx, yosunlar[i][0], yosunlar[i][1], yosunlar[i][2], yosunlar[i][2] * 0.5, yesiller[i % yesiller.length]);
      }

      // Kaide çevresinde sis
      const sis = ctx.createLinearGradient(0, 70, 0, 330);
      sis.addColorStop(0, 'rgba(255, 246, 240, 0)');
      sis.addColorStop(0.5, 'rgba(255, 246, 240, 0.6)');
      sis.addColorStop(1, 'rgba(255, 246, 240, 0)');
      ctx.fillStyle = sis;
      ctx.fillRect(-3000, 70, 6360, 260);
    }

    /**
     * Sahnenin tamamını verilen bağlama çizer.
     * secenek: { kamera:{x,y,yakinlik}, zaman, kule, arkaPlan, parcaciklar, kilavuz }
     */
    static sahneCiz(ctx, g, y, secenek) {
      const kamera = secenek.kamera;
      const olcek = Kamera.tabanOlcek(g, y) * kamera.yakinlik;
      const kule = secenek.kule;
      secenek.arkaPlan.ciz(ctx, g, y, kamera, olcek);

      ctx.save();
      ctx.translate(g / 2, y / 2);
      ctx.scale(olcek, olcek);
      ctx.translate(-kamera.x, -kamera.y);

      KartpostalOlusturucu.kaideCiz(ctx);

      // Bırakma kılavuzu (yalnızca oyun sırasında)
      if (secenek.kilavuz && kule.sarkac) {
        KartpostalOlusturucu.kilavuzCiz(ctx, kule);
      }
      // Rüzgâr: kule tepesinden savrulan duman
      if (secenek.kilavuz) KartpostalOlusturucu.dumanCiz(ctx, kule, secenek.zaman);

      for (let i = 0; i < kule.taslar.length; i++) {
        TasCizici.tasCiz(ctx, kule.taslar[i]);
      }
      for (let i = 0; i < kule.taslar.length; i++) {
        TasCizici.susCiz(ctx, kule.taslar[i], secenek.zaman);
      }
      // Kış: taşların üstünde ince kar örtüsü
      const kisAgirligi = secenek.arkaPlan.mevsimAgirlik ? secenek.arkaPlan.mevsimAgirlik[3] : 0;
      if (kisAgirligi > 0.02) {
        for (let i = 0; i < kule.taslar.length; i++) TasCizici.karCiz(ctx, kule.taslar[i], kisAgirligi);
      }
      if (kule.sarkac) {
        TasCizici.tasCiz(ctx, kule.sarkac.tas);
      }
      if (secenek.parcaciklar) secenek.parcaciklar.ciz(ctx);
      ctx.restore();

      secenek.arkaPlan.yapraklariCiz(ctx, g, y);
    }

    /**
     * Bırakma kılavuzu. Rüzgâr düşen taşa sabit yatay ivme verir; yerçekimi de sabit olduğundan
     * (ve hava sürtünmesi iki bileşeni aynı oranda yavaşlattığından) taş eğik bir doğru üzerinde
     * düşer. Çizgi bu doğruyu gösterir: eğim = rüzgâr ivmesi / yerçekimi ivmesi.
     */
    static kilavuzCiz(ctx, kule) {
      const sg = kule.sarkac.tas.govde;
      const basY = sg.position.y + kule.sarkac.tas.tanim.yukseklik / 2 + 4;
      const sonY = kule.tepeY() - 2;
      const egim = (kule.ruzgarKuvveti || 0) / 0.001;   // motor.gravity.scale varsayılanı
      const kayma = egim * (sonY - basY);
      const sonX = sg.position.x + kayma;
      ctx.save();
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.strokeStyle = Math.abs(kayma) > 1 ? 'rgba(110, 90, 120, 0.42)' : 'rgba(110, 90, 120, 0.28)';
      ctx.beginPath();
      ctx.moveTo(sg.position.x, basY);
      ctx.lineTo(sonX, sonY);
      ctx.stroke();
      // Rüzgârda: çizginin ucunda taşın konacağı yeri gösteren küçük ok
      if (Math.abs(kayma) > 1) {
        ctx.setLineDash([]);
        const aci = Math.atan2(sonY - basY, kayma);
        ctx.fillStyle = 'rgba(110, 90, 120, 0.5)';
        ctx.translate(sonX, sonY);
        ctx.rotate(aci);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-7, -3.5);
        ctx.lineTo(-7, 3.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    /** Kule tepesinden yükselen ince duman: rüzgâr esince o yöne savrulur. */
    static dumanCiz(ctx, kule, zaman) {
      const r = TasCizici.ruzgar || 0;
      const s = Math.abs(r);
      if (s < 0.04 || !kule.taslar.length) return;
      const tepe = kule.tepeY();
      ctx.save();
      for (let k = 0; k < 7; k++) {
        const yas = ((zaman / 1600) + k / 7) % 1;
        const px = AYAR.MERKEZ_X + r * yas * yas * 150 + Math.sin(zaman / 500 + k) * 3;
        const py = tepe - 6 - yas * (60 - s * 30);
        const yaricap = 4 + yas * 12;
        // Kenarı yumuşak bulutçuk: sis gibi dağılır, kabarcık gibi görünmez
        const a = (1 - yas) * yas * 4 * 0.2 * Math.min(1, s * 2.5);
        const bulut = ctx.createRadialGradient(px, py, 0, px, py, yaricap * 1.6);
        bulut.addColorStop(0, 'rgba(255, 255, 255, ' + a.toFixed(3) + ')');
        bulut.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = bulut;
        ctx.beginPath();
        ctx.ellipse(px, py, yaricap * 1.6 * (1 + s * yas), yaricap * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /** Kırmızı Japon mührü: "平 衡" (denge). */
    static muhurCiz(ctx, merkezX, merkezY, birim) {
      const g = 40 * birim;
      const y = 62 * birim;
      ctx.save();
      ctx.translate(merkezX, merkezY);
      ctx.rotate(-0.07);
      ctx.beginPath();
      yuvarlakDikdortgen(ctx, -g / 2, -y / 2, g, y, 5 * birim);
      ctx.fillStyle = '#c3322f';
      ctx.fill();
      ctx.beginPath();
      yuvarlakDikdortgen(ctx, -g / 2 + 3 * birim, -y / 2 + 3 * birim, g - 6 * birim, y - 6 * birim, 3 * birim);
      ctx.strokeStyle = 'rgba(255, 240, 226, 0.85)';
      ctx.lineWidth = 1.2 * birim;
      ctx.stroke();
      ctx.fillStyle = '#fff3e6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 ' + (22 * birim).toFixed(1) + 'px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", "Songti SC", "MS Mincho", serif';
      ctx.fillText('平', 0, -13 * birim);
      ctx.fillText('衡', 0, 14 * birim);
      // Mürekkep dokusu: sabit konumlu ufak aşınmalar
      const asinma = new GunlukTohum(4242);
      ctx.fillStyle = 'rgba(255, 236, 222, 0.5)';
      for (let i = 0; i < 26; i++) {
        const ax = (asinma.sonraki() - 0.5) * g;
        const ay = (asinma.sonraki() - 0.5) * y;
        ctx.beginPath();
        ctx.arc(ax, ay, (0.3 + asinma.sonraki() * 0.7) * birim, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /**
     * Kartpostal çerçevesi, mühür, etiketler ve zen sözü.
     * bilgi: { katman, skor, modEtiketi, soz, tarih }
     * altBosluk: ekranda alttaki eylem çubuğunun kapladığı yükseklik (tuval pikseli);
     *            dışa aktarımda 0. Söz bu alanın üstünde kalacak şekilde yukarı alınır.
     */
    static cerceveCiz(ctx, g, y, saydamlik, bilgi, altBosluk) {
      if (saydamlik <= 0) return;
      const bosluk = altBosluk > 0 ? altBosluk : 0;
      const birim = Math.min(g / AYAR.DUNYA_GENISLIK, y / AYAR.EN_AZ_GORUNUR_YUKSEKLIK);
      const kenar = 12 * birim;
      const murekkep = '#40364a';
      const serif = 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif';
      const sade = '"Avenir Next", "Segoe UI", "Helvetica Neue", Roboto, Arial, sans-serif';
      const ic = kenar + 6 * birim;
      ctx.save();
      ctx.globalAlpha = saydamlik;

      // Zen sözünün yerleşimi (alt yıkama da buna göre konumlanır)
      ctx.font = 'italic 400 ' + (14.5 * birim).toFixed(1) + 'px ' + serif;
      const satirlar = satirlaraBol(ctx, '“' + bilgi.soz + '”', g - ic * 2 - 44 * birim);
      const satirAraligi = 21 * birim;
      let sozMerkezY = y * 0.79;
      if (bosluk > 0) {
        const yariBlok = ((satirlar.length - 1) * satirAraligi) / 2 + 9 * birim;
        sozMerkezY = Math.min(
          sozMerkezY - KartpostalOlusturucu.altKayma(g, y, bosluk),
          y - bosluk - yariBlok - 12 * birim
        );
      }
      const ilkY = sozMerkezY - ((satirlar.length - 1) * satirAraligi) / 2;
      const susY = ilkY - 20 * birim;
      const yikamaBas = Math.min(y * 0.66, susY - y * 0.07);

      // Kâğıt yıkamaları: üstte ve altta metnin okunması için
      // (gece temalı gökyüzünde de yazı okunabilsin diye üst yıkama yoğun tutulur)
      const ustYikama = ctx.createLinearGradient(0, 0, 0, y * 0.3);
      ustYikama.addColorStop(0, 'rgba(255, 250, 242, 0.93)');
      ustYikama.addColorStop(0.6, 'rgba(255, 250, 242, 0.7)');
      ustYikama.addColorStop(1, 'rgba(255, 250, 242, 0)');
      ctx.fillStyle = ustYikama;
      ctx.fillRect(0, 0, g, y * 0.3);
      const altYikama = ctx.createLinearGradient(0, yikamaBas, 0, y);
      altYikama.addColorStop(0, 'rgba(255, 249, 240, 0)');
      altYikama.addColorStop(0.45, 'rgba(255, 249, 240, 0.8)');
      altYikama.addColorStop(1, 'rgba(255, 249, 240, 0.94)');
      ctx.fillStyle = altYikama;
      ctx.fillRect(0, yikamaBas, g, y - yikamaBas);

      // Dış kâğıt çerçeve
      ctx.beginPath();
      ctx.rect(0, 0, g, y);
      yuvarlakDikdortgen(ctx, kenar, kenar, g - kenar * 2, y - kenar * 2, 5 * birim);
      ctx.fillStyle = '#fbf6ec';
      ctx.fill('evenodd');

      // İç çizgiler
      ctx.beginPath();
      yuvarlakDikdortgen(ctx, kenar, kenar, g - kenar * 2, y - kenar * 2, 5 * birim);
      ctx.strokeStyle = 'rgba(120, 90, 70, 0.35)';
      ctx.lineWidth = 1 * birim;
      ctx.stroke();
      ctx.beginPath();
      yuvarlakDikdortgen(ctx, ic, ic, g - ic * 2, y - ic * 2, 3 * birim);
      ctx.strokeStyle = 'rgba(176, 138, 92, 0.6)';
      ctx.lineWidth = 0.8 * birim;
      ctx.stroke();

      // Köşe süsleri
      const koseler = [[ic, ic, 1, 1], [g - ic, ic, -1, 1], [ic, y - ic, 1, -1], [g - ic, y - ic, -1, -1]];
      ctx.strokeStyle = 'rgba(176, 138, 92, 0.75)';
      ctx.lineWidth = 1 * birim;
      for (let i = 0; i < koseler.length; i++) {
        const k = koseler[i];
        ctx.beginPath();
        ctx.moveTo(k[0] + k[2] * 14 * birim, k[1] + k[3] * 5 * birim);
        ctx.lineTo(k[0] + k[2] * 5 * birim, k[1] + k[3] * 5 * birim);
        ctx.lineTo(k[0] + k[2] * 5 * birim, k[1] + k[3] * 14 * birim);
        ctx.stroke();
      }

      // Sol üst: katman / skor / mod etiketi
      const solX = ic + 16 * birim;
      let satirY = ic + 24 * birim;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(64, 54, 74, 0.7)';
      ctx.font = '600 ' + (8.5 * birim).toFixed(1) + 'px ' + sade;
      ctx.fillText('K A T M A N', solX, satirY);
      ctx.fillText('S K O R', solX + 84 * birim, satirY);
      satirY += 33 * birim;
      ctx.fillStyle = murekkep;
      ctx.font = '400 ' + (34 * birim).toFixed(1) + 'px ' + serif;
      ctx.fillText(String(bilgi.katman), solX, satirY);
      ctx.fillText(String(bilgi.skor), solX + 84 * birim, satirY);
      satirY += 12 * birim;
      ctx.beginPath();
      ctx.moveTo(solX, satirY);
      ctx.lineTo(solX + 150 * birim, satirY);
      ctx.strokeStyle = 'rgba(176, 138, 92, 0.7)';
      ctx.lineWidth = 0.8 * birim;
      ctx.stroke();
      satirY += 17 * birim;
      ctx.fillStyle = murekkep;
      ctx.font = 'italic 400 ' + (12 * birim).toFixed(1) + 'px ' + serif;
      ctx.fillText(bilgi.modEtiketi, solX, satirY);
      satirY += 14 * birim;
      ctx.fillStyle = 'rgba(64, 54, 74, 0.6)';
      ctx.font = '400 ' + (8.5 * birim).toFixed(1) + 'px ' + sade;
      ctx.fillText(bilgi.tarih, solX, satirY);

      // Sağ üst: mühür
      KartpostalOlusturucu.muhurCiz(ctx, g - ic - 36 * birim, ic + 48 * birim, birim);

      // Alt: zen sözü
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 400 ' + (14.5 * birim).toFixed(1) + 'px ' + serif;
      // Sözün üstünde ince süs çizgisi
      ctx.strokeStyle = 'rgba(176, 138, 92, 0.8)';
      ctx.lineWidth = 0.8 * birim;
      ctx.beginPath();
      ctx.moveTo(g / 2 - 34 * birim, susY);
      ctx.lineTo(g / 2 - 8 * birim, susY);
      ctx.moveTo(g / 2 + 8 * birim, susY);
      ctx.lineTo(g / 2 + 34 * birim, susY);
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha = saydamlik;
      TasCizici.cicekCiz(ctx, g / 2, susY, 4.2 * birim, 0.3);
      ctx.restore();
      ctx.fillStyle = murekkep;
      for (let i = 0; i < satirlar.length; i++) {
        ctx.fillText(satirlar[i], g / 2, ilkY + i * satirAraligi);
      }

      // Alt bilgi (ekranda eylem çubuğunun altında kalacağı için yalnızca dışa aktarımda çizilir)
      if (bosluk <= 0) {
        ctx.fillStyle = 'rgba(64, 54, 74, 0.55)';
        ctx.font = '600 ' + (8 * birim).toFixed(1) + 'px ' + sade;
        ctx.fillText('D E N G E   K U L E S İ   ·   B A L A N C E   S T A C K', g / 2, y - ic - 15 * birim);
      }
      ctx.restore();
    }

    /**
     * Alttaki eylem çubuğu yüzünden söz bölgesinin yukarı kayması gereken miktar
     * (tuval pikseli; iki satırlık söz esas alınır). Kamera kadrajı da aynı değeri kullanır.
     */
    static altKayma(g, y, altBosluk) {
      if (!(altBosluk > 0)) return 0;
      const birim = Math.min(g / AYAR.DUNYA_GENISLIK, y / AYAR.EN_AZ_GORUNUR_YUKSEKLIK);
      const sozAlti = y * 0.79 + (10.5 + 9 + 12) * birim;
      return Math.max(0, sozAlti - (y - altBosluk));
    }

    /** Yüksek çözünürlüklü kartpostalı ekran dışı tuvale çizer. */
    static disaAktar(genislik, yukseklik, sahne, bilgi) {
      const tuval = document.createElement('canvas');
      tuval.width = genislik;
      tuval.height = yukseklik;
      const ctx = tuval.getContext('2d');
      const kamera = Kamera.kuleyeUydur(genislik, yukseklik, sahne.kule.tepeY(), 0);
      KartpostalOlusturucu.sahneCiz(ctx, genislik, yukseklik, {
        kamera: kamera,
        zaman: sahne.zaman,
        kule: sahne.kule,
        arkaPlan: sahne.arkaPlan,
        parcaciklar: null,
        kilavuz: false
      });
      KartpostalOlusturucu.cerceveCiz(ctx, genislik, yukseklik, 1, bilgi, 0);
      return tuval;
    }

    static veriAdresindenDosya(veriAdresi, dosyaAdi) {
      const parcalar = veriAdresi.split(',');
      const ikili = window.atob(parcalar[1]);
      const dizi = new Uint8Array(ikili.length);
      for (let i = 0; i < ikili.length; i++) dizi[i] = ikili.charCodeAt(i);
      return new File([dizi], dosyaAdi, { type: 'image/png' });
    }

    static indir(veriAdresi, dosyaAdi) {
      const baglanti = document.createElement('a');
      baglanti.href = veriAdresi;
      baglanti.download = dosyaAdi;
      baglanti.rel = 'noopener';
      baglanti.style.display = 'none';
      document.body.appendChild(baglanti);
      baglanti.click();
      document.body.removeChild(baglanti);
    }

    /** Dosya paylaşımı (Web Share Level 2) destekleniyor mu? */
    static paylasimDestegi() {
      try {
        if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return false;
        const deneme = new File([new Uint8Array(1)], 'deneme.png', { type: 'image/png' });
        return !!navigator.canShare({ files: [deneme] });
      } catch (hata) {
        return false;
      }
    }
  }

  // ------------------------------------------------------------------------
  // RozetYoneticisi — kalıcı başarım rozetleri (yerel kayıt)
  // ------------------------------------------------------------------------
  class RozetYoneticisi {
    constructor() {
      const kayit = Depo.okuJson(AYAR.DEPO_ROZET, []);
      this.acik = Array.isArray(kayit) ? kayit.filter(function (k) { return typeof k === 'string'; }) : [];
      // Günlük görevler kalktı; eski oyuncunun görevle açtığı paletler kilitlenmesin
      this.eskiGorev = parseInt(Depo.oku(AYAR.DEPO_GOREV_TOPLAMI, '0'), 10) || 0;
    }

    acikMi(kimlik) {
      return this.acik.indexOf(kimlik) >= 0;
    }

    sayi() {
      return this.acik.length;
    }

    /** Palet kilidi için sayılan değer: rozet sayısı (ya da eski görev toplamı, hangisi büyükse). */
    paletPuani() {
      return Math.max(this.acik.length, this.eskiGorev);
    }

    /** Durumu tüm kilitli rozetlere sorar; yeni açılanları kaydedip döndürür. */
    denetle(durum) {
      const yeniler = [];
      for (let i = 0; i < ROZETLER.length; i++) {
        const r = ROZETLER[i];
        if (this.acikMi(r.kimlik)) continue;
        let tamam = false;
        try { tamam = !!r.kosul(durum); } catch (hata) { tamam = false; }
        if (tamam) {
          this.acik.push(r.kimlik);
          yeniler.push(r);
        }
      }
      if (yeniler.length) Depo.yazJson(AYAR.DEPO_ROZET, this.acik);
      return yeniler;
    }
  }

  // ------------------------------------------------------------------------
  // Oyun — durum makinesi: menu, oynuyor, dusuyor, bitiyor, bitti, canlanma, kartpostal
  // ------------------------------------------------------------------------
  class Oyun {
    constructor() {
      this.kap = ogeAl('oyunKabi');
      this.tuval = ogeAl('oyunTuvali');
      this.ctx = this.tuval.getContext('2d');
      this.ogeler = {
        ustBilgi: ogeAl('ustBilgi'),
        skor: ogeAl('skorDegeri'),
        katman: ogeAl('katmanDegeri'),
        kombo: ogeAl('komboDegeri'),
        komboKutusu: ogeAl('komboKutusu'),
        modEtiketi: ogeAl('modEtiketi'),
        denge: ogeAl('dengeGostergesi'),
        btnSes: ogeAl('btnSes'),
        btnTamamla: ogeAl('btnKuleyiTamamla'),
        menu: ogeAl('menuEkrani'),
        btnZen: ogeAl('btnZenModu'),
        btnGunluk: ogeAl('btnGunlukMod'),
        gunlukEtiket: ogeAl('gunlukEtiket'),
        enIyi: ogeAl('enIyiSkor'),
        bitti: ogeAl('oyunBittiEkrani'),
        sonSkor: ogeAl('sonSkor'),
        sonKatman: ogeAl('sonKatman'),
        btnCanlan: ogeAl('btnCanlan'),
        btnKartpostal: ogeAl('btnKartpostal'),
        btnYeniden: ogeAl('btnYenidenOyna'),
        btnMenu: ogeAl('btnMenu'),
        canlanma: ogeAl('canlanmaEkrani'),
        geriSayim: ogeAl('geriSayim'),
        kartpostal: ogeAl('kartpostalEkrani'),
        btnIndir: ogeAl('btnIndir'),
        btnPaylas: ogeAl('btnPaylas'),
        btnKartYeniden: ogeAl('btnKartpostalYeniden'),
        btnKartMenu: ogeAl('btnKartpostalMenu'),
        bildirim: ogeAl('bildirim'),
        ruzgar: ogeAl('ruzgarEtiketi'),
        btnSonuc: ogeAl('btnSonuc'),
        btnKartSonuc: ogeAl('btnKartpostalSonuc'),
        rozetIzgarasi: ogeAl('rozetIzgarasi'),
        rozetSayaci: ogeAl('rozetSayaci'),
        rozetBilgisi: ogeAl('rozetBilgisi'),
        paletSecici: ogeAl('paletSecici'),
        gecmisListesi: ogeAl('gecmisListesi'),
        paletBilgisi: ogeAl('paletBilgisi'),
        ipucu: ogeAl('ipucu'),
        ipucuSimge: ogeAl('ipucuSimge'),
        ipucuBaslik: ogeAl('ipucuBaslik'),
        ipucuMetin: ogeAl('ipucuMetin')
      };

      this.ses = new SesMotoru();
      this.arkaPlan = new ArkaPlan();
      this.parcaciklar = new ParcacikSistemi();
      this.kamera = new Kamera();
      const oyun = this;
      this.kule = new KuleYoneticisi(function (hiz, nokta) {
        oyun.carpismaOldu(hiz, nokta);
      });

      this.durum = 'menu';
      this.mod = 'zen';
      this.tohum = 0;
      this.uretici = null;
      this.skor = 0;
      this.katman = 0;
      this.enYuksekKatman = 0;
      this.kombo = 0;
      this.canlanmaKullanildi = false;
      this.bitisSayaci = 0;
      this.canlanmaBitis = 0;
      this.sonGeriSayim = -1;
      this.kartpostalBaslangic = 0;
      this.kartpostalBilgisi = null;
      this.sarkacOrani = 0.24;
      this.gosterilenEgim = 0;
      this.yazilanEgim = 99;
      this.birikim = 0;
      this.sonZaman = null;
      this.bildirimZamanlayici = null;
      this.paylasimVar = KartpostalOlusturucu.paylasimDestegi();
      this.enIyiSkor = parseInt(Depo.oku(AYAR.DEPO_EN_IYI, '0'), 10) || 0;
      this.rozetler = new RozetYoneticisi();
      this.mevsim = 0;
      this.enUzunKombo = 0;
      this.kusursuzSayisi = 0;
      this.hizPuaniToplami = 0;
      this.bekleyisAdimi = 0;
      this.birakisSuresi = 0;
      this.yeniRekor = false;
      this.sertKusursuz = false;
      this.ozelSayisi = 0;
      this.ozelTurleri = {};
      this.ruzgarliTas = 0;
      this.birakisGecmisi = [];   // her bırakış: 'k' kusursuz, 'n' normal
      this.devrildi = false;
      this.ruzgar = 0;
      this.sarsinti = 0;
      this.ipucuZamanlayici = null;
      this.ipucuTuru = '';
      const gorulen = Depo.okuJson(AYAR.DEPO_IPUCU, []);
      this.gorulenIpuclari = Array.isArray(gorulen) ? gorulen : [];
      this.bolum = null;
      this.ayarlarAcik = false;
      titresimKapali = Depo.oku(AYAR.DEPO_TITRESIM, '0') === '1';
      this.temaAyarla(Depo.okuJson(AYAR.DEPO_TEMA, 'sade'), false);   // ilk açılışta sade görünüm
      const kayitliPalet = Depo.oku(AYAR.DEPO_PALET, 'nehir');
      for (let i = 0; i < PALET_SETLERI.length; i++) {
        if (PALET_SETLERI[i].kimlik === kayitliPalet && this.rozetler.paletPuani() >= PALET_SETLERI[i].esik) etkinPaletSeti = i;
      }

      this.tuval.style.touchAction = 'none';
      this.olaylariBagla();
      this.boyutlandir();
      this.sesDugmesiniGuncelle();
      this.menuyuGoster();

      this.dongu = this.dongu.bind(this);
      window.requestAnimationFrame(this.dongu);
    }

    // ---------------------------- Girdi & olaylar -------------------------
    olaylariBagla() {
      const oyun = this;
      const o = this.ogeler;

      function tuvaleBasildi(olay) {
        if (olay.cancelable) olay.preventDefault();
        if (olay.isPrimary === false) return;
        if (typeof olay.button === 'number' && olay.button > 0) return;
        oyun.ses.baslat();
        oyun.tasiBirak();
      }

      if (window.PointerEvent) {
        this.tuval.addEventListener('pointerdown', tuvaleBasildi, { passive: false });
        // Dokunma hareketlerini (kaydırma/yakınlaştırma) engelle; bırakma pointerdown'dadır
        this.tuval.addEventListener('touchstart', function (olay) {
          if (olay.cancelable) olay.preventDefault();
        }, { passive: false });
      } else {
        // Çok eski tarayıcılar: touchstart varsayılanı engellendiği için mousedown çift tetiklenmez
        this.tuval.addEventListener('touchstart', tuvaleBasildi, { passive: false });
        this.tuval.addEventListener('mousedown', tuvaleBasildi);
      }
      this.tuval.addEventListener('contextmenu', function (olay) {
        olay.preventDefault();
      });

      window.addEventListener('keydown', function (olay) {
        const bosluk = olay.code === 'Space' || olay.key === ' ' || olay.key === 'Spacebar';
        const giris = olay.key === 'Enter';
        if (!bosluk && !giris) return;
        if (oyun.durum !== 'oynuyor' && oyun.durum !== 'dusuyor') return; // menülerde düğmeler klavyeyle çalışsın
        // Odak bir düğmedeyse tuş o düğmeyi etkinleştirsin (ses / Kuleyi Tamamla)
        if (olay.target && olay.target.closest && olay.target.closest('button, a, input')) return;
        olay.preventDefault();
        if (olay.repeat) return;
        oyun.ses.baslat();
        oyun.tasiBirak();
      });

      function tikla(oge, islev) {
        if (!oge) return;
        oge.addEventListener('click', function (olay) {
          olay.preventDefault();
          oyun.ses.baslat();
          islev();
          if (oge.blur) oge.blur();
        });
      }

      tikla(o.btnZen, function () { oyun.oyunuBaslat('zen'); });
      tikla(o.btnGunluk, function () { oyun.oyunuBaslat('gunluk'); });
      tikla(ogeAl('btnAyarlar'), function () { oyun.ayarlariAc(); });
      tikla(ogeAl('btnMenuAyarlar'), function () { oyun.ayarlariAc(); });
      tikla(ogeAl('btnAyarlarKapat'), function () { oyun.ayarlariKapat(); });
      const ayarDugmeleri = document.querySelectorAll('[data-ayar]');
      for (let i = 0; i < ayarDugmeleri.length; i++) {
        (function (dugme) {
          tikla(dugme, function () { oyun.ayarDegistir(dugme.getAttribute('data-ayar'), dugme.getAttribute('data-deger')); });
        })(ayarDugmeleri[i]);
      }
      tikla(o.btnTamamla, function () { oyun.kuleyiTamamla(); });
      tikla(o.btnCanlan, function () { oyun.canlanmayiBaslat(); });
      tikla(o.btnKartpostal, function () { oyun.kartpostalaGec(); });
      tikla(o.btnYeniden, function () { oyun.oyunuBaslat(oyun.mod, oyun.bolum ? oyun.bolum.no : 0); });
      tikla(o.btnMenu, function () { oyun.menuyuGoster(); });
      tikla(o.btnIndir, function () { oyun.kartpostaliIndir(); });
      tikla(o.btnPaylas, function () { oyun.kartpostaliPaylas(); });
      tikla(o.btnKartYeniden, function () { oyun.oyunuBaslat(oyun.mod, oyun.bolum ? oyun.bolum.no : 0); });
      tikla(o.btnKartMenu, function () { oyun.menuyuGoster(); });
      // Menü alt görünümleri (görevler, palet, geçmiş) ve geri düğmeleri
      tikla(ogeAl('btnArcade'), function () { oyun.bolumleriCiz(); oyun.menuGorunumu('menuBolumler'); });
      tikla(ogeAl('btnSonrakiBolum'), function () { oyun.oyunuBaslat('arcade', oyun.bolum ? oyun.bolum.no + 1 : 1); });
      tikla(ogeAl('btnBolumYeniden'), function () { oyun.oyunuBaslat('arcade', oyun.bolum ? oyun.bolum.no : 1); });
      tikla(ogeAl('btnBolumKartpostal'), function () { oyun.kartpostalaGec(); });
      tikla(ogeAl('btnBolumler'), function () { oyun.menuyuGoster(); oyun.bolumleriCiz(); oyun.menuGorunumu('menuBolumler'); });
      tikla(ogeAl('btnRozetler'), function () { oyun.menuGorunumu('menuRozetler'); });
      tikla(ogeAl('btnPaletler'), function () { oyun.menuGorunumu('menuPaletler'); });
      tikla(ogeAl('btnGecmis'), function () { oyun.menuGorunumu('menuGecmis'); });
      const geriDugmeleri = document.querySelectorAll('[data-menu-geri]');
      for (let i = 0; i < geriDugmeleri.length; i++) {
        tikla(geriDugmeleri[i], function () { oyun.menuGorunumu('menuAna'); });
      }
      tikla(o.btnSonuc, function () { oyun.sonucuPaylas(o.btnSonuc); });
      tikla(o.btnKartSonuc, function () { oyun.sonucuPaylas(o.btnKartSonuc); });

      window.addEventListener('resize', function () { oyun.boyutlandir(); });
      window.addEventListener('orientationchange', function () {
        window.setTimeout(function () { oyun.boyutlandir(); }, 120);
      });
      if (window.ResizeObserver && this.kap) {
        new ResizeObserver(function () { oyun.boyutlandir(); }).observe(this.kap);
      }
      document.addEventListener('visibilitychange', function () {
        // Sekme gizlenince biriken zamanı at: geri dönüldüğünde fizik sıçramasın
        oyun.sonZaman = null;
        oyun.birikim = 0;
        // Geri dönüldüğünde kesintiye uğramış ses bağlamını sürdürmeyi dene
        // (bağlam henüz yoksa oluşturma: ilk kullanıcı hareketini bekler)
        if (document.hidden) oyun.ses.duraklat();
        else if (oyun.ses.baglam) oyun.ses.baslat();
      });
    }

    boyutlandir() {
      const kaynak = this.kap || this.tuval;
      const genislik = kaynak.clientWidth || window.innerWidth || 360;
      const yukseklik = kaynak.clientHeight || window.innerHeight || 640;
      const oran = sinirla(window.devicePixelRatio || 1, 1, 2.5);
      this.sarkacOraniniOlc(yukseklik);
      const g = Math.max(1, Math.round(genislik * oran));
      const y = Math.max(1, Math.round(yukseklik * oran));
      if (this.tuval.width !== g || this.tuval.height !== y) {
        this.tuval.width = g;
        this.tuval.height = y;
        // Boyut değişince kamerayı hedefe oturt (döndürmede sıçrama olmasın)
        this.kameraHedefiniGuncelle();
        this.kamera.aninda();
      }
    }

    /**
     * Sarkaç taşının ekrandaki yükseklik oranını üst alanın gerçek yüksekliğinden hesaplar:
     * taş, denge göstergesinin cam kutusunun arkasında kalmasın, hemen altında salınsın.
     */
    sarkacOraniniOlc(kapYuksekligi) {
      const ustAlan = this.ogeler.denge ? this.ogeler.denge.closest('.ustAlan') : null;
      let altKenar = 0;
      if (ustAlan && this.kap && kapYuksekligi > 0) {
        altKenar = ustAlan.getBoundingClientRect().bottom - this.kap.getBoundingClientRect().top;
      }
      if (!(altKenar > 0) || !(kapYuksekligi > 0)) {
        this.sarkacOrani = 0.24;
        return;
      }
      // En yüksek taşın yarısı (dünya birimi → ekran pikseli) + küçük bir nefes payı
      const genislik = (this.kap.clientWidth || window.innerWidth || 360);
      const olcek = Kamera.tabanOlcek(genislik, kapYuksekligi);
      const yariTas = 22 * olcek;
      this.sarkacOrani = sinirla((altKenar + yariTas + 14) / kapYuksekligi, 0.24, 0.4);
    }

    // ---------------------------- Arayüz ----------------------------------
    sesDugmesiniGuncelle() {
      this.ayarlariGuncelle();
    }

    /** Ayarlar ekranındaki düğmeleri geçerli değerlere göre işaretler. */
    ayarlariGuncelle() {
      const degerler = {
        ses: this.ses.kapali ? 'kapali' : 'acik',
        titresim: titresimKapali ? 'kapali' : 'acik',
        tema: gorselTema
      };
      const dugmeler = document.querySelectorAll('[data-ayar]');
      for (let i = 0; i < dugmeler.length; i++) {
        const secili = degerler[dugmeler[i].getAttribute('data-ayar')] === dugmeler[i].getAttribute('data-deger');
        dugmeler[i].setAttribute('aria-pressed', secili ? 'true' : 'false');
        dugmeler[i].classList.toggle('secili', secili);
      }
    }

    ayarDegistir(ayar, deger) {
      if (ayar === 'ses') {
        this.ses.sessizAyarla(deger === 'kapali');
      } else if (ayar === 'titresim') {
        titresimKapali = deger === 'kapali';
        Depo.yaz(AYAR.DEPO_TITRESIM, titresimKapali ? '1' : '0');
        titret(16);   // açıldıysa kısa bir örnek titreşim
      } else if (ayar === 'tema') {
        this.temaAyarla(deger, true);
      }
      this.ayarlariGuncelle();
    }

    /** Ayarlar açıkken oyun bekler: sarkaç durur, süre işlemez. */
    ayarlariAc() {
      this.ayarlarAcik = true;
      this.ayarlariGuncelle();
      goster(ogeAl('ayarlarEkrani'));
    }

    ayarlariKapat() {
      this.ayarlarAcik = false;
      this.sonZaman = null;
      gizle(ogeAl('ayarlarEkrani'));
    }

    /** Üst alanın (HUD, denge kutusu, ses düğmesi) tümünü kap üzerindeki durum sınıfıyla gizler/gösterir. */
    ustAlaniGizle(gizliMi) {
      if (this.kap) this.kap.classList.toggle('ustAlanGizli', gizliMi);
    }

    hudGuncelle() {
      const o = this.ogeler;
      metinYaz(o.skor, this.skor);
      metinYaz(o.katman, this.katman);
      metinYaz(o.kombo, this.kombo); // çarpı işaretini HTML'deki .komboCarpi sağlar
      if (o.komboKutusu) o.komboKutusu.classList.toggle('aktif', this.kombo >= 2);
      if (this.bolum) metinYaz(o.modEtiketi, this.modEtiketiMetni());
    }

    modEtiketiMetni() {
      if (this.bolum) return 'Bölüm ' + this.bolum.no + ' · ' + Math.min(this.katman, this.bolum.hedef) + '/' + this.bolum.hedef + ' katman';
      return this.mod === 'gunluk' ? 'Günlük Meydan Okuma #' + this.tohum : 'Sonsuz Zen Modu';
    }

    /**
     * Kısa bildirim. secenek: { alt: ikinci satır, tur: 'kusursuz'|'bozuldu'|'hiz'|'gorev',
     * dunya: {x, y} }. Dünya noktası verilirse yazı kulenin tepesinden süzülerek yükselir;
     * verilmezse ekranın üst üçte birinde belirir.
     */
    bildirimGoster(metin, secenek) {
      const oge = this.ogeler.bildirim;
      if (!oge) return;
      secenek = secenek || {};
      while (oge.firstChild) oge.removeChild(oge.firstChild);
      const ust = document.createElement('span');
      ust.className = 'bildirimUst';
      ust.textContent = metin;
      oge.appendChild(ust);
      if (secenek.alt) {
        const alt = document.createElement('span');
        alt.className = 'bildirimAlt';
        alt.textContent = secenek.alt;
        oge.appendChild(alt);
      }
      oge.className = 'bildirim-' + (secenek.tur || 'genel');
      this.bildirimNoktasi = secenek.dunya || null;
      if (this.bildirimNoktasi) {
        oge.classList.add('kuleBildirimi');
        this.bildirimiKonumla();
      } else {
        oge.style.left = '';
        oge.style.top = '';
      }
      oge.classList.add('gizli');
      void oge.offsetWidth; // CSS animasyonunu yeniden başlat
      oge.classList.remove('gizli');
      const oyun = this;
      if (this.bildirimZamanlayici) window.clearTimeout(this.bildirimZamanlayici);
      this.bildirimZamanlayici = window.setTimeout(function () {
        oge.classList.add('gizli');
        oyun.bildirimNoktasi = null;
      }, 1700);
    }

    /** Bırakılan taşın biraz üstü: bildirim buradan yükselir. */
    bildirimNoktasiBul(tas) {
      if (!tas || !tas.govde) return null;
      return { x: AYAR.MERKEZ_X, y: tas.govde.position.y - tas.tanim.yukseklik / 2 - 34 };
    }

    /** Kuleye bağlı bildirimi, kamera kaysa da taşın üstünde tutar (her karede çağrılır). */
    bildirimiKonumla() {
      const oge = this.ogeler.bildirim;
      const nokta = this.bildirimNoktasi;
      if (!oge || !nokta) return;
      const g = this.tuval.width;
      const y = this.tuval.height;
      const gorunen = this.tuval.clientHeight;
      if (!(gorunen > 0)) return;
      const olcek = Kamera.tabanOlcek(g, y) * this.kamera.yakinlik;
      const oran = gorunen / y;
      const ekranX = ((nokta.x - this.kamera.x) * olcek + g / 2) * oran;
      let ekranY = ((nokta.y - this.kamera.y) * olcek + y / 2) * oran;
      // Üst bandın (denge yayı) altında kalsın
      const enAz = gorunen * 0.3;
      if (ekranY < enAz) ekranY = enAz;
      const genislik = this.tuval.clientWidth;
      oge.style.left = sinirla(ekranX, genislik * 0.3, genislik * 0.7) + 'px';
      oge.style.top = ekranY + 'px';
    }

    enIyiyiKaydet() {
      if (this.bolum) return;   // arcade bölümleri yıldızla ölçülür, en iyi skoru etkilemez
      if (this.skor > this.enIyiSkor) {
        this.yeniRekor = this.enIyiSkor > 0;   // ilk oyunun skoru "rekor" sayılmaz
        this.enIyiSkor = this.skor;
        Depo.yaz(AYAR.DEPO_EN_IYI, this.enIyiSkor);
      }
    }

    menuyuGoster() {
      // Menüde sahne ilkbahara döner
      this.mevsim = 0;
      this.arkaPlan.mevsimAyarla(0, false);
      const o = this.ogeler;
      this.durum = 'menu';
      this.kule.sifirla();
      this.parcaciklar.temizle();
      this.kombo = 0;
      this.bolum = null;
      gizle(ogeAl('bolumBittiEkrani'));
      gizle(o.bitti);
      gizle(o.canlanma);
      gizle(o.kartpostal);
      gizle(o.btnTamamla);
      gizle(o.bildirim);
      goster(o.ustBilgi);
      goster(o.denge);
      this.ustAlaniGizle(true);
      goster(o.menu);
      metinYaz(o.gunlukEtiket, '#' + GunlukTohum.bugununTohumu());
      metinYaz(o.enIyi, this.enIyiSkor);
      const yildizlar = this.arcadeOku();
      let yildizToplami = 0;
      for (let i = 0; i < yildizlar.length; i++) yildizToplami += yildizlar[i];
      metinYaz(ogeAl('arcadeYildizi'), '★ ' + yildizToplami + '/' + (BOLUM_SAYISI * 3));
      this.ruzgariAyarla(0, null);
      this.rozetleriDenetle(true);   // eski kayıtlardan hak edilenler (arcade yıldızları vb.) sessizce açılır
      this.menuGorunumu('menuAna');
      this.rozetleriCiz();
      this.paletleriCiz();
      this.gecmisiCiz();
      this.kameraHedefiniGuncelle();
    }

    /** Menü panelinde tek bir görünümü gösterir: menuAna, menuBolumler, menuRozetler, menuPaletler, menuGecmis. */
    menuGorunumu(kimlik) {
      const kimlikler = ['menuAna', 'menuBolumler', 'menuRozetler', 'menuPaletler', 'menuGecmis'];
      for (let i = 0; i < kimlikler.length; i++) {
        const oge = ogeAl(kimlikler[i]);
        if (!oge) continue;
        if (kimlikler[i] === kimlik) goster(oge);
        else gizle(oge);
      }
      // Ana görünümde kart yoktur: başlık gökyüzüne yazılır, modlar altta durur
      if (this.ogeler.menu) this.ogeler.menu.classList.toggle('anaGorunum', kimlik === 'menuAna');
    }

    // ---------------------------- Görevler, paletler, geçmiş --------------
    rozetleriCiz() {
      const izgara = this.ogeler.rozetIzgarasi;
      metinYaz(this.ogeler.rozetSayaci, this.rozetler.sayi() + ' / ' + ROZETLER.length);
      if (!izgara) return;
      const oyun = this;
      const svgAd = 'http://www.w3.org/2000/svg';
      izgara.textContent = '';
      for (let i = 0; i < ROZETLER.length; i++) {
        const r = ROZETLER[i];
        const acik = this.rozetler.acikMi(r.kimlik);
        const dugme = document.createElement('button');
        dugme.type = 'button';
        dugme.className = 'rozet rozet-' + r.tur + (acik ? ' acik' : ' kilitli');
        dugme.setAttribute('aria-label', r.ad + (acik ? ', kazanıldı' : ', kilitli') + '. ' + r.aciklama);
        const svg = document.createElementNS(svgAd, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const kullan = document.createElementNS(svgAd, 'use');
        kullan.setAttribute('href', '#' + r.simge);
        svg.appendChild(kullan);
        dugme.appendChild(svg);
        dugme.addEventListener('click', function () {
          const onceki = izgara.querySelector('.secili');
          if (onceki) onceki.classList.remove('secili');
          dugme.classList.add('secili');
          oyun.rozetBilgisiYaz(r, acik);
        });
        izgara.appendChild(dugme);
      }
      this.rozetBilgisiYaz(null);
    }

    /** Rozet ızgarasının altındaki açıklama: seçili rozet ya da genel durum. */
    rozetBilgisiYaz(r, acik) {
      const oge = this.ogeler.rozetBilgisi;
      if (!oge) return;
      oge.textContent = '';
      const baslik = document.createElement('strong');
      const metin = document.createElement('span');
      if (r) {
        baslik.textContent = r.ad + (acik ? ' · kazanıldı' : ' · kilitli');
        metin.textContent = r.aciklama;
      } else {
        baslik.textContent = this.rozetler.sayi() + ' / ' + ROZETLER.length + ' rozet';
        metin.textContent = 'Bir rozete dokun, nasıl kazanılacağını gör. Rozet topladıkça yeni taş paletleri açılır.';
      }
      oge.appendChild(baslik);
      oge.appendChild(metin);
    }

    /** Palet satırının altındaki açıklama; vurgulu: bir palete tıklanınca verilen yanıt. */
    paletBilgisiYaz(metin, vurgulu) {
      const oge = this.ogeler.paletBilgisi;
      if (!oge) return;
      oge.textContent = metin;
      oge.classList.toggle('vurgulu', !!vurgulu);
    }

    paletleriCiz(bilgiyiKoru) {
      const kap = this.ogeler.paletSecici;
      if (!kap) return;
      const oyun = this;
      if (!bilgiyiKoru) {
        const kilitliVar = PALET_SETLERI.some(function (set) { return set.esik > oyun.rozetler.paletPuani(); });
        this.paletBilgisiYaz(kilitliVar
          ? 'Kilitteki sayı, o paleti açmak için gereken rozet sayısıdır. Şimdiye kadar ' +
            this.rozetler.sayi() + ' rozet kazandın.'
          : 'Tüm paletler açık. Taşların rengini buradan seçebilirsin.', false);
      }
      kap.textContent = '';
      for (let i = 0; i < PALET_SETLERI.length; i++) {
        const set = PALET_SETLERI[i];
        const kalan = set.esik - this.rozetler.paletPuani();
        const dugme = document.createElement('button');
        dugme.type = 'button';
        dugme.className = 'paletDugmesi' + (kalan > 0 ? ' kilitli' : '');
        dugme.setAttribute('role', 'radio');
        dugme.setAttribute('aria-checked', i === etkinPaletSeti ? 'true' : 'false');
        dugme.setAttribute('aria-label', set.ad + ' paleti' + (kalan > 0 ? ' (kilitli: ' + kalan + ' rozet daha)' : ''));
        dugme.title = set.ad + (kalan > 0 ? ' · ' + kalan + ' rozet daha' : '');
        const ornek = document.createElement('span');
        ornek.className = 'paletOrnegi';
        ornek.style.background = 'linear-gradient(135deg, ' + set.paletler[0].orta + ' 0 34%, ' +
          set.paletler[2].orta + ' 34% 67%, ' + set.paletler[4].koyu + ' 67% 100%)';
        dugme.appendChild(ornek);
        const ad = document.createElement('span');
        ad.className = 'paletAdi';
        ad.textContent = set.ad;
        dugme.appendChild(ad);
        if (kalan > 0) {
          const kilit = document.createElement('span');
          kilit.className = 'paletKilidi';
          kilit.textContent = String(kalan);
          kilit.setAttribute('aria-hidden', 'true');
          dugme.appendChild(kilit);
        }
        dugme.addEventListener('click', function () {
          if (kalan > 0) {
            oyun.paletBilgisiYaz(set.ad + ' paleti kilitli. Açmak için ' + kalan + ' rozet daha kazan (' +
              oyun.rozetler.paletPuani() + ' / ' + set.esik + ').', true);
            return;
          }
          etkinPaletSeti = i;
          Depo.yaz(AYAR.DEPO_PALET, set.kimlik);
          oyun.paletBilgisiYaz(set.ad + ' paleti seçildi. Yeni oyunda taşlar bu renklerle gelir.', true);
          oyun.paletleriCiz(true);
        });
        kap.appendChild(dugme);
      }
    }

    /** Günlük meydan okuma sonuçları: her gün için en iyi skor, son 7 gün. */
    gunlukSonucuKaydet() {
      if (this.mod !== 'gunluk' || this.skor <= 0) return;
      this.rozetleriDenetle(false, { gunlukBitti: true });
      let kayitlar = Depo.okuJson(AYAR.DEPO_GUNLUK, []);
      if (!Array.isArray(kayitlar)) kayitlar = [];
      let bulunan = null;
      for (let i = 0; i < kayitlar.length; i++) {
        if (kayitlar[i] && kayitlar[i].gun === this.tohum) bulunan = kayitlar[i];
      }
      if (!bulunan) {
        bulunan = { gun: this.tohum, skor: 0, katman: 0, kombo: 0 };
        kayitlar.push(bulunan);
      }
      if (this.skor > bulunan.skor) {
        bulunan.skor = this.skor;
        bulunan.katman = this.enYuksekKatman;
        bulunan.kombo = this.enUzunKombo;
      }
      kayitlar.sort(function (a, b) { return b.gun - a.gun; });
      Depo.yazJson(AYAR.DEPO_GUNLUK, kayitlar.slice(0, 7));
    }

    gecmisiCiz() {
      const liste = this.ogeler.gecmisListesi;
      if (!liste) return;
      liste.textContent = '';
      const kayitlar = Depo.okuJson(AYAR.DEPO_GUNLUK, []);
      if (!Array.isArray(kayitlar) || !kayitlar.length) {
        const bos = document.createElement('li');
        bos.className = 'gecmisBos';
        bos.textContent = 'Henüz günlük meydan okuma oynamadın.';
        liste.appendChild(bos);
        return;
      }
      for (let i = 0; i < kayitlar.length; i++) {
        const k = kayitlar[i];
        if (!k) continue;
        const gun = String(k.gun);
        const satir = document.createElement('li');
        satir.className = 'gecmisSatiri';
        const tarih = document.createElement('span');
        tarih.textContent = gun.slice(6, 8) + '.' + gun.slice(4, 6) + '.' + gun.slice(0, 4);
        const katman = document.createElement('span');
        katman.textContent = k.katman + ' katman';
        const skor = document.createElement('span');
        skor.textContent = k.skor + ' puan';
        satir.appendChild(tarih);
        satir.appendChild(katman);
        satir.appendChild(skor);
        liste.appendChild(satir);
      }
    }

    /**
     * Kulenin katmanından mevsimi bulur (her 10 katmanda bir). anlik: oyun başı ya da
     * canlanma; geçiş yazısı gösterilmez, sahne doğrudan o mevsime oturur.
     */
    mevsimiDenetle(anlik) {
      const mevsim = Math.floor((this.katman || 0) / MEVSIM_ARALIGI) % MEVSIMLER.length;
      if (mevsim === this.mevsim && !anlik) return;
      const degisti = mevsim !== this.mevsim;
      this.mevsim = mevsim;
      this.arkaPlan.mevsimAyarla(mevsim, anlik);
      if (anlik || !degisti) return;
      const oge = ogeAl('mevsimYazisi');
      if (!oge) return;
      oge.querySelector('.mevsimAdi').textContent = MEVSIMLER[mevsim].ad;
      oge.querySelector('.mevsimAlti').textContent = this.katman + '. katman · ' + MEVSIMLER[mevsim].alt;
      oge.className = 'gizli mevsim' + mevsim;
      void oge.offsetWidth;
      oge.classList.remove('gizli');
      this.ses.canak(4);
      this.mevsimYaziBitis = simdi() + 3800;
      if (this.mevsimYaziZamanlayici) window.clearTimeout(this.mevsimYaziZamanlayici);
      this.mevsimYaziZamanlayici = window.setTimeout(function () { oge.classList.add('gizli'); }, 3800);
    }

    /** Kazanılan rozetlerin madalyonları (altında adlarıyla) ortada parlayarak belirir, sonra yükselip söner. */
    rozetLogosuGoster(rozetler) {
      const kap = ogeAl('rozetGosterimi');
      if (!kap) return;
      const svgAd = 'http://www.w3.org/2000/svg';
      kap.textContent = '';
      const liste = rozetler.slice(0, 3);
      for (let i = 0; i < liste.length; i++) {
        const r = liste[i];
        // Madalyon ve altında rozetin adı birlikte belirir
        const kart = document.createElement('span');
        kart.className = 'rozetKarti';
        kart.style.animationDelay = (i * 140) + 'ms';
        const madalyon = document.createElement('span');
        madalyon.className = 'rozet acik rozet-' + r.tur + ' rozetMadalyonu';
        const svg = document.createElementNS(svgAd, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        const kullan = document.createElementNS(svgAd, 'use');
        kullan.setAttribute('href', '#' + r.simge);
        svg.appendChild(kullan);
        madalyon.appendChild(svg);
        const ad = document.createElement('span');
        ad.className = 'rozetKartAdi';
        ad.textContent = r.ad;
        kart.appendChild(madalyon);
        kart.appendChild(ad);
        kap.appendChild(kart);
      }
      kap.setAttribute('aria-label', 'Rozet kazandın: ' + liste.map(function (r) { return r.ad; }).join(', '));
      kap.classList.add('gizli');
      void kap.offsetWidth;
      kap.classList.remove('gizli');
      this.ses.canak(6);
      if (this.rozetGosterimZamanlayici) window.clearTimeout(this.rozetGosterimZamanlayici);
      this.rozetGosterimZamanlayici = window.setTimeout(function () { kap.classList.add('gizli'); }, 2600);
    }

    /** Mevsim yazısı ekrandaysa kalan süre (ms): diğer yazılar o bitene kadar bekler. */
    yaziSirasiBekle() {
      return Math.max(0, (this.mevsimYaziBitis || 0) - simdi() - 500);
    }

    /** Rozet koşullarının baktığı anlık durum: bu oyunun değerleri + kalıcı kayıtlar. */
    rozetDurumu(ek) {
      const gecmis = Depo.okuJson(AYAR.DEPO_GUNLUK, []);
      const gunlukGun = Array.isArray(gecmis) ? gecmis.length : 0;
      const yildizlar = this.arcadeOku();
      let yildiz = 0;
      let bolum = 0;
      for (let i = 0; i < yildizlar.length; i++) {
        yildiz += yildizlar[i];
        if (yildizlar[i] > 0) bolum++;
      }
      const durum = {
        katman: this.enYuksekKatman || 0,
        kombo: this.enUzunKombo || 0,
        kusursuz: this.kusursuzSayisi || 0,
        skor: this.skor || 0,
        ozel: this.ozelSayisi || 0,
        hiz: this.hizPuaniToplami || 0,
        sertKusursuz: !!this.sertKusursuz,
        ilkBesKusursuz: !!(this.birakisGecmisi && this.birakisGecmisi.length >= 5 &&
          this.birakisGecmisi.slice(0, 5).join('') === 'kkkkk'),
        kaygan: (this.ozelTurleri && this.ozelTurleri.kaygan) || 0,
        agir: (this.ozelTurleri && this.ozelTurleri.agir) || 0,
        ruzgarliTas: this.ruzgarliTas || 0,
        canlanma: !!this.canlanmaKullanildi,
        tamamlandi: false,
        gunlukBitti: false,
        gunlukGun: gunlukGun,
        kartpostal: false,
        kartpostalSayisi: parseInt(Depo.oku(AYAR.DEPO_KARTPOSTAL_SAYISI, '0'), 10) || 0,
        arcadeYildiz: yildiz,
        arcadeBolum: bolum
      };
      if (ek) for (const k in ek) durum[k] = ek[k];
      return durum;
    }

    /**
     * Rozetleri denetler; yeni kazanılan olursa yumuşak bir bildirimle haber verir.
     * sessiz: menüde, yalnızca kalıcı kayıtlardan (arcade) hak edilenleri açar.
     */
    rozetleriDenetle(sessiz, ek) {
      const durum = sessiz
        ? this.rozetDurumu({ katman: 0, kombo: 0, kusursuz: 0, skor: 0, ozel: 0, hiz: 0, sertKusursuz: false,
            ilkBesKusursuz: false, kaygan: 0, agir: 0, ruzgarliTas: 0, canlanma: false })
        : this.rozetDurumu(ek);
      const yeniler = this.rozetler.denetle(durum);
      if (!yeniler.length) return false;
      this.rozetleriCiz();
      if (sessiz) return true;
      const oyun = this;
      const goster = function () {
        oyun.rozetLogosuGoster(yeniler);
        titret([15, 40, 15]);
      };
      // Mevsim yazısı ekrandaysa üst üste binmesin: o sönünce gösterilir
      const bekle = this.yaziSirasiBekle();
      if (bekle > 0) window.setTimeout(goster, bekle);
      else goster();
      return true;
    }

    /** Rüzgârı ve sıradaki özel taşı ayarlar; üstteki bilgi etiketini günceller. */
    /** Rüzgâr başlayınca, yön ya da şiddet değişince ortada soluk bir yazı esme yönüne kayarak söner. */
    ruzgarYazisiGoster(ruzgar) {
      const oge = ogeAl('ruzgarYazisi');
      if (!oge) return;
      const guc = ruzgar === 0 ? 0 : 1 + Math.min(2, Math.floor(Math.abs(ruzgar) * 3));
      const anahtar = guc ? guc + (ruzgar < 0 ? 's' : 'r') : '';
      if (anahtar === this.sonRuzgarYazisi) return;
      this.sonRuzgarYazisi = anahtar;
      if (!guc) { gizle(oge); return; }
      const bekle = this.yaziSirasiBekle();
      if (bekle > 0) {
        const oyun = this;
        this.sonRuzgarYazisi = '';   // beklerken değişirse yeniden denensin
        if (this.ruzgarYaziBekleme) window.clearTimeout(this.ruzgarYaziBekleme);
        this.ruzgarYaziBekleme = window.setTimeout(function () {
          if (oyun.ruzgar === ruzgar) oyun.ruzgarYazisiGoster(ruzgar);
        }, bekle);
        return;
      }
      const sol = ruzgar < 0;
      oge.querySelector('.ruzgarYaziUst').textContent = sol ? '‹‹ Rüzgâr' : 'Rüzgâr ››';
      oge.querySelector('.ruzgarYaziAlt').textContent = ['hafif', 'orta', 'sert'][guc - 1] + ' · ' + (sol ? 'sola' : 'sağa');
      oge.className = 'gizli guc' + guc + (sol ? ' solaKayar' : '');
      void oge.offsetWidth; // animasyonu yeniden başlat
      oge.classList.remove('gizli');
      if (this.ruzgarYaziZamanlayici) window.clearTimeout(this.ruzgarYaziZamanlayici);
      this.ruzgarYaziZamanlayici = window.setTimeout(function () { oge.classList.add('gizli'); }, 3600);
    }

    ruzgariAyarla(ruzgar, tanim) {
      this.ruzgar = ruzgar;
      this.ses.ruzgarAyarla(ruzgar);
      this.kule.ruzgarKuvveti = ruzgar * AYAR.RUZGAR_KUVVETI;
      this.arkaPlan.ruzgar = ruzgar;
      if (!tanim) this.ipucuGizle(); // oyun dışı durumlar (menü, oyun sonu, kartpostal)
      const oge = this.ogeler.ruzgar;
      if (!oge) return;
      // Sağ üstte, mührün altında bir işaret dizisi: her biri mürekkep halkalı simge + adı.
      // Rüzgârın yönü simgenin yönüyle, gücü 1-3 çizgiyle gösterilir.
      const isaretler = [];
      if (tanim && OZEL_TASLAR[tanim.tur]) isaretler.push({ tur: tanim.tur, ad: OZEL_TASLAR[tanim.tur].ad.replace(' taş', '') });
      // Rüzgâr köşede değil, sahnede gösterilir: soluk yazı + sis + yapraklar
      this.ruzgarYazisiGoster(ruzgar);
      const anahtar = isaretler.map(function (i) { return i.tur + (i.guc || '') + (i.sol ? 's' : ''); }).join('|');
      if (!isaretler.length) {
        this.sonEtiketMetni = '';
        oge.textContent = '';
        gizle(oge);
        return;
      }
      if (anahtar === this.sonEtiketMetni && !oge.classList.contains('gizli')) return;
      this.sonEtiketMetni = anahtar;
      // Yalnızca haber verir: birkaç saniye sonra solar, oyun boyunca göz çekmez
      oge.classList.remove('soluk');
      if (this.etiketSolmaZamanlayici) window.clearTimeout(this.etiketSolmaZamanlayici);
      this.etiketSolmaZamanlayici = window.setTimeout(function () { oge.classList.add('soluk'); }, 2600);
      const svgAd = 'http://www.w3.org/2000/svg';
      oge.textContent = '';
      for (let i = 0; i < isaretler.length; i++) {
        const is = isaretler[i];
        const satir = document.createElement('span');
        satir.className = 'durumIsareti durum-' + is.tur + (is.sol ? ' solaDogru' : '');
        satir.style.animationDelay = (i * 160) + 'ms';
        const halka = document.createElement('span');
        halka.className = 'durumHalkasi';
        const svg = document.createElementNS(svgAd, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const kullan = document.createElementNS(svgAd, 'use');
        kullan.setAttribute('href', '#durum-' + is.tur);
        svg.appendChild(kullan);
        halka.appendChild(svg);
        const yazi = document.createElement('span');
        yazi.className = 'durumYazisi';
        const ad = document.createElement('span');
        ad.className = 'durumAdi';
        ad.textContent = is.ad;
        yazi.appendChild(ad);
        satir.appendChild(yazi);
        if (is.guc) {
          // Rüzgâr: esme yönünde akan 1-3 ok ve yönü gösteren büyük ok (şiddet/yön ekran okuyucuya aria-label ile söylenir)
          satir.classList.add('guc' + is.guc);
          const oklar = document.createElement('span');
          oklar.className = 'ruzgarOklari';
          for (let k = 0; k < 3; k++) {
            const c = document.createElement('i');
            c.textContent = is.sol ? '‹' : '›';
            if (k < is.guc) c.className = 'dolu';
            oklar.appendChild(c);
          }
          if (is.sol) satir.insertBefore(oklar, yazi);
          else satir.appendChild(oklar);
        }
        if (is.sol) satir.insertBefore(halka, satir.firstChild);
        else satir.appendChild(halka);
        oge.appendChild(satir);
      }
      oge.setAttribute('aria-label', isaretler.map(function (i) { return i.tur === 'ruzgar' ? 'Rüzgâr ' + (i.sol ? 'sola' : 'sağa') + ', güç ' + i.guc : OZEL_TASLAR[i.tur].ad; }).join(', '));
      goster(oge);
    }

    /** Altta kısa bir bilgi kartı gösterir (özel taşın özelliği, rüzgâr, ilk dokunuş). */
    ipucuGoster(tur, baslik, metin, sure) {
      const o = this.ogeler;
      if (!o.ipucu) return;
      this.ipucuTuru = tur;
      if (o.ipucuSimge) o.ipucuSimge.className = 'ipucuSimge ' + tur;
      metinYaz(o.ipucuBaslik, baslik);
      metinYaz(o.ipucuMetin, metin);
      o.ipucu.classList.add('gizli');
      void o.ipucu.offsetWidth; // giriş animasyonunu yeniden başlat
      o.ipucu.classList.remove('gizli');
      if (this.ipucuZamanlayici) window.clearTimeout(this.ipucuZamanlayici);
      this.ipucuZamanlayici = window.setTimeout(function () {
        o.ipucu.classList.add('gizli');
      }, sure || 4200);
    }

    /** Bir konuyu yalnızca daha önce hiç gösterilmediyse gösterir. Dönüş: gösterildi mi. */
    ipucuBirKez(tur, baslik, metin, sure) {
      if (this.gorulenIpuclari.indexOf(tur) !== -1) return false;
      this.gorulenIpuclari.push(tur);
      Depo.yazJson(AYAR.DEPO_IPUCU, this.gorulenIpuclari);
      this.ipucuGoster(tur, baslik, metin, sure);
      return true;
    }

    ipucuGizle() {
      if (this.ipucuZamanlayici) window.clearTimeout(this.ipucuZamanlayici);
      this.ipucuZamanlayici = null;
      this.ipucuTuru = '';
      gizle(this.ogeler.ipucu);
    }

    // ---------------------------- Sonuç paylaşımı -------------------------
    sonucMetni() {
      const baslik = this.mod === 'gunluk' ? 'Denge Kulesi #' + this.tohum : (this.bolum ? 'Denge Kulesi · Bölüm ' + this.bolum.no : 'Denge Kulesi · Zen');
      const azami = 30;
      let dizi = '';
      const gecmis = this.birakisGecmisi;
      for (let i = 0; i < gecmis.length && i < azami; i++) dizi += gecmis[i] === 'k' ? '🌸' : '🪨';
      if (gecmis.length > azami) dizi += '…';
      if (this.devrildi) dizi += '💥';
      const adres = /^https?:$/.test(window.location.protocol)
        ? window.location.origin + window.location.pathname
        : AYAR.SITE_ADRESI;
      return baslik + '\n' +
        this.enYuksekKatman + ' katman · ' + this.skor + ' puan · en uzun kombo x' + this.enUzunKombo + '\n' +
        (this.hizPuaniToplami > 0 ? 'Hız puanı +' + this.hizPuaniToplami + '\n' : '') +
        (dizi ? dizi + '\n' : '') + adres;
    }

    /** Sonucu panoya kopyalar; dokunmatik cihazda paylaşım sayfasını açar. */
    sonucuPaylas(dugme) {
      const oyun = this;
      const metin = this.sonucMetni();
      const etiket = dugme ? dugme.querySelector('.dugmeMetni') : null;
      const eskiEtiket = etiket ? etiket.textContent : '';
      function bildir(mesaj) {
        // Bildirim balonu oyun sonu panelinin altında kalabildiği için düğme de yanıt verir
        oyun.bildirimGoster(mesaj);
        if (!etiket) return;
        etiket.textContent = mesaj;
        window.setTimeout(function () { etiket.textContent = eskiEtiket; }, 1600);
      }
      function kopyala() {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(metin).then(function () {
            bildir('Kopyalandı');
          }).catch(function () {
            bildir(eskiYontemleKopyala() ? 'Kopyalandı' : 'Kopyalanamadı');
          });
        } else {
          bildir(eskiYontemleKopyala() ? 'Kopyalandı' : 'Kopyalanamadı');
        }
      }
      function eskiYontemleKopyala() {
        try {
          const alan = document.createElement('textarea');
          alan.value = metin;
          alan.setAttribute('readonly', '');
          alan.style.position = 'fixed';
          alan.style.opacity = '0';
          document.body.appendChild(alan);
          alan.select();
          const tamam = document.execCommand('copy');
          document.body.removeChild(alan);
          return tamam;
        } catch (hata) {
          return false;
        }
      }
      const dokunmatik = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (dokunmatik && navigator.share) {
        navigator.share({ text: metin }).catch(function (hata) {
          if (!hata || hata.name !== 'AbortError') kopyala();
        });
        return;
      }
      kopyala();
    }

    // ---------------------------- Oyun akışı ------------------------------
    oyunuBaslat(mod, bolumNo) {
      const o = this.ogeler;
      this.mod = mod === 'gunluk' ? 'gunluk' : (mod === 'arcade' ? 'arcade' : 'zen');
      this.bolum = this.mod === 'arcade' ? bolumTanimi(sinirla(Math.round(bolumNo) || 1, 1, BOLUM_SAYISI)) : null;
      // Arcade bölümünün taş dizisi sabittir: aynı bölüm her denemede aynı taşları verir
      this.tohum = this.mod === 'gunluk' ? GunlukTohum.bugununTohumu()
        : (this.bolum ? 7000 + this.bolum.no * 131 : GunlukTohum.rastgeleTohum());
      this.uretici = new TasUretici(new GunlukTohum(this.tohum));
      if (this.bolum) {
        this.uretici.darlik = this.bolum.darlik;
        this.uretici.ozelCarpan = this.bolum.ozelCarpan;
      }
      gizle(ogeAl('bolumBittiEkrani'));
      this.kule.sifirla();
      this.parcaciklar.temizle();
      this.skor = 0;
      this.katman = 0;
      this.enYuksekKatman = 0;
      this.kombo = 0;
      this.canlanmaKullanildi = false;
      this.mevsimiDenetle(true);
      this.kartpostalBilgisi = null;
      this.birikim = 0;
      this.sonZaman = null;
      this.enUzunKombo = 0;
      this.kusursuzSayisi = 0;
      this.hizPuaniToplami = 0;
      this.bekleyisAdimi = 0;
      this.birakisSuresi = 0;
      this.yeniRekor = false;
      this.sertKusursuz = false;
      this.ozelSayisi = 0;
      this.ozelTurleri = {};
      this.ruzgarliTas = 0;
      this.birakisGecmisi = [];
      this.devrildi = false;
      this.sarsinti = 0;

      gizle(o.menu);
      gizle(o.bitti);
      gizle(o.canlanma);
      gizle(o.kartpostal);
      gizle(o.bildirim);
      goster(o.ustBilgi);
      goster(o.denge);
      this.ustAlaniGizle(false);
      if (this.bolum) gizle(o.btnTamamla);
      else goster(o.btnTamamla);
      goster(o.btnCanlan);
      metinYaz(o.modEtiketi, this.modEtiketiMetni());
      this.hudGuncelle();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

      // Üst alan artık görünür ve mod etiketi dolu: sarkacın ekran konumunu yeniden ölç
      this.sarkacOraniniOlc(this.kap ? this.kap.clientHeight : 0);
      this.siradakiTasiHazirla();
      this.durum = 'oynuyor';
      this.kameraHedefiniGuncelle();
      this.kamera.aninda();
    }

    siradakiTasiHazirla() {
      this.bekleyisAdimi = 0;     // taş salınırken geçen fizik adımı (oyun zamanı)
      const tanim = this.uretici.uret();
      this.kule.sarkacOlustur(tanim, this.katman + (this.bolum ? this.bolum.hizEki : 0));
      // Rüzgâr yükseldikçe sertleşir; çok hafif esintiler yok sayılır
      let ruzgar = 0;
      if (this.bolum) {
        // Arcade: rüzgâr bölümün kuralıdır; ikinci taştan itibaren eser
        if (this.bolum.ruzgar > 0 && this.katman >= 2) {
          ruzgar = tanim.ruzgar * this.bolum.ruzgar;
          if (Math.abs(ruzgar) < 0.12) ruzgar = 0;
        }
      } else if (this.katman >= AYAR.RUZGAR_BASLANGICI) {
        ruzgar = tanim.ruzgar * sinirla((this.katman - AYAR.RUZGAR_BASLANGICI + 2) / 12, 0, 1);
        if (Math.abs(ruzgar) < 0.12) ruzgar = 0;
      }
      this.ruzgariAyarla(ruzgar, tanim);
      // Bilgi kartı: her konu (özel taş türü, rüzgâr, ilk dokunuş) yalnızca ilk karşılaşmada
      // bir kez anlatılır; sonraki oyunlarda bir daha gösterilmez.
      const ozel = OZEL_TASLAR[tanim.tur];
      let gosterildi = false;
      if (ozel) {
        gosterildi = this.ipucuBirKez(tanim.tur, ozel.ad, ozel.bilgi);
      }
      if (!gosterildi && ruzgar !== 0) {
        gosterildi = this.ipucuBirKez('ruzgar', 'Rüzgâr çıktı', 'Havadaki taşı ok yönünde sürükler. Taşı biraz rüzgârın geldiği tarafa bırak.', 5200);
      }
      if (!gosterildi && tanim.sira === 0) {
        gosterildi = this.ipucuBirKez('dokunus', 'Dokun ve bırak', 'Taş alttakinin tam ortasına inerse Kusursuz Denge olur ve kombo başlar.', 5200);
      }
      if (!gosterildi && OZEL_TASLAR[this.ipucuTuru]) {
        // Önceki özel taşın kartı, sonraki taş gelince ekranda kalmasın
        this.ipucuGizle();
      }
    }

    /** Tek dokunuş: salınan taşı bırak. */
    tasiBirak() {
      if (this.durum !== 'oynuyor' || !this.kule.sarkac) return;
      if (this.kule.birak()) {
        this.birakisSuresi = this.bekleyisAdimi * AYAR.FIZIK_ADIMI;
        this.durum = 'dusuyor';
      }
    }

    /** Bırakış süresine göre ek puan: çabuk bırakış tam puan, bekledikçe doğrusal azalır. */
    hizPuaniHesapla(sure) {
      const oran = 1 - (sure - AYAR.HIZ_TAM_SURE) / (AYAR.HIZ_SIFIR_SURE - AYAR.HIZ_TAM_SURE);
      return Math.round(AYAR.HIZ_PUANI * sinirla(oran, 0, 1));
    }

    carpismaOldu(hiz, nokta) {
      if (this.durum === 'menu') return;
      this.ses.carpisma(hiz);
      // Sert inişte ekran hafifçe sarsılır
      if (!AZ_HAREKET && this.durum === 'dusuyor') {
        this.sarsinti = Math.max(this.sarsinti, sinirla((hiz - 2.5) / 6, 0, 1));
      }
      if (hiz > 2.5) this.parcaciklar.toz(nokta.x, nokta.y, sinirla(hiz / 12, 0, 1));
    }

    /** Sabit zaman adımlı tek fizik adımı + oyun kuralları. */
    fizikAdimi() {
      if (this.durum === 'oynuyor') {
        this.bekleyisAdimi++;
        this.kule.sarkaciIlerlet();
        this.kule.adim();
        if (this.kule.yikildiMi()) this.oyunBitti();
      } else if (this.durum === 'dusuyor') {
        this.kule.adim();
        if (this.kule.yikildiMi()) {
          this.oyunBitti();
        } else if (this.kule.yerlestiMi()) {
          this.dusmeyiDegerlendir();
        }
      } else if (this.durum === 'bitiyor') {
        this.kule.adim();
        this.bitisSayaci--;
        if (this.bitisSayaci <= 0) this.bitisEkraniniGoster();
      }
    }

    dusmeyiDegerlendir() {
      const sonuc = this.kule.dusenDegerlendir();
      if (!sonuc.gecerli) {
        this.oyunBitti();
        return;
      }
      this.katman = this.kule.yerlesmisSayisi();
      if (this.katman > this.enYuksekKatman) this.enYuksekKatman = this.katman;
      const hizPuani = this.hizPuaniHesapla(this.birakisSuresi);
      const hizEki = hizPuani > 0 ? ' · Hız +' + hizPuani : '';
      let puan = AYAR.KATMAN_PUANI + hizPuani;
      this.hizPuaniToplami += hizPuani;
      this.birakisGecmisi.push(sonuc.kusursuz ? 'k' : 'n');
      if (OZEL_TASLAR[sonuc.tas.tanim.tur]) {
        this.ozelSayisi++;
        this.ozelTurleri[sonuc.tas.tanim.tur] = (this.ozelTurleri[sonuc.tas.tanim.tur] || 0) + 1;
      }
      if (this.ruzgar) this.ruzgarliTas++;
      if (sonuc.kusursuz) {
        this.kombo++;
        this.kusursuzSayisi++;
        if (Math.abs(this.ruzgar || 0) >= 2 / 3) this.sertKusursuz = true;
        if (this.kombo > this.enUzunKombo) this.enUzunKombo = this.kombo;
        titret(this.kombo >= 3 ? [12, 30, 20] : 16);
        puan += AYAR.KOMBO_PUANI * this.kombo;
        const tas = sonuc.tas;
        tas.sus = tas.tanim.susTuru;
        tas.susZamani = simdi();
        this.parcaciklar.kusursuzPatlama(
          tas.govde.position.x,
          tas.govde.position.y - tas.tanim.yukseklik / 2,
          tas.tanim.genislik
        );
        this.ses.canak(this.kombo);
        // Kombo eşikleri gökyüzünü değiştirir: 3 altın saat, 6 alacakaranlık, 9 kuzey ışıkları
        const temaAdi = this.kombo === 3 ? ' · Altın Saat' : this.kombo === 6 ? ' · Alacakaranlık' : this.kombo === 9 ? ' · Kuzey Işıkları' : '';
        const ayrintilar = [];
        if (this.kombo >= 2) ayrintilar.push('×' + this.kombo + ' kombo');
        if (temaAdi) ayrintilar.push(temaAdi.replace(' · ', ''));
        else if (hizPuani > 0) ayrintilar.push('hız +' + hizPuani);
        this.bildirimGoster('Kusursuz Denge!', { alt: ayrintilar.join(' · '), tur: 'kusursuz', dunya: this.bildirimNoktasiBul(sonuc.tas) });
      } else {
        if (this.kombo >= 2) {
          this.arkaPlan.komboKirildi();
          this.bildirimGoster('Kombo bozuldu', { alt: hizPuani > 0 ? 'hız +' + hizPuani : '', tur: 'bozuldu', dunya: this.bildirimNoktasiBul(sonuc.tas) });
        } else if (hizPuani > 0) {
          this.bildirimGoster('Hızlı bırakış', { alt: 'hız +' + hizPuani, tur: 'hiz', dunya: this.bildirimNoktasiBul(sonuc.tas) });
        }
        this.kombo = 0;
      }
      this.skor += puan;
      this.hudGuncelle();
      this.mevsimiDenetle(false);
      this.rozetleriDenetle(false);
      if (this.bolum && this.katman >= this.bolum.hedef) {
        this.bolumTamamlandi();
        return;
      }
      this.siradakiTasiHazirla();
      this.durum = 'oynuyor';
    }

    /** Arcade ilerlemesi: { yildiz: [bölüm başına 0..3] }. */
    arcadeOku() {
      const kayit = Depo.okuJson(AYAR.DEPO_ARCADE, null);
      const yildiz = [];
      for (let i = 0; i < BOLUM_SAYISI; i++) {
        const v = kayit && Array.isArray(kayit.yildiz) ? Math.round(kayit.yildiz[i]) : 0;
        yildiz.push(v >= 1 && v <= 3 ? v : 0);
      }
      return yildiz;
    }

    /** Bölüm açık mı: ilk bölüm hep açık, diğerleri bir önceki bitince açılır. */
    bolumAcikMi(no, yildiz) {
      return no === 1 || yildiz[no - 2] > 0;
    }

    static yildizMetni(adet) {
      return '★★★'.slice(0, adet) + '☆☆☆'.slice(0, 3 - adet);
    }

    /** Hedef katmana ulaşıldı: yıldızları hesapla, ilerlemeyi kaydet, sonuç ekranını göster. */
    bolumTamamlandi() {
      const b = this.bolum;
      this.durum = 'bolumBitti';
      this.kule.sarkaciKaldir();
      this.ruzgariAyarla(0, null);
      this.ipucuGizle();
      const kazanilan = this.kusursuzSayisi >= b.ucYildiz ? 3 : (this.kusursuzSayisi >= b.ikiYildiz ? 2 : 1);
      const yildiz = this.arcadeOku();
      if (kazanilan > yildiz[b.no - 1]) {
        yildiz[b.no - 1] = kazanilan;
        Depo.yazJson(AYAR.DEPO_ARCADE, { yildiz: yildiz });
      }
      this.rozetleriDenetle(false);
      this.ses.canak(9);
      titret([20, 40, 30]);
      this.parcaciklar.kusursuzPatlama(AYAR.MERKEZ_X, this.kule.tepeY(), 120);
      const yildizOgesi = ogeAl('bolumYildizlari');
      metinYaz(yildizOgesi, Oyun.yildizMetni(kazanilan));
      if (yildizOgesi) yildizOgesi.setAttribute('aria-label', '3 yıldızdan ' + kazanilan);
      metinYaz(ogeAl('bolumBittiBasligi'), 'Bölüm ' + b.no + ' Tamamlandı');
      metinYaz(ogeAl('bolumSkoru'), this.skor);
      metinYaz(ogeAl('bolumKusursuz'), this.kusursuzSayisi + ' / ' + b.hedef);
      metinYaz(ogeAl('bolumIpucu'), kazanilan === 3
        ? (b.no === BOLUM_SAYISI ? 'Bütün bölümleri bitirdin.' : 'Üç yıldız. Sıradaki bölüm açıldı.')
        : '3 yıldız için ' + b.ucYildiz + ' kusursuz bırakış gerekir.');
      const sonraki = ogeAl('btnSonrakiBolum');
      if (b.no >= BOLUM_SAYISI) gizle(sonraki);
      else goster(sonraki);
      gizle(this.ogeler.bildirim);
      goster(ogeAl('bolumBittiEkrani'));
    }

    /**
     * Menüdeki bölüm haritasını çizer: her diyar (5 bölüm) kendi renginde bir sıra olur.
     * Bölümler nehir taşı biçimindedir; biten bölüm yıldızlarını, sıradaki bölüm bir
     * ışık halkasını, kilitli bölüm bir kilit simgesini taşır.
     */
    bolumleriCiz() {
      const kap = ogeAl('bolumIzgarasi');
      if (!kap) return;
      const oyun = this;
      const yildiz = this.arcadeOku();
      const svgAd = 'http://www.w3.org/2000/svg';
      const diyarSiniflari = ['gundogumu', 'altin', 'alaca', 'kuzey'];
      let toplam = 0;
      let siradaki = 0;
      for (let no = 1; no <= BOLUM_SAYISI; no++) {
        if (this.bolumAcikMi(no, yildiz) && yildiz[no - 1] === 0 && !siradaki) siradaki = no;
      }
      kap.textContent = '';
      for (let d = 0; d < BOLUM_DIYARLARI.length; d++) {
        const sira = document.createElement('div');
        sira.className = 'diyar diyar-' + diyarSiniflari[d];
        const baslik = document.createElement('p');
        baslik.className = 'diyarAdi';
        baslik.textContent = BOLUM_DIYARLARI[d];
        sira.appendChild(baslik);
        const taslar = document.createElement('div');
        taslar.className = 'diyarTaslari';
        for (let k = 1; k <= 5; k++) {
          const no = d * 5 + k;
          const acik = this.bolumAcikMi(no, yildiz);
          toplam += yildiz[no - 1];
          const tanim = bolumTanimi(no);
          const dugme = document.createElement('button');
          dugme.type = 'button';
          dugme.className = 'bolumDugmesi bicim' + (no % 4) + (acik ? '' : ' kilitli') +
            (yildiz[no - 1] > 0 ? ' bitti' : '') + (no === siradaki ? ' siradaki' : '');
          dugme.disabled = !acik;
          dugme.setAttribute('aria-label', 'Bölüm ' + no + ', ' + tanim.diyar + ', hedef ' + tanim.hedef + ' katman' +
            (acik ? ', ' + yildiz[no - 1] + ' yıldız' : ', kilitli'));
          if (acik) {
            const sayi = document.createElement('span');
            sayi.className = 'bolumNo';
            sayi.textContent = no;
            const alt = document.createElement('span');
            alt.className = 'bolumYildizi';
            alt.textContent = yildiz[no - 1] > 0 ? Oyun.yildizMetni(yildiz[no - 1]) : tanim.hedef + ' kat';
            dugme.appendChild(sayi);
            dugme.appendChild(alt);
            (function (bolumNo) {
              dugme.addEventListener('click', function () { oyun.oyunuBaslat('arcade', bolumNo); });
            })(no);
          } else {
            const kilit = document.createElementNS(svgAd, 'svg');
            kilit.setAttribute('viewBox', '0 0 24 24');
            kilit.setAttribute('class', 'bolumKilidi');
            kilit.setAttribute('aria-hidden', 'true');
            const kullan = document.createElementNS(svgAd, 'use');
            kullan.setAttribute('href', '#simge-kilit');
            kilit.appendChild(kullan);
            dugme.appendChild(kilit);
          }
          taslar.appendChild(dugme);
        }
        sira.appendChild(taslar);
        kap.appendChild(sira);
      }
      metinYaz(ogeAl('bolumToplami'), toplam + ' / ' + (BOLUM_SAYISI * 3));
    }

    /** Görsel temayı değiştirir; oyun sürüyorsa ekrandaki taşlar da yeni temayla yeniden çizilir. */
    temaAyarla(tema, kaydet) {
      const yeni = tema === 'sade' ? 'sade' : 'gercekci';
      const degisti = yeni !== gorselTema;
      gorselTema = yeni;
      if (kaydet) Depo.yazJson(AYAR.DEPO_TEMA, gorselTema);
      if (degisti && this.kule) {
        for (let i = 0; i < this.kule.taslar.length; i++) {
          this.kule.taslar[i].gorsel = TasCizici.gorselOlustur(this.kule.taslar[i].tanim);
        }
        if (this.kule.sarkac) this.kule.sarkac.tas.gorsel = TasCizici.gorselOlustur(this.kule.sarkac.tas.tanim);
      }
    }

    /**
     * Ana menü arka planı: tepeden sarkan küçük evler (fenerler), kenarlardan uzanan kiraz
     * dalları ve yosun sarkıtları soluk biçimde, hafifçe sallanarak çizilir.
     */
    menuSusleriniCiz(ctx, g, y, zaman) {
      const birim = g / AYAR.DUNYA_GENISLIK;
      const hareket = AZ_HAREKET ? 0 : 1;
      ctx.save();
      ctx.globalAlpha = 0.6;
      // Küçük evler: ipin ucunda sarkaç gibi sallanır
      const evler = [[0.1, 0.19, 1.5, 0.3], [0.27, 0.1, 1.1, 1.9], [0.76, 0.12, 1.2, 3.4], [0.92, 0.22, 1.6, 4.6]];
      for (let i = 0; i < evler.length; i++) {
        const ev = evler[i];
        const aci = Math.sin(zaman * 0.0011 + ev[3]) * 0.11 * hareket;
        const ip = y * ev[1];
        const olcu = birim * ev[2] * 1.9;
        ctx.save();
        ctx.translate(g * ev[0], 0);
        ctx.rotate(aci);
        ctx.strokeStyle = 'rgba(80, 60, 50, 0.9)';
        ctx.lineWidth = Math.max(1, birim * 0.7);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, ip);
        ctx.stroke();
        ctx.translate(0, ip);
        ctx.scale(olcu, olcu);
        const nabiz = 0.75 + 0.25 * Math.sin(zaman / 420 + ev[3]);
        const hale = ctx.createRadialGradient(0, 8, 0, 0, 8, 17);
        hale.addColorStop(0, 'rgba(255, 214, 130, ' + (0.5 * nabiz).toFixed(3) + ')');
        hale.addColorStop(1, 'rgba(255, 214, 130, 0)');
        ctx.fillStyle = hale;
        ctx.beginPath();
        ctx.arc(0, 8, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5f5964';
        ctx.beginPath();
        ctx.moveTo(-8.5, 4.2);
        ctx.quadraticCurveTo(-3, 2.6, 0, -0.4);
        ctx.quadraticCurveTo(3, 2.6, 8.5, 4.2);
        ctx.lineTo(6.4, 5.4);
        ctx.lineTo(-6.4, 5.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7d7781';
        ctx.fillRect(-4.6, 5.4, 9.2, 8);
        ctx.fillStyle = 'rgba(255, 221, 150, ' + (0.8 + 0.2 * nabiz).toFixed(3) + ')';
        ctx.fillRect(-3, 6.6, 2.4, 2.6);
        ctx.fillRect(0.6, 6.6, 2.4, 2.6);
        ctx.fillRect(-1.2, 10, 2.4, 3.4);
        ctx.fillStyle = '#5f5964';
        ctx.fillRect(-6, 13.4, 12, 1.8);
        ctx.restore();
      }
      // Kiraz dalları: kenarlardan içeri uzanır, esintiyle eğilir
      const dallar = [[0, 0.34, 1, 3.4, 0.7], [1, 0.3, -1, 3.0, 2.2], [0, 0.66, 1, 2.6, 3.9], [1, 0.72, -1, 3.2, 5.3]];
      for (let i = 0; i < dallar.length; i++) {
        const d = dallar[i];
        ctx.save();
        ctx.translate(g * d[0], y * d[1]);
        ctx.rotate(Math.sin(zaman * 0.0009 + d[4]) * 0.07 * hareket);
        ctx.scale(birim * d[3], birim * d[3]);
        TasCizici.kirazDaliCiz(ctx, {
          susYonu: d[2], genislik: 10, yukseklik: 8,
          susTohumu: [0.3 + i * 0.15, 0.6, 0.4, 0.7, 0.2, 0.9, 0.5, 0.1, 0.8, 0.35]
        }, 1);
        ctx.restore();
      }
      // Yosun sarkıtları: üst köşelerden iner, uçları daha çok salınır
      const yesiller = ['#6f9a52', '#86b060', '#5d8746', '#9cc474'];
      const sarkitlar = [[0.02, 9, 0.2], [0.06, 6, 1.4], [0.44, 5, 2.3], [0.58, 7, 3.1], [0.97, 9, 4.4], [0.86, 5, 5.2]];
      for (let i = 0; i < sarkitlar.length; i++) {
        const s = sarkitlar[i];
        for (let k = 0; k < s[1]; k++) {
          const oran = k / s[1];
          const salinim = Math.sin(zaman * 0.0013 + s[2] + k * 0.35) * oran * oran * 9 * birim * hareket;
          const yaricap = (5.2 - oran * 2.6) * birim;
          TasCizici.yosunObegi(ctx, g * s[0] + salinim, k * 6.4 * birim, yaricap, yaricap * 1.1, yesiller[(i + k) % yesiller.length]);
        }
      }
      ctx.restore();
    }

    oyunBitti() {
      if (this.durum === 'bitiyor' || this.durum === 'bitti') return;
      this.durum = 'bitiyor';
      this.bitisSayaci = AYAR.BITIS_BEKLEME;
      this.kule.sarkaciKaldir();
      if (this.kombo >= 2) this.arkaPlan.komboKirildi();
      this.kombo = 0;
      this.devrildi = true;
      this.ruzgariAyarla(0, null);
      this.hudGuncelle();
      gizle(this.ogeler.btnTamamla);
      this.ses.dusus();
      titret([40, 60, 90]);
      this.enIyiyiKaydet();
      this.gunlukSonucuKaydet();
    }

    bitisEkraniniGoster() {
      const o = this.ogeler;
      this.durum = 'bitti';
      metinYaz(o.sonSkor, this.skor);
      metinYaz(o.sonKatman, this.enYuksekKatman);
      metinYaz(ogeAl('sonHiz'), this.hizPuaniToplami);
      metinYaz(ogeAl('sonKombo'), '×' + this.enUzunKombo);
      const rekor = ogeAl('sonRekor');
      if (this.yeniRekor) goster(rekor);
      else gizle(rekor);
      if (this.canlanmaKullanildi) gizle(o.btnCanlan);
      else goster(o.btnCanlan);
      this.ustAlaniGizle(true);   // sonuç ekranında üst bant kuleyi ve başlığı örtmesin
      goster(o.bitti);
    }

    // ---------------------------- Canlanma --------------------------------
    canlanmayiBaslat() {
      if (this.durum !== 'bitti' || this.canlanmaKullanildi) return;
      const o = this.ogeler;
      this.canlanmaKullanildi = true;
      this.durum = 'canlanma';
      this.canlanmaBitis = simdi() + AYAR.CANLANMA_SURESI;
      this.sonGeriSayim = -1;
      gizle(o.btnCanlan);
      gizle(o.bitti);
      goster(o.canlanma);
      this.canlanmayiGuncelle(simdi());
    }

    canlanmayiGuncelle(zaman) {
      const kalan = Math.ceil((this.canlanmaBitis - zaman) / 1000);
      if (kalan <= 0) {
        this.canlanmayiBitir();
        return;
      }
      if (kalan !== this.sonGeriSayim) {
        this.sonGeriSayim = kalan;
        metinYaz(this.ogeler.geriSayim, kalan);
        this.ses.tik();
      }
    }

    canlanmayiBitir() {
      const o = this.ogeler;
      this.katman = this.kule.onar();
      this.mevsimiDenetle(true);
      this.kombo = 0;
      this.devrildi = false;
      this.parcaciklar.temizle();
      this.birikim = 0;
      this.sonZaman = null;
      gizle(o.canlanma);
      goster(o.btnTamamla);
      this.ustAlaniGizle(false);
      this.hudGuncelle();
      this.siradakiTasiHazirla();
      this.durum = 'oynuyor';
      this.bildirimGoster('Denge yeniden kuruldu');
    }

    // ---------------------------- Kartpostal ------------------------------
    kuleyiTamamla() {
      if (this.durum !== 'oynuyor' && this.durum !== 'dusuyor') return;
      this.rozetleriDenetle(false, { tamamlandi: true });
      this.kule.sarkaciKaldir();
      this.ruzgariAyarla(0, null);
      this.enIyiyiKaydet();
      this.gunlukSonucuKaydet();
      this.kartpostalaGec();
    }

    /**
     * Kartpostal sözü: yarı yarıya oyunun hikâyesine uyan bir kümeden (yıkım, tamamlanan kule,
     * uzun kombo, yükseklik, gece gökyüzü), kalanı genel sözlerden. Son 12 söz tekrar edilmez.
     */
    kartpostalSozuSec(yikildi, kalan) {
      const kumeler = [yikildi ? 'yikim' : 'tamam'];
      if (this.enUzunKombo >= 5) kumeler.push('kombo');
      if (Math.max(this.enYuksekKatman, kalan) >= 15) kumeler.push('yuksek');
      if (this.enUzunKombo >= 6 || (this.bolum && this.bolum.temaTabani >= 6)) kumeler.push('gece');
      const kume = Math.random() < 0.5
        ? kumeler[Math.floor(Math.random() * kumeler.length)]
        : 'genel';
      const sonlar = Depo.okuJson(AYAR.DEPO_SON_SOZLER, []);
      let adaylar = ZEN_SOZLERI[kume].filter(function (s) { return sonlar.indexOf(s) < 0; });
      if (!adaylar.length) adaylar = ZEN_SOZLERI[kume];
      const soz = adaylar[Math.floor(Math.random() * adaylar.length)];
      sonlar.push(soz);
      Depo.yazJson(AYAR.DEPO_SON_SOZLER, sonlar.slice(-12));
      return soz;
    }

    kartpostalaGec() {
      if (this.durum === 'kartpostal' || this.durum === 'menu' || this.durum === 'canlanma') return;
      const o = this.ogeler;
      // Devrilerek biten oyunda kule, yıkıma yol açan taştan önceki son sağlam hâline geri
      // kurulur: o ana kadarki emek kartpostalda kalır. "Kuleyi Tamamla" ile gelindiyse
      // kule zaten ayaktadır; yalnızca havadaki taş budanır, hafif eğik taşlar korunur.
      if (this.durum === 'bitti') this.kule.goruntuyuGeriYukle();
      else this.kule.onar(0.5);
      this.parcaciklar.temizle();
      const kalan = this.kule.yerlesmisSayisi();
      const tarih = new Date();
      const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
      this.kartpostalBilgisi = {
        katman: Math.max(this.enYuksekKatman, kalan),
        skor: this.skor,
        modEtiketi: this.modEtiketiMetni(),
        soz: this.kartpostalSozuSec(this.durum === 'bitti', kalan), // kozmetik seçim
        // Günlük modda tohum UTC tarihidir; kartpostal da aynı günü göstersin
        tarih: this.mod === 'gunluk'
          ? tarih.getUTCDate() + ' ' + aylar[tarih.getUTCMonth()] + ' ' + tarih.getUTCFullYear()
          : tarih.getDate() + ' ' + aylar[tarih.getMonth()] + ' ' + tarih.getFullYear()
      };
      this.durum = 'kartpostal';
      this.kartpostalBaslangic = simdi();
      gizle(ogeAl('bolumBittiEkrani'));
      gizle(o.bitti);
      gizle(o.btnTamamla);
      gizle(o.ustBilgi);
      gizle(o.denge);
      gizle(o.bildirim);
      this.ustAlaniGizle(true);
      if (o.btnPaylas) {
        if (this.paylasimVar) goster(o.btnPaylas);
        else gizle(o.btnPaylas);
        // Paylaş görünürse İndir ile aynı satırı paylaşır (CSS bu sınıfa bakar)
        if (o.btnPaylas.parentElement) {
          o.btnPaylas.parentElement.classList.toggle('paylasimli', this.paylasimVar);
        }
      }
      goster(o.kartpostal);
    }

    kartpostalDosyaAdi() {
      return 'denge-kulesi-' + (this.mod === 'gunluk' ? this.tohum : (this.bolum ? 'bolum' + this.bolum.no : 'zen')) + '-' + this.skor + '.png';
    }

    /** 1080x1920 PNG veri adresi üretir (ekrandaki kartpostalla aynı resim). */
    kartpostalVerisi() {
      if (!this.kartpostalBilgisi) return null;
      try {
        const tuval = KartpostalOlusturucu.disaAktar(1080, 1920, {
          kule: this.kule,
          arkaPlan: this.arkaPlan,
          zaman: simdi()
        }, this.kartpostalBilgisi);
        return tuval.toDataURL('image/png');
      } catch (hata) {
        return null;
      }
    }

    /** Dosyayı paylaşım sayfasıyla paylaşmayı dener. Söz: başarılı/iptal → true, olmadı → false. */
    paylasmayiDene(veriAdresi) {
      const dosyaAdi = this.kartpostalDosyaAdi();
      let dosya;
      try {
        dosya = KartpostalOlusturucu.veriAdresindenDosya(veriAdresi, dosyaAdi);
        if (!navigator.canShare || !navigator.canShare({ files: [dosya] })) return Promise.resolve(false);
      } catch (hata) {
        return Promise.resolve(false);
      }
      const bilgi = this.kartpostalBilgisi;
      return navigator.share({
        files: [dosya],
        title: 'Denge Kulesi',
        text: bilgi.katman + ' katman, ' + bilgi.skor + ' puan — ' + bilgi.modEtiketi
      }).then(function () {
        return true;
      }).catch(function (hata) {
        // Kullanıcı vazgeçtiyse (AbortError) indirmeye düşme
        return !!hata && hata.name === 'AbortError';
      });
    }

    /** Kaç kartpostal kaydedildiğini sayar (Anı ve Albüm rozetleri). */
    kartpostalSay() {
      const sayi = (parseInt(Depo.oku(AYAR.DEPO_KARTPOSTAL_SAYISI, '0'), 10) || 0) + 1;
      Depo.yaz(AYAR.DEPO_KARTPOSTAL_SAYISI, sayi);
      this.rozetleriDenetle(false, { kartpostal: true, kartpostalSayisi: sayi });
    }

    kartpostaliIndir() {
      const oyun = this;
      const veri = this.kartpostalVerisi();
      if (!veri) {
        this.bildirimGoster('Kartpostal oluşturulamadı');
        return;
      }
      this.kartpostalSay();
      const dokunmatik = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (dokunmatik && this.paylasimVar) {
        // Mobilde: destek varsa paylaşım sayfası; olmazsa indir
        this.paylasmayiDene(veri).then(function (tamam) {
          if (!tamam) KartpostalOlusturucu.indir(veri, oyun.kartpostalDosyaAdi());
        });
        return;
      }
      KartpostalOlusturucu.indir(veri, this.kartpostalDosyaAdi());
      this.bildirimGoster('Kartpostal indirildi');
    }

    kartpostaliPaylas() {
      const oyun = this;
      const veri = this.kartpostalVerisi();
      if (!veri) {
        this.bildirimGoster('Kartpostal oluşturulamadı');
        return;
      }
      this.kartpostalSay();
      this.paylasmayiDene(veri).then(function (tamam) {
        if (!tamam) KartpostalOlusturucu.indir(veri, oyun.kartpostalDosyaAdi());
      });
    }

    // ---------------------------- Kamera & çizim --------------------------
    /** Ekrandaki kartpostalda alt eylem çubuğunun kapladığı yükseklik (tuval pikseli). */
    /** Oyun sonu ekranında kuleye kalan dikey bant (tuval pikseli): başlığın altı ile sayfanın üstü. */
    sonucAlani() {
      const sayfa = ogeAl('bitisSayfasi');
      const baslik = this.ogeler.bitti ? this.ogeler.bitti.querySelector('.sonucBasligi') : null;
      const gorunen = this.tuval.clientHeight;
      if (!sayfa || !baslik || !(gorunen > 0)) return null;
      const tuvalUst = this.tuval.getBoundingClientRect().top;
      const oran = this.tuval.height / gorunen;
      const ust = (baslik.getBoundingClientRect().bottom - tuvalUst) * oran;
      const alt = (sayfa.getBoundingClientRect().top - tuvalUst) * oran;
      if (!(alt - ust > 40)) return null;
      return { ust: ust, alt: alt };
    }

    kartpostalAltBoslugu() {
      const oge = this.ogeler.kartpostal;
      const gorunenYukseklik = this.tuval.clientHeight;
      if (this.durum !== 'kartpostal' || !oge || !(gorunenYukseklik > 0)) return 0;
      return oge.offsetHeight * (this.tuval.height / gorunenYukseklik);
    }

    kameraHedefiniGuncelle() {
      const g = this.tuval.width;
      const y = this.tuval.height;
      const sonucAlani = this.durum === 'bitti' ? this.sonucAlani() : null;
      if (this.durum === 'kartpostal') {
        const kayma = KartpostalOlusturucu.altKayma(g, y, this.kartpostalAltBoslugu());
        const uygun = Kamera.kuleyeUydur(g, y, this.kule.tepeY(), kayma);
        this.kamera.hedefBelirle(uygun.x, uygun.y, uygun.yakinlik);
      } else if (sonucAlani) {
        // Oyun sonu: kule, başlık ile alttaki sonuç sayfası arasındaki boşluğa sığdırılır
        const uygun = Kamera.alanaUydur(g, y, this.kule.tepeY(), sonucAlani.ust, sonucAlani.alt);
        this.kamera.hedefBelirle(uygun.x, uygun.y, uygun.yakinlik);
      } else {
        this.kamera.hedefBelirle(AYAR.MERKEZ_X, Kamera.oyunHedefY(g, y, this.kule.tepeY(), this.sarkacOrani), 1);
      }
    }

    dengeGostergesiniGuncelle(dt) {
      const oge = this.ogeler.denge;
      if (!oge) return;
      const hedef = this.durum === 'menu' ? 0 : this.kule.egim();
      this.gosterilenEgim += (hedef - this.gosterilenEgim) * (1 - Math.exp(-dt / 140));
      if (Math.abs(this.gosterilenEgim - this.yazilanEgim) > 0.004) {
        this.yazilanEgim = this.gosterilenEgim;
        oge.style.setProperty('--egim', this.gosterilenEgim.toFixed(3));
        oge.classList.toggle('tehlike', Math.abs(this.gosterilenEgim) > 0.7);
      }
    }

    ciz(zaman) {
      const ctx = this.ctx;
      const g = this.tuval.width;
      const y = this.tuval.height;
      TasCizici.ruzgar = this.durum === 'kartpostal' ? 0 : this.arkaPlan.ruzgarYumusak;
      TasCizici.mevsim = this.durum === 'menu' ? 0 : this.arkaPlan.mevsim;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      // İniş sarsıntısı: kamerayı çok kısa süre titretir
      let kamera = this.kamera;
      if (this.sarsinti > 0.02) {
        kamera = {
          x: this.kamera.x + Math.sin(zaman * 0.09) * this.sarsinti * 2.6,
          y: this.kamera.y + Math.cos(zaman * 0.117) * this.sarsinti * 2.6,
          yakinlik: this.kamera.yakinlik
        };
      }
      KartpostalOlusturucu.sahneCiz(ctx, g, y, {
        kamera: kamera,
        zaman: zaman,
        kule: this.kule,
        arkaPlan: this.arkaPlan,
        parcaciklar: this.parcaciklar,
        kilavuz: this.durum === 'oynuyor'
      });
      if (this.durum === 'menu') this.menuSusleriniCiz(ctx, g, y, zaman);
      if (this.bildirimNoktasi) this.bildirimiKonumla();
      if (this.durum === 'kartpostal' && this.kartpostalBilgisi) {
        const ilerleme = (zaman - this.kartpostalBaslangic) / 1500;
        const saydamlik = yumusakGecis((ilerleme - 0.45) / 0.55);
        KartpostalOlusturucu.cerceveCiz(ctx, g, y, saydamlik, this.kartpostalBilgisi, this.kartpostalAltBoslugu());
      }
    }

    dongu() {
      const zaman = simdi();
      let dt = this.sonZaman === null ? AYAR.FIZIK_ADIMI : zaman - this.sonZaman;
      this.sonZaman = zaman;
      if (!(dt >= 0)) dt = 0;
      if (dt > 100) dt = 100;

      // Sabit zaman adımı biriktiricisi (telafi sınırlı)
      if (this.ayarlarAcik) {
        this.birikim = 0;   // ayarlar açık: fizik ve süre bekler
      } else if (this.durum === 'oynuyor' || this.durum === 'dusuyor' || this.durum === 'bitiyor') {
        this.birikim += dt;
        let adimSayisi = 0;
        while (this.birikim >= AYAR.FIZIK_ADIMI && adimSayisi < AYAR.AZAMI_ADIM) {
          this.fizikAdimi();
          this.birikim -= AYAR.FIZIK_ADIMI;
          adimSayisi++;
        }
        if (this.birikim > AYAR.FIZIK_ADIMI) this.birikim = 0;
      } else if (this.durum === 'canlanma') {
        this.canlanmayiGuncelle(zaman);
      }

      // Kartpostal, oyunda ulaşılan en yüksek kombo temasının gökyüzünü taşır
      const kartpostalda = this.durum === 'kartpostal';
      // Arcade'de bölümün diyarı gökyüzünün en düşük temasını belirler
      const temaTabani = this.bolum && this.durum !== 'menu' ? this.bolum.temaTabani : 0;
      this.arkaPlan.komboAyarla(Math.max(temaTabani, kartpostalda ? this.enUzunKombo : this.kombo), kartpostalda);
      this.arkaPlan.guncelle(dt);
      // Gökyüzü kararınca (alacakaranlık ve sonrası) üst bandın mürekkebi açık renge döner
      const karanlik = this.arkaPlan.temaAgirliklari().alaca > 0.5;
      if (karanlik !== this.karanlikGok) {
        this.karanlikGok = karanlik;
        if (this.kap) this.kap.classList.toggle('karanlikGok', karanlik);
      }
      this.ses.fonGuncelle(dt, this.arkaPlan.komboSeviye);
      this.ses.ruzgarGuncelle(this.ayarlarAcik ? 0 : dt);
      this.sarsinti *= Math.exp(-dt / 130);
      this.parcaciklar.guncelle(dt);
      this.kameraHedefiniGuncelle();
      this.kamera.guncelle(dt, this.durum === 'kartpostal' ? 420 : 240);
      this.dengeGostergesiniGuncelle(dt);
      this.ciz(zaman);

      window.requestAnimationFrame(this.dongu);
    }
  }

  // ------------------------------------------------------------------------
  // Başlatma
  // ------------------------------------------------------------------------
  function baslat() {
    if (typeof window.Matter === 'undefined') {
      // Fizik motoru dosyası yüklenemedi: hata katmanını göster
      goster(ogeAl('yuklemeHatasi'));
      return;
    }
    if (!ogeAl('oyunTuvali')) return;
    window.DengeKulesi = new Oyun();
    // Çevrimdışı oynanabilsin diye hizmet işçisi (yalnızca http/https; file:// altında yok)
    if (/^https?:$/.test(window.location.protocol)) {
      const manifest = document.createElement('link');
      manifest.rel = 'manifest';
      manifest.href = 'manifest.webmanifest';
      document.head.appendChild(manifest);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () { /* yoksay */ });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', baslat);
  } else {
    baslat();
  }
})();
