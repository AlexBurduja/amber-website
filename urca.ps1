# urca.ps1 - face build-ul si urca pe ambermob.ro DOAR fisierele schimbate
#
# Rulare (din folderul proiectului, in PowerShell):
#   ./urca.ps1                  build + urca ce s-a schimbat de la ultima urcare
#   ./urca.ps1 -Initializeaza   NU urca nimic: doar noteaza ce e acum in out\
#                               (se ruleaza o singura data, dupa o urcare completa manuala)
#
# Cum functioneaza: dupa fiecare urcare reusita, scriptul pastreaza in
# .deploy-manifest.txt amprenta (SHA256) fiecarui fisier urcat. Data viitoare
# compara LOCAL si trimite doar fisierele noi sau schimbate, fara sa listeze
# folderele de pe server (serverul FTP inchide sesiunea cand se listeaza mult).
#
# Conectarea: site-ul salvat in WinSCP cu numele "ambermob" (deploy@ambermob.ro).

param([switch]$Initializeaza)

$ErrorActionPreference = "Stop"
$env:Path = "C:\Program Files\nodejs;" + $env:Path

$proiect    = "C:\Proiecte Programare\amber-website"
$winscp     = "C:\Program Files (x86)\WinSCP\WinSCP.com"
$siteSalvat = "ambermob"
$log        = Join-Path $env:TEMP "urcare-ambermob.log"
$scriptFtp  = Join-Path $env:TEMP "urcare-ambermob.txt"
$staging    = Join-Path $env:TEMP "urcare-ambermob-fisiere"
$manifest   = Join-Path $proiect ".deploy-manifest.txt"
$deSters    = Join-Path $proiect "de-sters-de-pe-server.txt"
$sursa      = Join-Path $proiect "out"

if (-not (Test-Path $winscp)) { Write-Host "Nu gasesc WinSCP la: $winscp" -ForegroundColor Red; exit 1 }
Set-Location $proiect

# 1. Build (nu si la initializare: atunci notam exact ce e deja in out\)
if (-not $Initializeaza) {
  Write-Host "1/3 Build..." -ForegroundColor Cyan
  npm run build
  if ($LASTEXITCODE -ne 0) { Write-Host "Build-ul a esuat. Nu urc nimic." -ForegroundColor Red; exit 1 }
}
if (-not (Test-Path (Join-Path $sursa "index.html"))) { Write-Host "Lipseste out\index.html. Nu urc nimic." -ForegroundColor Red; exit 1 }
if (-not (Test-Path (Join-Path $sursa "_next")))      { Write-Host "Lipseste out\_next. Nu urc nimic." -ForegroundColor Red; exit 1 }

# 2. Amprentele fisierelor din out\
Write-Host "2/3 Compar fisierele..." -ForegroundColor Cyan
$sha = [System.Security.Cryptography.SHA256]::Create()
$curent = @{}
$prefix = $sursa.TrimEnd('\').Length + 1
Get-ChildItem -LiteralPath $sursa -Recurse -File -Force | ForEach-Object {
  $rel  = $_.FullName.Substring($prefix)
  $hash = [System.BitConverter]::ToString($sha.ComputeHash([System.IO.File]::ReadAllBytes($_.FullName))).Replace("-", "")
  $curent[$rel] = $hash
}
Write-Host ("   {0} fisiere in out\" -f $curent.Count)

function Scrie-Manifest($tabel) {
  $linii = $tabel.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Value)`t$($_.Name)" }
  [System.IO.File]::WriteAllLines($manifest, [string[]]$linii, (New-Object System.Text.UTF8Encoding($false)))
}

if ($Initializeaza) {
  Scrie-Manifest $curent
  Write-Host "Gata. Am notat $($curent.Count) fisiere ca fiind deja pe server. De acum ruleaza simplu ./urca.ps1" -ForegroundColor Green
  exit 0
}

if (-not (Test-Path $manifest)) {
  Write-Host "Nu exista .deploy-manifest.txt. Urca o data totul manual (arhiva in cPanel), apoi ruleaza: ./urca.ps1 -Initializeaza" -ForegroundColor Yellow
  exit 1
}

$vechi = @{}
foreach ($linie in [System.IO.File]::ReadAllLines($manifest)) {
  $p = $linie.Split("`t", 2)
  if ($p.Count -eq 2) { $vechi[$p[1]] = $p[0] }
}

$schimbate = @($curent.Keys | Where-Object { $vechi[$_] -ne $curent[$_] } | Sort-Object)
$sterse    = @($vechi.Keys  | Where-Object { -not $curent.ContainsKey($_) } | Sort-Object)

if ($sterse.Count -gt 0) {
  [System.IO.File]::WriteAllLines($deSters, [string[]]($sterse | ForEach-Object { "/" + $_.Replace('\', '/') }), (New-Object System.Text.UTF8Encoding($false)))
}

if ($schimbate.Count -eq 0) {
  Write-Host "Nimic nou de urcat. Site-ul de pe server e la zi." -ForegroundColor Green
  if ($sterse.Count -gt 0) {
    Write-Host "Fisiere care nu mai exista local ($($sterse.Count)) - sterge-le tu de pe server, lista e in de-sters-de-pe-server.txt" -ForegroundColor Yellow
    Scrie-Manifest $curent
  }
  exit 0
}

Write-Host ("   {0} fisiere noi sau schimbate" -f $schimbate.Count)

# 3. Copiez doar fisierele schimbate intr-un folder temporar si le urc
if (Test-Path $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
New-Item -ItemType Directory -Path $staging | Out-Null
foreach ($rel in $schimbate) {
  $tinta = Join-Path $staging $rel
  $dir = Split-Path $tinta -Parent
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  Copy-Item -LiteralPath (Join-Path $sursa $rel) -Destination $tinta -Force
}

$comenzi = @"
option batch abort
option confirm off
option reconnecttime 120
open $siteSalvat
lcd "$staging"
cd /
put -nopermissions -transfer=binary "$staging\*" "/"
exit
"@
[System.IO.File]::WriteAllText($scriptFtp, $comenzi, (New-Object System.Text.UTF8Encoding($false)))

Write-Host "3/3 Urc $($schimbate.Count) fisiere..." -ForegroundColor Cyan
& $winscp /log="$log" /script="$scriptFtp"
$cod = $LASTEXITCODE
Remove-Item $scriptFtp -ErrorAction SilentlyContinue

if ($cod -ne 0) {
  Write-Host "Urcarea a esuat. Nu am actualizat manifestul, deci data viitoare incearca din nou aceleasi fisiere. Detalii: $log" -ForegroundColor Red
  exit 1
}

Scrie-Manifest $curent
Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Gata. Am urcat $($schimbate.Count) fisiere. Verifica https://ambermob.ro (eventual Ctrl+F5)." -ForegroundColor Green
if ($sterse.Count -gt 0) {
  Write-Host "Atentie: $($sterse.Count) fisiere nu mai exista local. Sterge-le de pe server; lista e in de-sters-de-pe-server.txt" -ForegroundColor Yellow
}