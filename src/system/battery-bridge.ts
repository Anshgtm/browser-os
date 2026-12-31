export type BridgeBattery = { level: number; charging: boolean };

const CHANNEL = 'strata-battery-bridge';

export function requestBatteryBridge() {
  window.postMessage({ channel: CHANNEL, type: 'get' }, window.location.origin);
}

export function subscribeToBatteryBridge(
  onBattery: (battery: BridgeBattery) => void,
  onUnavailable: () => void,
): () => void {
  const receive = (event: MessageEvent) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const message = event.data as { channel?: string; type?: string; level?: number; charging?: boolean } | null;
    if (message?.channel !== CHANNEL) return;
    if (message.type === 'battery' && typeof message.level === 'number' && Number.isFinite(message.level)
      && message.level >= 0 && message.level <= 100 && typeof message.charging === 'boolean') {
      onBattery({ level: Math.round(message.level), charging: message.charging });
    } else if (message.type === 'unavailable') onUnavailable();
  };
  window.addEventListener('message', receive);
  requestBatteryBridge();
  return () => window.removeEventListener('message', receive);
}
