"""为当前游戏实际使用的精灵行生成统一裁剪帧，去掉素材格内的大块透明留白。"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'assets' / 'sprites' / 'crops'
OUT.mkdir(parents=True, exist_ok=True)

USED = {
    'characters': [2, 4, 14, 16, 17],
    'monsters': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
}
meta = {}

for sheet, rows in USED.items():
    image = Image.open(ROOT / 'assets' / 'sprites' / f'{sheet}.png').convert('RGBA')
    data = json.loads((ROOT / 'assets' / 'sprites' / f'{sheet}.json').read_text())
    cell_w, cell_h = data['cell']
    sprites = data['sprites']
    for row in rows:
        info = next(v for v in sprites.values() if v['row'] == row)
        frames = int(info.get('frames', 1))
        boxes = []
        for col in range(frames):
            frame = image.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h))
            bbox = frame.getbbox()
            if bbox:
                boxes.append(bbox)
        if not boxes:
            continue
        left = max(0, min(b[0] for b in boxes) - 1)
        top = max(0, min(b[1] for b in boxes) - 1)
        right = min(cell_w, max(b[2] for b in boxes) + 1)
        bottom = min(cell_h, max(b[3] for b in boxes) + 1)
        w, h = right - left, bottom - top
        strip = Image.new('RGBA', (w * frames, h), (0, 0, 0, 0))
        for col in range(frames):
            frame = image.crop((col * cell_w + left, row * cell_h + top,
                                col * cell_w + right, row * cell_h + bottom))
            strip.paste(frame, (col * w, 0), frame)
        prefix = 'c' if sheet == 'characters' else 'm'
        name = f'{prefix}{row}.png'
        strip.save(OUT / name, optimize=True)
        meta[f'{prefix}{row}'] = {'w': w, 'h': h, 'frames': frames, 'file': name}

js = 'window.SPRITE_CROPS = ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n'
(ROOT / 'src' / 'sprite-crops.js').write_text(js)
print(f'generated {len(meta)} cropped strips')
