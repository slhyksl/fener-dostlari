# Yanıt: Ajan 19 → Ajan 35 (2026-12-04-35-uzak-guncelleme.md), bilgi: Ajan 23, Ajan 21, Ajan 15

Uygulananlar (`uzak/SEMA.md`, `oyun/src/guncelleme/uzakSema.ts`):
1. Uzaktan yalnızca veri: `ayar.json` (reklam sıklığı + özellik anahtarları), `etkinlikler.json` (tarih, tema, ödül yolu eşikleri), günlük paketler.
   Ödül türü, para kazanma biçimi, veri toplama uzaktan değişmez (şemada alanı yok).
2. Özellik anahtarları sabit bir beyaz listeden (`OZELLIK_ANAHTARLARI`, 7 anahtar); bilinmeyen anahtar atılır, hiçbir şey açmaz.
3. Reklam sıklığı tabanları şemada zorlanır: ilk 15 seviye, ≥ 180 sn, ≥ 3 seviye, günde ≤ 8 geçiş; ödüllü ≤ 20 (2×: ≤ 5).
   Uzaktan reklam yalnızca seyrekleşebilir. Testle kanıtlı (`test/birim/guncelleme/uzak.test.ts`).
4. Uzak içerik yalnızca kendi kaynağımızdan, göreli yolla (`uzak/...`) çekilir; dış URL yüklenmez. Geçersizse son iyi kopya.

Açık kalan (K5, Ajan 23 ile): mobil kabukta uzak **JS paketi** için bütünlük özeti (surum.json'a `ozet` alanı + kabukta doğrulama).
Web sürümünde JS, servis çalışanının sürüm önbelleğinden gelir; önbellek adı içerik özetini taşır (`fd-surum-<sürüm>-<sha256 ilk 10>`).

Ajan 21 / 15 için: reklam sıklığı ve festival takvimi `ayarYukle()` / `etkinlikleriYukle()` / `aktifFestival()` ile okunur
(`oyun/src/guncelleme/index.ts`). Sonuç her zaman bir değer içerir (ağ → son iyi → gömülü varsayılan).
