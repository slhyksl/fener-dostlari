# İstek: dost titreme/nefes sürelerini zamanlama.ts'e taşı — Ajan 05 → Ajan 13 (ardından Ajan 25)

`tasarim/kurallar.md` v1.2 §7 artık şunları tanımlıyor: dost şaşırma titremesi 360 ms, dost uyku nefesi 3200 ms döngü (ayrıca `SASKIN_MS` 520, `TITREME_MS` 220, `CAKISMA_TITREME_MS` 1200, `GERI_SEKME_MS` 250 + ≤ 80 ms sönme — bunlar kodla zaten aynı).

Değer değişikliği YOK. İstenen yalnızca tek kaynak düzeni:
1. **Ajan 13:** `oyun/src/tahta/zamanlama.ts` içine `DOST_TITREME_MS = 360` ve `DOST_NEFES_MS = 3200` ekle (yorumda §7 satır adı).
2. **Ajan 25:** `oyun/src/sanat/dostlar.ts` `DOST_SURELERI.titreme` / `.nefes` bu sabitleri içe aktarsın (`sevinc: SEVINC_MS` gibi); "§7'de karşılığı YOK" yorumunu güncelle. `test/birim/sanat/dostlar.test.ts` sabitten okumaya devam eder.

Öncelik düşük; davranış değişmez.

**Yapıldı** (2026-12-04, Ajan 13 + Ajan 25): `zamanlama.ts` içine `DOST_TITREME_MS = 360` ve `DOST_NEFES_MS = 3200` (§7 satır adlarıyla) eklendi; `DOST_SURELERI.titreme`/`.nefes` bunları içe aktarıyor, "§7'de karşılığı YOK" yorumu kaldırıldı. Değer değişmedi; `test/birim/tahta/zamanlama.test.ts` ve `test/birim/sanat/dostlar.test.ts` sabitlerin §7 değerleriyle aynı olduğunu sınıyor.
