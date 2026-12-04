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
- 2026-12-04 — 10 — Mumlu/renkli seviyede insan çözücüsü hücre düzeyinde de çıkarır ("burada parça var, türü belli değil"; B2); bilgi durumdan her adımda yeniden türetilir, durum dizisi seçenek başına kalır; tek türlü seviyede sonuçlar değişmez. Kurala özgü gerekçe ana gerekçeye değil isteğe bağlı `Adim.ozel` alanına eklenir. — İpucu motorunun switch'i bozulmasın, oyun ve bot aynı durumu kullanmaya devam etsin.
- 2026-12-04 — 11 — Kanonik imza mum/renkli bayrağını ve verilen parçaları da kapsar; seviye:dogrula kimlik ve kopya tekrarını dünyalar + günlükler arasında arar (B8). — Aynı tahtada farklı verilenli öğreticiler ayrı seviye; günlükler yolculuğu tekrar etmez.
- 2026-12-04 — 11 — Mumlu ve renkli yolculuk seviyelerinde tek çözüm için parçaların en fazla %25'i, özel hücreli tek türlü seviyelerde %10'u `verilen` olabilir; çiçeksiz renkli bloktaki (D8 1–12) renk simetrisi her görüş bileşeninden bir verilen parçayla kırılır; D8 1–2 öğretici tahtaları kütüklüdür. — Kütükler türü ve karşı renk görüşünü ayırt edemez; sayısız renkli tahta ölçümde hiç tek çözümlü çıkmadı.
- 2026-12-04 — 11 — Günlük bulmaca kural dönüşümü: Orta günde gün no % 4 → su, baykuş, ayna, yalnız kütük; Zor yedi günlük çift döngüsü (su+baykuş, baykuş+ayna, su+ayna, ayna, …). Tohum YYYYAAGG×10+zorluk. — Ajan 09'un "en fazla 1/2 kural" kuralı, belirlenimci ve çeşitli.
- 2026-12-04 — 01 — Kullanıcı isteği: soru sorulmaz, ara mesaj yok; iş bitince yalnızca oynanabilir link verilir. Onay gerektiren işler (silme vb.) yapılmaz, güvenli yol seçilir. — Kullanıcı talimatı.
- 2026-12-04 — 15 — Günlük hediye UTC gününe bağlı, miktar sabit ve önceden görünür; seviye sonu ×2 yalnızca o seviyenin ışığı, bitiş başına bir kez. — Kumar benzeri mekanik yok.
- 2026-12-04 — 11 — Çiçekli renkli seviyede bütün parçalar verilse bile fazladan (karşı renk) parça sığan ya da başka çözümün parça koyduğu boş hücre, onu aydınlatan rengin çiçeği yapılır (çiçek sınırı +4); baykuş hatlarının kesişimi gibi hiç aydınlanamayan hücre engele çevrilir. — Renkli 9×9–10×10 tahtalarda tek çözüm oranı ~%0 → ~%0,5–4; D8 tamamı üretilebildi.
- 2026-12-04 — 11 — `seviye:uret` seviyeleri işçilerde bağımsız üretir, sonra seviye sırasıyla birleştirir (dünya içi kopya o andaki imzalarla yeniden üretilir): çıktı işçi sayısından bağımsız; 600 seviye ~2 dk duvar saati (16 iş parçacığı), işçisiz ~20 dk.
- 2026-12-04 — 11 — Bot bulgularına göre D2–D8 `kademe` aralıkları 2 turda kolaylaştırıldı (sıçramada b ≤ a+2, üç zor dizide her üçten biri −1..−2); D1 ve zirve/tanıt girişleri dokunulmadı; kalanlar Ajan 06'ya istekle. — Görev K2 madde 5; kural/boyut/evre plan sahibinde kalır.
- 2026-12-04 — 12 — Kural kartı dünyanın ilk seviyesinde bir kez çıkar, kapatınca ya da seviye çözülünce görüldü sayılır; ipucunda en fazla bir ek kural cümlesi; mum ve renkli fenerlerde köşe rozeti. — Kısa, yaparak öğretme (3.5); türler ayırt edilsin.
