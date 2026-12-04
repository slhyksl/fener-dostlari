# Mimari (Ajan 04)

## Katmanlar
```
bulmaca/            saf TypeScript, DOM ve Node bağımsız (Node + tarayıcı + Web Worker)
  model.ts          tahta, hücre türleri, seviye ayrıştırma (SEMA.md)
  isik.ts           görünürlük tablosu: "şu seçenek konursa hangi hücreler aydınlanır"
  kisit.ts          kısıt modeli: seçenekler, çakışmalar, kapsama ve sayı kısıtları
  cozucu/kesin.ts   kesin çözücü: çözüm sayısı (sınırlı), çözüm
  cozucu/insan.ts   insan çözücüsü: T1–T5 teknikleri, adım listesi, zorluk puanı
  uretec/           tohumlu üreteç, rastgele sayı üreteci, dünya paketleri
  ipucu/            ipucu motoru (insan çözücüsünün bir sonraki adımı + açıklama anahtarı)
  araclar/          Node komut satırı araçları (uret.ts, dogrula.ts) — yalnızca bunlar Node'a bağımlı
oyun/src/
  main.ts           giriş, ekran yöneticisini başlatır
  tahta/            Canvas 2D tahta çizimi, ışık akışı, dokunma girişi (Ajan 13)
  oynanis/          oturum durumu: hamle, kalp, geri al, not kipi, yıldız (Ajan 14)
  efekt/            parçacıklar, kutlama (Ajan 26)
  sanat/            kodla çizilen dostlar ve ortam (Ajan 25/26)
  arayuz/           HTML/CSS ekranlar (Ajan 17)
  kayit/            IndexedDB, sürümlü şema (Ajan 16)
  dil/              tr.json, en.json … ve t() fonksiyonu (Ajan 34)
  ses/, meta/, guncelleme/, cevrimici/, gelir/, analitik/, ogretici/
```
Bağımlılık yönü: `oyun/src/*` → `bulmaca/*`. `bulmaca/` hiçbir zaman `oyun/` içe aktarmaz.
`oynanis/` çizimden bağımsızdır (saf durum + olaylar); `tahta/` yalnızca durumu okur ve giriş olaylarını iletir.

## Bulmaca çekirdeği

### Seçenek (option)
Bir hücreye konabilecek bir **parça türü**: `fener` (tam menzil), `mum` (menzil 2, Dünya 5), `fenerA`/`fenerB` (renkli, Dünya 8).
Her seçenek = (hücre, tür). Bir hücrede en fazla bir seçenek açık olabilir.

### Işık tablosu (`isik.ts`)
Her seçenek için aydınlattığı hücre listesi bir kez hesaplanır. Işın, parçanın hücresinden dört yöne yürür:
- `engel`/`kutuk`: durur (hücreye girmez).
- `su`: geçer, aydınlanır.
- `baykus`: aydınlanır (yasak) ve durur.
- `ayna` `/` `\`: yön 90° döner, ayna hücresi aydınlanmaz sayılır.
- `cit` (ok yönü): yalnızca ok yönünde hareket eden ışın geçer, diğerleri durur.
- `kovuk` çifti: ışın bir kovuğa girince eşinden aynı yönde çıkar.
- `mum`: her yönde en fazla 2 adım (yansıma/geçişler adım sayar).
Döngüye karşı ziyaret edilen (hücre, yön) kümesi tutulur.

### Kısıt modeli (`kisit.ts`)
- **Çakışma:** A seçeneği B'nin hücresini aydınlatıyorsa ya da tersi ise, ve aynı çakışma grubundalarsa (renkli fenerlerde yalnızca aynı renk), A ve B birlikte açık olamaz. Aynı hücredeki seçenekler de çakışır.
- **Kapsama (≥1):** aydınlanması gereken her hücre (boş, su) için onu aydınlatan seçenekler kümesi. Renkli çiçek: yalnızca kendi renginden seçenekler.
- **Sayı (=n):** sayılı kütüğün dört komşusundaki seçenekler kümesi, tam n tanesi açık.
- **Yasak:** baykuşu aydınlatan seçenekler baştan kapalıdır. Su, ayna, çit, kovuk, engel, baykuş, çiçek hücrelerine parça konmaz.

### Çözücüler
- `kesin.ts`: üç durumlu (bilinmiyor/açık/kapalı) seçenek dizisi + iz (trail) ile geri alma; yayılım + ikili dallanma (seç/seçme). `cozumSay(kisit, sinir=2)`.
- `insan.ts`: aynı durum üzerinde teknik listesi; her adımda en düşük kademeli ilerleme yapan teknik uygulanır, adım kaydedilir. T5'ten derini gerekiyorsa çözülemez sayılır.

## Seviye şeması
`tasarim/seviyeler/SEMA.md` (tek doğru kaynak).

## Oyun döngüsü ve çizim
- Canvas 2D (karar: PixiJS yerine; bkz. `ofis/KARARLAR.md`). Çizim yalnızca animasyon sürerken `requestAnimationFrame` ile döner; tahta durağanken döngü durur.
- Cihaz piksel oranı en fazla 2 ile sınırlanır (pil ve bellek).
- Arayüz HTML/CSS; tahta tek `<canvas>`.

## Kod standartları
- Katı TypeScript, `.ts` uzantılı içe aktarma, yalnızca silinebilir sözdizimi (enum yok).
- Dosya başına tek sorumluluk; dışa açılan her fonksiyonun Türkçe kısa açıklaması.
- Oyuncu metinleri `t('anahtar')` ile.
