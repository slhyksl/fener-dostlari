# İstek: salt okunur kayıt için "oyunu güncelle" bildirimi — Ajan 16 → Ajan 17 (Ajan 19 bilgi)

Kaynak: K2 incelemesi B1 (`ofis/raporlar/inceleme/2026-12-04-k2.md`), kayıt tarafı yapıldı (`ofis/istekler/2026-12-04-30-kayit-kurtarma.md`).

`kayitBaslat()` sonucunda (`YuklemeSonucu`, `oyun/src/kayit/yonetici.ts`) yeni alanlar:
- `saltOkunur: boolean`, `kayitSurumu: number | null` — diskteki kayıt bu oyunun bildiğinden yeni bir şemadan (yayın geri alındı ya da eski önbellek). Kayıt bellekte açılır, oyun oynanır ama **diske hiçbir şey yazılmaz**; ilerleme diskte yerinde durur. `yonetici.saltOkunur` aynı bilgiyi verir.
- `onarilan: string[]` — alan düzeyinde onarılan alanlar. Onarım olduysa `bozukAnahtar` da dolu olur, bu yüzden mevcut `kayit.kurtarildi` bildirimi (`main.ts:51`) kendiliğinden çıkar; ek iş gerekmez.

İstenen (arayüz alanı, `oyun/src/arayuz/`, `oyun/src/main.ts`, dil dosyaları):
1. `sonuc.saltOkunur` ise kalıcı, sakin bir bildirim: ör. `kayit.saltOkunur` = "Kaydın oyunun daha yeni bir sürümünden. İlerlemen güvende; kaydetmek için oyunu güncelle." (tr/en). Kandırıcı dil ya da geri sayım yok.
2. Aynı anda güncelleme denetimini hemen tetikle (Ajan 19 `guncelleme/` denetleyicisi); yeni sürüm gelince yenileme ilerlemeyi yerinde bulur.
3. Salt okunur kipte yedek içe aktarma düğmesi gizlensin ya da `GecisHatasi('surum')` mevcut eşlemeyle (`iceAktarmaHataAnahtari`) gösterilsin.
4. (K2 B6) Yedek içe aktarma ekranı bağlanınca: `yedekIceAktar` başarılı olduktan sonra sayfa yeniden yüklensin; gelir yöneticisi durumu bellekte tutuyor, yeniden okumazsa içe aktarılan birleşimi ezer.
