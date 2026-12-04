# Görev: Oynanış durumu (Ajan 14) + dil altyapısı (Ajan 34)

ÖNCE OKU: `CLAUDE.md`, `oyun/MIMARI.md`, `tasarim/seviyeler/SEMA.md`, `FENER_DOSTLARI_MEGA_PROMPT.md` 2.2, 2.3, 4 (Dil); varsa `tasarim/kurallar.md`; `.claude/agents/14-oynanis-muhendisi.md`, `34-yerellestirme-uzmani.md`.

YAZABİLECEĞİN YERLER: `oyun/src/oynanis/`, `oyun/src/dil/`, `test/birim/oynanis/`, `test/birim/dil/`, `ofis/ajanlar/14.json`, `34.json`, `ofis/gunluk.jsonl` (sona ekle). `bulmaca/` başka ajanın (şu an yazılıyor) — DOKUNMA ve İÇE AKTARMA; ihtiyacın olan seviye ayrıştırmayı SEMA'ya göre kendi küçük `oyun/src/oynanis/seviye.ts` içinde yap (yalnızca tahta boyutu, hücre karakterleri ve `cozum` dizesi). Paket yok, git yok.

## Ajan 14 — `oyun/src/oynanis/`
Saf durum makinesi; DOM yok, çizim yok. Olay yayımlar (abone ol/çık), arayüz ve tahta bunu dinleyecek.
- `Oturum` (ya da fonksiyonel eşdeğeri): `yeniOturum(seviye, { usta: boolean })`.
- Hamleler: `dokun(hucre)` — parça konabilen boş hücrede: o dünyada izinli parça türleri arasında döngü (temel: boş→fener→boş; mum dünyası: boş→fener→mum→boş; renkli: boş→A→B→boş). Not kipi açıkken ya da `uzunBas(hucre)`: yaprak notu koy/kaldır (notlu hücreye dokunmak notu kaldırır, ceza yok).
- Normal kip: konan parça `cozum` ile karşılaştırılır. Yanlışsa (yeri ya da türü yanlış) parça geri seker → olay `yanlis` (hücre), kalp −1; kalp 0 olunca olay `kalpBitti` (seviye baştan başlatılabilir ya da `kalpEkle()` ile kaldığı yerden sürer — ödüllü reklam/ışık tanesi akışı sonra bağlanacak). Doğru parçayı kaldırmak serbest.
- Usta kipi: anında denetim ve kalp yok; `denetle()` tahtayı kontrol eder ve hatalı hücreleri döndürür (çözüm tek olduğu için `cozum` ile karşılaştırma yeterli; ayrıca kuraldan bağımsız "birbirini gören iki fener" denetimi için ışık bilgisine ihtiyaç var — bunun için durumun dışarıdan verilen bir `gorunurluk` fonksiyonunu kabul etmesine izin ver; yoksa yalnızca çözüm karşılaştırması).
- Bitiş: bütün çözüm parçaları yerindeyse olay `cozuldu` + yıldız: 1 bitirme, +1 ipucu yoksa, +1 kalp kaybı yoksa. `ipucuKullanildi()` çağrısı yıldızı etkiler.
- Geri al / ileri al: sınırsız; parça koyma/kaldırma ve notlar geri alınır. Yanlış hamle (geri seken) geçmişe girmez; kaybedilen kalp geri alınmaz.
- Süre: oyun süresi ölçümü (duraklat/sürdür), günlük bulmaca için `cezaSaniye` seçeneği (kalp yok, her yanlış +10 sn) — `yeniOturum(seviye, { kip: 'yolculuk'|'gunluk'|'usta' })` gibi.
- Durumu dışa/içe aktar (`anlikGoruntu()` / `geriYukle()`) — kayıt ve sayfa yenileme için JSON uyumlu.
- Testler: her kural için Vitest testleri (`test/birim/oynanis/`), elle yazılmış 5×5 seviye ile.

## Ajan 34 — `oyun/src/dil/`
- `tr.json`, `en.json` (oyuncu metinleri: oyun ekranı düğmeleri, kalp, ipucu, geri al, ileri al, not kipi, seviye tamam, yıldız, yeniden dene, devam, ayarlar başlıkları, bağlantı yok vb. — K1 ekranı için gerekenler; anahtarlar noktalı ad alanı: `oyun.geriAl`).
- `dil.ts`: `t(anahtar, degiskenler?)`, `dilSec(kod)`, `aktifDil()`, tarayıcı dilinden varsayılan (tr değilse en), eksik anahtarda en'e düş, o da yoksa anahtarın kendisi; basit `{ad}` yer tutucu ve çoğul (`Intl.PluralRules`).
- `en.json` başında `"_not": "makine çevirisi, gözden geçirilmeli"` değil — en kaynak dil sayılır; ileride eklenecek diller için bu işaret kuralını `oyun/src/dil/BENIOKU.md` dosyasına yaz.
- Test: eksik anahtar denetimi (tr ve en aynı anahtar kümesi), yer tutucu, düşme davranışı.

DOĞRULAMA: `npx tsc --noEmit -p tsconfig.json`, `npm test`.
RAPOR: her ajan için Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + dışa açık API imzaları.
