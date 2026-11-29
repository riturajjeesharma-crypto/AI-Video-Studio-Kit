---
name: ae-pro-director
description: |
  Pro After Effects 2025 Director & Motion Engine skill using AE-Bridge v2 (ae_builder.jsx + ae_runner.py).
  Use when building editable .aep projects with 2.5D Z-depth parallax (inpainted/blurred BG + rembg FG cutouts),
  Rack-Focus blur, Whip-Zoom Optics Compensation, Warm Light-Burn transitions, Audio-Reactive beat pulses,
  animated Shape accent lines, Glow/Drop Shadow effects, .ffx presets, and mixed-font kinetic typography.
---

# AE Pro Director (After Effects 2025 Engine v2)

## Architecture
Always build editable `.aep` projects via `E:\AI-Video-Production\AE-Bridge\ae_runner.py` and `ae_builder.jsx` (`v2`).

## Pro Features Available in `project_spec.json`
1. **3D Camera & Parallax (`scenes[]`):**
   - `bgPath` sits at `Z = +300` (`1.31x` scale); `fgPath` (`rembg` cutout) sits at `Z = 0` (`1.12x` scale) with locked `Main_3D_Camera` (`Z = -1800`).
   - **Rule:** Never leave a duplicate subject in `bgPath` when `fgPath` is used — either use an inpainted clean `bgPath` or a distinct blurred backdrop (`bgBlur: 25`).
   - `transition`: `"light_burn"` (warm creamy-white screen flash) or `"whip_zoom"` (`ADBE Optics Compensation` FOV warp).
   - `fgShadow: true` adds soft 3D separation shadow behind the cutout.
   - `bgPreset` / `fgPreset`: Path to any `.ffx` After Effects preset file.
   - `handheldWiggle: true`: Adds `wiggle(1.5, 6)` expression to `Camera_Rig_Null`.
2. **Audio-Reactive Beats & Optical Glow:**
   - `beatPulses: [1.00, 1.51, ...]`: Adds `ADBE Geometry2` transform scale pulses (`100% -> 103.5% -> 100%`) on an adjustment layer.
   - `cinematicGlow: true`: Adds subtle `ADBE Glo2` optical bloom.
3. **Vector Accent Shapes (`shapes[]`):**
   - Animated expanding bars/dividers (`{start, end, x, y, width, height, color}`).
4. **Mixed-Font Kinetic Text (`captions[]`):**
   - Supports `font` (`"Impact"`, `"Arial-Black"`, `"Georgia-Italic"`, `"Arial-BoldMT"`), `hollow: true`, `shadow: true`, `y` positioning, and `preset`.
