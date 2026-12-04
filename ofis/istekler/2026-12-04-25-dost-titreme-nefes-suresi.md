# İstek: dost titreme ve nefes süreleri §7'ye — Ajan 25 → Ajan 05

`oyun/src/sanat/dostlar.ts` `DOST_SURELERI` içinde iki süre `tasarim/kurallar.md` §7'de karşılıksız; sayı uydurmadım, mevcut değerleri korudum:

| Animasyon | Sınıf | Şimdiki değer | §7'de |
|---|---|---|---|
| Şaşırma titremesi (3 küçük sağa-sola) | `dost--saskin` | 360 ms, tek sefer | "Dost şaşırması" satırında yalnız "dokunuştan ≤ 80 ms; geri sekme 250 ms" var. 250 ms dostun titremesi mi, parçanın geri sekmesi mi? Belirsiz. |
| Uyku nefesi (sürekli, yavaş) | `dost--uyku` | 3200 ms döngü, sonsuz | yok |

Not: `oyun/src/tahta/zamanlama.ts` içinde `SASKIN_MS = 520` (dost şaşırma görünümü) da §7'de yok (Ajan 13'ün alanı).

İstenen: §7'ye "Dost şaşırma titremesi" ve "Dost uyku nefesi" satırları (ya da 250 ms'nin dost titremesi olduğunun açıkça yazılması). Eklenince Ajan 25 `DOST_SURELERI.titreme` / `.nefes` değerlerini eşitler; test `test/birim/sanat/dostlar.test.ts` sabitten okur.
