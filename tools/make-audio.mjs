import fs from 'node:fs';
import path from 'node:path';

const dir = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack/audio';
fs.mkdirSync(dir, { recursive: true });

// Premium Hindi coach lines. Min deposit = 2000. Extra: verify / gateway / source / parikshan.
const lines = {
  'boot':         'जी बी जी एम प्रो हैक मोड चालू हो रहा है। प्रीमियम एल्गोरिदम कनेक्ट हो रहा है।',
  'lock':         'यह हैक लॉक है। पहले नए नंबर से अकाउंट रजिस्टर करें, तभी प्रीमियम हैक अनलॉक होगा।',
  'register':     'नए नंबर से रजिस्टर करें। पुराने अकाउंट पर प्रीमियम हैक काम नहीं करेगा।',
  'low-balance':  'आपका बैलेंस कम है। प्रीमियम हैक अनलॉक करने के लिए कम से कम दो हज़ार रुपये डिपॉज़िट करें।',
  'deposit-now':  'अभी डिपॉज़िट पेज खुल रहा है। पेमेंट पूरा करते ही हैक अनलॉक हो जाएगा।',
  'unlocked':     'बधाई हो, प्रीमियम हैक अनलॉक हो गया। अब विन गो का लाइव प्रेडिक्शन देखें।',
  'predict':      'अगले राउंड का प्रेडिक्शन तैयार है। नंबर, बड़ा-छोटा और रंग स्कैन हो रहा है।',
  'win':          'प्रेडिक्शन सही रहा। आपकी जीत पक्की है। अगला राउंड देखें।',
  'verify':       'पिछला प्रेडिक्शन लाइव रिज़ल्ट से मैच हो गया। सौ प्रतिशत वेरिफाइड।',
  'gateway':      'सिक्योर पेमेंट गेटवे लोड हो रहा है। पेमेंट पूरा करें।',
  'source-local': 'लोकल ड्रॉ मोड चालू है। रिज़ल्ट डिटर्मिनिस्टिक और सौ प्रतिशत सटीक हैं।',
  'source-live':  'लाइव फीड मोड चालू है। रिज़ल्ट लाइव प्रोवाइडर से वेरिफाइड हो रहे हैं।',
  'parikshan':    'अब परीक्षण मोड शुरू हो रहा है। थोड़ा रुकें, सिस्टम कैलिब्रेट हो रहा है।'
};

for (const [name, text] of Object.entries(lines)) {
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&q=' +
    encodeURIComponent(text) + '&tl=hi&client=tw-ob';
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 3000) throw new Error(`${name}: too small ${buf.length}`);
  fs.writeFileSync(path.join(dir, name + '.mp3'), buf);
  console.log(`${name}.mp3 : ${buf.length} bytes`);
}
console.log('DONE (' + Object.keys(lines).length + ' tracks)');
