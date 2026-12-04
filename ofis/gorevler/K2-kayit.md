# Görev: Kayıt sistemi (Ajan 16)

ÖNCE OKU: `CLAUDE.md`, `oyun/MIMARI.md`, `FENER_DOSTLARI_MEGA_PROMPT.md` 4 (Kayıt), 4.1 (hiçbir güncelleme ilerlemeyi silmez); `tasarim/GDD.md`, `tasarim/ekonomi/ekonomi.json` (hangi veriler kalıcı), `oyun/src/oynanis/oturum.ts` (`AnlikGoruntu`, `ANLIK_SURUM`), varsa `oyun/src/arayuz/BENIOKU.md` (geçici localStorage biçimi); `.claude/agents/16-kayit-muhendisi.md`.

YAZABİLECEĞİN YERLER: `oyun/src/kayit/`, `test/birim/kayit/`, `ofis/ajanlar/16.json`, `ofis/gunluk.jsonl` (sona ekle). Paket kurma (IndexedDB'yi doğrudan kullan; testte bellek içi depo sürücüsü yaz — `fake-indexeddb` gibi paket YOK). Git yok.

YAP:
1. Depo soyutlaması: `KayitDeposu` arayüzü; `IndexedDbDeposu` (tarayıcı) ve `BellekDeposu` (test/yedek); IndexedDB açılamazsa (gizli pencere vb.) `localStorage`'a, o da yoksa belleğe sessizce düş.
2. Sürümlü şema: `KayitV1` — oyuncu (rastgele kimlik `crypto.randomUUID`, takma ad boş), ayarlar (dil, ses, müzik, titreşim, hareket azaltma, sol el, yazı boyutu, usta kipi), ilerleme (seviye id → en iyi yıldız, çözüldü mü, deneme sayısı), süren oturum (seviye id + `AnlikGoruntu`), ekonomi (ışık tanesi, ipucu sayısı, seri dondurucu), seriler (Kusursuz Seri kademe/sayaç, giriş serisi + son gün UTC), albüm (açılan dost id'leri, seçili dost), günlük bulmaca kayıtları (tarih → zorluk → süre/hata), başarımlar, görevler, `sonSurumGoruldu` (Yenilikler penceresi için). Alanların varsayılanları `ekonomi.json`'dan değil sabitlerden; bilinmeyen alanlar korunur.
3. Geçiş zinciri: `gecisler[n]: (kayitVn) => kayitVn+1`; `kayitYukle()` eski sürümü en yeniye taşır. Arayüzün şimdiki geçici `localStorage` ilerlemesini (BENIOKU.md'deki anahtar) V1'e taşıyan "V0" geçişi yaz ve testle.
4. Bozuk kayıt kurtarma: JSON bozuksa ya da doğrulama başarısızsa son iyi yedeğe (her başarılı yazımda döner yedek: son 3) dön; hiçbiri yoksa yeni kayıt ama bozuk veriyi `bozukKayit-<zaman>` olarak sakla (silme).
5. Yazım: değişiklikleri birleştirip en fazla saniyede bir yaz (debounce), sayfa gizlenince (`visibilitychange`/`pagehide`) hemen yaz.
6. Dışa/içe aktarma: `yedekDisaAktar(): string` (base64 JSON, sürüm alanlı), `yedekIceAktar(metin)` (doğrula, geçir).
7. Testler: geçiş zinciri (V0→V1), bozuk kayıt kurtarma, yedek döngüsü, dışa/içe aktarma gidiş-dönüş, bilinmeyen alanların korunması, "hiçbir geçiş ilerlemeyi silmez" testi (rastgele dolu V0 kaydı geçince bütün yıldızlar korunur).
DOĞRULAMA: `npx tsc --noEmit -p tsconfig.json`, `npm test`.
RAPOR: Durum / Yaptığım (≤3 cümle) / Değişen dosyalar / Doğrulama / Doğrulayamadığım / Başkasına iş / Öğrendiğim + dışa açık API.
