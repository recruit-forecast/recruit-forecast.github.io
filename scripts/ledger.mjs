// Fixed predictions ("고정 예측", used for live scoring). Ports prompt A §4c and B §5b·5c:
//   - season switch on the first run of a new half (Jan/Jul): compare report, archive, fresh ledgers
//   - 서류: for every current-half posting (not 인턴) whose deadline is today or later and has no result
//     yet, freeze initPredict (v2) and initPredictV1 (v1); a dl-less placeholder is filled in place
//   - one-time recompute when an official 인적성 date known before the deadline appears (`redo`)
//   - 인적성: for every current-half aptPostings company without a result, freeze MAPT.predict
// Checked 2026-11-30 by rebuilding each stored 2026H2 item from that day's backup: v1 items identical;
// v2 and 인적성 items keep the same top week and top day but differ in probabilities, because the model
// was retuned on 2026-11-23 (devlog 26.3) after those items were frozen.
// Predictions come from the page's own code (scripts/page.mjs), never a re-implementation.
//
//   node scripts/ledger.mjs [--data=.] [--today=YYYY-MM-DD] [--write]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, save, hkOf, todayKST } from './data.mjs';
import { openSite } from './page.mjs';
import { bdGap } from './validate.mjs';

const r3 = x => Math.round(x * 1e3) / 1e3, r4 = x => Math.round(x * 1e4) / 1e4;
const DAY = 864e5, ds = t => new Date(t).toISOString().slice(0, 10);
const monday = d => { const t = Date.parse(d + 'T00:00:00Z'); return ds(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY); };
const byP = (a, b) => b[1] - a[1];
const topWeek = w => Object.entries(w).reduce((m, y) => (y[1] > m[1] ? y : m)); // first max, as the page's computeBT
const half = hk => `${hk.slice(0, 4)} ${hk.endsWith('H1') ? '상' : '하'}반기`;

function docItem(key, dl, p, rank, today) {
  const [tw, twp] = topWeek(p.weeks);
  const it = { key, dl, n: p.n, days: p.days.filter(d => d[1] >= 0.005).map(([d, v]) => [d, r4(v)]), tw, twp: r3(twp), top: rank.slice(0, 3).map(([d, v]) => [d, r3(v)]), added: today };
  if (p.apt) it.apt = p.apt;
  return it;
}
function aptItem(key, stage, dl, p, today) {
  const [tw, twp] = topWeek(p.weeks);
  const inW = d => d >= tw && d < ds(Date.parse(tw + 'T00:00:00Z') + 7 * DAY);
  const sorted = [...p.days].sort(byP), top = [...sorted.filter(d => inW(d[0])), ...sorted.filter(d => !inW(d[0]))];
  return { key, stage, dl, n: p.n, days: p.days.filter(d => d[1] >= 0.005).map(([d, v]) => [d, r4(v)]), tw, twp: r3(twp), top: top.slice(0, 3).map(([d, v]) => [d, r3(v)]), added: today };
}

// Live-scoring summary for the season-end report (prompt A §4c 반기 비교 보고).
export function scoreLedger(items, pairs, hol) {
  const done = items.map(it => [it, pairs.find(p => p[0] === it.key && p[2] === it.dl)]).filter(([it, p]) => p && it.top);
  const n = done.length; if (!n) return { n: 0 };
  let wk = 0, ex = 0; const ae = [];
  for (const [it, p] of done) { if (it.tw === monday(p[3])) wk++; const t = it.top[0][0]; if (t === p[3]) ex++; ae.push(t < p[3] ? bdGap(hol, t, p[3]) : bdGap(hol, p[3], t)); }
  return { n, week: wk, exact: ex, mae: +(ae.reduce((a, b) => a + b, 0) / n).toFixed(2), w1: ae.filter(x => x <= 1).length, w2: ae.filter(x => x <= 2).length };
}

