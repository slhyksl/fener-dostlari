# Etkinlikler, Günlük Bulmaca, Lig (Ajan 09)

Sürüm 1 · 2026-12-04 · Üst belge: [../GDD.md](../GDD.md) · Ödül sayıları: [../ekonomi/ekonomi.json](../ekonomi/ekonomi.json) (tek doğru kaynak) · Görevler: [gorevler.json](gorevler.json) · Başarımlar: [basarimlar.json](basarimlar.json) · Kurallar: [../kurallar.md](../kurallar.md)

Ortak ilke: her etkinlik **bedavadır, açıkça görünür, kaçırılınca kalıcı kayıp doğurmaz** (kaçan festival dostu sonra yeniden sunulur; sezon kozmetiği ertesi yıl geri gelir). Sahte geri sayım, "son şans" baskısı, rastgele ödül yoktur (şartname 2.10). Kalan süre gösterilir ama gerçektir ve kırmızı/yanıp sönen uyarıya dönüşmez.

---

## 1. Günlük bulmaca

### 1.1 Bulmacalar
| Zorluk | Tahta | Kademe | Kurallar |
|---|---|---|---|
| Kolay | 6×6 | 2–3 | temel + kütük |
| Orta | 8×8 | 4–6 | temel + kütük + en fazla 1 kural (su, baykuş, ayna) |
| Zor | 10×10 | 7–9 | temel + kütük + en fazla 2 kural (su, baykuş, ayna) |

- **Herkes için aynı** üç bulmaca; gün **UTC tarihine** göre değişir (00:00 UTC). Bulmacalar önceden üretilir (≥ 400 gün, `uzak/gunluk/YYYY-AA.json`, SEMA.md), oyunun içinde yedek paket bulunur (Ajan 11, 19).
- Mum, çit, kovuk ve renk günlük bulmacada **kullanılmaz**: günlük bulmaca, yolculukta nerede olursa olsun herkesin oynayabileceği ortak bir dildir. Oyuncunun yolculukta henüz görmediği bir kural (su/baykuş/ayna) günlük bulmacada ilk kez çıkarsa bulmacadan önce **tek bir küçük öğretici tahta** gösterilir (Ajan 12; süre başlamadan).
- Günlük bulmaca ilk 60 saniye deneyiminden sonra, D1 seviye 3 bitince açılır. Web'deki `/gunluk` bağlantısı ise kurulum ve kayıt istemeden doğrudan bugünün **Kolay** bulmacasını açar (ilk kez gelen oyuncu için temel kuralın 1 öğretici tahtası önce gösterilir).

### 1.2 Oynanış kuralı
- **Kalp yok.** Her yanlış hamle (kurallar.md §6.2 tanımı) parçayı geri sektirir ve süreye **+10 sn** ekler. Hata sayısı tutulur.
- Süre, tahta göründüğü anda başlar. Uygulama arka plana geçince ya da duraklat'a basılınca süre durur ve **tahta bulanıklaşır** (bakıp düşünme hilesi olmasın).
- İpucu kullanılabilir (ipucu stoğundan / ışıkla / reklamla) ama o bulmaca **sıralamaya girmez** ve lig yıldızı vermez; takvimde ve görevlerde sayılır.
- Usta kipi açık olsa bile günlük bulmaca normal kipte oynanır (herkes için eşit kural).
- Geçiş reklamı günlük bulmacadan sonra **gösterilmez**.
- Ödül: ekonomi.json `kazanc.gunlukBulmaca` (Kolay 5, Orta 10, Zor 15 ışık). Lig ve görev için günlük bulmaca yıldızı: Kolay 1, Orta 2, Zor 3 (ipucusuzsa).

