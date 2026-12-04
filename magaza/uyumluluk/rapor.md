# Uyumluluk Raporu — Mağaza Kuralları (ilk tur)

Hazırlayan: Ajan 35 · Erişim tarihi (bütün bağlantılar): 2026-12-04

> Resmi kaynaklardan derlenmiştir; hukuki görüş değildir. Google sayfalarında "son güncelleme" tarihi görünmüyor (yalnızca "©2026 Google"); Apple yönergeler sayfasında da tarih görünmedi. Bu yüzden her sürümden önce bağlantılar yeniden okunur (bkz. `denetim-listesi.md`). Alıntılar sayfaların İngilizce asıllarından çevrilmiştir.

Kaynak kısaltmaları:
- **[GP-AUD]** Google Play — Apps primarily designed for children / Target audience: https://support.google.com/googleplay/android-developer/answer/9867159?hl=en
- **[GP-FAM]** Google Play — Families policy: https://support.google.com/googleplay/android-developer/answer/9893335?hl=en
- **[GP-SDK]** Google Play — Families Self-Certified Ads SDK Policy: https://support.google.com/googleplay/android-developer/answer/12918983
- **[GP-DNA]** Google Play — Device and Network Abuse: https://support.google.com/googleplay/android-developer/answer/9888379?hl=en
- **[GP-ADS]** Google Play — Ads policy: https://support.google.com/googleplay/android-developer/answer/9857753?hl=en
- **[GP-PAY]** Google Play — Payments policy: https://support.google.com/googleplay/android-developer/answer/9858738?hl=en
- **[GP-DS]** Google Play — Data safety: https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
- **[GP-RAT]** Google Play — Content ratings: https://support.google.com/googleplay/android-developer/answer/9898843?hl=en
- **[GP-FEE]** Google Play Console kayıt: https://support.google.com/googleplay/android-developer/answer/6112435?hl=en
- **[AP-GL]** Apple App Store Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- **[AP-DPLA]** Apple Developer Program License Agreement: https://developer.apple.com/support/terms/apple-developer-program-license-agreement/
- **[AP-AGE]** App Store Connect — Age ratings: https://developer.apple.com/help/app-store-connect/reference/age-ratings
- **[AP-AGE-N]** Apple haberleri — Age rating updates: https://developer.apple.com/news/?id=ks775ehf , https://developer.apple.com/support/upcoming-requirements/requirement-20260131a , https://developer.apple.com/news/?id=yxkh08us
- **[AP-KIDS]** Apple — Kids apps: https://developer.apple.com/kids/
- **[AP-PRIV]** Apple — App privacy details: https://developer.apple.com/app-store/app-privacy-details/
- **[AP-PROG]** Apple Developer Program: https://developer.apple.com/programs/
- **[COPPA]** ABD 16 CFR §312.2 (Cornell LII kopyası): https://www.law.cornell.edu/cfr/text/16/312.2
- **[ESRB]** ESRB — In-Game Purchases (Includes Random Items): https://www.esrb.org/news/in-game-purchases-includes-random-items/

---

## a) Sevimli hayvan teması "çocuklara hitap eder" mi?

**Google Play**
- Hedef kitle Play Console'daki "Target audience and content" bölümünde yaş grupları seçilerek beyan edilir [GP-FAM, GP-SDK]. Google kendi incelemesini yapma hakkını saklı tutar: "Google Play reserves the right to conduct its own review of the app information that you provide" [GP-FAM].
- Hedef kitle çocukları içermese bile mağaza kaydı çocuğa yönelik görünürse uygulama **reddedilebilir**. Örnek olarak açıkça "grafik varlıklarda çocuksu animasyon ya da genç karakterler" (youthful animation or young characters in the graphic assets) sayılıyor. Çözüm seçenekleri: çocuğa hitap eden pazarlama öğelerini kaldırmak ya da hedef kitleye 13 yaş altını ekleyip Families politikasına uymak [GP-AUD].
- "Imagery and terminology … that could be considered targeting children" kullanımı Google'ın kitle değerlendirmesini etkileyebilir; yalnızca gerçekten her yaşa göre tasarlandıysa çocuk + yetişkin grupları seçilmeli [GP-FAM].
- Kitle çocukları da içerirse (karma kitle): çocuklara gösterilen reklamlar yalnızca Families Self-Certified Ads SDK sürümlerinden gelmeli, ilgi alanına dayalı reklam olmamalı, nötr yaş ekranı gerekir [GP-SDK, GP-FAM]. Families reklam kuralları ayrıca: açılışta geçiş reklamı yok, 5 saniyeden sonra kapatılamayan ödüllü olmayan reklam yok, içerikten ayırt edilemeyen reklam yok, kaçan kapatma düğmesi yok [GP-FAM].
- Not: Families Self-Certified Ads SDK programı resmi sayfaya göre başvurulara yeniden açık: "The application form for the Google Play Families Self-Certified Ads SDK Program has re-opened." (kapanış tarihi verilmemiş) [GP-SDK]. Bizi yalnızca karma kitle seçersek ilgilendirir.

