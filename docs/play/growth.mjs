import {difficulties,affixById,bossPatterns,enemies} from './enemy-config.mjs?v=080';
import {config as C, registry,entries,characters,globalPerks} from './data.mjs?v=080';
export const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const integer=(x,max=1e7)=>Number.isFinite(x)?Math.floor(cap(x,0,max)):0;
export function profile(raw){
 const r=raw&&typeof raw==='object'?raw:{};
 const unlocked=characters.filter(c=>!c.cost||Array.isArray(r.unlocked)&&r.unlocked.includes(c.id)).map(c=>c.id);
 const levels=(defs,from,max)=>Object.fromEntries(defs.map(x=>[x.id,integer(from?.[x.id],max)]));
 return {version:C.saveVersion,core:integer(r.core),unlocked,perks:levels(globalPerks,r.perks,C.upgradeMax),
 entryMeta:levels(entries,r.entryMeta,C.entryMetaMax),history:Array.isArray(r.history)?r.history.filter(x=>x&&typeof x.id==='string').slice(0,30).map(x=>({id:x.id,mode:['arena','defense','endless'].includes(x.mode)?x.mode:'arena',cleared:integer(x.cleared),kills:integer(x.kills),core:integer(x.core),win:x.win===true})):[],
 codex:codexProfile(r.codex),
 settings:{difficulty:Object.hasOwn(difficulties,r.settings?.difficulty)?r.settings.difficulty:'normal',lang:r.settings?.lang==='en'?'en':'zh',input:['wasd','arrows','pointer'].includes(r.settings?.input)?r.settings.input:'wasd',low:r.settings?.low===true}};
}
export function purchaseMeta(p,kind,id){
 const c=characters.find(d=>d.id===id), perk=globalPerks.find(d=>d.id===id);
 let cost=kind==='role'?c?.cost:kind==='perk'&&perk?perk.cost*(1+p.perks[id]):kind==='entry'&&registry[id]?4+3*p.entryMeta[id]:undefined;
 if(!cost||p.core<cost||kind==='role'&&p.unlocked.includes(id)||kind==='perk'&&p.perks[id]>=C.upgradeMax||kind==='entry'&&p.entryMeta[id]>=C.entryMetaMax)return false;
 p.core-=cost;if(kind==='role')p.unlocked.push(id);else if(kind==='perk')p.perks[id]++;else p.entryMeta[id]++;
 return true;
}
export function settle(g,p){
 if(g.phase!=='result'||g.award!=null)return g.award??null;
 const earlier=p.history.find(x=>x.id===g.runId);
 if(earlier){g.award=earlier.core;return g.award;}
 const n=Math.floor((Math.floor(g.cleared*1.15)+Math.floor(g.kills/38)+(g.won?3:0))*(difficulties[g.difficulty]?.reward??1));
 g.award=n;p.core+=n;p.history.unshift({id:g.runId,mode:g.mode.id,cleared:g.cleared,kills:g.kills,core:n,win:g.won});p.history.length=Math.min(p.history.length,30);
 return n;
}
const B={damage:1,physical:1,elemental:1,crit:.04,critDamage:1.55,luck:0,rate:1,speed:C.speed,health:C.health,regen:0,armor:0,dodge:0,pickup:C.pickRange,area:1,xp:1,income:1,duration:1,cooldown:1,pierce:0,leech:0};
export function stats(g){
 const totals={},perc={},multi={};const add=(obj,k,n)=>obj[k]=(obj[k]??0)+n;
 add(totals,'health',3*g.meta.perks.health);add(perc,'damage',.025*g.meta.perks.damage);add(perc,'pickup',.04*g.meta.perks.pickup);
 const mul=new Set(['damage','physical','elemental','rate','speed','pickup','area','xp','income','duration']);
 for(const [id,n] of Object.entries(g.levels)){
  const e=registry[id];if(e.category!=='attribute')continue;
  const k=e.key,v=e.levels[n-1]*(1+.035*g.meta.entryMeta[id]);
  if(k==='cooldown')multi[k]=1-v/100;
  else add(mul.has(k)?perc:totals,k,e.unit==='%'?v/100:v);
 }
 const o={};for(const [k,v] of Object.entries(B))o[k]=(v+(totals[k]??0))*(1+(perc[k]??0))*(multi[k]??1);
 o.crit=cap(o.crit,0,.8);o.dodge=cap(o.dodge,0,.55);o.pierce=cap(o.pierce,0,.8);o.rate=cap(o.rate,1,3);o.cooldown=cap(o.cooldown,.45,1);
 return o;
}
const normal=(e,n)=>({key:e.id,kind:'normal',id:e.id,n});
export const fusionId=(route,w,es)=>[route,w??'_',...es].join(':');
// Store stable recipe IDs, not generated names; names and details follow the current locale.
export function codexRecipe(id){
 if(typeof id!=='string')return null;
 const [route,w,...energies]=id.split(':');
 if(!['A','B'].includes(route)||(!Object.hasOwn(registry,w)&&w!=='_')||
    w!=='_'&&registry[w].category!=='weapon'||energies.some(e=>!Object.hasOwn(registry,e)||registry[e].category!=='energy')||
    new Set(energies).size!==energies.length)return null;
 if(route==='A'&&(energies.length!==2||energies[0]>energies[1])||
    route==='B'&&(w==='_'||![1,2].includes(energies.length)))return null;
 return {id,route,w:w==='_'?null:w,energies,kind:(w==='_'||energies.length===1)?'mid':'special'};
}
function codexProfile(raw){
 const seen=Array.isArray(raw?.seen)?raw.seen:[];
 const uses=Object.fromEntries(Object.entries(raw?.uses??{}).filter(([id,n])=>codexRecipe(id)&&integer(n)>0).map(([id,n])=>[id,integer(n)]));
 const known=(list,registry)=>Array.isArray(list)?Object.keys(registry).filter(k=>list.includes(k)):[];
 return {seen:enemies.filter(e=>seen.includes(e.shape)).map(e=>e.shape),uses,affixes:known(raw?.affixes,affixById),bosses:known(raw?.bosses,bossPatterns)};
}
export function recordEncounter(p,shape){
 if(!enemies.some(e=>e.shape===shape)||p.codex.seen.includes(shape))return false;
 p.codex.seen.push(shape);return true;
}
export function recordFoe(p,e,shape){
 let fresh=recordEncounter(p,shape);
 for(const id of e.affixes??[])if(Object.hasOwn(affixById,id)&&!p.codex.affixes.includes(id)){p.codex.affixes.push(id);fresh=true;}
 if(e.pattern&&Object.hasOwn(bossPatterns,e.pattern)&&!p.codex.bosses.includes(e.pattern)){p.codex.bosses.push(e.pattern);fresh=true;}
 return fresh;
}
export function recordFusion(p,c){
 if(!c||!['mid','special'].includes(c.kind)||codexRecipe(c.id)?.kind!==c.kind)return false;
 p.codex.uses[c.id]=integer((p.codex.uses[c.id]??0)+1);return true;
}
export const fusionLog=p=>Object.entries(p.codex.uses).sort(([a,na],[b,nb])=>nb-na||a.localeCompare(b)).map(([id,count])=>({...codexRecipe(id),count}));
function recipe(stage,route,w,es,consume,n=1){
 const energies=route==='A'?[...es].sort():[...es];
 const id=fusionId(route,w,energies);
 const leaves=energies.map(id=>({id,level:4}));
 const energyTree={type:'EnergyReaction',children:leaves};
 const bound={type:'InfusedWeapon',weapon:{id:w,level:4},primary:leaves[0]};
 const composition=route==='A'?(w?{type:'AttachEnergy',weapon:{id:w,level:4},energy:energyTree}:energyTree):(energies.length===1?bound:{type:'TransformWeapon',source:bound,secondary:leaves[1]});
 return {key:id,id,kind:stage,route,w,energies,materials:[...(w?[w]:[]),...energies],consume,n,composition,executionOrder:route==='A'?['reaction','carrier']:['carrier','primary','follow-up']};
}
export function candidates(g){
 const result=entries.filter(e=>!g.bound.has(e.id)&&(g.levels[e.id]??0)<e.maxLevel).map(e=>normal(e,(g.levels[e.id]??0)+1));
 const e=Object.keys(g.levels).filter(k=>g.levels[k]===4&&registry[k].category==='energy');
 const w=Object.keys(g.levels).filter(k=>g.levels[k]===4&&registry[k].category==='weapon');
 for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++)result.push(recipe('mid','A',null,[e[i],e[j]],[e[i],e[j]]));
 for(const a of w)for(const b of e)result.push(recipe('mid','B',a,[b],[a,b]));
 for(const m of g.fusions){
  if(m.kind==='special'){if(m.n<3)result.push({...m,kind:'rank',n:m.n+1,consume:[]});}
  else if(m.route==='A'){for(const a of w)result.push(recipe('special','A',a,m.energies,[m.id,a]));}
  else {for(const a of e)result.push(recipe('special','B',m.w,[...m.energies,a],[m.id,a]));}
 }
 return result;
}
function weight(g,c){
 if(c.kind!=='normal')return C.weights[c.kind]*(1+g.attr.luck);
 if(g.levels[c.id])return C.weights.upgrade+3*g.attr.luck;
 const cat=registry[c.id].category;
 if(cat==='weapon')return Object.keys(g.levels).filter(k=>registry[k].category==='weapon').length>=4?C.weights.extraWeapon:C.weights.newWeapon;
 if(cat==='energy')return C.weights.newEnergy+g.attr.luck;
 return 1;
}
function draw(g,n){
 const pool=candidates(g),out=[];
 while(pool.length&&out.length<n){
  let sum=pool.reduce((s,c)=>s+weight(g,c),0)*g.rng(), j=0;
  for(;j<pool.length-1;j++){sum-=weight(g,pool[j]);if(sum<0)break;}
  out.push(pool.splice(j,1)[0]);
 }
 return out;
}
export function applyCard(g,c){
 const actual=candidates(g).find(x=>x.key===c?.key&&x.kind===c.kind&&x.n===c.n);if(!actual)return false;
 c=actual;
 if(c.kind==='normal')g.levels[c.id]=c.n;
 else if(c.kind==='rank')g.fusions.find(x=>x.id===c.id).n=c.n;
 else{
  for(const id of c.consume){
   if(registry[id]){g.bound.add(id);delete g.levels[id];}
   else g.fusions=g.fusions.filter(f=>f.id!==id);
  }
  g.fusions.push(c);
 }
 const old=g.attr.health;g.attr=stats(g);g.hp=Math.min(g.attr.health,g.hp+Math.max(0,g.attr.health-old));
 if(c.kind==='mid'||c.kind==='special')g.onFusion?.(c);
 return true;
}
export const xpNeeded=(level)=>Math.ceil(C.xpBase*level**C.xpExponent);
export function enterUpgrade(g){
 if(!g.pending||g.phase==='upgrade'||g.phase==='result')return;
 const cards=draw(g,3);if(!cards.length){g.pending=0;return;}
 g.resume=g.phase;g.phase='upgrade';g.choices=cards;
}
export function grantXP(g,n){
 g.xp+=n*g.attr.xp;
 while(g.xp+1e-7>=xpNeeded(g.level)){g.xp-=xpNeeded(g.level++);g.pending++;}
 enterUpgrade(g);
}
export function choose(g,i){
 const c=g.choices?.[i];if(g.phase!=='upgrade'||!applyCard(g,c))return false;
 g.pending--;g.phase=g.resume;g.choices=[];enterUpgrade(g);return true;
}
export function rerollFree(g){
 if(g.phase!=='upgrade'||!g.free||!g.choices.length)return false;
 g.free--;g.choices=draw(g,3);return true;
}
export const rerollPrice=g=>C.rerollBase+C.rerollStep*g.rerolls;
function stock(g){
 g.shop=draw(g,C.shopSlots).map(c=>({c,price:c.kind==='normal'?C.prices.normal+C.prices.perRank*c.n+(registry[c.id].category==='weapon'?C.prices.weaponExtra:0):c.kind==='mid'?C.prices.mid:c.kind==='special'?C.prices.special:C.prices.specialBase+C.prices.perRank*c.n,sold:false}));
}
export function enterShop(g){g.phase='shop';stock(g);}
export function rerollShop(g){
 const n=rerollPrice(g);if(g.phase!=='shop'||g.energy+1e-7<n||!g.shop.length)return false;
 g.energy-=n;g.rerolls++;stock(g);return true;
}
export function buy(g,i){
 const offer=g.shop?.[i];if(g.phase!=='shop'||!offer||offer.sold||g.energy+1e-7<offer.price||!applyCard(g,offer.c))return false;
 offer.sold=true;g.energy-=offer.price;return true;
}
export function cardValid(g,c){return candidates(g).some(x=>x.key===c.key&&x.kind===c.kind&&x.n===c.n);}
