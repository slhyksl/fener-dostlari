# Görev: Tahta, ışık akışı, efekt ve oynanabilir ilk ekran (Ajan 13 → 26 efekt → 17)

Hedef: Tarayıcıda açılan, Dünya 1'in 30 seviyesini baştan sona oynatan, BÖLÜM 2.8'deki hissi taşıyan ilk sürüm. "His" en önemli kalite ölçütüdür.

ÖNCE OKU: `CLAUDE.md`, `oyun/MIMARI.md`, `tasarim/seviyeler/SEMA.md`, `FENER_DOSTLARI_MEGA_PROMPT.md` 2.2, 2.3, 2.8, 4 (performans, ekran, erişilebilirlik); `tasarim/kurallar.md` (özellikle dokunuş hissi sayısal hedefleri), `sanat/STIL.md`, varsa `sanat/EFEKT.md`; `.claude/agents/13-*.md`, `26-*.md`, `17-*.md`.

KULLANACAĞIN HAZIR API'LER (YALNIZCA İÇE AKTAR, DEĞİŞTİRME):
- `bulmaca/model.ts` (`seviyeAyristir`, hücre sabitleri), `bulmaca/isik.ts` (`isikYollari`, `aydinlatilanlar`).
- `oyun/src/oynanis/index.ts` (`yeniOturum`, olaylar: degisti/kondu/kaldirildi/bekliyor/yanlis/kalpBitti/konamaz/yaprak/cozuldu; `OTURMA_MS`; usta kipi `gorunurluk` için `aydinlatilanlar` ver).
- `oyun/src/dil/dil.ts` (`t()`); yeni metin gerekiyorsa `oyun/src/dil/tr.json` ve `en.json` dosyalarına AYNI anahtarı ikisine de ekleyebilirsin (yalnızca ekleme).
- `oyun/src/sanat/palet.ts`, `oyun/src/sanat/dostlar.ts` (`dostSvg(id, ifade)`), `oyun/src/sanat/ortam.ts` (`karoSvg`, `sayiliKutukSvg`, `dunyaArkaPlanSvg` — Sanat Atölyesi şu an yazıyor; dosya yoksa ya da eksikse palet renkleriyle kendi basit çizimini yap ve `ofis/istekler/` altına not bırak; dosya geldiğinde ona geç).
- Seviyeler: `tasarim/seviyeler/dunya-1.json` (Vite ile JSON olarak içe aktar).
Bu dosyalar başka ajanların; hata bulursan `ofis/istekler/<tarih>-13-<konu>.md` yaz, kendin düzeltme.

YAZABİLECEĞİN YERLER: `oyun/src/tahta/`, `oyun/src/efekt/`, `oyun/src/arayuz/`, `oyun/src/main.ts`, `oyun/index.html`, `oyun/src/dil/*.json` (yalnızca anahtar ekleme), `test/birim/tahta/`, `test/birim/arayuz/`, `ofis/ajanlar/13.json`, `26.json`, `17.json`, `ofis/istekler/`, `ofis/gunluk.jsonl` (sona ekle). Paket kurma, git kullanma.

