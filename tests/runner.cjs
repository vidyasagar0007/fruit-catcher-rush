const { chromium } = require('playwright'),
  http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path');
module.exports = async function run(test, root = '..', edge = false) {
  const dir = path.resolve(__dirname, root);
  const server = http.createServer((req, res) => {
    const file = path.resolve(dir, '.' + req.url.split('?')[0].replace(/\/$/, '/index.html'));
    if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      'Content-Type',
      {
        html: 'text/html',
        js: 'text/javascript',
        css: 'text/css',
        webp: 'image/webp',
        png: 'image/png',
        woff2: 'font/woff2',
        svg: 'image/svg+xml',
      }[file.split('.').pop()] || 'application/octet-stream',
    );
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  let b;
  try {
    b = process.argv.includes('--webkit')
      ? await require('playwright').webkit.launch({ headless: true })
      : await chromium.launch({ channel: edge ? 'msedge' : 'chrome', headless: true, args: [] });
    console.log(b.version());
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    const page = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e);
      console.log(e.message);
    });
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 180));
    });
    await page.route(/^https:/, (r) => r.abort());
    await page.goto(url);
    await test(page, b, url);
    if (errors.length) throw errors[0];
  } finally {
    await b?.close();
    server.close();
  }
};
