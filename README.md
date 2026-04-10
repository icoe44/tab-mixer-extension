# Tab Mixer

![Tab Mixer hero](./assets/hero-banner.svg)

**Tab Mixer** is a Chrome / Edge extension prototype for fast, precise per-tab audio control.

**Tab Mixer** 是一个面向 Chrome / Edge 的浏览器插件原型，专门解决“标签页声音不好管”的问题：一键静音、单标签页独立音量、快速找到正在出声的页面。

## Highlights | 亮点

![Tab Mixer popup overview](./assets/popup-overview.svg)

### English

- Mute or unmute the current tab immediately
- Adjust volume for a single tab without touching system audio
- Surface tabs that are currently playing audio
- Save a default volume per site
- Use keyboard shortcuts for fast control

### 中文

- 一键静音 / 恢复当前标签页
- 单独调节某个标签页音量，不影响系统整体音量
- 快速列出当前正在发声的标签页
- 记住网站默认音量
- 支持快捷键快速控制

## Why It Exists | 为什么要做它

### English

Browser audio is still awkward in daily use.

If a video suddenly starts blasting, if a music tab is too loud, or if a meeting tab needs to stay audible while everything else gets quieter, the default browser controls are not enough. Native tab mute is binary, and the system volume mixer is too far away from the actual browsing workflow.

Tab Mixer is designed as a compact audio utility inside the browser:

- fast enough for interruptions
- precise enough for real use
- clear enough that you always know which tab is making sound

### 中文

浏览器里的声音控制，日常其实一直都不顺手。

网页突然放视频、某个音乐站太吵、开会标签页要保留声音但别的页面要压低，这些都很常见。浏览器原生只能做“静音 / 不静音”，系统音量混音器又离实际使用场景太远。

Tab Mixer 想做的是一个真正贴近浏览习惯的声音工具：

- 碰到突发噪音时，足够快
- 需要细调音量时，足够准
- 多标签页并行时，足够清楚

## Core Experience | 核心体验

![Tab Mixer workflow](./assets/workflow.svg)

### 1. Current Tab First | 先控制当前标签页

### English

The popup always prioritizes the active tab. The main card gives you the mute state, live volume, presets, and quick site memory in one place.

### 中文

面板始终优先展示当前标签页。主卡片里直接给出静音状态、实时音量、预设值，以及“记住此网站音量”的快速开关。

### 2. Sounding Tabs Surface Automatically | 自动浮出正在发声的标签页

### English

Tabs that are currently audible are listed below the hero card so users can immediately find and control the source of sound.

### 中文

所有正在发声的标签页会自动出现在下方列表里，用户不需要自己在一堆标签中猜到底是谁在响。

### 3. Utility-Style UI | 工具感界面

### English

The UI intentionally feels more like a desktop audio console than a browser settings sheet: dark surface, tight layout, direct actions, and strong state feedback.

### 中文

界面不是浏览器设置页那种表单风格，而是更像一个小型音频控制台：深色、紧凑、信息密度高、反馈直接。

## Features | 功能

### Shipping in this prototype | 当前原型已包含

- Current-tab mute toggle
- Per-tab volume slider from `0%` to `200%`
- Audible tab list
- Site-level remembered volume
- Keyboard shortcuts:
  - `Alt + Shift + M` toggle mute
  - `Alt + Shift + Up` volume up
  - `Alt + Shift + Down` volume down

### Planned next | 下一步适合继续做的

- Toolbar wheel volume adjustment
- Release-control mode to restore native browser audio routing
- Better badges and tab state sync
- Optional quick presets for meetings / music / video

## Technical Direction | 技术方案

### English

This prototype uses Chrome extension APIs to route tab audio through an extension-managed audio graph:

- `chrome.tabCapture`
- `offscreen document`
- `AudioContext`
- `GainNode`

Once a tab is under Tab Mixer control, the original tab audio is muted and replayed through the extension so the volume can be adjusted independently.

### 中文

这个原型的核心方案是把标签页音频接管到插件自己的音频链路里，再做独立增益控制，主要用到：

- `chrome.tabCapture`
- `offscreen document`
- `AudioContext`
- `GainNode`

当某个标签页被 Tab Mixer 接管后，浏览器原始音频会被静音，声音改由插件内部重新播放，这样才能实现真正的“单标签页独立音量”。

## UI Direction | 视觉方向

### English

The visual language follows a dark utility aesthetic inspired by high-density desktop tools and modern audio products:

- compact layout
- rounded tactile controls
- strong emphasis on volume states
- minimal but expressive color accents

### 中文

视觉上采用偏“效率工具 + 音频产品”的方向：

- 紧凑布局
- 圆角、偏触感的控件
- 强调音量状态
- 用少量强调色表达状态变化

## Project Structure | 项目结构

```text
tab-mixer-extension/
├─ assets/
├─ manifest.json
├─ background.js
├─ offscreen.html
├─ offscreen.js
├─ popup.html
├─ popup.css
└─ popup.js
```

## Local Setup | 本地加载

### English

1. Open `chrome://extensions/` or `edge://extensions/`
2. Turn on Developer mode
3. Click `Load unpacked`
4. Select the `tab-mixer-extension` folder

### 中文

1. 打开 `chrome://extensions/` 或 `edge://extensions/`
2. 打开“开发者模式”
3. 点击“加载已解压的扩展程序”
4. 选择 `tab-mixer-extension` 目录

## Status | 当前状态

### English

This is a serious MVP prototype: the architecture and interaction model are in place, but the browser-side capture flow still needs broader real-world validation across sites and edge cases.

### 中文

这已经是一版认真可用的 MVP 原型：架构和核心交互都已经跑起来了，但浏览器侧的音频接管流程还需要在更多真实网站和边界场景里继续验证。
