"""4 core premium Hindi neural voice lines — one per app function.
Replaces the old 28-line set. Output -> audio-core/*.mp3
Uses Microsoft Edge neural voices (no API key).
"""
import asyncio
import os
import sys

from edge_tts import Communicate

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio-core")
os.makedirs(OUT, exist_ok=True)

MADHUR = "hi-IN-MadhurNeural"   # confident analyst
SWARA = "hi-IN-SwaraNeural"     # warm confirmation

# function: (voice, Hindi line, rate, pitch)
LINES = {
    "register": (MADHUR, "नया खाता बनाएँ। पंजीकरण पूरा होते ही प्रो पैनल सक्रिय हो जाएगा।", "+3%", "-2Hz"),
    "demo":     (MADHUR, "तीन फ्री डायमंड टेस्ट शुरू। तीनों राउंड का नतीजा सौ प्रतिशत सही दिखेगा।", "+4%", "-2Hz"),
    "deposit":  (MADHUR, "अब दो हज़ार रुपये जमा करें। इसके बाद हैक का एल्गोरिदम पूरी तरह चलेगा और आपको विजय मिलेगी।", "+3%", "-2Hz"),
    "win":      (SWARA,  "बधाई हो! विजय कन्फ़र्म। अगला राउंड पहले से तैयार है।", "+2%", "+1Hz"),
}


async def render(name, voice, text, rate, pitch):
    path = os.path.join(OUT, name + ".mp3")
    for attempt in range(3):
        try:
            c = Communicate(text, voice, rate=rate, pitch=pitch)
            await c.save(path)
            size = os.path.getsize(path)
            if size < 2500:
                raise RuntimeError("too small: %d" % size)
            print("%-10s %7d bytes  %s" % (name, size, voice))
            return True
        except Exception as exc:
            if attempt == 2:
                print("%-10s FAILED %s" % (name, exc), file=sys.stderr)
                return False
            await asyncio.sleep(1.5)


async def main():
    results = await asyncio.gather(*(render(n, v, t, r, p) for n, (v, t, r, p) in LINES.items()))
    ok = sum(1 for x in results if x)
    print("CORE AUDIO: %d/%d tracks -> %s" % (ok, len(LINES), OUT))
    return 0 if ok == len(LINES) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
