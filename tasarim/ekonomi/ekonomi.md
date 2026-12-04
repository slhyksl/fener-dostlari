# Ekonomi (Ajan 07)

Sürüm 1 · 2026-12-04 · Üst belge: [../GDD.md](../GDD.md) · Makine kopyası (tek doğru kaynak): [ekonomi.json](ekonomi.json)

Bu belge `ekonomi.json`'daki sayıların **neden** öyle olduğunu anlatır. Sayı burada ve JSON'da farklıysa **JSON** geçerlidir. Bütün değerler `uzak/ayar.json` ile ezilebilir; reklam sınırları şartname 2.9 tabanlarının altına inemez (Ajan 35 isteği, Ajan 21 şemada uygular).

## 1. İlkeler

1. **Tıkanma yok.** Oyunu ilerletmek için hiçbir şey satın almak, reklam izlemek ya da beklemek gerekmez. Kalpler bitince "baştan başla" her zaman bedavadır; zamanla dolan can yoktur; dünya kapısı yalnızca bitirilen seviyelerle zaten sağlanır (bölüm 3).
2. **Işık tanesi satılmaz** (`satinAlma.isikSatisi: false`). Para yalnızca reklamsızlık, ipucu paketi ve görünüşü satın alır; sıralamada avantaj sağlamaz.
3. **Rastgele içerik yok.** Her ödül önceden, açıkça gösterilir (günlük hediye sabit 10 ışık; giriş serisi takvimi görünür; festival yolu baştan görünür).
4. **Harcama yerleri anlamlı**, ama zorunlu değil: ipucu (öğretir), kalp (kaldığın yerden sürdür), seri kurtarma, seri dondurucu, kozmetik.

## 2. Kazanç

| Kaynak | Değer | Not |
|---|---|---|
| Başlangıç | 50 ışık, 3 ipucu, 1 seri dondurucu | İlk gün ipucu satın almak gerekmez. |
| Seviye ilk bitiş | 1★ 3 · 2★ 4 · 3★ 5 | + dünya eki (D1–2: 0, D3–4: 1, D5–6: 2, D7–8: 3) |
| Yıldız iyileştirme | yalnızca fark | 1★→3★ tekrar = +2; artış yoksa +1 |
| Seviye sonu ×2 | ödüllü reklam | günde en fazla 5 kez |
| Dünya bitişi | 100 | 75. seviye |
| Sonsuz Orman | 2 / 3 / 4 (yıldıza göre) | |
| Günlük bulmaca | Kolay 5 · Orta 10 · Zor 15 | Geriye dönük oynanan gün ×0.5 |
| Günlük hediye | 10 (+10 reklamla) | Sabit, rastgele değil |
| Günlük görevler | kolay 5 · orta 10 · zor 15; üçü birden +10 | bkz. [../etkinlik/gorevler.json](../etkinlik/gorevler.json) |
| Albüm | yeni dost 10 · sayfa tamam 100 · bütün albüm 500 | |
| Takvim kupası | bronz 50 · gümüş 100 · altın 200 | bkz. etkinlik.md |
| Haftalık lig (hafta sonu) | [yükselen, kalan, düşen] Bronz 30/20/10 … Fener Ustası 110/75/40 | Herkes ödül alır; düşen de. |
| Başarımlar | `basarimlar.json` içinde `odul.isik` | |
| Festival | ödül yolu adımları | bkz. JSON `festival.adimlar` |

## 3. Yıldız ve dünya kapısı

- 1★ bitir · 2★ ipucusuz · 3★ ipucusuz ve kalp kaybetmeden (kurallar.md §6.5).
- **Dünya k** (k ≥ 2) açılır: dünya k−1'in 75. seviyesi bitmiş **ve** toplam yıldız ≥ (k−1) × 70.
- Her bitirilen seviye en az 1★ verdiğinden 75 seviye ≥ 75★ > 70: **kapı hiçbir zaman tek başına tıkamaz.** Kapı yalnızca haritada "yıldızlarla açılan yol" duygusunu verir (şartname 2.5). Ajan 29 bunu ölçer; eşik yükseltilecekse önce bu belge güncellenir.
- Sonsuz Orman: 2. dünya bitince açılır (şartname 2.4).

