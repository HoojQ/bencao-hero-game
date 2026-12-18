#!/usr/bin/env python3
"""使用开源 Piper 中文模型批量生成剧情配音，并输出 voices.json。"""
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MODEL = Path('/tmp/piper-tts/zh_CN-huayan-medium.onnx')
AUDIO_DIR = ROOT / 'audio'
AUDIO_DIR.mkdir(exist_ok=True)

EXTRACT_JS = r'''
const fs=require('fs'),vm=require('vm');
const dir=process.argv[1];
const code=fs.readFileSync(dir+'/src/data.js','utf8')+'\n'+fs.readFileSync(dir+'/src/story.js','utf8');
const ctx={console};vm.createContext(ctx);
vm.runInContext(code+`;
const groups=[
  ...PROLOGUE,
  ...Object.values(HERO_INTRO).flat(),
  ...CHAPTERS.flatMap(c=>[...(c.intro||[]),...(c.before||[]),...(c.after||[])]),
  ...ENDING,
  ...Object.values(HERO_ENDING)
];
globalThis.__out=groups.filter(s=>s&&s.text).map(s=>({text:s.text,who:s.who||'旁白'}));
`,ctx);
process.stdout.write(JSON.stringify(ctx.__out));
'''

def extract_scenes():
    out = subprocess.check_output(['node', '-e', EXTRACT_JS, str(ROOT)], text=True)
    scenes = json.loads(out)
    seen = {}
    for s in scenes:
        seen.setdefault(s['text'], s['who'])
    return [{'text': t, 'who': w} for t, w in seen.items()]

def voice_profile(who):
    bosses = {'蚀药之主', '蚀药瘴妖', '枯叶药傀', '寒髓冰魈', '丹炉炎魔'}
    if who in bosses:
        return 0.80, 1.10, True
    if who in {'石磐', '药王'}:
        return 0.87, 1.04, False
    if who in {'林砚', '陆玄'}:
        return 0.93, 1.02, False
    if who == '苏芷':
        return 1.08, 0.98, False
    return 1.00, 1.02, False

def main():
    from piper import PiperVoice
    from piper.config import SynthesisConfig
    scenes = extract_scenes()
    voice = PiperVoice.load(str(MODEL))
    manifest = {}

    for i, scene in enumerate(scenes, 1):
        text, who = scene['text'], scene['who']
        name = hashlib.sha1(text.encode('utf-8')).hexdigest()[:16] + '.mp3'
        out = AUDIO_DIR / name
        manifest[text] = f'audio/{name}'
        if out.exists() and out.stat().st_size > 1000:
            print(f'[{i}/{len(scenes)}] cached {who}')
            continue

        pitch, length_scale, boss = voice_profile(who)
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as raw:
            raw_path = raw.name
        try:
            with open(raw_path, 'wb') as wav:
                for chunk in voice.synthesize(text, SynthesisConfig(length_scale=length_scale)):
                    wav.write(chunk.audio_int16_bytes)
            # Piper 输出为 16-bit PCM；用 ffmpeg 做角色音高区分并压缩为 MP3。
            filters = [
                f'asetrate=22050*{pitch}',
                'aresample=22050',
                f'atempo={1 / pitch:.5f}',
            ]
            if boss:
                filters.append('lowpass=f=3400')
            subprocess.run([
                'ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le',
                '-ar', '22050', '-ac', '1', '-i', raw_path,
                '-af', ','.join(filters), '-codec:a', 'libmp3lame', '-q:a', '5',
                str(out)
            ], check=True)
            print(f'[{i}/{len(scenes)}] {who} -> {name}')
        finally:
            Path(raw_path).unlink(missing_ok=True)

    (ROOT / 'src/voices.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    print(f'voices.json: {len(manifest)} clips')

if __name__ == '__main__':
    main()
