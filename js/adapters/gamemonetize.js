import { script } from '../platform.js';
export function init(host, { gameId }) {
  if (!gameId) return null;
  let finish;
  return new Promise((resolve, reject) => {
    window.SDK_OPTIONS = {
      gameId,
      onEvent: ({ name }) => {
        if (host.dead) return;
        if (name === 'SDK_GAME_PAUSE') host.pause(true);
        if (name === 'SDK_GAME_START') {
          host.pause(false);
          finish?.(true);
          finish = null;
        }
        if (name === 'SDK_READY')
          resolve({
            supports: () => typeof window.sdk?.showBanner === 'function',
            interstitial: () =>
              new Promise((done) => {
                finish = done;
                window.sdk.showBanner();
              }),
          });
      },
    };
    script('https://api.gamemonetize.com/sdk.js').catch(reject);
  });
}
