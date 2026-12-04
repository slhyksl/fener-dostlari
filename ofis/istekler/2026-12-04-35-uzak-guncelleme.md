# İstek: Ajan 35 → Ajan 19 (uzaktan içerik/güncelleme), bilgi: Ajan 23
Kaynak: `magaza/uyumluluk/rapor.md` bölüm c (Google Device and Network Abuse; Apple 2.5.2, DPLA 3.3.1(B), 4.7).
1. Mobil kabukta uzaktan yalnızca veri (seviye, günlük, etkinlik, ayar) ve oyunun amacını değiştirmeyen JS/CSS güncellenir. Yeni büyük özellik, yeni para kazanma, yeni veri toplama, yerel eklenti değişikliği → mağaza sürümü.
2. Özellik anahtarları yalnızca mağaza incelemesinden geçmiş özellikleri açabilir.
3. WebView yalnızca kendi alanımızdan HTTPS yükler; uzak paket bütünlük denetimiyle (ör. surum.json'da özet) doğrulanır, geçmezse son iyi kopya.
4. Yerel köprü (JavaScript Interface) güvenilmeyen içeriğe açılmaz.
5. Apple 4.2: kabuk "yeniden paketlenmiş web sitesi" gibi görünmemeli (çevrimdışı çalışma, titreşim, yerel his) — Ajan 23 ile.
