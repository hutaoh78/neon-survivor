# NEON SURVIVOR · 霓虹幸存者

浏览器里直接玩的霓虹风幸存者射击游戏，纯 HTML5 Canvas 和 WebAudio 实现，零依赖。

**在线游玩：** https://hutaoh78.github.io/neon-survivor/

- WASD / 方向键 移动，自动瞄准射击，空格冲刺（冲刺瞬间无敌）
- 1 / 2 / 3 选择升级，P 暂停，M 静音；手机上拖动屏幕当摇杆，双指点击冲刺
- 每 60 秒来一波虫潮，每 150 秒出现一个 BOSS

## 结构
- `engine.js`：游戏规则引擎，不依赖浏览器，同一随机种子结果完全一致
- `index.html`：画面渲染、程序合成音频、输入和界面
- `test.js`：`node test.js` 运行无头模拟测试，检查数值异常、数量上限、确定性、升级逻辑
