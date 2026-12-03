// 화면 조절값: 주차별 확률 칸은 최대 WMAX주까지, 그 뒤 주들은 「○/○ 이후」 한 칸에 합침(행의 확률 합 100% 유지).
// 회사 칸 첫 줄(단계 칩·D-DAY)이 넘치면 행이 높아지기 전에 주차 칸 WMAX→3 → 단계 칩 짧게 → 순위 칸 3→2→1 순서로 줄이고, 그래도 넘치면 줄바꿈.
const WMAX=5;
// 의견·제보 창(대화상자): 떠 있는 버튼·안내 링크가 이걸로 엽니다(행별 제보는 「알리기」 확성기 창에서 바로 보냄).
function openVox(){const v=document.getElementById('vox');if(v&&!v.open)v.showModal()}
// 옛 주소(Claude Artifact)에서 옮겨 온 브라우저 저장 내역: 이동 안내 페이지의 「내 목록 옮기기」가 #import=…로 넘김.
// 목록·즐겨찾기는 지금 것과 합치고(중복 제거), 보기 설정은 비어 있을 때만 채움. 받은 뒤 주소에서 바로 지움.
const IMPORTED=(()=>{try{const m=location.hash.match(/^#import=([A-Za-z0-9_-]+)$/);if(!m)return 0;history.replaceState(null,'',location.pathname+location.search);
  const b=m[1].replace(/-/g,'+').replace(/_/g,'/');const j=JSON.parse(decodeURIComponent(escape(atob(b+'='.repeat((4-b.length%4)%4)))));if(!j||j.v!==1||typeof j.d!=='object')return 0;
  const L=localStorage,P=k=>{try{return JSON.parse(L.getItem(k)||'null')}catch(e){return null}},U=(a,b)=>{const seen=new Set(),out=[];for(const x of [...(a||[]),...(b||[])]){if(x===null||(typeof x!=='string'&&typeof x!=='object'))continue;const k=JSON.stringify(x);if(!seen.has(k)){seen.add(k);out.push(x)}}return out};let n=0;
  for(const k of ['sf2','sf2apt','sf2int']){const o=j.d[k];if(!o||typeof o!=='object')continue;const c=P(k)||{};const rows=U(o.rows,c.rows),reqs=U(o.reqs,c.reqs);n+=rows.length-(c.rows||[]).length;L.setItem(k,JSON.stringify({...c,rows,reqs}))}
  if(Array.isArray(j.d['sf-fav']))L.setItem('sf-fav',JSON.stringify(U(j.d['sf-fav'],P('sf-fav'))));
  for(const k of ['sf-sort','sf-cal','sf-cosort','sf-mode'])if(typeof j.d[k]==='string'&&L.getItem(k)===null)L.setItem(k,j.d[k]);
  return Math.max(n,0)+1}catch(e){return -1}})();
const USEV1=(()=>{try{if(/[?&#]model=v1\b/.test(location.search+location.hash))return true;return localStorage.getItem('sf-model')==='v1'}catch(e){return false}})();
let M=mkM();const MDOC=M,MAPT=mkM(),MV1=mkM();MDOC.setT(0.7);MDOC.setW(1);MDOC.setV2(!USEV1);MV1.setT(0.7);MV1.setW(1);MAPT.setT(0.55);

(function(){
const MD=JSON.parse(document.getElementById('md').textContent), C=JSON.parse(document.getElementById('cfg').textContent);
{const U=s=>typeof s==='string'?s.replace(/미확인/g,'확인 안 됨').replace(/미등록/g,'확인 안 됨'):s;Object.values(C.flow||{}).forEach(o=>Object.values(o).forEach(f=>{f.steps=(f.steps||[]).map(U);f.desc=U(f.desc)}));(C.companies||[]).forEach(c=>{c.note=U(c.note);c.aptNote=U(c.aptNote);if(c.apt)c.apt.t=U(c.apt.t)});Object.values(C.aptSched||{}).forEach(o=>Object.values(o).forEach(L=>(L||[]).forEach(x=>{x.type=U(x.type);x.m=U(x.m)})));Object.values(C.intSched||{}).forEach(o=>Object.values(o).forEach(L=>(L||[]).forEach(x=>{x.type=U(x.type);x.m=U(x.m)})))}
M.init(MD.hol,MD.pairs,MD.pool);MV1.init(MD.hol,MD.pairs,MD.pool);MAPT.init(MD.hol,MD.apt||[],MD.aptPool||MD.pool);
const SRC={doc:{pairs:MD.pairs,postings:C.postings},apt:{pairs:MD.apt||[],postings:C.aptPostings||{}}};
let MODE='doc';try{const m=localStorage.getItem('sf-mode');if(m==='apt'||m==='int')MODE=m}catch(e){}
const LB=()=>MODE==='int'?{dl:'직전 발표일',dls:'직전 발표',ev:'면접 결과',sk:'sf2int'}:MODE==='apt'?{dl:'인적성 종료일',dls:'인적성 종료일',ev:'인적성 결과',sk:'sf2apt'}:{dl:'서류 마감일',dls:'서류 마감',ev:'서류 결과',sk:'sf2'};
const MINT=mkM();let INTP=null;const SN=s=>String(s||'').replace(/\s*\(.*?\)\s*/g,'').trim();
function intInit(){if(INTP)return;INTP=[];Object.entries(C.intRes||{}).forEach(([k,L])=>L.forEach(x=>INTP.push(['I:'+k+'|'+SN(x.stage),x.hk.slice(2),x.base,x.res,'신입'])));MINT.init(MD.hol,INTP,null);MINT.setT(0.55)}
function applyMode(){if(MODE==='int'){intInit();SRC.int={pairs:INTP,postings:{}}}M=MODE==='int'?MINT:MODE==='apt'?MAPT:MDOC;C.postings=SRC[MODE].postings;MD.pairs=SRC[MODE].pairs}
applyMode();
const WD='일월화수목금토', $=id=>document.getElementById(id), DAY=864e5;
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const iso=t=>new Date(t).toISOString().slice(0,10);
const md=s=>{const x=pd(s);return (x.getUTCMonth()+1)+'/'+x.getUTCDate()};
const mdw=s=>md(s)+'('+WD[pd(s).getUTCDay()]+')';
const wl=s=>{const a=pd(s),b=new Date(a.getTime()+4*DAY);return md(s)+'~'+(a.getUTCMonth()===b.getUTCMonth()?b.getUTCDate():md(iso(b)))};
const pct=p=>Math.round(p*100)+'%';const pct1=pct;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 소리함·「발표 났어요」를 받는 Cloudflare Worker 주소와 Turnstile 사이트 키(공개 값). 비어 있으면 지금처럼 구글폼으로 보냄.
const WORKER='https://recruit-forecast-voice.recruit-forecast.workers.dev',TS_KEY='0x4AAAAAAGZyLu_H4oaz3Gpd';
const FORM='https://docs.google.com/forms/d/e/1FAIpQLSfksfK59R2NT8JvX2zbC5-eCVupulPDuR-66ncca_R-E6g9yQ/formResponse';
// 예측 요청: Worker가 있으면 그 자리에서 보냄(소리함 「예측 요청」), 없으면 구글폼 새 탭
const SENDQ=[];const SENDB=(r,t)=>WORKER?`<button type="button" class="send" data-reqsend="${SENDQ.push(r)-1}">${t}</button><span class="reqst" aria-live="polite"></span>`:`<a class="send" href="${formUrl(r)}" target="_blank" rel="noopener">${t}</a>`;
const formUrl=r=>FORM+'?'+[['1117826909',r.label],['817845353',r.q.post||'(미입력)'],['56246624',LB().ev+' 발표'],['1799121819',r.q.dl||'모름']].map(([k,v])=>'entry.'+k+'='+encodeURIComponent(v)).join('&')+'&submit=Submit';
function todayKST(){return new Date(Date.now()+9*36e5).toISOString().slice(0,10)}
function tomKST(){return new Date(Date.now()+33*36e5).toISOString().slice(0,10)}
const TODAY=todayKST()>C.asof?todayKST():C.asof;
// 발표 여부는 하루가 끝나야 알 수 있으므로, '어제까지 발표 없음'을 조건으로 오늘은 후보로 남긴다
// 오늘 저녁 확인(매일 실행 저녁분)이 실제로 끝났으면 그 시각까지 '발표 없음'으로 보고 오늘도 뺀다.
// 시계가 아니라 확인 시각을 보므로, 실행이 밀리거나 빠진 날 오늘을 잘못 빼지 않는다
const RC=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(C.resChkAt||'')?C.resChkAt:'';
const H20=TODAY===todayKST()&&RC.slice(0,10)===TODAY;
const CD=H20?TODAY:new Date(new Date(TODAY+'T00:00:00Z').getTime()-864e5).toISOString().slice(0,10);
const norm=s=>s.toLowerCase().replace(/[\s\-_·.()]/g,'').replace(/㈜|\(주\)|주식회사/g,'');
const CHO='rRseEfaqQtTdwWczxvg'.split('');
const JUNG=['k','o','i','O','j','p','u','P','h','hk','ho','hl','y','n','nj','np','nl','b','m','ml','l'];
const JONG=['','r','R','rt','s','sw','sg','e','f','fr','fa','fq','ft','fx','fv','fg','a','q','qt','t','T','d','w','c','z','x','v','g'];
const COMPAT={'ㄱ':'r','ㄲ':'R','ㄳ':'rt','ㄴ':'s','ㄵ':'sw','ㄶ':'sg','ㄷ':'e','ㄸ':'E','ㄹ':'f','ㄺ':'fr','ㄻ':'fa','ㄼ':'fq','ㄽ':'ft','ㄾ':'fx','ㄿ':'fv','ㅀ':'fg','ㅁ':'a','ㅂ':'q','ㅃ':'Q','ㅄ':'qt','ㅅ':'t','ㅆ':'T','ㅇ':'d','ㅈ':'w','ㅉ':'W','ㅊ':'c','ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g','ㅏ':'k','ㅐ':'o','ㅑ':'i','ㅒ':'O','ㅓ':'j','ㅔ':'p','ㅕ':'u','ㅖ':'P','ㅗ':'h','ㅘ':'hk','ㅙ':'ho','ㅚ':'hl','ㅛ':'y','ㅜ':'n','ㅝ':'nj','ㅞ':'np','ㅟ':'nl','ㅠ':'b','ㅡ':'m','ㅢ':'ml','ㅣ':'l'};
const SPELL=[['에이치디','hd'],['엘지','lg'],['에스케이','sk'],['에스디아이','sdi'],['에스디에스','sds'],['이앤에이','e&a'],['이엔에이','e&a']];
function keyize(s){
  let t=String(s||'').replace(/\s+/g,'').replace(/㈜|\(주\)|주식회사/g,'');
  for(const [a,b] of SPELL)t=t.split(a).join(b);
  let out='';
  for(const ch of t){const c=ch.codePointAt(0);
    if(c>=0xAC00&&c<=0xD7A3){const i=c-0xAC00;out+=CHO[Math.floor(i/588)]+JUNG[Math.floor((i%588)/28)]+JONG[i%28]}
    else if(COMPAT[ch])out+=COMPAT[ch];
    else if(/[a-z0-9&]/i.test(ch))out+=ch;}
  return out.toLowerCase();
}


const OFFICIAL=[];C.companies.forEach(c=>{c.official.forEach(o=>OFFICIAL.push({k:keyize(o),o,c}));Object.entries(c.same||{}).forEach(([a,o])=>OFFICIAL.push({k:keyize(a),o,c}))});
function findCompany(q){const k=keyize(q);if(!k)return null;const hit=OFFICIAL.find(x=>x.k===k);return hit?{...hit.c,official:hit.o}:null}
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let p=[...Array(n+1).keys()];for(let x=1;x<=m;x++){const c=[x];for(let y=1;y<=n;y++)c[y]=Math.min(p[y]+1,c[y-1]+1,p[y-1]+(a[x-1]===b[y-1]?0:1));p=c}return p[n]}
function suggest(q){const n=norm(q),kq=keyize(q);if(!n||!kq)return [];const best=new Map();
  for(const c of C.companies){const names=[...c.official.map(o=>[o,o]),...c.aliases.map(a=>[a,c.official.find(o=>norm(o).includes(norm(a)))||c.official[0]])];
    for(const [nm,disp] of names){const an=norm(nm),ak=keyize(nm);let sc=0;
      if(an===n||ak===kq)sc=100;
      else if(n.length>=2&&an.includes(n))sc=85+Math.min(10,n.length)-an.length/10;
      else if(kq.length>=3&&ak.includes(kq))sc=80+Math.min(10,kq.length/2)-ak.length/20;
      else if(an.length>=2&&n.includes(an))sc=65+an.length;
      else{const d=lev(ak,kq),L=Math.max(ak.length,kq.length);if(L>=4&&d<=Math.max(1,Math.floor(L*0.3)))sc=55-d*5}
      if(sc>0){const k=disp;if(!best.has(k)||best.get(k)<sc)best.set(k,sc)}}}
  return [...best.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0])}
function trackOf(co,post){if(!co||!post||!co.trk)return null;for(const t of co.trk){if(t.id==='공채'||t.id==='인턴')continue;try{if(new RegExp(t.pat).test(post))return t}catch(e){}}return null}
function parsePosting(s){const t=(s||'').toLowerCase().replace(/\s+/g,' ');const r={year:null,half:null,emp:null,notes:[]};
  let m=t.match(/20(\d{2})/)||t.match(/'(\d{2})/)||t.match(/(\d{2})\s*년/)||t.match(/(?:^|\s)(\d{2})\s*(?:상|하|h[12])/);if(m)r.year=2000+Number(m[1]);
  if(/상반기|상반|h1|1h|봄|전반/.test(t))r.half='H1';else if(/하반기|하반|h2|2h|가을|후반/.test(t))r.half='H2';
  else if(/하계|여름|summer/.test(t)){r.half='H1';r.notes.push('하계 인턴 → 상반기 마감 공고로 판단')}else if(/동계|겨울|winter/.test(t)){r.half='H2';r.notes.push('동계 인턴 → 하반기 마감 공고로 판단')}
  else{const mm=t.match(/(\d{1,2})\s*월/);if(mm){const mo=Number(mm[1]);r.half=mo<=6?'H1':'H2';r.notes.push(mo+'월 공고 → '+(mo<=6?'상':'하')+'반기로 판단')}}
  if(/경력|중고신입|경력직/.test(t))r.emp='경력';else if(/인턴|intern/.test(t))r.emp=/체험|비연계|일경험/.test(t)?'체험형 인턴':'채용연계형 인턴';else if(/신입|대졸|3급|공채|junior|석사|박사|연구직/.test(t))r.emp='신입';
  const now=pd(TODAY);if(!r.half){r.half=now.getUTCMonth()<6?'H1':'H2';r.notes.push('반기 미표기 → 진행 중인 '+(r.half==='H1'?'상':'하')+'반기로 가정')}
  if(!r.year){r.year=now.getUTCFullYear();r.notes.push('연도 미표기 → '+r.year+'년으로 가정')}
  if(!r.emp){r.emp='신입';r.notes.push('고용형태 미표기 → 신입으로 가정')}
  return r}
function aptText(co,base){const a=co&&co.apt;if(!a)return {t:'자료 없음',d:''};if(!a.w||!base)return {t:a.t,d:''};
  const b=pd(base).getTime(),s=iso(b+a.w[0]*7*DAY),e=iso(b+a.w[1]*7*DAY+(a.w[1]===a.w[0]?3:0)*DAY);
  return {t:a.t,d:a.w[0]===0?('≈'+md(base)+'~'+md(e)+'경'):('≈'+md(s)+'~'+md(e)+'경')}}
const LV={'공식':['lv-o','확정'],'지원자':['lv-a','지원자 확인'],'월만':['lv-m','월만 공개']};
function aptStage(key,hk){const S=((C.aptSched||{})[key]||{})[hk];if(!S)return null;const ex=S.filter(x=>x.e&&x.lv!=='월만'&&!/병행/.test(x.type)).sort((a,b)=>a.e<b.e?-1:1);if(ex.length<2)return null;return {pend:ex.find(x=>!x.res)||null,done:ex.filter(x=>x.res),ex}}
// 인적성 응시일(정확한 날 또는 1주 이내 범위)이 알려진 경우: 과거 '서류 발표 → 인적성 마지막 응시일' 영업일 간격으로 화면 예측만 보정(채점용 최초 예측은 그대로)
let GAPS=null;function aptGaps(){if(GAPS)return GAPS;const doc={};SRC.doc.pairs.forEach(([c,r,a,b])=>doc[c+'|'+r]=b);GAPS={};SRC.apt.pairs.forEach(([c,r,ta])=>{const b=doc[c+'|'+r];if(b&&b<ta)(GAPS[c]=GAPS[c]||[]).push({g:bdBtw(b,ta),b})});return GAPS}
function aptTest(key,hk,dl,init){const S=((C.aptSched||{})[key]||{})[hk];if(!S)return null;const FL=flowOf(key,hk);if(FL&&FL.test!=='separate'&&FL.test!=='unknown')return null;return S.filter(x=>x.e&&x.lv!=='월만'&&!/병행/.test(x.type)&&(x.s||x.e)>dl&&(init?(x.since==='공고'||(x.since&&x.since<=dl)):(x.s||x.e)>CD)&&(pd(x.e)-pd(x.s||x.e))/DAY<=6).sort((a,b)=>a.e<b.e?-1:1)[0]||null}
function aptAdj(key,hk,dl,days,init){const T=aptTest(key,hk,dl,init);if(!T)return null;const G=aptGaps(),own=(G[key]||[]).filter(x=>x.b<dl).map(x=>x.g),all=Object.values(G).flat().filter(x=>x.b<dl).map(x=>x.g);if(all.length<5)return null;
  const k=(g,u,sd)=>Math.exp(-0.5*((g-u)/sd)**2),L=g=>{let v=1e-6;own.forEach(u=>v+=0.6/own.length*k(g,u,1));all.forEach(u=>v+=(own.length?0.4:1)/all.length*k(g,u,1.5));return v};
  const st=T.s||T.e;let z=0;const d=days.filter(([x])=>x<st).map(([x,w])=>{const v=w*L(bdBtw(x,T.e));z+=v;return [x,v]});if(z<=0)return null;
  const out=d.map(([x,v])=>[x,v/z]),weeks={};out.forEach(([x,v])=>{const w=wkOf(x);weeks[w]=(weeks[w]||0)+v});
  const og=[...own].sort((a,b)=>a-b);return {days:out,weeks,test:T,own:og,med:og.length?og[Math.floor((og.length-1)/2)]:null}}
// 채점용 최초 예측: 마감일 기준 + 마감 전에 확인된(공고 명시 또는 since ≤ 마감일) 인적성 날짜만 반영. 작업 A·B가 ledger 계산에 사용
function initPredict(key,dl,hk){const p=MDOC.predict(key,dl,dl);if(!p.days.length||key.includes('#'))return p;const y=dl.slice(0,4),h=hk||(y+(+dl.slice(5,7)<=6?'H1':'H2'));const A=aptAdj(key,h,dl,p.days,true);return A?{...p,days:A.days,weeks:A.weeks,apt:{type:A.test.type,e:A.test.e,since:A.test.since}}:p}
window.initPredict=initPredict;
// v1(이전 모델) 그림자 예측: 이번 반기 비교 채점용. 작업 A·B가 cfg.ledgerV1 계산에 사용
function initPredictV1(key,dl,hk){const p=MV1.predict(key,dl,dl);if(!p.days.length||key.includes('#'))return p;const y=dl.slice(0,4),h=hk||(y+(+dl.slice(5,7)<=6?'H1':'H2'));const A=aptAdj(key,h,dl,p.days,true);return A?{...p,days:A.days,weeks:A.weeks,apt:{type:A.test.type,e:A.test.e,since:A.test.since}}:p}
window.initPredictV1=initPredictV1;window.rankDaysV2=d=>{const T=d.map(([x])=>pd(x).getTime()/DAY);return d.map((x,i)=>{let e=0;d.forEach(([,q],j)=>e+=q*Math.abs(T[j]-T[i]));return [x,x[1]-0.05*e]}).sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
function schOf(r){if(!r||!r.co||r.emp!=='신입')return null;return ((C.aptSched||{})[r.co.key]||{})[r.hk]||null}
function rng(x){return x.s&&x.s!==x.e?md(x.s)+'~'+md(x.e):x.s?md(x.e):x.e?'~'+md(x.e):x.m}
const FK={parallel:'서류와 병행',with_interview:'면접과 함께',reference:'참고용 검사',none:'인적성 없음'};
function flowR(r){const T=trkOfK(r);if(T&&T.flow)return T.flow;return r&&r.co&&r.emp==='신입'?flowOf(r.co.key,r.hk):null}
function flowBtn(r,i){const FL=flowR(r);return FL?`<button type="button" class="whyq" data-why="${i}" data-flow="1" aria-label="${esc(r.label)} 전형 순서" title="전형 순서">?</button>`:''}
function withFlow(r,i,html){const b=flowBtn(r,i);return b?`<div class="flw">${b}<div>${html}</div></div>`:html}
function testName(r){if(!r||!r.co||!r.dl)return '';if(r.stage)return r.stage;const S=((C.aptSched||{})[r.co.key]||{})[r.hk]||[];const x=S.find(y=>y.e===r.dl&&!/병행/.test(y.type));return x?x.type:''}
function addX(st){const b=document.createElement('button');b.type='button';b.className='stx';b.setAttribute('aria-label','안내 닫기');b.title='닫기';b.textContent='×';b.onclick=()=>{st.hidden=true};st.appendChild(b)}
function HEAT(){return MODE==='int'?'15,157,138':MODE==='apt'?'124,92,255':'255,138,61'}
function flowOf(key,hk){return ((C.flow||{})[key]||{})[hk]||null}
const NOSEP=t=>t==='parallel'||t==='with_interview'||t==='reference'||t==='none';
// 서류 발표 완료 → 같은 공고의 인적성 예측으로 이어 보기 (인적성 단계가 따로 있는 신입 공채만)
function NX(r,i){if(MODE!=='doc'||r.type!=='done'||!r.co||r.emp!=='신입'||String(r.K||'').includes('#'))return '';const FL=flowOf(r.co.key,r.hk);if(FL&&NOSEP(FL.test))return '';const k=r.co.key;if(!(MAPT.history(k).length||((C.aptSched||{})[k]||{})[r.hk]||((C.aptPostings||{})[k]||{})[r.hk]))return '';return `<button type="button" class="nxt" data-nxt="${i}">인적성 예측 보기 →</button>`}
function NXI(r,i){if(MODE==='int')return '';if(!(r.type==='done'||(MODE==='apt'&&r.type==='na'))||!r.co||r.emp!=='신입'||String(r.K||'').includes('#'))return '';const FL=flowOf(r.co.key,r.hk);if(!FL||!(FL.steps||[]).some(s=>/면접/.test(s)))return '';if(MODE==='doc'&&!NOSEP(FL.test))return '';return `<button type="button" class="nxt nxi" data-nxi="${i}">면접 단계 보기 →</button>`}
// 그 회사·반기의 면접 단계 상태: 끝난 단계, 다음 단계, 기준일(직전 발표일), 과거 기록
// Interview stages = flow steps with 「면접」 in the name (users look for any 면접 here, AI면접 included).
// A step with no pass/fail (flow.np index, or 「합불 없음/미반영」 in its name) never waits for a result: everyone
// goes on. A step whose 면접 is only inside brackets (LG 종합서류평가(… AI면접)) is decided by the 서류·인적성
// result already recorded in the other tabs.
const NPRE=/합불\s*(없음|미반영)/,outer=s=>String(s).replace(/\([^)]*\)/g,'');
// A half's 서류·인적성 rows are labelled 「26H2」, or with a suffix when the half has a second posting
// (「26H2인턴」, 「26H2b」): the plain label wins, otherwise any label of that half counts.
function prevRes(key,hk){const hs=hk.slice(2),c=[];const P=[...SRC.doc.pairs,...SRC.apt.pairs].filter(p=>p[0]===key&&p[3]&&String(p[1]).startsWith(hs));const ex=P.filter(p=>p[1]===hs);(ex.length?ex:P).forEach(p=>c.push(p[3]));(((C.aptSched||{})[key]||{})[hk]||[]).forEach(x=>{if(x.res)c.push(x.res)});return c.length?c.sort().pop():null}
// 「직전 발표」가 어느 발표인지: 인적성 결과 날짜와 같으면 인적성, 아니면 서류.
const prevLab=(key,hk,d)=>{if(!d)return '';const hs=hk.slice(2);return SRC.apt.pairs.some(p=>p[0]===key&&p[3]===d&&String(p[1]).startsWith(hs))||((((C.aptSched||{})[key]||{})[hk]||[]).some(x=>x.res===d))?'인적성 결과':'서류 결과'};
function intState(key,hk){const FL=flowOf(key,hk);const st=(FL&&FL.steps)||[];const ivx=[];st.forEach((s,i)=>{if(/면접/.test(s))ivx.push({s,np:((FL&&FL.np)||[]).includes(i)||NPRE.test(s),side:!/면접/.test(outer(s))})});if(!ivx.some(x=>!x.np&&!x.side))return null;const R=(C.intRes||{})[key]||[];
  const done=[];let pend=null,npPrev=null;for(const x of ivx){if(pend)break;if(x.np){done.push({s:x.s,np:true});npPrev=x.s;continue}if(x.side){const r=prevRes(key,hk);if(r)done.push({s:x.s,res:r});npPrev=null;continue}const d=R.find(y=>y.hk===hk&&SN(y.stage)===SN(x.s));if(d){done.push({s:x.s,res:d.res});npPrev=null}else pend=x.s}
  let base=null,baseLab='';if(pend){const L=[...done].reverse().find(x=>x.res);if(L){base=L.res;baseLab=outer(L.s).trim()+' 결과'}else{base=prevRes(key,hk);baseLab=prevLab(key,hk,base)}}
  const past=pend?R.filter(x=>x.hk!==hk&&SN(x.stage)===SN(pend)).sort((a,b)=>a.hk<b.hk?-1:1):[];return {FL,iv:ivx.map(x=>x.s),done,pend,base,baseLab,past,npPrev:pend?npPrev:null}}
const lastRes=S=>[...S.done].reverse().find(x=>x.res)||null;
function intCard(key,label,hk,hl,S,hi){const st=(S.FL.steps||[]).map(s=>{const d=S.done.find(x=>x.s===s);return `<span class="${d?'dn':s===S.pend?'iv':''}">${esc(s)}${d?d.res?` · ${md(d.res)} 발표`:' · 합불 없음':''}</span>`}).join('<i>→</i>');
  let line='';if(!S.pend)line='면접 결과까지 모두 발표됨';else if(S.past.length>=3&&S.base){intInit();const p=MINT.predict('I:'+key+'|'+SN(S.pend),S.base,CD>S.base?CD:S.base);
    if(p.expired||!p.days.length)line=`<b>${esc(S.pend)}</b> · 과거 기준 발표가 났어야 할 기간이 지났습니다(발표 여부 확인 필요)`;else{const t=[...p.days].sort((a,b)=>b[1]-a[1])[0];const w=Object.entries(p.weeks).reduce((a,b)=>b[1]>a[1]?b:a);line=`<b>${esc(S.pend)}</b> 결과 예상 · 1순위 <b>${mdw(t[0])}</b> (${pct(t[1])}) · 유력 주 <b>${wl(w[0])}</b> (${pct(w[1])}) <small>직전 발표 ${md(S.base)} 기준</small>`}}
  else line=`<b>${esc(S.pend)}</b> · ${S.past.length?'과거 발표: '+S.past.map(x=>`${x.hk.slice(2)} ${md(x.res)}`).join(', ')+` <small>(직전 발표 후 ${S.past.map(x=>bdBtw(x.base,x.res)).join('·')}영업일 · 기록 ${S.past.length}회라 예측 안 함)</small>`:'과거 발표 기록 없음'}`;
  const SC=(((C.intSched||{})[key]||{})[hk]||[]);const sc=SC.length?`<div class="isc">면접 일정: ${SC.map(x=>`${esc(x.type||'면접')} ${esc(rng(x))}`).join(' · ')}</div>`:'';
  return `<div class="intco${hi?' hi':''}"><b>${esc(label)} <small style="font-weight:400;color:var(--muted)">${esc(hl)}</small></b><div class="stp">${st}</div><div class="isc">${line}</div>${sc}</div>`}
function intHTML(r){const y=+TODAY.slice(0,4),hk=y+(+TODAY.slice(5,7)<=6?'H1':'H2'),hl=y+' '+(hk.endsWith('H1')?'상반기':'하반기');let top='',P=[],H=[],none=0;
  if(r&&r.co){const S=intState(r.co.key,r.hk);if(S)top=intCard(r.co.key,r.label,r.hk,r.hl,S,true)}
  const SEEN=new Set();C.companies.forEach(c=>{if(SEEN.has(c.key))return;SEEN.add(c.key);if(r&&r.co&&c.key===r.co.key&&r.hk===hk)return;const S=intState(c.key,hk);if(!S)return;if(!S.pend&&!S.done.length&&!S.past.length){none++;return}if(!S.past.length&&!S.done.length){none++;return}(S.past.length>=3?P:H).push(intCard(c.key,c.official[0]||c.name,hk,hl,S,false))});
  return `<div class="ihd"><h2>면접 결과 발표일 · 참고용</h2><p>면접 단계부터는 지원자 커뮤니티에 결과 이야기가 거의 올라오지 않아 정식으로 지원하지 않습니다. 모아 둔 기록이 있는 회사만 보여 주고, 기록이 3회 이상이면 인적성과 같은 방식으로 예측합니다.</p></div>${top}${P.length?`<h3>예측 (기록 3회 이상)</h3>${P.join('')}`:''}${H.length?`<h3>기록만 있음</h3>${H.join('')}`:''}<p class="inote">그 외 ${none}개사는 면접 발표 기록이 없습니다. 면접 일정은 결과 표의 「면접 일정」 칸에서 볼 수 있고, 면접 결과를 받으셨다면 결과 표 「?」의 「면접 결과를 받으셨나요? 알려 주기」로 알려 주세요.</p><button type="button" class="intbk">← ${MODE==='apt'?'인적성':'서류'} 탭으로 돌아가기</button>`}
function schItem(badge,date,desc,title){return `<div class="sch"${title?` title="${title}"`:''}>${badge||date?`<div class="l1">${badge||''}${date?`<b>${date}</b>`:''}</div>`:''}${desc?`<div class="l2" title="${String(desc).replace(/<[^>]+>/g,'').replace(/"/g,'&quot;')}">${desc}</div>`:''}</div>`}
function fold(parts,pi){if(parts.length<2)return parts.join('');const pr=parts[pi],ex=parts.filter((_,i)=>i!==pi);const btn=`<button type="button" class="more1">더 보기</button>`;const k=pr.indexOf('<div class="l1">');let p2;if(k>=0){const e=pr.indexOf('</div>',k);p2=pr.slice(0,e)+btn+pr.slice(e)}else p2=pr+btn;return p2+ex.map(x=>`<div class="xtra">${x}</div>`).join('')}
function trkOfK(r){if(!r||!r.co)return null;const k=r.TK||r.K;if(!k||!k.includes('#'))return null;return (r.co.trk||[]).find(t=>t.key===k)||null}
function aptCell(r,base){{const T=trkOfK(r);if(T&&T.aptNa){const s=T.aptNa.split(' · ');return schItem('<span class="lv lv-n">'+esc(s[0])+'</span>','',esc(s.slice(1).join(' · ')))}}const FL=r&&r.co&&r.emp==='신입'?flowOf(r.co.key,r.hk):null;const pre=FL&&NOSEP(FL.test)?schItem(`<span class="lv lv-n">${FK[FL.test]}</span>`,'',esc(FL.desc||'')):'';if(pre&&!schOf(r))return pre;const P=aptCell0(r,base);const parts=(pre?[pre]:[]).concat(P.parts);return fold(parts,(pre?1:0)+P.pi)}
function aptCell0(r,base){const S=schOf(r);
  if(!S){const ap=aptText(r.co,base);return {parts:[schItem('<span class="lv lv-e">관행</span>',ap.d||'',esc(ap.t))],pi:0}}
  const parts=S.map(x=>schItem(`<span class="lv ${LV[x.lv][0]}" title="${esc((x.src||'')+(x.chk?' · '+md(x.chk)+' 확인':''))}">${LV[x.lv][1]}</span>`,esc(rng(x)),esc(x.type)+(x.res?` <span class="resd">→ 결과 ${mdw(x.res)} 발표</span>`:'')));let pi=Math.max(0,S.findIndex(x=>!x.res));
  const K=r.co.key,STG=aptStage(K,r.hk);if(STG&&!STG.pend)return {parts,pi:parts.length-1};let h='';const lastD=STG?STG.pend.e:(C.aptPostings[K]||{})[r.hk];const hist=MAPT.history(K).filter(x=>{const a=pd(x.a);return a.getUTCFullYear()+(a.getUTCMonth()<6?'H1':'H2')===r.hk});
  if(hist.length)h+=`<div class="resd">인적성 결과 발표 완료 · ${mdw(hist[hist.length-1].b)}</div>`;
  else if(lastD&&MAPT.history(K).length){const p=MAPT.predict(K,lastD,CD>lastD?CD:lastD);if(!p.expired&&p.days.length){const t=[...p.days].sort((a,b)=>b[1]-a[1])[0];h+=`<div class="resd">${STG?esc(STG.pend.type)+' ':''}결과 1순위 ${mdw(t[0])} (${pct(t[1])}) · 인적성 모드에서 자세히</div>`}}
  if(h)parts.push(h);return {parts,pi}}
function mintLine(r){const S=intOf(r);if(!S)return '';const x=S[0],d=x.s?(x.s===x.e?md(x.s):md(x.s)+'~'+md(x.e)):x.m;const all=S.map(y=>(y.s?(y.s===y.e?md(y.s):md(y.s)+'~'+md(y.e)):y.m)+' '+y.type).join(' · ');return `<div class="mint" title="면접: ${esc(all)}"><span class="mintl">면접</span><b>${esc(d)}</b> ${esc(x.type)}${S.length>1?` 외 ${S.length-1}건`:''}</div>`}
function intOf(r){if(!r||!r.co||r.emp!=='신입')return null;return ((C.intSched||{})[r.co.key]||{})[r.hk]||null}
function intCell(r){const S=intOf(r);if(!S)return '';return fold(S.map(x=>schItem('',esc(x.s?(x.s===x.e?md(x.s):md(x.s)+'~'+md(x.e)):x.m),esc(x.type),esc((x.src||'')+(x.chk?' · '+md(x.chk)+' 확인':'')))),0)}
function aptBars(){const out=[];rows.forEach(r=>{
  if(MODE!=='doc'||r.type==='na')return;const FL=r.co&&r.emp==='신입'?flowOf(r.co.key,r.hk):null;if(FL&&NOSEP(FL.test)&&FL.test!=='parallel')return;
  const S=schOf(r);if(S){S.forEach(x=>{if(!x.e||/병행/.test(x.type)||(FL&&FL.test==='parallel'))return;out.push({s:x.s||x.e,e:x.e,c:x.lv==='공식'?'b-o':'b-a',n:r.label+' '+x.type+(x.lv==='공식'?' (확정)':' (지원자 확인)')})});return}
  const base=r.type==='done'?r.actual:r.top[0][0],a=r.co&&r.co.apt;if(!a||!a.w)return;const b=pd(base).getTime();const s=a.w[0]===0?base:iso(b+a.w[0]*7*DAY),e=iso(b+a.w[1]*7*DAY+(a.w[1]===a.w[0]?3:0)*DAY);out.push({s,e,c:'b-e',n:r.label+' 인적성 (관행 추정)'})});
  out.sort((a,b)=>a.s<b.s?-1:a.s>b.s?1:0);const ends=[];out.forEach(x=>{let k=ends.findIndex(e=>e<x.s);if(k<0){k=ends.length;ends.push(x.e)}else ends[k]=x.e;x.k=k});return out}
function wkOf(s){const t=pd(s).getTime(),wd=(pd(s).getUTCDay()+6)%7;return iso(t-wd*DAY)}
const ULAM=0.05;function rankDays(days){if(!(MODE==='doc'&&MDOC.isV2()))return [...days].sort((a,b)=>b[1]-a[1]);const T=days.map(([d])=>pd(d).getTime()/DAY);const sc=days.map(([d,p],i)=>{let e=0;days.forEach(([,q],j)=>e+=q*Math.abs(T[j]-T[i]));return p-ULAM*e});return days.map((x,i)=>[x,sc[i]]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function topDays(r){return rankDays(r.days).slice(0,3)}
let rows=[],reqs=[];
// Worker 전송: Turnstile(사람 확인)은 처음 보낼 때만 스크립트를 불러옴
let TSP=null;const tsLoad=()=>TSP||(TSP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=()=>ok(window.turnstile);s.onerror=()=>{TSP=null;no(0)};document.head.appendChild(s)}));
const tsToken=async(el,ask)=>{const T=await tsLoad();el.hidden=false;return new Promise((ok,no)=>{el.dataset.wid=T.render(el,{sitekey:TS_KEY,size:'flexible',callback:t=>{if(ask)ask(false);ok(t)},'before-interactive-callback':()=>ask&&ask(true),'error-callback':()=>no(403),'expired-callback':()=>no(403)})})};
const tsDone=el=>{try{if(el.dataset.wid)window.turnstile.remove(el.dataset.wid)}catch(e){}delete el.dataset.wid;el.hidden=true};
const wPost=(p,b)=>fetch(WORKER+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>{if(!r.ok)throw r.status;return r.json()});
const WERR=s=>s===403?'사람 확인에 실패했습니다. 잠시 뒤 다시 시도해 주세요.':s===429?'짧은 시간에 너무 많이 보냈습니다. 한 시간 뒤 다시 시도해 주세요.':'보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
const CID=(()=>{try{let c=localStorage.getItem('sf-cid');if(!c){c=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('sf-cid',c)}return c}catch(e){return ''}})();
// 「알리기」(확성기): 데이터에 있는 회사의 모든 행. 창 안에서 고름
//   · 발표 났어요: 기준일(마감·종료일·직전 발표)이 지났고 아직 발표 기록이 없는 예측 행만. 날짜 → Worker /report
//     (같은 날짜 두 명 이상이면 매일 실행이 기록에 넣음, 면접은 키 「I:회사|단계」로 단계까지 구분)
//   · 일정이 틀렸어요: 글 → Worker /voice(소리함과 같은 곳, 관리자가 읽음)
// 이 브라우저에서 보낸 발표 날짜를 기억함
const REPS=(()=>{try{return JSON.parse(localStorage.getItem('sf-rep')||'{}')}catch(e){return {}}})();
const repId=r=>MODE+'|'+r.K+'|'+r.dl;
const canRes=r=>(r.type==='pred'||r.nopred)&&!!r.K&&!!r.dl&&r.dl<todayKST();
const REPI='<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 8.2v3.6c0 .5.4.9.9.9H6l5.4 3.4c.4.3 1-.1 1-.6V4.5c0-.5-.6-.9-1-.6L6 7.3H3.9c-.5 0-.9.4-.9.9z" fill="currentColor"/><path d="M14.6 7.2a4 4 0 0 1 0 5.6M16.6 5.2a6.8 6.8 0 0 1 0 9.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const REPB=(r,i,ic)=>{if(!(WORKER&&r.co))return '';const d=canRes(r)&&REPS[repId(r)],t=d?'알림 보냄 · '+md(d):canRes(r)?'발표·일정 알리기':'일정 알리기';return ic?`<button type="button" class="repb repi${d?' done':''}" data-repi="${i}" title="${t}" aria-label="${esc(r.label)} ${t}">${REPI}</button>`:`<button type="button" class="repb${d?' done':''}" data-repi="${i}">${d?t:t+' ＋'}</button>`};
let FAV=[];try{FAV=JSON.parse(localStorage.getItem('sf-fav')||'[]')}catch(e){}
const isFav=n=>FAV.includes(n);function saveFav(){try{localStorage.setItem('sf-fav',JSON.stringify(FAV))}catch(e){}}
function togFav(n){FAV=isFav(n)?FAV.filter(x=>x!==n):[...FAV,n];saveFav();render();renderHot()}
let SORT=null;try{SORT=localStorage.getItem('sf-sort')||null}catch(e){}
function setSort(v){SORT=v;try{v?localStorage.setItem('sf-sort',v):localStorage.removeItem('sf-sort')}catch(e){}}
const skey=r=>SORT==='dl'?(r.dl||'9999'):(r.type==='pred'?r.top[0][0]+'1':r.actual?r.actual+'0':'9999');
function applySort(){if(SORT)rows.sort((a,b)=>skey(a)<skey(b)?-1:skey(a)>skey(b)?1:0)}
function dday(r){if(r.type!=='pred')return '';const d=Math.round((pd(r.top[0][0])-pd(TODAY))/DAY);const tw=Object.entries(r.weeks).reduce((x,y)=>y[1]>x[1]?y:x)[0];return {b:d<=0?'D-DAY':'D-'+d,t:`1순위 ${mdw(r.top[0][0])}`}}
function save(){if(MODE==='int')return;try{localStorage.setItem(LB().sk,JSON.stringify({rows:rows.map(x=>x.q),reqs:reqs.map(x=>x.q)}))}catch(e){}}
function intEval(q){const co=findCompany(q.co),p=parsePosting(q.post||''),hk=p.year+p.half,hl=p.year+' '+(p.half==='H1'?'상반기':'하반기');const label=co?co.official:(q.co||'(회사 없음)');
  const base={q,co,label,hl,hk,emp:'신입',notes:[],key:JSON.stringify(['int',label,hk]),warn:[]};const PT=()=>(((C.postTitles||{})[co&&co.key]||{})[hk]?{ptitle:C.postTitles[co.key][hk]}:{pph:'공고 이름 확인 안 됨'});
  const na=(t,x)=>({...base,type:'na',sub:hl+(x?' '+x:''),dl:'',na:t,...(co?PT():{})});
  if(!co)return na('데이터에 없는 회사입니다');const S=intState(co.key,hk);if(!S)return na('이 회사 전형 순서에 면접 단계가 확인되지 않았습니다');
  if(!S.pend){const L=lastRes(S);if(!L)return na('면접 결과 기록이 없습니다');const R0=((C.intRes||{})[co.key]||[]).find(x=>x.hk===hk&&SN(x.stage)===SN(L.s));return {...base,type:'done',stage:L.s,sub:hl+' '+L.s,K:'I:'+co.key+'|'+SN(L.s),...PT(),dl:R0&&R0.base||L.res,actual:L.res,baseLab:(()=>{const P=S.done.slice(0,S.done.indexOf(L)).reverse().find(x=>x.res);return P?outer(P.s).trim()+' 결과':prevLab(co.key,hk,R0&&R0.base)})()}}
  const K='I:'+co.key+'|'+SN(S.pend);base.K=K;base.stage=S.pend;base.baseLab=S.baseLab;const SP=S.pend+(S.npPrev&&!(((C.intSched||{})[co.key]||{})[hk]||[]).length?' · 지금 '+outer(S.npPrev).split('·')[0].trim()+' 진행 중(합불 없음)':'');const pastTxt=S.past.length?' · 과거 발표: '+S.past.map(x=>`${x.hk.slice(2)} ${md(x.res)}(직전 발표 후 ${bdBtw(x.base,x.res)}영업일)`).join(', '):'';
  if(S.past.length<3)return {...na(`${outer(S.pend).trim()} · 과거 기록 ${S.past.length}회라 이 단계는 예측 불가`,SP),stage:S.pend,K,nopred:1,dl:S.base||''};
  if(!S.base)return {...na(`직전 단계 발표일이 확인되지 않아 계산할 수 없음${pastTxt}`,SP),stage:S.pend,K};
  const r0=MINT.predict(K,S.base,CD>S.base?CD:S.base);if(r0.expired||!r0.days.length)return {...na(`과거 기준으로 발표가 났어야 할 기간이 지났습니다. 발표 여부 확인 필요`,SP),stage:S.pend,K,dl:S.base};
  return {...base,type:'pred',sub:hl+' '+SP,...PT(),dl:S.base,weeks:r0.weeks,top:topDays(r0),aj:null}}
function intDefaults(){const y=+TODAY.slice(0,4),hk=y+(+TODAY.slice(5,7)<=6?'H1':'H2'),hl=y+' '+(hk.endsWith('H1')?'상반기':'하반기'),SEEN=new Set(),out=[];
  C.companies.forEach(c=>{if(SEEN.has(c.key))return;SEEN.add(c.key);const S=intState(c.key,hk);if(!S)return;const R=(C.intRes||{})[c.key]||[];if(!S.iv.some(s=>/면접/.test(outer(s))&&R.filter(x=>x.hk!==hk&&SN(x.stage)===SN(s)).length>=3))return;
    const r=intEval({co:c.official[0]||c.name,post:hl+' 신입',dl:''});if(r.co)out.push(r)});return out}
function evaluate(q){if(MODE==='int')return intEval(q);
  const co=findCompany(q.co),p=parsePosting(q.post),hk=p.year+p.half,hl=p.year+' '+(p.half==='H1'?'상반기':'하반기');
  const label=co?co.official:(q.co||'(회사 없음)');
  const base={q,co,label,hl,hk,emp:p.emp,notes:p.notes,key:JSON.stringify([label,hk,p.emp])};
  const req=(why,tl)=>({...base,type:'req',why,title:`${label} · ${hl} ${tl||p.emp}`});
  if(!co){const w=(C.watch||[]).find(x=>[...x.official,...(x.aliases||[])].some(o=>keyize(o)===keyize(q.co)));if(w)return req(`관찰 중인 회사입니다. 과거 발표 기록이 ${w.pairs.length}회뿐이라 아직 예측하지 않습니다. 기록이 3회 모이면 자동으로 예측 대상에 추가됩니다.`)}
  if(!co){const sgs=suggest(q.co).filter(x=>keyize(x)!==keyize(q.co));if(sgs.length)return {...base,type:'fix',sgs}}
  if(!co)return req('데이터에 없는 회사입니다. 사명을 정확히 모르시면 「회사 목록에서 찾기」로 확인해 보시고, 목록에 없으면 요청을 보내 주세요.');
  {const T=trackOf(co,q.post);if(T&&T.mode==='ignore')return req(`이 회사의 「${T.label||T.id}」 공고는 정기 공채와 다른 계열이라 예측 대상이 아닙니다${T.note?' ('+T.note+')':''}. 정기 공채 예측은 공고 이름 없이 회사명만으로 검색해 보세요.`,T.label||T.id);
   if(T&&T.mode==='collect'&&T.proxy){const lab=T.label||T.id;p.emp=lab;base.emp=lab;const hkOf=s=>s.slice(0,4)+(+s.slice(5,7)<7?'H1':'H2');
     const PS=(T.posts||[]).filter(x=>x.dl&&hkOf(x.dl)===hk);const qp=(q.post||'').trim(),qt=/^\d{4} [상하]반기 /.test(qp)?qp.split(' · ').slice(1).join(' · '):qp,nq=norm(qt);const pk=(q.dl&&PS.find(x=>x.dl===q.dl&&(!nq||norm(x.t)===nq)))||(q.dl&&PS.find(x=>x.dl===q.dl))||PS.find(x=>nq&&norm(x.t)===nq)||null;
     const pt=pk?{ptitle:pk.t}:(qt?{ptitle:qt}:{pph:'공고 이름 확인 안 됨'});
     if(MODE==='apt')return {...base,type:'na',sub:hl+' '+lab,...pt,dl:'',na:T.aptNa||'인적성 일정 확인 안 됨 · 월별 수시 공고'};
     const dl=q.dl||(pk&&pk.dl)||(PS.length?PS[PS.length-1].dl:null);
     if(!dl)return {...req(`이 회사의 「${lab}」 공고는 달마다 따로 올라오는 수시 공고입니다. 공고에 적힌 서류 마감일을 아래에 넣으면 이 회사 신입 공채 기록으로 대신 계산해 드립니다(참고용).`,lab),needDl:true};
     base.key=JSON.stringify([label,hk,lab,dl,pk?pk.t:qt]);base.K=co.key;base.TK=T.key;
     const hh=(T.hist||[]).find(x=>x[1]===dl);if(hh)return {...base,type:'done',sub:hl+' '+lab,...pt,dl,actual:hh[2]};
     const r0=M.predict(co.key,dl,CD>dl?CD:dl);if(r0.expired||!r0.days.length)return req(`마감(${mdw(dl)}) 후 과거 기준으로 발표가 났어야 할 기간이 모두 지났습니다. 이미 발표됐는지 확인이 필요합니다.`,lab);
     return {...base,type:'pred',sub:hl+' '+lab,...pt,warn:['달마다 올라오는 수시 공고라 이 공고 계열의 발표 기록이 아직 없어, 이 회사 신입 공채 발표 기록으로 대신 계산했습니다 · 참고용 (수시는 공채보다 빨리 발표될 수 있음)'],dl,weeks:r0.weeks,top:topDays(r0),aj:null}}
   if(T&&T.mode==='collect'){const n=M.history(T.key).length;return req(`이 회사의 「${T.label||T.id}」 공고는 정기 공채와 다른 계열이라 따로 발표 기록을 모으는 중입니다(현재 ${n}회). 3회가 모이면 예측을 시작합니다. 정기 공채 예측은 공고 이름 없이 회사명만으로 검색해 보세요.`,T.label||T.id)}}
  const TP=(()=>{const T=trackOf(co,q.post);return T&&T.mode==='predict'&&T.key?T:null})();if(TP){p.emp=TP.label||TP.id;base.emp=p.emp;base.key=JSON.stringify([label,hk,p.emp])}
  if(p.emp==='경력')return req('경력 채용은 직무별 상시 공고라 발표 기록을 아직 모으지 않았습니다.');
  if(p.emp==='체험형 인턴')return req('체험형(채용 비연계) 인턴은 발표 기록을 모으지 않았습니다. 채용연계형·전환형 인턴과 대졸 신입만 예측합니다.');
  if(p.emp==='채용연계형 인턴'&&co.intern){p.emp='신입';base.emp='신입';p.notes.push('이 회사는 채용연계형 인턴이 사실상 신입 공채라 신입 기록으로 예측')}
  if(MODE==='apt'&&p.emp==='채용연계형 인턴')return req('인적성 발표일 예측은 대졸 신입 공채만 지원합니다.');
  if(TP&&MODE==='apt')return {...base,type:'na',sub:hl+' '+p.emp,...(((C.postTitles||{})[TP.key]||{})[hk]?{ptitle:C.postTitles[TP.key][hk]}:{pph:'공고 이름 확인 안 됨'}),dl:'',na:TP.aptNa||'인적성 결과 발표 따로 없음'};
  {const FL=MODE==='apt'&&p.emp==='신입'?flowOf(co.key,hk):null;if(FL&&NOSEP(FL.test))return {...base,type:'na',sub:hl+' '+p.emp,...(((C.postTitles||{})[co.key]||{})[hk]?{ptitle:C.postTitles[co.key][hk]}:{pph:'공고 이름 확인 안 됨'}),dl:'',na:FL.test==='none'?'인적성 없음 · '+FL.steps.join(' → ')+(FL.desc?' '+FL.desc:''):'인적성 결과 발표 따로 없음 · '+FL.desc}}
  const INTERN=p.emp==='채용연계형 인턴',K=TP?TP.key:INTERN?co.key+'#인턴':co.key,EMP=TP?p.emp:INTERN?'인턴':'신입';base.K=K;
  const SCH0=((C.aptSched||{})[co.key]||{})[hk];const pooled=MODE==='apt'&&!M.history(K).length&&(q.dl||(C.aptPostings[K]||{})[hk])&&((co.apt&&co.apt.w!==null)||SCH0);
  if(MODE==='apt'&&!M.history(K).length&&!pooled){const ptA=((C.postTitles||{})[co.key]||{})[hk]?{ptitle:C.postTitles[co.key][hk]}:{pph:'공고 이름 확인 안 됨'};return co.apt&&co.apt.w===null?{...base,type:'na',sub:hl+' '+p.emp,...ptA,dl:'',na:`인적성 결과 예측 대상 아님 · ${co.apt.t}`}:{...base,type:'na',nopred:1,sub:hl+' '+p.emp,...ptA,dl:'',na:'인적성 결과 기록 0회라 예측 불가 · 인적성 종료일(전체 일정의 마지막 날)을 직접 넣으면 다른 회사 패턴으로 참고 추정'}}
  if(INTERN&&!M.history(K).length)return req('이 회사는 채용연계형 인턴 발표 기록이 없습니다. 신입 공고와 같은 공고로 뽑는 인턴이라면 공고 이름에 「신입」으로 검색해 보세요. 인턴 공고가 따로 있다면 요청을 보내 주세요.');
  const hist=M.history(K).filter(h=>{const a=pd(h.a),hf=a.getUTCMonth()<6?'H1':'H2';return a.getUTCFullYear()+hf===hk&&h.emp===EMP&&!/수시/.test(h.r)});
  const STG=MODE==='apt'&&!INTERN&&!q.dl&&!hist.length?aptStage(co.key,hk):null;
  const dl=q.dl||(STG&&STG.pend?STG.pend.e:(C.postings[K]||{})[hk]);
  let sub=hl+' '+p.emp+(co.groupNote&&co.official!==co.name?' · '+co.groupNote:'');const WN=[];base.warn=WN;const PT=d=>{const reg=(C.postings[K]||{})[hk],t=((C.postTitles||{})[K]||{})[hk];if(q.dl&&q.dl!==reg&&d===q.dl)return {pph:MODE==='apt'?'직접 넣은 인적성 종료일 기준':'직접 넣은 서류 마감일 기준'};if(t&&d&&reg===d)return {ptitle:t};const u=(q.post||'').trim();if(u&&!/^\d{4} [상하]반기 /.test(u))return {ptitle:u};return {pph:'공고 이름 확인 안 됨'}};
  if(STG){const dn=STG.done.map(x=>`${x.type} 결과 ${md(x.res)} 발표 완료`).join(' · ');
    if(!STG.pend){const L=STG.done[STG.done.length-1];WN.push(dn);return {...base,type:'done',stage:L.type,sub,...PT(L.e),dl:L.e,actual:L.res}}
    base.stage=STG.pend.type;WN.push(`인성·적성 분리 시행 → 아직 결과가 안 난 「${STG.pend.type}」의 종료일(${md(STG.pend.e)})을 기준으로 예측`);if(dn)WN.push(dn);if(M.history(K).length)WN.push('과거 기록은 인성·적성 통합 시행 기준이라 이번 회차와 조건이 다름')}
  {const hm=q.dl?hist.find(x=>x.a===q.dl):null;if(hm)return {...base,type:'done',sub,...PT(hm.a),dl:hm.a,actual:hm.b}}
  if(hist.length&&!q.dl){const h=hist[hist.length-1];if(dl&&dl>h.a)WN.push(`같은 반기 이전 공고는 ${md(h.b)} 발표 완료`);else return {...base,type:'done',sub,...PT(h.a),dl:h.a,actual:h.b}}
  if(!dl&&MODE==='doc'){const U=(C.upcoming||[]).find(x=>x.key===K&&x.hk===hk);if(U)return {...req(`이 회사의 ${hl} 공고가 ${mdw(U.s)}에 시작될 예정입니다${U.t?`(「${U.t}」)`:''}. 마감일이 확인되는 대로 등록해 바로 예측합니다. 마감일을 이미 알고 계시면 아래에 직접 넣으면 그 날짜를 기준으로 예측해 드립니다.`),needDl:true,upc:U}}
  if(!dl){const needDl=true;const past=pd(hk.slice(0,4)+(p.half==='H1'?'-07-01':'-12-31'))<pd(TODAY);
    return {...req(past?`${hl} ${p.emp} 공고의 발표 기록이 데이터에 없습니다(공고가 없었거나 수집되지 않음). ${LB().dl}을 입력하면 예측해 볼 수 있습니다.`:MODE==='apt'?(()=>{const T='확정 일정이 없어도 예상되는 인적성 종료일(전체 일정의 마지막 날, 본인 응시일 아님)을 아래에 직접 넣으면 그 날짜를 기준으로 예측해 드립니다.';const dd=(SRC.doc.postings[K]||{})[hk];if(dd){const an=(SRC.doc.pairs||[]).find(x=>x[0]===K&&x[2]===dd);if(!an)return `이 회사의 ${hl} 서류 공고(마감 ${md(dd)})는 확인됐지만, 아직 서류 발표 전이라 인적성 날짜가 정해지지 않았습니다. ${T}`;const S=(((C.aptSched||{})[co.key]||{})[hk]||[]).filter(x=>x.m&&!x.e).map(x=>`${x.type} 「${x.m}」`);return `이 회사의 ${hl} 서류 발표(${md(an[3])})는 났지만, 인적성 날짜가 아직 공개되지 않았습니다${S.length?`(${S.join(', ')}로만 공개)`:''}. ${T}`}return `이 회사의 ${hl} 인적성 종료일이 아직 확인되지 않았습니다(공고 확인 기준일 ${md(C.asof)}). ${T}`})():`이 회사의 ${hl} ${p.emp} 공고가 아직 확인되지 않았습니다(공고 확인 기준일 ${md(C.asof)}). 아직 공고가 없거나 기준일 이후에 올라온 공고일 수 있습니다. 공고에 적힌 서류 마감일을 아래에 직접 넣으면 그 날짜를 기준으로 예측해 드립니다. 공고가 없어도 「이 날짜에 마감이라면」을 미리 볼 수 있습니다.`),needDl}}
  const today=CD>dl?CD:dl;let r=M.predict(K,dl,today);let AJ=null;
  if(MODE==='doc'&&!INTERN&&p.emp==='신입'&&!r.expired&&r.days.length){AJ=aptAdj(co.key,hk,dl,r.days);if(AJ){r={...r,days:AJ.days,weeks:AJ.weeks}}}
  if(r.expired||!r.days.length)return req(`마감(${mdw(dl)}) 후 과거 기준으로 발표가 났어야 할 기간이 모두 지났습니다. 이미 발표됐는지 확인이 필요합니다.`);
  const n=M.history(K).length;
  return {...base,type:'pred',sub,...PT(dl),warn:(n===0?WN.push(`이 회사 ${MODE==='apt'?'인적성 결과':'서류 결과'} 기록이 0회라 다른 회사 패턴으로만 추정 · 신뢰도 매우 낮음`):n<3?WN.push(`과거 기록이 ${n}회뿐이라 신뢰도 낮음`):0,(MODE==='apt'?co.aptNote:co.note)&&WN.push(MODE==='apt'?co.aptNote:co.note),WN),dl,weeks:r.weeks,top:topDays(r),aj:AJ?{type:AJ.test.type,s:AJ.test.s||AJ.test.e,e:AJ.test.e,lv:AJ.test.lv,own:AJ.own,med:AJ.med}:null}}

function acList(q){const n=norm(q),kq=keyize(q);if(!n||!kq)return [];const sc=new Map(),put=(o,v)=>{if(!sc.has(o)||sc.get(o)<v)sc.set(o,v)};
  C.companies.forEach(c=>{const names=[...c.official.map(o=>[o,o]),...(c.aliases||[]).map(a=>[a,c.official.find(o=>norm(o).includes(norm(a)))||c.official[0]]),...Object.entries(c.same||{})];
    names.forEach(([nm,o])=>{const k=keyize(nm),an=norm(nm);if(k.startsWith(kq)||an.startsWith(n))put(o,100-o.length/10);else if(k.includes(kq)||an.includes(n))put(o,80-o.length/10)})});
  let out=[...sc.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);if(out.length<3&&kq.length>=3)suggest(q).forEach(o=>{if(!out.includes(o))out.push(o)});return out.slice(0,8)}
(function(){const inp=$('q-co'),ul=$('ac-list');let items=[],hi=-1;
  const close=()=>{ul.hidden=true;inp.setAttribute('aria-expanded','false');hi=-1};
  const paint=()=>{ul.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('hi',i===hi))};
  const draw=()=>{items=acList(inp.value);hi=-1;const v=inp.value.trim();if(!items.length||!v||items.some(o=>keyize(o)===keyize(v))&&items.length===1){close();return}const L=new Set(rows.map(r=>r.label));
    ul.innerHTML=items.map((o,i)=>`<li role="option" data-i="${i}"${L.has(o)?' class="inr"':''}><span>${esc(o)}</span>${L.has(o)?'<span class="acin">✓ 표에 있음</span>':''}</li>`).join('');ul.hidden=false;inp.setAttribute('aria-expanded','true')};
  const pick=i=>{const o=items[i];if(!o)return;const ch=inp.dataset.picked!==o;inp.dataset.picked=o;inp.value=o;close();if($('f').classList.contains('more')){const P=$('q-post');if(ch&&P.value.trim()){P.value='';delete P.dataset.pick;delete P.dataset.norm;setDl('')}if(!P.value.trim())P.focus();else inp.focus();return}$('f').requestSubmit?$('f').requestSubmit():$('f').dispatchEvent(new Event('submit',{cancelable:true}))};
  inp.addEventListener('input',draw);inp.addEventListener('focus',()=>{if(inp.value.trim())draw()});
  inp.addEventListener('keydown',e=>{if(ul.hidden)return;if(e.key==='ArrowDown'){e.preventDefault();hi=(hi+1)%items.length;paint()}else if(e.key==='ArrowUp'){e.preventDefault();hi=(hi-1+items.length)%items.length;paint()}else if(e.key==='Enter'&&hi>=0){e.preventDefault();pick(hi)}else if(e.key==='Escape'){close()}});
  ul.addEventListener('mousedown',e=>e.preventDefault());ul.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const li=e.target.closest('li');if(li)pick(+li.dataset.i)});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('label[for="q-co"]'))close()});inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)close()},120));$('f').addEventListener('submit',close,true);
})();
(function(){const inp=$('q-post'),ul=$('pac-list');let items=[],hi=-1;
  const YR=String(C.asof||'').slice(0,4)||String(new Date().getFullYear()),TD=String(C.asof||'');
  const md=d=>{const p=d.split('-');return (+p[1])+'/'+(+p[2])};const annOf=(k,dl,pr)=>{const x=(pr||SRC.doc.pairs||[]).find(p=>p[0]===k&&p[2]===dl);return x?x[3]:null};let CO=null;const hn=h=>h.endsWith('H1')?'상반기':'하반기';
  const list=()=>{const co=findCompany($('q-co').value);CO=co;if(!co)return [];const P=SRC.doc.postings||{},TT=C.postTitles||{},out=[];
    for(const hk of [YR+'H2',YR+'H1']){const yh=YR+' '+hn(hk),SS=k=>((C.postStart||{})[k]||{})[hk]||'';
      if(MODE==='apt'){const m=(P[co.key]||{})[hk];if(m){const ae=(SRC.apt.postings[co.key]||{})[hk]||null;out.push({lab:yh+' 신입 공채',dl:ae,tag:'공채',c:'',t:(TT[co.key]||{})[hk],hk,emp:'신입',ann:ae?annOf(co.key,ae,SRC.apt.pairs):null,sub:ae?`인적성 ~${md(ae)} 종료`:(()=>{const FL=flowOf(co.key,hk);return FL&&NOSEP(FL.test)?'인적성 결과 발표 따로 없음':'인적성 날짜 확인 안 됨 · 날짜를 직접 넣으면 예측'})()})}continue}
      for(const U of (C.upcoming||[]))if(U.key.split('#')[0]===co.key&&U.hk===hk&&!(P[U.key]||{})[hk])out.push({lab:yh+(U.key.includes('#인턴')?' 채용연계형 인턴':U.key.includes('#')?' '+U.key.split('#')[1]:' 신입 공채'),dl:null,s:U.s,tag:'예정',c:'u',t:U.t,hk,sub:`${md(U.s)} 시작 예정 · 마감일 확인 안 됨`});
      const m=(P[co.key]||{})[hk];if(m)out.push({lab:yh+' 신입 공채',dl:m,s:SS(co.key),tag:'공채',c:'',t:(TT[co.key]||{})[hk],hk,emp:'신입',ann:annOf(co.key,m)});
      const ik=co.key+'#인턴',iv=(P[ik]||{})[hk];if(iv){const it=(TT[ik]||{})[hk]||'';out.push({lab:yh+' '+(/전환형/.test(it)?'채용전환형':'채용연계형')+' 인턴',dl:iv,s:SS(ik),tag:'인턴',c:'i',t:it,hk,emp:'인턴',ann:annOf(ik,iv)})}
      for(const t of co.trk||[]){if(t.mode!=='predict'||!t.key||t.id==='공채'||t.id==='인턴')continue;const tv=(P[t.key]||{})[hk];if(tv)out.push({lab:yh+' '+(t.label||t.id),dl:tv,s:SS(t.key),tag:t.label||t.id,c:'r',t:(TT[t.key]||{})[hk],hk,emp:t.label||t.id,ann:annOf(t.key,tv)})}
      for(const t of co.trk||[]){if(t.mode!=='collect'||!t.proxy)continue;(t.posts||[]).filter(x=>x.dl&&(x.dl.slice(0,4)+(+x.dl.slice(5,7)<7?'H1':'H2'))===hk).forEach(x=>{const hh=(t.hist||[]).find(y=>y[1]===x.dl);out.push({lab:yh+' '+(t.label||t.id),nlab:yh+' '+(t.label||t.id)+' · '+x.t,dl:x.dl,s:x.s||'',tag:t.label||t.id,c:'c',t:x.t,note:hh?'':'공채 기록으로 대신 계산',ann:hh?hh[2]:null})})}
      for(const t of co.trk||[]){if(t.mode!=='collect'||t.proxy||!t.post||!t.post[hk])continue;{const hh=(t.hist||[]).find(x=>x[1]===t.post[hk]);out.push({lab:yh+' '+(t.label||t.id),dl:t.post[hk],s:SS(t.key),tag:t.label||t.id,c:'c',t:(TT[t.key]||{})[hk],note:hh?'':'발표 기록 수집 중',ann:hh?hh[2]:null})}}}
    return out};
  const close=()=>{ul.hidden=true;inp.setAttribute('aria-expanded','false');hi=-1};
  const paint=()=>{ul.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('hi',i===hi))};
  const draw=()=>{const sk=o=>o.s||(o.dl?new Date(Date.parse(o.dl+'T00:00:00Z')-14*864e5).toISOString().slice(0,10):'');items=list().sort((a,b)=>sk(a)<sk(b)?1:sk(a)>sk(b)?-1:0);items=[...items.filter(o=>!o.ann),...items.filter(o=>o.ann)];hi=-1;const v=inp.value.trim();if(!items.length||items.some(o=>(o.t||o.lab)===v)){close();return}
    ul.innerHTML=items.map((o,i)=>{const inT=o.emp&&CO&&rows.some(r=>r.co&&r.co.key===CO.key&&r.hk===o.hk&&r.emp===o.emp);return `<li role="option" data-i="${i}" class="pi${o.ann?' pann':''}"><span><span class="pt ${o.c}">${esc(o.tag)}</span><b>${esc(o.t||o.lab)}</b>${o.ann?`<span class="pdone">발표 완료 ${md(o.ann)}</span>`:''}${inT?'<span class="acin">✓ 표에 있음</span>':''}</span><small>${o.t&&o.t!==o.lab?esc(o.lab)+' · ':''}${o.sub||(o.s?md(o.s)+' ~ '+md(o.dl):'~'+md(o.dl)+' 마감')}${o.note?' · '+o.note:''}</small></li>`}).join('');ul.hidden=false;inp.setAttribute('aria-expanded','true')};
  const pick=i=>{const o=items[i];if(!o)return;const s=o.t||o.lab;inp.value=s;inp.dataset.pick=s;inp.dataset.norm=o.nlab||o.lab;close();if(o.dl)setDl(o.dl);else{$('q-dl').focus();return}inp.focus()};
  inp.addEventListener('focus',draw);inp.addEventListener('input',()=>{if(!inp.value.trim())draw();else close()});
  inp.addEventListener('keydown',e=>{if(ul.hidden)return;if(e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();hi=(hi+1)%items.length;paint()}else if(e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();hi=(hi-1+items.length)%items.length;paint()}else if(e.key==='Enter'&&hi>=0){e.preventDefault();e.stopPropagation();pick(hi)}else if(e.key==='Escape'){close()}});
  ul.addEventListener('mousedown',e=>e.preventDefault());ul.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const li=e.target.closest('li');if(li)pick(+li.dataset.i)});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('label[for="q-post"]'))close()});inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)close()},120));$('f').addEventListener('submit',close,true);
  $('q-co').addEventListener('change',()=>{if(document.activeElement===inp)draw()});
})();
const MAXR=20;let NOJUMP=false;
{const _render=render;render=function(){const out=_render.apply(this,arguments);syncLists();return out}}
function syncLists(){const L=new Set(rows.map(y=>y.label));document.querySelectorAll('.cochip').forEach(b=>b.classList.toggle('added',L.has(b.dataset.o)));if(typeof renderHot==='function'){try{renderHot()}catch(e){}}}
function add(q,silent){const res=evaluate(q);
  if(res.type==='fix'){if(!silent)showFix(res);return res}
  if(res.type!=='req'&&!rows.some(x=>x.key===res.key)&&rows.length>=MAXR){if(!silent)showLimit(res);return res}
  rows=rows.filter(x=>x.key!==res.key);reqs=reqs.filter(x=>x.key!==res.key);
  if(res.type==='req')reqs.unshift(res);else{rows.unshift(res);applySort()}
  if(!silent){save();render();showStatus(res);if(typeof renderHot==='function')renderHot();if(res.type!=='fix'){$('q-co').value='';$('q-post').value='';setDl('');}}return res}
