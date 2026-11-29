"""
Unlimited Free Scene Image Generator (Zero PC Load)
Conquers Limitation 1: Generates unlimited 16:9 or 9:16 scene illustrations via Pollinations Flux.
"""
import os
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

def generate_image(prompt, out_path, width=1280, height=720, seed=42, retries=3):
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    if os.path.exists(out_path) and os.path.getsize(out_path) > 10000:
        return True, out_path
    q = urllib.parse.quote(prompt)
    url = f"https://image.pollinations.ai/prompt/{q}?width={width}&height={height}&nologo=true&model=flux&seed={seed}"
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = resp.read()
            if len(data) > 10000:
                with open(out_path, "wb") as f:
                    f.write(data)
                return True, out_path
        except Exception as e:
            if attempt == retries - 1:
                return False, f"{out_path}: {e}"
            time.sleep(1.5 * (attempt + 1))
    return False, out_path

def generate_batch(tasks, max_workers=4):
    """tasks: list of dicts {prompt, out_path, width?, height?, seed?}"""
    def _run(item):
        return generate_image(
            item["prompt"],
            item["out_path"],
            item.get("width", 1280),
            item.get("height", 720),
            item.get("seed", 42),
        )
    with ThreadPoolExecutor(max_workers=max_workers) as ex:
        return list(ex.map(_run, tasks))

if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 3:
        ok, msg = generate_image(sys.argv[1], sys.argv[2])
        print("OK:" if ok else "ERR:", msg)
