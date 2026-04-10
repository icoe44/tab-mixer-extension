const PRESETS = [25, 50, 100, 150];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return map[char];
  });
}

function setSliderFill(slider, value) {
  const percentage = `${Math.min(100, Math.max(0, (value / 200) * 100))}%`;
  slider.style.setProperty("--fill", percentage);
  slider.classList.toggle("boosted", value > 100);
}

async function callBackground(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) {
    throw new Error(response?.error || "Unknown extension error");
  }
  return response;
}

function getStatusInfo(tab, volumeOverride = null) {
  if (!tab) {
    return {
      label: { text: "Unsupported", state: "muted" },
      action: "Unavailable"
    };
  }

  const volume = volumeOverride == null ? tab.volume : volumeOverride;
  if (volume === 0 || tab.muted) {
    return {
      label: { text: "Muted", state: "muted" },
      action: "Unmute"
    };
  }
  if (volume > 100) {
    return {
      label: { text: "Boosted", state: "boosted" },
      action: "Mute"
    };
  }
  if (tab.audible) {
    return {
      label: { text: "Playing", state: "playing" },
      action: "Mute"
    };
  }
  return {
    label: { text: "Ready", state: "idle" },
    action: "Mute"
  };
}

function createSlider(tabId, volume, options = {}) {
  const { compact = false, onPreview = null } = options;
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "200";
  slider.value = String(volume);
  slider.className = "slider";
  setSliderFill(slider, volume);

  slider.addEventListener("input", () => {
    const nextVolume = Number(slider.value);
    setSliderFill(slider, nextVolume);
    if (typeof onPreview === "function") {
      onPreview(nextVolume);
    }
  });

  slider.addEventListener("change", async () => {
    const nextVolume = Number(slider.value);
    await callBackground({
      type: "SET_VOLUME",
      tabId,
      volume: nextVolume
    });
    await refresh();
  });

  if (compact) {
    slider.style.height = "8px";
  }

  return slider;
}

function createHero(tab) {
  const hero = document.getElementById("hero");

  if (!tab) {
    hero.innerHTML = `
      <div class="empty-state">
        This page cannot be controlled.<br>
        Try a normal web page instead of browser settings or the extensions page.
      </div>
    `;
    return;
  }

  const status = getStatusInfo(tab);
  hero.innerHTML = `
    <div class="hero-header">
      <div class="tab-meta">
        <img class="favicon" src="${tab.favIconUrl || ""}" alt="">
        <div>
          <p class="tab-title">${escapeHtml(tab.title)}</p>
          <p class="tab-host">${escapeHtml(tab.hostname || "Current tab")}</p>
        </div>
      </div>
      <button id="heroMute" class="mute-button" data-muted="${tab.muted}">
        <span class="mute-label">Current tab</span>
        <span id="heroMuteValue" class="mute-value">${status.action}</span>
      </button>
    </div>
    <div class="volume-readout">
      <div>
        <p class="hint">Volume</p>
        <strong id="heroVolumeValue">${tab.volume}%</strong>
      </div>
      <span id="heroStatusChip" class="status-chip" data-status="${status.label.state}">${status.label.text}</span>
    </div>
    <div id="heroSliderWrap"></div>
    <div class="preset-row" id="presetRow"></div>
    <div class="hero-footer">
      <button id="rememberButton" class="toggle" data-active="${tab.rememberVolume}">
        ${tab.rememberVolume ? "Remembering this site" : "Remember for this site"}
      </button>
      <span class="hint">Alt+Shift+M toggles mute</span>
    </div>
  `;

  const slider = createSlider(tab.id, tab.volume, {
    onPreview: (volume) => {
      const valueNode = document.getElementById("heroVolumeValue");
      const muteNode = document.getElementById("heroMute");
      const muteValueNode = document.getElementById("heroMuteValue");
      const chipNode = document.getElementById("heroStatusChip");
      const previewStatus = getStatusInfo(tab, volume);

      if (valueNode) {
        valueNode.textContent = `${volume}%`;
      }
      if (muteNode) {
        muteNode.dataset.muted = String(volume === 0);
      }
      if (muteValueNode) {
        muteValueNode.textContent = previewStatus.action;
      }
      if (chipNode) {
        chipNode.dataset.status = previewStatus.label.state;
        chipNode.textContent = previewStatus.label.text;
      }
    }
  });
  document.getElementById("heroSliderWrap").appendChild(slider);

  const presetRow = document.getElementById("presetRow");
  for (const preset of PRESETS) {
    const button = document.createElement("button");
    button.className = `preset${preset === tab.volume ? " active" : ""}`;
    button.textContent = `${preset}%`;
    button.addEventListener("click", async () => {
      await callBackground({
        type: "SET_VOLUME",
        tabId: tab.id,
        volume: preset
      });
      await refresh();
    });
    presetRow.appendChild(button);
  }

  document.getElementById("heroMute").addEventListener("click", async () => {
    await callBackground({
      type: "TOGGLE_MUTE",
      tabId: tab.id
    });
    await refresh();
  });

  document.getElementById("rememberButton").addEventListener("click", async () => {
    await callBackground({
      type: "SET_SITE_RULE",
      tabId: tab.id,
      remember: !tab.rememberVolume
    });
    await refresh();
  });
}

