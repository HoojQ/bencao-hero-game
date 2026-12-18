import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
BASE = ROOT.parent.parent
UPLOADS = BASE / 'tcm-quiz' / 'uploads'

names = ['山药','铁皮石斛','胖大海','白果','山茱萸','乌梅','天冬','赤小豆','阿胶','荷叶','杜仲叶','芡实','牡蛎','麦冬','灵芝','地黄','酸枣仁','龙眼肉','当归','黄精','玉竹','益智仁','桑椹','百合','天麻','西洋参','党参','白扁豆','甘草','黄芪']
herbs = []
for i, name in enumerate(names, 1):
    # 使用随 GitHub Pages 一起发布的本地裁图，避免外部图床在手机上加载失败
    image = f'assets/{i:02d}.jpg'
    herbs.append({'id': i, 'name': name, 'image': image})

css = (ROOT / 'src/style.css').read_text()
data = (ROOT / 'src/data.js').read_text()
story = (ROOT / 'src/story.js').read_text()
engine = (ROOT / 'src/engine.js').read_text()
crops_path = ROOT / 'src/sprite-crops.js'
crops = crops_path.read_text() if crops_path.exists() else ''
voices_path = ROOT / 'src/voices.json'
voices = json.loads(voices_path.read_text()) if voices_path.exists() else {}
herb_js = 'window.HERB_IMAGES = ' + json.dumps(herbs, ensure_ascii=False) + ';'
voice_js = 'window.VOICE_MANIFEST = ' + json.dumps(voices, ensure_ascii=False) + ';'

html = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#120d18">
<title>本草勇者传：横版回合制RPG</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='%232d5d3e'/%3E%3Ctext x='8' y='12' font-size='11' text-anchor='middle' fill='%23fff3cf'%3E药%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="https://miaoda.feishu.cn/fonts/css2?family=ZCOOL+KuaiLe&family=Noto+Sans+SC:wght@400;700;900&display=swap">
<style>{css}</style>
</head>
<body>
<div id="app"></div>
<script>{herb_js}</script>
<script>{voice_js}</script>
<script>{data}</script>
<script>{story}</script>
<script>{crops}</script>
<script>{engine}</script>
</body>
</html>
'''
(ROOT / 'index.html').write_text(html)
print(f'built {ROOT / "index.html"} ({len(html)} chars, {len(herbs)} herbs, {len(voices)} voices)')
