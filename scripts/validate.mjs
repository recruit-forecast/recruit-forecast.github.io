// Pre-merge / pre-deploy check for data/*.json. Ports the "올리기 전 검사" rules of the old daily
// jobs (prompt A §7, B §8, C §4) into one place.
//
//   node scripts/validate.mjs --head=. [--base=<git ref | dir | backup.json>] [--allow-existing] [--page]
//
// - Format rules always run on the whole head data (the data had no violations on 2026-11-30).
// - With --base, existing records must survive unchanged, except for the narrow edits the daily jobs
//   were allowed (fill empty fields, append, confirm a 「미확인」 record, ...). Any other change to
//   existing data is an error unless --allow-existing (PR label `edits-existing`, a human-reviewed PR).
// - --page opens the site in Chromium and repeats the old smoke test (search, tabs, calendar, 390px).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const FILES = ['records', 'companies', 'postings', 'ledger', 'news', 'meta'];
const LV = ['공식', '지원자', '월만'];
const TEST = ['separate', 'parallel', 'with_interview', 'reference', 'none', 'unknown'];
const CATS = ['반도체·전자', '자동차·모빌리티', '조선·중공업·방산·항공', '배터리·화학·소재·정유', 'IT·SW·통신', '건설·물류', '바이오·식품', '금융'];
// Fields only a person changes (never the daily jobs).
const FROZEN = ['hol', 'pool', 'devlog', 'trkExcl'];