## 4. Harcama

| Ne | Fiyat | Not |
|---|---|---|
| İpucu | 20 ışık (ya da 1 ipucu, ya da ödüllü reklam) | ≈ 5 seviyelik kazanç |
| +1 kalp | 30 ışık ya da ödüllü reklam | Tahta korunur |
| Seri kurtarma | 15 × kaybedilen kademe (15–75) ya da reklam | günde en fazla 3 kez; zaman baskısı yok (sahte geri sayım yok) |
| Seri dondurucu | 80 ışık | elde en fazla 2 |
| Kozmetik | 500–1600 ışık | tahta teması, ışık rengi, fener biçimi; bazıları yalnızca seri/festival/albüm ödülü |
| **Yardım eli** | bedava | ipucu stoğu 0 **ve** ışık < 20 ise günde 1 ipucu bedava (reklamsız, sorgusuz) |

## 5. Kusursuz Seri (5 kademe)

Kalpler bitmeden geçilen her yolculuk / Sonsuz Orman seviyesi seriyi 1 büyütür. Kalpler bitince +1 kalp alınıp sürdürülen seviye seriyi **bozmaz ama büyütmez**. "Baştan başla" ya da çıkış seriyi sıfırlar; ödüllü reklamla ya da ışıkla kurtarılabilir. Günlük bulmaca ve etkinlik seviyeleri seriyi etkilemez.

| Kademe | Eşik (seri) | Işık çarpanı | Kalkan | Bedava ipucu | Görünüm |
|---|---|---|---|---|---|
| 1 | 3 | ×1.1 | – | – | – |
| 2 | 7 | ×1.1 | ✓ | – | – |
| 3 | 12 | ×1.2 | ✓ | – | fener halesi |
| 4 | 20 | ×1.2 | ✓ | ✓ | fener halesi |
| 5 | 30 | ×1.3 | ✓ | ✓ | altın hale |

- **Kalkan:** seviyedeki ilk yanlış hamle kalp götürmez ve kalp kaybı sayılmaz (3★ korunur). Seviye başına 1.
- **Bedava ipucu:** seviye başında 1 hak; birikmez. Kullanılırsa 2. yıldız düşer (ipucu her zaman ipucudur).

## 6. Günlük giriş serisi

Yerel takvim gününde en az 1 seviye ya da 1 günlük bulmaca bitirmek o günü sayar. 7 günlük döngü: 5 · 8 · 10 · 12 · 15 (+1 ipucu) · 20 · 40 (+1 seri dondurucu). Kilometre taşları: 30. gün 100 + ay ışığı rengi, 100. gün 300 + ateş böceği gecesi teması, 365. gün 600 + yıldız fener. Kaçan gün, elde dondurucu varsa kendiliğinden affedilir; yoksa seri 1'den başlar, ama **kazanılmış kilometre taşı ödülü geri alınmaz**.

## 7. Reklam (şartname 2.9)

- **Geçiş:** yalnızca seviye bitiş ekranından sonra (sonraki seviyenin başlangıcıyla birleşmez); ilk oturumda ve ilk 15 seviyede yok; iki reklam arası ≥ 180 sn **ve** ≥ 3 seviye; günde en fazla 8; günlük bulmacada, etkinlikte, kalpler bitti penceresinde ve seviye ortasında hiçbir zaman.
- **Ödüllü:** her zaman oyuncunun isteğiyle; günde en fazla 20; kullanım: ipucu, kalp, seri kurtarma, seviye sonu ×2 (günde 5), günlük hediye ekstrası.
- **Şerit reklam yok.**
- "Reklamsız" paketi yalnızca geçiş reklamlarını kaldırır; ödüllü reklamlar isteğe bağlı kalır ve bu satın almadan önce açıkça yazılır.

