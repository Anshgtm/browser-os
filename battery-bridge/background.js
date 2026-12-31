const HOST = 'com.strata.battery';
const clients = new Set();
let nativePort;
let latest = null;
let retryTimer;

function connectNative() {
  if (nativePort) return;
  try {
    nativePort = chrome.runtime.connectNative(HOST);
    nativePort.onMessage.addListener((message) => {
      if (message?.type === 'unavailable') {
        for (const client of clients) client.postMessage(message);
        return;
      }
      if (message?.type !== 'battery' || !Number.isFinite(message.level)) return;
      latest = { level: Math.max(0, Math.min(100, Math.round(message.level))), charging: Boolean(message.charging), updatedAt: Date.now() };
      for (const client of clients) client.postMessage({ type: 'battery', ...latest });
    });
    nativePort.onDisconnect.addListener(() => {
      nativePort = undefined;
      const error = chrome.runtime.lastError?.message || 'Native battery host is not installed';
      for (const client of clients) client.postMessage({ type: 'unavailable', error });
      if (clients.size) retryTimer = setTimeout(connectNative, 3000);
    });
    // The host reports its first reading immediately after start. Register both
    // listeners first so that the initial battery frame cannot be dropped.
    nativePort.postMessage({ type: 'start' });
  } catch {
    for (const client of clients) client.postMessage({ type: 'unavailable', error: 'Native battery host is not installed' });
  }
}

chrome.runtime.onConnect.addListener((client) => {
  if (client.name !== 'strata-battery') return;
  clients.add(client);
  client.onMessage.addListener((message) => {
    if (message?.type === 'get' && latest) client.postMessage({ type: 'battery', ...latest });
  });
  client.onDisconnect.addListener(() => {
    clients.delete(client);
    if (!clients.size && nativePort) {
      nativePort.disconnect();
      nativePort = undefined;
      clearTimeout(retryTimer);
    }
  });
  connectNative();
  if (latest) client.postMessage({ type: 'battery', ...latest });
});
