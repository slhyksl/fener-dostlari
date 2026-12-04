# Kararlar

Her satır bir karar: tarih — ajan — karar — gerekçe.

- 2026-12-04 — 01 — Depo adı `fener-dostlari`, herkese açık, her döngü sonunda otomatik gönderim açık. — Kullanıcı varsayılanları kabul etti.
- 2026-12-04 — 01 — Git kimliği: `slhyksl` / GitHub gizli e-posta adresi (`users.noreply.github.com`). — Kişisel e-posta depoya yazılmaz.
- 2026-12-04 — 04 — Tahta çizimi PixiJS yerine Canvas 2D. — Kareli tahta ve birkaç yüz parçacık için yeterli; ~150 KB'lık kütüphane yükü yok, durağanken çizimi durdurmak daha basit, bağımlılık yok.
- 2026-12-04 — 04 — Node araçları `.ts` dosyalarını doğrudan çalıştırır (Node tür ayıklama); ayrı derleyici paketi (tsx/ts-node) yok. — Daha az bağımlılık; aynı kaynak tarayıcı ve Node'da.
- 2026-12-04 — 04 — Tek kök `package.json`; Vite kökü `oyun/`, çıktı `dist/`, `uzak/` derlemede `dist/uzak/` altına kopyalanır. — Tek kurulum, tek komut seti.
- 2026-12-04 — 04 — Seviye şeması karakter tabanlı (`tasarim/seviyeler/SEMA.md`); su aydınlanmalı, ayna hücresi aydınlanmaz, baykuşu gören parça konamaz. — Okunur, küçük dosya; kurallar tek yerde.
- 2026-12-04 — 08 — 64 dostun kimlik ve tür listesi sabitlendi (bocek/gol/kus/magara/kar/otlak/kemirgen/kutup × 8). — Tasarım ve sanat aynı anda çalışabilsin.
- 2026-12-04 — 01 — Kullanıcının `DEVAM.cmd` başlatıcısı depoya alındı. — Oturumu tek tıkla sürdürmek için.
- 2026-12-04 — 03 — Çalışma adı "Fener Dostları / Lantern Pals" korunuyor; son ad K5 öncesi kullanıcıya soruldu (SORULAR.md). — Doğrudan çakışma yok, marka veri tabanı elle denetlenecek.
- 2026-12-04 — 35 — Mağaza beyanında rastgele kimlik + takma ad 'toplanan veri' olarak beyan edilecek; ülke oyuncu seçimiyle; seviye başında reklam yok; 'satın almaları geri yükle' ve 'reklamı bildir' yolu zorunlu. — magaza/uyumluluk/rapor.md
- 2026-12-04 — 04 — Şemaya isteğe bağlı `verilen` alanı eklenir (çözüm biçiminde; başta yerinde duran, kaldırılamayan parçalar). Dünya 1'in 1–3. seviyeleri ve her yeni kuralın öğretici tahtaları bununla tek çözümlü yapılır. — 5×5 sayısız tahtada tek çözüm pratikte yok (200 000 denemede 0); şartname "önce temel kural, sonra kütük" diyor; verilen parçalar aynı zamanda yaparak öğretmeyi kolaylaştırır.
- 2026-12-04 — 05 — His süreleri (ışık akışı, tepki, kutlama) için tek doğru kaynak `tasarim/kurallar.md` §7. — STIL.md ile çelişki çıktı.
- 2026-12-04 — 05 — T5 'iki adımlık deneme': varsayım içinde yalnızca T1–T3 yayılır, en fazla 2 tur; daha derini tahmin sayılır. — Kod incelemesi (B1): 16–17 adımlık zincirler oyuncuya açıklanamıyordu.
- 2026-12-04 — 13 — Yanlış hamlede tahta sallanmaz, yalnızca o kare hafifçe titrer. — kurallar.md "tahta sallanmaz" ile görevdeki "hafif sarsıntı" uzlaştırıldı; azarlayıcı his yok.
- 2026-12-04 — 26 — Arka plan ateş böcekleri CSS animasyonuyla döner (JS döngüsü yok). — "Durağanken çizim döngüsü durur" pil kuralı.
- 2026-12-04 — 24 — K1 görsel onayı: tahta, ışık akışı, yanlış hamle, yaprak, kutlama ekran görüntüleriyle onaylandı. Not: dikey ekranda tahta ile düğmeler arasında büyük boşluk var; K4 cilasında ilerleme/dost alanıyla doldurulacak.
- 2026-12-04 — 04 — .gitattributes ile satır sonları LF'ye sabitlendi. — Windows'ta CRLF farkı diff'leri şişiriyordu.
- 2026-12-04 — 06 — Dünya 1'de T4 49. seviyeden, T5 61. seviyeden önce yok; zorluk 1–48'de tahta boyutu ve kütük sayısıyla dalgalanır. — Bot: yeni oyuncunun kalbini T4 adımları bitiriyor (r=0,40).
- 2026-12-04 — 19 — Uzaktan reklam ayarı yalnızca seyrekleştirebilir (şemada taban/tavan zorunlu). — Kesin sınır 2.9 uzaktan gevşetilemesin.
- 2026-12-04 — 19 — Servis çalışanı kendiliğinden etkinleşmez; oyuncu seviye ortasında değilken, kayıt yazıldıktan sonra iletiyle etkinleşir. — Hiçbir güncelleme ilerlemeyi silmez / seviyeyi bölmez.
- 2026-12-04 — 21 — Web sürümünde gerçek ödeme yok; satın alma düğmeleri üretim web derlemesinde gizli, yalnızca mobil pakette (K5) etkin. — Ücretsiz/ödeme altyapısız web.
- 2026-12-04 — 21 — Ödüllü reklamdan sonra 60 sn geçmeden geçiş reklamı yok; "etkinlik sırasında" = etkinlik kipindeki seviye; günlük sınırlar UTC gününe göre; geri yüklemede yalnızca kalıcı haklar (Reklamsız, kozmetik) döner. — Google peş peşe reklam yasağı; açık ve kandırmayan kurallar.
- 2026-12-04 — 27 — Uygulama simgesi: 4×4 tahta, kenarda fener, ışık hattı ve onu durduran kütük; karakter yok. — Bulmacayı öne çıkarır, mağazada "çocuklara yönelik" izlenimi vermez.
- 2026-12-04 — 17 — Tahtadaki bütün fenerleri seçili dost taşır; açılış: yarım oturum → o seviye, hiç çözülmüş yoksa D1-1, değilse harita. — Seçim görünür ve anlamlı olsun; yeni oyuncu ilk saniyede oyunda.
- 2026-12-04 — 15 — Seri yalnızca kalpler bittikten sonra baştan başlama ya da seviyeden çıkışla kaybedilir; kalp alınarak bitirilen seviye seriyi büyütmez ama bozmaz; seri çarpanı yukarı yuvarlanır. — Adil ve cezalandırmayan seri.