function showStatus(r){const st=$('status');const chips=`<div class="chips"><span>이렇게 이해했습니다</span><span class="chip">${esc(r.label)}</span><span class="chip">${r.hl}</span><span class="chip">${r.emp}</span>${r.notes.length?`<span>· ${r.notes.map(esc).join(' · ')}</span>`:''}</div>`;
  let cls,ic,title,body,acts='';
  if(r.type==='pred'){cls='st-ok';ic='✓';const w=Object.entries(r.weeks).sort((a,b)=>b[1]-a[1])[0];title=`${r.label} 예측을 결과 표 맨 위에 추가했습니다`;body=`가장 유력한 날은 <b>${mdw(r.top[0][0])}</b> (${pct(r.top[0][1])}), 가장 유력한 주는 <b>${wl(w[0])}</b> (${pct1(w[1])})입니다.`;acts=`<a class="lnk" href="#tbl-h" data-jump="row">결과 보기</a>`}
  else if(r.type==='na'){cls='st-done';ic='i';title=r.nopred?`${r.label} · 기록이 모자라 예측 불가`:`${r.label} · 인적성 결과를 따로 발표하지 않습니다`;body=esc(r.na)+'. 결과 표에 회색으로 추가했습니다.';acts=`<a class="lnk" href="#tbl-h" data-jump="row">결과 보기</a>`}
  else if(r.type==='done'){cls='st-done';ic='i';title=`${r.label} ${r.hl} ${r.emp} 공고는 이미 발표됐습니다`;body=`${LB().ev} 발표일은 <b>${mdw(r.actual)}</b>였습니다. 결과 표에 '발표 완료'로 추가했습니다.`;acts=`<a class="lnk" href="#tbl-h" data-jump="row">결과 보기</a>`}
  else{cls='st-req';ic='!';title=r.needDl?(MODE==='apt'?'인적성 종료일이 아직 확인되지 않았습니다 · 그래도 날짜를 직접 넣으면 그 날짜를 기준으로 예측할 수 있습니다':'이번 공고 마감일이 아직 확인되지 않았습니다 · 그래도 날짜를 직접 넣으면 그 날짜를 기준으로 예측할 수 있습니다'):'예측할 수 없어 아래 요청 목록에 담았습니다';body=r.needDl?`<div class="why">${esc(r.why)}</div><div class="why" style="margin-top:4px;color:var(--muted)">${r.upc?'예정된 공고는 마감일이 확인되면 자동으로 등록되니 요청을 보내지 않으셔도 됩니다.':'요청은 선택 사항입니다. 이 공고를 정식으로 등록해 두길 원하실 때만 보내 주세요'+(WORKER?'.':"(새 탭에 '응답이 기록되었습니다'가 뜨면 접수 완료).")}</div>`:`<div class="why">${esc(String(r.why).split('.')[0])}.</div>`;acts=r.needDl?(`<span class="inl"><input type="date" id="inl-dl" aria-label="${MODE==='apt'?'인적성 종료일':'서류 마감일'}"><button type="button" class="go" id="inl-go" style="padding:7px 14px">${MODE==='apt'?'이 종료일로 예측':'이 마감일로 예측'}</button></span>`+(r.co?'':`<button type="button" class="lnk" data-open-list>회사 목록에서 찾기</button>`)+`${SENDB(r,'이 공고 예측 요청 보내기')}<a class="lnk" href="#req-h" data-jump="req">요청 목록 보기 (${reqs.length})</a>`):((r.co?'':`<button type="button" class="lnk" data-open-list>회사 목록에서 찾기</button>`)+`<a class="lnk" href="#req-h" data-jump="req">요청 보내기·목록 보기 (${reqs.length})</a>`)}
  st.className='status '+cls;st.innerHTML=`<div class="ic" aria-hidden="true">${ic}</div><div class="body"><strong>${title}</strong><div>${body}</div>${chips}<div class="acts">${acts}</div></div>`;addX(st);st.hidden=false;
  st.classList.remove('flash');void st.offsetWidth;st.classList.add('flash');
  if(!NOJUMP&&(r.type==='pred'||r.type==='done')){setTimeout(()=>{const a=st.querySelector('[data-jump="row"]');if(a)a.click()},120)}
  st.querySelectorAll('[data-jump]').forEach(a=>a.onclick=e=>{e.preventDefault();const el=a.dataset.jump==='row'?(document.querySelector('tbody tr')||document.querySelector('.card')):document.querySelector('.req');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}});
  attachDP($('inl-dl'));const ig=$('inl-go');if(ig)ig.onclick=()=>{const v=$('inl-dl').value;if(!v){$('inl-dl').focus();return}setDl(v);add({...r.q,dl:v})};
  st.querySelectorAll('[data-open-list]').forEach(b=>b.onclick=openList);
  if(r.type!=='req'){const tr=document.querySelector('tbody tr');if(tr){tr.classList.add('flash')}}else{const c=document.querySelector('.req');if(c)c.classList.add('flash')}
}
function showLimit(r){const st=$('status');st.className='status st-err';st.innerHTML=`<div class="ic" aria-hidden="true">!</div><div class="body"><strong>결과 표는 최대 ${MAXR}개까지 담을 수 있습니다</strong><div>달력과 표가 복잡해지지 않도록 개수를 제한합니다. 표에서 필요 없는 항목을 ×로 지운 뒤 ${esc(r.label)}을(를) 다시 검색해 주세요.</div><div class="acts"><a class="lnk" href="#tbl-h" data-jump="row">결과 표로 가기</a></div></div>`;addX(st);st.hidden=false;st.classList.remove('flash');void st.offsetWidth;st.classList.add('flash');st.querySelectorAll('[data-jump]').forEach(a=>a.onclick=e=>{e.preventDefault();$('tblbox').scrollIntoView({behavior:'smooth',block:'start'})})}
function showFix(r){const st=$('status');st.className='status st-err';
  st.innerHTML=`<div class="ic" aria-hidden="true">?</div><div class="body"><strong>정확한 회사명(사명)으로 입력해 주세요</strong><div>'${esc(r.q.co)}'과(와) 정확히 일치하는 사명이 없습니다. 혹시 아래 회사를 찾으셨나요? 띄어쓰기와 한/영 전환은 자동으로 맞춰 드립니다.</div><div class="acts">${r.sgs.map((x,i)=>`<button type="button" class="lnk" data-sg="${esc(x)}">${esc(x)}</button>`).join('')}<button type="button" class="lnk" data-open-list style="color:var(--muted)">여기에 없으면 전체 목록에서 찾기</button></div></div>`;
  addX(st);st.hidden=false;st.classList.remove('flash');void st.offsetWidth;st.classList.add('flash');
  st.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{$('q-co').value=b.dataset.sg;add({...r.q,co:b.dataset.sg})});st.querySelectorAll('[data-open-list]').forEach(b=>b.onclick=openList)}
