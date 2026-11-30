// Mutation tests for scripts/validate.mjs: every corruption below must be caught, and every change
// the daily jobs are allowed to make must pass.  Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, validate, bdGap } from '../scripts/validate.mjs';

const BASE = load('.');
const clone = () => structuredClone(BASE);
const firstKey = o => Object.keys(o)[0];
const firstSched = h => { const k = firstKey(h.aptSched), hk = firstKey(h.aptSched[k]); return h.aptSched[k][hk]; };
// A valid new record: 15 business days after a date that is itself a business day.
function newPair(key = '테스트회사') {
  const a = '2026-11-02', b = '2026-11-16';
  assert.ok(bdGap(BASE.hol, a, b) >= 1);
  return [key, '26H2', a, b, '신입', 0, 1];
}

const MUST_FAIL = {
  '기존 발표 기록 삭제': h => { h.pairs.splice(3, 1); },
  '기존 발표일 변경': h => { h.pairs[0][3] = '2019-04-04'; },
  '새 기록 날짜 형식 오류': h => { h.pairs.push(['X', '26H2', '2026/11/02', '2026-11-16', '신입', 0]); },
  '발표일이 기준일보다 앞': h => { h.pairs.push(['X', '26H2', '2026-11-16', '2026-11-02', '신입', 0]); },
  '영업일 간격 61 이상': h => { h.pairs.push(['X', '26H2', '2026-01-02', '2026-12-30', '신입', 0]); },
  '(키,회차) 중복': h => { h.pairs.push([...h.pairs[0]]); },
  '인적성 lv 잘못된 값': h => { firstSched(h)[0].lv = '추정'; },
  '전형 순서 test 잘못된 값': h => { const k = firstKey(h.flow); h.flow[k][firstKey(h.flow[k])].test = 'maybe'; },
  '주간 소식 at 없음': h => { h.news.co.posting.push({ n: '테스트', d: '11/30' }); },
  '기존 고정 예측 변경': h => { h.ledger.items[0].tw = '2026-01-05'; },
  '인적성 일정 항목 삭제': h => { firstSched(h).pop(); },
  'since 변경': h => { const s = Object.values(h.aptSched).flatMap(o => Object.values(o).flat()).find(x => x.since); s.since = '2026-11-30'; },
  'trkExcl 변경': h => { h.trkExcl += '|테스트'; },
  'devlog 변경': h => { h.devlog[0].items.push('테스트'); },
  '확인 필요 공고 순서 변경': h => { [h.pendingPosts[0], h.pendingPosts[1]] = [h.pendingPosts[1], h.pendingPosts[0]]; },
  '등록된 마감일 변경': h => { const k = firstKey(h.postings); h.postings[k][firstKey(h.postings[k])] = '2026-12-31'; },
  '새 고정 예측 top 2개': h => { const it = { ...h.ledger.items.find(i => i.top), key: '테스트', top: h.ledger.items.find(i => i.top).top.slice(0, 2) }; h.ledger.items.push(it); h.ledgerV1.items.push({ ...it }); },
  '이미 등록된 예고 공고 남음': h => { const k = firstKey(h.postings); h.upcoming.push({ key: k, hk: firstKey(h.postings[k]), s: '2026-07-01', t: 't' }); },
  '면접 일정에 날짜·월 없음': h => { const k = firstKey(h.intSched); h.intSched[k][firstKey(h.intSched[k])].push({ type: '1차면접', src: 's', chk: '2026-11-30' }); },
  '회사 출처 주소 교체': h => { h.companies[0].src[0] = 'https://example.com'; },
  '새 확인 필요 공고에 src 없음': h => { h.pendingPosts.push({ key: '삼성', t: '테스트 공고', at: '2026-11-30', st: 'new' }); },
  '회사 삭제': h => { h.companies.pop(); },
  '면접 결과 res가 base보다 앞': h => { const k = firstKey(h.intRes); h.intRes[k].push({ ...h.intRes[k][0], hk: '2026H2', stage: '테스트', res: '2026-11-02', base: '2026-11-16' }); },
  '새 회사 cat 오류': h => { h.companies.push({ key: '테스트', name: '테스트', cat: '게임', kw: [], apt: { w: null, t: '자료 없음' } }); },
};

const MUST_PASS = {
  '새 발표 기록 추가(미확인)': h => { h.pairs.push(newPair()); },
  '빈 반기에 공고 등록': h => { h.postings['테스트회사'] = { '2026H2': '2026-12-01' }; h.postTitles['테스트회사'] = { '2026H2': '2027 신입' }; },
  '주간 소식 추가': h => { h.news.co.posting.push({ n: '테스트', d: '12/1', at: '2026-11-30' }); },
  '확인 필요 공고 빈 dl 채우기': h => { const p = h.pendingPosts.find(x => !x.dl); if (p) p.dl = '2026-12-01'; },
  '새 고정 예측 추가(v2·v1 같이)': h => { const it = { ...h.ledger.items.find(i => i.top), key: '테스트', added: '2026-11-30' }; h.ledger.items.push(it); h.ledgerV1.items.push({ ...it }); },
  '회사 출처 주소 끝에 추가': h => { h.companies[0].src.push('https://example.com/new'); },
  '인적성 일정 항목 추가': h => { firstSched(h).push({ type: '테스트', lv: '월만', m: '12월', src: 's', chk: '2026-11-30' }); },
};

for (const [name, mutate] of Object.entries(MUST_FAIL)) test(`잡아야 함: ${name}`, () => {
  const h = clone(); mutate(h);
  const { errors } = validate(h, BASE);
  assert.ok(errors.length > 0, '오류가 나와야 하는데 통과함');
});

for (const [name, mutate] of Object.entries(MUST_PASS)) test(`통과해야 함: ${name}`, () => {
  const h = clone(); mutate(h);
  assert.deepEqual(validate(h, BASE).errors, []);
});

test('통과해야 함: 미확인 기록을 자소설로 확인(7번째 값 제거)', () => {
  const b = clone(); b.pairs.push(newPair());
  const h = structuredClone(b); h.pairs.at(-1).pop();
  assert.deepEqual(validate(h, b).errors, []);
});

test('통과해야 함: 미확인 기록을 자소설 값으로 정정', () => {
  const b = clone(); b.pairs.push(newPair());
  const h = structuredClone(b); const p = h.pairs.at(-1); p[3] = '2026-11-17'; p.pop();
  assert.deepEqual(validate(h, b).errors, []);
});

test('통과해야 함: 면접 결과 신뢰 1 → 0', () => {
  const b = clone(); const k = firstKey(b.intRes); b.intRes[k][0].conf = 1;
  const h = structuredClone(b); h.intRes[k][0].conf = 0;
  assert.deepEqual(validate(h, b).errors, []);
});

test('edits-existing 라벨: 기존 변경을 오류 대신 목록으로', () => {
  const h = clone(); h.pairs[0][3] = '2019-04-04';
  const r = validate(h, BASE, { allowExisting: true });
  assert.deepEqual(r.errors, []);
  assert.equal(r.existing.length, 1);
});

test('라벨이 있어도 형식 오류는 막음', () => {
  const h = clone(); h.pairs.push(['X', '26H2', '2026-11-16', '2026-11-02', '신입', 0]);
  assert.ok(validate(h, BASE, { allowExisting: true }).errors.length > 0);
});
