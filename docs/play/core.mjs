import {config as C,characters,modes} from './data.mjs?v=080';
import {cap,stats,profile,grantXP,enterShop} from './growth.mjs?v=080';
import {distance,index,attack,attacksStep,resolve,slow,fx,signal,loadout} from './combat.mjs?v=080';
import {planWave,stream,spawnState,spawnStep,spawnRoom,stopSpawns} from './wave.mjs?v=080';
import {templates,fallbackTemplate,difficulties,rules as R,waveConfig as W} from './enemy-config.mjs?v=080';
import {enemyEntity,enemyStep,stepAilments,playerSlow} from './hostiles.mjs?v=080';
export const lane=i=>65+i*(C.width-130)/6;
export function game(mode='arena',role='circle',raw={},seed=Math.floor(Math.random()*4294967296),runId=globalThis.crypto?.randomUUID?.()??String(Date.now())+':'+seed,difficulty=raw?.settings?.difficulty){
 const meta=profile(raw),ch=characters.find(c=>c.id===role&&meta.unlocked.includes(c.id))??characters[0];
 const x=C.width/2,y=mode==='defense'?496:C.height/2;
 const g={meta,runId,mode:modes.find(m=>m.id===mode)??modes[0],ch,seed,difficulty:Object.hasOwn(difficulties,difficulty)?difficulty:'normal',eliteMiss:0,x,y,cx:x,cy:y,dx:0,dy:-1,
  time:0,wave:0,cleared:0,kills:0,waveKills:0,hp:0,base:C.baseHP,level:1,xp:0,energy:0,pending:0,free:C.freeRolls,rerolls:0,
  levels:Object.fromEntries(ch.starting.map(id=>[id,1])),fusions:[],bound:new Set(),phase:'ready',choices:[],shop:[],won:false,award:null,
  foes:[],shots:[],hostile:[],zones:[],timers:[],drops:[],fx:[],events:[],eventRead:0,seq:0,grid:new Map(),cool:{},hurt:0,playerStatus:{},rng:stream(seed,0,0x4a31),defenseRng:stream(seed,0,0xfa41),foeRng:stream(seed,0,0x55cc)};
 g.attr=stats(g);g.hp=g.attr.health;startWave(g);return g;
}
export function startWave(g){
 if(g.phase!=='ready'&&g.phase!=='shop')return false;
 g.wave++;g.waveKills=0;g.wtime=0;g.overtime=false;
 g.notice=null;g.plan=planWave({wave:g.wave,mode:g.mode.id,difficulty:g.difficulty,seed:g.seed,eliteMiss:g.eliteMiss});
 g.eliteMiss=g.plan.eliteMiss;g.waveLimit=g.plan.duration;g.spawner=spawnState(g.plan,g.seed);
 g.bossSpawned=false;g.bossDefeated=false;g.births=[];
 g.foeRng=stream(g.seed,g.wave,0x55cc);g.playerStatus={};
 g.shots=[];g.hostile=[];g.zones=[];g.timers=[];g.fx=[];g.cool={};g.phase='combat';
 g.hp=Math.min(g.attr.health,g.hp+(g.wave>1?5:0));
 if(g.mode.def&&g.wave>1)g.base=Math.min(C.baseHP,g.base+W.defense.baseHeal);
 signal(g,'OnWaveStart');return true;
}
// Numeric template IDs are also used by deterministic combat fixtures.
export function spawnEnemy(g,t,x,y){
 const e=typeof t==='number'?{t,rank:templates[t].tier===null?'boss':'normal',affixes:templates[t].base}:t;
 const f=enemyEntity(g,e,x,y);g.foes.push(f);if(f.rank==='boss')g.bossSpawned=true;return f;
}
function place(g,entry,rng){
 for(let i=0;i<W.positionsTries;i++){
  const a=rng()*Math.PI*2,range=1.0+rng()*.15;
  const [x,y]=g.mode.def?[lane(Math.floor(rng()*7)),38]:[g.cx+Math.cos(a)*C.width*.54*range,g.cy+Math.sin(a)*C.height*.56*range];
  if(Math.hypot(x-g.x,y-g.y)<W.minSpawnDistance||g.foes.some(f=>!f.dead&&Math.hypot(x-f.x,y-f.y)<W.minSeparation))continue;
  spawnEnemy(g,entry,x,y);return true;
 }
 return false;
}
export function updateSpawns(g,dt){spawnStep(g,dt,(e,rng)=>place(g,e,rng));}
function summon(g,f,i){
 const def=R.derived,bossMechanic=f.rank==='boss'||f.bossMechanic;
 const n=g.foes.reduce((s,a)=>s+Number(!a.dead&&a.derived&&(!bossMechanic||a.bossMechanic)),0);
 if(n>=(bossMechanic?def.maxBoss:def.max)||g.overtime&&!bossMechanic||!spawnRoom(g,{cost:fallbackTemplate.cost}))return;
 for(let k=0;k<3;k++){
  const q=(i%2?-1:1)*(37+k*21),x=Math.min(g.mode.def?C.width-30:Infinity,Math.max(g.mode.def?30:-Infinity,f.x+q)),y=g.mode.def?Math.max(38,f.y-45-k*15):f.y-34-k*18;
  if(Math.hypot(x-g.x,y-g.y)<def.minDistance||g.foes.some(a=>!a.dead&&Math.hypot(x-a.x,y-a.y)<24))continue;
  const a=spawnEnemy(g,fallbackTemplate.t,x,y);a.derived=true;a.bossMechanic=bossMechanic;a.life=def.life;return;
 }
}
function enterOvertime(g){
 stopSpawns(g.spawner);g.overtime=true;
 // A special blocked by spawn space gets one final safe placement, without using the normal bucket.
 const entry=g.plan.special?.entry;
 if(entry&&!g.bossSpawned)place(g,entry,g.spawner.specialPosition);
 g.foes=g.foes.filter(f=>!f.dead&&(f.rank==='boss'||f.bossMechanic));
 if(entry&&!g.bossSpawned)place(g,entry,g.spawner.specialPosition);
 const retained=new Set(g.foes.map(f=>f.id));
 g.hostile=g.hostile.filter(p=>retained.has(p.owner));
 g.playerStatus=Object.fromEntries(Object.entries(g.playerStatus).filter(([,s])=>retained.has(s.owner)));
 g.notice=null;g.births=[];g.timers=[];g.fx=[];g.grid.clear();
}
export function finishWave(g){
 if(g.phase!=='combat')return false;
 stopSpawns(g.spawner);g.births=[];g.notice=null;g.cleared++;g.playerStatus={};g.foes=[];g.shots=[];g.hostile=[];g.zones=[];g.timers=[];g.fx=[];g.events=[];g.eventRead=0;g.grid.clear();
 g.phase='pickup';g.pickup=C.pickup;signal(g,'OnWaveEnd');return true;
}
function end(g,win){g.phase='result';g.won=win;g.fx=[];}
function playerMove(g,dt,x,y){
 const d=Math.hypot(x,y);if(d>1){x/=d;y/=d;}if(d>.01){g.dx=x/(d>1?1:d);g.dy=y/(d>1?1:d);}
 g.x+=x*g.attr.speed*(1-playerSlow(g))*dt;g.y+=y*g.attr.speed*(1-playerSlow(g))*dt;
 if(g.mode.def){g.x=cap(g.x,24,C.width-24);g.y=cap(g.y,451,537);}
 else {
  const x=g.x-g.cx,y=g.y-g.cy,n=Math.hypot(x,y),dead=74;
  if(n>dead){g.cx=g.x-x/n*dead;g.cy=g.y-y/n*dead;}
 }
}
function pickup(g,dt){
 const keep=[];let xp=0;
 for(const d of g.drops){
  const n=distance(d,g);
  if(n<17){if(d.kind==='xp')xp+=d.value;else g.energy+=d.value*g.attr.income;signal(g,'OnResourcePicked',{kind:d.kind,value:d.value});continue;}
  if(n<g.attr.pickup){const s=Math.min(n,dt*(680+Math.max(0,g.attr.pickup-n)*4));d.x+=(g.x-d.x)/n*s;d.y+=(g.y-d.y)/n*s;}
  keep.push(d);
 }
 g.drops=keep;if(xp)grantXP(g,xp);
}
export function step(g,dt,x=0,y=0){
 if(g.phase!=='combat'&&g.phase!=='pickup')return;
 g.time+=dt;g.fx=g.fx.filter(f=>(f.t-=dt)>0);playerMove(g,dt,x,y);
 if(g.phase==='pickup'){
  pickup(g,dt);resolve(g);if(g.phase==='upgrade')return;
  g.pickup-=dt;if(g.pickup<=1e-6){g.drops=[];if(!g.mode.endless&&g.wave>=C.normalWaves)end(g,true);else enterShop(g);}
  return;
 }
 if(g.hp<=0||g.mode.def&&g.base<=0){end(g,false);return;}
 g.hurt=Math.max(0,g.hurt-dt);g.hp=Math.min(g.attr.health,g.hp+g.attr.regen*dt);
 if(!g.overtime)g.wtime=Math.min(g.waveLimit,g.wtime+dt);
 const expired=g.wtime>=g.waveLimit-1e-6;
 stepAilments(g,dt);
 if(g.hp<=0||g.mode.def&&g.base<=0){end(g,false);return;}
 for(const f of g.foes)if((f.derived&&(f.life-=dt)<=0)||(!g.mode.def&&f.rank!=='boss'&&Math.hypot(f.x-g.x,f.y-g.y)>W.despawnRadius))f.dead=true;
 if(!expired)updateSpawns(g,dt);
 enemyStep(g,dt,(f,i)=>summon(g,f,i));
 if(g.hp<=0||g.mode.def&&g.base<=0){end(g,false);return;}
 if(expired&&!g.overtime){
  if(!g.plan.boss||g.bossDefeated){finishWave(g);return;}
  enterOvertime(g);
 }
 index(g);
 if(g.cacheLevels!==g.levels||g.cacheKey!==cacheKey(g)){
   g.weaponCache=loadout(g);g.cacheLevels=g.levels;g.cacheKey=cacheKey(g);
 }
 attack(g,dt);attacksStep(g,dt);resolve(g);g.foes=g.foes.filter(f=>!f.dead);
 if(g.overtime&&g.bossDefeated){finishWave(g);return;}
 for(const f of g.births.splice(0))for(let i=0;i<f.b.split;i++)summon(g,f,i);

 pickup(g,dt);
}
function cacheKey(g){return Object.values(g.levels).join('.')+'/'+g.fusions.map(x=>x.id+'@'+x.n).join(';');}
