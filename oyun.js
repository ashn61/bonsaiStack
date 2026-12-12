/* ==========================================================================
 * Denge Kulesi (Bonsai Stack) — oyun mantığı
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
    CANLANMA_SURESI: 3000,
    GORSEL_COZUNURLUK: 3,       // taş görseli önbellek ölçeği
    DEPO_EN_IYI: 'dengeKulesi.enIyiSkor',
    DEPO_SES: 'dengeKulesi.sesKapali'
  };

  const ZEN_SOZLERI = [
    'Denge, düşmemek değil; her taşta yeniden merkezini bulmaktır.',
    'Acele eden taş düşer, bekleyen taş kule olur.',
    'Dağ, rüzgâra direnmez; yalnızca yerinde durur.',
    'Sessizlik, en yüksek kulenin temelidir.',
    'Bir taş, bir nefes. Gerisi kendiliğinden gelir.',
    'Kusursuzluk bir an sürer; huzur ise o anı fark etmektir.',
    'Nehir taşı yontar, sabır insanı.',
    'En ağır taş bile doğru yerde tüy kadar hafiftir.',
    'Yükselmek için önce durmayı öğren.',
    'Düşen taş bir son değil, yeni bir başlangıcın sesidir.'
  ];

  const TAS_PALETLERI = [
    { acik: '#ddd8d0', orta: '#b5afa6', koyu: '#8b857d', benek: '#6f6a63' }, // sıcak gri
    { acik: '#d3dae0', orta: '#a5b0ba', koyu: '#77848f', benek: '#5d6873' }, // arduvaz mavisi
    { acik: '#e6dac8', orta: '#c6b39d', koyu: '#9b8670', benek: '#7d6a56' }, // kum
    { acik: '#d1d7c8', orta: '#a5af9a', koyu: '#798471', benek: '#5f6958' }, // adaçayı
    { acik: '#dccccc', orta: '#b59ea1', koyu: '#8b7579', benek: '#6f5c60' }, // gül grisi
    { acik: '#c2bfc6', orta: '#918e98', koyu: '#67646f', benek: '#4f4c57' }  // koyu gri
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
    }
  };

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
    }

    uret() {
      const r = this.rastgele;
      const zorluk = sinirla(this.sira / 30, 0, 1);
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

    /** Taşın görselini bir kez üretip önbelleğe alır (titreme olmaz, hızlı çizilir). */
    static gorselOlustur(tanim) {
      const olcek = AYAR.GORSEL_COZUNURLUK;
      const bosluk = 9;
      const g = tanim.genislik + bosluk * 2;
      const y = tanim.yukseklik + bosluk * 2;
      const tuval = document.createElement('canvas');
      tuval.width = Math.ceil(g * olcek);
      tuval.height = Math.ceil(y * olcek);
      const ctx = tuval.getContext('2d');
      const palet = TAS_PALETLERI[tanim.palet];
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
    static susCiz(ctx, tas, zaman) {
      if (tas.sus === null || tas.sus === undefined) return;
      const buyume = yumusakGecis((zaman - tas.susZamani) / 650);
      if (buyume <= 0) return;
      const konum = tas.govde.position;
      ctx.save();
      ctx.translate(konum.x, konum.y);
      ctx.rotate(tas.govde.angle);
      if (tas.sus === 0) TasCizici.kirazDaliCiz(ctx, tas.tanim, buyume);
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
        ctx.fillStyle = i % 2 === 0 ? '#ffc4d6' : '#ffb1c8';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, yaricap * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = '#f7d774';
      ctx.fill();
      ctx.restore();
    }

    static kirazDaliCiz(ctx, tanim, buyume) {
      const yon = tanim.susYonu;
      const t = tanim.susTohumu;
      const kokX = yon * (tanim.genislik / 2 - 5);
      const kokY = -tanim.yukseklik / 2 + 4;
      ctx.translate(kokX, kokY);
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
        ctx.beginPath();
        ctx.ellipse(x, y, yaricap, yaricap * 0.58, 0, 0, Math.PI * 2);
        ctx.fillStyle = yesiller[i % yesiller.length];
        ctx.fill();
      }
      // Yan yüzden sarkan yosun
      for (let i = 0; i < 4; i++) {
        const yaricap = (2.6 - i * 0.4) * buyume;
        ctx.beginPath();
        ctx.ellipse(yon * (yariG - 2.5 - t[i] * 1.5), -yariY + 4 + i * 3.6, yaricap, yaricap * 1.15, 0, 0, Math.PI * 2);
        ctx.fillStyle = yesiller[(i + 1) % yesiller.length];
        ctx.fill();
      }
      // Açık renk parıltı noktaları
      ctx.fillStyle = 'rgba(214, 240, 170, 0.75)';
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
    komboAyarla(kombo) {
      if (kombo > this.hedefKombo) this.parlama = 1;
      this.hedefKombo = kombo;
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
      return Math.min(this.yapraklar.length, 22 + Math.round(sinirla(this.komboSeviye - 1, 0, 9) * 4));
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

    yaprakOlustur(rastgeleYukseklik) {
      return {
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
      for (let i = 0; i < this.yapraklar.length; i++) {
        const y = this.yapraklar[i];
        y.salinimFazi += y.salinimHizi * dt;
        y.y += y.dusmeHizi * dt;
        y.x += (y.suruklenme + Math.sin(y.salinimFazi) * 0.00004) * dt;
        y.donus += y.donusHizi * dt;
        if (y.y > 1.06 || y.x > 1.12) {
          this.yapraklar[i] = this.yaprakOlustur(false);
        }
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
          this.pagodaCiz(ctx, g * 0.2, this.sirtYuksekligi(katman, 0.2, tabanY, y) + y * 0.004, y * 0.07, this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5));
        } else if (i === 2) {
          const camlar = [0.06, 0.11, 0.86, 0.92, 0.97];
          for (let c = 0; c < camlar.length; c++) {
            const boy = y * (0.034 + (c % 3) * 0.008);
            this.camCiz(ctx, g * camlar[c], this.sirtYuksekligi(katman, camlar[c], tabanY, y) + y * 0.004, boy, this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5));
          }
        }
        let enUst = y;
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
          ctx.lineTo(x, sirt);
        }
        ctx.lineTo(g, y);
        ctx.closePath();
        const dolgu = ctx.createLinearGradient(0, enUst, 0, Math.max(enUst + 1, tabanY + y * 0.16));
        dolgu.addColorStop(0, this.temaRengi(ayar.ust, 'dag', null, agirlik, 0.5));
        dolgu.addColorStop(1, this.temaRengi(ayar.alt, 'dag', null, agirlik, 0.28));
        ctx.fillStyle = dolgu;
        ctx.fill();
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
      const etkin = this.etkinYaprakSayisi();
      for (let i = 0; i < etkin; i++) {
        const yp = this.yapraklar[i];
        const boyut = yp.boyut * birim;
        ctx.save();
        ctx.translate(yp.x * g, yp.y * y);
        ctx.rotate(yp.donus);
        ctx.scale(1, 0.55 + 0.45 * Math.cos(yp.salinimFazi));
        ctx.globalAlpha = yp.saydamlik;
        ctx.beginPath();
        ctx.moveTo(0, -boyut);
        ctx.quadraticCurveTo(boyut * 0.9, -boyut * 0.2, 0, boyut);
        ctx.quadraticCurveTo(-boyut * 0.9, -boyut * 0.2, 0, -boyut);
        ctx.fillStyle = i % 3 === 0 ? '#ffd3e0' : '#ffb7cd';
        ctx.fill();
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

      const kule = this;
      M.Events.on(this.motor, 'collisionStart', function (olay) {
        for (let i = 0; i < olay.pairs.length; i++) {
          const cift = olay.pairs[i];
          const a = cift.bodyA;
          const b = cift.bodyB;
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
      return window.Matter.Bodies.rectangle(x, y, tanim.genislik, tanim.yukseklik, {
        friction: AYAR.SURTUNME,
        frictionStatic: AYAR.STATIK_SURTUNME,
        restitution: AYAR.ESNEKLIK,
        density: AYAR.YOGUNLUK,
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
      const y = this.tepeY() - AYAR.SARKAC_YUKSEKLIGI;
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
      this.sarkac = { tas: tas, faz: faz, hiz: AYAR.SARKAC_HIZI * carpan, y: y };
    }

    /** Sarkaç taşını sinüs boyunca bir fizik adımı kadar ilerletir. */
    sarkaciIlerlet() {
      const s = this.sarkac;
      if (!s) return;
      s.faz += s.hiz * AYAR.FIZIK_ADIMI;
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
      window.Matter.Engine.update(this.motor, AYAR.FIZIK_ADIMI);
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
      this.koklestir();
      return { gecerli: true, kusursuz: kusursuz, tas: tas };
    }

    /** Derindeki taşları statik yapar: uzun kulelerde kararlılık ve performans. */
    koklestir() {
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
      this.koklestir();
      return this.taslar.length;
    }
  }

  // ------------------------------------------------------------------------
  // KartpostalOlusturucu — sahne + çerçeve; ekran ve PNG aynı rutinle çizilir
  // ------------------------------------------------------------------------
  class KartpostalOlusturucu {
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

      // Yatay ışık
      const yan = ctx.createLinearGradient(sol, 0, sag, 0);
      yan.addColorStop(0, 'rgba(40, 30, 50, 0.16)');
      yan.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      yan.addColorStop(1, 'rgba(255, 236, 210, 0.2)');
      ctx.save();
      ctx.clip();
      ctx.fillStyle = yan;
      ctx.fillRect(sol - 4, 0, sag - sol + 8, 120);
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
        ctx.beginPath();
        ctx.ellipse(yosunlar[i][0], yosunlar[i][1], yosunlar[i][2], yosunlar[i][2] * 0.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = yesiller[i % yesiller.length];
        ctx.fill();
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
        const sg = kule.sarkac.tas.govde;
        ctx.save();
        ctx.strokeStyle = 'rgba(110, 90, 120, 0.28)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.moveTo(sg.position.x, sg.position.y + kule.sarkac.tas.tanim.yukseklik / 2 + 4);
        ctx.lineTo(sg.position.x, kule.tepeY() - 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < kule.taslar.length; i++) {
        TasCizici.tasCiz(ctx, kule.taslar[i]);
      }
      for (let i = 0; i < kule.taslar.length; i++) {
        TasCizici.susCiz(ctx, kule.taslar[i], secenek.zaman);
      }
      if (kule.sarkac) {
        TasCizici.tasCiz(ctx, kule.sarkac.tas);
      }
      if (secenek.parcaciklar) secenek.parcaciklar.ciz(ctx);
      ctx.restore();

      secenek.arkaPlan.yapraklariCiz(ctx, g, y);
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
      const ustYikama = ctx.createLinearGradient(0, 0, 0, y * 0.27);
      ustYikama.addColorStop(0, 'rgba(255, 250, 242, 0.78)');
      ustYikama.addColorStop(1, 'rgba(255, 250, 242, 0)');
      ctx.fillStyle = ustYikama;
      ctx.fillRect(0, 0, g, y * 0.27);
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
        ctx.fillText('D E N G E   K U L E S İ   ·   B O N S A I   S T A C K', g / 2, y - ic - 15 * birim);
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
        bildirim: ogeAl('bildirim')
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
      tikla(o.btnSes, function () {
        oyun.ses.sessizAyarla(!oyun.ses.kapali);
        oyun.sesDugmesiniGuncelle();
      });
      tikla(o.btnTamamla, function () { oyun.kuleyiTamamla(); });
      tikla(o.btnCanlan, function () { oyun.canlanmayiBaslat(); });
      tikla(o.btnKartpostal, function () { oyun.kartpostalaGec(); });
      tikla(o.btnYeniden, function () { oyun.oyunuBaslat(oyun.mod); });
      tikla(o.btnMenu, function () { oyun.menuyuGoster(); });
      tikla(o.btnIndir, function () { oyun.kartpostaliIndir(); });
      tikla(o.btnPaylas, function () { oyun.kartpostaliPaylas(); });
      tikla(o.btnKartYeniden, function () { oyun.oyunuBaslat(oyun.mod); });
      tikla(o.btnKartMenu, function () { oyun.menuyuGoster(); });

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
        if (!document.hidden && oyun.ses.baglam) oyun.ses.baslat();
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
      const dugme = this.ogeler.btnSes;
      if (!dugme) return;
      dugme.classList.toggle('kapali', this.ses.kapali);
      dugme.setAttribute('aria-pressed', this.ses.kapali ? 'true' : 'false');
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
    }

    modEtiketiMetni() {
      return this.mod === 'gunluk' ? 'Günlük Meydan Okuma #' + this.tohum : 'Sonsuz Zen Modu';
    }

    bildirimGoster(metin) {
      const oge = this.ogeler.bildirim;
      if (!oge) return;
      oge.textContent = metin;
      oge.classList.add('gizli');
      void oge.offsetWidth; // CSS animasyonunu yeniden başlat
      oge.classList.remove('gizli');
      if (this.bildirimZamanlayici) window.clearTimeout(this.bildirimZamanlayici);
      this.bildirimZamanlayici = window.setTimeout(function () {
        oge.classList.add('gizli');
      }, 1500);
    }

    enIyiyiKaydet() {
      if (this.skor > this.enIyiSkor) {
        this.enIyiSkor = this.skor;
        Depo.yaz(AYAR.DEPO_EN_IYI, this.enIyiSkor);
      }
    }

    menuyuGoster() {
      const o = this.ogeler;
      this.durum = 'menu';
      this.kule.sifirla();
      this.parcaciklar.temizle();
      this.kombo = 0;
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
      this.kameraHedefiniGuncelle();
    }

    // ---------------------------- Oyun akışı ------------------------------
    oyunuBaslat(mod) {
      const o = this.ogeler;
      this.mod = mod === 'gunluk' ? 'gunluk' : 'zen';
      this.tohum = this.mod === 'gunluk' ? GunlukTohum.bugununTohumu() : GunlukTohum.rastgeleTohum();
      this.uretici = new TasUretici(new GunlukTohum(this.tohum));
      this.kule.sifirla();
      this.parcaciklar.temizle();
      this.skor = 0;
      this.katman = 0;
      this.enYuksekKatman = 0;
      this.kombo = 0;
      this.canlanmaKullanildi = false;
      this.kartpostalBilgisi = null;
      this.birikim = 0;
      this.sonZaman = null;

      gizle(o.menu);
      gizle(o.bitti);
      gizle(o.canlanma);
      gizle(o.kartpostal);
      gizle(o.bildirim);
      goster(o.ustBilgi);
      goster(o.denge);
      this.ustAlaniGizle(false);
      goster(o.btnTamamla);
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
      this.kule.sarkacOlustur(this.uretici.uret(), this.katman);
    }

    /** Tek dokunuş: salınan taşı bırak. */
    tasiBirak() {
      if (this.durum !== 'oynuyor' || !this.kule.sarkac) return;
      if (this.kule.birak()) this.durum = 'dusuyor';
    }

    carpismaOldu(hiz, nokta) {
      if (this.durum === 'menu') return;
      this.ses.carpisma(hiz);
      if (hiz > 2.5) this.parcaciklar.toz(nokta.x, nokta.y, sinirla(hiz / 12, 0, 1));
    }

    /** Sabit zaman adımlı tek fizik adımı + oyun kuralları. */
    fizikAdimi() {
      if (this.durum === 'oynuyor') {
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
      let puan = AYAR.KATMAN_PUANI;
      if (sonuc.kusursuz) {
        this.kombo++;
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
        this.bildirimGoster('Kusursuz Denge!' + (this.kombo >= 2 ? ' x' + this.kombo : '') + temaAdi);
      } else {
        this.kombo = 0;
      }
      this.skor += puan;
      this.hudGuncelle();
      this.siradakiTasiHazirla();
      this.durum = 'oynuyor';
    }

    oyunBitti() {
      if (this.durum === 'bitiyor' || this.durum === 'bitti') return;
      this.durum = 'bitiyor';
      this.bitisSayaci = AYAR.BITIS_BEKLEME;
      this.kule.sarkaciKaldir();
      this.kombo = 0;
      this.hudGuncelle();
      gizle(this.ogeler.btnTamamla);
      this.ses.dusus();
      this.enIyiyiKaydet();
    }

    bitisEkraniniGoster() {
      const o = this.ogeler;
      this.durum = 'bitti';
      metinYaz(o.sonSkor, this.skor);
      metinYaz(o.sonKatman, this.enYuksekKatman);
      if (this.canlanmaKullanildi) gizle(o.btnCanlan);
      else goster(o.btnCanlan);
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
      this.kombo = 0;
      this.parcaciklar.temizle();
      this.birikim = 0;
      this.sonZaman = null;
      gizle(o.canlanma);
      goster(o.btnTamamla);
      this.hudGuncelle();
      this.siradakiTasiHazirla();
      this.durum = 'oynuyor';
      this.bildirimGoster('Denge yeniden kuruldu');
    }

    // ---------------------------- Kartpostal ------------------------------
    kuleyiTamamla() {
      if (this.durum !== 'oynuyor' && this.durum !== 'dusuyor') return;
      this.kule.sarkaciKaldir();
      this.enIyiyiKaydet();
      this.kartpostalaGec();
    }

    kartpostalaGec() {
      if (this.durum === 'kartpostal' || this.durum === 'menu' || this.durum === 'canlanma') return;
      const o = this.ogeler;
      // Devrilerek biten oyunda havada donmuş taşlar kalmasın: ilk bozuk taştan itibaren buda.
      // "Kuleyi Tamamla" ile gelindiyse yerleşmiş, hafif eğik taşlar korunur.
      this.kule.onar(this.durum === 'bitti' ? 0.3 : 0.5);
      this.parcaciklar.temizle();
      const kalan = this.kule.yerlesmisSayisi();
      const tarih = new Date();
      const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
      this.kartpostalBilgisi = {
        katman: Math.max(this.enYuksekKatman, kalan),
        skor: this.skor,
        modEtiketi: this.modEtiketiMetni(),
        soz: ZEN_SOZLERI[Math.floor(Math.random() * ZEN_SOZLERI.length)], // kozmetik seçim
        tarih: tarih.getDate() + ' ' + aylar[tarih.getMonth()] + ' ' + tarih.getFullYear()
      };
      this.durum = 'kartpostal';
      this.kartpostalBaslangic = simdi();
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
      return 'denge-kulesi-' + (this.mod === 'gunluk' ? this.tohum : 'zen') + '-' + this.skor + '.png';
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

    kartpostaliIndir() {
      const oyun = this;
      const veri = this.kartpostalVerisi();
      if (!veri) {
        this.bildirimGoster('Kartpostal oluşturulamadı');
        return;
      }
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
      this.paylasmayiDene(veri).then(function (tamam) {
        if (!tamam) KartpostalOlusturucu.indir(veri, oyun.kartpostalDosyaAdi());
      });
    }

    // ---------------------------- Kamera & çizim --------------------------
    /** Ekrandaki kartpostalda alt eylem çubuğunun kapladığı yükseklik (tuval pikseli). */
    kartpostalAltBoslugu() {
      const oge = this.ogeler.kartpostal;
      const gorunenYukseklik = this.tuval.clientHeight;
      if (this.durum !== 'kartpostal' || !oge || !(gorunenYukseklik > 0)) return 0;
      return oge.offsetHeight * (this.tuval.height / gorunenYukseklik);
    }

    kameraHedefiniGuncelle() {
      const g = this.tuval.width;
      const y = this.tuval.height;
      if (this.durum === 'kartpostal') {
        const kayma = KartpostalOlusturucu.altKayma(g, y, this.kartpostalAltBoslugu());
        const uygun = Kamera.kuleyeUydur(g, y, this.kule.tepeY(), kayma);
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
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      KartpostalOlusturucu.sahneCiz(ctx, g, y, {
        kamera: this.kamera,
        zaman: zaman,
        kule: this.kule,
        arkaPlan: this.arkaPlan,
        parcaciklar: this.parcaciklar,
        kilavuz: this.durum === 'oynuyor'
      });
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
      if (this.durum === 'oynuyor' || this.durum === 'dusuyor' || this.durum === 'bitiyor') {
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

      this.arkaPlan.komboAyarla(this.kombo);
      this.arkaPlan.guncelle(dt);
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
      // CDN'e ulaşılamadı (çevrimdışı): hata katmanını göster
      goster(ogeAl('yuklemeHatasi'));
      return;
    }
    if (!ogeAl('oyunTuvali')) return;
    window.DengeKulesi = new Oyun();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', baslat);
  } else {
    baslat();
  }
})();
