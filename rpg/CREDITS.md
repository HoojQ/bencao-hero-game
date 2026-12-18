# 素材与开源致谢

## 剧情配音

- 使用开源语音合成项目 [Piper](https://github.com/rhasspy/piper) 在构建阶段本地生成。
- 中文模型：`zh_CN-huayan-medium`，来源为 [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices)。

## 像素角色与怪物

- `assets/sprites/characters.png`、`characters.json`
- `assets/sprites/monsters.png`、`monsters.json`
- 来源：[zuujis-cc0/free-game-assets-people](https://github.com/zuujis-cc0/free-game-assets-people)
- 许可：CC0 1.0。

## 音乐与音效

音乐与战斗音效均来自可公开复用的 CC0 / 公共领域素材，并在构建时压缩为适合手机加载的 MP3。

- [zuujis-cc0/opengameart-music](https://github.com/zuujis-cc0/opengameart-music)
  - `a-slow-day`：剧情/标题音乐候选。
  - `02-on-a-prayer-chapter-2`：对话音乐候选。
  - `16-bit-battle-theme-i`：普通战斗音乐。
  - `8bit-action-final-boss-battle`：BOSS 与终局阶段音乐。
- [BrycePearce/archive-defender](https://github.com/BrycePearce/archive-defender)
  - `duplicate-boss.ogg` / 8bit Action Miniboss Battle：精英怪音乐。
  - `sfx/boss-phase.wav`：BOSS 阶段变化音效。
  - `sfx/victory-sting.ogg`：胜利音效。
- [zuujis-cc0/opengameart-sound-effect-8](https://github.com/zuujis-cc0/opengameart-sound-effect-8)
  - 电击命中、盾击、治疗等音效。
- [zuujis-cc0/opengameart-sound-effect](https://github.com/zuujis-cc0/opengameart-sound-effect)
  - 暴击爆炸、法术冲击等音效。

原始作者与 OpenGameArt 页面以各 GitHub 镜像仓库记录为准；如后续用于正式商业发布，建议再次核对对应音频页面的授权标注。

## 其他

- 药材实拍图来自项目内置学习素材。
- 界面边框、战斗特效、场景渐变与部分反馈动画由 CSS/JavaScript 生成。
