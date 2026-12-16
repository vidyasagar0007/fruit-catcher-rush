const run = require('./runner.cjs'),
  assert = require('node:assert/strict');
const edge = process.argv.includes('--edge');
run(
  async (p, b, url) => {
    const failures = [];
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    const click = (a) =>
      p
        .locator('[data-do="' + a + '"]:visible')
        .first()
        .click();
    p.setDefaultTimeout(4300);
    await p.evaluate(() => {
      localStorage.setItem('fcr_high_score_v1', '72');
      localStorage.removeItem('fcr_save_v2');
      localStorage.removeItem('fcr_save_v2_previous');
    });
    await p.reload();
    const bind = async () =>
      p.evaluate(async () => {
        window.g = (await import('./js/main.js')).game;
        await document.fonts.ready;
      });
    await bind();
    assert.equal(await p.innerText('#best'), '72');
    for (const panel of ['daily', 'achievements', 'style', 'settings', 'stats', 'help', 'modes']) {
      await click(panel);
      await click('close');
    }
    await click('sound');
    await click('settings');
    await p.locator('[data-key="master"]').press('ArrowLeft');
    await p.locator('[data-key="reducedMotion"]').check();
    await click('close');
    await p.reload();
    await bind();
    assert.deepEqual(await p.evaluate(() => [g.audio.muted, g.audio.master, g.reducedMotion]), [
      true,
      0.74,
      true,
    ]);
    await click('sound');
    await click('settings');
    await p.locator('[data-key="reducedMotion"]').uncheck();
    await click('close');
    await click('start');
    await p.mouse.move(180, 400);
    await p.waitForFunction(() => g.player.x/g.width<.21);
    assert.ok(await p.evaluate(() => g.player.x / g.width < 0.21));
    if (await p.evaluate(() => !!(window.AudioContext || window.webkitAudioContext))) {
      assert.equal(await p.evaluate(() => g.audio.ctx?.state), 'running');
      console.log('Web Audio context running');
    } else console.log('Skipped Web Audio output: API missing in this browser');
    await p.keyboard.down('d');
    await p.waitForFunction(() => g.player.x/g.width>.25);
    await p.keyboard.up('d');
    assert.ok(await p.evaluate(() => g.player.x / g.width > 0.25));
    await p.keyboard.press('Space');
    assert.equal(await p.evaluate(() => g.state), 'PAUSED');
    let before = await p.evaluate(() => g.survivalTime);
    await p.waitForTimeout(200);
    assert.equal(before, await p.evaluate(() => g.survivalTime));
    await p.keyboard.press('Space');
    assert.ok(await p.evaluate(() => g.active));
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await p.evaluate(() => g.state), 'PAUSED');
    await click('resume');
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForTimeout(160);
    assert.equal(await p.evaluate(() => g.state), 'PAUSED');
    await click('end');
    await click('restart');
    assert.ok(await p.evaluate(() => g.active && g.score === 0 && g.lives === 3));
    await click('pause');
    await click('menu');
    console.log(
      'Menus, saved settings, keyboard, mouse, blur and simulated visibility change, pause and restart OK',
    );
    const sizes = [
      [1920, 1080],
      [1366, 768],
      [1280, 720],
      [768, 1024],
      [390, 844],
      [375, 667],
      [844, 390],
      [667, 375],
    ];
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(95);
      const issues = await p.evaluate(async () => {
        const issues = [],
          el = (s) => document.querySelector(s),
          rect = (s) => el(s).getBoundingClientRect();
        function fit(s) {
          const r = rect(s);
          if (
            r.left < -0.1 ||
            r.right > innerWidth + 0.1 ||
            r.top < -0.1 ||
            r.bottom > innerHeight + 0.1
          )
            issues.push(s + ' outside');
        }
        ['header', '.brand', '#modes', '#start-btn', 'footer'].forEach(fit);
        if (rect('.brand').bottom > rect('#modes').top || rect('#start-btn').bottom > rect('footer').top)
          issues.push('menu overlap');
        for (const mode of ['classic', 'time_rush', 'endless', 'challenge', 'zen']) {
          g.startNewGame(mode);
          fit('canvas');
          fit('#hud .orb');
          if (rect('#hud').bottom > rect('canvas').top + 0.5) issues.push(mode + ' hud overlap');
          if (rect('#hud .orb').right > innerWidth || rect('#scoreBox').left < -0.5)
            issues.push(mode + ' hud outside');
          for (const s of ['#scoreBox', '#levelBox', '#comboBox', '#statusBox']) {
            if (el(s).scrollHeight > el(s).clientHeight + 3) issues.push(mode + ' ' + s + ' overflow');
          }
          if (mode === 'time_rush') {
            g.timeRemaining = 9;
            g.update(0.01);
            g.ui.hud(g);
            if (!el('.warning')) issues.push('no warning');
            g.update(10);
          } else if (mode === 'endless') {
            g.mistake(false);
            g.mistake(false);
            g.mistake(true);
          } else if (mode === 'classic') g.mistake(true);
          else g.end('Finished');
          if (g.state !== 'GAME_OVER' || !el('#sheet').open || el('[data-do=revive]'))
            issues.push('results');
          g.showMenu();
        }
        return issues;
      });
      console.log(width, height, issues);
      if (issues.length) failures.push([width, height, issues]);
    }
    const mobile = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 3,
    });
    mobile.on('pageerror', (e) => failures.push(e.message));
    await mobile.goto(url);
    await mobile.tap('#start-btn');
    await mobile.evaluate(async () => {
      window.g = (await import('./js/main.js')).game;
    });
    if (process.argv.includes('--webkit')) {
      await mobile.touchscreen.tap(335, 420);
    } else {
      const dev = await mobile.context().newCDPSession(mobile);
      const touch = (type, list) =>
        dev.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: list.map(([id, x]) => ({ id, x, y: 420 })),
        });
      await touch('touchStart', [[1, 205]]);
      await touch('touchMove', [[1, 335]]);
      await touch('touchStart', [
        [1, 335],
        [2, 21],
      ]);
      await mobile.waitForFunction(() => g.player.x/g.width > .76, null, {timeout: 3500});
      assert.ok(await mobile.evaluate(() => g.player.x / g.width > 0.76 && scrollY === 0));
      await touch('touchEnd', []);
    }
    await mobile.waitForFunction(() => g.player.x/g.width > .76, null, {timeout: 3500});
    assert.ok(await mobile.evaluate(() => g.player.x / g.width > 0.76 && scrollY === 0));
    await mobile.setViewportSize({ width: 844, height: 390 });
    await mobile.waitForFunction(() => g.width > g.height, null, {timeout: 3500});
    assert.ok(
      await mobile.evaluate(
        () => g.active && g.width > g.height && g.drops.every((d) => d.x <= g.width),
      ),
    );
    await mobile.close();
    await p.setViewportSize({ width: 960, height: 640 });
    await p.evaluate(() => {
      let f = document.createElement('iframe');
      f.src = './';
      f.width = 640;
      f.height = 480;
      f.style = 'position:absolute;top:0;left:0;z-index:10';
      document.body.append(f);
    });
    await p.frameLocator('iframe').locator('#start-btn').click();
    await p.frameLocator('iframe').locator('[data-do=pause]').click();
    await p.frameLocator('iframe').locator('[data-do=resume]').click();
    await p.evaluate(() => document.querySelector('iframe').remove());
    console.log('Touch, orientation and 640x480 iframe OK');
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.evaluate(() => g.startNewGame('time_rush'));
    await p.waitForTimeout(1000);
    const stats = await p.evaluate(
      () =>
        new Promise((resolve) => {
          const samples = [];
          let last = 0;
          function tick(t) {
            if (last) samples.push(t - last);
            last = t;
            if (samples.length < 180) return requestAnimationFrame(tick);
            const total = samples.reduce((a, b) => a + b, 0);
            samples.sort((a, b) => a - b);
            resolve({
              fps: Math.round(1800000 / total) / 10,
              p95ms: samples[170],
              worstMs: samples.at(-1),
              frames: samples.length,
              heap: performance.memory?.usedJSHeapSize,
            });
          }
          requestAnimationFrame(tick);
        }),
    );
    console.log('1366x768 headless rAF sample', JSON.stringify(stats));
    assert.deepEqual(failures, []);
    console.log('PASS');
  },
  '..',
  edge,
);
