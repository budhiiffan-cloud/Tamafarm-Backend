# Script Pemasangan Pertama Tamafarm (Docker)
[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$projectRoot = $PSScriptRoot
Set-Location $projectRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  PEMASANGAN PERTAMA TAMAFARM (DOCKER)                   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Cek Docker
$dockerCmd = "docker"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    $fallbackDocker = "C:\Program Files\Docker\Docker\resources\bin\docker.exe"
    if (Test-Path $fallbackDocker) {
        $dockerCmd = $fallbackDocker
    } else {
        Write-Host "[ERROR] Docker tidak ditemukan di sistem!" -ForegroundColor Red
        Write-Host "Pastikan Docker Desktop sudah terinstal." -ForegroundColor Yellow
        exit 1
    }
}

Write-Host "[1/6] Memeriksa status Docker Desktop..." -ForegroundColor Green
$dockerRunning = $false
try {
    $null = & $dockerCmd info 2>&1
    if ($LASTEXITCODE -eq 0) {
        $dockerRunning = $true
    }
} catch {
    $dockerRunning = $false
}

if (-not $dockerRunning) {
    Write-Host "[ERROR] Docker Engine belum berjalan!" -ForegroundColor Red
    Write-Host "Silakan buka aplikasi Docker Desktop di komputer Anda dan tunggu sampai Engine Running (ikon hijau)." -ForegroundColor Yellow
    Write-Host "Setelah itu, jalankan kembali script ini." -ForegroundColor Yellow
    exit 1
}
Write-Host "Docker Engine aktif." -ForegroundColor Gray

# 2. Siapkan File Konfigurasi .env
Write-Host "`n[2/6] Menyiapkan file konfigurasi lingkungan (.env)..." -ForegroundColor Green

if (-not (Test-Path "backend/.env")) {
    Copy-Item "backend/.env.example" "backend/.env"
    Write-Host " - Berhasil membuat backend/.env dari contoh." -ForegroundColor Gray
} else {
    Write-Host " - backend/.env sudah ada (dilewati)." -ForegroundColor Gray
}

$dbPassword = "tamafarm_pass_" + [System.Guid]::NewGuid().ToString("N").Substring(0, 8)
$rootPassword = "root_pass_" + [System.Guid]::NewGuid().ToString("N").Substring(0, 8)

if (-not (Test-Path ".env.docker")) {
    $dockerEnv = Get-Content ".env.docker.example" -Raw
    $dockerEnv = $dockerEnv -replace "change_me_database_password", $dbPassword
    Set-Content ".env.docker" $dockerEnv -NoNewline
    Write-Host " - Berhasil membuat .env.docker dengan password aman." -ForegroundColor Gray
} else {
    Write-Host " - .env.docker sudah ada (dilewati)." -ForegroundColor Gray
}

if (-not (Test-Path ".env.mysql")) {
    $mysqlEnv = Get-Content ".env.mysql.example" -Raw
    $mysqlEnv = $mysqlEnv -replace "change_me_database_password", $dbPassword
    $mysqlEnv = $mysqlEnv -replace "change_me_different_root_password", $rootPassword
    Set-Content ".env.mysql" $mysqlEnv -NoNewline
    Write-Host " - Berhasil membuat .env.mysql dengan password yang sesuai." -ForegroundColor Gray
} else {
    Write-Host " - .env.mysql sudah ada (dilewati)." -ForegroundColor Gray
}

# 3. Siapkan Direktori dan File Database Kosong
Write-Host "`n[3/6] Menyiapkan folder dan file init database..." -ForegroundColor Green
New-Item -ItemType Directory -Force "tmp/docker" | Out-Null
if (-not (Test-Path "tmp/docker/tamafarm.sql")) {
    New-Item -ItemType File "tmp/docker/tamafarm.sql" | Out-Null
    Write-Host " - File tmp/docker/tamafarm.sql dibuat." -ForegroundColor Gray
} else {
    Write-Host " - File tmp/docker/tamafarm.sql sudah ada." -ForegroundColor Gray
}

# 4. Bangun Image Docker
Write-Host "`n[4/6] Membangun image Docker (docker compose build)..." -ForegroundColor Green
Write-Host "Proses ini membutuhkan koneksi internet dan dapat memakan waktu beberapa menit saat pertama kali." -ForegroundColor Yellow
& $dockerCmd compose build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Proses docker compose build gagal!" -ForegroundColor Red
    exit 1
}

# 5. Generate APP_KEY Laravel jika belum ada
Write-Host "`n[5/6] Memeriksa APP_KEY Laravel..." -ForegroundColor Green
$backendEnvContent = Get-Content "backend/.env" -Raw
if ($backendEnvContent -notmatch "APP_KEY=base64:.+") {
    Write-Host "Membuat APP_KEY baru..." -ForegroundColor Yellow
    $genOutput = & $dockerCmd compose run --rm --no-deps --entrypoint php web artisan key:generate --show
    $newKey = ($genOutput | Select-String -Pattern "base64:[A-Za-z0-9+/=]+").Matches.Value
    if (-not $newKey) {
        $newKey = $genOutput.Trim()
    }
    if ($newKey -like "base64:*") {
        if ($backendEnvContent -match "^APP_KEY=.*$") {
            $backendEnvContent = $backendEnvContent -replace "(?m)^APP_KEY=.*$", "APP_KEY=$newKey"
        } else {
            $backendEnvContent = "APP_KEY=$newKey`n" + $backendEnvContent
        }
        Set-Content "backend/.env" $backendEnvContent -NoNewline
        Write-Host " - APP_KEY berhasil diset ke backend/.env: $newKey" -ForegroundColor Gray
    } else {
        Write-Host " - [PERINGATAN] Gagal membaca format APP_KEY secara otomatis. Silakan periksa backend/.env manual." -ForegroundColor Yellow
    }
} else {
    Write-Host " - APP_KEY sudah tersedia di backend/.env." -ForegroundColor Gray
}

# 6. Jalankan Container & Seed Database
Write-Host "`n[6/6] Menjalankan service & inisialisasi data (seed)..." -ForegroundColor Green
& $dockerCmd compose up -d --wait --wait-timeout 120
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Gagal menjalankan container Docker!" -ForegroundColor Red
    exit 1
}

Write-Host "Menjalankan database seeder..." -ForegroundColor Yellow
& $dockerCmd compose exec web php artisan db:seed --force

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  PEMASANGAN BERHASIL! APLIKASI TELAH AKTIF              " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Website dapat diakses di: http://localhost:8088" -ForegroundColor Cyan
Write-Host ""
Write-Host "Akun default data awal:" -ForegroundColor White
Write-Host " - Username : pemilik" -ForegroundColor Yellow
Write-Host " - Password : password" -ForegroundColor Yellow
Write-Host ""
Write-Host "Catatan penting:" -ForegroundColor Gray
Write-Host " - Database di laptop ini berdiri sendiri (independen)." -ForegroundColor Gray
Write-Host " - API Key Midtrans & RajaOngkir dapat dikonfigurasi di backend/.env." -ForegroundColor Gray
Write-Host " - Jika mengubah backend/.env, jalankan: docker compose up -d --force-recreate web" -ForegroundColor Gray
Write-Host " - Untuk pemakaian sehari-hari berikutnya, cukup jalankan: Jalankan-Tamafarm.cmd" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Green

# Buka browser
Start-Process "http://localhost:8088"
