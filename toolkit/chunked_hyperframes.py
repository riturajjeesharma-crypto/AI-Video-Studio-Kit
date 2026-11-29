"""
Chunked HyperFrames Stitcher (Conquers Limitation 4)
Renders long stories as clean 30-60s HyperFrames chapters and stitches them via FFmpeg NVENC
with zero Chrome memory bloat or black-frame bugs.
"""
import os
import subprocess

def stitch_chapters(chapter_mp4s, out_mp4, audio_path=None, subtitles_ass=None):
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    list_path = out_mp4 + ".concat.txt"
    with open(list_path, "w", encoding="utf-8") as f:
        for p in chapter_mp4s:
            safe_p = os.path.abspath(p).replace("\\", "/")
            f.write(f"file '{safe_p}'\n")

    cmd = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list_path]
    if audio_path:
        cmd += ["-i", audio_path]

    vf_parts = []
    if subtitles_ass:
        ass_escaped = os.path.abspath(subtitles_ass).replace("\\", "/").replace(":", "\\:")
        vf_parts.append(f"ass='{ass_escaped}'")

    if vf_parts:
        cmd += ["-vf", ",".join(vf_parts), "-c:v", "h264_nvenc", "-preset", "p4", "-cq", "18", "-pix_fmt", "yuv420p"]
    else:
        cmd += ["-c:v", "copy"]

    if audio_path:
        cmd += ["-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd.append(out_mp4)
    subprocess.run(cmd, check=True)
    os.remove(list_path)
    return out_mp4
