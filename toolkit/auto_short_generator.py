"""
auto_short_generator.py  —  MoneyPrinterTurbo-style Short Video Automation
Part of AI-Video-Studio-Kit  |  https://github.com/riturajjeesharma-crypto/AI-Video-Studio-Kit

Pipeline:
  script/topic → TTS (edge-tts) → stock clips (yt-dlp Pexels/Pixabay) →
  auto subtitles (whisper-cpp) → AE-Bridge or HyperFrames render → MP4 output

Usage:
    python toolkit/auto_short_generator.py \
        --topic "5 productivity hacks" \
        --lang hi \
        --voice hi-IN-MadhurNeural \
        --duration 60 \
        --output E:/AI-Video-Production/Edited-Videos/short_output.mp4
"""

import argparse
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

# ---------------------------------------------------------------------------
# PATHS  (all on E: drive)
# ---------------------------------------------------------------------------
BASE        = Path("E:/AI-Video-Production")
VENV_PY     = BASE / "video-tools/Scripts/python.exe"
VENV_EDGE   = BASE / "video-tools/Scripts/edge-tts.exe"
YTDLP       = BASE / "video-tools/Scripts/yt-dlp.exe"
WHISPER     = Path(os.environ.get("WHISPER_CLI", "whisper-cli"))   # from Scoop
FFMPEG      = "ffmpeg"
AE_RUNNER   = Path(__file__).parent.parent / "AE-Bridge/ae_runner.py"
STOCK_DIR   = BASE / "stock_clips"
TTS_DIR     = BASE / "tts_cache"
SUBTITLE_DIR= BASE / "subtitles"

for d in [STOCK_DIR, TTS_DIR, SUBTITLE_DIR]:
    d.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. SCRIPT GENERATION  (simple topic → bullet points via Gemini or fallback)
# ---------------------------------------------------------------------------
def generate_script(topic: str, duration_s: int, lang: str = "en") -> list[str]:
    """Returns a list of sentences for the voiceover script."""
    # Try Gemini API if available, else use canned template
    try:
        import google.generativeai as genai
        model = genai.GenerativeModel("gemini-2.0-flash")
        words_target = int(duration_s * 2.5)   # ~150 wpm
        prompt = (
            f"Write a {duration_s}-second short-form video script about: '{topic}'.\n"
            f"Language: {lang}. Target ~{words_target} words.\n"
            f"Return only the voiceover text, no stage directions."
        )
        resp = model.generate_content(prompt)
        text = resp.text.strip()
    except Exception:
        # Fallback: simple template
        text = (
            f"Aaj hum baat karte hain {topic} ke baare mein. "
            f"Yeh ek bahut important topic hai. "
            f"Is video mein aap seekhenge best tips aur tricks. "
            f"Chaliye shuru karte hain!"
        )
    sentences = [s.strip() for s in text.replace("\n", " ").split(".") if s.strip()]
    return sentences


# ---------------------------------------------------------------------------
# 2. TTS  (edge-tts)
# ---------------------------------------------------------------------------
async def _run_tts(text: str, voice: str, out_path: Path):
    """Async edge-tts call."""
    proc = await asyncio.create_subprocess_exec(
        str(VENV_EDGE), "--voice", voice, "--text", text, "--write-media", str(out_path),
        stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL,
    )
    await proc.wait()


def tts_to_file(text: str, voice: str, out_path: Path):
    asyncio.run(_run_tts(text, voice, out_path))


# ---------------------------------------------------------------------------
# 3. STOCK CLIP SEARCH  (yt-dlp — Pixabay / Pexels public search URLs)
# ---------------------------------------------------------------------------
STOCK_SOURCES = [
    # Pixabay free-to-use search
    "https://pixabay.com/videos/search/{query}/",
    # Pexels free video (requires API key — optional)
]

def download_stock_clips(keywords: list[str], out_dir: Path, n_clips: int = 3) -> list[Path]:
    """
    Download n_clips stock videos matching keywords using yt-dlp.
    Falls back to a loopable overlay if download fails.
    """
    clips = []
    for kw in keywords[:n_clips]:
        safe_kw = kw.replace(" ", "_")
        out_file = out_dir / f"stock_{safe_kw}.mp4"
        if out_file.exists():
            clips.append(out_file)
            continue
        # Try yt-dlp with ytsearch (YouTube royalty-free label filter)
        url = f"ytsearch1:{kw} royalty free no copyright"
        cmd = [
            str(YTDLP), url,
            "-f", "mp4[height<=720]",
            "-o", str(out_file),
            "--quiet", "--no-warnings",
            "--max-downloads", "1",
        ]
        try:
            subprocess.run(cmd, timeout=60, check=True)
            clips.append(out_file)
        except Exception as e:
            print(f"[WARN] Stock clip download failed for '{kw}': {e}")
            # Use overlay as fallback
            fallback = BASE / "overlays/film_grain_1080p.mp4"
            if fallback.exists():
                clips.append(fallback)
    return clips


