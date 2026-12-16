import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const root = path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const name = process.argv[2] || 'standalone';
const allowed = [
  'standalone',
  'crazygames',
  'gamemonetize',
  'gamedistribution',
  'playgama',
  'gamepix',
  'y8',
  'poki',
];
if (!allowed.includes(name)) throw Error('Choose ' + allowed.join(', '));
const enabled = name !== 'standalone' && process.argv.includes('--enable-sdk');
const cfg = { name, enabled, ads: enabled && (name !== 'crazygames' || process.argv.includes('--ads')) };
if (enabled && ['gamemonetize', 'gamedistribution', 'y8'].includes(name))
  cfg.gameId = process.env.FCR_GAME_ID || '';
if (enabled && name === 'y8') cfg.appId = process.env.FCR_APP_ID || '';
if (Object.values(cfg).includes(''))
  throw Error('Missing public FCR_GAME_ID or FCR_APP_ID. No build written.');
const dir = path.join(root, 'dist', name);
fs.mkdirSync(dir, { recursive: true });
if (
  fs
    .readdirSync(dir)
    .some(
      (x) =>
        !['assets', 'css', 'game.js', 'index.html', 'boot.js', 'playgama-bridge-config.json'].includes(
          x,
        ),
    )
)
  throw Error('Unexpected files in output folder. Choose a clean build folder.');
const sdk = name === 'crazygames' ? './crazygames.js' : './adapters/' + name + '.js';
const entry =
  'export const config=' +
  JSON.stringify(cfg) +
  ';' +
  (enabled ? `export {init} from '${sdk}';` : 'export const init=()=>null;');
await build({
  entryPoints: ['js/main.js'],
  outfile: path.join(dir, 'game.js'),
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  bundle: true,
  minify: true,
  legalComments: 'none',
  plugins: [
    {
      name: 'selected-platform',
      setup(b) {
        b.onLoad({ filter: /[\\/]target\.js$/ }, () => ({
          contents: entry,
          resolveDir: path.resolve('js'),
        }));
      },
    },
  ],
});
for (const folder of ['assets', 'css']) fs.cpSync(folder, path.join(dir, folder), { recursive: true });
let html = fs
  .readFileSync('index.html', 'utf8')
  .replace('type="module" src="js/main.js"', 'src="game.js"');
// A data URL avoids cross-origin font preloads when opened via file://.
const css = path.join(dir, 'css', 'style.css');
fs.writeFileSync(
  css,
  fs
    .readFileSync(css, 'utf8')
    .replace(
      '../assets/fredoka.woff2',
      'data:font/woff2;base64,' + fs.readFileSync('assets/fredoka.woff2').toString('base64'),
    ),
);
fs.unlinkSync(path.join(dir, 'assets', 'fredoka.woff2'));
html = html.replace(/<link rel="preload"[^>]*>/g, '');
const bridgeFile = path.join(dir, 'playgama-bridge-config.json');
if (name === 'playgama' && enabled) {
  fs.writeFileSync(
    bridgeFile,
    JSON.stringify({
      advertisement: {
        interstitial: { placements: [{ id: 'round_end' }] },
        rewarded: { placements: [{ id: 'revive' }] },
      },
    }),
  );
} else if (fs.existsSync(bridgeFile)) fs.unlinkSync(bridgeFile);
const external = {
  crazygames: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
  poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
  gamepix: 'https://integration.gamepix.com/sdk/v3/gamepix.sdk.js',
};
if (enabled && external[name]) {
  const before = name === 'gamepix' ? '<script>window.GamePixConfig={lifecycle:"manual"}</script>' : '';
  html = html.replace('<head>', '<head>' + before + '<script src="' + external[name] + '"></script>');
}
if (enabled && name === 'playgama') {
  const links = html.match(/<link [^>]+>/g).join('');
  const body = html.split('<body>')[1].split('<script')[0];
  const start = `(async()=>{let timer;
    try{await Promise.race([window.bridge.initialize(),new Promise((_,reject)=>timer=setTimeout(reject,5500))]);window.bridge.setGameLoadingProgress(0)}
    catch{window.bridge=undefined}finally{clearTimeout(timer)}
    document.head.insertAdjacentHTML("beforeend",${JSON.stringify(links)});
    document.body.innerHTML=${JSON.stringify(body)};
    const script=document.createElement("script");script.src="game.js";document.body.append(script);
  })()`;
  fs.writeFileSync(path.join(dir, 'boot.js'), start);
  html =
    html.split('<link')[0] +
    '<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script></head><body><script src="boot.js"></script></body></html>';
} else if (fs.existsSync(path.join(dir, 'boot.js'))) fs.unlinkSync(path.join(dir, 'boot.js'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log('Built', dir, enabled ? 'SDK enabled' : 'offline');
