import asyncio
import json
import os
import subprocess
import edge_tts

VOICE = "hi-IN-MadhurNeural"
RATE = "+15%"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

LINES = [
    ("01_s1a", "आजकल AI से कुछ भी करवाया जा सकता है..."),
    ("02_s1b", "लेकिन क्या हो अगर मैं आपको बताऊँ कि मैंने AI के लिए एक ऐसा पूरा editing toolkit बनाया है, जिससे वो आपके लिए professional-level creative काम कर सकता है?"),
    ("03_s1c", "Video editing हो, motion graphics हो, sound designing हो या कुछ और..."),
    ("04_s2", "इसी चीज़ को possible बनाने के लिए मैंने बनाया है आपके लिए एक repository, जिसका नाम है VARDAN."),
    ("05_s3a", "अब एक बार इसका GitHub repository देखो."),
    ("06_s3b", "इसके अंदर मैंने 40 से भी ज़्यादा अलग-अलग AI skills को एक जगह organize किया है."),
    ("07_s4a", "यहाँ आपको अलग-अलग creative tasks के लिए अलग-अलग skills मिलेंगी."),
    ("08_s4b", "हर folder का अपना एक purpose है, और हर skill AI को एक specific task करने में मदद करती है."),
    ("09_s5a", "अब सिर्फ folders दिखाने से कुछ नहीं होगा, चलो देखते हैं ये actually काम कैसे करता है."),
    ("10_s5b", "मैं AI को एक task दूँगा और VARDAN की skills की मदद से उसे पूरा करवाऊँगा."),
    ("11_s6a", "और ये देखो इसका result!"),
    ("12_s6b", "Video editing, motion graphics, transitions, sound design और ऐसे कई creative काम AI की मदद से करवाए जा सकते हैं."),
    ("13_s7a", "तो अगर आपको भी VARDAN explore करना है, तो comment करो VARDAN."),
    ("14_s7b", "मैं आपके साथ इसका GitHub link और पूरा step-by-step setup process share करूँगा. Let's build something crazy with AI!"),
]

GAPS = [0.22, 0.25, 0.35, 0.32, 0.20, 0.32, 0.20, 0.32, 0.20, 0.35, 0.18, 0.35, 0.22, 0.80]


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
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                await comm.save(mp3)
                break
            except Exception:
                if attempt == 3:
                    raise
                await asyncio.sleep(2.0)
        subprocess.run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", mp3,
            "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse",
            "-ar", "48000", "-ac", "1", wav,
        ], check=True)
        await asyncio.sleep(0.4)


def assemble():
    timings = []
    t = 0.25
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