## Ajan 13 — `oyun/src/tahta/`
- Canvas 2D (PixiJS yok — karar). Cihaz piksel oranı ≤ 2. Tahta ekranın üst kısmında, kare ve ortalı; 360×640'tan tablete ölçeklenir; yeniden boyutlanmada yeniden hesaplar.
- SVG dizelerini bir kez `Image`/`ImageBitmap` olarak önbelleğe al; her karede SVG ayrıştırma yok.
- Işık akışı: fener konunca `isikYollari` adım sırasıyla kareler tek tek ısınır (adım başına süre kurallar.md'deki hedef; yoksa ~35 ms), aydınlık kare sıcak tonla parlar, ışık hattında hafif akan parlama. Fener kaldırılınca ışık geri çekilir. Birden çok fenerin aydınlattığı karede ışık birikir ama taşmaz.
- Çakışma (iki fener birbirini görürse — usta kipinde ya da döngülü dünyalarda geçici) iki fener arasındaki hat kırmızımsı titrer, dostların gözü kamaşır (`saskin` ifade).
- Dokunma: Pointer Events; dokun → `oturum.dokun(h)`; 380 ms uzun basma → `oturum.uzunBas(h)`; döngülü dünyada son dokunuştan `OTURMA_MS` sonra `oturum.oturt()`. Dokunma alanı ≥ 44 CSS px (küçük tahtalarda kendiliğinden; 10×10'da kare boyutu ≥ 32 px ise kabul, kenarlarda dokunuş en yakın kareye gider).
- Yanlış hamle: parça hızla konup geri seker, dost şaşırır, hafif sarsıntı; azarlayıcı kırmızı ekran YOK.
- Pil: `requestAnimationFrame` yalnızca animasyon/parçacık varken döner; tahta durağanken döngü durur (test et: boştayken çağrı sayısı artmamalı).
- Hareket azaltma (`prefers-reduced-motion` + ayar): akış anında, parçacık az.

## Ajan 26 — `oyun/src/efekt/`
- Ateş böceği parçacıkları (arka planda seyrek ve sakin; sabit havuz, ayırma yok).
- Kutlama: son fener konunca bütün orman aydınlanır (dalga), ateş böcekleri havalanır, dostlar sırayla zıplar (`sevinc`), ~1.5–2.5 sn; sonra sonuç penceresi. Parçacık sayısı düşük güçlü cihazda yarıya iner.

## Ajan 17 — `oyun/src/arayuz/` + `main.ts`
- İlk açılış: kayıt, izin, reklam YOK. Oyun doğrudan Dünya 1 Seviye 1'i açar (yazı okumadan yaparak öğrenme; ilk seviyede yalnızca hafif bir parmak/ışık işaretiyle "buraya dokun" ipucu animasyonu, metin yok ya da tek kısa satır).
- Oyun ekranı: üstte kalpler (3), seviye no, ayarlar/menü düğmesi; ortada tahta; altta başparmak bölgesinde düğmeler: geri al, ileri al, not kipi, ipucu (ipucu motoru henüz yok: düğme görünür ama şimdilik en basit doğru-hamle ipucu — çözümde olup henüz konmamış bir fenerin yerini nazikçe parlatır ve `oturum.ipucuKullanildi()` çağırır; Ajan 12 sonra açıklamalı ipucuyla değiştirecek). Düğmeler ≥ 44 px, simgeli (metin `t()` ile erişilebilirlik etiketi).
- Sonuç penceresi: yıldızlar (tek tek dolarak), "Sonraki", "Tekrar". Kalp bitti penceresi: "Baştan başla" ve "Bir kalp al" (şimdilik ücretsiz test sağlayıcısı: sahte reklam 1 sn bekleyip kalp verir — gelir katmanı sonra; kandırıcı tasarım yok, kapatma düğmesi açık).
- Basit seviye seçimi: 30 seviyelik ızgara, açılan/kilitli/yıldızlar. İlerleme şimdilik `localStorage` (try/catch); kayıt mühendisi K2'de IndexedDB'ye taşıyacak — anahtar ve biçimi `oyun/src/arayuz/BENIOKU.md` dosyasına yaz.
- Sol el düzeni ve yazı boyutu ayarı için CSS değişkenleri hazır olsun (ayar ekranı K4).
- HTML/CSS; tema STIL.md'den. Telefonda dikey, masaüstünde ortalı telefon genişliği.

## Doğrulama
- `npx tsc --noEmit -p tsconfig.json`, `npm test` (tahta için saf mantık testleri: ölçek hesabı, dokunuş→hücre eşleme, ışık zamanlaması, durağan döngü), `npm run derle` (dist boyutunu raporla; < 3 MB).
- `npm run gelistir` ile sunucuyu açıp en azından sayfanın ve JS modüllerinin 200 döndüğünü curl ile doğrula. Tarayıcı ile görsel test yapamıyorsan bunu "doğrulayamadığım" altında açıkça yaz.
RAPOR: her ajan için Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim.
