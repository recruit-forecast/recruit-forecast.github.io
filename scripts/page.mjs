// Open the site in headless Chromium with any data set held in memory, so scripts can call the
// page's own model (initPredict, MAPT, ...) exactly as the browser does. The clock is frozen at
// `today` 20:00 KST because the page's notion of "today" feeds some of its state.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { FILE_KEYS, FILES } from './data.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

export async function openSite(codeDir, all, today) {
  const { chromium } = await import('playwright');
  const root = path.resolve(codeDir);
  const srv = await new Promise(r => {
    const s = http.createServer((q, res) => {
      const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => r(s));
  });
  const known = new Set(FILES.flatMap(f => FILE_KEYS[f]));
  const body = f => {
    const o = Object.fromEntries(FILE_KEYS[f].filter(k => all[k] !== undefined).map(k => [k, all[k]]));
    if (f === 'meta') for (const k of Object.keys(all)) if (!known.has(k)) o[k] = all[k]; // keys of older backups
    return JSON.stringify(o);
  };
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date(`${today}T20:00:00+09:00`));
  await page.route(/\/data\/([a-z]+)\.json(\?.*)?$/, (route, req) => {
    const f = req.url().match(/\/data\/([a-z]+)\.json/)[1];
    route.fulfill({ status: 200, contentType: 'application/json', body: body(f) });
  });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.waitForFunction(() => typeof window.initPredict === 'function' && document.getElementById('stats')?.children.length > 0, null, { timeout: 60000 });
  return { page, errors, close: async () => { await browser.close(); srv.close(); } };
}
