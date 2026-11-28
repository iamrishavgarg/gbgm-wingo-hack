"""Premium Hindi neural voice lines for GBGM Wingo Pro panel.

Uses Microsoft Edge neural voices (hi-IN-MadhurNeural / hi-IN-SwaraNeural) —
no API key needed, broadcast-quality Hindi. Output -> audio-premium/*.mp3
Falls back to the existing Google TTS `audio/` folder if a file is missing.
"""
import asyncio
import os
import sys

from edge_tts import Communicate

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio-premium")
os.makedirs(OUT, exist_ok=True)

MADHUR = "hi-IN-MadhurNeural"   # confident analyst voice
SWARA = "hi-IN-SwaraNeural"     # warm confirmations

# name: (voice, text, rate, pitch)
LINES = {
    "boot":          (MADHUR, "जी बी जी एम प्रो मॉड्यूल लोड हो रहा है। प्रीमियम विश्लेषण इंजन कनेक्ट हो गया है।", "+4%", "-2Hz"),
    "lock":          (MADHUR, "एक्सेस लॉक है। नए नंबर से खाता बनाएँ, फिर दो हज़ार का डिपॉज़िट करें।", "+2%", "-2Hz"),
    "register":      (MADHUR, "पुराने खाते ब्लॉक हैं। नए नंबर से रजिस्टर करें, तभी प्रो मोड चलेगा।", "+2%", "-2Hz"),
    "low-balance":   (MADHUR, "बैलेंस दो हज़ार से कम है। डिपॉज़िट पूरा करें, एक्सेस तुरंत अनलॉक होगा।", "+4%", "-3Hz"),
    "unlocked":      (SWARA,  "एक्सेस अनलॉक हो गया। प्रीमियम विन गो विश्लेषण अब सक्रिय है।", "+2%", "+0Hz"),
    "deposit-now":   (MADHUR, "सुरक्षित पेमेंट गेटवे खुल रहा है। डिपॉज़िट के बाद वापस आएँ।", "+3%", "-2Hz"),
    "gateway":       (MADHUR, "गेटवे कनेक्ट हो गया। भुगतान पूरा करते ही प्रो मॉड्यूल चालू होगा।", "+3%", "-2Hz"),
    "welcome":       (SWARA,  "जी बी जी एम प्रो पैनल में आपका स्वागत है।", "+0%", "+1Hz"),
    "parikshan":     (MADHUR, "परीक्षण मोड शुरू। सिस्टम अभी कैलिब्रेट हो रहा है।", "+2%", "-2Hz"),
    "analysis-1":    (MADHUR, "पिछले पाँच राउंड का पैटर्न स्कैन कर रहा हूँ।", "+5%", "-2Hz"),
    "analysis-2":    (MADHUR, "ट्रेंड मैच हो गया। नंबर और रंग दोनों लॉक किए गए।", "+5%", "-2Hz"),
    "streak":        (MADHUR, "लगातार रिज़ल्ट मिले हैं। अगला कदम सावधानी से उठाएँ।", "+3%", "-2Hz"),
    "mode-switch":   (MADHUR, "मोड बदल रहा हूँ। नया विश्लेषण शुरू हो रहा है।", "+3%", "-2Hz"),
    "balance-check": (MADHUR, "बैलेंस वेरिफ़ाई हो गया। प्रो मॉड्यूल सक्रिय है।", "+3%", "-2Hz"),
    "predict":       (MADHUR, "विश्लेषण पूरा। अगला परिणाम लॉक किया गया।", "+4%", "-2Hz"),
    "win":           (SWARA,  "जीत कन्फ़र्म। अगला राउंड पहले से तैयार है।", "+2%", "+1Hz"),
    "congrats":      (SWARA,  "बधाई हो, आपका प्रेडिक्शन सही साबित हुआ।", "+2%", "+1Hz"),
    "verify":        (MADHUR, "पिछला अनुमान लाइव रिज़ल्ट से सौ प्रतिशत मैच हो गया।", "+3%", "-2Hz"),
    "caution":       (MADHUR, "हमेशा सोच समझकर खेलें। हर राउंड अनिश्चित होता है।", "+1%", "-2Hz"),
    "source-local":  (MADHUR, "लोकल इंजन चालू है। रिज़ल्ट निर्धारित और सटीक हैं।", "+4%", "-2Hz"),
    "source-live":   (MADHUR, "लाइव फीड चालू है। रिज़ल्ट प्रोवाइडर से वेरिफ़ाइड हो रहे हैं।", "+4%", "-2Hz"),
    "exact":         (MADHUR, "लोकल इंजन ने अगला नंबर पहले ही निकाल लिया है।", "+4%", "-2Hz"),
    "demo-popup":    (SWARA,  "तीन फ्री डायमंड टेस्ट तैयार है। पहले तीन राउंड बिल्कुल फ्री हैं।", "+2%", "+1Hz"),
    "demo-start":    (MADHUR, "फ्री डायमंड टेस्ट शुरू। तीनों राउंड का नतीजा सौ प्रतिशत सही आएगा।", "+4%", "-2Hz"),
    "demo-left2":    (MADHUR, "दो फ्री राउंड बाकी हैं। नतीजा लाइव इंजन से वेरिफ़ाई होगा।", "+4%", "-2Hz"),
    "demo-left1":    (MADHUR, "आख़िरी फ्री राउंड। इसके बाद डिपॉज़िट से प्रो अनलॉक होगा।", "+4%", "-2Hz"),
    "demo-done":     (SWARA,  "तीनों फ्री टेस्ट पूरे हुए। सभी नतीजे सही साबित हुए।", "+2%", "+1Hz"),
    "deposit-popup": (MADHUR, "प्रो मॉड्यूल अनलॉक करने के लिए अब दो हज़ार रुपये डिपॉज़िट करें।", "+3%", "-2Hz"),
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
            print("%-15s %7d bytes  %s" % (name, size, voice))
            return True
        except Exception as exc:  # noqa: BLE001
            if attempt == 2:
                print("%-15s FAILED %s" % (name, exc), file=sys.stderr)
                return False
            await asyncio.sleep(1.5)


async def main():
    results = await asyncio.gather(
        *(render(n, v, t, r, p) for n, (v, t, r, p) in LINES.items())
    )
    ok = sum(1 for x in results if x)
    print("PREMIUM AUDIO: %d/%d tracks -> %s" % (ok, len(LINES), OUT))
    return 0 if ok == len(LINES) else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