function createRow(tab) {
  const row = document.createElement("article");
  const status = getStatusInfo(tab);
  row.className = `tab-row${tab.muted ? " is-muted" : ""}${tab.volume > 100 ? " is-boosted" : ""}`;

  const subtitle = tab.hostname ? `${tab.hostname} · ${tab.volume}%` : `${tab.volume}%`;
  row.innerHTML = `
    <div class="tab-row-header">
      <div class="tab-meta">
        <img class="favicon" src="${tab.favIconUrl || ""}" alt="">
        <div>
          <p class="row-title">${escapeHtml(tab.title)}</p>
          <p class="row-subtitle">${escapeHtml(subtitle)}</p>
        </div>
      </div>
      <div class="row-buttons">
        <button class="icon-button" data-action="focus" title="Focus tab">Go</button>
        <button class="icon-button" data-action="mute" title="Toggle mute">${status.action}</button>
      </div>
    </div>
    <div class="tab-controls">
      <span class="status-chip" data-status="${status.label.state}">${status.label.text}</span>
    </div>
  `;

  const slider = createSlider(tab.id, tab.volume, { compact: true });
  row.querySelector(".tab-controls").appendChild(slider);

  row.querySelector('[data-action="focus"]').addEventListener("click", async () => {
    await callBackground({
      type: "FOCUS_TAB",
      tabId: tab.id
    });
  });

  row.querySelector('[data-action="mute"]').addEventListener("click", async () => {
    await callBackground({
      type: "TOGGLE_MUTE",
      tabId: tab.id
    });
    await refresh();
  });

  return row;
}

async function refresh() {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });
  const currentTabId = activeTab?.id || null;

  const data = await callBackground({
    type: "GET_DASHBOARD",
    currentTabId
  });

  createHero(data.currentTab);

  const count = (data.currentTab?.audible ? 1 : 0) + data.audibleTabs.filter((tab) => tab.audible).length;
  document.getElementById("statusSummary").textContent = count > 0 ? `${count} tabs active` : "No audio yet";

  const list = document.getElementById("tabList");
  list.innerHTML = "";
  if (!data.audibleTabs.length) {
    list.innerHTML = '<div class="empty-state">No other active tabs. Start audio in another tab and it will show up here.</div>';
  } else {
    for (const tab of data.audibleTabs) {
      list.appendChild(createRow(tab));
    }
  }
}

document.getElementById("muteAllButton").addEventListener("click", async () => {
  await callBackground({ type: "MUTE_ALL" });
  await refresh();
});

document.getElementById("resetAllButton").addEventListener("click", async () => {
  await callBackground({ type: "RESET_ALL" });
  await refresh();
});

refresh().catch((error) => {
  document.getElementById("hero").innerHTML = `<div class="empty-state">${error.message}</div>`;
  document.getElementById("statusSummary").textContent = "Needs attention";
});
