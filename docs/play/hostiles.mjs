import {affixById,templates,difficulties,rules as R,waveConfig as W,bossPatterns,attacks,motion,ailments} from './enemy-config.mjs?v=080';
import {cap} from './growth.mjs?v=080';
import {slow,fx,signal,projectileStep} from './combat.mjs?v=080';
export const activeStatus=(g,id)=>g.playerStatus[id];
export function applyAilment(g,id,rng=g.foeRng,owner=null){
 const d=ailments[id];if(!d||rng()>=d.chance)return false;
 const old=g.playerStatus[id];if(!old&&Object.keys(g.playerStatus).length>=R.statusCount)return false;
 g.playerStatus[id]={t:d.duration,stacks:Math.min(d.stacks,(old?.stacks??0)+1),tick:old?.tick??d.interval,owner};
 return true;
}
export function effectiveArmor(g){
 return g.attr.armor*(1-(activeStatus(g,'acid')?ailments.acid.armor:0));
}
export function playerSlow(g){
 return Math.min(R.controlMax,activeStatus(g,'frost')?ailments.frost.slow:0);
}
export function playerOutput(g){
 return activeStatus(g,'weak')?1-ailments.weak.output:1;
}
// Hostile attacks never carry the player's elemental damage channels.
export function hitPlayer(g,damage,ailment=null,avoid=true,owner=null){
 if(g.hp<=0)return false;
 if(avoid){
  if(g.hurt>0)return false;
  if(g.defenseRng()<g.attr.dodge){g.hurt=.09;return false;}
 }
 const n=damage*100/(100+effectiveArmor(g)*2.5), shield=Math.min(g.playerShield??0,n),value=n-shield;
 if(shield)g.playerShield-=shield;
 g.hp-=value;
 if(avoid){g.hurt=.28;applyAilment(g,ailment,g.foeRng,owner);fx(g,'burst',g.x,g.y,'#ff8fa3',22);}
 signal(g,'OnPlayerDamaged',{base:value});
 return true;
}
export function stepAilments(g,dt){
 for(const id in g.playerStatus){
  const s=g.playerStatus[id],d=ailments[id],advance=Math.min(dt,s.t);s.t-=dt;
  if(d.damage){
   s.tick-=advance;
   while(s.tick<=1e-7){hitPlayer(g,d.damage*s.stacks,null,false);s.tick+=d.interval;}
  }
  if(s.t<=1e-7)delete g.playerStatus[id];
 }
}
function components(ids){
 const b={speed:1,hp:1,damage:1};
 for(const id of ids){
  const e=affixById[id].components;
  for(const [k,v] of Object.entries(e)){
   if(['speed','hp','damage'].includes(k))b[k]*=v;
   else if(['armor','regen','shield'].includes(k))b[k]=(b[k]??0)+v;
   else b[k]=v;
  }
 }
 return b;
}
export function enemyEntity(g,entry,x,y){
 const e=templates[entry.t],b=components(entry.affixes),diff=difficulties[g.difficulty],w=g.wave-1,endless=g.mode.endless;
 const scale=(endless?1+.074*w+.0054*w**1.51:1+.070*w)*diff.scale;
 const elite=entry.rank==='elite',boss=entry.rank==='boss',rankHP=boss?(g.plan?.major?2.65:1.78):elite?1.58:1;
 const maxhp=e.hp*scale*b.hp*rankHP;
 const fire=.52+g.foeRng()*.72;
 return {id:++g.seq,t:e.t,rank:entry.rank,tier:e.tier,affixes:entry.affixes,pattern:entry.pattern,b,x,y,r:e.r+(elite?1:boss&&g.plan?.major?4:0),hp:maxhp,maxhp,
  armor:e.armor+(b.armor??0),shield:maxhp*(b.shield??0),
  speed:Math.min(R.moveMax,e.speed*b.speed*(1+Math.min(.64,w*.022))*(elite?1.04:1)),
  damage:e.damage*b.damage*diff.scale*(1+Math.min(4,w*.047))*(elite?1.14:1), lane:x,status:{},fire,motion:1+g.foeRng()*1.4,
  flash:0,dead:false,phaseIndex:0,contact:0,telegraph:null,breach:0,threat:entry.cost??e.cost};
}
function fire(g,f,a,config){
 const n=Math.min(config.count,R.maxShotsPerAttack,R.maxBullets-g.hostile.length);
 for(let j=0;j<n;j++){
  const v=a+(config.radial?j*(Math.PI*2/config.count):(j-(n-1)/2)*config.spread);
  g.hostile.push({x:f.x,y:f.y,vx:Math.cos(v)*config.speed,vy:Math.sin(v)*config.speed,t:4.1,damage:f.damage*config.ratio,r:f.rank==='boss'?6:5,ailment:f.b.ailment,owner:f.id});
 }
}
function behavior(g,f,dt,dx,dy,d){
 const type=f.b.move;
 if(type==='dash'){
  f.motion-=dt;const {period,warning,active,recover,mult}=motion.dash;
  if(f.motion<=-warning-active-recover){f.motion=period-warning-active-recover;f.dashDir=null;}
  if(f.motion<=0&&f.motion>-warning){f.warning=true;f.dashDir=[dx/d,dy/d];return [dx/d,dy/d,.26];}
  if(f.motion<=-warning&&f.motion>-warning-active){const q=f.dashDir??[dx/d,dy/d];return [q[0],q[1],mult];}
  if(f.motion<=-warning-active)return [dx/d,dy/d,.40];
 }
 if(type==='kite'&&!g.mode.def){
  const v=motion.kite;return [dx/d,dy/d,d>v.far?1:d<v.near?-v.back:.045];
 }
 return [dx/d,dy/d,1];
}
function attack(g,f,dt,d,dx,dy){
 let phase=null;
 if(f.pattern){
  const defs=bossPatterns[f.pattern].phases, phases=g.plan?.major?defs:[defs[0],{...defs[1],at:.51}];
  let p=f.phaseIndex;
  while(p<phases.length-1&&f.hp/f.maxhp<=phases[p+1].at)p++;
  if(p!==f.phaseIndex){
   f.phaseIndex=p;f.telegraph=null;f.fire=.62;
   g.hostile=g.hostile.filter(b=>b.owner!==f.id);
   fx(g,'ring',f.x,f.y,'#f5bc85',65);
  }
  phase=phases[f.phaseIndex];
 }
 const key=phase?.attack??f.b.attack,c=attacks[key];if(!c)return;
 if(f.telegraph){
  f.telegraph.left-=dt;
  if(f.telegraph.left<=0){
   fire(g,f,f.telegraph.angle,c);f.telegraph=null;f.fire=Math.max(c.recovery,(phase?.period??c.period)-c.windup);
  }
  return;
 }
 f.fire-=dt;
 if(f.fire<=0&&d<680){
  f.telegraph={left:c.windup,angle:Math.atan2(dy,dx)+(key==='spiral'?f.phaseIndex*.32:0),key};
 }
}
export function enemyStep(g,dt,onSummon){
 const births=[];
 for(const f of g.foes){
  if(f.dead)continue;
  const dx=g.x-f.x,dy=g.y-f.y,d=Math.hypot(dx,dy)||1;
  f.warning=false;f.contact=Math.max(0,f.contact-dt);f.flash=Math.max(0,f.flash-dt);
  if(f.b.regen)f.hp=Math.min(f.maxhp,f.hp+f.maxhp*f.b.regen*dt);
  const [nx,ny,m]=behavior(g,f,dt,dx,dy,d);
  attack(g,f,dt,d,dx,dy);
  if(f.b.support&&(f.supportIn=(f.supportIn??R.support.cooldown)-dt)<=0){
   f.supportIn=R.support.cooldown;
   const friend=g.foes.find(a=>!a.dead&&!a.derived&&a.id!==f.id&&a.rank!=='boss'&&a.shield<a.maxhp*R.support.maxShieldRatio&&Math.hypot(a.x-f.x,a.y-f.y)<R.support.range);
   if(friend){friend.shield=Math.min(friend.maxhp*R.support.maxShieldRatio,friend.shield+friend.maxhp*f.b.support);fx(g,'ring',friend.x,friend.y,'#bccaff',24);}
  }
  if(f.b.summon&&!f.summoned&&f.hp<f.maxhp*.65){
   f.summoned=true;for(let i=0;i<f.b.summon;i++)births.push([f,i]);
  }
  const v=Math.min(R.moveMax,f.speed*Math.abs(m))*dt*Math.max(.1,1-slow(f));
  if(g.mode.def){
   f.y+=v*.76;f.x+=cap(f.lane-f.x,-1,1)*v*.4;
   if(f.y>545){
    if(f.rank==='boss'){f.y=546;f.breach-=dt;if(f.breach<=0){g.base-=f.damage*1.3;f.breach=R.bossBreachInterval;}}
    else {f.dead=true;const band=W.defense.damageWaves.findIndex(w=>g.wave<w);g.base-=f.damage*(band<0?W.defense.damage.at(-1):W.defense.damage[band]);continue;}
   }
  }else {f.x+=nx*v*Math.sign(m);f.y+=ny*v*Math.sign(m);}
  if(f.contact===0&&Math.hypot(g.x-f.x,g.y-f.y)<f.r+14){
   f.contact=motion.contactPeriod;hitPlayer(g,f.damage*(f.b.contact??1),f.b.ailment,true,f.id);
  }
  if(g.base<=0||g.hp<=0)break;
 }
 if(g.hp<=0||g.base<=0)return;
 for(const b of g.hostile){
  projectileStep(b,dt);
  if(b.t>0&&Math.hypot(g.x-b.x,g.y-b.y)<b.r+13){hitPlayer(g,b.damage,b.ailment,true,b.owner);b.t=0;}
 }
 g.hostile=g.hostile.filter(b=>b.t>0);
 for(const [f,i] of births)onSummon(f,i);
}
