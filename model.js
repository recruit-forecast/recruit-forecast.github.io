const mkM=function(){
  const EXC=new Set(['삼성SDI']);const HL=4,MIX=0.4,KT=2,CAP=2,S=0.6;
  let HOL=new Set(),PAIRS=[],POOL=null;
  const pd=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
  const ds=t=>new Date(t).toISOString().slice(0,10);
  const DAY=864e5;
  const isbd=t=>{const w=new Date(t).getUTCDay();return w!==0&&w!==6&&!HOL.has(ds(t))};
  const bdBetween=(a,b)=>{let n=0,x=a;while(x<b){x+=DAY;if(isbd(x))n++}return n};
  const addBd=(a,n)=>{let x=a,k=0;while(k<n){x+=DAY;if(isbd(x))k++}return x};
  const pyRound=x=>{const f=Math.floor(x),d=x-f;if(Math.abs(d-0.5)<1e-9)return f%2===0?f:f+1;return Math.round(x)};
  const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
  const theil=ys=>{const s=[];for(let i=0;i<ys.length;i++)for(let j=i+1;j<ys.length;j++)s.push((ys[j]-ys[i])/(j-i));return s.length?median(s):0};
  let TT=1,WDB=0,GRP=k=>k,WLAM=24,V2=0;const V2P={al:.5,be:.05,ko:64,bw:1.5,kw:10,hl:4,bwo:1};const RCACHE=new Map();function init(hol,pairs,pool){HOL=new Set(hol);POOL=pool?new Set(pool):null;PAIRS=pairs.map(([c,r,a,b,emp])=>{const A=pd(a),B=pd(b);return {c,r,a:A,b:B,bd:bdBetween(A,B),emp}})}
  function raw(c,a){
    const xs=PAIRS.filter(t=>t.c===c&&t.b<a).sort((p,q)=>p.a-q.a),n=xs.length;
    const oth=PAIRS.filter(t=>t.b<a&&t.c!==c&&!EXC.has(t.c)&&(!POOL||POOL.has(t.c)));
    const cnt={};oth.forEach(t=>cnt[t.c]=(cnt[t.c]||0)+1);const cos=Object.keys(cnt).filter(k=>cnt[k]>=3);
    const W=new Map();const add=(k,v)=>W.set(k,(W.get(k)||0)+v);const addI=(x,v)=>{x=Math.max(1,x);const f=Math.floor(x+1e-9),r=x-f;if(r<1e-6)add(f,v);else{add(f,v*(1-r));add(f+1,v*r)}};
    if(n===0){cos.forEach(c2=>{const yy=oth.filter(t=>t.c===c2).map(t=>t.bd);yy.forEach(y=>add(y,1/yy.length/cos.length))});return {W,n}}
    const ys=xs.slice(-6).map(t=>t.bd);const sh=ys.length>=4?Math.max(-CAP,Math.min(CAP,KT*theil(ys))):0;
    const own=cos.length?1-MIX:1;let Z=0;for(let j=0;j<n;j++)Z+=Math.pow(0.5,(n-1-j)/HL);
    xs.forEach((t,i)=>addI(t.bd+sh,own*Math.pow(0.5,(n-1-i)/HL)/Z));
    const med=median(xs.map(t=>t.bd))+sh;
    cos.forEach(c2=>{const yy=oth.filter(t=>t.c===c2).map(t=>t.bd),m2=median(yy);yy.forEach(y=>addI(med+(y-m2),MIX/yy.length/cos.length))});
    return {W,n};
  }
  function calib(W){const K=new Map();const add=(k,v)=>K.set(k,(K.get(k)||0)+v);
    W.forEach((w,b)=>{add(b,w*(1-S));[[-1,.3],[1,.3],[-2,.2],[2,.2]].forEach(([d,f])=>add(b+d,w*S*f))});
    let z=0;const P=new Map();K.forEach((w,b)=>{if(b>=1){P.set(b,w);z+=w}});P.forEach((w,b)=>P.set(b,w/z));return P}
  function wdAdj(d,a,c){const G=[0,0,0,0,0],O=[0,0,0,0,0],gc=GRP(c);PAIRS.forEach(t=>{if(t.b<a){const w=(new Date(t.b).getUTCDay()+6)%7;if(w<5){G[w]++;if(GRP(t.c)===gc)O[w]++}}});const gz=G.reduce((x,y)=>x+y,0),oz=O.reduce((x,y)=>x+y,0);if(gz<20)return;
    const f=G.map((g,i)=>Math.pow((O[i]+WLAM*(g+1)/(gz+5))/(oz+WLAM)/0.2,WDB)),wdi=t=>(new Date(t).getUTCDay()+6)%7,s0=new Map(),s1=new Map();
    d.forEach((w,t)=>{const k=t-wdi(t)*DAY,i=wdi(t),v=w*(i<5?f[i]:1);s0.set(k,(s0.get(k)||0)+w);s1.set(k,(s1.get(k)||0)+v);d.set(t,v)});
    d.forEach((w,t)=>{const k=t-wdi(t)*DAY,q=s1.get(k);d.set(t,q>0?w*s0.get(k)/q:w)})}
  // ===== v2: 수준(홀트) + 예측 오차 분포 + 회사 모양 =====
  function holt(ys){if(!ys.length)return null;if(ys.length===1)return ys[0];let l=ys[0],t=0;for(let i=1;i<ys.length;i++){const lp=l;l=V2P.al*ys[i]+(1-V2P.al)*(lp+t);t=V2P.be*(l-lp)+(1-V2P.be)*t}return l+t}
  function holtPath(ys){const out=[];if(!ys.length)return out;let l=ys[0],t=0;out.push(l);for(let i=1;i<ys.length;i++){const lp=l;l=V2P.al*ys[i]+(1-V2P.al)*(lp+t);t=V2P.be*(l-lp)+(1-V2P.be)*t;out.push(l)}return out}
  const REF=t=>!EXC.has(t.c);
  function resTab(a){if(RCACHE.has(a))return RCACHE.get(a);const byc=new Map();PAIRS.forEach(t=>{if(!REF(t))return;(byc.get(t.c)||byc.set(t.c,[]).get(t.c)).push(t)});const out=[];
    byc.forEach((rs,c)=>{rs.sort((p,q)=>p.a-q.a);rs.forEach((r,i)=>{if(r.b>=a)return;const prev=rs.slice(0,i).filter(q=>q.b<r.a);if(!prev.length)return;out.push({c,b:r.b,e:r.bd-holt(prev.map(q=>q.bd))})})});RCACHE.set(a,out);return out}
  function gadd(M,x,w,bw){const lo=Math.max(1,Math.floor(x-4*bw)),hi=Math.ceil(x+4*bw);let z=0;const ks=[];for(let k=lo;k<=hi;k++){const v=Math.exp(-0.5*((k-x)/bw)**2);ks.push([k,v]);z+=v}if(z<=0){const k=Math.max(1,Math.round(x));M.set(k,(M.get(k)||0)+w);return}ks.forEach(([k,v])=>M.set(k,(M.get(k)||0)+w*v/z))}
  function partsV2(c,a){const prev=PAIRS.filter(t=>t.c===c&&t.b<a).sort((p,q)=>p.a-q.a);const ys=prev.map(t=>t.bd);
    let mu;if(ys.length)mu=holt(ys);else{const o=PAIRS.filter(t=>t.b<a&&REF(t)).map(t=>t.bd);mu=o.reduce((x,y)=>x+y,0)/Math.max(1,o.length)}
    const R=resTab(a),own=R.filter(x=>x.c===c),wo=own.length?own.length/(own.length+V2P.ko):0;
    const errAll=new Map(),errOwn=new Map(),struct=new Map();R.forEach(x=>gadd(errAll,mu+x.e,1/R.length,V2P.bw));own.forEach(x=>gadd(errOwn,mu+x.e,1/own.length,V2P.bw));
    errAll.forEach((v,k)=>struct.set(k,(struct.get(k)||0)+(1-wo)*v));errOwn.forEach((v,k)=>struct.set(k,(struct.get(k)||0)+wo*v));
    const base=c.split('#')[0],src=PAIRS.filter(t=>t.c.split('#')[0]===base&&t.b<a).sort((p,q)=>p.a-q.a),n=src.length,shape=new Map();let w=0;
    if(n){w=n/(n+V2P.kw);let z=0;const ws=src.map((t,i)=>{const v=Math.pow(0.5,(n-1-i)/V2P.hl);z+=v;return v});src.forEach((t,i)=>gadd(shape,t.bd,ws[i]/z,V2P.bwo))}
    const fin=new Map();struct.forEach((v,k)=>fin.set(k,(fin.get(k)||0)+(1-w)*v));shape.forEach((v,k)=>fin.set(k,(fin.get(k)||0)+w*v));let z=0;fin.forEach(v=>z+=v);fin.forEach((v,k)=>fin.set(k,v/z));
    return {ys,mu,path:holtPath(ys),R,own,wo,errAll,errOwn,struct,src,w,shape,fin,n:ys.length}}
  function predict(c,deadline,today){
    const a=pd(deadline),T=today?pd(today):null;let n,P;if(V2){const Q=partsV2(c,a);n=Q.n;P=Q.fin}else{const RW=raw(c,a);n=RW.n;P=calib(RW.W);if(TT!==1){let z=0;P.forEach((w,b)=>{const v=Math.pow(w,TT);P.set(b,v);z+=v});P.forEach((w,b)=>P.set(b,w/z))}}
    const d=new Map();P.forEach((w,b)=>{const t=addBd(a,b);d.set(t,(d.get(t)||0)+w)});
    if(WDB)wdAdj(d,a,c);
    let z=0;const out=[];d.forEach((w,t)=>{if(T===null||t>T){out.push([t,w]);z+=w}});
    if(z<=0)return {n,days:[],weeks:{},expired:true};
    out.sort((p,q)=>p[0]-q[0]);const days=out.map(([t,w])=>[ds(t),w/z]);
    const weeks={};days.forEach(([s,w])=>{const t=pd(s),wd=(new Date(t).getUTCDay()+6)%7,k=ds(t-wd*DAY);weeks[k]=(weeks[k]||0)+w});
    return {n,days,weeks,expired:false};
  }
  function stages(c,deadline){const a=pd(deadline);const {W}=raw(c,a);
    const xs=PAIRS.filter(t=>t.c===c&&t.b<a).sort((p,q)=>p.a-q.a),n=xs.length;const own=new Map();
    if(n){const ys=xs.slice(-6).map(t=>t.bd);const sh=ys.length>=4?Math.max(-CAP,Math.min(CAP,KT*theil(ys))):0;let Z=0;for(let j=0;j<n;j++)Z+=Math.pow(0.5,(n-1-j)/HL);
      xs.forEach((t,i)=>{const v=Math.pow(0.5,(n-1-i)/HL)/Z,x=Math.max(1,t.bd+sh),f=Math.floor(x+1e-9),r=x-f;if(r<1e-6)own.set(f,(own.get(f)||0)+v);else{own.set(f,(own.get(f)||0)+v*(1-r));own.set(f+1,(own.get(f+1)||0)+v*r)}})}
    const sm=calib(W);let z=0;const fin=new Map();sm.forEach((w,b)=>{const v=Math.pow(w,TT);fin.set(b,v);z+=v});fin.forEach((w,b)=>fin.set(b,w/z));
    let wz=0;W.forEach(w=>wz+=w);const mix=new Map();W.forEach((w,b)=>mix.set(b,w/wz));
    return {own,mix,sm,fin,date:b=>ds(addBd(a,b))}}
  function history(c){return PAIRS.filter(t=>t.c===c).map(t=>({r:t.r,a:ds(t.a),b:ds(t.b),bd:t.bd,emp:t.emp}))}
  return {init,predict,history,stages,pd,ds,setT:t=>{TT=t},setW:b=>{WDB=b},setG:f=>{GRP=f},setV2:b=>{V2=b?1:0},isV2:()=>!!V2,partsV2:(c,dl)=>partsV2(c,pd(dl)),addBd:(dl,k)=>ds(addBd(pd(dl),k)),wdOf:(c,deadline)=>{const a=pd(deadline),G=[0,0,0,0,0],O=[0,0,0,0,0],gc=GRP(c);PAIRS.forEach(t=>{if(t.b<a){const w=(new Date(t.b).getUTCDay()+6)%7;if(w<5){G[w]++;if(GRP(t.c)===gc)O[w]++}}});return {G,O}}};
};
if(typeof module!=='undefined'&&module.exports)module.exports=mkM;
