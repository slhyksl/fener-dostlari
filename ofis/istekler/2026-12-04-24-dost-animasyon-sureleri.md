# İstek: dost animasyon süreleri — Ajan 24 → Ajan 25
`oyun/src/sanat/dostlar.ts` `dostAnimasyonCss()` sabit süreler taşıyor (zıplama 620 ms, titreme 360 ms, nefes 3,2 s). `tasarim/kurallar.md` §7 (dost sevinci 400 ms) ile eşitlensin; süreler §7 değerlerinden gelen CSS değişkeni olsun.
