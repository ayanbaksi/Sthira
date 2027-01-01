"""Builds voice/<lang>.json and voice/<lang>-<hash>.bin from the sentences in lines.mjs.

Needs: pip install kokoro-onnx soundfile numpy, ffmpeg, node, and the two Kokoro model files from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Usage: python tools/voice/build.py MODEL_DIR WORK_DIR [en hi]
Clips already in WORK_DIR are reused, so only new or changed sentences are generated.
"""
import hashlib, json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
VOICES = {'en': ('af_heart', 'en-us', 0.92), 'hi': ('hf_alpha', 'hi', 0.95)}
HI_NUM = 'एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस'.split()

# Clips that came out unclear the first time: what to say instead, and how fast.
FIX = {'en': {'6.': ('Six.', 0.8), 'Chair.': ('Chair.', 0.8), 'First, Locust.': ('First, Locust.', 0.8)}, 'hi': {'उठक-बैठक।': ('उठक बैठक।', 0.8)}}

def after_lead(a, sr):
    """A count said alone in Hindi picks up a stray vowel, so it is said after a lead-in word, which is cut off here."""
    w = sr // 100; e = np.array([np.sqrt(np.mean(a[i:i + w] ** 2)) for i in range(0, len(a) - w, w)])
    s = np.convolve(e, np.ones(4) / 4, 'same'); return a[(64 + int(np.argmin(s[64:105]))) * w:]

def say_as(lang, s):
    n = s[:-1]
    if n.isdigit(): return HI_NUM[int(n) - 1] + '।' if lang == 'hi' else s
    return s.replace(' / ', ' ')

def trim(a, sr):
    """Cut silence at both ends, keep a small margin, and level the loudness."""
    loud = np.flatnonzero(np.abs(a) > 0.012)
    if len(loud): a = a[max(0, loud[0] - sr // 50): loud[-1] + sr // 12]
    rms = np.sqrt(np.mean(a ** 2)) or 1
    a = a * min(0.085 / rms, 0.95 / (np.abs(a).max() or 1))
    f = sr // 100; a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return a

def main():
    models, work = Path(sys.argv[1]), Path(sys.argv[2]); langs = sys.argv[3:] or list(VOICES)
    lines = json.loads(subprocess.check_output(['node', ROOT / 'tools/voice/lines.mjs']))
    k = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))
    for lang in langs:
        voice, g2p, speed = VOICES[lang]; out = work / lang; out.mkdir(parents=True, exist_ok=True)
        blob, clips = b'', {}
        for s in lines[lang]:
            text, pace = FIX[lang].get(s) or (say_as(lang, s), speed); lead = lang == 'hi' and s[:-1].isdigit()
            if lead: text, pace = 'गिनती। ' + text, 0.88
            key = hashlib.sha1(f'{voice}|{pace}|{text}'.encode()).hexdigest()[:12]
            wav, mp3 = out / f'{key}.wav', out / f'{key}.mp3'
            if not mp3.exists():
                a, sr = k.create(text, voice=voice, speed=pace, lang=g2p)
                if lead: a = after_lead(a, sr)
                sf.write(wav, trim(a, sr), sr)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '40k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', mp3], check=True)
            b = mp3.read_bytes(); i = sf.info(str(wav))
            clips[s] = [len(blob), len(b), round(i.frames / i.samplerate * 1000)]; blob += b
        name = f'{lang}-{hashlib.sha1(blob).hexdigest()[:8]}.bin'; dest = ROOT / 'voice'; dest.mkdir(exist_ok=True)
        for old in dest.glob(f'{lang}-*.bin'): old.unlink()
        (dest / name).write_bytes(blob)
        (dest / f'{lang}.json').write_text(json.dumps({'file': name, 'clips': clips}, ensure_ascii=False, separators=(',', ':')))
        print(lang, len(clips), 'clips', round(len(blob) / 1e6, 2), 'MB', round(sum(c[2] for c in clips.values()) / 6e4, 1), 'min', flush=True)

main()