function move(i,d){setSort(null);const j=i+d;if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];save();render()}
window.__rerender=()=>render();
function render(){
  const FORCECARD=!!window.__forceCard;window.__forceCard=false;
  $('sort-dl').setAttribute('aria-pressed',String(SORT==='dl'));$('sort-date').setAttribute('aria-pressed',String(SORT==='date'));
  {const fb=$('favbar');fb.hidden=!FAV.length&&!rows.length;/* 즐겨찾기가 없을 때만 사용법 안내, 있으면 칩만 */fb.innerHTML=FAV.length?'<span>★ 즐겨찾기</span>'+FAV.map(n=>`<span class="fch"><button type="button" data-fa="${esc(n)}" title="${esc(n)} 이번 공고 불러오기">${esc(n)}</button><button type="button" data-fr="${esc(n)}" aria-label="${esc(n)} 즐겨찾기 해제" title="즐겨찾기 해제">×</button></span>`).join(''):'<span>☆ 즐겨찾기</span><span style="font-weight:400;color:var(--muted)">표의 <b style="color:#e0a800">☆</b>를 누르면 여기에 모여 다음 시즌에도 한 번에 불러올 수 있습니다(목록 전체 지우기에도 남음)</span>';
   fb.querySelectorAll('[data-fa]').forEach(b=>b.onclick=()=>{add({co:b.dataset.fa,post:'',dl:''})});fb.querySelectorAll('[data-fr]').forEach(b=>b.onclick=()=>togFav(b.dataset.fr))}
  const box=$('tblbox');$('tools').hidden=rows.length<1;$('sort-dl').hidden=$('sort-date').hidden=rows.length<2;$('tbl-cnt').textContent=rows.length?`${rows.length}/${MAXR}개`:'';$('tbl-cnt').className='cnt'+(rows.length>=MAXR?' full':'');
  if(!rows.length){$('calbox').innerHTML='';box.innerHTML='<div class="empty">아직 검색한 공고가 없습니다. 위에서 회사와 공고를 검색하거나 예시를 눌러 보세요.</div>'}
  else if(MOB()||FORCECARD){
    const t0=pd(TODAY),nowW=iso(t0.getTime()-((t0.getUTCDay()+6)%7)*DAY);
    const cards=rows.map((r,i)=>{let body;
      if(r.type==='na')body=`<div class="cna">${esc(r.na)}${NXI(r,i)}</div>`;
      else if(r.type==='done')body=`<div class="cdone">발표 완료 · ${mdw(r.actual)} <small>(${MODE==='int'?'직전 발표 후':MODE==='apt'?'종료 후':'마감 후'} ${Math.round((pd(r.actual)-pd(r.dl))/DAY)}일)</small>${NX(r,i)}${NXI(r,i)}</div>`;
      else{const ws=Object.entries(r.weeks).filter(([,p])=>p>=0.01).sort((a,b)=>a[0]<b[0]?-1:1);const mx=Math.max(...ws.map(w=>w[1]));
        body=`<div class="cwkw"><button type="button" class="cwa lf" aria-label="이전 주 보기">◀</button><div class="cwk">${ws.map(([w,p])=>{const top=Math.abs(p-mx)<.005,a=Math.min(.95,.12+p*1.6);return `<div class="cw${top?' top':''}${w===nowW?' now':''}" style="${top?'':'background:rgba('+HEAT()+','+a.toFixed(2)+')'}"><small>${wl(w)}${w===nowW?' · 이번 주':''}</small><b>${pct1(p)}</b></div>`}).join('')}</div><button type="button" class="cwa rt" aria-label="다음 주 보기">▶</button></div>
        <div class="cdays"><span>유력한 날</span>${r.top.slice(0,MOB()?2:3).map(([d,p],j)=>`<span class="cd${j?'':' c1'}${d===todayKST()?' tdy':d===tomKST()?' tmr':''}">${d===todayKST()?'오늘 ':d===tomKST()?'내일 ':''}${mdw(d)} <small>${pct(p)}</small></span>`).join('')}</div>`}
      const ap=MODE!=='doc'?'':`<div class="cx capt"><span>인적성</span><div>${withFlow(r,i,aptCell(r,r.type==='done'?r.actual:r.top[0][0]))}</div></div>`;
      const iv=intCell(r);const ivh=iv||(MODE!=='doc'&&flowBtn(r,i))?`<div class="cx cint"><span>면접</span><div>${MODE!=='doc'?withFlow(r,i,iv||'<span style="color:var(--muted)">공고에 일정 없음</span>'):iv}</div></div>`:'';
      return `<article class="card"><div class="chd"><div><b>${esc(r.label)}</b><button type="button" class="whyq" data-why="${i}" aria-label="${esc(r.label)} 예측 이유">?</button>${r.warn&&r.warn.length?`<button type="button" class="warnq${r.warn.some(x=>/매우 낮음/.test(x))?' hi':''}" data-why="${i}" data-warn="1" aria-label="${esc(r.label)} 주의사항"><span>!</span></button>`:''}${r.stage&&MODE!=='apt'?` <span class="stg">${esc(r.stage)} 결과</span>`:''}${(()=>{const x=dday(r);return x?`<span class="ddl" title="${x.t}"><span class="dday" style="margin-left:0">${x.b}</span><span class="ddt"> ${x.t}</span></span>`:''})()}<small>${esc(r.sub)}</small>${r.ptitle?`<small class="ptl" title="${esc(r.ptitle)}">${esc(r.ptitle)}</small>`:r.pph?`<small class="ptl ph">${esc(r.pph)}</small>`:''}</div><div class="cctl"><button type="button" class="star" data-fav="${esc(r.label)}" aria-pressed="${isFav(r.label)}" aria-label="${esc(r.label)} 즐겨찾기" title="즐겨찾기">${isFav(r.label)?'★':'☆'}</button>${REPB(r,i,1)}<button type="button" data-up="${i}" aria-label="위로" ${i===0?'disabled':''}>▲</button><button type="button" data-dn="${i}" aria-label="아래로" ${i===rows.length-1?'disabled':''}>▼</button><button type="button" data-x="${i}" aria-label="${esc(r.label)} 삭제">×</button></div></div><div class="cdl">${LB().dls} <b>${r.dl?mdw(r.dl):'—'}</b>${MODE==='apt'&&testName(r)?` · <span style="color:#5b3fd6;font-weight:700">${esc(testName(r))}</span>`:''}</div>${body}${ap}${ivh}</article>`}).join('');
    box.innerHTML=`<div class="cards">${cards}</div>`;$('calbox').innerHTML=CAL?calHTML():'';
    box.querySelectorAll('.cwkw').forEach(w=>scroller(w,'.cwk'));
    box.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(+b.dataset.up,-1));
    box.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>move(+b.dataset.dn,1));
    box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.x,1);save();render();renderHot()});
  }
  else{
   const W3=Math.min(WMAX,3),FIT=[];for(let w=WMAX;w>=W3;w--)FIT.push([w,0,3]);FIT.push([W3,1,3],[W3,1,2],[W3,1,1]);
   for(let LI=0;LI<FIT.length;LI++){const [WN,SH,RK]=FIT[LI],LVL=RK===1?2:LI?1:0,MRG=RK===1&&MODE==='doc';
    const weeks0=[...new Set(rows.filter(r=>r.type==='pred').flatMap(r=>Object.entries(r.weeks).filter(([,p])=>p>=0.01).map(([w])=>w)))].sort();
    const t=pd(TODAY),nowW=iso(t.getTime()-((t.getUTCDay()+6)%7)*DAY);if(weeks0.length&&!weeks0.includes(nowW)&&nowW<weeks0[weeks0.length-1]){weeks0.push(nowW);weeks0.sort()}const weeks=weeks0.slice(0,WN),LATER=weeks0.length>WN?weeks0[WN]:null;const wc=Math.max(weeks.length+(LATER?1:0),1);
    let h=`<table><thead><tr><th rowspan="2" aria-label="순서"></th><th rowspan="2" style="width:1%">회사</th><th rowspan="2" style="width:1%;white-space:nowrap">${LB().dls}</th><th class="grp" colspan="${wc}">주차별 확률 (월~금)<br><small>그 주 모든 날짜 확률의 합이라, 가장 유력한 날과 다른 주일 수 있습니다</small></th><th class="grp" colspan="${RK}">가장 유력한 날</th>${MODE!=='doc'?'':`<th class="grp2" rowspan="2">${MRG?'인적성·면접 일정':'인적성 일정'}<br><small>확률 예측 아님 · 확정/지원자 확인/관행 구분</small></th>`}${MRG?'':'<th class="grp3" rowspan="2">면접 일정<br><small>공고로 확인된 일정만'+(MODE==='int'?'':' · 결과 발표 예측 미지원')+'</small></th>'}<th rowspan="2" aria-label="삭제"></th></tr><tr>`+
      (weeks.length?weeks.map(w=>`<th class="wkx${w===nowW?' now':''}${LVL?' wkc':''}">${LVL?wl(w).replace('~','<br>~'):wl(w)}${w===nowW?'<br><small>이번 주</small>':''}</th>`).join('')+(LATER?`<th class="wkx wkl${LVL?' wkc':''}">${md(LATER)}<br>이후</th>`:''):'<th>—</th>')+['1순위','2순위','3순위'].slice(0,RK).map(x=>'<th class="rkc">'+x+'</th>').join('')+'</tr></thead><tbody>';
    rows.forEach((r,i)=>{
      h+=`<tr draggable="true" data-i="${i}"><td class="ctl"><div class="mv"><span class="grip" title="끌어서 순서 변경" aria-hidden="true">⋮⋮</span><button type="button" data-up="${i}" aria-label="위로" ${i===0?'disabled':''}>▲</button><button type="button" data-dn="${i}" aria-label="아래로" ${i===rows.length-1?'disabled':''}>▼</button><button type="button" class="star" data-fav="${esc(r.label)}" aria-pressed="${isFav(r.label)}" aria-label="${esc(r.label)} 즐겨찾기" title="즐겨찾기">${isFav(r.label)?'★':'☆'}</button>${REPB(r,i,1)}</div></td><td class="co">${esc(r.label)}<button type="button" class="whyq" data-why="${i}" aria-label="${esc(r.label)} 예측 이유">?</button>${r.warn&&r.warn.length?`<button type="button" class="warnq${r.warn.some(x=>/매우 낮음/.test(x))?' hi':''}" data-why="${i}" data-warn="1" aria-label="${esc(r.label)} 주의사항"><span>!</span></button>`:''}${r.stage&&MODE!=='apt'?` <span class="stg"${SH?` title="${esc(r.stage)} 결과"`:''}>${esc(SH?SN(r.stage):r.stage+' 결과')}</span>`:''}${(()=>{const x=dday(r);return x?`<span class="ddl" title="${x.t}"><span class="dday" style="margin-left:0">${x.b}</span><span class="ddt"> ${x.t}</span></span>`:''})()}<small>${esc(r.sub)}</small>${r.ptitle?`<small class="ptl" title="${esc(r.ptitle)}">${esc(r.ptitle)}</small>`:r.pph?`<small class="ptl ph">${esc(r.pph)}</small>`:''}</td><td class="dlc">${r.dl?mdw(r.dl):'—'}${MODE==='int'&&r.dl&&r.baseLab?`<span class="stn" title="직전 발표: ${esc(r.baseLab)}">${esc(SN(r.baseLab.replace(/ 결과$/,"")))}</span>`:''}${MODE==='apt'&&testName(r)?`<span class="stn">${esc(testName(r))}</span>`:''}</td>`;
      let base;
      if(r.type==='na'){base=null;h+=`<td class="na" colspan="${wc+RK}">${esc(r.na)}${NXI(r,i)}</td>`}
      else if(r.type==='done'){base=r.actual;h+=`<td class="done" colspan="${wc+RK}">발표 완료 · ${mdw(r.actual)} (${MODE==='int'?'직전 발표 후':MODE==='apt'?'종료 후':'마감 후'} ${Math.round((pd(r.actual)-pd(r.dl))/DAY)}일)${NX(r,i)}${NXI(r,i)}</td>`}
      else{base=r.top[0][0];const mx=Math.max(...Object.values(r.weeks));
        weeks.forEach(w=>{const p=r.weeks[w]||0;const nc=w===nowW?' nowc':'';if(p<0.01){h+=`<td class="p${nc}"></td>`;return}
          const top=Math.abs(p-mx)<.005,a=Math.min(.95,.12+p*1.6);
          h+=`<td class="p${top?' top':''}${nc}" style="background:rgba(${HEAT()},${a.toFixed(2)})">${pct1(p)}</td>`});
        if(LATER){const p=Object.entries(r.weeks).filter(([w])=>w>=LATER).reduce((a,[,v])=>a+v,0);if(p<0.01)h+='<td class="p"></td>';else{const a=Math.min(.95,.12+p*1.6);h+=`<td class="p${Math.abs(p-mx)<.005?' top':''}" style="background:rgba(${HEAT()},${a.toFixed(2)})">${pct1(p)}</td>`}}
        if(!weeks.length)h+='<td></td>';
        h+=r.top.slice(0,RK).map(([d,p],j)=>`<td class="d${j?'':' d1'}${d===todayKST()?' tdy':d===tomKST()?' tmr':''}">${mdw(d)}${d===todayKST()?'<span class="tdyb">오늘</span>':d===tomKST()?'<span class="tmrb">내일</span>':''}<br><b>${pct(p)}</b></td>`).join('')+'<td class="d"></td>'.repeat(Math.max(0,RK-r.top.slice(0,RK).length))}
      h+=(MODE!=='doc'?'':`<td class="apt">${withFlow(r,i,aptCell(r,base))}${MRG?mintLine(r):''}</td>`)+(MRG?'':`<td class="intv">${MODE!=='doc'?withFlow(r,i,intCell(r)):intCell(r)}</td>`)+`<td class="ctl"><button type="button" data-x="${i}" aria-label="${esc(r.label)} 삭제" title="삭제">×</button></td></tr>`});
    box.innerHTML='<div class="tblwrap'+(MRG?' mrg':'')+'">'+h+'</tbody></table></div>';{const w=box.querySelector('.tblwrap');/* 회사 칸 첫 줄(이름·단계 칩·D-DAY)이 다 들어가는 너비를 직접 줌: 표 자동 배치는 다른 칸이 줄어도 회사 칸을 넓히지 않음 */const thc=w.querySelector('thead th:nth-child(2)');let need=0;w.querySelectorAll('td.co').forEach(td=>{const L=td.getBoundingClientRect().left;td.querySelectorAll(':scope>.whyq,:scope>.warnq,:scope>.stg,:scope>.ddl').forEach(e=>{need=Math.max(need,e.getBoundingClientRect().right-L+12)})});if(thc&&need>thc.getBoundingClientRect().width)thc.style.minWidth=Math.ceil(need)+'px';let OV=w.scrollWidth>w.clientWidth+1;if(OV&&LI<FIT.length-1)continue;if(OV&&thc&&thc.style.minWidth){thc.style.minWidth='';w.classList.add('cowrap');OV=w.scrollWidth>w.clientWidth+1}if(OV){w.classList.add('scx');const c1=w.querySelector('thead th');if(c1)w.style.setProperty('--c1',c1.offsetWidth+'px');const hn=document.createElement('p');hn.className='scxhint';hn.textContent='표가 화면보다 넓어 좌우로 밀어서 볼 수 있습니다 (마우스로 끌기 · Shift+휠 · 아래 스크롤바)';box.insertBefore(hn,w)}}break}$('calbox').innerHTML=CAL?calHTML():'';placeNow();
    box.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(+b.dataset.up,-1));
    box.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>move(+b.dataset.dn,1));
    box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{rows.splice(+b.dataset.x,1);save();render();renderHot()});
    let from=null;
    box.querySelectorAll('tbody tr').forEach(tr=>{
      tr.addEventListener('dragstart',e=>{from=+tr.dataset.i;tr.classList.add('dragging');try{e.dataTransfer.setData('text/plain',String(from));e.dataTransfer.effectAllowed='move'}catch(_){}});
      tr.addEventListener('dragend',()=>{tr.classList.remove('dragging');box.querySelectorAll('tr.over').forEach(x=>x.classList.remove('over'))});
      tr.addEventListener('dragover',e=>{e.preventDefault();box.querySelectorAll('tr.over').forEach(x=>x.classList.remove('over'));tr.classList.add('over')});
      tr.addEventListener('drop',e=>{e.preventDefault();const to=+tr.dataset.i;if(from===null||from===to)return;setSort(null);const [it]=rows.splice(from,1);rows.splice(to,0,it);from=null;save();render()});
    });
  }
  box.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>togFav(b.dataset.fav));
  $('reqsec').hidden=!reqs.length;$('reqcount').textContent=reqs.length+'건';
  $('reqs').innerHTML=reqs.map((r,i)=>`<div class="req"><h3>${esc(r.title)}</h3><div class="why">${esc(r.why)}</div><div class="row">${SENDB(r,'요청 보내기')}<button class="rm" data-i="${i}">목록에서 지우기</button></div></div>`).join('');
  $('reqs').querySelectorAll('.rm').forEach(b=>b.onclick=()=>{reqs.splice(+b.dataset.i,1);save();render()});
}

