export async function init(host) {
  const sdk = window.PokiSDK;
  await sdk.init();
  return {
    loaded: () => sdk.gameLoadingFinished(),
    start: () => sdk.gameplayStart(),
    stop: () => sdk.gameplayStop(),
    interstitial: () => sdk.commercialBreak(() => host.sync()),
    rewarded: () => sdk.rewardedBreak(() => host.sync()),
    supports: (k) => typeof sdk[k === 'rewarded' ? 'rewardedBreak' : 'commercialBreak'] === 'function',
  };
}