**Apple**
- Kids Category isteğe bağlıdır ("Made for Kids" seçilir, yaş bandı 5 ve altı / 6–8 / 9–11). Seçilirse: dış bağlantı ve satın alma yalnızca ebeveyn kapısı arkasında; üçüncü taraf analitik ve üçüncü taraf reklam olmamalı; kategori bırakılsa bile sonraki güncellemelerde kurallara uymaya devam etmek gerekebilir [AP-GL 1.3, AP-KIDS].
- 5.1.4(a): "Apps intended primarily for kids should not include third-party analytics or third-party advertising." 5.1.4(b): Kids Category'deki ya da küçüklerden kişisel veri (… "persistent identifiers used in combination with any of the above") toplayan uygulamalar gizlilik politikası içermeli ve çocuk gizliliği yasalarına uymalı [AP-GL].
- 2.3.8: Mağaza görselleri, puan ne olursa olsun 4+ uygun olmalı; "For Kids" / "For Children" ifadeleri Kids Category'ye ayrılmıştır [AP-GL].
- Apple'da Google'daki gibi "hitap etme" incelemesi tanımlı bir süreç olarak bulunamadı; **doğrulanamadı**.

**Yasa (ABD COPPA, bilgi için)**: FTC bir hizmetin çocuğa yönelik olup olmadığına bakarken "konu, görsel içerik, **animasyonlu karakter kullanımı** ya da çocuğa yönelik etkinlikler, müzik, … reklamın çocuğa yönelik olup olmadığı" ve gerçek kitle kanıtına bakar [COPPA §312.2]. "Kişisel bilgi" tanımı zaman içinde kullanıcıyı tanıyan **kalıcı tanımlayıcıyı** da içerir [COPPA §312.2]. Bu yüzden oyun çocuğa yönelik sayılırsa rastgele oyuncu kimliği bile kapsam içine girebilir.

**Tasarıma etkisi:**
- Hedef kitle **yalnızca 13+** (Google: 13–15, 16–17, 18+) beyan edilir; Apple'da "Made for Kids" seçilmez. Bu, 2.10 ile uyumlu ve reklam SDK seçimini serbest bırakır.
- Risk mağaza kaydındadır: ikon, ekran görüntüleri ve tanıtım videosu bulmacayı ve mantığı öne çıkarmalı; dostlar "sevimli ama bebeksi değil" kalmalı (şartname 2. bölüm). Görsellerde çocuk figürü, oyuncak/anaokulu imgesi, "kids/children/çocuk" kelimeleri yok.
- Oyun içinde reklam yine de Families kurallarına yakın tutulur (yanıltıcı yok, açılışta yok, kapatma düğmesi açık); bizim 2.9 kurallarımız zaten bunu sağlıyor. Kişiselleştirilmiş reklam varsayılan kapalı önerilir (Ajan 21 kararı).
- Google bir gün "çocuklara hitap ediyor" derse yedek plan: görselleri değiştirmek (öncelikli) ya da karma kitle + nötr yaş ekranı + yalnızca sertifikalı SDK. İkincisi 2.8 "ilk 60 saniyede pencere yok" ilkesiyle çatışır; bu yüzden görsel yolu tercih edilir.

## b) Yaş derecelendirmesi

**Google Play (IARC)**: "All apps must have a content rating from the IARC to be on Google Play." Her yeni uygulama için anket zorunlu; derecelendirmesiz uygulamalar kaldırılır; yanıtları etkileyen değişiklikte anket yeniden doldurulur; reklamlar uygulamadan belirgin şekilde daha olgun olamaz [GP-RAT]. Bölgesel kurulların (ESRB, PEGI, USK…) adları bu sayfada sayılmıyor. IARC "In-Game Purchases" ve rastgele öğe içeren satın almalar için "In-Game Purchases (Includes Random Items)" bildirimlerini kullanır [ESRB].

