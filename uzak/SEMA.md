# Uzak içerik şemaları (Ajan 19)

GitHub Pages'te `uzak/` klasörü olarak yayınlanır (derlemede `dist/uzak/`). Oyun açılışta çeker, aşağıdaki
şemaya göre doğrular (`oyun/src/guncelleme/uzakSema.ts`, elle yazılmış doğrulayıcı). Sıra:

1. ağdan çek (servis çalışanı `uzak/` için ağ-önce, sonra önbellek),
2. doğrula → geçerliyse kullan ve **son iyi kopya** olarak sakla (`localStorage`, `fd.uzak:<anahtar>`; oyuncu kaydına girmez),
3. bozuk / eksik alanlı / geçersiz seviyeli / çevrimdışı → son iyi kopya,
4. o da yoksa oyuna gömülü varsayılan (derleme anındaki `uzak/ayar.json` ve `uzak/etkinlikler.json`; günlük için Ajan 11'in yedek paketi).

Bir dosyada tek bir hata bile varsa dosyanın tamamı kullanılmaz (yarım uygulanmış ayar olmaz).
Bilinmeyen alanlar hata değildir ama atılır: yeni istemci için eklenen bir anahtar eski istemcide hiçbir şey açmaz.

Sınırlar (magaza/uyumluluk/rapor.md c; şartname 2.9, 2.10): uzaktan yalnızca **veri** gelir. Yeni para kazanma,
yeni veri toplama, mağaza incelemesinden geçmemiş özellik uzaktan açılmaz. Her uzak içerik değişikliği 2.10'a göre denetlenir.

---

## `ayar.json`

```json
{
  "sema": 1,
  "surum": "2026-12-04",
  "reklam": {
    "gecis": { "ilkSeviyeSayisi": 15, "enAzSaniye": 180, "enAzSeviye": 3, "gundeEnFazla": 8 },
    "odullu": { "gundeEnFazla": 20, "seviyeSonuIkiKatGundeEnFazla": 5 }
  },
  "ozellikler": { "gunlukBulmaca": true, "festival": true, "lig": false, "sonsuzOrman": true, "paylas": true, "gorevler": true, "sezonAlbumu": true }
}
```

| Alan | Kural |
|---|---|
| `sema` | `1` |
| `surum` | boş olmayan metin (içerik sürümü, tarih önerilir) |
| `reklam.gecis.ilkSeviyeSayisi` | tamsayı, **≥ 15** |
| `reklam.gecis.enAzSaniye` | tamsayı, **≥ 180** |
| `reklam.gecis.enAzSeviye` | tamsayı, **≥ 3** |
| `reklam.gecis.gundeEnFazla` | tamsayı, 0–**8** |
| `reklam.odullu.gundeEnFazla` | tamsayı, 0–**20** |
| `reklam.odullu.seviyeSonuIkiKatGundeEnFazla` | tamsayı, 0–**5** |
| `ozellikler.<ad>` | yedi anahtarın her biri zorunlu, `true`/`false` |

Kalın sınırlar şartname 2.9 tabanları ve `tasarim/ekonomi/ekonomi.json` varsayılanlarıdır: **uzaktan reklam yalnızca seyrekleşebilir**,
sıklaşamaz. "Yalnızca seviye bitişinden sonra", "ilk oturumda yok", "günlük bulmacada / etkinlikte / seviye ortasında yok",
"şerit yok" kuralları uzaktan değiştirilemez (şemada alanları yoktur). Özellik anahtarı yalnızca ikilikte zaten bulunan özelliği açar/kapar.
Başlangıç değerleri ekonomi.json ile aynıdır (test: `test/birim/guncelleme/uzak.test.ts`).

## `etkinlikler.json`

```json
{
  "sema": 1,
  "festival": { "tekrar": "haftalik", "gun": 5, "saat": 0, "sureSaat": 72 },
  "odulYoluEsikleri": [4, 9, 15, 22, 30, 39, 49, 60, 72, 85],
  "ozel": [
    { "id": "yilbasi-2026", "tur": "festival", "basla": "2026-12-31T00:00:00Z", "bitis": "2027-01-03T00:00:00Z", "tema": "kar" }
  ]
}
```

| Alan | Kural |
|---|---|
| `festival` | `null` (haftalık festival kapalı) ya da nesne |
| `festival.tekrar` | `"haftalik"` |
| `festival.gun` | başlangıç günü, UTC, 0 = Pazar … 5 = Cuma … 6 = Cumartesi |
| `festival.saat` | başlangıç saati, UTC, 0–23 |
| `festival.sureSaat` | 1–168 |
| `odulYoluEsikleri` | isteğe bağlı; 10 artan pozitif tamsayı (≤ 1000). Yoksa ekonomi.json `festival.adimlar[].esik`. Ödüllerin türü uzaktan değişmez, yalnızca eşikler. |
| `ozel[]` | özel festival dönemleri; haftalık festivalden önce gelir |
| `ozel[].id` | küçük harf, rakam, tire; tekil |
| `ozel[].tur` | `"festival"` |
| `ozel[].basla`, `bitis` | ISO 8601 UTC (`Z` ile), `bitis > basla`, en çok 14 gün |
| `ozel[].tema` | küçük harf, rakam, tire (görünüş Ajan 26/27) |

Yardımcı: `aktifFestival(etkinlikler, simdi)` → şu an süren festival (`id`, `basla`, `bitis`, `tema`) ya da `null`.
Haftalık festivalin kimliği `festival-<başlangıç günü>` biçimindedir (ör. `festival-2026-12-04`).

## `gunluk/YYYY-AA.json`

Biçim `tasarim/seviyeler/SEMA.md` ile aynıdır:

```json
{ "sema": 1, "ay": "2026-12", "gunler": { "2026-12-04": { "kolay": Seviye, "orta": Seviye, "zor": Seviye } } }
```

| Alan | Kural |
|---|---|
| `ay` | `YYYY-AA`, dosya adıyla aynı |
| `gunler` anahtarı | o aya ait geçerli bir UTC günü (`YYYY-AA-GG`) |
| `kolay` / `orta` / `zor` | üçü de zorunlu; tahta 6×6 / 8×8 / 10×10 |
| her seviye | `bulmaca/uretec/denetim.ts` `seviyeDenetle` ile yeniden kanıtlanır (şema, tek çözüm, `cozum` eşleşmesi, tahminsiz çözüm, kademe ve teknikler) |

Tek bir seviye geçmezse paketin tamamı reddedilir ve son iyi kopya kullanılır. Ağdan gelen metin saklı son iyi kopyayla
birebir aynıysa yeniden kanıtlanmaz (açılış hızı). `npm run seviye:dogrula` da bu klasörü denetler; yayın ondan geçmeden çıkmaz.
Paketler önbellek listesine girmez (büyüyebilir); servis çalışanı açıldıkça ağ-önce ile önbelleğe alır.

## Değişiklik kaydı
- v1 (2026-12-04): ilk şema (ayar, etkinlikler, günlük paket).
