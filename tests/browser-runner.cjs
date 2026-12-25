const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const names = [
  'core-regression',
  'qa-v20-core',
  'qa-sanitize',
  'qa-workbench',
  'qa-image-conversion',
  'qa-png-inputs'
];

const types = {
  '.mjs': 'application/javascript',
  '.js': 'application/javascript',
  '.html': 'text/html',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  let pathname = new URL(
    req.url, 'http://127.0.0.1'
  ).pathname;

  if (req.method !== 'GET') {
    res.writeHead(405);
    return res.end();
  }

  const isTest = names.some(n =>
    pathname === '/' + n + '.html' ||
    pathname === '/' + n + '.mjs'
  );

  const base = isTest ? '/tests' : '/engine';

  if (pathname === '/') pathname = '/index.html';
  if (!path.extname(pathname)) pathname += '.html';

  const p = path.resolve(base, '.' + pathname);

  if (!p.startsWith(base + '/')) {
    res.writeHead(403);
    return res.end();
  }

  fs.readFile(p, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      'Content-Type',
      types[path.extname(p)] ||
      'application/octet-stream'
    );
    res.end(data);
  });
});

(async () => {
  await new Promise(resolve =>
    server.listen(8181, '127.0.0.1', resolve)
  );

  const origin = 'http://127.0.0.1:8181';
  const result = {
    suites: {},
    externalRequests: []
  };

  let browser;

  try {
    browser = await chromium.launch({
      headless: true
    });

    for (const name of names) {
      const page = await browser.newPage();
      const errors = [];
      const missing = [];

      page.on('pageerror', e => {
        errors.push(e.message);
      });

      page.on('response', r => {
        if (r.status() >= 400) {
          missing.push([
            new URL(r.url()).pathname,
            r.status()
          ]);
        }
      });

      page.on('request', r => {
        const url = r.url();
        if (/^https?:/.test(url) &&
            !url.startsWith(origin + '/')) {
          result.externalRequests.push(
            url.split('?')[0]
          );
        }
      });

      try {
        if (name === 'qa-workbench') {
          await page.goto(
            origin + '/pdf-multi-tool.html'
          );
          await page.addScriptTag({
            url: origin + '/qa-workbench.mjs',
            type: 'module'
          });
        } else {
          await page.goto(
            origin + '/' + name + '.html'
          );
        }

        await page.waitForFunction(() => {
          try {
            const data = JSON.parse(
              document.getElementById(
                'qa-result'
              ).textContent
            );
            return ['PASS', 'FAIL'].includes(
              data.status
            );
          } catch {
            return false;
          }
        }, {}, { timeout: 90000 });

        const raw = JSON.parse(
          await page.locator(
            '#qa-result'
          ).textContent()
        );

        result.suites[name] = {
          status: raw.status,
          results: raw.results || [],
          checks: raw.checks || [],
          error: raw.error || raw.message || null,
          pageErrors: errors,
          missing
        };

        if (errors.length || missing.length) {
          result.suites[name].status = 'FAIL';
        }
      } catch (e) {
        result.suites[name] = {
          status: 'FAIL',
          error: e.message,
          pageErrors: errors,
          missing
        };
      }

      console.log(
        'SUITE',
        name,
        result.suites[name].status
      );

      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  result.status =
    Object.values(result.suites).every(
      x => x.status === 'PASS'
    ) && !result.externalRequests.length
      ? 'PASS' : 'FAIL';

  console.log(
    'RELEASE_BROWSER_RESULT ' +
    JSON.stringify(result)
  );

  if (result.status !== 'PASS') {
    process.exitCode = 1;
  }
})().catch(e => {
  console.error(e.message);
  server.close();
  process.exitCode = 1;
});
