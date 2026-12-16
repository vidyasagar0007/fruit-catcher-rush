export async function init(host) {
  const sdk = window.GamePix;
  const off = [
    sdk.events.on('pause', () => host.pause(true)),
    sdk.events.on('resume', () => host.pause(false)),
  ];
  sdk.lifecycle.loading(0);
  let started = false;
  return {
    loaded: () => {
      sdk.lifecycle.loading(100);
      return sdk.lifecycle.loaded();
    },
    start: () => {
      if (!started) {
        started = true;
        return sdk.lifecycle.gameStart();
      }
    },
    supports: (k) => typeof sdk.ads?.[k === 'rewarded' ? 'reward' : k] === 'function',
    interstitial: async () => (await sdk.ads.interstitial()).success === true,
    rewarded: async () => (await sdk.ads.reward()).success === true,
    destroy: () => off.forEach((f) => f()),
  };
}
