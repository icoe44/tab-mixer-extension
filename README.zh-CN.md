# Tab Mute Mixer

[![Stars](https://img.shields.io/github/stars/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/stargazers)
[![Forks](https://img.shields.io/github/forks/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/network/members)
[![Issues](https://img.shields.io/github/issues/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/issues)
[![License](https://img.shields.io/github/license/icoe44/tab-mute-mixer?style=flat-square)](./LICENSE)

[English](./README.md) | 简体中文

![Tab Mute Mixer hero](./assets/hero-banner.svg)

Tab Mute Mixer 是一个面向 Chrome / Edge 的浏览器插件原型，主打两个核心能力：

- 更快地静音当前标签页
- 更细致地控制单个标签页音量

它想解决的是一个很常见、但浏览器原生一直没处理好的问题：

- 某个网页突然开始大声播放
- 音乐标签页太吵，但又不想完全静音
- 会议标签页要保留声音，其他页面则希望压低

原生浏览器静音通常只有开和关两档，系统混音器又离浏览场景太远。Tab Mute Mixer 想把这件事做成浏览器内部一个顺手的小型音频工具。

## 亮点

![Tab Mute Mixer popup overview](./assets/popup-overview.svg)

- 一键静音 / 恢复当前标签页
- 把单个标签页音量调到 `0%` 到 `200%`
- 自动列出正在发声的标签页
- 记住某个网站的默认音量
- 支持快捷键快速控制

## 为什么做这个项目

浏览器里的声音控制，真实使用体验其实一直不算好。

页面突然放声、多个标签同时响、某个站点总是音量太大，这些都很常见。很多时候，用户只能在两件麻烦事之间选一个：

- 到处找到底是哪个标签页在响
- 打开系统音量混音器慢慢调

Tab Mute Mixer 的目标就是把这个过程缩短成浏览器里的一个直接动作：

- 对突发噪音足够快
- 对细调音量足够准
- 对多标签页状态足够清楚

## 核心体验

![Tab Mute Mixer workflow](./assets/workflow.svg)

### 先看当前标签页

弹出面板优先展示当前标签页。主卡片里直接提供静音状态、当前音量、预设值，以及“记住此网站音量”的快速开关。

### 自动浮出正在发声的标签页

所有正在发声的标签页都会出现在下方列表中，用户不需要自己在一堆标签页里猜是谁在响。

### 更像工具，而不是设置页

界面故意做成偏音频控制台的感觉，而不是普通浏览器设置表单：

- 深色工具感
- 圆角、偏触感的控件
- 明确的状态反馈
- 紧凑但不拥挤的布局

## 当前功能

### 这版已经包含

- 当前标签页静音切换
- 单标签页音量滑杆
- 正在发声的标签页列表
- 按网站记忆音量
- 快捷键：
  - `Alt + Shift + M` 切换静音
  - `Alt + Shift + Up` 增大音量
  - `Alt + Shift + Down` 减小音量

### 下一步值得继续补

- 工具栏图标滚轮调音量
- “释放控制”模式，恢复浏览器原生音频路径
- 更完善的 badge 和状态同步
- 会议 / 音乐 / 视频等快速预设

## 技术方案

这个原型的核心思路，是把标签页音频接入插件自己的音频链路，再做独立增益控制，主要依赖：

- `chrome.tabCapture`
- `offscreen document`
- `AudioContext`
- `GainNode`

当某个标签页被 Tab Mute Mixer 接管后，浏览器原始音频会被静音，声音改由插件内部重新播放，这样才能实现真正的单标签页独立音量。

## 展示素材

- 横幅图：[assets/hero-banner.svg](./assets/hero-banner.svg)
- 弹窗概览：[assets/popup-overview.svg](./assets/popup-overview.svg)
- 工作流图：[assets/workflow.svg](./assets/workflow.svg)

## 项目结构

```text
tab-mute-mixer/
├─ assets/
├─ manifest.json
├─ background.js
├─ offscreen.html
├─ offscreen.js
├─ popup.html
├─ popup.css
├─ popup.js
├─ README.md
├─ README.zh-CN.md
├─ LICENSE
└─ CONTRIBUTING.md
```

## 本地加载

1. 打开 `chrome://extensions/` 或 `edge://extensions/`
2. 开启开发者模式
3. 点击“加载已解压的扩展程序”
4. 选择当前项目目录

## 当前状态

这已经是一版认真可用的 MVP 原型。架构和核心交互都已经搭起来了，但浏览器侧音频接管流程还需要在更多真实网站和边界场景里继续验证。

## 参与贡献

欢迎提 Issue 和 PR。可以先看 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 许可证

MIT，见 [LICENSE](./LICENSE)。

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=icoe44/tab-mute-mixer&type=Date)](https://www.star-history.com/#icoe44/tab-mute-mixer&Date)