## 8. Satın alma paketleri

Fiyat mağazanın fiyat kademesinden gelir; burada yalnızca kademe adı vardır. İçerik satın almadan önce eksiksiz gösterilir; rastgele kutu, çark, sandık yok; satın almalar geri yüklenebilir.

| Paket | Kademe | İçerik |
|---|---|---|
| reklamsiz | kademe-3 | Geçiş reklamları kapalı |
| ipucu-kucuk | kademe-1 | 10 ipucu |
| ipucu-orta | kademe-2 | 30 ipucu |
| ipucu-buyuk | kademe-4 | 80 ipucu |
| tema-paketi-mevsimler | kademe-2 | sonbahar teması, kiraz çiçeği teması, gül ışık |
| fener-paketi-zanaat | kademe-2 | kâğıt, cam, kabak fener |
| destekci | kademe-5 | reklamsız + 30 ipucu + yıldızlı gök teması + gümüş ışık |

Kozmetik paketteki öğelerin hepsi ışıkla da tek tek alınabilir: para yalnızca zaman kazandırır, hiçbir şeyi kilitlemez.

## 8b. Festival ve sezon albümü

- **Ateş Böceği Festivali** her hafta Cuma 00:00 UTC – Pazartesi 00:00 UTC (72 saat). Böcek: seviye başına yıldız kadar (tekrarlar dahil), günlük bulmaca 3, Sonsuz Orman 2. Ödül yolu 10 adım; **60. böcekte festival dostu** (sıradaki açılmamış festival dostu; hepsi açıksa 60 ışık), 85. böcekte festival teması (sahipse 40 ışık). Tahmin: yeni oyuncu ≈ 45 böcek, orta ≈ 100, usta ≈ 200 / festival. Ayrıntı: [../etkinlik/etkinlik.md](../etkinlik/etkinlik.md) §3.
- **Sezon albümü** (aylık, bedava, ücretli geçiş yok): pul başına 10 ışık, albüm tamamlanınca 100 ışık + o aya özel kozmetik (`sezon-01-ocak` … `sezon-12-aralik`; ışıkla satılmaz, ertesi yıl aynı ay yeniden kazanılabilir).
- **Başarımlar:** 63 başarım, toplam 4790 ışık; uzun vadeye yayılır (çoğu aylar sürer), benzetime katılmadı.

## 9. Simülasyon (ilk gün / hafta / ay)

Yöntem: `ekonomi.json` değerleriyle gün gün belirlenimci (tohumlu) bir benzetim. Dört oyuncu tipi, her biri reklam izlemeyen ve izleyen iki biçimde. Davranış: ipucu isteğinde önce bedava ipucu (kademe ≥ 4), sonra stok, sonra reklam (izleyen), sonra ışık, sonra yardım eli; kalpler bitince reklam ya da ışık, ikisi de yoksa baştan başla; ışık > fiyat + 150 olunca en ucuz kozmetiği alır; elde dondurucu yoksa ve ışık ≥ 280 ise dondurucu alır.

| Tip | Günde seviye | Oynadığı günler | İpucu isteği / seviye | Kalpleri bitirme / seviye |
|---|---|---|---|---|
| zorlanan | 4 | %60 | %50 | %35 |
| yeni | 6 | %75 | %30 | %12 |
| orta | 12 | %90 | %15 | %7 |
| usta | 25 | %97 | %5 | %3 |

Sonuçlar (gün sonu; "tıkanma" = ipucu isteyip hiçbir yoldan alamadığı an; oyuncu yine de mantıkla sürdürebilir):

