export type BridgeBattery = { level: number; charging: boolean };

const CHANNEL = 'strata-battery-bridge';

export function subscribeToBatteryBridge(
  onBattery: (battery: BridgeBattery) => void,
  onUnavailable: () => void,
): () => void {
  const receive = (event: MessageEvent) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    const message = event.data as { channel?: string; type?: string; level?: number; charging?: boolean } | null;
    if (message?.channel !== CHANNEL) return;
    if (message.type === 'battery' && typeof message.level === 'number') {
      onBattery({ level: Math.max(0, Math.min(100, Math.round(message.level))), charging: Boolean(message.charging) });
    } else if (message.type === 'unavailable') onUnavailable();
  };
  window.addEventListener('message', receive);
  window.postMessage({ channel: CHANNEL, type: 'get' }, window.location.origin);
  return () => window.removeEventListener('message', receive);
}
