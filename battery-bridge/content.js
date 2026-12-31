const CHANNEL = 'strata-battery-bridge';
let port;

function connect() {
  if (port) return port;
  port = chrome.runtime.connect({ name: 'strata-battery' });
  port.onMessage.addListener((message) => {
    if (message?.type !== 'battery' && message?.type !== 'unavailable') return;
    window.postMessage({ channel: CHANNEL, ...message }, location.origin);
  });
  port.onDisconnect.addListener(() => { port = undefined; });
  port.postMessage({ type: 'get' });
  return port;
}

window.addEventListener('message', (event) => {
  if (event.source !== window || event.origin !== location.origin || event.data?.channel !== CHANNEL || event.data?.type !== 'get') return;
  connect().postMessage({ type: 'get' });
});