const MQ=window.matchMedia?window.matchMedia('(max-width:700px)'):null;function MOB(){return !!(MQ&&MQ.matches)}
try{MQ&&MQ.addEventListener('change',()=>render())}catch(e){}

const HOLSET=new Set(MD.hol);const isBd=t=>{const d=new Date(t),w=d.getUTCDay();return w!==0&&w!==6&&!HOLSET.has(iso(t))};
function bdAdd(s,n){let t=pd(s).getTime(),k=0;while(k<n){t+=DAY;if(isBd(t))k++}return iso(t)}
function bdBtw(a,b){let t=pd(a).getTime(),e=pd(b).getTime(),k=0;while(t<e){t+=DAY;if(isBd(t))k++}return k}
function whyHTML(r){if(!r||!r.co)return '';const FL=r.emp==='신입'?flowOf(r.co.key,r.hk):null;const fl=FL?`전형 순서: ${esc(FL.steps.join(' → '))}${FL.test==='unknown'?' (확실하지 않음)':''}`:'';
  if(r.type==='na')return r.nopred?[esc(r.na),'같은 단계 발표 기록이 3회 모이면 이 자리에 자동으로 예측이 뜹니다.']:[esc(r.na),'전형 순서는 「인적성 결과 발표 따로 없음」 행 오른쪽 면접 칸의 「?」에서 볼 수 있습니다.'];const L=whyHTML0(r)||[];return L}
function wdTxt(K,dl){try{const {G,O}=MDOC.wdOf(K,dl),gz=G.reduce((x,y)=>x+y,0),oz=O.reduce((x,y)=>x+y,0);if(gz<20)return '';const f=G.map((g,i)=>(O[i]+24*(g+1)/(gz+5))/(oz+24));const i=f.indexOf(Math.max(...f));const b=String(K).split('#')[0],c=C.companies.find(x=>x.key===b),g=grpOf(b,c?c.name:b,c);
  return ` 같은 주 안에서는 ${oz>=5?`${g?esc(g):'이 회사'} 발표 기록(${oz}건)과 전체 경향을 합쳐`:'전체 발표 기록에서'} 가장 많았던 <b>${'월화수목금'[i]}요일</b>(약 ${Math.round(100*f[i])}%) 쪽에 확률을 더 줬습니다.`}catch(e){return ''}}
function whyHTML0(r){if(!r||!r.co)return '';const K=r.K||(r.emp==='채용연계형 인턴'?r.co.key+'#인턴':r.co.key);const ev=MODE==='int'?'면접 결과':MODE==='apt'?'인적성 결과':'서류 결과';const base=MODE==='int'?'직전 발표':MODE==='apt'?'인적성 종료일':'마감';
  const H=M.history(K).filter(h=>h.b<r.dl||r.type==='done').filter(h=>!(r.type==='done'&&h.b===r.actual));const n=H.length;const L=[];
  const med=a=>{const x=[...a].sort((p,q)=>p-q),m=x.length;return m%2?x[(m-1)/2]:Math.round((x[m/2-1]+x[m/2])/2)};
  const bds=H.map(h=>h.bd),cal=H.map(h=>Math.round((pd(h.b)-pd(h.a))/DAY));
  if(n){const rg=Math.min(...bds)===Math.max(...bds)?`${bds[0]}일`:`${Math.min(...bds)}~${Math.max(...bds)}일`;const rec=H.slice(-3).reverse().map(h=>h.bd+'일').join(' · ');
    L.push(`<b>근거</b> · ${esc(r.label)} 과거 ${n}회: ${base} 후 <b>영업일 ${rg}</b> 뒤 발표(보통 ${med(bds)}영업일). 최근 ${Math.min(3,n)}회는 ${rec}.`)}
  else L.push(`<b>근거</b> · 이 회사의 ${ev} 기록이 없어 <b>다른 회사들의 간격</b>으로만 계산했습니다(신뢰도 매우 낮음).`);
  if(r.type==='done'){const g=bdBtw(r.dl,r.actual);L.push(`이번에는 ${base} ${mdw(r.dl)} 후 <b>영업일 ${g}일</b>(${mdw(r.actual)}) 만에 발표됐습니다${n?` (과거 보통 ${med(bds)}일)`:''}.`);return L}
  let cur=M.predict(K,r.dl,CD>r.dl?CD:r.dl).days;if(r.aj){const A=aptAdj(r.co.key,r.hk,r.dl,cur);if(A)cur=A.days}
  // 「이번 예상 간격」은 「아직 발표 없음」을 빼기 전 분포로 설명하고, 지난 날짜를 뺀 재계산은 「날짜로 옮기면」에 따로 적음
  // (빼고 난 분포로 간격을 말하면 평소 9일인 회사가 16일처럼 보임, 12/3 지적).
  let uds=cur,gone=0;if(CD>r.dl){uds=M.predict(K,r.dl,null).days;if(r.aj){const A=aptAdj(r.co.key,r.hk,r.dl,uds);if(A)uds=A.days}gone=uds.filter(([d])=>d<=CD).reduce((a,[,p])=>a+p,0);if(gone<0.03){uds=cur;gone=0}}
  const utop=gone?uds.reduce((a,b)=>b[1]>a[1]?b:a)[0]:r.top[0][0];const lg=uds.map(([d,p])=>[bdBtw(r.dl,d),p,d]);
  const q=f=>{let c=0;for(const x of lg){c+=x[1];if(c>=f)return x}return lg[lg.length-1]};const lt=bdBtw(r.dl,utop);const [lm,,dm]=q(0.5);let [la,,da]=q(0.25),[lb,,db]=q(0.75);if(lt<la){la=lt;da=utop}if(lt>lb){lb=lt;db=utop}
  const goneTxt=gone?` 하지만 ${H20?'오늘':'어제'} ${mdw(CD)}${H20?' '+RC.slice(11,16):''}까지 발표가 없어, 이미 지난 날짜(전체 가능성의 ${pct(gone)})를 빼고 남은 가능성만 다시 나눴습니다. 그래서 <b>${mdw(r.top[0][0])}</b>이 1순위입니다.`:'';
  const V2W=MODE==='doc'&&MDOC.isV2();let muT='';if(V2W&&n){try{muT=MDOC.partsV2(K,r.dl).mu.toFixed(1)}catch(e){}}
  L.push(V2W?`<b>이번 예상 간격</b> · ${n&&muT?`최근 회차일수록 크게 반영해 따라간 이 회사의 「지금 수준」은 <b>영업일 ${muT}일</b>입니다. 여기에 같은 방식의 예측이 과거에 빗나간 정도와 이 회사 고유의 간격 모양을 섞으면`:'다른 회사들의 간격을 모으면'} <b>영업일 ${lt}일 뒤가 1순위</b>이고, 대부분 ${la}~${lb}일 사이입니다.`:`<b>이번 예상 간격</b> · ${n?'최근 회차일수록 크게 반영하고 다른 회사 패턴을 조금 섞으면':'다른 회사들의 간격을 모으면'} <b>영업일 ${lt}일 뒤가 가장 가능성이 높고</b>, 대부분 ${la}~${lb}일 사이입니다.`);
  L.push(`<b>날짜로 옮기면</b> · ${base} ${mdw(r.dl)} + ${lt}영업일 → <b>${mdw(utop)}</b>${la!==lb?` (${la}~${lb}일이면 ${md(da)}~${md(db)})`:''}.${MODE==='doc'?wdTxt(K,r.dl):''}${goneTxt}`);
  {const tw=Object.entries(r.weeks).reduce((x,y)=>y[1]>x[1]?y:x);L.push(`<b>결론</b> · 가장 유력한 날은 <b>${mdw(r.top[0][0])} (${pct(r.top[0][1])})</b>, 가장 유력한 주는 <b>${wl(tw[0])} (${pct1(tw[1])})</b>입니다.`+(wkOf(r.top[0][0])!==tw[0]?' 주 확률은 그 주 날짜들의 합이라, 하루로는 가장 높은 날이 다른 주에 있을 수 있습니다.':'')+(()=>{if(!(MODE==='doc'&&MDOC.isV2())||!cur.length)return '';const mx=cur.reduce((a,b)=>b[1]>a[1]?b:a);return mx[0]!==r.top[0][0]?` 확률이 비슷한 날 중 분포 가운데에 가까운 날을 1순위로 골랐습니다(가장 높은 날: ${mdw(mx[0])} ${pct(mx[1])}).`:''})())}
  if(r.aj){const J=r.aj;L.push(`<b>인적성 일정 반영</b> · 이번 「${esc(J.type)}」 응시일이 ${J.s===J.e?mdw(J.e):md(J.s)+'~'+md(J.e)}로 ${J.lv==='공식'?'공식 안내되어':'지원자 확인으로 알려져'} 있습니다. 서류 발표는 인적성보다 앞서야 하고, 과거 서류 발표 → 인적성 간격(${J.own.length?`이 회사 ${J.own.join('·')}영업일`:'이 회사 기록 없음 · 다른 회사 기준'})에 맞는 날의 확률을 높였습니다. 채점용 최초 예측에는 쓰지 않습니다.`)}
  if(r.stage&&MODE==='apt')L.push(`인성·적성을 따로 보는 회사라, 아직 결과가 안 난 「${esc(r.stage)}」의 종료일을 기준으로 했습니다.`);
  return L}
