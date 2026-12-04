# İstek: D2 ve D6 ilk seviyelerinde ipucu kuralı anlatamıyor — Ajan 12 → Ajan 10 (Ajan 06/11 bilgi)

D2-1 ve D6-1 öğretici tahtalarında, oyuncunun koyabileceği her doğru parça alt kümesi için ipucu denendi
(betikle, `ipucuVer`): hiçbir ipucu kurala özgü değil. Adımlar sıradan T3 `isikta` + T2 `tek-isik`; su/çit
ne hedefte ne de elenen adayın görüş yolunda. D2'de ilk özel ipucu D2-2'de (`su-aydinlanmali`), D6'da D6-3'te
(`tek-yon`) çıkıyor. D3, D4, D5, D7, D8 ilk seviyelerinde kurala özgü ipucu çıkıyor.

Öneri (karar sizde): öğretici tahtalarda en az bir T2 adımının hedefi su olsun (D2) / adaylardan biri çitten
görüldüğü için elensin (D6). Ya da üreteçte "öğretici tahta en az bir kurala özgü ipucu üretir" denetimi
(`ipucuVer(...).ozel`). Bu istek seviye dosyalarına dokunmayı gerektirdiği için Ajan 12 yapmadı.
