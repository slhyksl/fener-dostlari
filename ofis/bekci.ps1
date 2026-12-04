<#
.SYNOPSIS
  Fener Dostları bekçisi (Ajan 37): oturum durunca Claude Code'u "devam" istemiyle kaldığı yerden sürdürür.

.DESCRIPTION
  Döngü:
    1. ofis/kontrol.json okunur; durum "durduruldu" (ya da arayüzün kullandığı "durdu"/"dur") ise hiçbir şey yapmadan çıkılır.
    2. Sanal ofis sunucusu (ofis/.adres, yoksa http://127.0.0.1:4778/) yanıt vermiyorsa `node ofis/sunucu.mjs` arka planda başlatılır.
    3. Claude Code, belgelerden doğrulanmış seçeneklerle sürdürülür (bkz. ofis/BEKCI.md):
         Etkilesimli kip:  claude --continue [--permission-mode <kip>] "<istem>"
         Yazdir kipi:      claude -p --continue [--permission-mode <kip>] "<istem>"
    4. Süreç bitince (kullanım sınırı, kapanma vb.) -BeklemeDakika kadar beklenir ve yeniden denenir.
  Her adım ofis/bekci.log dosyasına yazılır.

  İzin denetimini kapatan seçenekler (--dangerously-skip-permissions, --permission-mode bypassPermissions,
  --allow-dangerously-skip-permissions) bilerek desteklenmez. İzin kipini kullanıcı -IzinKipi ile ya da
  kendi ayar dosyasıyla (permissions.defaultMode) seçer.

.PARAMETER BeklemeDakika
  Claude süreci bittikten sonra yeniden denemeden önce beklenecek dakika (varsayılan 15).

.PARAMETER EnFazlaDeneme
  En fazla kaç kez başlatılacağı. 0 = sınırsız (varsayılan). Kuru koşuda 0 verilirse 2 kabul edilir.

.PARAMETER Kip
  Etkilesimli (varsayılan; DEVAM.cmd ile aynı, pencerede sohbet açılır) ya da Yazdir (-p; başsız çalışır, bitince çıkar).

.PARAMETER IzinKipi
  İsteğe bağlı --permission-mode değeri: default, manual, acceptEdits, plan, auto, dontAsk. Verilmezse seçenek hiç geçilmez.

.PARAMETER Istem
  Gönderilecek istem (varsayılan "devam").

.PARAMETER KuruKosu
  Hiçbir şey başlatmaz ve beklemez; yalnızca ne yapılacağını yazar ve günlüğe kaydeder. -WhatIf de aynı etkiyi verir.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1 -KuruKosu
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File ofis\bekci.ps1 -BeklemeDakika 20 -IzinKipi acceptEdits
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [ValidateRange(0, 1440)][int]$BeklemeDakika = 15,
  [ValidateRange(0, 100000)][int]$EnFazlaDeneme = 0,
  [ValidateSet('Etkilesimli', 'Yazdir')][string]$Kip = 'Etkilesimli',
  [ValidateSet('', 'default', 'manual', 'acceptEdits', 'plan', 'auto', 'dontAsk')][string]$IzinKipi = '',
  [ValidateNotNullOrEmpty()][string]$Istem = 'devam',
  [switch]$KuruKosu
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

$Kuru = [bool]$KuruKosu -or [bool]$WhatIfPreference
$Ofis = $PSScriptRoot
$Kok = Split-Path -Parent $Ofis
$Gunluk = Join-Path $Ofis 'bekci.log'
$KontrolDosyasi = Join-Path $Ofis 'kontrol.json'
$AdresDosyasi = Join-Path $Ofis '.adres'
$VarsayilanAdres = 'http://127.0.0.1:4778/'
$DurmusDurumlar = @('durduruldu', 'durdu', 'dur')

Set-Location -LiteralPath $Kok

function Yaz-Gunluk([string]$Mesaj) {
  $satir = '{0} [{1}] {2}' -f (Get-Date).ToString('yyyy-MM-ddTHH:mm:sszzz'), $(if ($Kuru) { 'KURU' } else { 'GERCEK' }), $Mesaj
  Write-Host $satir
  # WhatIf tercihi Add-Content'i de susturmasın: günlük kuru koşuda da yazılır.
  Add-Content -LiteralPath $Gunluk -Value $satir -Encoding UTF8 -WhatIf:$false
}

function Get-StudyoDurumu {
  if (-not (Test-Path -LiteralPath $KontrolDosyasi)) { return '' }
  try {
    $metin = [System.IO.File]::ReadAllText($KontrolDosyasi, [System.Text.Encoding]::UTF8)
    $j = $metin | ConvertFrom-Json
    if ($j -and ($j.PSObject.Properties.Name -contains 'durum')) { return [string]$j.durum }
  } catch {
    Yaz-Gunluk ("kontrol.json okunamadı: {0}" -f $_.Exception.Message)
  }
  return ''
}

function Get-OfisAdresi {
  if (Test-Path -LiteralPath $AdresDosyasi) {
    $a = ([System.IO.File]::ReadAllText($AdresDosyasi)).Trim()
    # Yalnızca yerel adres kabul edilir; dosyada başka bir şey varsa varsayılan kullanılır.
    if ($a -match '^http://127\.0\.0\.1:\d{2,5}/?$') { if (-not $a.EndsWith('/')) { $a += '/' }; return $a }
  }
  return $VarsayilanAdres
}

function Test-OfisAcik([string]$Adres) {
  try {
    $y = Invoke-WebRequest -Uri ($Adres + 'api/durum') -UseBasicParsing -TimeoutSec 4
    return ($y.StatusCode -eq 200)
  } catch { return $false }
}

function Start-OfisGerekirse {
  $adres = Get-OfisAdresi
  if (Test-OfisAcik $adres) { Yaz-Gunluk "Sanal ofis açık: $adres"; return }
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { Yaz-Gunluk 'Sanal ofis kapalı ve node bulunamadı; ofis başlatılamadı.'; return }
  if ($Kuru) { Yaz-Gunluk "Sanal ofis kapalı ($adres); gerçek koşuda başlatılırdı: node ofis/sunucu.mjs"; return }
  Start-Process -FilePath $node.Source -ArgumentList 'ofis/sunucu.mjs' -WorkingDirectory $Kok -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $Ofis 'sunucu.log') -RedirectStandardError (Join-Path $Ofis 'sunucu.hata.log') | Out-Null
  Start-Sleep -Seconds 2
  $adres = Get-OfisAdresi
  if (Test-OfisAcik $adres) { Yaz-Gunluk "Sanal ofis başlatıldı: $adres" }
  else { Yaz-Gunluk 'Sanal ofis başlatıldı ama henüz yanıt vermiyor; ofis/sunucu.hata.log dosyasına bakın.' }
}

