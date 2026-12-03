# 🎬 AI-Video-Studio-Kit

**One-click Windows installer** for a professional AI video production pipeline combining the best features of HyperFrames, Remotion, MoneyPrinterTurbo, ShortGPT, and After Effects 2025 — all on **E: drive**, zero C: drive bloat.

> **Repo:** https://github.com/riturajjeesharma-crypto/AI-Video-Studio-Kit  
> **Platform:** Windows 10/11 (PowerShell 5.1+), NVIDIA GPU recommended

---

## ⚡ One-Click Install

```powershell
git clone https://github.com/riturajjeesharma-crypto/AI-Video-Studio-Kit E:\AI-Video-Production\AI-Video-Studio-Kit
cd E:\AI-Video-Production\AI-Video-Studio-Kit
powershell -ExecutionPolicy Bypass -File install.ps1
```

That's it. Everything installs to `E:\AI-Video-Production\` automatically.

---

## 🎥 Showcase Example: *The Next Chapter* (`@byyrituraj`)

Built 100% with **AI-Video-Studio-Kit + AE-Bridge v2** (`1080×1920`, `30 FPS`, `librosa` beat-synced, 2.5D `rembg` Z-depth, whip-zooms, light-burns, kinetic typography):

[![The Next Chapter Showcase](examples/the-next-chapter/preview_grid.jpg)](examples/the-next-chapter/README.md)

👉 **[Full Breakdown & `project_spec.json` → `examples/the-next-chapter/`](examples/the-next-chapter/README.md)**

---

## 🚀 Feature Matrix

| Feature | This Kit | HyperFrames | Remotion | MoneyPrinterTurbo | ShortGPT | After Effects |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **2.5D Z-depth Parallax** | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (manual) |
| **AE .aep Editable Output** | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Audio-Reactive Beat Pulses** | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (manual) |
| **Rack-Focus Gaussian Blur** | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (manual) |
| **Warm Light-Burn Transitions** | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (manual) |
| **Mixed-Font Kinetic Typography** | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ (manual) |
| **41 Free .ffx AE Presets** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Data-Driven Charts/Graphs** | ✅ (Remotion) | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Auto Short Generator (TTS→MP4)** | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Faceless YouTube Automation** | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **Auto Whisper Subtitles** | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| **BGM + SFX Generator** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **1080p Loopable Overlays** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **GPU-accelerated (NVENC)** | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| **rembg Background Removal** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **One-click Windows Installer** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Antigravity AI Skills** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 🛠️ Toolkit Modules

### Core Pipeline
| Script | Description |
|---|---|
| `toolkit/auto_director.py` | Full video pipeline orchestrator — depth → SFX → BGM → AE render |
| `toolkit/auto_short_generator.py` | **NEW** MoneyPrinterTurbo-style: topic → TTS → stock clips → subtitles → MP4 |
| `toolkit/remotion_wrapper.js` | **NEW** Remotion React wrapper: data JSON → animated chart/graph video |
| `toolkit/depth_parallax.py` | rembg foreground cutout + 2.5D parallax preparation |
| `toolkit/sfx_and_mixer.py` | Copyright-free SFX generation and audio mixing |
| `toolkit/bgm_generator.py` | Mood-based background music generator |
| `toolkit/smart_subtitles.py` | Whisper-powered auto subtitles with styled SRT output |
| `toolkit/gen_images.py` | AI image generation via Gemini API |
| `toolkit/chunked_hyperframes.py` | HyperFrames renderer for long-form multi-chunk videos |
| `toolkit/make_overlays.py` | 1080p loopable overlays: film grain, light burn, dust bokeh |

### AE-Bridge v2 Pro
| File | Description |
|---|---|
| `AE-Bridge/ae_builder.jsx` | ExtendScript: 2.5D Z-depth, Rack-Focus, Beat Pulse, Kinetic Text, Shape Accents |
| `AE-Bridge/ae_runner.py` | Python → JSX bridge to build .aep files headlessly |

---

## 📋 Usage Examples

### 1. Auto Short Video (MoneyPrinterTurbo-style)
```powershell
# Hindi faceless short — topic to MP4 in one command
python toolkit/auto_short_generator.py --topic "5 productivity hacks" --lang hi --voice hi-IN-MadhurNeural --duration 60 --output E:\AI-Video-Production\Edited-Videos\short.mp4
```

### 2. Data-Driven Chart Video (Remotion-style)
```powershell
# Scaffold a new chart video project
node toolkit/remotion_wrapper.js --scaffold --name india-stats-video

# Render with your data
node toolkit/remotion_wrapper.js --render india-stats-video --comp DataChart --props data.json --out chart.mp4
```
Example `data.json`:
```json
{ "data": [{"label": "India GDP", "value": 85}, {"label": "USA", "value": 72}] }
```

### 3. Full 2.5D Cinematic AE Project
```powershell
python toolkit/auto_director.py --audio scene.wav --bg background.jpg --fg subject_cutout.png --output my_scene.aep
```

### 4. Auto Subtitles
```powershell
python toolkit/smart_subtitles.py --video my_video.mp4 --output subs.srt
```

### 5. BGM + SFX Mix
```powershell
python toolkit/sfx_and_mixer.py --mood epic --video my_video.mp4 --output with_sfx.mp4
```

---

## 🎨 Installed Antigravity AI Skills

After `install.ps1`, these skills are available in your Antigravity AI:

| Skill | Purpose |
|---|---|
| `ae-pro-director` | Build editable .aep projects with 2.5D, Rack-Focus, Beat Pulses via AI |
| `killshot-lyrics-style` | Mixed-font kinetic lyric edit (Magdalena Bay / Meraki aesthetic) |
| `epic-25d-storytelling-style` | Epic 2.5D documentary / mythological cinematic edit |

---

## 📦 What Gets Installed

```
E:\AI-Video-Production\
├── AI-Video-Studio-Kit\      ← this repo
├── video-tools\              ← Python venv (rembg, edge-tts, yt-dlp, torch...)
├── Remotion-Projects\        ← data-driven video projects (node)
├── presets\                  ← 41 free .ffx After Effects presets
│   ├── after-effects-goodies\
│   ├── Flow-State-Pack\
│   └── AE-Scripts-and-Presets\
├── overlays\                 ← 3 loopable 1080p overlays (film_grain, light_burn, dust_bokeh)
├── stock_clips\              ← auto-downloaded stock footage
├── tts_cache\                ← edge-tts audio cache
├── subtitles\                ← whisper SRT output
├── SFX\                      ← generated sound effects
├── BGM\                      ← generated background music
├── AE-Projects\              ← After Effects .aep project files
└── Edited-Videos\            ← final MP4 exports
```

**Tools auto-installed:** Scoop · ffmpeg · whisper-cli · HyperFrames · Node.js · Remotion · edge-tts · yt-dlp · rembg · torch · demucs

---

## 🔑 Requirements

- Windows 10/11
- NVIDIA GPU (for NVENC h264 encoding + rembg acceleration)
- Adobe After Effects 2025 (optional — MP4 pipeline works without it)
- Node.js 18+ (auto-installed via Scoop)
- Python 3.10+ (system Python used to create venv)
- Git

---

## 🤝 Contributing

PRs welcome! Key areas:
- `install.sh` macOS/Linux support
- Web UI wrapper (Gradio/Flask)
- More Remotion compositions (timelines, bar charts, counters)
- More edge-tts voices / language support

---

## 📄 License

MIT — free for personal and commercial use.
