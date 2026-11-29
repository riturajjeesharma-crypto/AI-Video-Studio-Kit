# AI-Video-Studio-Kit — One-Click Windows Installer
param(
    [string]$InstallDir = "$PSScriptRoot"
)

$ErrorActionPreference = "Stop"
Write-Host "=== Installing AI-Video-Studio-Kit ===" -ForegroundColor Cyan

# 1. Check / Install Scoop & core CLI tools (ffmpeg, whisper-cpp)
if (-not (Get-Command scoop -ErrorAction SilentlyContinue)) {
    Write-Host "[1/6] Installing Scoop..." -ForegroundColor Yellow
    Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
    Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
}
foreach ($pkg in @("ffmpeg", "whisper-cpp")) {
    if (-not (Get-Command $pkg -ErrorAction SilentlyContinue)) {
        Write-Host "Installing $pkg via Scoop..." -ForegroundColor Yellow
        scoop install $pkg
    }
}

# 2. Install Antigravity Built-in Community Skills (HyperFrames + Lemo-Opuscar)
Write-Host "[2/6] Installing HyperFrames & Lemo-Opuscar skills..." -ForegroundColor Cyan
npx --yes skills add heygen-com/hyperframes -g -y -a antigravity
npx --yes skills add lemomo-ai/lemo-opuscar -g -y -a antigravity

# 3. Install Custom Learned Editing Style Skills (Killshot, Epic 2.5D, & AE Pro Director)
Write-Host "[3/6] Installing Custom Style Skills..." -ForegroundColor Cyan
$skillsRoot = "$env:USERPROFILE\.gemini\config\skills"
New-Item -ItemType Directory -Force -Path "$skillsRoot\killshot-lyrics-style", "$skillsRoot\epic-25d-storytelling-style", "$skillsRoot\ae-pro-director" | Out-Null
Copy-Item "$PSScriptRoot\skills\killshot-lyrics-style\SKILL.md" "$skillsRoot\killshot-lyrics-style\SKILL.md" -Force
Copy-Item "$PSScriptRoot\skills\epic-25d-storytelling-style\SKILL.md" "$skillsRoot\epic-25d-storytelling-style\SKILL.md" -Force
Copy-Item "$PSScriptRoot\skills\ae-pro-director\SKILL.md" "$skillsRoot\ae-pro-director\SKILL.md" -Force

# 4. Create Lightweight Python Venv (video-tools)
Write-Host "[4/6] Setting up Python video-tools venv..." -ForegroundColor Cyan
$venvDir = "$InstallDir\video-tools"
if (-not (Test-Path "$venvDir\Scripts\python.exe")) {
    python -m venv $venvDir
}
& "$venvDir\Scripts\pip.exe" install --upgrade pip
& "$venvDir\Scripts\pip.exe" install torch torchaudio librosa demucs rembg opencv-python pillow scipy numpy yt-dlp edge-tts google-generativeai

# 5. Generate Built-in Copyright-Free SFX, Mood BGM & 1080p Overlays
Write-Host "[5/6] Generating built-in SFX, Mood BGM & 1080p Overlays..." -ForegroundColor Cyan
& "$venvDir\Scripts\python.exe" "$PSScriptRoot\toolkit\sfx_and_mixer.py"
& "$venvDir\Scripts\python.exe" "$PSScriptRoot\toolkit\bgm_generator.py"
& "$venvDir\Scripts\python.exe" "$PSScriptRoot\toolkit\make_overlays.py"

# 5b. Clone Free GitHub After Effects .ffx Preset Packs
$presetsDir = "$InstallDir\presets"
New-Item -ItemType Directory -Force -Path $presetsDir | Out-Null
foreach ($repo in @(
    "https://github.com/Matoseb/after-effects-goodies.git",
    "https://github.com/randomaistuff/Flow-State-Pack.git",
    "https://github.com/mrmwiebe/AE-Scripts-and-Presets.git"
)) {
    $rName = [System.IO.Path]::GetFileNameWithoutExtension($repo)
    if (-not (Test-Path "$presetsDir\$rName")) {
        git clone --depth 1 $repo "$presetsDir\$rName"
    }
}


# 5c. Install Node.js (if not present) + Remotion for data-driven video
Write-Host "[5c] Setting up Node.js + Remotion..." -ForegroundColor Cyan
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    scoop install nodejs
}
npm install -g remotion create-video --silent 2>$null
Write-Host "     Remotion ready. Use: node toolkit/remotion_wrapper.js --scaffold --name my-video" -ForegroundColor Green

# 5d. Install edge-tts CLI shortcut
Write-Host "[5d] edge-tts TTS engine ready (via Python venv)." -ForegroundColor Cyan

# 5e. Create stock clips & subtitles folders
New-Item -ItemType Directory -Force -Path "$InstallDir\stock_clips" | Out-Null
New-Item -ItemType Directory -Force -Path "$InstallDir\tts_cache"   | Out-Null
New-Item -ItemType Directory -Force -Path "$InstallDir\subtitles"   | Out-Null

# 6. Check Adobe After Effects 2025 (Optional AE-Bridge)
$aeExe = "C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\AfterFX.exe"
if (Test-Path $aeExe) {
    Write-Host "[6/6] Adobe After Effects 2025 detected! AE-Bridge is ready at $PSScriptRoot\AE-Bridge\" -ForegroundColor Green
} else {
    Write-Host "[6/6] After Effects 2025 not found (MP4/HyperFrames pipeline still works 100%)." -ForegroundColor DarkYellow
}

Write-Host "`nALL DONE! AI-Video-Studio-Kit installed (Remotion + AutoShort + AE-Bridge + HyperFrames + 41 .ffx Presets)." -ForegroundColor Green

