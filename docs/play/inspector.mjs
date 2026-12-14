import {registry} from './data.mjs?v=080';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
export const sections=[['attribute','属性','Attributes'],['weapon','武器','Weapons'],['energy','能量','Energy']];
export function currentBuild(g){
 const group={attribute:[],weapon:[],energy:[]};
 for(const [id,n] of Object.entries(g.levels)){
  const e=registry[id];
  if(e)group[e.category].push({id,key:id,kind:'normal',n});
 }
 for(const f of g.fusions)group[f.w?'weapon':'energy'].push({...f,key:f.id});
 return group;
}
export function currentStats(a){
 const num=x=>String(+x.toFixed(1));
 const pct=x=>num(x*100)+'%';
 const multi=x=>'×'+x.toFixed(2);
 return [
  ['移速','Move speed',num(a.speed),"角色每秒移动的距离。","Distance the character moves per second."],
  ['闪避率','Dodge',pct(a.dodge),"受到攻击时完全躲过伤害的概率，上限 55%。","Chance to avoid incoming damage entirely, capped at 55%."],
  ['生命上限','Max hull',num(a.health),"你可拥有的最大生命值。","Maximum hull the character can hold."],
  ['护甲','Armor',num(a.armor),"降低受到的伤害。护甲越高，继续堆护甲的减伤收益越小。","Reduces incoming damage, with diminishing returns."],
  ['减伤','Armor reduction',pct(1-100/(100+a.armor*2.5)),"当前护甲抵消的伤害比例，不含闪避。","Share of incoming damage absorbed by armor. Does not include dodge."],
  ['生命恢复','Hull regen',num(a.regen)+'/s',"战斗中每秒恢复的生命值。","Hull restored per second during combat."],
  ['伤害倍率','Damage',multi(a.damage),"乘到所有伤害上的通用倍率。","Global multiplier applied to damage."],
  ['攻击速度','Attack rate',multi(a.rate),"提高自动攻击频率。与冷却缩减同时生效，受最短攻击间隔限制。","Increases auto-attack frequency. Stacks with cooldown reduction, subject to a minimum interval."],
  ['冷却缩减','Cooldown reduction',pct(1-a.cooldown),"缩短武器两次自动攻击间的等待时间。","Shortens the wait between automatic weapon attacks."],
  ['暴击率','Critical chance',pct(a.crit),"符合条件的直接命中触发暴击的概率，上限 80%。","Chance for eligible direct hits to crit, capped at 80%."],
  ['暴击伤害','Critical damage',pct(a.critDamage),"触发暴击时，相对于普通命中的伤害比例。","Damage of a critical hit relative to a normal hit."],
  ['物理伤害','Physical damage',multi(a.physical),"作用于物理伤害的额外倍率。","Additional multiplier for physical damage."],
  ['元素伤害','Elemental damage',multi(a.elemental),"作用于非物理伤害的额外倍率。","Additional multiplier for nonphysical damage."],
  ['穿甲','Armor penetration',pct(a.pierce),"忽略一部分敌方护甲，面板显示的是角色提供的穿甲。","Ignores a share of enemy armor. This value is the character stat, before energy effects."],
  ['吸血','Life steal',pct(a.leech),"按实际打掉的敌人生命比例回复；溢出伤害不计入。","Heals for a share of the hull actually removed; overkill does not count."],
  ['拾取半径','Pickup radius',num(a.pickup),"掉落物开始被角色吸过来的距离。","Distance at which drops begin to move toward the character."],
  ['效果范围','Effect area',multi(a.area),"放大范围攻击和部分弹跳、爆炸、牵引的作用范围，并非所有武器射程。","Scales area attacks and some jumps, blasts and pulls, not every weapon’s reach."],
  ['效果时长','Effect duration',multi(a.duration),"延长部分弹丸、范围和异常状态的持续时间。","Extends some projectiles, zones and status effects."],
  ['经验获取','EXP gain',multi(a.xp),"拾取经验时乘上的倍率。","Multiplier for experience gained from pickups."],
  ['能量获取','Energy gain',multi(a.income),"拾取商店能量时乘上的倍率。","Multiplier for shop energy gained from pickups."],
  ['幸运加成','Luck bonus',pct(a.luck),"提高已有词条升级、能量词条和融合相关选项的抽取权重，不是固定掉率。","Raises draw weights for existing upgrades, energy modifiers and fusion cards; not a flat drop chance."]
 ];
}
export function mountInspector(root,{tr,title,description,cardReady}){
 const left=document.createElement('aside'),right=document.createElement('aside'),popover=document.createElement('div');
 left.className='inspect-rail inspect-left';right.className='inspect-rail inspect-right';popover.className='inspect-fly';
 left.hidden=right.hidden=popover.hidden=true;
 popover.id='owned-effect';popover.setAttribute('role','tooltip');
 root.append(left,right,popover);
 let current=new Map(),stamp='',opened='',active=null,pointer='mouse',layoutGame=null;
 const compact=matchMedia('(max-width: 1080px), (hover: none), (pointer: coarse)');
 function hide(){
  active?.removeAttribute('aria-describedby');
  if(active)active.setAttribute('aria-expanded','false');
  active=null;popover.hidden=true;
 }
 function layout(){
  left.classList.toggle('rail-open',opened==='left');
  right.classList.toggle('rail-open',opened==='right');
  left.querySelector('.rail-toggle')?.setAttribute('aria-expanded',(!compact.matches||opened==='left').toString());
  right.querySelector('.rail-toggle')?.setAttribute('aria-expanded',(!compact.matches||opened==='right').toString());
 }
 function close(){
  if(!opened&&!active)return false;
  opened='';hide();layout();return true;
 }
 function position(){
  if(!active||!active.isConnected)return hide();
  const a=active.getBoundingClientRect(),r=root.getBoundingClientRect();
  const w=popover.offsetWidth,h=popover.offsetHeight;
  const left=compact.matches
    ? clamp(a.left-r.left,8,Math.max(8,r.width-w-8))
    : clamp(a.right-r.left+12,8,Math.max(8,r.width-w-8));
  let y=compact.matches?a.bottom-r.top+7:a.top-r.top;
  if(compact.matches&&y+h>r.height-8)y=a.top-r.top-h-7;
  popover.style.left=left+'px';popover.style.top=clamp(y,8,Math.max(8,r.height-h-8))+'px';
 }
 function reveal(b){
  const c=current.get(b.dataset.owned);if(!c)return;
  if(active!==b)hide();
  active=b;b.setAttribute('aria-describedby',popover.id);b.setAttribute('aria-expanded','true');
  const rank=c.kind==='mid'?tr(c.route==='A'?'能量优先 · 中间融合':'武器优先 · 中间融合',c.route==='A'?'Energy first · Intermediate fusion':'Weapon first · Intermediate fusion'):'Lv.'+c.n;
  popover.innerHTML='<header><strong>'+esc(title(c))+'</strong><small>'+rank+'</small></header><p>'+description(c)+'</p>'+((c.kind==='normal'&&layoutGame?.meta.entryMeta[c.id])?'<small>'+tr('局外强化：','Permanent boost: ')+'Lv.'+layoutGame.meta.entryMeta[c.id]+'</small>':'');
  popover.hidden=false;position();
 }
 const toggle=(k,label)=>'<button class="rail-toggle" aria-controls="inspect-'+k+'" aria-expanded="false" type="button">'+label+' <span aria-hidden="true">▾</span></button>';
 function render(g,visible,lang,showStats=false){
  const key=visible&&g?[
   g.runId,lang,showStats,...Object.entries(g.levels).map(a=>a.join(':')),...g.fusions.map(f=>f.id+'@'+f.n),
  ].join('|'):'';
  if(key===stamp)return;
  stamp=key;hide();layoutGame=g;
  left.hidden=!key;right.hidden=!key||!showStats;
  if(!showStats&&opened==='right')opened='';
  root.classList.toggle('inspecting',!!key);
  if(!key){opened='';current.clear();return;}
  const grouped=currentBuild(g);
  current=new Map(Object.values(grouped).flat().map(c=>[c.key,c]));
  const lt=tr('当前词条','Current build'),rt=tr('角色属性','Character stats');
  left.setAttribute('aria-label',lt);right.setAttribute('aria-label',rt);
  left.innerHTML=toggle('left',lt)+'<div class="rail-body" id="inspect-left"><h2>'+lt+'</h2><div class="rail-sections">'+sections.map(([key,zh,en])=>{
   const cards=grouped[key];return '<section><h3>'+tr(zh,en)+' <small>'+cards.length+'</small></h3><div class="owned-grid">'+(cards.map(c=>'<button type="button" class="owned-card '+key+'" data-owned="'+esc(c.key)+'" aria-expanded="false"><span>'+esc(title(c))+'</span><small>'+(c.kind==='mid'?tr('融合','Fusion'):'Lv.'+c.n)+'</small></button>').join('')||'<span class="owned-empty">'+tr('暂无','None yet')+'</span>')+'</div></section>';
  }).join('')+'</div></div>';
  right.innerHTML=toggle('right',rt)+'<div class="rail-body" id="inspect-right"><h2>'+rt+'</h2><div class="stat-list">'+currentStats(g.attr).map(([zh,en,v,zhHelp,enHelp])=>'<details class="stat-item" name="character-stat"><summary><span>'+tr(zh,en)+'</span><b>'+esc(v)+'</b></summary><p>'+tr(zhHelp,enHelp)+'</p></details>').join('')+'</div></div>';
  layout();cardReady?.();
 }
 left.addEventListener('pointerover',e=>{const b=e.target.closest('[data-owned]');if(b&&e.pointerType!=='touch'&&!compact.matches&&b!==active)reveal(b);});
 left.addEventListener('pointerout',e=>{if(!compact.matches&&active&&active.contains(e.target)&&!active.contains(e.relatedTarget)&&!(active===document.activeElement&&active.matches(':focus-visible')))hide();});
 left.addEventListener('focusin',e=>{const b=e.target.closest('[data-owned]');if(b&&pointer!=='touch'&&!compact.matches&&b!==active)reveal(b);});
 left.addEventListener('focusout',e=>{if(!compact.matches&&active===e.target)hide();});
 root.addEventListener('pointerdown',e=>{
  pointer=e.pointerType;
  if(active&&!active.contains(e.target)&&!popover.contains(e.target))hide();
  if(opened&&!e.target.closest('.inspect-rail,.inspect-fly'))close();
 },{passive:true});
 for(const [rail,id] of [[left,'left'],[right,'right']]){
  rail.addEventListener('click',e=>{
   if(e.target.closest('.rail-toggle')){
    const same=opened===id;close();opened=same?'':id;layout();return;
   }
   const b=e.target.closest('[data-owned]');
   if(b&&(compact.matches||pointer==='touch')){if(b===active)hide();else reveal(b);}
  });
  rail.addEventListener('scroll',hide,true);
 }
 compact.addEventListener('change',()=>{close();layout();cardReady?.();});
 return {render,close,reposition:position};
}
