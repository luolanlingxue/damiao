param([string]$Destination = (Join-Path $env:USERPROFILE 'Downloads/DAMIAO'))
$ErrorActionPreference='Stop'
$manifest=Invoke-RestMethod 'https://raw.githubusercontent.com/luolanlingxue/damiao/main/product.json'
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$archive=Join-Path $Destination $manifest.download.filename
Invoke-WebRequest $manifest.download.url -OutFile $archive
$hash=(Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
if($hash -ne $manifest.download.sha256){throw 'SHA-256 mismatch. Extraction cancelled.'}
$target=Join-Path $Destination $manifest.version
if(Test-Path -LiteralPath $target){throw 'Destination already exists; choose a new directory.'}
Expand-Archive -LiteralPath $archive -DestinationPath $target
Write-Output (Join-Path $target 'DAMIAO.exe')