# ---------------------------------------------------------------------------
# 4. WHISPER AUTO-SUBTITLES
# ---------------------------------------------------------------------------
def transcribe_to_srt(audio_path: Path, out_srt: Path) -> Path:
    """Run whisper-cpp on audio and produce SRT file."""
    model = Path.home() / ".cache/hyperframes/whisper/models/ggml-small.bin"
    cmd = [
        str(WHISPER), "-m", str(model),
        "-f", str(audio_path),
        "--output-srt",
        "--output-file", str(out_srt.with_suffix("")),
    ]
    try:
        subprocess.run(cmd, timeout=300, check=True)
    except Exception as e:
        print(f"[WARN] Whisper transcription failed: {e}")
    return out_srt if out_srt.exists() else None


# ---------------------------------------------------------------------------
# 5. VIDEO ASSEMBLY  (FFmpeg concat + subtitles + TTS audio)
# ---------------------------------------------------------------------------
def assemble_video(
    clips: list[Path],
    audio: Path,
    srt: Path | None,
    output: Path,
    duration_s: int,
):
    """Concat stock clips, mix TTS audio, burn subtitles."""
    with tempfile.TemporaryDirectory() as tmp:
        concat_list = Path(tmp) / "concat.txt"
        concat_list.write_text(
            "\n".join(f"file '{c.as_posix()}'" for c in clips), encoding="utf-8"
        )
        # Step 1: concat clips
        concat_out = Path(tmp) / "concat.mp4"
        subprocess.run([
            FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
            "-t", str(duration_s), "-c:v", "libx264", "-an", str(concat_out),
        ], check=True, capture_output=True)

        # Step 2: add TTS audio
        with_audio = Path(tmp) / "with_audio.mp4"
        subprocess.run([
            FFMPEG, "-y", "-i", str(concat_out), "-i", str(audio),
            "-c:v", "copy", "-c:a", "aac",
            "-shortest", str(with_audio),
        ], check=True, capture_output=True)

        # Step 3: burn subtitles (optional)
        if srt and srt.exists():
            subprocess.run([
                FFMPEG, "-y", "-i", str(with_audio),
                "-vf", f"subtitles={srt.as_posix()}:force_style='FontName=Arial,FontSize=18,PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,Outline=1'",
                "-c:v", "h264_nvenc", "-b:v", "5M", "-c:a", "copy", str(output),
            ], check=True, capture_output=True)
        else:
            subprocess.run([
                FFMPEG, "-y", "-i", str(with_audio),
                "-c:v", "h264_nvenc", "-b:v", "5M", "-c:a", "copy", str(output),
            ], check=True, capture_output=True)

    print(f"[OK] Short video saved → {output}")


# ---------------------------------------------------------------------------
# MAIN
# ---------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description="Auto Short Video Generator (MoneyPrinterTurbo-style)")
    ap.add_argument("--topic",    required=True,  help="Video topic / keywords")
    ap.add_argument("--lang",     default="hi",   help="Script language code (hi/en/...)")
    ap.add_argument("--voice",    default="hi-IN-MadhurNeural", help="edge-tts voice name")
    ap.add_argument("--duration", type=int, default=60, help="Target duration in seconds")
    ap.add_argument("--output",   default=str(BASE / "Edited-Videos/auto_short.mp4"), help="Output MP4 path")
    ap.add_argument("--use-ae",   action="store_true", help="Render via AE-Bridge instead of FFmpeg")
    args = ap.parse_args()

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    print(f"[1/5] Generating script for: {args.topic}")
    sentences = generate_script(args.topic, args.duration, args.lang)
    full_script = ". ".join(sentences)
    print(f"      Script ({len(full_script)} chars): {full_script[:80]}...")

    print("[2/5] TTS → audio")
    tts_path = TTS_DIR / f"tts_{args.topic[:20].replace(' ','_')}.mp3"
    tts_to_file(full_script, args.voice, tts_path)
    print(f"      Saved → {tts_path}")

    print("[3/5] Downloading stock clips")
    keywords = args.topic.split()[:3]
    clips = download_stock_clips(keywords, STOCK_DIR, n_clips=3)
    if not clips:
        print("[WARN] No clips found, using overlay fallback")
        clips = [BASE / "overlays/film_grain_1080p.mp4"]

    print("[4/5] Auto-subtitles (Whisper)")
    srt_path = SUBTITLE_DIR / f"{out_path.stem}.srt"
    srt = transcribe_to_srt(tts_path, srt_path)

    print("[5/5] Assembling final video")
    if args.use_ae:
        # Route through AE-Bridge for editable .aep output
        subprocess.run([
            str(VENV_PY), str(AE_RUNNER),
            "--audio", str(tts_path),
            "--output", str(out_path.with_suffix(".aep")),
        ], check=True)
    else:
        assemble_video(clips, tts_path, srt, out_path, args.duration)


if __name__ == "__main__":
    main()
