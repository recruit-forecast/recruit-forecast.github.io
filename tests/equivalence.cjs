// Equivalence check: the split site (index.html + js + data/*.json) must behave exactly like
// the single-file baseline page (tests/baseline/v313.html) on the same data.
//   V1 data   - data/*.json reassembled == baseline md/cfg
//   V2 code   - model.js + app.js == baseline inline scripts (only the export line added)
//   V3 scores - every prediction the page makes is identical; backtest numbers are printed
//   V4 screen - screenshots (pixel) and DOM are identical across tabs, states and two widths
// Usage: node tests/equivalence.cjs [--new=URL] [--at=2026-11-27T20:30:00+09:00]
// The clock is frozen because the page scores only records whose result date <= today (KST).
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const BASE = path.join(__dirname, 'baseline', 'v313.html');
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'meta.json'), 'utf8'));
const AT = arg('at') || `${META.asof}T20:30:00+09:00`;
const OUT = path.join(__dirname, 'out');
const FILES = ['records', 'companies', 'postings', 'ledger', 'news', 'meta'];

let fails = 0;
const report = (id, ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${msg}`); if (!ok) fails++; };

function baselineJSON(id) {
  const h = fs.readFileSync(BASE, 'utf8'), a = `<script id="${id}" type="application/json">`;
  const i = h.indexOf(a) + a.length;
  return JSON.parse(h.slice(i, h.indexOf('</script>', i)));
}

function v1() {
  const md = baselineJSON('md'), cfg = baselineJSON('cfg');
  const all = Object.assign({}, ...FILES.map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json'), 'utf8'))));
  const pick = keys => Object.fromEntries(keys.map(k => [k, all[k]]));
  const extra = Object.keys(all).filter(k => !(k in md) && !(k in cfg));
  report('V1', JSON.stringify(pick(Object.keys(md))) === JSON.stringify(md) && JSON.stringify(pick(Object.keys(cfg))) === JSON.stringify(cfg) && !extra.length,
    `data/*.json == baseline md(${Object.keys(md).length} keys) + cfg(${Object.keys(cfg).length} keys)${extra.length ? ' extra: ' + extra : ''}`);
}

function v2() {
  const h = fs.readFileSync(BASE, 'utf8');
  const js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const EXPORT = "if(typeof module!=='undefined'&&module.exports)module.exports=mkM;";
  const mine = fs.readFileSync(path.join(ROOT, 'model.js'), 'utf8').replace(EXPORT, '') + '\n' + fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const norm = s => s.split('\n').filter(l => l.trim()).join('\n');
  report('V2', norm(js) === norm(mine), 'model.js + app.js == baseline inline scripts (blank lines ignored, export line removed)');
}

function serve() {
  const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => res(s));
  });
}

async function open(browser, url, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.clock.setFixedTime(new Date(AT));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.initPredict === 'function' && document.getElementById('stats') && document.getElementById('stats').children.length > 0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return { ctx, page, errs };
}

// Everything the model computes, for every record, in the page's own globals.
const PROBE = () => {
  const md = JSON.parse(document.getElementById('md').textContent);
  const doc = md.pairs.map(([c, r, a, b]) => { const p = window.initPredict(c, a); return { c, r, a, b, p, rk: window.rankDaysV2(p.days), v1: window.initPredictV1(c, a) }; });
  const apt = (md.apt || []).map(([c, r, a, b]) => ({ c, r, a, b, p: MAPT.predict(c, a, null) }));
  return JSON.stringify({ doc, apt, stats: document.getElementById('stats').innerText });
};

function score(rows, hol, today, rank) {
  const H = new Set(hol), DAY = 864e5, pd = s => Date.parse(s + 'T00:00:00Z'), ds = t => new Date(t).toISOString().slice(0, 10);
  const isBd = t => { const w = new Date(t).getUTCDay(); return w && w !== 6 && !H.has(ds(t)); };
  const bdBtw = (a, b) => { let t = pd(a), e = pd(b), k = 0; while (t < e) { t += DAY; if (isBd(t)) k++; } return k; };
  const wk = s => ds(pd(s) - ((new Date(pd(s)).getUTCDay() + 6) % 7) * DAY);
  let n = 0, hit = 0, ex = 0; const ae = [];
  for (const x of rows) {
    if (x.c === '삼성SDI' || x.a < '2025-01-01' || x.b > today || !x.p.days.length) continue;
    const tw = Object.entries(x.p.weeks).reduce((m, y) => y[1] > m[1] ? y : m)[0], top = rank(x)[0][0];
    n++; if (tw === wk(x.b)) hit++; if (top === x.b) ex++; ae.push(top < x.b ? bdBtw(top, x.b) : bdBtw(x.b, top));
  }
  const pc = k => `${k}/${n} (${(100 * k / n).toFixed(1)}%)`;
  return `${n}회차 · 유력 주 ${pc(hit)} · 1순위 날 ${pc(ex)} · 평균 오차 ${(ae.reduce((a, b) => a + b, 0) / n).toFixed(3)}영업일 · ±1 ${pc(ae.filter(v => v <= 1).length)} · ±2 ${pc(ae.filter(v => v <= 2).length)}`;
}

const STATES = [
  ['처음', async () => {}],
  ['서류 삼성전자 검색', p => search(p, '삼성전자')],
  ['달력 보기', p => p.click('#cal-btn')],
  ['인적성 탭 SK하이닉스 검색', async p => { await p.click('[data-mode="apt"]'); await search(p, 'SK하이닉스'); }],
  ['면접 탭', p => p.click('[data-mode="int"]')],
  ['회사 목록 열기', p => p.evaluate(() => { const d = document.getElementById('colist'); d.open = true; })],
  ['예측 방법 열기', p => p.evaluate(() => { const d = document.getElementById('howto'); d.open = true; })],
];
async function search(p, name) {
  for (const id of ['#q-co', '#q-post', '#q-dl']) await p.fill(id, '');
  await p.fill('#q-co', name); await p.waitForTimeout(300);
  const ac = p.locator('#ac-list li:visible').first(); if (await ac.count()) { await ac.click(); await p.waitForTimeout(300); }
  const pacs = p.locator('#pac-list li:visible'), main = pacs.filter({ hasText: '공채' }).first(), pac = (await main.count()) ? main : pacs.first(); if (await pac.count()) { await pac.click(); await p.waitForTimeout(300); }
  await p.click('#f button[type=submit]');
}

async function pixelDiff(browser, a, b) {
  if (a.equals(b)) return { d: 0, h: 0, txt: '0' };
  const pg = await browser.newPage();
  const n = await pg.evaluate(async ([x, y]) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [A, B] = await Promise.all([load(x), load(y)]);
    if (A.width !== B.width || A.height !== B.height) return -1;
    const px = I => { const c = new OffscreenCanvas(I.width, I.height), g = c.getContext('2d'); g.drawImage(I, 0, 0); return g.getImageData(0, 0, I.width, I.height).data; };
    const p = px(A), q = px(B); let d = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) { d++; const k = i / 4, x = k % A.width, y = (k / A.width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { d, h: d ? y1 - y0 + 1 : 0, txt: d ? d + ` (영역 x${x0}-${x1}, y${y0}-${y1})` : '0' };
  }, [a.toString('base64'), b.toString('base64')]);
  await pg.close(); return n;
}

// Normalised markup. Known, display-neutral differences are removed here:
//  - script/style/link: the baseline keeps CSS and data inline in <body>.
//  - .whytip: app.js now runs after the whole page is parsed, so the hidden tooltip node is appended
//    after #topfab/#voxfab instead of before them. It is position:absolute with z-index 50 (> fabs' 40),
//    so the order has no visual effect; it is checked separately (exactly one, hidden).
//  - hz***** ids: random SVG pattern ids generated on every render, in both pages.
const DOM = () => { const b = document.body.cloneNode(true); b.querySelectorAll('script,style,link,.whytip').forEach(s => s.remove()); return b.innerHTML.replace(/\bhz[a-z0-9]{4,}\b/g, 'hz#').replace(/\s+/g, ' '); };
const TIPS = () => [...document.querySelectorAll('.whytip')].map(t => t.hidden).join();

(async () => {
  console.log(`기준 시각 ${AT}`);
  v1(); v2();
  const srv = await serve();
  const origin = `http://127.0.0.1:${srv.address().port}`;
  const OLD = origin + '/tests/baseline/v313.html', NEW = arg('new') === 'baseline' ? OLD : arg('new') || origin + '/index.html'; // --new=baseline: noise check (old vs old)
  const browser = await chromium.launch();
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  try {
    // V3
    const o = await open(browser, OLD, { width: 1905, height: 940 }), n = await open(browser, NEW, { width: 1905, height: 940 });
    const [po, pn] = [await o.page.evaluate(PROBE), await n.page.evaluate(PROBE)];
    const today = new Date(Date.parse(AT) + 9 * 36e5).toISOString().slice(0, 10), md = baselineJSON('md');
    const D = JSON.parse(po), E = JSON.parse(pn);
    report('V3', po === pn, `서류 ${D.doc.length}건(v2·v1) · 인적성 ${D.apt.length}건 예측 결과 완전 일치`);
    console.log('  서류 v2: ' + score(E.doc, md.hol, today, x => x.rk));
    console.log('  서류 v1: ' + score(E.doc.map(x => ({ ...x, p: x.v1 })), md.hol, today, x => [...x.p.days].sort((a, b) => b[1] - a[1])));
    console.log('  인적성 : ' + score(E.apt, md.hol, today, x => [...x.p.days].sort((a, b) => b[1] - a[1])));
    console.log('  화면 표시(서류): ' + E.stats.replace(/\s+/g, ' '));
    for (const x of [o, n]) await x.ctx.close();

    // V4
    for (const vp of [{ width: 1905, height: 940 }, { width: 390, height: 844 }]) {
      const a = await open(browser, OLD, vp), b = await open(browser, NEW, vp);
      for (const [i, [name, act]] of STATES.entries()) {
        for (const x of [a, b]) { await act(x.page); await x.page.waitForTimeout(900); await x.page.evaluate(() => document.fonts.ready); await x.page.evaluate(() => scrollTo(0, 0)); await x.page.waitForTimeout(300); }
        const shot = p => p.screenshot({ fullPage: true, caret: 'hide', animations: 'disabled' });
        const [sa, sb] = [await shot(a.page), await shot(b.page)];
        const [da, db] = [await a.page.evaluate(DOM), await b.page.evaluate(DOM)];
        const [ta, tb] = [await a.page.evaluate(TIPS), await b.page.evaluate(TIPS)];
        if (ta !== tb || ta !== 'true') report('V4', false, `${vp.width}px · ${name}: whytip old=${ta} new=${tb}`);
        const d = await pixelDiff(browser, sa, sb), tag = `${vp.width}-${i}`;
        fs.writeFileSync(path.join(OUT, `${tag}-old.png`), sa); fs.writeFileSync(path.join(OUT, `${tag}-new.png`), sb);
        if (da !== db) { let k = 0; while (da[k] === db[k]) k++; console.log('  DOM 첫 차이: old=' + JSON.stringify(da.slice(k - 80, k + 120)) + '\n               new=' + JSON.stringify(db.slice(k - 80, k + 120))); }
        // Chromium anti-aliasing noise: the baseline compared with itself (--new=baseline) differs by
        // 2-10 px on one 2-px-high line in some 1905px states. Allow that much and say so; anything more fails.
        const noise = d !== -1 && d.d > 0 && d.d <= 20 && d.h <= 2;
        report('V4', d !== -1 && (d.d === 0 || noise) && da === db, `${vp.width}px · ${name}: 픽셀 차이 ${d === -1 ? '크기 다름' : d.txt}${noise ? ' = 렌더링 잡음(원본끼리도 발생)' : ''} · DOM ${da === db ? '같음' : '다름'}`);
      }
      report('V4', !a.errs.length && !b.errs.length, `${vp.width}px 오류 없음${a.errs.length || b.errs.length ? ' old=' + JSON.stringify(a.errs) + ' new=' + JSON.stringify(b.errs) : ''}`);
      for (const x of [a, b]) await x.ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
  console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과');
  process.exit(fails ? 1 : 0);
})();