const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().startsWith(s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hkOf = d => d.slice(0, 4) + (+d.slice(5, 7) <= 6 ? 'H1' : 'H2');

export function bdGap(hol, a, b) {
  const H = new Set(hol), DAY = 864e5, ds = t => new Date(t).toISOString().slice(0, 10);
  let t = Date.parse(a + 'T00:00:00Z'), k = 0; const e = Date.parse(b + 'T00:00:00Z');
  while (t < e) { t += DAY; const w = new Date(t).getUTCDay(); if (w && w !== 6 && !H.has(ds(t))) k++; }
  return k;
}

// ---------- loading: a data dir, a {md,cfg} backup json, or a git ref ----------
export function load(src, root = '.') {
  if (fs.existsSync(src) && fs.statSync(src).isFile()) { const j = JSON.parse(fs.readFileSync(src, 'utf8')); return { ...j.md, ...j.cfg }; }
  if (fs.existsSync(path.join(src, 'data'))) return Object.assign({}, ...FILES.map(f => JSON.parse(fs.readFileSync(path.join(src, 'data', f + '.json'), 'utf8'))));
  return Object.assign({}, ...FILES.map(f => JSON.parse(execFileSync('git', ['show', `${src}:data/${f}.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 }))));
}

// ---------- rules ----------
export function validate(head, base = null, { allowExisting = false } = {}) {
  const errors = [], existing = [];
  const err = m => errors.push(m);
  const chg = m => existing.push(m); // change to existing data; error unless allowExisting
  const hol = head.hol || [];

  // records: pairs / apt
  for (const nm of ['pairs', 'apt']) {
    const seen = new Set();
    (head[nm] || []).forEach((p, i) => {
      const at = `${nm}[${i}] ${p[0]} ${p[1]}`;
      if (!Array.isArray(p) || p.length < 6 || p.length > 7) return err(`${at}: 원소 6~7개여야 함`);
      if (!p[0] || !p[1]) err(`${at}: 키·회차 비어 있음`);
      if (!isDate(p[2]) || !isDate(p[3])) return err(`${at}: 날짜 형식(YYYY-MM-DD) 아님`);
      if (!(p[3] > p[2])) err(`${at}: 발표일 ${p[3]}이 기준일 ${p[2]}보다 뒤가 아님`);
      const g = bdGap(hol, p[2], p[3]); if (g < 1 || g > 60) err(`${at}: 영업일 간격 ${g} (1~60 밖)`);
      if (![0, 1].includes(p[5])) err(`${at}: 신뢰낮음은 0/1`);
      if (p.length === 7 && ![1, 2].includes(p[6])) err(`${at}: 출처표시는 1/2`);
      const k = p[0] + '|' + p[1]; if (seen.has(k)) err(`${at}: (키,회차) 중복`); seen.add(k);
    });
    if (base) {
      const B = base[nm] || [], Hd = head[nm] || [];
      if (Hd.length < B.length) chg(`${nm}: 개수 감소 ${B.length} → ${Hd.length}`);
      B.forEach((b, i) => {
        const h = Hd[i]; if (!h) return;
        if (h[0] !== b[0] || h[1] !== b[1] || h[2] !== b[2] || h[4] !== b[4]) return chg(`${nm}[${i}] ${b[0]} ${b[1]}: 기존 기록 순서·값 변경`);
        if (same(h, b)) return;
        // A 「미확인」(7th = 1) records may be confirmed or corrected by the 자소설 check (old B §4b).
        if (b[6] === 1 && (h.length === 6 || h[6] === 2)) return;
        chg(`${nm}[${i}] ${b[0]} ${b[1]}: 기존 기록 변경 ${JSON.stringify(b)} → ${JSON.stringify(h)}`);
      });
    }
  }
  for (const nm of ['aptPool']) if (base && (base[nm] || []).some(k => !(head[nm] || []).includes(k))) chg(`${nm}: 기존 회사 삭제`);

  // postings-like maps {key:{hk:date}}
  for (const nm of ['postings', 'aptPostings', 'postStart']) {
    for (const [k, o] of Object.entries(head[nm] || {})) for (const [hk, d] of Object.entries(o)) {
      if (!isDate(d)) { err(`${nm}.${k}.${hk}: 날짜 형식 아님 (${d})`); continue; }
      if (!/^\d{4}H[12]b?$/.test(hk)) err(`${nm}.${k}: 반기 키 형식 아님 (${hk})`);
      else if (nm !== 'postStart' && hkOf(d) !== hk.slice(0, 6)) err(`${nm}.${k}.${hk}: 날짜 ${d}가 반기와 맞지 않음`);
    }
  }
  for (const nm of ['postings', 'aptPostings', 'postStart', 'postTitles']) if (base)
    for (const [k, o] of Object.entries(base[nm] || {})) for (const [hk, v] of Object.entries(o))
      if (!same((head[nm] || {})[k]?.[hk], v)) chg(`${nm}.${k}.${hk}: 기존 값 변경·삭제 (${v} → ${(head[nm] || {})[k]?.[hk]})`);

  for (const u of head.upcoming || []) {
    if (!u.key || !u.hk || !isDate(u.s)) err(`upcoming ${u.key}: key·hk·s(날짜) 필요`);
    if (head.postings?.[u.key]?.[u.hk]) err(`upcoming ${u.key} ${u.hk}: 이미 postings에 등록됨 → 지워야 함`);
  }

  // schedules
  for (const [k, o] of Object.entries(head.aptSched || {})) for (const [hk, L] of Object.entries(o)) (L || []).forEach((x, i) => {
    const at = `aptSched.${k}.${hk}[${i}]`;
    if (!LV.includes(x.lv)) err(`${at}: lv는 ${LV.join('/')} 중 하나`);
    if (x.s && !isDate(x.s) || x.e && !isDate(x.e)) err(`${at}: 날짜 형식 아님`);
    if (x.s && x.e && x.e < x.s) err(`${at}: e가 s보다 앞`);
    if (x.lv === '월만' && !x.m && !x.s) err(`${at}: 월만이면 m 필요`);
    if (x.since && x.since !== '공고' && !isDate(x.since)) err(`${at}: since는 "공고" 또는 날짜`);
    if (x.res && !isDate(x.res)) err(`${at}: res 날짜 형식 아님`);
  });
  for (const [k, o] of Object.entries(head.intSched || {})) for (const [hk, L] of Object.entries(o)) (L || []).forEach((x, i) => {
    if (!((x.s && x.e) || x.m)) err(`intSched.${k}.${hk}[${i}]: (s와 e) 또는 m 필요`);
  });
  for (const [k, o] of Object.entries(head.flow || {})) for (const [hk, f] of Object.entries(o)) {
    if (!TEST.includes(f.test)) err(`flow.${k}.${hk}: test는 ${TEST.join('/')} 중 하나`);
    if (!Array.isArray(f.steps) || !f.steps.length) err(`flow.${k}.${hk}: steps는 비어 있지 않은 배열`);
  }
  if (base) {
    for (const [k, o] of Object.entries(base.aptSched || {})) for (const [hk, L] of Object.entries(o)) {
      const H = head.aptSched?.[k]?.[hk] || [];
      if (H.length < L.length) chg(`aptSched.${k}.${hk}: 항목 수 감소 ${L.length} → ${H.length}`);
      L.forEach((x, i) => { if (x.since && H[i] && H[i].since !== x.since) chg(`aptSched.${k}.${hk}[${i}]: since 변경 ${x.since} → ${H[i].since}`); });
    }
    for (const [k, o] of Object.entries(base.intSched || {})) for (const [hk, L] of Object.entries(o))
      if ((head.intSched?.[k]?.[hk] || []).length < L.length) chg(`intSched.${k}.${hk}: 항목 삭제`);
    for (const [k, o] of Object.entries(base.flow || {})) for (const hk of Object.keys(o))
      if (!head.flow?.[k]?.[hk]) chg(`flow.${k}.${hk}: 삭제`);
  }

  // interview results
  const irSeen = new Set();
  for (const [k, L] of Object.entries(head.intRes || {})) L.forEach((x, i) => {
    const at = `intRes.${k}[${i}]`;
    if (!x.hk || !x.stage || !isDate(x.res) || !isDate(x.base) || ![0, 1].includes(x.conf) || !x.src || !isDate(x.at)) return err(`${at}: hk·stage·res·base·conf·src·at 필요`);
    if (!(x.res > x.base)) err(`${at}: res가 base보다 뒤가 아님`);
    const g = bdGap(hol, x.base, x.res); if (g < 1 || g > 60) err(`${at}: 영업일 간격 ${g} (1~60 밖)`);
    const id = `${k}|${x.hk}|${x.stage}`; if (irSeen.has(id)) err(`${at}: key·hk·stage 중복`); irSeen.add(id);
  });
  if (base) for (const [k, L] of Object.entries(base.intRes || {})) L.forEach((x, i) => {
    const h = head.intRes?.[k]?.[i];
    if (!h) return chg(`intRes.${k}[${i}]: 삭제`);
    if (same(h, x)) return;
    if (same({ ...h, conf: x.conf }, x) && x.conf === 1 && h.conf === 0) return; // 근거가 늘어 신뢰 1 → 0
    chg(`intRes.${k}[${i}]: 기존 항목 변경`);
  });

  // fixed-prediction ledgers
  for (const nm of ['ledger', 'ledgerV1', 'aptLedger']) {
    const L = head[nm]; if (!L) continue;
    if (!/^\d{4}H[12]$/.test(L.season || '')) err(`${nm}.season 형식 아님`);
    const B = base?.[nm];
    const known = B && B.season === L.season ? B.items.length : 0;
    L.items.forEach((it, i) => {
      if (i < known || !it.dl) return;
      if (!(it.twp >= 0 && it.twp <= 1)) err(`${nm}.items[${i}] ${it.key}: twp 0~1 밖`);
      if (!Array.isArray(it.top) || it.top.length !== 3) err(`${nm}.items[${i}] ${it.key}: top 3개 필요`);
    });
    if (!B) continue;
    if (B.season !== L.season) {
      if (!(head.ledgerArchive || []).some(a => a.season === B.season)) chg(`${nm}: 시즌 전환(${B.season} → ${L.season})인데 ledgerArchive에 보관 안 됨`);
      continue;
    }
    if (L.items.length < B.items.length) chg(`${nm}: 항목 수 감소`);
    B.items.forEach((b, i) => {
      const h = L.items[i]; if (!h || same(h, b)) return;
      if (!b.dl && h.key === b.key) return;                        // placeholder filled after the posting was registered
      if (h.redo && h.redo !== b.redo && h.key === b.key) return;  // one-time recompute after an official 인적성 date
      chg(`${nm}.items[${i}] ${b.key}: 기존 고정 예측 변경`);
    });
  }
  if (base?.ledgerV1 && head.ledgerV1 && base.ledger?.season === head.ledger?.season) {
    const v1 = new Set(head.ledgerV1.items.map(i => i.key));
    head.ledger.items.slice(base.ledger.items.length).forEach(i => { if (i.dl && !v1.has(i.key)) err(`ledger에 추가한 ${i.key}가 ledgerV1에 없음`); });
  }
  if (base && (head.ledgerArchive || []).length < (base.ledgerArchive || []).length) chg('ledgerArchive: 항목 삭제');

  // news / pending / companies
  const n = head.news || {};
  if (!isDate(n.week)) err('news.week 날짜 아님');
  for (const [g, L] of Object.entries(n.co || {})) (L || []).forEach((x, i) => { if (!x.n || !x.d || !isDate(x.at)) err(`news.co.${g}[${i}]: n·d·at(날짜) 필요`); });
  (head.pendingPosts || []).forEach((p, i) => { if (!p.key || !p.t || !p.src || !isDate(p.at) || !p.st) err(`pendingPosts[${i}]: key·t·src·at·st 필요`); });
  if (base) (base.pendingPosts || []).forEach((b, i) => {
    const h = head.pendingPosts?.[i];
    if (!h) return chg(`pendingPosts[${i}]: 삭제`);
    // st/dec record a person's decision on the posting (the point of this list); other fields: fill empty s·dl only.
    const fill = k => b[k] === h[k] || (!b[k] && h[k]);
    if (!same({ ...h, s: b.s, dl: b.dl, st: b.st, dec: b.dec }, b) || !fill('s') || !fill('dl')) chg(`pendingPosts[${i}] ${b.key}: 기존 항목 변경(빈 s·dl 채우기, st·dec 결정만 허용)`);
  });
  try { new RegExp(head.trkExcl || ''); } catch { err('trkExcl 정규식 오류'); }
  // companies are append-only and the same key can appear twice (삼성전자 / 삼성 계열사), so match by position.
  const baseCos = base?.companies || [];
  (head.companies || []).forEach((c, ci) => {
    for (const t of c.trk || []) try { new RegExp(t.pat); } catch { err(`companies.${c.key}.trk.${t.id}: pat 정규식 오류`); }
    const b = baseCos[ci];
    if (b && (b.key !== c.key || b.name !== c.name)) { chg(`companies[${ci}]: 순서·이름 변경 (${b.name} → ${c.name})`); return; }
    if (!b) {
      if (base) {
        if (c.cat !== undefined && !CATS.includes(c.cat)) err(`companies.${c.key}: cat이 8개 분야 중 하나가 아님`);
        const words = (c.cat || '').split('·'); if ((c.kw || []).some(w => !words.includes(w))) err(`companies.${c.key}: kw가 cat 단어가 아님`);
        if (c.tags && (!Array.isArray(c.tags) || c.tags.length > 4)) err(`companies.${c.key}: tags는 4개 이하 배열`);
      }
      return;
    }
    for (const f of ['official', 'same']) if (!same(c[f], b[f])) chg(`companies.${c.key}.${f}: 변경`);
    if (!same(c.apt?.w, b.apt?.w)) chg(`companies.${c.key}.apt.w: 변경`);
    const pre = (x, y) => (y || []).every((v, i) => same((x || [])[i], v));
    if (!pre(c.src, b.src)) chg(`companies.${c.key}.src: 기존 주소 변경·삭제(끝에 추가만 허용)`);
    for (const t of b.trk || []) {
      const ht = (c.trk || []).find(x => x.id === t.id);
      if (!ht) { chg(`companies.${c.key}.trk.${t.id}: 삭제`); continue; }
      (t.posts || []).forEach((p, i) => { const q = (ht.posts || [])[i]; if (!q || !same({ ...q, s: p.s, dl: p.dl }, p) || (p.s && q.s !== p.s) || (p.dl && q.dl !== p.dl)) chg(`companies.${c.key}.trk.${t.id}.posts[${i}]: 기존 항목 변경`); });
    }
  });
  if ((head.companies || []).length < baseCos.length) chg(`companies: 항목 삭제 ${baseCos.length} → ${(head.companies || []).length}`);
  if (base) for (const f of FROZEN) if (!same(head[f], base[f])) chg(`${f}: 변경(사람만 고치는 값)`);

  if (!isDate(head.asof)) err('asof 날짜 아님');
  if (head.asofAt && !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(head.asofAt)) err('asofAt 형식(YYYY-MM-DD HH:MM) 아님');

  if (!allowExisting) errors.push(...existing.map(m => '[기존 데이터] ' + m));
  return { errors, existing };
}

// ---------- page smoke test (old jobs' Playwright check) ----------
export async function pageCheck(dir, asof) {
  const http = await import('node:http');
  const { chromium } = await import('playwright');
  const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const srv = await new Promise(r => { const s = http.createServer((q, res) => { const root = path.resolve(dir), f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(0, '127.0.0.1', () => r(s)); });
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const errors = [], browser = await chromium.launch();
  const size = ['index.html', 'app.js', 'model.js', 'style.css', ...FILES.map(f => `data/${f}.json`)].reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0);
  if (size >= 3 << 20) errors.push(`사이트 크기 ${size}B (3MB 이상)`);
  const ready = p => p.waitForFunction(() => typeof window.initPredict === 'function' && document.getElementById('stats')?.children.length > 0, null, { timeout: 30000 });
  const search = async (p, name) => {
    for (const id of ['#q-co', '#q-post', '#q-dl']) await p.fill(id, '');
    await p.fill('#q-co', name); await p.waitForTimeout(200);
    const ac = p.locator('#ac-list li:visible').first(); if (await ac.count()) { await ac.click(); await p.waitForTimeout(200); }
    const pacs = p.locator('#pac-list li:visible'), main = pacs.filter({ hasText: '공채' }).first(), pac = (await main.count()) ? main : pacs.first();
    if (await pac.count()) { await pac.click(); await p.waitForTimeout(200); }
    await p.click('#f button[type=submit]', { timeout: 10000 }); await p.waitForTimeout(400);
  };
  try {
    for (const [w, h] of [[1905, 940], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const pe = []; page.on('pageerror', e => pe.push(e.message));
      await page.goto(url); await ready(page);
      await search(page, '삼성전자');
      if (!(await page.locator('#status').isVisible())) errors.push(`${w}px: '삼성전자' 검색 후 #status 안 보임`);
      if (w === 390 && !(await page.locator('#tblbox .card').first().isVisible())) errors.push('390px: 검색 후 .card 안 보임');
      if (w === 1905) {
        await page.click('#cal-btn');
        await page.click('[data-mode="apt"]'); await search(page, 'SK하이닉스'); await search(page, '기아');
        await page.click('[data-mode="int"]'); await page.waitForTimeout(300);
        const d = await page.locator('#upd-date').textContent(); const [y, m, dd] = asof.split('-');
        if (!d.includes(`${y}.${m}.${dd}`)) errors.push(`#upd-date가 asof(${asof})가 아님: ${d}`);
      }
      pe.forEach(m => errors.push(`${w}px pageerror: ${m}`));
      await page.close();
    }
  } catch (e) { errors.push('화면 조작 실패: ' + e.message.split('\n')[0]); }
  finally { await browser.close(); srv.close(); }
  return errors;
}

// ---------- CLI ----------
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
  const flag = k => process.argv.includes(`--${k}`);
  const headDir = arg('head') || '.';
  const head = load(headDir);
  const base = arg('base') ? load(arg('base'), headDir) : null;
  const { errors, existing } = validate(head, base, { allowExisting: flag('allow-existing') });
  if (flag('page')) errors.push(...(await pageCheck(headDir, head.asof)).map(m => '[화면] ' + m));
  const out = [`## 데이터 검사 ${errors.length ? `실패 ${errors.length}건` : '통과'}`, ...errors.map(m => `- ${m}`)];
  if (existing.length && flag('allow-existing')) out.push('', `### 기존 데이터 변경 ${existing.length}건 (라벨 edits-existing로 허용, 검토 필요)`, ...existing.map(m => `- ${m}`));
  console.log(out.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
  process.exit(errors.length ? 1 : 0);
}
