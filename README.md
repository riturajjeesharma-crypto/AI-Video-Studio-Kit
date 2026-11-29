# AI-Video-Studio-Kit 🎬✨

One-click setup for **Antigravity AI Video Production**, **HyperFrames**, **Lemo-Opuscar**, **2.5D Depth Parallax**, **Auto-Director**, and **Adobe After Effects 2025 AE-Bridge**.

## What You Get in One Click
1. **HyperFrames + Lemo-Opuscar Skills** (`heygen-com/hyperframes`, `lemomo-ai/lemo-opuscar`).
2. **Custom Learned Editing Styles (`skills/`):**
   - `killshot-lyrics-style`: Mixed-font editorial kinetic lyric edits (script + tall condensed + hollow outlined + tiled chorus walls).
   - `epic-25d-storytelling-style`: Documentary 2.5D map fly-overs, `rembg` cutouts over shallow-DOF blurred backdrops, warm golden-white light-burn transitions, and rack-focus titles.
3. **Lightweight Python Video Toolkit (`toolkit/`):**
   - `auto_director.py`: Dialogue-by-dialogue beat planner (`4.5–8.5s` cuts) with mood classification.
   - `depth_parallax.py`: GPU-accelerated (`h264_nvenc`) 2.5D depth parallax clip generator.
   - `sfx_and_mixer.py` & `bgm_generator.py`: Built-in copyright-free SFX (`whoosh`, `bass_impact`, `riser`, `thunder_rumble`, `dark_drone`) + 4 mood BGM tracks with FFmpeg `sidechaincompress` auto-ducking.
   - `smart_subtitles.py`: Script-aligned & Hinglish-cleaned `.ass` subtitle builder.
   - `chunked_hyperframes.py`: Chapter-by-chapter stitcher for long-form (20+ min) HyperFrames videos.
4. **Adobe After Effects 2025 Direct Bridge (`AE-Bridge/`):**
   - `ae_builder.jsx` & `ae_runner.py`: Generates editable `.aep` projects with `Main_3D_Camera`, Z-depth 2.5D `rembg` cutouts, Easy Ease keyframes, dark readability scrim, warm golden halation, audio/SFX, and mixed-font kinetic text layers.

## One-Click Install (Windows PowerShell)
```powershell
git clone https://github.com/riturajjeesharma-crypto/AI-Video-Studio-Kit.git
cd AI-Video-Studio-Kit
.\install.ps1
```

## Prerequisites
- Windows 10/11, Node.js 22+, Python 3.11+, Git
- Optional: NVIDIA GPU (`h264_nvenc`) & Adobe After Effects 2025
