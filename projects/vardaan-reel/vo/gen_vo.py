import asyncio
import json
import os
import subprocess
import edge_tts

VOICE = "hi-IN-MadhurNeural"
RATE = "+15%"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

LINES = [
    ("01_hook1", "AI ये कर लेगा, वो कर लेगा..."),
    ("02_hook2", "AI ने editors को replace कर दिया, motion designers को replace कर दिया!"),
    ("03_hook3", "अरे भाई, AI है कौन? और ये सब करेगा कैसे?"),
    ("04_intro", "तो इसी सवाल का जवाब देने के लिए मैंने आपके लिए बनाया है एक GitHub repository, जिसका नाम है VARDAN."),
    ("05_repo1", "इसके अंदर मैंने अलग-अलग AI editing skills को एक जगह organize किया है. चलो दिखाता हूँ आपको!"),
    ("06_repo2", "ये देखो इसका GitHub repository... और इसके अंदर मौजूद हैं अलग-अलग folders, skills और workflows."),
    ("07_skills1", "यहाँ आपको मिलेंगी 40 से भी ज्यादा skills, जो AI को अलग-अलग creative tasks करने में मदद करती हैं."),
    ("08_skills2", "चाहे video editing हो, sound design हो, motion graphics हो, visual effects हों या creative automation... हर काम के लिए अलग-अलग skills!"),
    ("09_edit", "मतलब अब सिर्फ AI से बात नहीं करनी... आप उसे सही skills और workflows देकर professional creative tasks भी करवा सकते हो. और यही है VARDAN की असली ताकत!"),
    ("10_cta", "तो अगर आपको भी VARDAN चाहिए, तो कमेंट करो VARDAN. मैं आपको इसका GitHub repository और इसे setup करने का step-by-step process भेज दूँगा. और हाँ, इसे save करना मत भूलना! मिलते हैं अगले वीडियो में."),
]

GAPS = [0.18, 0.22, 0.35, 0.22, 0.20, 0.25, 0.18, 0.30, 0.32, 0.60]


def ffprobe_dur(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip())


async def gen_all():
    for name, text in LINES:
        mp3 = os.path.join(OUT_DIR, f"{name}.mp3")
        wav = os.path.join(OUT_DIR, f"{name}.wav")
        if os.path.exists(wav) and os.path.getsize(wav) > 1000:
            continue
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                await comm.save(mp3)
                break
            except Exception as e:
                if attempt == 2:
                    raise
                await asyncio.sleep(2.0)
        # Convert to 48kHz mono wav and trim leading/trailing silence
        subprocess.run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", mp3,
            "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse",
            "-ar", "48000", "-ac", "1", wav,
        ], check=True)


def assemble():
    timings = []
    t = 0.25  # initial breath before first word
    inputs = []
    filter_parts = []
    for idx, (name, text) in enumerate(LINES):
        wav = os.path.join(OUT_DIR, f"{name}.wav")
        dur = ffprobe_dur(wav)
        timings.append({"id": name, "text": text, "start": round(t, 3), "end": round(t + dur, 3), "dur": round(dur, 3)})
        inputs.extend(["-i", wav])
        delay_ms = int(round(t * 1000))
        filter_parts.append(f"[{idx}]adelay={delay_ms}|{delay_ms}[a{idx}]")
        t += dur + GAPS[idx]

    total_dur = round(t, 2)
    mix_labels = "".join(f"[a{i}]" for i in range(len(LINES)))
    filter_complex = ";".join(filter_parts) + f";{mix_labels}amix=inputs={len(LINES)}:normalize=0,apad=whole_dur={total_dur}[out]"
    out_wav = os.path.join(OUT_DIR, "vo_full.wav")
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        *inputs, "-filter_complex", filter_complex, "-map", "[out]",
        "-ar", "48000", "-ac", "1", out_wav,
    ], check=True)

    meta = {"total_dur": total_dur, "lines": timings}
    with open(os.path.join(OUT_DIR, "timings.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(gen_all())
    assemble()