const TIP=document.createElement('div');TIP.className='whytip';TIP.setAttribute('role','tooltip');TIP.hidden=true;document.body.appendChild(TIP);let tipFor=null,tipAt=0,tipTouch=false,lastPT='',lastPTat=0;document.addEventListener('pointerdown',e=>{lastPT=e.pointerType;lastPTat=Date.now()},true);
function showWhy(btn){const r=rows[+btn.dataset.why];const WQ=btn.dataset.warn,FQ=btn.dataset.flow;const FL=FQ?flowR(r):null;const L=FQ?(FL?FL.steps.map(esc):[]):WQ?(r.warn||[]).map(esc):whyHTML(r);if(!L.length)return;TIP.innerHTML=FQ?`<strong>${esc(r.label)} 전형 순서</strong><ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:3px">${L.map(x=>`<li>${x}</li>`).join('')}</ol><small>${FL.test==='unknown'?'올해 공고를 확인하지 못해 확실하지 않습니다 · ':''}공고 대조 ${md(FL.chk)} 기준</small>`:WQ?`<strong class="wt${btn.classList.contains('hi')?' hi':''}">이 회사 예측에서 주의할 점</strong><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul><small>「?」에서 예측 이유를 볼 수 있습니다.</small>`:`<strong>왜 이렇게 예측되었나요?</strong><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul><small>공식 일정이 아닌 과거 기록 기반 추정입니다.</small>`;TIP.hidden=false;tipFor=btn;tipAt=Date.now();tipTouch=lastPT!=='mouse'&&Date.now()-lastPTat<1000;
  const b=btn.getBoundingClientRect(),VW=document.documentElement.clientWidth,w=Math.min(380,VW-24);TIP.style.width=w+'px';let x=b.left+window.scrollX-10;x=Math.max(12+window.scrollX,Math.min(x,window.scrollX+VW-w-12));TIP.style.left=x+'px';
  const th=TIP.offsetHeight;let y=b.bottom+window.scrollY+8,up=false;if(b.bottom+th+16>window.innerHeight&&b.top>th+16){y=b.top+window.scrollY-th-8;up=true}TIP.style.top=y+'px';TIP.classList.toggle('up',up)}
function hideWhy(){TIP.hidden=true;tipFor=null}
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.whyq,.warnq');if(b&&b!==tipFor)showWhy(b)});
document.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('.whyq,.warnq');if(b&&!b.contains(e.relatedTarget)&&!TIP.contains(e.relatedTarget)&&(!tipTouch||Date.now()-tipAt>600))hideWhy()});
TIP.addEventListener('mouseleave',e=>{if(!(tipFor&&tipFor.contains(e.relatedTarget))&&!tipTouch)hideWhy()});
document.addEventListener('focusin',e=>{if(e.target.classList&&(e.target.classList.contains('whyq')||e.target.classList.contains('warnq')))showWhy(e.target)});
document.addEventListener('focusout',e=>{if(e.target.classList&&(e.target.classList.contains('whyq')||e.target.classList.contains('warnq'))&&!TIP.contains(e.relatedTarget))hideWhy()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.whyq,.warnq');if(b){e.preventDefault();if(tipFor===b&&!TIP.hidden){if(Date.now()-tipAt>400)hideWhy()}else showWhy(b);return}if(!TIP.hidden&&!TIP.contains(e.target))hideWhy()});
window.addEventListener('scroll',()=>{if(!TIP.hidden)hideWhy()},{passive:true});

function placeNow(){const w=$('tblbox').querySelector('.tblwrap');if(!w)return;w.querySelectorAll('.nowbox').forEach(x=>x.remove());const th=w.querySelector('th.now'),tb=w.querySelector('table');if(!th||!tb)return;const box=(top,bot)=>{const d=document.createElement('div');d.className='nowbox';d.style.left=(tb.offsetLeft+th.offsetLeft)+'px';d.style.top=(tb.offsetTop+top)+'px';d.style.width=th.offsetWidth+'px';d.style.height=(bot-top)+'px';w.appendChild(d)};const off=el=>{let t=0;for(let e=el;e&&e!==tb;e=e.offsetParent)t+=e.offsetTop;return t};let s=off(th),e=s+th.offsetHeight,open=true;tb.querySelectorAll('tbody tr').forEach(tr=>{const c=tr.querySelector('td.nowc');if(c){const ct=off(c);if(!open){s=ct;open=true}e=ct+c.offsetHeight}else if(open){box(s,e);open=false}});if(open)box(s,e);if(window.ResizeObserver&&!tb._ro){let q=0;tb._ro=new ResizeObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(placeNow)});tb._ro.observe(tb)}}
window.addEventListener('resize',()=>placeNow());try{document.fonts&&document.fonts.ready.then(()=>placeNow())}catch(e){}
let CAL=false;try{CAL=localStorage.getItem('sf-cal')==='1'}catch(e){}
function barsAt(BR,s,wd,d){const on=BR.filter(b=>b.s<=s&&s<=b.e);if(!on.length)return '';const mx=Math.max(...on.map(b=>b.k));let h='';
  for(let k=0;k<=mx;k++){const b=on.find(x=>x.k===k);if(!b){h+='<span class="bar b-x"></span>';continue}const st=b.s===s,en=b.e===s,lab=st||wd===0||d===1;
    h+=`<span class="bar ${b.c}${st?' st':''}${en?' en':''}" title="${esc(b.n)} · ${md(b.s)}~${md(b.e)}">${lab?esc(b.n):'&nbsp;'}</span>`}return h}
function calHTML(){const ev={};rows.forEach(r=>{if(r.type==='na')return;const d=r.type==='done'?r.actual:r.top[0][0];(ev[d]=ev[d]||[]).push({n:r.label,done:r.type==='done',p:r.type==='done'?'':pct(r.top[0][1])})});
  const BR=aptBars();const ty=+TODAY.slice(0,4),CUT=+TODAY.slice(5,7)>6?ty+'-07-01':ty+'-01-01';const hid=Object.keys(ev).filter(d=>d<CUT).reduce((n,d)=>n+ev[d].length,0);{const cn=$('cal-note');cn.textContent=hid?`이번 반기 이전 ${hid}건은 달력에서 생략(표에는 그대로)`:'';cn.hidden=!hid}const ds=Object.keys(ev).concat(BR.flatMap(b=>[b.s,b.e]),[TODAY]).filter(d=>d>=CUT).sort();if(!ds.length)return '';const HOLS=new Set(MD.hol);const t0=pd(TODAY).getTime(),mon=iso(t0-((pd(TODAY).getUTCDay()+6)%7)*DAY),fri=iso(pd(mon).getTime()+4*DAY);
  let first=pd(ds[0]),last=pd(ds[ds.length-1]);if(!MOB()&&first.getUTCFullYear()===last.getUTCFullYear()&&first.getUTCMonth()===last.getUTCMonth()){const M0=Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),1),mm=s=>s.slice(0,7),cur=mm(TODAY)===iso(M0).slice(0,7);const prevM=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()-1,1)),nextM=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,1));if(cur&&mm(mon)<mm(TODAY))first=prevM;else last=nextM}let y=first.getUTCFullYear(),m=first.getUTCMonth();const out=[];
  while(y<last.getUTCFullYear()||(y===last.getUTCFullYear()&&m<=last.getUTCMonth())){
    const st=new Date(Date.UTC(y,m,1)),dim=new Date(Date.UTC(y,m+1,0)).getUTCDate(),off=st.getUTCDay();let g='일월화수목금토'.split('').map(w=>`<div class="wd">${w}</div>`).join('');
    for(let i=0;i<off;i++)g+='<div class="dc off"></div>';
    for(let d=1;d<=dim;d++){const s=iso(Date.UTC(y,m,d)),wd=(off+d-1)%7,es=ev[s]||[];
      g+=`<div class="dc${wd===0||wd===6?' we':''}${HOLS.has(s)?' hol':''}${s>=mon&&s<=fri&&!HOLS.has(s)?' wk':''}${s===TODAY?' today':''}"><span class="dn">${d}</span>${barsAt(BR,s,wd,d)}${es.map(e=>`<span class="ev${e.done?' done':''}" title="${esc(e.n)}${e.done?' · 발표 완료':' · 1순위 '+e.p}">${esc(e.n)}</span>`).join('')}</div>`}
    out.push(`<div class="calm"><h3>${y}년 ${m+1}월</h3><div class="calg">${g}</div></div>`);m++;if(m>11){m=0;y++}}
  return `<div class="cal" aria-label="1순위 날짜 달력">${out.join('')}</div><div class="legend" style="margin:-6px 0 0"><span><i class="sw" style="background:#ff6a3d"></i>1순위 예측일</span><span><i class="sw" style="background:#16a34a"></i>실제 발표일</span>${MODE==='apt'?'':'<span><i class="sw" style="background:#7c5cff"></i>인적성 확정 일정</span><span><i class="sw" style="background:#b9a9ff"></i>인적성 지원자 확인</span><span><i class="sw" style="background:repeating-linear-gradient(45deg,#e6e0ff 0 3px,#fff 3px 6px);border:1px solid #c9bdfc"></i>인적성 관행 추정</span>'}<span><i class="sw" style="background:var(--tdW);border:1px solid var(--tdB)"></i>이번 주 영업일</span><span><i class="sw" style="background:var(--tdF);outline:2px solid var(--tdK)"></i>오늘</span><span>칸에 마우스를 올리면 확률이 보입니다</span></div>`}
$('cal-btn').onclick=()=>{CAL=!CAL;if(!CAL)$('cal-note').hidden=true;try{localStorage.setItem('sf-cal',CAL?'1':'0')}catch(e){}$('cal-btn').setAttribute('aria-pressed',String(CAL));$('cal-lab').textContent=CAL?'달력 닫기':'달력으로 보기';render()};
$('cal-btn').setAttribute('aria-pressed',String(CAL));$('cal-lab').textContent=CAL?'달력 닫기':'달력으로 보기';

function twoStep(btn,label,act){let armed=false,t;btn.onclick=()=>{if(!armed){armed=true;btn.textContent='한 번 더 누르면 모두 지워집니다';t=setTimeout(()=>{armed=false;btn.textContent=label},3000);return}clearTimeout(t);armed=false;btn.textContent=label;act()}}
twoStep($('clr-rows'),'목록 전체 지우기',()=>{rows=rows.filter(r=>isFav(r.label));save();render();renderHot()});
twoStep($('clr-reqs'),'요청 목록 전체 지우기',()=>{reqs=[];save();render()});
$('sort-dl').onclick=()=>{setSort(SORT==='dl'?null:'dl');applySort();save();render()};
$('sort-date').onclick=()=>{setSort(SORT==='date'?null:'date');applySort();save();render()};
$('f').addEventListener('submit',e=>{e.preventDefault();const q={co:$('q-co').value.trim(),post:(()=>{const e=$('q-post'),v=e.value.trim();return e.dataset.pick&&v===e.dataset.pick?e.dataset.norm:v})(),dl:$('q-dl').value};
  if(!q.co){const st=$('status');st.className='status st-err';st.innerHTML='<div class="ic">!</div><div class="body"><strong>회사 이름을 입력해 주세요.</strong></div>';addX(st);st.hidden=false;$('q-co').focus();return}add(q)});
document.querySelectorAll('.ex').forEach(b=>b.onclick=()=>{const [co,post]=b.dataset.q.split('|');$('q-co').value=co;$('q-post').value=post;setDl('');add({co,post,dl:''})});
function restore(){rows=[];reqs=[];if(MODE==='int'){rows=intDefaults();return}try{const s=JSON.parse(localStorage.getItem(LB().sk)||'null');if(s){[...(s.reqs||[])].reverse().forEach(q=>{const r=evaluate(q);if(r.type==='req')reqs.unshift(r);else rows.push(r)});[...(s.rows||[])].reverse().forEach(q=>{const r=evaluate(q);if(r.type==='req')reqs.unshift(r);else{rows=rows.filter(x=>x.key!==r.key);rows.unshift(r)}});rows=rows.slice(0,MAXR)}}catch(e){}}
restore();
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.nxi');if(!t)return;e.preventDefault();const r=rows[+t.dataset.nxi];if(!r)return;const q={co:r.label,post:r.q&&r.q.post||'',dl:''};setMode('int');const x=intEval(q);rows=rows.filter(y=>y.key!==x.key);rows.unshift(x);render();try{document.querySelector('.tabwrap').scrollIntoView({behavior:'smooth',block:'start'})}catch(z){}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.nxt:not(.nxi)');if(!b)return;e.preventDefault();const r=rows[+b.dataset.nxt];if(!r)return;const q={co:r.q.co,post:r.q.post||'',dl:''};const mb=document.querySelector('.modes [data-mode="apt"]');if(mb&&MODE!=='apt')mb.click();add(q);try{document.querySelector('.tabwrap').scrollIntoView({behavior:'smooth',block:'start'})}catch(x){}});
const P=C.perf;

$('vox-m').oninput=()=>{$('vox-n').textContent=$('vox-m').value.length+'/800'};
// 회사·근거 칸은 일정 제보·잘못된 정보일 때만 받음. 다른 유형에서는 비우고 비활성
const voxFields=()=>{const need=['일정 제보','잘못된 정보'].includes($('vox-t').value);['vox-co','vox-src'].forEach(id=>{const x=$(id);if(!need&&x.value){x.value='';x.dispatchEvent(new Event('input'))}x.disabled=!need;x.closest('label').classList.toggle('off',!need)})};
$('vox-t').addEventListener('change',voxFields);voxFields();
if(!WORKER){
const voxUrl=()=>{const one=v=>v.replace(/\s*\n+\s*/g,' / ');return FORM+'?'+[['1117826909',$('vox-co').value.trim()||'(없음)'],['817845353',one($('vox-m').value.trim())],['56246624','[소리함] '+$('vox-t').value],['1799121819',one($('vox-src').value.trim())||'-']].map(([k,v])=>'entry.'+k+'='+encodeURIComponent(v)).join('&')+'&submit=Submit'};
const voxSync=()=>{$('vox-go').href=voxUrl()};['vox-t','vox-co','vox-src','vox-m'].forEach(id=>{$(id).addEventListener('input',voxSync);$(id).addEventListener('change',voxSync)});voxSync();
$('vox-f').onsubmit=e=>e.preventDefault();
$('vox-go').onclick=e=>{if($('vox-m').value.trim().length<5){e.preventDefault();$('vox-m').focus();$('vox-st').style.color='#d93025';$('vox-st').textContent='내용을 조금 더 적어 주세요.';return}
  voxSync();$('vox-st').style.color='';$('vox-st').textContent='구글폼 창이 열리고 “응답이 기록되었습니다”가 보이면 전송 완료입니다. 창이 안 열리면 브라우저의 팝업·외부 링크 허용을 확인해 주세요.';setTimeout(()=>{$('vox-m').value='';$('vox-src').value='';$('vox-n').textContent='0/800';voxSync()},800)};
}else{const g=$('vox-go'),st=$('vox-st'),tb=document.createElement('div');tb.className='tsbox';tb.hidden=true;g.closest('.voxact').before(tb);
  g.textContent='소리함에 보내기';g.removeAttribute('target');g.removeAttribute('rel');$('vox-f').onsubmit=e=>e.preventDefault();
  g.onclick=async e=>{e.preventDefault();if(g.dataset.busy)return;const m=$('vox-m').value.trim();st.style.color='#d93025';if(m.length<5){$('vox-m').focus();st.textContent='내용을 조금 더 적어 주세요.';return}
    g.dataset.busy=1;st.style.color='';st.textContent='보내는 중…';
    try{const ts=await tsToken(tb,a=>{st.textContent=a?'아래 사람 확인을 마치면 보내집니다.':'보내는 중…'});await wPost('/voice',{t:$('vox-t').value,co:$('vox-co').value,src:$('vox-src').value,m,ts});st.textContent='보냈습니다. 관리자가 직접 읽고 반영합니다.';$('vox-m').value='';$('vox-src').value='';$('vox-n').textContent='0/800'}
    catch(x){st.style.color='#d93025';st.textContent=WERR(x)}finally{delete g.dataset.busy;tsDone(tb)}}}
if(WORKER)document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-reqsend]');if(!b||b.disabled)return;e.preventDefault();const r=SENDQ[+b.dataset.reqsend];if(!r)return;
  const st=b.nextElementSibling,tb=document.createElement('div');tb.className='tsbox';tb.hidden=true;b.parentNode.insertBefore(tb,st.nextSibling);b.disabled=true;st.style.color='';st.textContent='보내는 중…';
  try{const ts=await tsToken(tb,a=>{st.textContent=a?'아래 사람 확인을 마치면 보내집니다.':'보내는 중…'});await wPost('/voice',{t:'예측 요청',co:r.label,src:r.q&&r.q.dl?'마감 '+r.q.dl:'',m:`${r.title||r.label} · ${LB().ev} 발표 예측 요청${r.q&&r.q.post?' · 공고: '+r.q.post:''}`,ts});st.textContent='요청을 보냈습니다.';b.textContent='요청 보냄'}
  catch(x){st.style.color='#d93025';st.textContent=WERR(x);b.disabled=false}finally{tsDone(tb);tb.remove()}});
// 「알리기」 작은 창: 발표 났어요(발표일, 기본 오늘) / 일정이 틀렸어요(글) 중 고름 → 사람 확인 → 보내기
if(WORKER){const RB=document.createElement('div');RB.className='whytip repbox';RB.hidden=true;RB.setAttribute('role','dialog');document.body.appendChild(RB);let rbFor=null;
const rbClose=()=>{const t=RB.querySelector('.tsbox');if(t)tsDone(t);RB.hidden=true;rbFor=null};
const HINT={res:'같은 날짜를 두 명 이상 보내면 다음 매일 갱신(저녁 8시경)에 기록됩니다.',sch:'관리자가 읽고 전형 일정을 고칩니다.'};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.repb');if(!b){if(!RB.hidden&&!RB.contains(e.target))rbClose();return}
  e.preventDefault();if(rbFor===b){rbClose();return}const r=rows[+b.dataset.repi];if(!r)return;rbClose();rbFor=b;const T=todayKST(),CR=canRes(r),mn=CR?iso(pd(r.dl).getTime()+DAY):'',id=repId(r);let kind=CR?'res':'sch';
  const stg=MODE==='int'&&r.stage?' '+esc(outer(r.stage).trim()):'';
  RB.innerHTML=`<strong>${esc(r.label)}${stg} 알리기</strong>`+(CR?`<div class="repseg" role="group" aria-label="알릴 내용"><button type="button" data-k="res" aria-pressed="true">${LB().ev}가 발표됐어요</button><button type="button" data-k="sch" aria-pressed="false">일정이 틀렸어요</button></div>`:'')
    +`<div class="repv" data-v="res"${CR?'':' hidden'}><label class="repd">발표일<input type="date" min="${mn}" max="${T}" value="${REPS[id]||T}"></label></div>`
    +`<div class="repv" data-v="sch"${CR?' hidden':''}><textarea rows="3" maxlength="700" aria-label="틀린 일정이나 새 공지 내용" placeholder="예: 1차면접이 12/8~9로 바뀌었다는 안내 메일을 받았어요"></textarea></div>`
    +`<div class="tsbox" hidden></div><div class="repact"><button type="button" class="go">보내기</button><button type="button" class="lnk">닫기</button></div><small aria-live="polite"></small>`;
  const go=RB.querySelector('.go'),st=RB.querySelector('small'),inp=RB.querySelector('input'),ta=RB.querySelector('textarea'),tb=RB.querySelector('.tsbox');
  const setK=k=>{kind=k;RB.querySelectorAll('.repseg button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.k===k)));RB.querySelectorAll('.repv').forEach(v=>{v.hidden=v.dataset.v!==k});st.style.color='';st.textContent=HINT[k]};
  RB.querySelectorAll('.repseg button').forEach(x=>{x.onclick=()=>setK(x.dataset.k)});setK(kind);
  RB.hidden=false;const bb=b.getBoundingClientRect();RB.style.left=Math.max(8,Math.min(bb.left+scrollX,scrollX+innerWidth-RB.offsetWidth-8))+'px';RB.style.top=(bb.bottom+scrollY+8)+'px';
  RB.querySelector('.lnk').onclick=rbClose;
  go.onclick=async()=>{const bad=t=>{st.style.color='#d93025';st.textContent=t};let d='',m='';
    if(kind==='res'){d=inp.value;if(!d||d<mn||d>T)return bad(`${md(mn)}부터 오늘 사이 날짜를 골라 주세요.`)}else{m=ta.value.trim();if(m.length<5)return bad('무엇이 틀렸는지 다섯 글자 이상 적어 주세요.')}
    go.disabled=true;st.style.color='';st.textContent='보내는 중…';
    try{const ts=await tsToken(tb,a=>{st.textContent=a?'아래 사람 확인을 마치면 보내집니다.':'보내는 중…'});
      if(kind==='res'){await wPost('/report',{mode:MODE,key:r.K,label:r.label,hk:r.hk,base:r.dl,date:d,cid:CID,ts});REPS[id]=d;try{localStorage.setItem('sf-rep',JSON.stringify(REPS))}catch(_){}
        b.classList.add('done');if(b.classList.contains('repi')){b.title='알림 보냄 · '+md(d);b.setAttribute('aria-label',r.label+' 알림 보냄 · '+md(d))}else b.textContent='알림 보냄 · '+md(d)}
      else await wPost('/voice',{t:'일정 제보',co:r.label,src:'',m:`[${LB().ev.replace(' 결과','')} 탭 · ${r.hl||''}${r.stage?' · '+r.stage:''}] ${m}`,ts});
      st.textContent='보냈습니다. 고맙습니다.';setTimeout(()=>{if(rbFor===b)rbClose()},1200)}
    catch(x){st.style.color='#d93025';st.textContent=WERR(x);go.disabled=false}finally{tsDone(tb)}}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!RB.hidden)rbClose()})}
