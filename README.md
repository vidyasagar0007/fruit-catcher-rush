# Fruit Catcher Rush

**[Play Fruit Catcher Rush](https://fruit-catcher-rush.netlify.app/)**

Catch falling fruit, dodge bombs and keep a streak going across five arcade modes. Line up the center of the basket for extra points, chase daily goals and unlock new baskets and island themes. The standalone game runs entirely in the browser, without an account or ads.

<p align="center">
  <img src="docs/screenshots/desktop.png" width="74%" alt="Desktop Classic round with a double combo and magnet active">
  <img src="docs/screenshots/mobile.png" width="19%" alt="Portrait Classic round with a shield falling toward the basket">
</p>

## Run locally

With Git and Python 3 installed, run these commands in a terminal.

```sh
git clone https://github.com/vidyasagar0007/fruit-catcher-rush.git
cd fruit-catcher-rush
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local game](http://127.0.0.1:8000/) and press **Play**. Serve the source over HTTP so the browser can load the JavaScript modules. Use the same browser, host and port to keep your records. Saves and settings stay in local storage for that origin.

## Controls and game modes

Press Play for Classic. Use the arrows beside the mode name or press the mode itself. Move the mouse, drag a single finger, or hold A/D or the arrow keys. Space, P or Escape pauses and resumes. Use Tab and Enter to navigate. Finish run on the pause screen banks progress. Restart or returning to the menu directly abandons the current attempt.

| Mode | Goal and rules |
|---|---|
| Classic | Catch fruit for points. A missed fruit resets the streak. An unshielded bomb ends the run. |
| Time Rush | Score for 60 seconds of active play. Bombs deduct up to ten points. The clock turns red in the final ten seconds. |
| Endless | Start with three hearts. Each missed fruit or bomb costs one heart. |
| Challenge | Complete a one-run goal to unlock the next mission. The rotation covers a fruit variety, a streak, a score, then survival. A bomb ends the attempt. |
| Zen | No bombs, no forced ads, slower music and no deadline. Turn off score tracking in Settings. Fruit counts and XP still accrue. |

Aim for the middle 36% of the rim for an extra point. Catch 5, 10 or 20 consecutively for ×2, ×3 or ×4. A 20-fruit streak or reaching level 3 can start a frenzy. Ten perfect catches earn a free continue after a natural Classic or Endless defeat. A continue clears the field and adds four seconds of protection. Only one continue is possible.

### Power-ups

Magnet pulls fruit for 6 seconds. Freeze halves fall speed for 5 seconds. Shield absorbs one mistake within 12 seconds. Double score lasts 7 seconds. A plum slows objects to 60% for 2.5 seconds. A rainbow berry starts a 3-second frenzy subject to cooldown. A heart restores one missing Endless life. Catch a plum or rainbow berry within 5 seconds of golden fruit for a 15-point blend bonus before multipliers. The stronger slowdown wins. The game never adds repeated pickup durations together.

### Progression

A fruit earns 2 XP, a perfect catch adds 1, each new achievement adds 20, a mission adds 40, and the daily goal adds 50. Each player level takes 100 XP. The level badge opens records and the collection. Baskets unlock at levels 2 and 5, themes at 3 and 6. Daily goals change at local midnight. Finish the run to count progress toward the day on which it ends.

## Technology and project structure

HTML5 Canvas draws the action. JavaScript modules handle input, scoring, Web Audio and browser storage. CSS adapts the controls and play area to desktop windows, tablets and phones in portrait or landscape. The game uses local WebP images and a bundled WOFF2 font. esbuild packages the runtime and Playwright drives browser tests.

- `assets/` contains the artwork, font and font license. `docs/screenshots/` holds the gameplay captures shown above.

- `index.html` and `css/style.css` provide semantic controls, the responsive layout, a native modal dialog and reduced motion.
- `js/main.js` binds services and tracks resize, visibility and page lifetime. `game.js` owns the single animation loop, state, scoring, fair landing lanes and timekeeping. `modes.js` defines mission rules. `config.js` retains the fruit weights, score thresholds and v1 save keys.
- `actor.js` maps normalized flight progress to the current viewport. `fruit.js`, `bomb.js`, `powerup.js`, `player.js` and `collision.js` handle objects and rim collisions. `art.js` caches images. `particles.js` limits particles, rings and labels.
- `input.js` handles primary pointers, pointer capture and keys. `audio.js` synthesizes the soundtrack and effects after interaction. `ui.js` owns menus and HUD updates.
- `storage.js` validates v2 data, recovers from the previous snapshot and reads legacy scores, combo and preferences. Unknown future versions remain read-only. Denied storage falls back to the session. A revive credits only new progress.
- `platform.js` provides lifecycle calls, host mute and pause, serialized ad requests, availability and deadlines. `target.js` selects standalone in source. The build substitutes exactly one adapter and excludes all others. `js/crazygames.js` retains the v3 integration. Six other adapters are under `js/adapters/`.

## Build and test

Use Node.js 22 or newer, npm and a local Chrome installation. Runtime play does not require installing packages.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run browser
node build.mjs standalone
```

`npm.cmd test` runs headless logic checks including a 30-minute simulated session and offline SDK doubles. `npm.cmd run browser` runs Playwright against an ephemeral loopback server. Additional commands are `node tests/browser.cjs --edge` and, after `npx.cmd playwright install webkit`, `node tests/browser.cjs --webkit`. The test suite lives in `tests/`.

Builds are placed under `dist/<target>`. Every build without `--enable-sdk` has ads and external SDKs disabled. The builder restricts target names. It only packages the runtime, the font license and the selected platform's boot files. Copy the contents of one build to a static host. Never upload the project root, tests, npm dependencies, backups, or any private credentials.

## Deploy the standalone game

Connect the repository through [Netlify’s Git import](https://docs.netlify.com/start/quickstarts/deploy-from-repository/) and choose `main` as the production branch. Leave the base directory at the repository root. The checked-in `netlify.toml` selects Node.js 22, runs `npm run build` and publishes only `dist/standalone`. The build bundles the ES modules into `game.js` and leaves platform SDKs out. The resulting `index.html` belongs at the site root.

Choose a free `netlify.app` address. Once the repository is linked and automatic publishing is enabled, a push to `main` starts the next production build. Check the deployment log, open the HTTPS site and start a round. The standalone site needs no environment secrets, account sign-in for players or ad network.

## Platform configuration

Use issued **public game identifiers** only. Supply them through `FCR_GAME_ID` and, for Y8, `FCR_APP_ID` in the build shell. Credentialed builds fail before writing output if required values are missing. The browser bundle contains the supplied public identifiers. No secret should ever be passed to these variables.

| Target and command | Required setup and behavior |
|---|---|
| `node build.mjs standalone` | Local files, Itch.io or Netlify. No ad calls. |
| `node build.mjs crazygames --enable-sdk` | [SDK v3](https://docs.crazygames.com/sdk/intro/) only. Enable [Progress Save](https://docs.crazygames.com/sdk/data/) in submission settings. Uses host mute, loading, gameplay and happytime. Ads stay off for Basic Launch. Add `--ads` only for an authorized [Full Implementation](https://docs.crazygames.com/requirements/ads/). |
| `node build.mjs gamemonetize --enable-sdk` | Requires the dashboard game ID. The [HTML5 SDK](https://gamemonetize.com/sdk) supplies pause/start and `showBanner`. No verified reward interface was used. |
| `node build.mjs gamedistribution --enable-sdk` | Requires a game hash. The [implementation guide](https://github.com/GameDistribution/GD-HTML5/wiki/SDK-Implementation) includes a pre-roll. Only the first non-Zen play is eligible. [Rewarded](https://github.com/GameDistribution/GD-HTML5/wiki/Rewarded-Ads) requires preload and watch completion. |
| `node build.mjs playgama --enable-sdk` | [Bridge v2 startup](https://wiki.playgama.com/playgama/bridge-sdk/api), Bridge storage and audio/pause events. The build writes a [config](https://wiki.playgama.com/playgama/bridge-sdk/config) with round_end and revive placements. Confirm portal settings, language scope and any distributor-specific identifiers. |
| `node build.mjs gamepix --enable-sdk` | [GamePix v3](https://partners.gamepix.com/sdk/doc/javascript) in the GamePix Player. Uses manual loading and start, pause/resume and its promise success flag. |
| `node build.mjs y8 --enable-sdk` | Requires both Y8 IDs. Uses [initialization](https://docs.y8.com/sdk/intro/) and [next and reward placements](https://docs.y8.com/sdk/advertising/). No sign-in flow. |
| `node build.mjs poki --enable-sdk` | Requires portal onboarding. Uses [Poki HTML5](https://developers.poki.com/guide/sdk-html5) loading and gameplay signals. A rewarded break must resolve true. |

An eligible interstitial runs before restarting at a completed round, subject to the SDK and conservative local spacing. No interstitial runs during play, from ordinary navigation, in Zen, or on a result offering a revive. The optional rewarded continue requires a natural Classic or Endless loss after at least 25 seconds, every third completed run, with at least 180 seconds between offers. Inventory cannot be guaranteed. An unavailable, dismissed, failed or timed-out video earns nothing. A failed reward disables further offers in that session. SDK initialization has a 5.5-second guard after the adapter begins. The ad watchdog is 90 seconds. Platform pause and mute take precedence over the game settings. The player resumes manually after an interruption.

## Asset credits

The backgrounds, wordmark, fruit, baskets and medals were generated for this game with OpenAI image generation. The artwork was prepared as local WebP assets. Navigation icons use custom SVG paths. Music and effects are synthesized in Web Audio. [Fredoka](https://fontsource.org/fonts/fredoka/about) is distributed under the SIL Open Font License 1.1. Keep `assets/OFL.txt` with every build. esbuild and Playwright are development tools only. Platform SDK terms apply to their respective builds.

## Game portal publishing checklist

- Test the exact target on HTTPS and inside its preview iframe. Check portrait, landscape, safe areas, touch, audio unlock and saving on physical Android and iOS devices.
- Check the correct publisher account, target game ID, save option, supported language, consent and privacy requirements. Approve the platform's current placements before enabling ads.
- In official test mode, verify muted and paused states, inventory, cancel, error, full completion, duplicate callbacks and restart. Verify recovery from an unavailable SDK and a blocked storage backend.
- Confirm clean network requests and a single SDK. Test file sizes and upload the matching covers, screenshots and real gameplay previews.
