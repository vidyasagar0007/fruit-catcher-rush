export async function init(host) {
  const b = window.bridge,
    { platform: p, advertisement: a, EVENT_NAME: e } = b;
  const keys = ['fcr_save_v2', 'fcr_save_v2_previous'];
  const values = await b.storage.get(keys);
  let pending = Promise.resolve(),
    failed = false;
  const store = {
    getItem: (k) => values[keys.indexOf(k)] ?? null,
    setItem(k, v) {
      if (failed) throw Error('Save unavailable');
      values[keys.indexOf(k)] = v;
      if (k === keys[0]) {
        const snapshot = values.slice();
        pending = pending
          .then(() => b.storage.set(keys, snapshot))
          .catch(() => {
            failed = true;
          });
      }
    },
  };
  if (host.dead) return;
  host.mute(p.isAudioEnabled === false);
  p.on(e.AUDIO_STATE_CHANGED, (on) => host.mute(!on));
  p.on(e.PAUSE_STATE_CHANGED, (on) => host.pause(on));
  let rewarded,
    interstitial,
    paused = false;
  a.on(e.REWARDED_STATE_CHANGED, (state) => {
    if (state === 'rewarded') rewarded?.(true);
    if (state === 'failed' || state === 'closed') rewarded?.(false);
  });
  a.on(e.INTERSTITIAL_STATE_CHANGED, (state) => {
    if (state === 'closed' || state === 'failed') interstitial?.(state === 'closed');
  });
  return {
    store,
    language: p.language,
    loaded: () => {
      b.setGameLoadingProgress(100);
      p.sendMessage('game_ready');
    },
    start: () => {
      p.sendMessage(paused ? 'level_resumed' : 'level_started');
      paused = false;
    },
    stop: (state) => {
      paused = state === 'PAUSED';
      if (paused) p.sendMessage('level_paused');
    },
    happy: () => p.sendMessage('player_got_achievement'),
    supports: (k) => (k === 'rewarded' ? a.isRewardedSupported : a.isInterstitialSupported),
    rewarded: () =>
      new Promise((done) => {
        rewarded = done;
        a.showRewarded('revive');
      }),
    interstitial: () =>
      new Promise((done) => {
        interstitial = done;
        a.showInterstitial('round_end');
      }),
  };
}
