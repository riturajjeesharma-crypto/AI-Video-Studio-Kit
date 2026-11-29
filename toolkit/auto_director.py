"""
Dialogue-by-Dialogue Auto-Director (Zero-Touch Pro Story Pipeline)
Takes a Whisper transcript.json + audio file + optional character bible,
plans 4-8s visual beats with mood classification, generates unlimited scenes,
renders 2.5D parallax clips on GPU, adds SFX & ducked mood BGM, and exports 1080p MP4.
"""
import os
import json
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_images
import depth_parallax
import sfx_and_mixer
import bgm_generator
import smart_subtitles
import chunked_hyperframes

MOOD_KEYWORDS = {
    "epic": ["fight", "battle", "war", "attack", "lightning", "stormbreaker", "destroy", "explosion", "army", "shield", "clash", "power"],
    "suspense": ["doom", "incursion", "secret", "crack", "portal", "collapse", "danger", "strange", "warning", "disappear", "multiverse"],
    "dark": ["darkness", "silence", "dead", "end", "void", "alone", "black", "abandoned", "destroyed"],
    "calm": ["peaceful", "home", "life", "son", "wife", "peggy", "sunset", "normal", "remember", "family"],
}

def classify_mood(text):
    low = text.lower()
    scores = {m: sum(1 for kw in kws if kw in low) for m, kws in MOOD_KEYWORDS.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else "suspense"

def plan_beats(whisper_json_path, min_beat_sec=4.5, max_beat_sec=8.5, character_bible=None):
    """Group Whisper segments into crisp 4.5-8.5s visual beats with mood & consistent prompts."""
    with open(whisper_json_path, encoding="utf-8") as f:
        segs = json.load(f)["transcription"]

    char_prefix = character_bible or "dark cinematic comic-book concept art, dramatic volumetric lighting, 16:9 widescreen, no text, "
    beats = []
    cur_text = []
    cur_start = None
    for seg in segs:
        t0 = seg["offsets"]["from"] / 1000.0
        t1 = seg["offsets"]["to"] / 1000.0
        txt = smart_subtitles.clean_hinglish(seg["text"])
        if not txt:
            continue
        if cur_start is None:
            cur_start = t0
        cur_text.append(txt)
        dur = t1 - cur_start
        if dur >= min_beat_sec and (txt.endswith((".", "?", "!")) or dur >= max_beat_sec):
            joined = " ".join(cur_text)
            mood = classify_mood(joined)
            beats.append({
                "index": len(beats),
                "start": cur_start,
                "end": t1,
                "duration": round(t1 - cur_start, 3),
                "text": joined,
                "mood": mood,
                "prompt": f"{char_prefix}{mood} atmosphere, scene depicting: {joined[:160]}"
            })
            cur_text = []
            cur_start = None
    if cur_text and cur_start is not None:
        t1 = segs[-1]["offsets"]["to"] / 1000.0
        joined = " ".join(cur_text)
        mood = classify_mood(joined)
        beats.append({
            "index": len(beats),
            "start": cur_start,
            "end": t1,
            "duration": round(max(1.0, t1 - cur_start), 3),
            "text": joined,
            "mood": mood,
            "prompt": f"{char_prefix}{mood} atmosphere, scene depicting: {joined[:160]}"
        })
    return beats

if __name__ == "__main__":
    # Dry-run planner test if given a transcript JSON
    if len(sys.argv) >= 2:
        beats = plan_beats(sys.argv[1])
        print(f"Planned {len(beats)} dialogue-synced visual beats!")
        for b in beats[:5]:
            print(f"  Beat {b['index']:03d} [{b['start']:.1f}s-{b['end']:.1f}s] ({b['mood']}): {b['text'][:65]}...")