**Apple**: Güncel değerler 4+, 9+, 13+, 16+, 18+ (12+ ve 17+ kaldırıldı). Yeni anket sorularının 31 Ocak 2026'ya kadar yanıtlanması gerekiyordu; yanıtlamayan güncelleme gönderemez [AP-AGE-N]. 16 Kasım 2026'dan itibaren yeni içerik tanımlayıcıları (ilki: gerçek konum paylaşımı) eklendi [AP-AGE-N]. Puan, anket yanıtlarından hesaplanır; geliştirici daha yüksek puan seçebilir [AP-AGE]. Bizi ilgilendiren eşlemeler [AP-AGE]:
- **Contests** ("kullanıcıların sıralama, ödül ya da kişisel hedef için yarıştığı etkinlikler"): seyrek → 4+, **sık → 13+**.
- Advertising, Messaging/chat, User-generated content: 4+ yetenekler arasında listeleniyor.
- Loot boxes → 9+; simulated gambling seyrek → 13+, sık → 18+; unrestricted web access → 16+.

**Ne beklemeliyiz / tasarıma etkisi:**
- Günlük sıralama ve haftalık lig "sık yarışma" sayılırsa Apple puanı **13+** çıkar. Bu, hedef kitleyle (13+) zaten örtüşüyor; dürüstçe "sık" işaretlenmeli (2.3.6: yanlış puan düzenleyici incelemesine yol açabilir).
- Google IARC'de büyük olasılıkla düşük bir puan (ör. PEGI 3 / ESRB E) çıkar; ek bildirim olarak "In-Game Purchases" beklenir. Kesin sonuç **doğrulanamadı** (anket doldurulunca çıkar).
- Şiddet yok, kumar yok, rastgele ücretli kutu yok, sohbet yok, serbest web gezintisi yok → bu sorular "hayır". Takma ad serbest metin olduğu için Apple anketindeki kullanıcı içeriği sorusu Ajan 35 tarafından gönderim anında yeniden değerlendirilecek.
- Oyun içinde dış bağlantı (web sitesi, paylaşım) uygulama içi tarayıcıda serbest gezinmeye izin vermemeli; yoksa "unrestricted web access" → 16+.

## c) Uzaktan içerik ve kabuk içinde güncelleme (Capacitor)

**Apple**
- 2.5.2: Uygulamalar "may not … download, install, or execute code which introduces or changes features or functionality of the app" [AP-GL].
- DPLA 3.3.1(B): "Interpreted code may be downloaded to an Application but only so long as such code: (a) does not change the primary purpose of the Application by providing features or functionality that are inconsistent with the intended and advertised purpose of the Application (b) does not bypass signing, sandbox, or other security features of the OS; and (c) … does not create a store or storefront for other Applications." [AP-DPLA]
- 4.7: HTML5/JavaScript mini oyunlar gibi ikilik dosyaya gömülü olmayan yazılımlar sunulabilir; geliştirici bunların yönergelere ve 5.1 gizlilik kurallarına uymasından sorumludur [AP-GL 4.7, 4.7.1]. (Not: istemde geçen "3.3.1(b)" Review Guidelines'ta değil, DPLA'dadır.)
- 4.2: Uygulama "yeniden paketlenmiş bir web sitesinin" ötesinde, uygulama gibi olmalı [AP-GL].
- 2.5.2 ile DPLA 3.3.1(B) arasındaki gerilim (JS indirmeye izin var ama "özellik ekleyen/değiştiren" koda yok) resmi metinde tam çözülmüyor; sınır **inceleyicinin yorumuna** kalıyor.

**Google Play**
- "An app … may not modify, replace, or update itself using any method other than Google Play's update mechanism." ve "may not download executable code (such as dex, JAR, .so files) from a source other than Google Play." [GP-DNA]
- İstisna: "does not apply to code that runs in a virtual machine or an interpreter where either provides indirect access to Android APIs (such as JavaScript in a webview or browser)." Çalışma zamanında yüklenen JavaScript "must not allow potential violations of Google Play policies." [GP-DNA]
- İhlal örneği: "a webview with added JavaScript Interface that loads untrusted web content" ve güvenilmeyen kaynaktan alınmış doğrulanmamış URL'leri yüklemek [GP-DNA].

**Tasarıma etkisi (hangi sınırda serbest):**

