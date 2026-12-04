# Seviye şeması (Ajan 04 + Ajan 11)

Herkes bu şemayı kullanır. Değişiklik yalnızca Ajan 04 onayıyla ve `surum` artırılarak yapılır.

## Dünya paketi: `tasarim/seviyeler/dunya-<n>.json`
```json
{
  "sema": 1,
  "dunya": 1,
  "seviyeler": [ Seviye, ... ]
}
```

## Seviye
```json
{
  "id": "d1-001",
  "tohum": 1234567,
  "g": 5,
  "y": 5,
  "tahta": [".#...", "..2..", "....."],
  "kademe": 2,
  "teknikler": { "T1": 1, "T2": 4 },
  "cozum": "....."
}
```
- `g` genişlik (sütun), `y` yükseklik (satır). `tahta` yukarıdan aşağı `y` satır, her satır `g` karakter.
- `kademe` 1–10 zorluk (insan çözücüsünden).
- `teknikler`: çözüm için kullanılan teknik → kaç kez.
- `cozum`: `tahta` ile aynı boyutta tek satırlık dize (satırlar art arda); parça yoksa `.`, fener `F`, mum `m`, renkli fener `A` / `B`.
- İsteğe bağlı `verilen`: `cozum` biçiminde dize; başta tahtada yerinde duran, oyuncunun kaldıramadığı parçalar (öğretici tahtalar). Verilen parçalar çözümün parçasıdır ve çözücüde baştan açık sayılır; `teknikler` ve `kademe` verilenler konmuş hâlde hesaplanır.
- İsteğe bağlı: `kovuk` eşleşmesi harf ile verilir (aynı harf iki kez = bir çift).

## Hücre karakterleri
| Karakter | Hücre | Parça konur mu | Aydınlanmalı mı | Işık |
|---|---|---|---|---|
| `.` | boş çimen | evet | evet | geçer |
| `#` | engel (çalı/kaya/kütük) | hayır | hayır | durur |
| `0`–`4` | sayılı kütük | hayır | hayır | durur |
| `~` | su birikintisi (D2) | hayır | **evet** | geçer |
| `o` | uyuyan baykuş (D3) | hayır | **karanlık kalmalı** | — |
| `/` `\` | ayna kristali (D4) | hayır | hayır | 90° döner |
| `>` `<` `^` `v` | tek yön çit (D6) | hayır | hayır | yalnızca ok yönünde geçer |
| `a`–`h` | ikiz kovuk (D7), aynı harf = çift | hayır | hayır | girdiği kovuğun eşinden aynı yönde çıkar |
| `A` / `B` | renkli çiçek (D8) | hayır | **kendi renginden** ışık almalı | geçer |

## Kurallar bayrağı
Seviyede hangi parça türlerinin kullanılabildiği dünyadan çıkar: D5 ve sonrası `mum` (seviye `mumlar: true` ise), D8 `fenerA`/`fenerB` (seviye `renkli: true` ise).

## Günlük bulmaca paketi: `uzak/gunluk/YYYY-AA.json`
```json
{ "sema": 1, "ay": "2026-12", "gunler": { "2026-12-04": { "kolay": Seviye, "orta": Seviye, "zor": Seviye } } }
```
