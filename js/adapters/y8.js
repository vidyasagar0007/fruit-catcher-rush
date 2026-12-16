import { script } from '../platform.js';
export function init(host, { appId, gameId }) {
  if (!gameId || !appId) return null;
  return new Promise((resolve, reject) => {
    window.addEventListener(
      'y8sdk.ready',
      () => {
        if (host.dead) return;
        const sdk = window.y8.sdk();
        const show = (reward) =>
          new Promise((done, fail) => {
            let watched = false;
            sdk
              .showAd({
                type: reward ? 'reward' : 'next',
                name: reward ? 'extra-life' : 'round-end',
                beforeAd: () => host.pause(true),
                afterAd: () => host.pause(false),
                beforeReward: (display) => display(),
                adViewed: () => (watched = true),
                adDismissed: () => (watched = false),
                adBreakDone: () => {
                  host.pause(false);
                  done(!reward || watched);
                },
              })
              .catch(fail);
          });
        sdk.init(
          { appId, autoLogin: false },
          {
            gameId,
            preloadAdBreaks: 'on',
            sound: 'on',
            onReady: () => resolve({ interstitial: () => show(false), rewarded: () => show(true) }),
          },
        );
      },
      { once: true },
    );
    script('https://cdn.y8.com/minimal-sdk/2-0/y8.min.js')
      .then(() => window.y8?.emitReadyEvent?.())
      .catch(reject);
  });
}
