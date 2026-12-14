import {ailments,enemies,waveConfig as W} from './enemy-config.mjs?v=080';
import {config as C,registry,typeColors} from './data.mjs?v=080';
import {cap} from './growth.mjs?v=080';
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const kcell=128;
export function index(g){
 g.grid.clear();
 for(const f of g.foes){if(f.dead)continue;const k=Math.floor(f.x/kcell)+','+Math.floor(f.y/kcell);let a=g.grid.get(k);if(!a)g.grid.set(k,a=[]);a.push(f);}
}
export function nearby(g,x,y,r){
 const out=[],rr=r*r;
 for(let i=Math.floor((x-r)/kcell);i<=Math.floor((x+r)/kcell);i++)
  for(let j=Math.floor((y-r)/kcell);j<=Math.floor((y+r)/kcell);j++){
   const a=g.grid.get(i+','+j);if(a)for(const f of a)if(!f.dead&&(f.x-x)**2+(f.y-y)**2<=rr)out.push(f);
  }
 return out;
}
function select(g,x,y,r=670,excluded=new Set()){
 let best=null,score=Infinity;
 const pool=r>=500?g.foes:nearby(g,x,y,r);
 for(const f of pool){if(f.dead||excluded.has(f.id))continue;let d=Math.hypot(f.x-x,f.y-y);if(d>r)continue;
  if(g.mode.def&&r>=500)d-=f.y*.45;
  if(d<score){score=d;best=f;}
 }
 return best;
}
export function fx(g,kind,x,y,color,r=9,x2=x,y2=y){
 const max=g.meta.settings.low?48:C.maxFx;
 if(g.fx.length>=max)return;
 const t=kind==='beam'?.16:kind==='ring'?.30:.27;
 g.fx.push({x,y,x2,y2,kind,color,r,t,max:t});
}
function color(ctx){return typeColors[ctx.parts[0]?.def.type??'physical'];}
function part(g,id,n){
 const def=registry[id], scale=1+.05*g.meta.entryMeta[id];
 const levels=def.levels[n-1].map((v,i)=>{
  const scalable=({push:[0],burn:[0],chill:[0],shock:[0],acid:[0,2],poison:[0],blast:[0],stagger:[0],pierceArmor:[1],pull:[0],delay:[0],split:[0]})[def.components.effect];
  return scalable?.includes(i)?v*scale:v;
 });
 return {def,levels};
}
export function loadout(g){
 const base=Object.entries(g.levels).filter(([id])=>registry[id].category==='energy').map(([id,n])=>part(g,id,n));
 const reactions=g.fusions.filter(x=>x.kind==='mid'&&x.route==='A').map(f=>f.energies.map(id=>part(g,id,4)));
 const ws=Object.entries(g.levels).filter(([id])=>registry[id].category==='weapon').map(([id,n])=>({id,w:id,n}));
 return [...ws,...g.fusions.filter(f=>f.w)].map(w=>{
  const fused=w.energies?.map(id=>part(g,id,4))??null;
  const parts=fused?(w.route==='A'?fused:[fused[0]]):[...base,...reactions.flat()];
  return {...w,rank:fused?4:w.n,parts,reactions:fused?w.route==='A'?[fused]:[]:reactions,secondary:w.route==='B'?fused[1]:null,mult:fused?(w.kind==='mid'?1.1:1.16+(w.n-1)*.21):1};
 });
}
function context(g,w){
 const routing=w.reactions.length||w.secondary;
 return {id:++g.seq,source:w.w,tags:registry[w.w].tags,parts:w.parts,reactions:w.reactions,secondary:w.secondary,rank:w.n,
 budget:C.eventBudget,triggered:new Map(),allow:{crit:true,status:true,proc:true},routing};
}
const queue=(g,type,data)=>{if(g.events.length-g.eventRead<C.frameEvents)g.events.push({type,...data});};
function allow(ctx,key,foe,g,delay=0){
 const unique=key+':'+foe.id, before=ctx.triggered.get(unique);
 if(ctx.budget<=0||before!==undefined&&g.time-before<=delay)return false;
 ctx.budget--;ctx.triggered.set(unique,g.time);return true;
}
function child(g,ctx,f,base,depth,override=null,origin='derived',allowed=false){
 if(!f||f.dead||depth>C.maxDepth||ctx.budget<=0)return;
 ctx.budget--;
 queue(g,'damage',{f,base,ctx,depth,override,origin,allowed});
}
function hit(g,f,base,ctx){if(f&&!f.dead){queue(g,'damage',{f,base,ctx,depth:0,origin:'carrier',allowed:true});}}
function status(g,f,key,s,ctx,depth){
 if(f.dead)return;
 const before=f.status[key];
 if(before&&before.power>s.power&&before.t>.2){before.t=Math.max(before.t,s.t);return;}
 const st={...s,t:s.t*g.attr.duration,pulse:before?.pulse??s.pulse??.55,ctx,depth,stack:1};
 if(before&&s.max){st.stack=Math.min(s.max,before.stack+1);}
 f.status[key]=st;queue(g,'OnStatusApplied',{f,key,ctx,depth,base:s.power});
}
function force(g,f,x,y,n){const d=Math.hypot(f.x-x,f.y-y)||1;f.x+=(f.x-x)/d*n;f.y+=(f.y-y)/d*n;
 if(g.mode.def){f.x=cap(f.x,f.lane-24,f.lane+24);f.y=Math.max(40,f.y);}
}
const effects={
 push(g,f,[n]){force(g,f,g.x,g.y,n*(f.t===5?.25:1));},
 burn(g,f,[n,t],ctx,d){status(g,f,'burn',{t,power:n,type:'fire',damage:true},ctx,d);},
 chill(g,f,[n,t,max],ctx,d){
  status(g,f,'slow',{t,power:n,max:max||1},ctx,d);
  if(max&&f.status.slow.stack>=max&&f.t!==5){status(g,f,'freeze',{t:.57,power:.84},ctx,d);f.status.slow.stack=1;}
 },
 shock(g,f,[power,count,range],ctx,d){status(g,f,'shock',{t:.76,pulse:.47,power,count,range,type:'lightning'},ctx,d);},
 acid(g,f,[power,t,armor],ctx,d){status(g,f,'acid',{t,power,armor,type:'acid',damage:true},ctx,d);},
 poison(g,f,[power,t,max],ctx,d){status(g,f,'poison',{t,power,max,type:'poison',damage:true},ctx,d);},
 stagger(g,f,[power,t],ctx,d){status(g,f,'stagger',{t,power},ctx,d);},
 pull(g,f,[n,r]){for(const other of nearby(g,f.x,f.y,r*g.attr.area))if(other!==f)force(g,other,f.x,f.y,-n);},
 delay(g,f,[n,t],ctx,d,base){if(g.timers.length<170)g.timers.push({f,base:base*n,ctx,depth:d+1,t,type:'void'});},
 split(g,f,[n,count,r,split],ctx,d,base){
  const around=nearby(g,f.x,f.y,r*g.attr.area).filter(x=>x!==f).sort((a,b)=>distance(a,f)-distance(b,f)).slice(0,count);
  if(split&&d===0&&ctx.tags.includes('can_split')&&around.length){
   for(const a of around.slice(0,2))if(g.shots.length<C.maxBullets&&ctx.budget>0){
    ctx.budget--;const angle=Math.atan2(a.y-f.y,a.x-f.x);projectile(g,f.x,f.y,angle,330,base*n,ctx,{life:.38,depth:d+1,light:true,ignore:f.id});
   }
  } else for(const a of around)child(g,ctx,a,base*n,d+1,'void','split');
 },
 blast(g,f,[n,r],ctx,d){fx(g,'ring',f.x,f.y,'#ffad71',r*g.attr.area);for(const a of nearby(g,f.x,f.y,r*g.attr.area).slice(0,9))child(g,ctx,a,n,d+1,'fire','blast');},
};
function doPart(g,f,p,ctx,d,base,event){
 if(!p.def.triggers.includes(event)||(!ctx.allow.status&&event==='OnHit')||!allow(ctx,p.def.id+event,f,g,.13))return;
 effects[p.def.components.effect]?.(g,f,p.levels,ctx,d,base);
}
function reaction(g,f,ctx,depth,base){
 if(!ctx.reactions.length||!allow(ctx,'reaction',f,g,.25))return;
 for(const ps of ctx.reactions){
  const r=60*g.attr.area+(ctx.rank??1)*8;
  fx(g,'ring',f.x,f.y,typeColors[ps[0].def.type],r);
  for(const a of nearby(g,f.x,f.y,r).slice(0,3+(ctx.rank??1)))child(g,ctx,a,base*(.20+.04*ctx.rank),depth+1,ps[1].def.type,'reaction');
 }
}
// Route B runs the secondary effect from a primary carrier event, not an A-style impact blast.
function transform(g,f,ctx,depth,base,event){
 const p=ctx.secondary;if(!p||depth>=C.maxDepth||f.dead&&event!=='kill'||!allow(ctx,'transform:'+event,f,g,.22))return;
 const r=(76+ctx.rank*13)*g.attr.area;
 const target=select(g,f.x,f.y,r,new Set([f.id]))??(f.dead?null:f);if(!target)return;
 fx(g,'beam',f.x,f.y,typeColors[p.def.type],3,target.x,target.y);
 child(g,ctx,target,base*(.37+.11*ctx.rank),depth+1,p.def.type,'transform');
 const ev=p.def.triggers.includes('OnHit')?'OnHit':null;
 if(ev)doPart(g,target,p,ctx,depth+1,base,ev);
 else if(p.def.components.effect==='blast')effects.blast(g,target,p.levels,ctx,depth+1,base);
}
function drop(g,f){
 const x=f.x,y=g.mode.def?Math.max(455,f.y):f.y, e=enemies[f.t];
 const reward=(f.rank==='boss'?2.7:f.rank==='elite'?1.65:1)*(1+Math.min(.28,(f.threat??1)*.014));
 const normal=f.rank==='normal',economy=W.economy;
 const xp=Math.round((e.xp+(normal?Math.min(economy.normalXpBonusMax,Math.floor(g.wave/4)):Math.floor(g.wave/4)))*reward);
 const income=normal?Math.round(e.energy*reward*Math.max(economy.energyMinMultiplier,1-Math.max(0,g.wave-economy.energyFadeFrom)*economy.energyFadePerWave)*10)/10:
   Math.round((e.energy+Math.floor(g.wave/5))*reward);
 for(const [kind,value,off] of [['xp',xp,-7],['energy',income,8]]){
  let a=null,d=Infinity;
  const goal=g.drops.length>=C.maxDrops?Infinity:14;
  for(const p of g.drops)if(p.kind===kind){const k=Math.hypot(p.x-x,p.y-y);if(k<d&&k<goal){d=k;a=p;}}
  if(a)a.value+=value;else g.drops.push({kind,value,x:x+off,y});
 }
}
function damage(g,{f,base,ctx,depth,override,origin,allowed}){
 if(f.dead||depth>C.maxDepth)return;
 const types=override?[override]:[...new Set(ctx.parts.map(p=>p.def.type))];
 if(!types.length)types.push('physical');
 const typed=types.reduce((s,t)=>s+(t==='physical'?g.attr.physical:g.attr.elemental),0)/types.length;
 const pierce=!override?ctx.parts.find(p=>p.def.components.effect==='pierceArmor'):null;
 const armor=Math.max(0,(f.armor??enemies[f.t].armor)-(f.status.acid?.armor??0))*(1-cap(g.attr.pierce+(pierce?.levels[0]??0),0,.92));
 const critical=depth===0&&ctx.allow.crit&&g.rng()<g.attr.crit;
 const value=(g.playerStatus?.weak?1-ailments.weak.output:1)*(base+(pierce?.levels[1]??0))*g.attr.damage*typed*(critical?g.attr.critDamage:1)*100/(100+armor);
 if(!(value>0))return;
 const absorb=Math.min(f.shield??0,value);if(absorb)f.shield-=absorb;
 f.hp-=value-absorb;f.flash=.085;
 if(g.attr.leech>0)g.hp=Math.min(g.attr.health,g.hp+Math.min(value-absorb,Math.max(0,f.hp+value-absorb))*g.attr.leech);
 if(critical)fx(g,'burst',f.x,f.y,'#ffe6ad',15);
 queue(g,'OnDamageDealt',{f,ctx,depth,base:value,origin});if(critical)queue(g,'OnCriticalHit',{f,ctx,depth,base:value});
 if(f.hp<=0){
  if(f.b?.revive&&!f.revived){f.revived=true;f.hp=f.b.revive*f.maxhp;f.status={};fx(g,'ring',f.x,f.y,'#b29bff',44);return;}
  f.dead=true;
  if(f.rank==='boss')g.bossDefeated=true;
  if(f.derived)return;
  if(f.b?.split&&g.births.length<C.frameEvents)g.births.push(f);
  g.kills++;g.waveKills++;drop(g,f);fx(g,'burst',f.x,f.y,enemies[f.t].color,19);
  queue(g,'OnEnemyKilled',{f,base,ctx,depth,allowed});
 } else if(allowed)queue(g,'OnHit',{f,base,ctx,depth,origin});
}
export function resolve(g){
 let processed=0;
 while(g.eventRead<g.events.length&&processed++<C.frameEvents){
  const ev=g.events[g.eventRead++],{type,f,ctx,depth,base}=ev;
  if(type==='damage'){damage(g,ev);continue;}
  if(!ctx)continue;
  if(type==='OnHit'&&!f.dead){
   for(const p of ctx.parts)doPart(g,f,p,ctx,depth,base,type);
   if(depth===0){
    reaction(g,f,ctx,depth,base);
    const kind=ctx.parts[0]?.def.components.effect;
    if(ctx.secondary&&!['burn','shock','acid','poison','delay','blast'].includes(kind))transform(g,f,ctx,depth,base,'impact');
   }
  }else if(type==='OnEnemyKilled'&&ev.allowed){
   for(const p of ctx.parts)doPart(g,f,p,ctx,depth,base,type);
   if(depth===0&&ctx.parts[0]?.def.components.effect==='blast')transform(g,f,ctx,depth,base,'kill');
  }else if(type==='OnStatusTick'&&!f.dead&&ctx.secondary&&depth===0&&ev.key===ctx.parts[0]?.def.components.effect)transform(g,f,ctx,depth,base,'tick');
  else if(type==='OnDelayedHit'&&ctx.secondary&&!f.dead&&depth===1)transform(g,f,ctx,depth,base,'delay');
  if(g.eventLog)g.eventLog.push(type);
 }
 g.events.length=0;g.eventRead=0;
}
function projectile(g,x,y,a,speed,base,ctx,opt={}){
 if(g.shots.length>=C.maxBullets)return;
 const seen=new Set(opt.ignore?[opt.ignore]:[]);
 g.shots.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,speed,base,ctx,seen,age:0,
  t:(opt.life??1.2)*g.attr.duration,pierce:opt.pierce??0,kind:opt.kind??'straight',r:opt.r??4,depth:opt.depth??0,light:opt.light??false});
 queue(g,'OnProjectileCreated',{ctx});
}
function zone(g,spec){if(g.zones.length<70)g.zones.push(spec);}
function ray(g,x,y,angle,range,r,count,base,ctx){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const fo=g.foes.map(f=>({f,along:(f.x-x)*dx+(f.y-y)*dy,cross:Math.abs((f.x-x)*dy-(f.y-y)*dx)})).filter(a=>!a.f.dead&&a.along>=0&&a.along<=range&&a.cross<=r+a.f.r).sort((a,b)=>a.along-b.along);
 for(const {f} of fo.slice(0,count))hit(g,f,base,ctx);
 fx(g,'beam',x,y,color(ctx),r*.52,x+range*dx,y+range*dy);
}
export function orbitPoints(g,w,count,r){
 return Array.from({length:count},(_,i)=>{const a=g.time*(2.9+w.rank*.52)+i*Math.PI*2/count;return {x:g.x+Math.cos(a)*r*g.attr.area,y:g.y+Math.sin(a)*r*g.attr.area};});
}
const emit={
 projectile(g,w,ctx,t,a,b,n,p){projectile(g,g.x,g.y,a,525,b,ctx,{pierce:p});},
 fan(g,w,ctx,t,a,b,n,p){for(let i=0;i<n;i++)projectile(g,g.x,g.y,a+(i-(n-1)/2)*.17,500,b,ctx,{pierce:p});},
 beam(g,w,ctx,t,a,b,n,p){zone(g,{kind:'beam',x:g.x,y:g.y,a,dist:430,r:n*g.attr.area,count:12,base:b,ctx,t:.16+(p-1)*.105,pulse:0});},
 chain(g,w,ctx,t,a,b,n,p){
  let x=g.x,y=g.y,f=t;const seen=new Set();
  for(let i=0;i<=n&&f;i++){hit(g,f,b*(1-Math.min(.48,i*.10)),ctx);fx(g,'beam',x,y,color(ctx),3,f.x,f.y);seen.add(f.id);x=f.x;y=f.y;f=select(g,x,y,p*g.attr.area,seen);}
 },
 summon(g,w,ctx,t,a,b,n,p){for(let i=0;i<n;i++){const an=g.time*.85+i*Math.PI,x=g.x+Math.cos(an)*33,y=g.y+Math.sin(an)*33;const goal=select(g,x,y)??t;fx(g,'burst',x,y,color(ctx),9);projectile(g,x,y,Math.atan2(goal.y-y,goal.x-x),520,b,ctx,{pierce:p});}},
 orbit(g,w,ctx,t,a,b,n,p){
  const seen=new Set();for(const v of orbitPoints(g,w,n,p))for(const f of nearby(g,v.x,v.y,20*g.attr.area))if(!seen.has(f.id)){seen.add(f.id);hit(g,f,b,ctx);}
 },
 homing(g,w,ctx,t,a,b,n,p){for(let i=0;i<n;i++)projectile(g,g.x,g.y,a+(i-(n-1)/2)*.55,385,b,ctx,{kind:'homing',life:1.7,r:6});},
 area(g,w,ctx,t,a,b,n,p){const r=n*g.attr.area;fx(g,'ring',g.x,g.y,color(ctx),r);for(const f of nearby(g,g.x,g.y,r).slice(0,32))hit(g,f,b,ctx);},
 mine(g,w,ctx,t,a,b,n,p){for(let i=0;i<p;i++){
  const an=a+(i-(p-1)/2)*.6,dist=Math.min(113,distance(g,t)*.62);
  zone(g,{kind:'mine',x:g.x+Math.cos(an)*dist,y:g.y+Math.sin(an)*dist,r:n*g.attr.area,base:b,ctx,t:4*g.attr.duration,arm:.28});
 }},
 return(g,w,ctx,t,a,b,n,p){for(let i=0;i<n;i++)projectile(g,g.x,g.y,a+(i-(n-1)/2)*.35,394,b,ctx,{kind:'return',life:1.23,pierce:p,r:8});},
 rail(g,w,ctx,t,a,b,n,p){projectile(g,g.x,g.y,a,1160,b,ctx,{life:.77,pierce:p,r:7});},
 field(g,w,ctx,t,a,b,n,p){zone(g,{kind:'field',x:t.x,y:t.y,r:n*g.attr.area,base:b,ctx,t:p*g.attr.duration,pulse:0});}
};
export function attack(g,dt){
 const active=g.weaponCache;
 if(!g.foes.length)return;
 for(const w of active){
  const def=registry[w.w], [base,cool,n,p]=def.levels[w.rank-1];
  let wait=(g.cool[w.id]??.09)-dt;g.cool[w.id]=wait;if(wait>0)continue;
  const t=select(g,g.x,g.y,g.mode.def?595:635);if(!t)continue;
  g.cool[w.id]=Math.max(.075,cool*g.attr.cooldown/g.attr.rate+Math.max(-.035,wait));
  const a=Math.atan2(t.y-g.y,t.x-g.x),ctx=context(g,w), damage=base*w.mult*(1+.05*g.meta.entryMeta[w.w]);
  queue(g,'OnAttack',{ctx});emit[def.components.emit](g,w,ctx,t,a,damage,n,p);
 }
}
export function advanceProjectile(b,dt){b.x+=b.vx*dt;b.y+=b.vy*dt;}
export function projectileStep(b,dt){advanceProjectile(b,dt);b.t-=dt;}
export function attacksStep(g,dt){
 for(const b of g.shots){
  b.t-=dt;b.age+=dt;if(b.t<=0)continue;
  if(b.kind==='homing'||b.kind==='return'&&b.age>.47){
   const back=b.kind==='return',t=back?g:select(g,b.x,b.y,350,b.seen);
   if(back&&!b.turn){b.seen.clear();b.turn=true;}
   if(t){const a=Math.atan2(t.y-b.y,t.x-b.x),p=back?.24:.13;
    b.vx+=(Math.cos(a)*b.speed-b.vx)*p;b.vy+=(Math.sin(a)*b.speed-b.vy)*p;
    if(back&&distance(g,b)<15){b.t=0;continue;}
   }
  }
  const vx=b.vx*dt,vy=b.vy*dt,legs=Math.max(1,Math.ceil(Math.hypot(vx,vy)/10));
  for(let j=0;j<legs&&b.t>0;j++){
   advanceProjectile(b,dt/legs);
   for(const f of nearby(g,b.x,b.y,38)){
    if(b.seen.has(f.id)||distance(b,f)>f.r+b.r)continue;
    b.seen.add(f.id);if(b.depth)child(g,b.ctx,f,b.base,b.depth,'void','split');else hit(g,f,b.base,b.ctx);
    if(--b.pierce<0){b.t=0;break;}
   }
  }
 }
 g.shots=g.shots.filter(b=>b.t>0);
 for(const z of g.zones){
  z.t-=dt;if(z.t<=0)continue;
  if(z.kind==='mine'){
   z.arm-=dt;if(z.arm>0||!nearby(g,z.x,z.y,z.r*.65).length)continue;
   fx(g,'ring',z.x,z.y,color(z.ctx),z.r);
   for(const f of nearby(g,z.x,z.y,z.r).slice(0,16))hit(g,f,z.base,z.ctx);z.t=0;
  }else{
   z.pulse-=dt;if(z.pulse>0)continue;
   if(z.kind==='beam'){z.pulse=.104;ray(g,z.x,z.y,z.a,z.dist,z.r,z.count,z.base,z.ctx);}
   else {z.pulse=.37;for(const f of nearby(g,z.x,z.y,z.r).slice(0,12))hit(g,f,z.base,z.ctx);}
  }
 }
 g.zones=g.zones.filter(z=>z.t>0);
 for(const a of g.timers){
  a.t-=dt;if(a.t>0||a.f.dead)continue;
  child(g,a.ctx,a.f,a.base,a.depth,a.type,'delay');queue(g,'OnDelayedHit',{...a,depth:a.depth});
 }
 g.timers=g.timers.filter(a=>a.t>0&&!a.f.dead);
 for(const f of g.foes){
  if(f.dead)continue;
  for(const [key,s] of Object.entries(f.status)){
   s.t-=dt;s.pulse-=dt;
   if(s.t<=0){delete f.status[key];queue(g,'OnStatusExpired',{f,key,ctx:s.ctx,depth:s.depth});continue;}
   if(s.pulse>0)continue;s.pulse=.55;
   if(s.damage)child(g,s.ctx,f,s.power*s.stack,s.depth+1,s.type,'dot');
   if(key==='shock'){
    const hit=nearby(g,f.x,f.y,s.range*g.attr.area).filter(a=>a!==f).sort((a,b)=>distance(f,a)-distance(f,b)).slice(0,s.count);
    for(const a of hit){child(g,s.ctx,a,s.power,s.depth+1,'lightning','shock');fx(g,'beam',f.x,f.y,'#ffe184',2,a.x,a.y);}
   }
   if(s.damage||key==='shock')queue(g,'OnStatusTick',{f,key,ctx:s.ctx,depth:s.depth,base:s.power});
  }
 }
}
export function slow(f){return Math.max(f.status.slow?.power??0,f.status.stagger?.power??0,f.status.freeze?.power??0);}
export function signal(g,type,data={}){queue(g,type,data);}
