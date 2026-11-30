# recruit-forecast.github.io

서류 발표 예측기 사이트 (https://recruit-forecast.github.io). Artifact v313을 파일로 나눈 것입니다.

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 마크업 + 데이터 로더(data/*.json → md·cfg로 다시 조립 → model.js, app.js 실행) |
| `model.js` | 예측 모델 팩토리 `mkM` (Node에서도 `require('./model.js')`로 사용) |
| `app.js` | 화면 코드 |
| `style.css` | 스타일 |
| `data/records.json` | 발표 기록: hol·pairs·pool·apt·aptPool·intRes |
| `data/companies.json` | 회사·계열·전형 순서: companies·flow·watch·trkExcl |
| `data/postings.json` | 공고·일정: postings·aptPostings·aptSched·intSched·postTitles·postStart·upcoming·pendingPosts |
| `data/ledger.json` | 고정 예측: ledger·ledgerV1·aptLedger·ledgerArchive |
| `data/news.json` | news·devlog |
| `data/meta.json` | perf·asof·asofAt·postChkAt |

## 검사

```
npm install
npm test            # 검사 스크립트 자체 시험(망가뜨린 데이터는 잡고, 허용된 변경은 통과)
npm run validate    # origin/main 대비 데이터 검사 + 화면 점검
```

| 검사 | 언제 | 내용 |
|---|---|---|
| `scripts/validate.mjs` | 모든 PR(필수 검사) · 배포 직전 | 형식(날짜, 발표일 > 기준일, 영업일 간격 1~60, 중복, lv·test 값 등), 기존 기록 보존(빈 칸 채우기·추가·「미확인」 확인만 허용), 화면 점검(검색·탭·달력·390px, pageerror 없음) |
| PR 라벨 `edits-existing` | 사람이 기존 기록을 고치는 PR | 기존 기록 변경을 오류 대신 목록으로 보여 줌. 형식 오류는 그대로 막음 |
| `scripts/ledger.mjs` | 매일 작업이 공고 등록 뒤 실행 | 고정 예측(실전 채점용) 추가·시즌 전환·인적성 일정 반영 재계산. 예측은 사이트 코드를 헤드리스 브라우저로 열어 계산(`scripts/page.mjs`). `--write`로 data/ledger.json 저장 |
| `tests/equivalence.cjs` | 단계 1 검증용 | v313 원본과 데이터·코드·예측·화면 비교. 데이터가 바뀐 뒤에는 V1이 실패하는 것이 정상 |

배포: `main`에 푸시하면 `.github/workflows/pages.yml`이 사이트 파일만 Pages에 올립니다. 단계 4 전까지 `noindex`입니다.
