# Bekçi (`ofis/bekci.ps1`)

Oturum durduğunda (kullanım sınırı, pencere kapanması, çökme) Claude Code'u `devam` istemiyle kaldığı yerden sürdürür. Sahibi: Ajan 37.

## Kullanım

```powershell
# Önce kuru koşu: hiçbir şey başlatmaz, ne yapacağını yazar
powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1 -KuruKosu
powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1 -WhatIf      # aynı etki

# Gerçek koşu (DEVAM.cmd ile aynı komutu çalıştırır, bitince 15 dk bekleyip yeniden dener)
powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1

# Başsız kip, kendi seçtiğiniz izin kipiyle, 20 dk aralıkla
powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1 -Kip Yazdir -IzinKipi acceptEdits -BeklemeDakika 20
```

| Parametre | Varsayılan | Anlamı |
|---|---|---|
| `-BeklemeDakika` | 15 | Claude süreci bitince yeniden denemeden önce bekleme |
| `-EnFazlaDeneme` | 0 (sınırsız) | Kaç kez başlatılacağı; kuru koşuda 0 → 2 |
| `-Kip` | `Etkilesimli` | `Etkilesimli`: pencerede sohbet açılır. `Yazdir`: `-p` ile başsız çalışır, bitince çıkar |
| `-IzinKipi` | (verilmez) | `--permission-mode` değeri: `default`, `manual`, `acceptEdits`, `plan`, `auto`, `dontAsk` |
| `-Istem` | `devam` | Gönderilecek istem |
| `-KuruKosu` / `-WhatIf` | kapalı | Hiçbir şey başlatmaz, beklemez; günlüğe `[KURU]` diye yazar |

## Ne yapar
1. Proje köküne geçer (`ofis/` klasörünün bir üstü).
2. `ofis/kontrol.json` içindeki `durum` `durduruldu` ise (arayüzün kullandığı `durdu` / `dur` da) hiçbir şey yapmadan çıkar. Beklerken de 30 saniyede bir bakar.
3. Sanal ofis `ofis/.adres` adresinde (yoksa `http://127.0.0.1:4778/`) `/api/durum` ucuna yanıt vermiyorsa `node ofis/sunucu.mjs` sürecini gizli pencerede başlatır (çıktı `ofis/sunucu.log`, hatalar `ofis/sunucu.hata.log`). `.adres` dosyasında yalnızca `http://127.0.0.1:<kapı>/` biçimi kabul edilir.
4. `%USERPROFILE%\.local\bin\claude.exe` (yoksa PATH'teki `claude`) ile Claude Code'u başlatır ve bitmesini bekler.
5. Çıkış kodunu ve süreyi günlüğe yazar, `-BeklemeDakika` bekler, baştan başlar. Durdurmak için Ctrl+C ya da ofisten DUR.

Her adım `ofis/bekci.log` dosyasına yazılır. Kök `.gitignore` içindeki `*.log` kuralı bu dosyayı zaten dışarıda tutar.

## Kullanılan Claude Code seçenekleri (doğrulandı, 2026-12-04)

Kaynak: Claude Code CLI başvuru sayfası — https://code.claude.com/docs/en/cli-reference

| Seçenek | Belgedeki tanım (özet) | Bekçide |
|---|---|---|
| `claude "query"` | İlk istemle etkileşimli oturum başlatır | İstem (`devam`) konumsal argüman olarak verilir |
| `--continue`, `-c` | Geçerli klasördeki en son sohbeti yükler. `claude -p` ya da Agent SDK ile açılmış oturumları ve ilk istemi `/loop` olanları atlar; `claude -p --continue` bunları da kapsar | Her iki kipte |
| `--print`, `-p` | Etkileşimsiz kip: yanıtı yazar ve çıkar. Belgede örnek: `claude -c -p "Check for type errors"` | Yalnızca `-Kip Yazdir` |
| `--permission-mode` | Belirtilen izin kipinde başlar: `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions` ya da `default` için `manual` (v2.1.200+). Ayar dosyalarındaki `defaultMode` değerini ezer | Yalnızca `-IzinKipi` verilirse; `bypassPermissions` kabul edilmez |

İzin kipleri ve `-p` davranışı için kaynak: https://code.claude.com/docs/en/permission-modes
- Oturumun kipi şu sırayla belirlenir: `--permission-mode` seçeneği, sonra ayar dosyasındaki `permissions.defaultMode`, sonra yerleşik varsayılan.
- `claude -p` kip verilmeden başlarsa (v2.1.302+) Manual kipte başlar; onay gerektiren araç çağrıları izin kuralı, kanca ya da `--permission-prompt-tool` yoksa **reddedilir**. Bu yüzden `-Kip Yazdir` kullanılacaksa ya ayar dosyanızda izin kuralları olmalı ya da `-IzinKipi` (ör. `acceptEdits`, `auto`) seçilmelidir. Bekçi bu durumda günlüğe uyarı yazar.

Not: Etkileşimli `--continue`, `-p` ile açılmış oturumları atlar. Bekçiyi `Yazdir` kipinde kullandıktan sonra `DEVAM.cmd` (etkileşimli) son başsız oturumu değil, son etkileşimli oturumu açar.

## Bilerek kullanılmayan seçenekler
`--dangerously-skip-permissions`, `--permission-mode bypassPermissions` ve `--allow-dangerously-skip-permissions` bekçide yoktur; `-IzinKipi bypassPermissions` parametre denetiminde reddedilir. Belgeye göre `bypassPermissions` yalnızca internetsiz kapsayıcı ya da sanal makine gibi yalıtılmış ortamlar içindir ve istem enjeksiyonuna karşı koruma sağlamaz (https://code.claude.com/docs/en/permission-modes). Hangi izin kipiyle çalışılacağını kullanıcı seçer: `-IzinKipi` ile ya da kendi `settings.json` dosyasındaki `permissions.defaultMode` ile.

## Bilinen sınırlar
- Kullanım sınırına takılan etkileşimli oturum süreci kendiliğinden kapanmayabilir; bekçi süreç bitene kadar bekler. Kesintisiz sürdürme için `-Kip Yazdir` daha uygundur (her `devam` turu bitince süreç çıkar).
- Etkileşimli kipte pencereyi bilerek kapatırsanız bekçi bunu kesinti sayar ve bekleme sonunda yeniden açar; bitirmek için bekçi penceresinde Ctrl+C.
- `DEVAM.cmd` kullanıcınındır ve değiştirilmez; bekçi onunla aynı komutu döngü içinde çalıştırır.