let BT;function computeBT(){BT=(()=>{const wk=s=>{const t=pd(s).getTime(),wd=(pd(s).getUTCDay()+6)%7;return iso(t-wd*DAY)};let n=0,hit=0,ex=0,ae=[];const cos=new Set();
  MD.pairs.forEach(([c,r,a,b])=>{if(c==='삼성SDI'||a<'2025-01-01'||b>TODAY)return;const p=MODE==='doc'?initPredict(c,a):M.predict(c,a,null);if(!p.days.length)return;
    const tw=Object.entries(p.weeks).reduce((x,y)=>y[1]>x[1]?y:x)[0],top=rankDays(p.days)[0][0];n++;cos.add(c);if(tw===wk(b))hit++;if(top===b)ex++;ae.push(top<b?bdBtw(top,b):bdBtw(b,top))});
  if(!n)return {n:0,cos:0,week:'–',ex:'–',mae:'–',w3:'–',w5:'–'};return {n,cos:cos.size,week:Math.round(100*hit/n),ex:Math.round(100*ex/n),mae:(ae.reduce((a,b)=>a+b,0)/n).toFixed(1),w3:Math.round(100*ae.filter(x=>x<=1).length/n),w5:Math.round(100*ae.filter(x=>x<=2).length/n)}})();
if($('infosum'))$('infosum').innerHTML=BT.n?`${MODE==='apt'?'인적성':'서류'} 예측 채점(2025년 이후 ${BT.n}회차): 가장 유력한 주 적중 <b>${BT.week}%</b> · 날짜 평균 오차 <b>${BT.mae}영업일</b>`:'';
$('stats').innerHTML=[['s1',BT.week+'%','가장 유력한 주가 맞은 비율'],['s2',BT.ex+'%','가장 유력한 날이 정확히 맞은 비율'],['s2',BT.mae+'영업일','가장 유력한 날의 평균 오차(주말·공휴일 제외)'],['s3',BT.w3+'%','실제가 ±1영업일 안에 들어온 비율'],['s4',BT.w5+'%','실제가 ±2영업일 안에 들어온 비율']].map(([c,v,l])=>`<div class="stat ${c}"><b>${v}</b><span>${l}</span></div>`).join('');
{const cv=$('caveat');cv.textContent='';const cl=document.createElement('span');cl.className='cvl';cl.textContent=MODE==='apt'?'인적성 발표일 예측:':'서류 발표일 예측:';const ct=document.createElement('span');ct.textContent=`검색 가능한 모든 회사(${BT.cos}개사)의 2025년 이후 ${BT.n}회차를, 각 회차 기준일(${MODE==='apt'?'인적성 종료일':'서류 마감일'}) 이전에 발표된 기록만으로 예측해 실제와 비교한 결과입니다(미래 정보 미사용). 채점에는 기준일 이후 날짜를 모두 후보로 둔 「최초 예측」(${MODE==='apt'?'기준일과 과거 기록':'마감일과 과거 기록, 마감 전에 공고로 확인된 인적성 날짜'}만 사용)을 쓰므로, 지난 날을 빼고 매일 다시 계산하는 위 결과 표의 예측과 다를 수 있습니다. 새 발표일이 기록될 때마다 자동으로 다시 채점됩니다. 가장 유력한 날이 정확히 맞는 비율은 ${BT.ex}%라 주 단위로 보시길 권합니다.`;cv.append(cl,ct)}if($('lim-week'))$('lim-week').textContent=BT.week+'%'}
computeBT();

const CATS=[['반도체·전자',['삼성','SK하이닉스','LG전자','LG디스플레이','LG이노텍','원익그룹','세메스']],['자동차·모빌리티',['현대차','기아','모비스','현대위아','트랜시스','현대로템','현대케피코','한온시스템','HL그룹','한국타이어','넥센타이어']],['조선·중공업·방산·항공',['HD현대','한화에어로','한화오션','한화시스템','KAI','LIG D&A','대한항공']],['배터리·화학·소재·정유',['LG엔솔','SK온','LG화학','한화솔루션','효성','HS효성','HD현대오일뱅크','포스코','금호석유화학','롯데케미칼','S-OIL','GS칼텍스','SK이노베이션 계열']],['IT·SW·통신',['현대오토에버','LG CNS','LG유플러스','슈어소프트테크']],['건설·물류',['현대건설','현대엔지니어링','현대글로비스']],['바이오·식품',['CJ제일제당']],['금융',[]]];
const CATO={'현대로템':'조선·중공업·방산·항공','HL디앤아이한라':'건설·물류','포스코이앤씨':'건설·물류','포스코DX':'IT·SW·통신','효성중공업':'조선·중공업·방산·항공','삼성SDI':'배터리·화학·소재·정유','삼성디스플레이':'반도체·전자','삼성전기':'반도체·전자','삼성SDS':'IT·SW·통신','삼성물산':'건설·물류','삼성E&A':'건설·물류','삼성중공업':'조선·중공업·방산·항공','삼성생명':'금융','삼성화재':'금융','삼성증권':'금융','삼성카드':'금융','삼성바이오로직스':'바이오·식품','삼성바이오에피스':'바이오·식품','삼성웰스토리':'바이오·식품'};
function openList(){const d=$('colist');d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>$('co-filter').focus(),300)}
const GK={'삼성':'삼성그룹','세메스':'삼성그룹','SK하이닉스':'SK그룹','SK온':'SK그룹','SK이노베이션 계열':'SK그룹','현대차':'현대자동차그룹','기아':'현대자동차그룹','모비스':'현대자동차그룹','트랜시스':'현대자동차그룹','HD현대':'HD현대그룹','HD현대오일뱅크':'HD현대그룹','LG엔솔':'LG그룹','HL그룹':'HL그룹','원익그룹':'원익그룹','금호석유화학':'금호석유화학그룹','효성':'효성그룹','HS효성':'HS효성그룹','한온시스템':'한국앤컴퍼니그룹','한국타이어':'한국앤컴퍼니그룹','KAI':'','LIG D&A':'LIG그룹'};
function grpOf(k,o,c){if(k in GK)return GK[k];if(c&&typeof c.grp==='string')return c.grp;const P=[[/^HD현대/,'HD현대그룹'],[/^삼성/,'삼성그룹'],[/^SK/,'SK그룹'],[/^LG/,'LG그룹'],[/^(현대|기아)/,'현대자동차그룹'],[/^한화/,'한화그룹'],[/^포스코/,'포스코그룹'],[/^롯데/,'롯데그룹'],[/^GS/,'GS그룹'],[/^CJ/,'CJ그룹'],[/^HL/,'HL그룹'],[/^HS효성/,'HS효성그룹'],[/^효성/,'효성그룹'],[/^두산/,'두산그룹'],[/^(한진|대한항공)/,'한진그룹']];for(const [r,g] of P)if(r.test(o))return g;return ''}
MV1.setG(k=>{const b=String(k).split('#')[0];const c=C.companies.find(x=>x.key===b);const g=grpOf(b,c?c.name:b,c);return g||b});MDOC.setG(k=>{const b=String(k).split('#')[0];const c=C.companies.find(x=>x.key===b);const g=grpOf(b,c?c.name:b,c);return g||b});computeBT();
let COSORT='cat';try{const v=localStorage.getItem('sf-cosort');if(v==='grp')COSORT='grp'}catch(e){}
const CW={"삼성디스플레이": "전자", "삼성전기": "전자", "SK하이닉스": "반도체", "LG전자": "전자", "LG디스플레이": "전자", "LG이노텍": "전자", "세메스": "반도체", "삼성중공업": "조선 중공업", "현대로템": "방산 중공업", "HD현대": "조선 중공업", "HD한국조선해양": "조선 중공업 방산", "HD현대중공업": "조선 중공업 방산", "HD현대미포": "조선 중공업", "HD현대삼호": "조선 중공업", "HD현대일렉트릭": "중공업", "HD현대건설기계": "중공업", "HD현대인프라코어": "중공업", "HD현대사이트솔루션": "중공업", "HD현대로보틱스": "중공업", "HD현대마린엔진": "조선 중공업", "한화에어로스페이스": "방산 항공 중공업", "한화오션": "조선 중공업 방산", "한화시스템": "방산", "효성중공업": "중공업", "한국항공우주산업": "항공 방산", "LIG D&A": "방산", "대한항공": "항공", "삼성SDI": "배터리", "LG에너지솔루션": "배터리", "LG화학": "화학 소재 배터리", "SK온": "배터리", "한화솔루션": "화학 소재", "HD현대오일뱅크": "정유", "효성": "화학 소재", "효성티앤씨": "소재 화학", "효성화학": "화학", "HS효성": "소재", "HS효성첨단소재": "소재", "포스코": "소재", "포스코퓨처엠": "소재 배터리", "포스코인터내셔널": "", "금호석유화학": "화학", "금호미쓰이화학": "화학", "금호피앤비화학": "화학", "금호폴리켐": "화학", "롯데케미칼": "화학", "S-OIL": "정유 화학", "SK이노베이션": "정유 화학 배터리", "SK에너지": "정유", "SK지오센트릭": "화학", "SK엔무브": "정유", "SK인천석유화학": "정유 화학", "SK아이이테크놀로지": "배터리 소재", "SK이노베이션 E&S": "", "SK어스온": "", "GS칼텍스": "정유 화학", "삼성SDS": "IT SW", "현대오토에버": "IT SW", "LG CNS": "IT SW", "LG유플러스": "통신 IT", "슈어소프트테크": "SW", "포스코DX": "IT SW", "삼성물산": "건설", "삼성E&A": "건설", "현대건설": "건설", "현대엔지니어링": "건설", "현대글로비스": "물류", "포스코이앤씨": "건설", "HL디앤아이한라": "건설", "삼성바이오로직스": "바이오", "삼성바이오에피스": "바이오", "삼성웰스토리": "식품", "원익그룹": "반도체", "원익IPS": "반도체", "원익아이피에스": "반도체", "원익QnC": "반도체", "원익큐엔씨": "반도체", "원익머트리얼즈": "반도체", "원익홀딩스": "반도체", "원익피앤이": "반도체"};const TG={"현대로템": "철도 모빌리티 플랜트", "현대위아": "방산 공작기계", "한화에어로스페이스": "우주 엔진", "한화시스템": "IT 위성", "한화오션": "잠수함 해양", "한화솔루션": "태양광 에너지", "한국항공우주산업": "우주 위성", "대한항공": "항공우주 물류", "HD현대일렉트릭": "전력기기", "효성중공업": "전력기기", "HD현대로보틱스": "로봇", "HD현대건설기계": "건설기계", "HD현대인프라코어": "건설기계", "HD현대사이트솔루션": "건설기계", "LG전자": "전장 가전", "현대모비스": "전장", "삼성전기": "전장", "LG이노텍": "전장", "HL클레무브": "자율주행 전장", "현대오토에버": "자동차SW", "슈어소프트테크": "자동차SW", "현대글로비스": "해운", "세메스": "반도체장비", "원익IPS": "반도체장비", "원익아이피에스": "반도체장비", "LG화학": "바이오", "CJ제일제당": "바이오", "삼성물산": "상사", "포스코인터내셔널": "상사 에너지 LNG", "SK이노베이션 E&S": "LNG 수소 에너지", "SK어스온": "에너지 자원개발", "HD현대오일뱅크": "에너지", "S-OIL": "에너지", "GS칼텍스": "에너지", "SK에너지": "에너지", "포스코": "철강", "삼성디스플레이": "디스플레이", "LG디스플레이": "디스플레이", "한국타이어앤테크놀로지": "타이어", "넥센타이어": "타이어"};
function buildList(){
  const seen=new Set(),items=[];
  const catOf=(k,c,o)=>{if(o&&CATO[o])return CATO[o];if(c&&c.cat&&CATS.some(x=>x[0]===c.cat))return c.cat;if(k==='HD현대')return '조선·중공업·방산·항공';for(const [cc,ks] of CATS)if(ks.includes(k))return cc;return '기타'};
  C.companies.forEach(c=>c.official.forEach(o=>{if(seen.has(o))return;if(MODE==='apt'&&!M.history(c.key).length&&!Object.keys((C.aptPostings||{})[c.key]||{}).length&&!((flowOf(c.key,(pd(TODAY).getUTCFullYear())+(pd(TODAY).getUTCMonth()<6?'H1':'H2'))||{}).test&&NOSEP(flowOf(c.key,(pd(TODAY).getUTCFullYear())+(pd(TODAY).getUTCMonth()<6?'H1':'H2')).test)))return;seen.add(o);
    const r=evaluate({co:o,post:'',dl:''});let st=r.type==='pred'?'pred':r.type==='done'||(r.type==='na'&&!r.nopred)?'done':'need';if(st==='need'){const H=pd(TODAY).getUTCFullYear()+(pd(TODAY).getUTCMonth()<6?'H1':'H2');if(MODE==='apt'?(SRC.doc.postings[c.key]||{})[H]:(C.upcoming||[]).some(x=>x.key===c.key&&x.hk===H))st='wait'}
    const n=M.history(c.key).length,ni=M.history(c.key+'#인턴').length;
    items.push({o,c,cat:catOf(c.key,c,o),st,n,ni,grp:c.groupNote&&o!==c.name?c.groupNote:'',
      tip:st==='pred'?(MODE==='apt'&&!n?`이번 인적성 종료일 ${md(r.dl)} 등록됨 · 이 회사 인적성 기록이 없어 다른 회사 패턴으로만 추정(신뢰도 매우 낮음)`:`이번 ${LB().dls} ${md(r.dl)} 등록됨`):st==='done'?(r.type==='na'?r.na:`이번 반기 ${md(r.actual)} 발표 완료`):(st==='wait'?(MODE==='apt'?'공고 있음 · 인적성 날짜 확인 안 됨 (날짜를 직접 넣으면 예측)':'공고 예정 · 마감일 확인 안 됨 (날짜를 직접 넣으면 예측)'):`공고 확인 안 됨 (공고 확인 기준일 ${md(C.asof)}) · 날짜를 직접 넣으면 예측`),
      g:grpOf(c.key,o,c)||(c.foreign?'외국계':''),s:(o+' '+(c.official.length>1?c.aliases.filter(a=>(c.official.find(x=>norm(x).includes(norm(a)))||c.official[0])===o):c.aliases).join(' ')+' '+grpOf(c.key,o,c)+' '+(o in CW?CW[o]:Array.isArray(c.kw)?c.kw.join(' '):catOf(c.key,c,o).split('·').join(' '))).toLowerCase().replace(/\s+/g,''),t:(TG[o]?TG[o].split(' '):Array.isArray(c.tags)?c.tags.map(String):[]).filter(Boolean)})}));
  {const gc={};items.forEach(x=>{if(x.g)gc[x.g]=(gc[x.g]||0)+1});items.forEach(x=>{if(!x.g||gc[x.g]<2)x.g='그 외'})}
  $('cocount').textContent=items.length+'개 사명';
  const draw=()=>{const f=$('co-filter').value.toLowerCase().replace(/\s+/g,''),fk=keyize(f);
    items.forEach(x=>{x.hit='';if(f&&!(x.s.includes(f)||keyize(x.o).includes(fk))){const t=x.t.find(t=>t.toLowerCase().includes(f));x.hit=t||null}});const vis=items.filter(x=>!f||x.hit!==null);
    const G=COSORT==='grp';document.querySelectorAll('.cosort [data-cs]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cs===COSORT)));const cats=G?(()=>{const gc={};items.forEach(x=>gc[x.g]=(gc[x.g]||0)+1);return Object.keys(gc).filter(g=>g!=='그 외').sort((a,b)=>gc[b]-gc[a]||a.localeCompare(b,'ko')).concat(gc['그 외']?['그 외']:[])})():[...CATS.map(c=>c[0]),'기타'];
    $('cogroups').innerHTML=cats.map(cat=>{const xs=vis.filter(x=>(G?x.g:x.cat)===cat);if(!xs.length)return '';
      return `<div class="cogrp"><h3>${cat}</h3><div class="cochips">${xs.map(x=>`<button type="button" class="cochip${rows.some(y=>y.label===x.o)?' added':''}" data-o="${esc(x.o)}" title="${esc(x.tip)}${x.grp?' · '+esc(x.grp):''} · 과거 기록 ${x.n}회"><i class="dot d-${x.st}"></i>${esc(x.o)}${x.ni?'<small>+인턴</small>':''}${x.hit?`<span class="cotag">${esc(x.hit)}</span>`:''}</button>`).join('')}</div></div>`}).join('')||'<div class="empty">목록에 없는 회사입니다. 검색 후 요청을 보내 주세요.</div>';
    $('cogroups').querySelectorAll('.cochip').forEach(b=>b.onclick=()=>{const m0=$('co-msg');if(rows.some(y=>y.label===b.dataset.o)){rows=rows.filter(y=>y.label!==b.dataset.o);save();render();if(typeof renderHot==='function')renderHot();b.classList.remove('added');m0.hidden=true;return}setDl('');NOJUMP=true;const res=add({co:b.dataset.o,post:'',dl:''});NOJUMP=false;const m=$('co-msg');if(res&&rows.some(y=>y.key===res.key)){b.classList.add('added');m.hidden=true}else if(res&&res.type==='req'){m.textContent=`${b.dataset.o}: 예측할 수 없어 요청 목록에 담았습니다 (${res.why.split('.')[0]}).`;m.hidden=false}else if(res&&res.type!=='fix'){m.textContent=`결과 표는 최대 ${MAXR}개까지입니다. 표에서 필요 없는 회사를 빼고 다시 눌러 주세요.`;m.hidden=false}})};
  document.querySelectorAll('.cosort [data-cs]').forEach(b=>b.onclick=()=>{COSORT=b.dataset.cs;try{localStorage.setItem('sf-cosort',COSORT)}catch(e){}draw()});
  $('co-filter').oninput=()=>{$('co-filter-x').hidden=!$('co-filter').value;draw()};$('co-filter-x').onclick=()=>{const f=$('co-filter');f.value='';$('co-filter-x').hidden=true;draw();f.focus()};draw()}
buildList();

{const a=pd(C.asof),h=a.getUTCMonth()<6?'상반기':'하반기';$('asofnote').innerHTML=`<b>공고 확인 기준일: ${a.getUTCFullYear()}.${a.getUTCMonth()+1}.${a.getUTCDate()}</b> · 이 날짜까지 확인한 ${a.getUTCFullYear()} ${h} 신입 공고 기준입니다. 그 뒤에 새로 올라온 공고는 회색(공고 확인 안 됨)으로 보일 수 있으니, 공고의 서류 마감일을 직접 넣으면 그 날짜를 기준으로 예측해 드립니다.`}


{const a=pd(C.asof),WDs='일월화수목금토';const AT=(C.asofAt&&C.asofAt.slice(0,10)===C.asof)?C.asofAt.slice(11,16):'';const tm=AT?(()=>{const [h,m]=AT.split(':').map(Number);return ` ${h<12?'오전':'오후'} ${h%12||12}:${String(m).padStart(2,'0')}`})():'';$('upd-date').textContent=`${a.getUTCFullYear()}.${a.getUTCMonth()+1}.${a.getUTCDate()} (${WDs[a.getUTCDay()]})${tm}`;{const P=C.postChkAt||'';if(P&&P>(C.asofAt||C.asof||'')){const pd2=pd(P.slice(0,10)),[hh,mm]=P.slice(11,16).split(':').map(Number);$('upd-pc').textContent=`공고만 추가 확인: ${pd2.getUTCMonth()+1}/${pd2.getUTCDate()} ${hh<12?'오전':'오후'} ${hh%12||12}:${String(mm).padStart(2,'0')}`;$('upd-pc').hidden=false}}
 const N=C.news||{co:{},other:[],dev:[]},co=N.co||{};const LBL=[['added','새로 추가된 회사','이제 검색·예측할 수 있습니다'],['watch','관찰 목록에 추가','기록이 3회 모이면 자동으로 예측 대상이 됩니다'],['posting','서류 마감일 등록','바로 예측됩니다'],['apt','인적성·면접 일정 등록','결과 표·달력에 반영'],['result','발표 결과 기록','']];
 const cnt=k=>(co[k]||[]).length;
 const WKL=(()=>{const ats=Object.values(co).flat().map(x=>x&&x.at).filter(Boolean).sort();const ref=ats.pop()||N.week||C.asof;if(!ref)return '이번 주';const mon=s=>{const t=pd(s).getTime(),w=(pd(s).getUTCDay()+6)%7;return t-w*DAY};const dd=Math.round((mon(todayKST())-mon(ref))/DAY);return dd<=0?'이번 주':dd===7?'지난주':md(iso(mon(ref)))+' 주'})();
 const TD=(()=>{const TK=todayKST(),D=C.asof&&C.asof<TK?C.asof:TODAY,YD=iso(pd(TK).getTime()-DAY),L=D>=TK?'오늘':D===YD?'어제':'',HL=L?L+' '+md(D):mdw(D),RL=L||'그날',HOL=new Set(MD.hol||[]),wd=s=>pd(s).getUTCDay(),biz=s=>wd(s)%6!==0&&!HOL.has(s);let P=iso(pd(D).getTime()-DAY);while(!biz(P))P=iso(pd(P).getTime()-DAY);
   const nm=k=>{const b=k.split('#')[0],c=C.companies.find(x=>x.key===b);return (c?c.name:b)+(k.includes('#')?' '+k.split('#')[1]:'')},hk=s=>s.slice(0,4)+(+s.slice(5,7)<7?'H1':'H2');
   const starts=d=>Object.entries(C.postStart||{}).flatMap(([k,o])=>Object.entries(o).filter(([h,s])=>s===d).map(([h])=>({n:nm(k),t:((C.postTitles||{})[k]||{})[h]||''})));
   const dls=d=>Object.entries(SRC.doc.postings||{}).flatMap(([k,o])=>Object.values(o).filter(x=>x===d).map(()=>({n:nm(k),t:((C.postTitles||{})[k]||{})[hk(d)]||''})));
   const anns=d=>[...(SRC.doc.pairs||[]).filter(p=>p[3]===d).map(p=>({n:nm(p[0]),t:p[4]==='인턴'?'인턴 서류 발표':'서류 발표'})),...(SRC.apt.pairs||[]).filter(p=>p[3]===d).map(p=>({n:nm(p[0]),t:'인적성 결과 발표'}))];
   const up=(C.upcoming||[]).filter(u=>u.s>TODAY&&!((SRC.doc.postings[u.key]||{})[u.hk])).map(u=>({n:nm(u.key),t:md(u.s)+' 시작 예정'+(u.t?' · '+u.t:'')}));
   const pick=f=>({d:D,a:f(D)});return {D,P,HL,RL,st:pick(starts),dl:{d:D,a:dls(D)},an:pick(anns),up}})();
 const tdN=[[TD.st.a.length,'새 공고 '],[TD.dl.a.length,'마감 '],[TD.an.a.length,'발표 '],[TD.up.length,'열릴 예정 ']].filter(x=>x[0]).map(x=>x[1]+x[0]+'건').join(' · ');
 $('upd-sum').textContent=`${TD.HL} · ${tdN||'새 소식 없음'}  |  `+WKL+' '+([[cnt('added'),'새로 검색 가능한 회사 ','곳'],[cnt('posting')+cnt('apt'),'마감일·일정 추가 ','건'],[cnt('result'),'발표 확인 ','건']].filter(x=>x[0]).map(x=>x[1]+x[0]+x[2]).join(' · ')||'변경 없음');
 const LAST=Object.values(co).flat().reduce((m,x)=>x.at&&x.at>m?x.at:m,''),FIRST=Object.values(co).flat().reduce((m,x)=>x.at&&x.at<m?x.at:m,'9999'),MULTI=!!LAST,nNew=MULTI?Object.values(co).flat().filter(x=>x.at===LAST).length:0;
 const coHTML=LBL.filter(([k])=>cnt(k)).map(([k,l,h])=>{const G={};co[k].forEach(x=>{(G[x.at||'']=G[x.at||'']||[]).push(x)});const ds=Object.keys(G).sort().reverse();return `<div class="nrow"><div class="nlab">${l}${h?`<small>${h}</small>`:''}</div><div class="ngrp">${ds.map(d=>{const nw=MULTI&&d===LAST;return `<div class="nday"><span class="ndl${nw?' new':''}">${nw?'NEW · ':''}${d?md(d):''}</span><div class="nchips">${G[d].map(x=>`<span class="nchip${nw?' new':''}"><b>${esc(x.n)}</b>${x.d?`<small>${esc(x.d)}</small>`:''}</span>`).join('')}</div></div>`}).join('')}</div></div>`}).join('');
 const tdRow=(l,o,hint)=>`<div class="nrow"><div class="nlab">${l}${hint?`<small>${hint}</small>`:''}</div><div class="nchips">${o.a.length?o.a.map(x=>`<span class="nchip"><b>${esc(x.n)}</b>${x.t?`<small>${esc(x.t)}</small>`:''}</span>`).join(''):'<span class="nnone">없음</span>'}</div></div>`;
 // 관리자 수정 내역: 데이터 순서와 상관없이 최신 버전(주)이 먼저
 const DEVS=()=>[...(C.devlog||[])].sort((x,y)=>(x.wk<y.wk?1:-1));
 const tdHTML=`<div class="nsec tdsec"><h3>${TD.HL} <small>공고 시작·마감·발표가 실제로 일어난 날 기준 · 발표는 매 영업일 저녁 8시경 갱신 후 반영</small></h3>${tdRow(TD.RL+' 시작된 공고',TD.st,'')}${tdRow(TD.RL+' 마감',TD.dl,'')}${tdRow(TD.RL+' 발표 완료',TD.an,'')}${TD.up.length?tdRow('곧 열릴 공고',{a:TD.up},'마감일이 확인되면 바로 예측'):''}</div>`;
 $('upd-list').innerHTML=tdHTML+`<div class="nsec"><h3>회사 소식 <small>${WKL} ${(()=>{const F=md(FIRST<'9999'?FIRST:(N.week||C.asof)),L2=md(LAST||N.week||C.asof);return F===L2?F:F+'~'+L2})()} 갱신분${MULTI?` · <b class="newtxt">NEW</b> = ${md(LAST)}에 새로 추가된 ${nNew}건`:''} · 관심 회사가 없으면 검색 후 요청해 주세요</small></h3>${coHTML||'<div class="nnone">'+WKL+' 회사 관련 변경 없음</div>'}</div>`
  +((N.other||[]).length?`<div class="nsec"><h3>기타 변경</h3><ul>${N.other.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`:'')
  ;if($('devbox'))$('devbox').innerHTML=((C.devlog||[]).length?`<div class="nsec devlog"><p class="devh"><small>최신 ${esc(DEVS()[0].v)} 버전 · 버전을 누르면 그 주의 수정 내역이 펼쳐집니다</small></p><div class="vers">${DEVS().map(e=>`<button type="button" class="verb" data-v="${esc(e.v)}" aria-expanded="false">${esc(e.v)}</button>`).join('')}</div><div id="verpanel" hidden></div></div>`:'')}
 document.querySelectorAll('.verb').forEach(bt=>bt.onclick=()=>{const e=C.devlog.find(x=>x.v===bt.dataset.v),pn=$('verpanel'),on=bt.getAttribute('aria-expanded')==='true';document.querySelectorAll('.verb').forEach(x=>x.setAttribute('aria-expanded','false'));if(on){pn.hidden=true;return}bt.setAttribute('aria-expanded','true');const mo=pd(e.wk),su=iso(mo.getTime()+6*DAY),d=new Date(mo.getTime());d.setUTCDate(d.getUTCDate()+3);const y=d.getUTCFullYear(),w=Math.ceil(((d-Date.UTC(y,0,1))/DAY+1)/7);pn.innerHTML=`<div class="verh"><b>${esc(e.v)}</b> · ${y}년 ${w}주차 (${md(e.wk)}~${md(su)})</div><ul>${e.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`;pn.hidden=false});

function scroller(w,sel){const k=w.querySelector(sel),up=()=>{w.classList.toggle('l',k.scrollLeft>4);w.classList.toggle('r',k.scrollLeft+k.clientWidth<k.scrollWidth-4)};
  const t=k.querySelector('.cw.top');if(t&&t.offsetLeft+t.offsetWidth>k.clientWidth)k.scrollLeft=t.offsetLeft-(k.clientWidth-t.offsetWidth)/2;
  k.addEventListener('scroll',up,{passive:true});w.querySelector('.lf').onclick=()=>k.scrollBy({left:-k.clientWidth*.7,behavior:'smooth'});w.querySelector('.rt').onclick=()=>k.scrollBy({left:k.clientWidth*.7,behavior:'smooth'});up()}
window.addEventListener('resize',()=>document.querySelectorAll('.hot .cwkw').forEach(w=>{const k=w.querySelector('.hotl');w.classList.toggle('l',k.scrollLeft>4);w.classList.toggle('r',k.scrollLeft+k.clientWidth<k.scrollWidth-4)}));
function renderHot(){const t0=pd(TODAY),nowW=iso(t0.getTime()-((t0.getUTCDay()+6)%7)*DAY),nxW=iso(pd(nowW).getTime()+7*DAY);const seen=new Set(),L=[];
  const HL=t0.getUTCFullYear()+' '+(t0.getUTCMonth()<6?'상반기':'하반기');
  C.companies.forEach(c=>{if(seen.has(c.key))return;seen.add(c.key);const nm=c.official.includes(c.name)?c.name:c.official[0];
    const qs=[{post:'',tl:''}].concat(MODE==='doc'?(c.trk||[]).filter(t=>t.mode==='predict'&&t.key&&t.id!=='공채'&&t.id!=='인턴').map(t=>({post:HL+' '+(t.label||t.id),tl:t.label||t.id})):[]);
    qs.forEach(q=>{let r;try{r=evaluate({co:nm,post:q.post,dl:''})}catch(e){return}if(!r||r.type!=='pred')return;
    const d1=r.top[0][0],w1=wkOf(d1);if(w1!==nowW&&w1!==nxW)return;L.push({r,d1,w:w1,p:r.weeks[w1]||0,post:q.post,tl:q.tl,fav:isFav(r.label),inr:rows.some(x=>x.key===r.key)})})});
  L.sort((a,b)=>(b.fav-a.fav)||(a.d1<b.d1?-1:a.d1>b.d1?1:0)||(b.r.top[0][1]-a.r.top[0][1]));$('hot-ev').textContent=MODE==='apt'?'인적성 결과':'서류 발표';
  $('hotl').innerHTML=L.length?`<div class="cwkw"><button type="button" class="cwa lf" aria-label="이전 회사 보기">◀</button><div class="hotl">${L.map((x,i)=>`<button type="button" class="hc${x.fav?' fav':''}${x.inr?' in':''}" data-h="${i}"><b>${esc(x.r.label)}${x.tl?' · '+esc(x.tl):''}</b>${x.d1===todayKST()?'<span class="tdb">오늘</span>':x.d1===tomKST()?'<span class="tmb">내일</span>':''}${x.inr?'<span class="inb">✓ 표에 있음</span>':''}</button>`).join('')}</div><button type="button" class="cwa rt" aria-label="다음 회사 보기">▶</button></div>`:`<div class="hotnone">1순위 날이 이번 주·다음 주인 등록 공고가 없습니다. 위에서 직접 검색해 보세요.</div>`;
  $('hotl').querySelectorAll('.cwkw').forEach(w=>scroller(w,'.hotl'));$('hotl').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{const x=L[+b.dataset.h];if(rows.some(y=>y.key===x.r.key)){rows=rows.filter(y=>y.key!==x.r.key);save();render();renderHot();$('status').hidden=true;return}NOJUMP=true;add({co:x.r.label,post:x.post||'',dl:''});NOJUMP=false;renderHot()})}
