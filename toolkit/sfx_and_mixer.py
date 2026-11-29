"""
Free Cinematic SFX Pack Generator & Auto-Ducking Audio Mixer
Conquers Limitation 3: Generates copyright-free SFX locally + mixes narration & BGM with FFmpeg sidechaincompress.
"""
import os
import wave
import subprocess
import numpy as np

SR = 44100

def _save_wav(path, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

def generate_sfx_pack(out_dir=r"e:\plugin\pro-video-toolkit\sfx"):
    os.makedirs(out_dir, exist_ok=True)
    rng = np.random.default_rng(42)

    # 1. Deep Bass Impact (1.8s)
    t = np.linspace(0, 1.8, int(SR * 1.8), endpoint=False)
    freq = 95.0 * np.exp(-3.5 * t) + 32.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    impact = np.sin(phase) * np.exp(-2.8 * t) + 0.15 * rng.normal(0, 1, len(t)) * np.exp(-7.0 * t)
    _save_wav(os.path.join(out_dir, "bass_impact.wav"), impact * 0.9)

    # 2. Cinematic Whoosh (1.2s)
    t = np.linspace(0, 1.2, int(SR * 1.2), endpoint=False)
    env = np.sin(np.pi * t / 1.2) ** 2
    noise = rng.normal(0, 1, len(t))
    # Simple moving average lowpass sweep approximation
    whoosh = np.convolve(noise, np.ones(25) / 25.0, mode="same") * env * 1.8
    _save_wav(os.path.join(out_dir, "whoosh.wav"), whoosh)

    # 3. Tension Riser (3.0s)
    t = np.linspace(0, 3.0, int(SR * 3.0), endpoint=False)
    freq = 55.0 * (2.0 ** (t * 1.1))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    riser = (0.6 * np.sin(phase) + 0.25 * np.sin(2 * phase)) * (t / 3.0) ** 1.7
    _save_wav(os.path.join(out_dir, "riser.wav"), riser * 0.8)

    # 4. Thunder Rumble (3.5s)
    t = np.linspace(0, 3.5, int(SR * 3.5), endpoint=False)
    rumble = np.convolve(rng.normal(0, 1, len(t)), np.ones(140) / 140.0, mode="same")
    crack = rng.normal(0, 1, len(t)) * np.exp(-18.0 * t)
    thunder = (rumble * 4.5 * np.exp(-0.7 * t) + crack * 0.6)
    _save_wav(os.path.join(out_dir, "thunder_rumble.wav"), thunder)

    # 5. Dark Atmospheric Drone (10.0s loopable)
    t = np.linspace(0, 10.0, int(SR * 10.0), endpoint=False)
    drone = (0.45 * np.sin(2 * np.pi * 55.0 * t) +
             0.30 * np.sin(2 * np.pi * 82.41 * t) +
             0.20 * np.sin(2 * np.pi * 110.0 * t)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.2 * t))
    _save_wav(os.path.join(out_dir, "dark_drone.wav"), drone * 0.35)
    return out_dir

def mix_narration_and_bgm(narration_wav, bgm_audio, out_audio, bgm_volume=0.22):
    """Mix narration + looping BGM with automatic sidechain ducking."""
    cmd = [
        "ffmpeg", "-y",
        "-i", narration_wav,
        "-stream_loop", "-1", "-i", bgm_audio,
        "-filter_complex",
        f"[1:a]volume={bgm_volume}[bgm];"
        f"[0:a]asplit=2[voice][sc];"
        f"[bgm][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=450[ducked];"
        f"[voice][ducked]amix=inputs=2:duration=first:dropout_transition=2[out]",
        "-map", "[out]", "-c:a", "aac", "-b:a", "192k", out_audio
    ]
    return subprocess.run(cmd, check=True)

if __name__ == "__main__":
    d = generate_sfx_pack()
    print("Generated SFX pack in:", d)