| Uzaktan gelen | Google Play | Apple | Karar |
|---|---|---|---|
| Seviye verisi, günlük bulmaca JSON'u | Veri, kod değil → serbest | Veri → serbest | **Serbest** |
| Etkinlik takvimi, `ayar.json` (reklam sıklığı, denge, özellik anahtarları) | Serbest | Serbest; ama özellik anahtarı mağaza incelemesinde görülmemiş bir özelliği açmamalı | **Serbest**, şartla: anahtar yalnızca ikilikte zaten bulunan ve incelemeden geçmiş özellikleri açar/kapar |
| Oyun içi JS/CSS güncellemesi (hata düzeltme, denge, görsel cila, yeni seviye paketi ekranı) | WebView'de JS istisnası kapsamında; politika ihlali yaratmamalı | DPLA 3.3.1(B) içinde: ana amaç değişmez, güvenlik atlanmaz, mağaza yaratılmaz | **İzinli, dar yorumla**: oyunun tanıtılan amacı (mantık bulmacası) değişmez |
| Yeni büyük özellik/mod, yeni para kazanma biçimi, yeni veri toplama, yeni izin isteyen davranış | Gri bölge | 2.5.2 ihlali riski yüksek | **Mağaza güncellemesiyle** gönderilir |
| Yerel köprü (Capacitor eklentisi) değişikliği | Yerel kod → yalnızca Play güncellemesi | Yerel kod → yalnızca App Store güncellemesi | **Mağaza güncellemesi** |
| Uygulama içi dükkân içeriği (yeni IAP ürünü) | Ürün Play Console'da tanımlı olmalı | Ürün App Store Connect'te tanımlı ve incelenmiş olmalı | Ürün tanımı mağazada; uzaktan yalnızca görünürlük |

Ek teknik şartlar (Ajan 19 ve 23 için):
- Uzak içerik yalnızca **bizim** alanımızdan (GitHub Pages) HTTPS ile yüklenir; WebView rastgele URL yüklemez. Yerel köprü (JavaScript Interface) yalnızca paketteki ya da imzalı/doğrulanmış içeriğe açık olur.
- Uzak JS paketi bütünlük denetimiyle (ör. sürüm bildiriminde özet değeri) doğrulanır; doğrulanmazsa son iyi kopya kullanılır.
- Her uzak içerik sürümü de 2.10 ve bu rapordaki kurallara göre denetlenir (Apple 4.7: indirilen içerikten geliştirici sorumludur).
- Uzaktan değiştirilen reklam sıklığı, 2.9 tabanlarının (ilk 15 seviye, 3 dk / 3 seviye) altına inemez; şema bunu zorlamalı.

## d) Reklam ve satın alma

**Google Play reklam politikası** [GP-ADS]:
- Beklenmedik tam ekran geçiş reklamı yasak; "Ads that appear during game play at the beginning of a level" yasak; açılış ekranından önce tam ekran video geçiş reklamı yasak.
- 15 saniye sonra kapatılamayan tam ekran geçiş reklamı yasak (isteğe bağlı/akışı bölmeyenler hariç).
- Ödüllü reklamlar: "This policy does not apply to rewarded ads which are explicitly opted-in by users."
- Art arda geçiş reklamı ve kullanıcı eyleminden hemen sonra peş peşe reklam yasak; sahte kapatma düğmesi yasak; ana sayfa/çıkış tuşuyla tetiklenen reklam yasak.

**Apple** [AP-GL]:
- 2.5.18: Reklam uygulama puanına uygun olmalı; geçiş reklamları reklam olduğunu açıkça göstermeli, kandırmamalı, "easily accessible and visible close/skip buttons" içermeli; **"Apps that contain ads must also include the ability for users to report any inappropriate or age-inappropriate ads."**
- 3.2.2(iii): reklam gösterimini yapay olarak artırmak ya da esas olarak reklam için tasarlanmak yasak. 3.2.2(x): reklam izlemeyi teşvik etmek serbest.
- 3.1.1: kilit açan dijital içerik/oyun içi para için IAP zorunlu; satın alınan oyun içi para **süresi dolmaz**; geri yüklenebilir alımlar için geri yükleme mekanizması olmalı; rastgele öğe veren mekanizmalar oranları satın almadan önce açıklamalı.

**Google Play ödeme** [GP-PAY]: dijital ürünlerde Google Play Billing zorunlu (sanal para, ek can, reklamsız sürüm örnek olarak sayılıyor); rastgele öğelerde oranlar "in advance of, and in close and timely proximity to, that purchase" açıklanmalı; fiyat ve koşullar açıkça bildirilmeli.

