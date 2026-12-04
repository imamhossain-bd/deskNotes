$ErrorActionPreference = "Stop"

$Repo = "imamhossain-bd/deskNotes"
$ApiUrl = "https://api.github.com/repos/$Repo/releases/latest"

Write-Host "Checking latest DeskNotes release..." -ForegroundColor Cyan
try {
    $Release = Invoke-RestMethod -Uri $ApiUrl -Headers @{ "User-Agent" = "DeskNotes-Installer" }
} catch {
    Write-Host "Error: No published release found at https://github.com/$Repo/releases" -ForegroundColor Red
    exit 1
}

$Asset = $Release.assets | Where-Object { $_.name -match "-setup\.exe$" } | Select-Object -First 1
if (-not $Asset) {
    $Asset = $Release.assets | Where-Object { $_.name -match "\.msi$" } | Select-Object -First 1
}

if (-not $Asset) {
    Write-Host "Error: Could not find a Windows installer (.exe or .msi) in the latest release." -ForegroundColor Red
    exit 1
}

$TempFile = Join-Path $env:TEMP $Asset.name
Write-Host "Downloading $($Asset.name)..." -ForegroundColor Cyan
Invoke-WebRequest -Uri $Asset.browser_download_url -OutFile $TempFile

Write-Host "Launching DeskNotes installer..." -ForegroundColor Green
Start-Process -FilePath $TempFile -Wait
Remove-Item -Path $TempFile -Force -ErrorAction SilentlyContinue

Write-Host "DeskNotes installation complete!" -ForegroundColor Green
