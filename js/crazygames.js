// CrazyGames v3. Loaded exclusively by the CrazyGames build.
export async function init(host, config) {
  const sdk = window.CrazyGames.SDK;
  await sdk.init();
  if (host.dead) return;
  const { game, ad } = sdk;
  const settings = (s) => host.mute(s?.muteAudio);
  game.loadingStart();
  settings(game.settings);
  game.addSettingsChangeListener(settings);
  const ads =
    config.ads && ad && typeof ad.requestAd === 'function' && !(await ad.hasAdblock().catch(() => true));
  const request = (type) =>
    new Promise((resolve) =>
      ad.requestAd(type, {
        adStarted: () => host.sync(),
        adFinished: () => resolve(true),
        adError: () => resolve(false),
      }),
    );
  return {
    store: sdk.data || {},
    loaded: () => game.loadingStop(),
    start: () => game.gameplayStart(),
    stop: () => game.gameplayStop(),
    happy: () => game.happytime(),
    supports: () => !!ads,
    interstitial: () => request('midgame'),
    rewarded: () => request('rewarded'),
    destroy: () => game.removeSettingsChangeListener(settings),
  };
}
