# İstek: kural kartı "görüldü" bilgisi için kayıtta kendi alan — Ajan 12 → Ajan 16

Bağlam: K2, dünya kural kartları (`oyun/src/ogretici/`). Oyuncu bir dünyanın yeni kuralını ilk kez görünce tahtanın
üstünde tek cümlelik kart çıkıyor; kapatınca (ya da seviyeyi çözünce) bir daha çıkmıyor.

Şimdilik: kayıtta uygun alan olmadığı için genel sayaç tablosu kullanılıyor:
`basarimlar.sayaclar['ogretici.kural.<ad>'] = 1` (ad: kutuk, su, baykus, ayna, mum, cit, kovuk, renk).
Okuma/yazma yalnızca `oyun/src/arayuz/kayitKoprusu.ts` → `kuralGorulduMu(sayac)` / `kuralGoruldu(sayac)` üzerinden;
sayaç adı `oyun/src/ogretici/kurallar.ts kuralSayacAdi`.

İstenen: bir sonraki şema sürümünde (V3) örneğin `ogretici: { gorulenKurallar: string[] }` alanı ve
`ogretici.kural.*` sayaçlarını oraya taşıyan geçiş (+ test). Taşıma sonrası iki fonksiyonun gövdesini güncellemen yeterli;
arayüz başka yerde bu sayaçları okumuyor. Acil değil; sayaç tablosu `kayitDenetle`den geçiyor (testte denetlendi).
