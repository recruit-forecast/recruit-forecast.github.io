// scripts/ledger.mjs: season switch, new item, placeholder fill, and that the result passes validate.mjs.
// The new-item tests open the site in Chromium (the predictions come from the page itself).
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../scripts/data.mjs';
import { updateLedgers } from '../scripts/ledger.mjs';
import { validate } from '../scripts/validate.mjs';

const BASE = load('.');
const TODAY = '2026-11-30';
// A company with past 서류 records but no fixed prediction this season.
const KEY = Object.keys(BASE.postings).find(k => !k.includes('#') && BASE.pairs.filter(p => p[0] === k).length >= 3 && !BASE.ledger.items.some(i => i.key === k));

test('변경할 것이 없으면 그대로', async () => {
  const { all, report } = await updateLedgers(BASE, TODAY);
  assert.deepEqual(report, []);
  assert.deepEqual(all.ledger, BASE.ledger);
});

test('시즌 전환(2027-01-04): 비교 보고 · 요약 보관 · ledgerV1 종료 · 새 장부', async () => {
  const { all, report } = await updateLedgers(BASE, '2027-01-04');
  assert.equal(all.ledger.season, '2027H1');
  assert.equal(all.ledger.items.length, 0);
  assert.equal(all.ledgerV1, undefined);
  assert.equal(all.aptLedger.season, '2027H1');
  assert.deepEqual(all.ledgerArchive.map(a => [a.season, a.kind || '서류', a.n]), [['2026H2', '서류', BASE.ledger.items.length], ['2026H2', '서류 v1 비교', BASE.ledgerV1.items.length], ['2026H2', '인적성', BASE.aptLedger.items.length]]);
  assert.ok(report[0].startsWith('### 반기 말 비교 (2026H2)'));
  assert.ok(all.news.other.includes('2027 상반기 고정 예측 시작'));
  assert.deepEqual(validate(all, BASE).errors, []);
});

test(`새 공고 고정(${KEY}): v2·v1 둘 다 추가, 검사 통과`, { timeout: 120000 }, async () => {
  const b = structuredClone(BASE);
  b.postings[KEY] = { ...b.postings[KEY], '2026H2': '2026-12-04' };
  delete b.ledger.items; b.ledger.items = BASE.ledger.items.slice(); // untouched except what the script adds
  const { all, report } = await updateLedgers(b, TODAY);
  const v2 = all.ledger.items.at(-1), v1 = all.ledgerV1.items.at(-1);
  assert.equal(v2.key, KEY); assert.equal(v1.key, KEY);
  assert.equal(v2.dl, '2026-12-04'); assert.equal(v2.added, TODAY);
  assert.equal(v2.top.length, 3); assert.ok(v2.twp > 0 && v2.twp <= 1);
  assert.ok(v2.days.every(([, p]) => p >= 0.005));
  assert.ok(report.some(l => l.includes(KEY)));
  assert.deepEqual(validate(all, b).errors, []);
});

test('자리 항목(dl 없음)은 같은 위치에서 채움', { timeout: 120000 }, async () => {
  const b = structuredClone(BASE);
  b.postings[KEY] = { ...b.postings[KEY], '2026H2': '2026-12-04' };
  b.ledger.items.splice(2, 0, { key: KEY, dl: null }); b.ledgerV1.items.splice(2, 0, { key: KEY, dl: null });
  const { all } = await updateLedgers(b, TODAY);
  assert.equal(all.ledger.items[2].key, KEY); assert.equal(all.ledger.items[2].dl, '2026-12-04');
  assert.equal(all.ledger.items.length, b.ledger.items.length);
  assert.deepEqual(validate(all, b).errors, []);
});

test('마감이 지난 공고는 고정하지 않음(사후 예측 방지)', async () => {
  const b = structuredClone(BASE);
  b.postings[KEY] = { ...b.postings[KEY], '2026H2': '2026-11-27' };
  const { all } = await updateLedgers(b, TODAY);
  assert.ok(!all.ledger.items.some(i => i.key === KEY));
});