if($('limmore'))$('limmore').onclick=()=>{const a=$('limmore').closest('.limits'),o=!a.classList.contains('open');a.classList.toggle('open',o);$('limmore').setAttribute('aria-expanded',String(o));$('limmore').textContent=o?'접기':'나머지 안내 4개 더 보기'};
function dlSync(){$('q-dl-x').hidden=!$('q-dl').value;$('q-dl').closest('.dlw').classList.toggle('has',!!$('q-dl').value)}
function setDl(v){$('q-dl').value=v;dlSync();if(v)$('f').classList.add('more')}
$('q-dl').addEventListener('input',dlSync);$('q-dl').addEventListener('change',dlSync);$('q-dl-x').onclick=()=>{setDl('');$('q-dl').focus()};
const FINE=window.matchMedia&&window.matchMedia('(pointer:fine)').matches;let DP=null;
function closeDP(){if(DP){DP.el.remove();DP=null}}
function openDP(inp){closeDP();const HOLS=new Set(MD.hol),v=inp.value||TODAY;let y=+v.slice(0,4),m=+v.slice(5,7)-1;const el=document.createElement('div');el.className='dp';el.setAttribute('role','dialog');el.setAttribute('aria-label','날짜 선택');document.body.appendChild(el);DP={el,inp};
  const draw=()=>{const st=new Date(Date.UTC(y,m,1)),off=st.getUTCDay(),dim=new Date(Date.UTC(y,m+1,0)).getUTCDate();let g='일월화수목금토'.split('').map(w=>`<span>${w}</span>`).join('');for(let i=0;i<off;i++)g+='<span></span>';
    for(let d=1;d<=dim;d++){const s=iso(Date.UTC(y,m,d)),wd=(off+d-1)%7;g+=`<button type="button" data-d="${s}" class="${wd===0||wd===6?'we':''}${HOLS.has(s)?' hol':''}${s===TODAY?' td':''}${s===inp.value?' sel':''}">${d}</button>`}
    el.innerHTML=`<div class="dph"><button type="button" data-m="-1" aria-label="이전 달">◀</button><span class="dpym"><select data-sy aria-label="연도">${(()=>{const TY=+TODAY.slice(0,4),a=[];for(let k=Math.max(TY+1,y);k>=Math.min(2024,y);k--)a.push(k);return a.map(k=>`<option value="${k}"${k===y?' selected':''}>${k}년</option>`).join('')})()}</select><select data-sm aria-label="월">${Array.from({length:12},(_,k)=>`<option value="${k}"${k===m?' selected':''}>${k+1}월</option>`).join('')}</select></span><button type="button" data-m="1" aria-label="다음 달">▶</button></div><div class="dpg">${g}</div><div class="dpf"><button type="button" data-t>오늘</button><button type="button" class="dpc" data-c>날짜 지우기</button><button type="button" data-x>닫기</button></div>`;
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=e=>{e.stopPropagation();m+=+b.dataset.m;if(m<0){m=11;y--}if(m>11){m=0;y++}draw()});el.querySelector('[data-sy]').onchange=e=>{y=+e.target.value;draw()};el.querySelector('[data-sm]').onchange=e=>{m=+e.target.value;draw()};
    const pick=val=>{inp.value=val;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));closeDP();inp.focus()};
    el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>pick(b.dataset.d));el.querySelector('[data-t]').onclick=()=>pick(TODAY);el.querySelector('[data-c]').onclick=()=>pick('');el.querySelector('[data-x]').onclick=()=>closeDP()};
  draw();const r=inp.getBoundingClientRect();el.style.left=Math.max(8,Math.min(r.left+window.scrollX,window.scrollX+window.innerWidth-el.offsetWidth-8))+'px';el.style.top=(r.bottom+window.scrollY+6)+'px'}
function attachDP(inp){if(!FINE||!inp||inp._dp)return;inp._dp=1;inp.addEventListener('click',e=>{e.preventDefault();if(DP&&DP.inp===inp){closeDP();return}openDP(inp)})}
attachDP($('q-dl'));
document.addEventListener('mousedown',e=>{if(DP&&!DP.el.contains(e.target)&&e.target!==DP.inp)closeDP()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&DP){const i=DP.inp;closeDP();i.focus()}});

function MD_APT_KEYS(){return SRC.apt.pairs.map(p=>p[0])}
function applyModeUI(){const apt=MODE==='apt',IM=MODE==='int';document.body.classList.toggle('m-apt',apt);document.body.classList.toggle('m-int',IM);['q-co','q-post','q-dl'].forEach(id=>{const x=$(id);if(x)x.disabled=IM});document.querySelectorAll('#f button,.examples button').forEach(x=>x.disabled=IM);document.querySelectorAll('.apton').forEach(e=>e.hidden=!apt);document.querySelectorAll('.apoff').forEach(e=>e.hidden=apt);document.querySelectorAll('.modes [data-mode]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.mode===MODE)));
  $('h-ev').textContent=IM?'면접 결과':apt?'인적성 결과':'서류 발표';$('dl-lab').textContent=LB().dl;$('dl-hint').innerHTML=apt?'비워도 됨 · 본인 응시일 아닌 전체 일정 기준':'비워도 됨 · 등록된 마감일 자동 적용';$('sort-dl').textContent=IM?'직전 발표 빠른 순':apt?'종료일 빠른 순':'마감 빠른 순';$('tbl-h').textContent='내가 찾아본 공고';
  $('demobox').hidden=true;$('demobox').innerHTML='<b>베타</b> · 인적성 결과 기록은 아직 '+new Set((MD_APT_KEYS())).size+'개사 '+(SRC.apt.pairs.length)+'회뿐입니다. 기록이 없는 회사는 다른 회사 패턴으로만 추정하므로 참고용으로만 보세요. 매주 결과가 쌓이면 정확도가 올라갑니다.';$('modehint').textContent=IM?'면접 결과는 지원자 커뮤니티에 거의 공유되지 않아 대부분 회사의 발표 기록이 3회 미만입니다. 그래서 검색 예측은 제공하지 않고, 면접 단계 중 하나라도 기록이 3회 이상인 회사만 참고용으로 보여 줍니다. 기록이 모자란 단계는 「예측 불가」로 표시합니다 (직전 단계 발표일 기준)':apt?'인적성 종료일(본인 응시일이 아닌 전체 일정 기준)로 결과 발표일을 예측합니다 (신입 공채, 기록 있는 회사만)':'서류 마감일 기준으로 서류 결과 발표일을 예측합니다';}
function setMode(m){if(m===MODE)return;MODE=m;try{localStorage.setItem('sf-mode',MODE)}catch(e){}
  applyMode();applyModeUI();restore();applySort();$('status').hidden=true;setDl('');if(MODE!=='int'){computeBT();buildList()}render();renderHot()}
document.querySelectorAll('.modes [data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
applyModeUI();
applySort();render();renderHot();
})();