**Teyit — ganimet kutusu**: Şartname 2.10 rastgele içerikli ücretli kutuyu yasaklıyor; bu yüzden oran açıklama kuralı bizde **uygulanmaz**. Dikkat: ücretsiz "günlük hediye" ödüllü reklamla açılıyorsa ve içeriği rastgeleyse bu ücretli kutu sayılmaz ama kumar çağrışımı yaratmaması için içerik sabit/önceden gösterilmeli (2.10 ruhu; Apple anketinde loot box 9+ ve IARC "Includes Random Items" etiketi riski).

**Tasarıma etkisi:**
- 2.9 kuralları mağaza kurallarından daha sıkı; uyumlu. "Seviye başında" geçiş reklamı Google'da açıkça yasak → yalnızca seviye **bitiş ekranından sonra** kuralı korunmalı; bir sonraki seviyenin başlangıcıyla birleşmemeli.
- Her reklam görünümünde "Bu reklamı bildir" yolu gerekir (Apple 2.5.18) — reklam SDK'sının kendi bildirme düğmesi yetiyorsa belgelenmeli, yetmiyorsa oyunda ayar ekranına eklenmeli.
- Işık tanesi (oyun içi para) satın alınabiliyorsa süresi dolmaz; "Reklamsız" ve kozmetikler için **Satın almaları geri yükle** düğmesi zorunlu.
- Satın alma ekranında içerik ve fiyat açıkça; ödüllü reklam isteğe bağlı ve ödülü önceden belli.

## e) Gizlilik: Data safety ve App Privacy

**Google Play** [GP-DS]:
- Her yayımlanan uygulama formu doldurur: "Even developers with apps that do not collect any user data must complete this form."
- "Collect" = veriyi cihazdan dışarı göndermek. Yalnızca cihazda işlenen veri toplanmış sayılmaz.
- Takma adlı (pseudonymous) toplama da ilgili veri türü altında beyan edilir.
- İlgili türler: **Name** ("… or nickname"), **User IDs**, **Device or other IDs** ("Identifiers that relate to an individual device, browser or app").
- SDK'ların gönderdiği veri de beyana dahildir (reklam SDK'sı reklam kimliği gönderirse beyan edilir).
- Gizlilik politikası, veri toplamasa bile formu tamamlamak için gereklidir.

**Apple** [AP-PRIV]:
- "Collect" = gerçek zamanlı isteğe hizmetten daha uzun süre erişilebilecek şekilde cihaz dışına göndermek.
- İlgili türler: **Name**, **User ID** ("screen name, handle, … assigned user ID"), **Gameplay Content** ("multiplayer matching or gameplay logic"), **Product Interaction**, **Device ID**.
- İsteğe bağlı beyan ölçütlerinin **hepsi** sağlanmalı (izleme yok, reklam yok, seyrek ve isteğe bağlı, kullanıcı her seferinde açıkça sağlar); sıralama sürekli bir özellik olduğu için bu istisna bize uymaz.
- Üçüncü taraf SDK'ların uygulamaları da beyana dahildir. Gizlilik politikası URL'si zorunlu.
- 5.1.1(i): gizlilik politikası bağlantısı hem App Store Connect'te hem **uygulama içinde kolay erişilir** yerde olmalı; hangi verinin toplandığını, saklama/silme politikasını ve silme isteğinin nasıl yapılacağını anlatmalı [AP-GL].
- 5.1.1(v): hesap oluşturma varsa uygulama içinde hesap silme sunulmalı [AP-GL].

**Bizim için beklenen beyan (sıralama açıldığında; K5 öncesi çevrimiçi yoksa "veri toplanmıyor"):**

| Veri | Google Data safety | Apple App Privacy | Amaç | Not |
|---|---|---|---|---|
| Rastgele oyuncu kimliği | Device or other IDs (ya da User IDs) — toplanır | User ID — toplanır, kullanıcıya bağlı | App functionality | İzleme yok |
| Takma ad | Name ("nickname") — toplanır | Name ya da User ID ("screen name") | App functionality | Herkese görünür; süzgeçten geçer |
| Süre, hata, yıldız, lig puanı | App activity / oyun içi (ör. "Other user-generated content" ya da "App interactions") | Gameplay Content | App functionality | Kesin kategori **doğrulanamadı**; gönderim sırasında form seçeneklerine bakılır |
| Ülke (ülke sıralaması için) | Approximate location ya da kullanıcı seçimi | Coarse Location ya da kullanıcı seçimi | App functionality | IP'den çıkarılırsa konum beyanı gerekebilir → ülkeyi **oyuncu seçsin** |
| Cihazda kalan analitik (Ajan 36) | Cihazdan çıkmıyorsa toplanmaz | Cihazdan çıkmıyorsa toplanmaz | — | Cihaz dışına çıkarsa beyan |
| Reklam SDK'sının verileri | SDK belgesine göre beyan | SDK belgesine göre; izleme varsa ATT gerekir | Advertising | SDK seçilince yeniden doldurulur |