function Get-ClaudeYolu {
  $yerel = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
  if (Test-Path -LiteralPath $yerel) { return $yerel }
  $k = Get-Command claude -ErrorAction SilentlyContinue
  if ($k) { return $k.Source }
  return $null
}

function Get-ClaudeArgumanlari {
  $a = New-Object System.Collections.Generic.List[string]
  if ($Kip -eq 'Yazdir') { $a.Add('-p') }
  $a.Add('--continue')
  if ($IzinKipi) { $a.Add('--permission-mode'); $a.Add($IzinKipi) }
  $a.Add($Istem)
  return ,$a.ToArray()
}

# ---------- ana döngü ----------
$sinir = $EnFazlaDeneme
if ($Kuru -and $sinir -eq 0) { $sinir = 2 }
Yaz-Gunluk ("Bekçi başladı. Kip={0} IzinKipi={1} BeklemeDakika={2} EnFazlaDeneme={3} Kok={4}" -f $Kip, $(if ($IzinKipi) { $IzinKipi } else { '(verilmedi)' }), $BeklemeDakika, $(if ($sinir) { $sinir } else { 'sınırsız' }), $Kok)
if ($Kip -eq 'Yazdir' -and -not $IzinKipi) {
  Yaz-Gunluk 'Uyarı: Yazdir (-p) kipinde onay sorulamaz; izin gerektiren araç çağrıları reddedilir. Ayar dosyanızda izin kuralları yoksa -IzinKipi seçin (ör. acceptEdits ya da auto).'
}

$deneme = 0
while ($true) {
  $durum = Get-StudyoDurumu
  if ($DurmusDurumlar -contains $durum) {
    Yaz-Gunluk "kontrol.json durumu '$durum'; hiçbir şey yapılmadan çıkılıyor."
    exit 0
  }

  $deneme++
  Start-OfisGerekirse

  $claude = Get-ClaudeYolu
  $argumanlar = Get-ClaudeArgumanlari
  $gosterim = ($argumanlar | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
  if (-not $claude) {
    Yaz-Gunluk "Deneme ${deneme}: claude bulunamadı (%USERPROFILE%\.local\bin\claude.exe ya da PATH)."
  } elseif ($Kuru) {
    Yaz-Gunluk "Deneme ${deneme}: gerçek koşuda çalıştırılırdı: `"$claude`" $gosterim"
  } else {
    Yaz-Gunluk "Deneme ${deneme}: başlatılıyor: `"$claude`" $gosterim"
    $bas = Get-Date
    try {
      & $claude @argumanlar
      $kod = $LASTEXITCODE
    } catch {
      $kod = -1
      Yaz-Gunluk ("Deneme ${deneme}: başlatma hatası: {0}" -f $_.Exception.Message)
    }
    $sure = [int]((Get-Date) - $bas).TotalSeconds
    Yaz-Gunluk "Deneme ${deneme}: claude bitti (çıkış kodu $kod, $sure sn)."
  }

  if ($sinir -gt 0 -and $deneme -ge $sinir) {
    Yaz-Gunluk "En fazla deneme sayısına ($sinir) ulaşıldı; bekçi çıkıyor."
    exit 0
  }

  if ($Kuru) {
    Yaz-Gunluk "Gerçek koşuda $BeklemeDakika dk beklenirdi (kuru koşuda beklenmez)."
    continue
  }

  Yaz-Gunluk "$BeklemeDakika dk bekleniyor; sonra yeniden denenecek. Durdurmak için Ctrl+C ya da ofisten DUR."
  $bitis = (Get-Date).AddMinutes($BeklemeDakika)
  while ((Get-Date) -lt $bitis) {
    Start-Sleep -Seconds 30
    $durum = Get-StudyoDurumu
    if ($DurmusDurumlar -contains $durum) {
      Yaz-Gunluk "Beklerken kontrol.json durumu '$durum' oldu; çıkılıyor."
      exit 0
    }
  }
}
