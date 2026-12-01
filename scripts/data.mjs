// Read/write data/*.json. The page's loader (index.html) merges these files back into md/cfg.
// Writing keeps the layout the files were created with (one array element / object entry per line),
// so a day's change shows up in git as a few changed lines.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const FILE_KEYS = {
  records: ['hol', 'pairs', 'pool', 'apt', 'aptPool', 'intRes'],
  companies: ['companies', 'flow', 'watch', 'trkExcl'],
  postings: ['postings', 'aptPostings', 'aptSched', 'intSched', 'postTitles', 'postStart', 'upcoming', 'pendingPosts'],
  ledger: ['ledger', 'ledgerV1', 'aptLedger', 'ledgerArchive'],
  news: ['news', 'devlog'],
  meta: ['perf', 'asof', 'asofAt', 'postChkAt', 'resChkAt'],
};
export const FILES = Object.keys(FILE_KEYS);

// A data dir (has data/), a {md,cfg} backup json, or a git ref (read from the repo at `root`).
export function load(src, root = '.') {
  if (fs.existsSync(src) && fs.statSync(src).isFile()) { const j = JSON.parse(fs.readFileSync(src, 'utf8')); return { ...j.md, ...j.cfg }; }
  if (fs.existsSync(path.join(src, 'data'))) return Object.assign({}, ...FILES.map(f => JSON.parse(fs.readFileSync(path.join(src, 'data', f + '.json'), 'utf8'))));
  return Object.assign({}, ...FILES.map(f => JSON.parse(execFileSync('git', ['show', `${src}:data/${f}.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 }))));
}

const fmtVal = v => {
  if (Array.isArray(v)) return v.length ? '[\n' + v.map(x => '    ' + JSON.stringify(x)).join(',\n') + '\n  ]' : '[]';
  if (v && typeof v === 'object') { const e = Object.entries(v); return e.length ? '{\n' + e.map(([k, x]) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(x)).join(',\n') + '\n  }' : '{}'; }
  return JSON.stringify(v);
};
export const format = (all, keys) => '{\n' + keys.filter(k => all[k] !== undefined).map(k => '  ' + JSON.stringify(k) + ': ' + fmtVal(all[k])).join(',\n') + '\n}\n';

// Split `all` back into the data files. Unknown keys are refused so nothing is silently dropped.
export function save(dir, all) {
  const known = new Set(FILES.flatMap(f => FILE_KEYS[f]));
  const extra = Object.keys(all).filter(k => !known.has(k) && all[k] !== undefined);
  if (extra.length) throw new Error('data/*.json 어디에도 속하지 않는 키: ' + extra.join(', '));
  for (const f of FILES) fs.writeFileSync(path.join(dir, 'data', f + '.json'), format(all, FILE_KEYS[f]));
}

export const hkOf = d => d.slice(0, 4) + (+d.slice(5, 7) <= 6 ? 'H1' : 'H2');
export const todayKST = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