| Tip | Reklam | Gün | Işık | Seviye | Yıldız | Dünya | İzlenen ödüllü reklam (toplam) | Kozmetik | Tıkanma |
|---|---|---|---|---|---|---|---|---|---|
| zorlanan | yok | 1 | 37 | 4 | 4 | D1 | 0 | 0 | 0 |
| zorlanan | yok | 7 | 18 | 8 | 9 | D1 | 0 | 0 | 0 |
| zorlanan | yok | 30 | 13 | 52 | 72 | D1 | 0 | 0 | 1 |
| zorlanan | var | 30 | 494 | 52 | 71 | D1 | 88 | 0 | 0 |
| yeni | yok | 1 | 106 | 6 | 9 | D1 | 0 | 0 | 0 |
| yeni | yok | 7 | 279 | 36 | 64 | D1 | 0 | 0 | 0 |
| yeni | yok | 30 | 396 | 138 | 253 | D2 | 0 | 1 | 0 |
| yeni | var | 30 | 626 | 138 | 253 | D2 | 159 | 3 | 0 |
| orta | yok | 1 | 125 | 12 | 31 | D1 | 0 | 0 | 0 |
| orta | yok | 7 | 549 | 72 | 184 | D1 | 0 | 0 | 0 |
| orta | yok | 30 | 219 | 312 | 721 | D5 | 0 | 5 | 0 |
| orta | var | 30 | 888 | 312 | 721 | D5 | 172 | 6 | 0 |
| usta | yok | 1 | 249 | 25 | 68 | D1 | 0 | 0 | 0 |
| usta | yok | 7 | 179 | 175 | 488 | D3 | 0 | 3 | 0 |
| usta | yok | 30 | 1478 | 600 | 1633 | D8 | 0 | 8 | 0 |
| usta | var | 30 | 263 | 600 | 1633 | D8 | 166 | 10 | 0 |

Okuma:
- **Tıkanma yok:** hiçbir tipte ilerleme durmadı. Zorlanan, reklamsız oyuncu ayda 1 kez ikinci ipucunu alamadı (yardım eli günde 1); oyun yine sürer. Yardım eli olmadan aynı oyuncu 6 kez takılıyordu; bu yüzden eklendi.
- **Reklam yükü:** ödüllü reklam günde ortalama 3–6, sınır 20; hiçbiri zorunlu değil.
- **Kozmetik hızı:** orta oyuncu ayda ≈ 5 kozmetik, usta ilk ayda hepsini (10) alır. Usta için yeni harcama yeri sezon albümü ve festival kozmetikleriyle gelir (bkz. etkinlik.md); K6'da her sezon 2–3 yeni ışıkla alınan kozmetik eklenir.
- **İçerik hızı:** usta 24 günde 600 seviyeyi bitirir; ondan sonra Sonsuz Orman, günlük bulmaca ve etkinlikler sürer.
- Benzetim davranış varsayımıdır; gerçek değerleri Ajan 29 (bot) ve Ajan 36 (cihaz içi ölçüm) doğrular. Ölçüm farklı çıkarsa önce bu tablo güncellenir.

## 10. Değişiklik kaydı
- v1 (2026-12-04): ilk tablo. Benzetim sonrası düzeltmeler: görev ödülleri 10/15/25 → 5/10/15 (+üçü birden 15 → 10); günlük bulmaca 10/15/25 → 5/10/15 (enflasyon: orta oyuncu ilk ayda bütün kozmetikleri alıyordu); seri eşikleri 3/6/10/15/25 → 3/7/12/20/30; kalp alıp sürdürülen seviye seriyi büyütmez (şartname 2.5 "kalpleri bitirmeden"); yardım eli eklendi.
- v1.1 (2026-12-04, Ajan 09 ile): festival dostu 85 → 60 böceğe, tema 60 → 85 böceğe alındı (orta oyuncu bir hafta sonunda dosta ulaşabilsin); festival 72 saat; 12 sezon kozmetiği eklendi.