function drawHow(){const root=document.getElementById('howto');if(!root||root.dataset.done)return;let Q,hist;try{Q=MDOC.partsV2('현대차','2026-09-14');hist=MDOC.history('현대차').filter(t=>t.b<'2026-09-14')}catch(e){return}const S={date:b=>MDOC.addBd('2026-09-14',b),fin:Q.fin};
  const C={hi:'#2f6bff',lo:'#b9cdfd',old:'#c4c9d4',mk:'#ff6a3d',grid:'#e7e9ef',ax:'#667085',vl:'#475467'};
  const esc=t=>String(t).replace(/</g,'&lt;');
  function bars(box,labels,series,o={}){const W=Math.max(280,Math.min(640,box.clientWidth||600)),top=(o.top||18)+(o.mark!=null&&!o.band?12:0),XT=o.xt?16:0,H=(o.h||150)+(o.mark!=null&&!o.band?12:0)+XT,bot=30+XT,l=6,r=6,ph=H-top-bot;
    let mx=0;if(o.stack){labels.forEach((_,i)=>mx=Math.max(mx,series.reduce((a,se)=>a+(se.v[i]||0),0)))}else series.forEach(s=>s.v.forEach(v=>mx=Math.max(mx,v)));if(o.mx)mx=o.mx;const n=labels.length,bw=(W-l-r)/n,k=o.stack?1:series.length,gw=(bw-6)/k,base=labels.map(()=>0);
    let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria||'')}">`;
    let BL='';if(o.band)o.band.forEach(([a,b,t])=>{const x=l+a*bw,w=(b-a+1)*bw,bg=t.hi?'#dfe8ff':'#eef0f4';s+=`<rect x="${x+1.5}" y="${top-14}" width="${w-3}" height="${ph+14}" rx="6" fill="${bg}"/>`;BL+=`<text class="vl" x="${x+w/2}" y="${top-3}" text-anchor="middle" font-weight="${t.hi?700:400}" paint-order="stroke" stroke="${bg}" stroke-width="5" stroke-linejoin="round">${esc(t.t)}</text>`});
    if(o.shade){const hz='hz'+Math.random().toString(36).slice(2,7);s+=`<defs><pattern id="${hz}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#98a2b3" stroke-width="1.6"/></pattern></defs>`;
      (Array.isArray(o.shade[0])?o.shade:[o.shade]).forEach(([a,b,t])=>{const x=l+a*bw,w=(b-a+1)*bw;s+=`<rect x="${x+1.5}" y="${top-14}" width="${w-3}" height="${ph+14}" rx="6" fill="url(#${hz})" opacity=".55"/>`;if(t)BL+=`<text class="vl" x="${x+w/2}" y="${top+14}" text-anchor="middle" font-weight="700" paint-order="stroke" stroke="#eef0f4" stroke-width="5" stroke-linejoin="round">${esc(t)}</text>`})}
    s+=BL;
    s+=`<line x1="${l}" x2="${W-r}" y1="${top+ph}" y2="${top+ph}" stroke="${C.grid}"/>`;
    
    let LB='';const HB=i=>{const B=(o.band||[]).find(([a,b])=>i>=a&&i<=b);return B?(B[2].hi?'#dfe8ff':'#eef0f4'):'#f8fafd'};series.forEach((se,j)=>{const pk=Math.max(...se.v);se.v.forEach((v,i)=>{if(v<=0)return;const hh=v/mx*ph*(o.band?0.8:1),x=l+i*bw+3+(o.stack?0:j*gw),b0=o.stack?base[i]/mx*ph*(o.band?0.8:1):0;if(o.stack)base[i]+=v;const col=se.c||(v===pk?C.hi:C.lo);
      s+=`<rect x="${x}" y="${top+ph-hh-b0}" width="${gw-(k>1?1:0)}" height="${Math.max(hh,1)}" rx="3" fill="${col}"><title>${esc(se.n?se.n+' · ':'')}${esc(labels[i])} · ${o.fmt?o.fmt(v):(v*100).toFixed(1)+'%'}</title></rect>`;
      if(o.stack)return;const lv=o.stack?base[i]:v;if(((o.lab&&Math.round(lv*100)>=1)||lv>=0.05)&&(k===1||j===k-1))LB+=`<text class="vl" x="${x+gw/2}" y="${top+ph-hh-b0-3}" text-anchor="middle" paint-order="stroke" stroke="${HB(i)}" stroke-width="4" stroke-linejoin="round">${o.fmt?o.fmt(lv):Math.round(lv*100)}</text>`})});
    if(o.stack)base.forEach((t,i)=>{if((o.lab&&Math.round(t*100)>=1)||t>=0.05){const x=l+i*bw+3,hh=t/mx*ph*(o.band?0.8:1);LB+=`<text class="vl" x="${x+gw/2}" y="${top+ph-hh-3}" text-anchor="middle" paint-order="stroke" stroke="${HB(i)}" stroke-width="4" stroke-linejoin="round">${o.fmt?o.fmt(t):Math.round(t*100)}</text>`}});
    if(o.mark!=null){const x=l+o.mark*bw+bw/2,ly=o.band?top-20:12;s+=`<line x1="${x}" x2="${x}" y1="${ly+3}" y2="${top+ph}" stroke="${C.mk}" stroke-width="1.5" stroke-dasharray="4 3"/><text class="vl" x="${x}" y="${ly}" text-anchor="middle" style="fill:${C.mk}" font-weight="700">${esc(o.markT||'')}</text>`}
    if(o.line){const [a,b]=o.line;const y=v=>top+ph-v/mx*ph;s+=`<line x1="${l+bw/2}" x2="${l+(n-1)*bw+bw/2}" y1="${y(a)}" y2="${y(b)}" stroke="#1b2130" stroke-width="1.5" stroke-dasharray="5 4"/>`}
    if(o.gap){const x=l+o.gap[0]*bw,gc=o.gap[2],gy=gc&&o.band?top-20:o.gapUp?top-17:top+12;s+=`<line x1="${x}" x2="${x}" y1="${gc&&(o.band||o.gapUp)?gy+3:top}" y2="${gc?top+ph:top+ph+4}" stroke="${gc||'#98a2b3'}" stroke-width="${gc?1.5:1}" stroke-dasharray="${gc?'4 3':'2 3'}"/><text class="ax" x="${o.gap[3]==='r'?x+5:x}" y="${gy}" text-anchor="${o.gap[3]==='r'?'start':'middle'}"${gc?` style="fill:${gc}" font-weight="700" paint-order="stroke" stroke="#f8fafd" stroke-width="4" stroke-linejoin="round"`:''}>${esc(o.gap[1])}</text>`}
    s+=LB;
    labels.forEach((t,i)=>s+=`<text class="ax" x="${l+i*bw+bw/2}" y="${H-12-XT}" text-anchor="middle">${esc(t)}</text>`);if(o.xt)s+=`<text class="ax" x="${(W)/2}" y="${H-5}" text-anchor="middle" font-weight="700">${esc(o.xt)} →</text>`;
    let lg='';if(series.length>1||o.legend)lg='<div class="hlg">'+series.map(se=>`<span><i style="background:${se.c}"></i>${esc(se.n)}</span>`).join('')+'</div>';
    box.innerHTML=lg+s+'</svg>'+(o.cap?`<p class="hcap">${o.cap}</p>`:'')}
  const nar=(root.clientWidth||600)<560;const A='2026-10-02';const K=[];for(let b=nar?6:4;b<=(nar?19:21);b++)K.push(b);const kl=K.map(b=>nar?String(b):b+'일');const g=m=>K.map(b=>m.get(b)||0);const act=K.indexOf(12);
  const slot=i=>root.querySelector(`.hfig[data-f="${i}"]`)||document.createElement('div');
  const R=hist.map(t=>t.r),Y=hist.map(t=>t.bd),n=Y.length;let Z=0;const wt=Y.map((y,i)=>Math.pow(0.5,(n-1-i)/4));wt.forEach(v=>Z+=v);const raw0=new Map();Y.forEach((y,i)=>raw0.set(y,(raw0.get(y)||0)+wt[i]/Z));
  const MK={mark:act,markT:'실제 12일'};
  function lineC(box,lab,Y,o={}){const W=Math.max(280,Math.min(640,box.clientWidth||600)),H=176,t=24,bt=46,l=34,r=14,ph=H-t-bt,m=lab.length+(o.next?1:0),all=Y.concat(o.next?[o.next.v]:[],o.path||[],o.pnext!=null?[o.pnext]:[]),lo=Math.min(...all)-3,hi=Math.max(...all)+3,X=i=>l+(W-l-r)*(i+.5)/m,yv=v=>t+ph-(v-lo)/(hi-lo)*ph,TC='#0f766e';
    let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria||'')}">`;s+=`<text class="ax" x="4" y="12" font-weight="700">↑ 간격 (마감 → 발표, 영업일)</text><text class="ax" x="${W/2}" y="${H-5}" text-anchor="middle" font-weight="700">회차 →</text>`;
    [10,15,20,25,30].filter(v=>v>lo&&v<hi).forEach(v=>s+=`<line x1="${l}" x2="${W-r}" y1="${yv(v)}" y2="${yv(v)}" stroke="${C.grid}" stroke-dasharray="2 3"/><text class="ax" x="${l-5}" y="${yv(v)+4}" text-anchor="end">${v}일</text>`);
    if(o.tr){const [a,b,i0]=o.tr,i1=m-1;s+=`<line x1="${X(i0)}" x2="${X(i1)}" y1="${yv(a+b*i0)}" y2="${yv(a+b*i1)}" stroke="#1b2130" stroke-width="1.5" stroke-dasharray="6 4"/><text class="vl" x="${X(i0)}" y="${yv(a+b*i0)+16}" fill="#1b2130">${esc(o.trT||'')}</text>`}
    if(o.path){const PC='#1b2130',pts=o.path.map((v,i)=>X(i)+','+yv(v));if(o.pnext!=null)pts.push(X(m-1)+','+yv(o.pnext));s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${PC}" stroke-width="1.5" stroke-dasharray="6 4"/>`;o.path.forEach((v,i)=>s+=`<rect x="${X(i)-3.5}" y="${yv(v)-3.5}" width="7" height="7" fill="${PC}"/><text class="vl" x="${X(i)}" y="${Y[i]>=v?yv(v)+16:yv(v)-9}" text-anchor="middle" style="fill:${PC}" paint-order="stroke" stroke="#f8fafd" stroke-width="4" stroke-linejoin="round">${v.toFixed(1)}</text>`);if(o.pnext!=null)s+=`<rect x="${X(m-1)-4.5}" y="${yv(o.pnext)-4.5}" width="9" height="9" fill="#fff" stroke="${PC}" stroke-width="2"/><text class="vl" x="${X(m-1)}" y="${yv(o.pnext)-(o.next?14:10)}" text-anchor="middle" style="fill:${PC}" font-weight="700" paint-order="stroke" stroke="#f8fafd" stroke-width="4" stroke-linejoin="round">예상 ${o.pnext.toFixed(1)}</text>`}
    s+=`<polyline points="${Y.map((v,i)=>X(i)+','+yv(v)).join(' ')}" fill="none" stroke="${TC}" stroke-width="2"/>`;
    Y.forEach((v,i)=>s+=`<circle cx="${X(i)}" cy="${yv(v)}" r="5" fill="#fff" stroke="${TC}" stroke-width="2.5"/><text class="vl" x="${X(i)}" y="${!o.path||v>=o.path[i]?yv(v)-10:yv(v)+18}" text-anchor="middle" fill="${TC}" font-weight="700">${v}일</text><text class="ax" x="${X(i)}" y="${H-28}" text-anchor="middle">${esc(lab[i])}</text>`);
    if(o.next){const i=m-1;s+=`<circle cx="${X(i)}" cy="${yv(o.next.v)}" r="5" fill="${C.mk}"/><text class="vl" x="${X(i)}" y="${yv(o.next.v)+(o.pnext!=null?22:-10)}" text-anchor="middle" style="fill:${C.mk}" font-weight="700" paint-order="stroke" stroke="#f8fafd" stroke-width="4" stroke-linejoin="round">${esc(o.next.t)}</text><text class="ax" x="${X(i)}" y="${H-28}" text-anchor="middle" fill="#c2410c">${esc(o.next.l)}</text>`}
    box.innerHTML=s+'</svg>'+(o.cap?`<p class="hcap">${o.cap}</p>`:'')}
  lineC(slot(1),R,Y,{aria:'회차별 간격',cap:'확률이 아니라 <b>실제로 걸린 영업일 수</b>입니다(회차별 서류 마감 → 발표). 대부분 9~15일 사이에서 오르내립니다. 3단계부터의 막대그래프는 확률(%)입니다.'});
  lineC(slot('L'),R,Y,{path:Q.path,pnext:Q.mu,next:{v:12,t:'실제 12일',l:'26H2'},aria:'회차별 간격과 수준 추정',cap:'초록 동그라미는 실제 간격, 검은 네모와 점선은 그 회차까지 본 뒤의 「지금 수준」입니다. 수준은 새 기록 쪽으로 절반씩만 옮겨 가, 튄 회차(20H2 18일, 24H1 15일)에 한 번에 끌려가지 않으면서도 최근 흐름을 따라갑니다. 마지막 수준에 추세를 더한 12.9일이 이번 회차의 예상이고, 실제는 12일이었습니다.'});
  {const box=slot('E');box.innerHTML='<div></div><div></div><div></div>';const ER=[];for(let e=-8;e<=8;e++)ER.push(e);const cnt=new Map();Q.R.forEach(x=>{const k=Math.max(-8,Math.min(8,Math.round(x.e)));cnt.set(k,(cnt.get(k)||0)+1/Q.R.length)});
    // 본문 예시 숫자도 같은 계산에서(12/1: 본문 229개 고정 vs 그림 232개로 어긋났음)
    const QP={n:Q.R.length,p1:Math.round(100*Q.R.filter(x=>Math.abs(Math.round(x.e))<=1).length/Q.R.length),p3:Math.round(100*Q.R.filter(x=>Math.abs(Math.round(x.e))<=3).length/Q.R.length)};document.querySelectorAll('[data-qp]').forEach(el=>el.textContent=QP[el.dataset.qp]);
    bars(box.children[0],ER.map(e=>(e>0?'+':'')+e),[{v:ER.map(e=>cnt.get(e)||0)}],{lab:true,top:36,gapUp:1,xt:'빗나간 폭 (영업일, 실제 − 예상)',gap:[ER.indexOf(0)+.5,'0 = 예상대로','#475467','r'],aria:'빗나간 폭 분포',cap:`① 모든 회사의 과거 회차를 2단계 방법으로 예측했을 때 실제가 빗나간 폭 ${Q.R.length}개의 분포(%)입니다. 왼쪽은 예상보다 빨랐던 경우, 오른쪽은 늦었던 경우이고 ±8일 밖은 양 끝 칸에 모았습니다. −1~+1일이 ${QP.p1}%, −3~+3일이 ${QP.p3}%입니다.`});
    const mi=(Q.mu-K[0])+.5,OC='#f0a35e',pa=new Map(),po=new Map(),nA=Q.R.length,nO=Q.own.length;Q.R.forEach(x=>{const k=Math.round(Q.mu+x.e);pa.set(k,(pa.get(k)||0)+(1-Q.wo)/nA)});Q.own.forEach(x=>{const k=Math.round(Q.mu+x.e);po.set(k,(po.get(k)||0)+Q.wo/nO)});
    let M3=0;K.forEach(b=>M3=Math.max(M3,(pa.get(b)||0)+(po.get(b)||0),Q.struct.get(b)||0));
    bars(box.children[1],kl,[{n:`모든 회사의 빗나간 폭 × ${Math.round((1-Q.wo)*100)}%`,v:g(pa),c:C.hi},{n:`현대차 자신의 빗나간 폭 × ${Math.round(Q.wo*100)}%`,v:g(po),c:OC}],{...MK,stack:true,mx:M3,lab:true,top:36,gapUp:1,xt:'마감 후 영업일 수',gap:[mi,'예상 '+Q.mu.toFixed(1)+'일','#1b2130','r'],aria:'예상에 빗나간 폭을 얹은 결과',cap:`② ①의 빗나간 폭을 예상 ${Q.mu.toFixed(1)}일에 하나씩 더해 그 간격 칸에 쌓은 것입니다(예: −0.9일 빗나간 기록 → 12.9 − 0.9 = 12일 칸). 자기 회사 빗나간 폭 ${nO}개는 합쳐서 ${Math.round(Q.wo*100)}%(주황), 모든 회사 ${nA}개는 합쳐서 ${Math.round((1-Q.wo)*100)}%만큼 반영합니다. 소수점 간격은 가장 가까운 날 칸에 넣어 보여 주며, 그래서 막대가 들쭉날쭉합니다.`});
    bars(box.children[2],kl,[{v:g(Q.struct)}],{...MK,mx:M3,lab:true,top:36,gapUp:1,xt:'마감 후 영업일 수',gap:[mi,'예상 '+Q.mu.toFixed(1)+'일','#1b2130','r'],aria:'앞뒤로 번진 간격별 확률',cap:'③ ②의 값 하나하나를 칸 하나에 몰지 않고 앞뒤 날짜로 조금씩(표준편차 1.5일) 나눠 얹은 간격별 확률(%)입니다. 들쭉날쭉하던 막대가 12일(10.6%)을 꼭대기로 한 매끈한 언덕 하나가 됩니다.'})}
  {const box=slot('X');box.innerHTML='<div></div><div></div><div></div>';const sP=new Map(),oP=new Map();Q.struct.forEach((v,b)=>sP.set(b,v*(1-Q.w)));Q.shape.forEach((v,b)=>oP.set(b,v*Q.w));let M4=0;K.forEach(b=>M4=Math.max(M4,(Q.fin.get(b)||0),(Q.shape.get(b)||0)*Q.w));const OC='#f0a35e',pw=Math.round((1-Q.w)*100),qw=100-pw;
    bars(box.children[0],kl,[{n:`3단계 분포 × ${pw}%`,v:g(sP),c:C.hi}],{...MK,mx:M4,lab:true,legend:true,xt:'마감 후 영업일 수',aria:'3단계 몫',cap:`① 3단계 분포에 ${pw}%를 곱합니다. 12일 10.6% → ${((Q.struct.get(12)||0)*(1-Q.w)*100).toFixed(1)}%처럼 모든 막대가 ${(1-Q.w).toFixed(2)}배가 됩니다.`});
    bars(box.children[1],kl,[{n:`회사 고유 모양 × ${qw}%`,v:g(oP),c:OC}],{...MK,mx:M4,lab:true,legend:true,xt:'마감 후 영업일 수',aria:'회사 모양 몫',cap:`② 이 회사 간격 13회(인턴 1회 포함)를 최근일수록 크게 두고 앞뒤로 조금 번지게 한 분포에 ${qw}%를 곱합니다. 오래된 기록도 꽤 반영돼 10~12일(특히 11일) 근처가 가장 높습니다.`});
    bars(box.children[2],kl,[{n:'① 3단계 몫',v:g(sP),c:C.hi},{n:'② 회사 모양 몫',v:g(oP),c:OC}],{...MK,stack:true,mx:M4,lab:true,xt:'마감 후 영업일 수',aria:'합친 결과',cap:`③ ①과 ②를 날짜마다 더한 최종 분포입니다(막대 위 숫자 = 합계 %). 10~14일이 11~13%대로 고르게 높은 넓은 언덕이 되고, 실제 12일은 ${((Q.fin.get(12)||0)*100).toFixed(1)}%입니다.`})}
  const D=[];for(let b=nar?5:4;b<=(nar?17:20);b++)D.push(b);const dl=D.map((b,i)=>{const d=S.date(b),p=i?S.date(D[i-1]):'';return (!i||p.slice(5,7)!==d.slice(5,7))?(+d.slice(5,7))+'/'+(+d.slice(8)):String(+d.slice(8))});
  const wkOf=d=>{const t=new Date(d+'T00:00:00Z'),w=(t.getUTCDay()+6)%7;return new Date(t-w*864e5).toISOString().slice(0,10)};
  const wk={};D.forEach((b,i)=>{const k=wkOf(S.date(b));(wk[k]=wk[k]||[]).push(i)});
  const wsum={};S.fin.forEach((v,b)=>{const k=wkOf(S.date(b));wsum[k]=(wsum[k]||0)+v});
  const topw=Object.keys(wsum).reduce((a,b)=>wsum[a]>wsum[b]?a:b);
  const band=Object.entries(wk).map(([k,ix])=>[ix[0],ix[ix.length-1],{t:ix.length<2?'':nar||ix.length<3?`${((wsum[k]||0)*100).toFixed(1)}%`:`${+k.slice(5,7)}/${+k.slice(8)}주 ${((wsum[k]||0)*100).toFixed(1)}%`,hi:k===topw}]);
  const gi=D.findIndex(b=>S.date(b)==='2026-09-28');
  bars(slot(7),dl,[{v:D.map(b=>S.fin.get(b)||0)}],{h:170,xt:'발표 날짜 (주말·공휴일 제외)',gap:gi>0?[gi,'추석']:null,mark:D.findIndex(b=>S.date(b)===A),markT:'실제 발표',aria:'날짜로 옮긴 확률',cap:'4단계까지의 간격별 확률을 날짜에 그대로 옮긴 것입니다(%). 9/23 다음이 바로 9/28, 10/2 다음이 10/6인 건 추석 연휴(9/24~25)와 개천절 대체공휴일(10/5)·주말이 빠지기 때문입니다.'});
  {const F=new Map(MDOC.predict('현대차','2026-09-14').days),fs={};D.forEach(b=>{const d=S.date(b),k=wkOf(d);fs[k]=(fs[k]||0)});F.forEach((v,d)=>{const k=wkOf(d);fs[k]=(fs[k]||0)+v});const tw2=Object.keys(fs).reduce((a,b)=>fs[a]>fs[b]?a:b);
    const band2=Object.entries(wk).map(([k,ix])=>[ix[0],ix[ix.length-1],{t:ix.length<2?'':nar||ix.length<3?`${((fs[k]||0)*100).toFixed(1)}%`:`${+k.slice(5,7)}/${+k.slice(8)}주 ${((fs[k]||0)*100).toFixed(1)}%`,hi:k===tw2}]);
    bars(slot(10),dl,[{v:D.map(b=>F.get(S.date(b))||0)}],{h:200,xt:'발표 날짜 (주말·공휴일 제외)',top:34,band:band2,gap:gi>0?[gi,'추석']:null,mark:D.findIndex(b=>S.date(b)===A),markT:'실제 발표',aria:'날짜별 최종 예측과 주별 합계',cap:'요일 반영까지 마친 날짜별 확률(%)과 위쪽의 주별 합계(진한 칸 = 유력 주). 1순위 날(진한 막대 10/2 금)이 실제 발표와 정확히 맞았고, 유력 주(9/28주 49.1%)도 맞았습니다.'})}
  {const box=slot(8);if(box){box.innerHTML='<div></div><div></div>';const pr=w=>{MDOC.setW(w);const r=MDOC.predict('현대차','2026-09-14');MDOC.setW(1);return new Map(r.days)};const p0=pr(0),p1=pr(1);
    const ds=[];for(const m of ['2026-09-28','2026-10-05']){const t0=Date.UTC(+m.slice(0,4),+m.slice(5,7)-1,+m.slice(8));for(let i=0;i<5;i++)ds.push(new Date(t0+i*864e5).toISOString().slice(0,10))}
    const WD='월화수목금',dlab=ds.map((d,i)=>nar?WD[i%5]:`${+d.slice(5,7)}/${+d.slice(8)}(${WD[i%5]})`);const sum=(p,a,b)=>ds.slice(a,b).reduce((x,d)=>x+(p.get(d)||0),0);
    const band=[[0,4,{t:`9/28주 ${(sum(p1,0,5)*100).toFixed(1)}%`,hi:true}],[5,9,{t:`10/5주 ${(sum(p1,5,10)*100).toFixed(1)}%`,hi:false}]];
    bars(box.children[1],dlab,[{n:'요일 반영 전',v:ds.map(d=>p0.get(d)||0),c:C.old},{n:'요일 반영 후',v:ds.map(d=>p1.get(d)||0),c:C.hi}],{h:190,top:34,band,lab:true,xt:'발표 날짜',mark:ds.indexOf(A),markT:'실제 발표',aria:'요일 반영 전후 날짜별 확률',cap:'위 적용 비율대로 같은 주 안에서 다시 나눈 결과입니다(날짜별 확률 %). 위쪽 주별 합계는 반영 전후가 같고, 같은 주 안에서만 비율이 높은 금요일 쪽으로 옮겨 갑니다. 1순위 날이 10/1(목)에서 10/2(금)로 바뀝니다.'});
    const {G,O}=MDOC.wdOf('현대차','2026-09-14'),gz=G.reduce((x,y)=>x+y,0),oz=O.reduce((x,y)=>x+y,0);const mix=G.map((g,i)=>(O[i]+24*(g+1)/(gz+5))/(oz+24));
    bars(box.children[0],WD.split(''),[{n:`현대차그룹`,v:O.map(o=>o/oz),c:'#b9cdfd'},{n:`전체`,v:G.map(g=>g/gz),c:C.old},{n:'적용 비율',v:mix,c:C.hi}],{h:150,lab:true,xt:'발표 요일',aria:'요일별 발표 비율',cap:`요일별 발표 비율(%). 2026 하반기 마감(9/14) 이전 기록 기준입니다. 계열 기록 ${oz}건을 전체 기록 ${gz}건의 분포와 섞어(기록이 적을수록 전체 쪽으로) 적용 비율을 만듭니다. 요일이 고르면 20%씩이고, 그보다 높은 요일의 날짜가 같은 주 안에서 확률을 더 받습니다.`})}}
  {const box=slot(9);if(box){box.innerHTML='<div></div><div></div>';const WD='일월화수목금토';const wk=d=>{const t=Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8)),w=(new Date(t).getUTCDay()+6)%7;return new Date(t-w*864e5).toISOString().slice(0,10)};
    const mkLab=ds=>ds.map(d=>{const t=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8)));return nar?`${+d.slice(8)}`:`${+d.slice(5,7)}/${+d.slice(8)}${ds.length>12?'':`(${WD[t.getUTCDay()]})`}`});
    const grp=ds=>{const g=[];ds.forEach((d,i)=>{const k=wk(d);if(!g.length||g[g.length-1].k!==k)g.push({k,a:i,b:i});else g[g.length-1].b=i});return g};
    const ws=(ds,p,k)=>ds.filter(d=>wk(d)===k).reduce((x,d)=>x+(p.get(d)||0),0);
    const mkBand=(ds,p0,p1)=>{const G=grp(ds),W={};G.forEach(g=>W[g.k]=ws(ds,p1,g.k));const tw=Object.entries(W).sort((x,y)=>y[1]-x[1])[0][0];return G.map(g=>[g.a,g.b,{t:`${nar?'':`${+g.k.slice(5,7)}/${+g.k.slice(8)}주 `}${Math.round(ws(ds,p0,g.k)*100)}→${Math.round(ws(ds,p1,g.k)*100)}%`,hi:g.k===tw}])};
    {const TD='2026-10-01',p0=new Map(MDOC.predict('현대차','2026-09-14','2026-09-14').days);let z=0;p0.forEach((v,d)=>{if(d>TD)z+=v});const p1=new Map();p0.forEach((v,d)=>p1.set(d,d>TD&&z>0?v/z:0));
      const ds=[...p0.keys()].filter(d=>d>='2026-09-28'&&d<='2026-10-16').sort();
      bars(box.children[0],mkLab(ds),[{n:'자르기 전',v:ds.map(d=>p0.get(d)||0),c:C.old},{n:'앞 자른 뒤 (10/1 저녁 기준)',v:ds.map(d=>p1.get(d)||0),c:C.hi}],{h:190,top:34,band:mkBand(ds,p0,p1),lab:true,xt:'발표 날짜 (주말·공휴일 제외)',mark:ds.indexOf('2026-10-02'),markT:'실제 발표',shade:[[0,ds.indexOf(TD),nar?'지난 날':'지난 날 (10/1까지)']],aria:'앞 자르기 전후',cap:'① 앞 자르기 · 현대차 2026 하반기를 10/1 저녁에 다시 계산한 날짜별 확률(%)과 주별 합계(자르기 전→후). 빗금 친 9/28~10/1은 발표 없이 지나가 후보에서 빠지고, 그 확률(약 37%)은 남은 날들에 같은 비율로 나눠집니다. 남은 날 중 10/2(금)가 26.5%로 가장 높아졌고, 실제 발표도 10/2였습니다.'})}
    {const K='포스코',DL='2026-09-16',TD='2026-10-01',p0=new Map(MDOC.predict(K,DL,DL).days),pa=new Map(initPredict(K,DL,'2026H2').days);let z=0;pa.forEach((v,d)=>{if(d>TD)z+=v});const p1=new Map();pa.forEach((v,d)=>p1.set(d,d>TD&&z>0?v/z:0));
      const ds=[...new Set([...p0.keys()])].filter(d=>d>='2026-09-28'&&d<='2026-10-16').sort();const gi=ds.findIndex(d=>d>'2026-10-09');
      bars(box.children[1],mkLab(ds),[{n:'자르기 전',v:ds.map(d=>p0.get(d)||0),c:C.old},{n:'앞뒤 자른 뒤 (10/1 저녁 기준)',v:ds.map(d=>p1.get(d)||0),c:C.hi}],{h:190,top:34,band:mkBand(ds,p0,p1),lab:true,xt:'발표 날짜 (주말·공휴일 제외)',mark:ds.indexOf('2026-10-02'),markT:'실제 발표',gap:gi>0?[gi,nar?'PAT':'PAT 10/10','#7c5cff']:null,shade:[[0,ds.indexOf(TD),nar?'지난 날':'지난 날 (10/1까지)']].concat(gi>0?[[gi,ds.length-1,nar?'PAT 이후':'PAT 이후 (10/12~)']]:[]),aria:'앞뒤 자르기 전후',cap:'② 뒤 자르기 + 앞 자르기 · 포스코 2026 하반기, 10/1 저녁 기준 날짜별 확률(%)과 주별 합계(자르기 전→후). 오른쪽 빗금은 공고에 적힌 PAT 날짜(10/10 토, 보라 점선) 이후(뒤 자르기), 왼쪽 빗금은 발표 없이 지나간 10/1까지(앞 자르기)로 둘 다 후보에서 빠집니다. 남은 10/2·10/6~8 중에서는 인적성 2~7영업일 전에 해당하는 날이 더 높습니다. 실제 발표는 10/2(금, 주황 점선)였습니다. 10/3·10/5(개천절 대체공휴일)·10/9(한글날)는 휴일입니다.'})}}}
  root.dataset.done=1}
document.getElementById('howto')&&document.getElementById('howto').addEventListener('toggle',e=>{if(e.target.open)drawHow()});
(function(){const i=document.getElementById('co-filter'),mq=window.matchMedia('(max-width:700px)');if(!i)return;const set=()=>{i.placeholder=mq.matches?'찾기 (예: 현대, 반도체, 금융, lg)':'목록 안에서 찾기 (예: 현대, 반도체, 금융, lg)'};set();mq.addEventListener?mq.addEventListener('change',set):mq.addListener(set)})();
document.getElementById('f').addEventListener('keydown',e=>{const f=e.currentTarget;if(e.key!=='Enter'||e.isComposing||e.defaultPrevented||!f.classList.contains('more'))return;if(!['q-co','q-post','q-dl'].includes(e.target.id))return;e.preventDefault();const co=document.getElementById('q-co'),po=document.getElementById('q-post');if(!co.value.trim()){co.focus();return}if(!po.value.trim()){po.focus();return}f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}))});
document.querySelectorAll('[data-clr]').forEach(b=>b.onclick=e=>{e.preventDefault();const i=document.getElementById(b.dataset.clr);i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));const a=document.getElementById('ac-list');if(b.dataset.clr==='q-co'&&a){a.hidden=true;i.setAttribute('aria-expanded','false')}i.focus()});
(function(){
  const f=document.getElementById('f');
  f.classList.add('more');
  const v=document.getElementById('vox');
  const vx=document.getElementById('vox-x');if(vx)vx.onclick=()=>v.close();
  let downOut=false;v.addEventListener('pointerdown',e=>{downOut=e.target===v});
  v.addEventListener('click',e=>{if(downOut&&e.target===v)v.close();downOut=false}); // 바깥에서 눌렀다 바깥에서 뗄 때만 닫힘
  document.querySelectorAll('a[href="#vox"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openVox();setTimeout(()=>{const m=document.getElementById('vox-m');if(m)m.focus()},50)}));
})();
(function(){
  const cv=document.getElementById('caveat');if(!cv)return;
  const b=document.createElement('button');b.type='button';b.className='cvmore';
  const set=o=>{cv.classList.toggle('clamp',!o);b.textContent=o?'접기':'채점 방법 더 보기'};
  b.onclick=()=>set(cv.classList.contains('clamp'));cv.after(b);set(false);
})();
document.addEventListener('click',e=>{const b=e.target.closest('.more1');if(!b)return;const row=b.closest('tr,.card');if(!row)return;const o=row.classList.toggle('open');row.querySelectorAll('.more1').forEach(x=>x.textContent=o?'접기':'더 보기')});
(function(){let t,w=innerWidth;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{if(Math.abs(innerWidth-w)<4)return;w=innerWidth;const b=document.querySelector('#tblbox .tblwrap');if(b&&window.__rerender)window.__rerender()},150)})})();
(function(){const f=document.getElementById('voxfab'),v=document.getElementById('vox');if(!f||!v)return;
  const t=document.getElementById('topfab');const chk=()=>{t.hidden=scrollY<innerHeight};addEventListener('scroll',chk,{passive:true});chk();t.onclick=()=>{const h=document.getElementById('howto');if(h&&h.open)h.open=false;scrollTo({top:0,behavior:'smooth'})};
})();
(function(){if(typeof USEV1==='undefined'||!USEV1)return;const b=document.createElement('div');b.setAttribute('role','note');b.style.cssText='position:sticky;top:0;z-index:50;background:#fff7e6;border-bottom:1px solid #f5c26b;color:#7a4a00;font-size:13px;padding:6px 16px;text-align:center';b.textContent='관리자 보기: 이전 모델(v1)로 계산한 예측입니다. 「예측 방법」 설명은 현재 모델(v2) 기준입니다.';document.body.prepend(b)})();
addEventListener('keydown',e=>{if(e.altKey&&e.shiftKey&&(e.key==='V'||e.key==='v'||e.code==='KeyV')){try{const v=localStorage.getItem('sf-model')==='v1';if(v)localStorage.removeItem('sf-model');else localStorage.setItem('sf-model','v1')}catch(_){}location.reload()}});
(function(){let W=null,x0=0,s0=0,mv=false;
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;const w=e.target.closest&&e.target.closest('.tblwrap.scx,.cal');if(!w||e.target.closest('button,a,input,select,textarea,label'))return;W=w;x0=e.clientX;s0=w.scrollLeft;mv=false;e.preventDefault()});document.addEventListener('dragstart',e=>{if(W)e.preventDefault()},true);
document.addEventListener('pointermove',e=>{if(!W)return;const dx=e.clientX-x0;if(!mv&&Math.abs(dx)>4){mv=true;W.classList.add('drg')}if(mv){W.scrollLeft=s0-dx;e.preventDefault()}});
const end=()=>{if(!W)return;W.classList.remove('drg');if(mv){const c=ev=>{ev.stopPropagation();ev.preventDefault();removeEventListener('click',c,true)};addEventListener('click',c,true);setTimeout(()=>removeEventListener('click',c,true),0)}W=null};
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
if(IMPORTED){const t=document.createElement('div');t.className='imptoast';t.setAttribute('role','status');t.textContent=IMPORTED>0?(IMPORTED>1?`예전 주소에서 찾아본 공고 ${IMPORTED-1}개와 즐겨찾기를 옮겨 왔습니다.`:'예전 주소의 설정을 옮겨 왔습니다.'):'예전 목록을 옮기지 못했습니다.';document.body.appendChild(t);setTimeout(()=>t.classList.add('out'),5000);setTimeout(()=>t.remove(),5600)}

// 첫 접속 안내: 확인 전에는 닫을 수 없고, 확인하면 이 브라우저에서는 다시 뜨지 않음. 「이용 안내」로 다시 볼 수 있음.
(function(){const d=document.getElementById('intro');if(!d||!d.showModal)return;const ok=document.getElementById('intro-ok'),go=document.getElementById('intro-go');
  let acked=false;try{acked=localStorage.getItem('sf-ack')==='1'}catch(e){}
  const show=re=>{ok.checked=re;go.disabled=!re;go.textContent=re?'닫기':'확인';ok.closest('label').hidden=re;d.showModal();(re?go:ok).focus()};
  ok.onchange=()=>{go.disabled=!ok.checked};
  go.onclick=()=>{if(!ok.checked)return;acked=true;try{localStorage.setItem('sf-ack','1')}catch(e){}d.close()};
  d.addEventListener('cancel',e=>{if(!acked)e.preventDefault()});
  const re=document.getElementById('intro-re');if(re)re.onclick=()=>show(true);
  if(!acked)show(false);
})();
// 참고 정보: 한 번에 하나만 펼침
(function(){const bs=[...document.querySelectorAll('.infob[data-p]')];bs.forEach(b=>b.onclick=()=>{const o=b.getAttribute('aria-expanded')!=='true';
  bs.forEach(x=>{x.setAttribute('aria-expanded','false');document.getElementById('p-'+x.dataset.p).hidden=true});
  if(o){b.setAttribute('aria-expanded','true');document.getElementById('p-'+b.dataset.p).hidden=false;if(b.dataset.p==='how'){const h=document.getElementById('howto');if(h)h.open=true}}})})();

(function(){const box=document.getElementById('calbox');if(!box)return;new MutationObserver(()=>{const c=box.querySelector('.cal');if(!c)return;const ms=[...c.querySelectorAll('.calm')];const now=new Date(Date.now()+9*36e5),lab=now.getUTCFullYear()+'년 '+(now.getUTCMonth()+1)+'월';let i=ms.findIndex(m=>(m.querySelector('h3')||{}).textContent===lab);if(i<0)i=ms.length-1;const per=innerWidth>700?3:1,first=Math.max(0,i-per+1);requestAnimationFrame(()=>{c.scrollLeft=ms[first]?ms[first].offsetLeft-ms[0].offsetLeft:0})}).observe(box,{childList:true})})();
