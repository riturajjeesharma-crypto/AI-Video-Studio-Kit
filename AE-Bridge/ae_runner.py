import json
import os
import subprocess
import sys

AFTERFX_EXE = r"C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\AfterFX.exe"
AERENDER_EXE = r"C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\aerender.exe"
BUILDER_JSX = r"E:\AI-Video-Production\AE-Bridge\ae_builder.jsx"

def run_spec(spec_dict, render_out=None, noui=False):
    proj_dir = os.path.dirname(spec_dict["outputAep"])
    os.makedirs(proj_dir, exist_ok=True)

    spec_path = os.path.join(proj_dir, "project_spec.json")
    with open(spec_path, "w", encoding="utf-8") as f:
        json.dump(spec_dict, f, indent=2)

    # Create runner JSX that loads ae_builder.jsx and runs buildProjectFromSpec
    runner_jsx = os.path.join(proj_dir, "run_build.jsx")
    builder_escaped = BUILDER_JSX.replace("\\", "/")
    spec_escaped = spec_path.replace("\\", "/")

    jsx_code = f'''#include "{builder_escaped}"
buildProjectFromSpec("{spec_escaped}");
'''
    with open(runner_jsx, "w", encoding="utf-8") as f:
        f.write(jsx_code)

    cmd = [AFTERFX_EXE]
    if noui:
        cmd.append("-noui")
    cmd.extend(["-r", runner_jsx])

    print(f"Launching After Effects 2025 with script: {runner_jsx}")
    subprocess.Popen(cmd)

if __name__ == "__main__":
    if len(sys.argv) > 1:
        with open(sys.argv[1], "r", encoding="utf-8") as f:
            run_spec(json.load(f))
    else:
        # Demo test spec using verified assets on E: drive
        demo_spec = {
            "projectName": "AE_Bridge_Test",
            "compName": "Bharat_Warrior_25D_Test",
            "width": 1920,
            "height": 1080,
            "fps": 30,
            "duration": 6.0,
            "outputAep": r"E:\AI-Video-Production\AE-Projects\AE-Bridge-Test\AE_Bridge_Test.aep",
            "scenes": [
                {
                    "start": 0.0,
                    "end": 6.0,
                    "bgPath": r"E:\AI-Video-Production\Projects\Bharat-Documentary\assets\scene3_warrior.jpg",
                    "fgPath": r"E:\AI-Video-Production\test-output\warrior_cutout.png",
                    "camZStart": 0,
                    "camZEnd": -220
                }
            ],
            "audio": [
                {
                    "name": "Voiceover",
                    "path": r"E:\AI-Video-Production\test-output\voice_test.mp3",
                    "start": 0.4,
                    "volumeDb": 0
                },
                {
                    "name": "SFX_Whoosh",
                    "path": r"E:\AI-Video-Production\sfx\whoosh.wav",
                    "start": 0.0,
                    "volumeDb": -6
                }
            ],
            "captions": [
                {
                    "text": "BHARAT KA ITIHAS AMAR HAI",
                    "start": 0.5,
                    "end": 3.5,
                    "fontSize": 64
                },
                {
                    "text": "2.5D PARALLAX IN AFTER EFFECTS 2025",
                    "start": 3.6,
                    "end": 5.8,
                    "fontSize": 48
                }
            ]
        }
        run_spec(demo_spec)
