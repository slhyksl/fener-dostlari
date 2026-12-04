# Sürüm Uyumluluk Denetim Listesi

Sahibi: Ajan 35 · Dayanak: şartname 2.10, 2.9, 4.1–4.2 ve `rapor.md` (kaynaklar orada). Her web yayınında, her uzak içerik değişikliğinde ve her mağaza gönderiminde doldurulur. Bir madde "hayır" ise sürüm durur.

## 0. Kaynak tazeliği (mağaza gönderiminden önce)
- [ ] `rapor.md` kaynak listesindeki Google ve Apple sayfaları yeniden okundu; değişiklik varsa rapor güncellendi.
- [ ] Apple yaş anketinde yeni soru/tanımlayıcı var mı bakıldı (2026-11-16'da yenileri eklendi).

## 1. Kumar ve kandırıcı tasarım yok (2.10)
- [ ] Çark, kazı kazan, bahis, rastgele içerikli ücretli kutu yok. Ödüllü reklam ödülleri önceden ve sabit gösteriliyor.
- [ ] Her satın alma ekranı içeriği ve fiyatı açıkça gösteriyor.
- [ ] Sahte geri sayım, sahte "son şans", gizli/kaçan kapatma düğmesi, yanlışlıkla reklama tıklatan yerleşim yok.

## 2. Reklam (2.9 + Google Ads policy + Apple 2.5.18)
- [ ] İlk oturumda ve ilk 15 seviyede geçiş reklamı yok; iki reklam arası ≥ 3 dk ve ≥ 3 seviye.
- [ ] Geçiş reklamı yalnızca seviye bitiş ekranından **sonra**; seviye başında, seviye ortasında, açılışta, günlük bulmaca/etkinlik sırasında yok.
- [ ] Art arda iki geçiş reklamı yok; çıkış/geri tuşu reklam tetiklemiyor.
- [ ] Geçiş reklamı ≤ 15 sn içinde kapatılabilir; kapatma düğmesi görünür ve yeterince büyük.
- [ ] Ödüllü reklam her zaman oyuncunun açık seçimiyle başlıyor.
- [ ] Uygunsuz reklamı bildirme yolu var (Apple 2.5.18).
- [ ] Uzak `ayar.json` reklam değerleri şema tabanlarının altına inemiyor.
- [ ] Banner reklam varsayılan kapalı.

## 3. Satın alma (Apple 3.1.1, Google Payments)
- [ ] Dijital ürünler yalnızca mağaza ödeme sistemiyle (web'de sahte sağlayıcı).
- [ ] "Satın almaları geri yükle" düğmesi var ve çalışıyor.
- [ ] Satın alınan oyun içi para (ışık tanesi) süresi dolmuyor.
- [ ] Para sıralamada avantaj sağlamıyor.

## 4. Kitle ve görseller (Google Target audience, Apple 1.3 / 2.3.8)
- [ ] Hedef kitle beyanı yalnızca 13+; Apple'da "Made for Kids" seçili değil.
- [ ] Mağaza görselleri ve metni: çocuk figürü, anaokulu/oyuncak imgesi, "kids/children/çocuk/for kids" ifadesi yok; bulmaca öne çıkıyor.
- [ ] Mağaza görselleri 4+ uygun (Apple 2.3.8).
- [ ] Klasik bulmacanın ticari adları ("Akari", "Light Up", 美術館 vb.) oyunda, mağaza metninde, anahtar kelimelerde yok.
- [ ] Mağaza adı ≤ 30 karakter; ad, alt başlık, anahtar kelime ve açıklamada başka uygulama/marka adı yok (Apple 2.3.7, 4.1(c); Google Play Intellectual Property, Metadata).

## 5. Yaş derecelendirmesi
- [ ] Google IARC anketi güncel; yanıtları etkileyen özellik eklendiyse yeniden dolduruldu.
- [ ] Apple anketi güncel; sıralama/lig için "Contests" dürüstçe işaretli (sık → 13+).
- [ ] Uygulama içinde serbest web gezintisi yok (dış bağlantılar sistem tarayıcısına gider).

## 6. Gizlilik (Data safety, App Privacy, Apple 5.1.1)
- [ ] Cihazdan çıkan her veri listelendi: rastgele kimlik, takma ad, skor/süre, (varsa) ülke, reklam SDK verileri. Data safety ve App Privacy bu listeyle eşleşiyor.
- [ ] Yeni SDK eklendiyse beyanı güncellendi (`LISANSLAR.md` ile birlikte).
- [ ] Ülke IP'den çıkarılmıyor; oyuncu seçiyor.
- [ ] Takma ad süzgeci çalışıyor; gerçek ad/e-posta istemiyoruz.
- [ ] Gizlilik politikası web'de yayında, uygulama içinden (Ayarlar) bir dokunuşla açılıyor, mağaza kayıtlarında bağlı.
- [ ] Uygulama içinde "Sıralama verimi sil" çalışıyor.
- [ ] Analitik cihazdan çıkmıyor (çıkıyorsa beyan edildi).
- [ ] Bilgisayar rakipleri ("orman sakini") gerçek oyuncu gibi gösterilmiyor.

## 7. Uzaktan içerik ve kabuk güncellemesi (Google Device and Network Abuse, Apple 2.5.2 / DPLA 3.3.1(B) / 4.7)
- [ ] Bu sürümde uzaktan gelen değişiklik yalnızca: veri (seviye, günlük, etkinlik, ayar) ya da oyunun amacını değiştirmeyen JS/CSS.
- [ ] Yeni büyük özellik, yeni para kazanma biçimi, yeni veri toplama ya da yeni izin → **mağaza güncellemesiyle** gidiyor, uzaktan değil.
- [ ] Özellik anahtarları yalnızca mağaza incelemesinden geçmiş özellikleri açıyor.
- [ ] Yerel kod/Capacitor eklentisi değiştiyse mağaza sürümü hazırlandı.
- [ ] WebView yalnızca kendi alanımızdan HTTPS içerik yüklüyor; uzak paket bütünlük denetiminden geçiyor; geçmezse son iyi kopya.
- [ ] Hiçbir güncelleme ilerlemeyi silmiyor (geçiş testi geçti).

## 8. Varlık ve lisans
- [ ] Yeni görsel/ses/karakter özgün ya da CC0; `LISANSLAR.md`'de kaynaklı.
- [ ] Hiçbir ücretli servis, kütüphane, varlık yok.
