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
npm test
```

`tests/equivalence.cjs`는 `tests/baseline/v313.html`(원본 한 파일 페이지)과 이 사이트를 같은 데이터·같은 시각으로 열어 데이터(V1), 코드(V2), 모든 예측 결과(V3), 화면 픽셀·DOM(V4)이 같은지 확인합니다. `--new=<URL>`로 배포된 사이트를 검사할 수 있습니다.

배포: `main`에 푸시하면 `.github/workflows/pages.yml`이 사이트 파일만 Pages에 올립니다. 단계 4 전까지 `noindex`입니다.
