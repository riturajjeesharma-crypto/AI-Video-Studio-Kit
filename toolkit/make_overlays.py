"""
Generates 3 lightweight, seamless 1080p loopable video overlays on GPU NVENC:
1. film_grain_1080p.mp4 (35mm moving grain for Overlay blend)
2. light_burn_1080p.mp4 (Warm golden-amber film light-leak flare for Screen blend)
3. dust_bokeh_1080p.mp4 (Drifting warm dust & bokeh orbs for Screen blend)
"""
import os
import math
import subprocess
import numpy as np
import cv2

W, H, FPS = 1920, 1080, 30

def _open_nvenc(out_mp4):
    cmd = [
        "ffmpeg", "-y", "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{W}x{H}", "-pix_fmt", "bgr24", "-r", str(FPS), "-i", "-",
        "-c:v", "h264_nvenc", "-preset", "p4", "-cq", "20", "-pix_fmt", "yuv420p", out_mp4
    ]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)

def generate_overlays(out_dir=r"E:\AI-Video-Production\overlays"):
    os.makedirs(out_dir, exist_ok=True)
    rng = np.random.default_rng(7)

    # 1. 35mm Film Grain (4s loop = 120 frames)
    p1 = os.path.join(out_dir, "film_grain_1080p.mp4")
    proc = _open_nvenc(p1)
    for _ in range(120):
        # Generate at 960x540 and upscale for organic 35mm grain size + fast speed
        g = rng.normal(128, 26, (540, 960)).clip(0, 255).astype(np.uint8)
        g_up = cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)
        frame = cv2.cvtColor(g_up, cv2.COLOR_GRAY2BGR)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    proc.wait()

    # 2. Warm Light-Burn Leak (6s loop = 180 frames)
    p2 = os.path.join(out_dir, "light_burn_1080p.mp4")
    proc = _open_nvenc(p2)
    for f in range(180):
        t = f / 180.0
        canvas = np.zeros((H, W, 3), dtype=np.uint8)
        cx = int(W * (0.2 + 0.6 * (0.5 - 0.5 * math.cos(2 * math.pi * t))))
        cy = int(H * (0.3 + 0.2 * math.sin(2 * math.pi * t)))
        intensity = 0.35 + 0.65 * (0.5 - 0.5 * math.cos(2 * math.pi * t * 2))
        cv2.circle(canvas, (cx, cy), 460, (int(70 * intensity), int(150 * intensity), int(255 * intensity)), -1)
        cv2.circle(canvas, (W - cx, H - cy), 340, (int(40 * intensity), int(110 * intensity), int(220 * intensity)), -1)
        canvas = cv2.GaussianBlur(canvas, (151, 151), 0)
        proc.stdin.write(canvas.tobytes())
    proc.stdin.close()
    proc.wait()

    # 3. Dust & Golden Bokeh Motes (8s loop = 240 frames)
    p3 = os.path.join(out_dir, "dust_bokeh_1080p.mp4")
    proc = _open_nvenc(p3)
    N = 45
    bx = rng.uniform(0, W, N)
    by = rng.uniform(0, H, N)
    br = rng.choice([3, 5, 8, 14, 22], N)
    ph = rng.uniform(0, 6.28, N)
    cyc = rng.choice([1, 2], N)
    for f in range(240):
        t = f / 240.0
        canvas = np.zeros((H, W, 3), dtype=np.uint8)
        for i in range(N):
            y = int((by[i] - t * cyc[i] * H) % H)
            x = int((bx[i] + 45.0 * math.sin(2 * math.pi * t + ph[i])) % W)
            tw = 0.45 + 0.55 * math.sin(2 * math.pi * t * 2 + ph[i])
            col = (int(120 * tw), int(195 * tw), int(255 * tw))
            cv2.circle(canvas, (x, y), int(br[i]), col, -1, cv2.LINE_AA)
        canvas = cv2.GaussianBlur(canvas, (9, 9), 0)
        proc.stdin.write(canvas.tobytes())
    proc.stdin.close()
    proc.wait()
    return [p1, p2, p3]

if __name__ == "__main__":
    print("Generated overlays:", generate_overlays())