export async function updateLedgers(all, today, codeDir = '.') {
  const hk = hkOf(today), report = [], A = structuredClone(all);
  A.ledgerArchive = A.ledgerArchive || [];

  // --- season switch
  if (A.ledger && A.ledger.season !== hk) {
    const old = A.ledger.season, s2 = scoreLedger(A.ledger.items, A.pairs, A.hol), s1 = A.ledgerV1 ? scoreLedger(A.ledgerV1.items, A.pairs, A.hol) : null;
    const row = (nm, s) => s && s.n ? `| ${nm} | ${s.n} | ${s.week} (${Math.round(100 * s.week / s.n)}%) | ${s.exact} | ${s.mae} | ${Math.round(100 * s.w1 / s.n)}% | ${Math.round(100 * s.w2 / s.n)}% |` : `| ${nm} | 0 | | | | | |`;
    report.push(`### 반기 말 비교 (${old}): 사용할 모델 결정 필요`, '', '| 모델 | 채점 | 유력 주 | 1순위 정확 | 평균 오차(영업일) | ±1 | ±2 |', '| --- | --- | --- | --- | --- | --- | --- |', row('서류 v2', s2), ...(s1 ? [row('서류 v1', s1)] : []), '');
    A.ledgerArchive.push({ season: old, frozen: A.ledger.frozen, n: A.ledger.items.length, note: '자동 보관' });
    if (A.ledgerV1) A.ledgerArchive.push({ season: A.ledgerV1.season, kind: '서류 v1 비교', frozen: A.ledgerV1.frozen, n: A.ledgerV1.items.length, note: '자동 보관' });
    A.ledger = { season: hk, frozen: today, model: '페이지 모델(서류 v2)', items: [] };
    delete A.ledgerV1; // the v1/v2 comparison runs for 2026H2 only
    if (A.news) (A.news.other = A.news.other || []).push(`${half(hk)} 고정 예측 시작`);
    report.push(`- 서류 시즌 전환: ${old} → ${hk} (이전 장부는 ledgerArchive에 요약 보관, ledgerV1 종료)`);
  }
  if (A.aptLedger && A.aptLedger.season !== hk) {
    A.ledgerArchive.push({ season: A.aptLedger.season, kind: '인적성', frozen: A.aptLedger.frozen, n: A.aptLedger.items.length, note: '자동 보관' });
    report.push(`- 인적성 시즌 전환: ${A.aptLedger.season} → ${hk}`);
    A.aptLedger = { season: hk, frozen: today, model: '페이지 모델(인적성)', items: [] };
  }

  // --- what needs computing
  const hasResult = (list, key, dl) => (list || []).some(p => p[0] === key && p[2] === dl);
  const docReq = [];
  for (const [key, o] of Object.entries(A.postings || {})) {
    const dl = o[hk]; if (!dl || key.includes('#인턴') || dl < today || hasResult(A.pairs, key, dl)) continue;
    const cur = A.ledger.items.find(i => i.key === key);
    if (!cur || !cur.dl) docReq.push({ key, dl, why: cur ? 'placeholder' : 'new' });
  }
  for (const it of A.ledger.items) if (it.dl && !it.apt && !hasResult(A.pairs, it.key, it.dl)) docReq.push({ key: it.key, dl: it.dl, why: 'recheck' });
  const aptReq = [];
  for (const [key, o] of Object.entries(A.aptPostings || {})) {
    if (!o[hk] || A.aptLedger.items.some(i => i.key === key)) continue;
    if ((A.apt || []).some(p => p[0] === key && hkOf(p[2]) === hk)) continue;
    // dl is the registered last test day. stage names that test only when an earlier test's result was
    // announced on its own (res set): matches every stored 2026H2 item (SK하이닉스, 현대오토에버, HS효성).
    const dl = o[hk], S = (A.aptSched?.[key]?.[hk] || []).filter(x => x.e && x.lv !== '월만');
    const last = S.find(x => x.e === dl), split = S.length >= 2 && last && S.some(x => x !== last && x.e < dl && x.res);
    aptReq.push({ key, dl, stage: split ? last.type : null });
  }
  if (!docReq.length && !aptReq.length) return { all: A, report, changed: report.length > 0 };

  // --- compute in the page
  const site = await openSite(codeDir, A, today);
  let res;
  try {
    res = await site.page.evaluate(([dq, aq]) => ({
      doc: dq.map(q => { const p = window.initPredict(q.key, q.dl), v = window.initPredictV1(q.key, q.dl); return { p, rank: p.days.length ? window.rankDaysV2(p.days) : [], v }; }),
      apt: aq.map(q => MAPT.predict(q.key, q.dl, q.dl)), // eslint-disable-line no-undef
    }), [docReq, aptReq]);
    if (site.errors.length) throw new Error('pageerror: ' + site.errors.join(' / '));
  } finally { await site.close(); }

  // --- apply
  docReq.forEach((q, i) => {
    const { p, rank, v } = res.doc[i];
    if (!p.days.length) { if (q.why !== 'recheck') report.push(`- 서류 ${q.key} ${q.dl}: 예측 불가(기록 부족), 고정 안 함`); return; }
    const v2 = docItem(q.key, q.dl, p, rank, today), v1 = docItem(q.key, q.dl, v, [...v.days].sort(byP), today);
    if (q.why === 'recheck') {
      if (!p.apt) return;
      const i2 = A.ledger.items.findIndex(x => x.key === q.key), prev = A.ledger.items[i2];
      const note = `${today} 인적성 일정 반영 재계산(이전 tw ${prev.tw.slice(5)}·twp ${prev.twp})`;
      A.ledger.items[i2] = { ...v2, added: prev.added, redo: prev.redo ? `${note} / ${prev.redo}` : note };
      if (prev.added === undefined) delete A.ledger.items[i2].added;
      const j = A.ledgerV1?.items.findIndex(x => x.key === q.key) ?? -1;
      if (j >= 0 && !A.ledgerV1.items[j].apt) { const pv = A.ledgerV1.items[j], n1 = `${today} 인적성 일정 반영 재계산(이전 tw ${pv.tw.slice(5)}·twp ${pv.twp})`; A.ledgerV1.items[j] = { ...v1, added: pv.added, redo: pv.redo ? `${n1} / ${pv.redo}` : n1 }; if (pv.added === undefined) delete A.ledgerV1.items[j].added; }
      report.push(`- 서류 ${q.key}: 마감 전 공식 인적성 일정(${p.apt.type} ${p.apt.e})으로 재계산 · 유력 주 ${prev.tw} → ${v2.tw}`);
      return;
    }
    for (const [L, it] of [[A.ledger, v2], [A.ledgerV1, v1]]) {
      if (!L) continue;
      const k = L.items.findIndex(x => x.key === q.key);
      if (k >= 0 && !L.items[k].dl) L.items[k] = it; else if (k < 0) L.items.push(it);
    }
    report.push(`- 서류 ${q.key} 마감 ${q.dl}: 유력 주 ${v2.tw}(${Math.round(v2.twp * 100)}%) · 1순위 ${v2.top[0][0]}${v1.top[0][0] !== v2.top[0][0] ? ` (v1 ${v1.top[0][0]})` : ''}${q.why === 'placeholder' ? ' · 자리 항목 채움' : ''}`);
  });
  aptReq.forEach((q, i) => {
    const p = res.apt[i];
    if (!p.days.length) return report.push(`- 인적성 ${q.key} ${q.dl}: 예측 불가(기록 부족), 고정 안 함`);
    const it = aptItem(q.key, q.stage, q.dl, p, today); A.aptLedger.items.push(it);
    report.push(`- 인적성 ${q.key}${q.stage ? ` (${q.stage})` : ''} ${q.dl}: 유력 주 ${it.tw}(${Math.round(it.twp * 100)}%) · 1순위 ${it.top[0][0]}`);
  });
  return { all: A, report, changed: report.length > 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
  const dir = arg('data') || '.', today = arg('today') || todayKST();
  const { all, report, changed } = await updateLedgers(load(dir), today, '.');
  console.log(report.length ? `## 고정 예측 (${today})\n\n${report.join('\n')}` : `고정 예측: 변경 없음 (${today})`);
  if (changed && process.argv.includes('--write')) save(dir, all);
}