### 1.3 Takvim ve aylık kupa
- Takvim ekranı ayın günlerini gösterir; her gün için üç küçük fener (Kolay/Orta/Zor) yanar.
- **Kaçırılan günler geriye dönük oynanabilir**, ama sıralamaya girmez ve ödülü ×0.5'tir. Geriye dönük çözümler **kupaya sayılır** (oyuncu kaçırdığı günü telafi edebilir; kayıp korkusu yok).
- Geriye dönük oynanabilen en eski gün: oyunun ilk yayın günü ya da paketteki en eski gün (hangisi yeniyse).
- **Aylık kupa** (ay bitince ya da ay tamamlanınca verilir, ödül ekonomi.json `kazanc.takvimKupasi`):
  - Bronz: ayın her günü en az 1 bulmaca (50 ışık)
  - Gümüş: ayın her günü Kolay + Orta (100 ışık)
  - Altın: ayın her günü üçü de (200 ışık)
  - Kupalar birikimli değildir: en yüksek kazanılan kupanın ödülü verilir, alttakilerin farkı düşülmez (Altın'a ulaşan bronz ve gümüşü de rozet olarak görür).
- Gün sınırı UTC'dir; takvim oyuncuya yerel saatle "bugünün bulmacası X saat sonra yenilenir" diye gerçek süreyi gösterir.

### 1.4 Paylaşım kartı
Amaç: çözümü ele vermeden merak uyandırmak ve `/gunluk` bağlantısıyla yeni oyuncu getirmek.

Kart içeriği (görsel: Ajan 27; metin anahtarları: Ajan 34):
- Oyun adı ve fener simgesi, **Günlük #N** (N = ilk yayın gününden bu yana gün sayısı, 1'den başlar), tarih (UTC), zorluk.
- Süre (cezalar dahil), hata sayısı, giriş serisi (gün).
- **Aydınlanma deseni:** tahtanın küçük ızgarası; aydınlanan kare sarı, engel/kütük koyu. **Fener yerleri, kütük sayıları ve özel hücre türleri gösterilmez** (çözümü ele vermez). Metin paylaşımında aynı desen satır satır 🟨 / ⬛ ile yazılır (10×10 için 10 satır).
- Bağlantı: `{oyunAdresi}/gunluk` (adres derleme ayarından gelir, koda gömülmez).
- Örnek metin (tr): `Fener Dostları · Günlük #42 · Orta · 2:14 · 1 hata · 🔥 12 gün` + desen + bağlantı. (en): `Lantern Pals · Daily #42 · Medium · 2:14 · 1 mistake · 🔥 12 days`.
- Paylaşım ödülsüzdür (paylaşmayı ödülle zorlamayız).
- Ad kararı değişirse kart ve bağlantı yeni adı kullanır (bkz. GDD açık kararlar).

---

## 2. Haftalık lig

- Ligler: **Bronz → Gümüş → Altın → Elmas → Fener Ustası** (ödül: ekonomi.json `kazanc.lig`).
- Hafta: Pazartesi 00:00 UTC – Pazar 23:59:59 UTC. Oyuncu haftanın ilk lig puanını aldığında o haftanın grubuna yerleştirilir.
- **Grup:** 30–50 kişi, aynı ligden. Yeni oyuncu Bronz'dan başlar. Lig, D1 seviye 15 bitince ve oyuncu bir takma ad seçince açılır (takma ad süzgeci: Ajan 20; kişisel veri yok).
- **Lig puanı = bu hafta kazanılan yıldız:** yolculukta yeni kazanılan yıldızlar (ilk bitiş ve iyileştirme farkı), Sonsuz Orman yıldızları, günlük bulmaca (Kolay 1 · Orta 2 · Zor 3, ipucusuzsa ve bugünün bulmacasıysa). Para hiçbir yoldan puan vermez.
- **Hafta sonu:** ilk %20 bir üst lige çıkar, son %20 bir alt lige iner, kalanlar kalır. Bronz'dan inilmez, Fener Ustası'ndan çıkılmaz. 0 puanlı oyuncu yükselemez. Eşitlikte önce puana ulaşan önde.
- **"Orman sakini" botları:** gerçek oyuncu sayısı 30'un altındaysa grup 30'a bot ile tamamlanır. Botların adı her zaman "Orman sakini" etiketi ve yaprak simgesiyle gösterilir (ör. "🍃 Orman sakini · Yosun"); profil, ülke, bayrak, "çevrimiçi" işareti yoktur; **hiçbir zaman gerçek oyuncu gibi gösterilmez.** Bot puanı o ligin geçmiş medyanı etrafında belirlenimci bir eğriyle hafta boyunca yavaşça artar. Botlar terfi ve düşme yerini **almaz**: yükselme/düşme dilimleri yalnızca gerçek oyuncular arasından hesaplanır.
- Çevrimdışıyken lig ekranı sessizce gizlenir; çevrimdışı kazanılan yıldızlar bağlanınca, o hafta içindeyse eklenir.
- Hile önleme (Ajan 20): bir haftada imkânsız yıldız artışı (ör. aynı anda yüzlerce) reddedilir.

---

## 3. Hafta sonu: Ateş Böceği Festivali

- Her hafta **Cuma 00:00 UTC – Pazartesi 00:00 UTC** (72 saat; her saat diliminde tam bir hafta sonunu kapsar). Takvim `uzak/etkinlikler.json` ile değiştirilebilir (bkz. §5).
- Özel seviye yoktur: oyuncu her zamanki gibi oynar, **ateş böceği** toplar:
  - yolculuk / Sonsuz Orman seviyesi: kazanılan yıldız kadar (1–3), tekrarlar dahil
  - günlük bulmaca: 3
- **Ödül yolu** (ekonomi.json `festival.adimlar`): 10 adım, 4 → 85 böcek. 60. böcekte **festival dostu**, 85. böcekte festival teması. Bütün adımlar baştan görünür; rastgele ödül yok.
- **Festival dostu:** her ailenin 6. dostu (`dostlar.json`, `acilma.tur = festival`). Bir festival, `sira` değeri en küçük olan henüz açılmamış festival dostunu verir. Kaçırılan festival, dostu kaybettirmez; sıradaki festival aynı dostu sunar. Sekizi de açıksa 60 ışık verilir.
- Festival sırasında ödül yolu ekranında geçiş reklamı yoktur; normal seviyelerin reklam kuralı (ekonomi.md §7) değişmez.
- Tahmini böcek: yeni ≈ 45, orta ≈ 100, usta ≈ 200 → orta oyuncu bir hafta sonunda dosta ulaşır, yeni oyuncu bir-iki festivalde.

---

## 4. Aylık sezon albümü

- Her ay (UTC ayı) yeni bir **sezon albümü** sayfası açılır: o aya ait 8 **pul**. Bedavadır; ücretli "sezon geçişi" yoktur.
- Pul koşulları (aynı ay içinde; görünür ve sabit):

| Pul | Koşul |
|---|---|
| 1 | Bu ay 5 günlük bulmaca çöz |
| 2 | Bu ay 15 günlük bulmaca çöz |
| 3 | Bu ay 30 günlük bulmaca çöz |
| 4 | Bu ay 1 festivalde 60 böceğe ulaş |
| 5 | Bu ay 2 festivalde 60 böceğe ulaş |
| 6 | Bu ay 30 günlük görev tamamla |
| 7 | Bu ay 60 yıldız topla (lig puanıyla aynı sayım) |
| 8 | Bu ay 10 seviyeyi 3 yıldızla bitir |

- Her pul 10 ışık; sekizi tamamlanınca 100 ışık + o aya özel kozmetik (`sezon-01-ocak` … `sezon-12-aralik`, ekonomi.json). Sezon kozmetiği ışıkla satılmaz; kaçırılırsa **ertesi yıl aynı ayda** yeniden kazanılabilir.
- Aya göre tema (görünüş Ajan 26/27): Ocak kar, Şubat buz kristali, Mart ilk filiz, Nisan kiraz çiçeği, Mayıs çayır, Haziran ateş böceği gecesi, Temmuz yaz yıldızları, Ağustos dolunay, Eylül hasat, Ekim yaprak dökümü, Kasım sis, Aralık kuzey ışıkları.
- Albüm ekranında geçmiş sezonlar rozet olarak durur.

---

## 5. Uzaktan etkinlik takvimi (`uzak/etkinlikler.json`, Ajan 19 uygular)

Önerilen biçim (şemayı Ajan 04/19 kesinleştirir):
```json
{ "sema": 1,
  "festival": { "tekrar": "haftalik", "basla": "cuma 00:00Z", "sureSaat": 72 },
  "ozel": [ { "id": "yilbasi-2026", "tur": "festival", "basla": "2026-12-31T00:00:00Z", "bitis": "2027-01-03T00:00:00Z", "tema": "kar" } ] }
```
- Dosya yoksa ya da bozuksa oyun yukarıdaki haftalık varsayılanla çalışır.
- Uzaktan yalnızca tarih, tema ve ödül yolundaki **sayılar** değişir; yeni para kazanma ya da veri toplama uzaktan eklenmez (Ajan 35 isteği).

---

## 6. Günlük görevler (özet; ayrıntı `gorevler.json`)
- Her gün 3 görev: kolay, orta, zor (ödül 5 / 10 / 15 ışık; üçü birden +10). Yenilenme yerel gece yarısı.
- Havuzda 30 görev; dünya kuralı görevleri yalnızca o dünya açıksa çıkar.
- Görev değiştirme/yeniden çekme yok; reklam izleme, satın alma ya da ışık harcama isteyen görev yok.

## 7. Başarımlar (özet; ayrıntı `basarimlar.json`)
- 63 başarım, 10 kategori: ilerleme, yıldız, seri, günlük, albüm, Sonsuz Orman, usta, teknik, lig, festival. Toplam 4790 ışık.
- Hepsi kalıcı; hiçbiri para ya da reklam istemez. Lig başarımları çevrimiçi olmadan kazanılamaz; albüm tamamlamaya ve ilerlemeye etkileri yoktur.

## 8. Değişiklik kaydı
- v1 (2026-12-04): ilk tam tanım.
