---
name: killshot-lyrics-style
description: |
  Mixed-font editorial kinetic lyric edit style inspired by Magdalena Bay "Killshot" (Meraki aesthetic).
  Use when the user asks for aesthetic mixed-font lyrics edits, additive word-cluster typography,
  hollow/outlined + script + tall-condensed font pairings, tiled repeating lyric walls, or high-contrast beat-flipping lyric animations.
---

# Killshot Editorial Lyrics Edit Style

## Core Visual Grammar
1. **Mixed-Font Typography Pairings (3–4 voices per phrase):**
   - **Calligraphy / Script:** For soft/connecting words (`oh`, `you`, `tu`, `jaana`, `dil`) — italic serif or flowing script (`Georgia italic`, `Brush Script MT`, `Playfair Display italic`).
   - **Tall Condensed Display:** For anchor nouns/verbs (`GOD`, `HIT`, `KILL`, `TAARIF`, `APSARA`) — tight-tracked bold sans/condensed (`Impact`, `Poppins ExtraBold`, `Oswald`).
   - **Hollow / Outlined Display:** For contrast punch (`MAKE`, `SHOT`, `HOOBAAHOO`, `ROOBAROO`) — `-webkit-text-stroke: 3px <accent>; color: transparent;`.
   - **Classic Editorial Serif:** For rhythmic connectors (`can`, `me`, `se`, `na`) — clean serif (`Georgia`, `Times New Roman`).

2. **Word-by-Word Additive Cluster Reveals:**
   - Instead of showing a full sentence at once, stagger words **beat-by-beat** into a tight asymmetrical visual cluster (e.g., word 1 top-left, word 2 big center-right, word 3 below-left, word 4 outlined bottom).
   - Each word pops in crisply (`scale: 0.78 -> 1.04 -> 1.0` over `0.10–0.14s` with `back.out(2.0)`).

3. **Tiled Repeating Hook Wall:**
   - On chorus/hook beats, display a repeating multi-row tiled background of the hook word (`killshot killshot killshot` / `apsara apsara apsara`) at medium opacity behind a large hollow/outlined foreground word.

4. **High-Contrast Beat Flips & Texture:**
   - Alternate cleanly on strong beats between dark/moody frames (light/pastel/outlined text) and bright/washed frames (dark/solid ink text) or warm halation flashes.
   - Layer subtle diagonal rain/light streaks and 35mm film grain over the composition.
