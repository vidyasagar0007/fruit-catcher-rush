import { script } from '../platform.js';
export function init(host, { gameId }) {
  if (!gameId) return null;
  let watched = false,
    requesting = false,
    ready = false;
  const preload = async () => {
    try {
      await window.gdsdk.preloadAd('rewarded');
      ready = true;
    } catch {
      ready = false;
    }
  };
  return new Promise((resolve, reject) => {
    window.GD_OPTIONS = {
      gameId,
      onEvent: ({ name }) => {
        if (host.dead) return;
        if (name === 'SDK_GAME_PAUSE') host.pause(true);
        if (name === 'SDK_GAME_START') host.pause(false);
        if (name === 'SDK_REWARDED_WATCH_COMPLETE' && requesting) watched = true;
        if (name === 'SDK_READY') {
          preload();
          resolve({
            supports: (k) => typeof window.gdsdk?.showAd === 'function' && (k !== 'rewarded' || ready),
            interstitial: () => window.gdsdk.showAd(),
            rewarded: async () => {
              watched = false;
              requesting = true;
              ready = false;
              try {
                await window.gdsdk.showAd('rewarded');
                return watched;
              } finally {
                requesting = false;
                preload();
              }
            },
          });
        }
      },
    };
    script('https://html5.api.gamedistribution.com/main.min.js').catch(reject);
  });
}
