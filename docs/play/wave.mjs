import {affixes,affixById,templates,bossTemplate,difficulties,rules as R,bossPatterns,waveConfig as W} from './enemy-config.mjs?v=080';
export const rngFor=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
export function stream(seed,w,key){
 let n=(seed^Math.imul(w,0x85ebca6b)^key)>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);return rngFor(n>>>0);
}
const pick=(a,w,rng)=>{
 const sum=a.reduce((n,x)=>n+w(x),0);if(!sum)return null;
 let r=rng()*sum;return a.find(x=>(r-=w(x))<0)??a.at(-1);
};
const tags=items=>new Set(items.flatMap(a=>a.tags??[]));
function synergy(a,b){
 const one=tags(a),both=tags([...a,...b]);
 return R.combos.reduce((n,[x,y,c])=>n+(both.has(x)&&both.has(y)&&!(one.has(x)&&one.has(y))?c:0),0);
}
function eligible(e,items,mode,rank,w){
 const set=tags(items);
 return !items.some(a=>a.id===e.id||(e.slot&&e.slot===a.slot))&&e.ranks.includes(rank)&&
 (!e.modes||e.modes.includes(mode))&&w>=(e.minWave??1)&&
 (e.requires??[]).every(x=>set.has(x))&&!(e.forbids??[]).some(x=>set.has(x))&&
 !items.some(a=>(a.forbids??[]).some(t=>e.tags?.includes(t)));
}
export function drawOrdinary(pool,tier,diff,rng){
 const groups=Array.from({length:5},(_,i)=>pool.filter(e=>e.tier===i+1));
 const lower=groups.slice(0,tier).map((p,i)=>[p,i+1]).filter(([p])=>p.length);
 const over=diff.over.map((p,i)=>groups[tier+i]?.length?p:0), mass=over[0]+over[1], bands=lower.map(([p,i])=>({p,w:R.tierDecay**(tier-i)}));
 const lowTotal=bands.reduce((n,b)=>n+b.w,0);
 for(const b of bands)b.w=b.w/lowTotal*(1-mass);
 over.forEach((v,i)=>{if(v)bands.push({p:groups[tier+i],w:v});});
 const roll=rng();let total=0;const b=bands.find(x=>roll<(total+=x.w));
 return b?pick(b.p,x=>x.weight,rng):null;
}
export function generateBuild(t,{wave,mode,difficulty,rank='normal',rng,pattern=null,allowance=Infinity,theme:themeKey='mixed'}){
 const d=templates[t], theme=R.themes[themeKey]??R.themes.mixed, diff=difficulties[difficulty]??difficulties.normal, tier=d.tier??(wave<20?4:5);
 const base=d.base.map(id=>affixById[id]), extra=R[rank+'Cost']??0, fixed=d.cost+extra;
 let budget=Math.min(Math.floor(R.budget[tier-1]*diff.entry*(rank==='elite'?R.eliteBudget:rank==='boss'?1.35:1)),allowance-fixed);
 const limit=R.slots[tier-1]+(rank==='normal'?0:1), chosen=[], ids=[...base];
 let spent=0;
 function add(e){spent+=e.cost+synergy(ids,[e]);chosen.push(e);ids.push(e);}
 if(rank!=='normal'){
  const special=rank==='boss'?affixById[bossPatterns[pattern].affix]:pick(affixes.filter(e=>e.exclusive&&eligible(e,ids,mode,rank,wave)&&e.cost+synergy(ids,[e])<=budget),x=>x.weight,rng);
  if(!special||special.cost+synergy(ids,[special])>budget)return null;
  add(special);
 }
 // Sparse early waves leave room to learn the base silhouette.
 const count=wave<=2&&rank==='normal'?Math.min(limit,wave-1):limit;
 for(let i=chosen.length;i<count;i++){
  const pool=affixes.filter(e=>!e.base&&!e.exclusive&&eligible(e,ids,mode,rank,wave)&&e.cost+synergy(ids,[e])<=budget-spent);
  const biased=pool.map(e=>({...e,weight:e.weight*(e.tags?.some(x=>theme.tags?.includes(x))?2.25:1)}));
  const next=drawOrdinary(biased,tier,diff,rng);if(!next)break;add(next);
 }
 if(fixed+spent>allowance)return null;
 return {t,rank,tier:d.tier,affixes:[...d.base,...chosen.map(e=>e.id)],random:chosen.map(e=>e.id),spent,budget,cost:fixed+spent,pattern};
}
const mix=(a,b,t)=>a+(b-a)*t;
function curve(points,x,smooth=false){
 const right=points.findIndex(p=>p[0]>=x);
 if(right<=0)return points[right===0?0:points.length-1].slice(1);
 const a=points[right-1],b=points[right],t=(x-a[0])/(b[0]-a[0]);
 return a.slice(1).map((v,i)=>mix(v,b[i+1],smooth?t*t*(3-2*t):t));
}
const E=1e-7;
export const pressureAt=(p,time)=>curve(p.pressureCurve,Math.max(0,Math.min(1,time/p.duration)),true)[0];
export const requestedRate=(p,time,alive)=>Math.min(p.maxRate,p.baseRate*pressureAt(p,time)*(1+(p.refill-1)*Math.max(0,1-alive/p.targetAlive)));
export function planWave({wave,mode,difficulty='normal',seed,eliteMiss=0}){
 const diff=difficulties[difficulty]??difficulties.normal, themeRng=stream(seed,wave,0x173af);
 const specialRng=stream(seed,wave,0x51e07),bossRng=stream(seed,wave,0x8055);
 const boss=wave%R.bossEvery===0,major=wave>=20,def=mode==='defense',scaleWave=mode==='endless'?wave:Math.min(20,wave);
 const theme=boss||wave<3?'mixed':pick(Object.keys(R.themes).filter(k=>wave>=(R.themes[k].from??1)),()=>1,themeRng);
 const th=R.themes[theme];
 const [d,b,tr,m,c]=curve(boss?W.boss:W.normal,scaleWave);
 const duration=Math.round(d),maxAlive=Math.min(R.maxAlive,Math.round(m)),targetAlive=Math.min(maxAlive,Math.round(tr*(th.target??1)));
 const baseRate=Math.min(W.maxRate,b*(th.rate??1)*(def?W.defense.rate:1)*Math.sqrt(diff.wave));
 const threatRate=c*(th.budget??1)*(def?W.defense.budget:1)*diff.wave;
 const enemyTierWeights=curve(W.tierWeights,scaleWave).map((v,i)=>templates[i].firstWave<=wave?v*th.weights[i]:0);
 const args={wave,mode,difficulty,theme};
 const maxCost=Math.max(...templates.filter(e=>e.tier&&enemyTierWeights[e.tier-1]>0).map(e=>e.cost+Math.floor(R.budget[e.tier-1]*diff.entry)));
 let special=null;
 if(boss){
  const ps=Object.keys(bossPatterns),pattern=ps[Math.floor(bossRng()*ps.length)];
  special={at:duration*W.bossAt,entry:generateBuild(bossTemplate.t,{...args,rng:bossRng,rank:'boss',pattern})};
 }else if(wave>=R.eliteFrom&&(eliteMiss>=R.pity-1||specialRng()<diff.elite)){
  const e=pick(templates.filter(x=>x.tier),x=>enemyTierWeights[x.tier-1],specialRng);
  special={at:duration*mix(...W.eliteWindow,specialRng()),entry:generateBuild(e.t,{...args,rng:specialRng,rank:'elite'})};
 }
 const reserve=special?.entry?.cost??0;
 return {version:R.version,wave,mode,difficulty,boss,major,theme,duration,baseRate,targetAlive,maxAlive,
  maxBatch:W.maxBatch,maxRate:W.maxRate,checkInterval:W.checkInterval,refill:W.maxRefill,
  maxCredits:Math.max(1,W.maxRate*W.creditSeconds),threatRate, maxStoredThreat:Math.max(maxCost,threatRate*W.storedSeconds),
  maxAliveThreat:Math.max(maxCost+reserve,Math.round(targetAlive*W.threatToLive+reserve*.65)),pressureCurve:boss?W.bossPressure:W.pressure,
  enemyTierWeights,special:special?.entry?special:null,eliteMiss:!boss&&wave>=R.eliteFrom?eliteMiss+1:eliteMiss};
}
export function spawnState(p,seed){
 return {credits:0,threat:0,checkIn:p.checkInterval,pending:null,stopped:false,specialSpawned:false,warning:false,count:0,
  variant:stream(seed,p.wave,0xca7b0),shape:stream(seed,p.wave,0x2710),position:stream(seed,p.wave,0x95219),specialPosition:stream(seed,p.wave,0x4f019)};
}
export function liveThreat(foes){
 let alive=0,threat=0;for(const f of foes)if(!f.dead){alive++;threat+=f.threat;}return {alive,threat};
}
export function spawnRoom(g,entry,ignoreReserve=false){
 const p=g.plan,s=g.spawner,L=liveThreat(g.foes),reserve=ignoreReserve||s.specialSpawned?null:p.special;
 return L.alive+1+(reserve?1:0)<=p.maxAlive&&L.threat+entry.cost+(reserve?.entry.cost??0)<=p.maxAliveThreat+E;
}
function ordinary(p,s){
 const e=pick(templates.filter(x=>x.tier),x=>p.enemyTierWeights[x.tier-1],s.shape);
 return generateBuild(e.t,{wave:p.wave,mode:p.mode,difficulty:p.difficulty,theme:p.theme,rng:s.variant});
}
export function spawnStep(g,dt,place){
 const p=g.plan,s=g.spawner;
 if(s.stopped||g.wtime>=p.duration-E)return;
 const special=p.special;
 if(special&&!s.specialSpawned&&!s.warning&&g.wtime>=special.at-W.eliteWarn&&special.entry.rank==='elite'){
  s.warning=true;g.notice={t:g.time+W.eliteWarn+1,id:'elite'};
 }
 if(special&&!s.specialSpawned&&g.wtime>=special.at&&spawnRoom(g,special.entry,true)&&place(special.entry,s.specialPosition)){
  s.specialSpawned=true;if(special.entry.rank==='elite')g.eliteMiss=0;
 }
 const {alive,threat}=liveThreat(g.foes),reserve=s.specialSpawned?null:special;
 const slots=p.maxAlive-alive-(reserve?1:0),space=p.maxAliveThreat-threat-(reserve?.entry.cost??0);
 if(slots<=0||space<1){
  s.credits=0;s.held=true;return;
 }
 // On leaving a hard cap, resume from the next check, never repay a backlog.
 if(s.held){s.held=false;s.checkIn=p.checkInterval;}
 s.credits=Math.min(p.maxCredits,s.credits+requestedRate(p,g.wtime,alive)*dt);
 s.threat=Math.min(p.maxStoredThreat,s.threat+p.threatRate*pressureAt(p,g.wtime)*dt);
 s.checkIn-=dt;if(s.checkIn>E)return;
 s.checkIn+=p.checkInterval;
 for(let i=0;i<p.maxBatch&&i<slots&&s.credits+E>=1;i++){
  // Reserve at most one rolled build while its tokens accumulate.
  // Live-room failures discard that roll, not its credits. This avoids head-of-line blocking.
  if(!s.pending)s.pending=ordinary(p,s);
  const entry=s.pending;
  if(!spawnRoom(g,entry)){s.pending=null;s.credits=Math.min(1,s.credits);break;}
  if(entry.cost>s.threat+E){s.credits=Math.min(1,s.credits);break;}
  if(!place(entry,s.position)){s.credits=Math.min(1,s.credits);break;}
  s.threat=Math.max(0,s.threat-entry.cost);s.credits=Math.max(0,s.credits-1);s.pending=null;s.count++;
 }
}
export function stopSpawns(s){
 s.stopped=true;s.credits=s.threat=0;s.pending=null;
}
