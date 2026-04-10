# Tab Mute Mixer

[![Stars](https://img.shields.io/github/stars/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/stargazers)
[![Forks](https://img.shields.io/github/forks/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/network/members)
[![Issues](https://img.shields.io/github/issues/icoe44/tab-mute-mixer?style=flat-square)](https://github.com/icoe44/tab-mute-mixer/issues)
[![License](https://img.shields.io/github/license/icoe44/tab-mute-mixer?style=flat-square)](./LICENSE)

English | [简体中文](./README.zh-CN.md)

![Tab Mute Mixer hero](./assets/hero-banner.svg)

Tab Mute Mixer is a Chrome / Edge extension prototype for fast, practical tab mute and per-tab volume control.

It is built for a very common browser problem:

- one tab suddenly gets loud
- one music tab needs to stay quieter than the others
- one meeting tab must remain audible while the rest should be reduced

Native browser mute is too binary for this. Tab Mute Mixer turns that into a compact audio utility directly inside the browser.

## Highlights

![Tab Mute Mixer popup overview](./assets/popup-overview.svg)

- Mute or unmute the current tab instantly
- Adjust a single tab's volume from `0%` to `200%`
- Surface tabs that are currently playing audio
- Remember volume preferences per site
- Use keyboard shortcuts for fast control

## Why This Project

Browser audio control is still surprisingly awkward in real use.

If a page starts blasting sound, the usual response is either hunting for the noisy tab or diving into the system mixer. Both are slower than they should be. This project is meant to make tab audio control feel like a first-class browser action:

- immediate for interruptions
- precise for volume tuning
- clear when multiple tabs are active

## Core Experience

![Tab Mute Mixer workflow](./assets/workflow.svg)

### Current tab first

The popup always prioritizes the active tab. The hero card shows the mute state, live volume, presets, and quick site memory in one place.

### Active audio surfaces automatically

Tabs that are currently making sound appear below the hero card so users can identify and control them quickly.

### Utility-style UI

The interface is intentionally shaped like a compact audio console rather than a browser settings form:

- dark utility surface
- rounded tactile controls
- direct state feedback
- dense but readable layout

## Features

### Available in this prototype

- Current-tab mute toggle
- Per-tab volume slider
- Audible tab list
- Per-site remembered volume
- Keyboard shortcuts:
  - `Alt + Shift + M` toggle mute
  - `Alt + Shift + Up` volume up
  - `Alt + Shift + Down` volume down

### Good next steps

- Toolbar wheel volume adjustment
- Release-control mode to restore native browser routing
- Better badge and state sync
- Quick presets for meetings, music, and video

## Technical Direction

This prototype routes tab audio through an extension-managed audio graph using:

- `chrome.tabCapture`
- `offscreen document`
- `AudioContext`
- `GainNode`

Once a tab is under Tab Mute Mixer control, the original tab audio is muted and replayed through the extension so the tab can have an independent volume level.

## Screens and Assets

- Hero banner: [assets/hero-banner.svg](./assets/hero-banner.svg)
- Popup overview: [assets/popup-overview.svg](./assets/popup-overview.svg)
- Workflow graphic: [assets/workflow.svg](./assets/workflow.svg)

## Project Structure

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

## Local Setup

1. Open `chrome://extensions/` or `edge://extensions/`
2. Turn on Developer mode
3. Click `Load unpacked`
4. Select this project folder

## Status

This is a serious MVP prototype. The architecture and interaction model are already in place, but the browser-side capture flow still needs broader real-world validation across sites and edge cases.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT. See [LICENSE](./LICENSE).

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=icoe44/tab-mute-mixer&type=Date)](https://www.star-history.com/#icoe44/tab-mute-mixer&Date)
