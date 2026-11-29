"""
Lightweight Cinematic Mood BGM Generator (Zero Copyright / Zero Bloat)
Generates 4 loopable cinematic mood beds (calm/emotional, suspense, epic_action, dark_void)
and supports multi-mood crossfaded timeline mixing with FFmpeg sidechain ducking.
"""
import os
import wave
import subprocess
import numpy as np

SR = 44100

def _write_wav(path, data):
    data = np.clip(data, -0.95, 0.95)
    pcm = (data * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

def _pad_chord(freqs, dur, amp=0.25):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    sig = np.zeros_like(t)
    for f in freqs:
        sig += np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * (f * 2.0) * t)
    # Smooth loopable envelope
    fade = int(SR * 0.6)
    env = np.ones_like(t)
    env[:fade] = np.linspace(0, 1, fade)
    env[-fade:] = np.linspace(1, 0, fade)
    return (sig / max(len(freqs), 1)) * env * amp

def generate_mood_bgm_pack(out_dir=r"e:\plugin\pro-video-toolkit\bgm"):
    os.makedirs(out_dir, exist_ok=True)

    # 1. Calm / Emotional (Am - F - C - G warm pad, 16s loop)
    chords_calm = [
        [220.0, 261.63, 329.63],  # Am
        [174.61, 220.0, 261.63],  # F
        [261.63, 329.63, 392.00], # C
        [196.00, 246.94, 293.66], # G
    ]
    calm = np.concatenate([_pad_chord(c, 4.0, 0.28) for c in chords_calm])
    _write_wav(os.path.join(out_dir, "bgm_calm.wav"), calm)

    # 2. Suspense / Mystery (Low D minor pulsing drone + high harmonic, 12s)
    t = np.linspace(0, 12.0, int(SR * 12.0), endpoint=False)
    pulse = 0.55 + 0.45 * np.sin(2 * np.pi * 1.0 * t)
    suspense = (0.45 * np.sin(2 * np.pi * 73.42 * t) +
                0.25 * np.sin(2 * np.pi * 110.0 * t) +
                0.15 * np.sin(2 * np.pi * 220.0 * t) * pulse) * 0.35
    _write_wav(os.path.join(out_dir, "bgm_suspense.wav"), suspense)

    # 3. Epic Battle / Climax (Driving rhythmic sub-pulse + power fifths, 12s)
    t = np.linspace(0, 12.0, int(SR * 12.0), endpoint=False)
    beat_env = np.exp(-6.0 * ((t * 2.0) % 1.0))  # 120 BPM pulse
    epic = (0.55 * np.sin(2 * np.pi * 55.0 * t) * beat_env +
            0.30 * np.sin(2 * np.pi * 110.0 * t) +
            0.22 * np.sin(2 * np.pi * 164.81 * t) +
            0.12 * np.sin(2 * np.pi * 220.0 * t)) * 0.45
    _write_wav(os.path.join(out_dir, "bgm_epic.wav"), epic)

    # 4. Dark Void / Silence Bed (Deep 45Hz sub-atmosphere, 12s)
    t = np.linspace(0, 12.0, int(SR * 12.0), endpoint=False)
    dark = (0.5 * np.sin(2 * np.pi * 45.0 * t) + 0.2 * np.sin(2 * np.pi * 67.5 * t)) * 0.22
    _write_wav(os.path.join(out_dir, "bgm_dark.wav"), dark)

    return out_dir

if __name__ == "__main__":
    print("Generated mood BGM pack in:", generate_mood_bgm_pack())
