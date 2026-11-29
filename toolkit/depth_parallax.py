"""
Lightweight 2.5D Depth Parallax Animator (Zero Heavy Models)
Conquers Limitation 2: Turns any 2D scene image into a smooth 2.5D camera parallax MP4 on GPU NVENC.
"""
import os
import math
import subprocess
import numpy as np
import cv2

def estimate_pseudo_depth(img_bgr):
    """Fast edge-aware + vertical-gradient pseudo-depth map (0=far, 1=near) when no heavy ML model is loaded."""
    h, w = img_bgr.shape[:2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
    # Lower regions + darker foreground silhouettes tend to be closer in cinematic compositions
    y_grad = np.linspace(0.15, 0.95, h, dtype=np.float32)[:, None]
    y_grad = np.repeat(y_grad, w, axis=1)
    edges = cv2.Canny((gray * 255).astype(np.uint8), 60, 160).astype(np.float32) / 255.0
    edges = cv2.GaussianBlur(edges, (31, 31), 0)
    depth = np.clip(0.55 * y_grad + 0.30 * (1.0 - gray) + 0.15 * edges, 0.0, 1.0)
    depth = cv2.GaussianBlur(depth, (41, 41), 0)
    return depth

def render_parallax_clip(image_path, out_mp4, duration=6.0, fps=30, width=1920, height=1080,
                         pan_x=28.0, pan_y=12.0, zoom=1.08):
    img = cv2.imread(image_path)
    if img is None:
        raise FileNotFoundError(image_path)
    img = cv2.resize(img, (width, height), interpolation=cv2.INTER_LANCZOS4)
    depth = estimate_pseudo_depth(img)
    grid_x, grid_y = np.meshgrid(np.arange(width, dtype=np.float32), np.arange(height, dtype=np.float32))
    cx, cy = width * 0.5, height * 0.5

    n_frames = int(round(duration * fps))
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{width}x{height}", "-pix_fmt", "bgr24", "-r", str(fps), "-i", "-",
        "-c:v", "h264_nvenc", "-preset", "p4", "-cq", "18", "-pix_fmt", "yuv420p", out_mp4
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
    for f in range(n_frames):
        t = f / max(n_frames - 1, 1)
        ease = 0.5 - 0.5 * math.cos(math.pi * t)
        z = 1.0 + (zoom - 1.0) * ease
        dx = (ease - 0.5) * pan_x
        dy = (ease - 0.5) * pan_y
        # Depth-weighted displacement creates real 2.5D parallax between foreground & background
        map_x = (grid_x - cx) / z + cx + dx * (0.4 + 0.9 * depth)
        map_y = (grid_y - cy) / z + cy + dy * (0.4 + 0.9 * depth)
        frame = cv2.remap(img, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    proc.wait()
    return proc.returncode == 0

if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 3:
        ok = render_parallax_clip(sys.argv[1], sys.argv[2])
        print("Parallax OK:", ok)