**Tasarıma etkisi:**
- "Kişisel veri toplamıyoruz" cümlesi mağaza beyanında **yanlış** olur: rastgele kimlik + takma ad mağaza tanımlarına göre toplanan veridir. Doğru ifade: "Hesap yok, e-posta yok; yalnızca sıralama için rastgele kimlik ve seçtiğiniz takma ad."
- Ülke sıralaması için ülke IP'den otomatik çıkarılmamalı; oyuncu seçmeli (konum beyanından kaçınır).
- Uygulama içinde: gizlilik politikası bağlantısı (Ayarlar) ve **"Sıralama verimi sil"** düğmesi (Apple 5.1.1(i) silme yolu; kimlik bir hesap sayılırsa 5.1.1(v)).
- Gizlilik politikası web'de yayınlanır (GitHub Pages), iki mağazada da zorunlu.

## f) Hesap ücretleri (yalnızca bilgi — karar kullanıcının)

- **Google Play Console**: "There is a US$25 one-time registration fee." (tek seferlik) [GP-FEE]
- **Apple Developer Program**: "$99 annual membership" (yıllık) [AP-PROG]. Ücret muafiyeti yalnızca kâr amacı gütmeyen kuruluş, akredite eğitim kurumu ya da devlet kurumu olan tüzel kişilere açık; "Not be an individual, sole proprietor, or single-person business" ve hiçbir uygulamada dijital ürün satmamak şartı var [AP-FEEW: https://developer.apple.com/help/account/membership/fee-waivers]. Bizim (bireysel, IAP planlı) için **uygulanmaz**.
- Bu ücretler "ücretli hiçbir şey" kuralının (2.10) kapsamına girip girmediğine kullanıcı karar verir; soru Ajan 01'e (`ofis/SORULAR.md` sahibi) rapor yoluyla iletildi.

## g) Ad, meta veri ve başka markalar

- Apple 2.3.7: benzersiz ad, en fazla 30 karakter; meta veriye "trademarked terms, popular app names, pricing information" doldurulmaz; alt başlık başka uygulamaya atıf yapmaz. 4.1(c): başka geliştiricinin simgesi, markası ya da ürün adı izinsiz simgede/adda kullanılmaz [AP-GL].
- Google Play Intellectual Property: karışıklığa yol açan marka kullanımı askıya almaya yol açabilir; izinsiz marka adı/logo kullanılmaz [GP-IP: https://support.google.com/googleplay/android-developer/answer/9888072?hl=en]. Metadata: "Avoid using repetitive or unrelated keywords or references." [GP-META: https://support.google.com/googleplay/android-developer/answer/9898842?hl=en]

**Tasarıma etkisi:** Mağaza adı ≤ 30 karakter (Apple). "Akari", "Light Up", "Nikoli", "Palworld", "Fenerbahçe" ad, alt başlık, anahtar kelime ve açıklamada kullanılmaz. Ad seçimi `magaza/ad-denetimi.md`'de; karar kullanıcının (Ajan 03 üzerinden).

---

## Doğrulanamayanlar
- Apple'ın "çocuklara hitap etme" için Google benzeri bir mağaza kaydı incelemesi yapıp yapmadığı.
- Google sayfalarının son güncelleme tarihleri (sayfada yok).
- Google Data safety formunda süre/skor verisinin tam kategori adı.
- IARC anketinin bizim için vereceği kesin puan.
- Akari / Light Up / 美術館 için resmi marka veri tabanı sonucu (USPTO, J-PlatPat JavaScript gerektirdiği için okunamadı; bkz. `../ad-denetimi.md` bölüm 6).
- Apple 2.5.2 ile DPLA 3.3.1(B) arasındaki sınırın inceleyici pratiği (yalnızca resmi metin okundu; topluluk anlatımlarına güvenilmedi).
