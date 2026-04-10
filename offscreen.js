const sessions = new Map();
let audioContext = null;

function getAudioContext() {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

async function ensureRunning() {
  const context = getAudioContext();
  if (context.state !== "running") {
    await context.resume();
  }
  return context;
}

function clampVolume(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 1;
  }
  return Math.max(0, Math.min(2, numeric / 100));
}

async function captureTab(tabId, streamId, volume) {
  if (sessions.has(tabId)) {
    return setVolume(tabId, volume);
  }

  const context = await ensureRunning();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId
      }
    },
    video: false
  });

  const source = context.createMediaStreamSource(stream);
  const gainNode = context.createGain();
  gainNode.gain.value = clampVolume(volume);
  source.connect(gainNode).connect(context.destination);

  sessions.set(tabId, {
    tabId,
    stream,
    source,
    gainNode,
    volume
  });

  return { ok: true };
}

function setVolume(tabId, volume) {
  const session = sessions.get(tabId);
  if (!session) {
    return { ok: false, error: "No capture for this tab." };
  }

  session.volume = volume;
  session.gainNode.gain.value = clampVolume(volume);
  return { ok: true };
}

function releaseTab(tabId) {
  const session = sessions.get(tabId);
  if (!session) {
    return { ok: true };
  }

  session.source.disconnect();
  session.gainNode.disconnect();
  for (const track of session.stream.getTracks()) {
    track.stop();
  }
  sessions.delete(tabId);
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target !== "offscreen") {
    return false;
  }

  (async () => {
    switch (message.type) {
      case "CAPTURE_TAB":
        sendResponse(await captureTab(message.tabId, message.streamId, message.volume));
        break;
      case "SET_VOLUME":
        sendResponse(setVolume(message.tabId, message.volume));
        break;
      case "RELEASE_TAB":
        sendResponse(releaseTab(message.tabId));
        break;
      case "LIST_CAPTURES":
        sendResponse({
          ok: true,
          captures: Array.from(sessions.values()).map((session) => ({
            tabId: session.tabId,
            volume: session.volume
          }))
        });
        break;
      default:
        sendResponse({ ok: false, error: "Unknown offscreen message." });
    }
  })().catch((error) => {
    sendResponse({ ok: false, error: error.message || String(error) });
  });

  return true;
});
